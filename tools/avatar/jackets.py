"""David's sheet of 20 jackets and coats (2026-12-24): the kinds that are not suit jackets, in our own cuts. The suit jackets are in formal.py.

Some are worn open. Their shell is one of tailor.py's, cut open down the front, narrower there, and let fall once more over what is worn under it: opened(), kept in cache/open-*.npz (python3 jackets.py [name ...], about ten seconds each).
What is sewn on: seam() lays a narrow strip of the same cloth along a line and the shader draws the seam and its stitches on it (kind "sewn", app/src/avatar/sewn.ts), swept() draws a profile along an edge (button strips, waistbands, cuffs),
panel() is a pocket or a flap as a pattern piece. uv = metres from the nearest seam or edge in two families: near(a, b)."""
from coats import *; from folds import armplace, bodyplace, line as foldline, ridge, worn as creased
from scipy.ndimage import gaussian_filter1d

# ---------- worn open ----------
def downarm(P, q):
    """how far down the arm each place is, without a leap at the elbow, and the angle round it (0 = in front, 90 = outside)"""
    from tailor import JOINT
    sh, el, wr = (JOINT[b + "L"] for b in ("arm", "fore", "hand")); A = P * [q, 1, 1]; L = np.linalg.norm(el - sh); t1, t2 = (A - sh) @ unit(el - sh), L + (A - el) @ unit(wr - el); return t1 + (t2 - t1) * ss(-.045, .045, (t1 + t2) / 2 - L), armplace(P, q)[1]
def pressed(P, t, a, knots, waves):
    """the calm surface through the places P: few bends along it (t, 0..1) and few round it (a, radians)"""
    from scipy.interpolate import BSpline
    A = BSpline.design_matrix(np.clip(t, 0, 1 - 1e-9), np.r_[[0.] * 4, np.linspace(0, 1, knots + 2)[1:-1], [1.] * 4], 3).toarray(); F = np.stack([np.ones(len(a)), *[g(k * a) for k in range(1, waves + 1) for g in (np.cos, np.sin)]], 1); M = (A[:, :, None] * F[:, None]).reshape(len(a), -1); return M @ np.linalg.lstsq(M.T @ M + 1e-3 * np.eye(M.shape[1]), M.T @ P, rcond=None)[0]
def ironed(c, keep=0., bend=1., slim=.10, body=None):
    """a jacket that has been pressed: its sleeves are a calm tube that follows the arm, with only the bend that has to be, two short creases in front inside the elbow. keep = how much of the folds they fell in is left (0 = a tailored coat, .4 = a soft jacket), slim = how much narrower the sleeve gets towards its end, body = the same as keep for the body (None = as it fell)"""
    for q in (1, -1):
        k = np.where(c.arm & (c.flat[:, 0] * q > 0))[0]; t, f = downarm(c.flat[k], q); u = (t - t.min()) / np.ptp(t); P = pressed(c.v[k], u, f, 4, 2); mid = pressed(c.v[k], u, 0 * f, 4, 0); P = mid + (P - mid) * (1 - slim * ss(.55, 1., u))[:, None]; w = ss(.030, .105, t)[:, None] * (1 - keep); c.v[k] = c.v[k] * (1 - w) + P * w
        if bend:
            N = shellnormals(c)[k]; tree = cKDTree(np.c_[np.cos(f) * .05, np.sin(f) * .05, t])
            for pts, h, wide in (([(.196, -75), (.186, -10), (.168, 70)], 7., 10), ([(.216, -70), (.222, -5), (.232, 60)], 6., 10)): l = foldline(pts); r = np.radians(l[:, 1]); i = tree.query(np.c_[np.cos(r) * .05, np.sin(r) * .05, l[:, 0]], k=5)[1]; c.v[k] += N * ridge(c.v[k], N, c.v[k][i].mean(1), h * bend / 1000, wide / 1000, .25, .55)[:, None]
    if body is not None: k = np.where(~c.arm)[0]; a, z = bodyplace(c.flat[k]); d = np.where(c.arm[:, None], c.v, 9)[c.arm]; w = (fall(z, 1.09, 1.18) * ss(.004, .050, cKDTree(d).query(c.v[k])[0]) * (1 - body))[:, None]; c.v[k] = c.v[k] * (1 - w) + pressed(c.v[k], (z - z.min()) / np.ptp(z), a, 6, 4) * w
    return c
def split(c):
    """cuts a shell open down the middle of its front: the points there become two, one for each side. Returns the two front edges (the figure's left, its right), from the neck to the hem"""
    f = np.where((np.abs(c.flat[:, 0]) < 2e-4) & (c.flat[:, 1] < .03) & ~c.arm)[0]; f = f[np.argsort(-c.flat[f, 2])]; n = len(c.v); right = c.flat[c.q].mean(1)[:, 0] < 0; new = np.arange(n + len(f)); new[f] = n + np.arange(len(f)); c.q = np.where(right[:, None], new[c.q], c.q); c.v, c.flat, c.arm = np.r_[c.v, c.v[f]], np.r_[c.flat, c.flat[f]], np.r_[c.arm, c.arm[f]]; return f, n + np.arange(len(f))
def neckgap(S, x):
    """at which angle the neck seam S is x metres from the middle"""
    a = np.linspace(.1, 1.4, 131); return a[np.argmin(np.abs(on(S, a)[:, 0] - x))]
def bare(name):
    """a shell as it fell, without the folds that folds.py puts on it: those come last, when it is open"""
    c = Shell.__new__(Shell); c.name = name; c.v, c.q, c.arm = load(name); c.flat = unfolded(name); return c
def mirror(c):
    """the same garment with its folds the other way round"""
    from tailor import mirrored
    c.home = c.v.copy(); mirrored(c)
def opened(name, wide, gap=None, under=(), clear=.013, reach=.13, move=14, calm_=40, seed=1, more=None, hem=True, **kw):
    """a shell cut open. wide = how far from the middle its two front edges are cut, a function of the height, gap = where they end at the neck (radians from the front; None = straight above), under = what it is worn over (pieces), clear = how far the neck seam lies from the neck, more = something to do to the shell first.
    The ends of its sleeves, and its hem if `hem`, are held where they are, or the folds above them would fall out, and the front edges are held a little, as they are stiff: they hang straight down"""
    import weave; from tailor import finernet
    c = bare(name); more and more(c); S0 = toneck(c); S = neckseam(clear=clear); gap = gap or neckgap(S, wide(S[:, 2].min())); moved = []; whole = [Rays((x, quads2tris(x, c.q))) for x in (c.v.copy(), c.flat.copy())]; L, R = split(c); n = len(c.v); sd = np.where(np.arange(n) >= n - len(R), -1., np.where(c.v[:, 0] < 0, -1., 1.)); sd[L] = 1; ring_ = cKDTree(S0).query(c.v)[0] < .0012; ends_ = np.concatenate([c.rim(side(q))[0] for q in (1, -1)])
    for x, r in zip((c.v, c.flat), whole):      # the front halves are cut narrower: every point moves towards its side along the shell
        X = np.abs(x[:, 0]); X[L] = X[R] = 0; k = np.where((x[:, 1] < .035) & ~c.arm & (X < reach) & ~ring_)[0]; p = onfront(r, sd[k] * (X[k] + wide(x[k, 2]) * (1 - X[k] / reach)), np.maximum(x[k, 2], x[~c.arm][:, 2].min() + .002), 0)[0]; p[:, 2] = x[k, 2]; ok = np.abs(p[:, 1] - x[k, 1]) < .05; P = x.copy(); P[k[ok]] = p[ok]; moved.append(P)
    c.v, c.flat = moved; evenline(c, L, 60, .040); evenline(c, R, 60, .040); P = c.v; b = np.abs(turn(c.v)); b[L] = b[R] = 0; to = sd * (gap + b * (np.pi - gap) / np.pi); P[ring_] = on(S0, to[ring_]); c.flat[ring_] = P[ring_]; P1 = P.copy(); P1[ring_] = on(S, to[ring_]); pin = ring_.copy(); pin[ends_] = True
    if hem: low = c.flat[:, 2] < c.flat[~c.arm][:, 2].min() + .012; pin |= low & ~c.arm
    q, v = finernet(Q, P0); g = glue(dict(piece(v, quads2tris(v, q))), *under); body = g["V"]; own = np.arange(len(body)) < len(v); arm = (np.abs(body[:, 0]) > .150) & (along(body) > .02); parts = [np.where(m & w)[0] for w in (own, ~own) for m in (~arm, arm & (body[:, 0] > 0), arm & (body[:, 0] < 0)) if (m & w).any()]
    c.v = weave.simulate(P, c.q, pin, [P, P1], P, body, g["T"], parts, still=0, move=move, calm=calm_, seed=seed, **{**dict(rub=1.2, bend=(9., 20.), thick=.0050, damp=4., noise=.0002, gap=.004, pull=.10 * fall(cKDTree(P[np.r_[L, R]]).query(P)[0], .012, .070)), **kw}); return c, L, R, S
class Open(Shell):
    """an opened shell from the cache. L, R = its front edges from the neck to the hem, S = its neck seam, H = its hem from the left edge round the back to the right one"""
    def __init__(s, name, soft=.35, body=None, **folds):
        z = np.load(os.path.join(CACHE, f"open-{name}.npz")); s.name = name; s.v, s.flat, s.q, s.arm, s.L, s.R, s.S = z["v"].astype(float), z["flat"].astype(float), z["q"].astype(int), z["arm"].astype(bool), z["L"].astype(int), z["R"].astype(int), z["S"].astype(float); s.gap = abs(turn(s.v[s.L[0]]))
        o = max(s.rim(lambda p: p[:, 2] > 0), key=lambda l: np.isin(s.L, l).sum()); a, b = o.index(s.L[-1]), o.index(s.R[-1]); o = o[a:] + o[:a]; b = o.index(s.R[-1]); s.H = np.array(o[:b + 1] if s.L[-2] not in o[:b + 1] else [o[0]] + o[b:][::-1])
        if folds: s.v = creased(s.v, s.q, s.arm, s.flat, **folds)
        if s.arm.any(): ironed(s, soft, .8, body=body)
        loose(s, least=.017)
        d = cKDTree(s.v[np.r_[s.L, s.R]]).query(s.v)[0]; s.smooth_(24, fall(d, .022, .060) * ~s.arm * (d > 1e-6))      # doubled cloth down the front lies flat
        d = cKDTree(s.v[s.H]).query(s.v)[0]; s.smooth_(10, fall(d, .006, .030) * ~s.arm * (d > 1e-6))
        for l in (s.L, s.R, s.H): evenline(s, l)
def evenline(c, l, it=10, reach=.018):
    """an edge is stiff with its seams: it runs in one calm line, and its two ends stay"""
    P = c.v[l]
    for _ in range(it): P[1:-1] = .25 * P[:-2] + .5 * P[1:-1] + .25 * P[2:]
    d, i = cKDTree(c.v[l]).query(c.v, k=4); w = 1 / (d + 1e-5) ** 2; w /= w.sum(1)[:, None]; c.v = c.v + ((P - c.v[l])[i] * w[..., None]).sum(1) * fall(d[:, 0], 0, reach)[:, None]

# ---------- what is sewn on ----------
def near(a, b=9.): return np.stack(np.broadcast_arrays(np.clip(np.asarray(a, float) / .12 + .5, 0, 1), np.clip(np.asarray(b, float) / .12 + .5, 0, 1)), -1).reshape(-1, 2)
class Base:
    """the cloth that things are sewn on: its surface, and which bones and which place on the pattern belong to a point on it"""
    def __init__(s, *g): s.g = glue(*g); s.ray = Rays((s.g["V"], s.g["T"])); s.calm = Ground(s.g, .30); s.tree = cKDTree(s.g["V"]); s.at, s.flat = s.g.get("at", s.g["V"]), s.g.get("flat"); s.flat = s.g["V"] if s.flat is None or np.isnan(np.asarray(s.flat, float)).all() else s.flat; s.cut = None
    def body(s):
        """the same cloth without its sleeves, for what goes round the waist: a belt would lie on the sleeves beside it, and go up with an arm that is lifted"""
        F = np.nan_to_num(s.flat); arm = (np.abs(F[:, 0]) > .150 + .20 * np.clip(1.15 - F[:, 2], 0, 1)) & (along(F) > .02); return Base(kept(s.g, ~arm[s.g["T"]].any(1)))
    def on(s, x, z, front=True):
        """the places that lie at (x, z) on the garment as it was cut, before it fell: a seam that is straight there goes along with the folds"""
        x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float))
        if s.cut is None: k = ~np.isnan(s.flat).any(1); F = np.nan_to_num(s.flat); k &= ~((np.abs(F[:, 0]) > .150 + .35 * np.clip(1.15 - F[:, 2], 0, 1)) & (along(F) > .02)); T = s.g["T"][k[s.g["T"]].all(1)]; s.cut = Rays((np.nan_to_num(s.flat), T)), cKDTree(s.flat[k]), s.g["V"][k]
        r, tree, V = s.cut; x = x.copy(); far = .6 if not front else -.6
        for _ in range(30):      # past the side of the garment: as far out as there is cloth
            p, _, ok = r.hit(np.c_[x, np.full(len(x), far), z], [0, -np.sign(far), 0])
            if ok.all(): break
            x = np.where(ok, x, x * .97)
        d, i = tree.query(p, k=4); w = 1 / (d + 3e-4) ** 2; return (V[i] * (w / w.sum(1, keepdims=True))[..., None]).sum(1)
    def went(s, F):
        """where places on the cut went when the cloth fell"""
        s.cut or s.on([0], [1.]); d, i = s.cut[1].query(F, k=4); w = 1 / (d + 3e-4) ** 2; return (s.cut[2][i] * (w / w.sum(1, keepdims=True))[..., None]).sum(1)
    def lie(s, X, lift=0.):
        """places near the cloth -> right on it (lift metres above), and which way is out there"""
        for _ in range(2): n, h = s.calm.at(X); X = X - n * h[..., None]
        o = X + n * .006; d = s.ray.dist(o.reshape(-1, 3), -n.reshape(-1, 3), 1.).reshape(X.shape[:-1]); return o - n * (np.where(d < .011, d, .006) - lift)[..., None], n
    def own(s, p):
        """the piece goes with the bones of the cloth under it, and its threads run on in that cloth's"""
        d, i = s.tree.query(p["V"], k=5); w = 1 / (d + 1e-4) ** 2; w /= w.sum(1)[:, None]; mix = lambda a: (np.nan_to_num(a[i]) * w[..., None]).sum(1); p["at"] = mix(s.at)
        if s.flat is not None and "flat" not in p: p["flat"] = np.where(np.isnan(s.flat[i[:, 0], :1]), np.nan, mix(s.flat) + p["V"] - mix(s.g["V"]))
        return p
def line(P, step=.006, it=6):
    """places along a line, `step` metres apart, a little smoothed"""
    P = dense(np.asarray(P, float), .001); P = P[np.linspace(0, len(P) - 1, max(3, int(len(P) * .001 / step))).round().astype(int)]
    for _ in range(it): P[1:-1] = .25 * P[:-2] + .5 * P[1:-1] + .25 * P[2:]
    return P
def seam(B, P, side_, wide=(-.0055, .0130), lift=.0004, ridge=.0005, fam=0):
    """a seam along the line P on the cloth B. side_ = which way its stitches lie (a direction for every place, or one)"""
    P = line(P); n, _ = B.calm.at(P); t = unit(np.gradient(P, axis=0)); d = np.cross(n, t); d = unit(d * np.sign((d * np.broadcast_to(side_, d.shape)).sum(1, keepdims=True))); s = np.array([wide[0], -.0020, -.0006, .0006, .0030, wide[1] * .7, wide[1]]); X, n = B.lie(P[:, None] + d[:, None] * s[None, :, None], lift)
    X = X + n * (ridge * np.array([0, 0, .1, .7, 1., .9, 0]))[None, :, None]; p = sheet(X, n, ao=1.); p["N"] = n.reshape(-1, 3); p["uv"] = near(np.tile(s, len(P))) if fam == 0 else near(9., np.tile(s, len(P))); p["uv"][:, 1 - fam] = 0; return B.own(p)
def swept(P, D, N, prof, uv=None, caps=True, x=0., b=0., c=0.):
    """a profile drawn along a line: prof = (metres along D, metres along N, light) from its outside round to its underside; uv = a function of the metres along D (outside) that gives the two distances"""
    P, D, N = (np.asarray(np.broadcast_to(a, np.shape(P)), float) for a in (P, D, N)); a, o, light = np.array(prof, float).T; k, m = len(a), len(P); G = P[:, None] + D[:, None] * a[None, :, None] + N[:, None] * o[None, :, None]; s, w = np.gradient(a), np.gradient(o); p = sheet(G, N[:, None] * s[None, :, None] - D[:, None] * w[None, :, None], ao=light, x=x, b=b, c=c)
    top = np.arange(k) <= np.argmax(np.abs(a - a[0])); q = np.tile(top, m); p["uv"] = np.where(q[:, None], near(*uv(np.tile(a, m))) if uv else 0, np.zeros((len(q), 2)))
    for i, q in ((0, 1), (m - 1, -1)) if caps else ():
        t = unit(P[i] - P[i + 3 * q]); X = np.r_[G[i], [G[i].mean(0) + t * .0004]]; T = np.c_[np.arange(k), np.roll(np.arange(k), -1), np.full(k, k)]; T = T if (np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]).sum(0) @ t) > 0 else T[:, ::-1]; p = glue(p, piece(X, T, x=x, b=b, c=c, ao=1.))
    return p
def flat_(w, lift, thick=.0024, under=None):
    """the profile of a flat strip `w` metres wide that lies on the cloth: from its inner edge over the outside to the outer edge (0), round it and back on the inside"""
    u = w if under is None else under; return [(w + .0004, -.0006, .85), (w, .4 * lift, .95), (w - .0008, .85 * lift, 1.), (w - .0024, lift, 1.), (w * .5, lift, 1.), (.0024, lift, 1.), (.0008, .82 * lift, 1.), (0, .2 * lift, 1.), (.0004, -.55 * thick, .9), (.0024, -thick, .75), (u * .5, -thick, .6), (u, -thick * .9, .5)]
def inward(B, P, D, dist):
    """places at some distances in from an edge P along the cloth, and which way is out there"""
    X, d, R, M = P.copy(), unit(D), [], []; far = max(dist); ks = np.arange(0, far + .0029, .003); out = []
    for _ in ks:
        n, h = B.calm.at(X); X = X - n * h[:, None]; out.append((X.copy(), n)); d = unit(d - n * (d * n).sum(1, keepdims=True)); X = X + d * .003
    A, N = (np.stack([o[j] for o in out], 1) for j in (0, 1)); f = lambda G, q: np.stack([[np.interp(q, ks, G[i, :, j]) for j in range(3)] for i in range(len(G))]).transpose(0, 2, 1); return f(A, np.asarray(dist)), unit(f(N, np.asarray(dist)))
def frontstrip(B, c, s, w=.026, lift=.0022, thick=.0028, uv=None, over=0., **k):
    """the strip down a front edge of an opened shell that carries the buttons or their holes, turned in at the edge. s = 1 on the figure's left, -1 on its right, over = how far it reaches over the middle where the jacket is closed"""
    L = c.L if s > 0 else c.R; P, F = dense(c.v[L], .001), dense(c.flat[L], .001); m = max(3, int(len(P) * .001 / .008)); at = lambda A: A[np.linspace(0, len(A) - 1, m).round().astype(int)]; P, F = at(P), at(F); prof = np.array(flat_(w, lift, thick)); a, o = prof[:, 0], prof[:, 1]; A = np.unique(a)
    z = np.clip(F[:, 2], F[-1, 2] + .006, F[0, 2] - .004); far = over * fall(np.abs(F[:, 0]), .006, .036)
    def out(a):      # a metres in from the edge of the strip. Before the jacket's own edge it lies on the other front where the jacket is closed, and hangs on as free cloth where it is open
        a = a - far; Y = B.on(F[:, 0] + s * np.maximum(a, .004), z); Y[:, 2] = P[:, 2]; q = np.clip(a / .004, 0, 1)[:, None]; Y = P * (1 - q) + Y * q; k = fall(np.abs(F[:, 0]), .003, .010)[:, None] * (a < 0)[:, None]; W = B.on(s * np.minimum(np.abs(F[:, 0]), .002) + s * a, z) if over else Y; free = P + np.outer(np.minimum(a, 0), [s, 0, 0]); return np.where((a < 0)[:, None], free * (1 - k) + (W * [1, 1, 0] + P * [0, 0, 1]) * k, Y)
    X = np.stack([out(q) for q in A], 1)
    for _ in range(4): X[1:-1] = .25 * X[:-2] + .5 * X[1:-1] + .25 * X[2:]
    N, h = B.calm.at(X); X = X - N * np.minimum(h, 0)[..., None]; N = unit(lap(N.reshape(-1, 3), edges_of(grid(m, len(A))), 1., 6)).reshape(X.shape); j = np.searchsorted(A, a); X, N = X[:, j], N[:, j]; V = X + N * o[None, :, None]; i = np.arange(len(a))
    e = unit(X[:, np.argmin(a)] - X[:, np.argmax(a)]); out = N * np.where(i < 7, 1, -1)[None, :, None] + e[:, None] * ((i > 5) & (i < 9))[None, :, None]; p = sheet(V, out, ao=prof[:, 2], **k); top = np.tile(i < 8, m); p["uv"] = np.where(top[:, None], near(np.tile(a, m), np.tile(w - a, m)) if uv is None else uv(np.tile(a, m)), 0); return B.own(p), (X, N, w)
def stiff(c, *places, it=50):
    """a pocket's doubled cloth folds less than the rest: the shell is calmed round each (x, z, half its width, half its height), on both sides"""
    for x, z, rx, rz in places: w = fall(np.hypot((np.abs(c.flat[:, 0]) - x) / rx, (c.flat[:, 2] - z) / rz), .7, 1.7) * (c.flat[:, 1] < .03) * ~c.arm; w[np.r_[c.L, c.R, c.H] if hasattr(c, "L") else []] = 0; c.smooth_(it, w)
    return c
def calmends(c, reach=.050):
    """the sleeves lie smooth just above a thick cuff, so that no fold hangs out over it"""
    d = cKDTree(np.concatenate(ends_of(c))).query(c.v)[0]; return c.smooth_(60, fall(d, reach * .5, reach) * c.arm)
def above(B, p, k, E, gap=.0006):
    """what is sewn double spans the hollows of the folds under it and lies on their ridges: every place only moves straight out (k)"""
    out = lambda d, it: np.maximum(lap(np.maximum(d, 0)[:, None], E, 1., it)[:, 0], 0); p = p + k * out(((lap(p, E, 1., 80) - p) * k).sum(1), 6)[:, None]
    for it in (6, 4, 0): p = p + k * out(gap - B.calm.at(p)[1], it)[:, None]
    return p
def panel(B, x0, z0, W, H, point=0., top=None, lift=.0026, taper=0., n=13, m=11, fam=True, tilt=0., skip=None):
    """a pocket or a flap, laid out as a pattern piece: W wide and H high from (x0, z0), the middle of its upper edge, downwards; point = how much further down its middle reaches, taper = how much narrower it is below, tilt = how much its upper edge falls outwards (radians), skip = between which x it spans a gap"""
    e = np.array([0, .0005, .0014, .0032]); q = lambda L, k: np.r_[e, np.linspace(e[-1], L - e[-1], k)[1:-1], L - e[::-1]]; u, v = q(W, n | 1) / W * 2 - 1, q(H, m) / H; U, Y = np.meshgrid(u, v, indexing="ij"); w = W / 2 - taper * Y; low = H + point * (1 - np.abs(U)); a, h = U * w, -Y * low; sg = np.sign(x0) or 1; X, Z = x0 + a * np.cos(tilt) + h * np.sin(tilt) * sg, z0 + h * np.cos(tilt) - a * np.sin(tilt) * sg
    p = B.on(X.ravel(), Z.ravel()); E = edges_of(grid(len(u), len(v))); a, h = U.ravel(), Y.ravel(); K = np.stack([1 + 0 * a, a, h, a * h, h * h, a * h * h, h ** 3] + ([a * a, a * a * h] if W > .03 else []), 1); r = (X * 0 + Z).ravel(); o = np.c_[X.ravel(), 0 * r, r]
    on = np.ones(len(p), bool) if skip is None else (p[:, 0] < skip[0]) | (p[:, 0] > skip[1]); K = K if skip is None else np.c_[K, a * a]; f = K @ np.linalg.lstsq(K[on], (p - o)[on], rcond=None)[0] + o; k = unit(lap(B.calm.at(p)[0], E, 1., 200)); g = .030 - B.ray.dist(f + k * .030, -k, 1.); ok = on & (np.abs(g) < .024); g = np.where(ok, g, np.median(g[ok])); up = lap(g[:, None], E, 1., 80)[:, 0]
    for it in (30, 12, 5): up = up + np.maximum(lap(np.maximum(g + .0006 - up, 0)[:, None], E, 1., it)[:, 0], 0)      # its outline is as straight as it was cut, it spans the hollows of the folds and lies on their ridges
    d = np.minimum((1 - np.abs(U)) * w, (1 - Y) * low).reshape(-1); d2 = (Y * low).reshape(-1); e = np.minimum(d, d2); t = np.clip(e / .0016, 0, 1); V = f + k * np.where(e < 1e-6, np.minimum(g, up) - .0010, up + lift * np.sqrt(t * (2 - t)))[:, None]; s = sheet(V.reshape(len(u), len(v), 3), np.array([0, -1., 0]), ao=1.); s["uv"] = near(d, d2) if fam else near(d); return B.own(s)
def knob(c, n, r=.0056, h=.0022, tone=(1., 0.)):
    """a button or a press stud right on the place c"""
    b = button(c, n, r=r, h=h); b["c"][:, 0], b["c"][:, 1] = tone; return b
def slit(c, n, d, L=.0085):
    """a buttonhole: a short, dark line with a raised row of thread round it"""
    q = np.linspace(-.5, .5, 7)[:, None]; return tube(c + n * .0004 + d * L * q, np.r_[.0004, np.full(5, .0010), .0004], 6, x=.15) | dict(ao=np.full(7 * 6 + 2, -.10))
def bandround(P, D, N, h, over=.010, lift=.0022, uv=None, **k):
    """a flat band sewn on along an open edge (a waistband): it covers the last `over` metres of the cloth and goes on `h` metres below the edge"""
    pr = [(-over - .0004, -.0010, .8), (-over, .4 * lift, .95), (-over + .0008, .85 * lift, 1.), (-over + .0024, lift, 1.), (h * .3, lift, 1.), (h * .65, lift * .9, 1.), (h - .0024, lift * .7, 1.), (h - .0008, lift * .45, 1.), (h, 0, 1.), (h - .0006, -.0016, .8), (h - .0024, -.0024, .7), (h * .5, -.0026, .5), (0, -.0030, .4)]; return swept(P, D, N, pr, uv or (lambda a: (a + over, h - a)), **k)
def hemline(c, n=150):
    """an opened jacket's hem as an even line, which way is down and which way is out there"""
    P = line(c.v[c.H], .0085, 8); _, h = 0, 0; o = P - np.r_[AXIS, 0]; o[:, 2] = 0; o = unit(o); t = np.gradient(P, axis=0); t[:, 2] = 0; t = unit(t); N = np.cross(t, [0, 0, 1.]); N = N * np.sign((N * o).sum(1, keepdims=True)); return P, np.tile([0, 0, -1.], (len(P), 1)), unit(even(N, 6))
def cuffband(L, up, h=.040, **k):
    """a flat cuff: a closed band with a row of stitches along each edge"""
    p = plainband(L, up, h, **k); a = np.array([q[0] for q in PLAIN]); a = np.tile(a, len(p["V"]) // len(PLAIN) + 1)[:len(p["V"])]; i = np.tile(np.arange(len(PLAIN)), len(p["V"]) // len(PLAIN) + 1)[:len(p["V"])]; p["c"][:, 2] = 0; p["uv"] = np.where((i > 0)[:, None] & (i < 6)[:, None], near((.30 - a) * h, (a + 1) * h), 0); return p
def armholes(c):
    """the seams where the sleeves are sewn in, as closed lines"""
    e = edges_of(c.q); k = np.unique(e[c.arm[e[:, 0]] != c.arm[e[:, 1]]].ravel()); k = k[c.arm[k]]; out = []
    for s in (1, -1): P = c.v[k[c.v[k, 0] * s > 0]]; m = P.mean(0); d = P - m; ax = np.linalg.svd(d)[2]; a = np.arctan2(d @ ax[1], d @ ax[0]); P = P[np.argsort(a)]; P = around(P, 60, 6); out.append(np.r_[P, P[:1]])
    return out
def neckband(X, deep=.012):
    """the band round the neck of a T-shirt or a jumper: it goes all the way round inside the jacket's collar, clear of it"""
    return X[..., 2] > on(neckseam(1.250, 1.289, 1.297), turn(X))[:, 2] - deep
def tucked(p, over, edge=.024, gap=.0035, keep=None):
    """what shows of a garment under another one. What lies well inside the other one is left out, and near its edges the cloth lies `gap` metres under it (measured straight out from the body, so that hems with an inside go along). keep = places that are never left out"""
    V, E = p["V"], edges_of(p["T"]); o = unit(lap(skin(V)[0], E, 1., 6)); r = Rays((over["V"], over["T"])); out = r.dist(V + o * .0005, o, .05); at, m, ok = r.hit(V, -o); inn = np.where(ok, np.linalg.norm(at - V, axis=1), 9.); under = out < .05; through = ~under & (inn < .026) & ((m * o).sum(1) > .2); hid = (under | through) & ~besides(p, over); far = cKDTree(V[~hid]).query(V)[0] > edge if (~hid).any() else hid; far = far if keep is None else far & ~keep
    push = np.where(through, inn + gap, np.where(under, np.maximum(gap - out, 0), 0))
    for _ in range(2): m = push.copy(); np.maximum.at(m, E[:, 0], push[E[:, 1]] * .85); np.maximum.at(m, E[:, 1], push[E[:, 0]] * .85); push = m
    push = np.maximum(lap(push[:, None], E, 1., 3)[:, 0], push); f = ~(hid & far)[p["T"]].all(1); return kept(p | dict(V=V - o * push[:, None]), f)
def kept(p, f):
    """only some of a piece's triangles"""
    u = np.unique(p["T"][f]); m = -np.ones(len(p["V"]), int); m[u] = np.arange(len(u)); return {k: p[k][u] for k in p if k in ("V", "N", "c", "uv", "ao", "at", "flat")} | dict(T=m[p["T"][f]])
def undress(p, on, c, shade=(0, 1.), in_=.012, **k):
    """what shows of a garment under an open jacket c, in the third colour: nothing further than in_ metres behind its front edges"""
    V = p["V"]; w = [np.interp(V[:, 2], c.v[l][::-1, 2], c.v[l][::-1, 0] * q) for l, q in ((c.L, 1), (c.R, -1))]; h = np.minimum(w[0] + in_ - V[:, 0], w[1] + in_ + V[:, 0]); h = np.where(V[:, 2] > c.S[:, 2].min() + .004, .02, np.where(V[:, 1] < .03, h, -.02)); n = neckband(V); h = np.where(n, .02, h); p = kept(p, (h[p["T"]] > 0).any(1)); q = tucked(p, on, keep=neckband(p["V"]), **k); q["c"][:, 0], q["c"][:, 1] = shade; q["uv"][q["c"][:, 2] < .9] = 0; return q
def tshirt():
    """the T-shirt under an open jacket: loose, with a ribbed band round the neck and a turned hem"""
    c = calm(loose(Shell("tee")), .170); toneck(c, neckseam(1.250, 1.289, 1.297, .0075), clear=.0075); s = c.p(); return glue(s, lining(s, c.rim(HEMSIDE)[0], .007, .0026), crewneck(s, clear=.0075, thick=.0030))
def recoded(*ps):
    """collars from collars.py count their stitches from uv.x = 0 (6 cm = 1); here the same distance is written as near() does"""
    out = []
    for p in ps:
        p = dict(p); k = p["c"][:, 2] < .9; uv = p["uv"].copy(); uv[k] = np.c_[uv[k, 0] * .5 + .5, np.zeros(k.sum())]; p["uv"] = uv; out.append(p)
    return out

def dressed(c, g, *under):
    """an open jacket and what shows of the clothes under it"""
    return glue(*[undress(u, g, c) for u in under], g) | dict(thin=g["thin"])
def studs(st, far, tone=(1., 0.), r=.0056, holes=True):
    """metal buttons down the strip on the figure's left, `far` metres from the neck, and the buttonholes on the other side"""
    out = []
    for q in (1, -1) if holes else (1,):
        X, N, w = st[q][1]; M, n = X[:, 4] * .5 + X[:, 5] * .5, N[:, 4]; ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(M, axis=0), axis=1))]
        for f in far: i = np.argmin(np.abs(ln - f)); t = unit(M[min(i + 1, len(M) - 1)] - M[i - 1]); c = M[i] + n[i] * .0030; out.append(knob(c, n[i], r, tone=tone) if q > 0 else slit(c - n[i] * .0006, n[i], unit(np.cross(n[i], t))))
    return out

def strap(B, P, w, lift=.0030, tip=0., start=True, step=.004, **k):
    """a strap of cloth that lies along the line P on B: w metres wide, its last end pointed over `tip` metres"""
    P = line(P, step, 4); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; L_ = ends(0, L[-1], max(4, int(L[-1] / step)), EDGE * 1.0); P = np.stack([np.interp(L_, L, P[:, j]) for j in range(3)], 1); n, _ = B.calm.at(P); t = unit(np.gradient(P, axis=0)); d = unit(np.cross(n, t)); h = w / 2; wide = np.minimum(h, (L_[-1] - L_) * h / tip + .0006) if tip else np.full(len(P), h)
    e = np.array([0, .0005, .0014, .0032]); a = np.r_[-h + e, np.linspace(-h + e[-1], h - e[-1], 5)[1:-1], h - e[::-1]] / h; X, N = B.lie(P[:, None] + d[:, None] * (a[None] * wide[:, None])[..., None]); m = np.minimum((1 - np.abs(a))[None] * wide[:, None], (L_[-1] - L_)[:, None]); m = np.minimum(m, L_[:, None]) if start else m; q = np.clip(m / .0016, 0, 1); p = sheet(X + N * (-.0010 + (lift + .0010) * np.sqrt(q * (2 - q)))[..., None], N, ao=1., **k); p["uv"] = near(m.reshape(-1)); p["uv"][:, 1] = 0; return B.own(p)
def metal(p):
    """a buckle, a ring or a stud: see sewn.ts"""
    p["c"][:] = [0, .5, .15]; p["uv"][:] = 0; return p
def teeth_(P, D, N, w=.0056, lift=.0022, pitch=.0024, half=False):
    """a metal zip along the line P: D = across it, N = out. half = only one side of it, along an open front"""
    P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; a = np.array([-1, -.92, -.5, 0, .5, .92, 1.]) * w / 2; o = np.array([-.0008, .75, 1, .92, 1, .75, -.0008]) * lift; o[[0, -1]] = -.0006; p = sheet(P[:, None] + D[:, None] * a[None, :, None] + N[:, None] * o[None, :, None], N[:, None] + 0 * P[:, None], ao=1.); p["c"][:] = [0, .5, .15]; v = np.linspace(.02, .46 if half else .98, 7); p["uv"] = np.c_[np.repeat((L + .003) / pitch / 256, 7), np.tile(v, len(P))]; return p
def puller(c, n, kind="tab"):
    """the zip's slider with a tab, or with a ring to pull it by"""
    d = unit(np.array([0, 0, -1.]) - n * (n @ [0, 0, -1.])); s = tube([c + n * .0030 - d * .0050, c + n * .0042 - d * .0040, c + n * .0042 + d * .0040, c + n * .0030 + d * .0050], [.0026, .0036, .0036, .0026], 8); q = ring(c + d * .0150 + n * .0048, n, .0078, .0015) if kind == "ring" else tube(c + n * .0052 + d * np.array([.003, .0045, .020, .0215])[:, None], [.0016, .0026, .0032, .0022], 8); return metal(glue(s, q))
def lumps(V, size, seed=2):
    """an even, irregular noise between -1 and 1 with bumps of about `size` metres"""
    g = np.random.default_rng(seed); K = unit(g.normal(size=(14, 3))) * (2 * np.pi / size) * g.uniform(.6, 1.3, 14)[:, None]; return np.sin(V @ K.T + g.uniform(0, 6.3, 14)).sum(1) / 5
def fleecy(p, lump=.0012, size=.022, tone=(1., 0.)):
    """curly fleece in the second colour: lumpy, its curls are drawn by the shader. Both sides of an edge move alike, so that it stays closed. Its mark for the shader takes the place of the one for a sleeve, so build.py finds the sleeves in `arm`"""
    p = dict(p); V = p["V"]; d, i = cKDTree(V).query(V, k=12); w = np.exp(-(d / .0035) ** 2); N = (normals(V, p["T"])[i] * w[..., None]).sum(1) / w.sum(1)[:, None]; p["V"] = V + N * (lump * np.clip(lumps(V, size), -1, 1.2))[:, None]; p["arm"] = p["c"][:, 2] == .5; p["c"] = np.tile([*tone, .22], (len(V), 1)); p["uv"] = 0 * p["uv"]; return p
def plain(c, x=None): s = c.p(); s["uv"][:] = 0; return s
def hemring(c, B, up=.018, side_=(0, 0, -1.)):
    """a row of stitches round a garment, `up` metres above its hem"""
    k = c.H if hasattr(c, "H") else c.rim(HEMSIDE)[0]; F = around(c.flat[k], 130, 4); P = B.went(F + [0, 0, up]); return seam(B, np.r_[P, P[:1]], side_)
def sleeveseams(B, c): return [seam(B, l, [-q, 0, .3]) for l, q in zip(armholes(c), (1, -1))]
def behind(B, x, z): return B.on(x, z, False)
def before(B, x, z): return B.on(x, z)
def gathered(L, up, h=.030, tight=.86, n=120, folds=26, out=.001, c=0., b=0.):
    """an elastic cuff or hem: the same cloth drawn together in small folds"""
    up = unit(up); P = turned(around(L, n, 4), up); m = P.mean(0); r = P - m; r -= np.outer(r @ up, up); o = unit(r); a = np.linspace(0, 2 * np.pi, n, endpoint=False); w = np.sin(folds * a + .8 * np.sin(5 * a)) * .5 + .3 * np.sin(folds * 1.62 * a // 1 * 0 + folds * 2 * a + 1.); pr = [(.30, -.002, 0), (.16, .0030, .6), (0, .0035, 1), (-.25, .0060, 1), (-.5, .0068, 1), (-.75, .0056, 1), (-.95, .0024, .6), (-1, -.0010, .2), (-.95, -.0040, 0), (-.5, -.0050, 0), (0, -.0050, 0)]
    G = np.stack([P + up * q * h + o * (e + out + .0016 * k * w)[:, None] - r * ((1 - tight) * np.clip(-q * 1.6 + .3, 0, 1)) for q, e, k in pr], 1); G = np.r_[G, G[:1]]; s, z = np.gradient([q[0] for q in pr]) * h, np.gradient([q[1] for q in pr]); O = np.r_[o, o[:1]]; p = sheet(G, O[:, None] * -s[None, :, None] + up * z[None, :, None], ao=np.array([.6, .8, 1, 1, 1, 1, 1, .9, .6, .5, .4]), b=b, c=c); return p
def ends_of(c): return [c.v[c.rim(side(q))[0]] for q in (1, -1)]
def closed(name, least=.020, sleeve=.388, front=1.270, clear=.0065, **k):
    """a closed jacket's shell with its neck seam: (shell, seam, the ends of its sleeves)"""
    c = room(calm(loose(Shell(name), least=least), sleeve), **k); S = toneck(c, neckseam(front=front, clear=clear), clear=clear); return c, S, ends_of(c)

# ---------- the jackets, with their numbers on the sheet ----------
def trucker(c, zy=1.142, tone=(1., 0.), flaps=True):
    """the cut of a jeans jacket (1, 8, 9): a seam across chest and back, seams that run in towards the waist, two flaps, button strips, a waistband and cuffs"""
    s = plain(c); B = Base(s); out = []; e = {1: c.v[c.L], -1: c.v[c.R]}; low = c.v[c.H][:, 2].mean() + .004; st = {k: frontstrip(B, c, k) for k in (1, -1)}; strips = [st[k][0] for k in (1, -1)]
    for q in (1, -1):
        edge = lambda z: np.abs(np.interp(z, e[q][::-1, 2], e[q][::-1, 0])); z = np.linspace(zy - .004, low, 40); t = (zy - z) / .36; xi, xo = edge(z) + .034 + .006 * t, edge(z) + .088 - .034 * t
        for x, d in ((xi, -1), (xo, 1)): out.append(seam(B, before(B, q * x, z), [d * q, 0, 0]))
        x = np.linspace(edge(zy) + .028, .150, 24); out.append(seam(B, before(B, q * x, zy - .010 * ss(.10, .15, x)), [0, 0, 1.])); xf = edge(zy) + .061; f = panel(B, q * xf, zy + .001, .060, .024, point=.012, lift=.0034); p, n = onfront(Rays((f["V"], f["T"])), np.array([q * xf]), np.array([zy - .025]), 0); out += [f, knob(p[0], n[0], tone=tone)]
        z = np.linspace(zy + .004, low, 40); out.append(seam(B, behind(B, q * (.100 - .040 * (zy + .004 - z) / .36), z), [q, 0, 0]))
    x = np.linspace(-.150, .150, 50); out.append(seam(B, behind(B, x, zy + .008 - .010 * ss(.10, .15, np.abs(x))), [0, 0, 1.])); P, D, N = hemline(c); wr = ends_of(c); cf = [cuffband(w + FORE * [q, 1, 1] * .007, FORE * [q, 1, 1], .036, out=.002, tight=.96, n=56) for w, q in zip(wr, (1, -1))]
    return s, B, Base(s, *strips), st, [*strips, *out, *sleeveseams(B, c), bandround(P, D, N, .036), *cf]
OPENCOLLAR = dict(thick=.0036, spread=.60, point=.070, back=.032, front=.024)
def top_jeansopen():
    """1: a jeans jacket, worn open over a white T-shirt"""
    c = Open("denim", soft=.25, body=.4, like=3, arms=1.4, chest=.8, sleeves=.5); s, B, lone, st, out = trucker(c); return dressed(c, put(s, *out, *studs(st, (.045, .125, .205, .285)), *recoded(*collar(c.S, lone.g, s, gap=c.gap + .05, open_=c.gap, **OPENCOLLAR))), tshirt())
def jumper1(sleeves=False):
    """a knitted jumper with a round neck under an open jacket"""
    c = room(calm(loose(Shell("sweater")), .388)); toneck(c, neckseam(1.250, 1.289, 1.297, .0085), clear=.0085); c.v[:, 2] += .016 * ss(.95, .77, c.v[:, 2]) * ~c.arm; s = c.p(); return glue(s, band(c.v[c.rim(HEMSIDE)[0]], [0, 0, 1], .046, out=-.001, tight=.965, prof=CUFF), crewneck(s, clear=.0085, thick=.0040))
def fleececollar(S, lone, s, back=.034, front=.028, fall_=.058, point=.086, gap=.62, **k):
    """a wide collar of curly fleece"""
    g = collar(S, lone, s, thick=.0105, roll=.0085, gap=gap, open_=gap - .05, spread=.42, fall_=fall_, point=point, back=back, front=front, stitch=None, clear=.0010, **k); return [fleecy(g[0]), fleecy(g[1], .0016) | {q: g[1][q] for q in ("thin", "edge", "away")}, g[2]]
def top_suede():
    """8: a suede jacket with a wide collar of curly fleece, worn open over a cream jumper"""
    c = Open("suede", soft=.25, body=.4, like=8, arms=1.5, chest=.8, sleeves=.5, wide=1.1); s, B, lone, st, out = trucker(c, tone=(0., .5)); return dressed(c, put(s, *out, *studs(st, (.050, .130, .210, .290), tone=(0., .5)), *fleececollar(c.S, lone.g, s, gap=c.gap + .05)), jumper1())
def top_bomberopen():
    """7: a bomber jacket, worn open over a grey T-shirt: ribbed collar, cuffs and hem, a metal zip, slanted pockets and a small zipped pocket on the sleeve"""
    c = stiff(Open("bomber", like=7, arms=1.3, chest=.8, sleeves=.6, over=.008), (.112, .895, .028, .062)); s = plain(c); B = Base(s); out = []
    for q, l in ((1, c.L), (-1, c.R)):
        p, (X, N, w) = frontstrip(B, c, q, w=.016, lift=.0016); e = X[:, 7]; D = unit(X[:, 7] - X[:, 4]); out += [p, teeth_(e + D * .0022, D, N[:, 7], w=.0050, half=True)]; f = panel(B, q * .100, .945, .017, .105, tilt=-.26, lift=.0030); out += [f]
    P, D, N = hemline(c); u = np.linspace(0, 1, len(P)); hb = swept(P, D, N, [(-.006, -.0020, .8), (-.004, .0028, 1.), (.004, .0050, 1.), (.018, .0060, 1.), (.034, .0056, 1.), (.046, .0036, 1.), (.050, .0006, 1.), (.047, -.0026, .8), (.020, -.0040, .5), (0, -.0036, .4)], x=1.); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; k = len(hb["V"]) - 2 * 11; hb["uv"][:k] = np.c_[np.repeat(L / .0066 / 256, 10), np.tile(np.linspace(.2, .8, 10), len(P))]; hb["uv"][k:] = [.0625 / 16, .5]
    cf = [band(w, FORE * [q, 1, 1], .045, out=-.001, tight=.90, n=56, prof=CUFF) for w, q in zip(ends_of(c), (1, -1))]; z = sleevezip(s, 1); z["c"][:] = [0, .5, .15]; z["uv"] = np.c_[np.repeat(np.linspace(.01, .11, 24), 3), np.tile([.02, .5, .98], 24)]; z["ao"][:] = 1.
    return dressed(c, put(s, *out, *sleeveseams(B, c), hb, *cf, z, *ribneck(c.S, s, back=.036, front=.030, lean=.03, gap=c.gap)), tshirt())
def necked(top=1.170, x=.042, gap=.0030):
    """a front that is closed up to the height `top` and falls open above it: how far its two edges are from the middle (see opened())"""
    return lambda z: gap + x * ss(top, 1.262, z)
def front(B, x, z):
    """places on the front of what is sewn so far, and which way is out there"""
    x, z = np.broadcast_arrays(np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(z, float))); p, _ = onfront(B.ray, x, z, 0); return p, B.calm.at(p)[0]
def ringline(c, n=170, it=10):
    """a closed garment's hem as an even ring that begins and ends behind, which way is down and which way is out there"""
    P = turned(around(c.v[c.H] if hasattr(c, "H") else c.v[c.rim(HEMSIDE)[0]], n, it), [0, 0, 1.]); P = np.roll(P, -int(np.argmax(P[:, 1] - 9 * np.abs(P[:, 0]))), 0); P = np.r_[P, P[:1]]; o = P - np.r_[AXIS, 0]; o[:, 2] = 0; return P, np.tile([0, 0, -1.], (len(P), 1)), unit(o)
def ribhem(P, D, N, h=.046, ribs=.0066, caps=True):
    """a ribbed band sewn on along a hem"""
    pr = [(-.006, -.0020, .8), (-.004, .0028, 1.), (.004, .0050, 1.), (h * .36, .0060, 1.), (h * .70, .0056, 1.), (h * .94, .0036, 1.), (h, .0006, 1.), (h * .95, -.0026, .8), (h * .4, -.0040, .5), (0, -.0036, .4)]; b = swept(P, D, N, pr, x=1., caps=caps); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; k = len(P) * len(pr); b["uv"][:k] = np.c_[np.repeat(L / ribs / 256, len(pr)), np.tile(np.linspace(.2, .8, len(pr)), len(P))]; b["uv"][k:] = [.0625 / 16, .5]; return b
def ribcuffs(wr, h=.045): return [band(w, FORE * [q, 1, 1], h, out=-.001, tight=.90, n=56, prof=CUFF) for w, q in zip(wr, (1, -1))]
def elastic(wr, h=.024, **k): return [gathered(w, FORE * [q, 1, 1], h, n=84, folds=17, **k) for w, q in zip(wr, (1, -1))]
def lowest(p):
    """how far down, and up, a hem band reaches in the middle of the front"""
    V = p["V"]; z = V[(np.abs(V[:, 0]) < .012) & (V[:, 1] < 0), 2]; return z.min() + .003, z.max() + .003
def zipped(B, c, low=None, strip=.014, w=.0040, lift=.0016):
    """a metal zip down the two front edges, with a flat strip of cloth beside its teeth. low = a hem band that the zip runs on over: (pieces, (how far down, where it begins))"""
    out = []
    for q in (1, -1):
        p, (X, N, _) = frontstrip(B, c, q, w=strip, lift=lift); e, n, D = X[:, 7], N[:, 7], unit(X[:, 7] - X[:, 4]); P = e + D * w * .40
        if low: k = max(4, int((e[:, 2] > low[1][1] + .004).sum())); e, n, D, P = e[:k], n[:k], D[:k], P[:k]; r = Rays((low[0]["V"], low[0]["T"])); z = np.arange(e[-1, 2] - .004, low[1][0], -.004); y, m = onfront(r, np.full(len(z), q * .0060), z, .0004); y[:, 0] = P[-1, 0]; P, D, n = np.r_[P, y], np.r_[D, np.tile(D[-1], (len(z), 1))], np.r_[n, unit(lap(m, np.c_[np.r_[np.arange(len(z) - 1), np.arange(1, len(z))], np.r_[np.arange(1, len(z)), np.arange(len(z) - 1)]], 1., 6))]
        out += [p, teeth_(P, D, n, w=w, half=True)]
    return out
def neckpoint(c, low=.006):
    """where the front begins to fall open: the height at which its edges part"""
    k = np.abs(c.flat[c.L][:, 0]) < .0045; return c.v[c.L][k][:, 2].max() - low
def slider(B, c, kind="tab"): p, n = front(B, .0026, neckpoint(c)); return puller(p[0] * [0, 1, 1] + n[0] * .0018, unit(n[0] * [0, 1, 1]), kind)
def welts(B, x=.100, z=.945, W=.017, H=.105, tilt=-.26, **k): return [panel(B, q * x, z, W, H, tilt=tilt, lift=.0030) for q in (1, -1)]
def tinted(p, tone):
    """in the second (1, 0) or the third colour (0, 1)"""
    p["c"][:, :2] = tone; return p
def shoulderstraps(B, w=.030, tone=(0, 0), inn=.092, at=None):
    """a strap on each shoulder, from the sleeve's seam to a button near the collar. at = where the button sits when the strap goes on in under the collar"""
    out = []
    for q in (1, -1):
        X = np.stack([q * np.linspace(.158, inn, 12), np.full(12, .022), np.full(12, 1.40)], 1); p, _, ok = B.ray.hit(X, [0, 0, -1.]); f = strap(B, p[ok], w, lift=.0034, tip=0 if at else .012); f["V"] = f["V"] - f["N"] * (.0048 * fall(np.abs(f["V"][:, 0]), at - .022, at - .006))[:, None] * (f["N"][:, 2:] > .5) if at else f["V"]; out.append(f); e = p[ok][-1] * .75 + p[ok][-3] * .25 if not at else p[ok][np.argmin(np.abs(np.abs(p[ok][:, 0]) - at))]; n = B.calm.at(e[None])[0][0]; b = knob(e + n * .0036, n, .0050, .0020, tone=tone); out.append(b)
    return out
def aroundarm(B, q, t, w, a0=-2.0, a1=1.9, **k):
    """a strap round a sleeve, t metres down the arm: from the angle a0 to a1 (0 = outside)"""
    c_, d, o, b = armline(np.array([t])); m = np.array([q, 1, 1]); a = np.linspace(a0, a1, 40)[:, None]; D = (o * np.cos(a) + b * np.sin(a)) * m; p, _, ok = B.ray.hit(c_ * m + D * .12, -D); return strap(B, p[ok], w, **k), p[ok]
STANDCOLLAR = dict(back=.050, front=.046, lean=.16, thick=.0060)
def opencollar(c, back=.050, front=.046, lean=.16, thick=.0060, tone=None):
    """a collar that stands up behind and falls open in front"""
    p = stand(c.S, back, front, lean, thick, c.gap); p = recoded(p)[0]; return tinted(p, tone) if tone else p
def snaps(B, zs, x=0., r=.0056, tone=(1., 0.)):
    """buttons on what is sewn so far: each rests on the highest places under its rim"""
    out = []; w = np.linspace(0, 2 * np.pi, 8, endpoint=False)
    for z in np.atleast_1d(zs): p, n = front(B, np.r_[x, x + .8 * r * np.cos(w)], np.r_[z, z + .8 * r * np.sin(w)]); n = unit(n.mean(0)); out.append(knob(p[0] + n * (((p - p[0]) @ n).max() + .0004), n, r, tone=tone))
    return out

def top_coach():
    """2: a coach jacket: a pointed collar over a white T-shirt, press studs, slanted pockets, elastic cuffs and a cord in the hem"""
    c = stiff(Open("coach", like=2, arms=1.4, chest=.9, hips=.5, sleeves=.6), (.104, .895, .030, .066)); s = longat(c, plain(c)); B = Base(s); p, _ = frontstrip(B, c, 1, w=.034, over=.015); u, _ = frontstrip(B, c, -1, w=.026, lift=.0012); lone = Base(s, p, u); z = c.v[c.H][:, 2].mean(); on_ = snaps(lone, np.linspace(neckpoint(c) - .018, z + .030, 5), tone=(1., 0.))
    ends_ = [tube(line(np.array([[q * .034, 0, z + .004], [q * .036, 0, z - .020], [q * (.040 if q > 0 else .030), 0, z - (.066 if q > 0 else .058)]]) + [0, front(lone, q * .034, z + .010)[0][0, 1] + .002, 0]), .0022, 8, c=0.) for q in (1, -1)]
    return dressed(c, put(s, lining(s, c.H, .022, .0030), u, p, *on_, *welts(lone, .098, .960, .022, .118, -.17), hemring(c, B, .018), *sleeveseams(B, c), *elastic(ends_of(c)), *ends_, *recoded(*collar(c.S, lone.g, s, gap=c.gap + .05, open_=c.gap, **OPENCOLLAR))), tshirt())
def tracktone(F):
    """the colours of the track jacket, by the place on the cut: red shoulders, a band that runs over the sleeves and down to a point on the chest and the back, white outside and red in the middle. Gives how far inside the red, how far inside the white, and how far from the nearest border a place is"""
    x, z = np.abs(F[:, 0]), F[:, 2]; mid = 1.082 + .42 * np.minimum(x, .145) - .30 * np.maximum(x - .145, 0); d = .021 - np.abs(z - mid) * .92; a, b = np.array([.050, 1.262]), np.array([.128, 1.160]); t = unit(b - a); side_ = (x - a[0]) * -t[1] + (z - a[1]) * t[0]; r = np.minimum(side_, (z - mid - .0228) * .92); m = .064 - x + (z - mid) * .35; red, white = np.maximum(r, np.minimum(d, m)), np.minimum(d, -m); u = .026 - np.sqrt((x - .150) ** 2 + ((F[:, 1] - .048) * .36) ** 2 + (z - 1.114) ** 2); white = .5 * (white + u + np.hypot(white - u, .010))      # the band goes on in one piece under the arm
    d = np.where(u > -.03, white, d); return red, white, np.minimum.reduce([np.abs(r), np.where(np.abs(d) < .0005 + np.abs(d), np.abs(d), 9), np.where(d > 0, np.abs(m), 9)])
def top_retro():
    """3: a track jacket with a red collar and shoulders and a band across the chest, elastic at the wrists and the waist"""
    c = stiff(Open("track", like=5, arms=1.3, chest=.7, sleeves=.6, over=.006), (.104, .900, .026, .060)); s = plain(c); r, w, d = tracktone(c.flat); s["c"][:, 0], s["c"][:, 1] = np.clip(.5 + r / .030, 0, 1), np.clip(.5 + w / .030, 0, 1); s["uv"] = near(d); s["uv"][:, 1] = 0; B = Base(s); P, D, N = ringline(c); h = gathered(P[:-1], [0, 0, 1.], .030, tight=.94, n=220, folds=44); g = glue(s, h); low = lowest(h)
    z = zipped(B, c, (g, low)); 
    for p in z[::2]: r, w, _ = tracktone(p["flat"]); p["c"][:, 0], p["c"][:, 1] = np.clip(.5 + r / .030, 0, 1), np.clip(.5 + w / .030, 0, 1)
    return dressed(c, put(s, *z, *[tinted(p, (1., 0)) for p in welts(B, .096, .950, .013, .108, -.24)], h, *elastic(ends_of(c)), opencollar(c, .056, .052, .26, tone=(1., 0)), slider(B, c)), tshirt())
def top_harrington():
    """4: a Harrington jacket: a standing collar that is held by a tab, a zip with a ring, slanted pockets with a flap, ribs at the wrists and, beside a plain front, at the waist"""
    c, S, wr = closed("jacket"); ironed(c, .35, .8, body=.6); wr = ends_of(c); stiff(c, (.104, .905, .030, .066)); c.H = np.array(c.rim(HEMSIDE)[0]); s = plain(c); B = Base(s); P, D, N = ringline(c); a = np.abs(turn(P)); k = np.where(a < .46)[0]; i, j = k[0], k[-1]; col = recoded(stand(S, .043, .039, .04, .0050, .05))[0]; hb = [ribhem(P[:i + 2], D[:i + 2], N[:i + 2]), ribhem(P[j - 1:], D[j - 1:], N[j - 1:]), bandround(P[i:j + 1], D[i:j + 1], N[i:j + 1], .044)]; g = glue(s, *hb)
    z = np.arange(S[:, 2].min() - .004, lowest(hb[2])[0], -.005); r = Rays((g["V"], g["T"])); p, n = onfront(r, 0 * z, z, .0006); e = np.c_[np.r_[np.arange(len(z) - 1), np.arange(1, len(z))], np.r_[np.arange(1, len(z)), np.arange(len(z) - 1)]]; p, n = lap(p, e, 1., 6), unit(lap(n, e, 1., 12)); tz = teeth_(p, np.tile([1., 0, 0], (len(z), 1)), n, w=.0062); sm = [seam(B, before(B, q * .011, np.linspace(S[:, 2].min() - .010, c.v[c.H][:, 2].mean() + .006, 60)), [q, 0, 0]) for q in (1, -1)]
    C = Base(col); x = np.linspace(.030, -.020, 12); q = S[:, 2].min() + .024; tab = panel(C, .002, q + .008, .052, .016, lift=.0030, skip=(-.013, .013)); b = snaps(Base(col, tab), [q], -.015, .0046, (0, .5))[0]; w = welts(B, .096, .965, .026, .118, -.20)
    return put(s, *hb, *sm, tz, *w, *snaps(Base(s, *w), [.905], .112, .0042, (0, .5)), *snaps(Base(s, *w), [.905], -.112, .0042, (0, .5)), *sleeveseams(B, c), *ribcuffs(wr), col, tab, b, puller(p[1], n[1], "ring"))
def flapped(B, q, x, z, W, H, F=.032, point=.010, **k):
    """a patch pocket with a pointed flap and a button"""
    a = panel(B, q * x, z, W, H, lift=.0042); C = Base(B.g, a); f = panel(C, q * x, z + .010, W + .008, F, point=point, lift=.0036); return [a, f, *snaps(Base(B.g, a, f), [z + .010 - F - point * .35], q * x, .0048, **k)]
def top_field():
    """10: a field jacket: a high collar, straps on the shoulders, four pockets with flaps, a covered front and a cord at the waist"""
    c = stiff(Open("field", soft=.25, body=.5, like=10, arms=1.5, chest=.7, hips=.6, sleeves=.6), (.090, 1.075, .040, .045), (.094, .800, .044, .052)); cinched(c, .925, .004); s = longat(c, plain(c)); B = Base(s); p, _ = frontstrip(B, c, 1, w=.046, over=.020); u, _ = frontstrip(B, c, -1, w=.026, lift=.0012); lone = Base(s, p, u); hem = c.v[c.H][:, 2].mean(); pk = [q for k in (1, -1) for x, z, W, H in ((.090, 1.112, .070, .078), (.094, .848, .078, .090)) for q in flapped(B, k, x, z, W, H, tone=(0, .5))]
    body = B.body(); y = loopat(body.g, .925, 140); y = np.roll(y, -int(np.argmin(np.abs(turn(y) - .42) + 9 * (turn(y) < .42))), 0); y = y[(np.abs(turn(y)) > .42)]; tun = strap(body, y, .017, lift=.0026); cd = []
    for q in (1, -1): x = q * .052; pz = np.linspace(.925, .850, 14); e = front(lone, x, pz)[0] + [0, -.0040, 0]; cd += [tube(line(np.c_[x + q * .004 * np.linspace(0, 1, 14), e[:, 1:]]), .0021, 8, x=0.), knob(e[0] + [0, .002, 0], front(lone, x, .925)[1][0], .0040, .0016, (0, .5)), metal(tube(e[-1] + np.array([[0, 0, 0], [0, 0, -.002], [0, 0, -.010], [0, 0, -.012]]), [.0024, .0036, .0036, .0022], 8))]
    cf = [cuffband(w + FORE * [q, 1, 1] * .006, FORE * [q, 1, 1], .034, out=.002, tight=.98, n=56) for w, q in zip(ends_of(c), (1, -1))]
    return dressed(c, put(s, lining(s, c.H, .022, .0032), u, p, *pk, tun, *cd, *shoulderstraps(B, tone=(0, .5)), *sleeveseams(B, c), hemring(c, B, .016), *cf, opencollar(c, .058, .054, .13, .0066)), tshirt())
def flatter(c):
    """padding is thinner over the shoulders and the upper back, or it would come through long hair and head cloths, which lie on them"""
    n, g = skin(c.v); z = c.v[:, 2]; b = ss(-.01, .04, c.v[:, 1]); m = np.interp(z, [1.02, 1.06, 1.10, 1.14, 1.18, 1.24], [.090, .034, .024, .019, .016, .014]) * (1 - b) + np.interp(z, [1.02, 1.06, 1.10, 1.13, 1.16, 1.20, 1.24], [.090, .040, .025, .018, .016, .015, .013]) * b; x = np.abs(c.v[:, 0]); m = m * (1 - .22 * ss(.10, .15, x) * ss(1.14, 1.18, z)) * (1 - .42 * ss(.075, .110, x) * ss(1.195, 1.230, z)); a = .62 * m; h = np.where(g > a, a + (m - a) * (1 - np.exp(-(g - a) / (m - a))), g)
    c.v = c.v + n * ((h - g) * fall(np.abs(c.v[:, 0]) - .085 * ss(1.13, 1.18, z), .150, .190))[:, None]; return c

def quilted(c, x=None):
    """a padded shell as a piece: its stitched lines, and their light"""
    s = c.p(); s["uv"] = near(c.stitch * .06 - .030); s["uv"][:, 1] = 0; s["ao"] = c.lines; return s
def padcollar(c, back=.056, front=.050, lean=.12, thick=.0110, rolls=2):
    """a padded collar that falls open in front, sewn into rolls as the jacket is"""
    t = np.unique(np.r_[np.linspace(0, 1, 7 * rolls + 1), *[k / rolls + np.array([-.02, .02]) for k in range(1, rolls)]])[:-1]; b = np.abs(np.sin(np.pi * t * rolls)) ** .45; b = np.where(t > 1 - .5 / rolls, 1, b); inn = [(q, 0, -.0016 - thick * .28 * w, .55 + .30 * q) for q, w in zip(t[::-1], b[::-1])]
    p = rising(c.S, [(0, -.004, thick * .30, .60), *[(q, -.004 * q, thick * (.40 + .60 * w), .70 + .30 * w) for q, w in zip(t, b)], *over_(thick, -.0016 - thick * .28, 6), *inn, (0, -.004, -.0016, .42)], back, front, lean, gap=c.gap, low=.80); m = len(t) * 2 + 1 + len(over_(thick, -.0016, 6)) + 1; k = 161 * m; f = np.r_[0, t, np.full(len(over_(thick, -.0016, 6)), 1.), t[::-1], 0]; d = back / rolls / np.pi * np.abs(np.sin(np.pi * f * rolls)); d[f > 1 - .5 / rolls] = .03; p["uv"][:] = 0; p["uv"][:k, 0] = np.tile(near(d)[:, 0], 161); return p
def top_puffshort():
    """12: a short, thickly padded jacket with a high padded collar, slanted pockets and elastic at the wrists and the hem"""
    c = Open("puffer"); hem = c.v[c.H][:, 2].mean(); flatter(puffed(c, pitch=.090, arm=.076, depth=.0135, base=.0070, z0=hem, cuff=.346)); s = quilted(c); B = Base(s); P, D, N = ringline(c); h = gathered(P[:-1], [0, 0, 1.], .024, tight=.95, n=220, folds=40, out=.004); g = glue(s, h)
    return dressed(c, put(s, *zipped(B, c, (g, lowest(h)), strip=.010), *welts(B, .098, .935, .015, .110, -.18), h, *elastic(ends_of(c), out=.004), padcollar(c), slider(B, c)), tshirt())
def furband(L, up, h, thick=.0100, n=120, out=.001):
    """a thick band of curly fleece round a hem or a wrist"""
    pr = [(.18, -.002), (.10, thick * .55), (0, thick * .92), (-.25, thick), (-.55, thick), (-.85, thick * .80), (-1., thick * .35), (-1.02, -thick * .15), (-.80, -.0045), (-.3, -.0050)]; p = band(L, up, h, out=out, tight=1., n=n, prof=pr); return fleecy(p, .0014)
def top_pilot():
    """14: a leather jacket lined with curly fleece: a wide collar, fleece round the wrists and the hem, a brass zip, lighter stitches and two straps at the neck"""
    c = calmends(stiff(Open("aviator", soft=.35, body=.6, like=14, arms=1.3, chest=.9, hips=.6, sleeves=.9, wide=.8), (.100, .925, .030, .062))); s = plain(c); B = Base(s); hem = c.v[c.H][:, 2].mean(); sm = [*sleeveseams(B, c), hemring(c, B, .030, [0, 0, 1.])]
    for q in (1, -1): z = np.linspace(1.150, hem + .034, 40); sm += [seam(B, behind(B, q * .105, z), [q, 0, 0]), seam(B, before(B, np.linspace(.012, .150, 24) * q, 1.150 + 0 * z[:24]), [0, 0, 1.])][:1]
    st = [strap(B, before(B, np.linspace(-.062, -.062 - .004, 12) - .030 * k, np.linspace(1.225, 1.160, 12)), .014, lift=.0034, tip=.008) for k in (0, 1)]; P, D, N = ringline(c)
    return dressed(c, put(s, *zipped(B, c), *sm, *st, *welts(B, .096, .975, .020, .112, -.24), furband(P[:-1], [0, 0, 1.], .032, n=200), *[furband(w + FORE * [q, 1, 1] * .008, FORE * [q, 1, 1], .036, .0115, n=72, out=.0065) for w, q in zip(ends_of(c), (1, -1))], *fleececollar(c.S, Base(s).g, s, gap=c.gap + .05, back=.036, front=.030, fall_=.066, point=.094), slider(B, c)), tshirt())
# ---------- coats with lapels ----------
def closedcoat(name, like, clear=.015, body=.004, belt=None, **folds):
    """a coat's shell with its neck seam and room for lapels: (shell, seam, the ends of its sleeves)"""
    c = room(calm(loose(Shell(name, like), least=.024), .388), body=body); S = toneck(c, neckseam(clear=clear), clear=clear); wr = ends_of(c); n = shellnormals(c); c.v = c.v + n * (.0040 * fall(c.v[:, 2], 1.17, 1.22) + .002)[:, None]; c.smooth_(2)
    c.v = creased(c.v, c.q, c.arm, c.flat, like=like + 50, **folds); ironed(c, body=.35); wr = ends_of(c)
    if belt: cinched(c, belt, .007, .060); fallen(c, belt)
    loose(c, least=.022)
    c.H = np.array(c.rim(HEMSIDE)[0]); return c, S, wr
def fallen(c, z0, deep=.0135, seed=3, folds=9):
    """soft folds that fall from a belt at the height z0 down to the hem, and the cloth gathered just above and below it. In front and where the pockets are they are shallow"""
    g = np.random.default_rng(seed); a = turn(c.v); z = c.v[:, 2]; n = shellnormals(c); n[:, 2] = 0; n = unit(n); u = np.clip((z0 - z) / .40, 0, 1); p = g.uniform(0, 6.28, 6); w = np.sin(folds * a + p[0] + .9 * np.sin(2 * a + p[1])) * .6 + np.sin((folds - 4) * a + p[2] + .5 * u) * .5; w = np.where(w > 0, w, .55 * w); quiet = 1 - .55 * fall(np.abs(a), .25, .70)
    v = np.sin(31 * a + 1.3 * np.sin(4 * a + p[3]) + p[4]) * .6 + np.sin(19 * a + p[5]) * .4; near_ = np.exp(-((np.abs(z - z0) - .034) / .020) ** 2) * (np.abs(z - z0) > .008); c.v = c.v + n * ((deep * ss(.06, .75, u) * w + .0022 * near_ * v) * quiet * ~c.arm)[:, None]; return c
def lapels(S, over, x, low, top=1.262, wide=.070, belly=1.7, tip=.004, point=.066, notch=.50, up=.024, **k):
    """a collar with two lapels that fold over at (x, low), the figure's left front over its right one: (the opening, the pieces)"""
    O = Opening(S, over, left=(-x, low), **k); a = dict(top=top, wide=wide, belly=belly, tip=tip); return O, recoded(O.stand(), *O.lapel(-1, **a), *O.lapel(1, **a), *O.collar(point=point, notch=notch, up=up))
def overlap(over, x, low, hem):
    """the edge of the front that lies over the other one, with its stitches"""
    p = ledge([(-x, hem), (-x, low)], over, -1, lift=.0036); a = np.tile([-.0140, -.0100, -.0050, -.0020, -.0006, .0004, .0006, .0010, .0030, .0060, .0100], len(p["V"]) // 11); p["uv"] = near(np.where(a > .0004, -.02, -a)); p["uv"][:, 1] = 0; return p
def beltline(B, z, h, n=180):
    """how a belt lies round a garment: straight over the hollows of the folds. (places along its upper edge, which way is out there)"""
    a = np.linspace(-np.pi, np.pi, n, endpoint=False); R = np.max([np.hypot(*(loopat(B.g, y, n)[:, :2] - AXIS).T) for y in np.linspace(z - h / 2, z + h / 2, 5)], 0); k = lambda r, it: gaussian_filter1d(r, it, mode="wrap"); r = k(np.minimum(R, k(R, 8) + .006), 7)
    for w in (5, 3, 2): r = r + np.maximum(k(np.maximum(np.minimum(R, r + .006) - r, 0), w), 0)
    P = np.c_[AXIS + np.c_[np.sin(a), -np.cos(a)] * r[:, None], np.full(n, z + h / 2)]; P = np.r_[P, P[:1]]; t = np.roll(P[:-1], -1, 0) - np.roll(P[:-1], 1, 0); N = unit(np.c_[-t[:, 1], t[:, 0], 0 * a]); N *= np.sign((N[:, :2] * (P[:-1, :2] - AXIS)).sum(1, keepdims=True)); return P, np.r_[N, N[:1]]
def belt(B, z, h=.036, lift=.0046, **k):
    """a belt of the same cloth round the waist"""
    B = B.body(); P, N = beltline(B, z, h); pr = [(.0006, -.0040, .5), (0, .35 * lift, .9), (.0009, .82 * lift, 1.), (.0026, lift, 1.), (h * .5, lift * 1.12, 1.), (h - .0026, lift, 1.), (h - .0009, .82 * lift, 1.), (h, .35 * lift, .9), (h - .0006, -.0040, .5)]; return B.own(swept(P, [0, 0, -1.], N, pr, lambda a: (a, h - a), caps=False, **k))
def lump(c, n, w, h, t, twist=.5):
    """a knot: a soft lump of cloth pulled together, with creases round it"""
    a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 41), np.linspace(-np.pi / 2, np.pi / 2, 19), indexing="ij"); q = lambda v, e: np.sign(v) * np.abs(v) ** e; x, y, d = q(np.cos(b), .45) * q(np.cos(a), .55), q(np.sin(b), .6), q(np.cos(b), .5) * q(np.sin(a), .7); k = np.sin(6.2 * (y * (1.15 - .55 * x) + twist * x) + .6); f = 1 + .16 * k * np.clip(d + .4, 0, 1); u = unit(np.cross([0, 0, 1.], n)); v = np.cross(n, u)
    G = c + (x * w / 2)[..., None] * u + (y * h / 2 * (1 - .20 * x * np.sign(twist)))[..., None] * v + (d * t * f)[..., None] * n; p = sheet(G, G - c, ao=.72 + .28 * np.clip(d + .2, 0, 1) * np.clip(k * .6 + .8, 0, 1)); p["N"] = normals(p["V"], p["T"]); i = np.arange(19); p["N"][i] = p["N"][-19:] = unit(p["N"][i] + p["N"][-19:]); p["uv"][:] = 0; return p
def hanging(B, a, b, w, bow=.006, tip=.0, lift=.0046, **k):
    """the end of a belt that hangs down on the garment from the place a = (x, z) to b"""
    t = np.linspace(0, 1, 40); x = a[0] + (b[0] - a[0]) * t + bow * np.sin(np.pi * t); z = a[1] + (b[1] - a[1]) * t; p = front(B, x, z)[0]; y = p[:, 1]; y = np.minimum(gaussian_filter1d(y, 6, mode="nearest"), gaussian_filter1d(np.minimum(y, gaussian_filter1d(y, 6, mode="nearest")), 3, mode="nearest")); p[:, 1] = y; q = strap(B, p, w, lift=lift, tip=tip, **k); return q, p
def buckle(B, c, w, h, r=.0022):
    """a square buckle at the end of a belt, in the second colour"""
    X, Z = np.meshgrid(np.linspace(-.5, .5, 7) * w, np.linspace(-.5, .5, 7) * h); p, n = front(B, c[0] + X.ravel(), c[1] + Z.ravel()); n = unit(n.mean(0)); m = p.mean(0); m = m + n * (((p - m) @ n).max() + r * .8); u = unit(np.cross([0, 0, 1.], n)); v = np.cross(n, u); u = u * np.sign(u[0]); v = v * np.sign(v[2]); at = lambda a, b: m + u * a * w / 2 + v * b * h / 2; out = []
    for a, b, k in ((at(-1, -1), at(1, -1), r), (at(1, -1), at(1, 1), r), (at(1, 1), at(-1, 1), r), (at(-1, 1), at(-1, -1), r), (at(0, -1), at(0, 1), r * .7)): d = unit(b - a) * r * .6; t = tube(np.linspace(a - d, b + d, 6), np.full(6, k), 8); t["c"][:] = [1., 0, .15]; t["uv"][:] = 0; out.append(t)
    return out
def sleevestrap(B, q, t=.330, w=.022, at=-.75, **k):
    """a strap round the end of a sleeve, `t` metres down the arm, with a button"""
    m = np.array([q, 1, 1]); a = np.linspace(0, 2 * np.pi, 73)[:-1]; R = []
    for u in np.linspace(t, t + w, 5): c, d, o, b = armline(np.full(72, u)); D = (o * np.cos(a)[:, None] + b * np.sin(a)[:, None]) * m; R.append(np.clip(B.ray.dist(c * m, D, .08), .03, .085))
    R = np.max(R, 0); r = gaussian_filter1d(R, 5, mode="wrap")
    for g in (4, 2.5, 1.5): r = r + np.maximum(gaussian_filter1d(np.maximum(R - r, 0), g, mode="wrap"), 0)
    c, d, o, b = armline(np.full(72, t)); D = (o * np.cos(a)[:, None] + b * np.sin(a)[:, None]) * m; P = c * m + D * r[:, None]; P, D = np.r_[P, P[:1]], np.r_[D, D[:1]]; e = .0038; pr = [(.0006, -.0040, .5), (0, .35 * e, .9), (.0009, .82 * e, 1.), (.0026, e, 1.), (w * .5, e, 1.), (w - .0026, e, 1.), (w - .0009, .82 * e, 1.), (w, .35 * e, .9), (w - .0006, -.0040, .5)]
    f = B.own(swept(P, d[0] * m, D, pr, lambda x: (x, w - x), caps=False)); i = int(np.argmin(np.abs((a - at % (2 * np.pi) + np.pi) % (2 * np.pi) - np.pi))); return [f, knob(P[i] + d[0] * m * w / 2 + D[i] * (e + .0002), D[i], .0062, .0022, **k)]
def hems(wr, h=.026): return [cuffband(w + FORE * [q, 1, 1] * .004, FORE * [q, 1, 1], h, out=.0016, tight=.98, n=56) for w, q in zip(wr, (1, -1))]
def bigbuttons(B, zs, xs, r=.0088, tone=(1., 0.)):
    """sewn-on buttons with four holes"""
    out = []
    for z in zs:
        for x in xs:
            b = snaps(B, z, x, r, tone)[0]; c = b["V"].mean(0); n = front(B, x, z)[1][0]; h = ((b["V"] - c) @ n).max(); u = unit(np.cross(n, [0, 0, 1.])); v = np.cross(n, u); out.append(b)
            for a in np.linspace(0, 2 * np.pi, 4, endpoint=False) + .78: m = c + (u * np.cos(a) + v * np.sin(a)) * r * .28 + n * (h - .0006); out.append(tube([m - n * .0004, m + n * .0004], .0008, 6) | dict(ao=np.full(14, -.55))); out[-1]["c"][:] = [*tone, .15]; out[-1]["uv"][:] = 0
    return out
def shirtin(O, over):
    """the T-shirt in a coat's opening, in the third colour"""
    p = tshirt(); V = p["V"]; p = kept(p, ((O.shows(V) > 0) | neckband(V))[p["T"]].any(1)); p = tucked(p, over, edge=.008, gap=.0030, keep=neckband(p["V"])); p["c"][:, 0], p["c"][:, 1] = 0, 1.; p["uv"][p["c"][:, 2] < .9] = 0; return p
def top_trench():
    """6: a trench coat to the knee: a large collar and lapels, two rows of buttons, a flap over the chest, straps on shoulders and sleeves, and a belt tied in a knot, with a buckle at its end"""
    c, S, wr = closedcoat("coat-long", 6, belt=.930, arms=.6, chest=.7, waist=.7, high=1.35); s = longat(c, plain(c)); B = Base(s); x, low = .056, 1.075; hem = c.v[c.H][:, 2]; fl = panel(B, -.096, 1.232, .104, .118, lift=.0030); sh = shoulderstraps(B, tone=(1., 0), inn=.096, at=.142); over = glue(s, fl); O, col = lapels(S, over, x, low, wide=.078, belly=1.6, tip=.006, point=.074, notch=.42, up=.030, back=.034, side_=.026)
    e = overlap(s, x, low, hem[np.argmin(np.abs(c.v[c.H] - [-x, -.10, 0])[:, :2].sum(1))] + .004); g = Base(s, fl, e); bl = belt(g, .930); w = Base(s, e, bl); a, _ = hanging(w, (.010, .915), (-.020, .785), .034, bow=-.004); b, _ = hanging(Base(s, e, bl, a), (.030, .915), (.072, .752), .034, bow=.010); p, n = front(w, .020, .928)
    return put(O.cut(s), lining(s, c.H, .030, .0036), O.cut(fl), *col, e, *bigbuttons(g, [1.020, .845, .745], (-.036, .036)), *bigbuttons(Base(over), [1.128], (-.126,), .0080), bl, a, b, *buckle(Base(s, e, bl, a), (-.021, .800), .044, .030), lump(p[0] + n[0] * .004, n[0], .050, .042, .015), *welts(Base(s), .108, .860, .024, .120, -.20), *sh, *sleeveseams(B, c), hemring(c, B, .024), *hems(wr), *[f for q in (1, -1) for f in sleevestrap(B, q, tone=(1., 0.))], shirtin(O, glue(O.cut(s), *col)))
def top_pea():
    """13: a pea coat to the hip: wide lapels, two rows of three buttons, upright pockets and straps on the sleeves"""
    c, S, wr = closedcoat("coat-hip", 13, arms=.6, chest=.8, waist=.9, hips=.8, pipes=1., high=1.35); stiff(c, (.105, .860, .030, .070)); s = longat(c, plain(c)); B = Base(s); x, low = .046, 1.050; hem = c.v[c.H][:, 2].mean(); O, col = lapels(S, s, x, low, wide=.082, belly=1.45, tip=.010, point=.074, notch=.46, up=.024, back=.036, side_=.028); e = overlap(s, x, low, hem + .006); g = Base(s, e)
    return put(O.cut(s), lining(s, c.H, .028, .0036), *col, e, *bigbuttons(g, [1.015, .925, .835], (-.034, .034), .0092), *welts(B, .108, .925, .022, .125, -.08), *sleeveseams(B, c), *hems(wr), *[f for q in (1, -1) for f in sleevestrap(B, q, .325, .030, tone=(1., 0.))], shirtin(O, glue(O.cut(s), *col)))
def top_wrap():
    """19: a long wool coat that is wrapped round and tied with a belt, with wide lapels, over a plain top"""
    c, S, wr = closedcoat("coat-long", 19, belt=.930, arms=.6, chest=.7, waist=.7, high=1.35); s = longat(c, plain(c)); B = Base(s); x, low = .026, .985; O, col = lapels(S, s, x, low, wide=.080, belly=1.5, tip=.006, point=.062, notch=.50, up=.020, back=.034, side_=.026); e = overlap(s, x, low, c.v[c.H][:, 2].mean() + .004); g = Base(s, e); bl = belt(g, .930, .040); w = Base(s, e, bl)
    a, _ = hanging(w, (.032, .915), (.012, .715), .040, bow=-.004); b, _ = hanging(Base(s, e, bl, a), (.052, .915), (.088, .735), .040, bow=.008); p, n = front(w, .042, .930); return put(O.cut(s), lining(s, c.H, .030, .0036), *col, e, bl, a, b, lump(p[0] + n[0] * .005, n[0], .054, .048, .015, -.6), *welts(B, .108, .850, .022, .125, -.14), *sleeveseams(B, c), *hems(wr), shirtin(O, glue(O.cut(s), *col)))
def top_vestopen():
    """11: a padded vest, worn open over a cream jumper"""
    c = Open("vest"); hem = c.v[c.H][:, 2].mean(); flatter(puffed(c, pitch=.090, depth=.0135, base=.0080, z0=hem)); V, F = c.v, c.flat; q = quads2tris(V, c.q); N = normals(V, q); L, R, H = V[c.L], V[c.R], V[c.H]
    v, t, n, holes, was = vestholes(c); ln, st = quilted_at(c, v, was, .090, hem); d, i = cKDTree(V).query(was, k=3); w = 1 / (d + 1e-5) ** 2; w /= w.sum(1)[:, None]; mix = lambda a: (a[i] * w[..., None]).sum(1); s = piece(v, t, N=n, ao=ln) | dict(at=beside(v), flat=mix(F)); s["uv"] = near(st * .06 - .030); s["uv"][:, 1] = 0; B = Base(s); P, D, NN = hemline(c); arms = [binding(v[l], q) for l, q in zip(holes, (1, -1))]
    for a in arms: a["uv"][:] = 0; a["V"][:, 2] -= .0032 * ss(1.18, 1.22, a["V"][:, 2])
    h = bandround(P, D, NN, .018, lift=.0050); g = put(s, *zipped(B, c, strip=.012), *welts(B, .100, .945, .018, .120, -.20), h, *arms, padcollar(c)); j = jumper1(); u = calm(loose(Shell("sweater")), .392); cf = [band(w_, FORE * [k, 1, 1], .045, out=-.001, tight=.90, n=56, prof=CUFF) for w_, k in zip(ends_of(u), (1, -1))]; u.cut((np.abs(u.v[:, 0]) > .100) & (u.arm | (u.v[:, 2] > 1.060))); m = glue(u.p(), *cf); m = beneath(m, glue(s, *arms)); m["c"][:, 0], m["c"][:, 1] = 0, 1.; m["uv"][m["c"][:, 2] < .9] = 0; return over_shirt(g, glue(undress(j, g, c), m))
def hooded(s, h, *rest):
    """a garment with its hood as a part of its own, so that a head cloth can take it away"""
    b = put(s, *rest); return dict(glue(b, h), parts=[["body", 0, len(b["T"]) * 3], ["hood", len(b["T"]) * 3, -1]])
def longpuffer():
    """15's shell, padded, and its collar line"""
    c = Open("long15"); hem = c.v[c.H][:, 2].mean(); c.smooth_(16, c.arm * 1.); flatter(puffed(c, pitch=.086, arm=.074, depth=.0125, base=.0070, z0=hem, cuff=.346)); return c
def top_pufflong():
    """15: a long padded coat with a padded hood, a covered zip and upright pockets"""
    c = longpuffer(); hem = c.v[c.H][:, 2].mean(); s = longat(c, quilted(c)); B = Base(s); p, _ = frontstrip(B, c, 1, w=.046, over=.020, lift=.0030); u, _ = frontstrip(B, c, -1, w=.024, lift=.0012); lone = Base(s, p, u); d = hoods.saved("long15"); h = hoods.sewn(d, thick=.0080, pads=.088, lined=(0., 0.)); h = hoods.seenpart(h, (s["V"], s["T"]), (P0, T0)); h["uv"] = near(*(h["uv"].T * .06)) ; s = hoods.shaded_(s, h)
    g = put(s, lining(s, c.H, .024, .0040), u, p, *welts(lone, .102, hem + .086 * 4 - .004, .022, .078, -.12), *elastic(ends_of(c), out=.004), hoods.tape(c.S, gap=c.gap)); return hooded(g, h, undress(tshirt(), g, c))
def behind_first(P): return np.roll(P, -int(np.argmax(P[:, 1])), 0)      # a ring that begins behind, where its seam doesn't show
def hoodie9():
    """the front of a grey hoodie under an open jacket: its big pocket and its ribbed hem"""
    c = room(calm(loose(Shell("hoodie")), .385)); S = toneck(c); s = c.p(); return glue(s, pocket(s, .800), band(behind_first(c.v[c.rim(HEMSIDE)[0]]), [0, 0, 1], .050, out=-.001, tight=.955, prof=CUFF)), S
def denimhood():
    """what the hood of 9 falls on: the jeans jacket with its collar"""
    c = Open("denim", soft=.25, body=.4, like=9, arms=1.4, chest=.8, sleeves=.5); s = plain(c); lone = Base(s); return c, glue(s, *recoded(*collar(c.S, lone.g, s, gap=c.gap + .05, open_=c.gap, **OPENCOLLAR))[:2])
def top_jeanshood():
    """9: a washed black jeans jacket over a grey hoodie, whose hood lies outside"""
    c = Open("denim", soft=.25, body=.4, like=9, arms=1.4, chest=.8, sleeves=.5); s, B, lone, st, out = trucker(c, tone=(1., 0)); g = put(s, *out, *studs(st, (.045, .125, .205, .285)), *recoded(*collar(c.S, lone.g, s, gap=c.gap + .05, open_=c.gap, **OPENCOLLAR))); d = hoods.saved("denim9"); i, S = hoodie9(); h = glue(hoods.seenpart(hoods.sewn(d, lined=(0., 0.)), (g["V"], g["T"]), (P0, T0)), hoods.tape(S), *hoods.cords(d, glue(g, i), L=.110, stop=False)); h["c"][:, 0], h["c"][:, 1] = 0, 1; h["uv"] = near(*(h["uv"].T * .06)); y = h["V"][:, 1]; top = y.max() - .021; h["V"][:, 1] = np.where(y > top, top + (y - top) * .38, y); return hooded(g, h, undress(i, g, c))
def short(z):
    """a long shell cut off at the height z"""
    def f(c): c.cut(~(c.flat[:, 2] < z) | c.arm)
    return f
CUTS = dict(denim=lambda: opened("jacket", lambda z: .046 + .020 * ss(1.20, .80, z)), suede=lambda: opened("jacket", lambda z: .050 + .022 * ss(1.20, .80, z), clear=.017, thick=.0055, bend=(10., 22.), more=mirror),
            bomber=lambda: opened("jacket", lambda z: .048 + .026 * ss(1.20, .80, z), clear=.015), coach=lambda: opened("coat-hip", necked(1.185, .040, .0012), more=short(.744)), track=lambda: opened("jacket", necked(1.165, .046), more=mirror),
            field=lambda: opened("coat-hip", necked(1.180, .036, .0012), more=mirror), puffer=lambda: opened("coat", necked(1.185, .044), clear=.017), aviator=lambda: opened("jacket", necked(1.165, .046), clear=.017, thick=.0055),
            vest=lambda: opened("coat", lambda z: .050 + .020 * ss(1.20, .80, z), clear=.017), long15=lambda: opened("coat-mid", necked(1.190, .040, .0012), clear=.016))
PIECES = [("top-jeansopen", top_jeansopen, "sewn", ["upper", "fore", "yoke"], dict(seam=[1, 1, 0], stuff="denim")),
          ("top-suede", top_suede, "sewn", ["upper", "fore", "yoke"], dict(seam=[2, 2, 2], stuff="suede", dye=["#efe3cd", "#ece2d0"])),
          ("top-bomberopen", top_bomberopen, "sewn", ["upper", "fore", "yoke"], dict(seam=[2, 0, 1], stuff="twill", dye=["#8d929b", "#b4b8bf"])),
          ("top-coach", top_coach, "sewn", ["upper", "fore", "yoke"], dict(seam=[2, 0, 0], stuff="twill")),
          ("top-retro", top_retro, "sewn", ["upper", "fore", "yoke"], dict(seam=[5, 0, 3], stuff="poplin", dye=["#b83240", "#f1eee6"])),
          ("top-harrington", top_harrington, "sewn", ["upper", "fore", "yoke"], dict(seam=[2, 0, 1], stuff="twill", dye=["#6b4f35", "#5a4330"])),
          ("top-field", top_field, "sewn", ["upper", "fore", "yoke"], dict(seam=[2, 0, 3], stuff="twill", over=[.660, .004], dye=["#3b3a2c", "#d9d6cc"])),
          ("top-puffshort", top_puffshort, "sewn", ["upper", "fore", "yoke"], dict(seam=[3, 0, 1], hood=1, stuff="nylon")),
          ("top-pilot", top_pilot, "sewn", ["upper", "fore", "yoke"], dict(seam=[4, 2, 2], hood=1, stuff="aviator", dye=["#e8d6b4", "#b9bcc2"])),
          ("top-trench", top_trench, "sewn", ["upper", "fore", "yoke"], dict(seam=[2, 0, 0], hang=.14, hood=1, stuff="twill", over=[.455, .021], dye=["#5b4632", "#b6b9be"])),
          ("top-pea", top_pea, "sewn", ["upper", "fore", "yoke"], dict(seam=[2, 0, 3], hang=.08, hood=1, stuff="wool", over=[.660, .021], dye=["#2c2826", "#e4dfd6"])),
          ("top-wrap", top_wrap, "sewn", ["upper", "fore", "yoke"], dict(seam=[5, 0, 3], hang=.14, hood=1, stuff="wool", over=[.455, .021], dye=["#2c2826", "#232326"])),
          ("top-vestopen", top_vestopen, "sewn", ["upper", "fore", "yoke"], dict(seam=[3, 0, 1], hood=1, stuff="nylon", dye=["#cfd3da", "#eadfca"])),
          ("top-pufflong", top_pufflong, "sewn", ["upper", "fore", "yoke"], dict(seam=[3, 0, 3], hang=.12, hood=1, stuff="nylon", over=[.540, .012], dye=["#9a9da3", "#eadfca"])),
          ("top-jeanshood", top_jeanshood, "sewn", ["upper", "fore", "yoke"], dict(seam=[1, 2, 3], hood=2, stuff="denim", dye=["#8d8d90", "#a9abb0"]))]
if __name__ == "__main__":
    for k in sys.argv[1:] or CUTS: c, L, R, S = CUTS[k](); np.savez_compressed(os.path.join(CACHE, f"open-{k}.npz"), v=c.v.astype(np.float32), q=c.q.astype(np.uint16), arm=c.arm, flat=c.flat.astype(np.float32), L=L, R=R, S=S.astype(np.float32)); print(k, len(c.v), "points", flush=True)
