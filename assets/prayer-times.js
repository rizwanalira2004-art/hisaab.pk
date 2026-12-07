/* Prayer Times — live, computed in the browser.
   Implements the standard PrayTimes solar-position algorithm
   (public-domain algorithm by Hamid Zarrabi-Zadeh).
   Method: University of Islamic Sciences, Karachi — Fajr 18°, Isha 18°,
   Asr = Hanafi (shadow factor 2), timezone Asia/Karachi (UTC+5, no DST).
   No API calls and no external dependency: times are calculated from
   the sun's position for the selected city and date. */

(function (global) {
  'use strict';

  /* ---------- maths helpers (degrees) ---------- */
  var D2R = Math.PI / 180;
  var R2D = 180 / Math.PI;

  function fixAngle(a) { return a - 360 * Math.floor(a / 360); }
  function fixHour(a) { return a - 24 * Math.floor(a / 24); }
  function dsin(d) { return Math.sin(d * D2R); }
  function dcos(d) { return Math.cos(d * D2R); }
  function dtan(d) { return Math.tan(d * D2R); }
  function darcsin(x) { return Math.asin(x) * R2D; }
  function darccos(x) { return Math.acos(x) * R2D; }
  function darctan2(y, x) { return Math.atan2(y, x) * R2D; }
  function darccot(x) { return Math.atan(1 / x) * R2D; }

  /* ---------- Julian date (civil date -> Julian day number) ---------- */
  function julianDate(year, month, day) {
    if (month <= 2) { year -= 1; month += 12; }
    var A = Math.floor(year / 100);
    var B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (year + 4716)) +
      Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
  }

  /* ---------- sun position ---------- */
  function sunPosition(jd) {
    var D = jd - 2451545.0;
    var g = fixAngle(357.529 + 0.98560028 * D);
    var q = fixAngle(280.459 + 0.98564736 * D);
    var L = fixAngle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g));
    var e = 23.439 - 0.00000036 * D;
    var RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
    return {
      declination: darcsin(dsin(e) * dsin(L)),
      equation: q / 15 - fixHour(RA)
    };
  }

  /* ---------- calculation settings: Karachi method ---------- */
  var SETTINGS = {
    fajrAngle: 18,   // degrees below horizon
    ishaAngle: 18,   // degrees below horizon
    sunriseAngle: 0.833, // sun's upper limb at the horizon (+ refraction)
    asrFactor: 2,    // Hanafi: shadow = 2x object length + noon shadow
    dhuhrMinutes: 0,
    timeZone: 5       // Asia/Karachi, UTC+5, no DST
  };

  function midDay(time, jd) {
    return fixHour(12 - sunPosition(jd + time).equation);
  }

  function sunAngleTime(angle, time, jd, lat, direction) {
    var decl = sunPosition(jd + time).declination;
    var noon = midDay(time, jd);
    var t = (1 / 15) * darccos(
      (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat))
    );
    return noon + (direction === 'ccw' ? -t : t);
  }

  function asrTime(factor, time, jd, lat) {
    var decl = sunPosition(jd + time).declination;
    var angle = -darccot(factor + dtan(Math.abs(lat - decl)));
    return sunAngleTime(angle, time, jd, lat, 'cw');
  }

  function dayPortion(times) {
    var out = {};
    for (var k in times) out[k] = times[k] / 24;
    return out;
  }

  function computeTimes(jd, lat) {
    var t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, maghrib: 18, isha: 18 };
    var i, portion;
    for (i = 0; i < 2; i++) { // two passes: refine sun position with computed times
      portion = dayPortion(t);
      t.fajr = sunAngleTime(SETTINGS.fajrAngle, portion.fajr, jd, lat, 'ccw');
      t.sunrise = sunAngleTime(SETTINGS.sunriseAngle, portion.sunrise, jd, lat, 'ccw');
      t.dhuhr = midDay(portion.dhuhr, jd) + SETTINGS.dhuhrMinutes / 60;
      t.asr = asrTime(SETTINGS.asrFactor, portion.asr, jd, lat);
      t.sunset = sunAngleTime(SETTINGS.sunriseAngle, portion.sunset, jd, lat, 'cw');
      t.maghrib = t.sunset; // Karachi method: Maghrib = sunset
      t.isha = sunAngleTime(SETTINGS.ishaAngle, portion.isha, jd, lat, 'cw');
    }
    return t;
  }

  function adjustTimes(times, lng) {
    var out = {};
    for (var k in times) out[k] = fixHour(times[k] + SETTINGS.timeZone - lng / 15);
    return out;
  }

  /* ---------- public API ---------- */
  // date: a Date (local civil year/month/day are used). Returns raw hours (0-24).
  function getTimesRaw(date, lat, lng) {
    var jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
      - lng / (15 * 24);
    return adjustTimes(computeTimes(jd, lat), lng);
  }

  // "5:22 AM" — rounds to the nearest minute.
  function formatTime(hours) {
    var total = Math.round(fixHour(hours) * 60) % 1440;
    var h24 = Math.floor(total / 60);
    var m = total % 60;
    var suffix = h24 >= 12 ? 'PM' : 'AM';
    var h12 = h24 % 12;
    if (h12 === 0) h12 = 12;
    return h12 + ':' + (m < 10 ? '0' : '') + m + ' ' + suffix;
  }

  // Full day: { fajr, sunrise, dhuhr, asr, maghrib, isha } as "h:mm AM/PM".
  function getTimes(date, lat, lng) {
    var raw = getTimesRaw(date, lat, lng);
    return {
      fajr: formatTime(raw.fajr),
      sunrise: formatTime(raw.sunrise),
      dhuhr: formatTime(raw.dhuhr),
      asr: formatTime(raw.asr),
      maghrib: formatTime(raw.maghrib),
      isha: formatTime(raw.isha)
    };
  }

  var CITIES = [
    { name: 'Lahore', lat: 31.5204, lng: 74.3587 },
    { name: 'Karachi', lat: 24.8607, lng: 67.0011 },
    { name: 'Islamabad', lat: 33.6844, lng: 73.0479 },
    { name: 'Rawalpindi', lat: 33.5651, lng: 73.0169 },
    { name: 'Faisalabad', lat: 31.4504, lng: 73.1350 },
    { name: 'Multan', lat: 30.1575, lng: 71.5249 },
    { name: 'Peshawar', lat: 34.0151, lng: 71.5249 },
    { name: 'Quetta', lat: 30.1798, lng: 66.9750 }
  ];

  var api = {
    getTimes: getTimes,
    getTimesRaw: getTimesRaw,
    formatTime: formatTime,
    cities: CITIES,
    method: 'University of Islamic Sciences, Karachi (Fajr 18°, Isha 18°, Hanafi Asr)',
    timeZone: 'Asia/Karachi (UTC+5)'
  };

  /* ---------- page wiring (browser only) ---------- */
  function init() {
    var citySelect = document.getElementById('city-select');
    var todayTitle = document.getElementById('today-title');
    var todayCity = document.getElementById('today-city');
    var calTitle = document.getElementById('cal-title');
    var calBody = document.getElementById('cal-body');
    var prevBtn = document.getElementById('cal-prev');
    var nextBtn = document.getElementById('cal-next');
    if (!citySelect || !calBody) return;

    var now = new Date();
    var state = {
      city: CITIES[0],
      viewYear: now.getFullYear(),
      viewMonth: now.getMonth() // 0-based
    };

    function fmtDateLong(d) {
      return d.toLocaleDateString('en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
    }
    function fmtDateShort(d) {
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) +
        ' (' + d.toLocaleDateString('en-GB', { weekday: 'short' }) + ')';
    }

    function renderToday() {
      var today = new Date();
      var t = getTimes(today, state.city.lat, state.city.lng);
      todayTitle.textContent = 'Today — ' + fmtDateLong(today);
      todayCity.textContent = state.city.name;
      document.getElementById('t-fajr').textContent = t.fajr;
      document.getElementById('t-sunrise').textContent = t.sunrise;
      document.getElementById('t-dhuhr').textContent = t.dhuhr;
      document.getElementById('t-asr').textContent = t.asr;
      document.getElementById('t-maghrib').textContent = t.maghrib;
      document.getElementById('t-isha').textContent = t.isha;
      document.getElementById('t-sehri').textContent = t.fajr;
      document.getElementById('t-iftar').textContent = t.maghrib;
    }

    function renderCalendar() {
      var year = state.viewYear, month = state.viewMonth; // month 0-based
      var monthName = new Date(year, month, 1).toLocaleDateString('en-GB', {
        month: 'long', year: 'numeric'
      });
      calTitle.textContent = state.city.name + ' — ' + monthName;
      var daysInMonth = new Date(year, month + 1, 0).getDate();
      var today = new Date();
      var html = '';
      for (var d = 1; d <= daysInMonth; d++) {
        var date = new Date(year, month, d);
        var t = getTimes(date, state.city.lat, state.city.lng);
        var isToday = date.getFullYear() === today.getFullYear() &&
          date.getMonth() === today.getMonth() &&
          date.getDate() === today.getDate();
        html += '<tr' + (isToday ? ' class="today-row"' : '') + '><td>' +
          fmtDateShort(date) + '</td><td>' + t.fajr + '</td><td>' + t.sunrise +
          '</td><td>' + t.dhuhr + '</td><td>' + t.asr + '</td><td>' + t.maghrib +
          '</td><td>' + t.isha + '</td></tr>';
      }
      calBody.innerHTML = html;
    }

    function renderAll() { renderToday(); renderCalendar(); }

    citySelect.addEventListener('change', function () {
      var found = null;
      for (var i = 0; i < CITIES.length; i++) {
        if (CITIES[i].name === citySelect.value) { found = CITIES[i]; break; }
      }
      if (found) { state.city = found; renderAll(); }
    });
    prevBtn.addEventListener('click', function () {
      state.viewMonth -= 1;
      if (state.viewMonth < 0) { state.viewMonth = 11; state.viewYear -= 1; }
      renderCalendar();
    });
    nextBtn.addEventListener('click', function () {
      state.viewMonth += 1;
      if (state.viewMonth > 11) { state.viewMonth = 0; state.viewYear += 1; }
      renderCalendar();
    });

    renderAll();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.PrayerTimes = api;
})(typeof window !== 'undefined' ? window : globalThis);
