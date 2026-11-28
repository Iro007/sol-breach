import { NextRequest, NextResponse } from "next/server";
import { getRunById, updateRunRecord } from "@/lib/db/runs";
import {
  applyAbility,
  applyChoice,
  applyMove,
  applyRetreat,
  toByteState,
} from "@/lib/game/engine";
import type {
  AbilityKind,
  Direction,
  EngineResult,
  FloorChoice,
} from "@/lib/game/types";
import { tryServerSettleRunOnChain } from "@/lib/solana/serverSigner";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ runId: string }> }
) {
  const { runId } = await context.params;
  const run = await getRunById(runId);
  if (!run) {
    return NextResponse.json({ error: "Run not found." }, { status: 404 });
  }

  return NextResponse.json({
    id: run.id,
    callsign: run.callsign,
    playerWallet: run.player_wallet,
    isAiAgent: run.is_ai_agent,
    seed: run.seed,
    startTxSig: run.start_tx_sig,
    settleTxSig: run.settle_tx_sig,
    createdAt: run.created_at,
    updatedAt: run.updated_at,
    moveLog: run.move_log,
    state: toByteState(run.state_json, {
      solanaTxSignature: run.settle_tx_sig ?? run.start_tx_sig,
    }),
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ runId: string }> }
) {
  const { runId } = await context.params;
  const run = await getRunById(runId);
  if (!run) {
    return NextResponse.json({ error: "Run not found." }, { status: 404 });
  }

  let body: {
    action?: unknown;
    dir?: unknown;
    kind?: unknown;
    choice?: unknown;
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  let result: EngineResult;
  if (body.action === "move") {
    result = applyMove(run.state_json, body.dir as Direction);
  } else if (body.action === "ability") {
    result = applyAbility(run.state_json, body.kind as AbilityKind);
  } else if (body.action === "choose") {
    result = applyChoice(run.state_json, body.choice as FloorChoice);
  } else if (body.action === "retreat") {
    result = applyRetreat(run.state_json);
  } else {
    return NextResponse.json(
      { error: "Unknown action. Use move, ability, choose, or retreat." },
      { status: 400 }
    );
  }

  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error,
        state: toByteState(result.state, {
          solanaTxSignature: run.settle_tx_sig ?? run.start_tx_sig,
        }),
        moveLog: run.move_log,
      },
      { status: 400 }
    );
  }

  let settleTxSig = run.settle_tx_sig;
  if (
    result.state.phase === "finished" &&
    !settleTxSig &&
    !run.player_wallet
  ) {
    settleTxSig = await tryServerSettleRunOnChain(result.state);
  }

  const updated = await updateRunRecord({
    runId: run.id,
    expectedTurn: run.turn,
    nextState: result.state,
    settleTxSig,
  });

  return NextResponse.json({
    id: updated.id,
    seed: updated.seed,
    startTxSig: updated.start_tx_sig,
    settleTxSig: updated.settle_tx_sig,
    moveLog: updated.move_log,
    state: toByteState(updated.state_json, {
      solanaTxSignature: updated.settle_tx_sig ?? updated.start_tx_sig,
    }),
  });
}
