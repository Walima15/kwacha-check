"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useWallet } from "@solana/wallet-adapter-react";
import { formatMoney } from "@/lib/currencies";
import { formatToken } from "@/lib/convert";
import { estimateLocalAmount, loadHistory, mergeHistory, upsertHistory, type HistoryStore } from "@/lib/history";
import { receiptFromHistory, receiptPath } from "@/lib/receipt-share";
import { explorerTxUrl, isValidAddress, NETWORKS, shortAddress } from "@/lib/solana";
import type { HistoryEntry, QuoteResponse } from "@/lib/types";
import { useNetwork } from "./Providers";
import { AppNav } from "./AppNav";
import { LanguageSwitch } from "./LanguageSwitch";
import { useI18n } from "./LocaleProvider";
import { SiteFooter } from "./SiteFooter";
import { Wordmark } from "./Logo";
import { WalletButton } from "./WalletButton";
import { NetworkSwitch } from "./NetworkSwitch";

const RECIPIENT_KEY = "kwacha-check:recipient";

function browserStore(): HistoryStore {
  return window.localStorage;
}

export function HistoryView() {
  const { network, setNetwork } = useNetwork();
  const { publicKey } = useWallet();
  const { t } = useI18n();
  const [recipient, setRecipient] = useState("");
  const [rows, setRows] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quote, setQuote] = useState<QuoteResponse | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(RECIPIENT_KEY) ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate merchant wallet
    if (saved) setRecipient(saved);
    fetch("/api/quote")
      .then((r) => r.json())
      .then((d) => d.ok && setQuote(d))
      .catch(() => {});
  }, []);

  const wallet = recipient || publicKey?.toBase58() || "";
  const valid = isValidAddress(wallet);

  const refresh = useCallback(async () => {
    if (!valid) {
      setRows(loadHistory(browserStore(), undefined, network).map((e) => estimateLocalAmount(e, quote?.usdc.ZMW)));
      return;
    }
    setLoading(true);
    setError(null);
    const local = loadHistory(browserStore(), wallet.trim(), network);
    try {
      const res = await fetch(`/api/history?recipient=${encodeURIComponent(wallet.trim())}&network=${network}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Could not read Solana");
      const chain: HistoryEntry[] = (data.payments as Array<Record<string, unknown>>).map((p) => ({
        signature: String(p.signature),
        network,
        recipient: wallet.trim(),
        payer: typeof p.payer === "string" ? p.payer : null,
        localAmount: null,
        currency: null,
        usdcAmount: Number(p.usdcAmount) || 0,
        rate: null,
        status: p.status === "failed" ? "failed" : "confirmed",
        confirmedAt: typeof p.confirmedAt === "string" ? p.confirmedAt : new Date().toISOString(),
        message: "",
        reference: null,
        lockedAt: null,
        rateSource: null,
        zmwEstimated: false,
        source: "chain" as const,
      }));
      const merged = mergeHistory(local, chain).map((e) => estimateLocalAmount(e, quote?.usdc.ZMW));
      for (const row of merged) upsertHistory(browserStore(), row);
      setRows(merged);
    } catch (e) {
      setRows(local.map((row) => estimateLocalAmount(row, quote?.usdc.ZMW)));
      setError(e instanceof Error ? e.message : "Could not read Solana");
    } finally {
      setLoading(false);
    }
  }, [network, quote?.usdc.ZMW, wallet, valid]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load history when wallet or network changes
    refresh();
  }, [refresh]);

  const totals = useMemo(() => {
    const confirmed = rows.filter((r) => r.status === "confirmed");
    return {
      count: confirmed.length,
      usdc: confirmed.reduce((s, r) => s + r.usdcAmount, 0),
    };
  }, [rows]);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-4 pb-16 pt-4 sm:px-6">
      <header className="flex items-center gap-3">
        <Link href="/" aria-label="Kwacha Check home">
          <Wordmark />
        </Link>
        <div className="ml-auto flex min-w-0 items-center gap-2">
          <div className="hidden sm:block">
            <LanguageSwitch />
          </div>
          <WalletButton />
        </div>
      </header>
      <div className="mt-3 sm:hidden">
        <LanguageSwitch />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <AppNav />
        <NetworkSwitch network={network} onChange={setNetwork} disabled={false} />
      </div>

      <main className="mt-6">
        <h1 className="font-display text-[28px] font-medium tracking-[-0.03em]">{t("history.title")}</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-fg-2">{t("history.intro")}</p>

        <label htmlFor="history-wallet" className="mt-6 block font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-fg-3">
          {t("history.wallet")}
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="history-wallet"
            value={wallet}
            onChange={(e) => setRecipient(e.target.value.trim())}
            placeholder={t("recipient.placeholder")}
            spellCheck={false}
            className="h-[52px] min-w-0 flex-1 rounded-2xl border border-hairline bg-void/50 px-4 font-mono text-[13px] text-fg outline-none focus:border-molten/60"
          />
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="h-[52px] shrink-0 rounded-2xl border border-hairline-2 bg-surface-2 px-4 text-[13px] font-semibold text-fg"
          >
            {loading ? t("history.looking") : t("history.refresh")}
          </button>
        </div>
        {publicKey && publicKey.toBase58() !== wallet && (
          <button type="button" onClick={() => setRecipient(publicKey.toBase58())} className="mt-2 min-h-[44px] text-[12.5px] font-semibold text-molten">
            {t("recipient.useMine")}
          </button>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="panel rounded-[22px] p-4">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-3">{t("history.confirmed")}</p>
            <p className="num mt-1 font-display text-[22px]">{totals.count}</p>
          </div>
          <div className="panel rounded-[22px] p-4">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-3">{t("history.usdcIn")}</p>
            <p className="num mt-1 font-display text-[22px]">{formatToken(totals.usdc)}</p>
          </div>
        </div>

        {error && (
          <p className="mt-4 text-[13px] text-danger">
            {error}. {t("history.errorSuffix")}
          </p>
        )}

        <ul className="mt-5 space-y-3">
          {rows.length === 0 && (
            <li className="panel rounded-[24px] p-5 text-[14px] text-fg-2">
              {t("history.empty", { network: NETWORKS[network].label })}
            </li>
          )}
          {rows.map((row) => {
            const explorer = explorerTxUrl(row.signature, row.network);
            const local =
              row.localAmount != null && row.currency
                ? `${formatMoney(row.localAmount, row.currency)}${row.zmwEstimated ? ` ${t("history.est")}` : ""}`
                : "ZMW —";
            return (
              <li key={`${row.network}:${row.signature}`} className="panel rounded-[24px] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="num font-display text-[20px] tracking-tight">{local}</p>
                    <p className="num mt-1 font-mono text-[13px] text-molten">{formatToken(row.usdcAmount)} USDC</p>
                  </div>
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-wider ${
                      row.status === "confirmed" ? "border-glacier/40 text-glacier" : "border-danger/40 text-danger"
                    }`}
                  >
                    {row.status}
                  </span>
                </div>
                <dl className="mt-3 space-y-1.5 text-[12.5px] text-fg-2">
                  <div className="flex justify-between gap-3">
                    <dt className="text-fg-3">{t("history.when")}</dt>
                    <dd>{new Date(row.confirmedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-fg-3">{t("history.payer")}</dt>
                    <dd className="font-mono">{row.payer ? shortAddress(row.payer, 4) : t("history.unknown")}</dd>
                  </div>
                  {row.message && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-fg-3">{t("history.for")}</dt>
                      <dd className="text-right">{row.message}</dd>
                    </div>
                  )}
                </dl>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={receiptPath(receiptFromHistory(row))}
                    className="inline-flex min-h-[44px] items-center rounded-full border border-hairline-2 px-3 text-[12.5px] font-semibold"
                  >
                    {t("history.receipt")}
                  </Link>
                  <a
                    href={explorer}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center rounded-full border border-hairline-2 px-3 text-[12.5px] font-semibold"
                  >
                    Explorer ↗
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
        <SiteFooter />
      </main>
    </div>
  );
}
