import { PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { parseIncomingUsdc, type IncomingUsdc, type ParsedTransaction } from "@/lib/onchain";
import { NETWORKS, serverRpc, type Network } from "@/lib/solana";

const HISTORY_LIMIT = 20;
const TX_TIMEOUT_MS = 8000;

type RpcOk<T> = { result?: T; error?: { message?: string } };

async function rpc<T>(network: Network, method: string, params: unknown[]): Promise<T> {
  const res = await fetch(serverRpc(network), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
    signal: AbortSignal.timeout(TX_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Solana RPC HTTP ${res.status}`);
  const body = (await res.json()) as RpcOk<T>;
  if (body.error) throw new Error(body.error.message || "Solana RPC error");
  return body.result as T;
}

export function merchantUsdcAta(recipient: string, network: Network): string {
  const mint = new PublicKey(NETWORKS[network].usdcMint);
  const owner = new PublicKey(recipient);
  return getAssociatedTokenAddressSync(mint, owner, true).toBase58();
}

export async function fetchTransaction(signature: string, network: Network): Promise<ParsedTransaction | null> {
  const result = await rpc<ParsedTransaction | null>(network, "getTransaction", [
    signature,
    { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" },
  ]);
  return result ?? null;
}

export async function lookupIncomingUsdc(
  signature: string,
  network: Network,
  recipient: string,
): Promise<IncomingUsdc | null> {
  const tx = await fetchTransaction(signature, network);
  if (!tx) return null;
  return parseIncomingUsdc(tx, { signature, mint: NETWORKS[network].usdcMint, recipient });
}

/** Recent USDC credits to the merchant's associated token account. Public RPC, no paid indexer. */
export async function listMerchantPayments(recipient: string, network: Network): Promise<IncomingUsdc[]> {
  const ata = merchantUsdcAta(recipient, network);
  const mint = NETWORKS[network].usdcMint;
  const signatures = await rpc<Array<{ signature: string; err: unknown; blockTime?: number | null }>>(
    network,
    "getSignaturesForAddress",
    [ata, { limit: HISTORY_LIMIT }],
  );
  if (!Array.isArray(signatures) || signatures.length === 0) return [];

  const rows: IncomingUsdc[] = [];
  for (const item of signatures) {
    try {
      const tx = await fetchTransaction(item.signature, network);
      if (!tx) continue;
      const parsed = parseIncomingUsdc(tx, { signature: item.signature, mint, recipient });
      if (parsed) rows.push(parsed);
    } catch {
      /* skip a single RPC miss so the rest of the list still loads */
    }
  }
  return rows;
}

/** Best-effort payer lookup after a checkout confirmation. */
export async function lookupPayer(signature: string, network: Network, recipient: string): Promise<string | null> {
  try {
    const parsed = await lookupIncomingUsdc(signature, network, recipient);
    return parsed?.payer ?? null;
  } catch {
    return null;
  }
}
