import { NextRequest, NextResponse } from "next/server";
import { authenticateByteRun, resolveOrigin } from "@/lib/byte/apiHelpers";
import { toByteState } from "@/lib/game/engine";

export async function GET(req: NextRequest) {
  const auth = await authenticateByteRun(req);
  if ("response" in auth) return auth.response;

  const { run } = auth;
  const origin = resolveOrigin(req);
  return NextResponse.json(
    toByteState(run.state_json, {
      solanaTxSignature: run.settle_tx_sig ?? run.start_tx_sig,
      watchUrl: `${origin}/watch/${run.id}`,
    })
  );
}
