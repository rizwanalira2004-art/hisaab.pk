/* Hisaab.pk — Merit / Aggregate Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Verified formulas (checked 7 December 2026):
 * - MDCAT (PMDC Regulations 2026, reg. 6(3)): Matric 10% + FSc 40% + MDCAT 50%.
 *   MDCAT is out of 180 now; older results were out of 200.
 * - NUST NET: Matric 10% + HSSC 15% + NET 75%. NET is out of 200.
 *   (The commonly quoted 10/40/50 for NUST is wrong — NUST's own merit
 *   criteria give NET 75% weight.)
 * - ECAT (UET): Matric 17% + FSc 50% + ECAT 33%. ECAT is out of 400.
 * Each part = (obtained / total x 100) x weight. Aggregate = sum of parts.
 */
(function () {
  var FORMULAS = {
    mdcat: { label: 'MDCAT', testLabel: 'MDCAT', testTotal: 180, weights: { matric: 10, fsc: 40, test: 50 } },
    nust: { label: 'NUST NET', testLabel: 'NET', testTotal: 200, weights: { matric: 10, fsc: 15, test: 75 } },
    ecat: { label: 'ECAT (UET)', testLabel: 'ECAT', testTotal: 400, weights: { matric: 17, fsc: 50, test: 33 } }
  };

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // d: {type, matricObt, matricTotal, fscObt, fscTotal, testObt, testTotal}
  // Returns percentages, weighted parts and the aggregate (out of 100).
  function calculateAggregate(d) {
    var f = FORMULAS[d.type] || FORMULAS.mdcat;
    var w = f.weights;
    var matricTotal = num(d.matricTotal) || 1100;
    var fscTotal = num(d.fscTotal) || 1100;
    var testTotal = num(d.testTotal) || f.testTotal;
    var matricPct = num(d.matricObt) / matricTotal * 100;
    var fscPct = num(d.fscObt) / fscTotal * 100;
    var testPct = num(d.testObt) / testTotal * 100;
    var parts = {
      matric: matricPct * w.matric / 100,
      fsc: fscPct * w.fsc / 100,
      test: testPct * w.test / 100
    };
    var aggregate = parts.matric + parts.fsc + parts.test;
    return {
      formula: f, weights: w,
      matricPct: matricPct, fscPct: fscPct, testPct: testPct,
      parts: parts, aggregate: aggregate
    };
  }

  var api = { FORMULAS: FORMULAS, calculateAggregate: calculateAggregate };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabMerit = api;

  /* ---- Browser wiring: live calculation as the user types ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function fmt(n, dp) { return (Math.round(n * Math.pow(10, dp)) / Math.pow(10, dp)).toFixed(dp); }

  function compute() {
    var type = val('test-type') || 'mdcat';
    var f = FORMULAS[type] || FORMULAS.mdcat;
    var testTotalInput = $('test-total');
    if (testTotalInput && document.activeElement !== testTotalInput) {
      testTotalInput.value = f.testTotal;
    }
    var testLabel = $('test-label');
    if (testLabel) testLabel.textContent = f.testLabel + ' marks obtained';
    var testTotalLabel = $('test-total-label');
    if (testTotalLabel) testTotalLabel.textContent = f.testLabel + ' total marks';

    var r = calculateAggregate({
      type: type,
      matricObt: val('matric-obt'), matricTotal: val('matric-total'),
      fscObt: val('fsc-obt'), fscTotal: val('fsc-total'),
      testObt: val('test-obt'), testTotal: val('test-total')
    });

    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    var hasInput = num(val('matric-obt')) > 0 || num(val('fsc-obt')) > 0 || num(val('test-obt')) > 0;
    set('r-status', hasInput
      ? 'Aggregate for ' + f.label + ' — weights: Matric ' + r.weights.matric + '% + FSc ' + r.weights.fsc + '% + ' + f.testLabel + ' ' + r.weights.test + '%.'
      : 'Enter your marks above to see your aggregate.');
    set('r-big', hasInput ? fmt(r.aggregate, 2) + '%' : '—');
    set('r-matric', fmt(r.parts.matric, 2));
    set('r-fsc', fmt(r.parts.fsc, 2));
    set('r-test', fmt(r.parts.test, 2));
    set('r-matric-pct', fmt(r.matricPct, 2) + '%');
    set('r-fsc-pct', fmt(r.fscPct, 2) + '%');
    set('r-test-pct', fmt(r.testPct, 2) + '%');
  }

  function init() {
    var form = $('merit-form');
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
