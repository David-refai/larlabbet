"""The hairstyles: each gives (groups of locks, info). info: line = where the hair starts, scalp = how the drawn short hair under it grows, tuck = the short front hair is tucked in under a hat, tie = points and triangles of the hair bands."""
from hair import *
FADED = dict(front=47, temple=54, side=101, nape=126, burn=112)
def long_(sk, body): return falling(sk, body, width=16, puff=1.45, narrow=(.80, 1., .62), jitter=.05, relief=.0120, loose=(66, 90, 270, 294)), dict(scalp=[0, .12])
def wavy(sk, body): return falling(sk, body, width=15, seed=6, length=1.09, wave=.034, freq=1.4, puff=1.55, narrow=(.74, 1., .42), jitter=.10, relief=.0130), dict(scalp=[0, .12])
def fringe(sk, half=54., down=80., thick=.020, seed=1, wave=0., side=0., width=12., narrow=(.74, 1., .26), lay_=0.):
    """bangs: hair from the crown that falls over the forehead to the brows in soft pointed locks; half = how far round to each side, down = how low (degrees from the top), side = sweep to one side. The keys go round the head from 0 to 360, as crownpath reads them"""
    k = dict(crown=(176, 26), height=((0, thick), (90, thick * .7), (270, thick * .7), (360, thick)), stay=((0, .016), (90, .010), (270, .010), (360, .016)), twist=side, wave=wave, top=.42); low = lambda d: ((0, d), (half, d + 6), (90, d + 14), (270, d + 14), (360 - half, d + 6), (360, d))
    return [combed(crownpath(sk, ends=low(down + 2), lay_=lay_, **k), -half - side * .3, half - side * .3, width=width, seed=seed, relief=.0100, lift=.004, narrow=narrow, jitter=.06, drift=.4, vary=.4, curl=False, tip=(.4, 1.1), n=28),
            combed(crownpath(sk, ends=low(down - 1), lay_=-.8, **k), -half * .9 - side * .3, half * .9 - side * .3, width=width * 1.3, seed=seed + 1, relief=.007, narrow=(.84, 1., .42), jitter=.03, tone=(0, .3), curl=False, n=20)]
def bob(sk, body): return falling(sk, body, width=15, seed=11, length=1.312, wave=.003, spread=.006, flip=-.030, puff=1.45, narrow=(.88, 1., .70), jitter=.03, loose=(60, 74, 284, 300), relief=.0110) + fringe(sk, seed=12, side=10, down=80), dict(scalp=[0, .12])
def short(sk, body):
    """a side parting with a high, soft front over faded sides"""
    e = (52., 314.); k = dict(part=.42, back=(41, 62), edge=e, ends=((52, 60), (75, 76), (110, 78), (150, 86), (180, 90), (215, 86), (255, 78), (285, 73), (314, 63)), height=((52, .012), (80, .014), (130, .016), (180, .021), (230, .030), (270, .044), (314, .054)), stay=((52, .0015), (150, .002), (230, .004), (314, .007)), push=(0, -.10, .09), round_=26, wave=.003, top=.40)
    P = shortpath(sk, **k); G = [combed(P, *e, width=12, seed=8, relief=.0070, lift=.005, narrow=(.62, 1., .30), jitter=.07, drift=.5, tip=(.45, 1.25), n=26, vary=.5), combed(shortpath(sk, lay_=-.9, **k), e[0] + 10, e[1] - 12, width=17, seed=9, relief=.006, narrow=(.75, 1., .55), jitter=.05, tone=(0, .3), n=18), loose_locks(sk, P, (309, 299, 288, 270, 200), w=.009, h=.006, out=.007, cut=(.10, 1.), seed=4)]
    return G, dict(scalp=[-.03, .95], line=FADED, tuck=True)
def messy(sk, body):
    """a mop with a fringe, ruffled"""
    k = dict(crown=(172, 22), ends=((0, 73), (40, 80), (62, 92), (90, 95), (125, 112), (180, 120), (235, 112), (270, 95), (298, 92), (320, 80), (360, 73)), height=((0, .038), (60, .030), (120, .027), (180, .026), (240, .027), (300, .030), (360, .038)), stay=((0, .010), (90, .008), (180, .006), (270, .008), (360, .010)), twist=56, wave=.010)
    P = crownpath(sk, **k); G = [combed(P, 0, 360, width=16, seed=21, relief=.0135, lift=.011, narrow=(.55, 1., .30), jitter=.16, drift=1.3, vary=.45, flare=(-.002, .010), curl=False, tip=(.35, 1.1), n=26), combed(crownpath(sk, lay_=-.9, **k), 0, 360, width=15, seed=22, relief=.007, narrow=(.62, 1., .20), jitter=.10, tone=(0, .3), curl=False, n=18), loose_locks(sk, P, (14, 62, 140, 215, 300, 346), w=.0160, h=.0105, out=.011, cut=(.25, 1.), seed=7, bend=.024)]
    return G, dict(scalp=[-.02, .3], line=dict(front=49, temple=56, side=98, nape=127, burn=108), tuck=True)
def quiff(sk, body):
    """combed up from the forehead and back, short sides"""
    k = dict(side=62, lean=16, height=((-62, .006), (-46, .026), (-20, .052), (0, .058), (24, .050), (48, .022), (62, .005)), ends=((-62, 70), (0, 66), (62, 70)))
    P = sweptpath(sk, **k); G = [combed(P, -62, 62, width=11, seed=31, relief=.0080, lift=.007, narrow=(.60, 1., .22), jitter=.14, drift=.7, vary=.5, tip=(.45, 1.2), n=26, end=.55, flare=(0, .008)), combed(sweptpath(sk, lay_=-.9, **k), -54, 54, width=16, seed=32, relief=.006, narrow=(.75, 1., .5), tone=(0, .3), n=18), loose_locks(sk, P, (-30, -12, 6, 22, 38), w=.009, h=.0065, out=.008, cut=(.05, .95), seed=9)]
    return G, dict(scalp=[-.03, .95], line={**FADED, "front": 48}, tuck=True)
def curtain(sk, body):
    """a middle parting, hair to the cheekbones and short at the back"""
    e = (48., 312.); k = dict(part=.03, back=(42, 60), edge=e, ends=((48, 86), (62, 98), (80, 100), (110, 106), (180, 116), (250, 106), (280, 100), (298, 98), (312, 86)), height=((48, .026), (90, .028), (180, .022), (270, .028), (312, .026)), stay=((48, .014), (90, .010), (180, .003), (270, .010), (312, .014)), push=(0, -.13, .17), round_=22, wave=.002, top=.45)
    P = shortpath(sk, **k); G = [combed(P, *e, width=12, seed=41, relief=.0080, lift=.006, narrow=(.62, 1., .20), jitter=.10, drift=.5, vary=.45, n=28, flare=(0, .010)), combed(shortpath(sk, lay_=-.9, **k), e[0] + 10, e[1] - 10, width=17, seed=42, relief=.006, narrow=(.75, 1., .5), tone=(0, .3), n=18), loose_locks(sk, P, (52, 66, 294, 308), w=.0095, h=.0065, out=.007, cut=(.10, 1.), seed=5)]
    return G, dict(scalp=[-.02, .4], line=dict(front=48, temple=55, side=100, nape=127, burn=108), tuck=True)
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
    tie = (180, 44); g, c, o = pulled(sk, tie, 51, thick=.016); o = unit(o + [0, .3, .25]); q = c + o * .012; T = tail([q - o * .012, q + o * .030, q + [0, .070, .000], q + [0, .105, -.085], q + [.004, .100, -.215], q + [.010, .092, -.330], q + [.004, .080, -.420]], [(0, .018), (.08, .027), (.26, .050), (.55, .052), (.80, .036), (1, .012)], 52, width=40, relief=.012, narrow=(.62, 1., .35)); return [g, T, wisps(sk)], dict(scalp=[0, .10], tie=ring(q - o * .004, o, .0165, .0062), tail=.030)
def bun(sk, body):
    tie = (180, 40); g, c, o = pulled(sk, tie, 61); o = unit(o + [0, .1, .1]); q = c + o * .040; p, nrm = ball(q, .054, o); B = combed(p, 0, 360, width=52, seed=62, relief=.0095, lift=.003, narrow=(1, 1.1, 1), jitter=0, drift=.0, curl=False, normal=nrm, end=.8, tip=(.5, 1.6), n=30); return [g, B, wisps(sk)], dict(scalp=[0, .10], tie=ring(c + o * .000, o, .034, .0068))
def braids(sk, body):
    tie = (117, 112); P = halvespath(sk, tie); g = combed(P, 0, 360, width=17, seed=71, relief=.0060, lift=.002, narrow=(1, 1.1, 1), jitter=0, drift=0, vary=.45, curl=False, split=(180,), tip=(1.5, 2.), n=24, tone=(.2, .7)); G = [g]; ties = []
    for s in (1, -1):
        c = sk.at(direction(tie[0] * s, tie[1])[None], np.array([.016]))[0]; A = np.array([c + [0, 0, .008], c + [.014 * s, -.004, -.026], c + [.022 * s, -.030, -.085], [.112 * s, -.066, 1.205], [.110 * s, -.082, 1.130], [.108 * s, -.086, 1.062]]); r = np.interp(np.linspace(0, 1, 54), [0, .12, .5, 1], [.0160, .0225, .0220, .0160]); b, n_, w = braid(A, r, turns=8); G.append(locks(b, w, w * .80, n_, K=9, tone=[.35, .55, .7], tip=(.6, 1.6)))
        e, d = A[-1], unit(A[-1] - A[-2]); G.append(tail([e, e + d * .020, e + d * .045, e + d * .072], [(0, .0085), (.35, .0135), (.7, .010), (1, .002)], 73 + s, width=72, n=12, wave=0, relief=.005, narrow=(.4, 1, .2))); ties += [ring(e, d, .0105, .0048, 22, 7), ring(c + [.006 * s, 0, -.006], unit([.35 * s, -.1, -1]), .0130, .0050, 22, 7)]
    V = np.concatenate([t[0] for t in ties]); k = np.cumsum([0] + [len(t[0]) for t in ties]); return G + [wisps(sk, th1=104)], dict(scalp=[0, .10], tie=(V, np.concatenate([t[1] + a for t, a in zip(ties, k)])))
def corkscrews(path, ps, seed, amp=.0125, turns=(7, 9), w=.0125, h=.0085, n=50, grow=(.10, .42), lay_=0., tone=(.1, .9), K=7, cut=1.):
    """locks that fall in ringlets along the calm paths"""
    r = np.random.default_rng(seed); ps = np.asarray(ps, float) + r.uniform(-3, 3, len(ps)); P = np.concatenate([path(np.array([p]), p) for p in ps]); m, k = P.shape[:2]; t = np.linspace(0, 1, n); u = t[None] * (1 - r.uniform(0, .14, (m, 1))) * cut; P = np.stack([map_coordinates(P[..., c], [np.repeat(np.arange(m)[:, None], n, 1), u * (k - 1)], order=1, mode="nearest") for c in range(3)], -1)
    N = hullnormal(P); tg, B, N = frame(P, N); f = r.uniform(0, 6.28, (m, 1)) + np.where(r.uniform(size=(m, 1)) < .5, -1, 1) * 2 * np.pi * r.uniform(*turns, (m, 1)) * t; A = amp * r.uniform(.8, 1.2, (m, 1)) * ss(*grow, t) * (1 - .45 * ss(.75, 1, t)); Q = P + N * (A * (1 + np.cos(f)) + .006 * lay_)[..., None] + B * (A * np.sin(f))[..., None]
    M = unit(N * np.cos(f)[..., None] + B * np.sin(f)[..., None] + N * (1.4 * (1 - ss(*grow, t)))[..., None]); s = t[None]; return dict(locks(Q, w * r.uniform(.85, 1.2, (m, 1)) * (.55 + .45 * ss(0, .2, s)) * (1 - .85 * ss(.82, 1, s)), h * (.6 + .4 * ss(0, .2, s)) * (1 - .8 * ss(.85, 1, s)), M, K=K, tone=r.uniform(*tone, m), tip=(.3, 1.2), rng=r), inner=tone[1] <= .4)
def curly(sk, body):
    P = fallpath(sk, body, length=1.225, wave=.0, puff=1.75, spread=.012, edge=(58, 302), part=.18); I = fallpath(sk, body, length=1.250, wave=.0, puff=.75, spread=.004, edge=(58, 302), part=.18)
    return [corkscrews(P, np.linspace(60, 300, 29), 81, amp=.0175, turns=(5, 6.5), w=.0165, h=.0115), corkscrews(I, np.linspace(66, 294, 23), 82, tone=(0, .4), n=44, turns=(4.5, 6), amp=.016, w=.017, h=.011), combed(fallpath(sk, body, length=1.45, puff=.95, edge=(58, 302), part=.18), 58, 302, width=13, seed=83, relief=.007, narrow=(.75, 1, .5), n=20)], dict(scalp=[0, .12])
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
    """a high top: dense small coils on top, the sides faded; a ring of coils keeps the edge closed"""
    top = lambda a: np.interp(a, [0, 40, 70, 120, 180], [60, 62, 60, 62, 64]); L_ = dict(front=49, temple=57, burn=100); d, az, th = dots(230, top, line=L_, inset=1.); out = .016 + .022 * ss(66, 40, th) + .006 * fall(np.abs(az), 20, 60) * ss(10, 40, th)
    ea = np.arange(-180, 180, 7.); eth = np.minimum(hairline(ea, 0 * ea, **{**LINE, **L_}) * 30 - 2.5, top(np.abs(ea)) - 1.5); edge = puffs(sk, direction(ea, eth), .0175, .012 + .010 * fall(np.abs(ea), 20, 60), 97, rings=6, segs=11)
    return [], dict(scalp=[-.03, .95], shine=.5, line=FADED, puffs=[puffs(sk, d, .0195, out, 95), puffs(sk, d[::2], .025, out[::2] - .012, 96, rings=5, segs=10), edge])
# ---------- styles added from David's sheet of 22 hairstyles (2026-12-23) ----------
def wavyfringe(sk, body):
    """long soft waves with bangs (sheet no. 20)"""
    return falling(sk, body, width=15, seed=16, length=1.14, wave=.030, freq=1.3, puff=1.55, narrow=(.74, 1., .42), jitter=.10, relief=.0130, part=.0) + fringe(sk, seed=17, down=80, half=58), dict(scalp=[0, .12])
def shoulder(sk, body):
    """loose waves that end at the shoulders, side parting (no. 19)"""
    return falling(sk, body, width=14, seed=26, length=1.255, wave=.020, freq=1.1, puff=1.5, part=.30, spread=.012, narrow=(.70, 1., .38), jitter=.12, relief=.0125), dict(scalp=[0, .12])
def bald(sk, body): return [], dict()
def sidefringe(sk, body):
    """short, with a soft fringe swept to one side (no. 16)"""
    k = dict(crown=(172, 22), ends=((0, 71), (40, 78), (62, 90), (90, 95), (125, 110), (180, 118), (235, 110), (270, 95), (298, 90), (320, 78), (360, 71)), height=((0, .034), (60, .028), (120, .024), (180, .022), (240, .024), (300, .028), (360, .034)), stay=((0, .010), (90, .006), (180, .004), (270, .006), (360, .010)), twist=115, wave=.004)
    P = crownpath(sk, **k); G = [combed(P, 0, 360, width=17, seed=121, relief=.0125, lift=.008, narrow=(.58, 1., .34), jitter=.10, drift=.8, vary=.4, flare=(0, .006), curl=False, tip=(.35, 1.1), n=26), combed(crownpath(sk, lay_=-.9, **k), 0, 360, width=18, seed=122, relief=.008, narrow=(.7, 1., .4), jitter=.06, tone=(0, .3), curl=False, n=18)]
    return G, dict(scalp=[-.02, .4], line=dict(front=49, temple=56, side=98, nape=127, burn=106), tuck=True)
def spiky(sk, body):
    """short textured spikes, combed up from the forehead and standing up a little (no. 11)"""
    k = dict(side=64, lean=10, height=((-64, .010), (-46, .036), (-20, .060), (0, .064), (24, .058), (48, .032), (64, .010)), ends=((-64, 76), (0, 74), (64, 76)), back=.9)
    P = sweptpath(sk, **k); G = [combed(P, -64, 64, width=10, seed=131, relief=.0110, lift=.012, narrow=(.30, 1., .10), jitter=.30, drift=1.2, vary=.55, tip=(.4, 1.2), n=26, end=.6, flare=(.004, .026)), combed(sweptpath(sk, lay_=-.9, **k), -56, 56, width=16, seed=132, relief=.006, narrow=(.75, 1., .5), tone=(0, .3), n=18),
        loose_locks(sk, P, (-40, -22, -6, 10, 26, 42), w=.011, h=.008, out=.016, cut=(.10, .90), seed=133, bend=.020)]
    return G, dict(scalp=[-.03, .95], line={**FADED, "front": 48}, tuck=True)
def spacebuns(sk, body):
    """a middle parting and a round bun on each side of the top (no. 15)"""
    G, ties = [], []
    for sg in (1, -1):
        tie = (58 * sg, 40); g, c, o = pulled(sk, tie, 141 + (sg > 0), thick=.012); o = unit(o + [0, .05, .25]); q = c + o * .036; p, nrm = ball(q, .046, o, turns=1.4); G += [g, combed(p, 0, 360, width=52, seed=143 + (sg > 0), relief=.0100, lift=.003, narrow=(1, 1.1, 1), jitter=0, drift=0, curl=False, normal=nrm, end=.8, tip=(.5, 1.6), n=30)]; ties.append(ring(c, o, .028, .0060))
    V = np.concatenate([t[0] for t in ties]); return G + [wisps(sk)], dict(scalp=[0, .10], tie=(V, np.r_[ties[0][1], ties[1][1] + len(ties[0][0])]))
def sidebraid(sk, body):
    """long waves, and one braid from the temple that falls in front of the shoulder (no. 14)"""
    G = falling(sk, body, width=15, seed=151, length=1.11, wave=.026, freq=1.25, puff=1.5, part=.25, narrow=(.74, 1., .42), jitter=.10, relief=.0125)
    c = sk.at(direction(68, 74)[None], np.array([.020]))[0]; A = np.array([c, c + [.016, -.016, -.040], [.118, -.092, 1.385], [.128, -.104, 1.300], [.130, -.112, 1.215], [.124, -.112, 1.130]]); r = np.interp(np.linspace(0, 1, 54), [0, .12, .5, 1], [.0120, .0175, .0175, .0130]); b, n_, w = braid(A, r, turns=8)
    e, d = A[-1], unit(A[-1] - A[-2]); G += [locks(b, w, w * .80, n_, K=9, tone=[.35, .55, .7], tip=(.6, 1.6)), tail([e, e + d * .020, e + d * .045, e + d * .072], [(0, .0085), (.35, .0135), (.7, .010), (1, .002)], 153, width=72, n=12, wave=0, relief=.005, narrow=(.4, 1, .2))]
    return G, dict(scalp=[0, .12], tie=ring(e, d, .0100, .0046, 22, 7))
def twists(sk, body):
    """short coily twists that fall to the chin (no. 18)"""
    P = fallpath(sk, body, length=1.36, wave=.0, puff=1.9, spread=.020, edge=(56, 304), part=.0); I = fallpath(sk, body, length=1.38, wave=.0, puff=1.1, spread=.008, edge=(60, 300), part=.0)
    cr = crownpath(sk, crown=(180, 20), ends=((0, 64), (180, 100), (360, 64)), height=((0, .030), (360, .030)), stay=((0, .02), (360, .02)))
    return [corkscrews(P, np.linspace(58, 302, 30), 161, amp=.0080, turns=(9, 12), w=.0120, h=.0100, grow=(.05, .30)), corkscrews(I, np.linspace(62, 298, 24), 162, amp=.0075, turns=(8, 11), w=.0125, h=.0105, tone=(0, .4), n=44), corkscrews(cr, np.linspace(-50, 50, 9), 163, amp=.0075, turns=(5, 7), w=.0120, h=.0100, grow=(.05, .3), cut=.85)], dict(scalp=[0, .12])
def locs(sk, body):
    """locs: round ropes of hair from the crown down to the shoulders, each one a little knobbly (no. 12)"""
    P = fallpath(sk, body, length=1.24, wave=.004, puff=1.7, spread=.016, edge=(56, 304), part=.0); I = fallpath(sk, body, length=1.26, wave=.0, puff=1.0, spread=.006, edge=(62, 298), part=.0)
    G = [corkscrews(P, np.linspace(58, 302, 36), 171, amp=.0020, turns=(1, 2), w=.0098, h=.0098, grow=(.0, .2), K=10, n=60), corkscrews(I, np.linspace(64, 296, 28), 172, amp=.002, turns=(1, 2), w=.0102, h=.0102, tone=(0, .4), n=50, K=10)]
    for k, g in enumerate(G):
        m, n = g["W"].shape; t = np.linspace(0, 1, n)[None]; ph = np.random.default_rng(173 + k).uniform(0, 6.28, (m, 1)); b = 1 + .22 * np.sin(t * 52 + ph) * ss(.03, .12, t); g["W"] *= b; g["H"] *= b; g["tip"] = (.85, 1.6)
    return G, dict(scalp=[0, .12])
def cornrows(sk, body):
    """cornrows: braids that lie on the head from the forehead to the nape, and hang down from there (no. 13)"""
    G, ties = [], []
    for k, L in enumerate(np.r_[-76, np.arange(-66, 67, 11.), 76]):
        # each row runs from the hairline over the top to the nape in its own upright plane, so the rows lie side by side and never cross
        a = np.radians(np.linspace(0, 205, 400)); l = np.radians(L); d = np.stack([np.sin(l) * np.ones_like(a), -np.cos(l) * np.cos(a), np.cos(l) * np.sin(a)], -1); az_, th_ = angles(d); ok = np.nonzero(hairline(az_, th_, **LINE) > .05)[0]; d = d[ok[0]:]
        d = d[np.linspace(0, len(d) - 1, 24).astype(int)]; A = sk.at(d, np.full(len(d), .0070))
        lo = A[-1]; A = np.r_[A[:-1:2], [lo + [0, .010, -.030], lo + [0, .018, -.080], lo + [0, .020, -.130]]]; r = np.interp(np.linspace(0, 1, 60), [0, .1, .7, 1], [.0095, .0125, .0125, .0095]); b, n_, w = braid(A, r, turns=10, seg=60); G.append(locks(b, w, w * .70, n_, K=8, tone=[.35, .55, .7], tip=(.7, 1.8)))
        e, dd = A[-1], unit(A[-1] - A[-2]); ties.append(ring(e, dd, .0075, .0035, 18, 6))
    V = np.concatenate([t[0] for t in ties]); kk = np.cumsum([0] + [len(t[0]) for t in ties]); return G, dict(scalp=[0, .10], tie=(V, np.concatenate([t[1] + a for t, a in zip(ties, kk)])))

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
STYLES = dict(short=short, messy=messy, quiff=quiff, curtain=curtain, fade=fade, crop=crop, curly=curly, afro=afro, bob=bob, long=long_, wavy=wavy, pony=pony, braids=braids, bun=bun, wavyfringe=wavyfringe, shoulder=shoulder, sidefringe=sidefringe, spiky=spiky, spacebuns=spacebuns, sidebraid=sidebraid, twists=twists, locs=locs, cornrows=cornrows, bald=bald)
