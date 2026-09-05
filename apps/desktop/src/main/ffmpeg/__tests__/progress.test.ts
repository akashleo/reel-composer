import { describe, it, expect } from "vitest";
import { parseProgressLine, calculatePercent } from "../progress";

describe("parseProgressLine", () => {
  it("parses out_time_ms into current time", () => {
    const state = { currentTimeMs: 0 };
    const progress = parseProgressLine("out_time_ms=5283000", state);

    expect(progress.currentTimeMs).toBe(5283000);
    expect(state.currentTimeMs).toBe(5283000);
  });

  it("ignores lines without equals", () => {
    const state = { currentTimeMs: 1000 };
    const progress = parseProgressLine("some random log", state);

    expect(progress.currentTimeMs).toBe(1000);
  });
});

describe("calculatePercent", () => {
  it("calculates percent based on current time", () => {
    expect(calculatePercent(5000, 10000)).toBe(50);
  });

  it("clamps to 100", () => {
    expect(calculatePercent(12000, 10000)).toBe(100);
  });

  it("returns 0 when total duration is 0", () => {
    expect(calculatePercent(5000, 0)).toBe(0);
  });
});
