// Registers Kwacha Check operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module".
import {
  fetchJson,
  guardCheckoutDraft,
} from "./commerce-rules.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.quoteAction());
    actions.register(SiteActions.verifyReceiptAction());
    actions.register(SiteActions.cashOutAction());
    actions.register(SiteActions.demoSellersAction());
    actions.register(SiteActions.prepareCheckoutAction());
  }

  static readStateAction() {
    return {
      name: "get_commerce_state",
      description:
        "Read Kwacha Check agent limits, default Devnet, cash-out source, demo-seller notice, and what the site cannot do. Changes nothing. Call it before quoting limits or describing the network.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.readState,
    };
  }

  static async readState() {
    const { data } = await fetchJson("/api/agents/catalog");
    return data;
  }

  static quoteAction() {
    return {
      name: "get_quote",
      description:
        "Read the live CoinGecko quote from Kwacha Check: USDC and SOL prices in ZMW, NGN, KES, GHS, ZAR and USD. Optional amount and currency convert that local amount. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          amount: { type: "number", minimum: 0, description: "Optional local amount to convert." },
          currency: {
            type: "string",
            enum: ["ZMW", "NGN", "KES", "GHS", "ZAR", "USD"],
            description: "Currency of amount. Default ZMW.",
          },
        },
      },
      execute: SiteActions.getQuote,
    };
  }

  static async getQuote(args) {
    const { data } = await fetchJson("/api/quote");
    if (!data.ok) return { ok: false, reason: data.error || "Could not load the quote." };
    const currency = args.currency || "ZMW";
    const rate = data.usdc?.[currency];
    const result = {
      ok: true,
      stale: data.stale,
      cached: data.cached,
      updatedAt: data.updatedAt,
      usdc: data.usdc,
      sol: data.sol,
      sources: data.sources,
      currency,
      rate,
    };
    if (typeof args.amount === "number" && args.amount > 0 && rate > 0) {
      result.amount = args.amount;
      result.usdcAmount = Math.round((args.amount / rate) * 1e6) / 1e6;
      if (data.sol?.[currency] > 0) {
        result.solAmount = Math.round((args.amount / data.sol[currency]) * 1e9) / 1e9;
      }
    }
    return result;
  }

  static verifyReceiptAction() {
    return {
      name: "verify_receipt",
      description:
        "Check a Solana signature on-chain through Kwacha Check and summarise the USDC transfer. Default network is devnet. Changes nothing. Does not invent a payment.",
      effect: "read",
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
      execute: SiteActions.verifyReceipt,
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
      description:
        "Read the published Kwacha Check cash-out guide: Bank of Zambia notes, wallet, exchange P2P, mobile money, and warnings. Changes nothing. Does not cash out funds.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          question: { type: "string", maxLength: 300, description: "Optional question to focus the guide." },
        },
      },
      execute: SiteActions.cashOut,
    };
  }

  static async cashOut() {
    const { data } = await fetchJson("/api/agents/catalog");
    return { ok: true, guide: data.cashOut, cannot: data.cannot };
  }

  static demoSellersAction() {
    return {
      name: "list_demo_sellers",
      description:
        "Read the synthetic demo seller directory. Every listing is DEMO / SYNTHETIC DATA, not a real seller or transaction. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          query: { type: "string", maxLength: 80, description: "Optional name, goods, city or wallet fragment." },
        },
      },
      execute: SiteActions.demoSellers,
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

  static prepareCheckoutAction() {
    return {
      name: "prepare_checkout",
      description:
        "Prepare a Solana Pay USDC request for a seller wallet and local amount. The browser asks the visitor to confirm first. Never signs or sends funds. Default network is devnet. Refuses amounts above the agent limits and demo wallets unless allowDemoWallet is true.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["amount", "currency", "recipient"],
        properties: {
          amount: { type: "number", minimum: 0, description: "Local amount to charge." },
          currency: { type: "string", enum: ["ZMW", "NGN", "KES", "GHS", "ZAR", "USD"], description: "Local currency." },
          recipient: { type: "string", minLength: 32, maxLength: 64, description: "Seller Solana wallet." },
          network: { type: "string", enum: ["devnet", "mainnet"], description: "Default devnet." },
          note: { type: "string", maxLength: 80, description: "Optional payment note." },
          allowDemoWallet: { type: "boolean", description: "True only when the visitor is practising with a synthetic demo listing." },
        },
      },
      execute: SiteActions.prepareCheckout,
    };
  }

  static checkPrepareCheckout(args) {
    return guardCheckoutDraft(args || {});
  }

  static async prepareCheckout(args) {
    const checked = guardCheckoutDraft(args || {});
    if (!checked.ok) return checked;
    const { value } = checked;
    const { data } = await fetchJson("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: value.amount,
        currency: value.currency,
        recipient: value.recipient,
        network: value.network,
        note: value.note,
      }),
    });
    if (!data.ok) return { ok: false, reason: data.error || "Could not create the payment request." };
    return {
      ok: true,
      signed: false,
      sent: false,
      humanPays: true,
      warning: "A human must open this Solana Pay request and approve it in their own wallet. Kwacha Check agents never sign or send funds.",
      ...data,
    };
  }
}

export const registerActions = SiteActions.registerActions;
export const checkPrepareCheckout = SiteActions.checkPrepareCheckout;
