import { NextResponse } from "next/server";
import { getStorageMode } from "@/lib/db/runs";
import {
  getProgramId,
  isCustomProgramConfigured,
  SOLANA_RPC_URL,
} from "@/lib/solana/program";
import { isServerSettlementEnabled } from "@/lib/solana/serverSigner";

export async function GET() {
  return NextResponse.json({
    ok: true,
    game: "SOL BREACH",
    storage: getStorageMode(),
    cluster: "devnet",
    rpcUrl: SOLANA_RPC_URL,
    solanaProgramId: getProgramId().toBase58(),
    customProgramConfigured: isCustomProgramConfigured(),
    serverAutoSettle: isServerSettlementEnabled(),
  });
}
