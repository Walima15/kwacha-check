import { isCurrencyCode, type CurrencyCode } from "./currencies";
import { isNetwork, isValidAddress, type Network } from "./solana";

export interface CheckoutPrefill {
  amount: string | null;
  currency: CurrencyCode | null;
  recipient: string | null;
  note: string | null;
  network: Network | null;
}

export interface CheckoutLinkInput {
  origin: string;
  amount?: number | string;
  currency?: CurrencyCode;
  recipient?: string;
  note?: string;
  network?: Network;
}

/** Read optional embed / share query params. Unknown values are ignored so the default checkout stays unchanged. */
export function parseCheckoutPrefill(params: { get(name: string): string | null }): CheckoutPrefill {
  const amountRaw = params.get("amount")?.trim() ?? "";
  const amount = /^\d+(\.\d{1,2})?$/.test(amountRaw) && Number(amountRaw) > 0 ? amountRaw : null;
  const currencyRaw = params.get("currency");
  const recipientRaw = params.get("recipient")?.trim() ?? "";
  const noteRaw = params.get("note")?.trim() ?? "";
  const networkRaw = params.get("network");
  return {
    amount,
    currency: isCurrencyCode(currencyRaw) ? currencyRaw : null,
    recipient: recipientRaw && isValidAddress(recipientRaw) ? recipientRaw : null,
    note: noteRaw ? noteRaw.slice(0, 80) : null,
    network: isNetwork(networkRaw) ? networkRaw : null,
  };
}

export function buildCheckoutUrl(input: CheckoutLinkInput): string {
  const url = new URL(input.origin.replace(/\/$/, "") + "/");
  if (input.amount != null && String(input.amount) !== "") url.searchParams.set("amount", String(input.amount));
  if (input.currency) url.searchParams.set("currency", input.currency);
  if (input.recipient) url.searchParams.set("recipient", input.recipient);
  if (input.note) url.searchParams.set("note", input.note.slice(0, 80));
  if (input.network) url.searchParams.set("network", input.network);
  return url.toString();
}

export function iframeSnippet(checkoutUrl: string, title = "Kwacha Check"): string {
  const safe = checkoutUrl.replace(/"/g, "&quot;");
  return `<iframe src="${safe}" title="${title}" width="100%" height="780" style="border:0;border-radius:24px;max-width:480px" allow="clipboard-write"></iframe>`;
}

export function linkSnippet(checkoutUrl: string, label = "Pay with Kwacha Check"): string {
  const safe = checkoutUrl.replace(/"/g, "&quot;");
  return `<a href="${safe}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}
