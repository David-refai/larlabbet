"""The folds a worn top shows where it hangs loose, and where the simulation (tailor.py) leaves it smooth: from the arms down towards the middle, over the hips, round the elbow, above the cuff and down to an open hem.
Each fold is a line drawn on the garment as it is cut (`flat`), so it lies in the same place whatever the cloth does: a round ridge, steeper below than above, with a shallow valley under it.
clothes.py puts them on when it loads a shell. Both halves are drawn on their own, as no worn garment is the same on both sides; the middle of the front stays calm (David)"""
from drape import *
from scipy.interpolate import PchipInterpolator
AX_ = np.array([0, .025])
# places on the body: (degrees round it, height); 0 = the middle of the front, 90 = the figure's left side, 180 = the middle of the back. Then how high the fold is and how wide (mm)
ARMS = [([(116, 1.118), (136, 1.090), (156, 1.046), (170, .990)], 5.6, 19), ([(110, 1.068), (128, 1.034), (146, .986), (156, .950)], 4.8, 17), ([(-114, 1.112), (-132, 1.092), (-152, 1.056), (-172, 1.010)], 5.2, 20), ([(-110, 1.056), (-126, 1.016), (-143, .965)], 5.2, 17)]
HIPS = [([(94, .952), (116, .922), (140, .908), (166, .914)], 6.0, 17), ([(97, .896), (122, .866), (150, .856), (176, .864)], 5.2, 16), ([(-93, .934), (-114, .903), (-138, .890), (-162, .898)], 6.2, 17), ([(-96, .878), (-120, .848), (-146, .838)], 4.6, 15)]
CHEST = [([(72, 1.112), (56, 1.078), (42, 1.022)], 4.4, 17), ([(78, 1.058), (62, 1.016), (46, .958)], 4.8, 17), ([(-70, 1.116), (-54, 1.090), (-38, 1.044)], 4.4, 18), ([(-77, 1.046), (-60, 1.000), (-43, .938)], 4.8, 17)]
WAIST = [([(88, .950), (70, .912), (52, .894)], 5.0, 16), ([(84, .880), (64, .852), (47, .846)], 4.2, 14), ([(-86, .926), (-67, .892), (-48, .878)], 5.0, 16), ([(-88, .858), (-68, .836), (-52, .831)], 4.0, 14)]      # in front they end well before the middle
# places on a sleeve: (metres down the arm, degrees round it); 0 = in front, 90 = outside, 180 = behind, -90 = inside. The elbow is at .21
LEFT = [([(.062, -70), (.080, -15), (.108, 40), (.130, 85)], 4.4, 15), ([(.098, 200), (.112, 150), (.140, 105)], 3.8, 14), ([(.176, -35), (.164, 25), (.146, 80), (.140, 120)], 4.6, 13), ([(.204, -50), (.206, 20), (.200, 85), (.206, 140)], 5.2, 13), ([(.236, -30), (.250, 35), (.272, 95)], 4.6, 13), ([(.196, 230), (.186, 285), (.192, 330)], 4.0, 12),
        ([(.296, 200), (.304, 130), (.296, 60)], 4.4, 13), ([(.322, 20), (.330, 85), (.322, 150)], 5.0, 12), ([(.310, 250), (.318, 310), (.312, 350)], 4.2, 12)]
RIGHT = [([(.066, -65), (.088, -10), (.118, 45)], 4.6, 16), ([(.104, 195), (.122, 150), (.152, 110), (.166, 80)], 4.0, 14), ([(.182, -40), (.174, 30), (.160, 90)], 5.0, 13), ([(.212, -45), (.218, 25), (.214, 95), (.200, 150)], 5.0, 14), ([(.246, -25), (.262, 40), (.268, 100), (.262, 140)], 4.4, 13), ([(.204, 235), (.198, 290), (.206, 335)], 4.0, 12),
         ([(.288, 210), (.298, 150), (.292, 80)], 4.6, 13), ([(.318, -20), (.328, 50), (.320, 120)], 4.8, 12), ([(.306, 235), (.312, 290)], 4.0, 12)]
# an open hem falls in soft pipes: (degrees, how wide in degrees, how far out in mm)
PIPES = [(-160, 9, 5.0), (-131, 10, 6.0), (-104, 8, 5.0), (-66, 9, 5.0), (-40, 7, 3.6), (36, 8, 3.8), (63, 9, 5.2), (99, 9, 5.0), (125, 10, 6.0), (153, 9, 5.2)]
def bodyplace(P): d = P[:, :2] - AX_; return np.arctan2(d[:, 0], -d[:, 1]), P[:, 2]
def armplace(P, side):
    """how far down the arm, and the angle round it (0 = in front, 90 = outside)"""
    from tailor import JOINT, unit as u_
    m = np.array([side, 1, 1]); A = P * m; sh, el, wr = (JOINT[b + "L"] for b in ("arm", "fore", "hand")); d1, d2 = unit(el - sh), unit(wr - el); L = np.linalg.norm(el - sh); t1, t2 = (A - sh) @ d1, (A - el) @ d2; low = (t2 > 0)[:, None]
    mid = np.where(low, el + d2 * t2[:, None], sh + d1 * t1[:, None]); d = np.where(low, d2, d1); r = A - mid; fore = np.array([0, -1., 0]) - d * -d[:, 1:2]; fore = unit(fore); out = np.cross(fore, d); out = out * np.sign(out[:, :1] + 1e-9); return np.where(low[:, 0], L + t2, t1), np.arctan2((r * out).sum(1), (r * fore).sum(1))
def line(pts, n=48):
    """a smooth line through a few places"""
    p = np.array(pts, float); s = np.r_[0, np.cumsum(np.hypot(np.diff(p[:, 0]) * .0023, np.diff(p[:, 1])))] if abs(p[:, 0]).max() > 2 else np.r_[0, np.cumsum(np.hypot(np.diff(p[:, 0]), np.diff(p[:, 1]) * .0009))]; s /= s[-1]; return np.stack([PchipInterpolator(s, p[:, k])(np.linspace(0, 1, n)) for k in (0, 1)], 1)
def ridge(P, N, L, high, wide, lead=.22, tail=.55):
    """how far each point goes out for one fold along the line L (places in space): P, N = the points and which way is out"""
    d, i = cKDTree(L).query(P, distance_upper_bound=3.2 * wide); k = np.where(np.isfinite(d))[0]; out = np.zeros(len(P))
    if not len(k): return out
    i = i[k]; t = unit(np.gradient(L, axis=0)); s = i / (len(L) - 1); across = unit(np.cross(N[k], t[i])); across *= np.where(across[:, 2:] > 0, -1., 1.); e = ((P[k] - L[i]) * across).sum(1); far = np.linalg.norm(P[k] - L[i] - across * e[:, None], axis=1)      # e > 0 = below the line
    w = wide * (.82 + .36 * s); a = ss(0, lead, s) * (1 - ss(1 - tail, 1, s)) * np.exp(-(np.maximum(far - .004, 0) / (.7 * w)) ** 2); out[k] = high * a * (np.exp(-(e / np.where(e > 0, .80 * w, 1.25 * w)) ** 2) - .42 * np.exp(-((e - 1.55 * w) / (.75 * w)) ** 2) - .18 * np.exp(-((e + 2. * w) / w) ** 2)); return out
def eased(v, q, least=.25, it=8):
    """where the cloth is folded sharper than cloth can be, so that it lies through itself, the fold is opened a little. least = how alike (cosine) the directions of two squares beside each other must be. Open edges stay"""
    H = np.concatenate([np.sort(q[:, [i, (i + 1) % 4]], 1) for i in range(4)]); f = np.tile(np.arange(len(q)), 4); o = np.lexsort(H.T); H, f = H[o], f[o]; two = np.where((H[1:] == H[:-1]).all(1))[0]; rim = np.ones(len(H), bool); rim[two] = rim[two + 1] = 0; E = edges_of(q); v = v.copy()
    for _ in range(it):
        n = unit(np.cross(v[q[:, 2]] - v[q[:, 0]], v[q[:, 3]] - v[q[:, 1]])); bad = two[(n[f[two]] * n[f[two + 1]]).sum(1) < least]
        if not len(bad): break
        w = np.zeros(len(v)); w[H[bad].ravel()] = 1; w = np.minimum(1.6 * lap(w[:, None], E, 1., 2)[:, 0] + w, 1); w[H[rim].ravel()] = 0; v = lap(v, E, w * .8, 2)
    return v
def another(S, like):
    """the same folds as another garment has them: each a little further up or round, stronger or weaker, broader or narrower"""
    r = np.random.default_rng(like); out = []
    for pts, h, w in S: a, z, k, m = r.uniform(-6, 6), r.uniform(-.017, .017), r.uniform(.62, 1.24), r.uniform(.88, 1.16); out.append(([(p + a, t + z) for p, t in pts], h * k, w * m) if like else (pts, h, w))
    return out
def worn(v, q, arm, flat, high=1., wide=1., arms=0., hips=0., chest=0., waist=0., sleeves=0., pipes=0., over=0., reach=None, like=0):
    """gives a shell its folds. like = which of many ways it creases, see another(). high and wide = how high and wide they are, arms, hips, chest, waist, sleeves = how much of each kind (from the arms down the back, over the hips, from the arms to the chest, from the sides to the front below it, on the sleeves), pipes = how much an open hem falls in pipes, over = how far the cloth hangs out over a ribbed band at the hem (metres), reach = where the sleeve ends (metres down the arm)"""
    T = quads2tris(v, q); E = edges_of(q); F = unit(lap(normals(flat, T), E, 1., 6)); N = unit(lap(normals(v, T), E, 1., 6)); add = np.zeros(len(v)); b = np.where(~arm)[0]; a, z = bodyplace(flat[b]); tree = cKDTree(np.c_[np.sin(a) * .13, -np.cos(a) * .13, z])
    for j, (S, much) in enumerate(((ARMS, arms), (HIPS, hips), (CHEST, chest), (WAIST, waist))):
        for pts, h, w in another(S, like and like * 4 + j):
            if not much: continue
            l = line(pts); r = np.radians(l[:, 0]); d, i = tree.query(np.c_[np.sin(r) * .13, -np.cos(r) * .13, l[:, 1]], k=5); g = 1 / (d + .002) ** 2; L = (flat[b][i] * (g / g.sum(1, keepdims=True))[..., None]).sum(1); L = lap(L, np.c_[np.r_[np.arange(47), np.arange(1, 48)], np.r_[np.arange(1, 48), np.arange(47)]], 1., 3); add[b] += ridge(flat[b], F[b], L, h * high * much / 1000, w * wide / 1000)
    if pipes:
        low = ss(1.03, .80, z) * (1 + .5 * ss(.78, .56, z)); add[b] += low * sum(m * pipes / 1000 * np.exp(-((np.degrees(a) - c) / (w * wide)) ** 2) for c, w, m in (PIPES if not like else [(c + d, w, m * k) for (c, w, m), d, k in zip(PIPES, np.random.default_rng(like).uniform(-7, 7, 10), np.random.default_rng(like + 500).uniform(.6, 1.3, 10))]))
    if over: up = z - z.min(); add[b] += over * ss(.0, .022, up) * (1 - ss(.045, .150, up)) * (1 - .45 * np.exp(-(np.degrees(a) / 40) ** 2))      # least in the middle of the front, so that it isn't a round belly
    if sleeves:
        for s, S in ((1, LEFT), (-1, RIGHT)):
            k = np.where(arm & (flat[:, 0] * s > 0))[0]; t, f = armplace(flat[k], s); end = reach or t.max(); at = lambda t, f: np.c_[np.cos(f) * .05, np.sin(f) * .05, t]; tree = cKDTree(at(t, f))
            for pts, h, w in S:
                l = np.array(pts, float); l = line(np.c_[l[:, 0], l[:, 1]]);
                if l[:, 0].mean() > end - .012: continue
                d, i = tree.query(at(l[:, 0], np.radians(l[:, 1])), k=5); g = 1 / (d + .002) ** 2; L = (flat[k][i] * (g / g.sum(1, keepdims=True))[..., None]).sum(1); add[k] += ridge(flat[k], F[k], L, h * high * sleeves / 1000, w * wide / 1000, .25, .35) * ss(end, end - .02, t[...])
    return eased(v + N * add[:, None], q)
