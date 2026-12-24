"""Bags (round two, 2026-12-23): sewn and filled as real ones (sewn.py), with everything that is on a real bag modelled on top: zips, buckles, rings, chains, studs, rows of stitches, charms.
Our own designs after the kinds in David's reference photos; nothing is copied.
Every bag is built on the T-shirt and the jeans, the closest clothes. On the device `bags.ts` lifts it over whatever really lies under it there (a hoodie and its hood, a jacket, a head cloth, long hair) from the
`probes` in its row: points with the way out, where the lift is measured. Straps are drawn tight: where the body curves in under them they go straight across.
The straps are more exact than that: `strapped` sends their line along, and `straps.ts` lays them on the garment that is really worn. The tote hangs from the left hand (`carry` in its row).
A bag is put together in its own axes (u = across, y = away from the wearer, v = up) and then placed on the body by a Frame.
Colours in the piece (tint): g = the second colour (.5 = its edge), b = dark, a = what it is made of (BAG_STUFF, drawn in bagshade.ts).  python3 bags.py heart ...   fills those again."""
from clothes import *
from sewn import *
BAG_STUFF = {n: (i + .5) / 16 for i, n in enumerate("nylon canvas leather patent foil suede webbing metal net zip thread cord rubber plush print bottle".split())}
S_ = BAG_STUFF
_SURF = None
def surf():
    """what a bag lies on: the T-shirt, the jeans and the skin of the arms' roots, as rays"""
    global _SURF
    if _SURF is None:
        t, j = tee(), scanned(); _SURF = Rays((t["V"], t["T"]), (j["V"], j["T"]))
    return _SURF
SPINE = [((0, .026, .78), (0, .026, 1.20))]
def core(p):
    """the nearest point inside the body that a point on the surface is seen from: the spine, or over the shoulders the line out to the shoulder joint"""
    p = np.atleast_2d(p); best = np.zeros_like(p); bd = np.full(len(p), 9.)
    segs = SPINE + [((0, .030, 1.17), (s * .125, .036, 1.17)) for s in (1, -1)]
    for a, b in segs:
        a, b = np.array(a), np.array(b); d = b - a; k = np.clip((p - a) @ d / (d @ d), 0, 1); q = a + k[:, None] * d; e = np.linalg.norm(p - q, axis=1); w = e < bd; best[w] = q[w]; bd[w] = e[w]
    return best
def onto(P, gap):
    """points moved onto the outside of the clothes, `gap` above it, seen from inside the body; returns the points and the way out"""
    P = np.atleast_2d(np.asarray(P, float)); c = core(P); d = unit(P - c); hit, n, ok = surf().hit(c + d * .45, -d)
    q = np.where(ok[:, None], hit, P); return q + d * gap, d
def tight(C, gap, it=60, keep=()):
    """a strap pulled tight along a line of points on the clothes: where the surface curves in under it, it goes straight across"""
    C, D = onto(C, gap)
    for _ in range(it):
        m = C.copy(); m[1:-1] = (C[:-2] + C[2:]) / 2; s, D = onto(m, gap)
        out = ((m - s) * D).sum(1) > 0; C = np.where(out[:, None], m, s)                    # never under the cloth, else as straight as the neighbours allow
        for k in keep: C[k] = m[k] if out[k] else s[k]
    for _ in range(12):                                                     # a strap has no small waves: even it out, and lift it again where that took it under the cloth
        m = C.copy(); m[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4; s, D = onto(m, gap); C = np.where((((m - s) * D).sum(1) > 0)[:, None], m, s)
    return C, D
def path(P, n):
    """n even points along a smooth line through P"""
    P = np.asarray(P, float); P = P[np.r_[True, np.linalg.norm(np.diff(P, axis=0), axis=1) > 1e-6]]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, L[-1], n)
    from scipy.interpolate import CubicSpline
    return CubicSpline(L, P, bc_type="natural")(t)
def outline_rr(w, h, r, n=64):
    """a rounded rectangle, w wide and h high, as n points counter-clockwise from the middle of the lower edge"""
    k = np.linspace(0, 1, 2000, endpoint=False); P = np.array([_rr(q * _rrlen(w, h, r), w, h, r) for q in k]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[P, P[:1]], axis=0), axis=1))]
    t = np.linspace(0, L[-1], n, endpoint=False); return np.c_[np.interp(t, L, np.r_[P[:, 0], P[0, 0]]), np.interp(t, L, np.r_[P[:, 1], P[0, 1]])]
def _rrlen(w, h, r): return 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * np.pi * r
def _rr(k, w, h, r):
    a, b = w - 2 * r, h - 2 * r; q = np.pi * r / 2
    for (L, f) in ((a / 2, lambda d: (d, -h / 2)), (q, lambda d: (a / 2 + r * np.sin(d / r), -b / 2 - r * np.cos(d / r))), (b, lambda d: (w / 2, -b / 2 + d)), (q, lambda d: (a / 2 + r * np.cos(d / r), b / 2 + r * np.sin(d / r))),
                   (a, lambda d: (a / 2 - d, h / 2)), (q, lambda d: (-a / 2 - r * np.sin(d / r), b / 2 + r * np.cos(d / r))), (b, lambda d: (-w / 2, b / 2 - d)), (q, lambda d: (-a / 2 - r * np.cos(d / r), -b / 2 - r * np.sin(d / r))), (a / 2, lambda d: (-a / 2 + d, -h / 2))):
        if k <= L + 1e-12: return f(min(k, L))
        k -= L
    return (0, -h / 2)
def strap_line(ctrl, n, gap, keep=()):
    C = path(ctrl, n); return tight(C, gap, keep=keep)
def frame(az, z, r0=.0):
    """a place on the body: az = degrees round from the front towards the figure's left (+) or right (-), z = height. Returns (point on the clothes, across, up, out)"""
    a = np.radians(az); out = np.array([np.sin(a), -np.cos(a), 0]); U = np.array([np.cos(a), np.sin(a), 0]); c = np.array([0, .026, z]); hit, _, ok = surf().hit(c + out * .45, -out); return hit[0], U, np.array([0, 0, 1.]), out
def conform(O, U, Up, out, us, vs, gap=.005):
    """like backside, in a frame: how far along `out` the clothes are under a stiff bag, as a calm curve in (u, v) laid just outside every point"""
    A_, B_ = np.meshgrid(us, vs); u, v = A_.ravel(), B_.ravel(); P = O + u[:, None] * U + v[:, None] * Up; c = core(P); d = unit(P - c)
    hit, _, ok = surf().hit(P + out * .30, np.tile(-out, (len(P), 1))); y = (hit - O) @ out; A = np.c_[np.ones(len(u)), u, v, v ** 2]; k = np.linalg.lstsq(A[ok], y[ok], rcond=None)[0]
    k[0] += max(0, (y[ok] - A[ok] @ k).max()) + gap; return lambda u, v: k[0] + k[1] * u + k[2] * v + k[3] * v ** 2
def stiff(f):
    """a bag follows the trunk, never an arm: its weights are taken from the skin nearer the middle (`at`), so a strap over the shoulder moves with the shoulder
    and a bag under the arm stays at the side when the arm goes up"""
    def g():
        p = f(); V = p["V"]; p["wide"] = True; p["at"] = np.c_[V[:, 0] * .55, V[:, 1] * .9 + .0026, np.maximum(V[:, 2], .985)]; return p
    g.__name__ = f.__name__; return g
PROBES = {}
def probe(name, P, D, every=1, most=.026):
    """points where the lift over the clothes is measured on the device, with the way out and the most it may be lifted (a strap lies on the cloth
    on the shoulder and is not pushed up the side of a head cloth; the back of a bag clears a hood); in three.js' axes"""
    P, D = np.asarray(P)[::every], unit(np.asarray(D)[::every]); m = np.full(len(P), most)
    if most <= .04: low = fall(P[:, 2], 1.16, 1.21)[:, None]; D = unit(D * (1 - low) + unit((P - [0, .026, 0]) * [1 / .0169, 1 / .0081, 0]) * low); m = most + (.04 - most) * low[:, 0]      # below the armpit a strap is pushed straight out from the trunk, also by a loose top
    PROBES.setdefault(name, []).extend(np.round(np.c_[P[:, 0], P[:, 2], -P[:, 1], D[:, 0], D[:, 2], -D[:, 1], m], 4).tolist())
TRUNK = {}
def trunk(name, V, out):
    """the size of the bag itself, without its straps: the way out from the body (x, z), then its two ends along the body, its back and its top. Everything between them is moved as one thing on the device; in three.js' axes"""
    n = unit(np.array([out[0], -out[1]], float)); P = np.c_[V[:, 0], -V[:, 1]]; u = P @ [n[1], -n[0]]; TRUNK.setdefault(name, []).extend(np.round([n[0], n[1], u.min(), u.max(), (P @ n).min(), V[:, 2].max()], 4).tolist())
STRAPS = {}
def strapped(name, C, D, w, th, parts, ends=(.18, .18), every=2, hard=()):
    """the pieces of one strap, which the device lays on what is really worn (app/src/avatar/straps.ts): its line with the way out, and how wide and how thick it is there. ends = how far from each end it may hang free of the clothes on its way to the bag, hard = which of the pieces are metal or plastic and don't bend with it.
    The straps are the last pieces of a bag, in the order they are told here; in three.js' axes"""
    C, D = np.asarray(C, float), unit(np.asarray(D, float)); k = np.unique(np.r_[np.arange(0, len(C), every), len(C) - 1]); f = lambda a: np.c_[a[:, 0], a[:, 2], -a[:, 1]]; q = lambda a: np.broadcast_to(np.asarray(a, float), len(C))[k] / 2
    n = np.cumsum([0] + [len(np.unique(p["T"])) for p in parts]).tolist()
    STRAPS.setdefault(name, []).append(dict(n=n[-1], ends=list(ends), hard=[[n[i], n[i + 1] - n[i]] for i in hard], at=np.round(np.c_[f(C[k]), f(D[k]), q(w), q(th)], 4).ravel().tolist())); return parts
def backside(xs, zs, gap=.006, y0=.10):
    """where the back of the clothes is, as a calm curve y = a + b x² + c z + d z² laid just outside every point under it (a stiff bag doesn't follow each hollow)"""
    X, Z = np.meshgrid(xs, zs); P = np.c_[X.ravel(), np.full(X.size, y0), Z.ravel()]; c = np.c_[np.zeros(len(P)), np.full(len(P), .026), np.clip(P[:, 2], .80, 1.19)]
    hit, _, ok = surf().hit(c + [0, .5, 0], np.tile([0, -1., 0], (len(P), 1))); y = hit[:, 1]; A = np.c_[np.ones(len(P)), P[:, 0] ** 2, P[:, 2], P[:, 2] ** 2]; k = np.linalg.lstsq(A[ok], y[ok], rcond=None)[0]
    k[0] += max(0, (y[ok] - A[ok] @ k).max()) + gap; return lambda x, z: k[0] + k[1] * x ** 2 + k[2] * z + k[3] * z ** 2
#KIT
# ---------- the kit: everything that is sewn or riveted on ----------
def thin(C, tol=.0003, far=.011):
    """which points of a line are needed: where it bends, and one at least every `far` metres"""
    C = np.asarray(C, float); n = len(C); keep = np.zeros(n, bool); keep[[0, -1]] = True; st = [(0, n - 1)]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        d = C[b] - C[a]; k = np.clip((C[a + 1:b] - C[a]) @ d / max(d @ d, 1e-12), 0, 1); e = np.linalg.norm(C[a + 1:b] - C[a] - k[:, None] * d, axis=1); m = a + 1 + int(np.argmax(e))
        if e.max() <= tol:
            if L[b] - L[a] <= far: continue
            m = min(max(int(np.searchsorted(L, (L[a] + L[b]) / 2)), a + 1), b - 1)
        keep[m] = True; st += [(a, m), (m, b)]
    return np.where(keep)[0]
def few(C, out, tol=.0003, far=.011): k = thin(C, tol, far); return np.asarray(C, float)[k], (out if out is None or np.ndim(out) < 2 else np.asarray(out)[k]), k
def tub(C, r, seg=8, g=0., b=0., s="cord", flat=1., closed=False, out=None, caps=True):
    """a round (or flattened) bar along a line. closed: the line's last point is its first. uv = metres along and round"""
    C, out, k = few(C, out, min(.0006, np.max(r) * .28), .014); r = np.asarray(r)[k] if np.ndim(r) else r; n = len(C); tg = unit(np.gradient(C, axis=0)) if not closed else unit(np.roll(C[:-1], -1, 0) - np.roll(C[:-1], 1, 0))
    if closed: C = C[:-1]; n -= 1
    if out is None:                                                          # carried along the line, so that it never twists
        q = np.cross(tg[0], [.31, .22, 1]); N = [unit(q)]
        for i in range(1, n): v = N[-1] - tg[i] * (N[-1] @ tg[i]); N.append(unit(v))
        N = np.array(N)
        if closed: a = np.arctan2(np.cross(N[-1], N[0]) @ tg[0], N[-1] @ N[0]); th = np.arange(n) / n * a; B = np.cross(tg, N); N = N * np.cos(th)[:, None] + B * np.sin(th)[:, None]
    else: N = np.broadcast_to(out, C.shape); N = unit(N - tg * (N * tg).sum(1, keepdims=True))
    B = np.cross(tg, N); a = np.linspace(0, 2 * np.pi, seg, endpoint=False); R = np.broadcast_to(r, n); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    V = (C[:, None] + (N[:, None] * (np.cos(a) * flat)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]) * R[:, None, None]).reshape(-1, 3); uv = np.c_[np.repeat(L, seg), (np.tile(a, n) - np.pi) * np.repeat(R, seg)]
    m = n if closed else n - 1; i, j = np.meshgrid(np.arange(m), np.arange(seg), indexing="ij"); i, j = i.ravel(), j.ravel(); q = lambda i, j: i % n * seg + j % seg; T = np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]])
    if not closed and caps: V = np.r_[V, C[[0, -1]]]; e = len(V); uv = np.r_[uv, uv[[0, -1]]]; T = np.r_[T, [(e - 2, (k + 1) % seg, k) for k in range(seg)][::-1], [(e - 1, (n - 1) * seg + k, (n - 1) * seg + (k + 1) % seg) for k in range(seg)]]
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); k = slice(0, m * seg)
    if (f[k] * (V[T[k, 0]] - C[T[k, 0] // seg])).sum() < 0: T = T[:, ::-1]
    return piece(V, T, g, b, S_[s], uv=uv)
def ribbon(C, out, w, th, g=0., b=0., s="webbing", pad=0., seg=12, turn=0.):
    """a flat strap along C, w wide (one number or one for each point), th thick, its flat side facing `out`; pad = how much the outer side swells (a padded strap)"""
    C, out, k = few(C, out, .0004); w = np.asarray(w)[k] if np.ndim(w) else w; n = len(C); tg = unit(np.gradient(C, axis=0)); N = np.broadcast_to(out, C.shape); N = unit(N - tg * (N * tg).sum(1, keepdims=True)); B = np.cross(tg, N); W = np.broadcast_to(np.asarray(w, float), n); hw = W / 2; r = np.minimum(th / 2, hw)
    xs = np.array([-1, -1, -.86, -.45, 0, .45, .86, 1, 1, .8, 0, -.8]); ys = np.array([-.2, .35, 1, 1, 1, 1, 1, .35, -.2, -1, -1, -1]); pf = np.clip(1 - np.abs(xs) ** 2.4, 0, 1) * (ys > .9); ins = np.where(np.abs(xs) == .86, 1 - np.minimum(.9 * r / hw, .3)[:, None], np.abs(xs)[None] * np.where(np.abs(xs) == 1, 1, 1)); X = np.sign(xs)[None] * ins * hw[:, None]
    V = C[:, None] + B[:, None] * X[..., None] + N[:, None] * (ys * th / 2 + pf * pad)[None, :, None]; m = len(xs); V = V.reshape(-1, 3); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; uv = np.c_[np.repeat(L, m), X.reshape(-1)]
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m), indexing="ij"); i, j = i.ravel(), j.ravel(); q = lambda i, j: i * m + j % m; T = np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]])
    V = np.r_[V, C[[0, -1]]]; e = len(V); uv = np.r_[uv, uv[[4, -8]]]; T = np.r_[T, [(e - 2, k, (k + 1) % m) for k in range(m)], [(e - 1, (n - 1) * m + (k + 1) % m, (n - 1) * m + k) for k in range(m)]]
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); k = np.arange(2 * (n - 1) * m)
    if (f[k] * (V[T[k]].mean(1) - C[np.minimum(T[k, 0] // m, n - 1)])).sum() < 0: T = T[:, ::-1]
    return piece(V, T, g, b, S_[s], uv=uv)
def strip(C, out, w, g=0., b=0., s="thread", lift=.0005, up=0.):
    """a thin band without a back that lies on the cloth: a row of stitches, a zip. up = how much its middle stands up"""
    C, out, k = few(C, out, .00025, .009); n = len(C); tg = unit(np.gradient(C, axis=0)); N = np.broadcast_to(out, C.shape); N = unit(N - tg * (N * tg).sum(1, keepdims=True)); B = np.cross(tg, N); xs = np.array([-.5, .5]) if not up else np.array([-.5, -.22, 0, .22, .5]); m = len(xs)
    V = (C[:, None] + B[:, None] * (xs * w)[None, :, None] + N[:, None] * (lift + up * (np.abs(xs) < .3))[None, :, None]).reshape(-1, 3); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; T = grid(n, m); p = piece(V, T, g, b, S_[s], uv=np.c_[np.repeat(L, m), np.tile(xs * w, n)])
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); p["T"] = T if (f * N[T[:, 0] // m]).sum() > 0 else T[:, ::-1]; p["N"] = np.repeat(N, m, 0); return p
def stitch(C, out, g=1., b=0., lift=.0006): return strip(C, out, .0017, g, b, "thread", lift)
def side(C, out, d):
    """the line d metres beside C, on the same surface"""
    C = np.asarray(C, float); tg = unit(np.gradient(C, axis=0)); N = np.broadcast_to(out, C.shape); return C + np.cross(tg, unit(N - tg * (N * tg).sum(1, keepdims=True))) * d
def strap(C, out, w, th, g=0., b=0., s="leather", rows=.0028, thread=1., pad=0.):
    """a strap with a row of stitches along both edges"""
    p = [ribbon(C, out, w, th, g, b, s, pad)]; N = unit(np.broadcast_to(out, np.shape(C))); hw = np.broadcast_to(w, len(C)) / 2
    if rows: p += [stitch(side(np.asarray(C), N, 0) + (side(np.asarray(C), N, 1) - np.asarray(C)) * (k * (hw - rows))[:, None] + N * (th / 2 + pad * .35), N, thread) for k in (-1, 1)]
    return glue(*p)
class At:
    """a place on the bag: p, Z = away from the surface, Y = up along it, X = across"""
    def __init__(s, p, n, up=(0, 0, 1)): s.p = np.asarray(p, float); s.Z = unit(np.asarray(n, float)); u = np.asarray(up, float); s.Y = unit(u - s.Z * (u @ s.Z)); s.X = np.cross(s.Y, s.Z)
    def __call__(s, x, y, z=0.): x, y, z = np.broadcast_arrays(np.asarray(x, float), y, z); return s.p + x[..., None] * s.X + y[..., None] * s.Y + z[..., None] * s.Z
    def move(s, x=0, y=0, z=0): q = At(s.p, s.Z, s.Y); q.p = s(x, y, z); return q
    def turned(s, a): q = At(s.p, s.Z, s.Y); c, k = np.cos(np.radians(a)), np.sin(np.radians(a)); q.X, q.Y = s.X * c + s.Y * k, s.Y * c - s.X * k; return q
def lathe(a, prof, seg=16, g=0., b=0., s="metal", axis="Z"):
    """turned on a lathe round the place's axis: prof = [(radius, height)]"""
    prof = np.asarray(prof, float); t = np.linspace(0, 2 * np.pi, seg, endpoint=False); r, h = prof.T; x, y, z = r[None] * np.cos(t)[:, None], r[None] * np.sin(t)[:, None], np.broadcast_to(h, (seg, len(h))); V = (a(x, y, z) if axis == "Z" else a(x, z, y)).reshape(-1, 3); T = grid(seg, len(h), True); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]
    p = piece(V, T, g, b, S_[s], uv=np.c_[np.repeat(t, len(h)) * max(r.max(), 1e-4), np.tile(L, seg)]); k = V[T].mean(1); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); c = a(0, 0, h.mean()) if axis == "Z" else a(0, h.mean(), 0)
    if (f * (k - c)).sum() < 0: p["T"] = T[:, ::-1]; p["N"] = normals(V, p["T"])
    return p
def ball(a, rx, ry, rz, g=0., b=0., s="metal", nu=14, nv=9):
    t = np.linspace(0, np.pi, nv); p = lathe(a, np.c_[np.sin(t), np.cos(t)], nu, g, b, s); V = p["V"] - a.p; V = a((V @ a.X) * rx, (V @ a.Y) * ry, (V @ a.Z) * rz); p["V"] = V; p["N"] = normals(V, p["T"]); p["uv"] = p["uv"] * max(rx, ry, rz); return p
def stud(a, r=.004, h=.0026, g=0., b=0., s="metal"): return lathe(a, [(r * 1.18, 0), (r * 1.2, h * .22), (r * 1.02, h * .36), (r * .92, h * .5), (r * .62, h * .88), (0, h)], 12, g, b, s)
def eyelet(a, r=.004, b=0.): return glue(lathe(a, [(r * 1.65, 0), (r * 1.6, r * .28), (r * 1.3, r * .42), (r, r * .3), (r * .92, -r * .1)], 16, 0, b, "metal"), lathe(a, [(r * .98, r * .02), (0, r * .02)], 12, 0, 1, "nylon"))
def loop(a, pts, r, b=0., s="metal", g=0., seg=7, flat=1.): pts = np.asarray(pts, float); q = a(pts[:, 0], pts[:, 1], pts[:, 2] if pts.shape[1] > 2 else 0.); return tub(np.r_[q, q[:1]], r, seg, g, b, s, closed=True, flat=flat, out=a.Z if flat != 1 else None)
def oring(a, R=.009, r=.0016, b=0., n=22): t = np.linspace(0, 2 * np.pi, n, endpoint=False); return loop(a, np.c_[R * np.cos(t), R * np.sin(t)], r, b)
def dring(a, w=.022, r=.0016, b=0.): t = np.linspace(0, np.pi, 13); return loop(a, np.r_[np.c_[w / 2 * np.cos(t), -w * .55 * np.sin(t)], np.c_[np.linspace(-w / 2, w / 2, 7)[1:-1], np.zeros(5)]], r, b)
def buckle(a, w=.026, h=.024, r=.0018, b=0.):
    """a frame with a prong that lies over it; the strap runs along Y under the bar"""
    o = outline_rr(w, h, min(w, h) * .2, 36); fr = loop(a, o, r, b, flat=.72); pr = tub(a(np.zeros(7), np.linspace(-h / 2, h / 2 + .0006, 7), np.array([.0012, .0026, .0030, .0028, .0026, .0026, .0022])), .0013, 7, 0, b, "metal"); return glue(fr, pr, tub(a(np.array([-.0028, .0028]), -h / 2, 0.), r * 1.35, 8, 0, b, "metal"))
def slider(a, w=.030, h=.020, b=1., s="rubber"):
    """the plastic ladder a webbing is pulled tight in"""
    return glue(loop(a, outline_rr(w, h, .003, 32), .0022, b, s, flat=.8), *[tub(a(np.linspace(-w / 2, w / 2, 4), y, .0008), .0018, 6, 0, b, s) for y in (-h * .12, h * .2)])
def hook(a, k=1., b=0.):
    """a swivel hook that hangs down from the strap (Y = up): a ring, a neck, and a drop-shaped hook with its little lever"""
    t = np.linspace(0, 2 * np.pi, 22, endpoint=False); drop = np.c_[.0062 * np.sin(t) * (1 - .28 * np.cos(t)), -.0185 + .0098 * np.cos(t)] * k; return glue(oring(a.move(y=.004 * k), .0058 * k, .0013 * k, b, 16), lathe(a.move(y=-.0065 * k), np.array([(0, .0062), (.0022, .0056), (.0030, .0030), (.0022, .0008), (.0034, -.0004), (.0036, -.0024), (.0016, -.0036)]) * k, 10, 0, b, "metal", "Y"), loop(a, drop, .0016 * k, b), stud(a.move(x=.0056 * k, y=-.0150 * k, z=.0010 * k), .0016 * k, .0014 * k, 0, b))
def aimed(e, q, out):
    """a place at e for a hook that reaches straight to q"""
    u = unit(e - q); return At(e, unit(np.asarray(out) - u * (u @ out)), u)
def chain(C, out, pitch=.0115, w=.0085, r=.0014, b=0., turn=90):
    """links that grip each other along a line, every other one turned"""
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; n = max(2, int(round(L[-1] / pitch))); t = np.linspace(0, L[-1], n); P = np.stack([np.interp(t, L, C[:, j]) for j in range(3)], 1); N = np.stack([np.interp(t, L, np.broadcast_to(out, C.shape)[:, j]) for j in range(3)], 1); tg = unit(np.gradient(P, axis=0)); q = []; l = pitch / 2 + 2 * r
    u = np.linspace(0, np.pi, 5); o = np.r_[np.c_[w / 2 * np.cos(u), l - w / 2 + w / 2 * np.sin(u)], np.c_[-w / 2 * np.cos(u), -(l - w / 2) - w / 2 * np.sin(u)]]
    for i in range(n): a = At(P[i], N[i], tg[i]); c, s = np.cos(np.radians(45 if i % 2 else -45)), np.sin(np.radians(45 if i % 2 else -45)); a.X, a.Z = a.X * c + a.Z * s, a.Z * c - a.X * s; q.append(loop(a, o, r, b, seg=5))
    return glue(*q)
def plate(a, ol, th=.002, bev=.0006, g=0., b=0., s="leather", uvk=1.):
    """a flat thing cut out along an outline, th thick, with a softly rounded edge"""
    ol = np.asarray(ol, float); n = len(ol); c = ol.mean(0); d = unit(np.roll(ol, -1, 0) - np.roll(ol, 1, 0)); nr = np.c_[d[:, 1], -d[:, 0]]; nr = nr if (nr * (ol - c)).sum() > 0 else -nr; rows = [(0, 0.), (0, th - bev), (-bev, th), (-bev * 3, th)]; V = [a(*(ol + nr * i).T, z) for i, z in rows]; uv = [ol + nr * i for i, z in rows]
    f = [.6, .25]; V += [a(*(c + (ol + nr * rows[-1][0] - c) * k).T, th) for k in f] + [a(c[0], c[1], th)[None]]; uv += [c + (ol - c) * k for k in f] + [c[None]]; m = len(rows) + len(f); T = grid(n, m, True); idx = lambda i, j: j * n + i % n
    i, j = np.meshgrid(np.arange(n), np.arange(m - 1), indexing="ij"); i, j = i.ravel(), j.ravel(); T = np.concatenate([np.c_[idx(i, j), idx(i + 1, j), idx(i + 1, j + 1)], np.c_[idx(i, j), idx(i + 1, j + 1), idx(i, j + 1)], np.c_[idx(np.arange(n), m - 1), idx(np.arange(n) + 1, m - 1), np.full(n, m * n)]]); V = np.concatenate(V)
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f[-n:] @ a.Z).sum() > 0 else T[:, ::-1]; return piece(V, T, g, b, S_[s], uv=np.concatenate(uv) * uvk)
def ring_line(ol, d):
    """an outline drawn d metres further in"""
    ol = np.asarray(ol, float); t = unit(np.roll(ol, -1, 0) - np.roll(ol, 1, 0)); nr = np.c_[t[:, 1], -t[:, 0]]; nr = nr if (nr * (ol - ol.mean(0))).sum() > 0 else -nr; q = ol - nr * d; return np.r_[q, q[:1]]
def patch(a, ol, th=.002, g=1., s="leather", row=.0028, thread=0.):
    """a sewn-on patch with stitches round its edge"""
    q = ring_line(ol, row); return glue(plate(a, ol, th, g=g, s=s), stitch(a(q[:, 0], q[:, 1], th), a.Z, thread))
def puller(a, long=.026, b=0., tab="leather", g=1.):
    """the slider of a zip with its pull: a metal body, a ring and a leather tab that hangs down (Y = up)"""
    o = np.array([(-.0038, .0045), (-.0030, -.0045), (.0030, -.0045), (.0038, .0045)]); o = evenly(o, .0016); r = [plate(a, o, .0032, .0010, 0, b, "metal"), tub(a(np.zeros(5), np.array([.003, .002, 0, -.002, -.003]), np.array([.0030, .0052, .0058, .0052, .0030])), .0009, 6, 0, b, "metal"), oring(a.move(y=-.0050, z=.0050), .0034, .0009, b, 12)]
    if tab: t = np.linspace(0, np.pi, 8); q = np.r_[np.c_[.0040 * np.cos(t), -.0100 + .0040 * np.sin(t)], np.c_[-.0048 * np.cos(t), -long - .0048 * np.sin(t)]]; m = a.move(z=.0044); r += [plate(m, q, .0020, .0007, g, 0, tab)]
    return glue(*r)
def tassel(a, long=.05, n=16, g=1., b=0., s="suede", r=.0055):
    """a little leather tassel: a wound top and narrow strips that hang and spread a little"""
    k = np.random.default_rng(4); q = [lathe(a, [(0, .002), (r * .5, .0015), (r * .72, 0), (r * .8, -.004), (r * .8, -.011), (r * .95, -.012)], 12, g, b, "leather", "Y"), lathe(a.move(y=-.0085), [(r * .86, .0022), (r * .98, .0012), (r * .98, -.0012), (r * .86, -.0022)], 14, 0, 0, "metal", "Y")]
    for i in range(n): t = 2 * np.pi * i / n + k.uniform(-.1, .1); d = np.array([np.cos(t), np.sin(t)]); h = np.linspace(0, 1, 6); w = r * (.72 + .55 * h ** .7 + k.uniform(-.1, .12) * h); l = long * k.uniform(.93, 1.02); C = a(d[0] * w, -.011 - l * h, d[1] * w); q.append(ribbon(C, a.X * d[0] + a.Z * d[1], .0030, .0010, g, b, s, seg=6))
    return glue(*q)
def hangtag(a, w=.020, h=.030, g=1., s="leather"):
    """a leather tag on a thin loop"""
    o = np.array([(-w / 2, -h), (w / 2, -h), (w / 2, -.006), (w * .26, 0), (-w * .26, 0), (-w / 2, -.006)]); o = evenly(o, .003); return glue(patch(a, o, .0022, g, s, .0022, 0), eyelet(a.move(y=-.0055, z=.0022), .0014), tub(a(np.array([0, -.002, -.0005, .001, .0005]), np.array([-.0050, .004, .012, .004, -.0050]), np.array([.003, .003, .001, -.001, 0])), .0007, 6, g, 0, "leather"))
def olle(a, k=1.):
    """a small plush owl on a key ring, the app's own Olle. a = where it hangs from"""
    m = a.move(y=-.030 * k, z=.004 * k); q = [oring(a.move(y=-.004 * k), .0055 * k, .0010 * k), ball(m, .0165 * k, .0195 * k, .0130 * k, 0, 0, "plush", 18, 12), ball(m.move(y=-.0055 * k, z=.0045 * k), .0108 * k, .0118 * k, .0100 * k, 1, 0, "plush", 14, 9)]
    for s in (-1, 1): e = m.move(x=s * .0062 * k, y=.0055 * k, z=.0098 * k); q += [ball(e, .0062 * k, .0062 * k, .0030 * k, 1, 0, "patent", 14, 7), ball(e.move(x=-s * .0008 * k, z=.0018 * k), .0034 * k, .0034 * k, .0018 * k, 0, 1, "patent", 12, 6), ball(m.move(x=s * .0105 * k, y=.0185 * k), .0038 * k, .0072 * k, .0032 * k, 0, 0, "plush", 8, 6), ball(m.move(x=s * .0160 * k, y=-.0030 * k), .0040 * k, .0110 * k, .0072 * k, 0, 0, "plush", 8, 7)]
    q.append(ball(m.move(y=.0008 * k, z=.0125 * k), .0020 * k, .0032 * k, .0026 * k, 0, 0, "metal", 8, 6)); return glue(*q)
# ---------- the sewn body ----------
def ironed(V, b, much, wide=.022, reach=.020):
    """the seams pull the cloth into small waves; a bag with stiff edges has calmer ones. Takes `much` of the waves shorter than about 3 x wide out of the lines round the strip, and the cloth beside them follows"""
    from scipy.ndimage import gaussian_filter1d as gf; from scipy.spatial import cKDTree; V = np.array(V, float); M = np.zeros(V.shape); R = np.unique(np.concatenate(b["rows"]))
    for r in b["rows"]: h = np.linalg.norm(np.diff(V[r], axis=0), axis=1).mean(); w = gf(V[r], wide / h, axis=0, mode="wrap"); M[r] = (2 * w - gf(w, wide / h, axis=0, mode="wrap") - V[r]) * much      # smoothed once and the lost roundness given back
    k = np.setdiff1d(np.arange(len(V)), R); d, i = cKDTree(V[R]).query(V[k], k=6); q = 1 / (d + .001) ** 2; M[k] = (M[R[i]] * q[..., None]).sum(1) / q.sum(1)[:, None] * np.exp(-(d[:, 0] / reach) ** 2)[:, None]; return V + M
class Body:
    """a sewn and filled body in the bag's own axes, as a surface to put things on. rests(u, v) = how far out the wearer (or the bag under a pocket) is; held(V, b) = the points that don't move"""
    def __init__(s, name, ol, depth, h, rests, held, iron=0., **kw):
        b = cut(ol, depth, h, coarse=kw.pop("coarse", 2.2)); turn = kw.pop("turn", None)
        if turn is not None: b["V"] = b["V"] @ np.array(turn, float).T + np.array(kw.pop("shift", (0, 0, 0)), float)
        V0 = b["V"]; y = rests(V0[:, 0], V0[:, 2]) if rests else 0.; d = b["V"][:, 1].copy(); lo = np.zeros(len(d)); D = d.max() - d.min(); st = V0.copy(); st[:, 1] = (y + d - d.min() if kw.pop("lean", True) else d) + .0005; pin = held(st, b); kw.pop("start", None); g = kw.pop("ends", None); kw.update(dict(hold=g(st)) if g else {})
        s.b = b; s.V = kept(name, lambda: fill(b, pin, start=st, wall=rests, **kw), b["V"], b["T"], st, pin, repr(sorted((k, v) for k, v in kw.items() if not callable(v) and k != "hold")), kw["gather"](st, None) if "gather" in kw else "", kw.get("hold", "")); s.T = b["T"]; s.V = ironed(s.V, b, iron) if iron else s.V; s.N = normals(s.V, s.T); f = b["part"] < 2; s.rays = Rays((s.V, s.T[f])); s.h = h
        gu = np.arange(s.V[:, 0].min(), s.V[:, 0].max(), .004); gv = np.arange(s.V[:, 2].min(), s.V[:, 2].max(), .004); A, B = np.meshgrid(gu, gv, indexing="ij"); p, _, ok = s.rays.hit(np.c_[A.ravel(), np.full(A.size, 1.), B.ravel()], np.tile([0, -1., 0], (A.size, 1))); y = np.where(ok, p[:, 1], np.nan).reshape(A.shape); s.gu, s.gv, s.y0 = gu, gv, y
        i = np.isnan(y); from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf; ix = edt(i, return_distances=False, return_indices=True); s.Y = gf(y[tuple(ix)], .8); s.Ys = gf(s.Y, 2.4)
    def y(s, u, v, calm=False): from scipy.ndimage import map_coordinates as mc; u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); return mc(s.Ys if calm else s.Y, [(u.ravel() - s.gu[0]) / .004, (v.ravel() - s.gv[0]) / .004], order=1, mode="nearest").reshape(u.shape)
    def on(s, u, v, lift=0., calm=False):
        """points on the outside at (u, v), and the way out there"""
        u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); e = .003; q = np.stack([-(s.y(u + e, v, calm) - s.y(u - e, v, calm)) / (2 * e), np.ones(u.shape), -(s.y(u, v + e, calm) - s.y(u, v - e, calm)) / (2 * e)], -1); n = unit(q); return np.stack([u, s.y(u, v, calm), v], -1) + n * lift, n
    def at(s, u, v, lift=0., up=(0, 0, 1)): p, n = s.on(u, v, lift, True); return At(p, n, up)
    def ring(s, k=0): r = s.b["front"] if k == 0 else s.b["back"]; return np.r_[s.V[r], s.V[r[:1]]], np.r_[s.N[r], s.N[r[:1]]]
    def seam(s, j):
        """the line round the strip, j = 0 at the front .. 1 at the back"""
        n = len(s.b["ol"]); m = s.b["rows"]; r = m[int(round(j * (len(m) - 1)))]; return np.r_[s.V[r], s.V[r[:1]]], np.r_[s.N[r], s.N[r[:1]]]
    def cloth(s, stuff, two=None, uv=None):
        """the body as a piece. two(part, uv, V) -> metres from the edge between the two colours (over 0 = the second colour)"""
        T, part, U = s.T, s.b["part"], s.b["uv"]; key = np.c_[T.ravel(), np.repeat(part, 3)]; q, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); V, N, w, pt = s.V[q[:, 0]], s.N[q[:, 0]], U.reshape(-1, 2)[first], q[:, 1]
        strip_ = np.where(part == 1)[0]; bad = strip_[np.ptp(U[strip_, :, 0], axis=1) > .1] if len(strip_) else []                                                          # where the strip closes on itself its metres start again
        T2 = inv.reshape(-1, 3).copy(); ex = []
        for t in bad:
            for c in range(3):
                if U[t, c, 0] > .1: ex.append((t, c, len(V) + len(ex)))
        if ex: V, N, pt = np.r_[V, [s.V[T[t, c]] for t, c, _ in ex]], np.r_[N, [s.N[T[t, c]] for t, c, _ in ex]], np.r_[pt, [1] * len(ex)]; w = np.r_[w, [U[t, c] for t, c, _ in ex]]; [T2.__setitem__((t, c), k) for t, c, k in ex]
        g = np.zeros(len(V)) if two is None else np.clip(.5 + np.asarray(two(pt, w, V)) / .024, 0, 1); p = piece(V, T2, g, 0, S_[stuff], uv=w, N=N); return p
class Frame:
    """where the bag's own axes lie on the body: O = the middle of its back, out = away from the wearer"""
    def __init__(s, O, out, up=(0, 0, 1), roll=0.): s.O = np.asarray(O, float); s.Y = unit(np.asarray(out, float)); s.Z = np.asarray(up, float); s.X = np.cross(s.Y, s.Z); c, k = np.cos(roll), np.sin(roll); s.X, s.Z = s.X * c + s.Z * k, s.Z * c - s.X * k
    def __call__(s, P): P = np.asarray(P, float); return s.O + P[..., :1] * s.X + P[..., 1:2] * s.Y + P[..., 2:3] * s.Z
    def d(s, D): D = np.asarray(D, float); return D[..., :1] * s.X + D[..., 1:2] * s.Y + D[..., 2:3] * s.Z
    def put(s, p): p["V"] = s(p["V"]); p["N"] = s.d(p["N"]); return p
    def body(s, us, vs, gap=.005): f = conform(s.O, s.X, s.Z, s.Y, us, vs, gap); return lambda u, v: f(np.asarray(u, float), np.asarray(v, float))
def over(P, y, lift):
    """a cord or a strap pulled tight between the first and the last of the points (u, v): where the cloth stands up under it, it bends round it, else it goes straight. y(u, v) = how high the cloth is"""
    P = np.asarray(P, float); h = y(P[:, 0], P[:, 1]); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; H = [0]
    for i in range(1, len(t)):
        while len(H) > 1 and (h[H[-1]] - h[H[-2]]) * (t[i] - t[H[-2]]) <= (h[i] - h[H[-2]]) * (t[H[-1]] - t[H[-2]]): H.pop()
        H.append(i)
    q = np.interp(t, t[H], h[H]) + lift
    for _ in range(3): q[1:-1] = np.maximum((q[:-2] + 2 * q[1:-1] + q[2:]) / 4, h[1:-1] + lift)
    return np.stack([P[:, 0], q, P[:, 1]], 1)
def highest(*bs):
    """how high the outermost of several bodies is"""
    def y(u, v): q = [np.where((np.asarray(v) > b.gv[0]) & (np.asarray(v) < b.gv[-1]) & (np.asarray(u) > b.gu[0]) & (np.asarray(u) < b.gu[-1]) | (b is bs[0]), b.y(u, v), -9) for b in bs]; return np.max(q, 0)
    return y
def edge(P, ol, d=.0012): return cKDTree(evenly(ol, .001)).query(P[:, [0, 2]])[0] < d
def line(*P, n=40): return path(np.asarray(P, float), n)
def round_(P, n=None): P = np.asarray(P, float); return smooth(P, n or 400)
def half(P):
    """an outline from its right half, bottom to top; the left one mirrors it"""
    P = np.asarray(P, float); m = P[::-1] * [-1, 1]; m = m[np.abs(m[:, 0]) > 1e-9]; return smooth(np.r_[P, m], 500)
def owned(name, p): PROBES.setdefault(name, []); del PROBES[name][:]; STRAPS.setdefault(name, []); del STRAPS[name][:]
def skin(b, ol, th=.0020, g=0., k=0., s="leather", lift=.0002, h=.0060, calm=True, row=0., thread=1.):
    """a piece of leather or cloth cut along an outline (u, v) that lies on the bag and follows it, th thick; row = a row of stitches so far from its edge"""
    P, T = flat(evenly(ol, h * .8), h); n = len(evenly(ol, h * .8)); t, N = b.on(P[:, 0], P[:, 1], 0., calm); o = P[:n]; d = unit(np.roll(o, -1, 0) - np.roll(o, 1, 0)); nr = np.c_[d[:, 1], -d[:, 0]]; nr = nr if (nr * (o - o.mean(0))).sum() > 0 else -nr; out = o + nr * th * .4; e, En = b.on(out[:, 0], out[:, 1], 0., calm)
    V = np.r_[t + N * (lift + th), e + En * (lift + th * .55), e + En * (lift - .0012)]; m = len(P); i = np.arange(n); j = (i + 1) % n; Q = np.concatenate([np.c_[a[i], a[j], b_[j]] for a, b_ in ((np.arange(n), m + np.arange(n)), (m + np.arange(n), m + n + np.arange(n)))] + [np.c_[a[i], b_[j], b_[i]] for a, b_ in ((np.arange(n), m + np.arange(n)), (m + np.arange(n), m + n + np.arange(n)))])
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() > 0 else T[:, ::-1]; f = np.cross(V[Q[:, 1]] - V[Q[:, 0]], V[Q[:, 2]] - V[Q[:, 0]]); c = np.r_[nr[i], nr[i], nr[i], nr[i]]; Q = Q if (f[:, 0] * c[:, 0] + f[:, 2] * c[:, 1]).sum() > 0 else Q[:, ::-1]
    q = [piece(V, np.r_[T, Q], g, k, S_[s], uv=np.r_[P, out, out + nr * .002])]
    if row: r = ring_line(evenly(ol, .003), row); q.append(stitch(*b.on(r[:, 0], r[:, 1], lift + th, calm), thread))
    return glue(*q)
def rr(w, h, r, u=0., v=0., n=60): return outline_rr(w, h, r, n) + [u, v]
def between(C, N, keep):
    """the part of a closed line where keep(points) is true, in order"""
    C, N = C[:-1], N[:-1]; k = np.where(keep(C))[0]; return (lambda k: (C[k], N[k]))(np.roll(k, -int(np.argmax(np.diff(np.r_[k[-1] - len(C), k]) > 1))))
def pulled(C, a, z, gap, n=None, over=None):
    """a strap pulled really tight between two fixed ends that hang free in the air: straight where nothing is in its way, else the shortest way over the clothes, and through the point `over` (the top of the shoulder).
    First with few points, then with more and more, so that no bend of the drawn line is left. Returns its points and the way out"""
    n = n or len(C); a, z = np.asarray(a, float), np.asarray(z, float)
    if over is not None:
        k = int(np.argmin(np.linalg.norm(C - over, axis=1))); o = onto(over, gap)[0][0]; m = max(12, int(n * k / len(C))); P = np.r_[pulled(C[:k + 1], a, o, gap, m)[0], pulled(C[k:], o, z, gap, n - m + 1)[0][1:]]
        for _ in range(40): m_ = P.copy(); m_[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; s, D = onto(m_, gap); P = np.where((((m_ - s) * D).sum(1) > 0)[:, None], m_, s); P[0], P[-1] = a, z        # no corner on the shoulder
        return P, onto(P, gap)[1]
    C = np.array(C); C[0], C[-1] = a, z
    for q in [q for q in (10, 20, 40, 80) if q < n] + [n]:
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; C = np.stack([np.interp(np.linspace(0, L[-1], q), L, C[:, k]) for k in range(3)], 1); it = 70
        for i in range(it): m = C.copy(); m[1:-1] = (C[:-2] + (2 * C[1:-1] if i > it - 14 else 0) + C[2:]) / (4 if i > it - 14 else 2); s, D = onto(m, gap); C = np.where((((m - s) * D).sum(1) > 0)[:, None], m, s); C[0], C[-1] = a, z
    return C, onto(C, gap)[1]
def calmed(C, D, n=40):
    """the line without the small wrinkles of the clothes under it, and with a way out that turns evenly: a strap is stiffer than a T-shirt"""
    C, D = C.copy(), D.copy()
    for i in range(n * 3):
        if i < n: C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
        D[1:-1] = (D[:-2] + 2 * D[1:-1] + D[2:]) / 4
    return C, unit(D)
def eased(D, a, z, n=14):
    """the way a strap faces goes softly over to how it is fixed at its ends"""
    k = np.arange(len(D)); f = ss(n, 2, k)[:, None]; g = ss(len(D) - 1 - n, len(D) - 3, k)[:, None]; return unit(D * (1 - f) * (1 - g) + np.asarray(a) * f + np.asarray(z) * g)
def sling(F, a, z, n=150, gap=.004, reach=.0):
    """the line of a strap worn across the body: from the bag's inner end `a` up over the chest to the left shoulder, down the back and round the right side to its outer end `z` (both in the bag's axes).
    reach = room for a hook at both ends: the line starts so far from a and z, on the way to where it goes. Returns the line, the way it faces (at its ends like the bag) and the way out from the body"""
    ci, co = F(np.array(a, float)), F(np.array(z, float)); top = (.098, .018, 1.300); C0 = path([ci, (-.010, -.095, 1.090), (.070, -.070, 1.240), top, (.060, .130, 1.200), (-.040, .140, 1.080), (-.118, .112, .960), co], n); C, D = pulled(C0, ci, co, gap, over=top)
    if reach: u, w = unit(C[10] - ci), unit(C[-11] - co); C, D = pulled(C, ci + u * reach, co + w * reach, gap, over=top)
    C, D = calmed(C, D); return C, eased(D, F.Y, F.Y), D
def rests_on(name, F, b, most=.060): k = np.unique(b.b["T"][b.b["part"] == 2]); k = k[b.N[k, 1] < -.5]; probe(name, F(b.V[k]), np.tile(F.Y, (len(k), 1)), max(1, len(k) // 60), most); trunk(name, F(b.V), F.Y)
def shortened(C, N, a, z):
    """the line without its first a and its last z metres"""
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; k = (L >= a) & (L <= L[-1] - z); return C[k], N[k]
#BAGS
def mark(a, h=.016, b=0., s="metal", th=.0016):
    """the H of Horisont: its bar is a rising sun's line"""
    w = h * .86; k = h * .20; o = np.array([(-w / 2, -h / 2), (-w / 2 + k, -h / 2), (-w / 2 + k, -k * .5), (w / 2 - k, -k * .5), (w / 2 - k, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (w / 2 - k, h / 2), (w / 2 - k, k * .5), (-w / 2 + k, k * .5), (-w / 2 + k, h / 2), (-w / 2, h / 2)]); q = []
    for x0, x1, y0, y1 in ((-w / 2, -w / 2 + k, -h / 2, h / 2), (w / 2 - k, w / 2, -h / 2, h / 2), (-w / 2 + k * .5, w / 2 - k * .5, -k * .5, k * .5)): q.append(plate(a, outline_rr(x1 - x0, y1 - y0, min(x1 - x0, y1 - y0) * .22, 20) + [(x0 + x1) / 2, (y0 + y1) / 2], th, .0004, 0, b, s))
    return glue(*q)
def backpack():
    """the school backpack: a domed top with a zip right round it, two colours, a front pocket with an elastic cord laced over it, a net pocket with a water bottle, and Olle on a key ring"""
    owned("backpack", None); W, H, z0 = .290, .385, .952; F = Frame((0, 0, z0), (0, 1, 0)); back = backside(np.linspace(-.14, .14, 9), np.linspace(z0 - H / 2, z0 + H / 2, 9)); rest = lambda u, v: back(np.asarray(u), z0 + np.asarray(v)); held = lambda V, c: np.isin(np.arange(len(V)), np.unique(c["T"][c["part"] == 2])) * 1.
    ol = half([(0, -.192), (.060, -.192), (.108, -.190), (.134, -.176), (.144, -.140), (.147, -.050), (.145, .045), (.134, .115), (.106, .164), (.060, .188), (.028, .193), (0, .194)]); dep = lambda u, v, k: .118 - .040 * ss(.02, .19, v)
    b = Body("backpack", ol, dep, .0067, rest, held, press=30., load=.075, bend=6., coarse=3., iron=.85, gather=lambda P, E: np.where(edge(P, ol) & (P[:, 1] > rest(P[:, 0], P[:, 2]) + .02), 1. - .030 * ss(-.10, -.17, P[:, 2]), 1.))
    zl = .002; body = b.cloth("nylon", lambda pt, w, V: np.where(pt == 0, zl - w[:, 1], -.02)); parts = [body]
    for j in (0, 1): C, N = b.seam(j); parts.append(tub(C + N * .0006, .0021, 5 - j, 1, 0, "webbing", closed=True))
    C, N = b.seam(.10); parts.append(stitch(C, N, 1, lift=.0010))
    # the big zip over the top, on the strip, with two pullers that meet at one side
    C, N = b.seam(.42); k = np.where(C[:-1, 2] > -.075)[0]; k = np.roll(k, -int(np.argmax(np.diff(np.r_[k[-1] - len(C) + 1, k]) > 1))); Z, Zn = C[k], N[k]; parts += [strip(Z, Zn, .017, 0, .5, "zip", .0014, .0008)]
    for d in (.0088, -.0088): parts.append(stitch(side(Z, Zn, d), Zn, 1, lift=.0012))
    for i, up in ((int(len(k) * .30), 1), (int(len(k) * .30) + 3, -1)): parts.append(puller(At(Z[i] + Zn[i] * .0018, Zn[i], (Z[i + 1] - Z[i - 1]) * up), .024, .5, "rubber", 0))
    # the front pocket, a smaller body of its own, sewn on
    pv = -.092; po = half([(0, -.074), (.060, -.074), (.088, -.066), (.098, -.040), (.099, .010), (.092, .048), (.068, .071), (.030, .078), (0, .079)]) + [0, pv]
    pk = Body("backpack-pocket", po, lambda u, v, k: .034 - .012 * ss(pv, pv + .07, v), .0062, lambda u, v: b.y(u, v, True) - .001, held, press=60., load=.10, bend=5., coarse=3., iron=.8, gather=lambda P, E: np.full(len(P), .97))
    parts.append(pk.cloth("nylon")); C, N = pk.seam(0); parts += [tub(C + N * .0005, .0018, 6, 1, 0, "webbing", closed=True)]; C, N = pk.seam(1); parts.append(tub(C, .0020, 6, 0, 0, "webbing", closed=True))
    q = ring_line(evenly(po, .004), .016); q = q[q[:, 1] > pv + .022]; q = q[np.argsort(-np.arctan2(q[:, 0], q[:, 1] - pv))]; P, Pn = pk.on(q[:, 0], q[:, 1], .0010, True); parts.append(strip(P, Pn, .014, 0, .5, "zip", .0004, .0007)); parts.append(puller(At(P[8] + Pn[8] * .001, Pn[8], P[6] - P[8]), .022, .5, "rubber", 0))
    for d in (.0075, -.0075): parts.append(stitch(side(P, Pn, d), Pn, 1, lift=.0007))
    # the seam between the colours, under a band of webbing
    u = np.linspace(-.143, .143, 60); P, Pn = b.on(u, np.full(60, zl), .0012, True); parts += [ribbon(P, Pn, .014, .0018, 0, 1, "webbing")]
    # the elastic cord: laced through loops of webbing at both sides of the pocket
    top = highest(b, pk); lv = [-.038, -.088, -.138]; X = .1135
    for s in (-1, 1):
        for v in lv: a = b.at(s * X, v, .001); parts += [ribbon(a(np.linspace(.013, -.011, 9) * s, 0, np.array([.0004, .0012, .003, .0052, .0062, .0052, .003, .0012, .0004])), a.Z, .011, .0014, 0, 1, "webbing"), stitch(a(.0125 * s, np.linspace(-.0045, .0045, 4), .002), a.Z, 1)]
    r = .0023
    for s, (i, j) in ((1, (0, 1)), (-1, (0, 1)), (1, (1, 2)), (-1, (1, 2))): e = np.linspace(0, 1, 60); P = np.c_[s * X * (2 * e - 1), lv[i] + (lv[j] - lv[i]) * e]; parts.append(tub(over(P, top, r + .0016 + .0016 * (s > 0)), r, 7, 0, 1, "cord"))
    for i in (0, 2): e = np.linspace(-1, 1, 60); parts.append(tub(over(np.c_[X * e, lv[i] + 0 * e], top, r + .0010), r, 7, 0, 1, "cord"))
    a = At(over(np.c_[np.linspace(-X, X, 61), np.full(61, lv[2])], top, .004)[31], (0, 1, 0)); parts += [lathe(a.move(y=-.004), [(0, .0085), (.0050, .0080), (.0062, .004), (.0062, -.004), (.0050, -.0080), (0, -.0085)], 12, 0, 1, "rubber", "Y")] + [tub(a(np.array([0, s * .002, s * .006, s * .009]), np.array([-.010, -.020, -.031, -.040]), np.array([0, .002, .003, .001])), .0021, 6, 0, 1, "cord") for s in (-1, 1)]
    # a leather patch with the H
    a = b.at(0, .082, .0012); parts += [patch(a, outline_rr(.056, .036, .006, 44), .0022, 1, "leather"), mark(a.move(z=.0021), .0170)]
    # Olle hangs from a loop in the seam
    a = b.at(.088, zl - .004, .003); parts += [ribbon(a(0., np.linspace(.007, -.010, 6), np.array([.0005, .0014, .0018, .0018, .0014, .0005])), a.Z, .009, .0012, 0, 1, "webbing"), olle(a.move(y=-.012, z=.010), 1.15)]
    # net pockets at the sides, a bottle in one of them
    for s in (-1, 1):
        yy = np.linspace(0, 1, 15); vv = np.linspace(-.165, -.060, 20); A, B_ = np.meshgrid(yy, vv, indexing="ij"); G = b.V[np.unique(np.concatenate(b.b["rows"]))]; G = G[(G[:, 0] * s > .05)]; from scipy.interpolate import griddata
        y0, y1 = [np.interp(vv, *(lambda C: (C[np.argsort(C[:, 2]), 2], C[np.argsort(C[:, 2]), 1]))(b.seam(j)[0][b.seam(j)[0][:, 0] * s > .08])) for j in (.98, .12)]
        Yw = y0[None] * (1 - A) + y1[None] * A; t = cKDTree(G[:, 1:]); d_, i_ = t.query(np.c_[Yw.ravel(), B_.ravel()], k=6); wt = 1 / (d_ + .002) ** 2; U_ = ((np.abs(G[i_, 0]) * wt).sum(1) / wt.sum(1)).reshape(A.shape); bulge = np.sin(np.pi * A) ** .8 * (.050 if s > 0 else .009) * ss(-.172, -.150, B_)
        P = np.stack([s * (U_ + .0018 + bulge), Yw, B_], -1); T = grid(15, 20); p = piece(P.reshape(-1, 3), T, 0, 1, S_["net"], uv=np.c_[(Yw * 1.0 + (np.abs(P[..., 0]) - np.abs(P[:1, :, 0])) * .9).ravel(), B_.ravel()]); f = np.cross(p["V"][T[:, 1]] - p["V"][T[:, 0]], p["V"][T[:, 2]] - p["V"][T[:, 0]])
        if f[:, 0].sum() * s < 0: p["T"] = T[:, ::-1]; p["N"] = -p["N"]
        parts += [p, ribbon(P[:, -1] + [s * .0008, 0, 0], [s, 0, 0], .010, .0022, 1, 0, "webbing"), tub(P[7, :1] + (P[:, 0] - P[7, 0]) + [0, 0, 0], .0018, 6, 0, 1, "webbing")]
        if s > 0:
            m = At([U_[7].mean() + .0235, Yw[7, 10], -.155], (0, -1, 0)); rr = .0265; parts += [lathe(m, [(0, 0), (rr * .9, 0), (rr, .004), (rr, .135), (rr * .96, .150), (rr * .70, .166), (rr * .62, .170)], 24, 1, 0, "bottle", "Y"), lathe(m, [(rr * .72, .166), (rr * .74, .168), (rr * .74, .186), (rr * .66, .190), (0, .190)], 24, 0, 1, "rubber", "Y"), *[tub(m(rr * 1.004 * np.cos(np.linspace(0, 2 * np.pi, 25)), y, rr * 1.004 * np.sin(np.linspace(0, 2 * np.pi, 25))), .0012, 6, 0, 0, "metal", closed=True) for y in (.004, .128)], tub(m(np.array([-.014, -.011, 0, .011, .014]), np.array([.186, .200, .207, .200, .186]), 0.), .0030, 8, 0, 1, "rubber")]
    # the handle
    h0 = b.seam(.86)[0]; tp = h0[np.argmax(h0[:, 2])]; C = path([(-.040, tp[1], tp[2] - .004), (-.036, tp[1], tp[2] + .016), (0, tp[1] - .002, tp[2] + .033), (.036, tp[1], tp[2] + .016), (.040, tp[1], tp[2] - .004)], 30); o = np.c_[C[:, 0] * 1.2, C[:, 1] * 0, C[:, 2] - tp[2] + .012]; parts.append(strap(C, o, .020, .0045, 1, 0, "webbing", .0030, 0.))
    p = F.put(glue(*parts))
    bk = np.unique(b.b["T"][b.b["part"] == 2]); probe("backpack", F(b.V[bk]), np.tile([0, 1., 0], (len(bk), 1)), 6, .080); trunk("backpack", F(b.V), F.Y)
    return glue(p, *shoulders("backpack", z0 + H / 2 - .034, rest(0, 0), (W / 2 - .022, z0 - H / 2 + .045)))
def cross():
    """the small shoulder bag: a crescent of soft leather that sags between two rings, with a zip along its curved top, a buckled pocket, a strap on hooks, a tassel and a tag"""
    owned("cross", None); O, _, _, out = frame(-44, .815); F = Frame(O, out); rest = F.body(np.linspace(-.12, .12, 7), np.linspace(-.07, .07, 5)); X, Y = .118, .066
    ol = half([(0, -.074), (.050, -.073), (.092, -.056), (.117, -.022), (.124, .020), (.122, .056), (.114, .069), (.104, .062), (.080, .042), (.045, .031), (0, .028)]); held = lambda V, c: ((np.abs(V[:, 0]) > .108) & (V[:, 2] > .054)) * 1.
    b = Body("cross", ol, lambda u, v, k: .050 - .036 * ss(-.035, .045, v), .0050, rest, held, press=24., load=.16, bend=10., steps=3000, gather=lambda P, E: np.where((P[:, 2] > .02) & edge(P, ol), .89, 1.)); parts = [b.cloth("leather")]
    for j in (0, 1): C, N = b.seam(j); parts.append(tub(C + N * .0004, .0018, 5, 1, 0, "leather", closed=True))
    C, N = b.seam(.12); parts.append(stitch(C, N, 1, lift=.0009))
    C, N = between(*b.seam(.5), lambda P: (P[:, 2] > .0) & (np.abs(P[:, 0]) < .098)); parts += [strip(C, N, .011, 0, 0, "zip", .0012, .0007), puller(At(C[-6] + N[-6] * .0018, N[-6], C[-4] - C[-8]), .024, 0, "leather", 1)]
    # the pocket with its flap, strap and buckle
    pk = Body("cross-pocket", rr(.108, .066, .020, 0, -.027), lambda u, v, k: .016, .0050, lambda u, v: b.y(u, v, True) - .001, lambda V, c: np.isin(np.arange(len(V)), np.unique(c["T"][c["part"] == 2])) * 1., press=70., load=.05, bend=12., steps=1600); parts.append(pk.cloth("leather")); C, N = between(*pk.seam(0), lambda P: P[:, 2] < -.018); parts.append(tub(C + N * .0003, .0015, 5, 1, 0, "leather"))
    fl = smooth([(-.058, .012), (-.059, -.004), (-.050, -.020), (-.030, -.029), (0, -.031), (.030, -.029), (.050, -.020), (.059, -.004), (.058, .012), (.030, .013), (0, .013), (-.030, .013)], 200); parts.append(skin(pk, fl, .0024, 0, 0, "leather", .0008, .0052, True, .0034, 1))
    vv = np.linspace(.012, -.052, 26); P, N = pk.on(0 * vv, vv, .0040, True); parts.append(strap(P, N, .017, .0022, 1, 0, "leather", .0022, 0.)); a = pk.at(0, -.026, .0056); parts += [buckle(a, .028, .025, .0019)]; parts += [eyelet(pk.at(0, v, .0052), .0012) for v in (-.040, -.046)]; parts += [stud(pk.at(0, .006, .0050), .0036, .0024)]
    # leather tabs and rings at the corners, a tassel and a tag at one of them
    ends = []
    for s in (-1, 1):
        q = b.V[(b.V[:, 0] * s > .106) & (b.V[:, 2] > .050)].mean(0); a = At(q, (0, 1, 0), (s * .18, 0, 1)); parts += [ribbon(a(0., np.array([-.022, -.012, -.002, .008, .012, .008, -.002, -.012, -.022]), np.array([.010, .0105, .0090, .0052, 0, -.0052, -.0080, -.0095, -.010])), a(0, np.zeros(9), np.zeros(9)) * 0 + a.Z * np.array([1, 1, 1, .7, 0, -.7, -1, -1, -1])[:, None] + a.Y * np.array([0, 0, .2, .7, 1, .7, .2, 0, 0])[:, None], .015, .0022, 1, 0, "leather"), stud(a.move(y=-.015, z=.0114), .0034, .0022), oring(a.move(y=.018), .0092, .0016)]; ends.append(a.move(y=.018))
    a = ends[1]; parts += [tassel(a.move(x=.002, y=-.010, z=.012), .050), hangtag(a.move(x=-.012, y=-.012, z=.013).turned(8), .018, .030)]
    p = [F.put(glue(*parts))]; rests_on("cross", F, b); C, D, way = sling(F, ends[0].p, ends[1].p, reach=.031)
    p += [hook(aimed(e, F(q.p), F.Y), 1.05) for e, q in ((C[0], ends[0]), (C[-1], ends[1]))]
    C1, D1 = shortened(C, D, .001, .001); k = 30; a = At(C1[k] + D1[k] * .0022, D1[k], C1[k + 2] - C1[k - 2]); p += strapped("cross", C, way, .0150, .0026, [strap(C1, D1, .0150, .0026, 1, 0, "leather", .0022, 0.), ribbon(C1[k - 14:k + 3] + D1[k - 14:k + 3] * .0032, D1[k - 14:k + 3], .0145, .0022, 1, 0, "leather"), buckle(a.move(z=.0030), .024, .020, .0017)] + [eyelet(At(C1[i] + D1[i] * .0044, D1[i], C1[i + 1] - C1[i]), .0011) for i in (17, 20, 23, 26)], hard=[2, 3, 4, 5, 6])
    return glue(*p)
def heart():
    """a puffy heart in patent leather on a gold chain"""
    owned("heart", None); O, _, _, out = frame(-56, .822); F = Frame(O, out); rest = F.body(np.linspace(-.09, .09, 7), np.linspace(-.08, .07, 5)); t = np.linspace(0, 2 * np.pi, 500, endpoint=False); ol = np.c_[16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)][::-1] / 32; ol[:, 1] = np.where(ol[:, 1] < -.30, -.30 + (ol[:, 1] + .30) * .75, ol[:, 1]); ol = ol * [.200, .196]
    for _ in range(14): ol = (np.roll(ol, 1, 0) + ol * 2 + np.roll(ol, -1, 0)) / 4
    held = lambda V, c: ((np.abs(np.abs(V[:, 0]) - .078) < .008) & (V[:, 2] > .046)) * 1.
    b = Body("heart", ol, .012, .0046, rest, held, press=260., load=.05, bend=22., steps=2600); parts = [b.cloth("patent")]; C, N = b.seam(.5); parts += [tub(C + N * .0012, .0030, 7, 0, 0, "patent", closed=True)]; C, N = b.seam(0); parts.append(stitch(side(C, N, .0030) * 0 + C + N * .0002, N, 0, 0)); ends = []
    a = b.at(0, -.004, .0006); parts += [mark(a, .021, 0, "metal", .0022)]
    for s in (-1, 1): q = b.V[held(b.V, None) > 0]; q = q[q[:, 0] * s > 0].mean(0); a = At(q + [0, 0, .004], (0, 0, 1), (0, 1, 0)); parts += [lathe(a, [(.0070, -.0030), (.0074, -.0006), (.0062, .0010), (.0034, .0024), (.0030, .009), (.0066, .0102), (.0080, .0140), (.0066, .0182), (.0030, .0204), (0, .0206)], 14, 0, 0, "metal")]; ends.append(q + [0, 0, .013]); parts.append(oring(At(q + [0, 0, .0135], (0, 1, 0)).move(y=.008), .0078, .0014))
    p = [F.put(glue(*parts))]; rests_on("heart", F, b); C, D, way = sling(F, ends[0] + [0, 0, .014], ends[1] + [0, 0, .014]); p += strapped("heart", C, way, .0088, .0080, [chain(C, D, .0125, .0088, .0014)]); return glue(*p)
def barrel():
    """a small sports bag like a roll: round ends in the second colour, a zip along the top, two bands of webbing that become handles, a big H and a strap with a pad"""
    owned("barrel", None); O, _, _, out = frame(-46, .812); F = Frame(O, out); rest = F.body(np.linspace(-.12, .12, 7), np.linspace(-.06, .06, 5)); R, Lg = .064, .232; t = np.linspace(0, 2 * np.pi, 400, endpoint=False); ol = np.c_[np.sin(t), -np.cos(t)] * R; y0 = float(rest(np.array([0.]), np.array([0.]))[0]); yc = y0 + R + .001
    def held(V, c): return ((np.abs(np.abs(V[:, 0]) - Lg / 2) < .004) & (V[:, 2] > R - .012)) * 1.
    b = Body("barrel", ol, Lg, .0064, rest, held, lean=False, turn=[[0, 1, 0], [-1, 0, 0], [0, 0, 1]], shift=(0, yc, 0), press=130., load=.09, bend=8., steps=2600, coarse=1.4, iron=.6, gather=lambda P, E: np.where(np.abs(np.abs(P[:, 0]) - Lg / 2) < .001, .93, 1.))
    nr = len(b.b["rows"]) - 1; parts = [b.cloth("nylon", lambda pt, w, V: np.where(pt == 1, np.where(np.isin((np.abs(w[:, 1] / Lg - .5) * nr).round(1), (nr / 2 - np.array([3, 5])).round(1)), .010, -.010), .02))]
    for j in (0, 1): C, N = b.seam(j); parts.append(tub(C + N * .0006, .0022, 5, 1, 0, "webbing", closed=True))
    for j in (.045, .955): C, N = b.seam(j); parts.append(stitch(C, N, 1, lift=.0010))
    V, T = b.V, b.T; ry = Rays((V, T))
    def round_at(u, a, lift=0.):
        """points on the roll at u, a degrees from the top towards the front"""
        u, a = np.broadcast_arrays(np.asarray(u, float), np.radians(np.asarray(a, float))); d = np.stack([0 * a, np.sin(a), np.cos(a)], -1).reshape(-1, 3); c = np.c_[u.ravel(), np.full(u.size, V[:, 1].mean()), np.full(u.size, V[:, 2].mean())]; h, _, ok = ry.hit(c + d * .2, -d); k = 9; h = np.stack([np.convolve(np.pad(h[:, q], k // 2, mode="edge"), np.ones(k) / k, "valid") for q in range(3)], 1) if len(h) > 9 else h; return h + d * lift, d
    # the zip lies along the top, a little to the front, with flaps of webbing at both ends
    P, N = round_at(np.linspace(-.100, .100, 50), 22, .0012); parts += [strip(P, N, .018, 0, .5, "zip", .0004, .0008), puller(At(P[8] + N[8] * .0014, N[8], P[5] - P[8]), .026, .5, "rubber", 0)] + [stitch(side(P, N, d), N, 1, lift=.0008) for d in (.0095, -.0095)]
    for s in (-1, 1): Q, M = round_at(np.linspace(s * .092, s * .114, 6), 22, .0024); parts += [ribbon(Q, M, .022, .0016, 0, 1, "webbing")]
    # the bands with the handles, and the H on the front
    for f, (a0, a1) in ((1, (38, 178)), (-1, (-38, -178))):
        for s in (-1, 1): P, N = round_at(s * .060, np.linspace(a0, a1, 34), .0016); parts += [strap(P, N, .019, .0020, 0, 1, "webbing", .0024, 1.)]
        a0_ = a0 * .8; L_, _ = round_at(np.array([-.060, .060]), a0, .0016); top = V[:, 2].max(); y_ = L_[0, 1]; H_ = path([L_[0], (-.058, y_ + f * .004, top + .012), (-.040, y_ - f * .002, top + .040), (0, y_ - f * .006, top + .050), (.040, y_ - f * .002, top + .040), (.058, y_ + f * .004, top + .012), L_[1]], 44); n_ = np.tile([0, f, .0], (44, 1)); parts += [strap(H_, n_, .019, .0026, 0, 1, "webbing", .0024, 1.)]
        for s in (-1, 1): P, N = round_at(s * .060, a0 + f * 14, .0040); q = At(P[0], N[0]); parts.append(patch(q, outline_rr(.021, .021, .003, 28), .0012, 1, "leather", .0022, 0))
    m = H_[17:27] + [0, 0, .001]; g_ = path([(-.022, V[:, 1].mean(), top + .050), (0, V[:, 1].mean(), top + .052), (.022, V[:, 1].mean(), top + .050)], 8); parts += [tub(g_, .0098, 10, 1, 0, "leather"), stitch(g_ + [0, 0, .0096], (0, 0, 1), 0)]
    a = At(*[q[0] for q in round_at(0., 84., .0010)]); parts += [glue(*[patch(a, rr(w, h, .0022, x, y, 24), .0014, 1, "leather", .0016, 0) for w, h, x, y in ((.011, .050, -.0165, 0), (.011, .050, .0165, 0))]), patch(a.move(z=.0004), rr(.030, .011, .0020, 0, 0, 24), .0016, 1, "leather", .0016, 0)]
    ends = []
    for s in (-1, 1): q = At(np.array([s * (Lg / 2 + .002), V[:, 1].mean(), top - .016]), (s, 0, 0)); parts += [ribbon(q(0., np.array([-.016, -.006, .004, .010, .0120, .010, .004]), np.array([.0014, .0018, .0030, .0056, .0085, .0110, .0118])), np.tile(q.Z, (7, 1)) * np.array([1, 1, 1, .7, 0, -.7, -1])[:, None] + q.Y * np.array([0, 0, .2, .7, 1, .7, .2])[:, None], .018, .0020, 0, 1, "webbing"), dring(q.move(y=.0135, z=.0085).turned(180), .024, .0018, .5)]; ends.append(q(0, .026, .0085))
    p = [F.put(glue(*parts))]; k = np.where(b.V[:, 1] < y0 + .02)[0]; probe("barrel", F(b.V[k]), np.tile(F.Y, (len(k), 1)), max(1, len(k) // 50), .060); trunk("barrel", F(b.V), F.Y); C, D, way = sling(F, ends[0], ends[1], reach=.031)
    p += [hook(aimed(e, F(q), F.Y), 1.1, .5) for e, q in ((C[0], ends[0]), (C[-1], ends[1]))]
    C1, D1 = shortened(C, D, .002, .002); i = np.argmax(C1[:, 2]); sl = slice(i - 11, i + 12); w = .040 * np.clip(np.sin(np.linspace(.18, np.pi - .18, 23)), 0, 1) ** .35; p += strapped("barrel", C, way, .022, .0030, [ribbon(C1, D1, .022, .0024, 0, 1, "webbing"), ribbon(C1[sl] + D1[sl] * .0035, D1[sl], w, .0055, 1, 0, "nylon", .002), slider(At(C1[26] + D1[26] * .003, D1[26], C1[27] - C1[25]), .032, .024)], hard=[2]); return glue(*p)
GRIP = (.331, -.012, .785)                                                                      # where the closed left hand holds something, as the figure is built (its fingers curled: `carry` in moves/carry.ts)
def tote():
    """the canvas tote: heavy canvas that sags in folds from two leather handles with rivets, leather corners with studs, our own print of a sun over the sea, and a book, a ruler and a rolled drawing that look out at the top"""
    owned("tote", None); W, H = .290, .300; drop = .128; F = Frame([GRIP[0] - .030, GRIP[1], GRIP[2] - drop - H / 2], (1, 0, 0)); rest = lambda u, v: 0 * np.asarray(u, float); hx = .066
    ol = evenly(np.array([(0, -.150), (.118, -.150), (.128, -.146), (.133, -.136), (.150, .150), (0, .150), (-.150, .150), (-.133, -.136), (-.128, -.146), (-.118, -.150)]), .002); held = lambda V, c: ((np.abs(np.abs(V[:, 0]) - hx) < .016) & (V[:, 2] > .128)) * 1.; dep = lambda u, v, k: .054 - .014 * ss(-.05, .15, v)
    b = Body("tote", ol, dep, .0060, rest, held, press=3., load=.070, bend=2.5, steps=3200, coarse=2.0, damp=.992, gather=lambda P, E: np.where((P[:, 2] > .1485) & ((np.abs(np.abs(P[:, 0]) - .108) < .030) | (np.abs(P[:, 0]) < .045)), 1.06, 1.))
    # the top is open: the strip there is taken away, and the canvas gets an inside
    part, T, uv = b.b["part"], b.b["T"], b.b["uv"]; n = len(b.b["ol"]); ov = b.b["ol"][:, 1]; topr = ov > .1490; V0 = b.b["V"]; open_ = (part == 1) & (V0[T][:, :, 2] > .1490).all(1); keep = ~open_; b.b.update(T=T[keep], part=part[keep], uv=uv[keep]); b.T = b.b["T"]
    c = b.cloth("canvas"); fr = b.b["part"] == 0; c["c"][:, 2] = S_["canvas"]; parts = [c]
    tri = c["T"]; ff = (np.abs(b.N[b.T].mean(1)[:, 1]) > .5) & (b.V[b.T].mean(1)[:, 1] > b.V[:, 1].mean()) & fr; ids = np.unique(tri[ff]); others = np.unique(tri[~ff]); solo = np.setdiff1d(ids, others); mk = np.zeros(len(c["V"]), bool); mk[ids] = True
    pv = c["V"][ids]; new = dict(V=pv, N=c["N"][ids], uv=np.c_[-c["uv"][ids][:, 0], c["uv"][ids][:, 1] + .018]); m = -np.ones(len(c["V"]), int); m[ids] = np.arange(len(ids)); pr = piece(pv, m[tri[ff]], 0, 0, S_["print"], uv=new["uv"], N=new["N"]); left = tri[~ff]; u_ = np.unique(left); m2 = -np.ones(len(c["V"]), int); m2[u_] = np.arange(len(u_)); parts = [pr, piece(c["V"][u_], m2[left], 0, 0, S_["canvas"], uv=c["uv"][u_], N=c["N"][u_])]
    ins = (b.V[b.T][:, :, 2].min(1) > .02); w_ = np.unique(b.T[ins]); m3 = -np.ones(len(b.V), int); m3[w_] = np.arange(len(w_)); parts.append(piece(b.V[w_] - b.N[w_] * .0022, m3[b.T[ins]][:, ::-1], 0, .35, S_["canvas"], uv=b.V[w_][:, [0, 2]], N=-b.N[w_]))
    q = np.where(topr)[0]; r0, r1 = b.b["rows"][0], b.b["rows"][-1]; q = q[np.argsort(b.b["ol"][q, 0])]; rim = np.r_[b.V[r0[q]], b.V[r1[q[::-1]]]]; rim = np.r_[rim, rim[:1]]; mid = rim.mean(0); on = unit((rim - mid) * [1, 1, 0]); parts.append(tub(rim + [0, 0, .0004], .0026, 6, 1, 0, "leather", closed=True))
    P, N = b.on(np.linspace(-.140, .140, 60), np.interp(np.linspace(-.140, .140, 60), np.sort(b.V[r0[q], 0]), b.V[r0[q], 2][np.argsort(b.V[r0[q], 0])]) - .026, .0010, False); parts += [stitch(P, N, 1), stitch(P - [0, 0, .004], N, 1)]
    C, N = b.seam(.09); C, N = between(C, N, lambda P: P[:, 2] < .115); parts.append(stitch(C, N, 1, lift=.0009))
    for s in (-1, 1):                                                                       # leather corners with a quarter round edge and studs
        lo = b.V[r0][b.V[r0, 2] < -.10]; x0 = np.abs(lo[lo[:, 0] * s > 0, 0]).max() - .002; z0 = lo[:, 2].min() + .003; a = np.linspace(0, np.pi / 2, 14); rad = .062; co = np.r_[np.c_[s * (x0 - rad * np.cos(a)), z0 + rad * np.sin(a)], [(s * (x0 + .001), z0 + .03), (s * (x0 - .003), z0 + .010), (s * (x0 - .012), z0 + .001), (s * (x0 - .034), z0)]]; parts.append(skin(b, co, .0020, 1, 0, "leather", .0012, .0050, False, .0035, 0))
        for t in (.18, .5, .82): r_ = rad - .013; parts.append(stud(b.at(s * (x0 - r_ * np.cos(t * np.pi / 2)), z0 + r_ * np.sin(t * np.pi / 2), .0046), .0034, .0024))
    ends = {}
    for f in (0, 1):
        for s in (-1, 1):
            r = (r0 if f else r1); e = b.V[r[q[np.argmin(np.abs(b.b["ol"][q, 0] - s * hx))]]]; vv = np.linspace(e[2] + .004, e[2] - .058, 9)
            if f: P, N = b.on(np.full(9, e[0]), vv, .0022, True); parts += [strap(P, N, .023, .0024, 1, 0, "leather", .0026, 0), stud(b.at(e[0], e[2] - .048, .0034), .0040, .0024), stud(b.at(e[0], e[2] - .014, .0034), .0040, .0024)]
            else: P = np.c_[np.full(9, e[0]), np.full(9, e[1] - .002), vv]; parts += [ribbon(P, (0, -1, 0), .023, .0024, 1, 0, "leather")]
            ends[f, s] = P[0]
    # what is in it
    ym = rim[:, 1].mean(); zt = rim[:, 2].min(); bk = At((.030, ym - .004, zt - .070), (.10, 1, .06), (.06, 0, 1)); bk = bk.move(y=.018, z=-.004); parts += [plate(bk, rr(.120, .170, .004, 0, .020, 40), .011, .0012, 0, .85, "leather"), plate(bk.move(z=-.0006, x=-.002), rr(.114, .165, .002, 0, .0215, 40), .0120, .0004, 1, 0, "rubber"), plate(bk.move(z=.0130), rr(.060, .018, .002, 0, .078, 24), .0006, .0002, 1, 0, "rubber")]
    a = At((-.052, ym, zt - .06), (0, 0, 1), (0, 1, 0)); a.Z = unit(np.array([-.18, .05, 1])); a.X = unit(np.cross([0, 1, 0], a.Z)); a.Y = np.cross(a.Z, a.X); parts += [lathe(a, [(.0135, 0), (.0135, .128), (.0128, .1285), (.0115, .126), (.0112, .10)], 18, 1, 0, "rubber"), lathe(a, [(.0090, .10), (.0088, .1295), (.0080, .1295), (.0060, .12), (.0055, .10)], 14, 1, 0, "rubber"), tub(a(.0139 * np.cos(np.linspace(0, 2 * np.pi, 19)), .0139 * np.sin(np.linspace(0, 2 * np.pi, 19)), .098), .0012, 5, 0, 0, "webbing", closed=True)]
    # it was filled against a flat wall, so one side is flat. In the hand it hangs evenly to both sides, straight under the grip
    vs = np.linspace(-H / 2, H / 2 - .01, 16); lo, hi = [np.array([f(b.V[np.abs(b.V[:, 2] - v) < .012, 1]) for v in vs]) for f in (np.min, np.max)]; from scipy.interpolate import UnivariateSpline; g = UnivariateSpline(vs, (lo + hi) / 2, k=3, s=len(vs) * 4e-6); y0 = float(g(vs[-1])); at = lambda v: np.clip(v, vs[0], vs[-1])
    p = glue(*parts); v = p["V"][:, 2].copy(); p["V"][:, 1] -= g(at(v)) - y0; p["N"] = unit(p["N"] + np.outer(p["N"][:, 1] * g.derivative()(at(v)) * (at(v) == v), [0, 0, 1])); parts = [p]
    # both handles go straight up to the hand, lie beside each other in it and go down again: held in the hand (David 2026-12-24), not over the shoulder
    for f in (0, 1):
        y = y0 + (.0021 if f else -.0021); a, z = [e - [0, g(at(e[2])) - y0, 0] for e in (ends[f, -1], ends[f, 1])]; t = H / 2 + drop; k = (a[1] + z[1]) / 2 - y; C = path([a, a + [.006, -k * .30, .030], [-.0475, y + k * .16, t - .040], [-.0400, y, t - .010], [-.027, y, t], [0, y, t + .0005], [.027, y, t], [.0400, y, t - .010], [.0475, y + k * .16, t - .040], z + [-.006, -k * .30, .030], z], 90)
        w = .023 - .009 * ss(H / 2 + .05, t - .02, C[:, 2]); parts.append(strap(C, (0, 1 if f else -1, 0), w, .0036, 1, 0, "leather", .0026, 0, .0008))
    F.O = F.O + F.Y * (.030 - y0); print("  tote: half as thick", round(float((hi - lo).max() / 2), 4)); return F.put(glue(*parts))
def gym():
    """the gym bag: a soft sack that two cords draw together at the top in deep folds; they go over the shoulders and back to leather corners with eyelets. A slanting zip pocket, a printed band, a hanging tag"""
    owned("gym", None); W, H, z0 = .310, .400, .950; F = Frame((0, 0, z0), (0, 1, 0)); back = backside(np.linspace(-.15, .15, 9), np.linspace(z0 - H / 2, z0 + H / 2, 9)); rest = lambda u, v: back(np.clip(np.asarray(u), -.16, .16), z0 + np.asarray(v))
    ol = evenly(np.array([(0, -H / 2), (W / 2 - .012, -H / 2), (W / 2, -H / 2 + .012), (W / 2, H / 2), (0, H / 2), (-W / 2, H / 2), (-W / 2, -H / 2 + .012), (-W / 2 + .012, -H / 2)]), .002); ch = H / 2 - .030                                   # the cords run 3 cm below the top edge; above them stands a frill
    b = Body("gym", ol, .020, .0062, rest, lambda V, c: ((np.abs(V[:, 0]) < .012) & (np.abs(V[:, 2] - ch) < .010) & (V[:, 1] < rest(V[:, 0], V[:, 2]) + .003)) * 1., press=26., load=.055, bend=1.6, steps=3600, coarse=1.5, near=.0042, gather=lambda P, E: np.where((np.abs(P[:, 2] - ch) < .0062), .34, np.where(P[:, 2] > ch, .62, 1.)))
    ro = np.r_[b.b["ol"], b.b["ol"][:1]]; lo = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ro, axis=0), axis=1))]; round_u, round_v = (lambda w: np.interp(w[:, 0], lo, ro[:, 0])), (lambda w: np.interp(w[:, 0], lo, ro[:, 1]))      # on the strip the edge between the colours goes straight on from the front
    parts = [b.cloth("nylon", lambda pt, w, V: np.where(pt == 1, -.050 - .42 * round_u(w) - round_v(w), -.050 - .42 * w[:, 0] - w[:, 1]))]; C, N = between(*b.seam(0), lambda P: P[:, 2] < ch - .045); parts += [tub(C + N * .0004, .0018, 5, 1, 0, "webbing")]
    u = np.linspace(-.122, .128, 60); P, N = b.on(u, -.050 - .42 * u, .0008, False); parts += [ribbon(P, N, .0085, .0012, 0, 1, "webbing")]
    # a slanting zip pocket with a leather end at both sides
    u = np.linspace(-.070, .070, 40); vz = .040 - .42 * u * .5; P, N = b.on(u, vz, .0010, False); parts += [strip(P, N, .016, 0, .5, "zip", .0004, .0008), puller(At(P[33] + N[33] * .0014, N[33], P[36] - P[33]), .030, .5, "rubber", 1)] + [stitch(side(P, N, d), N, 1, lift=.0008) for d in (.0088, -.0088)]
    for k in (0, -1): a = At(P[k] + N[k] * .0006, N[k], P[1] - P[0]); parts.append(patch(a, outline_rr(.024, .013, .003, 28), .0016, 1, "leather", .0022, 0))
    a = b.at(-.075, -.112, .0014); parts += [patch(a, outline_rr(.052, .034, .006, 40), .0020, 0, "leather", .0028, 1), mark(a.move(z=.0019), .0165, .5)]
    # the hanging label in the seam
    r = b.b["rows"][0]; q = b.V[r[np.argmin(np.linalg.norm(b.V[r][:, [0, 2]] - [.150, -.03], axis=1))]]; a = At(q, (0, 1, .1), (0, 0, 1)); parts.append(ribbon(a(np.array([-.004, .008, .017, .0185, .017, .008, -.004]) * np.sign(q[0]) * (1 if a.X[0] > 0 else -1), 0., np.array([.0016, .0018, .0014, 0, -.0014, -.0018, -.0016])), np.outer(np.array([1, 1, .7, 0, -.7, -1, -1]), a.Z) + np.outer(np.array([0, 0, .7, 1, .7, 0, 0]), a.X * (1 if a.X[0] > 0 else -1)), .016, .0010, 1, 0, "webbing"))
    # leather corners with an eyelet, and the cords that come out of the channel at both sides
    r0 = np.unique(np.concatenate(b.b["rows"])); cl = b.V[r0[np.abs(b.b["V"][r0, 2] - ch) < .004]]; p = []; out = []
    for s in (-1, 1):
        cn = b.V[r0[np.argmin(np.linalg.norm(b.b["V"][r0][:, [0, 2]] - [s * W / 2, -H / 2], axis=1))]]; tri = smooth([cn[[0, 2]] + d for d in np.array([(s * .001, -.001), (-s * .030, .0), (-s * .046, .001), (-s * .028, .022), (-s * .002, .046), (s * .001, .026)])], 120); parts.append(skin(b, tri, .0020, 1, 0, "leather", .0010, .0052, False, .0032, 0)); q = b.at(cn[0] - s * .0150, cn[2] + .0150, .0034); parts.append(eyelet(q, .0050, .5)); out.append((cl[np.argmax(cl[:, 0] * s)] + [s * .001, .001, 0], q))
    p = [F.put(glue(*parts))]; rests_on("gym", F, b, .080)
    for s, (t, q) in zip((-1, 1), out):
        kn = At(F(q(0, 0, .004)), F.Y); p += [ball(kn.move(z=.003), .0085, .0075, .0065, 1, 0, "cord", 12, 8)] + [tub(kn(np.array([0, x * .4, x]), np.array([0, -.010, -.028]), np.array([.004, .006, .003])), .0034, 7, 1, 0, "cord") for x in (-.006, .005)] + [lathe(kn.move(x=x, y=-.034, z=.003), [(0, -.006), (.0040, -.0056), (.0042, .006), (.0034, .0068)], 10, 0, .5, "metal", "Y") for x in (-.006, .005)]
    for s, (t, q) in zip((-1, 1), out):                                                       # two cords side by side over each shoulder, as one strap
        a0, a1 = F(t + np.array([-s * .014, .005, -.002])), F(q(0, 0, .004)); C, D = strap_line([a0, (s * .078, .150, 1.225), (s * .098, .095, 1.290), (s * .106, .012, 1.300), (s * .111, -.058, 1.235), (s * .115, -.082, 1.150), (s * .122, -.079, 1.075), (s * .140, -.060, .998), (s * .159, -.014, .950), (s * .156, .052, .890), a1], 120, .0042); C, D = calmed(C, D, 60)
        o = .0052 * ss(0, 14, np.arange(120)) * ss(119, 96, np.arange(120)); tg = unit(np.gradient(C, axis=0)); B = unit(np.cross(tg, D)); p += strapped("gym", C, D, .0176, .0072, [tub(C + B * (k * np.maximum(o, .0014))[:, None], .0036, 7, 1, 0, "cord") for k in (-1, 1)], (.10, .06))
    return glue(*p)
def cloud():
    """a puffy cloud in plush, with rain drops on threads under it"""
    owned("cloud", None); O, _, _, out = frame(-56, .812); F = Frame(O, out); rest = F.body(np.linspace(-.10, .10, 7), np.linspace(-.07, .07, 5)); cs = [(-.066, -.020, .040), (-.030, .018, .046), (.028, .024, .052), (.072, -.014, .042), (.034, -.030, .034), (-.004, -.034, .032), (-.036, -.034, .032)]
    g = np.linspace(-.13, .13, 500); X_, Y_ = np.meshgrid(g, g, indexing="ij"); d = -.0045 * np.log(sum(np.exp(-(np.hypot(X_ - x, Y_ - y) - r) / .0045) for x, y, r in cs)); a = np.linspace(-np.pi / 2, 1.5 * np.pi, 720, endpoint=False); from scipy.ndimage import map_coordinates as mc; rs = np.linspace(.01, .125, 700)
    ol = np.array([(lambda v: (np.cos(t) * rs[v], np.sin(t) * rs[v]))(np.where(mc(d, [(np.cos(t) * rs + .13) / (g[1] - g[0]), (np.sin(t) * rs + .13) / (g[1] - g[0])], order=1) < 0)[0].max()) for t in a])
    b = Body("cloud", ol, .014, .0046, rest, lambda V, c: ((np.abs(np.abs(V[:, 0]) - .060) < .009) & (V[:, 2] > .022) & (np.abs(V[:, 1] - V[:, 1].mean()) < .02)) * 1., press=240., load=.03, bend=16., steps=2400); parts = [b.cloth("plush", lambda pt, w, V: np.full(len(w), .02))]
    for s in (-1, 1):                                                                       # it sleeps, and smiles a little
        t = np.linspace(.12 * np.pi, .88 * np.pi, 16); P, N = b.on(s * .030 + .0125 * np.cos(t), .002 - .0085 * np.sin(t), .0030, True); parts.append(tub(P, .0017, 6, 0, 1, "leather")); parts += [tub(np.array([P[k], P[k] + b.at(0, 0).X * d + np.array([0, 0, -.0046])]), .0011, 5, 0, 1, "leather") for k, d in ((1, .0048), (7, .0), (14, -.0048))]; parts.append(ball(b.at(s * .050, -.016, .0018), .0078, .0058, .0020, 0, 0, "patent", 14, 6))
    t = np.linspace(.18 * np.pi, .82 * np.pi, 14); P, N = b.on(.0100 * np.cos(t), -.010 - .0065 * np.sin(t), .0030, True); parts.append(tub(P, .0016, 6, 0, 1, "leather"))
    lo = lambda u: b.V[np.abs(b.V[:, 0] - u) < .008][:, 2].min()
    for k, (u, l) in enumerate(((-.072, .034), (-.036, .056), (.002, .040), (.040, .060), (.076, .036))):
        y = b.V[np.abs(b.V[:, 0] - u) < .008]; y = y[np.argmin(y[:, 2]), 1]; z = lo(u); a = At((u, y, z - l), (0, 1, 0)); h = np.linspace(0, 1, 11); parts += [tub(a(0., np.linspace(l + .006, .013, 5), 0.), .0009, 5, 1, 0, "cord"), lathe(a, np.c_[.0088 * np.sin(np.pi * h ** .62) ** 1.0, -.0095 + .025 * h ** 1.25], 14, 0, 0, "patent" if k % 2 else "foil", "Y"), oring(a.move(y=.0165), .0021, .0006, 0, 9)]
    ends = []
    for s in (-1, 1): q = b.V[(np.abs(np.abs(b.b["V"][:, 0]) - .060) < .009) & (b.b["V"][:, 0] * s > 0) & (b.b["V"][:, 2] > .022)]; q = q[np.argmax(q[:, 2])]; a = At(q, (0, 1, 0), (s * .25, 0, 1)); parts += [ribbon(a(0., np.array([-.014, -.004, .006, .0095, .006, -.004, -.014]), np.array([.0105, .0085, .0050, 0, -.0050, -.0085, -.0105])), np.outer([1, 1, .7, 0, -.7, -1, -1], a.Z) + np.outer([0, .2, .7, 1, .7, .2, 0], a.Y), .013, .0020, 0, 0, "leather"), stud(a.move(y=-.0095, z=.0110), .0032, .0022), oring(a.move(y=.0155), .0085, .0015)]; ends.append(a.p + a.Y * .0155)
    p = [F.put(glue(*parts))]; rests_on("cloud", F, b); C, D, way = sling(F, ends[0], ends[1], reach=.031); p += [hook(aimed(e, F(q), F.Y), 1.05) for e, q in ((C[0], ends[0]), (C[-1], ends[1]))]; C1, D1 = shortened(C, D, .001, .001); p += strapped("cloud", C, way, .0170, .0026, [ribbon(C1, D1, .0170, .0026, 0, 0, "webbing")] + [stitch(side(C1, D1, k * .0052) + D1 * .0012, D1, 1) for k in (-1, 1)]); return glue(*p)
def owl():
    """Olle, the app's own owl, as a round backpack in plush: a mask with big eyes, a breast of feathers cut in suede that lie over each other, wings, ear tufts and feet"""
    owned("owl", None); H, z0 = .285, .962; F = Frame((0, 0, z0), (0, 1, 0)); back = backside(np.linspace(-.12, .12, 9), np.linspace(z0 - H / 2, z0 + H / 2, 9)); rest = lambda u, v: back(np.asarray(u), z0 + np.asarray(v))
    ol = half([(0, -.142), (.050, -.140), (.095, -.118), (.122, -.070), (.128, -.005), (.118, .060), (.096, .108), (.066, .132), (.032, .134), (0, .131)]); held = lambda V, c: np.isin(np.arange(len(V)), np.unique(c["T"][c["part"] == 2])) * 1.
    b = Body("owl", ol, lambda u, v, k: .082 - .018 * ss(.0, .13, v), .0062, rest, held, press=80., load=.05, bend=10., steps=2400, coarse=3.); parts = [b.cloth("plush")]
    C, N = b.seam(.5); Z, Zn = between(C, N, lambda P: P[:, 2] > -.050); parts += [strip(Z, Zn, .016, 0, 0, "zip", .0022, .0008)] + [ribbon(side(Z, Zn, d) + Zn * .0016, Zn, .0060, .0014, 1, 0, "webbing") for d in (.0105, -.0105)]; k = int(len(Z) * .30); parts.append(puller(At(Z[k] + Zn[k] * .0030, Zn[k], Z[k + 1] - Z[k - 1]), .026, 0, "leather", 1))
    # the mask, two round halves that meet over the beak, and the eyes
    t = np.linspace(0, 2 * np.pi, 400, endpoint=False); e = np.array([(np.cos(q), np.sin(q)) for q in t]); r = np.array([max(max(((s * .043) * c + .000 * d) + np.sqrt(max(.0510 ** 2 - (s * .043 * d) ** 2, 0)) if .0510 > abs(s * .043 * d) else 0 for s in (-1, 1)), .02) for c, d in e]); mo = e * r[:, None] + [0, .058]
    for _ in range(6): mo = (np.roll(mo, 1, 0) + 2 * mo + np.roll(mo, -1, 0)) / 4
    parts.append(skin(b, mo, .0050, 1, 0, "plush", .0010, .0062, True))
    for s in (-1, 1):
        a = b.at(s * .042, .060, .0062); parts += [lathe(a, [(.0325, 0), (.0325, .0022), (.0300, .0034), (.0275, .0034)], 30, 0, 0, "suede"), ball(a.move(z=.0004), .0285, .0285, .0095, 0, 1, "patent", 26, 10), tub(a(.0300 * np.cos(np.linspace(0, 2 * np.pi, 31)), .0300 * np.sin(np.linspace(0, 2 * np.pi, 31)), .0040), .0019, 7, 0, 0, "metal", closed=True), ball(a.move(x=.0085, y=.0100, z=.0074), .0058, .0058, .0024, 1, 0, "patent", 12, 6), ball(a.move(x=-.0070, y=-.0085, z=.0080), .0026, .0026, .0012, 1, 0, "patent", 8, 5)]
        # ear tufts: a longer and a shorter one, light inside
        q = b.V[np.argmin(np.linalg.norm(b.V[:, [0, 2]] - [s * .082, .118], axis=1))]; a = At(q - [0, .012, .006], (0, 1, 0), (s * .55, 0, 1)); cone = lambda r, l: [(0, -.012), (r * .8, -.008), (r, .002), (r * .92, l * .25), (r * .66, l * .55), (r * .34, l * .82), (r * .10, l * .97), (0, l)]; parts += [lathe(a, cone(.0160, .050), 14, 0, 0, "plush", "Y"), lathe(a.move(y=.004, z=.0062), cone(.0100, .034), 12, 1, 0, "plush", "Y"), lathe(a.move(x=-s * .0170 * (1 if a.X[0] > 0 else -1), y=.002).turned(-s * 14), cone(.0110, .030), 12, 0, 0, "plush", "Y")]
        # wings: three rows of long feathers, stitched
        for w0, w1, y0, y1, l in ((.104, .066, .020, -.092, .0010), (.110, .082, .022, -.066, .0040), (.114, .094, .024, -.040, .0070)):
            o = smooth([(s * w0, y0), (s * (w0 - .020), y0 - .006), (s * (w1 + .004), (y0 + y1) / 2), (s * (w1 + .010), y1 + .008), (s * (w1 + .020), y1), (s * (w1 + .032), y1 + .016), (s * (w0 + .012), (y0 + y1) / 2 + .01), (s * (w0 + .010), y0 - .012)], 200); parts.append(skin(b, o, .0030, 0, 0, "suede", l, .0066, True, .0032, 1))
        for j in (-1, 0, 1): q = b.at(s * .042 + j * .0125, -.126 - .003 * abs(j), .004); parts.append(ball(q, .0068, .0120, .0095, 1, 0, "leather", 10, 8))
    a = b.at(0, .034, .0085); parts += [ball(a, .0105, .0165, .0110, 0, 0, "metal", 14, 10)]
    # the feathers on the breast: rows of rounded scales, each row over the next, in two colours
    fo = np.array([(-.0125, .013), (-.0125, -.003), (-.0100, -.0105), (-.0055, -.0150), (0, -.0165), (.0055, -.0150), (.0100, -.0105), (.0125, -.003), (.0125, .013), (.0, .0135)])
    for i in range(6):
        v = -.100 + i * .0165; n = [3, 4, 5, 4, 5, 4][i]
        for j in range(n): u = (j - (n - 1) / 2) * .0235; a = b.at(u, v, .0034); a = At(a.p, unit(a.Z + a.Y * .24), a.Y); a.p = a.p + a.Z * .0012; parts.append(plate(a, fo, .0022, .0007, 1 if (i + j) % 3 else 0, 0, "suede"))
    h0 = b.seam(.86)[0]; tp = h0[np.argmax(h0[:, 2])]; C = path([(-.030, tp[1], tp[2] - .004), (-.027, tp[1], tp[2] + .014), (0, tp[1] - .002, tp[2] + .027), (.027, tp[1], tp[2] + .014), (.030, tp[1], tp[2] - .004)], 30); parts.append(ribbon(C, np.c_[C[:, 0] * 1.2, C[:, 1] * 0, C[:, 2] - tp[2] + .012], .016, .0045, 1, 0, "webbing"))
    p = [F.put(glue(*parts))]; bk = np.unique(b.b["T"][b.b["part"] == 2]); probe("owl", F(b.V[bk]), np.tile([0, 1., 0], (len(bk), 1)), 5, .080); trunk("owl", F(b.V), F.Y); p += shoulders("owl", z0 + .105, rest(0, 0), (.076, z0 - .098), .040, "plush"); return glue(*p)
def shoulders(name, top, yb, low, w0=.056, stuff="nylon", edge_=1, x0=.056):
    """the two shoulder straps of a backpack: padded, with bound edges, from the top of the bag over the middle of the shoulder and down in front of the arm to a slider, then as a webbing under the arm and round the side to the bag's lower corner. No loose ends (David 2026-12-24)"""
    r = []
    for s in (1, -1):
        C, D = strap_line([(s * x0, yb + .012, top), (s * .078, .150, 1.225), (s * .098, .095, 1.290), (s * .106, .012, 1.300), (s * .111, -.058, 1.235), (s * .115, -.082, 1.150), (s * .1185, -.081, 1.085), (s * .1225, -.079, 1.045), (s * .140, -.060, .998), (s * .159, -.014, .950), (s * .156, .052, .908), (s * low[0], yb + .020, low[1])], 120, .006)
        i = int(np.argmin(np.abs(C[:, 2] - 1.070) + (C[:, 1] > .0) * 9)); w = w0 * (1 - .32 * ss(.3, 1, np.linspace(0, 1, i + 1))) * (1 - .30 * ss(i - 4, i, np.arange(i + 1))); P, O = C[:i + 1], D[:i + 1]; tg = unit(np.gradient(P, axis=0)); N = unit(O - tg * (O * tg).sum(1, keepdims=True)); B = np.cross(tg, N); q = [ribbon(P, O, w, .010, 0, 0, stuff, pad=.0045)]
        for k in (-1, 1): q += [tub(P + B * (k * w / 2)[:, None], .0030, 6, edge_, 0, "webbing", out=N), stitch(P + B * (k * (w / 2 - .0070))[:, None] + N * .0072, N, 1)]
        h = int(i * .63); m = At(C[i] + N[-1] * .0035, N[-1], C[i - 2] - C[i]); q += [ribbon(P[h:] + N[h:] * .0108, N[h:], .016, .0020, 0, 1, "webbing"), *[stitch(P[h + j] + N[h + j] * .0118 + B[h + j] * np.linspace(-.0062, .0062, 5)[:, None], N[h + j], 1) for j in (1, 3)], glue(loop(m.move(y=-.005), outline_rr(.032, .021, .004, 40), .0030, 1, "rubber", flat=.75), *[tub(m(np.linspace(-.014, .014, 4), y, .0016), .0024, 7, 0, 1, "rubber", flat=.7) for y in (-.0025, -.0095)])]
        q += [ribbon(C[i + 1:] - D[i + 1:] * .0035, D[i + 1:], .020, .0026, 0, 1, "webbing")]; r += strapped(name, C, D, np.r_[w, np.full(len(C) - i - 1, .020)], .010, q, (.06, .06), hard=[8])
    return r
def bucket():
    """a bucket bag in suede: drawn together with a cord through eyelets, a studded band of leather and a long fringe that hangs over the bag, a strap that is chain at both ends"""
    owned("bucket", None); O, _, _, out = frame(-54, .830); F = Frame(O, out); rest = F.body(np.linspace(-.08, .08, 7), np.linspace(-.10, .10, 5)); R, Lg = .068, .205; t = np.linspace(0, 2 * np.pi, 400, endpoint=False); ol = np.c_[np.sin(t), -np.cos(t)] * R; y0 = float(rest(np.array([0.]), np.array([0.]))[0]); yc = y0 + R + .001; zg = Lg / 2 - .026
    b = Body("bucket", ol, Lg, .0058, rest, lambda V, c: (np.abs(np.abs(V[:, 0]) - R) < .004) & (np.abs(V[:, 2] - zg) < .006), lean=False, turn=[[1, 0, 0], [0, 0, -1], [0, 1, 0]], shift=(0, yc, 0), press=16., load=.09, bend=3., steps=3200, near=.004, coarse=1.5, ends=lambda V: V * [.70, 1, 1], gather=lambda P, E: np.where(np.abs(P[:, 2] - zg) < .0060, .50, np.where(P[:, 2] > zg, .70, 1.)))
    keep = b.b["part"] != 0; b.b.update(T=b.b["T"][keep], part=b.b["part"][keep], uv=b.b["uv"][keep]); b.T = b.b["T"]; parts = [b.cloth("suede")]; V = b.V; cx = V[b.b["rows"][len(b.b["rows"]) // 2]].mean(0); ry = Rays((V, b.T))
    ins = (V[b.T][:, :, 2].min(1) > zg - .03); w_ = np.unique(b.T[ins]); m = -np.ones(len(V), int); m[w_] = np.arange(len(w_)); parts.append(piece(V[w_] - b.N[w_] * .0020, m[b.T[ins]][:, ::-1], 0, .4, S_["suede"], uv=V[w_][:, [0, 2]], N=-b.N[w_])); parts.append(plate(At((cx[0], cx[1], zg - .020), (0, 0, 1), (0, 1, 0)), outline_rr(.10, .10, .049, 40), .001, .0003, 0, 1, "suede"))
    def hoop(z, lift=0., a=None, calm=5):
        """points round the bag at the height z, a = degrees from the front towards +u"""
        a = np.radians(np.linspace(0, 360, 73) if a is None else np.asarray(a, float)); z = np.broadcast_to(np.asarray(z, float), a.shape); d = np.stack([np.sin(a), np.cos(a), 0 * a], -1); h, _, ok = ry.hit(np.c_[np.full(len(a), cx[0]), np.full(len(a), cx[1]), z] + d * .2, -d); r = np.linalg.norm((h - [cx[0], cx[1], 0]) * [1, 1, 0], axis=1)
        if calm and len(a) > 20: r = np.convolve(np.pad(r, calm, mode="wrap"), np.ones(2 * calm + 1) / (2 * calm + 1), "valid")
        return np.c_[cx[0] + d[:, 0] * (r + lift), cx[1] + d[:, 1] * (r + lift), z], d
    lo = V[:, 2].min(); r = b.b["back"]; C, N = b.ring(1); parts += [tub(C + N * .0005, .0020, 5, 1, 0, "leather", closed=True)]; top = b.b["rows"][0]; C = np.r_[V[top], V[top[:1]]]; parts.append(tub(C, .0022, 5, 1, 0, "leather", closed=True))
    zb = zg - .052; P, N = hoop(zb, .0032); parts += [strap(P, N, .024, .0026, 1, 0, "leather", .0026, 0)] + [stud(At(*[q[0] for q in hoop(zb, .0046, [a, a], 0)]), .0042, .0030) for a in range(-150, 151, 20)]
    k = np.random.default_rng(3)
    for a in np.arange(-158, 158, 4.4):                                                       # the fringe
        z = np.linspace(zb - .010, lo - .012 - k.uniform(0, .014), 7); q, d = hoop(np.maximum(z, lo + .010), 0., np.full(7, a), 0); rr_ = np.linalg.norm((q - [cx[0], cx[1], 0]) * [1, 1, 0], axis=1); rr_ = np.maximum.accumulate(rr_) + .0026 + .0012 * (int(a * 10) % 2); sw = np.cumsum(np.r_[0, k.normal(0, .0011, 6)]); q = np.c_[cx[0] + d[:, 0] * rr_ + d[:, 1] * sw, cx[1] + d[:, 1] * rr_ - d[:, 0] * sw, z]; parts.append(strip(q, d + [0, 0, .001], .0052 - .0004 * (int(a) % 3), int(a / 4.4) % 5 == 0, 0, "suede", 0.))
    P, N = hoop(zg, .0030); parts.append(tub(P, .0026, 7, 1, 0, "cord", closed=True)); f = hoop(zg, .0050, [-6., 6.], 0)[0]
    for s, q in zip((-1, 1), f):
        z = np.linspace(0, 1, 14); l = .070 + .012 * (s > 0); z_ = q[2] - l * z; h_ = np.linalg.norm((hoop(np.maximum(z_, lo + .01), .0070, np.full(14, 6. * s), 0)[0] - [cx[0], cx[1], 0]) * [1, 1, 0], axis=1); h_ = np.maximum.accumulate(h_); C = np.c_[cx[0] + s * (.007 + .006 * z), cx[1] + h_ + .002, z_]; parts += [tub(C, .0026, 7, 1, 0, "cord"), tassel(At(C[-1], (0, 1, 0)), .034, 11, 1)]
    parts.append(ball(At(f.mean(0) + [0, .003, 0], (0, 1, 0)), .0085, .0062, .0060, 1, 0, "leather", 12, 8)); ends = []
    for s in (-1, 1): q, d = hoop(zg, .002, [90. * s, 90. * s], 0); a = At(q[0], d[0]); parts += [ribbon(a(0., np.array([-.030, -.018, -.004, .010, .0155, .012, .002]), np.array([.0030, .0034, .0030, .0040, .0085, .0125, .0135])), np.outer([1, 1, 1, .6, 0, -.7, -1], a.Z) + np.outer([0, 0, 0, .6, 1, .7, 0], a.Y), .016, .0024, 1, 0, "leather"), stud(a.move(y=-.022, z=.0044), .0036, .0024), oring(At(a(0, .0215, .0085), (0, 1, 0)), .0092, .0017)]; ends.append(a(0, .0290, .0085))
    p = [F.put(glue(*parts))]; k = np.where(V[:, 1] < y0 + .02)[0]; probe("bucket", F(V[k]), np.tile(F.Y, (len(k), 1)), max(1, len(k) // 50), .060); trunk("bucket", F(b.V), F.Y); C, D, way = sling(F, ends[0], ends[1]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; i, j = np.searchsorted(L, .115), np.searchsorted(L, L[-1] - .115); w = .024 * np.clip(np.minimum(np.arange(j - i), np.arange(j - i)[::-1]) / 6, .45, 1); p += strapped("bucket", C, way, np.r_[np.full(i, .0090), w, np.full(len(C) - j, .0090)], np.r_[np.full(i, .0080), np.full(j - i, .0034), np.full(len(C) - j, .0080)], [chain(C[:i], D[:i], .0125, .0090, .0015), chain(C[j:], D[j:], .0125, .0090, .0015), strap(C[i:j], D[i:j], w, .0030, 1, 0, "leather", .0026, 0)] + [stud(At(C[q] + D[q] * .0014, D[q]), .0030, .0020) for q in (i + 3, j - 4)], hard=[3, 4]); return glue(*p)
LAID = ("backpack", "owl", "cross", "heart", "cloud", "bucket", "barrel", "gym")                        # their straps are laid on what is worn (straps.ts)
PIECES = [("bag-" + n, stiff(f), "bag", [], {"probes": PROBES.setdefault(n, []), "trunk": TRUNK.setdefault(n, []), **({"straps": STRAPS.setdefault(n, [])} if n in LAID else {}), **more}) for n, f, more in (("backpack", backpack, dict(duo="cream")), ("cross", cross, dict(duo="tan", arms=[0, .24])), ("heart", heart, dict(duo="deep", arms=[0, .22])), ("barrel", barrel, dict(duo="cream", arms=[0, .34])), ("tote", tote, dict(duo="tan", carry=[GRIP[0], GRIP[2], -GRIP[1], .064])), ("gym", gym, dict(duo="cream")), ("cloud", cloud, dict(duo="pale", arms=[0, .20])), ("owl", owl, dict(duo="cream", arms=[.07, .07])), ("bucket", bucket, dict(duo="deep", arms=[0, .34])))]
