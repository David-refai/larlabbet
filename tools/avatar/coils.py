"""Four styles for curly and coily hair from David's nine photos of 24 December 2026, in our own designs: long locs with silver rings, box braids with two knots, long tight curls, a high afro puff. Importing this file adds them to `cuts.STYLES`."""
from boys import ropes; from girls import *
def along(f, p, z, lift, pts, t0=0., drift=0.):
    """paths down a flow of long hair from the places p, each to its own height z, lift = how far out from the flow, drift = how far over its neighbours each one wanders on the way (as p). -> paths, normals"""
    n = len(p); p = np.asarray(p, float); t1 = f.reach(p, np.broadcast_to(z, n) * 1.); t = t0 + (t1[:, None] - t0) * np.linspace(0, 1, 160)[None]; p = p[:, None] + np.broadcast_to(drift, n)[:, None] * ss(.12, .75, np.linspace(0, 1, 160))[None]; Q = f.at(p, t); far = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(Q, axis=1), axis=-1), 1)], 1); N = f.out(p, t); Q = Q + N * (-.003 + (np.broadcast_to(lift, n)[:, None] + .003) * ss(0, .014, far))[..., None]; k = np.linspace(0, 159, pts)[None].repeat(n, 0); i = np.arange(n)[:, None].repeat(pts, 1)
    return even(Q, pts), unit(np.stack([map_coordinates(N[..., c], [i, k], order=1) for c in range(3)], -1))
ACROSS = [[(-20, 50, 8), (2, 54, 27), (22, 64, 30), (38, 78, 25), (.110, -.106, 1.470, 0), (.114, -.106, 1.42, 0), (.119, -.105, 1.36, 0), (.124, -.108, 1.28, 0), (.120, -.124, 1.18, 0), (.110, -.126, 1.08, 0), (.102, -.124, 1.00, 0)],
    [(-22, 42, 8), (8, 42, 36), (34, 55, 38), (50, 73, 33), (.136, -.086, 1.460, 0), (.140, -.086, 1.41, 0), (.144, -.088, 1.35, 0), (.148, -.096, 1.27, 0), (.142, -.116, 1.17, 0), (.132, -.118, 1.07, 0), (.124, -.116, .99, 0)]]      # over all the others: from the parting diagonally over the temple and down along the cheek
BESIDE = [[(-26, 53, 6), (-42, 58, 20), (-54, 74, 22), (-.112, -.100, 1.480, 0), (-.115, -.098, 1.42, 0), (-.119, -.098, 1.36, 0), (-.122, -.104, 1.28, 0), (-.116, -.122, 1.18, 0), (-.106, -.124, 1.08, 0), (-.100, -.122, 1.00, 0)], [(-28, 44, 6), (-52, 50, 26), (-66, 70, 27), (-.140, -.074, 1.470, 0), (-.143, -.074, 1.41, 0), (-.146, -.078, 1.35, 0), (-.148, -.090, 1.27, 0), (-.140, -.112, 1.17, 0), (-.130, -.114, 1.07, 0), (-.122, -.112, .99, 0)]]
def longer(lines, more): return [l + [(l[-1][0] * .96, l[-1][1], l[-1][2] - more, 0)] for l in lines]
def loclong(sk, body):
    """long, dense locs thrown over from a side parting. They lie in layers: over the ones that hang straight down go others that start further back, are thinner or thicker, and cross them on their way forward, so that they cover the temple and a part of the cheek. Some have a silver ring (photo 6)"""
    G, rings = [], []; at_ = dict(up=(1.45, 1.25), wide=.003, part=24, crest=16, drape=15, edge=-6.); high = [[(.4, 50, 0), (13, 48.5, 7), (30, 55, 10), *FRONT[0][3:]], *FRONT[1:]]      # high = the forehead shows up to a point at the parting
    for i, (f, b) in enumerate(zip(*(halves(sk, body, longer(l, .085), **at_) for l in (high, BACK)))):
        g = np.random.default_rng(951 + i); G += [under(f, .010, t=(.015, .86), b=f.on(2.8)), under(b, .010, t=(.015, .88))]; x = guided(sk, (ACROSS, BESIDE)[i], body=body, room=.027, n=72); r = .0114; near = (-34, -10) if i == 0 else (-20, 0)
        #    flow, how many, from, to, ends between, how far out, drift, how thick
        for k, (fl, n, a, z_, z, lift, way, thick) in enumerate(((f, 6, (.0, .14)[i], 2.8, (1.020, 1.110), (.004, .009), (-4, 4), (.85, 1.15)), (b, 9, .0, 3., (.985, 1.080), (.004, .010), (-5, 5), (.85, 1.15)), (f, 7, .75, 3., (1.030, 1.170), (.018, .030), near, (.70, 1.30)), (b, 6, .3, 2.7, (1.010, 1.150), (.018, .027), (-24, 24), (.75, 1.25)), (x, (5, 3)[i], .0, 1., (1.030, 1.140), (.000, .012), (-9, 9), (.70, 1.30)),
            (f, 6, .1, 2.7, (1.000, 1.060), -.0075, (-3, 3), (.9, 1.1)), (b, 9, .08, 2.92, (.970, 1.030), -.0075, (-3, 3), (.9, 1.1)))):
            deep = k > 4; p = np.linspace(fl.p0 + 2, fl.p1 - 2, n) if fl is x else shared(fl, fl.on(a) + 4, fl.on(z_) - (6 if fl is b else 4), n) + g.uniform(-2, 2, n); m = 40 if deep else 92; d = g.uniform(*way, n); P, N = along(fl, p, g.uniform(*z, n), g.uniform(*lift, n) if isinstance(lift, tuple) else lift, m, .10 if deep else 0., drift=np.maximum(d, 3 - p)); s = np.linspace(0, 1, m)[None]; S = np.cross(unit(np.gradient(P, axis=1)), N); a_ = g.uniform(0, 6.28, (n, 1)); v = s * g.uniform(15, 25, (n, 1)) + a_; h = g.uniform(.6, 1.35, (n, 1)) * ss(.06, .35, s); P = P + S * (.0085 * h * np.sin(v))[..., None] + N * (.0035 * h * (1 + np.cos(v * .8 + 1)))[..., None]
            G.append(dict(ropes(P, N, g.uniform(*thick, n) * r, 960 + 10 * i + k, K=5 if deep else 6, tone=(0, .2) if deep else (.15, .9)), inner=deep))
            if not deep:
                for j in g.permutation(n)[:2]: q = int(g.integers(24, 78)); d = unit(P[j, q + 2] - P[j, q - 2]); rings.append(cuff(P[j, q], d, r * 1.25, .0085, seg=14))
    return G, dict(scalp=[-.01, .12], ears=1, line=dict(front=52, temple=57), shine=.45, tie=joined(rings), tint="silver")
def boxbuns(sk, body):
    """box braids, and the front ones wound to a knot on each side of the parting (photo 6)"""
    G, info = boxbraids(sk, body); ties = []
    for i, s in enumerate((1, -1)):
        tie = (50 * s, 26); c = at(sk, *tie, 21); o = unit(c - C + [.03 * s, 0, .03]); m = [[(a, None, 0), (a * .97 + 1, t, 11), (a * .8 + 10, (t + 26) / 2, 18), (50, 27, 22)] for a, t in ((3, 50), (11, 49), (21, 49), (32, 50), (41, 54), (47, 62))]; f = guided(sk, m if s > 0 else mirror(m)); p = np.linspace(f.on(0) + 4, f.on(5) - 4, 6); t = np.linspace(0, 1, 24)[None].repeat(6, 0); P = f.at(p[:, None], t); N = f.out(p[:, None], t); W = np.full((6, 24), .0086) * (.7 + .3 * ss(0, .15, t)); G.append(dict(locks(P, W, W * .82, N, K=7, tone=np.random.default_rng(971 + i).uniform(.35, .8, 6), tip=(1.5, 2.)), braid=1))
        e1 = unit(np.cross(o, [.1, 1., .1])); e2 = np.cross(o, e1); n = 104; u = np.linspace(0, 1, n); a = u * 2 * np.pi * 4.1; R = np.interp(u, [0, .06, .30, .60, .85, 1], [.028, .038, .041, .035, .021, .005]); h = np.interp(u, [0, .30, .60, .85, 1], [.004, .016, .037, .053, .057]); X = c + (e1 * np.cos(a)[:, None] + e2 * np.sin(a)[:, None]) * R[:, None] + o * h[:, None]; M = unit(X - (c + o * .012)); w = np.full(n, .0112) * np.interp(u, [0, .9, 1], [1.2, 1.2, .7])
        G += [core(c + o * .021, o, .036), dict(locks(X[None], w[None], w[None] * .9, M[None], K=8, tone=.6, tip=(1.5, 2.)), braid=1)]
    return G, info
TOSSED = [[(-21, 52, 2), (-10, 50, 17), (3, 55, 25), (12, 64, 23), (15, 75, 18), (13, 84, 14)], [(-22, 49, 2), (-6, 45, 19), (12, 50, 28), (24, 60, 26), (30, 73, 21), (30, 84, 16)]]      # loose locks that have fallen from the parting on to the forehead
def tightcurls(sk, body):
    """long thick curls, thrown over to one side with the hand: they wave from the roots on, stand up from a side parting, and a lock or two has fallen on to the forehead (photo 5)"""
    k = {**WAVES, "w": .0265, "thick": .44, "pts": 49, "dense": (1.64, 1.10, 1.1), "small": .40, "small_w": .0135, "over": (.002, .005), "lift": (-.003, .003), "sink": .0055, "taper": (.74, .90), "roll": (.05, .16), "rise": .018}
    at_ = dict(up=(2.0, 1.6), wide=.018, part=25, crest=22, drape=8); w = dict(l=.092, a=.0105, out=.0062, same=.86, grow=(.0, .10), lag=.016, vary=.14, turn=1.4)
    G = loose(sk, body, 981, (1.13, 1.20), (1.15, 1.21), (1.22, 1.27), **at_, wave=w, flick=(0, .012), clump=(60, .3, .5), n=(10, 9, 5), tip=(.002, .012), **k)
    for i, b in enumerate(halves(sk, body, BACK, **at_)): G.append(strew(b, 3, a=b.on(0), b=b.on(.9), width=.024, thick=.62, lift=(.001, .007), t0=(.01, .10), cut=(1.18, 1.26), wave=dict(w, phase=(3. + i, 0)), soft=.15, bend=(.001, .003), taper=(.72, .88), point=.04, start=.5, pts=38, K=5, seed=991 + i))      # where the hair in front of the shoulder and behind it part
    f = guided(sk, [[(a * .5, 14, 12), (180 + a * .4, 12, 24), (180 + a, 30, 29), (180 + a, 50, 32), (180 + a, 72, 33), (180 + a, 94, 30)] for a in (-44, -22, 0, 22, 44)]); G.append(strew(f, 9, width=.0265, thick=.44, lift=(-.002, .003), t0=(0, .08), t1=(.80, 1.), wave=dict(w, phase=(2., 0)), soft=.15, bend=(.001, .003), taper=.75, point=.05, start=.6, pts=30, K=6, seed=989))      # over the crown, where the two halves leave each other
    f = guided(sk, TOSSED); G.append(strew(f, 3, width=(.0095, .0070, .0080), thick=.6, lift=(.000, .005), t0=(0, .05), t1=(.72, 1.), wave=dict(l=.052, a=.0070, out=.004, same=.3, grow=(.12, .4)), taper=.6, point=.03, start=.5, soft=.2, pts=30, K=6, flick=(0, .004), seed=995))
    return G, dict(scalp=[-.01, .12], ears=1)
def toned(groups, u, v):
    """the locks in another part of the light and dark tones of the colour: u..v instead of 0..1"""
    return [{**g, "tone": u + (v - u) * g["tone"]} for g in groups]
def highpuff(sk, body):
    """combed up from all sides to one big afro puff on top (photo 9)"""
    def make(): G, c, o = pulled(sk, (180, 12), 991, n=30, thick=.010, pts=16, by_hand=26); return G + [wisps(sk, 992, 11, 4)], c, unit(o + [0, 0, .3])
    G, c, o = lowered(make); q = c + o * .062; k = dict(squash=.70, below=9)
    return toned(G, .0, .38) + [core(q, o, .112), frizz(q, o, .160, 994, n=80)], dict(scalp=[-.02, .07], tie=band(c + o * .002, o, .040, .0075), puffs=toned([curls(q, o, .1420, 993, n=230, r=(.0170, .0225), **k)], .5, 1.), even=(.74, 1.4), shine=.42, **UP)
def highpuff_low(sk, body):
    """under a hat: one round puff low at the neck"""
    c = at(sk, 180, 120, 11); o = unit(np.array([0, .86, -.50])); q = c + o * .046; top = q[2] + .050
    return low(sk, 995) + free([core(q, o, .047), frizz(q, o, .066, 997, n=34, below=top)]) + [wisps(sk, 998)], dict(knot=(c, [0, -.012, -.030], .85), scalp=[-.02, .07], line=ARCH, tie=band(c + o * .002, o, .026, .0062), puffs=[curls(q, o, .0540, 996, n=54, r=(.0126, .0170), below=top)], shine=.6)
STYLES.update(loclong=loclong, boxbuns=boxbuns, tightcurls=tightcurls, highpuff=highpuff, **{"boxbuns-hat": boxbraids, "highpuff-hat": highpuff_low})
