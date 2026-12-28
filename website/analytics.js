/*
 * HomeProjectWise GA4. Analytics starts automatically on the site unless the
 * visitor sends a recognized privacy opt-out signal or the URL contains sensitive parameters.
 */
(function () {
  'use strict';
  var ID = 'G-TYJ3R1ZWNJ';
  var HOST = 'home-project-wise.github.io';
  var PUBLISHER = '3113845';
  var PATHS = ['/cread.php', '/awclick.php', '/pclick.php'];
  var SENSITIVE = ['q','s','search','query','keyword','keywords','email','e-mail','mail','name','first_name',
    'last_name','phone','tel','token','key','password','pass','auth','session','sid','address','zip','postcode','postal'];
  // Names are looked up from the clicked link's own awinmid and destination, never from the page.
  var MERCHANTS = {
    '65850': 'Big Wall Decor', '99013': 'Simple Project', '104549': 'AlorairCrawlspace',
    '115216': 'King Koil', '126513': 'Argendon'
  };
  // Single-product destinations only; collection links have no product name.
  var PRODUCTS = {
    '104549/products/alorair-70-ppd-crawl-space-dehumidifier-sentinel-hs35': 'Alorair HS35 70-pint crawl-space dehumidifier',
    '126513/products/crawl-space-dehumidifier-shield-35m': 'Argendon Shield 35M 70-pint crawl-space dehumidifier',
    '115216/products/king-koil-luxury-air-mattress': 'King Koil Luxury Air Mattress'
  };
  var KEEP = ['utm_source','utm_medium','utm_campaign','utm_term','utm_content'];
  var ready = false;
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
  function startAnalytics() {
    if (ready || location.hostname.toLowerCase() !== HOST || optedOut() || sensitiveUrl()) return;
    ready = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', {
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
        var details = {
          affiliate_network: 'awin', advertiser_id: mid,
          link_url: 'https://' + host + u.pathname + '?awinmid=' + mid,
          link_domain: host, merchant_id: mid,
          merchant_domain: dest ? dest.hostname.toLowerCase() : '',
          destination_url: dest ? (dest.origin + dest.pathname).slice(0, 100) : '',
          link_text: String(a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80)
        };
        if (MERCHANTS.hasOwnProperty(mid)) details.merchant_name = MERCHANTS[mid];
        var product = mid + (dest ? dest.pathname.replace(/\/$/, '') : '');
        if (PRODUCTS.hasOwnProperty(product)) details.product_name = PRODUCTS[product];
        return details;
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
        d.page_title = String(document.title || '').slice(0, 300);
        d.transport_type = 'beacon';
        gtag('event', 'affiliate_click', d);
      } catch (_) {}
    }
    clickHandler = onClick;
    auxHandler = onClick;
    document.addEventListener('click', clickHandler, true);
    document.addEventListener('auxclick', auxHandler, true);

    // First-party product analytics: measure useful journeys, never form values.
    var pageType = /(?:^|\/)articles\//.test(location.pathname) ? 'article' :
      (/calculator|planner|check|tool/i.test(location.pathname) ? 'tool' : 'site_page');
    var eyebrow = document.querySelector('.eyebrow');
    var category = eyebrow ? String(eyebrow.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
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
          link_text: String(a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80)
        }));
      } catch (_) {}
    };
    document.addEventListener('click', internalHandler, true);

    // Tool and calculator journeys. On tool pages every real tool form is measured
    // on its own (several tools have more than one form). Only static form ids are
    // sent, never anything a visitor types.
    var toolForms = [];
    var calcId = location.pathname.split('/').pop().replace(/\.html$/, '').slice(0, 80);
    if (pageType === 'tool') {
      if (!/^(tools|search|guides)$/.test(calcId)) {
        Array.prototype.forEach.call(document.querySelectorAll('form'), function (f) {
          if (f.closest('header, footer, nav, [role="search"]')) return;
          if (f.querySelector('input[type="email"], input[type="search"]')) return;
          if (!f.querySelector('input, select, textarea')) return;
          toolForms.push(f);
        });
      }
    } else {
      var legacyForm = document.querySelector('form#calc, form.calc');
      if (legacyForm) toolForms.push(legacyForm);
    }
    function boxText(el) { return el ? String(el.textContent || '').trim() : ''; }
    function resultBox(f) {
      var id = f.id || '';
      var ids = (!id || id === 'calc') ? ['calc-out'] : [id.replace(/-?form$/, '') + '-result', id + '-result'];
      for (var i = 0; i < ids.length; i++) {
        var el = document.getElementById(ids[i]);
        if (el) return el;
      }
      return null;
    }
    toolForms.forEach(function (f, n) {
      var formId = String(f.id || ('form-' + (n + 1))).slice(0, 40);
      var isCalc = !f.id || f.id === 'calc';
      var started = false;
      var seen = boxText(resultBox(f));
      function params() { return Object.assign({}, context, { calculator_id: calcId, form_id: formId }); }
      function markStart() {
        if (started) return;
        started = true;
        gtag('event', 'calculator_start', params());
      }
      calcStartHandler = function () { seen = boxText(resultBox(f)); markStart(); };
      calcSubmitHandler = function () {
        markStart();
        window.setTimeout(function () {
          var text = boxText(resultBox(f));
          var err = document.querySelector('#calc-err');
          var failed = isCalc && err && String(err.textContent || '').trim();
          // calc forms: a filled result without an error. Other forms have no error
          // box, so a result that changed since the visitor last edited counts.
          var done = text && !failed && (isCalc || text !== seen);
          gtag('event', done ? 'calculator_complete' : 'calculator_submit', params());
          seen = text;
        }, 0);
      };
      f.addEventListener('input', calcStartHandler, true);
      f.addEventListener('change', calcStartHandler, true);
      f.addEventListener('submit', calcSubmitHandler);
    });
  }
  if (location.hostname.toLowerCase() !== HOST || optedOut()) return;
  startAnalytics();
})();
