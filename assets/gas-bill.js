/* Hisaab.pk — Gas Bill Calculator logic (SNGPL / SSGC).
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Rates verified 7 December 2026: OGRA domestic sale price notification
 * dated 29 June 2025, in force from 1 July 2025 and kept unchanged for
 * FY2026-27. Same schedule for SNGPL and SSGC.
 *
 * Protected consumer = average use in the four winter months (Nov–Feb) of
 * 0.9 hm3 or less per month. Everyone else is non-protected.
 *
 * Slabs (Rs per MMBTU, "up to" limits in hm3 per month):
 *   Protected:     0.25 -> 200, 0.50 -> 250, 0.60 -> 300, 0.90 -> 350
 *   Non-protected: 0.25 -> 500, 0.60 -> 850, 1.00 -> 1250, 1.50 -> 1450,
 *                   2.00 -> 1900, 3.00 -> 3300, 4.00 -> 3800, above 4 -> 4200
 * Fixed charge: protected Rs 600; non-protected Rs 1,500 (up to 1.5 hm3)
 * or Rs 3,000 (above 1.5 hm3). Meter rent Rs 40. GST 18%.
 *
 * OGRA gives the benefit of ONE preceding slab only: gas up to the previous
 * slab's limit is charged at that slab's rate, the rest at your slab's rate.
 * Above 4 hm3 (non-protected) all gas is charged at Rs 4,200.
 * A protected consumer using more than 0.9 hm3 in a month pays non-protected
 * rates on the excess — the calculator charges the excess at Rs 500/MMBTU
 * (first non-protected slab) and flags it clearly.
 *
 * Conversion: 1 hm3 = 100 m3. MMBTU = hm3 x GCV / 281.7385.
 * Starting GCV: SNGPL 942, SSGC 990 (your bill's own GCV varies slightly).
 */
(function () {
  var GCV = { sngpl: 942, ssgc: 990 };
  var METER_RENT = 40;
  var GST_RATE = 0.18;
  var PROTECTED_SLABS = [
    { limit: 0.25, rate: 200 },
    { limit: 0.50, rate: 250 },
    { limit: 0.60, rate: 300 },
    { limit: 0.90, rate: 350 }
  ];
  var NON_PROTECTED_SLABS = [
    { limit: 0.25, rate: 500 },
    { limit: 0.60, rate: 850 },
    { limit: 1.00, rate: 1250 },
    { limit: 1.50, rate: 1450 },
    { limit: 2.00, rate: 1900 },
    { limit: 3.00, rate: 3300 },
    { limit: 4.00, rate: 3800 },
    { limit: Infinity, rate: 4200 }
  ];

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function mmbtu(hm3, gcv) {
    return hm3 * gcv / 281.7385;
  }

  // Gas charges for a given volume, applying the one-preceding-slab rule.
  function gasCharges(hm3, category, gcv) {
    if (hm3 <= 0) return { charges: 0, slabRate: 0, excessNote: false };
    if (category === 'protected' && hm3 > 0.9) {
      // Protected part up to 0.9 hm3, excess at the first non-protected rate.
      var base = gasCharges(0.9, 'protected', gcv);
      var excessMmbtu = mmbtu(hm3 - 0.9, gcv);
      return { charges: base.charges + excessMmbtu * 500, slabRate: 500, excessNote: true };
    }
    var slabs = category === 'protected' ? PROTECTED_SLABS : NON_PROTECTED_SLABS;
    var i = 0;
    while (i < slabs.length && hm3 > slabs[i].limit) i++;
    var slab = slabs[i];
    if (slab.limit === Infinity) {
      // Above 4 hm3: all gas at Rs 4,200.
      return { charges: mmbtu(hm3, gcv) * slab.rate, slabRate: slab.rate, excessNote: false };
    }
    var prevLimit = i === 0 ? 0 : slabs[i - 1].limit;
    var prevRate = i === 0 ? slab.rate : slabs[i - 1].rate;
    var prevMmbtu = mmbtu(prevLimit, gcv);
    var restMmbtu = mmbtu(hm3, gcv) - prevMmbtu;
    return { charges: prevMmbtu * prevRate + restMmbtu * slab.rate,
      slabRate: slab.rate, excessNote: false };
  }

  function fixedCharge(category, hm3) {
    if (category === 'protected') return 600;
    return hm3 > 1.5 ? 3000 : 1500;
  }

  // d: {hm3, category: 'protected'|'non-protected', company: 'sngpl'|'ssgc'}
  function calculateGasBill(d) {
    var hm3 = num(d.hm3);
    var gcv = GCV[d.company] || GCV.sngpl;
    var gc = gasCharges(hm3, d.category, gcv);
    var fixed = hm3 > 0 ? fixedCharge(d.category, hm3) : 0;
    var rent = hm3 > 0 ? METER_RENT : 0;
    var subtotal = gc.charges + fixed + rent;
    var gst = subtotal * GST_RATE;
    return {
      hm3: hm3, gcv: gcv, mmbtu: mmbtu(hm3, gcv),
      gasCharges: gc.charges, slabRate: gc.slabRate, excessNote: gc.excessNote,
      fixed: fixed, meterRent: rent, subtotal: subtotal, gst: gst,
      total: subtotal + gst
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    GCV: GCV, METER_RENT: METER_RENT, GST_RATE: GST_RATE,
    PROTECTED_SLABS: PROTECTED_SLABS, NON_PROTECTED_SLABS: NON_PROTECTED_SLABS,
    mmbtu: mmbtu, gasCharges: gasCharges, fixedCharge: fixedCharge,
    calculateGasBill: calculateGasBill, formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabGasBill = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var r = calculateGasBill({
      hm3: val('usage'),
      category: val('category'),
      company: val('company')
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    var hasInput = r.hm3 > 0;
    set('r-status', hasInput
      ? (r.excessNote
        ? 'Protected rates cover up to 0.9 hm3; the extra gas is charged at non-protected rates — check your bill.'
        : 'Estimate for ' + (val('category') === 'protected' ? 'a protected' : 'a non-protected') + ' consumer, ' + (val('company') === 'ssgc' ? 'SSGC' : 'SNGPL') + '.')
      : 'Enter your monthly gas use to see the estimated bill.');
    set('r-big', hasInput ? formatPKR(r.total) : '—');
    set('r-mmbtu', hasInput ? r.mmbtu.toFixed(2) + ' MMBTU' : '—');
    set('r-gas', hasInput ? formatPKR(r.gasCharges) : '—');
    set('r-slab', hasInput ? 'Rs ' + r.slabRate.toLocaleString('en-PK') + ' / MMBTU' : '—');
    set('r-fixed', hasInput ? formatPKR(r.fixed) : '—');
    set('r-rent', hasInput ? formatPKR(r.meterRent) : '—');
    set('r-gst', hasInput ? formatPKR(r.gst) : '—');
    set('r-total', hasInput ? formatPKR(r.total) : '—');
  }

  function init() {
    var form = $('gas-form');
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
