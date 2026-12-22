import { parseWeightLb, parseWeightKg, parseSheetSqFt, parseSheetSqM, parseThickness, parseThicknessMm, parseLengthFt, parseLengthM } from './units.js';

const must = (re, title) => re.test(title);

function weightMaterial(id, label, include, exclude, sanity, marketOnly = null) {
  return {
    id, label, unit: 'lb', metricUnit: 'kg', sanity,
    quantity(title, spec, market) {
      if (marketOnly && market?.id !== marketOnly) return { error: 'wrong_market' };
      if (!must(include, title) || exclude.some((r) => r.test(title))) return { error: 'wrong_product' };
      if (market?.id === 'GB' && id === 'concrete-mix' && /postcrete/i.test(title)) return { error: 'wrong_product' };
      const kg = parseWeightKg(title);
      if (market?.id === 'GB' && (spec.pack_kg || kg != null)) {
        if (!kg) return { error: 'unit_unparseable' };
        if (!spec.pack_kg) return { error: 'spec_required' };
        if (Math.abs(Number(spec.pack_kg) - kg) >= 0.01) return { error: 'spec_mismatch' };
        return { qty: kg, unit: 'kg' };
      }
      const lb = parseWeightLb(title);
      if (!lb) return { error: 'unit_unparseable' };
      if (spec.pack_lb && Math.abs(Number(spec.pack_lb) - lb) >= 0.01) return { error: 'spec_mismatch' };
      return { qty: lb, unit: 'lb' };
    },
  };
}

function sheetMaterial(id, label, include, exclude, defaultThickness, sanity) {
  return {
    id, label, unit: 'sqft', metricUnit: 'sqm', metricSanity: { min: 1, max: 20 }, sanity,
    quantity(title, spec, market) {
      if (!must(include, title) || exclude.some((r) => r.test(title))) return { error: 'wrong_product' };
      if (market?.id === 'GB') {
        if (id === 'drywall-sheet' && !/tapered\s+edge/i.test(title)) return { error: 'wrong_product' };
        if (id === 'osb-sheet' && !/\bosb3\b/i.test(title)) return { error: 'wrong_product' };
        const sqm = parseSheetSqM(title);
        const thicknessMm = parseThicknessMm(title);
        if (!sqm || thicknessMm == null) return { error: 'unit_unparseable' };
        if (!spec.thickness_mm) return { error: 'spec_required' };
        if (Math.abs(Number(spec.thickness_mm) - thicknessMm) >= 0.01) return { error: 'spec_mismatch' };
        return { qty: sqm, unit: 'sqm' };
      }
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
    /portland/i, [/white\s+cement/i, /white\s+portland\s+cement/i, /mix/i, /mortar/i, /stucco/i, /grout/i, /patch|repair|sealant/i], { min: 0.05, max: 1.5 }),
  'general-cement': weightMaterial('general-cement', 'Cement (type unspecified)',
    /\bcement\b/i, [/white\s+cement/i, /portland\s+cement/i, /rapid.?set/i, /masonry\s+cement/i, /concrete\s+mix/i, /mortar/i, /stucco/i, /grout/i, /patch|repair|sealant/i, /pallet|bulk/i], { min: 0.05, max: 1.5 }, 'GB'),
  'concrete-mix': weightMaterial('concrete-mix', 'Concrete mix',
    /concrete\s+mix/i, [/crack|patch|repair|sealer|fast.?setting.*post/i], { min: 0.05, max: 1.0 }),
  'drywall-sheet': sheetMaterial('drywall-sheet', 'Drywall panel',
    /drywall|gypsum|plasterboard/i, [/ceiling\s+tile|joint\s+compound|\btape\b|screw/i], '1/2', { min: 0.2, max: 3 }),
  'osb-sheet': sheetMaterial('osb-sheet', 'OSB sheathing',
    /\bosb\d*\b|oriented\s+strand/i, [/plywood|treated/i], '7/16', { min: 0.4, max: 4 }),
  'lumber-2x4': {
    id: 'lumber-2x4', label: '2x4 framing lumber', unit: 'lf', metricUnit: 'm', metricSanity: { min: 1, max: 20 }, sanity: { min: 0.3, max: 6 },
    quantity(title, spec, market) {
      if (/pressure|treated|cedar|redwood|ground\s+contact|drywall|gypsum|osb|plywood|sheet|panel/i.test(title)) {
        return { error: 'wrong_product' };
      }
      if (market?.id === 'GB') {
        if (!/\bC16\b/i.test(title) || !/95\s*[x\u00d7]\s*47\s*mm/i.test(title)) return { error: 'wrong_product' };
        const metres = parseLengthM(title);
        if (!metres) return { error: 'unit_unparseable' };
        if (!spec.length_m) return { error: 'spec_required' };
        if (Math.abs(Number(spec.length_m) - metres) >= 0.01) return { error: 'spec_mismatch' };
        return { qty: metres, unit: 'm' };
      }
      if (!/(?<![\d/.])2\s*(?:in\.?|")?\s*[x\u00d7]\s*4(?!\d)(?!\s*(?:ft|feet|foot|'))/i.test(title)) {
        return { error: 'wrong_product' };
      }
      const ft = parseLengthFt(title);
      if (!ft) return { error: 'unit_unparseable' };
      if (spec.length_ft && Number(spec.length_ft) !== ft) return { error: 'spec_mismatch' };
      return { qty: ft, unit: 'lf' };
    },
  },
};

export const getMaterial = (id) => (typeof id === 'string' && Object.hasOwn(MATERIALS, id) ? MATERIALS[id] : null);
