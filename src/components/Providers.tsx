"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { clientRpc, resolveDefaultNetwork, type Network } from "@/lib/solana";

const NetworkContext = createContext<{ network: Network; setNetwork: (n: Network) => void }>({
  network: resolveDefaultNetwork(),
  setNetwork: () => {},
});

export const useNetwork = () => useContext(NetworkContext);

export function Providers({ children }: { children: ReactNode }) {
  const [network, setNetwork] = useState<Network>(resolveDefaultNetwork());
  const endpoint = useMemo(() => clientRpc(network), [network]);
  // Phantom, Solflare, Backpack and other modern wallets register themselves via
  // the Wallet Standard, so no per-wallet adapters are needed.
  const wallets = useMemo(() => [], []);

  return (
    <NetworkContext.Provider value={{ network, setNetwork }}>
      <ConnectionProvider endpoint={endpoint} config={{ commitment: "confirmed" }}>
        <WalletProvider wallets={wallets} autoConnect>
          <WalletModalProvider>{children}</WalletModalProvider>
        </WalletProvider>
      </ConnectionProvider>
    </NetworkContext.Provider>
  );
}
