"""The clothes cut out of David's sculpted young man (cache/scan-clothes.npz): hems get an inside, trousers a waist, shoes their laces.
A piece is a dict: V points, T triangles, N soft normals, c tints (second colour, third colour, extra), uv, ao = the most light that reaches it (below 0 = exactly that much, above 1 = at least that much less 1). thin = how many triangles at the end are too thin to shade the cloth, at = other places to take the bones' weights from (a wide sleeve is drawn in to the arm),
flat = where each point lay before the cloth fell into folds (tailor.py; not known = nan): seams, stripes and prints are drawn there, so that they follow the folds."""
import sys, zlib
from drape import *; from folds import worn as creased
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
_Z = np.load(os.path.join(HERE, "cache", "scan-clothes.npz")); RAW = lambda n: (_Z[n + "_v"].astype(float), _Z[n + "_t"].astype(int), _Z[n + "_n"].astype(float))
def piece(V, T, b=0., c=0., x=0., uv=None, ao=1., N=None):
    n = len(V); V = np.asarray(V, float); T = np.asarray(T, int); return dict(ao=np.broadcast_to(np.asarray(ao, float), n).copy(), V=V, T=T, N=normals(V, T) if N is None else N, c=np.stack([np.broadcast_to(np.asarray(q, float), n) for q in (b, c, x)], 1), uv=np.zeros((n, 2)) if uv is None else np.asarray(uv, float))
def glue(*ps):
    k, T = 0, []
    for p in ps: T.append(p["T"] + k); k += len(p["V"])
    at = dict(at=np.concatenate([p.get("at", p["V"]) for p in ps])) if any("at" in p for p in ps) else {}
    if any("flat" in p for p in ps): at["flat"] = np.concatenate([p.get("flat", np.full((len(p["V"]), 3), np.nan)) for p in ps])
    if any("arm" in p for p in ps): at["arm"] = np.concatenate([p.get("arm", np.zeros(len(p["V"]), bool)) for p in ps])
    return dict({q: np.concatenate([p[q] for p in ps]) for q in ("V", "N", "c", "uv", "ao")}, T=np.concatenate(T), **at)
def loops(t):
    """the open edges as ordered rings of points, longest first"""
    h = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); key = set(map(tuple, h.tolist())); nx = {}; out = []
    for a, b in h.tolist():
        if (b, a) not in key: nx.setdefault(a, []).append(b)
    while nx:
        L = [next(iter(nx))]
        while L[-1] in nx:
            b = nx[L[-1]].pop()
            if not nx[L[-1]]: del nx[L[-1]]
            if b == L[0]: break
            L.append(b)
        out.append(np.array(L))
    return sorted(out, key=lambda l: -len(l))
def inside(p, L, rows):
    """the inside of a hem: rings that go in behind the edge L; rows = [(function of the edge's points -> points, light)]"""
    V, N = p["V"], p["N"]; n = len(L); R = [V[L]]; ao = [np.full(n, -.55)]
    for f, a in rows: R.append(f(V[L])); ao.append(np.full(n, -a))
    k = len(R); W = np.concatenate(R); m = np.roll(np.arange(n), -1); T = np.concatenate([np.r_[np.c_[i * n + m, i * n + np.arange(n), (i + 1) * n + np.arange(n)], np.c_[i * n + m, (i + 1) * n + np.arange(n), (i + 1) * n + m]] for i in range(k - 1)])
    return piece(W, T, N=np.tile(N[L], (k, 1)), ao=np.concatenate(ao), x=np.tile(p["c"][L, 2], k))
def lining(p, L, deep=.024, thick=.0032):
    """the inside of an open edge: the last centimetres of the cloth once more, a little further in and turned round, joined to the edge. It lies in the same folds as the cloth, so it never comes through, and the edge gets a thickness"""
    V, N, t = p["V"], p["N"], p["T"]; F = p.get("flat", V); D = cKDTree(F[L]).query(F)[0]; t = t[(D[t] < deep).all(1)]; u = np.unique(np.r_[t.ravel(), L]); m = -np.ones(len(V), int); m[u] = np.arange(len(u)); k = m[L]; n = len(L); j = np.roll(np.arange(n), -1); d = D[u]
    X = V[u] - N[u] * (thick * (.75 + .25 * ss(0, .006, d)))[:, None]; q = piece(X, m[t][:, ::-1], N=-N[u], ao=-(.62 - .40 * ss(0, deep, d)), x=p["c"][u, 2], uv=p["uv"][u])
    A = V[L]; down = unit(V[L] - V[cKDTree(F).query(F[L] + (F[L] - F[L].mean(0)) * 0 + [0, 0, .010])[1]]); r = piece(np.r_[A, (A + X[k]) / 2 + down * thick * .35, X[k]], np.r_[np.c_[np.arange(n), n + np.arange(n), n + j], np.c_[np.arange(n), n + j, j], np.c_[n + np.arange(n), 2 * n + np.arange(n), 2 * n + j], np.c_[n + np.arange(n), 2 * n + j, n + j]], x=np.tile(p["c"][L, 2], 3), uv=np.tile(p["uv"][L], (3, 1)), ao=np.repeat([.95, .80, .62], n))
    c = r["V"][r["T"]]; f = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); r["T"] = r["T"] if (f * np.tile(down, (4, 1))).sum() > 0 else r["T"][:, ::-1]; r["N"] = unit(np.r_[N[L] + down * .8, down, down - N[L] * .8]); return glue(q, r)
def edgedist(V, t, L):
    """how far every point lies from an edge, along the straight line"""
    P = V[L]; q = np.roll(P, -1, 0); k = np.linspace(0, 1, 9)[:-1, None, None]; return cKDTree((P + (q - P) * k).reshape(-1, 3)).query(V)[0]
def finer(v, t, n, near, least=.0065, it=2):
    """splits the triangles where near is true until their sides are short, so that a seam beside an edge runs straight"""
    for _ in range(it):
        E = np.unique(np.sort(np.r_[t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]], 1), axis=0); w = near(v); E = E[(w[E[:, 0]] | w[E[:, 1]]) & (np.linalg.norm(v[E[:, 0]] - v[E[:, 1]], axis=1) > least)]; new = {(a, b): len(v) + i for i, (a, b) in enumerate(E.tolist())}; v = np.r_[v, v[E].mean(1)]; n = np.r_[n, unit(n[E].sum(1))]; T = []
        for f in t.tolist():
            m = [new.get((min(f[i], f[(i + 1) % 3]), max(f[i], f[(i + 1) % 3]))) for i in range(3)]; k = sum(x is not None for x in m)
            if k == 0: T.append(f)
            elif k == 3: T += [[f[0], m[0], m[2]], [m[0], f[1], m[1]], [m[2], m[1], f[2]], [m[0], m[1], m[2]]]
            elif k == 1: i = next(i for i in range(3) if m[i] is not None); a, b, c = f[i], f[(i + 1) % 3], f[(i + 2) % 3]; T += [[a, m[i], c], [m[i], b, c]]
            else: i = next(i for i in range(3) if m[i] is None); a, b, c = f[i], f[(i + 1) % 3], f[(i + 2) % 3]; p, q = m[(i + 1) % 3], m[(i + 2) % 3]; T += [[p, c, q], [a, b, p], [a, p, q]]
        t = np.array(T)
    return v, t, n
def twohalves(v, t, n, s=-1, snap=.002):
    """keeps the half on side s and makes the other one its mirror image"""
    v, n = v.copy(), n.copy(); v[np.abs(v[:, 0]) < snap, 0] = 0; x = v[:, 0] * s; V, N, T, new = list(v), list(n), [], {}
    def at(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: w = x[a] / (x[a] - x[b]); new[k] = len(V); V.append(v[a] * (1 - w) + v[b] * w); N.append(n[a] * (1 - w) + n[b] * w)
        return new[k]
    for f in t.tolist():
        q = []
        for i in range(3):
            a, b = f[i], f[(i + 1) % 3]
            if x[a] >= 0: q.append(a)
            if x[a] * x[b] < 0: q.append(at(a, b))
        if len(q) > 2 and max(x[i] if i < len(x) else 0 for i in q) > 1e-6: T += [(q[0], q[i], q[i + 1]) for i in range(1, len(q) - 1)]
    V, N, T = np.array(V), np.array(N), np.array(T); V[len(v):, 0] = 0; u = np.unique(T); m = -np.ones(len(V), int); m[u] = np.arange(len(u)); V, N, T = V[u], N[u], m[T]; mid = V[:, 0] == 0; N[mid, 0] = 0; k = np.where(mid, np.arange(len(V)), len(V) + np.cumsum(~mid) - 1)
    return np.r_[V, V[~mid] * [-1, 1, 1]], np.r_[T, k[T][:, ::-1]], unit(np.r_[N, N[~mid] * [-1, 1, 1]])
def atneck(v, t, n, near=.0045, least=.0030):
    """David's young man has a slimmer neck than the figure: the cloth round the neck is moved out until it lies on the figure's own neck and shoulders, and the cloth beside it follows softly"""
    E = np.unique(np.sort(np.r_[t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]], 1), axis=0); neck = max(loops(t)[1:4], key=lambda l: v[l, 2].mean()); want = np.full(len(v), near); want[neck] = least; n0 = normals(v, t)
    seen = ss(1.20, 1.23, v[:, 2]) * fall(np.hypot(v[:, 0], v[:, 1] - NC[1]), .105, .125); room = ss(1.16, 1.24, v[:, 2]) * fall(np.abs(v[:, 0]), .11, .17)
    for _ in range(4):
        _, hn, h = skin_at(v); d = D = np.maximum(want - h, 0) * seen
        for _ in range(40): D = np.maximum(lap(D[:, None], E, room, 1)[:, 0], d)
        v = v + hn * D[:, None]
    return v, t, unit(n + (normals(v, t) - n0))
def tee():
    v, t, n = atneck(*twohalves(*RAW("tee"))); e = [v[l] for l in loops(t)[:4]]; tr = cKDTree(np.concatenate(e)); v, t, n = finer(v, t, n, lambda q: tr.query(q)[0] < .024); p = piece(v, t, N=n, x=.5 * ((np.abs(v[:, 0]) > .150) & (along(v) > .02))); Ls = loops(t); hem = Ls[0]; neck = max(Ls[1:4], key=lambda l: v[l, 2].mean()); sl = [l for l in Ls[1:4] if l is not neck]
    D = np.stack([edgedist(v, t, l) for l in [hem, neck, *sl]], 1); p["uv"] = np.c_[np.minimum(D[:, [0, 2, 3]].min(1), .06) / .06, np.minimum(D[:, 1], .06) / .06]      # metres from the hems and from the neck, for the seams
    out = [p, inside(p, hem, [(lambda q: q * [.975, .97, 1] + [0, 0, .010], .3), (lambda q: q * [.955, .95, 1] + [0, .001, .045], .1)]), inside(p, neck, [(lambda q: (q - [0, NC[1], 0]) * [.97, .97, 1] + [0, NC[1], -.012], .5), (lambda q: (q - [0, NC[1], 0]) * [1.02, 1.02, 1] + [0, NC[1], -.040], .3)])]
    for l in sl: s = np.sign(v[l, 0].mean()); d = ARMD * [s, 1, 1]; c = v[l].mean(0); out.append(inside(p, l, [(lambda q, c=c, d=d: c + (q - c) * .94 - d * .008, .3), (lambda q, c=c, d=d: c + (q - c) * .90 - d * .045, .1)]))
    return glue(*out)
def roomy(g, more=.007):
    """the sleeves of a close T-shirt, a little wider towards the hem: when the arm is lifted one sees into them, and the arm must have room there"""
    V = g["V"].copy(); s = np.where(V[:, 0] < 0, -1., 1.)[:, None] * [1, 0, 0] + [0, 1, 1]; a = along(V); r = V * s - SHOULDER - a[:, None] * ARMD; i = np.nonzero((g["c"][:, 2] > .25) & (g["c"][:, 2] < .8) & (a > .02))[0]; e1 = unit(np.cross(ARMD, [0, 1, 0])); e = np.stack([e1, np.cross(ARMD, e1)]); q = r[i] @ e.T
    b = np.clip((a[i] / .012).astype(int), 0, 9); mid = np.array([[(q[b == k, j].min() + q[b == k, j].max()) / 2 for j in (0, 1)] for k in np.unique(b)]); f = [np.polyfit((np.unique(b) + .5) * .012, mid[:, j], 1) for j in (0, 1)]; d = q - np.stack([np.polyval(f[j], a[i]) for j in (0, 1)], 1)
    V[i] += (d / np.maximum(np.linalg.norm(d, axis=1), .004)[:, None] @ e) * (more * ss(.02, .07, a[i]))[:, None] * s[i]; return {**g, "V": V}
def waistup(p, L):
    """the waist goes on up under the top"""
    m = p["V"][L].mean(0); q = inside(p, L, [(lambda q: m + (q - m) * [.965, .955, 1] + [0, 0, .018], 1.), (lambda q: m + (q - m) * [.935, .92, 1] + [0, 0, .040], 1.), (lambda q: m + (q - m) * [.90, .88, 1] + [0, 0, .062], 1.)]); q["ao"][:] = 1; q["N"] = normals(q["V"], q["T"]); return q
def turnup(v, t, l, h=.036, out=.0036, n=80):
    """a turned-up leg: the cloth folds outwards at the hem and shows its lighter inside (extra = .5); uv = metres from its upper edge (6 cm = 1), and once round"""
    P = around(v[l], n, 14); P = turned(P, [0, 0, 1]); c = P.mean(0); d = P - c; d[:, 2] = 0; d = unit(d); r = Rays((v, t)); zs = np.linspace(-.002, h + .004, 9); R = np.stack([np.minimum(r.dist(c + [0, 0, 1.] * (P[:, 2:] - c[2] + z), d, .02), .09) for z in zs], 1); R = np.maximum.accumulate(R, 1); R[R < .02] = np.median(R)
    for _ in range(10): R = .25 * np.roll(R, 1, 0) + .5 * R + .25 * np.roll(R, -1, 0)
    R = np.maximum(R, R.mean(1, keepdims=True) * .5 + R * .5); at = lambda z: np.array([np.interp(z, zs, q) for q in R]); pr = [(.010, -.0055), (.002, -.0035), (-.0010, .0004), (.0000, out * .75), (.0030, out), (h * .5, out * 1.10), (h - .0030, out), (h, out * .55), (h - .0010, -.0006)]
    V = np.stack([np.c_[c[:2] + d[:, :2] * (at(max(z, .002)) + o)[:, None], P[:, 2] + z] for z, o in pr], 1).reshape(-1, 3); k = len(pr); T = grid(n, k, True); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); g = T[:, 0] % k == 5; T = T if (f[g] * (V[T[g, 0]] - c)).sum() > 0 else T[:, ::-1]
    e = np.array([h - z for z, _ in pr]); e[-1] = 0; a = np.arange(n) / n; V = np.r_[V, V[:k]]; T = np.where((T[:, [0]] // k == n - 1) & (T < k) if False else np.zeros_like(T, bool), T + n * k, T); w = np.zeros(len(T), bool)
    for i, q in enumerate(T): w[i] = (q // k).max() - (q // k).min() > 1
    T[w] = np.where(T[w] < k, T[w] + n * k, T[w]); N_ = normals(np.asarray(V), T); N_[:k] = N_[-k:] = unit(N_[:k] + N_[-k:]); return piece(V, T, x=.5, N=N_, uv=np.c_[np.tile(np.minimum(e, .06) / .06, n + 1), np.repeat(np.r_[a, 1], k)])
def scanned():
    """the jeans of the scan: what lies at the waist under tops and skirts is measured on them"""
    v, t, n = RAW("jeans"); k = fall(np.abs(v[:, 2] - .447), .016, .044); v = lap(v, edges_of(t), k, 16); n = unit(n * (1 - k[:, None]) + normals(v, t) * k[:, None]); Ls = loops(t);      # the scan has a small, sharp fold at the knees
    w = max(Ls[:3], key=lambda l: v[l, 2].mean()); cuffs = [l for l in Ls[:3] if l is not w]; D = np.stack([edgedist(v, t, l) for l in cuffs], 1).min(1)
    p = piece(v, t, N=n, uv=np.c_[np.minimum(D, .06) / .06, np.zeros(len(v))]); return glue(p, waistup(p, w), *[turnup(v, t, l) for l in cuffs])
def jeans(): from trousers import denimlegs; return denimlegs("jeans")
def mirrored(p): q = dict(p); s = np.array([-1, 1, 1]); q["V"], q["N"], q["T"] = p["V"] * s, p["N"] * s, p["T"][:, ::-1]; return glue(p, q)
def parted(*named):
    """glues pieces and remembers where each one starts, so that others can hide it"""
    k, parts = 0, []
    for n, p in named: parts.append([n, k, len(p["T"]) * 3]); k += len(p["T"]) * 3
    return dict(glue(*[p for _, p in named]), parts=parts)
def rows_(R, **k):
    """a surface through closed rings of points (each m x 3)"""
    X = np.stack(R, 1); m, n = X.shape[:2]; V = X.reshape(-1, 3); T = grid(m, n, True); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); c = X.mean((0, 1)); q = T[:, 0] % n < n // 2; T = T if (f[q][:, :2] * (V[T[q, 0]] - c)[:, :2]).sum() > 0 else T[:, ::-1]; return piece(V, T, **k)
def legr(a, z):
    """how far the left ankle reaches from its middle (.110, .068) at an angle (0 = forward) and a height"""
    n = len(a); d = np.c_[np.sin(a), -np.cos(a), 0 * a]; r = Rays((P0, T0)).dist(np.c_[np.tile([.110, .068], (n, 1)), np.full(n, max(z, .092))], d, .05); return np.convolve(np.r_[r[-3:], r, r[:3]], np.ones(7) / 7, "valid")
def sock(top=.158, low=.070):
    """a ribbed sock from inside the shoe up to `top`"""
    out = []; a = np.linspace(0, 2 * np.pi, 40, endpoint=False); D = np.c_[np.sin(a), -np.cos(a)]; hs = np.r_[np.linspace(low, top - .016, 7), top - .014, top - .008, top - .002, top, top - .001]
    for i, z in enumerate(hs): out.append(np.c_[[.110, .068] + D * (legr(a, z) + .0030 + (.0014 if 7 <= i < 10 else 0) - (.003 if i == 11 else 0))[:, None], np.full(40, z)])
    return rows_(out, x=.75, ao=np.tile(np.r_[np.linspace(.45, 1, 4) if low < .1 else np.ones(4), np.ones(len(hs) - 4)], 40))
LEGA = np.linspace(0, 2 * np.pi, 72, endpoint=False)
def footline(y): return np.interp(y, [-.12, -.06, 0, .06, .12], [.139, .134, .125, .114, .107])     # the middle of the left foot, seen from above

# ---------- pieces that are added to the draped shapes ----------
def grid(nu, nv, closed=False, flip=False):
    i, j = np.meshgrid(np.arange(nu if closed else nu - 1), np.arange(nv - 1), indexing="ij"); i, j = i.ravel(), j.ravel(); a, b = i * nv + j, (i + 1) % nu * nv + j; T = np.concatenate([np.c_[a, b, b + 1], np.c_[a, b + 1, a + 1]]); return T[:, ::-1] if flip else T
def around(P, n=96, it=8):
    """an even, calm ring of points along a loop"""
    P = np.asarray(P); L = np.r_[0, np.cumsum(np.linalg.norm(np.roll(P, -1, 0) - P, axis=1))]; t = np.linspace(0, L[-1], n, endpoint=False); P = np.r_[P, P[:1]]; q = np.stack([np.interp(t, L, P[:, j]) for j in range(3)], 1)
    for _ in range(it): q = .25 * np.roll(q, 1, 0) + .5 * q + .25 * np.roll(q, -1, 0)
    return q
def turned(P, up): return P if np.cross(P - P.mean(0), np.roll(P, -1, 0) - P).sum(0) @ np.asarray(up, float) > 0 else P[::-1]        # counter-clockwise seen from above `up`
def band(L, up, h, out=.003, puff=.0045, tight=1., n=110, ribs=0, col=(0, 0), prof=None, it=8):
    """a ribbed cuff, waistband or collar along a loop, h metres high, going from the loop in the direction -up"""
    up = unit(up); P = turned(around(L, n, it), up); c = P.mean(0); r = P - c; r -= np.outer(r @ up, up); rn = unit(r); prof = prof or [(.12, -.005), (.08, .002), (0, .0035 + puff * .3), (-.25, .0045 + puff * .85), (-.5, .0045 + puff), (-.75, .0045 + puff * .8), (-.95, .002), (-1, -.002), (-.96, -.0065), (-.6, -.0075)]
    V = np.stack([P + up * a * h + rn * (o + out) - r * ((1 - tight) * np.clip(-a * 1.4, 0, 1)) for a, o in prof], 1).reshape(-1, 3); k = len(prof); T = grid(n, k, True); ln = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1).sum(); ribs = ribs or max(8, round(ln / .0082))
    return ribbed(V, n, k, ribs, col, lambda v: v - c - np.outer((v - c) @ up, up))
def ribbed(V, n, k, ribs, col, out):
    """a band of n columns with k points each as a piece with ribs; out(places) = which way is outwards there"""
    u = np.repeat(np.arange(n) / n, k); uv = np.c_[u, np.tile(np.linspace(0, 1, k), n)]
    # one more row, so that the ribs meet where the loop closes
    V = np.r_[V, V[:k]]; uv = np.c_[np.r_[uv[:, 0], np.ones(k)] * ribs / 256, np.r_[uv[:, 1], uv[:k, 1]]]; T = grid(n + 1, k); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f * out(V[T[:, 0]])).sum() > 0 else T[:, ::-1]
    p = piece(V, T, col[0], col[1], 1., uv); p["N"][:k] = p["N"][-k:] = unit(p["N"][:k] + p["N"][-k:]); return p
def fold(c, L, depth=.006, thick=.0026):
    """turns an open edge inwards, so that the cloth shows a thickness"""
    L = np.asarray(L); A = adj(len(c.v), edges_of(c.q)); n = normals(c.v, quads2tris(c.v, c.q))[L]; inn = np.ones(len(c.v)); inn[L] = 0; w = np.maximum(np.asarray(A[L] @ inn).ravel(), 1e-9); d = unit(np.asarray(A[L] @ (c.v * inn[:, None])) / w[:, None] - c.v[L]) * (w > .5)[:, None]; p = c.v[L]      # a corner point has only the edge beside it: it goes the way its neighbours go
    for _ in range(4): n = unit(np.roll(n, 1, 0) + n + np.roll(n, -1, 0)); d = unit(np.roll(d, 1, 0) + d + np.roll(d, -1, 0))
    V = np.stack([p, p - d * .0015 - n * thick * .5, p + d * .001 - n * thick, p + d * depth - n * (thick + .001)], 1).reshape(-1, 3); T = grid(len(L), 4, True); m = len(L); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f * (-d[T[:, 0] // 4] + 0 * n[T[:, 0] // 4])).sum() > 0 else T[:, ::-1]; return piece(V, T, ao=np.tile([-.95, -.9, -.6, -.4], m))
def beside(v, body=1, inn=.020, z=(1.125, 1.065)):
    """where the cloth of a top takes its weights from: beside the arms (`body`) a little further in, so that it goes with the body and doesn't lift like a wing with the arm that is close to it"""
    x = np.abs(v[:, 0]); return v - np.c_[np.sign(v[:, 0]) * inn * body * ss(.10, .14, x) * ss(*z, v[:, 2]) * ss(.86, .94, v[:, 2]), np.zeros((len(v), 2))]
# how much each cut is creased from the arms down the back and to the chest, on top of what the simulation gives (folds.py). `coat` is quilted, so it stays smooth, and the front of the hoodie is as David chose it
CREASES = {"hoodie": dict(arms=1.5), "sweater": dict(arms=1.7, chest=1., over=.008), "jacket": dict(arms=1.9, chest=1.3, hips=.6, over=.008), "longtee": dict(arms=2., chest=1.9, waist=1.8, hips=1.3, wide=.9, pipes=.8), "tee": dict(arms=2., chest=2., waist=2., hips=1.4, wide=.88, pipes=.9), **{n: dict(arms=2.2, chest=1.5, hips=1.6, waist=1.3, wide=1.1, pipes=1.) for n in ("coat-hip", "coat-mid", "coat-long")}}
class Shell:
    def __init__(s, name, like=None):
        """like = which way it creases (0 = just as it was cut). Left out, it follows from the function that asks for the shell, so that a jumper, a cardigan and a zipped hoodie from the same cut don't have the same folds in the same places; every other one is turned left to right"""
        s.name = name; s.v, s.q, s.arm = load(name); s.flat = unfolded(name)
        if name in CREASES:
            if like is None: who = sys._getframe(1).f_code.co_name; like = 0 if name == "hoodie" and who in ("top_hoodie", "top_blouse") else zlib.crc32(who.encode()) % 89
            if like % 2: s.v, s.flat, s.q = s.v * [-1, 1, 1], s.flat * [-1, 1, 1], s.q[:, ::-1]
            s.v = creased(s.v, s.q, s.arm, s.flat, like=like, **CREASES[name])
    rim = Cloth.rim
    def open_(s):
        """the points on all open edges"""
        H = np.concatenate([s.q[:, [i, (i + 1) % 4]] for i in range(4)]); k, n = np.unique(np.sort(H, 1), axis=0, return_counts=True); return np.unique(k[n == 1])
    def smooth_(s, it, w=1.):
        if s.flat is not None: w = np.broadcast_to(w, len(s.v)).astype(float).copy(); w[s.open_()] = 0      # tailor.py cuts the edges clean, so they stay as they are
        s.v = lap(s.v, edges_of(s.q), w, it); return s
    def p(s):
        """as a piece. uv = how far (6 cm = 1) the open edges below the neck and the armholes are, for the seams. Deep in the armpit the body lies close to another part of the armhole, straight through the air, so there the way along the cloth counts too"""
        e = edges_of(s.q); ah = np.unique(e[s.arm[e[:, 0]] != s.arm[e[:, 1]]].ravel()); ah = ah[s.arm[ah]]; rim = [i for l in s.rim(lambda p: (p[:, 2] < 1.0) | (np.abs(p[:, 0]) > .2)) for i in l]; F = s.v if s.flat is None else s.flat; far = lambda L, F=F: np.minimum(cKDTree(F[L]).query(F)[0], .06) / .06 if len(L) else np.ones(len(F)); hole = far(ah)
        if len(ah): hole = np.maximum(hole, np.minimum(.65 * dijkstra(coo_matrix((np.linalg.norm(F[e[:, 0]] - F[e[:, 1]], axis=1), e.T), (len(F), len(F))).tocsr(), directed=False, indices=ah, min_only=True), .06) / .06)
        return piece(s.v, quads2tris(s.v, s.q), x=.5 * s.arm, uv=np.c_[far(rim, s.v if s.name in ("tee", "longtee") else F), hole]) | dict(at=beside(s.v, ~s.arm)) | ({} if s.flat is None else dict(flat=s.flat))
    def cut(s, keep): f = keep[s.q].all(1); q = s.q[f]; u = np.unique(q); m = -np.ones(len(s.v), int); m[u] = np.arange(len(u)); s.v, s.arm, s.q, s.flat = s.v[u], s.arm[u], m[q], None if s.flat is None else s.flat[u]; return s
def side(s): return lambda p: (p[:, 0] * s > .16) & (p[:, 2] > .76)      # the end of a sleeve, long or short
HEMSIDE = lambda p: (np.abs(p[:, 0]) < .22) & (p[:, 2] < 1.0); NECKSIDE = lambda p: (np.abs(p[:, 0]) < .13) & (p[:, 2] > 1.17)
def loose(c, top=.86, least=.013, near=.0065):
    """tops keep clear of the hips, so that trousers and skirts fit under them"""
    d, i = cKDTree(P0).query(c.v, k=6); w = 1 / (d + 1e-3) ** 2; w /= w.sum(1)[:, None]; hp, hn = (P0[i] * w[..., None]).sum(1), unit((NB[i] * w[..., None]).sum(1)); h = ((c.v - hp) * hn).sum(1); m = ~c.arm * fall(c.v[:, 2], top, top + .08); out = np.maximum(np.maximum(least - h, 0) * m, np.maximum(near - h, 0))
    if c.flat is not None: out = out * np.maximum(ss(.72, .77, c.v[:, 2]), c.arm)      # a long coat hangs clear of the legs already
    c.v = c.v + hn * out[:, None]; return c.smooth_(3, m * .5)
FLAT_ = [(.35, -.003), (.30, .0012), (0, .0022), (-.45, .0026), (-.9, .0018), (-1, -.0002), (-.96, -.0030), (-.5, -.0040)]
def skin(X):
    """which way is out from the skin at some places near it, and how far from it they are"""
    d, i = cKDTree(P0).query(X, k=6); w = 1 / (d + 1e-3) ** 2; w /= w.sum(1)[:, None]; n = unit((NB[i] * w[..., None]).sum(1)); return n, ((X - (P0[i] * w[..., None]).sum(1)) * n).sum(1)
def neckband(c, h, prof, out=.0005, close=.0045, n=90, it=2, ribs=0, col=(0, 0)):
    """the band round the neck. It lies on the shoulders and round the neck, `close` metres from the skin at its upper edge, instead of standing straight up"""
    P = turned(around(c.v[c.rim(NECKSIDE)[0]], n, it), [0, 0, 1]); m = P.mean(0) + [0, 0, .05]; N, g0 = skin(P); u = np.cross(unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)), N); u = unit(relaxed(u if (u * (m - P)).sum() > 0 else -u, 10)); R = []
    for a, o in prof:
        X = P - u * a * h
        for _ in range(3): d, g = skin(X); X = X + d * (g0 + (close - g0) * np.clip(-a, 0, 1) - g)[:, None]
        R.append((relaxed(X, 12), unit(relaxed(d, 12)), o + out))      # one calm line all the way round, also where neck and shoulder meet
    # where the cloth under its lower edge stands out more than the band, the band goes over it
    r = Rays((c.v, quads2tris(c.v, c.q))); b = np.max([.02 - r.dist(X + d * .02, -d, .02) + .0008 - o for (X, d, o), (a, _) in zip(R, prof) if a >= 0 and o > 0], 0); b = gaussian_filter1d(np.maximum(maximum_filter1d(b, 5, mode="wrap"), 0), 2.5, mode="wrap")
    k = len(prof); ln = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1).sum(); return ribbed(np.stack([X + d * (o + b * min(1, 1 + a / .9))[:, None] for (X, d, o), (a, _) in zip(R, prof)], 1).reshape(-1, 3), n, k, ribs or max(8, round(ln / .0082)), col, lambda v: skin(v)[0])
def cuffs(c, h=.034, tight=.90, col=(0, 0)):
    return [band(c.v[c.rim(side(s))[0]], FORE * [s, 1, 1], h, tight=tight, n=56, col=col) for s in (1, -1)]
def tube(P, r, seg=8, b=0., c=0., x=0.):
    P = np.asarray(P, float); tg = unit(np.gradient(P, axis=0)); N = unit(np.cross(tg, [.3, .2, 1])); B = np.cross(tg, N); a = np.linspace(0, 2 * np.pi, seg, endpoint=False); R = np.broadcast_to(r, len(P)); V = (P[:, None] + (N[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]) * R[:, None, None]).reshape(-1, 3)
    n = len(P); i, j = np.meshgrid(np.arange(n - 1), np.arange(seg), indexing="ij"); i, j = i.ravel(), j.ravel(); q = lambda i, j: i * seg + j % seg; T = np.concatenate([np.c_[q(i, j), q(i + 1, j + 1), q(i + 1, j)], np.c_[q(i, j), q(i, j + 1), q(i + 1, j + 1)]]); V = np.r_[V, P[[0, -1]]]; e = len(V); T = np.r_[T, [(e - 2, (k + 1) % seg, k) for k in range(seg)], [(e - 1, (n - 1) * seg + k, (n - 1) * seg + (k + 1) % seg) for k in range(seg)]]
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f[:len(f) // 2] * (V[T[:len(f) // 2, 0]] - P[np.minimum(T[:len(f) // 2, 0] // seg, n - 1)])).sum() > 0 else T[:, ::-1]; return piece(V, T, b, c, x)

def hood(A=96, K=32):
    """the hood lies in folds round the neck and down the back"""
    a = 2 * np.pi * np.arange(A) / A; bk = (.5 - .5 * np.cos(a)) ** 1.15; d = np.c_[np.sin(a), -np.cos(a), 0 * a]; fr = np.exp(-(np.minimum(a, 2 * np.pi - a) / .55) ** 2); base = np.c_[.073 * np.sin(a), .046 - .080 * np.cos(a) + .010 * bk - .004 * fr, 1.236 + .052 * bk + .014 * np.sin(a) ** 2 - .030 * fr]; R = .016 + .034 * bk; H = .030 + .050 * bk
    t = 2 * np.pi * np.arange(K) / K; aa, tt = a[:, None], t[None]; x = np.cos(tt) * R[:, None] + R[:, None] * .80; y = np.sin(tt) * H[:, None] * .5 - .030 * bk[:, None] * (np.cos(tt) * .5 + .5) + .012; wr = .0026 * np.sin(5 * aa + 2.2 * np.sin(2 * tt)) * (.4 + bk[:, None]) + .0022 * np.sin(9 * aa + 3 * np.cos(tt)) * bk[:, None]
    lip = .0035 * np.exp(-((np.angle(np.exp(1j * (tt - 2.05)))) / .20) ** 2); x = x + lip * np.cos(tt); y = y + lip * np.sin(tt); th = -.95 * bk[:, None] ** 1.5 - .10; x, y = x * np.cos(th) - (y + .02 * bk[:, None]) * np.sin(th), x * np.sin(th) + (y + .02 * bk[:, None]) * np.cos(th); V = base[:, None] + d[:, None] * (x + wr)[..., None] + np.array([0, 0, 1.]) * (y + wr)[..., None]; V = V.reshape(-1, 3)
    i, j = np.meshgrid(np.arange(A), np.arange(K), indexing="ij"); i, j = i.ravel(), j.ravel(); q = lambda i, j: i % A * K + j % K; T = np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]]); arc = np.abs(np.angle(np.exp(1j * (tt - 2.05)))) * np.hypot(R, H * .5)[:, None]; return piece(V, T, uv=np.c_[np.minimum(np.broadcast_to(arc, (A, K)).ravel(), .06) / .06, np.zeros(A * K)])
def resting(s, over, reach=.022, least=.64):
    """a piece that another one lies on: under it and beside it the light never goes below `least`, or the dark points underneath would show as teeth along its edge"""
    d, i = cKDTree(over["V"]).query(s["V"]); deep = (((s["V"] - over["V"][i]) * over["N"][i]).sum(1) < 0) & (d < .06); s["ao"] = np.where(deep | (d < reach), 1 + least, s["ao"]); return s
def onfront(r, x, z, lift, near=None):
    o = np.stack([x, np.full_like(x, -.6), z], -1).reshape(-1, 3); p, n, ok = r.hit(o, [0, 1., 0]); return p + n * lift, n
def pocket(sh, z0, w0=.094, w1=.060, h=.112):
    """a kangaroo pocket: sewn on at the top, the bottom and the lower sides, open at the slanted sides. Its edges are as thick as cloth: where it is sewn on they go straight down into the hoodie, so the line round it is clean also over folds"""
    r = Rays((sh["V"], sh["T"])); d = np.array([0, 0, .0009, .0024, .0048, .0074]); nu_, nv_ = d / w0, d / h; us, vs = np.r_[nu_ - 1, np.linspace(.0102 / w0 - 1, 1 - .0102 / w0, 33), 1 - nu_[::-1]], np.r_[nv_, np.linspace(.0102 / h, 1 - .0102 / h, 19), 1 - nv_[::-1]]; nu, nv = len(us), len(vs); u, v = np.meshgrid(us, vs, indexing="ij"); T = grid(nu, nv); E = edges_of(T)      # the net is denser along the edges, and as dense both ways, so the stitches turn the corners cleanly
    wide = lambda v: w0 + (w1 - w0) * ss(.22, .96, v); x = u * wide(v); z = z0 + v * h; p, n = onfront(r, x, z, 0); q = lap(p, E, 1., 14); e = np.maximum(np.abs(u) ** 6, np.abs(2 * v - 1) ** 8).reshape(-1)[:, None]; n = unit(lap(n, E, 1., 10)); p = p + n * (np.maximum(((q - p) * n).sum(1), 0) * (1 - e[:, 0]))[:, None]      # it spans the hollows and lies on the ridges
    gap = (ss(.20, .34, v) * ss(.97, .86, v)).reshape(-1); top = .0044 + .0022 * gap * np.abs(u).reshape(-1) ** 5; i, j = (q.ravel() for q in np.meshgrid(np.arange(nu), np.arange(nv), indexing="ij")); fall_ = lambda k, foot: np.where(k == 0, foot, np.array([0, .0013, .0003, 0])[np.minimum(k, 3)])      # the way down at an edge: a round corner, then straight to its foot
    up = top - np.maximum(fall_(np.minimum(i, nu - 1 - i), (top + .0014) * (1 - gap) + .0026 * gap), fall_(np.minimum(j, nv - 1 - j), top + .0014)); V = p + n * up[:, None]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]
    edge = np.minimum.reduce([(wide(v) - np.abs(x)) * .93, v * h, (1 - v) * h]).reshape(-1); out = [piece(V, T, uv=np.c_[np.minimum(edge, .06) / .06, np.zeros(len(V))])]
    for s_ in (0, nu - 1):      # the slanted edges go in under the pocket, where it is dark
        k = s_ * nv + np.arange(nv); L, N_, G = V[k], n[k], gap[k][:, None]; X = np.array([1. if s_ == 0 else -1., 0, 0]); R = np.stack([L, L + X * .0015 - N_ * .0006 * G, L + X * .0100 - N_ * .0034 * G], 1).reshape(-1, 3); T = grid(nv, 3); f = np.cross(R[T[:, 1]] - R[T[:, 0]], R[T[:, 2]] - R[T[:, 0]]); T = T if (f @ -X).sum() > 0 else T[:, ::-1]; out.append(piece(R, T, ao=np.tile([-.80, -.45, -.12], nv)))
    return glue(*out)
def ring(c, n, r, w, seg=22, **k):
    """a small eyelet: a ring round c, lying on a surface with the normal n"""
    a = np.linspace(0, 2 * np.pi, seg, endpoint=False); u = unit(np.cross(n, [0, 0, 1.])); v = np.cross(n, u); m = np.linspace(0, 2 * np.pi, 8, endpoint=False); e = np.cos(a)[:, None] * u + np.sin(a)[:, None] * v; V = (c + e[:, None] * (r + w * np.cos(m))[None, :, None] + n * (w * .8 * np.sin(m))[None, :, None]).reshape(-1, 3)
    i, j = (q.ravel() for q in np.meshgrid(np.arange(seg), np.arange(8), indexing="ij")); q = lambda i, j: i % seg * 8 + j % 8; T = np.r_[np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); o = V[T].mean(1) - c; o -= unit(o - np.outer(o @ n, n)) * r; return piece(V, T if (f * o).sum() > 0 else T[:, ::-1], **k)
def strings(sh, z=1.219, L=.128):
    """the hood's two strings: each comes out of an eyelet, hangs down over the chest and ends in a tip"""
    r = Rays((sh["V"], sh["T"])); out = []
    for s in (1, -1):
        c, n = onfront(r, np.array([s * .030]), np.array([z]), 0); c, n = c[0], n[0]; out += [ring(c + n * .0006, n, .0052, .0014, b=1.), ring(c + n * .0003, n, .0020, .0022, ao=-.12)]
        t = np.linspace(0, 1, 30); x = s * (.030 - .003 * np.sin(np.pi * np.minimum(t * 1.6, 1)) + .003 * np.sin(t * 5 + s) * t); q = z - .002 - L * t - (.007 if s > 0 else 0) * t; p, m = onfront(r, x, q, .0036); y = np.minimum.accumulate(p[::-1, 1])[::-1]; p[:, 1] = np.where(t < .35, np.minimum(p[:, 1], np.interp(t, [0, .10, .35], [p[0, 1], min(p[:8, 1]), y[10]])), p[:, 1])
        for _ in range(6): p[1:-1] = .25 * p[:-2] + .5 * p[1:-1] + .25 * p[2:]
        p = np.r_[[c - n * .004, c + n * .0030], p[1:]]; out += [tube(p, .0031, 8, c=1.), tube([p[-1] + [0, 0, .004], p[-1] + [0, 0, .0035], p[-1] + [0, 0, -.012], p[-1] + [0, 0, -.0125]], [.0030, .0041, .0041, .0030], 10, b=1.)]
    return out
def vcut(c, zv, w0=.0008, w1=.062, top=1.24):
    """cuts a V from the neck down to zv in front, along a clean line; returns the edge loop of the opening"""
    def w(z): k = np.clip((np.asarray(z) - zv) / (top - zv), 0, 1); return w1 * (.7 * k + .3 * k * k * (3 - 2 * k)) + w0
    r = Rays((c.v, quads2tris(c.v, c.q))); c.cut(~((np.abs(c.v[:, 0]) < w(c.v[:, 2])) & (c.v[:, 1] < .01) & (c.v[:, 2] > zv - .01))); L = c.rim(lambda p: p[:, 2] > zv - .03)[0]
    P = c.v[L]; Q = P.copy(); front = (P[:, 1] < .0) & (np.abs(P[:, 0]) < w(P[:, 2]) + .022) & (P[:, 2] < top - .015); Q[front, 2] = np.maximum(P[front, 2], zv - .002); Q[front, 0] = np.sign(P[front, 0]) * np.minimum(w(Q[front, 2]), np.abs(P[front, 0]) + .02); Q[front] = onfront(r, Q[front, 0], Q[front, 2], 0)[0]; fitted(c, L, Q, .020); return L
def cinched(c, z0, pull=.005, reach=.055):
    """drawn in at a height by a string or a belt: there the cloth lies in one calm ring, and it falls free again above and below"""
    a = np.linspace(-np.pi, np.pi, 97)[:-1]; P = loopat(dict(V=c.v, T=quads2tris(c.v, c.q[(~c.arm)[c.q].all(1)])), z0, 96); R = np.hypot(*(P[:, :2] - AXIS).T)
    for _ in range(14): R = .25 * np.roll(R, 1) + .5 * R + .25 * np.roll(R, -1)
    d = c.v[:, :2] - AXIS; r = np.hypot(*d.T); g = np.arctan2(d[:, 0], -d[:, 1]); k = fall(np.abs(c.v[:, 2] - z0), .012, reach) * ~c.arm; want = np.interp(g, np.r_[a, np.pi], np.r_[R, R[0]]) - pull; c.v[:, :2] = AXIS + d * (1 + k * (want / np.maximum(r, 1e-6) - 1))[:, None]; return c
def longat(c, p):
    """a long coat takes its weights below the waist from inside hips and legs, never from the hands beside it"""
    v = c.v; k = 1 - .45 * ss(.86, .78, v[:, 2]) * ~c.arm; a = p["at"].copy(); a[:, :2] = AXIS + (a[:, :2] - AXIS) * k[:, None]; p["at"] = a; return p
def loopat(p, z, n=110):
    """a loop round a garment at a height"""
    a = np.linspace(-np.pi, np.pi, n, endpoint=False); d = np.c_[np.sin(a), -np.cos(a), 0 * a]; o = np.c_[AXIS + d[:, :2] * .24, np.full(n, z)]; return np.c_[AXIS + d[:, :2] * (.24 - Rays((p["V"], p["T"])).dist(o, -d, .24))[:, None], np.full(n, z)]
CUFF = [(.10, -.004), (.05, .0015), (0, .0030), (-.25, .0050), (-.5, .0056), (-.75, .0048), (-.95, .002), (-1, -.002), (-.96, -.0065), (-.6, -.0075)]
def top_hoodie():
    c = loose(Shell("hoodie")); c.smooth_(14, fall(np.abs(c.v[:, 0]), .012, .05) * ss(.95, 1.02, c.v[:, 2]) * ~c.arm); s = c.p(); h = hood(); a = np.arctan2(c.v[:, 0], .046 - c.v[:, 1]); rb = np.hypot(.073 * np.sin(a), .080 * np.cos(a))
    s["c"][:, 1] = (np.hypot(c.v[:, 0], c.v[:, 1] - .046) < rb + .013 + .016 * np.exp(-(a / .8) ** 2)) * (c.v[:, 2] > 1.17) * ~c.arm                    # a white T-shirt shows in the neck; its edge lies hidden under the hood
    pk_ = pocket(s, .838); s = resting(resting(s, hood(288, 96)), pk_, .012, .80); a = glue(s, h); st = strings(a); hem = c.v[c.rim(HEMSIDE)[0]]; b = glue(s, band(hem, [0, 0, 1], .050, out=-.001, tight=.955, prof=CUFF), *[band(c.v[c.rim(side(s_))[0]], FORE * [s_, 1, 1], .040, out=-.001, tight=.90, n=56, prof=CUFF) for s_ in (1, -1)], pk_)
    return dict(glue(b, h, *st), thin=sum(len(q["T"]) for q in st), parts=[["hoodie", 0, len(b["T"]) * 3], ["hood", len(b["T"]) * 3, -1]])

# ---------- more clothes on the same body ----------
def skin_at(V, k=6):
    """the nearest skin: a point on it, its normal, and how far outside it V is"""
    d, i = cKDTree(P0).query(V, k=k); w = 1 / (d + 1e-3) ** 2; w /= w.sum(1)[:, None]; hp, hn = (P0[i] * w[..., None]).sum(1), unit((NB[i] * w[..., None]).sum(1)); return hp, hn, ((V - hp) * hn).sum(1)
def besides(p, over):
    """where a sleeve is beside a vest and not under it: it shows when the arm is lifted"""
    return (p["c"][:, 2] > .25) & (p["c"][:, 2] < .8) & (p["V"][:, 2] < 1.14) & (np.abs(over["V"][:, 0]).max() < .20)
def beneath(p, over, edge=.018, gap=.0030):
    """what shows of a garment that another one is worn over: the cloth well inside the other one is left out, and near its edges it lies `gap` under it, so it never comes through"""
    V, n = p["V"].copy(), p["N"]; r = Rays((over["V"], over["T"])); out = r.dist(V + n * .0005, n, .05); at, m, ok = r.hit(V, -n); inn = np.where(ok, np.linalg.norm(at - V, axis=1), 9.); under = out < .05; through = ~under & (inn < .022) & ((m * n).sum(1) > .3); hid = under | through; hid &= ~besides(p, over); bare = V[~hid]; far = cKDTree(bare).query(V)[0] > edge if len(bare) else hid
    E = np.unique(np.sort(np.r_[p["T"][:, [0, 1]], p["T"][:, [1, 2]], p["T"][:, [2, 0]]], 1), axis=0); push = np.where(through, inn + gap, np.where(under, np.maximum(gap - out, 0), 0)); push = np.maximum(lap(push[:, None], E, 1., 3)[:, 0], push); V = V - n * push[:, None]
    f = ~(hid & far)[p["T"]].all(1); u = np.unique(p["T"][f]); k = -np.ones(len(V), int); k[u] = np.arange(len(u)); q = {a: (V if a == "V" else p[a])[u] for a in p if a in ("V", "N", "c", "uv", "ao", "at", "flat")}; q["T"] = k[p["T"][f]]; return q
AXIS = np.array([.001, .026]); _WAIST = None
def waistr(a, z):
    """how far out the jeans reach at an angle (0 = forward) and a height: the top of every other pair of trousers and skirt has that shape too"""
    global _WAIST
    if _WAIST is None: j = scanned(); _WAIST = Rays((j["V"], j["T"]))
    d = np.stack([np.sin(a), -np.cos(a), 0 * a], -1); o = np.c_[AXIS[0] + d[:, 0] * .4, AXIS[1] + d[:, 1] * .4, np.clip(z, .60, .868)]; return .4 - _WAIST.dist(o, -d, .25)
def waisted(V, lo=.70, hi=.79):
    """the upper edge lies where the jeans lie, so every top fits over it"""
    d = V[:, :2] - AXIS; r = np.hypot(d[:, 0], d[:, 1]); a = np.arctan2(d[:, 0], -d[:, 1]); m = V[:, 2] > lo; k = np.zeros(len(V)); k[m] = ss(lo, hi, V[m, 2]); want = r.copy(); want[m] = waistr(a[m], V[m, 2]); V = V.copy(); V[:, :2] = AXIS + d * (1 + k * (want / np.maximum(r, 1e-6) - 1))[:, None]; return V
def lowshell(n): c = Shell(n); c.cut(c.v[:, 2] < .866); c.v = waisted(c.v); return c
CREW = [(.10, -.003), (.05, .0015), (0, .0026), (-.3, .0042), (-.55, .0046), (-.8, .0036), (-.96, .001), (-1, -.002), (-.96, -.0055), (-.5, -.0065)]
def calm(c, sleeve):
    """no pleat down the middle of the chest, and the last bit of the sleeves lies smooth under the cuff"""
    L = np.concatenate([c.rim(side(s))[0] for s in (1, -1)]); w = fall(np.abs(c.v[:, 0]), .012, .05) * ss(.95, 1.02, c.v[:, 2]) * ~c.arm; c.smooth_(14, w); w = ss(sleeve - .055, sleeve - .012, along(c.v)) * c.arm; w[L] = 0
    if c.flat is not None:      # tailor.py cuts the edges straight, and the folds over the cuffs are wanted. Only the small gathers under the neck go, and the hem runs as evenly as the band that is sewn to it
        c.smooth_(22, fall(np.abs(c.v[:, 0]), .040, .080) * np.where(c.v[:, 1] < .02, ss(1.04, 1.13, c.v[:, 2]), ss(1.17, 1.21, c.v[:, 2])) * ~c.arm)
        if c.name != "hoodie": w = fall(np.abs(c.v[:, 0]), .07, .12) * ~c.arm; c.v[:, 1] += w * np.maximum(-c.v[:, 1] - .106, 0) * .7      # cloth that gathers over a ribbed hem made a round belly in the middle of the front (David: less bending in the middle; the hoodie's shape is the one he chose)
        if c.name != "hoodie": c.v[:, 1:2] = lap(c.v[:, 1:2], edges_of(c.q), fall(np.abs(c.v[:, 0]), .055, .110) * (c.v[:, 1] < .0) * ss(1.09, 1.01, c.v[:, 2]) * ~c.arm, 45)      # and its front rounds off softly to the sides, instead of ending in an edge where the light changes
        if c.name == "tee":      # the turned edge of a short sleeve is stiff: it runs in one calm ring round the arm, without a pleat
            for s in (1, -1):
                L = c.rim(side(s))[0]; t = np.linspace(0, 2 * np.pi, len(L), endpoint=False); A = np.stack([1 + 0 * t, np.cos(t), np.sin(t)], 1); d, i = cKDTree(c.flat[L]).query(c.flat, k=4); w = 1 / (d + 1e-5) ** 2; w /= w.sum(1)[:, None]; w = w * fall(d[:, :1], 0, .050); ring = lambda P: A @ np.linalg.lstsq(A, P, rcond=None)[0]; Q = ring(c.v[L])
                for _ in range(4): n, g = skin(Q); Q = Q + relaxed(n * np.maximum(.010 - g, 0)[:, None], 6)      # not into the arm
                c.v, c.flat = (X + ((R - X[L])[i] * w[..., None]).sum(1) for X, R in ((c.v, Q), (c.flat, ring(c.flat[L]))))
            c.smooth_(40, ss(sleeve - .062, sleeve - .022, along(c.v)) * c.arm)
        return evened(c, c.rim(HEMSIDE)[0], 10, .030)
    for s in (1, -1): l = c.rim(side(s))[0]; c.v[l] = relaxed(c.v[l])
    c.smooth_(24, w); l = c.rim(HEMSIDE)[0]; c.v[l] = relaxed(c.v[l]); w = fall(cKDTree(c.v[l]).query(c.v)[0], .012, .05) * ~c.arm * (c.v[:, 2] < 1); w[l] = 0; return c.smooth_(8, w)
def neckline(c, even=.65, reach=.055):
    """the neck opening in one even slope from the nape down to the front. In the simulation it bends up behind the shoulders and sags at the nape, which gives the neck band two corners. The cloth keeps its distance to the neck"""
    if c.flat is not None:      # tailor.py cuts it as an oval, but where neck and shoulder meet it follows the skin in two small corners: here it becomes one calm line, the same on both sides
        L = c.rim(NECKSIDE)[0]; d = c.v[L, :2] - NC; a = np.arctan2(d[:, 0], -d[:, 1]); A = np.stack([np.cos(k * a) for k in range(4)], 1); even_ = lambda x: A @ np.linalg.lstsq(A, x, rcond=None)[0]; r = even_(np.hypot(*d.T)); Q = np.c_[NC + np.c_[np.sin(a), -np.cos(a)] * r[:, None], even_(c.v[L, 2])]
        for _ in range(5): n, g = skin(Q); Q = Q + relaxed(n * np.maximum(.0070 - g, 0)[:, None], 10) * 1.6
        return fitted(c, L, relaxed(Q, 3), reach)
    P = c.v[c.rim(NECKSIDE)[0]]; m = P.mean(0); a = np.arctan2(P[:, 0] - m[0], P[:, 1] - m[1]); A = np.stack([f(k * a) for k in range(5) for f in (np.cos, np.sin)][:1] + [f(k * a) for k in range(1, 5) for f in (np.cos, np.sin)], 1); k = np.linalg.lstsq(A, P[:, 2], rcond=None)[0]; k[:3] = 0; Q = P - np.c_[P[:, :2] * 0, A @ k * even]; h = skin(P)[1]
    for _ in range(3): n, g = skin(Q); Q = Q + n * (h - g)[:, None]
    D = relaxed(Q - P, 6); d, i = cKDTree(P).query(c.v, k=4); w = 1 / (d + 1e-5) ** 2; w /= w.sum(1)[:, None]; c.v = c.v + (D[i] * w[..., None]).sum(1) * fall(d[:, 0], 0, reach)[:, None]; n, g = skin(c.v); c.v = c.v + n * (np.maximum(.0065 - g, 0) * (d[:, 0] < reach))[:, None]; return c
def relaxed(P, it=14):
    for _ in range(it): P = .25 * np.roll(P, 1, 0) + .5 * P + .25 * np.roll(P, -1, 0)
    return P
def top_knit():
    c = neckline(calm(loose(Shell("sweater")), .388)); s = c.p(); hem = c.v[c.rim(HEMSIDE)[0]]; return glue(s, band(hem, [0, 0, 1], .046, out=-.001, tight=.965, prof=CUFF), *[band(c.v[c.rim(side(s_))[0]], FORE * [s_, 1, 1], .040, out=-.001, tight=.90, n=56, prof=CUFF) for s_ in (1, -1)], neckband(c, .024, CREW, out=.001))
def top_stripe():
    c = neckline(calm(loose(Shell("longtee")), .392)); s_ = c.p(); return glue(s_, lining(s_, c.rim(HEMSIDE)[0], .020, .0026), *[band(c.v[c.rim(side(s))[0]], FORE * [s, 1, 1], .024, out=-.0015, tight=.95, n=56, prof=CREW) for s in (1, -1)], neckband(c, .017, FLAT_, out=.0005))
LEGSIDE = lambda s: (lambda p: (p[:, 2] < .6) & (p[:, 0] * s > 0))
def top_tee():
    """a loose T-shirt: a ribbed band round the neck, turned hems with a row of stitches at the waist and on the sleeves"""
    c = neckline(calm(loose(Shell("tee")), .170)); s_ = c.p(); return glue(s_, *[lining(s_, c.rim(k)[0], .020, .0026) for k in (HEMSIDE, side(1), side(-1))], neckband(c, .017, FLAT_, out=.0005))
def bot_jog():
    c = lowshell("jog"); c.smooth_(60, fall(np.hypot(c.v[:, 0], (c.v[:, 2] - .690) * .8), .030, .100)); return glue(c.p(), *[band(c.v[c.rim(LEGSIDE(s))[0]], [0, 0, 1], .034, out=-.001, tight=.93, n=60, prof=CUFF) for s in (1, -1)])
def clip(v, t, n, h):
    """a clean cut: keeps what lies where h >= 0"""
    V, N, T, new = list(v), list(n), [], {}; h = np.where(np.abs(h) < 4e-4, 0, h)
    def at(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: w = h[a] / (h[a] - h[b]); new[k] = len(V); V.append(v[a] * (1 - w) + v[b] * w); N.append(n[a] * (1 - w) + n[b] * w)
        return new[k]
    for f in t.tolist():
        q = []
        for i in range(3):
            a, b = f[i], f[(i + 1) % 3]
            if h[a] >= 0: q.append(a)
            if h[a] * h[b] < 0: q.append(at(a, b))
        if len(q) > 2 and max(h[i] if i < len(h) else 0 for i in q) > 1e-6: T += [(q[0], q[i], q[i + 1]) for i in range(1, len(q) - 1)]
    V, N, T = np.array(V), np.array(N), np.array(T); u = np.unique(T); m = -np.ones(len(V), int); m[u] = np.arange(len(u)); return V[u], m[T], unit(N[u])
def bot_shorts(hem=.492):
    """the jeans, cut above the knee and made wider"""
    v, t, n = RAW("jeans"); s, z = np.sign(v[:, 0]), v[:, 2]; cx, cy = np.interp(z, [.5, .6, .7], [.090, .086, .078]), np.interp(z, [.5, .6, .7], [.033, .027, .024]); d = np.c_[np.abs(v[:, 0]) - cx, v[:, 1] - cy]; k = ss(.73, .50, z); w = 1 + k * np.where(d[:, 0] < 0, .13, .20); v = np.c_[np.where(k > 0, s * (cx + d[:, 0] * w), v[:, 0]), cy + d[:, 1] * (1 + .19 * k), z]
    v, t, n = clip(v, t, n, z - hem - .004 * np.cos(np.arctan2(d[:, 1], d[:, 0]))); n = unit(.5 * n + .5 * normals(v, t)); Ls = loops(t)[:3]; w = max(Ls, key=lambda l: v[l, 2].mean()); legs_ = [l for l in Ls if l is not w]; D = np.stack([edgedist(v, t, l) for l in legs_], 1).min(1); p = piece(v, t, N=n, uv=np.c_[np.minimum(D, .06) / .06, np.zeros(len(v))]); out = [p, waistup(p, w)]
    for l in legs_: c = v[l].mean(0); out.append(inside(p, l, [(lambda q, c=c: c + (q - c) * [.965, .965, 1] + [0, 0, .003], .35), (lambda q, c=c: c + (q - c) * [.93, .93, 1] + [0, 0, .040], .1)]))
    return glue(*out)

def soft(p, q, it=3): p["N"] = unit(lap(p["N"], edges_of(q), 1., it)); return p       # calmer light on sharp pleats
def skirtshell(n):
    """a skirt lies as close at the waist as the jeans do, so every top fits over it, but it is stretched straight over every hollow and hangs from where the hips are widest"""
    from scipy.spatial import ConvexHull
    c = Shell(n); a = np.linspace(0, 2 * np.pi, 97); D = np.c_[np.sin(a), -np.cos(a)]; zs = np.linspace(.80, .62, 19); R = []
    for z in zs: r = waistr(a, np.full(97, z)); r = np.where(np.abs(r - .15) < 1e-4, .02, r); q = ConvexHull(D[:-1] * r[:-1, None]).equations; k = D @ q[:, :2].T; R.append(np.where(k > 1e-6, -q[:, 2] / np.maximum(k, 1e-6), 9).min(1))      # .15 = no hit, the gap between the legs
    R = np.maximum.accumulate(np.array(R), 0) + .0012
    for _ in range(4): R[1:-1] = .25 * R[:-2] + .5 * R[1:-1] + .25 * R[2:]
    d = c.v[:, :2] - AXIS; r = np.hypot(*d.T); f = np.clip((.80 - c.v[:, 2]) / .01, 0, 17.999); i = f.astype(int); f = f - i; t = np.arctan2(d[:, 0], -d[:, 1]) % (2 * np.pi); at = lambda j: np.array([np.interp(x, a, R[y]) for x, y in zip(t, j)]); want = at(i) * (1 - f) + at(i + 1) * f - .020 * ss(.64, .44, c.v[:, 2]); k = ss(.655, .735, c.v[:, 2]); hang = want + .004 * np.log1p(np.exp((r - want) / .004)); new = np.where(c.v[:, 2] < .795, hang + k * (want - hang), r)
    c.v[:, :2] = AXIS + d * (new / r)[:, None]; return c.smooth_(10, ss(.62, .69, c.v[:, 2]) * fall(c.v[:, 2], .80, .82))
def bot_skirt():
    c = skirtshell("short"); return parted(("skirt", glue(soft(c.p(), c.q), fold(c, c.rim(lambda p: p[:, 2] < .6)[0], .008, .002))), ("tights", tights(.118, .640)), ("ankle", tights(.068, .138)))
def bot_maxi():
    from skirts import back
    p = falling("maxi"); f = back(Shell("sk-maxi"), 272); p["uv"][:, 1] = 0; p["uv"][:len(f), 1] = f; return p
def falling(n, deep=.024, thick=.0030):
    """a skirt that fell in the simulation (skirts.py), with an inside at the hem"""
    from skirts import tucked; c = tucked(Shell("sk-" + n)); p = c.p(); return glue(p, lining(p, c.rim(lambda q: q[:, 2] < .6)[0], deep, thick))
def tights(lo, hi):
    """dark tights belong to the short skirt: they end high up under it and go down inside the shoes. High shoes hide the ankles"""
    c = Cloth(inset(256, 257, 258, 288) & (ZB < hi) & (ZB > lo), .0035); e = np.c_[np.abs(c.v[:, 0]), c.v[:, 1]] - [.110, .068]; r = np.linalg.norm(e, axis=1); l_ = legr(LEGA, .100); most = np.interp(np.arctan2(e[:, 0], -e[:, 1]) % (2 * np.pi), np.r_[LEGA, 2 * np.pi], np.r_[l_, l_[0]]) + .0030; k = fall(c.v[:, 2], .100, .128); e *= (1 - k + k * np.minimum(1, most / r))[:, None]
    c.v[:, :2] = np.c_[np.sign(c.v[:, 0]) * (.110 + e[:, 0]), .068 + e[:, 1]]; c.v = c.v - normals(c.v, quads2tris(c.v, c.q)) * (.0025 * ss(.52, .60, c.v[:, 2]))[:, None]; s = piece(c.v, quads2tris(c.v, c.q)); s["c"][:, 1] = 1.; return s

def chains(c, sel):
    """open rows of edge points, from the top down"""
    H = np.concatenate([c.q[:, [i, (i + 1) % 4]] for i in range(4)]); k, n = np.unique(np.sort(H, 1), axis=0, return_counts=True); k = k[n == 1]; k = k[sel(c.v[k].mean(1))]; nb = {}
    for a, b in k: nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
    ends = [a for a in nb if len(nb[a]) == 1]; a = max(ends, key=lambda i: c.v[i, 2]); L = [a]
    while True:
        n = [x for x in nb[L[-1]] if x not in L]
        if not n: return L
        L.append(n[0])
def resampled(P, n): L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, L[-1], n); return np.stack([np.interp(t, L, P[:, j]) for j in range(3)], 1)
def strip(P, d, h, out, lean=0., n=120, ends=1.):
    """a rib along an open edge (the jacket's hem and collar). ends = how high it is at its two ends"""
    P = resampled(np.asarray(P), n)
    for _ in range(4): P[1:-1] = .25 * P[:-2] + .5 * P[1:-1] + .25 * P[2:]
    r = P - np.r_[NC, 0]; r[:, 2] = 0; r = unit(r); d = np.asarray(d, float); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; hh = h * (ends + (1 - ends) * np.sqrt(np.clip(np.minimum(ln, ln[-1] - ln) / .024, 0, 1)))
    pr = [(-.10, .000), (-.06, .004), (.0, .0055), (.25, .0080), (.5, .0085), (.75, .0080), (.95, .0045), (1, 0), (.95, -.003), (.75, -.0040), (.5, -.0045), (.25, -.0042), (.0, -.004)]; k = len(pr); V = np.stack([P + d * (a * hh)[:, None] + r * (o + out * (o > 0) - lean * max(a, 0)) for a, o in pr], 1).reshape(-1, 3); T = grid(n, k); g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (g * r[T[:, 0] // k])[T[:, 0] % k < 6].sum() > 0 else T[:, ::-1]
    up = np.array([a for a, _ in pr]); v = np.interp(up, up[:8], np.arange(8) / 10); uv = np.c_[np.repeat(np.linspace(0, 1, n), k) * round(ln[-1] / .0082) / 256, np.tile(v, n)]; out_ = [piece(V, T, x=1., uv=uv)]       # the stripes lie at the same height on the outside, the inside and the ends
    for i, q in ((0, 1), (n - 1, -1)):
        e = V[i * k:(i + 1) * k]; t = P[i] - P[i + 5 * q]; t[2] = 0; t = unit(t); m = np.r_[e, e + t * .0012]; m[k:] = m[k:] + (m[k:].mean(0) - m[k:]) * .10; F = [(j, (j + 1) % k, k + (j + 1) % k) for j in range(k)] + [(j, k + (j + 1) % k, k + j) for j in range(k)] + [(k + j, k + j + 1, k + (k - 1 - (j - 0)) % k) for j in range(0)]
        # the flat end: outside and inside points face each other in pairs
        a_, b_ = [0, 1, 2, 3, 4, 5, 6, 7], [12, 12, 12, 11, 10, 9, 8, 7]; F += [f for j in range(7) for f in ((k + a_[j], k + a_[j + 1], k + b_[j + 1]), (k + a_[j], k + b_[j + 1], k + b_[j])) if len(set(f)) == 3]; F = np.array(F); g = np.cross(m[F[:, 1]] - m[F[:, 0]], m[F[:, 2]] - m[F[:, 0]]); c = m.mean(0) - t * .01; w = (g * (m[F].mean(1) - c)).sum(1) < 0; F[w] = F[w][:, ::-1]; out_.append(piece(m, F, x=1., uv=np.c_[np.full(2 * k, .0625), np.tile(v, 2)]))
    return glue(*out_)
def patch(sh, x0, z0, inside_, w, h, step_=.0018, lift=.0034, rough=.22, near=None, **k):
    """a raised patch on the chest: the part of a w x h field where inside_(u, v) (metres inside its edge) is above 0. The points along the edge are moved onto it, so that a slanting or a round edge is clean and has no steps"""
    r = Rays((sh["V"], sh["T"])); nu, nv = int(round(w / step_)) + 1, int(round(h / step_)) + 1; u, v = (x.ravel() for x in np.meshgrid(np.linspace(-w / 2, w / 2, nu), np.linspace(-h / 2, h / 2, nv), indexing="ij")); e = inside_(u, v); T = grid(nu, nv); E = edges_of(T)
    def onto(k):
        a, b, d = u[k], v[k], .0002
        for _ in range(3): f, ga, gb = inside_(a, b), (inside_(a + d, b) - inside_(a - d, b)) / (2 * d), (inside_(a, b + d) - inside_(a, b - d)) / (2 * d); g = np.maximum(ga ** 2 + gb ** 2, .3); a, b = a - f * ga / g, b - f * gb / g
        u[k], v[k], e[k] = a, b, 0.
    onto(np.where((e < 0) & (e > -.9 * step_))[0]); T = T[(e[T] > -1e-9).all(1)]; H = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); q, n_ = np.unique(H, axis=0, return_counts=True); rim = np.unique(q[n_ == 1]); onto(rim[e[rim] < 1.5 * step_])
    p, n = onfront(r, x0 + u, z0 + v, 0); p[:, 1:2] = lap(p[:, 1:2], E, 1., 30); n = unit(lap(n, E, 1., 30)); t = np.clip(e / .0030, 0, 1)
    V = p + n * (-.0012 + (lift + .0012) * np.sqrt(t * (2 - t)))[:, None]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]; u_ = np.unique(T); m = -np.ones(len(V), int); m[u_] = np.arange(len(u_)); rng = np.random.default_rng(4); return piece(V[u_], m[T], ao=-(1 - rough * rng.random(len(u_)) * (t[u_] > .99) - .25 * (1 - t[u_])), **k)
def letter_h(u, v, W=.046, H=.054, b=.0135, sf=.0035):
    """how far inside a college letter H a point lies: two posts with small feet and a bar"""
    box = lambda cx, cy, wx, wy: np.minimum(wx / 2 - np.abs(u - cx), wy / 2 - np.abs(v - cy)); c = W / 2 - b / 2 - sf; return np.maximum.reduce([box(-c, 0, b, H), box(c, 0, b, H), box(0, 0, 2 * c, .0125), *[box(q * c, y * (H / 2 - .0055), b + 2 * sf, .011) for q in (-1, 1) for y in (-1, 1)]])
def welt(sh, s, x=.100, z=.900, L=.088, w=.0125, tilt=.30):
    """a slanted pocket with a light edge. It is sewn double, so it goes straight over the folds: it spans the hollows and lies on the ridges"""
    r = Rays((sh["V"], sh["T"])); nu, nv = 9, 31; u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-1, 1, nv), indexing="ij"); a, b = u * w / 2, v * L / 2; X = s * (x - a * np.cos(tilt) - b * np.sin(tilt)); Z = z - a * np.sin(tilt) + b * np.cos(tilt); p, n = onfront(r, X, Z, 0); E = edges_of(grid(nu, nv)); n = unit(lap(n, E, 1., 60)); y = lap(p[:, 1:2], E, 1., 6); p[:, 1:2] = lap(np.minimum(y, lap(y, E, 1., 80)), E, 1., 8); e = np.maximum(np.abs(u) ** 8, np.abs(v) ** 40).reshape(-1); V = p + n * (.0038 - .0050 * e)[:, None]; T = grid(nu, nv); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]; return piece(V, T, b=1.)
def top_jacket():
    """a college jacket, open at the front, with light sleeves, striped ribs and a letter on the chest, over the white T-shirt"""
    from collars import neckseam, ribneck, toneck, trim, undertee
    c = calm(loose(Shell("jacket"), least=.014), .388); S = toneck(c, neckseam(clear=.009), clear=.009); w = lambda z: .036 + .022 * ss(1.18, .80, z); front = lambda p: p[:, 1] < .02; c.cut(~((np.abs(c.v[:, 0]) < w(c.v[:, 2]) - .004) & (c.v[:, 1] < .02))); out = []; ends = {}; seam_ = cKDTree(np.concatenate([S + (np.roll(S, -1, 0) - S) * k for k in np.linspace(0, 1, 6)[:-1]]))
    for s in (1, -1):
        L = np.array(chains(c, lambda p, s=s: front(p) & (p[:, 0] * s > 0) & (np.abs(p[:, 0]) < w(p[:, 2]) + .022) & (p[:, 2] > .788) & (seam_.query(p)[0] > .0008))); c.v[L, 0] = s * w(c.v[L, 2]); near = fall(np.abs(np.abs(c.v[:, 0]) - w(c.v[:, 2])), .004, .05) * (c.v[:, 1] < .02) * ~c.arm; near[L] = 0; c.smooth_(6, near); c.v[L, 1] -= .004
        P = resampled(c.v[L], 40); n = np.array([0, -1., 0]); X = np.array([s * 1., 0, 0]); pr = [(.013, .000), (.011, .0035), (.0, .0042), (-.006, .0034), (-.008, .0), (-.006, -.004), (.010, -.004)]; V = np.stack([P + X * a + n * o for a, o in pr], 1).reshape(-1, 3); T = grid(40, 7); g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (g[T[:, 0] % 7 < 3][:, 1]).sum() < 0 else T[:, ::-1]; out.append(piece(V, T, uv=np.c_[np.tile([.021, .019, .008, .002, 0, 0, 0], 40) / .06, np.zeros(280)])); ends[s] = P[0] - X * .007, P[-1] - X * .007
        if s > 0:
            for q in np.linspace(.07, .93, 6): i = int(q * 39); e = P[i] + X * .003 - [0, .0052, 0]; a = np.linspace(0, 2 * np.pi, 13)[:-1]; ring_ = np.stack([np.cos(a), 0 * a, np.sin(a)], 1); V = np.r_[e + ring_ * .0052, e + ring_ * .0046 - [0, .0016, 0], [e - [0, .0022, 0]]]; T = np.array([t for j in range(12) for t in ((j, (j + 1) % 12, 12 + (j + 1) % 12), (j, 12 + (j + 1) % 12, 12 + j), (12 + j, 12 + (j + 1) % 12, 24))]); g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if g[:, 1].sum() < 0 else T[:, ::-1]; out.append(piece(V, T, b=1.))
    sh = c.p(); sh["c"][:, 0] = c.arm; hem = c.v[chains(c, lambda p: (np.abs(p[:, 0]) < .22) & (p[:, 2] < .790))]
    def whole(L, j):      # the rib goes all the way to the front edges
        s = np.sign(L[0][0]); L = L[4:-4]; low = np.array([0, 0, .008 if j == 0 else 0]); return np.r_[[ends[s][j] - low], [(ends[s][j] - low) * .5 + (L[0] - low * .6) * .5], L, [(ends[-s][j] - low) * .5 + (L[-1] - low * .6) * .5], [ends[-s][j] - low]]
    lone = glue(*out, sh); out += [sh, strip(whole(hem, 1), [0, 0, -1.], .044, .0), *ribneck(S, sh, back=.036, front=.032, lean=.04, gap=.45), *[band(c.v[c.rim(side(s_))[0]], FORE * [s_, 1, 1], .040, out=-.001, tight=.90, n=56, prof=CUFF) for s_ in (1, -1)], *[welt(lone, s_) for s_ in (1, -1)], patch(lone, .094, 1.092, letter_h, .050, .058, b=1.)]
    b = glue(*out); return glue(b, undertee(b, lambda v: np.where((v[:, 1] < .03) & (v[:, 2] > .80), w(v[:, 2]) + .001 + .060 * fall(v[:, 2], 1.17, 1.24) - np.abs(v[:, 0]), -.01), .07))          # up at the neck only what shows between the front edges

# ---------- the blouse ----------
def armline(s):
    """the left arm's line s metres down from the shoulder (soft at the elbow): the place, the way down, outwards, and backwards"""
    K = np.array([SHOULDER, ELB, WRIST]); a, b = np.linalg.norm(K[1] - K[0]), np.linalg.norm(K[2] - K[1]); d0, d1 = (K[1] - K[0]) / a, (K[2] - K[1]) / b; s = np.asarray(s, float)
    k = np.clip((s - a + .05) / .10, 0, 1); c = SHOULDER + d0 * s[:, None] + (d1 - d0) * np.where(k < 1, .05 * k ** 2, s - a)[:, None]; d = unit(d0 * (1 - k[:, None]) + d1 * k[:, None]); out = unit(np.cross(d, [0, 1., 0])); return c, d, out, np.cross(out, d)
def armhole(v, t, n, x=.137, z=1.128, tilt=.253):
    """cuts the sleeves off at the end of the shoulders, where the seam of a set-in sleeve lies"""
    X = np.abs(v[:, 0]); y = np.abs(v[:, 1] - .050) / .06; h = -((X - x) * np.sqrt(1 - tilt ** 2) - (v[:, 2] - z) * tilt) - .007 * np.clip(y, 0, 1) ** 2 * fall(np.abs(v[:, 2] - 1.17), .0, .05); return h

PROFILE = dict(      # the cloth seen from the side, from the seam at the shoulder to the cuff: (metres down the arm, metres from the arm's line) on the outer side, behind, on the inner side and in front
    out=[(-.05, .052), (-.048, .0585), (-.043, .066), (-.0345, .0735), (-.0225, .08), (-.0065, .0845), (.0125, .0862), (.036, .0852), (.06, .0815), (.1, .0745), (.141, .069), (.1836, .0655), (.2271, .0645), (.2696, .065), (.3094, .066), (.3392, .0655), (.3615, .062), (.3755, .057), (.3835, .049), (.3845, .04), (.3805, .0325)],
    back=[(-.004, .081), (-.0025, .0845), (.0015, .088), (.008, .0908), (.018, .0922), (.033, .092), (.052, .0902), (.073, .0872), (.099, .0825), (.1306, .0768), (.1643, .072), (.2009, .0683), (.2402, .0655), (.2764, .064), (.3085, .0635), (.3339, .0628), (.3529, .06), (.366, .0555), (.3735, .0485), (.3758, .0405), (.374, .034)],
    inn=[(.056, .027), (.058, .03), (.062, .0335), (.067, .0362), (.074, .0386), (.084, .0408), (.098, .0428), (.1141, .0442), (.1337, .045), (.1579, .0453), (.1858, .0455), (.2162, .0462), (.2488, .0474), (.2811, .0486), (.3122, .0492), (.3381, .0486), (.3574, .0466), (.3705, .0438), (.378, .039), (.381, .0345), (.3805, .029)],
    front=[(-.001, .064), (.0005, .067), (.0045, .0696), (.012, .0713), (.022, .072), (.036, .0716), (.053, .0701), (.072, .0687), (.097, .065), (.1275, .0617), (.1611, .0596), (.1977, .0588), (.2369, .0591), (.2763, .06), (.3152, .0608), (.3449, .0603), (.3644, .058), (.3775, .054), (.3857, .0478), (.3883, .04), (.387, .033)])
WRISTR = [.0300, .0318, .0375, .0385, .0305, .0325, .0327, .0305]      # the cuff: metres from the arm's line for every eighth of a turn, wide enough for the hand where it begins
def inarm(P):
    """points in the arm's own coordinates: metres down it, angle round it (0 = outwards, a quarter turn = backwards), metres from its line"""
    s = np.zeros(len(P))
    for _ in range(30): c, d, o, b = armline(s); s = s + ((P - c) * d).sum(1)
    c, d, o, b = armline(s); x, y = ((P - c) * o).sum(1), ((P - c) * b).sum(1); return s, np.arctan2(y, x) % (2 * np.pi), np.hypot(x, y)
def sleeve(R, wide, n=150, rows=36, folds=30, seed=5, puff=1., low=1.):
    """a full sleeve for the left arm, sewn into the armhole R (its edge as a function of the angle): it stands up from the seam in gathers, is widest under the shoulder and above the wrist, and hangs a little over the cuff.
    Returns its rings (rows x n), the same rings drawn in to the skin right under them (for the weights), and the way each point goes when a cape or long hair lies on the shoulders: in under `wide`, the hoodie's surface, which they are fitted to"""
    rng = np.random.default_rng(seed); skin_ = Rays((P0, T0)); per = n // folds; G = {k: np.array(v, float) for k, v in PROFILE.items()}; step_ = np.hypot(*np.diff(G["out"], axis=0).T) ** .72; k = np.r_[0, np.cumsum(step_)]; k /= k[-1]; u = np.linspace(0, 1, rows); G = {a: np.stack([PchipInterpolator(k, g[:, j])(u) for j in (0, 1)], 1) for a, g in G.items()}; O, B, I, F = (G[a] for a in ("out", "back", "inn", "front")); ln = np.r_[0, np.cumsum(np.hypot(*np.diff(O, axis=0).T))]
    # the folds: each takes `per` columns. They lie close together over the shoulder and there are few under the arm
    mid = 2 * np.pi * (np.arange(folds) + .5) / folds; w0 = (1 + rng.uniform(-.28, .28, folds)) * (1 + .55 * np.clip(-np.cos(mid), 0, 1)); e = np.r_[0, np.cumsum(w0)]; e = e / e[-1] * 2 * np.pi; f = np.arange(n) / per; i = f.astype(int); w = e[i] + (e[i + 1] - e[i]) * (f - i); h = np.abs(np.sin(np.pi * (f - i))) ** .8
    A1, L1 = puff * rng.uniform(.0030, .0066, folds) * (.30 + .70 * ss(-.75, -.1, np.cos(mid))), rng.uniform(.040, .140, folds); A2, L2 = low * rng.uniform(.0022, .0044, folds), rng.uniform(.035, .125, folds); slow = lambda x, y: .0030 * np.sin(5 * x + 1.7 * np.sin(6 * y) + 1.) + .0022 * np.sin(8 * x - 14 * y + 2.) + .0014 * np.sin(11 * x + 21 * y); P, at, D = np.empty((3, rows, n, 3))
    for j in range(rows):
        x, y = ln[j], ln[-1] - ln[j]; ww = w + .05 * np.sin(22 * x + 3 * w) * ss(0, .06, x) * ss(0, .05, y); co, sn = np.cos(ww), np.sin(ww); q = lambda j, v: O[j, v] * np.clip(co, 0, 1) ** 2 + I[j, v] * np.clip(-co, 0, 1) ** 2 + B[j, v] * np.clip(sn, 0, 1) ** 2 + F[j, v] * np.clip(-sn, 0, 1) ** 2
        r = 1 / np.sqrt((co / np.where(co > 0, O[j, 1], I[j, 1])) ** 2 + (sn / np.where(sn > 0, B[j, 1], F[j, 1])) ** 2); r = r + (np.interp(ww % (2 * np.pi), np.arange(9) * np.pi / 4, WRISTR + WRISTR[:1]) - r) * fall(y, .004, .022); c, d, o, b = armline(q(j, 0)); ray = o * co[:, None] + b * sn[:, None]; X = c + ray * r[:, None]
        if j == 0: off = R(w) - X
        t1, t2 = A1[i] * ss(0, .010, x) * fall(x, L1[i] * .35, L1[i]), A2[i] * ss(0, .008, y) * fall(y, L2[i] * .3, L2[i]); X = X + off * (fall(x, .010, .115) if j else 1.) + ray * ((t1 + t2) * h + slow(w, x) * ss(.05, .11, x) * ss(.02, .08, y) * (1 - .6 * np.clip(-co, 0, 1) ** 2))[:, None]; P[j] = X; o_ = np.where(((X - SHOULDER) @ (ELB - SHOULDER) < 0)[:, None], SHOULDER, c); to = unit(X - o_); at[j] = o_ + to * np.minimum(np.linalg.norm(X - o_, axis=1), skin_.dist(o_, to, .2) + .006)[:, None]      # above the joint in towards it, not towards the arm's line, or the gathers would turn faster than the seam when the arm is lifted
        g_, k_ = wide[0].query(X, 12); g_ = np.exp(-(g_ / .008) ** 2) + 1e-9; g_ /= g_.sum(1)[:, None]; m = unit((wide[2][k_] * g_[:, :, None]).sum(1)); up = ((X - (wide[1][k_] * g_[:, :, None]).sum(1)) * m).sum(1); to = ss(-.4, .3, sn); D[j] = -m * (((1 - to) * ss(.05, .65, co) + to * ss(-.75, -.2, co)) * fall(q(j, 0), .10, .25) * np.log1p(np.exp((up + .0015) / .002)) * .002 * ss(0, .010, x))[:, None]
    return P, at, D
def ringat(L):
    """the armhole's edge as a function of the angle round the arm"""
    s, a, r = inarm(L); k = np.argsort(a); a, L = a[k], L[k]; A = np.r_[a - 2 * np.pi, a, a + 2 * np.pi]; X = np.r_[L, L, L]; return lambda w: np.stack([np.interp(w % (2 * np.pi), A, X[:, j]) for j in range(3)], 1)
def cutsleeves(c):
    """the shell without its sleeves: cut where the seam of a set-in sleeve lies. Returns its points, triangles, normals and the two armholes (left, right)"""
    z = c.v[:, 2]; h = armhole(c.v, None, None); h = np.where(z < 1.128, .02, np.minimum(h, .02)); m = (z < 1.143) & (z >= 1.128); h[m] += (.02 - h[m]) * ss(1.143, 1.128, z[m]); h[np.abs(c.v[:, 0]) < .09] = .02
    v, t, n = clip(c.v, quads2tris(c.v, c.q[(~c.arm)[c.q].all(1)]), normals(c.v, quads2tris(c.v, c.q)), h); Ls = [l for l in loops(t) if np.abs(v[l][:, 0].mean()) > .1]; return v, t, n, [max((l for l in Ls if v[l][:, 0].mean() * s > 0), key=len) for s in (1, -1)]
def vestholes(c):
    """the same for a vest. Where the sleeve was, the cloth lies crumpled under the arm and in over the ribs, and a vest has an edge there that shows as soon as the arm is lifted. So below the shoulder its armhole goes on in one calm curve, and the cloth beside it lies smooth. The last thing it gives is where the points were"""
    v, t, n, holes = cutsleeves(c); was = v; E = edges_of(t); held = np.zeros(len(v), bool); held[np.concatenate(holes)] = True
    for l in holes:
        P = v[l]; m = P.mean(0); a = np.unwrap(np.arctan2(P[:, 2] - m[2], P[:, 1] - m[1])); turn = np.sign(a[-1] - a[0]); r = np.hypot(P[:, 1] - m[1], P[:, 2] - m[2]); out = np.abs(P[:, 0]); good = (out > np.median(out) - .010) | (P[:, 2] > 1.145)
        A = lambda a: np.stack([f(k * a) for k in range(4) for f in (np.cos, np.sin)][:1] + [f(k * a) for k in range(1, 4) for f in (np.cos, np.sin)], 1); q = np.radians([-120., -105, -90, -75, -60]) + 2 * np.pi * np.round((a.mean() + np.pi / 2) / (2 * np.pi)); near = (v[:, 0] * m[0] > 0) & (np.abs(v[:, 1] - m[1]) < .025) & (np.abs(v[:, 2] - 1.080) < .015); foot = np.r_[a[good], np.repeat(q, 6)]
        fit = lambda x, low_: A(b) @ np.linalg.lstsq(A(foot), np.r_[x[good], np.repeat(low_, 6)], rcond=None)[0]      # its foot lies level with the armpit, on the side of the vest
        b = turn * np.maximum.accumulate(turn * a); x = np.r_[b[-1] - turn * 2 * np.pi, b, b[0] + turn * 2 * np.pi]
        for _ in range(30): x[1:-1] = .25 * x[:-2] + .5 * x[1:-1] + .25 * x[2:]; x[0], x[-1] = x[-2] - turn * 2 * np.pi, x[1] + turn * 2 * np.pi
        k = ss(1.160, 1.135, P[:, 2]); b = b + (x[1:-1] - b) * k; R = fit(r, (m[2] - 1.112) / np.sin(np.radians([60., 75, 90, 75, 60]))); Q = np.c_[fit(P[:, 0], np.full(5, np.median(v[near, 0]))), m[1] + R * np.cos(b), m[2] + R * np.sin(b)]; D = (Q - P) * k[:, None]; d, i = cKDTree(P).query(v, k=4); w = 1 / (d + 1e-5) ** 2; w /= w.sum(1)[:, None]
        v = v + (D[i] * w[..., None]).sum(1) * (fall(d[:, 0], .010, .050) * (v[:, 0] * m[0] > 0))[:, None]; low = l[k > .5]; v = lap(v, E, fall(cKDTree(v[low]).query(v)[0], .020, .060) * (v[:, 0] * m[0] > 0) * ~held, 80)
    return v, t, normals(v, t), holes, was
PLAIN = [(.40, -.004), (.30, .0006), (0, .0016), (-.45, .0020), (-.93, .0016), (-1, -.0002), (-.97, -.0026), (-.5, -.0034)]
def plainband(L, up, h, **k):
    """a flat band of the same cloth, with a row of stitches near each edge"""
    p = band(L, up, h, prof=PLAIN, **k); e = np.tile([1, 1, .0, .5, .07, 0, 1, 1], len(p["V"]) // 8 + 1)[:len(p["V"])]; p["c"][:, 2] = 0; p["uv"] = np.c_[np.ones(len(p["V"])), np.ones(len(p["V"]))]; return p
def button(p, n, r=.0048, h=.0018, seg=16):
    """a small, round button with a raised edge"""
    a = np.linspace(0, 2 * np.pi, seg, endpoint=False); u = unit(np.cross(n, [0, 0, 1.])); v = np.cross(n, u); R = np.cos(a)[:, None] * u + np.sin(a)[:, None] * v; pr = [(1., -.0006), (1.03, h * .5), (.96, h), (.82, h * 1.02), (.70, h * .72), (.0001, h * .66)]; V = np.stack([p + R * (r * q) + n * z for q, z in pr], 1).reshape(-1, 3); T = grid(seg, len(pr), True); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f @ n).sum() > 0 else T[:, ::-1]; b = piece(V, T, c=1.); b["c"][:, 2] = .15; return b      # .15 = something hard: no threads and no creases on it (shade.ts)
def placket(sh, top, low, w=.0135, n=44):
    """the strip down the middle of the front with the buttons on it"""
    r = Rays((sh["V"], sh["T"])); pr = [(-1.07, -.0024), (-1., .0011), (-.88, .0022), (-.45, .0025), (0, .0026), (.45, .0025), (.88, .0022), (1., .0011), (1.07, -.0024)]; z = np.linspace(low, top, n); u = np.array([a for a, _ in pr]); X, Z = np.meshgrid(u * w, z, indexing="ij"); p, m = onfront(r, X, Z, 0); E = edges_of(grid(len(u), n)); e = np.tile(np.minimum(np.arange(n), np.arange(n)[::-1]) > 0, len(u)) * 1.; q = lap(p, E, e, 6); m = unit(lap(m, E, 1., 14)); q = q + m * np.maximum(((p - q) * m).sum(1), 0).reshape(len(u), n).max(0)[None].repeat(len(u), 0).reshape(-1)[:, None]; V = q + m * (np.array([o for _, o in pr])[:, None] * (1 - .5 * ss(top - .016, top - .004, z))).reshape(-1)[:, None]; T = grid(len(u), n); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]
    d = np.repeat((1 - np.abs(np.clip(u, -1, 1))) * w, n); out = [piece(V, T, uv=np.c_[np.minimum(d + .0088, .06) / .06, np.ones(len(V))])]; mid = V[4 * n:5 * n]; nm = m[4 * n:5 * n]
    for q in np.linspace(top - .032, low + .045, 6): k = int(np.argmin(np.abs(mid[:, 2] - q))); out.append(button(mid[k], nm[k]))
    return glue(*out)
def sewn(La, a, Lb, b):
    """triangles between two rings of points on the same seam (point numbers in their order round it, and angles), so that both sides move together. Here and there a ring takes a small step back: its order counts, not the angle, or the cloth would overlap there"""
    def run(L, a): way = 1 if np.unwrap(np.r_[a, a[0]])[-1] > a[0] else -1; L, a = np.asarray(L)[::way], np.asarray(a)[::way]; s = -int(np.argmin(a)); return np.roll(L, s), np.maximum.accumulate(np.unwrap(np.roll(a, s)))
    (La, a), (Lb, b) = run(La, a), run(Lb, b); n, m = len(La), len(Lb); i = j = 0; T = []; A = lambda k: a[k % n] + 2 * np.pi * (k // n); B = lambda k: b[k % m] + 2 * np.pi * (k // m)
    while i < n or j < m:
        if j >= m or (i < n and A(i + 1) <= B(j + 1)): T.append((La[i % n], La[(i + 1) % n], Lb[j % m])); i += 1
        else: T.append((La[i % n], Lb[(j + 1) % m], Lb[j % m])); j += 1
    return np.array(T)
def facing(S, T):
    """the triangles S of a seam, turned the way of the cloth T they are sewn to: two neighbours run along their common edge in opposite directions"""
    way = lambda t: np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]] @ [10 ** 6, 1]; return S[:, ::-1] if np.isin(way(S), way(T)).sum() > np.isin(way(S[:, ::-1]), way(T)).sum() else S
def top_blouse():
    """a blouse: straight and loose, buttoned at the front, with full sleeves that are gathered at the shoulders and into the cuffs"""
    c = neckline(calm(loose(Shell("longtee")), .392)); L = c.rim(HEMSIDE)[0]; m = fall(np.abs(c.v[:, 0]), .022, .060) * (c.v[:, 1] < .02) * ss(1.262, 1.225, c.v[:, 2]); m[L] = 0; c.smooth_(40, m); v, t, n, holes = cutsleeves(c); far = lambda P: np.minimum(cKDTree(P).query(v)[0], .06) / .06
    body = dict(piece(v, t, N=n, uv=np.c_[far(c.v[L]), far(np.concatenate([v[l] for l in holes]))], ao=1. + .5 * (cKDTree(np.concatenate([v[l] for l in holes])).query(v)[0] < .012)), at=beside(v))
    out, seams, laid, k = [body], [], [np.zeros((len(v), 3))], len(v); h = loose(Shell("hoodie")); wide = cKDTree(h.v), h.v, normals(h.v, quads2tris(h.v, h.q))
    for s, l in zip((1, -1), holes):
        S = np.array([s, 1, 1]); P, A, D = sleeve(ringat(v[l] * S), wide, seed=5 if s > 0 else 11); r, m = P.shape[:2]; hid = P[:1] + unit(P[0].mean(0) - P[0]) * .004 - [.007, 0, 0]; P, A = np.r_[hid, P], np.r_[hid, A]; laid += [np.zeros((m, 3)), D.reshape(-1, 3) * S]; V = P.reshape(-1, 3) * S; T = grid(m, r + 1, True); T = T // (r + 1) + T % (r + 1) * m      # the first ring lies hidden inside the shoulder and only gives the sleeve its fall: it isn't drawn, or it would come out under a lifted arm
        f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f * (V[T].mean(1) - (P.mean(1) * S)[T[:, 0] // m])).sum() > 0 else T[:, ::-1]; T = T[(T >= m).all(1)]; out.append(dict(piece(V, T, x=.5, uv=np.ones((len(V), 2)), ao=np.where(np.arange(len(V)) < 4 * m, 1.55, 1.)), at=A.reshape(-1, 3) * S))
        seams.append(facing(sewn(l, inarm(v[l] * S)[1], k + m + np.arange(m), inarm(P[1])[1]), t)); k += len(V)
    for s, g in zip((1, -1), out[1:3]): out.append(plainband(g["V"][-m:], FORE * [s, 1, 1], .030, out=.0, n=64, it=6))
    neck = neckband(c, .013, FLAT_, out=.0002); neck["c"][:, 2] = 0; neck["uv"][:] = 1; low = min(loops(t)[:3], key=lambda l: v[l][:, 2].mean()); g = glue(*out, lining(body, low, .020, .0024), neck, placket(body, c.v[c.rim(NECKSIDE)[0]][:, 2].min() - .001, .7745)); g["T"] = np.r_[g["T"], *seams]; laid = np.concatenate(laid); g["morphs"] = dict(laid=np.r_[laid, np.zeros((len(g["V"]) - len(laid), 3))]); return g
