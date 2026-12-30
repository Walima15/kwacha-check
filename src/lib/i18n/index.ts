import { bem } from "./bem";
import { en, type MessageKey, type Messages } from "./en";
import { nya } from "./nya";

export type { MessageKey, Messages };
export type Locale = "en" | "bem" | "nya";

export const LOCALES: { id: Locale; native: string; draft: boolean }[] = [
  { id: "en", native: "English", draft: false },
  { id: "bem", native: "Bemba", draft: true },
  { id: "nya", native: "Nyanja", draft: true },
];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_KEY = "kwacha-check:locale";

/** Bemba and Nyanja dictionaries are drafts pending native-speaker review. */
export const DRAFT_LOCALES: Locale[] = ["bem", "nya"];

const TABLES: Record<Locale, Messages> = { en, bem, nya };

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "bem" || value === "nya";
}

export function resolveLocale(raw: string | null | undefined): Locale {
  const v = raw?.trim().toLowerCase();
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

export function isDraftLocale(locale: Locale): boolean {
  return DRAFT_LOCALES.includes(locale);
}

export function messagesFor(locale: Locale): Messages {
  return TABLES[locale] ?? en;
}

export function translate(locale: Locale, key: MessageKey, vars?: Record<string, string | number>): string {
  const table = messagesFor(locale);
  let text = table[key] || en[key] || key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export function missingKeys(locale: Locale): MessageKey[] {
  const table = messagesFor(locale);
  return (Object.keys(en) as MessageKey[]).filter((key) => !table[key]);
}
