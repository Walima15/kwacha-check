# Open Agentic Web Challenge — Devpost submission draft

Listing: https://cognizant-agenticweb.devpost.com  
Rules: https://cognizant-agenticweb.devpost.com/rules  
Spec: https://github.com/cognizant-ai-labs/agentic-web (MVP Profile 0.3)  
Deadline: 11 Jan 2027, 16:00 UTC  

Status: DRAFT ONLY. Nothing has been submitted. The live site is not updated until the owner approves this change list and deploys.

## Title
Kwacha Check Agents

## Tagline
Agent commerce for Zambian sellers: quote kwacha in USDC, prepare a checkout a human must approve, and verify the receipt — without the agent ever holding funds.

## What it does
Kwacha Check is a Solana USDC checkout priced in ZMW (and NGN, KES, GHS, ZAR, USD). This submission adds an open agentic website on top of that checkout.

On `/agents`, a visitor or another agent site can:

- ask a **Quote agent** for a live CoinGecko conversion from local currency to USDC and SOL
- ask a **Checkout agent** to prepare a Solana Pay request for a seller wallet and amount
- ask a **Receipt verifier** to check a signature on-chain and summarise it
- ask a **Cash-out guide agent** questions answered only from the published cash-out page
- look up a small **demo seller directory**, labelled DEMO / SYNTHETIC DATA

The checkout agent never signs or sends funds. A human approves the request, then pays in their own wallet. Deterministic tools work with no LLM key. Natural-language chat uses a bring-your-own key that stays in the browser.

## How it conforms to the spec
The public site publishes the artifacts in MVP Profile 0.3:

| Spec requirement | Path |
| --- | --- |
| Agent-site manifest | `/agents/agent-manifest.json` |
| Resolved network JSON | `/agents/kwacha_commerce.network.json` |
| Peer-link map | `/agents/links.json` |
| Browser runtime | `/agents/runtime/` (copied unchanged from the challenge `agentify-website` skill) |
| Interaction page | `/agents` |
| BYOK LLM settings | AI model settings on `/agents` |
| Action bridge for other agent sites | `/agents/bridge/action-bridge.html` |
| Optional discovery | `/agents/.well-known/nsdeploy.json`, `/.well-known/nsdeploy.json` |

Network name: `kwacha_commerce`. Front agent: `kwacha_desk`. Network URL: `https://kwacha-check-zm.netlify.app/agents/kwacha_commerce` after deploy.

Agents: `kwacha_desk`, `quote_agent`, `checkout_agent`, `receipt_agent`, `cashout_agent`, `seller_discovery_agent`.

Grounded site actions: `get_commerce_state`, `get_quote`, `verify_receipt`, `get_cashout_guide`, `list_demo_sellers`, `prepare_checkout` (irreversible; asks first). Other agent sites may call the read actions through the bridge. Checkout is not shared as a write.

Public agent files send `Access-Control-Allow-Origin: *`. Business APIs do not.

## What was significantly updated during the submission period
Kwacha Check already existed as a consumer checkout for an earlier hackathon. During this submission period it gained a new capability: a conforming open agentic website. That includes the published network, browser runtime, `/agents` interface, human approval for checkout, visible traces, amount limits, Devnet default, AI declaration, BYOK settings, and a callable action bridge. The original Charge, History, Receipt, Cash out, Budget and Pilot pages stay in place.

## How it was built
- Next.js 16 on Netlify, existing CoinGecko quote and Solana Pay APIs
- Neuro SAN HOCON network, built to resolved JSON with the challenge skill
- Reference browser runtime from `skills/agentify-website/runtime`
- Site actions that call the same quote, payment-request and receipt APIs as the human pages
- Guardrails in `src/lib/agent-commerce.ts`: Devnet default, amount caps, demo-wallet refusal, no signing

## Challenges
- The official runtime needs a visitor LLM key for chat. The page therefore keeps a no-key tool desk for quotes, receipts, cash-out and demo sellers.
- Checkout must stay human-owned. Preparing a Solana Pay URL is marked irreversible so the browser asks first.
- Demo sellers must not look like real users. The directory is synthetic and checkout refuses those wallets unless the visitor says they are practising.
- Next.js serves the agent bundle under `/agents/`, so CORS headers and the manifest link had to be set explicitly.

## What's next
- Deploy after owner approval, then re-run `conformance/check_site.mjs` on the public HTTPS URL
- Record the required YouTube demo with the entrant speaking
- Optional: call another public agent site from this network
- Native-speaker review of Bemba / Nyanja copy remains a separate grant task

## Built with
- Next.js, React, TypeScript, Tailwind CSS
- Netlify
- Solana, Solana Pay, USDC
- CoinGecko API
- Open Agentic Web MVP spec, Neuro SAN HOCON, nsDeploy / agentify-website runtime
- Optional visitor LLM routers: Otari, OpenRouter, or another OpenAI-compatible browser CORS endpoint

## Demo video script (2–3 minutes)
Speak on camera. Show the site in a browser. Keep the cut under two minutes if the Devpost form still says judges may stop at two minutes.

1. (0:00–0:20) “I’m Mwila. Kwacha Check prices a sale in kwacha and gets the seller paid in USDC. For the Open Agentic Web Challenge we published an agent network that other sites can call.”
2. (0:20–0:40) Open `/agents`. Point at the AI declaration, Devnet default, amount cap, and the line that agents never sign or send funds.
3. (0:40–1:00) Use the Quote tool: 150 ZMW → live USDC. Show the trace entry for `quote_agent`. Say this works with no AI key.
4. (1:00–1:30) Prepare checkout with a seller wallet. Show the approval dialog. Decline once. Then approve and show the Solana Pay link. Say a human still pays in their own wallet.
5. (1:30–1:50) Paste a real Devnet signature from an earlier Kwacha Check payment and verify it. Do not invent a transaction.
6. (1:50–2:10) Show the cash-out guide and the demo seller directory. Say the directory is synthetic.
7. (2:10–2:30) Open AI model settings. Say the visitor brings their own key. Show `/agents/agent-manifest.json` and `/agents/kwacha_commerce.network.json`.
8. (2:30–2:45) “Other agent sites can load `kwacha_commerce` in the visitor’s browser. The seller still owns the wallet.”

## Links to fill after deploy
- Public site: https://kwacha-check-zm.netlify.app/agents
- Manifest: https://kwacha-check-zm.netlify.app/agents/agent-manifest.json
- Network: https://kwacha-check-zm.netlify.app/agents/kwacha_commerce
- Source: https://github.com/Walima15/kwacha-check
- Video: upload to YouTube after recording; do not submit this draft as-is
