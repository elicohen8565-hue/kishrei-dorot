/* קשרי דורות: החלת ערכת הנושא של אוצריא על משתני ה־CSS של התוסף. נכתב עבור התוסף הזה. */
(function () {
  'use strict';
  var lastNames = [];
  function cssName(key) {
    var out = '';
    for (var i = 0; i < key.length; i++) {
      var c = key.charAt(i);
      out += (c >= 'A' && c <= 'Z') ? '-' + c.toLowerCase() : c;
    }
    return out;
  }
  function px(v) { return v == null || v === '' ? null : v + 'px'; }
  var SURFACES = { reader: 'reader', panel: 'panel', card: 'card', topBar: 'top-bar', regionBorder: 'region-border',
    warning: 'warning', onWarning: 'on-warning', warningContainer: 'warning-container', onWarningContainer: 'on-warning-container' };

  window.applyTheme = function (theme) {
    if (!theme || !theme.colorScheme || !theme.colorScheme.primary) return;
    var vars = {};
    function put(name, v) { if (v != null && v !== '') vars[name] = String(v); }
    Object.keys(theme.colorScheme).forEach(function (k) { put('--color-' + cssName(k), theme.colorScheme[k]); });
    var s = theme.surfaces || {};
    Object.keys(SURFACES).forEach(function (k) { put('--surface-' + SURFACES[k], s[k]); });
    put('--radius', px(theme.radius));
    var sp = theme.spacing || {};
    Object.keys(sp).forEach(function (k) { put('--space-' + k, px(sp[k])); });
    var d = theme.density || {};
    put('--top-bar-height', px(d.topBarHeight));
    put('--field-height', px(d.fieldHeight));
    var t = theme.typography || {};
    if (t.uiFont) put('--font-ui', t.uiFont);
    else if (t.uiFontFamily) put('--font-ui', '"' + t.uiFontFamily + '", system-ui, sans-serif');

    var root = document.documentElement;
    lastNames.forEach(function (n) { if (!(n in vars)) root.style.removeProperty(n); });
    Object.keys(vars).forEach(function (n) { root.style.setProperty(n, vars[n]); });
    lastNames = Object.keys(vars);
    var dark = theme.mode === 'dark';
    root.style.colorScheme = dark ? 'dark' : 'light';
    root.setAttribute('data-theme-mode', dark ? 'dark' : 'light');
  };
})();
