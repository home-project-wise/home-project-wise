import { getPrices, redact, validateRequest } from './engine.js';
import { createMockProvider } from './providers/mock.js';
import { createLiveProvider } from './providers/live.js';
import { searchCandidates } from './providers/brave.js';
import { createFetcher } from './fetcher.js';

const RATE = { limit: 20, windowMs: 60_000 };
const hits = new Map(); // best-effort, per isolate only. Use a Cloudflare rate-limiting rule for real enforcement.

function rateLimited(ip, nowMs) {
  const h = hits.get(ip);
  if (!h || nowMs > h.resetAt) { hits.set(ip, { count: 1, resetAt: nowMs + RATE.windowMs }); return false; }
  h.count += 1;
  if (hits.size > 5000) hits.clear();
  return h.count > RATE.limit;
}

function cors(env, origin) {
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return allowed.includes(origin) ? { 'access-control-allow-origin': origin, vary: 'origin' } : null;
}

const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });

export function buildProviders(env, deps = {}) {
  const live = env.LIVE_MODE === 'true' && env.BRAVE_API_KEY;
  if (!live) return { mode: 'mock', providers: [createMockProvider()] };
  const fetcher = createFetcher({ fetchImpl: deps.fetchImpl });
  const search = (a) => searchCandidates({ ...a, fetchImpl: deps.fetchImpl });
  return { mode: 'live', providers: [createLiveProvider({ search, fetcher, apiKey: env.BRAVE_API_KEY })] };
}

export default {
  async fetch(request, env = {}, _ctx, deps = {}) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin');
    const corsHeaders = origin ? cors(env, origin) : {};
    if (origin && !corsHeaders) return json({ error: 'origin_not_allowed' }, 403);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...corsHeaders, 'access-control-allow-methods': 'GET, OPTIONS', 'access-control-max-age': '600' } });
    if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, corsHeaders);

    if (url.pathname === '/api/health') {
      const { mode } = buildProviders(env, deps);
      return json({ ok: true, mode }, 200, corsHeaders);
    }
    if (url.pathname !== '/api/price') return json({ error: 'not_found' }, 404, corsHeaders);

    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    if (rateLimited(ip, (deps.nowMs ?? Date.now)())) return json({ error: 'rate_limited' }, 429, { ...corsHeaders, 'retry-after': '60' });

    const q = Object.fromEntries(url.searchParams.entries());
    const check = validateRequest(q);
    if (!check.ok) return json({ status: 'invalid_request', errors: check.errors }, 400, corsHeaders);

    const { mode, providers } = buildProviders(env, deps);
    const secrets = [env.BRAVE_API_KEY].filter(Boolean);
    try {
      const result = await getPrices(q, { providers, mode, secrets, now: deps.now });
      return json(result, 200, corsHeaders);
    } catch (e) {
      return json({ status: 'provider_error', error: redact(e && e.message, secrets) }, 502, corsHeaders);
    }
  },
};
