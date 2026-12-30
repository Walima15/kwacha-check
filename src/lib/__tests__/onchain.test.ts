import { describe, expect, it } from "vitest";
import { parseIncomingUsdc, type ParsedTransaction } from "../onchain";

const MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";
const MERCHANT = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const PAYER = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const SIG = "8E4cTj2Yi4wdGS9b9SCkFMR51xtHEYYhdLxCzJ7ig4e5KWEtjRaeBv4VXHp2siSbx5Y18b4rbnjieLg8kpV58TZ";

function tx(partial: Partial<ParsedTransaction> = {}): ParsedTransaction {
  return {
    blockTime: 1765395792,
    meta: {
      err: null,
      preTokenBalances: [
        { mint: MINT, owner: PAYER, uiTokenAmount: { amount: "10000000", decimals: 6 } },
        { mint: MINT, owner: MERCHANT, uiTokenAmount: { amount: "0", decimals: 6 } },
      ],
      postTokenBalances: [
        { mint: MINT, owner: PAYER, uiTokenAmount: { amount: "5303517", decimals: 6 } },
        { mint: MINT, owner: MERCHANT, uiTokenAmount: { amount: "4696483", decimals: 6 } },
      ],
    },
    ...partial,
  };
}

describe("parseIncomingUsdc", () => {
  it("reads the USDC credit, payer and confirmation time", () => {
    const row = parseIncomingUsdc(tx(), { signature: SIG, mint: MINT, recipient: MERCHANT });
    expect(row).not.toBeNull();
    expect(row?.usdcAmount).toBe(4.696483);
    expect(row?.payer).toBe(PAYER);
    expect(row?.recipient).toBe(MERCHANT);
    expect(row?.status).toBe("confirmed");
    expect(row?.confirmedAt).toBe(new Date(1765395792 * 1000).toISOString());
  });

  it("returns null when the merchant did not receive USDC", () => {
    const outgoing = tx({
      meta: {
        err: null,
        preTokenBalances: [{ mint: MINT, owner: MERCHANT, uiTokenAmount: { amount: "5000000", decimals: 6 } }],
        postTokenBalances: [{ mint: MINT, owner: MERCHANT, uiTokenAmount: { amount: "1000000", decimals: 6 } }],
      },
    });
    expect(parseIncomingUsdc(outgoing, { signature: SIG, mint: MINT, recipient: MERCHANT })).toBeNull();
  });

  it("marks a failed transaction", () => {
    const failed = tx();
    failed.meta = { ...failed.meta, err: { InstructionError: [0, "Custom"] } };
    expect(parseIncomingUsdc(failed, { signature: SIG, mint: MINT, recipient: MERCHANT })?.status).toBe("failed");
  });
});
