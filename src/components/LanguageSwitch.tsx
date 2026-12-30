"use client";

import { LOCALES } from "@/lib/i18n";
import { useI18n } from "./LocaleProvider";

export function LanguageSwitch() {
  const { locale, setLocale, t, draft } = useI18n();
  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <div className="flex h-11 items-center rounded-full border border-hairline bg-surface/80 p-1" role="radiogroup" aria-label={t("lang.label")}>
        {LOCALES.map((item) => {
          const active = locale === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setLocale(item.id)}
              className={`h-full rounded-full px-2.5 text-[11.5px] font-semibold ${active ? "bg-surface-3 text-fg" : "text-fg-3 hover:text-fg"}`}
            >
              {item.id === "en" ? "EN" : item.id === "bem" ? "Bem" : "Nya"}
            </button>
          );
        })}
      </div>
      {draft && <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-4">{t("lang.beta")}</p>}
    </div>
  );
}
