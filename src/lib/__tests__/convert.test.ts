import { describe, expect, it } from "vitest";
import { crossRate, localToSol, localToUsdc, parseAmountInput, roundToDecimals, toBaseUnits } from "../convert";

describe("parseAmountInput", () => {
  it("accepts plain and comma-grouped numbers", () => {
    expect(parseAmountInput("150")).toBe(150);
    expect(parseAmountInput("1,250.50")).toBe(1250.5);
    expect(parseAmountInput(" 80 ")).toBe(80);
  });
  it("rejects empty, zero and junk", () => {
    expect(parseAmountInput("")).toBeNull();
    expect(parseAmountInput("0")).toBeNull();
    expect(parseAmountInput(".")).toBeNull();
    expect(parseAmountInput("12a")).toBeNull();
    expect(parseAmountInput("1.2.3")).toBeNull();
  });
});

describe("rate conversion", () => {
  it("converts kwacha to USDC at 6-decimal precision", () => {
    // 1 USDC = K21.30  ->  K150 = 7.042254 USDC
    expect(localToUsdc(150, 21.3)).toBe(7.042254);
  });
  it("converts to SOL at 9-decimal precision", () => {
    expect(localToSol(1263.37, 1263.37)).toBe(1);
    expect(localToSol(100, 1263.37)).toBe(0.079153375);
  });
  it("rounds half-up without float noise", () => {
    expect(roundToDecimals(1.0000005, 6)).toBe(1.000001);
    expect(roundToDecimals(0.1 + 0.2, 6)).toBe(0.3);
  });
  it("refuses a zero price", () => {
    expect(() => localToUsdc(10, 0)).toThrow();
  });
  it("produces exact base units", () => {
    expect(toBaseUnits(7.042254, 6)).toBe(BigInt(7042254));
    expect(toBaseUnits(0.3, 6)).toBe(BigInt(300000));
    expect(toBaseUnits(12, 6)).toBe(BigInt(12000000));
  });
});

describe("crossRate (CoinGecko /exchange_rates derivation)", () => {
  it("derives a ZMW price from BTC-relative rates", () => {
    // rates are "units per 1 BTC": usd 47,600.533, zmw 1,013,841.859
    const usdcZmw = crossRate(0.99974, 1013841.859, 47600.533);
    expect(usdcZmw).toBeCloseTo(21.2938, 3);
  });
  it("is identity for USD", () => {
    expect(crossRate(59.32, 47600.533, 47600.533)).toBeCloseTo(59.32, 10);
  });
  it("throws on missing data", () => {
    expect(() => crossRate(1, 0, 1)).toThrow();
  });
});
