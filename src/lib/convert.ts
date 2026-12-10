/**
 * Pure conversion helpers. Everything that touches money is done in integer
 * base units (USDC has 6 decimals, SOL has 9) so we never send a wallet an
 * amount like 4.700000000000001.
 */

export const USDC_DECIMALS = 6;
export const SOL_DECIMALS = 9;

/** Parse what a user typed ("1,250.50", "  80 ") into a positive number, or null. */
export function parseAmountInput(raw: string): number | null {
  const cleaned = raw.replace(/[\s,]/g, "");
  if (!/^\d*\.?\d*$/.test(cleaned) || cleaned === "" || cleaned === ".") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Round a token amount to its on-chain precision (half-up), returned as a plain number. */
export function roundToDecimals(value: number, decimals: number): number {
  if (!Number.isFinite(value) || value < 0) throw new Error("Amount must be a positive number");
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Convert a local-currency amount into a token amount.
 * @param localAmount amount in the local currency (e.g. 150 ZMW)
 * @param pricePerToken price of 1 token in that currency (e.g. 1 USDC = 21.30 ZMW)
 */
export function localToToken(localAmount: number, pricePerToken: number, decimals: number): number {
  if (!(pricePerToken > 0)) throw new Error("Price must be greater than zero");
  if (!(localAmount > 0)) throw new Error("Amount must be greater than zero");
  return roundToDecimals(localAmount / pricePerToken, decimals);
}

export const localToUsdc = (local: number, usdcPrice: number) => localToToken(local, usdcPrice, USDC_DECIMALS);
export const localToSol = (local: number, solPrice: number) => localToToken(local, solPrice, SOL_DECIMALS);

/** Token amount (human units) -> integer base units as bigint, e.g. 4.7 USDC -> 4700000n. */
export function toBaseUnits(amount: number, decimals: number): bigint {
  const [whole, frac = ""] = roundToDecimals(amount, decimals).toFixed(decimals).split(".");
  return BigInt(whole + frac.padEnd(decimals, "0"));
}

/**
 * Derive the price of a coin in a currency CoinGecko's /simple/price does not
 * officially support, using CoinGecko's own /exchange_rates table.
 *
 * /exchange_rates gives "how many units of X buy 1 BTC" for ~100 currencies.
 * So 1 USD = rates[X] / rates[usd] units of X, and
 * price_in_X = price_in_USD * rates[X] / rates[usd].
 */
export function crossRate(priceUsd: number, btcRateTarget: number, btcRateUsd: number): number {
  if (!(priceUsd > 0) || !(btcRateTarget > 0) || !(btcRateUsd > 0)) {
    throw new Error("Cannot derive a cross rate from missing values");
  }
  return priceUsd * (btcRateTarget / btcRateUsd);
}

/** Human-friendly token amount: 2 dp for normal values, more for tiny ones. */
export function formatToken(value: number, maxDecimals = 6): string {
  const digits = value >= 1 ? 2 : value >= 0.01 ? 4 : maxDecimals;
  return value.toLocaleString("en-US", { minimumFractionDigits: Math.min(2, digits), maximumFractionDigits: digits });
}
