"use strict";
/*
 * D-PRICE market-range statistics: the public, production-facing surface (offline, deterministic, no network).
 * Implements sections 5-6 of docs/D-PRICE-US-INTERIOR-WALL-PAINT-MATERIAL-CARD-SAMPLING-2026-12-05.md for the first
 * pilot cohort. Market-rule pooling can only use the registry file pinned in the internal core
 * (data/d_price_market_rules.json plus its SHA-256); no function exported here accepts a registry.
 * The registry test hook lives only in ./market_range_core.js, which production code must not import
 * (enforced by a repository check in scripts/test_market_range_stats.js).
 */
const core = require("./market_range_core.js");

module.exports = Object.freeze({
  PILOT_COHORT: core.PILOT_COHORT, GATES: core.GATES, TIERS: core.TIERS, GALLONS_PER_UNIT: core.GALLONS_PER_UNIT, US_GALLON_L: core.US_GALLON_L,
  PINNED_MARKET_RULES_SHA256: core.PINNED_MARKET_RULES_SHA256,
  normalizeToGallon: core.normalizeToGallon, percentileType7: core.percentileType7, median: core.median, mean: core.mean,
  validateObservation: core.validateObservation, validateDataset: core.validateDataset, aggregateSlice: core.aggregateSlice,
  aggregateDataset: core.aggregateDataset, aggregateObservations: core.aggregateObservations
});
