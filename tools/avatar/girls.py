"""Eight styles from David's nine photos of 24 December 2026, in our own designs: two afro puffs, two French plaits, half up in a knot, straight with a blunt fringe, a bob that is longer on one side, two knots with a fringe, a high knot with a fringe, a low side ponytail.
Importing this file adds them to `cuts.STYLES`. Hair that is put up starts far down on the neck (`lowered`)."""
from morecuts import *
def lowered(make):
    """makes hair that is put up with the hairline `LOWER` degrees further down at the nape"""
    LINE["nape"] += LOWER
    try: return make()
    finally: LINE["nape"] -= LOWER
UP = dict(line=dict(ARCH, low=LOWER))
SLEEK = dict(w=.0165, thick=.18, soft=.45, bend=(.0005, .002), lift=(-.0010, .0015), over=(.001, .003), t1=(.99, 1.), taper=.9, point=.5, small=1., small_w=.008, small_t0=(0, .05), small_t1=(.97, 1.), inner=(0, 999), inner_t=(.10, .97), sink=.006, roll=(.03, .09), pts=15, edge=())
def parted(sk, tie, s, seed, n=13, close=4., **k):
    """one half of the head combed to a place high on the side, from a parting that closes behind the crown: along the parting, and along the hairline with its fine short hairs"""
    f = Flow(sidepath(sk, tie, s, close=close), 0, 100, step=2, n=34, calm=1); k = {**SLEEK, **k}
    return coat(f, n, seed, a=0, b=41.5, root=-.0004, rise=.005, start=.62, base=28, t0=(0, .012), **{**k, "lift": (.0003, .0022)}) + coat(f, n + 2, seed + 2, a=40.5, b=100, root=-.0014, rise=.012, start=.16, base=38, baby=60, t0=(0, .06), **{**k, "small_t0": (0, .3)})
def puffs(sk, body):
    """two big round afro puffs high on the head, the hair combed up to them (photo 9)"""
    G, ties, puff, fr = [], [], [], []
    for i, s in enumerate((1, -1)):
        tie = (66 * s, 34); G += lowered(lambda: parted(sk, tie, s, 801 + i, n=12, pts=14)); c = at(sk, *tie, 13); o = unit(c - C + [.055 * s, -.01, .02]); q = c + o * .066; ties.append(ring(c + o * .002, o, .031, .0066)); G.append(core(q, o, .076)); puff.append(curls(q, o, .0840, 805 + i, n=100, r=(.0145, .0195))); fr.append(frizz(q, o, .100, 807 + i, n=52))
    return G + fr + [lowered(lambda: wisps(sk, 809, 11, 4))], dict(scalp=[-.02, .06, -.0017], tie=joined(ties), puffs=puff, shine=.6, **UP)
ROW = [(20, 50), (31, 41), (52, 36), (78, 40), (97, 50), (110, 63), (118, 78), (123, 94), (127, 110), (132, 126)]      # where a French plait lies on the head: degrees round and down, from the forehead to behind the ear
def french(sk, body):
    """a parting and two plaits that begin at the forehead, lie along the head and hang down in front of the shoulders (photo 2)"""
    G, ties = [], []; mid = lambda a, b, t: tuple(np.add(a, np.multiply(np.subtract(b, a), t)))
    top = [(.5, 55.5), (.5, 48), (.5, 37), (.8, 20), (181, 14), (182, 34), (183, 54), (183, 74), (183, 96), (183, 120), (183, 134), (182, 144)]
    def make():
        out = [(27, None), (42, None), (50, None), (58, None), (66, None), (76, None), (108, None), (115, None), (121, None), (136, None)]; far = [(185, None), (167, None), (150, None)]; k = dict(SLEEK, pts=12, start=.3, root=-.0012, rise=.010, t0=(0, .04))
        for i, s in enumerate((1, -1)):
            m = lambda L: L if s > 0 else mirror(L); inner = [[(*a, 0), (*mid(a, b, .45), 7) if abs(a[0]) < 90 else (*mid(a, b, .45), 8), (*mid(a, b, .8), 10), (*b, 11)] for a, b in zip(top, ROW + [(133, 125), (134, 123)])]; low = lambda q: float(hairline(np.array(q), 0., **{**LINE, **ARCH}) * 30) - 1.2
            outer = [[(a[0], low(a[0]), 0), (*mid((a[0], low(a[0])), b, .5), 5), (*mid((a[0], low(a[0])), b, .85), 9), (*b, 11)] for a, b in zip([(3, None), (15, None), *out], [(18, 51), (19, 50.5), *ROW])] + [[(a[0], low(a[0] if a[0] < 180 else 360 - a[0]), 0), (*mid((a[0], low(min(a[0], 360 - a[0]))), (134, 122), .5), 5), (134, 122, 11)] for a in far[::-1]]
            G.extend(coat(guided(sk, m(inner)), 26, 821 + i, base=44, **k) + coat(guided(sk, m(outer)), 28, 823 + i, base=44, baby=40, **k))
        G.append(wisps(sk, 829, 11, 4))
    lowered(make)
    for i, s in enumerate((1, -1)):
        c = at(sk, 134 * s, 124, 15); A = np.array([at(sk, a * s, t, 12 if j else 7) for j, (a, t) in enumerate(ROW)] + [c + [.006 * s, .002, -.018], [.112 * s, .062, 1.372], [.128 * s, .020, 1.312], [.126 * s, -.040, 1.254], [.112 * s, -.082, 1.190], [.106 * s, -.094, 1.125], [.104 * s, -.096, 1.070]]); A[-6:] = out_of(body, A[-6:][None], .022)[0]
        r = np.interp(np.linspace(0, 1, 110), [0, .05, .2, .45, .6, .92, 1], [.010, .0165, .0200, .0205, .0205, .0175, .0140]); G.append(dict(woven(A, r, 825 + i, turns=19, seg=110)[0], free=False)); e, d = A[-1], unit(A[-1] - A[-2])
        G += tail(sk, [e, e + d * .020, e + d * .045, e + d * .072], [(0, .0085), (.35, .0135), (.7, .011), (1, .003)], 827 + i, n=9, w=.008, small=.6, small_w=.005, pts=12, inner_t=(0, .7), sink=.003); ties.append(ring(e, d, .0108, .0048, 22, 7))
    return G, dict(scalp=[-.02, .06, -.0017], tie=joined(ties), **UP)
def knot(q, o, R, seed, n=14, turns=.9, **k):
    """a round knot of wound hair, q = its middle, o = up"""
    p, nrm = ball(q, R, o, turns=turns); f = Flow(p, 0, 360, step=12, n=44); f.N = nrm(f.G)
    return coat(f, n, seed, **{**dict(w=R * .42, thick=.42, soft=.25, bend=(.002, .006), lift=(-.004, .003), over=(.001, .004), t0=(0, .12), t1=(.9, 1.), taper=.8, point=.2, small=1., small_w=R * .21, small_t0=(0, .5), small_t1=(.6, 1.), edge=(), inner=(0, 99), inner_t=(0, 1), sink=.008, root=-.002, rise=.004, pts=24), **k})
def ends(q, o, R, seed, n=7, long=(.030, .050), low=-.2):
    """loose ends that stick out of a knot"""
    g = np.random.default_rng(seed); a = 2 * np.pi * (np.arange(n) + g.uniform(-.3, .3, n)) / n; e = unit(np.cross(o, [.1, 1., .2])); h = np.cross(o, e); d = e * np.cos(a)[:, None] + h * np.sin(a)[:, None]; b = q + d * R * .80 + o * R * g.uniform(low, .8, n)[:, None]; l = g.uniform(*long, n)[:, None]; w = unit(d + o * g.uniform(-.2, .9, n)[:, None] + np.cross(o, d) * g.uniform(-1, 1, n)[:, None]); return tendril(np.stack([b - d * R * .25, b + w * l * .4, b + w * l * .8 - o * l * .10, b + w * l - o * l * .35], 1), w=.0042, seed=seed, curl=.002)
def halfup(sk, body):
    """the top half drawn back to a loose knot, the rest in soft waves to the shoulders (photo 8)"""
    k = {**WAVES, "pts": 30, "dense": (1.54, 1.24, 1.7)}; G = loose(sk, body, 841, (1.23, 1.29), (1.24, 1.30), (1.25, 1.29), up=.75, wide=.004, wave=dict(l=.150, a=.0150, out=.0080, same=1., grow=(.24, .52), lag=.005, turn=1.57), flick=(.004, .022), clump=(44, .5, .55), n=(11, 8, 4), tip=(.002, .014), **{**k, "small_t0": (0, .06)}); tie = (180, 17)
    half = [[(0, 56, 0), (0, 42, 17), (0, 24, 23), (0, 4, 24), (180, 13, 21)], [(16, 55, 0), (20, 43, 17), (30, 27, 23), (60, 14, 24), (178, 14, 21)], [(31, 55, 0), (38, 45, 17), (54, 32, 23), (94, 22, 24), (176, 15, 21)], [(43, 60, 0), (50, 53, 16), (68, 42, 22), (106, 31, 24), (173, 16, 21)], [(51, 69, 0), (59, 63, 15), (79, 53, 21), (116, 41, 24), (170, 18, 21)], [(60, 80, 0), (70, 75, 12), (90, 66, 18), (126, 54, 22), (168, 20, 21)]]
    for i, m in enumerate((half, mirror(half))): G += coat(guided(sk, [[l[0], *((a, t, mm + 4.5) for a, t, mm in l[1:])] for l in m]), 17, 851 + i, **{**SLEEK, "thick": .30, "w": .0185, "soft": .35, "small_w": .0095, "pts": 18, "bend": (.001, .004), "base": 36, "start": .3, "root": -.0012, "rise": .012, "inner_t": (.02, .97)})
    fill = guided(sk, [[(180 + a * .5, 17, 16), (180 + a, 28, 21), (180 + a, 44, 23), (180 + a, 62, 22), (180 + a, 80, 19)] for a in (-34, -17, 0, 17, 34)]); G.append(strew(fill, 8, width=.022, thick=.32, lift=(-.001, .002), t0=(0, .03), t1=(.70, 1.), taper=.7, point=.03, soft=.3, bend=(.001, .004), swell=.4, pts=14, side=(-.010, .010), tone=(.3, .7), seed=859))      # under the knot, where the parting would show
    c = at(sk, *tie, 27); o = unit(np.array([0, .16, .98])); q = c + o * .036; G += knot(q, o, .050, 853) + [ends(q, o, .050, 855, n=9, long=(.035, .060))]
    return G, dict(scalp=[-.01, .10], tie=band(c + o * .001, o, .026, .0060), line=ARCH)
def halfup_low(sk, body):
    """the same hair under a hat: without the knot"""
    k = {**WAVES, "pts": 30, "dense": (1.54, 1.24, 1.7)}
    return loose(sk, body, 841, (1.23, 1.29), (1.24, 1.30), (1.25, 1.29), up=.75, wide=.004, wave=dict(l=.150, a=.0150, out=.0080, same=1., grow=(.24, .52), lag=.005, turn=1.57), flick=(.004, .022), clump=(44, .5, .55), n=(11, 8, 4), tip=(.002, .014), **{**k, "small_t0": (0, .06)}), dict(scalp=[-.01, .12], ears=1)
def blunt(sk, body):
    """long and quite straight, with a full fringe cut straight across above the eyes (photo 1)"""
    k = dict(w=.025, thick=.26, soft=.4, bend=(.001, .003), taper=(.80, .92), point=(.05, .14), roll=(.05, .12), pts=30, dense=(1.56, 1.44, 2.5), **PART)
    G = loose(sk, body, 861, (1.09, 1.12), (1.11, 1.14), (1.22, 1.25), clump=(36, .45, .45), lift=(-.002, .003), over=(.002, .005), under_up=.07, small=.5, small_t0=(0, .4), small_w=.012, small_t1=(.95, 1.), small_taper=.88, sink=.007, n=(12, 9, 4), **k)
    B = [[(-1, 24, 6), (-.5, 40, 19), (0, 57, 24), (0, 71, 20), (0, 80.5, 15)], [(4, 24, 6), (9, 40, 19), (13, 57, 24), (15, 71, 21), (16, 81, 15)], [(9, 24, 6), (20, 39, 19), (27, 56, 24), (31, 71, 21), (32, 82, 16)], [(14, 24, 6), (31, 37, 19), (41, 55, 24), (46, 71, 21), (47, 83.5, 16)], [(18, 24, 6), (38, 36, 19), (50, 54, 23), (55, 70, 21), (56, 85, 16)]]; q = dict(n=17, w=.0190, thick=.30, taper=.90, point=.35, small=1.2, small_w=.0095, small_t1=(.94, 1.), small_t0=(0, .4), clump=(26, .3, .25), t1=(.965, 1.), flick=(-.003, .001), inner=(.0, 9), inner_t=(.02, .88), edge=(), pts=18)
    fill = guided(sk, [[(a, 6, 8), (180 + (a - 180) * .8, 26, 14), (180 + (a - 180) * .7, 52, 19), (180 + (a - 180) * .6, 80, 22), (180 + (a - 180) * .6, 100, 23.5)] for a in (150, 165, 180, 195, 210)]); G.append(strew(fill, 9, width=.021, thick=.26, lift=(-.001, .001), t0=(0, .03), t1=(.86, 1.), taper=.7, point=.03, soft=.35, bend=(.001, .003), swell=.4, pts=14, tone=(.3, .7), seed=875))      # over the crown, where the parting ends
    return G + bangs(sk, 871, B, **q) + bangs(sk, 872, mirror(B), **q), dict(scalp=[-.01, .12], ears=1, fringe=100)
LONGSIDE = [[(-24, 57, 0), (-6, 52, 14), (16, 57, 20), (37, 71, 21), (52, 87, 18), (.130, -.082, 1.44, 0), (.139, -.088, 1.38, 0), (.134, -.096, 1.32, 0), (.116, -.100, 1.265, 0)], [(-25, 50, 0), (2, 42, 18), (32, 48, 24), (54, 66, 24), (67, 86, 21), (.151, -.044, 1.44, 0), (.162, -.050, 1.38, 0), (.156, -.062, 1.32, 0), (.138, -.074, 1.268, 0)], [(-26, 40, 0), (16, 29, 19), (60, 42, 26), (75, 65, 27), (83, 87, 25), (.170, .000, 1.44, 0), (.180, -.004, 1.38, 0), (.172, -.016, 1.325, 0), (.152, -.030, 1.280, 0)], [(-30, 28, 0), (55, 15, 19), (92, 38, 26), (100, 64, 28), (103, 88, 26), (.172, .046, 1.43, 0), (.180, .050, 1.38, 0), (.168, .044, 1.335, 0), (.146, .036, 1.300, 0)],
    [(-60, 18, 3), (140, 22, 20), (132, 46, 25), (131, 70, 26), (131, 93, 23), (.132, .116, 1.41, 0), (.136, .122, 1.37, 0), (.122, .112, 1.335, 0), (.102, .098, 1.314, 0)], [(-120, 20, 3), (180, 30, 20), (166, 54, 24), (161, 78, 23), (160, 101, 20), (.054, .146, 1.40, 0), (.056, .146, 1.365, 0), (.050, .130, 1.340, 0), (.042, .114, 1.322, 0)], [(-140, 22, 3), (-164, 34, 20), (-172, 56, 24), (-172, 80, 22), (-172, 104, 18), (-.022, .146, 1.392, 0), (-.022, .142, 1.360, 0), (-.021, .126, 1.340, 0), (-.018, .112, 1.326, 0)]]
SHORTSIDE = [[(-27, 57, 0), (-36, 55, 10), (-46, 63, 14), (-55, 77, 13), (-64, 95, 10), (-78, 114, 9)], [(-28, 48, 0), (-45, 48, 15), (-61, 60, 18), (-71, 77, 17), (-81, 97, 18), (-90, 114, 18), (-95, 126, 13)], [(-30, 36, 0), (-62, 37, 18), (-82, 55, 21), (-91, 75, 21), (-98, 97, 25), (-105, 119, 23), (-108, 134, 15)], [(-45, 24, 2), (-100, 32, 20), (-111, 54, 23), (-116, 78, 25), (-119, 100, 24), (-.110, .100, 1.405, 0), (-.102, .092, 1.362, 0), (-.090, .084, 1.342, 0)], [(-100, 20, 3), (-138, 38, 20), (-141, 62, 23), (-143, 86, 22), (-145, 106, 18), (-.066, .132, 1.392, 0), (-.062, .122, 1.352, 0), (-.054, .108, 1.326, 0)], [(-130, 22, 3), (-172, 38, 19), (177, 62, 23), (176, 84, 21), (176, 105, 17), (.010, .146, 1.390, 0), (.010, .138, 1.352, 0), (.008, .118, 1.324, 0)]]
def asymbob(sk, body):
    """a side parting; short and close on one side, on the other a smooth curve that gets longer and longer to a point below the chin (photo 7)"""
    k = dict(w=.025, thick=.22, soft=.4, bend=(.001, .003), lift=(-.002, .002), over=(.002, .005), t1=(.96, 1.), taper=.86, point=.14, small=1., small_t0=(0, .4), small_w=.011, small_t1=(.90, 1.), small_taper=.80, clump=(30, .4, .4), sink=.007, inner_t=(.02, .88), roll=(.05, .12), start=.6)
    return coat(guided(sk, LONGSIDE, n=60, body=body, room=.012), 32, 881, pts=32, dense=(1.56, 1.32, 1.8), **k) + coat(guided(sk, SHORTSIDE, body=body, room=.008), 27, 883, pts=22, **k), dict(scalp=[-.01, .12], ears=1)
FLIP = [[(0, 38, 4), (.5, 50, 18), (1, 63, 22), (3, 78, 16)], [(2, 38, 4), (9, 50, 19), (14, 64, 23), (18, 81, 17)], [(4, 38, 4), (19, 48, 19), (28, 62, 23), (34, 82, 17)], [(6, 38, 4), (29, 46, 18), (40, 60, 22), (47, 86, 16)], [(8, 38, 4), (36, 45, 16), (48, 60, 19), (56, 95, 13)]]
def fringe_(sk, seed, n=9, **k):
    """a soft, ragged fringe in front of hair that is put up"""
    q = {**dict(n=n, w=.0165, thick=.40, taper=.60, point=.03, small=1.2, small_w=.0080, small_t1=(.72, 1.), clump=(26, .7, .5), t1=(.86, 1.), flick=(.001, .008), inner=(0, 9), inner_t=(.02, .66), pts=17, bend=(.001, .004)), **k}; return bangs(sk, seed, FLIP, **q) + bangs(sk, seed + 1, mirror(FLIP), **q)
def bunsfringe(sk, body):
    """two round knots high on the head, a ragged fringe and a long loose strand on each side (photo 8)"""
    G, ties = [], []
    for i, s in enumerate((1, -1)):
        tie = (68 * s, 30); G += lowered(lambda: parted(sk, tie, s, 901 + i, n=12, pts=13)); c = at(sk, *tie, 13); o = unit(c - C + [.05 * s, -.01, .03]); q = c + o * .030; G += knot(q, o, .046, 905 + i, n=12, pts=20) + [ends(q, o, .046, 907 + i, n=5)] + coat(guided(sk, STRAND if s > 0 else mirror(STRAND), body=body), 5, 909 + i, **{**LOOSE, "wave": dict(l=.12, a=.006, out=.002, same=1., grow=(.3, .7))}); ties.append(band(c + o * .001, o, .027, .0060))
    return G + fringe_(sk, 911, 7) + [lowered(lambda: wisps(sk, 915, 11, 4))], dict(scalp=[-.02, .06, -.0017], tie=joined(ties), fringe=60, **UP)
def bunfringe(sk, body):
    """a loose knot high on top, a ragged fringe and thin loose strands (photo 8)"""
    def make():
        G, c, o = pulled(sk, (180, 14), 921, n=32, thick=.013, pts=16); o = unit(o + [0, 0, .15]); q = c + o * .034; return G + knot(q, o, .053, 922) + [ends(q, o, .053, 923, n=10)] + [wisps(sk, 924, 11, 4), band(c + o * .001, o, .031, .0066)]
    *G, tie = lowered(make); return G + fringe_(sk, 925) + [front_locks(sk, 927, w=.0062, low=1.385, curl=.0045, l=.085)], dict(scalp=[-.02, .07], tie=tie, fringe=60, **UP)
def buns_low(sk, body): G, info = tails_low(sk, body); return G, info
def bunfringe_low(sk, body): return bun_low(sk, body)
SIDEP = [[(-21, 57.3, 0), (-6, 56.5, 10), (16, 59, 17), (40, 72, 21), (66, 89, 22), (97, 104, 20), (130, 115, 14)], [(-22, 56.5, 0), (-2, 50, 15), (24, 55, 23), (46, 69, 25), (70, 86, 25), (98, 101, 22), (130, 114, 14)], [(-23, 48, 0), (8, 39, 18), (42, 47, 25), (66, 64, 27), (90, 82, 26), (110, 98, 22), (131, 114, 14)], [(-25, 38, 0), (24, 26, 18), (72, 40, 24), (92, 60, 26), (108, 80, 25), (120, 97, 21), (132, 114, 14)], [(-32, 26, 0), (70, 12, 18), (110, 36, 23), (118, 60, 25), (124, 82, 24), (129, 99, 20), (133, 114, 14)], [(-90, 20, 2), (170, 20, 18), (142, 44, 22), (137, 66, 23), (135, 86, 22), (134, 101, 19), (134, 114, 14)],
    [(-120, 34, 2), (-170, 40, 17), (164, 58, 20), (152, 76, 21), (144, 92, 20), (138, 105, 17), (134.5, 114.5, 14)]]
def sidepony(sk, body):
    """a side parting with a long soft fringe, all of it drawn to a low ponytail that falls in front of one shoulder (photo 2)"""
    def make():
        f = lambda q: float(hairline((np.array(q) + 180) % 360 - 180, 0., **{**LINE, **ARCH}) * 30) - 1.2; away = [[(-28, 56, 0), (-42, 57, 9), (-66, 68, 13), (-98, 82, 13), (-134, 96, 14), (-178, 106, 14), (152, 113, 14), (137, 115, 14)], [(-36, f(36), 0), (-48, 63, 8), (-70, 73, 12), (-100, 86, 12), (-135, 99, 13), (-178, 108.5, 13), (152, 114, 14), (137, 115.2, 14)], [(-46, f(46), 0), (-57, 68, 7), (-76, 77, 10), (-102, 88, 11), (-136, 101, 12), (-178, 110, 13), (152, 115, 14), (137, 115.4, 14)], [(-62, f(62), 0), (-72, 82, 6), (-88, 82, 9), (-108, 92, 10), (-138, 107, 11), (-178, 114, 12), (152, 117, 14), (137, 115.8, 14)], [(-86, f(86), 0), (-92, 88, 5), (-102, 90, 8), (-116, 97, 10), (-140, 109, 11), (-178, 115, 12), (152, 117.4, 14), (137, 115.9, 14)], [(-105, f(105), 0), (-110, 93, 4), (-119, 100, 7), (-133, 109, 9), (-154, 115.5, 11), (-178, 117, 12), (154, 118, 13), (137, 116, 14)], [(-113, f(113), 0), (-119, 110, 5), (-130, 112, 8), (-150, 117, 10), (-178, 119, 11), (155, 118.5, 13), (137, 116, 14)], [(-126, f(126), 0), (-134, 128, 5), (-150, 127, 8), (-172, 125, 10), (164, 122, 12), (148, 119, 13), (136.5, 116.5, 14)], [(-150, f(150), 0), (-158, 138, 5), (-174, 133, 8), (168, 127, 10), (150, 121, 13), (136, 117, 14)], [(180, f(180), 0), (174, 139, 5), (162, 132, 8), (150, 125, 11), (136, 117.4, 14)], [(150, f(150), 0), (147, 138, 5), (142, 129, 9), (135, 117.8, 14)], [(128, f(128), 0), (129, 128, 5), (131, 122, 9), (133.5, 117, 14)]]
        up = [away[0], [(-30, 50, 0), (-52, 49, 13), (-86, 62, 17), (-120, 76, 18), (-160, 90, 18), (166, 102, 17), (138, 114.6, 14)], [(-34, 40, 0), (-70, 40, 16), (-112, 53, 19), (-150, 70, 20), (174, 87, 20), (154, 102, 18), (138, 114, 14)], [(-48, 28, 0), (-110, 32, 17), (-152, 48, 20), (178, 66, 21), (160, 84, 21), (146, 101, 18), (137, 114, 14)], [(-100, 22, 2), (-160, 32, 17), (174, 50, 20), (158, 70, 21), (147, 88, 20), (140, 103, 17), (136, 114, 14)]]
        k = dict(SLEEK, w=.0175, thick=.24, small_w=.0085, pts=19, start=.35, root=-.0012, rise=.010, t0=(0, .04), inner_t=(.03, .97), dense=None); return coat(guided(sk, away), 27, 931, base=54, baby=50, **{**k, "inner": ()}) + coat(guided(sk, up), 17, 933, base=36, **k) + [wisps(sk, 939, 11, 4)]
    G = lowered(make) + coat(guided(sk, SIDEP), 24, 935, **{**SLEEK, "w": .0205, "thick": .30, "small_w": .0095, "pts": 22, "base": 44, "start": .45, "root": -.0012, "rise": .012, "inner_t": (.02, .97), "soft": .3, "bend": (.001, .004), "taper": .9})
    c = at(sk, 135, 115, 13); o = unit(np.array([.72, .30, -.62])); A = np.array([c - o * .010, c + o * .016, c + [.026, .004, -.032], [.136, .054, 1.372], [.146, .018, 1.322], [.146, -.034, 1.268], [.137, -.080, 1.200], [.128, -.102, 1.128], [.122, -.106, 1.058]]); A[4:] = out_of(body, A[4:][None], .034)[0]
    G += tail(sk, A, [(0, .0125), (.06, .0180), (.18, .031), (.40, .038), (.68, .036), (.87, .025), (1, .008)], 937, n=20, w=.0180, small_w=.0095, pts=28, t1=(.82, 1.), taper=.78, point=.05, small_t1=(.74, .98), wave=dict(l=.24, a=.007, out=.002, same=1., grow=(.35, .8)), flick=(0, .006))
    G += coat(guided(sk, mirror(STRAND), body=body), 5, 940, **LOOSE); return G, dict(scalp=[-.01, .10], tie=band(c + o * .003, o, .0165, .0062), **UP)
STYLES.update(puffs=puffs, french=french, halfup=halfup, blunt=blunt, asymbob=asymbob, bunsfringe=bunsfringe, bunfringe=bunfringe, sidepony=sidepony, **{"puffs-hat": spacebuns_low, "french-hat": braids, "halfup-hat": halfup_low, "bunsfringe-hat": buns_low, "bunfringe-hat": bunfringe_low})
