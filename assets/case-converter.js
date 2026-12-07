/* Hisaab.pk — Case Converter logic.
 * Pure functions (testable in Node) + browser wiring (guarded).
 * Conversions: UPPERCASE, lowercase, Title Case, Sentence case.
 * Title Case capitalises the first letter of each word; small words
 * (a, an, the, and, or, of, in, on, to, for) stay lowercase mid-title,
 * except the first word. Sentence case capitalises the first letter of
 * each sentence and lowercases the rest.
 */
(function () {
  var SMALL_WORDS = ['a', 'an', 'the', 'and', 'or', 'but', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from'];

  function toUpper(text) { return (text || '').toUpperCase(); }
  function toLower(text) { return (text || '').toLowerCase(); }

  function toTitle(text) {
    var words = (text || '').toLowerCase().split(/(\s+)/);
    var totalWords = 0;
    words.forEach(function (w) { if (/[a-zA-Z]/.test(w)) totalWords++; });
    var wordIndex = 0;
    return words.map(function (w) {
      if (!/[a-zA-Z]/.test(w)) return w;
      var isFirst = wordIndex === 0;
      var isLast = wordIndex === totalWords - 1;
      wordIndex++;
      var lower = w.toLowerCase();
      // Style guides (AP, Chicago, APA) all agree: the first AND last words
      // of a title are always capitalised, even if they are small words.
      if (!isFirst && !isLast && SMALL_WORDS.indexOf(lower) !== -1) return lower;
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join('');
  }

  function toSentence(text) {
    var lower = (text || '').toLowerCase();
    // Capitalise the first letter of the text and after . ! ? followed by space.
    return lower.replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, function (m) {
      return m.toUpperCase();
    });
  }

  function countWords(text) {
    var t = (text || '').trim();
    return t ? t.split(/\s+/).length : 0;
  }

  function countChars(text) { return (text || '').length; }

  function convert(text, mode) {
    if (mode === 'upper') return toUpper(text);
    if (mode === 'lower') return toLower(text);
    if (mode === 'title') return toTitle(text);
    if (mode === 'sentence') return toSentence(text);
    return text || '';
  }

  var api = { toUpper: toUpper, toLower: toLower, toTitle: toTitle,
    toSentence: toSentence, countWords: countWords, countChars: countChars,
    convert: convert };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.HisaabCaseConverter = api;

  /* ---- Browser wiring ---- */
  if (typeof document === 'undefined') return;

  function $(id) { return document.getElementById(id); }

  function updateCounts() {
    var input = $('case-input');
    var text = input ? input.value : '';
    var set = function (id, t) { var el = $(id); if (el) el.textContent = t; };
    set('count-words', countWords(text) + ' words');
    set('count-chars', countChars(text) + ' characters');
  }

  function apply(mode) {
    var input = $('case-input');
    var output = $('case-output');
    if (!input || !output) return;
    output.value = convert(input.value, mode);
    updateCounts();
    var oc = $('out-counts');
    if (oc) oc.textContent = countWords(output.value) + ' words · ' + countChars(output.value) + ' characters';
  }

  function init() {
    var input = $('case-input');
    if (!input) return;
    input.addEventListener('input', updateCounts);
    var buttons = document.querySelectorAll('[data-case]');
    buttons.forEach(function (b) {
      b.addEventListener('click', function () { apply(b.getAttribute('data-case')); });
    });
    var copyBtn = $('copy-btn');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var output = $('case-output');
      if (!output || !output.value) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(output.value).then(function () {
          copyBtn.textContent = 'Copied!';
          setTimeout(function () { copyBtn.textContent = 'Copy result'; }, 1500);
        });
      } else {
        output.select();
        document.execCommand('copy');
        copyBtn.textContent = 'Copied!';
        setTimeout(function () { copyBtn.textContent = 'Copy result'; }, 1500);
      }
    });
    var clearBtn = $('clear-btn');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      input.value = '';
      var output = $('case-output');
      if (output) output.value = '';
      updateCounts();
      var oc = $('out-counts');
      if (oc) oc.textContent = '0 words · 0 characters';
    });
    updateCounts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
