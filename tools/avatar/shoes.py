"""The two pairs of shoes. The upper comes from David's sculpted young man (cache/scan-clothes.npz), smoothed; sole, laces, tongue and padded edge are laid round it here.
The panels, stitches and small holes are drawn by the material `shoe` in shade.ts, from where on the shoe a pixel is, so they stay sharp.
tint: light, how far from the opening (3 cm = 1), 1 = the high canvas shoe (.25 = the padded edge of the low one), what it is: 0 upper, .25 tongue, .5 laces, .75 sock, 1 sole.
uv: on the upper and the tongue = along the foot from the toes to the heel, and across it; on the sole = round the edge (metres / .7) and up (0 = the ground, 1 = the upper edge)."""
from clothes import *
MID = np.array([.1300, 0.]); ANKLE = np.array([.110, .068])
def along_(q): return np.c_[(q[:, 1] + .13) / .27, .5 + (q[:, 0] - footline(q[:, 1])) / .2]
def outline(n=104):
    """the edge of the sole seen from above, for every angle round MID: a little outside the upper"""
    v, t, _ = RAW("upper"); r = Rays((v, t)); a = np.linspace(0, 2 * np.pi, n, endpoint=False); d = np.c_[np.sin(a), -np.cos(a), 0 * a]; R = np.max([.3 - np.minimum(r.dist(np.c_[MID + d[:, :2] * .3, np.full(n, z)], -d, .3), .3) for z in (.026, .029, .032, .035)], 0); R = np.maximum.reduce([np.roll(R, k) for k in (-1, 0, 1)])
    for _ in range(12): R = .25 * np.roll(R, 1) + .5 * R + .25 * np.roll(R, -1)
    return a, d[:, :2], R + .0016
def sole(high=False):
    """a cup sole: straight sides, a rounded lower edge that lifts a little at the toes, and an upper edge that goes in over the upper"""
    a, d, R = outline(); n = len(a); P = MID + d * R[:, None]; y = P[:, 1]; top = (.0275 if high else .0240) + .0030 * ss(-.05, -.125, y) + .0030 * ss(.02, .12, y); low = .0045 * ss(-.075, -.128, y) + .0015 * ss(.09, .126, y); pr = [(0., 0., 1), (.55, 0., 1), (.93, 0., 1), (-.0035, 0, 0), (-.0010, .0012, 0), (.0006, .0045, 0), (.0012, .35, 2), (.0008, .7, 2), (.0002, .93, 2), (-.0008, 1., 2), (-.0026, 1.005, 2), (-.0080, .95, 2)]
    out = []; h = []
    for o, k, m in pr: r = R * o if m == 1 else R + o; q = low + k if m < 2 else low + (top - low) * k; out.append(np.c_[MID + d * r[:, None], q]); h.append(np.clip((q - low) / (top - low), 0, 1) if o > -.0020 or m < 2 else np.ones(n))      # 1 all over the upper edge, so no stripe is drawn on it
    out = [np.r_[X, X[:1]] for X in out]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[P, P[:1]], axis=0), axis=1))]; k = len(pr); V = np.stack(out, 1).reshape(-1, 3); T = grid(n + 1, k); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); g = T[:, 0] % k == 6; T = T if (f[g][:, :2] * (V[T[g, 0]][:, :2] - MID)).sum() > 0 else T[:, ::-1]
    N_ = normals(V, T); N_[:k] = N_[-k:] = unit(N_[:k] + N_[-k:]); h = np.array([np.r_[q, q[:1]] for q in h]).T.ravel(); return piece(V, T, x=1., c=float(high), N=N_, uv=np.c_[np.repeat(s, k) / .7, h])
def upper(high=False):
    """the scanned upper, finer and calmer: the sculpted laces are smoothed away. The opening lies close round the leg, and the lower edge goes on down inside the sole"""
    u, t, n = RAW("upper"); u, t, n = finer(u, t, n, lambda q: np.ones(len(q), bool), .0080, 1); Ls = loops(t)[:2]; lo, op = sorted(Ls, key=lambda l: u[l, 2].mean()); E = edges_of(t); D = edgedist(u, t, op); B = edgedist(u, t, lo); instep = fall(np.abs(u[:, 0] - footline(u[:, 1])), .026, .040) * ss(-.100, -.080, u[:, 1]) * (u[:, 2] > .045); w = np.minimum(ss(0, .008, D), ss(0, .008, B)); u = lap(u, E, w * np.maximum(instep, .35), 40)
    P = u[op]; c = P.mean(0)      # the opening becomes a calm loop
    for _ in range(12): P = .25 * np.roll(P, 1, 0) + .5 * P + .25 * np.roll(P, -1, 0)
    e = P[:, :2] - ANKLE; a = np.arctan2(e[:, 0], -e[:, 1]) % (2 * np.pi); lr = legr(LEGA, .100); P = np.c_[ANKLE + e * ((np.interp(a, np.r_[LEGA, 2 * np.pi], np.r_[lr, lr[0]]) + (.0056 if high else .0072)) / np.linalg.norm(e, axis=1))[:, None], P[:, 2]]
    m = P - u[op]; k = cKDTree(u[op]).query(u)[1]; u = u + m[k] * fall(D, 0, .030)[:, None]; w2 = ss(0, .006, D) * fall(D, .02, .05) * ss(0, .008, B); u = lap(u, E, w2, 20)
    e = u[:, :2] - MID; a, _, R = outline(); r = np.linalg.norm(e, axis=1); R = np.interp(np.arctan2(e[:, 0], -e[:, 1]) % (2 * np.pi), np.r_[a, 2 * np.pi], np.r_[R, R[0]]) - .0030; k = ss(.040, .032, u[:, 2]); u[:, :2] = MID + e * (1 - k + k * np.minimum(1, R / r))[:, None]      # it stays inside the sole's edge
    n = unit(normals(u, t)); k = len(u); q = np.arange(len(lo)); m = np.roll(q, -1); low = np.c_[MID + (u[lo][:, :2] - MID) * .985, np.full(len(lo), .014)]
    u, t, n = np.r_[u, low], np.r_[t, np.c_[lo[m], lo[q], k + q], np.c_[lo[m], k + q, k + m]], np.r_[n, n[lo]]; return u, t, n, op, np.r_[D, D[lo]]
def tape(P, N_, w=.0056, h=.0023, x=.5, c=0.):
    """a flat lace along the points P; N_ = which way its flat side looks"""
    P = np.asarray(P, float); tg = unit(np.gradient(P, axis=0)); N_ = np.broadcast_to(np.asarray(N_, float), P.shape); N_ = unit(N_ - tg * (N_ * tg).sum(1)[:, None]); B = np.cross(tg, N_); a = np.linspace(0, 2 * np.pi, 8, endpoint=False) + np.pi / 8; q = lambda v: np.sign(v) * np.abs(v) ** .8; V = (P[:, None] + B[:, None] * (q(np.cos(a)) * w / 2)[None, :, None] + N_[:, None] * (q(np.sin(a)) * h / 2)[None, :, None]).reshape(-1, 3); T = grid(len(P), 8)
    i = np.arange(len(P) - 1); T = np.r_[T, np.c_[i * 8 + 7, (i + 1) * 8 + 7, (i + 1) * 8], np.c_[i * 8 + 7, (i + 1) * 8, i * 8]]; e = len(V); V = np.r_[V, P[[0, -1]]]; m = (len(P) - 1) * 8; T = np.r_[T, [(e, (j + 1) % 8, j) for j in range(8)], [(e + 1, m + j, m + (j + 1) % 8) for j in range(8)]]; k = len(i) * 14; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f[:k] * (V[T[:k, 0]] - P[T[:k, 0] // 8])).sum() > 0 else T[:, ::-1]; return piece(V, T, c=c, x=x)
ROWS = [(-.066 + .0165 * i, .0205 - .0006 * i) for i in range(5)]       # the pairs of holes: how far along the foot, how far to each side (shade.ts knows them too)
def bars(u, t, high):
    """straight laces from hole to hole"""
    r = Rays((u, t)); out = []; k = np.linspace(-1, 1, 13)
    for y0, w in ROWS: y = y0 + .0022 * k * k; p, n, _ = r.hit(np.c_[footline(y) + k * w, y, np.full(13, .30)], [0, 0, -1.]); n = unit(lap(n, np.c_[np.arange(12), np.arange(1, 13)], 1., 4)); p = lap(p, np.c_[np.arange(12), np.arange(1, 13)], np.r_[0, np.ones(11), 0], 6) + n * .0022; p[[0, -1]] -= n[[0, -1]] * .0034; out.append(tape(p, n, c=float(high)))
    return out
def bow(c, up, fwd, high, size=1.):
    """a small bow: two loops, two ends with tips and a knot. up = away from the shoe, fwd = towards the toes"""
    up, fwd = unit(up), unit(fwd); sd = np.cross(up, fwd); a = np.linspace(0, 1, 17); at = lambda x, y, z: c + (np.outer(x, sd) + np.outer(y, fwd) + np.outer(z, up)) * size; out = [tape(at(np.linspace(-.0050, .0050, 7), 0 * a[:7], .0030 + .0012 * np.cos(np.linspace(-1.4, 1.4, 7))), fwd * .2 + up, .0085, .0050, c=high)]
    for s in (1, -1): out.append(tape(at(s * (.003 + .0245 * np.sin(np.pi * a) ** .85), .0055 * np.sin(2 * np.pi * a) + .003 * np.sin(np.pi * a), .0022 + .0085 * np.sin(np.pi * a) - .0022 * a), up + fwd * .35, .0050, .0021, c=high)); e = at(s * (.003 + .0185 * a + .002 * np.sin(np.pi * a)), .003 + .0215 * a, .0022 + .0050 * np.sin(np.pi * a) - .0052 * a); out += [tape(e, up, .0046, .0020, c=high), tube(np.r_[[e[-1] - (e[-1] - e[-2]) * .5], [e[-1] + unit(e[-1] - e[-3]) * .0075 * size]], .0017, 7, c=high, x=.5)]
    return out
def tongue(u, t, high, top=.128):
    """the padded tongue: from under the laces up in front of the leg"""
    r = Rays((u, t)); y = np.linspace(-.022, .016, 9); p = r.hit(np.c_[footline(y), y, np.full(9, .3)], [0, 0, -1.])[0]; p[:, 2] += np.linspace(-.003, .0030, 9); e = np.array([[.1165, .0225, .1040], [.1140, .0215, .1130], [.1130, .0200, .1210], [.1125, .0180, top]]); M = resampled(np.r_[p, e], 40)
    for _ in range(4): M[1:-1] = .25 * M[:-2] + .5 * M[1:-1] + .25 * M[2:]
    g = unit(np.gradient(M, axis=0)); n = unit(np.cross([1., 0, 0], g)); n = n * np.sign(-n[:, 1:2] + 1e-9); k = np.linspace(-1, 1, 15); q = np.r_[np.linspace(0, .80, 14), 1 - .20 * np.cos(np.linspace(0, np.pi / 2, 9))[1:]]; M, n = (np.c_[tuple(np.interp(q, np.linspace(0, 1, 40), F_[:, j]) for j in range(3))] for F_ in (M, unit(n))); W = (.0190 + .0035 * q) * (.42 + .58 * (1 - np.clip((q - .80) / .20, 0, 1) ** 2.4) ** (1 / 2.4)); th = .0042 * ss(.35, .7, q) + .0010; X = np.array([1., 0, 0]); F = [M[:, None] + X * (W[:, None] * k)[..., None] + n[:, None] * (s_ * th[:, None] * np.sqrt(np.clip(1 - np.abs(k) ** 6, 0, 1)) )[..., None] - (n * [1, 1, 0])[:, None] * (.010 * (k * W[:, None] / .0225) ** 2 * ss(.4, .8, q)[:, None])[..., None] for s_ in (1, -.6)]
    out = []
    for s_, f in zip((1, -1), F): V = f.reshape(-1, 3); T = grid(22, 15); m = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (m * n[T[:, 0] // 15]).sum() * s_ > 0 else T[:, ::-1]; out.append(piece(V, T, c=float(high), x=.25, uv=np.c_[np.repeat(q, 15), np.tile(k * .5 + .5, 22)], ao=1 if s_ > 0 else .5))
    cap = np.stack([F[0][-1], F[1][-1]], 1).reshape(-1, 3); T = grid(15, 2); m = np.cross(cap[T[:, 1]] - cap[T[:, 0]], cap[T[:, 2]] - cap[T[:, 0]]); T = T if m[:, 2].sum() > 0 else T[:, ::-1]; out.append(piece(cap, T, c=float(high), x=.25, uv=np.c_[np.ones(30), np.repeat(k * .5 + .5, 2)])); return glue(*out)
def lip(P, r, out=0., seg=9):
    """a padded roll round an opening. Its third colour is .25, so no panel or stitch is drawn over it"""
    n = len(P); c = P.mean(0); d = P - c; d[:, 2] = 0; d = unit(d); a = np.linspace(0, 2 * np.pi, seg, endpoint=False); V = np.stack([P + d * (out + r * np.cos(b)) + [0, 0, 1.] * (np.full((n, 1), r * 1.15 * np.sin(b))) for b in a], 1).reshape(-1, 3); i, j = (q.ravel() for q in np.meshgrid(np.arange(n), np.arange(seg), indexing="ij")); q = lambda i, j: i % n * seg + j % seg; T = np.r_[np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); o = V[T[:, 0]] - (P + d * out)[T[:, 0] // seg]; T = T if (f * o).sum() > 0 else T[:, ::-1]; return piece(V, T, c=.25, uv=along_(V))
def sneaker():
    """the low shoe: a leather trainer"""
    u, t, n, op, D = upper(); P = turned(around(u[op], 72, 6), [0, 0, 1]); body = piece(u, t, N=n, b=np.minimum(D, .03) / .03, uv=along_(u), ao=np.where(u[:, 2] < .042, 1.70, 1.)); c = np.array([footline(.006), .006, 0]); p, m, _ = Rays((u, t)).hit([[c[0], .006, .3]], [0, 0, -1.]); m = unit(m[0] + [0, -.3, 0]); left = glue(sole(), body, lip(P, .0043, -.0030), *bars(u, t, False), *bow(p[0] + m * .0020, m, unit(np.cross([1., 0, 0], m)) * -1, 0.))
    return parted(("shoe", mirrored(left)), ("sock", mirrored(sock())), ("tongue", mirrored(tongue(u, t, False))))
def hightop():
    """the high shoe: canvas, with a rubber toe cap and a shaft over the ankle"""
    u, t, n, op, D = upper(True); K = turned(around(u[op], 72, 3), [0, 0, 1]); e = K[:, :2] - ANKLE; a = np.arctan2(e[:, 0], -e[:, 1]); o = np.argsort(a % (2 * np.pi)); K, a = K[o], a[o] % (2 * np.pi); d = np.c_[np.sin(a), -np.cos(a), 0 * a]; topz = .1420 + .004 * np.cos(a) ** 2 - .003 * np.sin(a) ** 2; R = [K - d * .0016 - [0, 0, .006]]
    for q in np.linspace(0, 1, 13): z = K[:, 2] * (1 - q) + topz * q; r = np.interp(a, np.r_[LEGA, 2 * np.pi], np.r_[l_ := legr(LEGA, z.mean()), l_[0]]) + .0056 + .0012 * ss(.6, 1, q); r = np.linalg.norm(K[:, :2] - ANKLE, axis=1) * (1 - ss(0, .35, q)) + r * ss(0, .35, q); R.append(np.c_[ANKLE + d[:, :2] * r[:, None], z])
    E = R[-1]; R += [E + d * -.0012 + [0, 0, .0016], E - d * .0034 + [0, 0, .0010], E - d * .0050 - [0, 0, .010], E - d * .0050 - [0, 0, .030]]; m = len(R); shaft = rows_(R, c=1.); V = shaft["V"]; shaft["uv"] = along_(V); shaft["ao"] = np.tile(np.r_[np.ones(m - 3), .8, .4, .2], 72); h = np.repeat(topz, m) - V[:, 2]; shaft["c"][:, 0] = np.clip(np.where(h < 0, 0, h), 0, .03) / .03; r = Rays((V, shaft["T"])); k = np.linspace(-1, 1, 13); ls = []
    for z in (.104, .1175, .131): x = .1125 + k * .0175; p, nn, _ = r.hit(np.c_[x, np.full(13, -.10), z + .0015 * k * k], [0, 1., 0]); nn = unit(lap(nn, np.c_[np.arange(12), np.arange(1, 13)], 1., 4)); p = p + nn * .0018; p[[0, -1]] -= nn[[0, -1]] * .0030; ls.append(tape(p, nn, c=1.))
    p, nn, _ = r.hit([[.1125, -.10, .1375]], [0, 1., 0]); ls += bow(p[0] + nn[0] * .0022, nn[0], [0, 0, -1.], 1., .92)
    left = glue(sole(True), piece(u, t, N=n, b=1., c=1., uv=along_(u), ao=np.where(u[:, 2] < .042, 1.70, 1.)), *bars(u, t, True)); return parted(("shoe", mirrored(left)), ("shaft", mirrored(shaft)), ("bow", mirrored(glue(*ls))), ("sock", mirrored(sock(.178, .126))))
