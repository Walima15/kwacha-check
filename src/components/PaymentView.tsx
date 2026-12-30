"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import QRCode from "qrcode";
import { PublicKey, Transaction } from "@solana/web3.js";
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { formatMoney } from "@/lib/currencies";
import { formatToken, toBaseUnits, USDC_DECIMALS } from "@/lib/convert";
import { NETWORKS, shortAddress } from "@/lib/solana";
import type { PaymentRequest } from "@/lib/types";
import { Logo } from "./Logo";
import { useI18n } from "./LocaleProvider";

type Status = "waiting" | "sending" | "seen" | "invalid";

export function PaymentView({
  request,
  onCancel,
  onConfirmed,
}: {
  request: PaymentRequest;
  onCancel: () => void;
  onConfirmed: (signature: string, confirmedAt: string, payer?: string | null) => void;
}) {
  const [qr, setQr] = useState<string>("");
  const [status, setStatus] = useState<Status>("waiting");
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { t } = useI18n();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const { setVisible } = useWalletModal();
  const done = useRef(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);
  // Keep the latest callback without restarting the polling loop on every parent render.
  const onConfirmedRef = useRef(onConfirmed);
  useEffect(() => {
    onConfirmedRef.current = onConfirmed;
  }, [onConfirmed]);

  useEffect(() => {
    QRCode.toString(request.url, { type: "svg", margin: 0, errorCorrectionLevel: "Q", color: { dark: "#0a0b0f", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [request.url]);

  // Poll the server, which runs Solana Pay findReference + validateTransfer.
  useEffect(() => {
    done.current = false;
    const params = new URLSearchParams({
      reference: request.reference,
      recipient: request.recipient,
      amount: String(request.usdcAmount),
      network: request.network,
    });
    const poll = async () => {
      if (done.current) return;
      try {
        const res = await fetch(`/api/payments/status?${params}`, { cache: "no-store" });
        const data = await res.json();
        if (data.status === "confirmed") {
          done.current = true;
          const at = data.blockTime ? new Date(data.blockTime * 1000).toISOString() : new Date().toISOString();
          onConfirmedRef.current(data.signature, at, typeof data.payer === "string" ? data.payer : null);
        } else if (data.status === "invalid" || data.status === "failed") {
          setStatus("invalid");
          setMessage(
            data.error === "amount not transferred"
              ? tRef.current("pay.underpaid")
              : tRef.current("pay.mismatch", { error: String(data.error ?? "") }),
          );
        } else if (data.signature) {
          setStatus((s) => (s === "invalid" ? s : "seen"));
        }
      } catch {
        /* network blip: try again next tick */
      }
    };
    poll();
    const pollTimer = setInterval(poll, 2500);
    return () => {
      done.current = true;
      clearInterval(pollTimer);
    };
  }, [request]);

  async function payWithWallet() {
    if (!publicKey) {
      setVisible(true);
      return;
    }
    setMessage(null);
    setStatus("sending");
    try {
      const mint = new PublicKey(request.mint);
      const recipient = new PublicKey(request.recipient);
      const source = getAssociatedTokenAddressSync(mint, publicKey);
      const destination = getAssociatedTokenAddressSync(mint, recipient, true);
      const amount = toBaseUnits(request.usdcAmount, USDC_DECIMALS);

      const balance = await connection.getTokenAccountBalance(source).catch(() => null);
      if (!balance || BigInt(balance.value.amount) < amount) {
        throw new Error(
          request.network === "devnet"
            ? t("pay.needDevnetUsdc")
            : t("pay.needUsdc"),
        );
      }

      const tx = new Transaction();
      // Make sure the merchant can receive USDC (no-op if their token account exists).
      tx.add(createAssociatedTokenAccountIdempotentInstruction(publicKey, destination, recipient, mint));
      const transfer = createTransferCheckedInstruction(source, mint, destination, publicKey, amount, USDC_DECIMALS);
      // Solana Pay: the reference key rides along as a read-only account so the
      // merchant can find this exact transaction with findReference.
      transfer.keys.push({ pubkey: new PublicKey(request.reference), isSigner: false, isWritable: false });
      tx.add(transfer);

      await sendTransaction(tx, connection);
      setStatus("seen");
    } catch (e) {
      setStatus("waiting");
      const msg = e instanceof Error ? e.message : String(e);
      setMessage(/reject|cancel/i.test(msg) ? t("pay.cancelled") : msg);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(request.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  }

  const locked = new Date(request.lockedAt);
  const elapsed = Math.max(0, Math.floor((now - locked.getTime()) / 1000));
  const step = status === "seen" ? 2 : 1;

  return (
    <main className="mt-5 lg:mt-10">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full pr-3 text-[13px] font-medium text-fg-3 transition hover:text-fg"
      >
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M12 5l-5 5 5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {t("pay.changeAmount")}
      </button>

      <div className="mt-2 grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start lg:gap-6">
        <section className="panel ring-molten overflow-hidden rounded-[28px] p-5 text-center sm:p-7" aria-label="Payment request">
          <div className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[120%] -translate-x-1/2 rounded-full bg-molten/15 blur-[90px]" />
          <Stepper step={step} invalid={status === "invalid"} t={t} />

          <p className="relative mt-6 text-[13px] font-medium text-fg-3">{request.message}</p>
          <p className="num relative mt-2 font-display text-[42px] font-medium leading-none tracking-[-0.04em] sm:text-[52px]">
            {formatMoney(request.localAmount, request.currency)}
          </p>
          <p className="num relative mt-3 text-[14px] text-fg-2">
            = <span className="font-mono font-medium text-molten">{formatToken(request.usdcAmount)} USDC</span> on {NETWORKS[request.network].label}
          </p>

          <div className="relative mx-auto mt-7 w-full max-w-[290px]">
            {status !== "invalid" && (
              <>
                <span className="ripple absolute -inset-3 rounded-[34px] border border-molten/40" aria-hidden="true" />
                <span className="ripple absolute -inset-3 rounded-[34px] border border-molten/30 [animation-delay:1.2s]" aria-hidden="true" />
              </>
            )}
            <div className="relative overflow-hidden rounded-[28px] bg-white p-5 shadow-[0_40px_80px_-30px_rgba(255,140,50,0.45)]">
              <Corners />
              {qr ? (
                <div
                  className="aspect-square w-full [&>svg]:h-full [&>svg]:w-full"
                  dangerouslySetInnerHTML={{ __html: qr }}
                  aria-label="Solana Pay QR code"
                  role="img"
                />
              ) : (
                <div className="aspect-square w-full animate-pulse rounded-xl bg-neutral-200" />
              )}
              {status !== "invalid" && (
                <span
                  className="scan-beam pointer-events-none absolute inset-x-4 top-0 h-10 bg-gradient-to-b from-transparent via-[rgba(255,154,61,0.28)] to-transparent"
                  aria-hidden="true"
                />
              )}
              <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl bg-white shadow-sm">
                <Logo size={34} tone="ink" />
              </span>
            </div>
          </div>
          <p className="relative mt-5 text-[12.5px] text-fg-3">{t("pay.scan")}</p>

          <StatusPill status={status} t={t} />
          <AnimatePresence>
            {message && (
              <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="relative mt-3 text-[13px] text-danger">
                {message}
              </motion.p>
            )}
          </AnimatePresence>
        </section>

        <div className="flex flex-col gap-4">
          <div className="grid gap-2.5">
            <button
              type="button"
              onClick={payWithWallet}
              disabled={status === "sending"}
              className="sheen relative flex h-14 items-center justify-center gap-2 overflow-hidden rounded-2xl bg-molten text-[15px] font-semibold text-void shadow-[0_18px_40px_-16px_rgba(255,140,50,0.75),inset_0_1px_0_rgba(255,255,255,0.45)] transition active:scale-[0.99] disabled:opacity-60"
            >
              {status === "sending" ? t("pay.approve") : publicKey ? t("pay.payConnected") : t("pay.connectToPay")}
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={request.url}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-hairline-2 bg-surface-2 text-[14px] font-semibold text-fg transition hover:border-fg-4 active:scale-[0.98]"
              >
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M9 3h4v4M13 3 7.5 8.5M12 9.5V12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {t("pay.openWallet")}
              </a>
              <button
                type="button"
                onClick={copyLink}
                className={`flex h-12 items-center justify-center gap-2 rounded-2xl border text-[14px] font-semibold transition active:scale-[0.98] ${
                  copied ? "border-glacier/50 bg-glacier/10 text-glacier" : "border-hairline-2 bg-surface-2 text-fg hover:border-fg-4"
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={copied ? "c" : "n"}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.15 }}
                  >
                    {copied ? t("pay.copied") : t("pay.copyLink")}
                  </motion.span>
                </AnimatePresence>
              </button>
            </div>
          </div>

          <div className="panel flex items-center gap-3.5 rounded-[24px] p-4">
            <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-hairline-2 bg-surface-2">
              <span className={`live-dot h-2 w-2 rounded-full ${status === "seen" ? "bg-glacier text-glacier" : "bg-molten text-molten"}`} />
            </span>
            <div className="flex-1">
              <p className="text-[14px] font-semibold text-fg">{t("pay.listening", { network: NETWORKS[request.network].label })}</p>
              <p className="font-mono text-[11.5px] text-fg-3">{t("pay.checking")}</p>
            </div>
            <span className="num font-mono text-[15px] text-fg-2" aria-label="Time since request">
              {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
            </span>
          </div>

          <dl className="panel rounded-[24px] px-5 py-1.5 text-[13px]">
            <Row k={t("pay.rateLocked")} v={`1 USDC = ${formatMoney(request.rate, request.currency, 2)}`} />
            <Row k={t("pay.lockedAt")} v={locked.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} />
            <Row k={t("pay.rateSource")} v={request.rateSource === "derived" ? t("pay.crossRate") : "CoinGecko"} />
            <Row k={t("pay.payTo")} v={shortAddress(request.recipient, 6)} mono />
            <Row k={t("pay.reference")} v={shortAddress(request.reference, 6)} mono last />
          </dl>

          <p className="flex items-start gap-2 px-1 text-[12px] leading-relaxed text-fg-3">
            <svg className="mt-0.5 shrink-0" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <rect x="2.5" y="6" width="9" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
              <path d="M4.5 6V4.5a2.5 2.5 0 0 1 5 0V6" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            {t("pay.lockedNote")}
          </p>
        </div>
      </div>
    </main>
  );
}

function Stepper({
  step,
  invalid,
  t,
}: {
  step: number;
  invalid: boolean;
  t: (key: "pay.step1" | "pay.step2" | "pay.step3") => string;
}) {
  const steps = [t("pay.step1"), t("pay.step2"), t("pay.step3")];
  return (
    <ol className="relative flex items-start justify-between gap-2 text-left" aria-label="Payment progress">
      {steps.map((label, i) => {
        const done = i < step;
        const active = i === step;
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center gap-2 text-center">
            {i > 0 && (
              <span className="absolute right-1/2 top-[13px] h-px w-full bg-hairline-2" aria-hidden="true">
                <span
                  className="block h-full bg-gradient-to-r from-molten to-molten-hi transition-[width] duration-700"
                  style={{ width: i <= step ? "100%" : "0%" }}
                />
              </span>
            )}
            <span
              className={`relative z-[1] grid h-7 w-7 place-items-center rounded-full border text-[11px] font-semibold ${
                done
                  ? "border-transparent bg-molten text-void"
                  : active
                    ? invalid
                      ? "border-danger/70 bg-danger/10 text-danger"
                      : "border-molten/70 bg-obsidian text-molten"
                    : "border-hairline-2 bg-obsidian text-fg-4"
              }`}
            >
              {done ? (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path d="m2.5 6.2 2.2 2.2L9.5 3.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : active && !invalid ? (
                <span className="live-dot h-2 w-2 rounded-full bg-molten text-molten" />
              ) : (
                i + 1
              )}
            </span>
            <span className={`text-[11px] font-medium leading-tight ${done || active ? "text-fg-2" : "text-fg-4"}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Corners() {
  const c = "absolute h-6 w-6 border-molten";
  return (
    <span aria-hidden="true">
      <span className={`${c} left-2 top-2 rounded-tl-lg border-l-2 border-t-2`} />
      <span className={`${c} right-2 top-2 rounded-tr-lg border-r-2 border-t-2`} />
      <span className={`${c} bottom-2 left-2 rounded-bl-lg border-b-2 border-l-2`} />
      <span className={`${c} bottom-2 right-2 rounded-br-lg border-b-2 border-r-2`} />
    </span>
  );
}

function StatusPill({
  status,
  t,
}: {
  status: Status;
  t: (key: "pay.waiting" | "pay.sending" | "pay.seen" | "pay.invalid") => string;
}) {
  const map: Record<Status, [string, string]> = {
    waiting: [t("pay.waiting"), "border-molten/30 bg-molten/10 text-molten"],
    sending: [t("pay.sending"), "border-molten/30 bg-molten/10 text-molten"],
    seen: [t("pay.seen"), "border-glacier/30 bg-glacier/10 text-glacier"],
    invalid: [t("pay.invalid"), "border-danger/40 bg-danger/10 text-danger"],
  };
  const [label, cls] = map[status];
  return (
    <p
      className={`relative mt-4 inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3.5 font-mono text-[12px] font-medium ${cls}`}
      role="status"
      aria-live="polite"
    >
      {status !== "invalid" && <span className="live-dot h-1.5 w-1.5 rounded-full bg-current" />}
      {label}
    </p>
  );
}

function Row({ k, v, mono, last }: { k: string; v: ReactNode; mono?: boolean; last?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-4 py-3 ${last ? "" : "border-b border-hairline"}`}>
      <dt className="text-fg-3">{k}</dt>
      <dd className={`num text-right font-medium text-fg ${mono ? "font-mono text-[12.5px]" : ""}`}>{v}</dd>
    </div>
  );
}
