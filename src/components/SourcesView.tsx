import { SOURCES } from "../content/sources";

export function SourcesView() {
  return (
    <div className="sources">
      <section className="panel">
        <h2>Data sources &amp; ingestion</h2>
        <p>
          The auto-tagger ships in two matching implementations, TypeScript (<code>src/tagger/</code>) and Python (<code>tagger/python/</code>). Both
          read the same <code>tagger/rules.json</code>. The Python package includes adapters for the sources below. Download each dataset yourself,
          run the CLI, then load the resulting JSON in <strong>Catalog → Import JSON</strong>.
        </p>
        <pre className="code">{`cd tagger/python
python -m layer_tagger.cli tag ../fixtures/products.json --summary
python -m unittest discover -s tests`}</pre>
      </section>
      {SOURCES.map((s) => (
        <section key={s.id} className="panel source">
          <h3>{s.name}</h3>
          <ul className="links">
            {s.links.map((l) => (
              <li key={l.url}>
                {l.label}: <a href={l.url} target="_blank" rel="noreferrer noopener">{l.url}</a>
              </li>
            ))}
          </ul>
          <p>{s.provides}</p>
          <p className="muted">Adapter: <code>{s.adapter}</code></p>
          <pre className="code">{s.command}</pre>
          <ul className="caveats">
            {s.caveats.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
