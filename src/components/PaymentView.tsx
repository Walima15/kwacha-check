"use client";

import { useEffect, useRef, useState } from "react";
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

type Status = "waiting" | "sending" | "seen" | "invalid";

export function PaymentView({
  request,
  onCancel,
  onConfirmed,
}: {
  request: PaymentRequest;
  onCancel: () => void;
  onConfirmed: (signature: string, confirmedAt: string) => void;
}) {
  const [qr, setQr] = useState<string>("");
  const [status, setStatus] = useState<Status>("waiting");
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const { setVisible } = useWalletModal();
  const done = useRef(false);
  // Keep the latest callback without restarting the polling loop on every parent render.
  const onConfirmedRef = useRef(onConfirmed);
  useEffect(() => {
    onConfirmedRef.current = onConfirmed;
  }, [onConfirmed]);

  useEffect(() => {
    QRCode.toString(request.url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0c1511", light: "#ffffff" } })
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
          onConfirmedRef.current(data.signature, at);
        } else if (data.status === "invalid" || data.status === "failed") {
          setStatus("invalid");
          setMessage(
            data.error === "amount not transferred"
              ? "A payment arrived but it was less than the amount asked."
              : `A transaction was found but it didn't match this request (${data.error}).`,
          );
        } else if (data.signature) {
          setStatus((s) => (s === "invalid" ? s : "seen"));
        }
      } catch {
        /* network blip: try again next tick */
      }
    };
    poll();
    const t = setInterval(poll, 2500);
    return () => {
      done.current = true;
      clearInterval(t);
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
            ? "This wallet doesn't have enough devnet USDC. Get free test USDC at faucet.circle.com."
            : "This wallet doesn't have enough USDC.",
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
      setMessage(/reject|cancel/i.test(msg) ? "You cancelled in your wallet." : msg);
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

  return (
    <main className="rise mt-4 space-y-4">
      <button type="button" onClick={onCancel} className="inline-flex items-center gap-1 text-[13px] font-medium text-muted hover:text-ink">
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M12 5l-5 5 5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Change amount
      </button>

      <section className="rounded-3xl border border-line bg-card p-5 text-center">
        <p className="text-[13px] font-medium text-muted">{request.message}</p>
        <p className="num mt-1 text-[38px] font-semibold leading-none tracking-tight">{formatMoney(request.localAmount, request.currency)}</p>
        <p className="num mt-2 text-[14px] text-ink-2">
          = <span className="font-semibold">{formatToken(request.usdcAmount)} USDC</span> on {NETWORKS[request.network].label}
        </p>

        <div className="mx-auto mt-5 w-full max-w-[260px] rounded-3xl border border-line bg-white p-4 shadow-[0_20px_40px_-28px_rgba(12,21,17,0.45)]">
          {qr ? (
            <div className="aspect-square w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} aria-label="Solana Pay QR code" role="img" />
          ) : (
            <div className="aspect-square w-full animate-pulse rounded-xl bg-paper" />
          )}
        </div>
        <p className="mt-3 text-[12.5px] text-muted">Scan with Phantom, Solflare or any Solana Pay wallet</p>

        <StatusPill status={status} />
        {message && <p className="mt-3 text-[13px] text-danger">{message}</p>}
      </section>

      <div className="grid gap-2">
        <button
          type="button"
          onClick={payWithWallet}
          disabled={status === "sending"}
          className="h-13 rounded-2xl bg-ink py-3.5 text-[15px] font-semibold text-paper disabled:opacity-60"
        >
          {status === "sending" ? "Approve in your wallet…" : publicKey ? "Pay with connected wallet" : "Connect a wallet to pay here"}
        </button>
        <div className="grid grid-cols-2 gap-2">
          <a href={request.url} className="grid h-12 place-items-center rounded-2xl border border-line bg-card text-[14px] font-semibold">
            Open wallet app
          </a>
          <button type="button" onClick={copyLink} className="h-12 rounded-2xl border border-line bg-card text-[14px] font-semibold">
            {copied ? "Copied ✓" : "Copy pay link"}
          </button>
        </div>
      </div>

      <dl className="divide-y divide-line rounded-3xl border border-line bg-card px-5 text-[13px]">
        <Row k="Rate locked" v={`1 USDC = ${formatMoney(request.rate, request.currency, 2)}`} />
        <Row k="Locked at" v={locked.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} />
        <Row k="Rate source" v={request.rateSource === "derived" ? "CoinGecko (cross rate)" : "CoinGecko"} />
        <Row k="Pay to" v={shortAddress(request.recipient, 6)} mono />
        <Row k="Reference" v={shortAddress(request.reference, 6)} mono />
      </dl>
    </main>
  );
}

function StatusPill({ status }: { status: Status }) {
  const map: Record<Status, [string, string]> = {
    waiting: ["Waiting for payment", "bg-copper-soft text-[#9a4a0c]"],
    sending: ["Waiting for wallet approval", "bg-copper-soft text-[#9a4a0c]"],
    seen: ["Payment seen · confirming on Solana", "bg-leaf-soft text-leaf-deep"],
    invalid: ["Payment didn't match", "bg-[#fde8e6] text-danger"],
  };
  const [label, cls] = map[status];
  return (
    <p className={`mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-semibold ${cls}`} role="status" aria-live="polite">
      {status !== "invalid" && <span className="pulse-dot relative h-2 w-2 rounded-full bg-current" />}
      {label}
    </p>
  );
}

export function Row({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-muted">{k}</dt>
      <dd className={`num text-right font-medium ${mono ? "font-mono text-[12.5px]" : ""}`}>{v}</dd>
    </div>
  );
}
