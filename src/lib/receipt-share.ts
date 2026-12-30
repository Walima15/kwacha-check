import { isCurrencyCode, type CurrencyCode } from "./currencies";
import { isNetwork, isValidAddress, type Network } from "./solana";
import type { HistoryEntry, Receipt } from "./types";

export interface SharedReceipt {
  signature: string;
  network: Network;
  recipient: string | null;
  payer: string | null;
  localAmount: number | null;
  currency: CurrencyCode | null;
  usdcAmount: number | null;
  rate: number | null;
  lockedAt: string | null;
  confirmedAt: string | null;
  message: string;
  reference: string | null;
}

function num(v: string | null): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function addr(v: string | null): string | null {
  return v && isValidAddress(v) ? v : null;
}

/** Compact query string so a receipt can be opened on another phone without a database. */
export function encodeReceiptQuery(input: SharedReceipt): string {
  const q = new URLSearchParams();
  q.set("sig", input.signature);
  q.set("n", input.network);
  if (input.recipient) q.set("to", input.recipient);
  if (input.payer) q.set("from", input.payer);
  if (input.localAmount != null) q.set("a", String(input.localAmount));
  if (input.currency) q.set("c", input.currency);
  if (input.usdcAmount != null) q.set("u", String(input.usdcAmount));
  if (input.rate != null) q.set("r", String(input.rate));
  if (input.lockedAt) q.set("locked", input.lockedAt);
  if (input.confirmedAt) q.set("paid", input.confirmedAt);
  if (input.message) q.set("m", input.message.slice(0, 80));
  if (input.reference) q.set("ref", input.reference);
  return q.toString();
}

export function decodeReceiptQuery(params: URLSearchParams | { get(name: string): string | null }): SharedReceipt | null {
  const signature = params.get("sig")?.trim() ?? "";
  const network = params.get("n");
  if (signature.length < 32 || !isNetwork(network)) return null;
  const currencyRaw = params.get("c");
  return {
    signature,
    network,
    recipient: addr(params.get("to")),
    payer: addr(params.get("from")),
    localAmount: num(params.get("a")),
    currency: isCurrencyCode(currencyRaw) ? currencyRaw : null,
    usdcAmount: num(params.get("u")),
    rate: num(params.get("r")),
    lockedAt: params.get("locked"),
    confirmedAt: params.get("paid"),
    message: (params.get("m") ?? "").slice(0, 80),
    reference: addr(params.get("ref")),
  };
}

export function receiptPath(input: SharedReceipt): string {
  return `/receipt?${encodeReceiptQuery(input)}`;
}

export function receiptFromPayment(receipt: Receipt): SharedReceipt {
  return {
    signature: receipt.signature,
    network: receipt.network,
    recipient: receipt.recipient,
    payer: receipt.payer ?? null,
    localAmount: receipt.localAmount,
    currency: receipt.currency,
    usdcAmount: receipt.usdcAmount,
    rate: receipt.rate,
    lockedAt: receipt.lockedAt,
    confirmedAt: receipt.confirmedAt,
    message: receipt.message,
    reference: receipt.reference,
  };
}

export function receiptFromHistory(entry: HistoryEntry): SharedReceipt {
  return {
    signature: entry.signature,
    network: entry.network,
    recipient: entry.recipient,
    payer: entry.payer,
    localAmount: entry.localAmount,
    currency: entry.currency,
    usdcAmount: entry.usdcAmount,
    rate: entry.rate,
    lockedAt: entry.lockedAt,
    confirmedAt: entry.confirmedAt,
    message: entry.message,
    reference: entry.reference,
  };
}

export function whatsappShareUrl(receiptUrl: string, summary: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${summary}\n${receiptUrl}`)}`;
}

export function absoluteReceiptUrl(origin: string, input: SharedReceipt): string {
  return `${origin.replace(/\/$/, "")}${receiptPath(input)}`;
}
