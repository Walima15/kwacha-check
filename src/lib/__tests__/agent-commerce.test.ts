import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  AGENT_AMOUNT_LIMITS,
  AGENT_FRONT_MAN,
  AGENT_NETWORK_NAME,
  CASH_OUT_GUIDE,
  DEMO_SELLER_NOTICE,
  DEMO_SELLERS,
  cashOutAnswer,
  commerceCatalog,
  findDemoSeller,
  guardCheckoutDraft,
  isDemoSellerWallet,
} from "../agent-commerce";
import { isValidAddress } from "../solana";

const VALID_WALLET = "11111111111111111111111111111111";

describe("agent commerce guardrails", () => {
  it("defaults checkout to devnet and refuses oversized amounts", () => {
    const ok = guardCheckoutDraft({ amount: 150, currency: "ZMW", recipient: VALID_WALLET });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.value.network).toBe("devnet");

    const over = guardCheckoutDraft({
      amount: AGENT_AMOUNT_LIMITS.ZMW + 1,
      currency: "ZMW",
      recipient: VALID_WALLET,
    });
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.reason).toMatch(/will not prepare/);
  });

  it("refuses demo wallets unless the visitor is practising", () => {
    const wallet = DEMO_SELLERS[0].wallet;
    expect(isValidAddress(wallet)).toBe(true);
    expect(isDemoSellerWallet(wallet)).toBe(true);
    const blocked = guardCheckoutDraft({ amount: 50, currency: "ZMW", recipient: wallet });
    expect(blocked.ok).toBe(false);
    const allowed = guardCheckoutDraft({
      amount: 50,
      currency: "ZMW",
      recipient: wallet,
      allowDemoWallet: true,
    });
    expect(allowed.ok).toBe(true);
  });

  it("labels the seller directory as synthetic and invents no users", () => {
    expect(DEMO_SELLER_NOTICE).toMatch(/DEMO \/ SYNTHETIC DATA/);
    expect(DEMO_SELLERS.every((s) => s.demo && s.name.startsWith("Demo stall:"))).toBe(true);
    expect(findDemoSeller("chitenge")).toHaveLength(1);
    expect(commerceCatalog().cannot).toContain("sign a transaction");
  });

  it("answers cash-out questions from the published guide", () => {
    const answer = cashOutAnswer("mobile money");
    expect(answer.guide.close).toBe(CASH_OUT_GUIDE.close);
    expect(answer.matched.length).toBeGreaterThan(0);
    expect(CASH_OUT_GUIDE.steps).toHaveLength(4);
  });
});

describe("published agent network files", () => {
  const root = resolve(__dirname, "../../../public/agents");

  it("publishes a manifest, network, links and runtime", () => {
    const manifest = JSON.parse(readFileSync(resolve(root, "agent-manifest.json"), "utf8"));
    expect(manifest.networks[0].name).toBe(AGENT_NETWORK_NAME);
    expect(manifest.networks[0].front_man).toBe(AGENT_FRONT_MAN);
    expect(manifest.networks[0].hocon).toBe("./kwacha_commerce.network.json");
    expect(manifest.actions.agentTools).toContain("prepare_checkout");
    const network = JSON.parse(readFileSync(resolve(root, "kwacha_commerce.network.json"), "utf8"));
    const names = network.tools.filter((t: { instructions?: string }) => t.instructions).map((t: { name: string }) => t.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "kwacha_desk",
        "quote_agent",
        "checkout_agent",
        "receipt_agent",
        "cashout_agent",
        "seller_discovery_agent",
      ]),
    );
    const links = JSON.parse(readFileSync(resolve(root, "links.json"), "utf8"));
    expect(links.networks.kwacha_commerce).toEqual({});
    expect(readFileSync(resolve(root, "runtime/index.js"), "utf8").length).toBeGreaterThan(100);
  });

  it("keeps the browser guardrails in sync with the TypeScript limits", () => {
    const js = readFileSync(resolve(root, "commerce-rules.js"), "utf8");
    expect(js).toContain("ZMW: 20000");
    expect(js).toContain(DEMO_SELLERS[0].wallet);
    const actions = readFileSync(resolve(root, "site-actions.js"), "utf8");
    expect(actions).toContain('effect: "irreversible"');
    expect(actions).toContain("Never signs or sends funds");
    expect(actions).not.toMatch(/signTransaction|sendTransaction/);
  });
});
