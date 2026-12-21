# Compare two V8 heap snapshots: count and self size by (node type, constructor/name).
import json, sys
from collections import defaultdict

def load(path):
    d = json.load(open(path))
    meta = d['snapshot']['meta']
    f = meta['node_fields']; nf = len(f)
    types = meta['node_types'][0]
    it, iname, isize = f.index('type'), f.index('name'), f.index('self_size')
    nodes, strings = d['nodes'], d['strings']
    agg = defaultdict(lambda: [0, 0])
    for i in range(0, len(nodes), nf):
        t = types[nodes[i + it]]
        name = strings[nodes[i + iname]] if t in ('object', 'closure', 'native', 'hidden', 'array') else ''
        if t == 'closure': name = 'fn ' + name
        key = (t, name[:60])
        agg[key][0] += 1
        agg[key][1] += nodes[i + isize]
    return agg

a, b = load(sys.argv[1]), load(sys.argv[2])
games = float(sys.argv[3]) if len(sys.argv) > 3 else 1
rows = []
for k in set(a) | set(b):
    ca, sa = a.get(k, [0, 0]); cb, sb = b.get(k, [0, 0])
    rows.append((sb - sa, cb - ca, k, ca, cb))
rows.sort(reverse=True)
tot = sum(r[0] for r in rows)
print(f'total self-size growth {tot/1024:.0f} KB ({tot/1024/games:.1f} KB per game)')
for ds, dc, k, ca, cb in rows[:25]:
    print(f'{ds/1024:9.1f} KB {dc:+7d}  {k[0]:8s} {k[1]!r}  ({ca} -> {cb})')
