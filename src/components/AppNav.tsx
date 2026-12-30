"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "./LocaleProvider";

const LINKS = [
  { href: "/", key: "nav.charge" },
  { href: "/history", key: "nav.history" },
  { href: "/cash-out", key: "nav.cashOut" },
  { href: "/pilot", key: "nav.pilot" },
  { href: "/agents", key: "nav.agents" },
] as const;

export function AppNav() {
  const path = usePathname();
  const { t } = useI18n();
  return (
    <nav className="flex flex-wrap items-center gap-1" aria-label="App">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`inline-flex min-h-[44px] items-center rounded-full px-3 text-[12.5px] font-semibold transition ${
              active ? "bg-surface-3 text-fg" : "text-fg-3 hover:text-fg"
            }`}
          >
            {t(l.key)}
          </Link>
        );
      })}
    </nav>
  );
}
