import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
function* walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (n === 'node_modules' || n === '.wrangler') continue;
    if (statSync(p).isDirectory()) yield* walk(p); else yield p;
  }
}

test('no credential-looking strings or secret files in the engine tree', () => {
  const patterns = [/BSA[A-Za-z0-9_-]{20,}/, /\bsk-[A-Za-z0-9]{20,}/, /\bghp_[A-Za-z0-9]{20,}/, /AKIA[0-9A-Z]{16}/,
    /(api[_-]?key|token|secret)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}['"]/i];
  for (const f of walk(root)) {
    assert.ok(!/(^|\/)(\.env|\.dev\.vars)/.test(f), `secret file committed: ${f}`);
    if (f.includes('/test/secrets.test.js')) continue;
    const text = readFileSync(f, 'utf8');
    for (const re of patterns) assert.ok(!re.test(text), `${f} matches ${re}`);
  }
});

test('wrangler.toml holds no secret values and free discovery is off by default', () => {
  const toml = readFileSync(join(root, 'wrangler.toml'), 'utf8');
  assert.match(toml, /FREE_DISCOVERY = "false"/);
  assert.ok(!/LIVE_MODE\s*=/.test(toml.replace(/#.*$/gm, "")));
  assert.ok(!/BRAVE_API_KEY\s*=/.test(toml.replace(/#.*$/gm, '')));
});
