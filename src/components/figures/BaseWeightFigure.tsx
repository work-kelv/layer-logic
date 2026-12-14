import { DEFAULT_RULES } from "../../tagger/rules";
import { Fig } from "./common";

const numeric = DEFAULT_RULES.warmth.B.numeric;
const thresholds: [number, number][] = numeric?.kind === "gsm" ? numeric.thresholds : [];
const MIN = 100;
const MAX = 320;
const x = (g: number) => 40 + ((Math.min(g, MAX) - MIN) / (MAX - MIN)) * 560;
const RAMP = ["seq-1", "seq-2", "seq-3", "seq-4"];

/** Fabric weight → base-layer points, read directly from the auto-tagger's rules so they never drift apart. */
export function BaseWeightFigure() {
  let from = MIN;
  const bands = thresholds.map(([limit, pts], i) => {
    const band = { from, to: Math.min(limit, MAX), pts, cls: RAMP[i] ?? RAMP[RAMP.length - 1] };
    from = limit;
    return band;
  });
  return (
    <Fig title="Fabric weight → base-layer points" caption="These are the thresholds the auto-tagger uses (tagger/rules.json). Brushed or grid interiors add a point on top.">
      <svg viewBox="0 0 640 130" role="img" aria-label="Scale from fabric weight in grams per square metre to warmth points">
        {bands.map((b) => (
          <g key={b.pts}>
            <rect x={x(b.from) + 1} y={40} width={Math.max(0, x(b.to) - x(b.from) - 2)} height={30} rx={3} className={b.cls} />
            <text x={(x(b.from) + x(b.to)) / 2} y={30} className="fig-label" textAnchor="middle">{b.pts}B</text>
          </g>
        ))}
        {[100, 150, 200, 250, 300].map((g) => (
          <g key={g}>
            <line x1={x(g)} y1={72} x2={x(g)} y2={78} className="fig-grid" />
            <text x={x(g)} y={92} className="fig-small" textAnchor="middle">{g}</text>
          </g>
        ))}
        <text x={320} y={112} className="fig-small" textAnchor="middle">fabric weight (g/m²) · lightweight ≈ 150 · midweight ≈ 200 · heavyweight 250+</text>
      </svg>
    </Fig>
  );
}
