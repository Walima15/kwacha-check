"use client";

import Link from "next/link";
import { CoinGeckoCredit } from "./Logo";
import { useI18n } from "./LocaleProvider";

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11.5px] text-fg-3">
      <CoinGeckoCredit />
      <span aria-hidden="true">·</span>
      <span>{t("footer.solana")}</span>
      <span aria-hidden="true">·</span>
      <Link href="/budget" className="hover:text-fg">
        {t("nav.budget")}
      </Link>
      <span aria-hidden="true">·</span>
      <Link href="/pilot" className="hover:text-fg">
        {t("nav.pilot")}
      </Link>
    </footer>
  );
}
