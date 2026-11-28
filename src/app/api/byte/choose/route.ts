import { NextRequest, NextResponse } from "next/server";
import { authenticateByteRun, commitByteAction } from "@/lib/byte/apiHelpers";
import { applyChoice } from "@/lib/game/engine";
import type { FloorChoice } from "@/lib/game/types";

export async function POST(req: NextRequest) {
  const auth = await authenticateByteRun(req);
  if ("response" in auth) return auth.response;

  let body: { choice?: unknown } = {};
  try {
    body = (await req.json()) as { choice?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const result = applyChoice(auth.run.state_json, body.choice as FloorChoice);
  return commitByteAction({ req, run: auth.run, result });
}
