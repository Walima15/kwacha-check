import { beforeEach, describe, expect, it } from "vitest";
import { _resetCoinGeckoCaches, fetchQuote, getCoinGeckoConfig, type Fetcher } from "../server/coingecko";

describe("getCoinGeckoConfig", () => {
  it("uses the keyless public API with no key", () => {
    const c = getCoinGeckoConfig({});
    expect(c.mode).toBe("public");
    expect(c.headers).toEqual({});
  });
  it("defaults a key to the Pro/Analyst endpoint and header", () => {
    const c = getCoinGeckoConfig({ COINGECKO_API_KEY: "test-key" });
    expect(c.baseUrl).toBe("https://pro-api.coingecko.com/api/v3");
    expect(c.headers).toEqual({ "x-cg-pro-api-key": "test-key" });
  });
  it("switches to the Demo endpoint and header", () => {
    const c = getCoinGeckoConfig({ COINGECKO_API_KEY: "test-key", COINGECKO_API_PLAN: "demo" });
    expect(c.baseUrl).toBe("https://api.coingecko.com/api/v3");
    expect(c.headers).toEqual({ "x-cg-demo-api-key": "test-key" });
  });
});

describe("fetchQuote", () => {
  beforeEach(() => _resetCoinGeckoCaches());

  it("uses /simple/price for listed currencies and derives unlisted ones from /exchange_rates", async () => {
    const calls: string[] = [];
    const fetcher: Fetcher = async (url) => {
      calls.push(url);
      if (url.includes("supported_vs_currencies")) return ["usd", "ngn", "zar"];
      if (url.includes("/simple/price"))
        return {
          "usd-coin": { usd: 1, ngn: 1367, zar: 17.5, last_updated_at: 1796922337 },
          solana: { usd: 60, ngn: 82000, zar: 1050, usd_24h_change: -1.25 },
        };
      if (url.includes("/exchange_rates"))
        return { rates: { usd: { value: 50000 }, zmw: { value: 1065000 }, kes: { value: 6500000 }, ghs: { value: 600000 } } };
      throw new Error("unexpected " + url);
    };
    const q = await fetchQuote(getCoinGeckoConfig({}), fetcher);
    expect(q.sources).toMatchObject({ USD: "direct", NGN: "direct", ZAR: "direct", ZMW: "derived", KES: "derived", GHS: "derived" });
    expect(q.usdc.ZMW).toBeCloseTo(21.3, 6);
    expect(q.sol.ZMW).toBeCloseTo(1278, 6);
    expect(q.usdc.KES).toBeCloseTo(130, 6);
    expect(q.usdc.NGN).toBe(1367);
    expect(q.solChange24h).toBe(-1.25);
    expect(calls.find((u) => u.includes("/simple/price"))).toContain("vs_currencies=usd,ngn,zar");
  });
});

import { parseSparkline } from "../server/coingecko";

describe("parseSparkline", () => {
  it("keeps finite prices and computes the 7d change", () => {
    const s = parseSparkline([{ sparkline_in_7d: { price: [100, null, 105, "x", 110] }, last_updated: "2026-12-10T17:25:58.000Z" }]);
    expect(s.prices).toEqual([100, 105, 110]);
    expect(s.change7d).toBeCloseTo(10, 6);
    expect(s.sourceUpdatedAt).toBe("2026-12-10T17:25:58.000Z");
  });
  it("throws when there is no usable series", () => {
    expect(() => parseSparkline([])).toThrow();
    expect(() => parseSparkline([{ sparkline_in_7d: { price: [1] } }])).toThrow();
  });
});
