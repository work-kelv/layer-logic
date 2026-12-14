import type { FunctionCode } from "../domain/types";

export interface ProductInput {
  title: string;
  description?: string;
  /** Spec lines, bullet points, feature lists… anything textual. */
  specs?: string[];
  brand?: string;
}

export type Confidence = "high" | "medium" | "low" | "none";

export interface Evidence {
  /** What the evidence supports: a function code, or a warmth adjustment. */
  kind: "function" | "warmth";
  code?: FunctionCode;
  /** The text fragment that matched. */
  match: string;
  /** Human-readable explanation (e.g. "fill power 800 × 90 g"). */
  note: string;
  /** Function-score weight, warmth delta, or (effect "set") the base points a numeric spec sets. */
  value: number;
  effect: "add" | "set";
}

export interface TagResult {
  code: FunctionCode | null;
  warmth: number | null;
  /** e.g. "5D"; null when the item could not be tagged. */
  tag: string | null;
  confidence: Confidence;
  scores: Record<FunctionCode, number>;
  evidence: Evidence[];
  flags: string[];
  excluded?: string;
}
