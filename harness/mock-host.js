// אוצריא מדומה לבדיקת "קשרי דורות" בדפדפן אמיתי: מזריק window.Otzaria לפני קוד התוסף.
// הגדרות: window.__mockConfig = { theme: 'light'|'dark'|'full'|'old', saved, fixes, offline }
(function () {
  'use strict';
  var cfg = window.__mockConfig || {};
  var log = (window.__mockLog = []);
  var LIGHT = {
    mode: 'light',
    colorScheme: {
      primary: '#7c5635', onPrimary: '#ffffff', primaryContainer: '#ffdcc2', onPrimaryContainer: '#2e1500',
      secondary: '#735948', onSecondary: '#ffffff', secondaryContainer: '#ffdcc7', onSecondaryContainer: '#2a170a',
      surface: '#fff8f5', onSurface: '#221a15', onSurfaceVariant: '#52443c',
      surfaceContainerLow: '#fff1ea', surfaceContainer: '#fceae1', surfaceContainerHigh: '#f6e5db', surfaceContainerHighest: '#f0dfd5',
      error: '#ba1a1a', onError: '#ffffff', errorContainer: '#ffdad6', onErrorContainer: '#410002',
      outline: '#85746a', outlineVariant: '#d7c3b8', scrim: '#000000'
    },
    typography: { fontFamily: 'FrankRuhlCLM', uiFontFamily: 'Rubik' },
    radius: 8,
    density: { compact: false, topBarHeight: 56, fieldHeight: 48 }
  };
  var DARK = {
    mode: 'dark',
    colorScheme: {
      primary: '#d0bcff', onPrimary: '#381e72', primaryContainer: '#4f378b', onPrimaryContainer: '#eaddff',
      secondary: '#ccc2dc', onSecondary: '#332d41', secondaryContainer: '#4a4458', onSecondaryContainer: '#e8def8',
      surface: '#141218', onSurface: '#e6e0e9', onSurfaceVariant: '#cac4d0',
      surfaceContainerLow: '#1d1b20', surfaceContainer: '#211f26', surfaceContainerHigh: '#2b2930', surfaceContainerHighest: '#36343b',
      error: '#f2b8b5', onError: '#601410', errorContainer: '#8c1d18', onErrorContainer: '#f9dedc',
      outline: '#938f99', outlineVariant: '#49454f', scrim: '#000000'
    },
    typography: { fontFamily: 'FrankRuhlCLM', uiFontFamily: 'Rubik' },
    surfaces: { reader: '#141218', panel: '#1d1b20', card: '#211f26', topBar: '#2b2930' },
    radius: 8,
    density: { compact: false, topBarHeight: 56, fieldHeight: 48 }
  };

  // ערכה כמו שאוצריא 0.9.99 שולחת: גם משטחים, ריווח, צפיפות, גופן הממשק וצבעי אזהרה.
  var FULL = JSON.parse(JSON.stringify(LIGHT));
  FULL.colorScheme.tertiary = '#5f6135';
  FULL.colorScheme.onTertiary = '#ffffff';
  FULL.colorScheme.tertiaryContainer = '#e5e6ae';
  FULL.colorScheme.onTertiaryContainer = '#1b1d00';
  FULL.colorScheme.shadow = '#000000';
  FULL.typography.uiFont = "'Segoe UI', 'Noto Sans Hebrew', system-ui, sans-serif";
  FULL.surfaces = { reader: '#fffaf7', panel: '#f8efe9', card: '#fffaf7', topBar: '#efe0d6', regionBorder: null,
    warning: '#8a5a00', onWarning: '#ffffff', warningContainer: '#ffddb0', onWarningContainer: '#2b1700' };
  FULL.spacing = { '2xs': 2, xs: 4, sm: 8, smd: 12, md: 16, lg: 24, xl: 32 };
  FULL.density = { compact: true, topBarHeight: 44, fieldHeight: 36 };
  // ערכה כמו שגרסה ישנה שולחת: רק צבעים וגופן הקריאה.
  var OLD = { mode: 'light', colorScheme: LIGHT.colorScheme, typography: { fontFamily: 'FrankRuhlCLM', fontSize: 25 } };
  var THEMES = { light: LIGHT, dark: DARK, full: FULL, old: OLD };
  var DARKFULL = JSON.parse(JSON.stringify(DARK));
  DARKFULL.colorScheme.tertiary = '#c9cb91'; DARKFULL.colorScheme.onTertiary = '#31330b';
  DARKFULL.colorScheme.tertiaryContainer = '#474920'; DARKFULL.colorScheme.onTertiaryContainer = '#e5e6ae';
  DARKFULL.colorScheme.shadow = '#000000';
  DARKFULL.typography.uiFont = FULL.typography.uiFont;
  DARKFULL.surfaces = { reader: '#141218', panel: '#1d1b20', card: '#211f26', topBar: '#2b2930', regionBorder: null,
    warning: '#f5bd6f', onWarning: '#452b00', warningContainer: '#633f00', onWarningContainer: '#ffddb0' };
  DARKFULL.spacing = FULL.spacing; DARKFULL.density = { compact: false, topBarHeight: 56, fieldHeight: 48 };
  THEMES.darkfull = DARKFULL;
  var currentTheme = THEMES[cfg.theme] || LIGHT;
  var handlers = {};
  var store = {};
  if (cfg.saved) store.state = cfg.saved;
  if (cfg.fixes) store.corrections = cfg.fixes;
  function ok(data) { return Promise.resolve({ success: true, data: data }); }
  window.Otzaria = {
    on: function (name, fn) { (handlers[name] = handlers[name] || []).push(fn); },
    call: function (method, args) {
      args = args || {};
      log.push([method, args]);
      switch (method) {
        case 'storage.get': return ok(store[args.key] !== undefined ? { value: store[args.key] } : null);
        case 'storage.set': store[args.key] = args.value; return ok(true);
        case 'app.getConnectivity': return ok(cfg.offline ? { isOfflineMode: false, hasNetwork: false, isOnline: false } : { isOfflineMode: false, hasNetwork: true, isOnline: true });
        case 'app.getTheme': return ok(currentTheme);
        case 'app.openUrl': return ok(true);
        case 'library.resolveRef': return ok(/^(יבמות|בראשית|שבת|ברכות)/.test(args.ref || '') ? [{ bookId: 'x', bookUid: 'id:7', title: String(args.ref).split(' ')[0], index: 12 }] : []);
        case 'library.findBooks': return ok(args.query ? [{ bookId: args.query, title: args.query }] : []);
        case 'library.getBookToc': return ok([{ text: 'פרק א', index: 0, children: [{ text: 'א', index: 1 }] }]);
        case 'feedback.report': return ok('sent');
        case 'ui.showSuccess': case 'ui.showError': return ok(true);
        default: return ok(true);
      }
    },
    _emit: function (name, p) { (handlers[name] || []).forEach(function (f) { f(p); }); }
  };
  window.__mockTheme = function (name) { currentTheme = THEMES[name] || LIGHT; window.Otzaria._emit('theme.changed', currentTheme); };
  // מחליף את הערכה בלי להודיע לתוסף (כמו החלפה בזמן שהתוסף ברקע); התוסף יקבל אותה ב-app.getTheme
  window.__mockSetTheme = function (name) { currentTheme = THEMES[name] || LIGHT; };
  window.__mockBoot = function () {
    window.Otzaria._emit('plugin.boot', { plugin: { id: 'community.eli8565.kishrei-dorot', version: 'test' },
      app: { version: '0.9.98.3', platform: 'windows', locale: 'he-IL', textDirection: 'rtl', runMode: 'foreground' }, theme: currentTheme });
  };
  document.addEventListener('DOMContentLoaded', function () { setTimeout(window.__mockBoot, 0); });
})();
