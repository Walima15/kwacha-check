import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DEFAULT_LOCALE, DRAFT_LOCALES, isDraftLocale, missingKeys, resolveLocale, translate } from "../i18n";
import { en } from "../i18n/en";

describe("locale resolution", () => {
  it("defaults to English", () => {
    expect(DEFAULT_LOCALE).toBe("en");
    expect(resolveLocale(undefined)).toBe("en");
    expect(resolveLocale("")).toBe("en");
    expect(resolveLocale("fr")).toBe("en");
  });
  it("accepts Bemba and Nyanja", () => {
    expect(resolveLocale("bem")).toBe("bem");
    expect(resolveLocale("NYA")).toBe("nya");
  });
});

describe("dictionaries", () => {
  it("covers every English key in the draft locales", () => {
    expect(missingKeys("bem")).toEqual([]);
    expect(missingKeys("nya")).toEqual([]);
    expect(Object.keys(en).length).toBeGreaterThan(80);
  });
  it("marks Bemba and Nyanja as drafts pending native-speaker review", () => {
    expect(DRAFT_LOCALES).toEqual(["bem", "nya"]);
    expect(isDraftLocale("en")).toBe(false);
    expect(isDraftLocale("bem")).toBe(true);
    const bem = readFileSync(resolve(__dirname, "../i18n/bem.ts"), "utf8");
    const nya = readFileSync(resolve(__dirname, "../i18n/nya.ts"), "utf8");
    expect(bem).toMatch(/DRAFT Bemba/);
    expect(bem).toMatch(/native speakers/);
    expect(nya).toMatch(/DRAFT Nyanja/);
    expect(nya).toMatch(/native speakers/);
  });
  it("interpolates variables", () => {
    expect(translate("en", "quote.ago", { n: 12 })).toBe("12s ago");
    expect(translate("bem", "history.empty", { network: "Devnet" })).toContain("Devnet");
  });
});
