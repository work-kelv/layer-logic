/** Function codes of the 2-character tagging system (warmth points + code, e.g. "5D"). */
export type FunctionCode = "B" | "F" | "D" | "S" | "H";

export type Slot = "base" | "insulator" | "shell";

/** Which function codes may occupy each slot of the 3-Slot Rule. */
export const SLOT_CODES: Record<Slot, readonly FunctionCode[]> = {
  base: ["B"],
  insulator: ["F", "D"],
  shell: ["S", "H"],
};

export const CODE_INFO: Record<FunctionCode, { name: string; slot: Slot; blurb: string }> = {
  B: { name: "Base layer", slot: "base", blurb: "Moisture-wicking thermal next to skin (Heattech, merino, Capilene)." },
  F: { name: "Fleece / mid-layer", slot: "insulator", blurb: "Breathable active warmth: grid fleece, pullovers, pile." },
  D: { name: "Down / synthetic puff", slot: "insulator", blurb: "High-loft static insulation: down jackets, insulated puffs." },
  S: { name: "Softshell", slot: "shell", blurb: "Wind-resistant, stretchy, water-repellent outer layer." },
  H: { name: "Hardshell", slot: "shell", blurb: "Waterproof and windproof outer barrier." },
};

export type InsulationType = "down" | "synthetic";
export type Fit = "trim" | "regular" | "roomy";

export interface Garment {
  id: string;
  brand: string;
  name: string;
  code: FunctionCode;
  /** Warmth points 1–10: an editorial starting estimate, not a lab measurement. */
  warmth: number;
  description: string;
  specs: string[];
  /** Only meaningful for D garments. */
  insulation?: InsulationType;
  /** Mostly meaningful for shells (compression of a puffy underneath). */
  fit?: Fit;
  /** Where the record came from: the bundled starter set, an import, or a custom entry. */
  source: "starter" | "import" | "custom";
}

export const formatTag = (warmth: number, code: FunctionCode): string => `${warmth}${code}`;
