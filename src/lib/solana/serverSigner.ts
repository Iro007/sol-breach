import { Connection, Keypair, PublicKey, sendAndConfirmTransaction, Transaction, type TransactionInstruction } from "@solana/web3.js";
import bs58 from "bs58";
import type { GameState } from "@/lib/game/types";
import {
  buildSettleRunInstruction,
  buildStartRunInstruction,
  computeRunIdHash,
  deriveArenaConfigPda,
  deriveRunRecordPda,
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

async function matchesReceipt(connection: Connection, signature: string, expected: TransactionInstruction) {
  if (!/^[1-9A-HJ-NP-Za-km-z]{85,88}$/.test(signature)) return false;
  let transaction: Awaited<ReturnType<Connection["getTransaction"]>> = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    transaction = await connection.getTransaction(signature, {
      commitment: "confirmed",
      maxSupportedTransactionVersion: 0,
    });
    if (transaction) break;
    await new Promise((resolve) => setTimeout(resolve, 900));
  }
  if (!transaction?.meta || transaction.meta.err) return false;
  const message = transaction.transaction.message;
  const keys = message.getAccountKeys({ accountKeysFromLookups: transaction.meta.loadedAddresses });
  return message.compiledInstructions.some(ix =>
    keys.get(ix.programIdIndex)?.equals(expected.programId) &&
    Buffer.from(ix.data).equals(expected.data) &&
    ix.accountKeyIndexes.length === expected.keys.length &&
    expected.keys.every((key, index) => {
      const accountIndex = ix.accountKeyIndexes[index];
      return keys.get(accountIndex)?.equals(key.pubkey) &&
        (!key.isSigner || message.isAccountSigner(accountIndex));
    })
  );
}

export async function verifyRunStartReceipt(state: GameState, wallet: string, signature: string) {
  try {
    const expected = await buildStartRunInstruction({
      player: new PublicKey(wallet), runId: state.runId, seed: state.seed,
      callsign: state.callsign, isAiAgent: false, stakeWager: false,
    });
    return await matchesReceipt(new Connection(SOLANA_RPC_URL, "confirmed"), signature, expected);
  } catch {
    return false;
  }
}

async function settlementInstruction(state: GameState, player: PublicKey, signer = player) {
  return buildSettleRunInstruction({
    player, signer, runId: state.runId, status: state.status,
    floorReached: state.maxFloorReached, finalScore: state.score,
    turnsTaken: state.turn, moveLog: state.moveLog,
  });
}

export async function verifyRunSettlementReceipt(state: GameState, wallet: string, signature: string) {
  if (state.phase !== "finished") return false;
  try {
    const expected = await settlementInstruction(state, new PublicKey(wallet));
    return await matchesReceipt(new Connection(SOLANA_RPC_URL, "confirmed"), signature, expected);
  } catch {
    return false;
  }
}

async function confirmedSend(connection: Connection, authority: Keypair, instruction: TransactionInstruction) {
  return sendAndConfirmTransaction(connection, new Transaction().add(instruction), [authority], {
    commitment: "confirmed", preflightCommitment: "confirmed",
  });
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

    return await confirmedSend(connection, authority, ix);
  } catch (err) {
    console.warn("[sol-breach] Non-blocking on-chain start_run failed:", err);
    return null;
  }
}

export async function tryServerSettleRunOnChain(
  state: GameState
): Promise<string | null> {
  const authority = getAuthorityKeypair();
  if (!authority || !isCustomProgramConfigured() || state.phase !== "finished") return null;

  try {
    const connection = new Connection(SOLANA_RPC_URL, "confirmed");
    const [record] = deriveRunRecordPda(await computeRunIdHash(state.runId));
    if (!await connection.getAccountInfo(record)) return null;
    const ix = await settlementInstruction(state, authority.publicKey);
    const receipts = await connection.getSignaturesForAddress(record, { limit: 5 }, "confirmed");
    for (const receipt of receipts) {
      if (!receipt.err && await matchesReceipt(connection, receipt.signature, ix)) return receipt.signature;
    }
    return await confirmedSend(connection, authority, ix);
  } catch (err) {
    console.warn("[sol-breach] Non-blocking on-chain settle_run failed:", err);
    return null;
  }
}
