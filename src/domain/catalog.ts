import { tagProduct } from "../tagger/tagger";
import type { FunctionCode, Garment } from "./types";

const CODES = new Set<FunctionCode>(["B", "F", "D", "S", "H"]);

/**
 * Normalize imported records into Garments. Accepts the output of either CLI:
 *  - Python: { title, brand, description, specs, code, warmth, ... }
 *  - TypeScript: { title|name, ..., tagResult: { code, warmth } }
 *  - or raw { title, description, specs }, which is tagged here.
 * Records that cannot be tagged are skipped and counted.
 */
export function importRecords(data: unknown): { garments: Garment[]; skipped: number } {
  if (!Array.isArray(data)) throw new Error("Expected a JSON array of products.");
  const garments: Garment[] = [];
  let skipped = 0;
  data.forEach((raw, i) => {
    if (!raw || typeof raw !== "object") return void skipped++;
    const r = raw as Record<string, unknown>;
    const name = String(r.title ?? r.name ?? "").trim();
    const description = typeof r.description === "string" ? r.description : "";
    const specs = Array.isArray(r.specs) ? r.specs.map(String) : [];
    const tr = (r.tagResult ?? {}) as Record<string, unknown>;
    let code = (r.code ?? tr.code) as FunctionCode | null | undefined;
    let warmth = (r.warmth ?? tr.warmth) as number | null | undefined;
    if (!code || !warmth) {
      const t = tagProduct({ title: name, description, specs });
      code = t.code;
      warmth = t.warmth;
    }
    if (!name || !code || !CODES.has(code) || !warmth) return void skipped++;
    garments.push({
      id: `import--${String(r.id ?? i)}`,
      brand: String(r.brand ?? "") || "Imported",
      name,
      code,
      warmth: Math.max(1, Math.min(10, Math.round(warmth))),
      description,
      specs,
      insulation: code === "D" ? (/synthetic|primaloft|coreloft|thermoball/i.test(`${name} ${description}`) ? "synthetic" : "down") : undefined,
      source: "import",
    });
  });
  return { garments, skipped };
}
