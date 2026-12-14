import { useState } from "react";
import { STARTER_GARMENTS } from "../../data/garments";
import { CODE_INFO, type FunctionCode } from "../../domain/types";
import { Fig } from "./common";

const CODES: FunctionCode[] = ["B", "F", "D", "S", "H"];
const X0 = 150;
const STEP = 50;
const ROW = 38;

/** Dot plot of the starter catalog: how many garments sit at each warmth point, per function code. */
export function PointsScaleFigure() {
  const [hover, setHover] = useState<string | null>(null);
  const cells = new Map<string, string[]>();
  for (const g of STARTER_GARMENTS) {
    const k = `${g.code}${g.warmth}`;
    cells.set(k, [...(cells.get(k) ?? []), `${g.brand} ${g.name}`]);
  }
  const active = hover ? cells.get(hover) : null;

  return (
    <Fig title="Where the starter catalog sits on the 1–10 scale" caption="Bubble area = number of garments. Shells cluster low because their job is protection, not insulation. Hover or tap a bubble to list the garments.">
      <svg viewBox="0 0 660 240" role="img" aria-label="Dot plot of catalog garments by function code and warmth points">
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i}>
            <line x1={X0 + i * STEP} y1={14} x2={X0 + i * STEP} y2={14 + ROW * 5} className="fig-grid" />
            <text x={X0 + i * STEP} y={14 + ROW * 5 + 18} className="fig-small" textAnchor="middle">{i + 1}</text>
          </g>
        ))}
        <text x={X0 + 4.5 * STEP} y={236} className="fig-small" textAnchor="middle">warmth points →</text>
        {CODES.map((code, r) => {
          const y = 14 + ROW * r + ROW / 2;
          return (
            <g key={code}>
              <text x={8} y={y + 4} className="fig-label">{code} · {CODE_INFO[code].name.split(" /")[0]}</text>
              {Array.from({ length: 10 }, (_, i) => {
                const k = `${code}${i + 1}`;
                const n = cells.get(k)?.length ?? 0;
                if (!n) return null;
                return (
                  <g key={k} onMouseEnter={() => setHover(k)} onMouseLeave={() => setHover(null)} onClick={() => setHover((h) => (h === k ? null : k))} className="fig-hit">
                    <circle cx={X0 + i * STEP} cy={y} r={16} fill="transparent" />
                    <circle cx={X0 + i * STEP} cy={y} r={4 + Math.sqrt(n) * 4.5} className={`fig-${CODE_INFO[code].slot === "base" ? "base" : CODE_INFO[code].slot === "insulator" ? "ins" : "shell"} fig-dot${hover && hover !== k ? " dim" : ""}`} />
                    {n > 1 && <text x={X0 + i * STEP} y={y + 4} className="fig-dot-label" textAnchor="middle">{n}</text>}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <div className="fig-tip" role="status">
        {active ? `${hover!.slice(1)}${hover![0]}: ${active.join(" · ")}` : "Hover or tap a bubble for the garments at that tag."}
      </div>
    </Fig>
  );
}
