/* קשרי דורות — עץ לפי תקופות: פריסה טהורה (בלי DOM), כדי שאפשר לבדוק אותה. */
(function (root) {
  'use strict';

  var BAND_GAP = 18;

  function build(G) {
    var d = G.data;
    if (!d.bands || !d.band) return null;
    var bands = d.bands.map(function (b, i) {
      return { i: i, title: b[0], sub: b[1], refs: b[2] || [], members: [], spine: [], groups: null };
    });
    var inSpine = {};
    var spineNo = {};
    (d.spine || []).forEach(function (row, r) {
      bands[row[0]].spine.push(row[1]);
      row[1].forEach(function (p) { inSpine[p] = r; spineNo[p] = r; });
    });
    var notes = {};
    (d.bandNote || []).forEach(function (x) { notes[x[0]] = x[1]; });
    d.band.forEach(function (b, p) { if (b != null && b >= 0 && !(p in inSpine)) bands[b].members.push(p); });
    var tribes = d.tribes || [];
    bands.forEach(function (B) {
      B.members.sort(function (a, b) { return (G.P[b].deg - G.P[a].deg) || (G.P[a].name < G.P[b].name ? -1 : 1); });
      // רצועת היוחסין: לפי השבט שברשימה
      var hasSub = B.members.some(function (p) { return d.bandSub && d.bandSub[p] >= 0; });
      if (hasSub) {
        var by = {};
        B.members.forEach(function (p) { var s = d.bandSub[p]; (by[s] = by[s] || []).push(p); });
        B.groups = Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).map(function (s) { return { title: tribes[s] || '', members: by[s] }; });
      }
      B.count = B.members.length + B.spine.reduce(function (n, r) { return n + r.length; }, 0);
    });
    var firstSp = -1, lastSp = -1;
    bands.forEach(function (B, i) { if (B.spine.length) { if (firstSp < 0) firstSp = i; lastSp = i; } });
    bands.forEach(function (B, i) { B.chain = i >= firstSp && i <= lastSp; });
    var yearOf = {}; (d.year || []).forEach(function (x) { yearOf[x[0]] = x[1]; });
    return { yearOf: yearOf, bands: bands, inSpine: inSpine, spineNo: spineNo, spineCount: (d.spine || []).length, notes: notes, how: d.bandHow || [], spineSrc: d.spineSrc || {}, lastSpineBand: lastSp };
  }

  // ---------------------------------------------------------------- עץ משפחה
  /*
   * כל תקופה היא עץ משפחה מסודר, כמו אילן יוחסין: לכל אדם "אב בעץ" אחד (אביו, ואם אין, רבו, ואם אין, מי שאמר בשמו),
   * הבנים עומדים יחד מתחת לאביהם, והאשה בשורה של בעלה, צמודה אליו. השלשלת עוברת באמצע, וכל ענף נפתח ונסגר בלחיצה.
   */
  var NODE_H = 48, NODE_GAP = 12, SIB_GAP = 22, ROW_GAP = 66, TREE_GAP = 44, TITLE_H = 40, LINE_GAP = 16;
  var CHANNEL = 120, BASE_HALF = 900, CAP = 10, SMALL = 6;
  function cardWidth(name, role) {
    var t = Math.max(String(name).length * 8.4, String(role || '').length * 6.4);
    return Math.max(110, Math.min(340, Math.round(24 + t + 36)));
  }
  // pool: מי שבתקופה (או בשבט). spineSet: כל השלשלת, שאפשר להיתלות בה גם מתקופה קודמת
  function forest(G, M, pool, bandIdx) {
    var tp = {}, kids = {}, wifeOf = {}, wives = {};
    // נשים: ליד הבעל שבאותה תקופה
    Object.keys(pool).forEach(function (k) {
      var p = +k; if (!G.P[p].fem || M.inSpine[p] != null) return;
      var best = null;
      G.P[p].inn.concat(G.P[p].out).forEach(function (e) {
        if (e.t !== 6) return; var o = e.a === p ? e.b : e.a;
        if (pool[o] && !G.P[o].fem && (best == null || e.k < best.k)) best = { o: o, k: e.k, e: e };
      });
      if (best) { wifeOf[p] = best.o; (wives[best.o] = wives[best.o] || []).push({ p: p, k: best.k, e: best.e }); }
    });
    Object.keys(wives).forEach(function (h) { wives[h].sort(function (a, b) { return a.k - b.k; }); });
    function anc(x, y) { for (var i = 0; i < 400 && x != null; i++) { if (x === y) return true; x = tp[x] ? tp[x].o : null; } return false; }
    Object.keys(pool).forEach(function (k) {
      var p = +k; if (M.inSpine[p] != null || p in wifeOf) return;
      var cands = [];
      G.P[p].inn.forEach(function (e) {
        if (e.t !== 0 && e.t !== 1 && e.t !== 2) return;
        var o = e.a, inPool = !!pool[o], sp = M.inSpine[o] != null;
        if (!inPool && !(sp && e.t !== 2)) return;
        if (!inPool && sp && M.bands.length && G.data.band[o] > bandIdx) return;
        if (o in wifeOf) { o = wifeOf[o]; }
        var s = e.t === 0 ? 300 + (G.P[e.a].fem ? 0 : 20) : e.t === 1 ? 200 : 100 + Math.min(e.n, 50);
        if (inPool) s += 50;
        cands.push({ o: o, e: e, s: s });
      });
      cands.sort(function (a, b) { return b.s - a.s || a.e.k - b.e.k; });
      for (var i = 0; i < cands.length; i++) {
        if (cands[i].o === p || anc(cands[i].o, p)) continue;
        tp[p] = cands[i]; (kids[cands[i].o] = kids[cands[i].o] || []).push({ p: p, k: cands[i].e.k }); break;
      }
    });
    Object.keys(kids).forEach(function (o) { kids[o].sort(function (a, b) { return a.k - b.k; }); kids[o] = kids[o].map(function (x) { return x.p; }); });
    var desc = {};
    function count(p) { if (p in desc) return desc[p]; desc[p] = 0; var n = 0; (kids[p] || []).forEach(function (c) { n += 1 + count(c); }); desc[p] = n; return n; }
    return { tp: tp, kids: kids, wifeOf: wifeOf, wives: wives, desc: count };
  }
  function layout(M, G, roleOf, opts) {
    opts = opts || {};
    var open = opts.open || {}, more = opts.more || {}, all = !!opts.all;
    // הצגת אדם מסוים: פותחים את הענפים שמעליו
    function reveal(F) {
      var p = opts.reveal; if (p == null || !(p in F.tp || p in F.wifeOf)) return F;
      var q = p in F.wifeOf ? F.wifeOf[p] : p;
      for (var i = 0; i < 300 && F.tp[q]; i++) {
        var o = F.tp[q].o, ks = F.kids[o] || [];
        open[o] = true;
        if (ks.indexOf(q) >= CAP) more[o] = true;
        q = o;
      }
      return F;
    }
    var nodes = [], heads = [], subs = [], boxes = [], spineLinks = [], treeLinks = [], spouseLinks = [], at = {};
    var W = function (p) { var r = roleOf ? roleOf(p) : null; return cardWidth(G.P[p].name, r && r.text); };
    var HALF = BASE_HALF;

    // עץ קטן סביב p: הבית (הוא ונשותיו) ומתחתיו הבנים, כל אחד עם הענף שלו. מקומות יחסיים, הבית במרכז
    function sub(F, p, isOpen) {
      var unit = [{ p: p, w: W(p) }].concat((F.wives[p] || []).map(function (x) { return { p: x.p, w: W(x.p), wife: true, e: x.e }; }));
      var uw = unit.reduce(function (s, c) { return s + c.w; }, 0) + NODE_GAP * (unit.length - 1);
      var items = [], x = uw / 2;
      unit.forEach(function (c, i) { items.push({ p: c.p, dx: x - c.w / 2, r: 0, w: c.w, wife: !!c.wife, e: c.e, husband: i ? p : null }); x -= c.w + NODE_GAP; });
      var hx = items[0].dx;
      var lo = [-uw / 2], hi = [uw / 2];
      var ks = F.kids[p] || [], show = isOpen(p) ? ks : [];
      var hidden = 0;
      if (show.length > CAP && !all && !more[p]) { hidden = show.length - CAP; show = show.slice(0, CAP); }
      var parts = show.map(function (c) { var t = sub(F, c, isOpen); t.root = c; return t; });
      if (hidden) parts.push({ items: [{ more: p, n: hidden, dx: 0, r: 0, w: 96 }], lo: [-48], hi: [48], root: null });
      if (parts.length) {
        // מימין לשמאל: כל ענף צמוד לקודמו בלי חפיפה באף שורה
        var acc = { lo: [], hi: [] }, offs = [];
        parts.forEach(function (t, i) {
          var off = 0;
          if (i) {
            off = Infinity;
            for (var r = 0; r < t.lo.length; r++) if (acc.lo[r] != null) off = Math.min(off, acc.lo[r] - SIB_GAP - t.hi[r]);
            if (off === Infinity) off = 0;
          }
          offs.push(off);
          for (var r2 = 0; r2 < t.lo.length; r2++) {
            acc.lo[r2] = acc.lo[r2] == null ? t.lo[r2] + off : Math.min(acc.lo[r2], t.lo[r2] + off);
            acc.hi[r2] = acc.hi[r2] == null ? t.hi[r2] + off : Math.max(acc.hi[r2], t.hi[r2] + off);
          }
        });
        // הבנים במרכז מתחת לאב
        var shift = hx - (offs[0] + offs[offs.length - 1]) / 2;
        parts.forEach(function (t, i) {
          t.items.forEach(function (it) { var c = Object.assign({}, it); c.dx += offs[i] + shift; c.r += 1; if (c.r === 1 && !c.wife && !c.husband) c.parent = p; items.push(c); });
        });
        for (var r3 = 0; r3 < acc.lo.length; r3++) { lo[r3 + 1] = acc.lo[r3] + shift; hi[r3 + 1] = acc.hi[r3] + shift; }
      }
      return { items: items, lo: lo, hi: hi };
    }
    function put(it, x, y, band, extra) {
      if (it.more != null) { var m = { more: it.more, n: it.n, x: x, y: y, w: it.w, band: band }; nodes.push(m); return m; }
      var nd = { p: it.p, x: x, y: y, w: it.w, band: band, wife: it.wife };
      if (extra) for (var k in extra) nd[k] = extra[k];
      nodes.push(nd); at[it.p] = nd; return nd;
    }
    function rowY(y0, r) { return y0 + NODE_H / 2 + r * (NODE_H + ROW_GAP); }
    function placeTree(F, t, cx, y0, band, parentNode, parentEdge) {
      var placed = [];
      t.items.forEach(function (it) {
        var nd = put(it, cx + it.dx, rowY(y0, it.r), band);
        placed.push({ it: it, nd: nd });
      });
      // קווים: מכל אב לבניו שבענף, ומהבעל לאשתו
      var byP = {}; placed.forEach(function (x) { if (x.nd.p != null) byP[x.nd.p] = x.nd; });
      placed.forEach(function (x) {
        var it = x.it, nd = x.nd;
        if (it.husband != null && byP[it.husband]) spouseLinks.push({ a: byP[it.husband], b: nd, e: it.e });
        if (it.more != null) { var pn = byP[it.more]; if (pn) treeLinks.push({ a: pn, b: nd, e: null }); }
        else if (it.parent != null && byP[it.parent]) treeLinks.push({ a: byP[it.parent], b: nd, e: F.tp[it.p] && F.tp[it.p].e });
      });
      var root = placed[0].nd;
      if (parentNode) treeLinks.push({ a: parentNode, b: root, e: parentEdge, lane: parentNode.lane || 0 });
      return root;
    }
    function decorate(F, isOpen) {
      // מי שיש לו בנים: כפתור לפתיחה ולסגירה
      nodes.forEach(function (n) {
        if (n.p == null || n.decorated) return; n.decorated = true;
        var ks = F.kids[n.p] || []; if (!ks.length) return;
        n.kids = F.desc(n.p); n.open = isOpen(n.p);
      });
    }

    var y = 0, prevSpine = null;
    M.bands.forEach(function (B) {
      if (!B.count) return;
      var top = y;
      heads.push({ band: B, y: top + 38, top: top });
      var y0 = top + 112, yy = y0;  // מרווח מתחת לכותרת, כדי שקו שבא מהתקופה הקודמת לא יעבור על הכותרת
      var spineCont = B.i < M.lastSpineBand;
      if (B.groups) {
        B.groups.forEach(function (gp, gi) {
          subs.push({ text: gp.title, n: gp.members.length, xr: 1, y: yy + 14, band: B.i, tribe: true });
          var pool = {}; gp.members.forEach(function (p) { pool[p] = true; });
          yy = forestBlock(reveal(forest(G, M, pool, B.i)), gp.members, yy + TITLE_H, B.i, false);
          if (gi < B.groups.length - 1) yy += TREE_GAP;
        });
      } else {
        var pool = {}; B.members.forEach(function (p) { pool[p] = true; });
        B.spine.forEach(function (row) { row.forEach(function (p) { pool[p] = true; }); });
        var F = reveal(forest(G, M, pool, B.i));
        var attached = {};
        if (B.spine.length) {
          // ענף קטן (עד SMALL צאצאים) פתוח מעצמו, כי אינו יוצר בלגן; ענף גדול נפתח בכפתור
          var isOpenC = function (p) { return M.inSpine[p] != null || (p in open ? !!open[p] : all || F.desc(p) <= SMALL); };
          // השלשלת
          var ext = { '1': [], '-1': [] }, base = { '1': [], '-1': [] }, maxRow = B.spine.length - 1, trunk = [];
          B.spine.forEach(function (sp, r) {
            var ws = sp.map(W), tw = ws.reduce(function (s, w) { return s + w; }, 0) + NODE_GAP * (sp.length - 1);
            var x = tw / 2, cy = rowY(yy, r), cur = [];
            sp.forEach(function (p, j) {
              var nd = put({ p: p, w: ws[j] }, x - ws[j] / 2, cy, B.i, { spine: true, row: M.spineNo[p] });
              nd.lane = sp.length > 1 ? j - (sp.length - 1) / 2 : 0; cur.push(nd); x -= ws[j] + NODE_GAP;
            });
            if (prevSpine) spineLinks.push({ from: prevSpine, to: cur });
            prevSpine = cur; trunk.push(cur);
            ext['1'][r] = tw / 2 + NODE_GAP; ext['-1'][r] = tw / 2 + 52;
            // נשות השלשלת: צמודות מימין
            sp.forEach(function (p) {
              (F.wives[p] || []).forEach(function (wv) {
                var w = W(wv.p), xx = ext['1'][r] + w / 2;
                var nd = put({ p: wv.p, w: w }, xx, cy, B.i, { wife: true });
                spouseLinks.push({ a: cur[0], b: nd, e: wv.e, spineWife: true });
                ext['1'][r] = xx + w / 2 + NODE_GAP;
              });
            });
          });
          var extAt = function (s, r) { var v = ext[String(s)][r]; return v != null ? v : (spineCont || r < B.spine.length ? CHANNEL : NODE_GAP); };
          function hang(t, R, parentNode, edge) {
            var best = null;
            [1, -1].forEach(function (s) {
              var d = -Infinity;
              for (var r = 0; r < t.lo.length; r++) d = Math.max(d, s === 1 ? extAt(s, R + r) + SIB_GAP - t.lo[r] : extAt(s, R + r) + SIB_GAP + t.hi[r]);
              if (!best || d < best.d - 0.5) best = { s: s, d: d };
            });
            for (var r2 = 0; r2 < t.lo.length; r2++) ext[String(best.s)][R + r2] = best.s === 1 ? best.d + t.hi[r2] : best.d - t.lo[r2];
            maxRow = Math.max(maxRow, R + t.lo.length - 1);
            return placeTree(F, t, best.s * best.d, yy + R * (NODE_H + ROW_GAP), B.i, parentNode, edge);
          }
          // בני השלשלת של התקופה הקודמת (למשל חם ויפת בני נח): בשורה הראשונה
          var topRoots = Object.keys(F.tp).map(Number).filter(function (p) { var o = F.tp[p].o; return !pool[o] && M.inSpine[o] != null; });
          topRoots.sort(function (a, b) { return F.tp[a].e.k - F.tp[b].e.k; });
          topRoots.forEach(function (p) { var t = sub(F, p, isOpenC); hang(t, 0, at[F.tp[p].o] || null, F.tp[p].e); });
          B.spine.forEach(function (sp, r) {
            sp.forEach(function (X, j) {
              var ks = (F.kids[X] || []).filter(function (c) { return M.inSpine[c] == null; });
              var hidden = 0;
              if (ks.length > CAP && !all && !more[X]) { hidden = ks.length - CAP; ks = ks.slice(0, CAP); }
              ks.forEach(function (c) { hang(sub(F, c, isOpenC), r + 1, trunk[r][j], F.tp[c].e); });
              if (hidden) hang({ items: [{ more: X, n: hidden, dx: 0, r: 0, w: 96 }], lo: [-48], hi: [48] }, r + 1, trunk[r][j], null);
            });
          });
          // מי שמחובר לשלשלת
          nodes.forEach(function (n) { if (n.band === B.i && n.p != null) attached[n.p] = true; });
          (function mark(list) { list.forEach(function (p) { attached[p] = true; }); })(Object.keys(F.tp).map(Number).filter(function (p) { var q = p; for (var i = 0; i < 300 && q != null; i++) { if (M.inSpine[q] != null) return true; q = F.tp[q] ? F.tp[q].o : null; } return false; }));
          decorate(F, isOpenC);
          yy = rowY(yy, maxRow) + NODE_H / 2;
          var rest = B.members.filter(function (p) { return !attached[p] && !(p in F.wifeOf && attached[F.wifeOf[p]]); });
          if (rest.length) yy = forestBlock(F, rest, yy + TREE_GAP, B.i, spineCont);
        } else {
          yy = forestBlock(F, B.members, yy, B.i, spineCont);
        }
      }
      var bottom = yy + 34;
      boxes.push({ band: B.i, top: top, h: bottom - top });
      heads[heads.length - 1].h = bottom - top;
      y = bottom + BAND_GAP;
    });

    // משפחות ובתי מדרש שאין להם קשר לשלשלת: כל אחד עץ משלו; הבודדים בסוף
    function forestBlock(F, list, y0, band, split) {
      var set = {}; list.forEach(function (p) { set[p] = true; });
      var roots = list.filter(function (p) { return !(p in F.wifeOf && set[F.wifeOf[p]]) && !(F.tp[p] && set[F.tp[p].o]); });
      var trees = [], singles = [];
      roots.forEach(function (p) {
        var size = 1 + F.desc(p) + (F.wives[p] || []).length;
        if (size === 1) singles.push(p); else trees.push({ p: p, size: size });
      });
      trees.sort(function (a, b) { return b.size - a.size; });
      var openSmall = {};
      trees.forEach(function (t) { if (t.size <= 25) openSmall[t.p] = true; });
      var rootOf = {};
      function isOpenT(p) {
        if (p in open) return !!open[p];
        if (all) return true;
        var q = p; for (var i = 0; i < 300 && F.tp[q] && set[F.tp[q].o]; i++) q = F.tp[q].o;
        return !!openSmall[q] || q === p || F.desc(p) <= SMALL;
      }
      var cols = split ? [col(1, CHANNEL), col(-1, CHANNEL)] : [col(0, 0)];
      function col(side, inner) { return { side: side, inner: inner, y: y0, x: 0, shelfH: 0, any: false, bottom: y0 }; }
      trees.forEach(function (T) {
        var t = sub(F, T.p, isOpenT);
        var lo = Math.min.apply(null, t.lo), hi = Math.max.apply(null, t.hi), w = Math.max(hi - lo, T.size > 2 ? 220 : 0);
        var titled = T.size > 2, th = titled ? TITLE_H : 0, h = th + (t.lo.length - 1) * (NODE_H + ROW_GAP) + NODE_H;
        var C = cols.length > 1 && cols[1].bottom < cols[0].bottom ? cols[1] : cols[0];
        var span = C.side === 0 ? 2 * (BASE_HALF - 36) : BASE_HALF - 36 - C.inner;
        if (C.x && C.x + w > span) { C.y += C.shelfH + TREE_GAP; C.x = 0; C.shelfH = 0; }
        // מקום הגוש: מימין לשמאל (בצד ימין מבחוץ פנימה; בצד שמאל מבפנים החוצה)
        var xr = C.side === 0 ? BASE_HALF - 36 - C.x : C.side === 1 ? Math.max(BASE_HALF - 36 - C.x, C.inner + w) : -C.inner - C.x;
        var cx = xr - w / 2;
        var ox = cx - (hi + lo) / 2;
        if (titled) subs.push({ root: T.p, kind: kindOf(F, T.p), n: T.size, x: xr, x0: xr - w, y: C.y + 14, band: band });
        placeTree(F, t, ox, C.y + th, band, null, null);
        C.x += w + TREE_GAP; C.shelfH = Math.max(C.shelfH, h); C.any = true; C.bottom = C.y + C.shelfH;
      });
      decorate(F, isOpenT);
      var yb = Math.max.apply(null, cols.map(function (C) { return C.any ? C.bottom : y0; }));
      if (singles.length) {
        yb += trees.length ? TREE_GAP : 0;
        // מי שיש לו שנה בספר: לפי המאות, מהמוקדם למאוחר; השאר בסוף
        var Y = M.yearOf || {}, groups = [], byC = {};
        singles.forEach(function (p) { var c = Y[p] ? Math.floor(Y[p] / 100) * 100 : -1; (byC[c] = byC[c] || []).push(p); });
        var cs = Object.keys(byC).map(Number).sort(function (a, b) { return (a < 0) - (b < 0) || a - b; });
        if (cs.length === 1 && cs[0] < 0) groups.push({ rest: true, list: singles });
        else cs.forEach(function (c) {
          var list = byC[c].sort(function (a, b) { return Y[a] - Y[b]; });
          groups.push(c < 0 ? { rest: true, list: list } : { text: centuryLabel(c), list: list });
        });
        groups.forEach(function (gr, gi) {
          if (gi) yb += 18;
          subs.push({ rest: gr.rest, text: gr.text, plain: !!gr.text, n: gr.list.length, x: BASE_HALF - 36, x0: split ? CHANNEL : null, y: yb + 14, band: band });
          var parts = split ? [[gr.list.slice(0, Math.ceil(gr.list.length / 2)), BASE_HALF - 36, CHANNEL], [gr.list.slice(Math.ceil(gr.list.length / 2)), -CHANNEL, -BASE_HALF + 36]]
            : [[gr.list, BASE_HALF - 36, -BASE_HALF + 36]];
          var yEnd = yb + TITLE_H;
          parts.forEach(function (pt) {
            var yy2 = yb + TITLE_H + NODE_H / 2, x = pt[1];
            pt[0].forEach(function (p) {
              var w = W(p);
              if (x - w < pt[2] - 0.5 && x < pt[1]) { x = pt[1]; yy2 += NODE_H + LINE_GAP; }
              put({ p: p, w: w }, x - w / 2, yy2, band); x -= w + NODE_GAP;
            });
            yEnd = Math.max(yEnd, yy2 + NODE_H / 2);
          });
          yb = yEnd;
        });
      }
      return yb;
    }
    function kindOf(F, p) {
      var fam = false, tea = false;
      (function walk(q, d) {
        if (d > 300) return;
        (F.kids[q] || []).forEach(function (c) { var t = F.tp[c].e.t; if (t === 0) fam = true; else tea = true; walk(c, d + 1); });
      })(p, 0);
      if ((F.wives[p] || []).length) fam = true;
      return tea && fam ? 'both' : tea ? 'tea' : 'fam';
    }

    // הרוחב לפי מה שנפתח
    nodes.forEach(function (n) { HALF = Math.max(HALF, Math.abs(n.x) + n.w / 2 + 36); });
    // כל רצועה (תקופה) רחבה עד הדמות האחרונה שבה, והכותרת בקצה שלה
    var ext = {};
    boxes.forEach(function (b) { ext[b.band] = { x0: -BASE_HALF, x1: BASE_HALF }; });
    nodes.forEach(function (n) { var E = ext[n.band]; if (!E) return; E.x0 = Math.min(E.x0, n.x - n.w / 2 - 36); E.x1 = Math.max(E.x1, n.x + n.w / 2 + 36); });
    boxes.forEach(function (b) { b.x0 = ext[b.band].x0; b.x1 = ext[b.band].x1; });
    heads.forEach(function (h) { var E = ext[h.band.i]; h.x = (E ? E.x1 : BASE_HALF) - 28; });
    subs.forEach(function (s) { var E = ext[s.band]; if (s.xr) s.x = (E ? E.x1 : BASE_HALF) - 36; });
    return { nodes: nodes, at: at, heads: heads, subs: subs, boxes: boxes, spineLinks: spineLinks, treeLinks: treeLinks, spouseLinks: spouseLinks,
      box: { x: -HALF, y: 0, w: 2 * HALF, h: Math.max(0, y - BAND_GAP) }, NODE_H: NODE_H, HALF: HALF, VIEW_HALF: BASE_HALF, ROW_GAP: ROW_GAP };
  }

  // התקופה שבאמצע המסך (לכותרת הצפה)
  function bandAt(L, y) {
    for (var i = 0; i < L.boxes.length; i++) { var b = L.boxes[i]; if (y < b.top + b.h + BAND_GAP) return b.band; }
    return L.boxes.length ? L.boxes[L.boxes.length - 1].band : -1;
  }

  // "ד"א ת"ת עד תתצ"ט": מאה שנה, לפי השנים שבסדר הדורות
  function centuryLabel(c) {
    var k = Math.floor(c / 1000), h = c % 1000, K = { 2: 'ב', 3: 'ג', 4: 'ד', 5: 'ה' }[k] || '';
    function q(n) { var g = gem(n); return g.length > 1 ? g.slice(0, -1) + '"' + g.slice(-1) : g + "'"; }
    return 'בשנים ' + K + '"א ' + (h ? q(h) : 'ק') + ' עד ' + q(h + 99);
  }
  function gem(n) {
    var out = '', T = [[400,'ת'],[300,'ש'],[200,'ר'],[100,'ק'],[90,'צ'],[80,'פ'],[70,'ע'],[60,'ס'],[50,'נ'],[40,'מ'],[30,'ל'],[20,'כ'],[10,'י'],[9,'ט'],[8,'ח'],[7,'ז'],[6,'ו'],[5,'ה'],[4,'ד'],[3,'ג'],[2,'ב'],[1,'א']];
    T.forEach(function (t) { while (n >= t[0]) { out += t[1]; n -= t[0]; } });
    return out.replace('יה', 'טו').replace('יו', 'טז');
  }
  // מספר הדור: עד משה, מאדם הראשון (אבות ה, ב: עשרה ועשרה). ממשה, לפי ארבעים הדורות שבהקדמת הרמב"ם
  function genLabel(M, r) {
    var moshe = 25;
    if (r < moshe) return { text: gem(r + 1), tip: 'הדור ה' + (r + 1) + ' מאדם הראשון' };
    var n = 40 - (r - moshe);
    if (n < 1) return null;
    return { text: gem(n), tip: 'במניין ארבעים הדורות שבהקדמת הרמב"ם, מרב אשי (א) עד משה רבנו (מ)' + (r === moshe ? '. משה רבנו הוא הדור העשרים ושישה מאדם הראשון' : '') };
  }
  var api = { build: build, genLabel: genLabel, gem: gem, layout: layout, bandAt: bandAt, cardWidth: cardWidth, forest: forest };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KDEras = api;
})(this);
