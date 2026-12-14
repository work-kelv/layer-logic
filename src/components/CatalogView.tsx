import { useMemo, useRef, useState } from "react";
import { DATASET_NOTE } from "../data/garments";
import { importRecords } from "../domain/catalog";
import { CODE_INFO, type FunctionCode, type Garment } from "../domain/types";
import { tagProduct } from "../tagger/tagger";
import { TagChip } from "./TagChip";

interface Props {
  garments: Garment[];
  userCount: number;
  onImport: (gs: Garment[]) => void;
  onClearUser: () => void;
  onSendToBuilder: (g: Garment) => void;
}

const CODES: FunctionCode[] = ["B", "F", "D", "S", "H"];

export function CatalogView({ garments, userCount, onImport, onClearUser, onSendToBuilder }: Props) {
  const [brand, setBrand] = useState("all");
  const [codes, setCodes] = useState<Set<FunctionCode>>(new Set(CODES));
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const brands = useMemo(() => [...new Set(garments.map((g) => g.brand))].sort(), [garments]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return garments
      .filter((g) => (brand === "all" || g.brand === brand) && codes.has(g.code) && (!q || `${g.brand} ${g.name} ${g.description}`.toLowerCase().includes(q)))
      .map((g) => ({ g, auto: tagProduct({ title: g.name, description: g.description, specs: g.specs }) }));
  }, [garments, brand, codes, query]);

  const agreement = useMemo(() => {
    const tagged = rows.filter((r) => r.auto.code);
    const sameCode = tagged.filter((r) => r.auto.code === r.g.code);
    const within1 = sameCode.filter((r) => Math.abs((r.auto.warmth ?? 0) - r.g.warmth) <= 1);
    return { n: rows.length, sameCode: sameCode.length, within1: within1.length };
  }, [rows]);

  const toggleCode = (c: FunctionCode) =>
    setCodes((prev) => {
      const next = new Set(prev);
      if (next.has(c)) next.delete(c);
      else next.add(c);
      return next.size ? next : new Set(CODES);
    });

  const onFile = async (file: File) => {
    try {
      const { garments: gs, skipped } = importRecords(JSON.parse(await file.text()));
      onImport(gs);
      setMessage(`Imported ${gs.length} garments${skipped ? `, skipped ${skipped} that could not be tagged` : ""}.`);
    } catch (e) {
      setMessage(`Import failed: ${(e as Error).message}`);
    }
  };

  return (
    <div className="catalog">
      <section className="panel">
        <div className="catalog-head">
          <div>
            <h2>Catalog</h2>
            <p className="muted">{DATASET_NOTE}</p>
          </div>
          <div className="catalog-actions">
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
            <button className="chip-button" onClick={() => fileRef.current?.click()}>Import JSON…</button>
            {userCount > 0 && <button className="chip-button" onClick={onClearUser}>Remove {userCount} imported/custom</button>}
          </div>
        </div>
        {message && <p className="notice">{message}</p>}

        <div className="filters">
          <label className="field inline">
            <span>Brand</span>
            <select value={brand} onChange={(e) => setBrand(e.target.value)}>
              <option value="all">All brands ({brands.length})</option>
              {brands.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </label>
          <div className="segmented" role="group" aria-label="Function codes">
            {CODES.map((c) => (
              <button key={c} aria-pressed={codes.has(c)} className={codes.has(c) ? "on" : ""} onClick={() => toggleCode(c)} title={CODE_INFO[c].name}>
                {c}
              </button>
            ))}
          </div>
          <label className="field inline grow">
            <span className="sr-only">Search</span>
            <input type="search" placeholder="Search name or description…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>

        <p className="muted small">
          Auto-tagger agreement on the {agreement.n} shown: same function code on {agreement.sameCode}, and within ±1 point on {agreement.within1}.
          Disagreements are worth reading: usually the description lacks weight or fill data.
        </p>

        <div className="table-wrap">
          <table className="catalog-table">
            <thead>
              <tr>
                <th>Brand</th>
                <th>Garment</th>
                <th>Editorial</th>
                <th>Auto-tag</th>
                <th>Description</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ g, auto }) => {
                const agrees = auto.code === g.code && Math.abs((auto.warmth ?? 0) - g.warmth) <= 1;
                return (
                  <tr key={g.id}>
                    <td className="c-brand">{g.brand}</td>
                    <td className="c-name">
                      {g.name}
                      {g.source !== "starter" && <span className="badge">{g.source}</span>}
                    </td>
                    <td className="c-edit" data-label="Editorial"><TagChip code={g.code} warmth={g.warmth} /></td>
                    <td className="c-auto" data-label="Auto-tag">
                      {auto.code && auto.warmth ? <TagChip code={auto.code} warmth={auto.warmth} muted /> : <span className="muted">—</span>}
                      <span className={agrees ? "agree" : "disagree"} title={agrees ? "Agrees with editorial tag" : "Differs from editorial tag"}>
                        {agrees ? " ✓" : " ≠"}
                      </span>
                      <span className="muted small"> {auto.confidence}</span>
                    </td>
                    <td className="desc c-desc">{g.description}</td>
                    <td className="c-act"><button className="chip-button" onClick={() => onSendToBuilder(g)}>Use in builder</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
