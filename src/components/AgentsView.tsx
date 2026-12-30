"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AGENT_AMOUNT_LIMITS,
  CASH_OUT_GUIDE,
  DEMO_SELLER_NOTICE,
  DEMO_SELLERS,
  guardCheckoutDraft,
} from "@/lib/agent-commerce";
import { CURRENCIES, DEFAULT_CURRENCY, type CurrencyCode } from "@/lib/currencies";
import { AppNav } from "./AppNav";
import { LanguageSwitch } from "./LanguageSwitch";
import { SiteFooter } from "./SiteFooter";
import { Wordmark } from "./Logo";
import { WalletButton } from "./WalletButton";

type TraceItem = { at: string; agent: string; detail: string };

type QuoteState = {
  usdc?: Record<string, number>;
  stale?: boolean;
  cached?: boolean;
};

export function AgentsView() {
  const [trace, setTrace] = useState<TraceItem[]>([]);
  const [quote, setQuote] = useState<QuoteState | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [amount, setAmount] = useState("150");
  const [currency, setCurrency] = useState<CurrencyCode>(DEFAULT_CURRENCY);
  const [recipient, setRecipient] = useState("");
  const [note, setNote] = useState("");
  const [network, setNetwork] = useState<"devnet" | "mainnet">("devnet");
  const [allowDemo, setAllowDemo] = useState(false);
  const [checkoutResult, setCheckoutResult] = useState<Record<string, unknown> | null>(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signature, setSignature] = useState("");
  const [receipt, setReceipt] = useState<Record<string, unknown> | null>(null);
  const [receiptError, setReceiptError] = useState("");
  const [sellerQuery, setSellerQuery] = useState("");
  const [busy, setBusy] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const checkoutApproved = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirmOpen && !dialog.open) dialog.showModal();
    if (!confirmOpen && dialog.open) dialog.close();
  }, [confirmOpen]);

  const sellers = useMemo(() => {
    const q = sellerQuery.trim().toLowerCase();
    if (!q) return DEMO_SELLERS;
    return DEMO_SELLERS.filter((s) =>
      [s.id, s.name, s.city, s.stall, s.goods, s.wallet].some((v) => v.toLowerCase().includes(q)),
    );
  }, [sellerQuery]);

  function log(agent: string, detail: string) {
    setTrace((prev) => [{ at: new Date().toISOString(), agent, detail }, ...prev].slice(0, 40));
  }

  useEffect(() => {
    const existing = document.querySelector('script[data-kwacha-agents="1"]');
    if (existing) return;
    const script = document.createElement("script");
    script.type = "module";
    script.src = "/agents/site.js";
    script.dataset.kwachaAgents = "1";
    document.body.appendChild(script);
  }, []);

  async function runQuote(e?: FormEvent) {
    e?.preventDefault();
    setBusy("quote");
    setQuoteError("");
    log("quote_agent", `Requested live quote for ${amount || "rates"} ${currency}`);
    try {
      const res = await fetch("/api/quote");
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Quote failed");
      setQuote(data);
      const rate = data.usdc?.[currency];
      const local = Number(amount);
      const converted = local > 0 && rate > 0 ? (local / rate).toFixed(6) : null;
      log(
        "quote_agent",
        converted
          ? `${local} ${currency} ≈ ${converted} USDC at ${rate} ${currency} per USDC`
          : `Live USDC/${currency} rate ${rate}`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Quote failed";
      setQuoteError(message);
      log("quote_agent", message);
    } finally {
      setBusy("");
    }
  }

  function openCheckoutConfirm(e: FormEvent) {
    e.preventDefault();
    setCheckoutError("");
    setCheckoutResult(null);
    const checked = guardCheckoutDraft({
      amount: Number(amount),
      currency,
      recipient,
      network,
      note,
      allowDemoWallet: allowDemo,
    });
    if (!checked.ok) {
      setCheckoutError(checked.reason);
      log("checkout_agent", checked.reason);
      return;
    }
    log("checkout_agent", "Waiting for human approval before preparing a Solana Pay request");
    setConfirmOpen(true);
  }

  async function prepareCheckout() {
    checkoutApproved.current = true;
    setConfirmOpen(false);
    setBusy("checkout");
    log("checkout_agent", "Human approved. Preparing Solana Pay request. No funds will be signed or sent.");
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(amount),
          currency,
          recipient: recipient.trim(),
          network,
          note,
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Could not prepare checkout");
      setCheckoutResult(data);
      log("checkout_agent", `Prepared request ${data.reference}. Human still pays in their own wallet.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Checkout failed";
      setCheckoutError(message);
      log("checkout_agent", message);
    } finally {
      setBusy("");
    }
  }

  async function verifyReceipt(e: FormEvent) {
    e.preventDefault();
    setBusy("receipt");
    setReceiptError("");
    setReceipt(null);
    log("receipt_agent", `Checking signature on ${network}`);
    try {
      const params = new URLSearchParams({ signature: signature.trim(), network });
      if (recipient.trim()) params.set("recipient", recipient.trim());
      const res = await fetch(`/api/receipts?${params}`);
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Could not verify");
      setReceipt(data);
      log("receipt_agent", data.found ? "Signature found on-chain" : "Signature not found yet");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Verify failed";
      setReceiptError(message);
      log("receipt_agent", message);
    } finally {
      setBusy("");
    }
  }

  const usdcRate = quote?.usdc?.[currency];
  const localAmount = Number(amount);
  const usdcAmount = localAmount > 0 && usdcRate ? localAmount / usdcRate : null;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[980px] flex-col px-4 pb-16 pt-4 sm:px-6">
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
      <div className="mt-4">
        <AppNav />
      </div>

      <main className="mt-6 space-y-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-molten">Open agentic web · commerce network</p>
        <h1 className="font-display text-[28px] font-medium leading-tight tracking-[-0.03em] sm:text-[34px]">
          Agents that quote, prepare, and verify. You still pay.
        </h1>
        <p className="max-w-[62ch] text-[15px] leading-relaxed text-fg-2">
          Kwacha Check now publishes a browser-run agent network. Quote, receipt, cash-out and demo-seller tools work
          without an AI key. Natural-language chat uses a key you keep in this browser. Checkout never signs or sends
          funds.
        </p>

        <section className="panel rounded-[28px] p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-medium">AI declaration and guardrails</h2>
          <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-fg-2">
            <li>This page can run AI agents in your browser. Deterministic tools do not need a model.</li>
            <li>If you add an LLM key, it stays in this browser and is sent only to the router you choose.</li>
            <li>Checkout prepares a Solana Pay request only. A human approves and pays in their own wallet.</li>
            <li>Devnet is the default. Agent requests are capped at {AGENT_AMOUNT_LIMITS.ZMW.toLocaleString()} ZMW and equivalent limits in other currencies.</li>
            <li>The seller directory is demo / synthetic data. No users or transactions are invented.</li>
          </ul>
          <p className="mt-3 text-[12.5px] text-fg-3">
            Network URL for other agent sites: <span className="font-mono text-fg-2">/agents/kwacha_commerce</span>
          </p>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <form className="panel rounded-[28px] p-5" onSubmit={runQuote}>
            <p className="font-mono text-[11px] text-fg-4">QUOTE AGENT · no key needed</p>
            <h2 className="mt-1 font-display text-[16px] font-medium">Live ZMW to USDC</h2>
            <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
              <input
                className="min-h-[44px] rounded-2xl border border-hairline bg-surface-2 px-3 text-[15px]"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-label="Amount"
              />
              <select
                className="min-h-[44px] rounded-2xl border border-hairline bg-surface-2 px-3"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                aria-label="Currency"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
            <button className="bg-molten mt-3 inline-flex min-h-[44px] items-center rounded-full px-4 text-[13px] font-semibold text-void" disabled={busy === "quote"}>
              {busy === "quote" ? "Quoting…" : "Get live quote"}
            </button>
            {quoteError ? <p className="mt-3 text-[13px] text-danger">{quoteError}</p> : null}
            {usdcAmount ? (
              <p className="num mt-3 text-[15px] text-fg">
                {localAmount} {currency} ≈ {usdcAmount.toFixed(6)} USDC
                {quote?.cached || quote?.stale ? " · cached" : " · live"}
              </p>
            ) : null}
            <p className="mt-2 text-[11.5px] text-fg-3">Data by CoinGecko API</p>
          </form>

          <form className="panel rounded-[28px] p-5" onSubmit={openCheckoutConfirm}>
            <p className="font-mono text-[11px] text-fg-4">CHECKOUT AGENT · human approval</p>
            <h2 className="mt-1 font-display text-[16px] font-medium">Prepare a Solana Pay request</h2>
            <input
              className="mt-4 min-h-[44px] w-full rounded-2xl border border-hairline bg-surface-2 px-3 text-[14px]"
              placeholder="Seller Solana wallet"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
            />
            <input
              className="mt-2 min-h-[44px] w-full rounded-2xl border border-hairline bg-surface-2 px-3 text-[14px]"
              placeholder="Note (optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                className={`min-h-[44px] rounded-full px-3 text-[12.5px] font-semibold ${network === "devnet" ? "bg-surface-3 text-fg" : "text-fg-3"}`}
                onClick={() => setNetwork("devnet")}
              >
                Devnet
              </button>
              <button
                type="button"
                className={`min-h-[44px] rounded-full px-3 text-[12.5px] font-semibold ${network === "mainnet" ? "bg-surface-3 text-fg" : "text-fg-3"}`}
                onClick={() => setNetwork("mainnet")}
              >
                Mainnet
              </button>
            </div>
            <label className="mt-3 flex items-start gap-2 text-[12.5px] text-fg-2">
              <input type="checkbox" className="mt-1" checked={allowDemo} onChange={(e) => setAllowDemo(e.target.checked)} />
              I am practising with a synthetic demo wallet. Do not send real USDC.
            </label>
            <button className="bg-molten mt-3 inline-flex min-h-[44px] items-center rounded-full px-4 text-[13px] font-semibold text-void" disabled={busy === "checkout"}>
              Review and prepare
            </button>
            {checkoutError ? <p className="mt-3 text-[13px] text-danger">{checkoutError}</p> : null}
            {checkoutResult ? (
              <div className="mt-3 space-y-1 text-[13px] text-fg-2">
                <p>Request prepared. Nothing was signed or sent.</p>
                <p className="break-all font-mono text-[12px]">{String(checkoutResult.url)}</p>
                <a className="text-molten underline" href={String(checkoutResult.url)}>
                  Open pay link
                </a>
              </div>
            ) : null}
          </form>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <form className="panel rounded-[28px] p-5" onSubmit={verifyReceipt}>
            <p className="font-mono text-[11px] text-fg-4">RECEIPT AGENT · no key needed</p>
            <h2 className="mt-1 font-display text-[16px] font-medium">Verify a signature on-chain</h2>
            <input
              className="mt-4 min-h-[44px] w-full rounded-2xl border border-hairline bg-surface-2 px-3 font-mono text-[12.5px]"
              placeholder="Solana signature"
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
            />
            <button className="mt-3 inline-flex min-h-[44px] items-center rounded-full bg-surface-3 px-4 text-[13px] font-semibold" disabled={busy === "receipt"}>
              {busy === "receipt" ? "Checking…" : "Verify receipt"}
            </button>
            {receiptError ? <p className="mt-3 text-[13px] text-danger">{receiptError}</p> : null}
            {receipt ? (
              <pre className="mt-3 overflow-auto rounded-2xl bg-surface-2 p-3 text-[11.5px] text-fg-2">{JSON.stringify(receipt, null, 2)}</pre>
            ) : null}
          </form>

          <section className="panel rounded-[28px] p-5">
            <p className="font-mono text-[11px] text-fg-4">CASH-OUT GUIDE AGENT · no key needed</p>
            <h2 className="mt-1 font-display text-[16px] font-medium">{CASH_OUT_GUIDE.title}</h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-fg-2">{CASH_OUT_GUIDE.intro}</p>
            <ol className="mt-3 space-y-2 text-[13px] text-fg-2">
              {CASH_OUT_GUIDE.steps.map((s) => (
                <li key={s.title}>
                  <strong className="text-fg">{s.title}.</strong> {s.body}
                </li>
              ))}
            </ol>
            <Link href="/cash-out" className="mt-3 inline-flex text-[13px] text-molten underline">
              Open the full cash-out page
            </Link>
          </section>
        </section>

        <section className="panel rounded-[28px] p-5">
          <p className="font-mono text-[11px] text-fg-4">SELLER DISCOVERY · DEMO / SYNTHETIC DATA</p>
          <h2 className="mt-1 font-display text-[16px] font-medium">Demo seller directory</h2>
          <p className="mt-2 text-[13px] text-fg-2">{DEMO_SELLER_NOTICE}</p>
          <input
            className="mt-3 min-h-[44px] w-full rounded-2xl border border-hairline bg-surface-2 px-3 text-[14px]"
            placeholder="Filter demo listings"
            value={sellerQuery}
            onChange={(e) => {
              setSellerQuery(e.target.value);
              log("seller_discovery_agent", `Filtered demo directory: ${e.target.value || "all"}`);
            }}
          />
          <ul className="mt-3 space-y-2">
            {sellers.map((s) => (
              <li key={s.id} className="rounded-2xl bg-surface-2 p-3 text-[13px]">
                <p className="font-semibold text-fg">{s.name}</p>
                <p className="text-fg-3">
                  {s.city} · {s.goods}
                </p>
                <p className="mt-1 break-all font-mono text-[11.5px] text-fg-3">{s.wallet}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel rounded-[28px] p-5">
          <p className="font-mono text-[11px] text-fg-4">VISIBLE TRACE</p>
          <h2 className="mt-1 font-display text-[16px] font-medium">What each agent did</h2>
          {trace.length === 0 ? (
            <p className="mt-3 text-[13px] text-fg-3">Run a tool to see the trace. Chat turns also appear in the assistant panel.</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {trace.map((item, i) => (
                <li key={`${item.at}-${i}`} className="rounded-2xl bg-surface-2 p-3 text-[12.5px]">
                  <p className="font-mono text-[11px] text-molten">{item.agent}</p>
                  <p className="text-fg-2">{item.detail}</p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section id="assistant" className="assistant panel rounded-[28px] p-5 sm:p-6" aria-labelledby="assistant-heading">
          <h2 id="assistant-heading" className="font-display text-[18px] font-medium">
            Ask the agent network
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-fg-2">
            Natural-language requests run in your browser on the published network. Add your own LLM key in AI model
            settings. The site does not pay for model calls.
          </p>
          <p className="assistant-note mt-2 text-[12.5px] text-fg-3">
            Your messages and the page data the assistant reads go to the LLM provider you choose. You confirm anything
            that cannot be undone before it happens.
          </p>
          <p id="assistant-status" className="mt-2 text-[12.5px] text-fg-3" role="status">
            Connecting the assistant… If this message stays, the assistant could not load. You can still use the tools on
            this page.
          </p>
          <div id="agent-app" className="mt-4">
            <div data-ns-slot="header"></div>
            <div className="assistant-panels">
              <div data-ns-slot="chat"></div>
              <div data-ns-slot="agents"></div>
            </div>
            <details className="assistant-settings mt-3">
              <summary className="cursor-pointer text-[13px] font-semibold">AI model settings</summary>
              <div data-ns-slot="settings" className="mt-3"></div>
            </details>
          </div>
        </section>
      </main>

      <div className="mt-8">
        <SiteFooter />
      </div>

      <dialog
        ref={dialogRef}
        className="assistant-review"
        onClose={() => {
          setConfirmOpen(false);
          if (!checkoutApproved.current) {
            log("checkout_agent", "Human declined. No payment request was created.");
          }
          checkoutApproved.current = false;
        }}
      >
        <h2>Prepare this payment request?</h2>
        <p>Kwacha Check will lock the live rate and create a Solana Pay request. Nothing is signed or sent.</p>
        <dl>
          <dt>Amount</dt>
          <dd>
            {amount} {currency}
          </dd>
          <dt>Pay to</dt>
          <dd>{recipient}</dd>
          <dt>Network</dt>
          <dd>{network === "devnet" ? "Devnet (test USDC)" : "Mainnet (real USDC)"}</dd>
          <dt>Note</dt>
          <dd>{note || "—"}</dd>
        </dl>
        <button type="button" onClick={prepareCheckout}>
          Prepare the request
        </button>
        <button
          type="button"
          className="assistant-decline"
          onClick={() => setConfirmOpen(false)}
        >
          Don&apos;t prepare it
        </button>
      </dialog>
    </div>
  );
}
