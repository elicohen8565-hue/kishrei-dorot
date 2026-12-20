import sys, re, collections, json
import com
from tv import verse, text
from tan_full import R
OTZ = {'ישעיה':'ישעיהו','ירמיה':'ירמיהו'}
TORAH = {'בראשית','שמות','ויקרא','במדבר','דברים'}
CM_T = ['רשי','רמבן','אבן עזרא','רשבם','ספורנו','אור החיים','דעת זקנים','גור אריה','העמק דבר']
CM_N = ['רשי','רדק','רלבג','אבן עזרא','מצודת דוד','מלבים','אברבנאל']
ALT = {'ירמיהו':['ירמיהו','ירמי','ירמיה'],'ישעיהו':['ישעיהו','ישעי','ישעיה'],'דברי הימים א':['דברי הימים א'],'מלכים א':['מלכים א'],'תהילים':['תהילים','תהלים']}
def cfile(cm, bk):
    for b in ALT.get(bk,[bk]):
        ps = com.find(cm, b)
        if ps: return ps[0]
    # רלבג without "על"
    for p in com.files():
        if '/'+cm+'/' in p:
            base = p.rsplit('/',1)[1][:-4].replace('׳','')
            if base in (cm+' '+bk,): return p
    return None
verses = set()
for t,a,b,bk,c,v,*_ in R: verses.add((OTZ.get(bk,bk),c,v))
GEN = [('בראשית',[4,5,10,11,22,25,29,30,35,36,46]),('שמות',[6]),('במדבר',[1,3,13,26,34]),('רות',[4]),('דברי הימים א',list(range(1,10)))]
for bk,chs in GEN:
    for c in chs:
        for v in range(1,len(text(bk)[c-1])+1): verses.add((bk,c,v))
SIG = re.compile(r'(הוא |היא |זהו|זהו |זה הוא|שני שמות|שתי שמות|נקרא|נקראת|נקרא גם|בנו של|בתו של|בן בנו|אחיו של|אחי |אחות|אשת |אשתו|חותנו|חמיו|חתנו|אבי |אביו|אמו|בני בניו|בן |בת |זקנו|נכד|דודו|יבם|שמו|הם בני|היו בני|אחד בן אחד|כלו?ם? בני|ממשפחת|משבט|מזרע|מבני )')
out = []; stat = collections.Counter()
for bk,c,v in sorted(verses):
    cms = CM_T if bk in TORAH else CM_N
    for cm in cms:
        p = cfile(cm, bk)
        if not p: continue
        segs = com.load(p).get((c,v), [])
        for s in segs:
            s = com.strip(s).strip()
            if not s: continue
            stat['seg']+=1
            if SIG.search(s):
                out.append({'bk':bk,'c':c,'v':v,'cm':cm,'t':s}); stat['sig']+=1
json.dump(out, open('work/com/cands.json','w'), ensure_ascii=False)
print(len(verses), stat)
print(collections.Counter(o['cm'] for o in out))
print(collections.Counter(o['bk'] for o in out).most_common())
