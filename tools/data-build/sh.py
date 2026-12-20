import sys, os, json, glob, re
sys.path.insert(0, os.path.dirname(__file__))
from norm import clean
from names import take_name
D = 'work/texts/dl'
DOUBT = ['אולי','לא מצאתי','צ"ע','נ"ל','ט"ס','ספק','ונראה','לא ידעתי','י"א','ואמרי לה','ואינו','לא נמצא','וצ"ל','לא ידענא']
PATS = [('teacher_of_entry', r'תלמיד(?:ו של| מובהק ל| מובהק של)?\s+'),
        ('parent_of_entry', r'בנו של\s+|בריה ד'),
        ('sibling', r'אחיו של\s+|אחוה ד'),
        ('entry_parent_of', r'אביו של\s+|אבוה ד'),
        ('entry_teacher_of', r'רבו של\s+|רביה ד'),
        ('entry_fil_of', r'חמיו של\s+|חמוה ד'),
        ('uncle_of_entry', r'בן אחותו של\s+|בר אחתיה ד')]
def toks_of(s):
    s = s.replace("ר' ", 'רבי ').replace("בר' ", 'ברבי ').replace("ר\u05f3 ", 'רבי ')
    s = re.sub(r'[,.:;!?()\[\]{}]', ' | ', s)
    return re.sub(r'\s+', ' ', s).strip().split()
def run():
    d = json.load(open(glob.glob(D+'/*Seder HaDorot*')[0]))
    T = d['text']['Tanaim and Amoraim']
    out = []
    for i, e in enumerate(T):
        s = clean(e[0] if isinstance(e, list) and e else str(e))
        s = re.sub(r'\s+', ' ', s).strip()
        head = s.split(':')[0][:220]
        et = toks_of(head)
        name, j = take_name(et, 0)
        if not name: continue
        raw_entry = ' '.join(head.split()[:6])
        after = ' '.join(et[j:])
        after = re.sub(r'^(\|\s*)+', '', after).strip()
        for kind, pat in PATS:
            for m in re.finditer('^(?:'+pat+')', after.replace('רבי ',"רבי ")):
                rest = toks_of(after[m.end():])
                if pat.endswith('ד') or 'ד' == head[m.end()-1:m.end()]:
                    pass
                nm2, j2 = take_name(rest, 0)
                if not nm2 or nm2 == name: continue
                nx = rest[j2] if j2 < len(rest) else '|'
                okb = nx == '|' or nx[0] == 'ו' or '"' in nx or "'" in nx or nx in ('בזמן','אמר','תני','בשם','והוא','היה','שהיה','הוא','זקנו','ואחיו','ובנו')
                if not okb: continue
                if nm2 in ('רב','רבי') and nx != '|': continue
                # sentence window for doubt
                win = after[: m.end()+70]
                doubt = any(w in win for w in DOUBT)
                out.append({'kind': kind, 'entry': name, 'other': nm2, 'idx': i, 'doubt': doubt, 'head': head[:160]})
    return out
if __name__ == '__main__':
    r = run(); import collections
    print(len(r), collections.Counter((x['kind'], x['doubt']) for x in r))
    for x in r[:60]: print(x['kind'], '|', x['entry'], '|', x['other'], '|', x['doubt'], '|', x['head'][:110])
    json.dump(r, open('work/sh_rel.json','w'), ensure_ascii=False)
