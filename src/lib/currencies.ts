export const CURRENCIES = [
  { code: "ZMW", name: "Zambian kwacha", symbol: "K", flag: "🇿🇲", decimals: 2 },
  { code: "NGN", name: "Nigerian naira", symbol: "₦", flag: "🇳🇬", decimals: 0 },
  { code: "KES", name: "Kenyan shilling", symbol: "KSh ", flag: "🇰🇪", decimals: 0 },
  { code: "GHS", name: "Ghanaian cedi", symbol: "GH₵", flag: "🇬🇭", decimals: 2 },
  { code: "ZAR", name: "South African rand", symbol: "R", flag: "🇿🇦", decimals: 2 },
  { code: "USD", name: "US dollar", symbol: "$", flag: "🇺🇸", decimals: 2 },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export const CODES: CurrencyCode[] = CURRENCIES.map((c) => c.code);

export const DEFAULT_CURRENCY: CurrencyCode = "ZMW";

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === "string" && (CODES as string[]).includes(value);
}

export function currencyInfo(code: CurrencyCode) {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

/** Format a local-currency amount, e.g. formatMoney(150, "ZMW") -> "K150.00". */
export function formatMoney(value: number, code: CurrencyCode, digits?: number) {
  const info = currencyInfo(code);
  const d = digits ?? info.decimals;
  const n = value.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  return `${info.symbol}${n}`;
}
