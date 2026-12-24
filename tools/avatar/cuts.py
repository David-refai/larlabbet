"""The hairstyles, after David's sheet of 22 (2026-12-23); the numbers are his. Each gives (groups of locks, info). info: line = where the hair starts, scalp = how the short hair drawn on the skin
under it grows, tuck = a short style goes in under a hat, tail = a ponytail hangs outside a visor's band, ears = the hair lies over the ears (less than 1: over their upper part, they are laid back that much and the lobes show), puffs = balls of small curls, tie = points and triangles of the hair bands
and beads (tint = their colour, silver = metal), rim = plaits that lie over a hood: between which two heights they are moved out over its edge, each plait in one piece."""
from flow import *
from scipy.ndimage import gaussian_filter, maximum_filter1d
FADED = dict(burn=112, low=4)                              # low: short hair is faded out at the nape, so the line of the hair drawn on the skin lies that many degrees further down than where longer hair ends
def coat(f, n, seed, w=.021, thick=.20, bend=(.001, .004), soft=.35, t0=0, t1=(.96, 1.), taper=.62, point=.10, flick=0, side=0, small=1.2, small_w=.013, small_t0=(0, .30), small_t1=(.84, 1.), lift=(-.001, .002), over=(.002, .005), a=None, b=None, inner=(.35, 9), sink=.006, inner_t=(.02, .90), edge=(.08, .3), hairs=0, roll=(.08, .18), pts=22, tone=(.2, .8), wave=None, cut=None, start=.8, inner_n=22, under_up=.030, root=-.003, rise=.020, base=0, baby=0, clump=None, small_taper=None, rag=0., dense=None, cover=None):
    """a flow covered with hair: the dark layer under it, n wide locks, small times as many narrow ones on top, a few along the first line so that the edge is clean, and some single hairs. base = columns of a smooth sheet for sleek hair, baby = how many fine hairs at the hairline"""
    a, b = f.p0 if a is None else a, f.p1 if b is None else b; r = dict(a=a, b=b, bend=bend, soft=soft, roll=roll, wave=wave, cut=cut, root=root, rise=rise, clump=clump, dense=dense, cover=cover); G = []
    if inner: G.append(under(f, sink, t=inner_t, n=inner_n, a=max(a, f.on(inner[0])), b=min(b, f.on(inner[1])), cut=cut and cut[1] + under_up, dense=dense))
    if base: G.append(under(f, -.0004, t=(0, .985), n=inner_n, a=a, b=b, cols=int(base), tone=.5, tip=(1.5, 2.5), inner=False, rag=rag, dense=dense))
    if baby: G.append(strew(f, baby, a, b, t0=(0, .015), t1=(.18, .5), width=.0032, thick=.5, lift=(.0004, .0016), seed=seed + 4, tone=(.2, .6), start=.35, taper=.3, point=.05, pts=10, K=5, root=-.0008, rise=.006, soft=.4, bend=(0, .002), roll=0))
    G.append(strew(f, n, width=w, thick=thick, lift=lift, t0=t0, t1=t1, seed=seed, tone=(.3, .7), start=start, taper=taper, point=point, flick=flick, side=side, pts=pts, **r))
    if edge: G.append(strew(f, len(edge), p=[f.on(q) for q in edge], width=w * .55, thick=.3, lift=0, seed=seed + 1, soft=soft, bend=bend, tone=(.3, .6), start=.6, taper=taper, point=point, pts=pts, roll=0, wave=wave, cut=cut, root=root, rise=rise, clump=clump))
    if small: G.append(strew(f, int(n * small), width=small_w, thick=thick * 1.4, lift=over, t0=small_t0, t1=small_t1, seed=seed + 2, tone=tone, taper=small_taper or (.80 if cut else min(taper, .5)), point=point, flick=flick, side=side, pts=pts - 2, K=6, start=start * .6, **{**r, "cut": cut and (cut[0] + .022, cut[1] + .045)}))
    if hairs: G.append(strays(f, hairs, a, b, seed=seed + 3, lift=(.002, .004), t1=(.8, .95), flick=0, cut=cut, wave=wave))
    return G
def sides(sk, seed, th0=50., mm=9., end=None, line=None, n=54, back=14., a=48., rag=.22, **k):
    """the short hair round the sides and the back: it starts under the long locks and lies flatter and flatter against the skin, down to the hairline (or to `end` degrees from the top). mm = how far out it lies at the start.
    A smooth sheet with an uneven lower edge, separate locks on it from a little behind the temple, and below them the short hair drawn on the skin, which fades out"""
    L = {**LINE, **(line or {})}; L.pop("low", 0)
    def path(p, mid):
        p = np.asarray(p, float); az = np.where(p > 180, p - 360, p); b = np.abs(az); lo = hairline(az, 0 * az, **L) * 30 + .6 if end is None else np.interp(b, *end); t = np.linspace(0, 1, 22)[None]; up = np.broadcast_to(th0(az) if callable(th0) else th0, az.shape); h = np.broadcast_to(mm(az) if callable(mm) else mm, az.shape) * (.2 + .8 * ss(46, 74, b))
        return sk.at(direction(az[:, None] + (np.sign(az) * back * fall(b, 110, 172))[:, None] * t, up[:, None] + (lo - up)[:, None] * t), (h[:, None] * (1 - ss(0, 1, t)) + .8 * (1 - t) + .3) / 1000)
    f = Flow(path, a, 360 - a, step=4, n=26); f.sk = sk; return [under(f, -.0004, t=(0, .92), n=20, cols=84, tone=.5, tip=(1.5, 2.5), inner=False, rag=rag, near=(1, 2))] + coat(f, n, seed, a=a + 16, b=344 - a, **{**dict(w=.012, thick=.20, soft=.4, bend=(.0005, .003), lift=(-.001, .0015), over=(.0005, .002), t0=(0, .4), t1=(.70, 1.), taper=.45, point=.03, small=1.3, small_w=.007, small_t0=(0, .55), small_t1=(.62, 1.), inner=(), edge=(), pts=14, root=-.001, rise=.01), **k})
SHORT = dict(side=1, burn=107, low=3)
NECK = [[(180, 50, 12), (180, 68, 13), (180, 88, 13), (180, 106, 11), (0, .1385, 1.430, 0), (0, .1190, 1.402, 0), (0, .1045, 1.374, 0), (0, .1035, 1.343, 0)], [(164, 50, 12), (163, 68, 13), (161, 88, 13), (159, 106, 11), (.0480, .1290, 1.430, 0), (.0420, .1110, 1.402, 0), (.0370, .0965, 1.376, 0), (.0370, .0950, 1.346, 0)],
    [(147, 50, 12), (145, 68, 13), (143, 88, 12), (141, 106, 10), (.0890, .1040, 1.430, 0), (.0740, .0880, 1.404, 0), (.0660, .0750, 1.380, 0), (.0640, .0710, 1.354, 0)], [(131, 50, 12), (129, 68, 12), (127, 88, 11), (126, 106, 8), (126, 122, 7), (127, 134, 6), (129, 142, 6), (132, 149, 6)],
    [(114, 50, 12), (113, 66, 12), (113, 80, 9), (114, 96, 5), (113.5, 110, 4), (113, 124, 4), (113.5, 135, 4), (115, 145, 4)]]
def only(groups, side):
    """the locks that grow no further back than `side` degrees from the front; sheets are left as they are"""
    G = []
    for g in groups:
        k = np.abs(angles(unit(g["P"][:, 0] - C))[0]) < side; m = len(k); G.append(g if g.get("sheet") else {q: v[k] if isinstance(v, np.ndarray) and v.shape[:1] == (m,) else v for q, v in g.items()})
    return G
def neck(sk, body, seed, layers=(((.56, .74), (.92, 1.), (.0002, .002), 24), ((.40, .60), (.78, .94), (.001, .0035), 22), ((.22, .42), (.60, .80), (.002, .0045), 20), ((.08, .26), (.42, .62), (.0025, .005), 14)), deep=0., **k):
    """short hair at the back that is long enough to lie down over the edge of the head and on to the neck, from close behind one ear to the other: whole locks, and on them layers that start further and further up. deep = how much further in it begins, in millimetres, where the hair over it is thin. David on the first four: the edge of the head must not show at the nape"""
    L = [[(q[0], q[1], q[2] - deep * fall(q[1], 60, 98)) if len(q) == 3 else q for q in l] for l in NECK]; f = guided(sk, L, body=body, room=.007); g = guided(sk, mirror(L), body=body, room=.007); G = []; k = dict(dict(thick=.40, soft=.25, bend=(.001, .004), taper=(.50, .72), point=(.02, .05), roll=(.04, .16), K=5, swell=.6, tone=(.2, .85), pts=12), **k)
    for i, (l, a, b) in enumerate(((f, f.p0, f.p1), (g, g.p0, g.p1))):
        G += [under(l, .005, t=(.02, .82), cols=26), strew(l, 17, a=a, b=b, width=.0155, lift=(-.004, -.001), t0=(0, .06), t1=(.93, 1.), side=(-.009, .009), flick=(.000, .004), clump=(16, .5, .5), seed=seed + i, **{**k, "pts": 14})]
        for q, (t0, t1, lift, n) in enumerate(layers): G.append(strew(l, n, a=a, b=b, width=.0115, lift=lift, t0=t0, t1=t1, side=(-.010, .010), flick=(.001, .005), seed=seed + 10 + 2 * q + i, **k))
    return G
def short(sk, body):
    """a side parting, combed over in one soft wave (no. 5)"""
    big = guided(sk, [[(-43, 62, 0), (-47, 65, 5), (-53, 74, 6), (-60, 86, 4), (-68, 102, 0)], [(-30, 57.5, 0), (-38, 54, 12), (-51, 58, 15), (-63, 73, 10), (-75, 100, 0)], [(-12, 57, 0), (-18, 50, 16), (-36, 46, 22), (-58, 54, 18), (-74, 73, 11), (-85, 97, 0)],
        [(5, 57, 0), (3, 48, 18), (-14, 40, 26), (-48, 42, 24), (-77, 60, 16), (-90, 80, 8), (-96, 97, 0)], [(18, 57, 0), (19, 47, 19), (6, 36, 27), (-40, 30, 26), (-86, 48, 19), (-103, 72, 11), (-110, 102, 0)], [(28, 56, 0), (33, 45, 18), (30, 30, 26), (-60, 18, 26), (-109, 42, 21), (-121, 72, 13), (-125, 109, 0)],
        [(36, 48, 0), (45, 36, 16), (62, 20, 22), (-150, 22, 23), (-138, 48, 20), (-140, 78, 12), (-142, 116, 0)], [(48, 40, 0), (64, 30, 14), (110, 24, 19), (182, 36, 20), (195, 60, 18), (200, 88, 11), (200, 121, 0)], [(70, 34, 0), (95, 32, 12), (140, 38, 16), (168, 54, 17), (173, 80, 12), (173, 124, 0)]], nape=126)
    small = guided(sk, [[(29, 57, 0), (36, 57.5, 5), (43, 62, 6), (47, 71, 6), (54, 85, 4), (66, 102, 0)], [(31, 53, 0), (42, 54, 11), (53, 62, 12), (61, 75, 9), (72, 100, 0)], [(45, 41, 0), (62, 45, 14), (76, 60, 14), (84, 76, 10), (90, 97, 0)], [(62, 35, 0), (80, 42, 14), (95, 60, 14), (101, 78, 10), (106, 100, 0)],
        [(90, 31, 0), (102, 45, 14), (115, 64, 15), (121, 84, 11), (125, 109, 0)], [(115, 29, 0), (132, 48, 14), (144, 70, 14), (150, 92, 10), (153, 118, 0)], [(135, 31, 0), (165, 46, 11), (182, 66, 12), (187, 92, 9), (187, 123, 0)]], nape=126)
    return only(sides(sk, 7, line=SHORT), 122) + neck(sk, body, 1010) + coat(big, 30, 8, t1=(.84, .98), taper=.55, point=.05) + coat(small, 15, 9, w=.018, t1=(.84, .98), taper=.55, point=.05), dict(scalp=[-.04, .45], line=SHORT, fringe=112)
def quiff(sk, body):
    """chunky locks that stand up from the forehead and lean back, faded sides (no. 2)"""
    top = guided(sk, [[(-47, 66, 0), (-53, 60, 9), (-62, 55, 15), (-75, 52, 17), (-90, 54, 11)], [(-38, 58, 0), (-43, 50, 18), (-53, 42, 28), (-70, 37, 30), (-92, 39, 20)], [(-22, 57, 0), (-26, 46, 25), (-37, 35, 38), (-58, 26, 41), (-95, 27, 30)], [(-6, 57.5, 0), (-8, 46, 28), (-14, 33, 43), (-36, 20, 47), (-100, 16, 36)],
        [(10, 57, 0), (12, 46, 28), (11, 32, 43), (-2, 16, 48), (-130, 8, 38)], [(25, 57, 0), (29, 46, 25), (33, 34, 40), (35, 19, 44), (90, 8, 36)], [(38, 58, 0), (44, 49, 19), (53, 40, 30), (66, 29, 34), (96, 22, 26)], [(47, 66, 0), (53, 59, 9), (62, 53, 16), (77, 48, 19), (98, 47, 11)]])
    half = [[(0, 12, 32), (180, 12, 36), (180, 38, 29), (180, 66, 16), (180, 100, 0)], [(38, 14, 32), (124, 15, 34), (142, 38, 28), (147, 66, 15), (149, 97, 0)], [(64, 20, 29), (102, 25, 29), (112, 45, 22), (116, 66, 12), (118, 90, 0)], [(74, 30, 20), (83, 40, 20), (88, 53, 16), (90, 66, 9), (92, 82, 0)]]; back = guided(sk, half[:0:-1] + [half[0]] + [[(360 - q[0], *q[1:]) for q in l] for l in half[1:]])
    big = dict(thick=.42, bend=(.003, .009), soft=.2, lift=(-.002, .006), over=(.004, .011), taper=.42, point=.03, side=(-.004, .010))
    return only(sides(sk, 19, th0=46, mm=10, end=([48, 70, 110, 180], [73, 77, 84, 98]), n=44, t1=(.55, 1.), small_t1=(.5, 1.), taper=.35, rag=.45), 122) + neck(sk, body, 1030) + coat(back, 30, 20, inner=(.2, 5.8), thick=.26, t1=(.66, 1.), small_t1=(.56, 1.), taper=.45, point=.03) + coat(top, 26, 21, w=.020, t1=(.74, 1.), flick=(.002, .012), small=1.1, small_w=.015, small_t0=(0, .20), small_t1=(.62, 1.), **big) + [strew(top, 10, a=top.on(1.6), b=top.on(5.4), width=.013, thick=.5, t0=(.22, .5), t1=(.62, .9), lift=(.003, .009), flick=(.010, .024), side=(-.012, .012), bend=(.004, .010), taper=.25, point=.02, seed=26, soft=.2)], dict(scalp=[-.03, 1.35], line=FADED, fringe=112)
CHUNKY = dict(thick=.42, bend=(.003, .009), soft=.2, lift=(-.002, .006), over=(.004, .011), taper=.40, point=.03)
def spiky(sk, body):
    """swept over to one side in spiky locks that hang a little over the forehead, shaved sides (no. 11)"""
    big = guided(sk, [[(20, 57, 0), (8, 53, 11), (-6, 58, 17), (-16, 67, 17), (-21, 78, 12)], [(25, 56.5, 0), (9, 47, 20), (-14, 50, 26), (-28, 64, 22), (-33, 81, 14)], [(29, 53, 0), (11, 40, 27), (-24, 41, 32), (-47, 56, 28), (-60, 75, 20)], [(33, 48, 0), (13, 30, 31), (-34, 28, 39), (-67, 44, 37), (-82, 62, 30)],
        [(38, 42, 0), (23, 20, 31), (-50, 16, 42), (-92, 34, 42), (-106, 52, 34)], [(48, 36, 0), (60, 16, 28), (-130, 15, 38), (-130, 38, 34), (-132, 60, 20)], [(62, 34, 0), (100, 24, 22), (160, 27, 30), (-175, 48, 26), (-175, 74, 10)]])
    small = guided(sk, [[(27, 57, 0), (36, 55, 9), (46, 59, 12), (54, 70, 10)], [(33, 50, 0), (46, 49, 14), (60, 57, 17), (70, 70, 15)], [(45, 42, 0), (62, 45, 15), (80, 57, 18), (88, 72, 13)], [(62, 36, 0), (85, 42, 15), (104, 58, 16), (110, 76, 8)], [(90, 30, 0), (112, 42, 15), (128, 60, 16), (134, 82, 6)], [(130, 28, 0), (150, 42, 15), (162, 62, 14), (168, 88, 4)]])
    return coat(big, 17, 31, w=.030, t1=(.80, 1.), flick=(.004, .014), small=.8, small_w=.018, small_t1=(.72, 1.), inner=(1.2, 9), inner_t=(.02, .62), clump=(15., .78, .42), **{**CHUNKY, "taper": .62}) + coat(small, 13, 32, w=.020, t1=(.82, 1.), flick=(.002, .008), small_t1=(.7, 1.), inner=(.6, 9), inner_t=(.02, .62), clump=(15., .75, .42), **{**CHUNKY, "taper": .62}) + [strew(big, 9, a=big.on(1.5), width=.014, thick=.5, t0=(.25, .5), t1=(.70, .95), lift=(.004, .010), flick=(.010, .022), side=(-.012, .012), bend=(.004, .010), taper=.25, point=.02, seed=36, soft=.2)] + neck(sk, body, 1050, deep=7.) + only(sides(sk, 37, th0=lambda a: 18 + 20 * fall(np.abs(a), 40, 75), mm=lambda a: 13 + 13 * np.exp(-((a + 95) / 55.) ** 2), end=([48, 70, 110, 180], [74, 78, 84, 97]), n=54, t1=(.55, 1.), small_t1=(.5, 1.), taper=.35, rag=.40), 122), dict(scalp=[-.03, 1.35], line=FADED, fringe=112)
def sidefringe(sk, body):
    """a layered short cut: from the crown to the front and over to one side, with pointed bangs (no. 16)"""
    f = guided(sk, [[(-47.9, 41.0, 3), (-35, 53, 13), (-22, 65, 16), (-2, 80, 11)], [(-47.4, 40.6, 3), (-23, 48, 17), (0, 62, 19), (24, 82, 12)], [(-47.2, 40.0, 3), (-12, 39, 19), (20, 53, 21), (39, 75, 15), (47, 96, 6)], [(-47.2, 39.4, 3), (-4, 27, 21), (44, 42, 24), (63, 66, 19), (68, 94, 8)], [(-47.9, 39.0, 3), (-30, 14, 20), (90, 40, 23), (101, 68, 17), (103, 97, 4)],
        [(-49.0, 38.8, 3), (-110, 14, 20), (140, 42, 22), (136, 74, 16), (137, 110, 2)], [(-50.5, 39.0, 3), (-120, 24, 19), (-178, 50, 21), (173, 82, 14), (173, 119, 1)], [(-51.5, 39.4, 3), (-108, 36, 17), (-143, 62, 18), (-150, 90, 12), (-150, 116, 1)], [(-51.5, 40.0, 3), (-90, 47, 15), (-108, 68, 15), (-113, 97, 3)], [(-50.5, 40.8, 3), (-69, 54, 14), (-79, 74, 13), (-83, 96, 4)], [(-49.6, 41.0, 3), (-55, 55, 12), (-60, 72, 11), (-67, 90, 5), (-73, 101, 1)], [(-48.8, 41.2, 3), (-46, 54, 10), (-47, 67, 9), (-50, 82, 5), (-58, 98, 1)]], nape=126)
    return only(sides(sk, 40, th0=54, mm=10, line=SHORT), 122) + neck(sk, body, 1070) + coat(f, 44, 41, w=.020, thick=.30, soft=.3, bend=(.002, .006), lift=(-.002, .004), over=(.003, .008), t1=(.90, 1.), taper=.45, point=.04, small=1.1, small_t1=(.74, 1.), flick=(0, .004), inner=(.3, 10.7), start=.5, inner_t=(.0, .84)), dict(scalp=[-.04, .45], line=SHORT, fringe=112)
MOP = [[[(8, 57, 0), (2, 50, 20), (-6, 56, 27), (-10, 68, 23), (-14, 80, 15)], [(9, 54, 0), (-4, 43, 26), (-20, 50, 31), (-30, 66, 27), (-36, 84, 18)], [(10, 48, 0), (-10, 32, 30), (-38, 42, 34), (-54, 64, 30), (-60, 90, 24)], [(12, 40, 0), (-14, 19, 31), (-62, 32, 36), (-76, 60, 38), (-80, 84, 37), (-81, 97, 32)],
        [(18, 30, 0), (-60, 10, 30), (-98, 34, 35), (-102, 64, 38), (-103, 90, 35), (-104, 110, 26)], [(60, 18, 6), (-150, 14, 30), (-130, 40, 33), (-128, 70, 30), (-127, 104, 24), (-126, 126, 14)], [(120, 20, 8), (170, 22, 28), (-160, 46, 31), (-156, 76, 27), (-154, 108, 20), (-153, 130, 10)], [(150, 26, 10), (178, 40, 28), (180, 66, 28), (180, 96, 22), (180, 128, 10)]],
    [[(10, 57, 0), (16, 50, 18), (25, 53, 25), (33, 64, 22), (38, 80, 16)], [(11, 52, 0), (22, 43, 25), (38, 50, 30), (49, 66, 27), (54, 88, 21)], [(12, 45, 0), (30, 33, 29), (54, 42, 34), (67, 62, 31), (71, 92, 25), (72, 110, 18)], [(14, 36, 0), (45, 22, 30), (78, 36, 35), (86, 62, 38), (89, 86, 36), (90, 101, 30)],
        [(25, 26, 3), (85, 20, 30), (106, 42, 34), (110, 70, 37), (112, 96, 31), (113, 117, 21)], [(90, 20, 8), (128, 30, 30), (138, 54, 32), (140, 82, 27), (141, 112, 19), (141, 128, 10)], [(135, 24, 10), (160, 40, 29), (166, 64, 30), (168, 92, 24), (168, 118, 14), (168, 130, 9)]]]
def messy(sk, body):
    """a mop of thick curls, cut in layers: every lock swings from the parting to its own length and turns its tip out and up again (no. 3)"""
    G = only(sides(sk, 50, th0=58, mm=13, line=SHORT, n=40), 122) + neck(sk, body, 1090)
    for i, (m, n) in enumerate(zip(MOP, (17, 14))):
        f = guided(sk, m, nape=126); G.append(under(f, .012, t=(.02, .72)))
        for q, (t1, lift) in enumerate((((.88, 1.), (-.005, .001)), ((.70, .88), (-.001, .004)), ((.52, .72), (.002, .007)), ((.36, .54), (.004, .010)))):
            G.append(strew(f, n - q, width=.0255 - .001 * q, thick=.48, lift=lift, t1=t1, flick=(.010, .025), hook=(.03, .14), side=(-.020, .020), wave=dict(l=.098, a=.0125, out=.006, same=.75, lag=.030, grow=(.10, .45)), bend=(.001, .005), soft=.2, taper=.66, point=.03, start=.5, roll=(.04, .16), seed=52 + 9 * i + q, tone=(.25, .8), K=7, pts=34 - 4 * q))
        G.append(strew(f, n, width=.0095, thick=.6, lift=(.004, .010), t0=(0, .3), t1=(.45, 1.), flick=(.008, .022), hook=(.03, .12), side=(-.02, .02), wave=dict(l=.098, a=.0125, out=.006, same=.6, lag=.030, grow=(.10, .45)), soft=.2, taper=.6, point=.03, seed=57 + 9 * i, tone=(.4, .9), roll=.0, K=5, pts=30))
    return G, dict(scalp=[-.04, .45], line=SHORT, fringe=112)
def curtain(sk, body):
    """a middle parting, hair to the cheekbones and short at the back"""
    half = [[(.5, 57, 0), (6, 47, 17), (20, 50, 24), (33, 63, 20), (42, 80, 14), (49, 94, 8)], [(.5, 50, 0), (14, 38, 23), (38, 46, 27), (54, 64, 23), (62, 84, 16), (67, 101, 7)], [(1, 42, 0), (26, 27, 25), (62, 42, 28), (76, 64, 24), (81, 86, 15), (83, 99, 8)], [(2, 30, 0), (55, 22, 26), (90, 44, 28), (98, 68, 24), (102, 90, 14), (104, 103, 5)], [(10, 14, 4), (110, 20, 26), (125, 46, 27), (130, 72, 22), (133, 96, 11), (134, 114, 1)], [(150, 10, 8), (158, 30, 24), (162, 54, 24), (164, 80, 18), (165, 104, 7), (165, 121, 0)], [(178, 18, 10), (179, 38, 23), (180, 60, 22), (180, 86, 15), (180, 110, 5), (180, 124, 0)]]
    k = dict(w=.021, thick=.30, soft=.3, bend=(.002, .006), lift=(-.002, .004), over=(.003, .008), t1=(.92, 1.), taper=.5, point=.05, small_t1=(.78, 1.), flick=(0, .005), pts=24, start=.45, inner_t=(.02, .70))
    return sides(sk, 60, th0=56, mm=11, line=SHORT, n=44) + coat(guided(sk, half, nape=126), 25, 61, **k) + coat(guided(sk, mirror(half), nape=126), 25, 62, **k), dict(scalp=[-.04, .45], line=SHORT, fringe=112)
# ---------- long hair ----------
PART = dict(root=-.0012, rise=.010, start=.6)                       # hair at a parting comes out at once, so that only a thin line of skin is seen
LONG = [[(.4, 56.6, 0), (13, 53, 12), (29, 59, 18), (40, 73, 18), (.122, -.092, 1.50, 0), (.135, -.098, 1.42, 0), (.130, -.108, 1.33, 0), (.118, -.118, 1.24, 0), (.110, -.120, 1.14, 0)], [(.4, 50, 0), (20, 41, 17), (44, 52, 23), (58, 72, 24), (.150, -.062, 1.50, 0), (.168, -.066, 1.41, 0), (.168, -.082, 1.32, 0), (.155, -.098, 1.23, 0), (.148, -.102, 1.13, 0)],
    [(.6, 40, 0), (35, 32, 18), (66, 50, 25), (77, 74, 27), (.172, -.020, 1.49, 0), (.192, -.020, 1.40, 0), (.196, -.036, 1.31, 0), (.188, -.060, 1.22, 0), (.180, -.066, 1.13, 0)], [(1, 20, 4), (68, 25, 19), (89, 50, 27), (95, 77, 29), (.180, .030, 1.48, 0), (.198, .034, 1.39, 0), (.204, .040, 1.30, 0), (.200, .060, 1.21, 0), (.190, .080, 1.13, 0)],
    [(170, 5, 5), (112, 28, 20), (113, 55, 26), (116, 81, 27), (.152, .090, 1.46, 0), (.166, .100, 1.37, 0), (.170, .108, 1.28, 0), (.165, .125, 1.19, 0), (.155, .140, 1.10, 0)], [(179, 25, 0), (142, 42, 20), (140, 66, 25), (142, 91, 25), (.100, .138, 1.42, 0), (.108, .150, 1.33, 0), (.110, .165, 1.24, 0), (.108, .170, 1.14, 0), (.106, .172, 1.06, 0)],
    [(179.6, 40, 0), (176, 54, 19), (178, 77, 23), (181, 99, 23), (-.006, .160, 1.40, 0), (-.008, .176, 1.31, 0), (-.008, .190, 1.22, 0), (-.008, .192, 1.12, 0), (-.008, .192, 1.04, 0)]]
# long hair that hangs loose, one half of it: FRONT falls beside the face, not over it, so that its whole round shows from the front (David 2026-12-23), and goes in front of the shoulder; BACK goes down behind it. They meet over the ear and part on the shoulder
FRONT = [[(.4, 56.6, 0), (15, 55.5, 7), (32, 59, 10), (47, 69, 10), (58, 84, 8), (64, 98, 8), (.131, -.048, 1.43, 0), (.138, -.052, 1.36, 0), (.129, -.074, 1.28, 0), (.110, -.096, 1.20, 0), (.098, -.104, 1.10, 0)],
    [(.4, 50, 0), (22, 44, 9), (46, 54, 14), (62, 72, 16), (74, 93, 17), (.156, -.016, 1.43, 0), (.161, -.022, 1.36, 0), (.154, -.052, 1.28, 0), (.137, -.086, 1.20, 0), (.122, -.098, 1.10, 0)],
    [(.6, 38, 0), (36, 36, 10), (66, 52, 16), (80, 74, 20), (88, 94, 22), (.170, .012, 1.43, 0), (.174, .012, 1.36, 0), (.172, -.014, 1.285, 0), (.159, -.070, 1.20, 0), (.144, -.088, 1.10, 0)],
    [(1, 20, 4), (70, 28, 10), (88, 52, 16), (98, 76, 21), (102, 95, 23), (.172, .042, 1.43, 0), (.176, .046, 1.36, 0), (.176, .034, 1.29, 0), (.174, -.020, 1.225, 0), (.164, -.066, 1.13, 0)]]
BACK = [[(1, 20, 4), (70, 28, 9), (88, 52, 15), (98, 76, 20), (102, 95, 22), (.169, .042, 1.43, 0), (.171, .050, 1.36, 0), (.168, .070, 1.29, 0), (.158, .110, 1.22, 0), (.148, .128, 1.12, 0)],
    [(170, 5, 5), (112, 28, 10), (115, 55, 15), (119, 81, 19), (123, 102, 21), (.142, .106, 1.41, 0), (.144, .118, 1.34, 0), (.142, .134, 1.27, 0), (.136, .146, 1.19, 0), (.128, .150, 1.09, 0)],
    [(179, 25, 0), (142, 40, 11), (142, 65, 16), (145, 91, 19), (148, 109, 21), (.088, .150, 1.39, 0), (.092, .162, 1.32, 0), (.093, .172, 1.24, 0), (.090, .176, 1.15, 0), (.086, .172, 1.05, 0)],
    [(179.6, 40, 0), (176, 52, 11), (178, 76, 16), (181, 97, 20), (181, 112, 22), (-.006, .168, 1.375, 0), (-.008, .180, 1.30, 0), (-.008, .188, 1.22, 0), (-.008, .190, 1.13, 0), (-.008, .186, 1.03, 0)]]
def halves(sk, body, lines, up=1., wide=0., turn=0., room=.027, part=0., crest=0., drape=0., edge=5.5):
    """both halves of long hair that falls from a parting; up = how high it lies on the head, wide = how much further out it hangs at the sides (metres), turn = the parting moved a little to one side (degrees).
    part = a real side parting: how many degrees over to the figure's right (minus: left) it lies, straight from the forehead to the crown; the side that gets most of the hair then rises `crest` millimetres higher where it leaves the parting. drape = how many degrees further in over the temple and the side of the face it falls. edge = how many degrees below the hairline the hair over the forehead comes near the parting; minus: above it, so that the forehead shows up to a point there. up can be one number for each side"""
    ups = np.broadcast_to(up, 2)
    def over(q, s):
        if not part: return q
        if len(q) == 4: return q[0], q[1] - .0011 * drape * float(ss(1.30, 1.40, q[2]) * fall(q[1], -.03, .03)), *q[2:]
        if q[1] is not None: q = (q[0] - s * drape * float(ss(56, 68, q[1]) * fall(abs(q[0]), 60, 100)), *q[1:])
        d = direction(float(q[0]), float(60 if q[1] is None else q[1])); v = np.degrees(np.arctan2(d[0], d[2])); k = float((fall(abs(v), 25, 100) if s * part > 0 else fall(abs(v), 0, 45)) * fall(d[1], .15, .70)); w = np.radians(v - part * k); r = np.hypot(d[0], d[2]); a, t = (float(x) for x in angles(np.array([r * np.sin(w), d[1], r * np.cos(w)]))); heavy = float(s * part > 0); t = t if q[1] is None else t + (q[1] - t) * float(ss(44, 53, q[1]) * fall(d[1], -.2, .2))      # along the forehead the hair stays at the hairline
        rim = 0. if q[1] is None else float(ss(50, 55, q[1]) * ss(2, 7, q[2]) * fall(abs(v), 50, 85) * fall(d[1], -.45, 0)); t = t if q[1] is None else t + edge * rim      # ... or a little below it, in one round curve from the parting, so that no bare strip shows under the hair that rises
        return a, q[1] if q[1] is None else t, q[2] + heavy * crest * (1 - .6 * rim) * float(ss(0, 8, q[2]) * fall(abs(v), 45, 95) * fall(d[1], -.70, .05))
    def fit(l, s): up = ups[0 if s > 0 else 1]; return [over((s * q[0] + turn * fall(q[1], 30, 75) * fall(abs(q[0]), 60, 130), q[1], q[2] * up) if len(q) == 3 else (s * (q[0] + wide * ss(1.52, 1.40, q[2]) * ss(.02, .12, q[0])), *q[1:]), s) for q in l]
    def root(l, s): return [(l[0][0] - 1.8 * s * ss(12, 30, l[0][1]), *l[0][1:]), *l[1:]]
    return [guided(sk, [root(fit(l, s), s) for l in lines], body=body, n=72, room=room) for s in (1, -1)]
def loose(sk, body, seed, back, front, side, n=(13, 11, 5), low=.03, tip=(.010, .026), lines=(FRONT, BACK), up=1., wide=0., turn=0., calm=1., part=0., crest=0., drape=0., edge=5.5, **k):
    """long hair in layers: back, front and side = between which heights it ends down the back, in front of the shoulder and on the shoulder itself. Under the back and the front lies one more layer, `low` metres longer, so that the ends are not one row of teeth.
    tip = how far the ends turn to the side: outwards at the back, inwards in front; calm = how much of the waves' swing outwards is left at the back (long waves cut through each other there)"""
    G = []; q = dict(lift=(-.009, -.006), t0=(0, .1), tone=(.2, .5), K=6, width=k["w"], **{a: b for a, b in k.items() if a in ("thick", "soft", "bend", "taper", "point", "pts", "dense", "roll", "root", "rise", "start", "wave", "flick")}); less = lambda c: (c[0] - low, c[1] - low)
    for i, (f, b) in enumerate(zip(*(halves(sk, body, l, up=up, wide=wide, turn=turn, part=part, crest=crest, drape=drape, edge=edge) for l in lines))):
        to = lambda u, v, i=i: (-v, -u) if i else (u, v); out, in_ = to(*tip), to(-tip[1], -tip[0])
        if k.get("wave"): w = dict(k["wave"], phase=(seed + 2.1 * i, 0), turn=k["wave"].get("turn", 0) * (2 * i - 1)); kf, qf = dict(k, wave=w), dict(q, wave=w); w = dict(w, phase=(seed + 2.1 * i, f.p1), out=w["out"] * calm); kb, qb = dict(k, wave=w), dict(q, wave=w)
        else: kf, qf, kb, qb = k, q, k, q
        G += coat(b, n[0], seed + i, cut=back, side=out, **kb) + [strew(b, n[0] - 1, cut=less(back), side=out, seed=seed + 10 + i, **qb)]
        G += coat(f, n[1], seed + 2 + i, b=f.on(2.6), cut=front, side=in_, inner=(.05, 9), **kf) + [strew(f, int(n[1] * .7), b=f.on(2.4), cut=less(front), side=in_, seed=seed + 12 + i, **qf)] + coat(f, n[2], seed + 4 + i, a=f.on(2.1), cut=side, **kf)
    return G
def long_(sk, body):
    """straight and smooth, a middle parting; it falls beside the face and parts at the shoulder (no. 7)"""
    k = dict(w=.025, thick=.26, soft=.4, bend=(.001, .004), taper=(.76, .92), point=(.02, .10), roll=(.05, .12), pts=34, dense=(1.56, 1.44, 2.5), **PART)
    G = loose(sk, body, 71, (1.05, 1.15), (1.09, 1.17), (1.23, 1.27), clump=(36, .55, .60), lift=(-.002, .003), over=(.002, .005), under_up=.09, small=.5, small_t0=(0, .4), small_w=.012, small_t1=(.93, 1.), small_taper=.86, sink=.007, **k)
    for i, f in enumerate(halves(sk, body, FRONT)): G.append(strew(f, 4, a=f.on(.1), b=f.on(1.5), cut=(1.30, 1.37), side=(-.012, -.004) if i else (.004, .012), lift=(.003, .006), tone=(.35, .7), seed=79 + i, width=.021, **{**{a: b for a, b in k.items() if a != "w"}, "thick": .34}))
    return G, dict(scalp=[-.01, .12], ears=1)
WAVES = dict(w=.0265, thick=.38, soft=.2, bend=(.001, .003), lift=(-.003, .004), over=(.003, .007), taper=(.80, .92), point=(.02, .07), under_up=.080, small=.55, small_t0=(0, .45), small_w=.012, small_t1=(.95, 1.), pts=44, dense=(1.52, 1.08, 2.2), sink=.0085, inner_n=30, **PART)
def wavy(sk, body):
    """big soft waves from a middle parting, down to the chest (no. 8)"""
    return loose(sk, body, 81, (1.09, 1.16), (1.12, 1.18), (1.23, 1.27), up=1.35, wide=.010, wave=dict(l=.155, a=.0200, out=.0110, same=1., grow=(.24, .50), lag=.005, turn=1.57), flick=(0, .012), clump=(44, .5, .55), n=(11, 9, 4), tip=(.002, .012), **WAVES), dict(scalp=[-.01, .12], ears=1)
def bangs(sk, seed, lines, n=12, **k): return coat(guided(sk, lines), n, seed, **{**dict(w=.020, thick=.30, soft=.25, bend=(.001, .004), lift=(-.001, .004), over=(.002, .006), t1=(.92, 1.), taper=.66, point=.03, small=.6, small_w=.011, small_t1=(.88, 1.), pts=20, inner=(.1, 9), inner_t=(.02, .72)), **k})
def wavyfringe(sk, body):
    """long waves with soft bangs, open in the middle (no. 20)"""
    G = loose(sk, body, 91, (1.14, 1.20), (1.17, 1.22), (1.24, 1.28), up=1.30, wide=.008, wave=dict(l=.140, a=.0185, out=.0100, same=1., grow=(.26, .52), lag=.005, turn=1.57), flick=(0, .014), clump=(44, .5, .55), n=(11, 8, 4), tip=(.002, .012), **{**WAVES, "pts": 42, "dense": (1.52, 1.12, 2.3)})
    B = [[(.5, 34, 4), (1, 48, 18), (2, 60, 22), (6, 76, 15)], [(1, 34, 4), (8, 49, 20), (13, 66, 23), (22, 84, 14)], [(2, 34, 4), (17, 47, 21), (27, 67, 23), (38, 91, 14)], [(3, 34, 4), (27, 43, 22), (41, 64, 24), (52, 98, 16)]]; q = dict(n=10, w=.021, taper=.62, small_t1=(.70, .92), clump=(.42, .75, .45), bend=(.001, .003), t1=(.90, 1.))
    return G + bangs(sk, 93, B, **q) + bangs(sk, 94, mirror(B), **q), dict(scalp=[-.01, .12], ears=1)
def shoulder(sk, body):
    """loose waves that end at the shoulders, a side parting"""
    return loose(sk, body, 101, (1.25, 1.30), (1.25, 1.30), (1.25, 1.29), up=1.20, wide=.006, turn=22, wave=dict(l=.160, a=.0150, out=.0080, same=1., grow=(.24, .52), lag=.005, turn=1.57), flick=(.002, .018), clump=(44, .5, .55), n=(11, 8, 4), tip=(.002, .012), **{**WAVES, "pts": 32, "dense": (1.54, 1.24, 1.7)}), dict(scalp=[-.01, .12], ears=1)
def layers(sk, body):
    """long and layered: curtain bangs that open in the middle and sweep out to the cheekbones, a layer that turns out at the chin, soft ends on the chest (after the Snapchat picture David compared with, 2026-12-23)"""
    k = {**WAVES, "pts": 36, "dense": (1.56, 1.42, 2.)}; w = dict(l=.27, a=.015, out=.014, same=1., grow=(.33, .62), lag=.003, turn=1.57)
    G = loose(sk, body, 191, (1.07, 1.14), (1.09, 1.16), (1.22, 1.27), up=1.30, wide=.008, wave=w, calm=.25, flick=(.004, .024), clump=(46, .5, .55), n=(11, 9, 4), tip=(.004, .016), **k)
    for i, f in enumerate(halves(sk, body, FRONT, up=1.30, wide=.008)):
        to = lambda u, v, i=i: (-v, -u) if i else (u, v); q = dict(wave=dict(w, phase=(191 + 2.1 * i, 0), turn=1.57 * (2 * i - 1)), t0=(.08, .15), thick=.42, taper=.80, point=.03, soft=.25, bend=(.001, .003), big=3, pts=25, tone=(.35, .75), **PART)
        G += [strew(f, 5, a=f.on(.7), b=f.on(2.), cut=(1.31, 1.36), width=.026, lift=(.008, .013), flick=(.032, .050), side=to(-.004, .010), seed=205 + i, **q), strew(f, 4, a=f.on(.05), b=f.on(.9), cut=(1.26, 1.31), width=.025, lift=(.006, .010), flick=(.014, .024), side=to(-.034, -.018), seed=211 + i, **q)]
    B = [[(.4, 49, 4), (2.6, 55.5, 17), (8, 63.5, 26), (18, 73.5, 29), (33, 85, 26), (49, 96, 24)], [(.6, 39, 3), (9, 45, 23), (22, 55, 31), (36, 68, 32), (51, 82, 29), (64, 96, 30)], [(.8, 31, 3), (17, 37, 23), (38, 47, 32), (56, 61, 35), (70, 78, 35), (80, 95, 38)]]
    q = dict(n=9, w=.024, thick=.34, over=(.004, .008), taper=.72, point=.03, small_t1=(.80, .98), clump=(40, .6, .5), bend=(.001, .003), t1=(.90, 1.), flick=(.004, .014), pts=24)
    return G + bangs(sk, 207, B, **q) + bangs(sk, 208, mirror(B), **q), dict(scalp=[-.01, .12], ears=1, fringe=90)
def bob(sk, body):
    """a smooth bob to the jaw that turns in at the ends, with bangs swept to one side (no. 6)"""
    L = [[(0, 46, 4), (28, 45, 14), (46, 61, 18), (57, 80, 18), (.136, -.066, 1.47, 0), (.147, -.069, 1.41, 0), (.139, -.078, 1.35, 0), (.110, -.082, 1.312, 0)], [(0, 36, 4), (45, 38, 15), (70, 60, 21), (78, 84, 27), (.176, -.024, 1.45, 0), (.188, -.024, 1.39, 0), (.170, -.036, 1.345, 0), (.136, -.044, 1.318, 0)], [(0, 24, 4), (80, 34, 16), (96, 62, 23), (98, 88, 30), (.182, .040, 1.44, 0), (.192, .045, 1.38, 0), (.172, .045, 1.340, 0), (.136, .040, 1.322, 0)],
        [(170, 5, 5), (122, 34, 17), (128, 66, 22), (129, 92, 25), (.140, .116, 1.42, 0), (.148, .122, 1.37, 0), (.130, .114, 1.337, 0), (.100, .096, 1.320, 0)], [(178, 15, 6), (160, 41, 18), (159, 72, 21), (159, 98, 21), (.062, .156, 1.41, 0), (.066, .164, 1.365, 0), (.058, .150, 1.334, 0), (.046, .126, 1.318, 0)], [(179, 22, 9), (180, 46, 18), (180, 76, 20), (180, 102, 19), (-.006, .163, 1.40, 0), (-.006, .170, 1.360, 0), (-.006, .154, 1.332, 0), (-.006, .130, 1.316, 0)]]
    k = dict(w=.028, thick=.17, soft=.45, bend=(.001, .003), lift=(-.002, .002), over=(.002, .005), t1=(.97, 1.), taper=.90, point=.30, small=.8, small_t0=(0, .4), small_w=.015, small_t1=(.93, .985), small_taper=.86, pts=36, dense=(1.56, 1.32, 2.), sink=.007, inner_t=(.02, .90), roll=(.05, .12), start=.6); G = []
    for i, m in enumerate((L, mirror(L))): G += coat(guided(sk, m, n=60), 23, 111 + i, **k)
    return G + bangs(sk, 113, [[(-14, 45, 6), (-11, 54, 17), (-7, 66, 20), (3, 81, 13)], [(-13, 43, 6), (-3, 50, 19), (9, 64, 21), (23, 82, 13)], [(-12, 41, 6), (6, 44, 20), (24, 59, 22), (39, 83, 14)], [(-11, 38, 6), (16, 37, 20), (40, 54, 23), (54, 86, 18)]], n=13) + bangs(sk, 115, [[(-15, 45, 6), (-20, 54, 16), (-27, 66, 18), (-38, 85, 12)], [(-16, 43, 6), (-27, 50, 18), (-39, 63, 20), (-52, 87, 16)]], n=6, inner=(.1, 1)), dict(scalp=[-.01, .12], ears=1)
# ---------- hair that is put up ----------
ARCH = dict(arch=1)
def drawn(f, n, seed, w=.024, fine=1., sink=.0100, a=None, b=None, **k):
    """hair that is drawn up by hand in a few thick, rounded locks (n of them, w = half their width) with dark gaps between them and some thin strands (fine = how many for each lock), sink = how deep the dark layer lies, None: there is hair under them already"""
    q = dict(a=a, b=b, soft=.14, bend=(.001, .003), root=-.0012, rise=.012, t0=(0, .012), t1=(.985, 1.), pts=22, taper=.86, point=.5)
    return ([] if sink is None else [under(f, sink, t=(.02, .97), n=22, a=a, b=b)]) + [strew(f, n, **{**q, "width": w, "thick": .75, "high": .0135, "cover": 1.32, "K": 12, "big": 7, "loose": .28, "lift": (-.0045, .0005), "roll": (.0, .05), "start": .80, "tone": (.1, .9), "seed": seed, **k}), strew(f, int(n * fine), **{**q, "width": .0062, "thick": .6, "K": 5, "t0": (0, .25), "lift": (.004, .008), "roll": (.02, .10), "start": .5, "tone": (.2, .95), "seed": seed + 1})]
def pulled(sk, tie, seed, n=34, thick=.010, w=.017, rise=.004, back=None, by_hand=0, **k):
    """hair combed back from the whole hairline to one place; gives the locks, the place and which way is out. by_hand = so many thick locks instead of smooth hair (`drawn`)"""
    f = Flow(gatherpath(sk, tie, line=ARCH, thick=thick, rise=rise, start=1.4, fan=.075), 0, 360, step=3, n=40, calm=1); c = sk.at(direction(*tie)[None], np.array([thick + .010]))[0]
    G = coat(f, n, seed, **{**dict(w=w, thick=.16, soft=.45, bend=(.0005, .002), lift=(-.0010, .0015), over=(.001, .003), t1=(.99, 1.), taper=.9, point=.5, small=1., small_w=.008, small_t0=(0, .35), small_t1=(.97, 1.), edge=(), inner=(0, 99), inner_t=(.03, .97), sink=.004, roll=(.03, .09), root=-.0015, rise=.012, pts=18, t0=(.0, .06), base=110, baby=110, start=.3), **k})
    if by_hand: G = G + drawn(f, by_hand, seed + 9, sink=None, start=.22, t0=(.005, .05), lift=(-.0025, .0015), rise=.030)
    return G, c, unit(c - C)
def tail(sk, line, R, seed, n=22, wave=None, flat=1., **k):
    """a tail of hair along a curve; R = (place, radius) pairs"""
    A = curve_(line, 48); t = np.linspace(0, 1, 48); path, nrm = bundle(A, np.interp(t, *zip(*R)), flat=flat); f = Flow(path, 0, 360, step=15, n=48); f.N = nrm(f.G)
    return coat(f, n, seed, **{**dict(w=.014, thick=.36, soft=.25, bend=(.001, .004), lift=(-.004, .003), over=(.002, .006), t1=(.88, 1.), taper=.70, point=.04, small=.8, small_w=.009, small_t0=(0, .4), small_t1=(.8, 1.), edge=(), inner=(0, 99), inner_t=(0, .80), sink=.006, root=-.001, rise=.004, pts=26, wave=wave, flick=(0, .006)), **k})
def tendril(P, w=.0045, thick=.5, seed=1, n=26, curl=.006, l=.05, soft=.2):
    """single locks through a few points (metres), with a soft curl"""
    r = np.random.default_rng(seed); Q = np.array([curve_(q, n) for q in P]); far = np.concatenate([np.zeros((len(Q), 1)), np.cumsum(np.linalg.norm(np.diff(Q, axis=1), axis=-1), 1)], 1); s = np.linspace(0, 1, n)[None]; N = hullnormal(Q); T = unit(np.gradient(Q, axis=1)); S = np.cross(T, N); f = 2 * np.pi * far / l + r.uniform(0, 6.28, (len(Q), 1)); g = ss(.15, .6, s)
    Q = Q + S * (curl * g * np.sin(f))[..., None] + N * (curl * .6 * g * np.cos(f))[..., None]; W = np.broadcast_to(np.asarray(w, float), len(Q))[:, None] * (.6 + .4 * ss(0, .25, s)) * (1 - .95 * ss(.5, 1, s)); return dict(locks(Q, W, W * thick, N, K=6, tone=r.uniform(.3, .7, len(Q)), tip=(.5, 1.4), rng=r), soft=soft)
def at(sk, az, th, mm): return sk.at(direction(np.array([az], float), np.array([th], float)), np.array([mm / 1000.]))[0]
def front_locks(sk, seed=1, w=.005, low=1.375, spread_=.004, **k):
    """a few thin locks left loose in front of each ear"""
    P = []
    for s in (1, -1): P += [[at(sk, 50 * s, 64, 6), at(sk, 57 * s, 76, 12), np.array([.129 * s, -.072, 1.475]), np.array([(.133 + spread_) * s, -.078, 1.425]), np.array([.122 * s, -.082, low])], [at(sk, 54 * s, 68, 5), at(sk, 61 * s, 79, 9), np.array([.137 * s, -.058, 1.480]), np.array([.139 * s, -.062, 1.440]), np.array([.133 * s, -.066, low + .035])]]
    return tendril(P, [w, w * .6, w, w * .6], seed=seed, **k)
def wisps(sk, seed, n=13, long=6):
    """fine short hairs that hang loose at the nape: hair that is combed up has no sharp edge there"""
    def path(p, mid): az = np.asarray(p, float)[:, None]; t = np.linspace(0, 1, 12)[None]; return sk.at(direction(az, hairline((az + 180) % 360 - 180, 0 * az, **LINE) * 30 - 2.5 + long * t), .0006 + .0014 * t)
    return strew(Flow(path, 124, 236, step=4, n=12, calm=0), n, t0=(0, .2), t1=(.55, 1.), width=.00045, thick=.8, lift=(.0002, .0016), bend=(.001, .003), side=(-.009, .009), loose=1., root=-.001, rise=.004, start=1., taper=.2, point=.05, big=3, pts=8, K=4, roll=0, soft=.4, tone=(.5, 1.), seed=seed)
def burns(sk, seed, first=64, n=8):
    """the hair in front of the ears when it is put up: from the edge of the sideburn, beginning `first` degrees round, it is combed back and in under the rest, and close to the ear up over it"""
    a, t, _, _ = LINE["ear"]; G = []; low = lambda q: float(hairline(q, 0., **LINE, **ARCH, skin=True)) * 30 - 1.2; L = []
    for u in np.linspace(0, 1, 6): q = first + (a - 1.5 - first) * u; s = low(q); L.append([(q, s, 0), (q + 6 - 5.5 * u, s - 8 + (t + 12 - s) * u, 2.2), (q + 16 - 10 * u, s - 15 + (t + 11 - s) * u, 4 - 1.4 * u), (q + 32 - 12 * u, s - 21 + (t + 13 - s) * u, 5 - 6 * u)])
    for i, m in enumerate((L, mirror(L))): f = guided(sk, m, n=24); k = dict(bend=(.0004, .0016), soft=.45, root=-.0016, rise=.012, start=.12, roll=(.03, .09)); G += [strew(f, n, width=.0115, thick=.16, lift=(0, .0012), t0=(0, .06), t1=(.94, 1.), taper=.6, point=.1, pts=14, K=6, tone=(.3, .7), seed=seed + 2 * i, **k), strew(f, n + 2, width=.0052, thick=.24, lift=(.0008, .0022), t0=(0, .12), t1=(.7, 1.), taper=.6, point=.1, pts=12, K=5, tone=(.2, .9), seed=seed + 2 * i + 1, **k)]
    return G
def band(c, axis_, R, r, **k): return ring(c, axis_, R, r, **k)
def joined(parts):
    """several small meshes as one"""
    k = np.cumsum([0] + [len(p[0]) for p in parts]); return np.concatenate([p[0] for p in parts]), np.concatenate([p[1] + a for p, a in zip(parts, k)])
def pony(sk, body):
    """combed up sleek to a high ponytail that swings out to one side and down to the shoulder (no. 9)"""
    G, c, o = pulled(sk, (180, 30), 121, n=38, thick=.012); o = unit(o + [.02, .25, .25]); q = c + o * .010
    T = tail(sk, [q - o * .010, q + o * .022, q + [.022, .044, .028], q + [.074, .064, .008], q + [.128, .062, -.070], q + [.152, .052, -.175], q + [.146, .046, -.295], q + [.140, .038, -.390], q + [.168, .026, -.470]], [(0, .015), (.05, .022), (.17, .040), (.42, .047), (.70, .043), (.88, .030), (1, .010)], 122, n=26, w=.018, small_w=.010, pts=38, t1=(.80, 1.), taper=.78, point=.05, small_t1=(.72, .98), wave=dict(l=.24, a=.009, out=.002, same=1., grow=(.35, .8)), cut=None, flick=(0, .006))
    return G + T + [wisps(sk, 125)], dict(scalp=[-.02, .07], line=ARCH, tie=band(q + o * .002, o, .0165, .0062), tail=.030)
def bun(sk, body):
    """combed up to a round knot on top"""
    G, c, o = pulled(sk, (180, 32), 131, thick=.011); o = unit(o + [0, .1, .15]); q = c + o * .036; p, nrm = ball(q, .052, o, turns=.9); f = Flow(p, 0, 360, step=12, n=44); f.N = nrm(f.G)
    B = coat(f, 15, 132, w=.022, thick=.42, soft=.25, bend=(.002, .006), lift=(-.004, .003), over=(.001, .004), t0=(0, .12), t1=(.9, 1.), taper=.8, point=.2, small=1., small_w=.011, small_t0=(0, .5), small_t1=(.6, 1.), edge=(), inner=(0, 99), inner_t=(0, 1), sink=.008, root=-.002, rise=.004, pts=30)
    return G + B + [wisps(sk, 135), front_locks(sk, 133, w=.0052, low=1.385, curl=.0045, l=.085)], dict(scalp=[-.02, .07], line=ARCH, tie=band(c + o * .001, o, .031, .0068))
def updo(sk, body):
    """a loose knot low at the back, a middle parting, soft locks round the face (no. 19)"""
    half = [[(-1., 56, 0), (11, 51, 14), (28, 58, 22), (46, 72, 25), (70, 85, 26), (100, 93, 25), (136, 90, 25), (168, 84, 27)], [(-1., 47, 2), (20, 40, 20), (47, 52, 28), (74, 68, 33), (108, 79, 33), (148, 80, 30), (171, 80, 29)], [(-1., 34, 4), (38, 28, 23), (80, 45, 32), (114, 60, 35), (150, 71, 33), (174, 76, 31)], [(-2, 14, 8), (95, 18, 25), (134, 40, 33), (160, 58, 34), (178, 72, 33)], [(178, 8, 14), (174, 28, 27), (180, 50, 33), (181.5, 68, 34)]]
    k = dict(w=.022, thick=.34, soft=.25, bend=(.002, .007), lift=(-.003, .005), over=(.003, .010), t1=(.97, 1.), taper=.85, point=.3, small=1., small_w=.011, small_t0=(0, .5), small_t1=(.75, 1.), pts=28, sink=.009, inner_t=(.02, .96), wave=dict(l=.14, a=.005, out=.003, same=.6, grow=(.1, .4)), root=-.0012, rise=.010, start=.6)
    G = coat(guided(sk, half), 20, 141, **k) + coat(guided(sk, mirror(half)), 20, 142, **k); low = [[(100, 93, 0), (112, 94, 9), (134, 95, 18), (155, 92, 23), (169, 86, 26)], [(112, None, 0), (121, 104, 8), (138, 100, 17), (156, 94, 23), (170, 87, 26)], [(119, None, 0), (126, 121, 7), (141, 109, 15.5), (158, 98, 22), (172, 88, 26)],
        [(126, None, 0), (133, 131, 6), (146, 115, 14.5), (162, 101, 21.5), (174.5, 89, 26)], [(140, None, 0), (145, 135, 6), (154, 118, 14), (167, 103, 21.5), (177, 90, 26)], [(160, None, 0), (163, 136, 6), (168, 119.5, 14), (174.5, 104, 21.5), (179, 91, 26)], [(180.5, None, 0), (180.5, 136.5, 6), (180.5, 120, 14), (180.5, 104.5, 21.5), (180.8, 91, 26)]]
    for i, m in enumerate((low, mirror(low))): G += coat(guided(sk, m), 13, 143 + i, w=.017, thick=.22, soft=.4, t1=(.96, 1.), taper=.9, point=.4, small=1., small_w=.009, edge=(), inner=(0, 99), pts=14, start=.35, base=30, baby=12)
    c = at(sk, 180, 80, 52); o = unit(np.array([0, 1., .10])); p, nrm = ball(c, .056, o, turns=.75, squash=.78); f = Flow(p, 0, 360, step=12, n=44); f.N = nrm(f.G)
    G += coat(f, 12, 146, w=.024, thick=.45, soft=.2, bend=(.004, .012), lift=(-.005, .006), over=(.002, .008), t0=(0, .2), t1=(.8, 1.), taper=.7, point=.1, small=1., small_w=.012, small_t0=(0, .5), small_t1=(.6, 1.), edge=(), inner=(0, 99), inner_t=(0, 1), sink=.009, root=-.002, rise=.004, pts=30)
    face = [[(1, 55, 3), (10, 51, 17), (23, 57, 24), (33, 69, 23), (39, 82, 19), (45, 94, 15), (52, 106, 13), (52, 119, 15)], [(1, 53, 3), (13, 48, 18), (29, 56, 25), (41, 70, 25), (47, 84, 22), (53, 96, 18), (57, 106, 17)], [(1, 50, 3), (17, 44, 19), (36, 53, 26), (49, 68, 27), (56, 82, 25), (62, 93, 22), (67, 101, 20)]]
    for i, m in enumerate((face, mirror(face))): G += coat(guided(sk, m), 5, 151 + i, w=.0175, thick=.40, soft=.2, bend=(.001, .004), lift=(0, .003), over=(.002, .006), t1=(.86, 1.), taper=.50, point=.04, small=1., small_w=.008, small_t1=(.8, 1.), edge=(0,), inner=(0, 99), inner_t=(.02, .42), sink=.005, pts=30, wave=dict(l=.10, a=.007, out=.003, same=.8, grow=(.45, .8)), start=.6, root=-.0012, rise=.012)
    loops = [[at(sk, 20, 14, 22), at(sk, 45, 18, 40), at(sk, 75, 26, 42), at(sk, 100, 34, 26)], [at(sk, -30, 12, 22), at(sk, -58, 17, 40), at(sk, -84, 26, 40), at(sk, -104, 36, 24)], [at(sk, 62, 40, 30), at(sk, 76, 48, 46), at(sk, 90, 60, 46), at(sk, 104, 70, 28)], [at(sk, -62, 40, 30), at(sk, -77, 49, 46), at(sk, -92, 62, 46), at(sk, -106, 72, 28)], [at(sk, 74, 62, 32), at(sk, 84, 72, 46), at(sk, 96, 84, 44), at(sk, 108, 92, 26)], [at(sk, -74, 62, 32), at(sk, -84, 73, 46), at(sk, -96, 85, 44), at(sk, -108, 93, 26)]]
    return G + burns(sk, 156, 56, 10) + [wisps(sk, 149), tendril(loops, [.0036, .0034, .0032, .0034, .0030, .0032], seed=147, curl=.003), front_locks(sk, 148, w=.0078, low=1.335, spread_=.012, curl=.0060, l=.115)], dict(scalp=[-.01, .10], line=ARCH)
def braids(sk, body):
    """a middle parting and two braids in front of the shoulders"""
    half = [[(-1.2, 57, 0), (17, 55.5, 7), (37, 63, 9), (58, 77, 9), (79, 85.5, 9), (97, 85, 9), (111, 91, 10), (117, 102, 13), (117.5, 110, 15)], [(-1.2, 50, 0), (22, 46, 10), (48, 56, 12), (74, 72, 12), (97, 79.5, 12), (112, 88, 12), (117.5, 101, 14), (117.7, 110, 15)], [(-1.2, 38, 0), (38, 36, 11), (68, 52, 14), (92, 68, 14), (110, 82, 14), (117.5, 98, 15), (118, 110, 15)], [(-1.5, 20, 0), (65, 26, 12), (92, 47, 15), (111, 71, 15), (118, 94, 15), (118.2, 110, 15)], [(181, 8, 0), (128, 28, 12), (122, 56, 15), (121, 82, 15), (120, 100, 15), (118, 110, 15)],
        [(181, 34, 0), (152, 44, 12), (138, 66, 15), (129, 88, 14), (122, 103, 14), (118, 111, 15)], [(181, 62, 0), (162, 70, 10), (146, 86, 12), (132, 100, 12), (120, 111, 15)], [(181, 92, 0), (165, 96, 8), (148, 104, 10), (133, 109, 12), (120, 112, 15)], [(181, 124, 0), (166, 121, 5), (150, 118, 8), (134, 114.5, 11), (120, 113, 15)],
        [(181, None, 0), (170, 137, 3), (153, 128, 7), (134, 118, 11), (119.5, 113.6, 15)], [(160, None, 0), (151, 136, 3), (139, 126, 7), (128, 117.5, 11), (118.8, 113.8, 15)], [(139, None, 0), (134, 135, 3), (128, 125, 7), (122.5, 118, 11), (118, 114, 15)], [(123, None, 0), (122, 128, 3), (120, 121.5, 7), (118.5, 117, 11), (117.3, 114, 15)]]
    G = []; ties = []; k = dict(w=.016, thick=.17, soft=.45, bend=(.0005, .002), lift=(-.0010, .0015), over=(.001, .003), t1=(.99, 1.), taper=.9, point=.5, small=1., small_w=.008, small_t0=(0, .35), small_t1=(.97, 1.), edge=(), inner=(0, 99), inner_t=(.03, .97), sink=.004, roll=(.03, .09), root=-.0012, rise=.010, pts=20, start=.5, base=40, dense=(1.58, 1.44, 2.))
    G += coat(guided(sk, half), 24, 151, **k) + coat(guided(sk, mirror(half)), 24, 152, **k)
    for s in (1, -1):
        c = at(sk, 117 * s, 110, 16); A = np.array([c + [0, 0, .010], c + [.014 * s, -.004, -.026], c + [.022 * s, -.030, -.085], [.112 * s, -.068, 1.205], [.110 * s, -.084, 1.130], [.108 * s, -.088, 1.062]]); r = np.interp(np.linspace(0, 1, 64), [0, .12, .5, 1], [.0170, .0235, .0230, .0165]); G += woven(A, r, 153 + s, turns=9)
        e, d = A[-1], unit(A[-1] - A[-2]); G += tail(sk, [e, e + d * .020, e + d * .045, e + d * .074], [(0, .0085), (.35, .0140), (.7, .011), (1, .003)], 155 + s, n=9, w=.008, small=.6, small_w=.005, pts=12, inner_t=(0, .7), sink=.003); ties += [ring(e, d, .0108, .0048, 22, 7), ring(c + [.006 * s, 0, -.006], unit([.35 * s, -.1, -1]), .0135, .0050, 22, 7)]
    return G + burns(sk, 159, 52, 11) + [wisps(sk, 158), front_locks(sk, 157, w=.0048, low=1.39, curl=.0045, l=.085)], dict(scalp=[-.01, .10], tie=joined(ties))
def woven(A, r, seed, turns=8., seg=64, thick=.66, h=.62, tone=(.35, .65)):
    """a braid along the curve A: three thick strands, each with a thinner one on top so that it looks combed and not moulded"""
    P, N, W = braid(A, r, turns=turns, thick=thick, seg=seg); rg = np.random.default_rng(seed); g = dict(locks(P, W, W * h, N, K=9, tone=rg.uniform(*tone, 3), tip=(.6, 1.6), rng=rg), soft=.05); return [g]
def spacebuns(sk, body):
    """a middle parting and a big curly puff on each side, with small swirls at the hairline (no. 15)"""
    G, ties, C_ = [], [], []
    for i, s in enumerate((1, -1)):
        tie = (80 * s, 43); f = Flow(sidepath(sk, tie, s), 0, 100, step=2, n=34, calm=1); G += coat(f, 26, 161 + i, w=.015, thick=.15, soft=.5, bend=(.0005, .002), lift=(-.0010, .0015), over=(.001, .003), t1=(.99, 1.), taper=.9, point=.5, small=1., small_w=.008, small_t0=(0, .35), small_t1=(.97, 1.), edge=(1.5, 98.5), inner=(0, 999), inner_t=(.03, .97), sink=.004, roll=(.03, .09), root=-.0012, rise=.010, pts=16, start=.3, base=80, baby=60, t0=(0, .06))
        c = at(sk, *tie, 14); o = unit(c - C + [.04 * s, -.01, .015]); q = c + o * .055; C_.append((q, o)); ties.append(ring(c + o * .002, o, .030, .0062))
    G += [core(q, o, .062) for q, o in C_]; puff = [curls(q, o, .069, 165 + i) for i, (q, o) in enumerate(C_)]; fr = [frizz(q, o, .083, 167 + i) for i, (q, o) in enumerate(C_)]
    sw = []
    for s in (1, -1): sw += [[at(sk, a * s, b, 1.2) for a, b in ((17, 56), (21, 61), (27, 61), (29, 58), (33, 60), (35, 64), (40, 63))], [at(sk, a * s, b, 1.2) for a, b in ((31, 57), (36, 59), (39, 63), (43, 63), (44, 67), (48, 70))]]
    return G + fr + [wisps(sk, 164), tendril(sw, .0017, thick=.8, seed=169, curl=0, n=30)], dict(scalp=[-.02, .06, .0017], line=ARCH, tie=joined(ties), puffs=puff, shine=.6)
def sidepath(sk, tie, s, thick=.009, n=30, close=0.):
    """one half of the head combed to a place high on the side; p: 0..40 along the parting from the nape to the forehead, 40..60 along the forehead to the ear, 60..100 over the ear to the nape.
    Hair from the nape goes up behind the ear, not over it: on its way it aims at a line from close behind the ear (115 degrees) to the middle of the back of the head. close = how many degrees past the middle the hair begins at the back, so that the parting closes behind the crown"""
    p = np.linspace(0, 100, 801); near, _, b, _ = LINE["ear"]; up = np.interp(p, [0, 40], [1.6 - LINE["nape"], 56.2]); az = np.interp(p, [40, 58, 62, 66, 69, 72, 74, 78, 86, 100], [.6, 66, 78, near - 1.5, near + 2.5, 104, b - 2, b + 1.5, 126, 179.4])
    A = np.where((p < 40)[:, None], direction((.9 + close * ss(0, -34, up) * ss(-146, -120, up)) * s, up), direction(az * s, rooted(ARCH)(az) - 1.4)); u = np.where(p < 40, 1, np.clip((p - 77) / 23, 0, 1)); k = np.where(p < 40, ss(-88, -140, up), ss(b - 2, b + 3, az)); comb = gather(direction(*tie), A, unit(A + (direction(s * (115 + 25 * u), 88 - 6 * u) - A) * k[:, None]), 12 + 30 * k, .97)
    def path(p, mid): t = np.linspace(0, 1, n)[None]; return sk.at(comb(np.asarray(p, float) / 100, t), .0004 + thick * ss(0, .3, t) + .010 * ss(.6, 1, t))
    return path
def core(c, up, R):
    """a dark ball inside a puff, so that nothing shines through"""
    p, nrm = ball(c, R, unit(np.asarray(up, float)), turns=0, squash=.92); f = Flow(p, 0, 360, step=30, n=12, calm=0); return under(f, 0, t=(0, 1), cols=13, n=12)
def curls(c, up, R, seed, n=74, r=(.0135, .0185), squash=.92, stand=.10, below=9):
    """a puff: a ball covered with small round curls, all of them below a height"""
    i = np.arange(n) + .5; th = np.arccos(1 - 2 * i / n); a = np.pi * (1 + 5 ** .5) * i; up = unit(up); e1 = unit(np.cross(up, [.1, .9, .2])); e2 = np.cross(up, e1); d = (e1 * np.cos(a)[:, None] + e2 * np.sin(a)[:, None]) * np.sin(th)[:, None] + up * (np.cos(th) * squash)[:, None]; g = np.random.default_rng(seed); d = unit(d + g.normal(0, .06, d.shape)); P = c + d * R * g.uniform(1 - stand, 1 + stand * .6, n)[:, None]; r = g.uniform(*r, n); P[:, 2] = np.minimum(P[:, 2], below - r); return knots(P, d, r, seed)
def knots(P, N, R, seed, rings=6, segs=10, turns=1.5):
    """small round curls: each a soft ball wound of one thick strand, dark where it goes down between the others. P = middles, N = outwards, R = radii. The app builds them itself (curls.ts); the mesh here is for the light"""
    r = np.random.default_rng(seed); m = len(P); R = np.broadcast_to(R, m).astype(float); N = unit(N + r.normal(0, .30, N.shape)); way, spin = np.where(r.uniform(size=m) < .5, -1., 1.), r.uniform(0, 2 * np.pi, m); a = unit(np.cross(N, np.where(np.abs(N[:, 2:]) < .9, [[0, 0, 1.]], [[1., 0, 0]]))); e1 = a * np.cos(spin)[:, None] + np.cross(N, a) * np.sin(spin)[:, None]; e2 = np.cross(N, e1)
    Q, A = np.meshgrid(np.linspace(0, 1, rings) ** .85, np.linspace(0, 2 * np.pi, segs + 1), indexing="ij"); Q, A = Q[None], A[None]; f = way[:, None, None] * A - 2 * np.pi * turns * Q; k = 1 + .13 * np.cos(f) * np.sin(np.pi * np.clip(Q, 0, 1)) ** .6; x, y, z = (q[:, None, None] for q in (e1, e2, N)); o = x * np.cos(A)[..., None] + y * np.sin(A)[..., None]; V = P[:, None, None] + R[:, None, None, None] * (o * (np.sin(2 * Q) * k)[..., None] + z * (np.cos(2 * Q) * .92 * k - .25)[..., None])
    i, j = (q.ravel() for q in np.meshgrid(np.arange(rings - 1), np.arange(segs), indexing="ij")); q = lambda i, j: i * (segs + 1) + j; T = np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)][i > 0]]); T = (T[None] + np.arange(m)[:, None, None] * rings * (segs + 1)).reshape(-1, 3)
    return dict(at=P, out=N, R=R, way=way, spin=spin, rings=rings, segs=segs, turns=turns, tone=r.uniform(.2, .8, m), seed=r.uniform(0, 1, m), V=V.reshape(-1, 3), T=T)
def frizz(c, up, R, seed, n=46, w=.0013, below=9):
    """small loops of single hairs round a puff (only those below a height, if a hat's brim is over it)"""
    r = np.random.default_rng(seed); d = unit(r.normal(size=(n, 3)) + unit(up) * .25); e = unit(np.cross(d, r.normal(size=(n, 3)))); t = np.linspace(0, 1, 11); a = np.pi * (t * 1.15 - .08); l = r.uniform(.010, .018, n); h = r.uniform(.006, .015, n)
    P = c + d[:, None] * (R - .010 + h[:, None] * np.sin(a)[None] * 1.4)[..., None] + e[:, None] * (l[:, None] * -np.cos(a)[None])[..., None]; k = P[..., 2].max(1) < below; P, d, e, n = P[k], d[k], e[k], k.sum(); return dict(locks(P, np.full((n, 11), w), np.full((n, 11), w), np.broadcast_to(np.cross(e, d)[:, None], P.shape), K=5, tone=r.uniform(.2, .6, n), tip=(1.5, 2), rng=r), soft=.0)
# ---------- the same hair under a closed hat ----------
"""A high ponytail, a bun on top and two puffs have no room in a hat. There the app takes these pieces instead (`wear` in figure.ts): the hair is combed down and put up low at the neck.
The crown is never seen, so it is only a thin layer. free = groups that hang free, so that the hat doesn't press them (`underHat`)"""
LOW = [[(0, 58, 0), (0, 40, 4), (90, 4, 4), (179, 34, 4), (179, 70, 5), (179, 100, 5), (179.4, 115, 6), (179.7, 120, 12)], [(28, 55.5, 0), (36, 39, 4), (88, 24, 4), (152, 47, 4), (166, 80, 5), (173.5, 105, 5), (177.6, 116.5, 6), (179.2, 120.2, 12)], [(44, 64, 0), (56, 49, 4), (86, 41, 4), (125, 52, 4), (154, 78, 5), (167, 103, 5), (176, 117.5, 6), (178.8, 120.6, 12)], [(50, 76, 0), (62, 65, 3), (86, 59, 4), (117, 67, 4), (145, 86, 5), (163, 106, 5), (175, 118.6, 6), (178.6, 121, 12)],
    [(61, 88, 0), (72, 77, 3), (92, 73, 4), (118, 82, 4), (142, 98, 5), (160, 111.5, 5), (174, 119.8, 6), (178.5, 121.4, 12)], [(75, 99, 0), (81, 88, 3), (98, 81, 4), (117, 91, 4), (137, 105, 5), (157, 116, 5), (173, 121, 6), (178.5, 121.9, 12)], [(109, None, 0), (117, 99, 2), (132, 109.5, 4), (152, 118, 5), (172, 122, 6), (178.5, 122.3, 12)], [(115, None, 0), (124, 115.5, 2), (140, 119, 4), (158, 121.5, 5), (172.5, 122.7, 6), (178.6, 122.5, 12)], [(121, None, 0), (130, 127, 2.5), (145, 125.5, 4), (161, 124.3, 5), (173.3, 123.5, 6), (178.8, 122.8, 12)],
    [(133, None, 0), (142, 134.5, 2.5), (154, 129.5, 4), (166, 126.2, 5), (174.5, 124.5, 6.5), (179, 123.1, 12)], [(148, None, 0), (155, 138, 2.5), (163.5, 131.5, 4), (171.5, 127.3, 5.5), (176.5, 125, 7), (179.3, 123.4, 12)], [(164, None, 0), (168, 139.5, 2.5), (173, 132.5, 4.5), (176.8, 128, 6), (178.6, 125.4, 7.5), (179.7, 123.6, 12)], [(180, None, 0), (180, 140, 2.5), (180, 133, 4.5), (180, 128.3, 6), (180, 125.6, 7.5), (180, 123.7, 12)]]
def low(sk, seed, lines=LOW, n=20, **k):
    """hair combed down from the whole head to the neck, both halves"""
    k = {**dict(w=.018, thick=.16, soft=.45, bend=(.0005, .002), lift=(-.0010, .0010), over=(.0018, .0035), t1=(.985, 1.), taper=.88, point=.45, small=1.1, small_w=.0085, small_t0=(0, .45), small_t1=(.97, 1.), edge=(), inner=(0, 99), inner_t=(.03, .97), sink=.004, roll=(.03, .09), root=-.0012, rise=.010, pts=17, start=.4, base=36, baby=24, dense=(1.58, 1.42, 2.8), cover=2.8), **k}
    return coat(guided(sk, lines), n, seed, **k) + coat(guided(sk, mirror(lines)), n, seed + 1, **k)
def free(groups): return [{**g, "free": True} for g in groups]
def pony_low(sk, body):
    """a low ponytail that comes forward over one shoulder"""
    c = at(sk, 180, 121.5, 11); A = [c + [0, -.012, .002], c + [.004, .012, -.006], c + [.026, .026, -.028], [.060, .163, 1.392], [.090, .122, 1.355], [.109, .072, 1.334], [.120, .018, 1.311], [.124, -.036, 1.270], [.120, -.084, 1.205], [.113, -.102, 1.135], [.114, -.100, 1.075]]
    T = tail(sk, A, [(0, .0135), (.05, .0175), (.15, .029), (.38, .035), (.68, .034), (.86, .025), (1, .009)], 324, n=20, w=.0165, small_w=.0095, pts=30, t1=(.84, 1.), taper=.78, point=.05, small_t1=(.76, .98), wave=dict(l=.24, a=.007, out=.002, same=1., grow=(.35, .8)), flick=(0, .005))
    return low(sk, 321) + free(T) + [wisps(sk, 325)], dict(knot=(c, [0, -.010, -.022], 1), scalp=[-.02, .07], line=ARCH, tie=band(c + [.002, .008, -.003], [.15, .85, -.40], .0170, .0064))
def bun_low(sk, body):
    """a round knot at the neck, soft locks in front of the ears"""
    c = at(sk, 180, 121.5, 9); o = unit(np.array([0, 1., -.16])); q = c + o * .029 + [0, 0, -.004]; p, nrm = ball(q, .047, o, turns=.9, open_=2); f = Flow(p, 0, 360, step=12, n=44); f.N = nrm(f.G)
    B = coat(f, 15, 332, w=.020, thick=.42, soft=.25, bend=(.002, .006), lift=(-.004, .003), over=(.001, .004), t0=(0, .12), t1=(.95, 1.), taper=.8, point=.15, small=1., small_w=.010, small_t0=(0, .5), small_t1=(.6, 1.), edge=(), inner=(0, 99), inner_t=(0, 1), sink=.008, root=-.002, rise=.004, pts=26)
    return low(sk, 331) + free(B + [core(q, o, .031)]) + [wisps(sk, 335), front_locks(sk, 133, w=.0052, low=1.385, curl=.0045, l=.085)], dict(knot=(c, [0, -.012, -.031], .95), scalp=[-.02, .07], line=ARCH, tie=band(c + o * .003, o, .030, .0062))
def updo_low(sk, body):
    """a loose knot at the neck, soft locks round the face"""
    c = at(sk, 180, 120, 16); o = unit(np.array([0, 1., -.12])); q = c + o * .020; p, nrm = ball(q, .053, o, turns=.75, squash=.76, open_=3); f = Flow(p, 0, 360, step=12, n=44); f.N = nrm(f.G)
    K = coat(f, 12, 352, w=.023, thick=.45, soft=.2, bend=(.004, .012), lift=(-.005, .006), over=(.002, .008), t0=(0, .2), t1=(.93, 1.), taper=.76, point=.12, small=1., small_w=.011, small_t0=(0, .5), small_t1=(.6, 1.), edge=(), inner=(0, 99), inner_t=(0, 1), sink=.009, root=-.002, rise=.004, pts=26)
    loops = [[at(sk, 118 * s, b, 3), at(sk, 132 * s, b + 7, 16), at(sk, 150 * s, b + 11, 20), at(sk, 168 * s, b + 12, 14)] for s, b in ((1, 100), (-1, 101), (1, 109), (-1, 108))]
    return low(sk, 351, w=.019, thick=.24, bend=(.001, .005), lift=(-.0015, .0025), over=(.0020, .0055), start=.25, wave=dict(l=.13, a=.003, out=.001, same=.6, grow=(.2, .5))) + free(K + [core(q, o, .030)]) + [wisps(sk, 357), tendril(loops, [.0034, .0032, .0030, .0032], seed=353, curl=.003), front_locks(sk, 148, w=.0078, low=1.335, spread_=.012, curl=.0060, l=.115)], dict(knot=(c, [0, -.012, -.036], .9), scalp=[-.01, .10], line=ARCH)
SIDE = [[(179, 129, 0), (169, 127.5, 2), (155, 124.6, 4), (140, 121, 6), (134.5, 119.5, 13)], [(179.4, 114, 0), (168, 115, 3), (153, 117, 4), (140, 118.8, 6), (134.3, 119, 13)], [(179.6, 96, 0), (167, 101, 4), (152, 109, 5), (139, 117, 6), (134, 118.6, 13)], [(179.6, 74, 0), (165, 81, 4), (149, 96, 5), (137, 115, 6), (133.7, 118.2, 13)], [(179.6, 46, 0), (155, 55, 4), (141, 83, 5), (135, 113.5, 6), (133.4, 118, 13)], [(.5, 20, 0), (75, 28, 4), (118, 60, 5), (131.5, 112.5, 6), (133, 117.8, 13)], [(.5, 57, 0), (12, 45, 4), (70, 41, 4), (112, 68, 5), (129.5, 112, 6), (132.6, 117.8, 13)], [(28, 55.5, 0), (38, 47, 4), (78, 51, 4), (113, 76, 5), (128, 112.5, 6), (132.3, 118, 13)],
    [(44, 64, 0), (56, 57, 3), (86, 63, 4), (114, 85, 5), (127, 113.5, 6), (132, 118.2, 13)], [(61, 88, 0), (72, 77, 3), (93, 75, 4), (116, 93, 5), (126.5, 115, 6), (131.8, 118.5, 13)], [(75, 99, 0), (82, 88, 3), (99, 81, 4), (118, 98, 4), (126.5, 116.5, 6), (131.8, 118.8, 13)], [(109, None, 0), (115, 99, 2), (121, 109, 4), (127, 118, 6), (131.9, 119.1, 13)], [(116, None, 0), (120.5, 118.5, 2.5), (126, 119.6, 6), (132, 119.3, 13)], [(122, None, 0), (124.5, 131, 2.5), (128.5, 123.5, 6), (132.4, 119.7, 13)], [(134, None, 0), (134.5, 136, 2.5), (134, 126, 6), (133.1, 120, 13)],
    [(148, None, 0), (145, 137, 2.5), (139.5, 126.5, 6), (133.8, 120.1, 13)], [(163, None, 0), (156, 137.5, 2.5), (145, 127, 6), (134.3, 120, 13)], [(178.8, None, 0), (168, 138, 2.5), (151, 127, 6), (134.7, 119.8, 13)]]
def spacebuns_low(sk, body):
    """a parting down the back and a curly puff low behind each ear"""
    G, ties, puff, fr = [], [], [], []
    for i, s in enumerate((1, -1)):
        G += coat(guided(sk, SIDE if s > 0 else mirror(SIDE)), 24, 341 + i, w=.015, thick=.15, soft=.5, bend=(.0005, .002), lift=(-.0010, .0010), over=(.0018, .0035), t1=(.985, 1.), taper=.88, point=.45, small=1., small_w=.008, small_t0=(0, .4), small_t1=(.97, 1.), edge=(0, 99), inner=(0, 99), inner_t=(.03, .97), sink=.004, roll=(.03, .09), root=-.0012, rise=.010, pts=16, start=.4, base=44, baby=24, dense=(1.58, 1.42, 2.5), cover=2.8)
        c = at(sk, 133 * s, 118.5, 12); o = unit(np.array([.70 * s, .44, -.80])); q = c + o * .045; top = q[2] + .047; ties.append(ring(c + o * .002, o, .025, .0060)); G += free([core(q, o, .045)]); puff.append(curls(q, o, .0515, 345 + i, n=48, r=(.0126, .0170), below=top)); fr += free([frizz(q, o, .0625, 347 + i, n=30, below=top)])
    return G + fr + [wisps(sk, 349)], dict(knot=(c * [-1, 1, 1], [-.018, -.010, -.032], .85), scalp=[-.02, .06, .0017], line=ARCH, tie=joined(ties), puffs=puff, shine=.6)
# ---------- curls, twists, locs and cornrows ----------
def curly(sk, body):
    """a big round head of loose ringlets, with one curl over the forehead (no. 10)"""
    L = [[(0, 57, 0), (8, 49, 26), (24, 55, 38), (42, 70, 34), (.147, -.074, 1.50, 0), (.159, -.077, 1.42, 0), (.143, -.086, 1.345, 0), (.112, -.094, 1.285, 0)], [(0, 48, 0), (24, 36, 38), (46, 50, 48), (60, 72, 52), (.192, -.074, 1.49, 0), (.208, -.078, 1.41, 0), (.186, -.088, 1.335, 0), (.142, -.096, 1.275, 0)], [(0, 36, 10), (42, 26, 42), (70, 48, 55), (82, 74, 63), (.226, -.020, 1.47, 0), (.238, -.020, 1.395, 0), (.212, -.032, 1.325, 0), (.160, -.046, 1.27, 0)],
        [(0, 16, 18), (78, 20, 44), (94, 50, 57), (98, 78, 66), (.222, .046, 1.45, 0), (.230, .052, 1.375, 0), (.204, .052, 1.31, 0), (.158, .048, 1.265, 0)], [(170, 8, 22), (116, 25, 45), (117, 55, 55), (119, 82, 58), (.168, .122, 1.43, 0), (.176, .136, 1.355, 0), (.156, .138, 1.295, 0), (.126, .130, 1.255, 0)], [(178, 24, 16), (146, 38, 44), (144, 67, 52), (145, 92, 50), (.098, .174, 1.40, 0), (.102, .190, 1.335, 0), (.090, .190, 1.285, 0), (.078, .176, 1.25, 0)],
        [(179.5, 38, 16), (178, 50, 42), (180, 78, 48), (181, 100, 45), (-.005, .194, 1.385, 0), (-.005, .208, 1.325, 0), (-.005, .206, 1.275, 0), (-.005, .190, 1.245, 0)]]
    G = []; w = dict(l=.084, a=.0145, out=.0080, same=.86, lag=.030, grow=(.03, .20), vary=.20)
    for i, f in enumerate(halves(sk, body, L, turn=19)):
        G += [under(f, .022, t=(.02, .84), cols=16, n=22), strew(f, 14, width=.015, thick=.55, lift=(-.016, -.009), t0=(0, .1), t1=(.84, .95), wave=w, seed=171 + i, tone=(0, .4), pts=48, K=5, soft=.1, taper=.86, point=.25, start=.6, roll=0, bend=(0, .004), inner=True),
            strew(f, 27, width=.0128, thick=.62, lift=(-.004, .007), t0=(0, .06), t1=(.86, 1.), wave=w, seed=173 + i, tone=(.2, .8), pts=68, K=6, soft=.12, taper=.88, start=.55, point=.22, roll=0, bend=(.001, .008), side=(-.012, .012), big=3, **{k: PART[k] for k in ("root", "rise")}),
            strew(f, 10, width=.0088, thick=.7, lift=(.004, .014), t0=(0, .25), t1=(.80, 1.), wave=dict(w, l=.078, a=.0155, same=.6), seed=177 + i, tone=(.3, .9), pts=60, K=5, soft=.1, taper=.85, start=.5, point=.2, roll=0, bend=(.002, .010), side=(-.016, .016), flick=(0, .014), **{k: PART[k] for k in ("root", "rise")})]
    c = tendril([[at(sk, 14, 54, 16), at(sk, 2, 54, 34), at(sk, -14, 60, 36), at(sk, -26, 70, 28), at(sk, -31, 81, 17)], [at(sk, 12, 50, 18), at(sk, -6, 50, 38), at(sk, -24, 58, 38), at(sk, -37, 72, 26)], [at(sk, 13, 52, 14), at(sk, -4, 56, 26), at(sk, -20, 68, 24), at(sk, -24, 78, 13)]], [.0125, .0130, .0070], thick=.55, seed=175, curl=.010, l=.070, n=34, soft=.1)
    return G + [c], dict(scalp=[-.01, .12], ears=1)
def spots(sk, gap, line, top=None, inset=2., jitter=.18, seed=1):
    """places spread evenly over the head where hair grows, about gap metres apart: directions, az and th; top = no lower than this many degrees from the top"""
    n = int(4 * np.pi * .165 ** 2 / (gap * gap * .87)); r = np.random.default_rng(seed); i = np.arange(n) + .5; th = np.degrees(np.arccos(1 - 2 * i / n)); az = (np.degrees(np.pi * (1 + 5 ** .5) * i) + 180) % 360 - 180; th = th + r.normal(0, jitter * np.degrees(gap / .165) * .5, n); lim = hairline(az, 0 * az, **{**LINE, **line}) * 30 - inset; lim = np.minimum(lim, top(np.abs(az)) if callable(top) else top) if top else lim; k = th < lim; return direction(az[k], th[k]), az[k], th[k]
def dots(sk, out, gap, line, top=None, up=1.2, inset=3., seed=1, n=9000):
    """places for round curls, spread evenly over the outside of a shape out(az, th) metres from the skin: first a row along the hairline, up degrees inside it, then the rest at random but never closer than gap (metres). Gives directions, az, th, and which belong to the row"""
    g = np.random.default_rng(seed); lim = lambda az: np.minimum(hairline(az, 0 * az, **{**LINE, **line}) * 30, top(np.abs(az)) if top else 999)
    az = np.linspace(-180, 180, 800); th = lim(az) - up; P = sk.at(direction(az, th), out(az, th)); far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; q = np.interp(np.linspace(0, far[-1], int(far[-1] / (gap * .92)), endpoint=False), far, np.arange(800)); ra, rt = np.interp(q, np.arange(800), az), np.interp(q, np.arange(800), th)
    i = np.arange(n) + .5; ct = np.degrees(np.arccos(1 - 2 * i / n * .85)); ca = (np.degrees(np.pi * (1 + 5 ** .5) * i) + 180) % 360 - 180; ok = ct < lim(ca) - inset; o = g.permutation(np.nonzero(ok)[0]); a, t = np.r_[ra, ca[o]], np.r_[rt, ct[o]]; X = sk.at(direction(a, t), out(a, t)); keep = list(range(len(ra))); tr = cKDTree(X); free = np.ones(len(X), bool)
    for j in keep: free[tr.query_ball_point(X[j], gap)] = False
    for j in range(len(ra), len(X)):
        if free[j]: keep.append(j); free[tr.query_ball_point(X[j], gap)] = False
    keep = np.array(keep); return direction(a[keep], t[keep]), a[keep], t[keep], keep < len(ra)
def shell(sk, h, line, a=.02, n=16, cols=40, top=None, tone=.12, inner=True):
    """a closed cap over the part of the head where hair grows, h(az, th) metres from the skin"""
    def path(p, mid): az = np.asarray(p, float); hl = hairline((az + 180) % 360 - 180, 0 * az, **{**LINE, **line}) * 30; hl = np.minimum(hl, top(np.abs((az + 180) % 360 - 180))) if top else hl; t = np.linspace(a, 1, n)[None]; th = hl[:, None] * t; return sk.at(direction(az[:, None] * np.ones_like(th), th), h(az[:, None] * np.ones_like(th), th))
    return under(Flow(path, 0, 360, step=9, n=n, calm=0), 0, t=(0, 1), cols=cols, n=n, tone=tone, inner=inner)
def afro(sk, body):
    """a round afro of small ball curls (no. 4)"""
    L = dict(front=56, temple=58, burn=100, arch=1); g = np.random.default_rng(182); out = lambda az, th: .040 * ss(116 + (LINE["nape"] - 126) * ss(106, 134, np.abs(az)), 74, th) + .017 * ss(74, 20, th) + .003 - .016 * fall(np.abs(az), 30, 75) * ss(34, 57, th)
    d, az, th, row = dots(sk, out, .0215, L, seed=181); r = np.where(row, g.uniform(.0128, .0155, len(d)), g.uniform(.0145, .0190, len(d))); P = sk.at(d, out(az, th) + g.uniform(-.004, .005, len(d)) * ~row); lo = lambda a, t: np.maximum(out(a, t) - .014, .002); d2, a2, t2, _ = dots(sk, lo, .0245, L, up=5, inset=7, seed=183)
    return [shell(sk, lambda a, t: np.maximum(out(a, t) - .022, .002), L, tone=.0)], dict(scalp=[.02, .12], line=dict(L, burn=108), shine=.5, puffs=[knots(sk.at(d2, lo(a2, t2)), d2, g.uniform(.0135, .0165, len(d2)), 186, rings=5, segs=8), knots(P, d, r, 184)])
def fade(sk, body):
    """a high top: a flat box of small curls with a sharp edge, the sides faded to the skin (no. 17)"""
    L = dict(front=56, temple=58, burn=112); g = np.random.default_rng(192); top = lambda a: np.interp(a, [0, 42, 52, 62, 90, 130, 180], [56, 58, 62, 64, 63, 66, 70])
    def out(az, th): d = direction(az, th); r = sk.r(d); hi = (1.716 - C[2]) / np.maximum(d[..., 2], .2); wide = .1290 / np.maximum(np.hypot(d[..., 0], d[..., 1] * .84), .2); return np.clip(np.minimum(hi, wide) - r, .0, .040)
    d, az, th, row = dots(sk, out, .0178, L, top=top, up=2.2, inset=5, seed=191); low = ss(16, 0, top(np.abs(az)) - th) * ss(44, 62, np.abs(az)); r = np.where(row, g.uniform(.0105, .0125, len(d)), g.uniform(.0120, .0152, len(d))) * (1 - .42 * low); P = sk.at(d, out(az, th) * (1 - .3 * low) + g.uniform(-.002, .003, len(d)) - .0035 * low); lo = lambda a, t: np.maximum(out(a, t) - .011, 0); d2, a2, t2, _ = dots(sk, lo, .0205, L, top=lambda a: top(a) - 6, up=3, inset=5, seed=193)
    return [shell(sk, lambda a, t: np.maximum(out(a, t) - .017, .001), L, top=lambda a: top(a) - 8, tone=.0, cols=60)], dict(scalp=[-.03, 1.05, 0, .0030], line=dict(L, low=11), shine=.5, puffs=[knots(sk.at(d2, lo(a2, t2)), d2, g.uniform(.0115, .0135, len(d2)), 196, rings=5, segs=8), knots(P, d, r, 194)])
def mop(sk, seed, gap, front, back, high, far, line=LINE, pts=42, face=74., low=(1.365, 1.46), roots=None):
    """locks with their roots spread over the whole head, falling away from a parting and down, each with its tip turned out. front, back = where the parting begins and ends (az, th), high = how far out they lie at the edge and at the parting, far = how long they are; none falls lower over the face than `face` degrees from the top"""
    g = np.random.default_rng(seed); d, az, th = spots(sk, gap, line, inset=1.5, jitter=.5, seed=seed) if roots is None else (roots, *angles(roots)); n = len(d); m = unit(np.cross(direction(*back), direction(*front))); m = m * np.sign(m[0]); e = d @ m; way = np.where(e >= 0, 1., -1.); H = high[0] + (high[1] - high[0]) * np.exp(-(np.abs(e) / .55) ** 2) * ss(75, 40, th) + g.uniform(-.006, .009, n); L = g.uniform(*far, n) * (.70 + .30 * ss(100, 60, th)); turn = g.normal(0, .22, n); open_ = g.uniform(.2, 1.1, n); s = np.linspace(0, 1, pts); P = [sk.at(d, np.full(n, -.003))]; h = L / (pts - 1); D = d
    for k in range(1, pts):
        a = np.degrees(np.arccos(np.clip(D[:, 2], -1, 1))); side = unit(way[:, None] * m - D * ((way[:, None] * m) * D).sum(1, keepdims=True)); down = np.array([0, 0, -1.]) + D * D[:, 2:]; down = unit(down + 1e-9); w = ss(12, 70, a)[:, None]; t = unit(side * (1 - .85 * w) + down * (.12 + w)); t = unit(t + np.cross(D, t) * (turn * (1 - .5 * s[k]))[:, None]); v = ss(82, 100, a)[:, None]; t = unit(t * (1 - v) + (np.array([0, 0, -1.]) + D * .12) * v); q = (ss(.60, 1, s[k]) * open_)[:, None]; t = unit(t + D * q * 1.1); X = P[-1] + t * h[:, None]; D2 = unit(X - C); on = (1 - v[:, 0]) * (1 - ss(.55, .9, s[k])); r = np.linalg.norm(X - C, axis=1); goal = np.linalg.norm(sk.at(D2, H * ss(0, .045, s[k] * L)) - C, axis=1); r = r + (np.maximum(goal, r * (1 - on) + goal * on) - r) * .8; P.append(C + D2 * r[:, None]); D = D2
    P = np.stack(P, 1); D = unit(P - C); th = np.degrees(np.arccos(np.clip(D[..., 2], -1, 1))); az = np.abs(np.degrees(np.arctan2(D[..., 0], -D[..., 1]))); stop = ((az < 50) & (th > face + g.uniform(-9, 5, n)[:, None])) | (P[..., 2] < g.uniform(*low, n)[:, None]); k = np.where(stop.any(1), np.maximum(stop.argmax(1), 9), pts - 1); q = np.linspace(0, 1, pts)[None] * k[:, None]; P = np.stack([map_coordinates(P[..., c], [np.repeat(np.arange(n)[:, None], pts, 1), q], order=1) for c in range(3)], -1); P[:, 1:-1] = .25 * P[:, :-2] + .5 * P[:, 1:-1] + .25 * P[:, 2:]; return P, unit(P - C)
def twists(sk, body):
    """coily twists that fall to all sides from a side parting (no. 18)"""
    F, B = (-25, 57), (-165, 40); a, b = mop(sk, 201, .0525, F, B, (.020, .046), (.135, .185), pts=31), mop(sk, 203, .0760, F, B, (.008, .026), (.12, .17), pts=26); f = direction(*F); e = direction(*B); k = np.linspace(.04, 1.1, 11)[:, None]; w = np.arccos(f @ e); m = (f * np.sin((1 - k) * w) + e * np.sin(k * w)) / np.sin(w); c = [mop(sk, 205 + i, None, F, B, (.020, .050), (.150, .195), pts=31, roots=unit(m + s_ * unit(np.cross(e, f)) * .05)) for i, s_ in enumerate((1, -1))]; c.append(mop(sk, 209, None, F, B, (.022, .036), (.150, .190), pts=31, roots=direction(np.array([-176., -158, 173, -167, -178]), np.array([47., 55, 58, 66, 76]))))      # and at the crown, where the parting ends
    P, N = (np.concatenate([a[i], *(q[i] for q in c)]) for i in (0, 1)); return [shell(sk, lambda a, t: .0012 + .0048 * ss(97, 80, t) + .014 * ss(60, 20, t), LINE, tone=.0, top=lambda a: np.interp(a, [105, 125], [180, 88])), twine(*b, (.0110, .0125), seed=202, tone=(0, .4), inner=True), twine(P, N, (.0118, .0142), seed=204)], dict(scalp=[-.02, .2], shine=.6)
def locs(sk, body, n=15):
    """thick locs side by side, combed back from the forehead. They hang down behind the ears to the shoulders, and one falls beside the face (no. 12)"""
    P, W, low = partings(sk, n, gap=-.0010, wide=.0215); far = np.abs(np.arange(n) - (n - 1) / 2) / ((n - 1) / 2); g = np.random.default_rng(211); G = [shell(sk, lambda a, t: .003 + .004 * ss(56, 40, t), LINE, tone=.05, top=lambda a: np.minimum(np.interp(a, *outline(**LINE)) - 5, np.where(a > 95, 104, 86)), a=.02)]
    side = [[(.142, .062, 1.385), (.158, .050, 1.335), (.168, .044, 1.290)], [(.118, .078, 1.435), (.114, .055, 1.385), (.119, .018, 1.328), (.115, -.028, 1.268), (.109, -.060, 1.205)], [(.124, .107, 1.455), (.131, .090, 1.385), (.143, .083, 1.330), (.150, .077, 1.268)], [(.099, .128, 1.440), (.107, .119, 1.385), (.116, .114, 1.318), (.119, .112, 1.246)]]; ends = {4: 1.228, 5: 1.252, 6: 1.222, 7: 1.238}; free = [141, 124, 126, 126, 136]      # where each of the outer ones lets go of the head: hair falls straight down from there and doesn't follow the neck in
    def loc(A, w, i, turn=1.9, step=.0036):
        """a loc along A, w = half its width there: hair rolled to a rope, with small uneven knots and round ends"""
        q = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; L = q[-1]; s = np.r_[0, .0004, .0016, .0036, .0064, np.linspace(.0100, L - .0100, int(L / step)), L - .0064, L - .0036, L - .0016, L - .0004, L]; t = np.linspace(0, L, 900); X = curve_(A, 900); end = np.minimum(s, L - s) / .0125
        r = np.interp(s, q, w) * (1 + .040 * np.sin(s / .0024 + 1.5 * np.sin(s / .019 + i)) + .035 * np.sin(s / .0061 + i * 2.1)) * np.sqrt(np.clip(1 - (1 - np.minimum(end, 1)) ** 2, 0, 1))
        G.append(dict(locks(np.stack([np.interp(s, t, X[:, c]) for c in range(3)], 1)[None], r[None], r[None], K=12, tone=g.uniform(.25, .75, 1), tip=(.8, 1.8), rng=g), turn=turn))
    for k, (A, w, u, i) in enumerate(zip(P, W, far, low)):
        s, j = np.sign(A[0, 0]), min(k, n - 1 - k); A = A + unit(A - C) * (.0070 * ss(0, 14, np.arange(160.)) - .0015)[:, None]; hang = side[j] if j < 4 else behind(u / far[3] * (1.0 if i else .97), i, ends[j] + .008 * (k % 2))
        m = free[j] if j < 5 else 160; A = np.r_[A[:m:4], np.array(hang) * [s, 1, 1]]; Z = out_of(body, A[None], .016)[0]; loc(np.where((A[:, 2] < 1.40)[:, None], Z, A), np.r_[w[:m:4], np.linspace(.0140, .0134, len(hang))], k)
    for k, (az, x, y, z) in enumerate(((174, .012, .122, 1.268), (158, .040, .120, 1.292), (142, .070, .110, 1.262), (126, .094, .094, 1.300))):      # shorter ones from the nape, which fill the room behind
        for s in (1, -1): A = np.array([at(sk, az * s, 116, 1), at(sk, az * s, 128, 4), at(sk, az * s, 140, 7), (s * x, y - .006, 1.345), (s * x * 1.06, y + .006, z + .010 * s)]); Z = out_of(body, A[None], .014)[0]; loc(np.where((A[:, 2] < 1.36)[:, None], Z, A), np.array([.006, .0115, .0128, .0130, .0122]), 20 + k + 5 * s)
    loc(np.array([at(sk, -13, 39, 9), at(sk, -16, 49, 23), at(sk, -25, 57.5, 25), at(sk, -38, 65, 21), at(sk, -49, 78, 16), (-.122, -.086, 1.480), (-.125, -.078, 1.415), (-.122, -.078, 1.350)]), np.interp(np.arange(8), [0, 1, 7], [.0085, .0110, .0104]), 50)
    return G, dict(scalp=[.02, 1.6], shine=.45, rim=[1.445, 1.310])
def partings(sk, n, gap=.0028, wide=.0150):
    """the middles of n plaits that lie side by side on the head: from the hairline in front over the crown, above the ears and behind them, to the nape. They share the room equally on lines across the head (the hairline, the crown and the back), so that the skin between them is a thin line all the way. At the back, where there is less room, every other one lets go of the head higher up, and the rest go on under them down to the nape. Gives for each: points on the skin from the front to the nape, and half the width that it has there"""
    az, th = outline(**LINE); a, t, b, l = LINE["ear"]; q = np.linspace(0, 1, 200); arc = lambda p, r: slerp(unit(direction(*map(float, p)))[None], unit(direction(*map(float, r)))[None], q[:, None])
    front = np.linspace(0, 62, 200); lines = [direction(front, np.interp(front, az, th) - 1.2), arc((a + 5, 0), (a + 5, t - 8)), arc((180, 55), (b - 5, t - 5)), arc((180, 92), (b + 3, t + 6)), arc((180, 114), (b + 6, t + 15)), arc((180, 140), (b + 12, l + 1))]; at = (np.arange(n) - (n - 1) / 2) / ((n - 1) / 2); X = []
    for d in lines: P = sk.at(d, np.zeros(200)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; X.append(unit(np.stack([np.interp(np.abs(at) * s[-1], s, d[:, j]) for j in range(3)], 1)) * np.c_[np.sign(at), np.ones(n), np.ones(n)])
    low = np.minimum(np.arange(n), n - 1 - np.arange(n)) % 2; P = [sk.at(unit(curve_(p[:5 + i], 160)), np.zeros(160)) for p, i in zip(np.stack(X, 1), low)]; W = []
    for k in range(n): W.append(gaussian_filter1d(np.minimum(np.min([cKDTree(P[j]).query(P[k])[0] for j in (k - 1, k + 1) if 0 <= j < n], axis=0) / 2 - gap / 2, wide), 5, mode="nearest"))
    return np.array(P), np.array(W), low
def plait(A, w, long=.56, step=8, nose=.011):
    """three strands plaited along A, flat side out from the head: w = half its width at each point of A, long = how long each grain of it is, in widths, step = points to each turn, nose = metres of the round start. -> path, normals, half width of the strands"""
    from scipy.interpolate import CubicSpline
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; q = np.linspace(0, s[-1], 900); wq = np.interp(q, s, w); f = np.r_[0, np.cumsum(2 * np.pi / (6 * long * (wq[1:] + wq[:-1]) / 2) * np.diff(q))]; t = np.interp(np.linspace(0, f[-1], int(f[-1] / 2 / np.pi * step)), f, q); e = np.array([0, .05, .18, .42]); t = np.r_[nose * e, t[(t > nose * .6) & (t < s[-1] - nose * .75)], s[-1] - nose * 1.25 * e[::-1]]
    c = CubicSpline(s, A); P, tg = c(t), unit(c(t, 1)); N = hullnormal(P); B = unit(np.cross(tg, N)); N = np.cross(B, tg); r = np.interp(t, s, w) / 1.08 * np.sqrt(np.clip(1 - (1 - np.minimum(np.minimum(t, (s[-1] - t) * .8) / nose, 1)) ** 2, .0004, 1)); f = np.interp(t, q, f)[None] + np.arange(3)[:, None] * 2 * np.pi / 3 + 1.2
    x, y = np.sin(f) * r * .62, np.sin(2 * f) * r * .36; return P + B * x[..., None] + N * y[..., None], unit(N + B * (.8 * np.sin(f))[..., None]), np.broadcast_to(r * .70, f.shape)
def behind(v, under, z):
    """how a plait or a loc hangs down over the back: v = 0 in the middle, 1 at the side, under = 1 if it comes from the nape and out under the others, z = how far down it ends. Three points, on the figure's left half"""
    def on(*q): q = np.array(q); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; return [np.interp(v * l[-1], l, q[:, j]) for j in (0, 1)]
    d = .004 - .010 * under; top = [*on((0, .128), (.045, .124), (.075, .112), (.092, .098)), 1.362] if under else [*on((0, .157), (.05, .151), (.085, .137), (.108, .115), (.113, .107)), 1.385]
    return [top, [*on((0, .152 + d), (.05, .150 + d), (.09, .138 + d), (.112, .124 + d), (.118, .114 + d)), 1.318], [*on((0, .150 + d), (.05, .149 + d), (.09, .139 + d), (.112, .128 + d), (.120, .120 + d)), z]]
def cuff(c, d, R, h, seg=16):
    """a bead: a short tube with rounded edges, c = its middle, d = the way it points, R = its radius, h = half its length"""
    y = np.array([-1, -.98, -.82, .82, .98, 1]) * h; x = R + np.array([-.0016, -.0003, .0006, .0006, -.0003, -.0016]); a = 2 * np.pi * np.arange(seg) / seg; e = unit(np.cross(d, [.3, .2, 1.])); g = np.cross(d, e); V = c + (np.outer(np.cos(a), e) + np.outer(np.sin(a), g))[:, None] * x[None, :, None] + d * y[None, :, None]
    i, j = (q.ravel() for q in np.meshgrid(np.arange(seg), np.arange(5), indexing="ij")); q = lambda i, j: i % seg * 6 + j; return V.reshape(-1, 3), np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]])
def cornrows(sk, body, n=18):
    """plaits side by side on the head from the forehead to the nape, only a thin line of skin between them. They hang down behind the ears, close together over the back and two on each side in front of the shoulder, with a silver bead on each (no. 13)"""
    G, ties = [], []; P, W, low = partings(sk, n); at = np.abs(np.arange(n) - (n - 1) / 2) / ((n - 1) / 2); side = [[(.140, .050, 1.385), (.147, .022, 1.318), (.150, -.016, 1.243)], [(.113, .055, 1.385), (.116, .018, 1.328), (.112, -.028, 1.272), (.106, -.060, 1.216)]]
    for k, (A, w, u, i) in enumerate(zip(P, W, at, low)):
        s, j = np.sign(A[0, 0]), min(k, n - 1 - k); up = .0052 * ss(0, 14, np.arange(160.)) - .0015; A = A + unit(A - C) * up[:, None]; v = u / at[2] * (1.03 if i else .97)
        if j < 2: hang = side[j]
        else: hang = behind(v, i, 1.250 if i else 1.234)
        A = np.r_[A[::4], np.array(hang) * [s, 1, 1]]; Z = out_of(body, A[None], .016)[0]; A = np.where((A[:, 2] < 1.40)[:, None], Z, A); w = np.r_[w[::4], np.linspace(.0122, .0130, len(hang))]
        q = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; t = np.linspace(0, q[-1], 200); w = np.interp(t, q, w) * (1 - .24 * np.exp(-((q[-1] - t - .028) / .010) ** 2)); A = curve_(A, 200)
        b, n_, r = plait(A, w); G.append(dict(locks(b, r, r * .66, n_, K=6, tone=[.35, .5, .65], tip=(.8, 2.)), soft=.05)); d = unit(A[-1] - A[-8]); ties.append(cuff(A[-1] - d * .028, d, .0126, .0080))
    return G, dict(scalp=[.02, 2.6], tie=joined(ties), tint="silver", rim=[1.445, 1.310])
def sidebraid(sk, body):
    """long waves from a side parting, the sides drawn back in soft rolls, and a loose braid in front of one shoulder (no. 14)"""
    k = dict(w=.0265, thick=.38, soft=.2, bend=(.001, .003), lift=(-.003, .004), over=(.003, .007), taper=(.80, .92), point=(.02, .07), under_up=.070, small=.55, small_t0=(0, .45), small_w=.012, small_t1=(.95, 1.), pts=40, dense=(1.52, 1.10, 2.), sink=.0085, inner_n=30, flick=(-.006, .008), clump=(44, .5, .55), **PART)
    ear = [[(3, 57, 0), (14, 53, 10), (30, 61, 15), (50, 76, 16), (78, 88, 17), (103, 98, 18), (.150, .062, 1.42, 0), (.160, .060, 1.34, 0), (.160, .056, 1.25, 0), (.150, .054, 1.14, 0)], [(3, 47, 0), (24, 42, 15), (50, 56, 20), (76, 76, 21), (100, 92, 20), (.144, .072, 1.45, 0), (.160, .078, 1.37, 0), (.166, .080, 1.29, 0), (.160, .082, 1.20, 0), (.152, .084, 1.12, 0)], [(2, 30, 3), (52, 29, 18), (80, 50, 24), (98, 74, 25), (112, 94, 23), (.140, .094, 1.42, 0), (.154, .104, 1.34, 0), (.158, .110, 1.25, 0), (.150, .116, 1.12, 0)],
        [(170, 5, 5), (118, 26, 21), (117, 54, 26), (120, 80, 27), (.136, .110, 1.45, 0), (.144, .122, 1.36, 0), (.146, .132, 1.27, 0), (.142, .140, 1.18, 0), (.136, .142, 1.10, 0)], *LONG[5:]]
    w = dict(l=.150, a=.0165, out=.0080, same=1., grow=(.26, .50), lag=.005)
    G = coat(halves(sk, body, ear, turn=20, up=.95)[0], 22, 221, cut=(1.15, 1.21), side=(.002, .012), wave=dict(w, phase=(221, 0), turn=-1.57), **k)
    f, b = halves(sk, body, FRONT, turn=20, up=1.25)[1], halves(sk, body, BACK, turn=20, up=1.25)[1]
    G += coat(f, 11, 223, cut=(1.20, 1.25), side=(.002, .010), inner=(.05, 9), wave=dict(w, phase=(223, 0), turn=1.57), **k) + coat(b, 12, 224, cut=(1.14, 1.20), side=(-.012, -.002), wave=dict(w, phase=(223, f.p1), turn=1.57), **k)
    A = np.array([[-.140, -.058, 1.445], [-.146, -.094, 1.395], [-.148, -.126, 1.330], [-.142, -.140, 1.260], [-.134, -.144, 1.195]]); r = np.interp(np.linspace(0, 1, 56), [0, .22, .55, .85, 1], [.012, .032, .037, .032, .018]); G += woven(A, r, 225, turns=4.4, seg=56, thick=.74, h=.60); e, d = A[-1], unit(A[-1] - A[-2])
    G += tail(sk, [e - d * .010, e + d * .018, e + d * .050 + [0, .002, 0], e + d * .085 + [.006, .004, 0], e + d * .115 + [-.004, .004, 0]], [(0, .013), (.3, .024), (.65, .021), (1, .005)], 226, n=12, w=.011, small=.6, small_w=.007, pts=18, inner_t=(0, .7), sink=.004, wave=dict(l=.09, a=.006, out=.001, same=1., grow=(.2, .6)))
    R = []
    for s, rows_ in ((1, ((64, 19), (77, 19))), (-1, ((64, 27), (76, 28)))):
        for t, h in rows_: R.append(curve_([at(sk, 50 * s, t - 5, h - 9), at(sk, 64 * s, t - 1, h + 3), at(sk, 84 * s, t + 4, h + 7), at(sk, 110 * s, t + 6, h + 6), at(sk, 138 * s, t + 5, h + 2)], 30))
    R = np.array(R); G.append(twine(R, unit(R - C), .0165, pitch=.075, seed=227, tone=(.35, .65), soft=.2, K=8, round_=.05, tight=.64))
    return G, dict(scalp=[-.01, .12])
def crop(sk, body):
    """cut to a few millimetres: the skin itself is coloured and lifted a little, with a sharp edge at the front and faded to nothing at the sides (no. 1)"""
    return [], dict(scalp=[-.01, 1.45, 0, .0045], line=dict(front=56.5, temple=58, burn=112, low=11))
def bald(sk, body):
    """no hair (no. 22)"""
    return [], dict()
STYLES = dict(short=short, messy=messy, quiff=quiff, curtain=curtain, bob=bob, long=long_, wavy=wavy, wavyfringe=wavyfringe, shoulder=shoulder, sidefringe=sidefringe, spiky=spiky, pony=pony, bun=bun, updo=updo, braids=braids, spacebuns=spacebuns, curly=curly, afro=afro, fade=fade, twists=twists, locs=locs, cornrows=cornrows, sidebraid=sidebraid, layers=layers, crop=crop, bald=bald, **{"pony-hat": pony_low, "bun-hat": bun_low, "updo-hat": updo_low, "spacebuns-hat": spacebuns_low})
def calm(groups):
    """where a lock comes out from under another, the dark of the inside doesn't follow it out"""
    for g in groups:
        if not g.get("inner"): g["ao"] = np.maximum(np.maximum(g["ao"], .8 * maximum_filter1d(g["ao"], 5, axis=1)), .50)
    return groups
def outside(groups, body):
    """the outer part of every lock stays outside the skin, or its tip would come out again past a fold, such as where the ear begins"""
    for g in groups:
        if not g.get("sheet"): P = g["P"]; g["P"] = P + (out_of(body, P, .0012) - P) * ss(.35, .60, np.linspace(0, 1, P.shape[1]))[None, :, None]
    return groups
def shadow(hair, skin, N):
    """how much light the hair leaves for the skin: 128 x 48 numbers round the head, az -180..180 and 30..165 degrees from the top (`dim` in shade.ts)"""
    P = skin[0]; o = unit(P - C); k = (P[:, 2] > 1.29) & ((N * o).sum(1) > .15); az, th = np.meshgrid((np.arange(128) + .5) / 128 * 360 - 180, 30 + (np.arange(48) + .5) / 48 * 135); far, i = cKDTree(o[k]).query(direction(az.ravel(), th.ravel()), k=6); w = 1 / (far + .004) ** 2; w = (w / w.sum(1, keepdims=True))[..., None]; p, n = (P[k][i] * w).sum(1), unit((N[k][i] * w).sum(1)); n = unit(n + [0, -.10, .50])
    a = ambient(Rays(hair), p, n, far=.11, off=.002, k=72).reshape(48, 128); return np.clip(.20 + .84 * gaussian_filter(a, .7, mode=("nearest", "wrap")), 0, 1)
def add_hair(pk, items, name, sk, body, skin, flat):
    """makes one hairstyle and puts it in the file; gives the number of triangles. flat = `body` without ears and `skin` with the ears laid back, for hair that falls over them"""
    g, info = STYLES[name](sk, body); body, skin = flat if info.get("ears") else (body, skin); L = {**LINE, **info.pop("line", {})}; L["nape"] += L.pop("low", 0); tie, n = info.pop("tie", None), 0
    pf = info.pop("puffs", None); own, round_ = info.pop("even", (1, 1))      # even = how much light the combed hair and the curls get, so that both have one colour
    if "knot" in info: (x, y, z), (dx, dy, dz), k = info["knot"]; info["knot"] = [round(float(q), 4) for q in (x, z, -y, dx, dz, -dy, k)]      # in the app's axes
    if pf:      # round curls are a piece of their own
        ball_ = joined([(q["V"], q["T"]) for q in pf]); r = Rays(ball_, skin); n += len(ball_[1])
        for q in pf: q["light"] = ambient(r, q["at"] + q["out"] * (q["R"] * .74)[:, None], q["out"], far=.05, off=.001, k=80) * round_
        for q in pf: q["light"] = np.minimum(q["light"], 1)
        pk.balls("cap-" + name, pf); items["cap-" + name] = dict(slot="cap", mat="hair", shine=info.pop("shine", 1))
    if g: calm(lit(outside(g, body), [skin]))
    for q in g: q["ao"] = q["ao"] * own
    if g: pk.locks("hair-" + name, g); n += sum(tris(q) for q in g)
    if tie: v, t = tie; nm = normals(v, t); metal = info.get("tint") == "silver"; pk.add("tie-" + name, v, t, np.c_[np.clip(ambient(Rays((v, t), *[mesh_of(q)[:2] for q in g]), v, nm, far=.05, off=.002) * 1.2, 0, 1), np.zeros((len(v), 2)), np.full(len(v), float(metal))], bone="head"); items["tie-" + name] = dict(slot="tie", mat="frame" if metal else "cloth", **({"tint": info.pop("tint")} if "tint" in info else {}))
    parts = [mesh_of(q)[:2] for q in g] + ([ball_] if pf else [])
    if parts and not name.endswith("-hat"): info["dim"] = pk._add(np.round(shadow(joined(parts), skin, normals(*skin)).reshape(-1, 1) * 63).astype(np.uint8) * 4)
    items["hair-" + name] = dict(slot="hair", mat="hair", line=np.round(outline(**L, skin=True), 1).tolist(), **info); return n
