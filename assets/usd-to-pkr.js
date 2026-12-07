/* Hisaab.pk — USD to PKR Converter logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Default rate 276.41 PKR per USD (7 Dec 2026).
 */
(function () {
  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // direction: 'usd-pkr' (USD -> PKR) or 'pkr-usd' (PKR -> USD)
  function convert(amount, rate, direction) {
    var a = num(amount);
    var r = num(rate);
    if (!a || !r) return 0;
    return direction === 'pkr-usd' ? a / r : a * r;
  }

  function formatPKR(n) {
    return 'Rs ' + n.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function formatUSD(n) {
    return '$' + n.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  var api = { convert: convert, formatPKR: formatPKR, formatUSD: formatUSD };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabUsdToPkr = api;

  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var direction = val('direction') || 'usd-pkr';
    var result = convert(val('amount'), val('rate'), direction);
    var big = $('r-big');
    if (big) {
      big.textContent = num(val('amount')) > 0
        ? (direction === 'pkr-usd' ? formatUSD(result) : formatPKR(result))
        : (direction === 'pkr-usd' ? '$0.00' : 'Rs 0.00');
    }
    var rev = $('r-reverse');
    if (rev) {
      var a = num(val('amount')), r = num(val('rate'));
      rev.textContent = a > 0 && r > 0
        ? (direction === 'pkr-usd'
          ? formatPKR(a) + ' = ' + formatUSD(a / r)
          : formatUSD(a) + ' = ' + formatPKR(a * r))
        : '';
    }
    var lbl = $('amount-label');
    if (lbl) lbl.textContent = direction === 'pkr-usd' ? 'Amount in PKR' : 'Amount in USD';
  }

  function init() {
    var form = $('usd-form');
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
