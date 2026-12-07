/* Hisaab.pk — Zakat on Gold Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Rules: pure gold weight x price per gram = gold value; Zakat is 2.5%
 * of the value when it reaches the gold nisab of 87.48 g (7.5 tola)
 * and a lunar year has passed. Karat purity: 24K = 100%, 22K = 22/24,
 * 21K = 21/24, 18K = 18/24. 1 tola = 11.6638 g.
 */
(function () {
  var TOLA_GRAMS = 11.6638;
  var GOLD_NISAB_G = 87.48;
  var ZAKAT_RATE = 0.025;
  var KARAT_PURITY = { 24: 1, 22: 22 / 24, 21: 21 / 24, 18: 18 / 24 };
  var DEFAULT_PRICE_PER_GRAM = 35100;

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // Total gold weight in grams from tola or grams input
  function weightInGrams(weight, unit) {
    var w = num(weight);
    if (!w) return 0;
    return unit === 'tola' ? w * TOLA_GRAMS : w;
  }

  // Pure (24K-equivalent) gold in grams, after adjusting for karat
  function pureGoldGrams(weight, unit, karat) {
    var grams = weightInGrams(weight, unit);
    var purity = KARAT_PURITY[karat] || 1;
    return grams * purity;
  }

  // PKR value of the gold at the given price per gram (24K price)
  function goldValue(weight, unit, karat, pricePerGram) {
    return pureGoldGrams(weight, unit, karat) * num(pricePerGram);
  }

  // d: {weight, unit, karat, pricePerGram}
  function calculateGoldZakat(d) {
    var grams = weightInGrams(d.weight, d.unit);
    var pure = pureGoldGrams(d.weight, d.unit, d.karat);
    var price = num(d.pricePerGram);
    var value = pure * price;
    var nisabValue = GOLD_NISAB_G * price;
    var due = pure >= GOLD_NISAB_G && value > 0;
    var zakat = due ? value * ZAKAT_RATE : 0;
    return {
      grams: grams,
      pureGrams: pure,
      value: value,
      nisabGrams: GOLD_NISAB_G,
      nisabValue: nisabValue,
      due: due,
      zakat: zakat
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    TOLA_GRAMS: TOLA_GRAMS,
    GOLD_NISAB_G: GOLD_NISAB_G,
    ZAKAT_RATE: ZAKAT_RATE,
    KARAT_PURITY: KARAT_PURITY,
    DEFAULT_PRICE_PER_GRAM: DEFAULT_PRICE_PER_GRAM,
    weightInGrams: weightInGrams,
    pureGoldGrams: pureGoldGrams,
    goldValue: goldValue,
    calculateGoldZakat: calculateGoldZakat,
    formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabGoldZakat = api;

  /* ---- Browser wiring: live calculation as the user types ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var r = calculateGoldZakat({
      weight: val('gold-weight'),
      unit: val('gold-unit'),
      karat: parseInt(val('gold-karat'), 10),
      pricePerGram: val('gold-price')
    });

    var box = $('result');
    if (!box) return;
    box.classList.toggle('not-due', !r.due);
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-grams', r.grams ? r.grams.toFixed(2) + ' g' : '—');
    set('r-pure', r.pureGrams ? r.pureGrams.toFixed(2) + ' g خالص سونا' : '—');
    set('r-value', formatPKR(r.value));
    set('r-nisab', formatPKR(r.nisabValue) + ' (87.48 g)');
    set('r-zakat', r.due ? formatPKR(r.zakat) : 'Rs 0');
    var status = $('r-status');
    if (status) {
      if (r.grams <= 0) {
        status.textContent = 'اپنی زکوٰۃ دیکھنے کے لیے اوپر اپنے سونے کا وزن درج کریں۔';
      } else if (r.due) {
        status.textContent = 'آپ کے سونے پر زکوٰۃ واجب ہے — یہ 87.48 g کے نصاب کے برابر یا اس سے اوپر ہے۔';
      } else {
        status.textContent = 'کوئی زکوٰۃ واجب نہیں — آپ کا سونا 87.48 g (7.5 تولہ) کے نصاب سے کم ہے۔';
      }
    }
    var big = $('r-big');
    if (big) {
      big.textContent = r.due ? formatPKR(r.zakat) : 'Rs 0';
      big.classList.toggle('zero', !r.due);
    }
  }

  function init() {
    var form = $('gold-zakat-form');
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
