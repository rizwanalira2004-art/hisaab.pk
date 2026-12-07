/* Hisaab.pk — UPS Backup Time Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Usable energy (Wh) = volts x Ah x depth-of-discharge x inverter efficiency.
 * Lead-acid DoD 50%, lithium DoD 90%, inverter efficiency default 85%.
 * Backup hours = usable Wh / load watts.
 */
(function () {
  var APPLIANCES = {
    'ceiling-fan': { name: 'Ceiling fan', watts: 80 },
    'bldc-fan': { name: 'BLDC fan', watts: 35 },
    'led-bulb': { name: 'LED bulb', watts: 10 },
    'led-tv': { name: 'LED TV', watts: 50 },
    'laptop': { name: 'Laptop', watts: 50 },
    'router': { name: 'Wi-Fi router', watts: 15 },
    'fridge': { name: 'Fridge', watts: 150 }
  };
  var DOD = { 'lead-acid': 0.50, 'lithium': 0.90 };
  var POWER_FACTOR = 0.8; // watts -> VA
  var VA_SIZES = [500, 1000, 1500, 2000, 3000, 5000];

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // Total load in watts from {applianceId: qty, ...}
  function totalLoadWatts(qty) {
    var total = 0;
    Object.keys(APPLIANCES).forEach(function (id) {
      total += num(qty[id]) * APPLIANCES[id].watts;
    });
    return total;
  }

  // d: {volts, ah, type ('lead-acid'|'lithium'), efficiency (0-1 or %),
  //     loadWatts}
  function calculateUPS(d) {
    var volts = num(d.volts);
    var ah = num(d.ah);
    var dod = DOD[d.type] || DOD['lead-acid'];
    var eff = num(d.efficiency);
    if (eff <= 0) eff = 0.85;
    if (eff > 1) eff = eff / 100; // allow entering 85 instead of 0.85
    var load = num(d.loadWatts);
    var storedWh = volts * ah;
    var usableWh = storedWh * dod * eff;
    var hours = load > 0 ? usableWh / load : 0;
    var vaNeeded = load / POWER_FACTOR;
    var recommendedVA = 0;
    for (var i = 0; i < VA_SIZES.length; i++) {
      if (VA_SIZES[i] >= vaNeeded) { recommendedVA = VA_SIZES[i]; break; }
    }
    if (!recommendedVA) recommendedVA = Math.ceil(vaNeeded / 1000) * 1000;
    return {
      storedWh: storedWh, usableWh: usableWh, loadWatts: load,
      hours: hours, minutes: hours * 60,
      wholeHours: Math.floor(hours),
      wholeMinutes: Math.round((hours - Math.floor(hours)) * 60),
      vaNeeded: vaNeeded, recommendedVA: recommendedVA, dod: dod, efficiency: eff
    };
  }

  function formatHours(hours) {
    var h = Math.floor(hours);
    var m = Math.round((hours - h) * 60);
    if (m === 60) { h += 1; m = 0; }
    return h + ' h ' + m + ' min';
  }

  function formatPKR(n) {
    return 'Rs ' + Math.round(n).toLocaleString('en-PK');
  }

  var api = {
    APPLIANCES: APPLIANCES, DOD: DOD,
    totalLoadWatts: totalLoadWatts,
    calculateUPS: calculateUPS,
    formatHours: formatHours, formatPKR: formatPKR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabUPS = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }
  function checked(id) { var el = $(id); return el ? el.checked : false; }

  function compute() {
    var qty = {};
    Object.keys(APPLIANCES).forEach(function (id) {
      qty[id] = val('qty-' + id);
    });
    var direct = num(val('load-direct'));
    var load = totalLoadWatts(qty);
    if (direct > 0) load = direct; // direct watts override the appliance list
    var type = checked('type-lithium') ? 'lithium' : 'lead-acid';
    var r = calculateUPS({
      volts: val('volts'), ah: val('ah'), type: type,
      efficiency: val('efficiency'), loadWatts: load
    });
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('r-load', r.loadWatts ? Math.round(r.loadWatts) + ' W' : '—');
    set('r-usable', Math.round(r.usableWh).toLocaleString('en-PK') + ' Wh');
    set('r-va', r.loadWatts ? '≈ ' + Math.round(r.vaNeeded) + ' VA — choose ' + r.recommendedVA.toLocaleString('en-PK') + ' VA or above' : '—');
    var big = $('r-big');
    if (big) {
      big.textContent = r.loadWatts && r.usableWh > 0 ? formatHours(r.hours) : '—';
    }
    var status = $('r-status');
    if (status) {
      if (!r.loadWatts) status.textContent = 'Select appliances (or enter load watts) to see your backup time.';
      else if (!r.usableWh) status.textContent = 'Enter your battery voltage and Ah.';
      else status.textContent = 'Estimated backup time at ' + Math.round(r.loadWatts) + ' W load.';
    }
    var note = $('r-note');
    if (note) {
      note.textContent = type === 'lithium'
        ? 'Lithium battery: 90% usable (depth of discharge), so the same size battery lasts almost twice as long as lead-acid.'
        : 'Lead-acid battery: only 50% usable (depth of discharge) — discharging deeper shortens battery life.';
    }
  }

  function init() {
    var form = $('ups-form');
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
