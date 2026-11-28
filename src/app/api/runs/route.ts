import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createRunRecord, listRuns } from "@/lib/db/runs";
import { createInitialGameState, toByteState } from "@/lib/game/engine";
import { verifyRunStartReceipt } from "@/lib/solana/serverSigner";

export async function GET(req: NextRequest) {
  const typeParam = req.nextUrl.searchParams.get("type");
  const sortParam = req.nextUrl.searchParams.get("sort");
  const limitParam = Number(req.nextUrl.searchParams.get("limit") || "25");

  const type =
    typeParam === "ai" || typeParam === "human" ? typeParam : "all";
  const sort = sortParam === "score" ? "score" : "recent";

  const runs = await listRuns({
    type,
    sort,
    limit: Number.isFinite(limitParam) ? limitParam : 25,
  });

  const payload = runs.map((r) => ({
    id: r.id,
    callsign: r.callsign,
    playerWallet: r.player_wallet,
    isAiAgent: r.is_ai_agent,
    status: r.status,
    phase: r.phase,
    floor: r.floor,
    maxFloorReached: r.max_floor_reached,
    turn: r.turn,
    score: r.score,
    startTxSig: r.start_tx_sig,
    settleTxSig: r.settle_tx_sig,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));

  return NextResponse.json({ runs: payload });
}

export async function POST(req: NextRequest) {
  let body: {
    callsign?: unknown;
    playerWallet?: unknown;
    startTxSig?: unknown;
    runId?: unknown;
    seed?: unknown;
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    body = {};
  }

  const rawCallsign =
    typeof body.callsign === "string" ? body.callsign.trim() : "";
  const callsign = (rawCallsign || "Runner").slice(0, 24);
  const playerWallet =
    typeof body.playerWallet === "string" && body.playerWallet.trim()
      ? body.playerWallet.trim()
      : null;
  const startTxSig =
    typeof body.startTxSig === "string" && body.startTxSig.trim()
      ? body.startTxSig.trim()
      : null;

  const runId =
    typeof body.runId === "string" && /^run_[a-zA-Z0-9_-]{4,24}$/.test(body.runId)
      ? body.runId
      : `run_${crypto.randomBytes(6).toString("hex")}`;

  const seed =
    typeof body.seed === "number" && Number.isFinite(body.seed)
      ? Math.abs(Math.floor(body.seed))
      : crypto.randomInt(100_000, 2_000_000_000);

  const initialState = createInitialGameState({
    runId,
    callsign,
    seed,
  });

  if (startTxSig && (!playerWallet || !await verifyRunStartReceipt(initialState, playerWallet, startTxSig))) {
    return NextResponse.json({ error: "El inicio aún no tiene un comprobante confirmado para esta partida." }, { status: 422 });
  }

  const stored = await createRunRecord({
    id: runId,
    callsign,
    playerWallet,
    isAiAgent: false,
    state: initialState,
    startTxSig,
  });

  return NextResponse.json(
    {
      runId: stored.id,
      seed: stored.seed,
      state: toByteState(stored.state_json, {
        solanaTxSignature: stored.start_tx_sig,
      }),
      moveLog: stored.move_log,
    },
    { status: 201 }
  );
}
