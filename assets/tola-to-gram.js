/* Hisaab.pk — Tola to Gram Converter logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * 1 tola = 11.6638 g = 12 masha = 96 ratti; 1 troy ounce = 31.1035 g.
 */
(function () {
  var GRAMS = {
    tola: 11.6638,
    gram: 1,
    masha: 11.6638 / 12,
    ratti: 11.6638 / 96,
    kg: 1000,
    troy: 31.1035
  };
  var LABELS = {
    tola: 'tola', gram: 'grams', masha: 'masha', ratti: 'ratti',
    kg: 'kg', troy: 'troy ounces'
  };

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // Any unit to any unit, via grams.
  function convert(amount, fromUnit, toUnit) {
    var a = num(amount);
    if (!a || !GRAMS[fromUnit] || !GRAMS[toUnit]) return 0;
    return a * GRAMS[fromUnit] / GRAMS[toUnit];
  }

  // Value of `amount` in `fromUnit`, expressed in every supported unit.
  function convertAll(amount, fromUnit) {
    var a = num(amount);
    var out = {};
    Object.keys(GRAMS).forEach(function (u) { out[u] = convert(a, fromUnit, u); });
    return out;
  }

  function formatNum(n, decimals) {
    if (!isFinite(n)) return '0';
    return n.toLocaleString('en-PK', {
      minimumFractionDigits: 0, maximumFractionDigits: decimals == null ? 4 : decimals
    });
  }

  var api = { GRAMS: GRAMS, LABELS: LABELS, convert: convert, convertAll: convertAll, formatNum: formatNum };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabTolaToGram = api;

  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var amount = val('amount');
    var from = val('from-unit') || 'tola';
    var to = val('to-unit') || 'gram';
    var result = convert(amount, from, to);
    var big = $('r-big');
    if (big) {
      big.textContent = num(amount) > 0
        ? formatNum(num(amount), 4) + ' ' + LABELS[from] + ' = ' + formatNum(result, 4) + ' ' + LABELS[to]
        : 'Enter an amount above.';
    }
    var all = convertAll(amount, from);
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-tola', formatNum(all.tola, 4));
    set('r-gram', formatNum(all.gram, 4));
    set('r-masha', formatNum(all.masha, 4));
    set('r-ratti', formatNum(all.ratti, 4));
    set('r-kg', formatNum(all.kg, 4));
    set('r-troy', formatNum(all.troy, 4));
    var note = $('r-note');
    if (note) note.textContent = '1 tola = 11.6638 grams = 12 masha = 96 ratti. 1 troy ounce = 31.1035 grams.';
  }

  function init() {
    var form = $('tola-form');
    if (!form) return;
    form.addEventListener('input', compute);
    form.addEventListener('change', compute);
    var swap = $('swap-btn');
    if (swap) swap.addEventListener('click', function () {
      var f = $('from-unit'), t = $('to-unit');
      if (f && t) { var tmp = f.value; f.value = t.value; t.value = tmp; compute(); }
    });
    var reset = $('reset-btn');
    if (reset) reset.addEventListener('click', function () { setTimeout(compute, 0); });
    compute();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
