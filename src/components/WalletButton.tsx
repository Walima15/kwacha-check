"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { shortAddress } from "@/lib/solana";

export function WalletButton() {
  const { publicKey, disconnect, connecting, wallet } = useWallet();
  const { setVisible } = useWalletModal();

  if (publicKey) {
    return (
      <button
        type="button"
        onClick={() => disconnect()}
        title="Disconnect wallet"
        className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-card pl-1.5 pr-3 text-[13px] font-medium"
      >
        {wallet?.adapter.icon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={wallet.adapter.icon} alt="" className="h-6 w-6 rounded-full" />
        ) : (
          <span className="h-6 w-6 rounded-full bg-leaf" />
        )}
        <span className="num font-mono">{shortAddress(publicKey.toBase58())}</span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setVisible(true)}
      className="inline-flex h-9 items-center rounded-full bg-ink px-3.5 text-[13px] font-semibold text-paper"
    >
      {connecting ? "Connecting…" : "Connect"}
    </button>
  );
}
