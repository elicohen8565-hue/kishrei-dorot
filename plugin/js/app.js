/* קשרי דורות — הממשק. */
(function () {
  'use strict';
  var KG = window.KDGraph;
  var BASE = window.KD_DATA;
  var G = KG.build(BASE);
  var T = KG.TYPE;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var HAS_HOST = typeof window.Otzaria !== 'undefined' && window.Otzaria && typeof window.Otzaria.call === 'function';
  var DEPTHS = [1, 2, KG.DEPTH_ALL];

  var state = {
    focus: null,
    history: [],
    show: { fam: true, tea: true, quo: true, soul: false, strict: false },
    depth: 2,
    caps: {},
    view: { x: 0, y: 0, k: 1 },
    lastLayout: null,
    side: true,
    mode: 'person'
  };
  var ER = window.KDEras ? window.KDEras.build(G) : null, ERL = null;
  var el = {};
  function $(id) { return document.getElementById(id); }

  // ---------------------------------------------------------------- אוצריא
  function call(method, args) {
    if (!HAS_HOST) return Promise.resolve(null);
    var p;
    switch (method) { // שמות מפורשים, כדי שבודק התוספים יראה בדיוק באילו שיטות משתמשים
      case 'storage.get': p = Otzaria.call('storage.get', args); break;
      case 'storage.set': p = Otzaria.call('storage.set', args); break;
      case 'library.resolveRef': p = Otzaria.call('library.resolveRef', args); break;
      case 'library.findBooks': p = Otzaria.call('library.findBooks', args); break;
      case 'library.getBookToc': p = Otzaria.call('library.getBookToc', args); break;
      case 'reader.openBook': p = Otzaria.call('reader.openBook', args); break;
      case 'reader.openBookAtRef': p = Otzaria.call('reader.openBookAtRef', args); break;
      case 'reader.openSearchTab': p = Otzaria.call('reader.openSearchTab', args); break;
      case 'app.getConnectivity': p = Otzaria.call('app.getConnectivity', args); break;
      case 'app.openUrl': p = Otzaria.call('app.openUrl', args); break;
      case 'feedback.report': p = Otzaria.call('feedback.report', args); break;
      default: return Promise.resolve(null);
    }
    return Promise.resolve(p).then(function (r) { return r && r.success ? (r.data === undefined ? true : r.data) : null; }, function () { return null; });
  }

  // כמו call, אבל מחזיר גם את סוג השגיאה (למשל גרסת אוצריא ישנה שאין בה את השיטה)
  function callRaw(method, args) {
    if (!HAS_HOST) return Promise.resolve({ success: false, error: { code: 'error.no_host' } });
    var p = method === 'feedback.report' ? Otzaria.call('feedback.report', args) : null;
    return Promise.resolve(p).then(function (r) { return r || { success: false, error: { code: 'error.internal' } }; },
      function (err) { return { success: false, error: { code: (err && (err.code || (err.error && err.error.code))) || 'error.internal' } }; });
  }

  if (HAS_HOST && Otzaria.on) {
    Otzaria.on('plugin.boot', function (payload) { if (payload && payload.theme) window.applyTheme(payload.theme); });
    Otzaria.on('theme.changed', function (theme) { window.applyTheme(theme); });
    // כשחוזרים ללשונית של התוסף: ייתכן שערכת הנושא הוחלפה בינתיים
    Otzaria.on('plugin.resumed', function () {
      try { Otzaria.call('app.getTheme', {}).then(function (r) { var t = r && r.success !== false ? (r.data !== undefined ? r.data : r) : null; if (t && t.colorScheme) window.applyTheme(t); }, function () {}); } catch (e) { /* גרסה ישנה של אוצריא */ }
    });
  }

  // ---------------------------------------------------------------- התחלה
  function init() {
    ['q', 'suggest', 'searchBox', 'side', 'sideBtn', 'focusCard', 'backBtn', 'focusName', 'focusEra', 'focusFacts', 'focusAka', 'focusSrcBtn', 'libSearchBtn',
     'canvas', 'svg', 'viewport', 'links', 'labels', 'nodes', 'zoomIn', 'zoomOut', 'zoomFit', 'empty', 'quick', 'stats', 'bubble',
     'bubbleTitle', 'bubbleBody', 'bubbleFocus', 'toast', 'fixPersonBtn', 'fixDlg', 'fixForm', 'fixAbout', 'fixText', 'fixSrc', 'fixCancel',
     'fixCount', 'fixEmpty', 'fixList', 'fixRepo', 'fixSend', 'fixReport', 'editPersonBtn', 'addPersonBtn', 'editDlg', 'editTitle', 'editName', 'editRename',
     'editRelTypeBox', 'editRelSuggest', 'editRelName', 'editRelFem', 'editRelSrc', 'editRelAdd', 'editRels', 'editDelPerson', 'editClose', 'editNewBox',
     'editNewName', 'editNewFem', 'editNewAdd', 'editMain', 'erasToc', 'eraNow', 'zoomPct', 'tip', 'listView', 'lvBody', 'lvFilter', 'lvCount', 'lvEmpty', 'lvTop'].forEach(function (id) { el[id] = $(id); });

    var nPeople = G.P.length, nEdges = G.E.length;
    var nRefs = G.E.reduce(function (s, e) { return s + e.n; }, 0);
    var nSoul = G.E.filter(function (e) { return KG.isSoul(e.t); }).length;
    el.stats.textContent = fmt(nPeople) + ' דמויות · ' + fmt(nEdges) + ' קשרים (מהם ' + fmt(nSoul) + ' משער הגלגולים) · ' + fmt(nRefs) + ' מראי מקומות';
    ['משה', 'דוד', 'רבקה', 'הלל', 'רבן יוחנן בן זכאי', 'רבי עקיבא', 'רבי יהודה הנשיא', 'רבי יוחנן', 'רב', 'שמואל', 'אביי', 'רב אשי', 'רב האי גאון', 'רש"י', 'הרא"ש', 'האר"י', 'רבי חיים ויטאל'].forEach(function (name) {
      var p = byName(name); if (p == null) return;
      var b = document.createElement('button'); b.type = 'button';
      b.textContent = name;
      b.addEventListener('click', function () { setFocus(p, true); });
      el.quick.appendChild(b);
    });

    if (ER) {
      var eb = document.createElement('button'); eb.type = 'button'; eb.className = 'quick-eras';
      eb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h16"/><circle cx="12" cy="5" r="1.9" fill="currentColor"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/><circle cx="12" cy="19" r="1.9" fill="currentColor"/></svg><span>כל הדורות, מאדם הראשון ועד ימינו</span>';
      eb.addEventListener('click', function () { setMode('eras'); save(); });
      el.quick.parentNode.appendChild(eb);
    }
    bindSearch(); bindFilters(); bindFolds(); bindCanvas(); bindBubble(); bindEdits(); bindModes(); bindList();
    var fixesLoaded = bindFixes();
    el.backBtn.addEventListener('click', goBack);
    el.focusEra.addEventListener('click', function () { if (state.focus != null) showInEras(state.focus); });
    // "/" או Ctrl+F: חיפוש שם
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.target.isContentEditable || dlgOpen(el.fixDlg) || dlgOpen(el.editDlg)) return;
      if (e.key === '/' || ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'כ'))) {
        e.preventDefault(); if (!state.side) setSide(true); el.q.focus(); el.q.select();
      }
    });
    el.libSearchBtn.addEventListener('click', function () {
      if (state.focus == null) return;
      var name = cleanName(G.P[state.focus].name);
      call('reader.openSearchTab', { query: '"' + name + '"' }).then(function (ok) { if (!ok) toast('לא הצלחתי לפתוח חיפוש. אפשר לחפש "' + name + '" בחיפוש של אוצריא.'); });
    });
    el.focusSrcBtn.addEventListener('click', function () {
      var n = state.lastLayout && state.lastLayout.nodes[0];
      if (n) openBubble(n, el.focusSrcBtn, true);
    });
    el.sideBtn.addEventListener('click', function () { setSide(!state.side); save(); });
    // שינוי גודל החלון: בכל הדורות נשארים באותו מקום ובאותו גודל (רק מציירים את מה שנכנס למסך)
    window.addEventListener('resize', function () { if (state.mode === 'eras') applyView(); else if (state.lastLayout) fit(false); });

    // קודם נטענים השינויים של המשתמש, ורק אחר כך הדמות האחרונה (אולי שמה שונה)
    fixesLoaded.then(function () { return call('storage.get', { key: 'state' }); }).then(function (s) {
      var v = s && (s.value !== undefined ? s.value : s);
      if (v && typeof v === 'object') {
        // בגרסה 1.2.0 הגלגולים מוסתרים כברירת מחדל: מצב שנשמר בגרסה קודמת לא מדליק אותם
        if (v.show) state.show = { fam: v.show.fam !== false, tea: v.show.tea !== false, quo: v.show.quo !== false, soul: v.sv === 2 && v.show.soul === true, strict: v.show.strict === true };
        if (DEPTHS.indexOf(v.depth) >= 0) state.depth = v.depth;
        if (v.side === false) setSide(false);
        syncFilters();
        var p = v.focus != null ? byName(v.focus) : null;
        if (p != null) { state.focus = p; }
        if (v.mode === 'eras' && ER) setMode('eras');
        else if (v.mode === 'list' && ER && window.KDOrder) setMode('list');
        else if (p != null) setFocus(p, false);
      }
    });
    syncFilters();
    document.body.classList.add('is-ready');
  }
  function save() {
    call('storage.set', { key: 'state', value: { sv: 2, focus: state.focus != null ? G.P[state.focus].name : null, show: state.show, depth: state.depth, side: state.side, mode: state.mode } });
  }
  function setSide(open) {
    state.side = open;
    el.side.hidden = !open;
    el.sideBtn.setAttribute('aria-expanded', String(open));
    if (state.lastLayout) setTimeout(function () { fit(false); }, 0);
  }
  function fmt(n) { return Number(n).toLocaleString('he-IL'); }
  function byName(name) {
    for (var i = 0; i < G.P.length; i++) if (G.P[i].name === name) return i;
    return null;
  }
  function cleanName(n) { return String(n).replace(/\s*\(.*\)\s*$/, ''); }

  // ---------------------------------------------------------------- חיפוש
  var sugg = { items: [], active: -1 };
  function bindSearch() {
    el.q.addEventListener('input', renderSuggest);
    el.q.addEventListener('focus', renderSuggest);
    el.q.addEventListener('keydown', function (e) {
      if (el.suggest.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        var i = sugg.active >= 0 ? sugg.active : 0;
        if (sugg.items[i] != null) pick(sugg.items[i]);
      } else if (e.key === 'Escape') { closeSuggest(); }
    });
    document.addEventListener('pointerdown', function (e) { if (!el.searchBox.contains(e.target)) closeSuggest(); });
  }
  function renderSuggest() {
    var q = el.q.value;
    var res = KG.search(G, q, 12);
    sugg.items = res.map(function (p) { return p.i; }); sugg.active = res.length ? 0 : -1;
    el.suggest.innerHTML = '';
    if (!KG.norm(q)) { closeSuggest(); return; }
    if (!res.length) {
      var li = document.createElement('li'); li.className = 's-none'; li.textContent = 'לא נמצא שם כזה במאגר';
      el.suggest.appendChild(li);
    }
    res.forEach(function (p, i) {
      var li = document.createElement('li'); li.setAttribute('role', 'option'); li.id = 'sg' + i;
      li.setAttribute('aria-selected', String(i === sugg.active));
      var a = document.createElement('span'); a.className = 's-name'; a.textContent = p.name;
      var b = document.createElement('span'); b.className = 's-meta';
      var ah = KG.aliasHit(p);
      b.textContent = [ah ? 'נקרא גם ' + ah : '', G.eras[p.era], p.deg + ' קשרים'].filter(Boolean).join(' · ');
      li.appendChild(a); li.appendChild(b);
      li.addEventListener('pointerdown', function (e) { e.preventDefault(); pick(p.i); });
      el.suggest.appendChild(li);
    });
    el.suggest.hidden = false; el.searchBox.setAttribute('aria-expanded', 'true');
  }
  function moveActive(d) {
    if (!sugg.items.length) return;
    sugg.active = (sugg.active + d + sugg.items.length) % sugg.items.length;
    Array.prototype.forEach.call(el.suggest.children, function (li, i) { li.setAttribute('aria-selected', String(i === sugg.active)); });
    var cur = el.suggest.children[sugg.active]; if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
  }
  function closeSuggest() { el.suggest.hidden = true; el.searchBox.setAttribute('aria-expanded', 'false'); }
  // בעץ התקופות הבחירה מראה את מקומו שם; באילן של דמות היא פותחת את האילן שלו
  function pick(i) {
    closeSuggest(); el.q.value = ''; el.q.blur();
    if (state.mode === 'eras' && bandOf(i) >= 0) { if (state.focus !== i) { if (state.focus != null) state.history.push(state.focus); state.focus = i; } showInEras(i); return; }
    if (state.mode === 'list' && bandOf(i) >= 0) { if (state.focus !== i) { if (state.focus != null) state.history.push(state.focus); state.focus = i; } showInList(i); return; }
    setFocus(i, true);
  }

  // ---------------------------------------------------------------- מסננים
  function bindFilters() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-filter]'), function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-filter'); state.show[k] = !state.show[k];
        syncFilters(); state.caps = {}; render(true); save();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-depth]'), function (b) {
      b.addEventListener('click', function () { state.depth = +b.getAttribute('data-depth'); state.caps = {}; syncFilters(); render(true); save(); });
    });
  }
  function syncFilters() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-filter]'), function (b) {
      b.setAttribute('aria-pressed', String(!!state.show[b.getAttribute('data-filter')]));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-depth]'), function (b) {
      b.setAttribute('aria-checked', String(+b.getAttribute('data-depth') === state.depth));
    });
  }

  // ---------------------------------------------------------------- מוקד
  function setFocus(i, push) {
    if (state.mode !== 'person') { setModeOnly('person'); push = push && state.focus !== i; }
    if (push && state.focus != null && state.focus !== i) state.history.push(state.focus);
    state.focus = i; state.caps = {};
    closeBubble(true);
    render(true); save();
  }
  function goBack() {
    if (!state.history.length) return;
    state.focus = state.history.pop(); state.caps = {};
    closeBubble(true); render(true); save();
  }
  function facts(i) {
    var F = G.P[i], c = { par: 0, chi: 0, sp: 0, tea: 0, stu: 0, quoBy: 0, soulUp: 0, soulDown: 0 };
    F.inn.forEach(function (e) { if (e.t === T.PARENT) c.par++; else if (e.t === T.TEACHER) c.tea++; else if (e.t === T.SPOUSE) c.sp++; else if (KG.isSoul(e.t)) c.soulUp++; });
    F.out.forEach(function (e) { if (e.t === T.PARENT) c.chi++; else if (e.t === T.TEACHER) c.stu++; else if (e.t === T.QUOTE) c.quoBy++; else if (e.t === T.SPOUSE) c.sp++; else if (KG.isSoul(e.t)) c.soulDown++; });
    var out = [];
    function one(n, a, b) { if (n) out.push(n === 1 ? a : n + ' ' + b); }
    one(c.tea, 'רב אחד', 'רבותיו'); one(c.stu, 'תלמיד אחד', 'תלמידים');
    one(c.chi, F.fem ? 'ילד אחד' : 'בן או בת אחד', 'בנים ובנות');
    if (c.sp) out.push(F.fem ? (c.sp === 1 ? 'בעל אחד' : c.sp + ' בעלים') : (c.sp === 1 ? 'אשה אחת' : c.sp + ' נשים'));
    if (c.soulUp + c.soulDown) out.push((c.soulUp + c.soulDown) + ' קשרי נשמה');
    var solo = (G.data.solo || []).filter(function (x) { return x[0] === i; })[0];
    if (solo) { var sb = G.books[solo[1]] || {}; out.push('נמנה בין ' + (bandTitle(i) || 'חכמי תקופתו') + ' ב' + (sb.n || 'מקור') + ': "' + solo[4] + '"'); }
    if (c.quoBy) out.push(c.quoBy + ' אומרים בשמו');
    return out;
  }

  // מדד האמינות של הקשרים שלו (בלי "אמר בשם", שהוא מנין מקומות ולא קשר)
  function trustOf(F) {
    var c = { ok: 0, name: 0, doubt: 0 };
    F.inn.concat(F.out).forEach(function (e) {
      if (e.t === T.QUOTE || /u/.test(e.f)) return;
      if (/d/.test(e.f)) c.doubt++; else if (/[xh]/.test(e.f)) c.ok++; else c.name++;
    });
    c.all = c.ok + c.name + c.doubt; return c;
  }
  function renderTrust(F) {
    var c = trustOf(F); if (!c.all) return;
    var li = document.createElement('li'); li.className = 'trust';
    var bar = document.createElement('span'); bar.className = 'trust-bar'; bar.setAttribute('aria-hidden', 'true');
    [['ok', c.ok], ['name', c.name], ['doubt', c.doubt]].forEach(function (x) { if (!x[1]) return; var s = document.createElement('span'); s.className = 'trust-' + x[0]; s.style.flexGrow = x[1]; bar.appendChild(s); });
    var t = document.createElement('span'); t.className = 'trust-text';
    var parts = [c.ok === c.all ? (c.all === 1 ? 'הקשר שלו כתוב במפורש במקור' : 'כל ' + c.all + ' הקשרים שלו כתובים במפורש במקור') : c.ok + ' מתוך ' + c.all + ' קשרים כתובים במפורש'];
    if (c.name) parts.push(c.name + ' לפי צורת השם או "ישב לפניו"');
    if (c.doubt) parts.push(c.doubt + ' בספק');
    t.textContent = parts.join(' · ');
    li.title = 'כתוב במפורש: לשון המקור אומרת את הקשר. לפי צורת השם: למשל "בר" או "בריה ד". בספק: במקור יש נוסח אחר או שהמחבר הסתפק. הקשרים שאינם במפורש מצוירים בקו מקווקו, ואפשר להסתיר אותם ב"רק מה שכתוב במפורש".';
    li.appendChild(bar); li.appendChild(t); el.focusFacts.appendChild(li);
  }

  // השם שבכותרת, ומתחתיו "נקרא גם" ו"כינויים". שם שבסוגריים שאינו תיאור קרבה (כמו "אביו של") הוא שם נוסף
  var REL_PAREN = /אבי|אחי|אחות|בן |בת |חתן|תלמיד|רבו|נכד|זקנו|בעלה|אשת|של |אמורא בשם|ה"א|ד"א/;
  function splitName(n) {
    var m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(n);
    if (!m || REL_PAREN.test(m[2]) || !(/^(?:רבי|רבנו|רבינו|רב|מר|דון) /.test(m[2]) || isKinuy(m[2]))) return { main: n, extra: null };
    return { main: m[1], extra: m[2] };
  }
  function isKinuy(n) { return /^בעל /.test(n) || /^ה?[א-ת']*"[א-ת]$/.test(n) || /^(?:ה|המהר|מהר)[א-ת]*"[א-ת]/.test(n); }
  function renderAka(F) {
    var sp = splitName(F.name);
    el.focusName.textContent = sp.main;
    el.focusAka.innerHTML = '';
    var items = [];
    if (sp.extra) items.push({ name: sp.extra, refs: [], note: '' });
    F.aka.forEach(function (a) { if (a.name !== sp.main) items.push(a); });
    el.focusAka.hidden = !items.length;
    if (!items.length) return;
    var panel = document.createElement('div'); panel.className = 'aka-srcs'; panel.hidden = true;
    var openBtn = null;
    function showSrcs(a, btn) {
      if (openBtn === btn) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); openBtn = null; return; }
      if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
      openBtn = btn; btn.setAttribute('aria-expanded', 'true');
      panel.innerHTML = ''; panel.hidden = false;
      var box = document.createElement('div'); box.className = 'srcs';
      a.refs.forEach(function (r) {
        var bk = G.books[r[0]];
        var b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'src';
        b2.textContent = bk.n + ' ' + r[1]; b2.title = 'פתיחה בספר';
        b2.addEventListener('click', function () {
          b2.disabled = true;
          openSource(bk, r[1], r[2]).then(function (ok) { b2.disabled = false; if (!ok) toast('לא מצאתי את "' + bk.n + ' ' + r[1] + '" בספרייה שלך.'); });
        });
        box.appendChild(b2);
        if (r[3]) { var q = document.createElement('span'); q.className = 'src-note'; q.textContent = r[3]; box.appendChild(q); }
      });
      panel.appendChild(box);
      if (a.note) { var n = document.createElement('p'); n.className = 'aka-note'; n.textContent = a.note; panel.appendChild(n); }
    }
    [['נקרא גם:', items.filter(function (a) { return !isKinuy(a.name); })], ['כינויים:', items.filter(function (a) { return isKinuy(a.name); })]].forEach(function (row) {
      if (!row[1].length) return;
      var line = document.createElement('div'); line.className = 'aka-row';
      var lb = document.createElement('span'); lb.className = 'aka-label'; lb.textContent = row[0]; line.appendChild(lb);
      row[1].forEach(function (a) {
        var c;
        if (a.refs.length) {
          c = document.createElement('button'); c.type = 'button'; c.className = 'aka-chip has-src';
          c.setAttribute('aria-expanded', 'false'); c.title = 'הצגת המקור לשם הזה';
          c.addEventListener('click', function () { showSrcs(a, c); });
        } else { c = document.createElement('span'); c.className = 'aka-chip'; }
        c.textContent = a.name; line.appendChild(c);
      });
      el.focusAka.appendChild(line);
    });
    el.focusAka.appendChild(panel);
  }

  // ---------------------------------------------------------------- ציור
  // ---------------------------------------------------------------- כל הדורות
  function bindModes() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-mode]'), function (b) {
      if (!ER && (b.getAttribute('data-mode') === 'eras' || b.getAttribute('data-mode') === 'list')) { b.hidden = true; return; }
      if (!window.KDOrder && b.getAttribute('data-mode') === 'list') { b.hidden = true; return; }
      b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); save(); });
    });
    if (!ER) return;
    buildToc();
    function setBranches(allOn) {
      state.eraAll = allOn; state.eraOpen = {}; state.eraMore = {};
      Array.prototype.forEach.call(document.querySelectorAll('[data-branches]'), function (x) { x.setAttribute('aria-checked', String((x.getAttribute('data-branches') === 'all') === allOn)); });
      var ab = document.getElementById('erasAllBtn');
      if (ab) { ab.setAttribute('aria-pressed', String(allOn)); document.getElementById('erasAllText').textContent = allOn ? 'רק הענפים הראשיים' : 'הצג את כולם'; }
      ERL = null; if (state.mode === 'eras') renderEras(true);
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-branches]'), function (b) {
      b.addEventListener('click', function () { setBranches(b.getAttribute('data-branches') === 'all'); });
    });
    var allBtn = document.getElementById('erasAllBtn');
    if (allBtn) allBtn.addEventListener('click', function () { setBranches(!state.eraAll); });
    // לחיצה על דמות בעץ התקופות פותחת את האילן שלה (מאזין אחד לכולן)
    el.nodes.addEventListener('click', function (e) {
      if (state.mode !== 'eras' || moved) return;
      var tgl = e.target.closest && e.target.closest('[data-toggle], [data-more]');
      if (tgl) { e.stopPropagation(); if (tgl.hasAttribute('data-more')) eraToggle(+tgl.getAttribute('data-more'), 'more'); else eraToggle(+tgl.getAttribute('data-toggle')); return; }
      if (e.target.closest && e.target.closest('.dots, .badge')) return;
      var g = e.target.closest && e.target.closest('.era-card'); if (!g) return;
      setFocus(+g.getAttribute('data-p'), true);
    });
    el.nodes.addEventListener('keydown', function (e) {
      if (state.mode !== 'eras' || (e.key !== 'Enter' && e.key !== ' ')) return;
      var tgl = e.target.closest && e.target.closest('[data-toggle], [data-more]');
      if (tgl) { e.preventDefault(); e.stopPropagation(); if (tgl.hasAttribute('data-more')) eraToggle(+tgl.getAttribute('data-more'), 'more'); else eraToggle(+tgl.getAttribute('data-toggle')); return; }
      if (e.target.closest && e.target.closest('.dots, .badge')) return;
      var g = e.target.closest && e.target.closest('.era-card'); if (!g) return;
      e.preventDefault(); setFocus(+g.getAttribute('data-p'), true);
    });
  }
  function bandOf(p) { var b = G.data.band; return b && p < b.length && b[p] != null ? b[p] : -1; }
  function bandTitle(p) { var b = bandOf(p); return b >= 0 && ER ? ER.bands[b].title.replace(/^הנביאים: /, 'הנביאים, ') : ''; }
  // מקומו של האדם בעץ התקופות: עוברים לשם, גוללים אליו ומאירים אותו לרגע
  function showInEras(p) {
    if (!ER) return;
    setMode('eras'); save();
    var n = erasLayout(p).at[p]; renderEras(true); if (!n) return;
    var r = el.canvas.getBoundingClientRect(), v = state.view;
    v.y = (r.height || 600) * 0.42 - n.y * v.k;
    if (Math.abs(n.x) * v.k > (r.width || 900) / 2 - 140) v.x = (r.width || 900) / 2 - n.x * v.k;
    applyView(); cullNow();
    var g = el.nodes.querySelector('.era-card[data-p="' + p + '"]');
    if (g) { g.classList.add('is-flash'); setTimeout(function () { g.classList.remove('is-flash'); }, 2400); }
  }
  function setModeOnly(m) {
    if (state.mode === 'eras' && m !== 'eras') state.erasView = { x: state.view.x, y: state.view.y, k: state.view.k };
    state.mode = m;
    document.body.classList.toggle('mode-eras', m === 'eras');
    Array.prototype.forEach.call(document.querySelectorAll('[data-mode]'), function (b) {
      b.setAttribute('aria-selected', String(b.getAttribute('data-mode') === m));
    });
    el.eraNow.hidden = m !== 'eras';
    document.body.classList.toggle('mode-list', m === 'list');
    if (el.listView) el.listView.hidden = m !== 'list';
  }
  function setMode(m) {
    if (m === 'eras' && !ER) m = 'person';
    if (m === 'list' && !window.KDOrder) m = 'person';
    setModeOnly(m);
    closeBubble(true);
    if (m === 'eras') renderEras(); else if (m === 'list') renderList(); else render(true);
  }

  // ---------------------------------------------------------------- סדר הדורות: כל הדמויות ברשימה אחת, מהמוקדם למאוחר
  var OR = null, listBuilt = false, listRows = [], listSecs = [];
  function renderList() {
    el.bubble.hidden = true;
    var first = !listBuilt;
    if (!listBuilt) buildList();
    syncListToc();
    // בפעם הראשונה: הרשימה נפתחת במקומו של מי שהיה פתוח
    if (first && state.focus != null) setTimeout(function () { if (state.mode === 'list' && !el.lvFilter.value) showInList(state.focus); }, 60);
  }
  function lvRow(p, num) {
    var li = document.createElement('li');
    var b = document.createElement('button'); b.type = 'button'; b.className = 'lv-row'; b.setAttribute('data-p', p);
    var sp = splitName(G.P[p].name), role = (eraRole(p) || {}).text || '';
    var y = OR.yearOf[p], sp2 = OR.spineRow[p] != null;
    b.innerHTML = '<span class="lv-num"></span><span class="lv-main"><span class="lv-name"></span><span class="lv-role"></span></span><span class="lv-chips"></span>';
    b.children[0].textContent = num ? fmt(num) : '';
    b.children[1].children[0].textContent = sp.main;
    b.children[1].children[1].textContent = [sp.extra, role].filter(Boolean).join(' · ');
    if (!b.children[1].children[1].textContent) b.children[1].removeChild(b.children[1].children[1]);
    if (sp2) { var c1 = document.createElement('span'); c1.className = 'lv-chip lv-spine'; c1.textContent = 'שלשלת הקבלה'; c1.title = 'מדורות השלשלת, עשרה דורות מאדם ועד נח וממשה עד רב אשי'; b.children[2].appendChild(c1); }
    if (y) { var c2 = document.createElement('span'); c2.className = 'lv-chip lv-year'; c2.textContent = KDOrder.hebYear(y); c2.title = 'השנה שסדר הדורות כותב אצלו (בדרך כלל זמן פעילותו, לא שנת לידתו)'; b.children[2].appendChild(c2); }
    if (G.P[p].fem) b.classList.add('is-fem');
    // בלי aria-label: התוכן של השורה (מספר, שם, קשר, תגיות) הוא השם שקורא מסך משמיע
    li.appendChild(b);
    var keys = [G.P[p].key].concat(G.P[p].aka.map(function (a) { return a.key; })).join(' | ');
    listRows.push({ li: li, keys: keys, p: p });
    return li;
  }
  function buildList() {
    OR = OR || KDOrder.build(G);
    listBuilt = true; listRows = []; listSecs = [];
    var body = el.lvBody; body.innerHTML = '';
    var num = 0, frag = document.createDocumentFragment();
    OR.sections.forEach(function (S) {
      var sec = document.createElement('section'); sec.className = 'lv-sec'; sec.setAttribute('data-band', S.band);
      var h = document.createElement('header'); h.className = 'lv-band';
      h.innerHTML = '<h3 class="lv-band-title"></h3><span class="lv-band-sub"></span><span class="lv-band-n"></span>';
      h.children[0].textContent = S.title; h.children[1].textContent = S.sub;
      h.children[2].textContent = fmt(S.rows.length + S.rest.length);
      sec.appendChild(h);
      var restSet = {}; S.rest.forEach(function (p) { restSet[p] = true; });
      var parts = S.groups ? S.groups.map(function (g) { return { title: g.title, rows: S.rows.filter(function (p) { return g.rows.indexOf(p) >= 0; }), rest: S.rest.filter(function (p) { return g.rows.indexOf(p) >= 0; }) }; })
        : [{ title: '', rows: S.rows, rest: S.rest }];
      parts.forEach(function (pt) {
        if (pt.title) { var gh = document.createElement('h4'); gh.className = 'lv-group'; gh.textContent = pt.title; sec.appendChild(gh); }
        if (pt.rows.length) {
          var ol = document.createElement('ol'); ol.className = 'lv-list';
          pt.rows.forEach(function (p) { ol.appendChild(lvRow(p, ++num)); });
          sec.appendChild(ol);
        }
        if (pt.rest.length) {
          var rh = document.createElement('h4'); rh.className = 'lv-group lv-rest';
          rh.textContent = 'בלי קשר שקובע את מקומם בתוך התקופה, לפי א"ב';
          sec.appendChild(rh);
          var ol2 = document.createElement('ol'); ol2.className = 'lv-list lv-list-rest';
          pt.rest.forEach(function (p) { ol2.appendChild(lvRow(p, 0)); });
          sec.appendChild(ol2);
        }
      });
      listSecs.push({ el: sec, band: S.band });
      frag.appendChild(sec);
    });
    body.appendChild(frag);
    el.lvCount.textContent = fmt(listRows.length) + ' דמויות';
    measureRow();
  }
  // גובה של שורה רגילה. שורה שמחוץ למסך לא מצוירת (content-visibility), והדפדפן מעריך את הגובה שלה לפי המספר הזה
  function measureRow() {
    var rows = el.lvBody.querySelectorAll('.lv-row'), hs = [];
    for (var i = 0; i < rows.length && i < 9; i++) { var h = rows[i].getBoundingClientRect().height; if (h > 20) hs.push(h); }
    if (!hs.length) return;
    hs.sort(function (a, b) { return a - b; });
    el.lvBody.style.setProperty('--lv-row-h', Math.round(hs[hs.length >> 1]) + 'px');
  }
  function filterList() {
    var q = KG.norm(el.lvFilter.value), n = 0;
    listRows.forEach(function (r) { var on = !q || r.keys.indexOf(q) >= 0; r.li.hidden = !on; if (on) n++; });
    listSecs.forEach(function (S) {
      var any = false;
      Array.prototype.forEach.call(S.el.querySelectorAll('ol'), function (ol) {
        var vis = Array.prototype.some.call(ol.children, function (li) { return !li.hidden; });
        ol.hidden = !vis; var prev = ol.previousElementSibling;
        if (prev && prev.classList.contains('lv-group')) prev.hidden = !vis && !(prev.nextElementSibling && prev.nextElementSibling.tagName === 'OL' && !prev.nextElementSibling.hidden);
        if (vis) any = true;
      });
      S.el.hidden = !any;
    });
    el.lvCount.textContent = q ? fmt(n) + ' מתוך ' + fmt(listRows.length) : fmt(listRows.length) + ' דמויות';
    el.lvEmpty.hidden = n > 0;
    syncListToc();
  }
  /*
   * גלילה אל מקום ברשימה. מקום קרוב: גלילה רכה. מקום רחוק: קופצים כמעט עד אליו ורק את הסוף גוללים ברכות
   * (גלילה רכה על פני אלפי שורות רק מסחררת). getTop מחושב שוב אחרי הקפיצה, כי שורות שצוירו עכשיו קיבלו את הגובה האמיתי שלהן.
   */
  var lvRun = 0;
  function lvScrollTo(getTop) {
    var b = el.lvBody, frames = 0, calmFrames = 0, run = ++lvRun;
    if (!b.scrollTo || typeof requestAnimationFrame !== 'function') { b.scrollTop = getTop(); return; }
    // קופצים ובודקים שוב בכל תמונה, עד שהמקום נשאר יציב כמה תמונות ברצף (הדפדפן מצייר את השורות החדשות תמונה או שתיים אחרי הקפיצה)
    function settle() {
      if (run !== lvRun) return;
      var top = Math.max(0, Math.min(getTop(), b.scrollHeight - b.clientHeight));
      if (Math.abs(top - b.scrollTop) < 2) calmFrames++; else { calmFrames = 0; b.scrollTop = top; }
      if (calmFrames < 8 && ++frames < 60) requestAnimationFrame(settle);
    }
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || Math.abs(getTop() - b.scrollTop) > (b.clientHeight || 600) * 2) { settle(); return; }
    b.scrollTo({ top: getTop(), behavior: 'smooth' });
    // בסוף הגלילה הרכה: תיקון קטן, אם המקום זז בדרך
    var t = 0, done = function () { b.removeEventListener('scrollend', done); clearTimeout(t); settle(); };
    t = setTimeout(done, 700); b.addEventListener('scrollend', done);
  }
  function scrollListToBand(bi) {
    var S = listSecs.filter(function (x) { return x.band === bi; })[0]; if (!S || S.el.hidden) return;
    lvScrollTo(function () { return S.el.offsetTop - el.lvBody.offsetTop; });
  }
  function showInList(p) {
    if (state.mode !== 'list') setMode('list');
    if (el.lvFilter.value) { el.lvFilter.value = ''; filterList(); }
    var b = el.lvBody.querySelector('.lv-row[data-p="' + p + '"]'); if (!b) return;
    lvScrollTo(function () { return Math.max(0, b.getBoundingClientRect().top - el.lvBody.getBoundingClientRect().top + el.lvBody.scrollTop - el.lvBody.clientHeight * 0.35); });
    b.classList.add('is-flash'); setTimeout(function () { b.classList.remove('is-flash'); }, 2400);
    b.focus({ preventScroll: true });
  }
  var listTocBand = -2;
  function syncListToc() {
    if (state.mode !== 'list' || !el.erasToc) return;
    var y = el.lvBody.scrollTop + 8, cur = -1;
    listSecs.forEach(function (S) { if (!S.el.hidden && S.el.offsetTop - el.lvBody.offsetTop <= y) cur = S.band; });
    if (cur < 0 && listSecs.length) cur = listSecs[0].band;
    if (cur === listTocBand) return; listTocBand = cur;
    Array.prototype.forEach.call(el.erasToc.querySelectorAll('.toc-item'), function (b) { b.classList.toggle('is-current', +b.getAttribute('data-band') === cur); });
  }
  function bindList() {
    if (!el.listView) return;
    el.lvBody.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.lv-row'); if (!b) return;
      setFocus(+b.getAttribute('data-p'), true);
    });
    var t = null;
    el.lvFilter.addEventListener('input', function () { clearTimeout(t); t = setTimeout(filterList, 120); });
    el.lvFilter.addEventListener('keydown', function (e) { if (e.key === 'Escape' && el.lvFilter.value) { e.stopPropagation(); el.lvFilter.value = ''; filterList(); } });
    var raf = 0;
    el.lvBody.addEventListener('wheel', function () { lvRun++; }, { passive: true });
    el.lvBody.addEventListener('touchstart', function () { lvRun++; }, { passive: true });
    el.lvBody.addEventListener('scroll', function () {
      if (raf) return; raf = requestAnimationFrame(function () { raf = 0; syncListToc(); el.lvTop.hidden = el.lvBody.scrollTop < 600; });
    }, { passive: true });
    el.lvTop.addEventListener('click', function () { lvScrollTo(function () { return 0; }); });
  }
  function eraRefLabel(r) {
    var bk = G.books[r[0]] || {};
    var short = bk.n === 'אבות' ? 'אבות' : bk.c === 'רמב"ם' ? 'הקדמת הרמב"ם' : bk.c === 'אגרת רב שרירא' ? 'אגרת רב שרירא' : (bk.n || '');
    return short + ' ' + r[1];
  }
  function buildToc() {
    eraNowBand = -2;
    el.erasToc.innerHTML = '';
    ER.bands.forEach(function (B) {
      if (!B.count) return;
      var li = document.createElement('li');
      var b = document.createElement('button'); b.type = 'button'; b.className = 'toc-item'; b.setAttribute('data-band', B.i);
      b.innerHTML = '<span class="toc-title"></span><span class="toc-n"></span>';
      b.firstChild.textContent = B.title; b.lastChild.textContent = fmt(B.count);
      b.addEventListener('click', function () { if (state.mode === 'list') { scrollListToBand(B.i); return; } if (state.mode !== 'eras') setMode('eras'); scrollToBand(B.i); });
      li.appendChild(b); el.erasToc.appendChild(li);
    });
  }
  // השורה השנייה בכרטיס של כל הדורות: הקשר העיקרי שלו, כמו באילן ("בנו של אברהם", "תלמידו של הלל")
  var ROLE = {};
  function eraRole(p) {
    if (ROLE[p]) return ROLE[p];
    var P = G.P[p], band = bandOf(p), best = null, bs = -1;
    function score(e, other, up) {
      var t = e.t, s;
      if (KG.isSoul(t) || t === T.SIBLING) return -1;
      s = up ? ({ 0: 90, 1: 80, 6: 60, 4: 50, 5: 40, 2: 30 })[t] : ({ 6: 60, 0: 20, 1: 15, 4: 10, 5: 8, 2: 5 })[t];
      if (s == null) return -1;
      if (bandOf(other) === band) s += 100;
      if (up) s += 150;
      return s + Math.min(G.P[other].deg, 50) / 100;
    }
    P.inn.forEach(function (e) { var sc = score(e, e.a, true); if (sc > bs) { bs = sc; best = e; } });
    P.out.forEach(function (e) { var sc = score(e, e.b, false); if (sc > bs) { bs = sc; best = e; } });
    var txt = '';
    if (best && best.t === T.QUOTE) txt = best.b === p ? 'אומר בשם ' + G.P[best.a].name : G.P[best.b].name + ' אומר בשמו';
    else if (best) txt = KG.kinOf(G, best, p);
    var r = best ? { text: txt, kind: KG.kindOfType(best.t), edge: best } : { text: '', kind: '', edge: null };
    if (ER && ER.inSpine[p] != null) { var lb = KDEras.genLabel(ER, ER.spineNo[p]); if (lb && !best) r.text = lb.tip; }
    ROLE[p] = r; return r;
  }
  // אילו ענפים פתוחים בכל הדורות (מה שהמשתמש פתח או סגר)
  state.eraOpen = {}; state.eraMore = {}; state.eraAll = false;
  function erasLayout(reveal) {
    if (!ERL || reveal != null) ERL = KDEras.layout(ER, G, eraRole, { open: state.eraOpen, more: state.eraMore, all: state.eraAll, reveal: reveal });
    return ERL;
  }
  function linkPath(a, b, H) {
    if (Math.abs(a.y - b.y) < 1) {
      var sx = a.x < b.x ? a.x + a.w / 2 : a.x - a.w / 2, ex = a.x < b.x ? b.x - b.w / 2 : b.x + b.w / 2;
      return 'M' + sx + ' ' + a.y + ' L' + ex + ' ' + b.y;
    }
    var top = a.y < b.y ? a : b, bot = a.y < b.y ? b : a;
    var y1 = top.y + H / 2, y2 = bot.y - H / 2, my = y1 + Math.min(36, (y2 - y1) / 2);
    return 'M' + top.x + ' ' + y1 + ' C' + top.x + ' ' + my + ' ' + bot.x + ' ' + (y2 - Math.min(36, (y2 - y1) / 2)) + ' ' + bot.x + ' ' + y2;
  }
  function renderEras(keep) {
    eraNowBand = -2;
    el.bubble.hidden = true; el.empty.hidden = true;
    var L = erasLayout(); state.lastLayout = null;
    clear();
    var H = L.NODE_H;
    var frag = document.createDocumentFragment();
    cullStart();
    // רקע הרצועות ושלשלת הקבלה: מעטים, ולכן נבנים מיד
    L.boxes.forEach(function (b, k) {
      frag.appendChild(svg('rect', { x: b.x0, y: b.top, width: b.x1 - b.x0, height: b.h, rx: 8, 'class': 'band-box' + (k % 2 ? ' is-alt' : '') }));
    });
    // שלשלת הקבלה: קו עבה מדור לדור
    var nextSpine = {};
    L.spineLinks.forEach(function (lk) {
      lk.from.forEach(function (a) {
        lk.to.forEach(function (b) {
          nextSpine[a.p + ',' + b.p] = 1;
          // יורד ישר במעבר שבאמצע, ונוטה רק סמוך לדור הבא
          var y1 = a.y + H / 2, y2 = b.y - H / 2, knee = Math.max(y1, y2 - 64);
          var d = Math.abs(a.x - b.x) < 1 ? 'M' + a.x + ' ' + y1 + ' L' + b.x + ' ' + y2
            : 'M' + a.x + ' ' + y1 + ' L' + a.x + ' ' + knee + ' C' + a.x + ' ' + (knee + (y2 - knee) / 2) + ' ' + b.x + ' ' + (knee + (y2 - knee) / 2) + ' ' + b.x + ' ' + y2;
          frag.appendChild(svg('path', { d: d, 'class': 'spine-link' }));
        });
      });
    });
    // קווי העץ: מהאב לבניו (קו ישר עם פינה, כמו אילן יוחסין), ומהבעל לאשתו
    var drawn = {};
    function linkG(cls, a, b, d, lc) {
      var g = svg('g', { 'class': cls + (CULL && (CULL.hot === a || CULL.hot === b) && a !== '' ? ' is-hot' : ''), 'data-a': a, 'data-b': b });
      g.appendChild(svg('path', { d: d, 'class': lc }));
      return g;
    }
    function pathBox(a, b) {
      if (Math.abs(a.y - b.y) < 1) return [Math.min(a.x, b.x) - a.w / 2 - 4, a.y - 4, Math.max(a.x, b.x) + b.w / 2 + 4, a.y + 4];
      return [Math.min(a.x, b.x) - 4, Math.min(a.y, b.y) + H / 2 - 4, Math.max(a.x, b.x) + 4, Math.max(a.y, b.y) - H / 2 + 4];
    }
    L.treeLinks.forEach(function (lk) {
      var A = lk.a, B = lk.b, e = lk.e;
      var y1 = A.y + H / 2, y2 = B.y - H / 2, mid = y2 - Math.min(30, (y2 - y1) / 2) + (lk.lane || 0) * 9;
      // קו שבא מהתקופה הקודמת: הפינה צמודה לשורה, מתחת לכותרת התקופה
      if (A.band != null && B.band != null && A.band !== B.band) mid = y2 - 12 - (lk.lane || 0) * 4;
      var straight = Math.abs(A.x - B.x) < 1;
      cullAdd(el.links, 'l', [Math.min(A.x, B.x) - 4, Math.min(y1, y2, mid) - 4, Math.max(A.x, B.x) + 4, Math.max(y1, y2, mid) + 4], function () {
        var d = straight ? 'M' + A.x + ' ' + y1 + ' V' + y2 : 'M' + A.x + ' ' + y1 + ' V' + mid + ' H' + B.x + ' V' + y2;
        return linkG('link tree-link', A.p != null ? A.p : '', B.p != null ? B.p : '', d, e ? lineClass(e) : 'ln ln-neutral ln-soft');
      });
      if (e) drawn[e.k] = 1;
    });
    L.spouseLinks.forEach(function (lk) {
      cullAdd(el.links, 'l', pathBox(lk.a, lk.b), function () { return linkG('link', lk.a.p, lk.b.p, linkPath(lk.a, lk.b, H), lineClass(lk.e)); });
      drawn[lk.e.k] = 1;
    });
    // שאר הקשרים (אמו, רב נוסף, אמר בשם): רק כשעומדים על הכרטיס
    L.nodes.forEach(function (A) {
      if (A.p == null) return;
      G.P[A.p].out.forEach(function (e) {
        var B = L.at[e.b]; if (!B || drawn[e.k] || e.t === T.SIBLING || !visibleType(e.t)) return;
        if (nextSpine[e.a + ',' + e.b] || nextSpine[e.b + ',' + e.a]) return;
        cullAdd(el.links, 'h', pathBox(A, B), function () { return linkG('link is-hover-only', e.a, e.b, linkPath(A, B, H), lineClass(e)); });
      });
    });
    el.links.appendChild(frag);
    // כותרות
    var hf = document.createDocumentFragment();
    L.heads.forEach(function (h) {
      var B = h.band;
      var g = svg('g', { 'class': 'band-head' });
      var t = svg('text', { x: h.x, y: h.y, 'class': 'band-title', 'text-anchor': 'start', direction: 'rtl' }); t.textContent = B.title; g.appendChild(t);
      var st = svg('text', { x: h.x, y: h.y + 26, 'class': 'band-sub', 'text-anchor': 'start', direction: 'rtl' });
      st.textContent = (B.sub ? B.sub + ' · ' : '') + fmt(B.count) + (B.count === 1 ? ' דמות' : ' דמויות');
      g.appendChild(st);
      // מקורות: לחיצה פותחת בספר
      var px = -L.VIEW_HALF + 28;
      B.refs.forEach(function (r) {
        var lab = eraRefLabel(r), w = 22 + lab.length * 7.1;
        var pg = svg('g', { 'class': 'src-pill', tabindex: '0', role: 'button', 'aria-label': 'פתיחת המקור: ' + lab });
        var tt = svg('title', {}); tt.textContent = '"' + (r[3] || '') + '" (' + lab + '). לחיצה פותחת בספר';
        pg.appendChild(tt);
        pg.appendChild(svg('rect', { x: px, y: h.y - 20, width: w, height: 28, rx: 8, 'class': 'src-pill-box' }));
        var pt = svg('text', { x: px + w / 2, y: h.y - 1.5, 'text-anchor': 'middle', 'class': 'src-pill-text' }); pt.textContent = lab; pg.appendChild(pt);
        var open = function () { var bk = G.books[r[0]]; if (bk) openSource(bk, r[1], r[2]).then(function (ok) { if (!ok) toast('לא הצלחתי לפתוח את ' + lab + '.'); }); };
        pg.addEventListener('click', open);
        pg.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        pg.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
        g.appendChild(pg);
        px += w + 8;
      });
      hf.appendChild(g);
    });
    L.subs.forEach(function (sb) {
      var t = svg('text', { x: sb.x, y: sb.y, 'class': 'band-group' + (sb.tribe ? ' is-tribe' : ''), 'text-anchor': 'start', direction: 'rtl' });
      var txt;
      if (sb.rest) txt = 'ועוד בתקופה הזאת';
      else if (sb.root != null) txt = G.P[sb.root].name + (sb.kind === 'tea' ? ' ותלמידיו' : sb.kind === 'both' ? ', משפחתו ותלמידיו' : ' ומשפחתו');
      else txt = sb.plain || /^(מאדם|יושבי|בספרי|שאר|חצי)/.test(sb.text) ? sb.text : 'שבט ' + sb.text;
      t.textContent = txt + '  ·  ' + fmt(sb.n);
      hf.appendChild(t);
      if (sb.x0 != null) hf.appendChild(svg('path', { d: 'M' + sb.x0 + ' ' + (sb.y + 10) + ' H' + sb.x, 'class': 'band-group-rule' }));
    });
    el.labels.appendChild(hf);
    // הכרטיסים
    L.nodes.forEach(function (n) {
      if (n.p == null) cullAdd(el.nodes, 'n', [n.x - n.w / 2, n.y - 15, n.x + n.w / 2, n.y + 15], function () { return eraMore(n, H); });
      else cullAdd(el.nodes, 'n', [n.x - n.w / 2 - 40, n.y - H / 2 - 10, n.x + n.w / 2 + 40, n.y + H / 2 + 30], function () { return eraCard(n, H); });
    });
    // מספר הדור, ליד השלשלת
    var seen = {};
    L.nodes.forEach(function (n) {
      if (!n.spine || seen[n.row]) return; seen[n.row] = 1;
      var lb = KDEras.genLabel(ER, n.row); if (!lb) return;
      var row = L.nodes.filter(function (m) { return m.spine && m.row === n.row; });
      var left = Math.min.apply(null, row.map(function (m) { return m.x - m.w / 2; }));
      cullAdd(el.nodes, 'n', [left - 40, n.y - 14, left - 12, n.y + 14], function () {
        var g = svg('g', { 'class': 'gen-badge' });
        var tt = svg('title', {}); tt.textContent = lb.tip; g.appendChild(tt);
        g.appendChild(svg('circle', { cx: left - 26, cy: n.y, r: 14, 'class': 'gen-badge-c' }));
        var t = svg('text', { x: left - 26, y: n.y + 4.5, 'text-anchor': 'middle', 'class': 'gen-badge-t' }); t.textContent = lb.text; g.appendChild(t);
        return g;
      });
    });
    if (keep === 'view') applyView();
    else if (state.erasView && !keep) { state.view.x = state.erasView.x; state.view.y = state.erasView.y; state.view.k = state.erasView.k; fitEras(true); }
    else fitEras(!!keep);
    // האריחים שבמסך נבנים מיד, בלי לחכות לתמונה הבאה (כדי שהמסך לא יהבהב כשפותחים ענף)
    cullNow();
  }
  function shortName(nm, max) { return nm.length > max ? nm.slice(0, max - 1) + '…' : nm; }
  // כרטיס כמו באילן: שם, הקשר העיקרי בשורה השנייה, פס צבע, ושלוש נקודות למקורות
  function eraCard(n, H) {
    var p = G.P[n.p], R = eraRole(n.p);
    var how = ER.how[n.p] || 0, note = ER.notes[n.p];
    var g = svg('g', { 'class': 'node era-card' + (n.spine ? ' is-spine' : '') + (R.kind ? ' k-' + R.kind : '') + (how ? ' is-guess' : ''),
      role: 'group', 'data-p': n.p, 'aria-label': p.name + (R.text ? ', ' + R.text : '') + (n.spine ? ', שלשלת הקבלה' : '') });
    // הכפתור הראשי של הכרטיס. השם המלא בכותרת שלו: כך קורא מסך שומע אותו גם כשהשם שעל הכרטיס מקוצר
    var main = svg('g', { 'class': 'node-main', tabindex: '0', role: 'button' });
    var tip = (how === 1 ? 'התקופה לא כתובה, ונקבעה לפי אחיו או בן זוגו\n' : how === 2 ? 'התקופה לא כתובה, ונקבעה לפי אביו או רבו\n' : '') + (note ? note + '\n' : '') + 'לחיצה פותחת את האילן שלו';
    var tt = svg('title', {}); tt.textContent = p.name + (R.text ? ', ' + R.text : '') + '\n' + tip; main.appendChild(tt);
    var x0 = n.x - n.w / 2, y0 = n.y - H / 2;
    main.appendChild(svg('rect', { x: x0, y: y0, width: n.w, height: H, rx: 8, 'class': 'node-box' }));
    if (R.kind && !n.spine) main.appendChild(svg('rect', { x: x0 + n.w - 5, y: y0 + 9, width: 3, height: H - 18, rx: 1.5, 'class': 'node-accent' }));
    var tx = x0 + n.w - 14, role = shortName(R.text, Math.floor((n.w - 50) / 6.4));
    var name = svg('text', { x: tx, y: n.y + (role ? -3 : 5), 'class': 'node-name', 'text-anchor': 'start', direction: 'rtl', 'aria-hidden': 'true' });
    name.textContent = shortName(p.name, Math.floor((n.w - 50) / 8.4)); main.appendChild(name);
    if (role) { var r = svg('text', { x: tx, y: n.y + 14, 'class': 'node-role', 'text-anchor': 'start', direction: 'rtl', 'aria-hidden': 'true' }); r.textContent = role; main.appendChild(r); }
    g.appendChild(main);
    // שלוש נקודות: כל הקשרים שלו עם המקורות, באותה בועה כמו באילן
    var edges = p.inn.concat(p.out).filter(function (e) { return visibleType(e.t); }).sort(function (a, b) { return order(a) - order(b) || b.n - a.n; });
    if (R.edge && edges.indexOf(R.edge) > 0) { edges.splice(edges.indexOf(R.edge), 1); edges.unshift(R.edge); }
    if (edges.length) {
      var it = { edge: edges[0], extra: edges.slice(1, 60) }, bn = { p: n.p, item: it };
      if (hasDoubt(it)) {
        var bx = x0 + n.w - 4, by = y0 + 4;
        var qg = svg('g', { 'class': 'badge', tabindex: '0', role: 'button', 'aria-label': 'למה יש ספק: ' + p.name });
        qg.appendChild(svg('circle', { cx: bx, cy: by, r: 13, 'class': 'badge-hit' }));
        qg.appendChild(svg('circle', { cx: bx, cy: by, r: 8.5, 'class': 'badge-doubt' }));
        var q = svg('text', { x: bx, y: by + 4, 'text-anchor': 'middle', 'class': 'badge-doubt-text' }); q.textContent = '?'; qg.appendChild(q);
        g.appendChild(qg); bindDoubtTip(qg, bn);
      }
      var dg = svg('g', { 'class': 'dots', tabindex: '0', role: 'button', 'aria-label': 'מקורות: ' + p.name });
      var dx = x0 + 18, dy = n.y;
      dg.appendChild(svg('rect', { x: dx - 13, y: dy - 13, width: 26, height: 26, rx: 13, 'class': 'dots-bg' }));
      [-6, 0, 6].forEach(function (o) { dg.appendChild(svg('circle', { cx: dx + o, cy: dy, r: 1.8, 'class': 'dots-dot' })); });
      g.appendChild(dg); bindBubbleAnchor(dg, bn);
    }
    // כפתור הענף: פתיחה (+ מספר הצאצאים) וסגירה
    if (n.kids && !n.spine) {
      var lab = n.open ? '−' : '+' + fmt(n.kids), pw = Math.max(26, 14 + lab.length * 7.5);
      var tg = svg('g', { 'class': 'era-toggle' + (n.open ? ' is-open' : ''), tabindex: '0', role: 'button', 'data-toggle': n.p,
        'aria-label': (n.open ? 'סגירת הענף של ' : 'פתיחת הענף של ') + p.name + (n.open ? '' : ': ' + n.kids) });
      var tt2 = svg('title', {}); tt2.textContent = n.open ? 'סגירת הענף' : 'פתיחת הענף: ' + fmt(n.kids) + ' צאצאים ותלמידים'; tg.appendChild(tt2);
      tg.appendChild(svg('rect', { x: n.x - pw / 2, y: n.y + H / 2 + 3, width: pw, height: 22, rx: 8, 'class': 'era-toggle-box' }));
      var tl = svg('text', { x: n.x, y: n.y + H / 2 + 18.5, 'text-anchor': 'middle', 'class': 'era-toggle-text' }); tl.textContent = lab; tg.appendChild(tl);
      g.appendChild(tg);
    }
    g.addEventListener('pointerenter', function () { hot(n.p, true); });
    g.addEventListener('pointerleave', function () { hot(n.p, false); });
    return g;
  }
  // "עוד": שאר הבנים או התלמידים
  function eraMore(n, H) {
    var g = svg('g', { 'class': 'more era-more', tabindex: '0', role: 'button', 'data-more': n.more, 'aria-label': 'הצג עוד ' + n.n });
    g.appendChild(svg('rect', { x: n.x - n.w / 2, y: n.y - 15, width: n.w, height: 30, rx: 8, 'class': 'more-box' }));
    var t = svg('text', { x: n.x, y: n.y + 4, 'text-anchor': 'middle', 'class': 'more-text' }); t.textContent = 'עוד ' + fmt(n.n);
    g.appendChild(t);
    return g;
  }
  // פתיחה וסגירה של ענף, בלי שהמסך יקפוץ: הכרטיס נשאר באותו מקום
  function eraToggle(p, kind) {
    var old = ERL && ERL.at[p];
    if (kind === 'more') state.eraMore[p] = true;
    else state.eraOpen[p] = !(ERL && ERL.at[p] && ERL.at[p].open);
    ERL = null; var L = erasLayout(); var now = L.at[p];
    if (old && now) { state.view.x += (old.x - now.x) * state.view.k; state.view.y += (old.y - now.y) * state.view.k; }
    renderEras('view');
  }
  // הגודל שבו עוד נוח לקרוא את השמות. בפתיחה לא מקטינים מתחתיו; "התאמה למסך" מראה את כל הרוחב גם אם האותיות קטנות
  var READ_K = 0.75;
  function fitEras(keepY, overview) {
    var r = el.canvas.getBoundingClientRect();
    var W = r.width || 900;
    var wide = (W - 48) / Math.min(ERL.box.w, 2 * ERL.VIEW_HALF);
    var k = Math.max(overview ? 0.42 : READ_K, Math.min(1, wide));
    var v = state.view, yTop = (0 - v.y) / v.k;
    v.k = k; v.x = W / 2;
    v.y = keepY && isFinite(yTop) ? -yTop * k : 20;
    applyView();
  }
  function scrollToBand(bi) {
    var b = ERL && ERL.boxes.filter(function (x) { return x.band === bi; })[0]; if (!b) return;
    stopGlide();
    var v = state.view, from = v.y, to = 16 - b.top * v.k, t0 = 0;
    if (typeof requestAnimationFrame !== 'function') { v.y = to; applyView(); return; }
    function step(ts) {
      if (!t0) t0 = ts;
      var q = Math.min(1, (ts - t0) / 320), e = 1 - Math.pow(1 - q, 3);
      v.y = from + (to - from) * e; paintView();
      if (q < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var eraNowBand = -2;
  function syncEraNow() {
    if (state.mode !== 'eras' || !ERL) return;
    var H = el.canvas.clientHeight || 600, v = state.view;
    var y = (H * 0.33 - v.y) / v.k, bi = KDEras.bandAt(ERL, y), B = ER.bands[bi];
    el.eraNow.hidden = !B;
    if (bi === eraNowBand) return;
    eraNowBand = bi;
    if (B) el.eraNow.textContent = B.title;
    Array.prototype.forEach.call(el.erasToc.querySelectorAll('.toc-item'), function (b) {
      b.classList.toggle('is-current', +b.getAttribute('data-band') === bi);
    });
  }
  function render(refit) {
    if (state.mode === 'eras') { renderEras(true); return; }
    el.bubble.hidden = true;
    if (state.focus == null) { el.empty.hidden = false; el.focusCard.hidden = true; clear(); state.lastLayout = null; return; }
    el.empty.hidden = true; el.focusCard.hidden = false;
    // מעבר רך בין אילן לאילן
    if (typeof requestAnimationFrame === 'function') { el.svg.classList.add('is-enter'); requestAnimationFrame(function () { requestAnimationFrame(function () { el.svg.classList.remove('is-enter'); }); }); }
    var F = G.P[state.focus];
    var eraText = bandTitle(state.focus) || G.eras[F.era] || '';
    el.focusEra.textContent = eraText;
    el.focusEra.hidden = !eraText;
    el.focusEra.disabled = !ER || bandOf(state.focus) < 0;
    el.focusFacts.innerHTML = '';
    facts(state.focus).forEach(function (t) { var li = document.createElement('li'); li.textContent = t; el.focusFacts.appendChild(li); });
    // מי שנכנס לפי ספר אחד (למשל המפתח של סדר הדורות): כפתור שפותח את המקום בספר
    var solo = (G.data.solo || []).filter(function (x) { return x[0] === state.focus; })[0];
    if (solo && G.books[solo[1]]) {
      var li2 = document.createElement('li'), sbtn = document.createElement('button');
      sbtn.type = 'button'; sbtn.className = 'src-link'; sbtn.textContent = 'פתיחה ב' + G.books[solo[1]].n + ', ' + solo[2];
      sbtn.addEventListener('click', function () { openSource(G.books[solo[1]], solo[2], solo[3]).then(function (ok) { if (!ok) toast('לא מצאתי את "' + G.books[solo[1]].n + '" בספרייה שלך.'); }); });
      li2.appendChild(sbtn); el.focusFacts.appendChild(li2);
    }
    renderTrust(F);
    renderAka(F);
    el.backBtn.disabled = !state.history.length;

    var groups = KG.neighborhood(G, state.focus, { fam: state.show.fam, tea: state.show.tea, quo: state.show.quo, soul: state.show.soul, strict: state.show.strict, depth: state.depth, caps: state.caps });
    var L = KG.layout(G, state.focus, groups, state.caps, function (p, it, key) { return it ? roleLabel({ p: p, item: it, group: key }) : (bandTitle(p) || G.eras[G.P[p].era] || ''); }, state.depth);
    state.lastLayout = L;
    clear();
    var H = L.NODE_H;
    // קשתות
    L.links.forEach(function (lk) {
      var a = lk.from, b = lk.to, e = lk.edge;
      var top = a.y < b.y ? a : b, bot = a.y < b.y ? b : a;
      var d;
      if (a.y === b.y) {
        var sx = a.x < b.x ? a.x + a.w / 2 : a.x - a.w / 2, ex = a.x < b.x ? b.x - b.w / 2 : b.x + b.w / 2;
        d = 'M' + sx + ' ' + a.y + ' L' + ex + ' ' + b.y;
      } else {
        var y1 = top.y + H / 2, y2 = bot.y - H / 2, my = (y1 + y2) / 2;
        d = 'M' + top.x + ' ' + y1 + ' C' + top.x + ' ' + my + ' ' + bot.x + ' ' + my + ' ' + bot.x + ' ' + y2;
      }
      var g = svg('g', { 'class': 'link', 'data-a': e.a, 'data-b': e.b });
      g.appendChild(svg('path', { d: d, 'class': lineClass(e) }));
      el.links.appendChild(g);
    });
    // תוויות קבוצה
    L.labels.forEach(function (lb) {
      var t = svg('text', { x: lb.x, y: lb.y, 'class': 'label', 'text-anchor': lb.anchor === 'end' ? 'end' : 'start', direction: 'rtl' });
      t.textContent = lb.text; el.labels.appendChild(t);
    });
    // צמתים
    L.nodes.forEach(function (n) { el.nodes.appendChild(drawNode(n, H)); });
    // "עוד"
    L.more.forEach(function (m) {
      var g = svg('g', { 'class': 'more', tabindex: '0', role: 'button', 'aria-label': 'הצג עוד ' + m.n });
      var w = 70;
      g.appendChild(svg('rect', { x: m.x - w / 2, y: m.y - 15, width: w, height: 30, rx: 8, 'class': 'more-box' }));
      var t = svg('text', { x: m.x, y: m.y + 4, 'text-anchor': 'middle', 'class': 'more-text' }); t.textContent = 'עוד ' + m.n;
      g.appendChild(t);
      var act = function () { state.caps[m.key] = KG.capOf(m.key, state.caps, state.depth) + 12; render(false); };
      g.addEventListener('click', act);
      g.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); act(); } });
      el.nodes.appendChild(g);
    });
    if (refit) fit(true); else applyView();
  }
  function lineClass(e) {
    var k = KG.kindOfType(e.t);
    if (/u/.test(e.f)) return 'ln ln-' + k + ' ln-user';
    return 'ln ln-' + k + (k !== 'quo' && !KG.isSolid(e) ? ' ln-soft' : '');
  }
  function clear() { CULL = null; el.links.innerHTML = ''; el.labels.innerHTML = ''; el.nodes.innerHTML = ''; }
  function svg(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function drawNode(n, H) {
    var p = G.P[n.p];
    var kind = n.focus ? '' : KG.kindOfType(n.item.edge.t);
    var role = n.focus ? (bandTitle(n.p) || G.eras[p.era] || '') : roleLabel(n);
    var g = svg('g', { 'class': 'node' + (n.focus ? ' is-focus' : '') + (kind ? ' k-' + kind : ''), role: 'group',
      'data-p': n.p, 'aria-label': p.name + (role ? ', ' + role : '') });
    // הכפתור הראשי של הכרטיס (השם). שלוש הנקודות וסימן הספק הם כפתורים לידו, לא בתוכו
    var main = svg('g', { 'class': 'node-main', tabindex: '0', role: 'button' });
    if (n.focus) main.setAttribute('aria-current', 'true');
    var x0 = n.x - n.w / 2, y0 = n.y - H / 2;
    main.appendChild(svg('rect', { x: x0, y: y0, width: n.w, height: H, rx: 8, 'class': 'node-box' }));
    // פס צבע דק בתחילת הצומת: משפחה, רב ותלמיד, נשמה או אמר בשם, כמו במקרא
    if (!n.focus && kind) main.appendChild(svg('rect', { x: x0 + n.w - 5, y: y0 + 9, width: 3, height: H - 18, rx: 1.5, 'class': 'node-accent' }));
    // שם: מימין (RTL), הכפתור משמאל
    var tx = x0 + n.w - 14;
    var name = svg('text', { x: tx, y: n.y + (role ? -3 : 5), 'class': 'node-name', 'text-anchor': 'start', direction: 'rtl' });
    name.textContent = p.name; main.appendChild(name);
    if (role) {
      var r = svg('text', { x: tx, y: n.y + 14, 'class': 'node-role', 'text-anchor': 'start', direction: 'rtl' });
      r.textContent = role; main.appendChild(r);
    }
    g.appendChild(main);
    // סימן ספק
    if (!n.focus && hasDoubt(n.item)) {
      // סימן השאלה פותח את אותה בועה, עם ההסבר למה יש ספק
      var bx = x0 + n.w - 4, by = y0 + 4;
      var qg = svg('g', { 'class': 'badge', tabindex: '0', role: 'button', 'aria-label': 'למה יש ספק: ' + p.name });
      qg.appendChild(svg('circle', { cx: bx, cy: by, r: 13, 'class': 'badge-hit' }));
      qg.appendChild(svg('circle', { cx: bx, cy: by, r: 8.5, 'class': 'badge-doubt' }));
      var q = svg('text', { x: bx, y: by + 4, 'text-anchor': 'middle', 'class': 'badge-doubt-text' }); q.textContent = '?'; qg.appendChild(q);
      g.appendChild(qg);
      bindDoubtTip(qg, n);
    }
    // שלוש נקודות
    var dg = svg('g', { 'class': 'dots', tabindex: '0', role: 'button', 'aria-label': 'מקורות: ' + p.name, 'data-p': n.p });
    var dx = x0 + 18, dy = n.y;
    dg.appendChild(svg('rect', { x: dx - 13, y: dy - 13, width: 26, height: 26, rx: 13, 'class': 'dots-bg' }));
    [-6, 0, 6].forEach(function (o) { dg.appendChild(svg('circle', { cx: dx + o, cy: dy, r: 1.8, 'class': 'dots-dot' })); });
    g.appendChild(dg);
    bindBubbleAnchor(dg, n);

    g.addEventListener('click', function () { if (moved) return; if (!n.focus) setFocus(n.p, true); });
    main.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === main) { e.preventDefault(); if (!n.focus) setFocus(n.p, true); } });
    g.addEventListener('pointerenter', function () { hot(n.p, true); });
    g.addEventListener('pointerleave', function () { hot(n.p, false); });
    return g;
  }
  // שלוש הנקודות וסימן השאלה: מעבר עכבר פותח, לחיצה מצמידה. pointerdown נעצר כדי שהגרירה והלחיצה על הצומת לא יתפסו אותו
  function bindBubbleAnchor(a, n) {
    a.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') openBubbleSoon(n, a); });
    a.addEventListener('mouseenter', function () { if (!bub.anchor || bub.anchor !== a) openBubbleSoon(n, a); });
    a.addEventListener('pointerleave', function () { closeBubbleSoon(); });
    a.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    a.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); openBubble(n, a, true); });
    a.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openBubble(n, a, true); } });
  }
  // סימן השאלה: מעבר עכבר פותח חלון קטן שמסביר את הספק. לחיצה פותחת את כל המקורות
  var tipT = 0;
  function doubtLines(n) {
    var it = n.item, out = [];
    [it.edge].concat(it.extra).forEach(function (e) {
      if (!/d/.test(e.f)) return;
      var why = e.note ? e.note.replace(/^נשאר בספק: /, '') : KG.flagNotes(e).filter(function (x) { return x.kind === 'doubt'; }).map(function (x) { return x.text.replace(/^בספק: /, ''); })[0] || '';
      out.push({ rel: KG.relationText(G, e), why: why });
    });
    return out;
  }
  function showDoubtTip(a, n) {
    var lines = doubtLines(n); if (!lines.length || !el.tip) return;
    el.tip.innerHTML = '';
    var h = document.createElement('p'); h.className = 'tip-title'; h.textContent = 'למה יש ספק'; el.tip.appendChild(h);
    lines.slice(0, 4).forEach(function (l) {
      var r = document.createElement('p'); r.className = 'tip-rel'; r.textContent = l.rel; el.tip.appendChild(r);
      if (l.why) { var w = document.createElement('p'); w.className = 'tip-why'; w.textContent = l.why; el.tip.appendChild(w); }
    });
    var f = document.createElement('p'); f.className = 'tip-foot'; f.textContent = 'לחיצה מראה את כל המקורות'; el.tip.appendChild(f);
    el.tip.hidden = false;
    var r0 = a.getBoundingClientRect(), tw = el.tip.offsetWidth, th = el.tip.offsetHeight, W = window.innerWidth, H = window.innerHeight;
    var x = r0.left + r0.width / 2 - tw / 2, y = r0.top - th - 8;
    if (y < 8) y = r0.bottom + 8;
    x = Math.max(8, Math.min(W - tw - 8, x)); y = Math.max(8, Math.min(H - th - 8, y));
    el.tip.style.left = x + 'px'; el.tip.style.top = y + 'px';
  }
  function hideTip() { clearTimeout(tipT); if (el.tip) el.tip.hidden = true; }
  function bindDoubtTip(a, n) {
    a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'touch') return; clearTimeout(tipT); tipT = setTimeout(function () { showDoubtTip(a, n); }, 120); });
    a.addEventListener('pointerleave', hideTip);
    a.addEventListener('focus', function () { showDoubtTip(a, n); });
    a.addEventListener('blur', hideTip);
    a.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    a.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); hideTip(); openBubble(n, a, true); });
    a.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); hideTip(); openBubble(n, a, true); } else if (e.key === 'Escape') hideTip(); });
  }
  function hot(p, on) {
    if (CULL) CULL.hot = on ? p : (CULL.hot === p ? null : CULL.hot);
    var list = el.links.querySelectorAll('.link[data-a="' + p + '"], .link[data-b="' + p + '"]');
    Array.prototype.forEach.call(list, function (l) { l.classList.toggle('is-hot', on); });
  }
  function hasDoubt(it) { return [it.edge].concat(it.extra).some(function (e) { return /d/.test(e.f); }); }
  // כינוי הצומת: ביחס למוקד בדור הקרוב, וביחס לצומת שהוא יוצא ממנו בדורות הרחוקים
  function roleLabel(n) {
    var it = n.item, e = it.edge, p = n.p;
    var far = /^(up|down)\d/.test(n.group);
    if (far) {
      var other = e.a === p ? e.b : e.a, rs = [];
      [e].concat(it.extra).forEach(function (x) {
        var o = x.a === p ? x.b : x.a; if (o !== other) return;
        if (KG.isSoul(x.t) || rs.length && rs[0].soul) { var f = KG.kinOf(G, x, p); if (!rs.some(function (r) { return r.full === f; })) rs.push({ full: f, soul: true }); return; }
        var w = KG.kinWord(G, x, p); if (!rs.some(function (r) { return r.w === w; })) rs.push({ w: w });
      });
      if (rs.some(function (r) { return r.soul; })) return rs.map(function (r) { return r.full || (r.w + ' של ' + G.P[other].name); }).join(' · ');
      return rs.map(function (r) { return r.w; }).join(' ו') + ' של ' + G.P[other].name;
    }
    var lab = KG.kinWord(G, e, p);
    if (n.group === 'quoted') lab = 'נאמר בשמו ' + e.n + ' פעמים';
    if (n.group === 'quoters') lab = 'מביא בשמו ' + e.n + ' פעמים';
    if ((n.group === 'teachers' || n.group === 'students') && /s/.test(e.f) && !/x/.test(e.f)) lab = 'ישב לפניו';
    if (it.extra.length) {
      // קשר נוסף שאינו אל המוקד (למשל פינחס, תלמידו של משה ובנו של אלעזר) נאמר עם שם האדם השני
      var more = it.extra.map(function (x) {
        if (x.t === T.QUOTE) return 'אמר בשם';
        var o = x.a === p ? x.b : x.a, w = KG.kinWord(G, x, p);
        return !w || o === state.focus ? w : w + ' של ' + G.P[o].name;
      }).filter(Boolean);
      more = more.filter(function (m, i) { return more.indexOf(m) === i && lab.indexOf(m) < 0; });
      if (more.length) lab += ' · ' + more.join(' · ');
    }
    return lab;
  }

  // ---------------------------------------------------------------- הגדלה והזזה
  var moved = false;
  // קטעים שאפשר לקפל בלוח. המצב נשמר לפעם הבאה
  function bindFolds() {
    var KEY = 'kd-folds', saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }
    Array.prototype.forEach.call(document.querySelectorAll('.fold-btn'), function (b) {
      var sec = b.getAttribute('data-fold-target') ? document.getElementById(b.getAttribute('data-fold-target')) : b.closest('.collapsible');
      if (!sec) return;
      var name = b.getAttribute('data-fold-target') || sec.getAttribute('data-fold');
      function set(open) { b.setAttribute('aria-expanded', String(open)); sec.classList.toggle('is-folded', !open); if (sec.id) sec.hidden = !open && !!b.getAttribute('data-fold-target'); }
      set(saved[name] !== false);
      b.addEventListener('click', function () { var open = b.getAttribute('aria-expanded') !== 'true'; set(open); saved[name] = open; save(); });
    });
  }
  function bindCanvas() {
    /*
     * עכבר: גרירה מזיזה. משטח מגע במחשב נייד: שתי אצבעות גוללות (למעלה, למטה ולצדדים),
     * וקירוב או הרחקה של האצבעות מגדילים ומקטינים. הדפדפן שולח את הצביטה כ"גלגלת עם Ctrl",
     * ולכן גם Ctrl עם גלגלת העכבר מגדיל. מסך מגע: אצבע אחת מזיזה, שתי אצבעות מגדילות.
     */
    var drag = null, pts = {}, pinch = null;
    function nPts() { return Object.keys(pts).length; }
    function pinchInfo() {
      var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]];
      return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    el.canvas.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.zoom, .empty, .canvas-top')) return;
      if (e.pointerType === 'touch') {
        pts[e.pointerId] = { x: e.clientX, y: e.clientY };
        if (nPts() === 2) { drag = null; pinch = pinchInfo(); moved = true; closeBubble(true); return; }
      } else if (e.button !== 0) return;
      stopGlide();
      if (nPts() <= 1) { drag = { x: e.clientX, y: e.clientY, vx: state.view.x, vy: state.view.y, id: e.pointerId }; moved = false; }
    });
    window.addEventListener('pointermove', function (e) {
      if (pts[e.pointerId]) pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (pinch && nPts() >= 2) {
        var now = pinchInfo(), r = el.canvas.getBoundingClientRect();
        state.view.x += now.x - pinch.x; state.view.y += now.y - pinch.y;
        zoomAt(now.x - r.left, now.y - r.top, now.d / pinch.d);
        pinch = now; return;
      }
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!moved) { moved = true; el.canvas.classList.add('dragging'); closeBubble(true); hideTip(); }
      state.view.x = drag.vx + dx; state.view.y = drag.vy + dy; applyView();
    });
    function up(e) {
      if (pts[e.pointerId]) { delete pts[e.pointerId]; if (nPts() < 2) pinch = null; }
      if (!drag && !pinch && nPts() === 0) { setTimeout(function () { moved = false; }, 0); }
      if (!drag || e.pointerId !== drag.id) return;
      drag = null; el.canvas.classList.remove('dragging');
      setTimeout(function () { moved = false; }, 0);
    }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    el.canvas.addEventListener('wheel', function (e) {
      if (state.focus == null && state.mode !== 'eras') return;
      e.preventDefault(); hideTip();
      var unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.canvas.clientHeight || 600 : 1;
      var dx = e.deltaX * unit, dy = e.deltaY * unit;
      // גלגלת עכבר קופצת בצעדים גדולים: מחליקים אותה. משטח מגע שולח צעדים קטנים ורציפים: מזיזים מיד
      var notch = e.deltaMode !== 0 || Math.abs(dx) >= 50 || Math.abs(dy) >= 50;
      if (e.ctrlKey || e.metaKey) {
        // צביטה במשטח המגע, או Ctrl עם גלגלת
        var r = el.canvas.getBoundingClientRect();
        var f = notch ? Math.exp(-Math.max(-240, Math.min(240, dy)) * 0.0022) : Math.exp(-Math.max(-60, Math.min(60, dy)) * 0.01);
        zoomAt(e.clientX - r.left, e.clientY - r.top, f, notch);
        return;
      }
      if (e.shiftKey && !dx) { dx = dy; dy = 0; }
      if (notch) panBy(-dx, -dy, true);
      else { stopGlide(); state.view.x -= dx; state.view.y -= dy; applyView(); }
      closeBubble(true);
    }, { passive: false });
    // ספארי ב־Mac שולח את הצביטה כאירועי gesture
    var g0 = null;
    el.canvas.addEventListener('gesturestart', function (e) { e.preventDefault(); g0 = 1; });
    el.canvas.addEventListener('gesturechange', function (e) {
      e.preventDefault(); if (g0 == null) return;
      var r = el.canvas.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, e.scale / g0); g0 = e.scale;
    });
    el.canvas.addEventListener('gestureend', function (e) { e.preventDefault(); g0 = null; });
    el.zoomIn.addEventListener('click', function () { zoomCenter(1.25, true); });
    el.zoomOut.addEventListener('click', function () { zoomCenter(0.8, true); });
    el.zoomFit.addEventListener('click', function () { fit(true, true); });
    if (el.zoomPct) el.zoomPct.addEventListener('click', function () { zoomCenter(1 / (glide.to ? glide.to.k : state.view.k), true); });
    // לחיצה כפולה על מקום ריק: הגדלה סביב הנקודה (עם Shift: הקטנה)
    el.canvas.addEventListener('dblclick', function (e) {
      if (e.target.closest('.node, .zoom, .empty, .eras-all-btn, .src-pill, .dots, .badge')) return;
      var r = el.canvas.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, e.shiftKey ? 0.6 : 1.7, true);
    });
    el.canvas.addEventListener('keydown', function (e) {
      if (e.target !== el.canvas) return;
      var step = 60;
      if (e.key === '+' || e.key === '=') zoomCenter(1.2, true);
      else if (e.key === '-') zoomCenter(0.83, true);
      else if (e.key === 'Home' || e.key === '0') { if (e.key === '0') zoomCenter(1 / state.view.k, true); else fit(true, true); }
      else if (e.key === 'ArrowLeft') { panBy(step, 0, true); }
      else if (e.key === 'ArrowRight') { panBy(-step, 0, true); }
      else if (e.key === 'ArrowUp') { panBy(0, step, true); }
      else if (e.key === 'ArrowDown') { panBy(0, -step, true); }
      else return;
      e.preventDefault();
    });
  }
  function zoomCenter(f, smooth) { var r = el.canvas.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, f, smooth); }
  function zoomAt(px, py, f, smooth) {
    // בהחלקה: מחשבים מהיעד שכבר נקבע, כדי שכמה צעדים רצופים יצטרפו לתנועה אחת
    var v = smooth && glide.to ? glide.to : state.view;
    var k = Math.max(0.12, Math.min(3, v.k * f)); f = k / v.k;
    var to = { x: px - (px - v.x) * f, y: py - (py - v.y) * f, k: k };
    if (smooth) glideTo(to);
    else { stopGlide(); state.view.x = to.x; state.view.y = to.y; state.view.k = to.k; applyView(); }
    if (!el.bubble.hidden) closeBubble(true);
  }
  function panBy(dx, dy, smooth) {
    var v = smooth && glide.to ? glide.to : state.view;
    var to = { x: v.x + dx, y: v.y + dy, k: v.k };
    if (smooth) glideTo(to); else { stopGlide(); state.view.x = to.x; state.view.y = to.y; applyView(); }
  }
  // תנועה רכה אל יעד: בכל תמונה מתקרבים חלק מהדרך, עד שמגיעים
  var glide = { to: null, raf: 0 };
  function glideTo(to) {
    glide.to = to;
    if (typeof requestAnimationFrame !== 'function') { stopGlide(); state.view.x = to.x; state.view.y = to.y; state.view.k = to.k; applyView(); return; }
    if (!glide.raf) glide.raf = requestAnimationFrame(glideStep);
  }
  function glideStep() {
    glide.raf = 0; var t = glide.to; if (!t) return;
    var v = state.view, a = 0.3;
    v.x += (t.x - v.x) * a; v.y += (t.y - v.y) * a; v.k += (t.k - v.k) * a;
    if (Math.abs(t.x - v.x) < 0.5 && Math.abs(t.y - v.y) < 0.5 && Math.abs(t.k - v.k) < 0.001) { v.x = t.x; v.y = t.y; v.k = t.k; glide.to = null; }
    else glide.raf = requestAnimationFrame(glideStep);
    paintView();
  }
  function stopGlide() { if (glide.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(glide.raf); glide.raf = 0; glide.to = null; }
  // overview: הכפתור "התאמה למסך" (או Home) מראה את כל העץ. בפתיחה של אילן מעדיפים גודל שאפשר לקרוא בו
  function fit(resetZoom, overview) {
    if (state.mode === 'eras') { if (ERL) fitEras(true, overview); return; }
    var L = state.lastLayout; if (!L) return;
    var r = el.canvas.getBoundingClientRect();
    var W = r.width || 800, H = r.height || 600, pad = 40;
    var b = L.box;
    var k = Math.min((W - pad * 2) / Math.max(b.w, 1), (H - pad * 2) / Math.max(b.h, 1));
    // בעץ גדול לא מקטינים עד שאי אפשר לקרוא: מתמקדים בדמות שבאמצע, ואפשר לגרור. "התאמה למסך" מראה את כולו
    k = Math.max(overview ? 0.3 : READ_K, Math.min(1.15, k));
    if (!resetZoom) k = Math.min(k, state.view.k);
    state.view.k = k;
    // מה שנכנס כולו ממורכז; מה שלא נכנס ממורכז סביב הדמות שבמוקד (שנמצאת בנקודה 0,0)
    state.view.x = W / 2 - (b.w * k <= W - pad * 2 ? b.x + b.w / 2 : 0) * k;
    state.view.y = H / 2 - (b.h * k <= H - pad * 2 ? b.y + b.h / 2 : 0) * k;
    applyView();
  }
  /*
   * בכל הדורות יש אלפי כרטיסים וקווים (עשרות אלפי רכיבי SVG). הם מחולקים לאריחים, ואריח נבנה רק כשהוא
   * נכנס למסך. אריח שיצא מהמסך מוסתר, ואחרי שהצטברו הרבה אריחים הרחוקים ביותר מוסרים. כך המסך נשאר קל:
   * כמה אלפי רכיבים במקום שבעים אלף, והגלילה וההגדלה חלקות.
   */
  var CULL = null, TILE = 700, TILE_KEEP = 140;
  function cullStart() { CULL = { tiles: [], map: {}, built: 0, stamp: 0, hot: null }; }
  // b: [x0, y0, x1, y1] של הפריט. make: בונה את הרכיב כשצריך אותו
  function cullAdd(layer, which, b, make) {
    // פריט ארוך מאוד (קו שחוצה חצי תקופה) עומד בפני עצמו, כדי שלא ימתח אריח שלם על פני המסך
    var long = b[2] - b[0] > TILE * 2 || b[3] - b[1] > TILE * 2;
    var key = long ? '' : which + Math.floor((b[0] + b[2]) / 2 / TILE) + ',' + Math.floor((b[1] + b[3]) / 2 / TILE);
    var t = key ? CULL.map[key] : null;
    if (!t) {
      t = { layer: layer, items: [], x0: b[0], y0: b[1], x1: b[2], y1: b[3], g: null, on: false, seen: 0 };
      CULL.tiles.push(t); if (key) CULL.map[key] = t;
    } else {
      if (b[0] < t.x0) t.x0 = b[0]; if (b[1] < t.y0) t.y0 = b[1]; if (b[2] > t.x1) t.x1 = b[2]; if (b[3] > t.y1) t.y1 = b[3];
    }
    t.items.push(make);
  }
  function buildTile(t) {
    var g = svg('g', { 'class': 'tile' });
    for (var i = 0; i < t.items.length; i++) g.appendChild(t.items[i]());
    t.g = g; t.layer.appendChild(g); CULL.built++;
  }
  function cullNow() {
    if (!CULL) return;
    var v = state.view, W = el.canvas.clientWidth || 1400, H = el.canvas.clientHeight || 900, m = 320;
    var x0 = (-v.x - m) / v.k, x1 = (W - v.x + m) / v.k, y0 = (-v.y - m) / v.k, y1 = (H - v.y + m) / v.k;
    var all = !!state.eraEager, stamp = ++CULL.stamp, list = CULL.tiles, i, t, on;
    for (i = 0; i < list.length; i++) {
      t = list[i];
      on = all || (t.x1 >= x0 && t.x0 <= x1 && t.y1 >= y0 && t.y0 <= y1);
      if (on) {
        if (!t.g) buildTile(t); else if (!t.on) t.g.style.display = '';
        t.on = true; t.seen = stamp;
      } else if (t.on) { t.on = false; t.g.style.display = 'none'; }
    }
    if (!all && CULL.built > TILE_KEEP * 2) trimTiles();
  }
  // מסירים את האריחים שלא נראו הכי הרבה זמן, עד שנשארים TILE_KEEP. אריח שבמסך לא מוסר לעולם
  function trimTiles() {
    var off = CULL.tiles.filter(function (t) { return t.g && !t.on; }).sort(function (a, b) { return a.seen - b.seen; });
    for (var i = 0; i < off.length && CULL.built > TILE_KEEP; i++) {
      var t = off[i];
      // אריח שהמיקוד של המקלדת בתוכו נשאר, כדי שהמיקוד לא ייעלם
      if (document.activeElement && t.g.contains(document.activeElement)) continue;
      t.layer.removeChild(t.g); t.g = null; CULL.built--;
    }
  }
  // ציור התצוגה: פעם אחת בכל תמונה של המסך, גם כשמגיעים הרבה אירועי גלילה בבת אחת
  var paint = { raf: 0, idle: 0 };
  function applyView() {
    if (typeof requestAnimationFrame !== 'function') { paintView(); return; }
    if (!paint.raf) paint.raf = requestAnimationFrame(function () { paint.raf = 0; paintView(); });
  }
  function paintView() {
    var v = state.view;
    el.viewport.setAttribute('transform', 'translate(' + v.x + ' ' + v.y + ') scale(' + v.k + ')');
    // בזמן תנועה מוותרים על הצללים ועל הדגשת המעבר בעכבר, שמאטים את הציור
    el.canvas.classList.add('is-moving');
    clearTimeout(paint.idle);
    paint.idle = setTimeout(function () { el.canvas.classList.remove('is-moving'); }, 180);
    // רחוק מאוד: האותיות קטנות מכדי לקרוא, ולא מציירים אותן
    el.canvas.classList.toggle('is-far', v.k < 0.3);
    if (el.zoomPct) { var pc = Math.round(v.k * 100) + '%'; if (el.zoomPct.textContent !== pc) { el.zoomPct.textContent = pc; el.zoomPct.setAttribute('aria-label', 'גודל התצוגה ' + pc + '. לחיצה מחזירה לגודל רגיל'); } }
    cullNow();
    if (state.mode === 'eras') syncEraNow();
  }

  // ---------------------------------------------------------------- בועת מקורות
  var bub = { node: null, timerOpen: 0, timerClose: 0, pinned: false };
  function bindBubble() {
    el.bubble.addEventListener('pointerenter', function () { clearTimeout(bub.timerClose); });
    el.bubble.addEventListener('pointerleave', function () { if (!bub.pinned) closeBubbleSoon(); });
    el.bubbleFocus.addEventListener('click', function () { if (bub.node) { var p = bub.node.p; closeBubble(true); setFocus(p, true); } });
    document.addEventListener('pointerdown', function (e) {
      if (!el.bubble.hidden && !el.bubble.contains(e.target) && !e.target.closest('.dots, .badge') && e.target !== el.focusSrcBtn && !el.focusSrcBtn.contains(e.target)) closeBubble(true);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !el.bubble.hidden) { var a = bub.anchor; closeBubble(true); if (a && a.focus) a.focus(); } });
  }
  function openBubbleSoon(n, anchor) {
    clearTimeout(bub.timerClose); clearTimeout(bub.timerOpen);
    bub.timerOpen = setTimeout(function () { openBubble(n, anchor, false); }, 180);
  }
  function closeBubbleSoon() {
    clearTimeout(bub.timerOpen);
    if (bub.pinned) return;
    clearTimeout(bub.timerClose);
    bub.timerClose = setTimeout(function () { closeBubble(false); }, 280);
  }
  function closeBubble(force) {
    clearTimeout(bub.timerOpen); clearTimeout(bub.timerClose);
    if (bub.pinned && !force) return;
    el.bubble.hidden = true; bub.pinned = false;
    if (bub.anchor && bub.anchor.classList) bub.anchor.classList.remove('is-open');
    bub.node = null; bub.anchor = null;
  }
  function openBubble(n, anchor, pin) {
    if (bub.anchor && bub.anchor !== anchor && bub.anchor.classList) bub.anchor.classList.remove('is-open');
    bub.node = n; bub.anchor = anchor; bub.pinned = bub.pinned || !!pin;
    if (anchor.classList) anchor.classList.add('is-open');
    var p = G.P[n.p];
    el.bubbleTitle.textContent = p.name;
    el.bubbleFocus.hidden = !!n.focus;
    el.bubbleBody.innerHTML = '';
    var info = infoBlock(n.p); if (info) el.bubbleBody.appendChild(info);
    var edges = n.focus ? p.inn.concat(p.out) : [n.item.edge].concat(n.item.extra);
    if (n.focus) edges = edges.slice().sort(function (a, b) { return order(a) - order(b) || b.n - a.n; });
    var shown = 0;
    edges.forEach(function (e) {
      if (n.focus && !visibleType(e.t)) return;
      if (n.focus && shown >= 60) return;
      shown++;
      el.bubbleBody.appendChild(relBlock(e));
    });
    if (!shown) { var d = document.createElement('div'); d.className = 'bubble-empty'; d.textContent = 'אין מקורות להצגה.'; el.bubbleBody.appendChild(d); }
    el.bubble.hidden = false;
    placeBubble(anchor);
    el.bubbleBody.scrollTop = 0;
  }
  // כרטיס מידע על הדמות: רק מה שכתוב במקור (תקופה, זמן לפי סדר הדורות, תפקיד ששמו מעיד עליו, ספרים שחיבר)
  var ROLE_RE = /אב"ד|ראש ישיבה|ראש הישיבה|ריש גלותא|ריש מתיבתא|ראש הגולה|ראש סנהדרין|כהן גדול|רב ב|רב הספרדים|דיין|מגיד|מו"צ|נשיא|מלך|הנביא|נביא|שופט|גאון|נגיד/;
  function infoSrcBtn(r, wrap) {
    var bk = G.books[r[0]]; if (!bk) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'src';
    b.textContent = (ONE_BOOK[bk.c] ? '' : bk.n + ' ') + r[1]; b.title = 'פתיחה בספר';
    b.addEventListener('click', function () { b.disabled = true; openSource(bk, r[1], r[2]).then(function (ok) { b.disabled = false; if (!ok) toast('לא מצאתי את "' + bk.n + ' ' + r[1] + '" בספרייה שלך.'); }); });
    wrap.appendChild(b);
  }
  function infoBlock(i) {
    var P = G.P[i], rows = [];
    function row(label, text, refs) { rows.push({ label: label, text: text, refs: refs || [] }); }
    var bt = bandTitle(i) || G.eras[P.era] || '';
    if (bt) row('תקופתו', bt);
    var yr = ER && ER.yearOf ? ER.yearOf[i] : null;
    if (yr == null && G.data.year) { for (var k = 0; k < G.data.year.length; k++) if (G.data.year[k][0] === i) { yr = G.data.year[k][1]; break; } }
    if (yr && window.KDOrder) row('זמנו', 'שנת ' + KDOrder.hebYear(yr) + ' לבריאה, כפי שסדר הדורות מזכיר אותו (בדרך כלל זמן פעילותו)');
    var m = /\(([^()]+)\)\s*$/.exec(P.name);
    if (m) m[1].split(/,\s*/).forEach(function (part) { if (ROLE_RE.test(part) && !/אבי |אביו |בן |בת |חתן|חמיו|אחי |נכד/.test(part)) row('תפקידו', part); });
    var books = {}, bookRows = [];
    var INFO_LABEL = { birth_year: 'לידתו', birth_place: 'מקום לידתו', death_year: 'פטירתו', age: 'ימי חייו', role: 'תפקידו', book: 'חיבר' };
    var INFO_ORD = { birth_year: 1, birth_place: 2, death_year: 3, age: 4, role: 5, book: 6 };
    (G.data.info || []).filter(function (x) { return x[0] === i; }).sort(function (a, b) { return (INFO_ORD[a[1]] || 9) - (INFO_ORD[b[1]] || 9); }).forEach(function (x) {
      if (x[1] === 'book') { books[x[2].replace(/^ספר /, '')] = 1; bookRows.push(x); return; }
      rows.push({ label: INFO_LABEL[x[1]] || 'מידע', text: x[2], refs: [x[3]], quote: x[4], note: x[5] || '' });
    });
    // ספר אחד או שניים: כל ספר בשורה עם לשון המקור. יותר מזה: שורה אחת עם כל הספרים, וכפתור מקור לכל ספר
    if (bookRows.length > 2) rows.push({ label: 'חיבר', text: bookRows.map(function (x) { return x[2]; }).join(', '), refs: bookRows.map(function (x) { return x[3]; }), many: true });
    else bookRows.forEach(function (x) { rows.push({ label: 'חיבר', text: x[2], refs: [x[3]], quote: x[4], note: x[5] || '' }); });
    (P.aka || []).forEach(function (a) {
      if (!/^בעל /.test(a.name)) return;
      var nm = a.name.replace(/^בעל /, '').replace(/^ספר /, '');
      if (books[nm]) return; books[nm] = 1;
      row('חיבר', 'ספר ' + nm, a.refs);
    });
    var solo = (G.data.solo || []).filter(function (x) { return x[0] === i; })[0];
    if (solo && G.books[solo[1]] && solo[4]) row('בלשון ' + G.books[solo[1]].n, '"' + solo[4] + '"', [[solo[1], solo[2], solo[3]]]);
    if (!rows.length) return null;
    var box = document.createElement('section'); box.className = 'info-card';
    var h = document.createElement('h4'); h.className = 'info-title'; h.textContent = 'על הדמות'; box.appendChild(h);
    var dl = document.createElement('dl'); dl.className = 'info-list';
    rows.forEach(function (r) {
      var dt = document.createElement('dt'); dt.textContent = r.label;
      var dd = document.createElement('dd'); var tx = document.createElement('span'); tx.textContent = r.text; dd.appendChild(tx);
      if (r.refs.length) { var w = document.createElement('span'); w.className = 'srcs info-srcs'; r.refs.slice(0, r.many ? 20 : 3).forEach(function (ref) { infoSrcBtn(ref, w); }); dd.appendChild(w); }
      if (r.quote) { var qq = document.createElement('span'); qq.className = 'info-quote'; qq.textContent = 'בלשון המקור: "' + r.quote + '"'; dd.appendChild(qq); }
      if (r.note) { var nn = document.createElement('span'); nn.className = 'info-note'; nn.textContent = r.note; dd.appendChild(nn); }
      dl.appendChild(dt); dl.appendChild(dd);
    });
    box.appendChild(dl);
    return box;
  }
  function visibleType(t) {
    if (t === T.QUOTE) return state.show.quo;
    if (t === T.TEACHER) return state.show.tea;
    if (KG.isSoul(t)) return state.show.soul;
    return state.show.fam;
  }
  function order(e) { return e.t === T.QUOTE ? 99 : KG.isSoul(e.t) ? 50 + e.t : e.t; }
  function placeBubble(anchor) {
    var r = anchor.getBoundingClientRect(), bw = el.bubble.offsetWidth, bh = el.bubble.offsetHeight;
    var W = window.innerWidth, H = window.innerHeight;
    var x = r.left - bw - 8; if (x < 8) x = r.right + 8; if (x + bw > W - 8) x = Math.max(8, W - bw - 8);
    var y = r.top + r.height / 2 - 40; if (y + bh > H - 8) y = H - bh - 8; if (y < 8) y = 8;
    el.bubble.style.left = x + 'px'; el.bubble.style.top = y + 'px';
  }
  var CORPUS_LABEL = { 'שם הגדולים': 'שם הגדולים לחיד"א', 'תנ"ך': 'תנ"ך', 'משנה': 'משנה', 'תוספתא': 'תוספתא', 'מדרש': 'מדרש', 'זוהר': 'זוהר', 'ירושלמי': 'תלמוד ירושלמי', 'בבלי': 'תלמוד בבלי', 'ראשונים': 'ראשונים',
    'רמב"ם': 'רמב"ם', 'שער הגלגולים': 'שער הגלגולים', 'סדר הדורות': 'סדר הדורות', 'אגרת רב שרירא': 'אגרת רב שרירא גאון',
    'קורא הדורות': 'קורא הדורות', 'סדר עולם': 'סדר עולם רבה', 'סדר עולם זוטא': 'סדר עולם זוטא', 'שבחי הבעש"ט': 'שבחי הבעש"ט', 'ילקוט יוסף': 'ילקוט יוסף', 'השינויים שלי': 'השינויים שלי',
    'ראשונים על התנ"ך': 'ראשונים על התנ"ך', 'ראשונים על המשנה': 'ראשונים על המשנה', 'ראשונים על התלמוד': 'ראשונים על התלמוד', 'אחרונים על התלמוד': 'אחרונים על התלמוד', 'מפרשי המדרש': 'מפרשי המדרש', 'אחרונים על המשנה': 'אחרונים על המשנה', 'שו"ת ראשונים': 'שו"ת ראשונים', 'שו"ת אחרונים': 'שו"ת אחרונים', 'אחרונים על התנ"ך': 'אחרונים על התנ"ך', 'תשובות הגאונים': 'תשובות הגאונים', 'חיי מוהר"ן': 'חיי מוהר"ן', 'ספרי החיד"א': 'ספרי החיד"א' };
  // ספרים שכל הקבוצה שלהם היא ספר אחד: על הכפתור מופיע רק המקום
  var ONE_BOOK = { 'סדר עולם': 1, 'סדר עולם זוטא': 1, 'סדר הדורות': 1, 'שער הגלגולים': 1, 'אגרת רב שרירא': 1, 'קורא הדורות': 1, 'שבחי הבעש"ט': 1, 'ילקוט יוסף': 1 };
  function relBlock(e) {
    var box = document.createElement('section'); box.className = 'rel rel-' + KG.kindOfType(e.t);
    var h = document.createElement('p'); h.className = 'rel-text'; h.textContent = KG.relationText(G, e); box.appendChild(h);
    if (e.note) {
      var res = document.createElement('p'); res.className = 'rel-res ' + (/^הוכרע/.test(e.note) ? 'is-ok' : 'is-doubt'); res.textContent = e.note; box.appendChild(res);
    }
    var notes = document.createElement('div'); notes.className = 'rel-notes';
    KG.flagNotes(e).forEach(function (nt) { var d = document.createElement('span'); d.className = 'note ' + nt.kind; d.textContent = nt.text; notes.appendChild(d); });
    box.appendChild(notes);
    // המקורות כבר ממוינים לפי סדר הספרים: תנ"ך, משנה, תוספתא, מדרש, ירושלמי, בבלי, אגרת רב שרירא, ראשונים, רמב"ם, שער הגלגולים, סדר הדורות, קורא הדורות ואילך
    var lastCorpus = null, wrap = null;
    e.refs.forEach(function (r) {
      var bk = G.books[r[0]];
      if (bk.c !== lastCorpus) {
        lastCorpus = bk.c;
        var grp = document.createElement('div'); grp.className = 'src-group';
        var cl = document.createElement('div'); cl.className = 'src-corpus'; cl.textContent = CORPUS_LABEL[bk.c] || bk.c; grp.appendChild(cl);
        wrap = document.createElement('div'); wrap.className = 'srcs'; grp.appendChild(wrap); box.appendChild(grp);
      }
      if (bk.c === MY_CORPUS) {
        var mine = document.createElement('span'); mine.className = 'src-mine'; mine.textContent = r[1] === 'בלי מקור' ? 'הוספת את זה בעצמך, בלי מקור' : 'הוספת את זה בעצמך. מקור: ' + r[1];
        wrap.appendChild(mine); return;
      }
      var b = document.createElement('button'); b.type = 'button'; b.className = 'src';
      b.textContent = (ONE_BOOK[bk.c] ? '' : bk.n + ' ') + r[1];
      b.title = 'פתיחה בספר';
      b.addEventListener('click', function () {
        b.disabled = true;
        openSource(bk, r[1], r[2]).then(function (ok) {
          b.disabled = false;
          if (!ok) toast('לא מצאתי את "' + bk.n + ' ' + r[1] + '" בספרייה שלך.');
        });
      });
      wrap.appendChild(b);
      if (r[3]) { var nt = document.createElement('span'); nt.className = 'src-note'; nt.textContent = r[3]; wrap.appendChild(nt); }
    });
    if (e.n > e.refs.length && !/u/.test(e.f)) {
      var m = document.createElement('div'); m.className = 'src-more'; m.textContent = 'ועוד ' + fmt(e.n - e.refs.length) + ' מקומות';
      box.appendChild(m);
    }
    var fx = document.createElement('button'); fx.type = 'button'; fx.className = 'link-btn fix-btn'; fx.textContent = 'דיווח על טעות בקשר הזה';
    fx.addEventListener('click', function () {
      closeBubble(true);
      openFixDlg({ about: KG.relationText(G, e), refs: refsText(e) });
    });
    box.appendChild(fx);
    if (optOfEdge(e, e.a) != null) {
      var dl = document.createElement('button'); dl.type = 'button'; dl.className = 'link-btn fix-btn'; dl.textContent = 'מחיקת הקשר הזה מהאילן';
      dl.addEventListener('click', function () { closeBubble(true); deleteRel(e); });
      box.appendChild(dl);
    }
    return box;
  }

  // ---------------------------------------------------------------- תיקונים
  /*
   * תיקון נשמר אצל המשתמש (storage, מפתח corrections). השליחה פותחת בדפדפן דף "בעיה חדשה" בגיטהב
   * עם התיקונים כבר כתובים בו, והמשתמש לוחץ שם על השליחה. אין בתוסף שום סיסמה או אסימון.
   */
  var VERSION = '1.5.21';
  var DEFAULT_REPO = 'elicohen8565-hue/kishrei-dorot';
  var MAX_URL = 7000;
  var fixes = { items: [], repo: DEFAULT_REPO };
  function refsText(e) {
    return e.refs.slice(0, 4).map(function (r) { var bk = G.books[r[0]]; return bk.c === MY_CORPUS ? 'שינוי שלך' : bk.n + ' ' + r[1]; }).join('; ') + (e.n > 4 ? ' ועוד' : '');
  }
  function bindFixes() {
    el.fixPersonBtn.addEventListener('click', function () {
      if (state.focus == null) return;
      var p = G.P[state.focus];
      openFixDlg({ about: 'על ' + p.name + (G.eras[p.era] ? ' (' + G.eras[p.era] + ')' : ''), refs: '' });
    });
    el.fixCancel.addEventListener('click', closeFixDlg);
    bindDlg(el.fixDlg, closeFixDlg);
    el.fixForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = el.fixText.value.trim();
      if (!text) { el.fixText.focus(); return; }
      fixes.items.push({ about: el.fixDlg.getAttribute('data-about') || '', refs: el.fixDlg.getAttribute('data-refs') || '',
        text: text, src: el.fixSrc.value.trim(), date: new Date().toISOString().slice(0, 10), sent: '' });
      saveFixes(); renderFixes(); closeFixDlg();
      if (!state.side) setSide(true);
      toast('התיקון נשמר. אפשר לשלוח אותו לגיטהב מהלוח שבצד.');
    });
    el.fixRepo.addEventListener('change', function () { fixes.repo = el.fixRepo.value.trim(); saveFixes(); });
    el.fixSend.addEventListener('click', sendFixes);
    el.fixReport.addEventListener('click', reportFixes);
    renderFixes();
    return call('storage.get', { key: 'corrections' }).then(function (s) {
      var v = s && (s.value !== undefined ? s.value : s);
      if (v && typeof v === 'object' && Array.isArray(v.items)) {
        fixes.items = v.items.filter(function (x) { return x && typeof x.text === 'string'; });
        if (typeof v.repo === 'string' && v.repo) fixes.repo = v.repo;
      }
      if (fixes.items.some(function (x) { return x.kind === 'edit'; })) rebuild();
      renderFixes();
      remindPending();
    });
  }
  function saveFixes() { call('storage.set', { key: 'corrections', value: { items: fixes.items, repo: fixes.repo } }); }
  var fixReturn = null;
  function openFixDlg(ctx) {
    fixReturn = document.activeElement;
    el.fixDlg.setAttribute('data-about', ctx.about || '');
    el.fixDlg.setAttribute('data-refs', ctx.refs || '');
    el.fixAbout.textContent = ctx.about + (ctx.refs ? '\n' + 'מקורות: ' + ctx.refs : '');
    el.fixText.value = ''; el.fixSrc.value = '';
    showDlg(el.fixDlg);
    el.fixText.focus();
  }
  function closeFixDlg() {
    hideDlg(el.fixDlg);
    if (fixReturn && fixReturn.focus && document.contains(fixReturn)) fixReturn.focus();
    fixReturn = null;
  }
  function renderFixes() {
    var pend = fixes.items.filter(function (x) { return !x.sent; }).length;
    el.fixCount.textContent = fixes.items.length ? '(' + fmt(fixes.items.length) + ')' : '';
    el.fixEmpty.hidden = fixes.items.length > 0;
    el.fixList.innerHTML = '';
    fixes.items.forEach(function (x, i) {
      var li = document.createElement('li'); li.className = 'fix-item' + (x.sent ? ' is-sent' : '');
      var isEdit = x.kind === 'edit';
      var a = document.createElement('p'); a.className = 'fix-about'; a.textContent = isEdit ? x.about : 'דיווח על טעות: ' + (x.about || 'כללי'); li.appendChild(a);
      var t = document.createElement('p'); t.className = 'fix-text'; t.textContent = x.text; li.appendChild(t);
      var st = document.createElement('span'); st.className = 'fix-state'; st.textContent = stateText(x); li.appendChild(st);
      var lbl = isEdit ? 'ביטול השינוי' : 'מחיקת הדיווח';
      var del = document.createElement('button'); del.type = 'button'; del.className = 'icon-btn fix-del'; del.title = lbl; del.setAttribute('aria-label', lbl);
      del.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
      del.addEventListener('click', function () {
        fixes.items.splice(i, 1); saveFixes();
        if (isEdit) { rebuild(); toast('השינוי בוטל, והאילן חזר למה שהיה.'); }
        renderFixes();
      });
      li.appendChild(del);
      el.fixList.appendChild(li);
    });
    if (document.activeElement !== el.fixRepo) el.fixRepo.value = fixes.repo || '';
    el.fixSend.disabled = !pend;
    el.fixSend.textContent = pend ? 'שליחה לגיטהב (' + fmt(pend) + ')' : 'שליחה לגיטהב';
    el.fixReport.disabled = !pend;
    el.fixReport.textContent = pend ? 'שליחת הדיווח (' + fmt(pend) + ')' : 'שליחת הדיווח';
  }
  function stateText(x) {
    if (x.via === 'queued') return 'שמור בתור הדיווחים של אוצריא, ויישלח לבד כשיהיה חיבור (' + x.sent + ')';
    if (x.via === 'report') return 'נשלח ' + x.sent;
    if (x.sent) return 'נפתח בגיטהב ' + x.sent;
    return x.kind === 'edit' ? 'השינוי פעיל אצלך, וממתין לשליחה' : 'ממתין לשליחה';
  }
  function issueUrl(repo, list) {
    var title = list.length === 1 ? 'תיקון בקשרי דורות: ' + (list[0].about || 'כללי').slice(0, 70) : 'תיקונים בקשרי דורות (' + list.length + ')';
    var body = 'נשלח מהתוסף "קשרי דורות" לאוצריא, גרסה ' + VERSION + '.\n';
    list.forEach(function (x, i) {
      if (x.kind === 'edit') {
        body += '\n### ' + (i + 1) + '. ' + x.about + '\n- ' + x.text + '\n';
        if (x.refs) body += '- **המקורות שהיו בתוסף:** ' + x.refs + '\n';
        if (x.src) body += '- **מקור:** ' + x.src + '\n';
        return;
      }
      body += '\n### ' + (i + 1) + '. ' + (x.about || 'כללי') + '\n';
      if (x.refs) body += '- **מקורות בתוסף:** ' + x.refs + '\n';
      body += '- **מה לא נכון:** ' + x.text.replace(/\s*\n\s*/g, ' ') + '\n';
      if (x.src) body += '- **מקור לתיקון:** ' + x.src + '\n';
    });
    return 'https://github.com/' + repo + '/issues/new?title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
  }
  function sendFixes() {
    var pend = fixes.items.filter(function (x) { return !x.sent; });
    if (!pend.length) return;
    var repo = el.fixRepo.value.trim();
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) { toast('שם המאגר צריך להיות בצורה: שם-משתמש/שם-מאגר'); el.fixRepo.focus(); return; }
    fixes.repo = repo; saveFixes();
    el.fixSend.disabled = true;
    call('app.getConnectivity', { forceRefresh: true }).then(function (c) {
      if (c && c.isOnline === false) {
        renderFixes();
        toast(c.isOfflineMode ? 'אוצריא מוגדרת כרגע בלי אינטרנט. התיקונים שמורים, ואפשר לשלוח אותם כשיהיה חיבור.' : 'אין חיבור לאינטרנט כרגע. התיקונים שמורים, ואפשר לשלוח אותם כשיהיה חיבור.');
        return;
      }
      var batch = [], url = null;
      for (var i = 0; i < pend.length; i++) {
        var tryB = batch.concat([pend[i]]), u = issueUrl(repo, tryB);
        if (u.length > MAX_URL && batch.length) break;
        batch = tryB; url = u;
      }
      return call('app.openUrl', { url: url }).then(function (ok) {
        if (ok === true) {
          var d = new Date().toISOString().slice(0, 10);
          batch.forEach(function (x) { x.sent = d; });
          saveFixes(); renderFixes();
          var left = pend.length - batch.length;
          toast('נפתח דף בגיטהב עם ' + (batch.length === 1 ? 'התיקון' : fmt(batch.length) + ' תיקונים') + '. כדי שיישלח, לוחצים שם על Submit new issue.' + (left ? ' נשארו ' + fmt(left) + ', ולחיצה נוספת תשלח גם אותם.' : ''));
        } else {
          renderFixes();
          toast(ok === false ? 'הפתיחה בוטלה. התיקונים נשארו שמורים.' : 'לא הצלחתי לפתוח את גיטהב. התיקונים נשארו שמורים.');
        }
      });
    });
  }

  // ---------------------------------------------------------------- עריכת האילן
  /*
   * שינויים של המשתמש (הוספה, מחיקה ושינוי של אנשים וקשרים) נשמרים אצלו, באותה רשימה של הדיווחים
   * (storage, מפתח corrections, kind: 'edit'). הנתונים המקוריים לא משתנים: בכל טעינה השינויים מוחלים
   * מחדש על עותק, ומחיקת שינוי מהרשימה מחזירה את האילן למה שהיה.
   */
  var MY_CORPUS = 'השינויים שלי';
  var REL_OPTS = [
    { v: 'parentOf', label: 'אביו או אמו' }, { v: 'childOf', label: 'בנו או בתו' }, { v: 'sibling', label: 'אחיו או אחותו' },
    { v: 'spouse', label: 'בן או בת זוג' }, { v: 'teacher', label: 'רבו' }, { v: 'student', label: 'תלמידו' }
  ];
  function applyEdits(data, items) {
    var ed = items.filter(function (x) { return x.kind === 'edit'; });
    if (!ed.length) return data;
    var persons = data.persons.map(function (p) { return p.slice(); });
    var edges = data.edges.slice();
    var books = data.books.concat([{ c: MY_CORPUS, n: 'שינוי שלך', q: '' }]);
    var MYB = books.length - 1, NOERA = data.eras.length - 1;
    var idx = {}; persons.forEach(function (p, i) { idx[p[0]] = i; });
    var dead = {};
    function pid(name, fem) {
      if (idx[name] == null) { persons.push([name, NOERA].concat(fem ? [1] : [])); idx[name] = persons.length - 1; }
      return idx[name];
    }
    function same(e, t, a, b) { return e[0] === t && ((e[1] === a && e[2] === b) || ((t === T.SIBLING || t === T.SPOUSE) && e[1] === b && e[2] === a)); }
    function drop(t, a, b) { var A = idx[a], B = idx[b]; if (A == null || B == null) return; edges = edges.filter(function (e) { return !same(e, t, A, B); }); }
    function add(t, a, b, fa, fb, src) {
      var A = pid(a, fa), B = pid(b, fb); if (A === B) return;
      edges = edges.filter(function (e) { return !same(e, t, A, B); });
      edges.push([t, A, B, 'u', 1, [[MYB, src || 'בלי מקור', '']]]);
    }
    ed.forEach(function (x) {
      var i;
      switch (x.op) {
        case 'addPerson': pid(x.name, x.fem); break;
        case 'renamePerson':
          i = idx[x.from]; if (i == null || idx[x.to] != null) break;
          persons[i][0] = x.to; delete idx[x.from]; idx[x.to] = i; break;
        case 'delPerson': i = idx[x.name]; if (i != null) { dead[i] = 1; delete idx[x.name]; } break;
        case 'delRel': drop(x.t, x.a, x.b); break;
        case 'addRel': add(x.t, x.a, x.b, x.fa, x.fb, x.src); break;
        case 'changeRel': drop(x.t, x.a, x.b); add(x.t2, x.a2, x.b2, false, false, x.src); break;
      }
    });
    // הוצאת מי שנמחק, ומספור מחדש
    var map = {}, outP = [];
    persons.forEach(function (p, i) { if (!dead[i]) { map[i] = outP.length; outP.push(p); } });
    var outE = [];
    edges.forEach(function (e) {
      if (map[e[1]] == null || map[e[2]] == null) return;
      var n = e.slice(); n[1] = map[e[1]]; n[2] = map[e[2]]; outE.push(n);
    });
    return { v: data.v, persons: outP, eras: data.eras, types: data.types, books: books, edges: outE };
  }
  function rebuild() {
    var fname = state.focus != null && G.P[state.focus] ? G.P[state.focus].name : null;
    var hist = state.history.map(function (i) { return G.P[i] && G.P[i].name; });
    G = KG.build(applyEdits(BASE, fixes.items));
    if (window.KDEras) { ER = window.KDEras.build(G); ERL = null; ROLE = {}; }
    if (window.__kd) window.__kd.G = G;
    state.history = hist.map(byName).filter(function (i) { return i != null; });
    var f = fname != null ? byName(fname) : null;
    state.focus = f; state.caps = {};
    fillNames();
    render(false);
  }
  // אחרי שינוי שם: הדמות במוקד מקבלת את השם החדש
  function rebuildKeep(newName) {
    rebuild();
    if (newName != null) { var f = byName(newName); if (f != null && f !== state.focus) { state.focus = f; render(true); } }
    save();
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function pushEdit(x) {
    x.kind = 'edit'; x.date = today(); x.sent = '';
    fixes.items.push(x); saveFixes();
  }
  function personText(name) { var i = byName(name); var p = i != null ? G.P[i] : null; return name + (p && G.eras[p.era] ? ' (' + G.eras[p.era] + ')' : ''); }
  // משפט ברור על קשר בין שני שמות, לפני שהוא קיים באילן
  function relSentence(t, a, b) {
    switch (t) {
      case T.PARENT: return a + ' הוא אביו או אמו של ' + b;
      case T.SIBLING: return a + ' ו' + b + ' אחים';
      case T.SPOUSE: return a + ' ו' + b + ' בני זוג';
      case T.TEACHER: return a + ' הוא רבו של ' + b;
      default: return a + ' ו' + b;
    }
  }
  function relFromOpt(opt, me, other, meFem) {
    switch (opt) {
      case 'parentOf': return { t: T.PARENT, a: other, b: me };
      case 'childOf': return { t: T.PARENT, a: me, b: other };
      case 'sibling': return { t: T.SIBLING, a: me, b: other };
      case 'spouse': return meFem ? { t: T.SPOUSE, a: other, b: me } : { t: T.SPOUSE, a: me, b: other };
      case 'teacher': return { t: T.TEACHER, a: other, b: me };
      case 'student': return { t: T.TEACHER, a: me, b: other };
    }
    return null;
  }
  function optOfEdge(e, me) {
    if (e.t === T.PARENT) return e.b === me ? 'parentOf' : 'childOf';
    if (e.t === T.TEACHER) return e.b === me ? 'teacher' : 'student';
    if (e.t === T.SIBLING) return 'sibling';
    if (e.t === T.SPOUSE) return 'spouse';
    return null;
  }
  var editReturn = null, delArmed = false;
  function bindEdits() {
    el.editPersonBtn.addEventListener('click', function () { if (state.focus != null) openEditDlg(); });
    el.addPersonBtn.addEventListener('click', function () { openEditDlg(true); });
    el.editClose.addEventListener('click', closeEditDlg);
    bindDlg(el.editDlg, closeEditDlg);
    el.editRelType = makePick(REL_OPTS, 'מי הוא');
    el.editRelType.id = 'editRelType';
    el.editRelTypeBox.appendChild(el.editRelType);
    bindNameSuggest(el.editRelName, el.editRelSuggest);
    el.editRename.addEventListener('click', function () {
      var F = G.P[state.focus], to = el.editName.value.replace(/\s+/g, ' ').trim();
      if (!to || to === F.name) { el.editName.focus(); return; }
      if (byName(to) != null) { toast('כבר יש באילן מישהו בשם "' + to + '". אפשר להוסיף תוספת שמבדילה, למשל "בן ..."'); el.editName.focus(); return; }
      pushEdit({ op: 'renamePerson', from: F.name, to: to, about: 'תיקון שם', text: 'השם "' + F.name + '" צריך להיות "' + to + '"' });
      rebuildKeep(to); renderFixes(); fillEditDlg();
      toast('השם עודכן אצלך.');
    });
    el.editRelAdd.addEventListener('click', function () {
      var F = G.P[state.focus], other = el.editRelName.value.replace(/\s+/g, ' ').trim();
      if (!other) { el.editRelName.focus(); return; }
      if (other === F.name) { toast('אי אפשר לקשר אדם לעצמו.'); return; }
      var isNew = byName(other) == null, fem = el.editRelFem.checked;
      var r = relFromOpt(el.editRelType.value, F.name, other, F.fem);
      var src = el.editRelSrc.value.trim();
      pushEdit({ op: 'addRel', t: r.t, a: r.a, b: r.b, fa: r.a === other ? fem : false, fb: r.b === other ? fem : false, src: src,
        about: 'הוספת קשר', text: relSentence(r.t, r.a, r.b) + (isNew ? '. "' + other + '" נוסף לאילן כאדם חדש' : '') });
      rebuildKeep(F.name); renderFixes();
      el.editRelName.value = ''; el.editRelSrc.value = ''; el.editRelFem.checked = false;
      fillEditDlg();
      toast('הקשר נוסף אצלך.');
    });
    el.editRelName.addEventListener('input', function () { el.editRelFem.parentNode.hidden = byName(el.editRelName.value.trim()) != null; });
    el.editDelPerson.addEventListener('click', function () {
      var F = G.P[state.focus];
      if (!delArmed) { delArmed = true; el.editDelPerson.textContent = 'לחיצה נוספת תמחק את "' + F.name + '"'; return; }
      var n = F.inn.length + F.out.length;
      pushEdit({ op: 'delPerson', name: F.name, about: 'מחיקת אדם', text: '"' + personText(F.name) + '" נמחק מהאילן, עם ' + (n === 1 ? 'קשר אחד' : fmt(n) + ' קשרים') });
      closeEditDlg(); state.focus = null; rebuild(); save(); renderFixes();
      toast('"' + F.name + '" נמחק אצלך. אפשר לבטל את זה ברשימת השינויים שבצד.');
    });
    el.editNewAdd.addEventListener('click', function () {
      var name = el.editNewName.value.replace(/\s+/g, ' ').trim();
      if (!name) { el.editNewName.focus(); return; }
      if (byName(name) != null) { toast('כבר יש באילן מישהו בשם "' + name + '".'); return; }
      pushEdit({ op: 'addPerson', name: name, fem: el.editNewFem.checked, about: 'הוספת אדם', text: '"' + name + '" נוסף לאילן' + (el.editNewFem.checked ? ' (אישה)' : '') });
      rebuild(); renderFixes();
      el.editNewName.value = ''; el.editNewFem.checked = false;
      setFocus(byName(name), true);
      openEditDlg();
      toast('"' + name + '" נוסף. עכשיו אפשר להוסיף לו קשרים.');
    });
  }
  function fillNames() { /* רשימת השמות נבנית עכשיו תוך כדי הקלדה (bindNameSuggest) */ }
  function openEditDlg(isNew) {
    editReturn = document.activeElement; delArmed = false;
    closeBubble(true);
    el.editNewBox.hidden = !isNew; el.editMain.hidden = !!isNew || state.focus == null;
    fillEditDlg();
    showDlg(el.editDlg);
    (isNew ? el.editNewName : el.editName).focus();
  }
  function closeEditDlg() {
    hideDlg(el.editDlg);
    if (editReturn && editReturn.focus && document.contains(editReturn)) editReturn.focus();
    editReturn = null;
  }
  function fillEditDlg() {
    delArmed = false;
    if (state.focus == null || !el.editNewBox.hidden) { el.editTitle.textContent = 'הוספת אדם חדש'; return; }
    var F = G.P[state.focus];
    el.editTitle.textContent = 'עריכת ' + F.name;
    el.editName.value = F.name;
    el.editDelPerson.textContent = 'מחיקת "' + F.name + '" מהאילן';
    el.editRelFem.parentNode.hidden = false;
    el.editRels.innerHTML = '';
    var list = F.inn.concat(F.out).filter(function (e) { return optOfEdge(e, F.i) != null; });
    if (!list.length) { var li0 = document.createElement('li'); li0.className = 'edit-none'; li0.textContent = 'עוד אין קשרי משפחה או רבנות.'; el.editRels.appendChild(li0); }
    list.forEach(function (e) {
      var other = e.a === F.i ? e.b : e.a, O = G.P[other];
      var li = document.createElement('li'); li.className = 'edit-rel';
      var nm = document.createElement('span'); nm.className = 'edit-rel-name'; nm.textContent = O.name; li.appendChild(nm);
      var sel = makePick(REL_OPTS, 'הקשר של ' + O.name);
      sel.value = optOfEdge(e, F.i);
      sel.addEventListener('change', function () {
        var r = relFromOpt(sel.value, F.name, O.name, F.fem);
        pushEdit({ op: 'changeRel', t: e.t, a: G.P[e.a].name, b: G.P[e.b].name, t2: r.t, a2: r.a, b2: r.b, refs: refsText(e),
          about: 'שינוי קשר', text: 'במקום "' + KG.relationText(G, e) + '" צריך להיות: ' + relSentence(r.t, r.a, r.b) });
        rebuildKeep(F.name); renderFixes(); fillEditDlg();
        toast('הקשר שונה אצלך.');
      });
      li.appendChild(sel);
      var del = document.createElement('button'); del.type = 'button'; del.className = 'btn btn-ghost btn-sm'; del.textContent = 'מחיקה';
      del.setAttribute('aria-label', 'מחיקת הקשר עם ' + O.name);
      del.addEventListener('click', function () { deleteRel(e); fillEditDlg(); });
      li.appendChild(del);
      el.editRels.appendChild(li);
    });
  }
  // ---------------------------------------------------------------- חלונות ורשימות בחירה
  // <dialog> של הדפדפן: המיקוד נשאר בתוך החלון, Escape סוגר, ומה שמאחוריו לא לחיץ
  function dlgOpen(d) { return !!d && d.hasAttribute('open'); }
  function showDlg(d) { if (dlgOpen(d)) return; if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
  function hideDlg(d) { if (!dlgOpen(d)) return; if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); }
  function bindDlg(d, close) {
    // לחיצה על הרקע הכהה שמסביב סוגרת (הרקע הוא ה-dialog עצמו; התוכן יושב ב-dlg-in)
    d.addEventListener('pointerdown', function (e) { if (e.target === d) close(); });
    // Escape: הדפדפן שולח cancel. סוגרים בדרך שלנו, כדי שהמיקוד יחזור למקום שממנו נפתח החלון
    d.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); close(); } });
  }
  // מקום לרשימה צפה, מתחת לשדה או לכפתור שפתח אותה (ומעליו כשאין מקום למטה). position: fixed, כדי שגלילה פנימית לא תחתוך אותה
  function placePop(pop, anchor) {
    if (!anchor.getBoundingClientRect) return;
    var r = anchor.getBoundingClientRect(), vh = window.innerHeight || 700, vw = window.innerWidth || 1000;
    // בתוך <dialog> פתוח, fixed נמדד מהחלון כולו (ה-dialog בשכבה העליונה ואין לו transform)
    var below = vh - r.bottom - 8, above = r.top - 8, h = Math.min(pop.scrollHeight || 240, 320);
    var up = below < Math.min(h, 160) && above > below;
    pop.style.position = 'fixed';
    pop.style.insetInlineStart = 'auto'; pop.style.insetInlineEnd = 'auto';
    pop.style.left = Math.max(8, Math.min(r.left, vw - r.width - 8)) + 'px';
    pop.style.width = r.width + 'px';
    pop.style.maxHeight = Math.max(120, Math.min(320, up ? above : below)) + 'px';
    if (up) { pop.style.top = 'auto'; pop.style.bottom = (vh - r.top + 4) + 'px'; }
    else { pop.style.bottom = 'auto'; pop.style.top = (r.bottom + 4) + 'px'; }
  }
  /*
   * רשימת בחירה בתוך הדף, במקום select של הדפדפן (שהחלון שלו לא נראה כמו אוצריא). מתנהגת כמו select:
   * יש לה value, והיא שולחת change. מקלדת: חצים, Home ו-End, Enter או רווח לבחירה, Escape לסגירה, ואות קופצת לפריט.
   */
  var pickSeq = 0;
  function makePick(opts, label) {
    var box = document.createElement('div'); box.className = 'pick';
    var id = 'pick' + (++pickSeq);
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pick-btn';
    btn.setAttribute('role', 'combobox'); btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', id);
    var txt = document.createElement('span'); txt.className = 'pick-text'; btn.appendChild(txt);
    var ch = svg('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', 'class': 'pick-ic' });
    ch.appendChild(svg('path', { d: 'm6 9 6 6 6-6' })); btn.appendChild(ch);
    var list = document.createElement('ul'); list.className = 'pick-list'; list.id = id; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', label || ''); list.hidden = true;
    var value = opts.length ? opts[0].v : '', active = 0, typed = '', typedT = 0;
    opts.forEach(function (o, i) {
      var li = document.createElement('li'); li.setAttribute('role', 'option'); li.id = id + '-' + i; li.textContent = o.label;
      li.addEventListener('pointerdown', function (e) { e.preventDefault(); });
      li.addEventListener('click', function () { choose(i, true); close(true); });
      li.addEventListener('pointermove', function () { if (active !== i) setActive(i); });
      list.appendChild(li);
    });
    function indexOf(v) { for (var i = 0; i < opts.length; i++) if (opts[i].v === v) return i; return -1; }
    function sync() {
      var i = indexOf(value), lab = i >= 0 ? opts[i].label : '';
      txt.textContent = lab;
      btn.setAttribute('aria-label', (label ? label + ': ' : '') + lab);
      Array.prototype.forEach.call(list.children, function (li, k) { li.setAttribute('aria-selected', String(k === i)); });
    }
    function setActive(i) {
      active = Math.max(0, Math.min(opts.length - 1, i));
      Array.prototype.forEach.call(list.children, function (li, k) { li.classList.toggle('is-active', k === active); });
      btn.setAttribute('aria-activedescendant', id + '-' + active);
      var cur = list.children[active]; if (cur && cur.scrollIntoView && !list.hidden) cur.scrollIntoView({ block: 'nearest' });
    }
    function open() {
      if (!list.hidden) return;
      list.hidden = false; btn.setAttribute('aria-expanded', 'true'); placePop(list, btn);
      setActive(Math.max(0, indexOf(value)));
    }
    function close(focus) {
      if (list.hidden) return;
      list.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.removeAttribute('aria-activedescendant');
      if (focus) btn.focus();
    }
    function choose(i, fire) {
      if (i < 0 || i >= opts.length) return;
      var was = value; value = opts[i].v; sync();
      if (fire && was !== value) box.dispatchEvent(new Event('change', { bubbles: true }));
    }
    btn.addEventListener('click', function () { if (list.hidden) open(); else close(false); });
    btn.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); if (list.hidden) open(); else setActive(active + (k === 'ArrowDown' ? 1 : -1)); }
      else if (k === 'Home' && !list.hidden) { e.preventDefault(); setActive(0); }
      else if (k === 'End' && !list.hidden) { e.preventDefault(); setActive(opts.length - 1); }
      else if ((k === 'Enter' || k === ' ') && !list.hidden) { e.preventDefault(); choose(active, true); close(true); }
      else if (k === 'Escape' && !list.hidden) { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (k === 'Tab') close(false);
      else if (k.length === 1 && k !== ' ') {
        // אות: קופצים לפריט שמתחיל בה (כמה אותיות ברצף מצטרפות)
        clearTimeout(typedT); typed += k; typedT = setTimeout(function () { typed = ''; }, 700);
        for (var i = 0; i < opts.length; i++) if (opts[i].label.indexOf(typed) === 0) { if (list.hidden) choose(i, true); else setActive(i); break; }
      }
    });
    btn.addEventListener('blur', function () { close(false); });
    box.appendChild(btn); box.appendChild(list);
    Object.defineProperty(box, 'value', { get: function () { return value; }, set: function (v) { if (indexOf(v) >= 0) { value = v; sync(); } } });
    sync();
    return box;
  }
  // הצעות לשם תוך כדי הקלדה (במקום datalist של הדפדפן): אותו חיפוש כמו בלוח, כולל שמות נוספים
  function bindNameSuggest(input, list) {
    var items = [], active = -1;
    function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; }
    function mark() {
      Array.prototype.forEach.call(list.children, function (li, i) { li.setAttribute('aria-selected', String(i === active)); });
      if (active >= 0) { input.setAttribute('aria-activedescendant', list.children[active].id); if (list.children[active].scrollIntoView) list.children[active].scrollIntoView({ block: 'nearest' }); }
      else input.removeAttribute('aria-activedescendant');
    }
    var skip = false;
    // אחרי בחירה מודיעים לשאר הדף שהשם השתנה, בלי לפתוח שוב את ההצעות
    function take(name) { input.value = name; close(); skip = true; try { input.dispatchEvent(new Event('input', { bubbles: true })); } finally { skip = false; } }
    function render() {
      var q = input.value;
      items = KG.norm(q) ? KG.search(G, q, 8).filter(function (p) { return state.focus == null || p.i !== state.focus; }) : [];
      list.innerHTML = '';
      // שם שכבר נבחר בדיוק: אין מה להציע
      if (!items.length || (items.length === 1 && items[0].name === q.trim())) { close(); return; }
      items.forEach(function (p, i) {
        var li = document.createElement('li'); li.setAttribute('role', 'option'); li.id = list.id + '-' + i; li.setAttribute('aria-selected', 'false');
        var a = document.createElement('span'); a.className = 's-name'; a.textContent = p.name;
        var b = document.createElement('span'); b.className = 's-meta'; b.textContent = [bandTitle(p.i) || G.eras[p.era], p.deg + ' קשרים'].filter(Boolean).join(' · ');
        li.appendChild(a); li.appendChild(b);
        li.addEventListener('pointerdown', function (e) { e.preventDefault(); take(p.name); });
        list.appendChild(li);
      });
      active = -1; list.hidden = false; input.setAttribute('aria-expanded', 'true'); placePop(list, input);
    }
    input.addEventListener('input', function () { if (!skip) render(); });
    input.addEventListener('keydown', function (e) {
      if (list.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % items.length; mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + items.length) % items.length; mark(); }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); take(items[active].name); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    });
    input.addEventListener('blur', close);
  }

  function deleteRel(e) {
    var keep = state.focus != null ? G.P[state.focus].name : null;
    pushEdit({ op: 'delRel', t: e.t, a: G.P[e.a].name, b: G.P[e.b].name, refs: /u/.test(e.f) ? '' : refsText(e),
      about: 'מחיקת קשר', text: 'הקשר "' + KG.relationText(G, e) + '" לא נכון, ונמחק' });
    rebuildKeep(keep); renderFixes();
    toast('הקשר נמחק אצלך. אפשר לבטל את זה ברשימת השינויים שבצד.');
  }

  // ---------------------------------------------------------------- שליחת הדיווח דרך אוצריא
  /*
   * feedback.report שולח את הדיווח לאתר אוצריא, והאתר מעביר אותו למפתח התוסף. כשאין חיבור אוצריא
   * שומרת אותו בתור משלה ושולחת לבד כשיש חיבור (ואפשר גם לשלוח משם בסקריפט ממחשב מחובר).
   */
  var REPORT_MAX = 4800;
  function reportText(list, part, parts) {
    var head = 'דיווח מהתוסף "קשרי דורות" לאוצריא, גרסה ' + VERSION + (parts > 1 ? ' (חלק ' + part + ' מתוך ' + parts + ')' : '') + '\n' +
      'מספר הפריטים: ' + list.length + '\n';
    return head + list.map(function (x, i) {
      var t = '\n' + (i + 1) + '. ' + (x.kind === 'edit' ? x.about : 'דיווח על טעות') + ' (' + x.date + ')\n';
      if (x.kind === 'edit') {
        t += '   ' + x.text + '\n';
        if (x.src) t += '   מקור: ' + x.src + '\n';
        if (x.refs) t += '   המקורות שהיו בתוסף: ' + x.refs + '\n';
      } else {
        t += '   על: ' + (x.about || 'כללי') + '\n';
        if (x.refs) t += '   המקורות שבתוסף: ' + x.refs + '\n';
        t += '   מה לא נכון: ' + x.text.replace(/\s*\n\s*/g, ' ') + '\n';
        if (x.src) t += '   מקור לתיקון: ' + x.src + '\n';
      }
      return t;
    }).join('');
  }
  function splitReports(pend) {
    var out = [], cur = [];
    pend.forEach(function (x) {
      if (cur.length && reportText(cur.concat([x]), 9, 9).length > REPORT_MAX) { out.push(cur); cur = []; }
      cur.push(x);
    });
    if (cur.length) out.push(cur);
    return out;
  }
  function reportFixes() {
    var pend = fixes.items.filter(function (x) { return !x.sent; });
    if (!pend.length) return;
    var parts = splitReports(pend);
    el.fixReport.disabled = true;
    var i = 0, nSent = 0, nQueued = 0;
    function next() {
      if (i >= parts.length) return done();
      var list = parts[i];
      return callRaw('feedback.report', { details: reportText(list, i + 1, parts.length), reportType: 'content' }).then(function (r) {
        if (!r || !r.success) {
          var code = r && r.error && r.error.code;
          renderFixes();
          toast(code === 'error.unknown_method' ? 'בגרסת אוצריא שלך אין עוד שליחת דיווחים מתוספים. אפשר לשלוח לגיטהב, או לעדכן את אוצריא.' :
            'השליחה לא הצליחה. הדיווח נשאר שמור, ואפשר לנסות שוב או לשלוח לגיטהב.');
          return 'stop';
        }
        if (r.data === 'cancelled') { renderFixes(); toast('השליחה בוטלה. הדיווח נשאר שמור.'); return 'stop'; }
        var d = today();
        list.forEach(function (x) { x.sent = d; x.via = r.data === 'queued' ? 'queued' : 'report'; });
        if (r.data === 'queued') nQueued += list.length; else nSent += list.length;
        saveFixes(); i++;
        return next();
      });
    }
    function done() {
      renderFixes();
      if (nQueued && !nSent) toast('אין חיבור כרגע, ולכן אוצריא שמרה את הדיווח בתור שלה. הוא יישלח לבד כשיהיה חיבור.');
      else toast('הדיווח נשלח' + (nQueued ? ', וחלק ממנו שמור בתור של אוצריא עד שיהיה חיבור' : '') + '. תודה!');
    }
    return next();
  }
  // כשיש דיווחים שממתינים ויש חיבור, מזכירים פעם אחת שאפשר לשלוח
  function remindPending() {
    var pend = fixes.items.filter(function (x) { return !x.sent; }).length;
    if (!pend) return;
    call('app.getConnectivity', {}).then(function (c) {
      if (c && c.isOnline) toast('יש ' + (pend === 1 ? 'דיווח אחד שממתין' : fmt(pend) + ' דיווחים שממתינים') + ' לשליחה, ויש חיבור. אפשר לשלוח מהלוח שבצד.');
    });
  }

  // ---------------------------------------------------------------- פתיחת מקור
  /*
   * open (המקום לפתיחה) יכול לכלול "#N": מספר שורות אחרי הכותרת שנמצאה בתוכן העניינים.
   * למשל "פרק לו#3" בשער הגלגולים: פסקה 3 אחרי "פרק לו"; "#10" בהקדמת הרמב"ם: שורה 10 בספר.
   */
  var tocCache = {};
  var GV = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ל': 30, 'מ': 40, 'נ': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'צ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
  function gnum(x) { var n = 0; String(x || '').split('').forEach(function (c) { n += GV[c] || 0; }); return n; }
  function nm(s) { return String(s || '').replace(/<[^>]+>/g, '').replace(/[\u0591-\u05C7]/g, '').replace(/[״"׳'`,.:;\-–()]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function splitOpen(open) { var m = /^(.*?)(?:#(\d+))?$/.exec(open || ''); return { place: m[1], off: m[2] ? +m[2] : 0 }; }
  function isTalmudPage(bk) { return bk.c === 'בבלי' || bk.c === 'ראשונים'; }
  function refQuery(bk, disp, open) {
    var o = splitOpen(open).place;
    switch (bk.c) {
      case 'בבלי': case 'ראשונים': { var m = /^(\S+?)([.:])$/.exec(o); return bk.q + ' ' + (m ? m[1] + (m[2] === '.' ? ' א' : ' ב') : o); }
      case 'ירושלמי': return 'ירושלמי ' + bk.n + ' ' + o;
      case 'משנה': return 'משנה ' + bk.n + ' ' + o;
      case 'תוספתא': return 'תוספתא ' + bk.n + ' ' + o;
      case 'תנ"ך': return bk.n + ' ' + o.replace(':', ' ');
      case 'מדרש': return bk.n + ' ' + o.replace(/,/g, ' ');
      default: return null; // שער הגלגולים, הרמב"ם, סדר הדורות והזוהר נפתחים לפי תוכן העניינים, במקום המדויק
    }
  }
  function titleOk(bk, title) {
    var t = nm(title), want = nm(bk.q);
    if (t === want) return 3;
    if (bk.c === 'בבלי') return (t === nm(bk.n) || t === nm('תלמוד בבלי ' + bk.n)) ? 2 : 0;
    if (bk.c === 'זוהר') return /(^| )(זוהר|זהר)( |$)/.test(t) && !/ על |חדש|תיקוני|הרקיע/.test(' ' + t + ' ') ? 1 : 0;
    if (t.indexOf(want) >= 0 && !/ על /.test(' ' + t + ' ')) return 1;
    return 0;
  }
  function openSource(bk, disp, open) {
    var q = refQuery(bk, disp, open);
    var tryResolve = q ? call('library.resolveRef', { ref: q, limit: 8 }) : Promise.resolve(null);
    return tryResolve.then(function (hits) {
      var best = null, bs = 0;
      (Array.isArray(hits) ? hits : []).forEach(function (h) { var s = titleOk(bk, h.title); if (s > bs) { bs = s; best = h; } });
      if (best) {
        var args = best.bookUid ? { bookUid: best.bookUid, index: best.index } : { bookId: best.bookId, index: best.index };
        return call('reader.openBook', args).then(function (ok) { return ok ? true : openByToc(bk, disp, open); });
      }
      return openByToc(bk, disp, open);
    });
  }
  function findBook(bk) {
    var queries = bk.c === 'זוהר' ? [bk.q, 'זוהר', 'זהר'] : [bk.q];
    function attempt(i) {
      if (i >= queries.length) return Promise.resolve(null);
      return call('library.findBooks', { query: queries[i], limit: 15 }).then(function (list) {
        var best = null, bs = 0;
        (Array.isArray(list) ? list : []).forEach(function (b) { var s = titleOk(bk, b.title); if (s > bs) { bs = s; best = b; } });
        return best || attempt(i + 1);
      });
    }
    return attempt(0);
  }
  function tocOf(book) {
    var key = book.bookUid || book.bookId;
    if (tocCache[key]) return Promise.resolve(tocCache[key]);
    var args = book.bookUid ? { bookUid: book.bookUid } : { bookId: book.bookId };
    return call('library.getBookToc', args).then(function (t) { tocCache[key] = Array.isArray(t) ? t : []; return tocCache[key]; });
  }
  function flatToc(toc) {
    var out = [];
    (function walk(list) { (list || []).forEach(function (x) { out.push(x); if (x.children) walk(x.children); }); })(toc);
    return out;
  }
  // כותרת שמתאימה לתווית אחת: "ח", "פרשה ח", "פרק ח", "סימן ח", "נח"...
  function labelMatch(text, lab) {
    var t = nm(text), L = nm(lab);
    if (!L) return false;
    if (t === L) return true;
    var words = ['פרשה', 'פרשת', 'פרק', 'סימן', 'פסקא', 'פיסקא', 'פסקה', 'אות', 'מזמור', 'הקדמה', 'שער', 'ענין', 'פתיחתא'];
    for (var i = 0; i < words.length; i++) if (t === words[i] + ' ' + L) return true;
    return t.indexOf(L + ' ') === 0 && L.length > 2;
  }
  // מחזיר {index, exact}: exact=false כשנמצא רק הפרק ולא המקום עצמו
  function tocIndex(bk, toc, open) {
    var F = flatToc(toc), i, o = splitOpen(open), place = o.place;
    function res(ix, exact) { return ix == null ? null : { index: ix + o.off, exact: exact }; }
    if (!place) return res(F.length ? Math.min(F[0].index, 0) : 0, true);
    if (isTalmudPage(bk)) {
      var m = /^(\S+?)([.:])$/.exec(place); if (!m) return null;
      var daf = m[1], amud = m[2] === '.' ? 'א' : 'ב';
      for (i = 0; i < F.length; i++) {
        var raw = String(F[i].text || '').replace(/<[^>]+>/g, '').replace(/[\u0591-\u05C7]/g, '').replace(/\s+/g, ' ').trim();
        if (raw === 'דף ' + daf + m[2] || raw === daf + m[2]) return res(F[i].index, true);
      }
      var pats = ['דף ' + daf + ' ' + amud, daf + ' ' + amud, 'דף ' + daf + ' ע' + amud, daf + ' ע' + amud];
      for (i = 0; i < F.length; i++) if (pats.indexOf(nm(F[i].text)) >= 0) return res(F[i].index, true);
      // כשאין עמוד ב' בתוכן העניינים, הכותרת "דף X" היא עמוד א'
      if (amud === 'א') for (i = 0; i < F.length; i++) { var t = nm(F[i].text); if (t === 'דף ' + daf || t === daf) return res(F[i].index, true); }
      return null;
    }
    if (bk.c === 'מדרש' || bk.c === 'זוהר' || bk.c === 'שער הגלגולים' || bk.c === 'סדר הדורות') {
      // כל תווית מחפשים אחרי מה שנמצא בתווית הקודמת
      var labs = place.split(/,\s*/), from = 0, found = null, all = true;
      for (var k = 0; k < labs.length; k++) {
        var hit = -1;
        for (i = from; i < F.length; i++) if (labelMatch(F[i].text, labs[k])) { hit = i; break; }
        if (hit < 0) { all = false; break; }
        found = F[hit].index; from = hit + 1;
      }
      return found == null ? null : res(found, all);
    }
    // תנ"ך, משנה, תוספתא, ירושלמי: פרק, ובתוכו הלכה/משנה/פסוק. כשאין כותרת לכל משנה או פסוק, כל אחד הוא שורה אחרי כותרת הפרק
    var nums = place.match(/(?:פרק|הלכה|משנה)\s+(\S+)/g) || [];
    var parts = nums.map(function (x) { return x.split(/\s+/)[1]; });
    if (!parts.length && place.indexOf(':') > 0) parts = place.split(':');
    var chap = parts[0], sub = parts[1];
    var ci = -1;
    for (i = 0; i < F.length; i++) { var tt = nm(F[i].text); if (tt === 'פרק ' + chap || tt === chap || tt.indexOf('פרק ' + chap + ' ') === 0) { ci = i; break; } }
    if (ci < 0) return null;
    if (sub) {
      for (var j = ci + 1; j < F.length; j++) {
        var s2 = nm(F[j].text);
        if (/^פרק /.test(s2)) break;
        if (s2 === sub || s2 === 'הלכה ' + sub || s2 === 'משנה ' + sub || s2 === 'פסוק ' + sub) return res(F[j].index, true);
      }
      if (bk.c !== 'ירושלמי') return res(F[ci].index + gnum(sub), true);
      return res(F[ci].index, false);
    }
    return res(F[ci].index, true);
  }
  function openByToc(bk, disp, open) {
    return findBook(bk).then(function (book) {
      if (!book) return false;
      return tocOf(book).then(function (toc) {
        var r = tocIndex(bk, toc, open);
        var ident = book.bookUid ? { bookUid: book.bookUid } : { bookId: book.bookId };
        if (r) return call('reader.openBook', Object.assign({ index: r.index }, ident)).then(function (ok) {
          if (ok && !r.exact) toast('הספר נפתח בפרק. המקום: ' + disp);
          return !!ok;
        });
        if (bk.c === 'בבלי' || bk.c === 'ראשונים' || bk.c === 'משנה' || bk.c === 'תוספתא' || bk.c === 'ירושלמי' || bk.c === 'תנ"ך') {
          return call('reader.openBookAtRef', Object.assign({ ref: splitOpen(open).place, index: 0 }, ident)).then(function (ok) { return !!ok; });
        }
        return call('reader.openBook', Object.assign({ index: 0 }, ident)).then(function (ok) {
          if (ok) toast('הספר נפתח בתחילתו. המקום: ' + disp);
          return !!ok;
        });
      });
    });
  }

  var toastTimer = 0;
  function toast(text) {
    el.toast.textContent = text; el.toast.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.toast.hidden = true; }, 4200);
  }

  window.__kd = { state: state, setFocus: setFocus, G: G, applyEdits: applyEdits, reportText: reportText, openSource: openSource, refQuery: refQuery, tocIndex: tocIndex, render: render, erasLayout: function () { return erasLayout(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
