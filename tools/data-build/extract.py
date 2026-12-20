import sys, os, json, re, collections
sys.path.insert(0, os.path.dirname(__file__))
from corpus import iter_corpus, iter_midrash
import itertools
from names import take_name, father_of, TITLES
ORDER = {'תנ"ך':1,'משנה':2,'תוספתא':3,'ירושלמי':4,'בבלי':5,'רמב"ם':6,'סדר הדורות':7}
DISP=0
speak = collections.Counter()          # name -> times as speaker
corp_of = collections.defaultdict(collections.Counter)
first_ref = {}
edges = collections.defaultdict(list)   # (type, a, b) -> [refs]
def addref(key, co, ref, o):
    L = edges[key]
    if len(L) < 400: L.append((co, ref, o, DISP))
KIN = {'אבוה':'father','אחוה':'brother','חמוה':'fatherinlaw','חתניה':'soninlaw','רביה':'teacher','תלמידיה':'student'}
for co, bk, ref, o, t in itertools.chain(iter_corpus(), iter_midrash()):
    toks = t.split(); n = len(toks)

    i = 0
    names_at = {}
    k = 0
    while k < n:
        nm, j = take_name(toks, k)
        if nm: names_at[k] = (nm, j); k = j
        else: k += 1
    for k,(nm,j) in names_at.items():
        prev = toks[k-1] if k>0 else ''
        after=' '.join(toks[j:j+14])
        DISP = 1 if ('ואמרי לה' in after or 'איכא דאמרי' in after) else 0
        nxt = toks[j] if j<n else ''
        is_speaker = prev in ('אמר','ואמר','משום','בשם','משמיה','תני','מתיב','איתיביה') or nxt in ('אומר','אמר','בשם','משום')
        if is_speaker:
            speak[nm] += 1; corp_of[nm][co] += 1
            first_ref.setdefault(nm, (co, ref, o))
        # transmission
        if co in ('בבלי',) and prev in ('אמר','ואמר') and nxt=='אמר' and j in names_at:
            nm2 = names_at[j+1][0] if (j+1) in names_at else None
            if nm2: addref(('quotes', nm, nm2), co, ref, o)
        if nxt in ('בשם','משום','משמיה') and (j+1) in names_at:
            nm2 = names_at[j+1][0]
            addref(('quotes', nm, nm2), co, ref, o)
        if nxt in ('אומר','אמר') and j+1<n and toks[j+1]=='משום' and (j+2) in names_at:
            addref(('quotes', nm, names_at[j+2][0]), co, ref, o)
        # kinship words: X אבוה דY  etc.
        if j < n:
            w = toks[j]
            if prev in ('בר','בן','בריה','ברבי'): w=''
            if w in KIN and j+1<n and toks[j+1].startswith('ד'):
                # build name after the ד
                tt = [toks[j+1][1:]] + toks[j+2:j+10]
                nm2, _ = take_name(tt, 0)
                if nm2: addref((KIN[w], nm, nm2), co, ref, o)
            if w=='בר' and j+2<n and toks[j+1]=='אחתיה' and toks[j+2].startswith('ד'):
                tt=[toks[j+2][1:]]+toks[j+3:j+10]; nm2,_=take_name(tt,0)
                if nm2: addref(('nephew', nm, nm2), co, ref, o)
            # X יתיב קמיה דY  / X הוה יתיב קמיה דY
            m = toks[j:j+3]
            for pat in (['יתיב','קמיה'],['הוה','יתיב','קמיה'],['הוה','קאי','קמיה'],['תני','קמיה']):
                if toks[j:j+len(pat)]==pat and j+len(pat)<n and toks[j+len(pat)].startswith('ד'):
                    tt=[toks[j+len(pat)][1:]]+toks[j+len(pat)+1:j+len(pat)+9]; nm2,_=take_name(tt,0)
                    if nm2: addref(('satbefore', nm, nm2), co, ref, o)
        # יתיב X קמיה דY
        if prev=='יתיב' and nxt=='קמיה' and j+1<n and toks[j+1].startswith('ד'):
            tt=[toks[j+1][1:]]+toks[j+2:j+10]; nm2,_=take_name(tt,0)
            if nm2: addref(('satbefore', nm, nm2), co, ref, o)
        # name-form parentage
        f = father_of(nm)
        if f: addref(('nameparent', f, nm), co, ref, o)
        # אבוה דX as a person name
        if toks[k]=='אבוה' and False: pass
    # 'אבוה דשמואל'
    DISP=0
    for k in range(n-1):
        if toks[k]=='אבוה' and toks[k+1].startswith('ד') and (k==0 or toks[k-1] in ('אמר','ואמר','דתני','תני','מתקיף','ליה','הוה','|','לה')):
            tt=[toks[k+1][1:]]+toks[k+2:k+10]; nm2,_=take_name(tt,0)
            if nm2: addref(('father', 'אבוה ד'+nm2.replace(' ',' '), nm2), co, ref, o)
out = {'speak': speak, 'corp': {k:dict(v) for k,v in corp_of.items()}, 'first': first_ref,
       'edges': [[k[0],k[1],k[2],v] for k,v in edges.items()]}
json.dump(out, open('work/extract_raw.json','w'), ensure_ascii=False)
c=collections.Counter(k[0] for k in edges)
print(c, len(speak))
