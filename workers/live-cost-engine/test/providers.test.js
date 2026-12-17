import test from 'node:test';
import assert from 'node:assert/strict';
import { extractOffers } from '../src/providers/jsonld.js';
import { createFetcher } from '../src/fetcher.js';
import { parseRobots, isAllowed } from '../src/robots.js';
import { createLiveProvider } from '../src/providers/live.js';
import { searchCandidates } from '../src/providers/brave.js';
import { MERCHANTS } from '../config/merchants.js';
import { NOW } from './helpers.js';

const page = (obj) => `<html><script type="application/ld+json">${JSON.stringify(obj)}</script></html>`;
const product = { '@context': 'https://schema.org', '@type': 'Product', name: 'Portland Cement 94 lb. Bag',
  offers: { '@type': 'Offer', price: '19.98', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: 'https://shop.test/p/1' } };
const res = (status, body = '') => ({ status, text: async () => body, json: async () => JSON.parse(body) });

test('JSON-LD: valid offer, @graph, aggregate offer ignored, bad JSON tolerated', () => {
  const ok = extractOffers(page(product), { sellerLabel: 'Shop', pageUrl: 'https://shop.test/p/1' });
  assert.equal(ok.offers[0].price, 19.98);
  assert.equal(ok.offers[0].availability, 'in_stock');
  assert.equal(ok.offers[0].verified, true);
  const g = extractOffers(page({ '@graph': [product] }), { sellerLabel: 'Shop', pageUrl: 'x' });
  assert.equal(g.offers.length, 1);
  const agg = extractOffers(page({ ...product, offers: { '@type': 'AggregateOffer', lowPrice: '5', highPrice: '9' } }), { sellerLabel: 'Shop', pageUrl: 'x' });
  assert.equal(agg.offers.length, 0);
  assert.equal(agg.issues[0].reason, 'aggregate_offer_ignored');
  const bad = extractOffers('<script type="application/ld+json">{oops</script>', { sellerLabel: 'Shop', pageUrl: 'x' });
  assert.equal(bad.issues[0].reason, 'invalid_jsonld');
  const price = extractOffers(page({ ...product, offers: { ...product.offers, price: 'call us' } }), { sellerLabel: 'S', pageUrl: 'x' });
  assert.equal(price.issues[0].reason, 'jsonld_price_invalid');
});

test('robots matcher: longest match, wildcard, allow wins ties', () => {
  const rules = parseRobots('User-agent: *\nDisallow: /l/search/*\nDisallow: /*Ntt-*\nAllow: /p/\nDisallow: /p/qv/', 'homeprojectwisebot');
  assert.equal(isAllowed(rules, '/p/abc/123'), true);
  assert.equal(isAllowed(rules, '/p/qv/123'), false);
  assert.equal(isAllowed(rules, '/l/search/cement'), false);
  assert.equal(isAllowed(rules, '/b/Ntt-cement'), false);
  const bot = parseRobots('User-agent: HomeProjectWiseBot\nDisallow: /\nUser-agent: *\nAllow: /', 'homeprojectwisebot');
  assert.equal(isAllowed(bot, '/anything'), false);
});

function fetcherFor(map, calls = []) {
  return createFetcher({ fetchImpl: async (u) => { const k = String(u); calls.push(k); const r = map[k]; if (r instanceof Error) throw r; return r || res(404); } });
}

test('fetcher is fail-closed: robots 403/5xx, disallow, 403, 429, captcha, non-https, oversize', async () => {
  const code = async (map, url = 'https://shop.test/p/1') => { try { await fetcherFor(map).fetchPage(url); return 'ok'; } catch (e) { return e.code; } };
  const robotsOk = res(200, 'User-agent: *\nDisallow: /private');
  assert.equal(await code({ 'https://shop.test/robots.txt': res(403) }), 'robots_unavailable');
  assert.equal(await code({ 'https://shop.test/robots.txt': res(503) }), 'robots_unavailable');
  assert.equal(await code({ 'https://shop.test/robots.txt': new Error('net') }), 'robots_unavailable');
  assert.equal(await code({ 'https://shop.test/robots.txt': robotsOk }, 'https://shop.test/private/x'), 'robots_disallowed');
  assert.equal(await code({ 'https://shop.test/robots.txt': robotsOk, 'https://shop.test/p/1': res(403) }), 'blocked');
  assert.equal(await code({ 'https://shop.test/robots.txt': robotsOk, 'https://shop.test/p/1': res(429) }), 'rate_limited');
  assert.equal(await code({ 'https://shop.test/robots.txt': robotsOk, 'https://shop.test/p/1': res(200, '<html>Please complete the CAPTCHA</html>') }), 'blocked');
  assert.equal(await code({}, 'http://shop.test/p/1'), 'insecure_url');
  assert.equal(await code({ 'https://shop.test/robots.txt': res(404), 'https://shop.test/p/1': res(200, '<html>' + 'x'.repeat(1_600_000)) }), 'page_too_large');
  assert.equal(await code({ 'https://shop.test/robots.txt': res(404), 'https://shop.test/p/1': res(200, page(product)) }), 'ok');
});

test('fetcher never retries a blocked page', async () => {
  const calls = [];
  await fetcherFor({ 'https://shop.test/robots.txt': res(404), 'https://shop.test/p/1': res(403) }, calls).fetchPage('https://shop.test/p/1').catch(() => {});
  assert.equal(calls.filter((c) => c.endsWith('/p/1')).length, 1);
});

test('all merchants ship disabled; live provider fetches nothing when none enabled', async () => {
  assert.ok(MERCHANTS.every((m) => m.enabled === false));
  let searched = false;
  const p = createLiveProvider({ search: async () => { searched = true; return []; }, fetcher: {}, apiKey: 'k' });
  const r = await p.find({ material: 'portland-cement', spec: {} }, { now: NOW });
  assert.equal(searched, false);
  assert.deepEqual(r.issues, [{ reason: 'no_merchants_enabled' }]);
});

test('live provider only opens URLs on enabled merchants and caps pages', async () => {
  const merchants = [{ id: 's', label: 'Shop', host: 'shop.test', enabled: true }, { id: 'o', label: 'Off', host: 'off.test', enabled: false }];
  const opened = [];
  const fetcher = { async fetchPage(u) { opened.push(u); return page(product); } };
  const urls = ['https://off.test/p/1', 'http://shop.test/p/2', ...Array.from({ length: 20 }, (_, i) => `https://shop.test/p/${i}`)];
  const p = createLiveProvider({ search: async () => urls, fetcher, apiKey: 'k', merchants });
  const r = await p.find({ material: 'portland-cement', spec: {} }, { now: NOW });
  assert.equal(opened.length, 8);
  assert.ok(opened.every((u) => u.startsWith('https://shop.test/')));
  assert.equal(r.offers.length, 8);
  assert.equal(r.offers[0].retrievedAt, NOW.toISOString());
});

test('live provider: all pages rate limited -> rate_limited error; blocked pages are reported', async () => {
  const merchants = [{ id: 's', label: 'Shop', host: 'shop.test', enabled: true }];
  const mk = (code) => createLiveProvider({ search: async () => ['https://shop.test/p/1'], fetcher: { async fetchPage() { throw Object.assign(new Error(code), { code }); } }, apiKey: 'k', merchants });
  await assert.rejects(() => mk('rate_limited').find({ material: 'portland-cement', spec: {} }, { now: NOW }), { code: 'rate_limited' });
  const b = await mk('blocked').find({ material: 'portland-cement', spec: {} }, { now: NOW });
  assert.deepEqual(b.issues, [{ reason: 'fetch_blocked' }]);
  assert.equal(b.offers.length, 0);
});

test('search provider: URLs only, status mapping, key sent only as header', async () => {
  const seen = [];
  const ok = async (u, o) => { seen.push([String(u), o.headers]); return res(200, JSON.stringify({ web: { results: [{ url: 'https://shop.test/a', description: 'Only $1!' }, {}] } })); };
  assert.deepEqual(await searchCandidates({ apiKey: 'KEY123456', query: 'cement', fetchImpl: ok }), ['https://shop.test/a']);
  assert.ok(!seen[0][0].includes('KEY123456'));
  assert.equal(seen[0][1]['x-subscription-token'], 'KEY123456');
  const st = (s) => searchCandidates({ apiKey: 'k', query: 'q', fetchImpl: async () => res(s) });
  await assert.rejects(st(429), { code: 'rate_limited' });
  await assert.rejects(st(401), { code: 'search_auth' });
  await assert.rejects(st(500), { code: 'search_failed' });
  await assert.rejects(searchCandidates({ query: 'q' }), { code: 'search_not_configured' });
});
