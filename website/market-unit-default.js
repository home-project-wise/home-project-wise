(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HPWMarketUnitDefault = factory();
  if (root && typeof document !== "undefined" && document.querySelectorAll) {
    root.HPWMarketUnitDefault.init(document, root);
  }
}(typeof window !== "undefined" ? window : this, function () {
  "use strict";
  var MARKETS = ["US", "Canada", "UK", "Germany", "France", "Spain", "Italy", "Netherlands"];
  function init(doc, win) {
    var market = "";
    try {
      var storage = win && win.sessionStorage;
      market = storage && storage.getItem("hpw_market") || "";
    } catch (e) { market = ""; }
    if (MARKETS.indexOf(market) === -1) market = "";
    var isUS = market === "US";
    Array.prototype.forEach.call(doc.querySelectorAll("[data-market-unit-default]"), function (select) {
      if (!market) return;
      var wanted = isUS ? (select.querySelector('option[value="ft"]') ? "ft" : "ft²")
                        : (select.querySelector('option[value="m"]') ? "m" : "m²");
      if (select.querySelector('option[value="' + wanted + '"]')) select.value = wanted;
    });
    return market;
  }
  return { init: init };
}));
