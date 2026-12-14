import type { FunctionCode, Garment, InsulationType, Fit } from "../domain/types";

/**
 * Starter catalog: 10 brands, ~50 well-known product lines.
 *
 * IMPORTANT: warmth points are *editorial starting estimates* for comparison inside this app.
 * Descriptions are short paraphrased summaries written for this dataset, not manufacturer
 * copy or verified specs. Product lines get revised between seasons. Check current specs on
 * the brand's own product page before relying on any of this.
 */
export const DATASET_NOTE =
  "Starter catalog: product lines are real, but points are editorial estimates and descriptions are paraphrased summaries, not manufacturer specs.";

type Row = [brand: string, name: string, code: FunctionCode, warmth: number, description: string, extra?: { insulation?: InsulationType; fit?: Fit; specs?: string[] }];

const rows: Row[] = [
  // Patagonia
  ["Patagonia", "Capilene Midweight Crew", "B", 3, "Midweight base layer crew with a wicking, quick-drying knit for cool-weather activity."],
  ["Patagonia", "Capilene Thermal Weight Zip-Neck", "B", 5, "Heavyweight thermal base layer with a grid interior for very cold, lower-output days."],
  ["Patagonia", "R1 Air Full-Zip Hoody", "F", 4, "Breathable, air-permeable fleece midlayer designed for high-output activity in the cold."],
  ["Patagonia", "Better Sweater Jacket", "F", 4, "Sweater-knit fleece jacket; casual midlayer for town and light hiking."],
  ["Patagonia", "Nano Puff Jacket", "D", 5, "Lightweight synthetic insulated jacket; PrimaLoft fill stays warm when damp.", { insulation: "synthetic" }],
  ["Patagonia", "Down Sweater", "D", 6, "Classic down jacket with goose down fill in a light, windproof shell.", { insulation: "down" }],
  ["Patagonia", "Houdini Jacket", "S", 1, "Ultralight packable wind shell with a DWR finish; blocks wind, not rain.", { fit: "trim" }],
  ["Patagonia", "Torrentshell 3L Jacket", "H", 2, "3-layer waterproof, breathable rain jacket for hiking and travel.", { fit: "regular" }],
  ["Patagonia", "Powder Town Jacket", "H", 2, "Waterproof, breathable ski and snowboard shell with a powder skirt; cut roomy to layer underneath.", { fit: "roomy" }],

  // Arc'teryx
  ["Arc'teryx", "Rho LT Zip Neck", "B", 3, "Midweight base layer with a brushed interior, built for cold-weather activity."],
  ["Arc'teryx", "Delta LT Jacket", "F", 3, "Lightweight grid fleece midlayer; breathable and quick-drying."],
  ["Arc'teryx", "Atom Hoody", "D", 5, "Synthetic insulated hoody with Coreloft insulation and breathable stretch side panels.", { insulation: "synthetic" }],
  ["Arc'teryx", "Cerium Hoody", "D", 6, "Lightweight down hoody with high fill-power goose down and synthetic insulation in moisture-prone zones.", { insulation: "down" }],
  ["Arc'teryx", "Gamma Hoody", "S", 3, "Stretch woven softshell with a brushed backer; wind-resistant and DWR-treated.", { fit: "trim" }],
  ["Arc'teryx", "Beta AR Jacket", "H", 2, "Versatile GORE-TEX hardshell; waterproof, windproof, all-round mountain use.", { fit: "regular" }],
  ["Arc'teryx", "Sabre Jacket", "H", 2, "GORE-TEX ski and snowboard shell with a relaxed fit, helmet-compatible hood and powder skirt.", { fit: "roomy" }],

  // Discovery Expedition
  ["Discovery Expedition", "Long Down Parka", "D", 9, "Knee-length down parka with heavy goose down fill for static city cold.", { insulation: "down" }],
  ["Discovery Expedition", "Boa Fleece Jacket", "F", 6, "High-pile sherpa-style fleece jacket; warm but not wind-resistant."],
  ["Discovery Expedition", "Lightweight Down Jacket", "D", 5, "Lightweight down jacket for shoulder seasons or layering under a shell.", { insulation: "down" }],

  // Uniqlo
  ["Uniqlo", "HEATTECH Crew Neck Long Sleeve T-Shirt", "B", 2, "Thin heat-retaining, moisture-wicking base layer for everyday wear."],
  ["Uniqlo", "HEATTECH Extra Warm Crew Neck T-Shirt", "B", 3, "Thicker, brushed HEATTECH base layer for colder days."],
  ["Uniqlo", "HEATTECH Ultra Warm Crew Neck T-Shirt", "B", 4, "The warmest HEATTECH grade; thick brushed thermal base layer for deep cold."],
  ["Uniqlo", "Fleece Full-Zip Jacket", "F", 4, "Everyday polyester fleece midlayer."],
  ["Uniqlo", "Ultra Light Down Jacket", "D", 4, "Ultra light, packable down jacket; good as a layer under a shell or coat.", { insulation: "down" }],
  ["Uniqlo", "Seamless Down Parka", "D", 7, "Down parka with bonded, seamless baffles that limit wind and moisture getting in.", { insulation: "down" }],
  ["Uniqlo", "BLOCKTECH Parka", "S", 2, "Windproof, water-repellent city shell with a stretch fabric.", { fit: "regular" }],

  // Decathlon
  ["Decathlon", "Wedze BL 500 Ski Base Layer Top", "B", 3, "Midweight synthetic ski base layer that wicks sweat during runs."],
  ["Decathlon", "Quechua MH500 Hiking Fleece", "F", 4, "Midweight hiking fleece jacket; warm, breathable midlayer."],
  ["Decathlon", "Forclaz MT100 Down Jacket", "D", 4, "Lightweight down puffer for trekking; packable.", { insulation: "down" }],
  ["Decathlon", "Quechua MH500 Waterproof Jacket", "H", 2, "Waterproof hiking rain jacket with taped seams.", { fit: "regular" }],
  ["Decathlon", "Wedze 500 Insulated Ski Jacket", "H", 6, "Waterproof ski jacket with padded synthetic insulation and a powder skirt.", { fit: "regular" }],

  // The North Face
  ["The North Face", "100 Glacier Quarter-Zip", "F", 3, "Lightweight 100-weight fleece pullover; the classic light midlayer."],
  ["The North Face", "Denali Jacket", "F", 5, "Heavier recycled fleece jacket with nylon overlays at the shoulders."],
  ["The North Face", "ThermoBall Eco Jacket", "D", 5, "Synthetic insulated jacket using ThermoBall clusters that mimic down loft.", { insulation: "synthetic" }],
  ["The North Face", "1996 Retro Nuptse Jacket", "D", 8, "Boxy, high-loft down puffer jacket; very warm for static cold.", { insulation: "down" }],
  ["The North Face", "Apex Bionic Softshell", "S", 3, "Windproof, water-resistant softshell with a soft brushed interior.", { fit: "regular" }],
  ["The North Face", "Venture 2 Jacket", "H", 1, "Lightweight, packable 2.5L DryVent waterproof rain jacket.", { fit: "regular" }],
  ["The North Face", "Freedom Insulated Jacket", "H", 5, "Waterproof DryVent ski and snowboard jacket with synthetic insulation and a snow skirt.", { fit: "regular" }],

  // Columbia
  ["Columbia", "Omni-Heat Midweight Baselayer Crew", "B", 3, "Midweight base layer with a heat-reflective lining; wicks moisture."],
  ["Columbia", "Steens Mountain Full Zip 2.0", "F", 4, "Classic midweight fleece jacket."],
  ["Columbia", "Powder Lite Jacket", "D", 4, "Synthetic insulated puffer jacket with a heat-reflective lining.", { insulation: "synthetic" }],
  ["Columbia", "Ascender Softshell Jacket", "S", 3, "Water-resistant softshell with a fleece-lined interior.", { fit: "regular" }],
  ["Columbia", "Watertight II Jacket", "H", 1, "Packable Omni-Tech waterproof rain jacket.", { fit: "regular" }],

  // Montbell
  ["Montbell", "ZEO-LINE Middle Weight Round Neck", "B", 3, "Midweight synthetic base layer that wicks moisture and dries quickly."],
  ["Montbell", "Chameece Jacket", "F", 4, "Lightweight, warm fleece jacket; a staple midlayer."],
  ["Montbell", "Plasma 1000 Down Jacket", "D", 4, "Superlight down jacket with very high fill-power down; minimal weight.", { insulation: "down" }],
  ["Montbell", "Superior Down Parka", "D", 5, "Lightweight down parka with a hood; packable.", { insulation: "down" }],
  ["Montbell", "Storm Cruiser Jacket", "H", 2, "GORE-TEX waterproof rain shell for hiking.", { fit: "regular" }],

  // Rab
  ["Rab", "MeCo 165 Long Sleeve Tee", "B", 2, "Lightweight merino-blend base layer tee that resists odour."],
  ["Rab", "Xenair Alpine Light Jacket", "D", 4, "Breathable synthetic insulated jacket for active use in the cold.", { insulation: "synthetic" }],
  ["Rab", "Microlight Alpine Jacket", "D", 5, "Down jacket with a water-resistant outer and hydrophobic down.", { insulation: "down" }],
  ["Rab", "Neutrino Pro Jacket", "D", 8, "Expedition-weight down jacket for very cold, static use.", { insulation: "down" }],
  ["Rab", "Borealis Jacket", "S", 2, "Lightweight, breathable stretch softshell for fast movement.", { fit: "trim" }],
  ["Rab", "Downpour Eco Jacket", "H", 1, "Lightweight 2.5-layer waterproof rain jacket.", { fit: "regular" }],

  // Mammut
  ["Mammut", "Aconcagua ML Jacket", "F", 4, "Midweight fleece midlayer for alpine and winter use."],
  ["Mammut", "Broad Peak IN Hooded Jacket", "D", 6, "Down insulated hooded jacket for cold mountain days.", { insulation: "down" }],
  ["Mammut", "Ultimate VII SO Hooded Jacket", "S", 3, "Windproof softshell with a GORE-TEX Infinium membrane; stretchy and water-repellent.", { fit: "trim" }],
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const STARTER_GARMENTS: Garment[] = rows.map(([brand, name, code, warmth, description, extra]) => ({
  id: `${slug(brand)}--${slug(name)}`,
  brand,
  name,
  code,
  warmth,
  description,
  specs: extra?.specs ?? [],
  insulation: extra?.insulation ?? (code === "D" ? "down" : undefined),
  fit: extra?.fit,
  source: "starter",
}));

export const BRANDS = [...new Set(STARTER_GARMENTS.map((g) => g.brand))];
