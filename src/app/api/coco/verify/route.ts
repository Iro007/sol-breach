import { NextRequest, NextResponse } from "next/server";
import type { Hex } from "viem";
import {
  buildCocoLoginMessage,
  verifyCocoWalletSignature,
} from "@/lib/coco/verifySignature";

export async function POST(req: NextRequest) {
  let body: {
    address?: unknown;
    issuedAt?: unknown;
    signature?: unknown;
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const address =
    typeof body.address === "string" && /^0x[a-fA-F0-9]{40}$/.test(body.address)
      ? (body.address as Hex)
      : null;
  const issuedAt = Number(body.issuedAt);
  const signature =
    typeof body.signature === "string" && body.signature.startsWith("0x")
      ? (body.signature as Hex)
      : null;

  if (!address || !signature || !Number.isFinite(issuedAt)) {
    return NextResponse.json({ error: "INVALID_PARAMS" }, { status: 400 });
  }

  // Reject stale replay signatures beyond +-5 minutes
  if (Math.abs(Date.now() - issuedAt) > 5 * 60 * 1000) {
    return NextResponse.json({ error: "EXPIRED_TIMESTAMP" }, { status: 401 });
  }

  const message = buildCocoLoginMessage(address, issuedAt);
  const valid = await verifyCocoWalletSignature(address, message, signature);
  if (!valid) {
    return NextResponse.json({ error: "BAD_SIGNATURE" }, { status: 401 });
  }

  return NextResponse.json({ verified: true, address, chainId: 137 });
}
