import { NextRequest, NextResponse } from "next/server";
import { createRunRecord, getRunById, updateRunRecord } from "@/lib/db/runs";
import { createInitialGameState } from "@/lib/game/engine";
import { regionInfo } from "@/lib/game/action";
import type { GameState, MoveLogEntry, RunStatus } from "@/lib/game/types";

const ALLOWED_STATUSES: RunStatus[] = ["extracted", "cleared", "eliminated"];

function sanitizeCallsign(raw: unknown): string {
  if (typeof raw !== "string") return "ChamoRunner";
  const cleaned = raw.trim().slice(0, 24);
  return cleaned.length >= 2 ? cleaned : "ChamoRunner";
}

function sanitizeMoveLog(raw: unknown): MoveLogEntry[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 200) return null;
  const out: MoveLogEntry[] = [];
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i] as Record<string, unknown>;
    if (!entry || typeof entry !== "object") return null;
    const floor = Number(entry.floor);
    const action = typeof entry.action === "string" ? entry.action.slice(0, 48) : "";
    const summary = typeof entry.summary === "string" ? entry.summary.slice(0, 140) : "";
    if (!Number.isInteger(floor) || floor < 1 || floor > 5 || !action) return null;
    out.push({
      turn: i,
      floor,
      action,
      summary: summary || action,
    });
  }
  return out;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ runId: string }> }
) {
  const { runId } = await context.params;
  let body: {
    callsign?: unknown;
    seed?: unknown;
    playerWallet?: unknown;
    status?: unknown;
    floor?: unknown;
    maxFloorReached?: unknown;
    score?: unknown;
    kills?: unknown;
    moveLog?: unknown;
    summary?: unknown;
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const status = body.status as RunStatus;
  if (!ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid outcome status." }, { status: 400 });
  }

  const floor = Math.min(Math.max(Number(body.floor) || 1, 1), 5);
  const maxFloorReached = Math.min(
    Math.max(Number(body.maxFloorReached) || floor, floor),
    5
  );
  const rawScore = Number(body.score);
  if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > 100000) {
    return NextResponse.json({ error: "Score out of bounds." }, { status: 400 });
  }
  const score = status === "eliminated" ? 0 : Math.round(rawScore);
  const kills = Math.min(Math.max(Math.round(Number(body.kills) || 0), 0), 500);
  const moveLog = sanitizeMoveLog(body.moveLog);
  if (!moveLog) {
    return NextResponse.json({ error: "Valid action moveLog required." }, { status: 400 });
  }

  const reg = regionInfo(floor);
  const existing = await getRunById(runId);

  if (existing) {
    if (existing.is_ai_agent) {
      return NextResponse.json({ error: "Cannot overwrite an AI run." }, { status: 409 });
    }
    if (existing.phase === "finished") {
      return NextResponse.json({ run: existing, alreadyFinished: true });
    }
    if (
      existing.player_wallet &&
      typeof body.playerWallet === "string" &&
      body.playerWallet !== existing.player_wallet
    ) {
      return NextResponse.json({ error: "Wallet mismatch for this run." }, { status: 403 });
    }

    const nextState: GameState = {
      ...existing.state_json,
      status,
      phase: "finished",
      floor,
      floorName: reg.name,
      maxFloorReached,
      multiplier: reg.mult,
      turn: moveLog.length,
      score,
      kills,
      lastEvent:
        typeof body.summary === "string" && body.summary.trim()
          ? body.summary.trim().slice(0, 140)
          : `Mazmorra 2D finalizada en ${reg.name}`,
      summary:
        typeof body.summary === "string" && body.summary.trim()
          ? body.summary.trim().slice(0, 180)
          : `Incursión ${status} en Piso ${floor} (${reg.mult}×) · ${score} pts`,
      moveLog,
    };

    const updated = await updateRunRecord({
      runId,
      expectedTurn: existing.turn,
      nextState,
    });
    return NextResponse.json({ run: updated });
  }

  // Practice/leaderboard save (no start_tx_sig yet)
  const callsign = sanitizeCallsign(body.callsign);
  const seed = Number.isInteger(Number(body.seed)) ? Number(body.seed) : 104729;
  const playerWallet =
    typeof body.playerWallet === "string" && body.playerWallet.trim()
      ? body.playerWallet.trim()
      : null;

  const baseState = createInitialGameState({ runId, callsign, seed });
  const finishedState: GameState = {
    ...baseState,
    status,
    phase: "finished",
    floor,
    floorName: reg.name,
    maxFloorReached,
    multiplier: reg.mult,
    turn: moveLog.length,
    score,
    kills,
    lastEvent:
      typeof body.summary === "string" && body.summary.trim()
        ? body.summary.trim().slice(0, 140)
        : `Mazmorra 2D finalizada en ${reg.name}`,
    summary:
      typeof body.summary === "string" && body.summary.trim()
        ? body.summary.trim().slice(0, 180)
        : `Incursión ${status} en Piso ${floor} (${reg.mult}×) · ${score} pts`,
    moveLog,
  };

  const created = await createRunRecord({
    id: runId,
    callsign,
    playerWallet,
    isAiAgent: false,
    state: finishedState,
  });

  return NextResponse.json({ run: created }, { status: 201 });
}
