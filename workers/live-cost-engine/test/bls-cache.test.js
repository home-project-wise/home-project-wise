import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchBlsMarketSignal } from '../src/providers/bls-ppi.js';

const ok = { status: 200, json: async () => ({ status: 'REQUEST_SUCCEEDED', Results: { series: [{ seriesID: 'WPU1322', data: [{ year: '2026', period: 'M11', value: '356.34' }] }] } }) };
const refused = { status: 200, json: async () => ({ status: 'REQUEST_NOT_PROCESSED', message: ['daily threshold'] }) };
const memory = () => { const m = new Map(); return { get: async (k) => (m.has(k) ? JSON.parse(m.get(k)) : null), put: async (k, v) => { m.set(k, v); } }; };

test('BLS signal is cached and survives a refused refresh', async () => {
  const cache = memory();
  const urls = [];
  let reply = ok;
  const fetchImpl = async (url) => { urls.push(url); return reply; };
  const run = (now) => fetchBlsMarketSignal('portland-cement', { fetchImpl, cache, apiKey: 'k', now: () => now });
  const t = Date.parse('2026-12-27T00:00:00Z');
  assert.equal((await run(t)).status, 'index_signal');
  await run(t + 3_600_000);
  assert.equal(urls.length, 1);
  assert.match(urls[0], /registrationkey=k$/);
  reply = refused;
  const stale = await run(t + 25 * 3_600_000);
  assert.equal(stale.source.retrievedAt, '2026-12-27T00:00:00.000Z');
  assert.equal(urls.length, 2);
});

test('a refusal with no cached copy is still an error', async () => {
  await assert.rejects(fetchBlsMarketSignal('portland-cement', { fetchImpl: async () => refused, cache: memory() }), { code: 'bls_response_invalid' });
});
