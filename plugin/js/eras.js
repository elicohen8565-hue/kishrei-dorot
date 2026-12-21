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
    // כל דמות עומדת ליד הדור בשלשלת שהיא שייכת אליו: בנו של דור 3 ליד דור 4, אשתו ואחיו לידו, תלמידו בדור שאחריו
    var STEP = {}; STEP[0] = 1; STEP[1] = 1; STEP[2] = 1; STEP[4] = 1; STEP[5] = 1; STEP[3] = 0; STEP[6] = 0;
    var DOWN = {}; DOWN[0] = 1; DOWN[1] = 1; DOWN[2] = 2; DOWN[4] = 1; DOWN[5] = 1; DOWN[3] = 1; DOWN[6] = 1;
    bands.forEach(function (B) {
      if (!B.spine.length) return;
      // הקרוב ביותר בדרך הקצרה; ירידה לבן או לתלמיד זולה, עלייה לאב יקרה, כדי שהשורה תיקבע לפי הייחוס ולא לפי נישואין
      var inBand = {}, gen = {}, cost = {}, buckets = [[]];
      B.members.forEach(function (p) { inBand[p] = true; });
      B.spine.forEach(function (row, r) { row.forEach(function (p) { gen[p] = r; cost[p] = 0; buckets[0].push(p); }); });
      function relax(x, y, st, c) {
        if (!inBand[y]) return;
        var nc = cost[x] + c;
        if (y in cost && cost[y] <= nc) return;
        cost[y] = nc; gen[y] = gen[x] + st;
        (buckets[nc] = buckets[nc] || []).push(y);
      }
      for (var c = 0; c < buckets.length; c++) {
        (buckets[c] || []).forEach(function (x) {
          if (cost[x] !== c) return;
          var P = G.P[x];
          P.out.forEach(function (e) { var st = STEP[e.t]; if (st == null) return; relax(x, e.b, st, DOWN[e.t]); });
          P.inn.forEach(function (e) { var st = STEP[e.t]; if (st == null) return; relax(x, e.a, -st, st ? 10 + DOWN[e.t] : 1); });
        });
      }
      var fixed = {}; B.spine.forEach(function (row) { row.forEach(function (p) { fixed[p] = true; }); });
      byLineage(G, gen, fixed); parentsAbove(G, gen, fixed);
      // שורות לכל דור: גם לפני הדור הראשון של השלשלת בתקופה וגם אחרי האחרון, כדי שכל בן יהיה מתחת לאביו
      var lo = 0, hi = B.spine.length - 1; B.rest = [];
      B.members.forEach(function (p) { if (p in gen) { lo = Math.min(lo, gen[p]); hi = Math.max(hi, gen[p]); } });
      B.rowOff = -lo; B.rows = []; for (var r = lo; r <= hi; r++) B.rows.push([]);
      B.members.forEach(function (p) {
        if (!(p in gen)) { B.rest.push(p); return; }
        B.rows[gen[p] - lo].push(p);
      });
      B.clusters = clusters(G, B.rest);
    });
    bands.forEach(function (B) { if (!B.spine.length && !B.groups && B.members.length > 12) B.clusters = clusters(G, B.members); });
    var firstSp = -1, lastSp = -1;
    bands.forEach(function (B, i) { if (B.spine.length) { if (firstSp < 0) firstSp = i; lastSp = i; } });
    bands.forEach(function (B, i) { B.chain = i >= firstSp && i <= lastSp; });
    return { bands: bands, inSpine: inSpine, spineNo: spineNo, spineCount: (d.spine || []).length, notes: notes, how: d.bandHow || [], spineSrc: d.spineSrc || {} };
  }

  // דור לפי הייחוס: בן בשורה שמתחת לאביו (ואם אין אב, מתחת לרבו), בן זוג ואח בשורה של מי שהם קשורים אליו,
  // ומי שידוע רק כהורה של מישהו, בשורה שמעליו. השלשלת קבועה.
  function byLineage(G, gen, fixed) {
    var keys = Object.keys(gen).map(Number);
    function ups(p, t) { return G.P[p].inn.filter(function (e) { return e.t === t && e.a in gen; }).map(function (e) { return gen[e.a]; }); }
    for (var it = 0; it < 40; it++) {
      var ch = false;
      keys.forEach(function (p) {
        if (fixed[p]) return;
        var u = ups(p, 0); if (!u.length) u = ups(p, 1);
        if (!u.length) return;
        var g = Math.max.apply(null, u) + 1;
        if (g !== gen[p]) { gen[p] = g; ch = true; }
      });
      if (!ch) break;
    }
    keys.forEach(function (p) {
      if (fixed[p] || ups(p, 0).length || ups(p, 1).length) return;
      var P = G.P[p], same = [], down = [];
      P.out.concat(P.inn).forEach(function (e) {
        var o = e.a === p ? e.b : e.a; if (!(o in gen)) return;
        if (e.t === 6 || e.t === 3) same.push(gen[o]);
        else if ((e.t === 0 || e.t === 1) && e.a === p) down.push(gen[o]);
      });
      if (same.length) gen[p] = Math.min.apply(null, same);
      else if (down.length) gen[p] = Math.min.apply(null, down) - 1;
    });
    return gen;
  }
  // אב תמיד בשורה שמעל בנו: מורידים את הבן, ואם הבן בשלשלת מעלים את ההורה, עד שאין סתירה
  function parentsAbove(G, gen, fixed) {
    for (var it = 0; it < 60; it++) {
      var ch = false;
      Object.keys(gen).forEach(function (k) {
        var a = +k;
        G.P[a].out.forEach(function (e) {
          if (e.t !== 0 || !(e.b in gen) || gen[e.b] > gen[a]) return;
          if (!fixed[e.b]) { gen[e.b] = gen[a] + 1; ch = true; }
          else if (!fixed[a]) { gen[a] = gen[e.b] - 1; ch = true; }
        });
      });
      if (!ch) break;
    }
    return gen;
  }
  // מי שאין לו קשר לשלשלת: לפי משפחות ובתי מדרש (רכיבים קשורים), הגדולים קודם; הבודדים בסוף
  function clusters(G, list) {
    if (!list.length) return [];
    var inL = {}, par = {};
    list.forEach(function (p) { inL[p] = true; par[p] = p; });
    function f(x) { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }
    var kinds = {};
    list.forEach(function (p) {
      G.P[p].out.forEach(function (e) {
        if (!inL[e.b] || e.t === 2 || e.t >= 7) return;
        par[f(e.a)] = f(e.b);
      });
    });
    var by = {};
    list.forEach(function (p) { var r = f(p); (by[r] = by[r] || []).push(p); });
    var big = [], small = [];
    var pairs = [];
    Object.keys(by).forEach(function (r) {
      var c = by[r];
      if (c.length === 2 && G.P[c[0]].out.concat(G.P[c[0]].inn).some(function (e) { return (e.t === 0 || e.t === 1 || e.t === 4) && (e.a === c[1] || e.b === c[1]); })) pairs.push(c);
      else (c.length >= 3 ? big : small).push(c);
    });
    big = big.map(function (c) {
      var set = {}; c.forEach(function (p) { set[p] = true; });
      // ראש: מי שאין לו אב או רב בקבוצה ויש לו הכי הרבה צאצאים בה. אם לא כולם יוצאים ממנו, הכותרת היא "הקשורים ל..." סביב המרכזי שבהם
      var heads = c.filter(function (p) { return !G.P[p].inn.some(function (e) { return (e.t === 0 || e.t === 1) && set[e.a]; }); });
      var reach = function (h) {
        var seen = {}, q = [h]; seen[h] = 0;
        for (var k = 0; k < q.length; k++) {
          var x = q[k];
          G.P[x].out.forEach(function (e) { if (set[e.b] && !(e.b in seen) && e.t !== 2 && e.t < 7) { seen[e.b] = seen[x] + 1; q.push(e.b); } });
          G.P[x].inn.forEach(function (e) { if (set[e.a] && !(e.a in seen) && (e.t === 3 || e.t === 6)) { seen[e.a] = seen[x]; q.push(e.a); } });
        }
        return seen;
      };
      var best = null, bestN = -1, bestSeen = null;
      (heads.length ? heads : c).forEach(function (h) {
        var sn = reach(h), n = Object.keys(sn).length;
        if (n > bestN || (n === bestN && (G.P[h].fem - G.P[best].fem || G.P[best].deg - G.P[h].deg) > 0)) { best = h; bestN = n; bestSeen = sn; }
      });
      var all = bestN === c.length;
      var head = best;
      if (!all) {
        // הקבוצה מחוברת אבל לא יוצאת מאדם אחד: הכותרת סביב המרכזי, והסדר לפי המרחק ממנו בקשרים
        head = c.slice().sort(function (a, b) { return G.P[b].deg - G.P[a].deg; })[0];
        var dist = {}, q = [head]; dist[head] = 0;
        for (var k = 0; k < q.length; k++) {
          var x = q[k];
          G.P[x].out.concat(G.P[x].inn).forEach(function (e) { var o = e.a === x ? e.b : e.a; if (set[o] && !(o in dist) && e.t !== 2 && e.t < 7) { dist[o] = dist[x] + 1; q.push(o); } });
        }
        bestSeen = dist;
      }
      var fam = false, tea = false;
      c.forEach(function (p) { G.P[p].out.forEach(function (e) { if (!set[e.b]) return; if (e.t === 1) tea = true; else if (e.t !== 2 && e.t < 7) fam = true; }); });
      var rest = c.filter(function (p) { return p !== head; }).sort(function (a, b) {
        return ((bestSeen[a] != null ? bestSeen[a] : 99) - (bestSeen[b] != null ? bestSeen[b] : 99)) || (G.P[b].deg - G.P[a].deg);
      });
      return { head: head, members: [head].concat(rest), kind: !all ? 'rel' : tea && fam ? 'both' : tea ? 'tea' : 'fam' };
    }).sort(function (a, b) { return b.members.length - a.members.length; });
    pairs.forEach(function (c) {
      var up = G.P[c[1]].out.some(function (e) { return e.b === c[0]; }) ? c[1] : c[0];
      big.push({ head: up, members: [up, up === c[0] ? c[1] : c[0]], kind: 'pair' });
    });
    var singles = [].concat.apply([], small).sort(function (a, b) { return G.P[b].deg - G.P[a].deg; });
    if (singles.length) big.push({ head: null, members: singles, kind: 'rest' });
    return big;
  }
  // ---------------------------------------------------------------- עץ
  /*
   * כל תקופה מצוירת כעץ, כמו האילן של דמות אחת: כרטיס לכל אדם, שורה לכל דור, וקווים בין אב לבן ובין רב לתלמיד.
   * בתקופות של השלשלת: השלשלת באמצע, וכל דור בשורה שלו. מי שאין לו קשר לשלשלת: כל משפחה או בית מדרש כעץ קטן משלו.
   * roleOf(p) מחזיר את השורה השנייה בכרטיס ({text}), כדי לחשב את רוחבו.
   */
  var CHANNEL = 120;
  var NODE_H = 48, NODE_GAP = 12, LINE_GAP = 16, ROW_GAP = 62, TREE_GAP = 44, TITLE_H = 40;
  var T_HALF = 900, T_INNER = 2 * T_HALF - 72;
  function cardWidth(name, role) {
    var t = Math.max(String(name).length * 8.4, String(role || '').length * 6.4);
    return Math.max(110, Math.min(340, Math.round(24 + t + 36)));
  }
  // סוגי הקשרים שקובעים את הדורות: אב, רב, חותן, דוד (שורה למטה); אח ובן זוג (אותה שורה); אמר בשם (למטה, חלש)
  var UP = { 0: 1, 1: 1, 4: 1, 5: 1, 2: 1 }, SAME = { 3: 1, 6: 1 };
  function levelsFrom(G, set, seeds) {
    var STEP = { 0: 1, 1: 1, 2: 1, 4: 1, 5: 1, 3: 0, 6: 0 }, DOWN = { 0: 1, 1: 1, 2: 2, 4: 1, 5: 1, 3: 1, 6: 1 };
    var gen = {}, cost = {}, buckets = [[]];
    seeds.forEach(function (s) { gen[s[0]] = s[1]; cost[s[0]] = 0; buckets[0].push(s[0]); });
    function relax(x, y, st, c) {
      if (!set[y]) return;
      var nc = cost[x] + c;
      if (y in cost && cost[y] <= nc) return;
      cost[y] = nc; gen[y] = gen[x] + st;
      (buckets[nc] = buckets[nc] || []).push(y);
    }
    for (var c = 0; c < buckets.length; c++) {
      (buckets[c] || []).forEach(function (x) {
        if (cost[x] !== c) return;
        G.P[x].out.forEach(function (e) { var st = STEP[e.t]; if (st == null) return; relax(x, e.b, st, DOWN[e.t]); });
        G.P[x].inn.forEach(function (e) { var st = STEP[e.t]; if (st == null) return; relax(x, e.a, -st, st ? 10 + DOWN[e.t] : 1); });
      });
    }
    return gen;
  }
  // שורה אחת על קו: כל כרטיס קרוב ככל האפשר ליעד שלו (t), בלי חפיפה ובתוך הגבולות. הפריטים בסדר עולה של היעד
  function place1D(items, lo, hi) {
    var blocks = [], prevT = lo;
    items.forEach(function (it) {
      var t = it.t == null ? prevT + it.w / 2 : Math.max(it.t, prevT - 1e6);
      prevT = t + it.w / 2 + NODE_GAP;
      var b = { xs: [{ t: t, w: it.w, off: 0 }], width: it.w };
      var fit = function (bl) { var sm = 0; bl.xs.forEach(function (x) { sm += x.t - x.w / 2 - x.off; }); bl.S = sm / bl.xs.length; };
      fit(b);
      while (blocks.length) {
        var a = blocks[blocks.length - 1];
        if (b.S >= a.S + a.width + NODE_GAP) break;
        b.xs.forEach(function (x) { x.off += a.width + NODE_GAP; a.xs.push(x); });
        a.width += NODE_GAP + b.width; fit(a); blocks.pop(); b = a;
      }
      blocks.push(b);
    });
    // בתוך הגבולות
    var cur = lo;
    blocks.forEach(function (b) { b.S = Math.max(b.S, cur); cur = b.S + b.width + NODE_GAP; });
    cur = hi;
    for (var i = blocks.length - 1; i >= 0; i--) { var b = blocks[i]; b.S = Math.min(b.S, cur - b.width); cur = b.S - NODE_GAP; }
    var out = [];
    blocks.forEach(function (b) { b.xs.forEach(function (x) { out.push(b.S + x.off + x.w / 2); }); });
    return out;
  }
  function layout(M, G, roleOf) {
    var HALF = T_HALF, INNER = T_INNER;
    var nodes = [], heads = [], subs = [], boxes = [], spineLinks = [], at = {};
    var W = function (p) { var r = roleOf ? roleOf(p) : null; return cardWidth(G.P[p].name, r && r.text); };
    function linked(p) {
      // מי שמעליו או לצדו: הורים, רבותיו, חותנו, מי שאמר בשמו, בן זוגו ואחיו
      var up = [], same = [];
      G.P[p].inn.forEach(function (e) { if (UP[e.t]) up.push({ o: e.a, t: e.t }); else if (SAME[e.t]) same.push(e.a); });
      G.P[p].out.forEach(function (e) { if (SAME[e.t]) same.push(e.b); });
      return { up: up, same: same };
    }
    // סדר שורה: כל אחד קרוב למי שמעליו (ממוצע המקומות), בן הזוג והאחים צמודים אליו
    function orderRow(list, pos) {
      var info = {};
      list.forEach(function (p) {
        var L = linked(p), xs = [], anchor = null, ord = 9;
        L.up.forEach(function (u) { if (u.o in pos) { var w = u.t === 0 ? 3 : u.t === 2 ? 0.5 : 1; for (var i = 0; i < w * 2; i++) xs.push(pos[u.o]); var o = u.t === 0 ? 0 : u.t === 1 ? 1 : 2; if (o < ord) { ord = o; anchor = u.o; } } });
        info[p] = { b: xs.length ? xs.reduce(function (s, v) { return s + v; }, 0) / xs.length : null, anchor: anchor, same: L.same };
      });
      // מי שאין מעליו אף אחד: לצד בן זוגו או אחיו שבשורה
      for (var pass = 0; pass < 2; pass++) list.forEach(function (p) {
        var I = info[p]; if (I.b != null) return;
        for (var i = 0; i < I.same.length; i++) { var J = info[I.same[i]]; if (J && J.b != null) { I.b = J.b; I.anchor = J.anchor; I.partner = I.same[i]; return; } }
      });
      var idx = {}; list.forEach(function (p, i) { idx[p] = i; });
      return list.slice().sort(function (a, b) {
        var A = info[a], B = info[b];
        var ka = A.b == null ? 1e9 : A.b, kb = B.b == null ? 1e9 : B.b;
        // אותו בית: הבעל ואחריו אשתו
        var ra = A.partner != null ? A.partner : a, rb = B.partner != null ? B.partner : b;
        if (ra === rb) return A.partner != null ? 1 : -1;
        if (A.partner != null) ka = info[ra].b == null ? 1e9 : info[ra].b;
        if (B.partner != null) kb = info[rb].b == null ? 1e9 : info[rb].b;
        return (kb - ka) || ((A.anchor || 0) - (B.anchor || 0)) || (idx[ra] - idx[rb]) || (A.partner != null ? 1 : -1);
      }).map(function (p) { return { p: p, b: info[p].b }; });
    }
    // שורה של כרטיסים, מחולקת לשורות משנה שלא עוברות את הרוחב. החזרה: [[{p,w}...]...]
    function wrap(items, cap) {
      var lines = [], cur = [], w = 0;
      items.forEach(function (it) {
        var cw = W(it.p);
        if (cur.length && w + NODE_GAP + cw > cap) { lines.push(cur); cur = []; w = 0; }
        w += (cur.length ? NODE_GAP : 0) + cw; cur.push({ p: it.p, w: cw });
      });
      if (cur.length) lines.push(cur);
      return lines;
    }
    function lineW(line) { return line.reduce(function (s, c) { return s + c.w; }, 0) + NODE_GAP * Math.max(0, line.length - 1); }
    // עץ קטן: שורות לפי הדור, כל שורה במרכז. מחזיר גוש עם מקומות יחסיים
    function smallTree(members, head, cap, compact) {
      var set = {}; members.forEach(function (p) { set[p] = true; });
      var gen = levelsFrom(G, set, [[head, 0]]);
      members.forEach(function (p) { if (!(p in gen)) gen[p] = 0; });
      byLineage(G, gen, {}); parentsAbove(G, gen, {});
      var mn = Infinity; members.forEach(function (p) { mn = Math.min(mn, gen[p]); });
      var rows = [];
      members.forEach(function (p) { var r = gen[p] - mn; (rows[r] = rows[r] || []).push(p); });
      rows = rows.filter(Boolean);
      var pos = {}, out = [], y = NODE_H / 2;
      rows.forEach(function (row) {
        var ord = orderRow(row, pos), total = ord.reduce(function (sum, it) { return sum + W(it.p) + NODE_GAP; }, -NODE_GAP);
        if (total <= cap && !compact) {
          // שורה אחת: כל אחד מתחת למי שמעליו, בלי חפיפה (גושים שנדחפים יחד)
          var blocks = [], prevC = null, prevW = 0;
          ord.forEach(function (it) {
            var w = W(it.p), c = it.b != null ? it.b : (prevC != null ? prevC - prevW / 2 - NODE_GAP - w / 2 : 0);
            prevC = c; prevW = w;
            var b = { items: [{ p: it.p, w: w, c: c, o: 0 }], width: w };
            var fitR = function (bl) { var s0 = 0; bl.items.forEach(function (x) { s0 += x.c + x.w / 2 + x.o; }); bl.R = s0 / bl.items.length; };
            fitR(b);
            while (blocks.length) {
              var a = blocks[blocks.length - 1];
              if (b.R <= a.R - a.width - NODE_GAP) break;
              b.items.forEach(function (x) { x.o += a.width + NODE_GAP; a.items.push(x); });
              a.width += NODE_GAP + b.width; fitR(a);
              blocks.pop(); b = a;
            }
            blocks.push(b);
          });
          blocks.forEach(function (bl) {
            bl.items.forEach(function (x) { var cx = bl.R - x.o - x.w / 2; pos[x.p] = cx; out.push({ p: x.p, x: cx, y: y, w: x.w }); });
          });
          y += NODE_H + LINE_GAP;
        } else {
          wrap(ord, cap).forEach(function (line) {
            var x = lineW(line) / 2;
            line.forEach(function (c) { var cx = x - c.w / 2; pos[c.p] = cx; out.push({ p: c.p, x: cx, y: y, w: c.w }); x -= c.w + NODE_GAP; });
            y += NODE_H + LINE_GAP;
          });
        }
        y += ROW_GAP - LINE_GAP;
      });
      // מרכוז הגוש
      var mnx = Infinity, mxx = -Infinity;
      out.forEach(function (n) { mnx = Math.min(mnx, n.x - n.w / 2); mxx = Math.max(mxx, n.x + n.w / 2); });
      var mid = (mnx + mxx) / 2, wMax = mxx - mnx;
      out.forEach(function (n) { n.x -= mid; });
      return { nodes: out, w: wMax, h: y - NODE_H / 2 - ROW_GAP };
    }
    // רצף של עצים קטנים, מימין לשמאל, במדפים, בין xR ל־xL
    function packer(xR, xL, y0, band) {
      var P = { y: y0, x: xR, shelfH: 0, any: false, bottom: y0 };
      P.add = function (cl) {
        var cap = xR - xL;
        var t = smallTree(cl.members, cl.head, cap);
        if (t.w > cap) t = smallTree(cl.members, cl.head, cap, true);
        var pair = cl.kind === 'pair', th = pair ? 0 : TITLE_H;
        var w = Math.min(cap, pair ? t.w : Math.max(t.w, 220)), h = t.h + th;
        if (P.x - w < xL - 0.5 && P.x < xR) { P.y += P.shelfH + TREE_GAP; P.x = xR; P.shelfH = 0; }
        // אב ובן או רב ותלמיד לבד: בלי כותרת, הכרטיס עצמו אומר מה הקשר
        if (!pair) subs.push({ cluster: cl, n: cl.members.length, x: P.x, x0: P.x - w, y: P.y + 14, band: band });
        var cx = P.x - w / 2;
        t.nodes.forEach(function (n) { var nd = { p: n.p, x: cx + n.x, y: P.y + th + n.y, w: n.w, band: band }; nodes.push(nd); at[n.p] = nd; });
        P.x -= w + TREE_GAP; P.shelfH = Math.max(P.shelfH, h); P.any = true; P.bottom = P.y + P.shelfH;
      };
      return P;
    }
    // הבודדים: שורות מלאות מימין לשמאל
    function flow(list, y0, band, xR, xL) {
      var lines = wrap(list.map(function (p) { return { p: p }; }), xR - xL), y = y0 + NODE_H / 2;
      lines.forEach(function (line) {
        var x = xR;
        line.forEach(function (c) { var nd = { p: c.p, x: x - c.w / 2, y: y, w: c.w, band: band }; nodes.push(nd); at[c.p] = nd; x -= c.w + NODE_GAP; });
        y += NODE_H + LINE_GAP;
      });
      return lines.length ? y - LINE_GAP - NODE_H / 2 : y0;
    }
    // split: השלשלת ממשיכה למטה, ולכן משאירים לה מעבר באמצע
    function clustersBlock(cls, y0, band, split) {
      var trees = cls.filter(function (c) { return c.kind !== 'rest'; }), single = cls.filter(function (c) { return c.kind === 'rest'; })[0];
      var cols = split ? [packer(HALF - 36, CHANNEL, y0, band), packer(-CHANNEL, -HALF + 36, y0, band)] : [packer(HALF - 36, -HALF + 36, y0, band)];
      trees.forEach(function (cl) {
        var c = cols.length > 1 && cols[1].bottom + (cols[1].any ? 0 : 0) < cols[0].bottom ? cols[1] : cols[0];
        c.add(cl);
      });
      var y = Math.max.apply(null, cols.map(function (c) { return c.any ? c.bottom : y0; }));
      if (single) {
        y += trees.length ? TREE_GAP : 0;
        subs.push({ cluster: single, n: single.members.length, x: HALF - 36, x0: split ? CHANNEL : null, y: y + 14, band: band });
        if (split) {
          var half = Math.ceil(single.members.length / 2);
          var y1 = flow(single.members.slice(0, half), y + TITLE_H, band, HALF - 36, CHANNEL);
          var y2 = flow(single.members.slice(half), y + TITLE_H, band, -CHANNEL, -HALF + 36);
          y = Math.max(y1, y2);
        } else y = flow(single.members, y + TITLE_H, band, HALF - 36, -HALF + 36);
      }
      return y;
    }
    var lastSpineBand = -1;
    M.bands.forEach(function (B) { if (B.spine.length) lastSpineBand = B.i; });
    var y = 0, prevSpine = null;
    M.bands.forEach(function (B) {
      if (!B.count) return;
      var top = y;
      heads.push({ band: B, x: HALF - 28, y: top + 38, top: top });
      var y0 = top + 92, yy = y0;
      if (B.chain && B.spine.length) {
        // השלשלת באמצע; כל דור בשורה שלו, מימין ומשמאל לפי מי שמעליו
        var pos = {};
        if (prevSpine) prevSpine.forEach(function (n) { pos[n.p] = n.x; });
        B.rows.forEach(function (rowList, ri) {
          var sp = B.spine[ri - B.rowOff] || [];
          var nn = sp.length, ws = sp.map(W), tw = nn ? ws.reduce(function (s, w) { return s + w; }, 0) + NODE_GAP * (nn - 1) : 0;
          var x = tw / 2, cy = yy + NODE_H / 2, cur = [];
          sp.forEach(function (p, j) {
            var nd = { p: p, x: x - ws[j] / 2, y: cy, w: ws[j], band: B.i, spine: true, row: M.spineNo[p] };
            nodes.push(nd); at[p] = nd; cur.push(nd); x -= ws[j] + NODE_GAP;
          });
          if (nn) {
            if (prevSpine) spineLinks.push({ from: prevSpine, to: cur });
            prevSpine = cur;
          }
          var ord = orderRow(rowList, pos);
          cur.forEach(function (n) { pos[n.p] = n.x; });
          var sides = { '1': [], '-1': [] }, sw = { '1': 0, '-1': 0 };
          ord.forEach(function (it) {
            var s = it.b == null || Math.abs(it.b) < 1 ? (sw['1'] <= sw['-1'] ? 1 : -1) : it.b > 0 ? 1 : -1;
            sides[String(s)].push(it); sw[String(s)] += W(it.p) + NODE_GAP;
          });
          var inner = nn ? Math.max(CHANNEL, tw / 2 + 52) : (B.i < lastSpineBand || ri < B.rowOff + B.spine.length - 1 ? CHANNEL : NODE_GAP / 2), cap = HALF - 36 - inner, lines = 1;
          [1, -1].forEach(function (s) {
            // כל אחד קרוב ככל האפשר למקום שמתחת להוריו או לרבו; אם אין מקום, בשורת משנה
            var key = function (it) { return it.b == null ? 1e9 : s * it.b; };
            var list = sides[String(s)].slice().sort(function (a, b) { return key(a) - key(b); });
            var limit = inner + cap, L = wrap(list, cap);
            L.forEach(function (line, li) {
              var tg = {}; list.forEach(function (it) { tg[it.p] = it.b == null ? null : s * it.b; });
              var ds = place1D(line.map(function (c, i) { return { p: c.p, w: c.w, t: tg[c.p] }; }), inner, limit);
              line.forEach(function (c, i) {
                var nd = { p: c.p, x: s * ds[i], y: cy + li * (NODE_H + LINE_GAP), w: c.w, band: B.i };
                nodes.push(nd); at[c.p] = nd; pos[c.p] = nd.x;
              });
            });
            lines = Math.max(lines, L.length);
          });
          yy += lines * (NODE_H + LINE_GAP) - LINE_GAP + ROW_GAP;
        });
        yy -= ROW_GAP;
        if (B.clusters && B.clusters.length) yy = clustersBlock(B.clusters, yy + TREE_GAP, B.i, B.i < lastSpineBand);
      } else if (B.groups) {
        B.groups.forEach(function (gp, gi) {
          subs.push({ text: gp.title, n: gp.members.length, x: HALF - 36, y: yy + 14, band: B.i, tribe: true });
          yy = clustersBlock(clusters(G, gp.members), yy + TITLE_H, B.i, false);
          if (gi < B.groups.length - 1) yy += TREE_GAP;
        });
      } else {
        var cls = B.clusters && B.clusters.length ? B.clusters : clusters(G, B.members);
        yy = clustersBlock(cls, yy, B.i, B.i < lastSpineBand);
      }
      var bottom = yy + 34;
      boxes.push({ band: B.i, top: top, h: bottom - top });
      heads[heads.length - 1].h = bottom - top;
      y = bottom + BAND_GAP;
    });
    return { nodes: nodes, at: at, heads: heads, subs: subs, boxes: boxes, spineLinks: spineLinks,
      box: { x: -HALF, y: 0, w: 2 * HALF, h: Math.max(0, y - BAND_GAP) }, NODE_H: NODE_H, HALF: HALF };
  }

  // התקופה שבאמצע המסך (לכותרת הצפה)
  function bandAt(L, y) {
    for (var i = 0; i < L.boxes.length; i++) { var b = L.boxes[i]; if (y < b.top + b.h + BAND_GAP) return b.band; }
    return L.boxes.length ? L.boxes[L.boxes.length - 1].band : -1;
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
  var api = { build: build, genLabel: genLabel, gem: gem, layout: layout, bandAt: bandAt, cardWidth: cardWidth, clusters: clusters };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KDEras = api;
})(this);
