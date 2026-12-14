import { ArrowMarker, Fig, useSvgId } from "./common";

const POINTS: { label: string; code: string; slot: "ins" | "shell"; x: number; y: number; dx?: number; anchor?: "start" | "end" }[] = [
  { label: "Fleece alone", code: "F", slot: "ins", x: 0.8, y: 9.4 },
  { label: "Wind shell", code: "S", slot: "shell", x: 3.6, y: 8.2 },
  { label: "Softshell", code: "S", slot: "shell", x: 5.4, y: 6.4 },
  { label: "Hardshell", code: "H", slot: "shell", x: 9.2, y: 3.2, anchor: "end", dx: -16 },
  { label: "Insulated hardshell", code: "H", slot: "shell", x: 9.4, y: 1.4, anchor: "end", dx: -16 },
];
const X = (v: number) => 70 + v * 52;
const Y = (v: number) => 230 - v * 21;

export function ShellMapFigure() {
  const arrow = useSvgId("arrow");
  return (
    <Fig title="Protection vs breathability" caption="Every step toward full weather protection costs breathability. The top-right corner (fully waterproof and fully breathable) doesn't exist yet, so pick the shell for the weather and vent the rest.">
      <svg viewBox="0 0 640 270" role="img" aria-label="Scatter of outer layers by weather protection and breathability">
        <defs>
          <ArrowMarker id={arrow} />
        </defs>
        <rect x={X(7)} y={Y(10)} width={X(10) - X(7)} height={Y(7) - Y(10)} className="fig-wish" rx={6} />
        <text x={X(8.5)} y={Y(8.6)} className="fig-small" textAnchor="middle">the wish zone</text>
        <line x1={X(0)} y1={Y(0)} x2={X(10.4)} y2={Y(0)} className="fig-stroke" markerEnd={`url(#${arrow})`} />
        <line x1={X(0)} y1={Y(0)} x2={X(0)} y2={Y(10.4)} className="fig-stroke" markerEnd={`url(#${arrow})`} />
        <text x={X(10)} y={Y(0) + 22} className="fig-small" textAnchor="end">wind &amp; water protection →</text>
        <text x={X(0) - 10} y={Y(10.2)} className="fig-small" textAnchor="end">breathes</text>
        <text x={X(0) - 10} y={Y(0)} className="fig-small" textAnchor="end">sealed</text>
        {POINTS.map((p) => (
          <g key={p.label}>
            <circle cx={X(p.x)} cy={Y(p.y)} r={11} className={`fig-${p.slot}`} />
            <text x={X(p.x)} y={Y(p.y) + 4} className="fig-dot-label" textAnchor="middle">{p.code}</text>
            <text x={X(p.x) + (p.dx ?? 16)} y={Y(p.y) + 4} className="fig-label" textAnchor={p.anchor ?? "start"}>{p.label}</text>
          </g>
        ))}
      </svg>
    </Fig>
  );
}
