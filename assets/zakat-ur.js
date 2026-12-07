/* Hisaab.pk — Zakat Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Rules: Zakat = 2.5% x (zakatable assets - short-term debts),
 * only if net wealth >= nisab and held for one lunar year (hawl).
 * 1 tola = 11.6638 g. Gold nisab = 87.48 g. Silver nisab = 612.36 g.
 */
(function () {
  var TOLA_GRAMS = 11.6638;
  var GOLD_NISAB_G = 87.48;
  var SILVER_NISAB_G = 612.36;
  var ZAKAT_RATE = 0.025;

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // Weight (tola or grams) x price per gram -> PKR value
  function metalValue(weight, unit, pricePerGram) {
    var w = num(weight);
    if (!w) return 0;
    var grams = unit === 'tola' ? w * TOLA_GRAMS : w;
    return grams * num(pricePerGram);
  }

  // Nisab in PKR from the chosen basis and today's metal prices
  function nisabValue(basis, goldPricePerGram, silverPricePerGram) {
    if (basis === 'gold') return GOLD_NISAB_G * num(goldPricePerGram);
    return SILVER_NISAB_G * num(silverPricePerGram);
  }

  // d: {cash, goldMode, goldWeight, goldUnit, goldPrice, goldValue,
  //     silverMode, silverWeight, silverUnit, silverPrice, silverValue,
  //     investments, business, owed, debts, nisabBasis, nisabOverride,
  //     bankDeducted}
  function calculateZakat(d) {
    var gold = d.goldMode === 'value' ? num(d.goldValue)
      : metalValue(d.goldWeight, d.goldUnit, d.goldPrice);
    var silver = d.silverMode === 'value' ? num(d.silverValue)
      : metalValue(d.silverWeight, d.silverUnit, d.silverPrice);
    var assets = num(d.cash) + gold + silver + num(d.investments) + num(d.business) + num(d.owed);
    var debts = num(d.debts);
    var net = assets - debts;
    var nisab = (d.nisabOverride && num(d.nisabOverride) > 0)
      ? num(d.nisabOverride)
      : nisabValue(d.nisabBasis, d.goldPrice, d.silverPrice);
    var due = net > 0 && nisab > 0 && net >= nisab;
    var zakat = due ? net * ZAKAT_RATE : 0;
    // Zakat the bank already deducted this year (1st Ramadan) counts
    // toward what you owe — what is left to pay is the difference.
    var bankDeducted = num(d.bankDeducted);
    var leftToPay = due ? Math.max(zakat - bankDeducted, 0) : 0;
    return {
      gold: gold, silver: silver, assets: assets, debts: debts,
      net: net, nisab: nisab, due: due, zakat: zakat,
      bankDeducted: bankDeducted, leftToPay: leftToPay
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    TOLA_GRAMS: TOLA_GRAMS,
    GOLD_NISAB_G: GOLD_NISAB_G,
    SILVER_NISAB_G: SILVER_NISAB_G,
    ZAKAT_RATE: ZAKAT_RATE,
    metalValue: metalValue,
    nisabValue: nisabValue,
    calculateZakat: calculateZakat,
    formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabZakat = api;

  /* ---- Browser wiring: live calculation as the user types ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }
  function checked(id) { var el = $(id); return el ? el.checked : false; }

  function toggleMetal(prefix) {
    var mode = val(prefix + '-mode');
    var w = $(prefix + '-weight-box');
    var v = $(prefix + '-value-box');
    if (w) w.style.display = mode === 'value' ? 'none' : '';
    if (v) v.style.display = mode === 'value' ? '' : 'none';
  }

  function compute() {
    var r = calculateZakat({
      cash: val('cash'),
      goldMode: val('gold-mode'), goldWeight: val('gold-weight'),
      goldUnit: val('gold-unit'), goldPrice: val('gold-price'), goldValue: val('gold-value'),
      silverMode: val('silver-mode'), silverWeight: val('silver-weight'),
      silverUnit: val('silver-unit'), silverPrice: val('silver-price'), silverValue: val('silver-value'),
      investments: val('investments'), business: val('business'),
      owed: val('owed'), debts: val('debts'),
      nisabBasis: checked('nisab-gold') ? 'gold' : 'silver',
      nisabOverride: val('nisab-override'),
      bankDeducted: val('bank-deducted')
    });

    var gv = $('gold-value-out'); if (gv) gv.textContent = 'سونے کی قیمت: ' + formatPKR(r.gold);
    var sv = $('silver-value-out'); if (sv) sv.textContent = 'چاندی کی قیمت: ' + formatPKR(r.silver);

    var box = $('result');
    if (!box) return;
    box.classList.toggle('not-due', !r.due);
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-assets', formatPKR(r.assets));
    set('r-debts', formatPKR(r.debts));
    set('r-net', formatPKR(r.net));
    set('r-nisab', formatPKR(r.nisab));
    set('r-zakat', r.due ? formatPKR(r.zakat) : 'Rs 0');
    set('r-bank', formatPKR(r.bankDeducted));
    set('r-left', r.due ? formatPKR(r.leftToPay) : 'Rs 0');
    var status = $('r-status');
    if (status) {
      if (r.net <= 0) {
        status.textContent = 'اپنی زکوٰۃ دیکھنے کے لیے اوپر اپنے اثاثے درج کریں۔';
      } else if (r.due) {
        status.textContent = 'آپ کی دولت پر زکوٰۃ واجب ہے۔';
      } else {
        status.textContent = 'کوئی زکوٰۃ واجب نہیں — آپ کی خالص دولت نصاب سے کم ہے۔';
      }
    }
    var big = $('r-big');
    if (big) {
      big.textContent = r.due ? formatPKR(r.zakat) : 'Rs 0';
      big.classList.toggle('zero', !r.due);
    }
  }

  function init() {
    var form = $('zakat-form');
    if (!form) return;
    form.addEventListener('input', function () { toggleMetal('gold'); toggleMetal('silver'); compute(); });
    form.addEventListener('change', function () { toggleMetal('gold'); toggleMetal('silver'); compute(); });
    var reset = $('reset-btn');
    if (reset) reset.addEventListener('click', function () {
      setTimeout(function () { toggleMetal('gold'); toggleMetal('silver'); compute(); }, 0);
    });
    var ovr = $('nisab-override-box');
    var ovrToggle = $('nisab-override-toggle');
    if (ovr && ovrToggle) {
      ovrToggle.addEventListener('change', function () {
        ovr.style.display = ovrToggle.checked ? '' : 'none';
        compute();
      });
    }
    toggleMetal('gold');
    toggleMetal('silver');
    compute();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
