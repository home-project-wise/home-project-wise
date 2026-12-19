import { parsePrice } from '../units.js';
import { MATERIALS } from '../catalog.js';

const err = (code) => Object.assign(new Error(code), { code });
const DEFAULT_AVAIL = { 'in stock': 'in_stock', instock: 'in_stock', available: 'in_stock', 'limited stock': 'limited_stock', 'out of stock': 'out_of_stock', outofstock: 'out_of_stock', discontinued: 'discontinued' };
const MAX_PER_MATERIAL = 500;

export function parseDelimited(text, delimiter) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delimiter) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x !== '')) rows.push(row);
  const [head, ...body] = rows;
  if (!head) return [];
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

export function parseFeed(text, format) {
  if (format === 'csv') return parseDelimited(text, ',');
  if (format === 'tsv') return parseDelimited(text, '\t');
  if (format === 'jsonl') return text.split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  throw err('unsupported_feed_format');
}

const getPath = (obj, path) => String(path).split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

// Maps one feed record to the engine's offer contract. Currency, tax and delivery basis come ONLY from the source's declared
// `fixed` block (sourced to the partner's documentation); they are never inferred from the record.
export function mapRecord(rec, source, feedUpdatedAt) {
  const f = source.mapping.fields;
  const avail = String(getPath(rec, f.availability) ?? '').trim().toLowerCase();
  const raw = getPath(rec, f.price);
  const price = parsePrice(typeof raw === 'number' ? raw : String(raw ?? ''));
  return {
    sellerId: source.sellerId,
    productId: String(getPath(rec, f.productId) ?? ''),
    title: String(getPath(rec, f.title) ?? ''),
    price: price ?? NaN,
    url: String(getPath(rec, f.url) ?? ''),
    currency: f.currency ? String(getPath(rec, f.currency) ?? '') : source.fixed.currency,
    availability: (source.mapping.availabilityMap || DEFAULT_AVAIL)[avail] || 'unknown',
    sourceUpdatedAt: (f.sourceUpdatedAt && getPath(rec, f.sourceUpdatedAt)) || feedUpdatedAt || undefined,
    taxBasis: source.fixed.taxBasis,
    deliveryBasis: source.fixed.deliveryBasis,
    scope: { kind: 'national_online' },
    sourceType: 'feed',
  };
}

const relevant = (title) => Object.values(MATERIALS).map((m) => ({ m, r: m.quantity(title, {}) }))
  .filter((x) => !x.r.error || x.r.error === 'spec_mismatch').map((x) => x.m.id);

// Daily job: fetch the feed, keep only catalogue-relevant records, store a small per-material slice.
export async function ingestFeed({ source, fetchFeed, store, now = () => new Date() }) {
  let res;
  try { res = await fetchFeed(source); } catch (e) { throw err((e && e.code) || 'feed_unavailable'); }
  if (!res || typeof res.text !== 'string') throw err('feed_unavailable');
  const records = parseFeed(res.text, source.mapping.format);
  const lm = res.lastModified ? Date.parse(res.lastModified) : NaN;
  const feedUpdatedAt = Number.isFinite(lm) ? new Date(lm).toISOString() : undefined;
  const per = {};
  let kept = 0;
  for (const rec of records) {
    const offer = mapRecord(rec, source, feedUpdatedAt);
    for (const id of relevant(offer.title)) {
      (per[id] ||= []);
      if (per[id].length < MAX_PER_MATERIAL) { per[id].push(offer); kept += 1; }
    }
  }
  const ingestedAt = now().toISOString();
  for (const [id, offers] of Object.entries(per)) await store.put(`${source.id}|${id}`, { ingestedAt, offers });
  return { records: records.length, kept, perMaterial: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v.length])), ingestedAt };
}

// Request-time read of the ingested national catalogue. Catalogue prices are NATIONAL: never offered for scope=local.
export function createFeedProvider({ source, store }) {
  return {
    name: source.id,
    sellers: [{ id: source.sellerId, label: source.label, hosts: source.hosts }],
    async find({ material }, { scope }) {
      if (scope === 'local') return { offers: [], issues: [{ reason: 'catalogue_is_national_only' }] };
      const slice = await store.get(`${source.id}|${material}`);
      if (!slice) return { offers: [], issues: [{ reason: 'feed_empty' }] };
      return { offers: slice.offers.map((o) => ({ ...o, retrievedAt: slice.ingestedAt })), issues: [] };
    },
  };
}
