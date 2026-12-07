(function (root, factory) {
  var utils = root && root.HPWCalculatorUtils;
  if (!utils && typeof module === "object" && module.exports) utils = require("./calculator-utils.js");
  var api = factory(utils);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.HPWConcreteSlab = api;
}(typeof globalThis !== "undefined" ? globalThis : this, function (utils) {
  "use strict";
  var M_PER_FT = 0.3048, M_PER_IN = 0.0254, M_PER_CM = 0.01;
  var M3_PER_FT3 = 0.028316846592, M3_PER_YD3 = 0.764554857984;
  var QUICK_PRODUCTS = [
    {id:"quikrete-1101-40",publisher:"The QUIKRETE Companies",product:"QUIKRETE Concrete Mix 1101",package:"40 lb",label:"QUIKRETE Concrete Mix 1101 — 40 lb",yields:{ft3:0.30,L:8.5},date:"Copyright ©2022; no revision date shown",page:"PDF page 1",url:"https://www.quikrete.com/pdfs/data_sheet-concrete%20mix%201101.pdf"},
    {id:"quikrete-1101-50",publisher:"The QUIKRETE Companies",product:"QUIKRETE Concrete Mix 1101",package:"50 lb",label:"QUIKRETE Concrete Mix 1101 — 50 lb",yields:{ft3:0.375,L:10.6},date:"Copyright ©2022; no revision date shown",page:"PDF page 1",url:"https://www.quikrete.com/pdfs/data_sheet-concrete%20mix%201101.pdf"},
    {id:"quikrete-1101-60",publisher:"The QUIKRETE Companies",product:"QUIKRETE Concrete Mix 1101",package:"60 lb",label:"QUIKRETE Concrete Mix 1101 — 60 lb",yields:{ft3:0.45,L:12.7},date:"Copyright ©2022; no revision date shown",page:"PDF page 1",url:"https://www.quikrete.com/pdfs/data_sheet-concrete%20mix%201101.pdf"},
    {id:"quikrete-1101-80",publisher:"The QUIKRETE Companies",product:"QUIKRETE Concrete Mix 1101",package:"80 lb",label:"QUIKRETE Concrete Mix 1101 — 80 lb",yields:{ft3:0.60,L:17},date:"Copyright ©2022; no revision date shown",page:"PDF page 1",url:"https://www.quikrete.com/pdfs/data_sheet-concrete%20mix%201101.pdf"},
    {id:"quikrete-1101-90",publisher:"The QUIKRETE Companies",product:"QUIKRETE Concrete Mix 1101",package:"90 lb (regional availability)",label:"QUIKRETE Concrete Mix 1101 — 90 lb (regional availability)",yields:{ft3:0.675,L:19.1},date:"Copyright ©2022; no revision date shown",page:"PDF page 1",url:"https://www.quikrete.com/pdfs/data_sheet-concrete%20mix%201101.pdf",quikreteScope:true},
    {id:"sakrete-high-strength-40",publisher:"SAKRETE of North America LLC",product:"SAKRETE High-Strength Concrete Mix",package:"40 lb",label:"SAKRETE High-Strength Concrete Mix — 40 lb",yields:{ft3:0.30,m3:0.008},canonicalYieldUnit:"ft3",date:"Copyright ©2023; no revision date shown",page:"PDF page 1",url:"https://www.sakrete.com/wp-content/uploads/2024/01/Sakrete-High-Strength-Concrete-Mix-TDS.pdf"},
    {id:"sakrete-high-strength-60",publisher:"SAKRETE of North America LLC",product:"SAKRETE High-Strength Concrete Mix",package:"60 lb",label:"SAKRETE High-Strength Concrete Mix — 60 lb",yields:{ft3:0.45,m3:0.012},canonicalYieldUnit:"ft3",date:"Copyright ©2023; no revision date shown",page:"PDF page 1",url:"https://www.sakrete.com/wp-content/uploads/2024/01/Sakrete-High-Strength-Concrete-Mix-TDS.pdf"},
    {id:"sakrete-high-strength-80",publisher:"SAKRETE of North America LLC",product:"SAKRETE High-Strength Concrete Mix",package:"80 lb",label:"SAKRETE High-Strength Concrete Mix — 80 lb",yields:{ft3:0.60,m3:0.016},canonicalYieldUnit:"ft3",date:"Copyright ©2023; no revision date shown",page:"PDF page 1",url:"https://www.sakrete.com/wp-content/uploads/2024/01/Sakrete-High-Strength-Concrete-Mix-TDS.pdf"},
    {id:"sakrete-high-strength-90",publisher:"SAKRETE of North America LLC",product:"SAKRETE High-Strength Concrete Mix",package:"90 lb",label:"SAKRETE High-Strength Concrete Mix — 90 lb",yields:{ft3:0.66,m3:0.02},canonicalYieldUnit:"ft3",date:"Copyright ©2023; no revision date shown",page:"PDF page 1",url:"https://www.sakrete.com/wp-content/uploads/2024/01/Sakrete-High-Strength-Concrete-Mix-TDS.pdf"},
    {id:"sakrete-high-strength-25kg",publisher:"SAKRETE of North America LLC",product:"SAKRETE High-Strength Concrete Mix",package:"25 kg (Canada)",label:"SAKRETE High-Strength Concrete Mix — 25 kg (Canada)",yields:{ft3:0.41,m3:0.012},canonicalYieldUnit:"ft3",date:"Copyright ©2023; no revision date shown",page:"PDF page 1",url:"https://www.sakrete.com/wp-content/uploads/2024/01/Sakrete-High-Strength-Concrete-Mix-TDS.pdf"},
    {id:"sakrete-high-strength-30kg",publisher:"SAKRETE of North America LLC",product:"SAKRETE High-Strength Concrete Mix",package:"30 kg (Canada)",label:"SAKRETE High-Strength Concrete Mix — 30 kg (Canada)",yields:{ft3:0.50,m3:0.014},canonicalYieldUnit:"ft3",date:"Copyright ©2023; no revision date shown",page:"PDF page 1",url:"https://www.sakrete.com/wp-content/uploads/2024/01/Sakrete-High-Strength-Concrete-Mix-TDS.pdf"}
  ];
  function positive(value, label) {
    if (value === "" || value === null || value === undefined) throw new Error(label + " is required.");
    var n = Number(value);
    if (!Number.isFinite(n) || n <= 0) throw new Error(label + " must be greater than zero.");
    return n;
  }
  function fmtNumber(n, digits) {
    var value = Number(n), rendered = value.toLocaleString("en-US", { maximumFractionDigits:digits });
    return value > 0 && Number(rendered.replace(/,/g, "")) === 0 ? value.toExponential(3) : rendered;
  }
  function getQuickProducts() {
    return QUICK_PRODUCTS.map(function (row) {
      return Object.assign({}, row, { yields:Object.assign({}, row.yields) });
    });
  }
  function getQuickProduct(id) {
    var row = QUICK_PRODUCTS.find(function (item) { return item.id === id; });
    return row ? Object.assign({}, row, { yields:Object.assign({}, row.yields) }) : null;
  }
  function unitLabel(unit) {
    return unit === "m3" ? "m³" : unit === "ft3" ? "ft³" : unit === "yd3" ? "yd³" : unit === "L" ? "L" : "";
  }
  function volumeInUnit(volumeM3, unit) {
    var factor = unit === "m3" ? 1 : unit === "ft3" ? M3_PER_FT3 :
      unit === "yd3" ? M3_PER_YD3 : unit === "L" ? 0.001 : NaN;
    if (!Number.isFinite(factor) || factor <= 0) throw new Error("Choose a valid bag-yield unit.");
    return volumeM3 / factor;
  }
  function calculate(input) {
    if (!input || typeof input !== "object") throw new Error("Enter the slab measurements.");
    var lengthUnit = input.lengthUnit === "m" || input.lengthUnit === "ft" ? input.lengthUnit : null;
    if (!lengthUnit) throw new Error("Choose metres or feet for length and width.");
    var thicknessUnit = input.thicknessUnit === "cm" || input.thicknessUnit === "in" ? input.thicknessUnit : null;
    if (!thicknessUnit) throw new Error("Choose centimetres or inches for thickness.");
    var length = positive(input.length, "Length"), width = positive(input.width, "Width");
    var thickness = positive(input.thickness, "Thickness");
    var lengthFactor = lengthUnit === "ft" ? M_PER_FT : 1;
    var thicknessFactor = thicknessUnit === "in" ? M_PER_IN : M_PER_CM;
    var lengthM = length * lengthFactor, widthM = width * lengthFactor, thicknessM = thickness * thicknessFactor;
    var volumeM3 = lengthM * widthM * thicknessM;
    if (!Number.isFinite(volumeM3) || volumeM3 <= 0) throw new Error("The calculated volume is outside the supported range.");
    var volumeFt3 = volumeM3 / M3_PER_FT3, volumeYd3 = volumeM3 / M3_PER_YD3;
    if (!Number.isFinite(volumeFt3) || !Number.isFinite(volumeYd3)) throw new Error("The converted volume is outside the supported range.");
    var result = {
      length:length, width:width, thickness:thickness, lengthUnit:lengthUnit, thicknessUnit:thicknessUnit,
      lengthM:lengthM, widthM:widthM, thicknessM:thicknessM, volumeM3:volumeM3,
      volumeFt3:volumeFt3, volumeYd3:volumeYd3,
      allowancePercent:null, adjustedVolumeM3:volumeM3,
      bagCount:null, bagRatio:null, bagVolumeInUnit:null, bagYieldUnit:null,
      productName:null, bagYield:null, bagDetailsIncomplete:false,
      bagYieldSource:"visitor", bagPublisher:"", bagSourceDate:"", bagSourcePage:"", bagSourceUrl:"", bagPackageLabel:""
    };
    var allowanceBlank = input.allowancePercent === "" || input.allowancePercent === null || input.allowancePercent === undefined;
    if (!allowanceBlank) {
      var allowance = Number(input.allowancePercent);
      if (!Number.isFinite(allowance) || allowance < 0) throw new Error("Extra allowance must be zero or greater, or leave it blank.");
      result.allowancePercent = allowance;
      result.adjustedVolumeM3 = volumeM3 * (1 + allowance / 100);
      if (!Number.isFinite(result.adjustedVolumeM3)) throw new Error("The adjusted volume is outside the supported range.");
    }
    var name = String(input.productName || "").trim();
    var yieldBlank = input.bagYield === "" || input.bagYield === null || input.bagYield === undefined;
    var bagYield = yieldBlank ? null : positive(input.bagYield, "Published yield per bag");
    if (name && !yieldBlank) {
      var bagUnit = input.bagYieldUnit;
      if (bagUnit === "" || bagUnit === null || bagUnit === undefined) {
        result.bagDetailsIncomplete = true;
      } else {
        var bagVolumeInUnit = volumeInUnit(result.adjustedVolumeM3, bagUnit);
        var ratio = bagVolumeInUnit / bagYield;
        if (!Number.isFinite(ratio) || ratio <= 0) throw new Error("The bag estimate is outside the supported range.");
        result.bagCount = utils.requiredCount(ratio);
        if (result.bagCount === null) throw new Error("The bag quantity is outside the supported safe-integer range.");
        result.bagRatio = ratio; result.bagVolumeInUnit = bagVolumeInUnit;
        result.productName = name; result.bagYield = bagYield; result.bagYieldUnit = bagUnit;
        result.bagYieldSource = input.bagYieldSource === "manufacturer" ? "manufacturer" : "visitor";
        result.bagPublisher = String(input.bagPublisher || "");
        result.bagSourceDate = String(input.bagSourceDate || "");
        result.bagSourcePage = String(input.bagSourcePage || "");
        result.bagSourceUrl = String(input.bagSourceUrl || "");
        result.bagPackageLabel = String(input.bagPackageLabel || "");
      }
    } else if (name || !yieldBlank) {
      result.bagDetailsIncomplete = true;
    }
    return result;
  }
  function format(result) {
    return {
      convertedLength:fmtNumber(result.lengthM,6), convertedWidth:fmtNumber(result.widthM,6), convertedThickness:fmtNumber(result.thicknessM,6),
      metric:fmtNumber(result.volumeM3,4) + " m³", feet:fmtNumber(result.volumeFt3,3) + " ft³", yards:fmtNumber(result.volumeYd3,3) + " yd³",
      adjustedMetric:fmtNumber(result.adjustedVolumeM3,4) + " m³",
      adjustedFeet:fmtNumber(result.adjustedVolumeM3 / M3_PER_FT3,3) + " ft³",
      adjustedYards:fmtNumber(result.adjustedVolumeM3 / M3_PER_YD3,3) + " yd³",
      adjustedLitres:fmtNumber(result.adjustedVolumeM3 * 1000,3) + " L"
    };
  }
  function init(doc, win) {
    var form = doc.getElementById("concrete-slab-form");
    if (!form) return null;
    var length = doc.getElementById("slab-length"), width = doc.getElementById("slab-width");
    var lengthUnit = doc.getElementById("slab-length-unit"), roomNote = doc.getElementById("slab-room-note");
    var modeInputs = Array.from(doc.querySelectorAll('input[name="slab-mode"]'));
    var quickSettings = doc.getElementById("slab-quick-settings");
    var productSelect = doc.getElementById("slab-quick-product");
    var productName = doc.getElementById("slab-product-name");
    var bagYieldInput = doc.getElementById("slab-bag-yield");
    var bagYieldUnit = doc.getElementById("slab-bag-yield-unit");
    var sourceNote = doc.getElementById("slab-quick-source-note");
    var scopeWarning = doc.getElementById("slab-scope-warning");
    var yieldSource = "visitor";
    function isQuickMode() { return modeInputs.some(function (el) { return el.checked && el.value === "quick"; }); }
    function appendSourceLink(row) {
      if (!sourceNote || !row) return;
      var a = doc.createElement("a");
      a.href = row.url; a.target = "_blank"; a.rel = "noopener";
      a.textContent = row.publisher + " data sheet";
      sourceNote.appendChild(a);
    }
    function setSourceNote(text, row) {
      if (!sourceNote) return;
      sourceNote.textContent = text + (row ? " " + row.date + "; " + row.page + ". Source: " : "");
      if (row) appendSourceLink(row);
    }
    function updateScopeWarning() {
      if (!scopeWarning) return;
      scopeWarning.textContent = "";
      var selected = productSelect && getQuickProduct(productSelect.value);
      var isQuikrete1101 = !!(selected && selected.quikreteScope) || /quikrete[\s\S]*1101/i.test(String(productName.value || ""));
      var thicknessField = doc.getElementById("slab-thickness");
      var thicknessUnitField = doc.getElementById("slab-thickness-unit");
      var raw = thicknessField.value;
      if (!isQuikrete1101 || raw === "") return;
      var value = Number(raw);
      if (!Number.isFinite(value) || value <= 0) return;
      var mm = thicknessUnitField.value === "in" ? value * 25.4 : thicknessUnitField.value === "cm" ? value * 10 : NaN;
      if (!Number.isFinite(mm) || mm >= 50) return;
      scopeWarning.textContent = "QUIKRETE Concrete Mix 1101 source scope: the data sheet says it is designed for placements 2 in (50 mm) or thicker. Your entered thickness is below 50 mm. Source: ";
      var a = doc.createElement("a");
      a.href = "https://www.quikrete.com/pdfs/data_sheet-concrete%20mix%201101.pdf";
      a.target = "_blank"; a.rel = "noopener"; a.textContent = "QUIKRETE data sheet (PDF page 1)";
      scopeWarning.appendChild(a);
    }
    function applyPublishedYield() {
      var row = productSelect && getQuickProduct(productSelect.value);
      if (!row) return;
      if (row.canonicalYieldUnit && row.yields[row.canonicalYieldUnit] !== undefined) {
        var canon = row.canonicalYieldUnit, canonValue = row.yields[canon];
        bagYieldUnit.value = canon;
        bagYieldInput.value = String(canonValue);
        yieldSource = "manufacturer";
        var reference = row.yields.m3 !== undefined ? " The data sheet also prints " + row.yields.m3 + " m³ for this package, rounded separately; it is shown for reference only and is not used, so the count is the same whether you enter metric or imperial dimensions." : "";
        setSourceNote("Published yield used for the count: " + canonValue + " " + unitLabel(canon) + " per " + row.package + ", as printed." + reference + " The field remains editable; any edit uses your entered value.", row);
        return;
      }
      var unit = bagYieldUnit.value;
      var published = unit && Object.prototype.hasOwnProperty.call(row.yields, unit) ? row.yields[unit] : null;
      if (published === null || published === undefined) {
        bagYieldInput.value = "";
        yieldSource = "visitor";
        setSourceNote(unit ? "No published " + unitLabel(unit) + " yield is listed for this exact package. Enter the yield printed on the bag; no conversion or interpolation is used." : "Choose the yield unit shown by the source for this package. The yield remains editable.", row);
        return;
      }
      bagYieldInput.value = String(published);
      yieldSource = "manufacturer";
      setSourceNote("Published yield: " + published + " " + unitLabel(unit) + " per " + row.package + ", as printed. The field remains editable; any edit uses your entered value.", row);
    }
    function updateQuickProduct() {
      var id = productSelect && productSelect.value;
      var row = id ? getQuickProduct(id) : null;
      if (id === "other") {
        productName.value = ""; productName.readOnly = false;
        bagYieldInput.value = ""; yieldSource = "visitor";
        setSourceNote("Other product: no preset. Enter the exact product name and the yield printed on its bag. No yield is inferred from package weight.", null);
      } else if (row) {
        productName.value = row.label; productName.readOnly = true;
        applyPublishedYield();
      } else {
        productName.value = ""; productName.readOnly = false;
        bagYieldInput.value = ""; yieldSource = "visitor";
        setSourceNote("Choose a named product and package. For another product, choose Other — no preset and enter the yield printed on the bag.", null);
      }
      updateScopeWarning();
    }
    function populateProducts() {
      if (!productSelect) return;
      var other = productSelect.querySelector('option[value="other"]');
      QUICK_PRODUCTS.forEach(function (row) {
        var option = doc.createElement("option");
        option.value = row.id; option.textContent = row.label;
        productSelect.insertBefore(option, other || null);
      });
    }
    function updateMode() {
      var quick = isQuickMode();
      if (quickSettings) quickSettings.hidden = !quick;
      if (!quick) productName.readOnly = false;
      else if (productSelect && productSelect.value && productSelect.value !== "other") productName.readOnly = true;
    }
    populateProducts();
    modeInputs.forEach(function (el) { el.addEventListener("change", updateMode); });
    if (productSelect) productSelect.addEventListener("change", updateQuickProduct);
    if (bagYieldUnit) bagYieldUnit.addEventListener("change", function () {
      // A yield the visitor typed is theirs: changing the unit must never replace it with a preset.
      if (yieldSource === "visitor" && bagYieldInput.value !== "") return;
      if (productSelect && productSelect.value && productSelect.value !== "other") applyPublishedYield();
    });
    if (bagYieldInput) bagYieldInput.addEventListener("input", function () {
      yieldSource = "visitor";
      var row = productSelect && getQuickProduct(productSelect.value);
      if (row) setSourceNote("You edited the yield; the calculation will use your entered value, not the preset. Source row:", row);
    });
    productName.addEventListener("input", function () { yieldSource = "visitor"; updateScopeWarning(); });
    doc.getElementById("slab-thickness").addEventListener("input", updateScopeWarning);
    doc.getElementById("slab-thickness-unit").addEventListener("change", updateScopeWarning);
    updateMode();
    updateScopeWarning();
    try {
      if (win.opener && !win.opener.closed && win.opener.location.origin === win.location.origin && win.opener.hpwRoom) {
        var room = win.opener.hpwRoom;
        if (Number(room.length) > 0 && Number(room.width) > 0 && (room.unit === "m" || room.unit === "ft")) {
          length.value = String(Number(room.length)); width.value = String(Number(room.width)); lengthUnit.value = room.unit;
          roomNote.textContent = "Length and width copied from your shared room. Thickness is still blank; enter the value from your own plan or measurement.";
        }
      }
    } catch (e) { /* Cross-window access is optional; manual measurements remain available. */ }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var error = doc.getElementById("concrete-slab-error"), output = doc.getElementById("concrete-slab-result");
      error.textContent = ""; output.textContent = "";
      try {
        var selectedRow = productSelect && getQuickProduct(productSelect.value);
        if (selectedRow && selectedRow.label !== productName.value) selectedRow = null;
        var data = calculate({
          length:length.value, width:width.value, lengthUnit:lengthUnit.value,
          thickness:doc.getElementById("slab-thickness").value,
          thicknessUnit:doc.getElementById("slab-thickness-unit").value,
          productName:productName.value,
          bagYield:bagYieldInput.value,
          allowancePercent:doc.getElementById("slab-allowance").value,
          bagYieldUnit:bagYieldUnit.value,
          bagYieldSource:yieldSource,
          bagPublisher:selectedRow ? selectedRow.publisher : "",
          bagSourceDate:selectedRow ? selectedRow.date : "",
          bagSourcePage:selectedRow ? selectedRow.page : "",
          bagSourceUrl:selectedRow ? selectedRow.url : "",
          bagPackageLabel:selectedRow ? selectedRow.package : ""
        });
        var volume = format(data);
        function line(value, strong) {
          var p = doc.createElement("p");
          if (strong) { var b = doc.createElement("strong"); b.textContent = value; p.appendChild(b); }
          else p.textContent = value;
          output.appendChild(p);
        }
        var lengthText=data.length+" "+(data.lengthUnit==="ft"?"ft":"m");
        var widthText=data.width+" "+(data.lengthUnit==="ft"?"ft":"m");
        var thickText=data.thickness+" "+(data.thicknessUnit==="in"?"in":"cm");
        line("Entered dimensions: "+lengthText+" × "+widthText+" × "+thickText+".");
        line("Convert to metres: "+volume.convertedLength+" m × "+volume.convertedWidth+" m × "+volume.convertedThickness+" m = "+volume.metric+".");
        line("Equivalent volume: "+volume.feet+" and "+volume.yards+".",true);
        if (data.allowancePercent !== null) {
          line("Your entered extra allowance: "+data.allowancePercent+"%.");
          line("Adjusted volume: base volume × (1 + "+data.allowancePercent+" ÷ 100) = "+volume.adjustedMetric+" ("+volume.adjustedFeet+"; "+volume.adjustedYards+").");
        }
        line("Conversions: 1 ft = 0.3048 m; 1 in = 0.0254 m; 1 cm = 0.01 m. 1 ft³ = 0.028316846592 m³; 1 yd³ = 0.764554857984 m³.");
        if (data.bagCount === null) line(data.bagDetailsIncomplete ? "Bag count not calculated: enter the named product, its published yield per bag, and the yield unit. Your volume result is still shown; no yield is assumed." : "Bag count not calculated. Add a named product and its published yield per bag if you want this optional estimate.");
        else {
          var unit = data.bagYieldUnit, unitText = unitLabel(unit);
          line("Optional volume-equivalent minimum for "+data.productName+": "+fmtNumber(data.bagVolumeInUnit,3)+" "+unitText+" ÷ "+data.bagYield+" "+unitText+" per bag = "+data.bagRatio.toLocaleString("en-US",{maximumFractionDigits:4})+" bags; rounded up to "+data.bagCount+" whole bags (volume-equivalent minimum).");
          if (data.bagYieldSource === "manufacturer") line("Published manufacturer yield used as printed without converting the yield: "+data.bagPublisher+"; "+data.bagSourceDate+"; "+data.bagSourcePage+". Check the bag you buy.");
          else line("Yield entered or edited by you; no manufacturer preset was assumed for this value.");
          if (data.bagYieldSource === "manufacturer" && selectedRow && selectedRow.canonicalYieldUnit && selectedRow.yields.m3 !== undefined && data.bagYieldUnit === selectedRow.canonicalYieldUnit) line("The manufacturer's separately rounded " + selectedRow.yields.m3 + " m³ figure for this package is shown for reference only and was not used, so the whole-bag count does not depend on the units you entered.");
        }
        line("This is a volume calculation only, not a slab design.");
      } catch (e) { error.textContent=e&&e.message?e.message:"Check the measurements and try again."; }
    });
    return {calculate:calculate,getQuickProducts:getQuickProducts,getQuickProduct:getQuickProduct};
  }
  if (typeof document !== "undefined" && typeof window !== "undefined" && document.getElementById) init(document,window);
  return {calculate:calculate,format:format,init:init,getQuickProducts:getQuickProducts,getQuickProduct:getQuickProduct,volumeInUnit:volumeInUnit};
}));
