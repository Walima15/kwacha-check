import { describe, expect, it } from "vitest";
import { generateKeyPairSigner } from "@solana/kit";
import { parseURL } from "@solana/pay";
import { buildTransferRequestUrl, explorerTxUrl, isValidAddress, NETWORKS, resolveDefaultNetwork } from "../solana";

const MERCHANT = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

describe("Solana Pay transfer request URL", () => {
  it("encodes recipient, USDC mint, amount, reference, label and message", async () => {
    const reference = (await generateKeyPairSigner()).address;
    const url = buildTransferRequestUrl({
      recipient: MERCHANT,
      amount: 7.042254,
      network: "devnet",
      reference,
      label: "Kwacha Check",
      message: "2 bags of mealie meal",
    });
    expect(url.startsWith(`solana:${MERCHANT}?`)).toBe(true);
    const q = new URLSearchParams(url.split("?")[1]);
    expect(q.get("amount")).toBe("7.042254");
    expect(q.get("spl-token")).toBe(NETWORKS.devnet.usdcMint);
    expect(q.get("reference")).toBe(reference);
    expect(q.get("label")).toBe("Kwacha Check");
    expect(q.get("message")).toBe("2 bags of mealie meal");

    // Round-trips through the official parser.
    const parsed = parseURL(url) as { recipient: string; amount?: number; splToken?: string };
    expect(parsed.recipient).toBe(MERCHANT);
    expect(parsed.amount).toBe(7.042254);
    expect(parsed.splToken).toBe(NETWORKS.devnet.usdcMint);
  });

  it("uses the mainnet USDC mint on mainnet", async () => {
    const reference = (await generateKeyPairSigner()).address;
    const url = buildTransferRequestUrl({ recipient: MERCHANT, amount: 1, network: "mainnet", reference, label: "K" });
    expect(url).toContain(`spl-token=${NETWORKS.mainnet.usdcMint}`);
  });
});

describe("helpers", () => {
  it("validates addresses", () => {
    expect(isValidAddress(MERCHANT)).toBe(true);
    expect(isValidAddress("not-an-address")).toBe(false);
  });
  it("builds explorer links with the right cluster", () => {
    expect(explorerTxUrl("abc", "devnet")).toBe("https://explorer.solana.com/tx/abc?cluster=devnet");
    expect(explorerTxUrl("abc", "mainnet")).toBe("https://explorer.solana.com/tx/abc");
  });
  it("defaults the cluster to Devnet", () => {
    expect(resolveDefaultNetwork(undefined)).toBe("devnet");
  });
});
