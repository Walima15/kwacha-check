import { describe, expect, it } from "vitest";
import {
  estimateLocalAmount,
  loadHistory,
  mergeHistory,
  parseHistoryEntry,
  receiptToHistory,
  upsertHistory,
  type HistoryStore,
} from "../history";
import type { HistoryEntry, Receipt } from "../types";

const MERCHANT = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const PAYER = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";
const SIG = "8E4cTj2Yi4wdGS9b9SCkFMR51xtHEYYhdLxCzJ7ig4e5KWEtjRaeBv4VXHp2siSbx5Y18b4rbnjieLg8kpV58TZ";

function memoryStore(init: Record<string, string> = {}): HistoryStore {
  const data = { ...init };
  return {
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

const receipt: Receipt = {
  url: "solana:x",
  reference: MERCHANT,
  recipient: MERCHANT,
  network: "devnet",
  mint: PAYER,
  localAmount: 100,
  currency: "ZMW",
  usdcAmount: 4.696483,
  rate: 21.3,
  rateSource: "derived",
  rateStale: false,
  lockedAt: "2026-12-10T19:43:00.000Z",
  label: "Kwacha Check",
  message: "2 bags of mealie meal",
  signature: SIG,
  confirmedAt: "2026-12-10T19:43:12.000Z",
  payer: PAYER,
};

describe("history store", () => {
  it("round-trips a confirmed receipt", () => {
    const store = memoryStore();
    upsertHistory(store, receiptToHistory(receipt));
    const rows = loadHistory(store, MERCHANT, "devnet");
    expect(rows).toHaveLength(1);
    expect(rows[0].localAmount).toBe(100);
    expect(rows[0].usdcAmount).toBe(4.696483);
    expect(rows[0].payer).toBe(PAYER);
    expect(rows[0].zmwEstimated).toBe(false);
  });

  it("ignores corrupt storage", () => {
    expect(loadHistory(memoryStore({ "kwacha-check:history": "not-json" }))).toEqual([]);
    expect(parseHistoryEntry({ signature: "short" })).toBeNull();
  });
});

describe("mergeHistory", () => {
  const local = receiptToHistory(receipt);
  const chain: HistoryEntry = {
    ...local,
    localAmount: null,
    currency: null,
    rate: null,
    message: "",
    reference: null,
    lockedAt: null,
    rateSource: null,
    zmwEstimated: false,
    source: "chain",
    payer: PAYER,
  };

  it("keeps the locked ZMW amount when the same signature is found on-chain", () => {
    const merged = mergeHistory([local], [chain]);
    expect(merged).toHaveLength(1);
    expect(merged[0].source).toBe("merged");
    expect(merged[0].localAmount).toBe(100);
    expect(merged[0].zmwEstimated).toBe(false);
    expect(merged[0].message).toBe("2 bags of mealie meal");
  });

  it("keeps chain-only payments the device never stored", () => {
    const other: HistoryEntry = { ...chain, signature: SIG.replace("8E4c", "9E4c") };
    const merged = mergeHistory([local], [other]);
    expect(merged).toHaveLength(2);
  });
});

describe("estimateLocalAmount", () => {
  it("fills ZMW from a live USDC price and marks it estimated", () => {
    const chain = { ...receiptToHistory(receipt), localAmount: null, currency: null, rate: null };
    const filled = estimateLocalAmount(chain, 21.3, "ZMW");
    expect(filled.localAmount).toBe(100.04);
    expect(filled.currency).toBe("ZMW");
    expect(filled.zmwEstimated).toBe(true);
  });
});
