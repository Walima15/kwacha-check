import { NextResponse } from "next/server";
import { getQuote } from "@/lib/server/coingecko";

// Runs on the server only, so COINGECKO_API_KEY never reaches the browser.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { quote, stale, cached } = await getQuote();
    return NextResponse.json(
      { ok: true, stale, cached, ...quote },
      {
        headers: {
          "Cache-Control": "public, max-age=0, must-revalidate",
          // Shared CDN cache for 30 s (Netlify reads Netlify-CDN-Cache-Control, others CDN-Cache-Control).
          "Netlify-CDN-Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
          "CDN-Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not reach CoinGecko";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
