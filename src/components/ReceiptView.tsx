"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/currencies";
import { formatToken } from "@/lib/convert";
import { explorerTxUrl, NETWORKS, shortAddress } from "@/lib/solana";
import type { Receipt } from "@/lib/types";
import { CoinGeckoCredit } from "./Logo";
import { Row } from "./PaymentView";

export function ReceiptView({ receipt, onNew }: { receipt: Receipt; onNew: () => void }) {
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
    <main className="rise mt-4 space-y-4">
      <section className="relative overflow-hidden rounded-3xl bg-leaf p-6 text-center text-white">
        <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-full bg-white/15">
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
            <path className="check-draw" d="M8 17.5l6 6L26 11" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <p className="relative mt-3 text-[14px] font-medium text-white/80">Payment received</p>
        <p className="num relative mt-1 text-[40px] font-semibold leading-none tracking-tight">{formatMoney(receipt.localAmount, receipt.currency)}</p>
        <p className="num relative mt-2 text-[15px] text-white/85">{formatToken(receipt.usdcAmount)} USDC</p>
      </section>

      <dl className="divide-y divide-line rounded-3xl border border-line bg-card px-5 text-[13px]">
        <Row k="For" v={receipt.message} />
        <Row k="Rate (locked)" v={`1 USDC = ${formatMoney(receipt.rate, receipt.currency, 2)}`} />
        <Row k="Rate locked at" v={fmt(receipt.lockedAt)} />
        <Row k="Confirmed at" v={fmt(receipt.confirmedAt)} />
        <Row k="Network" v={`Solana ${NETWORKS[receipt.network].label}`} />
        <Row k="Paid to" v={shortAddress(receipt.recipient, 6)} mono />
        <Row
          k="Signature"
          mono
          v={
            <a href={explorer} target="_blank" rel="noopener noreferrer" className="text-leaf underline underline-offset-2">
              {shortAddress(receipt.signature, 6)}
            </a>
          }
        />
      </dl>

      <div className="grid gap-2">
        <a
          href={explorer}
          target="_blank"
          rel="noopener noreferrer"
          className="grid h-13 place-items-center rounded-2xl bg-ink py-3.5 text-[15px] font-semibold text-paper"
        >
          View on Solana Explorer ↗
        </a>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={copy} className="h-12 rounded-2xl border border-line bg-card text-[14px] font-semibold">
            {copied ? "Copied ✓" : "Copy receipt"}
          </button>
          <button type="button" onClick={onNew} className="h-12 rounded-2xl border border-line bg-card text-[14px] font-semibold">
            New payment
          </button>
        </div>
      </div>
      <div className="flex justify-center">
        <CoinGeckoCredit />
      </div>
    </main>
  );
}
