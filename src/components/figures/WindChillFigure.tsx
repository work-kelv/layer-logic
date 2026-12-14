import { useRef, useState } from "react";
import { windChill } from "../../domain/scoring";
import { Fig } from "./common";

const TEMPS = [5, -5, -15, -25];
const SERIES = ["seq-1", "seq-2", "seq-3", "seq-4"]; // one hue, light → dark as it gets colder
const W0 = 60, W1 = 560, Y0 = 20, Y1 = 250;
const WIND_MAX = 60, T_MAX = 10, T_MIN = -50;
const FROSTBITE = -28;
const fmt = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `${n}`);
const x = (w: number) => W0 + (w / WIND_MAX) * (W1 - W0);
const y = (t: number) => Y0 + ((T_MAX - t) / (T_MAX - T_MIN)) * (Y1 - Y0);

function path(t: number) {
  const pts: string[] = [];
  // The index is defined from 4.8 km/h; start at 5 so the formula boundary doesn't draw a false cliff.
  for (let w = 5; w <= WIND_MAX; w += 1) pts.push(`${x(w).toFixed(1)},${y(windChill(t, w)).toFixed(1)}`);
  return `M${pts.join(" L")}`;
}

/** Wind chill vs wind speed for four air temperatures, with a hover crosshair. */
export function WindChillFigure() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoverW, setHoverW] = useState<number | null>(null);

  const onMove = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    const vx = ((e.clientX - r.left) / r.width) * 640;
    const w = Math.round(((vx - W0) / (W1 - W0)) * WIND_MAX);
    setHoverW(w >= 5 && w <= WIND_MAX ? w : null);
  };

  return (
    <Fig
      title="Wind chill: how cold exposed skin feels"
      caption={<>North American wind chill index, defined from about 5 km/h of wind (below that it equals the air temperature). The shaded band marks where frostbite on exposed skin becomes a risk within minutes (about −28 and below).</>}
    >
      <svg ref={svgRef} viewBox="0 0 640 280" role="img" aria-label="Line chart of wind chill against wind speed for 5, −5, −15 and −25 °C" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={(e) => e.pointerType === "mouse" && setHoverW(null)} className="fig-touch">
        <rect x={W0} y={y(FROSTBITE)} width={W1 - W0} height={Y1 - y(FROSTBITE)} className="fig-danger" />
        <text x={W0 + 8} y={Y1 - 8} className="fig-small">frostbite risk zone</text>
        {[10, 0, -10, -20, -30, -40, -50].map((t) => (
          <g key={t}>
            <line x1={W0} y1={y(t)} x2={W1} y2={y(t)} className="fig-grid" />
            <text x={W0 - 8} y={y(t) + 4} className="fig-small" textAnchor="end">{fmt(t)}°</text>
          </g>
        ))}
        {[0, 10, 20, 30, 40, 50, 60].map((w) => (
          <text key={w} x={x(w)} y={Y1 + 16} className="fig-small" textAnchor="middle">{w}</text>
        ))}
        <text x={(W0 + W1) / 2} y={Y1 + 30} className="fig-small" textAnchor="middle">wind speed (km/h)</text>
        {TEMPS.map((t, i) => (
          <g key={t}>
            <path d={path(t)} className={`fig-series ${SERIES[i]}`} />
            <text x={W1 + 8} y={y(windChill(t, WIND_MAX)) + 4} className="fig-label">{fmt(t)} °C air</text>
          </g>
        ))}
        {hoverW !== null && (
          <g pointerEvents="none">
            <line x1={x(hoverW)} y1={Y0} x2={x(hoverW)} y2={Y1} className="fig-crosshair" />
            {TEMPS.map((t, i) => (
              <circle key={t} cx={x(hoverW)} cy={y(windChill(t, hoverW))} r={4.5} className={`fig-marker ${SERIES[i]}`} />
            ))}
          </g>
        )}
      </svg>
      <div className="fig-tip" role="status">
        {hoverW !== null
          ? `At ${hoverW} km/h: ${TEMPS.map((t) => `${fmt(t)} °C feels like ${fmt(Math.round(windChill(t, hoverW)))} °C`).join(" · ")}`
          : "Hover or tap the chart to read values at any wind speed."}
      </div>
    </Fig>
  );
}
