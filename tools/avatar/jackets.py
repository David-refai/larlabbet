"""David's sheet of 20 jackets and coats (2026-12-24): the kinds that are not suit jackets, in our own cuts. The suit jackets are in formal.py.

Some are worn open. Their shell is one of tailor.py's, cut open down the front, narrower there, and let fall once more over what is worn under it: opened(), kept in cache/open-*.npz (python3 jackets.py [name ...], about ten seconds each).
What is sewn on: seam() lays a narrow strip of the same cloth along a line and the shader draws the seam and its stitches on it (kind "sewn", app/src/avatar/sewn.ts), swept() draws a profile along an edge (button strips, waistbands, cuffs),
panel() is a pocket or a flap as a pattern piece. uv = metres from the nearest seam or edge in two families: near(a, b)."""
from coats import *

# ---------- worn open ----------
def split(c):
    """cuts a shell open down the middle of its front: the points there become two, one for each side. Returns the two front edges (the figure's left, its right), from the neck to the hem"""
    f = np.where((np.abs(c.flat[:, 0]) < 2e-4) & (c.flat[:, 1] < .03) & ~c.arm)[0]; f = f[np.argsort(-c.flat[f, 2])]; n = len(c.v); right = c.flat[c.q].mean(1)[:, 0] < 0; new = np.arange(n + len(f)); new[f] = n + np.arange(len(f)); c.q = np.where(right[:, None], new[c.q], c.q); c.v, c.flat, c.arm = np.r_[c.v, c.v[f]], np.r_[c.flat, c.flat[f]], np.r_[c.arm, c.arm[f]]; return f, n + np.arange(len(f))
def opened(name, wide, gap=.60, under=(), clear=.013, reach=.13, move=14, calm_=40, seed=1, more=None, **kw):
    """a shell cut open. wide = how far from the middle its two front edges are cut, a function of the height, gap = where they end at the neck (radians from the front), under = what it is worn over (pieces), clear = how far the neck seam lies from the neck, more = something to do to the shell first"""
    import weave; from tailor import finernet
    c = Shell(name); S0 = toneck(c); S = neckseam(clear=clear); more and more(c); moved = []; whole = [Rays((x, quads2tris(x, c.q))) for x in (c.v.copy(), c.flat.copy())]; L, R = split(c); n = len(c.v); sd = np.where(np.arange(n) >= n - len(R), -1., np.where(c.v[:, 0] < 0, -1., 1.)); sd[L] = 1; ring_ = cKDTree(S0).query(c.v)[0] < .0012
    for x, r in zip((c.v, c.flat), whole):      # the front halves are cut narrower: every point moves towards its side along the shell
        X = np.abs(x[:, 0]); X[L] = X[R] = 0; k = np.where((x[:, 1] < .035) & ~c.arm & (X < reach) & ~ring_)[0]; p = onfront(r, sd[k] * (X[k] + wide(x[k, 2]) * (1 - X[k] / reach)), x[k, 2], 0)[0]; ok = np.abs(p[:, 1] - x[k, 1]) < .05; P = x.copy(); P[k[ok]] = p[ok]; moved.append(P)
    P, c.flat = moved; b = np.abs(turn(c.v)); b[L] = b[R] = 0; to = sd * (gap + b * (np.pi - gap) / np.pi); P[ring_] = on(S0, to[ring_]); c.flat[ring_] = P[ring_]; P1 = P.copy(); P1[ring_] = on(S, to[ring_])
    q, v = finernet(Q, P0); g = glue(dict(piece(v, quads2tris(v, q))), *under); body = g["V"]; own = np.arange(len(body)) < len(v); arm = (np.abs(body[:, 0]) > .150) & (along(body) > .02); parts = [np.where(m & w)[0] for w in (own, ~own) for m in (~arm, arm & (body[:, 0] > 0), arm & (body[:, 0] < 0)) if (m & w).any()]
    c.v = weave.simulate(P, c.q, ring_, [P, P1], P, body, g["T"], parts, still=0, move=move, calm=calm_, seed=seed, **{**dict(rub=1.2, bend=(14., 30.), thick=.0045, damp=4., noise=.0002, gap=.004), **kw}); return c, L, R, S
class Open(Shell):
    """an opened shell from the cache. L, R = its front edges from the neck to the hem, S = its neck seam, H = its hem from the left edge round the back to the right one"""
    def __init__(s, name):
        z = np.load(os.path.join(CACHE, f"open-{name}.npz")); s.name = name; s.v, s.flat, s.q, s.arm, s.L, s.R, s.S = z["v"].astype(float), z["flat"].astype(float), z["q"].astype(int), z["arm"].astype(bool), z["L"].astype(int), z["R"].astype(int), z["S"].astype(float)
        o = max(s.rim(lambda p: p[:, 2] > 0), key=lambda l: np.isin(s.L, l).sum()); a, b = o.index(s.L[-1]), o.index(s.R[-1]); o = o[a:] + o[:a]; b = o.index(s.R[-1]); s.H = np.array(o[:b + 1] if s.L[-2] not in o[:b + 1] else [o[0]] + o[b:][::-1])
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
    def __init__(s, *g): s.g = glue(*g); s.ray = Rays((s.g["V"], s.g["T"])); s.calm = Ground(s.g, .30); s.tree = cKDTree(s.g["V"]); s.at, s.flat = s.g.get("at", s.g["V"]), s.g.get("flat")
    def lie(s, X, lift=0.):
        """places near the cloth -> right on it (lift metres above), and which way is out there"""
        for _ in range(2): n, h = s.calm.at(X); X = X - n * h[..., None]
        o = X + n * .012; d = s.ray.dist(o.reshape(-1, 3), -n.reshape(-1, 3), 1.).reshape(X.shape[:-1]); return o - n * (np.where(d < .024, d, .012) - lift)[..., None], n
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
def frontstrip(B, P, s, w=.026, lift=.0022, thick=.0028, uv=None, low=0., **k):
    """the strip down a front edge that carries the buttons or their holes, turned in at the edge. s = 1 on the figure's left, -1 on its right"""
    P = line(P, .008, 4); t = unit(np.gradient(P, axis=0)); n, _ = B.calm.at(P); D = np.cross(n, t); D = D * np.sign(D[:, :1] * s); prof = np.array(flat_(w, lift, thick)); a, o = prof[:, 0], prof[:, 1]; X, N = inward(B, P, D, np.unique(a)); j = np.searchsorted(np.unique(a), a); X, N = X[:, j], N[:, j]; V = X + N * o[None, :, None]
    e = unit(P - X[:, np.argmax(a)]); g = np.gradient(o) ; out = N * np.where(np.arange(len(a)) < 7, 1, -1)[None, :, None] + e[:, None] * np.where((np.arange(len(a)) > 5) & (np.arange(len(a)) < 9), 1, 0)[None, :, None]; p = sheet(V, out, ao=prof[:, 2], **k); top = np.tile(np.arange(len(a)) < 8, len(P)); p["uv"] = np.where(top[:, None], near(np.tile(a, len(P)), np.tile(w - a, len(P))) if uv is None else uv(np.tile(a, len(P))), 0); return B.own(p), (X, N, w)
def panel(B, x0, z0, W, H, point=0., top=None, lift=.0026, taper=0., n=13, m=11, fam=True, tilt=0.):
    """a pocket or a flap, laid out as a pattern piece: W wide and H high from (x0, z0), the middle of its upper edge, downwards; point = how much further down its middle reaches, taper = how much narrower it is below, tilt = how much its upper edge falls outwards (radians)"""
    e = np.array([0, .0005, .0014, .0032]); q = lambda L, k: np.r_[e, np.linspace(e[-1], L - e[-1], k)[1:-1], L - e[::-1]]; u, v = q(W, n | 1) / W * 2 - 1, q(H, m) / H; U, Y = np.meshgrid(u, v, indexing="ij"); w = W / 2 - taper * Y; low = H + point * (1 - np.abs(U)); a, h = U * w, -Y * low; sg = np.sign(x0) or 1; X, Z = x0 + a * np.cos(tilt) + h * np.sin(tilt) * sg, z0 + h * np.cos(tilt) - a * np.sin(tilt) * sg
    p, k = onfront(B.ray, X, Z, 0); E = edges_of(grid(len(u), len(v))); p, k = lap(p, E, 1., 16), unit(lap(k, E, 1., 20)); d = np.minimum((1 - np.abs(U)) * w, (1 - Y) * low).reshape(-1); d2 = (Y * low).reshape(-1); t = np.clip(np.minimum(d, d2) / .0016, 0, 1); V = p + k * (-.0010 + (lift + .0010) * np.sqrt(t * (2 - t)))[:, None]; s = sheet(V.reshape(len(u), len(v), 3), np.array([0, -1., 0]), ao=1.); s["uv"] = near(d, d2) if fam else near(d); return B.own(s)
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
def tucked(p, over, edge=.024, gap=.0035):
    """what shows of a garment under another one. What lies well inside the other one is left out, and near its edges the cloth lies `gap` metres under it (measured straight out from the body, so that hems with an inside go along)"""
    V, E = p["V"], edges_of(p["T"]); o = unit(lap(skin(V)[0], E, 1., 6)); r = Rays((over["V"], over["T"])); out = r.dist(V + o * .0005, o, .05); at, m, ok = r.hit(V, -o); inn = np.where(ok, np.linalg.norm(at - V, axis=1), 9.); under = out < .05; through = ~under & (inn < .026) & ((m * o).sum(1) > .2); hid = under | through; far = cKDTree(V[~hid]).query(V)[0] > edge if (~hid).any() else hid
    push = np.where(through, inn + gap, np.where(under, np.maximum(gap - out, 0), 0)); push = np.maximum(lap(push[:, None], E, 1., 3)[:, 0], push); f = ~(hid & far)[p["T"]].all(1); return kept(p | dict(V=V - o * push[:, None]), f)
def kept(p, f):
    """only some of a piece's triangles"""
    u = np.unique(p["T"][f]); m = -np.ones(len(p["V"]), int); m[u] = np.arange(len(u)); return {k: p[k][u] for k in p if k in ("V", "N", "c", "uv", "ao", "at", "flat")} | dict(T=m[p["T"][f]])
def undress(p, on, c, shade=(0, 1.), in_=.012, **k):
    """what shows of a garment under an open jacket c, in the third colour: nothing further than in_ metres behind its front edges"""
    V = p["V"]; w = [np.interp(V[:, 2], c.v[l][::-1, 2], c.v[l][::-1, 0] * q) for l, q in ((c.L, 1), (c.R, -1))]; h = np.minimum(w[0] + in_ - V[:, 0], w[1] + in_ + V[:, 0]); h = np.where(V[:, 2] > c.S[:, 2].min() + .004, .02, np.where(V[:, 1] < .03, h, -.02)); q = tucked(kept(p, (h[p["T"]] > 0).any(1)), on, **k); q["c"][:, 0], q["c"][:, 1] = shade; q["uv"][q["c"][:, 2] < .9] = 0; return q
def tshirt():
    """the T-shirt under an open jacket: loose, with a ribbed band round the neck and a turned hem"""
    c = calm(loose(Shell("tee")), .170); toneck(c, neckseam(1.250, 1.289, 1.297, .0075), clear=.0075); s = c.p(); return glue(s, lining(s, c.rim(HEMSIDE)[0], .020, .0026), crewneck(s, clear=.0075, thick=.0030))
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
def fleecy(p, lump=.0016, size=.011, tone=(1., 0.)):
    """curly fleece in the second colour: lumpy, its curls are drawn by the shader"""
    p = dict(p); p["V"] = p["V"] + p["N"] * (lump * np.clip(lumps(p["V"], size), -1, 1.2))[:, None]; p["c"] = np.tile([*tone, .22], (len(p["V"]), 1)); p["uv"] = 0 * p["uv"]; return p
def plain(c, x=None): s = c.p(); s["uv"][:] = 0; return s
def hemring(c, B, up=.018, side_=(0, 0, -1.)):
    """a row of stitches round a closed garment, `up` metres above its hem"""
    P = loopat(B.g, c.v[c.rim(HEMSIDE)[0]][:, 2].mean() + up, 120); return seam(B, np.r_[P, P[:1]], side_)
def sleeveseams(B, c): return [seam(B, l, [-q, 0, .3]) for l, q in zip(armholes(c), (1, -1))]
def behind(B, x, z): x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); return B.ray.hit(np.c_[x, np.full(len(x), .6), z], [0, -1., 0])[0]
def before(B, x, z): x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); return onfront(B.ray, x, z, 0)[0]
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
    s = plain(c); B = Base(s); out = []; e = {1: c.v[c.L], -1: c.v[c.R]}; low = c.v[c.H][:, 2].mean() + .004; st = {k: frontstrip(B, e[k], k) for k in (1, -1)}; strips = [st[k][0] for k in (1, -1)]
    for q in (1, -1):
        edge = lambda z: np.abs(np.interp(z, e[q][::-1, 2], e[q][::-1, 0])); z = np.linspace(zy - .004, low, 40); t = (zy - z) / .36; xi, xo = edge(z) + .034 + .006 * t, edge(z) + .088 - .034 * t
        for x, d in ((xi, -1), (xo, 1)): out.append(seam(B, before(B, q * x, z), [d * q, 0, 0]))
        x = np.linspace(edge(zy) + .028, .150, 24); out.append(seam(B, before(B, q * x, zy - .010 * ss(.10, .15, x)), [0, 0, 1.])); xf = edge(zy) + .061; f = panel(B, q * xf, zy + .001, .060, .024, point=.012, lift=.0034); p, n = onfront(Rays((f["V"], f["T"])), np.array([q * xf]), np.array([zy - .025]), 0); out += [f, knob(p[0], n[0], tone=tone)]
        z = np.linspace(zy + .004, low, 40); out.append(seam(B, behind(B, q * (.100 - .040 * (zy + .004 - z) / .36), z), [q, 0, 0]))
    x = np.linspace(-.150, .150, 50); out.append(seam(B, behind(B, x, zy + .008 - .010 * ss(.10, .15, np.abs(x))), [0, 0, 1.])); P, D, N = hemline(c); wr = ends_of(c); cf = [cuffband(w, FORE * [q, 1, 1], .042, out=.002, tight=.94, n=56) for w, q in zip(wr, (1, -1))]
    return s, B, Base(s, *strips), st, [*strips, *out, *sleeveseams(B, c), bandround(P, D, N, .036), *cf]
OPENCOLLAR = dict(thick=.0036, gap=.66, open_=.60, spread=.60, point=.070, back=.032, front=.024)
def top_denim1():
    """1: a jeans jacket, worn open over a white T-shirt"""
    c = Open("denim"); s, B, lone, st, out = trucker(c); return dressed(c, put(s, *out, *studs(st, (.045, .125, .205, .285)), *recoded(*collar(c.S, lone.g, s, **OPENCOLLAR))), tshirt())
def jumper1(sleeves=False):
    """a knitted jumper with a round neck under an open jacket"""
    c = room(calm(loose(Shell("sweater")), .388)); toneck(c, neckseam(1.250, 1.289, 1.297, .0085), clear=.0085); s = c.p(); return glue(s, band(c.v[c.rim(HEMSIDE)[0]], [0, 0, 1], .046, out=-.001, tight=.965, prof=CUFF), crewneck(s, clear=.0085, thick=.0040))
def fleececollar(S, lone, s, back=.034, front=.028, fall_=.058, point=.086, gap=.62, **k):
    """a wide collar of curly fleece"""
    g = collar(S, lone, s, thick=.0105, roll=.0085, gap=gap, open_=gap - .05, spread=.42, fall_=fall_, point=point, back=back, front=front, stitch=None, clear=.0010, **k); return [fleecy(g[0]), fleecy(g[1], .0020) | {q: g[1][q] for q in ("thin", "edge", "away")}, g[2]]
def top_suede():
    """8: a suede jacket with a wide collar of curly fleece, worn open over a cream jumper"""
    c = Open("suede"); s, B, lone, st, out = trucker(c, tone=(0., .5)); return dressed(c, put(s, *out, *studs(st, (.050, .130, .210, .290), tone=(0., .5)), *fleececollar(c.S, lone.g, s)), jumper1())
def top_bomber7():
    """7: a bomber jacket, worn open over a grey T-shirt: ribbed collar, cuffs and hem, a metal zip, slanted pockets and a small zipped pocket on the sleeve"""
    c = Open("bomber"); s = plain(c); B = Base(s); out = []
    for q, l in ((1, c.L), (-1, c.R)):
        p, (X, N, w) = frontstrip(B, c.v[l], q, w=.016, lift=.0016); e = X[:, 7]; D = unit(X[:, 7] - X[:, 4]); out += [p, teeth_(e + D * .0022, D, N[:, 7], w=.0050, half=True)]; f = panel(B, q * .112, .945, .017, .105, tilt=-.34, lift=.0030); out += [f]
    P, D, N = hemline(c); u = np.linspace(0, 1, len(P)); hb = swept(P, D, N, [(-.006, -.0020, .8), (-.004, .0028, 1.), (.004, .0050, 1.), (.018, .0060, 1.), (.034, .0056, 1.), (.046, .0036, 1.), (.050, .0006, 1.), (.047, -.0026, .8), (.020, -.0040, .5), (0, -.0036, .4)], x=1.); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; k = len(hb["V"]) - 2 * 11; hb["uv"][:k] = np.c_[np.repeat(L / .0066 / 256, 10), np.tile(np.linspace(.2, .8, 10), len(P))]; hb["uv"][k:] = [.0625 / 16, .5]
    cf = [band(w, FORE * [q, 1, 1], .045, out=-.001, tight=.90, n=56, prof=CUFF) for w, q in zip(ends_of(c), (1, -1))]; z = sleevezip(s, 1); z["c"][:] = [0, .5, .15]; z["uv"] = np.c_[np.repeat(np.linspace(.01, .11, 24), 3), np.tile([.02, .5, .98], 24)]; z["ao"][:] = 1.
    return dressed(c, put(s, *out, *sleeveseams(B, c), hb, *cf, z, *ribneck(c.S, s, back=.036, front=.030, lean=.03, gap=.60)), tshirt())
CUTS = dict(denim=lambda: opened("coat", lambda z: .046 + .020 * ss(1.20, .80, z)), suede=lambda: opened("coat", lambda z: .050 + .022 * ss(1.20, .80, z), clear=.017, thick=.0055, bend=(10., 22.)),
            bomber=lambda: opened("sweater", lambda z: .048 + .026 * ss(1.20, .80, z), more=lambda c: room(c, body=.012), clear=.015))
PIECES = [("top-denim1", top_denim1, "sewn", ["upper", "fore", "yoke"], dict(seam=[1, 1, 0], stuff="denim")),
          ("top-suede", top_suede, "sewn", ["upper", "fore", "yoke"], dict(seam=[2, 2, 2], stuff="suede", dye=["#efe3cd", "#ece2d0"])),
          ("top-bomber7", top_bomber7, "sewn", ["upper", "fore", "yoke"], dict(seam=[2, 0, 1], stuff="twill", dye=["#8d929b", "#b4b8bf"]))]
if __name__ == "__main__":
    for k in sys.argv[1:] or CUTS: c, L, R, S = CUTS[k](); np.savez_compressed(os.path.join(CACHE, f"open-{k}.npz"), v=c.v.astype(np.float32), q=c.q.astype(np.uint16), arm=c.arm, flat=c.flat.astype(np.float32), L=L, R=R, S=S.astype(np.float32)); print(k, len(c.v), "points", flush=True)
