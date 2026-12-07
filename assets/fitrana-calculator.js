/* Hisaab.pk — Fitrana Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Per-person Fitrana rates for Ramadan 2026, announced by the Council
 * of Islamic Ideology (CII), Chairperson Dr Raghib Hussain Naeemi
 * (Feb 2026): wheat Rs 300, barley Rs 1,100, dates Rs 1,600,
 * raisins Rs 3,800, munqa Rs 5,400, government-subsidised flour Rs 200.
 * Note: DawateIslami scholars published different 2026 rates
 * (wheat Rs 240, barley Rs 700, dates Rs 2,400, raisins Rs 6,000,
 * Ajwa Rs 19,000) — the calculator uses the CII rates as its default
 * and the page notes the difference.
 */
(function () {
  var RATES_2026 = {
    wheat: 300,
    barley: 1100,
    dates: 1600,
    raisins: 3800,
    munqa: 5400,
    govt: 200
  };
  var GRAIN_NAMES = {
    wheat: 'Wheat',
    barley: 'Barley',
    dates: 'Dates',
    raisins: 'Raisins',
    munqa: 'Munqa (dried dates)',
    govt: 'Government-subsidised flour',
    custom: 'Custom amount (your rate)'
  };

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function perPersonRate(grain, customRate) {
    if (grain === 'custom') return num(customRate);
    return RATES_2026[grain] || 0;
  }

  // d: {grain, members, customRate}
  // 'custom' lets the user enter another authority's rate (e.g. Banuri
  // Town Rs 280 or DawateIslami Rs 240 for wheat) instead of the CII default.
  function calculateFitrana(d) {
    var members = Math.floor(num(d.members)) || 0;
    var perPerson = perPersonRate(d.grain, d.customRate);
    return {
      grain: d.grain,
      grainName: GRAIN_NAMES[d.grain] || '',
      members: members,
      perPerson: perPerson,
      total: perPerson * members
    };
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    RATES_2026: RATES_2026,
    GRAIN_NAMES: GRAIN_NAMES,
    perPersonRate: perPersonRate,
    calculateFitrana: calculateFitrana,
    formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabFitrana = api;

  /* ---- Browser wiring: live calculation as the user types ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var grain = val('grain');
    var customBox = $('custom-rate-box');
    if (customBox) customBox.style.display = grain === 'custom' ? '' : 'none';
    var r = calculateFitrana({
      grain: grain,
      members: val('members'),
      customRate: val('custom-rate')
    });
    var box = $('result');
    if (!box) return;
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-grain', r.grainName);
    set('r-members', r.members ? String(r.members) : '—');
    set('r-per-person', r.perPerson ? formatPKR(r.perPerson) : '—');
    set('r-total', formatPKR(r.total));
    var status = $('r-status');
    if (status) {
      status.textContent = r.members > 0
        ? 'Total Fitrana for ' + r.members + (r.members === 1 ? ' person' : ' people') + ' (' + r.grainName + ').'
        : 'Enter the number of family members to see your total Fitrana.';
    }
    var big = $('r-big');
    if (big) {
      big.textContent = r.total ? formatPKR(r.total) : 'Rs 0';
      big.classList.toggle('zero', !r.total);
    }
  }

  function init() {
    var form = $('fitrana-form');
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
