import re, json, os, collections
NAMEWORDS = {}
try:
    _sp = json.load(open('work/extract_raw.json'))['speak']
    for _n, _c in _sp.items():
        _w = _n.split()
        if len(_w) >= 2 and _w[0] in ('רב','רבי') and _c >= 20:
            NAMEWORDS.setdefault(_w[0], set()).add(_w[1])
except Exception:
    pass
TITLES = {'רבי','רב','רבן','רבנא','מר'}
UNTITLED = set('''שמואל אביי רבא רבה רבינא עולא לוי זעירי חזקיה אמימר אבימי גניבא איסי סומכוס שמאי הלל שמעיה אבטליון אנטיגנוס חנן אדמון נחום רמי רבה זוטרא אחרים עקביא'''.split())
UNTITLED_MULTI = ['ריש לקיש','בר קפרא','בן עזאי','בן זומא','בן בג בג','בן הא הא','אבא שאול','מר זוטרא','מר עוקבא','מר שמואל','רבה בר בר חנה','רמי בר חמא','רמי בר יחזקאל','רבה בר אבוה','רבה בר נחמני','רבה בר רב הונא','רבה בר שילא','רבה בר חנה','רבה בר עולא','רבה בר מרי','רבה בר רב נחמן','רבה בר רב שילא','רבה בר אהבה','רבה זוטי','אבוה דשמואל','שמעון בן שטח','יהודה בן טבאי','יוסי בן יועזר','יוסף בן יוחנן','יהושע בן פרחיה','ניתאי הארבלי','נתאי הארבלי','איסי בן יהודה','נחום המדי','נחום איש גם זו','חנניה בן עקשיא','שמעון הצדיק','אנטיגנוס איש סוכו','יוסי בן יועזר איש צרידה','יוסי בן יוחנן איש ירושלים','עקביא בן מהללאל','בן עזאי','שמעון בן עזאי','שמעון בן זומא','אלישע בן אבויה','מר בר רב אשי']
STOP = set('''תרגמיה תרגמה אמר ואמר דאמר אמרי אומר ליה לה להו לי לן לך משום בשם משמיה הכי מאי לא אין הא והא כגון כי אי אם על אף עד מן מה מי הוא היא הוה הוו הות קא קמיה דאמרי תני תנא תניא שנה ושנה ומה כיון אלא אבל או וכי ואי זו זה זאת זהו לפי מפני כדי בין עם את אל דהא דהוה הוי אתא אזל יתיב קאי שאל בעא בעי מתיב איתיביה קשיא איבעיא תיובתא שמע שמעת שמעית מתקיף אמרו ואמרו נמי היכי דתנן תנן דתניא גופא וכן וכו ויש יש דילמא אימא לעולם הלכה והלכתא דכתיב כתיב שנאמר ונאמר אמרה ואמרה אמרת כל כולי מכאן אותו אותה בזמן ביום בלילה שאני והתניא ותניא ותנן לאו דלמא מילתא חזינא כדאמר דקאמר קאמר וקאמר סבר סברי אמינא אמרינן טעמא מיתיבי קתני ובעי אתמר איתמר דאיתמר לו להן להם לון הכין כן תמן הכא התם קומי לפניו ליה׳ אמרין אמרה׳ ותני דתני מתני מתנינן מקשי פליגי ופליגי דפליגי חד וחד חדא ורבי ורב ושמואל'''.split())
EPITHET = set('נשיאה מדיפתי רובה רובא מפשרוניא נהרדעא קרטיגנאה דמן חוזאה ריש לקיש הגלילי הסנדלר הכהן הזקן הנשיא חסידא זוטא זוטי זוטרא סבא ציפוראה בבלאה ביראה המדי הקטן השקמוני התימני הבבלי קשישא הלוי נפחא ערוך מגדלאה'.split())
WORDMAP = {'עקיבה':'עקיבא','חנינה':'חנינא','חייה':'חייא','זעורה':'זירא','זעירה':'זירא','זעירא':'זירא','לעזר':'אלעזר','יוחי':'יוחאי','אושעיא':'הושעיה','חונה':'הונא','ר\'':'רבי'}
def fix(tok):
    return WORDMAP.get(tok, tok)
def take_name(toks, i, max_len=9):
    j=i; out=[]
    n=len(toks)
    def ok(k):
        if k>=n: return False
        t=toks[k]
        if t in STOP or t=='|' or len(t)<2: return False
        if t in ('דוסא','דוסתאי','דימי','דרו','דניאל','דוד','דורו'): return True
        if t[0] in 'דוכ': return False
        if t[0] in 'לב' and t[1:] in TITLES|{'שמואל','רבא','רבה','אביי'}: return False
        return True
    # multi-word untitled names
    for m in sorted(UNTITLED_MULTI, key=len, reverse=True):
        mw=m.split()
        if toks[i:i+len(mw)]==mw:
            out=list(mw); j=i+len(mw); break
    if not out:
        if j<n and toks[j]=='מר' and j+1<n and toks[j+1]=='בריה':
            out=['מר']; j+=1
        elif j+2<n and toks[j] in ('רב','רבי') and toks[j+1]=='|' and toks[j+2] in NAMEWORDS.get(toks[j], ()):
            out=[toks[j], toks[j+2]]; j+=3
        elif j<n and toks[j] in ('רב','רבי') and not ok(j+1) and (j+1>=n or toks[j+1] in STOP or toks[j+1]=='|' or toks[j+1][0] in 'ו'):
            return (toks[j], j+1)
        elif j<n and toks[j] in TITLES:
            if not ok(j+1): return (None,i)
            out=[toks[j], toks[j+1]]; j+=2
        elif j<n and toks[j] in UNTITLED:
            out=[toks[j]]; j+=1
        else:
            return (None,i)
    while j<n and len(out)<max_len:
        t=toks[j]
        if t in ('בר','בן','ברבי') and j+1<n:
            k=j+1
            seg=[t]
            while k<n and toks[k]=='בר': seg.append('בר'); k+=1
            if k<n and toks[k] in TITLES and ok(k+1):
                seg+= [toks[k],toks[k+1]]; k+=2
            elif ok(k):
                seg.append(toks[k]); k+=1
            else: break
            out+=seg; j=k; continue
        if t=='בריה' and j+1<n and toks[j+1].startswith('ד') and toks[j+1][1:] in TITLES|{'רבה','רבא','שמואל','אביי','רבינא'}:
            if toks[j+1][1:] in TITLES and ok(j+2):
                out+=['בריה',toks[j+1],toks[j+2]]; j+=3; continue
            elif toks[j+1][1:] not in TITLES:
                out+=['בריה',toks[j+1]]; j+=2; continue
            break
        if t=='דמן' and j+1<n and toks[j+1] not in STOP and toks[j+1]!='|':
            out+=[t,toks[j+1]]; j+=2; continue
        if t in EPITHET:
            out.append(t); j+=1; continue
        break
    out=[fix(x) for x in out]
    return (' '.join(out), j)
def father_of(name):
    """name-form parentage: returns (father_name, kind) or None"""
    w=name.split()
    for idx in range(len(w)-1,0,-1):
        if w[idx]=='בריה' and idx+1<len(w) and w[idx+1].startswith('ד'):
            f=' '.join([w[idx+1][1:]]+w[idx+2:])
            return f
    # last occurrence of בר/בן/ברבי followed by a title
    for idx in range(len(w)-2,0,-1):
        if w[idx] in ('בר','בן') and w[idx+1] in TITLES and idx+2<len(w):
            return ' '.join(w[idx+1:])
        if w[idx]=='ברבי' and idx+1<len(w):
            return 'רבי '+' '.join(w[idx+1:])
    return None
