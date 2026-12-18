/*
 * HomeProjectWise GA4. No Google request or analytics storage before an explicit
 * visitor choice. Consent is stored locally; reject means no Google tag or cookieless pings.
 */
(function () {
  'use strict';
  var ID = 'G-TYJ3R1ZWNJ';
  var HOST = 'home-project-wise.github.io';
  var KEY = 'hpw_analytics_consent_v1';
  var PUBLISHER = '3113845';
  var PATHS = ['/cread.php', '/awclick.php', '/pclick.php'];
  var SENSITIVE = ['q','s','search','query','keyword','keywords','email','e-mail','mail','name','first_name',
    'last_name','phone','tel','token','key','password','pass','auth','session','sid','address','zip','postcode','postal'];
  var KEEP = ['utm_source','utm_medium','utm_campaign','utm_term','utm_content'];
  var ready = false;
  var banner = null;
  var clickHandler = null;
  var auxHandler = null;
  var scrollHandler = null;
  var internalHandler = null;
  var calcStartHandler = null;
  var calcSubmitHandler = null;

  function optedOut() {
    var n = window.navigator || {};
    return n.globalPrivacyControl === true || n.doNotTrack === '1' ||
      window.doNotTrack === '1' || n.msDoNotTrack === '1';
  }
  function sensitiveUrl() {
    var p = new URLSearchParams(location.search), found = false;
    p.forEach(function (_, k) { if (SENSITIVE.indexOf(String(k).toLowerCase()) !== -1) found = true; });
    return found;
  }
  function readChoice() {
    try { return localStorage.getItem(KEY); } catch (_) { return null; }
  }
  function saveChoice(value) {
    try { localStorage.setItem(KEY, value); } catch (_) {}
  }
  function cleanUrl(raw) {
    try {
      var u = new URL(raw, location.href), q = [];
      KEEP.forEach(function (k) {
        var v = u.searchParams.get(k);
        if (v) q.push(k + '=' + encodeURIComponent(v.slice(0, 100)));
      });
      return u.origin + u.pathname + (q.length ? '?' + q.join('&') : '');
    } catch (_) { return location.origin + location.pathname; }
  }
  function makeBanner() {
    if (banner) { banner.hidden = false; return; }
    banner = document.createElement('section');
    banner.className = 'hpw-consent';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Privacy choices');
    banner.innerHTML =
      '<div class="hpw-consent__copy"><strong>Privacy choices</strong>' +
      '<p>We use Google Analytics to understand where visitors come from, which guides and tools help them, and how people move around HomeProjectWise so we can improve it. We also measure affiliate-link clicks. Analytics stays off unless you choose Accept. Reject means no Google Analytics requests or analytics cookies. <a href="https://home-project-wise.github.io/home-project-wise/privacy.html">Read our privacy policy</a>.</p></div>' +
      '<div class="hpw-consent__actions"><button type="button" class="hpw-consent__reject">Reject</button>' +
      '<button type="button" class="hpw-consent__accept">Accept</button></div>';
    document.body.appendChild(banner);
    banner.querySelector('.hpw-consent__reject').addEventListener('click', function () {
      var wasRunning = ready;
      saveChoice('denied');
      banner.hidden = true;
      if (wasRunning) {
        revokeAnalytics();
        window.location.reload();
      }
    });
    banner.querySelector('.hpw-consent__accept').addEventListener('click', function () {
      saveChoice('granted'); banner.hidden = true; startAnalytics();
    });
  }
  function startAnalytics() {
    if (ready || location.hostname.toLowerCase() !== HOST || optedOut() || sensitiveUrl()) return;
    ready = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
      analytics_storage: 'denied'
    });
    gtag('consent', 'update', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
      analytics_storage: 'granted'
    });
    gtag('js', new Date());
    gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    function loadTag() {
      if (document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) return;
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
      (document.head || document.documentElement).appendChild(s);
    }
    function schedule() {
      if (window.requestIdleCallback) window.requestIdleCallback(loadTag, { timeout: 2000 });
      else window.setTimeout(loadTag, 300);
    }
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule);

    function awinDetails(a) {
      try {
        var u = new URL(a.getAttribute('href'), location.href), host = u.hostname.toLowerCase();
        if (!(host === 'awin1.com' || /\.awin1\.com$/.test(host))) return null;
        if (PATHS.indexOf(u.pathname) === -1) return null;
        var mid = u.searchParams.get('awinmid');
        if (!mid || !/^\d{1,10}$/.test(mid) || u.searchParams.get('awinaffid') !== PUBLISHER) return null;
        var dest = null;
        try { dest = new URL(u.searchParams.get('ued') || ''); } catch (_) {}
        return {
          link_url: 'https://' + host + u.pathname + '?awinmid=' + mid,
          link_domain: host, merchant_id: mid,
          merchant_domain: dest ? dest.hostname.toLowerCase() : '',
          destination_url: dest ? (dest.origin + dest.pathname).slice(0, 100) : '',
          link_text: String(a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80)
        };
      } catch (_) { return null; }
    }
    var last = { el: null, at: 0 };
    function onClick(ev) {
      try {
        if (ev.type === 'auxclick' && ev.button !== 1) return;
        var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
        if (!a) return;
        var d = awinDetails(a);
        if (!d) return;
        var now = Date.now();
        if (last.el === a && now - last.at < 1000) return;
        last = { el: a, at: now };
        d.page_location = cleanUrl(location.href);
        d.page_path = location.pathname;
        d.transport_type = 'beacon';
        gtag('event', 'affiliate_click', d);
      } catch (_) {}
    }
    clickHandler = onClick;
    auxHandler = onClick;
    document.addEventListener('click', clickHandler, true);
    document.addEventListener('auxclick', auxHandler, true);

    // First-party product analytics: measure useful journeys, never form values.
    var pageType = location.pathname.indexOf('/articles/') === 0 ? 'article' :
      (/calculator|planner|checkup|tool/i.test(location.pathname) ? 'tool' : 'site_page');
    var eyebrow = document.querySelector('.eyebrow');
    var category = eyebrow ? String(eyebrow.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 60) : '';
    var context = { page_type: pageType, content_category: category, page_path: location.pathname };
    var scrollMarks = [25, 50, 75, 90];
    var sentMarks = {};
    scrollHandler = function () {
      var doc = document.documentElement;
      var max = Math.max(1, doc.scrollHeight - window.innerHeight);
      var pct = Math.min(100, Math.round((window.scrollY || doc.scrollTop) / max * 100));
      scrollMarks.forEach(function (mark) {
        if (pct >= mark && !sentMarks[mark]) {
          sentMarks[mark] = true;
          gtag('event', 'content_scroll', Object.assign({}, context, { percent_scrolled: mark }));
        }
      });
    };
    window.addEventListener('scroll', scrollHandler, { passive: true });
    scrollHandler();

    internalHandler = function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!a) return;
      try {
        var u = new URL(a.href, location.href);
        if (u.origin !== location.origin || (u.pathname === location.pathname && !u.hash)) return;
        gtag('event', 'internal_link_click', Object.assign({}, context, {
          destination_path: u.pathname.slice(0, 160),
          transport_type: 'beacon',
          link_text: String(a.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 80)
        }));
      } catch (_) {}
    };
    document.addEventListener('click', internalHandler, true);

    var calc = document.querySelector('form#calc, form.calc');
    if (calc) {
      var calcId = location.pathname.split('/').pop().replace(/\\.html$/, '').slice(0, 80);
      var calcStarted = false;
      calcStartHandler = function () {
        if (calcStarted) return;
        calcStarted = true;
        gtag('event', 'calculator_start', Object.assign({}, context, { calculator_id: calcId }));
      };
      calc.addEventListener('input', calcStartHandler, true);
      calc.addEventListener('change', calcStartHandler, true);
      calcSubmitHandler = function () {
        calcStartHandler();
        window.setTimeout(function () {
          var out = document.querySelector('#calc-out');
          var err = document.querySelector('#calc-err');
          if (out && String(out.textContent || '').trim() && !(err && String(err.textContent || '').trim())) {
            gtag('event', 'calculator_complete', Object.assign({}, context, { calculator_id: calcId }));
          } else {
            gtag('event', 'calculator_submit', Object.assign({}, context, { calculator_id: calcId }));
          }
        }, 0);
      };
      calc.addEventListener('submit', calcSubmitHandler);
    }
  }
  function revokeAnalytics() {
    if (window.dataLayer) window.dataLayer.push(['consent', 'update', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied'
    }]);
    if (clickHandler) document.removeEventListener('click', clickHandler, true);
    if (auxHandler) document.removeEventListener('auxclick', auxHandler, true);
    if (scrollHandler) window.removeEventListener('scroll', scrollHandler);
    if (internalHandler) document.removeEventListener('click', internalHandler, true);
    var calc = document.querySelector('form#calc, form.calc');
    if (calc && calcStartHandler) { calc.removeEventListener('input', calcStartHandler, true); calc.removeEventListener('change', calcStartHandler, true); }
    if (calc && calcSubmitHandler) calc.removeEventListener('submit', calcSubmitHandler);
    clickHandler = null; auxHandler = null; scrollHandler = null; internalHandler = null; calcStartHandler = null; calcSubmitHandler = null; ready = false;
    try {
      document.cookie.split(';').forEach(function (part) {
        var name = part.split('=')[0].trim();
        if (name === '_ga' || name.indexOf('_ga_') === 0) {
          document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax';
        }
      });
    } catch (_) {}
  }
  window.hpwAnalytics = {
    showPreferences: function () { if (location.hostname.toLowerCase() === HOST && !optedOut()) makeBanner(); },
    consent: function (granted) {
      saveChoice(granted ? 'granted' : 'denied');
      if (banner) banner.hidden = true;
      if (granted) startAnalytics();
      else if (ready) { revokeAnalytics(); window.location.reload(); }
    }
  };
  if (location.hostname.toLowerCase() !== HOST || optedOut()) return;
  var choice = readChoice();
  if (choice === 'granted') startAnalytics();
  else if (choice !== 'denied') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', makeBanner);
    else makeBanner();
  }
})();
