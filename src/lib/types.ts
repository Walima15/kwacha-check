import type { CurrencyCode } from "./currencies";
import type { Network } from "./solana";

export interface QuoteResponse {
  ok: boolean;
  error?: string;
  stale?: boolean;
  usdc: Record<CurrencyCode, number>;
  sol: Record<CurrencyCode, number>;
  solChange24h: number | null;
  sources: Record<CurrencyCode, "direct" | "derived">;
  mode: "pro" | "demo" | "public";
  sourceUpdatedAt: string | null;
  fetchedAt: string;
}

export interface PaymentRequest {
  url: string;
  reference: string;
  recipient: string;
  network: Network;
  mint: string;
  localAmount: number;
  currency: CurrencyCode;
  usdcAmount: number;
  rate: number;
  rateSource: "direct" | "derived";
  rateStale: boolean;
  lockedAt: string;
  label: string;
  message: string;
}

export interface Receipt extends PaymentRequest {
  signature: string;
  confirmedAt: string;
  /** Payer wallet, when the confirming transaction revealed it. */
  payer?: string | null;
}

export type PaymentStatus = "confirmed" | "failed" | "pending";

/** One row in the seller's payment history (local cache and/or on-chain lookup). */
export interface HistoryEntry {
  signature: string;
  network: Network;
  recipient: string;
  payer: string | null;
  localAmount: number | null;
  currency: CurrencyCode | null;
  usdcAmount: number;
  rate: number | null;
  status: PaymentStatus;
  confirmedAt: string;
  message: string;
  reference: string | null;
  lockedAt: string | null;
  rateSource: "direct" | "derived" | null;
  /** True when ZMW was estimated from today's CoinGecko rate, not the locked checkout rate. */
  zmwEstimated: boolean;
  source: "local" | "chain" | "merged";
}
