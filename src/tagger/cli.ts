/**
 * Tag products from a JSON array or JSONL file using the TypeScript tagger.
 *
 *   npm run tag -- tagger/fixtures/products.input.json
 *   npm run tag -- my-products.jsonl --out tagged.json
 *
 * Each record needs `title` (or `name`); `description`, `specs` and `brand` are optional.
 * Output is an array of `{ ...record, tagResult }`, which the Catalog view can import.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { tagProduct } from "./tagger";

function readRecords(path: string): Record<string, unknown>[] {
  const text = readFileSync(path, "utf8").replace(/^\uFEFF/, "");
  const trimmed = text.trimStart();
  if (trimmed.startsWith("[")) return JSON.parse(trimmed);
  return text.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
}

const args = process.argv.slice(2);
const input = args.find((a) => !a.startsWith("--"));
const outIdx = args.indexOf("--out");
const out = outIdx >= 0 ? args[outIdx + 1] : undefined;
const brief = args.includes("--brief");
if (!input) {
  console.error("usage: npm run tag -- <products.json|.jsonl> [--out tagged.json] [--brief]");
  process.exit(1);
}

const tagged: (Record<string, unknown> & { tagResult: ReturnType<typeof tagProduct> })[] = readRecords(input).map((r) => {
  const tagResult = tagProduct({
    title: String(r.title ?? r.name ?? ""),
    description: typeof r.description === "string" ? r.description : undefined,
    specs: Array.isArray(r.specs) ? r.specs.map(String) : undefined,
    brand: typeof r.brand === "string" ? r.brand : undefined,
  });
  return { ...r, tagResult };
});

if (out) {
  writeFileSync(out, JSON.stringify(tagged, null, 2));
  console.log(`tagged ${tagged.length} records -> ${out}`);
} else if (brief) {
  for (const t of tagged) {
    const r = t.tagResult;
    console.log(`${String(t.id ?? t.title).padEnd(22)} ${String(r.tag ?? "—").padEnd(4)} ${r.confidence.padEnd(6)} ${r.flags.join(",")} ${r.excluded ?? ""}`);
  }
} else {
  console.log(JSON.stringify(tagged, null, 2));
}
