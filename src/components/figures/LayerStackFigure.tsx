import { ArrowMarker, Fig, scatter, useSvgId } from "./common";

/** Cross-section from skin to the outside air: what each slot does (mode "layers") or how moisture moves ("moisture"). */
export function LayerStackFigure({ mode = "layers" }: { mode?: "layers" | "moisture" }) {
  const arrow = useSvgId("arrow");
  const pockets = scatter(46, 92, 140, 11);
  const top = 46;
  const bottom = 196;
  return (
    <Fig
      title={mode === "layers" ? "Cross-section: what each slot does" : "Moisture: sweat out, rain kept out"}
      caption={
        mode === "layers"
          ? "Inner to outer: the base moves sweat, the insulator holds still air, and the shell stops wind and water before they reach the insulation."
          : "Sweat vapour has to escape through every layer. A hardshell keeps rain out, but it also slows the vapour, which is why you vent before you sweat."
      }
    >
      <svg viewBox="0 0 640 240" role="img" aria-label={mode === "layers" ? "Layer cross-section diagram" : "Moisture transport diagram"}>
        <defs>
          <ArrowMarker id={arrow} />
        </defs>
        {/* bands */}
        <rect x={20} y={top} width={50} height={bottom - top} className="fig-skin" rx={4} />
        <rect x={74} y={top} width={30} height={bottom - top} className="fig-base" />
        <rect x={108} y={top} width={100} height={bottom - top} className="fig-ins-soft" />
        {pockets.map(([px, py], i) => (
          <circle key={i} cx={112 + px} cy={top + 5 + py} r={3.2} className="fig-ins" />
        ))}
        <rect x={212} y={top} width={14} height={bottom - top} className="fig-shell" />

        {/* labels */}
        <text x={45} y={top - 10} className="fig-label" textAnchor="middle">Skin</text>
        <text x={89} y={top - 10} className="fig-label" textAnchor="middle">B</text>
        <text x={158} y={top - 10} className="fig-label" textAnchor="middle">F / D</text>
        <text x={219} y={top - 10} className="fig-label" textAnchor="middle">S / H</text>
        <text x={89} y={bottom + 20} className="fig-small" textAnchor="middle">wicks</text>
        <text x={158} y={bottom + 20} className="fig-small" textAnchor="middle">traps still air</text>
        <text x={226} y={bottom + 20} className="fig-small" textAnchor="start">blocks wind &amp; water</text>

        {mode === "layers" ? (
          <>
            {[80, 120, 160].map((y) => (
              <g key={y}>
                <line x1={610} y1={y} x2={236} y2={y} className="fig-stroke" markerEnd={`url(#${arrow})`} />
              </g>
            ))}
            <text x={430} y={70} className="fig-label">wind</text>
            {[300, 360, 420, 480, 540].map((x, i) => (
              <line key={x} x1={x} y1={180 + (i % 2) * 6} x2={x - 8} y2={196 + (i % 2) * 6} className="fig-rain" />
            ))}
            <text x={430} y={226} className="fig-label">rain / snow</text>
            <text x={250} y={36} className="fig-small">↖ stopped at the shell, so the still air inside stays still</text>
          </>
        ) : (
          <>
            {[90, 130, 170].map((y) => (
              <line key={y} x1={60} y1={y} x2={330} y2={y} className="fig-vapour" markerEnd={`url(#${arrow})`} />
            ))}
            <text x={340} y={134} className="fig-label">sweat vapour escapes outward</text>
            {[[262, 20], [300, 30], [338, 16], [376, 28], [280, 56], [320, 64], [360, 52]].map(([x, y]) => (
              <line key={`${x}-${y}`} x1={x} y1={y} x2={x - 9} y2={y + 15} className="fig-rain" />
            ))}
            <line x1={233} y1={52} x2={233} y2={186} className="fig-rain dashed" markerEnd={`url(#${arrow})`} />
            <text x={400} y={44} className="fig-small">rain is shed by the hardshell</text>
            <text x={400} y={58} className="fig-small">and runs down its outside</text>
            <circle cx={64} cy={70} r={5} className="fig-drop" />
          </>
        )}
      </svg>
    </Fig>
  );
}
