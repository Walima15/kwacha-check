"use client";

import { useState, type FormEvent } from "react";
import { encodeNetlifyForm, PILOT_FEEDBACK_FORM, PILOT_SIGNUP_FORM } from "@/lib/pilot-forms";

async function submitNetlify(form: HTMLFormElement) {
  const res = await fetch("/__forms.html", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: encodeNetlifyForm(new FormData(form)),
  });
  if (!res.ok) throw new Error("Could not send the form");
}

export function PilotSignupForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    try {
      await submitNetlify(e.currentTarget);
      setStatus("ok");
      e.currentTarget.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <form name={PILOT_SIGNUP_FORM} method="POST" onSubmit={onSubmit} className="panel rounded-[28px] p-5 sm:p-6">
      <input type="hidden" name="form-name" value={PILOT_SIGNUP_FORM} />
      <p hidden>
        <label>
          Do not fill this <input name="bot-field" />
        </label>
      </p>
      <h2 className="font-display text-[18px] font-medium">Seller sign-up</h2>
      <p className="mt-2 text-[13.5px] text-fg-2">Free Lusaka pilot. No fee, no invented places. We will contact you on WhatsApp if a slot is open.</p>
      <Field label="Name" name="name" required />
      <Field label="Business type" name="businessType" placeholder="e.g. market stall, salon, shop" required />
      <Field label="Area" name="area" placeholder="e.g. Soweto Market, Kabwata" required />
      <Field label="Phone / WhatsApp" name="phone" type="tel" required />
      <fieldset className="mt-4">
        <legend className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-3">Do you have a smartphone?</legend>
        <div className="mt-2 flex gap-3">
          <label className="inline-flex min-h-[44px] items-center gap-2 text-[14px]">
            <input type="radio" name="smartphone" value="yes" required /> Yes
          </label>
          <label className="inline-flex min-h-[44px] items-center gap-2 text-[14px]">
            <input type="radio" name="smartphone" value="no" /> No
          </label>
        </div>
      </fieldset>
      <button
        type="submit"
        disabled={status === "sending"}
        className="sheen relative mt-5 flex h-12 w-full items-center justify-center overflow-hidden rounded-2xl bg-molten text-[15px] font-semibold text-void"
      >
        {status === "sending" ? "Sending…" : "Join the pilot list"}
      </button>
      {status === "ok" && <p className="mt-3 text-[13px] text-glacier">Received. This does not mean you are onboarded yet.</p>}
      {status === "error" && <p className="mt-3 text-[13px] text-danger">Could not send. Try again after the site is deployed with Netlify Forms enabled.</p>}
    </form>
  );
}

export function PilotFeedbackForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    try {
      await submitNetlify(e.currentTarget);
      setStatus("ok");
      e.currentTarget.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <form name={PILOT_FEEDBACK_FORM} method="POST" onSubmit={onSubmit} className="panel rounded-[28px] p-5 sm:p-6">
      <input type="hidden" name="form-name" value={PILOT_FEEDBACK_FORM} />
      <p hidden>
        <label>
          Do not fill this <input name="bot-field" />
        </label>
      </p>
      <h2 className="font-display text-[18px] font-medium">Seller feedback</h2>
      <p className="mt-2 text-[13.5px] text-fg-2">Only if you have already tried Kwacha Check. We will not publish a quote unless you ask us to.</p>
      <Field label="Name" name="name" required />
      <Field label="Phone / WhatsApp" name="phone" type="tel" required />
      <Field label="What did you try?" name="tried" required />
      <Area label="What worked?" name="worked" required />
      <Area label="What should we fix?" name="improve" required />
      <button
        type="submit"
        disabled={status === "sending"}
        className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl border border-hairline-2 bg-surface-2 text-[15px] font-semibold"
      >
        {status === "sending" ? "Sending…" : "Send feedback"}
      </button>
      {status === "ok" && <p className="mt-3 text-[13px] text-glacier">Thank you. Feedback is stored for the pilot log; nothing is published automatically.</p>}
      {status === "error" && <p className="mt-3 text-[13px] text-danger">Could not send. Try again after the site is deployed with Netlify Forms enabled.</p>}
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  placeholder,
  required,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="mt-4 block">
      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-3">{label}</span>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        className="mt-2 h-[52px] w-full rounded-2xl border border-hairline bg-void/50 px-4 text-[14px] text-fg outline-none focus:border-molten/60"
      />
    </label>
  );
}

function Area({ label, name, required }: { label: string; name: string; required?: boolean }) {
  return (
    <label className="mt-4 block">
      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-fg-3">{label}</span>
      <textarea
        name={name}
        required={required}
        rows={3}
        className="mt-2 w-full rounded-2xl border border-hairline bg-void/50 px-4 py-3 text-[14px] text-fg outline-none focus:border-molten/60"
      />
    </label>
  );
}
