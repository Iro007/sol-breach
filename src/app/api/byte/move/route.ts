import { NextRequest, NextResponse } from "next/server";
import { authenticateByteRun, commitByteAction } from "@/lib/byte/apiHelpers";
import { applyMove } from "@/lib/game/engine";
import type { Direction } from "@/lib/game/types";

export async function POST(req: NextRequest) {
  const auth = await authenticateByteRun(req);
  if ("response" in auth) return auth.response;

  let body: { dir?: unknown } = {};
  try {
    body = (await req.json()) as { dir?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const result = applyMove(auth.run.state_json, body.dir as Direction);
  return commitByteAction({ req, run: auth.run, result });
}
