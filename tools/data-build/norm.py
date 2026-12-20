import re, json, glob, os
NIQ = re.compile('[\u0591-\u05BD\u05BF-\u05C7]')
def clean(s):
    s = re.sub(r'<[^>]+>', ' ', s)
    s = NIQ.sub('', s).replace('\u05BE', ' ')
    s = s.replace('״','"').replace('׳',"'").replace('“','"').replace('”','"')
    return s
def norm_words(s):
    s = clean(s)
    s = re.sub(r'[,.:;!?\-—–()\[\]{}"…]', ' | ', s)
    s = s.replace("'", "'")
    s = re.sub(r'\s+', ' ', s).strip()
    s = re.sub(r'\bרִבִּי\b|\bרבי\b', 'רבי', s)
    return s
