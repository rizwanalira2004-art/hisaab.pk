/* Hisaab.pk — Nisab Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Gold nisab = 87.48 g (7.5 tola). Silver nisab = 612.36 g (52.5 tola).
 * Bank-deduction nisab for Zakat year 2026 (announced by the
 * Council of Islamic Ideology / SBP) = Rs 503,529.
 */
(function () {
  var GOLD_NISAB_G = 87.48;
  var SILVER_NISAB_G = 612.36;
  var BANK_NISAB_2026 = 503529;
  var DEFAULT_GOLD_PRICE = 35100;
  var DEFAULT_SILVER_PRICE = 454;

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function goldNisab(goldPricePerGram) {
    return GOLD_NISAB_G * num(goldPricePerGram);
  }

  function silverNisab(silverPricePerGram) {
    return SILVER_NISAB_G * num(silverPricePerGram);
  }

  // d: {goldPricePerGram, silverPricePerGram}
  function calculateNisab(d) {
    return {
      goldNisabGrams: GOLD_NISAB_G,
      silverNisabGrams: SILVER_NISAB_G,
      goldNisabValue: goldNisab(d.goldPricePerGram),
      silverNisabValue: silverNisab(d.silverPricePerGram),
      bankNisab2026: BANK_NISAB_2026
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    GOLD_NISAB_G: GOLD_NISAB_G,
    SILVER_NISAB_G: SILVER_NISAB_G,
    BANK_NISAB_2026: BANK_NISAB_2026,
    DEFAULT_GOLD_PRICE: DEFAULT_GOLD_PRICE,
    DEFAULT_SILVER_PRICE: DEFAULT_SILVER_PRICE,
    goldNisab: goldNisab,
    silverNisab: silverNisab,
    calculateNisab: calculateNisab,
    formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabNisab = api;

  /* ---- Browser wiring: live calculation as the user types ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var r = calculateNisab({
      goldPricePerGram: val('gold-price'),
      silverPricePerGram: val('silver-price')
    });
    var box = $('result');
    if (!box) return;
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-gold-nisab', formatPKR(r.goldNisabValue));
    set('r-silver-nisab', formatPKR(r.silverNisabValue));
    set('r-bank-nisab', formatPKR(r.bankNisab2026));
    var big = $('r-big');
    if (big) big.textContent = formatPKR(r.silverNisabValue);
  }

  function init() {
    var form = $('nisab-form');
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
