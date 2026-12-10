# Kwacha Check

**Price it in kwacha. Get paid in USDC on Solana.**

Kwacha Check is a mobile-first payment page for small sellers in Zambia and across Africa. A seller types a price in **Zambian kwacha** (or naira, Kenyan shillings, cedi, rand or US dollars). The app shows, live, what that is in **USDC** and **SOL** using CoinGecko data, then turns it into a **Solana Pay QR code**. When the customer pays, the app finds the transaction on Solana, checks it, and shows a receipt with the locked rate and an Explorer link.

No spreadsheets, no mental maths, no "what's the dollar rate today?". Built for the Superteam × CoinGecko **Long Tail** hackathon, Consumer Apps track. Built from scratch in December 2026.

![Kwacha Check on desktop](docs/screenshots/desktop-terminal.png)

**Live app:** [kwacha-check-zm.netlify.app](https://kwacha-check-zm.netlify.app) · **Source:** [github.com/Walima15/kwacha-check](https://github.com/Walima15/kwacha-check) · **Demo video (2:18):** [kwacha-check-demo.mp4](https://github.com/Walima15/kwacha-check/releases/download/v1.0-demo/kwacha-check-demo.mp4)

| POS-style amount entry | Solana Pay QR | New to crypto? |
| --- | --- | --- |
| ![Amount screen](docs/screenshots/mobile-amount.png) | ![Payment QR](docs/screenshots/mobile-payment-qr.png) | ![USDC explainer](docs/screenshots/mobile-usdc-explainer.png) |

## What it does

1. **Type the price** in ZMW (default), NGN, KES, GHS, ZAR or USD on a point-of-sale style keypad (phones) or your keyboard (desktop). Quick-amount buttons cover everyday prices; the currency picker shows each currency's live rate.
2. **See the live value** in USDC and SOL on the quote card: the rate, a live indicator with a countdown to the next refresh, SOL's real 7-day price line, and "Data by CoinGecko API".
3. **Add your wallet** (or tap "Use my wallet" after connecting) and an optional note, e.g. "2 bags of mealie meal".
4. **Create the QR.** The server locks the CoinGecko rate at that moment and builds a Solana Pay transfer request for the exact USDC amount, with a unique reference key.
5. **Customer pays** by scanning with Phantom, Solflare or any Solana Pay wallet, by opening the link on their phone, or with **Pay with connected wallet** in the browser.
6. **Receipt.** The app polls Solana, validates the transfer, and shows: local amount, USDC amount, locked rate and time, confirmation time, signature and a Solana Explorer link for the right cluster.

A Devnet / Mainnet switch sits at the top. It starts on **Devnet** so anyone can try it with free test USDC.

## How CoinGecko API is used

All CoinGecko calls happen in Next.js server routes (`src/lib/server/coingecko.ts`, `GET /api/quote`). The key is read from `COINGECKO_API_KEY` on the server and never reaches the browser.

| Endpoint | Why |
| --- | --- |
| `/simple/supported_vs_currencies` | Finds which of our currencies CoinGecko quotes directly (cached 12 h). |
| `/simple/price?ids=usd-coin,solana&vs_currencies=…&include_24hr_change=true&include_last_updated_at=true` | Live USDC and SOL prices in every directly supported currency, plus SOL's 24 h change and the last-update time. |
| `/exchange_rates` | Rates for currencies CoinGecko doesn't list as a `vs_currency`. |
| `/coins/markets?ids=solana&vs_currency=usd&sparkline=true` | SOL's 7-day hourly price line on the quote card (`GET /api/sparkline`, cached 10 min). |

**ZMW, KES and GHS are not in `supported_vs_currencies`** (checked 10 Dec 2026: only USD, NGN and ZAR of our six are listed). For those, Kwacha Check derives the price from CoinGecko's own `/exchange_rates` table, which lists units of each currency per 1 BTC:

```
price_in_ZMW = price_in_USD × rates.zmw.value / rates.usd.value
```

Every number stays CoinGecko-sourced, and the UI says when a rate is derived. (`/simple/price` does return a value for `zmw` today even though it is unlisted; we don't rely on undocumented behaviour.)

- Quotes are cached in memory for 30 s and at the CDN for 30 s; if CoinGecko is briefly unreachable the last good quote (up to 10 min old) is shown and marked "Cached".
- `COINGECKO_API_PLAN=pro` (default when a key is set) uses `https://pro-api.coingecko.com/api/v3` with `x-cg-pro-api-key`, which is what the hackathon Analyst key needs. `COINGECKO_API_PLAN=demo` uses `https://api.coingecko.com/api/v3` with `x-cg-demo-api-key`. With no key, the keyless public API is used for local testing.
- Attribution "Data by CoinGecko API" links to coingecko.com/en/api wherever prices appear.

## How Solana is used

- **Solana Pay transfer requests** (`@solana/pay` `encodeURL`): recipient, `spl-token` = USDC mint, amount, a fresh `reference` address, label and message, rendered as a QR code (`POST /api/payments`).
- **Wallet payments** (`@solana/wallet-adapter`): Phantom, Solflare, Backpack and other Wallet Standard wallets. The app builds a `TransferChecked` USDC instruction with the reference key attached (and creates the merchant's USDC account if it's missing), then asks the wallet to sign and send.
- **On-chain confirmation** (`GET /api/payments/status`): the server polls `findReference` for the reference key, then `validateTransfer` checks the recipient, USDC mint, amount and reference before the receipt is shown.
- **Networks**: Devnet USDC `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`, Mainnet USDC `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`. Explorer links carry `?cluster=devnet` on Devnet.

## Run it locally

Requires Node.js 20+.

```bash
git clone https://github.com/Walima15/kwacha-check.git
cd kwacha-check
npm install
cp .env.example .env.local   # add your CoinGecko key (optional for a quick look)
npm run dev                  # http://localhost:3000
```

Other scripts: `npm test` (Vitest: rate conversion, CoinGecko derivation and sparkline parsing, Solana Pay URL encoding, keypad input), `npm run lint`, `npm run build`.

### Environment variables

See [`.env.example`](.env.example). Only placeholders are committed; `.env*` files are git-ignored.

| Variable | Where | Purpose |
| --- | --- | --- |
| `COINGECKO_API_KEY` | server | CoinGecko key. Empty = keyless public API. |
| `COINGECKO_API_PLAN` | server | `pro` (Analyst/Pro) or `demo`. |
| `NEXT_PUBLIC_SOLANA_RPC_DEVNET` / `_MAINNET` | browser | RPC for wallet sends. Defaults to public Solana RPCs. |
| `SOLANA_RPC_DEVNET` / `_MAINNET` | server | Optional private RPC for payment confirmation. |
| `NEXT_PUBLIC_DEFAULT_RECIPIENT` | browser | Optional default "Pay to" wallet. |
| `NEXT_PUBLIC_MERCHANT_LABEL` | browser | Label shown in the customer's wallet. |

## Deploy to Netlify

The live site is [kwacha-check-zm.netlify.app](https://kwacha-check-zm.netlify.app), deployed from this repo with the Netlify CLI. The repo is Netlify-ready (`netlify.toml`). Netlify detects Next.js and applies its Next.js runtime automatically, so the API routes in `src/app/api/*` run as Netlify Functions with no extra setup.

1. In Netlify: **Add new project → Import an existing project → GitHub →** `kwacha-check`.
2. Build command `npm run build`, publish directory `.next` (both come from `netlify.toml`).
3. **Site configuration → Environment variables**: add `COINGECKO_API_KEY` (mark it secret, scope: Functions/Runtime) and `COINGECKO_API_PLAN=pro`. Optionally add the RPC and recipient variables.
4. Deploy. Check `https://<your-site>.netlify.app/api/quote` returns `"ok": true` and `"mode": "pro"`.

Notes for the free plan: functions time out after 10 s (our outbound calls time out at 8 s); `/api/quote` (30 s) and `/api/sparkline` (10 min) set `Netlify-CDN-Cache-Control` so most visitors are served from the CDN and API usage stays low.

## Real devnet payment, end to end

Several real payments were made on Solana **Devnet** through the live site ([kwacha-check-zm.netlify.app](https://kwacha-check-zm.netlify.app)). Each started as a Solana Pay request created by `POST /api/payments`, was paid with a USDC `TransferChecked` carrying the request's reference key, and was confirmed by the live `/api/payments/status` route (`findReference` + `validateTransfer`). The receipt screenshots below are genuine payments, not mock-ups.

| | Payment | Signature | Explorer |
| --- | --- | --- | --- |
| Desktop, shown in the demo video | K100.00 = 4.696483 USDC ("2 bags of mealie meal"), 10 Dec 2026 21:43 Lusaka | `8E4cTj2Yi4wdGS9b9SCkFMR51xtHEYYhdLxCzJ7ig4e5KWEtjRaeBv4VXHp2siSbx5Y18b4rbnjieLg8kpV58TZ` | [view](https://explorer.solana.com/tx/8E4cTj2Yi4wdGS9b9SCkFMR51xtHEYYhdLxCzJ7ig4e5KWEtjRaeBv4VXHp2siSbx5Y18b4rbnjieLg8kpV58TZ?cluster=devnet) |
| Mobile (390px), receipt screenshot below | K50.00 = 2.348279 USDC ("Chitenge, 1 piece"), 10 Dec 2026 21:45 Lusaka | `2JNyWu8oMazmcfE65fq5eLZtBqnaEzx5wSJGToyxTkAtiUkX57sQCJ3utYzCv4r83kysBxMD81ESMMVyc7Y3otrP` | [view](https://explorer.solana.com/tx/2JNyWu8oMazmcfE65fq5eLZtBqnaEzx5wSJGToyxTkAtiUkX57sQCJ3utYzCv4r83kysBxMD81ESMMVyc7Y3otrP?cluster=devnet) |
| Desktop, earlier test run | K100.00 = 4.696309 USDC ("2 bags of mealie meal") | `3eTWwYGrjQa5naP93miBK8TJsFzYDPA6bggZAPnthhvpt4gY9ZAqoeMV62vfaQVCBCKsGZ2qs41kHbdGBPBG5SF9` | [view](https://explorer.solana.com/tx/3eTWwYGrjQa5naP93miBK8TJsFzYDPA6bggZAPnthhvpt4gY9ZAqoeMV62vfaQVCBCKsGZ2qs41kHbdGBPBG5SF9?cluster=devnet) |
| Desktop, shown in the first demo video | K100.00 = 4.696371 USDC ("2 bags of mealie meal") | `3GzoN8bKTgZamJECuHe4ge23vYaQJ1xZdYijrNKhTtZULZQuYyvJ4E2hL92ns3tmmhoT9XKc1doXLx4uM8tV5vjL` | [view](https://explorer.solana.com/tx/3GzoN8bKTgZamJECuHe4ge23vYaQJ1xZdYijrNKhTtZULZQuYyvJ4E2hL92ns3tmmhoT9XKc1doXLx4uM8tV5vjL?cluster=devnet) |
| Mobile (390px), first run | K50.00 = 2.34819 USDC ("Chitenge, 1 piece") | `3D4kUAB93XHTesh2UX2NjKcFcCqccxPqUYx7tXJkAKJKfRgsvf3KYCiHmknm9cxzqo5uPqtJmT3943kqq8Y2t2Mu` | [view](https://explorer.solana.com/tx/3D4kUAB93XHTesh2UX2NjKcFcCqccxPqUYx7tXJkAKJKfRgsvf3KYCiHmknm9cxzqo5uPqtJmT3943kqq8Y2t2Mu?cluster=devnet) |

| Real receipt, desktop | Real receipt, mobile |
| --- | --- |
| ![Real receipt, desktop](docs/screenshots/receipt-real-desktop.png) | ![Real receipt, mobile](docs/screenshots/receipt-real-mobile.png) |
| Desktop receipt for `8E4cTj2Y…` (demo video) | Mobile receipt for `2JNyWu8o…` |

## Demo walkthrough (about 2 minutes)

1. Open the app on a phone. It's on **Devnet**. Type **K150**: it shows ≈ 7.04 USDC and ≈ 0.12 SOL, "Live", and notes that the ZMW rate is derived from CoinGecko's exchange-rate table.
2. Switch to **NGN** and **KES** to show the same price logic across currencies.
3. Paste the merchant wallet, add "2 bags of mealie meal", tap **Create QR**. The rate is locked and shown.
4. On a second phone, scan with Phantom (Devnet, with test USDC from [faucet.circle.com](https://faucet.circle.com)) and approve. Or, on desktop, **Pay with connected wallet**.
5. Within seconds the status flips to **Payment received**: the receipt shows K150.00, the USDC amount, the locked rate and time, and the signature. Tap **View on Solana Explorer**.
6. Open **What is USDC?** to show the beginner explainer.

## Project structure

```
src/app/page.tsx                    app shell
src/app/api/quote/route.ts          CoinGecko quote (server)
src/app/api/payments/route.ts       create Solana Pay request, lock rate (server)
src/app/api/payments/status/route.ts findReference + validateTransfer (server)
src/app/api/sparkline/route.ts      SOL 7-day sparkline from CoinGecko (server)
src/lib/server/coingecko.ts         CoinGecko client, plan switch, ZMW derivation, cache
src/lib/convert.ts                  integer-safe conversion helpers
src/lib/solana.ts                   networks, mints, Solana Pay URL, Explorer links
src/components/*                    UI: terminal, quote card, currency sheet, QR/payment, receipt ticket, explainer
src/components/ui/*                 rolling digits, keypad, sheet, countdown ring, sparkline
```

## Limitations and next steps

- Payment requests are stateless: the browser keeps the request while it polls. A small database would let sellers see their payment history across devices.
- Paying with any token (swap to USDC) and a printable receipt are natural next steps.

## License

[MIT](LICENSE) © 2026 Mwila Alfred Walima
