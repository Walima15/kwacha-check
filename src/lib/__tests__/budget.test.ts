import { describe, expect, it } from "vitest";
import {
  GRANT_TOTAL_USD,
  KPI_TARGETS,
  MILESTONES,
  SCALE_DOWN_ORDER,
  UPDATE_LOG,
  grantLineTotal,
  milestoneLineTotal,
} from "../budget";

describe("submitted grant budget", () => {
  it("totals USD 7,500 across three $2,500 milestones", () => {
    expect(GRANT_TOTAL_USD).toBe(7500);
    expect(MILESTONES).toHaveLength(3);
    expect(MILESTONES.map((m) => m.usd)).toEqual([2500, 2500, 2500]);
    expect(grantLineTotal()).toBe(7500);
  });

  it("keeps each milestone's line items equal to the milestone total", () => {
    for (const m of MILESTONES) expect(milestoneLineTotal(m)).toBe(m.usd);
  });

  it("uses the exact submitted line items", () => {
    expect(MILESTONES[0].lines.map((l) => l.usd)).toEqual([1900, 200, 400]);
    expect(MILESTONES[1].lines.map((l) => l.usd)).toEqual([1700, 500, 300]);
    expect(MILESTONES[2].lines.map((l) => l.usd)).toEqual([1200, 600, 500, 200]);
  });

  it("states KPI targets and scale-down order without claiming results", () => {
    expect(KPI_TARGETS.map((k) => k.target)).toEqual([10, 5]);
    expect(SCALE_DOWN_ORDER).toEqual(["M1", "M3", "M2"]);
    expect(UPDATE_LOG.some((u) => u.shippedEarly && /receipt/i.test(u.title + u.detail))).toBe(true);
    expect(UPDATE_LOG.some((u) => /No real mainnet/.test(u.detail))).toBe(true);
    expect(UPDATE_LOG.some((u) => /No sellers have been onboarded/.test(u.detail))).toBe(true);
  });
});
