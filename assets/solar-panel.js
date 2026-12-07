/* Hisaab.pk — Solar Panel Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * System kW = (monthly units / 30 days) / peak sun hours / 0.80
 * (0.80 = performance ratio for inverter, wiring and heat losses).
 * Panels = ceil(system kW x 1000 / panel watts).
 * Roof area = panels x 27.8 sq ft x 1.4 (40% spacing for walkways/shade).
 * Install cost: on-grid ~Rs 140,000/kW, hybrid ~Rs 210,000/kW (mid 2026).
 * Saving = bill without solar - bill with solar (net billing, export Rs 8.13).
 */
(function () {
  var CITIES = {
    'lahore': { name: 'Lahore', psh: 5.08 },
    'karachi': { name: 'Karachi', psh: 5.94 },
    'islamabad': { name: 'Islamabad / Rawalpindi', psh: 5.38 },
    'quetta': { name: 'Quetta', psh: 6.10 },
    'peshawar': { name: 'Peshawar', psh: 5.30 },
    'multan': { name: 'Multan', psh: 5.60 },
    'faisalabad': { name: 'Faisalabad', psh: 5.20 },
    'hyderabad': { name: 'Hyderabad', psh: 5.80 }
  };
  var PERFORMANCE_RATIO = 0.80;
  var PANEL_AREA_SQFT = 27.8;
  var SPACING_FACTOR = 1.4;
  var COST_PER_KW = { 'on-grid': 140000, 'hybrid': 210000 };
  var EXPORT_RATE = 8.13; // Rs/unit, NEPRA net billing (Feb 2026)
  var DAYS_PER_MONTH = 30;
  // Unprotected slab rates (S.R.O. 279(I)/2026) for the saving estimate
  var SLABS = [
    { max: 100, rate: 22.44, fixed: 275 },
    { max: 200, rate: 28.91, fixed: 300 },
    { max: 300, rate: 33.10, fixed: 350 },
    { max: 400, rate: 36.46, fixed: 400 },
    { max: 500, rate: 38.95, fixed: 500 },
    { max: 600, rate: 40.22, fixed: 675 },
    { max: 700, rate: 41.85, fixed: 675 },
    { max: Infinity, rate: 47.20, fixed: 675 }
  ];
  var GST_RATE = 0.18, FCA = 2.06, QTA = 0.52;

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function billForUnits(units, loadKw) {
    var slab = SLABS[SLABS.length - 1];
    for (var i = 0; i < SLABS.length; i++) {
      if (units <= SLABS[i].max) { slab = SLABS[i]; break; }
    }
    var subtotal = units * slab.rate + slab.fixed * loadKw
      + units * FCA + units * QTA;
    return subtotal * (1 + GST_RATE);
  }

  // d: {units, city, panelWatts, systemType ('on-grid'|'hybrid'),
  //     selfConsumption (0-1), loadKw}
  function calculateSolar(d) {
    var units = num(d.units);
    var city = CITIES[d.city] || CITIES['lahore'];
    var panelWatts = num(d.panelWatts) || 585;
    var systemType = d.systemType || 'on-grid';
    var selfPct = num(d.selfConsumption);
    if (selfPct <= 0) selfPct = 0.60;
    if (selfPct > 1) selfPct = selfPct / 100;
    var loadKw = num(d.loadKw) || 1;

    var dailyUnits = units / DAYS_PER_MONTH;
    var systemKw = dailyUnits / city.psh / PERFORMANCE_RATIO;
    var panels = Math.ceil(systemKw * 1000 / panelWatts);
    var installedKw = panels * panelWatts / 1000;
    var roofSqft = panels * PANEL_AREA_SQFT * SPACING_FACTOR;
    var costPerKw = COST_PER_KW[systemType] || COST_PER_KW['on-grid'];
    var installCost = installedKw * costPerKw;

    // Monthly generation from the installed system
    var generation = installedKw * city.psh * DAYS_PER_MONTH;
    var selfConsumed = Math.min(generation * selfPct, units);
    var exportUnits = generation - selfConsumed;
    var importUnits = Math.max(units - selfConsumed, 0);
    var billWithout = billForUnits(units, loadKw);
    var importBill = billForUnits(importUnits, loadKw);
    var exportCredit = exportUnits * EXPORT_RATE;
    var billWith = Math.max(importBill - exportCredit, 0);
    var monthlySaving = Math.max(billWithout - billWith, 0);
    var paybackMonths = monthlySaving > 0 ? installCost / monthlySaving : 0;

    return {
      city: city, dailyUnits: dailyUnits, systemKw: systemKw,
      panels: panels, installedKw: installedKw, roofSqft: roofSqft,
      systemType: systemType, costPerKw: costPerKw,
      installCost: installCost, generation: generation,
      selfConsumed: selfConsumed, exportUnits: exportUnits,
      importUnits: importUnits, billWithout: billWithout,
      billWith: billWith, exportCredit: exportCredit,
      monthlySaving: monthlySaving, paybackMonths: paybackMonths
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    CITIES: CITIES, PERFORMANCE_RATIO: PERFORMANCE_RATIO,
    PANEL_AREA_SQFT: PANEL_AREA_SQFT, COST_PER_KW: COST_PER_KW,
    EXPORT_RATE: EXPORT_RATE,
    calculateSolar: calculateSolar, billForUnits: billForUnits,
    formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabSolar = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }
  function checked(id) { var el = $(id); return el ? el.checked : false; }

  function compute() {
    var r = calculateSolar({
      units: val('units'), city: val('city'),
      panelWatts: val('panel-watts'),
      systemType: checked('type-hybrid') ? 'hybrid' : 'on-grid',
      selfConsumption: val('self-consumption'), loadKw: val('load')
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-daily', r.dailyUnits.toFixed(1) + ' units/day');
    set('r-kw', r.systemKw.toFixed(2) + ' kW needed (' + r.installedKw.toFixed(2) + ' kW installed)');
    set('r-panels', r.panels + ' × ' + (num(val('panel-watts')) || 585) + ' W panels');
    set('r-roof', Math.round(r.roofSqft).toLocaleString('en-PK') + ' sq ft (with spacing)');
    set('r-cost', formatPKR(r.installCost));
    set('r-generation', Math.round(r.generation).toLocaleString('en-PK') + ' units/month');
    set('r-saving', formatPKR(r.monthlySaving) + ' / month');
    set('r-payback', r.paybackMonths > 0
      ? (r.paybackMonths / 12).toFixed(1) + ' years (' + Math.round(r.paybackMonths) + ' months)'
      : '—');
    var big = $('r-big');
    if (big) big.textContent = r.units > 0 ? r.panels + ' panels · ' + r.installedKw.toFixed(2) + ' kW' : '—';
    var status = $('r-status');
    if (status) {
      status.textContent = r.units > 0
        ? 'For ' + r.units + ' units/month in ' + r.city.name + ' (' + r.city.psh + ' peak sun hours).'
        : 'Enter your monthly units to size your solar system.';
    }
  }

  function init() {
    var form = $('solar-form');
    if (!form) return;
    form.addEventListener('input', compute);
    form.addEventListener('change', compute);
    var reset = $('reset-btn');
    if (reset) reset.addEventListener('click', function () {
      setTimeout(compute, 0);
    });
    compute();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
