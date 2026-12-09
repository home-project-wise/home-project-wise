/* HomeProjectWise project list: a shopping list that works with or without prices.
 * Quantities come first; each item is priced by "I know the price", "Two quotes" (a range)
 * or "Not sure yet" (price unknown). No prices are ever invented, stored or sent.
 * Pure logic is exported for tests; init() wires the page.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HPWProjectList = factory(root);
}(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";
  var MAX_ITEMS = 30;
  var PRESETS = {
    "smart-home-starter": {
      label: "Smart home starter",
      items: [
        { name: "Smart plug", sources: [{ slug: "what-can-you-plug-into-a-smart-plug", title: "What Can You Safely Plug Into a Smart Plug? The Watt-Check Method" }] },
        { name: "Smart bulb", sources: [{ slug: "smart-lighting", title: "Smart Bulb or Smart Switch? How to Choose" }] },
        { name: "Smart switch or dimmer", sources: [{ slug: "smart-lighting", title: "Smart Bulb or Smart Switch? How to Choose" }] },
        { name: "Bridge", sources: [{ slug: "smart-lighting", title: "Smart Bulb or Smart Switch? How to Choose" }] },
        { name: "Wireless remote", sources: [{ slug: "smart-lighting", title: "Smart Bulb or Smart Switch? How to Choose" }] },
        { name: "Switch cover", sources: [{ slug: "smart-lighting", title: "Smart Bulb or Smart Switch? How to Choose" }] }
      ]
    },
    "hang-and-mount": {
      label: "Hang and mount",
      items: [
        { name: "Stud finder", sources: [{ slug: "how-to-hang-large-wall-art-without-damage", title: "How to Hang Large Wall Art Without Damaging Your Walls" }] },
        { name: "Wood screw", sources: [{ slug: "how-to-hang-large-wall-art-without-damage", title: "How to Hang Large Wall Art Without Damaging Your Walls" }] },
        { name: "Drywall anchors", sources: [
          { slug: "how-to-hang-large-wall-art-without-damage", title: "How to Hang Large Wall Art Without Damaging Your Walls" },
          { slug: "how-much-weight-can-drywall-anchors-hold", title: "How Much Weight Can Drywall Anchors Hold? A Manufacturer-Based Guide" }
        ] },
        { name: "Toggle bolts", sources: [{ slug: "how-much-weight-can-drywall-anchors-hold", title: "How Much Weight Can Drywall Anchors Hold? A Manufacturer-Based Guide" }] },
        { name: "Picture hangers", sources: [{ slug: "how-much-weight-can-drywall-anchors-hold", title: "How Much Weight Can Drywall Anchors Hold? A Manufacturer-Based Guide" }] },
        { name: "French cleat", sources: [
          { slug: "how-to-hang-large-wall-art-without-damage", title: "How to Hang Large Wall Art Without Damaging Your Walls" },
          { slug: "how-much-weight-can-drywall-anchors-hold", title: "How Much Weight Can Drywall Anchors Hold? A Manufacturer-Based Guide" }
        ] },
        { name: "Rubber bumpers", sources: [{ slug: "how-to-hang-large-wall-art-without-damage", title: "How to Hang Large Wall Art Without Damaging Your Walls" }] }
      ]
    }
  };
  var Currency = typeof module === "object" && module.exports && typeof require === "function" ? require("./currency.js") : root.HPWCurrency;
  function rpModule() {
    if (typeof module === "object" && module.exports && typeof require === "function") return require("./reference-prices.js");
    return typeof window !== "undefined" ? window.HPWReferencePrices : null;
  }
  var COUNTRY_ORDER = ["US", "Canada", "UK", "Germany", "France", "Spain", "Italy", "Netherlands"];
  var COUNTRY_LABEL = { US: "United States", UK: "United Kingdom" };
  var SUBTYPE_LABEL = { "laminate": "Laminate", "lvp-spc": "Luxury vinyl plank / SPC", "sheet-vinyl": "Sheet vinyl", "broadloom-carpet": "Broadloom carpet", "carpet-tile": "Carpet tile", "engineered-hardwood": "Engineered hardwood", "solid-hardwood": "Solid hardwood", "ceramic-tile": "Ceramic tile", "porcelain-tile": "Porcelain tile" };
  function esc(s) {
    return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }
  function createState() { return { items: [], nextId: 1, currency: "USD", market: "", contingency: "", budget: "", roomPlan: null }; }
  function setMarket(state, market) {
    var nextMarket = String(market || ""), next = Currency.codeForMarket(nextMarket);
    if (state.market !== nextMarket) state.items.forEach(function (it) {
      if (it.mode === "known" || it.mode === "range") { it.mode = "unknown"; it.price = ""; it.low = ""; it.high = ""; it.currency = ""; }
      if (it.mode === "reference") it.subtype = "";
    });
    state.market = nextMarket;
    state.currency = next;
    return next;
  }
  function setRoomPlan(state, plan) {
    if (plan !== null && (!plan || !Array.isArray(plan.engineLineItems) || !Currency.validCode(plan.currency))) return false;
    state.roomPlan = plan; return true;
  }
  function toNumber(v) { return (v === "" || v === null || v === undefined) ? NaN : Number(v); }
  function normalizedName(v) { return String(v || "").trim().toLowerCase().replace(/\s+/g, " "); }
  function mergeItemSources(item, sources) {
    if (!Array.isArray(item.sourceArticles)) item.sourceArticles = [];
    (sources || []).forEach(function (source) {
      if (!source || !source.slug || !source.title) return;
      if (!item.sourceArticles.some(function (existing) { return existing.slug === source.slug; })) {
        item.sourceArticles.push({ slug: source.slug, title: source.title });
      }
    });
  }
  function addPreset(state, presetId) {
    var preset = PRESETS[presetId];
    if (!preset) return { ok: false, error: "Choose a listed project preset." };
    var added = [], alreadyPresent = [], skipped = [];
    preset.items.forEach(function (spec) {
      var existing = state.items.filter(function (item) { return normalizedName(item.name) === normalizedName(spec.name); })[0];
      if (existing) {
        mergeItemSources(existing, spec.sources);
        alreadyPresent.push(spec.name);
        return;
      }
      if (state.items.length >= MAX_ITEMS) {
        skipped.push(spec.name);
        return;
      }
      var item = {
        id: "i" + state.nextId++, name: spec.name, unit: "", quantity: "",
        mode: "unknown", price: "", low: "", high: "", currency: "",
        category: "", coverage: "", coverageUnit: "", country: "", subtype: "",
        sourceArticles: []
      };
      mergeItemSources(item, spec.sources);
      state.items.push(item);
      added.push(spec.name);
    });
    return { ok: true, label: preset.label, added: added, alreadyPresent: alreadyPresent, skipped: skipped };
  }
  function addItem(state, spec) {
    var name = String(spec.name || "").trim(), unit = String(spec.unit || "").trim();
    var quantity = toNumber(spec.quantity);
    if (!name || name.length > 60) return { ok: false, error: "Enter an item name (up to 60 characters)." };
    if (!unit || unit.length > 20) return { ok: false, error: "Enter the unit it is sold in, such as tin, box or roll." };
    if (!Number.isFinite(quantity) || quantity <= 0) return { ok: false, error: "Enter a quantity greater than zero." };
    if (state.items.length >= MAX_ITEMS) return { ok: false, error: "The list is limited to " + MAX_ITEMS + " items." };
    var hasPrice = spec.price !== undefined && spec.price !== null && Number.isFinite(Number(spec.price)) && Number(spec.price) >= 0;
    var priceCurrency = String(spec.currency || state.currency || "").trim().toUpperCase();
    if (hasPrice && (!Currency.validCode(priceCurrency) || priceCurrency !== String(state.currency || "").trim().toUpperCase())) return { ok: false, error: "Choose your country first and use a price in its selected currency." };
    var known = hasPrice;
    var item = { id: "i" + state.nextId++, name: name, unit: unit, quantity: String(quantity),
      mode: known ? "known" : "unknown", price: known ? String(spec.price) : "", low: "", high: "", currency: known ? priceCurrency : "",
      category: "", coverage: "", coverageUnit: "", country: "", subtype: "", sourceArticles: [] };
    if (spec.category === "paint") {
      item.category = "paint";
    } else if (spec.category === "flooring" && Number(spec.coverage) > 0 && (spec.coverageUnit === "sq ft" || spec.coverageUnit === "m²")) {
      item.category = "flooring"; item.coverage = String(Number(spec.coverage)); item.coverageUnit = spec.coverageUnit;
    } else if (spec.category === "flooring-area" && (unit === "sq ft" || unit === "m²")) {
      item.category = "flooring-area";
    }
    state.items.push(item);
    return { ok: true, item: item };
  }
  function removeItem(state, id) { state.items = state.items.filter(function (it) { return it.id !== id; }); }
  function findItem(state, id) { for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i]; return null; }
  function setField(state, id, field, value) {
    var it = findItem(state, id);
    if (!it || ["quantity", "unit", "mode", "price", "low", "high", "country", "subtype"].indexOf(field) === -1) return false;
    if (field === "mode" && ["known", "range", "unknown", "reference"].indexOf(value) === -1) return false;
    if (field === "mode" && (value === "known" || value === "range") && !Currency.validCode(state.currency)) return false;
    if (field === "mode" && value === "reference" && !((it.category === "flooring" || it.category === "flooring-area") && state.rp && state.records)) return false;
    if (["price", "low", "high"].indexOf(field) !== -1 && (!Currency.validCode(state.currency) || it.currency !== state.currency)) return false;
    if (field === "mode") {
      it.mode = String(value);
      it.currency = value === "known" || value === "range" ? state.currency : "";
      if (value === "unknown" || value === "reference") { it.price = ""; it.low = ""; it.high = ""; }
      return true;
    }
    it[field] = String(value);
    return true;
  }
  function refCountries(state) {
    var seen = {};
    (state.records || []).forEach(function (r) { if (state.rp.isAutoEligible(r) && r.category === "flooring") seen[r.audience] = true; });
    return COUNTRY_ORDER.filter(function (c) { return seen[c]; });
  }
  function refLookup(state, it) {
    var country = (state.getRegion && state.getRegion()) || it.country;
    if (!state.rp || !state.records || !country || !it.subtype) return null;
    var expected = Currency.codeForMarket(country);
    if (!expected || !Currency.matchesMarket(state.currency, country)) {
      state.currencyNotice = expected
        ? "Sourced rates are in " + expected + "; enter your own rate for " + (Currency.validCode(state.currency) ? Currency.normalizeCode(state.currency) : "a valid currency") + "."
        : "A sourced rate is unavailable until its market and currency match.";
      return null;
    }
    return state.rp.select(state.records, { country: country, category: "flooring", subtype: it.subtype });
  }
  function buildEstimateInput(state) {
    var currency = Currency.normalizeCode(state.currency);
    state.currencyNotice = "";
    var hasManualPrices = state.items.some(function (it) { return it.mode === "known" || it.mode === "range"; });
    if (hasManualPrices && !Currency.validCode(currency)) throw new Error("Choose your country before entering or calculating manual prices.");
    state.items.forEach(function (it) {
      if (!String(it.unit || "").trim()) throw new Error("Enter a unit for \"" + it.name + "\" before calculating.");
      if ((it.mode === "known" || it.mode === "range") && it.currency !== currency) throw new Error("The price for " + it.name + " belongs to a different currency. Re-enter it for the selected country.");
    });
    var cRaw = String(state.contingency === undefined || state.contingency === null ? "" : state.contingency).trim();
    var contingency = cRaw === "" ? 0 : toNumber(cRaw);
    if (!Number.isFinite(contingency) || contingency < 0 || contingency > 100) throw new Error("Contingency must be between 0 and 100%.");
    if (!state.items.length && !state.roomPlan) throw new Error("Add an item or build a Room-to-Ready plan first.");
    if (state.roomPlan && state.roomPlan.wallFinish !== "none" && state.items.some(function (it) { return it.category === "paint"; })) {
      throw new Error("A Paint-tab item cannot be combined with the Room-to-Ready wall finish. Choose one wall finish or remove the Paint-tab item to avoid double-counting.");
    }
    state.refs = [];
    var refPrices = {}, refCurrencies = [];
    state.items.forEach(function (it) {
      if (it.mode !== "reference") return;
      var sel = refLookup(state, it), ep = null;
      if (sel && sel.ok) ep = it.category === "flooring-area" ? state.rp.toEngineAreaPrice(sel.record, it.unit) : state.rp.toEnginePrice(sel.record, Number(it.coverage), it.coverageUnit);
      if (ep) {
        refPrices[it.id] = ep; state.refs.push({ itemId: it.id, record: sel.record });
        if (refCurrencies.indexOf(ep.currency) === -1) refCurrencies.push(ep.currency);
      }
    });
    if (refCurrencies.length > 1) throw new Error("Reference prices in different currencies can’t be combined. Use one country for all reference items.");
    if (refCurrencies.length === 1) currency = refCurrencies[0];
    if (hasManualPrices && currency !== String(state.currency || "").trim().toUpperCase()) throw new Error("Manual prices and reference prices use different currencies. Re-enter manual prices for the selected country; currencies are never converted.");
    if (state.roomPlan) {
      if (!state.items.length && refCurrencies.length === 0) currency = state.roomPlan.currency;
      else if (currency !== state.roomPlan.currency) throw new Error("Your Room-to-Ready plan uses " + state.roomPlan.currency + ". Set the Project List currency to " + state.roomPlan.currency + " before combining items; currencies are never converted.");
    }
    if (!Currency.validCode(currency)) {
      if (state.roomPlan || refCurrencies.length || hasManualPrices) throw new Error("Choose a supported country before calculating prices.");
      if (String(state.budget || "").trim() !== "") throw new Error("Choose your country before entering a budget so it has an explicit currency.");
      currency = "USD"; // Engine-only placeholder for a quantities-only list; never shown as the visitor currency.
    }
    var lineItems = state.items.map(function (it) {
      var quantity = toNumber(it.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) throw new Error("Check the quantity for \"" + it.name + "\".");
      var price = null;
      if (it.mode === "known") {
        var p = toNumber(it.price);
        if (!Number.isFinite(p) || p < 0) throw new Error("Enter a price for \"" + it.name + "\", or choose \"Not sure yet\".");
        price = { kind: "user-input", currency: currency, unit: it.unit, amount: p };
      } else if (it.mode === "range") {
        var a = toNumber(it.low), b = toNumber(it.high);
        if (!Number.isFinite(a) || a < 0 || !Number.isFinite(b) || b < 0) throw new Error("Enter both quotes for \"" + it.name + "\", or choose \"Not sure yet\".");
        price = { kind: "user-range", currency: currency, unit: it.unit, low: Math.min(a, b), high: Math.max(a, b) };
      } else if (it.mode === "reference") {
        price = refPrices[it.id] || null;
      }
      return { id: it.id, name: it.name, unit: it.unit, quantity: quantity, required: true, price: price };
    });
    if (state.roomPlan) state.roomPlan.engineLineItems.forEach(function (item) {
      lineItems.push({ id: "roomplan-" + item.id, name: item.name, unit: item.unit, quantity: item.quantity, required: item.required !== false, price: item.price || null });
    });
    return { currency: currency, contingencyPct: contingency, lineItems: lineItems };
  }
  function money(n, currency) { return Currency.format(n, currency); }
  function span(lo, hi, currency) { return lo === hi ? money(lo, currency) : money(lo, currency) + "–" + money(hi, currency); }
  function qty(n) { return Number(n).toLocaleString("en-US", { maximumFractionDigits: 4 }); }
  function summarize(state, estimator) {
    var input;
    try { input = buildEstimateInput(state); } catch (e) { return { ok: false, error: e.message }; }
    var est;
    try { est = estimator.calculateEstimate(input); } catch (e2) { return { ok: false, error: e2.message }; }
    var cur = est.currency, lines = [], byId = {}, refById = {}, now = state.now || new Date();
    est.lineItems.forEach(function (li) { byId[li.id] = li; });
    (state.refs || []).forEach(function (r) { refById[r.itemId] = r.record; });
    var previousCurrency = String(state.currency || "").trim().toUpperCase();
    if (Currency.validCode(state.currency) || state.roomPlan || (state.refs && state.refs.length)) state.currency = cur;
    state.items.forEach(function (it) {
      var li = byId[it.id], head = it.name + ": " + qty(it.quantity) + " " + it.unit;
      if (!li) { lines.push(head + " – price not known yet" + (it.mode === "reference" ? " (choose a country and floor type that has a reference range, or enter your own price)" : "")); return; }
      var per = li.unitPriceLow === li.unitPriceHigh ? money(li.unitPriceLow, cur) : money(li.unitPriceLow, cur) + "–" + money(li.unitPriceHigh, cur);
      var tag = refById[it.id] ? " [reference: " + refById[it.id].source.name + ", observed " + refById[it.id].source.observedAt + (state.rp.isOlderData(refById[it.id], now) ? ", older data" : "") + "]" : "";
      lines.push(head + " × " + per + " per " + it.unit + " = " + span(li.totalLow, li.totalHigh, cur) + tag);
    });
    (state.roomPlan ? state.roomPlan.engineLineItems : []).forEach(function (it) {
      var li = byId["roomplan-" + it.id], head = it.name + ": " + qty(it.quantity) + " " + it.unit;
      if (!li) { lines.push(head + " – price not known yet"); return; }
      var per = li.unitPriceLow === li.unitPriceHigh ? money(li.unitPriceLow, cur) : money(li.unitPriceLow, cur) + "–" + money(li.unitPriceHigh, cur);
      var tag = li.source ? " [reference: " + li.source.name + ", observed " + li.source.observedAt + "]" : (li.priceKind === "user-input" ? " [visitor-confirmed price]" : "");
      lines.push(head + " × " + per + " per " + it.unit + " = " + span(li.totalLow, li.totalHigh, cur) + tag);
    });
    var totals = [], unknown = est.unknownRequired.length;
    if (est.pricedLineCount > 0) {
      totals.push("Priced items: " + span(est.subtotalLow, est.subtotalHigh, cur));
      var noCont = String(state.contingency === undefined || state.contingency === null ? "" : state.contingency).trim() === "";
      if (!noCont) totals.push("Contingency (" + est.contingencyPct + "% of priced items): " + span(est.contingencyLow, est.contingencyHigh, cur));
      totals.push((noCont ? "Total: " : "Total with contingency: ") + span(est.totalLow, est.totalHigh, cur));
      if (noCont) totals.push("No contingency added; adding one is your choice.");
      if (unknown) totals.push("This total is partial: " + unknown + " item(s) have no price and are not included.");
    } else {
      totals.push("No prices yet, so this list shows quantities only. Add a price or two quotes per item to get a cost range.");
    }
    var budgetLine = "", budgetAmount = toNumber(state.budget);
    if (state.budget !== "" && Number.isFinite(budgetAmount) && budgetAmount > 0) {
      try {
        var b = estimator.assessBudget(est, { amount: budgetAmount, currency: cur });
        if (b.status === "cannot-assess") {
          budgetLine = b.unknownRequired && b.unknownRequired.length
            ? "Can’t compare with your " + money(budgetAmount, cur) + " budget yet: no price for " + b.unknownRequired.join(", ") + "."
            : "Can’t compare with your budget yet: no item has a price.";
        } else if (b.status === "likely-within-budget") {
          budgetLine = "Likely within your " + money(budgetAmount, cur) + " budget. Remaining: " + span(b.remainingLow, b.remainingHigh, cur) + ".";
        } else if (b.status === "range-overlaps-budget") {
          budgetLine = "Your " + money(budgetAmount, cur) + " budget falls inside this estimate range. Tighter quotes will show which side you are on.";
        } else {
          budgetLine = "Likely over your " + money(budgetAmount, cur) + " budget: even the low estimate is above it.";
        }
      } catch (e3) { budgetLine = ""; }
    } else if (state.budget !== "") { budgetLine = "Budget must be a number greater than zero."; }
    var refsInfo = (state.refs || []).map(function (r) { return { name: findItem(state, r.itemId).name, d: state.rp.describe(r.record, now) }; });
    var notes = refsInfo.map(function (x) { return "Reference for " + x.name + ": " + x.d.sourceName + " (" + x.d.publisher + "), " + x.d.geography + ", observed " + x.d.observedAt + ", retrieved " + x.d.retrievedAt + (x.d.older ? " (older data)" : "") + ". " + x.d.url + " Caveat: " + x.d.caveats; });
    state.items.forEach(function (it) {
      (it.sourceArticles || []).forEach(function (source) {
        notes.push("Preset item source for " + it.name + ": " + source.title + " (articles/" + source.slug + ".html).");
      });
    });
    var roomPlanSources = state.roomPlan && Array.isArray(state.roomPlan.sources) ? state.roomPlan.sources : [];
    roomPlanSources.forEach(function (s) { notes.push("Room plan source for " + s.item + ": " + s.name + ", " + s.geography + ", observed " + s.observedAt + ". " + (s.urls || []).join(" ; ")); });
    if (state.roomPlan && state.roomPlan.wallFinishNote) notes.push(state.roomPlan.wallFinishNote);
    if (state.roomPlan && state.roomPlan.flooringNote) notes.push(state.roomPlan.flooringNote);
    if (refsInfo.length || roomPlanSources.length) {
      if (previousCurrency !== cur) notes.unshift("The list currency is now " + cur + ". Visitor-entered prices are interpreted in " + cur + ".");
      if (state.rp && state.rp.DISCLAIMER) notes.push(state.rp.DISCLAIMER);
    }
    var text = ["HomeProjectWise project list (planning estimate, not a quote)"].concat(lines, [""], totals, budgetLine ? [budgetLine] : [], notes.length ? [""].concat(notes) : []).join("\n");
    var disclaimer = refsInfo.length && state.rp ? state.rp.DISCLAIMER : (state.roomPlan ? state.roomPlan.disclaimer : "");
    if (state.roomPlan && state.roomPlan.wallFinishNote) disclaimer = (disclaimer ? disclaimer + " " : "") + state.roomPlan.wallFinishNote;
    if (state.roomPlan && state.roomPlan.flooringNote) disclaimer = (disclaimer ? disclaimer + " " : "") + state.roomPlan.flooringNote;
    if (state.currencyNotice) { notes.push(state.currencyNotice); text = [text, "", state.currencyNotice].join("\n"); }
    return { ok: true, estimate: est, lines: lines, totals: totals, budgetLine: budgetLine, refsInfo: refsInfo, roomPlanSources: roomPlanSources, currencyChanged: (refsInfo.length > 0 || !!state.roomPlan) && previousCurrency !== cur, currencyNotice: state.currencyNotice, disclaimer: disclaimer, text: text };
  }
  function link(url, label) { return /^https:\/\//.test(String(url || "")) ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(label) + '</a>' : esc(label); }
  function selectHtml(id, prefix, field, label, placeholder, options, current) {
    return '<div class="calc-field"><label for="' + prefix + id + '">' + label + '</label><select id="' + prefix + id + '" data-id="' + id + '" data-field="' + field + '"><option value="">' + placeholder + '</option>' +
      options.map(function (o) { return '<option value="' + esc(o.value) + '"' + (current === o.value ? " selected" : "") + '>' + esc(o.label) + '</option>'; }).join("") + '</select></div>';
  }
  function referenceHtml(it, state) {
    var id = it.id;
    var g = state.getRegion && state.getRegion(), country = g || it.country;
    var h = g ? "" : selectHtml(id, "pl-c-", "country", "Country", "Choose a country", refCountries(state).map(function (c) { return { value: c, label: COUNTRY_LABEL[c] || c }; }), it.country);
    var subs = country ? state.rp.flooringOptions(state.records, country) : [];
    if (g && !subs.length) return '<div class="calc-field"><small>No typical flooring prices for ' + esc(COUNTRY_LABEL[g] || g) + ' yet. Enter your own price or two quotes.</small></div>';
    h += selectHtml(id, "pl-s-", "subtype", "Floor type", "Choose a type", subs.map(function (s) { return { value: s, label: SUBTYPE_LABEL[s] || s }; }), it.subtype);
    var sel = refLookup(state, it);
    if (sel && sel.ok) {
      var d = state.rp.describe(sel.record, state.now || new Date()), area = it.category === "flooring-area", pk = area ? null : state.rp.packRange(sel.record, Number(it.coverage), it.coverageUnit), ac = area ? state.rp.areaCost(sel.record, Number(it.quantity), it.unit) : null;
      h += '<div class="calc-field"><small>Typical range: ' + esc(d.range) + (pk ? ', about ' + pk.low.toFixed(2) + '–' + pk.high.toFixed(2) + ' ' + esc(pk.currency) + ' per pack of ' + esc(it.coverage) + ' ' + esc(it.coverageUnit) : '') + (ac ? ', about ' + ac.low.toFixed(2) + '–' + ac.high.toFixed(2) + ' ' + esc(ac.currency) + ' for ' + esc(it.quantity) + ' ' + esc(it.unit) : '') +
        '. Approximate, from ' + link(d.url, d.sourceName) + ', observed ' + esc(d.observedAt) + (d.older ? ' (older data)' : '') + '. ' + esc(d.caveats) + ' Replace it with your own price or two quotes for a better estimate.</small></div>';
    } else if (country && it.subtype) {
      h += '<div class="calc-field"><small>' + esc(state.currencyNotice || state.rp.NO_REFERENCE) + '</small></div>';
    }
    return h;
  }
  function rowHtml(it, state) {
    var id = it.id, sel = function (m) { return it.mode === m ? " selected" : ""; };
    var canRef = (it.category === "flooring" || it.category === "flooring-area") && state.rp && state.records;
    var h = '<fieldset class="wp-room"><legend>' + esc(it.name) + '</legend>';
    if (Array.isArray(it.sourceArticles) && it.sourceArticles.length) {
      h += '<p class="wp-note">Source: ' + it.sourceArticles.map(function (source) {
        return '<a href="articles/' + esc(source.slug) + '.html">' + esc(source.title) + '</a>';
      }).join('; ') + '</p>';
    }
    h += '<div class="calc-grid">';
    h += '<div class="calc-field"><label for="pl-q-' + id + '">Quantity</label><input id="pl-q-' + id + '" type="number" min="0" step="any" value="' + esc(it.quantity) + '" data-id="' + id + '" data-field="quantity"></div>';
    h += '<div class="calc-field"><label for="pl-u-' + id + '">Unit</label><input id="pl-u-' + id + '" type="text" maxlength="20" value="' + esc(it.unit) + '" placeholder="e.g. item, box, pack" data-id="' + id + '" data-field="unit"></div>';
    h += '<div class="calc-field"><label for="pl-m-' + id + '">How will you price this?</label><select id="pl-m-' + id + '" data-id="' + id + '" data-field="mode"><option value="known"' + sel("known") + (Currency.validCode(state.currency) ? "" : " disabled") + '>I know the price</option><option value="range"' + sel("range") + (Currency.validCode(state.currency) ? "" : " disabled") + '>Two quotes (a range)</option>' +
      (canRef ? '<option value="reference"' + sel("reference") + '>Typical range from sources</option>' : '') + '<option value="unknown"' + sel("unknown") + '>Not sure yet</option></select></div>';
    if (it.mode === "known") {
      h += '<div class="calc-field"><label for="pl-p-' + id + '">Price per ' + esc(it.unit) + ' (' + esc(state.currency) + ')</label><input id="pl-p-' + id + '" type="number" min="0" step="any" value="' + esc(it.price) + '" data-id="' + id + '" data-field="price"></div>';
    } else if (it.mode === "range") {
      h += '<div class="calc-field"><label for="pl-l-' + id + '">First quote per ' + esc(it.unit) + ' (' + esc(state.currency) + ')</label><input id="pl-l-' + id + '" type="number" min="0" step="any" value="' + esc(it.low) + '" data-id="' + id + '" data-field="low"></div>';
      h += '<div class="calc-field"><label for="pl-h-' + id + '">Second quote per ' + esc(it.unit) + ' (' + esc(state.currency) + ')</label><input id="pl-h-' + id + '" type="number" min="0" step="any" value="' + esc(it.high) + '" data-id="' + id + '" data-field="high"></div>';
    } else if (it.mode === "reference" && canRef) {
      h += referenceHtml(it, state);
    } else {
      h += '<div class="calc-field"><small>No price yet: this item stays on the list with its quantity and is left out of the total.</small></div>';
    }
    return h + '</div><button type="button" class="wp-btn" data-action="remove" data-id="' + id + '">Remove ' + esc(it.name) + '</button></fieldset>';
  }
  function itemsHtml(state) {
    return state.items.length ? state.items.map(function (it) { return rowHtml(it, state); }).join("") : (state.roomPlan ? '<p class="wp-note">Your Room-to-Ready plan is ready. Add any extra items below, then calculate the combined list.</p>' : '<p class="wp-note">Your list is empty. Add a result from the Paint or Flooring tab, or add an item below.</p>');
  }
  function resultHtml(s) {
    var h = "<ul>" + s.lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>";
    h += s.totals.map(function (t) { return /^Total/.test(t) ? "<p><strong>" + esc(t) + "</strong></p>" : "<p>" + esc(t) + "</p>"; }).join("");
    if (s.budgetLine) h += "<p>" + esc(s.budgetLine) + "</p>";
    if (s.currencyNotice) h += '<p class="wp-note" role="status">' + esc(s.currencyNotice) + '</p>';
    s.refsInfo.forEach(function (x) {
      h += '<p class="wp-note">Reference for ' + esc(x.name) + ': ' + link(x.d.url, x.d.sourceName) + ' (' + esc(x.d.publisher) + '), ' + esc(x.d.geography) + ', observed ' + esc(x.d.observedAt) + ', retrieved ' + esc(x.d.retrievedAt) + (x.d.older ? ' (older data)' : '') + '. Caveat: ' + esc(x.d.caveats) + '</p>';
    });
    (s.roomPlanSources || []).forEach(function (source) {
      h += '<p class="wp-note">Room plan source for ' + esc(source.item) + ': ' + esc(source.name) + ', observed ' + esc(source.observedAt) + '. ' + (source.urls || []).map(function (url, i) { return link(url, "source " + (i + 1)); }).join(" · ") + '</p>';
    });
    if (s.currencyChanged) h += '<p class="wp-note">The list currency is now ' + esc(s.estimate.currency) + ', the currency of the selected reference. Any manual price must also use ' + esc(s.estimate.currency) + '.</p>';
    h += '<p class="wp-note">' + esc(s.disclaimer || "Planning estimate from the numbers you entered; not a quote. Taxes, delivery and labour are not included unless you add them as items.") + '</p>';
    h += '<div class="calc-field"><label for="plist-text">List as text</label><textarea id="plist-text" readonly rows="' + Math.min(16, s.lines.length + 8) + '" style="width:100%">' + esc(s.text) + '</textarea></div>';
    return h + '<button type="button" class="wp-btn" data-action="copy">Copy list</button> <span class="wp-note" id="plist-copy-note" role="status"></span>';
  }
  var SKELETON =
    "<h3>Project list</h3>" +
    "<p class=\"wp-note\">Build one list from your results, or add your own items. Your list is not stored or sent.</p>" +
    "<p class=\"wp-note\" id=\"plist-room-plan-note\" role=\"status\">No Room-to-Ready plan added yet.</p>" +
    "<fieldset class=\"wp-room\" id=\"plist-presets\"><legend>Ready-made project lists</legend>" +
    "<p class=\"wp-note\">Adds item names only. Your existing entries and values stay in the list; repeated picks do not add duplicates.</p>" +
    "<div class=\"wp-actions\"><button type=\"button\" class=\"wp-btn\" id=\"plist-preset-smart-home\">Smart home starter</button>" +
    "<button type=\"button\" class=\"wp-btn\" id=\"plist-preset-hang-mount\">Hang and mount</button></div>" +
    "<p class=\"wp-note\" id=\"plist-preset-note\" role=\"status\" aria-live=\"polite\"></p></fieldset>" +
    "<details><summary>Don’t know the prices yet?</summary><ol>" +
    "<li>Check the unit the product is sold in (a tin or gallon, a box, a roll). Enter the price for one of that unit, the way the product page shows it.</li>" +
    "<li>Look at two stores or websites. Choose “Two quotes” and enter both prices. You get a cost range instead of a guess.</li>" +
    "<li>Short on time? Choose “Not sure yet”. The list still shows what to buy; items without a price are marked and left out of the total.</li></ol>" +
    "<p class=\"wp-note\">Prices vary by store, region, delivery and tax. This tool never makes up a price, so every number you see comes from you.</p></details>" +
    "<div id=\"plist-items\"></div>" +
    "<form class=\"calc\" id=\"plist-add-form\" novalidate><div class=\"calc-grid\">" +
    "<div class=\"calc-field\"><label for=\"plist-name\">Item name</label><input id=\"plist-name\" type=\"text\" maxlength=\"60\" placeholder=\"e.g. Primer\"></div>" +
    "<div class=\"calc-field\"><label for=\"plist-qty\">Quantity</label><input id=\"plist-qty\" type=\"number\" min=\"0\" step=\"any\" value=\"1\"></div>" +
    "<div class=\"calc-field\"><label for=\"plist-unit\">Sold by (unit)</label><input id=\"plist-unit\" type=\"text\" maxlength=\"20\" placeholder=\"e.g. gallon, box, roll\"></div></div>" +
    "<p class=\"calc-error\" id=\"plist-add-error\" role=\"alert\"></p><button class=\"wp-btn\" type=\"submit\">Add item</button></form>" +
    "<form class=\"calc\" id=\"plist-calc-form\" novalidate aria-labelledby=\"plist-settings-title\"><h4 class=\"plist-settings-title\" id=\"plist-settings-title\">List settings</h4><div class=\"calc-grid\">" +
    "<div class=\"calc-field\"><label for=\"plist-currency\">Currency code (prefilled from country)</label><input id=\"plist-currency\" class=\"currency-display\" type=\"text\" maxlength=\"3\" value=\"\" placeholder=\"e.g. USD\" aria-describedby=\"plist-currency-note\"><small id=\"plist-currency-note\">Enter a valid ISO 4217 currency code or choose your country above. Quantities can still be listed.</small></div>" +
    "<div class=\"calc-field\"><label for=\"plist-contingency\">Contingency allowance (%), your choice</label><input id=\"plist-contingency\" type=\"number\" min=\"0\" max=\"100\" step=\"any\" placeholder=\"e.g. 10\"><small>Leave blank to add none.</small></div>" +
    "<div class=\"calc-field\"><label for=\"plist-budget\">Budget (optional)</label><input id=\"plist-budget\" type=\"number\" min=\"0\" step=\"any\"></div></div>" +
    "<p class=\"calc-error\" id=\"plist-error\" role=\"alert\"></p><button class=\"calc-btn\" type=\"submit\">Calculate project list</button></form>" +
    "<div class=\"tool-result\" id=\"plist-result\" aria-live=\"polite\"></div>";
  function init(doc, estimator, win, opts) {
    var rootEl = doc.getElementById("plist-root");
    if (!rootEl || !estimator) return null;
    var state = createState(), RPm = (opts && opts.rp) || rpModule();
    state.market = String(win && win.hpwRegion || "");
    state.currency = Currency.codeForMarket(state.market);
    if (win) win.hpwProjectListState = state;
    state.getRegion = function () { return (win && win.hpwRegion) || ""; };
    if (opts && opts.records && RPm) { state.records = opts.records; state.rp = RPm; }
    rootEl.innerHTML = SKELETON;
    var itemsEl = doc.getElementById("plist-items");
    function paintItems() { itemsEl.innerHTML = itemsHtml(state); }
    function clearResult() { doc.getElementById("plist-result").innerHTML = ""; }
    function applyPreset(id) {
      var result = addPreset(state, id), note = doc.getElementById("plist-preset-note");
      if (!result.ok) { if (note) note.textContent = result.error; return; }
      var parts = [];
      if (result.added.length) parts.push("Added " + result.added.length + " item name(s).");
      if (result.alreadyPresent.length) parts.push(result.alreadyPresent.length + " already on your list; kept without duplication.");
      if (result.skipped.length) parts.push(result.skipped.length + " skipped because the list limit is " + MAX_ITEMS + ".");
      if (!parts.length) parts.push("No new items were needed; the list is unchanged.");
      if (note) note.textContent = result.label + ": " + parts.join(" ");
      paintItems();
      clearResult();
    }
    function syncRoomPlan() {
      setRoomPlan(state, win && win.hpwRoomToReadyPlan ? win.hpwRoomToReadyPlan : null);
      var note = doc.getElementById("plist-room-plan-note");
      if (note) {
        if (state.roomPlan) {
          note.textContent = "Room-to-Ready plan included: " + state.roomPlan.engineLineItems.length + " selected item(s), " + state.roomPlan.currency + ". Calculate below to combine it with this list.";
          if (!state.items.length) { state.currency = state.roomPlan.currency; doc.getElementById("plist-currency").value = state.roomPlan.currency; }
        } else note.textContent = "No Room-to-Ready plan added yet.";
      }
      var currencyField = doc.getElementById("plist-currency");
      if (currencyField) currencyField.value = state.currency;
      var currencyNote = doc.getElementById("plist-currency-note");
      if (currencyNote) currencyNote.textContent = state.currency ? "Manual prices use " + state.currency + ". Changing country clears entered prices and quotes." : "Enter a valid ISO 4217 currency code or choose your country above; quantities can still be listed.";
      paintItems();
      clearResult();
    }
    paintItems();
    doc.getElementById("plist-preset-smart-home").addEventListener("click", function () { applyPreset("smart-home-starter"); });
    doc.getElementById("plist-preset-hang-mount").addEventListener("click", function () { applyPreset("hang-and-mount"); });
    if (win && win.addEventListener) win.addEventListener("hpw-room-plan", syncRoomPlan);
    syncRoomPlan();
    var currencyField = doc.getElementById("plist-currency");
    var currencyNoteField = doc.getElementById("plist-currency-note");
    if (currencyField) currencyField.addEventListener("change", function () {
      var nextCurrency = Currency.normalizeCode(currencyField.value);
      if (nextCurrency !== state.currency) {
        /* Prices and a budget can only be tied to an earlier currency if that currency was a valid code. Going from an empty or invalid code to a first valid one loses nothing, so keep what was typed. */
        var hadCurrency = Currency.validCode(state.currency);
        if (hadCurrency) state.items.forEach(function (it) {
          if (it.mode === "known" || it.mode === "range") {
            it.mode = "unknown"; it.price = ""; it.low = ""; it.high = ""; it.currency = "";
          }
        });
        state.currency = nextCurrency;
        currencyField.value = nextCurrency;
        var budgetField = doc.getElementById("plist-budget"); if (budgetField && hadCurrency) budgetField.value = "";
        if (Currency.validCode(nextCurrency)) {
          var market = state.getRegion && state.getRegion(), expected = Currency.codeForMarket(market);
          if (currencyNoteField) currencyNoteField.textContent = expected && expected !== nextCurrency
            ? "Sourced rates are in " + expected + "; enter your own rate for " + nextCurrency + "." + (hadCurrency ? " Manual prices were cleared; no conversion is performed." : " No conversion is performed.")
            : "Manual prices use " + nextCurrency + ". Changing this code clears existing price quotes; no conversion is performed.";
        } else if (currencyNoteField) currencyNoteField.textContent = "Enter a valid ISO 4217 currency code (for example TND or GBP). Quantities can still be listed.";
        clearResult(); paintItems();
      } else if (!Currency.validCode(nextCurrency) && currencyNoteField) {
        currencyNoteField.textContent = "Enter a valid ISO 4217 currency code (for example TND or GBP). Quantities can still be listed.";
      }
    });
    itemsEl.addEventListener("input", function (e) {
      var t = e.target; if (!t || !t.getAttribute) return;
      var id = t.getAttribute("data-id"), f = t.getAttribute("data-field");
      if (id && f && f !== "mode") setField(state, id, f, t.value);
    });
    itemsEl.addEventListener("change", function (e) {
      var t = e.target; if (!t || !t.getAttribute) return;
      var id = t.getAttribute("data-id"), f = t.getAttribute("data-field");
      if (!id || ["unit", "mode", "country", "subtype"].indexOf(f) === -1) return;
      if (!setField(state, id, f, t.value)) return;
      if (f === "country") setField(state, id, "subtype", "");
      clearResult(); paintItems();
      var again = doc.getElementById({ unit: "pl-u-", mode: "pl-m-", country: "pl-c-", subtype: "pl-s-" }[f] + id); if (again && again.focus) again.focus();
    });
    itemsEl.addEventListener("click", function (e) {
      var t = e.target; if (!t || !t.getAttribute || t.getAttribute("data-action") !== "remove") return;
      removeItem(state, t.getAttribute("data-id")); paintItems(); clearResult();
      var n = doc.getElementById("plist-name"); if (n && n.focus) n.focus();
    });
    doc.getElementById("plist-add-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var r = addItem(state, { name: doc.getElementById("plist-name").value, quantity: doc.getElementById("plist-qty").value, unit: doc.getElementById("plist-unit").value });
      doc.getElementById("plist-add-error").textContent = r.ok ? "" : r.error;
      if (r.ok) { doc.getElementById("plist-name").value = ""; doc.getElementById("plist-unit").value = ""; paintItems(); clearResult(); }
    });
    doc.getElementById("plist-calc-form").addEventListener("submit", function (e) {
      e.preventDefault();
      state.currency = Currency.normalizeCode(doc.getElementById("plist-currency").value);
      doc.getElementById("plist-currency").value = state.currency;
      state.contingency = doc.getElementById("plist-contingency").value;
      state.budget = doc.getElementById("plist-budget").value;
      var s = summarize(state, estimator);
      doc.getElementById("plist-error").textContent = s.ok ? "" : s.error;
      doc.getElementById("plist-result").innerHTML = s.ok ? resultHtml(s) : "";
      if (s.ok) doc.getElementById("plist-currency").value = state.currency;
    });
    doc.getElementById("plist-result").addEventListener("click", function (e) {
      var t = e.target; if (!t || !t.getAttribute || t.getAttribute("data-action") !== "copy") return;
      var ta = doc.getElementById("plist-text"), note = doc.getElementById("plist-copy-note");
      var can = win && win.navigator && win.navigator.clipboard && win.navigator.clipboard.writeText;
      if (can) {
        win.navigator.clipboard.writeText(ta.value).then(function () { note.textContent = "Copied."; }, function () { note.textContent = "Select the text above and copy it."; });
      } else { if (ta.select) ta.select(); note.textContent = "Select the text above and copy it."; }
    });
    ["paint", "material"].forEach(function (pid) {
      var btn = doc.getElementById(pid + "-add"), form = doc.getElementById(pid + "-form"), note = doc.getElementById(pid + "-add-note");
      if (!btn || !form) return;
      function stale() { btn.hidden = true; if (note) note.textContent = ""; }
      form.addEventListener("input", stale); form.addEventListener("change", stale);
      btn.addEventListener("click", function () {
        var last = win && win.hpwLast && win.hpwLast[pid];
        if (!last) return;
        var r = addItem(state, last);
        if (note) note.textContent = r.ok ? "Added to your project list (Project cost tab)." : r.error;
        if (r.ok) { paintItems(); clearResult(); }
      });
    });
    if (win && win.addEventListener) win.addEventListener("hpw-region", function () {
      setMarket(state, win.hpwRegion);
      var budgetField = doc.getElementById("plist-budget"); if (budgetField) budgetField.value = "";
      var currencyField = doc.getElementById("plist-currency"); if (currencyField) currencyField.value = state.currency;
      var currencyNote = doc.getElementById("plist-currency-note");
      if (currencyNote) currencyNote.textContent = "Country changed. Manual prices and quote ranges were cleared; re-enter them in " + (state.currency || "the selected market currency") + ". Quantities were kept.";
      clearResult(); paintItems();
    });
    if (!state.records && RPm && win && typeof win.fetch === "function") {
      win.fetch("reference-prices.json", { cache: "no-cache" }).then(function (r) { return r && r.ok ? r.json() : null; }).then(function (recs) {
        if (Array.isArray(recs) && recs.length) { state.records = recs; state.rp = RPm; paintItems(); }
      }).catch(function () {});
    }
    return { state: state };
  }
  if (typeof document !== "undefined" && typeof window !== "undefined" && document.getElementById) {
    init(document, window.HPWProjectEstimator, window);
  }
  return { PRESETS: PRESETS, createState: createState, setMarket: setMarket, addItem: addItem, addPreset: addPreset, removeItem: removeItem, setField: setField, setRoomPlan: setRoomPlan, buildEstimateInput: buildEstimateInput, summarize: summarize, init: init, esc: esc };
}));
