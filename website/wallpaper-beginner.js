/* HomeProjectWise beginner wallpaper wall area (Issue #402, under #362). From the wall widths and heights the visitor entered, or from the room
 * entered once, it gives the wall area to cover. It never asks for roll or pattern details, never counts rolls or packages, never applies a hidden
 * waste percentage, and never contains a price. The approximate cost range, from approved structured reference data, is in wallpaper-reference.js.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HPWWallpaperBeginner = factory();
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  var LIN = { ft: 0.3048, "in": 0.0254, m: 1, cm: 0.01 }, M2_PER_FT2 = 0.09290304;
  function pos(x) { return Number.isFinite(x) && x > 0; }
  function area(rooms, unit, shared) {
    var lin = LIN[unit];
    if (!lin) return { ok: false, error: "Choose a unit of measurement." };
    var total = 0, n = 0, roomError = "";
    (Array.isArray(rooms) ? rooms : []).forEach(function (r) {
      if (!r || typeof r !== "object") { roomError = "Check each room's wall measurements."; return; }
      var w = 0, hasWidth = false;
      (Array.isArray(r.walls) ? r.walls : []).forEach(function (x) {
        if (!x || x.width === null || x.width === undefined || x.width === "" || Number.isNaN(x.width)) return;
        hasWidth = true;
        var width = Number(x.width);
        if (!Number.isFinite(width) || width <= 0) roomError = "Every entered wall width must be greater than zero.";
        else w += width;
      });
      var rawHeight = r.wallHeight;
      var hasHeight = !(rawHeight === null || rawHeight === undefined || rawHeight === "" || Number.isNaN(rawHeight));
      var hasLabel = typeof r.label === "string" && r.label.trim() !== "";
      // A completely untouched extra room is allowed; a partly completed room is never silently omitted.
      if (!hasWidth && !hasHeight && !hasLabel) return;
      if (!hasWidth || !(w > 0)) { roomError = roomError || "Enter at least one wall width for each room with measurements."; return; }
      if (!hasHeight) { roomError = roomError || "Enter the wall height for each room."; return; }
      var height = Number(rawHeight);
      if (!Number.isFinite(height) || height <= 0) { roomError = roomError || "Wall height must be greater than zero."; return; }
      total += w * height;
      n++;
    });
    if (roomError) return { ok: false, error: roomError };
    if (n > 0) {
      var m2 = total * lin * lin;
      return { ok: true, source: "walls", rooms: n, m2: m2, ft2: m2 / M2_PER_FT2, deductsOpenings: false };
    }
    if (shared && pos(shared.length) && pos(shared.width) && pos(shared.height)) {
      var sl = shared.unit === "ft" ? LIN.ft : 1, open = Number.isFinite(shared.openings) && shared.openings > 0 ? shared.openings : 0;
      var net = 2 * (shared.length + shared.width) * shared.height - open;
      if (net > 0) { var m2s = net * sl * sl; return { ok: true, source: "shared", rooms: 1, m2: m2s, ft2: m2s / M2_PER_FT2, deductsOpenings: open > 0 }; }
      return { ok: false, error: "The area of doors and windows must be smaller than the total wall area." };
    }
    return { ok: false, error: "Add at least one wall width and the wall height, or use “Enter your room once” above." };
  }
  function num(n) { return Number(n).toLocaleString("en-US", { maximumFractionDigits: 1 }); }
  function lines(res, costHandled) {
    var from = res.source === "shared" ? "your room entered once" : res.rooms + " room" + (res.rooms === 1 ? "" : "s");
    var notes = [
      res.source === "shared" ? (res.deductsOpenings ? "The doors and windows area you entered is deducted." : "No doors or windows are deducted.") : "Doors and windows are not deducted from the walls you enter.",
      "This is the wall surface only, before any pattern waste or trim. The number of rolls depends on the roll size and the pattern, which come from the product label: open Advanced settings to count rolls and, with your own price, the cost."
    ];
    // costHandled: the page shows the approximate cost range (or says why there is none) itself, so this text must not claim there is none.
    if (!costHandled) notes.push("A typical wallpaper cost range is not available yet.");
    return { headline: "Wall area to cover: " + num(res.m2) + " m² (" + num(res.ft2) + " ft²) from " + from, notes: notes };
  }
  return { area: area, lines: lines, LIN: LIN };
}));
