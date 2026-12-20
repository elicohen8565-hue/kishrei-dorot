import sys, json, glob, re, os
sys.path.insert(0, os.path.dirname(__file__))
from norm import norm_words, clean
DL = 'work/texts/dl'
HEB_NUM = None
def gem(n):
    # number -> hebrew numeral
    ones='אבגדהוזחט'; tens='יכלמנסעפצ'; hund='קרשת'
    s=''
    while n>=400: s+='ת'; n-=400
    if n>=100: s+=hund[n//100-1]; n%=100
    if n==15: return s+'טו'
    if n==16: return s+'טז'
    if n>=10: s+=tens[n//10-1]; n%=10
    if n: s+=ones[n-1]
    return s
def he_title(d, fname):
    return d.get('heTitle') or fname
def load(path):
    return json.load(open(path))
def iter_corpus():
    """yields (corpus, book_he, ref_he, ref_open, text_normalized)"""
    for f in sorted(glob.glob(DL+'/Talmud_Bavli_Seder*')):
        d=load(f); bk=d.get('heTitle') or ''
        for i,a in enumerate(d['text']):
            if not a: continue
            daf=gem(i//2+1); am='.' if i%2==0 else ':'
            for s in a:
                yield ('בבלי', bk, f'{bk} {daf}{am}', {'book':bk,'ref':f'{daf}{am}'}, norm_words(s))
    for f in sorted(glob.glob(DL+'/Talmud_Yerushalmi_Seder*')):
        d=load(f); bk=(d.get('heTitle') or '')
        for c,ch in enumerate(d['text']):
            for h,ha in enumerate(ch or []):
                for s in (ha or []):
                    yield ('ירושלמי', bk, f'{bk} פרק {gem(c+1)} הלכה {gem(h+1)}', {'book':bk,'ref':f'פרק {gem(c+1)} הלכה {gem(h+1)}'}, norm_words(s))
    for f in sorted(glob.glob(DL+'/Mishnah_Seder*')):
        d=load(f); bk=(d.get('heTitle') or '')
        for c,ch in enumerate(d['text']):
            for m,s in enumerate(ch or []):
                yield ('משנה', bk, f'{bk} {gem(c+1)}:{gem(m+1)}', {'book':bk,'ref':f'פרק {gem(c+1)} משנה {gem(m+1)}'}, norm_words(s))
    for f in sorted(glob.glob(DL+'/Tosefta_Vilna*')):
        d=load(f); bk=(d.get('heTitle') or '')
        for c,ch in enumerate(d['text']):
            for m,s in enumerate(ch or []):
                yield ('תוספתא', bk, f'{bk} {gem(c+1)}:{gem(m+1)}', {'book':bk,'ref':f'פרק {gem(c+1)} הלכה {gem(m+1)}'}, norm_words(s))

# ---------- Midrash and Zohar ----------
DL2 = 'work/texts/dl2'
MIDRASH_HALAKHA = ['Midrash_Halakhah__Mekhilta DeRabbi Yishmael','Midrash_Halakhah__Mekhilta DeRabbi Shimon Ben Yochai','Midrash_Halakhah__Sifra',
                   'Midrash_Halakhah__Sifrei Bamidbar','Midrash_Halakhah__Sifrei Zuta','Midrash_Halakhah__Sifrei Devarim','Midrash_Halakhah__Midrash Tannaim on Deuteronomy']
ZOHAR = ['Kabbalah_Zohar__Zohar']
MIDRASH_AGGADA = ['Midrash_Aggadah_Midrash Rabbah__Bereshit Rabbah','Midrash_Aggadah_Midrash Rabbah__Vayikra Rabbah','Midrash_Aggadah__Pesikta DeRav Kahana',
                  'Midrash_Aggadah_Midrash Rabbah__Eikhah Rabbah','Midrash_Aggadah_Midrash Rabbah__Shir HaShirim Rabbah','Midrash_Aggadah_Midrash Rabbah__Ruth Rabbah',
                  'Midrash_Aggadah_Midrash Rabbah__Esther Rabbah','Midrash_Aggadah_Midrash Rabbah__Kohelet Rabbah','Midrash_Aggadah__Pirkei DeRabbi Eliezer',
                  'Midrash_Aggadah__Tanna DeBei Eliyahu Rabbah','Midrash_Aggadah__Tanna DeBei Eliyahu Zuta','Midrash_Aggadah__Midrash Tehillim',
                  'Midrash_Aggadah__Midrash Mishlei','Midrash_Aggadah__Midrash Shmuel','Midrash_Aggadah_Midrash Rabbah__Shemot Rabbah',
                  'Midrash_Aggadah_Midrash Rabbah__Bamidbar Rabbah','Midrash_Aggadah_Midrash Rabbah__Devarim Rabbah','Midrash_Aggadah__Midrash Tanchuma',
                  'Midrash_Aggadah__Midrash Tanchuma Buber','Midrash_Aggadah__Pesikta Rabbati','Midrash_Aggadah__Aggadat Bereshit',
                  'Midrash_Aggadah__Mishnat Rabbi Eliezer','Midrash_Aggadah__Seder Olam Zutta']
ABBR = [(re.compile(r'(?<!\S)ר[\'׳] '), 'רבי '), (re.compile(r'ריב"ז|ריב״ז'), 'רבן יוחנן בן זכאי'), (re.compile(r'רשב"י|רשב״י'), 'רבי שמעון בן יוחאי'),
        (re.compile(r'רשב"ג|רשב״ג'), 'רבן שמעון בן גמליאל')]
def _walk(t, node, labels):
    if isinstance(t, str):
        yield labels, t
    elif isinstance(t, list):
        for i, x in enumerate(t):
            if x: yield from _walk(x, None, labels + [gem(i + 1)])
    elif isinstance(t, dict):
        sub = {n.get('enTitle', ''): n for n in (node or {}).get('nodes', [])} if node else {}
        for k, v in t.items():
            n = sub.get(k)
            lab = (n or {}).get('heTitle', '') if n else ''
            if not lab and k: lab = k
            yield from _walk(v, n, labels + ([lab] if lab else []))
def midrash_files():
    order = 0
    for kind, L in (('מדרש', MIDRASH_HALAKHA), ('זוהר', ZOHAR), ('מדרש', MIDRASH_AGGADA)):
        for f in L:
            order += 1
            yield kind, order, DL2 + '/' + f + '.json'
def iter_midrash():
    """yields (corpus, book_he, ref_he, {'book','ref','ord','labels'}, text_normalized); ref = labels of the smallest section that holds a whole passage"""
    for kind, order, path in midrash_files():
        d = load(path); bk = d.get('heTitle') or os.path.basename(path)
        sn = d.get('sectionNames') or []
        keep_all = len(sn) >= 2 and sn[-1] in ('Paragraph', 'Comment', 'Midrash', 'Ot', 'Verse') and sn != ['Paragraph', 'Paragraph']
        for labels, s in _walk(d['text'], d.get('schema'), []):
            labels = [clean(x).strip() for x in labels]
            # the last label of a deep text is a line within a passage: keep the passage as the reference
            lab = labels if keep_all else (labels[:-1] if len(labels) > 1 else labels)
            if kind == 'זוהר': lab = labels[:1]
            for rx, rp in ABBR: s = rx.sub(rp, s)
            ref = ', '.join(x for x in lab if x)
            yield (kind, bk, f'{bk} {ref}', {'book': bk, 'ref': ref, 'ord': order, 'labels': lab}, norm_words(s))
