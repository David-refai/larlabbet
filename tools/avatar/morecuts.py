"""More hairstyles, chosen from David's nine photos of 24 December 2026: our own cuts, made the same way as the first ones in cuts.py. Importing this file adds them to `cuts.STYLES`."""
from cuts import *
def allround(sk, half, sweep=0., **k):
    """hair that falls to all sides from the crown. half = the hairs laid by hand on the figure's left, from the middle at the back round to the middle in front; the right side is their mirror image.
    It goes on a little past the middle at the back, where locks from both sides lie over each other, so that there is no parting. sweep = how many degrees the fringe is combed to the figure's left; f.at_(k) = the place of line k of the half, on the left (s = 1) or the right (s = -1)"""
    n = len(half); L = [mirror(half)[1], *half, *mirror(half)[-2::-1], half[1]]
    def swept(l): return [(q[0] + sweep * ss(30, 75, q[1]) * fall(abs(q[0]), 50, 90), *q[1:]) if len(q) == 3 else q for q in l]
    f = guided(sk, [swept(l) for l in L], **k); f.at_ = lambda k, s=1: f.on(1 + k if s > 0 else 2 * n - 1 - k); return f
MULLET = [[(180, 24, 3), (180, 38, 17), (180, 57, 20), (180, 77, 20), (180, 97, 16), (0, .157, 1.440, 0), (0, .133, 1.405, 0), (0, .121, 1.372, 0), (0, .128, 1.330, 0), (0, .140, 1.285, 0)], [(177, 24, 3), (168, 36, 17), (158, 54, 20), (153, 73, 20), (151, 92, 16), (.065, .136, 1.438, 0), (.057, .119, 1.404, 0), (.052, .108, 1.372, 0), (.059, .117, 1.330, 0), (.066, .128, 1.286, 0)],
    [(175, 24, 3), (158, 33, 17), (143, 50, 20), (135, 68, 21), (131, 86, 18), (.103, .108, 1.440, 0), (.090, .094, 1.404, 0), (.084, .084, 1.374, 0), (.092, .088, 1.340, 0), (.102, .092, 1.304, 0)], [(174.5, 23, 3), (148, 28, 17), (130, 44, 20), (120, 62, 21), (116, 80, 17), (114, 98, 13), (.122, .080, 1.442, 0), (.114, .070, 1.410, 0), (.115, .064, 1.370, 0), (.124, .062, 1.338, 0)],
    [(174, 22, 3), (143, 25, 17), (120, 39, 21), (106, 56, 22), (101, 72, 16), (98, 86, 9)], [(174, 21.5, 3), (138, 21, 18), (108, 33, 22), (91, 50, 23), (82, 68, 16), (78, 87, 9), (76, 107, 3)], [(174.5, 21, 3), (133, 17, 18), (98, 26, 23), (76, 42, 25), (66, 59, 20), (62, 78, 13), (60, 97, 5)],
    [(175, 20.5, 3), (135, 14, 19), (85, 20, 24), (60, 35, 26), (50, 52, 23), (47, 69, 17), (46, 89, 9)], [(176, 20, 3), (140, 11, 19), (70, 14, 24), (42, 30, 27), (33, 48, 26), (31, 65, 19), (31, 84, 12)], [(178, 20, 3), (150, 9, 19), (40, 10, 24), (20, 27, 27), (16, 46, 26), (15, 63, 19), (16, 82, 12)], [(180, 19.5, 3), (180, 8, 19), (0, 6, 24), (0, 24, 27), (0, 44, 26), (0, 62, 19), (0, 80, 12)]]
def mullet(sk, body):
    """shaggy and layered, a ragged fringe, short over the ears and long down the neck (photo 5)"""
    f = allround(sk, MULLET, sweep=5, body=body, room=.006); at_ = f.at_; G = sides(sk, 401, th0=56, mm=10, line=SHORT, n=40) + [under(f, .010, t=(.02, .80), cols=60)]
    k = dict(thick=.50, soft=.15, bend=(.001, .006), taper=(.52, .72), point=(.02, .05), roll=(.04, .18), K=7, swell=.52, tone=(.2, .85)); back = [(at_(3.1, -1), f.p1 - f.on(1)), (f.on(1), at_(3.1))]
    front = [(at_(3.9), at_(3.9, -1))]; ear = [(at_(3.0), at_(4.1)), (at_(4.1, -1), at_(3.0, -1))]
    def put(where, n, seed, **q):
        for i, (a, b) in enumerate(where): G.append(strew(f, n, a=a, b=b, seed=seed + i, **{**k, **q}))
    # the fringe and the temples: whole locks from the crown, then three layers that start further and further out
    put(front, 26, 402, width=.027, lift=(-.005, .000), t0=(0, .06), t1=(.93, 1.), flick=(.001, .008), side=(-.016, .016), clump=(27, .6, .45), taper=(.70, .82), pts=22)
    for q, (t0, t1, lift, n) in enumerate((((.36, .56), (.90, 1.), (.000, .005), 22), ((.20, .42), (.70, .90), (.002, .007), 24), ((.06, .24), (.46, .70), (.004, .010), 22))): put(front, n, 405 + q, width=.022, lift=lift, t0=t0, t1=t1, flick=(.002, .012), side=(-.018, .018), pts=15)
    for q, (t0, t1, lift, n) in enumerate((((.0, .06), (.60, .66), (-.004, .000), 6), ((.15, .3), (.50, .62), (.001, .006), 5))): put(ear, n, 420 + 2 * q, width=.022, lift=lift, t0=t0, t1=t1, flick=(.001, .005), side=(-.006, .006), pts=14)      # short over the ears
    put(back, 16, 430, width=.0225, lift=(-.005, .000), t0=(0, .06), t1=(.92, 1.), flick=(.008, .020), side=(-.016, .016), clump=(24, .6, .6), taper=(.72, .84), pts=26)
    for q, (t0, t1, lift, n) in enumerate((((.50, .68), (.88, 1.), (.000, .004), 20), ((.34, .54), (.74, .92), (.002, .006), 19), ((.18, .38), (.56, .76), (.003, .008), 17), ((.04, .20), (.36, .56), (.003, .009), 14))): put(back, n, 434 + 2 * q, width=.0165, lift=lift, t0=t0, t1=t1, flick=(.006, .022), side=(-.018, .018), taper=(.60, .78), pts=13, K=6)
    return G, dict(scalp=[-.04, .45], line=SHORT, fringe=100)
def swirls(sk, d, way, high, seed, long=(.085, .125), wide=(.0060, .0080), first=.050, last=.0105, hand=None, tip=0., thick=.50, pts=15, K=5, tone=(.2, .85), lay=(0, .008), n=4, gap=.0068):
    """curls that lie on the outside of the hair. Each is n locks side by side that turn together, more and more, to a C or a whole ring, and run together to a point. d = where they grow (directions), way = which way they set off (tangents), high(az, th) = how far out the hair is there (metres),
    first, last = the radius they turn with at the root and at the tip, hand = which way round (1, -1 or None: mixed), lay = how much higher some lie than others, tip = how far out the tip comes, gap = metres between the locks of a curl"""
    r = np.random.default_rng(seed); m = len(d); L = r.uniform(*long, m); h = L / (pts - 1); side = np.where(r.uniform(size=m) < .5, -1., 1.) if hand is None else np.broadcast_to(hand, m).astype(float); s = np.linspace(0, 1, pts); up = r.uniform(*lay, m); a, b = 1 / (first * r.uniform(.7, 1.5, m)), 1 / (last * r.uniform(.85, 1.3, m))
    D = d.copy(); t = unit(way - D * (way * D).sum(1, keepdims=True)); P = []
    for k in range(pts):
        az, th = angles(D); P.append(sk.at(D, -.004 + (np.maximum(high(az, th), .002) + up + .004) * ss(0, .22, s[k]) + tip * ss(.6, 1, s[k])))
        turn = side * (a + (b - a) * s[k] ** 1.5) * h; t = t * np.cos(turn)[:, None] + np.cross(D, t) * np.sin(turn)[:, None]; R = np.linalg.norm(P[-1] - C, axis=1); D = unit(D + t * (h / R)[:, None]); t = unit(t - D * (t * D).sum(1, keepdims=True))
    P = np.stack(P, 1); N = unit(P - C); S = np.cross(unit(np.gradient(P, axis=1)), N); G = []
    for j in np.arange(n) - (n - 1) / 2:
        e = r.uniform(.84, 1., m) if j else np.ones(m); q = s[None] * e[:, None]; i = q * (pts - 1); at_ = lambda V: np.stack([map_coordinates(V[..., c], [np.repeat(np.arange(m)[:, None], pts, 1), i], order=1) for c in range(3)], -1); X, U, M = at_(P), unit(at_(S)), unit(at_(N))
        X = X + U * (j * gap * r.uniform(.8, 1.2, (m, 1)) * (.55 + .45 * ss(0, .3, q)) * (1 - .80 * ss(.45, 1, q)))[..., None] + M * (r.uniform(-.0010, .0030, (m, 1)) - .0016 * abs(j))[..., None]; w = r.uniform(*wide, m)[:, None] * (.35 + .65 * ss(0, .35, s)) * (1 - .97 * ss(.50, 1, s) ** 1.1)
        G.append(dict(locks(X, w, w * thick, M, K=K, tone=r.uniform(*tone, m), tip=(.5, 1.5), roll=(r.uniform(.05, .30, m) * side)[:, None], rng=r), soft=.10))
    return G
NECK = [[(180, 50, 12), (180, 68, 13), (180, 88, 13), (180, 106, 11), (0, .1385, 1.430, 0), (0, .1190, 1.402, 0), (0, .1045, 1.374, 0), (0, .1035, 1.343, 0)], [(164, 50, 12), (163, 68, 13), (161, 88, 13), (159, 106, 11), (.0480, .1290, 1.430, 0), (.0420, .1110, 1.402, 0), (.0370, .0965, 1.376, 0), (.0370, .0950, 1.346, 0)],
    [(147, 50, 12), (145, 68, 13), (143, 88, 12), (141, 106, 10), (.0890, .1040, 1.430, 0), (.0740, .0880, 1.404, 0), (.0660, .0750, 1.380, 0), (.0640, .0710, 1.354, 0)], [(131, 50, 12), (129, 68, 12), (127, 88, 11), (126, 106, 8), (126, 122, 7), (127, 134, 6), (129, 142, 6), (132, 149, 6)],
    [(114, 50, 12), (113, 66, 12), (113, 80, 9), (114, 96, 5), (113.5, 110, 4), (113, 124, 4), (113.5, 135, 4), (115, 145, 4)]]
def only(groups, side):
    """the locks that grow no further back than `side` degrees from the front; sheets are left as they are"""
    G = []
    for g in groups:
        k = np.abs(angles(unit(g["P"][:, 0] - C))[0]) < side; m = len(k); G.append(g if g.get("sheet") else {q: v[k] if isinstance(v, np.ndarray) and v.shape[:1] == (m,) else v for q, v in g.items()})
    return G
def neck(sk, body, seed, layers=(((.56, .74), (.92, 1.), (.0002, .002), 24), ((.40, .60), (.78, .94), (.001, .0035), 22), ((.22, .42), (.60, .80), (.002, .0045), 20), ((.08, .26), (.42, .62), (.0025, .005), 14)), **k):
    """short hair at the back that is long enough to lie down over the edge of the head and on to the neck, from close behind one ear to the other: whole locks, and on them layers that start further and further up. David on the first four: the edge of the head must not show at the nape"""
    f = guided(sk, NECK, body=body, room=.007); g = guided(sk, mirror(NECK), body=body, room=.007); G = []; k = dict(dict(thick=.40, soft=.25, bend=(.001, .004), taper=(.50, .72), point=(.02, .05), roll=(.04, .16), K=5, swell=.6, tone=(.2, .85), pts=12), **k)
    for i, (l, a, b) in enumerate(((f, f.p0, f.p1), (g, g.p0, g.p1))):
        G += [under(l, .005, t=(.02, .82), cols=26), strew(l, 17, a=a, b=b, width=.0155, lift=(-.004, -.001), t0=(0, .06), t1=(.93, 1.), side=(-.009, .009), flick=(.000, .004), clump=(16, .5, .5), seed=seed + i, **{**k, "pts": 14})]
        for q, (t0, t1, lift, n) in enumerate(layers): G.append(strew(l, n, a=a, b=b, width=.0115, lift=lift, t0=t0, t1=t1, side=(-.010, .010), flick=(.001, .005), seed=seed + 10 + 2 * q + i, **k))
    return G
CURLTOP = [[(180, 24, 5), (180, 36, 33), (180, 52, 38), (180, 66, 33), (180, 80, 16)], [(176, 24, 5), (164, 34, 33), (154, 50, 38), (151, 64, 33), (150, 79, 16)], [(175, 23, 5), (150, 28, 33), (134, 44, 38), (127, 59, 34), (125, 74, 17)], [(174, 22, 5), (136, 23, 34), (114, 37, 39), (105, 53, 36), (102, 70, 18)],
    [(174, 21, 5), (128, 17, 34), (90, 28, 40), (80, 47, 38), (77, 68, 20)], [(175, 20.5, 5), (130, 12, 34), (68, 21, 41), (57, 43, 38), (54, 67, 21)], [(177, 20, 5), (145, 8, 34), (40, 16, 42), (30, 41, 40), (28, 58, 32), (28, 73, 18)], [(180, 19.5, 5), (180, 6, 34), (0, 14, 42), (0, 41, 40), (0, 58, 32), (0, 74, 18)]]
HIGH = dict(burn=112)
def curltop(sk, body):
    """big curls on top that fall over the forehead, short at the sides and the back (photo 1)"""
    f = allround(sk, CURLTOP); top = lambda a: np.interp(a, [0, 40, 60, 90, 130, 180], [60, 60, 58, 57, 60, 66]); high = lambda az, th: .019 + .021 * ss(80, 46, th)
    def grow(gap, seed, inset, jitter=.5): d, az, th = spots(sk, gap, HIGH, top=lambda a: top(a) - inset, inset=2, jitter=jitter, seed=seed); return d, az, th
    def down(d, az, th, seed, spread_=.55):      # from the crown forwards and out to all sides, each a little its own way
        w = unit(np.cross(np.cross(d, unit(d - direction(180., 26.))), d)); r = np.random.default_rng(seed); a = r.normal(0, spread_, len(d))[:, None]; return w * np.cos(a) + np.cross(d, w) * np.sin(a)
    G = only(sides(sk, 444, th0=52, mm=9, a=36., n=56, pts=11, line=HIGH, t1=(.80, 1.), small_t1=(.7, 1.), taper=.45, start=.25), 122) + neck(sk, body, 520) + [under(f, .012, t=(.02, .74), cols=50)]
    k = dict(thick=.45, soft=.15, bend=(.001, .004), taper=(.50, .70), point=(.02, .04), roll=(.04, .18), K=5, swell=.5, tone=(.15, .75), wave=dict(l=.080, a=.0075, out=.004, same=.3, lag=.03, grow=(.1, .4)))
    for q, (t0, t1, lift, n) in enumerate((((0, .06), (.86, 1.), (-.006, .000), 34), ((.30, .55), (.88, 1.), (-.002, .004), 34), ((.10, .35), (.60, .85), (.000, .006), 26))): G.append(strew(f, n, width=.021, t0=t0, t1=t1, lift=lift, side=(-.036, .036), hook=(.0, .07), flick=(-.002, .006), seed=450 + q, pts=15, **k))
    a = grow(.046, 461, 3); r = np.random.default_rng(443); fr = np.r_[np.linspace(-50, 50, 9), np.linspace(-40, 40, 7)] + r.uniform(-3, 3, 16); f1 = direction(fr, np.r_[np.full(9, 40.), np.full(7, 53.)] + r.uniform(-4, 3, 16)); down1 = np.array([0, 0, -1.]) + f1 * f1[:, 2:]
    return G + swirls(sk, a[0], down(*a, 445), high, 446, lay=(.000, .008), tip=.002) + swirls(sk, f1, down1, high, 447, long=(.075, .105), first=.075, last=.0115, lay=(-.002, .006)), dict(scalp=[-.04, .45], line=dict(burn=112, low=5), fringe=112)
STRAND = [[(24, 56, 0), (36, 60, 6), (46, 71, 9), (54, 85, 8), (60, 98, 8), (.1235, -.066, 1.440, 0), (.1230, -.074, 1.390, 0), (.1130, -.083, 1.335, 0)], [(31, 54, 0), (44, 60, 8), (54, 73, 11), (62, 88, 10), (68, 101, 9), (.1310, -.054, 1.430, 0), (.1310, -.063, 1.380, 0), (.1220, -.074, 1.322, 0)], [(39, 54, 0), (52, 62, 8), (62, 76, 11), (70, 91, 10), (75, 104, 9), (.1370, -.040, 1.425, 0), (.1380, -.050, 1.375, 0), (.1310, -.063, 1.312, 0)]]
LOOSE = dict(w=.0165, thick=.34, soft=.3, bend=(.001, .004), lift=(-.001, .002), over=(.002, .005), t1=(.90, 1.), taper=.78, point=.03, small=.7, small_w=.008, small_t1=(.80, 1.), edge=(0,), inner=(0, 99), inner_t=(.02, .74), sink=.004, pts=26, start=.22, root=-.0014, rise=.014)
LOWER = 5.
def tails(sk, body):
    """a middle parting, a high ponytail on each side that swings out and falls in front of the shoulder, and a loose strand on each side of the face (photo 2)"""
    G, ties = [], []; nape = LINE["nape"]; LINE["nape"] = nape + LOWER      # the hair starts far down on the neck
    for i, s in enumerate((1, -1)):
        tie = (86 * s, 40); f = Flow(sidepath(sk, tie, s, close=4.), 0, 100, step=2, n=34, calm=1); k = dict(w=.0165, thick=.18, soft=.45, bend=(.0005, .002), lift=(-.0010, .0015), over=(.001, .003), t1=(.99, 1.), taper=.9, point=.5, small=1., small_w=.008, small_t0=(0, .30), small_t1=(.97, 1.), inner=(0, 999), inner_t=(.10, .97), sink=.006, roll=(.03, .09), pts=15)
        G += coat(f, 13, 471 + i, a=0, b=41.5, edge=(1.5,), root=-.0004, rise=.005, start=.62, base=28, t0=(0, .012), **{**k, "small_t0": (0, .05), "lift": (.0003, .0022)}) + coat(f, 15, 473 + i, a=40.5, b=100, edge=(98.5,), root=-.0014, rise=.012, start=.16, base=38, baby=60, t0=(0, .06), **k)
        c = at(sk, *tie, 15); o = unit(c - C + [.05 * s, .01, .02]); q = c + o * .010; x, y, z = q; A = [q - o * .010, q + o * .020, (x + .046 * s, y + .004, z + .024), (x + .074 * s, y - .002, z - .012), (x + .082 * s, y - .010, z - .085), (x + .078 * s, y - .020, z - .180), (x + .074 * s, y - .034, z - .275), (x + .066 * s, y - .052, z - .365), (x + .050 * s, y - .068, z - .445)]; A = np.array(A); A = np.where((A[:, 2] < 1.36)[:, None], out_of(body, A[None], .046)[0], A)
        G += tail(sk, A, [(0, .013), (.05, .019), (.15, .034), (.36, .041), (.66, .039), (.86, .029), (1, .010)], 475 + i, n=20, w=.0200, small_w=.0100, pts=30, t1=(.80, 1.), taper=.80, point=.05, small_t1=(.70, .98), wave=dict(l=.26, a=.008, out=.002, same=1., grow=(.35, .8)), flick=(0, .006), flat=.86); ties.append(band(q + o * .001, o, .0165, .0064))
        G += coat(guided(sk, STRAND if s > 0 else mirror(STRAND), body=body), 6, 481 + i, **LOOSE)
    G.append(wisps(sk, 485, 11, 4)); LINE["nape"] = nape
    return G, dict(scalp=[-.02, .06, -.0017], line=dict(ARCH, low=LOWER), tie=joined(ties), tail=.030)
UNDER = [[(181.5, 153, 0), (172, 148, 3), (158, 137, 5), (143, 126, 7), (134.8, 120, 13)], [(182.5, 142, 0), (171, 138, 3), (157, 130, 5), (142, 123, 7), (134.6, 119.7, 13)], *[[(q[0][0] + 4, *q[0][1:]), (q[1][0] + 1.5, *q[1][1:]), *q[2:]] for q in SIDE[:5]], *SIDE[5:]]      # SIDE, but from far down on the neck, and at the back from a little past the middle: no hard parting there
def tails_low(sk, body):
    """the same under a hat: two low ponytails that come forward over the shoulders"""
    G, ties = [], []
    for i, s in enumerate((1, -1)):
        G += coat(guided(sk, UNDER if s > 0 else mirror(UNDER)), 27, 491 + i, w=.015, thick=.15, soft=.5, bend=(.0005, .002), lift=(-.0010, .0010), over=(.0018, .0035), t1=(.985, 1.), taper=.88, point=.45, small=1., small_w=.008, small_t0=(0, .4), small_t1=(.97, 1.), edge=(0, 99), inner=(0, 99), inner_t=(.03, .97), sink=.004, roll=(.03, .09), root=-.0012, rise=.010, pts=16, start=.4, base=44, baby=24, dense=(1.58, 1.42, 2.5), cover=2.8)
        c = at(sk, 133 * s, 118.5, 12); o = unit(np.array([.75 * s, .30, -.60])); A = np.array([c - o * .010, c + o * .016, c + [.024 * s, .004, -.032], [.134 * s, .054, 1.372], [.143 * s, .018, 1.322], [.143 * s, -.034, 1.272], [.134 * s, -.078, 1.208], [.124 * s, -.098, 1.140], [.122 * s, -.100, 1.080]]); A[4:] = out_of(body, A[4:][None], .030)[0]
        G += free(tail(sk, A, [(0, .0115), (.06, .0160), (.18, .026), (.40, .030), (.70, .029), (.87, .021), (1, .008)], 495 + i, n=16, w=.0165, small_w=.0090, pts=28, t1=(.84, 1.), taper=.78, point=.05, small_t1=(.76, .98), wave=dict(l=.24, a=.006, out=.002, same=1., grow=(.35, .8)), flick=(0, .005))); ties.append(band(c + o * .003, o, .0145, .0060))
        G += coat(guided(sk, STRAND if s > 0 else mirror(STRAND), body=body), 6, 481 + i, **LOOSE)
    LINE["nape"] += LOWER; G.append(wisps(sk, 499, 11, 4)); LINE["nape"] -= LOWER
    return G, dict(knot=(at(sk, 133, 118.5, 12), [-.018, -.010, -.032], .9), scalp=[-.02, .06, -.0017], line=dict(ARCH, low=LOWER), tie=joined(ties))
def thin(f, p, z, r, seed, lift=.004, t0=0., pts=72, K=7, tone=(.3, .75), tuft=.030, inner=False):
    """thin plaits along the flow from the places p, r = half their width, z = the height where each ends. Two points to a grain: the app gives them their notched outline and the shader draws the three strands (`braid` in figure.ts). Each ends in a small tuft"""
    g = np.random.default_rng(seed); n = len(p); p = np.asarray(p, float); t1 = f.reach(p, np.broadcast_to(z, n) * 1.); t = t0 + (t1[:, None] - t0) * np.linspace(0, 1, 200)[None]; Q = f.at(p[:, None], t); far = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(Q, axis=1), axis=-1), 1)], 1)
    Q = Q + f.out(p[:, None], t) * (-.002 + (np.broadcast_to(lift, n)[:, None] + .002) * ss(0, .012, far))[..., None]; P = even(Q, pts); s = np.linspace(0, 1, pts)[None]; N = unit(np.stack([map_coordinates(f.out(p[:, None], t)[..., c], [np.repeat(np.arange(n)[:, None], pts, 1), s.repeat(n, 0) * 199], order=1) for c in range(3)], -1))
    W = np.broadcast_to(r, n)[:, None] * (.62 + .38 * ss(0, .06, s)) * (1 - .30 * ss(.90, 1, s)) * np.ones((n, 1)); q = g.uniform(*tone, n); T = unit(P[:, -1] - P[:, -4]); u = np.linspace(0, 1, 6)[None, :, None]; L = g.uniform(.7, 1.2, n)[:, None, None] * tuft; E = P[:, -1:] - T[:, None] * .006 + T[:, None] * L * u; w = np.broadcast_to(r, n)[:, None] * np.array([.62, .78, .74, .54, .30, .04])
    return [dict(locks(P, W, W * .82, N, K=K, tone=q, tip=(.75, 1.6), rng=g), braid=1, inner=inner), dict(locks(E, w, w * .7, np.repeat(N[:, -1:], 6, 1), K=5, tone=q, tip=(-1., .5), rng=g), soft=.1)]
def shared(f, a, b, n, heights=(1.56, 1.48, 1.36, 1.24)):
    """n places from a to b that share the room equally: as an average of how much there is at a few heights"""
    q = np.linspace(a, b, 200); w = np.mean([f.gap(q, f.reach(q, np.full(200, z))) for z in heights], 0); k = np.r_[0, np.cumsum((w[1:] + w[:-1]) / 2)]; return np.interp((np.arange(n) + .0) / (n - 1) * k[-1], k, q)
def boxbraids(sk, body):
    """many thin plaits from a middle parting, down to the chest in front and over the back (photo 6)"""
    G = []
    for i, (f, b) in enumerate(zip(*(halves(sk, body, l, up=1.15, wide=.004) for l in (FRONT, BACK)))):
        g = np.random.default_rng(501 + i); G += [under(f, .009, t=(.015, .86), b=f.on(2.8)), under(b, .009, t=(.015, .88))]; r = .0083
        for k, (fl, n, a, e, z, lift) in enumerate(((f, 7, .0, 2.8, (1.105, 1.165), .0060), (b, 12, .0, 3., (1.060, 1.130), .0060), (f, 6, .2, 2.6, (1.075, 1.130), -.0060), (b, 11, .12, 2.88, (1.035, 1.090), -.0060))):
            p = shared(fl, fl.on(a) + 3, fl.on(e) - (5 if fl is b else 3), n) + g.uniform(-.6, .6, n); G += thin(fl, p, g.uniform(*z, n), g.uniform(.94, 1.06, n) * r, 510 + 10 * i + k, lift=lift + g.uniform(-.0008, .0012, n), t0=0. if k < 2 else .10, tone=(.35, .8) if k < 2 else (0, .15), inner=k > 1)
    return G, dict(scalp=[-.01, .12, -.0017], ears=1)
STYLES.update(mullet=mullet, curltop=curltop, tails=tails, boxbraids=boxbraids, **{"tails-hat": tails_low})
