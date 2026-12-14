import { ACTIVITIES } from "../../domain/scoring";
import { Fig } from "./common";

const X0 = 210;
const PX = 36; // px per MET

/** Metabolic output range per activity (data from the builder's ACTIVITIES table). */
export function ActivityFigure() {
  return (
    <Fig title="How much heat you make" caption="Approximate metabolic rate in METs (1 MET ≈ resting). Resort skiing swings between a chairlift and a run, so dress for the low end and vent at the high end.">
      <svg viewBox="0 0 640 250" role="img" aria-label="Range bars of metabolic rate by activity">
        {Array.from({ length: 11 }, (_, m) => (
          <g key={m}>
            <line x1={X0 + m * PX} y1={8} x2={X0 + m * PX} y2={212} className="fig-grid" />
            <text x={X0 + m * PX} y={228} className="fig-small" textAnchor="middle">{m}</text>
          </g>
        ))}
        <text x={X0 + 5 * PX} y={246} className="fig-small" textAnchor="middle">METs (heat output) →</text>
        {ACTIVITIES.map((a, i) => {
          const y = 14 + i * 34;
          const [lo, hi] = a.metRange;
          return (
            <g key={a.id}>
              <title>{`${a.label}: ${a.met} METs, required points ${a.requiredOffset >= 0 ? "+" : ""}${a.requiredOffset}${a.extraWindKmh ? `, +${a.extraWindKmh} km/h airflow` : ""}`}</title>
              <text x={0} y={y + 16} className="fig-label">{a.label.split(" / ")[0]}</text>
              <rect x={X0 + lo * PX} y={y + 4} width={Math.max(8, (hi - lo) * PX)} height={18} rx={4} className="fig-accent" />
              <text x={X0 + hi * PX + 10} y={y + 17} className="fig-small">
                need {a.requiredOffset === 0 ? "±" : a.requiredOffset > 0 ? "+" : "−"}{Math.abs(a.requiredOffset)}{a.extraWindKmh ? ` · +${a.extraWindKmh} km/h wind` : ""}
              </text>
            </g>
          );
        })}
      </svg>
    </Fig>
  );
}
