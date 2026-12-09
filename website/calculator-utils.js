"use strict";
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.HPWCalculatorUtils = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  var ROUND_EPSILON = Number.EPSILON * 4;

  function blank(value) {
    return value === "" || value === null || value === undefined;
  }

  function positive(value, label) {
    if (blank(value) || !Number.isFinite(Number(value)) || Number(value) <= 0) {
      throw new Error(label + " must be greater than zero.");
    }
    return Number(value);
  }

  function nonNegative(value, label, includeZeroHint) {
    if (blank(value) || !Number.isFinite(Number(value)) || Number(value) < 0) {
      throw new Error(label + (includeZeroHint
        ? " must be zero or greater. Enter 0 if none."
        : " must be zero or greater."));
    }
    return Number(value);
  }

  // The scale-based tolerance absorbs small binary representation noise near
  // integer boundaries. Because Number.EPSILON is relative to 1, the effective
  // window is roughly 4–8 ULPs depending on magnitude/binade; a real fraction
  // inside that window is intentionally treated as boundary noise. Positive
  // requirements never become zero, and every non-zero result is a safe integer.
  function ceilCount(value) {
    if (!Number.isFinite(value) || value < 0 || value > Number.MAX_SAFE_INTEGER) return null;
    var nearest = Math.round(value);
    var tolerance = ROUND_EPSILON * Math.max(1, Math.abs(value));
    var adjusted = Math.abs(value - nearest) <= tolerance ? nearest : value;
    var count = value > 0 ? Math.max(1, Math.ceil(adjusted)) : 0;
    return Number.isSafeInteger(count) ? count : null;
  }

  function ceilCountNearest(value) {
    return ceilCount(value);
  }

  // Material packages/units must never become zero for a positive requirement.
  function requiredCount(value) {
    var count = ceilCount(value);
    return count === null ? null : Math.max(1, count);
  }

  function format(value, digits) {
    return Number(value).toLocaleString("en-US", {
      maximumFractionDigits: digits === undefined ? 3 : digits
    });
  }

  function element(doc, tag, text) {
    var node = doc.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  return {
    blank: blank,
    positive: positive,
    nonNegative: nonNegative,
    ceilCount: ceilCount,
    ceilCountNearest: ceilCountNearest,
    requiredCount: requiredCount,
    format: format,
    element: element
  };
});
