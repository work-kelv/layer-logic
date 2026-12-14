import { useId, type ReactNode } from "react";

/**
 * Figure frame: title + body + caption.
 * `wide` (default) figures are fixed-layout SVG diagrams: on phones they keep a readable minimum
 * width and scroll sideways instead of shrinking their text to a few pixels.
 */
export function Fig({ title, caption, children, wide = true }: { title: string; caption?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <figure className={`enc-figure${wide ? " is-wide" : ""}`}>
      <div className="enc-figure-title">{title}</div>
      {wide ? (
        <>
          <div className="fig-scroll" tabIndex={0} role="group" aria-label={`${title} (scrollable)`}>
            {children}
          </div>
          <div className="fig-swipe" aria-hidden>Swipe sideways to see the whole diagram →</div>
        </>
      ) : (
        children
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** A unique, CSS-safe id for SVG <marker>/<pattern> references. */
export function useSvgId(prefix: string) {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export function ArrowMarker({ id, className = "fig-stroke" }: { id: string; className?: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" className={className.replace("stroke", "fill")} />
    </marker>
  );
}

/** Deterministic pseudo-random points (for loft/air-pocket textures that don't jump between renders). */
export function scatter(n: number, w: number, h: number, seed = 7): [number, number][] {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: n }, () => [rnd() * w, rnd() * h]);
}

/** Simple stick-figure person built from thick round-capped strokes. */
export function Person({ x, y, scale = 1, className = "fig-person" }: { x: number; y: number; scale?: number; className?: string }) {
  const s = scale;
  return (
    <g className={className} transform={`translate(${x} ${y})`}>
      <circle cx={0} cy={-80 * s} r={17 * s} />
      <line x1={0} y1={-52 * s} x2={0} y2={12 * s} strokeWidth={30 * s} />
      <line x1={-12 * s} y1={-48 * s} x2={-36 * s} y2={6 * s} strokeWidth={12 * s} />
      <line x1={12 * s} y1={-48 * s} x2={36 * s} y2={6 * s} strokeWidth={12 * s} />
      <line x1={-8 * s} y1={18 * s} x2={-12 * s} y2={78 * s} strokeWidth={14 * s} />
      <line x1={8 * s} y1={18 * s} x2={12 * s} y2={78 * s} strokeWidth={14 * s} />
    </g>
  );
}
