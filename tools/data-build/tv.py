import json, re, sys
BF = {'בראשית':'Torah__Genesis','שמות':'Torah__Exodus','ויקרא':'Torah__Leviticus','במדבר':'Torah__Numbers','דברים':'Torah__Deuteronomy',
 'יהושע':'Prophets__Joshua','שופטים':'Prophets__Judges','שמואל א':'Prophets__I Samuel','שמואל ב':'Prophets__II Samuel','מלכים א':'Prophets__I Kings','מלכים ב':'Prophets__II Kings',
 'ישעיה':'Prophets__Isaiah','ירמיה':'Prophets__Jeremiah','יחזקאל':'Prophets__Ezekiel','הושע':'Prophets__Hosea','יואל':'Prophets__Joel','עמוס':'Prophets__Amos','עובדיה':'Prophets__Obadiah','יונה':'Prophets__Jonah','מיכה':'Prophets__Micah','נחום':'Prophets__Nahum','חבקוק':'Prophets__Habakkuk','צפניה':'Prophets__Zephaniah','חגי':'Prophets__Haggai','זכריה':'Prophets__Zechariah','מלאכי':'Prophets__Malachi',
 'רות':'Writings__Ruth','אסתר':'Writings__Esther','עזרא':'Writings__Ezra','נחמיה':'Writings__Nehemiah','דברי הימים א':'Writings__I Chronicles','דברי הימים ב':'Writings__II Chronicles','איוב':'Writings__Job','דניאל':'Writings__Daniel','תהלים':'Writings__Psalms','משלי':'Writings__Proverbs','קהלת':'Writings__Ecclesiastes'}
_c = {}
def clean(s):
    s = re.sub(r'<[^>]+>', '', s); s = re.sub(r'&[a-z]+;', ' ', s); s = re.sub(r'\{[^}]*\}', '', s)
    s = re.sub(r'[\u0591-\u05C7]', lambda m: '' if m.group() not in '\u05be\u05c0\u05c3' else ' ', s)
    s = s.replace('׀',' ').replace('׃','')
    s = re.sub(r'\*?\([^)]*\)', ' ', s); s = s.replace('[', '').replace(']', '')
    return re.sub(r'\s+', ' ', s).strip()
def text(bk):
    if bk not in _c: _c[bk] = json.load(open('work/texts/dl/Tanakh_%s.json' % BF[bk]))['text']
    return _c[bk]
def verse(bk, c, v): return clean(text(bk)[c-1][v-1])
if __name__ == '__main__':
    bk = sys.argv[1]
    for spec in sys.argv[2:]:
        c, _, r = spec.partition(':'); c = int(c); T = text(bk)[c-1]
        a, b = (1, len(T)) if not r else (int(r.split('-')[0]), int(r.split('-')[-1]))
        for v in range(a, b+1): print(f'{c}:{v} {clean(T[v-1])}')
