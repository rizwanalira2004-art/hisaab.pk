/* Hisaab.pk — Salary Tax Calculator logic (FBR slabs, tax year 2027 / 2026-27).
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Slabs (Finance Act 2026, annual taxable salary):
 *   up to 600,000: 0%
 *   600,001-1,200,000: 1% of amount above 600,000
 *   1,200,001-2,200,000: 6,000 + 11% above 1,200,000
 *   2,200,001-3,200,000: 116,000 + 20% above 2,200,000
 *   3,200,001-4,100,000: 316,000 + 25% above 3,200,000
 *   4,100,001-5,600,000: 541,000 + 29% above 4,100,000
 *   5,600,001-7,000,000: 976,000 + 32% above 5,600,000
 *   above 7,000,000: 1,424,000 + 35% above 7,000,000
 * Monthly tax = annual tax / 12. First Rs 50,000/month is tax-free.
 */
(function () {
  var SLABS = [
    { upTo: 600000, rate: 0, base: 0, label: 'Rs 600,000 تک' },
    { upTo: 1200000, rate: 0.01, base: 0, label: 'Rs 600,001 – 1,200,000' },
    { upTo: 2200000, rate: 0.11, base: 6000, label: 'Rs 1,200,001 – 2,200,000' },
    { upTo: 3200000, rate: 0.20, base: 116000, label: 'Rs 2,200,001 – 3,200,000' },
    { upTo: 4100000, rate: 0.25, base: 316000, label: 'Rs 3,200,001 – 4,100,000' },
    { upTo: 5600000, rate: 0.29, base: 541000, label: 'Rs 4,100,001 – 5,600,000' },
    { upTo: 7000000, rate: 0.32, base: 976000, label: 'Rs 5,600,001 – 7,000,000' },
    { upTo: Infinity, rate: 0.35, base: 1424000, label: 'Rs 7,000,000 سے اوپر' }
  ];

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // Annual taxable salary -> annual income tax, with a slab-by-slab breakdown.
  function calculateAnnualTax(annual) {
    annual = num(annual);
    var tax = 0;
    var breakdown = [];
    var lower = 0;
    for (var i = 0; i < SLABS.length; i++) {
      var s = SLABS[i];
      var inSlab = Math.max(0, Math.min(annual, s.upTo) - lower);
      var slabTax = inSlab * s.rate;
      if (inSlab > 0) {
        breakdown.push({
          label: s.label,
          rate: s.rate,
          inSlab: inSlab,
          tax: slabTax
        });
      }
      tax += slabTax;
      lower = s.upTo;
      if (annual <= s.upTo) break;
    }
    return { annual: annual, tax: tax, breakdown: breakdown };
  }

  // d: { monthlyGross }
  function calculateSalaryTax(d) {
    var monthly = num(d.monthlyGross);
    var annual = monthly * 12;
    var r = calculateAnnualTax(annual);
    var monthlyTax = r.tax / 12;
    return {
      monthlyGross: monthly,
      annualGross: annual,
      annualTax: r.tax,
      monthlyTax: monthlyTax,
      takeHomeMonthly: monthly - monthlyTax,
      takeHomeAnnual: annual - r.tax,
      effectiveRate: annual > 0 ? r.tax / annual : 0,
      breakdown: r.breakdown
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    SLABS: SLABS,
    calculateAnnualTax: calculateAnnualTax,
    calculateSalaryTax: calculateSalaryTax,
    formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabSalaryTax = api;

  /* ---- Browser wiring: live calculation as the user types ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var r = calculateSalaryTax({ monthlyGross: val('monthly-salary') });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-annual-tax', formatPKR(r.annualTax));
    set('r-monthly-tax', formatPKR(r.monthlyTax));
    set('r-take-home', formatPKR(r.takeHomeMonthly));
    set('r-effective', (r.effectiveRate * 100).toFixed(2) + '%');
    set('r-annual-gross', formatPKR(r.annualGross));
    set('r-take-home-annual', formatPKR(r.takeHomeAnnual));
    var big = $('r-big');
    if (big) big.textContent = formatPKR(r.monthlyTax);
    var status = $('r-status');
    if (status) {
      if (r.monthlyGross <= 0) {
        status.textContent = 'اپنا ٹیکس دیکھنے کے لیے اوپر اپنی ماہانہ مجموعی تنخواہ درج کریں۔';
      } else if (r.annualTax === 0) {
        status.textContent = 'کوئی ٹیکس نہیں — آپ کی تنخواہ ماہانہ Rs 50,000 (سالانہ Rs 600,000) کی ٹیکس سے مستثنیٰ حد کے اندر ہے۔';
      } else {
        status.textContent = 'FBR تنخواہ سلیب 2026-27 (ٹیکس سال 2027) کے تحت ٹیکس۔';
      }
    }
    var tbody = $('r-breakdown');
    if (tbody) {
      var html = '';
      r.breakdown.forEach(function (b) {
        html += '<tr><td>' + b.label + '</td><td>' + (b.rate * 100).toFixed(b.rate < 0.01 ? 0 : 0) + '%</td><td>' + formatPKR(b.inSlab) + '</td><td>' + formatPKR(b.tax) + '</td></tr>';
      });
      if (!html) html = '<tr><td colspan="4">کوئی ٹیکس نہیں — آمدنی ٹیکس سے مستثنیٰ سلیب کے اندر ہے۔</td></tr>';
      tbody.innerHTML = html;
    }
  }

  function init() {
    var form = $('salary-form');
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
