import { useState } from "react";
import { evaluateOutfit, type Conditions, type Outfit, type SlotPick } from "../../domain/scoring";
import { Fig } from "./common";

const F: SlotPick = { code: "F", warmth: 4, label: "4F fleece" };
const S: SlotPick = { code: "S", warmth: 2, label: "2S softshell" };
const CONFIGS: { id: string; label: string; outfit: Outfit; layers: ("F" | "S")[] }[] = [
  { id: "one", label: "One fleece (4F)", outfit: { base: [], insulator: [F], shell: [] }, layers: ["F"] },
  { id: "two", label: "Two fleeces (4F + 4F)", outfit: { base: [], insulator: [F, F], shell: [] }, layers: ["F", "F"] },
  { id: "shell", label: "Fleece + softshell (4F + 2S)", outfit: { base: [], insulator: [F], shell: [S] }, layers: ["F", "S"] },
];
const MAX_POINTS = 8;

/** Mini cross-section: skin, layers, and wind either reaching the skin or stopping at the shell. */
function CrossSection({ layers, wind }: { layers: ("F" | "S")[]; wind: number }) {
  const shelled = layers.includes("S");
  let x = 12;
  const rects = layers.map((l, j) => {
    const w = l === "F" ? 18 : 7;
    const r = <rect key={j} x={x} y={2} width={w} height={26} className={l === "F" ? "fig-ins-soft fig-outline" : "fig-shell"} />;
    x += w + 4;
    return r;
  });
  return (
    <svg viewBox="0 0 110 30" className="fig-mini" aria-hidden>
      <rect x={0} y={2} width={9} height={26} className="fig-skin" />
      {rects}
      {wind >= 8 && (
        <>
          <line x1={108} y1={15} x2={shelled ? x + 1 : 11} y2={15} className="fig-stroke" />
          <path d={`M${shelled ? x + 1 : 11},15 l7,-4 v8 z`} className="fig-fill" />
        </>
      )}
    </svg>
  );
}

/** Interactive: the builder's own wind model applied to one fleece, two fleeces, and fleece + shell. */
export function WindFleeceFigure() {
  const [wind, setWind] = useState(35);
  const c: Conditions = { tempC: 0, windKmh: wind, precip: "none", humidity: "normal", activity: "city-walk", tolerance: "average" };
  const rows = CONFIGS.map((cfg) => ({ ...cfg, ev: evaluateOutfit(cfg.outfit, c) }));
  const pct = (v: number) => `${(v / MAX_POINTS) * 100}%`;

  return (
    <Fig
      wide={false}
      title="Try it: wind vs stacked fleece"
      caption="Uses the same rules as the Outfit Builder. Two fleeces have the most raw points, but in a real wind a single fleece under a light shell keeps more of its warmth."
    >
      <label className="field fig-control">
        <span>Wind <strong>{wind} km/h</strong></span>
        <input type="range" min={0} max={60} value={wind} onChange={(e) => setWind(Number(e.target.value))} />
      </label>
      <div className="wf-rows" aria-live="polite">
        {rows.map((r) => (
          <div key={r.id} className="wf-row">
            <div className="wf-label">{r.label}</div>
            <CrossSection layers={r.layers} wind={wind} />
            <div className="wf-bar" aria-hidden>
              <div className="wf-raw" style={{ width: pct(r.ev.raw) }} />
              <div className="wf-eff" style={{ width: pct(r.ev.effective) }} />
            </div>
            <div className="wf-value">
              <strong>{r.ev.effective}</strong> <span className="muted">of {r.ev.raw} pts</span>
            </div>
          </div>
        ))}
      </div>
      <div className="fig-legend">
        <span><i className="sw seg-insulator" />effective points</span>
        <span><i className="sw sw-raw" />raw points on the tag</span>
      </div>
    </Fig>
  );
}
