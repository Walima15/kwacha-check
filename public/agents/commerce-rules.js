/** Browser copy of the agent-network guardrails. Keep in sync with src/lib/agent-commerce.ts. */

export const DEFAULT_AGENT_NETWORK = "devnet";

export const AGENT_AMOUNT_LIMITS = {
  ZMW: 20000,
  NGN: 500000,
  KES: 100000,
  GHS: 10000,
  ZAR: 20000,
  USD: 1000,
};

export const DEMO_SELLER_WALLETS = [
  "Hw6YXQyj8eNDmDYAJCNfF4Nz7xgAm9qZ43fauDyGPn3Q",
  "ERfoNeCNWPH28AJbM3Zt6nnzyv17hVkXzPqCxcPdFqcw",
  "EPvBf29ZzCvPv8QNAUnKoY7rdGwcSMeYAVSaMQgDPxmr",
];

const CURRENCIES = ["ZMW", "NGN", "KES", "GHS", "ZAR", "USD"];

export function isCurrencyCode(value) {
  return CURRENCIES.includes(value);
}

export function isNetwork(value) {
  return value === "devnet" || value === "mainnet";
}

/** Solana addresses are base58, 32–44 chars. The payment API checks them again. */
export function looksLikeAddress(value) {
  return typeof value === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value.trim());
}

export function isDemoSellerWallet(wallet) {
  return DEMO_SELLER_WALLETS.includes(String(wallet || "").trim());
}

export function guardCheckoutDraft(input) {
  const amount = typeof input.amount === "number" ? input.amount : Number(input.amount);
  if (!(amount > 0) || !Number.isFinite(amount)) {
    return { ok: false, reason: "Enter an amount greater than zero.", field: "amount" };
  }
  if (!isCurrencyCode(input.currency)) {
    return { ok: false, reason: "Unsupported currency.", field: "currency" };
  }
  const limit = AGENT_AMOUNT_LIMITS[input.currency];
  if (amount > limit) {
    return {
      ok: false,
      reason: `The agent network will not prepare a request above ${limit} ${input.currency}. Use the Charge page for a larger sale, or split the amount.`,
      field: "amount",
    };
  }
  const recipient = typeof input.recipient === "string" ? input.recipient.trim() : "";
  if (!looksLikeAddress(recipient)) {
    return { ok: false, reason: "That is not a valid Solana wallet address.", field: "recipient" };
  }
  if (isDemoSellerWallet(recipient) && !input.allowDemoWallet) {
    return {
      ok: false,
      reason:
        "That wallet belongs to the synthetic demo directory. It is not a real seller. Pass a real seller wallet, or confirm you are practising with a demo listing.",
      field: "recipient",
    };
  }
  const networkRaw = input.network == null || input.network === "" ? DEFAULT_AGENT_NETWORK : input.network;
  if (!isNetwork(networkRaw)) {
    return { ok: false, reason: "Unknown network. Use devnet or mainnet.", field: "network" };
  }
  const note = typeof input.note === "string" ? input.note.trim().slice(0, 80) : "";
  return {
    ok: true,
    value: { amount, currency: input.currency, recipient, network: networkRaw, note },
  };
}

export function siteOrigin() {
  return new URL("/", import.meta.url).origin;
}

export async function fetchJson(path, init) {
  const response = await fetch(new URL(path, siteOrigin()), init);
  const data = await response.json().catch(() => ({}));
  return { response, data };
}
