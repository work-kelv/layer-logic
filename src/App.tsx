import { useEffect, useMemo, useRef, useState } from "react";
import { BuilderView, type PickState } from "./components/BuilderView";
import { CatalogView } from "./components/CatalogView";
import { EncyclopediaView } from "./components/EncyclopediaView";
import { SourcesView } from "./components/SourcesView";
import { TaggerView } from "./components/TaggerView";
import { STARTER_GARMENTS } from "./data/garments";
import type { Garment, Slot } from "./domain/types";
import { CODE_INFO } from "./domain/types";

const TABS = [
  { id: "encyclopedia", label: "Encyclopedia" },
  { id: "builder", label: "Outfit Builder" },
  { id: "catalog", label: "Catalog" },
  { id: "tagger", label: "Auto-Tagger" },
  { id: "sources", label: "Data Sources" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const STORAGE_KEY = "layer-logic:user-garments:v1";

function loadUserGarments(): Garment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Garment[]) : [];
  } catch {
    return [];
  }
}

const tabFromHash = (): TabId => {
  const [tab] = window.location.hash.replace(/^#\/?/, "").split("/");
  return (TABS.find((t) => t.id === tab)?.id ?? "encyclopedia") as TabId;
};

export function App() {
  const [tab, setTab] = useState<TabId>(tabFromHash);
  const [userGarments, setUserGarments] = useState<Garment[]>(loadUserGarments);
  const [picks, setPicks] = useState<Record<Slot, PickState[]>>({
    base: [{ kind: "garment", id: "uniqlo--heattech-extra-warm-crew-neck-t-shirt" }],
    insulator: [{ kind: "garment", id: "the-north-face--100-glacier-quarter-zip" }],
    shell: [],
  });

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userGarments));
  }, [userGarments]);

  // On phones the tab bar scrolls sideways: keep the active tab visible.
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    // Scroll only the tab strip (scrollIntoView would also pan the page itself).
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>(".tab.active");
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    const left = active.offsetLeft - nav.offsetLeft;
    if (left < nav.scrollLeft || left + active.offsetWidth > nav.scrollLeft + nav.clientWidth) {
      nav.scrollTo({ left: left - 8, behavior: "smooth" });
    }
  }, [tab]);

  const garments = useMemo(() => [...STARTER_GARMENTS, ...userGarments], [userGarments]);
  const go = (id: TabId) => {
    window.location.hash = `/${id}`;
    setTab(id);
    window.scrollTo({ top: 0 });
  };

  const addGarments = (gs: Garment[]) =>
    setUserGarments((prev) => {
      const ids = new Set(gs.map((g) => g.id));
      return [...prev.filter((g) => !ids.has(g.id)), ...gs];
    });

  const sendToBuilder = (g: Garment) => {
    setPicks((p) => ({ ...p, [CODE_INFO[g.code].slot]: [{ kind: "garment", id: g.id }] }));
    go("builder");
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="brandmark">
          <img className="logo" src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" aria-hidden />
          <div>
            <h1>Layer Logic</h1>
            <p className="tagline">Winter layering encyclopedia &amp; outfit rating explorer</p>
          </div>
        </div>
        <nav className="tabs" aria-label="Sections" ref={navRef}>
          {TABS.map((t) => (
            <button key={t.id} className={t.id === tab ? "tab active" : "tab"} aria-current={t.id === tab ? "page" : undefined} onClick={() => go(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="app-main">
        {tab === "builder" && <BuilderView garments={garments} picks={picks} setPicks={setPicks} onOpenEntry={(id) => (window.location.hash = `/encyclopedia/${id}`)} />}
        {tab === "encyclopedia" && <EncyclopediaView />}
        {tab === "catalog" && (
          <CatalogView garments={garments} onImport={addGarments} onClearUser={() => setUserGarments([])} userCount={userGarments.length} onSendToBuilder={sendToBuilder} />
        )}
        {tab === "tagger" && <TaggerView onAdd={(g) => { addGarments([g]); go("catalog"); }} />}
        {tab === "sources" && <SourcesView />}
      </main>

      <footer className="app-footer">
        Warmth points are a starting estimate, not literal degrees. Wind, moisture, fit, activity and your own cold tolerance all shift what you need.
      </footer>
    </div>
  );
}
