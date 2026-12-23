"""The hairstyles: each gives (groups of locks, info). info: line = where the hair starts, scalp = how the drawn short hair under it grows, tie = points and triangles of the hair bands."""
from hair import *
FADED = dict(front=47, temple=54, side=101, nape=126, burn=112)
def long_(sk, body): return falling(sk, body, narrow=(.74, 1., .36), jitter=.06, loose=(66, 90, 270, 294)), dict(scalp=[0, .12])
def wavy(sk, body): return falling(sk, body, width=13, seed=6, length=1.09, wave=.020, freq=1.25, puff=1.25, narrow=(.70, 1., .20), jitter=.12, relief=.0105), dict(scalp=[0, .12])
def bob(sk, body): return falling(sk, body, width=12, seed=11, length=1.312, wave=.003, spread=.006, flip=-.030, puff=1.15, narrow=(.88, 1., .62), jitter=.03, loose=(60, 74, 284, 300), relief=.0075), dict(scalp=[0, .12])
def short(sk, body):
    """a side parting with a high, soft front over faded sides"""
    e = (52., 314.); k = dict(part=.42, back=(41, 62), edge=e, ends=((52, 60), (75, 76), (110, 78), (150, 86), (180, 90), (215, 86), (255, 78), (285, 73), (314, 63)), height=((52, .012), (80, .014), (130, .016), (180, .021), (230, .030), (270, .044), (314, .054)), stay=((52, .0015), (150, .002), (230, .004), (314, .007)), push=(0, -.10, .09), round_=26, wave=.003, top=.40)
    P = shortpath(sk, **k); G = [combed(P, *e, width=12, seed=8, relief=.0070, lift=.005, narrow=(.62, 1., .30), jitter=.07, drift=.5, tip=(.45, 1.25), n=26, vary=.5), combed(shortpath(sk, lay_=-.9, **k), e[0] + 10, e[1] - 12, width=17, seed=9, relief=.006, narrow=(.75, 1., .55), jitter=.05, tone=(0, .3), n=18), loose_locks(sk, P, (309, 299, 288, 270, 200), w=.009, h=.006, out=.007, cut=(.10, 1.), seed=4)]
    return G, dict(scalp=[-.03, .95], line=FADED)
def messy(sk, body):
    """a mop with a fringe, ruffled"""
    k = dict(crown=(172, 22), ends=((0, 73), (40, 80), (62, 92), (90, 95), (125, 112), (180, 120), (235, 112), (270, 95), (298, 92), (320, 80), (360, 73)), height=((0, .038), (60, .030), (120, .027), (180, .026), (240, .027), (300, .030), (360, .038)), stay=((0, .010), (90, .008), (180, .006), (270, .008), (360, .010)), twist=56, wave=.005)
    P = crownpath(sk, **k); G = [combed(P, 0, 360, width=13, seed=21, relief=.0100, lift=.011, narrow=(.42, 1., .07), jitter=.20, drift=1.1, vary=.5, flare=(-.003, .012), curl=False, tip=(.35, 1.1), n=26), combed(crownpath(sk, lay_=-.9, **k), 0, 360, width=15, seed=22, relief=.007, narrow=(.62, 1., .20), jitter=.10, tone=(0, .3), curl=False, n=18), loose_locks(sk, P, (8, 33, 62, 95, 140, 175, 215, 262, 300, 338), w=.0125, h=.0085, out=.012, cut=(.25, 1.), seed=7, bend=.030)]
    return G, dict(scalp=[-.02, .3], line=dict(front=49, temple=56, side=98, nape=127, burn=108))
def quiff(sk, body):
    """combed up from the forehead and back, short sides"""
    k = dict(side=62, lean=16, height=((-62, .006), (-46, .026), (-20, .052), (0, .058), (24, .050), (48, .022), (62, .005)), ends=((-62, 70), (0, 66), (62, 70)))
    P = sweptpath(sk, **k); G = [combed(P, -62, 62, width=11, seed=31, relief=.0080, lift=.007, narrow=(.60, 1., .22), jitter=.14, drift=.7, vary=.5, tip=(.45, 1.2), n=26, end=.55, flare=(0, .008)), combed(sweptpath(sk, lay_=-.9, **k), -54, 54, width=16, seed=32, relief=.006, narrow=(.75, 1., .5), tone=(0, .3), n=18), loose_locks(sk, P, (-30, -12, 6, 22, 38), w=.009, h=.0065, out=.008, cut=(.05, .95), seed=9)]
    return G, dict(scalp=[-.03, .95], line={**FADED, "front": 48})
def curtain(sk, body):
    """a middle parting, hair to the cheekbones and short at the back"""
    e = (48., 312.); k = dict(part=.03, back=(42, 60), edge=e, ends=((48, 86), (62, 98), (80, 100), (110, 106), (180, 116), (250, 106), (280, 100), (298, 98), (312, 86)), height=((48, .026), (90, .028), (180, .022), (270, .028), (312, .026)), stay=((48, .014), (90, .010), (180, .003), (270, .010), (312, .014)), push=(0, -.13, .17), round_=22, wave=.002, top=.45)
    P = shortpath(sk, **k); G = [combed(P, *e, width=12, seed=41, relief=.0080, lift=.006, narrow=(.62, 1., .20), jitter=.10, drift=.5, vary=.45, n=28, flare=(0, .010)), combed(shortpath(sk, lay_=-.9, **k), e[0] + 10, e[1] - 10, width=17, seed=42, relief=.006, narrow=(.75, 1., .5), tone=(0, .3), n=18), loose_locks(sk, P, (52, 66, 294, 308), w=.0095, h=.0065, out=.007, cut=(.10, 1.), seed=5)]
    return G, dict(scalp=[-.02, .4], line=dict(front=48, temple=55, side=100, nape=127, burn=108))
def crop(sk, body): return [], dict(scalp=[-.04, .50], line=dict(front=52, temple=58, side=100, nape=127, burn=110))
def tail(pts, R, seed, width=46, n=30, wave=.004, relief=.009, narrow=(.62, 1., .10), **k):
    A = curve_(pts, 40); t = np.linspace(0, 1, 40); p, nrm = bundle(A, np.interp(t, *zip(*R)), wave=wave); return combed(p, 0, 360, width=width, seed=seed, relief=relief, lift=.003, narrow=narrow, jitter=.14, drift=.4, curl=False, normal=nrm, end=.5, n=n, **k)
def pulled(sk, tie, seed, **k):
    G = combed(gatherpath(sk, tie, **k), 0, 360, width=15, seed=seed, relief=.0055, lift=.002, narrow=(1, 1.1, 1), jitter=0, drift=0, vary=.5, curl=False, tip=(1.5, 2.), n=22, tone=(.2, .7)); c = sk.at(direction(*tie)[None], np.array([.020]))[0]; return G, c, unit(c - C)
def wisps(sk, ps=(63, 297), th0=60, th1=112, **k):
    """a few thin locks in front of the ears"""
    P = []
    for p in ps: t = np.linspace(0, 1, 18)[:, None]; d = slerp(direction(p, th0)[None], direction(p + (6 if p > 180 else -6), th1)[None], t); P.append(sk.at(d, .004 + .012 * np.sin(np.pi * t[:, 0] * .9) + .004 * t[:, 0]))
    P = np.array(P); s = np.linspace(0, 1, 18)[None]; return locks(P, .0085 * ss(-.1, .3, s) * (1 - .93 * ss(.5, 1, s)), .0050 * (1 - .8 * ss(.6, 1, s)) * np.ones((len(P), 1)), tone=.6)
def pony(sk, body):
    tie = (180, 50); g, c, o = pulled(sk, tie, 51); o = unit(o + [0, .3, .25]); q = c + o * .012; T = tail([q - o * .012, q + o * .030, q + [0, .070, .000], q + [0, .105, -.085], q + [.004, .100, -.215], q + [.010, .092, -.330], q + [.004, .080, -.420]], [(0, .015), (.08, .021), (.26, .038), (.55, .040), (.80, .026), (1, .006)], 52); return [g, T, wisps(sk)], dict(scalp=[0, .10], tie=ring(q - o * .004, o, .0165, .0062))
def bun(sk, body):
    tie = (180, 40); g, c, o = pulled(sk, tie, 61); o = unit(o + [0, .1, .1]); q = c + o * .034; p, nrm = ball(q, .046, o); B = combed(p, 0, 360, width=52, seed=62, relief=.0095, lift=.003, narrow=(1, 1.1, 1), jitter=0, drift=.0, curl=False, normal=nrm, end=.8, tip=(.5, 1.6), n=30); return [g, B, wisps(sk)], dict(scalp=[0, .10], tie=ring(c + o * .000, o, .030, .0065))
def braids(sk, body):
    tie = (117, 112); P = halvespath(sk, tie); g = combed(P, 0, 360, width=17, seed=71, relief=.0060, lift=.002, narrow=(1, 1.1, 1), jitter=0, drift=0, vary=.45, curl=False, split=(180,), tip=(1.5, 2.), n=24, tone=(.2, .7)); G = [g]; ties = []
    for s in (1, -1):
        c = sk.at(direction(tie[0] * s, tie[1])[None], np.array([.016]))[0]; A = np.array([c + [0, 0, .008], c + [.014 * s, -.004, -.026], c + [.022 * s, -.030, -.085], [.112 * s, -.066, 1.205], [.110 * s, -.082, 1.130], [.108 * s, -.086, 1.062]]); r = np.interp(np.linspace(0, 1, 54), [0, .12, .5, 1], [.0135, .0185, .0180, .0125]); b, n_, w = braid(A, r, turns=8); G.append(locks(b, w, w * .80, n_, K=9, tone=[.35, .55, .7], tip=(.6, 1.6)))
        e, d = A[-1], unit(A[-1] - A[-2]); G.append(tail([e, e + d * .020, e + d * .045, e + d * .072], [(0, .0085), (.35, .0135), (.7, .010), (1, .002)], 73 + s, width=72, n=12, wave=0, relief=.005, narrow=(.4, 1, .2))); ties += [ring(e, d, .0105, .0048, 22, 7), ring(c + [.006 * s, 0, -.006], unit([.35 * s, -.1, -1]), .0130, .0050, 22, 7)]
    V = np.concatenate([t[0] for t in ties]); k = np.cumsum([0] + [len(t[0]) for t in ties]); return G + [wisps(sk, th1=104)], dict(scalp=[0, .10], tie=(V, np.concatenate([t[1] + a for t, a in zip(ties, k)])))
def corkscrews(path, ps, seed, amp=.0125, turns=(7, 9), w=.0125, h=.0085, n=50, grow=(.10, .42), lay_=0., tone=(.1, .9), K=7, cut=1.):
    """locks that fall in ringlets along the calm paths"""
    r = np.random.default_rng(seed); ps = np.asarray(ps, float) + r.uniform(-3, 3, len(ps)); P = np.concatenate([path(np.array([p]), p) for p in ps]); m, k = P.shape[:2]; t = np.linspace(0, 1, n); u = t[None] * (1 - r.uniform(0, .14, (m, 1))) * cut; P = np.stack([map_coordinates(P[..., c], [np.repeat(np.arange(m)[:, None], n, 1), u * (k - 1)], order=1, mode="nearest") for c in range(3)], -1)
    N = hullnormal(P); tg, B, N = frame(P, N); f = r.uniform(0, 6.28, (m, 1)) + np.where(r.uniform(size=(m, 1)) < .5, -1, 1) * 2 * np.pi * r.uniform(*turns, (m, 1)) * t; A = amp * r.uniform(.8, 1.2, (m, 1)) * ss(*grow, t) * (1 - .45 * ss(.75, 1, t)); Q = P + N * (A * (1 + np.cos(f)) + .006 * lay_)[..., None] + B * (A * np.sin(f))[..., None]
    M = unit(N * np.cos(f)[..., None] + B * np.sin(f)[..., None] + N * (1.4 * (1 - ss(*grow, t)))[..., None]); s = t[None]; return locks(Q, w * r.uniform(.85, 1.2, (m, 1)) * (.55 + .45 * ss(0, .2, s)) * (1 - .85 * ss(.82, 1, s)), h * (.6 + .4 * ss(0, .2, s)) * (1 - .8 * ss(.85, 1, s)), M, K=K, tone=r.uniform(*tone, m), tip=(.3, 1.2), rng=r)
def curly(sk, body):
    P = fallpath(sk, body, length=1.225, wave=.0, puff=1.35, spread=.012, edge=(58, 302), part=.18); I = fallpath(sk, body, length=1.250, wave=.0, puff=.75, spread=.004, edge=(58, 302), part=.18)
    return [corkscrews(P, np.linspace(60, 300, 31), 81), corkscrews(I, np.linspace(66, 294, 25), 82, tone=(0, .4), n=44, turns=(6, 8), w=.0135), combed(fallpath(sk, body, length=1.45, puff=.95, edge=(58, 302), part=.18), 58, 302, width=13, seed=83, relief=.007, narrow=(.75, 1, .5), n=20)], dict(scalp=[0, .12])
def puffs(sk, d, R, out, seed, dome=.75, rings=7, segs=14, spiral=1.6):
    """tight curls: many small rounded coils side by side, each wound round its own middle; d = their directions, R = radius, out = how far from the skull"""
    r = np.random.default_rng(seed); m = len(d); R = np.broadcast_to(R, m) * r.uniform(.82, 1.2, m); c = sk.at(d, np.broadcast_to(out, m) * r.uniform(.90, 1.10, m)); n = unit(d + r.normal(0, .16, d.shape)); e1 = unit(np.cross(n, r.normal(size=d.shape))); e2 = np.cross(n, e1); s = np.where(r.uniform(size=m) < .5, -1, 1)
    q, a = np.linspace(.04, 1, rings), np.linspace(0, 2 * np.pi, segs + 1); Q, A = np.meshgrid(q, a, indexing="ij"); V, U, L = [], [], []
    for i in range(m):
        ridge = np.cos(2 * np.pi * spiral * Q - s[i] * A) * .13 * np.sin(np.pi * Q) ** .5; h = np.sqrt(np.maximum(1 - Q ** 2 * .98, 0)) * dome * 1.25 + ridge - .35 * dome; ro = Q * (1 + .10 * np.sin(A * 3 + i)); V.append(c[i] + R[i] * ((e1[i] * np.cos(A)[..., None] + e2[i] * np.sin(A)[..., None]) * ro[..., None] + n[i] * h[..., None])); L.append((-e1[i] * np.sin(A)[..., None] + e2[i] * np.cos(A)[..., None]) * s[i]); U.append(np.stack([(Q * spiral * 2 - s[i] * A / np.pi) * .9 + i * 3.7, A * Q * R[i] + i], -1))
    i, j = (x.ravel() for x in np.meshgrid(np.arange(rings - 1), np.arange(segs), indexing="ij")); f = lambda i, j: i * (segs + 1) + j; T0 = np.concatenate([np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1)], np.c_[f(i, j), f(i + 1, j + 1), f(i, j + 1)]]); k = rings * (segs + 1); V, U, L = (np.array(x).reshape(m * k, -1) for x in (V, U, L)); T = (T0[None] + np.arange(m)[:, None, None] * k).reshape(-1, 3)
    N = normals(V, T); ok = np.repeat(np.sign([(N[i * k:(i + 1) * k] @ n[i]).sum() for i in range(m)]), k); N = N * ok[:, None]; flip = ok[T[:, 0]] < 0; T[flip] = T[flip][:, ::-1]; seed_ = np.repeat(r.uniform(0, 1, m), k); return dict(V=V, T=T, N=N, L=L, U=U, tone=np.repeat(r.uniform(.2, .9, m), k), seed=seed_)
def dots(n, th1, seed=0, line=None, inset=3.):
    """evenly spread directions over the part of the head where hair grows, down to th1 at most"""
    i = np.arange(4 * n) + .5; th = np.degrees(np.arccos(1 - 2 * i / (4 * n))); az = (np.degrees(np.pi * (1 + 5 ** .5) * i) + 180) % 360 - 180; hl = hairline(az, 0 * az, **{**LINE, **(line or {})}) * 30 - inset; m = th < np.minimum(hl, th1(np.abs(az)) if callable(th1) else th1); return direction(az[m], th[m]), az[m], th[m]
def afro(sk, body):
    d, az, th = dots(118, 124, line=dict(front=45, temple=52, burn=96)); out = .034 + .030 * ss(118, 70, th) * (1 - .30 * fall(np.abs(az), 10, 60) * ss(20, 60, th)); return [], dict(scalp=[0, .10], shine=.45, line=dict(front=45, temple=52, burn=98), puffs=[puffs(sk, d, .0285, out, 91), puffs(sk, d[::2], .036, out[::2] - .020, 92, rings=5, segs=10), *[puffs(sk, direction(a_, hairline(a_, 0 * a_, **{**LINE, "front": 45, "temple": 52, "burn": 96}) * 30 - up), r_, o_, sd, rings=6, segs=11) for a_, up, r_, o_, sd in ((np.arange(-99, 100, 9.), 3.5, .0165, .013, 93), (np.arange(-94, 95, 11.5), 11., .0230, .030, 94))]])
def fade(sk, body):
    top = lambda a: np.interp(a, [0, 40, 70, 120, 180], [60, 62, 60, 62, 64]); d, az, th = dots(170, top, line=dict(front=49, temple=57, burn=100), inset=1.); out = .014 + .020 * ss(66, 40, th) + .006 * fall(np.abs(az), 20, 60) * ss(10, 40, th); return [], dict(scalp=[-.03, .95], shine=.5, line=FADED, puffs=[puffs(sk, d, .0205, out, 95), puffs(sk, d[::2], .026, out[::2] - .012, 96, rings=5, segs=10)])

# ---------- the hijab: a soft cloth from the edge round the face, over the head, round the neck and out over the shoulders ----------
def hijab(sk, solid):
    """solid = the clothed upper body (points, triangles, normals) it lies on -> V, T, N, uv, light"""
    A, K = 120, 46; p = 360 * np.arange(A) / A; q = np.where(p > 180, 360 - p, p); sg = np.where(p > 180, -1., 1.); rng = np.random.default_rng(5)
    az = sg * np.interp(q, [0, 20, 45, 70, 90, 115, 140, 160, 180], [0, 24, 46, 57, 60, 58, 44, 24, 0]); th = np.interp(q, [0, 20, 45, 70, 90, 115, 140, 160, 180], [49, 50, 57, 75, 92, 116, 136, 146, 149]); e = sk.at(direction(az, th), .0045 + .003 * ss(100, 150, q))
    al = np.radians(180 - q) * sg; nr = np.c_[.094 * np.sin(al), .034 - np.where(np.cos(al) > 0, .098, .090) * np.cos(al), 1.268 + .012 * -np.cos(al)]; mid = np.c_[np.interp(q, [0, 90, 180], [.150, .172, .142]) * np.sin(al), .030 - np.where(np.cos(al) > 0, .132, .116) * np.cos(al), np.interp(q, [0, 45, 90, 135, 180], [1.205, 1.232, 1.250, 1.232, 1.205])]
    hem = np.c_[.238 * np.sin(al), .026 - np.where(np.cos(al) > 0, .160, .136) * np.cos(al), np.interp(q, [0, 45, 90, 130, 180], [1.095, 1.125, 1.165, 1.110, 1.030])]; P = []
    for i in range(A):
        a, g = unit(e[i] - C), unit(nr[i] - C); m = 26; t = np.linspace(0, 1, m)[:, None]; over = np.interp(q[i], [0, 30, 60, 90, 120, 150], [180, 158, 132, 108, 92, 60]) * sg[i], np.interp(q[i], [0, 30, 60, 90, 120, 150], [62, 74, 92, 108, 128, 145]); v_ = direction(*over); d = unit(np.where(t < .62, slerp(a[None], v_[None], np.minimum(t / .62, 1)), slerp(v_[None], g[None], np.clip((t - .62) / .38, 0, 1)))) if q[i] < 150 else unit(a * (1 - t) + g * t); r0, r1 = np.linalg.norm(e[i] - C), np.linalg.norm(nr[i] - C); hull = sk.r(d) + .0065 + .0100 * np.sin(np.pi * t[:, 0]) ** .7; k = ss(.72, 1, t[:, 0]); low = np.clip(q[i] - 110, 0, 40) / 40; w = np.maximum(k, low); R = hull * (1 - w) + (r0 + (r1 - r0) * t[:, 0]) * w; R[0] = r0
        c_ = curve_([nr[i], mid[i], hem[i]], 22); P.append(np.r_[C + d * R[:, None], c_[1:]])
    P = np.array(P); P = resample(smoothpath(P, 3), K, bend=.03); t = np.linspace(0, 1, K)[None]; ang = np.radians(p)[:, None]
    lap_ = lambda X, n, w=1.: [X := X + (w * (.25 * (np.roll(X, 1, 0) + np.roll(X, -1, 0)) + .25 * np.concatenate([X[:, :1], X[:, :-1]], 1) + .25 * np.concatenate([X[:, 1:], X[:, -1:]], 1) - X)) for _ in range(n)][-1]
    w_ = (ss(.0, .10, t) * np.ones((A, 1)))[..., None]; P = lap_(P, 8, w_ * ss(1, .94, t)[..., None]); N = lambda X: normals(X.reshape(-1, 3), T).reshape(X.shape); i, j = (x.ravel() for x in np.meshgrid(np.arange(A), np.arange(K - 1), indexing="ij")); f = lambda i, j: i % A * K + j; T = np.concatenate([np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1)], np.c_[f(i, j), f(i + 1, j + 1), f(i, j + 1)]]); n0 = normals(P.reshape(-1, 3), T); T = T if (n0 * (P.reshape(-1, 3) - np.array([0, .03, 1.45]))).sum() > 0 else T[:, ::-1]
    # it lies on the clothes, then the folds: they run round the neck and fall in soft waves over the chest
    tr = (cKDTree(solid[0]), solid[0], solid[2]); low = P[..., 2] < 1.33
    for _ in range(3): Z = out_of(tr, P, .0125); P = np.where(low[..., None], Z, P); P = lap_(P, 2, w_ * low[..., None] * .8)
    s = np.arange(K)[None] / (K - 1); zt = P[..., 2]; neck = np.exp(-((zt - 1.258) / .050) ** 2) * (zt < 1.40); chest = ss(1.245, 1.12, zt); fr = .5 + .5 * np.cos(np.radians(180 - q))[:, None]
    fold_ = neck * (.0085 * np.sin(zt * 190 + 1.1 * np.sin(ang * 2 + .6) + 2.2 * fr) + .0042 * np.sin(zt * 330 + 1.7 * np.sin(ang * 3 + 2))) + chest * (.0095 * np.sin(ang * 9 + 5 * zt + .8 * np.sin(ang * 4)) + .0035 * np.sin(ang * 17 + 1.3)) * ss(1, .7, 0 * s + .7) + .0026 * np.sin(ang * 5 + 26 * s) * ss(.1, .3, s) * (zt > 1.38) * fall(q, 60, 130)[:, None]
    P = P + N(P) * fold_[..., None]; Z = out_of(tr, P, .0085); P = np.where(low[..., None], Z, P); P = lap_(P, 1, w_ * .6); Z = out_of(tr, P, .0060 + .0065 * ss(.03, .07, P[..., 1])); P = np.where(low[..., None], Z, P)
    # a folded edge round the face and along the hem
    n = N(P); ia = P[:, :1] - n[:, :1] * .0030 + unit(P[:, 1:2] - P[:, :1]) * .0010; ib = P[:, :1] - n[:, :1] * .0036 + unit(P[:, 1:2] - P[:, :1]) * .010; oa = P[:, -1:] - n[:, -1:] * .0026; ob = P[:, -1:] - n[:, -1:] * .0040 + unit(P[:, -2:-1] - P[:, -1:]) * .014; X = np.concatenate([ib, ia, P, oa, ob], 1); K2 = K + 4; i, j = (x.ravel() for x in np.meshgrid(np.arange(A), np.arange(K2 - 1), indexing="ij")); f = lambda i, j: i % A * K2 + j; T2 = np.concatenate([np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1)], np.c_[f(i, j), f(i + 1, j + 1), f(i, j + 1)]]); V = X.reshape(-1, 3); n0 = normals(V, T2); T2 = T2 if (n0 * (V - np.array([0, .03, 1.45]))).sum() > 0 else T2[:, ::-1]
    L = np.r_[0, 0, np.cumsum(np.r_[0, np.linalg.norm(np.diff(P, axis=1), axis=-1).mean(0)]), 9, 9]; hemd = np.r_[9, 9, (L[-3] - L[2:-2]), 0, 0]; uv = np.tile(np.c_[np.minimum(np.minimum(L, hemd), .06) / .06, np.ones(K2)], (A, 1)); return V, T2, normals(V, T2), uv
STYLES = dict(short=short, messy=messy, quiff=quiff, curtain=curtain, fade=fade, crop=crop, curly=curly, afro=afro, bob=bob, long=long_, wavy=wavy, pony=pony, braids=braids, bun=bun)
