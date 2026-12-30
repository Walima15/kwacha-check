"use client";

import Link from "next/link";
import {
  GRANT_TOTAL_USD,
  KPI_TARGETS,
  MILESTONES,
  SCALE_DOWN_ORDER,
  UPDATE_LOG,
  grantLineTotal,
  milestoneLineTotal,
} from "@/lib/budget";
import { AppNav } from "./AppNav";
import { LanguageSwitch } from "./LanguageSwitch";
import { SiteFooter } from "./SiteFooter";
import { Wordmark } from "./Logo";

function usd(n: number) {
  return `$${n.toLocaleString("en-US")}`;
}

export function BudgetView() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[760px] flex-col px-4 pb-16 pt-4 sm:px-6">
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
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-molten">Grant transparency</p>
        <h1 className="mt-2 font-display text-[28px] font-medium tracking-[-0.03em] sm:text-[34px]">Budget</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-fg-2">
          100% of grant funds go to the Kwacha Check project. This page repeats the submitted budget. It does not report spend that has not happened.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="panel rounded-[22px] p-4">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-3">Submitted total</p>
            <p className="num mt-1 font-display text-[26px]">{usd(GRANT_TOTAL_USD)}</p>
          </div>
          <div className="panel rounded-[22px] p-4">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-3">Line items add up to</p>
            <p className="num mt-1 font-display text-[26px]">{usd(grantLineTotal())}</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {MILESTONES.map((m) => (
            <section key={m.id} className="panel rounded-[28px] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] text-fg-4">
                    {m.id} · {m.weeks}
                  </p>
                  <h2 className="mt-1 font-display text-[18px] font-medium">{m.title}</h2>
                </div>
                <span className="rounded-full border border-hairline-2 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-fg-2">
                  {m.status === "in_progress" ? "In progress" : "Not started"}
                </span>
              </div>
              <p className="num mt-3 font-display text-[22px] text-molten">{usd(m.usd)}</p>
              <ul className="mt-3 space-y-2 text-[13.5px] text-fg-2">
                {m.lines.map((line) => (
                  <li key={line.label} className="flex justify-between gap-4 border-b border-hairline py-2 last:border-0">
                    <span>{line.label}</span>
                    <span className="num shrink-0 font-mono text-fg">{usd(line.usd)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-right font-mono text-[11px] text-fg-4">Lines total {usd(milestoneLineTotal(m))}</p>
            </section>
          ))}
        </div>

        <section className="panel mt-5 rounded-[28px] p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-medium">KPI targets</h2>
          <p className="mt-2 text-[13.5px] text-fg-3">These are targets, not results. No seller count is claimed yet.</p>
          <ul className="mt-3 space-y-2">
            {KPI_TARGETS.map((k) => (
              <li key={k.label} className="flex justify-between gap-4 text-[14px]">
                <span className="text-fg-2">{k.label}</span>
                <span className="num font-mono text-fg">{k.target}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel mt-5 rounded-[28px] p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-medium">If a smaller grant is awarded</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-fg-2">
            The plan scales down. Priority order is {SCALE_DOWN_ORDER.join(", then ")}: keep mainnet-ready checkout first, then the Lusaka pilot, then languages and the kit.
          </p>
        </section>

        <section className="mt-5">
          <h2 className="font-display text-[16px] font-medium">Public update log</h2>
          <ol className="mt-3 space-y-3">
            {UPDATE_LOG.map((item) => (
              <li key={item.title} className="panel rounded-[24px] p-4">
                <p className="font-mono text-[11px] text-fg-4">
                  {item.date} · {item.milestone}
                  {item.shippedEarly ? " · shipped early" : ""}
                </p>
                <p className="mt-1 text-[15px] font-semibold text-fg">{item.title}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-fg-2">{item.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <SiteFooter />
      </main>
    </div>
  );
}
