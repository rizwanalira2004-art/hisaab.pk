/* Hisaab.pk — Punjab Token Tax Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Rates verified 7 December 2026 against the Punjab Excise, Taxation &
 * Narcotics Control Department rate table for 2026-27 (as reported by
 * multiple sources on 13 Oct – 30 Nov 2026):
 * - Motorcycle: Rs 1,500 once, at registration.
 * - Car up to 1000cc: Rs 20,000 once (lifetime token).
 * - Car 1001–2000cc: 0.3% of invoice price per year (was 0.2% in 2025-26).
 * - Car above 2000cc: 0.4% of invoice price per year (was 0.3% in 2025-26).
 * Minimum annual amounts apply per engine band (Excise table):
 * 1001–1300cc Rs 1,800 · 1301–1500cc Rs 6,000 · 1501–2000cc Rs 9,000 ·
 * 2001–2500cc Rs 12,000 · above 2500cc Rs 15,000.
 * A 10% rebate applies when the tax is paid before 31 August.
 * Rates change with the provincial budget — always verify at
 * Excise Punjab / e-Pay Punjab before paying.
 */
(function () {
  var MOTORCYCLE_TAX = 1500;
  var SMALL_CAR_TAX = 20000; // up to 1000cc, once (lifetime)
  var REBATE_RATE = 0.10; // paid before 31 August

  // Annual car bands above 1000cc: [maxCc, rate, minimum]
  var CAR_BANDS = [
    { maxCc: 1300, rate: 0.003, minimum: 1800 },
    { maxCc: 1500, rate: 0.003, minimum: 6000 },
    { maxCc: 2000, rate: 0.003, minimum: 9000 },
    { maxCc: 2500, rate: 0.004, minimum: 12000 },
    { maxCc: Infinity, rate: 0.004, minimum: 15000 }
  ];

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function bandFor(cc) {
    for (var i = 0; i < CAR_BANDS.length; i++) {
      if (cc <= CAR_BANDS[i].maxCc) return CAR_BANDS[i];
    }
    return CAR_BANDS[CAR_BANDS.length - 1];
  }

  // d: {vehicle: 'car'|'motorcycle', cc, invoicePrice, earlyRebate: bool}
  // Returns {tax, rebate, payable, once, band, ratePct, minimum}
  function calculateTokenTax(d) {
    if (d.vehicle === 'motorcycle') {
      return { tax: MOTORCYCLE_TAX, rebate: 0, payable: MOTORCYCLE_TAX, once: true,
        band: null, ratePct: null, minimum: null,
        note: 'One-time payment at registration — no annual token tax.' };
    }
    var cc = num(d.cc);
    if (cc > 0 && cc <= 1000) {
      return { tax: SMALL_CAR_TAX, rebate: 0, payable: SMALL_CAR_TAX, once: true,
        band: null, ratePct: null, minimum: null,
        note: 'One-time lifetime token tax for cars up to 1000cc.' };
    }
    var band = bandFor(cc);
    var computed = num(d.invoicePrice) * band.rate;
    var tax = Math.max(computed, band.minimum);
    var rebate = d.earlyRebate ? Math.round(tax * REBATE_RATE) : 0;
    return { tax: Math.round(tax), rebate: rebate, payable: Math.round(tax) - rebate,
      once: false, band: band, ratePct: band.rate * 100, minimum: band.minimum,
      note: 'Annual token tax for 2026-27.' };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    MOTORCYCLE_TAX: MOTORCYCLE_TAX, SMALL_CAR_TAX: SMALL_CAR_TAX,
    REBATE_RATE: REBATE_RATE, CAR_BANDS: CAR_BANDS,
    calculateTokenTax: calculateTokenTax, formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabTokenTax = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }
  function checked(id) { var el = $(id); return el ? el.checked : false; }

  function compute() {
    var vehicle = val('vehicle-type') || 'car';
    var carBox = $('car-fields');
    if (carBox) carBox.style.display = vehicle === 'car' ? '' : 'none';
    var r = calculateTokenTax({
      vehicle: vehicle,
      cc: val('cc'),
      invoicePrice: val('invoice-price'),
      earlyRebate: checked('early-rebate')
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    var hasInput = vehicle === 'motorcycle' || num(val('cc')) > 0;
    set('r-status', hasInput ? r.note : 'Select your vehicle and enter its details to see the token tax.');
    set('r-big', hasInput ? formatPKR(r.payable) : '—');
    set('r-tax', hasInput ? formatPKR(r.tax) : '—');
    set('r-rate', r.ratePct ? r.ratePct + '% of invoice price' : (vehicle === 'motorcycle' ? 'Fixed' : 'Fixed'));
    set('r-min', r.minimum ? formatPKR(r.minimum) : '—');
    set('r-rebate', r.rebate ? '− ' + formatPKR(r.rebate) + ' (10% early-payment rebate)' : 'No rebate');
    set('r-payable', hasInput ? formatPKR(r.payable) + (r.once ? ' (one-time)' : ' per year') : '—');
  }

  function init() {
    var form = $('token-form');
    if (!form) return;
    form.addEventListener('input', compute);
    form.addEventListener('change', compute);
    var reset = $('reset-btn');
    if (reset) reset.addEventListener('click', function () { setTimeout(compute, 0); });
    compute();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
