# Kwacha Check checkout kit

Embed the live Kwacha Check checkout in another site, invoice, or WhatsApp message. The kit does not take custody of funds and does not need a paid backend.

The hosted demo is [kwacha-check-zm.netlify.app](https://kwacha-check-zm.netlify.app). It starts on **Devnet**. Pass `network=mainnet` only when you intend to request real USDC.

## Link

```js
import { buildCheckoutUrl, linkSnippet } from "./index.js";

const url = buildCheckoutUrl({
  origin: "https://kwacha-check-zm.netlify.app",
  amount: 150,
  currency: "ZMW",
  recipient: "SELLER_SOLANA_WALLET",
  note: "2 bags of mealie meal",
  network: "devnet",
});

console.log(linkSnippet(url));
```

Opens the same POS checkout, with the amount, currency, wallet and note already filled in. The seller can still edit them.

## Iframe

```js
import { buildCheckoutUrl, iframeSnippet } from "./index.js";

document.body.insertAdjacentHTML(
  "beforeend",
  iframeSnippet(
    buildCheckoutUrl({
      origin: "https://kwacha-check-zm.netlify.app",
      amount: 50,
      currency: "ZMW",
      recipient: "SELLER_SOLANA_WALLET",
    }),
  ),
);
```

Wallet extensions sometimes block signing inside a third-party iframe. If a customer cannot connect, use the link snippet instead so checkout opens in its own tab.

## Query parameters

| Param | Meaning |
| --- | --- |
| `amount` | Local price, up to 2 decimal places |
| `currency` | `ZMW`, `NGN`, `KES`, `GHS`, `ZAR` or `USD` |
| `recipient` | Seller Solana address |
| `note` | Optional memo, max 80 characters |
| `network` | `devnet` or `mainnet` |

Unknown values are ignored. A visit with no query string still opens the original checkout (K150, ZMW, Devnet).

## Self-host

Clone the main repo, set the env vars in `.env.example`, and point `origin` at your deployment. Keep `COINGECKO_API_KEY` on the server. Do not put private RPC keys in `NEXT_PUBLIC_` variables.

## Receipts

After payment, the app can share `/receipt?sig=…&n=devnet&…`. That page re-checks the signature on Solana and can be cached for offline viewing.
