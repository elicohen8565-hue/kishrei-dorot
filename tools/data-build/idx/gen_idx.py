# -*- coding: utf-8 -*-
"""בונה את idx_curated.py מתוך "מפתח לסדר הדורות": דמויות מהגאונים ואילך, עם השנה שבספר, וקשרים מפורשים שבתיאור."""
import json, re, collections, sys
sys.path.insert(0, 'work/tools')
D = json.load(open('work/data.json'))
# דמויות שנוספו מהמפתח עצמו בבנייה קודמת לא נחשבות "קיימות"
FROM_IDX = {x[0] for x in D.get('solo', []) if x[2] == 'מפתח לסדר הדורות'}
ent = json.load(open('work/tools/idx/idx.json'))
HON = r"^(?:ר'|רבי|רב|מר|רבינו|רבנו|ה\"ר|הר\"ר|מהר\"ר|מהר\"?\w*|הרב)\s"
def clean_name(n):
    n = re.sub(r'\s+', ' ', n.replace('״', '"').replace('׳', "'")).strip(' ,.:')
    return n
def core(n):
    n = n.replace('״', '"').replace('׳', "'")
    n = re.sub(r'\(.*?\)', ' ', n)
    n = re.sub(r"(^|\s)(ר'|רבי|רב|מר|רבינו|רבנו|ה\"ר|הר\"ר|מהר\"ר|הרב|הגאון|החסיד)(?=\s)", ' ', n)
    n = re.sub(r"\bבר'|\bברבי\b|\bבר\b|\bבן\b|\bב\"ר\b|\bבהר\"ר\b|\bבה\"ר\b", ' בן ', n)
    n = n.replace('יו"ט', 'יום טוב').replace('"', '').replace("'", '')
    return re.sub(r'\s+', ' ', n).strip()
def era_of(y, desc):
    if y is None: return 'ראשונים' if re.search(r"תוס'|תוספות|בתוס", desc) else None
    if y < 4260: return None
    if y < 4350: return 'סבוראים'
    if y < 4800: return 'גאונים'
    if y < 5250: return 'ראשונים'
    return 'אחרונים'
# קיימים: כל צורות השם
have = collections.defaultdict(set)
for i, p in enumerate(D['persons']):
    if i in FROM_IDX: continue
    have[core(p[0])].add(i)
    for m in re.findall(r'\((.*?)\)', p[0]): have[core(m)].add(i)
for a in D.get('aka', []):
    if a[0] not in FROM_IDX: have[core(a[1])].add(a[0])
ALIAS = {'הרי"ף': ['יצחק אלפסי', 'יצחק בן יעקב אלפסי'], 'הרמב"ם': ['משה בן מימון'], 'הרמב"ן': ['משה בן נחמן'], 'הרשב"א': ['שלמה בן אדרת'],
  'הרא"ש': ['אשר בן יחיאל'], 'הר"ן': ['נסים בן ראובן', 'נסים גירונדי'], 'הרדב"ז': ['דוד בן זמרא'], 'הרמ"א': ['משה איסרליש', 'משה איסרלש'], 'האר"י': ['יצחק לוריא', 'יצחק אשכנזי'],
  'מהר"ם מרוטנבורג': ['מאיר מרוטנבורג', 'מאיר בן ברוך'], 'מהרי"ל': ['יעקב מולין', 'יעקב סגל'], 'מהרי"ק': ['יוסף קולון'], 'ר"י הזקן': ['יצחק בן שמואל', 'יצחק הזקן'],
  'ר"ש משאנץ': ['שמשון משאנץ', 'שמשון בן אברהם'], 'רא"ה': ['אהרן הלוי'], 'ראב"ן': ['אליעזר בן נתן'], 'ראבי"ה': ['אליעזר בן יואל', 'אליעזר בן יואל הלוי'],
  'רד"ק': ['דוד קמחי'], 'ריב"ם': ['יצחק בן מאיר'], 'ריב"ש': ['יצחק בן ששת'], 'ריטב"א': ['יום טוב אשבילי', 'יום טוב בן אברהם'], 'ריצב"א': ['יצחק בן אברהם'],
  'רלב"ג': ['לוי בן גרשום', 'לוי בן גרשון'], 'רמ"ה': ['מאיר הלוי', 'מאיר הלוי אבולעפיה', 'מאיר אבולעפיה'], 'רש"י': ['שלמה יצחקי', 'שלמה בן יצחק'], 'רשב"ם': ['שמואל בן מאיר'],
  'רשב"ץ': ['שמעון בן צמח', 'שמעון בן צמח דוראן'], 'רבנו תם': ['יעקב בן מאיר', 'יעקב תם'], 'המגיד משנה': ['וידאל די טולושא', 'וידאל'], 'נמוקי יוסף': ['יוסף חביבא'],
  'רבנו בחיי': ['בחיי בן אשר', 'בחיי'], 'רבנו יונה': ['יונה גירונדי', 'יונה'], 'רבנו גרשום מאור הגולה': ['גרשום', 'גרשום בן יהודה', 'גרשון מאור הגולה', 'גרשום מאור הגולה'], 'רבנו חננאל': ['חננאל', 'חננאל בן חושיאל'],
  'רבנו נסים גאון': ['נסים בן יעקב', 'נסים'], 'רבנו חושיאל': ['חושיאל'], 'רב האי גאון': ['האי', 'האי בן שרירא'], 'רב שרירא גאון': ['שרירא'], 'רבנו ירוחם': ['ירוחם'],
  'רבנו פרץ הכהן': ['פרץ הכהן'], 'רבנו שמחה מויטרי': ['שמחה מויטרי', 'שמחה'], 'רבנו יחיאל מפריז': ['יחיאל מפריש', 'יחיאל מפריז'], 'רבנו יואל הלוי': ['יואל הלוי']}
for k_, vs in ALIAS.items():
    for i_, p_ in enumerate(D['persons']):
        if p_[0] == k_:
            for v in vs: have[v].add(i_)
for i_, p_ in enumerate(D['persons']):
    if i_ in FROM_IDX: continue
    for t_ in p_[0].replace('(', ' ').replace(')', ' ').split():
        if '"' in t_:
            have[core(t_)].add(i_)
            if t_.startswith('ה'): have[core(t_[1:])].add(i_)
have_fl = set()
for k_ in list(have):
    t_ = k_.split()
    if len(t_) >= 2: have_fl.add(t_[0] + ' ' + t_[-1])
def display(n, desc):
    n = clean_name(n)
    toks = n.split()
    acr = None
    if toks and '"' in toks[0] and len(toks) > 1 and re.match(HON, ' '.join(toks[1:]) + ' '):
        acr, rest = toks[0], ' '.join(toks[1:])
    else: rest = n
    rest = re.sub(r"^ר'\s", 'רבי ', rest); rest = re.sub(r"\sר'\s", ' רבי ', rest); rest = re.sub(r"\sבר'\s", ' ברבי ', rest)
    rest = re.sub(r'^(ה"ר|הר"ר|מהר"ר)\s', 'רבי ', rest)
    return (acr + ' (' + rest + ')') if acr else rest
keep = []
for e in ent:
    n = clean_name(e['name']); d = e['desc']
    if not re.match(HON, n + ' ') and not (('"' in n.split()[0]) and len(n.split()) > 1 and re.match(HON, ' '.join(n.split()[1:]) + ' ')): continue
    era = era_of(e.get('year'), d)
    if not era: continue
    c = core(n)
    if not c or c in have: continue
    # גם בלי שם האב ("יצחק בן יעקב אלפסי" = "יצחק אלפסי"), וגם שם פרטי ושם משפחה
    c2 = re.sub(r' בן \S+', '', c)
    if c2 in have: continue
    t = c.split()
    if len(t) >= 3 and (t[0] + ' ' + t[-1]) in have_fl: continue
    acr = n.split()[0] if '"' in n.split()[0] else None
    if acr and (core(acr) in have or core(acr.lstrip('ה')) in have): continue
    if ' של ' in ' ' + n + ' ' or 'בעל הטורים' in n: continue
    # הפניה לשם אחר ("עיין אלפסי"): אם השם ההוא כבר קיים, זה אותו אדם
    ref = re.search(r"עיין\s+(?!(?:[בגדה]\"א|אלף|שם|לעיל|לקמן))([^\s,.:]+(?:\s[^\s,.:]+)?)", d)
    if ref and (core(ref.group(1)) in have or core(ref.group(1).lstrip('ה')) in have or ref.group(1).split()[0] in ('אלפסי', 'רמב"ן', 'רמב"ם')): continue
    keep.append(dict(e, era=era, disp=display(n, d), core=c))
# שמות כפולים: מוסיפים את השנה
cnt = collections.Counter(k['disp'] for k in keep)
def hy(y):
    G = [(400,'ת'),(300,'ש'),(200,'ר'),(100,'ק'),(90,'צ'),(80,'פ'),(70,'ע'),(60,'ס'),(50,'נ'),(40,'מ'),(30,'ל'),(20,'כ'),(10,'י'),(9,'ט'),(8,'ח'),(7,'ז'),(6,'ו'),(5,'ה'),(4,'ד'),(3,'ג'),(2,'ב'),(1,'א')]
    k, n = divmod(y, 1000); s = ''
    for v, c in G:
        while n >= v: s += c; n -= v
    s = s.replace('יה', 'טו').replace('יו', 'טז')
    return {2: 'ב', 3: 'ג', 4: 'ד', 5: 'ה'}[k] + '"א ' + (s[:-1] + '"' + s[-1] if len(s) > 1 else s + "'")
seen = set()
for k in keep:
    if cnt[k['disp']] > 1:
        k['disp'] = k['disp'] + ' (' + (hy(k['year']) if k.get('year') else 'שורה ' + str(k['line'])) + ')'
    while k['disp'] in seen: k['disp'] += ' '
    seen.add(k['disp'])
print('new figures:', len(keep), collections.Counter(k['era'] for k in keep))
json.dump(keep, open('work/tools/idx/keep.json', 'w'), ensure_ascii=False)

# ---- קשרים מפורשים בתיאור
newc = collections.defaultdict(list)
for k in keep: newc[k['core']].append(k['disp'])
PAT = [('tea_in', r'תלמיד(?:ו של| של|ו)?\s'), ('tea_out', r'רבו של\s'), ('sib', r'אחי(?:ו של)?\s'), ('par_in', r'בנו של\s'),
       ('par_out', r'אביו של\s'), ('inlaw_in', r'חתנו של\s|חתן\s'), ('inlaw_out', r'חמיו של\s')]
STOP = re.compile(r'^(?:[בגדה]"א|אלף|בעל|מחבר|ראש|אב"ד|והוא|ועיין|עיין|ונפטר|מת|נפטר|והיה|היה|בשנת|ע"ש|בתוס|תוס|וחבר|חבר|שחבר|ואחיו|ובנו)$')
def resolve(toks):
    for L in range(min(6, len(toks)), 0, -1):
        nm = ' '.join(toks[:L]); c = core(nm)
        if not c or len(c) < 3: continue
        ex = have.get(c, set()); nw = newc.get(c, [])
        if len(ex) + len(nw) == 1:
            return ('E', next(iter(ex))) if ex else ('N', nw[0]), nm
        if len(ex) + len(nw) > 1: return None, nm
    return None, None
rels = []
for k in keep:
    d = k['desc']
    for kind, pat in PAT:
        for m in re.finditer(r'(?:^|[,.:]\s*|\s)(' + pat + ')', d):
            rest = re.split(r'[,.:;()]', d[m.end():])[0].split()
            toks = []
            for t in rest:
                if STOP.match(t): break
                toks.append(t)
            if not toks: continue
            if kind == 'par_out': continue
            tgt, nm = resolve(toks)
            if not tgt: continue
            # שם של מילה אחת ("ר' ברוך") יכול להיות כל אחד: לא מחברים
            if len(core(nm).split()) < 2 and '"' not in nm: continue
            quote = (k['name'] + ' ' + d)[:0]
            rels.append({'kind': kind, 'me': k['disp'], 'tgt': tgt, 'tname': nm, 'line': k['line'], 'frag': d[max(0, m.start()):m.end() + len(nm) + 1].strip(' ,.:')})
# האב, כשהשם אומר אותו ("רבי משה בן הרא"ש", "רבי יצחק בר' יעקב דלטיש"):
# אב ידוע בראשי תיבות מתחבר אליו; אחרת נוסף "רבי יעקב (אביו של ...)", כמו אצל האמוראים, ומסומן "לפי צורת השם"
STUBS = []
for k in keep:
    n0 = clean_name(k['name'])
    m = re.search(r"\s(?:בן|בר'|ברבי|בר|ב\"ר|בה\"ר|בהר\"ר|בן הר\"ר|בן ה\"ר)\s+(\S+)", n0)
    if not m or re.search(r"\sבן\s+(?:בנו|בתו|אחיו|אחותו)", n0): continue
    y = m.group(1).strip(',.:')
    nxt = n0[m.end():].split()
    if y in ('דון', 'השר'):
        if not nxt or nxt[0] == 'דון': continue
        y = 'דון ' + nxt[0].strip(',.:')
    elif y == 'שם' and nxt and nxt[0] == 'טוב': y = 'שם טוב'
    if len(y) < 2 or y in ('רבי', "ר'", 'רב', 'מר', 'הרב') or re.match(r'^(?:רבי|הרב) בן ', k['disp']) or (nxt and nxt[0] in ('ו',)): continue
    if '"' in y:
        ex = have.get(core(y), set()) | have.get(core(y.lstrip('ה')), set())
        if len(ex) == 1:
            i_ = next(iter(ex))
            if D['eras'][D['persons'][i_][1]] in ('גאונים', 'ראשונים', 'אחרונים'):
                rels.append({'kind': 'par_in', 'me': k['disp'], 'tgt': ('E', i_), 'tname': y, 'line': k['line'], 'frag': n0, 'flag': 'n'})
        continue
    if not re.match(r'^[א-ת]+(?: [א-ת]+)?$', y): continue
    hon = 'רב' if k['disp'].startswith('רב ') or k['disp'].startswith('מר ') else 'רבי'
    stub = (y if y.startswith('דון ') else hon + ' ' + y) + ' (אביו של ' + k['disp'] + ')'
    STUBS.append({'disp': stub, 'era': k['era'], 'line': k['line'], 'year': k.get('year')})
    rels.append({'kind': 'par_in', 'me': k['disp'], 'tgt': ('N', stub), 'tname': y, 'line': k['line'], 'frag': n0, 'flag': 'n'})
print('relations:', len(rels), collections.Counter(r['kind'] for r in rels))
json.dump(rels, open('work/tools/idx/rels.json', 'w'), ensure_ascii=False)

# ---- כתיבת idx_curated.py
sys.path.insert(0, 'work/tools')
import ach_verify as AV
LATE = {'סבוראים', 'גאונים', 'ראשונים', 'אחרונים', 'מחברי זמננו'}
def nrm(x): return AV.norm(x)
members = []
for k in keep:
    full = nrm(AV.lines('SH')[k['line'] - 1])
    q = full[:110]
    if len(full) > 110: q = q[:q.rfind(' ')]
    hits = AV.find('SH', q)
    if not hits or hits[0] != k['line'] - 1: continue
    members.append((k['disp'], k['era'], q, k.get('year')))
for st in STUBS:
    q = nrm(AV.lines('SH')[st['line'] - 1])[:110]
    q = q if len(q) < 110 else q[:q.rfind(' ')]
    members.append((st['disp'], st['era'], q, st.get('year')))
disp_era = {k['disp']: k['era'] for k in keep}
R = []
T = {'tea_in': (1, 'T', 'M'), 'tea_out': (1, 'M', 'T'), 'sib': (3, 'M', 'T'), 'par_in': (0, 'T', 'M'), 'par_out': (0, 'M', 'T'), 'inlaw_in': (4, 'T', 'M'), 'inlaw_out': (4, 'M', 'T')}
for r in rels:
    t, A, B = T[r['kind']]
    if r['tgt'][0] == 'E':
        if D['eras'][D['persons'][r['tgt'][1]][1]] not in LATE: continue
        tn = 'E|' + D['persons'][r['tgt'][1]][0]
    else: tn = r['tgt'][1]
    me = r['me']
    full = nrm(AV.lines('SH')[r['line'] - 1]); fr = nrm(r['frag'])
    if fr not in full: continue
    q = full[:full.find(fr) + len(fr)]
    h = AV.find('SH', q)
    if not h or h[0] != r['line'] - 1: continue
    a, b = (tn if A == 'T' else me), (tn if B == 'T' else me)
    R.append((t, a, b, q, r.get('flag', 'h')))
with open('work/tools/idx_curated.py', 'w', encoding='utf-8') as f:
    f.write('# -*- coding: utf-8 -*-\n"""נוצר אוטומטית מ"מפתח לסדר הדורות" (idx/gen_idx.py). כל דמות עם השורה שלה בספר, וכל קשר עם לשון הספר."""\n')
    f.write('MEMBERS = ' + repr(members) + '\n')
    f.write('REL = ' + repr(R) + '\n')
print('members', len(members), 'rels', len(R))
