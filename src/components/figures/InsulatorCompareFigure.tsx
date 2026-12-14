import { Fig } from "./common";

const COLS = ["Fleece (F)", "Down (D)", "Synthetic (D)"];
const ROWS: [string, number[]][] = [
  ["Warmth for weight", [2, 5, 3]],
  ["Breathability", [5, 1, 3]],
  ["Wind resistance (alone)", [1, 3, 3]],
  ["Warmth when damp", [4, 1, 4]],
  ["Packability", [1, 5, 3]],
];

export function InsulatorCompareFigure() {
  return (
    <Fig title="Insulator trade-offs at a glance" caption="Relative, qualitative ratings (1–5) that summarise the table below. No insulator wins every row, which is why the choice depends on the activity.">
      <svg viewBox="0 0 600 220" role="img" aria-label="Dot-rating comparison of fleece, down and synthetic insulation">
        {COLS.map((c, i) => (
          <text key={c} x={290 + i * 110} y={22} className="fig-label" textAnchor="middle">{c}</text>
        ))}
        {ROWS.map(([label, vals], r) => {
          const y = 52 + r * 36;
          return (
            <g key={label}>
              <line x1={10} y1={y + 18} x2={590} y2={y + 18} className="fig-grid" />
              <text x={10} y={y + 4} className="fig-label">{label}</text>
              {vals.map((v, c) => (
                <g key={c}>
                  <title>{`${COLS[c]} · ${label}: ${v}/5`}</title>
                  {Array.from({ length: 5 }, (_, d) => (
                    <circle key={d} cx={290 + c * 110 - 32 + d * 16} cy={y} r={5.5} className={d < v ? "fig-ins" : "fig-empty-dot"} />
                  ))}
                </g>
              ))}
            </g>
          );
        })}
      </svg>
    </Fig>
  );
}
