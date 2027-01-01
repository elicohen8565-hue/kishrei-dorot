import sys, os, json, re, collections, glob
sys.path.insert(0, os.path.dirname(__file__))
from curated import T as TAN, C as CHAIN, FAM
from women import W as WTAN, CW as WBAVLI, WOMEN
from sg_curated import R as SOUL, LATER_ERA
import sh as SH
RAW = json.load(open('work/extract_raw.json'))
SHR = json.load(open('work/sh_rel.json'))
SPEAK = collections.Counter(RAW['speak'])
CORP = RAW['corp']
TRACT = '''ברכות פאה דמאי כלאים שביעית תרומות מעשרות מעשר שני חלה ערלה ביכורים בכורים שבת עירובין פסחים שקלים יומא סוכה ביצה ראש השנה תענית מגילה מועד קטן חגיגה יבמות כתובות נדרים נזיר סוטה גיטין קידושין בבא קמא בבא מציעא בבא בתרא סנהדרין מכות שבועות עדיות עבודה זרה אבות הוריות זבחים מנחות חולין בכורות ערכין תמורה כריתות מעילה תמיד מדות מידות קנים כלים אהלות אוהלות נגעים פרה טהרות מקואות נדה מכשירין זבים טבול יום ידים עוקצין'''
TR = []
for w in re.findall(r'בבא \S+|ראש השנה|מעשר שני|מועד קטן|עבודה זרה|טבול יום|\S+', TRACT): TR.append(w)
TRI = {t:i for i,t in enumerate(TR)}
TANACH = 'בראשית שמות ויקרא במדבר דברים יהושע שופטים שמואל א שמואל ב מלכים א מלכים ב ישעיהו ירמיהו יחזקאל הושע יואל עמוס עובדיה יונה מיכה נחום חבקוק צפניה חגי זכריה מלאכי תהילים משלי איוב שיר השירים רות איכה קהלת אסתר דניאל עזרא נחמיה דברי הימים א דברי הימים ב'
TNI = {}
for i,w in enumerate(re.findall(r'שמואל [אב]|מלכים [אב]|דברי הימים [אב]|שיר השירים|\S+', TANACH)): TNI[w]=i
CORDER = {'תנ"ך':1,'משנה':2,'תוספתא':3,'מדרש':3.5,'זוהר':3.7,'ירושלמי':4,'בבלי':5,'ראשונים':5.5,'רמב"ם':6,'שער הגלגולים':7,'סדר הדורות':8}
HEB = {c:i for i,c in enumerate('אבגדהוזחטיכלמנסעפצקרשת')}
GV = dict(zip('אבגדהוזחטיכלמנסעפצקרשת',[1,2,3,4,5,6,7,8,9,10,20,30,40,50,60,70,80,90,100,200,300,400]))
def gnum(s): return sum(GV.get(c,0) for c in s)
def tract_of(book):
    b = re.sub(r'^(תלמוד ירושלמי|משנה|תוספתא) ', '', book).strip()
    return TRI.get(b, 99), b
# ---------- books table ----------
BOOKS = {}; BOOKL = []
def book_id(corpus, name, query):
    k = (corpus, name)
    if k not in BOOKS:
        BOOKS[k] = len(BOOKL); BOOKL.append({'c': corpus, 'n': name, 'q': query})
    return BOOKS[k]
def ref_entry(co, refstr, o):
    """returns (sortkey, bookid, display_ref, open_ref)"""
    book = o['book']
    if co == 'בבלי':
        ti, b = tract_of(book); q = b
        m = re.match(r'(\S+?)([.:])$', o['ref']); daf = gnum(m.group(1)) * 2 + (0 if m.group(2)=='.' else 1)
        key = (CORDER[co], ti, daf, 0); disp = o['ref']
    elif co in ('ירושלמי','משנה','תוספתא'):
        ti, b = tract_of(book)
        q = {'ירושלמי':'תלמוד ירושלמי ','משנה':'משנה ','תוספתא':'תוספתא '}[co] + b
        nums = [gnum(x) for x in re.findall(r'(?:פרק|הלכה|משנה) (\S+)', o['ref'])]
        key = (CORDER[co], ti, nums[0] if nums else 0, nums[1] if len(nums)>1 else 0)
        disp = re.sub(r'פרק (\S+) (?:הלכה|משנה) (\S+)', r'\1, \2', o['ref'])
    elif co in ('מדרש', 'זוהר'):
        b = q = book; ordn = o.get('ord', 0)
        base = 3.7 if co == 'זוהר' else (3.5 if ordn <= 7 else 4.5)
        nums = [gnum(x) if re.fullmatch(r'[א-ת"]+', x or '') and len(x) <= 4 else 0 for x in o.get('labels', [])] + [0, 0, 0]
        key = (base, ordn, nums[0], nums[1] * 1000 + nums[2]); disp = o['ref']
        bid = book_id(co, b, q)
        return (key, bid, disp, o['ref'])
    else:
        raise ValueError(co)
    bid = book_id(co, b, q)
    return (key, bid, disp, o['ref'])
# ---------- persons ----------
MERGE = {'רבי שמעון בן לקיש':'ריש לקיש','רבי עקיבא בן יוסף':'רבי עקיבא','רבי אליעזר בן הורקנוס':'רבי אליעזר','רבי אליעזר הגדול':'רבי אליעזר',
         'רבי יהושע בן חנניה':'רבי יהושע','רבי יהודה הנשיא':'רבי','רבינו הקדוש':'רבי','שמעון בן עזאי':'בן עזאי','שמעון בן זומא':'בן זומא',
         'יוסף בן יועזר':'יוסי בן יועזר','יוסף בן יוחנן':'יוסי בן יוחנן','ניתאי הארבלי':'נתאי הארבלי','רבי שמעון בן יוחי':'רבי שמעון בן יוחאי',
         'רבי שמעון בר יוחאי':'רבי שמעון בן יוחאי','אנטיגנוס':'אנטיגנוס איש סוכו','רבי חנינא בן חמא':'רבי חנינא בר חמא','רבי חנניה בן חמא':'רבי חנינא בר חמא',
         'רבה בר נחמני':'רבה','רב סעורם':'רב שעורים','רב ספרא בר סעודם':'רב שעורים', 'רבי חייא רובה':'רבי חייא רבה','רבי חייא רובא':'רבי חייא רבה',
         'רבי יוסה הגלילי':'רבי יוסי הגלילי','רבי אלעזר בר אבונא':'רבי אלעזר בר אבינא','רבי אלעזר בר אבונה':'רבי אלעזר בר אבינא',
         'רבי אליעזר בר אבינא':'רבי אלעזר בר אבינא','רבי אלעזר ברבי אבינה':'רבי אלעזר בר אבינא','רבי פנחס':'רבי פינחס'}
DISPLAY = {'C:לוי':'לוי (האמורא)','C:רבי':'רבי יהודה הנשיא','C:רב':'רב','T:זבלון':'זבולון','T:עבד':'עובד','C:רבה':'רבה'}
def canon(n):
    n = re.sub('[\u200b-\u200f\u2060\ufeff]', '', n)
    n = re.sub(r'\s+', ' ', n).strip()
    return MERGE.get(n, n)
P = {}   # id -> dict
def person(ns, name, era=None):
    name = canon(name) if ns=='C' else name
    pid = ns + ':' + name
    if pid not in P:
        P[pid] = {'id': pid, 'n': DISPLAY.get(pid, name), 'era': era, 'als': set()}
    if era and not P[pid]['era']: P[pid]['era'] = era
    return pid
# patronymic title-variant merge: "שמואל בר רב יצחק" / "רב שמואל בר רב יצחק" / "רבי שמואל בר רב יצחק"
def has_patr(n): return bool(re.search(r' (בר|בן|ברבי|בריה) ', ' '+n+' '))
variants = collections.defaultdict(list)
for n,c in SPEAK.items():
    if has_patr(n):
        core = re.sub(r'^(רבי|רב) ', '', n)
        variants[core].append((c, n))
for core, L in variants.items():
    L.sort(reverse=True); best = L[0][1]
    for c, n in L[1:]:
        if n != best and canon(n) == n: MERGE[n] = best
# ---------- edges ----------
E = {}
def edge(t, a, b, flag, refs, sh_note=None):
    if a == b: return
    k = (t, a, b)
    e = E.setdefault(k, {'t': t, 'a': a, 'b': b, 'f': set(), 'r': {}, 'n': 0})
    e['f'].add(flag)
    for r in refs:
        e['r'][(r[0], r[1], r[3])] = r
    e['n'] = len(e['r'])
COMMON = 25
def generic(n): return SPEAK.get(n, 0) >= COMMON and not has_patr(n)
ALLOW_KIN = {('רב שעורים','רבא'),('רב סעורם','רבא'),('רבי יונה','רבי מני'),('רב יחזקאל','רב יהודה'),('חזקיה','רבי חייא'),('אבימי בר נאזי','רבינא'),('רב יוסף בר חמא','רבא'),
             ('רבי יונה','רבי ישמעאל')}
ALLOW_KIN.discard(('רבי יונה','רבי ישמעאל'))
ROLE_A = {'father':'אביו של','brother':'אחיו של','fatherinlaw':'חמיו של','soninlaw':'חתנו של','nephew':'בן אחותו של','teacher':'רבו של'}
ROLE_B = {'father':'בנו של','brother':'אחיו של','fatherinlaw':'חתנו של','soninlaw':'חמיו של','nephew':'אחי אמו של','teacher':'תלמידו של'}
ALLOW_PAIRS = {('רב אשי','רב סמא בריה דרב אשי'),('רב הונא','רבה בר רב הונא'),('רב אשי','מר בר רב אשי'),('רב אשי','מר בריה דרב אשי'),('רבינא','מר בריה דרבינא'),
               ('רבי שמעון','רבי אלעזר ברבי שמעון'),('רבי יוסי','רבי ישמעאל ברבי יוסי'),('רבי יוסי','רבי אלעזר ברבי יוסי'),
               ('רבי יוסי','רבי מנחם ברבי יוסי'),('רבי יהודה','רבי יוסי ברבי יהודה'),('רבי חנינא','רבי חמא ברבי חנינא'),
               ('רבי צדוק','רבי אליעזר בן רבי צדוק'),('רבי צדוק','רבי אלעזר בן רבי צדוק'),('רבי חייא','חזקיה בר רבי חיא'),('רבי חייא','רבי יהודה בן רבי חייא'),
               # סדר הדורות, רב חסדא: "מר ינוקא ומר קשישא בניו ... רב נחמן בנו ... רב חנן בנו"
               ('רב חסדא','מר קשישא בר רב חסדא'),('רב חסדא','רב נחמן בר רב חסדא'),('רב חסדא','רב חנן בר רב חסדא'),
               # סדר הדורות, רבא: "רב יוסף בנו ... רב אחא בנו"; רב יהודה: "רב יצחק בנו"; רב חסדא: "ר' יצחק בר אמי תלמידו ... ר' יצחק בר שילא תלמידו"
               ('רבא','רב יוסף בריה דרבא'),('רבא','רב אחא בריה דרבא'),('רב יהודה','רב יצחק בריה דרב יהודה'),('רב חסדא','רבי יצחק בר אמי'),('רב חסדא','רבי יצחק בר שילא'),('רב חסדא','רבי תחליפא בר רב חסדא')}
def kin_nodes(kind, x, y):
    """x <kind-of> y ; generic names become their own described node, so two sages with one name never merge"""
    cx, cy = canon(x), canon(y)
    if (x, y) in ALLOW_KIN or (cx, cy) in ALLOW_KIN or (cx, cy) in ALLOW_PAIRS:
        return person('C', x), person('C', y)
    px = person('C', f'{cx} ({ROLE_A[kind]} {cy})') if generic(cx) else person('C', x)
    py = person('C', f'{cy} ({ROLE_B[kind]} {cx})') if generic(cy) else person('C', y)
    return px, py
REJECT_NAMES = re.compile(r'(^|\s)(בריה|ליה|לרב|לרבי|ריש)$')
def mkrefs(L, limit=10**9):
    out = []
    for x in L:
        co, refstr, o = x[0], x[1], x[2]
        out.append(ref_entry(co, refstr, o))
    return out
# 1. Talmud explicit kin
manual_reject = {('father','רב אבא','רב בריה'),('brother','רבי יוחנן','מר בריה דרבנא לרב'),('father','רב נתן','רב הונא'),('father','רב תחליפא','רב הונא'),
                 ('brother','רב זביד','רבי שמואל בר רב זביד')}
disputed_pairs = set()
NAMEFIX = {('רב יוסף', 'רב דימי בריה דרב נחמן בריה דרב יוסף'): 'רב נחמן בריה דרב יוסף',
           ('רבא', 'רב חביבא בריה דרב יוסף בריה דרבא'): 'רב יוסף בריה דרבא',
           ('רב פפי', 'מר זוטרא בריה דרב הונא בריה דרב פפי'): 'רב הונא בריה דרב פפי',
           ('רבי ירמיה בר אבא', 'רב מרי בריה דרב הונא בריה דרבי ירמיה בר אבא'): 'רב הונא בריה דרב ירמיה בר אבא',
           ('רבי סימון', 'רבי ברכיה ברבי יהודה ברבי סימון'): 'רבי יהודה בר סימון',
           ('רבי יוסי', 'רבי נחמיה בר מר עוקבן בריה דרבי יוסי'): 'מר עוקבן בריה דרבי יוסי'}
from names import father_of
SATB = {(a, b) for t, a, b, refs in RAW['edges'] if t == 'satbefore'}
for t, a, b, refs in RAW['edges']:
    if (t, a, b) in manual_reject or REJECT_NAMES.search(a) or REJECT_NAMES.search(b): continue
    # "יתיב קמיה" בשני הכיוונים (שמואל ומר עוקבא, מועד קטן טז:) אינו רב ותלמיד
    if t == 'satbefore' and (b, a) in SATB: continue
    # "אבוה דפלוני בר פלוני": האב הוא מי שבשם
    if t == 'father' and a.startswith('אבוה ד') and father_of(a[len('אבוה ד'):]):
        a = father_of(a[len('אבוה ד'):])
    disp = any(len(r) > 3 and r[3] for r in refs)
    R = mkrefs(refs)
    if t == 'father':
        if a.startswith('אבוה ד'):
            pa = person('C', a); pb = person('C', b)
        else:
            pa, pb = kin_nodes('father', a, b)
        edge('parent', pa, pb, 'x' if not disp else 'd', R)
    elif t in ('brother',):
        pa, pb = kin_nodes('brother', a, b); edge('sibling', pa, pb, 'x' if not disp else 'd', R)
    elif t == 'fatherinlaw':
        pa, pb = kin_nodes('fatherinlaw', a, b); edge('inlaw', pa, pb, 'x' if not disp else 'd', R)
    elif t == 'soninlaw':
        pb, pa = kin_nodes('soninlaw', a, b)  # a son-in-law of b  => b father-in-law of a
        edge('inlaw', pa, pb, 'x' if not disp else 'd', R)
    elif t == 'nephew':
        pb, pa = kin_nodes('nephew', a, b); edge('uncle', pa, pb, 'x' if not disp else 'd', R)
    elif t == 'student':     # a is student of b
        edge('teacher', person('C', b), person('C', a), 'x' if not disp else 'd', R)
    elif t == 'teacher':
        edge('teacher', person('C', a), person('C', b), 'x' if not disp else 'd', R)
    elif t == 'satbefore':   # a sat before b
        edge('teacher', person('C', b), person('C', a), 's' if not disp else 'd', R)
    elif t == 'nameparent':
        if SPEAK.get(a, 0) < 3: continue
        # שם בשלושה דורות ("פלוני בריה דרב פלוני בריה דרב פלוני"): האב הוא שני השמות האחרונים ולא הסב
        a = NAMEFIX.get((a, b), a)
        pa, pb = kin_nodes('father', a, b)
        edge('parent', pa, pb, 'n', R)
    elif t == 'quotes':      # a quotes b
        if len(refs) < 3: continue
        edge('quote', person('C', b), person('C', a), 'q', R)
# 2. Seder HaDorot
SHBOOK = book_id('סדר הדורות', 'סדר הדורות', 'סדר הדורות')
SH_CHAP = json.load(open('work/sh_otz_chap.json'))
def sh_open(e):
    c = SH_CHAP.get(re.sub(r'\s+', ' ', e).strip())
    return 'סדר תנאים ואמוראים' + (', ' + c if c else '')
SH_FIX = {('רבן גמליאל','רבי יהודה הנשיא'): ('רבן גמליאל ברבי','רבי')}
for x in SHR:
    e, o = x['entry'], x['other']
    if (e, o) in SH_FIX:
        e2, o2 = SH_FIX[(e, o)]
        ref = ((CORDER['סדר הדורות'], 0, x['idx'], 0), SHBOOK, 'ערך ' + e, sh_open(e))
        edge('parent', person('C', o2), person('C', e2), 'd' if x['doubt'] else 'h', [ref]); continue
    ref = ((CORDER['סדר הדורות'], 0, x['idx'], 0), SHBOOK, 'ערך ' + e, sh_open(e))
    flag = 'd' if x['doubt'] else 'h'
    k = x['kind']
    if k == 'teacher_of_entry':
        pa, pb = kin_nodes('teacher', o, e); edge('teacher', pa, pb, flag, [ref])
    elif k == 'entry_teacher_of':
        pa, pb = kin_nodes('teacher', e, o); edge('teacher', pa, pb, flag, [ref])
    elif k == 'parent_of_entry':
        pa, pb = kin_nodes('father', o, e); edge('parent', pa, pb, flag, [ref])
    elif k == 'entry_parent_of':
        pa, pb = kin_nodes('father', e, o); edge('parent', pa, pb, flag, [ref])
    elif k == 'sibling':
        pa, pb = kin_nodes('brother', e, o); edge('sibling', pa, pb, flag, [ref])
    elif k == 'entry_fil_of':
        pa, pb = kin_nodes('fatherinlaw', e, o); edge('inlaw', pa, pb, flag, [ref])
    elif k == 'uncle_of_entry':
        pa, pb = kin_nodes('nephew', e, o); edge('uncle', pb, pa, flag, [ref])
# 3. Tanach
TBOOK = {}
for t, a, b, bk, c, v, words in TAN:
    from corpus import gem
    bid = book_id('תנ"ך', bk, bk)
    ref = ((1, TNI.get(bk, 99), c, v), bid, f'{gem(c)}, {gem(v)}', f'{gem(c)}:{gem(v)}')
    edge(t, person('T', a, 'תנ"ך'), person('T', b, 'תנ"ך'), 'x', [ref])
# 4. chain (Rambam + Avot) and family from them
from corpus import gem
RB = book_id('רמב"ם', 'הקדמת הרמב"ם למשנה תורה', 'משנה תורה, מסירת תורה שבעל פה')
AV = book_id('משנה', 'אבות', 'משנה אבות')
PROPHETS = set('משה יהושע אלעזר בן אהרן פינחס עלי שמואל הנביא דוד אחיה השילוני אליהו אלישע יהוידע הכהן זכריה בן יהוידע הושע הנביא עמוס ישעיה מיכה יואל נחום הנביא חבקוק צפניה ירמיה ברוך בן נריה עזרא'.split('|')) 
PROPHETS = {'משה','יהושע','אלעזר בן אהרן','פינחס','עלי','שמואל הנביא','דוד','אחיה השילוני','אליהו','אלישע','יהוידע הכהן','זכריה בן יהוידע','הושע הנביא','עמוס','ישעיה','מיכה','יואל','נחום הנביא','חבקוק','צפניה','ירמיה','ברוך בן נריה','עזרא'}
ZUGOT = {'שמעון הצדיק','אנטיגנוס איש סוכו','יוסי בן יועזר','יוסי בן יוחנן','יהושע בן פרחיה','נתאי הארבלי','יהודה בן טבאי','שמעון בן שטח','שמעיה','אבטליון','הלל','שמאי'}
def chain_pid(n):
    if n in PROPHETS: return person('T', n, 'תנ"ך')
    return person('C', n, 'אנשי כנסת הגדולה והזוגות' if n in ZUGOT else None)
for t, a, b, kind, loc, words in CHAIN + FAM:
    if kind == 'rambam': ref = ((6, 0, loc, 0), RB, f'פסקה {gem(loc)}', '#' + str(loc + 1))
    else: ref = ((2, TRI['אבות'], loc[0], loc[1]), AV, f'{gem(loc[0])}, {gem(loc[1])}', f'פרק {gem(loc[0])} משנה {gem(loc[1])}')
    edge(t, chain_pid(a), chain_pid(b), 'x', [ref])
# 5. women in Tanach
for t, a, b, bk, c, v, words in WTAN:
    bid = book_id('תנ"ך', bk, bk)
    ref = ((1, TNI.get(bk, 99), c, v), bid, f'{gem(c)}, {gem(v)}', f'{gem(c)}:{gem(v)}')
    edge(t, person('T', a, 'תנ"ך'), person('T', b, 'תנ"ך'), 'x', [ref])
# 6. women in the Bavli
for t, a, b, tr, daf, words in WBAVLI:
    ref = ref_entry('בבלי', tr + ' ' + daf, {'book': tr, 'ref': daf})
    edge(t, person('C', a), person('C', b), 'x', [ref])
# 7. soul relations, Sha'ar HaGilgulim
SGB = book_id('שער הגלגולים', 'שער הגלגולים', 'שער הגלגולים')
SG_ERA = {}
for sub, a, b, h, p, words, dbt, note in SOUL:
    ref = ((CORDER['שער הגלגולים'], 0, h, p), SGB, f'הקדמה {gem(h)}, {gem(p)}', f'פרק {gem(h)}#{p}', note)
    pa = person(a[0], a[2:], LATER_ERA.get(a) or ('תנ"ך' if a[0] == 'T' else None))
    pb = person(b[0], b[2:], LATER_ERA.get(b) or ('תנ"ך' if b[0] == 'T' else None))
    edge(sub, pa, pb, 'd' if dbt else 'x', [ref])
# 8. גאונים, ראשונים, אחרונים ומחברי זמננו (ach_curated): כל ציטוט נבדק מול לשון הספר
from ach_curated import REL as ACH, PER as ACH_PER, EXISTING as ACH_EXIST
import ach2_curated as ACH2
ACH = ACH + ACH2.REL
for _n, _e in ACH2.PER.items(): ACH_PER.setdefault(_n, _e)
import ach_verify as AV
ACH_ORDER = {'SO': 3.5, 'SOZ': 3.55, 'IRS': 5.2, 'SH': 8, 'KH': 8.5, 'SG': 8.9, 'MZ': 8.95, 'SZ': 8.96, 'PF': 8.97, 'SB': 9, 'YY': 9.5, 'TGH': 6.0, 'TGS': 6.01, 'TGM': 6.02, 'MK': 9.2, 'EZ': 9.21, 'DL': 9.22, 'CM': 9.3, 'SHR': 9.31}
for _v in AV.GIT.values(): ACH_ORDER[_v['key']] = _v['order']
def ach_pid(n):
    if n in ACH_EXIST:
        pid = ACH_EXIST[n]
        if pid not in P: person(pid[0], pid[2:], ACH_PER[n])
        return pid
    return person('L', n, ACH_PER[n])
ach_n = 0
for t, a, b, src, quote, flag, note in ACH:
    hits = AV.find(src, quote)
    assert hits, ('ach quote not found', src, a, b, quote)
    i = hits[0]
    co, name, q, _ = AV.SRC[src]
    bid = book_id(co, name, q)
    ref = ((ACH_ORDER[src], 0, i, 0), bid, AV.place(src, i), '#' + str(i), note or None)
    edge(t, ach_pid(a), ach_pid(b), flag, [ref]); ach_n += 1
print('later generations:', ach_n, 'relations')
# חברי תקופה בלי קשר (למשל סבוראים שהאגרת מונה בשמם): נכנסים לאילן עם המקור
SOLO = {}
for n, src, quote in ACH2.MEMBERS:
    hits = AV.find(src, quote); assert hits, ('member quote not found', n, quote)
    co, name, q, _ = AV.SRC[src]
    SOLO[ach_pid(n)] = [book_id(co, name, q), AV.place(src, hits[0]), '#' + str(hits[0]), quote]
# 8ב. "מפתח לסדר הדורות": דמויות מהגאונים ואילך, כל אחת עם השורה שלה בספר (idx_curated, נוצר ב-idx/gen_idx.py)
import idx_curated as IDX
SHB = book_id(*AV.SRC['SH'][:3])
YEAR = {}
for n, era_, quote, yr in IDX.MEMBERS:
    hits = AV.find('SH', quote); assert hits, ('idx member not found', n)
    pid_ = person('L', n, era_)
    SOLO[pid_] = [SHB, AV.place('SH', hits[0]), '#' + str(hits[0]), quote]
    if yr and ' (אביו של ' not in n: YEAR[pid_] = yr   # אב שנוסף מצורת השם: השורה והשנה הן של בנו
# זבדיאל בן הגדולים (נחמיה יא, יד): אבן עזרא "בן אחד מהגדולים", ולכן אין לו אב בשם. נכנס לבד עם המקור
_src = AV.GITKEY['אוצריא/תנך/ראשונים/אבן עזרא/כתובים/אבן עזרא על נחמיה.txt']
_h = AV.find(_src, 'בן הגדולים - בן אחד מהגדולים'); assert len(_h) == 1
SOLO[person('T', 'זבדיאל בן הגדולים', 'תנ"ך')] = [book_id(*AV.SRC[_src][:3]), AV.place(_src, _h[0]), '#' + str(_h[0]), 'בן הגדולים - בן אחד מהגדולים']
TYPES_ = ['parent','teacher','quote','sibling','inlaw','uncle','spouse']
def idx_pid(n):
    if n.startswith('E|'):
        c = [k for k, v in P.items() if v['n'] == n[2:]]
        assert len(c) == 1, ('idx existing', n, c)
        return c[0]
    return person('L', n)
for t, a, b, quote, fl in IDX.REL:
    hits = AV.find('SH', quote); assert hits, ('idx rel not found', quote)
    edge(TYPES_[t], idx_pid(a), idx_pid(b), fl, [((ACH_ORDER['SH'], 0, hits[0], 0), SHB, AV.place('SH', hits[0]), '#' + str(hits[0]), None)])
print('seder hadorot index:', len(IDX.MEMBERS), 'figures,', len(IDX.REL), 'relations')
# 9. התנ"ך, פסוק אחר פסוק (tan_full): כל קשר נבדק מול לשון הפסוק
from tan_full import R as TFULL, FEM as TFEM
from tv import verse as tverse
OTZ_TAN = {'ישעיה': 'ישעיהו', 'ירמיה': 'ירמיהו'}
WOMEN |= TFEM
tn = 0
for t, a, b, bk, c, v, words, note in TFULL:
    s_ = tverse(bk, c, v)
    assert all(w in s_ for w in words), ('tanach words', t, a, b, bk, c, v, words)
    bk2 = OTZ_TAN.get(bk, bk)
    bid = book_id('תנ"ך', bk2, bk2)
    ref = ((1, TNI.get(bk2, 99), c, v), bid, f'{gem(c)}, {gem(v)}', f'{gem(c)}:{gem(v)}', ('"' + ' … '.join(words) + '"') if note == 'פילגש' else (note or None))
    INV = {'זבולון': 'זבלון', 'עובד': 'עבד'}
    pa_, pb_ = person('T', INV.get(a, a), 'תנ"ך'), person('T', INV.get(b, b), 'תנ"ך')
    edge(t, pa_, pb_, 'x', [ref]); tn += 1
    if t == 'spouse' and note == 'פילגש': E[(t, pa_, pb_)]['f'].add('p')
print('tanach verse by verse:', tn, 'relations')
# 10. ראשונים ואחרונים על התנ"ך (com_curated): כל ציטוט נבדק מול לשון המפרש בספרייה, וכל פסוק מול לשון הפסוק
import com_curated as CC, com_lib as CL
WOMEN |= CC.FEM
WOMEN |= ACH2.FEM
INV2 = {'זבולון': 'זבלון', 'עובד': 'עבד'}
def must(name):
    pid = 'T:' + INV2.get(name, name); assert pid in P and any(pid in (e['a'], e['b']) for e in E.values()), ('com: no person', name); return pid
def com_ref(x):
    if isinstance(x, CL.S):
        x.check()
        nm, co, order = CL.CM[x.cm]
        q = os.path.basename(CL.cfile(x.cm, x.bk))[:-4]
        bk2 = OTZ_TAN.get(x.bk, x.bk)
        bid = book_id(co, nm + ' על ' + bk2, q)
        return ((order, TNI.get(bk2, 99), x.c, x.v), bid, f'{gem(x.c)}, {gem(x.v)}', f'{gem(x.c)}:{gem(x.v)}', '"' + CL.norm(x.quote) + '"')
    s_ = tverse(x.bk, x.c, x.v); assert all(w in s_ for w in x.words), ('com verse', x.bk, x.c, x.v, x.words)
    bk2 = OTZ_TAN.get(x.bk, x.bk); bid = book_id('תנ"ך', bk2, bk2)
    return ((1, TNI.get(bk2, 99), x.c, x.v), bid, f'{gem(x.c)}, {gem(x.v)}', f'{gem(x.c)}:{gem(x.v)}')
CNOTE = {}
def cnote(k, note, doubt):
    if note: CNOTE[k] = ('נשאר בספק: ' if doubt else 'הוכרע: ') + note
SYM = ('sibling', 'spouse')
def ekey(t, a, b):
    if t in SYM and (t, b, a) in E: return (t, b, a)
    return (t, a, b)
AKA = []
cm_n = collections.Counter()
for t, a, b, srcs, note, flag in CC.ADDS:
    pa = person('T', INV2.get(a, a), 'תנ"ך'); pb = person('T', INV2.get(b, b), 'תנ"ך')
    k = ekey(t, pa, pb)
    edge(t, k[1], k[2], flag, [com_ref(x) for x in srcs]); cnote(k, note, flag == 'd'); cm_n['add'] += 1
for keep, drop, srcs, note in CC.MERGES:
    pk, pd = must(keep), must(drop)
    for k in list(E):
        e = E[k]
        if pd not in (e['a'], e['b']): continue
        del E[k]
        a2 = pk if e['a'] == pd else e['a']; b2 = pk if e['b'] == pd else e['b']
        if a2 == b2: continue
        k2 = ekey(e['t'], a2, b2)
        if k2 in E: E[k2]['r'].update(e['r']); E[k2]['f'] |= e['f']; E[k2]['n'] = len(E[k2]['r'])
        else: e['a'], e['b'] = k2[1], k2[2]; E[k2] = e
        if k in CNOTE: CNOTE[k2] = CNOTE.pop(k)
    AKA.append((pk, re.sub(r' \(.*\)$', '', P[pd]['n']), [com_ref(x) for x in srcs], note)); cm_n['merge'] += 1
for t, a, b, srcs, note in CC.REFS:
    k = ekey(t, must(a), must(b)); assert k in E, ('com REF: no edge', t, a, b)
    for r in [com_ref(x) for x in srcs]: E[k]['r'][(r[0], r[1], r[3])] = r
    E[k]['n'] = len(E[k]['r']); cnote(k, note, 'd' in E[k]['f']); cm_n['ref'] += 1
for person_, alias, srcs, note in CC.ALIASES:
    AKA.append((must(person_), alias, [com_ref(x) for x in srcs], note)); cm_n['alias'] += 1
for t, a, b, srcs, note in CL.DOUBTS:
    k = ekey(t, must(a), must(b)); assert k in E, ('com DOUBT: no edge', t, a, b)
    for r in [com_ref(x) for x in srcs]: E[k]['r'][(r[0], r[1], r[3])] = r
    E[k]['n'] = len(E[k]['r']); E[k]['f'].add('d'); CNOTE[k] = 'נשאר בספק: ' + note; cm_n['doubt'] += 1
for t, a, b, srcs, note in CL.DROPS:
    k = ekey(t, must(a), must(b)); assert k in E, ('com DROP: no edge', t, a, b)
    for x in srcs: com_ref(x)
    del E[k]; CNOTE.pop(k, None); cm_n['drop'] += 1
_soft_fail = []
WOMEN |= getattr(CC, 'FEM30', set())
for op, args, kw in CL.SOFT:
    try:
        if op == 'ADD':
            t, a, b = args[:3]; srcs = args[3:]; flag = kw.get('flag', 'x'); note = kw.get('note')
            pa = person('T', INV2.get(a, a), 'תנ"ך') if kw.get('a_new') else must(a)
            pb = person('T', INV2.get(b, b), 'תנ"ך') if kw.get('b_new') else must(b)
            refs = [com_ref(x) for x in srcs]
            k = ekey(t, pa, pb)
            if k in E and flag == 'd' and 'd' not in E[k]['f']: continue   # קשר שכבר ודאי בעץ: דעה חולקת לא מורידה אותו
            edge(t, k[1], k[2], flag, refs); cnote(k, note, flag == 'd'); cm_n['add30'] += 1
        elif op == 'ALIAS':
            AKA.append((must(args[0]), args[1], [com_ref(x) for x in args[2:]], kw.get('note'))); cm_n['alias30'] += 1
        elif op in ('DROP', 'DOUBT'):
            t, a, b = args[:3]; k = ekey(t, must(a), must(b))
            if k not in E: raise KeyError('no edge')
            refs = [com_ref(x) for x in args[3:]]
            if op == 'DROP': del E[k]; CNOTE.pop(k, None)
            else:
                for r in refs: E[k]['r'][(r[0], r[1], r[3])] = r
                E[k]['n'] = len(E[k]['r']); E[k]['f'].add('d'); CNOTE[k] = 'נשאר בספק: ' + kw['note']
            cm_n[op.lower() + '30'] += 1
        elif op == 'MERGE':
            pk, pd = must(args[0]), must(args[1]); srcs = args[2:]
            for k in list(E):
                e = E[k]
                if pd not in (e['a'], e['b']): continue
                del E[k]
                a2 = pk if e['a'] == pd else e['a']; b2 = pk if e['b'] == pd else e['b']
                if a2 == b2: continue
                k2 = ekey(e['t'], a2, b2)
                if k2 in E: E[k2]['r'].update(e['r']); E[k2]['f'] |= e['f']; E[k2]['n'] = len(E[k2]['r'])
                else: e['a'], e['b'] = k2[1], k2[2]; E[k2] = e
                if k in CNOTE: CNOTE[k2] = CNOTE.pop(k)
            AKA.append((pk, re.sub(r' \(.*\)$', '', P[pd]['n']), [com_ref(x) for x in srcs], kw.get('note'))); cm_n['merge30'] += 1
    except (AssertionError, KeyError) as ex:
        _soft_fail.append((op, args[:3], str(ex)[:120]))
open('/tmp/soft_fail.txt', 'w', encoding='utf-8').write('\n'.join(map(str, _soft_fail)))
print('commentators round 30.12 failed:', len(_soft_fail))
print('commentators:', dict(cm_n))
# אחים: בני אותו הורה בתנ"ך. המקור הוא הפסוקים שמהם ידוע ההורה של כל אחד.
kids_of = collections.defaultdict(dict)
for k, e in E.items():
    if e['t'] == 'parent' and e['a'][0] == 'T' and e['b'][0] == 'T' and 'x' in e['f']:
        kids_of[e['a']][e['b']] = e
sib_n = 0
for par, ch in kids_of.items():
    L = sorted(ch)
    for i in range(len(L)):
        for j in range(i + 1, len(L)):
            x, y = L[i], L[j]
            if ('sibling', x, y) in E or ('sibling', y, x) in E:
                continue
            r1 = sorted(ch[x]['r'].values(), key=lambda r: r[0])[0]
            r2 = sorted(ch[y]['r'].values(), key=lambda r: r[0])[0]
            nt = 'שניהם ' + ('ילדי ' if True else '') + P[par]['n']
            refs = [tuple(list(r1[:4]) + [nt]), tuple(list(r2[:4]) + [nt])]
            edge('sibling', x, y, 'x', refs); sib_n += 1
print('derived siblings:', sib_n)
# ---------- eras ----------
TANNA_HINT = set()
for t, a, b, kind, loc, words in CHAIN:
    pass
for pid, p in P.items():
    if p['era']: continue
    nm = pid[2:]
    c = CORP.get(nm, {})
    base = re.sub(r' \(.*\)$', '', nm)
    c2 = CORP.get(base, {})
    cc = collections.Counter(c) + collections.Counter(c2)
    for k in ('מדרש', 'זוהר'): cc.pop(k, None)
    tn = cc.get('משנה', 0) + cc.get('תוספתא', 0); tot = sum(cc.values())
    if tn >= 2 and tn >= 0.2 * tot: p['era'] = 'תנאים'
    elif tn >= 3: p['era'] = ''
    elif sum(cc.values()) > 0: p['era'] = 'אמוראים'
    else: p['era'] = ''
for nm in ['רבי יאשיה','סומכוס','רבי ישמעאל בן אלישע','רבן יוחנן בן זכאי','רבי אליעזר','רבי יהושע','רבי יוסי הכהן','רבי שמעון בן נתנאל','רבי אלעזר בן ערך','רבי עקיבא','רבי ישמעאל','רבי מאיר','רבן שמעון בן הלל','רבן גמליאל הזקן','רבן שמעון בן גמליאל הזקן','רבן גמליאל דיבנה','רבן שמעון בן גמליאל','רבי','רבי טרפון','רבי יוסי הגלילי','רבי אלעזר בן שמוע',
           # סדר הדורות: בני רבי יוסי הגלילי היו בבית דינו של רשב"ג; רבי יוסי בן חלפתא ובנו רבי ישמעאל
           'רבי אליעזר בן רבי יוסי הגלילי','רבי אלעזר ברבי יוסי הגלילי','רבי חנניה בן רבי יוסי הגלילי','רבי יוסי בן רבי חלפתא','רבי ישמעאל בן רבי יוסי','רבי יהודה ברבי אלעאי']:
    pid = 'C:' + canon(nm)
    if pid in P: P[pid]['era'] = 'תנאים'
for nm in ['רב','שמואל','רבי יוחנן','ריש לקיש','רבי חנינא בר חמא','רבי ינאי','רבי הושעיה','רבי הושעיא','בר קפרא','רבי חייא','רבי אפס','רבן גמליאל ברבי','רבי שמעון ברבי']:
    pid = 'C:' + canon(nm)
    if pid in P: P[pid]['era'] = 'דור המעבר' if nm in ('רבי חייא','רבי אפס','בר קפרא','רבן גמליאל ברבי','רבי שמעון ברבי','רבי חנינא בר חמא','רבי ינאי','רבי הושעיה','רבי הושעיא') else 'אמוראים'
# ---------- fixes after the deep check ----------
ERANK = {'תנ"ך':0,'אנשי כנסת הגדולה והזוגות':1,'תנאים':2,'דור המעבר':3,'אמוראים':4,'סבוראים':4.5,'גאונים':5,'ראשונים':6,'אחרונים':7,'מחברי זמננו':8}
def er(pid): return ERANK.get(P[pid]['era'] or '')
# 1. מי שאומר בשם חכם מאוחר ממנו הוא אמורא בשם זה ולא התנא (למשל "רבי חייא בשם רבי יוחנן" בירושלמי)
for k in list(E):
    e = E[k]
    if e['t'] != 'quote': continue
    ra, rb = er(e['a']), er(e['b'])
    if ra is None or rb is None or ra <= rb or not e['b'].startswith('C:'): continue
    nb = person('C', P[e['b']]['n'] + ' (אמורא בשם זה)', 'אמוראים')
    del E[k]
    e['b'] = nb; k2 = (e['t'], e['a'], nb)
    if k2 in E: E[k2]['r'].update(e['r']); E[k2]['n'] = len(E[k2]['r'])
    else: E[k2] = e
# 2. אב או רב שנקבע לו דור מאוחר מבנו או מתלמידו: מקבל את דורו (שמות כפולים שהופרדו)
for e in E.values():
    if e['t'] in ('parent', 'teacher') and er(e['a']) is not None and er(e['b']) is not None and er(e['a']) > er(e['b']) and '(' in P[e['a']]['n']:
        P[e['a']]['era'] = P[e['b']]['era']
# 3. הכרעת הספקות (resolve.py)
from resolve import RES, rishon_has, OTZ
NOTE = {}
byname = {}
for k, e in E.items(): byname[(e['t'], P[e['a']]['n'], P[e['b']]['n'])] = k
resolved = kept = 0
for t, a, b, act, expl, srcs in RES:
    k = byname.get((t, a, b))
    if k is None: print('RES: no edge', t, a, b); continue
    e = E[k]
    for kind, bk, ref, words in srcs:
        if kind == 'rishon':
            assert rishon_has(bk, ref, words), (bk, ref)
            bid = book_id('ראשונים', bk, OTZ[bk])
            m = re.match(r'(\S+?)([.:])$', ref); daf = gnum(m.group(1)) * 2 + (0 if m.group(2) == '.' else 1)
            e['r'][('R', bk, ref)] = ((5.5, TRI.get(bk.split(' על ')[-1], 99), daf, 0), bid, ref, ref)
        elif kind == 'bavli':
            r = ref_entry('בבלי', bk + ' ' + ref, {'book': bk, 'ref': ref}); e['r'][('B', bk, ref)] = r
        elif kind == 'yer':
            r = ref_entry('ירושלמי', bk + ' ' + ref, {'book': bk, 'ref': ref}); e['r'][('Y', bk, ref)] = r
    if act == 'drop': del E[k]; resolved += 1; continue
    if act in ('ok', 'n'):
        e['f'] = {('x' if act == 'ok' else 'n')} | ({'h'} if 'h' in e['f'] else set()); resolved += 1
    elif act == 'quote':
        del E[k]; e['t'] = 'quote'; e['f'] = {'x'}
        e['r'] = {kk: v for kk, v in e['r'].items() if kk[0] == 'B'}
        e['a'] = person('C', 'שמואל'); E[('quote', e['a'], e['b'])] = e; k = ('quote', e['a'], e['b']); resolved += 1
    else: kept += 1
    e['n'] = len(e['r'])
    NOTE[k] = ('הוכרע: ' if act in ('ok', 'n', 'quote') else 'נשאר בספק: ') + expl
left = [k for k, e in E.items() if 'd' in e['f']]
print('doubts resolved', resolved, 'kept with explanation', kept, 'doubtful left', len(left))
# 11. נשים, אמהות ובני משפחה מתקופת התנ"ך מהגמרא ומהמדרש, כפי שסדר הדורות מביא אותם (mid_curated, נוצר ב-mid/gen_mid.py)
import mid_curated as MID
inE = set()
for e in E.values(): inE.add(e['a']); inE.add(e['b'])
def mid_pid(n):
    if n.startswith('E|'):
        c = [k for k, v in P.items() if v['n'] == n[2:] and k.startswith('T:') and k in inE]
        assert len(c) == 1, ('mid existing', n, c)
        return c[0]
    WOMEN.add(n)
    return person('M', n, 'תנ"ך')
for t, a, b, quote, note, fl in MID.REL:
    hits = AV.find('SH', quote); assert hits, ('mid rel not found', quote)
    pa, pb = mid_pid(a), mid_pid(b)
    for f in fl: edge(t, pa, pb, f, [((ACH_ORDER['SH'], 0, hits[0], 0), SHB, AV.place('SH', hits[0]), '#' + str(hits[0]), note or None)])
    if 'd' in fl and note: NOTE[(t, pa, pb)] = 'נשאר בספק: ' + note
print('midrash family (seder hadorot):', len(MID.NEW), 'figures,', len(MID.REL), 'relations')
# 12. בני משפחה של ראשונים ואחרונים מקורא הדורות (fam_curated, נוצר ב-fam/gen_fam.py)
import fam_curated as FAM
WOMEN |= set(FAM.FEM)
def fam_pid(n):
    if n.startswith('E|'):
        c = [k for k, v in P.items() if v['n'] == n[2:] and k in inE]
        c = c or [k for k, v in P.items() if v['n'] == n[2:] and k in SOLO]
        assert len(c) == 1, ('fam existing', n, c)
        return c[0]
    return person('F', n, FAM.NEW[n])
for t, a, b, src, quote, note, fl in FAM.REL:
    hits = AV.find(src, quote); assert hits, ('fam rel not found', quote)
    pa, pb = fam_pid(a), fam_pid(b)
    for x, y in ((pa, pb), (pb, pa)):
        if not P[x]['era'] and P[y]['era']: P[x]['era'] = P[y]['era']
    bid = book_id(*AV.SRC[src][:3])
    for f in fl: edge(t, pa, pb, f, [((ACH_ORDER[src], 0, hits[0], 0), bid, AV.place(src, hits[0]), '#' + str(hits[0]), note or None)])
    if 'd' in fl and note: NOTE[(t, pa, pb)] = 'נשאר בספק: ' + note
print('later families (kore hadorot):', len(FAM.NEW), 'figures,', len(FAM.REL), 'relations')
# 13. איחוד דמויות כפולות (אותו אדם נכנס פעמיים, למשל מהמפתח לסדר הדורות ומספר אחר), ושמות שהיו זהים לשני אנשים שונים
DMERGE = {'רבי שמואל די מדינה (המהרשד"ם)': 'רשד"ם (רבי שמואל דמדינה)', 'רבי אלחנן בר"י הזקן': 'רבנו אלחנן (בן ר"י הזקן)',
          'רבי יואל סירקס': 'הב"ח (רבי יואל סירקיש)', 'רבי דוד בעל הט"ז': 'הט"ז (רבי דוד הלוי)',
          "רבי אלי' ברבי משה": 'רבי אליהו די וידש (בעל ראשית חכמה)', 'רבי בנימין אהרן': 'רבי בנימין סלניק (בעל משאת בנימין)'}
for _s in ('רבי אליעזר בן רבי יוסי הגלילי', 'רבי אליעזר ברבי יוסה הגלילי', 'רבי אלעזר ברבי יוסה הגלילי', 'רבי אלעזר ברבי יוסי הגלילי', 'רבי חנניה בן רבי יוסי הגלילי'):
    DMERGE['רבי יוסי הגלילי (אביו של ' + _s + ')'] = 'רבי יוסי הגלילי'
DMERGE['רבי אליעזר ברבי יוסה הגלילי'] = 'רבי אליעזר בן רבי יוסי הגלילי'
DMERGE['רבי אלעזר ברבי יוסה הגלילי'] = 'רבי אליעזר בן רבי יוסי הגלילי'
import dupes_curated
DMERGE.update(dupes_curated.DUP)
# איחוד דמויות כפולות (25.12): כל אחד לפי מקור שמזהה ביניהם
DMERGE['רב מנשיא'] = 'רב מנשה'
DMERGE['רבי אושעיא'] = 'רבי הושעיא'
DMERGE['רבי אימי'] = 'רבי אמי'  # מראה הפנים: ר' אימי דהתם הוא ר' אמי דבגמ' דילן
DMERGE['שבאל בן גרשם'] = 'יהונתן בן גרשם'  # בבא בתרא קי; עץ יוסף ומהרז"ו
DMERGE['צור (מלך מדין)'] = 'בלק'  # רש"י במדבר כה, טו; מתנות כהונה ומהרז"ו
DMERGE['שלום בן קורא'] = 'משלמיהו בן קרא'  # מהרז"ו
DMERGE['קורא'] = 'קרא'
DMERGE['בת רבי עקיבא איגר (אם הכתב סופר)'] = 'הרבנית שרל (בת רבי עקיבא איגר, אשת החתם סופר)'  # כתב סופר: "אא"ז ... מהקע"א"
DMERGE['רבי אהרן לייב מפרמישלאן (אבי רבי מאיר מפרמישלאן)'] = 'רבי אהרן ליב (אבי רבי מאיר\'ל מפרימישלאן)'
DMERGE['רבי מאיר מפרמישלאן'] = 'רבי מאיר\'ל מפרימישלאן'
DMERGE['רבי יחיאל מיכל מזלאטשוב'] = 'רבי יחיאל מיכל (המגיד מזלוטשוב)'  # המגיד מזלוטשוב נרשם פעמיים
DMERGE['בעל מנחת יעקב'] = 'השבות יעקב (רבי יעקב רישר)'  # שבות יעקב: "כתבתי בספרי מנחת יעקב"
DMERGE['רבי מני'] = 'רבי מנא'  # שניהם בני רבי יונה; קרבן העדה: ר' מני בריה דר' יונה
DMERGE['רבי חגיי'] = 'רבי חגי'  # שני כתיבים
DMERGE['חיפה'] = 'בר איפא'  # פני משה: אבימי אחוי דחיפה. הוא עיפה הנזכר בבבלי
DMERGE['אבימי (אחיו של חיפה)'] = 'אבימי (אחי בר איפא)'
DMERGE['רב נחמן (בנו של רבי יעקב)'] = 'רב נחמן'  # ריטב"א עירובין: רב נחמן סתמא היינו רב נחמן בר יעקב
DMERGE['רב מתנה (אביו של רב אחדבוי בר רב מתנה)'] = 'רב מתנה (אביו של רב טובי בר רב מתנה)'  # יד רמה: תרויהו אחוה הוו
DMERGE["רבי שמו' בר רב יצחק"] = 'רבי שמואל בר רב יצחק'
DMERGE['אבוה דשמואל בר רב יצחק'] = 'רב יצחק'  # פני משה: והוא רב יצחק גופיה
DMERGE['רב יצחק (אביו של אבוה דשמואל בר רב יצחק)'] = 'רב יצחק'  # פני משה: אבוה דשמואל הוא רב יצחק עצמו
# קורא הדורות כותב את השם בשני כתיבים, ובשניהם אביגדור בנו ושו"ת בכתב יד שראה (דף נ"ה ודף ס"א)
# "רבי יודה" הוא כתיב הירושלמי לרבי יהודה
DMERGE['רבי יודה ברבי אלעאי'] = 'רבי יהודה ברבי אלעאי'
DMERGE['רבי אלעאי (אביו של רבי יודה ברבי אלעאי)'] = 'רבי אילעאי (אביו של רבי יהודה ברבי אלעאי)'
# עירובין: "אמר רבי זירא לאהבה בריה"
DMERGE['רבי זירא (אביו של רבי אהבה ברבי זירא)'] = 'רבי זירא'
# רש"י נדרים: "ורדימוס בר' יוסי - היינו ר' מנחם בר' יוסי"
DMERGE['רבי אוורדימס ברבי יוסי'] = 'רבי מנחם ברבי יוסי'
DMERGE['רבי יוסי (אביו של רבי אוורדימס ברבי יוסי)'] = 'רבי יוסי'
DMERGE['רבי שמעון קשטילץ אשכנזי'] = 'רבי שמעון קשטיאלץ'
DMERGE['רבי אביגדור קשטילץ אשכנזי'] = 'רבי אביגדור קשטיאלץ'
# ברכות כג. "רבי מיאשא בריה דרבי יהושע בן לוי", ובכתובות עה. ופה: ובחולין קו: "בר בריה": אדם אחד, והקשר הישיר נשאר בספק (למטה)
DMERGE['רבי מיאשא בריה דרבי יהושע בן לוי'] = 'רבי מיאשא בר בריה דרבי יהושע בן לוי'
_LATE_MERGE = {'רבי אהרן לייב מפרמישלאן (אבי רבי מאיר מפרמישלאן)', 'רבי מאיר מפרמישלאן', 'רבי יחיאל מיכל מזלאטשוב', 'בת רבי עקיבא איגר (אם הכתב סופר)', 'רבי אוורדימס ברבי יוסי', 'רבי יוסי (אביו של רבי אוורדימס ברבי יוסי)', 'רבי אלעאי (אביו של רבי יודה ברבי אלעאי)', 'רבי מיאשא בריה דרבי יהושע בן לוי', 'אלישע בן אבויה', 'חילפי בר בריה דרבי אבהו', 'בן רבי אבהו (אבי חילפי)', 'רבי יודן בר ברתיה דרבי שמעון בן יוחאי', 'רבי יהודה (בן אחותו של רבי יוסי בר חנינא)', 'מיישא בר בריה דרבי יהושע בן לוי', 'בן רבי יהושע בן לוי (אבי מיישא בר בריה דרבי יהושע בן לוי)', 'יהושע (בנו של רבי עקיבא)', 'רבי חמא בר ביסא', 'רבי ביסא', 'רבי אושעיא (בנו של רבי חמא בר ביסא)', 'אבוה דשמואל בר רב יצחק', 'רב יצחק (אביו של אבוה דשמואל בר רב יצחק)', "רבי שמו' בר רב יצחק", 'שבאל בן גרשם', 'צור (מלך מדין)', 'שלום בן קורא', 'קורא', 'רב נחמן (בנו של רבי יעקב)', 'רב מתנה (אביו של רב אחדבוי בר רב מתנה)', 'חיפה', 'אבימי (אחיו של חיפה)'}
# אותה דמות ששני מנועים הוסיפו בשני כתיבים (25.12)
DMERGE.update({'אלישע בן אבויה': 'אלישע בן אבויה (אחר)', 'חילפי בר בריה דרבי אבהו': 'חילפיי בר בריה דרבי אבהו',
               'בן רבי אבהו (אבי חילפי)': 'בן רבי אבהו (אבי חילפיי בר בריה דרבי אבהו)',
               'רבי יודן בר ברתיה דרבי שמעון בן יוחאי': 'רבי יודן (בן בתו של רבי שמעון בן יוחאי)',
               'רבי יהודה (בן אחותו של רבי יוסי בר חנינא)': 'רבי יודן (בן אחות רבי יוסי בן חנינא)',
               'מיישא בר בריה דרבי יהושע בן לוי': 'רבי מיאשא בר בריה דרבי יהושע בן לוי',
               'בן רבי יהושע בן לוי (אבי מיישא בר בריה דרבי יהושע בן לוי)': 'בן רבי יהושע בן לוי (אבי רבי מיאשא)',
               'יהושע (בנו של רבי עקיבא)': 'רבי יהושע בן רבי עקיבא',
               # בבבלי "רבי חמא בר ביסא" ובעץ כבר "רב חמא בר ביסנא" אבי רבי הושעיא (רבה)
               'רבי חמא בר ביסא': 'רב חמא בר ביסנא', 'רבי ביסא': 'ביסנא (אבי רב חמא בר ביסנא)',
               'רבי אושעיא (בנו של רבי חמא בר ביסא)': 'רבי הושעיא'})  # סדר הדורות: "רב יוסף ברב מנשה (מנשיא מדוויל)" - אביו של אותו רב יוסף
DMERGE['רבי יהושע חאנדאלי'] = 'רבי יהושע חנדלי (תלמיד מהרח"ש)'  # פני יהושע - שו"ת להרב מ' יהושע חאנדאלי תלמיד מהרח"ש והלך לעה
DMERGE['רבי יוסף נאנסו'] = 'רבי יוסף גאנסו'  # וכבר כתבתי לעיל שרבו היה, מה"ר יוסף גאנסו
DMERGE['רבי חנניה מונסיליס'] = 'רבי חנניה מונסיליש'  # למהר"ר חנניה מונסיליש ומבנו מה' גמליאל, ומה' חנניה היה תלמיד
DMERGE['רבי גמליאל (בן רבי חנניה מונסיליס)'] = 'רבי גמליאל (בן רבי חנניה מונסיליש)'  # למהר"ר חנניה מונסיליש ומבנו מה' גמליאל
DMERGE['רבי אברהם בן ישמעאל'] = 'רבי אברהם בן אסמאעל (תלמיד הרשב"א)'  # הר"ר אברהם בן אסמאעל תלמיד הרשב"א ורבו של ר' ירוחם
DMERGE['רבי משה יקותיאל קופמן (חתן המגן אברהם)'] = 'רבי משה יקותיאל קויפמן (בעל לחם הפנים)'  # להרב משה יקותיאל קויפמאן כ"ץ חתנו של הגאון בעל מגן אברהם
DMERGE['רבי יהודה בן שלמה חריוי'] = 'רבי יהודה בן שלמה חריזי'  # ר' יהודה בן שלמה חריוי ד"א תתקכ"ז. עיין מוסרי פילוסופיא
DMERGE['רבי שלמה (אביו של רבי יהודה בן שלמה חריוי)'] = 'רבי שלמה בן חריזי'  # ע"י ר' שלמה בן חריזי ובנו ר' יהודה העתיקו
DMERGE['רבי בא בריה דרבי חייא בר בא'] = 'רבי אבא בריה דרבי חייא בר אבא'  # ר' אבא בנו של ר' חייא בר אבא (הכהן) ובירושלמי פ' כירה
DMERGE['רבי בא בריה דרבי חייא בר אבא'] = 'רבי אבא בריה דרבי חייא בר אבא'  # וצ"ל ר' בא בריה דר' חייא בר בא
DMERGE['רבי נחומיה בריה דרבי חייא בר אבא'] = 'רבי ניחומי בריה דרבי חייא בר אבא'  # ר' נחומי או נחמיה בנו
DMERGE['רבי ניחומי בריה דרבי חייא בר בא'] = 'רבי ניחומי בריה דרבי חייא בר אבא'  # ר' נחומי או נחמיה בנו
DMERGE['רבי חמא (בנו של רבי חנינא בר פפא)'] = 'רבי חמא (בן רבי חנינא בר פפא)'  # ר' חמא בר חנינא בר פפא עיין לפני זה
DMERGE['רבי שמואל (בן רבנו אלחנן)'] = 'רבינו שמואל בר אלחנן'  # ובנו של רבינו אלחנן הוא רבינו שמואל בר אלחנן
DMERGE['רבי חנא (חתן רב אדא בר אהבה)'] = 'רב חנא (חתן רב אדא בר אהבה)'  # רב חנא חתניה דרב אדא בר אהבה אשכחי' רב נחמן
DMERGE['רבא בריה דרב יוסף בר חמא'] = 'רבא'  # והוה התם רב יוסף בר חמא אבוה דרבא
DMERGE['רבי חיים חבר (ה"א ש\')'] = 'רבי חיים חבר (ה"א נ\')'  # ר' חיים חבר (ע"ל ש') תלמיד מהרי"ק בסלוצו
DMERGE['רב יוסף בריה דרב מנשה'] = 'רב יוסף בריה דרב מנשיא'  # רב יוסף ברב מנשה (מנשיא מדוויל) תלמיד רב
DMERGE['רב אחא בריה דרב אויא'] = 'רב אחא בר רב עויא'  # רב אחא ברב עויא (ובנוסח דידן אויא)
DMERGE['רב אחא בר עויא'] = 'רב אחא בר רב עויא'  # יתיב רב אחא ברב עויא קמיה דרבי אסי
DMERGE['רבי יהודה ברבי זבידא'] = 'רבי יהודה בר זבדא'  # א"ר אבהו בן זוטרתי אר"י בר זבידא
DMERGE['רבי יהודה בר זבדי'] = 'רבי יהודה בר זבדא'  # רב הונא הורה לאחיו דר"י בר זבדי
DMERGE['רבי אבא (אחיו של רבי יהודה בר זבדי)'] = 'רבי אבא בר זבדא'  # ר' אבא בר זבדא אחוה דר' יהודה בר זבדא
# סדר הדורות, סדר תנאים ואמוראים: "חזקיה בנו של ר' חייא הגדול ואחיו יהודה"
DMERGE['רבי חיא (אביו של חזקיה בר רבי חיא)'] = 'רבי חייא'
DMERGE['רבי אברהם (אביו של רבי עובדיה ברבי אברהם)'] = 'רבנו אברהם בן הרמב"ם'  # סדר הדורות: ר' עובדיה בר' אברהם בן הרמב"ם
DMERGE['רבי צבי הירש בן שלום (חתן התוספות יום טוב)'] = 'רבי צבי הכהן (בעל עטרת צבי)'  # הגהות על שם הגדולים: עטרת צבי למוהרצ"ה במו"ה שלום, חתן בעל תוי"ט
DMERGE['רבי יצחק דילאון'] = 'רבי יצחק די ליאון'  # אותו חכם, תלמיד ר"י קנפנטון
DMERGE['רבי יצחק קנפטון'] = 'רבי יצחק קנפנטון'
DMERGE['רבי שמשון שפירא'] = 'רבי שמשון שפירא (אבי רבי נתן מהוראדנא)'  # סדר הדורות: אותה שנה (ה"א של"ז)
DMERGE['רבי שמואל ציראלויו'] = 'רבי שמואל בן סיריליו הזקן (בעל כללי שמואל)'  # סדר הדורות: חתן אבוהב
DMERGE['רבי יצחק כ"ץ'] = 'רבי יצחק בר שמשון הכהן (חתן מהר"ל)'  # סדר הדורות ושם הגדולים: יצחק כ"ץ חתן מהר"ל
DMERGE['רבי יצחק ברפת'] = 'ריב"ש'  # קורא הדורות: רבינו יצחק בר ששת ברפת
DMERGE['רבי יונתן הכהן'] = 'רבי יונתן ברבי דוד הכהן'  # רבי יונתן הכהן מלוניל
DMERGE['רבי שמואל ולאנסי'] = 'רבי שמואל ולנסי'  # סדר הדורות: אותו אדם, בזמן רבי יצחק אבוהב
# סדר הדורות, ערך ר' חנינא בר חמא: "רב שמואל סבא חתנו אר"ח. רב שמואל בר נדב חתניה"
DMERGE['רבי חנינא (חמיו של שמואל סבא)'] = 'רבי חנינא בר חמא'
DMERGE['רבי חנינא (חמיו של רבי שמואל בר נדב)'] = 'רבי חנינא בר חמא'
DMERGE['הלל בריה דרבי שמואל בר נחמני'] = 'רבי הלל בריה דרבי שמואל בר נחמני'
# כפילויות: אותו אדם בשני שמות (סדר הדורות: "ר' ינאי אחוה דר' חייא בר אבא"; "רב אחא בריה דרב איקא")
DMERGE['רבי אבא (בנו של רבי חייא בר אבא)'] = 'רבי אבא בריה דרבי חייא בר אבא'
DMERGE['רב אחא (בנו של רב איקא)'] = 'רב אחא בריה דרב איקא'
DMERGE['רב ינאי'] = 'רבי ינאי (אחיו של רבי חייא בר אבא)'
DMERGE['רבי יוחנן בן ברוקה'] = 'רבי יוחנן בן ברוקא'
# סדר הדורות: "ר' אלעזר בנו של ר' יוסי הגלילי ... שעשה ל"ב מדות" (הוא רבי אליעזר בנו של רבי יוסי הגלילי)
DMERGE['רבי אלעזר ברבי יוסי הגלילי'] = 'רבי אליעזר בן רבי יוסי הגלילי'
# סדר הדורות: "ר' תחליפא חמיו של ר' אבהו ור' אבהו אמר משמו"
DMERGE['רבי אבהו (חתנו של רבי תחליפא)'] = 'רבי אבהו'
# סדר הדורות: "לוי בר בוטא תלמיד רב הונא. קרי קמיה דרב הונא"
DMERGE['רב הונא (רבו של לוי בר בוטא)'] = 'רב הונא'
# רבותיהם שנכתבו בסדר הדורות בערך התלמיד (תלמיד רב יהודה / רב הונא / רב / ר' יוחנן) הם החכמים המפורסמים עצמם
for _st, _t in [('רבי יוחנן (רבו של רבי בנימין בר יפת)', 'רבי יוחנן'), ('רב הונא (רבו של רב חגא)', 'רב הונא'),
                 ('רב יהודה (רבו של רב חנא בר אדא)', 'רב יהודה'), ('רב יהודה (רבו של רב מנשה)', 'רב יהודה'),
                 ('רב (רבו של רבה בר יצחק)', 'רב'), ('רבי תחליפא (חמיו של רבי אבהו)', 'רבי תחליפא')]:
    DMERGE[_st] = _t
# אותו חכם בשני כתיבים (כתיב ירושלמי וכתיב בבלי)
for _v, _c in [('רבי יושוע בן לוי', 'רבי יהושע בן לוי'), ('רבי בנימן בר יפת', 'רבי בנימין בר יפת'), ('רבי אלעזר בן אנטיגנס', 'רבי אלעזר בן אנטיגנוס'),
               ('רבי חמא בר עוקבה', 'רבי חמא בר עוקבא'), ('רב אדא בר אחווא', 'רב אדא בר אחוה'), ('רבי יניי', 'רבי ינאי')]:
    DMERGE[_v] = _c
# סדר הדורות "רב דוראי גאון (בר מר רב נחמן) אחיו של רב יהודה"; באגרת רב שרירא: רב דודאי. אותו גאון
DMERGE['רב דוראי גאון'] = 'רב דודאי גאון (בר רב נחמן)'
DMERGE['רבי חונייה'] = 'רבי חוניה'
DMERGE['רבי הלל בריה דשמואל בר נחמן'] = 'רבי הלל בריה דרבי שמואל בר נחמני'
DMERGE['רבי הלל בריה דרבי שמואל בר נחמן'] = 'רבי הלל בריה דרבי שמואל בר נחמני'
# רבי שמעון בן יהוצדק נרשם גם בכתיב "יוצדק"
DMERGE['רבי שמעון בן יוצדק'] = 'רבי שמעון בן יהוצדק'
# סדר הדורות ה"א ק"מ: "ר' ניסן ור' פרץ רבותיו של ריב"ש" - הוא הר"ן
DMERGE['רבי ניסן'] = 'הר"ן'
DMERGE['רבי יודה ברבי סימון'] = 'רבי יהודה בר סימון'
# ראשונים שנרשמו פעמיים: מהמפתח לסדר הדורות ומקורא הדורות
# "ר' יעקב בר יצחק סגן הלוי הנקרא יעב"ץ" הוא רבנו יעבץ; משפחת אבן תבון: ר' יהודה (המעתיק, "ובנו ר' שמואל"), ר' שמואל, ר' משה
DMERGE['רבי יעקב בר יצחק סגן הלוי'] = 'רבנו יעקב בר יצחק סגן לויה (רבנו יעבץ)'
DMERGE['רבי יצחק (אביו של רבי יעקב בר יצחק סגן הלוי)'] = 'רבי יצחק סגן לויה (רבו של רש"י)'
DMERGE['רבי שמואל (אביו של רבי משה ברבי שמואל אבן תיבון)'] = 'רבי שמואל ברבי יהודה אבן תיבון'
DMERGE['רבי יהודה (אביו של רבי שמואל ברבי יהודה אבן תיבון)'] = 'רבי יהודה בן שאול אבן תבון'
DMERGE['רבי יהודה ברבי שמואל אבן תבון'] = 'רבי יהודה בן שאול אבן תבון'
DMERGE['רבי ישמעאל (רבו של רבי חייא בר נחמני)'] = 'רבי ישמעאל'
DMERGE['רבי שמואל הלוי (ד"א תש"פ)'] = 'רב שמואל הנגיד'  # סדר הדורות: "ר' שמואל הלוי בר' יוסף הנגיד בן גיקטלייא"
DMERGE['רבי ישראל קוראל'] = 'רבי ישראל די קוריאל'  # שינוי כתיב, אותו זמן (ה"א רצ"ח)
DMERGE['רבי יעקב בי רב'] = 'רבי יעקב בירב'  # סדר הדורות: "ר' יעקב בי רב ראש גולה ה"א רצ"ח" - שנת הסמיכה
DMERGE['רבי יוחאי ברבי יאשיהו'] = 'רבי יוחאי ברבי יאשיה'  # יאשיה/יאשיהו שינוי כתיב
DMERGE['רבינו יצחק הלוי'] = 'רבי יצחק סגן לויה (רבו של רש"י)'  # סדר הדורות: "רבינו יצחק הלוי רש"י שבת..." - רבו של רש"י שמביאו בפירושו
DMERGE['רב ספרא (אחיו של רב דימי)'] = 'רב ספרא'  # סדר הדורות בערך רב ספרא: "רב דימי אחיו"
DMERGE['רב דימי (אחיו של רב ספרא)'] = 'רב דימי אחוה דרב ספרא'  # אותו אדם, שני שמות
DMERGE['רב אחא (בנו של רב קטינא)'] = 'רב אחא בר רב קטינא'  # אותו אדם
DMERGE['זוטרא בריה דרב מרי'] = 'מר זוטרא בריה דרב מרי'  # סדר הדורות: מר זוטרא בריה דרב מרי
DMERGE['רב מארי'] = 'רב מרי בריה דרב הונא בריה דרבי ירמיה בר אבא'  # סדר הדורות: "רב הונא בריה דרב ירמיה בר אבא אביו של רב מארי"
# הרמב"ם בהקדמה מונה את "רבי הושעיה" בתלמידי רבי; בסדר הדורות ר' אושעיא רבה תלמיד ר' חייא ובר קפרא ורבו של ר' יוחנן - אותו אדם בשני כתיבים
DMERGE['רבי הושעיה'] = 'רבי הושעיא'
# ר' ניסן בר' יעקב בן שאהן (סדר הדורות, מפתח) = רבנו נסים גאון בן רבי יעקב בן שאהין
DMERGE['רבי ניסן ברבי יעקב'] = 'רבנו נסים גאון'
# ר' ניסן פורישי ערבי (מפתח) = ר' ניסן פורשא, אחיו של ר' חייא ערבי
DMERGE['רבי ניסן פורישי ערבי'] = 'רבי ניסן פורשא (ערבי)'
# רב קמוי = רב קימוי גאון (אבי רב מבשר כהנא גאון), סדר הדורות ואגרת רב שרירא
DMERGE['רב קמוי'] = 'רב קימוי גאון'
DMERGE['מר רב קמוי'] = 'רב קימוי גאון'
# ר' ניסן בר' ראובן פי' על אלפסי (סדר הדורות) = הר"ן
DMERGE['רבי ניסן ברבי ראובן'] = 'הר"ן'
# "דרך הירושלמי להשמיט האל"ף" (סדר הדורות, ערך ר' בא בר יונה): ר' בא = ר' אבא
DMERGE['רבי בא בר זבדא'] = 'רבי אבא בר זבדא'
DMERGE['רבי שמעון בר בא'] = 'רבי שמעון בר אבא'
DMERGE['רבי חייא בר בא'] = 'רבי חייא בר אבא'
# אמוראים שנרשמו פעמיים בשינוי כתיב (בר/ברבי/בן רבי, י' ו-ו' נוספות, זמרא/זימרא). סדר הדורות, ערך ר' שמואל בר נחמני: "ולפעמים בר נחמן והכל א'"
for _v, _c in [['עולא בר ישמעאל', 'עולא ברבי ישמעאל'], ['רב אחא ברבי יעקב', 'רב אחא בר יעקב'], ['רב נחמן ברבי יצחק', 'רב נחמן בר יצחק'], ['רב נתן ברבי הושעיא', 'רב נתן ברבי הושעיה'], ['רבי נתן ברבי הושעיה', 'רב נתן ברבי הושעיה'], ['רב סימא בריה דרב אשי', 'רב סמא בריה דרב אשי'], ['רבי אבא ברבי יעקב', 'רבי אבא בר יעקב'], ['רבי אחוא ברבי זירא', 'רבי אחווא ברבי זירא'], ['רבי אחווה בן רבי זירא', 'רבי אחווא ברבי זירא'], ['רב אחוה בר רב זירא', 'רבי אחווא ברבי זירא'], ['רבי אחוה בריה דרבי זירא', 'רבי אחווא ברבי זירא'], ['רבי בון בר רבי חייא', 'רבי בון בר חייא'], ['רבי בנימין בר רבי לוי', 'רבי בנימין בר לוי'], ['רבי דוסתאי בר ינאי', 'רבי דוסתאי בר רבי ינאי'], ['רבי חיא בן רבי אבא', 'רבי חייא בר אבא'], ['רבי חמא בר רבי חנינא', 'רבי חמא בר חנינא'], ['רבי חנינא בר רבי יצחק', 'רבי חנינא בר יצחק'], ['רבי יהודא ברבי אלעאי', 'רבי יהודה ברבי אלעאי'], ['רבי יהודה בר רבי אילעאי', 'רבי יהודה ברבי אלעאי'], ['רבי יהודא ברבי שלום', 'רבי יהודה בן רבי שלום'], ['רבי יהודה בר רבי אמי', 'רבי יהודה בן רבי אימי'], ['רבי יהודה בן רבי סימון', 'רבי יהודה בר סימון'], ['רבי יהודה ברבי סמון', 'רבי יהודה בר סימון'], ['רבי יהודה ברבי נחמן', 'רבי יהודה בר נחמן'], ['רבי יהושע בן רבי נחמיה', 'רבי יהושע בר נחמיה'], ['רבי יהושע ברבי נחמן', 'רבי יהושע בר נחמן'], ['רבי יודא בר רבי סימון', 'רבי יודה ברבי סימון'], ['רבי יודן בר רבי אייבו', 'רבי יודן ברבי איבו'], ['רבי יודן ברבי סמון', 'רבי יודן בר רבי סימון'], ['רבי יודן בריה דרב חמא', 'רבי יודן בריה דרבי חמא'], ['רבי יוסי בן זימרא', 'רבי יוסי בן זמרא'], ['רבי יוסי בן זמרה', 'רבי יוסי בן זמרא'], ['רבי יוסי ברבי חנינא', 'רבי יוסי בן חנינא'], ['רבי יוסי בן רבי נהוראי', 'רבי יוסי בן נהוראי'], ['רב יהודה ברבי חייא', 'רבי יהודה בן רבי חייא'], ['רבי יצחק בר רב יוסף', 'רב יצחק בר רב יוסף'], ['רב חנין בר רב חסדא', 'רב חנן בר רב חסדא'], ['רב פפא בריה דרב חנן', 'רב פפא בריה דרב חנין'], ['רבי שמואל בר נחמן', 'רבי שמואל בר נחמני'], ['רבי שמואל ברבי נחמן', 'רבי שמואל בר נחמני'], ['רבי יוסי בן רבי אבין', 'רבי יוסי בר אבין'], ['רבי יוסי ברבי אבון', 'רבי יוסי בר אבין'], ['רבי ישמעאל ברבי תנחום', 'רבי ישמעאל בן תנחום'], ['רבי יעקב ברבי אחא', 'רבי יעקב בר אחא'], ['רבי יעקב ברבי אידי', 'רבי יעקב בר אידי'], ['רבי שמעון בן רבי יהודה', 'רבי שמעון בן יהודה'], ['רבי שמעון בן רבי יוסי', 'רבי שמעון בן יוסי'], ['רבי שמעון ברבי אבא', 'רבי שמעון בר אבא'], ['רבי תנחום ברבי חיא', 'רבי תנחום בר חייא'], ['רבי נחמן בריה דרב שמואל בר נחמן', 'רבי נחמן בריה דרבי שמואל בר נחמני'], ['רבי נחמן בריה דרבי שמואל בר נחמן', 'רבי נחמן בריה דרבי שמואל בר נחמני'], ['רבי עוזיאל בריה דרבי חונייה', 'רבי עוזיאל בריה דרבי חוניה'], ['רבי שמואל בן רבי יצחק', 'רבי שמואל בר יצחק'], ['רבי יוסי בן רבי אילעאי', 'רבי יוסי ברבי אלעאי']]:
    DMERGE[_v] = _c
DMERGE['רבי יצחק (בן יוסף) הישראלי'] = 'רבי יצחק (בעל יסוד עולם)'  # סדר הדורות: יסוד עולם הג"מ יצחק בן יוסף הישראלי
DMERGE['רבי טודרוס'] = 'רבי טודרוס הלוי (אבי הרמ"ה)'  # סדר הדורות: ר' טודרוס בר' יהודה הלוי נפטר ד"א תתקפ"ה
DMERGE['רבי יהודה ברבי שמואל הספרדי'] = 'רבי יהודה הלוי'  # סדר הדורות: ר' יהודה בר' שמואל הספרדי בעל הכוזרי
DMERGE['רבי שמואל (אביו של רבי יהודה ברבי שמואל הספרדי)'] = 'רבי שמואל הלוי (אבי רבי יהודה הלוי בעל הכוזרי)'
# סדר הדורות ד"א תתקל"ה: "רבינו קלונימוס הזקן אשר הוליד רבינו שמואל חסיד ... אשר הוליד ... רבינו יהודה חסיד"
DMERGE['רבי קלונימוס (אביו של רבי שמואל חסיד בר קלונימוס הזקן)'] = 'רבי קלונימוס הזקן'
DMERGE['רבנו שמואל החסיד (אביו של רבי יהודה החסיד)'] = 'רבי שמואל חסיד בר קלונימוס הזקן'
# סדר הדורות ה"א שי"ח: מהר"ם פדואה "ובנו ממלא מקומו הג"מ יהודה"
DMERGE['רבי יהודה בהג"מ מאיר מפאדווא'] = 'רבי שמואל יהודה קצנלנבוגן (בן מהר"ם פדואה)'
# סדר הדורות ג"א תתק"פ: "ר' שמעון בן יוחאי ובנו ר"א". ובמשנה "רבי שמעון" סתם הוא רשב"י
DMERGE['רבי שמעון'] = 'רבי שמעון בן יוחאי'
# סדר הדורות: "ר' יוסי בר' אלעזר בר' שמעון בן יוחאי" - אביו רבי אלעזר (המפתח קרא בטעות לסבו "אביו")
DMERGE['רבי שמעון (אביו של רבי יוסי ברבי אלעזר ברבי שמעון)'] = 'רבי אלעזר ברבי שמעון'
# סדר הדורות: "ר' חנינא בר אבהו שלחו אביו לקסרין ללמוד ... המבלי אין קברים בטבריה"
DMERGE['רבי אבהו (אביו של רבי חנינא בן רבי אבהו)'] = 'רבי אבהו'
DMERGE['רבי יוסף ברבי מאיר הלוי אבן מיגאש'] = 'רבי יוסף אבן מיגש'
DMERGE['רבי מאיר (אביו של רבי יוסף ברבי מאיר הלוי אבן מיגאש)'] = 'רבי מאיר אבן מיגש (אביו של הר"י מיגש)'
DMERGE['רבי ניסים גאון'] = 'רבנו נסים גאון'
DMERGE['רבי יצחק גיאות'] = 'רבי יצחק בן גיאות'
DMERGE['רבי שלמה ברבי שמעון בר צמח דוראן'] = 'רבי שלמה (בן הרשב"ץ)'
DMERGE['רבי שמעון (אביו של רבי שלמה ברבי שמעון בר צמח דוראן)'] = 'רשב"ץ'
DMERGE['רבי יהודה מינצי'] = 'רבי יהודה מינץ'
DMERGE['רבי יעקב פאלק'] = 'רבי יעקב פולק'
DMERGE['רבי יצחק ערמאה'] = 'בעל העקידה (רבי יצחק עראמה)'
DMERGE['רבי יוסף טאיטייצק'] = 'מהר"י טיטאצק (רבי יוסף טיטאצק)'
DMERGE["רבי אלי' החסיד"] = 'רבי אליהו החסיד מפריש'
DMERGE['רבי איסריל'] = 'תרומת הדשן (רבי ישראל איסרלן)'
DMERGE['רבי אליעזר מגרמיזא'] = 'הרוקח (רבי אלעזר מגרמייזא)'
DMERGE['רבי ברוך מגרמיזא'] = 'בעל התרומה (רבי ברוך בר יצחק)'
DMERGE['רבי יו"ט'] = 'המגיד משנה'
DMERGE['רבי מביר'] = 'רבי מכיר (בעל אבקת רוכל)'
DMERGE['ריא"ז (רבי יצחק)'] = 'אור זרוע (רבי יצחק מוינה)'
DMERGE['רבי שמחה דוויטרא'] = 'רבנו שמחה מויטרי'
DMERGE['רבי מאיר ברבי שמואל מדומרג'] = 'רבנו מאיר (חתן רש"י)'
DMERGE['רבי יקותיאל'] = 'רבי יקותיאל (אחי רבי אליהו הזקן)'
DMERGE['רבי אליה הזקן'] = 'רבי אליהו הזקן (בעל האזהרות)'
DMERGE['רבי משה כהן אשכנזי'] = 'הרמ"ך (רבי משה הכהן)'
DMERGE['רבי אבדהם הלוי הזקן'] = 'רבי אברהם הלוי הזקן (תלמיד הרמ"ק)'
DMERGE['רבי שמואל (בר ברוך מ"כ) מבונברק'] = 'רבי שמואל מבונברק'
DMERGE['רבי אברהם שפירא'] = 'רבנו אברהם משפירא (בן רבי שמואל החסיד)'
DMERGE['רבי ישראל בהג"מ שכנא'] = 'רבי ישראל (בן רבי שלום שכנא)'
DMERGE['רבי שלמה מיינפלייר'] = 'רבי שלמה ממונפשליר'
# גאונים שנרשמו פעמיים (מסדר הגאונים ומהמפתח לסדר הדורות), אותו שם ואותו אב
DMERGE.update({'מר רב צמח בר מר חיים': 'רב צמח גאון (בר חיים)', 'מר רב צמח במר רב פלטוייה': 'רב צמח גאון (בר פלטוי)',
               'רב פלטויה': 'רב פלטוי גאון', 'מר רב דוראי': 'רב דודאי גאון (בר רב נחמן)', 'רבי סעדיה פיומי': 'רבי סעדיה גאון ברב יוסף',
               'רב מבשר הכהן': 'רב מבשר כהנא גאון', 'מר רב יום טוב': 'רב יום טוב כהנא גאון'})
json.dump({k: v for k, v in DMERGE.items() if k not in _LATE_MERGE}, open('work/dmerge.json', 'w', encoding='utf-8'), ensure_ascii=False)
SOLO_OLD = dict(SOLO)
byn = {}
for k, v in P.items(): byn.setdefault(v['n'], []).append(k)
for old, new_ in DMERGE.items():
    o = [k for k in byn.get(old, [])]; n_ = byn.get(new_, [])
    if old in _LATE_MERGE and (not o or not n_): continue  # דמות שמתווספת רק בסבב האחרון (כשבונים בסיס)
    assert len(o) == 1 and len(n_) == 1, ('merge', old, o, new_, n_)
    o, n_ = o[0], n_[0]
    for k in list(E):
        e = E[k]
        if o not in (e['a'], e['b']): continue
        del E[k]
        e['a'] = n_ if e['a'] == o else e['a']; e['b'] = n_ if e['b'] == o else e['b']
        if e['a'] == e['b']: continue
        k2 = (e['t'], e['a'], e['b'])
        if k2 in E:
            E[k2]['r'].update(e['r']); E[k2]['f'] |= e['f']; E[k2]['n'] = len(E[k2]['r'])
        else: E[k2] = e
        if k in NOTE: NOTE[k2] = NOTE.pop(k)
    if o in SOLO:
        if n_ not in SOLO: SOLO[n_] = SOLO[o]
        del SOLO[o]
    if o in YEAR:
        YEAR.setdefault(n_, YEAR[o]); del YEAR[o]
for k, v in P.items():
    if v['n'].strip() == 'רבי יהודה מפרישי (ד"א תתקל"ה)' and k in SOLO:
        v['n'] = 'רבי יהודה מפרישי בר שמואל' if 'בר שמואל' in SOLO[k][3] else 'רבי יהודה מפרישי בר יצחק'
print('merged duplicates:', len(DMERGE))
# 13ב. אב שנודע רק מצורת השם ("פלוני בר רב יצחק") אינו מעיד שכל הנקראים "בר רב יצחק" אחים.
# כשלאב בשם של מילה אחת (בלי כינוי או שם אב) יש שני בנים או יותר שידועים רק מצורת השם, כל בן מקבל אב משלו.
SPLIT_KEEP = set()
_kids = collections.defaultdict(list); _xkids = collections.Counter()
for k, e in E.items():
    if e['t'] == 'parent':
        if e['f'] <= {'n'}: _kids[e['a']].append(k)
        else: _xkids[e['a']] += 1
n_split = 0
for fa, ks in list(_kids.items()):
    nm = P[fa]['n']
    if fa in SPLIT_KEEP or len(ks) + _xkids[fa] < 2 or '(' in nm or not fa.startswith('C:'): continue
    if len([w for w in nm.split() if w not in ('רבי', 'רב', 'מר', 'רבן')]) != 1: continue
    for k in ks:
        if any((nm, P[k[2]]['n']) == (pa_, DMERGE.get(ch_, ch_)) or (nm, P[k[2]]['n']) == (pa_, ch_) for pa_, ch_ in ALLOW_PAIRS): continue
        e = E.pop(k); ch = e['b']
        st = person('C', nm + ' (אביו של ' + P[ch]['n'] + ')', P[fa]['era'])
        e['a'] = st; E[('parent', st, ch)] = e
        if k in NOTE: NOTE[('parent', st, ch)] = NOTE.pop(k)
        n_split += 1
print('name-only fathers split:', n_split)
# קשרים שהתבררו כשגויים אחרי האיחוד (לפי שמם הסופי)
POST_DROP = [
    # שבות יעקב: חמיו רבי וואלף אבי בעל אליה רבה, ובעל אליה רבה "גיסי" ולא חמיו
    ('inlaw', 'השבות יעקב (רבי יעקב רישר)', 'בעל אליה רבה (רבי אליהו שפירא)'),
    # סדר הדורות, ערך ר' ישמעאל בר יוסי: "הוא בר' יוסי בן חלפתא"; האב הוא רבי יוסי בן רבי חלפתא ולא "רבי יוסי" הכללי
    ('parent', 'רבי יוסי', 'רבי ישמעאל בן רבי יוסי'),
    # סדר הדורות: "ר' יצחק הלבן ... רבי יעקב בנו"; האב הוא ר' יצחק הלבן ולא "רבי יצחק" סתם
    ('parent', 'רבי יצחק (אביו של רבי יעקב ברבי יצחק הלבן)', 'רבי יעקב ברבי יצחק הלבן'),
    # שם אביו של ר' יהודה אבן תבון: בסדר הדורות "בר' שמואל" ובקורא הדורות "בר שאול". המקורות חלוקים, ולכן אין כאן אב משם הכינוי
    ('parent', 'רבי שמואל (אביו של רבי יהודה ברבי שמואל אבן תבון)', 'רבי יהודה בן שאול אבן תבון'),
    # סדר הדורות: "ובגזירת ר' יוסף הנ"ל ... ברח ר' עזריא בנו"
    ('parent', 'רבי יוסף (אביו של רבי עזריה ברבי יוסף הנגיד)', 'רבי עזריה ברבי יוסף הנגיד'),
    # סדר הדורות ה"א קצ"ב: אביו של ר' יוסף בנבנשת הוא דון אברהם בנבנשת
    ('parent', 'רבי אברהם (אביו של רבי יוסף ברבי אברהם בנבנשת)', 'רבי יוסף ברבי אברהם בנבנשת'),
    # סדר הדורות ד"א תתס"ה: אביו של ר' שמואל בר ברוך הוא רבינו ברוך ממגנצא
    ('parent', 'רבי ברוך (אביו של רבי שמואל בר ברוך ממגנצא)', 'רבי שמואל בר ברוך ממגנצא'),
    ('parent', 'רב אידי (אביו של רב שישא בריה דרב אידי)', 'רב שישא בריה דרב אידי'),
    ('parent', 'רבי חלבו (אביו של רבי ברכיה בן רבי חלבו)', 'רבי ברכיה בן רבי חלבו'),
    ('parent', 'רבי יאשיהו (אביו של רבי יוחאי ברבי יאשיה)', 'רבי יוחאי ברבי יאשיה'),
    ('parent', 'רבי סימאי (אביו של רבי מנחם ברבי סימאי)', 'רבי מנחם ברבי סימאי'),
    ('parent', 'רבי שמלאי (אביו של רבי הושעיא בריה דרבי שמלאי)', 'רבי הושעיא בריה דרבי שמלאי'),
    ('parent', 'רב משרשיא (אביו של רב סמא בריה דרב משרשיא)', 'רב סמא בריה דרב משרשיא'),
    ('parent', 'רב חמא (אביו של רבי יודן בריה דרבי חמא)', 'רבי יודן בריה דרבי חמא'),
    ('parent', 'רבי חמא (אביו של רבי יודן בריה דרבי חמא)', 'רבי יודן בריה דרבי חמא'),
    # סדר הדורות, ערך ר' יוסי בר' יהודה: "ופליג על אביו ר' יהודה סתם הוא בר עלאי"; האב הוא רבי יהודה ברבי אלעאי ולא "רבי יהודה" הכללי
    ('parent', 'רבי יהודה', 'רבי יוסה בר רבי יהודה'),
    # סדר הדורות: "רב חנן בריה דרב ברכיה בוצריה"; האב הוא רבי ברכיה בוצריה
    ('parent', 'רבי ברכיה (אביו של חנן בריה דרבי ברכיה)', 'חנן בריה דרבי ברכיה'),
    ('parent', 'אבוה דרב מרי בר רחל', 'רב מרי בר רחל'),
    ('parent', 'רבי יוסי (אביו של רבי שמואל בן רבי יוסי)', 'רבי שמואל בן רבי יוסי'),
    ('parent', 'רבי יצחק (אביו של רבי חייא בריה דרבי יצחק)', 'רבי חייא בריה דרבי יצחק'),
    ('parent', 'רב אידי (אביו של רבי יהושע בריה דרב אידי)', 'רבי יהושע בריה דרב אידי'),
    # סדר הדורות: סתם ר' אלעזר דאמוראים הוא ר' אלעזר בן פדת, תלמיד ר' יוחנן; הקשר עובר לדמות שלו
    ('teacher', 'רבי יוחנן', 'רבי אלעזר'),
    # סדר הדורות: ר' סימון ובניו ר' יהודה ור' יצחק; האבות "ר' סימון" שנרשמו בנפרד לכל בן
    ('parent', 'רבי סמון (אביו של רבי יהודה בר סימון)', 'רבי יהודה בר סימון'),
    ('parent', 'רבי סימון (אביו של רבי יצחק ברבי סימון)', 'רבי יצחק ברבי סימון'),
    ('parent', 'רבי סימון (אביו של רבי יודה ברבי סימון)', 'רבי יהודה בר סימון'),
    # סדר הדורות ד"א תתס"ה מביא בשם היוחסין שר' שמואל מבונברק תלמיד רש"י, ומיד מעיר בשם שם הגדולים שהיה תלמיד ר' שמחה משפירא. המקורות חלוקים, ולכן נשאר רק רבו המוסכם
    ('teacher', 'רש"י', 'רבי שמואל מבונברק'),
    # דברי הימים א ו, כד "ואחיו אסף": אחיו בשבט לוי, ולא אח ממש (להימן ולאסף אבות שונים)
    ('sibling', 'הימן המשורר', 'אסף'),
    # "יהוא בן נמשי" (מלכים א יט, טז) הוא בן בנו של נמשי: "יהוא בן יהושפט בן נמשי" (מלכים ב ט, ב), ולא אחי יהושפט
    ('sibling', 'יהוא', 'יהושפט בן נמשי'),
    # "עזריהו בן צדוק" (מלכים א ד, ב) הוא בן בנו של צדוק: "ואחימעץ הוליד את עזריה" (דברי הימים א ה, לה), ולא אחי אחימעץ
    ('sibling', 'אחימעץ בן צדוק', 'עזריה בן אחימעץ'),
    # "וקיש אבי שאול ונר אבי אבנר בן אביאל" (שמואל א יד, נא): קיש אחי נר אבי אבנר, ולא אחי אבנר
    ('sibling', 'אבנר', 'קיש'),
    # עתליה: בת אחאב (מלכים ב ח, יח; רד"ק) או בת עמרי (גר"א על סדר עולם פרק יז); הקשר לאחאב בספק, ולכן אין לגזור ממנו אחים
    ('sibling', 'אחזיהו בן אחאב', 'עתליה'),
    ('sibling', 'יהורם בן אחאב', 'עתליה'),
]
for t_, a_, b_ in POST_DROP:
    ks = [k for k, e in E.items() if e['t'] == t_ and P[e['a']]['n'] == a_ and P[e['b']]['n'] == b_]
    assert len(ks) <= 1, ('post drop', t_, a_, b_, len(ks))
    if ks: del E[ks[0]]   # אחרי כלל המפרשים (30.12) חלק מהקשרים האלה כבר לא נגזרים
# אב כפול: כשלבן אחד יש כמה אבות שהם אותו שם בשינוי כתיב (אחרי איחוד כתיבי הבן), הם אב אחד
def _fbase(n):
    n = re.sub(r' \(אביו של [^)]*\)$', '', n).strip()
    n = re.sub(r'^רב(י)? ', 'ר ', n)
    for a_, b_ in (('אילעאי', 'אלעאי'), ('אימי', 'אמי'), ('סמון', 'סימון'), ('אייבו', 'איבו'), ('אבון', 'אבין'), ('חונייה', 'חוניה'), ('חנין', 'חנן'), ('הושעיא', 'הושעיה')):
        n = n.replace(a_, b_)
    return n
def _move(o, n_):
    for k in list(E):
        e = E[k]
        if o not in (e['a'], e['b']): continue
        del E[k]
        e['a'] = n_ if e['a'] == o else e['a']; e['b'] = n_ if e['b'] == o else e['b']
        if e['a'] == e['b']: continue
        k2 = (e['t'], e['a'], e['b'])
        if k2 in E:
            E[k2]['r'].update(e['r']); E[k2]['f'] |= e['f']; E[k2]['n'] = len(E[k2]['r'])
        else: E[k2] = e
        if k in NOTE: NOTE[k2] = NOTE.pop(k)
_fa = collections.defaultdict(list)
for k, e in E.items():
    if e['t'] == 'parent': _fa[e['b']].append(e['a'])
n_fmerge = 0
for ch, fs in _fa.items():
    if len(fs) < 2: continue
    grp = collections.defaultdict(list)
    for f_ in fs: grp[_fbase(P[f_]['n'])].append(f_)
    for b_, g_ in grp.items():
        if len(g_) < 2: continue
        main = [x for x in g_ if '(אביו של' not in P[x]['n']]
        if len(main) > 1: continue
        keep = main[0] if main else (sorted(g_, key=lambda x: (P[ch]['n'] not in P[x]['n'], P[x]['n']))[0])
        for x in g_:
            if x != keep and '(אביו של' in P[x]['n']:
                _move(x, keep); n_fmerge += 1
print('duplicate fathers merged:', n_fmerge)
# 14. שמות נוספים וכינויים: מהמפתח לסדר הדורות ("בעל ספר...", "חבר ספר..."), מדמויות שאוחדו, ומי הוא מי בסדר הדורות
def sh_ref(line): return ((ACH_ORDER['SH'], 0, line, 0), SHB, AV.place('SH', line), '#' + str(line), None)
pid_by = {}
for k, v in P.items(): pid_by.setdefault(v['n'], []).append(k)
def one_pid(n, ns=None):
    c = [k for k in pid_by.get(n, []) if (ns is None or k.startswith(ns + ':')) and (k in SOLO or any(k in (e['a'], e['b']) for e in E.values()))]
    assert len(c) == 1, ('aka person', n, c); return c[0]
have_aka = {(a[0], a[1]) for a in AKA}
def add_aka(pid, name, refs, note=None):
    if (pid, name) in have_aka or name == P[pid]['n']: return 0
    have_aka.add((pid, name)); AKA.append((pid, name, refs, note)); return 1
n_aka = 0
STOP = r'(?=\s+(?:[הד]"א|נפטר|מת|ועיין|עיין|ובנו|ואחיו|ותלמיד|תלמיד|חתן|בן|בר|והוא|היה|נולד|ראש|רב|אב"ד|שנת|י"א)\b|[,:.;()]|$)'
BOOKPAT = re.compile(r'(?:בעל|מחבר|חבר) ((?:ה?ס\' |ספר )?[^\s,:.;()]+(?: [^\s,:.;()]+){0,3}?)' + STOP)
for pid, sv in list(SOLO.items()):
    if sv[1] != 'מפתח לסדר הדורות' or re.search(r'\(אביו של|בעל|חבר', P[pid]['n']): continue
    q = sv[3]; line = int(sv[2][1:])
    for m in BOOKPAT.finditer(q):
        raw = m.group(1); b = re.sub(r"^ה?ס' |^ספר ", '', raw).strip()
        b = re.sub(r' חבר ספרו$', '', b); tk = b.split()
        if len(tk) > 2 and tk[-1].startswith('מ'): b = ' '.join(tk[:-1])
        if re.match(r"ה?תוס'|על |ספרו", b): continue
        if len(b) < 2 or b in ('ספרו', 'ספרים', 'ס', 'שו"ת', 'הרבה'): continue
        n_aka += add_aka(pid, 'בעל ' + ('ספר ' + b if b != raw or m.group(0).startswith(('חבר', 'מחבר')) else b), [sh_ref(line)])
for old, new_ in DMERGE.items():
    if '(אביו של' in old or old in dupes_curated.DUP or old not in byn or old in _LATE_MERGE: continue
    o = byn[old][0]; n_ = one_pid(new_)
    if o in SOLO_OLD: n_aka += add_aka(n_, old, [sh_ref(int(SOLO_OLD[o][2][1:]))])
IDS = [  # (דמות, שם נוסף, לשון סדר הדורות, הערה)
    ('עתניאל', 'יעבץ', 'הוא עתניאל הוא יעבץ ומה שמו יהודה אחי שמעון', 'תמורה טז, א. יעבץ נזכר גם כדמות בדברי הימים'),
    ('ברק', 'לפידות', 'וג\' שמות יש לו: ברק, מיכאל, לפידות', 'תנא דבי אליהו פרק ט'),
    ('ברק', 'מיכאל', 'וג\' שמות יש לו: ברק, מיכאל, לפידות', 'תנא דבי אליהו פרק ט'),
    ('שם', 'מלכי צדק', 'שם י"א הוא מלכי צדק', 'יש אומרים'),
    ('מעכה בת אבישלום', 'מיכיהו בת אוריאל', 'ושם אמו מיכיהו בת אוריאל ב\' שמות היו לה', 'דברי הימים ב יג, ב. ורש"י כתב שמעכה היה שם כינוי'),
]
for who, alias, q, note in IDS:
    h = AV.find('SH', q); assert h, ('aka quote', q)
    n_aka += add_aka(one_pid(who, 'T'), alias, [sh_ref(h[0])], note)
# שמות נוספים מרש"י על הש"ס (כלל המפרשים, 30.12)
def git_ref(rel, quote, note=None):
    src = AV.GITKEY[rel]; h = AV.find(src, quote); assert len(h) == 1, ('git aka quote', quote)
    return ((ACH_ORDER[src], 0, h[0], 0), book_id(*AV.SRC[src][:3]), AV.place(src, h[0]), '#' + str(h[0]), note)
_RB = 'אוצריא/תלמוד בבלי/ראשונים/רשי/'
for who, alias, refs in [
    ('אבוה דשמואל', 'אבא בר אבא', [(_RB + 'סדר קדשים/רשי על חולין.txt', 'אבא בר אבא - אבוה דשמואל הוה וחסיד גדול היה'), (_RB + 'סדר נשים/רשי על קידושין.txt', 'אבא בר אבא - אבוה דשמואל הוה')]),
    ('רבי זירא', 'רב זירא', [(_RB + 'סדר נשים/רשי על כתובות.txt', 'הוא רבי זירא הוא רב זירא אלא בבבל מקמי דסליק לארעא דישראל')]),
    ('רבי מאיר', 'רבי מייאשא', [('אוצריא/תלמוד בבלי/ראשונים/רבינו חננאל/סדר מועד/רבינו חננאל על מסכת עירובין.txt', "ור' מייאשא היה שמו ולמה נקרא שמו ר' מאיר")]),
    ('המן', 'ממוכן', [('אוצריא/תלמוד בבלי/אחרונים/חידושי אגדות/סדר מועד/חידושי אגדות על מגילה.txt', 'דהוא ממוכן הוא המן כדאמרינן לעיל')]),
    ('רבי פנחס (רב בפרנקפורט, אחי רבי שמעלקא)', 'ההפלאה', [('אוצריא/שות/אחרונים/שות חתם סופר.txt', 'הפלא"ה ז"ל אשר מימיהם שתיתי')]),
    ('אחזיהו', 'עזריהו בן יהורם', [('אוצריא/תנך/ראשונים/רדק/כתובים/רדק על דברי הימים ב.txt', 'הוא אחזיהו מלך יהודה, ושני שמות היו לו')]),
    ('אחזיהו', 'יהואחז בן יהורם', [('אוצריא/תנך/אחרונים/מצודת דוד/כתובים/מצודת דוד על דברי הימים ב.txt', 'יהואחז. הוא אחזיהו בהפוך אותיות')]),
    ('תקוה', 'תוקהת', [('אוצריא/תנך/ראשונים/רלבג/כתובים/רלבג על דברי הימים ב.txt', 'נקרא שמו בן תקוה בן חרחס והכל אחד אך היו לו שני שמות')]),
    ('חרחס', 'חסרה', [('אוצריא/תנך/ראשונים/רלבג/כתובים/רלבג על דברי הימים ב.txt', 'נקרא שמו בן תקוה בן חרחס והכל אחד אך היו לו שני שמות')]),
    ('מרדכי', 'מרדכי בלשן', [("אוצריא/תנך/ראשונים/ר' סעדיה גאון/כתובים/ר סעדיה גאון על עזרא.txt", 'מרדכי בלשן. שיודע בכל לשון הוא מרדכי היהודי')]),
    ('אצבן', 'אזני', [('אוצריא/תנך/אחרונים/מלבים/תורה/מלבים על במדבר.txt', "לאזני הוא אצבון הנזכר בפ' ויגש")]),
    ('צפיון', 'צפון', [('אוצריא/תנך/ראשונים/קיצור בעל הטורים/תורה/קיצור בעל הטורים על במדבר.txt', 'לצפון הוא צפיון וכתיב צפון')]),
    ('רבי שמעון בר אבא', 'רב שמן בר אבא', [('אוצריא/תלמוד ירושלמי/מפרשים/שיירי קרבן על תלמוד ירושלמי/סדר נשים/שיירי קרבן על תלמוד ירושלמי גיטין.txt', 'דשמעון בר בא בשם ר"י דבסמוך היינו רב שמן בר אבא המוזכר בבבלי')]),
    ('רבי יוחנן', 'בן הנפח', [('אוצריא/תלמוד ירושלמי/מפרשים/קרבן העדה על תלמוד ירושלמי/סדר מועד/קרבן העדה על תלמוד ירושלמי ראש השנה.txt', "בן הנפח. הוא ר' יוחנן")]),
    ('רבי אילא', 'רבי לייא', [('אוצריא/תלמוד ירושלמי/מפרשים/קרבן העדה על תלמוד ירושלמי/סדר מועד/קרבן העדה על תלמוד ירושלמי שבת.txt', "ר' לייא. הוא ר' אילא")]),
    ('רבי אילא', 'רבי לא', [('אוצריא/תלמוד ירושלמי/מפרשים/פני משה על תלמוד ירושלמי/סדר מועד/פני משה על תלמוד ירושלמי מגילה.txt', "אמר ר' לא. זהו ר' אילא היינו טעמא")]),
    ('רבי אפס', 'רבי פס', [('אוצריא/תלמוד ירושלמי/מפרשים/קרבן העדה על תלמוד ירושלמי/סדר מועד/קרבן העדה על תלמוד ירושלמי יומא.txt', "ר' פס. היינו ר' אפס")]),
    ('יהושע בן גמלא', 'בן גמלא', [('אוצריא/תלמוד ירושלמי/מפרשים/קרבן העדה על תלמוד ירושלמי/סדר מועד/קרבן העדה על תלמוד ירושלמי יומא.txt', "אפי' כבן גמלא. הוא יהושע בן גמלא כהן גדול")]),
    ('רבי זירא', 'רבי זעירא', [('אוצריא/תלמוד ירושלמי/מפרשים/מראה הפנים על תלמוד ירושלמי/סדר זרעים/מראה הפנים על תלמוד ירושלמי ברכות.txt', 'והוא בעצמו ר\' זירא בש"ס דילן שעלה מבבל לא"י')]),
    ('רבי אליעזר', 'רבי אליעזר בן הורקנוס', [('אוצריא/תלמוד ירושלמי/מפרשים/קרבן העדה על תלמוד ירושלמי/סדר נשים/קרבן העדה על תלמוד ירושלמי סוטה.txt', 'ר"א הגדול. הוא ר"א בן הורקנוס')]),
    ('רבי אמי', 'רבי אימי', [('אוצריא/תלמוד ירושלמי/מפרשים/מראה הפנים על תלמוד ירושלמי/סדר נזיקין/מראה הפנים על תלמוד ירושלמי בבא בתרא.txt', "דר' אימי דהתם הוא ר' אמי דבגמ' דילן")]),
    ('רב יצחק', 'אבוה דשמואל בר רב יצחק', [('אוצריא/תלמוד ירושלמי/מפרשים/פני משה על תלמוד ירושלמי/סדר זרעים/פני משה על תלמוד ירושלמי חלה.txt', "אבוה דר' שמואל בר רב יצחק והוא רב יצחק גופיה")]),
    ('רבי מנא', 'רבי מני', [('אוצריא/תלמוד ירושלמי/מפרשים/קרבן העדה על תלמוד ירושלמי/סדר מועד/קרבן העדה על תלמוד ירושלמי שבת.txt', "שר' מני בריה דר' יונה הוה")]),
    ('בר איפא', 'חיפה', [('אוצריא/תלמוד ירושלמי/מפרשים/פני משה על תלמוד ירושלמי/סדר נשים/פני משה על תלמוד ירושלמי נדרים.txt', 'אבימי אחוי דחיפה. הוא עיפה הנזכר בבבלי')]),
    ('שלמה', 'ידידיה', [('אוצריא/מדרש/אגדה/מדרש רבה/במדבר רבה.txt', 'שלשה שמות נקראו לו: ידידיה, קהלת ושלמה')]),
    ('שלמה', 'קהלת', [('אוצריא/מדרש/אגדה/מדרש רבה/במדבר רבה.txt', 'שלשה שמות נקראו לו: ידידיה, קהלת ושלמה')]),
    ('שלמה', 'למואל', [('אוצריא/מדרש/אגדה/מדרש רבה/במדבר רבה.txt', 'למה נקרא שלמה למואל, אמר רבי ישמעאל')]),
    ('שרה', 'יסכה', [('אוצריא/מדרש/אגדה/מדרש רבה/מפרשים/מתנות כהונה/מתנות כהונה על בראשית רבה.txt', 'ושנה לעיבורה של יסכה היא שרה')]),
    ('פוטי פרע', 'פוטיפר', [('אוצריא/מדרש/אגדה/מדרש רבה/מפרשים/פירוש מהרזו/פירוש מהרזו על בראשית רבה.txt', 'פוטיפרע הוא פוטיפר שנשא בתו')]),
    ('נמרוד', 'אמרפל', [('אוצריא/מדרש/אגדה/מדרש רבה/מפרשים/עץ יוסף/עץ יוסף על קהלת רבה.txt', 'שאמרפל הוא נמרוד, והרגו אברהם במלחמה')]),
    ('מרדכי', 'פתחיה', [('אוצריא/מדרש/אגדה/מדרש רבה/מפרשים/פירוש מהרזו/פירוש מהרזו על בראשית רבה.txt', 'פתחיה זה מרדכי ולמה נקרא שמו פתחיה')]),
    ('שאול', 'כוש בן ימיני', [('אוצריא/מדרש/אגדה/מדרש רבה/מפרשים/עץ יוסף/עץ יוסף על קהלת רבה.txt', 'על דברי כוש וכוש היינו שאול')]),
    ('יתרו', 'חובב', [('אוצריא/מדרש/אגדה/מדרש רבה/מפרשים/עץ יוסף/עץ יוסף על שמות רבה.txt', 'הם יתר יתרו חובב רעואל חבר פוטיאל קיני')]),
    ('קדמה', 'נודב', [('אוצריא/מדרש/אגדה/מדרש רבה/מפרשים/פירוש מהרזו/פירוש מהרזו על בראשית רבה.txt', 'וא"כ נודב הוא קדמה שיש לו שני שמות')]),
    ('אשבעל', 'איש בשת', [('אוצריא/מדרש/אגדה/סדר עולם רבה/מפרשים/גרא על סדר עולם רבה.txt', 'בדברי הימים הוא נזכר בבני שאול והוא אשבעל')]),
    ('דריוש (בן אחשורוש ואסתר)', 'ארתחשסתא', [('אוצריא/מדרש/אגדה/סדר עולם רבה/מפרשים/מאיר עין על סדר עולם רבה.txt', 'דריוש שנבנה הבית בימיו נקרא בשלשה שמות אלו')]),
    ('בת נקדימון בן גוריון', 'מרים בת נקדימון', [('אוצריא/מדרש/אגדה/מדרש רבה/איכה רבה.txt', 'מעשה במרים בתו של נקדימון, שפסקו לה חכמים חמש מאות דינרי זהב')]),
    ('מרתא בת ביתוס', 'מרים בת ביתוס', [('אוצריא/מדרש/אגדה/מדרש רבה/איכה רבה.txt', 'מעשה במרים בת ביתוס שקדשה יהושע בן גמלא')]),
    ('בלק', 'צור', [('אוצריא/מדרש/אגדה/מדרש רבה/מפרשים/מתנות כהונה/מתנות כהונה על במדבר רבה.txt', 'ובלק אינו נמנה עמהם צור הוא בלק כדאיתא לקמן')]),
    ('יהונתן בן גרשם', 'שבאל בן גרשם', [('אוצריא/מדרש/אגדה/מדרש רבה/מפרשים/עץ יוסף/עץ יוסף על שיר השירים רבה.txt', 'וכי שבואל שמו והלא יהונתן שמו, אלא שנקרא שבואל')]),
    ('משלמיהו בן קרא', 'שלום בן קורא', [('אוצריא/מדרש/אגדה/מדרש רבה/מפרשים/פירוש מהרזו/פירוש מהרזו על ויקרא רבה.txt', 'ושלום הוא משלמיהו בן קורא הנ"ל')]),
]:
    try: _pw = one_pid(who)
    except AssertionError: print('aka skipped (no person yet):', who); continue
    n_aka += add_aka(_pw, alias, [git_ref(r, q) for r, q in refs])
# שמות ירושלמי בלי אל"ף שאוחדו: שם נוסף עם מקור הכלל בסדר הדורות
_hb = AV.find('SH', 'שדרך הירושלמי להשמיט האל"ף'); assert _hb
for _old, _new in [('רבי בא בר זבדא', 'רבי אבא בר זבדא'), ('רבי שמעון בר בא', 'רבי שמעון בר אבא'), ('רבי חייא בר בא', 'רבי חייא בר אבא')]:
    n_aka += add_aka(one_pid(_new), _old, [sh_ref(_hb[0])], 'בירושלמי. סדר הדורות: "דרך הירושלמי להשמיט האל\"ף"')
print('more names (aka):', n_aka)
# תקופה שנקבעה אחרי איחוד השמות: אבי התנא רבי יהודה ברבי אלעאי הוא תנא (סדר הדורות: "אלעאי (הזקן) אביו של ר' יהודה והוא תנא תלמיד ר' אליעזר")
for _k, _v in P.items():
    if _v['n'] == 'רבי אילעאי (אביו של רבי יהודה ברבי אלעאי)': _v['era'] = 'תנאים'
# שמו של הר"ן: רבינו נסים בר ראובן גירונדי (קורא הדורות: "הר"ן ב"ר ראובן בר נסים גירונדי"; סדר הדורות: "רבינו נסים בר ראובן גרונדי").
# במפתח סדר הדורות נדפס "ניסן", ושם זה נשאר רק כשם שבו הוא נזכר שם
_kh = AV.find('KH', 'הר"ן ב"ר ראובן בר נסים גירונדי'); assert _kh
for _k, _v in P.items():
    if _v['n'] == 'הר"ן':
        _v['n'] = 'הר"ן (רבינו נסים בר ראובן גירונדי)'
        add_aka(_k, 'רבינו נסים בר ראובן גרונדי', [sh_ref(AV.find('SH', 'רבינו נסים בר ראובן גרונדי')[0])])
    elif _v['n'] == 'רבי ניסן בעל הדרשות':
        _v['n'] = 'רבי נסים בעל הדרשות'
        add_aka(_k, 'רבי ניסן בעל הדרשות', [sh_ref(AV.find('SH', "ר' ניסן בעל הדרשות")[0])], 'כך נדפס במפתח סדר הדורות')
for _i, (_p, _al, _rs, _nt) in enumerate(AKA):
    if 'ניסן' in _al and P.get(_p, {}).get('n', '').startswith(('הר"ן', 'רבנו נסים גאון')):
        AKA[_i] = (_p, _al, _rs, 'כך נדפס במפתח סדר הדורות, ושמו נסים')
# סדר הדורות: "ר' אברהם הלוי הזקן עיין ד"א רמ"ה, ה"א רע"ו" - השנה שנקראה מהשורה שגויה (ה"א מ"ה); זמנו ה"א רע"ו
for _k, _v in P.items():
    if _v['n'] == 'רבי אברהם הלוי הזקן (תלמיד הרמ"ק)' and _k in YEAR: YEAR[_k] = 5276
# עתליה: "כי בת אחאב היתה לו לאשה" (מלכים ב ח, יח), ורד"ק: "בת עמרי" על שם אבי אביה. הגר"א על סדר עולם (פרק יז): "עתליה בת עמרי היתה אשתו של יהורם"
for _k, _e in E.items():
    if _e['t'] == 'parent' and P[_e['a']]['n'] == 'אחאב' and P[_e['b']]['n'] == 'עתליה':
        _e['f'].add('d'); NOTE[_k] = 'נשאר בספק: במלכים ב ח, יח ובדברי הימים ב כא, ו היא "בת אחאב", ורד"ק כתב ש"בת עמרי" הוא על שם אבי אביה. אבל הגר"א על סדר עולם (פרק יז) כתב: "עתליה בת עמרי היתה אשתו של יהורם"'
# קורא הדורות סותר את עצמו: רבי שמעיה די מדינה "נכדו בן בנו" של מהרשד"ם (דף ע"א), ובמקום אחר "בן מהרשד"ם" (וכן בסדר הדורות)
# ורבי בנימין בר מתתיה: "חתנו של הרב בנימין בר מתתיא" במקום אחד, ו"היה אביו של הרב ר' שמואל אל קלעי" במקום אחר
for _k, _e in E.items():
    _an, _bn = P[_e['a']]['n'], P[_e['b']]['n']
    if _e['t'] == 'parent' and _an.startswith('רשד"ם') and _bn == 'רבי שמעיה די מדינה (בן המהרשד"ם)':
        _e['f'].add('d'); NOTE[_k] = 'נשאר בספק: בקורא הדורות כתוב במקום אחד "והדפיסו נכדו בן בנו ה"ר שמעיה די מדינה", ובמקום אחר "ה"ר שמעיה די מדינה בן מהרשד"ם"'
    if _e['t'] == 'inlaw' and _an == 'רבי בנימין זאב' and _bn == 'רבי שמואל קלעי':
        _e['f'].add('d'); NOTE[_k] = 'נשאר בספק: בקורא הדורות כתוב במקום אחד שרבי שמואל קלעי "היה חתנו של הרב בנימין בר מתתיא", ובמקום אחר "וזה הרב היה אביו של הרב ר\' שמואל אל קלעי"'
for _k, _e in E.items():
    if _e['t'] == 'parent' and P[_e['a']]['n'] == 'רבי יהושע בן לוי' and P[_e['b']]['n'] == 'רבי מיאשא בר בריה דרבי יהושע בן לוי':
        _e['f'].add('d'); NOTE[_k] = 'נשאר בספק: בברכות כג. "אמר רבי מיאשא בריה דרבי יהושע בן לוי", ובכתובות עה. ופה: ובחולין קו: "רבי מיישא בר בריה דרבי יהושע בן לוי", וכן בירושלמי'
# תוספתא זבחים: "ואלעאי תלמידו של רבי אליעזר" (וכן משנה עירובין: "אמר רבי אלעאי, שמעתי מרבי אליעזר"). אבי רבי יהודה נוצר רק בשלב מאוחר, ולכן הקשר נוסף כאן
_src = AV.GITKEY['אוצריא/תוספתא/דפוס וילנא/סדר קדשים/תוספתא זבחים.txt']
_h = AV.find(_src, 'ואלעאי תלמידו של רבי אליעזר לפיכך הוא שונה משנתו'); assert len(_h) == 1
_pa = [k for k, v in P.items() if v['n'] == 'רבי אליעזר' and k in inE]; _pb = [k for k, v in P.items() if v['n'] == 'רבי אילעאי (אביו של רבי יהודה ברבי אלעאי)']
assert len(_pa) == 1 and len(_pb) == 1, (_pa, _pb)
edge('teacher', _pa[0], _pb[0], 'x', [((ACH_ORDER[_src], 0, _h[0], 0), book_id(*AV.SRC[_src][:3]), AV.place(_src, _h[0]), '#' + str(_h[0]), None)])
# רבה בר חנה ורבה בר בר חנה (כלל המפרשים, 30.12): תוספות סנהדרין ה. "רבה בר חנה - גרסינן... והכא משמע דבן אחיו של ר' חייא היה...
# אבל רבה ב"ב חנה דבכולי הש"ס... בן בנו של חנה", ורש"י שם "וחנה - אבוה דרבה". בסדר הדורות: "רב חנא אבוה דרבה בר בר חנא אחיו של ר' חייא"
_RS = 'אוצריא/תלמוד בבלי/ראשונים/רשי/סדר נזיקין/רשי על סנהדרין.txt'; _TS = 'אוצריא/תלמוד בבלי/ראשונים/תוספות/סדר נזיקין/תוספות על סנהדרין.txt'
_live = {x for e in E.values() for x in (e['a'], e['b'])}
_chana = [k for k, v in P.items() if v['n'] == 'רב חנא (אבוה דרבה בר בר חנא)' and k in _live]; _chiya = [k for k, v in P.items() if v['n'] == 'רבי חייא' and k in _live]
_rbbc = [k for k, v in P.items() if v['n'] == 'רבה בר בר חנה' and k in _live]
assert len(_chana) == 1 and len(_chiya) == 1 and len(_rbbc) == 1, (_chana, _chiya, _rbbc)
_rbc = person('R', 'רבה בר חנה (בן אחי רבי חייא)', P[_rbbc[0]]['era'])
edge('parent', _chana[0], _rbc, 'x', [git_ref(_RS, 'וחנה - אבוה דרבה', 'רש"י: חנה אחי רבי חייא הוא אביו של רבה בר חנה')])
edge('uncle', _chiya[0], _rbc, 'x', [git_ref(_TS, "והכא משמע דבן אחיו של ר' חייא היה")])
_nt = 'תוספות (סנהדרין ה.): בן אחיו של רבי חייא הוא רבה בר חנה, ו"רבה ב"ב חנה דבכולי הש"ס... בן בנו של חנה". סדר הדורות: "רב חנא אבוה דרבה בר בר חנא אחיו של ר\' חייא"'
for _k, _e in E.items():
    if _e['b'] == _rbbc[0] and ((_e['t'] == 'parent' and _e['a'] == _chana[0]) or (_e['t'] == 'uncle' and _e['a'] == _chiya[0])):
        _e['f'].add('d'); NOTE[_k] = 'נשאר בספק: ' + _nt
        _r = git_ref(_TS, 'אבל רבה ב"ב חנה דבכולי הש"ס היה בימי ר\' יוחנן ובן בנו של חנה'); _e['r'][(_r[0], _r[1], _r[3])] = _r; _e['n'] = len(_e['r'])
# ---------- output ----------
# קשר אחים או בני זוג שנמצא בשני מקורות בשני הכיוונים: קשר אחד עם כל המקורות
for k in [k for k in list(E) if k[0] in ('sibling', 'spouse')]:
    rk = (k[0], k[2], k[1])
    if k in E and rk in E and k < rk:
        e, r = E[k], E.pop(rk)
        e['f'] |= r['f']; e['r'].update(r['r']); e['n'] = len(e['r'])
# אב שנוסף מצורת השם ואין לו שום קשר (הקשר לבנו לא נמצא בלשון הספר): אין בו מידע, לא מציגים
for pid in [k for k in SOLO if ' (אביו של ' in P[k]['n'] and not any(k in (e['a'], e['b']) for e in E.values())]:
    del SOLO[pid]
used = set(SOLO)
for e in E.values(): used.add(e['a']); used.add(e['b'])
ids = sorted(used, key=lambda x: ({'T': 0, 'M': 0, 'C': 1, 'L': 2, 'F': 2}.get(x[0], 3), P[x]['n']))
IX = {pid: i for i, pid in enumerate(ids)}
ERAS = ['תנ"ך','אנשי כנסת הגדולה והזוגות','תנאים','דור המעבר','אמוראים','סבוראים','גאונים','ראשונים','אחרונים','מחברי זמננו','']
persons = [[P[pid]['n'], ERAS.index(P[pid]['era'] or '') if (P[pid]['era'] or '') in ERAS else len(ERAS) - 1] + ([1] if pid[2:] in WOMEN else []) for pid in ids]
TYPES = ['parent','teacher','quote','sibling','inlaw','uncle','spouse','gilgul','ibbur','nitzotz','shoresh']
edges = []
for e in E.values():
    rs = sorted(e['r'].values(), key=lambda r: r[0])
    flags = ''.join(sorted(e['f']))
    note = NOTE.get((e['t'], e['a'], e['b']))
    cn = CNOTE.get((e['t'], e['a'], e['b']))
    if cn: note = (note + ' · ' + cn) if note else cn
    edges.append([TYPES.index(e['t']), IX[e['a']], IX[e['b']], flags, len(rs), [[r[1], r[2], r[3]] + ([r[4]] if len(r) > 4 and r[4] else []) for r in rs[:80]]] + ([note] if note else []))
aka = []; _AKA_AT = {}
for pid, alias, rs, note in AKA:
    if pid not in IX: continue
    rs = sorted(rs, key=lambda r: r[0])
    row = [IX[pid], alias, [[r[1], r[2], r[3]] + ([r[4]] if len(r) > 4 and r[4] else []) for r in rs]] + ([note] if note else [])
    old = _AKA_AT.get((IX[pid], alias))
    if old is None: _AKA_AT[(IX[pid], alias)] = row; aka.append(row); continue
    for r in row[2]:  # אותו שם נוסף שהגיע משתי דמויות שאוחדו: מקורות יחד, שורה אחת
        if r not in old[2]: old[2].append(r)
    if len(old) < 4 and note: old.append(note)
data = {'v': 1, 'persons': persons, 'eras': ERAS, 'types': TYPES, 'books': BOOKL, 'edges': edges, 'aka': aka,
        'solo': [[IX[pid]] + r for pid, r in SOLO.items()],
        'year': [[IX[pid], y] for pid, y in YEAR.items() if pid in IX]}
# כרטיס מידע: עובדות מפורשות (שנת פטירה, תפקיד, ספר) שנמצאו בחיפוש, כל אחת עם ציטוט שנבדק כאן מול הספר
_IF = {'סדר הדורות.txt': 'SH', 'קורא הדורות.txt': 'KH', 'שם הגדולים, מערכת ספרים.txt': 'SG', 'הגהות שארית ציון.txt': 'SZ', 'הגהות מנחם ציון.txt': 'MZ',
       'קונטרס פליטת ספרים.txt': 'PF', 'שבחי הבעשט.txt': 'SB', 'geonim_harkavy.txt': 'TGH', 'geonim_shaarei.txt': 'TGS', 'geonim_musafia.txt': 'TGM',
       'chayei_moharan.txt': 'CM', 'midbar_kedemot.txt': 'MK', 'ein_zocher.txt': 'EZ', 'devash_lefi.txt': 'DL', 'shivchei_haran.txt': 'SHR', 'שבחי הרן.txt': 'SHR', 'אגרת רב שרירא גאון.txt': 'IRS', 'סדר עולם זוטא.txt': 'SOZ', 'תשובות הגאונים (הרכבי).txt': 'TGH'}
_INFO_SKIP = {'רבו ללמוד ממנו נפטר ה"ב צ"ב',
              # השנה מחושבת ובשורה כתוב ט"ס: לא מספיק מפורש
              'רב חנינא (אביו של רש"ג) גאון בריה דרב מר יהודה גאון מלך בפומבדיתא טבת תרצ"ח ג\' שנים ומחצה, ובת\' רש"ג יוחסין כתב ה\' שנים ט"ס דהרי כתב ומת רנ"ד (ר"ל לשטרות) דהוי ד"א תש"ב'}
# פרטים שסותרים מקור אחר: לא מציגים (רש"י: לפי סדר הדורות נולד ת"ת ונפטר תתס"ה, כלומר ס"ה שנים)
_INFO_DROP = {('רש"י', 'age', 'קורא הדורות.txt'),
              ('רבי יוסף אבן מיגש', 'birth_year', 'סדר הדורות.txt'), ('האר"י', 'age', 'קורא הדורות.txt')}
_INFO_VAL = {('רש"י', 'death_year'): 'ד\'תתס"ה'}
# הערה שמוצגת בכרטיס (במקום הערת העבודה של החיפוש); '' = בלי הערה
_INFO_NOTE = {
    ('רבי יוסף אבן מיגש', 'death_year'): '', ('רבי טודרוס הלוי (בן אחי הרמ"ה)', 'death_year'): '',
    ('רבנו שמשון בר צדוק (בעל התשב"ץ)', 'death_year'): '', ('רבי מנחם בן זרח (בעל צדה לדרך)', 'death_year'): '',
    ('רבן יוחנן בן זכאי', 'death_year'): '', ('רב מנחם גאון (בר רב יוסף)', 'death_year'): '',
    ('רבי אשר הכהן בן ארדוט', 'death_year'): '', ('רבי שלמה הלוי הבחור', 'death_year'): '',
    ('הרי"ף', 'death_year'): 'בסדר הדורות מובא גם שיש אומרים שנפטר ד"א תתפ"ג',
    ('הראב"ד הראשון (רבי אברהם הלוי בן דוד, בעל ספר הקבלה)', 'death_year'): 'נהרג על קידוש ה\'',
    ('רבנו אלחנן (בן ר"י הזקן)', 'death_year'): 'נהרג על קידוש ה\'. במפתח של סדר הדורות כתוב תתקס"ד',
    ('המרדכי (רבי מרדכי בן הלל)', 'death_year'): 'נהרג על קידוש ה\' בנירנברג',
    ('רבי עובדיה ברטנורא', 'death_year'): 'נפטר בארץ ישראל', ('רבי משה בזולי', 'death_year'): 'נפטר בארץ ישראל',
    ('רבי עקיבא', 'death_year'): 'מעשרה הרוגי מלכות. בסדר הדורות מובא גם שיש אומרים שנהרג ג"א תתק"א',
    ('רש"י', 'death_year'): 'בקורא הדורות כתוב שחי ע"ה שנים',
}
_HN = [(400, 'ת'), (300, 'ש'), (200, 'ר'), (100, 'ק'), (90, 'צ'), (80, 'פ'), (70, 'ע'), (60, 'ס'), (50, 'נ'), (40, 'מ'), (30, 'ל'), (20, 'כ'), (10, 'י'), (9, 'ט'), (8, 'ח'), (7, 'ז'), (6, 'ו'), (5, 'ה'), (4, 'ד'), (3, 'ג'), (2, 'ב'), (1, 'א')]
def _heb_num(n):
    t = ''
    for v, c in _HN:
        while n >= v:
            if n in (15, 16): t += 'ט' + ('ו' if n == 15 else 'ז'); n = 0; break
            t += c; n -= v
    return t[:-1] + '"' + t[-1] if len(t) > 1 else t + "'"
def _info_val(kind, v, person=''):
    if (person, kind) in _INFO_VAL: return _INFO_VAL[(person, kind)]
    m = re.match(r'^(\d+)', v)
    if kind == 'age' and m: return _heb_num(int(m.group(1))) + ' שנים'
    return v
def _info_note(person, kind, note):
    if (person, kind) in _INFO_NOTE: return _INFO_NOTE[(person, kind)]
    note = (note or '').split(';')[0].strip()
    return note if re.match(r'^(בשם |מפי |בסדר הדורות במקום אחר|בסדר הדורות מובא גם|בקורא הדורות מובא גם|שם מובאת)', note) else ''
_byname = {}
for _pid in ids: _byname.setdefault(P[_pid]['n'], []).append(_pid)
info, _seen, _miss = [], set(), 0
import glob as _glob
for _f in sorted(_glob.glob('work/cands/out/*.json')):
    _jd = json.load(open(_f, encoding='utf-8'))
    for _x in (_jd.get('info', []) if isinstance(_jd, dict) else []):
        _src = _IF.get(_x['file'])
        if not _src or _x['quote'] in _INFO_SKIP or (_x['person'], _x['kind'], _x['file']) in _INFO_DROP: _miss += 1; continue
        _h = AV.find(_src, _x['quote'])
        _p = _byname.get(_x['person'], [])
        if len(_h) != 1 or len(_p) != 1: _miss += 1; continue
        _k = (_p[0], _x['kind'], _x['value'])
        if _k in _seen: continue
        _seen.add(_k)
        _bid = book_id(*AV.SRC[_src][:3])
        _nt = _info_note(_x['person'], _x['kind'], _x.get('note'))
        info.append([IX[_p[0]], _x['kind'], _info_val(_x['kind'], _x['value'], _x['person']), [_bid, AV.place(_src, _h[0]), '#' + str(_h[0])], AV.norm(_x['quote'])] + ([_nt] if _nt else []))
data['info'] = info
print('info facts:', len(info), 'skipped:', _miss)
import bands; bands.add_bands(data)
json.dump(data, open('work/data.json', 'w'), ensure_ascii=False, separators=(',', ':'))
st = collections.Counter((TYPES[e[0]], e[3]) for e in edges)
print('persons', len(persons), 'edges', len(edges)); print(st)
print('size', os.path.getsize('work/data.json'))
