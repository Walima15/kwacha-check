"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useWallet } from "@solana/wallet-adapter-react";
import { currencyInfo, DEFAULT_CURRENCY, formatMoney, type CurrencyCode } from "@/lib/currencies";
import { formatToken, localToSol, localToUsdc, parseAmountInput } from "@/lib/convert";
import { isValidAddress, NETWORKS } from "@/lib/solana";
import type { PaymentRequest, QuoteResponse, Receipt } from "@/lib/types";
import { parseCheckoutPrefill } from "@/lib/checkout-kit";
import { receiptToHistory, upsertHistory } from "@/lib/history";
import { useNetwork } from "./Providers";
import { AppNav } from "./AppNav";
import { CoinGeckoCredit, Wordmark } from "./Logo";
import { WalletButton } from "./WalletButton";
import { NetworkSwitch } from "./NetworkSwitch";
import { UsdcExplainer } from "./UsdcExplainer";
import { PaymentView } from "./PaymentView";
import { ReceiptView } from "./ReceiptView";
import { QuoteCard, type SparkData } from "./QuoteCard";
import { CurrencySheet } from "./CurrencySheet";
import { Keypad } from "./ui/Keypad";
import { groupTyped, RollingAmount } from "./ui/RollingAmount";

const PRESETS: Record<CurrencyCode, number[]> = {
  ZMW: [50, 100, 250, 500],
  NGN: [5000, 10000, 25000, 50000],
  KES: [500, 1000, 2500, 5000],
  GHS: [50, 100, 250, 500],
  ZAR: [50, 100, 250, 500],
  USD: [5, 10, 25, 50],
};

const RECIPIENT_KEY = "kwacha-check:recipient";
const REFRESH_MS = 30_000;

export function KwachaApp() {
  const { network, setNetwork } = useNetwork();
  const { publicKey } = useWallet();
  const searchParams = useSearchParams();
  const prefill = parseCheckoutPrefill(searchParams);
  const [currency, setCurrency] = useState<CurrencyCode>(prefill.currency ?? DEFAULT_CURRENCY);
  const [raw, setRaw] = useState(prefill.amount ?? "150");
  const [recipient, setRecipient] = useState(prefill.recipient ?? process.env.NEXT_PUBLIC_DEFAULT_RECIPIENT ?? "");
  const [note, setNote] = useState(prefill.note ?? "");
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [spark, setSpark] = useState<SparkData | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [lastLoad, setLastLoad] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [request, setRequest] = useState<PaymentRequest | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [sheet, setSheet] = useState(false);
  const [focused, setFocused] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);

  // Remember the merchant's wallet on this device; detect touch devices for the keypad.
  useEffect(() => {
    const saved = window.localStorage.getItem(RECIPIENT_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
    if (saved && !process.env.NEXT_PUBLIC_DEFAULT_RECIPIENT && !prefill.recipient) setRecipient(saved);
    if (prefill.network) setNetwork(prefill.network);
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
  }, [prefill.network, prefill.recipient, setNetwork]);

  const loadQuote = useCallback(async () => {
    try {
      const res = await fetch("/api/quote", { cache: "no-store" });
      const data = (await res.json()) as QuoteResponse;
      if (!data.ok) throw new Error(data.error || "Rates unavailable");
      setQuote(data);
      setQuoteError(null);
    } catch (e) {
      setQuoteError(e instanceof Error ? e.message : "Rates unavailable");
    } finally {
      setLastLoad(Date.now());
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch, then refresh every 30 s
    loadQuote();
    fetch("/api/sparkline")
      .then((r) => r.json())
      .then((d) => d.ok && setSpark({ prices: d.prices, change7d: d.change7d }))
      .catch(() => {});
    const t = setInterval(loadQuote, REFRESH_MS);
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
  const refreshProgress = lastLoad ? 1 - Math.min(1, (now - lastLoad) / REFRESH_MS) : 0;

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
  const display = groupTyped(raw);
  // Shrink the figure as the amount (plus its currency symbol) gets longer so it never clips.
  const amountWidth = display.length + Math.ceil(info.symbol.trim().length * 0.8);
  const amountSize =
    amountWidth > 11 ? "text-[34px] sm:text-[48px]" : amountWidth > 8 ? "text-[46px] sm:text-[60px]" : "text-[60px] sm:text-[76px]";

  const cta = (
    <button
      type="button"
      disabled={!canCreate}
      onClick={createRequest}
      className={`group relative flex h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl text-[16px] font-semibold transition active:scale-[0.99] ${
        canCreate
          ? "sheen bg-molten text-void shadow-[0_18px_40px_-16px_rgba(255,140,50,0.75),inset_0_1px_0_rgba(255,255,255,0.45)]"
          : "border border-hairline bg-surface-2 text-fg-3"
      }`}
    >
      {creating ? (
        "Locking rate…"
      ) : !recipientValid ? (
        "Add a wallet to get paid"
      ) : usdc ? (
        <>
          Create QR <span className="num font-mono text-[14px] font-medium opacity-75">· {formatToken(usdc)} USDC</span>
          <svg className="transition group-hover:translate-x-0.5" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3 8h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </>
      ) : (
        "Enter an amount"
      )}
    </button>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto flex min-h-dvh w-full max-w-[1180px] flex-col px-4 pb-40 pt-4 sm:px-6 lg:pb-16 lg:pt-6">
        <header className="flex items-center gap-3">
          <Wordmark />
          <span className="ml-3 hidden font-mono text-[11px] uppercase tracking-[0.14em] text-fg-4 xl:inline">
            Price locally · get paid in USDC
          </span>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden md:block">
              <NetworkSwitch network={network} onChange={setNetwork} disabled={view !== "compose"} />
            </div>
            <WalletButton />
          </div>
        </header>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <AppNav />
          <div className="md:hidden">
            <NetworkSwitch network={network} onChange={setNetwork} disabled={view !== "compose"} />
          </div>
        </div>
        {network === "mainnet" && view === "compose" && (
          <p className="mt-3 rounded-2xl border border-glacier/30 bg-glacier/10 px-4 py-3 text-[12.5px] leading-relaxed text-fg-2">
            Mainnet uses real USDC. Confirm the wallet, the amount and the mint before a customer pays. The live default stays Devnet until a mainnet payment has been proven.
          </p>
        )}

        <AnimatePresence mode="wait">
          {view === "receipt" && receipt && (
            <motion.div key="receipt" {...pageMotion}>
              <ReceiptView receipt={receipt} onNew={reset} />
            </motion.div>
          )}

          {view === "request" && request && (
            <motion.div key="request" {...pageMotion}>
              <PaymentView
                request={request}
                onCancel={() => setRequest(null)}
                onConfirmed={(signature, confirmedAt, payer) => {
                  const next = { ...request, signature, confirmedAt, payer: payer ?? null };
                  try {
                    upsertHistory(window.localStorage, receiptToHistory(next));
                  } catch {
                    /* private mode */
                  }
                  setReceipt(next);
                }}
              />
            </motion.div>
          )}

          {view === "compose" && (
            <motion.main key="compose" {...pageMotion} className="mt-5 lg:mt-10">
              <div className="mb-6 hidden lg:block">
                <h1 className="font-display text-[40px] font-medium leading-[1.05] tracking-[-0.035em] text-fg">
                  Price it in <span className="text-molten-grad">kwacha</span>.
                  <br />
                  Get paid in USDC.
                </h1>
              </div>

              <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-start lg:gap-6">
                {/* Left column on desktop; dissolves into the mobile flow below lg. */}
                <div className="contents lg:flex lg:flex-col lg:gap-4">
                  {/* Terminal */}
                  <section className="panel order-1 rounded-[28px] p-5 sm:p-6" aria-label="Amount">
                    <div className="flex items-center justify-between">
                      <label htmlFor="amount" className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-fg-3">
                        Amount to charge
                      </label>
                      <button
                        type="button"
                        onClick={() => setSheet(true)}
                        aria-haspopup="dialog"
                        className="inline-flex h-11 items-center gap-2 rounded-full border border-hairline-2 bg-surface-2 pl-1.5 pr-3 transition hover:border-fg-4"
                      >
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-surface-3 text-[17px]" aria-hidden="true">
                          {info.flag}
                        </span>
                        <span className="font-display text-[13px] font-medium">{currency}</span>
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-fg-3" aria-hidden="true">
                          <path d="m3 4.5 3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span className="sr-only">Change currency, currently {info.name}</span>
                      </button>
                    </div>

                    <div
                      className="relative mt-5 flex min-h-[92px] cursor-text items-center sm:min-h-[110px]"
                      onClick={() => amountRef.current?.focus()}
                    >
                      <span className={`font-display font-medium tracking-[-0.04em] ${amountSize} flex items-baseline`}>
                        <span className="mr-2 text-[0.5em] font-normal text-fg-3">{info.symbol.trim()}</span>
                        <RollingAmount text={display || "0"} muted={!display} />
                        <span
                          className={`ml-1 inline-block h-[0.8em] w-[3px] self-center rounded-full bg-molten ${
                            focused ? "animate-pulse" : "opacity-0"
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                      <input
                        ref={amountRef}
                        id="amount"
                        inputMode={coarse ? "none" : "decimal"}
                        autoComplete="off"
                        value={raw}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
                        onChange={(e) => setRaw(e.target.value.replace(/[^\d.,]/g, ""))}
                        placeholder="0"
                        aria-label={`Amount in ${info.name}`}
                        className="absolute inset-0 h-full w-full cursor-text opacity-0"
                      />
                    </div>
                    <p className="text-[12.5px] text-fg-3">{info.name}</p>

                    <div className="mt-5 grid grid-cols-4 gap-2">
                      {PRESETS[currency].map((p) => {
                        const active = amount === p;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setRaw(String(p))}
                            className={`num h-11 rounded-xl border font-mono text-[13px] font-medium transition active:scale-[0.97] ${
                              active
                                ? "border-molten/50 bg-molten/10 text-molten"
                                : "border-hairline bg-surface-2/60 text-fg-2 hover:border-hairline-2 hover:text-fg"
                            }`}
                          >
                            {formatMoney(p, currency, 0)}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-4 border-t border-hairline pt-3 md:hidden">
                      <Keypad value={raw} onChange={setRaw} />
                    </div>
                  </section>

                  {/* Recipient */}
                  <section className="panel order-3 rounded-[28px] p-5 sm:p-6" aria-label="Recipient">
                    <div className="flex items-center justify-between">
                      <label htmlFor="recipient" className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-fg-3">
                        Pay to (your Solana wallet)
                      </label>
                      {publicKey && publicKey.toBase58() !== recipient && (
                        <button
                          type="button"
                          onClick={() => setRecipient(publicKey.toBase58())}
                          className="min-h-[44px] text-[12.5px] font-semibold text-molten"
                        >
                          Use my wallet
                        </button>
                      )}
                    </div>
                    <div className="relative mt-2">
                      <input
                        id="recipient"
                        value={recipient}
                        onChange={(e) => setRecipient(e.target.value.trim())}
                        placeholder="Paste a Solana address"
                        spellCheck={false}
                        autoComplete="off"
                        className={`h-[52px] w-full rounded-2xl border bg-void/50 pl-4 pr-11 font-mono text-[13px] text-fg outline-none transition placeholder:text-fg-4 focus:bg-void/80 ${
                          recipient && !recipientValid ? "border-danger/70" : "border-hairline focus:border-molten/60"
                        }`}
                      />
                      {recipientValid && (
                        <span className="absolute right-3.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full bg-glacier/15 text-glacier">
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                            <path d="m2.5 6.2 2.2 2.2L9.5 3.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      )}
                    </div>
                    {recipient && !recipientValid && (
                      <p className="mt-1.5 text-[12px] text-danger">That doesn&apos;t look like a Solana address.</p>
                    )}
                    <label
                      htmlFor="note"
                      className="mt-5 block font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-fg-3"
                    >
                      What&apos;s it for? <span className="normal-case tracking-normal text-fg-4">(optional)</span>
                    </label>
                    <input
                      id="note"
                      value={note}
                      maxLength={80}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. 2 bags of mealie meal"
                      className="mt-2 h-[52px] w-full rounded-2xl border border-hairline bg-void/50 px-4 text-[14px] text-fg outline-none transition placeholder:text-fg-4 focus:border-molten/60 focus:bg-void/80"
                    />

                    <div className="mt-6 hidden lg:block">
                      {formError && <p className="mb-2 text-center text-[12.5px] text-danger">{formError}</p>}
                      {cta}
                      <p className="mt-2.5 text-center font-mono text-[11px] text-fg-3">
                        {NETWORKS[network].label}
                        {network === "devnet" ? " · test money only" : " · real USDC"}
                      </p>
                    </div>
                  </section>
                </div>

                {/* Right column on desktop */}
                <div className="contents lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-4">
                  <div className="order-2">
                    <QuoteCard
                      quote={quote}
                      quoteError={quoteError}
                      currency={currency}
                      usdc={usdc}
                      sol={sol}
                      rate={rate}
                      solRate={solRate}
                      ageSec={ageSec}
                      refreshProgress={refreshProgress}
                      spark={spark}
                    />
                  </div>
                  <div className="order-4 flex flex-col gap-4">
                    <UsdcExplainer />
                    <a
                      href="/cash-out"
                      className="panel flex w-full items-center gap-4 rounded-[24px] p-4 text-left transition hover:border-hairline-2"
                    >
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-hairline bg-surface-2 text-molten">
                        <svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                          <path d="M4 10h12M12 6l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <span className="flex-1">
                        <span className="block text-[15px] font-semibold text-fg">Cash out USDC to kwacha</span>
                        <span className="block text-[13px] text-fg-3">A factual guide: wallet, exchange P2P, mobile money</span>
                      </span>
                    </a>
                    <HowItWorks />
                    <footer className="flex items-center justify-center gap-3 text-[11.5px] text-fg-3">
                      <CoinGeckoCredit />
                      <span aria-hidden="true">·</span>
                      <span>Payments on Solana</span>
                    </footer>
                  </div>
                </div>
              </div>

              {/* Sticky action (mobile / tablet) */}
              <div className="fixed inset-x-0 bottom-0 z-20 border-t border-hairline bg-void/75 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:hidden">
                <div className="mx-auto max-w-[560px]">
                  {formError && <p className="mb-2 text-center text-[12.5px] text-danger">{formError}</p>}
                  {cta}
                  <p className="mt-2 text-center font-mono text-[11px] text-fg-3">
                    {NETWORKS[network].label}
                    {network === "devnet" ? " · test money only" : " · real USDC"}
                  </p>
                </div>
              </div>

              <CurrencySheet open={sheet} onClose={() => setSheet(false)} currency={currency} onSelect={setCurrency} quote={quote} />
            </motion.main>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

const pageMotion = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

function HowItWorks() {
  const steps: [string, string, React.ReactNode][] = [
    [
      "Type the price",
      "in kwacha, naira, shillings, cedi, rand or dollars.",
      <path key="a" d="M4 4h12v12H4zM7 8h6M7 12h3" />,
    ],
    [
      "Show the QR",
      "Kwacha Check locks today's CoinGecko rate into a Solana Pay request.",
      <path key="b" d="M3.5 3.5h5v5h-5zM11.5 3.5h5v5h-5zM3.5 11.5h5v5h-5zM12 12h1.5v1.5H12zM15 15h1.5v1.5H15zM12 15.5h1" />,
    ],
    [
      "Get paid",
      "We watch Solana and show a receipt the moment USDC lands.",
      <path key="c" d="m4.5 10.5 3.5 3.5 7.5-8" />,
    ],
  ];
  return (
    <section className="panel rounded-[28px] p-5 sm:p-6">
      <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-fg-3">How it works</p>
      <ol className="relative mt-4 space-y-4">
        <span className="absolute bottom-5 left-[19px] top-5 w-px bg-gradient-to-b from-molten/50 via-hairline-2 to-glacier/40" aria-hidden="true" />
        {steps.map(([t, b, icon], i) => (
          <li key={t} className="relative flex gap-3.5">
            <span className="relative z-[1] grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-hairline-2 bg-surface-2 text-fg-2">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {icon}
              </svg>
            </span>
            <p className="pt-0.5 text-[13.5px] leading-relaxed text-fg-2">
              <span className="mr-1.5 font-mono text-[11px] text-fg-4">0{i + 1}</span>
              <span className="font-semibold text-fg">{t}</span> {b}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
