# Superteam Earn submission draft: Kwacha Check

Listing: https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data/
Track: Consumer Apps. Deadline: 16 Dec 2026, 01:59 Lusaka time (15 Dec 23:59 UTC).
Status: DRAFT ONLY. Nothing has been submitted. Submitting needs Mwila's Superteam Earn login.

## Project name
Kwacha Check

## One-liner
Price it in kwacha, get paid in USDC on Solana: a seller types a price in ZMW and gets a live CoinGecko-priced Solana Pay QR code.

## Links
- Live app: https://kwacha-check-zm.netlify.app
- Public GitHub repo: https://github.com/Walima15/kwacha-check
- Demo video (2:18, under the 3 min limit): https://github.com/Walima15/kwacha-check/releases/download/v1.0-demo/kwacha-check-demo.mp4 (GitHub release page: https://github.com/Walima15/kwacha-check/releases/tag/v1.0-demo). Public download, no login needed (checked: HTTP 200).
- Real devnet payment shown in the demo video: https://explorer.solana.com/tx/8E4cTj2Yi4wdGS9b9SCkFMR51xtHEYYhdLxCzJ7ig4e5KWEtjRaeBv4VXHp2siSbx5Y18b4rbnjieLg8kpV58TZ?cluster=devnet (K100 = 4.696483 USDC, confirmed by the live app at 21:43 Lusaka, 10 Dec 2026).
- Real devnet payment on mobile (mobile receipt screenshot): https://explorer.solana.com/tx/2JNyWu8oMazmcfE65fq5eLZtBqnaEzx5wSJGToyxTkAtiUkX57sQCJ3utYzCv4r83kysBxMD81ESMMVyc7Y3otrP?cluster=devnet (K50 = 2.348279 USDC, confirmed 21:45 Lusaka, 10 Dec 2026).
- Earlier real devnet payments (first demo video and first receipts): desktop https://explorer.solana.com/tx/3GzoN8bKTgZamJECuHe4ge23vYaQJ1xZdYijrNKhTtZULZQuYyvJ4E2hL92ns3tmmhoT9XKc1doXLx4uM8tV5vjL?cluster=devnet (K100 = 4.696371 USDC), mobile https://explorer.solana.com/tx/3D4kUAB93XHTesh2UX2NjKcFcCqccxPqUYx7tXJkAKJKfRgsvf3KYCiHmknm9cxzqo5uPqtJmT3943kqq8Y2t2Mu?cluster=devnet (K50 = 2.34819 USDC), desktop test run https://explorer.solana.com/tx/3eTWwYGrjQa5naP93miBK8TJsFzYDPA6bggZAPnthhvpt4gY9ZAqoeMV62vfaQVCBCKsGZ2qs41kHbdGBPBG5SF9?cluster=devnet (K100 = 4.696309 USDC).

## Description
Kwacha Check is a mobile-first payment page for small sellers in Zambia and across Africa. A seller thinks in kwacha; a stablecoin payment is in dollars. Kwacha Check closes that gap. The seller types a price in ZMW (or NGN, KES, GHS, ZAR, USD) on a point-of-sale keypad. The app instantly shows the exact USDC and SOL equivalent from live CoinGecko data, locks that rate, and produces a Solana Pay USDC QR code with a unique reference key. The customer scans it with Phantom or Solflare (or pays with a connected wallet in the browser). The server then watches Solana, validates the transfer, and shows a receipt with the local amount, USDC amount, locked rate, timestamp, signature and a Solana Explorer link.

It is built for people new to crypto: a beginner "What is USDC?" sheet, a Devnet toggle for free practice, plain language throughout, and no jargon on the main screens. It is also built for the long tail: kwacha, shilling, cedi and naira prices are first-class, even where CoinGecko does not list the currency directly.

Everything was built from scratch during the hackathon window (December 2026).

## How CoinGecko API is used
CoinGecko data is the product: every number on screen and every amount in the QR code comes from it. All calls run in Next.js server routes using a Pro/Analyst key kept server-side (never in the browser bundle, never in git).
- `/simple/supported_vs_currencies`: discovers which of our six currencies CoinGecko quotes directly.
- `/simple/price` (USDC and SOL, `include_24hr_change`, `include_last_updated_at`): live prices in USD, NGN and ZAR plus SOL's 24 h move.
- `/exchange_rates`: ZMW, KES and GHS are not listed as `vs_currencies`, so the app derives them from CoinGecko's own table: `price_in_X = price_in_USD x rates.X / rates.usd`. The UI says when a rate is derived.
- `/coins/markets?sparkline=true`: the real 7-day SOL line on the quote card.
- Rates are cached 30 s (10 min for the sparkline), served stale if CoinGecko blips, and attributed with "Data by CoinGecko API" wherever they appear. The Demo and Pro key headers are switchable by env.

## How Solana is used
- Solana Pay transfer requests (`@solana/pay` `encodeURL`): recipient, USDC `spl-token`, exact amount, label/message and a fresh unique `reference` key, rendered as a QR code.
- Wallet payments with `@solana/wallet-adapter` (Phantom, Solflare, Backpack via Wallet Standard): a `TransferChecked` USDC instruction with the reference key attached, plus an idempotent create of the merchant's token account.
- On-chain confirmation: the server polls `findReference` for the reference key and then `validateTransfer` checks recipient, USDC mint, amount and reference before any receipt is shown.
- Devnet (USDC `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`) and Mainnet (`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`) with correct Explorer cluster links.

## Tech
Next.js 16 (App Router, server routes), TypeScript, Tailwind v4, motion, @solana/pay, @solana/web3.js, wallet-adapter, Vitest (23 tests), deployed on Netlify free plan.

## What judges can try (60 seconds)
1. Open the live app (Devnet by default). Type K250: see the live USDC/SOL value, countdown ring and 7-day SOL line.
2. Switch currency (NGN/KES/GHS/ZAR/USD).
3. Paste any Solana devnet address, tap Create QR.
4. Pay with a devnet wallet holding test USDC (faucet.circle.com): the receipt appears on-chain confirmation.
Run locally: README has setup, `.env.example`, tests.

## Demo video
Hosted for free as an asset on the GitHub release `v1.0-demo` of the public repo, so no YouTube, Loom or X upload is needed: https://github.com/Walima15/kwacha-check/releases/download/v1.0-demo/kwacha-check-demo.mp4

The video is 2:18 long (1440x900, H.264) and uses only real data: live CoinGecko quotes from the live site and real Devnet USDC payments. Captions sit in a dedicated band under the app and never cover the UI. Solana Explorer is fully loaded before it appears. The mobile scene opens with K1,800 already settled. The "Powered by Netlify" badge is hidden in the recording only; the app itself is unchanged.

If the judges insist on a YouTube, Loom or X link, the same file can be uploaded there later.

## Also do before submitting
- Share progress on X tagging @coingecko_api and @superteam (the listing asks for it).
- Claim form for the Analyst key is closed on 13 Dec 01:59 Lusaka; the key is already in use (live app runs on it).
- Keep the CoinGecko key out of the repo (already scanned: none in files or git history).
