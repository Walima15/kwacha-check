"use client";

import { useRef } from "react";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"] as const;

/** Apply one keypad press to the raw amount string (max 9 integer digits, 2 decimals). */
export function applyKey(raw: string, key: string): string {
  const s = raw.replace(/,/g, "");
  if (key === "back") return s.slice(0, -1);
  if (key === "clear") return "";
  if (key === ".") return s.includes(".") ? s : `${s || "0"}.`;
  const [int, dec] = s.split(".");
  if (dec !== undefined) return dec.length >= 2 ? s : s + key;
  if (int === "0") return key;
  if (int.length >= 9) return s;
  return s + key;
}

export function Keypad({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);

  const press = (k: string) => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(6);
    onChange(applyKey(value, k));
  };

  return (
    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Number pad">
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => press(k)}
          onPointerDown={() => {
            if (k === "back") hold.current = setTimeout(() => onChange(""), 550);
          }}
          onPointerUp={() => hold.current && clearTimeout(hold.current)}
          onPointerLeave={() => hold.current && clearTimeout(hold.current)}
          aria-label={k === "back" ? "Delete (hold to clear)" : k === "." ? "Decimal point" : k}
          className="group relative h-[54px] select-none rounded-2xl text-[22px] font-medium text-fg transition active:scale-[0.97] active:bg-surface-3 hover:bg-surface-2"
        >
          <span className="font-display num">
            {k === "back" ? (
              <svg className="mx-auto" width="26" height="20" viewBox="0 0 26 20" fill="none" aria-hidden="true">
                <path d="M8.5 2h14A1.5 1.5 0 0 1 24 3.5v13a1.5 1.5 0 0 1-1.5 1.5h-14L2 10l6.5-8Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                <path d="m12.5 7 6 6m0-6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            ) : (
              k
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
