"""Small signed-distance-field toolbox used to sculpt the avatar (numpy only).
A shape is a function f(P) -> distance, P is (N,3). Y is up, Z is the front, X the avatar's left. Metres."""
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

V = lambda *a: np.array(a, np.float32)
def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def bump(x, s): return np.exp(-(x / s) ** 2)
def ax(P): Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0]); return Q          # mirror left/right
def ball(P, c, r): return np.linalg.norm(P - V(*c), axis=1) - r
def ell(P, c, r, rot=None):
    q = P - V(*c)
    if rot is not None: q = q @ rot
    r = V(*r); a = np.linalg.norm(q / r, axis=1); b = np.linalg.norm(q / (r * r), axis=1)
    return a * (a - 1) / np.maximum(b, 1e-6)
def cone(P, a, b, r1, r2, flat=None):
    """tapered capsule; flat=(axis, factor) squashes it"""
    a, b = V(*a), V(*b); ab = b - a
    t = np.clip((P - a) @ ab / (ab @ ab), 0, 1); q = P - a - t[:, None] * ab
    if flat is not None: q = q.copy(); q[:, flat[0]] /= flat[1]
    return np.linalg.norm(q, axis=1) - (r1 + (r2 - r1) * t)
def box(P, c, b, r=0.0, rot=None):
    q = P - V(*c)
    if rot is not None: q = q @ rot
    q = np.abs(q) - V(*b) + r
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def rot(x=0, y=0, z=0):
    x, y, z = np.radians([x, y, z]); c, s = np.cos, np.sin
    X = np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]]); Y = np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]); Z = np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(np.float32)
def curve(ys, vs):
    """smooth (monotone cubic) curve through knots"""
    from scipy.interpolate import PchipInterpolator
    o = np.argsort(ys); f = PchipInterpolator(np.array(ys)[o], np.array(vs)[o]); lo, hi = min(ys), max(ys)
    return lambda y: f(np.clip(y, lo, hi)).astype(np.float32)
def loft(knots, n=2.0):
    """body of elliptic slices: knots = [(y, halfwidth, halfdepth, zcentre)], n>2 is boxier. Rounded off at both ends."""
    ys = [k[0] for k in knots]; w, d, z = (curve(ys, [k[i] for k in knots]) for i in (1, 2, 3)); lo, hi = min(ys), max(ys)
    def f(P, grow=0.0):
        y = P[:, 1]; W, D = w(y) + grow, d(y) + grow; x = np.abs(P[:, 0]) / W; q = np.abs(P[:, 2] - z(y)) / D
        s = (x ** n + q ** n) ** (1 / n); g = np.sqrt((x / W) ** 2 + (q / D) ** 2) / np.maximum(np.sqrt(x * x + q * q), 1e-5)
        side = (s - 1) / np.maximum(g, 1e-3)
        cap = np.maximum(y - hi, lo - y) - grow
        return smax(side, cap, .03)
    return f

_rng = np.random.RandomState(4); _lat = _rng.rand(32, 32, 32).astype(np.float32)
def noise(P, f):
    q = P * f + 100; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                r = r + _lat[(i[:, 0] + dx) % 32, (i[:, 1] + dy) % 32, (i[:, 2] + dz) % 32] * np.abs(1 - dx - t[:, 0]) * np.abs(1 - dy - t[:, 1]) * np.abs(1 - dz - t[:, 2])
    return r * 2 - 1

def grad(f, P, e=.0012):
    G = np.stack([f(P + V(*(e * np.eye(3)[i]))) - f(P - V(*(e * np.eye(3)[i]))) for i in range(3)], 1) / (2 * e)
    return G
def mesh(f, lo, hi, h, faces, snap=2):
    """marching cubes near the surface only, simplified to about `faces` triangles, then pulled back on to the shape"""
    lo, hi = np.array(lo, float), np.array(hi, float); C = 4
    n = (np.ceil((hi - lo) / (h * C)).astype(int)) * C + 1
    g = [lo[i] + h * np.arange(n[i]) for i in range(3)]
    cg = [a[::C] for a in g]; G = np.stack(np.meshgrid(*cg, indexing="ij"), -1).reshape(-1, 3).astype(np.float32)
    cd = f(G).reshape([len(a) for a in cg])
    from scipy.ndimage import map_coordinates, minimum_filter
    near = minimum_filter(np.abs(cd), 3) < h * C * 1.6
    idx = [np.clip(np.arange(n[i]) / C, 0, len(cg[i]) - 1) for i in range(3)]
    full = np.repeat(np.repeat(np.repeat(np.sign(cd), C, 0), C, 1), C, 2)[:n[0], :n[1], :n[2]].astype(np.float32) * h * 4
    ne = np.repeat(np.repeat(np.repeat(near, C, 0), C, 1), C, 2)[:n[0], :n[1], :n[2]]
    I = np.argwhere(ne); P = (lo + I * h).astype(np.float32)
    d = np.concatenate([f(c) for c in np.array_split(P, max(1, len(P) // 200000))])
    full[ne] = d
    v, t, _, _ = marching_cubes(full, 0.0, spacing=(h, h, h)); v = (v + lo).astype(np.float32); t = t[:, ::-1].astype(np.int32)
    if faces and len(t) > faces: v, t = fast_simplification.simplify(v, t, target_count=faces, agg=4)
    v = v.astype(np.float32)
    for _ in range(snap):
        g_ = grad(f, v); l = np.maximum((g_ * g_).sum(1), .2); v = v - np.clip(f(v) / l, -h, h)[:, None] * g_
    v = v.astype(np.float32); nn = grad(f, v); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-6)
    # outward orientation
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); s = (fn * nn[t[:, 0]]).sum()
    if s < 0: t = t[:, ::-1]
    return v, t.astype(np.int32), nn.astype(np.float32)
def occlusion(f, v, n, R=(.008, .02, .045, .09)):
    o = 0; w = 0
    for i, r in enumerate(R):
        k = .75 ** i; o = o + k * np.clip(1 - f(v + n * r) / r, 0, 1); w += k
    return np.clip(1 - o / w, 0, 1)
def clip(m, field, keep_new=True):
    """cuts a mesh along field(P)=0 and keeps field<0; m = dict of per-vertex arrays + t"""
    v = m["v"]; s = field(v).astype(np.float64); s[np.abs(s) < 1e-7] = -1e-7; t = m["t"]; ins = s < 0; k = ins[t].sum(1)
    keep = [t[k == 3]]; new = {}; add = []; base = len(v); keys = [q for q in m if q != "t"]
    def cut(a, b):
        e = (min(a, b), max(a, b))
        if e not in new: new[e] = base + len(add); r = s[e[0]] / (s[e[0]] - s[e[1]]); add.append((e[0], e[1], r))
        return new[e]
    out = []
    for tri in t[(k == 1) | (k == 2)]:
        i = [ins[a] for a in tri]
        if sum(i) == 1: j = i.index(True); a, b, c = tri[j], tri[(j + 1) % 3], tri[(j + 2) % 3]; out.append((a, cut(a, b), cut(a, c)))
        else: j = i.index(False); a, b, c = tri[j], tri[(j + 1) % 3], tri[(j + 2) % 3]; p, q = cut(a, b), cut(a, c); out += [(b, c, q), (b, q, p)]
    r = {}
    if add: A = np.array(add); i0, i1, w = A[:, 0].astype(int), A[:, 1].astype(int), A[:, 2:3]
    for q in keys: r[q] = np.concatenate([m[q], (m[q][i0] * (1 - w) + m[q][i1] * w).astype(m[q].dtype)]) if add else m[q]
    T = np.concatenate(keep + ([np.array(out, np.int32)] if out else [])).astype(np.int32); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    ids, inv = np.unique(T, return_inverse=True); res = {q: r[q][ids] for q in keys}; res["t"] = inv.reshape(-1, 3).astype(np.int32); return res
def rim(m, th=.004, tuck=.010):
    """turns every open edge in, so cloth has a thickness instead of a paper edge"""
    t, v, n = m["t"], m["v"], m["n"]; E_ = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); S = {tuple(e) for e in E_}; B = np.array([e for e in map(tuple, E_) if (e[1], e[0]) not in S])
    if not len(B): return m
    ids, inv = np.unique(B, return_inverse=True); inv = inv.reshape(-1, 2); pn = n[ids]; into = np.zeros_like(pn); e = v[B[:, 1]] - v[B[:, 0]]; c = np.cross(n[B[:, 0]], e)
    for i in (0, 1): np.add.at(into, inv[:, i], c)
    into /= np.maximum(np.linalg.norm(into, axis=1, keepdims=True), 1e-9); p = v[ids]
    rings = [(p, (pn - into) * .7071, 1.0), (p - pn * th - into * .0005, -into, .75), (p - pn * th * 1.3 + into * tuck, -pn, .35)]; r = {q: [m[q]] for q in m if q != "t"}; o = len(v); T = [t]; g = len(ids)
    for q in r:
        for (pp, nn, k) in rings: r[q].append((pp if q == "v" else nn if q == "n" else m[q][ids] * (np.array([k, 1, 1, 1]) if q == "c" else 1)).astype(m[q].dtype))
    for a, b in ((o, o + g), (o + g, o + 2 * g)): i, j = inv[:, 0], inv[:, 1]; T += [np.stack([a + j, a + i, b + i], 1), np.stack([a + j, b + i, b + j], 1)]
    res = {q: np.concatenate(x) for q, x in r.items()}; res["t"] = np.concatenate(T).astype(np.int32); return res
