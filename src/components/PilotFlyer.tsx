"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { PILOT_URL } from "@/lib/pilot-forms";
import { Logo } from "./Logo";

export function PilotFlyer() {
  const [qr, setQr] = useState("");

  useEffect(() => {
    QRCode.toString(PILOT_URL, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#16140f", light: "#f4f1ea" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, []);

  return (
    <div className="flyer-page mx-auto min-h-dvh bg-void px-4 py-6 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] items-center justify-between">
        <Link href="/pilot" className="text-[13px] font-semibold text-fg-3">
          Back to pilot
        </Link>
        <button type="button" onClick={() => window.print()} className="rounded-full border border-hairline-2 px-4 py-2 text-[13px] font-semibold">
          Print A4
        </button>
      </div>

      <article className="flyer mx-auto flex min-h-[297mm] w-full max-w-[210mm] flex-col bg-paper px-10 py-10 text-paper-ink print:min-h-0 print:max-w-none">
        <div className="flex items-center gap-3">
          <Logo size={36} tone="ink" />
          <div>
            <p className="font-display text-[20px] font-semibold tracking-tight">Kwacha Check</p>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-paper-ink/55">Lusaka seller pilot · free</p>
          </div>
        </div>

        <h1 className="mt-8 font-display text-[32px] font-medium leading-tight tracking-[-0.03em]">
          Price it in kwacha.
          <br />
          Get paid in USDC.
        </h1>
        <p className="mt-4 max-w-[36rem] text-[15px] leading-relaxed text-paper-ink/80">
          A free pilot for Lusaka sellers. Type a price in ZMW, show a Solana Pay QR, and keep a receipt. You hold your own wallet. Kwacha Check does not take a cut and does not hold funds.
        </p>

        <ul className="mt-6 space-y-2 text-[14.5px] leading-relaxed">
          <li>Works on a phone. Practise first on Devnet with free test USDC.</li>
          <li>Target: 10 sellers onboarded, 5 still active at week 8. Those are targets, not results.</li>
          <li>Scan the code or open the link to join the list. No seller is signed up until you send the form.</li>
        </ul>

        <div className="mt-8 flex flex-wrap items-end gap-6">
          <div className="rounded-2xl bg-white p-3 shadow-sm">
            {qr ? (
              <div className="h-40 w-40 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} aria-label="QR code to the pilot page" />
            ) : (
              <div className="h-40 w-40 animate-pulse rounded-xl bg-neutral-200" />
            )}
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-paper-ink/55">Join the pilot</p>
            <p className="mt-1 font-mono text-[13px]">{PILOT_URL}</p>
            <p className="mt-3 text-[13px] text-paper-ink/70">Questions: use the form on that page. Do not send wallet seed phrases to anyone.</p>
          </div>
        </div>

        <p className="mt-auto pt-10 font-mono text-[11px] text-paper-ink/50">MIT-licensed checkout · kwacha-check-zm.netlify.app · print on A4</p>
      </article>
    </div>
  );
}
