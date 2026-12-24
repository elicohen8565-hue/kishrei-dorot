/* קשרי דורות — לוגיקה טהורה: אינדקס, שכנים, פריסה. בלי DOM, כדי שאפשר לבדוק אותה. */
(function (root) {
  'use strict';

  var TYPE = { PARENT: 0, TEACHER: 1, QUOTE: 2, SIBLING: 3, INLAW: 4, UNCLE: 5, SPOUSE: 6, GILGUL: 7, IBBUR: 8, NITZOTZ: 9, SHORESH: 10 };
  function isSoul(t) { return t >= TYPE.GILGUL; }
  function isFam(t) { return t === TYPE.PARENT || t === TYPE.SIBLING || t === TYPE.INLAW || t === TYPE.UNCLE || t === TYPE.SPOUSE; }
  function kindOfType(t) { return t === TYPE.QUOTE ? 'quo' : t === TYPE.TEACHER ? 'tea' : isSoul(t) ? 'soul' : 'fam'; }

  // ---------------------------------------------------------------- טקסט
  function norm(s) {
    return String(s || '')
      .replace(/[\u0591-\u05C7]/g, '')
      .replace(/[״"׳'`()\-–,.]/g, ' ')
      .replace(/\bר\s/g, 'רבי ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // ---------------------------------------------------------------- אינדקס
  function build(data) {
    var P = data.persons.map(function (p, i) {
      return { i: i, name: p[0], era: p[1], fem: p[2] === 1, key: norm(p[0]), out: [], inn: [], deg: 0, aka: [] };
    });
    // שמות נוספים לאותו אדם, לפי הראשונים והאחרונים, עם המקורות
    (data.aka || []).forEach(function (a) {
      var p = P[a[0]]; if (!p) return;
      p.aka.push({ name: a[1], key: norm(a[1]), refs: a[2] || [], note: a[3] || '' });
    });
    var E = data.edges.map(function (e, k) {
      var edge = { k: k, t: e[0], a: e[1], b: e[2], f: e[3], n: e[4], refs: e[5], note: e[6] || '' };
      P[e[1]].out.push(edge); P[e[2]].inn.push(edge);
      P[e[1]].deg += 1; P[e[2]].deg += 1;
      return edge;
    });
    return { P: P, E: E, books: data.books, eras: data.eras, data: data };
  }

  // ---------------------------------------------------------------- חיפוש
  var lastHits = [];
  function aliasHit(p) { for (var i = 0; i < lastHits.length; i++) if (lastHits[i].p === p) return lastHits[i].alias; return null; }
  function search(G, q, limit) {
    q = norm(q);
    if (!q) return [];
    var words = q.split(' ');
    var res = [];
    function scoreOf(k) {
      if (k === q) return 1000;
      if (k.indexOf(q) === 0) return 600;
      if ((' ' + k).indexOf(' ' + q) >= 0) return 400;
      if (words.every(function (w) { return k.indexOf(w) >= 0; })) return 200;
      return 0;
    }
    G.P.forEach(function (p) {
      var k = p.key, score = scoreOf(k), alias = null;
      // שם נוסף (למשל עמינדב שהוא יצהר) נמצא גם הוא, מעט אחרי השם עצמו
      p.aka.forEach(function (a) { var s = scoreOf(a.key); if (s && s - 50 > score) { score = s - 50; alias = a.name; } });
      if (!score) return;
      score += Math.min(p.deg, 150) - (alias ? alias.length : k.length) * 0.5;
      res.push({ p: p, s: score, alias: alias });
    });
    res.sort(function (a, b) { return b.s - a.s; });
    lastHits = res.slice(0, limit || 12);
    return lastHits.map(function (r) { return r.p; });
  }

  // ---------------------------------------------------------------- שכנים
  /*
   * קבוצות: לכל קבוצה מפתח, שורה, כותרת, ורשימת {p, edge, via, extra}.
   * via הוא הצומת בשורה הקרובה יותר למוקד שאליו הקשת מתחברת.
   * שורות ±1 הן הדור הקרוב; משם והלאה (שני דורות או עץ מלא) כל שורה היא דור נוסף.
   */
  var NEAR = [
    { key: 'parents', row: -1, title: 'הורים' },
    { key: 'teachers', row: -1, title: 'רבותיו' },
    { key: 'soulFrom', row: -1, title: 'שורש נשמתו וגלגוליו הקודמים' },
    { key: 'uncles', row: -1, title: 'אחי אמו' },
    { key: 'quoted', row: -1, title: 'אומר בשמם' },
    { key: 'inlawsUp', row: -1, title: 'חותנים' },
    { key: 'siblings', row: 0, side: 1, title: 'אחים' },
    { key: 'spouses', row: 0, side: -1, title: 'בני זוג' },
    { key: 'children', row: 1, title: 'בנים ובנות' },
    { key: 'inlawsDown', row: 1, title: 'חתנים וכלות' },
    { key: 'students', row: 1, title: 'תלמידים' },
    { key: 'soulTo', row: 1, title: 'גלגוליו הבאים' },
    { key: 'nephews', row: 1, title: 'בני אחותו' },
    { key: 'quoters', row: 1, title: 'אומרים בשמו' }
  ];
  var DEPTH_ALL = 9;
  var MAX_LEVELS = 1000;

  function rank(edge) {
    // מפורש קודם, ואחר כך לפי מספר המקורות
    var w = /x/.test(edge.f) ? 2000 : /h/.test(edge.f) ? 1500 : 0;
    return w + edge.n;
  }
  function capOf(key, caps, depth) {
    if (caps && caps[key]) return caps[key];
    // עץ מלא: בלי שום חיתוך, כל מי שמגיעים אליו מוצג
    if (depth >= DEPTH_ALL) return Infinity;
    if (key === 'quoted' || key === 'quoters') return 6;
    if (key === 'siblings' || key === 'spouses' || key === 'inlawsUp' || key === 'inlawsDown') return 4;
    if (/^(up|down)\d/.test(key)) return 13;
    if (key === 'children') return 13;
    return 8;
  }
  function levelTitle(dir, L) {
    if (dir < 0) return L === 2 ? 'דור שלפני כן' : L + ' דורות לפני';
    return L === 2 ? 'דור שאחרי כן' : L + ' דורות אחרי';
  }
  function soulTitle(dir, L) {
    if (dir < 0) return L === 2 ? 'גלגול שלפני כן' : L + ' גלגולים לפני';
    return L === 2 ? 'גלגול שאחרי כן' : L + ' גלגולים אחרי';
  }
  // אילו קשתות ממשיכות את האילן למעלה ולמטה (לא שמועות)
  // "רק מה שכתוב במפורש": בלי קשר שנלמד מצורת השם, בלי "ישב לפניו" ובלי קשר בספק
  function strictOk(e) { return /u/.test(e.f) || !(/d/.test(e.f) || (/[ns]/.test(e.f) && !/[xh]/.test(e.f))); }
  function climbs(e, show) {
    if (show.strict && !strictOk(e)) return false;
    return (e.t === TYPE.PARENT && show.fam) || (e.t === TYPE.TEACHER && show.tea) || (isSoul(e.t) && show.soul);
  }

  function neighborhood(G, focus, opts) {
    opts = opts || {};
    var show = { fam: opts.fam !== false, tea: opts.tea !== false, quo: opts.quo !== false, soul: opts.soul !== false, strict: !!opts.strict };
    var depth = opts.depth || 1;
    var caps = opts.caps || {};
    var F = G.P[focus];
    var g = {};
    NEAR.forEach(function (d) { g[d.key] = []; });
    var where = {}; where[focus] = 'focus';
    function findItem(p) { var k = where[p]; if (!k || k === 'focus') return null; for (var i = 0; i < g[k].length; i++) if (g[k][i].p === p) return g[k][i]; return null; }
    function add(key, p, edge, via) {
      if (where[p] != null) {
        // אותו אדם בשתי קבוצות (למשל אביו וגם רבו): נשאר בקבוצה הראשונה, והקשת נוספת אליו
        var it = findItem(p);
        if (it && it.edge !== edge && it.extra.indexOf(edge) < 0) it.extra.push(edge);
        return null;
      }
      where[p] = key;
      var item = { p: p, edge: edge, via: via, extra: [] };
      g[key].push(item);
      return item;
    }
    var outs = F.out.slice().sort(function (a, b) { return rank(b) - rank(a); });
    var ins = F.inn.slice().sort(function (a, b) { return rank(b) - rank(a); });
    // קודם משפחה ורבנות, אחר כך גלגולים, ורק בסוף שמועות, כדי שמי שהוא גם אב וגם מוסר יופיע כאב
    var ORDER = [TYPE.PARENT, TYPE.SPOUSE, TYPE.TEACHER, TYPE.SIBLING, TYPE.INLAW, TYPE.UNCLE, TYPE.GILGUL, TYPE.IBBUR, TYPE.NITZOTZ, TYPE.SHORESH, TYPE.QUOTE];
    ORDER.forEach(function (t) {
      ins.forEach(function (e) {
        if (e.t !== t || (show.strict && !strictOk(e))) return;
        if (t === TYPE.PARENT && show.fam) add('parents', e.a, e, focus);
        else if (t === TYPE.SPOUSE && show.fam) add('spouses', e.a, e, focus);
        else if (t === TYPE.TEACHER && show.tea) add('teachers', e.a, e, focus);
        else if (t === TYPE.QUOTE && show.quo) add('quoted', e.a, e, focus);
        else if (t === TYPE.SIBLING && show.fam) add('siblings', e.a, e, focus);
        else if (t === TYPE.INLAW && show.fam) add('inlawsUp', e.a, e, focus);
        else if (t === TYPE.UNCLE && show.fam) add('uncles', e.a, e, focus);
        else if (isSoul(t) && show.soul) add('soulFrom', e.a, e, focus);
      });
      outs.forEach(function (e) {
        if (e.t !== t || (show.strict && !strictOk(e))) return;
        if (t === TYPE.PARENT && show.fam) add('children', e.b, e, focus);
        else if (t === TYPE.SPOUSE && show.fam) add('spouses', e.b, e, focus);
        else if (t === TYPE.TEACHER && show.tea) add('students', e.b, e, focus);
        else if (t === TYPE.QUOTE && show.quo) add('quoters', e.b, e, focus);
        else if (t === TYPE.SIBLING && show.fam) add('siblings', e.b, e, focus);
        else if (t === TYPE.INLAW && show.fam) add('inlawsDown', e.b, e, focus);
        else if (t === TYPE.UNCLE && show.fam) add('nephews', e.b, e, focus);
        else if (isSoul(t) && show.soul) add('soulTo', e.b, e, focus);
      });
    });
    // חותן עומד מעל בן הזוג שהוא אביו, וחתן או כלה מתחת לילד שהם בני זוגו; הקו נמשך אליהם ולא אל המוקד
    function hang(key, near, kind) {
      g[key].forEach(function (it) {
        var P = G.P[it.p], cand = kind === TYPE.PARENT ? P.out : P.out.concat(P.inn);
        for (var i = 0; i < cand.length; i++) {
          var e = cand[i]; if (e.t !== kind) continue;
          var o = e.a === it.p ? e.b : e.a;
          if (where[o] !== near) continue;
          it.extra.push(e);
          if (kind === TYPE.PARENT) { it.via = o; it.noLine = true; }
          return;
        }
      });
    }
    hang('inlawsUp', 'spouses', TYPE.PARENT);
    hang('inlawsDown', 'children', TYPE.SPOUSE);
    var out = NEAR.filter(function (d) { return g[d.key].length; }).map(function (d) {
      return { key: d.key, row: d.row, side: d.side || 0, title: d.title, items: g[d.key] };
    });
    if (depth >= 2) {
      var maxL = depth >= DEPTH_ALL ? MAX_LEVELS : depth;
      [-1, 1].forEach(function (dir) {
        // מתחילים מהדור הקרוב שמוצג; כל דור הבא נבנה רק ממי שמוצג בדור שלפניו
        var frontier = [];
        (dir < 0 ? ['parents', 'teachers', 'soulFrom'] : ['children', 'students', 'soulTo']).forEach(function (k) {
          frontier = frontier.concat(g[k].slice(0, capOf(k, caps, depth)));
        });
        for (var L = 2; L <= maxL && frontier.length; L++) {
          var key = (dir < 0 ? 'up' : 'down') + L;
          g[key] = [];
          frontier.forEach(function (it) {
            var P = G.P[it.p];
            var list = (dir < 0 ? P.inn : P.out).slice().sort(function (a, b) { return rank(b) - rank(a); });
            list.forEach(function (e) {
              if (!climbs(e, show)) return;
              // שרשרת גלגולים ממשיכה רק בגלגולים, ושלשלת משפחה ורבנות רק במשפחה ורבנות, כדי שהדורות לא יתערבבו
              if (isSoul(it.edge.t) !== isSoul(e.t)) return;
              add(key, dir < 0 ? e.a : e.b, e, it.p);
            });
          });
          if (!g[key].length) break;
          var allSoul = g[key].every(function (it) { return isSoul(it.edge.t); });
          out.push({ key: key, row: dir * L, side: 0, title: allSoul ? soulTitle(dir, L) : levelTitle(dir, L), items: g[key], level: L });
          frontier = g[key].slice(0, capOf(key, caps, depth));
        }
      });
    }
    return out;
  }

  // ---------------------------------------------------------------- פריסה
  var NODE_H = 48, ROW_GAP = 124, GROUP_GAP = 44, NODE_GAP = 12;
  var LABEL_PAD = 12;
  // רוחב משוער של כותרת קבוצה (12-13 פיקסלים, מודגש)
  function labelWidth(t) { return String(t || '').length * 7.4 + 4; }
  function nodeWidth(name, role) {
    var t = Math.max(String(name).length * 8.4, String(role || '').length * 6.4);
    var w = 24 + t + 36; // ריווח + טקסט + כפתור שלוש נקודות
    return Math.max(110, Math.min(300, Math.round(w)));
  }

  /*
   * מחזיר צמתים עם x,y (מרכז) ותוויות. בגלל RTL הקבוצה הראשונה בכל שורה ממוקמת בצד ימין.
   * שורות רחוקות (שני דורות ומעלה) מסודרות לפי מקום הצומת שהן יוצאות ממנו, כדי שהקווים לא יצטלבו.
   */
  function layout(G, focus, groups, caps, roleOfNode, depth) {
    caps = caps || {};
    var W = function (p, it, key) { return nodeWidth(G.P[p].name, roleOfNode ? roleOfNode(p, it, key) : ''); };
    var nodes = [], labels = [], more = [];
    var F = { p: focus, x: 0, y: 0, w: W(focus, null, 'focus'), focus: true, group: 'focus' };
    nodes.push(F);
    var byP = {}; byP[focus] = F;
    var rows = {};
    groups.forEach(function (gr) { (rows[gr.row] = rows[gr.row] || []).push(gr); });
    var keys = Object.keys(rows).map(Number).sort(function (a, b) { return Math.abs(a) - Math.abs(b) || a - b; });
    keys.forEach(function (r) {
      var list = rows[r];
      var y = r * ROW_GAP;
      if (r === 0) {
        // אחים מימין למוקד; בני זוג וחותנים משמאלו
        var cursor = { '1': F.w / 2 + GROUP_GAP, '-1': -(F.w / 2 + GROUP_GAP) };
        list.forEach(function (gr) {
          var cap = capOf(gr.key, caps, depth);
          var items = gr.items.slice(0, cap);
          var dir = gr.side > 0 ? 1 : -1;
          var x = cursor[String(dir)];
          labels.push({ text: gr.title, x: x, y: y - NODE_H / 2 - 10, anchor: dir > 0 ? 'start' : 'end', key: gr.key });
          items.forEach(function (it) {
            var w = W(it.p, it, gr.key);
            var n = { p: it.p, x: x + dir * w / 2, y: y, w: w, item: it, group: gr.key };
            nodes.push(n); byP[it.p] = n;
            x += dir * (w + NODE_GAP);
          });
          if (gr.items.length > cap) { more.push({ key: gr.key, n: gr.items.length - cap, x: x + dir * 35, y: y }); x += dir * 84; }
          cursor[String(dir)] = x + dir * (GROUP_GAP - NODE_GAP);
        });
        return;
      }
      var far = Math.abs(r) >= 2;
      var blocks = list.map(function (gr, bi) {
        var cap = capOf(gr.key, caps, depth);
        var items = gr.items.slice(0, cap);
        if (far) items.sort(function (a, b) { var va = byP[a.via], vb = byP[b.via]; return (vb ? vb.x : 0) - (va ? va.x : 0); });
        var ws = items.map(function (it) { return W(it.p, it, gr.key); });
        var width = ws.reduce(function (s, w) { return s + w; }, 0) + NODE_GAP * Math.max(0, ws.length - 1);
        var extra = gr.items.length > cap ? 84 : 0;
        // כותרת ארוכה עוברת לימין הקו שנכנס לכרטיס הראשון, ולכן שומרים לה מקום מימין לקבוצה
        var lw = labelWidth(gr.title), w0 = ws[0] || 0;
        var over = (bi === 0 || lw <= w0 / 2 - LABEL_PAD) ? 0 : Math.max(0, lw + LABEL_PAD - w0 / 2 - GROUP_GAP / 2);
        return { gr: gr, items: items, ws: ws, width: width + extra + over, extra: extra, cap: cap, over: over };
      });
      var total = blocks.reduce(function (s, b) { return s + b.width; }, 0) + GROUP_GAP * (blocks.length - 1);
      var center = 0;
      if (far) {
        // מרכז השורה מתחת/מעל הצמתים שהיא יוצאת מהם
        var xs = [];
        blocks.forEach(function (b) { b.items.forEach(function (it) { var v = byP[it.via]; if (v) xs.push(v.x); }); });
        if (xs.length) center = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
      }
      var x = center + total / 2; // מתחילים מימין (RTL)
      blocks.forEach(function (b) {
        x -= b.over;
        // הכותרת מעל הקבוצה, מימין. אם היא ארוכה ממחצית הכרטיס הראשון, היא הייתה נחתכת על ידי הקו
        // שנכנס לאמצע הכרטיס, ולכן היא עוברת לימין הקו (ונמשכת ימינה)
        var w0 = b.ws[0] || 0, lw = labelWidth(b.gr.title);
        if (lw <= w0 / 2 - LABEL_PAD) labels.push({ text: b.gr.title, x: x, y: y - NODE_H / 2 - 10, anchor: 'start', key: b.gr.key });
        else labels.push({ text: b.gr.title, x: x - w0 / 2 + LABEL_PAD, y: y - NODE_H / 2 - 10, anchor: 'end', key: b.gr.key });
        b.items.forEach(function (it, i) {
          var w = b.ws[i];
          var n = { p: it.p, x: x - w / 2, y: y, w: w, item: it, group: b.gr.key };
          nodes.push(n); byP[it.p] = n;
          x -= w + NODE_GAP;
        });
        if (b.extra) { more.push({ key: b.gr.key, n: b.gr.items.length - b.cap, x: x - 35, y: y }); x -= b.extra - NODE_GAP; }
        x -= GROUP_GAP - NODE_GAP;
      });
      // חותנים (או חתנים) שהם הקבוצה האחרונה בשורה עוברים שמאלה עד מעל (או מתחת) לבן הזוג או לילד שלהם
      var last = blocks[blocks.length - 1];
      if (last && last.gr.key === 'inlawsUp') {
        var vx = last.items.map(function (it) { return byP[it.via]; }).filter(function (v) { return v && v.p !== focus; }).map(function (v) { return v.x; });
        if (vx.length) {
          var mine = nodes.filter(function (n) { return n.group === last.gr.key; });
          var cur = (mine[0].x + mine[mine.length - 1].x) / 2, want = vx.reduce(function (s, v) { return s + v; }, 0) / vx.length;
          var d = want - cur;
          var shift = function (keys, dd) {
            nodes.forEach(function (n) { if (n.y === y && keys.indexOf(n.group) >= 0) n.x += dd; });
            labels.forEach(function (l) { if (l.y === y - NODE_H / 2 - 10 && keys.indexOf(l.key) >= 0) l.x += dd; });
            more.forEach(function (m) { if (m.y === y && keys.indexOf(m.key) >= 0) m.x += dd; });
          };
          shift([last.gr.key], d);
          if (d > 0) {
            // אם הם נכנסו לתוך הקבוצות שמימינם, הקבוצות האלה זזות ימינה
            var others = blocks.slice(0, -1).map(function (b) { return b.gr.key; });
            var right = Math.max.apply(null, mine.map(function (n) { return n.x + n.w / 2; }));
            var on = nodes.filter(function (n) { return n.y === y && others.indexOf(n.group) >= 0; });
            if (on.length) {
              var left = Math.min.apply(null, on.map(function (n) { return n.x - n.w / 2; }));
              var gap = left - right - GROUP_GAP;
              if (gap < 0) shift(others, -gap);
            }
          }
        }
      }
    });
    var links = [], seenLink = {};
    nodes.forEach(function (n) {
      if (n.focus) return;
      var it = n.item;
      (it.noLine ? it.extra : [it.edge].concat(it.extra)).forEach(function (e) {
        var other = e.a === n.p ? e.b : e.a;
        var o = byP[other];
        if (!o) return;
        if (o.y === n.y && n.y !== 0) return; // קשרים בתוך אותה שורה (למשל שני תלמידים) מעמיסים; מופיעים בבועה
        if (seenLink[e.k]) return;
        seenLink[e.k] = 1;
        links.push({ from: n, to: o, edge: e });
      });
    });
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    nodes.concat(more.map(function (m) { return { x: m.x, y: m.y, w: 70 }; })).forEach(function (n) {
      minX = Math.min(minX, n.x - n.w / 2); maxX = Math.max(maxX, n.x + n.w / 2);
      minY = Math.min(minY, n.y - NODE_H / 2 - 30); maxY = Math.max(maxY, n.y + NODE_H / 2);
    });
    return { nodes: nodes, links: links, labels: labels, more: more, box: { x: minX, y: minY, w: maxX - minX, h: maxY - minY }, NODE_H: NODE_H };
  }

  // ---------------------------------------------------------------- ניסוחים (עם זכר ונקבה)
  function gw(fem, m, f) { return fem ? f : m; }
  // מה "node" הוא ביחס לצד השני של הקשת: אביו, אמה, רבו, גלגולו הקודם...
  function kinWord(G, e, node) {
    var N = G.P[node], O = G.P[e.a === node ? e.b : e.a];
    var nf = N.fem, of = O.fem, isA = e.a === node;
    function suf(m, f) { return of ? f : m; }
    switch (e.t) {
      case TYPE.PARENT: return isA ? (nf ? suf('אמו', 'אמה') : suf('אביו', 'אביה')) : (nf ? suf('בתו', 'בתה') : suf('בנו', 'בנה'));
      case TYPE.SPOUSE: return nf ? (/p/.test(e.f) ? 'פילגשו' : 'אשתו') : 'בעלה';
      case TYPE.SIBLING: return nf ? suf('אחותו', 'אחותה') : suf('אחיו', 'אחיה');
      case TYPE.INLAW: return isA ? (nf ? suf('חמותו', 'חמותה') : suf('חמיו', 'חמיה')) : (nf ? suf('כלתו', 'כלתה') : suf('חתנו', 'חתנה'));
      case TYPE.UNCLE: return isA ? 'אחי אמו' : 'בן אחותו';
      case TYPE.TEACHER: return isA ? 'רבו' : 'תלמידו';
      case TYPE.QUOTE: return isA ? 'נאמר בשמו' : 'אומר בשמו';
      case TYPE.GILGUL: return isA ? 'גלגולו הקודם' : 'גלגולו הבא';
      case TYPE.IBBUR: return isA ? 'נשמתו נתעברה בו' : 'בו נתעברה נשמתו';
      case TYPE.NITZOTZ: return isA ? 'ניצוץ מנשמתו בו' : 'יש בו ניצוץ מנשמתו';
      case TYPE.SHORESH: return isA ? 'שורש נשמתו' : 'משורש נשמתו';
    }
    return '';
  }
  // כינוי ביחס לאדם אחר שאינו המוקד ("אביו של יהודה", "בו נתעברה נשמת אליהו")
  function kinOf(G, e, node) {
    var other = G.P[e.a === node ? e.b : e.a].name, isA = e.a === node;
    switch (e.t) {
      case TYPE.IBBUR: return isA ? 'נשמתו נתעברה ב' + other : 'בו נתעברה נשמת ' + other;
      case TYPE.NITZOTZ: return isA ? 'ניצוץ מנשמתו ב' + other : 'יש בו ניצוץ מנשמת ' + other;
      case TYPE.SHORESH: return isA ? 'שורש נשמת ' + other : 'משורש נשמת ' + other;
    }
    return kinWord(G, e, node) + ' של ' + other;
  }
  function relationText(G, e) {
    var A = G.P[e.a], B = G.P[e.b], a = A.name, b = B.name;
    switch (e.t) {
      case TYPE.PARENT: return a + ' — ' + gw(A.fem, gw(B.fem, 'אביו', 'אביה'), gw(B.fem, 'אמו', 'אמה')) + ' של ' + b;
      case TYPE.TEACHER: return /s/.test(e.f) && !/x/.test(e.f) ? b + ' ישב ולמד לפני ' + a : a + ' — רבו של ' + b;
      case TYPE.QUOTE: return b + ' אומר בשם ' + a;
      case TYPE.SIBLING: return a + ' ו' + b + ' — ' + (A.fem && B.fem ? 'אחיות' : 'אחים');
      case TYPE.INLAW: return a + ' — ' + gw(A.fem, gw(B.fem, 'חמיו', 'חמיה'), gw(B.fem, 'חמותו', 'חמותה')) + ' של ' + b;
      case TYPE.UNCLE: return b + ' — בן אחותו של ' + a;
      case TYPE.SPOUSE: return b + (/p/.test(e.f) ? ' — פילגשו של ' : ' — אשתו של ') + a;
      case TYPE.GILGUL: return b + ' — גלגולו של ' + a;
      case TYPE.IBBUR: return 'נשמת ' + a + ' נתעברה ב' + b + ' (עיבור)';
      case TYPE.NITZOTZ: return 'ב' + b + ' יש ניצוץ מנשמת ' + a;
      case TYPE.SHORESH: return b + ' — משורש נשמת ' + a;
    }
    return '';
  }
  function flagNotes(e) {
    var out = [];
    var soul = isSoul(e.t);
    if (/x/.test(e.f)) out.push({ kind: 'ok', text: soul ? 'כך כתב רבי חיים ויטאל בשער הגלגולים' : 'כתוב במפורש במקור' });
    if (/h/.test(e.f)) out.push({ kind: 'ok', text: 'לפי סדר הדורות' });
    if (/n/.test(e.f)) out.push({ kind: 'warn', text: 'לפי צורת השם ("בר", "בריה ד"). בשם נפוץ ייתכן שהכוונה לחכם אחר בשם זה' });
    if (/s/.test(e.f)) out.push({ kind: 'warn', text: 'ישב לפניו ("יתיב קמיה"). בדרך כלל כתלמיד, אבל לפעמים כחבר או בדין' });
    if (/q/.test(e.f)) out.push({ kind: 'info', text: 'אמר דברים בשמו ' + e.n + ' פעמים. זה מעיד על קבלה ממנו, לא בהכרח שהיה תלמידו' });
    if (/p/.test(e.f)) out.push({ kind: 'info', text: 'פילגש: "נשים בכתבה, פילגשים בלא כתבה" (רש"י, בראשית כה, ו)' });
    if (/u/.test(e.f)) out.push({ kind: 'info', text: 'שינוי שעשית בעצמך. הוא נשמר רק אצלך' });
    if (/d/.test(e.f)) out.push({ kind: 'doubt', text: soul ? 'בספק: בלשון המחבר יש ספק ("כמדומה"), או שהלשון אינה מפרטת מי במי' : 'בספק: במקור יש נוסח אחר ("ואמרי לה") או שהמחבר הסתפק' });
    return out;
  }
  function isSolid(e) { return /[xh]/.test(e.f) && !/d/.test(e.f); }

  var api = { TYPE: TYPE, NEAR: NEAR, DEPTH_ALL: DEPTH_ALL, isSoul: isSoul, isFam: isFam, kindOfType: kindOfType, norm: norm, build: build, search: search, aliasHit: aliasHit,
    neighborhood: neighborhood, layout: layout, capOf: capOf, nodeWidth: nodeWidth, relationText: relationText, kinWord: kinWord, kinOf: kinOf,
    flagNotes: flagNotes, isSolid: isSolid, strictOk: strictOk };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KDGraph = api;
})(this);
