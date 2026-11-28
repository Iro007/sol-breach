import { NextRequest } from "next/server";
import { authenticateByteRun, commitByteAction } from "@/lib/byte/apiHelpers";
import { applyRetreat } from "@/lib/game/engine";

export async function POST(req: NextRequest) {
  const auth = await authenticateByteRun(req);
  if ("response" in auth) return auth.response;

  const result = applyRetreat(auth.run.state_json);
  return commitByteAction({ req, run: auth.run, result });
}
