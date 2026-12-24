"""The shoes from David's sheet of twenty. Every shoe is one smooth shape (a last with a shaft round the ankle, worked out as a field and turned into a net), and what it is sewn from
lies on it in real layers with a thickness: eyestay, toe guard, heel piece, stripes. So the edges are cut clean and throw a shadow. Sole, laces, tongue, collar roll and loops are built round it.

tint: light; how far from the edge of the piece (12 mm = 1); slot * 4 + seam, of 32; the stuff, of 16.
  slot = which colour of the shoe's palette (`pal`, 8 colours, the last one is the thread; "c" = the colour the pupil has chosen, "c*.6" = darker, "c+.3" = lighter)
  seam = 0 none, 1 one row of stitches along the edge, 2 two rows, 3 only a pressed edge
uv: metres along the edge (for the stitches), and metres up (soles). The stuffs are drawn in app/src/avatar/kickshade.ts."""
from shoes import *
from skimage.measure import marching_cubes
from scipy.interpolate import RegularGridInterpolator
from scipy.ndimage import gaussian_filter
STUFF = {k: i for i, k in enumerate(["leather", "suede", "mesh", "canvas", "rubber", "lace", "sock", "tumbled", "gloss", "nylon", "metal", "holes", "lining", "check", "foam", "elastic"])}
TOE = -.1330; HEEL = .1240
def look(p, slot, stuff, seam=0, edge=1.):
    """gives a piece its colour, stuff and seams"""
    n = len(p["V"]); p["c"] = np.c_[np.broadcast_to(edge, n), np.full(n, (slot * 4 + seam + .5) / 32), np.full(n, (STUFF[stuff] + .5) / 16)]; return p

# ---------- the shape ----------
WIDE = PchipInterpolator([0, .015, .05, .11, .19, .31, .44, .60, .75, .87, .945, .985, 1], [0, .0158, .0274, .0360, .0424, .0458, .0452, .0420, .0402, .0385, .0290, .0160, 0])
def plan(n=240, wide=1., toe=TOE, heel=HEEL, point=0., back=0.):
    """the sole seen from above, as a distance from MID for every angle; point = how much slimmer the toes are, back = how much wider it grows from the laces to the heel"""
    s = (1 - np.cos(np.linspace(0, np.pi, 400))) / 2; y = toe + (heel - toe) * s; w = WIDE(s) * wide * (1 - point * fall(s, .02, .34)) * (1 + back * ss(.24, .60, s)); P = np.r_[np.c_[footline(y) + w, y], np.c_[footline(y) - w * (1 - .05 * bell(s, .5, .2)), y][::-1]] - MID
    a = np.arctan2(P[:, 0], -P[:, 1]) % (2 * np.pi); o = np.argsort(a); g = np.linspace(0, 2 * np.pi, n, endpoint=False); R = np.interp(g, np.r_[a[o] - 2 * np.pi, a[o], a[o] + 2 * np.pi], np.tile(np.linalg.norm(P, axis=1)[o], 3)); return g, np.c_[np.sin(g), -np.cos(g)], gaussian_filter1d(R, 2 * n / 240, mode="wrap")
LEGZ = np.linspace(.092, .30, 14); LEGR = np.stack([legr(LEGA, z) for z in LEGZ])
def legat(a, z): return RegularGridInterpolator((LEGZ, np.r_[LEGA, 2 * np.pi]), np.c_[LEGR, LEGR[:, :1]], bounds_error=False, fill_value=None)(np.stack([np.clip(z, LEGZ[0], LEGZ[-1]), a % (2 * np.pi)], -1))
class Last:
    """ridge = the line over the toes and the instep: (y, height). square = how boxy the toes are. room = metres between the leg and the shaft, by height. top = height of the net"""
    def __init__(s, ridge=((-.133, .0450), (-.112, .0490), (-.085, .0525), (-.060, .0570), (-.035, .0650), (-.010, .0765), (.015, .0910), (.040, .1000), (.130, .0900)), square=4.4, wide=1., point=0., toe=TOE, back=0., lean=.10, room=((.06, .0040), (.10, .0046), (.30, .008)), top=.135, blend=.016, h=.0042, more=None):
        s.a, s.d, s.R = plan(wide=wide, point=point, toe=toe, back=back); s.ys = np.array(ridge)[:, 0]; H = PchipInterpolator(*np.array(ridge).T); z0 = .016
        g = [np.arange(.040, .222, h), np.arange(-.146, .138, h), np.arange(.006, top + .012, h)]; X, Y, Z = np.meshgrid(*g, indexing="ij"); e = np.stack([X - MID[0], Y - MID[1]], -1); r = np.linalg.norm(e, axis=-1); a = np.arctan2(e[..., 0], -e[..., 1]) % (2 * np.pi)
        R = np.interp(a, np.r_[s.a, 2 * np.pi], np.r_[s.R, s.R[0]]) - .0030; h_ = np.maximum(Z - z0, 0); R = R - .0022 * ss(.075, .118, Y); R = R * (1 - lean * ss(.02, .10, h_) * ss(-.09, -.03, Y)) + .0022 * bell(h_, .022, .012) - .0032 * ss(.016, .008, h_); p = square - 1.0 * ss(-.085, -.02, Y); q = 2.3
        f = ((r / R) ** p + (h_ / (H(np.clip(Y, s.ys[0], s.ys[-1])) - z0)) ** q) ** (2 / (p + q)) - 1; f = f / np.maximum(np.linalg.norm(np.stack(np.gradient(f, h), -1), axis=-1), 6.)
        e = np.stack([X - ANKLE[0], Y - ANKLE[1]], -1); a = np.arctan2(e[..., 0], -e[..., 1]); k = legat(a, Z) + np.interp(Z, *np.array(room).T); sh = np.maximum(np.linalg.norm(e, axis=-1) - k, .050 - Z)
        k = np.clip(.5 + .5 * (sh - f) / blend, 0, 1); F = sh * (1 - k) + f * k - blend * k * (1 - k)
        if more: F = more(X, Y, Z, F)
        F = np.where(Z > top + .006, np.maximum(F, Z - top - .006), F)
        v, t, _, _ = marching_cubes(gaussian_filter(F, .8), 0., spacing=(h, h, h)); s.F = RegularGridInterpolator(g, F, bounds_error=False, fill_value=None); G = np.gradient(gaussian_filter(F, 1.1), h); s.G = [RegularGridInterpolator(g, q, bounds_error=False, fill_value=None) for q in G]
        v = v + [q[0] for q in g]; E = edges_of(t); v = lap(v, E, 1., 3, .5); v = v - s.normal(v) * s.dist(v)[:, None]; f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = s.normal(v); t = t if (f * n[t[:, 0]]).sum() > 0 else t[:, ::-1]; s.v, s.t, s.n = clip(v, t, n, v[:, 2] - .0135)
    def dist(s, v): return s.F(v) / np.maximum(np.linalg.norm(np.stack([g(v) for g in s.G], 1), axis=1), .3)
    def normal(s, v): return unit(np.stack([g(v) for g in s.G], 1))
    def cut(s, f):
        """keeps what lies where f(points) > 0"""
        o = object.__new__(Last); o.__dict__.update(s.__dict__); o.v, o.t, o.n = clip(s.v, s.t, s.n, f(s.v)); o.n = unit(o.n); return o
    def fine(s, f, least=.0016, it=3):
        """a finer net where f(points) > 0, for small holes and tight curves"""
        o = object.__new__(Last); o.__dict__.update(s.__dict__); v, t, _ = finer(s.v, s.t, s.n, lambda q: f(q) > 0, least, it); k = v[:, 2] > .016; v[k] = v[k] - s.normal(v[k]) * s.dist(v[k])[:, None] * (s.dist(v[k])[:, None] < .001); o.v, o.t, o.n = v, t, s.normal(v); return o
    def rim(s, near=None): L = loops(s.t); L = [l for l in L if len(l) > 8]; return max(L, key=lambda l: s.v[l, 2].mean()) if near is None else L
    def ridge(s, n=800):
        """the line over the middle of the foot from the toes up the front of the shaft: points and normals"""
        r = Rays((s.v, s.t)); z = np.linspace(0, 1, 260); c = np.array([.118, .055, .030]); a = np.radians(np.linspace(95, 5, 260)); d = np.c_[0 * a, -np.sin(a), np.cos(a)]; P = []
        for y, dy, dz in np.r_[[(-.125 + .001 * i, 0, 1) for i in range(118)]]: P.append([footline(y), y, .30])
        p, _, ok = r.hit(np.array(P), [0, 0, -1.]); p = p[ok]; top = s.v[:, 2].max(); zs = np.arange(.06, top - .002, .001); q, _, ok2 = r.hit(np.c_[np.full(len(zs), .1135), np.full(len(zs), -.16), zs], [0, 1., 0]); q = q[ok2 & (q[:, 1] < .050)]
        k = np.argmin(np.abs(np.gradient(p[:, 2]) / np.maximum(np.gradient(p[:, 1]), 1e-6) - 1.0) + 9 * (p[:, 1] < -.03)); q = q[(q[:, 2] > p[k, 2] + .001) & (q[:, 1] > p[k, 1])]; L = resampled(np.r_[p[:k + 1], q], n); L[:, 0] = gaussian_filter1d(L[:, 0], 24, mode="nearest"); e = L[[0, -1]].copy(); L[:, 1:] = gaussian_filter1d(L[:, 1:], 8, axis=0, mode="nearest"); L[[0, -1]] = e
        return L, s.normal(L)
def base(m, slot, stuff, seam=0, th=0.): return look(piece(m.v + m.n * th, m.t, N=m.n), slot, stuff, seam)
def snapped(m, v, k, f):
    """moves the points k of a cut edge onto the line itself, as the net only crosses it here and there: a drawn curve stays a clean curve"""
    v = v.copy(); k = k[(np.abs(f(v[k])) < .0015)]; h = 2e-4
    for _ in range(4):
        p = v[k]; n = m.normal(p); a = f(p); g = np.stack([(f(p + e) - f(p - e)) / (2 * h) for e in np.eye(3) * h], 1); g = g - n * (g * n).sum(1, keepdims=True); q = (g ** 2).sum(1); s = np.where(q > .05, a / np.maximum(q, .05), 0); s = np.clip(s, -.0008, .0008); p = p - g * s[:, None]; v[k] = p - m.normal(p) * m.dist(p)[:, None]
    return v
def layer(m, f, slot, stuff, seam=1, th=.0014, soft=0., hide=()):
    """a piece of leather or cloth on the shoe, where f(points) > 0 (metres to its edge): cut clean, with a thickness and a rounded edge. soft = padded: metres it swells towards its middle, hide = the shapes of pieces that lie on this one"""
    v, t, n = clip(m.v, m.t, m.n, f(m.v)); L = [l for l in loops(t) if len(l) > 2]; v = snapped(m, v, np.unique(np.concatenate(L)), f); n = m.normal(v)
    P = np.concatenate([v[l] for l in L]); D = np.min([edgedist(v, t, l) for l in L], 0); al = np.concatenate([np.r_[0, np.cumsum(np.linalg.norm(np.diff(v[l], axis=0), axis=1))] for l in L]); u = al[cKDTree(P).query(v)[1]]
    V = v + n * (th + soft * np.sqrt(np.clip(D / .012, 0, 1) * (2 - np.clip(D / .012, 0, 1))))[:, None]; tk = t if not hide else t[~np.any([(h(v) > .0060)[t].all(1) for h in hide], 0)]; out = [look(piece(V, tk, N=n, uv=np.c_[u, v[:, 2]]), slot, stuff, seam, np.clip(D / .012, 0, 1))]
    for l in L:
        c = v[l]; m_ = len(l); tg = unit(np.roll(c, -1, 0) - np.roll(c, 1, 0)); o = np.cross(tg, n[l]); X = np.stack([c + n[l] * th, c + n[l] * th * .90 + o * .00016, c + o * .00022 - n[l] * .0004], 1); N = np.stack([n[l], unit(n[l] + o), o], 1); T = grid(m_, 3, True); f_ = np.cross(X.reshape(-1, 3)[T[:, 1]] - X.reshape(-1, 3)[T[:, 0]], X.reshape(-1, 3)[T[:, 2]] - X.reshape(-1, 3)[T[:, 0]])
        if (f_ * N.reshape(-1, 3)[T[:, 0]]).sum() < 0 and (o * (c - v[t].mean(1)[cKDTree(v[t].mean(1)).query(c)[1]])).sum() < 0: o = -o; X = np.stack([c + n[l] * th, c + n[l] * th * .90 + o * .00016, c + o * .00022 - n[l] * .0004], 1); N = np.stack([n[l], unit(n[l] + o), o], 1)
        f_ = np.cross(X.reshape(-1, 3)[T[:, 1]] - X.reshape(-1, 3)[T[:, 0]], X.reshape(-1, 3)[T[:, 2]] - X.reshape(-1, 3)[T[:, 0]]); T = T if (f_ * N.reshape(-1, 3)[T[:, 0]]).sum() > 0 else T[:, ::-1]; out.append(look(piece(X.reshape(-1, 3), T, N=N.reshape(-1, 3), uv=np.c_[np.repeat(al[:m_] * 0, 3), np.repeat(c[:, 2], 3)]), slot, stuff, 0, 0.))
    return glue(*out)

def shown(m, *fs):
    """without what lies well under other pieces and is never seen"""
    F = [f(m.v) > .0060 for f in fs]; k = ~np.any([q[m.t].all(1) for q in F], 0); i, j = np.unique(m.t[k], return_inverse=True); o = object.__new__(Last); o.__dict__.update(m.__dict__); o.v, o.n, o.t = m.v[i], m.n[i], j.reshape(-1, 3); return o
# ---------- regions: how many metres inside an edge a point lies ----------
def curve(P, n=14):
    """a smooth closed outline through the points"""
    P = np.asarray(P, float); m = len(P); t = np.arange(0, m, 1 / n); i = t.astype(int); f = (t - i)[:, None]; a, b, c, d = (P[(i + k) % m] for k in (-1, 0, 1, 2)); return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def inside_(P, q):
    """signed distance to a closed outline, above 0 inside"""
    a, b = P, np.roll(P, -1, 0); D = np.full(len(q), 9.); S = np.zeros(len(q), int)
    for p0, p1 in zip(a, b):
        e = p1 - p0; w = q - p0; h = np.clip((w @ e) / max(e @ e, 1e-14), 0, 1); D = np.minimum(D, np.linalg.norm(w - h[:, None] * e, axis=1)); c = (p0[1] > q[:, 1]) != (p1[1] > q[:, 1]); S += c & (q[:, 0] < (p1[0] - p0[0]) * (q[:, 1] - p0[1]) / (p1[1] - p0[1] + 1e-14) + p0[0])
    return np.where(S % 2 == 1, D, -D)
def side(P, smooth=True, only=0):
    """a shape seen from the side, (y, height); only = 1 the outer side of the foot, -1 the inner"""
    P = curve(P) if smooth else np.asarray(P, float); return lambda v: np.minimum(inside_(P, v[:, 1:]), 9 if not only else (v[:, 0] - footline(v[:, 1])) * only)
def near(P, w):
    """a strip w metres wide along a line on the shoe"""
    P = np.asarray(P); t = cKDTree(np.r_[P, (P[1:] + P[:-1]) / 2]); return lambda v: w - t.query(v)[0]
def both(*f): return lambda v: np.min([g(v) for g in f], 0)
def either(*f): return lambda v: np.max([g(v) for g in f], 0)
def but(f, *g): return lambda v: np.minimum(f(v), -np.max([q(v) for q in g], 0))
def under(*P): c = PchipInterpolator(*np.array(P).T); return lambda v: (c(v[:, 1]) - v[:, 2]) * .85        # below a line seen from the side
def throat(m, L, s0, s1, w=.0125, w1=None):
    """the gap where the tongue shows: along the ridge from s0 to s1 (metres from the toes), 2 w wide, rounded at the toes. -> metres inside it, metres along the ridge, and `strip(width)`: the band round it for the eyelets"""
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; N = m.normal(L); r = Rays((m.v, m.t)); a = np.linspace(0, np.pi, 15)[:-1]; s = np.r_[s0 + w - w * np.sin(a / 2 + np.pi / 2) , np.arange(s0 + w, s1, .003)]; k = np.r_[w * np.sin(a / 2), w + ((w1 or w) - w) * np.linspace(0, 1, len(s) - 14)]; Z = []
    for sg in (1., -1.): q = [across_(r, L, l, N, x, y, np.array([sg])) for x, y in zip(s, k)]; q = np.array([x[0][0] for x in q if x[2] is not None and np.abs(x[0][0]).sum() and x[0][0][1] < .06]); q[:, 1:] = gaussian_filter1d(q[:, 1:], 5, axis=0, mode="nearest"); Z.append(q)
    top = np.array([.1125, .045, .30]); Z = [np.r_[q, [q[-1] + unit(q[-1] - q[-4]) * x for x in (.01, .02, .03)]] for q in Z]; P = resampled(np.r_[Z[0][::-1], Z[1]], 700); tr = cKDTree(P); tg = unit(np.gradient(P, axis=0)); o = unit(np.cross(tg, m.normal(P))); mid = L[l > s0 + w]; mid = mid[cKDTree(mid).query(P)[1]]; o = o * np.sign((o * (mid - P)).sum(1, keepdims=True) + 1e-12)
    def f(v): d, i = tr.query(v); return np.where(v[:, 1] > .062, -.05, d * np.sign(((v - P[i]) * o[i]).sum(1) + 1e-12))
    return f, l
# ---------- soles ----------
def ringed(prof, slot, stuff, n=240, seam=0, **form):
    """a sole or a part of one: prof(angle, y) -> [(out from the upper's edge, height)] from below up"""
    a, d, r = plan(960, **form); P = MID + d * r[:, None]; P = around(np.c_[P, 0 * a], n, 0)[:, :2]; a = np.arange(n) * 2 * np.pi / n; d = P - MID; r = np.linalg.norm(d, axis=1); d = d / r[:, None]; pr = prof(a, P[:, 1]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[P, P[:1]], axis=0), axis=1))]; X = [np.c_[MID + d * ((r * o[1]) if isinstance(o, tuple) else r + o)[:, None], np.broadcast_to(z, n)] for o, z in pr]; X = np.stack([np.r_[x, x[:1]] for x in X], 1); k = X.shape[1]; V = X.reshape(-1, 3); T = grid(n + 1, k)
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); o = np.c_[V[T[:, 0], :2] - MID, 0 * T[:, 0]]; g = T[:, 0] % k == k // 2; T = T if (f[g] * o[g]).sum() > 0 else T[:, ::-1]; N = normals(V, T); N[:k] = N[-k:] = unit(N[:k] + N[-k:]); h = V[:, 2]; z = X[:, :, 2]; g = ((z - z.min(1, keepdims=True)) / np.maximum(np.ptp(z, axis=1, keepdims=True), 1e-6)).ravel(); return look(piece(V, T, N=N, uv=np.c_[np.repeat(s, k), h]), slot, stuff, seam, g)
def lift(y): return .0045 * ss(-.080, -.133, y) + .0012 * ss(.09, .124, y)          # the toes and the heel bend up from the ground
def cup(top=.0265, split=.0085, mid=(3, "rubber"), out=(1, "rubber"), bulge=.0010, up_=.004, heel=.003, **form):
    """a cup sole: a side that goes in over the upper with a stitched groove, and an outsole of another colour"""
    up = lambda y: top + up_ * ss(-.07, -.125, y) + heel * ss(.03, .12, y); q = lambda y, k: lift(y) + (up(y) - lift(y)) * k
    a = ringed(lambda a, y: [(-.0030, split + lift(y) - .0005), (.0006 + bulge, split + lift(y)), (.0012 + bulge, split + lift(y) + .0010), (.0010 + bulge, q(y, .55)), (.0006, q(y, .80)), (.0004, q(y, .93)), (-.0002, q(y, .985)), (-.0014, up(y)), (-.0060, up(y) - .0003), (-.0064, up(y) - .0040)], *mid, seam=1, **form)
    b = ringed(lambda a, y: [((0, 0.), lift(y)), ((0, .6), lift(y)), (-.0045, lift(y)), (-.0012, lift(y) + .0004), (.0008, lift(y) + .0018), (.0016 + bulge, lift(y) + .0040), (.0018 + bulge, split + lift(y) - .0008), (.0012 + bulge, split + lift(y)), (-.0010, split + lift(y))], *out, **form); return glue(a, b)
def lugs(top=.026, tread=.013, slot=1, mid=1, n=56, deep=.0036, heel=.0, gap=.17, welt=None, stuff="rubber", up_=.003, **form):
    """a deep tread: blocks with gaps round the edge, a plain band above them, and a stitched welt (slot) that the upper stands on"""
    m = n * 10; wav = lambda a: ss(gap - .07, gap + .03, np.abs((a / (2 * np.pi) * n) % 1 - .5) * 2)
    up = lambda y: top + up_ * ss(-.07, -.125, y); low = lambda y: lift(y) + (tread - .0050 if heel else 0) * ss(.010, .024, y) * ss(.0560, .0500, y)
    out = [ringed(lambda a, y: [((0, 0.), low(y) + .003), (-.0100, low(y) + .003 * (1 - wav(a))), (-.0008 - deep * (1 - wav(a)), low(y) + .0002 + .004 * (1 - wav(a))), (.0016 - deep * (1 - wav(a)), low(y) + .0014 + .004 * (1 - wav(a))), (.0022 - deep * (1 - wav(a)), low(y) + .0040), (.0022 - deep * (1 - wav(a)), tread + lift(y) - .0030), (.0018 - .6 * deep * (1 - wav(a)), tread + lift(y) - .0008), (.0016, tread + lift(y) + .0004)], slot, stuff, n=m, **form),
           ringed(lambda a, y: [(.0016, tread + lift(y)), (.0024, tread + lift(y) + .0008), (.0024, up(y) - .0040), (.0014, up(y) - .0030), (-.0030, up(y) - .0028)], mid, stuff, seam=2, **form)]
    if welt is not None: out.append(ringed(lambda a, y: [(.0010, up(y) - .0034), (.0030, up(y) - .0030), (.0036, up(y) - .0018), (.0030, up(y) - .0004), (.0010, up(y)), (-.0030, up(y) + .0002), (-.0076, up(y) - .001)], welt, "leather", **form))
    return glue(*out)

# ---------- what is built round the upper ----------
def rolled(m, L, r, slot, stuff, out=0., n=110, flat=1.):
    """a padded roll along the opening"""
    P = turned(around(m.v[L], n, 3), [0, 0, 1]); p = lip(P, r, out, 10); p["V"][:, 2] = (p["V"][:, 2] - np.repeat(P[:, 2], 10)) * flat + np.repeat(P[:, 2], 10); return look(p, slot, stuff)
def lined(m, L, slot, stuff="lining", deep=.05, thick=.0030):
    """the inside of the shoe under the opening"""
    D = cKDTree(around(m.v[L], 300, 0)).query(m.v)[0]; v, t, n = clip(m.v, m.t, m.n, deep - D); n = unit(n); D = edgedist(v, t, max(loops(t), key=lambda l: v[l, 2].mean())); return look(piece(v - n * (thick * ss(-.002, .004, D) + .0004)[:, None], t[:, ::-1], N=-n, ao=-(.62 - .42 * ss(0, deep * .8, D))), slot, stuff)
def rowsat(L, l, S, W):
    """where the holes lie: S = metres along the ridge, W = metres to each side"""
    return [(np.array([np.interp(s, l, L[:, j]) for j in range(3)]), w) for s, w in zip(S, np.broadcast_to(W, len(S)))]
def across_(r, L, l, N, s, w, k, bend=0.):
    c = np.array([np.interp(s, l, L[:, j]) for j in range(3)]); n = unit(np.array([np.interp(s, l, N[:, j]) for j in range(3)]) * [0, 1, 1]); g = np.cross([1., 0, 0], n); o = c + n * .06 + np.c_[k * w, 0 * k, 0 * k] + np.outer(bend * k * k, g); p, q, ok = r.hit(o, -n); return p, q, n
def laced(tops, L, l, N, S, W, slot, w=.0072, h=.0019, stuff="lace", cross=False):
    """flat laces from hole to hole, that lie on everything under them"""
    r = Rays(*[(p["V"], p["T"]) for p in tops]); out = []; k = np.linspace(-1, 1, 19); W = np.broadcast_to(W, len(S)); e = np.c_[np.arange(18), np.arange(1, 19)]
    for i, (s, b) in enumerate(zip(S, W)):
        for sg in ((1, -1) if cross and i < len(S) - 1 else (0,)):
            sk = s + (S[i + 1] - s) * (.5 + .5 * k * sg) if sg else np.full(19, s); q = [across_(r, L, l, N, a, b, np.array([c])) for a, c in zip(sk, k)]; p = np.array([x[0][0] for x in q]); n = unit(np.array([x[1][0] for x in q]) + np.array([x[2] for x in q])); hi = (p * n.mean(0)).sum(1)
            n = unit(lap(n, e, 1., 6)); lin = p[[0]] * (1 - (k[:, None] + 1) / 2) + p[[-1]] * (k[:, None] + 1) / 2; m = unit(n.mean(0)); d = np.maximum(((p - lin) @ m), 0); d = gaussian_filter1d(np.maximum.reduce([d, d.max() * .85 * (1 - np.abs(k) ** 3)]), 1.5); p = lin + (p - lin) - np.outer((p - lin) @ m, m) + np.outer(d, m)
            p = p + n * (h * .55 + (.0010 if sg > 0 else 0)); p[[0, -1]] -= n[[0, -1]] * h * 1.5; p[[0, -1]] += [[.0008, 0, 0], [-.0008, 0, 0]]; out.append(look(tape(p, n, w, h), slot, stuff))
    return out
def holes(tops, L, l, N, S, W, slot, r=.0026, stuff="metal", deep=True):
    """the eyelets: a ring pressed into the leather, dark inside"""
    R = Rays(*[(p["V"], p["T"]) for p in tops]); out = []
    for s, w in zip(S, np.broadcast_to(W, len(S))):
        for k in (-1., 1.):
            p, q, _ = across_(R, L, l, N, s, w * 1.04, np.array([k])); p, q = p[0], q[0]; e = unit(np.cross(q, [0, 1., .2])); g = np.cross(q, e); a = np.linspace(0, 2 * np.pi, 17); c = p + np.outer(np.cos(a) * r, e) + np.outer(np.sin(a) * r, g) + q * .0003; out.append(look(tube(c, r * .32, 6), slot, stuff))
    return out
def slab_(M, n, W, th, curl, slot, stuff, seam=0, nu=26, nv=17, tip=.18, side_=None):
    """a padded tongue or a loop's strap along the line M: W = half its width along the way, curl = how far its sides bend back round the leg"""
    q = np.linspace(0, 1, nu); M = resampled(M, 80); n_ = resampled(n, 80); M, n = (np.c_[tuple(np.interp(q, np.linspace(0, 1, 80), F[:, j]) for j in range(3))] for F in (M, n_)); n = unit(n); k = np.linspace(-1, 1, nv); W = np.interp(q, np.linspace(0, 1, len(W)), W) * (.5 + .5 * np.sqrt(np.clip(1 - np.clip((q - 1 + tip) / tip, 0, 1) ** 2.6, 0, 1))); th = th * np.minimum(1, .35 + 3 * (1 - q)); X = np.array([1., 0, 0]) if side_ is None else side_
    S = []
    for z in (1, -1): F = M[:, None] + X * (W[:, None] * k)[..., None] + n[:, None] * (z * th[:, None] / 2 * np.sqrt(np.clip(1 - np.abs(k) ** 5, 0, 1)))[..., None] - n[:, None] * (curl * (k * W[:, None] / W.max()) ** 2)[..., None]; S.append(F)
    out = []
    for z, F in zip((1, -1), S): V = F.reshape(-1, 3); T = grid(nu, nv); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f * n[T[:, 0] // nv]).sum() * z > 0 else T[:, ::-1]; ed = np.minimum(np.minimum(1 - np.abs(k)[None] , 9) * W[:, None], (1 - q)[:, None] * np.linalg.norm(M[-1] - M[0])); out.append(look(piece(V, T, uv=np.c_[np.repeat(q * np.linalg.norm(M[-1] - M[0]), nv), np.tile(k * .01 + .01, nu)], ao=1 if z > 0 else .6), slot, stuff, seam if z > 0 else 0, np.clip(ed.ravel() / .012, 0, 1)))
    c = np.stack([S[0][-1], S[1][-1]], 1).reshape(-1, 3); T = grid(nv, 2); f = np.cross(c[T[:, 1]] - c[T[:, 0]], c[T[:, 2]] - c[T[:, 0]]); T = T if (f @ unit(M[-1] - M[-2])).sum() > 0 else T[:, ::-1]; out.append(look(piece(c, T), slot, stuff)); return glue(*out)
def tongue_(m, L, l, N, s0, top, slot, stuff, w=.020, seam=1, th=.0052, gap=.0072):
    """from under the laces up in front of the leg"""
    zs = np.linspace(np.interp(l[-1], l, L[:, 2]) + .004, top, 6); f = legat(np.zeros(6), zs) + gap + np.linspace(0, .004, 6); s = np.linspace(s0, l[-1] - .006, 7); P = np.r_[np.c_[[np.interp(s, l, L[:, j]) for j in range(3)]].T + np.array([0, .0008, -.0012]), np.c_[np.full(6, .1125), ANKLE[1] - f, zs]]; P = resampled(P, 60)
    for _ in range(14): P[1:-1] = .25 * P[:-2] + .5 * P[1:-1] + .25 * P[2:]
    g = unit(np.gradient(P, axis=0)); n = unit(np.cross([1., 0, 0], g)); n = n * np.sign(-n[:, 1:2] + n[:, 2:] + 1e-9); return slab_(P, n, np.r_[w * .7, w * .85, w, w * 1.05, w * 1.05], th, .0062, slot, stuff, seam, nu=34)
def tied(m, L, l, N, tops, s, slot, size=1.15, high=0.):
    r = Rays(*[(p["V"], p["T"]) for p in tops]); p, q, n = across_(r, L, l, N, s, 0., np.array([0.])); n = unit(n + [0, -.15, 0]); f = -unit(np.cross([1., 0, 0], n)); f = f if f[2] < 0 else -f; return [look(p_, slot, "lace") for p_ in bow(p[0] + n * .0042, n, f, 0., size)]
def loop_(m, c, n, up, slot, stuff="canvas", w=.0060, h=.024, out=.006, seam=0):
    """a pull loop: a strap that stands up from the edge and comes down again"""
    a = np.linspace(0, np.pi, 21); n, up = unit(n), unit(up); M = c + np.outer(np.sin(a) ** .7 * h, up) + np.outer(-np.cos(a) * out / 2 + out / 2 - .001, n); g = unit(np.gradient(M, axis=0)); X = unit(np.cross(n, up)); return look(tape(M, np.cross(g, X), w * 2, .0016), slot, stuff)
def socked(top=.150): p = sock(top); return look(p, 0, "sock")

# ---------- the shoes ----------
def sprung(p, up=.011, y0=-.036, y1=-.120, heel=0.):
    """the whole shoe bends up in front of the ball of the foot, sole and all, so that the toes stand a little off the ground; heel = how much the foot stands higher at the back, so that the whole shoe is a gentle bow"""
    if p is None: return p
    t = np.maximum((y0 - p["V"][:, 1]) / (y0 - y1), 0); q = dict(p); q["V"] = p["V"] + np.c_[0 * t, 0 * t, up * t ** 2 + heel * ss(-.005, .105, p["V"][:, 1]) * np.clip(p["V"][:, 2] / .014, 0, 1) * ss(.098, .055, p["V"][:, 2])]; q["N"] = unit(p["N"] + np.c_[0 * t, 2 * up * t / (y0 - y1) * p["N"][:, 2], 0 * t]); return q
def ankleline(front, low, back, y0=.012):
    """the opening of a low shoe seen from the side"""
    c = PchipInterpolator([y0 - .03, y0, y0 + .018, .050, .076, .098, .118, .135], [.30, front + .030, front, low + .004, low, (low + back) / 2, back, back + .001]); return lambda v: (c(v[:, 1]) - v[:, 2]) * .8
def court():
    """1: a low leather court shoe: white, with toe guard, heel and collar in the second colour, and an old-white sole"""
    m = Last(point=.05, back=.09).cut(ankleline(.098, .0810, .0990)); L, N = m.ridge(); f, l = throat(m, L, .070, .165, .0112, .0155); rim = m.rim(); topl = m.v[rim]; gap = m.cut(f); body = m.cut(lambda v: -f(v) + .0004)
    edge = [q for q in loops(body.t) if len(q) > 20]; op = max(edge, key=lambda q: body.v[q, 2].mean())
    stay = but(both(lambda v: f(v) + .0150, lambda v: .046 - v[:, 1]), lambda v: f(v) - .0002)
    guard = both(under((-.140, .0385), (-.122, .0385), (-.104, .0392), (-.090, .0408), (-.079, .0445), (-.069, .0505), (-.058, .0560), (-.040, .0615), (-.020, .0680), (.13, .09)), lambda v: (-.0300 + (.066 - v[:, 2]) * .52 - v[:, 1]) * .89, lambda v: -f(v) - .0150)
    heel = side([(.150, .005), (.150, .130), (.104, .130), (.0985, .0960), (.0920, .0780), (.0790, .0600), (.0640, .0420), (.0560, .005)], False); quarter = side([(-.016, .010), (-.022, .090), (-.022, .130), (.110, .130), (.110, .010)], False)
    collar = but(both(lambda v: .0150 - cKDTree(topl[topl[:, 1] > .030]).query(v)[0], lambda v: v[:, 1] - .030), heel)
    toe = both(lambda v: np.minimum(-.070 - v[:, 1], v[:, 2] - .040), lambda v: -guard(v) - .0040, lambda v: .026 - np.abs(v[:, 0] - footline(v[:, 1])))
    parts = [base(gap, 0, "tumbled", 0, -.0006), base(shown(body, quarter, collar, guard, heel, stay), 0, "leather"), layer(body, but(quarter, lambda v: f(v) + .004), 0, "leather", 2, .0011), layer(body, collar, 0, "leather", 1, .0012, .0022), layer(body, guard, 1, "leather", 2, .0016), layer(body, heel, 1, "leather", 2, .0019), layer(body, stay, 0, "leather", 1, .0024)]
    parts += [layer(body, toe, 0, "holes", 0, .0003)]
    S = np.linspace(.079, .158, 6); W = np.linspace(.0168, .0215, 6); t = tongue_(m, L, l, N, .125, .122, 4, "tumbled"); lc = laced(parts, L, l, N, S, W, 0); ey = holes(parts, L, l, N, S, W, 6, .0020, "leather")
    shoe = glue(cup(.0270, .0085, (3, "rubber"), (1, "rubber"), point=.05, back=.09), *parts, lined(body, op, 2), rolled(m, rim, .0032, 1, "lining", -.0018), *ey, *lc); return parted(("shoe", mirrored(sprung(shoe, .011))), ("sock", mirrored(socked())), ("tongue", mirrored(t)))
def creased(X, Y, Z, k, z=.098, h=.026):
    """worn leather folds round the ankle: a few soft rings that run together at the sides"""
    a = np.arctan2(X - ANKLE[0], ANKLE[1] - Y); w = Z + .010 * np.cos(a) + .004 * np.sin(2 * a + .6); return k * bell(w, z, h) * (.6 * np.cos(w * 520 + 1.3 * np.sin(a * 2)) + .4 * np.cos(w * 330 - 2 * np.sin(a + 1))) * (.55 + .45 * np.cos(a * 2 + .4))
BOOT = dict(square=4.1, point=.0, toe=-.1180, ridge=((-.118, .0665), (-.105, .0735), (-.090, .0757), (-.075, .0740), (-.058, .0706), (-.044, .0714), (-.030, .0785), (-.012, .0910), (.010, .1030), (.035, .1130), (.130, .0800)), room=((.05, .001), (.075, .0026), (.10, .0034), (.13, .0054), (.16, .0056), (.22, .0060)), top=.202, more=lambda X, Y, Z, F: F - .0016 * bell(Z, .100, .030) - creased(X, Y, Z, .0014, .104))
FORM = lambda o: {k: o[k] for k in ("point", "toe", "wide", "back") if k in o}          # what the sole has to know of the shape
def laceboot():
    """11: a black leather boot: a smooth, round and high toe, quarters that meet over the instep, seven pairs of eyelets, a welt and a deep tread"""
    m = Last(**BOOT).cut(lambda v: .1880 + .005 * ss(.03, .10, v[:, 1]) - v[:, 2]); L, N = m.ridge(); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; end = l[-1]; at = lambda y: l[np.argmax(L[:, 1] > y)]; f, l = throat(m, L, at(-.050), end, .0080, .0105); rim = m.rim(); topl = m.v[rim]
    low = PchipInterpolator([-.14, -.056, -.047, -.041, -.034, -.018, .004, .024, .036, .044, .054, .15], [.40, .24, .135, .0960, .0800, .0700, .0610, .0510, .0400, .0260, .0, -.1]); ed = but(lambda v: (v[:, 2] - low(v[:, 1])) * np.interp(v[:, 1], [-.05, -.034, .03, .045], [.25, .75, .85, .55]), f)
    back = both(lambda v: .0085 - np.abs(v[:, 0] - .1105), lambda v: v[:, 1] - .070, lambda v: v[:, 2] - .070); heel = side([(.150, .005), (.150, .0800), (.120, .0830), (.100, .0760), (.085, .0600), (.074, .0400), (.070, .005)])
    parts = [base(shown(m, ed), 0, "leather"), layer(m, ed, 0, "leather", 2, .0018, hide=(heel, back)), layer(m, heel, 0, "leather", 2, .0029), layer(m, back, 4, "leather", 1, .0034)]
    S = np.linspace(at(-.031), end - .012, 7); W = np.linspace(.0135, .0165, 7); lcs = laced(parts, L, l, N, S, W, 5, .0050, .0030, cross=True); ey = holes(parts, L, l, N, S, W, 6, .0027, "metal"); b = topl[np.argmax(topl[:, 1])]
    top = glue(rolled(m, rim, .0022, 0, "leather", -.0008), lined(m, rim, 2, deep=.075)); up = [split(p, .122) for p in parts + lcs + ey]; t = tongue_(m, L, l, N, end - .03, .2060, 3, "tumbled", .0185, 1, .0036, .0050)
    shoe = glue(lugs(.0285, .0150, 1, 1, 46, heel=1, welt=1, **FORM(BOOT)), *[a for a, _ in up if a]); shaft = glue(*[b_ for _, b_ in up if b_], top, t, loop_(m, b + [0, -.001, -.012], [0, 1., 0], [0, 0, 1.], 1, h=.034, out=.008)); return parted(("shoe", mirrored(sprung(shoe, .022, -.014, heel=.005))), ("shaft", mirrored(shaft)), ("sock", mirrored(socked(.200))))
def footsock(top=.150, slot=5):
    """a sock over the instep and round the leg, for shoes that are open there: its lower part is always worn, the part round the leg is `sock`, which long trousers hide"""
    m = Last(ridge=((-.133, .0400), (-.112, .0440), (-.085, .0465), (-.060, .0510), (-.035, .0585), (-.010, .0700), (.015, .0860), (.040, .0980), (.130, .0600)), wide=.92, room=((.05, .0010), (.09, .0022), (.30, .0032)), top=top + .01, blend=.020).cut(lambda v: np.minimum(top - v[:, 2], np.maximum(v[:, 1] + .062, 0) * 1. - .0001)); P = turned(around(m.v[m.rim()], 90, 3), [0, 0, 1]); c = band(P + [0, 0, .001], [0, 0, 1.], .013, out=-.0014, puff=.0006, ribs=1, n=90); return split(glue(look(piece(m.v, m.t, N=m.n), slot, "sock"), look(c, slot, "sock")), .100)
LOW = dict(square=3.8, point=.02, toe=-.1200, ridge=((-.120, .0660), (-.108, .0735), (-.094, .0750), (-.078, .0718), (-.060, .0660), (-.045, .0655), (-.030, .0715), (-.012, .0850), (.010, .0990), (.030, .1040), (.130, .0900)), room=((.05, .0020), (.075, .0042), (.10, .0050), (.30, .008)))
def flat_(P): P = curve(P); return lambda v: np.where(v[:, 2] > .030, inside_(P, np.c_[v[:, 0] - footline(v[:, 1]), v[:, 1]]), -.05)        # a shape seen from above: (out from the middle of the foot, y)
def edgeline(m, f, n=160):
    """the longest edge of a region on the shoe, as an even line"""
    c = m.cut(f); L = max(loops(c.t), key=len); return around(c.v[L], n, 3)
def rope(m, P, r, slot, stuff="leather", every=.0042, deep=.35, lift=.0012):
    """a gathered seam along a closed line: the leather is drawn together at every stitch"""
    P = around(P, 720, 2); l = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1).sum(); k = round(l / every); a = np.arange(720) / 720; R = r * (1 - deep + deep * np.abs(np.sin(np.pi * k * a)) ** .7); return look(tube(P + m.normal(P) * lift, R, 7), slot, stuff)
def loafer():
    """17: a black loafer on a deep tread: a gathered seam round the toes, the tongue stands up in front of the ankle, a strap with a slot across it"""
    line = PchipInterpolator([-.14, -.040, -.026, -.018, .000, .030, .060, .090, .115, .135], [.30, .150, .0900, .0825, .0755, .0752, .0800, .0875, .0935, .0950]); plug = curve([(0, .1125), (.0150, .1115), (.0235, .1060), (.0265, .0940), (.0285, .0800), (.0300, .0400), (0, .0300), (-.0300, .0400), (-.0285, .0800), (-.0265, .0940), (-.0235, .1060), (-.0150, .1115)])
    m = Last(**LOW).cut(lambda v: np.maximum((line(v[:, 1]) - v[:, 2]) * .85, np.where(v[:, 1] < .040, inside_(plug, np.c_[v[:, 0] - footline(np.minimum(v[:, 1], .02)), v[:, 2]]), -.05))); rim = m.rim()
    apron = flat_([(0, -.1010), (.0165, -.0965), (.0265, -.0820), (.0305, -.062), (.0315, -.040), (.0330, -.010), (0, .010), (-.0330, -.010), (-.0315, -.040), (-.0295, -.062), (-.0250, -.0820), (-.0155, -.0965)]); strap = side([(-.0320, .010), (-.0360, .040), (-.0430, .062), (-.0460, .080), (-.0460, .120), (-.0200, .120), (-.0190, .078), (-.0100, .056), (-.0030, .036), (.002, .010)], False)
    slit = flat_([(0, -.0345), (.0100, -.0338), (.0175, -.0312), (.0100, -.0305), (0, -.0303), (-.0100, -.0305), (-.0175, -.0312), (-.0100, -.0338)]); back = both(lambda v: .0080 - np.abs(v[:, 0] - .1085), lambda v: v[:, 1] - .070); heel = side([(.150, .005), (.150, .0660), (.120, .0660), (.100, .0600), (.082, .0470), (.074, .0300), (.070, .005)]); vamp = lambda v: -apron(v)
    P = edgeline(m, both(apron, lambda v: -.0290 - v[:, 1])); P = P[P[:, 1] < -.0385]; P = P[np.argsort(np.arctan2(P[:, 0] - footline(P[:, 1]), -.055 - P[:, 1]))]; P = resampled(P, 420); w = round(np.linalg.norm(np.diff(P, axis=0), axis=1).sum() / .0034); a = np.linspace(0, 1, 420); seam = look(tube(P + m.normal(P) * .0020, .0023 * (.80 + .20 * np.abs(np.sin(np.pi * w * a)) ** .6), 8), 0, "gloss")
    m_ = m.fine(lambda v: slit(v) + .006)
    parts = [base(shown(m, but(vamp, lambda v: v[:, 1] + .041), but(strap, slit), heel), 0, "gloss"), layer(m, both(vamp, lambda v: -.026 - v[:, 1]), 0, "gloss", 0, .0016, .0022, hide=(strap,)), layer(m, heel, 0, "gloss", 2, .0014), layer(m, back, 0, "gloss", 1, .0022), layer(m_, but(strap, slit), 0, "gloss", 1, .0032, .0006), {**(q := base(m_.cut(slit), 2, "suede", 0, .0002)), "ao": np.full(len(q["V"]), .03)}]
    foot, leg_ = footsock(); shoe = glue(lugs(.0295, .0150, 1, 1, 46, heel=1, welt=1, **FORM(LOW)), *parts, seam, lined(m, rim, 2, deep=.040), rolled(m, rim, .0020, 0, "gloss", -.0008), foot); return parted(("shoe", mirrored(sprung(shoe, .023, -.014, heel=.005))), ("sock", mirrored(leg_)))
def split(p, z):
    """the triangles of a piece below and above a height, so that trousers can hide the shaft"""
    k = p["V"][p["T"]][:, :, 2].mean(1) < z; out = []
    for q in (k, ~k):
        if not q.any(): out.append(None); continue
        i, j = np.unique(p["T"][q], return_inverse=True); out.append({**{a: p[a][i] for a in ("V", "N", "c", "uv", "ao")}, "T": j.reshape(-1, 3)})
    return out
PIECES = [
    ("shoe-lugloafer", loafer, "kick", ["feet"], dict(pal=["c", "c+.02", "c*.8", "c+.03", "c*.80", "#f3f2ee", "#85888f", "c+.10"], own="black")),
    ("shoe-court", court, "kick", ["feet"], dict(pal=["#f6f5f2", "c^.40", "c^.28", "#eadfc4", "#e6e4df", "#f6f6f4", "#d9d7d1", "#dcdad4"], own="green")),
    ("shoe-laceboot", laceboot, "kick", ["feet", "ankle"], dict(pal=["c", "c+.02", "c*.8", "c+.03", "c*.80", "c+.015", "#85888f", "c+.10"], own="black", tall=1)),
]
