import { useMemo, useState } from "react";
import fixtures from "../../tagger/fixtures/products.json";
import { CODE_INFO, type FunctionCode, type Garment } from "../domain/types";
import { tagProduct } from "../tagger/tagger";
import { TagChip } from "./TagChip";

interface Fixture { id: string; title: string; description?: string; specs?: string[] }
const EXAMPLES = (fixtures as Fixture[]).slice(0, 17);
const CODES: FunctionCode[] = ["B", "F", "D", "S", "H"];

export function TaggerView({ onAdd }: { onAdd: (g: Garment) => void }) {
  const [title, setTitle] = useState("Alpine Down Hoody");
  const [description, setDescription] = useState("Warm, light down hoody for belays.");
  const [specs, setSpecs] = useState("800-fill goose down\nFill weight: 180 g");
  const [brand, setBrand] = useState("");

  const result = useMemo(
    () => tagProduct({ title, description, specs: specs.split("\n").map((s) => s.trim()).filter(Boolean) }),
    [title, description, specs],
  );
  const maxScore = Math.max(1, ...CODES.map((c) => result.scores[c]));

  const load = (f: Fixture) => {
    setTitle(f.title);
    setDescription(f.description ?? "");
    setSpecs((f.specs ?? []).join("\n"));
  };

  const add = () => {
    if (!result.code || !result.warmth) return;
    onAdd({
      id: `custom--${Date.now()}`,
      brand: brand.trim() || "Custom",
      name: title,
      code: result.code,
      warmth: result.warmth,
      description,
      specs: specs.split("\n").filter(Boolean),
      insulation: result.code === "D" ? (/synthetic|primaloft|coreloft|thermoball/i.test(`${title} ${description} ${specs}`) ? "synthetic" : "down") : undefined,
      source: "custom",
    });
  };

  return (
    <div className="tagger">
      <section className="panel">
        <h2>Rule-based auto-tagger</h2>
        <p className="muted">
          Paste a product title, description and spec lines. The tagger scores keyword evidence for each function code, then sets warmth points from
          fabric weight, fill weight × fill power, synthetic g/m² or weight-class words. Rules live in <code>tagger/rules.json</code>.
        </p>
        <div className="examples">
          <span className="muted small">Fixtures:</span>
          {EXAMPLES.map((f) => (
            <button key={f.id} className="chip-button small" onClick={() => load(f)}>{f.title}</button>
          ))}
        </div>
        <label className="field">
          <span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="field">
          <span>Description</span>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label className="field">
          <span>Specs (one per line)</span>
          <textarea rows={3} value={specs} onChange={(e) => setSpecs(e.target.value)} />
        </label>
      </section>

      <section className="panel" aria-live="polite">
        <h2>Result</h2>
        {result.excluded ? (
          <p className="notice">Excluded: {result.excluded}</p>
        ) : result.code && result.warmth ? (
          <div className="tag-result">
            <TagChip code={result.code} warmth={result.warmth} />
            <div>
              <strong>{result.warmth} points · {CODE_INFO[result.code].name}</strong>
              <p className="muted">
                Confidence: <b>{result.confidence}</b>
                {result.flags.length > 0 && <> · flags: {result.flags.join(", ")}</>}
              </p>
            </div>
          </div>
        ) : (
          <p className="notice">No function-code evidence found. Generic words like “jacket” or “tee” aren't enough to tell a softshell from a puffy.</p>
        )}

        <h3>Function scores</h3>
        <table className="scores">
          <tbody>
            {CODES.map((c) => (
              <tr key={c}>
                <th scope="row">{c}</th>
                <td className="bar-cell">
                  <div className={`score-bar slot-${CODE_INFO[c].slot}`} style={{ width: `${(result.scores[c] / maxScore) * 100}%` }} />
                </td>
                <td className="num">{result.scores[c]}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3>Evidence</h3>
        {result.evidence.length === 0 ? (
          <p className="muted">None.</p>
        ) : (
          <ul className="evidence">
            {result.evidence.map((e, i) => (
              <li key={i}>
                <code>{e.match}</code> <span className="muted">→ {e.kind === "function" ? `${e.code} +${e.value} (${e.note})` : `${e.note} (${e.effect === "set" ? `= ${e.value} pts` : e.value >= 0 ? `+${e.value}` : e.value})`}</span>
              </li>
            ))}
          </ul>
        )}

        {result.code && (
          <div className="add-row">
            <label className="field inline">
              <span>Brand</span>
              <input value={brand} placeholder="Custom" onChange={(e) => setBrand(e.target.value)} />
            </label>
            <button className="chip-button" onClick={add}>Add to catalog</button>
          </div>
        )}
      </section>
    </div>
  );
}
