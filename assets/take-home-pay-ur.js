/* Hisaab.pk — Take Home Pay Calculator logic (FBR slabs, tax year 2027 / 2026-27).
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Same salary slabs as salary-tax.js. Annual taxable income =
 * monthly gross x 12 + annual bonus (if any). Monthly tax = annual tax / 12.
 */
(function () {
  var SLABS = [
    { upTo: 600000, rate: 0 },
    { upTo: 1200000, rate: 0.01 },
    { upTo: 2200000, rate: 0.11 },
    { upTo: 3200000, rate: 0.20 },
    { upTo: 4100000, rate: 0.25 },
    { upTo: 5600000, rate: 0.29 },
    { upTo: 7000000, rate: 0.32 },
    { upTo: Infinity, rate: 0.35 }
  ];

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function calculateAnnualTax(annual) {
    annual = num(annual);
    var tax = 0;
    var lower = 0;
    for (var i = 0; i < SLABS.length; i++) {
      var s = SLABS[i];
      var inSlab = Math.max(0, Math.min(annual, s.upTo) - lower);
      tax += inSlab * s.rate;
      lower = s.upTo;
      if (annual <= s.upTo) break;
    }
    return tax;
  }

  // d: { monthlyGross, annualBonus }
  function calculateTakeHome(d) {
    var monthly = num(d.monthlyGross);
    var bonus = num(d.annualBonus);
    var annualGross = monthly * 12 + bonus;
    var annualTax = calculateAnnualTax(annualGross);
    var monthlyTax = annualTax / 12;
    return {
      monthlyGross: monthly,
      annualBonus: bonus,
      annualGross: annualGross,
      annualTax: annualTax,
      monthlyTax: monthlyTax,
      takeHomeMonthly: monthly - monthlyTax,
      takeHomeAnnual: annualGross - annualTax,
      effectiveRate: annualGross > 0 ? annualTax / annualGross : 0
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    SLABS: SLABS,
    calculateAnnualTax: calculateAnnualTax,
    calculateTakeHome: calculateTakeHome,
    formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabTakeHome = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var r = calculateTakeHome({ monthlyGross: val('monthly-salary'), annualBonus: val('annual-bonus') });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-monthly-tax', formatPKR(r.monthlyTax));
    set('r-annual-tax', formatPKR(r.annualTax));
    set('r-take-home', formatPKR(r.takeHomeMonthly));
    set('r-take-home-annual', formatPKR(r.takeHomeAnnual));
    set('r-annual-gross', formatPKR(r.annualGross));
    set('r-effective', (r.effectiveRate * 100).toFixed(2) + '%');
    var big = $('r-big');
    if (big) big.textContent = formatPKR(r.takeHomeMonthly);
    var status = $('r-status');
    if (status) {
      if (r.monthlyGross <= 0) {
        status.textContent = 'اپنی ٹیک ہوم پے دیکھنے کے لیے اوپر اپنی ماہانہ مجموعی تنخواہ درج کریں۔';
      } else if (r.annualTax === 0) {
        status.textContent = 'کوئی ٹیکس نہیں — آپ کی تنخواہ ماہانہ Rs 50,000 کی ٹیکس سے مستثنیٰ حد کے اندر ہے۔';
      } else {
        status.textContent = 'FBR تنخواہ سلیب 2026-27 (ٹیکس سال 2027) کے تحت انکم ٹیکس کے بعد۔';
      }
    }
  }

  function init() {
    var form = $('takehome-form');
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
