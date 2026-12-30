"""Trainers, sewn with the tools of cobbler.py and boots.py (David's sheet of twenty: 1, the court shoe).
The shoe is a skin of rings (boots.Skin); every piece of leather is cut out along a line drawn on that skin (`cut`) and laid on it with a thickness, a rounded edge and a cut side, the way a real trainer is put together.
The lines are given as (a, t): a = 0 at the toes, .5 at the heel, positive on the outer side; t = the number of the ring."""
from boots import *
from scipy.spatial import Delaunay
def within(P, L):
    """which points lie inside a closed line"""
    b = np.roll(L, -1, 0); x, y = P[:, :1], P[:, 1:]; return ((((L[:, 1] > y) != (b[:, 1] > y)) & (x < (b[:, 0] - L[:, 0]) * (y - L[:, 1]) / (b[:, 1] - L[:, 1] + 1e-30) + L[:, 0])).sum(1) % 2) == 1
def line(*parts, n=24):
    """a line through points; each part is a smooth curve, and where two parts meet there is a corner"""
    out = []
    for p in parts:
        p = np.asarray(p, float); L = np.r_[0, np.cumsum(np.hypot(np.diff(p[:, 0]) * 12, np.diff(p[:, 1])) + 1e-9)]; u = np.linspace(0, L[-1], n * max(len(p) - 1, 1)); out.append(np.c_[PchipInterpolator(L, p[:, 0])(u), PchipInterpolator(L, p[:, 1])(u)] if len(p) > 2 else p[0] + (p[1] - p[0]) * (u / L[-1])[:, None])
    return np.concatenate(out)
def inner(P): P = np.array(P, float); P[:, 0] -= .021 * ss(7.6, 4.8, P[:, 1]) * ss(.03, .11, P[:, 0]) * ss(.36, .28, P[:, 0]); return flip(P)      # on the inner side the same lines lie a little nearer the toes
def flip(P): return np.asarray(P, float)[::-1] * [-1, 1]
def inside(T, B):
    """which of the triangles T have no side that runs outside the closed line B between two points of it: along a hollow edge such long thin ones would lie across the shoe"""
    m = len(B); ok = np.ones(len(T), bool)
    for i, j in ((0, 1), (1, 2), (2, 0)):
        p, q = T[:, i], T[:, j]; far = np.flatnonzero((p < m) & (q < m) & (np.minimum((p - q) % m, (q - p) % m) > 1))
        if len(far):
            for w in (.25, .5, .75): ok[far] &= within(B[p[far]] * (1 - w) + B[q[far]] * w, B)
    return ok
def cut(k, L, th, slot, stuff, seam=0, lift=0., round_=.0005, step=.0036, fine=.0016, open_=None, ao=1., inner=.0030, quiet=None):
    """a piece of leather cut out along the closed line L on the skin k. open_ = which points of the skin hide the edge (no cut side there): a test of (a, t); quiet = which part of the line has no stitches along it"""
    L = np.asarray(L, float); L = L[np.r_[True, np.abs(np.diff(L, axis=0)).max(1) > 1e-7]]; L = np.r_[L, L[:1]] if np.abs(L[0] - L[-1]).max() > 1e-7 else L; X = k.at(L[:, 0], L[:, 1]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; m = max(int(round(s[-1] / fine)), 8); u = np.linspace(0, s[-1], m, endpoint=False); B = np.c_[np.interp(u, s, L[:, 0]), np.interp(u, s, L[:, 1])]
    if ((np.roll(B, -1, 0) - B)[:, 1] * (np.roll(B, -1, 0) + B)[:, 0]).sum() < 0: B = B[::-1]                  # anticlockwise
    P, N = k.at(B[:, 0], B[:, 1]), k.normal(B[:, 0], B[:, 1]); tn = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); h = 1e-3; da, dt = (k.at(B[:, 0] + h, B[:, 1]) - k.at(B[:, 0] - h, B[:, 1])) / (2 * h), (k.at(B[:, 0], B[:, 1] + 10 * h) - k.at(B[:, 0], B[:, 1] - 10 * h)) / (20 * h); inn = unit(np.cross(N, tn))
    def go(v):      # a step in space as a step in (a, t)
        g = np.stack([(da * da).sum(1), (da * dt).sum(1), (dt * dt).sum(1)]); r = np.stack([(da * v).sum(1), (dt * v).sum(1)]); D = g[0] * g[2] - g[1] ** 2 + 1e-18; return np.c_[(g[2] * r[0] - g[1] * r[1]) / D, (g[0] * r[1] - g[1] * r[0]) / D]
    i = go(inn); t_ = go(tn)
    if np.median(within(B + i * .0004, B)) < .5: i = -i; inn = -inn
    tree = cKDTree(P); Q = [B]; far = [np.zeros(m)]
    near = .2 * fine if fine > .002 else 0      # a row too close to the edge would leave gaps between long steps
    for d, e in ((max(round_ * .55, near), 1), (max(round_ * 1.7, near * 2.4), 1), (inner, 2)):
        q = B[::e] + i[::e] * d; g = tree.query(k.at(q[:, 0], q[:, 1]))[0]; ok = within(q, B) & (g > d * .72); Q.append(q[ok]); far.append(g[ok])
    la = np.linalg.norm(da, axis=1).mean(); lt = np.linalg.norm(dt, axis=1).mean(); t = np.arange(B[:, 1].min(), B[:, 1].max(), step * .87 / lt); q = np.concatenate([np.c_[np.arange(B[:, 0].min() + (j % 2) * step * .5 / la, B[:, 0].max(), step / la), np.full(len(np.arange(B[:, 0].min() + (j % 2) * step * .5 / la, B[:, 0].max(), step / la)), y)] for j, y in enumerate(t)])
    if len(q): q = q[within(q, B)]
    if len(q): g = tree.query(k.at(q[:, 0], q[:, 1]))[0]; ok = g > inner + step * .55; Q.append(q[ok]); far.append(g[ok])
    Q, far = np.concatenate(Q), np.concatenate(far); X, M = k.at(Q[:, 0], Q[:, 1]), k.normal(Q[:, 0], Q[:, 1]); n0 = unit(N.mean(0)); e_ = unit(np.cross(n0, [.1, .2, 1.])); D = np.c_[X @ e_, X @ np.cross(n0, e_)] if (N @ n0).min() > .3 else Q * [la, lt]      # a piece that is nearly flat is joined up as it lies in space
    T = Delaunay(D).simplices; F = D[:m]; T = T[within(D[T].mean(1), F) & inside(T, F)]; has = {(min(p), max(p)) for q in T[(T < m).sum(1) > 1] for p in ((q[0], q[1]), (q[1], q[2]), (q[2], q[0]))}; gone = np.array([i for i in range(m) if (min(i, (i + 1) % m), max(i, (i + 1) % m)) not in has], int)
    if len(gone): T = np.r_[T, np.c_[gone, (gone + 1) % m, m + cKDTree(X[m:]).query((P[gone] + P[(gone + 1) % m]) / 2 + inn[gone] * .0002)[1]]]      # no gaps along the edge
    f = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = np.where(((f * M[T[:, 0]]).sum(1) < 0)[:, None], T[:, ::-1], T); T = T[np.linalg.norm(f, axis=1) > 1e-12]
    hid = open_(Q[:, 0], Q[:, 1]) if open_ else np.zeros(len(Q), bool); drop = np.where(hid, 0, round_ * (1 - np.sqrt(np.clip(1 - (1 - np.clip(far / (round_ * 1.6), 0, 1)) ** 2, 0, 1)))); al = u[tree.query(X)[1]]; V = X + M * (lift + th - drop)[:, None]; Nn = M.copy(); e = ~hid[:m]; Nn[:m][e] = unit(M[:m] * .75 - inn)[e]; j = np.arange(m, len(Q)); nb = tree.query(X[j])[1]; w = np.clip(1 - far[j] / (round_ * 1.7), 0, 1)[:, None] * ~hid[j][:, None]; Nn[j] = unit(M[j] - inn[nb] * w * .8)
    if quiet is not None: loud = np.flatnonzero(~quiet(B[:, 0], B[:, 1])); far, i = cKDTree(P[loud]).query(X); al = u[loud[i]]
    out = [dress(piece(V, T, N=Nn, uv=np.c_[al, np.minimum(far, .05)], ao=ao), slot, stuff, seam, np.clip(far / .012, 0, 1))]
    if th > 0 and e.any():
        a = V[:m]; q = np.stack([a, a - inn * .00022 - P * 0 - N * th * .35, a - inn * .0001 - N * (th + lift * .0 + .0009)], 1); r = np.r_[np.arange(m), 0]; ee = np.r_[e, e[:1]]; sh = sheet(q[r], -inn[r][:, None], N=np.stack([unit(N * .5 - inn), -inn, -inn], 1)[r], ao=ao); keep = np.tile((ee[:-1] & ee[1:]).repeat(2), 2); out.append(dress(dict(sh, T=sh["T"][keep]), slot, stuff, 3, 0.))
    return glue(*out)
def ribbon(P, N, w=.0072, th=.0016, slot=6):
    """a flat woven lace along P, lying with N up"""
    P = np.asarray(P, float); g = unit(np.gradient(P, axis=0)); s = unit(np.cross(g, N)); n = unit(np.cross(s, g)); n = n * np.sign((n * N).sum(1))[:, None]; q = np.array([[-.5, .15], [-.42, .8], [-.22, 1.], [.22, 1.], [.42, .8], [.5, .15], [.40, -.3], [-.40, -.3]]); V = P[:, None] + s[:, None] * (q[:, :1] * w)[None] + n[:, None] * (q[:, 1:] * th * .5)[None]; m = unit(np.stack([q[:, 0] * .5 * np.abs(q[:, 0]) ** 2 * 8, q[:, 1]], 1)); M = s[:, None] * m[None, :, :1] + n[:, None] * m[None, :, 1:]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    c = np.r_[0:8, 0]; return dress(sheet(V[:, c], M[:, c], N=unit(M[:, c]), uv=np.stack([np.broadcast_to(L[:, None], (len(P), 9)), np.broadcast_to(np.r_[q[:, 0], q[0, 0]] * w, (len(P), 9))], -1)), slot, "mesh")
def cupsole(O, top, low, split, slots=(5, 0), out=.0030, step=.0068, tread=(-.075, .100), lip=.0064, flare=.0010, n=150):
    """a rubber cup round the foot in two colours: straight sides with a groove along the upper edge, and under it a tread of another colour. top, low, split = the heights of the upper side, the ground and the line between the colours (of y); tread = where its edge is notched"""
    q, L = ring(O, 960); g = np.linspace(0, L, 961); q = np.r_[q, q[:1]]; o = outs(q[:-1]); o = np.r_[o, o[:1]]; k = int(round(L / step)); yq = lambda s: np.interp(s, g, q[:, 1])
    def around(s): P = np.c_[np.interp(s, g, q[:, 0]), np.interp(s, g, q[:, 1])]; e = unit(np.c_[np.interp(s, g, o[:, 0]), np.interp(s, g, o[:, 1])]); y = P[:, 1]; return P, y, lambda d, z: np.c_[P + e * np.broadcast_to(d, len(y))[:, None], np.broadcast_to(z, len(y))]
    s = np.arange(n) * L / n; P, y, at = around(s); z1, zs = top(y), split(y); h = z1 - zs; r = out
    A = [at(-.0050, z1 - .0006), at(r - .0016, z1), at(r - .0004, z1 - .0004), at(r, z1 - .0013), at(r + .0002, z1 - lip + .0007), at(r - .0010, z1 - lip), at(r + .0003, z1 - lip - .0010), at(r + flare * .7, zs + h * .30), at(r + flare, zs + .0004), at(r + flare - .0006, zs - .0004)]
    a = sheet(np.stack(A, 1), np.r_[0, 0, 1.], True, ao=np.tile([.05, .55, 1, 1, .95, .30, .95, 1, 1, .7], n)); a["T"] = facing(a, P); a = creased(dict(a, uv=np.c_[np.repeat(s, len(A)), a["V"][:, 2]]), 48)
    s = np.arange(k) * L / k; notch = (yq(s) > tread[0]) & (yq(s) < tread[1]); s = np.concatenate([[u, u + .0001, u + step * .30, u + step * .30 + .0001] if c else [u] for u, c in zip(s, notch)]); nick = np.concatenate([[0, 1, 1, 0] if c else [0] for c in notch]).astype(float); P, y, at = around(s); z0, zs = low(y), split(y); r = r + flare + .0004; dn = .0020 * nick
    B = [at(r - .0012, zs + .0004), at(r - .0002 - dn, zs - .0006), at(r - .0010 - dn, z0 + .0022), at(r - .0034 - dn, z0 + .0004), at(r - .0070, z0)]
    b = sheet(np.stack(B, 1), np.r_[0, 0, 1.], True); b["T"] = facing(b, P); b = creased(dict(b, uv=np.c_[np.repeat(s, len(B)), b["V"][:, 2]]), 48); c_ = np.c_[footline(y), y]; u = sheet(np.stack([at(r - .0070, z0), np.c_[c_, z0]], 1), [0, 0, -1.], True); u["N"][:] = [0, 0, -1.]
    return glue(dress(a, slots[0], "rubber"), dress(b, slots[1], "rubber"), dress(u, slots[1], "rubber"))

# ---------- 1: the court shoe ----------
COURT = [(-.1480, .0300, .1325, .0360, .0445, 0, 0), (-.1530, .0390, .1350, .0470, .0465, 0, 0), (-.1475, .0478, .1355, .0600, .0458, .05, 0), (-.1285, .0545, .1325, .0735, .0425, .18, .001), (-.0990, .0625, .1285, .0850, .0392, .38, .003), (-.0670, .0730, .1255, .0960, .0375, .6, .006), (-.0370, .0880, .1235, .1060, .0370, .8, .009), (-.0110, .1040, .1225, .1130, .0375, .95, .012), (.0080, .1180, .1220, .1180, .0385, 1, .014), (.0180, .1310, .1215, .1250, .0395, 1, .015), (.0270, .1460, .1210, .1400, .0400, 1, .015)]
FOOT1 = FOOT * np.c_[(1 + .05 * ss(-.09, -.02, FOOT[:, 1])) * (1 - .13 * ss(-.095, -.140, FOOT[:, 1])), np.ones(len(FOOT))]                  # a little wider from the laces backwards (David 01:28)
BENT1 = lambda y: .0150 * np.maximum((-.030 - y) / .118, 0) ** 1.4
TOP1 = lambda y: .0284 + .0098 * ss(-.060, .110, y) + BENT1(y) * 1.05 + .0014 * ss(-.110, -.150, y)
SPLIT1 = lambda y: .0086 + BENT1(y) + .0042 * ss(-.062, -.074, y) + .0040 * ss(.095, .108, y)
def skin1(): return Skin(COURT, FOOT1, floor=lambda y: TOP1(y) - .0050)
OPEN1 = np.array([(0, 7.75), (.093, 7.80), (.134, 7.92), (.185, 7.60), (.25, 6.45), (.33, 5.08), (.383, 4.62), (.405, 4.75), (.425, 5.7), (.45, 6.9), (.48, 7.3), (.5, 7.35)])      # the opening: low at the ankle, high at the heel and at the laces
SOLE1 = .06                                                                          # the pieces go down behind the edge of the rubber
SEAM1 = [(.4285, 3.42), (.450, 3.36), (.475, 3.28), (.5, 3.24)]                         # between the heel piece and the tab over it
HEEL1 = [(.4285, 3.42), (.411, 3.01), (.3825, 2.49), (.3702, 1.72), (.3633, .49), (.361, SOLE1)]
COLLAR1 = [(.3750, 2.22), (.3460, 3.10), (.3175, 3.83), (.2600, 5.02), (.1977, 6.44)], [(.1977, 6.44), (.2005, 7.10), (.1960, 7.35)]
STAY1 = [(.1721, 6.72), (.1683, 6.14), (.1533, 5.40), (.1346, 4.58), (.1131, 4.00)], [(.1131, 4.00), (.1100, 3.85), (.1020, 3.80), (.0850, 3.96), (.0601, 4.24), (.0300, 4.44), (0, 4.50)]
TOE1 = [(.2700, SOLE1), (.2437, 1.53), (.2001, 3.10), (.1348, 4.63)], [(.1348, 4.63), (.1222, 4.37), (.1105, 4.00)], [(.1105, 4.00), (.1280, 3.62), (.1520, 3.00), (.1650, 2.23), (.1640, 1.85), (.1560, 1.72), (.1450, 1.92), (.1277, 2.33), (.0993, 2.46), (.0736, 2.40), (.0456, 2.60), (.0200, 2.76), (0, 2.80)]
EYES1 = np.array([(.1380, 7.50), (.1242, 6.81), (.1162, 6.19), (.1064, 5.65), (.0957, 5.10), (.0777, 4.63)])
def opening(a): return PchipInterpolator(OPEN1[:, 0], OPEN1[:, 1])(np.abs(a))
def court():
    k = skin1(); u_ = np.linspace(0, 1, 400, endpoint=False); O = k.at(u_, 0.); out = [cupsole(k.at(u_, .75)[:, :2], TOP1, BENT1, SPLIT1)]; W, C, L_, G = 1, 0, 2, 5; edge = lambda a, t: t > opening(a) - .52 * ss(.39, .42, np.abs(a)) - .02; low = lambda a, t: (t < .12) | (np.abs(a) > .4985); A = np.linspace(-.5, .5, 160); rim = lambda a0, a1, n=60, d=0.: np.c_[np.linspace(a0, a1, n), opening(np.linspace(a0, a1, n)) - d * ss(.39, .42, np.abs(np.linspace(a0, a1, n)))]
    # the white leather under everything else, with a slit for the tongue
    g = lambda v: .0085 + .0045 * ss(4.8, 8.4, v); v = np.linspace(4.95, 7.76, 26); sl = np.c_[k.across(g(v), v), v]; back = line(*COLLAR1, n=12); out.append(cut(k, np.r_[np.c_[A, np.full(160, SOLE1)], rim(.5, sl[-1, 0], 60, .5), sl[::-1], flip(sl[::-1]), rim(-sl[-1, 0], -.5, 60, .5)], .0008, W, "calf", 0, open_=lambda a, t: low(a, t) | edge(a, t), step=.0050, fine=.0022))
    both = lambda L: (np.asarray(L), flip(L))
    # a strip low on the side, sewn flat; the collar; the heel piece and the tab
    lo1, lo2 = line([(.372, 2.17), (.334, 1.91), (.2887, 1.81), (.236, 1.71)]), line([(.372, 1.87), (.3253, 1.64), (.2769, 1.49), (.246, 1.39)])
    for P in both(np.r_[lo1, lo2[::-1]]): out.append(cut(k, P, .0005, W, "calf", 0, lift=.0006))
    for P in both(np.r_[back, rim(.1960, .412), [(.436, 3.9), (.432, 3.0), (.395, 2.5)]]): out.append(cut(k, P, .0009, W, "calf", 1, lift=.0007, open_=lambda a, t: edge(a, t) | (np.abs(a) > .386)))
    h = line(HEEL1); m = line(SEAM1); out.append(cut(k, np.r_[h[::-1], m, flip(m) + [1, 0], (flip(h[::-1]) + [1, 0])], .0012, C, "calf", 1, lift=.0009, open_=lambda a, t: t < .12))
    tb = line([(.4285, 3.42), (.4225, 3.72), (.4180, 4.08), (.4150, 5.05)]); r = rim(.4150, .5, 40); out.append(cut(k, np.r_[tb, r, flip(r) + [1, 0], flip(tb) + [1, 0], (flip(m)[:-1] + [1, 0])[::-1][1:], m[::-1][1:]], .0013, C, "calf", 1, lift=.0013, open_=lambda a, t: t > PchipInterpolator(OPEN1[:, 0], OPEN1[:, 1])(np.where(a > .5, 1 - a, a)) - .02))
    # round the toes
    t = line(*TOE1); out.append(cut(k, np.r_[t, inner(t)], .0012, C, "calf", 1, lift=.0009, open_=lambda a, t: t < .12))
    # the piece with the holes for the laces, in one round the front of the slit
    s0, s1 = line(STAY1[0]), line(STAY1[1]); st = np.r_[rim(.1700, .1900, 6), [(.1900, 7.35), (.1880, 6.90)], s0, s1]; sl2 = sl[sl[:, 1] > 5.0]; out.append(cut(k, np.r_[st, inner(st), rim(-.1700, -sl[-1, 0], 8), flip(sl2[::-1])[::1], [(0, 4.90)], sl2, rim(sl[-1, 0], .1700, 8)], .0011, W, "calf", 1, lift=.0014, open_=lambda a, t: edge(a, t), step=.0038))
    # the holes over the toes
    for i, y in enumerate(np.linspace(2.95, 4.05, 6)):
        n = 9 - i if i > 1 else 7 + i * 2
        for d in (np.arange(n) - (n - 1) / 2) * .0068: a = float(k.across([d], [y])[0]); p, n_ = k.at([a], [y])[0], k.normal([a], [y])[0]; out.append(dot(p + n_ * .00098, n_, .00075, 2, 6))
    # the tongue: a padded middle and two wings
    v = np.linspace(4.2, 9.55, 34); w = .0195 + .0055 * ss(6.5, 9., v); w = w * np.sqrt(np.clip(1 - np.clip((v - 9.05) / .52, 0, 1) ** 3, .30, 1)); wrap = lambda q: np.c_[np.where(q[:, 0] > .5, q[:, 0] - 1, q[:, 0]), q[:, 1]]; lr = lambda w, v: np.r_[wrap(np.c_[k.across(w, v), v]), wrap(np.c_[k.across(-w, v), v])[::-1]]
    v2 = np.linspace(4.2, 9.22, 34); w2 = np.interp(v2, [4.2, 5.5, 7.0, 8.06, 9.0, 9.22], [.0200, .0230, .0340, .0420, .0310, .0246]); out.append(cut(k, lr(w2, v2), .0014, W, "calf", 1, lift=-.0030, round_=.0009, step=.0055, fine=.0022)); out.append(cut(k, lr(w, v), .0030, 7, "mesh", 1, lift=-.0026, round_=.0018, step=.0050, fine=.0022))
    P, N = on(k, np.stack([np.stack([k.across(np.full(34, q) * w2, v2) for q in np.linspace(-1, 1, 9)], 1), np.broadcast_to(v2[:, None], (34, 9))], -1), -.0036); out.append(dress(sheet(P, -N, N=-N, ao=.7), C, "lining"))
    for sg in (1, -1): e = wrap(np.c_[k.across(sg * w2, v2), v2])[22:]; out.append(dress(tube(k.at(e[:, 0], e[:, 1]) + k.normal(e[:, 0], e[:, 1]) * -.0020, .0010, 5), C, "lining"))
    # the padded edge of the opening and the lining
    a = np.linspace(.095, .905, 150); q = np.where(a > .5, a - 1, a); t = opening(q); P, N = k.at(q, t), k.normal(q, t); r = .0008 + .0014 * ss(.095, .16, np.abs(q)) + .0016 * ss(.24, .36, np.abs(q)); out.append(dress(tube(P - N * (r * .55)[:, None], 0 * a + r, 8), C, "lining"))
    j = np.linspace(0, 1, 7); T_ = t[:, None] * (1 - j) + .2 * j; I, M = on(k, np.stack([np.broadcast_to(q[:, None], T_.shape), T_], -1), 0.); I = I - M * (.0032 + .0020 * bell(j, .18, .15))[None, :, None] * 1.; out.append(dress(sheet(I[::2], -M[::2], N=-M[::2], ao=np.tile(np.linspace(.62, .12, 7), 75)), C, "lining"))
    g_ = O[::5]; c = np.c_[footline(g_[:, 1]), g_[:, 1], g_[:, 2]]; out.append(dress(sheet(np.stack([g_ + [0, 0, .006], c + [0, 0, .006]], 1), [0, 0, 1.], True, ao=.15), C, "lining"))
    # laces: flat, crossed, and a straight one lowest
    ev = EYES1[::-1]; eye = lambda a, t, sg: a if sg > 0 else inner([(a, t)])[0, 0]; put = lambda a, t, h: k.at(a, t) + k.normal(a, t) * np.asarray(h)[..., None]
    for a, t in ev:
        for sg in (1, -1): b = eye(a, t, sg); p, n = k.at([b], [t])[0], k.normal([b], [t])[0]; out.append(dot(p + n * .0027, n, .0021, 4))
    q = np.linspace(-1, 1, 25)
    for i in range(len(ev)):
        for sg in ((1, -1) if i < len(ev) - 1 else (0,)):
            j = i + 1 if sg else i; b0, b1 = (ev[i], ev[j]); g0 = sg or 1; a = eye(*b0, g0) * (1 - q) / 2 + eye(*b1, -g0) * (1 + q) / 2; t = b0[1] + (b1[1] - b0[1]) * (q + 1) / 2 if sg else np.full(25, ev[0, 1]); h = .0052 + (.0012 * sg if sg else -.0004) * (1 - q ** 2) - .0030 * np.abs(q) ** 7 + .0016 * (1 - q ** 2); P = put(a, t, h); out.append(ribbon(P, k.normal(a, t), slot=6))
    if VERB: print([len(q['V']) for q in out])
    return glue(*out)
VERB = 0
def dot(p, n, r, slot, m=8):
    """a small dark hole"""
    e = unit(np.cross(n, [0, 1., .3])); g = np.cross(n, e); q = np.arange(m) * 2 * np.pi / m; V = p + np.r_[[np.zeros(3)], np.outer(np.cos(q) * r, e) + np.outer(np.sin(q) * r, g)]; T = np.array([(0, i + 1, (i + 1) % m + 1) for i in range(m)]); return dress(piece(V, T if np.cross(e, g) @ n > 0 else T[:, ::-1], N=np.tile(n, (m + 1, 1)), ao=.35), slot, "lining")
def socked(b, k, opening, room=.0068, top=.150, slot=3):
    """the shoe with a sock and a foot in it; slot = the place of the sock's colour in the palette"""
    A = np.repeat(np.linspace(-.5, .5, 240, endpoint=False), 26); T = np.tile(np.linspace(0, 1, 26), 240) * opening(A); return footed(b, anklet(top, (k.at(A, T), k.normal(A, T), k.at(A, opening(A))[:, 2], room), slot), getattr(k, "loose", ()))
def shoe1(): return socked(court(), skin1(), opening)
PIECES = [("shoe-court", shoe1, "leather", ["feet"], dict(pal=["c", "#e6ebef", "#a3a7ad", "sock", "#5d5a58", "#c4bca7", "#e8ebe8", "#dee1dc"]))]
