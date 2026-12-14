import { ArrowMarker, Fig, Person, useSvgId } from "./common";

export function HeatLossFigure() {
  const arrow = useSvgId("arrow");
  return (
    <Fig title="Five ways the body loses heat" caption="Shells stop convection, insulation slows conduction and radiation, and base layers manage evaporation. Respiration is mostly outside clothing's reach.">
      <svg viewBox="0 0 640 300" role="img" aria-label="Diagram of heat-loss mechanisms around a person">
        <defs>
          <ArrowMarker id={arrow} />
        </defs>
        <rect x={0} y={252} width={640} height={48} className="fig-ground" />
        <Person x={320} y={172} />

        {/* Convection: wind from the left */}
        {[118, 146, 174].map((y) => (
          <path key={y} d={`M40,${y} C140,${y - 10} 220,${y + 8} 282,${y}`} className="fig-stroke" fill="none" markerEnd={`url(#${arrow})`} />
        ))}
        <text x={40} y={100} className="fig-label">Convection</text>
        <text x={40} y={206} className="fig-small">moving air replaces</text>
        <text x={40} y={220} className="fig-small">your warm boundary layer</text>

        {/* Respiration */}
        <path d="M300,96 C280,90 262,80 248,72" className="fig-stroke dashed" fill="none" markerEnd={`url(#${arrow})`} />
        <circle cx={238} cy={68} r={7} className="fig-breath" />
        <circle cx={224} cy={62} r={5} className="fig-breath" />
        <text x={110} y={30} className="fig-label">Respiration</text>
        <text x={110} y={44} className="fig-small">warming and humidifying each breath</text>

        {/* Evaporation */}
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${372 + i * 14},${100 - i * 18} q4,-8 0,-14 q-4,6 0,14`} className="fig-drop" />
        ))}
        <line x1={378} y1={112} x2={410} y2={50} className="fig-stroke" markerEnd={`url(#${arrow})`} />
        <text x={420} y={36} className="fig-label">Evaporation</text>
        <text x={420} y={50} className="fig-small">sweat or rain drying on you</text>

        {/* Radiation */}
        {[132, 168].map((y) => (
          <path key={y} d={`M368,${y} q8,-8 16,0 t16,0 t16,0 t16,0 t16,0`} className="fig-stroke" fill="none" markerEnd={`url(#${arrow})`} />
        ))}
        <text x={460} y={146} className="fig-label">Radiation</text>
        <text x={460} y={160} className="fig-small">infrared heat leaving warm surfaces</text>

        {/* Conduction */}
        <line x1={346} y1={244} x2={346} y2={270} className="fig-stroke" markerEnd={`url(#${arrow})`} />
        <text x={362} y={272} className="fig-label">Conduction</text>
        <text x={362} y={290} className="fig-small">contact with cold ground, snow, wet fabric</text>
      </svg>
    </Fig>
  );
}
