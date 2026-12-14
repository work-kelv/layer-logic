import { useState } from "react";
import { compressionFactor } from "../../domain/scoring";
import type { Fit } from "../../domain/types";
import { Fig, scatter } from "./common";

const FULL = 120;
const BASE_Y = 175;

/** Interactive: how shell fit (and a second insulator inside) squashes a puffy, using the builder's factors. */
export function CompressionFigure() {
  const [fit, setFit] = useState<Fit>("trim");
  const [stacked, setStacked] = useState(false);
  const f = compressionFactor(fit, stacked ? 2 : 1);
  const h = FULL * f;
  const xs = scatter(40, 300, 1, 3);
  const ys = scatter(40, 1, 1, 13);

  return (
    <Fig wide={false} title="Try it: shell fit over an 8D puffy" caption="The same factors the Outfit Builder applies. A second insulator under the shell crowds the space, so it counts as one fit step tighter.">
      <div className="fig-controls">
        <div className="segmented" role="radiogroup" aria-label="Shell fit">
          {(["roomy", "regular", "trim"] as Fit[]).map((v) => (
            <button key={v} role="radio" aria-checked={fit === v} className={fit === v ? "on" : ""} onClick={() => setFit(v)}>
              {v[0].toUpperCase() + v.slice(1)} shell
            </button>
          ))}
        </div>
        <label className="fig-check">
          <input type="checkbox" checked={stacked} onChange={(e) => setStacked(e.target.checked)} /> fleece under the puffy too
        </label>
      </div>
      <div className="comp-body">
      <svg viewBox="0 0 400 200" className="comp-svg" role="img" aria-label={`Puffy keeps ${Math.round(f * 100)}% of its warmth`}>
        <g transform="translate(20 0)">
          <rect x={0} y={BASE_Y} width={300} height={12} className="fig-skin" rx={2} />
          {stacked && <rect x={0} y={BASE_Y - 16} width={300} height={16} className="fig-ins-soft fig-outline" />}
          <rect x={0} y={BASE_Y - (stacked ? 16 : 0) - h} width={300} height={h} className="fig-ins-soft" rx={4} />
          {xs.map(([px], i) => (
            <circle key={i} cx={8 + px * 0.95} cy={BASE_Y - (stacked ? 16 : 0) - 6 - ys[i][1] * (h - 12)} r={4} className="fig-ins" />
          ))}
          <rect x={-6} y={BASE_Y - (stacked ? 16 : 0) - h - 8} width={312} height={8} className="fig-shell" rx={3} />
          <line x1={-14} y1={BASE_Y - (stacked ? 16 : 0) - FULL - 8} x2={320} y2={BASE_Y - (stacked ? 16 : 0) - FULL - 8} className="fig-grid dashed" />
          <text x={322} y={BASE_Y - (stacked ? 16 : 0) - FULL - 4} className="fig-small">full loft</text>
        </g>
      </svg>
      <div className="comp-readout" aria-live="polite">
        <div className="comp-big">{Math.round(f * 100)}%</div>
        <div><strong>of the puffy's warmth kept</strong></div>
        <div className="muted small">8D counts as {Math.round(8 * f * 10) / 10} points</div>
      </div>
      </div>
    </Fig>
  );
}
