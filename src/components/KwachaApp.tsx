"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { CURRENCIES, currencyInfo, DEFAULT_CURRENCY, formatMoney, type CurrencyCode } from "@/lib/currencies";
import { formatToken, localToSol, localToUsdc, parseAmountInput } from "@/lib/convert";
import { isValidAddress, NETWORKS, type Network } from "@/lib/solana";
import type { PaymentRequest, QuoteResponse, Receipt } from "@/lib/types";
import { useNetwork } from "./Providers";
import { CoinGeckoCredit, Logo } from "./Logo";
import { WalletButton } from "./WalletButton";
import { UsdcExplainer } from "./UsdcExplainer";
import { PaymentView } from "./PaymentView";
import { ReceiptView } from "./ReceiptView";

const PRESETS: Record<CurrencyCode, number[]> = {
  ZMW: [50, 100, 250, 500],
  NGN: [5000, 10000, 25000, 50000],
  KES: [500, 1000, 2500, 5000],
  GHS: [50, 100, 250, 500],
  ZAR: [50, 100, 250, 500],
  USD: [5, 10, 25, 50],
};

const RECIPIENT_KEY = "kwacha-check:recipient";

export function KwachaApp() {
  const { network, setNetwork } = useNetwork();
  const { publicKey } = useWallet();
  const [currency, setCurrency] = useState<CurrencyCode>(DEFAULT_CURRENCY);
  const [raw, setRaw] = useState("150");
  const [recipient, setRecipient] = useState(process.env.NEXT_PUBLIC_DEFAULT_RECIPIENT ?? "");
  const [note, setNote] = useState("");
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [request, setRequest] = useState<PaymentRequest | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  // Remember the merchant's wallet on this device.
  useEffect(() => {
    const saved = window.localStorage.getItem(RECIPIENT_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
    if (saved && !process.env.NEXT_PUBLIC_DEFAULT_RECIPIENT) setRecipient(saved);
  }, []);

  const loadQuote = useCallback(async () => {
    try {
      const res = await fetch("/api/quote", { cache: "no-store" });
      const data = (await res.json()) as QuoteResponse;
      if (!data.ok) throw new Error(data.error || "Rates unavailable");
      setQuote(data);
      setQuoteError(null);
    } catch (e) {
      setQuoteError(e instanceof Error ? e.message : "Rates unavailable");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch, then refresh every 30 s
    loadQuote();
    const t = setInterval(loadQuote, 30_000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(t);
      clearInterval(tick);
    };
  }, [loadQuote]);

  const amount = parseAmountInput(raw);
  const info = currencyInfo(currency);
  const rate = quote?.usdc[currency];
  const solRate = quote?.sol[currency];
  const usdc = amount && rate ? localToUsdc(amount, rate) : null;
  const sol = amount && solRate ? localToSol(amount, solRate) : null;
  const recipientValid = isValidAddress(recipient);
  const ageSec = quote ? Math.max(0, Math.round((now - new Date(quote.fetchedAt).getTime()) / 1000)) : null;

  const canCreate = !!usdc && usdc >= 0.01 && recipientValid && !creating;

  async function createRequest() {
    if (!amount) return;
    setCreating(true);
    setFormError(null);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amount, currency, recipient: recipient.trim(), network, note }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Could not create the payment");
      window.localStorage.setItem(RECIPIENT_KEY, recipient.trim());
      setRequest(data as PaymentRequest);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not create the payment");
    } finally {
      setCreating(false);
    }
  }

  function reset() {
    setRequest(null);
    setReceipt(null);
    setNote("");
  }

  const view = receipt ? "receipt" : request ? "request" : "compose";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col px-4 pb-36 pt-4 sm:pt-8">
      <header className="flex items-center gap-2.5">
        <Logo size={34} />
        <div className="mr-auto min-w-0 leading-tight">
          <p className="whitespace-nowrap text-[15px] font-semibold tracking-tight">Kwacha Check</p>
          <p className="truncate text-[11.5px] text-muted">Price locally · get paid in USDC</p>
        </div>
        <WalletButton />
      </header>
      <div className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-card/60 py-1.5 pl-4 pr-1.5">
        <span className="text-[12.5px] text-muted">
          Solana network{network === "devnet" && <span className="hidden min-[380px]:inline"> · test money</span>}
        </span>
        <NetworkToggle network={network} onChange={setNetwork} disabled={view !== "compose"} />
      </div>

      {view === "receipt" && receipt && <ReceiptView receipt={receipt} onNew={reset} />}

      {view === "request" && request && (
        <PaymentView
          request={request}
          onCancel={() => setRequest(null)}
          onConfirmed={(signature, confirmedAt) => setReceipt({ ...request, signature, confirmedAt })}
        />
      )}

      {view === "compose" && (
        <main className="rise mt-4 space-y-4">
          {/* Amount */}
          <section className="rounded-3xl border border-line bg-card p-5">
            <div className="flex items-center justify-between">
              <label htmlFor="amount" className="text-[13px] font-medium text-muted">
                Amount to charge
              </label>
              <span className="text-[12px] text-muted">{info.name}</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-[34px] font-semibold tracking-tight text-muted">{info.symbol.trim()}</span>
              <input
                id="amount"
                inputMode="decimal"
                autoComplete="off"
                value={raw}
                onChange={(e) => setRaw(e.target.value.replace(/[^\d.,]/g, ""))}
                placeholder="0"
                className="num w-full bg-transparent text-[44px] font-semibold leading-none tracking-tight outline-none placeholder:text-line-2"
              />
            </div>

            <div className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="Currency">
              {CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  role="radio"
                  aria-checked={c.code === currency}
                  onClick={() => setCurrency(c.code)}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition ${
                    c.code === currency ? "border-ink bg-ink text-paper" : "border-line bg-card text-ink-2 hover:border-line-2"
                  }`}
                >
                  <span aria-hidden="true">{c.flag}</span>
                  {c.code}
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {PRESETS[currency].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setRaw(String(p))}
                  className="num h-9 rounded-xl bg-paper text-[13px] font-medium text-ink-2 hover:bg-line"
                >
                  {formatMoney(p, currency, 0)}
                </button>
              ))}
            </div>
          </section>

          {/* Live conversion */}
          <section className="relative overflow-hidden rounded-3xl bg-ink p-5 text-paper">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-leaf/40 blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-paper/60">Customer pays</p>
                <LiveBadge ageSec={ageSec} stale={!!quote?.stale} error={!!quoteError && !quote} />
              </div>
              <p className="num mt-1.5 text-[40px] font-semibold leading-none tracking-tight">
                {usdc !== null ? formatToken(usdc) : "—"}
                <span className="ml-2 text-[18px] font-medium text-paper/60">USDC</span>
              </p>
              <p className="num mt-2 text-[14px] text-paper/70">
                ≈ {sol !== null ? formatToken(sol, 6) : "—"} SOL
                {quote?.solChange24h != null && (
                  <span className={`ml-2 text-[12px] ${quote.solChange24h >= 0 ? "text-[#7ddc9f]" : "text-[#ff9a8a]"}`}>
                    SOL {quote.solChange24h >= 0 ? "▲" : "▼"} {Math.abs(quote.solChange24h).toFixed(1)}% 24h
                  </span>
                )}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-paper/10 text-[12.5px]">
                <div className="bg-ink/60 p-3">
                  <p className="text-paper/50">1 USDC</p>
                  <p className="num mt-0.5 font-semibold">{rate ? formatMoney(rate, currency, 2) : "—"}</p>
                </div>
                <div className="bg-ink/60 p-3">
                  <p className="text-paper/50">1 SOL</p>
                  <p className="num mt-0.5 font-semibold">{solRate ? formatMoney(solRate, currency, 0) : "—"}</p>
                </div>
              </div>
              {quote?.sources[currency] === "derived" && (
                <p className="mt-3 text-[11.5px] leading-snug text-paper/55">
                  CoinGecko doesn&apos;t quote {currency} directly, so this rate is worked out from CoinGecko&apos;s own
                  exchange-rate table (USD price × {currency}/USD).
                </p>
              )}
              {quoteError && !quote && <p className="mt-3 text-[12.5px] text-[#ffb4a8]">Couldn&apos;t load rates: {quoteError}</p>}
              <div className="mt-4 flex items-center justify-between border-t border-paper/10 pt-3">
                <a
                  href="https://www.coingecko.com/en/api"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11.5px] font-medium text-paper/70 underline-offset-2 hover:underline"
                >
                  Data by CoinGecko API
                </a>
                <span className="text-[11px] text-paper/45">Rate locks when you create the QR</span>
              </div>
            </div>
          </section>

          {/* Recipient */}
          <section className="rounded-3xl border border-line bg-card p-5">
            <div className="flex items-center justify-between">
              <label htmlFor="recipient" className="text-[13px] font-medium text-muted">
                Pay to (your Solana wallet)
              </label>
              {publicKey && publicKey.toBase58() !== recipient && (
                <button
                  type="button"
                  onClick={() => setRecipient(publicKey.toBase58())}
                  className="text-[12.5px] font-semibold text-leaf"
                >
                  Use my wallet
                </button>
              )}
            </div>
            <input
              id="recipient"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value.trim())}
              placeholder="Paste a Solana address"
              spellCheck={false}
              autoComplete="off"
              className={`mt-2 w-full rounded-xl border bg-paper/60 px-3.5 py-3 font-mono text-[13px] outline-none transition focus:bg-card ${
                recipient && !recipientValid ? "border-danger" : "border-line focus:border-ink"
              }`}
            />
            {recipient && !recipientValid && (
              <p className="mt-1.5 text-[12px] text-danger">That doesn&apos;t look like a Solana address.</p>
            )}
            <label htmlFor="note" className="mt-4 block text-[13px] font-medium text-muted">
              What&apos;s it for? <span className="font-normal">(optional)</span>
            </label>
            <input
              id="note"
              value={note}
              maxLength={80}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. 2 bags of mealie meal"
              className="mt-2 w-full rounded-xl border border-line bg-paper/60 px-3.5 py-3 text-[14px] outline-none focus:border-ink focus:bg-card"
            />
          </section>

          <UsdcExplainer />

          <HowItWorks />

          <footer className="flex items-center justify-center gap-3 pt-2 text-[11.5px] text-muted">
            <CoinGeckoCredit />
            <span aria-hidden="true">·</span>
            <span>Payments on Solana</span>
          </footer>

          {/* Sticky action */}
          <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-paper/90 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
            <div className="mx-auto max-w-[460px]">
              {formError && <p className="mb-2 text-center text-[12.5px] text-danger">{formError}</p>}
              <button
                type="button"
                disabled={!canCreate}
                onClick={createRequest}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-leaf text-[16px] font-semibold text-white shadow-[0_8px_24px_-12px_rgba(15,122,69,0.8)] transition enabled:hover:bg-leaf-deep disabled:bg-line-2 disabled:text-muted disabled:shadow-none"
              >
                {creating ? (
                  "Locking rate…"
                ) : !recipientValid ? (
                  "Add a wallet to get paid"
                ) : usdc ? (
                  <>
                    Create QR <span className="num font-medium opacity-80">· {formatToken(usdc)} USDC</span>
                  </>
                ) : (
                  "Enter an amount"
                )}
              </button>
              <p className="mt-2 text-center text-[11px] text-muted">
                {NETWORKS[network].label}
                {network === "devnet" ? " · test money only" : " · real USDC"}
              </p>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}

function NetworkToggle({ network, onChange, disabled }: { network: Network; onChange: (n: Network) => void; disabled: boolean }) {
  return (
    <div
      className={`flex h-9 items-center rounded-full border border-line bg-card p-0.5 text-[12px] font-semibold ${disabled ? "opacity-50" : ""}`}
      role="radiogroup"
      aria-label="Solana network"
    >
      {(["devnet", "mainnet"] as Network[]).map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={network === n}
          disabled={disabled}
          onClick={() => onChange(n)}
          className={`h-full rounded-full px-2.5 transition ${
            network === n ? (n === "devnet" ? "bg-copper-soft text-[#9a4a0c]" : "bg-leaf-soft text-leaf-deep") : "text-muted"
          }`}
        >
          {NETWORKS[n].label}
        </button>
      ))}
    </div>
  );
}

function LiveBadge({ ageSec, stale, error }: { ageSec: number | null; stale: boolean; error: boolean }) {
  if (error) return <span className="text-[11.5px] text-[#ffb4a8]">Offline</span>;
  if (ageSec === null) return <span className="text-[11.5px] text-paper/50">Loading rates…</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-[11.5px] text-paper/60">
      <span className={`pulse-dot relative h-1.5 w-1.5 rounded-full ${stale ? "bg-copper text-copper" : "bg-[#46d483] text-[#46d483]"}`} />
      {stale ? "Cached" : "Live"} · {ageSec < 5 ? "just now" : `${ageSec}s ago`}
    </span>
  );
}

function HowItWorks() {
  const steps = useMemo(
    () => [
      ["Type the price", "in kwacha, naira, shillings, cedi, rand or dollars."],
      ["Show the QR", "Kwacha Check locks today's CoinGecko rate into a Solana Pay request."],
      ["Get paid", "We watch Solana and show a receipt the moment USDC lands."],
    ],
    [],
  );
  return (
    <section className="rounded-3xl border border-line bg-card p-5">
      <p className="text-[15px] font-semibold">How it works</p>
      <ol className="mt-3 space-y-3">
        {steps.map(([t, b], i) => (
          <li key={t} className="flex gap-3">
            <span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-[12px] font-semibold text-paper">
              {i + 1}
            </span>
            <p className="text-[13.5px] leading-relaxed text-ink-2">
              <span className="font-semibold text-ink">{t}</span> {b}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
