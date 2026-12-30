"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Charge" },
  { href: "/history", label: "History" },
  { href: "/cash-out", label: "Cash out" },
] as const;

export function AppNav() {
  const path = usePathname();
  return (
    <nav className="flex items-center gap-1" aria-label="App">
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
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
