import { Fig, Person } from "./common";

export function ExtremitiesFigure() {
  const spots: [number, number, string, number, "start" | "end"][] = [
    [320, 92, "head, face & ears", 400, "start"],
    [284, 178, "hands", 200, "end"],
    [356, 178, "", 0, "start"],
    [308, 252, "feet", 200, "end"],
    [332, 252, "", 0, "start"],
  ];
  return (
    <Fig title="What the slot model leaves out" caption="The slots describe your torso. Extremities lose heat fast and are the first to suffer: cover them separately with a hat, gloves or mitts, and warm socks and boots.">
      <svg viewBox="0 0 640 270" role="img" aria-label="Figure highlighting head, hands and feet">
        <Person x={320} y={172} scale={1} />
        <rect x={290} y={112} width={60} height={70} rx={10} className="fig-torso" />
        <text x={400} y={154} className="fig-label">torso: base + insulator + shell</text>
        <line x1={352} y1={150} x2={396} y2={150} className="fig-grid" />
        {spots.map(([cx, cy, label, lx, anchor], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r={14} className="fig-hotspot" />
            {label && (
              <>
                <line x1={anchor === "end" ? cx - 16 : cx + 16} y1={cy} x2={lx + (anchor === "end" ? 6 : -6)} y2={cy} className="fig-grid" />
                <text x={lx} y={cy + 4} className="fig-label" textAnchor={anchor}>{label}</text>
              </>
            )}
          </g>
        ))}
      </svg>
    </Fig>
  );
}
