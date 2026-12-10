import { NextRequest, NextResponse } from "next/server";
import { generateKeyPairSigner } from "@solana/kit";
import { getQuote } from "@/lib/server/coingecko";
import { isCurrencyCode } from "@/lib/currencies";
import { localToUsdc } from "@/lib/convert";
import { buildTransferRequestUrl, isNetwork, isValidAddress, NETWORKS } from "@/lib/solana";

export const dynamic = "force-dynamic";

/**
 * Create a payment request. The server locks the CoinGecko rate at this moment,
 * converts the local amount to USDC and returns a Solana Pay URL with a fresh,
 * unique reference key so the payment can be found on-chain later.
 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  const amount = Number(body.amount);
  const currency = body.currency;
  const recipient = typeof body.recipient === "string" ? body.recipient.trim() : "";
  const network = body.network;
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 80) : "";

  if (!(amount > 0) || amount > 1e12) return bad("Enter an amount greater than zero");
  if (!isCurrencyCode(currency)) return bad("Unsupported currency");
  if (!isNetwork(network)) return bad("Unknown network");
  if (!isValidAddress(recipient)) return bad("That is not a valid Solana wallet address");

  try {
    const { quote, stale } = await getQuote();
    const rate = quote.usdc[currency];
    const usdcAmount = localToUsdc(amount, rate);
    if (usdcAmount < 0.01) return bad("That is less than 0.01 USDC. Try a bigger amount.");
    const reference = (await generateKeyPairSigner()).address;
    const label = process.env.NEXT_PUBLIC_MERCHANT_LABEL?.trim() || "Kwacha Check";
    const message = note || `Payment of ${amount} ${currency}`;
    const url = buildTransferRequestUrl({ recipient, amount: usdcAmount, network, reference, label, message });

    return NextResponse.json({
      ok: true,
      url,
      reference,
      recipient,
      network,
      mint: NETWORKS[network].usdcMint,
      localAmount: amount,
      currency,
      usdcAmount,
      rate,
      rateSource: quote.sources[currency],
      rateStale: stale,
      lockedAt: new Date().toISOString(),
      label,
      message,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not create payment";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

function bad(error: string) {
  return NextResponse.json({ ok: false, error }, { status: 400 });
}
