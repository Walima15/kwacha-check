"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { shortAddress } from "@/lib/solana";
import { useI18n } from "./LocaleProvider";

export function WalletButton() {
  const { publicKey, disconnect, connecting, wallet } = useWallet();
  const { setVisible } = useWalletModal();
  const { t } = useI18n();

  if (publicKey) {
    return (
      <button
        type="button"
        onClick={() => disconnect()}
        title={t("wallet.disconnect")}
        className="inline-flex h-11 max-w-[42vw] items-center gap-2 rounded-full border border-hairline-2 bg-surface-2/80 pl-1.5 pr-3.5 text-[13px] font-medium backdrop-blur transition hover:border-fg-4 sm:max-w-none"
      >
        {wallet?.adapter.icon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={wallet.adapter.icon} alt="" className="h-7 w-7 rounded-full" />
        ) : (
          <span className="h-7 w-7 rounded-full bg-molten" />
        )}
        <span className="num font-mono text-fg-2">{shortAddress(publicKey.toBase58())}</span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setVisible(true)}
      className="inline-flex h-11 max-w-[42vw] items-center gap-2 truncate rounded-full bg-fg px-3 text-[13px] font-semibold text-void transition hover:bg-white active:scale-[0.98] sm:max-w-none sm:px-4 sm:text-[13.5px]"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="1.5" y="3.5" width="13" height="10" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10.5 8.5h1.5M1.5 6h10a1 1 0 0 0 1-1V3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      {connecting ? t("wallet.connecting") : t("wallet.connect")}
    </button>
  );
}
