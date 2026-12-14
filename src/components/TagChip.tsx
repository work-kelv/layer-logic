import { CODE_INFO, type FunctionCode } from "../domain/types";

/** The 2-character garment tag, e.g. "5D". Code letter + text carry identity; colour is decoration only. */
export function TagChip({ code, warmth, muted = false }: { code: FunctionCode; warmth: number; muted?: boolean }) {
  return (
    <span className={`tag-chip slot-${CODE_INFO[code].slot}${muted ? " muted-chip" : ""}`} title={`${warmth} warmth points · ${CODE_INFO[code].name}`}>
      {warmth}
      <b>{code}</b>
    </span>
  );
}
