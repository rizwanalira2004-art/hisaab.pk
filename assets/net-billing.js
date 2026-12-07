/* Hisaab.pk — Net Billing Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * NEPRA Prosumer Regulations (Feb 2026) replaced net metering with
 * net billing: exported units are credited at Rs 8.13/unit, while
 * imported units are billed at the normal residential tariff.
 * Generation = system kW x peak sun hours x 30 days.
 * Import bill uses the same unprotected slab logic as the bill calculator.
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
  var EXPORT_RATE = 8.13; // Rs/unit, NEPRA net billing (Feb 2026)
  var DAYS_PER_MONTH = 30;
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
  var GST_RATE = 0.18;
  var DEFAULT_FCA = 2.06, DEFAULT_QTA = 0.52;

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function billForUnits(units, loadKw, fca, qta) {
    var slab = SLABS[SLABS.length - 1];
    for (var i = 0; i < SLABS.length; i++) {
      if (units <= SLABS[i].max) { slab = SLABS[i]; break; }
    }
    var subtotal = units * slab.rate + slab.fixed * loadKw
      + units * fca + units * qta;
    return { bill: subtotal * (1 + GST_RATE), rate: slab.rate };
  }

  // d: {units, systemKw, generation (optional override), selfConsumption (0-1),
  //     city, loadKw, fca, qta}
  function calculateNetBilling(d) {
    var units = num(d.units);
    var systemKw = num(d.systemKw);
    var city = CITIES[d.city] || CITIES['lahore'];
    var generation = num(d.generation);
    if (!generation && systemKw > 0) {
      generation = systemKw * city.psh * DAYS_PER_MONTH;
    }
    var selfPct = num(d.selfConsumption);
    if (selfPct <= 0) selfPct = 0.60;
    if (selfPct > 1) selfPct = selfPct / 100;
    var loadKw = num(d.loadKw) || 1;
    var fca = d.fca === undefined || d.fca === '' ? DEFAULT_FCA : num(d.fca);
    var qta = d.qta === undefined || d.qta === '' ? DEFAULT_QTA : num(d.qta);

    var selfConsumed = Math.min(generation * selfPct, units);
    var exportUnits = generation - selfConsumed;
    var importUnits = Math.max(units - selfConsumed, 0);
    var importBill = billForUnits(importUnits, loadKw, fca, qta);
    var exportCredit = exportUnits * EXPORT_RATE;
    var netBill = importBill.bill - exportCredit;
    var billWithout = billForUnits(units, loadKw, fca, qta);
    var saving = billWithout.bill - netBill;
    return {
      city: city, systemKw: systemKw, generation: generation,
      selfConsumed: selfConsumed, exportUnits: exportUnits,
      importUnits: importUnits, importRate: importBill.rate,
      importBill: importBill.bill, exportCredit: exportCredit,
      netBill: netBill, billWithout: billWithout.bill, saving: saving
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    CITIES: CITIES, EXPORT_RATE: EXPORT_RATE,
    calculateNetBilling: calculateNetBilling,
    billForUnits: billForUnits, formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabNetBilling = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var r = calculateNetBilling({
      units: val('units'), systemKw: val('system-kw'),
      generation: val('generation'),
      selfConsumption: val('self-consumption'),
      city: val('city'), loadKw: val('load'),
      fca: val('fca'), qta: val('qta')
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-generation', Math.round(r.generation).toLocaleString('en-PK') + ' units/month');
    set('r-self', Math.round(r.selfConsumed).toLocaleString('en-PK') + ' units used at home');
    set('r-import', Math.round(r.importUnits).toLocaleString('en-PK') + ' units × Rs ' + r.importRate.toFixed(2));
    set('r-export', Math.round(r.exportUnits).toLocaleString('en-PK') + ' units × Rs ' + EXPORT_RATE.toFixed(2));
    set('r-import-bill', formatPKR(r.importBill));
    set('r-credit', '− ' + formatPKR(r.exportCredit));
    set('r-without', formatPKR(r.billWithout));
    set('r-saving', formatPKR(r.saving) + ' / month');
    var big = $('r-big');
    if (big) {
      big.textContent = r.units > 0
        ? (r.netBill >= 0 ? formatPKR(r.netBill) : 'Credit ' + formatPKR(-r.netBill))
        : 'Rs 0';
    }
    var status = $('r-status');
    if (status) {
      if (!r.units) status.textContent = 'Enter your monthly consumption and solar system size.';
      else if (r.netBill < 0) status.textContent = 'Your exports are worth more than your imports — the extra credit carries forward on your bill.';
      else status.textContent = 'Estimated monthly bill after net billing (vs ' + formatPKR(r.billWithout) + ' without solar).';
    }
  }

  function init() {
    var form = $('netbilling-form');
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
