/**
 * Server-only CoinGecko client. The API key is read from process.env here and
 * never sent to the browser: the client only ever talks to /api/quote.
 */
import { CODES, type CurrencyCode } from "@/lib/currencies";
import { crossRate } from "@/lib/convert";

export type CoinGeckoMode = "pro" | "demo" | "public";

export interface CoinGeckoConfig {
  mode: CoinGeckoMode;
  baseUrl: string;
  headers: Record<string, string>;
}

/**
 * COINGECKO_API_KEY  - your key (never commit it)
 * COINGECKO_API_PLAN - "pro" (Analyst / Lite / Pro keys, pro-api.coingecko.com)
 *                      or "demo" (free Demo keys, api.coingecko.com).
 *                      Defaults to "pro" when a key is set, because the hackathon
 *                      key is an Analyst-plan key.
 * With no key at all we fall back to the keyless public endpoint (low rate limit,
 * fine for local testing only).
 */
export function getCoinGeckoConfig(env: Record<string, string | undefined> = process.env): CoinGeckoConfig {
  const key = env.COINGECKO_API_KEY?.trim();
  const plan = env.COINGECKO_API_PLAN?.trim().toLowerCase();
  if (!key) return { mode: "public", baseUrl: "https://api.coingecko.com/api/v3", headers: {} };
  if (plan === "demo") {
    return { mode: "demo", baseUrl: "https://api.coingecko.com/api/v3", headers: { "x-cg-demo-api-key": key } };
  }
  return { mode: "pro", baseUrl: "https://pro-api.coingecko.com/api/v3", headers: { "x-cg-pro-api-key": key } };
}

export type RateSource = "direct" | "derived";

export interface Quote {
  /** Price of 1 USDC in each currency. */
  usdc: Record<CurrencyCode, number>;
  /** Price of 1 SOL in each currency. */
  sol: Record<CurrencyCode, number>;
  /** SOL 24h change in % (USD). */
  solChange24h: number | null;
  /** "direct" = CoinGecko /simple/price; "derived" = CoinGecko /exchange_rates cross rate. */
  sources: Record<CurrencyCode, RateSource>;
  mode: CoinGeckoMode;
  /** When CoinGecko last updated the USDC price (ISO). */
  sourceUpdatedAt: string | null;
  /** When this server fetched it (ISO). */
  fetchedAt: string;
}

export type Fetcher = (url: string, init: { headers: Record<string, string> }) => Promise<unknown>;

const defaultFetcher: Fetcher = async (url, init) => {
  const res = await fetch(url, {
    headers: { accept: "application/json", ...init.headers },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`CoinGecko returned HTTP ${res.status} for ${new URL(url).pathname}`);
  return res.json();
};

type SimplePrice = Record<string, Record<string, number | undefined> | undefined>;
type ExchangeRates = { rates?: Record<string, { value?: number } | undefined> };

let supportedCache: { at: number; mode: CoinGeckoMode; list: string[] } | null = null;
const SUPPORTED_TTL_MS = 12 * 60 * 60 * 1000;

/** Which of our currencies CoinGecko officially lists in /simple/supported_vs_currencies. */
export async function getSupported(cfg: CoinGeckoConfig, fetcher: Fetcher = defaultFetcher): Promise<string[]> {
  if (supportedCache && supportedCache.mode === cfg.mode && Date.now() - supportedCache.at < SUPPORTED_TTL_MS) {
    return supportedCache.list;
  }
  const list = (await fetcher(`${cfg.baseUrl}/simple/supported_vs_currencies`, { headers: cfg.headers })) as string[];
  if (!Array.isArray(list)) throw new Error("Unexpected supported_vs_currencies response");
  supportedCache = { at: Date.now(), mode: cfg.mode, list };
  return list;
}

export function _resetCoinGeckoCaches() {
  supportedCache = null;
  quoteCache = null;
}

/** Fetch USDC + SOL prices in all app currencies, deriving the unlisted ones. */
export async function fetchQuote(cfg: CoinGeckoConfig, fetcher: Fetcher = defaultFetcher): Promise<Quote> {
  const supported = await getSupported(cfg, fetcher);
  const lower = (c: CurrencyCode) => c.toLowerCase();
  const direct = CODES.filter((c) => supported.includes(lower(c)));
  const derived = CODES.filter((c) => !supported.includes(lower(c)));

  const vs = Array.from(new Set(["usd", ...direct.map(lower)])).join(",");
  const price = (await fetcher(
    `${cfg.baseUrl}/simple/price?ids=usd-coin,solana&vs_currencies=${vs}&include_24hr_change=true&include_last_updated_at=true`,
    { headers: cfg.headers },
  )) as SimplePrice;

  const usdcUsd = price["usd-coin"]?.usd;
  const solUsd = price.solana?.usd;
  if (typeof usdcUsd !== "number" || typeof solUsd !== "number") throw new Error("CoinGecko returned no USD price");

  const usdc = {} as Record<CurrencyCode, number>;
  const sol = {} as Record<CurrencyCode, number>;
  const sources = {} as Record<CurrencyCode, RateSource>;

  for (const c of direct) {
    const u = price["usd-coin"]?.[lower(c)];
    const s = price.solana?.[lower(c)];
    if (typeof u === "number" && typeof s === "number") {
      usdc[c] = u;
      sol[c] = s;
      sources[c] = "direct";
    } else {
      derived.push(c);
    }
  }

  if (derived.length) {
    const ex = (await fetcher(`${cfg.baseUrl}/exchange_rates`, { headers: cfg.headers })) as ExchangeRates;
    const btcUsd = ex.rates?.usd?.value;
    for (const c of derived) {
      const btcTarget = ex.rates?.[lower(c)]?.value;
      if (typeof btcUsd !== "number" || typeof btcTarget !== "number") {
        throw new Error(`CoinGecko has no rate for ${c}`);
      }
      usdc[c] = crossRate(usdcUsd, btcTarget, btcUsd);
      sol[c] = crossRate(solUsd, btcTarget, btcUsd);
      sources[c] = "derived";
    }
  }

  const updated = price["usd-coin"]?.last_updated_at;
  return {
    usdc,
    sol,
    solChange24h: typeof price.solana?.usd_24h_change === "number" ? price.solana.usd_24h_change : null,
    sources,
    mode: cfg.mode,
    sourceUpdatedAt: typeof updated === "number" ? new Date(updated * 1000).toISOString() : null,
    fetchedAt: new Date().toISOString(),
  };
}

let quoteCache: { at: number; mode: CoinGeckoMode; quote: Quote } | null = null;
export const QUOTE_TTL_MS = 30_000;

/** Cached quote (30 s). On a CoinGecko error, serves the last good quote marked stale. */
export async function getQuote(): Promise<{ quote: Quote; stale: boolean; cached: boolean }> {
  const cfg = getCoinGeckoConfig();
  if (quoteCache && quoteCache.mode === cfg.mode && Date.now() - quoteCache.at < QUOTE_TTL_MS) {
    return { quote: quoteCache.quote, stale: false, cached: true };
  }
  try {
    const quote = await fetchQuote(cfg);
    quoteCache = { at: Date.now(), mode: cfg.mode, quote };
    return { quote, stale: false, cached: false };
  } catch (err) {
    if (quoteCache && quoteCache.mode === cfg.mode && Date.now() - quoteCache.at < 10 * 60_000) {
      return { quote: quoteCache.quote, stale: true, cached: true };
    }
    throw err;
  }
}

export interface Sparkline {
  /** SOL price in USD, hourly points over the last 7 days (CoinGecko /coins/markets sparkline). */
  prices: number[];
  change7d: number | null;
  sourceUpdatedAt: string | null;
}

type MarketsRow = { sparkline_in_7d?: { price?: unknown }; last_updated?: string };

/** Parse a /coins/markets?sparkline=true row into a clean, finite price series. */
export function parseSparkline(rows: unknown): Sparkline {
  const row = Array.isArray(rows) ? (rows[0] as MarketsRow | undefined) : undefined;
  const raw = row?.sparkline_in_7d?.price;
  const prices = Array.isArray(raw) ? raw.filter((n): n is number => typeof n === "number" && Number.isFinite(n)) : [];
  if (prices.length < 2) throw new Error("CoinGecko returned no sparkline");
  const first = prices[0];
  const last = prices[prices.length - 1];
  return {
    prices,
    change7d: first > 0 ? ((last - first) / first) * 100 : null,
    sourceUpdatedAt: typeof row?.last_updated === "string" ? row.last_updated : null,
  };
}

let sparkCache: { at: number; mode: CoinGeckoMode; data: Sparkline } | null = null;
const SPARK_TTL_MS = 10 * 60_000;

/** SOL 7-day sparkline, cached 10 minutes (one CoinGecko call). */
export async function getSolSparkline(fetcher: Fetcher = defaultFetcher): Promise<Sparkline> {
  const cfg = getCoinGeckoConfig();
  if (sparkCache && sparkCache.mode === cfg.mode && Date.now() - sparkCache.at < SPARK_TTL_MS) return sparkCache.data;
  try {
    const rows = await fetcher(`${cfg.baseUrl}/coins/markets?vs_currency=usd&ids=solana&sparkline=true`, { headers: cfg.headers });
    const data = parseSparkline(rows);
    sparkCache = { at: Date.now(), mode: cfg.mode, data };
    return data;
  } catch (err) {
    if (sparkCache && sparkCache.mode === cfg.mode) return sparkCache.data;
    throw err;
  }
}
