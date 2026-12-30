"use client";

import { motion } from "motion/react";
import { NETWORKS, type Network } from "@/lib/solana";
import { useI18n } from "./LocaleProvider";

export function NetworkSwitch({
  network,
  onChange,
  disabled,
}: {
  network: Network;
  onChange: (n: Network) => void;
  disabled: boolean;
}) {
  const { t } = useI18n();
  return (
    <div
      className={`relative flex h-11 items-center rounded-full border border-hairline bg-surface/80 p-1 backdrop-blur ${disabled ? "opacity-50" : ""}`}
      role="radiogroup"
      aria-label="Solana network"
    >
      {(["devnet", "mainnet"] as Network[]).map((n) => {
        const active = network === n;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(n)}
            className={`relative z-[1] flex h-full items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
              active ? "text-fg" : "text-fg-3 hover:text-fg-2"
            }`}
          >
            {active && (
              <motion.span
                layoutId="net-pill"
                className="absolute inset-0 -z-[1] rounded-full border border-hairline-2 bg-surface-3"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span
              className={`h-1.5 w-1.5 rounded-full ${n === "devnet" ? "bg-molten" : "bg-glacier"} ${active ? "" : "opacity-40"}`}
            />
            {NETWORKS[n].label}
            {n === "devnet" && (
              <span className="rounded-[5px] bg-molten/15 px-1 py-px font-mono text-[9.5px] font-semibold uppercase tracking-wider text-molten">
                {t("network.test")}
              </span>
            )}
            {n === "mainnet" && (
              <span className="rounded-[5px] bg-glacier/15 px-1 py-px font-mono text-[9.5px] font-semibold uppercase tracking-wider text-glacier">
                {t("network.real")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
