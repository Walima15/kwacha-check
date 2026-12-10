import { useId } from "react";

/** Kwacha Check mark: a K whose lower leg resolves into a check, in molten gradient. */
export function Logo({ size = 32, tone = "light" }: { size?: number; tone?: "light" | "ink" }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={`m${id}`} x1="10" y1="34" x2="36" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f2545b" />
          <stop offset="0.55" stopColor="#ff9a3d" />
          <stop offset="1" stopColor="#ffd27f" />
        </linearGradient>
        <linearGradient id={`s${id}`} x1="0" y1="6" x2="0" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={tone === "ink" ? "#16140f" : "#ffffff"} />
          <stop offset="1" stopColor={tone === "ink" ? "#3a362e" : "#bdb9b2"} />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="5.6" height="28" rx="2.8" fill={`url(#s${id})`} />
      <path d="M13.5 21.2 26.5 7.6" stroke={`url(#s${id})`} strokeWidth="5.6" strokeLinecap="round" />
      <path d="M16.6 24.4l6.4 7.2L35 15.4" stroke={`url(#m${id})`} strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Logo size={compact ? 28 : 32} />
      <span className="font-display text-[15px] font-semibold leading-none tracking-[-0.02em] text-fg">
        Kwacha<span className="font-normal text-fg-3"> Check</span>
      </span>
    </span>
  );
}

export function CoinGeckoMark({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#8dc63f" />
      <circle cx="12" cy="12" r="7.5" fill="#fff" />
      <circle cx="13.5" cy="10" r="2.2" fill="#0c1511" />
    </svg>
  );
}

export function CoinGeckoCredit({ className = "" }: { className?: string }) {
  return (
    <a
      href="https://www.coingecko.com/en/api"
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-[44px] items-center gap-1.5 text-[11.5px] font-medium text-fg-3 transition hover:text-fg ${className}`}
    >
      <CoinGeckoMark />
      Data by CoinGecko API
    </a>
  );
}
