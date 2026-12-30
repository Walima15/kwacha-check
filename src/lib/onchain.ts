import { USDC_DECIMALS } from "./convert";
import type { PaymentStatus } from "./types";

export interface TokenBalance {
  mint?: string;
  owner?: string;
  uiTokenAmount?: { amount?: string; decimals?: number; uiAmount?: number | null };
}

export interface ParsedTransaction {
  blockTime?: number | null;
  meta?: {
    err?: unknown;
    preTokenBalances?: TokenBalance[] | null;
    postTokenBalances?: TokenBalance[] | null;
  } | null;
  transaction?: {
    signatures?: string[];
    message?: { accountKeys?: Array<string | { pubkey?: string; signer?: boolean }> };
  };
}

export interface IncomingUsdc {
  signature: string;
  recipient: string;
  payer: string | null;
  usdcAmount: number;
  confirmedAt: string;
  status: PaymentStatus;
}

function amountOf(row: TokenBalance | undefined): bigint {
  const raw = row?.uiTokenAmount?.amount;
  if (!raw || !/^\d+$/.test(raw)) return BigInt(0);
  return BigInt(raw);
}

function keyOf(row: TokenBalance): string {
  return `${row.owner ?? ""}:${row.mint ?? ""}`;
}

function toUi(base: bigint, decimals: number): number {
  const d = 10 ** decimals;
  return Number(base) / d;
}

/**
 * Read an incoming USDC transfer to `recipient` from a jsonParsed transaction.
 * Returns null when the mint is wrong or the merchant's balance did not rise.
 */
export function parseIncomingUsdc(
  tx: ParsedTransaction,
  opts: { signature: string; mint: string; recipient: string },
): IncomingUsdc | null {
  const pre = tx.meta?.preTokenBalances ?? [];
  const post = tx.meta?.postTokenBalances ?? [];
  const preMap = new Map(pre.filter((r) => r.mint === opts.mint).map((r) => [keyOf(r), r]));
  const postMap = new Map(post.filter((r) => r.mint === opts.mint).map((r) => [keyOf(r), r]));

  const owners = new Set<string>();
  for (const row of [...pre, ...post]) {
    if (row.mint === opts.mint && row.owner) owners.add(row.owner);
  }

  let received = BigInt(0);
  let payer: string | null = null;
  let payerDrop = BigInt(0);
  const decimals =
    post.find((r) => r.mint === opts.mint)?.uiTokenAmount?.decimals ??
    pre.find((r) => r.mint === opts.mint)?.uiTokenAmount?.decimals ??
    USDC_DECIMALS;

  for (const owner of owners) {
    const k = `${owner}:${opts.mint}`;
    const before = amountOf(preMap.get(k));
    const after = amountOf(postMap.get(k));
    const delta = after - before;
    if (owner === opts.recipient && delta > BigInt(0)) received = delta;
    if (owner !== opts.recipient && delta < BigInt(0) && -delta > payerDrop) {
      payerDrop = -delta;
      payer = owner;
    }
  }

  if (received <= BigInt(0)) return null;

  const failed = tx.meta?.err != null;
  const when = typeof tx.blockTime === "number" ? new Date(tx.blockTime * 1000).toISOString() : new Date().toISOString();

  return {
    signature: opts.signature,
    recipient: opts.recipient,
    payer,
    usdcAmount: toUi(received, decimals),
    confirmedAt: when,
    status: failed ? "failed" : "confirmed",
  };
}

/** First signature on the transaction, when the RPC omitted it from the outer object. */
export function signatureOf(tx: ParsedTransaction, fallback: string): string {
  return tx.transaction?.signatures?.[0] || fallback;
}
