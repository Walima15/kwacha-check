import { NextRequest, NextResponse } from "next/server";
import { isNetwork, isValidAddress, NETWORKS } from "@/lib/solana";
import { fetchTransaction, lookupIncomingUsdc } from "@/lib/server/solana-history";
import { parseIncomingUsdc } from "@/lib/onchain";

export const dynamic = "force-dynamic";

/**
 * Verify a shared receipt on-chain. If `recipient` is omitted, the parser still
 * needs a merchant address; without it we return the raw confirmation state.
 */
export async function GET(req: NextRequest) {
  const signature = req.nextUrl.searchParams.get("signature")?.trim() ?? "";
  const network = req.nextUrl.searchParams.get("network");
  const recipient = req.nextUrl.searchParams.get("recipient")?.trim() ?? "";

  if (!isNetwork(network) || signature.length < 32) {
    return NextResponse.json({ ok: false, error: "Missing or invalid signature or network" }, { status: 400 });
  }

  try {
    if (recipient && isValidAddress(recipient)) {
      const payment = await lookupIncomingUsdc(signature, network, recipient);
      if (payment) return NextResponse.json({ ok: true, found: true, payment });
      // Shared links can carry a stale "to" address. Fall through and read the
      // signature itself so a real payment is not reported as missing.
    }

    const tx = await fetchTransaction(signature, network);
    if (!tx) return NextResponse.json({ ok: true, found: false });

    const owners = new Set<string>();
    for (const row of [...(tx.meta?.preTokenBalances ?? []), ...(tx.meta?.postTokenBalances ?? [])]) {
      if (row.mint === NETWORKS[network].usdcMint && row.owner) owners.add(row.owner);
    }
    for (const owner of owners) {
      const payment = parseIncomingUsdc(tx, { signature, mint: NETWORKS[network].usdcMint, recipient: owner });
      if (payment) return NextResponse.json({ ok: true, found: true, payment });
    }
    return NextResponse.json({
      ok: true,
      found: true,
      payment: {
        signature,
        recipient: "",
        payer: null,
        usdcAmount: 0,
        confirmedAt: typeof tx.blockTime === "number" ? new Date(tx.blockTime * 1000).toISOString() : new Date().toISOString(),
        status: tx.meta?.err ? "failed" : "confirmed",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not read Solana";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
