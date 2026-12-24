"""Hair laid the way a hairdresser lays it. A Flow is a calm, combed surface: for every place p round the head and t from the root (0) to the tip (1) it knows the point
and which way is out. `strew` lays separate locks along it: each has its own root, length, width and bend, starts under the skin or under the lock above it,
and ends in a point. `under` is the dark layer beneath, so that no skin shows between the locks. The app builds the locks from their paths (`hairLocks` in figure.ts)."""
from hair import *
from scipy.ndimage import spline_filter
def pick(r, v, n):
    """a number for each of n locks: v itself, or something between v[0] and v[1]"""
    return r.uniform(v[0], v[1], n) if isinstance(v, (tuple, list)) else np.full(n, float(v))
def spread(r, n, a=0., b=1., loose=.6):
    """n places from a to b, evenly but not mechanically"""
    return a + (b - a) * (np.arange(n) + .5 + loose * r.uniform(-.5, .5, n)) / n
def even(P, n):
    """n points along each path at even distances"""
    d = np.linalg.norm(np.diff(P, axis=1), axis=-1); L = np.concatenate([np.zeros((len(P), 1)), np.cumsum(d, 1)], 1); out = np.empty((len(P), n, 3))
    for i in range(len(P)): t = np.linspace(0, L[i, -1], n); out[i] = np.stack([np.interp(t, L[i], P[i, :, c]) for c in range(3)], 1)
    return out
class Flow:
    """path(p, mid) -> (m, k, 3), one of the path functions in hair.py; p0..p1 = the places it covers; sk = the skull it lies on, if the layers under it are to go in there (`under`)"""
    sk = None
    def __init__(s, path, p0, p1, step=3., n=48, calm=2):
        s.p0, s.p1 = float(p0), float(p1); p = np.linspace(p0, p1, max(6, int(round(abs(p1 - p0) / step)) + 1)); G = even(np.concatenate([path(np.array([q]), q) for q in p]), n)
        for _ in range(calm): G[1:-1] = .25 * G[:-2] + .5 * G[1:-1] + .25 * G[2:]
        s.set(G)
    @classmethod
    def of(cls, G, p0, p1): f = cls.__new__(cls); f.p0, f.p1 = float(p0), float(p1); f.set(G); return f
    def set(s, G):
        s.G = G; s.m, s.n = G.shape[:2]; u, v = np.gradient(G, axis=0), np.gradient(G, axis=1); N = np.cross(u, v); h = hullnormal(G); N *= np.sign((N * h).sum()) or 1; k = np.linalg.norm(u, axis=-1, keepdims=True); N = unit(N) * ss(.0004, .002, k) + h * (1 - ss(.0004, .002, k)); N = unit(N)
        for _ in range(3): N[1:-1, 1:-1] = .2 * (N[1:-1, 1:-1] + N[:-2, 1:-1] + N[2:, 1:-1] + N[1:-1, :-2] + N[1:-1, 2:])
        s.N = unit(N); s.gap_ = np.linalg.norm(u, axis=-1) * (s.m - 1) / max(abs(s.p1 - s.p0), 1e-6); s.c = [spline_filter(G[..., i], order=3, mode="nearest") for i in range(3)]
    def _ij(s, p, t): p, t = np.broadcast_arrays(np.asarray(p, float), np.asarray(t, float)); return [np.clip((p - s.p0) / (s.p1 - s.p0), 0, 1) * (s.m - 1), np.clip(t, 0, 1) * (s.n - 1)]
    def at(s, p, t): q = s._ij(p, t); return np.stack([map_coordinates(c, q, order=3, mode="nearest", prefilter=False) for c in s.c], -1)
    def out(s, p, t): q = s._ij(p, t); return unit(np.stack([map_coordinates(s.N[..., i], q, order=1, mode="nearest") for i in range(3)], -1))
    def gap(s, p, t): return map_coordinates(s.gap_, s._ij(p, t), order=1, mode="nearest")
    def on(s, k): return s.p1 if k >= 99 else s.p0 + k
    def long(s, p): return np.interp(p, np.linspace(s.p0, s.p1, s.m), np.linalg.norm(np.diff(s.G, axis=1), axis=-1).sum(1))
    def reach(s, p, z):
        """how far along (t) the hair at p comes down to the height z"""
        t = np.linspace(0, 1, 60); Z = s.at(np.asarray(p)[:, None], t[None])[..., 2]; k = np.argmax(np.cumsum(Z[:, ::-1] >= z[:, None], 1) > 0, 1); return t[59 - k]
    def moved(s, d):
        """the same surface d metres further out (a number, or one for each t)"""
        return Flow.of(s.G + s.N * np.broadcast_to(np.asarray(d, float), (s.n,))[None, :, None], s.p0, s.p1)
def closer(f, p, t, ta, tb, dense):
    """where the points of a path lie (0..1), with k times as many between two heights: dense = (z, z, k)"""
    u = np.linspace(0, 1, 160)[None]; v = ta + (tb - ta) * u; hi, lo = (f.reach(p, np.full(len(p), h))[:, None] for h in dense[:2]); d = 1 + (dense[2] - 1) * ss(hi - .04, hi + .04, v) * fall(v, lo - .04, lo + .04)
    d = np.concatenate([np.zeros((len(p), 1)), np.cumsum(d[:, 1:] + d[:, :-1], 1)], 1); return np.array([np.interp(np.linspace(0, w[-1], t), w, u[0]) for w in d])
def under(f, sink=.004, t=(0., .93), a=None, b=None, cols=None, n=22, tone=.15, tip=(2., 3.), cut=None, inner=True, rag=0., near=(.006, .013), dense=None):
    """the dark layer under the locks: one smooth sheet; cut = it ends at this height. rag = how uneven its lower edge is (part of its length); inner=False: not dark, but the calm surface of sleek hair, seen between the locks.
    Where it ends close to the head (nearer than `near`, in metres) its edge goes in under the skin, so that short hair has no edge like a cap"""
    a, b = f.p0 if a is None else a, f.p1 if b is None else b; c = cols or max(7, int(abs(b - a) / 4.5)); p, q = np.meshgrid(np.linspace(a, b, c), np.linspace(0, 1, n), indexing="ij"); e = np.full(c, float(t[1])); e = np.minimum(e, f.reach(p[:, 0], np.full(c, float(cut)))) if cut else e; e = e * (1 - rag * (.5 + .5 * np.sin(np.arange(c) * 2.4) * np.sin(np.arange(c) * .77 + 1))); q = closer(f, p[:, 0], n, t[0], e[:, None], dense) if dense else q; q = t[0] + (e[:, None] - t[0]) * q
    if f.sk: low = ss(112, 126, angles(unit(f.at(p[:, 0], q[:, 0]) - C))[1]) * (t[0] < .1); q = q + (low * .0045 / f.long(p[:, 0]) * (.5 + .5 * np.sin(np.arange(c) * 2.1) * np.sin(np.arange(c) * .9 + 1)))[:, None] * fall(q, 0, .3)      # combed up from the nape: no even edge there either
    P = f.at(p, q) - f.out(p, q) * sink
    if f.sk: o = f.sk.off(P); P = P - unit(P - C) * ((o + .007) * fall(o[:, -1:], *near) * ss(.45, 1, np.linspace(0, 1, n)))[..., None]
    u, v = np.gradient(P, axis=0), np.gradient(P, axis=1); s = np.sign((np.cross(u, v) * f.out(p, q)).sum()) or 1
    return dict(sheet=True, inner=inner, P=P, c=c, tip=tip, tone=np.array([tone]), seed=np.array([.37]), hw=np.array([.02]), flip=int(s < 0))
def bend_(r, n, s, k):
    """a soft, uneven bend for each of n locks: two slow waves of different length"""
    f = r.uniform(.35, .85, (n, 1)); g = r.uniform(.9, 1.5, (n, 1)); a, b = r.uniform(0, 6.28, (2, n, 1)); w = np.sin(6.283 * f * s + a) + .45 * np.sin(6.283 * g * s + b); return k[:, None] * (w - w[:, :1])
def waves(r, far, p, l=.07, a=.010, out=.004, grow=(.1, .5), same=1., vary=.12, lag=.005, phase=None, turn=0.):
    """how far each lock swings to the side and outwards at each of its points; far = metres from the root along the hair. phase = (where the waves begin, which place its first hair has): layers that lie on each other get the same, so that they wave together. turn = 0: a lock goes round like a corkscrew when it also swings out, 1.57: it swings to and fro in one plane, in soft waves"""
    n = len(p); g = ss(*grow, far / far.max(1, keepdims=True)); u, p = (r.uniform(0, 6.28), p) if phase is None else (phase[0], p + phase[1]); q = lag * p + .8 * np.sin(p * .017 + u) + r.uniform(-np.pi, np.pi, n) * (1 - same) + r.normal(0, .14, n) * same
    f = 2 * np.pi * far / (l * r.uniform(1 - vary * (1 - .85 * same), 1 + vary * (1 - .85 * same), (n, 1))) + q[:, None]; k = 1 + r.uniform(-1, 1, (n, 1)) * (.25 - .17 * same); return a * k * g * np.sin(f), out * k * g * (1 + np.cos(f - turn))
def strew(f, n, a=None, b=None, p=None, t0=0., t1=1., width=.011, thick=.30, lift=.003, root=-.003, rise=.020, bend=.0, flick=0., side=0., start=.45, taper=.45, point=.05, cover=None, seed=1, pts=16, K=8, tone=(.1, .9), tip=(.45, 1.35), soft=.55, loose=.7, roll=(.08, .18), big=1.6, inner=None, wave=None, cut=None, clump=None, hook=0., dense=None, swell=.24, high=.0075):
    """n locks along the flow from place a to b. t0, t1 = where on the flow a lock starts and ends; width = half its width in metres (the biggest; most are smaller, big = how uneven they are), thick = how thick it is compared with that,
    lift = how far it lies out from the flow, roll = how much it leans to one side (radians): each lock then lies with one edge over the next one, like tiles on a roof, root = how deep it starts, rise = after how many metres it has come out; bend = how far it wanders to the sides, flick = how far the tip stands out, side = how far the tip turns to one side;
    start, taper, point = its width at the root, where it begins to get thinner, and at the very tip (taper and point can be from-to, so that not all ends are alike; a lock that starts further out begins as a point under the others and has its full width after `swell` of its length); cover = never wider than this many times its share of the space there; soft = how much it takes the light from the whole head of hair;
    wave = dict(l = metres from one wave to the next, a = how far it swings to the sides, out = and out and in, grow = from where to where along the lock the waves get their full size, same = 1 when neighbours wave together, 0 when each goes its own way); cut = (z, z): the lock ends between these heights; clump = (places, how much, from where): neighbours come together to one tip for each so many places; hook = how far the tip turns back up again (part of the lock);
    dense = (z, z, k): between these heights the points of a lock lie k times as close, where a hat's edge presses smooth hair flat; high = no lock is thicker than twice this (metres)"""
    r = np.random.default_rng(seed); a, b = f.p0 if a is None else a, f.p1 if b is None else b; p = spread(r, n, a, b, loose) if p is None else np.asarray(p, float); n = len(p); s = np.linspace(0, 1, pts)[None]; ta, tb = pick(r, t0, n)[:, None], pick(r, t1, n)[:, None]; z = pick(r, cut, n) if cut else None; q = p[:, None]
    if clump:
        g_, much, start_ = clump; i = np.floor((p - f.p0) / g_); q = q + ((((i + .5 + .22 * np.sin(7.3 * i + f.p1)) * g_ + f.p0) - p) * much)[:, None] * ss(start_, 1, s) ** 1.3
        if cut: h_ = np.sin(i * 12.99 + f.p0 * 3.1) * 43758.5; z = cut[0] + (cut[1] - cut[0]) * (h_ - np.floor(h_)) + r.uniform(0, .012, n)
    tb = np.minimum(tb, f.reach(p, z)[:, None]) if cut else tb; t = ta + (tb - ta) * (s - pick(r, hook, n)[:, None] * ss(.60, 1, s) ** 1.6 if hook else s)
    if dense: s = closer(f, p, pts, ta, tb, dense); t = ta + (tb - ta) * s
    P = f.at(q, t); N = f.out(q, t); T = unit(np.gradient(P, axis=1)); S = np.cross(T, N); l = (lift[0] + (lift[1] - lift[0]) * ((np.arange(n) * .618 + r.uniform()) % 1) if isinstance(lift, (tuple, list)) else pick(r, lift, n))[:, None]; from_ = (ta[:, 0] > .03) * ta[:, 0] * f.long(p); late = from_[:, None] > 0; d = np.where(late, -.0045, pick(r, root, n)[:, None]); far = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=-1), 1)], 1); off = d + (l - d) * np.where(late, ss(0, max(rise, .025), far), ss(0, rise, far)) + pick(r, flick, n)[:, None] * ss(.40, 1, s) ** 1.7
    lat = bend_(r, n, s, pick(r, bend, n)) + pick(r, side, n)[:, None] * ss(.30, 1, s) ** 1.8
    if wave: x, y = waves(r, t * f.long(p)[:, None], p, **wave); lat = lat + x; off = off + y
    P = P + N * off[..., None] + S * lat[..., None]
    each = lambda v: pick(np.random.default_rng(seed + 77), v, n)[:, None] if isinstance(v, tuple) else v
    w = (width if np.ndim(width) else width * (.40 + .60 * r.uniform(0, 1, n) ** (1 / big))) * np.ones(n); W = w[:, None] * np.where(late, .04 + .96 * ss(0, swell, s), start + (1 - start) * ss(0, .30, s)) * (1 - (1 - each(point)) * ss(each(taper), 1, s) ** 1.15)
    if cover: W = np.minimum(W, cover * f.gap(p[:, None], t) * abs(b - a) / n * .5 + .0006)
    H = np.minimum(W * thick, high) * (.75 + .25 * ss(0, .3, s)); g = locks(P, W, H, N, K=K, tone=r.uniform(*tone, n) if isinstance(tone, tuple) else tone, tip=tip, roll=pick(r, roll, n)[:, None] * ss(.0, .3, s), rng=r); g["soft"], g["far"] = soft, from_; g["inner"] = tone[1] <= .4 if inner is None and isinstance(tone, tuple) else bool(inner); return g
def twine(P, N, r, pitch=.032, seed=1, tone=(.25, .75), soft=.1, inner=False, K=5, round_=.014, tight=.62):
    """hair twisted in two strands wound round each other along each path; r = the radius of the whole, pitch = metres for one turn"""
    g = np.random.default_rng(seed); n = len(P); r = pick(g, r, n)[:, None]; far = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=-1), 1)], 1); left = far[:, -1:] - far; S = np.cross(unit(np.gradient(P, axis=1)), N); R = r * np.sqrt(np.clip(1 - (1 - np.clip(left / round_, 0, 1)) ** 2, .02, 1)) * (.6 + .4 * ss(0, .02, far)); a = 2 * np.pi * far / pitch * g.uniform(.9, 1.1, (n, 1)) + g.uniform(0, 6.28, (n, 1)); D = [N * np.cos(a + q)[..., None] + S * np.sin(a + q)[..., None] for q in (0, np.pi)]
    W = np.concatenate([R * tight] * 2); return dict(locks(np.concatenate([P + d * (R * (1 - tight))[..., None] for d in D]), W, W, np.concatenate(D), K=K, tone=np.tile(g.uniform(*tone, n), 2), tip=(.8, 1.8), rng=g), soft=soft, inner=inner)
def strays(f, n, a=None, b=None, t0=(0., .3), t1=(.85, 1.), seed=9, **k):
    """single thin hairs that don't lie quite like the others"""
    return strew(f, n, a, b, t0=t0, t1=t1, seed=seed, **{**dict(width=.0011, thick=.8, lift=(.004, .010), bend=(.002, .006), flick=(0, .008), start=.6, taper=.5, point=.2, pts=14, K=5, soft=.4, big=3, tone=(.5, 1.)), **k})
def mirror(lines): return [[((-q[0], *q[1:]) if q else q) for q in l] for l in lines]
def clear(body, P, room=.027):
    """hair that hangs lower than the chin lies outside the clothes (the app moves it out over a hood, `overHood` in figure.ts)"""
    return P + (out_of(body, P, room) - P) * ss(1.40, 1.34, P[..., 2])[..., None]
def guided(sk, lines, n=48, step=5., calm=2, low=1.42, body=None, room=.027, nape=None):
    """a flow through a few hairs laid by hand. Each line goes from root to tip: (az, th, mm) = a direction from the middle of the head (see `direction`) and how many millimetres from the skin (th None = on the hairline),
    or (x, y, z, 0) = a place in metres. The flow's p is measured in millimetres from the first line to the last, on average; f.on(k) = p of line k. nape = how low the hairline was at the nape when they were laid (and 94 degrees behind the ear): they are stretched to where it is now"""
    from scipy.interpolate import CubicSpline, PchipInterpolator
    line = lambda az, **k: float(hairline((az + 180) % 360 - 180, 0., **{**LINE, **k}) * 30)
    def xyz(q):
        if len(q) == 4: return np.array(q[:3], float)
        az, th, mm = q; th = line(az) - .8 if th is None else 90 + (th - 90) * max(1., (line(az) - 90) / (np.interp(180 - abs(az % 360 - 180), [108, 122, 140], [94, nape - 8, nape]) - 90)) if nape and th > 90 and 100 < az % 360 < 260 else th
        return sk.at(direction(np.array([az], float), np.array([th], float)), np.array([mm / 1000.]))[0]
    Q = even(np.array([curve_([xyz(q) for q in l], 90) for l in lines]), n); d = np.linalg.norm(np.diff(Q, axis=0), axis=-1).mean(1) * 1000; ps = np.r_[0, np.cumsum(np.maximum(d, 2.))]; O = sk.off(Q); p = np.linspace(0, ps[-1], max(8, int(ps[-1] / step) + 1))
    G = (CubicSpline(ps, Q, axis=0, bc_type="natural") if len(ps) > 2 else PchipInterpolator(ps, Q, axis=0))(p); o = PchipInterpolator(ps, O, axis=0)(p); w = ss(low - .03, low + .02, G[..., 2]); l = np.linalg.norm(G - C, axis=-1, keepdims=True); G = C + (G - C) / l * (l + (w * (o - sk.off(G)))[..., None])
    if body is not None:
        G = clear(body, G, room)
        for _ in range(4): G[:, 2:-1] = .25 * G[:, 1:-2] + .5 * G[:, 2:-1] + .25 * G[:, 3:]
    for _ in range(calm): G[1:-1, 2:] = .25 * G[:-2, 2:] + .5 * G[1:-1, 2:] + .25 * G[2:, 2:]
    f = Flow.of(G, 0, ps[-1]); f.sk = sk; f.on = lambda k: float(np.interp(k, np.arange(len(ps)), ps)); return f
