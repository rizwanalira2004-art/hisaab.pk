/* Hisaab.pk — Filer vs Non-Filer Tax Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Rates verified against the FBR Withholding Income Tax Rate Card,
 * updated up to 30 June 2026 as per the Finance Act, 2026 (tax year 2027).
 * "Filer" = name on FBR's Active Taxpayers List (ATL).
 *
 *   Bank profit on deposit (Sec 151):        20% filer / 40% non-filer
 *   Dividend, standard (Sec 150):            15% / 30%
 *   Prize bond / crossword prize (Sec 156):  15% / 30%
 *   Property purchase, buyer (Sec 236K):     1.25% filer; non-filer banded by
 *     fair market value — 10.5% up to Rs 50m, 14.5% Rs 50m-100m, 18.5% above
 *     Rs 100m (rate applies to the whole value, not just the excess)
 *   Property sale, seller (Sec 236C):        2.75% / 11.5%
 *   Cash withdrawal over Rs 50,000/day (Sec 231AB): 0% / 0.8% on the amount above 50,000
 *   New vehicle registration (Sec 231B(1)):  % of value by engine size, non-filer pays 3x
 *     up to 850cc 0.5%/1.5% | 851-1000cc 1%/3% | 1001-1300cc 1.5%/4.5%
 *     1301-1600cc 2%/6% | 1601-1800cc 3%/9% | 1801-2000cc 5%/15%
 *     2001-2500cc 7%/21% | 2501-3000cc 9%/27% | above 3000cc 12%/36%
 * Vehicle transfer (Sec 231B(2)) is a fixed amount by engine size, reduced 10% per
 * year since first registration — NOT included here; see the note on the page.
 */
(function () {
  var TYPES = {
    'bank-profit': { label: 'Bank profit on deposit (Sec 151)', filer: 0.20, nonFiler: 0.40, basis: 'amount' },
    'dividend': { label: 'Dividend from a company (Sec 150)', filer: 0.15, nonFiler: 0.30, basis: 'amount' },
    'prize-bond': { label: 'Prize bond / crossword prize (Sec 156)', filer: 0.15, nonFiler: 0.30, basis: 'amount' },
    'property-buy': { label: 'Property purchase — buyer (Sec 236K)', filer: 0.0125, nonFiler: 0.105, basis: 'amount' }, // non-filer rate is banded by value; see calculateFilerTax
    'property-sell': { label: 'Property sale — seller (Sec 236C)', filer: 0.0275, nonFiler: 0.115, basis: 'amount' },
    'cash-withdrawal': { label: 'Cash withdrawal over Rs 50,000 in a day (Sec 231AB)', filer: 0, nonFiler: 0.008, basis: 'withdrawal' },
    'vehicle': { label: 'New vehicle registration (Sec 231B(1))', filer: null, nonFiler: null, basis: 'vehicle' }
  };

  var VEHICLE_BANDS = [
    { id: 'upto-850', label: 'Up to 850cc', filer: 0.005, nonFiler: 0.015 },
    { id: '851-1000', label: '851 – 1,000cc', filer: 0.01, nonFiler: 0.03 },
    { id: '1001-1300', label: '1,001 – 1,300cc', filer: 0.015, nonFiler: 0.045 },
    { id: '1301-1600', label: '1,301 – 1,600cc', filer: 0.02, nonFiler: 0.06 },
    { id: '1601-1800', label: '1,601 – 1,800cc', filer: 0.03, nonFiler: 0.09 },
    { id: '1801-2000', label: '1,801 – 2,000cc', filer: 0.05, nonFiler: 0.15 },
    { id: '2001-2500', label: '2,001 – 2,500cc', filer: 0.07, nonFiler: 0.21 },
    { id: '2501-3000', label: '2,501 – 3,000cc', filer: 0.09, nonFiler: 0.27 },
    { id: 'above-3000', label: 'Above 3,000cc', filer: 0.12, nonFiler: 0.36 }
  ];

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // d: { type, amount, isFiler, engineBand }
  // Returns { rate, tax, net, taxableAmount, label }.
  function calculateFilerTax(d) {
    var t = TYPES[d.type] || TYPES['bank-profit'];
    var amount = num(d.amount);
    var isFiler = !!d.isFiler;
    var rate, taxable = amount;
    if (t.basis === 'withdrawal') {
      // Only the amount above Rs 50,000 in a day is taxed, and only for non-filers.
      taxable = isFiler ? 0 : Math.max(0, amount - 50000);
      rate = isFiler ? 0 : t.nonFiler;
    } else if (t.basis === 'vehicle') {
      var band = null;
      for (var i = 0; i < VEHICLE_BANDS.length; i++) {
        if (VEHICLE_BANDS[i].id === d.engineBand) { band = VEHICLE_BANDS[i]; break; }
      }
      if (!band) band = VEHICLE_BANDS[2];
      rate = isFiler ? band.filer : band.nonFiler;
    } else {
      rate = isFiler ? t.filer : t.nonFiler;
      if (d.type === 'property-buy' && !isFiler) {
        // Sec 236K non-filer rate is banded on the whole fair market value:
        // 10.5% up to Rs 50m, 14.5% Rs 50m-100m, 18.5% above Rs 100m.
        rate = amount <= 50000000 ? 0.105 : amount <= 100000000 ? 0.145 : 0.185;
      }
    }
    var tax = taxable * rate;
    return {
      label: t.label,
      rate: rate,
      taxableAmount: taxable,
      amount: amount,
      tax: tax,
      net: amount - tax,
      isFiler: isFiler
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    TYPES: TYPES,
    VEHICLE_BANDS: VEHICLE_BANDS,
    calculateFilerTax: calculateFilerTax,
    formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabFiler = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }
  function checked(id) { var el = $(id); return el ? el.checked : false; }

  function compute() {
    var type = val('txn-type');
    var isFiler = checked('status-filer');
    var r = calculateFilerTax({
      type: type,
      amount: val('txn-amount'),
      isFiler: isFiler,
      engineBand: val('engine-band')
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-rate', (r.rate * 100).toFixed(r.rate < 0.01 && r.rate > 0 ? 2 : 2) + '%');
    set('r-tax', formatPKR(r.tax));
    set('r-net', formatPKR(r.net));
    set('r-taxable', formatPKR(r.taxableAmount));
    var other = calculateFilerTax({
      type: type, amount: val('txn-amount'), isFiler: !isFiler, engineBand: val('engine-band')
    });
    set('r-other-tax', formatPKR(other.tax));
    set('r-other-label', isFiler ? 'As a non-filer you would pay' : 'As a filer you would pay');
    set('r-saving', formatPKR(Math.abs(other.tax - r.tax)));
    var big = $('r-big');
    if (big) big.textContent = formatPKR(r.tax);
    var status = $('r-status');
    if (status) {
      if (r.amount <= 0) {
        status.textContent = 'Choose a transaction type and enter the amount above.';
      } else if (type === 'cash-withdrawal' && isFiler) {
        status.textContent = 'Filers pay no tax on cash withdrawals (Sec 231AB).';
      } else if (type === 'cash-withdrawal' && r.taxableAmount === 0) {
        status.textContent = 'No tax — the 0.8% applies only to the amount above Rs 50,000 withdrawn in one day.';
      } else {
        status.textContent = (isFiler ? 'Filer (on the Active Taxpayers List)' : 'Non-filer (not on the Active Taxpayers List)') + ' — ' + r.label + '.';
      }
    }
    var bandBox = $('engine-band-box');
    if (bandBox) bandBox.style.display = type === 'vehicle' ? '' : 'none';
    var hint = $('amount-hint');
    if (hint) {
      hint.textContent = type === 'vehicle' ? 'Invoice / purchase value of the new vehicle (PKR)'
        : type === 'cash-withdrawal' ? 'Total cash withdrawn in one day (PKR)'
        : type === 'property-buy' ? 'Fair market value of the property (PKR) — non-filer rate is banded: 10.5% up to Rs 50m, 14.5% to Rs 100m, 18.5% above'
        : type === 'property-sell' ? 'Sale value of the property (PKR)'
        : 'Amount (PKR)';
    }
  }

  function init() {
    var form = $('filer-form');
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
