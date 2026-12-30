/** Field names must match public/__forms.html exactly so Netlify Forms can store submissions. */

export const PILOT_SIGNUP_FORM = "pilot-signup";
export const PILOT_FEEDBACK_FORM = "pilot-feedback";

export const PILOT_SIGNUP_FIELDS = ["name", "businessType", "area", "phone", "smartphone"] as const;
export const PILOT_FEEDBACK_FIELDS = ["name", "phone", "tried", "worked", "improve"] as const;

export const PILOT_URL = "https://kwacha-check-zm.netlify.app/pilot";

export function encodeNetlifyForm(data: FormData): string {
  const params = new URLSearchParams();
  data.forEach((value, key) => {
    if (typeof value === "string") params.append(key, value);
  });
  return params.toString();
}
