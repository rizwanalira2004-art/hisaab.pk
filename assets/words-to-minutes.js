/* Hisaab.pk — Words to Minutes Calculator logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Speaking speeds: slow 130 wpm, normal 150 wpm, fast 180 wpm.
 * Time = words / wpm minutes. Reverse: words = minutes x wpm.
 */
(function () {
  var SPEEDS = { slow: 130, normal: 150, fast: 180 };

  function num(v) {
    v = parseFloat(v);
    return isFinite(v) && v > 0 ? v : 0;
  }

  // words + wpm -> {totalSeconds, minutes, seconds}
  function wordsToTime(words, wpm) {
    var w = num(words);
    var s = num(wpm) || 150;
    var totalSeconds = w > 0 ? w / s * 60 : 0;
    var minutes = Math.floor(totalSeconds / 60);
    var seconds = Math.round(totalSeconds - minutes * 60);
    if (seconds === 60) { minutes += 1; seconds = 0; }
    return { totalSeconds: totalSeconds, minutes: minutes, seconds: seconds };
  }

  // minutes + wpm -> words
  function minutesToWords(minutes, wpm) {
    return num(minutes) * (num(wpm) || 150);
  }

  function formatTime(t) {
    return t.minutes + ' min ' + t.seconds + ' sec';
  }

  var api = { SPEEDS: SPEEDS, wordsToTime: wordsToTime, minutesToWords: minutesToWords, formatTime: formatTime };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabWordsToMinutes = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }

  function compute() {
    var mode = val('mode') || 'words-to-time';
    var speed = parseFloat(val('speed')) || 150;
    var wBox = $('words-box');
    var mBox = $('minutes-box');
    if (wBox) wBox.style.display = mode === 'time-to-words' ? 'none' : '';
    if (mBox) mBox.style.display = mode === 'time-to-words' ? '' : 'none';

    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    if (mode === 'time-to-words') {
      var mins = num(val('minutes'));
      var words = minutesToWords(mins, speed);
      set('r-status', mins > 0 ? 'Words needed to fill ' + mins + ' minutes at ' + speed + ' words per minute.' : 'Enter the minutes to see how many words you need.');
      set('r-big', mins > 0 ? Math.round(words).toLocaleString('en-PK') + ' words' : '—');
      set('r-line1', 'Speaking speed');
      set('r-val1', speed + ' wpm');
      set('r-line2', 'Words needed');
      set('r-val2', mins > 0 ? Math.round(words).toLocaleString('en-PK') : '—');
    } else {
      var t = wordsToTime(val('words'), speed);
      var hasInput = num(val('words')) > 0;
      set('r-status', hasInput ? 'Speaking time at ' + speed + ' words per minute.' : 'Enter the word count to see the speaking time.');
      set('r-big', hasInput ? formatTime(t) : '—');
      set('r-line1', 'Speaking speed');
      set('r-val1', speed + ' wpm');
      set('r-line2', 'Total seconds');
      set('r-val2', hasInput ? Math.round(t.totalSeconds).toLocaleString('en-PK') + ' sec' : '—');
    }
  }

  function init() {
    var form = $('wtm-form');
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
