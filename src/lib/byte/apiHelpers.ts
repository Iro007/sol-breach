import { after, NextRequest, NextResponse } from "next/server";
import {
  getRunByApiKey,
  attachTxSignature,
  updateRunRecord,
  type PublicRunSummary,
} from "@/lib/db/runs";
import { toByteState } from "@/lib/game/engine";
import type { EngineResult } from "@/lib/game/types";
import { isServerSettlementEnabled, tryServerSettleRunOnChain } from "@/lib/solana/serverSigner";

export function resolveOrigin(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const proto = req.headers.get("x-forwarded-proto") || "http";
  const host =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    "localhost:3000";
  return `${proto}://${host}`;
}

export function extractBearerToken(req: NextRequest): string | null {
  const header = req.headers.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export async function authenticateByteRun(
  req: NextRequest
): Promise<{ run: PublicRunSummary } | { response: NextResponse }> {
  const token = extractBearerToken(req);
  if (!token) {
    return {
      response: NextResponse.json(
        { error: "Missing Authorization: Bearer <apiKey> header." },
        { status: 401 }
      ),
    };
  }

  const run = await getRunByApiKey(token);
  if (!run) {
    return {
      response: NextResponse.json(
        { error: "Invalid or unknown run apiKey." },
        { status: 401 }
      ),
    };
  }

  return { run };
}

export async function commitByteAction(params: {
  req: NextRequest;
  run: PublicRunSummary;
  result: EngineResult;
}): Promise<NextResponse> {
  const { req, run, result } = params;
  const origin = resolveOrigin(req);
  const watchUrl = `${origin}/watch/${run.id}`;

  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error || "Invalid action.",
        ...toByteState(result.state, {
          solanaTxSignature: run.settle_tx_sig ?? run.start_tx_sig,
          watchUrl,
        }),
      },
      { status: 400 }
    );
  }

  const updated = await updateRunRecord({
    runId: run.id,
    expectedTurn: run.turn,
    nextState: result.state,
  });
  if (updated.phase === "finished" && updated.start_tx_sig && !updated.settle_tx_sig && isServerSettlementEnabled()) {
    after(async () => {
      const signature = await tryServerSettleRunOnChain(updated.state_json);
      if (signature) await attachTxSignature({ runId: updated.id, settleTxSig: signature });
    });
  }

  return NextResponse.json(
    toByteState(updated.state_json, {
      solanaTxSignature: updated.settle_tx_sig ?? updated.start_tx_sig,
      watchUrl,
    })
  );
}
