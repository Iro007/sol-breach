import { Connection, Keypair, Transaction } from "@solana/web3.js";
import bs58 from "bs58";
import type { GameState } from "@/lib/game/types";
import {
  buildSettleRunInstruction,
  buildStartRunInstruction,
  deriveArenaConfigPda,
  getProgramId,
  isCustomProgramConfigured,
  SOLANA_RPC_URL,
} from "./program";

let cachedKeypair: Keypair | null | undefined;

function getAuthorityKeypair(): Keypair | null {
  if (cachedKeypair !== undefined) return cachedKeypair;

  const raw = process.env.SOLANA_AUTHORITY_SECRET_KEY?.trim();
  if (!raw) {
    cachedKeypair = null;
    return null;
  }

  try {
    if (raw.startsWith("[")) {
      const arr = JSON.parse(raw) as number[];
      cachedKeypair = Keypair.fromSecretKey(Uint8Array.from(arr));
    } else {
      cachedKeypair = Keypair.fromSecretKey(bs58.decode(raw));
    }
    return cachedKeypair;
  } catch {
    cachedKeypair = null;
    return null;
  }
}

export function isServerSettlementEnabled(): boolean {
  return Boolean(getAuthorityKeypair() && isCustomProgramConfigured());
}

export async function tryServerStartRunOnChain(params: {
  runId: string;
  seed: number;
  callsign: string;
  isAiAgent: boolean;
}): Promise<string | null> {
  const authority = getAuthorityKeypair();
  if (!authority || !isCustomProgramConfigured()) return null;

  try {
    const connection = new Connection(SOLANA_RPC_URL, "confirmed");
    const programId = getProgramId();
    const [arenaConfig] = deriveArenaConfigPda(programId);
    const info = await connection.getAccountInfo(arenaConfig);
    if (!info) return null;

    const ix = await buildStartRunInstruction({
      player: authority.publicKey,
      runId: params.runId,
      seed: params.seed,
      callsign: params.callsign,
      isAiAgent: params.isAiAgent,
      stakeWager: false,
      programId,
    });

    const tx = new Transaction().add(ix);
    const sig = await connection.sendTransaction(tx, [authority], {
      skipPreflight: false,
    });
    return sig;
  } catch (err) {
    console.warn("[sol-breach] Non-blocking on-chain start_run failed:", err);
    return null;
  }
}

export async function tryServerSettleRunOnChain(
  state: GameState
): Promise<string | null> {
  const authority = getAuthorityKeypair();
  if (!authority || !isCustomProgramConfigured()) return null;

  try {
    const connection = new Connection(SOLANA_RPC_URL, "confirmed");
    const programId = getProgramId();
    const [arenaConfig] = deriveArenaConfigPda(programId);
    const info = await connection.getAccountInfo(arenaConfig);
    if (!info) return null;

    const ix = await buildSettleRunInstruction({
      player: authority.publicKey,
      signer: authority.publicKey,
      runId: state.runId,
      status: state.status,
      floorReached: state.maxFloorReached,
      finalScore: state.score,
      turnsTaken: state.turn,
      moveLog: state.moveLog,
      programId,
    });

    const tx = new Transaction().add(ix);
    const sig = await connection.sendTransaction(tx, [authority], {
      skipPreflight: false,
    });
    return sig;
  } catch (err) {
    console.warn("[sol-breach] Non-blocking on-chain settle_run failed:", err);
    return null;
  }
}
