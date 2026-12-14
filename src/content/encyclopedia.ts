import type { FigureId } from "../components/figures";

export interface Section {
  heading?: string;
  /** Rendered after the section's paragraphs, before its bullets and table. */
  figure?: FigureId;
  paragraphs?: string[];
  bullets?: string[];
  table?: { columns: string[]; rows: string[][] };
}

export interface Entry {
  id: string;
  title: string;
  group: "Foundations" | "The layers" | "Physics in practice" | "You";
  summary: string;
  sections: Section[];
  related: string[];
}

export const ENTRIES: Entry[] = [
  {
    id: "reading-points",
    title: "Reading warmth points",
    group: "Foundations",
    summary: "Warmth points are a starting estimate for comparing garments, not degrees of temperature.",
    sections: [
      {
        paragraphs: [
          "Every garment gets a 2-character tag: warmth points from 1 to 10 plus a function code (B, F, D, S or H). A thin Heattech top might be 2B, a grid fleece 3F, a big down parka 9D. The points let you compare garments with the same job and sum an outfit quickly.",
          "Points are ordinal and approximate. 5 + 5 is not a guaranteed 10 °C drop in the temperature you can tolerate, and a 6D does not equal two 3Fs. The builder converts conditions into a required score with a simple, visible heuristic: required = 0.4 × (16 − feels-like °C), plus an activity shift and ±2 for personal cold tolerance. That puts 0 °C city walking around 6 points and −18 °C feels-like around 14. Treat the result as a sanity check, not a promise.",
        ],
      },
      { figure: "points-scale" },
      {
        heading: "What shifts the real answer",
        bullets: [
          "Wind: it strips warm air out of permeable layers (see “Why stacking fleeces fails in wind”).",
          "Moisture: rain, wet snow, humidity and your own sweat all conduct heat away.",
          "Compression: puffy insulation only works when its loft can expand.",
          "Activity: a skier on a run makes several times the heat of someone waiting at a bus stop.",
          "You: cold tolerance, body size, fatigue, food and hydration all vary.",
        ],
      },
    ],
    related: ["three-slot", "activity", "wind-chill"],
  },
  {
    id: "heat-loss",
    title: "How the body loses heat",
    group: "Foundations",
    summary: "Five pathways: conduction, convection, radiation, evaporation and respiration. Each layer targets different ones.",
    sections: [
      {
        figure: "heat-loss",
        table: {
          columns: ["Mechanism", "What happens", "Which layer fights it"],
          rows: [
            ["Convection", "Moving air (wind, your own motion) replaces the warm air next to you", "Shell (S/H) blocks it; insulation slows it"],
            ["Conduction", "Direct contact with something colder: a cold bench, wet fabric, snow", "Insulation (F/D); dry layers; sitting pads"],
            ["Radiation", "Infrared heat leaves warm surfaces toward colder surroundings", "Any layer, especially high-loft; reflective linings claim to help"],
            ["Evaporation", "Sweat or rain evaporating takes a lot of heat with it", "Base layer (B) moves sweat; shell keeps rain out"],
            ["Respiration", "You warm and humidify every breath you exhale", "Not clothing: buffs and balaclavas help a little"],
          ],
        },
      },
      {
        paragraphs: [
          "Still air is an excellent insulator; moving air and water are not. Water conducts heat roughly 25 times faster than air, which is why a wet layer can be colder than no layer at all. Almost every layering rule comes back to two goals: trap still air, and keep it dry.",
        ],
      },
    ],
    related: ["loft", "moisture", "wind-fleece"],
  },
  {
    id: "three-slot",
    title: "The 3-Slot Rule",
    group: "Foundations",
    summary: "Base + Insulator + Shell. Each slot has one job; any slot can be empty in mild weather.",
    sections: [
      {
        paragraphs: ["[Base (B)] + [Insulator (F or D)] + [Outer Shell (S or H)] = Total Warmth Score. An empty slot counts as 0."],
        figure: "layer-stack",
        table: {
          columns: ["Code", "Slot", "Job", "Examples"],
          rows: [
            ["B", "Base", "Move sweat off skin; light warmth", "Heattech, merino, Capilene, ZEO-LINE"],
            ["F", "Insulator", "Breathable, active warmth", "Grid fleece, 100/200/300-weight fleece, pile"],
            ["D", "Insulator", "Maximum warmth for weight, best when static", "Down jackets, synthetic puffs"],
            ["S", "Shell", "Block most wind; shed light precipitation; stretch and breathe", "Softshells, wind shells"],
            ["H", "Shell", "Fully waterproof and windproof barrier", "GORE-TEX and other membrane jackets"],
          ],
        },
      },
      {
        heading: "Why slots instead of “more layers”?",
        paragraphs: [
          "Each slot does something the others can't. Two insulators without a shell are still wind-permeable; two shells add almost no warmth. Filling each slot once with the right weight beats stacking several of the same thing, and it keeps the outfit flexible: open, remove or add one slot as conditions change.",
          "Some garments fill two slots. An insulated ski jacket is a shell with built-in insulation, and the auto-tagger flags these as “insulated-shell”. You lose the ability to shed the insulation separately.",
        ],
      },
      {
        heading: "Stacking inside a slot",
        paragraphs: [
          "Three slots don't mean three garments. On a cold chairlift a typical outfit is base + fleece + puffy + shell. The builder lets the base and insulator slots hold two garments each (five in total), ordered inner to outer.",
        ],
        bullets: [
          "A second base layer counts at half value: it isn't against the skin, so it mostly adds bulk.",
          "A second insulator counts at 90%, and a puffy under another insulator is compressed (×0.85).",
          "Two insulators under one shell crowd it: the shell counts as one fit step tighter for compression.",
          "Two fleeces with no shell in wind are still wind-permeable. The builder flags this, because a shell is the better fix.",
        ],
      },
    ],
    related: ["base-layers", "insulators", "shells"],
  },
  {
    id: "base-layers",
    title: "Base layers (B)",
    group: "The layers",
    summary: "The base layer's main job is moisture management. Its warmth is secondary.",
    sections: [
      {
        paragraphs: [
          "A base layer sits against your skin. Its main job is to keep that skin dry by moving sweat outward, where it can evaporate from an outer surface instead of cooling you directly. Warmth comes second and scales with fabric weight (roughly 150 g/m² light, 200 g/m² mid, 250 g/m² and up heavy) and with brushed or grid interiors.",
        ],
        figure: "base-weight",
        bullets: [
          "Merino wool: stays warm-ish when damp and resists odour, but dries slower than synthetics.",
          "Synthetic (polyester/polypropylene): wicks and dries fastest; good for high output.",
          "Heattech-style blends: thin and comfortable for daily, low-output wear. Fibres that absorb moisture can hold sweat during hard exercise.",
          "Cotton: absorbs and holds water, then cools you as it dries. Avoid it as a winter base layer.",
        ],
      },
    ],
    related: ["moisture", "three-slot"],
  },
  {
    id: "insulators",
    title: "Fleece vs down vs synthetic",
    group: "The layers",
    summary: "Fleece breathes and tolerates damp; down gives the most warmth per gram; synthetic sits between.",
    sections: [
      {
        figure: "insulator-compare",
        table: {
          columns: ["", "Fleece (F)", "Down (D)", "Synthetic puff (D)"],
          rows: [
            ["Warmth for weight", "Low–medium", "Highest", "Medium–high"],
            ["Breathability", "High", "Low", "Medium (higher for 'active' insulation)"],
            ["Wind resistance", "Poor on its own", "Fair (tight face fabric)", "Fair"],
            ["When damp", "Keeps most warmth, dries fast", "Clumps, loses loft", "Keeps much of its warmth"],
            ["Packability", "Bulky", "Excellent", "Good"],
            ["Best for", "Moving: hiking, touring", "Static cold: stops, city, camp", "Mixed or wet conditions"],
          ],
        },
      },
      {
        heading: "Fill power vs fill weight",
        paragraphs: [
          "Fill power (e.g. 650, 800, 900) measures down quality: how much volume an ounce of it lofts to. Fill weight (grams of down in the jacket) measures quantity. A jacket with 60 g of 900-fill is lighter, but not warmer, than one with 200 g of 650-fill. The auto-tagger uses fill weight × fill power ÷ 600 as a rough “600-fill-equivalent grams” figure and ignores fill power on its own.",
        ],
      },
    ],
    related: ["loft", "compression", "wind-fleece"],
  },
  {
    id: "shells",
    title: "Softshell vs hardshell",
    group: "The layers",
    summary: "Softshells trade waterproofing for breathability and stretch; hardshells are the waterproof barrier.",
    sections: [
      {
        paragraphs: [
          "Both shells stop the convective heat loss that wind causes. Neither adds much insulation by itself. They score 1–3 points unless lined or insulated, but they protect the insulation underneath, which is where their real value lies.",
        ],
        figure: "shell-map",
        bullets: [
          "Softshell (S): stretch woven face, DWR finish, often a brushed backer. It breathes well and blocks most wind, and is ideal for dry cold and high output. It wets out in sustained rain.",
          "Hardshell (H): a waterproof-breathable membrane with taped seams. It is the only answer for rain and sleet, but breathes less, so you vent with pit zips and the front zip.",
          "Wind shells: ultralight softshells with minimal warmth but a large wind-blocking effect for their weight.",
        ],
      },
      {
        heading: "Which shell for skiing and snowboarding?",
        paragraphs: [
          "At the resort, ski and snowboard guides recommend a waterproof hardshell (or an insulated waterproof ski jacket). It isn't only about falling snow. Kneeling and sitting in snow, falls and wet chairlift seats press water into the fabric, which a softshell's DWR finish can't resist for long. Snowboarders, who sit in snow to strap in, see the most of this. The Outfit Builder treats an H shell as the default for resort skiing and snowboarding: a softshell or no shell there gets a warning and a warmth penalty.",
        ],
        bullets: [
          "Waterproof rating: about 10,000 mm (10k) is the usual minimum for resort use; 15–20k is better for wet snow, rain-prone resorts and lots of sitting.",
          "Ski touring is the exception: the climb is high-output, so a breathable softshell is often worn uphill, with a packable hardshell carried for the descent and for weather that moves in.",
          "A softshell is fine on the slopes as a mid-layer, or as the outer layer on a dry, sunny day if you stay on your feet.",
        ],
      },
    ],
    related: ["wind-fleece", "moisture"],
  },
  {
    id: "loft",
    title: "Loft: why trapped air insulates",
    group: "Physics in practice",
    summary: "Insulation works by holding still air. Thickness, not the fibre itself, does most of the work.",
    sections: [
      {
        paragraphs: [
          "Air is a poor conductor of heat as long as it can't move. Fleece pile, down clusters and synthetic fibres all divide air into millions of small pockets so it can't circulate. Warmth therefore tracks loft, meaning thickness. Anything that removes loft removes warmth: compression, moisture that collapses clusters, and wind that flushes the trapped air out.",
        ],
        figure: "loft",
      },
    ],
    related: ["compression", "wind-fleece", "insulators"],
  },
  {
    id: "wind-fleece",
    title: "Why stacking fleeces fails in wind",
    group: "Physics in practice",
    summary: "Fleece is air-permeable. Each extra fleece adds pockets of air, and wind flushes all of them.",
    sections: [
      {
        paragraphs: [
          "Fleece breathes well because air passes through its open knit. In still air that's fine: the pile holds a warm layer. In wind, cold air is pushed straight through every fleece layer, replacing the warm air almost as quickly as you heat it. Two fleeces are thicker, but they are just as permeable, so their gain in the wind is small.",
          "A thin shell changes the picture. A wind-resistant softshell weighing a few hundred grams over a single fleece keeps the fleece's still air in place, and the fleece starts working again. That's why the builder discounts an unshelled fleece by 10–50% as wind rises, and why it suggests a shell instead of more insulation.",
        ],
        figure: "wind-fleece",
        bullets: [
          "Light breeze (under 8 km/h): fleece works fine on its own.",
          "Breezy (15–30 km/h): expect to lose a large share of its value.",
          "Windy (30 km/h and up), or your own speed on skis or a bike: a shell is not optional.",
        ],
      },
    ],
    related: ["shells", "wind-chill", "heat-loss"],
  },
  {
    id: "compression",
    title: "Compression: puffy under a tight shell",
    group: "Physics in practice",
    summary: "Down only insulates when it can loft. A trim hardshell over a big puffy squashes the warmth out.",
    sections: [
      {
        paragraphs: [
          "Wearing D under H seems logical: the warmest insulator under the most protective shell. But if the shell is cut close, it compresses the down at the shoulders, back and arms, where the loft matters most. The builder discounts down under a trim shell by about 30% and under a regular shell by about 15%. Two insulators under one shell count as one fit step tighter.",
        ],
        figure: "compression",
        bullets: [
          "Size the shell to fit over your insulation, or choose a roomy cut.",
          "Use a thinner puffy (or fleece) under the shell while moving, and pull a big belay parka over everything at stops.",
          "Pack stuffing compresses down too. Shake it out and let it re-loft before you need it.",
        ],
      },
    ],
    related: ["loft", "insulators", "shells"],
  },
  {
    id: "moisture",
    title: "Moisture: sweat, rain and wet insulation",
    group: "Physics in practice",
    summary: "Getting wet from outside (rain) or inside (sweat) is the fastest way to lose warmth.",
    sections: [
      {
        paragraphs: [
          "Outside moisture is handled by the shell: H for rain or sleet, S for dry snow and showers. Inside moisture (sweat) is harder, because it builds up in layers the shell is protecting. When you stop moving, sweat-damp insulation chills you quickly.",
        ],
        figure: "moisture-stack",
        bullets: [
          "“Be bold, start cold”: begin a hike or tour slightly cool, because you will warm up within minutes.",
          "Vent early (zips, hood down) rather than sweating and removing layers later.",
          "Prefer fleece and active synthetics while moving; save down for stops.",
          "Damp, humid cold feels colder than dry cold at the same temperature. The builder subtracts up to 4 °C from the feels-like temperature for moisture.",
        ],
      },
    ],
    related: ["base-layers", "activity", "shells"],
  },
  {
    id: "activity",
    title: "Active vs static warmth",
    group: "Physics in practice",
    summary: "Your metabolism is a heater whose output varies roughly tenfold. Dress for the activity, not just the thermometer.",
    sections: [
      {
        paragraphs: [
          "Resting produces about 1 MET (metabolic equivalent) of heat. Walking is about 3, hiking uphill 6, and ski touring or running 8–10. The same jacket that is perfect at a bus stop will soak you in sweat on a skin track. The builder shifts the required score by activity, and it adds self-generated wind for cycling and downhill skiing.",
        ],
        figure: "activity",
        table: {
          columns: ["Activity", "Approx. METs", "Required-points shift"],
          rows: [
            ["Standing still / waiting", "1–1.5", "+4"],
            ["City walking", "~3", "0 (reference)"],
            ["Commuter cycling", "5–7", "−2, plus ~18 km/h of airflow"],
            ["Resort skiing / snowboarding", "~1.5 on lifts, ~5 on runs", "0, plus ~15 km/h of airflow; waterproof shell expected"],
            ["Winter hiking", "~6", "−3"],
            ["Ski touring / running", "8–10", "−6; carry a hardshell"],
          ],
        },
      },
    ],
    related: ["moisture", "reading-points", "personal"],
  },
  {
    id: "wind-chill",
    title: "Wind chill",
    group: "Physics in practice",
    summary: "The wind chill index estimates how cold exposed skin feels. It is a guide to risk, not a clothing formula.",
    sections: [
      {
        paragraphs: [
          "The builder uses the North American wind chill index (Environment Canada / US NWS): WCI = 13.12 + 0.6215·T − 11.37·V^0.16 + 0.3965·T·V^0.16, with T in °C and V in km/h at 10 m height. It is defined for T ≤ 10 °C and V ≥ 4.8 km/h. For example, −5 °C with a 30 km/h wind gives a wind chill of about −13.",
          "Wind chill describes bare skin. Under a windproof shell your body feels much less of it. That's why the builder applies wind twice: once to the feels-like temperature, and again as a penalty on unshelled fleece.",
        ],
        figure: "wind-chill",
      },
    ],
    related: ["wind-fleece", "heat-loss"],
  },
  {
    id: "personal",
    title: "You: tolerance and extremities",
    group: "You",
    summary: "Individual differences are large. Calibrate the tolerance setting with your own experience.",
    sections: [
      {
        bullets: [
          "Cold tolerance varies with body size, body composition, acclimatisation, fitness, fatigue, food and hydration. The builder's ± 2-point tolerance setting is a blunt tool. Calibrate it: if “dialed in” outfits leave you cold, switch to “runs cold”.",
          "Hands, feet, head and face lose heat fast and are outside the 3-slot model. A good hat and gloves can matter more than another torso layer.",
          "At a wind chill of about −28 °C and below, exposed skin can freeze within minutes. Cover it.",
        ],
        figure: "extremities",
      },
    ],
    related: ["reading-points", "activity"],
  },
];
