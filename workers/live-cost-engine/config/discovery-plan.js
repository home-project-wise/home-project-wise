// Monthly discovery policy for the Live Cost Intelligence engine.
// Hard cap shared by all markets. US and GB are phase one; Canada and Europe stay queued
// until both primary markets pass their live evidence and freshness gates.
export const MONTHLY_SEARCH_CAP = 250;

export const MARKETS = {
  US: { name: 'United States', locale: 'en-US', currency: 'USD', language: 'en', searchCountry: 'us', priority: 1, monthlyBudget: 150, enabled: true, units: 'imperial' },
  GB: { name: 'United Kingdom', locale: 'en-GB', currency: 'GBP', language: 'en', searchCountry: 'uk', priority: 2, monthlyBudget: 100, enabled: true, units: 'metric_and_imperial' },
  CA: { name: 'Canada', locale: 'en-CA', currency: 'CAD', language: 'en', searchCountry: 'ca', priority: 3, monthlyBudget: 0, enabled: false, phase: 2, units: 'metric_and_imperial' },
  FR: { name: 'France', locale: 'fr-FR', currency: 'EUR', language: 'fr', searchCountry: 'fr', priority: 4, monthlyBudget: 0, enabled: false, phase: 3, units: 'metric' },
  DE: { name: 'Germany', locale: 'de-DE', currency: 'EUR', language: 'de', searchCountry: 'de', priority: 4, monthlyBudget: 0, enabled: false, phase: 3, units: 'metric' },
  IT: { name: 'Italy', locale: 'it-IT', currency: 'EUR', language: 'it', searchCountry: 'it', priority: 4, monthlyBudget: 0, enabled: false, phase: 3, units: 'metric' },
  ES: { name: 'Spain', locale: 'es-ES', currency: 'EUR', language: 'es', searchCountry: 'es', priority: 4, monthlyBudget: 0, enabled: false, phase: 3, units: 'metric' },
  NL: { name: 'Netherlands', locale: 'nl-NL', currency: 'EUR', language: 'nl', searchCountry: 'nl', priority: 4, monthlyBudget: 0, enabled: false, phase: 3, units: 'metric' },
};

// Search families are intentionally broader than today's five calculator mappings.
// A family is only eligible for a public range after a material/spec/unit mapping exists.
export const MATERIAL_FAMILIES = [
  { id: 'cement', label: 'Portland cement', terms: { US: ['portland cement 94 lb bag price'], GB: ['portland cement 25kg bag price'], CA: ['portland cement 40kg bag price'] }, calculatorMaterial: 'portland-cement' },
  { id: 'concrete-mix', label: 'Ready-mix and bagged concrete mix', terms: { US: ['concrete mix 60 lb 80 lb bag price'], GB: ['postcrete concrete mix 20kg price'], CA: ['concrete mix 30kg bag price'] }, calculatorMaterial: 'concrete-mix' },
  { id: 'drywall', label: 'Drywall and plasterboard', terms: { US: ['1/2 inch drywall 4x8 sheet price'], GB: ['12.5mm plasterboard 2400x1200 price'], CA: ['1/2 inch drywall 4x8 sheet price'] }, calculatorMaterial: 'drywall-sheet' },
  { id: 'osb', label: 'OSB sheathing', terms: { US: ['7/16 OSB 4x8 sheet price'], GB: ['OSB3 11mm 2440x1220 price'], CA: ['7/16 OSB 4x8 sheet price'] }, calculatorMaterial: 'osb-sheet' },
  { id: 'framing-lumber', label: 'Framing lumber', terms: { US: ['2x4 framing lumber 8 ft price'], GB: ['C16 timber 47x100 price per metre'], CA: ['2x4 SPF lumber 8 ft price'] }, calculatorMaterial: 'lumber-2x4' },
  { id: 'plywood', label: 'Plywood sheets', terms: { US: ['construction plywood 1/2 inch 4x8 price'], GB: ['structural plywood 12mm 2440x1220 price'], CA: ['construction plywood 1/2 inch 4x8 price'] } },
  { id: 'insulation', label: 'Thermal insulation', terms: { US: ['fiberglass batt insulation R13 price per pack'], GB: ['mineral wool insulation 100mm price per pack'], CA: ['fiberglass batt insulation R12 price per pack'] } },
  { id: 'roofing', label: 'Roofing shingles and tiles', terms: { US: ['asphalt roofing shingles bundle price'], GB: ['concrete roof tiles price per square metre'], CA: ['asphalt roof shingles bundle price'] } },
  { id: 'floor-tile', label: 'Ceramic and porcelain floor tile', terms: { US: ['porcelain floor tile price per square foot'], GB: ['porcelain floor tiles price per square metre'], CA: ['porcelain floor tile price per square foot'] } },
  { id: 'laminate-flooring', label: 'Laminate flooring', terms: { US: ['laminate flooring price per square foot'], GB: ['laminate flooring price per square metre'], CA: ['laminate flooring price per square foot'] } },
  { id: 'vinyl-flooring', label: 'Luxury vinyl plank flooring', terms: { US: ['luxury vinyl plank flooring price per square foot'], GB: ['LVT click flooring price per square metre'], CA: ['vinyl plank flooring price per square foot'] } },
  { id: 'carpet', label: 'Carpet', terms: { US: ['carpet flooring price per square yard'], GB: ['carpet price per square metre'], CA: ['carpet flooring price per square foot'] } },
  { id: 'interior-paint', label: 'Interior wall paint', terms: { US: ['interior wall paint 1 gallon price'], GB: ['interior emulsion paint 5 litre price'], CA: ['interior wall paint 3.78 litre price'] } },
  { id: 'exterior-paint', label: 'Exterior paint', terms: { US: ['exterior house paint 1 gallon price'], GB: ['exterior masonry paint 5 litre price'], CA: ['exterior house paint 3.78 litre price'] } },
  { id: 'primer', label: 'Paint primer', terms: { US: ['interior primer 1 gallon price'], GB: ['wall primer 5 litre price'], CA: ['interior primer 3.78 litre price'] } },
  { id: 'wallpaper', label: 'Wallpaper', terms: { US: ['wallpaper roll price coverage'], GB: ['wallpaper roll price coverage'], CA: ['wallpaper roll price coverage'] } },
  { id: 'joint-compound', label: 'Drywall joint compound', terms: { US: ['drywall joint compound 4.5 gallon price'], GB: ['jointing compound 10kg price'], CA: ['drywall joint compound 17 litre price'] } },
  { id: 'thinset-grout', label: 'Tile adhesive and grout', terms: { US: ['thinset mortar 50 lb bag price'], GB: ['tile adhesive 20kg grout price'], CA: ['tile mortar 22.7kg bag price'] } },
  { id: 'bricks-blocks', label: 'Bricks and concrete blocks', terms: { US: ['concrete masonry block price each'], GB: ['engineering bricks price each'], CA: ['concrete blocks price each'] } },
  { id: 'aggregate', label: 'Sand and aggregate', terms: { US: ['concrete sand bulk price per ton'], GB: ['building sand bulk bag price'], CA: ['concrete sand price per tonne'] } },
];

export const PROVIDERS = {
  tavily: { enabled: true, role: 'public_web_discovery', env: 'TAVILY_API_KEY', spendMode: 'free_monthly_credits', monthlyHardCap: 250, paidFallback: false, productionStatus: 'free_only' },
  serpapi: { enabled: false, role: 'shopping_discovery', env: 'SERPAPI_API_KEY', spendMode: 'paid_or_trial', productionStatus: 'disabled_free_only_policy' },
  dataforseo: { enabled: false, role: 'shopping_products_and_sellers', env: 'DATAFORSEO_LOGIN_AND_PASSWORD', spendMode: 'pay_per_result', productionStatus: 'disabled_free_only_policy', budgetGuardUsd: 0 },
  brightdata: { enabled: false, role: 'direct_public_catalogue_extraction', env: 'BRIGHTDATA_API_TOKEN', spendMode: 'per_successful_record', productionStatus: 'disabled_free_only_policy', budgetGuardUsd: 0 },
  priceapi: { enabled: false, role: 'international_price_comparison', env: 'PRICEAPI_TOKEN', spendMode: 'credits', productionStatus: 'blocked_pending_written_third_party_data_rights' },
};

// The initial phase is fixed and auditable. Later reallocation is allowed only within the cap
// and only from a market/material that already meets its freshness and coverage gate.
export const COVERAGE_GATES = {
  minimumDistinctSellers: 3,
  minimumComparableOffers: 6,
  maxObservationAgeDays: 45,
  minimumMaterialCoverageRatio: 0.8,
  canadaActivationRequiresPrimaryMarketsPass: true,
  euActivationRequiresPrimaryMarketsPass: true,
  euActivationRequiresCanadaPass: true,
};
