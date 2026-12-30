"use client";

import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { formatMoney } from "@/lib/currencies";
import { formatToken } from "@/lib/convert";
import { explorerTxUrl, NETWORKS, shortAddress } from "@/lib/solana";
import { absoluteReceiptUrl, receiptFromPayment, receiptPath, whatsappShareUrl } from "@/lib/receipt-share";
import type { Receipt } from "@/lib/types";
import { CoinGeckoCredit, Logo } from "./Logo";
import { useI18n } from "./LocaleProvider";

export function ReceiptView({ receipt, onNew }: { receipt: Receipt; onNew: () => void }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const explorer = explorerTxUrl(receipt.signature, receipt.network);
  const fmt = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" });

  async function copy() {
    const text = [
      `Kwacha Check receipt`,
      `${formatMoney(receipt.localAmount, receipt.currency)} = ${formatToken(receipt.usdcAmount)} USDC`,
      `Rate: 1 USDC = ${formatMoney(receipt.rate, receipt.currency, 2)} (CoinGecko, locked ${fmt(receipt.lockedAt)})`,
      `Paid: ${fmt(receipt.confirmedAt)} on Solana ${NETWORKS[receipt.network].label}`,
      `Tx: ${explorer}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <main className="receipt-print mx-auto mt-6 w-full max-w-[460px] lg:mt-10">
      {/* Success burst */}
      <div className="relative mx-auto grid h-24 w-24 place-items-center">
        <motion.span
          className="absolute inset-0 rounded-full bg-glacier/20"
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: [0.4, 1.35, 1], opacity: [0, 0.8, 0.35] }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.span
          className="relative grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-glacier to-glacier-deep shadow-[0_20px_50px_-12px_rgba(127,227,255,0.7)]"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 18, delay: 0.1 }}
        >
          <svg width="30" height="30" viewBox="0 0 34 34" fill="none" aria-hidden="true">
            <path className="check-draw" d="M8 17.5l6 6L26 11" stroke="#050608" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.span>
      </div>
      <p className="mt-3 text-center font-display text-[18px] font-medium tracking-tight">{t("receipt.received")}</p>

      {/* Printed ticket */}
      <motion.div
        initial={{ y: -24, opacity: 0, clipPath: "inset(0 0 100% 0)" }}
        animate={{ y: 0, opacity: 1, clipPath: "inset(0 0 0% 0)" }}
        transition={{ duration: 0.9, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="mt-5 drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)]"
      >
        <div className="ticket px-6 pb-7 pt-8">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <Logo size={22} tone="ink" />
              <span className="font-display text-[12px] font-semibold tracking-tight">KWACHA CHECK</span>
            </span>
            <span className="rounded border border-paper-ink/25 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider">
              {NETWORKS[receipt.network].label}
            </span>
          </div>

          <div className="mt-6 text-center">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-paper-ink/55">{t("receipt.amountPaid")}</p>
            <p className="num mt-1.5 font-display text-[40px] font-semibold leading-none tracking-[-0.04em]">
              {formatMoney(receipt.localAmount, receipt.currency)}
            </p>
            <p className="num mt-2 font-mono text-[14px] text-paper-ink/75">{formatToken(receipt.usdcAmount)} USDC</p>
          </div>

          <div className="tear my-6" />

          <dl className="space-y-2.5 font-mono text-[12px]">
            <TRow k={t("receipt.for")} v={receipt.message} />
            <TRow k={t("receipt.rateLocked")} v={`1 USDC = ${formatMoney(receipt.rate, receipt.currency, 2)}`} />
            <TRow k={t("receipt.rateLockedAt")} v={fmt(receipt.lockedAt)} />
            <TRow k={t("receipt.confirmedAt")} v={fmt(receipt.confirmedAt)} />
            <TRow k={t("receipt.network")} v={`Solana ${NETWORKS[receipt.network].label}`} />
            <TRow k={t("receipt.paidTo")} v={shortAddress(receipt.recipient, 6)} />
            {receipt.payer ? <TRow k={t("receipt.payer")} v={shortAddress(receipt.payer, 6)} /> : null}
            <TRow
              k={t("receipt.signature")}
              v={
                <a href={explorer} target="_blank" rel="noopener noreferrer" className="underline decoration-paper-ink/40 underline-offset-2">
                  {shortAddress(receipt.signature, 6)}
                </a>
              }
            />
          </dl>

          <div className="tear my-6" />

          <div className="flex items-end justify-between">
            <Barcode seed={receipt.signature} />
            <span className="font-mono text-[10px] uppercase tracking-wider text-paper-ink/50">{t("receipt.verified")}</span>
          </div>
        </div>
      </motion.div>

      <div className="no-print mt-6 grid gap-2.5">
        <a
          href={explorer}
          target="_blank"
          rel="noopener noreferrer"
          className="sheen relative flex h-14 items-center justify-center overflow-hidden rounded-2xl bg-molten text-[15px] font-semibold text-void shadow-[0_18px_40px_-16px_rgba(255,140,50,0.75),inset_0_1px_0_rgba(255,255,255,0.45)]"
        >
          {t("receipt.explorer")}
        </a>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={copy}
            className={`h-12 rounded-2xl border text-[14px] font-semibold transition active:scale-[0.98] ${
              copied ? "border-glacier/50 bg-glacier/10 text-glacier" : "border-hairline-2 bg-surface-2 text-fg hover:border-fg-4"
            }`}
          >
            {copied ? t("receipt.copied") : t("receipt.copy")}
          </button>
          <button
            type="button"
            onClick={onNew}
            className="h-12 rounded-2xl border border-hairline-2 bg-surface-2 text-[14px] font-semibold text-fg transition hover:border-fg-4 active:scale-[0.98]"
          >
            {t("receipt.new")}
          </button>
        </div>
        <div className="no-print grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => {
              const url = absoluteReceiptUrl(window.location.origin, receiptFromPayment(receipt));
              const summary = `${formatMoney(receipt.localAmount, receipt.currency)} = ${formatToken(receipt.usdcAmount)} USDC`;
              window.open(whatsappShareUrl(url, summary), "_blank", "noopener,noreferrer");
            }}
            className="h-12 rounded-2xl border border-hairline-2 bg-surface-2 text-[13px] font-semibold text-fg"
          >
            {t("receipt.whatsapp")}
          </button>
          <a
            href={receiptPathSafe(receipt)}
            className="flex h-12 items-center justify-center rounded-2xl border border-hairline-2 bg-surface-2 text-[13px] font-semibold text-fg"
          >
            {t("receipt.link")}
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-12 rounded-2xl border border-hairline-2 bg-surface-2 text-[13px] font-semibold text-fg"
          >
            {t("receipt.print")}
          </button>
        </div>
      </div>
      <div className="no-print mt-2 flex justify-center">
        <CoinGeckoCredit />
      </div>
    </main>
  );
}

function receiptPathSafe(receipt: Receipt) {
  return receiptPath(receiptFromPayment(receipt));
}

function TRow({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="shrink-0 uppercase tracking-wider text-paper-ink/50">{k}</dt>
      <dd className="num text-right font-medium">{v}</dd>
    </div>
  );
}

/** Decorative barcode derived from the signature characters (not scannable data). */
function Barcode({ seed }: { seed: string }) {
  const bars = Array.from(seed.slice(0, 36)).map((ch) => (ch.charCodeAt(0) % 3) + 1);
  return (
    <svg width="132" height="34" viewBox={`0 0 ${bars.length * 4} 34`} aria-hidden="true">
      {bars.map((w, i) => (
        <rect key={i} x={i * 4} y="0" width={w} height="34" fill="#16140f" />
      ))}
    </svg>
  );
}
