import { NextRequest, NextResponse } from "next/server";
import { address, createSolanaRpc, type Signature } from "@solana/kit";
import { findReference, FindReferenceError, validateTransfer, ValidateTransferError } from "@solana/pay";
import { isNetwork, isValidAddress, NETWORKS, serverRpc } from "@/lib/solana";
import { lookupPayer } from "@/lib/server/solana-history";

export const dynamic = "force-dynamic";

/**
 * Poll target: has a transaction carrying this reference landed, and does it
 * pay the right recipient the right USDC amount? Uses Solana Pay's
 * findReference + validateTransfer against the chosen cluster.
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const reference = p.get("reference") ?? "";
  const recipient = p.get("recipient") ?? "";
  const network = p.get("network");
  const amount = Number(p.get("amount"));

  if (!isNetwork(network) || !isValidAddress(reference) || !isValidAddress(recipient) || !(amount > 0)) {
    return NextResponse.json({ status: "error", error: "Missing or invalid parameters" }, { status: 400 });
  }

  const rpc = createSolanaRpc(serverRpc(network));
  let signature: Signature;
  let blockTime: number | null = null;
  try {
    const found = await findReference(rpc, address(reference), { commitment: "confirmed" });
    if (found.err) return NextResponse.json({ status: "failed", signature: found.signature, error: "Transaction failed on-chain" });
    signature = found.signature;
    blockTime = found.blockTime === null ? null : Number(found.blockTime);
  } catch (err) {
    if (err instanceof FindReferenceError) return NextResponse.json({ status: "pending" });
    return NextResponse.json({ status: "pending", warning: errMsg(err) });
  }

  try {
    await validateTransfer(
      rpc,
      signature,
      { recipient: address(recipient), amount, splToken: address(NETWORKS[network].usdcMint), reference: address(reference) },
      { commitment: "confirmed" },
    );
    const payer = await lookupPayer(String(signature), network, recipient);
    return NextResponse.json({ status: "confirmed", signature, blockTime, payer });
  } catch (err) {
    if (err instanceof ValidateTransferError) {
      return NextResponse.json({ status: "invalid", signature, error: err.message });
    }
    // RPC hiccup or the transaction is not yet visible at this commitment: keep polling.
    return NextResponse.json({ status: "pending", signature, warning: errMsg(err) });
  }
}

function errMsg(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}
