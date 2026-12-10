"use client";

import { useState } from "react";

const POINTS = [
  {
    title: "A digital US dollar",
    body: "1 USDC is designed to always be worth about 1 US dollar. Circle, a regulated US company, holds cash and short-term US bonds to back every coin.",
  },
  {
    title: "Lives in a Solana wallet",
    body: "You keep USDC in an app like Phantom or Solflare. You hold the keys yourself; there is no bank account or card needed to receive it.",
  },
  {
    title: "Fast and almost free",
    body: "Sending USDC on Solana settles in seconds and the network fee is usually less than one ngwee, whether you send K10 or K10,000.",
  },
  {
    title: "Why price in kwacha?",
    body: "Your customers think in kwacha. Kwacha Check turns the kwacha price into the exact USDC amount using live CoinGecko rates, so nobody has to do the maths.",
  },
];

export function UsdcExplainer() {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-3xl border border-line bg-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-5 py-4 text-left"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#2775ca] text-[13px] font-bold text-white">$</span>
        <span className="flex-1">
          <span className="block text-[15px] font-semibold">New to this? What is USDC?</span>
          <span className="block text-[13px] text-muted">A 30-second explainer</span>
        </span>
        <svg
          className={`h-5 w-5 text-muted transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path d="M5 8l5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ol className="rise space-y-4 border-t border-line px-5 py-5">
          {POINTS.map((p, i) => (
            <li key={p.title} className="flex gap-3">
              <span className="num mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-paper text-[12px] font-semibold text-ink-2">
                {i + 1}
              </span>
              <div>
                <p className="text-[14px] font-semibold">{p.title}</p>
                <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-2">{p.body}</p>
              </div>
            </li>
          ))}
          <li className="pl-9 text-[12.5px] text-muted">
            Trying it out? The app starts on Devnet, Solana&apos;s free test network. Get test USDC from{" "}
            <a className="underline underline-offset-2" href="https://faucet.circle.com" target="_blank" rel="noopener noreferrer">
              faucet.circle.com
            </a>
            .
          </li>
        </ol>
      )}
    </section>
  );
}
