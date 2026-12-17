import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { buildProviders } from '../src/worker.js';
import { NOW } from './helpers.js';

const ORIGIN = 'https://home-project-wise.github.io';
const env = { ALLOWED_ORIGINS: ORIGIN };
const req = (path, init = {}) => new Request(`https://engine.test${path}`, init);
const call = (path, init, e = env, deps = {}) => worker.fetch(req(path, init), e, null, { now: () => NOW, ...deps });

test('works in mock mode with no secrets configured', async () => {
  assert.equal(buildProviders({}).mode, 'mock');
  const r = await call('/api/price?material=portland-cement&zip=94101');
  assert.equal(r.status, 200);
  const b = await r.json();
  assert.equal(b.mode, 'mock');
  assert.equal(b.synthetic, true);
  assert.equal(b.status, 'range');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const h = await (await call('/api/health')).json();
  assert.deepEqual(h, { ok: true, mode: 'mock' });
});

test('LIVE_MODE without a key stays in mock mode', () => {
  assert.equal(buildProviders({ LIVE_MODE: 'true' }).mode, 'mock');
  assert.equal(buildProviders({ LIVE_MODE: 'false', BRAVE_API_KEY: 'k12345678' }).mode, 'mock');
  assert.equal(buildProviders({ LIVE_MODE: 'true', BRAVE_API_KEY: 'k12345678' }).mode, 'live');
});

test('validation errors are 400; unknown routes 404; non-GET 405', async () => {
  assert.equal((await call('/api/price?material=x&zip=1')).status, 400);
  assert.equal((await call('/nope')).status, 404);
  assert.equal((await call('/api/price', { method: 'POST' })).status, 405);
});

test('CORS: only the configured origin; preflight works', async () => {
  const ok = await call('/api/price?material=osb-sheet&zip=10001', { headers: { origin: ORIGIN } });
  assert.equal(ok.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal((await call('/api/price?material=osb-sheet&zip=10001', { headers: { origin: 'https://evil.test' } })).status, 403);
  const pre = await call('/api/price', { method: 'OPTIONS', headers: { origin: ORIGIN } });
  assert.equal(pre.status, 204);
});

test('best-effort rate limit returns 429', async () => {
  let last;
  for (let i = 0; i < 25; i++) last = await call('/api/price?material=osb-sheet&zip=10001', { headers: { 'cf-connecting-ip': '9.9.9.9' } });
  assert.equal(last.status, 429);
  assert.equal(last.headers.get('retry-after'), '60');
});

test('live mode: provider failure surfaces as provider_error and the key never leaks', async () => {
  const KEY = 'SECRET-KEY-VALUE-123456';
  const deps = { fetchImpl: async () => { throw new Error(`network down for ${KEY}`); } };
  const r = await call('/api/price?material=portland-cement&zip=94101', { headers: { 'cf-connecting-ip': '8.8.8.8' } }, { ...env, LIVE_MODE: 'true', BRAVE_API_KEY: KEY }, deps);
  const text = await r.text();
  assert.ok(!text.includes(KEY));
  assert.match(text, /insufficient_evidence|provider_error/);
  const b = JSON.parse(text);
  assert.equal(b.mode, 'live');
  assert.deepEqual(b.offers, []);
});
