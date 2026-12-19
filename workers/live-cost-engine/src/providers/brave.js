// Candidate-URL search. Returns URLs only; snippets are never treated as prices.
// Brave's terms (updated 2026-09-01) restrict storing or caching results, so nothing is cached here.
const err = (code) => Object.assign(new Error(code), { code });

export async function searchCandidates({ apiKey, query, fetchImpl = globalThis.fetch, count = 20 }) {
  if (!apiKey) throw err('search_not_configured');
  const u = new URL('https://api.search.brave.com/res/v1/web/search');
  u.searchParams.set('q', query);
  u.searchParams.set('count', String(count));
  u.searchParams.set('country', 'us');
  let res;
  try { res = await fetchImpl(u, { headers: { accept: 'application/json', 'x-subscription-token': apiKey }, signal: AbortSignal.timeout(8000) }); }
  catch { throw err('search_failed'); }
  if (res.status === 429) throw err('rate_limited');
  if (res.status === 401 || res.status === 403) throw err('search_auth');
  if (res.status !== 200) throw err('search_failed');
  let body;
  try { body = await res.json(); } catch { throw err('search_failed'); }
  const results = (body && body.web && Array.isArray(body.web.results)) ? body.web.results : [];
  return results.map((r) => r && r.url).filter((x) => typeof x === 'string');
}
