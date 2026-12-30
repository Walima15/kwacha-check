import { describe, expect, it } from "vitest";
import { buildCheckoutUrl, iframeSnippet, linkSnippet, parseCheckoutPrefill } from "../checkout-kit";
import { resolveDefaultNetwork } from "../solana";

const MERCHANT = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

describe("checkout kit", () => {
  it("builds a shareable checkout URL with optional fields", () => {
    const url = buildCheckoutUrl({
      origin: "https://kwacha-check-zm.netlify.app",
      amount: 150,
      currency: "ZMW",
      recipient: MERCHANT,
      note: "2 bags of mealie meal",
      network: "devnet",
    });
    expect(url).toContain("amount=150");
    expect(url).toContain("currency=ZMW");
    expect(url).toContain(`recipient=${MERCHANT}`);
    expect(url).toContain("network=devnet");
  });

  it("ignores invalid prefill values so the default checkout is unchanged", () => {
    const empty = parseCheckoutPrefill(new URLSearchParams());
    expect(empty).toEqual({ amount: null, currency: null, recipient: null, note: null, network: null });
    const bad = parseCheckoutPrefill(new URLSearchParams("amount=-4&currency=EUR&recipient=nope&network=testnet"));
    expect(bad.amount).toBeNull();
    expect(bad.currency).toBeNull();
    expect(bad.recipient).toBeNull();
    expect(bad.network).toBeNull();
  });

  it("accepts a valid prefill", () => {
    const p = parseCheckoutPrefill(
      new URLSearchParams(`amount=250&currency=ZMW&recipient=${MERCHANT}&note=soap&network=devnet`),
    );
    expect(p.amount).toBe("250");
    expect(p.currency).toBe("ZMW");
    expect(p.recipient).toBe(MERCHANT);
    expect(p.note).toBe("soap");
    expect(p.network).toBe("devnet");
  });

  it("emits iframe and link snippets", () => {
    const url = "https://example.test/?amount=50";
    expect(iframeSnippet(url)).toContain("<iframe");
    expect(iframeSnippet(url)).toContain(url);
    expect(linkSnippet(url)).toContain("<a href=");
  });
});

describe("resolveDefaultNetwork", () => {
  it("stays on Devnet unless mainnet is explicitly configured", () => {
    expect(resolveDefaultNetwork(undefined)).toBe("devnet");
    expect(resolveDefaultNetwork("")).toBe("devnet");
    expect(resolveDefaultNetwork("devnet")).toBe("devnet");
    expect(resolveDefaultNetwork("MAINNET")).toBe("mainnet");
    expect(resolveDefaultNetwork("testnet")).toBe("devnet");
  });
});
