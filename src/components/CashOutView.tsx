"use client";

import Link from "next/link";
import { AppNav } from "./AppNav";
import { LanguageSwitch } from "./LanguageSwitch";
import { useI18n } from "./LocaleProvider";
import { SiteFooter } from "./SiteFooter";
import { Wordmark } from "./Logo";
import { WalletButton } from "./WalletButton";

export function CashOutView() {
  const { t } = useI18n();
  const steps = [
    { n: "01", title: t("cash.s1t"), body: t("cash.s1b") },
    { n: "02", title: t("cash.s2t"), body: t("cash.s2b") },
    { n: "03", title: t("cash.s3t"), body: t("cash.s3b") },
    { n: "04", title: t("cash.s4t"), body: t("cash.s4b") },
  ];

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-4 pb-16 pt-4 sm:px-6">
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

      <main className="mt-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-molten">{t("cash.kicker")}</p>
        <h1 className="mt-2 font-display text-[28px] font-medium leading-tight tracking-[-0.03em] sm:text-[34px]">{t("cash.title")}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-fg-2">{t("cash.intro")}</p>

        <section className="panel mt-6 rounded-[28px] p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-medium">{t("cash.rulesTitle")}</h2>
          <ul className="mt-3 space-y-3 text-[13.5px] leading-relaxed text-fg-2">
            <li>
              {t("cash.rule1")}{" "}
              <a className="text-molten underline underline-offset-2" href="https://www.boz.zm/resources/frequently-asked-questions" target="_blank" rel="noopener noreferrer">
                FAQ
              </a>
            </li>
            <li>{t("cash.rule2")}</li>
            <li>
              {t("cash.rule3")}{" "}
              <a
                className="text-molten underline underline-offset-2"
                href="https://www.boz.zm/sites/default/files/2026-03/Registration%20of%20VASPs%20Operating%20in%20Zambia.pdf"
                target="_blank"
                rel="noopener noreferrer"
              >
                VASP notice
              </a>
            </li>
            <li>{t("cash.rule4")}</li>
          </ul>
        </section>

        <ol className="mt-5 space-y-3">
          {steps.map((s) => (
            <li key={s.n} className="panel rounded-[24px] p-5">
              <p className="font-mono text-[11px] text-fg-4">{s.n}</p>
              <h2 className="mt-1 font-display text-[16px] font-medium">{s.title}</h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-fg-2">{s.body}</p>
            </li>
          ))}
        </ol>

        <section className="panel mt-5 rounded-[28px] p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-medium">{t("cash.beforeTitle")}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[13.5px] leading-relaxed text-fg-2">
            <li>{t("cash.b1")}</li>
            <li>{t("cash.b2")}</li>
            <li>{t("cash.b3")}</li>
            <li>{t("cash.b4")}</li>
            <li>{t("cash.b5")}</li>
          </ul>
        </section>

        <p className="mt-6 text-[12.5px] leading-relaxed text-fg-3">{t("cash.close")}</p>
        <SiteFooter />
      </main>
    </div>
  );
}
