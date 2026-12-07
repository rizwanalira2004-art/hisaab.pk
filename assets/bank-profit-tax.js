/* Hisaab.pk — Bank Profit Tax Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Rates verified against the FBR Withholding Income Tax Rate Card,
 * updated up to 30 June 2026 as per the Finance Act, 2026 (tax year 2027),
 * Section 151 — profit on debt:
 *   Bank / financial institution account or deposit: 20% filer / 40% non-filer
 *   National Savings / Post Office / other profit on debt: 15% filer / 30% non-filer
 * "Filer" = name on FBR's Active Taxpayers List (ATL).
 * Note: the old 15%/30% figure often quoted for bank profit applied to
 * "other profit on debt", not to bank deposits — this calculator uses the
 * verified 20%/40% for bank deposits.
 */
(function () {
  var KINDS = {
    'bank': { label: 'Bank account / term deposit', filer: 0.20, nonFiler: 0.40 },
    'other': { label: 'National Savings / Post Office / other profit on debt', filer: 0.15, nonFiler: 0.30 }
  };

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // d: { deposit, annualRatePct, kind, isFiler }
  function calculateBankProfit(d) {
    var deposit = num(d.deposit);
    var ratePct = num(d.annualRatePct);
    var k = KINDS[d.kind] || KINDS['bank'];
    var isFiler = !!d.isFiler;
    var whtRate = isFiler ? k.filer : k.nonFiler;
    var grossProfit = deposit * ratePct / 100;
    var tax = grossProfit * whtRate;
    return {
      deposit: deposit,
      annualRatePct: ratePct,
      kindLabel: k.label,
      whtRate: whtRate,
      isFiler: isFiler,
      grossProfit: grossProfit,
      tax: tax,
      netProfit: grossProfit - tax,
      grossMonthly: grossProfit / 12,
      netMonthly: (grossProfit - tax) / 12,
      effectiveReturn: deposit > 0 ? (grossProfit - tax) / deposit : 0
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    KINDS: KINDS,
    calculateBankProfit: calculateBankProfit,
    formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabBankProfit = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }
  function checked(id) { var el = $(id); return el ? el.checked : false; }

  function compute() {
    var r = calculateBankProfit({
      deposit: val('deposit'),
      annualRatePct: val('profit-rate'),
      kind: val('profit-kind'),
      isFiler: checked('status-filer')
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-gross', formatPKR(r.grossProfit));
    set('r-tax', formatPKR(r.tax));
    set('r-net', formatPKR(r.netProfit));
    set('r-rate', (r.whtRate * 100).toFixed(0) + '%');
    set('r-net-monthly', formatPKR(r.netMonthly));
    set('r-effective', (r.effectiveReturn * 100).toFixed(2) + '%');
    var big = $('r-big');
    if (big) big.textContent = formatPKR(r.netProfit);
    var status = $('r-status');
    if (status) {
      if (r.deposit <= 0 || r.annualRatePct <= 0) {
        status.textContent = 'Enter your deposit and the annual profit rate above.';
      } else {
        status.textContent = (r.isFiler ? 'Filer' : 'Non-filer') + ' — withholding tax ' + (r.whtRate * 100).toFixed(0) + '% under Section 151, deducted by the bank when profit is credited.';
      }
    }
  }

  function init() {
    var form = $('bank-profit-form');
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
