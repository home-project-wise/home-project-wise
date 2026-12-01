/* HomeProjectWise market-linked ISO currency contract.
 * Currency is derived only from the visitor's explicit shared market selection.
 * No locale inference, symbol parsing or FX. The market itself is remembered only by region.js, in this browser tab (sessionStorage), never sent.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HPWCurrency = factory();
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  var MARKET_CURRENCY = Object.freeze({
    US: "USD", Canada: "CAD", UK: "GBP", Germany: "EUR",
    France: "EUR", Spain: "EUR", Italy: "EUR", Netherlands: "EUR"
  });
  function codeForMarket(market) { return MARKET_CURRENCY[String(market || "")] || ""; }
  var FALLBACK_ISO_CODES = ("AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD BOV CAD CDF CHE CHF CHW CLF CLP CNY COP COU CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MXV MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SLL SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD USN UYU UZS VED VES VND VUV WST XAF XAG XAU XBA XBB XBC XBD XCD XCG XOF XPD XPF XPT XSU XUA YER ZAR ZMW ZWG ZWL").split(" ");
  function normalizeCode(code) { return String(code === undefined || code === null ? "" : code).trim().toUpperCase(); }
  function validCode(code) {
    var normalized = normalizeCode(code);
    if (!/^[A-Z]{3}$/.test(normalized)) return false;
    try {
      if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
        return Intl.supportedValuesOf("currency").indexOf(normalized) !== -1;
      }
    } catch (e) {}
    return FALLBACK_ISO_CODES.indexOf(normalized) !== -1;
  }
  function matchesMarket(code, market) {
    var expected = codeForMarket(market);
    return !!expected && validCode(code) && normalizeCode(code) === expected;
  }
  function format(amount, code) {
    var normalized = normalizeCode(code);
    if (!validCode(normalized)) throw new Error("Enter a valid ISO 4217 currency code.");
    if (!Number.isFinite(Number(amount))) throw new Error("Price must be a finite number.");
    return normalized + " " + Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function init(doc, win) {
    if (!doc || !win || !win.addEventListener) return null;
    var codeIds = ["paint-currency", "material-currency", "energy-currency", "project-currency", "plist-currency", "wp-currency", "wp2-currency", "wp-budget-currency"];
    function sync(clearPrices) {
      var code = codeForMarket(win.hpwRegion);
      codeIds.forEach(function (id) {
        var field = doc.getElementById(id);
        if (field) field.value = code;
      });
      if (clearPrices) {
        ["paint-price", "material-price", "energy-rate", "project-unit-price", "project-extra", "wp-price", "wp2-price", "wp-budget-amount"].forEach(function (id) {
          var field = doc.getElementById(id);
          if (field) field.value = id === "project-extra" && field.value === "0" ? "0" : "";
        });
        ["paint-result", "material-result", "energy-result", "project-result", "wp-result", "wp-budget-out"].forEach(function (id) {
          var result = doc.getElementById(id);
          if (result) result.innerHTML = "";
        });
        ["paint-error", "material-error", "energy-error", "project-error"].forEach(function (id) {
          var error = doc.getElementById(id);
          if (error) error.textContent = "";
        });
        ["paint-add", "material-add"].forEach(function (id) {
          var button = doc.getElementById(id);
          if (button) button.hidden = true;
        });
        if (win.hpwLast) { delete win.hpwLast.paint; delete win.hpwLast.material; }
      }
      var note = doc.getElementById("currency-market-note");
      if (note) note.textContent = clearPrices
        ? "Country changed. Re-enter manual prices in " + (code || "the selected market's currency") + ". Old amounts were cleared so they cannot be mistaken for another currency."
        : (code ? "Currency is prefilled from the selected market (" + code + "); you can edit it. No conversion is performed." : "Enter a three-letter ISO currency code or choose your country above before entering prices. No conversion is performed.");
    }
    sync(false);
    win.addEventListener("hpw-region", function () { sync(true); });
    return { sync: sync };
  }
  if (typeof document !== "undefined" && typeof window !== "undefined") init(document, window);
  return { MARKET_CURRENCY: MARKET_CURRENCY, codeForMarket: codeForMarket, normalizeCode: normalizeCode, validCode: validCode, matchesMarket: matchesMarket, format: format, init: init };
}));
