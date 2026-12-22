import sys, re, json, collections
sys.path.insert(0, '.')
from tv import verse, text, BF
d = json.load(open('work/data.json'))
P = d['persons']; E = d['edges']
names = collections.Counter(p[0] for p in P)
def base(n):
    for sep in (' בן ', ' בת ', ' (', ' אשת ', ' אחות ', ' אבי '): n = n.split(sep)[0]
    return n
bases = collections.defaultdict(list)
for i, p in enumerate(P): bases[base(p[0])].append(i)
par = collections.defaultdict(set)
for e in E:
    if e[0] == 0: par[e[2]].add(e[1])
VERB = re.compile(r'^(ו?ת|ו?י|ו?נ)?(לד|ילד|תלד|ילדת|ילדה|ילדתי|הנה|לך|לי|לו|מאת|על|אחר|נא|היא|הכהן|הצבא|דוד|שאול|יאמר|עוד|איה|ממנו|אחיך|אחיו|אדני|שמו|במחנה|עבדך|איש)$')
J = set('תלד ילד שם ילדת לאברם לך הנה הבכירה ילדה שמו לאברהם אברהם ילדתי יירש אדני לי ליעקב אחיו במחנה לו אחיך לאיש גי היא ממנו האשה אפיח ראיתי דוד הצבא שאול לו בשת היו עוד אבימלך איה יאמר עמשא לי לדוד'.split())
def strip(w):
    for p in ('ו', 'ל', 'ב', 'מ', 'כ'):
        if w.startswith(p) and w[1:] in bases: return w[1:]
    return w
pairs = collections.defaultdict(list)
for bk in BF:
    T = text(bk)
    for c in range(1, len(T) + 1):
        for v in range(1, len(T[c - 1]) + 1):
            s = verse(bk, c, v)
            for m in re.finditer(r'(\S+) בן (\S+)', s):
                x, y = m.group(1), m.group(2)
                if x in J or VERB.match(x): continue
                if re.match(r'^(ה|ל|מ|כ|ב|ו)?(שנ|חד|עשר|שלש|ארבע|חמש|שש|שבע|שמנ|תשע|מאה|אלף|אדם|בקר|חיל|מות|בליעל|נכר|אמת|אמה|זקנ|יומו|לילה|ימיני|הימיני|הישראלית|הכנענית|הנם|סורר|אמו|אמך|נעות|אחי|עבדך|קטן|חכם|אדניך|בעבור|אוני|עמי|לזקניו|האמה|אחר|חמישי|לאדני|לשרה|וברכתיה|וקראת|ויקרא|ותקרא|ותאמר|ותרא|וישם|או|ומורה|ועתה|וירע|ישב|מי|תנה|איש|לישי|מאת|על)$', y): continue
                x = strip(re.sub(r'^ו(?=\S{2,})', '', x) if x[1:] in bases and x[0] == 'ו' else x); y = strip(y)
                pairs[(x, y)].append((bk, c, v))
cat = collections.defaultdict(list)
for (x, y), refs in pairs.items():
    xs, ys = bases.get(x, []), bases.get(y, [])
    if any(j in par[i] for i in xs for j in ys): cat['covered'].append((x, y, refs)); continue
    if x in names and y in names: cat['both_known'].append((x, y, refs))
    elif x in names: cat['child_known'].append((x, y, refs))
    elif y in names: cat['father_known'].append((x, y, refs))
    else: cat['new'].append((x, y, refs))
for k, L in cat.items(): print(k, len(L))
json.dump({k: [[x, y, r] for x, y, r in L] for k, L in cat.items()}, open('/tmp/patr.json', 'w'), ensure_ascii=False)
for k in ('both_known', 'child_known', 'father_known'):
    print('==', k)
    for x, y, r in sorted(cat[k], key=lambda t: t[2][0]):
        print('  %s בן %s | %s' % (x, y, '; '.join('%s %d:%d' % tuple(q) for q in r[:3])))
