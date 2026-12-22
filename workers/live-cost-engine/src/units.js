// Parsing helpers. Each returns a number or null; none guesses.
const FT = "(?:ft\\.?|feet|foot|')";

export function parseWeightLb(text) {
  const lb = /(\d+(?:\.\d+)?)\s*-?\s*(?:lb|lbs|pound|pounds)\b/i.exec(text);
  if (lb) return Number(lb[1]);
  const kg = /(\d+(?:\.\d+)?)\s*-?\s*(?:kg|kilograms?)\b/i.exec(text);
  if (kg) return Math.round(Number(kg[1]) * 2.20462 * 1000) / 1000;
  return null;
}

export function parseSheetSqFt(text) {
  let m = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${FT}\\s*[x\u00d7]\\s*(\\d+(?:\\.\\d+)?)\\s*${FT}`, 'i').exec(text);
  if (m) return Number(m[1]) * Number(m[2]);
  m = /\b(4)\s*[x\u00d7]\s*(8|10|12)\b(?!\s*(?:in|"))/i.exec(text);
  if (m) return Number(m[1]) * Number(m[2]);
  m = /\b(48)\s*(?:in\.?|")?\s*[x\u00d7]\s*(96|120|144)\s*(?:in\.?|")/i.exec(text);
  if (m) return (Number(m[1]) / 12) * (Number(m[2]) / 12);
  return null;
}

export function parseThickness(text) {
  const m = /(\d+\/\d+)\s*(?:in\.?|inch|")/i.exec(text);
  return m ? m[1] : null;
}

export function parseLengthFt(text) {
  const m = new RegExp(`[x\u00d7]\\s*(\\d+(?:\\.\\d+)?)\\s*${FT}`, 'i').exec(text);
  return m ? Number(m[1]) : null;
}

export function parsePrice(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 && value <= 20000 ? value : null;
  }
  if (typeof value !== 'string') return null;
  const s = value.trim();
  if (!/^\$?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s.replace(/[$,]/g, ''));
  return n > 0 && n <= 20000 ? n : null;
}

export const round4 = (x) => Math.round(x * 10000) / 10000;


export function parseWeightKg(text) {
  const kg = /(\d+(?:\.\d+)?)\s*-?\s*(?:kg|kilograms?)\b/i.exec(text);
  return kg ? Number(kg[1]) : null;
}

export function parseThicknessMm(text) {
  const mm = /(\d+(?:\.\d+)?)\s*mm\b/i.exec(text);
  return mm ? Number(mm[1]) : null;
}

export function hasMetricDimensions(text, widthMm, heightMm) {
  const m = /(\d{3,4})\s*(?:mm)?\s*[x×]\s*(\d{3,4})\s*(?:mm)?/i.exec(text);
  if (!m) return false;
  const a = Number(m[1]), b = Number(m[2]);
  return (a === widthMm && b === heightMm) || (a === heightMm && b === widthMm);
}
