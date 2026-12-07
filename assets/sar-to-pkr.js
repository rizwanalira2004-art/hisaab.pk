/* Hisaab.pk — SAR to PKR Converter logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Default rate 73.71 PKR per SAR (7 Dec 2026). The Saudi riyal is
 * pegged to the US dollar at 3.75 SAR per USD.
 */
(function () {
  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // direction: 'sar-pkr' (SAR -> PKR) or 'pkr-sar' (PKR -> SAR)
  function convert(amount, rate, direction) {
    var a = num(amount);
    var r = num(rate);
    if (!a || !r) return 0;
    return direction === 'pkr-sar' ? a / r : a * r;
  }

  function formatPKR(n) {
    return 'Rs ' + n.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function formatSAR(n) {
    return 'SAR ' + n.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  var api = { convert: convert, formatPKR: formatPKR, formatSAR: formatSAR };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabSarToPkr = api;

  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var direction = val('direction') || 'sar-pkr';
    var result = convert(val('amount'), val('rate'), direction);
    var big = $('r-big');
    if (big) {
      big.textContent = num(val('amount')) > 0
        ? (direction === 'pkr-sar' ? formatSAR(result) : formatPKR(result))
        : (direction === 'pkr-sar' ? 'SAR 0.00' : 'Rs 0.00');
    }
    var rev = $('r-reverse');
    if (rev) {
      var a = num(val('amount')), r = num(val('rate'));
      rev.textContent = a > 0 && r > 0
        ? (direction === 'pkr-sar'
          ? formatPKR(a) + ' = ' + formatSAR(a / r)
          : formatSAR(a) + ' = ' + formatPKR(a * r))
        : '';
    }
    var lbl = $('amount-label');
    if (lbl) lbl.textContent = direction === 'pkr-sar' ? 'Amount in PKR' : 'Amount in SAR';
  }

  function init() {
    var form = $('sar-form');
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
