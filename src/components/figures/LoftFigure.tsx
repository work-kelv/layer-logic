import { ArrowMarker, Fig, scatter, useSvgId } from "./common";

const PANEL_W = 190;
const BASE_Y = 170;

function Panel({ x, height, title, note, wind = false, arrow }: { x: number; height: number; title: string; note: string; wind?: boolean; arrow: string }) {
  const xs = scatter(34, PANEL_W - 24, 1, 5);
  const ys = scatter(34, 1, height - 14, 9);
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x={0} y={BASE_Y} width={PANEL_W} height={10} className="fig-skin" rx={2} />
      <rect x={0} y={BASE_Y - height} width={PANEL_W} height={height} className="fig-ins-soft" rx={4} />
      {xs.map(([px], i) => (
        <circle key={i} cx={12 + px} cy={BASE_Y - 7 - ys[i][1]} r={4} className="fig-ins" />
      ))}
      {wind &&
        [BASE_Y - height + 18, BASE_Y - height / 2, BASE_Y - 16].map((y) => (
          <line key={y} x1={-6} y1={y} x2={PANEL_W + 4} y2={y} className="fig-stroke" markerEnd={`url(#${arrow})`} />
        ))}
      <text x={PANEL_W / 2} y={24} className="fig-label" textAnchor="middle">{title}</text>
      <text x={PANEL_W / 2} y={BASE_Y + 30} className="fig-small" textAnchor="middle">{note}</text>
    </g>
  );
}

export function LoftFigure() {
  const arrow = useSvgId("arrow");
  return (
    <Fig title="Same insulation, three outcomes" caption="Warmth tracks the thickness of still air. Squash it and you lose thickness. Let wind through and the air is no longer still.">
      <svg viewBox="0 0 640 210" role="img" aria-label="Three panels: lofted insulation, compressed insulation, and wind-flushed insulation">
        <defs>
          <ArrowMarker id={arrow} />
        </defs>
        <Panel x={15} height={120} title="Lofted" note="thick, still air → warm" arrow={arrow} />
        <Panel x={225} height={44} title="Compressed" note="same fill, thin → much less warm" arrow={arrow} />
        <Panel x={435} height={120} title="Wind-flushed" note="thick, but air keeps moving" wind arrow={arrow} />
      </svg>
    </Fig>
  );
}
