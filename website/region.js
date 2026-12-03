/* HomeProjectWise country choice, made once for the whole calculator (Issue #362). The Flooring tab, the Project list and the
 * electricity reference all read it. No country is assumed until the visitor chooses. The choice (the market name only) is kept in this
 * browser tab with sessionStorage, so it survives a reload and moving between pages in the tab, is cleared when the tab closes and is never
 * sent anywhere. Every storage access is in try/catch: if storage is blocked or full nothing breaks and the page simply starts without a country.
 * A host with a data-region-chip attribute shows a compact chip ("DE · EUR") that sits over the real select, so the native list, keyboard and
 * screen-reader behaviour are unchanged; other hosts keep the plain select.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HPWRegion = factory();
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  function esc(s) {
    return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]; });
  }
  var STORE_KEY = "hpw_market";
  var ISO = { US: "US", Canada: "CA", UK: "UK", Germany: "DE", France: "FR", Spain: "ES", Italy: "IT", Netherlands: "NL" };
  var HINT = "Used for typical prices, electricity rates and the currency code on manual prices. Your choice is kept in this browser tab only and is cleared when you close it; nothing is sent. Quantity calculations remain available without choosing a country.";
  function store(win, opts) {
    try { var st = (opts && opts.storage) || (win && win.sessionStorage); return st && typeof st.getItem === "function" ? st : null; } catch (e) { return null; }
  }
  function readSaved(win, opts, RP) {
    var st = store(win, opts); if (!st) return "";
    try { var v = st.getItem(STORE_KEY); return RP.COUNTRY_ORDER.indexOf(v) === -1 ? "" : v; } catch (e) { return ""; }
  }
  function writeSaved(win, opts, value) {
    var st = store(win, opts); if (!st) return;
    try { if (value) st.setItem(STORE_KEY, value); else st.removeItem(STORE_KEY); } catch (e) {}
  }
  function chipLabel(win, country) {
    if (!country) return "Choose country";
    var code = ISO[country] || String(country).slice(0, 2).toUpperCase();
    var cur = win && win.HPWCurrency && win.HPWCurrency.codeForMarket ? win.HPWCurrency.codeForMarket(country) : "";
    return cur ? code + " \u00b7 " + cur : code;
  }
  function init(doc, win, opts) {
    var host = doc.getElementById("region-root");
    var RP = (opts && opts.rp) || (typeof module === "object" && module.exports && typeof require === "function" ? require("./reference-prices.js") : (win && win.HPWReferencePrices));
    if (!host || !RP || !win) return null;
    var chip = !!(host.hasAttribute && host.hasAttribute("data-region-chip"));
    var options = '<option value="">Choose your country</option>' +
      RP.COUNTRY_ORDER.map(function (c) { return '<option value="' + esc(c) + '">' + esc(RP.COUNTRY_LABEL[c] || c) + '</option>'; }).join("");
    host.innerHTML = chip
      ? '<div class="calc-field"><label for="region-country">Your country</label><div class="region-chip" id="region-chip" data-set="false"><span class="region-chip-text" id="region-chip-text" aria-hidden="true">Choose country</span><span class="region-chip-caret" aria-hidden="true">\u25be</span><select id="region-country" aria-describedby="region-country-hint">' + options + '</select></div><small id="region-country-hint">' + HINT + '</small></div>'
      : '<div class="calc-field"><label for="region-country">Your country</label><select id="region-country">' + options + '</select><small id="region-country-hint">' + HINT + '</small></div>';
    var sel = doc.getElementById("region-country");
    function refresh() {
      var t = doc.getElementById("region-chip-text"), c = doc.getElementById("region-chip");
      if (chip && t) t.textContent = chipLabel(win, win.hpwRegion);
      if (chip && c && c.setAttribute) c.setAttribute("data-set", win.hpwRegion ? "true" : "false");
    }
    function applyCountry(value, announce) {
      win.hpwRegion = RP.COUNTRY_ORDER.indexOf(value) === -1 ? "" : value;
      sel.value = win.hpwRegion;
      var currency = win.HPWCurrency && win.HPWCurrency.codeForMarket ? win.HPWCurrency.codeForMarket(win.hpwRegion) : "";
      ["paint-currency", "material-currency", "energy-currency", "project-currency", "plist-currency", "wp-currency", "wp2-currency", "wp-budget-currency"].forEach(function (id) {
        var field = doc.getElementById(id);
        if (field) {
          field.value = currency;
          field.placeholder = currency ? "" : "e.g. USD";
          field.title = currency ? "Currency from your selected country; editable" : "Enter a three-letter ISO currency code or choose your country above";
        }
      });
      refresh();
      if (announce) {
        writeSaved(win, opts, win.hpwRegion);
        try { if (win.dispatchEvent && win.CustomEvent) win.dispatchEvent(new win.CustomEvent("hpw-region", { detail: { country: win.hpwRegion } })); } catch (e) {}
      }
    }
    sel.addEventListener("change", function () { applyCountry(sel.value, true); });
    applyCountry(readSaved(win, opts, RP), false);
    if (win.addEventListener) win.addEventListener("load", refresh);
    return { select: sel };
  }
  if (typeof document !== "undefined" && typeof window !== "undefined" && document.getElementById) init(document, window);
  return { init: init };
}));
