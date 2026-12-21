import re, json, sys
sys.path.insert(0,'work/tools')
L=open('work/texts/סדר הדורות.txt',encoding='utf-8').read().split('\n')
ent=[]
for i in range(2459,7571):
    l=L[i]
    m=re.match(r'^<b>(.*?)</b>\s*(.*)$',l)
    if not m: continue
    name=re.sub(r'<.*?>','',m.group(1)).strip(); desc=re.sub(r'<.*?>','',m.group(2)).strip()
    ent.append({'line':i+1,'name':name,'desc':desc})
G={'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ל':30,'מ':40,'נ':50,'ס':60,'ע':70,'פ':80,'צ':90,'ק':100,'ר':200,'ש':300,'ת':400,'ך':20,'ם':40,'ן':50,'ף':80,'ץ':90}
def gv(s): return sum(G.get(c,0) for c in s)
yr=re.compile(r'([א-ה])["״]א\s+([א-ת"״\']+)')
for e in ent:
    m=yr.search(e['desc'])
    if m:
        k=gv(m.group(1)); n=gv(m.group(2).replace('"','').replace("'",'').replace('״',''))
        e['year']=k*1000+n
json.dump(ent,open('work/tools/idx/idx.json','w'),ensure_ascii=False)
import collections
c=collections.Counter((e.get('year',0)//100)*100 for e in ent)
print(len(ent), sum(1 for e in ent if 'year' in e)); print(sorted(c.items()))
