export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#0c1511" />
      <path d="M20 16v32M20 33l14-17M24.5 28 38 48" stroke="#f4f2ea" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M38 34l5 5 9-11" stroke="#df7420" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function CoinGeckoCredit({ className = "" }: { className?: string }) {
  return (
    <a
      href="https://www.coingecko.com/en/api"
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-ink ${className}`}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="11" fill="#8dc63f" />
        <circle cx="12" cy="12" r="7.5" fill="#fff" />
        <circle cx="13.5" cy="10" r="2.2" fill="#0c1511" />
      </svg>
      Data by CoinGecko API
    </a>
  );
}
