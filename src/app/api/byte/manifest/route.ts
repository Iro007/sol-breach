import { NextRequest, NextResponse } from "next/server";
import { resolveOrigin } from "@/lib/byte/apiHelpers";
import { buildByteManifest } from "@/lib/byte/manifest";

export async function GET(req: NextRequest) {
  const origin = resolveOrigin(req);
  const markdown = buildByteManifest(origin);
  const format = req.nextUrl.searchParams.get("format");

  if (format === "json") {
    return NextResponse.json({ baseUrl: origin, markdown });
  }

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
    },
  });
}
