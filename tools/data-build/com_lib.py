"""ראשונים ואחרונים על התנ"ך: מקורות, כינויים, קשרים ואיחוד אנשים. כל ציטוט נבדק מול לשון המפרש בספריית אוצריא."""
import re
import com
# שם בקבצים: (שם לתצוגה, קורפוס, סדר כרונולוגי)
CM = {
    'רשי': ('רש"י', 'ראשונים על התנ"ך', 5.45), 'רשבם': ('רשב"ם', 'ראשונים על התנ"ך', 5.5),
    'אבן עזרא': ('אבן עזרא', 'ראשונים על התנ"ך', 5.55), 'רדק': ('רד"ק', 'ראשונים על התנ"ך', 5.95),
    'רמבן': ('רמב"ן', 'ראשונים על התנ"ך', 6.1), 'דעת זקנים': ('דעת זקנים', 'ראשונים על התנ"ך', 6.15),
    'רלבג': ('רלב"ג', 'ראשונים על התנ"ך', 6.3), 'אברבנאל': ('אברבנאל', 'ראשונים על התנ"ך', 6.6),
    'ספורנו': ('ספורנו', 'ראשונים על התנ"ך', 6.7), 'גור אריה': ('גור אריה', 'אחרונים על התנ"ך', 6.9),
    'אור החיים': ('אור החיים', 'אחרונים על התנ"ך', 7.9), 'מצודת דוד': ('מצודת דוד', 'אחרונים על התנ"ך', 8.2), 'מצודת ציון': ('מצודת ציון', 'אחרונים על התנ"ך', 8.25),
    'מלבים': ('מלבי"ם', 'אחרונים על התנ"ך', 8.7), 'העמק דבר': ('העמק דבר', 'אחרונים על התנ"ך', 8.8),
}
ALT = {'ירמיהו': ['ירמיהו', 'ירמי', 'ירמיה'], 'ישעיהו': ['ישעיהו', 'ישעי', 'ישעיה'], 'תהילים': ['תהילים', 'תהלים']}
def cfile(cm, bk):
    for b in ALT.get(bk, [bk]):
        ps = com.find(cm, b)
        if ps: return ps[0]
    return None
def norm(s):
    s = re.sub(r'[\u0591-\u05C7]', '', s)
    s = s.replace('״', '"').replace('׳', "'").replace('”', '"').replace('“', '"')
    return re.sub(r'\s+', ' ', s).strip()
def ctext(cm, bk, c, v):
    p = cfile(cm, bk); assert p, ('no commentary file', cm, bk)
    return norm(' '.join(com.strip(x) for x in com.load(p).get((c, v), [])))
class S:
    """מקור אחד אצל מפרש: הציטוט חייב להופיע בלשונו על הפסוק"""
    def __init__(self, cm, bk, c, v, quote):
        self.cm, self.bk, self.c, self.v, self.quote = cm, bk, c, v, quote
    def check(self):
        t = ctext(self.cm, self.bk, self.c, self.v)
        assert norm(self.quote) in t, ('quote not found', self.cm, self.bk, self.c, self.v, self.quote)
        return True
class V:
    """פסוק בתנ"ך שהמפרש מסביר; המילים חייבות להופיע בפסוק"""
    def __init__(self, bk, c, v, words):
        self.bk, self.c, self.v, self.words = bk, c, v, words
ALIASES, REFS, ADDS, MERGES = [], [], [], []
DROPS, DOUBTS = [], []
def ALIAS(person, alias, *srcs, note=None): ALIASES.append((person, alias, srcs, note))
def REF(t, a, b, *srcs, note=None): REFS.append((t, a, b, srcs, note))
def ADD(t, a, b, *srcs, note=None, flag='x'): ADDS.append((t, a, b, srcs, note, flag))
def MERGE(keep, drop, *srcs, note=None): MERGES.append((keep, drop, srcs, note))

# כלל המפרשים (30.12): קשר שהמפרשים אומרים שאינו כך יוצא, ומחלוקת בין המפרשים מסומנת בספק
def DROP(t, a, b, *srcs, note=None): DROPS.append((t, a, b, srcs, note))
def DOUBT(t, a, b, *srcs, note=None): DOUBTS.append((t, a, b, srcs, note))
# סבב המפרשים על כל התנ"ך (30.12): אותן פעולות, אבל דמות שלא נמצאה בעץ נרשמת ביומן ולא עוצרת את הבנייה
SOFT = []
def SOFT_OP(op, *args, **kw): SOFT.append((op, args, kw))
