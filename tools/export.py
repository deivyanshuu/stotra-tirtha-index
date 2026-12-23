"""Writes the site's data files from the index's own data. Run: python -I tools/export.py <path to stotra-index/data>
English translations are linked, not quoted; P. V. Kane's notes are not copied, only which texts he cites."""
import sys, os, re, json, glob, collections, unicodedata, zlib
SRC = os.path.abspath(sys.argv[1]); OUTD = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
sys.path.insert(0, SRC); code = open(f'{SRC}/build.py', encoding='utf8').read().replace('wb.save(OUT)', 'pass')
g = {'__file__': f'{SRC}/build.py', '__name__': 'build'}; exec(compile(code, 'build.py', 'exec'), g)
def flat(s): return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c))
def slug(s): return re.sub(r'[^a-z0-9]+', '-', flat(s)).strip('-')
def parent(t):
    t = re.sub(r'\s*\((?:critical|books|abridged)[^)]*\)', '', t).split(':')[0].strip()
    return {'Vayu Purana Reva Khanda': 'Vayu Purana', 'Lalitopakhyana': 'Brahmanda Purana'}.get(t, t)
def clean(v): return re.sub(r'\s+', ' ', re.sub(r'_\*|\$|&|\*', ' ', v)).strip()
def dump(name, x):
    p = f'{OUTD}/{name}.json'; os.makedirs(os.path.dirname(p), exist_ok=True); json.dump(x, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); return os.path.getsize(p)
for f in glob.glob(f'{OUTD}/**/*.json', recursive=True): os.remove(f)
main, hv, tv, sp, sh, uma, chap, kc = (g[k] for k in ('main', 'hv', 'tv', 'sp', 'sh', 'uma', 'chap', 'kc'))
texts = {}
def T(n):
    p = parent(n); return texts.setdefault(p, {'n': p, 's': slug(p), 'c': 0, 'h': 0, 'm': 0, 't': 0, 'w': 0})
dump('main', main)
short = lambda c: re.sub(r'\s*\|\s*iti .*$', '', c).strip()
for r in hv: t = T(r[0]); t['m' if r[4] == 'Mentioned only' else 'h'] += 1
dump('hymns', [[r[0], parent(r[0]), r[1], short(r[2]), *r[3:]] for r in hv])
dump('separate', sp); dump('shankara', sh); dump('uma', uma)
def works_text(n): return next((p for p in sorted(texts, key=len, reverse=True) if p in n), parent(n))
for c in chap: T(c[0])
for x in main:
    p = works_text(x[0])
    if p in texts: texts[p]['w'] += 1
# chapters, one file per text
by = collections.defaultdict(list)
for c in chap: T(c[0])['c'] += 1; by[parent(c[0])].append([c[0] if c[0] != parent(c[0]) else '', c[1], c[2], c[3], c[4], int(bool(c[5])), c[6]])
for p, r in by.items(): dump('chapters/' + slug(p), r)
# places, with their verses in 64 files
cited = collections.defaultdict(list)
for r in kc:
    if r[1] and [r[1], r[2]] not in cited[r[0]]: cited[r[0]].append([r[1], r[2], r[3]])
pl = collections.OrderedDict(); used = set()
for r in sorted(tv, key=lambda r: flat(r[0])):
    if r[0] not in pl:
        s = slug(r[0]) or 'place'
        while s in used: s += '-2'
        used.add(s); pl[r[0]] = {'s': s, 'seat': r[1], 'loc': '' if str(r[2]).startswith('Kane:') else r[2], 'n': 0, 't': collections.Counter(), 'rows': []}
    q = pl[r[0]]; q['n'] += r[7]; q['t'][parent(r[3])] += r[7]; T(r[3])['t'] += r[7]
    q['rows'].append([r[3], r[4], short(r[5]), r[6], r[7], int('attached' in r[8]), '' if r[10].startswith('English') else clean(r[9]), {'E': 0}.get(r[10][0], 1 if 'Wiki' in r[10] else 2), r[11]])
order = sorted(texts); idx = {t: i for i, t in enumerate(order)}; shard = collections.defaultdict(dict)
for n, q in pl.items(): shard[zlib.crc32(q['s'].encode()) % 64][q['s']] = {'c': cited.get(n, []), 'r': q['rows']}
size = [dump(f'places/{k}', v) for k, v in shard.items()]
dump('places', [[n, q['s'], zlib.crc32(q['s'].encode()) % 64, q['n'], len(q['rows']), q['loc'], q['seat'], [[idx[t], c] for t, c in q['t'].most_common()]] for n, q in pl.items()])
dump('texts', [texts[t] for t in order])
limits = [r for r in g['L'] if len(r) == 2]; dump('about', limits)
print('texts', len(order), 'places', len(pl), 'tirtha rows', sum(len(q['rows']) for q in pl.values()), 'hymns', len(hv), 'largest shard', max(size), 'total', sum(os.path.getsize(f) for f in glob.glob(f'{OUTD}/**/*.json', recursive=True)))
for t in order: print(texts[t])
print(set(x[0] for x in main) - set(texts)); print(collections.Counter(r[5] for r in hv).most_common(45)); print(sh[0], uma[0], sp[0], kc[0], sep='\n')
