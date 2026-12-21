/* UK national building-material cost signals.
 * These are official percentage-change indicators, never currency prices or local quotes.
 * Visitor measurements and manually entered prices remain in the browser.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HPWUKMaterialSignals = factory();
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var DATA_URL = "data/uk-building-materials.json";
  var DISCLOSURE = "National UK percentage-change indicators only. They are not retail prices, local quotes, city-level ranges, or inputs to any calculator total.";

  function validSnapshot(data) {
    if (!data || data.schemaVersion !== 1 || data.market !== "UK" || data.geography !== "national") return false;
    if (data.datasetType !== "official_material_price_change_signal" || data.notRetailPrice !== true || data.notLocalQuote !== true) return false;
    if (!Array.isArray(data.constructionWorkSegments) || !Array.isArray(data.materialChanges)) return false;
    if (!data.constructionWorkSegments.length || !data.materialChanges.length || !data.releasePeriod || typeof data.releaseUrl !== "string" || !/^https:\/\/www\\.gov\\.uk\//.test(data.releaseUrl)) return false;
    return data.constructionWorkSegments.every(function (row) {
      return row && typeof row.name === "string" && Number.isFinite(row.yearOverYearPercent) && Number.isFinite(row.monthOverMonthPercent);
    }) && data.materialChanges.every(function (row) {
      return row && typeof row.name === "string" && Number.isFinite(row.reportedPercentChange);
    });
  }

  function signed(value) {
    var rounded = Math.round(value * 10) / 10;\n    if (Object.is(rounded, -0)) rounded = 0;\n    return (rounded > 0 ? "+" : "") + rounded.toFixed(1) + "%";
  }

  function element(doc, tag, className, value) {
    var node = doc.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function render(doc, host, data) {
    host.textContent = "";
    var panel = element(doc, "section", "uk-material-signals");
    panel.setAttribute("aria-labelledby", "uk-material-signals-title");
    panel.appendChild(element(doc, "h2", "", "UK building-material market signals"));
    panel.lastChild.id = "uk-material-signals-title";
    panel.appendChild(element(doc, "p", "uk-signals-disclosure", DISCLOSURE));
    panel.appendChild(element(doc, "p", "uk-signals-period", "Official bulletin: " + data.releasePeriod));

    var work = element(doc, "div", "uk-signals-grid");
    data.constructionWorkSegments.forEach(function (row) {
      var card = element(doc, "article", "uk-signal-card");
      card.appendChild(element(doc, "h3", "", row.name));
      card.appendChild(element(doc, "p", "uk-signal-values", "Year on year: " + signed(row.yearOverYearPercent)));
      card.appendChild(element(doc, "p", "uk-signal-values", "Month on month: " + signed(row.monthOverMonthPercent)));
      work.appendChild(card);
    });
    panel.appendChild(element(doc, "h3", "", "Construction work"));
    panel.appendChild(work);

    var materials = element(doc, "ul", "uk-material-signal-list");
    data.materialChanges.forEach(function (row) {
      var li = element(doc, "li", "", row.name + ": " + signed(row.reportedPercentChange));
      materials.appendChild(li);
    });
    panel.appendChild(element(doc, "h3", "", "Selected material indicators"));
    panel.appendChild(materials);
    panel.appendChild(element(doc, "p", "uk-signals-disclosure", data.periods && data.periods.materialTable
      ? data.periods.materialTable
      : "The source table does not state a comparison window for these selected material indicators."));
    var link = element(doc, "a", "", "Open the official UK bulletin");
    link.href = data.releaseUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    panel.appendChild(link);
    panel.appendChild(element(doc, "p", "uk-signals-attribution", data.attribution || "Contains public sector information licensed under the Open Government Licence v3.0."));
    host.appendChild(panel);
  }

  function init(doc, win, fetcher) {
    var region = doc.getElementById("region-root");
    if (!region || !win || typeof fetcher !== "function") return null;
    var style = doc.createElement("style");
    style.textContent = ".uk-material-signals{margin:18px 0 26px;padding:18px;border:1px solid var(--cp-line,#d9dfdc);border-radius:16px;background:var(--cp-surface,#fff);color:var(--cp-ink,inherit)}.uk-material-signals h2{margin:0 0 8px;font-size:1.25rem}.uk-material-signals h3{margin:16px 0 8px;font-size:1rem}.uk-signals-disclosure,.uk-signals-attribution,.uk-signals-period{font-size:.88rem;line-height:1.5;color:var(--cp-muted,#59666a)}.uk-signals-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:10px}.uk-signal-card{padding:12px;border:1px solid var(--cp-line,#d9dfdc);border-radius:12px}.uk-signal-card h3{margin:0 0 8px}.uk-signal-values{margin:4px 0;font-variant-numeric:tabular-nums}.uk-material-signal-list{margin:0;padding-left:20px;line-height:1.8}";
    doc.head.appendChild(style);
    var host = doc.createElement("div");
    host.id = "uk-material-signals-root";
    host.hidden = true;
    region.insertAdjacentElement("afterend", host);
    var requestToken = 0;
    var loaded = false;

    function update() {
      var isUK = win.hpwRegion === "UK";
      host.hidden = !isUK;
      if (!isUK || loaded) return;
      var token = ++requestToken;
      host.setAttribute("role", "status");\n      host.setAttribute("aria-live", "polite");\n      host.textContent = "Loading official UK national indicators…";
      fetcher(DATA_URL, { credentials: "same-origin" }).then(function (response) {
        if (!response || !response.ok) throw new Error("UK indicators are temporarily unavailable.");
        return response.json();
      }).then(function (data) {
        if (token !== requestToken || win.hpwRegion !== "UK") return;
        if (!validSnapshot(data)) throw new Error("The published UK indicator data did not pass validation.");
        render(doc, host, data);
        loaded = true;
      }).catch(function () {
        if (token !== requestToken || win.hpwRegion !== "UK") return;
        host.setAttribute("role", "status");\n        host.setAttribute("aria-live", "polite");\n        host.textContent = "UK national indicators could not be loaded right now. Your calculator and manual prices are unaffected.";
      });
    }

    win.addEventListener("hpw-region", update);
    update();
    return { host: host, refresh: update };
  }

  if (typeof document !== "undefined" && typeof window !== "undefined" && typeof window.fetch === "function") {
    init(document, window, window.fetch.bind(window));
  }
  return { DATA_URL: DATA_URL, DISCLOSURE: DISCLOSURE, validSnapshot: validSnapshot, signed: signed, render: render, init: init };
}));
