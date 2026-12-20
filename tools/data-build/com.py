import subprocess, re, os, json, functools
ROOT=os.environ.get('KD_OTZ_LIB', 'work/otzaria-library')
def _ls():
    out=subprocess.run(['git','-c','core.quotepath=off','ls-tree','-r','--name-only','HEAD'],cwd=ROOT,capture_output=True,text=True).stdout
    return out.splitlines()
@functools.lru_cache(None)
def files():
    return [p for p in _ls() if p.startswith('אוצריא/תנך/') and p.endswith('.txt')]
HEB={}
def gem2int(s):
    s=s.replace('׳','').replace("'",'').replace('"','').replace('״','').strip()
    v={'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ל':30,'מ':40,'נ':50,'ס':60,'ע':70,'פ':80,'צ':90,'ק':100,'ר':200,'ש':300,'ת':400}
    return sum(v.get(c,0) for c in s)
@functools.lru_cache(None)
def load(path):
    txt=subprocess.run(['git','show','HEAD:'+path],cwd=ROOT,capture_output=True,text=True).stdout
    d={}; c=v=None
    for line in txt.splitlines():
        m=re.match(r'<h\d>\s*פרק\s+([^<\s]+)',line)
        if m: c=gem2int(m.group(1)); v=None; continue
        m=re.match(r'<h\d>\s*פסוק\s+([^<\s]+)',line)
        if m: v=gem2int(m.group(1)); continue
        if c and v and line.strip():
            d.setdefault((c,v),[]).append(line)
    return d
def strip(s):
    s=re.sub(r'<[^>]+>','',s); s=re.sub(r'[\u0591-\u05C7]','',s); return s
def find(commentator, book):
    cands=[p for p in files() if '/'+commentator+'/' in p and os.path.basename(p).startswith(commentator) and book in os.path.basename(p)]
    # exact book match
    out=[]
    for p in cands:
        b=os.path.basename(p)[:-4]
        rest=b.split(' על ',1)[-1].replace('׳','')
        if rest==book: out.append(p)
    return out
def get(commentator, book, c, v):
    ps=find(commentator,book)
    if not ps: return None
    return [strip(x) for x in load(ps[0]).get((c,v),[])]
