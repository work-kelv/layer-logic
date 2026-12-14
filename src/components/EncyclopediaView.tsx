import { useEffect, useState } from "react";
import { ENTRIES, type Entry } from "../content/encyclopedia";
import { FIGURES, type FigureId } from "./figures";

function FigureBlock({ id }: { id: FigureId }) {
  const Component = FIGURES[id];
  return <Component />;
}

const idFromHash = () => window.location.hash.replace(/^#\/?/, "").split("/")[1] ?? ENTRIES[0].id;

export function EncyclopediaView() {
  const [id, setId] = useState(idFromHash);
  useEffect(() => {
    const onHash = () => setId(idFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const entry = ENTRIES.find((e) => e.id === id) ?? ENTRIES[0];
  const open = (next: string) => (window.location.hash = `/encyclopedia/${next}`);
  const groups = [...new Set(ENTRIES.map((e) => e.group))];

  return (
    <div className="encyclopedia">
      <nav className="panel toc" aria-label="Encyclopedia entries">
        {groups.map((g) => (
          <div key={g}>
            <h3>{g}</h3>
            <ul>
              {ENTRIES.filter((e) => e.group === g).map((e) => (
                <li key={e.id}>
                  <button className={e.id === entry.id ? "toc-link active" : "toc-link"} onClick={() => open(e.id)}>
                    {e.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <article className="panel article">
        <EntryBody entry={entry} />
        {entry.related.length > 0 && (
          <footer className="related">
            <span className="muted">Related:</span>
            {entry.related.map((r) => {
              const e = ENTRIES.find((x) => x.id === r);
              return e ? <button key={r} className="chip-button" onClick={() => open(r)}>{e.title}</button> : null;
            })}
          </footer>
        )}
      </article>
    </div>
  );
}

function EntryBody({ entry }: { entry: Entry }) {
  return (
    <>
      <p className="eyebrow">{entry.group}</p>
      <h2>{entry.title}</h2>
      <p className="lede">{entry.summary}</p>
      {entry.sections.map((s, i) => (
        <section key={i}>
          {s.heading && <h3>{s.heading}</h3>}
          {s.paragraphs?.map((p, j) => <p key={j}>{p}</p>)}
          {s.figure && <FigureBlock id={s.figure} />}
          {s.bullets && (
            <ul>
              {s.bullets.map((b, j) => <li key={j}>{b}</li>)}
            </ul>
          )}
          {s.table && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>{s.table.columns.map((c, j) => <th key={j}>{c}</th>)}</tr>
                </thead>
                <tbody>
                  {s.table.rows.map((r, j) => (
                    <tr key={j}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
    </>
  );
}
