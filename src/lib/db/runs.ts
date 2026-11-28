import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { GameState, MoveLogEntry, RunStatus } from "@/lib/game/types";
import { getSupabaseServerClient, isSupabaseConfigured } from "./supabase";

export interface StoredRunRecord {
  id: string;
  api_key_hash: string | null;
  callsign: string;
  player_wallet: string | null;
  is_ai_agent: boolean;
  seed: number;
  status: RunStatus;
  phase: string;
  floor: number;
  max_floor_reached: number;
  turn: number;
  score: number;
  state_json: GameState;
  move_log: MoveLogEntry[];
  start_tx_sig: string | null;
  settle_tx_sig: string | null;
  created_at: string;
  updated_at: string;
}

export type PublicRunSummary = Omit<StoredRunRecord, "api_key_hash">;

const LOCAL_STORE_PATH = path.join(process.cwd(), ".dev-runs.json");
let localWriteQueue: Promise<void> = Promise.resolve();

export function hashApiKey(apiKey: string): string {
  return crypto.createHash("sha256").update(apiKey).digest("hex");
}

function stripSecret(row: StoredRunRecord): PublicRunSummary {
  const { api_key_hash: _omit, ...pub } = row;
  return pub;
}

async function readLocalStore(): Promise<Record<string, StoredRunRecord>> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf8");
    return JSON.parse(raw) as Record<string, StoredRunRecord>;
  } catch {
    return {};
  }
}

async function writeLocalStore(
  data: Record<string, StoredRunRecord>
): Promise<void> {
  localWriteQueue = localWriteQueue.then(async () => {
    await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(data, null, 2), "utf8");
  });
  await localWriteQueue;
}

export async function createRunRecord(params: {
  id: string;
  apiKey?: string;
  callsign: string;
  playerWallet?: string | null;
  isAiAgent: boolean;
  state: GameState;
  startTxSig?: string | null;
}): Promise<PublicRunSummary> {
  const now = new Date().toISOString();
  const row: StoredRunRecord = {
    id: params.id,
    api_key_hash: params.apiKey ? hashApiKey(params.apiKey) : null,
    callsign: params.callsign,
    player_wallet: params.playerWallet ?? null,
    is_ai_agent: params.isAiAgent,
    seed: params.state.seed,
    status: params.state.status,
    phase: params.state.phase,
    floor: params.state.floor,
    max_floor_reached: params.state.maxFloorReached,
    turn: params.state.turn,
    score: params.state.score,
    state_json: params.state,
    move_log: params.state.moveLog,
    start_tx_sig: params.startTxSig ?? null,
    settle_tx_sig: null,
    created_at: now,
    updated_at: now,
  };

  const sb = getSupabaseServerClient();
  if (sb) {
    const { data, error } = await sb
      .from("runs")
      .insert(row)
      .select()
      .single();
    if (error) {
      throw new Error(`Supabase insert failed: ${error.message}`);
    }
    return stripSecret(data as StoredRunRecord);
  }

  const store = await readLocalStore();
  store[row.id] = row;
  await writeLocalStore(store);
  return stripSecret(row);
}

export async function getRunById(
  runId: string
): Promise<PublicRunSummary | null> {
  const sb = getSupabaseServerClient();
  if (sb) {
    const { data, error } = await sb
      .from("runs")
      .select(
        "id, callsign, player_wallet, is_ai_agent, seed, status, phase, floor, max_floor_reached, turn, score, state_json, move_log, start_tx_sig, settle_tx_sig, created_at, updated_at"
      )
      .eq("id", runId)
      .maybeSingle();
    if (error) {
      throw new Error(`Supabase select failed: ${error.message}`);
    }
    return (data as PublicRunSummary | null) ?? null;
  }

  const store = await readLocalStore();
  const found = store[runId];
  return found ? stripSecret(found) : null;
}

export async function getRunByApiKey(
  apiKey: string
): Promise<PublicRunSummary | null> {
  const keyHash = hashApiKey(apiKey);
  const sb = getSupabaseServerClient();
  if (sb) {
    const { data, error } = await sb
      .from("runs")
      .select(
        "id, callsign, player_wallet, is_ai_agent, seed, status, phase, floor, max_floor_reached, turn, score, state_json, move_log, start_tx_sig, settle_tx_sig, created_at, updated_at"
      )
      .eq("api_key_hash", keyHash)
      .maybeSingle();
    if (error) {
      throw new Error(`Supabase auth lookup failed: ${error.message}`);
    }
    return (data as PublicRunSummary | null) ?? null;
  }

  const store = await readLocalStore();
  const found = Object.values(store).find((r) => r.api_key_hash === keyHash);
  return found ? stripSecret(found) : null;
}

export async function updateRunRecord(params: {
  runId: string;
  expectedTurn: number;
  nextState: GameState;
  settleTxSig?: string | null;
}): Promise<PublicRunSummary> {
  const now = new Date().toISOString();
  const patch = {
    status: params.nextState.status,
    phase: params.nextState.phase,
    floor: params.nextState.floor,
    max_floor_reached: params.nextState.maxFloorReached,
    turn: params.nextState.turn,
    score: params.nextState.score,
    state_json: params.nextState,
    move_log: params.nextState.moveLog,
    updated_at: now,
    ...(params.settleTxSig !== undefined
      ? { settle_tx_sig: params.settleTxSig }
      : {}),
  };

  const sb = getSupabaseServerClient();
  if (sb) {
    const { data, error } = await sb
      .from("runs")
      .update(patch)
      .eq("id", params.runId)
      .eq("turn", params.expectedTurn)
      .select(
        "id, callsign, player_wallet, is_ai_agent, seed, status, phase, floor, max_floor_reached, turn, score, state_json, move_log, start_tx_sig, settle_tx_sig, created_at, updated_at"
      )
      .maybeSingle();
    if (error) {
      throw new Error(`Supabase update failed: ${error.message}`);
    }
    if (!data) {
      throw new Error("CONFLICT: Run state changed concurrently; retry read.");
    }
    return data as PublicRunSummary;
  }

  const store = await readLocalStore();
  const existing = store[params.runId];
  if (!existing) {
    throw new Error("Run not found.");
  }
  if (existing.turn !== params.expectedTurn) {
    throw new Error("CONFLICT: Run state changed concurrently; retry read.");
  }
  const updated: StoredRunRecord = {
    ...existing,
    ...patch,
  };
  store[params.runId] = updated;
  await writeLocalStore(store);
  return stripSecret(updated);
}

export async function attachTxSignature(params: {
  runId: string;
  startTxSig?: string;
  settleTxSig?: string;
}): Promise<PublicRunSummary | null> {
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { updated_at: now };
  if (params.startTxSig) patch.start_tx_sig = params.startTxSig;
  if (params.settleTxSig) patch.settle_tx_sig = params.settleTxSig;

  const sb = getSupabaseServerClient();
  if (sb) {
    const { data, error } = await sb
      .from("runs")
      .update(patch)
      .eq("id", params.runId)
      .select(
        "id, callsign, player_wallet, is_ai_agent, seed, status, phase, floor, max_floor_reached, turn, score, state_json, move_log, start_tx_sig, settle_tx_sig, created_at, updated_at"
      )
      .maybeSingle();
    if (error) {
      throw new Error(`Supabase tx update failed: ${error.message}`);
    }
    return (data as PublicRunSummary | null) ?? null;
  }

  const store = await readLocalStore();
  const existing = store[params.runId];
  if (!existing) return null;
  const updated: StoredRunRecord = {
    ...existing,
    ...patch,
  };
  store[params.runId] = updated;
  await writeLocalStore(store);
  return stripSecret(updated);
}

export async function listRuns(params?: {
  type?: "all" | "ai" | "human";
  sort?: "recent" | "score";
  limit?: number;
}): Promise<PublicRunSummary[]> {
  const type = params?.type ?? "all";
  const sort = params?.sort ?? "recent";
  const limit = Math.min(Math.max(params?.limit ?? 20, 1), 100);

  const sb = getSupabaseServerClient();
  if (sb) {
    let query = sb
      .from("runs")
      .select(
        "id, callsign, player_wallet, is_ai_agent, seed, status, phase, floor, max_floor_reached, turn, score, state_json, move_log, start_tx_sig, settle_tx_sig, created_at, updated_at"
      );

    if (type === "ai") query = query.eq("is_ai_agent", true);
    if (type === "human") query = query.eq("is_ai_agent", false);

    if (sort === "score") {
      query = query
        .order("score", { ascending: false })
        .order("created_at", { ascending: false });
    } else {
      query = query.order("updated_at", { ascending: false });
    }

    const { data, error } = await query.limit(limit);
    if (error) {
      throw new Error(`Supabase list failed: ${error.message}`);
    }
    return (data as PublicRunSummary[]) ?? [];
  }

  const store = await readLocalStore();
  let rows = Object.values(store).map(stripSecret);
  if (type === "ai") rows = rows.filter((r) => r.is_ai_agent);
  if (type === "human") rows = rows.filter((r) => !r.is_ai_agent);

  rows.sort((a, b) => {
    if (sort === "score") {
      if (b.score !== a.score) return b.score - a.score;
    }
    return (
      new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  });

  return rows.slice(0, limit);
}

export function getStorageMode(): "supabase" | "local" {
  return isSupabaseConfigured() ? "supabase" : "local";
}
