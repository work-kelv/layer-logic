import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  ACTIVITIES,
  MAX_LAYERS,
  SLOT_CAPACITY,
  evaluateOutfit,
  garmentToPick,
  suggestOutfits,
  type ActivityId,
  type Conditions,
  type Humidity,
  type Outfit,
  type Precip,
  type SlotPick,
  type Suggestion,
  type Tolerance,
} from "../domain/scoring";
import { CODE_INFO, SLOT_CODES, type Fit, type FunctionCode, type Garment, type InsulationType, type Slot } from "../domain/types";
import { TagChip } from "./TagChip";
import { WarmthMeter } from "./WarmthMeter";

export type PickState =
  | { kind: "garment"; id: string }
  | { kind: "custom"; code: FunctionCode; warmth: number; insulation?: InsulationType };

const SLOTS: Slot[] = ["base", "insulator", "shell"];
const SLOT_LABEL: Record<Slot, string> = { base: "Base", insulator: "Insulator", shell: "Outer shell" };
const ADD_LABEL: Record<Slot, string> = { base: "+ Add a second base layer", insulator: "+ Add a second insulator (e.g. fleece under a puffy)", shell: "" };
const POSITION: Record<Slot, string[]> = { base: ["next to skin", "over the first"], insulator: ["inner", "outer"], shell: [""] };

const PRESETS: { label: string; c: Partial<Conditions> }[] = [
  { label: "Mild city day", c: { tempC: 8, windKmh: 5, precip: "none", humidity: "normal", activity: "city-walk" } },
  { label: "Windy ridge hike", c: { tempC: -2, windKmh: 40, precip: "none", humidity: "dry", activity: "hiking" } },
  { label: "Snowboard day, −10 °C", c: { tempC: -10, windKmh: 15, precip: "snow", humidity: "normal", activity: "resort-ski" } },
  { label: "Cold rain commute", c: { tempC: 3, windKmh: 20, precip: "rain", humidity: "damp", activity: "city-walk" } },
  { label: "Waiting for the bus, −15 °C", c: { tempC: -15, windKmh: 10, precip: "none", humidity: "dry", activity: "standing" } },
];

const WARNING_ENTRY: Record<string, string> = {
  "wind-strip": "wind-fleece",
  "stacked-fleece": "wind-fleece",
  compression: "compression",
  "wet-insulation": "moisture",
  "softshell-rain": "shells",
  "softshell-slopes": "shells",
  "no-shell-slopes": "shells",
  "pack-hardshell": "shells",
  "no-shell-precip": "moisture",
  "puffy-on-the-move": "activity",
  "hardshell-breathability": "shells",
  "no-base": "base-layers",
  frostbite: "wind-chill",
};

const VERDICT_ICON = { "too-cold": "🥶", marginal: "❄", dialed: "✓", warm: "♨", overkill: "🔥" } as const;

interface Props {
  garments: Garment[];
  picks: Record<Slot, PickState[]>;
  setPicks: (fn: (p: Record<Slot, PickState[]>) => Record<Slot, PickState[]>) => void;
  onOpenEntry: (id: string) => void;
}

export function BuilderView({ garments, picks, setPicks, onOpenEntry }: Props) {
  const [conditions, setConditions] = useState<Conditions>({
    tempC: 2,
    windKmh: 20,
    precip: "none",
    humidity: "normal",
    activity: "city-walk",
    tolerance: "average",
  });
  const [shellFitOverride, setShellFitOverride] = useState<Fit | "auto">("auto");
  const set = <K extends keyof Conditions>(k: K, v: Conditions[K]) => setConditions((c) => ({ ...c, [k]: v }));

  const byId = useMemo(() => new Map(garments.map((g) => [g.id, g])), [garments]);

  const outfit: Outfit = useMemo(() => {
    const resolve = (p: PickState): SlotPick | null => {
      if (p.kind === "custom") return { code: p.code, warmth: p.warmth, label: `Custom ${p.warmth}${p.code}`, insulation: p.insulation };
      const g = byId.get(p.id);
      return g ? garmentToPick(g) : null;
    };
    const slot = (s: Slot) => picks[s].map(resolve).filter((x): x is SlotPick => x !== null);
    return { base: slot("base"), insulator: slot("insulator"), shell: slot("shell") };
  }, [picks, byId]);

  const evaluation = useMemo(
    () => evaluateOutfit(outfit, conditions, { shellFit: shellFitOverride === "auto" ? undefined : shellFitOverride }),
    [outfit, conditions, shellFitOverride],
  );
  // Suggestions search a few thousand combinations; defer so sliders stay smooth.
  const deferredConditions = useDeferredValue(conditions);
  const suggestions = useMemo(() => suggestOutfits(garments, deferredConditions), [garments, deferredConditions]);
  const activity = ACTIVITIES.find((a) => a.id === conditions.activity)!;
  const layerCount = SLOTS.reduce((n, s) => n + picks[s].length, 0);

  const updateSlot = (slot: Slot, fn: (rows: PickState[]) => PickState[]) => setPicks((prev) => ({ ...prev, [slot]: fn(prev[slot]) }));

  const applySuggestion = (s: Suggestion) =>
    setPicks(() => ({
      base: s.ids.base.map((id) => ({ kind: "garment" as const, id })),
      insulator: s.ids.insulator.map((id) => ({ kind: "garment" as const, id })),
      shell: s.ids.shell.map((id) => ({ kind: "garment" as const, id })),
    }));

  const shell = outfit.shell[0];
  const hasPuffy = outfit.insulator.some((p) => p.code === "D");

  // On narrow screens the rating sits below the controls; a docked summary keeps it in view.
  const resultRef = useRef<HTMLElement>(null);
  const [resultVisible, setResultVisible] = useState(false);
  useEffect(() => {
    const el = resultRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setResultVisible(e.isIntersecting), { threshold: 0.02 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="builder">
      <section className="panel conditions" aria-labelledby="cond-h">
        <h2 id="cond-h">Conditions</h2>
        <div className="presets">
          {PRESETS.map((p) => (
            <button key={p.label} className="chip-button" onClick={() => setConditions((c) => ({ ...c, ...p.c }))}>
              {p.label}
            </button>
          ))}
        </div>

        <label className="field">
          <span>Air temperature <strong>{conditions.tempC} °C</strong></span>
          <input type="range" min={-35} max={20} value={conditions.tempC} onChange={(e) => set("tempC", Number(e.target.value))} />
        </label>
        <label className="field">
          <span>Wind <strong>{conditions.windKmh} km/h</strong></span>
          <input type="range" min={0} max={70} step={1} value={conditions.windKmh} onChange={(e) => set("windKmh", Number(e.target.value))} />
        </label>
        <div className="field-row">
          <label className="field">
            <span>Precipitation</span>
            <select value={conditions.precip} onChange={(e) => set("precip", e.target.value as Precip)}>
              <option value="none">None</option>
              <option value="snow">Dry snow</option>
              <option value="drizzle">Drizzle</option>
              <option value="rain">Rain</option>
              <option value="sleet">Sleet / wet snow</option>
            </select>
          </label>
          <label className="field">
            <span>Humidity</span>
            <select value={conditions.humidity} onChange={(e) => set("humidity", e.target.value as Humidity)}>
              <option value="dry">Dry</option>
              <option value="normal">Normal</option>
              <option value="damp">Damp / raw</option>
            </select>
          </label>
        </div>
        <label className="field">
          <span>Activity</span>
          <select value={conditions.activity} onChange={(e) => set("activity", e.target.value as ActivityId)}>
            {ACTIVITIES.map((a) => (
              <option key={a.id} value={a.id}>{a.label}</option>
            ))}
          </select>
          <small className="muted">{activity.note} (≈ {activity.met} METs)</small>
        </label>
        <div className="field">
          <span>Your cold tolerance</span>
          <div className="segmented" role="radiogroup" aria-label="Cold tolerance">
            {(["runs-cold", "average", "runs-warm"] as Tolerance[]).map((t) => (
              <button key={t} role="radio" aria-checked={conditions.tolerance === t} className={conditions.tolerance === t ? "on" : ""} onClick={() => set("tolerance", t)}>
                {t === "runs-cold" ? "Run cold" : t === "average" ? "Average" : "Run warm"}
              </button>
            ))}
          </div>
        </div>

        <dl className="readout">
          <div>
            <dt>Feels like</dt>
            <dd>{evaluation.feelsLikeC} °C</dd>
          </div>
          <div>
            <dt>Effective wind</dt>
            <dd>{Math.round(evaluation.effectiveWindKmh)} km/h</dd>
          </div>
          <div>
            <dt>Estimated need</dt>
            <dd>{evaluation.required} pts</dd>
          </div>
        </dl>
      </section>

      <section className="panel slots" aria-labelledby="slots-h">
        <h2 id="slots-h">Your layers</h2>
        <p className="formula">
          <code>[B]</code> + <code>[F|D]</code> + <code>[S|H]</code> = total warmth points
          <br />
          <span className="small">Base and insulator slots take up to 2 garments each (max {MAX_LAYERS} in total). Extra layers add a little less than their points.</span>
        </p>
        {SLOTS.map((slot) => (
          <SlotStack
            key={slot}
            slot={slot}
            garments={garments}
            rows={picks[slot]}
            canAdd={picks[slot].length > 0 && picks[slot].length < SLOT_CAPACITY[slot] && layerCount < MAX_LAYERS}
            onChange={(fn) => updateSlot(slot, fn)}
          />
        ))}
        {shell && hasPuffy && (
          <label className="field inline">
            <span>Shell fit over the puffy</span>
            <select value={shellFitOverride} onChange={(e) => setShellFitOverride(e.target.value as Fit | "auto")}>
              <option value="auto">From garment ({shell.fit ?? "regular"})</option>
              <option value="trim">Trim</option>
              <option value="regular">Regular</option>
              <option value="roomy">Roomy / sized up</option>
            </select>
          </label>
        )}
      </section>

      <section className="panel result" aria-labelledby="result-h" aria-live="polite" ref={resultRef}>
        <h2 id="result-h">Rating</h2>
        <div className={`verdict verdict-${evaluation.verdict.id}`}>
          <span className="verdict-icon" aria-hidden>{VERDICT_ICON[evaluation.verdict.id]}</span>
          <div className="verdict-text">
            <strong>{evaluation.verdict.label}</strong>
            <p>{evaluation.verdict.detail}</p>
          </div>
          <div className="verdict-score">
            <span className="big">{evaluation.effective}</span>
            <span className="muted"> / {evaluation.required} needed</span>
          </div>
        </div>

        <WarmthMeter evaluation={evaluation} />

        <div className="table-wrap">
          <table className="breakdown">
            <caption className="sr-only">Points per layer</caption>
            <thead>
              <tr>
                <th>Slot</th>
                <th>Garment</th>
                <th className="num">Raw</th>
                <th className="num">Effective</th>
                <th>Adjustments</th>
              </tr>
            </thead>
            <tbody>
              {evaluation.slots.map((s) =>
                s.layers.length === 0 ? (
                  <tr key={s.slot} className="is-empty">
                    <td className="c-slot">{SLOT_LABEL[s.slot]}</td>
                    <td className="c-garment"><span className="muted">empty (0)</span></td>
                    <td className="num c-raw" data-label="Raw">0</td>
                    <td className="num c-eff" data-label="Effective">0</td>
                    <td className="muted c-adj none">—</td>
                  </tr>
                ) : (
                  s.layers.map((l) => (
                    <tr key={`${s.slot}-${l.index}`}>
                      <td className="c-slot">{l.index === 0 ? SLOT_LABEL[s.slot] : <span className="muted">+ {POSITION[s.slot][l.index]}</span>}</td>
                      <td className="c-garment"><TagChip code={l.pick.code} warmth={l.pick.warmth} /> {l.pick.label}</td>
                      <td className="num c-raw" data-label="Raw">{l.raw}</td>
                      <td className="num c-eff" data-label="Effective">{l.effective}</td>
                      <td className={`muted c-adj${l.reasons.length ? "" : " none"}`}>{l.reasons.join("; ") || "—"}</td>
                    </tr>
                  ))
                ),
              )}
              <tr className="total">
                <td colSpan={2} className="c-slot">Total</td>
                <td className="num c-raw" data-label="Raw">{evaluation.raw}</td>
                <td className="num c-eff" data-label="Effective">{evaluation.effective}</td>
                <td className="muted c-adj">margin {evaluation.margin > 0 ? "+" : ""}{evaluation.margin}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {evaluation.warnings.length > 0 && (
          <ul className="warnings">
            {evaluation.warnings.map((w) => (
              <li key={w.id} className={`warning sev-${w.severity}`}>
                <span className="sev-badge">{w.severity === "serious" ? "⚠ Serious" : w.severity === "caution" ? "▲ Caution" : "ℹ Note"}</span>
                <div>
                  <strong>{w.title}</strong>
                  <p>{w.detail}</p>
                  {WARNING_ENTRY[w.id] && (
                    <button className="link" onClick={() => onOpenEntry(WARNING_ENTRY[w.id])}>Why? Read the encyclopedia entry →</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        <p className="caveat">
          Points are a starting estimate, not degrees: 5 + 5 is not a guaranteed 10 °C. The model is a transparent heuristic
          (see <button className="link" onClick={() => onOpenEntry("reading-points")}>Reading warmth points</button>).
        </p>

        <h3>Catalog suggestions for these conditions</h3>
        <ol className="suggestions">
          {suggestions.map((s, i) => (
            <li key={i}>
              <div className="suggestion-tags">
                {s.evaluation.layers.length === 0 && <span className="tag-chip empty">0</span>}
                {s.evaluation.layers.map((l) => <TagChip key={`${l.slot}-${l.index}`} code={l.pick.code} warmth={l.pick.warmth} />)}
                <span className="muted">
                  {s.evaluation.effective} pts · {s.evaluation.verdict.label}
                </span>
              </div>
              <div className="suggestion-names">{s.evaluation.layers.map((l) => l.pick.label).join(" + ") || "Nothing extra needed"}</div>
              <button className="chip-button" onClick={() => applySuggestion(s)}>Try this outfit</button>
            </li>
          ))}
        </ol>
      </section>

      <button
        type="button"
        className={`rating-dock verdict-${evaluation.verdict.id}${resultVisible ? " is-hidden" : ""}`}
        onClick={() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
        aria-label={`${evaluation.verdict.label}: ${evaluation.effective} of ${evaluation.required} points. Jump to the full rating.`}
        tabIndex={resultVisible ? -1 : 0}
      >
        <span className="verdict-icon" aria-hidden>{VERDICT_ICON[evaluation.verdict.id]}</span>
        <span className="dock-text">
          <strong>{evaluation.verdict.label}</strong>
          <span className="muted">{evaluation.effective} / {evaluation.required} pts</span>
        </span>
        <span className="dock-cta">Rating ↓</span>
      </button>
    </div>
  );
}

function SlotStack({ slot, garments, rows, canAdd, onChange }: {
  slot: Slot;
  garments: Garment[];
  rows: PickState[];
  canAdd: boolean;
  onChange: (fn: (rows: PickState[]) => PickState[]) => void;
}) {
  const codes = SLOT_CODES[slot];
  const options = useMemo(
    () => garments.filter((g) => codes.includes(g.code)).sort((a, b) => a.code.localeCompare(b.code) || a.warmth - b.warmth),
    [garments, codes],
  );
  const defaultCustom = (): PickState => ({ kind: "custom", code: codes[0], warmth: codes[0] === "B" ? 2 : codes[0] === "F" ? 4 : 2 });
  const parse = (v: string): PickState | null => (v === "none" ? null : v === "custom" ? defaultCustom() : { kind: "garment", id: v });
  const setRow = (i: number, p: PickState | null) => onChange((rs) => (p ? rs.map((r, j) => (j === i ? p : r)) : rs.filter((_, j) => j !== i)));

  const picker = (value: string, onPick: (p: PickState | null) => void, label: string, emptyLabel: string) => (
    <select aria-label={label} value={value} onChange={(e) => onPick(parse(e.target.value))}>
      <option value="none">{emptyLabel}</option>
      <option value="custom">Custom points…</option>
      {codes.map((c) => (
        <optgroup key={c} label={`${c}: ${CODE_INFO[c].name}`}>
          {options.filter((g) => g.code === c).map((g) => (
            <option key={g.id} value={g.id}>
              {g.warmth}{g.code} · {g.brand} {g.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );

  return (
    <div className="slot">
      <div className="slot-head">
        <span className="slot-name">{SLOT_LABEL[slot]}</span>
        <span className="muted">{codes.map((c) => `${c} = ${CODE_INFO[c].name}`).join(" · ")}</span>
      </div>

      {rows.length === 0 && picker("none", (p) => p && onChange(() => [p]), `${SLOT_LABEL[slot]} garment`, "— Empty (0 points) —")}

      {rows.map((row, i) => (
        <div key={i} className="slot-row">
          {rows.length > 1 && <span className="slot-pos">{POSITION[slot][i]}</span>}
          <div className="slot-row-main">
            {picker(row.kind === "garment" ? row.id : "custom", (p) => setRow(i, p), `${SLOT_LABEL[slot]} garment ${i + 1}`, rows.length > 1 ? "— Remove this layer —" : "— Empty (0 points) —")}
            {rows.length > 1 && (
              <button className="icon-button" aria-label={`Remove ${POSITION[slot][i]} layer`} title="Remove layer" onClick={() => setRow(i, null)}>✕</button>
            )}
          </div>
          {row.kind === "custom" && (
            <div className="custom-row">
              {codes.length > 1 && (
                <div className="segmented" role="radiogroup" aria-label="Function code">
                  {codes.map((c) => (
                    <button key={c} role="radio" aria-checked={row.code === c} className={row.code === c ? "on" : ""} onClick={() => setRow(i, { ...row, code: c })}>
                      {c}
                    </button>
                  ))}
                </div>
              )}
              <label className="field inline">
                <span>Points</span>
                <input type="number" min={1} max={10} value={row.warmth} onChange={(e) => setRow(i, { ...row, warmth: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })} />
              </label>
              {row.code === "D" && (
                <select aria-label="Insulation type" value={row.insulation ?? "down"} onChange={(e) => setRow(i, { ...row, insulation: e.target.value as InsulationType })}>
                  <option value="down">Down</option>
                  <option value="synthetic">Synthetic</option>
                </select>
              )}
            </div>
          )}
        </div>
      ))}

      {canAdd && (
        <button className="link add-layer" onClick={() => {
            // Sensible default for the new layer: a puffy over the existing insulator, or the lightest base layer.
            const g = slot === "insulator" ? options.find((o) => o.code === "D") : options[0];
            onChange((rs) => [...rs, g ? { kind: "garment", id: g.id } : defaultCustom()]);
          }}>
          {ADD_LABEL[slot]}
        </button>
      )}
    </div>
  );
}
