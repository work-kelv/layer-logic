import rulesJson from "../../tagger/rules.json";
import type { FunctionCode } from "../domain/types";

export interface PatternRule { pattern: string; weight: number }
export interface DeltaRule { pattern: string; delta: number; label: string; skipWhenNumeric?: boolean }
export type Thresholds = [number, number][];

export interface WarmthRule {
  baseline: number;
  numeric?:
    | { kind: "gsm"; thresholds: Thresholds }
    | { kind: "insulation"; downThresholds: Thresholds; syntheticThresholds: Thresholds; referenceFillPower: number };
  weightClass: DeltaRule[];
  features: DeltaRule[];
}

export interface TaggerRules {
  version: number;
  titleWeightMultiplier: number;
  precedence: FunctionCode[];
  exclude: { pattern: string; reason: string }[];
  functionRules: Record<FunctionCode, PatternRule[]>;
  insulatedShell: { minInsulationScore: number };
  warmth: Record<FunctionCode, WarmthRule>;
  numericPatterns: { gsm: string; fillPower: string; fillWeight: string; syntheticWeight: string };
  confidence: { high: { minScore: number; minMargin: number }; medium: { minScore: number } };
}

export const DEFAULT_RULES = rulesJson as unknown as TaggerRules;
