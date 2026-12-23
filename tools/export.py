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
J = lambda f: json.load(open(f'{SRC}/{f}.json', encoding='utf8')); PG, OLD, WL, SL = J('hymn-pages'), J('old-books'), J('work-links'), J('shankara-links'); byid = {r[11]: r for r in hv}
assert len(WL) == len(main); dump('main', [[*x, w['h'], w['c']] for x, w in zip(main, WL)])
short = lambda c: re.sub(r'\s*\|\s*iti .*$', '', c).strip()
for r in hv: t = T(r[0]); t['m' if r[4] == 'Mentioned only' else 'h'] += 1
# books that hold the translation, for a hymn whose own chapter could not be matched
book = {}
for c in chap:
    m = re.match(r'https://www\.wisdomlib\.org/hinduism/book/[^/]+', c[6])
    if m and 'abridged' not in c[0]: book.setdefault(parent(c[0]), m[0])
def old(r, h):
    """page of the chapter in an out-of-copyright translation at archive.org"""
    c = h.get('c', ''); n = [int(x) for x in re.findall(r'\d+', c.translate(str.maketrans('०१२३४५६७८९', '0123456789')))]; p = parent(r[0]); k = None
    if not n: return None
    ch = n[-1]
    if p == 'Matsya Purana': k = 'ma1' if ch <= 128 else 'ma2'
    elif p == 'Brahmavaivarta Purana' and len(n) > 1: k = {1: 'bv1', 2: 'bv2', 4: 'bv4a' if ch < 29 else 'bv4b'}.get(n[0])
    b = OLD.get(k) if k else None
    if not b or not b['lo'] <= ch <= b['hi']: return None
    q = [int(x) for x in b['p'] if int(x) <= ch]
    if not q or ch - max(q) > 3: return None
    return [f"https://archive.org/details/{b['id']}/page/n{b['p'][str(max(q))]}/mode/1up", ch, b['name'], int(max(q) != ch)]
hs = collections.defaultdict(dict); flag = {}; tally = collections.Counter()
for i, h in PG.items():
    r = byid[i]; tw = [t for t in h.get('tw', []) if t in byid]; en, et = h.get('en'), h.get('et', '')
    if not en: en, et = next(((PG[t]['en'], PG[t].get('et', '')) for t in tw if PG[t].get('en')), (None, ''))
    o = {}; ws = h.get('k', '').startswith('ws:')
    if h.get('s'):
        o['s'] = [[n, clean(t), clean(g['iast'](t))] if ws else [n, re.sub(r':[np] ?\d*', '', clean(t))] for n, t in h['s']]; o['w'] = int(ws); v = h.get('v'); o['q'] = int(bool(v) and len(h['s']) < (v[1] - v[0] + 1) * .7)
    if en: o['e'] = [en, et]
    elif old(r, h): o['o'] = old(r, h)
    elif book.get(parent(r[0])): o['b'] = book[parent(r[0])]
    if h.get('sl'): o['l'] = h['sl']
    if tw: o['t'] = tw
    hs[zlib.crc32(i.encode()) % 32][i] = o; flag[i] = ('s' in o) + 2 * ('e' in o or 'o' in o); tally[('sanskrit ' if 's' in o else 'link ' if 'l' in o else 'none ') + ('english' if 'e' in o else 'old' if 'o' in o else 'book' if 'b' in o else 'no english')] += 1
hsize = max(dump(f'hymns/{k}', v) for k, v in hs.items())
dump('hymns', [[r[0], parent(r[0]), r[1], short(r[2]), *r[3:11], r[11], int(r[12]), flag.get(r[11], 0), zlib.crc32(r[11].encode()) % 32] for r in hv])
dump('separate', sp); dump('shankara', [[*x, SL.get(x[0], [])] for x in sh]); dump('uma', uma)
def works_text(n): return next((p for p in sorted(texts, key=len, reverse=True) if p in n), parent(n))
for c in chap: T(c[0])
for x in main:
    p = works_text(x[0])
    if p in texts: texts[p]['w'] += 1
# chapters, one file per text
by = collections.defaultdict(list)
for c in chap: T(c[0])['c'] += 1; by[parent(c[0])].append([c[0] if c[0] != parent(c[0]) else '', c[1], c[2], c[3], [r[11] for r in g['inside'][c[6]]], int(bool(c[5])), c[6]])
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
print(tally, 'largest hymn file', hsize); print('texts', len(order), 'places', len(pl), 'tirtha rows', sum(len(q['rows']) for q in pl.values()), 'hymns', len(hv), 'largest shard', max(size), 'total', sum(os.path.getsize(f) for f in glob.glob(f'{OUTD}/**/*.json', recursive=True)))
for t in order: print(texts[t])
print(set(x[0] for x in main) - set(texts)); print(collections.Counter(r[5] for r in hv).most_common(45)); print(sh[0], uma[0], sp[0], kc[0], sep='\n')
