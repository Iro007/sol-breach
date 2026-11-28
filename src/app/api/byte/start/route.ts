import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createRunRecord } from "@/lib/db/runs";
import { createInitialGameState, toByteState } from "@/lib/game/engine";
import { resolveOrigin } from "@/lib/byte/apiHelpers";
import { tryServerStartRunOnChain } from "@/lib/solana/serverSigner";

export async function POST(req: NextRequest) {
  let body: { agentName?: unknown } = {};
  try {
    body = (await req.json()) as { agentName?: unknown };
  } catch {
    body = {};
  }

  const rawName =
    typeof body.agentName === "string" ? body.agentName.trim() : "";
  const callsign = (rawName || "ByteAgent").slice(0, 24);
  const runId = `run_${crypto.randomBytes(6).toString("hex")}`;
  const apiKey = `sb_${crypto.randomBytes(18).toString("hex")}`;
  const seed = crypto.randomInt(100_000, 2_000_000_000);

  const initialState = createInitialGameState({
    runId,
    callsign,
    seed,
  });

  const startTxSig = await tryServerStartRunOnChain({
    runId,
    seed,
    callsign,
    isAiAgent: true,
  });

  const stored = await createRunRecord({
    id: runId,
    apiKey,
    callsign,
    isAiAgent: true,
    state: initialState,
    startTxSig,
  });

  const origin = resolveOrigin(req);
  const watchUrl = `${origin}/watch/${runId}`;

  return NextResponse.json(
    {
      apiKey,
      ...toByteState(stored.state_json, {
        solanaTxSignature: stored.start_tx_sig,
        watchUrl,
      }),
    },
    { status: 201 }
  );
}
