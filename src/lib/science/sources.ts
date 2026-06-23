export interface ScienceSource {
  formulaName: string;
  description: string;
  equation: string;
  sourceName: string;
  sourceUrl: string;
  notes: string;
}

export const scienceSources: ScienceSource[] = [
  {
    formulaName: "Mifflin-St Jeor RMR",
    description: "Primary resting metabolic rate estimate when body-fat percentage is not supplied.",
    equation: "Men: 10W + 6.25H - 5A + 5. Women: 10W + 6.25H - 5A - 161.",
    sourceName: "Mifflin MD et al., American Journal of Clinical Nutrition, 1990",
    sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/2305711/",
    notes: "Used as the default because it is practical for general users and needs only age, sex, height, and weight."
  },
  {
    formulaName: "Katch-McArdle / lean-mass RMR",
    description: "Alternative RMR estimate when a body-fat percentage is available.",
    equation: "BMR = 370 + 21.6 x lean body mass in kg.",
    sourceName: "Cunningham JJ, American Journal of Clinical Nutrition, 1980",
    sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/7435418/",
    notes: "Lean mass is useful for physique users, but self-reported body-fat estimates can be noisy."
  },
  {
    formulaName: "TDEE activity multiplier",
    description: "Daily energy estimate from RMR multiplied by activity level.",
    equation: "TDEE = BMR x activity multiplier.",
    sourceName: "Institute of Medicine Dietary Reference Intakes for Energy, 2005",
    sourceUrl: "https://nap.nationalacademies.org/catalog/10490/dietary-reference-intakes-for-energy-carbohydrate-fiber-fat-fatty-acids-cholesterol-protein-and-amino-acids",
    notes: "The app keeps multipliers transparent and treats them as estimates that should be refined by body-weight trends."
  },
  {
    formulaName: "Protein target ranges",
    description: "Goal-specific protein ranges for resistance-trained physique users.",
    equation: "Typical range: 1.6-2.4 g/kg/day, with higher targets during cuts or recomposition.",
    sourceName: "International Society of Sports Nutrition position stand: protein and exercise, 2017",
    sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/28642676/",
    notes: "The engine biases toward the higher end when muscle retention is the priority."
  },
  {
    formulaName: "Safe rate of body-weight change",
    description: "Guardrails for fat loss, maintenance, recomposition, and gaining phases.",
    equation: "Rate targets are expressed as percentage of body weight per week.",
    sourceName: "Helms ER et al., Journal of the International Society of Sports Nutrition, 2014",
    sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/24864135/",
    notes: "The dashboard flags trends that are likely too aggressive for performance or gain quality."
  },
  {
    formulaName: "Energy balance to weight change",
    description: "Estimated scale movement from average daily calorie surplus or deficit.",
    equation: "Weekly kg change = daily energy balance x 7 / 7700.",
    sourceName: "Wishnofsky M, American Journal of Clinical Nutrition, 1958",
    sourceUrl: "https://doi.org/10.1093/ajcn/6.5.542",
    notes: "This is a simple estimate, so the app pairs it with real trend data rather than treating it as exact."
  }
];
