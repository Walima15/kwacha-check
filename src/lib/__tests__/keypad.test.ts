import { describe, expect, it } from "vitest";
import { applyKey } from "../../components/ui/Keypad";
import { groupTyped } from "../../components/ui/RollingAmount";

describe("keypad", () => {
  it("builds amounts and limits decimals to 2", () => {
    let v = "";
    for (const k of ["1", "2", "5", "0", ".", "5", "0", "9"]) v = applyKey(v, k);
    expect(v).toBe("1250.50");
  });
  it("replaces a leading zero, handles a first decimal point and backspace", () => {
    expect(applyKey("0", "7")).toBe("7");
    expect(applyKey("", ".")).toBe("0.");
    expect(applyKey("12.", ".")).toBe("12.");
    expect(applyKey("150", "back")).toBe("15");
  });
  it("groups typed values for display", () => {
    expect(groupTyped("1250.5")).toBe("1,250.5");
    expect(groupTyped("1000000")).toBe("1,000,000");
    expect(groupTyped("12.")).toBe("12.");
    expect(groupTyped("")).toBe("");
  });
});
