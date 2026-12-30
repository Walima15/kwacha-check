import { DEFAULT_CURRENCY, isCurrencyCode, type CurrencyCode } from "./currencies";
import { isNetwork, isValidAddress, type Network } from "./solana";
import type { HistoryEntry, PaymentStatus, Receipt } from "./types";

export const HISTORY_KEY = "kwacha-check:history";
export const HISTORY_LIMIT = 100;

export type HistoryStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

function isStatus(v: unknown): v is PaymentStatus {
  return v === "confirmed" || v === "failed" || v === "pending";
}

function asFinite(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Accept a stored or fetched object only when the required payment fields are present. */
export function parseHistoryEntry(raw: unknown): HistoryEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.signature !== "string" || o.signature.length < 32) return null;
  if (!isNetwork(o.network)) return null;
  if (typeof o.recipient !== "string" || !isValidAddress(o.recipient)) return null;
  const usdcAmount = asFinite(o.usdcAmount);
  if (usdcAmount === null || usdcAmount < 0) return null;
  if (typeof o.confirmedAt !== "string" || Number.isNaN(Date.parse(o.confirmedAt))) return null;
  if (!isStatus(o.status)) return null;

  const currency = isCurrencyCode(o.currency) ? o.currency : null;
  const payer = typeof o.payer === "string" && isValidAddress(o.payer) ? o.payer : null;
  const source = o.source === "chain" || o.source === "merged" || o.source === "local" ? o.source : "local";

  return {
    signature: o.signature,
    network: o.network,
    recipient: o.recipient,
    payer,
    localAmount: asFinite(o.localAmount),
    currency,
    usdcAmount,
    rate: asFinite(o.rate),
    status: o.status,
    confirmedAt: o.confirmedAt,
    message: typeof o.message === "string" ? o.message.slice(0, 80) : "",
    reference: typeof o.reference === "string" && isValidAddress(o.reference) ? o.reference : null,
    lockedAt: typeof o.lockedAt === "string" ? o.lockedAt : null,
    rateSource: o.rateSource === "direct" || o.rateSource === "derived" ? o.rateSource : null,
    zmwEstimated: o.zmwEstimated === true,
    source,
  };
}

export function receiptToHistory(receipt: Receipt): HistoryEntry {
  return {
    signature: receipt.signature,
    network: receipt.network,
    recipient: receipt.recipient,
    payer: receipt.payer && isValidAddress(receipt.payer) ? receipt.payer : null,
    localAmount: receipt.localAmount,
    currency: receipt.currency,
    usdcAmount: receipt.usdcAmount,
    rate: receipt.rate,
    status: "confirmed",
    confirmedAt: receipt.confirmedAt,
    message: receipt.message,
    reference: receipt.reference,
    lockedAt: receipt.lockedAt,
    rateSource: receipt.rateSource,
    zmwEstimated: false,
    source: "local",
  };
}

export function loadHistory(store: HistoryStore, recipient?: string, network?: Network): HistoryEntry[] {
  try {
    const raw = store.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const rows = parsed.map(parseHistoryEntry).filter((e): e is HistoryEntry => e !== null);
    return rows
      .filter((e) => (!recipient || e.recipient === recipient) && (!network || e.network === network))
      .sort((a, b) => Date.parse(b.confirmedAt) - Date.parse(a.confirmedAt));
  } catch {
    return [];
  }
}

export function saveHistory(store: HistoryStore, entries: HistoryEntry[]): void {
  const trimmed = entries
    .slice()
    .sort((a, b) => Date.parse(b.confirmedAt) - Date.parse(a.confirmedAt))
    .slice(0, HISTORY_LIMIT);
  store.setItem(HISTORY_KEY, JSON.stringify(trimmed));
}

export function upsertHistory(store: HistoryStore, entry: HistoryEntry): HistoryEntry[] {
  const current = loadHistory(store);
  const next = [entry, ...current.filter((e) => !(e.signature === entry.signature && e.network === entry.network))];
  saveHistory(store, next);
  return loadHistory(store);
}

/**
 * Prefer the locked checkout amounts from this device; fill gaps from chain.
 * Chain rows that this device never saw stay marked as chain-only.
 */
export function mergeHistory(local: HistoryEntry[], chain: HistoryEntry[]): HistoryEntry[] {
  const byKey = new Map<string, HistoryEntry>();
  const key = (e: HistoryEntry) => `${e.network}:${e.signature}`;

  for (const row of chain) byKey.set(key(row), { ...row, source: "chain" });

  for (const loc of local) {
    const existing = byKey.get(key(loc));
    if (!existing) {
      byKey.set(key(loc), { ...loc, source: loc.source === "chain" ? "local" : loc.source });
      continue;
    }
    byKey.set(key(loc), {
      ...existing,
      payer: loc.payer || existing.payer,
      localAmount: loc.localAmount ?? existing.localAmount,
      currency: loc.currency ?? existing.currency,
      usdcAmount: loc.usdcAmount || existing.usdcAmount,
      rate: loc.rate ?? existing.rate,
      message: loc.message || existing.message,
      reference: loc.reference || existing.reference,
      lockedAt: loc.lockedAt || existing.lockedAt,
      rateSource: loc.rateSource || existing.rateSource,
      zmwEstimated: loc.localAmount != null ? false : existing.zmwEstimated,
      status: existing.status === "confirmed" || loc.status === "confirmed" ? "confirmed" : existing.status,
      confirmedAt: loc.confirmedAt || existing.confirmedAt,
      source: "merged",
    });
  }

  return Array.from(byKey.values()).sort((a, b) => Date.parse(b.confirmedAt) - Date.parse(a.confirmedAt));
}

/** Fill a missing local amount from a live USDC price. Marks the figure as estimated. */
export function estimateLocalAmount(
  entry: HistoryEntry,
  usdcPrice: number | undefined,
  currency: CurrencyCode = DEFAULT_CURRENCY,
): HistoryEntry {
  if (entry.localAmount != null && entry.currency) return entry;
  if (!(usdcPrice && usdcPrice > 0) || !(entry.usdcAmount > 0)) return entry;
  return {
    ...entry,
    localAmount: Math.round(entry.usdcAmount * usdcPrice * 100) / 100,
    currency,
    zmwEstimated: true,
  };
}
