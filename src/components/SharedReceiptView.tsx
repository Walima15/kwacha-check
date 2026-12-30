"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatMoney } from "@/lib/currencies";
import { formatToken } from "@/lib/convert";
import { loadHistory, parseHistoryEntry, upsertHistory } from "@/lib/history";
import { decodeReceiptQuery, receiptFromHistory, whatsappShareUrl, type SharedReceipt } from "@/lib/receipt-share";
import { explorerTxUrl, NETWORKS, shortAddress } from "@/lib/solana";
import type { HistoryEntry } from "@/lib/types";
import { CoinGeckoCredit, Logo, Wordmark } from "./Logo";
import { LanguageSwitch } from "./LanguageSwitch";
import { useI18n } from "./LocaleProvider";

const OFFLINE_KEY = "kwacha-check:last-receipt";

function fmt(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" });
}

export function SharedReceiptView() {
  const params = useSearchParams();
  const { t } = useI18n();
  const shared = useMemo(() => decodeReceiptQuery(params), [params]);
  const [chainNote, setChainNote] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [cached] = useState<SharedReceipt | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(OFFLINE_KEY);
      if (!raw) return null;
      const entry = parseHistoryEntry(JSON.parse(raw));
      return entry ? receiptFromHistory(entry) : null;
    } catch {
      return null;
    }
  });
  const [live, setLive] = useState<SharedReceipt | null>(() => {
    if (!shared) return cached;
    if (typeof window === "undefined") return shared;
    const local = loadHistory(window.localStorage).find((e) => e.signature === shared.signature && e.network === shared.network);
    if (!local) return shared;
    return {
      ...shared,
      recipient: shared.recipient || local.recipient,
      payer: shared.payer || local.payer,
      localAmount: shared.localAmount ?? local.localAmount,
      currency: shared.currency ?? local.currency,
      usdcAmount: shared.usdcAmount ?? local.usdcAmount,
      rate: shared.rate ?? local.rate,
      lockedAt: shared.lockedAt || local.lockedAt,
      confirmedAt: shared.confirmedAt || local.confirmedAt,
      message: shared.message || local.message,
    };
  });

  useEffect(() => {
    if (!shared) return;
    const q = new URLSearchParams({ signature: shared.signature, network: shared.network });
    if (shared.recipient) q.set("recipient", shared.recipient);
    fetch(`/api/receipts?${q}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!data.ok) throw new Error(data.error || "Could not verify");
        if (!data.found) {
          setChainNote("notFound");
          return;
        }
        const p = data.payment as { recipient?: string; payer?: string | null; usdcAmount?: number; confirmedAt?: string; status?: string };
        setLive((prev) =>
          prev
            ? {
                ...prev,
                recipient: p.recipient || prev.recipient || null,
                payer: p.payer || prev.payer || null,
                usdcAmount: typeof p.usdcAmount === "number" && p.usdcAmount > 0 ? p.usdcAmount : prev.usdcAmount,
                confirmedAt: p.confirmedAt || prev.confirmedAt || null,
              }
            : prev,
        );
        setChainNote(p.status === "failed" ? "failed" : "verified");
        setOffline(false);
      })
      .catch(() => {
        setOffline(true);
        setChainNote("offline");
      });
  }, [shared]);

  useEffect(() => {
    if (!live?.signature || !live.network || !live.recipient) return;
    const entry: HistoryEntry = {
      signature: live.signature,
      network: live.network,
      recipient: live.recipient,
      payer: live.payer,
      localAmount: live.localAmount,
      currency: live.currency,
      usdcAmount: live.usdcAmount ?? 0,
      rate: live.rate,
      status: "confirmed",
      confirmedAt: live.confirmedAt || new Date().toISOString(),
      message: live.message,
      reference: live.reference,
      lockedAt: live.lockedAt,
      rateSource: null,
      zmwEstimated: false,
      source: "local",
    };
    try {
      window.localStorage.setItem(OFFLINE_KEY, JSON.stringify(entry));
      if (live.localAmount != null) upsertHistory(window.localStorage, entry);
    } catch {
      /* quota */
    }
  }, [live]);

  if (!live) {
    return (
      <main className="mx-auto max-w-[460px] px-4 py-16 text-center">
        <Wordmark />
        <p className="mt-6 text-[15px] text-fg-2">{t("receipt.missing")}</p>
        <Link href="/" className="mt-6 inline-flex min-h-[44px] items-center text-molten">
          {t("receipt.back")}
        </Link>
      </main>
    );
  }

  const explorer = explorerTxUrl(live.signature, live.network);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const shareUrl = `${origin}/receipt?${params.toString() || ""}`;
  const summary = [
    "Kwacha Check receipt",
    live.localAmount != null && live.currency ? formatMoney(live.localAmount, live.currency) : null,
    live.usdcAmount != null ? `${formatToken(live.usdcAmount)} USDC` : null,
    `Solana ${NETWORKS[live.network].label}`,
  ]
    .filter(Boolean)
    .join(" · ");

  async function shareWhatsApp() {
    const url = whatsappShareUrl(shareUrl, summary);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="receipt-print mx-auto mt-6 w-full max-w-[460px] px-4 pb-16 lg:mt-10">
      <div className="no-print mb-5 flex items-center justify-between">
        <Link href="/" aria-label="Kwacha Check home">
          <Wordmark compact />
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <Link href="/history" className="text-[13px] font-semibold text-fg-3">
            {t("nav.history")}
          </Link>
        </div>
      </div>

      <div className="ticket px-6 pb-7 pt-8">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <Logo size={22} tone="ink" />
            <span className="font-display text-[12px] font-semibold tracking-tight">KWACHA CHECK</span>
          </span>
          <span className="rounded border border-paper-ink/25 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider">
            {NETWORKS[live.network].label}
          </span>
        </div>
        <div className="mt-6 text-center">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-paper-ink/55">{t("receipt.amountPaid")}</p>
          <p className="num mt-1.5 font-display text-[40px] font-semibold leading-none tracking-[-0.04em]">
            {live.localAmount != null && live.currency ? formatMoney(live.localAmount, live.currency) : "—"}
          </p>
          <p className="num mt-2 font-mono text-[14px] text-paper-ink/75">
            {live.usdcAmount != null ? `${formatToken(live.usdcAmount)} USDC` : "USDC —"}
          </p>
        </div>
        <div className="tear my-6" />
        <dl className="space-y-2.5 font-mono text-[12px]">
          <Row k={t("receipt.for")} v={live.message || "—"} />
          <Row k={t("receipt.rateLocked")} v={live.rate != null && live.currency ? `1 USDC = ${formatMoney(live.rate, live.currency, 2)}` : "—"} />
          <Row k={t("receipt.confirmedAt")} v={fmt(live.confirmedAt)} />
          <Row k={t("receipt.network")} v={`Solana ${NETWORKS[live.network].label}`} />
          <Row k={t("receipt.paidTo")} v={live.recipient ? shortAddress(live.recipient, 6) : "—"} />
          <Row k={t("receipt.payer")} v={live.payer ? shortAddress(live.payer, 6) : "—"} />
          <Row
            k={t("receipt.signature")}
            v={
              <a href={explorer} target="_blank" rel="noopener noreferrer" className="underline decoration-paper-ink/40 underline-offset-2">
                {shortAddress(live.signature, 6)}
              </a>
            }
          />
        </dl>
        <div className="tear my-6" />
        <p className="text-center font-mono text-[10px] uppercase tracking-wider text-paper-ink/50">
          {offline
            ? t("receipt.saved")
            : chainNote === "notFound"
              ? t("receipt.notFound")
              : chainNote === "failed"
                ? t("receipt.failed")
                : chainNote === "verified"
                  ? t("receipt.verifiedSolana")
                  : chainNote === "offline"
                    ? t("receipt.offline")
                    : t("history.receipt")}
        </p>
      </div>

      <div className="no-print mt-6 grid gap-2.5">
        <a
          href={explorer}
          target="_blank"
          rel="noopener noreferrer"
          className="sheen relative flex h-14 items-center justify-center overflow-hidden rounded-2xl bg-molten text-[15px] font-semibold text-void"
        >
          {t("receipt.explorer")}
        </a>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={shareWhatsApp} className="h-12 rounded-2xl border border-hairline-2 bg-surface-2 text-[14px] font-semibold">
            {t("receipt.whatsapp")}
          </button>
          <button type="button" onClick={() => window.print()} className="h-12 rounded-2xl border border-hairline-2 bg-surface-2 text-[14px] font-semibold">
            {t("receipt.print")}
          </button>
        </div>
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(shareUrl).catch(() => {})}
          className="h-12 rounded-2xl border border-hairline-2 bg-surface-2 text-[14px] font-semibold"
        >
          {t("receipt.copyLink")}
        </button>
      </div>
      <div className="no-print mt-2 flex justify-center">
        <CoinGeckoCredit />
      </div>
    </main>
  );
}

function Row({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="shrink-0 uppercase tracking-wider text-paper-ink/50">{k}</dt>
      <dd className="num text-right font-medium">{v}</dd>
    </div>
  );
}
