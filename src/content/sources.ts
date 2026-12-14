/** External sources the ingestion utilities support. Only these URLs are referenced anywhere in the app. */
export interface SourceInfo {
  id: string;
  name: string;
  links: { label: string; url: string }[];
  provides: string;
  adapter: string;
  command: string;
  caveats: string[];
}

export const SOURCES: SourceInfo[] = [
  {
    id: "amazon",
    name: "UCSD Amazon Review Data (2018 & earlier)",
    links: [
      { label: "2018 release (amazon_v2)", url: "https://cseweb.ucsd.edu/~jmcauley/datasets/amazon_v2/" },
      { label: "Earlier release (links)", url: "https://cseweb.ucsd.edu/~jmcauley/datasets/amazon/links.html" },
    ],
    provides: "Product metadata (title, brand, feature bullets, description, categories) plus reviews. Best text source for bulk tagging.",
    adapter: "tagger/python/layer_tagger/sources/amazon_ucsd.py",
    command: "python -m layer_tagger.cli amazon <meta_file.json.gz> --reviews <reviews_file.json.gz> --brand Columbia --out ../../data/out/amazon.json",
    caveats: [
      "Download the clothing-category metadata yourself, following the dataset's access terms.",
      "Older dumps are Python literals, one per line. The adapter falls back to ast.literal_eval for them.",
      "Review sentiment is attached as a signal for manual review; it never changes the rule-based points.",
    ],
  },
  {
    id: "deepfashion",
    name: "DeepFashion & DeepFashion-MultiModal",
    links: [
      { label: "DeepFashion project page", url: "https://liuziwei7.github.io/projects/DeepFashion.html" },
      { label: "DeepFashion2 repo", url: "https://github.com/switchablenorms/deepfashion2" },
      { label: "DeepFashion-MultiModal repo", url: "https://github.com/yumingj/deepfashion-multimodal" },
    ],
    provides: "Image datasets. MultiModal captions describe garment type and fabric (weak text signal); DeepFashion2 categories give coarse slot hints such as 'long sleeve outwear'.",
    adapter: "tagger/python/layer_tagger/sources/deepfashion.py",
    command: "python -m layer_tagger.cli deepfashion-mm <captions.json>  |  python -m layer_tagger.cli deepfashion2 <annos_dir>",
    caveats: [
      "Expect low confidence: captions rarely mention insulation type or weight.",
      "Use slot hints to join image labels with text-side records, not as warmth tags.",
    ],
  },
  {
    id: "fashion-gen",
    name: "Fashion-Gen",
    links: [
      { label: "FashionGenAttnGAN", url: "https://github.com/menardai/FashionGenAttnGAN" },
      { label: "Fashion-Gen (Wlodder)", url: "https://github.com/Wlodder/Fashion-Gen" },
    ],
    provides: "Product names + expert-written descriptions + category/subcategory, distributed as HDF5.",
    adapter: "tagger/python/layer_tagger/sources/fashion_gen.py",
    command: "python -m layer_tagger.cli fashion-gen <fashiongen_train.h5> --out ../../data/out/fashion_gen.json   (pip install h5py)",
    caveats: ["Inspect your file's keys first; the adapter reads input_name / input_description / input_category / input_subcategory / input_brand."],
  },
  {
    id: "avantlink",
    name: "AvantLink Affiliate API",
    links: [
      { label: "API endpoint / docs", url: "https://www.avantlink.com/api.php" },
      { label: "Technical integration guide", url: "https://support.avantlink.com/hc/en-us/articles/203644699-Affiliate-API-Technical-Integration" },
    ],
    provides: "Live retail product feeds (ProductSearch module): product name, brand, descriptions, category, prices, buy URL.",
    adapter: "tagger/python/layer_tagger/sources/avantlink.py",
    command: "set AVANTLINK_AFFILIATE_ID / AVANTLINK_WEBSITE_ID, then: python -m layer_tagger.cli avantlink --search \"fleece jacket\" --count 50 --out ../../data/out/avantlink.json",
    caveats: [
      "Requires an AvantLink affiliate account. Credentials come from environment variables, never from source code.",
      "Documented limits: 3600 requests/hour, 15000/day.",
      "Check the JSON response shape against your account. The adapter accepts a bare list or a wrapped list.",
    ],
  },
];
