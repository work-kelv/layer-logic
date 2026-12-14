import { describe, expect, it } from "vitest";
import fixtures from "../../tagger/fixtures/products.json";
import { tagProduct } from "./tagger";

interface Fixture {
  id: string;
  title: string;
  description?: string;
  specs?: string[];
  expected: { code: string | null; warmth: number | null; confidence: string; flags: string[]; excluded: boolean };
}

describe("shared fixtures (parity with tagger/python/tests/test_tagger.py)", () => {
  for (const f of fixtures as Fixture[]) {
    it(f.id, () => {
      const r = tagProduct(f);
      expect(r.code).toBe(f.expected.code);
      expect(r.warmth).toBe(f.expected.warmth);
      expect(r.confidence).toBe(f.expected.confidence);
      expect(r.flags).toEqual(f.expected.flags);
      expect(r.excluded !== undefined).toBe(f.expected.excluded);
    });
  }
});

describe("tagger behaviour", () => {
  it("does not treat fill power alone as quantity", () => {
    const r = tagProduct({ title: "Down Jacket", specs: ["850 fill power"] });
    expect(r.code).toBe("D");
    expect(r.warmth).toBe(6);
    expect(r.evidence.some((e) => e.note.includes("quality, not quantity"))).toBe(true);
  });

  it("uses fill weight × fill power when both are present", () => {
    const r = tagProduct({ title: "Down Hoody", specs: ["800 fill", "Fill weight: 180 g"] });
    expect(r.warmth).toBe(7);
    expect(r.evidence.find((e) => e.effect === "set")?.note).toContain("240 g");
  });

  it("clamps warmth to 1..10", () => {
    expect(tagProduct({ title: "Expedition Down Parka", specs: ["900 fill power", "Fill weight: 600 g"] }).warmth).toBe(10);
    expect(tagProduct({ title: "Ultralight packable wind shell" }).warmth).toBe(1);
  });

  it("weights title matches above description matches", () => {
    const r = tagProduct({ title: "Fleece Jacket", description: "Pairs well under a softshell." });
    expect(r.code).toBe("F");
  });
});
