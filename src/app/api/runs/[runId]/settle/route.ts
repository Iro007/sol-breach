import { NextRequest, NextResponse } from "next/server";
import { attachTxSignature, getRunById } from "@/lib/db/runs";
import { tryServerSettleRunOnChain } from "@/lib/solana/serverSigner";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ runId: string }> }
) {
  const { runId } = await context.params;
  const run = await getRunById(runId);
  if (!run) {
    return NextResponse.json({ error: "Run not found." }, { status: 404 });
  }

  let body: { settleTxSig?: unknown; startTxSig?: unknown } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    body = {};
  }

  let settleTxSig =
    typeof body.settleTxSig === "string" && body.settleTxSig.trim()
      ? body.settleTxSig.trim()
      : undefined;
  const startTxSig =
    typeof body.startTxSig === "string" && body.startTxSig.trim()
      ? body.startTxSig.trim()
      : undefined;

  if (!settleTxSig && !startTxSig && run.phase === "finished") {
    const serverSig = await tryServerSettleRunOnChain(run.state_json);
    if (serverSig) settleTxSig = serverSig;
  }

  const updated = await attachTxSignature({
    runId,
    startTxSig,
    settleTxSig,
  });

  return NextResponse.json({
    ok: true,
    startTxSig: updated?.start_tx_sig ?? null,
    settleTxSig: updated?.settle_tx_sig ?? null,
  });
}
