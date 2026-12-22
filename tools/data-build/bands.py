# -*- coding: utf-8 -*-
"""
עץ לפי תקופות: כל דמות מקבלת תקופה (רצועה), ושלשלת הקבלה עוברת באמצע.
סדר התקופות לפי מה שביקש: מאדם עד נח, מנח עד אברהם, מאברהם עד דור המדבר, דור המדבר,
ואחר כך לפי סדר מסירת התורה במסכת אבות (א, א) והלאה.

איך נקבעת התקופה של דמות מהתנ"ך: לפי המקום הראשון בסדר הסיפור שבו הקשר שלה כתוב (ספר ופרק).
מי שנזכר רק ברשימות היוחסין שבדברי הימים א, פרקים א עד ט, אין בכתוב זמן מפורש, ולכן הוא ברצועה נפרדת,
מסודר לפי השבט שברשימה שלו. כל ציטוט של כותרת או של שיוך נבדק מול לשון הספר.
"""
import re, os, collections
TX = os.environ.get('KD_TEXTS', 'work/texts')

def _clean(s):
    s = re.sub(r'<[^>]+>', '', s); s = re.sub(r'[\u0591-\u05C7]', '', s)
    s = s.replace('״', '"').replace('׳', "'").replace('\u200d', '')
    return re.sub(r'\s+', ' ', s).strip()
_L = {}
def _lines(f):
    if f not in _L: _L[f] = [_clean(x) for x in open(os.path.join(TX, f), encoding='utf-8').read().split('\n')]
    return _L[f]
def _gem(n):
    out = ''
    for v, c in ((400,'ת'),(300,'ש'),(200,'ר'),(100,'ק'),(90,'צ'),(80,'פ'),(70,'ע'),(60,'ס'),(50,'נ'),(40,'מ'),(30,'ל'),(20,'כ'),(10,'י'),(9,'ט'),(8,'ח'),(7,'ז'),(6,'ו'),(5,'ה'),(4,'ד'),(3,'ג'),(2,'ב'),(1,'א')):
        while n >= v: out += c; n -= v
    return out.replace('יה', 'טו').replace('יו', 'טז')
def _g2i(s):
    v = {'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ל':30,'מ':40,'נ':50,'ס':60,'ע':70,'פ':80,'צ':90,'ק':100,'ר':200,'ש':300,'ת':400}
    return sum(v.get(c, 0) for c in s)

# ---------------------------------------------------------------- מקורות לכותרות הרצועות
def avot(p, m, quote):
    L = _lines('avot.txt'); cur = 0; k = 0
    for i, l in enumerate(L):
        if re.match(r'^פרק ', l): cur += 1; continue
        if cur == p and l.startswith('(' + _gem(m) + ')'):
            assert quote in l, ('avot', p, m, quote)
            return ('משנה', 'אבות', f'{_gem(p)}, {_gem(m)}', f'פרק {_gem(p)} משנה {_gem(m)}', quote)
    raise AssertionError(('avot not found', p, m))
def rambam(quote):
    L = _lines('mesira.txt')
    hits = [i for i, l in enumerate(L) if quote in l]
    assert len(hits) == 1, ('rambam', quote, hits)
    i = hits[0]
    return ('רמב"ם', 'הקדמת הרמב"ם למשנה תורה', 'פסקה ' + _gem(i - 1), '#' + str(i), quote)
def irs(quote):
    L = _lines('אגרת רב שרירא גאון.txt')
    hits = [i for i, l in enumerate(L) if quote in l]
    assert hits, ('irs', quote)
    i = hits[0]; part = ''
    for j in range(i, -1, -1):
        m = re.match(r'^\s*(?:<h2>)?\s*(.*?)\s*$', L[j])
    raw = open(os.path.join(TX, 'אגרת רב שרירא גאון.txt'), encoding='utf-8').read().split('\n')
    for j in range(i, -1, -1):
        m = re.match(r'<h2>\s*(.*?)\s*</h2>', raw[j])
        if m: part = 'חלק ' + m.group(1); break
    return ('אגרת רב שרירא', 'אגרת רב שרירא גאון', part or 'אגרת רב שרירא', '#' + str(i), quote)

AV11 = 'משה קבל תורה מסיני, ומסרה ליהושע, ויהושע לזקנים, וזקנים לנביאים, ונביאים מסרוה לאנשי כנסת הגדולה'
# (מזהה, שם, הסבר קצר, [מקורות])
BANDS = [
    ('adam',    'מאדם עד נח', 'עשרה דורות', [avot(5, 2, 'עשרה דורות מאדם ועד נח')]),
    ('noach',   'מנח עד אברהם', 'עשרה דורות', [avot(5, 2, 'עשרה דורות מנח ועד אברהם')]),
    ('avot',    'מאברהם עד דור המדבר', 'האבות, השבטים וירידת מצרים', []),
    ('midbar',  'משה רבנו ודור המדבר', 'מיציאת מצרים עד סוף התורה', [avot(1, 1, 'משה קבל תורה מסיני')]),
    ('yehoshua','יהושע', 'כיבוש הארץ', [avot(1, 1, 'ומסרה ליהושע')]),
    ('zekenim', 'הזקנים והשופטים', 'מאחרי יהושע עד ימי עלי', [avot(1, 1, 'ויהושע לזקנים'), rambam('וזקנים רבים קבלו מיהושוע, וקבל עלי מן הזקנים ומפינחס')]),
    ('nevi1',   'הנביאים: שמואל, שאול, דוד ושלמה', 'מבקשת המלך עד פילוג הממלכה', [avot(1, 1, 'וזקנים לנביאים'), rambam('ושמואל קבל מעלי ובית דינו')]),
    ('nevi2',   'הנביאים: מלכי יהודה וישראל', 'מפילוג הממלכה עד החורבן', [avot(1, 1, 'וזקנים לנביאים')]),
    ('galut',   'חורבן הבית וגלות בבל', 'גדליה, הגולה, ימי דניאל ואסתר', []),
    ('knesset', 'אנשי כנסת הגדולה', 'שיבת ציון ובית שני', [avot(1, 1, 'ונביאים מסרוה לאנשי כנסת הגדולה'), avot(1, 2, 'שמעון הצדיק היה משירי כנסת הגדולה'),
                 rambam('בית דינו שלעזרא, הם הנקראין אנשי כנסת הגדולה')]),
    ('zugot',   'הזוגות', 'חמשה זוגות, עד הלל ושמאי', [avot(1, 4, 'יוסי בן יועזר איש צרדה ויוסי בן יוחנן איש ירושלים קבלו מהם')]),
    ('tannaim', 'התנאים', 'חכמי המשנה', [avot(2, 8, 'רבן יוחנן בן זכאי קבל מהלל ומשמאי'), rambam('רבנו הקדוש חבר המשנה')]),
    ('maavar',  'דור המעבר', 'בית דינו של רבנו הקדוש', [rambam('ואלו הם גדולי החכמים שהיו בבית דינו שלרבנו הקדוש וקבלו ממנו')]),
    ('amoraim', 'האמוראים', 'חכמי התלמוד', [rambam('רבינא ורב אשי, הם סוף חכמי התלמוד')]),
    ('savoraim','הסבוראים', 'אחרי חתימת התלמוד', [irs('ואיקרו הני (רבואתא) רבנן סבוראי')]),
    ('geonim',  'הגאונים', 'ראשי הישיבות בבבל', [rambam('כל החכמים שעמדו אחר חבור התלמוד ובנו בו, ויצא להם שם בחכמתם – הם הנקראים גאונים')]),
    ('rishonim','הראשונים', '', []),
    ('acharonim','האחרונים', '', []),
    ('zmanenu', 'מחברי זמננו', '', []),
    ('yuchsin', 'ביוחסין שבדברי הימים', 'אין בכתוב זמן מפורש', []),
    ('chazal',  'חכמי התלמוד והמדרש', 'בלי תקופה מפורשת', []),
]
BI = {b[0]: i for i, b in enumerate(BANDS)}

# ---------------------------------------------------------------- התנ"ך: ספר ופרק -> רצועה
LATE = {'ישעיהו': 'nevi2', 'ירמיהו': 'nevi2', 'הושע': 'nevi2', 'יואל': 'nevi2', 'עמוס': 'nevi2', 'עובדיה': 'nevi2', 'יונה': 'nevi2',
        'מיכה': 'nevi2', 'נחום': 'nevi2', 'חבקוק': 'nevi2', 'צפניה': 'nevi2', 'יחזקאל': 'galut', 'דניאל': 'galut', 'אסתר': 'galut', 'איכה': 'galut',
        'עזרא': 'knesset', 'נחמיה': 'knesset', 'חגי': 'knesset', 'זכריה': 'knesset', 'מלאכי': 'knesset', 'רות': 'zekenim', 'שופטים': 'zekenim',
        'יהושע': 'yehoshua', 'ויקרא': 'midbar', 'במדבר': 'midbar', 'דברים': 'midbar'}
def tan_band(bk, c, v):
    if bk == 'בראשית':
        if c <= 5: return 'adam'
        if c < 11 or (c == 11 and v <= 26): return 'noach'
        return 'avot'
    if bk == 'שמות': return 'avot' if c == 1 else 'midbar'
    if bk == 'שמואל א': return 'zekenim' if c <= 7 else 'nevi1'
    if bk == 'שמואל ב': return 'nevi1'
    if bk == 'מלכים א': return 'nevi1' if c <= 11 else 'nevi2'
    if bk == 'מלכים ב': return 'galut' if (c == 25 and v >= 22) else 'nevi2'
    if bk == 'דברי הימים א': return None if c <= 9 else 'nevi1'
    if bk == 'דברי הימים ב': return 'nevi1' if c <= 9 else ('galut' if c == 36 and v >= 22 else 'nevi2')
    if bk == 'ירמיהו' and c >= 40: return 'galut'
    return LATE.get(bk)
def dh_tribe(c, v):
    """השבט שברשימת היוחסין, לפי פרק ופסוק בדברי הימים א"""
    if c == 1: return 'מאדם עד בני עשו'
    if c in (2, 3) or (c == 4 and v <= 23): return 'יהודה'
    if c == 4: return 'שמעון'
    if c == 5 and v <= 10: return 'ראובן'
    if c == 5 and v <= 22: return 'גד'
    if c == 5 and v <= 26: return 'חצי שבט מנשה'
    if c in (5, 6): return 'לוי'
    if c == 7 and v <= 5: return 'יששכר'
    if c == 7 and v <= 12: return 'בנימין'
    if c == 7 and v == 13: return 'נפתלי'
    if c == 7 and v <= 19: return 'מנשה'
    if c == 7 and v <= 29: return 'אפרים'
    if c == 7: return 'אשר'
    if c == 8: return 'בנימין'
    if c == 9: return 'יושבי ירושלים'
    return 'שאר'
TRIBES = ['מאדם עד בני עשו', 'ראובן', 'שמעון', 'לוי', 'יהודה', 'יששכר', 'גד', 'נפתלי', 'מנשה', 'חצי שבט מנשה', 'אפרים', 'בנימין', 'אשר', 'יושבי ירושלים', 'בספרי הכתובים', 'שאר']

# ---------------------------------------------------------------- שלשלת הקבלה (העמוד שבאמצע)
# לפני משה: עשרה הדורות שבמשנה, ובני אברהם עד משה (שמות ו). ממשה ואילך: ארבעים הדורות שמונה הרמב"ם, מלמטה למעלה.
SPINE = [
    ('adam', ['אדם']), ('adam', ['שת']), ('adam', ['אנוש']), ('adam', ['קינן']), ('adam', ['מהללאל']), ('adam', ['ירד']), ('adam', ['חנוך']),
    ('adam', ['מתושלח']), ('adam', ['למך']), ('adam', ['נח']),
    ('noach', ['שם']), ('noach', ['ארפכשד']), ('noach', ['שלח']), ('noach', ['עבר']), ('noach', ['פלג']), ('noach', ['רעו']), ('noach', ['שרוג']),
    ('noach', ['נחור']), ('noach', ['תרח']),
    ('avot', ['אברהם']), ('avot', ['יצחק']), ('avot', ['יעקב']), ('avot', ['לוי']), ('avot', ['קהת']), ('avot', ['עמרם']),
    ('midbar', ['משה']), ('yehoshua', ['יהושע']), ('zekenim', ['פינחס']), ('zekenim', ['עלי']),
    ('nevi1', ['שמואל הנביא']), ('nevi1', ['דוד']), ('nevi1', ['אחיה השילוני']),
    ('nevi2', ['אליהו']), ('nevi2', ['אלישע']), ('nevi2', ['יהוידע הכהן']), ('nevi2', ['זכריה בן יהוידע']), ('nevi2', ['הושע הנביא']), ('nevi2', ['עמוס']),
    ('nevi2', ['ישעיה']), ('nevi2', ['מיכה']), ('nevi2', ['יואל']), ('nevi2', ['נחום הנביא']), ('nevi2', ['חבקוק']), ('nevi2', ['צפניה']), ('nevi2', ['ירמיה']),
    ('nevi2', ['ברוך בן נריה']),
    ('knesset', ['עזרא']), ('knesset', ['שמעון הצדיק']), ('knesset', ['אנטיגנוס איש סוכו']),
    ('zugot', ['יוסי בן יועזר', 'יוסי בן יוחנן']), ('zugot', ['יהושע בן פרחיה', 'נתאי הארבלי']), ('zugot', ['יהודה בן טבאי', 'שמעון בן שטח']),
    ('zugot', ['שמעיה', 'אבטליון']), ('zugot', ['הלל', 'שמאי']),
    ('tannaim', ['רבן שמעון בן הלל']), ('tannaim', ['רבן גמליאל הזקן']), ('tannaim', ['רבן שמעון בן גמליאל הזקן']), ('tannaim', ['רבן גמליאל דיבנה']),
    ('tannaim', ['רבן שמעון בן גמליאל']), ('tannaim', ['רבי יהודה הנשיא']),
    ('amoraim', ['רבי יוחנן', 'רב', 'שמואל']), ('amoraim', ['רב הונא']), ('amoraim', ['רבה']), ('amoraim', ['רבא']), ('amoraim', ['רב אשי']),
]
SPINE_SRC = {
    'adam': avot(5, 2, 'עשרה דורות מאדם ועד נח'),
    'noach': avot(5, 2, 'עשרה דורות מנח ועד אברהם'),
    'midbar': rambam('נמצא מרב אשי עד משה רבנו – ארבעים איש'),
}
# שיוך מפורש, כשהמקום הראשון בכתוב אינו מראה את התקופה שבה הוא בשלשלת (עם הטעם)
FORCE = {
    'שם': ('noach', ''), 'חם': ('noach', ''), 'יפת': ('noach', ''),
    'אברהם': ('avot', ''), 'הרן': ('avot', ''), 'נחור בן תרח': ('avot', ''),
    'פינחס': ('zekenim', 'ברשימת הרמב"ם הוא אחרי יהושע, ועלי קבל ממנו'),
    'עלי': ('zekenim', ''),
    'שמואל הנביא': ('nevi1', ''),
    'אחיה השילוני': ('nevi1', ''),
    'אליהו': ('nevi2', ''), 'אלישע': ('nevi2', ''), 'יהוידע הכהן': ('nevi2', ''), 'זכריה בן יהוידע': ('nevi2', ''), 'הושע הנביא': ('nevi2', ''),
    'עמוס': ('nevi2', ''), 'ישעיה': ('nevi2', ''), 'מיכה': ('nevi2', ''), 'יואל': ('nevi2', ''), 'נחום הנביא': ('nevi2', ''), 'חבקוק': ('nevi2', ''),
    'צפניה': ('nevi2', ''), 'ירמיה': ('nevi2', ''), 'ברוך בן נריה': ('nevi2', ''), 'אמוץ': ('nevi2', ''), 'אוריה הכהן': ('nevi2', ''),
    'עזרא': ('knesset', ''), 'זרבבל': ('knesset', ''), 'נחמיה': ('knesset', ''), 'זכריה הנביא': ('knesset', ''),
    'מרדכי': ('knesset', 'הרמב"ם מונה אותו בבית דינו של עזרא, הם אנשי כנסת הגדולה'),
    'יעל': ('zekenim', ''),
}
KNESSET_NOTE = rambam('והם חגי זכריה ומלאכי, ודניאל חנניה מישאל ועזריה, ונחמיה בן חכליה, ומרדכי, וזרבבל')
ZUGOT = {'יוסי בן יועזר', 'יוסי בן יוחנן', 'יהושע בן פרחיה', 'נתאי הארבלי', 'יהודה בן טבאי', 'שמעון בן שטח', 'שמעיה', 'אבטליון', 'הלל', 'שמאי'}
ERA2BAND = {'תנאים': 'tannaim', 'דור המעבר': 'maavar', 'אמוראים': 'amoraim', 'סבוראים': 'savoraim', 'גאונים': 'geonim', 'ראשונים': 'rishonim',
            'אחרונים': 'acharonim', 'מחברי זמננו': 'zmanenu'}

def add_bands(data):
    P, E, T, B = data['persons'], data['eras'], data['types'], data['books']
    TP = {t: i for i, t in enumerate(T)}
    name2i = {p[0]: i for i, p in enumerate(P)}
    era = [E[p[1]] for p in P]
    band = [None] * len(P); how = [0] * len(P); sub = [None] * len(P); note = {}
    def bookof(b):
        if b['c'] == 'תנ"ך': return b['n']
        if b['c'] in ('ראשונים על התנ"ך', 'אחרונים על התנ"ך') and ' על ' in b['n']: return b['n'].split(' על ', 1)[1]
        return None
    order = list(BI)
    best = {}; dh = {}; ket = set()
    for e in data['edges']:
        for s in e[5]:
            bk = bookof(B[s[0]])
            if not bk: continue
            m = re.match(r'([א-ת]+),\s*([א-ת]+)', s[1].replace('"', '').replace("'", ''))
            if not m: continue
            c, v = _g2i(m.group(1)), _g2i(m.group(2))
            b = tan_band(bk, c, v)
            for i in (e[1], e[2]):
                if era[i] != 'תנ"ך': continue
                if b is not None:
                    if i not in best or BI[b] < BI[best[i]]: best[i] = b
                elif bk == 'דברי הימים א':
                    t = dh_tribe(c, v)
                    if i not in dh or (c, v) < dh[i][0]: dh[i] = ((c, v), t)
            if bk in ('משלי', 'איוב', 'תהלים', 'קהלת', 'שיר השירים'):
                for i in (e[1], e[2]):
                    if era[i] == 'תנ"ך': ket.add(i)
    for i, b in best.items(): band[i] = BI[b]
    # אחים ובני זוג באותה תקופה (בן זוג: ודאי; אח: משוער)
    for _ in range(3):
        for e in sorted(data['edges'], key=lambda e: T[e[0]] != 'spouse'):
            if T[e[0]] not in ('sibling', 'spouse'): continue
            a, b = e[1], e[2]
            for x, y in ((a, b), (b, a)):
                if band[x] is not None and band[y] is None and era[y] == 'תנ"ך':
                    # אשה שהמקור אומר שהיא אשת פלוני: התקופה שלה היא של בעלה, בלי ספק. אח או אחות: משוער
                    band[y] = band[x]; how[y] = 0 if T[e[0]] == 'spouse' else 1
    # שיוך מפורש
    for nm, (b, why) in FORCE.items():
        i = name2i.get(nm)
        if i is None: continue
        band[i] = BI[b]; how[i] = 0
        if why: note[i] = why
    for nm in ('זרבבל', 'נחמיה', 'מרדכי', 'זכריה הנביא', 'עזריה'):
        pass
    # שאר התנ"ך: יוחסין
    for i in range(len(P)):
        if era[i] == 'תנ"ך' and band[i] is None:
            band[i] = BI['yuchsin']
            sub[i] = dh[i][1] if i in dh else ('בספרי הכתובים' if i in ket else 'שאר')
    # חז"ל ואילך
    for i in range(len(P)):
        if band[i] is not None: continue
        nm = P[i][0]
        if era[i] == 'אנשי כנסת הגדולה והזוגות': band[i] = BI['zugot' if nm in ZUGOT else 'knesset']
        elif era[i] in ERA2BAND: band[i] = BI[ERA2BAND[era[i]]]
    # חכם בלי תקופה: בנו או תלמידו של אמורא הוא אמורא (משוער)
    for _ in range(3):
        for e in data['edges']:
            t = T[e[0]]
            if t not in ('parent', 'teacher'): continue
            a, b = e[1], e[2]
            if band[b] is None and era[b] == '' and band[a] == BI['amoraim']:
                band[b] = BI['amoraim']; how[b] = 2
    for i in range(len(P)):
        if band[i] is None: band[i] = BI['chazal']
    # השלשלת
    spine = []
    for b, names in SPINE:
        ids = [name2i[n] for n in names if n in name2i]
        missing = [n for n in names if n not in name2i]
        assert not missing, ('spine missing', missing)
        for i in ids:
            band[i] = BI[b]; how[i] = 0
        spine.append([BI[b], ids])
    def bref(s):
        c, n, disp, op, q = s
        bid = next((k for k, x in enumerate(B) if x['c'] == c and x['n'] == n), None)
        if bid is None:
            q2 = {'משנה אבות': 'משנה אבות'}
            raise AssertionError(('book not in data', c, n))
        return [bid, disp, op, q]
    data['bands'] = [[b[1], b[2], [bref(s) for s in b[3]]] for b in BANDS]
    data['band'] = band
    data['bandHow'] = how
    data['bandSub'] = [TRIBES.index(s) if s is not None else -1 for s in sub]
    data['tribes'] = TRIBES
    data['spine'] = spine
    data['spineSrc'] = {str(BI[k]): bref(v) for k, v in SPINE_SRC.items()}
    data['bandNote'] = [[i, w] for i, w in note.items()]
    data['knessetSrc'] = bref(KNESSET_NOTE)
    return data

if __name__ == '__main__':
    import json, sys
    d = json.load(open('work/data.json'))
    add_bands(d)
    c = collections.Counter(BANDS[b][1] for b in d['band'])
    for b in BANDS: print(b[1], c[b[1]])
    print('inferred', collections.Counter(d['bandHow']))
    print(collections.Counter(d['tribes'][s] for s in d['bandSub'] if s >= 0))
    if '-w' in sys.argv: json.dump(d, open('work/data.json', 'w'), ensure_ascii=False, separators=(',', ':'))
