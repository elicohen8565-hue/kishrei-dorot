// בדיקות ממשק ונתונים: jsdom + אוצריא מדומה. הרצה: node tests/ui.test.js
'use strict';
const fs = require('fs'), path = require('path');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const ROOT = path.join(__dirname, '..', 'plugin');
let fails = 0, passes = 0;
function check(c, label) { if (c) passes++; else { fails++; console.log('FAIL ' + label); } }

// ---------------- נתונים
const DATA = (() => { const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8'))(w); return w.KD_DATA; })();
const KG = require(path.join(ROOT, 'js/graph.js'));
const G = KG.build(DATA);
check(G.P.length > 500, 'יש מאות דמויות: ' + G.P.length);
check(G.E.every(e => e.refs.length >= 1), 'לכל קשר יש לפחות מקור אחד');
check(G.E.every(e => e.a !== e.b), 'אין קשר של אדם לעצמו');
const ORDER = { 'תנ"ך': 1, 'משנה': 2, 'תוספתא': 3, 'סדר עולם': 3.4, 'סדר עולם זוטא': 3.45, 'מדרש': 3.5, 'זוהר': 3.7, 'ירושלמי': 4, 'בבלי': 5, 'אגרת רב שרירא': 5.2, 'ראשונים': 5.5, 'רמב"ם': 6, 'שער הגלגולים': 7, 'סדר הדורות': 8, 'קורא הדורות': 8.5, 'שם הגדולים': 8.9, 'שבחי הבעש"ט': 9, 'ילקוט יוסף': 9.5, 'תשובות הגאונים': 6.0, 'ספרי החיד"א': 9.2, 'חיי מוהר"ן': 9.3, 'ראשונים על המשנה': 6.6, 'ראשונים על התלמוד': 5.45, 'אחרונים על התלמוד': 7.3, 'מפרשי המדרש': 7.4, 'אחרונים על המשנה': 7.2, 'שו"ת ראשונים': 6.2, 'שו"ת אחרונים': 8.1, 'ספרי קבלה': 7.05, 'ספרי מחשבה ומוסר': 7.6, 'ספרי חסידות': 9.4, 'ספרי הלכה ראשונים': 6.4, 'ספרי הלכה אחרונים': 8.15 };
// מדרשי הלכה לפני הזוהר והירושלמי, ומדרשי אגדה אחרי הירושלמי: בודקים את הסדר בלי המדרשים, ואת המדרשים לפי מקומם בטבלת הספרים
const MAIN = e => e.refs.filter(r => !/^(מדרש|זוהר)$/.test(DATA.books[r[0]].c));
const CMORD = { 'מלבי"ם': 8.7, 'מצודת דוד': 8.2, 'רלב"ג': 6.3, 'רש"י': 5.45, 'אבן עזרא': 5.55, 'חומת אנך': 8.3, 'רב סעדיה גאון': 5.0, 'רד"ק': 5.95, 'אברבנאל': 6.6, 'אגרת שמואל': 7.05, 'אמרי יושר': 7.3, 'מגילת סתרים': 8.0, 'נחל אשכול': 8.4, 'ישע אלהים': 7.1, 'מנות הלוי': 7.0, 'תורה תמימה': 9.0, 'אבן עזרא מהדורא תניינא': 5.55, 'חבצלת השרון': 8.5, 'משאת משה': 7.15, 'עיני משה': 7.5, 'יוסף אבן יחיא': 6.8, 'אור החיים': 7.9, 'גור אריה': 6.9, 'העמק דבר': 8.8, 'הרחב דבר': 8.8, 'כלי יקר': 7.2, 'בעל הטורים': 6.2, 'דעת זקנים': 6.15, 'ספורנו': 6.7, 'קיצור בעל הטורים': 6.2, 'רבנו חננאל': 5.2, 'רמב"ן': 6.1, 'רשב"ם': 5.5, 'אור המאיר': 8.6, 'מצודת ציון': 8.25, 'אבי עזר': 8.0, 'אדרת אליהו (ר יוסף חיים)': 8.0, 'אדרת אליהו': 8.0, 'אהבת יהונתן': 8.0, 'אהל יעקב': 8.0, 'אור חדש': 8.0, 'אלון בכות': 8.0, 'אם למקרא': 8.0, 'פלגי מים': 8.0, 'צרור המור': 6.5, 'תעלומות חכמה': 8.0, 'ארץ חמדה': 8.0, 'בית הלוי': 8.0, 'בעלי ברית אברם': 8.0, 'הכתב והקבלה': 8.0, 'נחל קדומים': 8.0, 'נחל שורק': 8.0, 'פני דוד': 8.0, 'צוארי שלל': 8.0, 'ראש דוד': 8.0, 'חנוכת התורה': 8.0, 'חתם סופר': 8.0, 'יריעות שלמה': 8.0, 'לבוש האורה': 8.0, 'לחם דמעה': 8.0, 'מזרחי': 6.5, 'מחיר יין': 8.0, 'מיני תרגומא': 8.0, 'אילת השחר (מלבים)': 8.7, 'מלבים באור המילות': 8.7, 'משך חכמה': 8.0, 'משכיל לדוד': 8.0, 'נתינה לגר': 8.0, 'צפנת פענח': 8.0, 'שפתי חכמים': 8.0, 'תיבת גמא': 8.0, 'תפארת יהונתן': 8.0, 'דברים טובים': 8.5, 'דברים ניחומים': 8.5, 'חלקת מחוקק': 8.5, 'רב פנינים': 8.5, 'רוממות אל': 8.5, 'שושנת העמקים': 8.5, 'תורת משה - אלשיך': 8.5, 'בכור שור': 5.9, 'ברטנורא': 6.0, 'הדר זקנים': 6.0, 'הטור הארוך': 6.0, 'חזקוני': 6.05, 'משמיע ישועה': 6.0, 'עזרא בן שלמה': 6.0, 'עטרת זקנים': 6.0, 'פענח רזא': 6.0, 'רא"ש': 6.0, 'רבנו בחיי': 6.05, 'ריב"א': 6.0, 'רלבג אסתר': 6.3, 'רלבג קהלת': 6.3, 'רלבג רות': 6.3, 'רלבג שיר השירים': 6.3, 'שלום אסתר': 6.0, 'תולדות יצחק': 6.5 };
const ORD = b => /על התנ"ך$/.test(b.c) ? CMORD[b.n.split(' על ')[0]] : ORDER[b.c];
check(G.E.every(e => MAIN(e).every((r, i, L) => i === 0 || ORD(DATA.books[r[0]]) >= ORD(DATA.books[L[i - 1][0]]))), 'המקורות ממוינים לפי סדר הספרים');
check(DATA.books.every(b => ORD(b) != null), 'לכל ספר יש מקום בסדר הדורות');
check(new Set(G.P.map(p => p.name)).size === G.P.length, 'אין שני צמתים באותו שם');
function find(name) { return G.P.find(p => p.name === name); }
function has(t, a, b) { const A = find(a), B = find(b); return !!(A && B && A.out.some(e => e.t === t && e.b === B.i)); }
check(has(KG.TYPE.PARENT, 'ישי', 'דוד'), 'ישי אביו של דוד');
check(has(KG.TYPE.PARENT, 'אברהם', 'יצחק'), 'אברהם אביו של יצחק');
check(has(KG.TYPE.TEACHER, 'הלל', 'רבן יוחנן בן זכאי'), 'הלל רבו של רבן יוחנן בן זכאי');
check(has(KG.TYPE.TEACHER, 'רבי אליעזר', 'רבי עקיבא'), 'רבי אליעזר רבו של רבי עקיבא');
check(has(KG.TYPE.TEACHER, 'רבה', 'אביי'), 'רבה רבו של אביי');
check(has(KG.TYPE.PARENT, 'רב הונא', 'רבה בר רב הונא'), 'רב הונא אביו של רבה בר רב הונא');
check(has(KG.TYPE.QUOTE, 'שמואל', 'רב יהודה'), 'רב יהודה אומר בשם שמואל');
check(!has(KG.TYPE.PARENT, 'רבי יוסי', 'רבי יוחנן'), 'אין קשר אב שגוי בין רבי יוסי לרבי יוחנן');
check(!find('לוי') || !has(KG.TYPE.PARENT, 'יעקב', 'לוי') || find('לוי').era === 0, 'לוי בן יעקב נפרד מלוי האמורא');
check(KG.search(G, 'עקיבא')[0].name === 'רבי עקיבא', 'חיפוש "עקיבא" מוצא את רבי עקיבא ראשון');
check(KG.search(G, 'ר\' עקיבא')[0].name === 'רבי עקיבא', 'חיפוש עם קיצור ר\'');
check(KG.search(G, 'אביי')[0].name === 'אביי', 'חיפוש אביי');
// גלגולי נשמות
check(has(KG.TYPE.GILGUL, 'רבן יוחנן בן זכאי', 'רבי עקיבא'), 'שער הגלגולים: רבי עקיבא גלגול ריב"ז');
check(has(KG.TYPE.GILGUL, 'בבא בן בוטא', 'רב ששת'), 'שער הגלגולים: רב ששת גלגול בבא בן בוטא');
check(has(KG.TYPE.GILGUL, 'תרח', 'איוב'), 'שער הגלגולים: איוב גלגול תרח');
check(has(KG.TYPE.IBBUR, 'דוד', 'יונתן'), 'שער הגלגולים: עיבור דוד ביונתן');
check(has(KG.TYPE.SHORESH, 'יששכר', 'רבי עקיבא'), 'שער הגלגולים: רבי עקיבא משורש יששכר');
check(G.E.filter(e => KG.isSoul(e.t)).every(e => e.refs.every(r => DATA.books[r[0]].c === 'שער הגלגולים' && /^הקדמה /.test(r[1]))), 'כל קשר נשמה עם הקדמה ופסקה בשער הגלגולים');
check(G.E.some(e => e.t === KG.TYPE.IBBUR && /d/.test(e.f)), 'יש קשר נשמה שמסומן בספק ("כמדומה")');
// נשים
check(find('רבקה') && find('רבקה').fem && has(KG.TYPE.PARENT, 'רבקה', 'יעקב'), 'רבקה אמו של יעקב');
check(has(KG.TYPE.SPOUSE, 'יצחק', 'רבקה'), 'רבקה אשת יצחק');
check(has(KG.TYPE.SPOUSE, 'רבי מאיר', 'ברוריה') && has(KG.TYPE.PARENT, 'רבי חנינא בן תרדיון', 'ברוריה'), 'ברוריה אשת רבי מאיר ובת רבי חנינא בן תרדיון');
check(G.P.filter(p => p.fem).length >= 40, 'נשים במאגר: ' + G.P.filter(p => p.fem).length);
check(KG.relationText(G, G.E.find(e => e.t === KG.TYPE.PARENT && G.P[e.a].name === 'רבקה' && G.P[e.b].name === 'יעקב')) === 'רבקה — אמו של יעקב', 'ניסוח בלשון נקבה: אמו');
check(KG.kinWord(G, G.E.find(e => e.t === KG.TYPE.PARENT && G.P[e.a].name === 'לאה' && G.P[e.b].name === 'דינה'), find('דינה').i) === 'בתה', 'ניסוח: דינה בתה של לאה');
// מדרש וזוהר
check(DATA.books.some(b => b.c === 'מדרש' && b.n === 'בראשית רבה') && G.E.some(e => e.refs.some(r => DATA.books[r[0]].c === 'מדרש')), 'סריקה רחבה: מקורות ממדרשים');
check(G.E.some(e => e.refs.some(r => DATA.books[r[0]].c === 'זוהר')), 'סריקה רחבה: מקורות מהזוהר');
// עץ מלא
const full = KG.neighborhood(G, find('דוד').i, { depth: KG.DEPTH_ALL });
const ups = full.filter(g => g.row < 0).map(g => g.row);
check(Math.min.apply(null, ups) <= -8, 'עץ מלא של דוד מגיע עד ' + (-Math.min.apply(null, ups)) + ' דורות אחורה');
check(full.some(g => g.row < -2 && g.items.some(it => G.P[it.p].name === 'יהודה')), 'בעץ המלא של דוד מופיע יהודה בן יעקב');
const two = KG.neighborhood(G, find('דוד').i, { depth: 2 });
check(Math.min.apply(null, two.map(g => g.row)) === -2, 'שני דורות: לא יותר מדור שני');
const LF = KG.layout(G, find('דוד').i, full, {}, null, KG.DEPTH_ALL);
let ovF = 0;
LF.nodes.forEach((a, i) => LF.nodes.forEach((b, j) => { if (i < j && a.y === b.y && Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1) ovF++; }));
check(ovF === 0, 'בעץ המלא אין צמתים חופפים');
const soulChain = KG.neighborhood(G, find('רבי עקיבא').i, { depth: KG.DEPTH_ALL, fam: false, tea: false, quo: false });
check(soulChain.some(g => g.items.some(it => G.P[it.p].name === 'קין')) && soulChain.some(g => g.items.some(it => G.P[it.p].name === 'רבי חיים ויטאל')), 'שרשרת הגלגולים של רבי עקיבא: מקין ועד רבי חיים ויטאל');
const groups = KG.neighborhood(G, find('אביי').i, { depth: 2 });
check(groups.some(g => g.key === 'teachers' && g.items.some(it => G.P[it.p].name === 'רבה')), 'בשכנים של אביי: רבה ברבותיו');
const L = KG.layout(G, find('רבי יהודה הנשיא').i, KG.neighborhood(G, find('רבי יהודה הנשיא').i, { depth: 2 }));
check(L.nodes.length > 10 && L.links.length > 10, 'פריסה של רבי: ' + L.nodes.length + ' צמתים');
// אין צמתים חופפים באותה שורה
let overlap = 0;
L.nodes.forEach((a, i) => L.nodes.forEach((b, j) => { if (i < j && a.y === b.y && Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1) overlap++; }));
check(overlap === 0, 'אין צמתים חופפים (' + overlap + ')');

// ---------------- ממשק
const calls = [];
function mockHost(window, opts) {
  opts = opts || {};
  const handlers = {};
  window.Otzaria = {
    on(name, fn) { (handlers[name] = handlers[name] || []).push(fn); },
    call(method, args) {
      calls.push([method, args]);
      const ok = (data) => Promise.resolve({ success: true, data });
      switch (method) {
        case 'storage.get': return ok(args.key === 'corrections' ? (opts.fixes ? { value: opts.fixes } : null) : (opts.saved ? { value: opts.saved } : null));
        case 'app.getConnectivity': return ok(opts.offline ? { isOfflineMode: false, hasNetwork: false, isOnline: false } : { isOfflineMode: false, hasNetwork: true, isOnline: true });
        case 'app.openUrl': return ok(opts.declineUrl ? false : true);
        case 'storage.set': return ok(true);
        case 'library.resolveRef':
          if (/^יבמות/.test(args.ref)) return ok([{ bookId: 'רש"י על יבמות', title: 'רש"י על יבמות', index: 5 }, { bookId: 'יבמות', bookUid: 'id:7', title: 'יבמות', index: 1234 }]);
          return ok([]);
        case 'library.findBooks':
          if (args.query === 'קורא הדורות') return ok([{ bookId: 'קורא הדורות', title: 'קורא הדורות' }]);
          if (args.query === 'סדר הדורות') return ok([{ bookId: 'סדר הדורות', title: 'סדר הדורות' }]);
          if (args.query === 'בראשית רבה') return ok([{ bookId: 'בראשית רבה', title: 'בראשית רבה' }]);
          if (args.query === 'שער הגלגולים') return ok([{ bookId: 'שער הגלגולים', title: 'שער הגלגולים' }]);
          if (args.query === 'משנה תורה, מסירת תורה שבעל פה') return ok([{ bookId: 'משנה תורה, מסירת תורה שבעל פה', title: 'משנה תורה, מסירת תורה שבעל פה' }]);
          if (args.query === 'רשי על קידושין') return ok([{ bookId: 'רשי על קידושין', title: 'רשי על קידושין' }]);
          if (args.query === 'ספר הזהר') return ok([{ bookId: 'זוהר חדש', title: 'זוהר חדש' }, { bookId: 'ספר הזהר', title: 'ספר הזהר' }]);
          if (args.query === 'רדק על דברי הימים א׳') return ok([{ bookId: 'רדק על דברי הימים א׳', title: 'רדק על דברי הימים א׳' }]);
          if (args.query === 'משנה אבות') return ok([{ bookId: 'משנה אבות', title: 'משנה אבות' }, { bookId: 'ברטנורא על משנה אבות', title: 'ברטנורא על משנה אבות' }]);
          return ok([]);
        case 'library.getBookToc':
          if (args.bookId === 'סדר הדורות') return ok([{ text: 'תנאים ואמוראים', index: 3, children: [{ text: 'רבי יהודה בן נקוסא', index: 900 }] }, { text: 'סדר תנאים ואמוראים', index: 1000, children: [{ text: 'פרק א', index: 1001 }, { text: 'פרק תנ', index: 1450 }] }]);
          if (args.bookId === 'רשי על קידושין') return ok([{ text: 'דף לב.', index: 40 }, { text: 'דף לב:', index: 44 }, { text: 'דף לג.', index: 47 }]);
          if (args.bookId === 'בראשית רבה') return ok([{ text: 'פרשה ז', index: 70, children: [{ text: 'ב', index: 72 }] }, { text: 'פרשה ח', index: 80, children: [{ text: 'א', index: 81 }, { text: 'ב', index: 82 }] }]);
          if (args.bookId === 'שער הגלגולים') return ok([{ text: 'הקדמה', index: 1 }, { text: 'פרק לה', index: 350 }, { text: 'פרק לו', index: 360 }, { text: 'פרק לז', index: 370 }]);
          if (args.bookId === 'רדק על דברי הימים א׳') return ok([{ text: 'הקדמה', index: 0 }, { text: '', index: 5, children: [{ text: 'פרק ה', index: 400, children: [{ text: 'פסוק ח', index: 409 }] }, { text: 'פרק ו', index: 500, children: [{ text: 'פסוק א', index: 501 }, { text: 'פסוק ז', index: 507 }] }] }]);
          if (args.bookId === 'משנה אבות') return ok([{ text: 'פרק א', index: 0, children: [{ text: 'משנה א', index: 1 }, { text: 'משנה ג', index: 3 }] }, { text: 'פרק ב', index: 20, children: [{ text: 'משנה ח', index: 28 }] }]);
          return ok([]);
        case 'feedback.report':
          if (opts.reportErr) return Promise.resolve({ success: false, error: { code: opts.reportErr } });
          return ok(opts.reportResult || 'sent');
        case 'reader.openBook': return ok(true);
        case 'reader.openSearchTab': return ok(true);
        default: return ok(null);
      }
    },
    _emit(name, p) { (handlers[name] || []).forEach(f => f(p)); }
  };
}
async function page(opts) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<script src="[^"]+"><\/script>/g, '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'file:///kd/index.html' });
  const w = dom.window;
  w.Element.prototype.getBoundingClientRect = function () { return { left: 100, top: 100, right: 130, bottom: 130, width: this.id === 'canvas' ? 1000 : 30, height: this.id === 'canvas' ? 700 : 30 }; };
  w.SVGElement.prototype.getBoundingClientRect = w.Element.prototype.getBoundingClientRect;
  mockHost(w, opts);
  // jsdom עוד לא מממש showModal ו-close של <dialog>
  if (!w.HTMLDialogElement.prototype.showModal) {
    w.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
    w.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new w.Event('close')); };
  }
  for (const f of ['js/theme.js', 'js/data.js', 'js/graph.js', 'js/eras.js', 'js/order.js', 'js/app.js']) w.eval(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/if \(typeof module !== 'undefined' && module.exports\) module\.exports = api;\s*else /, ''));
  w.Otzaria._emit('plugin.boot', { theme: { mode: 'dark', colorScheme: { primary: '#d0bcff', onPrimary: '#381e72' } } });
  await new Promise(r => setTimeout(r, 30));
  // "כל הדורות" בונה רק את מה שבמסך. הבדיקות הכלליות סופרות את כל העץ, ולכן כאן הכול נבנה מיד;
  // הבנייה לפי המסך נבדקת בנפרד, למטה (opts.lazy).
  if (!opts || !opts.lazy) w.__kd.state.eraEager = true;
  return w;
}
(async () => {
  let w = await page();
  const d = w.document;
  check(d.body.classList.contains('is-ready'), 'הדף מוכן');
  check(!d.getElementById('empty').hidden, 'מסך פתיחה מוצג');
  check(d.querySelectorAll('#quick button').length >= 8, 'כפתורי קיצור לדמויות');
  check(d.documentElement.style.getPropertyValue('--color-primary') === '#d0bcff', 'ערכת הנושא הוחלה');
  // חיפוש
  const q = d.getElementById('q'); q.value = 'עקיבא'; q.dispatchEvent(new w.Event('input'));
  const lis = d.querySelectorAll('#suggest li[role=option]');
  check(!d.getElementById('suggest').hidden && lis.length > 0, 'הצעות חיפוש');
  q.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' }));
  check(d.getElementById('focusName').textContent === 'רבי עקיבא', 'Enter בוחר את רבי עקיבא');
  check(d.querySelectorAll('#nodes .node').length > 3, 'צמתים מצוירים');
  check(d.querySelector('#nodes .node.is-focus'), 'המוקד מסומן');
  check(d.querySelectorAll('#links .link').length > 2, 'קשתות מצוירות');
  check(d.querySelectorAll('#nodes .dots').length === d.querySelectorAll('#nodes .node').length, 'לכל שם יש שלוש נקודות');
  // בועה על רבי אליעזר
  const nodeE = Array.from(d.querySelectorAll('#nodes .node')).find(n => /רבי אליעזר/.test(n.getAttribute('aria-label')));
  check(!!nodeE, 'רבי אליעזר מופיע ליד רבי עקיבא');
  const dots = nodeE.querySelector('.dots');
  dots.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const bub = d.getElementById('bubble');
  check(!bub.hidden, 'הבועה נפתחת');
  check(/רבי אליעזר — רבו של רבי עקיבא/.test(bub.textContent), 'הבועה מנסחת את הקשר');
  check(bub.querySelectorAll('.src').length >= 1, 'בבועה יש מקורות');
  check(/רמב"ם/.test(bub.textContent), 'המקור: רמב"ם');
  // מקורות בבועה ממוינים: אבות (משנה) לפני רמב"ם, כשיש
  const corpora = Array.from(bub.querySelectorAll('.src-corpus')).map(x => x.textContent);
  const CO = { 'תנ"ך': 1, 'משנה': 2, 'תוספתא': 3, 'סדר עולם': 3.4, 'סדר עולם זוטא': 3.45, 'מדרש': 3.5, 'זוהר': 3.7, 'תלמוד ירושלמי': 4, 'תלמוד בבלי': 5, 'אגרת רב שרירא גאון': 5.2, 'ראשונים': 5.5, 'רמב"ם': 6, 'שער הגלגולים': 7, 'סדר הדורות': 8, 'קורא הדורות': 8.5, 'שבחי הבעש"ט': 9, 'ילקוט יוסף': 9.5 };
  check(corpora.join('|') === corpora.slice().sort((a, b) => CO[a] - CO[b]).join('|'), 'סדר הקבוצות בבועה לפי סדר הדורות');
  // Escape סוגר
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  check(bub.hidden, 'Escape סוגר את הבועה');
  // מעבר לצומת
  nodeE.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  check(d.getElementById('focusName').textContent === 'רבי אליעזר', 'קליק על שם עובר אליו');
  check(!d.getElementById('backBtn').disabled, 'כפתור חזרה פעיל');
  d.getElementById('backBtn').click();
  check(d.getElementById('focusName').textContent === 'רבי עקיבא', 'חזרה');
  // מסננים
  const before = d.querySelectorAll('#nodes .node').length;
  d.querySelector('[data-filter=tea]').click();
  check(d.querySelectorAll('#nodes .node').length < before, 'כיבוי "רבותיו ותלמידיו" מצמצם');
  d.querySelector('[data-filter=tea]').click();
  // פתיחת מקור בבלי דרך resolveRef — בוחר את יבמות ולא את רש"י
  calls.length = 0;
  const yev = DATA.books.findIndex(b => b.c === 'בבלי' && b.n === 'יבמות');
  const ok = await w.__kd.openSource(DATA.books[yev], 'סב:', 'סב:');
  const open = calls.find(c => c[0] === 'reader.openBook');
  check(ok && open && open[1].bookUid === 'id:7' && open[1].index === 1234, 'פתיחת יבמות סב: בספר הנכון');
  check(calls[0][1].ref === 'יבמות סב ב', 'שאילתת ההפניה: יבמות סב ב');
  // סדר הדורות דרך תוכן העניינים
  calls.length = 0;
  const sh = DATA.books.findIndex(b => b.c === 'סדר הדורות');
  await w.__kd.openSource(DATA.books[sh], 'ערך רבי יהודה בן נקוסא', 'רבי יהודה בן נקוסא');
  const o2 = calls.find(c => c[0] === 'reader.openBook');
  check(o2 && o2[1].index === 900, 'סדר הדורות נפתח בערך');
  // משנה אבות דרך תוכן העניינים
  calls.length = 0;
  const av = DATA.books.findIndex(b => b.c === 'משנה' && b.n === 'אבות');
  await w.__kd.openSource(DATA.books[av], 'ב, ח', 'פרק ב משנה ח');
  const o3 = calls.find(c => c[0] === 'reader.openBook');
  check(o3 && o3[1].bookId === 'משנה אבות' && o3[1].index === 28, 'אבות ב, ח נפתח במקום');
  // שמירה
  check(calls.length >= 0 && true, '');
  // דמות תנ"כית
  w.__kd.setFocus(G.P.find(p => p.name === 'דוד').i, true);
  check(d.getElementById('focusName').textContent === 'דוד' && /ישי/.test(d.getElementById('nodes').textContent), 'דוד ואביו ישי');
  // לוח צד ומקרא
  check(!d.getElementById('side').hidden && /קו רציף/.test(d.getElementById('side').textContent) && /קו מקווקו/.test(d.getElementById('side').textContent), 'המקרא קבוע בלוח הצד ומסביר קו וקווקווים');
  check(d.querySelectorAll('[data-depth]').length === 3 && /עץ מלא/.test(d.querySelector('[data-depth="9"]').textContent), 'אפשרות עץ מלא');
  d.querySelector('[data-depth="9"]').click();
  const nFull = d.querySelectorAll('#nodes .node').length;
  check(nFull > 15 && d.querySelector('[data-depth="9"]').getAttribute('aria-checked') === 'true', 'עץ מלא מצויר: ' + nFull + ' צמתים');
  d.querySelector('[data-depth="2"]').click();
  // גלגולי נשמות בממשק
  w.__kd.setFocus(G.P.find(p => p.name === 'רבי עקיבא').i, true);
  check(d.querySelector('[data-filter=soul]').getAttribute('aria-pressed') === 'false' && d.querySelectorAll('#links .ln-soul').length === 0, 'הגלגולים מוסתרים כברירת מחדל');
  d.querySelector('[data-filter=soul]').click();
  check(d.querySelectorAll('#links .ln-soul').length >= 2, 'הדלקת הגלגולים: קווי גלגול מצוירים ליד רבי עקיבא');
  const soulNode = Array.from(d.querySelectorAll('#nodes .node')).find(n => /רבן יוחנן בן זכאי/.test(n.getAttribute('aria-label')));
  check(soulNode && /גלגולו הקודם/.test(soulNode.getAttribute('aria-label')), 'ריב"ז מסומן "גלגולו הקודם" של רבי עקיבא');
  soulNode.querySelector('.dots').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  check(/שער הגלגולים/.test(bub.textContent) && /הקדמה לו/.test(bub.textContent), 'בועת המקורות של הגלגול מפנה להקדמה בשער הגלגולים');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  d.querySelector('[data-filter=soul]').click();
  check(d.querySelectorAll('#links .ln-soul').length === 0, 'כיבוי "גלגולי נשמות" מסתיר אותם');
  // אשה: רבקה
  w.__kd.setFocus(G.P.find(p => p.name === 'רבקה').i, true);
  const ytz = Array.from(d.querySelectorAll('#nodes .node')).find(n => /^יצחק,/.test(n.getAttribute('aria-label')));
  check(ytz && /בעלה/.test(ytz.getAttribute('aria-label')), 'ליד רבקה: יצחק בעלה');
  check(/בנה/.test(d.getElementById('nodes').textContent), 'ליד רבקה: "בנה"');
  // כרטיס המוקד: כל המקורות
  d.getElementById('focusSrcBtn').click();
  check(!bub.hidden && /רבקה/.test(bub.textContent), 'כפתור "כל המקורות" פותח את הבועה');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  // פתיחת מדרש ושער הגלגולים דרך תוכן העניינים
  calls.length = 0;
  const br = DATA.books.findIndex(b => b.c === 'מדרש' && b.n === 'בראשית רבה');
  await w.__kd.openSource(DATA.books[br], 'ח, ב', 'ח, ב');
  const o4 = calls.find(c => c[0] === 'reader.openBook');
  check(o4 && o4[1].bookId === 'בראשית רבה' && o4[1].index === 82, 'בראשית רבה ח, ב נפתח במקום');
  calls.length = 0;
  const sgb = DATA.books.findIndex(b => b.c === 'שער הגלגולים');
  await w.__kd.openSource(DATA.books[sgb], 'הקדמה לו, ג', 'פרק לו#3');
  const o5 = calls.find(c => c[0] === 'reader.openBook');
  check(o5 && o5[1].index === 363, 'שער הגלגולים נפתח בהקדמה לו, בפסקה ג');
  check(DATA.edges.every(e => e[5].every(r => DATA.books[r[0]].c !== 'שער הגלגולים' || /^פרק [א-ת]+#\d+$/.test(r[2]))), 'כל ההפניות לשער הגלגולים בצורת "פרק N#פסקה"');
  // סדר הדורות לפי פרק בסדר תנאים ואמוראים
  calls.length = 0;
  await w.__kd.openSource(DATA.books[sh], 'ערך איסי', 'סדר תנאים ואמוראים, פרק תנ');
  const o6 = calls.find(c => c[0] === 'reader.openBook');
  check(o6 && o6[1].index === 1450, 'סדר הדורות נפתח בפרק של הערך');
  // הקדמת הרמב"ם: שורה מדויקת
  calls.length = 0;
  const rmb = DATA.books.findIndex(b => b.c === 'רמב"ם');
  await w.__kd.openSource(DATA.books[rmb], 'פסקה כ', '#21');
  const o7 = calls.find(c => c[0] === 'reader.openBook');
  check(o7 && o7[1].bookId === 'משנה תורה, מסירת תורה שבעל פה' && o7[1].index === 21, 'הקדמת הרמב"ם נפתחת בפסקה');
  // רש"י: עמוד ב' לפי הכותרת "דף לב:"
  calls.length = 0;
  const rq = DATA.books.findIndex(b => b.c === 'ראשונים' && b.q === 'רשי על קידושין');
  await w.__kd.openSource(DATA.books[rq], 'לב:', 'לב:');
  const o8 = calls.find(c => c[0] === 'reader.openBook');
  check(o8 && o8[1].bookId === 'רשי על קידושין' && o8[1].index === 44, 'רש"י קידושין לב: נפתח בעמוד ב');
  calls.length = 0;
  await w.__kd.openSource(DATA.books[rq], 'לב.', 'לב.');
  check(calls.find(c => c[0] === 'reader.openBook')[1].index === 40, 'רש"י קידושין לב. נפתח בעמוד א');
  // זוהר: לא נפתח "זוהר חדש"
  calls.length = 0;
  const zb = DATA.books.findIndex(b => b.c === 'זוהר');
  await w.__kd.openSource(DATA.books[zb], 'א', 'א');
  const o9 = calls.find(c => c[0] === 'reader.openBook');
  check(o9 && o9[1].bookId === 'ספר הזהר', 'הזוהר נפתח בספר הזהר ולא בזוהר חדש');
  // ספקות: הכרעה מהראשונים מוצגת בבועה
  const resolved = DATA.edges.filter(e => e[6] && /^הוכרע/.test(e[6]));
  const left = DATA.edges.filter(e => e[6] && /^נשאר בספק/.test(e[6]));
  check(resolved.length >= 6 && left.length >= 8, 'ספקות: ' + resolved.length + ' הוכרעו, ' + left.length + ' נשארו עם הסבר');
  check(resolved.every(e => !/d/.test(e[3])) && left.every(e => /d/.test(e[3])), 'מה שהוכרע אינו מסומן בספק, ומה שנשאר מסומן');
  check(DATA.edges.some(e => /^הוכרע/.test(e[6] || '') && e[5].some(r => DATA.books[r[0]].c === 'ראשונים')), 'הכרעה עם מקור מהראשונים');
  const rava = G.P.find(p => /^רבא \(אחיו של רב מרי בר רחל\)$/.test(p.name));
  w.__kd.setFocus(rava.i, true);
  d.getElementById('focusSrcBtn').click();
  check(/ל"ג דאבוה/.test(bub.textContent) && bub.querySelector('.rel-res.is-ok') && /ראשונים/.test(bub.textContent), 'הבועה של רבא מראה את הכרעת רש"י ותוספות');
  check(bub.querySelectorAll('.fix-btn').length >= 1, 'בבועה יש "דיווח על טעות"');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  // סימן השאלה: מעבר ולחיצה פותחים את הבועה
  const isi = G.P.find(p => p.name === 'איסי');
  w.__kd.setFocus(isi.i, true);
  const badge = d.querySelector('#nodes .badge');
  check(!!badge, 'יש סימן שאלה ליד קשר מסופק');
  badge.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  check(!bub.hidden && bub.querySelector('.rel-res.is-doubt') && /מועד קטן/.test(bub.textContent), 'לחיצה על סימן השאלה פותחת את ההסבר');
  check(d.getElementById('focusName').textContent === 'איסי', 'לחיצה על סימן השאלה לא מעבירה את האילן');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  badge.dispatchEvent(new w.MouseEvent('pointerenter', { bubbles: false }));
  await new Promise(r => setTimeout(r, 260));
  const tipEl = d.getElementById('tip');
  check(!tipEl.hidden && /למה יש ספק/.test(tipEl.textContent) && /מועד קטן/.test(tipEl.textContent), 'מעבר עכבר על סימן השאלה פותח חלון הסבר על הספק');
  badge.dispatchEvent(new w.MouseEvent('pointerleave', { bubbles: false }));
  check(tipEl.hidden, 'יציאה מסימן השאלה סוגרת את חלון ההסבר');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  // תיקונים
  calls.length = 0;
  d.getElementById('fixPersonBtn').click();
  check(d.getElementById('fixDlg').open && /איסי/.test(d.getElementById('fixAbout').textContent), 'חלון דיווח על טעות נפתח עם הדמות');
  d.getElementById('fixText').value = 'צריך לבדוק';
  d.getElementById('fixSrc').value = 'מועד קטן כ:';
  d.getElementById('fixForm').dispatchEvent(new w.Event('submit', { cancelable: true }));
  check(!d.getElementById('fixDlg').open && d.querySelectorAll('#fixList .fix-item').length === 1, 'התיקון נשמר ומוצג ברשימה');
  const st = calls.find(c => c[0] === 'storage.set' && c[1].key === 'corrections');
  check(st && st[1].value.items[0].text === 'צריך לבדוק' && st[1].value.items[0].src === 'מועד קטן כ:', 'התיקון נשמר באחסון של התוסף');
  check(d.getElementById('fixRepo').value === 'elicohen8565-hue/kishrei-dorot' && !d.getElementById('fixSend').disabled, 'מאגר מוצע וכפתור שליחה פעיל');
  calls.length = 0;
  d.getElementById('fixSend').click();
  await new Promise(r => setTimeout(r, 20));
  const ou = calls.find(c => c[0] === 'app.openUrl');
  check(calls.some(c => c[0] === 'app.getConnectivity') && ou && /^https:\/\/github\.com\/elicohen8565-hue\/kishrei-dorot\/issues\/new\?title=/.test(ou[1].url), 'שליחה: נבדק חיבור ונפתח דף בעיה בגיטהב');
  check(/%D7%A6%D7%A8%D7%99%D7%9A/.test(ou[1].url) && !/token/i.test(ou[1].url), 'הדף בגיטהב כולל את התיקון, בלי שום אסימון');
  check(/נפתח בגיטהב/.test(d.getElementById('fixList').textContent) && d.getElementById('fixSend').disabled, 'התיקון מסומן שנשלח');
  // בלי אינטרנט: התיקונים נשמרים ולא נפתח כלום
  const wo = await page({ offline: true, fixes: { items: [{ about: 'על איסי', refs: '', text: 'בדיקה', src: '', date: '2026-12-20', sent: '' }], repo: 'elicohen8565-hue/kishrei-dorot' } });
  calls.length = 0;
  wo.document.getElementById('fixSend').click();
  await new Promise(r => setTimeout(r, 20));
  check(!calls.some(c => c[0] === 'app.openUrl') && /אין חיבור/.test(wo.document.getElementById('toast').textContent) && /ממתין/.test(wo.document.getElementById('fixList').textContent), 'בלי חיבור: לא נשלח, והתיקון נשאר ממתין');
  // שם מאגר לא תקין
  wo.document.getElementById('fixRepo').value = 'not a repo';
  wo.document.getElementById('fixSend').click();
  check(/שם המאגר/.test(wo.document.getElementById('toast').textContent), 'שם מאגר לא תקין נדחה');
  // הלוח מוסתר ומוצג
  d.getElementById('sideBtn').click();
  check(d.getElementById('side').hidden, 'אפשר להסתיר את הלוח');
  d.getElementById('sideBtn').click();
  check(!d.getElementById('side').hidden, 'ולהציג אותו שוב');
  // שמירה ושחזור
  const w2 = await page({ saved: { focus: 'אביי', show: { fam: true, tea: true, quo: false }, depth: 1 } });
  check(w2.document.getElementById('focusName').textContent === 'אביי', 'שחזור הדמות האחרונה');
  check(w2.document.querySelector('[data-filter=quo]').getAttribute('aria-pressed') === 'false', 'שחזור המסננים');
  const w3 = await page({ saved: { focus: 'רבי עקיבא', show: { fam: true, tea: true, quo: true, soul: false }, depth: 9, side: false } });
  check(w3.document.querySelector('[data-filter=soul]').getAttribute('aria-pressed') === 'false' && w3.document.querySelector('[data-depth="9"]').getAttribute('aria-checked') === 'true' && w3.document.getElementById('side').hidden, 'שחזור עץ מלא, גלגולים ולוח');
  // התנ"ך פסוק אחר פסוק
  check(has(KG.TYPE.SIBLING, 'אהרן', 'משה'), 'אהרן אחיו של משה');
  check(has(KG.TYPE.SPOUSE, 'למך בן מתושאל', 'עדה אשת למך') && has(KG.TYPE.SPOUSE, 'למך בן מתושאל', 'צלה'), 'שתי נשות למך: עדה וצלה (בראשית ד, יט)');
  check(has(KG.TYPE.PARENT, 'מתושלח', 'למך') && has(KG.TYPE.PARENT, 'מתושאל', 'למך בן מתושאל') && !has(KG.TYPE.PARENT, 'מתושאל', 'למך'), 'שני "למך" נפרדים: מבני קין ומבני שת');
  check(has(KG.TYPE.PARENT, 'קין', 'חנוך בן קין') && has(KG.TYPE.PARENT, 'ירד', 'חנוך'), 'שני "חנוך" נפרדים');
  check(has(KG.TYPE.PARENT, 'יפת', 'גמר') && has(KG.TYPE.PARENT, 'כוש', 'נמרוד') && has(KG.TYPE.PARENT, 'יקטן', 'אלמודד'), 'תולדות בני נח (בראשית י)');
  check(has(KG.TYPE.PARENT, 'צלפחד', 'מחלה') && find('מחלה').fem, 'בנות צלפחד');
  check(G.E.filter(e => e.t === KG.TYPE.PARENT && DATA.books[e.refs[0][0]].c === 'תנ"ך').length > 600, 'מאות קשרי הורים מהתנ"ך');
  check(has(KG.TYPE.PARENT, 'יואל בן שמואל', 'הימן המשורר') && has(KG.TYPE.PARENT, 'גרשם', 'יהונתן בן גרשם'), 'דברי הימים: הימן נכד שמואל, ושבאל (יהונתן) בן גרשום בן משה');
  check(has(KG.TYPE.PARENT, 'אלישמע בן עמיהוד', 'נון') && has(KG.TYPE.PARENT, 'נון', 'יהושע'), 'דברי הימים א ז: שושלת יהושע בן נון');
  check(has(KG.TYPE.PARENT, 'ירחמאל', 'רם בן ירחמאל') && has(KG.TYPE.SPOUSE, 'ירחמאל', 'עטרה'), 'דברי הימים א ב: בני ירחמאל ואשתו עטרה');
  check(has(KG.TYPE.PARENT, 'בתואל', 'לבן') && has(KG.TYPE.PARENT, 'צפור (אבי בלק)', 'בלק'), '"פלוני בן פלוני" בכל התנ"ך');
  // דורות מאוחרים: גאונים, ראשונים, אחרונים ומחברי זמננו
  check(has(KG.TYPE.PARENT, 'רב שרירא גאון', 'רב האי גאון'), 'רב שרירא אביו של רב האי גאון');
  check(has(KG.TYPE.TEACHER, 'האר"י', 'רבי חיים ויטאל'), 'האר"י רבו של רבי חיים ויטאל');
  check(has(KG.TYPE.PARENT, 'הרא"ש', 'הטור (רבנו יעקב בן הרא"ש)'), 'הרא"ש אביו של בעל הטורים');
  check(has(KG.TYPE.PARENT, 'רבי עובדיה יוסף', 'רבי יצחק יוסף'), 'רבי עובדיה יוסף אביו של רבי יצחק יוסף');
  check(G.P.some(p => p.era === G.eras.indexOf('מחברי זמננו')) && G.P.some(p => p.era === G.eras.indexOf('אחרונים')) && G.P.some(p => p.era === G.eras.indexOf('גאונים')), 'יש דמויות מגאונים, אחרונים ומחברי זמננו');
  const khBook = DATA.books.findIndex(b => b.c === 'קורא הדורות');
  const khEdge = G.E.find(e => e.refs.some(r => r[0] === khBook));
  check(khBook >= 0 && khEdge, 'יש קשרים ממקור קורא הדורות');
  if (khEdge) {
    const r = khEdge.refs.find(r => r[0] === khBook);
    calls.length = 0;
    await w.__kd.openSource(DATA.books[khBook], r[1], r[2]);
    const ok = calls.find(c => c[0] === 'reader.openBook');
    check(ok && ok[1].bookId === 'קורא הדורות' && ok[1].index === +r[2].slice(1), 'מקור מקורא הדורות נפתח בשורה הנכונה (' + r[1] + ')');
  }
  // משטח מגע: שתי אצבעות גוללות, צביטה מגדילה
  w.__kd.setFocus(find('רש"י').i, true);
  const cv = d.getElementById('canvas');
  const v0 = { x: w.__kd.state.view.x, y: w.__kd.state.view.y, k: w.__kd.state.view.k };
  cv.dispatchEvent(new w.WheelEvent('wheel', { deltaY: 40, deltaX: 0, bubbles: true, cancelable: true }));
  check(w.__kd.state.view.y === v0.y - 40 && w.__kd.state.view.k === v0.k, 'שתי אצבעות במשטח המגע גוללות למטה בלי לשנות גודל');
  cv.dispatchEvent(new w.WheelEvent('wheel', { deltaX: 30, deltaY: 0, bubbles: true, cancelable: true }));
  check(w.__kd.state.view.x === v0.x - 30, 'שתי אצבעות גוללות גם לצדדים');
  const k1 = w.__kd.state.view.k;
  cv.dispatchEvent(new w.WheelEvent('wheel', { deltaY: -20, ctrlKey: true, clientX: 500, clientY: 400, bubbles: true, cancelable: true }));
  check(w.__kd.state.view.k > k1, 'הרחקת אצבעות (צביטה) מגדילה');
  const k2 = w.__kd.state.view.k;
  cv.dispatchEvent(new w.WheelEvent('wheel', { deltaY: 20, ctrlKey: true, clientX: 500, clientY: 400, bubbles: true, cancelable: true }));
  check(w.__kd.state.view.k < k2, 'קירוב אצבעות מקטין');
  // מסך מגע: צביטה בשתי אצבעות
  const PE = w.PointerEvent || w.MouseEvent;
  function pe(type, id, x, y, tgt) { const e = new PE(type, { clientX: x, clientY: y, bubbles: true, button: 0 }); Object.defineProperty(e, 'pointerId', { value: id }); Object.defineProperty(e, 'pointerType', { value: 'touch' }); (tgt || w).dispatchEvent(e); }
  const k3 = w.__kd.state.view.k;
  pe('pointerdown', 1, 400, 400, cv); pe('pointerdown', 2, 500, 400, cv);
  pe('pointermove', 2, 600, 400);
  pe('pointerup', 1, 400, 400); pe('pointerup', 2, 600, 400);
  check(w.__kd.state.view.k > k3, 'צביטה במסך מגע מגדילה');
  // עריכת האילן: הוספה, שינוי ומחיקה של אנשים וקשרים, וביטול
  const we = await page();
  const wd = we.document;
  const K = () => we.__kd.G;
  function hasW(t, a, b) { const G2 = K(); const A = G2.P.find(p => p.name === a), B = G2.P.find(p => p.name === b); return !!(A && B && A.out.some(e => e.t === t && e.b === B.i)); }
  function findW(n) { return K().P.find(p => p.name === n); }
  we.__kd.setFocus(findW('למך בן מתושאל').i, true);
  wd.getElementById('editPersonBtn').click();
  check(wd.getElementById('editDlg').open && /עריכת למך בן מתושאל/.test(wd.getElementById('editTitle').textContent), 'חלון העריכה נפתח');
  check(wd.querySelectorAll('#editRels .edit-rel').length >= 5, 'בחלון העריכה מופיעים הקשרים של למך');
  wd.getElementById('editRelType').value = 'childOf';
  wd.getElementById('editRelName').value = 'בת בדיקה';
  wd.getElementById('editRelFem').checked = true;
  wd.getElementById('editRelSrc').value = 'מקור לבדיקה';
  wd.getElementById('editRelAdd').click();
  check(hasW(KG.TYPE.PARENT, 'למך בן מתושאל', 'בת בדיקה') && findW('בת בדיקה').fem, 'הוספת קשר עם אדם חדש (אישה)');
  check(wd.querySelector('#links .ln-user'), 'קשר שהמשתמש הוסיף מצויר בקו מיוחד');
  check(/הוספת קשר/.test(wd.getElementById('fixList').textContent) && /אביו או אמו של בת בדיקה/.test(wd.getElementById('fixList').textContent), 'השינוי מופיע ברשימה במשפט ברור');
  const sv = calls.filter(c => c[0] === 'storage.set' && c[1].key === 'corrections').pop();
  check(sv && sv[1].value.items.some(x => x.kind === 'edit' && x.op === 'addRel'), 'השינוי נשמר אצל המשתמש');
  // שינוי שם
  wd.getElementById('editName').value = 'למך (מבני קין)';
  wd.getElementById('editRename').click();
  check(findW('למך (מבני קין)') && !findW('למך בן מתושאל') && wd.getElementById('focusName').textContent === 'למך (מבני קין)', 'שינוי שם, והמוקד עובר לשם החדש');
  check(hasW(KG.TYPE.PARENT, 'למך (מבני קין)', 'בת בדיקה'), 'אחרי שינוי השם הקשרים נשארים');
  // שינוי סוג קשר
  const relLi = Array.from(wd.querySelectorAll('#editRels .edit-rel')).find(li => /יבל/.test(li.textContent));
  const sel = relLi.querySelector('.pick'); sel.value = 'student'; sel.dispatchEvent(new we.Event('change'));
  check(hasW(KG.TYPE.TEACHER, 'למך (מבני קין)', 'יבל') && !hasW(KG.TYPE.PARENT, 'למך (מבני קין)', 'יבל'), 'שינוי סוג הקשר: מבן לתלמיד');
  // מחיקת קשר
  const li2 = Array.from(wd.querySelectorAll('#editRels .edit-rel')).find(li => /יובל/.test(li.textContent));
  li2.querySelector('button.btn').click();
  check(!hasW(KG.TYPE.PARENT, 'למך (מבני קין)', 'יובל'), 'מחיקת קשר');
  // מחיקת אדם: צריך שתי לחיצות
  we.__kd.setFocus(findW('צלה').i, true);
  wd.getElementById('editPersonBtn').click();
  wd.getElementById('editDelPerson').click();
  check(findW('צלה'), 'לחיצה אחת עוד לא מוחקת');
  wd.getElementById('editDelPerson').click();
  check(!findW('צלה') && !wd.getElementById('editDlg').open, 'מחיקת אדם מהאילן');
  // ביטול המחיקה מהרשימה
  const items = Array.from(wd.querySelectorAll('#fixList .fix-item'));
  items.find(li => /מחיקת אדם/.test(li.textContent)).querySelector('.fix-del').click();
  check(findW('צלה') && hasW(KG.TYPE.SPOUSE, 'למך (מבני קין)', 'צלה'), 'ביטול שינוי מחזיר את האילן למה שהיה');
  // הוספת אדם חדש בלי קשר
  wd.getElementById('addPersonBtn').click();
  wd.getElementById('editNewName').value = 'אדם חדש לבדיקה';
  wd.getElementById('editNewAdd').click();
  check(findW('אדם חדש לבדיקה') && wd.getElementById('focusName').textContent === 'אדם חדש לבדיקה' && !wd.getElementById('editMain').hidden, 'הוספת אדם חדש, ומיד אפשר להוסיף לו קשרים');
  wd.getElementById('editClose').click();
  // מחיקת קשר מתוך בועת המקורות
  we.__kd.setFocus(findW('אהרן').i, true);
  // שליחת הדיווח דרך אוצריא
  calls.length = 0;
  await we.__kd.render(false);
  wd.getElementById('fixReport').click();
  await new Promise(r => setTimeout(r, 30));
  const rep = calls.find(c => c[0] === 'feedback.report');
  check(rep && /קשרי דורות/.test(rep[1].details) && /הוספת קשר/.test(rep[1].details) && /תיקון שם/.test(rep[1].details) && /שינוי קשר/.test(rep[1].details) && /מקור: מקור לבדיקה/.test(rep[1].details), 'הדיווח נשלח דרך אוצריא, כתוב בבירור');
  check(rep && rep[1].details.length <= 5000, 'הדיווח קצר מהמגבלה של אוצריא');
  check(/נשלח/.test(wd.getElementById('fixList').textContent) && wd.getElementById('fixReport').disabled, 'אחרי השליחה השינויים מסומנים כנשלחו');
  // בלי חיבור: אוצריא שומרת בתור
  const wq = await page({ reportResult: 'queued', fixes: { items: [{ kind: 'edit', op: 'renamePerson', from: 'צלה', to: 'צלה אשת למך', about: 'תיקון שם', text: 'x', date: '2026-12-20', sent: '' }] } });
  check(wq.__kd.G.P.some(p => p.name === 'צלה אשת למך'), 'שינויים שמורים מוחלים כשהתוסף נפתח');
  wq.document.getElementById('fixReport').click();
  await new Promise(r => setTimeout(r, 30));
  check(/בתור הדיווחים של אוצריא/.test(wq.document.getElementById('fixList').textContent) && /יישלח לבד/.test(wq.document.getElementById('toast').textContent), 'בלי חיבור: הדיווח נשמר בתור של אוצריא ונשלח כשיש חיבור');
  const wo2 = await page({ reportErr: 'error.unknown_method', fixes: { items: [{ about: 'x', text: 'y', date: '2026-12-20', sent: '' }] } });
  wo2.document.getElementById('fixReport').click();
  await new Promise(r => setTimeout(r, 30));
  check(/גרסת אוצריא/.test(wo2.document.getElementById('toast').textContent) && /ממתין/.test(wo2.document.getElementById('fixList').textContent), 'אוצריא ישנה: הדיווח נשאר שמור, ויש הסבר');
  // ראשונים ואחרונים על התנ"ך
  calls.length = 0;
  const rdq = DATA.books.findIndex(b => b.c === 'ראשונים על התנ"ך' && b.q === 'רדק על דברי הימים א׳');
  check(rdq >= 0 && DATA.books[rdq].n === 'רד"ק על דברי הימים א', 'רד"ק על דברי הימים א נמצא בין המקורות');
  await w.__kd.openSource(DATA.books[rdq], 'ו, ז', 'ו:ז');
  const oc = calls.find(c => c[0] === 'reader.openBook');
  check(oc && oc[1].bookId === 'רדק על דברי הימים א׳' && oc[1].index === 507, 'רד"ק נפתח בפרק ו פסוק ז');
  const KGw = w.KG || KG;
  const yit = find('יצהר');
  check(yit.aka.some(a => a.name === 'עמינדב' && a.refs.length >= 3 && a.refs.every(r => r[3])), 'עמינדב הוא יצהר, עם לשון רד"ק, רלב"ג ומלבי"ם');
  check(KG.search(G, 'עכר', 5)[0] === find('עכן'), 'חיפוש "עכר" מוצא את עכן');
  w.__kd.setFocus(yit.i, false);
  check(!d.getElementById('focusAka').hidden && /נקרא גם:\s*עמינדב/.test(d.getElementById('focusAka').textContent), 'בכרטיס: "נקרא גם עמינדב"');
  const parentsOf = n => G.P.find(p => p.name === n).inn.filter(e => e.t === KG.TYPE.PARENT).map(e => G.P[e.a].name).sort();
  check(JSON.stringify(parentsOf('אסיר')) === JSON.stringify(['קרח']) && parentsOf('אסיר בן אביאסף').indexOf('אביאסף') >= 0, 'אסיר בן קרח ואסיר בן אביאסף הם שני אנשים (מצודת דוד ומלבי"ם)');
  check(parentsOf('שמוע').indexOf('זכור') < 0 && parentsOf('שמוע בן זכור').indexOf('זכור') >= 0, 'שמוע המרגל ושמוע בן דוד הם שני אנשים');
  check(parentsOf('תלח').indexOf('רפח') >= 0 && parentsOf('תלח').indexOf('רשף') < 0, 'תלח בן רפח, ולא בן רשף (מצודת דוד ורלב"ג)');
  check(parentsOf('אשריאל').indexOf('מנשה') < 0, 'אשריאל בן גלעד, ולא בן מנשה עצמו');
  check(!G.P.some(p => p.name === 'זמרי בן זרח') && find('זבדי').aka.some(a => a.name === 'זמרי בן זרח'), 'זמרי בן זרח אוחד עם זבדי (רד"ק, מצודת דוד ומלבי"ם)');
  // חותן עומד מעל אשתו, והקו יורד אליה
  const mo = find('משה');
  const Lm = KG.layout(G, mo.i, KG.neighborhood(G, mo.i, { depth: 1 }));
  const yn = Lm.nodes.find(n => G.P[n.p].name === 'יתרו'), zn = Lm.nodes.find(n => G.P[n.p].name === 'צפורה');
  check(yn && zn && yn.y < zn.y && Math.abs(yn.x - zn.x) < 2, 'יתרו בשורה שמעל צפורה, בדיוק מעליה');
  check(Lm.links.some(l => (l.from === yn && l.to === zn)) && !Lm.links.some(l => l.from === yn && l.to.focus), 'הקו של יתרו יורד אל צפורה ולא אל משה');
  w.__kd.state.depth = 2; w.__kd.setFocus(mo.i, false);
  const pin = [...d.querySelectorAll('.node')].find(g => /פינחס/.test(g.textContent) && /תלמידו/.test(g.textContent));
  check(pin && /בנו של אלעזר בן אהרן/.test(pin.textContent) && !/· בנו$/.test(pin.textContent.trim()), 'פינחס אצל משה: "תלמידו · בנו של אלעזר בן אהרן"');
  w.__kd.state.depth = 1;
  // כל הדמויות נפרסות בלי שגיאה
  let bad = 0;
  for (const p of G.P) { try { w.__kd.setFocus(p.i, false); } catch (e) { bad++; if (bad < 3) console.log(p.name, e.message); } }
  let badF = 0; const t0 = Date.now();
  let cut = 0, maxN = 0;
  for (const p of G.P) { try { const g = KG.neighborhood(G, p.i, { depth: KG.DEPTH_ALL, soul: true }); const L2 = KG.layout(G, p.i, g, {}, null, KG.DEPTH_ALL); if (L2.more.length) cut++; maxN = Math.max(maxN, L2.nodes.length); } catch (e) { badF++; if (badF < 3) console.log('full', p.name, e.message); } }
  check(badF === 0, 'עץ מלא לכל הדמויות בלי שגיאה (' + (Date.now() - t0) + ' מ"ש)');
  check(cut === 0, 'עץ מלא בלי שום "עוד": אף דמות לא נחתכה (הגדול ביותר ' + maxN + ' צמתים)');
  check(bad === 0, 'כל ' + G.P.length + ' הדמויות נפרסות בלי שגיאה');
  // ---------------- 1.4.0: נתונים חדשים ועץ התקופות ----------------
  const childrenOf = n => find(n).out.filter(e => e.t === KG.TYPE.PARENT).map(e => G.P[e.b].name);
  const studentsOf = n => find(n).out.filter(e => e.t === KG.TYPE.TEACHER).map(e => G.P[e.b].name);
  check(childrenOf('רבי חיים ויטאל').some(x => /שמואל ויטאל/.test(x)), 'רבי חיים ויטאל: בנו רבי שמואל ויטאל (שם הגדולים)');
  check(studentsOf('רבי חיים ויטאל').length >= 2, 'רבי חיים ויטאל: תלמידים (שם הגדולים)');
  check(childrenOf('רבי שמואל ויטאל').some(x => /משה ויטאל/.test(x)), 'והלאה: רבי משה ויטאל בן רבי שמואל');
  check(studentsOf('רבי יעקב צמח').some(x => /פאפירש/.test(x)), 'רבי מאיר פאפירש תלמיד רבי יעקב צמח');
  check(G.E.filter(e => DATA.books[e.refs[0][0]].c === 'שם הגדולים').length >= 60, 'עשרות קשרים משם הגדולים');
  check(G.P.filter(p => DATA.eras[p.era] === 'סבוראים').length >= 10, 'יש סבוראים (אגרת רב שרירא)');
  check(DATA.band.length === DATA.persons.length && DATA.band.every(b => b >= 0 && b < DATA.bands.length), 'לכל דמות יש תקופה');
  check(DATA.bands.length === 21 && DATA.bands[0][0] === 'מאדם עד נח' && DATA.bands[1][0] === 'מנח עד אברהם', 'התקופות מתחילות מאדם הראשון, עשרה דורות עד נח ועשרה עד אברהם');
  check(DATA.spine.length === 65 && G.P[DATA.spine[0][1][0]].name === 'אדם' && G.P[DATA.spine[64][1][0]].name === 'רב אשי', 'שלשלת הקבלה מאדם ועד רב אשי');
  const KE = w.KDEras;
  check(KE.genLabel(null, 0).text === 'א' && KE.genLabel(null, 19).text === 'כ' && KE.genLabel(null, 25).text === 'מ' && KE.genLabel(null, 64).text === 'א', 'מספרי הדורות: אברהם כ, משה מ (הרמב"ם), רב אשי א');
  const bandName = n => DATA.bands[DATA.band[find(n).i]][0];
  check(bandName('נח') === 'מאדם עד נח' && bandName('תרח') === 'מנח עד אברהם' && bandName('אברהם') === 'מאברהם עד דור המדבר', 'נח, תרח ואברהם בתקופות שלהם');
  check(bandName('יהושע') === 'יהושע' && bandName('הלל') === 'הזוגות' && bandName('רבי עקיבא') === 'התנאים', 'יהושע, הלל ורבי עקיבא בתקופות שלהם');
  check(bandName('רבי חיים ויטאל') === 'האחרונים' && bandName('רב עינא (סבורא)') === 'הסבוראים', 'רבי חיים ויטאל באחרונים, רב עינא בסבוראים');
  // הממשק
  d.querySelector('[data-mode=eras]').click();
  check(d.body.classList.contains('mode-eras'), 'מעבר ל"כל הדורות"');
  const cards = () => d.querySelectorAll('#nodes .era-card');
  const pid = n => find(n).i;
  const cardOf = n => d.querySelector('#nodes .era-card[data-p="' + pid(n) + '"]');
  check(d.querySelectorAll('#nodes .era-card.is-spine').length === 72, 'כל השלשלת מצוירת: ' + d.querySelectorAll('#nodes .era-card.is-spine').length);
  check([...cards()].every(g => g.classList.contains('node') && g.querySelector('.node-box')), 'כל הדורות מצויר בכרטיסים כמו האילן');
  check(d.querySelectorAll('#links .spine-link').length === 82, 'השלשלת מחוברת מדור לדור');
  check(!!d.querySelector('#links .tree-link[data-a="' + pid('יעקב') + '"][data-b="' + pid('ראובן') + '"]'), 'קו מיעקב לראובן');
  check(cardOf('קין') && /בנו של אדם/.test(cardOf('קין').textContent), 'בכרטיס: בנו של אדם');
  // ענפים: בהתחלה רק הענפים הראשיים, עם כפתור פתיחה
  const nCollapsed = cards().length;
  check(nCollapsed < G.P.length && d.querySelectorAll('.era-toggle').length > 50, 'ענפים סגורים עם כפתור פתיחה: ' + nCollapsed);
  check(cardOf('ראובן') && !!cardOf('חנוך בן ראובן'), 'ענף קטן (בני ראובן) פתוח מעצמו');
  // ענף גדול סגור: לחיצה על הכפתור פותחת אותו
  const closed = d.querySelector('#nodes .era-toggle:not(.is-open)');
  check(!!closed, 'יש ענף גדול סגור עם כפתור');
  const nBefore = cards().length;
  closed.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  check(cards().length > nBefore && d.body.classList.contains('mode-eras'), 'לחיצה על הכפתור פותחת ענף גדול');
  const LL0 = w.__kd.erasLayout();
  const noOver = L_ => { let o = 0; const byY = {}; L_.nodes.forEach(n => (byY[n.y] = byY[n.y] || []).push(n));
    Object.values(byY).forEach(r => { r.sort((a, b) => a.x - b.x); for (let i = 1; i < r.length; i++) if (r[i].x - r[i - 1].x < (r[i].w + r[i - 1].w) / 2 - 1) o++; }); return o; };
  check(noOver(LL0) === 0, 'בלי חפיפות כשהענפים הקטנים פתוחים: ' + noOver(LL0));
  check(LL0.at[pid('חנוך בן ראובן')].y > LL0.at[pid('ראובן')].y, 'בני ראובן מתחתיו');
  // אשה ליד בעלה
  const nach = LL0.at[pid('נח')], naama = LL0.at[pid('נעמה אחות תובל קין')];
  check(naama && naama.y === nach.y && Math.abs(naama.x - nach.x) - (naama.w + nach.w) / 2 < 20, 'נעמה ליד נח, באותה שורה');
  // כל הענפים
  d.querySelector('[data-branches=all]').click();
  check(cards().length === G.P.length, 'כל הענפים: כל הדמויות בעץ: ' + cards().length);
  check(d.querySelectorAll('#links .link .ln-tea').length > 100 && d.querySelectorAll('#links .link .ln-fam').length > 1000, 'קווים בצבעים של משפחה ושל רב ותלמיד');
  const LL = w.__kd.erasLayout();
  let over = 0; const ns = LL.nodes.slice().sort((a, b) => a.y - b.y);
  for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length && ns[j].y - ns[i].y < LL.NODE_H; j++)
    if (Math.abs(ns[i].x - ns[j].x) < (ns[i].w + ns[j].w) / 2) over++;
  check(over === 0, 'אין כרטיסים זה על זה: ' + over);
  let up = 0, all = 0, wf = 0, wall = 0;
  // אשה שמוצגת ליד בעלה עומדת בשורה שלו, גם כשאביה נמצא בענף אחר: לא סופרים את הקשר לאביה
  const besideHusband = new Set(LL.spouseLinks.map(s => s.b));
  G.E.forEach(e => {
    const A = LL.at[e.a], B = LL.at[e.b]; if (!A || !B || A.band !== B.band) return;
    if (e.t === 0 && !besideHusband.has(B)) { all++; if (A.y < B.y) up++; }
    if (e.t === 6 && G.P[e.b].fem) { wall++; if (A.y === B.y) wf++; }
  });
  check(up / all > 0.97, 'האב מעל בנו בכל הדורות: ' + up + ' מתוך ' + all);
  check(wf / wall > 0.9, 'האשה בשורה של בעלה: ' + wf + ' מתוך ' + wall);
  // קווי העץ: כל בן מחובר בקו אחד לאב שלו בעץ, ולא חוצה שורות
  check(LL.treeLinks.every(l => l.b.y - l.a.y < LL.NODE_H + LL.ROW_GAP + 1 || l.a.spine), 'כל קו בעץ יורד שורה אחת');
  // 1.4.5: נשים ובני משפחה מהמדרש, ליד בעליהן
  const beside = (h, wf) => { const A = LL.at[pid(h)], B = LL.at[pid(wf)]; return A && B && A.y === B.y && Math.abs(A.x - B.x) - (A.w + B.w) / 2 < 40; };
  check(beside('ישי', 'נצבת בת עדאל'), 'נצבת אם דוד ליד ישי');
  check(beside('תרח', 'אמתלאי בת כרנבו'), 'אמתלאי אם אברהם ליד תרח');
  check(beside('ראובן', 'אליורם בת חוי'), 'אשת ראובן לפי ספר הישר לידו');
  d.querySelector('[data-branches=main]').click();
  check(cards().length === nCollapsed, 'חזרה לענפים הראשיים');
  // הכפתור "הצג את כולם" על העץ
  const ab = d.getElementById('erasAllBtn');
  check(!!ab && ab.classList.contains('eras-only'), 'כפתור "הצג את כולם" על העץ');
  ab.click();
  check(cards().length === G.P.length && ab.getAttribute('aria-pressed') === 'true' && d.querySelector('[data-branches=all]').getAttribute('aria-checked') === 'true', 'הכפתור מציג את כולם');
  ab.click();
  check(cards().length === nCollapsed && /הצג את כולם/.test(ab.textContent), 'לחיצה שנייה חוזרת לענפים הראשיים');
  const chip = cardOf('חוה');
  check(!!chip, 'חוה בעץ התקופות');
  chip.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  check(!d.body.classList.contains('mode-eras') && d.getElementById('focusName').textContent === 'חוה', 'לחיצה על שם פותחת את האילן שלו');
  check(d.getElementById('focusEra').textContent === 'מאדם עד נח', 'בכרטיס: התקופה שלו');
  d.getElementById('focusEra').click();
  check(d.body.classList.contains('mode-eras') && d.querySelector('#nodes .is-flash'), 'לחיצה על התקופה מראה אותו בעץ התקופות');
  const q2 = d.getElementById('q'); q2.value = 'הלל'; q2.dispatchEvent(new w.Event('input'));
  q2.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' }));
  check(d.body.classList.contains('mode-eras'), 'חיפוש בתוך "כל הדורות" נשאר שם ומראה את מקומו');
  d.querySelector('[data-mode=person]').click();
  check(!d.body.classList.contains('mode-eras') && d.querySelectorAll('#nodes .node').length > 0, 'חזרה לאילן של דמות');
  // 1.4.109: לשונית "סדר הדורות"
  d.querySelector('[data-mode=list]').click();
  const lvRows = () => Array.from(d.querySelectorAll('#lvBody .lv-row'));
  check(d.body.classList.contains('mode-list') && !d.getElementById('listView').hidden && lvRows().length === G.P.length, 'סדר הדורות: כל הדמויות ברשימה אחת');
  const lvIdx = n => lvRows().findIndex(b => G.P[+b.getAttribute('data-p')].name === n);
  check(lvIdx('אדם') === 0 && lvIdx('אברהם') < lvIdx('יצחק') && lvIdx('יצחק') < lvIdx('יעקב') && lvIdx('משה') < lvIdx('דוד'), 'סדר הדורות: אדם ראשון, אברהם לפני יצחק ויעקב, משה לפני דוד');
  check(lvIdx('הלל') < lvIdx('רבי עקיבא') && lvIdx('רבי עקיבא') < lvIdx('רב אשי') && lvIdx('רב אשי') < lvIdx('רב האי גאון') && lvIdx('רב האי גאון') < lvIdx('רש"י') && lvIdx('רש"י') < lvIdx('רבי חיים ויטאל'), 'סדר הדורות: הלל, רבי עקיבא, רב אשי, רב האי גאון, רש"י, רבי חיים ויטאל');
  check(lvIdx('רבן גמליאל הזקן') < lvIdx('רבן גמליאל דיבנה'), 'סדר הדורות: האב לפני הבן בתקופה שאין בה שנים');
  const KO = w.KDOrder;
  check(KO.hebYear(4856) === 'ד\'תתנ"ו' && KO.hebYear(5276) === 'ה\'רע"ו' && KO.hebYear(5015) === 'ה\'ט"ו', 'שנה עברית');
  const lf = d.getElementById('lvFilter'); lf.value = 'רבי עקיבא'; lf.dispatchEvent(new w.Event('input'));
  await new Promise(r => setTimeout(r, 200));
  const vis = lvRows().filter(b => !b.parentNode.hidden);
  check(vis.length > 0 && vis.length < 60 && vis.some(b => G.P[+b.getAttribute('data-p')].name === 'רבי עקיבא'), 'סדר הדורות: סינון לפי שם');
  lf.value = ''; lf.dispatchEvent(new w.Event('input')); await new Promise(r => setTimeout(r, 200));
  const rowAk = lvRows()[lvIdx('רבי עקיבא')]; rowAk.click();
  check(!d.body.classList.contains('mode-list') && d.getElementById('focusName').textContent === 'רבי עקיבא', 'סדר הדורות: לחיצה על שם פותחת את האילן שלו');
  d.querySelector('[data-mode=list]').click();
  const q3 = d.getElementById('q'); q3.value = 'הלל'; q3.dispatchEvent(new w.Event('input'));
  q3.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' }));
  check(d.body.classList.contains('mode-list') && d.querySelector('#lvBody .is-flash'), 'חיפוש בתוך סדר הדורות מראה את מקומו ברשימה');
  d.querySelector('[data-mode=person]').click();
  // 1.4.109: מדד אמינות ו"רק מה שכתוב במפורש"
  const qy = d.getElementById('q'); qy.value = 'רבא בריה דרבה בר רב הונא'; qy.dispatchEvent(new w.Event('input')); qy.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' }));
  check(d.getElementById('focusName').textContent.indexOf('רבא בריה דרבה בר רב הונא') === 0 && /לפי צורת השם/.test(d.querySelector('#focusFacts .trust').textContent), 'מדד אמינות בכרטיס: קשר לפי צורת השם');
  const hasNode = n => Array.from(d.querySelectorAll('#nodes .node')).some(g => g.textContent.indexOf(n) >= 0);
  check(hasNode('רבה בר רב הונא'), 'לפני הסינון: אביו רבה בר רב הונא באילן');
  d.querySelector('[data-filter=strict]').click();
  check(d.querySelector('[data-filter=strict]').getAttribute('aria-pressed') === 'true' && !Array.from(d.querySelectorAll('#nodes .node')).some(g => /^רבה בר רב הונא/.test(g.textContent.trim())), 'רק מה שכתוב במפורש: הקשר לפי צורת השם מוסתר');
  d.querySelector('[data-filter=strict]').click();
  check(KG.strictOk({ f: 'x' }) && KG.strictOk({ f: 'h' }) && !KG.strictOk({ f: 'n' }) && !KG.strictOk({ f: 'xd' }) && KG.strictOk({ f: 'nx' }) && !KG.strictOk({ f: 's' }), 'מה נחשב "כתוב במפורש"');
  // 1.4.3: דמויות מהמפתח של סדר הדורות
  check(G.P.length > 4000 && G.P.some(p => p.name === 'רבי יעקב מקורסין'), 'דמויות חדשות מהמפתח של סדר הדורות');
  w.__kd.setFocus(find('רבי יעקב מקורסין').i, true);
  check(!!d.querySelector('#focusFacts .src-link') && /סדר הדורות/.test(d.querySelector('#focusFacts .src-link').textContent), 'כפתור למקור בסדר הדורות');
  check(!G.P.some(p => /אלפסי/.test(p.name) && p.name !== 'הרי"ף'), 'הרי"ף לא נוסף שוב');
  // 1.4.5: כל קשר מהמדרש עם המקור, והספקות מסומנים
  const mid = ['אמתלאי בת כרנבו', 'צללפונית', 'נצבת בת עדאל', 'עדינה (אשת לבן)', 'מרושה בת מולד'];
  check(mid.every(n => G.P.some(p => p.name === n && p.fem)), 'נשים חדשות מהמדרש');
  const ruthE = G.E.find(e => e.t === 0 && G.P[e.a].name === 'עגלון' && G.P[e.b].name === 'רות');
  check(ruthE && /d/.test(ruthE.f), 'רות בת עגלון מסומנת בספק');
  // 1.4.6: בני משפחה של ראשונים ואחרונים מקורא הדורות
  const famE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
  check(!!famE('המבי"ט (רבי משה מטראני)', 'מהרי"ט (רבי יוסף מטראני)', 0), 'המבי"ט אביו של המהרי"ט');
  check(!!famE('רבי שמואל בן חפני הכהן', 'רב האי גאון', 4), 'רב שמואל בן חפני חמיו של רב האי גאון');
  const kal = famE('רבי בנימין זאב', 'רבי שמואל קלעי', 4);
  check(kal && /d/.test(kal.f), 'רבי שמואל קלעי חתנו של רבי בנימין זאב, בספק');
  check(G.P.some(p => p.name === 'רבי אברהם שלום') && G.P.some(p => p.name === 'רבי אברהם שלום (חתן רבי חייא רופא)'), 'שני רבי אברהם שלום נשארים נפרדים');
  // 1.4.7: הגהות מנחם ציון, ואיחוד דמויות כפולות
  check(!!famE('רבי קלמן האברקשטין', 'מהרש"ל (רבי שלמה לוריא)', 4), 'רבי קלמן האברקשטין חמיו של המהרש"ל');
  check(!!famE('הט"ז (רבי דוד הלוי)', 'רבי ישעיה הלוי (בן הט"ז)', 0), 'הט"ז אביו של רבי ישעיה');
  check(!G.P.some(p => ['רבי דוד בעל הט"ז', 'רבי יואל סירקס', 'רבי שמואל די מדינה (המהרשד"ם)', 'רבי אלחנן בר"י הזקן'].includes(p.name)), 'דמויות כפולות אוחדו');
  check(!!famE('רשד"ם (רבי שמואל דמדינה)', 'רבי משה די מדינה (בן המהרשד"ם)', 0), 'הקשר עבר לדמות המאוחדת');
  check(G.P.filter(p => /^רבי יהודה מפרישי/.test(p.name)).length === 2 && new Set(G.P.filter(p => /^רבי יהודה מפרישי/.test(p.name)).map(p => p.name)).size === 2, 'שני רבי יהודה מפרישי בשמות שונים');
  // 1.4.8: בית חשמונאי, ועוד נשים מספר הישר
  check(['יהודה המכבי (בן מתתיהו)', 'יונתן בן מתתיהו', 'שמעון בן מתתיהו', 'אלעזר בן מתתיהו', 'יוחנן בן מתתיהו'].every(n => famE('מתתיהו בן יוחנן כהן גדול', n, 0)), 'חמשת בני מתתיהו');
  check(!!famE('ינאי המלך (אלכסנדר)', 'אלכסנדרא המלכה (אשת ינאי)', 6), 'ינאי ואשתו');
  const sbs = famE('שמעון בן שטח', 'אלכסנדרא המלכה (אשת ינאי)', 3);
  check(sbs && /d/.test(sbs.f), 'שמעון בן שטח אחי המלכה, בספק');
  check(!!famE('אשמוע (אשת למך)', 'נח', 0) && !!famE('מחלת בת ארם (אשת בנימין)', 'בלע', 0), 'אמו של נח ונשי בנימין לפי ספר הישר');
  const asn = famE('דינה', 'אסנת', 0);
  check(asn && /d/.test(asn.f), 'אסנת בת דינה, בספק');
  const LL8 = (d.getElementById('erasAllBtn').click(), w.__kd.erasLayout());
  const bes = (h, wf) => { const A = LL8.at[pid(h)], B = LL8.at[pid(wf)]; return A && B && A.y === B.y; };
  check(bes('ינאי המלך (אלכסנדר)', 'אלכסנדרא המלכה (אשת ינאי)') && bes('בנימין', 'מחלת בת ארם (אשת בנימין)'), 'הנשים החדשות ליד בעליהן');
  d.getElementById('erasAllBtn').click();
  // 1.4.11: מסדר תנאים ואמוראים שבסדר הדורות
  check(!!famE('איבו (אבוה דרב)', 'רב', 0) && !!famE('אבא בר אחא בר סלא (מכפרי)', 'רבי חייא', 0), 'אביו של רב, ובני אבא בר אחא בר סלא');
  check(!!famE('רבי חייא', 'רבה בר בר חנה', 5) && !!famE('מרתא (בן אבא בר אחא בר סלא)', 'רב', 5), 'רבי חייא ומרתא דודים');
  check(!!famE('רבן גמליאל ברבי', 'רבי יהודה נשיאה', 0) && !!famE('רבי יהודה נשיאה', 'הלל הנשיא (בן רבי יהודה נשיאה)', 0), 'שושלת הנשיאים עד הלל הנשיא');
  check(!!famE('ישוע (חמיו של רבי עקיבא)', 'רבי עקיבא', 4), 'חמיו של רבי עקיבא');
  check(!G.P.some(p => /^רבי יוסי הגלילי \(/.test(p.name)) && G.E.filter(e => e.t === 0 && G.P[e.a].name === 'רבי יוסי הגלילי').length === 2, 'רבי יוסי הגלילי אחד, עם בניו (רבי אליעזר ורבי חנניה; רבי אלעזר ורבי אליעזר הם אחד)');
  const abg = famE('אבא (אחי רבן גמליאל)', 'רבן גמליאל דיבנה', 3);
  check(abg && /d/.test(abg.f), 'אבא אחי רבן גמליאל, בספק');
  // 1.4.12: איחוד כפילויות כתיב (בן/בר/ברבי)
  check(!G.P.some(p => ['רבי אליעזר בר רבי צדוק', 'רבי אלעזר בר רבי שמעון', 'רבי יוסי בר רבי חלפתא', 'מר בריה דרב אשי'].includes(p.name)), 'כפילויות כתיב אוחדו');
  check(G.E.filter(e => e.t === 0 && G.P[e.a].name === 'רבי צדוק').length === 2, 'לרבי צדוק שני בנים: רבי אליעזר ורבי אלעזר');
  check(G.E.filter(e => e.t === 0 && G.P[e.b].name === 'רבי אלעזר ברבי שמעון').length === 1, 'אב אחד לרבי אלעזר ברבי שמעון');
  // 1.4.13: עוד מסדר הדורות
  check(!!famE('רבי יהודה הלוי', 'ראב"ע (רבי אברהם אבן עזרא)', 4), 'הראב"ע חתן רבי יהודה הלוי');
  check(!!famE('רבי חייא', 'חזקיה בר רבי חיא', 0) && !!famE('רבי חייא', 'רבי יהודה בן רבי חייא', 0), 'חזקיה ויהודה בני רבי חייא הגדול');
  check(!!famE('רבי קלונימוס הזקן', 'רבי שמואל חסיד בר קלונימוס הזקן', 0) && !!famE('רבי שמואל חסיד בר קלונימוס הזקן', 'רבי יהודה החסיד', 0) && !G.P.some(p => p.name === 'רבנו שמואל החסיד (אביו של רבי יהודה החסיד)'), 'שושלת רבי יהודה החסיד');
  // 1.4.14: רשב"י ובנו, ועוד
  check(!!famE('רבי שמעון בן יוחאי', 'רבי אלעזר ברבי שמעון', 0) && !G.P.some(p => p.name === 'רבי שמעון'), 'רשב"י אביו של רבי אלעזר');
  const pby = famE('רבי שמעון בן יוחאי', 'רבי פנחס בן יאיר', 4);
  check(pby && /d/.test(pby.f), 'רבי פנחס בן יאיר חתנו או חותנו של רשב"י, בספק');
  check(!!famE('מהרש"א (רבי שמואל במ\' יהודה)', 'רבי משה אב"ד לובלין (חתן מהרש"א)', 4), 'חתן המהרש"א');
  // 1.4.15: נכדו של רשב"י
  check(!!famE('רבי אלעזר ברבי שמעון', 'רבי יוסי ברבי אלעזר ברבי שמעון', 0) && !G.P.some(p => p.name === 'רבי שמעון (אביו של רבי יוסי ברבי אלעזר ברבי שמעון)'), 'רבי יוסי בנו של רבי אלעזר ברבי שמעון');
  // 1.4.16: גאונים כפולים
  check(!G.P.some(p => ['רבי סעדיה פיומי', 'מר רב צמח בר מר חיים', 'רב פלטויה'].includes(p.name)), 'גאונים כפולים אוחדו');
  // 1.4.17: סדר עולם, ואחרונים
  check(!!famE('אלימלך', 'שלמון', 3) && !!famE('אמציהו', 'אמוץ', 3), 'מסדר עולם: אלימלך אחי שלמון, אמוץ אחי אמציה');
  check(!!famE('החכם צבי (רבי צבי הירש אשכנזי)', 'היעב"ץ (רבי יעקב עמדין)', 0) && famE('החכם צבי (רבי צבי הירש אשכנזי)', 'היעב"ץ (רבי יעקב עמדין)', 0).refs.length === 2, 'היעב"ץ בנו של החכם צבי, משני מקורות');
  check(!!famE('הגר"א (רבי אליהו מווילנא)', 'רבי אברהם בן הגר"א', 0) && !!famE('החתם סופר (רבי משה סופר)', 'רבי שמעון סופר (אב"ד קראקא)', 0), 'הגר"א ובנו, החתם סופר ובנו');
  // 1.4.18: עוד אחרונים
  check(!!famE('רבי משה אשכנזי היילפרין (תלמיד הרמ"א)', 'מהרש"א (רבי שמואל במ\' יהודה)', 4) && !!famE('התוספות יום טוב (רבי יום טוב ליפמן הלר)', 'רבי צבי הכהן (בעל עטרת צבי)', 4), 'חמיו של המהרש"א וחתן התוספות יום טוב');
  // 1.4.19: צאצאי הב"ח
  check(!!famE('הב"ח (רבי יואל סירקיש)', 'רבי ליב (אב"ד חאנטשין, בן הב"ח)', 0) && !!famE('רבי אריה יהודה ליב (בעל לוית חן)', 'רבי יוסף בנימין זאב וואלף (בן בעל לוית חן)', 0), 'ארבעה דורות מהב"ח');
  // 1.4.23: אב שנוסף מצורת השם אינו מקבל את שנת בנו, ואינו מוצג בלי קשר
  {
    const deg = new Map(); DATA.edges.forEach(e => { deg.set(e[1], (deg.get(e[1]) || 0) + 1); deg.set(e[2], (deg.get(e[2]) || 0) + 1); });
    check(!DATA.persons.some((p, i) => p[0].includes(' (אביו של ') && !deg.get(i)), 'אין אב מצורת השם בלי שום קשר');
    check(!DATA.year.some(([i]) => DATA.persons[i][0].includes(' (אביו של ')), 'לאב מצורת השם אין את שנת בנו');
    check(DATA.edges.some(e => e[0] === 4 && DATA.persons[e[2]][0] === 'רבנו גרשון (חתן הרמב"ן)' && e[3].includes('d')), 'חותנו של אבי הרלב"ג מסומן בספק');
  }
  // 1.5.26: ספרי ההלכה של האחרונים ומפרשי השולחן ערוך
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('הנודע ביהודה (רבי יחזקאל סג"ל לנדא)', 'בעל חיי אדם (רבי אברהם דנציג)', 1), 'הנודע ביהודה רבו של בעל חיי אדם');
    check(!!fE('רבי נתן נטע (אבי רבי יהונתן אייבשיץ)', 'רבי יהונתן אייבשיץ (בעל אורים ותומים)', 0), 'אביו של רבי יהונתן אייבשיץ');
    check(G.P.filter(p => /^רבי מאיר('ל)? מפר(י)?מישלאן$/.test(p.name)).length === 1, 'רבי מאיר\'ל מפרמישלאן פעם אחת');
  }
  // 1.5.25: שאר מפרשי התנ"ך, ספרי ההלכה של הראשונים, מפרשי הש"ס והמדרשים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי יהודה החסיד', 'אור זרוע (רבי יצחק מוינה)', 1), 'רבי יהודה החסיד רבו של האור זרוע');
    check(!!fE('רבי פתחיה (אבי תרומת הדשן)', 'תרומת הדשן (רבי ישראל איסרלן)', 0), 'אביו של בעל תרומת הדשן');
    check(!!fE('רבי ישעיה אזולאי (סב החיד"א)', 'רבי יצחק אזולאי (אבי החיד"א)', 0), 'סבו של החיד"א');
    check(!!fE('רבי יעקב קרנץ (המגיד מדובנא)', 'רבי יצחק קרנץ (מ"מ מעזריטש, בן המגיד מדובנא)', 0), 'בנו של המגיד מדובנא');
  }
  // 1.5.24: ספרי חסידות, קבלה, מוסר ומחשבה (הקדמות, הסכמות וחתימות)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const CH = 'החוזה מלובלין (רבי יעקב יצחק הלוי הורוויץ, בעל דברי אמת)';
    check(!!fE('רבי אלימלך מליז\'נסק', CH, 1), 'רבי אלימלך רבו של החוזה מלובלין');
    check(!!fE(CH, 'רבי יעקב יצחק (היהודי הקדוש מפשיסחא)', 1), 'החוזה רבו של היהודי הקדוש');
    check(!!fE('רבי שלום מפארבישטש (אבי רבי ישראל מרוזין)', 'רבי ישראל מרוזין', 0), 'אביו של רבי ישראל מרוזין');
    check(!!fE('רבי שלמה זלמן (אבי הגר"א)', 'הגר"א (רבי אליהו מווילנא)', 0), 'אביו של הגר"א');
    check(!!fE('רבי יוסף זונדל מסלאנט', 'רבי ישראל מסלאנט', 1), 'רבי זונדל מסלנט רבו של רבי ישראל סלנטר');
    check(G.P.filter(p => /^רבי יחיאל מיכל.*(זלוטשוב|זלאטשוב)\)?$/.test(p.name)).length === 1, 'המגיד מזלוטשוב פעם אחת');
    check(G.P.filter(p => /^החוזה מלובלין/.test(p.name)).length === 1, 'החוזה מלובלין פעם אחת');
  }
  // 1.5.23: מפרשי הש"ס, הירושלמי והמשנה (בן יהוידע, רש"ש, גליון הש"ס, פני יהושע, ריטב"א, קרבן העדה, תוספות יום טוב ועוד)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('האור החיים (רבי חיים בן עטר)', 'החיד"א (רבי חיים יוסף דוד אזולאי)', 1), 'האור החיים רבו של החיד"א');
    check(!!fE('רבי יהודה בר יקר', 'הרמב"ן', 1), 'רבי יהודה בר יקר רבו של הרמב"ן');
    check(!G.P.some(p => p.name === 'רב אשי (אביו של רב סמא בריה דרב אשי)'), 'רב אשי אחד, אבי רב סמא ומר בר רב אשי');
    check(!!fE('רב אשי', 'רב סמא בריה דרב אשי', 0), 'רב סמא בנו של רב אשי');
  }
  // 1.5.22: חידושי האחרונים על הש"ס מדיקטה
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('החתם סופר (רבי משה סופר)', 'הכתב סופר (רבי אברהם שמואל בנימין סופר)', 1), 'החתם סופר רבו של הכתב סופר ("כאשר למדתי אצלו מס\' חולין")');
    check(!!fE('רבי צבי הלוי הורוויץ (אבי בעל ההפלאה)', 'רבי פנחס (רב בפרנקפורט, אחי רבי שמעלקא)', 0), 'אביו של ההפלאה');
    check(G.P.filter(p => /^רבי יצחק (מקארלין|מינקובסקי)/.test(p.name)).length === 1, 'בעל קרן אורה פעם אחת');
  }
  // 1.5.21: שאר השו"ת מדיקטה (כ-130 כרכים)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('הגר"א (רבי אליהו מווילנא)', "רבי חיים מוולוז'ין", 1), 'הגר"א רבו של רבי חיים מוולוז\'ין');
    check(!!fE('רבי שלום שכנא (אבי הצמח צדק)', 'הצמח צדק (רבי מנחם מנדל שניאורסון מליובאוויטש)', 0), 'אבי הצמח צדק');
    check(G.E.some(e => e.t === 3 && [G.P[e.a].name, G.P[e.b].name].includes('רבנו יהודה (בן הרא"ש)') && [G.P[e.a].name, G.P[e.b].name].includes('הטור (רבנו יעקב בן הרא"ש)')), 'רבנו יהודה אחי הטור');
    check(G.P.filter(p => /קלאצקין/.test(p.name) && /^רבי אליהו/.test(p.name)).length === 1, 'רבי אליהו קלאצקין פעם אחת');
  }
  // 1.5.20: עוד שו"ת אחרונים (אבני נזר, כתב סופר, מהר"ם שיק, משיב דבר, דברי חיים, מחנה חיים, רבי עקיבא איגר, אחיעזר ועוד)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי משה גינז (אבי רבי עקיבא איגר)', 'רבי עקיבא איגר', 0), 'אביו של רבי עקיבא איגר');
    check(!!fE('הרבנית שרל (בת רבי עקיבא איגר, אשת החתם סופר)', 'הכתב סופר (רבי אברהם שמואל בנימין סופר)', 0), 'הכתב סופר נכד רבי עקיבא איגר דרך אמו');
    check(!!fE('רבי מנחם מענדל מקוצק', 'האבני נזר (רבי אברהם בורנשטיין)', 4), 'הקוצקער חמיו של האבני נזר');
    check(G.E.filter(e => e.t === 0 && G.P[e.b].name === 'רבי יונה (בן רבי שלמה בן הרמב"ן)').length === 2, 'לנכד הרמב"ן אב אחד ואם אחת');
    check(!G.P.some(p => p.name === 'רבי חיים הלוי (חתן הנצי"ב)'), 'רבי חיים מבריסק לא נרשם כחתן הנצי"ב');
  }
  // 1.5.19: מפרשי התנ"ך (רש"י, רד"ק, רלב"ג, מצודות, מלבי"ם, אברבנאל, אבן עזרא, רמב"ן, אור החיים ועוד)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('משה', 'אהרן', 1), 'משה רבו של אהרן (רש"י: "נכנס אהרן שנה לו משה פרקו")');
    check(!!fE('אברהם', 'אליעזר עבד אברהם', 1), 'אברהם רבו של אליעזר');
    check(!!fE('איזבל', 'יהורם בן אחאב', 0), 'איזבל אם יהורם בן אחאב');
  }
  // 1.5.18: עוד שו"ת אחרונים (שואל ומשיב, דברי מלכיאל, מהרש"ם, רב פעלים, מלמד להועיל, שבט סופר, בנין ציון, תשובה מאהבה, תורת נתנאל, יין הטוב ועוד)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('החתם סופר (רבי משה סופר)', 'הכתב סופר (רבי אברהם שמואל בנימין סופר)', 0), 'הכתב סופר בן החתם סופר');
    check(!!fE('הכתב סופר (רבי אברהם שמואל בנימין סופר)', 'השבט סופר (רבי שמחה בונם סופר)', 0), 'השבט סופר בן הכתב סופר');
    check(!!fE('רבי נפתלי הירש וייל (אבי בעל קרבן נתנאל)', 'רבי נתנאל וייל (בעל קרבן נתנאל)', 0), 'אבי בעל קרבן נתנאל (מחתימת בנו)');
    check(!!fE('רבי אליהו (בן רבי משה חיים, אבי הבן איש חי)', 'הבן איש חי (רבי יוסף חיים)', 0), 'אבי הבן איש חי');
    check(G.P.filter(p => p.name === 'רבי יוסף שאול נתנזון (בעל שואל ומשיב)').length === 1 && !G.P.some(p => p.name === 'בעל שואל ומשיב (רבי יוסף שאול הלוי נתנזון)'), 'בעל שואל ומשיב פעם אחת');
    check(G.E.some(e => e.t === 1 && G.P[e.b].name === 'רבי עקיבא' && G.P[e.a].name === 'רבן גמליאל דיבנה'), 'רבן גמליאל רבו של רבי עקיבא (בספק)');
  }
  // 1.5.17: שו"ת האחרונים (רמ"א, מהרש"ל, ב"ח, מהרשד"ם, רדב"ז, רא"ם, אבקת רוכל, חוות יאיר, חכם צבי, שבות יעקב, נודע ביהודה, חתם סופר)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי עקיבא איגר', 'החתם סופר (רבי משה סופר)', 4), 'רבי עקיבא איגר חמיו של החתם סופר ("ממו"ח הגאון מהו\' עקיבא איגר")');
    check(!!fE('רבי פנחס (רב בפרנקפורט, אחי רבי שמעלקא)', 'החתם סופר (רבי משה סופר)', 1), 'ההפלאה רבו של החתם סופר ("אשר מימיהם שתיתי")');
    check(!fE('רבי פנחס הורוויץ', 'החתם סופר (רבי משה סופר)', 1), 'ההפלאה אינו רבי פנחס הורוויץ גיסו של הרמ"א');
    check(!G.P.some(p => p.name === 'בעל מנחת יעקב'), 'בעל מנחת יעקב הוא השבות יעקב ("כתבתי בספרי מנחת יעקב"): אוחדו');
    check(!fE('השבות יעקב (רבי יעקב רישר)', 'בעל אליה רבה (רבי אליהו שפירא)', 4), 'בעל אליה רבה גיסו של השבות יעקב ולא חמיו');
    check(!!fE('הרשב"א', 'המגיד משנה', 1) || G.E.some(e => e.t === 1 && G.P[e.a].name === 'הרשב"א' && /מגיד משנה/.test(G.P[e.b].name)), 'המגיד משנה תלמיד הרשב"א (רדב"ז)');
  }
  // 1.5.16: שו"ת הראשונים (רשב"א, רא"ש, ריב"ש, תשב"ץ, רמב"ם ואגרותיו, מהר"ם, אור זרוע, תרומת הדשן, מהרי"ק, מהרי"ל)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי צמח (אבי הרשב"ץ)', 'רשב"ץ', 0), 'אבי התשב"ץ רבי צמח ("אבא מרי ה"רר צמח")');
    check(!!fE('הרמב"ם', 'רבי דוד בן מימון (אחי הרמב"ם)', 3), 'רבי דוד אחי הרמב"ם (אגרות הרמב"ם)');
    check(!!fE('מהר"ם מרוטנבורג', 'מהר"ח אור זרוע (רבי חיים בן בעל אור זרוע)', 1), 'מהר"ח אור זרוע תלמיד מהר"ם ("מורי רבינו מאיר")');
    check(!!fE('רבי אהרן (דודו ורבו של תרומת הדשן)', 'תרומת הדשן (רבי ישראל איסרלן)', 1), 'תרומת הדשן: "ממורי דודי הקדוש מהר"ר אהרן"');
    check(!!fE('ריב"ש', 'רבי יצחק בונפוש בן שאלתיאל (חתן הריב"ש)', 4), 'חתן הריב"ש (שו"ת הריב"ש)');
  }
  // 1.5.15: מפרשי המשנה (רמב"ם, רש"י, תוספות יום טוב, מלאכת שלמה, תפארת ישראל); כפילויות בירושלמי
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('אנטיגנוס איש סוכו', 'צדוק (תלמיד אנטיגנוס איש סוכו)', 1) && !!fE('אנטיגנוס איש סוכו', 'ביתוס (תלמיד אנטיגנוס איש סוכו)', 1), 'צדוק ובייתוס תלמידי אנטיגנוס (רמב"ם ורש"י על אבות)');
    check(!!fE('עתניאל', 'אהוד', 1), 'עתניאל מסר לאהוד (רש"י על אבות)');
    check(!!fE('שמעון הצדיק', 'שמעי (אחי חוניו, בן שמעון הצדיק)', 0), 'שמעי בן שמעון הצדיק (רמב"ם מנחות)');
    check(!!fE('רבי אליעזר', 'רבי יהודה בן בתירא', 1), 'רבי יהודה בן בתירא תלמיד רבי אליעזר (תפארת ישראל)');
    const tr = fE('רבי טרפון', 'רבי עקיבא', 1); check(!!tr && /d/.test(tr.f), 'רבי טרפון רבו של רבי עקיבא: בספק (מאירי: חבירו)');
    check(!G.P.some(p => p.name === 'רבי מני') && !G.P.some(p => p.name === 'חיפה'), 'רבי מני הוא רבי מנא, וחיפה הוא בר איפא: אוחדו');
  }
  // 1.5.14: ראשונים נוספים על הש"ס (ריטב"א, רשב"ם, יד רמה, רבנו ניסים גאון, תוספות הרא"ש, מאירי)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רש"י', 'רשב"ם', 1) && !!fE('רבנו מאיר (חתן רש"י)', 'רשב"ם', 1), 'הרשב"ם: "כך שמעתי מרבינו זקני", "כך שמעתי מאבא מרי"');
    check(!!fE('אחות רבי חייא מאמו (אם רב)', 'רב', 0), 'אם רב, אחות רבי חייא מאמו (יד רמה סנהדרין)');
    check(!!fE('דוד', 'יואב', 1), 'יואב תלמידו של דוד (ריטב"א יומא)');
    check(!G.P.some(p => p.name === 'רב נחמן (בנו של רבי יעקב)'), 'רב נחמן סתם הוא רב נחמן בר יעקב (ריטב"א): אוחדו');
    check(!!fE('בת אלישע בן אבויה (אם רבי יעקב)', 'רבי יעקב', 0), 'רבי יעקב בר ברתיה דאחר (רבנו ניסים גאון)');
  }
  // 1.5.13: מדרש רבה ומפרשיו (מתנות כהונה, עץ יוסף, מהרז"ו), הגר"א ומאיר עין על סדר עולם
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('שם', 'יעקב', 1) && !!fE('עבר', 'אברהם', 1), 'האבות תלמידי שם ועבר (מהרז"ו קהלת רבה)');
    check(!!fE('אהרן', 'אלעזר בן אהרן', 1) && !!fE('אלעזר בן אהרן', 'פינחס', 1), 'פנחס תלמיד אלעזר ואלעזר תלמיד אהרן (מהרז"ו)');
    check(!!fE('בלשאצר', 'ושתי', 0), 'ושתי בת בלשאצר (עץ יוסף)');
    check(!G.P.some(p => p.name === 'צור (מלך מדין)') && !!fE('בלק', 'כזבי בת צור', 0), 'צור הוא בלק (רש"י, מתנות כהונה, מהרז"ו): אוחדו');
    check(!G.P.some(p => p.name === 'שבאל בן גרשם'), 'שבואל הוא יהונתן בן גרשם (בבא בתרא קי): אוחדו');
    const tm = fE('שם', 'תמר', 0); check(!!tm && /d/.test(tm.f), 'תמר בת שם (עץ יוסף): בספק מול ספר הישר');
    const ak = {}; DATA.aka.forEach(a => { const k = a[0] + '|' + a[1]; ak[k] = (ak[k] || 0) + 1; });
    check(!Object.values(ak).some(v => v > 1), 'אין שם נוסף שמופיע פעמיים לאותה דמות');
  }
  // 1.5.12: מפרשי הירושלמי (פני משה, קרבן העדה, מראה הפנים)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי יוסה', 'רבי מנא', 1), 'רבי מנא תלמיד רבי יוסה חבירו של אביו (פני משה, קרבן העדה, מראה הפנים)');
    check(!!fE('רבי אלעזר בן פדת', 'רבי זירא', 1) && !!fE('רבי אלעזר בן פדת', 'רבי יסא', 1), 'רבי זירא ורבי יסא תלמידי רבי אלעזר (פני משה, קרבן העדה)');
    check(!!fE('רבי יהושע בן לוי', 'רבי סימון', 1), 'רבי סימון תלמיד ריב"ל (פני משה ראש השנה)');
    check(!G.P.some(p => p.name === 'רבי אימי'), 'רבי אימי הוא רבי אמי (מראה הפנים): אוחדו');
    check(!G.P.some(p => p.name === 'אבוה דשמואל בר רב יצחק'), 'אבוה דשמואל בר רב יצחק הוא רב יצחק עצמו (פני משה)');
    const yn = fE('רבי שמעון ברבי', 'רבי יהודה נשיאה', 0); check(!!yn && /d/.test(yn.f), 'רבי יהודה נשיאה בן רבי שמעון ברבי (קרבן העדה): בספק');
  }
  // 1.5.11: חידושי אגדות של המהרש"א ורבנו חננאל
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי חנינא בר חמא', 'רב', 1), 'רבי חנינא רבו של רב (רבנו חננאל יומא)');
    check(!!fE('רבי חנינא בר חמא', 'רבי יוחנן', 1), 'רבי יוחנן תלמיד רבי חנינא (מהרש"א בבא מציעא, רבנו חננאל שבת)');
    check(!!fE('זעירי', 'רב חייא בר אשי', 1), 'זעירי רבו של רב חייא בר אשי (רבנו חננאל שבת)');
    check(!!fE('רבי אליעזר', 'אונקלוס הגר', 1) && !!fE('רבי יהושע', 'אונקלוס הגר', 1), 'אונקלוס מפי רבי אליעזר ורבי יהושע (מגילה ג.)');
    check(!!fE('רבה', 'רב חנינא (אחי רבה)', 3), 'רב חנינא ורב אושעיא אחי רבה (מהרש"א סנהדרין)');
    check(!G.P.some(p => p.name === 'רבי אושעיא'), 'רבי אושעיא תלמיד רבי אוחד עם רבי הושעיא (רבה)');
  }
  // 1.5.10: מפרשי התנ"ך על כל התנ"ך
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!G.P.some(p => p.name === 'יעבץ'), 'עתניאל הוא יעבץ (רש"י, רד"ק, אברבנאל): אוחדו');
    check(!!fE('לבן', 'בלהה', 0) && !!fE('לבן', 'זלפה', 0), 'בלהה וזלפה בנות לבן (רש"י)');
    check(!!fE('משה', 'איתמר', 1), 'משה לימד את בני אהרן (רש"י במדבר ג, א)');
    check(!fE('נמשי', 'יהוא', 0), 'נמשי סבו של יהוא, לא אביו (מצודת דוד, רלב"ג)');
  }
  // 1.5.9: רבה בר חנה ורבה בר בר חנה (תוספות ורש"י סנהדרין); שמות נוספים מרש"י
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי חייא', 'רבה בר חנה (בן אחי רבי חייא)', 5), 'רבה בר חנה בן אחי רבי חייא (תוספות סנהדרין)');
    const u = fE('רבי חייא', 'רבה בר בר חנה', 5); check(!!u && /d/.test(u.f), 'רבה בר בר חנה כבן אחי רבי חייא: בספק');
  }
  // 1.5.8: כלל המפרשים; רש"י ותוספות על הש"ס
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!G.P.some(p => p.name === 'הגדולים'), 'זבדיאל בן הגדולים: אבן עזרא "בן אחד מהגדולים", אין אב בשם הגדולים');
    check(G.P.some(p => p.name === 'זבדיאל בן הגדולים'), 'זבדיאל בן הגדולים נשאר בעץ');
    check(!fE('יכניה', 'פדיה', 0) && !!fE('שאלתיאל', 'פדיה', 0), 'פדיה בן שאלתיאל (רד"ק ומצודת דוד), לא בן יכניה');
    check(!fE('שאלתיאל', 'זרבבל', 0), 'זרובבל אינו בנו של שאלתיאל (רד"ק, מצודת דוד, אבן עזרא)');
    const ky = fE('יפנה', 'כלב', 0); check(!!ky && /d/.test(ky.f), 'כלב בן יפונה: בספק (רש"י: כינוי)');
    check(!!fE('רב אשי', 'רב מרדכי (תלמיד רב אשי)', 1), 'רב מרדכי תלמיד רב אשי (רש"י ביצה וגיטין)');
    check(!!fE('רב יהודה', 'רב יחזקאל', 1), 'רב יהודה רבו של אביו רב יחזקאל (רש"י קידושין)');
  }
  // 1.5.7: עוד מסכתות בבלי וירושלמי
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי עקיבא', 'נחמיה העמסוני', 1), 'נחמיה העמסוני שימש את רבי עקיבא (ירושלמי סוטה)');
    check(!!fE('רב פפא', 'רב הונא בריה דרב נחמן', 3) || G.E.some(e => G.P[e.a].name === 'רב פפא' && G.P[e.b].name === 'רב הונא בריה דרב נחמן'), 'רב פפא נתן את בתו לרב הונא בריה דרב נחמן (הוריות)');
    check(!G.P.some(p => p.name === 'רבי זירא (אביו של רבי אהבה ברבי זירא)'), 'רבי אהבה בנו של רבי זירא (עירובין)');
  }
  // 1.5.6: משנה, תוספתא וברטנורא; כפילויות שאוחדו
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('שמאי', 'דוסתאי איש כפר יתמה', 1), 'דוסתאי איש כפר יתמה: "שמעתי משמאי הזקן" (משנה ערלה)');
    check(!!fE('רבי עקיבא', 'חנניה בן חכינאי', 1), 'חנניה בן חכינאי "הרצה לפני רבי עקיבה" (תוספתא חגיגה)');
    check(!!fE('רבי אליעזר', 'רבי אילעאי (אביו של רבי יהודה ברבי אלעאי)', 1), 'רבי אלעאי תלמיד רבי אליעזר (תוספתא זבחים)');
    check(!G.P.some(p => p.name === 'רבי שמעון קשטילץ אשכנזי'), 'רבי שמעון קשטיאלץ: שני הכתיבים אוחדו');
    check(!G.P.some(p => p.name === 'רבי מיאשא בריה דרבי יהושע בן לוי'), 'רבי מיאשא בר בריה דריב"ל: אוחד');
  }
  // 1.4.118: עוד קשרי דוד עם הצד המפורש, ותיקון רבי אליהו הלוי
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('אחות רבן יוחנן בן זכאי (אם אבא סקרא)', 'אבא סקרא (ריש בריוני דירושלים)', 0), 'אבא סקרא בן אחותו של רבן יוחנן בן זכאי (גיטין)');
    check(!G.P.some(p => p.name === 'מהר"ם הלוי (אבי רבי אליהו הלוי)'), 'רבי אליהו הלוי תלמיד הרא"ם: בלי האב של אדם אחר באותו שם');
  }
  // 1.4.117: הדור שבאמצע בקשרי דוד ונכד - ר"י הזקן בעץ של רש"י
  {
    const fullR = KG.neighborhood(G, find('רש"י').i, { depth: KG.DEPTH_ALL });
    check(fullR.some(g => g.items.some(it => G.P[it.p].name === 'ר"י הזקן')), 'בעץ המלא של רש"י: ר"י הזקן (דרך אחות רבנו תם)');
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('אחות רבנו תם (אם ר"י הזקן)', 'ר"י הזקן', 0), 'אחות רבנו תם היא אם ר"י הזקן ("בן אחותו של ר"ת")');
  }
  // 1.4.116: הבנות שחסרו - נכדים דרך הבת מופיעים בעץ המלא
  {
    const R = find('רש"י').i;
    const fullR = KG.neighborhood(G, R, { depth: KG.DEPTH_ALL });
    const inR = n => fullR.some(g => g.items.some(it => G.P[it.p].name === n));
    check(inR('בת רש"י (אשת רבנו מאיר)') && inR('רבנו תם') && inR('רשב"ם') && inR('ריב"ם'), 'בעץ המלא של רש"י: בתו, ורבנו תם, רשב"ם וריב"ם');
    const fullN = KG.neighborhood(G, find('ראב"ן').i, { depth: KG.DEPTH_ALL });
    check(fullN.some(g => g.items.some(it => G.P[it.p].name === 'ראבי"ה')), 'בעץ המלא של ראב"ן: ראבי"ה בן בתו');
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const rm = fE('בת הרמב"ן (אשת רבנו גרשון, אם הרלב"ג)', 'רלב"ג', 0);
    check(!!rm && !KG.isSolid(rm), 'הרמב"ן אבי אמו של הרלב"ג: מסומן בספק');
    check(!G.P[find('אחלי').i].fem, 'אחלי בן ששן (רש"י ומצודת דוד), לא בת');
  }
  // 1.4.115: קשרי אחרונים מקורא הדורות, וסתירות שסומנו בספק
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי יהודה קארו (בן רבי יוסף קארו)', 'רבי ידידיה קארו (נכד מרן הבית יוסף)', 0), 'רבי ידידיה קארו בן רבי יהודה בן מרן');
    const sm = fE('רשד"ם (רבי שמואל דמדינה)', 'רבי שמעיה די מדינה (בן המהרשד"ם)', 0);
    check(!!sm && KG.flagNotes(sm).length >= 0 && !KG.isSolid(sm), 'רבי שמעיה די מדינה: בן או נכד, מסומן בספק');
  }
  // 1.4.114: שנות פטירה לגדולים מרכזיים, עם הדעות השונות
  {
    const inf = (n, k) => (DATA.info || []).filter(x => G.P[x[0]].name === n && x[1] === k);
    check(inf('הרא"ש', 'death_year').length === 1 && /פ"א/.test(inf('הרא"ש', 'death_year')[0][5] || ''), 'הרא"ש: פ"ח, ובהערה גם פ"א');
    check(inf('רב חנניה גאון (אביו של רב שרירא)', 'death_year').length === 1 && /רנ"ד/.test(inf('רב חנניה גאון (אביו של רב שרירא)', 'death_year')[0][2]), 'רב חנניה גאון: השנה מאגרת רב שרירא, ולא מהשורה שיש בה ט"ס');
  }
  // 1.4.113: ספרים משם הגדולים, שבחי הר"ן
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי אפרים, אב"ד סידילקוב (אחי מרת פיגא)', 'רבי נחמן מברסלב', 5), 'רבי אפרים מסידילקוב דודו של רבי נחמן מברסלב (שבחי הר"ן)');
    check((DATA.info || []).filter(x => G.P[x[0]].name === 'רבי שלמה אלגאזי' && x[1] === 'book').length >= 10, 'ספרי רבי שלמה אלגאזי משם הגדולים');
    const qq = d.getElementById('q'); qq.value = 'רבי שלמה אלגאזי'; qq.dispatchEvent(new w.Event('input')); qq.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' }));
    d.getElementById('focusSrcBtn').click();
    const rowsB = [...d.querySelectorAll('#bubbleBody .info-card dt')].filter(x => x.textContent === 'חיבר');
    check(rowsB.length === 1 && rowsB[0].nextSibling.querySelectorAll('button').length >= 10, 'ספרים רבים מוצגים בשורה אחת, עם כפתור מקור לכל ספר');
    d.body.click();
  }
  // 1.4.112: עוד פרטים לכרטיס, הערה כשיש עוד דעה
  {
    const inf = (n, k) => (DATA.info || []).filter(x => G.P[x[0]].name === n && x[1] === k);
    check(inf('הרי"ף', 'death_year').length === 1 && /תתפ"ג/.test(inf('הרי"ף', 'death_year')[0][5] || ''), 'הרי"ף: שנת פטירה, עם הדעה השנייה בהערה');
    check(inf('רש"י', 'age').length === 0, 'רש"י: הגיל שסותר את סדר הדורות לא מוצג');
    check(inf('רבי חיים ויטאל', 'age').length === 1 && inf('רבי חיים ויטאל', 'age')[0][2] === 'ע"ז שנים', 'גיל בכתיב עברי');
  }
  // 1.4.111: כרטיס "על הדמות", מקורות חדשים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי שמחה (אבי רבי נחמן מברסלב)', 'רבי נחמן מברסלב', 0) && !!fE('רבי ברוך ממעזיבוז', 'רבי נחמן מברסלב', 5), 'רבי נחמן מברסלב: אביו ודודו (חיי מוהר"ן)');
    check(!!fE('רבי שלום שרעבי (הרש"ש)', 'החיד"א (רבי חיים יוסף דוד אזולאי)', 1), 'הרש"ש רבו של החיד"א (מדבר קדמות)');
    check(!!fE('רב ששנא (אבי רב עמרם גאון)', 'רב עמרם גאון (בר ששנא)', 0), 'רב עמרם גאון בר ששנא (תשובות הגאונים)');
    check((DATA.info || []).some(x => G.P[x[0]].name === 'רש"י' && x[1] === 'death_year'), 'מידע: שנת פטירת רש"י מסדר הדורות');
    const qq = d.getElementById('q'); qq.value = 'רש"י'; qq.dispatchEvent(new w.Event('input')); qq.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' }));
    d.getElementById('focusSrcBtn').click();
    const card = d.querySelector('#bubbleBody .info-card');
    check(!!card && /פטירתו/.test(card.textContent) && /בלשון המקור/.test(card.textContent), 'כרטיס "על הדמות" בחלון המקורות, עם לשון המקור');
    d.body.click();
  }
  // 1.4.110: פירושי דברי הימים וסדר עולם
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('יכניה', 'צדקיה בן יכניה', 0) && !G.P.some(p => p.name === 'צדקיה בן יהויקים'), 'צדקיה בנו של יכניה (מצודת דוד ורד"ק)');
    const at = fE('אחאב', 'עתליה', 0);
    check(!!at && /d/.test(at.f) && !fE('עמרי', 'עתליה', 0) && !G.E.some(e => e.t === 3 && (G.P[e.a].name === 'עתליה' || G.P[e.b].name === 'עתליה')), 'עתליה: בת אחאב בספק, בלי אחים שנגזרו');
    check(!!fE('הימן המשורר', 'רוממתי עזר בן הימן', 0) && G.E.filter(e => e.t === 0 && G.P[e.a].name === 'הימן המשורר').length === 14, 'ארבעה עשר בני הימן');
    check(!!fE('רחביה בן אליעזר', 'ישעיהו בן רחביה', 0) && !!fE('זכרי בן ירם', 'שלמית בן זכרי', 0), 'צאצאי אליעזר בן משה (דברי הימים א כו, כה)');
    check(!!fE('רחבעם', 'אביהיל בת אליאב', 6) && !!fE('אליאב', 'אביהיל בת אליאב', 0), 'אביהיל בת אליאב אשת רחבעם');
    check(G.E.some(e => e.t === 3 && [G.P[e.a].name, G.P[e.b].name].sort().join() === ['גלית', 'ספי'].sort().join()), 'ספי אחיו של גלית (רש"י)');
  }
  // 1.4.109: שם הר"ן, משפחת טריווש
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const ran = find('הר"ן (רבינו נסים בר ראובן גירונדי)');
    check(!!ran && ran.aka.some(a => a.name === 'רבינו נסים בר ראובן גרונדי'), 'הר"ן: רבינו נסים בר ראובן גירונדי');
    check(!G.P.some(p => /^רבי ניסן ברבי ראובן/.test(p.name) || /^רבי ניסן בעל הדרשות/.test(p.name)) && !!find('רבי נסים בעל הדרשות'), 'אין "ניסן" במקום "נסים"');
    check(!!fE('רבי הירץ (אבי רבי אליעזר טריווש)', 'רבי אליעזר טריווש', 0) && !!fE('רבי אליעזר טריווש', 'רבי נפתלי טריווש', 0), 'משפחת טריווש: הירץ, אליעזר, נפתלי');
  }
  // 1.4.108: דמא, שמות ירושלמי
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('דמא (אבי רבי אלעזר בן דמא)', 'רבי אלעזר בן דמא', 0), 'אבי רבי אלעזר בן דמא');
    check(!!fE('דמא (אבי רבי אלעזר בן דמא)', 'רבי ישמעאל', 4), 'דמא גיסו של רבי ישמעאל');
    check(!!fE('רב ירמיה בר אבא', 'רב הונא בריה דרב ירמיה בר אבא', 0), 'אבי רב הונא בריה דרב ירמיה בר אבא');
    check(!G.P.find(p => p.name === 'רבי חייא בר בא'), 'רבי חייא בר בא אוחד');
  }
  // 1.4.107: אבות לתנאים ואמוראים, גיסים, הר"ן
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('יוחאי (אבי רבי שמעון בן יוחאי)', 'רבי שמעון בן יוחאי', 0), 'אבי רשב"י');
    check(!!fE('מהללאל (אבי עקביא בן מהללאל)', 'עקביא בן מהללאל', 0), 'אבי עקביא בן מהללאל');
    check(!!fE('רבי יעקב מקוצי', 'הסמ"ג (רבי משה מקוצי)', 0), 'אבי הסמ"ג');
    check(!!fE('הסמ"ק (רבי יצחק מקורביל)', 'המרדכי (רבי מרדכי בן הלל)', 4), 'הסמ"ק והמרדכי גיסים');
    check(!G.P.find(p => p.name === 'רבי ניסן ברבי ראובן'), 'רבי ניסן בר ראובן אוחד עם הר"ן');
    check(!G.P.find(p => p.name === 'רב קמוי'), 'רב קמוי אוחד עם רב קימוי גאון');
  }
  // 1.4.106: תלמידים מפורשים בסדר הדורות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי אליעזר', 'רבי מתיא בן חרש', 1), 'רבי מתיא בן חרש תלמיד רבי אליעזר');
    check(!!fE('רבי ישמעאל', 'רבי יוסי בן החוטף', 1), 'רבי יוסי בן החוטף תלמיד רבי ישמעאל');
    check(!!fE('רב פפא', 'רב הונא בר מנוח', 1), 'רב הונא בר מנוח תלמיד רב פפא');
    check(!!fE('רב שמואל בר מרתא', 'רב יצחק בר שמואל בר מרתא', 0), 'אבי רב יצחק בר שמואל בר מרתא');
  }
  // 1.4.105: בניו של..., יונתן בן עוזיאל
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('הלל', 'יונתן בן עוזיאל', 1), 'יונתן בן עוזיאל תלמיד הלל');
    check(!!fE('יהוצדק (אבי רבי שמעון בן יהוצדק)', 'רבי שמעון בן יהוצדק', 0) && !!fE('יהוצדק (אבי רבי שמעון בן יהוצדק)', 'רבי ישמעאל בן יהוצדק', 0), 'בני יהוצדק');
    check(!!fE('ישבב (אחי ישמעאל בן קמחית)', 'ישמעאל בן קמחית (כהן גדול)', 3), 'ישבב אחי ישמעאל בן קמחית');
    check(!!fE('עוקבא (אבי רב חמא ורב שימי)', 'רבי חמא בר עוקבא', 0), 'אבי רב חמא בר עוקבא');
    check(G.P.find(p => p.name === 'רבי מתיא בן חרש').era === 2, 'רבי מתיא בן חרש בתקופת התנאים');
  }
  // 1.4.104: אבות ובנים מסדר תנאים ואמוראים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const has = n => G.P.some(p => p.name === n);
    check(!!fE('יוסף (אבי רבי עקיבא)', 'רבי עקיבא', 0) && !!fE('יוסף (אבי סומכוס)', 'סומכוס', 0), 'אבותיהם של רבי עקיבא וסומכוס');
    check(!!fE('נורי (אבי רבי יוחנן בן נורי)', 'רבי יוחנן בן נורי', 0) && !!fE('אבקולס (אבי רבי זכריה בן אבקולס)', 'רבי זכריה בן אבקולס', 0), 'רבי יוחנן בן נורי ורבי זכריה בן אבקולס');
    check(!!fE('רבי ברכיה בוצריה', 'חנן בריה דרבי ברכיה', 0) && G.E.filter(e => e.t === 0 && G.P[e.b].name === 'חנן בריה דרבי ברכיה').length === 1, 'רב חנן בנו של רבי ברכיה בוצריה, אב אחד');
    check(!!fE('רבי שלמיא', 'רב חיננא בר שלמיא', 0) && !!fE('רבי שלמיא', 'רב יימר (בן רבי שלמיא)', 0), 'בני רבי שלמיא');
    check(!!fE('ערך (אבי רבי אלעזר בן ערך)', 'רבי אלעזר בן ערך', 0), 'אבי רבי אלעזר בן ערך');
    check(!has('רבי עקיבה (בן יוסף)') && !has('סומכוס (בן יוסף)') && !has('רבי יהושע בן חנניה'), 'לא נוצרו כפילויות לרבי עקיבא, סומכוס ורבי יהושע');
  }
  // 1.4.103: רבי אושעיא רבה אוחד, רבי יוסי ברבי יהודה, ניקוי שמות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const has = n => G.P.some(p => p.name === n);
    check(!has('רבי הושעיה') && !!fE('רב חמא בר ביסנא', 'רבי הושעיא', 0) && !!fE('רבי יהודה הנשיא', 'רבי הושעיא', 1), 'רבי אושעיא רבה מופיע פעם אחת עם אביו ורבו');
    check(!!fE('רבי יהודה ברבי אלעאי', 'רבי יוסה בר רבי יהודה', 0) && G.E.filter(e => e.t === 0 && G.P[e.b].name === 'רבי יוסה בר רבי יהודה').length === 1, 'רבי יוסי ברבי יהודה ואביו');
    check(!G.P.some(p => /\d|\u200d/.test(p.name)), 'אין מספרים או תווים נסתרים בשמות');
    check(!!fE('רבי חנינא סגן הכהנים', 'רבי שמעון בן הסגן', 0), 'רבי שמעון בן הסגן ואביו');
    check(!!fE('רבי משה כ"ץ נראל (אב"ד מיץ, בעל ברכת טוב)', 'רבי טוביה (בעל מעשה טוביה, בן רבי משה נראל)', 0), 'בעל מעשה טוביה ואביו');
    check(!!fE('רבי עזרא מלכי', 'בעל פרי חדש', 4), 'בעל פרי חדש גיסו של רבי עזרא מלכי');
  }
  // 1.4.102: אבות מחברים, אחי רבי פתחיה מרעגנשבורג, גיסים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const has = n => G.P.some(p => p.name === n);
    check(!!fE('רבי חיים ויטאל', 'רבי יעקב צמח', 1), 'רבי יעקב צמח תלמיד רבי חיים ויטאל');
    check(!!fE('רבי פתחיה מרעגנשבורג (בעל סבוב העולם)', 'רבי יצחק הלבן', 3) || !!fE('רבי יצחק הלבן', 'רבי פתחיה מרעגנשבורג (בעל סבוב העולם)', 3), 'רבי פתחיה אחי רבי יצחק הלבן');
    check(!!fE('רבי נפתלי הירש שור (אבי בעל תבואת שור)', 'בעל תבואת שור (רבי אפרים זלמן שור)', 0), 'אבי בעל תבואת שור');
    check(!!fE('רבי וואלף (אבי בעל אליה רבה)', 'בעל אליה רבה (רבי אליהו שפירא)', 0), 'אבי בעל אליה רבה');
    check(!!fE('רבי יהודה הלוי (אבי מהרש"א)', 'מהרש"א (רבי שמואל במ\' יהודה)', 0), 'אבי מהרש"א');
    check(!!fE('רבי שמואל (אבי בעל האגור)', 'רבי יעקב לנדא', 0), 'אבי בעל האגור');
    check(!!fE('הסמ"ג (רבי משה מקוצי)', 'רבי שמשון מקוצי', 4), 'שר מקוצי גיסו של הסמ"ג');
    check(!!fE('הרמ"א', 'בעל שארית יוסף', 4), 'בעל שארית יוסף גיסו של הרמ"א');
    check(!!fE('רבנו יחיאל מפריז', 'רבי פרץ חסיד', 0), 'רבי פרץ חסיד בן רבנו יחיאל מפריז');
    check(has('רבי בנימין מטודילה (בעל המסעות)') && has('רבי שלמה בן גבירול'), 'דמויות חדשות');
  }
  // 1.4.101: חכמי ספרד, נשות אמוראים, אבות ובנים, תיקון אב כפול
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const has = n => G.P.some(p => p.name === n);
    check(!!fE('רב נחמן', 'ילתא (אשת רב נחמן)', 6) && !!fE('אביי', 'חומה (אשת אביי)', 6), 'נשות אמוראים');
    check(!!fE('עקשיא (אבי רבי חנניה בן עקשיא)', 'רבי חנניה בן עקשיא', 0) && !!fE('איסור גיורא', 'רב מרי בר רחל', 0), 'רבי חנניה בן עקשיא, איסור גיורא');
    check(G.E.filter(e => e.t === 0 && G.P[e.b].name === 'רבי יודן בריה דרבי חמא').length === 1, 'אב אחד לרבי יודן בריה דרבי חמא');
    check(!!fE('רבי ברוך בר יצחק (אלבלייה)', 'הראב"ד הראשון (רבי אברהם הלוי בן דוד, בעל ספר הקבלה)', 1) && !!fE('רבי אברהם בן אסמאעל (תלמיד הרשב"א)', 'רבנו ירוחם', 1), 'רבותיהם של הראב"ד ורבנו ירוחם');
    check(!has('רב מארי') && !has('זוטרא בריה דרב מרי'), 'כפילויות אוחדו');
  }
  // 1.4.100: תיקון רב ותלמיד שהתהפכו, חתן מטולטשין
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי יעקב פולק', 'רבי שלום שכנא', 1) && !fE('רבי שלום שכנא', 'רבי יעקב פולק', 1), 'רבי יעקב פולק רבו של רבי שכנא');
    check(!!fE('רבי מיכל (מטולטשין)', 'רבי אברהם ממעזיבוז (חתן רבי מיכל מטולטשין)', 4), 'חתן רבי מיכל מטולטשין');
  }
  // 1.4.99: ערכים בארמית (אחוה, חתניה, חמוה), בני רבי יוסי בן חלפתא, איחוד רב ספרא
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const has = n => G.P.some(p => p.name === n);
    check(!!fE('רבי עקיבא', 'רבי יהושע בן כפוסאי', 4) && !!fE('רבי יהודה הנשיא', 'בן אלעשה (חתן רבי)', 4), 'חתנים: חתן רבי עקיבא וחתן רבי');
    check(!!fE('רבי יוסי בן רבי חלפתא', 'רבי חלפתא ברבי יוסי', 0) && !!fE('שמעון אחי עזריה', 'רבי אלעזר בן עזריה', 5), 'בני רבי יוסי, דודו של ראב"ע');
    check(!has('רב ספרא (אחיו של רב דימי)') && !!fE('רב דימי אחוה דרב ספרא', 'רב ספרא', 3), 'רב ספרא אחד, ורב דימי אחיו');
    check(!!fE('רבי יהושע בן לוי', 'רבי תנחום בר חנילאי', 1) && !!fE('רש"י', 'רבי שמעון (בעל ספר הלקט, תלמיד רש"י)', 1), 'תלמידים');
  }
  // 1.4.98: דודים, חתנים, ערכי אמוראים, האב הנכון בשמות של שלושה דורות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רב נחמן בריה דרב יוסף', 'רב דימי בריה דרב נחמן בריה דרב יוסף', 0) && !fE('רב יוסף', 'רב דימי בריה דרב נחמן בריה דרב יוסף', 0), 'שם בשלושה דורות: האב ולא הסב');
    check(!!fE('רבי קלונימוס ברבי יהודה', 'רש"י', 5) && !!fE('רבי חנינא בן גמליאל', 'רבי יהודה הנשיא', 5), 'דודים: רש"י ורבי');
    check(!!fE('רש"י', 'רבי אפרים (חתן רש"י)', 4) && !!fE('רבי ינאי', 'רבי אמי', 4), 'חתנים: רבי אפרים חתן רש"י, רבי אמי חתן רבי ינאי');
    check(!!fE('רב', 'רבי אלעזר בן פדת', 1) && !!fE('שמואל', 'רבי אלעזר בן פדת', 1) && !!fE('רבי יהודה הנשיא', 'לוי (האמורא)', 1), 'ערכי אמוראים');
  }
  // 1.4.97: רב חייא בר אבין, בני חנילאי, איחוד כפילויות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const has = n => G.P.some(p => p.name === n);
    check(!!fE('שמואל', 'רב חייא בר אבין (נגרא)', 1) && !!fE('רב חייא בר אבין (נגרא)', 'רב אידי בר אבין', 3), 'רב חייא בר אבין תלמיד שמואל ואחי רב אידי');
    check(!!fE('חנילאי (אבי רבי תנחום בר חנילאי)', 'רבי תנחום בר חנילאי', 0) && !!fE('רבי יוחנן', 'רבי יעקב בר אידי', 1), 'בני חנילאי ורבי יעקב בר אידי');
    check(!!fE('רבנו אלחנן (בן ר"י הזקן)', 'רבינו שמואל בר אלחנן', 0) && !G.P.some(p => p.name === 'רבי שמואל (בן רבנו אלחנן)'), 'בנו של רבנו אלחנן (אוחד עם רבינו שמואל בר אלחנן)');
    check(!has("רבי אברהם ן' יעיש") && !has('רבי יעקב בי רב') && !has('רבי יוחאי ברבי יאשיהו') && !has('רבינו יצחק הלוי'), 'כפילויות אוחדו');
  }
  // 1.4.96: אבות ובנים מערכי סדר תנאים ואמוראים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const has = n => G.P.some(p => p.name === n);
    check(!!fE('רב משרשיא', 'רב סמא בריה דרב משרשיא', 0) && !has('רב משרשיא (אביו של רב סמא בריה דרב משרשיא)'), 'אביו של רב סמא הוא רב משרשיא');
    check(!!fE('רבי חלבו', 'רבי ברכיה בן רבי חלבו', 0) && !!fE('רבי סימאי', 'רבי מנחם ברבי סימאי', 0), 'רבי חלבו ורבי סימאי ובניהם');
    check(!!fE('רב שעורים', 'רב ספרא (בן רב שעורים)', 0) && !has('רב משרשיא בן רבא'), 'בנו של רב שעורים, ורב משרשיא בריה דרבא בלי כפילות');
    check(!!fE('רבי יוסף גאנסו', 'רבי שלמה אלגאזי', 1) && !G.P.some(p => p.name === 'רבי יוסף נאנסו') && !!fE('רבי יעקב פולק', 'רבי שלום שכנא', 1) && !G.P.some(p => p.name === 'רבי יעקב פאלק (תלמיד רבי שלום שכנא)'), 'רבי יוסף נאנסו; רבי יעקב פולק רבו של רבי שכנא ולא להפך');
    check(!!fE('אגרא', 'רבי יהודה בן אגרא', 0) && has('רבי יוסף הדיין (בר יעקב בר סהל)'), 'אגרא ובניו; רבי יוסף הדיין מסומן');
  }
  // 1.4.95: אמוראים מסדר הדורות, רבי יוסף אלבו, איחוד כפילויות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const has = n => G.P.some(p => p.name === n);
    check(!!fE('רב', 'רב נחמן בר גוריא', 1) && !!fE('אביי', 'רב משרשיא בריה דרבא', 1) && !!fE('רבי חייא בר אבא', 'חלפתא קרויא', 1), 'תלמידים מסדר תנאים ואמוראים');
    check(!!fE('רב אידי בר אבין', 'רב שישא בריה דרב אידי', 0) && !!fE('רב אידי בר אבין', 'רבי יהושע בריה דרב אידי', 0) && !has('רב אידי (אביו של רב שישא בריה דרב אידי)'), 'בני רב אידי בר אבין');
    check(!!fE('רבי חסדאי קרישקש', 'רבי יוסף אלבו', 1) && !!fE('הרא"ש', 'רבי אליקום בן האשר"י', 0), 'רבי יוסף אלבו ורבי אליקום בן הרא"ש');
    check(!has('רבי שמואל הלוי (ד"א תש"פ)') && !has('רבי ישראל קוראל') && !has("רבי ישעיה הראשון ור' ישעיה אחרון"), 'כפילויות ושם שגוי תוקנו');
    check(G.E.some(e => e.t === 6 && G.P[e.a].name === 'בוסתנאי ראש הגולה'), 'בוסתנאי ראש הגולה ואשתו');
  }
  // 1.4.94: תלמידי מהרח"ש, רבי אברהם מוטאל, רבי שלמה הלוי ועוד (קורא הדורות)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const H = 'רבי חיים שבתי (מהרח"ש)';
    check(!!fE(H, 'רבי יצחק בארקי', 1) && !!fE(H, 'רבי יעקב רוסו', 1) && !!fE('רבי יצחק בארקי', 'רבי יוסף קראסו', 1), 'תלמידי מהרח"ש ורבי יצחק בארקי');
    check(!!fE('רבי אברהם מוטאל', 'רבי בנימין מלמד', 1) && !!fE('רבי שלמה הלוי הבחור', 'רבי יהודה גיראסי', 1), 'תלמידי רבי אברהם מוטאל ורבי שלמה הלוי');
    check(!!fE('רבי אליהו גוארטיר', 'רבי ברכיה רוסו', 1) && !!fE('רבי יעקב הכהן (תלמיד רבי שבתי יונה)', 'רבי דוד יונה (בן רבי שבתי יונה)', 1), 'תלמידי רבי אליהו גוארטיר ורבי יעקב הכהן');
  }
  // 1.4.93: חכמי שאלוניקי מקורא הדורות, רב משרשיא
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const K = 'רבי מרדכי קלעי (רבו של בעל קורא הדורות)';
    check(!!fE(K, 'רבי יהודה עוזיאל', 1) && !!fE(K, 'רבי אברהם חנניא', 1) && !G.P.some(p => p.name === 'מהר"ם קלעי'), 'מהר"ם קלעי הוא רבי מרדכי קלעי, ותלמידיו אצלו');
    check(G.E.filter(e => e.t === 1 && G.P[e.a].name === 'רבי דניאל אשטרומסה').length >= 20, 'תלמידי רבי דניאל אשטרוסא');
    check(!!fE('רבי יוסף פירמון', 'מהרש"ך (רבי שלמה הכהן)', 1) && !!fE('מהרש"ך (רבי שלמה הכהן)', 'רבי אברהם הכהן (בן מהרש"ך)', 0), 'מהרש"ך, רבו ובנו');
    check(!!fE('רבא', 'רב משרשיא', 1), 'רב משרשיא תלמיד רבא');
    check(!G.P.some(p => p.name === 'רבי ישמעאל (רבו של רבי חייא בר נחמני)') && !!fE('רבי ישמעאל', 'רבי חייא בר נחמני', 1), 'רבו של רבי חייא בר נחמני הוא רבי ישמעאל');
  }
  // 1.4.92: קשרי רב ותלמיד מפורסמים שחסרו
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי עקיבא', 'רבי שמעון בן יוחאי', 1) && !!fE('רבי עקיבא', 'רבי יהודה ברבי אלעאי', 1), 'רבי עקיבא רבו של רשב"י ורבי יהודה');
    check(!!fE('רבי יוחנן', 'רבי זירא', 1) && !!fE('רבי יוחנן', 'רבי אבהו', 1) && !!fE('רבי יוחנן', 'עולא', 1), 'תלמידי רבי יוחנן');
    check(!!fE('רבי הושעיא', 'רבי יוחנן', 1) && !!fE('חזקיה בר רבי חיא', 'רבי יוחנן', 1), 'רבותיו של רבי יוחנן');
    check(!!fE('רבי ישמעאל', 'רבי יאשיה', 1) && G.P.find(p => p.name === 'רבי יאשיה').era === 2, 'רבי יאשיה תנא, תלמיד רבי ישמעאל');
    check(G.E.some(e => e.t === 6 && G.P[e.a].name === 'ריש לקיש' && G.P[e.b].name === 'אחות רבי יוחנן (אשת ריש לקיש)'), 'ריש לקיש ואשתו אחות רבי יוחנן');
  }
  // 1.4.91: אמוראים ותנאים שהיו בלי קשר, הגהות על שם הגדולים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי יוחנן', 'רבי אלעזר בן פדת', 1) && !!fE('רבי אלעזר בן פדת', 'רבי פדת', 0), 'רבי אלעזר בן פדת, רבו ובנו');
    check(!!fE('רבי שמעון בן יהוצדק', 'רבי יוחנן', 1) && !G.P.some(p => p.name === 'רבי שמעון בן יוצדק'), 'רבו של רבי יוחנן, בכתיב אחד');
    check(!!fE('רבי מאיר', 'סומכוס', 1), 'סומכוס תלמיד רבי מאיר');
    check(!!fE('רבי חמא', 'רבי חנינא בר חמא', 0), 'אביו של רבי חנינא בר חמא');
    check(!!fE('הראב"ד (רבי אברהם בן דוד, בעל ההשגות)', 'רבי משולם ברבי משה ברבי יהודה', 1), 'בעל ספר השלמה תלמיד הראב"ד');
    check(!G.P.some(p => p.name === 'רבי ניסן'), 'הר"ן מופיע פעם אחת');
  }
  // 1.4.90: רבותיהם של ראשונים ואחרונים מקורא הדורות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי חנוך בר משה', 'רב שמואל הנגיד', 1), 'רב שמואל הנגיד תלמיד רבי חנוך');
    check(!!fE('רבי משה בר יהודה (רבו של הראב"ד)', 'הראב"ד (רבי אברהם בן דוד, בעל ההשגות)', 1), 'רבו של הראב"ד');
    check(!!fE('רשד"ם (רבי שמואל דמדינה)', 'רבי יוסף אבן עזרא (בעל עצמות יוסף)', 1), 'בעל עצמות יוסף תלמיד מהרשד"ם');
    check(!!fE('רבי מרדכי מטאלון', 'רבי אהרן ששון (בעל תורת אמת)', 1), 'רבו של בעל תורת אמת');
    check(!!fE('רבי יעקב בירב', 'רבי אברהם שלום (חבר מהר"י קארו)', 1), 'רבי אברהם שלום תלמיד מהר"י בירב');
  }
  // 1.4.89: רבותיו ותלמידיו של האר"י, ורבו של הרמ"ע
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('הרדב"ז', 'האר"י', 1), 'האר"י תלמיד הרדב"ז');
    check(!!fE('האר"י', 'רבי יוסף טבול', 1) && !!fE('האר"י', 'רבי יהודה משען', 1), 'תלמידי האר"י');
    check(!!fE('רבי ישראל סרוק', 'הרמ"ע מפאנו (רבי מנחם עזריה)', 1), 'הרמ"ע קיבל מרבי ישראל סרוק');
  }
  // 1.4.88: תלמידי ר"י הזקן ותלמידי הבעל שם טוב
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('ר"י הזקן', 'ר"ש משאנץ', 1) && !!fE('ר"י הזקן', 'ריצב"א', 1), 'תלמידי ר"י הזקן');
    check(!!fE('רבנו תם', 'ר"ש משאנץ', 1), 'ר"ש משאנץ תלמיד רבנו תם');
    check(!!fE('הבעל שם טוב (רבי ישראל)', 'המגיד ממזריטש (רבי דוב בער)', 1), 'המגיד ממזריטש תלמיד הבעש"ט');
    check(!!fE('הבעל שם טוב (רבי ישראל)', 'בעל תולדות יעקב יוסף (רבי יעקב יוסף מפולנאה)', 1), 'בעל התולדות תלמיד הבעש"ט');
    check(!!fE('רבי ברוך בר שמואל ממגנצא', 'רבי שמואל בר ברוך ממגנצא', 0), 'רבינו ברוך ממגנצא ובנו');
    check(!!fE('רבי שמחה מאספירה', 'רבי שמואל מבונברק', 1) && !fE('רש"י', 'רבי שמואל מבונברק', 1), 'רבו של רבי שמואל מבונברק');
    check(!!fE('דון אברהם בנבנשת', 'רבי יוסף ברבי אברהם בנבנשת', 0), 'דון אברהם בנבנשת ובנו');
  }
  // 1.4.87: רבי יצחק הלבן, רב יוסף הנגיד, משפחת אבן תבון ורבנו יעבץ
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי יצחק הלבן', 'רבי יעקב ברבי יצחק הלבן', 0), 'רבי יצחק הלבן אבי רבי יעקב');
    check(!!fE('רבנו נסים גאון', 'רב יוסף הנגיד', 4), 'רבנו נסים חותן רב יוסף הנגיד');
    check(!!fE('רב יוסף הנגיד', 'רבי עזריה ברבי יוסף הנגיד', 0), 'רב יוסף הנגיד אבי רבי עזריה');
    check(!!fE('רבי יהודה בן שאול אבן תבון', 'רבי שמואל ברבי יהודה אבן תיבון', 0), 'רבי יהודה אבן תבון אבי רבי שמואל');
    check(!!fE('רבי שמואל ברבי יהודה אבן תיבון', 'רבי משה ברבי שמואל אבן תיבון', 0), 'רבי שמואל אבן תיבון אבי רבי משה');
    check(!G.P.some(p => p.name === 'רבי יעקב בר יצחק סגן הלוי'), 'רבנו יעבץ פעם אחת');
    check(!G.P.some(p => p.name === 'רבי יהודה ברבי שמואל אבן תבון'), 'רבי יהודה אבן תבון פעם אחת');
  }
  // 1.4.86: 53 אמוראים ותנאים בכתיב כפול אוחדו, ואבותיהם
  {
    check(!G.P.some(p => ['רבי שמואל בר נחמן', 'רב נחמן ברבי יצחק', 'רבי יוסי בן זימרא', 'רבי הלל בריה דשמואל בר נחמן'].includes(p.name)), 'כתיבים כפולים של אמוראים אוחדו');
    const kids = {}; G.E.filter(e => e.t === 0).forEach(e => { (kids[e.b] = kids[e.b] || []).push(e.a); });
    const dbl = Object.keys(kids).filter(c => kids[c].length > 1 && [2, 4].includes(G.P[c].era) && kids[c].every(f => /\(אביו של/.test(G.P[f].name)));
    check(dbl.length === 0, 'אין לתנא או לאמורא שני אבות בשם אחד');
    check(G.P.find(p => p.name === 'רבי יהודה ברבי אלעאי').era === 2, 'רבי יהודה ברבי אלעאי תנא');
  }
  // 1.4.85: כתיבים כפולים, רב סעדיה גאון
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!G.P.some(p => ['רבי יושוע בן לוי', 'רבי יניי', 'רבי בנימן בר יפת', 'רב דוראי גאון'].includes(p.name)), 'כתיבים כפולים אוחדו');
    check(!!fE('רב יוסף (אבי רב סעדיה גאון)', 'רבי סעדיה גאון ברב יוסף', 0), 'אביו של רב סעדיה גאון');
  }
  // 1.4.84: תלמידים מערכים קטנים, ואיחוד רבנים כפולים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי מאיר', 'רבי ידוע הבבלי', 1) && !!fE('רב אשי', 'רבי יוסי בר אבין', 1), 'תלמידים חדשים');
    check(!G.P.some(p => /^(רב יהודה \(רבו של רב חנא בר אדא\)|רב הונא \(רבו של רב חגא\)|רבי תחליפא \(חמיו של רבי אבהו\))$/.test(p.name)), 'רבנים כפולים אוחדו');
  }
  // 1.4.83: ערכי תנאים גדולים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבן גמליאל הזקן', 'רבי שמעון בן נתנאל', 4) && !!fE('רבן גמליאל דיבנה', 'רבי חנינא בן גמליאל', 0), 'משפחת רבן גמליאל');
    check(!!fE('בר קפרא', 'רבי יוחנן', 1) && !!fE('רבי אליעזר בן יעקב', 'רבי מאיר', 1), 'רבותיהם של רבי יוחנן ורבי מאיר');
  }
  // 1.4.82: רבי חייא דודו ורבו של רב, בני אחים ואחיות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי חייא', 'רב', 5) && !!fE('רבי חייא', 'רב', 1), 'רבי חייא דודו ורבו של רב');
    check(!!fE('רבי יהושע', 'חנניה בן אחי רבי יהושע', 5) && !!fE('בר קפרא', 'בר פדא', 5), 'בני אחים ואחיות');
    check(!!fE('רבי תחליפא', 'רבי אבהו', 4), 'רבי תחליפא חמיו של רבי אבהו');
  }
  // 1.4.81: בית הורדוס, רבי יהושע בן קרחה
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('אנטיפטר (אבי הורדוס)', 'הורדוס (הורדוס הראשון)', 0) && !!fE('הורדוס (הורדוס הראשון)', 'ארקילוס בן הורדוס', 0), 'הורדוס, אביו ובנו');
    check(!!fE('רבי יהושע בן קרחה', 'רבי יהודה הנשיא', 1), 'רבי יהושע בן קרחה רבו של רבי');
  }
  // 1.4.80: בני רבי יוסי הגלילי, אב אחד לרבי ישמעאל בר רבי יוסי
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!G.P.some(p => p.name === 'רבי אלעזר ברבי יוסי הגלילי') && !!fE('רבי יוסי הגלילי', 'רבי אליעזר בן רבי יוסי הגלילי', 0), 'בן רבי יוסי הגלילי מופיע פעם אחת');
    const ish = G.P.findIndex(p => p.name === 'רבי ישמעאל בן רבי יוסי');
    check(G.E.filter(e => e.t === 0 && e.b === ish).length === 1, 'לרבי ישמעאל בר רבי יוסי אב אחד');
    check(!!fE('רב הונא', 'רב חגא', 1) || G.E.some(e => e.t === 1 && G.P[e.b].name === 'רב חגא'), 'רב חגא ורבו');
  }
  // 1.4.79: רבי יוסי בן חלפתא, תלמידי רבי אליעזר ועוד
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי עקיבא', 'רבי יוסי בן רבי חלפתא', 1) && !!fE('רבי יוסי בן רבי חלפתא', 'רבי ישמעאל בן רבי יוסי', 0), 'רבי יוסי בן חלפתא, רבו ובנו');
    check(!!fE('רבי אליעזר', 'רבי יהודה בן גוריא', 1) && !!fE('רבן יוחנן בן זכאי', 'רבי ישמעאל בן חנניה', 1), 'תלמידי רבי אליעזר ורבן יוחנן בן זכאי');
    check(!G.P.some(p => p.name === 'רבי יוחנן בן ברוקה'), 'רבי יוחנן בן ברוקא מופיע פעם אחת');
  }
  // 1.4.78: תנאים, ותיקון "רבי" שהופיע כראשון
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('נחום איש גם זו', 'רבי עקיבא', 1) && !!fE('רבי יהושע', 'רבי עקיבא', 1), 'רבותיו של רבי עקיבא');
    check(!!fE('רבי נתן הבבלי', 'רבי יהודה הנשיא', 1) && !!fE('רבי מאיר', 'רבי יהודה הנשיא', 1), 'רבותיו של רבי יהודה הנשיא');
    check(!G.P.some(p => p.name === 'רבי'), 'אין דמות בשם "רבי" לבד');
  }
  // 1.4.77: רב נחמן בר יצחק, רב ספרא, אמימר, בני רבי שמואל בר נחמני, כפילויות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבא', 'רב נחמן בר יצחק', 1) && !!fE('מר ינוקא בר רב חסדא', 'אמימר', 0), 'רב נחמן בר יצחק ואמימר');
    check(!!fE('רבי חנינא בר חמא', 'שמואל סבא', 4) && !G.P.some(p => p.name === 'רבי חנינא (חמיו של שמואל סבא)'), 'חתני רבי חנינא בר חמא מחוברים אליו');
    check(!!fE('רבי שמואל בר נחמני', 'לוי בריה דרבי שמואל בר נחמני', 0) && !G.P.some(p => p.name === 'הלל בריה דרבי שמואל בר נחמני'), 'בני רבי שמואל בר נחמני');
    check(!G.P.some(p => p.name === 'רב ינאי' || p.name === 'רב אחא (בנו של רב איקא)'), 'אין כפילות באחי רבי חייא בר אבא ובבן רב איקא');
  }
  // 1.4.76: משפחת רב חסדא, רב פפא, ורבותיהם של אמוראים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רב חסדא', 'רמי בר חמא', 4) && !!fE('רב חסדא', 'רבא', 4) && !!fE('רמי בר חמא', 'מר עוקבא בר חמא', 3), 'חתני רב חסדא');
    check(!!fE('רב חסדא', 'מר קשישא בר רב חסדא', 0) && !!fE('רב חסדא', 'רב נחמן בר רב חסדא', 0), 'בני רב חסדא מחוברים לרב חסדא עצמו');
    check(!!fE('אביי', 'רב פפא', 1) && !!fE('רבא', 'רב פפא', 1), 'רב פפא ורבותיו');
    check(!!fE('רבי יוחנן', 'ריש לקיש', 1) && !!fE('רב הונא', 'רב חסדא', 1), 'רבותיהם של ריש לקיש ורב חסדא');
    check(!G.P.some(p => p.name === 'רב חסדא (רבו של רבי יצחק בר אמי)'), 'תלמידי רב חסדא מחוברים אליו');
  }
  // 1.4.75: בעל ספר האמונות, נטירא
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי שם טוב בן רבי יוסף שם טוב (בעל ספר האמונות)', 'רבי יוסף (בן בעל ספר האמונות)', 0), 'בעל ספר האמונות ובנו');
    check(!!fE('יוסף בן פנחס (מבני בבל בימי רב כהן צדק)', 'נטירא (חתן יוסף בן פנחס)', 4), 'נטירא חתן יוסף בן פנחס');
  }
  // 1.4.74: שמות בלי פענוח שאין לו מקור
  {
    check(['מהר"א נחום (רבו של רבי שלמה שלם)', 'מהר"א גירון (רבו של רבי שלמה שלם)', 'מהר"ש חסן (בעל חסן ישועות)', 'ר"י הגוזר (אבי רבי משה הדרשן)'].every(n => G.P.some(p => p.name === n)), 'ראשי תיבות נשארים כמו במקור');
    check(!G.P.some(p => p.name === 'רבי אברהם נחום' || p.name === 'רבי שמואל חסן' || p.name === 'רבי יצחק הגוזר'), 'אין שמות מפוענחים בלי מקור');
  }
  // 1.4.73: איחוד ריה"ל ואבי הרמ"ה
  {
    check(!G.P.some(p => p.name === 'רבי יהודה ברבי שמואל הספרדי' || p.name === 'רבי טודרוס'), 'כפילויות ריה"ל ורבי טודרוס אבי הרמ"ה אוחדו');
  }
  // 1.4.72: אבות לבעלי ספרים, ואיחוד בעל יסוד עולם
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי משה די וידש (אבי בעל ראשית חכמה)', 'רבי אליהו די וידש (בעל ראשית חכמה)', 0), 'אביו של בעל ראשית חכמה');
    check(!!fE('רבי משה ביגה (אבי בעל מלכי יהודה)', 'רבי יהודה ביגא (בעל מלכי יהודה)', 0), 'אביו של בעל מלכי יהודה');
    check(!G.P.some(p => p.name === 'רבי יצחק (בן יוסף) הישראלי') && !!fE('רבי יוסף (אבי בעל יסוד עולם)', 'רבי יצחק (בעל יסוד עולם)', 0), 'בעל יסוד עולם אוחד וקיבל אב');
    check(G.P.some(p => p.name === 'הר"ש פלורנטין האחרון (בן רבי דוד פלורנטין)'), 'הר"ש פלורנטין בלי פענוח שם שאין לו מקור');
  }
  // 1.4.71: עוד אבות ובנים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי ישראל (אבי בעל כנסת הגדולה)', 'רבי יהושע בנבנשתי (בעל שדה יהושע)', 0), 'בעל כנסת הגדולה ובעל שדה יהושע בני רבי ישראל');
    check(!!fE('רבי יהודה די בוטון (אבי בעל לחם משנה)', 'רבי אברהם די בוטון (בעל לחם משנה)', 0), 'אביו של בעל לחם משנה');
    check(!!fE('רבי אברהם מוטאל', 'רבי בנימין מוטאל (בעל תומת ישרים)', 0), 'רבי בנימין מוטאל בעל תומת ישרים');
  }
  // 1.4.70: אבות לגדולים מרשימת המחברים, ואיחוד כפילויות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי שמואל (אבי הב"ח)', 'הב"ח (רבי יואל סירקיש)', 0), 'אביו של הב"ח');
    check(!!fE('רבי יעקב (אבי הרי"ף)', 'הרי"ף', 0), 'אביו של הרי"ף');
    check(!!fE('רבי נפתלי טריווש', 'רבי אליעזר ברבי נפתלי טריווש (מביא לדפוס יסוד שירים)', 0), 'רבי נפתלי טריווש אבי רבי אליעזר (מביא לדפוס יסוד שירים)');
    check(!G.P.some(p => p.name === 'רבי יצחק ברפת' || p.name === 'רבי שמואל ולאנסי'), 'כפילויות הריב"ש ורבי שמואל ולנסי אוחדו');
  }
  // 1.4.69: אחי המהר"ל ודודם, דודו של הרמ"א
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי בצלאל (אבי המהר"ל)', 'רבי סיני בן בצלאל (אחי המהר"ל)', 0) && !!fE('רבי יעקב מווירמש', 'המהר"ל מפראג (רבי יהודה ליווא)', 5), 'רבי סיני אחי המהר"ל, ורבי יעקב מוורמייזא דודם');
    check(!!fE('רבי משה הייגרליך (רבו של הרמ"א)', 'הרמ"א', 5), 'רבי משה הייגרליך דודו של הרמ"א');
    check(!!fE('רבי נתן מהוראדנא', 'רבי יששכר (בן רבי נתן מהוראדנא, ר"י בפינצק)', 0), 'בני רבי נתן מהוראדנא');
  }
  // 1.4.68: דור רש"י והראב"ן
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי יצחק סגן לויה (רבו של רש"י)', 'רבנו יעקב בר יצחק סגן לויה (רבנו יעבץ)', 0) && !!fE('רבנו יעקב בר יצחק סגן לויה (רבנו יעבץ)', 'ראב"ן', 1), 'רבנו יעבץ, רבו של הראב"ן');
    check(!!fE('רבי אליקום הלוי', 'ריב"א הזקן (רבי יצחק בר אשר הלוי משפירא)', 4), 'ריב"א הזקן חתן רבי אליקום הלוי');
  }
  // 1.4.67: אבות לראשונים מקורא הדורות, ואיחוד כפילות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי אשר (אבי רבנו בחיי)', 'רבנו בחיי', 0) && !!fE('רבי יהודה הלוי (אבי רבי טודרוס, זקנו של הרמ"ה)', 'רבי טודרוס הלוי (אבי הרמ"ה)', 0), 'אביו של רבנו בחיי, סבו של הרמ"ה');
    check(!G.P.some(p => p.name === 'רבי שמשון שפירא'), 'רבי שמשון שפירא אוחד עם אבי רבי נתן מהוראדנא');
  }
  // 1.4.66: עוד דמויות שעמדו לבד, ואיחוד כפילויות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(['רבי יצחק קנפטון', 'רבי שמואל ציראלויו', 'רבי יצחק כ"ץ'].every(n => !G.P.some(p => p.name === n)), 'שלוש כפילויות אוחדו');
    check(fE('המהר"ל מפראג (רבי יהודה ליווא)', 'רבי יצחק בר שמשון הכהן (חתן מהר"ל)', 4).refs.length >= 3, 'חתן המהר"ל, משלושה מקורות');
    check(!!fE('רבי קלונימוס בר משה הזקן', 'רבי משולם הגדול', 0) && !!fE('מהר"ם מרוטנבורג', 'רבי מאיר הכהן (בעל הגהות מיימוניות)', 1), 'רבי משולם הגדול, בעל הגהות מיימוניות');
  }
  // 1.4.65: דמויות שלא היו להן קשרים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי יצחק קנפנטון', 'רבי יצחק די ליאון', 1) && !G.P.some(p => p.name === 'רבי יצחק דילאון'), 'רבי יצחק די ליאון תלמיד קנפנטון, בלי כפילות');
    check(!!fE('הרמב"ן', 'רבי יצחק דמן עכו', 1) && !!fE('רבי יוסף (אבי רבנו בחיי בעל חובת הלבבות)', 'רבי בחיי הזקן', 0), 'רבי יצחק דמן עכו, אביו של בעל חובת הלבבות');
  }
  // 1.4.64: שמו המלא של חמיו של בעל הלכה ברורה, אביו של בעל מטה יוסף
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const ys = fE('רבי יוסף שמואל מקראקא (אב"ד פרנקפורט, חמיו של רבי פנחס בר שמשון)', 'רבי פנחס בר שמשון (בעל הלכה ברורה)', 4);
    check(!!ys && ys.refs.length === 2, 'חמיו של בעל הלכה ברורה, משני מקורות');
    check(!!fE('רבי משה הלוי נזיר (אבי בעל מטה יוסף)', 'רבי יוסף הלוי (בעל מטה יוסף)', 0), 'אביו של בעל מטה יוסף');
  }
  // 1.4.63: הגהות על שם הגדולים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי חיים הענוך מזאלקווא (נכד הב"ח)', 'רבי יוסף בנימין זאב וואלף (בן בעל לוית חן)', 4), 'חמיו של רבי יוסף בנימין זאב');
    const lk = fE('רבי לוי כהן (חמיו של רבנו גרשון אבי הרלב"ג)', 'רבנו גרשון (חתן הרמב"ן)', 4);
    check(!!lk && lk.refs.some(r => /זיווג/.test(r[3] || '')), 'רבי לוי כהן חמיו של אבי הרלב"ג, עם הערה');
  }
  // 1.4.62: שם הגדולים, אחרונים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי אברהם רוזאניס (חמיו של בעל משנה למלך)', 'רבי יהודה רוזאניס (בעל משנה למלך)', 4), 'חמיו של בעל משנה למלך');
    check(!!fE("בת מהר\"ם ן' חביב (אם רבי יעקב כולי)", 'רבי יעקב כולי (בעל מעם לועז)', 0), 'בעל מעם לועז, בן בתו של מהר"ם ן\' חביב');
    check(!!fE('רבי אברהם ברודא', 'רבי נתנאל וייל (בעל קרבן נתנאל)', 1), 'בעל קרבן נתנאל תלמיד רבי אברהם ברודא');
  }
  // 1.4.61: קורא הדורות, חתנים ובני אחות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('מהריק"ש (רבי יעקב קשטרו)', 'רבי יצחק קשטרו (בן מהריק"ש)', 0) && !!fE('רבי יצחק קשטרו (בן מהריק"ש)', 'רבי משה סרגוסי', 5), 'משפחת קשטרו');
    check(!!fE('רבי יעקב בן עראמה', 'רבי אשר הכהן בן ארדוט', 5) && !!fE('רבי אברהם מוטאל', 'רבי משה ביתון', 4), 'בן אחות ורבי עראמה, חתן רבי אברהם מוטאל');
  }
  // 1.4.60: יעל אשת חבר הקיני
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('חבר הקיני', 'יעל', 6) && !fE('חבר', 'יעל', 6), 'יעל אשת חבר הקיני, ולא חבר בן בריעה');
  }
  // 1.4.59: מהתנ"ך: נשות רחבעם ובניו, יהושבעת, בת פרעה
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רחבעם', 'מעכה בת אבישלום', 6) && !!fE('רחבעם', 'מחלת בת ירימות', 6), 'שתי נשות רחבעם');
    check(['יעוש בן רחבעם', 'שמריה בן רחבעם', 'זהם בן רחבעם', 'עתי בן רחבעם', 'זיזא בן רחבעם', 'שלמית בן רחבעם'].every(n => !!fE('רחבעם', n, 0)), 'ששה בני רחבעם מדברי הימים');
    check(!!fE('יהוידע הכהן', 'יהושבע', 6) && !!fE('שלמה', 'בת פרעה (אשת שלמה)', 6), 'יהושבעת אשת יהוידע, בת פרעה אשת שלמה');
  }
  // 1.4.58: הגאונים לפי אגרת רב שרירא גאון
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('בת רב צמח גאון (אם רב חנניה גאון)', 'רב חנניה גאון (אביו של רב שרירא)', 0), 'רב צמח גאון אבי אמו של רב חנניה גאון');
    check(!!fE('רב אברהם גאון (אבי רב חנינאי ורב אבומאי)', 'רב אבומאי גאון', 0) && !!fE('רב אבומאי גאון', 'רב כהנא גאון (בר רב חנינאי גאון)', 5), 'רב אבומאי בן רב אברהם גאון ודודו של רב כהנא');
    check(G.P.some(p => p.name === 'רב מנשה (אבי רב עמרם, אחי אמו של רב שרירא)') && !G.P.some(p => p.name === 'רב מנשה (אבי זקנו של רב שרירא)'), 'תואר רב מנשה תוקן');
  }
  // 1.4.57: בעל עטרת צבי הוא חתן התוספות יום טוב
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('התוספות יום טוב (רבי יום טוב ליפמן הלר)', 'רבי צבי הכהן (בעל עטרת צבי)', 4) && !G.P.some(p => p.name === 'רבי צבי הירש בן שלום (חתן התוספות יום טוב)'), 'בעל עטרת צבי, חתן התוספות יום טוב, בלי כפילות');
  }
  // 1.4.56: בנים של גדולים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(['רבי אלעזר (בן הרא"ש)', 'רבי משה (בן הרא"ש)', 'רבי שלמה החסיד (בן הרא"ש)', 'רבי שמעון (בן הרא"ש)'].every(n => !!fE('הרא"ש', n, 0)), 'ארבעה בנים נוספים של הרא"ש');
    check(!!fE('הרשב"א', 'רבי יהודה (בן הרשב"א)', 0), 'רבי יהודה בנו של הרשב"א');
    check(!!fE('רבנו אברהם בן הרמב"ם', 'רבי עובדיה ברבי אברהם', 0) && !G.P.some(p => p.name === 'רבי אברהם (אביו של רבי עובדיה ברבי אברהם)'), 'רבי עובדיה נכד הרמב"ם, בלי כפילות של אביו');
  }
  // 1.4.55: עוד אבות חסרים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי יוסף ויטאל (סופר התפילין, אבי מהרח"ו)', 'רבי חיים ויטאל', 0), 'אביו של מהרח"ו');
    check(!!fE('רבי יעקב (אבי הרמ"ק)', 'רבי משה קורדובירו (הרמ"ק)', 0), 'אביו של הרמ"ק, מחתימתו');
    check(!!fE('רב בועז (אבי רב שר שלום גאון)', 'רב שר שלום גאון', 0), 'אביו של רב שר שלום גאון');
  }
  // 1.4.54: אבות של ראשונים ואחרונים מפורסמים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי אברהם בן אדרת (אבי הרשב"א)', 'הרשב"א', 0), 'אביו של הרשב"א');
    check(!!fE('רבי בצלאל (אבי המהר"ל)', 'המהר"ל מפראג (רבי יהודה ליווא)', 0) && !!fE('רבי בצלאל (אבי המהר"ל)', 'רבי חיים בן בצלאל (אחי המהר"ל)', 0), 'אביהם של המהר"ל ואחיו');
    check(!!fE('רבי אברהם (אבי ריצב"א ור"ש משאנץ)', 'ריצב"א', 0) && !!fE('רבי אברהם (אבי ריצב"א ור"ש משאנץ)', 'ר"ש משאנץ', 0), 'אביהם של ריצב"א ור"ש משאנץ');
  }
  // 1.4.53: משפחת מרן הבית יוסף ומשפחת בירב
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי אפרים קארו (אבי מרן הבית יוסף)', 'רבי יוסף קארו', 0), 'אביו של מרן הבית יוסף');
    check(!!fE('רבי יוסף קארו (זקנו של מרן)', 'רבי יצחק קארו', 0) && !!fE('רבי אפרים קארו (אבי מרן הבית יוסף)', 'רבי יצחק קארו', 3), 'רבי יצחק קארו דודו, אחי אביו');
    check(!!fE('רבי יצחק סבע (חמיו של מרן)', 'רבי יוסף קארו', 4), 'חמיו של מרן');
    check(!!fE('רבי אהרן בירב', 'רבי יעקב בירב (בן רבי אהרן בירב)', 0) && !!fE('רבי אברהם בירב', 'רבי יעקב בירב (בן רבי אברהם בירב)', 0), 'שלשלת משפחת בירב');
  }
  // 1.4.52: חכמי ארץ ישראל ומצרים (קורא הדורות)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE("רבי ישראל נג'ארה (בעל זמירות ישראל)", 'רבי משה נגארה (בן בעל זמירות ישראל)', 0), 'בנו של בעל זמירות ישראל');
    check(!!fE('רבי אברהם די בוטון (בעל לחם משנה)', 'רבי מאיר די בוטון', 0), 'רבי מאיר די בוטון בנו של בעל לחם משנה');
  }
  // 1.4.51: קורא הדורות, בנים ואחים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('המבי"ט (רבי משה מטראני)', 'רבי שלמה מטראני (בן המבי"ט)', 0), 'רבי שלמה בנו של המבי"ט');
    check(!!fE('בת רבי לוי קוזין (אם האחים פאשריאל)', 'רבי יוסף פאשריאל', 0) && !!fE('רבי אברהם פאשריאל', 'רבי לוי פאשריאל', 0), 'הורי האחים פאשריאל');
    check(!G.E.some(e => e.t === 6 && G.P[e.a].name === 'רבי אברהם פאשריאל'), 'לא נוסף קשר נישואין שאינו כתוב במקור');
  }
  // 1.4.50: חכמי שאלוניקי, קושטא, מצרים ובלגרד (קורא הדורות)
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי אהרן ששון (בעל תורת אמת)', 'רבי שבתי יונה (בעל שי למורא)', 1), 'רבי שבתי יונה תלמיד רבי אהרן ששון');
    check(!!fE('רבי שבתי יונה (בעל שי למורא)', 'רבי דוד יונה (בן רבי שבתי יונה)', 0), 'רבי דוד יונה בנו של רבי שבתי יונה');
    check(!!fE('רבי שאלתיאל חפץ', 'רבי דוד קונפורטי (זקנו של בעל קורא הדורות)', 5), 'רבי שאלתיאל חפץ אחי אמו של רבי דוד קונפורטי');
    check(!!fE('רבי אברהם מוטאל', 'רבי אהרן לפפא (בעל בני אהרן)', 1), 'רבי אהרן לפפא תלמיד רבי אברהם מוטאל');
    check(!!fE('רבי יוסף פיגון', 'רבי דוד פלורנטין', 4), 'רבי יוסף פיגון חמיו של רבי דוד פלורנטין');
  }
  // 1.4.49: תלמידי רש"י, הרשב"א והרא"ש; רבותיו ותלמידיו של מהרשד"ם
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רש"י', 'רבי נתן המכירי', 1) && !!fE('רש"י', 'רבנו שמשון (תלמיד רש"י)', 1), 'תלמידי רש"י');
    check(!!fE('מהר"י טיטאצק (רבי יוסף טיטאצק)', 'רשד"ם (רבי שמואל דמדינה)', 1) && !!fE('הרלב"ח (רבי לוי בן חביב)', 'רשד"ם (רבי שמואל דמדינה)', 1), 'רבותיו של מהרשד"ם');
    check(!!fE('רבי משה ברבי חיים אלשיך', 'רבי חיים ויטאל', 1), 'האלשיך רבו של מהרח"ו בתלמוד');
    const sh = fE('רשד"ם (רבי שמואל דמדינה)', 'רבי שמעיה די מדינה (בן המהרשד"ם)', 0);
    check(!!sh && sh.refs.some(r => /נכדו/.test(r[3] || '')), 'רבי שמעיה די מדינה: הערה על המקורות שחלוקים אם בנו או נכדו');
  }
  // 1.4.48: בית הרמ"ק, רבותיהם של חכמי שאלוניקי
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    const w = 'אשת הרמ"ק (אחות רבי שלמה אלקבץ)';
    check(!!fE('רבי משה קורדובירו (הרמ"ק)', w, 6) && !!fE(w, 'רבי גדליה קורדובירו (בן הרמ"ק)', 0), 'אשת הרמ"ק, אם רבי גדליה');
    check(G.E.some(e => e.t === 3 && [G.P[e.a].name, G.P[e.b].name].includes(w) && [G.P[e.a].name, G.P[e.b].name].includes('רבי שלמה אלקבץ')), 'אשת הרמ"ק אחות רבי שלמה אלקבץ');
    check(!!fE('רבי אהרן ששון (בעל תורת אמת)', 'רבי חיים שבתי (מהרח"ש)', 1), 'מהרח"ש תלמיד רבי אהרן ששון');
  }
  // 1.4.47: עוד רבותיהם
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('מהר"י טיטאצק (רבי יוסף טיטאצק)', 'רבי משה ברבי חיים אלשיך', 1), 'מהר"י טיטאצק רבו של האלשיך');
    check(!!fE('רבי משה (אב"ד סאכטשוב)', 'רבי מאיר אייזנשטט (בעל פנים מאירות)', 1), 'רבו של בעל פנים מאירות');
    const tz = fE('מהר"ם מרוטנבורג', 'רבי שמואל בר צדוק (בעל התשב"ץ)', 1);
    check(!!tz && tz.refs.length >= 2, 'בעל התשב"ץ: שני מקורות, ובהגהות שמו שמשון');
  }
  // 1.4.46: רבותיהם של מחברים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי שלמה אלגאזי', 'רבי חיים אלגאזי', 1) && !!fE('רבי אהרן לפפא (בעל בני אהרן)', 'רבי חיים אלגאזי', 1), 'רבותיו של רבי חיים אלגאזי');
    check(!!fE('הט"ז (רבי דוד הלוי)', 'רבי שמואל הלוי (בעל נחלת שבעה)', 1), 'בעל נחלת שבעה תלמיד הט"ז');
    check(!!fE('הרמ"ע מפאנו (רבי מנחם עזריה)', 'רבי חנניה מונסיליש', 1), 'רבי חנניה מונסיליש תלמיד הרמ"ע');
    check(!!fE('רבי בצלאל אשכנזי', 'רבי אברהם מונסון', 1), 'רבי אברהם מונסון תלמיד רבי בצלאל אשכנזי');
  }
  // 1.4.45: אב ובנו משם הגדולים, מערכת ספרים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('בעל מחנה אפרים (רבי אפרים נבון)', 'רבי יהודה נבון (בעל קרית מלך רב)', 0), 'רבי יהודה נבון בנו של בעל מחנה אפרים');
    check(!!fE('מהר"ש אבוהב (רבי שמואל אבוהב)', 'רבי יוסף אבוהב (בעל חידושי סופרים)', 0), 'רבי יוסף בנו של מהר"ש אבוהב');
  }
  // 1.4.44: נכדי החיד"א, שאול וואהל
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רבי ישעיה אזולאי (בן החיד"א)', 'רבי משה אזולאי (נכד החיד"א, בעל זכרון משה)', 0), 'רבי משה אזולאי בנו של רבי ישעיה בן החיד"א');
    check(!!fE('השר שאול וואהל', 'רבי מאיר וואהל (אב"ד בריסק)', 0), 'רבי מאיר וואהל בנו של שאול וואהל');
    check(!!fE('רבי חיים (אב"ד הילדסהיים)', 'רבי עוזר (בן רבי חיים אב"ד הילדסהיים)', 0), 'רבי עוזר בנו של רבי חיים אב"ד הילדסהיים');
  }
  // 1.4.43: אב ובנו משם הגדולים וההגהות
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('המגן אברהם (רבי אברהם אבלי גומבינר)', 'רבי חיים (בן המגן אברהם)', 0), 'רבי חיים בנו של המגן אברהם');
    check(!!fE('רבי מתתיה דלאקרוט (בעל צל העולם)', 'רבי אברהם משה דלאקרוט', 0), 'רבי אברהם משה דלאקרוט בנו של בעל צל העולם');
    check(!!fE('רבי ירמיה (אבי רבי יואב אב"ד מט"ד)', 'רבי יואב (אב"ד מט"ד)', 0), 'רבי יואב בנו של רבי ירמיה');
  }
  // 1.4.42: חוני המעגל, יקום איש צרורות, רב אחא בריה דרב איקא
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('בת חוני המעגל (אם חנן הנחבא)', 'חנן הנחבא', 0) && !!fE('חוני המעגל', 'בת חוני המעגל (אם חנן הנחבא)', 0), 'חנן הנחבא בן בתו של חוני המעגל');
    check(!!fE('יוסי בן יועזר', 'יקום איש צרורות', 5), 'יקום איש צרורות בן אחותו של יוסי בן יועזר');
    check(!!fE('רב אחא בר יעקב', 'רב אחא בריה דרב איקא', 5), 'רב אחא בריה דרב איקא בן אחותו של רב אחא בר יעקב');
  }
  // 1.4.41: שם הגדולים, מערכת ספרים
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('בעל שער אפרים', 'רבי ליב (בן בעל שער אפרים)', 0), 'רבי ליב בנו של בעל שער אפרים');
    check(!!fE('בעל פרי האדמה', 'רבי אברהם בן רבי שמואל (בעל שדה הארץ)', 3), 'בעל שדה הארץ אחיו של בעל פרי האדמה');
    check(!!fE('בת בעל פנים מאירות (אם רבי אלעזר בעל אור חדש)', 'רבי אלעזר (בעל אור חדש)', 0), 'בעל אור חדש בן בתו של בעל פנים מאירות');
    check(!!fE('בת מהר"ל רופא (אם רבי מנחם מענדל מקראטשין)', 'רבי מנחם מענדל מקראטשין (בעל עטרת זקנים)', 0), 'רבי מנחם מענדל מקראטשין בן בתו של מהר"ל רופא');
  }
  // 1.4.40: נכד מהרשד"ם, בני רבי יוסף פארדו, נכד מהר"י בירב
  {
    const fE = (a, b, t) => G.E.find(e => e.t === t && G.P[e.a].name === a && G.P[e.b].name === b);
    check(!!fE('רשד"ם (רבי שמואל דמדינה)', 'בת מהרשד"ם (אם רבי שמואל חייון)', 0) && !!fE('בת מהרשד"ם (אם רבי שמואל חייון)', 'רבי שמואל חייון (נכד מהרשד"ם)', 0), 'רבי שמואל חייון בן בתו של מהרשד"ם');
    check(!!fE('רבי יוסף פארדו', 'רבי דוד פארדו (בן רבי יוסף פארדו)', 0), 'רבי דוד פארדו בנו של רבי יוסף פארדו');
    check(!G.E.some(e => G.P[e.a].name === 'רבי יוסף פארדו' && G.P[e.b].name === 'רבי דוד פארדו'), 'בעל חסדי דוד אינו מחובר לרבי יוסף פארדו');
    check(!!fE('רבי יעקב אבואלעפיה', 'רבי חיים אבואלעפיה (בן רבי יעקב אבואלעפיה)', 0), 'רבי חיים אבואלעפיה הזקן בנו של רבי יעקב');
    check(!!fE('בת מהר"י בירב (אם רבי יעקב אבואלעפיה)', 'רבי יעקב אבואלעפיה', 0), 'רבי יעקב אבואלעפיה בן בתו של מהר"י בירב');
    check(!!fE('רבי חיים (אחי הרא"ש)', 'הרא"ש', 1), 'רבי חיים אחי הרא"ש היה רבו');
    check(!!fE('הטור (רבנו יעקב בן הרא"ש)', 'רבנו יהודה (בן הרא"ש)', 4), 'רבנו יהודה חתנו של הטור');
  }
  // 1.4.39: פילגש
  {
    const sp = (a, b) => G.E.find(e => e.t === KG.TYPE.SPOUSE && G.P[e.a].name === a && G.P[e.b].name === b);
    const hagar = sp('אברהם', 'הגר');
    check(!!hagar && /p/.test(hagar.f), 'הגר מסומנת פילגש של אברהם');
    check(!!hagar && hagar.refs.some(r => /רש"י על בראשית/.test(DATA.books[r[0]].n)), 'מקור הפילגש של הגר: רש"י');
    check(!!hagar && KG.kinWord(G, hagar, hagar.b) === 'פילגשו', 'הגר נקראת "פילגשו" אצל אברהם');
    check(!!hagar && KG.relationText(G, hagar) === 'הגר — פילגשו של אברהם', 'נוסח הקשר: פילגשו של אברהם');
    check(!!hagar && KG.flagNotes(hagar).some(n => /בלא כתבה/.test(n.text)), 'הסבר קצר מה היא פילגש');
    check(/p/.test((sp('אברהם', 'קטורה') || {}).f), 'קטורה פילגש אברהם');
    check(/p/.test((sp('שאול', 'רצפה') || {}).f), 'רצפה פילגש שאול');
    check(/p/.test((sp('מנשה', 'פילגשו הארמיה של מנשה') || {}).f), 'פילגשו הארמיה של מנשה');
    const lea = sp('יעקב', 'לאה');
    check(!!lea && !/p/.test(lea.f) && KG.kinWord(G, lea, lea.b) === 'אשתו', 'לאה נשארת "אשתו"');
    check(G.E.filter(e => /p/.test(e.f)).every(e => e.t === KG.TYPE.SPOUSE), 'סימון פילגש רק על קשר נישואין');
  }
  // 1.4.38: גלילה חלקה, ציור רק של מה שבמסך, וחלון הסבר על סימן השאלה
  {
    const d = w.document;
    d.querySelector('[data-mode=eras]').click();
    const tiles = d.querySelectorAll('#nodes > g.tile').length;
    check(tiles > 10, 'בכל הדורות הכרטיסים מחולקים לאריחים');
    const vy = w.__kd.state.view.y;
    d.getElementById('canvas').dispatchEvent(new w.WheelEvent('wheel', { deltaY: 30, bubbles: true, cancelable: true }));
    check(w.__kd.state.view.y === vy - 30, 'בכל הדורות הגלגלת גוללת');
    check(!!d.getElementById('zoomPct') && /%$/.test(d.getElementById('zoomPct').textContent), 'אחוז ההגדלה מוצג');
    const bd = d.querySelector('.badge');
    if (bd) { bd.dispatchEvent(new w.FocusEvent('focus')); check(!d.getElementById('tip').hidden && /למה יש ספק/.test(d.getElementById('tip').textContent), 'סימן השאלה מראה חלון הסבר'); bd.dispatchEvent(new w.FocusEvent('blur')); }
    else check(false, 'יש סימן שאלה בתצוגה');
    d.querySelector('[data-mode=person]').click();
  }
  // 1.4.37: רבנו פרץ בעל התוספות נפרד מרבנו פרץ הכהן, ואבי אמו של הסמ"ג
  check(!!famE('רבנו יחיאל מפריז', 'רבנו פרץ (הר"ף, בעל התוספות)', 1) && !famE('רבנו יחיאל מפריז', 'רבנו פרץ הכהן', 1), 'רבנו פרץ בעל התוספות אינו רבו של הריב"ש');
  check(!!famE('רבנו פרץ הכהן', 'ריב"ש', 1), 'רבנו פרץ הכהן רבו של הריב"ש');
  check(!!famE('בת רבי חיים כהן (אם הסמ"ג)', 'הסמ"ג (רבי משה מקוצי)', 0), 'הסמ"ג נכד רבי חיים כהן מצד אמו');
  check(!!famE('רבי יעקב טעמרלש', 'רבי מאיר אייזנשטט (בעל פנים מאירות)', 1), 'בעל פנים מאירות ורבו');
  // 1.4.36: רבי העשל, הנודע ביהודה, רבו של החתם סופר
  check(!!famE('רבי יעקב (אבי רבי העשל)', 'רבי העשל (אב"ד קראקא)', 0) && !!famE('רבי העשל (אב"ד קראקא)', 'רבי ישכר בעריש בהג"מ העשל', 0), 'רבי העשל, אביו ובנו');
  check(G.E.filter(e => e.t === 1 && G.P[e.a].name === 'רבי העשל (אב"ד קראקא)').length >= 5, 'תלמידי רבי העשל');
  check(!!famE('רבי נתן אדלר', 'החתם סופר (רבי משה סופר)', 1) && !!famE('הנודע ביהודה (רבי יחזקאל סג"ל לנדא)', 'רבי שמואל (בן הנודע ביהודה)', 0), 'רבו של החתם סופר, והנודע ביהודה ובנו');
  // 1.4.35: משפחת הבעש"ט, והפני יהושע
  check(!!famE('מוהר"א (אבי רבי גרשון מקיטוב)', 'אשת הבעל שם טוב (אחות רבי גרשון מקיטוב)', 0) && !!famE('מוהר"א (אבי רבי גרשון מקיטוב)', 'הבעל שם טוב (רבי ישראל)', 4), 'הבעש"ט חתנו של מוהר"א');
  check(!!famE('בת רבי יהושע מקראקא (אם הפני יהושע)', 'הפני יהושע (רבי יעקב יהושע פאלק)', 0), 'הפני יהושע נכד רבי יהושע מקראקא');
  check(DATA.persons.some(p => p[0] === 'אשת הבעל שם טוב (אחות רבי גרשון מקיטוב)' && p[2] === 1), 'אשת הבעש"ט מסומנת כאשה');
  // 1.4.34: אבי הרמ"א, משפחת רבי שלום שכנא, וקשר כפול בין אחים
  check(!!famE('רבי ישראל איסרלש (אבי הרמ"א)', 'הרמ"א', 0) && !!famE('רבי שלום שכנא', 'רבי שמואל בהג"מ שכנא', 0), 'אבי הרמ"א ובנו של רבי שלום שכנא');
  {
    const seen = new Set(); let dup = 0;
    DATA.edges.forEach(e => { if (e[0] !== 3) return; const k = Math.min(e[1], e[2]) + ',' + Math.max(e[1], e[2]); if (seen.has(k)) dup++; seen.add(k); });
    check(dup === 0, 'קשר בין אחים מופיע פעם אחת גם כשנמצא בשני מקורות');
  }
  // 1.4.33: קורא הדורות ושם הגדולים
  check(!!famE('רבנו חננאל', 'הרי"ף', 1) && !!famE('רבנו נסים גאון', 'הרי"ף', 1), 'רבותיו של הרי"ף');
  check(!!famE('רבי יוסף קארו', 'רבי משה ברבי חיים אלשיך', 1), 'האלשיך תלמיד הבית יוסף');
  check(!!famE('דון יהודה אברבנאל (אבי רבי יצחק אברבנאל)', 'רבי יצחק אברבנאל', 0) && !!famE('רבי יוסף אברבנאל (אבי רבי יהודה)', 'רבי יהודה בן יוסף אברבנאל', 0), 'ארבעה דורות מאבות האברבנאל');
  check(!!famE('בת הרלב"ג (אם הרשב"ץ)', 'רשב"ץ', 0), 'הרשב"ץ נכד הרלב"ג מצד אמו');
  // 1.4.32: תלמידי הרשב"א, המפתח לסדר הדורות, וכפילויות
  check(!!famE('הרשב"א', 'רבי חזקיה מווירצבורק', 1) && !!famE('הרמב"ן', 'רבנו יונה', 1), 'תלמידי הרשב"א, ורבנו יונה תלמיד הרמב"ן');
  check(!!famE('רבנו גרשום מאור הגולה', 'רבינו יהודה הגדול', 1) && !!famE('רבנו תם', 'רבי יוסף בכור שור', 1), 'תלמידי רבנו גרשום ורבנו תם');
  check(!G.P.some(p => ['רבי איסריל', 'ריא"ז (רבי יצחק)', 'רבי שמחה דוויטרא', 'רבי אליה הזקן', 'רבי אברהם שפירא', 'רבי מאיר ברבי שמואל מדומרג'].includes(p.name)), 'תרומת הדשן, האור זרוע, רבנו שמחה מויטרי ועוד מופיעים פעם אחת');
  // 1.4.31: רבותיו של הסמ"ג, ורבי יצחק קנפנטון בראשונים
  check(!famE('רש"י', 'רבי שמואל מבונברק', 1) && !!famE('רבי שמחה מאספירה', 'רבי שמואל מבונברק', 1), 'רבי שמואל מבונברק תלמיד רבי שמחה משפירא (המקורות חלוקים על רש"י)');
  check(G.P.some(p => p.name === 'רבי יצחק קנפנטון' && DATA.eras[p.era] === 'ראשונים'), 'רבי יצחק קנפנטון בתקופת הראשונים');
  // 1.4.30: כפילויות מהמפתח לסדר הדורות
  check(!G.P.some(p => ['רבי יצחק ערמאה', 'רבי יוסף טאיטייצק', 'רבי יעקב פאלק'].includes(p.name)), 'בעל העקידה, מהר"י טיטאצק ורבי יעקב פולק מופיעים פעם אחת');
  // 1.4.29: קורא הדורות
  check(!!famE('רבי יצחק קארו', 'רבי יוסף קארו', 5), 'רבי יצחק קארו דודו של הבית יוסף');
  check(!G.P.some(p => p.name === 'רבי שלמה ברבי שמעון בר צמח דוראן'), 'בן הרשב"ץ מופיע פעם אחת');
  check(!!famE('רבי שלמה (בן הרשב"ץ)', 'רבי צמח (בן רבי שלמה בן הרשב"ץ)', 0), 'רבי צמח בן רבי שלמה בן הרשב"ץ');
  // 1.4.28: אגרת רב שרירא
  check(!!famE('רב יהודה גאון (בר רב נחמן)', 'רב דודאי גאון (בר רב נחמן)', 3) || !!famE('רב דודאי גאון (בר רב נחמן)', 'רב יהודה גאון (בר רב נחמן)', 3), 'רב יהודאי גאון ואחיו רב דודאי');
  // 1.4.27: סדר עולם זוטא, ראשי הגולה
  check(!!famE('נתן דצוציתא (ריש גלותא)', 'רב הונא (ריש גלותא, בן נתן דצוציתא)', 0), 'נתן דצוציתא ובנו רב הונא');
  check(!!famE('רב נחמיה (בן רב מיגס)', 'רב אבדימי (בן רב נחמיה)', 0), 'שלשלת רב גוריא עד רב אבדימי');
  check(DATA.books.some(b => b.c === 'סדר עולם זוטא'), 'סדר עולם זוטא בין המקורות');
  // 1.4.25
  check(!!famE('רבנו יחיאל מפריז', 'המרדכי (רבי מרדכי בן הלל)', 4), 'המרדכי חתנו של רבנו יחיאל מפריז');
  check(!!famE('רבי ברוך בר יצחק (אלבלייה)', 'הראב"ד הראשון (רבי אברהם הלוי בן דוד, בעל ספר הקבלה)', 5), 'הראב"ד הראשון בן אחות רבי ברוך');
  // 1.4.24: ראשונים מסדר הדורות
  check(!!famE('רבי אברהם בר יצחק (אב"ד נרבונה, חותנו של הראב"ד)', 'הראב"ד (רבי אברהם בן דוד, בעל ההשגות)', 4), 'הראב"ד חתנו של הראב"ד מנרבונה');
  check(!!famE('רבי משה הדרשן', 'רבי זרחיה הלוי', 1), 'בעל המאור תלמיד רבי משה הדרשן');
  check(G.P.filter(p => /^רבי שלמה ממונפ/.test(p.name)).length === 1, 'רבי שלמה ממונפשליר פעם אחת');
  // 1.4.23: קורא הדורות, וכפילויות
  check(G.P.filter(p => /מיג(א)?ש/.test(p.name) && p.name.startsWith('רבי יוסף')).length === 1, 'הר"י מיגש מופיע פעם אחת');
  check(!!famE('רבי יהודה בר קלונימוס (אבי הרוקח)', 'הרוקח (רבי אלעזר מגרמייזא)', 0), 'אבי הרוקח');
  check(!!famE('הראב"ד (רבי אברהם בן דוד, בעל ההשגות)', 'רבי יצחק סגי נהור', 0), 'הראב"ד ובנו');
  check(!!famE('רבי עובדיה (אבי רבי שלמה)', 'רבי שלמה (אבי רבי עובדיה הדיין)', 0) && !!famE('רבי יוסף החכם הדיין (אבי רבי מיימון)', 'רבי מיימון (אבי הרמב"ם)', 0), 'שישה דורות מאבות הרמב"ם');
  // 1.4.22: ההגהות על שם הגדולים
  check(!!famE('רבי מאיר תאומים (מלבוב)', 'בעל פרי מגדים (רבי יוסף תאומים)', 0), 'בעל הפרי מגדים ואביו');
  check(!!famE('בעל העקידה (רבי יצחק עראמה)', 'מהר"ם עראמה (רבי מאיר עראמה)', 0), 'בעל העקידה ובנו');
  check(!!famE('רבי יצחק כ"ץ (אב"ד סטעפאן)', 'בעל סמיכת חכמים (מוהר"ן כ"ץ)', 0), 'בעל סמיכת חכמים ואביו');
  // 1.4.21: שבחי הבעש"ט ושם הגדולים
  check(!!famE('רבי שמעלקא (רב בניקלשבורג)', 'רבי פנחס (רב בפרנקפורט, אחי רבי שמעלקא)', 3) || !!famE('רבי פנחס (רב בפרנקפורט, אחי רבי שמעלקא)', 'רבי שמעלקא (רב בניקלשבורג)', 3), 'רבי שמעלקא ורבי פנחס אחים');
  check(!!famE('המגיד ממזריטש (רבי דוב בער)', 'רבי אברהם (בן המגיד ממזריטש)', 0), 'רבי אברהם בן המגיד');
  check(!!famE('בעל תולדות יעקב יוסף (רבי יעקב יוסף מפולנאה)', 'רבי שמשון (רב בראשקוב)', 0), 'בעל התולדות ובנו');
  check(G.P.some(p => p.name === 'רבי יהושע בנבנשתי (בעל שדה יהושע)'), 'בעל שדה יהושע אחי בעל כנסת הגדולה');
  // 1.4.20: אב שידוע רק מצורת השם אינו מחבר אחים מדומים
  {
    const sons = nm => G.E.filter(e => e.t === 0 && G.P[e.a].name === nm).map(e => G.P[e.b].name);
    check(sons('רבי חלפתא').length === 2 && sons('רבי חלפתא').includes('רבי יוסי בן רבי חלפתא'), 'לרבי חלפתא שני בנים לפי המקור');
    check(G.P.some(p => p.name.startsWith('רבי חלפתא (אביו של')), 'אב בשם בלבד נפרד לדמות משלו');
    check(sons('רב יצחק').length < 4, 'לרב יצחק אין עשרות בנים מדומים');
  }
  // 1.4.9: השם, ומתחתיו "נקרא גם:" ו"כינויים:"
  w.__kd.setFocus(find('הט"ז (רבי דוד הלוי)').i, true);
  const fa = d.getElementById('focusAka');
  check(d.getElementById('focusName').textContent === 'הט"ז', 'בכותרת: השם עצמו');
  check(/נקרא גם:.*רבי דוד הלוי/.test(fa.textContent) && /כינויים:.*בעל הט"ז/.test(fa.textContent), 'מתחת לשם: נקרא גם וכינויים');
  check(d.getElementById('focusName').nextElementSibling === fa, 'השמות הנוספים מיד מתחת לשם');
  const akc = [...fa.querySelectorAll('.aka-chip.has-src')].find(c => c.textContent === 'בעל הט"ז');
  akc.click();
  check(!fa.querySelector('.aka-srcs').hidden && /סדר הדורות/.test(fa.querySelector('.aka-srcs').textContent), 'לחיצה על כינוי מראה את המקור');
  w.__kd.setFocus(find('רב עינא (סבורא)').i, true);
  check(d.getElementById('focusName').textContent === 'רב עינא (סבורא)', 'תיאור בסוגריים נשאר חלק מהשם');
  w.__kd.setFocus(find('ברק').i, true);
  check(/נקרא גם:.*לפידות/.test(d.getElementById('focusAka').textContent), 'ברק נקרא גם לפידות');
  // 1.4.10: כל תקופה רחבה עד הדמות האחרונה שבה; אשת פלוני בלי מסגרת מקווקוות; הקו מהתקופה הקודמת לא עובר על הכותרת
  const LB = w.__kd.erasLayout();
  const bx = {}; LB.boxes.forEach(b => bx[b.band] = b);
  check(LB.nodes.every(n => !bx[n.band] || (n.x - n.w / 2 >= bx[n.band].x0 && n.x + n.w / 2 <= bx[n.band].x1)), 'כל הדמויות בתוך הרצועה של התקופה שלהן');
  check(LB.heads.every(h => { const b = bx[h.band.i]; return !b || Math.abs(h.x - (b.x1 - 28)) < 1; }), 'הכותרת בקצה הרצועה');
  check(DATA.bandHow[pid('פלילה (אשת תרח)')] === 0 && DATA.bandHow[pid('עידית (אשת לוט)')] === 0, 'אשת פלוני: התקופה של בעלה, בלי ספק');
  check(LB.treeLinks.filter(l => l.a.band !== l.b.band).every(l => { const b = bx[l.b.band]; return l.b.y - LB.NODE_H / 2 - 12 > b.top + 70; }), 'קו מהתקופה הקודמת עובר מתחת לכותרת');
  // ---------------- 1.5.0
  // כל הדורות: נבנה רק מה שבמסך, והשאר נבנה כשמגיעים אליו
  {
    const wl = await page({ lazy: true }), dl = wl.document;
    const tick = () => new Promise(r => setTimeout(r, 60));
    dl.querySelector('[data-mode=eras]').click();
    const L = wl.__kd.erasLayout();
    const n0 = dl.querySelectorAll('#nodes .era-card').length;
    check(n0 > 5 && n0 < L.nodes.length / 4, 'כל הדורות: בפתיחה נבנים רק הכרטיסים שבמסך: ' + n0 + ' מתוך ' + L.nodes.length);
    check(dl.querySelectorAll('#viewport *').length < 12000, 'כל הדורות: המסך קל (פחות מ-12 אלף רכיבים): ' + dl.querySelectorAll('#viewport *').length);
    check(dl.querySelectorAll('#links .band-box').length === 21 && dl.querySelectorAll('#links .spine-link').length === 82, 'רקע התקופות והשלשלת מצוירים תמיד');
    const pidL = n => wl.__kd.G.P.find(p => p.name === n).i;
    check(!!dl.querySelector('#nodes .era-card[data-p="' + pidL('אדם') + '"]') && !dl.querySelector('#nodes .era-card[data-p="' + pidL('רבי עקיבא') + '"]'), 'אדם מצויר בפתיחה, רבי עקיבא (רחוק למטה) עוד לא');
    // גלילה למטה: נבנים כרטיסים חדשים
    const seen = new Set([...dl.querySelectorAll('#nodes .era-card')].map(g => g.getAttribute('data-p')));
    for (let i = 0; i < 6; i++) { dl.getElementById('canvas').dispatchEvent(new wl.WheelEvent('wheel', { deltaY: 40, bubbles: true, cancelable: true })); wl.__kd.state.view.y -= 1500; }
    dl.getElementById('canvas').dispatchEvent(new wl.WheelEvent('wheel', { deltaY: 30, bubbles: true, cancelable: true }));
    await tick();
    const after = [...dl.querySelectorAll('#nodes .era-card')].map(g => g.getAttribute('data-p'));
    check(after.some(p => !seen.has(p)), 'כל הדורות: גלילה בונה את הכרטיסים שנכנסו למסך');
    check(dl.querySelectorAll('#nodes > g.tile').length > 3 && [...dl.querySelectorAll('#nodes > g.tile')].some(g => g.style.display === 'none'), 'אריח שיצא מהמסך מוסתר');
    // קפיצה אל דמות רחוקה (מהכרטיס שלה): האריח שלה נבנה והיא מסומנת
    wl.__kd.setFocus(pidL('רבי עקיבא'), false);
    dl.getElementById('focusEra').click();
    const ak = dl.querySelector('#nodes .era-card[data-p="' + pidL('רבי עקיבא') + '"]');
    check(dl.body.classList.contains('mode-eras') && !!ak && ak.classList.contains('is-flash'), 'קפיצה אל דמות רחוקה בונה את הכרטיס שלה ומסמנת אותו');
    // קווים שמופיעים רק כשעומדים על הכרטיס (אמו, רב נוסף, אמר בשם)
    const cardFor = l => dl.querySelector('#nodes .era-card[data-p="' + l.getAttribute('data-a') + '"]') || dl.querySelector('#nodes .era-card[data-p="' + l.getAttribute('data-b') + '"]');
    const hov = [...dl.querySelectorAll('#links .link.is-hover-only')].find(l => cardFor(l));
    check(!!hov, 'יש קווים שמופיעים רק במעבר עכבר');
    const cardA = cardFor(hov);
    check(!!cardA, 'הכרטיס של הקו נמצא במסך');
    cardA.dispatchEvent(new wl.MouseEvent('pointerenter'));
    check(hov.classList.contains('is-hot') && dl.querySelectorAll('#links .link.is-hot').length >= 1, 'מעבר עכבר על כרטיס מדליק את הקווים שלו (גם בתוך האריחים)');
    cardA.dispatchEvent(new wl.MouseEvent('pointerleave'));
    check(!dl.querySelector('#links .link.is-hot'), 'יציאה מהכרטיס מכבה את הקווים');
    // אריחים רחוקים מוסרים כשהצטברו הרבה, והמסך נשאר קל גם אחרי גלילה ארוכה
    for (let i = 0; i < 90; i++) { wl.__kd.state.view.y -= 1400; dl.getElementById('canvas').dispatchEvent(new wl.WheelEvent('wheel', { deltaY: 10, bubbles: true, cancelable: true })); if (i % 6 === 5) await tick(); }
    await tick();
    check(dl.querySelectorAll('#viewport g.tile').length <= 300 && dl.querySelectorAll('#viewport *').length < 30000, 'אחרי גלילה ארוכה: אריחים רחוקים הוסרו (' + dl.querySelectorAll('#viewport g.tile').length + ' אריחים, ' + dl.querySelectorAll('#viewport *').length + ' רכיבים)');
    // פתיחת ענף בונה את מה שנפתח מיד, בלי לחכות
    wl.__kd.state.view.y = 20; dl.getElementById('canvas').dispatchEvent(new wl.WheelEvent('wheel', { deltaY: 1, bubbles: true, cancelable: true })); await tick();
    const tg = dl.querySelector('#nodes .era-toggle:not(.is-open)');
    if (tg) {
      const tp = tg.getAttribute('data-toggle');
      const kidsBefore = dl.querySelectorAll('#links .tree-link[data-a="' + tp + '"]').length;
      tg.dispatchEvent(new wl.MouseEvent('click', { bubbles: true }));
      const kids = [...dl.querySelectorAll('#links .tree-link[data-a="' + tp + '"]')];
      check(kids.length > kidsBefore && kids.some(l => dl.querySelector('#nodes .era-card[data-p="' + l.getAttribute('data-b') + '"]')) &&
        !!dl.querySelector('#nodes .era-toggle.is-open[data-toggle="' + tp + '"]'), 'פתיחת ענף מציירת מיד את הכרטיסים שנוספו (' + kidsBefore + ' ← ' + kids.length + ')');
    }
    else check(false, 'יש ענף סגור במסך');
    // גודל שאפשר לקרוא בו, ו"התאמה למסך" מראה את כל הרוחב
    check(wl.__kd.state.view.k >= 0.75, 'כל הדורות נפתח בגודל שאפשר לקרוא בו: ' + wl.__kd.state.view.k);
    dl.getElementById('zoomFit').click(); await tick();
    check(wl.__kd.state.view.k <= 0.75, '"התאמה למסך" מראה את כל רוחב התקופה');
    check(!dl.getElementById('eraNow').hidden && dl.getElementById('eraNow').textContent.length > 2, 'שם התקופה שרואים מוצג מעל העץ');
  }
  // רשימת בחירה (במקום select), הצעות לשמות (במקום datalist), וחלונות אמיתיים
  {
    const wp = await page({}), dp = wp.document;
    const P = n => wp.__kd.G.P.find(p => p.name === n);
    wp.__kd.setFocus(P('דוד').i, true);
    check(!dp.querySelector('select') && !dp.querySelector('datalist'), 'אין select ואין datalist של הדפדפן');
    dp.getElementById('editPersonBtn').click();
    const dlg = dp.getElementById('editDlg');
    check(dlg.tagName === 'DIALOG' && dlg.open, 'חלון העריכה הוא dialog אמיתי');
    const pk = dp.getElementById('editRelType'), pb = pk.querySelector('.pick-btn'), pl = pk.querySelector('.pick-list');
    check(pk.classList.contains('pick') && pl.hidden && pb.getAttribute('aria-expanded') === 'false' && pl.getAttribute('role') === 'listbox', 'רשימת הבחירה סגורה בהתחלה');
    check(pk.value === 'childOf' || pk.value.length > 0, 'לרשימת הבחירה יש ערך התחלתי: ' + pk.value);
    const first = pk.value;
    pb.click();
    check(!pl.hidden && pb.getAttribute('aria-expanded') === 'true' && pl.children.length >= 5, 'לחיצה פותחת את הרשימה');
    let changed = 0; pk.addEventListener('change', () => changed++);
    pb.dispatchEvent(new wp.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    pb.dispatchEvent(new wp.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    check(pl.hidden && pk.value !== first && changed === 1 && pb.textContent.trim().length > 0, 'חץ למטה ו-Enter בוחרים את הפריט הבא ושולחים change');
    pb.dispatchEvent(new wp.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    pb.dispatchEvent(new wp.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    check(pl.hidden && dlg.open, 'Escape סוגר את הרשימה ולא את החלון');
    pk.value = 'teacher'; 
    check(pk.value === 'teacher' && /רבו/.test(pb.textContent) && pl.querySelector('[aria-selected="true"]').textContent === pb.textContent.trim(), 'קביעת ערך מעדכנת את הכפתור ואת הפריט המסומן');
    pk.value = 'אין ערך כזה';
    check(pk.value === 'teacher', 'ערך שאינו ברשימה לא מתקבל');
    // הצעות לשם
    const inp = dp.getElementById('editRelName'), sg = dp.getElementById('editRelSuggest');
    inp.value = 'רבי עקיב'; inp.dispatchEvent(new wp.Event('input', { bubbles: true }));
    check(!sg.hidden && [...sg.children].some(li => /רבי עקיבא/.test(li.textContent)) && inp.getAttribute('aria-expanded') === 'true', 'הקלדה מציעה שמות מהאילן');
    inp.dispatchEvent(new wp.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    inp.dispatchEvent(new wp.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    check(sg.hidden && wp.__kd.G.P.some(p => p.name === inp.value), 'חץ ו-Enter בוחרים שם מההצעות: ' + inp.value);
    check(dp.getElementById('editRelFem').parentNode.hidden, 'שם קיים: אין צורך לסמן "אישה"');
    inp.value = 'שם שלא קיים באילן בכלל'; inp.dispatchEvent(new wp.Event('input', { bubbles: true }));
    check(sg.hidden && !dp.getElementById('editRelFem').parentNode.hidden, 'שם חדש: אין הצעות, ואפשר לסמן "אישה"');
    // Escape סוגר את החלון, והמיקוד חוזר
    dlg.dispatchEvent(new wp.Event('cancel', { cancelable: true }));
    check(!dlg.open, 'Escape (cancel) סוגר את חלון העריכה');
    dp.getElementById('fixPersonBtn').click();
    const fd = dp.getElementById('fixDlg');
    check(fd.tagName === 'DIALOG' && fd.open, 'חלון הדיווח הוא dialog אמיתי');
    dp.getElementById('fixCancel').click();
    check(!fd.open, '"ביטול" סוגר את חלון הדיווח');
    // אילן של דמות נפתח בגודל שאפשר לקרוא בו
    wp.__kd.setFocus(P('רבי עקיבא').i, true);
    check(wp.__kd.state.view.k >= 0.75, 'אילן גדול נפתח בגודל קריא: ' + wp.__kd.state.view.k);
    dp.getElementById('zoomFit').click(); await new Promise(r => setTimeout(r, 400));
    check(wp.__kd.state.view.k < 0.75, '"התאמה למסך" מקטינה עד שכל האילן נכנס: ' + wp.__kd.state.view.k);
  }
  console.log((fails ? 'FAILED ' : 'OK ') + passes + ' בדיקות עברו, ' + fails + ' נכשלו');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
