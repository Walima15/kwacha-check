"use client";

import { useState, type ReactNode } from "react";
import { Sheet } from "./ui/Sheet";

const Icon = ({ children }: { children: ReactNode }) => (
  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-hairline bg-surface-2 text-molten">
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  </span>
);

const POINTS: { title: string; body: string; icon: ReactNode }[] = [
  {
    title: "A digital US dollar",
    body: "1 USDC is designed to always be worth about 1 US dollar. Circle, a regulated US company, holds cash and short-term US bonds to back every coin.",
    icon: (
      <>
        <circle cx="10" cy="10" r="7.5" />
        <path d="M12.3 7.6c-.4-.8-1.3-1.3-2.3-1.3-1.3 0-2.3.8-2.3 1.8 0 2.4 4.8 1.2 4.8 3.7 0 1-1 1.9-2.5 1.9-1.1 0-2-.5-2.4-1.3M10 5v1.3m0 7.5V15" />
      </>
    ),
  },
  {
    title: "Lives in a Solana wallet",
    body: "You keep USDC in an app like Phantom or Solflare. You hold the keys yourself; there is no bank account or card needed to receive it.",
    icon: (
      <>
        <rect x="2.5" y="4.5" width="15" height="11" rx="2.5" />
        <path d="M13 10h1.5M2.5 7.5h12a1 1 0 0 0 1-1v-2" />
      </>
    ),
  },
  {
    title: "Fast and almost free",
    body: "Sending USDC on Solana settles in seconds and the network fee is usually less than one ngwee, whether you send K10 or K10,000.",
    icon: <path d="M11 2.5 4.5 11H10l-1 6.5L15.5 9H10l1-6.5Z" />,
  },
  {
    title: "Why price in kwacha?",
    body: "Your customers think in kwacha. Kwacha Check turns the kwacha price into the exact USDC amount using live CoinGecko rates, so nobody has to do the maths.",
    icon: (
      <>
        <path d="M5 3.5v13M5 10.5l6-7M7 8.5l5.5 8" />
        <path d="m12 12 1.8 1.8L17 10.5" />
      </>
    ),
  },
];

export function UsdcExplainer() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="panel group flex w-full items-center gap-4 rounded-[24px] p-4 text-left transition hover:border-hairline-2"
      >
        <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#2775ca] shadow-[0_8px_24px_-8px_rgba(39,117,202,0.8)]">
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="12" fill="none" stroke="#fff" strokeWidth="1.6" opacity=".5" />
            <path d="M19.4 12.6c-.5-1.1-1.8-1.8-3.3-1.8-1.9 0-3.3 1.1-3.3 2.6 0 3.5 6.9 1.7 6.9 5.3 0 1.5-1.5 2.7-3.6 2.7-1.6 0-2.9-.7-3.4-1.9M16 9v1.8m0 10.6V23" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </span>
        <span className="flex-1">
          <span className="block text-[15px] font-semibold text-fg">New to this? What is USDC?</span>
          <span className="block text-[13px] text-fg-3">A 30-second explainer</span>
        </span>
        <span className="grid h-9 w-9 place-items-center rounded-full border border-hairline text-fg-3 transition group-hover:translate-x-0.5 group-hover:text-fg">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M5 2.5 9.5 7 5 11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title="What is USDC?">
        <ol className="space-y-5">
          {POINTS.map((p) => (
            <li key={p.title} className="flex gap-4">
              <Icon>{p.icon}</Icon>
              <div>
                <p className="text-[15px] font-semibold text-fg">{p.title}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-fg-2">{p.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 rounded-2xl border border-hairline bg-surface-2 p-4 text-[12.5px] leading-relaxed text-fg-3">
          Trying it out? The app starts on Devnet, Solana&apos;s free test network. Get test USDC from{" "}
          <a className="font-medium text-molten underline underline-offset-2" href="https://faucet.circle.com" target="_blank" rel="noopener noreferrer">
            faucet.circle.com
          </a>
          .
        </p>
      </Sheet>
    </>
  );
}
