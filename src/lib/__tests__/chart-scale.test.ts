import { describe, expect, it } from "vitest";
import { countAxis } from "@/lib/chart-scale";

describe("countAxis", () => {
  it.each([
    [23, 30, [0, 10, 20, 30]],
    [7, 8, [0, 2, 4, 6, 8]],
    [4, 4, [0, 1, 2, 3, 4]],
    [100, 100, [0, 50, 100]],
    [1, 1, [0, 1]],
    [0, 1, [0, 1]],
  ])("max %i → top %i", (max, top, ticks) => {
    const axis = countAxis(max);
    expect(axis.top).toBe(top);
    expect(axis.ticks).toEqual(ticks);
  });

  it("always covers the max with whole-number ticks and at most ~6 intervals", () => {
    for (let max = 1; max <= 5000; max += 7) {
      const { top, ticks } = countAxis(max);
      expect(top).toBeGreaterThanOrEqual(max);
      expect(ticks.every(Number.isInteger)).toBe(true);
      expect(ticks.length).toBeLessThanOrEqual(7);
      expect(top / max).toBeLessThan(2.6);
    }
  });
});
