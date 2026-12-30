"use client";

import { CURRENCIES, formatMoney, type CurrencyCode } from "@/lib/currencies";
import type { QuoteResponse } from "@/lib/types";
import { Sheet } from "./ui/Sheet";
import { useI18n } from "./LocaleProvider";

export function CurrencySheet({
  open,
  onClose,
  currency,
  onSelect,
  quote,
}: {
  open: boolean;
  onClose: () => void;
  currency: CurrencyCode;
  onSelect: (c: CurrencyCode) => void;
  quote: QuoteResponse | null;
}) {
  const { t } = useI18n();
  return (
    <Sheet open={open} onClose={onClose} title={t("quote.chargeIn")}>
      <ul className="space-y-1.5" role="radiogroup" aria-label={t("quote.currency")}>
        {CURRENCIES.map((c) => {
          const active = c.code === currency;
          const r = quote?.usdc[c.code];
          return (
            <li key={c.code}>
              <button
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  onSelect(c.code);
                  onClose();
                }}
                className={`flex min-h-[60px] w-full items-center gap-3.5 rounded-2xl border px-3.5 text-left transition ${
                  active ? "border-molten/50 bg-molten/[0.07]" : "border-transparent hover:bg-surface-2"
                }`}
              >
                <span className="grid h-10 w-10 place-items-center rounded-full bg-surface-3 text-[22px]" aria-hidden="true">
                  {c.flag}
                </span>
                <span className="flex-1">
                  <span className="block font-display text-[14px] font-medium text-fg">{c.code}</span>
                  <span className="block text-[12.5px] text-fg-3">{c.name}</span>
                </span>
                <span className="text-right">
                  <span className="num block font-mono text-[13px] text-fg-2">{r ? formatMoney(r, c.code, 2) : "—"}</span>
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-fg-4">{t("quote.perUsdc")}</span>
                </span>
                <span className={`ml-1 grid h-5 w-5 place-items-center rounded-full border ${active ? "border-molten bg-molten" : "border-hairline-2"}`}>
                  {active && (
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                      <path d="m2 5.2 2 2L8 3" stroke="#050608" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
