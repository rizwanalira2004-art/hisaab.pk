/* Hisaab.pk — CGPA to Percentage Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * The conversion used by most Pakistani universities is:
 *   Percentage = CGPA / scale x 100   (on a 4.0 scale: CGPA x 25)
 *   CGPA = Percentage / 100 x scale
 * Note: HEC applies its own equivalence formula for foreign degrees and
 * for official equivalence certificates — the x25 rule is the common
 * university conversion, not an HEC equivalence certificate.
 */
(function () {
  function num(v) {
    v = parseFloat(v);
    return isFinite(v) ? v : 0;
  }

  function cgpaToPercentage(cgpa, scale) {
    scale = num(scale) > 0 ? num(scale) : 4;
    return num(cgpa) / scale * 100;
  }

  function percentageToCgpa(pct, scale) {
    scale = num(scale) > 0 ? num(scale) : 4;
    return num(pct) / 100 * scale;
  }

  var api = { cgpaToPercentage: cgpaToPercentage, percentageToCgpa: percentageToCgpa };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabCgpa = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var mode = val('mode') || 'cgpa-to-pct';
    var scale = parseFloat(val('scale')) || 4;
    var cgpaBox = $('cgpa-box');
    var pctBox = $('pct-box');
    if (cgpaBox) cgpaBox.style.display = mode === 'pct-to-cgpa' ? 'none' : '';
    if (pctBox) pctBox.style.display = mode === 'pct-to-cgpa' ? '' : 'none';

    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    if (mode === 'pct-to-cgpa') {
      var pct = num(val('pct'));
      var cgpa = percentageToCgpa(pct, scale);
      set('r-status', pct > 0 ? 'Your CGPA on a ' + scale + '.0 scale.' : 'Enter your percentage to see the CGPA.');
      set('r-big', pct > 0 ? cgpa.toFixed(2) : '—');
      set('r-line1', 'Percentage entered');
      set('r-val1', pct > 0 ? pct.toFixed(2) + '%' : '—');
      set('r-line2', 'CGPA on ' + scale + '.0 scale');
      set('r-val2', pct > 0 ? cgpa.toFixed(2) : '—');
    } else {
      var c = num(val('cgpa'));
      var p = cgpaToPercentage(c, scale);
      set('r-status', c > 0 ? 'Your percentage on a ' + scale + '.0 scale.' : 'Enter your CGPA to see the percentage.');
      set('r-big', c > 0 ? p.toFixed(2) + '%' : '—');
      set('r-line1', 'CGPA entered');
      set('r-val1', c > 0 ? c.toFixed(2) + ' / ' + scale + '.0' : '—');
      set('r-line2', 'Percentage');
      set('r-val2', c > 0 ? p.toFixed(2) + '%' : '—');
    }
  }

  function init() {
    var form = $('cgpa-form');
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
