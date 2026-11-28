import { NextRequest, NextResponse } from "next/server";
import { authenticateByteRun, commitByteAction } from "@/lib/byte/apiHelpers";
import { applyAbility } from "@/lib/game/engine";
import type { AbilityKind } from "@/lib/game/types";

export async function POST(req: NextRequest) {
  const auth = await authenticateByteRun(req);
  if ("response" in auth) return auth.response;

  let body: { kind?: unknown } = {};
  try {
    body = (await req.json()) as { kind?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const result = applyAbility(auth.run.state_json, body.kind as AbilityKind);
  return commitByteAction({ req, run: auth.run, result });
}
