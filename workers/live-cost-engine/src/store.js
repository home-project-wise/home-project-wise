// Offer store. Holds only catalogue-filtered offers per source and material (small), never raw feeds.
export function createMemoryStore() {
  const m = new Map();
  return { async get(k) { return m.has(k) ? JSON.parse(m.get(k)) : null; }, async put(k, v) { m.set(k, JSON.stringify(v)); } };
}

// Cloudflare KV binding (env.OFFERS). 3-day TTL so a dead feed cannot serve ancient prices.
export function createKvStore(kv, ttlSeconds = 3 * 86400) {
  return {
    async get(k) { return kv.get(k, 'json'); },
    async put(k, v) { await kv.put(k, JSON.stringify(v), { expirationTtl: ttlSeconds }); },
  };
}
