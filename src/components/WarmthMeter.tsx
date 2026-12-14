import { useState } from "react";
import type { Evaluation } from "../domain/scoring";

const SLOT_NAMES = { base: "Base", insulator: "Insulator", shell: "Shell" } as const;

/** Round up to a "nice" axis maximum so the bar uses the available width. */
function niceMax(...values: number[]): number {
  const v = Math.max(10, ...values) * 1.15;
  return Math.ceil(v / 5) * 5;
}

/**
 * Stacked horizontal bar: effective points per layer, points lost to conditions, and a marker at the
 * estimated requirement. The marker's label sits in its own row above the track, clamped inside the
 * figure so it never collides with the legend or overflows. The breakdown table is the table view.
 */
export function WarmthMeter({ evaluation }: { evaluation: Evaluation }) {
  const [hover, setHover] = useState<string | null>(null);
  const lost = Math.max(0, Math.round((evaluation.raw - evaluation.effective) * 10) / 10);
  const max = niceMax(evaluation.required, evaluation.raw);
  const pctN = (v: number) => (v / max) * 100;
  const pct = (v: number) => `${pctN(v)}%`;

  const segments = [
    ...evaluation.layers
      .filter((l) => l.effective > 0)
      .map((l) => ({
        key: `${l.slot}-${l.index}`,
        cls: `seg seg-${l.slot}`,
        value: l.effective,
        tip: `${SLOT_NAMES[l.slot]}${l.index ? " (2nd)" : ""}: ${l.effective} pts${l.raw !== l.effective ? ` of ${l.raw}` : ""} · ${l.pick.label}`,
      })),
    ...(lost > 0 ? [{ key: "lost", cls: "seg seg-lost", value: lost, tip: `Lost to conditions: ${lost} pts (wind, moisture, compression, stacking)` }] : []),
  ];
  const ticks = Array.from({ length: max / 5 + 1 }, (_, i) => i * 5);
  const active = segments.find((s) => s.key === hover);
  const markerPct = pctN(evaluation.required);
  const labelAlign = markerPct < 10 ? "start" : markerPct > 90 ? "end" : "center";

  return (
    <figure className="meter" aria-label={`Effective ${evaluation.effective} points against an estimated ${evaluation.required} needed`}>
      <div className="meter-legend" aria-hidden>
        <span><i className="sw seg-base" />Base</span>
        <span><i className="sw seg-insulator" />Insulator</span>
        <span><i className="sw seg-shell" />Shell</span>
        {lost > 0 && <span><i className="sw seg-lost" />Lost to conditions</span>}
        <span><i className="sw sw-marker" />Estimated need</span>
      </div>
      <div className="meter-marker-row" aria-hidden>
        <span className={`meter-marker-label align-${labelAlign}`} style={{ left: pct(evaluation.required) }}>
          need {evaluation.required}
        </span>
      </div>
      <div className="meter-track" onMouseLeave={() => setHover(null)}>
        {segments.map((s) => (
          <div
            key={s.key}
            className={s.cls + (hover && hover !== s.key ? " dim" : "")}
            style={{ width: pct(s.value) }}
            onMouseEnter={() => setHover(s.key)}
            onClick={() => setHover((h) => (h === s.key ? null : s.key))}
            onFocus={() => setHover(s.key)}
            onBlur={() => setHover(null)}
            tabIndex={0}
            aria-label={s.tip}
          >
            {pctN(s.value) >= 6 && <span className="seg-label">{s.value}</span>}
          </div>
        ))}
        <div className="meter-marker" style={{ left: pct(evaluation.required) }} />
      </div>
      <div className="meter-axis" aria-hidden>
        {ticks.map((t) => (
          <span key={t} style={{ left: pct(t) }} className={t === 0 ? "first" : t === max ? "last" : ""}>{t}</span>
        ))}
      </div>
      <div className="meter-tip" role="status">{active ? active.tip : "Hover or tap a segment for details"}</div>
    </figure>
  );
}
