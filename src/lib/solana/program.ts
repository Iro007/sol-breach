import {
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import type { MoveLogEntry, RunStatus } from "@/lib/game/types";

export const DEFAULT_PROGRAM_ID =
  "Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS";

export const SOLANA_RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com";

export function getProgramId(): PublicKey {
  const id = process.env.NEXT_PUBLIC_SOLANA_PROGRAM_ID || DEFAULT_PROGRAM_ID;
  return new PublicKey(id);
}

export function isCustomProgramConfigured(): boolean {
  const id = process.env.NEXT_PUBLIC_SOLANA_PROGRAM_ID;
  return Boolean(id && id !== DEFAULT_PROGRAM_ID);
}

export function getExplorerTxUrl(signature: string): string {
  return `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}

export function getExplorerAccountUrl(address: string): string {
  return `https://explorer.solana.com/address/${address}?cluster=devnet`;
}

async function sha256Bytes(input: string | Uint8Array): Promise<Uint8Array> {
  const bytes =
    typeof input === "string" ? new TextEncoder().encode(input) : input;
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", copy);
  return new Uint8Array(digest);
}

async function anchorDiscriminator(ixName: string): Promise<Uint8Array> {
  const hash = await sha256Bytes(`global:${ixName}`);
  return hash.slice(0, 8);
}

export async function computeRunIdHash(runId: string): Promise<Uint8Array> {
  return sha256Bytes(`sol-breach:run:${runId}`);
}

export async function computeMovesHash(
  moveLog: MoveLogEntry[]
): Promise<Uint8Array> {
  const serialized = JSON.stringify(
    moveLog.map((m) => `${m.turn}:${m.floor}:${m.action}`)
  );
  return sha256Bytes(serialized);
}

export function deriveArenaConfigPda(
  programId: PublicKey = getProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode("arena_config")],
    programId
  );
}

export function deriveVaultPda(
  programId: PublicKey = getProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode("vault")],
    programId
  );
}

export function deriveRunRecordPda(
  runIdHash: Uint8Array,
  programId: PublicKey = getProgramId()
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode("run_record"), runIdHash],
    programId
  );
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function encodeU64LE(value: number | bigint): Uint8Array {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setBigUint64(0, BigInt(value), true);
  return new Uint8Array(buf);
}

function encodeU16LE(value: number): Uint8Array {
  const buf = new ArrayBuffer(2);
  new DataView(buf).setUint16(0, value, true);
  return new Uint8Array(buf);
}

function encodeBorshString(str: string): Uint8Array {
  const utf8 = new TextEncoder().encode(str.slice(0, 24));
  const lenBuf = new ArrayBuffer(4);
  new DataView(lenBuf).setUint32(0, utf8.length, true);
  return concatBytes([new Uint8Array(lenBuf), utf8]);
}

export function mapStatusToOutcomeCode(status: RunStatus): number {
  switch (status) {
    case "extracted":
      return 1;
    case "cleared":
      return 2;
    case "eliminated":
      return 3;
    case "retreated":
      return 4;
    default:
      return 3;
  }
}

export async function buildStartRunInstruction(params: {
  player: PublicKey;
  runId: string;
  seed: number;
  callsign: string;
  isAiAgent: boolean;
  stakeWager?: boolean;
  programId?: PublicKey;
}): Promise<TransactionInstruction> {
  const programId = params.programId ?? getProgramId();
  const runIdHash = await computeRunIdHash(params.runId);
  const [arenaConfig] = deriveArenaConfigPda(programId);
  const [vault] = deriveVaultPda(programId);
  const [runRecord] = deriveRunRecordPda(runIdHash, programId);

  const disc = await anchorDiscriminator("start_run");
  const data = concatBytes([
    disc,
    runIdHash,
    encodeU64LE(params.seed),
    encodeBorshString(params.callsign),
    new Uint8Array([params.isAiAgent ? 1 : 0]),
    new Uint8Array([params.stakeWager ? 1 : 0]),
  ]);

  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: arenaConfig, isSigner: false, isWritable: false },
      { pubkey: runRecord, isSigner: false, isWritable: true },
      { pubkey: vault, isSigner: false, isWritable: true },
      { pubkey: params.player, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.from(data),
  });
}

export async function buildSettleRunInstruction(params: {
  player: PublicKey;
  signer: PublicKey;
  runId: string;
  status: RunStatus;
  floorReached: number;
  finalScore: number;
  turnsTaken: number;
  moveLog: MoveLogEntry[];
  programId?: PublicKey;
}): Promise<TransactionInstruction> {
  const programId = params.programId ?? getProgramId();
  const runIdHash = await computeRunIdHash(params.runId);
  const movesHash = await computeMovesHash(params.moveLog);
  const [arenaConfig] = deriveArenaConfigPda(programId);
  const [vault] = deriveVaultPda(programId);
  const [runRecord] = deriveRunRecordPda(runIdHash, programId);

  const disc = await anchorDiscriminator("settle_run");
  const outcome = mapStatusToOutcomeCode(params.status);
  const floor = Math.min(Math.max(params.floorReached, 1), 5);

  const data = concatBytes([
    disc,
    runIdHash,
    new Uint8Array([outcome]),
    new Uint8Array([floor]),
    encodeU64LE(params.finalScore),
    encodeU16LE(params.turnsTaken),
    movesHash,
  ]);

  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: arenaConfig, isSigner: false, isWritable: true },
      { pubkey: runRecord, isSigner: false, isWritable: true },
      { pubkey: vault, isSigner: false, isWritable: true },
      { pubkey: params.player, isSigner: false, isWritable: true },
      { pubkey: params.signer, isSigner: true, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.from(data),
  });
}

export async function buildInitializeArenaTransaction(params: {
  authority: PublicKey;
  entryFeeLamports?: number;
  programId?: PublicKey;
}): Promise<Transaction> {
  const programId = params.programId ?? getProgramId();
  const [arenaConfig] = deriveArenaConfigPda(programId);
  const [vault] = deriveVaultPda(programId);
  const disc = await anchorDiscriminator("initialize_arena");
  const data = concatBytes([
    disc,
    encodeU64LE(params.entryFeeLamports ?? 0),
  ]);

  const ix = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: arenaConfig, isSigner: false, isWritable: true },
      { pubkey: vault, isSigner: false, isWritable: false },
      { pubkey: params.authority, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.from(data),
  });

  return new Transaction().add(ix);
}
