import { describe, expect, it } from "vitest";
import { evaluateOutfit, requiredPoints, suggestOutfits, windChill, type Conditions, type Outfit, type SlotPick } from "./scoring";
import type { FunctionCode } from "./types";
import { STARTER_GARMENTS, BRANDS } from "../data/garments";

const base: Conditions = { tempC: 0, windKmh: 0, precip: "none", humidity: "normal", activity: "city-walk", tolerance: "average" };
const pick = (code: FunctionCode, warmth: number, extra: Partial<SlotPick> = {}): SlotPick => ({ code, warmth, label: `${warmth}${code}`, ...extra });

describe("wind chill", () => {
  it("matches the published index", () => {
    expect(windChill(-5, 30)).toBeCloseTo(-13.0, 0);
    expect(windChill(-20, 20)).toBeCloseTo(-30.5, 0);
  });
  it("is undefined above 10 °C or below 4.8 km/h", () => {
    expect(windChill(12, 40)).toBe(12);
    expect(windChill(-10, 3)).toBe(-10);
  });
});

describe("required points", () => {
  it("rises with cold, wind and inactivity", () => {
    const calm = requiredPoints(base);
    expect(requiredPoints({ ...base, windKmh: 30 })).toBeGreaterThan(calm);
    expect(requiredPoints({ ...base, activity: "standing" })).toBeGreaterThan(calm);
    expect(requiredPoints({ ...base, activity: "ski-touring" })).toBeLessThan(calm);
    expect(requiredPoints({ ...base, tolerance: "runs-cold" })).toBe(calm + 2);
  });
  it("is zero on a warm day", () => {
    expect(requiredPoints({ ...base, tempC: 20 })).toBe(0);
  });
});

const o = (base: SlotPick[], insulator: SlotPick[], shell: SlotPick[]): Outfit => ({ base, insulator, shell });

describe("evaluateOutfit", () => {
  it("sums the slots in calm, dry conditions", () => {
    const e = evaluateOutfit(o([pick("B", 3)], [pick("F", 4)], [pick("S", 3)]), base);
    expect(e.raw).toBe(10);
    expect(e.effective).toBe(10);
  });

  it("penalises unshelled fleece in wind and recommends a shell", () => {
    const e = evaluateOutfit(o([pick("B", 3)], [pick("F", 5)], []), { ...base, windKmh: 40 });
    expect(e.slots[1].effective).toBe(2.5);
    expect(e.warnings.map((w) => w.id)).toContain("wind-strip");
  });

  it("penalises down compressed under a trim shell, not a roomy one", () => {
    const outfit = o([], [pick("D", 8, { insulation: "down" })], [pick("H", 2, { fit: "trim" })]);
    expect(evaluateOutfit(outfit, base).slots[1].effective).toBe(5.6);
    expect(evaluateOutfit(outfit, base, { shellFit: "roomy" }).slots[1].effective).toBe(8);
    expect(evaluateOutfit(outfit, base).warnings.map((w) => w.id)).toContain("compression");
  });

  it("wets out down in rain without a hardshell", () => {
    const e = evaluateOutfit(o([], [pick("D", 6, { insulation: "down" })], [pick("S", 2)]), { ...base, precip: "rain" });
    // ×0.85 regular-fit compression under the shell, then ×0.5 for wet down
    expect(e.slots[1].effective).toBe(2.6);
    expect(e.warnings.map((w) => w.id)).toEqual(expect.arrayContaining(["wet-insulation", "softshell-rain"]));
  });
});

describe("stacked layers", () => {
  it("counts a second base layer at half value", () => {
    const e = evaluateOutfit(o([pick("B", 4), pick("B", 2)], [], []), base);
    expect(e.slots[0].effective).toBe(5);
  });

  it("fleece under a puffy under a roomy shell: diminishing returns only", () => {
    const e = evaluateOutfit(o([pick("B", 3)], [pick("F", 4), pick("D", 6)], [pick("H", 2, { fit: "roomy" })]), base);
    // roomy steps one tighter with two insulators → ×0.85; outer insulator ×0.9
    expect(e.layers.map((l) => l.effective)).toEqual([3, 4, 4.6, 2]);
    expect(e.layers).toHaveLength(4);
  });

  it("flags two fleeces in the wind, and the stack gains little", () => {
    const one = evaluateOutfit(o([], [pick("F", 4)], []), { ...base, windKmh: 40 });
    const two = evaluateOutfit(o([], [pick("F", 4), pick("F", 4)], []), { ...base, windKmh: 40 });
    const shelled = evaluateOutfit(o([], [pick("F", 4)], [pick("S", 2)]), { ...base, windKmh: 40 });
    expect(two.warnings.map((w) => w.id)).toContain("stacked-fleece");
    expect(shelled.effective).toBeGreaterThan(two.effective);
    expect(two.effective - one.effective).toBeLessThan(2);
  });

  it("ignores garments beyond slot capacity", () => {
    const e = evaluateOutfit(o([], [], [pick("H", 2), pick("S", 3)]), base);
    expect(e.raw).toBe(2);
  });

  it("lets a cold snowboard day reach the estimate with 4 layers", () => {
    const c: Conditions = { ...base, tempC: -15, windKmh: 20, precip: "snow", activity: "resort-ski" };
    const s = suggestOutfits(STARTER_GARMENTS, c);
    expect(s[0].evaluation.verdict.id).toBe("dialed");
    expect(s.some((x) => x.evaluation.layers.length >= 4)).toBe(true);
  });

  it("expects a waterproof hardshell on the slopes", () => {
    const c: Conditions = { ...base, tempC: -5, windKmh: 10, precip: "none", activity: "resort-ski" };
    const soft = evaluateOutfit(o([pick("B", 2)], [pick("F", 4)], [pick("S", 2)]), c);
    const hard = evaluateOutfit(o([pick("B", 2)], [pick("F", 4)], [pick("H", 2)]), c);
    const none = evaluateOutfit(o([pick("B", 2)], [pick("F", 4)], []), c);
    expect(soft.warnings.map((w) => w.id)).toContain("softshell-slopes");
    expect(none.warnings.find((w) => w.id === "no-shell-slopes")?.severity).toBe("serious");
    expect(hard.warnings.map((w) => w.id)).not.toContain("softshell-slopes");
    expect(hard.effective).toBeGreaterThan(soft.effective);
    // The same softshell is fine for city walking.
    const city = evaluateOutfit(o([pick("B", 2)], [pick("F", 4)], [pick("S", 2)]), { ...c, activity: "city-walk" });
    expect(city.warnings.map((w) => w.id)).not.toContain("softshell-slopes");
    for (const x of suggestOutfits(STARTER_GARMENTS, c)) {
      expect(x.outfit.shell[0]?.code).toBe("H");
    }
  });

  it("tells ski tourers to pack a hardshell when climbing in a softshell", () => {
    const c: Conditions = { ...base, tempC: -5, windKmh: 10, activity: "ski-touring" };
    const e = evaluateOutfit(o([pick("B", 2)], [], [pick("S", 2)]), c);
    expect(e.warnings.find((w) => w.id === "pack-hardshell")?.severity).toBe("info");
  });

  it("produces suggestions from the catalog", () => {
    const s = suggestOutfits(STARTER_GARMENTS, { ...base, tempC: -10, windKmh: 25 });
    expect(s).toHaveLength(3);
    expect(s[0].evaluation.verdict.id).toBe("dialed");
    for (const x of s) expect(x.evaluation.verdict.id).not.toBe("too-cold");
  });
});

describe("starter dataset", () => {
  it("covers 10 brands with valid tags", () => {
    expect(BRANDS).toHaveLength(10);
    for (const g of STARTER_GARMENTS) {
      expect(g.warmth).toBeGreaterThanOrEqual(1);
      expect(g.warmth).toBeLessThanOrEqual(10);
    }
    expect(new Set(STARTER_GARMENTS.map((g) => g.id)).size).toBe(STARTER_GARMENTS.length);
  });
});
