/**
 * Guardrails and public catalog for the Kwacha Check agent commerce network.
 * The /agents page, the published site actions, and tests share these rules.
 * Agents never sign or send funds. A human pays in their own wallet.
 */

import { en } from "./i18n/en";
import { isCurrencyCode, type CurrencyCode } from "./currencies";
import { isNetwork, isValidAddress, type Network } from "./solana";

export const AGENT_NETWORK_NAME = "kwacha_commerce";
export const AGENT_FRONT_MAN = "kwacha_desk";
export const AGENT_SITE_PATH = "/agents";
export const DEFAULT_AGENT_NETWORK: Network = "devnet";

/** Caps for a payment request the agent network may prepare. The POS page keeps its own limits. */
export const AGENT_AMOUNT_LIMITS: Record<CurrencyCode, number> = {
  ZMW: 20_000,
  NGN: 500_000,
  KES: 100_000,
  GHS: 10_000,
  ZAR: 20_000,
  USD: 1_000,
};

export const DEMO_SELLER_NOTICE =
  "DEMO / SYNTHETIC DATA. These listings are not real sellers, not real shops, and not real transactions. The wallets are unused addresses generated for this directory. Do not send real USDC to them.";

export interface DemoSeller {
  id: string;
  name: string;
  city: string;
  stall: string;
  wallet: string;
  goods: string;
  demo: true;
}

/**
 * Synthetic directory for agent discovery demos. Wallets are valid Solana
 * addresses with no known owner. They are not Kwacha Check users.
 */
export const DEMO_SELLERS: DemoSeller[] = [
  {
    id: "demo-soweto-mealie",
    name: "Demo stall: Soweto Market mealie meal",
    city: "Lusaka",
    stall: "Synthetic listing A",
    wallet: "Hw6YXQyj8eNDmDYAJCNfF4Nz7xgAm9qZ43fauDyGPn3Q",
    goods: "Mealie meal (demo)",
    demo: true,
  },
  {
    id: "demo-kamwala-chitenge",
    name: "Demo stall: Kamwala chitenge",
    city: "Lusaka",
    stall: "Synthetic listing B",
    wallet: "ERfoNeCNWPH28AJbM3Zt6nnzyv17hVkXzPqCxcPdFqcw",
    goods: "Chitenge cloth (demo)",
    demo: true,
  },
  {
    id: "demo-city-veg",
    name: "Demo stall: City Market vegetables",
    city: "Lusaka",
    stall: "Synthetic listing C",
    wallet: "EPvBf29ZzCvPv8QNAUnKoY7rdGwcSMeYAVSaMQgDPxmr",
    goods: "Vegetables (demo)",
    demo: true,
  },
];

export const CASH_OUT_GUIDE = {
  kicker: en["cash.kicker"],
  title: en["cash.title"],
  intro: en["cash.intro"],
  rulesTitle: en["cash.rulesTitle"],
  rules: [en["cash.rule1"], en["cash.rule2"], en["cash.rule3"], en["cash.rule4"]],
  steps: [
    { title: en["cash.s1t"], body: en["cash.s1b"] },
    { title: en["cash.s2t"], body: en["cash.s2b"] },
    { title: en["cash.s3t"], body: en["cash.s3b"] },
    { title: en["cash.s4t"], body: en["cash.s4b"] },
  ],
  beforeTitle: en["cash.beforeTitle"],
  before: [en["cash.b1"], en["cash.b2"], en["cash.b3"], en["cash.b4"], en["cash.b5"]],
  close: en["cash.close"],
  source: "/cash-out",
};

export interface CheckoutDraft {
  amount: number;
  currency: CurrencyCode;
  recipient: string;
  network: Network;
  note: string;
}

export type GuardResult<T> = { ok: true; value: T } | { ok: false; reason: string; field?: string };

export function isDemoSellerWallet(wallet: string): boolean {
  const trimmed = wallet.trim();
  return DEMO_SELLERS.some((s) => s.wallet === trimmed);
}

export function findDemoSeller(query: string): DemoSeller[] {
  const q = query.trim().toLowerCase();
  if (!q) return DEMO_SELLERS;
  return DEMO_SELLERS.filter((s) =>
    [s.id, s.name, s.city, s.stall, s.goods, s.wallet].some((v) => v.toLowerCase().includes(q)),
  );
}

export function guardCheckoutDraft(input: {
  amount: unknown;
  currency: unknown;
  recipient: unknown;
  network?: unknown;
  note?: unknown;
  allowDemoWallet?: boolean;
}): GuardResult<CheckoutDraft> {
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
  if (!isValidAddress(recipient)) {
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

export function cashOutAnswer(question: string): { matched: string[]; guide: typeof CASH_OUT_GUIDE } {
  const q = question.trim().toLowerCase();
  const haystacks: { key: string; text: string }[] = [
    { key: "intro", text: CASH_OUT_GUIDE.intro },
    ...CASH_OUT_GUIDE.rules.map((text, i) => ({ key: `rule${i + 1}`, text })),
    ...CASH_OUT_GUIDE.steps.map((s, i) => ({ key: `step${i + 1}`, text: `${s.title}. ${s.body}` })),
    ...CASH_OUT_GUIDE.before.map((text, i) => ({ key: `before${i + 1}`, text })),
    { key: "close", text: CASH_OUT_GUIDE.close },
  ];
  if (!q) return { matched: haystacks.map((h) => h.key), guide: CASH_OUT_GUIDE };
  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  const matched = haystacks
    .filter((h) => words.some((w) => h.text.toLowerCase().includes(w)))
    .map((h) => h.key);
  return { matched: matched.length ? matched : haystacks.map((h) => h.key), guide: CASH_OUT_GUIDE };
}

export function commerceCatalog() {
  return {
    ok: true as const,
    site: "Kwacha Check",
    networkName: AGENT_NETWORK_NAME,
    defaultNetwork: DEFAULT_AGENT_NETWORK,
    amountLimits: AGENT_AMOUNT_LIMITS,
    demoSellers: {
      notice: DEMO_SELLER_NOTICE,
      sellers: DEMO_SELLERS,
    },
    cashOut: CASH_OUT_GUIDE,
    cannot: [
      "sign a transaction",
      "send USDC or SOL",
      "hold a private key",
      "cash out to mobile money",
      "invent a seller, a rate, or a payment",
    ],
    pages: {
      charge: "/",
      agents: "/agents",
      cashOut: "/cash-out",
      history: "/history",
      receipt: "/receipt",
    },
  };
}
