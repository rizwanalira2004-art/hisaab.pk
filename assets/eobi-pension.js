/* Hisaab.pk — EOBI Pension Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Formula verified against EOBI's published rules (Schedule to the
 * Employees' Old-Age Benefits Act, 1976):
 *   Monthly pension = average monthly wage x years of insurable employment / 50
 *   (2% of the average wage for each year of service)
 * Minimum pension: Rs 11,500 a month (in force from 1 January 2025, up from
 * Rs 10,000). If the formula gives less, the minimum is paid.
 * Eligibility: 15+ years of insurable employment and age 60 (men) / 55 (women).
 * Below 15 years there is no monthly pension; instead an old-age grant
 * (one-time lump sum) of average monthly wage x years of service may apply.
 * The wage in the formula is the average monthly wage on which contributions
 * were paid (in practice close to the notified minimum wage), not your
 * full salary. Federal minimum wage from 1 July 2026: Rs 40,700.
 */
(function () {
  var MIN_PENSION = 11500;
  var MIN_YEARS = 15;

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // d: { wage, years }
  function calculateEobi(d) {
    var wage = num(d.wage);
    var years = num(d.years);
    var formula = wage * years / 50;
    var eligible = years >= MIN_YEARS;
    var pension = eligible ? Math.max(formula, MIN_PENSION) : 0;
    return {
      wage: wage,
      years: years,
      formula: formula,
      eligible: eligible,
      pension: pension,
      minimumApplied: eligible && formula < MIN_PENSION,
      annualPension: pension * 12,
      oldAgeGrant: !eligible ? wage * years : 0,
      minPension: MIN_PENSION
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    MIN_PENSION: MIN_PENSION,
    MIN_YEARS: MIN_YEARS,
    calculateEobi: calculateEobi,
    formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabEobi = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var r = calculateEobi({ wage: val('avg-wage'), years: val('years-service') });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-formula', formatPKR(r.formula));
    set('r-pension', formatPKR(r.pension));
    set('r-annual', formatPKR(r.annualPension));
    set('r-grant', formatPKR(r.oldAgeGrant));
    var big = $('r-big');
    if (big) big.textContent = r.eligible ? formatPKR(r.pension) : formatPKR(r.oldAgeGrant);
    var bigLabel = $('r-big-label');
    if (bigLabel) bigLabel.textContent = r.eligible ? 'Estimated monthly pension' : 'Estimated old-age grant (one-time)';
    var status = $('r-status');
    if (status) {
      if (r.wage <= 0 || r.years <= 0) {
        status.textContent = 'Enter your average monthly wage and years of service above.';
      } else if (!r.eligible) {
        status.textContent = 'Below 15 years there is no monthly pension — instead EOBI pays a one-time old-age grant (average wage x years of service).';
      } else if (r.minimumApplied) {
        status.textContent = 'The formula gives less than the minimum pension, so the minimum of Rs 11,500 a month applies.';
      } else {
        status.textContent = 'Estimated old-age pension, for life, once you reach pension age (60 for men, 55 for women).';
      }
    }
    var box = $('result');
    if (box) box.classList.toggle('not-due', !r.eligible && r.years > 0);
  }

  function init() {
    var form = $('eobi-form');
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
