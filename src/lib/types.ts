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
}
