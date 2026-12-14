/**
 * Outfit evaluation: 3-Slot Rule + condition adjustments.
 *
 *   [Base (B)] + [Insulator (F|D)] + [Shell (S|H)] = raw warmth points
 *
 * Each slot is a small stack ordered inner → outer: up to 2 base layers, up to 2 insulators
 * (e.g. fleece under a puffy) and 1 shell; at most 5 garments in total. Raw points are adjusted
 * for physics the simple sum ignores (wind stripping fleece, compressed or wet down, softshells
 * wetting out, diminishing returns from stacking) and compared with a *required* score derived
 * from feels-like temperature, activity and personal cold tolerance.
 *
 * Every constant here is a heuristic chosen to be explainable, not a validated
 * thermophysiology model. Points are a starting estimate, never literal degrees.
 */
import type { Fit, FunctionCode, Garment, InsulationType, Slot } from "./types";

export type Precip = "none" | "snow" | "drizzle" | "rain" | "sleet";
export type Humidity = "dry" | "normal" | "damp";
export type Tolerance = "runs-cold" | "average" | "runs-warm";
export type ActivityId = "standing" | "city-walk" | "commute-cycle" | "resort-ski" | "hiking" | "ski-touring";

export interface Activity {
  id: ActivityId;
  label: string;
  /** Rough metabolic rate in METs (1 MET ≈ resting). */
  met: string;
  metRange: [number, number];
  /** Added to required points: positive = you generate less heat, so you need more insulation. */
  requiredOffset: number;
  /** Self-generated airflow (riding down a slope, cycling) added to ambient wind. */
  extraWindKmh: number;
  highOutput: boolean;
  /**
   * What the outer layer must do. "waterproof": snow sports where falls, sitting in snow and wet lift
   * seats press water into the fabric, so a waterproof hardshell (H) is the norm. "carry-waterproof":
   * a softshell is fine on the move, but a hardshell should be in the pack. "any": no special need.
   */
  shellNeed: ShellNeed;
  note: string;
}

export type ShellNeed = "any" | "waterproof" | "carry-waterproof";

export const ACTIVITIES: Activity[] = [
  { id: "standing", label: "Standing still / waiting", met: "~1–1.5", metRange: [1, 1.5], requiredOffset: 4, extraWindKmh: 0, highOutput: false, shellNeed: "any", note: "Bus stops, spectating, photography. Your body makes very little heat, so insulation does all the work." },
  { id: "city-walk", label: "City walking", met: "~3", metRange: [2.5, 3.5], requiredOffset: 0, extraWindKmh: 0, highOutput: false, shellNeed: "any", note: "Steady, moderate output with stops indoors. This is the reference case." },
  { id: "commute-cycle", label: "Commuter cycling", met: "~5–7", metRange: [5, 7], requiredOffset: -2, extraWindKmh: 18, highOutput: false, shellNeed: "any", note: "Decent heat output, but your own speed adds wind chill to the front of the body." },
  { id: "resort-ski", label: "Resort skiing / snowboarding", met: "~1.5 on lifts, ~5 on runs", metRange: [1.5, 5], requiredOffset: 0, extraWindKmh: 15, highOutput: false, shellNeed: "waterproof", note: "Alternates hard runs with cold, windy chairlift rides. Dress for the lift, vent on the run. Four or five layers are normal on cold days. Wear a waterproof hardshell (H): falls, sitting in snow and wet lift seats soak anything less." },
  { id: "hiking", label: "Winter hiking", met: "~6", metRange: [5, 7], requiredOffset: -3, extraWindKmh: 0, highOutput: true, shellNeed: "any", note: "Sustained output. Sweat management matters as much as warmth." },
  { id: "ski-touring", label: "Ski touring / running", met: "~8–10", metRange: [8, 10], requiredOffset: -6, extraWindKmh: 0, highOutput: true, shellNeed: "carry-waterproof", note: "Very high output on the move. Climb in a softshell, and carry the puffy and a packable hardshell for stops, the descent and bad weather." },
];

export const TOLERANCE_OFFSET: Record<Tolerance, number> = { "runs-cold": 2, average: 0, "runs-warm": -2 };

/** How many garments each slot may hold, inner → outer. */
export const SLOT_CAPACITY: Record<Slot, number> = { base: 2, insulator: 2, shell: 1 };
export const MAX_LAYERS = 5;

export interface Conditions {
  tempC: number;
  windKmh: number;
  precip: Precip;
  humidity: Humidity;
  activity: ActivityId;
  tolerance: Tolerance;
}

export interface SlotPick {
  code: FunctionCode;
  warmth: number;
  label: string;
  insulation?: InsulationType;
  fit?: Fit;
}

/** Each slot holds its garments ordered inner → outer. An empty array is an empty slot (0 points). */
export type Outfit = Record<Slot, SlotPick[]>;

export interface Warning {
  id: string;
  severity: "info" | "caution" | "serious";
  title: string;
  detail: string;
}

export interface LayerResult {
  slot: Slot;
  /** Position within the slot, 0 = innermost. */
  index: number;
  pick: SlotPick;
  raw: number;
  effective: number;
  reasons: string[];
}

export interface SlotResult {
  slot: Slot;
  layers: LayerResult[];
  raw: number;
  effective: number;
}

export type VerdictId = "too-cold" | "marginal" | "dialed" | "warm" | "overkill";

export interface Evaluation {
  feelsLikeC: number;
  effectiveWindKmh: number;
  required: number;
  raw: number;
  effective: number;
  margin: number;
  slots: SlotResult[];
  /** All layers, inner → outer across slots. */
  layers: LayerResult[];
  verdict: { id: VerdictId; label: string; detail: string };
  warnings: Warning[];
}

export const garmentToPick = (g: Garment): SlotPick => ({
  code: g.code,
  warmth: g.warmth,
  label: `${g.brand} ${g.name}`,
  insulation: g.insulation,
  fit: g.fit,
});

export const emptyOutfit = (): Outfit => ({ base: [], insulator: [], shell: [] });

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Wind chill index (the North American formula used by Environment Canada and the US NWS).
 * Defined only for T ≤ 10 °C and wind ≥ 4.8 km/h; otherwise the air temperature is returned.
 */
export function windChill(tempC: number, windKmh: number): number {
  if (tempC > 10 || windKmh < 4.8) return tempC;
  const v = Math.pow(windKmh, 0.16);
  return 13.12 + 0.6215 * tempC - 11.37 * v + 0.3965 * tempC * v;
}

/** Damp cold feels colder than the thermometer: wet air and wet fabric conduct heat away faster. */
const MOISTURE_PENALTY_C: Record<Precip | Humidity, number> = {
  none: 0, snow: 1, drizzle: 2, rain: 3, sleet: 4,
  dry: 0, normal: 0, damp: 2,
};

export function getActivity(id: ActivityId): Activity {
  return ACTIVITIES.find((a) => a.id === id) ?? ACTIVITIES[1];
}

export function feelsLike(c: Conditions): { feelsLikeC: number; effectiveWindKmh: number } {
  const activity = getActivity(c.activity);
  const effectiveWindKmh = c.windKmh + activity.extraWindKmh;
  const chill = windChill(c.tempC, effectiveWindKmh);
  const moisture = Math.max(MOISTURE_PENALTY_C[c.precip], MOISTURE_PENALTY_C[c.humidity]);
  return { feelsLikeC: round1(chill - moisture), effectiveWindKmh };
}

/** Points the outfit should add up to. 16 °C feels-like ≈ 0 points; each 5 °C colder ≈ +2 points. */
export function requiredPoints(c: Conditions): number {
  const { feelsLikeC } = feelsLike(c);
  const activity = getActivity(c.activity);
  return round1(Math.max(0, 0.4 * (16 - feelsLikeC) + activity.requiredOffset + TOLERANCE_OFFSET[c.tolerance]));
}

/** Share of an unshelled fleece's warmth that survives a given wind (also used by encyclopedia figures). */
export function fleeceWindFactor(windKmh: number): number {
  return windKmh >= 30 ? 0.5 : windKmh >= 15 ? 0.7 : windKmh >= 8 ? 0.9 : 1;
}

/** Share of a puffy's warmth kept under a shell, by shell fit. Index steps tighter when insulators are stacked. */
const COMPRESSION_STEPS = [1, 0.85, 0.7, 0.6] as const;
const FIT_STEP: Record<Fit, number> = { roomy: 0, regular: 1, trim: 2 };
export function compressionFactor(fit: Fit, stackedInsulators = 1): number {
  return COMPRESSION_STEPS[Math.min(3, FIT_STEP[fit] + (stackedInsulators > 1 ? 1 : 0))];
}

/** Diminishing returns for a second garment in the same slot. */
export const STACK_FACTOR: Record<Slot, number> = { base: 0.5, insulator: 0.9, shell: 1 };

const isWet = (p: Precip) => p === "rain" || p === "sleet" || p === "drizzle";

export function evaluateOutfit(outfit: Outfit, c: Conditions, opts: { shellFit?: Fit } = {}): Evaluation {
  const { feelsLikeC, effectiveWindKmh } = feelsLike(c);
  const activity = getActivity(c.activity);
  const required = requiredPoints(c);
  const warnings = new Map<string, Warning>();
  const warn = (w: Warning) => {
    const prev = warnings.get(w.id);
    const rank = { info: 0, caution: 1, serious: 2 };
    if (!prev || rank[w.severity] > rank[prev.severity]) warnings.set(w.id, w);
  };

  const bases = outfit.base.slice(0, SLOT_CAPACITY.base);
  const insulators = outfit.insulator.slice(0, SLOT_CAPACITY.insulator);
  const shell = outfit.shell[0] ?? null;
  const shellFit: Fit = opts.shellFit ?? shell?.fit ?? "regular";

  /** Snow sports where the outer layer is pressed into snow (falls, sitting, lift seats). */
  const onSlopes = activity.shellNeed === "waterproof";

  const layer = (slot: Slot, index: number, pick: SlotPick): LayerResult => ({ slot, index, pick, raw: pick.warmth, effective: pick.warmth, reasons: [] });

  // --- Base ---
  const baseLayers = bases.map((p, i) => {
    const r = layer("base", i, p);
    if (i > 0) {
      r.effective = round1(r.raw * STACK_FACTOR.base);
      r.reasons.push(`second base layer isn't against skin, so it adds little (×${STACK_FACTOR.base})`);
    }
    return r;
  });

  // --- Insulators (inner → outer) ---
  const insLayers = insulators.map((p, i) => {
    const r = layer("insulator", i, p);
    let m = 1;
    const outer = insulators.slice(i + 1);
    const isOutermost = outer.length === 0;

    if (i > 0) {
      m *= STACK_FACTOR.insulator;
      r.reasons.push(`second insulator: diminishing returns (×${STACK_FACTOR.insulator})`);
    }

    if (p.code === "F" && !shell) {
      // A puffy over the fleece blocks some wind; nothing over it blocks none.
      const shielded = outer.some((o) => o.code === "D");
      const f = fleeceWindFactor(shielded ? effectiveWindKmh / 2 : effectiveWindKmh);
      if (f < 1) {
        m *= f;
        r.reasons.push(`wind blows through open-knit fleece${shielded ? " (partly blocked by the puffy over it)" : ""} (×${f})`);
        warn({
          id: "wind-strip",
          severity: f <= 0.7 ? "serious" : "caution",
          title: "Fleece without a wind barrier",
          detail: `At ~${Math.round(effectiveWindKmh)} km/h effective wind, warm air trapped in fleece is flushed out. A softshell or hardshell restores most of its value. Another fleece would not, because it is just as wind-permeable.`,
        });
      }
    }

    if (p.code === "D") {
      if (shell) {
        const f = compressionFactor(shellFit, insulators.length);
        if (f < 1) {
          m *= f;
          r.reasons.push(`loft compressed under a ${shellFit} shell${insulators.length > 1 ? " with two insulators inside" : ""} (×${f})`);
          warn({
            id: "compression",
            severity: f <= 0.7 ? "serious" : "caution",
            title: "Down compressed under the shell",
            detail: "Down insulates with trapped air. A close-fitting shell, or a second insulator crowding the same space, squashes that loft at the shoulders and back. Size the shell up, choose a roomier cut, or wear the puffy over everything at stops (belay-parka style).",
          });
        }
      } else if (isOutermost && effectiveWindKmh >= 30) {
        m *= 0.85;
        r.reasons.push("strong wind leaks through baffle stitching (×0.85)");
      }
      if (!isOutermost) {
        m *= 0.85;
        r.reasons.push("compressed by the insulator worn over it (×0.85)");
      }
      if (isWet(c.precip) && shell?.code !== "H") {
        const synthetic = p.insulation === "synthetic";
        const f = synthetic ? 0.85 : c.precip === "drizzle" ? 0.75 : 0.5;
        m *= f;
        r.reasons.push(`${synthetic ? "synthetic fill wetting" : "down wetting out"} (×${f})`);
        warn({
          id: "wet-insulation",
          severity: synthetic ? "caution" : "serious",
          title: synthetic ? "Synthetic puff in the wet" : "Down will lose loft in the wet",
          detail: synthetic
            ? "Synthetic fill keeps much of its warmth when damp, but a waterproof (H) shell would keep it dry."
            : "Wet down clumps and loses most of its loft. Put a waterproof hardshell (H) over it, or switch to a synthetic puff.",
        });
      } else if (c.precip === "snow" && !shell && isOutermost && p.insulation !== "synthetic" && !onSlopes) {
        m *= 0.9;
        r.reasons.push("melting snow dampens the down (×0.9)");
      }
    }

    if (onSlopes && !shell && isOutermost) {
      const f = p.code === "D" ? (p.insulation === "synthetic" ? 0.85 : 0.7) : 0.8;
      m *= f;
      r.reasons.push(`snow from falls and lift seats melts into it (×${f})`);
    }

    r.effective = round1(r.raw * m);
    return r;
  });

  if (!shell && insulators.length > 1 && insulators.every((p) => p.code === "F") && effectiveWindKmh >= 15) {
    warn({
      id: "stacked-fleece",
      severity: "serious",
      title: "Two fleeces in the wind",
      detail: "Stacking fleeces adds thickness, but both are air-permeable, so the wind flushes them together. Swapping the outer fleece for a shell gives more warmth for less bulk.",
    });
  }

  // --- Shell ---
  const shellLayers = shell ? [layer("shell", 0, shell)] : [];
  if (shell?.code === "S" && (c.precip === "rain" || c.precip === "sleet")) {
    shellLayers[0].effective = round1(shell.warmth * 0.6);
    shellLayers[0].reasons.push("softshell wets out in sustained rain (×0.6)");
    warn({
      id: "softshell-rain",
      severity: "serious",
      title: "Softshell in sustained rain",
      detail: "A DWR finish sheds showers and snow, but steady rain soaks through and chills everything underneath. Use a hardshell (H).",
    });
  }
  if (onSlopes && shell?.code === "S") {
    shellLayers[0].effective = round1(shellLayers[0].effective * 0.8);
    shellLayers[0].reasons.push("snow pressed in by falls and wet lift seats gets through the DWR (×0.8)");
    warn({
      id: "softshell-slopes",
      severity: c.precip === "none" ? "caution" : "serious",
      title: "Softshell on the slopes",
      detail: "Ski and snowboard guides recommend a waterproof hardshell (H), at least ~10,000 mm and 15–20k for wet snow. A softshell's DWR sheds light snow, but kneeling, sitting and falling in snow press water through it. Keep the softshell for dry, high-output days.",
    });
  }
  if (onSlopes && !shell) {
    warn({
      id: "no-shell-slopes",
      severity: "serious",
      title: "No waterproof shell on the slopes",
      detail: "Snow from falls, sitting on the snow and wet chairlift seats melts into uncovered insulation, and the chairlift wind goes straight through it. Add a waterproof hardshell (H).",
    });
  }
  if (activity.shellNeed === "carry-waterproof" && shell?.code !== "H") {
    warn({
      id: "pack-hardshell",
      severity: "info",
      title: "Pack a hardshell",
      detail: "A softshell is the right call on the climb, but touring guides recommend a packable waterproof hardshell in the pack for the descent and for weather that moves in, even on a good forecast.",
    });
  }
  if (!shell && c.precip !== "none" && !onSlopes) {
    warn({
      id: "no-shell-precip",
      severity: isWet(c.precip) ? "serious" : "caution",
      title: "No outer shell in precipitation",
      detail: isWet(c.precip)
        ? "Water conducts heat away about 25× faster than air. Without a shell, everything underneath gets wet."
        : "Dry snow brushes off, but it melts on warm fabric. A shell keeps insulation dry.",
    });
  }

  // --- Activity and moisture management ---
  if (activity.highOutput && insulators.some((p) => p.code === "D")) {
    warn({
      id: "puffy-on-the-move",
      severity: "caution",
      title: "Puffy while working hard",
      detail: "Down and high-loft synthetics are static insulation. On the move you will sweat into them, and damp insulation chills you at the next stop. Move in fleece and carry the puffy for breaks.",
    });
  }
  if (activity.highOutput && shell?.code === "H" && !isWet(c.precip)) {
    warn({
      id: "hardshell-breathability",
      severity: "info",
      title: "Hardshell on a dry, high-output day",
      detail:
        activity.shellNeed === "carry-waterproof"
          ? "Waterproof membranes breathe far less than softshells. Climb in a softshell (S) if it's dry, and put the hardshell on for the descent."
          : "Waterproof membranes breathe far less than softshells. If it isn't raining, a softshell (S) usually manages sweat better.",
    });
  }
  if (bases.length === 0 && feelsLikeC < 5 && (insulators.length || shell)) {
    warn({
      id: "no-base",
      severity: "info",
      title: "No base layer",
      detail: "A wicking base layer moves sweat away from your skin. Without one, sweat sits against the skin and evaporates there, cooling you down.",
    });
  }
  if (feelsLikeC <= -28) {
    warn({
      id: "frostbite",
      severity: "serious",
      title: "Frostbite territory",
      detail: "At this feels-like temperature exposed skin can freeze within minutes. Hands, face and feet are outside the slot model: cover them.",
    });
  }

  const sum = (ls: LayerResult[], k: "raw" | "effective") => round1(ls.reduce((s, l) => s + l[k], 0));
  const slots: SlotResult[] = [
    { slot: "base", layers: baseLayers, raw: sum(baseLayers, "raw"), effective: sum(baseLayers, "effective") },
    { slot: "insulator", layers: insLayers, raw: sum(insLayers, "raw"), effective: sum(insLayers, "effective") },
    { slot: "shell", layers: shellLayers, raw: sum(shellLayers, "raw"), effective: sum(shellLayers, "effective") },
  ];
  const layers = [...baseLayers, ...insLayers, ...shellLayers];
  const raw = sum(layers, "raw");
  const effective = sum(layers, "effective");
  const margin = round1(effective - required);
  const hotLimit = activity.highOutput ? 2 : 3;
  const overkillLimit = activity.highOutput ? 4 : 6;

  const verdict =
    margin < -4
      ? { id: "too-cold" as const, label: "Too cold", detail: "Well short of the estimate. Add or upgrade a layer." }
      : margin < -1.5
        ? { id: "marginal" as const, label: "Marginal", detail: "Probably chilly, especially when you stop moving." }
        : margin <= hotLimit
          ? { id: "dialed" as const, label: "Dialed in", detail: "Close to the estimate. Fine-tune with zips, hood and pace." }
          : margin <= overkillLimit
            ? { id: "warm" as const, label: "Warm — plan to vent", detail: "More than needed. Fine for stops; open zips while moving." }
            : { id: "overkill" as const, label: "Overkill", detail: "Likely to overheat and sweat, and sweat is what makes you cold later." };

  return { feelsLikeC, effectiveWindKmh, required, raw, effective, margin, slots, layers, verdict, warnings: [...warnings.values()] };
}

export interface Suggestion {
  outfit: Outfit;
  ids: Record<Slot, string[]>;
  evaluation: Evaluation;
  score: number;
}

/**
 * Search catalog combinations for outfits that land near the estimate.
 * Considers: optional base, no insulator / one insulator / fleece-under-puffy, optional shell.
 * To keep it fast, garments that behave identically in the model (same code, points,
 * insulation and fit) are collapsed to one representative before searching.
 */
export function suggestOutfits(garments: Garment[], c: Conditions, count = 3): Suggestion[] {
  const representatives = (codes: FunctionCode[]) => {
    const seen = new Map<string, Garment>();
    for (const g of garments) {
      if (!codes.includes(g.code)) continue;
      const key = `${g.code}|${g.warmth}|${g.insulation ?? ""}|${g.fit ?? ""}`;
      if (!seen.has(key)) seen.set(key, g);
    }
    return [...seen.values()];
  };
  const bases = representatives(["B"]);
  const fleeces = representatives(["F"]);
  const puffies = representatives(["D"]);
  // On the slopes, guides recommend a waterproof hardshell, so suggestions only use H shells there.
  const needsWaterproof = getActivity(c.activity).shellNeed === "waterproof";
  const shells = representatives(needsWaterproof ? ["H"] : ["S", "H"]);
  const shellOptions: (Garment | null)[] = needsWaterproof && shells.length ? shells : [null, ...shells];

  const insulatorOptions: Garment[][] = [[], ...fleeces.map((f) => [f]), ...puffies.map((d) => [d])];
  for (const f of fleeces) for (const d of puffies) insulatorOptions.push([f, d]);

  const target = getActivity(c.activity).highOutput ? 0.5 : 1.5;
  const severityCost = { info: 0.5, caution: 1, serious: 4 } as const;
  const results: Suggestion[] = [];
  for (const b of [null, ...bases]) {
    for (const ins of insulatorOptions) {
      for (const s of shellOptions) {
        const outfit: Outfit = {
          base: b ? [garmentToPick(b)] : [],
          insulator: ins.map(garmentToPick),
          shell: s ? [garmentToPick(s)] : [],
        };
        const evaluation = evaluateOutfit(outfit, c);
        const layers = (b ? 1 : 0) + ins.length + (s ? 1 : 0);
        const score =
          Math.abs(evaluation.margin - target) +
          evaluation.warnings.reduce((sum, w) => sum + severityCost[w.severity], 0) +
          layers * 0.15; // prefer fewer layers when otherwise close
        results.push({ outfit, ids: { base: b ? [b.id] : [], insulator: ins.map((g) => g.id), shell: s ? [s.id] : [] }, evaluation, score });
      }
    }
  }
  results.sort((a, z) => a.score - z.score);

  // Keep variety: no two suggestions share an insulator set or a (non-empty) shell.
  const picked: Suggestion[] = [];
  const seenIns = new Set<string>();
  const seenShell = new Set<string>();
  for (const r of results) {
    const ins = r.ids.insulator.join("+") || "none";
    const sh = r.ids.shell[0];
    if (seenIns.has(ins) || (sh && seenShell.has(sh))) continue;
    seenIns.add(ins);
    if (sh) seenShell.add(sh);
    picked.push(r);
    if (picked.length === count) return picked;
  }
  for (const r of results) {
    if (picked.length === count) break;
    if (!picked.includes(r)) picked.push(r);
  }
  return picked;
}
