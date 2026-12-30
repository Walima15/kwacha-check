"use client";

import Link from "next/link";
import { AppNav } from "./AppNav";
import { LanguageSwitch } from "./LanguageSwitch";
import { PilotFeedbackForm, PilotSignupForm } from "./PilotForms";
import { SiteFooter } from "./SiteFooter";
import { Wordmark } from "./Logo";

export function PilotView() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-4 pb-16 pt-4 sm:px-6">
      <header className="flex items-center gap-3">
        <Link href="/" aria-label="Kwacha Check home">
          <Wordmark />
        </Link>
        <div className="ml-auto">
          <LanguageSwitch />
        </div>
      </header>
      <div className="mt-4">
        <AppNav />
      </div>

      <main className="mt-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-molten">Lusaka · free pilot</p>
        <h1 className="mt-2 font-display text-[28px] font-medium tracking-[-0.03em] sm:text-[34px]">Seller pilot</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-fg-2">
          Kwacha Check is looking for 10 Lusaka sellers to try pricing in kwacha and getting paid in USDC. The pilot is free. Target: 10 sellers onboarded, 5 still active at week 8. Those are targets, not results. No seller has been onboarded yet.
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-[14px] leading-relaxed text-fg-2">
          <li>You keep your own Solana wallet. Kwacha Check does not hold funds.</li>
          <li>The live app starts on Devnet so you can practise with test USDC.</li>
          <li>A smartphone helps. If you do not have one, say so on the form.</li>
        </ul>
        <p className="mt-4">
          <Link href="/pilot/flyer" className="text-[14px] font-semibold text-molten">
            Print the one-page A4 flyer
          </Link>
        </p>

        <div className="mt-6 space-y-4">
          <PilotSignupForm />
          <PilotFeedbackForm />
        </div>
        <SiteFooter />
      </main>
    </div>
  );
}
