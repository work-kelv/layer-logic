import { useState } from "react";
import { evaluateOutfit, type Conditions, type Outfit, type SlotPick } from "../../domain/scoring";
import { ArrowMarker, Fig, useSvgId } from "./common";

const F: SlotPick = { code: "F", warmth: 4, label: "4F fleece" };
const S: SlotPick = { code: "S", warmth: 2, label: "2S softshell" };
const CONFIGS: { id: string; label: string; outfit: Outfit; layers: ("F" | "S")[] }[] = [
  { id: "one", label: "One fleece (4F)", outfit: { base: [], insulator: [F], shell: [] }, layers: ["F"] },
  { id: "two", label: "Two fleeces (4F + 4F)", outfit: { base: [], insulator: [F, F], shell: [] }, layers: ["F", "F"] },
  { id: "shell", label: "Fleece + softshell (4F + 2S)", outfit: { base: [], insulator: [F], shell: [S] }, layers: ["F", "S"] },
];
const SCALE = 26; // px per point

/** Interactive: the builder's own wind model applied to one fleece, two fleeces, and fleece + shell. */
export function WindFleeceFigure() {
  const [wind, setWind] = useState(35);
  const arrow = useSvgId("arrow");
  const c: Conditions = { tempC: 0, windKmh: wind, precip: "none", humidity: "normal", activity: "city-walk", tolerance: "average" };
  const rows = CONFIGS.map((cfg) => ({ ...cfg, ev: evaluateOutfit(cfg.outfit, c) }));

  return (
    <Fig
      title="Try it: wind vs stacked fleece"
      caption="Uses the same rules as the Outfit Builder. Two fleeces have the most raw points, but in a real wind a single fleece under a light shell keeps more of its warmth."
    >
      <label className="field fig-control">
        <span>Wind <strong>{wind} km/h</strong></span>
        <input type="range" min={0} max={60} value={wind} onChange={(e) => setWind(Number(e.target.value))} />
      </label>
      <svg viewBox="0 0 640 200" role="img" aria-label={`Effective warmth at ${wind} km/h for three layering choices`}>
        <defs>
          <ArrowMarker id={arrow} />
        </defs>
        {rows.map((r, i) => {
          const y = 18 + i * 62;
          const shelled = r.layers.includes("S");
          return (
            <g key={r.id}>
              <text x={0} y={y + 4} className="fig-label">{r.label}</text>
              {/* mini cross-section */}
              <rect x={0} y={y + 14} width={10} height={30} className="fig-skin" />
              {r.layers.map((l, j) => (
                <rect key={j} x={14 + j * 24} y={y + 14} width={l === "F" ? 20 : 8} height={30} className={l === "F" ? "fig-ins-soft fig-outline" : "fig-shell"} />
              ))}
              {wind >= 8 && (
                <line x1={120} y1={y + 29} x2={shelled ? 14 + 24 + 10 : 12} y2={y + 29} className="fig-stroke" markerEnd={`url(#${arrow})`} />
              )}
              {/* bar: raw (outline) vs effective (fill) */}
              <rect x={150} y={y + 16} width={r.ev.raw * SCALE} height={26} className="fig-raw" rx={3} />
              <rect x={150} y={y + 16} width={r.ev.effective * SCALE} height={26} className="fig-ins" rx={3} />
              <text x={150 + Math.max(r.ev.raw, r.ev.effective) * SCALE + 8} y={y + 34} className="fig-label">
                {r.ev.effective} of {r.ev.raw} pts
              </text>
            </g>
          );
        })}
      </svg>
      <div className="fig-legend">
        <span><i className="sw seg-insulator" />effective points</span>
        <span><i className="sw sw-raw" />raw points on the tag</span>
      </div>
    </Fig>
  );
}
