"""Six more bags, made for the girls (David 2026-12-24: "only the boys' bags show, not the girls'"), with the kit in bags.py and the filled cloth in sewn.py: a quilted bag on a chain, a baguette bag
with flowers, a bag with a bow and a handle of pearls, a small handbag for the hand, a slim city backpack and a pleated mini bag. Our own designs after the kinds in David's reference photos; nothing is copied.
build.py reads PIECES at the end.  python3 purses.py fill quilt ...  fills those again."""
from bags import *
from scipy.ndimage import gaussian_filter1d as gf1
def raised(b, h, sink=None):
    """the front of a filled body stands out by h(u, v): padding between rows of stitches; sink(u, v) = how far the front and its edge are pressed in where a flap lies over them"""
    k = np.unique(b.T[b.b["part"] < 2]); V = b.V.copy(); V[k] += b.N[k] * (h(V[k, 0], V[k, 2]) * ss(.35, .8, b.N[k, 1]))[:, None]
    if sink: V[k, 1] -= sink(V[k, 0], V[k, 2]) * ss(V[:, 1].mean(), V[:, 1].max() - .012, V[k, 1])
    b.V = V; b.N = normals(V, b.T); return b
def diamonds(p, much):
    """padding sewn in diamonds, p metres from row to row"""
    return lambda u, v: much * (np.abs(np.sin(np.pi * (u + v) / p) * np.sin(np.pi * (u - v) / p)) + 1e-6) ** .42
def rows_of(p, box, on, keep, thread=1.):
    """the stitches in the valleys of diamonds(p): on(u, v) = points and the way out, keep(u, v) = where there is padding"""
    q = []; (x0, x1), (y0, y1) = box; m = int((x1 - x0 + y1 - y0) / p) + 2
    for s in (-1, 1):
        for k in range(-m, m + 1):                                        # u + s v = k p
            v = np.linspace(y0, y1, 60); u = k * p - s * v; g = keep(u, v) & (u > x0) & (u < x1)
            if g.sum() > 5: i = np.where(g)[0]; P, N = on(u[i[0]:i[-1] + 1], v[i[0]:i[-1] + 1]); q.append(stitch(P, N, thread, lift=.0004))
    return q
class Flap:
    """a flap that comes from the back, goes over the top of the bag and hangs down in front to low(u); th thick. half_ = half its width, corner = how far in from the bag's sides its shape is taken (it lies straight over the bag's soft corners), pad = padding as h(u, v)"""
    def __init__(s, b, half_, low, th=.0026, lift=.0012, nu=41, ns=46, pad=None, corner=.046):
        us = np.linspace(-half_, half_, nu); V = b.V; vt = V[np.abs(V[:, 0]) < half_ * .8][:, 2].max(); ry = Rays((V, b.T)); k = np.abs(V[:, 2] - vt + .012) < .010; ym = V[k, 1].mean(); c = np.array([0, ym, vt - .022]); inner = np.abs(V[:, 0]).max() - corner; P = np.zeros((nu, ns, 3))
        for i, u in enumerate(us):
            a = np.radians(np.linspace(-78, 78, 60)); d = np.c_[0 * a, np.sin(a), np.cos(a)]; w = np.clip(u, -inner, inner); o = c + [w, 0, 0]; h, _, ok = ry.hit(o + d * .2, -d); h = h[ok]; h[:, 0] = u; v = np.linspace(h[-1, 2] - .003, low(u), 40); f = np.c_[np.full(40, u), b.y(np.full(40, w), v, True), v]
            C = np.r_[h, f]; C[:, 2] -= .10 * max(0, abs(u) - inner) * ss(vt - .03, vt, C[:, 2]); C = C[np.r_[True, np.linalg.norm(np.diff(C, axis=0), axis=1) > 1e-5]]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; t = np.linspace(0, L[-1], ns); P[i] = np.stack([np.interp(t, L, C[:, j]) for j in range(3)], 1)
        P[..., 1] = np.maximum(gf1(gf1(P[..., 1], 3.5, axis=0, mode="nearest"), 1.4, axis=1, mode="nearest"), P[..., 1] * 1.); P[..., 2] = gf1(P[..., 2], 1.2, axis=0, mode="nearest")
        N = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))); N = -N if N[nu // 2, ns - 5, 1] < 0 else N; s.P, s.N, s.us, s.ns, s.lift, s.th = P, N, us, ns, lift, th; s.Q = P + N * (lift + th); s.pad = pad
        s.S = np.cumsum(np.r_[0, np.linalg.norm(np.diff(P[nu // 2], axis=0), axis=1)]); s.front = int(np.argmax((N[nu // 2, :, 1] > .75)))
    def piece(s, g=0., stuff="leather", dark=0.):
        P, N = s.P, s.N; nu, ns = P.shape[:2]; h = np.zeros((nu, ns)); uv = np.stack([P[..., 0], np.broadcast_to(-s.S, (nu, ns))], -1)
        if s.pad: m = np.minimum(np.minimum(np.arange(nu), np.arange(nu)[::-1])[:, None] * (s.us[1] - s.us[0]), (np.arange(ns)[::-1] * s.S[-1] / ns)[None]); h = s.pad(P[..., 0], P[..., 2]) * ss(.004, .011, m) * ss(.5, .85, N[..., 1])
        O = P + N * (s.lift + s.th + h)[..., None]; ed = np.zeros((nu, ns), bool); ed[[0, -1]] = True; ed[:, -1] = True; O[ed] -= N[ed] * s.th * .35; o = grid(nu, ns); f = np.cross(O.reshape(-1, 3)[o[:, 1]] - O.reshape(-1, 3)[o[:, 0]], O.reshape(-1, 3)[o[:, 2]] - O.reshape(-1, 3)[o[:, 0]]); o = o if (f * N.reshape(-1, 3)[o[:, 0]]).sum() > 0 else o[:, ::-1]; q = [piece(O.reshape(-1, 3), o, g, dark, S_[stuff], uv=uv.reshape(-1, 2), ao=1. if not s.pad else (1 - .55 * ss(.62, .10, h / h.max()) * ss(.004, .011, m) * ss(.5, .85, N[..., 1])).ravel())]
        i = np.r_[[(0, j) for j in range(ns)], [(a, ns - 1) for a in range(1, nu)], [(nu - 1, j) for j in range(ns - 2, -1, -1)]]; A = O[i[:, 0], i[:, 1]]; M = N[i[:, 0], i[:, 1]]; tg = unit(np.gradient(A, axis=0)); B = unit(np.cross(tg, M)); c = P[nu // 2, ns // 2]; B = B * np.sign((B * (A - P[np.clip(i[:, 0], 3, nu - 4), np.minimum(i[:, 1], ns - 4)])).sum(1))[:, None]; s.rim = A, M, B
        R = np.stack([A, A + B * s.th * .45 - M * s.th * .30, A + B * s.th * .40 - M * s.th * .8, A - M * (s.th * 1.2 + s.lift)], 1); T = grid(len(A), 4); p = piece(R.reshape(-1, 3), T, g, dark, S_[stuff], uv=np.c_[np.repeat(np.arange(len(A)) * .004, 4), np.tile(np.arange(4) * .001, len(A))]); f = np.cross(p["V"][T[:, 1]] - p["V"][T[:, 0]], p["V"][T[:, 2]] - p["V"][T[:, 0]])
        if (f * B[T[:, 0] // 4]).sum() < 0: p["T"] = T[:, ::-1]; p["N"] = -p["N"]
        return glue(*q, p)
    def hem(s, d=.0034, thread=1.):
        A, M, B = s.rim; k = slice(2, -2); C = A[k] - B[k] * d + M[k] * s.th * .35; C = np.stack([gf1(C[:, j], 1.2, mode="nearest") for j in range(3)], 1); return stitch(C, M[k], thread, lift=.0004)
    def on(s, u, v, lift=0.):
        """points on the flap's outside, in front"""
        from scipy.interpolate import LinearNDInterpolator as L; q = s.Q[:, s.front:].reshape(-1, 3); n = s.N[:, s.front:].reshape(-1, 3)
        if not hasattr(s, "f"): s.f = L(q[:, [0, 2]], np.c_[q[:, 1], n], fill_value=np.nan)
        r = s.f(np.c_[np.ravel(u), np.ravel(v)]); bad = np.isnan(r[:, 0]); d, i = cKDTree(q[:, [0, 2]]).query(np.c_[np.ravel(u), np.ravel(v)]); r[bad] = np.c_[q[i, 1], n[i]][bad]; m = unit(r[:, 1:]); return np.c_[np.ravel(u), r[:, 0], np.ravel(v)] + m * lift, m
    def at(s, u, v, lift=0.): p, n = s.on([u], [v], lift); return At(p[0], unit(n[0] * [.3, 1, .6]), (0, 0, 1))
def lug(a, w=.013, l=.016, g=0., b=0.):
    """a leather tab with a ring in it; Y = where the ring is. Returns the pieces and the middle of the ring"""
    y = np.array([-l, -l * .4, .002, .007, .0095, .007, .002, -l * .5]); z = np.array([.0022, .0028, .0036, .0040, 0, -.0040, -.0036, -.0030]); f = np.array([1, 1, 1, .7, 0, -.7, -1, -1]); t = np.array([0, 0, .2, .7, 1, .7, .2, 0]); q = [ribbon(a(0., y, z), np.outer(f, a.Z) + np.outer(t, a.Y), w, .0022, g, 0, "leather"), stud(a.move(y=-l * .62, z=.0038), .0028, .0020, 0, b), oring(a.move(y=.0125), .0078, .0015, b)]; return q, a(0, .0150, 0)
def hung(name, F, b, parts, ends, line_, reach=0., k=None, most=.060):
    """the bag on the body, with its strap across it: line_(C, D, way) gives the strap's pieces"""
    p = [F.put(glue(*parts))]; rests_on(name, F, b, most); C, D, way = sling(F, ends[0], ends[1], reach=reach)
    if reach: p += [hook(aimed(e, F(q), F.Y), .95) for e, q in ((C[0], ends[0]), (C[-1], ends[1]))]
    return glue(*p, *line_(C, D, way))
def slim(name, w=.0115, g=0., hole=True, rows=.0021):
    """a slim leather strap with a small buckle low in front"""
    def f(C, D, way):
        C1, D1 = shortened(C, D, .001, .001); k = 30; a = At(C1[k] + D1[k] * .0020, D1[k], C1[k + 2] - C1[k - 2]); return strapped(name, C, way, w, .0024, [strap(C1, D1, w, .0024, g, 0, "leather", rows, 0. if g else 1.), ribbon(C1[k - 12:k + 3] + D1[k - 12:k + 3] * .0028, D1[k - 12:k + 3], w * .96, .0020, g, 0, "leather"), buckle(a.move(z=.0026), w + .0085, .0165, .0014)] + [eyelet(At(C1[i] + D1[i] * .0040, D1[i], C1[i + 1] - C1[i]), .0009) for i in (19, 22, 25)], hard=[2, 3, 4, 5])
    return f
def blossom(a, r=.011, g=1., s="suede", n=5, heart_=0.):
    """a flower cut in suede, with a small gold ball in the middle"""
    t = np.linspace(0, 2 * np.pi, 60, endpoint=False); q = r * (.70 + .30 * np.abs(np.cos(n * t / 2)) ** .8); return glue(plate(a, np.c_[q * np.sin(t), q * np.cos(t)], .0019, .0006, g, 0, s), ball(a.move(z=.0021), r * .25, r * .25, r * .17, 0, heart_, "metal", 10, 6))
def quilt():
    """the quilted bag: soft leather padded in diamonds, a flap over the top with a lock that is turned, and a chain with a band of leather beside it"""
    owned("quilt", None); O, _, _, out = frame(-54, .822); F = Frame(O, out); W, H, p = .196, .132, .0250; rest = F.body(np.linspace(-W / 2, W / 2, 7), np.linspace(-H / 2, H / 2, 5)); ol = rr(W, H, .020, n=300); held = lambda V, c: ((np.abs(np.abs(V[:, 0]) - W / 2 + .006) < .009) & (V[:, 2] > H / 2 - .026)) * 1.
    b = Body("quilt", ol, .050, .0040, rest, held, press=70., load=.05, bend=16., steps=2400, coarse=2.6, iron=.7); pad = diamonds(p, .0034); base = lambda u, v: b.on(u, v, .0004); lo = lambda u: -.022 + .010 * (np.abs(u) / (W / 2)) ** 6
    fl = Flap(b, W / 2 - .004, lo, .0030, .0022, pad=pad, nu=67, ns=60); calm = lambda u, v: ss(W / 2 - .001, W / 2 - .012, np.abs(u)) * ss(-.027, -.034, v); raised(b, lambda u, v: pad(u, v) * calm(u, v), lambda u, v: .0075 * ss(-.018, .0, v) * ss(.045, .080, np.abs(u))); body = b.cloth("leather"); q = body["V"]; k = body["N"][:, 1] > .5; body["ao"][k] = (1 - .55 * ss(.62, .10, pad(q[:, 0], q[:, 2]) / .0034) * calm(q[:, 0], q[:, 2]))[k]; parts = [body, fl.piece(), fl.hem(.0036, 0.)]
    parts += rows_of(p, ((-W / 2 + .010, W / 2 - .010), (-H / 2 + .008, -.032)), base, lambda u, v: v < 0, 0.) + rows_of(p, ((-W / 2 + .012, W / 2 - .012), (-.012, H / 2 - .010)), fl.on, lambda u, v: v > -.014, 0.)
    for j in (0, 1): C, N = b.seam(j); parts.append(tub(C + N * .0004, .0017, 5, 0, 0, "leather", closed=True))
    a = fl.at(0, -.006, .0022); parts += [plate(a, outline_rr(.034, .026, .007, 40), .0026, .0009, 0, 0, "metal"), plate(a.move(z=.0022), outline_rr(.027, .019, .005, 36), .0010, .0003, 1, 0, "leather"), mark(a.move(z=.0030), .0145, 0, "metal", .0022)]; ends = []
    for s in (-1, 1): q = b.V[(b.V[:, 0] * s > W / 2 - .016) & (b.V[:, 2] > H / 2 - .014)].mean(0); a = At([s * (W / 2 + .0005), q[1], H / 2 - .012], (s, 0, .12), (0, 0, 1)); r, e = lug(a, .015, .016); parts += r; ends.append(e)
    def rope(C, D, way):
        t = unit(np.gradient(C, axis=0)); B = unit(np.cross(t, D)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; return strapped("quilt", C, way, .0100, .0084, [chain(C, D, .0135, .0098, .0015), ribbon(C + B * (np.sin(L / .0135 * np.pi) * .0012)[:, None], D, .0042, .0022, 0, 0, "leather")])
    return hung("quilt", F, b, parts, ends, rope)
def baguette():
    """the baguette bag: long and low, thick canvas with leather ends, flowers sewn on, a leather tongue over the zip and a flower that hangs from the ring"""
    owned("baguette", None); O, _, _, out = frame(-50, .822); F = Frame(O, out); X, Y = .118, .052; rest = F.body(np.linspace(-X, X, 7), np.linspace(-Y, Y, 5))
    ol = half([(0, -.054), (.060, -.054), (.100, -.050), (.116, -.036), (.119, -.010), (.116, .022), (.110, .046), (.098, .053), (.060, .046), (0, .043)]); held = lambda V, c: ((np.abs(V[:, 0]) > .098) & (V[:, 2] > .042)) * 1.
    b = Body("baguette", ol, lambda u, v, k: .046 - .022 * ss(-.01, .05, v), .0046, rest, held, press=34., load=.14, bend=6., steps=2800, coarse=2.4, gather=lambda P, E: np.where((P[:, 2] > .030) & edge(P, ol), .95, 1.)); parts = [b.cloth("canvas")]
    for j in (0, 1): C, N = b.seam(j); parts.append(tub(C + N * .0004, .0017, 5, 1, 0, "leather", closed=True))
    C, N = between(*b.seam(.5), lambda P: (P[:, 2] > .0) & (np.abs(P[:, 0]) < .092)); parts += [strip(C, N, .011, 0, 0, "zip", .0012, .0007), puller(At(C[-5] + N[-5] * .0018, N[-5], C[-3] - C[-7]), .022, 0, "leather", 1)]
    for s in (-1, 1):                                                       # leather ends, with a curved edge
        o = smooth([(s * .1085, .043), (s * .100, .040), (s * .090, .022), (s * .084, -.004), (s * .080, -.030), (s * .078, -.047), (s * .092, -.0475), (s * .106, -.040), (s * .1135, -.024), (s * .1145, .004), (s * .1120, .028)], 200); parts.append(skin(b, o, .0020, 1, 0, "leather", .0014, .0050, False, .0030, 0))
    v = np.linspace(.041, -.012, 22); P, N = b.on(0 * v, v, .0026, True); t0 = b.V[np.abs(b.V[:, 0]) < .01]; vt = t0[:, 2].max(); ym = t0[t0[:, 2] > vt - .004, 1].mean(); P = path(np.r_[[(0, ym - .012, vt - .006), (0, ym - .004, vt + .0022), (0, ym + .004, vt + .0018)], P[2:]], 34); N = unit(np.cross([1, 0, 0], np.gradient(P, axis=0))); N = N if N[-1, 1] > 0 else -N; parts.append(strap(P, N, .026, .0026, 1, 0, "leather", .0028, 0.))
    a = At(P[-1] + N[-1] * .0012, N[-1]); parts += [lathe(a.move(z=-.001), [(.0128, -.0008), (.0130, .0016), (.0118, .0026), (0, .0026)], 26, 1, 0, "leather"), lathe(a.move(z=.0014), [(.0096, 0), (.0100, .0012), (.0088, .0024), (.0072, .0018), (0, .0018)], 24, 0, 0, "metal"), mark(a.move(z=.0030), .0088, 0, "metal", .0012)]
    for u, v, r, h in ((-.058, .014, .0115, 1), (-.030, -.024, .0130, 1), (-.064, -.030, .0085, 0), (.034, .010, .0085, 1), (.058, -.014, .0130, 1), (.030, -.032, .0095, 0), (.064, .024, .0080, 0), (-.030, .018, .0070, 0)): parts.append(blossom(b.at(u, v, .0008).turned(u * 900), r, 1, "suede" if h else "leather"))
    ends = []
    for s in (-1, 1): q = b.V[(b.V[:, 0] * s > .098) & (b.V[:, 2] > .042)].mean(0); a = At(q + [0, 0, .004], (0, 1, 0), (s * .30, 0, 1)); r, e = lug(a, .015, .016, 1); parts += r; ends.append(e); last = a
    a = At(ends[1] + [.004, .010, -.006], (0, 1, 0)); parts += [tub(a(np.array([0, .001, 0, -.001]), np.array([.004, -.008, -.018, -.028]), np.array([0, .004, .006, .006])), .0009, 6, 1, 0, "leather"), blossom(a.move(y=-.036, z=.007), .0145, 1, "leather"), oring(a.move(y=.002), .0050, .0010)]
    return hung("baguette", F, b, parts, ends, slim("baguette", .0125, 1.), .029)
def bow_on(a, W=.150, H=.062, g=1., s="canvas"):
    """a big bow of soft cloth: two loops that are drawn together under the knot, with folds that run out from it, and two tails"""
    q = []; ku = np.linspace(0, 1, 34); kv = np.linspace(-1, 1, 25)
    for sd in (-1, 1):
        t = ku * np.pi; r = np.sin(t / 1.) ** .62; far = np.where(ku < .5, 1, 1)                                # out along the front, round the end and back behind
        x = .005 + (W / 2 - .005) * np.sin(np.pi * ku) ** .70; lay = np.cos(np.pi * ku); K, L = np.meshgrid(ku, kv, indexing="ij"); Xx = np.interp(K, ku, x); e = ss(0, .75, (Xx - .005) / (W / 2 - .005)); wide = (.0085 + (H / 2 - .0085) * e ** .85) * (1 + .05 * np.cos(np.pi * L))
        fold = (np.cos(L * 3.5 * np.pi + .6 * sd) * .0032 + np.cos(L * 6.1 * np.pi + 1.1) * .0012) * (1 - e) ** .8 * ss(-.02, .15, e + .08); puff = np.sin(np.pi * np.clip(e, 0, 1) * .5 + .25) * (1 - .55 * np.abs(L) ** 2.6); y = np.interp(K, ku, lay) * (.0035 + .0125 * puff * np.sin(np.pi * np.clip((Xx - .004) / (W / 2 - .003), 0, 1)) ** .75) + .012 + fold * np.sign(np.interp(K, ku, lay) + .2)
        z = L * wide + .0020 * np.sin(L * 2.2 + sd) * e - .004 * e; bend = Xx - .0075 * np.abs(L) ** 2 * e * (-1); P = a(sd * bend, z, y).reshape(-1, 3); T = grid(34, 25); p = piece(P, T, g, 0, S_[s], uv=np.c_[(K * .16).ravel(), z.ravel()]); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); k = (f @ a.Z)[:200].sum() + (f @ a.Z)[: len(T) // 4].sum()
        if k < 0: p["T"] = T[:, ::-1]; p["N"] = -p["N"]
        Q = P.reshape(34, 25, 3); q.append(p)
        for j, w in ((1, 1), (23, -1)): C = Q[1:-1, j]; n = p["N"].reshape(34, 25, 3)[1:-1, j]; q.append(stitch(C, n, 0, lift=.0006))
        # the tail under it
        kt = np.linspace(0, 1, 22); L_ = np.linspace(-1, 1, 13); K, L = np.meshgrid(kt, L_, indexing="ij"); w = .0070 + .0125 * K ** .8; dr = np.array([sd * .46, -1.]); dr /= np.linalg.norm(dr); nx = np.array([-dr[1], dr[0]]); l = .068 * K * (1 - .0 * L) + (.010 * np.abs(L) ** 1. * K ** 6); wave = .0030 * np.sin(K * 5.5 + sd) * K + np.cos(L * 3 * np.pi) * .0018 * (1 - K) ** 1.2
        P = a(dr[0] * l + nx[0] * L * w, -.004 + dr[1] * l + nx[1] * L * w, .0060 - .0020 * K + wave).reshape(-1, 3); T = grid(22, 13); p = piece(P, T, g, 0, S_[s], uv=np.c_[l.ravel(), (L * w).ravel()]); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
        if (f @ a.Z).sum() < 0: p["T"] = T[:, ::-1]; p["N"] = -p["N"]
        q.append(p); Q = P.reshape(22, 13, 3); n = p["N"].reshape(22, 13, 3); q += [stitch(Q[1:-1, j], n[1:-1, j], 0, lift=.0006) for j in (1, 11)]
    # the knot: a band round the middle, with folds along it
    t = np.linspace(0, 2 * np.pi, 28, endpoint=False); u = np.linspace(-1, 1, 15); K, L = np.meshgrid(t, u, indexing="ij"); r = 1 - .10 * L ** 2 + .045 * np.cos(L * 2.5 * np.pi); P = a(L * .0105 * (1 + .10 * np.cos(K) ** 2), np.cos(K) * .0150 * r, .0125 + np.sin(K) * .0125 * r).reshape(-1, 3); T = grid(28, 15, True); p = piece(P, T, g, 0, S_[s], uv=np.c_[(K * .014).ravel(), (L * .011).ravel()]); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    if (f * (P[T[:, 0]] - a(0, 0, .0125))).sum() < 0: p["T"] = T[:, ::-1]; p["N"] = -p["N"]
    return glue(*q, p)
def bow():
    """the bag with a bow: a small domed bag in velvet, a big soft bow in front, a handle of pearls and a slim strap"""
    owned("bow", None); O, _, _, out = frame(-54, .826); F = Frame(O, out); rest = F.body(np.linspace(-.09, .09, 7), np.linspace(-.07, .07, 5)); ol = half([(0, -.068), (.050, -.068), (.082, -.064), (.093, -.048), (.095, -.010), (.088, .030), (.066, .056), (.034, .067), (0, .070)]); held = lambda V, c: ((np.abs(np.abs(V[:, 0]) - .078) < .010) & (V[:, 2] > .030) & (V[:, 2] < .054)) * 1.
    b = Body("bow", ol, lambda u, v, k: .060 - .012 * ss(0, .07, v), .0050, rest, held, press=60., load=.05, bend=16., steps=2400, coarse=2.4, iron=.7); parts = [b.cloth("suede")]
    for j in (0, 1): C, N = b.seam(j); parts.append(tub(C + N * .0005, .0019, 6, 1, 0, "leather", closed=True))
    C, N = b.seam(.42); Z, Zn = between(C, N, lambda P: P[:, 2] > .050); parts += [strip(Z, Zn, .013, 0, 0, "zip", .0014, .0008), puller(At(Z[int(len(Z) * .24)] + Zn[int(len(Z) * .24)] * .0018, Zn[int(len(Z) * .24)], Z[int(len(Z) * .24) + 1] - Z[int(len(Z) * .24) - 1]), .022, 0, "leather", 1)]
    a = b.at(0, .006, .0006); a = At(a.p, unit(a.Z * [0, 1, .4])); parts.append(bow_on(a, .138, .058)); parts.append(mark(b.at(.066, -.042, .0012), .0110, 0, "metal", .0014)); ends = []
    C, N = b.seam(.5)
    for s in (-1, 1): i = np.argmin(np.abs(C[:, 2] - .036) + (C[:, 0] * s < 0) * 9); n = unit(N[i - 4:i + 5].mean(0)); a = At(C[i] + n * .0002, n, (0, 0, 1)); r, e = lug(a, .013, .012, 1); parts += r; ends.append(e)
    top = b.V[np.abs(b.V[:, 0]) < .05]; zt = top[:, 2].max(); y = b.V[b.V[:, 2] > .05, 1].mean(); t = np.linspace(0, np.pi, 15); C = np.c_[-.042 * np.cos(t), np.full(15, y), zt - .004 + .046 * np.sin(t) ** .85]                          # pearls on a wire
    parts.append(tub(C, .0010, 5, 0, 0, "metal")); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; n = 13; m = np.linspace(.008, L[-1] - .008, n); parts += [ball(At([np.interp(x, L, C[:, j]) for j in range(3)], (0, 1, 0)), *([.0043 + .0010 * np.sin(np.pi * i / (n - 1))] * 3), 1, 0, "patent", 12, 8) for i, x in enumerate(m)]
    parts += [lathe(At([s * .042, y, zt - .006], (0, 0, 1), (0, 1, 0)), [(.0062, -.004), (.0066, .001), (.0050, .0028), (.0030, .0040), (0, .0042)], 14, 0, 0, "metal") for s in (-1, 1)]; return hung("bow", F, b, parts, ends, slim("bow", .0100, 1.), .029)
def handbag():
    """the small handbag, carried in the hand: soft leather that widens downwards, two round handles, a zip pocket, studs, buckled bands at the corners and narrow fringes"""
    owned("handbag", None); W, H, drop = .232, .158, .078; F = Frame([GRIP[0] - .036, GRIP[1], GRIP[2] - drop - H / 2], (1, 0, 0)); rest = lambda u, v: 0 * np.asarray(u, float); hx = .046
    ol = half([(0, -.079), (.070, -.079), (.106, -.077), (.116, -.066), (.114, -.030), (.107, .030), (.103, .066), (.098, .077), (.070, .078), (0, .076)]); held = lambda V, c: ((np.abs(np.abs(V[:, 0]) - hx) < .014) & (V[:, 2] > .062)) * 1.
    b = Body("handbag", ol, lambda u, v, k: .074 - .046 * ss(-.05, .078, v), .0046, rest, held, press=26., load=.10, bend=7., steps=3000, coarse=1.5, gather=lambda P, E: np.where((P[:, 2] > .070) & edge(P, ol), .97, 1.)); parts = [b.cloth("leather")]
    for j in (0, 1): C, N = b.seam(j); parts.append(tub(C + N * .0004, .0017, 5, 0, 0, "leather", closed=True))
    C, N = between(*b.seam(.5), lambda P: (P[:, 2] > .04) & (np.abs(P[:, 0]) < .092)); parts += [strip(C, N, .012, 0, .5, "zip", .0012, .0007), puller(At(C[-6] + N[-6] * .0018, N[-6], C[-4] - C[-8]), .026, .5, "leather", 0)]
    # a yoke with a curved lower edge, the zip pocket in it, studs
    yo = half([(0, .004), (.030, .004), (.052, .012), (.062, .030), (.066, .056), (.064, .066), (.030, .067), (0, .067)]); parts.append(skin(b, yo, .0020, 0, 0, "leather", .0006, .0050, True, .0030, 1)); u = np.linspace(-.042, .042, 26); P, N = b.on(u, np.full(26, .030), .0034, True); parts += [strip(P, N, .012, 0, .5, "zip", .0004, .0007), puller(At(P[3] + N[3] * .0012, N[3], P[0] - P[3]), .020, .5, "leather", 0)] + [stitch(side(P, N, d), N, 1, lift=.0007) for d in (.0068, -.0068)]
    for s in (-1, 1): parts += [stud(b.at(s * x, v, .0030), .0040, .0032, 0, .5) for x, v in ((.054, .060), (.054, .047), (.040, .013), (.014, .0115))]
    ends = {}; tz = b.V[:, 2].max()
    for f in (0, 1):
        for s in (-1, 1):
            if f: q = b.at(s * hx, .064, .0024)
            else: k = b.b["back"]; e = b.V[k[np.argmin(np.linalg.norm(b.V[k][:, [0, 2]] - [s * hx, .076], axis=1))]]; q = At([e[0], e[1], .064], (0, -1, 0))
            parts += [patch(q.move(y=-.001), outline_rr(.017, .030, .0060, 30), .0022, 0, "leather", .0022, 1), stud(q.move(y=-.010, z=.0022), .0028, .0020, 0, .5), oring(q.move(y=.010, z=.0052), .0080, .0016, .5)]; ends[f, s] = q(0, .0155, .0054)
    # corners: a slanting band with a buckle, and long narrow fringes under it
    k = np.random.default_rng(5)
    for s in (-1, 1):
        t = np.linspace(0, 1, 18); u = s * (.062 + .046 * t); v = -.066 + .040 * t; P, N = b.on(u, v, .0020, True); parts += [strap(P, N, .0125, .0020, 0, 0, "leather", .0022, 1), buckle(At(P[8] + N[8] * .0024, N[8], P[10] - P[6]), .0200, .0165, .0015, .5), stud(At(P[2] + N[2] * .0012, N[2]), .0024, .0018, 0, .5)]
        for i in range(3): z = np.linspace(0, 1, 9); l = .058 + k.uniform(-.008, .006); u0, v0 = s * (.050 + .0045 * i), .006 - .002 * i; vv = v0 - l * z; Q, M = b.on(np.full(9, u0) + np.cumsum(k.normal(0, .0009, 9)), np.maximum(vv, -.070), .0022, True); parts.append(ribbon(Q, M, .0030, .0012, 0, 0, "suede"))
        parts.append(stud(b.at(s * .0545, .006, .0034), .0042, .0032, 0, .5))
    a = At(ends[1, -1] + [0, .003, -.004], (0, 1, 0)); parts += [blossom(a.move(x=-.013, y=-.026, z=.013), .0125, 1, "leather"), tub(a(np.array([0, -.006, -.013]), np.array([0, -.008, -.015]), np.array([0, .008, .013])), .0008, 5, 1, 0, "leather")]
    vs = np.linspace(-H / 2 + .01, H / 2 - .008, 16); lo, hi = [np.array([f(b.V[np.abs(b.V[:, 2] - v) < .010, 1]) for v in vs]) for f in (np.min, np.max)]; from scipy.interpolate import UnivariateSpline; g = UnivariateSpline(vs, (lo + hi) / 2, k=3, s=len(vs) * 4e-6); y0 = float(g(vs[-1])); at = lambda v: np.clip(v, vs[0], vs[-1])
    p = glue(*parts); v = p["V"][:, 2].copy(); p["V"][:, 1] -= g(at(v)) - y0; p["N"] = unit(p["N"] + np.outer(p["N"][:, 1] * g.derivative()(at(v)) * (at(v) == v), [0, 0, 1])); parts = [p]; t = H / 2 + drop
    for f in (0, 1):
        y = y0 + (.0050 if f else -.0050); a, z = [e - [0, g(at(e[2])) - y0, 0] for e in (ends[f, -1], ends[f, 1])]; C = path([a, a + [-.001, 0, .020], [-.0410, (a[1] + y) / 2, t - .030], [-.0250, y, t - .006], [0, y, t], [.0250, y, t - .006], [.0410, (a[1] + y) / 2, t - .030], z + [.001, 0, .020], z], 60); parts += [tub(C, .0046, 10, 0, 0, "leather"), stitch(C + [0, 0, 0] + unit(np.c_[0 * C[:, 0], np.full(60, 1. if f else -1.), 0 * C[:, 0]]) * .0046, (0, 1 if f else -1, 0), 1)]
        parts += [lathe(At(e, (0, 0, 1), (0, 1, 0)), [(.0052, -.002), (.0056, .001), (.0056, .009), (.0050, .010)], 12, 0, .5, "metal") for e in (a, z)]
    F.O = F.O + F.Y * (.036 - y0); handbag.half = float((hi - lo).max() / 2); return F.put(glue(*parts))
def citypack():
    """the slim city backpack: nylon that is drawn together with a cord under a flap, two buckled bands, a zip pocket, leather trimmings and slim straps"""
    owned("citypack", None); W, H, z0 = .212, .290, .982; F = Frame((0, 0, z0), (0, 1, 0)); back = backside(np.linspace(-.11, .11, 9), np.linspace(z0 - H / 2, z0 + H / 2, 9)); rest = lambda u, v: back(np.asarray(u), z0 + np.asarray(v)); held = lambda V, c: np.isin(np.arange(len(V)), np.unique(c["T"][c["part"] == 2])) * 1.
    ol = half([(0, -.145), (.064, -.145), (.094, -.141), (.104, -.124), (.106, -.060), (.102, .020), (.092, .090), (.080, .124), (.062, .134), (0, .136)]); ch = .092; ol_ = ol
    b = Body("citypack", ol, lambda u, v, k: .086 - .024 * ss(.02, .13, v), .0058, rest, held, press=34., load=.05, bend=2.4, steps=2800, coarse=3., iron=.5, gather=lambda P, E: np.where((np.abs(P[:, 2] - ch) < .0060) & (P[:, 1] > rest(P[:, 0], P[:, 2]) + .015), .62, 1.)); parts = [b.cloth("nylon", lambda pt, w, V: np.where(pt == 0, -.108 - w[:, 1], -.02))]
    for j in (0, 1): C, N = b.seam(j); parts.append(tub(C + N * .0005, .0019, 5, 1, 0, "leather", closed=True))
    u = np.linspace(-.103, .103, 50); P, N = b.on(u, np.full(50, -.108), .0020, False); parts += [ribbon(P, N, .0090, .0016, 1, 0, "leather")]
    # the flap, with a rounded lower edge, a hem and two bands
    lo = lambda u: .010 + .034 * (np.abs(u) / .080) ** 3.2; fl = Flap(b, .077, lo, .0032, .0040, nu=45, ns=50); parts.append(fl.piece(0, "nylon")); k = fl.rim[1][:, 1] > .25; parts += [tub((fl.rim[0] - fl.rim[1] * .0010)[k], .0020, 6, 1, 0, "leather"), fl.hem(.0060, 1.)]
    # the zip pocket under it
    pv = -.066; po = rr(.136, .078, .016, 0, pv, 200); pk = Body("citypack-pocket", po, lambda u, v, k: .018, .0056, lambda u, v: b.y(u, v, True) - .001, held, press=60., load=.06, bend=5., coarse=3., iron=.8, gather=lambda P, E: np.full(len(P), .98)); parts.append(pk.cloth("nylon")); C, N = pk.seam(0); parts.append(tub(C + N * .0004, .0016, 6, 1, 0, "leather", closed=True)); C, N = pk.seam(1); parts.append(tub(C, .0016, 6, 0, 0, "webbing", closed=True))
    u = np.linspace(-.050, .050, 34); P, N = pk.on(u, np.full(34, pv + .024), .0010, True); parts += [strip(P, N, .013, 0, 0, "zip", .0004, .0007), puller(At(P[-4] + N[-4] * .0012, N[-4], P[-7] - P[-4]), .024, 0, "leather", 1)] + [stitch(side(P, N, d), N, 1, lift=.0007) for d in (.0072, -.0072)]
    top = highest(b, pk)
    for s in (-1, 1):
        x = s * .042; z = fl.S; P, N = fl.on(np.full(16, x), np.linspace(.100, lo(x) + .004, 16), .0006); v2 = np.linspace(lo(x) + .002, -.034, 12); Q = over(np.c_[np.full(12, x), v2], top, .0036); P = path(np.r_[P, Q[1:]], 46); N = unit(np.cross([1, 0, 0], np.gradient(P, axis=0))); N = N if N[20, 1] > 0 else -N; parts.append(strap(P, N, .0170, .0024, 1, 0, "leather", .0024, 0.)); i = 29; parts += [buckle(At(P[i] + N[i] * .0034, unit(N[i - 2] + N[i + 3])), .0265, .0230, .0018), stud(At(P[-4] + N[-4] * .0012, N[-4]), .0030, .0022)] + [eyelet(At(P[j] + N[j] * .0014, N[j]), .0010) for j in (34, 37)]
    a = fl.at(0, .058, .0012); parts += [patch(a, outline_rr(.040, .027, .005, 40), .0020, 1, "leather", .0026, 0), mark(a.move(z=.0019), .0135)]
    # the cord that draws it together comes out at both sides under the flap
    for s in (-1, 1): r = np.unique(np.concatenate(b.b["rows"])); q = b.V[r]; q = q[np.argmin(np.abs(q[:, 2] - ch + .004) + np.abs(q[:, 1] - q[:, 1].mean()) * .3 + (q[:, 0] * s < 0) * 9)]; a = At(q + [s * .002, 0, 0], (s, .25, 0)); parts += [eyelet(a, .0034), tub(a(np.array([0, .002, .004, .003]), np.array([0, -.010, -.028, -.044]), np.array([0, .007, .006, .005])), .0019, 7, 1, 0, "cord"), tassel(a.move(x=.003, y=-.044, z=.005), .024, 10, 1, r=.0042)]
    # side pockets, flat, with a leather edge
    for s in (-1, 1): r0, r1 = b.b["rows"][1], b.b["rows"][-2]; vv = np.linspace(-.118, -.052, 16); yy = np.linspace(0, 1, 11); A, B_ = np.meshgrid(yy, vv, indexing="ij"); G = b.V[np.unique(np.concatenate(b.b["rows"]))]; G = G[G[:, 0] * s > .05]; f = lambda r: np.interp(vv, *(lambda C: (C[np.argsort(C[:, 2]), 2], C[np.argsort(C[:, 2]), 1]))(b.V[r][b.V[r][:, 0] * s > .06])); y0, y1 = f(r1), f(r0); Yw = y0[None] * (1 - A) + y1[None] * A; d_, i_ = cKDTree(G[:, 1:]).query(np.c_[Yw.ravel(), B_.ravel()], k=6); wt = 1 / (d_ + .002) ** 2; U_ = ((np.abs(G[i_, 0]) * wt).sum(1) / wt.sum(1)).reshape(A.shape); P = np.stack([s * (U_ + .0020 + .010 * np.sin(np.pi * A) ** .8 * ss(-.122, -.095, B_)), Yw, B_], -1); T = grid(11, 16); p = piece(P.reshape(-1, 3), T, 0, 0, S_["nylon"], uv=np.c_[Yw.ravel(), B_.ravel()]); fn = np.cross(p["V"][T[:, 1]] - p["V"][T[:, 0]], p["V"][T[:, 2]] - p["V"][T[:, 0]]); parts += [p if fn[:, 0].sum() * s > 0 else dict(p, T=T[:, ::-1], N=-p["N"]), ribbon(P[:, -1] + [s * .0006, 0, 0], [s, 0, 0], .008, .0020, 1, 0, "leather"), tub(P[:, 0], .0014, 5, 1, 0, "leather")]
    zt = b.V[:, 2].max(); y = b.V[(b.V[:, 2] > zt - .012), 1].min() + .010; C = path([(-.030, y, zt - .004), (-.027, y, zt + .018), (0, y - .002, zt + .031), (.027, y, zt + .018), (.030, y, zt - .004)], 30); parts.append(strap(C, np.c_[C[:, 0] * 1.2, C[:, 1] * 0, C[:, 2] - zt + .012], .014, .0036, 1, 0, "leather", .0024, 0.))
    p = F.put(glue(*parts)); bk = np.unique(b.b["T"][b.b["part"] == 2]); probe("citypack", F(b.V[bk]), np.tile([0, 1., 0], (len(bk), 1)), 4, .080); trunk("citypack", F(b.V), F.Y); return glue(p, *shoulders("citypack", z0 + .108, rest(0, 0), (.084, z0 - .096), .038, "nylon", x0=.045))
class Plain:
    """a body that is drawn and not filled, with what rests_on() asks for"""
    def __init__(s, V, T, back): s.V, s.T, s.N = V, T, normals(V, T); s.b = dict(T=T, part=np.where(back, 2, 0))
def pleat():
    """the pleated mini bag: a fan of pressed pleats from a stiff band of leather, a round handle of leather and a long thin chain"""
    owned("pleat", None); O, _, _, out = frame(-55, .826); F = Frame(O, out); rest = F.body(np.linspace(-.10, .10, 7), np.linspace(-.06, .06, 5)); n, m, rows = 13, 6, 22; hi, lo = .030, -.066; y0 = float(rest(np.array([0.]), np.array([0.]))[0]) + .001
    t = np.linspace(0, 1, rows); V = []; UV = []
    def sect(k, x):                                                          # how wide and how deep it is at the height k (0 = the band, 1 = the hem)
        w = .062 + .044 * k ** .9; d = .0125 + .0215 * np.sin(np.pi * (.62 * ss(.06, 1., k) + .0)) ; return x * w, d * (1 - np.abs(x) ** 3.2)
    c = np.linspace(-1, 1, n * m + 1); ph = (np.arange(n * m + 1) % m) / m; saw = np.where(ph < .72, ph / .72, 1 - (ph - .72) / .28); saw[-1] = 0                               # one long side of each pleat, one short
    for k in t: x, d = sect(k, c); amp = (.0010 + .0078 * ss(.05, .9, k)) * (1 - .55 * np.abs(c) ** 4); shift = -.0042 * k * saw * .9; z = hi + (lo - hi) * k - .007 * k * (1 - np.abs(c) ** 2) + .0022 * k * saw; V.append(np.c_[x + shift, y0 + .022 + d + amp * saw + .0010 * np.sin(k * 7 + c * 9) * k, z]); UV.append(np.c_[c * .10, z])
    P = np.stack(V, 1); fr = piece(P.reshape(-1, 3), grid(n * m + 1, rows), 0, 0, S_["canvas"], uv=np.stack(UV, 1).reshape(-1, 2), ao=.38 + .62 * ss(.0, .60, np.repeat(saw, rows))); f = np.cross(fr["V"][fr["T"][:, 1]] - fr["V"][fr["T"][:, 0]], fr["V"][fr["T"][:, 2]] - fr["V"][fr["T"][:, 0]])
    if f[:, 1].sum() < 0: fr["T"] = fr["T"][:, ::-1]; fr["N"] = -fr["N"]
    x = np.linspace(-1, 1, 21); B = np.stack([np.c_[sect(k, x)[0], y0 + .022 - .9 * sect(k, x)[1], hi + (lo - hi) * k - .007 * k * (1 - x ** 2)] for k in t[::3]], 1); bk = piece(B.reshape(-1, 3), grid(21, B.shape[1]), 0, 0, S_["canvas"], uv=B.reshape(-1, 3)[:, [0, 2]]); f = np.cross(bk["V"][bk["T"][:, 1]] - bk["V"][bk["T"][:, 0]], bk["V"][bk["T"][:, 2]] - bk["V"][bk["T"][:, 0]])
    if f[:, 1].sum() > 0: bk["T"] = bk["T"][:, ::-1]; bk["N"] = -bk["N"]
    bt = np.stack([P[::2, -1], np.stack([np.interp(P[::2, -1, 0], B[:, -1, 0], B[:, -1, j]) for j in range(3)], 1)], 1); parts = [fr, bk, piece(bt.reshape(-1, 3), grid(len(bt), 2), 0, .5, S_["canvas"], uv=bt.reshape(-1, 3)[:, :2])]; b = Plain(np.r_[fr["V"], bk["V"]], np.r_[fr["T"], bk["T"] + len(fr["V"])], np.r_[np.zeros(len(fr["T"]), bool), np.ones(len(bk["T"]), bool)])
    # the hem: a row of stitches along the pleats' lower edge
    C = P[:, -2] + fr["N"].reshape(P.shape)[:, -2] * .0004; parts.append(stitch(C, fr["N"].reshape(P.shape)[:, -2] + [0, .4, 0], 1))
    # the band of leather round the top, with a flap edge, a lock and the round handle
    a = np.linspace(0, 2 * np.pi, 72); e = lambda ax, dy, z: np.c_[np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .72 * ax, y0 + .022 + np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .72 * dy, np.full(72, z)]; ot = unit(np.c_[np.sin(a), np.cos(a) * 2.4, 0 * a])
    for z, ax, dy, w in ((.0325, .0665, .0190, .026),): C = np.stack([gf1(q, 1.2, mode="wrap") for q in e(ax, dy, z).T], 1); C[-1] = C[0]; parts += [ribbon(C, ot, w, .0034, 1, 0, "leather")] + [stitch(C + ot * .0019 + [0, 0, d], ot, 0) for d in (.0098, -.0098)]
    lid = np.array([(np.sin(q) * .0655, np.cos(q) * .0180) for q in np.linspace(0, 2 * np.pi, 48, endpoint=False)]); parts.append(plate(At((0, y0 + .022, .0420), (0, 0, 1), (0, 1, 0)), lid, .0030, .0010, 1, 0, "leather")); q = At((0, y0 + .022 + .0212, .0310), (0, 1, .02)); parts += [plate(q, outline_rr(.026, .019, .0050, 36), .0026, .0009, 0, 0, "metal"), mark(q.move(z=.0022), .0120, 0, "metal", .0016)]
    t = np.linspace(-.18, np.pi + .18, 44); C = np.c_[-.050 * np.cos(t), np.full(44, y0 + .022), .0500 + .046 * np.sin(t)]; parts += [tub(C, .0046, 10, 1, 0, "leather"), stitch(C + [0, .0046, 0], (0, 1, 0), 0)] + [lathe(At(C[i], (0, 0, 1), (0, 1, 0)), [(.0064, -.006), (.0068, -.002), (.0066, .004), (.0052, .0055)], 14, 0, 0, "metal") for i in (0, -1)]; ends = []
    for s in (-1, 1): a_ = At((s * .0685, y0 + .022, .034), (s, 0, 0), (0, 0, 1)); parts += [stud(a_.move(z=.000), .0042, .0030), oring(At(a_(0, .004, .0050), (0, 1, 0)), .0066, .0014)]; ends.append(a_(0, .0115, .0055))
    return hung("pleat", F, b, parts, ends, lambda C, D, way: strapped("pleat", C, way, .0066, .0062, [chain(C, D, .0100, .0064, .0011)]))
MADE = (("quilt", quilt, dict(duo="deep", arms=[0, .24])), ("baguette", baguette, dict(duo="cream", arms=[0, .24])), ("bow", bow, dict(duo="cream", arms=[0, .24])), ("handbag", handbag, dict(duo="tan", carry=[GRIP[0], GRIP[2], -GRIP[1], .050])), ("citypack", citypack, dict(duo="tan")), ("pleat", pleat, dict(duo="tan", arms=[0, .24])))
PIECES = [("bag-" + n, stiff(f), "bag", [], {"probes": PROBES.setdefault(n, []), "trunk": TRUNK.setdefault(n, []), **({} if "carry" in more else {"straps": STRAPS.setdefault(n, [])}), **more}) for n, f, more in MADE]
