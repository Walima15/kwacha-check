/**
 * Kwacha Check checkout kit — copy these helpers into another app, or import
 * them from this folder. They only build URLs and HTML snippets; payment
 * confirmation still happens on a Kwacha Check deployment.
 */

const ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const CURRENCIES = new Set(["ZMW", "NGN", "KES", "GHS", "ZAR", "USD"]);

export function buildCheckoutUrl({ origin, amount, currency, recipient, note, network }) {
  const url = new URL(String(origin).replace(/\/$/, "") + "/");
  if (amount != null && String(amount) !== "") url.searchParams.set("amount", String(amount));
  if (currency) url.searchParams.set("currency", currency);
  if (recipient) url.searchParams.set("recipient", recipient);
  if (note) url.searchParams.set("note", String(note).slice(0, 80));
  if (network) url.searchParams.set("network", network);
  return url.toString();
}

export function parseCheckoutPrefill(params) {
  const amountRaw = (params.get("amount") || "").trim();
  const amount = /^\d+(\.\d{1,2})?$/.test(amountRaw) && Number(amountRaw) > 0 ? amountRaw : null;
  const currencyRaw = params.get("currency");
  const recipientRaw = (params.get("recipient") || "").trim();
  const noteRaw = (params.get("note") || "").trim();
  const networkRaw = params.get("network");
  return {
    amount,
    currency: CURRENCIES.has(currencyRaw) ? currencyRaw : null,
    recipient: ADDRESS.test(recipientRaw) ? recipientRaw : null,
    note: noteRaw ? noteRaw.slice(0, 80) : null,
    network: networkRaw === "devnet" || networkRaw === "mainnet" ? networkRaw : null,
  };
}

export function iframeSnippet(checkoutUrl, title = "Kwacha Check") {
  const safe = String(checkoutUrl).replace(/"/g, "&quot;");
  return `<iframe src="${safe}" title="${title}" width="100%" height="780" style="border:0;border-radius:24px;max-width:480px" allow="clipboard-write"></iframe>`;
}

export function linkSnippet(checkoutUrl, label = "Pay with Kwacha Check") {
  const safe = String(checkoutUrl).replace(/"/g, "&quot;");
  return `<a href="${safe}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}
