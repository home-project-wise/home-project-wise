import { parseWeightLb, parseSheetSqFt, parseThickness, parseLengthFt } from './units.js';

const must = (re, title) => re.test(title);

import { parseWeightKg, parseThicknessMm, hasMetricDimensions } from './units.js';

function exactMetricMaterial(id, label, unit, include, exclude, validate, sanity) {
  return {
    id, label, unit, sanity,
    quantity(title, spec) {
      if (!include.test(title) || exclude.some((r) => r.test(title))) return { error: 'wrong_product' };
      if (!validate(title, spec)) return { error: 'spec_mismatch' };
      return { qty: 1, unit };
    },
  };
}


function weightMaterial(id, label, include, exclude, sanity) {
  return {
    id, label, unit: 'lb', sanity,
    quantity(title, spec) {
      if (!must(include, title) || exclude.some((r) => r.test(title))) return { error: 'wrong_product' };
      const lb = parseWeightLb(title);
      if (!lb) return { error: 'unit_unparseable' };
      if (spec.pack_lb && Number(spec.pack_lb) !== lb) return { error: 'spec_mismatch' };
      return { qty: lb, unit: 'lb' };
    },
  };
}

function sheetMaterial(id, label, include, exclude, defaultThickness, sanity) {
  return {
    id, label, unit: 'sqft', sanity,
    quantity(title, spec) {
      if (!must(include, title) || exclude.some((r) => r.test(title))) return { error: 'wrong_product' };
      const sq = parseSheetSqFt(title);
      const th = parseThickness(title);
      if (!sq || !th) return { error: 'unit_unparseable' };
      if (th !== (spec.thickness || defaultThickness)) return { error: 'spec_mismatch' };
      return { qty: sq, unit: 'sqft' };
    },
  };
}

export const MATERIALS = {
  'portland-cement': weightMaterial('portland-cement', 'Portland cement',
    /portland/i, [/mix/i, /mortar/i, /stucco/i, /grout/i, /patch|repair|sealant/i], { min: 0.05, max: 1.5 }),
  'concrete-mix': weightMaterial('concrete-mix', 'Concrete mix',
    /concrete\s+mix/i, [/crack|patch|repair|sealer|fast.?setting.*post/i], { min: 0.05, max: 1.0 }),
  'drywall-sheet': sheetMaterial('drywall-sheet', 'Drywall panel',
    /drywall|gypsum/i, [/ceiling\s+tile|joint\s+compound|tape|screw/i], '1/2', { min: 0.2, max: 3 }),
  'osb-sheet': sheetMaterial('osb-sheet', 'OSB sheathing',
    /\bosb\b|oriented\s+strand/i, [/plywood|treated/i], '7/16', { min: 0.4, max: 4 }),
  'lumber-2x4': {
    id: 'lumber-2x4', label: '2x4 framing lumber', unit: 'lf', sanity: { min: 0.3, max: 6 },
    quantity(title, spec) {
      if (!/(?<![\d/.])2\s*(?:in\.?|")?\s*[x\u00d7]\s*4(?!\d)(?!\s*(?:ft|feet|foot|'))/i.test(title) || /pressure|treated|cedar|redwood|ground\s+contact|drywall|gypsum|osb|plywood|sheet|panel/i.test(title)) {
        return { error: 'wrong_product' };
      }
      const ft = parseLengthFt(title);
      if (!ft) return { error: 'unit_unparseable' };
      if (spec.length_ft && Number(spec.length_ft) !== ft) return { error: 'spec_mismatch' };
      return { qty: ft, unit: 'lf' };
    },
  },
  ,
  'uk-cement-25kg': exactMetricMaterial('uk-cement-25kg', 'General purpose cement 25kg bag', 'bag',
    /cement/i, [/mortar|concrete mix|rapid set|white cement/i],
    (title, spec) => parseWeightKg(title) === 25 && (!spec.pack_kg || Number(spec.pack_kg) === 25),
    { min: 2, max: 40 }),
  'uk-plasterboard-125mm': exactMetricMaterial('uk-plasterboard-125mm', 'Standard plasterboard 12.5mm 2400x1200mm', 'sheet',
    /plasterboard|gypsum board/i, [/joint compound|tape|screw|ceiling tile/i],
    (title, spec) => parseThicknessMm(title) === 12.5 && (!spec.thickness_mm || Number(spec.thickness_mm) === 12.5)
      && (hasMetricDimensions(title, 2400, 1200) || /2\.88\s*m(?:²|2)/i.test(title)),
    { min: 3, max: 100 }),
  'uk-osb3-18mm': exactMetricMaterial('uk-osb3-18mm', 'OSB3 18mm 2440x1220mm', 'sheet',
    /\bOSB\s*3\b/i, [/plywood|treated/i],
    (title, spec) => parseThicknessMm(title) === 18 && (!spec.thickness_mm || Number(spec.thickness_mm) === 18)
      && hasMetricDimensions(title, 2440, 1220),
    { min: 5, max: 180 }),
  'uk-cls-75x50-24m': exactMetricMaterial('uk-cls-75x50-24m', 'CLS 75x50mm 2.4m', 'length',
    /\bCLS\b/i, [/treated|pressure/i],
    (title, spec) => /75\s*[x×]\s*50\s*mm/i.test(title) && /2\.4\s*m\b/i.test(title)
      && (!spec.length_m || Number(spec.length_m) === 2.4),
    { min: 1, max: 30 }),
  'uk-loft-roll-100mm-11m2': exactMetricMaterial('uk-loft-roll-100mm-11m2', 'Knauf mineral wool loft roll 100mm 11.08m²', 'pack',
    /knauf/i, [/acoustic partition/i],
    (title, spec) => parseThicknessMm(title) === 100 && (!spec.thickness_mm || Number(spec.thickness_mm) === 100)
      && /11[.,]0?8\d?\s*m(?:²|2)/i.test(title),
    { min: 10, max: 180 })

};

export const getMaterial = (id) => (typeof id === 'string' && Object.hasOwn(MATERIALS, id) ? MATERIALS[id] : null);
