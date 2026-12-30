"use client";

import Link from "next/link";
import { AppNav } from "./AppNav";
import { Wordmark, CoinGeckoCredit } from "./Logo";
import { WalletButton } from "./WalletButton";

const STEPS: { n: string; title: string; body: string }[] = [
  {
    n: "01",
    title: "Keep USDC in a wallet you control",
    body: "After a customer pays, USDC sits in the Solana wallet you entered as “Pay to” — typically Phantom, Solflare or another self-custody app. Kwacha Check never holds the funds and cannot cash them out for you.",
  },
  {
    n: "02",
    title: "Send USDC on Solana to an exchange or broker you choose",
    body: "From that wallet, withdraw or send USDC on the Solana network to a platform that lets you sell crypto for kwacha. Confirm the deposit address and that the platform actually supports Solana USDC before you send. Network fees are paid in SOL.",
  },
  {
    n: "03",
    title: "Sell through that platform’s P2P or brokerage desk",
    body: "A common pattern in Zambia is peer-to-peer: you offer USDC (or USDT after a swap) and a buyer pays ZMW. Stay inside the platform’s escrow. Do not release crypto because someone sent a screenshot.",
  },
  {
    n: "04",
    title: "Receive kwacha on mobile money or a bank account",
    body: "Buyers in Zambia often pay with MTN Mobile Money, Airtel Money, Zamtel Kwacha, or a local bank transfer. Check your own mobile-money or bank balance before you mark the trade complete. Names on the payment account should match the account you registered.",
  },
];

export function CashOutView() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-4 pb-16 pt-4 sm:px-6">
      <header className="flex items-center gap-3">
        <Link href="/" aria-label="Kwacha Check home">
          <Wordmark />
        </Link>
        <div className="ml-auto">
          <WalletButton />
        </div>
      </header>
      <div className="mt-4">
        <AppNav />
      </div>

      <main className="mt-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-molten">Guide · not a service</p>
        <h1 className="mt-2 font-display text-[28px] font-medium leading-tight tracking-[-0.03em] sm:text-[34px]">
          Cash out USDC to kwacha
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-fg-2">
          Kwacha Check prices a sale in ZMW and helps you receive USDC on Solana. Turning that USDC into kwacha is a separate step you do yourself, with a wallet and a provider you choose. This page describes a realistic path. It is not an offer, a rate, or a partnership.
        </p>

        <section className="panel mt-6 rounded-[28px] p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-medium">What Zambian rules say</h2>
          <ul className="mt-3 space-y-3 text-[13.5px] leading-relaxed text-fg-2">
            <li>
              The kwacha and ngwee are the sole legal tender. The Bank of Zambia states that cryptocurrencies are not legal tender. See the Bank’s{" "}
              <a className="text-molten underline underline-offset-2" href="https://www.boz.zm/resources/frequently-asked-questions" target="_blank" rel="noopener noreferrer">
                FAQ
              </a>{" "}
              and the Bank of Zambia Act, 2022, section 18.
            </li>
            <li>
              Domestic transactions are settled in kwacha, except where the Currency Directives, 2025 list an exemption. Pricing a sale in ZMW and later converting USDC to kwacha is how many sellers stay aligned with that rule.
            </li>
            <li>
              On 16 March 2026 the Bank asked virtual asset service providers serving Zambia to register. That registration was not a licence. From 30 March 2026, institutions the Bank regulates may not handle transactions to or from unregistered providers. Notice:{" "}
              <a
                className="text-molten underline underline-offset-2"
                href="https://www.boz.zm/sites/default/files/2026-03/Registration%20of%20VASPs%20Operating%20in%20Zambia.pdf"
                target="_blank"
                rel="noopener noreferrer"
              >
                Registration of VASPs
              </a>
              .
            </li>
            <li>
              The Bank of Zambia Directives on Virtual Assets, 2026 (Gazette Notice No. 1439 of 2026, 18 September 2026) require a licence to operate as a VASP. A person who, as a business and on behalf of others, exchanges virtual assets for kwacha falls in that regime. Cashing out your own sales is different from running an exchange for other people. Check the Bank’s published directives and, when it is available, the public VASP register.
            </li>
          </ul>
        </section>

        <ol className="mt-5 space-y-3">
          {STEPS.map((s) => (
            <li key={s.n} className="panel rounded-[24px] p-5">
              <p className="font-mono text-[11px] text-fg-4">{s.n}</p>
              <h2 className="mt-1 font-display text-[16px] font-medium">{s.title}</h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-fg-2">{s.body}</p>
            </li>
          ))}
        </ol>

        <section className="panel mt-5 rounded-[28px] p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-medium">Before you send funds</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[13.5px] leading-relaxed text-fg-2">
            <li>Ask the provider for its Bank of Zambia registration or licence status and verify it yourself. This app does not endorse any exchange, P2P desk or WhatsApp dealer.</li>
            <li>Match the network: Solana USDC is not the same asset as USDC on another chain. A wrong-network deposit can be lost.</li>
            <li>P2P prices move. Compare more than one offer. This page does not quote a rate.</li>
            <li>Keep records of the Solana signature, the P2P order and the mobile-money credit. Tax and reporting duties, if any, are yours to confirm with a qualified adviser.</li>
            <li>Yellow Card closed its retail app on 1 January 2026. Individual cash-out through that app is no longer a route. Business products, if offered, are a separate arrangement with that company.</li>
          </ul>
        </section>

        <p className="mt-6 text-[12.5px] leading-relaxed text-fg-3">
          Rules and provider availability change. Confirm the current position with the Bank of Zambia (psd@boz.zm) and with the provider you intend to use. Kwacha Check is checkout software, not a money transmitter, exchange or mobile-money agent.
        </p>
        <div className="mt-4">
          <CoinGeckoCredit />
        </div>
      </main>
    </div>
  );
}
