import { NextRequest, NextResponse } from "next/server";
import { authenticateByteRun } from "@/lib/byte/apiHelpers";
import { attachTxSignature, getRunById } from "@/lib/db/runs";
import { tryServerSettleRunOnChain, verifyRunSettlementReceipt } from "@/lib/solana/serverSigner";

export async function POST(req: NextRequest, context: { params: Promise<{ runId: string }> }) {
  const { runId } = await context.params;
  const run = await getRunById(runId);
  if (!run) return NextResponse.json({ error: "Run not found." }, { status: 404 });
  if (run.phase !== "finished" || !run.start_tx_sig) {
    return NextResponse.json({ error: "A finished Devnet run is required." }, { status: 409 });
  }
  if (run.settle_tx_sig) {
    return NextResponse.json({ ok: true, startTxSig: run.start_tx_sig, settleTxSig: run.settle_tx_sig });
  }

  let signature: string | null;
  if (run.is_ai_agent) {
    const auth = await authenticateByteRun(req);
    if ("response" in auth) return auth.response;
    if (auth.run.id !== runId) return NextResponse.json({ error: "Wrong run." }, { status: 403 });
    signature = await tryServerSettleRunOnChain(run.state_json);
  } else {
    const body = await req.json().catch(() => null) as { settleTxSig?: unknown } | null;
    signature = typeof body?.settleTxSig === "string" ? body.settleTxSig.trim() : null;
    if (!signature || !run.player_wallet || !await verifyRunSettlementReceipt(run.state_json, run.player_wallet, signature)) {
      return NextResponse.json({ error: "El comprobante aún no está confirmado para esta partida." }, { status: 422 });
    }
  }

  if (!signature) {
    return NextResponse.json({ error: "No hay liquidación confirmada. Puedes reintentar." }, { status: 503 });
  }
  const updated = await attachTxSignature({ runId, settleTxSig: signature });
  return NextResponse.json({ ok: true, startTxSig: updated?.start_tx_sig, settleTxSig: updated?.settle_tx_sig });
}
