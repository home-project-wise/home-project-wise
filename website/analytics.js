/*
 * HomeProjectWise: Google Analytics 4 (measurement ID G-TYJ3R1ZWNJ).
 *
 * Loaded once per page through <script src="analytics.js" defer>, which scripts/rebuild_site_indexes.py
 * adds to every published page at build time (ensure_head_tags). This file is the only place that
 * loads the Google tag. Google Tag Manager is not used.
 *
 * Privacy choices (see docs/GA4-ANALYTICS-PRIVACY-CONSENT-2026-12-17.md):
 *  - sends data only from the production host (no hits from localhost, CI or previews);
 *  - does nothing when the browser sends Global Privacy Control or Do Not Track;
 *  - Consent Mode v2: ad storage and ad signals always denied; analytics storage denied by default in the
 *    EEA, the UK and Switzerland until a consent choice is made (window.hpwAnalytics.consent), granted elsewhere;
 *  - Google signals and ad personalisation are off;
 *  - the Google tag is fetched after the page has loaded (no competition with the page's own content);
 *  - nothing is loaded on a page whose URL carries a sensitive query key (search text, e-mail, token...).
 *    The real Google tag always reports the real page URL for its automatic events, so the only reliable
 *    protection is to not load it there. Custom events send a cleaned page_location (utm_* only).
 */
(function () {
  'use strict';
  var MEASUREMENT_ID = 'G-TYJ3R1ZWNJ';
  var PRODUCTION_HOSTS = ['home-project-wise.github.io'];
  var AWIN_PUBLISHER_ID = '3113845';
  var AWIN_PATHS = ['/cread.php', '/awclick.php', '/pclick.php'];
  var CONSENT_DENIED_REGIONS = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT',
    'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'];
  var SENSITIVE_KEYS = ['q', 's', 'search', 'query', 'keyword', 'keywords', 'email', 'e-mail', 'mail', 'name', 'first_name',
    'last_name', 'phone', 'tel', 'token', 'key', 'password', 'pass', 'auth', 'session', 'sid', 'address', 'zip', 'postcode', 'postal'];
  var KEEP_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

  try {
    if (window.__hpwGa4) { return; }
    window.__hpwGa4 = true;
    if (PRODUCTION_HOSTS.indexOf(String(location.hostname).toLowerCase()) === -1) { return; }
    var nav = window.navigator || {};
    if (nav.globalPrivacyControl === true || nav.doNotTrack === '1' || window.doNotTrack === '1' || nav.msDoNotTrack === '1') { return; }
    if (hasSensitiveQuery()) { return; }
  } catch (e) { return; }

  function hasSensitiveQuery() {
    var params = new URLSearchParams(location.search);
    var found = false;
    params.forEach(function (value, key) { if (SENSITIVE_KEYS.indexOf(String(key).toLowerCase()) !== -1) { found = true; } });
    return found;
  }

  function cleanUrl(raw) {
    try {
      var u = new URL(raw, location.href);
      var keep = [];
      KEEP_PARAMS.forEach(function (k) {
        var v = u.searchParams.get(k);
        if (v) { keep.push(k + '=' + encodeURIComponent(v.slice(0, 100))); }
      });
      return u.origin + u.pathname + (keep.length ? '?' + keep.join('&') : '');
    } catch (e) { return location.origin + location.pathname; }
  }

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  // Consent Mode v2. The region-specific default is declared first; the general default follows.
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'denied', region: CONSENT_DENIED_REGIONS });
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'granted' });

  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });

  // The Google tag is fetched after the page has finished loading, so it never competes with the page's own
  // content. Measured on a slow 4G phone profile, loading it immediately delayed LCP by 0.35 to 0.43 s.
  // Commands queued above (consent, config, events) are processed as soon as the tag arrives.
  function loadGoogleTag() {
    if (document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) { return; }
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + MEASUREMENT_ID;
    (document.head || document.documentElement).appendChild(s);
  }
  function scheduleGoogleTag() {
    if (window.requestIdleCallback) { window.requestIdleCallback(loadGoogleTag, { timeout: 2000 }); }
    else { window.setTimeout(loadGoogleTag, 300); }
  }
  if (document.readyState === 'complete') { scheduleGoogleTag(); } else { window.addEventListener('load', scheduleGoogleTag); }

  // A confirmed Awin link: Awin tracking host, a known click path, a numeric merchant id and OUR publisher id.
  function awinDetails(anchor) {
    try {
      var u = new URL(anchor.getAttribute('href'), location.href);
      var host = u.hostname.toLowerCase();
      if (!(host === 'awin1.com' || /\.awin1\.com$/.test(host))) { return null; }
      if (AWIN_PATHS.indexOf(u.pathname) === -1) { return null; }
      var mid = u.searchParams.get('awinmid');
      if (!mid || !/^\d{1,10}$/.test(mid) || u.searchParams.get('awinaffid') !== AWIN_PUBLISHER_ID) { return null; }
      var dest = null;
      try { dest = new URL(u.searchParams.get('ued') || ''); } catch (e) { dest = null; }
      return {
        link_url: 'https://' + host + u.pathname + '?awinmid=' + mid,
        link_domain: host,
        merchant_id: mid,
        merchant_domain: dest ? dest.hostname.toLowerCase() : '',
        destination_url: dest ? (dest.origin + dest.pathname).slice(0, 100) : '',
        link_text: String(anchor.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80)
      };
    } catch (e) { return null; }
  }

  var last = { el: null, at: 0 };
  function onClick(ev) {
    try {
      if (ev.type === 'auxclick' && ev.button !== 1) { return; }
      var anchor = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!anchor) { return; }
      var details = awinDetails(anchor);
      if (!details) { return; }
      var now = Date.now();
      if (last.el === anchor && now - last.at < 1000) { return; }
      last = { el: anchor, at: now };
      details.page_location = cleanUrl(location.href);
      details.page_path = location.pathname;
      details.transport_type = 'beacon';
      gtag('event', 'affiliate_click', details);
    } catch (e) { /* analytics must never break the page */ }
  }
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);

  // Hook for a future consent banner: window.hpwAnalytics.consent(true | false).
  window.hpwAnalytics = { consent: function (granted) {
    gtag('consent', 'update', { analytics_storage: granted ? 'granted' : 'denied' });
  } };
})();
