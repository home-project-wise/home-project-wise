// Parsing helpers. Each returns a number or null; none guesses.
const FT = "(?:ft\\.?|feet|foot|')";

export function parseWeightLb(text) {
  const lb = /(\d+(?:\.\d+)?)\s*-?\s*(?:lb|lbs|pound|pounds)\b/i.exec(text);
  if (lb) return Number(lb[1]);
  const kg = /(\d+(?:\.\d+)?)\s*-?\s*(?:kg|kilograms?)\b/i.exec(text);
  if (kg) return Math.round(Number(kg[1]) * 2.20462 * 1000) / 1000;
  return null;
}

export function parseWeightKg(text) {
  const kg = /(\d+(?:\.\d+)?)\s*-?\s*(?:kg|kilograms?)\b/i.exec(text);
  return kg ? Number(kg[1]) : null;
}

export function parseSheetSqFt(text) {
  const pattern = '(\\d+(?:\\.\\d+)?)\\s*-?\\s*' + FT + '\\s*[x\\u00d7]\\s*(\\d+(?:\\.\\d+)?)\\s*-?\\s*' + FT;
  let m = new RegExp(pattern, 'i').exec(text);
  if (m) return Number(m[1]) * Number(m[2]);
  m = /\b(4)\s*[x\u00d7]\s*(8|10|12)\b(?!\s*(?:in|"))/i.exec(text);
  if (m) return Number(m[1]) * Number(m[2]);
  m = /\b(48)\s*(?:in\.?|")?\s*[x\u00d7]\s*(96|120|144)\s*(?:in\.?|")/i.exec(text);
  if (m) return (Number(m[1]) / 12) * (Number(m[2]) / 12);
  return null;
}

export function parseSheetSqM(text) {
  const m = /\b(\d{3,4}(?:\.\d+)?)\s*(?:mm)?\s*[x\u00d7]\s*(\d{3,4}(?:\.\d+)?)\s*(?:mm)?\b/i.exec(text);
  return m ? (Number(m[1]) * Number(m[2])) / 1_000_000 : null;
}

export function parseThickness(text) {
  const m = /(\d+\/\d+)\s*-?\s*(?:in\.?|inch|")/i.exec(text);
  return m ? m[1] : null;
}

export function parseThicknessMm(text) {
  const m = /(\d+(?:\.\d+)?)\s*mm\b/i.exec(text);
  return m ? Number(m[1]) : null;
}

export function parseLengthFt(text) {
  const pattern = '[x\\u00d7]\\s*(\\d+(?:\\.\\d+)?)\\s*' + FT;
  const m = new RegExp(pattern, 'i').exec(text);
  return m ? Number(m[1]) : null;
}

export function parseLengthM(text) {
  const m = /(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?)\s*(?:length)?\b/i.exec(text);
  return m ? Number(m[1]) : null;
}

export function parsePrice(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 && value <= 20000 ? value : null;
  }
  if (typeof value !== 'string') return null;
  const s = value.trim();
  const match = /^(\$?(?:\d{1,3}(?:,\d{3})+|\d+))(?:\.(\d+))?$/.exec(s);
  if (!match) return null;
  const decimals = match[2] || '';
  // Some valid Product/Offer pages serialize a two-decimal currency value with
  // extra trailing zeroes (for example "12.9500"). Keep exact cents; reject
  // non-zero precision beyond cents instead of silently rounding it.
  if (decimals.length > 2 && /[1-9]/.test(decimals.slice(2))) return null;
  const normalized = decimals.length > 2 ? match[1] + "." + decimals.slice(0, 2) : s;
  const n = Number(normalized.replace(/[$,]/g, ''));
  return n > 0 && n <= 20000 ? n : null;
}

export const round4 = (x) => Math.round(x * 10000) / 10000;
