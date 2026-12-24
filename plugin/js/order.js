/* קשרי דורות — "סדר הדורות": כל הדמויות ברשימה אחת, מהמוקדם למאוחר. פריסה טהורה (בלי DOM), כדי שאפשר לבדוק אותה.
 *
 * שנת לידה כתובה רק אצל מעטים, ולכן הסדר נקבע כך:
 * 1. לפי התקופה (התקופות של "כל הדורות", מאדם הראשון ואילך).
 * 2. בתוך התקופה: מי שסדר הדורות כותב לו שנה, לפי השנה הזאת (בדרך כלל זמן פעילותו).
 *    מי שאין לו שנה מקבל מקום לפי אביו, רבו, בנו או תלמידו שיש להם שנה.
 * 3. בתקופה שאין בה שנים כלל (התנ"ך, התנאים, האמוראים): לפי הדורות, האב והרב לפני הבן והתלמיד,
 *    ושלשלת הקבלה לפי סדרה.
 * מי שאין לו שום קשר שקובע את מקומו בתוך התקופה בא בסוף התקופה, בקבוצה נפרדת.
 */
(function (root) {
  'use strict';

  // סדר התקופות בזמן. "ביוחסין שבדברי הימים" אחרי ימי הבית הראשון, ו"חכמי התלמוד והמדרש בלי תקופה מפורשת" אחרי האמוראים
  function bandOrder(n, d) {
    var title = function (i) { return (d.bands[i] || [''])[0]; };
    var yuch = -1, talm = -1, amor = -1, churban = -1;
    for (var i = 0; i < n; i++) {
      var t = title(i);
      if (/יוחסין שבדברי הימים/.test(t)) yuch = i;
      else if (/חכמי התלמוד והמדרש/.test(t)) talm = i;
      else if (/^האמוראים/.test(t)) amor = i;
      else if (/חורבן הבית/.test(t)) churban = i;
    }
    var out = [];
    for (var j = 0; j < n; j++) {
      if (j === yuch || j === talm) continue;
      out.push(j);
      if (j === churban && yuch >= 0) out.push(yuch);
      if (j === amor && talm >= 0) out.push(talm);
    }
    if (yuch >= 0 && out.indexOf(yuch) < 0) out.push(yuch);
    if (talm >= 0 && out.indexOf(talm) < 0) out.push(talm);
    return out;
  }

  // סדר ספרי התנ"ך לפי הסיפור. דברי הימים בסוף, כי הוא חוזר על הכתוב
  var TANACH = ['בראשית', 'שמות', 'ויקרא', 'במדבר', 'דברים', 'יהושע', 'שופטים', 'רות', 'שמואל א', 'שמואל ב', 'מלכים א', 'מלכים ב',
    'ישעיה', 'ירמיה', 'יחזקאל', 'הושע', 'יואל', 'עמוס', 'עובדיה', 'יונה', 'מיכה', 'נחום', 'חבקוק', 'צפניה', 'איוב', 'משלי', 'תהלים',
    'איכה', 'קהלת', 'שיר השירים', 'דניאל', 'אסתר', 'חגי', 'זכריה', 'מלאכי', 'עזרא', 'נחמיה', 'דברי הימים א', 'דברי הימים ב'];
  var GEM = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ל': 30, 'מ': 40, 'נ': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'צ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
  function gem(s) { var n = 0; String(s || '').replace(/[^א-ת]/g, '').split('').forEach(function (c) { n += GEM[c] || 0; }); return n; }
  // המקום הראשון בסיפור שבו כתוב קשר שלו: ספר, פרק ופסוק
  function storyPos(G, p) {
    var best = Infinity, P = G.P[p];
    P.inn.concat(P.out).forEach(function (e) {
      if (e.t === 2 || e.t >= 7) return;
      (e.refs || []).forEach(function (r) {
        var bk = G.books[r[0]]; if (!bk || bk.c !== 'תנ"ך') return;
        var bi = TANACH.indexOf(bk.n); if (bi < 0) return;
        var cv = String(r[1] || '').split(/[,:]/);
        var v = bi * 100000 + gem(cv[0]) * 200 + gem(cv[1]);
        if (v < best) best = v;
      });
    });
    return best;
  }

  var GEN = 25; // שנים בין דור לדור, רק כדי לשבץ מי שאין לו שנה ליד קרוביו. לא מוצג כשנה

  function build(G) {
    var d = G.data;
    if (!d.bands || !d.band) return null;
    var nB = d.bands.length;
    var bandOf = function (p) { var b = d.band[p]; return b == null ? -1 : b; };
    var yearOf = {}; (d.year || []).forEach(function (x) { yearOf[x[0]] = x[1]; });
    var spineRow = {}; (d.spine || []).forEach(function (row, r) { row[1].forEach(function (p) { spineRow[p] = r; }); });
    var members = []; for (var b = 0; b < nB; b++) members.push([]);
    G.P.forEach(function (P, p) { var b = bandOf(p); if (b >= 0 && b < nB) members[b].push(p); });

    // קשרים שקובעים קודם ואחר: אב לפני בנו, רב לפני תלמידו (רק בתוך אותה תקופה)
    function links(p) {
      var up = [], down = [], P = G.P[p];
      P.inn.forEach(function (e) { if ((e.t === 0 || e.t === 1) && e.a !== p) up.push(e.a); });
      P.out.forEach(function (e) { if ((e.t === 0 || e.t === 1) && e.b !== p) down.push(e.b); });
      return { up: up, down: down };
    }

    var sections = [];
    bandOrder(nB, d).forEach(function (b) {
      var list = members[b]; if (!list.length) return;
      var inB = {}; list.forEach(function (p) { inB[p] = true; });
      var L = {}; list.forEach(function (p) { var l = links(p); L[p] = { up: l.up.filter(function (q) { return inB[q]; }), down: l.down.filter(function (q) { return inB[q]; }) }; });
      var hasYears = list.some(function (p) { return yearOf[p]; });
      var key = {}, placed = {};
      var tanach = list.every(function (p) { return G.eras[G.P[p].era] === 'תנ"ך'; });
      if (tanach) {
        // תנ"ך: לפי המקום הראשון בסיפור שבו כתוב קשר שלו
        list.forEach(function (p) { var v = storyPos(G, p); if (v < Infinity) { key[p] = v; placed[p] = true; } });
      } else if (hasYears) {
        // שנה כתובה, ומי שאין לו: לפי קרוביו שיש להם שנה (ממוצע), כמה סבבים
        list.forEach(function (p) { if (yearOf[p]) { key[p] = yearOf[p]; placed[p] = true; } });
        for (var round = 0; round < 6; round++) {
          var add = {};
          list.forEach(function (p) {
            if (p in key) return;
            var s = 0, n = 0;
            L[p].up.forEach(function (q) { if (q in key) { s += key[q] + GEN; n++; } });
            L[p].down.forEach(function (q) { if (q in key) { s += key[q] - GEN; n++; } });
            if (n) add[p] = s / n;
          });
          var any = false; Object.keys(add).forEach(function (p) { key[p] = add[p]; placed[p] = true; any = true; });
          if (!any) break;
        }
      } else {
        // דורות: השלשלת לפי סדרה, ומהם הלאה: הבן אחרי אביו, התלמיד אחרי רבו
        var gen = {};
        list.forEach(function (p) { if (p in spineRow) gen[p] = spineRow[p]; });
        var base = Object.keys(gen).length ? Math.min.apply(null, Object.keys(gen).map(function (k) { return gen[k]; })) : 0;
        Object.keys(gen).forEach(function (k) { gen[k] -= base; });
        // שורשים בלי שלשלת: מתחילים מדור 0
        var anyAnchor = Object.keys(gen).length > 0;
        if (!anyAnchor) list.forEach(function (p) { if (!L[p].up.length && L[p].down.length) gen[p] = 0; });
        for (var it = 0; it < 60; it++) {
          var changed = false;
          list.forEach(function (p) {
            if (p in spineRow) return;
            L[p].up.forEach(function (q) { if (q in gen && (!(p in gen) || gen[p] < gen[q] + 1)) { gen[p] = gen[q] + 1; changed = true; } });
            if (!(p in gen)) {
              var m = null; L[p].down.forEach(function (q) { if (q in gen) m = m == null ? gen[q] - 1 : Math.min(m, gen[q] - 1); });
              if (m != null) { gen[p] = m; changed = true; }
            }
          });
          if (!changed) break;
        }
        list.forEach(function (p) { if (p in gen) { key[p] = gen[p]; placed[p] = true; } });
      }
      var main = list.filter(function (p) { return placed[p]; });
      var rest = list.filter(function (p) { return !placed[p]; });
      var byName = function (a, c) { return G.P[a].name < G.P[c].name ? -1 : G.P[a].name > G.P[c].name ? 1 : 0; };
      main.sort(function (a, c) {
        return (key[a] - key[c]) || ((a in spineRow ? 0 : 1) - (c in spineRow ? 0 : 1)) || ((a in spineRow && c in spineRow) ? spineRow[a] - spineRow[c] : 0) ||
          ((yearOf[a] ? 0 : 1) - (yearOf[c] ? 0 : 1)) || (G.P[c].deg - G.P[a].deg) || byName(a, c);
      });
      rest.sort(byName);
      var groups = null;
      if (d.bandSub && list.some(function (p) { return d.bandSub[p] >= 0; })) {
        var by = {}; main.concat(rest).forEach(function (p) { var s2 = d.bandSub[p]; (by[s2] = by[s2] || []).push(p); });
        groups = Object.keys(by).map(Number).sort(function (a, c) { return a - c; }).map(function (s2) { return { title: (d.tribes || [])[s2] || '', rows: by[s2] }; });
      }
      sections.push({ band: b, title: d.bands[b][0], sub: d.bands[b][1] || '', rows: main, rest: rest, years: hasYears, tanach: tanach, groups: groups });
    });
    return { sections: sections, yearOf: yearOf, spineRow: spineRow };
  }

  // שנה עברית: 4856 → ד'תתנ"ו
  var ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'], HUND = ['', 'ק', 'ר', 'ש', 'ת'];
  function hebNum(n) {
    var s = '';
    while (n >= 400) { s += 'ת'; n -= 400; }
    if (n >= 100) { s += HUND[Math.floor(n / 100)]; n %= 100; }
    if (n === 15) s += 'טו'; else if (n === 16) s += 'טז'; else { s += TENS[Math.floor(n / 10)] + ONES[n % 10]; }
    return s;
  }
  function hebYear(y) {
    if (!y) return '';
    var th = Math.floor(y / 1000), r = y % 1000;
    var s = hebNum(r);
    s = s.length > 1 ? s.slice(0, -1) + '"' + s.slice(-1) : s + "'";
    return (th ? ONES[th] + "'" : '') + s;
  }

  var api = { build: build, hebYear: hebYear, bandOrder: bandOrder };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KDOrder = api;
})(this);
