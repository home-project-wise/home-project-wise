import { parsePrice, round4 } from './units.js';

const reject = (reason) => ({ ok: false, reason });

export function normalizeOffer(raw, material, { now, maxAgeHours = 24, spec = {}, market }) {
  if (!raw || typeof raw !== 'object') return reject('malformed_offer');
  if (raw.verified !== true) return reject('unverified_offer');
  const price = parsePrice(raw.price);
  if (price == null) return reject('malformed_price');
  if (raw.currency !== market.currency) return reject('currency_mismatch');
  if (typeof raw.seller !== 'string' || !raw.seller.trim()) return reject('missing_seller');
  let url;
  try { url = new URL(raw.url); } catch { return reject('malformed_url'); }
  if (url.protocol !== 'https:') return reject('insecure_url');
  const ts = Date.parse(raw.retrievedAt);
  if (!Number.isFinite(ts)) return reject('malformed_timestamp');
  if (ts > now.getTime() + 60_000) return reject('future_timestamp');
  if (now.getTime() - ts > maxAgeHours * 3_600_000) return reject('stale_offer');
  if (raw.priceValidUntil) {
    const pv = Date.parse(raw.priceValidUntil);
    if (Number.isFinite(pv) && pv < now.getTime()) return reject('expired_offer');
  }
  if (raw.availability === 'out_of_stock' || raw.availability === 'discontinued') return reject('unavailable');
  if (market.taxPolicy === 'exclude_tax' && raw.taxIncluded === true) return reject('tax_basis_mismatch');
  if (market.taxPolicy === 'include_tax' && raw.taxIncluded !== true) return reject('tax_basis_mismatch');
  if (raw.deliveryIncluded === true) return reject('delivery_basis_mismatch');
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 200) : '';
  if (!title) return reject('missing_title');

  const q = material.quantity(title, spec);
  if (q.error) return reject(q.error);
  const unitPrice = round4(price / q.qty);
  if (unitPrice < material.sanity.min || unitPrice > material.sanity.max) return reject('implausible_unit_price');

  return {
    ok: true,
    offer: {
      seller: raw.seller.trim().slice(0, 80),
      url: url.href,
      title,
      price,
      currency: market.currency,
      quantity: q.qty,
      unit: q.unit,
      unitPrice,
      availability: raw.availability || 'unknown',
      retrievedAt: new Date(ts).toISOString(),
      sourceType: raw.sourceType || 'unknown',
      synthetic: raw.synthetic === true,
    },
  };
}

function canonicalUrl(href) {
  const u = new URL(href);
  return `${u.host}${u.pathname.replace(/\/+$/, '')}`.toLowerCase();
}

export function dedupe(offers) {
  const byKey = new Map();
  const duplicates = [];
  for (const o of offers) {
    const keys = [`${o.seller.toLowerCase()}|${canonicalUrl(o.url)}`, `${o.seller.toLowerCase()}|${o.title.toLowerCase()}|${o.price}`];
    const hit = keys.map((k) => byKey.get(k)).find(Boolean);
    if (hit) {
      duplicates.push(o);
      if (Date.parse(o.retrievedAt) > Date.parse(hit.retrievedAt)) Object.assign(hit, o);
      continue;
    }
    for (const k of keys) byKey.set(k, o);
  }
  return { offers: [...new Set(byKey.values())], duplicates: duplicates.length };
}
