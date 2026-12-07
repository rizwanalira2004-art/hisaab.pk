/* Hisaab.pk — Ushr Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Ushr is Zakat on agricultural produce: 10% (one tenth) of the crop
 * when it is rain-fed or naturally irrigated, and 5% (one twentieth)
 * when it is irrigated by artificial means (canal, tube well, etc.).
 * There is no fixed nisab of 5 wasq applied here — most Hanafi
 * scholars in Pakistan apply Ushr on any harvest, large or small.
 * Ushr is due at harvest time, not after a lunar year.
 */
(function () {
  var RATE_RAIN_FED = 0.10;
  var RATE_IRRIGATED = 0.05;
  var RATE_MIXED = 0.075;

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function ushrRate(irrigation) {
    if (irrigation === 'irrigated') return RATE_IRRIGATED;
    if (irrigation === 'mixed') return RATE_MIXED;
    return RATE_RAIN_FED;
  }

  // d: {mode: 'weight' | 'value', amount, irrigation, pricePerKg}
  // Returns ushr in the same unit as the input (kg or PKR). When the
  // harvest is entered by weight and a price per kg is given, ushrCash
  // is the cash value of the Ushr (for paying in cash instead of grain).
  function calculateUshr(d) {
    var amount = num(d.amount);
    var rate = ushrRate(d.irrigation);
    var ushr = amount * rate;
    var pricePerKg = num(d.pricePerKg);
    var ushrCash = (d.mode === 'weight' && pricePerKg > 0) ? ushr * pricePerKg : 0;
    return {
      mode: d.mode,
      amount: amount,
      irrigation: d.irrigation,
      rate: rate,
      ratePercent: rate * 100,
      ushr: ushr,
      remaining: amount - ushr,
      pricePerKg: pricePerKg,
      ushrCash: ushrCash
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  function formatKg(n) {
    return (Math.round(n * 100) / 100).toLocaleString('en-PK') + ' kg';
  }

  var api = {
    RATE_RAIN_FED: RATE_RAIN_FED,
    RATE_IRRIGATED: RATE_IRRIGATED,
    RATE_MIXED: RATE_MIXED,
    ushrRate: ushrRate,
    calculateUshr: calculateUshr,
    formatPKR: formatPKR,
    formatKg: formatKg
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabUshr = api;

  /* ---- Browser wiring: live calculation as the user types ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }
  function checked(id) { var el = $(id); return el ? el.checked : false; }

  function compute() {
    var mode = checked('mode-value') ? 'value' : 'weight';
    var wBox = $('weight-box');
    var vBox = $('value-box');
    var pBox = $('price-box');
    if (wBox) wBox.style.display = mode === 'value' ? 'none' : '';
    if (vBox) vBox.style.display = mode === 'value' ? '' : 'none';
    if (pBox) pBox.style.display = mode === 'value' ? 'none' : '';
    var amount = mode === 'value' ? val('crop-value') : val('crop-weight');
    var r = calculateUshr({
      mode: mode,
      amount: amount,
      irrigation: val('irrigation'),
      pricePerKg: val('price-per-kg')
    });
    var fmt = mode === 'value' ? formatPKR : formatKg;
    var box = $('result');
    if (!box) return;
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-amount', r.amount ? fmt(r.amount) : '—');
    set('r-rate', r.ratePercent + '%');
    set('r-ushr', r.ushr ? fmt(r.ushr) : fmt(0));
    set('r-remaining', r.amount ? fmt(r.remaining) : '—');
    set('r-ushr-cash', r.ushrCash ? formatPKR(r.ushrCash) : '—');
    var status = $('r-status');
    if (status) {
      status.textContent = r.amount > 0
        ? (r.irrigation === 'irrigated'
          ? 'Irrigated crop — Ushr is 5% (one twentieth) of the harvest.'
          : r.irrigation === 'mixed'
          ? 'Mixed watering — Ushr is 7.5% (halfway between 10% and 5%).'
          : 'Rain-fed crop — Ushr is 10% (one tenth) of the harvest.')
        : 'Enter your harvest above to see your Ushr.';
    }
    var big = $('r-big');
    if (big) {
      big.textContent = r.ushr ? fmt(r.ushr) : fmt(0);
      big.classList.toggle('zero', !r.ushr);
    }
  }

  function init() {
    var form = $('ushr-form');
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
