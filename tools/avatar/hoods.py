"""A hood that hangs down the back as cloth does. It is cut as a real one, of two panels that are sewn together over the crown and down the back, sewn on round the neck, thrown back and left to fall (weave.py).
Each result is kept in cache/ as a net of squares.   python3 hoods.py parka ...   (needs numba)"""
import sys
from collars import *
from tailor import finernet
from drape import CACHE
from scipy.ndimage import map_coordinates

def panel(nu, nv, high, deep, neck, crown=.115, back=.030):
    """one of the two panels, laid flat: (cells to the seam, cells up, 2). high = the opening for the face, deep = from there to the seam at the back, neck = half of the seam round the neck, crown = how round the corner between crown and back is, back = how much further back it goes above the neck"""
    u, v = np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1); D = deep; c = np.array([D - crown, high - crown]); q = lambda a: c + crown * np.c_[np.cos(a), np.sin(a)]
    def even(P, n): s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, s[-1], n + 1); return np.stack([np.interp(t, s, P[:, j]) for j in range(2)], 1)
    a = np.linspace(0, np.pi / 2, 40); h = np.linspace(0, 1, 40)[:, None]; low = np.c_[neck * h[:, 0], -.012 * np.sin(np.pi * h[:, 0])]; rise = np.c_[neck + (D - neck) * np.sin(h[:, 0] * np.pi / 2), (high - crown) * h[:, 0]]
    B, L = even(low, nu), np.c_[-.010 * np.sin(np.pi * v), high * v]; R = even(np.r_[rise, q(a[:20])], nv); T = even(np.r_[[[0, high]], q(a[20:][::-1])], nu); R[-1] = T[-1] = q(np.array([np.pi / 4]))[0]
    U, W = u[:, None, None], v[None, :, None]; return (1 - W) * B[:, None] + W * T[:, None] + (1 - U) * L[None] + U * R[None] - ((1 - U) * (1 - W) * B[0] + U * (1 - W) * B[-1] + (1 - U) * W * T[0] + U * W * T[-1])
def net(nu, nv, m):
    """the two panels and the strip between them as one net: the number of each point of a panel (side, to the back, up) and of the strip (along the seam from the nape to the forehead, across), the squares, how many points"""
    a = np.arange((nu + 1) * (nv + 1)).reshape(nu + 1, nv + 1); b = a + a.size; way_ = lambda k: np.r_[k[nu], k[:nu, nv][::-1]]; n = 2 * a.size; L = nu + nv + 1; c = np.c_[way_(a), n + np.arange(L * (m - 1)).reshape(L, m - 1), way_(b)]
    q = lambda k: np.stack([k[:-1, :-1], k[1:, :-1], k[1:, 1:], k[:-1, 1:]], -1).reshape(-1, 4); return np.stack([a, b]), c, np.r_[q(a), q(b)[:, ::-1], q(c)[:, ::-1]], n + L * (m - 1)
def let_fall(S, body, high=.30, deep=.235, strip=.080, gap_=.45, wide=.112, nu=20, nv=26, m=8, crown=.115, back=.030, over=2.6, stand=.012, lean=.35, again=26, still=6, move=46, calm=50, log=0, **kw):
    """sews a hood on round the neck and lets it fall. S = the line it is sewn on along, body = (points, triangles) of what it falls on, strip = how wide the piece between the two panels is, gap_ = where the hood begins beside the zip (radians from the middle of the front),
    wide = half its width over the head, over = how far it is thrown back (radians), stand = so much of it stands up round the neck before it turns over, lean = and how much outwards. Gives the points, the squares, where each point lay before (flat) and which ones are sewn on"""
    import weave
    h = strip / 2; k = np.linspace(gap_, np.pi, 400); P = on(S, k); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; L = s[-1] - h; at = lambda q: on(S, np.interp(q, s, k)); F = panel(nu, nv, high, deep, L * 1.03, crown, back); num, mid, Q, n = net(nu, nv, m); c = np.linspace(h, -h, m + 1)
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing="ij"); B = at(np.linspace(0, L, nu + 1))[:, None]; nape = at(s[-1]); w = h + (wide - h) * np.sqrt(np.clip(1 - v ** 3, 0, 1)); y0, y1 = -.045, nape[1] + .012
    X = np.stack([h + (w - h) * np.cos(np.pi * u / 2), y0 + (y1 - y0) * np.sin(np.pi * u / 2), nape[2] + .004 + F[..., 1]], -1); b = ss(0, .32, v)[..., None]; up = B * (1 - b) + X * b; up[:, 0] = B[:, 0]; low = v * high <= stand; o_ = unit(B - [0, .046, 0]) * [1, 1, 0]; up = np.where(low[..., None], B + (o_ * lean + [0, 0, 1]) * (v * high)[..., None], up)
    def whole(Y, Z=None):      # the left panel's points give the right one's and the strip's
        V = np.zeros((n, 3)); V[num[0]] = Y; V[num[1]] = Y * [-1, 1, 1]; e = V[mid[:, 0]][:, None] * [0, 1, 1]; V[mid] = e + c[:, None] * [1, 0, 0] if Z is None else np.r_[Z[None], (e + c[:, None] * [1, 0, 0])[1:]]; return V
    def thrown(a):      # turned backwards round the nape, more the further up
        t = a * ss(stand / high, .42, v); d = up - nape; Y = up.copy(); Y[..., 1] = nape[1] + d[..., 1] * np.cos(t) + d[..., 2] * np.sin(t); Y[..., 2] = nape[2] - d[..., 1] * np.sin(t) + d[..., 2] * np.cos(t); return whole(Y, at(L + h - np.abs(c)) * np.c_[np.sign(c), np.ones((m + 1, 2))])
    rest = whole(np.concatenate([np.full((*u.shape, 1), h), F], -1)); sew = np.zeros(n); sew[num[:, low]] = 1; rows = int(low[0].sum()); sew[mid[:rows]] = 1; held = sew.copy(); held[mid[nv // 2:]] = 1
    V = weave.simulate(thrown(0), Q, held, [thrown(a) for a in np.linspace(0, over, 7)], rest, [body[0]], body[1], still=still, move=move, calm=2, log=log, **kw); V = weave.simulate(V, Q, sew, [V], rest, [body[0]], body[1], still=0, move=0, calm=calm, **{"noise": .0002, "log": log, **kw})
    Q0, fine = Q, bool(again)
    if again: Q, V, rest, sew = finernet(Q, V, rest, sew); V = weave.simulate(V, Q, sew > .99, [V], rest, [body[0]], body[1], still=0, move=0, calm=again, **{"noise": .0002, "log": log, **kw, "thick": kw.get("thick", .0035) * .7})
    def grid_(K, X):      # the points of a panel or the strip in rows and columns; in the finer net new points lie in the middle of every side and every square (see finernet)
        if not fine: return X[K]
        at_ = np.full((n, 2), np.nan); at_[K] = np.stack(np.meshgrid(*map(np.arange, K.shape), indexing="ij"), -1); c = at_[Q0]; ok = np.isfinite(c).all((1, 2)); c = c[ok]; R = Q.reshape(4, -1, 4)[:, ok]; G = np.empty((2 * K.shape[0] - 1, 2 * K.shape[1] - 1, X.shape[1]))
        for a in range(4):
            for ids, p in ((R[a, :, 0], 2 * c[:, a]), (R[a, :, 1], c[:, a] + c[:, (a + 1) % 4]), (R[a, :, 2], c.mean(1) * 2)): p = p.astype(int); G[p[:, 0], p[:, 1]] = X[ids]
        return G
    return dict(panels=np.stack([grid_(num[0], V), grid_(num[1], V)]), strip=grid_(mid, V), flat=grid_(num[0], rest)[..., 1:], wide=strip)

def minnear(a, E, it):
    """the least of every point and its neighbours, `it` times"""
    for _ in range(it): b = a.copy(); np.minimum.at(b, E[:, 0], a[E[:, 1]]); np.minimum.at(b, E[:, 1], a[E[:, 0]]); a = b
    return a
HEM = .016
def sewn(d, cell=.0072, thick=.0034, lined=(0., 1.), pads=0.):
    """the fallen hood as a piece with an outside and an inside: a hem with a cord in it round the opening for the face, a row of stitches beside every seam, and a lining in another colour (its shares of the second and third colour). pads = a padded hood: how far apart its stitched lines are"""
    A, M, F, h = d["panels"].astype(float), d["strip"].astype(float), d["flat"].astype(float), float(d["wide"]); nu, nv = A.shape[1] - 1, A.shape[2] - 1; far = F[:, nv // 2, 0] - F[0, nv // 2, 0]; deep = far[-1]
    du = np.r_[0, .0032, .0090, HEM, HEM + .0032]; du = np.r_[du, np.linspace(du[-1], deep, int((deep - du[-1]) / cell) + 1)[1:]]; iu = np.interp(du, far, np.arange(nu + 1)); iv = np.linspace(0, nv, int(F[0, -1, 1] / cell) + 1); U, W, C = len(iu), len(iv), int(h / cell) + 2; kh = int(np.argmin(np.abs(du - HEM)))
    at = lambda G, a, b: np.stack([map_coordinates(G[..., j], np.meshgrid(a, b, indexing="ij"), order=1) for j in range(G.shape[-1])], -1); num, mid, Q, n = net(U - 1, W - 1, C - 1); V = np.empty((n, 3)); V[mid] = at(M, np.r_[iv, nv + nu - iu[:-1][::-1]], np.linspace(0, M.shape[1] - 1, C)); V[num[0]], V[num[1]] = at(A[0], iu, iv), at(A[1], iu, iv); f = at(F, iu, iv)
    T = quads2tris(V, Q); E = edges_of(T); V = lap(V, E, .5, 2); N = unit(lap(normals(V, T), E, 1., 1)); way_ = np.r_[f[-1], f[:-1, -1][::-1]]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(way_, axis=0), axis=1))]
    face = np.empty(n); face[num[0]] = face[num[1]] = du[:, None]; face[mid] = np.r_[np.full(W, deep), du[:-1][::-1]][:, None]; seam = np.empty(n); seam[mid] = np.minimum(np.arange(C), np.arange(C)[::-1]) * h / (C - 1); seam[num[0]] = seam[num[1]] = cKDTree(dense(np.c_[way_, 0 * s])[:, :2]).query(f.reshape(-1, 2))[0].reshape(U, W)
    out = thick / 2 + .0017 * np.sqrt(np.sin(np.pi * np.clip(face / HEM, 0, 1))) - .0007 * np.exp(-((face - HEM) / .002) ** 2) - .0009 * np.exp(-(seam / .002) ** 2); inn = thick / 2 + .0013 * np.sqrt(np.sin(np.pi * np.clip(face / HEM, 0, 1)))
    if pads:      # swells between stitched lines that run round it from the one front edge to the other
        up = np.empty(n); up[num[0]] = up[num[1]] = f[..., 1]; up[mid] = np.r_[f[-1, :, 1], np.full(U - 1, f[..., 1].max())][:, None]; ph = np.pi * (up - .02) / pads; b = np.abs(np.sin(ph)) ** .45 * ss(HEM * .6, HEM + .012, face); out = out + .0060 * b; seam = np.minimum(seam, np.where(face > HEM, pads / np.pi * np.abs(np.sin(ph)), 9.))
    r = Rays((V, T))
    for q, k in ((out, 1), (inn, -1)): room_ = r.dist(V + N * k * 2e-4, N * k, .05) * .5; q[:] = np.minimum(q, lap(np.minimum(q, minnear(room_, E, 2) - .0004)[:, None], E, 1., 3)[:, 0])      # where two layers lie close they are thinner, or the lining would come through the other one
    lie = lambda u, v: np.stack([.135 * np.sin(u / .135), .025 - .135 * np.cos(u / .135), .82 + v], -1); flat = [lie(f[..., 0], f[..., 1]), lie(-f[..., 0], f[..., 1]), lie(*np.broadcast_arrays(np.linspace(h / 2, -h / 2, C)[None], s[:, None]))]; res = []
    def side_(K, L, up, o, c, seams):      # one grid of points as cloth, `o` metres outside or inside
        X = V[K] + N[K] * (up * o[K])[..., None]; q = sheet(X, N[K] * up, c=np.full(K.size, c[1]), b=np.full(K.size, c[0])); q["N"] = (N[K] * up).reshape(-1, 3); q["flat"] = L.reshape(-1, 3); q["ao"][:] = 1; q["uv"] = np.c_[np.clip((.006 + face[K] - HEM) / .06, 0, 1).ravel(), np.clip(seam[K] / .06, 0, 1).ravel()] if seams else np.ones((K.size, 2)); return q
    for K, L in zip((*num, mid), flat):
        res.append(side_(K, L, 1, out, (0, 0), True)); m = K is mid; cut_ = (lambda a, b: slice(len(K) - 1 - b if b is not None else None, len(K) - a)) if m else (lambda a, b: slice(a, None if b is None else b + 1)); res += [side_(K[cut_(0, kh)], L[cut_(0, kh)], -1, inn, (0, 0), False), side_(K[cut_(kh, None)], L[cut_(kh, None)], -1, inn - .0006, lined, False)]
    e = np.r_[num[0][0], mid[-1][1:-1], num[1][0][::-1]]; i1 = np.r_[num[0][2], mid[-3][1:-1], num[1][2][::-1]]; w = unit(V[e] - V[i1]); a = np.linspace(0, np.pi, 5); G = V[e][:, None] + thick / 2 * (N[e][:, None] * np.cos(a)[None, :, None] + w[:, None] * np.sin(a)[None, :, None]); q = sheet(G, np.repeat(w[:, None], 5, 1)); q["N"] = unit(N[e][:, None] * np.cos(a)[None, :, None] + w[:, None] * np.sin(a)[None, :, None]).reshape(-1, 3); q["ao"][:] = 1; q["uv"][:, 0] = 0; res.append(q)
    return glue(*res)
def tape(S, high=.011, gap=0.):
    """the strip of cloth inside a hood's neck seam: without it the bare neck shows between the jacket's edge and the hood"""
    return rising(S, [(0, -.004, .0006, .60), (.35, 0, .0006, .80), (.80, 0, .0004, .95), *over_(.0004, -.0018, 3), (.50, 0, -.0018, .75), (0, -.003, -.0018, .50)], high, high, gap=gap)
def cords(d, over, L=.082, up=.020, stop=True):
    """the ends of the cord in the hem: each comes out of an eyelet `up` metres above the neck, hangs down over the chest, and has a tip and a stopper (stop=False: only the tip). over = the surface it hangs on"""
    A, F = d["panels"].astype(float), d["flat"].astype(float); r = Rays((over["V"], over["T"])); out = []; i = int(np.argmin(np.abs(F[:, F.shape[1] // 2, 0] - .008))); j = int(np.argmin(np.abs(F[0, :, 1] - up)))
    for G, s in zip(A, (1, -1)):
        n = unit(np.cross(G[i + 2, j] - G[i - 1, j], G[i, j + 2] - G[i, j - 2]) * s); c = G[i, j] + n * .0034; out += [ring(c, n, .0040, .0011, b=1.), ring(c - n * .0002, n, .0016, .0018, ao=-.12)]
        t = np.linspace(0, 1, 26); l = L + (.008 if s > 0 else 0); q = c + np.c_[s * (.004 * t + .002 * np.sin(4 * t + s)), 0 * t, -l * t]; y = onfront(r, q[:, 0], q[:, 2], .0034)[0][:, 1]; y[0] = c[1] + n[1] * .004; q[:, 1] = np.minimum.accumulate(y)      # it hangs straight down until it meets the chest, and lies on it from there
        for _ in range(8): q[1:-1] = .25 * q[:-2] + .5 * q[1:-1] + .25 * q[2:]
        q = np.r_[[c - n * .004, c + n * .0030], q[1:]]; k = int(len(q) * .66); w = unit(np.gradient(q, axis=0)); part = lambda i, z, r: tube(q[i] + n * .0012 + w[i] * np.array(z)[:, None], r, 12, b=1., x=.15); out += [tube(q, .0024, 8, c=1.), part(-1, (-.0040, -.0034, .0110, .0116), [.0024, .0033, .0033, .0024])] + stop * [part(k, (-.0085, -.0080, -.0045, .0045, .0080, .0085), [.0030, .0050, .0060, .0060, .0050, .0030])]
    return out
def seenpart(p, *others, k=160):
    """leaves out the triangles that nobody can see from any side: deep inside, and between the hood and the back"""
    r = Rays((p["V"], p["T"]), *others); g = np.random.default_rng(3).normal(size=(k, 3)); g = unit(g); V, N, T = p["V"], p["N"], p["T"]; free = np.zeros(len(V), bool)
    for q in g: d = unit(N * 1.02 + q); free |= r.dist(V + N * .0012, d, 9.) > 1.2
    j = np.unique(np.round(V / 2e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True); w = j[2].reshape(-1); on_ = np.zeros(len(j[1]), bool); np.logical_or.at(on_, w, free); t = w[T]; near = on_
    for _ in range(3): k = near[t].any(1); near = near.copy(); near[t[k]] = True
    f = near[t].all(1); u = np.unique(T[f]); m = -np.ones(len(V), int); m[u] = np.arange(len(u)); q = {a: p[a][u] for a in ("V", "N", "c", "uv", "ao", "flat")}; q["T"] = m[T[f]]; return q
def saved(name): return np.load(os.path.join(CACHE, f"hood-{name}.npz"))
def shaded_(s, h, least=.80, far=.10):
    """the hood's shade on the back stays light, as it is still there when a hijab takes the hood away"""
    d = cKDTree(h["V"]).query(s["V"], distance_upper_bound=far * 1.3)[0]; k = d < far; s["ao"] = np.where(k, 1 + least * fall(np.minimum(d, 1), far * .6, far), s["ao"]); return s
def wall(S, out=.0085, high=.040):
    """the outside of a standing collar, open at its top: a hood hooks on to a closed one and stands up round the neck"""
    P, o, _ = frame(S, np.linspace(-np.pi, np.pi, 120, endpoint=False)); return sheet(np.stack([P + o * out + [0, 0, h] for h in np.linspace(-.004, high, 7)], 1), np.repeat(o[:, None], 7, 1), True)
def parka():
    """what a hood falls on, and the line it is sewn on along: the parka and its collar"""
    from coats import parkashell
    c, S = parkashell()[:2]; return seamline(S), glue(c.p(), wall(S))
def ziphood():
    """the zipped hoodie has no collar: its hood stands close round the bare neck"""
    from coats import zipshell
    c, S = zipshell(); return seamline(S, .0025, .001), glue(c.p(), wall(S, -.002, .060))
def long15():
    """the long padded coat, zipped up nearly to the neck"""
    from jackets import longpuffer
    c = longpuffer(); return seamline(c.S), glue(c.p(), wall(c.S))
def denim9():
    """a jeans jacket worn open over a hoodie: the hood comes up inside its collar and falls down outside it"""
    from jackets import denimhood
    c, g = denimhood(); return seamline(neckseam(clear=.0065), .0040, .004), g
BASE = dict(nu=26, nv=36, m=8, rub=1.2, damp=3., gap=.004, noise=.0001, seed=1, high=.31, deep=.21, crown=.165, stand=.010, thick=.0082, bend=(4., 8.))
KINDS = dict(parka=(parka, dict(gap_=.004)), ziphood=(ziphood, dict(seed=2, gap_=.10, stand=.024, lean=.30, high=.29, deep=.20, crown=.15)),
             long15=(long15, dict(seed=3, gap_=.35, thick=.0120, bend=(9., 18.), high=.30, deep=.205)), denim9=(denim9, dict(seed=8, gap_=.16, stand=.020, lean=.65, high=.32, deep=.215, crown=.16)))
def seamline(S, out=.0120, up=.003): P, o, _ = frame(S, np.linspace(-np.pi, np.pi, 120, endpoint=False)); return np.c_[P[:, :2] + o[:, :2] * out, P[:, 2] + up]
if __name__ == "__main__":
    for k in sys.argv[1:] or KINDS: f, kw = KINDS[k]; S, b = f(); d = let_fall(S, (b["V"], b["T"]), **{**BASE, **kw}); np.savez_compressed(os.path.join(CACHE, f"hood-{k}.npz"), **{q: np.float32(d[q]) for q in d}); print(k, d["panels"].shape, d["strip"].shape, "lowest %.3f" % d["panels"][..., 2].min())
