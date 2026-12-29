# -*- coding: utf-8 -*-
"""בדיקת "קשרי דורות" בדפדפן אמיתי מול אוצריא מדומה (harness/mock-host.js).

הרצה:  python3 harness/run_ui_tests.py            (צריך Playwright ו-Chrome)
נגישות: AXE_PATH=<הנתיב ל-axe.min.js של axe-core> python3 harness/run_ui_tests.py
צילומי מסך נשמרים ב-harness/shots/.
"""
import json
import os
import pathlib
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
MOCK = (ROOT / "harness" / "mock-host.js").read_text(encoding="utf-8")
SHOTS = ROOT / "harness" / "shots"
SHOTS.mkdir(exist_ok=True)
AXE = os.environ.get("AXE_PATH", "")
CHROME = os.environ.get("CHROME_PATH", "/usr/bin/google-chrome")
failures = []


def check(cond, label):
    print(("PASS " if cond else "FAIL ") + label)
    if not cond:
        failures.append(label)


FRAMES = """
window.__frames = []; window.__long = [];
(function () { var last = performance.now(); function tick(t) { window.__frames.push(t - last); last = t; requestAnimationFrame(tick); } requestAnimationFrame(tick); })();
try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { window.__long.push(Math.round(e.duration)); }); }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
"""


def open_page(browser, config=None, width=1280, height=800, touch=False):
    ctx = browser.new_context(viewport={"width": width, "height": height}, has_touch=touch, is_mobile=False)
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("window.__mockConfig = " + json.dumps(config or {}, ensure_ascii=False) + ";")
    page.add_init_script(MOCK)
    page.add_init_script(FRAMES)
    page.goto((ROOT / "plugin" / "index.html").as_uri())
    page.wait_for_function("window.__kd && window.__kd.G && window.__kd.G.P.length > 100 && document.body.classList.contains('is-ready')")
    page.wait_for_timeout(300)
    return page, errors


def focus(page, name):
    page.evaluate("(n) => { var p = window.__kd.G.P.find(function (x) { return x.name === n; }); window.__kd.setFocus(p.i, true); }", name)
    page.wait_for_timeout(350)


def shot(page, name):
    page.screenshot(path=str(SHOTS / (name + ".png")))


def frames(page, action, settle=400):
    page.evaluate("window.__frames = []; window.__long = []")
    action()
    page.wait_for_timeout(settle)
    fr = sorted(page.evaluate("window.__frames")[1:])
    return {"n": len(fr), "p95": fr[int(len(fr) * 0.95) - 1] if fr else 0, "max": fr[-1] if fr else 0, "long": page.evaluate("window.__long")}


def drag(page):
    box = page.locator("#canvas").bounding_box()
    cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(cx, cy)
    page.mouse.down()
    for i in range(50):
        page.mouse.move(cx + (i % 30 - 15) * 10, cy - i * 7)
        page.wait_for_timeout(8)
    page.mouse.up()


def axe(page, label):
    if not AXE:
        return
    page.add_script_tag(path=AXE)
    res = page.evaluate("axe.run(document, { resultTypes: ['violations'] }).then(function (r) { return r.violations.map(function (v) { return v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 2).map(function (n) { return n.target.join(' '); }).join(' | '); }); })")
    check(not res, "נגישות, " + label + ": " + ("תקין" if not res else "; ".join(res)[:600]))


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--disable-background-networking", "--no-first-run", "--allow-file-access-from-files"])

    # ---- 1. פתיחה, חיפוש ואילן של דמות
    page, errors = open_page(browser, {"theme": "full"})
    check(page.locator("#empty").is_visible() and page.locator("#quick button").count() >= 10, "1 מסך הפתיחה עם שמות לבחירה")
    check(page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim()") == "#7c5635", "1 ערכת הנושא של אוצריא הוחלה")
    page.keyboard.press("/")
    check(page.evaluate("document.activeElement.id") == "q", '1 המקש "/" פותח את החיפוש')
    page.keyboard.type("עקיבא")
    page.wait_for_timeout(200)
    check(page.locator("#suggest li").count() >= 1 and "רבי עקיבא" in page.locator("#suggest li").first.inner_text(), "1 החיפוש מציע את רבי עקיבא ראשון")
    page.keyboard.press("Enter")
    page.wait_for_timeout(500)
    check(page.inner_text("#focusName") == "רבי עקיבא" and page.locator("#nodes .node").count() > 20, "1 Enter פותח את האילן של רבי עקיבא")
    k = page.evaluate("window.__kd.state.view.k")
    check(k >= 0.75, "1 האילן נפתח בגודל שאפשר לקרוא בו: %.2f" % k)
    fb = page.locator("#nodes .node.is-focus .node-box").bounding_box()
    cb = page.locator("#canvas").bounding_box()
    check(abs(fb["x"] + fb["width"] / 2 - (cb["x"] + cb["width"] / 2)) < 60, "1 הדמות שבמוקד באמצע המסך")
    shot(page, "01-person")
    # בועת המקורות
    page.locator("#nodes .node:not(.is-focus) .dots").first.click()
    page.wait_for_timeout(250)
    check(page.locator("#bubble").is_visible() and page.locator("#bubble .src").count() >= 1, "1 שלוש הנקודות פותחות את המקורות")
    bb = page.locator("#bubble").bounding_box()
    check(bb["x"] >= 0 and bb["y"] >= 0 and bb["x"] + bb["width"] <= 1280 and bb["y"] + bb["height"] <= 800, "1 בועת המקורות כולה בתוך המסך")
    shot(page, "02-bubble")
    page.locator("#bubble .src").first.click()
    page.wait_for_timeout(400)
    log = page.evaluate("window.__mockLog.map(function (c) { return c[0]; })")
    check(any(m.startswith("reader.") or m.startswith("library.") for m in log), "1 לחיצה על מקור פונה לאוצריא: " + ",".join(sorted(set(log)))[:120])
    page.keyboard.press("Escape")
    # מעבר לדמות אחרת בלחיצה, וחזרה
    page.evaluate("(function () { var n = document.querySelector('#nodes .node:not(.is-focus)'); n.dispatchEvent(new MouseEvent('click', { bubbles: true })); })()")
    page.wait_for_timeout(400)
    check(page.inner_text("#focusName") != "רבי עקיבא", "1 לחיצה על כרטיס מעבירה את האילן אליו")
    page.click("#backBtn")
    page.wait_for_timeout(400)
    check(page.inner_text("#focusName") == "רבי עקיבא", '1 "חזרה" מחזירה לדמות הקודמת')
    # גרירה חלקה
    f = frames(page, lambda: drag(page))
    check(f["max"] < 120 and not [x for x in f["long"] if x > 120], "1 גרירה באילן: בלי תקיעות (הארוכה ביותר %.0f, %s)" % (f["max"], f["long"]))
    axe(page, "אילן של דמות, בהיר")
    check(not errors, "1 בלי שגיאות בדף: " + "; ".join(errors)[:300])
    page.context.close()

    # ---- 2. כל הדורות: נפתח מהר, קל, חלק, והקווים של מעבר העכבר מופיעים
    page, errors = open_page(browser, {"theme": "full"})
    page.evaluate("window.__long = []")
    t0 = time.time()
    page.click('[data-mode="eras"]')
    page.wait_for_function("document.querySelectorAll('#nodes .era-card').length > 10")
    opened = time.time() - t0
    page.wait_for_timeout(500)
    n = page.evaluate("document.querySelectorAll('#viewport *').length")
    longs = page.evaluate("window.__long")
    check(opened < 1.5 and n < 12000, "2 כל הדורות נפתח מהר (%.2f שניות) ועם מעט רכיבים (%d)" % (opened, n))
    check(not [x for x in longs if x > 400], "2 בפתיחה אין תקיעה ארוכה: %s" % longs)
    k = page.evaluate("window.__kd.state.view.k")
    check(k >= 0.75, "2 כל הדורות נפתח בגודל קריא: %.2f" % k)
    check(page.locator("#eraNow").is_visible() and "מאדם" in page.inner_text("#eraNow"), "2 שם התקופה מוצג מעל העץ")
    a = page.locator("#eraNow").bounding_box()
    b = page.locator("#erasAllBtn").bounding_box()
    check(a["x"] + a["width"] <= b["x"] or b["x"] + b["width"] <= a["x"], '2 שם התקופה ו"הצג את כולם" לא עולים זה על זה')
    shot(page, "03-eras")
    f = frames(page, lambda: drag(page))
    check(f["max"] < 120 and not [x for x in f["long"] if x > 120], "2 גרירה בכל הדורות חלקה (הארוכה ביותר %.0f, %s)" % (f["max"], f["long"]))

    def wheel():
        box = page.locator("#canvas").bounding_box()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        for i in range(30):
            page.mouse.wheel(0, 300)
            page.wait_for_timeout(25)
    f = frames(page, wheel, 900)
    check(f["max"] < 150 and not [x for x in f["long"] if x > 150], "2 גלגלת בכל הדורות חלקה (הארוכה ביותר %.0f, %s)" % (f["max"], f["long"]))

    def pinch():
        box = page.locator("#canvas").bounding_box()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.keyboard.down("Control")
        for i in range(40):
            page.mouse.wheel(0, 8 if i < 20 else -8)
            page.wait_for_timeout(12)
        page.keyboard.up("Control")
    f = frames(page, pinch, 600)
    check(f["max"] < 200, "2 הגדלה והקטנה בכל הדורות חלקות (הארוכה ביותר %.0f, %s)" % (f["max"], f["long"]))
    n2 = page.evaluate("document.querySelectorAll('#viewport *').length")
    check(n2 < 30000, "2 אחרי גלילה והגדלה המסך עדיין קל: %d רכיבים" % n2)
    # קווים שמופיעים רק כשעומדים על הכרטיס
    page.evaluate("window.__kd.state.view.y = 20; window.__kd.state.view.k = 0.9; window.__kd.render(false)")
    page.wait_for_timeout(500)
    target = page.evaluate("""(() => {
      var hov = Array.prototype.slice.call(document.querySelectorAll('#links .is-hover-only'));
      for (var i = 0; i < hov.length; i++) {
        var card = document.querySelector('#nodes .era-card[data-p="' + hov[i].getAttribute('data-a') + '"]'); if (!card) continue;
        var r = card.querySelector('.node-box').getBoundingClientRect(), c = document.getElementById('canvas').getBoundingClientRect();
        if (r.top > c.top + 70 && r.bottom < c.bottom - 20 && r.left > c.left + 20 && r.right < c.right - 20) return { x: r.left + r.width - 12, y: r.top + r.height / 2, p: hov[i].getAttribute('data-a') };
      }
      return null; })()""")
    check(bool(target), "2 יש במסך כרטיס עם קו שמופיע רק במעבר עכבר")
    if target:
        page.mouse.move(target["x"], target["y"])
        page.wait_for_timeout(400)
        vis = page.evaluate("""(p) => { var n = 0; document.querySelectorAll('#links .is-hover-only[data-a="' + p + '"], #links .is-hover-only[data-b="' + p + '"]').forEach(function (l) { if (getComputedStyle(l).opacity === '1') n++; }); return n; }""", target["p"])
        check(vis >= 1, "2 מעבר עכבר על כרטיס מציג את הקווים הנוספים שלו: %d" % vis)
        shot(page, "04-eras-hover")
        page.mouse.move(5, 300)
    # פתיחת ענף, "הצג את כולם", תוכן התקופות
    page.click("#erasAllBtn")
    page.wait_for_timeout(700)
    check(page.get_attribute("#erasAllBtn", "aria-pressed") == "true" and page.evaluate("document.querySelectorAll('#viewport *').length") < 30000, '2 "הצג את כולם": כל הענפים פתוחים, והמסך נשאר קל')
    page.click("#erasAllBtn")
    page.wait_for_timeout(400)
    page.locator("#erasToc .toc-item").nth(11).click()
    page.wait_for_timeout(900)
    check("התנאים" in page.inner_text("#eraNow"), "2 לחיצה על תקופה בתוכן מביאה אליה: " + page.inner_text("#eraNow"))
    card = page.locator("#nodes .era-card").first
    check(card.count() == 1 or page.locator("#nodes .era-card").count() > 5, "2 בתקופה שהגענו אליה יש כרטיסים")
    axe(page, "כל הדורות, בהיר")
    check(not errors, "2 בלי שגיאות בדף: " + "; ".join(errors)[:300])
    page.context.close()

    # ---- 3. סדר הדורות: נפתח מהר, סינון, וקפיצה לתקופה שנוחתת במקום
    page, errors = open_page(browser, {"theme": "full"})
    page.evaluate("window.__long = []")
    page.click('[data-mode="list"]')
    page.wait_for_timeout(900)
    longs = page.evaluate("window.__long")
    rows = page.evaluate("document.querySelectorAll('#lvBody .lv-row').length")
    check(rows > 5000 and not [x for x in longs if x > 450], "3 סדר הדורות: %d שורות, בלי תקיעה ארוכה בפתיחה: %s" % (rows, longs))
    shot(page, "05-list")
    worst = 0
    for idx in (13, 18, 3, 20, 16, 12):
        band = page.evaluate("(i) => document.querySelectorAll('#erasToc .toc-item')[i].getAttribute('data-band')", idx)
        page.locator("#erasToc .toc-item").nth(idx).click()
        page.wait_for_timeout(1100)
        d = page.evaluate("""(band) => { var b = document.getElementById('lvBody'), s = b.querySelector('.lv-sec[data-band="' + band + '"]');
          var bottom = b.scrollTop + b.clientHeight >= b.scrollHeight - 2;
          return bottom ? 0 : Math.round(s.getBoundingClientRect().top - b.getBoundingClientRect().top); }""", band)
        worst = max(worst, abs(d))
    check(worst <= 4, "3 קפיצה לתקופה (קרובה או רחוקה) נוחתת בדיוק בראש התקופה: הסטייה הגדולה ביותר %d" % worst)
    page.locator("#erasToc .toc-item").nth(13).click()
    page.wait_for_timeout(1100)
    cur = page.evaluate("document.querySelector('#erasToc .toc-item.is-current').textContent")
    check("אמוראים" in cur, "3 התקופה מסומנת בתוכן: " + cur[:30])
    page.evaluate("window.__long = []")
    page.fill("#lvFilter", "רבי עקיבא")
    page.wait_for_timeout(500)
    vis = page.evaluate("Array.prototype.filter.call(document.querySelectorAll('#lvBody li'), function (li) { return !li.hidden && li.offsetParent; }).length")
    check(0 < vis < 30, "3 סינון לפי שם: %d שורות" % vis)
    page.fill("#lvFilter", "")
    page.wait_for_timeout(600)
    longs = page.evaluate("window.__long")
    check(not [x for x in longs if x > 300], "3 ניקוי הסינון בלי תקיעה: %s" % longs)
    page.locator("#lvBody .lv-row").first.click()
    page.wait_for_timeout(400)
    check(page.evaluate("document.body.className").find("mode-list") < 0 and page.inner_text("#focusName") == "אדם", "3 לחיצה על שורה פותחת את האילן של הדמות")
    check(not errors, "3 בלי שגיאות בדף: " + "; ".join(errors)[:300])
    page.context.close()

    # ---- 4. עריכה ודיווח: חלונות אמיתיים, רשימת בחירה והצעות לשמות
    page, errors = open_page(browser, {"theme": "full"})
    focus(page, "דוד")
    page.click("#editPersonBtn")
    page.wait_for_timeout(300)
    check(page.evaluate("document.getElementById('editDlg').open && document.getElementById('editDlg').matches(':modal')"), "4 חלון העריכה נפתח כחלון אמיתי (מה שמאחוריו לא לחיץ)")
    check(page.evaluate("document.activeElement.id") == "editName", "4 המיקוד עובר לשדה הראשון בחלון")
    page.click("#editRelType .pick-btn")
    page.wait_for_timeout(200)
    lb = page.locator("#editRelType .pick-list").bounding_box()
    check(lb and lb["y"] >= 0 and lb["y"] + lb["height"] <= 800 and lb["x"] >= 0 and lb["x"] + lb["width"] <= 1280, "4 רשימת הבחירה נפתחת כולה בתוך המסך")
    shot(page, "06-edit-pick")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("Enter")
    check(page.evaluate("document.getElementById('editRelType').value") == "parentOf" or page.evaluate("document.querySelector('#editRelType .pick-list').hidden"), "4 בחירה במקלדת סוגרת את הרשימה")
    check(page.evaluate("document.activeElement.classList.contains('pick-btn')"), "4 אחרי בחירה המיקוד חוזר לכפתור")
    page.fill("#editRelName", "רבי עקיב")
    page.wait_for_timeout(200)
    sb = page.locator("#editRelSuggest").bounding_box()
    check(sb and page.locator("#editRelSuggest li").count() >= 1 and sb["y"] + sb["height"] <= 800, "4 הצעות לשמות מופיעות מתחת לשדה, בתוך המסך")
    shot(page, "07-edit-names")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("Enter")
    check("עקיבא" in page.input_value("#editRelName") and page.evaluate("document.getElementById('editRelSuggest').hidden"), "4 בחירת שם מההצעות: " + page.input_value("#editRelName"))
    # גלילה ברשימת הקשרים: רשימת בחירה בשורה לא נחתכת
    last = page.locator("#editRels .pick-btn").last
    last.scroll_into_view_if_needed()
    last.click()
    page.wait_for_timeout(200)
    lb = page.evaluate("""(() => { var l = Array.prototype.filter.call(document.querySelectorAll('#editRels .pick-list'), function (x) { return !x.hidden; })[0]; if (!l) return null; var r = l.getBoundingClientRect();
      var top = document.elementFromPoint(r.left + r.width / 2, r.top + 12); return { y: r.top, b: r.bottom, onTop: !!top && l.contains(top) }; })()""")
    check(lb and lb["onTop"] and lb["y"] >= 0 and lb["b"] <= 800, "4 רשימת בחירה בתוך רשימה נגללת מוצגת מעל הכול ולא נחתכת: %s" % lb)
    page.keyboard.press("Escape")
    check(page.evaluate("document.getElementById('editDlg').open"), "4 Escape סוגר רק את הרשימה")
    page.keyboard.press("Escape")
    page.wait_for_timeout(200)
    check(not page.evaluate("document.getElementById('editDlg').open") and page.evaluate("document.activeElement.id") == "editPersonBtn", "4 Escape סוגר את החלון, והמיקוד חוזר לכפתור שפתח אותו")
    page.click("#fixPersonBtn")
    page.wait_for_timeout(200)
    check(page.evaluate("document.getElementById('fixDlg').open") and page.evaluate("document.activeElement.id") == "fixText", "4 חלון הדיווח נפתח, והמיקוד בשדה הטקסט")
    axe(page, "חלון דיווח, בהיר")
    page.fill("#fixText", "בדיקה")
    page.click('#fixForm button[type="submit"]')
    page.wait_for_timeout(300)
    check(not page.evaluate("document.getElementById('fixDlg').open") and page.locator("#fixList .fix-item").count() == 1, "4 הדיווח נשמר ברשימה שבצד")
    check(not errors, "4 בלי שגיאות בדף: " + "; ".join(errors)[:300])
    page.context.close()

    # ---- 5. ערכות נושא: כהה, החלפה בזמן ריצה, אוצריא ישנה, וחזרה ללשונית
    page, errors = open_page(browser, {"theme": "darkfull"})
    focus(page, "רבי עקיבא")
    check(page.evaluate("document.documentElement.getAttribute('data-theme-mode')") == "dark" and page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(29, 27, 32)", "5 ערכה כהה הוחלה")
    shot(page, "08-dark-person")
    axe(page, "אילן של דמות, כהה")
    page.click('[data-mode="eras"]')
    page.wait_for_timeout(700)
    shot(page, "09-dark-eras")
    axe(page, "כל הדורות, כהה")
    page.click('[data-mode="list"]')
    page.wait_for_timeout(900)
    shot(page, "10-dark-list")
    axe(page, "סדר הדורות, כהה")
    page.evaluate("window.__mockTheme('full')")
    page.wait_for_timeout(200)
    check(page.evaluate("document.documentElement.getAttribute('data-theme-mode')") == "light" and page.evaluate("getComputedStyle(document.querySelector('.topbar')).height") == "44px", "5 החלפת ערכה חלה מיד, כולל צפיפות (פס עליון 44)")
    axe(page, "סדר הדורות, בהיר")
    page.evaluate("window.__mockTheme('old')")
    page.wait_for_timeout(200)
    check(page.evaluate("getComputedStyle(document.querySelector('.topbar')).height") == "56px" and page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--radius').trim()") == "8px", "5 אוצריא ישנה (בלי משטחים וצפיפות): ערכי ברירת המחדל")
    page.evaluate("window.__mockSetTheme('dark'); window.Otzaria._emit('plugin.resumed', {})")
    page.wait_for_timeout(300)
    check(page.evaluate("document.documentElement.getAttribute('data-theme-mode')") == "dark", "5 חזרה ללשונית של התוסף מרעננת את ערכת הנושא")
    check(not errors, "5 בלי שגיאות בדף: " + "; ".join(errors)[:300])
    page.context.close()

    # ---- 6. חלונית צרה (420) ומגע
    page, errors = open_page(browser, {"theme": "full"}, width=420, height=760, touch=True)
    focus(page, "רבי עקיבא")
    over = page.evaluate("[document.documentElement.scrollWidth, document.body.scrollWidth, window.innerWidth]")
    check(over[0] <= 420 and over[1] <= 420, "6 חלונית צרה: שום דבר לא חורג לרוחב %s" % over)
    check(page.evaluate("getComputedStyle(document.querySelector('.topbar-sub')).display") == "none" and page.evaluate("getComputedStyle(document.getElementById('side')).position") == "absolute", "6 חלונית צרה: הלוח צף מעל האילן, והכותרת המשנית מוסתרת")
    shot(page, "11-narrow")
    page.click("#sideBtn")
    page.wait_for_timeout(250)
    check(not page.locator("#side").is_visible(), '6 הכפתור "לוח" מסתיר את הלוח')
    hs = page.evaluate("Array.prototype.map.call(document.querySelectorAll('.topbar-btn, .mode, .zoom .icon-btn'), function (b) { return Math.round(b.getBoundingClientRect().height); })")
    check(min(hs) >= 44, "6 מגע: כפתורים בגובה 44 לפחות %s" % hs)
    shot(page, "12-narrow-tree")
    page.click('[data-mode="list"]')
    page.wait_for_timeout(800)
    over = page.evaluate("[document.documentElement.scrollWidth, document.getElementById('lvBody').scrollWidth, document.getElementById('lvBody').clientWidth]")
    check(over[0] <= 420 and over[1] <= over[2] + 1, "6 חלונית צרה: גם סדר הדורות לא חורג לרוחב %s" % over)
    shot(page, "13-narrow-list")
    check(not errors, "6 בלי שגיאות בדף: " + "; ".join(errors)[:300])
    page.context.close()

    # ---- 7. מקלדת
    page, errors = open_page(browser, {"theme": "full"})
    focus(page, "הלל")
    page.locator("#canvas").focus()
    k0 = page.evaluate("window.__kd.state.view.k")
    page.keyboard.press("+")
    page.wait_for_timeout(400)
    check(page.evaluate("window.__kd.state.view.k") > k0, "7 המקש + מגדיל")
    page.keyboard.press("Tab")
    tag = page.evaluate("document.activeElement.getAttribute('class') || ''")
    check("node" in tag or "dots" in tag, "7 Tab מהעץ מגיע לכרטיס: " + tag)
    ring = page.evaluate("(() => { var b = document.activeElement.querySelector('.node-box'); return b ? getComputedStyle(b).strokeWidth : ''; })()")
    check(ring in ("2px", "2.5px", "2", "2.5"), "7 לכרטיס שבמיקוד יש מסגרת בולטת: " + ring)
    check(not errors, "7 בלי שגיאות בדף: " + "; ".join(errors)[:300])
    page.context.close()

    browser.close()

print("FAILURES: %d" % len(failures))
for f in failures:
    print("  - " + f)
sys.exit(1 if failures else 0)
