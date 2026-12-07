/* Hisaab.pk — Silver Price Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * 1 tola = 11.6638 g. Purity: 999 = 99.9% pure, 925 = 92.5% pure.
 * The rate per gram is the 999 (fine silver) rate, so 999 silver is
 * valued at the full rate and 925 silver at 925/999 of it.
 * Silver value = weight in grams x rate per gram x (purity / 999).
 */
(function () {
  var TOLA_GRAMS = 11.6638;
  var PURITY = { '999': 0.999, '925': 0.925 };

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function weightInGrams(weight, unit) {
    var w = num(weight);
    return unit === 'tola' ? w * TOLA_GRAMS : w;
  }

  // d: {weight, unit, purity, ratePerGram, makingFlat}
  function calculateSilver(d) {
    var grams = weightInGrams(d.weight, d.unit);
    var purity = PURITY[String(d.purity)] != null ? PURITY[String(d.purity)] : 0.999;
    var rate = num(d.ratePerGram);
    var pureGrams = grams * purity;
    // Rate is the 999 rate: value factor is purity relative to 999.
    var metalValue = grams * rate * (purity / 0.999);
    var makingTotal = num(d.makingFlat);
    var total = metalValue + makingTotal;
    return {
      grams: grams, purity: purity, pureGrams: pureGrams,
      metalValue: metalValue, makingTotal: makingTotal, total: total,
      perTola: grams > 0 ? total / (grams / TOLA_GRAMS) : 0
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = { TOLA_GRAMS: TOLA_GRAMS, PURITY: PURITY, weightInGrams: weightInGrams, calculateSilver: calculateSilver, formatPKR: formatPKR };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabSilver = api;

  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var r = calculateSilver({
      weight: val('weight'), unit: val('unit'), purity: val('purity'),
      ratePerGram: val('rate'), makingFlat: val('making-flat')
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-grams', r.grams.toLocaleString('en-PK', { maximumFractionDigits: 4 }) + ' g');
    set('r-pure', r.pureGrams.toLocaleString('en-PK', { maximumFractionDigits: 4 }) + ' g pure silver');
    set('r-metal', formatPKR(r.metalValue));
    set('r-making', formatPKR(r.makingTotal));
    set('r-total', formatPKR(r.total));
    var big = $('r-big');
    if (big) big.textContent = r.grams > 0 ? formatPKR(r.total) : 'Rs 0';
    var status = $('r-status');
    if (status) status.textContent = r.grams > 0
      ? 'Total value including making charges (if any).'
      : 'Enter your silver weight above to see its value.';
  }

  function init() {
    var form = $('silver-form');
    if (!form) return;
    form.addEventListener('input', compute);
    form.addEventListener('change', compute);
    var reset = $('reset-btn');
    if (reset) reset.addEventListener('click', function () { setTimeout(compute, 0); });
    compute();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
