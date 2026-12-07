/* Hisaab.pk — Gold Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * 1 tola = 11.6638 g. Karat purity: 24K 100%, 22K 91.6%, 21K 87.5%, 18K 75%.
 * Metal value = weight in grams x rate per gram x purity.
 * Total = metal value + making charges (flat Rs and/or per gram).
 */
(function () {
  var TOLA_GRAMS = 11.6638;
  var PURITY = { '24': 1, '22': 0.916, '21': 0.875, '18': 0.75 };

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function weightInGrams(weight, unit) {
    var w = num(weight);
    return unit === 'tola' ? w * TOLA_GRAMS : w;
  }

  // d: {weight, unit, karat, ratePerGram, makingFlat, makingPerGram}
  function calculateGold(d) {
    var grams = weightInGrams(d.weight, d.unit);
    var purity = PURITY[String(d.karat)] != null ? PURITY[String(d.karat)] : 1;
    var rate = num(d.ratePerGram);
    var pureGrams = grams * purity;
    var metalValue = pureGrams * rate;
    var makingFlat = num(d.makingFlat);
    var makingPerGram = num(d.makingPerGram);
    var makingTotal = makingFlat + makingPerGram * grams;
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

  var api = { TOLA_GRAMS: TOLA_GRAMS, PURITY: PURITY, weightInGrams: weightInGrams, calculateGold: calculateGold, formatPKR: formatPKR };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabGold = api;

  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var r = calculateGold({
      weight: val('weight'), unit: val('unit'), karat: val('karat'),
      ratePerGram: val('rate'), makingFlat: val('making-flat'),
      makingPerGram: val('making-per-gram')
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-grams', r.grams.toLocaleString('en-PK', { maximumFractionDigits: 4 }) + ' g');
    set('r-pure', r.pureGrams.toLocaleString('en-PK', { maximumFractionDigits: 4 }) + ' g pure gold');
    set('r-metal', formatPKR(r.metalValue));
    set('r-making', formatPKR(r.makingTotal));
    set('r-total', formatPKR(r.total));
    var big = $('r-big');
    if (big) big.textContent = r.grams > 0 ? formatPKR(r.total) : 'Rs 0';
    var status = $('r-status');
    if (status) status.textContent = r.grams > 0
      ? 'Total value including making charges (if any).'
      : 'Enter your gold weight above to see its value.';
  }

  function init() {
    var form = $('gold-form');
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
