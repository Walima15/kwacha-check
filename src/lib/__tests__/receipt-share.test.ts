import { describe, expect, it } from "vitest";
import { decodeReceiptQuery, encodeReceiptQuery, receiptPath, whatsappShareUrl } from "../receipt-share";

const SIG = "8E4cTj2Yi4wdGS9b9SCkFMR51xtHEYYhdLxCzJ7ig4e5KWEtjRaeBv4VXHp2siSbx5Y18b4rbnjieLg8kpV58TZ";
const MERCHANT = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

describe("receipt share query", () => {
  it("round-trips the fields a shared receipt needs", () => {
    const encoded = encodeReceiptQuery({
      signature: SIG,
      network: "devnet",
      recipient: MERCHANT,
      payer: MERCHANT,
      localAmount: 50,
      currency: "ZMW",
      usdcAmount: 2.348279,
      rate: 21.29,
      lockedAt: "2026-12-10T19:45:00.000Z",
      confirmedAt: "2026-12-10T19:45:08.000Z",
      message: "Chitenge, 1 piece",
      reference: MERCHANT,
    });
    const decoded = decodeReceiptQuery(new URLSearchParams(encoded));
    expect(decoded?.signature).toBe(SIG);
    expect(decoded?.network).toBe("devnet");
    expect(decoded?.localAmount).toBe(50);
    expect(decoded?.currency).toBe("ZMW");
    expect(decoded?.usdcAmount).toBe(2.348279);
    expect(decoded?.message).toBe("Chitenge, 1 piece");
    expect(receiptPath(decoded!)).toContain("/receipt?sig=");
  });

  it("rejects a missing signature or unknown network", () => {
    expect(decodeReceiptQuery(new URLSearchParams("n=devnet"))).toBeNull();
    expect(decodeReceiptQuery(new URLSearchParams(`sig=${SIG}&n=testnet`))).toBeNull();
  });

  it("builds a WhatsApp share URL", () => {
    const url = whatsappShareUrl("https://example.test/receipt?sig=1", "K50 paid");
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(url)).toContain("K50 paid");
  });
});
