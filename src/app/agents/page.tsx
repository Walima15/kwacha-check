import { Providers } from "@/components/Providers";
import { AgentsView } from "@/components/AgentsView";

export const metadata = {
  title: "Kwacha Check agents · Quote, prepare, verify",
  description:
    "Agent commerce network for Zambian sellers. Quote kwacha in USDC, prepare a checkout a human must approve, and verify receipts.",
};

export default function AgentsPage() {
  return (
    <Providers>
      <AgentsView />
    </Providers>
  );
}
