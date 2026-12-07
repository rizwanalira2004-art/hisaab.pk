/* Hisaab.pk — Electricity Bill Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Residential tariff S.R.O. 279(I)/2026 (Feb 2026). Unprotected pays the
 * slab rate on ALL units (no slab benefit). Protected gets the benefit of
 * one previous slab (S.R.O. footnote): first 100 units at Rs 10.54, the
 * rest at Rs 13.01 — so 150 protected units = 100 x 10.54 + 50 x 13.01.
 * Lifeline gets NO slab benefit. GST 18% on (energy + fixed + FCA + QTA).
 * FCA/QTA are editable estimates.
 */
(function () {
  // Unprotected slabs: [maxUnits, rate Rs/unit, fixed Rs/kW/month]
  var UNPROTECTED = [
    { max: 100, rate: 22.44, fixed: 275 },
    { max: 200, rate: 28.91, fixed: 300 },
    { max: 300, rate: 33.10, fixed: 350 },
    { max: 400, rate: 36.46, fixed: 400 },
    { max: 500, rate: 38.95, fixed: 500 },
    { max: 600, rate: 40.22, fixed: 675 },
    { max: 700, rate: 41.85, fixed: 675 },
    { max: Infinity, rate: 47.20, fixed: 675 }
  ];
  // Protected slabs (slab benefit applies): [maxUnits, rate, fixed Rs/kW]
  var PROTECTED = [
    { max: 100, rate: 10.54, fixed: 200 },
    { max: 200, rate: 13.01, fixed: 300 }
  ];
  // Lifeline: no fixed charge
  var LIFELINE = [
    { max: 50, rate: 3.95 },
    { max: 100, rate: 7.74 }
  ];
  var GST_RATE = 0.18;
  var DEFAULT_FCA = 2.06; // Rs/unit, estimate from 2026 bills (editable)
  var DEFAULT_QTA = 0.52; // Rs/unit, estimate from 2026 bills (editable)

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function slabFor(slabs, units) {
    for (var i = 0; i < slabs.length; i++) {
      if (units <= slabs[i].max) return slabs[i];
    }
    return slabs[slabs.length - 1];
  }

  // d: {units, category ('unprotected'|'protected'|'lifeline'),
  //     loadKw, fca, qta}
  function calculateBill(d) {
    var units = num(d.units);
    var loadKw = num(d.loadKw) || 1;
    var fca = d.fca === undefined || d.fca === '' ? DEFAULT_FCA : num(d.fca);
    var qta = d.qta === undefined || d.qta === '' ? DEFAULT_QTA : num(d.qta);
    var category = d.category || 'unprotected';
    var notice = '';
    var slab, rate, fixedPerKw, energy;

    if (category === 'lifeline') {
      if (units > 100) {
        notice = 'تعرفة خط الحياة تنطبق فقط حتى 100 وحدة. وفوق 100 وحدة، تُحسب الفاتورة على التعرفة غير المحمية.';
        category = 'unprotected';
      } else {
        slab = slabFor(LIFELINE, units);
        rate = slab.rate; fixedPerKw = 0;
      }
    }
    if (category === 'protected') {
      if (units > 200) {
        notice = 'حالة الحماية تنطبق فقط حتى 200 وحدة. وفوق 200 وحدة، تُحسب الفاتورة على التعرفة غير المحمية.';
        category = 'unprotected';
      } else {
        // S.R.O. footnote: "Only protected residential consumers will be
        // given the benefit of one previous slab" — first 100 units at
        // Rs 10.54, the rest at Rs 13.01.
        slab = slabFor(PROTECTED, units);
        fixedPerKw = slab.fixed;
        energy = units <= 100
          ? units * PROTECTED[0].rate
          : 100 * PROTECTED[0].rate + (units - 100) * PROTECTED[1].rate;
        rate = units > 0 ? energy / units : PROTECTED[0].rate; // effective rate
      }
    }
    if (category === 'unprotected') {
      slab = slabFor(UNPROTECTED, units);
      rate = slab.rate; fixedPerKw = slab.fixed;
    }

    if (energy === undefined) energy = units * rate;
    var fixed = fixedPerKw * loadKw;
    var fcaAmount = units * fca;
    var qtaAmount = units * qta;
    var subtotal = energy + fixed + fcaAmount + qtaAmount;
    var gst = subtotal * GST_RATE;
    var total = subtotal + gst;
    return {
      units: units, category: category, notice: notice,
      rate: rate, fixedPerKw: fixedPerKw, loadKw: loadKw,
      energy: energy, fixed: fixed, fca: fcaAmount, qta: qtaAmount,
      fcaRate: fca, qtaRate: qta,
      subtotal: subtotal, gst: gst, total: total,
      perUnit: units > 0 ? total / units : 0
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    UNPROTECTED: UNPROTECTED, PROTECTED: PROTECTED, LIFELINE: LIFELINE,
    GST_RATE: GST_RATE, DEFAULT_FCA: DEFAULT_FCA, DEFAULT_QTA: DEFAULT_QTA,
    calculateBill: calculateBill, formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabBill = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var r = calculateBill({
      units: val('units'), category: val('category'),
      loadKw: val('load'), fca: val('fca'), qta: val('qta')
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-rate', 'Rs ' + r.rate.toFixed(2) + ' / unit');
    set('r-energy', formatPKR(r.energy));
    set('r-fixed', formatPKR(r.fixed) + ' (' + r.loadKw + ' kW × Rs ' + r.fixedPerKw + ')');
    set('r-fca', formatPKR(r.fca) + ' (' + r.units + ' × Rs ' + r.fcaRate.toFixed(2) + ')');
    set('r-qta', formatPKR(r.qta) + ' (' + r.units + ' × Rs ' + r.qtaRate.toFixed(2) + ')');
    set('r-subtotal', formatPKR(r.subtotal));
    set('r-gst', formatPKR(r.gst));
    set('r-total', formatPKR(r.total));
    set('r-perunit', r.units > 0 ? 'Rs ' + r.perUnit.toFixed(2) + ' per unit' : '—');
    var big = $('r-big');
    if (big) big.textContent = r.units > 0 ? formatPKR(r.total) : 'Rs 0';
    var notice = $('r-notice');
    if (notice) {
      notice.style.display = r.notice ? '' : 'none';
      notice.textContent = r.notice;
    }
    var status = $('r-status');
    if (status) {
      status.textContent = r.units > 0
        ? 'فاتورة تقديرية لـ ' + r.units + ' وحدة (' + (r.category === 'protected' ? 'تعرفة محمية' : r.category === 'lifeline' ? 'تعرفة خط الحياة' : 'تعرفة غير محمية') + ').'
        : 'أدخل وحداتك لترى فاتورتك التقديرية.';
    }
  }

  function init() {
    var form = $('bill-form');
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
