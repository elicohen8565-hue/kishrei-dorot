import sys; sys.path.insert(0, '.')
from tv import verse
import importlib
mod = importlib.import_module(sys.argv[1] if len(sys.argv) > 1 else 'tan_full')
bad = 0
for t, a, b, bk, c, v, words, note in mod.R:
    s = verse(bk, c, v)
    miss = [w for w in words if w not in s]
    if miss: bad += 1; print('MISS', t, a, '->', b, bk, c, v, miss, '|', s[:110])
print(len(mod.R), 'relations,', bad, 'failed,', len(mod.FEM), 'women')
