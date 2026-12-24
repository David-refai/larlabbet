"""Boots, sewn with the tools of cobbler.py (David's sheet of twenty: 11, the laced boot).
A boot's skin is drawn as rings that lie on top of each other: the lowest round the sole, the next ones leaning more and more up over the toes and the instep, the last ones round the leg (`Skin`).
The pieces of leather are then cut out of it with lines and laid on it in layers, each with its own thickness."""
from cobbler import *
from scipy.ndimage import map_coordinates
FOOT = np.array([q[:2] for q in OUTER + INNER[::-1]])        # the line round the sole, out from the middle of the foot
class Skin:
    """rings = (front y, z, back y, z, half the width, how round it is: 0 = the shape of a foot, 1 = an ellipse, [how much the ring sags in the middle]); at(a, t): a = 0..1 round the boot from the toes over the outer side, t = the number of the ring"""
    A = 256
    def __init__(s, rings, foot=FOOT, sub=12, axis=(.1140, .17), floor=None):
        n = s.A; F = np.r_[foot, foot[:1]]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(F, axis=0), axis=1))]; c = CubicSpline(L / L[-1], F, bc_type="periodic"); u = np.linspace(0, 1, 4000); f = c(u); y0, y1 = f[:, 1].min(), f[:, 1].max(); k = np.argmin(np.abs(u - .5) + 9 * (f[:, 1] < y1 - 1e-4)); half = [u[k] * np.linspace(0, 1, n // 2 + 1), u[k] + (1 - u[k]) * np.linspace(0, 1, n // 2 + 1)]
        f = np.r_[c(half[0])[:-1], c(half[1])[:-1]]; f = np.c_[f[:, 0] / np.abs(f[:, 0]).max(), (f[:, 1] - y0) / (y1 - y0)]; a = np.arange(n) / n; e = np.c_[np.sin(2 * np.pi * a), (1 - np.cos(2 * np.pi * a)) / 2]; X = []
        for r in rings: yf, zf, yb, zb, w, m = r[:6]; sag = r[6] if len(r) > 6 else 0; q = f * (1 - m) + e * m; y = yf + (yb - yf) * q[:, 1]; X.append(np.c_[(footline(y) * (1 - ss(.075, .115, zb)) + (axis[0] + (.060 - y) * axis[1]) * ss(.075, .115, zb)) + w * q[:, 0], y, zf + (zb - zf) * q[:, 1] - 4 * sag * q[:, 1] * (1 - q[:, 1])])
        X = np.array(X)
        if floor: k = np.clip(1 - np.arange(len(X)) / 4.5, 0, 1)[:, None] ** 1.3; X[..., 2] += (floor(X[0, :, 1]) - X[0, :, 2])[None] * k      # the lowest ring follows the bend of the sole, and the next ones less and less
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=2).mean(1) ** .5)]; s.m = len(rings) - 1; t = np.linspace(0, s.m, s.m * sub + 1); s.sub = sub; G = CubicSpline(d, X)(np.interp(t, np.arange(s.m + 1), d)); s.G = np.moveaxis(G, 0, 1); W = np.concatenate([s.G[-4:], s.G, s.G[:4]]); s.W = W
        N = unit(np.cross(np.gradient(W, axis=0), np.gradient(W, axis=1))); N = N * np.sign((N[..., 0] * (W[..., 0] - W[..., 0].mean(0))).sum()); s.N = N; s.L = np.r_[np.zeros((1, G.shape[0])), np.cumsum(np.linalg.norm(np.diff(np.concatenate([s.G, s.G[:1]]), axis=0), axis=2), 0)]
    def _(s, F, a, t): a, t = np.broadcast_arrays(np.asarray(a, float) % 1., np.asarray(t, float)); c = [a * s.A + 4, np.clip(t, 0, s.m) * s.sub]; return np.stack([map_coordinates(F[..., j], c, order=3, mode="nearest") for j in range(3)], -1)
    def at(s, a, t): return s._(s.W, a, t)
    def normal(s, a, t): return unit(s._(s.N, a, t))
    def across(s, d, t):
        """a at so many metres to the side of the middle of the front, along the ring"""
        d, t = np.broadcast_arrays(np.asarray(d, float), np.asarray(t, float)); out = np.empty(d.shape); j = np.clip(t, 0, s.m) * s.sub; i = np.floor(j).astype(int).clip(0, s.m * s.sub - 1); fr = j - i; g = np.arange(s.A + 1) / s.A
        for k in np.ndindex(d.shape): L = s.L[:, i[k]] * (1 - fr[k]) + s.L[:, i[k] + 1] * fr[k]; out[k] = np.interp(d[k], L, g) if d[k] >= 0 else np.interp(L[-1] + d[k], L, g) - 1
        return out
    def level(s, z, a=0.):
        """t at a height, on the line a"""
        t = np.linspace(0, s.m, 600); h = s.at(np.full(600, a), t)[:, 2]; k = np.maximum.accumulate(h); return np.interp(z, k + np.arange(600) * 1e-9, t)
    def seen(s, P, side=1, n=60):
        """a line drawn on the side view (y, z) laid on the boot: (a, t) for n even points of it"""
        P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; P = np.c_[PchipInterpolator(L, P[:, 0])(np.linspace(0, L[-1], n)), PchipInterpolator(L, P[:, 1])(np.linspace(0, L[-1], n))]
        a = np.linspace(.004, .496, 400); a = a if side > 0 else 1 - a; t = np.linspace(0, s.m, 400); A_, T_ = np.meshgrid(a, t, indexing="ij"); X = s.at(A_, T_).reshape(-1, 3); _, k = cKDTree(X[:, 1:]).query(P, k=6); w = 1 / (np.linalg.norm(X[k][..., 1:] - P[:, None], axis=2) + 1e-5); w /= w.sum(1, keepdims=True); return gaussian_filter1d(np.c_[(A_.ravel()[k] * w).sum(1), (T_.ravel()[k] * w).sum(1)], 1.2, axis=0, mode="nearest")
def coons(lo, hi, le, ri):
    """fills a patch between four lines of (a, t): lo and hi run from left to right, le and ri from below to above"""
    m, n = len(lo), len(le); u = np.linspace(0, 1, m)[:, None, None]; v = np.linspace(0, 1, n)[None, :, None]; return lo[:, None] * (1 - v) + hi[:, None] * v + le[None] * (1 - u) + ri[None] * u - (lo[0] * (1 - u) * (1 - v) + lo[-1] * u * (1 - v) + hi[0] * (1 - u) * v + hi[-1] * u * v)
def even(P, n, p=1.):
    P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return np.stack([np.interp(np.linspace(0, L[-1], n), L, P[:, j]) for j in range(P.shape[1])], 1)
def on(k, Q, lift=0.):
    """the points and normals of a patch of (a, t), lifted a little"""
    P, N = k.at(Q[..., 0], Q[..., 1]), k.normal(Q[..., 0], Q[..., 1]); return P + N * lift, N
def cord(P, r, slot, seg=7):
    """a round lace, woven (the threads run round it, leather.ts)"""
    p = tube(P, r, seg); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; p["uv"] = np.r_[np.c_[np.repeat(L, seg), np.tile(np.arange(seg) / seg * .01, len(P))], [[0, 0], [L[-1], 0]]]; return dress(p, slot, "thread")
def loopstrap(c, back, up=.028, w=.0095, gap=.0120, th=.0017, slot=0, stuff="waxed"):
    """a pull loop: a strap that stands up from the edge at the back and comes down on the inside; c = the point on the edge, back = the direction out"""
    b = unit(np.asarray(back, float)); z = np.array([0, 0, 1.]); g = gap / 2; a = np.linspace(0, np.pi, 11); prof = np.r_[[[-.0060, -.013], [-.0045, 0], [0, up * .35], [.0010, up * .62]], np.c_[-g + (g + .0010) * np.cos(a), up - g + g * np.sin(a)], [[-gap - .0004, up * .55], [-gap, up * .2], [-gap + .001, -.008]]]; M = np.array([c + b * p[0] + z * p[1] for p in even(prof, 24)]); g_ = unit(np.gradient(M, axis=0)); X = unit(np.cross(b, z)); n = unit(np.cross(X, g_)); n = n * np.sign((n[2] * b).sum()); k = np.linspace(-1, 1, 7)[None, :, None]; out = []
    P = M[:, None] + X * w * k; Nn = np.broadcast_to(n[:, None], P.shape); out.append(slab(P, Nn, th / 2, slot, stuff, 1, .0005, sides=(0, 0, 1, 1))); out.append(slab(P, -Nn, th / 2, slot, stuff, 0, .0003, sides=(0, 0, 1, 1))); return glue(*out)

# ---------- 11: the laced boot ----------
BOOT = [(-.1480, .0335, .1310, .0320, .0440, 0), (-.1530, .0450, .1345, .0440, .0458, 0), (-.1500, .0580, .1355, .0580, .0445, .05), (-.1350, .0685, .1335, .0710, .0400, .15), (-.1050, .0722, .1295, .0850, .0365, .35), (-.0700, .0750, .1255, .1000, .0368, .65), (-.0400, .0865, .1215, .1150, .0402, .88), (-.0165, .1130, .1185, .1330, .0434, 1), (-.0005, .1480, .1175, .1540, .0440, 1), (.0095, .1830, .1180, .1785, .0445, 1), (.0130, .1970, .1190, .1920, .0452, 1)]
TOP = 9.
BENT = lambda y: .0135 * np.maximum((-.030 - y) / .118, 0) ** 1.4         # how the sole lifts towards the toes
def lacedboot():
    k = Skin(BOOT, floor=lambda y: THICK(y) + BENT(y)); out = []
    low = k.level(.0775)                                  # where the lacing begins
    gap = lambda t: .0125 + .0035 * ss(low, TOP, t) + .0090 * np.clip((t - TOP + .22) / .22, 0, 1) ** 2.5                             # half the opening between the edges
    qs = []
    for sd in (1, -1):
        c = k.seen([(-.0530, .0605), (-.0360, .0645), (-.0120, .0640), (.0120, .0560), (.0280, .0440), (.0340, .0330)], sd, 40); c[-1, 1] = 0; a1 = c[-1, 0]; half = .5; lo = even(np.r_[c, np.c_[np.linspace(a1, half, 30)[1:], np.zeros(29)]], 48)
        v = np.r_[np.linspace(low, TOP - .24, 34), np.linspace(TOP - .20, TOP, 9)]; fr = np.c_[k.across(sd * gap(v), v), v]; fr = fr if sd > 0 else fr + [1, 0]; fr = even(np.r_[c[:1], fr], 38); hi = np.c_[np.linspace(fr[-1, 0], half, 48), np.full(48, TOP)]; ba = np.c_[np.full(38, half), np.linspace(0, TOP, 38)]
        Q = coons(lo, hi, fr, ba); P, N = on(k, Q, .0002); out.append(slab(P, N, .0019, 0, "waxed", 1, .0007, sides=(1, 0, 1, 0))); qs.append(c)
    # the front piece under it: the toes, up to under the tongue
    a = np.linspace(-.5, .5, 120); T = np.zeros(120); s0, s1 = qs[0][-1, 0], 1 - qs[1][-1, 0]
    for c, sg in ((qs[0], 1), (qs[1] * [-1, 1] + [1, 0], -1)): o = np.argsort(c[:, 0]); w = a * sg > c[:, 0].min(); T[w] = np.interp(a[w] * sg, np.r_[c[o, 0], c[o[-1], 0] + [.020, .021]], np.r_[c[o, 1] + .35, .35, 0], right=0)
    mid = (a > -(1 - qs[1][0, 0])) & (a < qs[0][0, 0]); T[mid] = low + .4; T = np.where(T > 0, gaussian_filter1d(T, 1.), 0); w = T > .3; a, T = a[w], T[w]; q = np.linspace(0, 1, 18); Q = np.stack([np.broadcast_to(a[:, None], (len(a), 18)), T[:, None] * q], -1); P, N = on(k, Q); al = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, 6], axis=0), axis=1))]
    vamp = sheet(P, N, N=N, uv=np.stack([np.broadcast_to(al[:, None], P.shape[:2]), np.full(P.shape[:2], .05)], -1)); up = np.cumsum(np.c_[np.zeros(len(P)), np.linalg.norm(np.diff(P, axis=1), axis=2)], 1).ravel(); vamp["ao"] = .08 + .92 * ss(.0008, .0060, up); out.append(dress(vamp, 0, "waxed", 0, 1.))
    # the heel piece
    a = np.linspace(.5 - .146, .5 + .146, 34); x = (a - .5) / .150; Tm = k.level(.094, .5); T = Tm * np.sqrt(np.clip(1 - np.abs(x) ** 2.6, 0, 1)) + .02; Q = np.stack([np.broadcast_to(a[:, None], (34, 13)), T[:, None] * np.linspace(0, 1, 13)], -1); P, N = on(k, Q, .0018); out.append(slab(P, N, .0011, 0, "waxed", 1, .0005, sides=(1, 1, 0, 1)))
    # the tongue, a little deeper, and higher than the edge
    v = np.r_[np.linspace(low - .4, TOP, 26), np.linspace(TOP, TOP + .75, 6)[1:]]; w = .0225 + .0045 * ss(low, TOP, v); w = w * np.sqrt(np.clip(1 - np.clip((v - TOP - .30) / .52, 0, 1) ** 2, .05, 1)); d = np.linspace(-1, 1, 15)[None] * w[:, None]; V_ = np.broadcast_to(v[:, None], d.shape); Q = np.stack([k.across(d, V_), V_], -1); P, N = on(k, Q, -.0026); out.append(slab(P, N, .0016, 0, "waxed", 1, .0006, sides=(0, 1, 1, 1))); out.append(dress(sheet(P - N * .0008, -N, N=-N, ao=.4), 2, "lining"))
    # the edging round the top, and the inside
    for sd in (1, -1):
        e = np.linspace(float(k.across(gap(TOP), TOP)), .5, 44); e = e if sd > 0 else 1 - e; Q = np.stack([np.broadcast_to(e[:, None], (44, 5)), np.broadcast_to(np.linspace(TOP - .20, TOP, 5), (44, 5))], -1); P, N = on(k, Q, .0020); out.append(slab(P, N, .0008, 0, "waxed", 0, .0005, sides=(1, 0, 1, 1)))
        E, N = k.at(e, TOP), k.normal(e, TOP); out.append(dress(tube(E + N * .0010, .0019, 6), 0, "waxed")); Q = np.stack([np.broadcast_to(e[:, None], (44, 5)), np.broadcast_to(np.linspace(TOP - 2.6, TOP, 5), (44, 5))], -1); P, N = on(k, Q, -.0010); out.append(dress(sheet(P, -N, N=-N, ao=np.tile(np.linspace(.05, .5, 5), 44)), 2, "lining"))
    # eyelets and laces
    n = 7; v = np.linspace(low + .16, TOP - .32, n); D = gap(v) + .0115; S = [k.across(sg * D, v) for sg in (1, -1)]; ring_ = []
    for a in S:
        P, N = k.at(a, v), k.normal(a, v)
        for p, m in zip(P, N): e = unit(np.cross(m, [0, 1., .3])); g = np.cross(m, e); q = np.linspace(0, 2 * np.pi, 13); out.append(dress(tube(p + m * .0022 + np.outer(np.cos(q) * .0027, e) + np.outer(np.sin(q) * .0027, g), .0008, 5), 4, "metal")); disc = p + m * .0023 + np.r_[[np.zeros(3)], np.outer(np.cos(q[:-1]) * .0023, e) + np.outer(np.sin(q[:-1]) * .0023, g)]; out.append(dress(piece(disc, np.array([(0, i + 1, (i + 1) % 12 + 1) for i in range(12)]) if np.cross(e, g) @ m > 0 else np.array([(0, (i + 1) % 12 + 1, i + 1) for i in range(12)]), N=np.tile(m, (13, 1)), ao=.1), 2, "lining"))
    q = np.linspace(-1, 1, 21)
    for i in range(n):
        for sg in ((1, -1) if i < n - 1 else (0,)):
            t = v[i] + (v[i + 1] - v[i]) * (.5 + .5 * q * sg) if sg else np.full(21, v[0]); d = q * (np.interp(t, v, D) - .0004); a = k.across(d, t); h = .0046 + (.0013 * sg if i < n - 1 else 0) * (1 - q ** 2) - .0046 * np.abs(q) ** 9; P = k.at(a, t) + k.normal(a, t) * h[:, None]; out.append(cord(P, .0021, 5))
    E = k.at([.5], [TOP])[0]; out.append(loopstrap(E + [0, .0090, -.001], [0, 1., 0]))
    O = k.at(np.linspace(0, 1, 400, endpoint=False), 0.); sole = lugsole(O[:, :2], lambda y: THICK(y) + BENT(y) + .0010, BENT); return glue(sole, *out)
def cutat(p, z, back=0.):
    """a boot in two parts: what trousers hide of it (`shaft`) and what is always seen. back = how much lower the cut runs at the heel, where the cloth creases in towards the leg"""
    y = p["V"][p["T"]][:, :, 1].mean(1); z = z - back * ss(-.020, .060, y); q = p["V"][p["T"]][:, :, 2]; k = (q.min(1) < z) & (q.max(1) < z + .008); return only(p, k), only(p, ~k)
def reach(b, z0=.105, cols=32, rows=9, c=(.110, .055)):
    """how far a boot reaches round the leg, height by height: a skirt that comes down over it is moved out to that. leg = how far the leg itself reaches: leggings are drawn in to it (overBoot and intoBoot in app/src/avatar/hems.ts)"""
    zs = np.linspace(z0, b["V"][:, 2].max(), rows); a = np.arange(cols) * 2 * np.pi / cols; d = np.c_[np.sin(a), -np.cos(a), 0 * a]; W = Rays((b["V"], b["T"])); F = np.r_[Q[:, :3], Q[:, [0, 2, 3]]]; S = Rays((P0, F[P0[F][:, :, 0].min(1) > 0])); r = []; leg = []
    for z in zs: o = np.c_[np.tile(c, (cols, 1)), np.full(cols, z)]; q, _, ok = W.hit(o + d * .2, -d); r.append(np.where(ok, ((q - o) * d).sum(1), 0)); q, _, ok = S.hit(o, d); leg.append(np.where(ok, ((q - o) * d).sum(1), .06))
    r = np.maximum(np.array(r), 0); r[-1] = np.maximum(r[-1], r[-2]); return dict(c=[c[0], -c[1]], y=[round(float(zs[0]), 4), round(float(zs[-1]), 4)], cols=cols, rows=rows, r=np.round(r * 2000).astype(int).ravel().tolist(), leg=np.round(np.array(leg) * 2000).astype(int).ravel().tolist())
def shafted(b, loose=(), z=.118, back=0.):
    """a boot in parts, as long trousers hide its shaft; loose = what hangs on the outside of it and all trousers hide (`bow`)"""
    lo, hi = cutat(b, z, back); return dict(parted(("shoe", mirrored(lo)), ("shaft", mirrored(hi)), *([("bow", mirrored(glue(*loose)))] if loose else [])), wide=True, twin=True, hem=hemroom(lo), hall=reach(b))
PIECES = [("shoe-laceboot", lambda: shafted(lacedboot()), "leather", ["feet", "ankle"], dict(pal=["c", "#1f2226", "#0c0c0d", "sock", "#3a3b3e", "#141416", "c", "c"]))]
