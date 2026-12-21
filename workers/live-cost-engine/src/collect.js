import base, { toPublicPriceResponse } from './worker.js';
import { getPrices, validateRequest } from './engine.js';
import { createTavilyProvider } from './providers/tavily.js';

// US first. Each job costs one basic-search credit per refresh.
export const JOBS = [
  ['portland-cement', 'pack_lb', '94'], ['concrete-mix', 'pack_lb', '80'], ['concrete-mix', 'pack_lb', '60'],
  ['drywall-sheet', 'thickness', '1/2'], ['drywall-sheet', 'thickness', '5/8'],
  ['osb-sheet', 'thickness', '7/16'], ['osb-sheet', 'thickness', '1/2'],
  ['lumber-2x4', 'length_ft', '8'], ['lumber-2x4', 'length_ft', '10'],
].map(([material, field, value]) => ({ material, field, value, key: `US:${material}:${value}` }));

const REFRESH_MS = 7 * 86_400_000;
const STALE_MS = 9 * 86_400_000;

// One job per tick keeps CPU low. A failed attempt also waits a week, so credits cannot drain.
export async function collectNext(env, deps = {}) {
  const now = deps.now ? deps.now() : new Date();
  const state = (await env.PRICES.get('state', 'json')) || {};
  const job = JOBS.find((j) => !state[j.key] || now - Date.parse(state[j.key].at) >= REFRESH_MS);
  if (!job) return null;
  state[job.key] = { at: now.toISOString(), status: 'started' };
  await env.PRICES.put('state', JSON.stringify(state));

  let body = null;
  const fetchImpl = async (url, options) => {
    const res = await (deps.fetchImpl || fetch)(url, options);
    body = res.status === 200 ? await res.json() : null;
    return { status: res.status, json: async () => body };
  };
  const provider = createTavilyProvider({ apiKey: env.TAVILY_API_KEY, fetchImpl });
  const result = await getPrices({ material: job.material, zip: '10001', scope: 'national', [job.field]: job.value },
    { providers: [provider], mode: 'live', now: () => now, maxAgeHours: 36 });

  const pages = (body?.results || []).map((r) => ({ url: r.url, title: r.title, score: r.score, raw: String(r.raw_content || '').slice(0, 20000) }));
  if (pages.length) await env.PRICES.put(`raw:${job.key}`, JSON.stringify(pages));
  // Never overwrite the last good prices with an empty collection.
  if (result.offers?.length) await env.PRICES.put(`price:${job.key}`, JSON.stringify(toPublicPriceResponse(result)));
  state[job.key] = { at: now.toISOString(), status: result.status, pages: pages.length, offers: result.offers?.length || 0, rejected: result.rejected, errors: result.providerErrors };
  await env.PRICES.put('state', JSON.stringify(state));
  return state[job.key];
}

async function stored(request, env, deps) {
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim());
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600', vary: 'origin' };
  const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
  if (origin) {
    if (!allowed.includes(origin)) return reply({ error: 'origin_not_allowed' }, 403);
    headers['access-control-allow-origin'] = origin;
  }
  const q = Object.fromEntries(url.searchParams.entries());
  const check = validateRequest(q);
  if (!check.ok) return reply({ status: 'invalid_request', errors: check.errors }, 400);
  const first = JOBS.find((j) => j.material === q.material);
  const key = first && `US:${q.material}:${q[first.field] || first.value}`;
  const saved = key && q.scope !== 'local' && (!q.market || q.market === 'US') ? await env.PRICES.get(`price:${key}`, 'json') : null;
  const now = deps.now ? deps.now() : new Date();
  if (!saved || now - Date.parse(saved.retrievedAt) > STALE_MS) {
    return reply({ status: 'insufficient_evidence', confidence: 'none', offers: [], message: 'There is not enough verified market data to calculate a reliable price yet.' });
  }
  return reply(saved);
}

export default {
  async fetch(request, env = {}, ctx, deps = {}) {
    if (env.PRICES && request.method === 'GET' && new URL(request.url).pathname === '/api/price') return stored(request, env, deps);
    return base.fetch(request, env, ctx, deps);
  },
  async scheduled(event, env = {}, ctx, deps = {}) {
    if (env.PRICES && env.TAVILY_API_KEY) await collectNext(env, deps);
  },
};
