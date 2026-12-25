import json
# -*- coding: utf-8 -*-
"""בודק כל ציטוט ב-ach_curated מול לשון הספר, ומחשב את המקום לפתיחה באוצריא (מספר שורה) ואת הכיתוב להצגה."""
import re, os
TX = os.environ.get('KD_TEXTS', 'work/texts')
SRC = {
    'SH':  ('סדר הדורות', 'סדר הדורות', 'סדר הדורות', 'סדר הדורות.txt'),
    'KH':  ('קורא הדורות', 'קורא הדורות', 'קורא הדורות', 'קורא הדורות.txt'),
    'IRS': ('אגרת רב שרירא', 'אגרת רב שרירא גאון', 'אגרת רב שרירא גאון', 'אגרת רב שרירא גאון.txt'),
    'SB':  ('שבחי הבעש"ט', 'שבחי הבעש"ט', 'שבחי הבעשט', 'שבחי הבעשט.txt'),
    'SG':  ('שם הגדולים', 'שם הגדולים, מערכת ספרים', 'שם הגדולים, מערכת ספרים', 'שם הגדולים, מערכת ספרים.txt'),
    'MZ':  ('שם הגדולים', 'הגהות מנחם ציון', 'הגהות מנחם ציון', 'הגהות מנחם ציון.txt'),
    'PF':  ('שם הגדולים', 'קונטרס פליטת ספרים', 'קונטרס פליטת ספרים', 'קונטרס פליטת ספרים.txt'),
    'SZ':  ('שם הגדולים', 'הגהות שארית ציון', 'הגהות שארית ציון', 'הגהות שארית ציון.txt'),
    'SO':  ('סדר עולם', 'ברייתא דסדר עולם רבה', 'סדר עולם רבה', 'ברייתא דסדר עולם רבה.txt'),
    'SOZ': ('סדר עולם זוטא', 'סדר עולם זוטא', 'סדר עולם זוטא', 'סדר עולם זוטא.txt'),
    'TGH': ('תשובות הגאונים', 'תשובות הגאונים (הרכבי)', 'תשובות הגאונים (הרכבי)', 'תשובות הגאונים (הרכבי).txt'),
    'TGS': ('תשובות הגאונים', 'תשובות הגאונים (שערי תשובה)', 'תשובות הגאונים (שערי תשובה)', 'תשובות הגאונים (שערי תשובה).txt'),
    'TGM': ('תשובות הגאונים', 'תשובות הגאונים – מוסאפיה', 'תשובות הגאונים מוסאפיה', 'תשובות הגאונים – מוסאפיה.txt'),
    'CM':  ('חיי מוהר"ן', 'חיי מוהרן', 'חיי מוהרן', 'חיי מוהרן.txt'),
    'SHR': ('חיי מוהר"ן', 'שבחי הר"ן', 'שבחי הרן', 'שבחי הרן.txt'),
    'MK':  ('ספרי החיד"א', 'מדבר קדמות', 'מדבר קדמות', 'מדבר קדמות.txt'),
    'EZ':  ('ספרי החיד"א', 'עין זוכר', 'עין זוכר', 'עין זוכר.txt'),
    'DL':  ('ספרי החיד"א', 'דבש לפי', 'דבש לפי', 'דבש לפי.txt'),
    'YY':  ('ילקוט יוסף', 'קיצור שולחן ערוך ילקוט יוסף', 'ילקוט יוסף קיצור שולחן ערוך', 'ילקוט יוסף קיצור שולחן ערוך.txt'),
}
def norm(s):
    s = re.sub(r'<[^>]+>', '', s)
    s = s.replace('״', '"').replace('׳', "'").replace("''", '"')
    return re.sub(r'\s+', ' ', s).strip()
_cache = {}
# ספרים מתוך ספריית אוצריא (גמרא, ירושלמי, מפרשי התנ"ך) שנשלפו לבדיקת ציטוטים: git_sources.json
GIT = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'git_sources.json'), encoding='utf-8')) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'git_sources.json')) else {}
GITKEY = {}
for _p, _v in GIT.items():
    SRC[_v['key']] = tuple(_v['src']); GITKEY[_p] = _v['key']
def lines(src):
    if src not in _cache:
        _cache[src] = open(os.path.join(TX, SRC[src][3]), encoding='utf-8').read().split('\n')
    return _cache[src]
def heb_year(x):
    x = x.replace('"', '')
    return x if len(x) < 2 else x[:-1] + '"' + x[-1]
ORD = ['הראשון','השני','השלישי','הרביעי','החמישי','הששי','השביעי','השמיני','התשיעי','העשירי']
def place(src, i):
    L = lines(src)
    if src == 'SH':
        sec = h4 = None; mil = 0
        for j in range(i, -1, -1):
            t = L[j]
            if t.startswith('<h3>מפתח לסדר הדורות'): return 'מפתח לסדר הדורות'
            if h4 is None:
                m = re.match(r'<h4>פרק (.*?)</h4>', t)
                if m: h4 = m.group(1)
            m2 = re.match(r'<h2>(.*?)</h2>', t)
            if m2: sec = m2.group(1); break
        if sec == 'סדר ימות עולם':
            m = 'ה' if i >= 2010 else 'ד' if i >= 1401 else ''
            return 'ימות עולם, ' + (m + '"א ' if m else '') + heb_year(h4 or '')
        return sec or 'סדר הדורות'
    if src == 'KH':
        n = 0
        for j in range(i + 1):
            if '<b>הפרק</b>' in L[j]: n += 1
        return 'הפרק ' + ORD[n - 1] if 0 < n <= len(ORD) else 'קורא הדורות'
    if src == 'IRS':
        for j in range(i, -1, -1):
            m = re.match(r'<h2>\s*(.*?)\s*</h2>', L[j])
            if m: return 'חלק ' + m.group(1)
        return 'אגרת רב שרירא'
    if src == 'SB':
        for j in range(i, -1, -1):
            m = re.match(r'<h3>(.*?)</h3>', L[j])
            if m: return m.group(1)
            if L[j].startswith('<h2>הקדמה'): return 'הקדמה'
        return 'שבחי הבעש"ט'
    if src == 'SG':
        sec = maa = None
        for j in range(i, -1, -1):
            if sec is None:
                m = re.match(r'<h3>\s*(.*?)\s*</h3>', L[j])
                if m: sec = m.group(1)
            m2 = re.match(r'<h2>\s*(.*?)\s*</h2>', L[j])
            if m2: maa = m2.group(1); break
        return ', '.join(x for x in (maa, sec) if x) or 'שם הגדולים'
    if src in ('MZ', 'PF'):
        sec = maa = None
        for j in range(i, -1, -1):
            if sec is None:
                m = re.match(r'<h3>\s*(.*?)\s*</h3>', L[j])
                if m: sec = m.group(1)
            m2 = re.match(r'<h2>\s*(.*?)\s*</h2>', L[j])
            if m2: maa = m2.group(1); break
        return ', '.join(x for x in (maa, sec) if x) or SRC[src][1]
    if src == 'SZ':
        for j in range(i, -1, -1):
            m = re.match(r'<h2>\s*(.*?)\s*</h2>', L[j])
            if m: return m.group(1)
        return 'הגהות שארית ציון'
    if src == 'SO':
        for j in range(i, -1, -1):
            m = re.match(r'<h2>\s*(.*?)\s*</h2>', L[j])
            if m: return m.group(1).replace('ברייתא דסדר עולם רבה ', '')
        return 'סדר עולם'
    if src == 'SOZ':
        for j in range(i, -1, -1):
            m = re.match(r'<h2>\s*(.*?)\s*</h2>', L[j])
            if m: return m.group(1)
        return 'סדר עולם זוטא'
    if src == 'YY':
        for j in range(i, -1, -1):
            m = re.match(r'<h4>\s*(.*?)\s*</h4>', L[j])
            if m: return m.group(1).replace("''", '"')
        return 'ילקוט יוסף'
def _place_generic(src, i):
    L = lines(src); sec = sub = None
    for j in range(i, -1, -1):
        if sub is None:
            m = re.match(r'<h3>\s*(.*?)\s*</h3>', L[j])
            if m and m.group(1): sub = m.group(1)
        m2 = re.match(r'<h2>\s*(.*?)\s*</h2>', L[j])
        if m2 and m2.group(1): sec = m2.group(1); break
    return ', '.join(x for x in (sec, sub) if x) or SRC[src][1]
_place0 = place
def place(src, i):
    if src in ('TGH', 'TGS', 'TGM', 'CM', 'SHR', 'MK', 'EZ', 'DL') or src.startswith('G'): return _place_generic(src, i)
    return _place0(src, i)
_ncache = {}
def find(src, quote):
    q = norm(quote)
    if src not in _ncache: _ncache[src] = [norm(l) for l in lines(src)]
    return [i for i, l in enumerate(_ncache[src]) if q in l]
