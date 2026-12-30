// Public reads other agent sites may use when they call kwacha_commerce.
// The bridge frame has no /agents page, so these actions call the site APIs.
import { fetchJson } from "../commerce-rules.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.quoteAction());
    actions.register(BridgeActions.verifyReceiptAction());
    actions.register(BridgeActions.cashOutAction());
    actions.register(BridgeActions.demoSellersAction());
  }

  static readStateAction() {
    return {
      name: "get_commerce_state",
      description:
        "Read Kwacha Check agent limits, default Devnet, cash-out source, demo-seller notice, and what the site cannot do. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.readState,
    };
  }

  static async readState() {
    const { data } = await fetchJson("/api/agents/catalog");
    return data;
  }

  static quoteAction() {
    return {
      name: "get_quote",
      description: "Read the live CoinGecko quote from Kwacha Check. Optional amount and currency convert that local amount. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          amount: { type: "number", minimum: 0, description: "Optional local amount to convert." },
          currency: { type: "string", enum: ["ZMW", "NGN", "KES", "GHS", "ZAR", "USD"], description: "Currency of amount. Default ZMW." },
        },
      },
      execute: BridgeActions.getQuote,
    };
  }

  static async getQuote(args) {
    const { data } = await fetchJson("/api/quote");
    if (!data.ok) return { ok: false, reason: data.error || "Could not load the quote." };
    const currency = args.currency || "ZMW";
    const rate = data.usdc?.[currency];
    const result = { ok: true, stale: data.stale, cached: data.cached, usdc: data.usdc, sol: data.sol, sources: data.sources, currency, rate };
    if (typeof args.amount === "number" && args.amount > 0 && rate > 0) {
      result.amount = args.amount;
      result.usdcAmount = Math.round((args.amount / rate) * 1e6) / 1e6;
    }
    return result;
  }

  static verifyReceiptAction() {
    return {
      name: "verify_receipt",
      description: "Check a Solana signature on-chain through Kwacha Check. Default network is devnet. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["signature"],
        properties: {
          signature: { type: "string", minLength: 32, maxLength: 128, description: "Solana transaction signature." },
          network: { type: "string", enum: ["devnet", "mainnet"], description: "Cluster. Default devnet." },
          recipient: { type: "string", maxLength: 64, description: "Optional seller wallet to match." },
        },
      },
      execute: BridgeActions.verifyReceipt,
    };
  }

  static async verifyReceipt(args) {
    const network = args.network || "devnet";
    const params = new URLSearchParams({ signature: args.signature, network });
    if (args.recipient) params.set("recipient", args.recipient);
    const { data } = await fetchJson(`/api/receipts?${params}`);
    if (!data.ok) return { ok: false, reason: data.error || "Could not read Solana." };
    return data;
  }

  static cashOutAction() {
    return {
      name: "get_cashout_guide",
      description: "Read the published Kwacha Check cash-out guide. Changes nothing. Does not cash out funds.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: { question: { type: "string", maxLength: 300, description: "Optional question." } },
      },
      execute: BridgeActions.cashOut,
    };
  }

  static async cashOut() {
    const { data } = await fetchJson("/api/agents/catalog");
    return { ok: true, guide: data.cashOut, cannot: data.cannot };
  }

  static demoSellersAction() {
    return {
      name: "list_demo_sellers",
      description: "Read the synthetic demo seller directory. DEMO / SYNTHETIC DATA. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: { query: { type: "string", maxLength: 80, description: "Optional filter." } },
      },
      execute: BridgeActions.demoSellers,
    };
  }

  static async demoSellers(args) {
    const { data } = await fetchJson("/api/agents/catalog");
    const sellers = data.demoSellers?.sellers || [];
    const q = (args.query || "").trim().toLowerCase();
    const filtered = q
      ? sellers.filter((s) => [s.id, s.name, s.city, s.stall, s.goods, s.wallet].some((v) => String(v).toLowerCase().includes(q)))
      : sellers;
    return { ok: true, notice: data.demoSellers?.notice, sellers: filtered };
  }
}

export const registerActions = BridgeActions.registerActions;
