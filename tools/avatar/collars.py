"""Collars for every top (David 2026-12-23: the first ones had no height, and their edges looked frayed). One way for all of them:

    S = toneck(c)                       a draped shell's cloth goes on up to the neck seam, close round the neck. S = the seam, a ring of points
    p = c.p()                           the garment
    put(p, *collar(S, p))               a shirt collar: a stand that rises round the neck, a round fold, and a leaf that comes down and lies on the garment

The kinds. All give a list of pieces for put(), the last one is the soft shadow on the cloth:
    collar(S, p)        shirt, jeans jacket, polo          upright(S, p)     padded, stands up: puffer, vest, the inside of a hood
    ribneck(S, p)       bomber, track jacket; with gap= it is open in front: college jacket
    rollneck(S, p)      a high neck, folded once           crewneck(p)       a round neck; the shell is taken up to its lower, wider seam
    O = Opening(S, p, left=(x, z)); put(O.cut(p), O.stand(), *O.lapel(-1), *O.lapel(1), *O.collar(), ledge(...), ...)          a jacket with lapels: coat, blazer. O.shows and O.within say what is seen of the clothes under it
    plait(p, top, low)  the strip with the buttons; it goes into put() too, and what lies on it is given as over=

What makes it look sewn: the leaf is laid out as a pattern piece is, with columns that end at its front edges and at its two points, so every edge is one clean line.
It has a thickness with a rounded edge, a row of stitches along it (stitch = how far in, and seam[0] of the garment's row), and a soft shadow on the cloth beside it that follows the edge exactly."""
from clothes import *

# ---------- the neck seam ----------
def way(a): a = np.asarray(a, float); return np.stack([np.sin(a), -np.cos(a), 0 * a], -1)            # out from the neck at an angle: 0 = forward, more = towards the figure's left
def turn(P): return np.arctan2(P[..., 0], NC[1] - P[..., 1])                                          # the angle of a place
def even(X, it):
    """smooths along the first axis, the ends stay"""
    X = np.array(X, float)
    for _ in range(it): X[1:-1] = .25 * X[:-2] + .5 * X[1:-1] + .25 * X[2:]
    return X
def neckseam(front=1.270, side_=1.297, back=1.305, clear=.0065, n=180):
    """the line round the foot of the neck where a collar is sewn on: at the pit of the neck in front, where neck and shoulder meet at the sides, at the top of the back behind. The same on both sides"""
    a = np.linspace(-np.pi, np.pi, n, endpoint=False); z = (front + back + 2 * side_) / 4 + (front - back) / 2 * np.cos(a) + (front + back - 2 * side_) / 4 * np.cos(2 * a); d = way(a)
    r = .35 - Rays((P0, T0)).dist(np.c_[NC + d[:, :2] * .35, z], -d, .35) + clear; r = gaussian_filter1d((r + r[-np.arange(n) % n]) / 2, 5, mode="wrap"); return np.c_[NC + d[:, :2] * r[:, None], z]
def ringof(P, n=180, waves=3):
    """a garment's own neck edge as a calm ring, the same on both sides, for a neck opening that already lies close round the neck"""
    a = np.linspace(-np.pi, np.pi, n, endpoint=False); Q = on(P, a); f = lambda y: sum(np.cos(k * a) * (y * np.cos(k * a)).mean() * (1 if k == 0 else 2) for k in range(waves + 1)); d = way(a); return np.c_[NC + d[:, :2] * f(np.hypot(Q[:, 0], Q[:, 1] - NC[1]))[:, None], f(Q[:, 2])]
def on(S, a): q = turn(S); i = np.argsort(q); q, S = q[i], S[i]; return np.stack([np.interp(a, q, S[:, j], period=2 * np.pi) for j in range(3)], -1)         # places on the seam at some angles
def widened(c, S, gap=.012, reach=.055):
    """moves the cloth round a shell's neck opening out along its own surface, so that the opening lies at least `gap` metres outside the neck seam S everywhere"""
    P = c.v[c.rim(NECKSIDE)[0]]; e = lambda a: way(a) * .77 - [0, 0, .64]; far = lambda X: ((X - on(S, turn(X))) * e(turn(X))).sum(1); i = np.argsort(turn(P)); k = np.where((np.hypot(c.v[:, 0], c.v[:, 1] - NC[1]) < .20) & (c.v[:, 2] > 1.10) & ~c.arm)[0]; X = c.v[k]; d = far(X); d0 = np.interp(turn(X), turn(P)[i], gaussian_filter1d(far(P)[i], 2, mode="wrap"), period=2 * np.pi)
    move = np.where((d < reach) & (d0 < gap), np.maximum(gap + (d - d0) * (reach - gap) / (reach - d0) - d, 0), 0); n = normals(c.v, quads2tris(c.v, c.q))[k]; o = way(turn(X)); t = unit(o - n * (o * n).sum(1, keepdims=True)); Y = X + t * move[:, None]; j = cKDTree(X).query(Y)[1]; Y = Y - n[j] * ((Y - X[j]) * n[j]).sum(1, keepdims=True); c.v = c.v.copy(); c.v[k] = np.where(move[:, None] > 0, Y, X)
def toneck(c, S=None, rows=5, clear=.0065, reach=.055):
    """takes a draped shell's cloth on up to the neck seam, whatever neck opening it was draped with. reach = how far down the cloth gives way when that opening was narrower than the seam (see widened())"""
    S = neckseam(clear=clear) if S is None else S; widened(c, S, reach=reach); L = np.asarray(c.rim(NECKSIDE)[0]); P = c.v[L]; Q = on(S, turn(P)); g0 = skin(P)[1]; new = []
    for k in np.linspace(0, 1, rows + 1)[1:]:
        X = P * (1 - k) + Q * k
        for _ in range(3 * (k < 1)): n, g = skin(X); X = X + n * (g0 * (1 - k) + clear * k - g)[:, None]
        new.append(X)
    m, n0 = len(L), len(c.v); I = np.r_[L[None], n0 + np.arange(rows * m).reshape(rows, m)]; j = np.roll(np.arange(m), -1); q = np.concatenate([np.stack([I[k], I[k][j], I[k + 1][j], I[k + 1]], 1) for k in range(rows)])
    c.v = np.r_[c.v, np.concatenate(new)]; f = np.cross(c.v[q[:, 2]] - c.v[q[:, 0]], c.v[q[:, 3]] - c.v[q[:, 1]]); q = q if (f * skin(c.v[q].mean(1))[0]).sum() > 0 else q[:, ::-1]; c.q = np.r_[c.q, q]; c.arm = np.r_[c.arm, np.zeros(rows * m, bool)]; X = np.concatenate(new)
    if getattr(c, "flat", None) is not None: c.flat = np.r_[c.flat, X + np.tile(c.flat[L] - P, (rows, 1))]
    w = fall(cKDTree(P).query(c.v)[0], .006, reach * .55) * ~c.arm; w[I[-1]] = 0; c.smooth_(round(220 * reach), w); n, g = skin(c.v); c.v = c.v + n * (np.maximum(.0058 - g, 0) * (w > 0))[:, None]; return S

# ---------- small tools ----------
class Ground:
    """the cloth a collar lies on, as a calm surface: at(X) = which way is out there, and how far outside the cloth X is. top = measured from the highest cloth near by (a band or a seam that stands up), not from the mean"""
    def __init__(s, g, near=.20, top=False):
        k = np.hypot(g["V"][:, 0], g["V"][:, 1] - NC[1]) < near; V = g["V"]; T = g["T"][k[g["T"]].all(1)]; u = np.unique(T)
        s.V = np.r_[V[u], V[T].mean(1)]; s.N = np.r_[g["N"][u], unit(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]))]; s.tree = cKDTree(s.V); s.top = top
    def at(s, X, k=16, wide=.0050):
        d, i = s.tree.query(X.reshape(-1, 3), k=k); w = np.exp((d[:, :1] ** 2 - d ** 2) / (2 * wide ** 2)); w /= w.sum(1)[:, None]; n = unit((s.N[i] * w[..., None]).sum(1)); h = ((X.reshape(-1, 3) - (s.V[i] * w[..., None]).sum(1)) * n).sum(1)
        if s.top: i = s.tree.query(X.reshape(-1, 3), k=48)[1]; D = X.reshape(-1, 3)[:, None] - s.V[i]; q = (D * n[:, None]).sum(2); side_ = np.linalg.norm(D - q[..., None] * n[:, None], axis=2); h = np.minimum(h, (q + np.maximum(side_ - .003, 0) * .8).min(1))
        return n.reshape(X.shape), h.reshape(X.shape[:-1])
def sheet(G, out, closed=False, ao=1.9, **k):
    """a surface through a grid of points (along, across, 3), turned so that it faces `out`, a direction for every point"""
    m, n = G.shape[:2]; V = G.reshape(-1, 3); T = grid(m, n, closed); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f * np.broadcast_to(out, G.shape).reshape(-1, 3)[T].mean(1)).sum() > 0 else T[:, ::-1]
    return piece(V, T, uv=np.ones((m * n, 2)), ao=np.broadcast_to(ao, (m, n)).reshape(-1), **k)
def across(M):
    """which way a grid of points faces: square to its columns and rows"""
    n = np.cross(np.gradient(M, axis=0), np.gradient(M, axis=1)); return unit(n)
def dense(P, step=.0004):
    """a line of points with a place every `step` metres"""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, s[-1], max(2, int(s[-1] / step))); return np.stack([np.interp(t, s, P[:, j]) for j in range(3)], 1)
WIDE, DEEP = .013, .38                                                                                  # how far from a collar's edge its shadow reaches, and how much light is left right beside it
def dusk(d): return DEEP + (1 - DEEP) * np.interp(d / WIDE, [0, .10, .22, .38, .60, 1.], [0, .20, .42, .66, .86, 1.])
def shadow(E, out, g, under=.005, lift=.00045):
    """the soft shadow a collar throws on the cloth: a thin strip of the same cloth along the edge E, dark under it and as light as the garment further out. out = away from the collar"""
    G = Ground(g); r = Rays((g["V"], g["T"])); s = np.r_[-under, np.array([0, .10, .22, .38, .60, 1.]) * WIDE]; light = dusk(np.maximum(s, 0)); X = E[:, None] + out[:, None] * s[None, :, None]
    for _ in range(2): n, h = G.at(X); X = X - n * h[..., None]
    o = X + n * .012; d = r.dist(o.reshape(-1, 3), -n.reshape(-1, 3), 1.).reshape(h.shape); X = o - n * np.where(d < .024, d, .012)[..., None] + n * lift; p = sheet(X, n, ao=light); p["N"] = n.reshape(-1, 3); return p
def shaded(p, *leaves):
    """a strip sewn on the front, with the shadow of the leaves that lie over it"""
    light = np.ones(len(p["V"]))
    for q in leaves: d, i = cKDTree(q["edge"]).query(p["V"]); light = np.minimum(light, dusk(np.where(((p["V"] - q["edge"][i]) * q["away"][i]).sum(1) > 0, d, 0)))
    return {k: v for k, v in p.items() if k != "near"} | dict(ao=np.where(p["ao"] < 0, p["ao"] * light, np.minimum(p["ao"], light)))
def put(*parts):
    """glues a garment and its collars. What a collar's leaf covers is not shaded by it in build.py: its own strip of shadow does that, in one clean line, and a button strip (`near`) that goes in under it gets the same shadow in its points"""
    last = [p for p in parts if p.get("thin")]; first = [shaded(p, *last) if p.get("near") else p for p in parts if not p.get("thin")]; g = glue(*first, *last); g["thin"] = sum(len(p["T"]) for p in last); return g

# ---------- collars that stand ----------
def frame(S, a):
    """at some angles on the neck seam: the place, which way is out from the neck and which way is on round it towards the figure's left (both level)"""
    P = on(S, a); t = on(S, a + .03) - on(S, a - .03); t[..., 2] = 0; t = unit(t); o = np.cross(t, [0, 0, 1.]); return P, o * np.sign((o * way(a)).sum(-1, keepdims=True)), t
def height(a, back, front): return front + (back - front) * ss(.2, 2.2, np.abs(a))
def over_(outer, inner, m=4):
    """the round top of a collar, from its outside to its inside (metres out from the seam)"""
    r = (outer - inner) / 2; return [(1, r * (np.sin(q) - 1), inner + r + r * np.cos(q), 1.9) for q in np.pi * (np.arange(m) + .5) / m]
def rising(S, rows, back, front, lean=0., ribs=0., n=160, gap=0., low=.62, to=None):
    """a collar that goes once round the neck, drawn from its section: rows = (how high up, as a part of its height; metres more; how far out from the seam; how much light), from the foot of its outside over the top to the foot of its inside.
    back, front = its height; lean = how much it leans out from the neck, less than 0 = in towards it; ribs = metres from one knitted rib to the next (0 = smooth); gap = half its opening in front (radians, 0 = closed), low = how high it is at its two front edges, as a part of its height; to = another ring that it goes up to instead of straight up (a round neck, which lies on the shoulders)"""
    closed = not ribs and not gap; a = np.linspace(-np.pi, np.pi, n + (not closed), endpoint=not closed) if not gap else np.linspace(gap, 2 * np.pi - gap, n + 1); P, o, l = frame(S, a); a = (a + np.pi) % (2 * np.pi) - np.pi; e = np.minimum(np.abs(a) - gap, .4) * .067; h = (height(a, back, front) * (low + (1 - low) * np.sqrt(np.clip(e / .024, 0, 1)) if gap else 1))[:, None]; u = unit(o * lean + [0, 0, 1.]); m = len(rows)
    if to is not None: u = on(to, a) - P; h = np.linalg.norm(u, axis=1)[:, None]; u = u / h; o = np.cross(l, u); o = unit(o * np.sign((o * way(a)).sum(1, keepdims=True)))
    G = np.stack([P + u * (h * i + np.reshape(z, (-1, 1))) + o * q for i, z, q, _ in rows], 1)
    s = np.gradient(np.array([i * back + np.mean(z) for i, z, *_ in rows])); w = np.gradient(np.array([q for _, _, q, _ in rows])); N = o[:, None] * s[None, :, None] - u[:, None] * w[None, :, None]; p = sheet(G, N, closed, ao=np.array([q[3] for q in rows])) | dict(at=np.repeat(P, m, 0))
    if ribs: c = round(np.linalg.norm(np.diff(P, axis=0), axis=1).sum() / ribs); p["uv"] = np.c_[np.repeat(np.linspace(0, 1, n + 1), m) * c / 256, np.tile(.2 + .5 * np.clip([q[0] for q in rows], 0, 1), n + 1)]; p["c"][:, 2] = 1          # stripes lie at the same height outside and inside
    if not closed and not gap: p["N"][:m] = p["N"][-m:] = unit(p["N"][:m] + p["N"][-m:])
    for i, q in ((0, -1), (n, 1)) if gap else ():      # its two front edges are closed
        X = np.r_[G[i], [G[i].mean(0) + l[i] * q * .0010]]; T = np.c_[np.arange(m), np.roll(np.arange(m), -1), np.full(m, m)]; T = T if (np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]).sum(0) @ l[i]) * q > 0 else T[:, ::-1]; y = p["uv"][i * m:(i + 1) * m, 1]; p = glue(p, piece(X, T, x=1. * (ribs > 0), uv=np.c_[np.full(m + 1, .0625), np.r_[y, y.mean()]], ao=1.6) | dict(at=np.tile(P[i], (m + 1, 1))))
    return p
def foot(S, over, out, n=160, gap=0.):
    """the soft shadow on the cloth round the foot of a collar that stands `out` metres outside the seam"""
    a = np.linspace(gap, 2 * np.pi - gap, n + 1); P, o, _ = frame(S, a); return shadow(P + o * out, o, over)
def stand(S, back=.030, front=.022, lean=.10, thick=.0032, gap=0.):
    """a thin band that rises round the neck: the part of a shirt collar that its leaf folds down over"""
    r = thick / 2; return rising(S, [(0, -.004, r, .55), (.25, 0, r, .85), (.6, 0, r, 1.6), *over_(r, -r), (.75, 0, -r, .85), (.3, 0, -r, .60), (0, -.004, -r, .45)], back, front, lean, gap=gap)
def upright(S, over, back=.050, front=.042, lean=.02, thick=.0080, rolls=2, seam=.030):
    """a padded collar that stands (puffer jacket, vest): sewn into `rolls` rolls, as the jacket is. seam = the number at which the jacket's quilting lines are drawn (seam[0] of its row)"""
    t = np.unique(np.r_[np.linspace(0, 1, 7 * rolls + 1), *[k / rolls + np.array([-.02, .02]) for k in range(1, rolls)]])[:-1]; b = np.abs(np.sin(np.pi * t * rolls)) ** .45; b = np.where(t > 1 - .5 / rolls, 1, b)      # how far the padding swells; the uppermost roll goes on into the edge
    p = rising(S, [(0, -.004, thick * .30, .50), *[(q, -.004 * q, thick * (.40 + .60 * w), .60 + .40 * w) for q, w in zip(t, b)], *over_(thick, -.0016, 6), (.70, 0, -.0016, .82), (.35, 0, -.0016, .60), (0, -.004, -.0016, .42)], back, front, lean)
    m = len(p["V"]) // 160; line = np.full(m, 1. if rolls % 2 else .2); line[1:len(t) + 1] = (seam + back / rolls / np.pi * np.sin(np.pi * t * rolls)) / .06; p["uv"][:, 0] = np.tile(np.clip(line, 0, 1), 160); return p, foot(S, over, thick * .35)
def ribneck(S, over, back=.036, front=.030, lean=-.06, thick=.0046, ribs=.0052, gap=0.):
    """a knitted, ribbed collar that stands close to the neck (bomber, track jacket), or one that is open in front (college jacket, see rising() for gap)"""
    return rising(S, [(0, -.004, thick * .5, .60), (.08, 0, thick * .85, 1.), (.3, 0, thick, 1.7), (.6, 0, thick, 1.8), *over_(thick * .9, -.0010), (.70, 0, -.0010, .82), (.35, 0, -.0010, .60), (0, -.004, -.0010, .42)], back, front, lean, ribs, gap=gap), foot(S, over, thick * .8, gap=gap)
def crewneck(over, front=1.250, side_=1.289, back=1.297, clear=.011, thick=.0042, ribs=.0052):
    """the ribbed band of a round neck: it lies on the shoulders and goes in towards the neck. For a shell taken up to neckseam(front, side_, back, clear) with toneck(), or for one whose cloth goes on further in: the band lies on it"""
    S = neckseam(front, side_, back, clear); m, g = skin(S); q = .02 - Rays((over["V"], over["T"])).dist(S + m * .02, -m, .02); q = gaussian_filter1d(maximum_filter1d(np.where(q > -.0199, q, -9) + .0008, 9, mode="wrap").clip(0, .005), 4, mode="wrap"); S = S + m * q[:, None]
    return rising(S, [(0, -.004, thick * .3, .60), (.06, 0, thick * .80, 1.), (.3, 0, thick, 1.7), (.6, 0, thick, 1.8), *over_(thick * .9, -.0010), (.70, 0, -.0010, .82), (.35, 0, -.0010, .60), (0, -.003, -.0010, .42)], 0, 0, 0, ribs, to=neckseam(front + .018, side_ + .014, back + .016, .0035))
def rollneck(S, over, back=.050, front=.042, lean=-.08, thick=.0046, ribs=.0056, n=160):
    """a high knitted neck, folded down once: its lower edge rests on the garment all the way round"""
    a = np.linspace(-np.pi, np.pi, n + 1); P, o, _ = frame(S, a); u = unit(o * lean + [0, 0, 1.]); G = Ground(over); q = thick * 2.; lo, hi = np.full(n + 1, -.030), np.full(n + 1, .020)
    for _ in range(16): z = (lo + hi) / 2; free = G.at(P + o * q + u * z[:, None])[1] > .0010; lo, hi = np.where(free, lo, z), np.where(free, z, hi)
    z = gaussian_filter1d(hi[:-1], 4, mode="wrap"); z = z[np.r_[:n, 0]]; at = lambda k, d=0.: (k, z * (1 - k) + d)      # from the edge on the garment (0) to the top (1)
    rows = [(*at(0, .010), thick * .9, .35), (*at(0, .0012), thick * 1.25, .55), (*at(0), thick * 1.6, 1.5), (*at(0, .0010), thick * 1.92, 1.75), (*at(.08), thick * 2.08, 1.85), (*at(.25), thick * 2.10, 1.85), (*at(.55), thick * 2., 1.9), (*at(.8), thick * 1.9, 1.9), *over_(thick * 1.8, -.0010, 6), (.70, 0, -.0010, .82), (.35, 0, -.0010, .60), (0, -.004, -.0010, .42)]
    E = P + o * q + u * z[:, None]; return rising(S, rows, back, front, lean, ribs, n), shadow(E, o, over)
def only(p, keep):
    """the part of a piece whose places pass a test"""
    f = keep(p["V"])[p["T"]].all(1); u = np.unique(p["T"][f]); m = -np.ones(len(p["V"]), int); m[u] = np.arange(len(u)); q = {k: p[k][u] for k in p if k in ("V", "N", "c", "uv", "ao", "at", "flat")}; q["T"] = m[p["T"][f]]; return q
def undertee(over, shows, edge=.018):
    """the white T-shirt with a ribbed neck under an open jacket or a cardigan (`over`). shows = a number for every place, above 0 inside the opening: only that part is kept, and `edge` metres of it in under the other cloth"""
    t = tee(); t["uv"][:] = 1; V = t["V"]; S = neckseam(1.250, 1.289, 1.297); top = on(S, turn(V))[:, 2] + .005; b = crewneck(t, clear=.0070, thick=.0030)
    p = glue(trim(t, np.where(V[:, 2] > 1.2, top - V[:, 2], 1.)), b); p = beneath(trim(p, shows(p["V"])), over, edge, .0020); p["c"][:, 0], p["c"][:, 1] = 0, 1; return p

# ---------- cloth that folds over and lies down on the garment ----------
EDGE = np.array([0, .0004, .0012, .0026, .0070])                                                       # the rows of points nearest to an edge, metres from it: they make it round
def settle(F, u, o, l, w, aside, G, c, roll, stiff=.55):
    """lays cloth from a fold down on the garment G, c metres above it. For each of its columns: F = the middle of the fold, u = up along the stand, o = out from it, l = on along the fold, w = how far the cloth goes from the fold to its edge, aside = how much the column turns that way (radians).
    stiff = how far it keeps going straight down before it bends out. Gives 25 places along each column"""
    m = len(F); B = F + o * roll; end = lambda t: B + w[:, None] * (np.cos(aside)[:, None] * (np.cos(t)[:, None] * o - np.sin(t)[:, None] * u) + np.sin(aside)[:, None] * l); lo, hi = np.zeros(m), np.full(m, np.pi / 2)
    for _ in range(18): t = (lo + hi) / 2; free = G.at(end(t))[1] > c; lo, hi = np.where(free, t, lo), np.where(free, hi, t)                      # each column swings down until its edge rests on the garment
    gap = np.median(np.linalg.norm(np.diff(F, axis=0), axis=1)); E = end(gaussian_filter1d(lo, .022 / gap, mode="nearest")); it = int(np.ceil((.007 / gap) ** 2))                           # cloth is stiff: its edge has no steps where the garment has one
    for _ in range(6): n, h = G.at(E); E = even(E + n * (c - h)[:, None], it)
    n, h = G.at(E); E = E + n * np.maximum(c - h, 0)[:, None]
    k = np.linspace(0, 1, 25)[None, :, None]; M = (2 * k ** 3 - 3 * k ** 2 + 1) * B[:, None] + (k ** 3 - 2 * k ** 2 + k) * (-u * (w * stiff)[:, None])[:, None] + (3 * k ** 2 - 2 * k ** 3) * E[:, None] + (k ** 3 - k ** 2) * (E - B)[:, None]
    for _ in range(60):                                                                                # calm, and nowhere inside the garment
        Q = M.copy(); Q[:, 1:-1] = .5 * M[:, 1:-1] + .25 * (M[:, :-2] + M[:, 2:]); Q[1:-1, 2:-1] = .6 * Q[1:-1, 2:-1] + .2 * (Q[:-2, 2:-1] + Q[2:, 2:-1]); Q[:, 1] = M[:, 1]; n, h = G.at(Q[:, 2:-1]); Q[:, 2:-1] += n * np.maximum(c - h, 0)[..., None]; M = Q
    return M
def along_(M, s):
    """places s metres along each column (m x k) of a grid; past its end the column goes straight on"""
    M = np.concatenate([M, M[:, -1:] + unit(M[:, -1:] - M[:, -3:-2]) * .10], 1); d = np.c_[np.zeros(len(M)), np.cumsum(np.linalg.norm(np.diff(M, axis=1), axis=2), 1)]; return np.stack([np.stack([np.interp(q, e, m[:, j]) for j in range(3)], 1) for q, e, m in zip(s, d, M)]), d[:, -2:-1]
def overfold(F, u, o, roll, tuck):
    """the cloth on its way over the fold: from `tuck` metres down on the inner side up and over"""
    return np.stack([F - o * roll - u * tuck] + [F + roll * (np.sin(t) * u - np.cos(t) * o) for t in np.radians([0, 40, 80, 115, 150])], 1)
FOLD = 6                                                                                               # how many rows overfold() gives
def hemmed(X, o, G, over, thick, at, stitch, half, plain=None, lift=.00045):
    """gives a grid of places (along the fold, from its inner side over the fold and down; the first and the last column are its front edges) a thickness with a round edge, stitches and its shadow on the cloth. o = which way the first row faces, at = where the fold takes the bones' weights from, half = the row where its underside begins, plain = a side column (0 or -1) without stitches"""
    m, k = X.shape[:2]; N = across(X); N = N * np.sign((N[:, FOLD:] * o[:, None]).sum()); rim = np.concatenate([dense(X[0]), dense(X[:, -1]), dense(X[-1])]); e = cKDTree(rim).query(X)[0]; e[0] = e[-1] = e[:, -1] = 0; t = np.clip(e / .0018, 0, 1); puff = (thick / 2 * np.sqrt(t * (2 - t)))[..., None]
    top = sheet(X + N * puff, N); e = e if plain is None else cKDTree(np.concatenate([dense(X[:, -1]), dense(X[-1 - plain])])).query(X)[0]; top["uv"][:, 0] = np.clip(e - stitch[0] + stitch[1], 0, .06).reshape(-1) / .06 if stitch else 1; bot = sheet((X - N * puff)[:, half:], -N[:, half:], ao=-.40)
    i = np.arange(m) * k + k - 1; j = np.arange(m) * (k - half) + k - half - 1; top["N"][i] = bot["N"][j] = unit(top["N"][i] + bot["N"][j])                                                   # the round edge catches the light in one line
    g = np.clip((np.arange(k) - FOLD) / (k - FOLD - 1), 0, 1)[None, :, None]; n, h = G.at(X); A = at[:, None] * (1 - g) + (X - n * h[..., None]) * g; A = beside(A.reshape(-1, 3)).reshape(A.shape); p = glue(top | dict(at=A.reshape(-1, 3)), bot | dict(at=A[:, half:].reshape(-1, 3)))
    # its shadow on the garment: along one front edge, round the point, along the lower edge and back
    L = even(np.concatenate([dense(X[0, FOLD + 2:], .0020), dense(X[:, -1], .0030)[1:], dense(X[-1, FOLD + 2:], .0020)[::-1][1:]]), 2); n, _ = G.at(L); out = unit(np.cross(np.gradient(L, axis=0), n)); out *= np.sign((out * (L - X[:, FOLD + 3].mean(0))).sum()); out = unit(even(out, 3))
    return p | dict(thin=1, edge=L, away=out), shadow(L, out, over, lift=lift)

# ---------- the shirt collar ----------
def leaf(F, u, o, l, w, aside, over, cloth=None, thick=.0032, roll=.0036, tuck=.0045, clear=.0006, rows=8, stiff=.55, at=None, stitch=(.006, .006), top=False):
    """the part of a collar that folds down (see settle() for F, u, o, l, w, aside). over = what it lies on, cloth = the part of that its shadow is laid on (without the strips sewn on it, see put()). tuck = how far it goes down on the inside of the stand,
    stitch = how far from the edge its row of stitches runs, and at which number the garment's own seams are drawn (seam[0] of its row); None = no stitches"""
    G = Ground(over, top=top); M = settle(F, u, o, l, w, aside, G, thick / 2 + clear, roll, stiff); full = along_(M, np.zeros((len(M), 1)))[1]; X, _ = along_(M, np.c_[np.linspace(0, 1, rows) * (full - EDGE[-1]), full - EDGE[-2::-1]])
    return hemmed(np.concatenate([overfold(F, u, o, roll, tuck), X], 1), o, G, cloth or over, thick, F + o * roll if at is None else at, stitch, FOLD + rows // 2)
def columns(gap, n=110, r=.066):
    """the angles of a leaf's columns, from its front edge on the figure's left (gap radians from the middle) round the back to the one on the right"""
    e = EDGE * 1.2 / r; a = np.r_[gap + e[:-1], np.linspace(gap + e[-1], 2 * np.pi - gap - e[-1], n), 2 * np.pi - gap - e[-2::-1]]; return (a + np.pi) % (2 * np.pi) - np.pi, a
def collar(S, over, cloth=None, back=.030, front=.022, fall_=.042, point=.066, gap=.06, spread=.55, lean=.06, thick=.0032, reach=1.35, n=110, open_=0., **more):
    """a shirt collar. back, front = the height of the stand; fall_, point = how far the leaf comes down behind and at its two points; gap = half the opening between its front edges at the fold (radians); spread = how much the front edges turn away from each other (radians), open_ = the same as gap for the stand, on a jacket that is worn open (0 = it is closed all the way round)"""
    a, _ = columns(gap, n); P, o, l = frame(S, a); u = unit(o * lean + [0, 0, 1.]); h = height(a, back, front)[:, None]; k = np.clip((np.abs(a) - gap) / (reach - gap), 0, 1); w = fall_ + (point - fall_) * (1 - k) ** 1.6; F = P + u * (h - thick / 2)
    return stand(S, back, front, lean, thick, open_), *leaf(F, u, o, l, w, np.sign(a) * spread * (1 - ss(0, 1, k)), over, cloth, thick, at=P, **more)

# ---------- lapels ----------
def trim(p, h):
    """a clean cut through a piece: keeps what lies where h, a number for every point, is above 0"""
    h = np.where(np.abs(h) < 3e-4, 0, h); keys = [q for q in ("V", "N", "c", "uv", "ao", "at", "flat") if q in p]; new, T, n = {}, [], len(h); add = lambda a, b: new.setdefault((min(a, b), max(a, b)), n + len(new)); on_ = h[p["T"]] >= 0
    for f in p["T"][on_.any(1) & ~on_.all(1)].tolist():
        q = []
        for a, b in zip(f, f[1:] + f[:1]):
            if h[a] >= 0: q.append(a)
            if h[a] * h[b] < 0: q.append(add(a, b))
        T += [(q[0], q[i], q[i + 1]) for i in range(1, len(q) - 1)]
    T = np.r_[p["T"][on_.all(1)], np.array(T, int).reshape(-1, 3)]; a, b = np.array(list(new), int).reshape(-1, 2).T; w = (h[a] / (h[a] - h[b]))[:, None]; mix = lambda x: np.concatenate([x, x[a] * (1 - (w if x.ndim > 1 else w[:, 0])) + x[b] * (w if x.ndim > 1 else w[:, 0])]); u = np.unique(T); m = np.zeros(n + len(new), int); m[u] = np.arange(len(u))
    q = {k: mix(p[k])[u] for k in keys}; q["N"] = unit(q["N"]); return dict(q, T=m[T])
class Opening:
    """a jacket's open neck: the line its collar and lapels fold over, from the lowest button up along the opening, round the neck and down again. left, right = (x, z) where the lapel on the figure's left and right ends; where the two lines cross, the left one lies over the right one.
    back, side_ = how high the stand is behind and beside the neck, down = how far the collar comes down behind, S = the neck seam, over = the jacket before anything is cut away"""
    def __init__(s, S, over, left=(0, 1.10), right=None, back=.030, side_=.022, down=.044, lean=.08, thick=.0032, roll=.0040, start=1.02, step=.0025):
        right = right or (-left[0], left[1]); s.G = Ground(over); s.over, s.thick, s.roll, s.S = over, thick, roll, S; r = Rays((over["V"], over["T"])); a = np.linspace(start, np.pi, 60); P, o, _ = frame(S, a); ring_ = P + unit(o * lean + [0, 0, 1.]) * (side_ + (back - side_) * ss(start, 2.4, a))[:, None]; line = []
        for q, (x0, low) in ((1, left), (-1, right)):
            top = ring_[0] * [q, 1, 1]; z = np.arange(low, 1.240, step); x = x0 + (top[0] - x0) * (z - low) / (top[2] - low); p, n = onfront(r, x, z, 0); line.append(np.concatenate([p + n * roll * .8, (ring_ * [q, 1, 1])[12 if q > 0 else 12:]]))
        F = dense(np.concatenate([line[0], line[1][::-1][1:]]), step); F[2:-2] = even(F, 50)[2:-2]
        for _ in range(3): n, h = s.G.at(F); F = F + n * (np.maximum(roll * .8 - h, 0) * fall(F[:, 2], 1.240, 1.275))[:, None]; F = even(F, 2)          # clear of the front; round the neck it stands free
        s.F = F; s.s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(F, axis=0), axis=1))]; l = unit(np.gradient(F, axis=0)); n, _ = s.G.at(F); k = ss(1.245, 1.300, F[:, 2])[:, None]; o = unit(n * (1 - k) + way(turn(F)) * k); o = unit(even(o - l * (o * l).sum(1, keepdims=True), 6)); s.o, s.l = o, l; s.u = unit(np.cross(o, l))
        w = .100 + (down + .001 - .100) * ss(1.240, 1.300, F[:, 2]); s.down = down; s.M = settle(F, s.u, o, l, w, 0 * w, s.G, thick / 2 + .0008, roll, .35)
        t = np.arange(0, .1001, .0025); s.grid = along_(s.M, np.tile(t, (len(F), 1)))[0]; s.corner = {}
        s.slope = {q: np.polyfit([low, ring_[0][2]], [x0, q * ring_[0][0]], 1) for q, (x0, low) in ((1, left), (-1, right))}; A, B = s.slope[1], s.slope[-1]; s.low = (B[1] - A[1]) / (A[0] - B[0]); s.over_ = None      # where the two fold lines cross
        if s.low > left[1] + .01: s.over_ = s.height_(s.low, -1); s.steep = np.tan(np.arctan(A[0]) - np.arctan(B[0]))
    def place(s, st):
        """where places (metres along the fold, metres out from it) of the laid-out cloth are"""
        from scipy.ndimage import map_coordinates
        c = np.stack([np.interp(st[..., 0], s.s, np.arange(len(s.s))), st[..., 1] / .0025]); return np.stack([map_coordinates(s.grid[..., j], c, order=3, mode="nearest") for j in range(3)], -1)
    def height_(s, z, side): i = np.arange(len(s.F)); q = i < len(i) // 2 if side > 0 else i >= len(i) // 2; j = i[q][np.argmin(np.abs(s.F[q, 2] - z))]; return s.s[j]      # how far along the fold a height is, on the figure's left (1) or right (-1)
    def outside(s, X, side): k = s.slope[side]; return side * (X[..., 0] - np.polyval(k, X[..., 2])) / np.hypot(k[0], 1)             # metres outside the fold line on the figure's left (1) or right (-1), seen from the front
    def shows(s, X, wide=.012): return wide - np.maximum(s.outside(X, 1), s.outside(X, -1)) - (X[..., 1] > .035)                     # above 0 for what can be seen in the opening, and `wide` metres in under the lapels
    def within(s, X, under=.007):
        """the same for a shirt with its own collar: also what stands up above the fold round the neck, and `under` metres further down inside it"""
        k = s.F[:, 2] > 1.262; a = turn(s.F[k]); i = np.argsort(a); return np.maximum(s.shows(X), X[..., 2] - np.interp(turn(X), a[i], s.F[k][i, 2], period=2 * np.pi) + under - (X[..., 2] < 1.27))
    def cut(s, p, wide=.005):
        """takes the cloth out of the opening; what is left ends `wide` metres outside the fold, under the lapels"""
        V = p["V"]; w = wide * np.clip((V[:, 2] - s.low) / .030, 0, 1); return trim(p, np.where((V[:, 1] < .035) & (V[:, 2] > s.low - .010), np.maximum(s.outside(V, 1), s.outside(V, -1)) - w, 1.))
    def lapel(s, side, top=1.262, wide=.062, belly=1.9, tip=0., n=46, **more):
        """the lapel on the figure's left (1) or right (-1): from its button up to the seam where it meets the collar. top = the height of that seam at the fold, wide = the lapel's width at its upper corner, belly = how round its outer edge is, tip = how far the corner points up (metres)"""
        a, b = (0, s.height_(top, 1)) if side > 0 else (s.s[-1], s.height_(top, -1)); q = np.linspace(0, 1, 200); E = np.c_[a + (b + side * tip - a) * q, .0015 + (wide - .0015) * (1 - (1 - q) ** belly)]; s.corner[side] = (b, E[-1])
        if side < 0 and s.over_ is not None: more = dict(plain=0) | more; a = s.over_ + .0055; k = np.argmax(E[:, 1] - (E[:, 0] - a) * s.steep > 0); E = np.r_[[[a + E[k, 1] / s.steep, E[k, 1]]], E[k:]]                 # what goes in under the other lapel ends along that one's fold
        e = np.linalg.norm(np.diff(E, axis=0), axis=1); e = np.r_[0, np.cumsum(e)]; v = ends(0, 1, n, EDGE * 1.15 / e[-1]); return s.piece(a + (b - a) * v, np.stack([np.interp(v * e[-1], e, E[:, j]) for j in range(2)], 1), **more)
    def collar(s, point=.052, notch=.56, up=.022, n=84, **more):
        """the collar that meets the lapels: point = its width at its two corners, notch = where along the lapel's upper edge the notch begins (0 at the fold, 1 at the lapel's corner), up = how far its corner stands up from the lapel's (metres)"""
        (a, ta), (b, tb) = s.corner[1], s.corner[-1]; v = ends(0, 1, n, EDGE * 1.15 / (b - a)); q = np.clip(np.minimum(v, 1 - v) / .30, 0, 1); out = np.c_[a + up + (b - a - 2 * up) * v, s.down + (point - s.down) * (1 - ss(0, 1, q))]
        return s.piece(a + (b - a) * v, out, first=np.array([a, 0]) * (1 - notch) + ta * notch, last=np.array([b, 0]) * (1 - notch) + tb * notch, **dict(lift=.0007) | more)
    def stand(s):
        """the inside of the collar, from the neck seam up to the fold"""
        k = np.where((s.F[:, 1] > .0) & (s.F[:, 2] > on(s.S, turn(s.F))[:, 2] + .002))[0]; F, o, u = s.F[k], s.o[k], s.u[k]; B = on(s.S, turn(F)); T = F - u * .007 - o * (s.roll - .0010); p = sheet(np.stack([B - [0, 0, .004], B * .55 + T * .45, T], 1), -o[:, None], ao=np.array([.42, .60, .80])); p["at"] = np.repeat(B, 3, 0); return p
    def piece(s, roll_, outer, first=None, last=None, rows=9, tuck=.012, stitch=(.006, .006), **more):
        """a pattern piece of the laid-out cloth. roll_ = metres along the fold for each of its columns, outer = where each column ends (metres along, metres out); first, last = a side edge that is not straight: its corner (a place)"""
        m = len(roll_); outer = np.asarray(outer, float); R = np.c_[roll_, 0 * roll_]; full = np.linalg.norm(outer - R, axis=1)[:, None]; r = np.c_[np.linspace(0, 1, rows) * (1 - EDGE[-1] / full), 1 - EDGE[-2::-1] / full]; r = np.maximum.accumulate(np.clip(r, 0, 1), 1); ST = R[:, None] * (1 - r[..., None]) + outer[:, None] * r[..., None]
        for c, i, d in ((first, 0, np.arange(m)), (last, m - 1, np.arange(m)[::-1])):
            if c is None: continue
            c = np.asarray(c, float); a, b = np.linalg.norm(c - R[i]), np.linalg.norm(outer[i] - c); k = np.argmin(np.abs(r[i] - a / (a + b))); t = np.interp(np.arange(r.shape[1]), [0, k, r.shape[1] - 1], [0, 1, 2]); way_ = np.where(t[:, None] < 1, R[i] * (1 - t[:, None]) + c * t[:, None], c * (2 - t[:, None]) + outer[i] * (t[:, None] - 1)); dist = np.abs(roll_ - roll_[i]); ST += (way_ - ST[i])[None] * (np.clip(1 - dist / .045, 0, 1) ** 2)[:, None, None]
        at = lambda A: np.stack([np.interp(roll_, s.s, A[:, j]) for j in range(3)], 1); F, u, o = at(s.F), unit(at(s.u)), unit(at(s.o)); X = np.concatenate([overfold(F, u, o, s.roll, tuck), s.place(ST)], 1); n, h = s.G.at(F); return hemmed(X, o, s.G, s.over, s.thick, F - n * h[:, None], stitch, FOLD + rows // 2, **more)
def ledge(P, over, side, lift=.0032):
    """the edge of the front that lies over the other one: a step in the cloth along the line P (x, z), from below upwards, with its shadow. side = 1: the upper cloth ends towards the figure's left, -1: towards its right"""
    r = Rays((over["V"], over["T"])); P = np.asarray(P, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, s[-1], int(s[-1] / .004)); P = np.stack([np.interp(t, s, P[:, j]) for j in range(2)], 1); d = unit(np.gradient(P, axis=0)); w = np.c_[d[:, 1], -d[:, 0]] * side
    row = [(-.0140, -.0002, 1.), (-.0100, .25, 1.), (-.0050, .72, 1.), (-.0020, .97, 1.), (-.0006, 1., 1.), (.0004, .70, .95), (.0006, .10, .45), (.0010, .05, .42), (.0030, .05, .60), (.0060, .05, .80), (.0100, .02, 1.)]; X = P[:, None] + w[:, None] * np.array([q[0] for q in row])[None, :, None]; p, n = onfront(r, X[..., 0].ravel(), X[..., 1].ravel(), 0)
    E = edges_of(grid(len(P), len(row))); n = unit(lap(n, E, 1., 8)); p = p + n * np.tile([q[1] * lift if q[1] >= 0 else q[1] for q in row], len(P))[:, None]; return sheet(p.reshape(len(P), len(row), 3), np.array([0, -1., 0]), ao=np.array([q[2] for q in row]))
def ends(a, b, n, near=EDGE * 1.1):
    """n places from a to b, closer together at both ends (they make a round edge)"""
    q = 1 if b > a else -1; return np.r_[a + q * near[:-1], np.linspace(a + q * near[-1], b - q * near[-1], n), b - q * near[-2::-1]]

def plait(sh, top, low, w=.015, lift=.0020, n=90, seam=.006, stitch=.0030):
    """the strip down the front that the buttons sit on: a raised band of the same cloth with a row of stitches along its edges"""
    r = Rays((sh["V"], sh["T"])); u = np.array([-1.02, -1, -.975, -.92, -.80, -.4, 0, .4, .80, .92, .975, 1, 1.02]); z = np.r_[low - .0004, low, low + .0005, low + .0016, low + .004 + (top - low - .004) * np.linspace(0, 1, n) ** .8]; X, Z = np.meshgrid(u * w, z, indexing="ij"); p, m = onfront(r, X, Z, 0); E = edges_of(grid(len(u), len(z))); p, m = lap(p, E, 1., 4), unit(lap(m, E, 1., 10))
    e = np.minimum(w - np.abs(X), Z - low).reshape(-1); t = np.clip(e / .0016, 0, 1); V = p + m * np.where(e < 0, -.0012, lift * np.sqrt(t * (2 - t)))[:, None]; q = sheet(V.reshape(len(u), len(z), 3), np.array([0, -1., 0]), ao=1.); q["uv"][:, 0] = np.clip(e - stitch + seam, 0, .06) / .06; return q | dict(near=1)
