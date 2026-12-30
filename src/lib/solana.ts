import { address, isAddress } from "@solana/kit";
import { encodeURL } from "@solana/pay";

export type Network = "devnet" | "mainnet";

export const NETWORKS: Record<Network, { label: string; usdcMint: string; publicRpc: string; explorerCluster: string | null }> = {
  devnet: {
    label: "Devnet",
    // Circle's devnet USDC (get test USDC at https://faucet.circle.com)
    usdcMint: "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU",
    publicRpc: "https://api.devnet.solana.com",
    explorerCluster: "devnet",
  },
  mainnet: {
    label: "Mainnet",
    usdcMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    publicRpc: "https://api.mainnet-beta.solana.com",
    explorerCluster: null,
  },
};

export const DEFAULT_NETWORK: Network = "devnet";

export function isNetwork(v: unknown): v is Network {
  return v === "devnet" || v === "mainnet";
}

/**
 * Cluster the UI starts on. Reads NEXT_PUBLIC_DEFAULT_NETWORK.
 * Anything other than "mainnet" stays on Devnet so the live site never
 * silently switches to real USDC.
 */
export function resolveDefaultNetwork(raw: string | undefined = process.env.NEXT_PUBLIC_DEFAULT_NETWORK): Network {
  const v = raw?.trim().toLowerCase();
  return v === "mainnet" ? "mainnet" : DEFAULT_NETWORK;
}

/** True when this build is configured to open on Mainnet. */
export function isMainnetDefault(raw?: string | undefined): boolean {
  return resolveDefaultNetwork(raw) === "mainnet";
}

/** RPC for the browser (wallet sends). Must be a public / domain-restricted URL. */
export function clientRpc(network: Network): string {
  const fromEnv =
    network === "devnet" ? process.env.NEXT_PUBLIC_SOLANA_RPC_DEVNET : process.env.NEXT_PUBLIC_SOLANA_RPC_MAINNET;
  return fromEnv?.trim() || NETWORKS[network].publicRpc;
}

/** RPC for the server (payment confirmation). May hold a private provider key. */
export function serverRpc(network: Network): string {
  const fromEnv = network === "devnet" ? process.env.SOLANA_RPC_DEVNET : process.env.SOLANA_RPC_MAINNET;
  return fromEnv?.trim() || clientRpc(network);
}

export function isValidAddress(value: string): boolean {
  return isAddress(value.trim());
}

export function explorerTxUrl(signature: string, network: Network): string {
  const cluster = NETWORKS[network].explorerCluster;
  return `https://explorer.solana.com/tx/${signature}${cluster ? `?cluster=${cluster}` : ""}`;
}

export function explorerAddressUrl(addr: string, network: Network): string {
  const cluster = NETWORKS[network].explorerCluster;
  return `https://explorer.solana.com/address/${addr}${cluster ? `?cluster=${cluster}` : ""}`;
}

export interface TransferRequestInput {
  recipient: string;
  amount: number;
  network: Network;
  reference: string;
  label: string;
  message?: string;
}

/** Build a Solana Pay transfer-request URL (solana:<recipient>?amount=..&spl-token=..&reference=..). */
export function buildTransferRequestUrl(input: TransferRequestInput): string {
  const url = encodeURL({
    recipient: address(input.recipient.trim()),
    amount: input.amount,
    splToken: address(NETWORKS[input.network].usdcMint),
    reference: address(input.reference),
    label: input.label,
    message: input.message || undefined,
  });
  return url.toString();
}

export function shortAddress(a: string, n = 4) {
  return a.length > n * 2 + 1 ? `${a.slice(0, n)}…${a.slice(-n)}` : a;
}
