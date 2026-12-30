import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PILOT_FEEDBACK_FIELDS, PILOT_FEEDBACK_FORM, PILOT_SIGNUP_FIELDS, PILOT_SIGNUP_FORM, PILOT_URL } from "../pilot-forms";

describe("Netlify pilot forms", () => {
  const html = readFileSync(resolve(__dirname, "../../../public/__forms.html"), "utf8");

  it("exposes static skeletons Netlify can detect", () => {
    expect(html).toContain(`name="${PILOT_SIGNUP_FORM}"`);
    expect(html).toContain(`name="${PILOT_FEEDBACK_FORM}"`);
    expect(html).toContain('data-netlify="true"');
    expect(html).toContain('netlify-honeypot="bot-field"');
  });

  it("lists every field the React forms submit", () => {
    for (const field of PILOT_SIGNUP_FIELDS) expect(html).toContain(`name="${field}"`);
    for (const field of PILOT_FEEDBACK_FIELDS) expect(html).toContain(`name="${field}"`);
  });

  it("points the flyer QR at the public pilot URL", () => {
    expect(PILOT_URL).toBe("https://kwacha-check-zm.netlify.app/pilot");
  });
});
