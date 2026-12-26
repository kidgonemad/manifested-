"""Cleans up the model files in place without touching the pattern, the drape or the physics cage.

    python3 tools/refine.py black.bin grey.bin      (needs numpy, scipy, bpy)

* Baked light: smooths the speckle and colour noise left by the path tracer, and lifts the black
  smudges where two pieces of cloth pass through each other. Stored with more precision (header "cs").
* Clips: the low-poly metal is subdivided so the hooks and rings are round.
Safe to run once per export. A file that already has "cs" in its header is skipped.
"""
import sys, gzip, json, struct
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix


def load(path):
    b = gzip.open(path).read(); hl = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4 + hl]); B = 4 + hl
    und = lambda o, n, k: np.cumsum(np.frombuffer(b, '<i2', n * k, B + o).reshape(k, n).astype(np.int64), 1).T
    pl = lambda o, n, k, t: np.frombuffer(b, t, n * k, B + o).reshape(k, n).T
    P = []
    for p in H['parts']:
        n = p['n']; q = dict(p)
        q['P'] = und(p['p'], n, 3).astype(np.uint16); q['N'] = pl(p['nr'], n, 3, np.int8)
        q['UV'] = und(p['uv'], n, 2).astype(np.int16) if p['uv'] >= 0 else None
        for c in ('c_on', 'c_off'): q[c.upper()] = pl(p[c], n, 3, np.uint8).astype(np.float32) if p[c] >= 0 else None
        q['BI'] = und(p['bi'], n, 3).astype(np.uint16); q['BW'] = pl(p['bw'], n, 2, np.uint8)
        q['IX'] = np.cumsum(np.frombuffer(b, '<i4', p['i'], B + p['ix']).astype(np.int64)).reshape(-1, 3)
        P.append(q)
    return b, B, H, P


def save(path, b, B, H, P, cs):
    out = bytearray(); ph = dict(H['phys']); parts = []
    def put(a):
        while len(out) % 8: out.append(0)
        o = len(out); out.extend(a.tobytes()); return o
    delta = lambda a, t: np.diff(a.astype(np.int64), axis=0, prepend=0).astype(t).T
    for q in P:
        n = len(q['P']); p = {k: q[k] for k in ('name', 'group', 'mat', 'tile') if k in q}; p.update(n=n, i=q['IX'].size)
        p['p'] = put(delta(q['P'], '<i2')); p['nr'] = put(q['N'].astype(np.int8).T)
        p['uv'] = put(delta(q['UV'], '<i2')) if q['UV'] is not None else -1
        for c in ('c_on', 'c_off'):
            a = q[c.upper()]; p[c] = put(np.clip(a * cs + .5, 0, 255).astype(np.uint8).T) if a is not None else -1
        p['bi'] = put(delta(q['BI'], '<i2')); p['bw'] = put(q['BW'].T)
        p['ix'] = put(np.diff(q['IX'].reshape(-1), prepend=0).astype('<i4')); parts.append(p)
    start = ph['x']; assert all(q[k] < start for q in H['parts'] for k in ('p', 'nr', 'ix', 'bw'))
    at = put(np.frombuffer(b, np.uint8, offset=B + start))     # the cage goes across byte for byte
    for k in ('x', 'e', 'el', 'b', 'bl', 'l', 'll', 'f', 'sd'): ph[k] += at - start
    head = json.dumps({**H, 'cs': cs, 'parts': parts, 'phys': ph}, separators=(',', ':')).encode()
    head += b' ' * (-(4 + len(head)) % 8)
    with open(path, 'wb') as f: f.write(gzip.compress(struct.pack('<I', len(head)) + head + bytes(out), 9, mtime=0))


def relight(q, pos):
    """Edge-aware smoothing over the welded surface, then a floor on how black a patch can get."""
    _, first, w = np.unique(q['P'], axis=0, return_index=True, return_inverse=True); w = w.reshape(-1); m = len(first)
    cnt = np.bincount(w, minlength=m)[:, None]; weld = lambda a: np.stack([np.bincount(w, a[:, c], m) for c in range(a.shape[1])], 1)
    nr = weld(q['N'].astype(float)); nr /= np.linalg.norm(nr, axis=1, keepdims=True) + 1e-9; p = pos[first]
    t = w[q['IX']]; e = np.unique(np.sort(np.r_[t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]], 1), axis=0); e = e[e[:, 0] != e[:, 1]]
    i, j = e.T; bend = np.exp(-(1 - (nr[i] * nr[j]).sum(1)) / .12); near = bend / (np.linalg.norm(p[i] - p[j], axis=1) + 4e-4)
    def smooth(v, wt, rounds, k=.6):
        A = coo_matrix((np.r_[wt, wt], (np.r_[i, j], np.r_[j, i])), (m, m)).tocsr(); d = np.asarray(A.sum(1)).ravel()[:, None]; ok = d[:, 0] > 0
        for _ in range(rounds): v = np.where(ok[:, None], v + k * ((A @ v) / np.maximum(d, 1e-12) - v), v)
        return v
    sub = np.arange(0, m, max(1, m // 14000)); tree = cKDTree(p[sub]); dist, nb = tree.query(p, 40, distance_upper_bound=.045); nb[nb == len(sub)] = 0
    same = np.isfinite(dist) & ((nr[sub][nb] * nr[:, None]).sum(2) > .25)
    for key in ('C_ON', 'C_OFF'):
        if q[key] is None: continue
        c = weld(q[key]) / cnt; L = c.mean(1, keepdims=True); hue = c / np.maximum(L, 1.5)
        hue = smooth(np.where(L < 3, 1 + (hue - 1) * L / 3, hue), near, 60)                     # colour noise: wide
        for _ in range(3): L = smooth(L, near * np.exp(-((L[i, 0] - L[j, 0]) / (3 + .10 * (L[i, 0] + L[j, 0]))) ** 2), 3)   # light: keep real edges
        v = np.where(same, L[sub, 0][nb], np.nan); v[:, 0] = np.where(same.any(1), v[:, 0], L[:, 0])
        ref = np.nanpercentile(v, 65, axis=1)[:, None]; fl = smooth(.46 * ref, near, 12)
        L = (L ** 4 + fl ** 4) ** .25 * np.where(L > fl, 1, 1); q[key] = np.clip(L * hue, 0, 255)[w].astype(np.float32)


def round_off(q, pos, lo, hi, levels=2):
    import bpy, bmesh
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in pos * 100]
    for t in q['IX']:
        try: bm.faces.new([vs[k] for k in t])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.002)
    bmesh.ops.join_triangles(bm, faces=bm.faces[:], angle_face_threshold=.6, angle_shape_threshold=1.2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); ob = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(ob)
    s = ob.modifiers.new('s', 'SUBSURF'); s.levels = levels; s.subdivision_type = 'CATMULL_CLARK'
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles()
    n = len(ev.vertices); co = np.empty(n * 3); no = np.empty(n * 3); ev.vertices.foreach_get('co', co); ev.vertices.foreach_get('normal', no)
    ix = np.empty(len(ev.loop_triangles) * 3, int); ev.loop_triangles.foreach_get('vertices', ix)
    co = co.reshape(-1, 3) / 100; no = no.reshape(-1, 3); near = cKDTree(pos).query(co)[1]
    if (no * q['N'][near]).sum(1).mean() < 0: no = -no; ix = ix.reshape(-1, 3)[:, ::-1].reshape(-1)
    q.update(P=np.clip((co - lo) / (hi - lo) * 65535 + .5, 0, 65535).astype(np.uint16), N=np.clip(np.round(no * 127), -127, 127).astype(np.int8),
             BI=q['BI'][near], BW=q['BW'][near], IX=ix.reshape(-1, 3))
    for c in ('C_ON', 'C_OFF'):
        if q[c] is not None: q[c] = q[c][near]


for path in sys.argv[1:]:
    b, B, H, P = load(path)
    if 'cs' in H: print(path, 'is already refined'); continue
    lo, hi = np.array(H['lo']), np.array(H['hi'])
    for q in P:
        pos = lo + q['P'] / 65535 * (hi - lo)
        if q['mat'] == 'gunmetal': round_off(q, pos, lo, hi)
        elif q['mat'] not in ('hole', 'thread', 'fray'): relight(q, pos)
    top = max(q[c].max() for q in P for c in ('C_ON', 'C_OFF') if q[c] is not None)
    save(path, b, B, H, P, float(round(255 / top, 4))); print(path, 'verts', sum(len(q['P']) for q in P), 'tris', sum(len(q['IX']) for q in P), 'scale', round(255 / top, 3))
