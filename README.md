# Layer Logic: Winter Layering Encyclopedia & Outfit Rating Explorer

An interactive web app built around a 2-character garment tag (**warmth points 1–10 + function code**)
and the **3-Slot Layering Rule**:

```
[Base (B)] + [Insulator (F or D)] + [Outer Shell (S or H)] = Total Warmth Score   (empty slot = 0)
```

| Code | Meaning | Examples |
|---|---|---|
| `B` | Base layer: moisture-wicking thermal | Heattech, merino, Capilene |
| `F` | Fleece / mid-layer: breathable active warmth | grid fleece, pullovers |
| `D` | Down / synthetic puff: high-loft static insulation | down jackets, insulated puffs |
| `S` | Softshell: wind-resistant, stretchy, water-repellent | softshells, wind shells |
| `H` | Hardshell: waterproof + windproof barrier | membrane rain shells |

> **Warmth points are a starting estimate, not literal degrees.** `5 + 5` is not a guaranteed 10 °C.
> Compressing down (`D`) under a tight shell (`H`) reduces loft. Wind, rain and humidity, activity level and
> personal cold tolerance all shift the real answer. The app shows each of these as an adjustment or a warning.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # TS unit tests + app smoke test (vitest)
npm run build        # type-check + production build

cd tagger/python
python -m unittest discover -s tests -v                       # Python tagger + adapters (stdlib only)
python -m layer_tagger.cli tag ../fixtures/products.json --summary
```

Requires Node 18+ (tested on 24) and Python 3.9+ (tested on 3.10). VS Code tasks for all of these are in `.vscode/tasks.json`.

## Features

1. **Outfit Builder**: pick temperature, wind, precipitation, humidity, activity (standing still, city walking,
   commuter cycling, resort skiing, winter hiking, ski touring) and cold tolerance. Fill the three slots from the catalog
   or with custom points. You get raw vs effective points, a stacked meter against the estimated need, per-slot adjustments,
   warnings (wind stripping fleece, down compression, wet insulation, softshell in rain, puffy while working hard…), and
   catalog suggestions.
2. **Encyclopedia**: 13 entries, each with a figure (two are interactive and reuse the builder's model:
   wind vs stacked fleece, and shell-fit compression), covering heat-loss mechanisms, loft, fleece vs down vs synthetic, why stacked fleeces fail in
   wind, compression, moisture, metabolic activity, wind chill and personal factors. Builder warnings link to the relevant entry.
3. **Catalog**: a starter dataset of 10 brands (Patagonia, Arc'teryx, Discovery Expedition, Uniqlo, Decathlon,
   The North Face, Columbia, Montbell, Rab, Mammut). Each row shows the editorial tag next to the auto-tagger's tag, and
   you can import tagged JSON from the CLIs.
4. **Auto-Tagger playground**: paste product text and see the tag, confidence, per-code scores and the evidence trail.

## Architecture

```
src/
  domain/types.ts        FunctionCode, Slot, Garment, 3-slot mapping
  domain/scoring.ts      wind chill, feels-like, required points, outfit evaluation, suggestions
  domain/catalog.ts      import normalizer (accepts Python or TS CLI output, or raw product text)
  data/garments.ts       starter dataset (10 brands)
  content/               encyclopedia entries, data-source descriptions
  tagger/                TypeScript auto-tagger (+ cli.ts)
  components/            React views (Builder, Encyclopedia, Catalog, Tagger, Sources)
tagger/
  rules.json             ← single source of truth for tagging rules (shared by TS + Python)
  fixtures/products.json ← shared parity fixtures with expected tags
  fixtures/samples/      synthetic files in each external source's shape (for offline tests)
  python/layer_tagger/   Python tagger, CLI, and source adapters
```

### Scoring model (src/domain/scoring.ts)

- **Feels-like** = North American wind chill index (T ≤ 10 °C, V ≥ 4.8 km/h), using ambient wind plus airflow
  you generate yourself (cycling +18 km/h, resort skiing/snowboarding +15 km/h), minus up to 4 °C for moisture (damp air or precipitation).
- **Required points** = `0.4 × (16 − feels-like)` + activity shift (standing +4 … ski touring −6) + tolerance (±2).
- **Layer stacks**: base and insulator slots hold up to 2 garments each, the shell slot 1, with at most 5 in total.
  A second base layer counts ×0.5 and a second insulator ×0.9. A puffy under another insulator is ×0.85. Two insulators
  under one shell count as one fit step tighter. Two fleeces with no shell in wind trigger a warning.
- **Effective points** = layer points with multipliers: unshelled fleece in wind ×0.9 / 0.7 / 0.5; down under a
  trim / regular shell ×0.7 / 0.85; wet down without a hardshell ×0.5 (synthetic ×0.85); softshell in rain ×0.6.
- **Shells for snow sports:** resort skiing/snowboarding expects a waterproof hardshell (H). On the slopes a softshell
  counts ×0.8 and gets a warning (falls, sitting in snow and wet lift seats push water through DWR); no shell gets a
  serious warning and the outermost insulator loses ×0.7 (down) / 0.85 (synthetic) / 0.8 (fleece). Suggestions for
  this activity only use H shells. Ski touring gets an info note to carry a hardshell when climbing in a softshell.
- **Verdict** from the margin (effective − required): too cold / marginal / dialed in / warm / overkill. High-output
  activities get tighter overheating limits.

Every constant is a transparent heuristic for exploration, not a validated physiology model. Tune them in one place.

### Auto-tagger (rules in tagger/rules.json)

1. **Exclude** accessories by title (socks, gloves, hats, bags…).
2. **Function code**: weighted regex evidence per code; title matches ×1.5; ties are broken by precedence `H > S > D > F > B`.
   A shell with strong insulation evidence is flagged `insulated-shell`.
3. **Warmth points**: a per-code baseline, overridden by numeric specs when present:
   base-layer fabric weight (g/m²), **down fill weight × fill power ÷ 600** (fill power alone is quality, not quantity),
   or synthetic insulation g/m². Otherwise the strongest weight-class word applies (ultralight, midweight, expedition,
   300-weight…), plus feature deltas (brushed, vest, 3-in-1, insulated…). The result is clamped to 1–10.
4. **Confidence**: high, medium, low or none, from score and margin. Every decision is kept as evidence.

The TS and Python implementations mirror each other line for line. Change `rules.json`, then run both test suites.
The shared `fixtures/products.json` keeps them in parity.

```bash
npm run tag -- tagger/fixtures/products.json --brief        # TypeScript CLI
npm run tag -- my-products.jsonl --out tagged.json
```

## Plugging in external datasets & feeds

Download the data yourself (respecting each source's terms), then run the matching adapter from `tagger/python`.
Every command accepts `--out FILE`, `--min-confidence`, `--evidence`, `--limit` and `--summary`. Load the output in
**Catalog → Import JSON**.

| Source | Links | Command |
|---|---|---|
| UCSD Amazon Review Data (2018 & earlier) | https://cseweb.ucsd.edu/~jmcauley/datasets/amazon_v2/ · https://cseweb.ucsd.edu/~jmcauley/datasets/amazon/links.html | `python -m layer_tagger.cli amazon meta_<category>.json.gz --reviews <category>.json.gz --brand Patagonia` |
| DeepFashion / DeepFashion2 / DeepFashion-MultiModal | https://liuziwei7.github.io/projects/DeepFashion.html · https://github.com/switchablenorms/deepfashion2 · https://github.com/yumingj/deepfashion-multimodal | `python -m layer_tagger.cli deepfashion-mm captions.json` · `python -m layer_tagger.cli deepfashion2 annos/` |
| Fashion-Gen | https://github.com/menardai/FashionGenAttnGAN · https://github.com/Wlodder/Fashion-Gen | `pip install h5py` then `python -m layer_tagger.cli fashion-gen fashiongen_train.h5` |
| AvantLink Affiliate API | https://www.avantlink.com/api.php · https://support.avantlink.com/hc/en-us/articles/203644699-Affiliate-API-Technical-Integration | `python -m layer_tagger.cli avantlink --search "fleece jacket" --count 50` |

Notes per source:

- **Amazon (UCSD)**: the 2018 metadata uses `title`, `brand`, `feature[]`, `description[]`, `category[]`. Older dumps are
  Python literals (`categories`, string `description`) and the adapter handles both. A keyword pre-filter keeps likely
  layering garments. `--reviews` attaches warm/cold phrase counts as a review signal only; they never change points.
- **DeepFashion**: these are image datasets with little text. MultiModal captions give weak signals (expect low confidence).
  DeepFashion2 categories become coarse `slot_hint`s, useful for joining image labels to text records but not for tagging warmth.
- **Fashion-Gen**: reads `input_name`, `input_description`, `input_category`, `input_subcategory` and `input_brand` from
  HDF5. JSON/JSONL exports with the same keys work without h5py. Check your file's keys first.
- **AvantLink**: uses the ProductSearch module (`module`, `affiliate_id`, `website_id`, `search_term`,
  `search_results_count`, `search_results_fields`, `output=json`). Set `AVANTLINK_AFFILIATE_ID` and `AVANTLINK_WEBSITE_ID`
  as environment variables. The documented limits are 3600 requests/hour and 15000/day. The ProductSearch help reached from
  the api.php page lists a `classic.avantlink.com` host as its base URL; set `AVANTLINK_API_BASE` if your account needs it.
  The support article returned 403 to automated fetches, so compare against it after logging in. `--from-file` tags a saved
  response offline.

The files in `tagger/fixtures/samples/` are **synthetic** records in each source's documented shape, not excerpts of the datasets.

## Data caveats

The starter catalog names real product lines, but its **warmth points are editorial estimates** and its descriptions are
paraphrased summaries, **not manufacturer specs**. Product lines change between seasons. Verify current specs with the brand.
