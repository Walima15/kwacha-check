import { Suspense } from "react";
import { SharedReceiptView } from "@/components/SharedReceiptView";

export default function ReceiptPage() {
  return (
    <Suspense fallback={<p className="p-8 text-center text-fg-3">Loading receipt…</p>}>
      <SharedReceiptView />
    </Suspense>
  );
}
