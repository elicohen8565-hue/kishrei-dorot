import sys, re, collections
sys.path.insert(0, '.')
from tv import verse, text
from tan_full import R
from curated import T as T0
from women import W as W0
cited = collections.defaultdict(set)
for t, a, b, bk, c, v, *_ in list(R) + [x + (None,) for x in T0] + [x + (None,) for x in W0]:
    cited[(bk, c)].add(v)
GEN = [('בראשית', [4, 5, 10, 11, 22, 25, 29, 30, 35, 36, 46]), ('שמות', [6]), ('במדבר', [1, 3, 13, 26, 34]), ('רות', [4]), ('דברי הימים א', list(range(1, 10)))]
KEY = re.compile(r'(^| )(ו?בני|ו?בן|ו?בת|ו?בנו|ו?בתו|הוליד|ויולד|הליד|ילד|ילדה|ותלד|אשת|אשתו|ואחות|אחות|אחי|אחיו|ואחיו|אחתם|נשים)( |$)')
tot = cov = 0; miss = []
for bk, chs in GEN:
    for c in chs:
        n = len(text(bk)[c - 1])
        for v in range(1, n + 1):
            s = verse(bk, c, v)
            if not KEY.search(s): continue
            tot += 1
            if v in cited[(bk, c)]: cov += 1
            else: miss.append((bk, c, v, s))
print('genealogy verses with kin words:', tot, 'covered:', cov)
for m in miss: print('%s %d:%d %s' % m)
