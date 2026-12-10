import { NextResponse } from "next/server";
import { getSolSparkline } from "@/lib/server/coingecko";

// SOL 7-day price line for the quote card. Real CoinGecko data only; server-side key.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getSolSparkline();
    return NextResponse.json(
      { ok: true, ...data },
      {
        headers: {
          "Cache-Control": "public, max-age=0, must-revalidate",
          "Netlify-CDN-Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200",
          "CDN-Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200",
        },
      },
    );
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Sparkline unavailable" }, { status: 502 });
  }
}
