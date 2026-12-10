"use client";

/**
 * POS-style amount display: every digit is a vertical strip of 0–9 that rolls
 * to the right figure. Commas/dots are static glyphs. Purely visual; the real
 * value lives in the (visually hidden) input.
 */
const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function RollingAmount({ text, muted }: { text: string; muted?: boolean }) {
  const chars = text.split("");
  return (
    <span className={`inline-flex items-baseline leading-none ${muted ? "text-fg-4" : "text-fg"}`} aria-hidden="true">
      {chars.map((ch, i) => {
        const key = `${chars.length - i}`; // anchor from the right so digits slide naturally
        if (!/\d/.test(ch)) {
          return (
            <span key={key + ch} className="inline-block px-[0.02em] text-fg-3">
              {ch}
            </span>
          );
        }
        const d = Number(ch);
        return (
          <span key={key} className="relative inline-block h-[1em] overflow-hidden align-baseline">
            <span
              className="flex flex-col transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
              style={{ transform: `translateY(-${d * 10}%)` }}
            >
              {DIGITS.map((g) => (
                <span key={g} className="block h-[1em] text-center">
                  {g}
                </span>
              ))}
            </span>
            {/* invisible sizer keeps width = widest digit */}
            <span className="invisible absolute">8</span>
          </span>
        );
      })}
    </span>
  );
}

/** "1250.5" -> "1,250.5" while preserving a trailing "." or typed decimals. */
export function groupTyped(raw: string): string {
  const cleaned = raw.replace(/,/g, "");
  if (!cleaned) return "";
  const [int, dec] = cleaned.split(".");
  const grouped = (int || "0").replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return dec !== undefined ? `${grouped}.${dec}` : grouped;
}
