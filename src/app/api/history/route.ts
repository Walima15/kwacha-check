import { NextRequest, NextResponse } from "next/server";
import { isNetwork, isValidAddress } from "@/lib/solana";
import { listMerchantPayments } from "@/lib/server/solana-history";

export const dynamic = "force-dynamic";

/** On-chain USDC credits to a merchant wallet. No database; public Solana RPC only. */
export async function GET(req: NextRequest) {
  const recipient = req.nextUrl.searchParams.get("recipient")?.trim() ?? "";
  const network = req.nextUrl.searchParams.get("network");
  if (!isNetwork(network) || !isValidAddress(recipient)) {
    return NextResponse.json({ ok: false, error: "Missing or invalid recipient or network" }, { status: 400 });
  }
  try {
    const payments = await listMerchantPayments(recipient, network);
    return NextResponse.json({ ok: true, payments });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not read Solana";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
