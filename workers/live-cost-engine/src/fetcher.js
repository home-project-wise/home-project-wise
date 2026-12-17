import { parseRobots, isAllowed } from './robots.js';

export const USER_AGENT = 'HomeProjectWiseBot/0.1 (+https://home-project-wise.github.io/home-project-wise/)';
const err = (code) => Object.assign(new Error(code), { code });
const CAPTCHA = /captcha|are you a human|access denied|px-captcha|cf-chl|unusual traffic/i;

// Polite, fail-closed page fetcher. No retries, no proxies, no header spoofing, no CAPTCHA/login bypass.
export function createFetcher({ fetchImpl = globalThis.fetch, timeoutMs = 8000, maxBytes = 1_500_000 } = {}) {
  const robotsCache = new Map();

  async function robotsFor(origin) {
    if (robotsCache.has(origin)) return robotsCache.get(origin);
    let res;
    try { res = await fetchImpl(`${origin}/robots.txt`, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(timeoutMs) }); }
    catch { throw err('robots_unavailable'); }
    let rules;
    if (res.status === 200) rules = parseRobots(await res.text(), 'homeprojectwisebot');
    else if (res.status === 404 || res.status === 410) rules = [];
    else throw err('robots_unavailable');
    robotsCache.set(origin, rules);
    return rules;
  }

  return {
    async fetchPage(href) {
      const u = new URL(href);
      if (u.protocol !== 'https:') throw err('insecure_url');
      const rules = await robotsFor(u.origin);
      if (!isAllowed(rules, u.pathname + u.search)) throw err('robots_disallowed');
      let res;
      try { res = await fetchImpl(u.href, { headers: { 'user-agent': USER_AGENT, accept: 'text/html' }, redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) }); }
      catch { throw err('fetch_failed'); }
      if (res.status === 429) throw err('rate_limited');
      if ([401, 403, 451, 503].includes(res.status)) throw err('blocked');
      if (res.status !== 200) throw err('fetch_failed');
      const html = await res.text();
      if (html.length > maxBytes) throw err('page_too_large');
      if (CAPTCHA.test(html.slice(0, 20000)) && !/application\/ld\+json/i.test(html)) throw err('blocked');
      return html;
    },
  };
}
