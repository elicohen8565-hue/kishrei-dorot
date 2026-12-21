/* קשרי דורות — עץ לפי תקופות: פריסה טהורה (בלי DOM), כדי שאפשר לבדוק אותה. */
(function (root) {
  'use strict';

  var SN_W = 172, SN_H = 46, SN_GAP = 12;     // צומת בשלשלת
  var CH_W = 158, CH_H = 36, GX = 10, GY = 10; // דמות ברצועה
  var SIDE_COLS = 3;                          // עמודות מכל צד של השלשלת
  var SPINE_HALF = (3 * SN_W + 2 * SN_GAP) / 2;
  var GRID_IN = SPINE_HALF + 40;              // מרחק הדמויות מאמצע העמוד
  var HALF = GRID_IN + SIDE_COLS * CH_W + (SIDE_COLS - 1) * GX + 36;
  var FULL_COLS = Math.floor((2 * HALF - 72 + GX) / (CH_W + GX));
  var HEAD_H = 92, PAD_B = 34, BAND_GAP = 18, SUB_H = 40;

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
      var n = B.spine.length;
      B.rows = B.spine.map(function () { return []; }); B.rest = [];
      B.members.forEach(function (p) {
        if (!(p in gen)) { B.rest.push(p); return; }
        B.rows[Math.max(0, Math.min(n - 1, gen[p]))].push(p);
      });
      B.clusters = clusters(G, B.rest);
    });
    bands.forEach(function (B) { if (!B.spine.length && !B.groups && B.members.length > 12) B.clusters = clusters(G, B.members); });
    var firstSp = -1, lastSp = -1;
    bands.forEach(function (B, i) { if (B.spine.length) { if (firstSp < 0) firstSp = i; lastSp = i; } });
    bands.forEach(function (B, i) { B.chain = i >= firstSp && i <= lastSp; });
    return { bands: bands, inSpine: inSpine, spineNo: spineNo, spineCount: (d.spine || []).length, notes: notes, how: d.bandHow || [], spineSrc: d.spineSrc || {} };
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
    Object.keys(by).forEach(function (r) { var c = by[r]; (c.length >= 3 ? big : small).push(c); });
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
    var singles = [].concat.apply([], small).sort(function (a, b) { return G.P[b].deg - G.P[a].deg; });
    if (singles.length) big.push({ head: null, members: singles, kind: 'rest' });
    return big;
  }
  function layout(M) {
    var y = 0, nodes = [], chips = [], heads = [], links = [], subs = [], boxes = [];
    var prevRow = null;
    M.bands.forEach(function (B) {
      if (!B.count) return;
      var top = y;
      var head = { band: B, x: HALF - 28, y: top + 38, top: top };
      heads.push(head);
      var y0 = top + HEAD_H;
      var h = 0;
      if (B.chain) {
        // ליד כל דור בשלשלת: בני משפחתו ותלמידיו. את מי שאין לו קשר לשלשלת, אחרי הדור האחרון
        var yy = y0, per = 2 * SIDE_COLS;
        var blocks = (B.rows || []).map(function (list, r) { return { list: list, spine: B.spine[r] }; });
        if (!B.spine.length) blocks = B.clusters && B.clusters.length ? [] : [{ list: B.members, spine: null }];
        blocks.forEach(function (bk, bi) {
          var rows = Math.ceil(bk.list.length / per);
          bk.list.forEach(function (p, k) {
            var row = Math.floor(k / per), w = k % per;
            var side = w % 2 === 0 ? 1 : -1, col = Math.floor(w / 2);
            var cx = side * (GRID_IN + col * (CH_W + GX) + CH_W / 2);
            chips.push({ p: p, x: cx, y: yy + (bk.spine ? (SN_H - CH_H) / 2 : 0) + row * (CH_H + GY) + CH_H / 2, w: CH_W, band: B.i });
          });
          var gridH = rows ? rows * (CH_H + GY) - GY + (bk.spine ? (SN_H - CH_H) / 2 : 0) : 0;
          if (bk.spine) {
            var cy = yy + SN_H / 2, nn = bk.spine.length, tw = nn * SN_W + (nn - 1) * SN_GAP;
            var cur = bk.spine.map(function (p, j) {
              var nd = { p: p, x: tw / 2 - SN_W / 2 - j * (SN_W + SN_GAP), y: cy, w: SN_W, band: B.i, spine: true, row: M.spineNo[p] };
              nodes.push(nd); return nd;
            });
            if (prevRow) links.push({ from: prevRow, to: cur });
            prevRow = cur;
          }
          yy += Math.max(bk.spine ? SN_H : 0, gridH) + (bi < blocks.length - 1 ? 30 : 0);
        });
        // מי שאין לו קשר לשלשלת: כל משפחה או בית מדרש בגוש אחד, בצד שהוא קצר יותר
        if (B.clusters && B.clusters.length) {
          var colY = { '1': yy + 26, '-1': yy + 26 };
          var singles = B.clusters.filter(function (cl) { return cl.kind === 'rest'; })[0];
          B.clusters.forEach(function (cl) {
            if (cl.kind === 'rest') return;
            var side = colY['1'] <= colY['-1'] ? 1 : -1, yc = colY[String(side)];
            var xr = side === 1 ? HALF - 36 : -GRID_IN;
            subs.push({ cluster: cl, n: cl.members.length, x: xr, x0: xr - (SIDE_COLS * CH_W + (SIDE_COLS - 1) * GX), y: yc + 14, band: B.i });
            yc += SUB_H;
            cl.members.forEach(function (p, k) {
              var row = Math.floor(k / SIDE_COLS), col = k % SIDE_COLS;
              chips.push({ p: p, x: xr - CH_W / 2 - col * (CH_W + GX), y: yc + row * (CH_H + GY) + CH_H / 2, w: CH_W, band: B.i, head: k === 0 && cl.kind !== 'rest' });
            });
            yc += Math.ceil(cl.members.length / SIDE_COLS) * (CH_H + GY) - GY + 30;
            colY[String(side)] = yc;
          });
          yy = Math.max(colY['1'], colY['-1']) - 30;
          if (singles) {
            yy += B.clusters.length > 1 ? 30 : 26;
            subs.push({ cluster: singles, n: singles.members.length, x: HALF - 36, x0: GRID_IN, y: yy + 14, band: B.i });
            yy += SUB_H;
            var rows2 = Math.ceil(singles.members.length / per);
            singles.members.forEach(function (p, k) {
              var row = Math.floor(k / per), w = k % per, side = w < SIDE_COLS ? 1 : -1, col = w % SIDE_COLS;
              var xr = side === 1 ? HALF - 36 : -GRID_IN;
              chips.push({ p: p, x: xr - CH_W / 2 - col * (CH_W + GX), y: yy + row * (CH_H + GY) + CH_H / 2, w: CH_W, band: B.i });
            });
            yy += rows2 * (CH_H + GY) - GY;
          }
        }
        h = yy - y0;
      } else if (B.groups) {
        var yy = y0;
        B.groups.forEach(function (gp) {
          subs.push({ text: gp.title, n: gp.members.length, x: HALF - 36, y: yy + 14, band: B.i });
          yy += SUB_H;
          yy = fullGrid(gp.members, yy, B.i) + 22;
        });
        h = yy - y0 - 22;
      } else if (B.clusters) {
        // תקופה בלי שלשלת: כל בית מדרש או משפחה בגוש אחד, בשלושה טורים; הבודדים בסוף לרוחב כל העמוד
        var LANES = 3, laneW = SIDE_COLS * CH_W + (SIDE_COLS - 1) * GX, laneGap = (2 * HALF - 72 - LANES * laneW) / (LANES - 1);
        var laneY = []; for (var ln = 0; ln < LANES; ln++) laneY.push(y0);
        var single = null;
        B.clusters.forEach(function (cl) {
          if (cl.kind === 'rest') { single = cl; return; }
          var li = laneY.indexOf(Math.min.apply(null, laneY)), yc = laneY[li];
          var xr = HALF - 36 - li * (laneW + laneGap);
          subs.push({ cluster: cl, n: cl.members.length, x: xr, x0: xr - laneW, y: yc + 14, band: B.i });
          yc += SUB_H;
          cl.members.forEach(function (p, k) {
            var row = Math.floor(k / SIDE_COLS), col = k % SIDE_COLS;
            chips.push({ p: p, x: xr - CH_W / 2 - col * (CH_W + GX), y: yc + row * (CH_H + GY) + CH_H / 2, w: CH_W, band: B.i, head: k === 0 });
          });
          laneY[li] = yc + Math.ceil(cl.members.length / SIDE_COLS) * (CH_H + GY) - GY + 30;
        });
        var yb = Math.max.apply(null, laneY);
        if (single) {
          if (yb > y0) yb += 0;
          subs.push({ cluster: single, n: single.members.length, x: HALF - 36, y: yb + 14, band: B.i });
          yb = fullGrid(single.members, yb + SUB_H, B.i);
        } else yb -= 30;
        h = yb - y0;
      } else {
        h = fullGrid(B.members, y0, B.i) - y0;
      }
      var bottom = y0 + h + PAD_B;
      boxes.push({ band: B.i, top: top, h: bottom - top });
      head.h = bottom - top;
      y = bottom + BAND_GAP;
    });
    function fullGrid(list, y0, bi) {
      var rows = Math.ceil(list.length / FULL_COLS);
      list.forEach(function (p, k) {
        var row = Math.floor(k / FULL_COLS), col = k % FULL_COLS;
        chips.push({ p: p, x: HALF - 36 - CH_W / 2 - col * (CH_W + GX), y: y0 + row * (CH_H + GY) + CH_H / 2, w: CH_W, band: bi });
      });
      return y0 + (rows ? rows * (CH_H + GY) - GY : 0);
    }
    return { nodes: nodes, chips: chips, heads: heads, links: links, subs: subs, boxes: boxes,
      box: { x: -HALF, y: 0, w: 2 * HALF, h: Math.max(0, y - BAND_GAP) }, SN_H: SN_H, CH_H: CH_H, HALF: HALF };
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
  var api = { GRID_IN: GRID_IN, build: build, genLabel: genLabel, gem: gem, layout: layout, bandAt: bandAt, SN_W: SN_W, CH_W: CH_W };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KDEras = api;
})(this);
