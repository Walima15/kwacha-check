"use client";

import { AnimatePresence, motion } from "motion/react";
import { formatMoney, type CurrencyCode } from "@/lib/currencies";
import { formatToken } from "@/lib/convert";
import type { QuoteResponse } from "@/lib/types";
import { CoinGeckoMark } from "./Logo";
import { useI18n } from "./LocaleProvider";
import { CountdownRing } from "./ui/CountdownRing";
import { Sparkline } from "./ui/Sparkline";

export interface SparkData {
  prices: number[];
  change7d: number | null;
}

export function QuoteCard({
  quote,
  quoteError,
  currency,
  usdc,
  sol,
  rate,
  solRate,
  ageSec,
  refreshProgress,
  spark,
}: {
  quote: QuoteResponse | null;
  quoteError: string | null;
  currency: CurrencyCode;
  usdc: number | null;
  sol: number | null;
  rate: number | undefined;
  solRate: number | undefined;
  ageSec: number | null;
  refreshProgress: number;
  spark: SparkData | null;
}) {
  const { t } = useI18n();
  const offline = !!quoteError && !quote;
  return (
    <section className="panel ring-molten overflow-hidden rounded-[28px]" aria-label="Live quote">
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-molten/20 blur-[80px]" />
      <div className="pointer-events-none absolute -bottom-28 -left-16 h-56 w-56 rounded-full bg-glacier/10 blur-[80px]" />

      <div className="relative p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-fg-3">{t("quote.customerPays")}</p>
          <LiveBadge ageSec={ageSec} stale={!!quote?.stale} error={offline} progress={refreshProgress} t={t} />
        </div>

        <div className="mt-3 flex items-baseline gap-2.5">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={usdc !== null ? formatToken(usdc) : "none"}
              initial={{ y: 12, opacity: 0, filter: "blur(4px)" }}
              animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
              exit={{ y: -12, opacity: 0, filter: "blur(4px)" }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="num font-display text-[44px] font-semibold leading-none tracking-[-0.04em] text-molten-grad sm:text-[52px]"
            >
              {usdc !== null ? formatToken(usdc) : "—"}
            </motion.p>
          </AnimatePresence>
          <span className="font-display text-[16px] font-medium text-fg-2">USDC</span>
        </div>

        <p className="num mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-fg-2">
          <span>
            ≈ <span className="font-mono">{sol !== null ? formatToken(sol, 6) : "—"}</span> SOL
          </span>
          {quote?.solChange24h != null && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11.5px] ${
                quote.solChange24h >= 0 ? "bg-glacier/10 text-glacier" : "bg-ember/10 text-[#ff8a8f]"
              }`}
            >
              SOL {quote.solChange24h >= 0 ? "▲" : "▼"} {Math.abs(quote.solChange24h).toFixed(1)}% 24h
            </span>
          )}
        </p>

        <div className="mt-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-hairline bg-void/40">
          <div className="border-r border-hairline p-3.5">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">1 USDC</p>
            <p className="num mt-1 font-mono text-[15px] font-medium text-fg">{rate ? formatMoney(rate, currency, 2) : "—"}</p>
          </div>
          <div className="p-3.5">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">1 SOL</p>
            <p className="num mt-1 font-mono text-[15px] font-medium text-fg">{solRate ? formatMoney(solRate, currency, 0) : "—"}</p>
          </div>
        </div>

        {spark && spark.prices.length > 1 && (
          <div className="mt-4">
            <div className="mb-1 flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">
              <span>SOL / USD · 7D</span>
              {spark.change7d != null && (
                <span className={spark.change7d >= 0 ? "text-glacier" : "text-[#ff8a8f]"}>
                  {spark.change7d >= 0 ? "+" : ""}
                  {spark.change7d.toFixed(1)}%
                </span>
              )}
            </div>
            <Sparkline prices={spark.prices} up={(spark.change7d ?? 0) >= 0} />
          </div>
        )}

        {quote?.sources[currency] === "derived" && (
          <p className="mt-4 flex gap-2 text-[12px] leading-snug text-fg-3">
            <svg className="mt-0.5 shrink-0" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.2" />
              <path d="M7 6.2V10M7 4.2v.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <span>
              {t("quote.derived", { currency })}
            </span>
          </p>
        )}
        {offline && <p className="mt-3 text-[12.5px] text-danger">{t("quote.loadError", { error: quoteError ?? "" })}</p>}
      </div>

      <div className="relative flex items-center justify-between gap-3 border-t border-hairline bg-void/30 px-5 sm:px-6">
        <a
          href="https://www.coingecko.com/en/api"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap text-[11.5px] font-medium text-fg-2 transition hover:text-fg"
        >
          <CoinGeckoMark />
          Data by CoinGecko API
        </a>
        <span className="text-right text-[10.5px] leading-tight text-fg-3">{t("quote.locks")}</span>
      </div>
    </section>
  );
}

function LiveBadge({
  ageSec,
  stale,
  error,
  progress,
  t,
}: {
  ageSec: number | null;
  stale: boolean;
  error: boolean;
  progress: number;
  t: (key: "quote.offline" | "quote.loading" | "quote.cached" | "quote.live" | "quote.justNow" | "quote.ago", vars?: Record<string, string | number>) => string;
}) {
  if (error) return <span className="font-mono text-[11px] text-danger">{t("quote.offline")}</span>;
  if (ageSec === null) return <span className="font-mono text-[11px] text-fg-3">{t("quote.loading")}</span>;
  return (
    <span className="inline-flex items-center gap-2 font-mono text-[11px] text-fg-2" title="Next refresh">
      <span className={`live-dot h-1.5 w-1.5 rounded-full ${stale ? "bg-molten text-molten" : "bg-glacier text-glacier"}`} />
      {stale ? t("quote.cached") : t("quote.live")} · {ageSec < 5 ? t("quote.justNow") : t("quote.ago", { n: ageSec })}
      <CountdownRing progress={progress} />
    </span>
  );
}
