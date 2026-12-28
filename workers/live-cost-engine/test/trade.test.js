import test from 'node:test';
import assert from 'node:assert/strict';
import { unitValue, benchmarkFor } from '../src/trade.js';
import worker from '../src/worker.js';

test('unit value needs published quantity for most of the value', () => {
  assert.equal(unitValue('portland-cement', [{ code: '252329', value: 1000, tonnes: 10 }]).value, 100);
  assert.equal(unitValue('portland-cement', [{ code: '252329', value: 1000, tonnes: 0 }]), null);
  assert.equal(unitValue('lumber-2x4', [{ code: '440711', value: 100, tonnes: 1 }, { code: '440712', value: 900, tonnes: 0 }]), null);
});

test('missing or old data gives no number', () => {
  const now = new Date('2026-12-23');
  assert.equal(benchmarkFor('CA', 'osb-sheet', [], now).value, undefined);
  assert.equal(benchmarkFor('DE', 'osb-sheet', [{ market: 'DE', material: 'osb-sheet', year: 2020, value: 1 }], now).reason, 'data_too_old');
});

test('/api/benchmark answers without upstream calls', async () => {
  const res = await worker.fetch(new Request('https://x/api/benchmark?market=DE&material=portland-cement'), {}, {}, { fetchImpl: () => assert.fail('no network') });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'benchmark');
  assert.equal(body.evidenceType, 'trade_unit_value');
  assert.equal(body.value, 108.58);
  assert.match(body.disclosure, /not a retail price/);
});
