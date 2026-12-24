"""David's sheet of 20 jackets (2026-12-24): the five suit jackets, all cut and sewn in one way. The other kinds are in coats.py. build.py reads PIECES at the end.
- top-openblazer (number 5): hangs open over a white T-shirt, two horn buttons and their holes.
- top-tux (16): a dinner jacket with peaked lapels in silk, one covered button, a white pocket square, over a white shirt with a bow tie; the white cuffs show.
- top-checkblazer (17): hangs open over a black polo neck, in a checked wool (the cloth `suitcheck` in fabric.ts).
- top-dbblazer (18): double-breasted, eight domed brass buttons. The others follow its cut.
- top-schoolblazer (20): white piping along every edge, two brass buttons, over a white shirt with a tie.
- top-velvetblazer (not on the sheet): the same cut in velvet (the cloth `pile` in fabric.ts), one covered button, over a white shirt that is open at the neck.
What has a cloth and a colour of its own (silk, a tie, a polo neck) is a piece that the jacket wears (`with`, see figure.ts): suit-tee, suit-silk, suit-polo, suit-tie.
The figure is a pupil of 8 to 15 (rule 5 in samordning.md): nothing tight, flat chest."""
from functools import lru_cache
from formal import *
from rig import underarm

# ---------- the cut ----------
def tailored(c, close=.0165, slim=.15, pad=.0085):
    """what makes the shell `blazer` (tailor.py: cut in at the waist, fallen with its own folds) a tailored jacket: it is slim beside the chest and at the waist and goes out a little over the hips, its hem runs in one calm line, and the shoulders are padded and end in a corner where the sleeve is set in.
    close = how far the front and the back stand off the figure at the hem, slim = how much of the sleeves' extra room goes, pad = how high the shoulder pads are"""
    v = c.v; z = v[:, 2]; b = ~c.arm; r = v[:, :2] - AXIS; 
    away = ss(.4, 1.3, np.abs(np.arctan2(r[:, 0], -r[:, 1]))); k = .45 * np.maximum(skin(v)[1] - close, 0) * ss(.95, .76, z) * (1 - .6 * away) + .88 * np.maximum(skin(v)[1] - .0105, 0) * np.exp(-((z - .985) / .062) ** 2) - .0085 * ss(.905, .800, z) * away; v[:, :2] -= unit(r) * (np.minimum(k, np.maximum(skin(v)[1] - .0080, 0)) * b)[:, None]
    L = c.rim(HEMSIDE)[0]; q = np.linspace(-np.pi, np.pi, 181)[:-1]; al = np.arctan2(v[L, 0] - AXIS[0], AXIS[1] - v[L, 1]); i = np.argsort(al); R = np.linalg.norm(v[L, :2] - AXIS, axis=1); R = np.interp(q, al[i], R[i], period=2 * np.pi); H = np.interp(q, al[i], v[L, 2][i], period=2 * np.pi); dR = gaussian_filter1d(R, 9, mode="wrap") - R
    r = v[:, :2] - AXIS; ang = np.arctan2(r[:, 0], -r[:, 1]); w = fall(z, .70, .82) * b; v[:, :2] += unit(r) * (np.interp(ang, q, dR, period=2 * np.pi) * w)[:, None]; dz = np.interp(ang, q, H.mean() - H, period=2 * np.pi) * w; v[:, 2] += dz; c.flat[:, 2] += dz
    m = c.arm; g = np.array([1., 1, 1]) * np.c_[np.sign(v[:, 0]), np.ones((len(v), 2))]; X = v * g; s, _, rr = inarm(X); C = armline(s)[0]; o = unit(X - C); v[m] -= (o * (slim * np.maximum(skin(v)[1] - .0065, 0) * ss(-.01, .05, s))[:, None] * g)[m]
    h = armhole(v, None, None); up = pad * np.where(h > .004, fall(h, .010, .092), fall(-h, .000, .030)) * ss(1.16, 1.205, z); v[:, 2] += up; v[:, 0] -= np.sign(v[:, 0]) * .007 * np.exp(-((h + .036) / .016) ** 2) * ss(1.09, 1.14, z); c.v = v; c.smooth_(1); v = c.v; z = v[:, 2]
    h = armhole(v, None, None); n = shellnormals(c); v += n * (.0012 * np.exp(-((h + .007) / .006) ** 2) * ss(1.14, 1.18, z))[:, None]                      # the sleeve's head stands up a little beside its seam
    s = inarm(v * g)[0]; c.v = v; c.smooth_(16, ss(.300, .345, s) * m); v = c.v; X = v * g; s, _, rr = inarm(X); q = np.linspace(.30, .41, 23); at = lambda f, w=.006: np.array([(f[m] * np.exp(-((s[m] - t) / w) ** 2)).sum() / np.exp(-((s[m] - t) / w) ** 2).sum() for t in q]); R = at(rr); to = np.interp(q, [.32, .40], [R[(q > .31) & (q < .33)].mean(), .0415]); v += (unit(X - armline(s)[0]) * (np.interp(s, q, to - R) * ss(.315, .345, s) * m)[:, None]) * g; X = v * g; s = inarm(X)[0]; d = armline(s)[1]; v += (d * (.011 * ss(.12, .38, s) * m)[:, None]) * g; c.v = v; return c          # the sleeves reach the hand
TUBE = lambda s: (np.interp(s, [-.02, .05, .13, .25, .42], [.0600, .0570, .0530, .0490, .0440]), np.interp(s, [.03, .20, .34], [.0135, .0040, .0]))      # an ironed sleeve: its radius, and how far behind the line of the arm its middle lies, s metres down from the shoulder
def pressed(c, crease=.0060):
    """ironed: the front and the back hang without waves, and each sleeve is one straight tube that gets a little narrower down to the hand. The only bend is the one an arm makes: a soft crease in front of the elbow, with a weaker one under it"""
    c.smooth_(45, fall(c.v[:, 2], 1.06, 1.15) * ~c.arm); m = c.arm; g = np.c_[np.sign(c.v[:, 0]), np.ones((len(c.v), 2))][m]; E = edges_of(c.q); body = Rays((c.v * 1., quads2tris(c.v, c.q[~m[c.q].any(1)])))
    open_ = c.v[np.unique(E[m[E[:, 0]] != m[E[:, 1]]])]; far = cKDTree(open_).query(c.v)[0]
    def tube(last=False):
        X = c.v[m] * g; s, th, _ = inarm(X); C, d, o, b = armline(s); R, off = TUBE(s); M = C + b * off[:, None]; D = X - M; D -= d * (D * d).sum(1, keepdims=True); r = np.linalg.norm(D, axis=1); D /= r[:, None]; inner = ss(-.1, .8, -np.cos(th)); w = ss(-.005 + .045 * inner, .065 + .055 * inner, s) * ss(.0, .050, far[m])
        R = np.minimum(R, np.maximum(body.dist(M * g, D * g, 9) - .0035, .030))
        if last: a = np.angle(np.exp(1j * (th - 4.35))); f = lambda at, wide, slant, span: np.exp(-((s - at - slant * a) / wide) ** 2) * fall(np.abs(a), .15, span); R = R + crease * (-f(.212, .0065, .012, 1.35) + .55 * f(.197, .010, .012, 1.35) + .30 * f(.228, .009, .012, 1.2) - .38 * f(.246, .0060, -.010, 1.0))
        c.v[m] = (X + D * ((R - r) * w)[:, None]) * g; return s
    for _ in range(14): s = tube(); k = np.zeros(len(c.v)); k[m] = ss(.035, .10, s); c.smooth_(8, k)
    tube(True); c.smooth_(14, fall(far, .020, .055) * .7); return c
def setin(p, arm):
    """the seam of a set-in sleeve at the end of the shoulder, and on from the armpit the seam of the side panel down to the pocket: uv.y = 0.5 on the line, so that it is drawn with seam=[.., .030]"""
    v = p["V"]; y, z = v[:, 1], v[:, 2]; Z = [.78, .85, .95, 1.05, 1.13]; panel = np.where(y > .045, .117 + .012 * ss(1.02, 1.13, z) - np.abs(v[:, 0]), np.interp(z, Z, [-.050, -.047, -.041, -.038, -.040]) - y); k = ss(1.095, 1.135, z); h = np.where(arm & (z < 1.120), -.03, np.where(arm, 1, k) * armhole(v, None, None) + np.where(arm, 0, 1 - k) * panel); h = lap(np.clip(h, -.05, .05)[:, None], edges_of(p["T"]), ss(1.02, 1.06, z) * fall(z, 1.13, 1.17), 40)[:, 0]; h[np.abs(v[:, 0]) < .09] = .03; p["uv"][:, 1] = np.clip(h + .030, 0, .06) / .06; return p
def pocketflap(sh, x, z, w=.080, h=.036, lift=.0030, off=.0092, cord=False):
    """a pocket set into the cloth with a loose flap: a narrow welt above it, and the flap hangs from there, stands off the cloth at its lower edge (off) and throws its shadow on it. x, z = the middle of the flap. Measured along the cloth, so that it keeps its shape where the jacket goes round to the side. cord = white piping along its sides and its lower edge"""
    r = Rays((sh["V"], sh["T"])); q = np.sign(x); xs = np.linspace(.020, .150, 260); c = onfront(r, q * xs, np.full(260, z), 0)[0]; c = gaussian_filter1d(c, 4, axis=0, mode="nearest"); arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c[:, :2], axis=0), axis=1))]; mid = np.interp(abs(x), xs, arc)
    def lay(U, V): p, n = onfront(r, q * np.interp(mid + U, arc, xs).ravel(), (z + V).ravel(), 0); return p, unit(lap(n, edges_of(grid(*U.shape)), 1., 25))
    near = np.array([0, .0002, .0007, .0015, .0026, .0042]); row = lambda L, k: (lambda m: np.r_[near * m, np.linspace(.0060 * m, L - .0060 * m, k), L - near[::-1] * m])(min(1, L / .016))
    def raised(W, H, up, at=0., c_=0.):
        """a piece W x H that is up(t) metres thick at the height t (0 = its upper edge, 1 = its lower one), with a round edge and, below, round corners (c_ = their radius)"""
        V, S = row(H, 12), row(W, 34) / W * 2 - 1; half = W / 2 - (c_ - np.sqrt(np.maximum(c_ ** 2 - np.maximum(c_ - V, 0) ** 2, 0)) if c_ else 0 * V); U, V = S[:, None] * half[None], np.broadcast_to(V, (len(S), len(V))); p, n = lay(U, V - H / 2 + at); a, b = W / 2 - np.abs(U), V
        e = np.where((a < c_) & (b < c_), c_ - np.hypot(c_ - a, c_ - b), np.minimum(np.minimum(a, b), H - b)).ravel(); t = np.clip(e / .0024, 0, 1); P = p + n * (-.0010 + (up(1 - V.ravel() / H) + .0010) * np.sqrt(np.maximum(t * (2 - t), 0)))[:, None]
        return sheet(P.reshape(*U.shape, 3), np.array([0, -1., 0]), ao=-(1 - .22 * (1 - t)).reshape(U.shape)) | dict(uv=np.c_[np.clip(e, 0, .06) / .06, np.ones(len(e))])
    U, V = np.meshgrid(np.linspace(-w / 2 - .006, w / 2 + .006, 54), np.linspace(-.006, .017, 13), indexing="ij"); p, n = lay(U, -h / 2 - V); k = fall(V, .001, .016) * ss(w / 2 + .006, w / 2 - .006, np.abs(U))
    more = []
    if cord:
        t = np.linspace(0, np.pi / 2, 9); U = np.r_[np.full(7, -w / 2), -w / 2 + .009 * (1 - np.cos(t)), np.linspace(-w / 2 + .012, w / 2 - .012, 30), (w / 2 - .009 * (1 - np.cos(t)))[::-1], np.full(7, w / 2)]; V = np.r_[np.linspace(h - .002, .012, 7), .009 * (1 - np.sin(t)), np.zeros(30), (.009 * (1 - np.sin(t)))[::-1], np.linspace(.012, h - .002, 7)]
        q_, m_ = onfront(r, q * np.interp(mid + U, arc, xs), z + V - h / 2, 0); m_ = unit(even(m_, 20)); more = [piping(q_ + m_ * (lift + (off - lift) * np.clip(1 - V / h, 0, 1) ** 1.3 * .92)[:, None], m_)]
    return more + [raised(w + .005, .0080, lambda t: .0024 + 0 * t, at=h / 2 + .0030), raised(w, h, lambda t: lift + (off - lift) * np.clip(t, 0, 1) ** 1.3, c_=.009), sheet((p + n * .0006).reshape(54, 13, 3), np.array([0, -1., 0]), ao=1 - .62 * k)]
def brass(sh, spots, r=.0092, h=.0052):
    """domed metal buttons with a rim, standing on a shank: they stand well off the cloth, and there is a soft shadow round and below each of them. spots = (x, z) on the front"""
    rr = Rays((sh["V"], sh["T"])); out = []; pr = [(.55, .0002, .45), (.98, .0012, .55), (1.05, .0021, .85), (1.04, .0030, 1.), (.96, .0036, 1.), (.88, .0034, .80), (.81, .0028, .50), (.76, .0031, .62), (.66, .0042, 1.), (.50, .0049, 1.), (.28, .0053, 1.), (.0001, .0055, 1.)]; k = h / .0055; N = 28
    for x, z in spots:
        a = np.arange(8) * np.pi / 4; p, n = onfront(rr, x + r * .7 * np.r_[0, np.cos(a)], z + r * .7 * np.r_[0, np.sin(a)], 0); p, n = p[0], unit(n[np.linalg.norm(p - p[0], axis=1) < 2 * r].mean(0)); u = unit(np.cross(n, [0, 0, 1.])); v = np.cross(n, u); a = np.linspace(0, 2 * np.pi, N, endpoint=False); D = np.cos(a)[:, None] * u + np.sin(a)[:, None] * v
        V = np.stack([p + D * (r * q) + n * (y * k + .0008) for q, y, _ in pr], 1).reshape(-1, 3); lit = .84 + .16 * (np.cos(a) * u[2] + np.sin(a) * v[2]); T = grid(N, len(pr), True); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f @ n).sum() > 0 else T[:, ::-1]; b = piece(V, T, b=1., x=.15, ao=-(lit[:, None] ** (1.6 * np.array([q[0] for q in pr])) * np.array([q[2] for q in pr])).ravel()); out.append(b)
        m = 9; R = np.linspace(.3, 1.75, m); G = (p - np.array([0, 0, r * .28]))[None, None] + D[:, None] * (R[:, None] * r); q, nn = onfront(rr, G[..., 0].ravel(), G[..., 2].ravel(), .0006); far = np.linalg.norm(q - p, axis=1) > r * 3; q[far] = G.reshape(-1, 3)[far]; out.append(sheet(q.reshape(N, m, 3), np.array([0, -1., 0]), closed=True, ao=np.broadcast_to(1 - .58 * fall(R, .85, 1.7), (N, m))))
    return out
def backseam(over, top=1.262, low=.72, vent=.805, n=160):
    """the seam down the middle of a jacket's back: a narrow groove with the cloth a little raised on either side of it, and its shadow. Below `vent` it is open"""
    r = Rays((over["V"], over["T"])); row = [(-.010, .0, 1.), (-.0045, .00030, 1.), (-.0018, .00025, .92), (-.0006, -.00030, .62), (0., -.00045, .55), (.0006, -.00030, .62), (.0018, .00025, .92), (.0045, .00030, 1.), (.010, .0, 1.)]
    Z = np.linspace(low, top, n); X = np.array([q[0] for q in row]); XX, ZZ = np.meshgrid(X, Z, indexing="ij"); o = np.stack([XX.ravel(), np.full(XX.size, .6), ZZ.ravel()], -1); p, nn, ok = r.hit(o, [0, -1., 0])
    t = ss(vent + .012, vent - .012, ZZ); one = np.array([.0004, .0034, .0036, .0034, .0004, -.0004, .0, .0, .0])[:, None]; dark = np.array([1., 1., 1., .85, .38, .42, .62, .85, 1.])[:, None]      # the vent: the one half lies over the other
    lift = np.array([q[1] for q in row])[:, None] * (1 - t) + one * t + .0006; p = p + nn * lift.ravel()[:, None]; return sheet(p.reshape(len(X), n, 3), np.array([0, 1., 0]), ao=np.array([q[2] for q in row])[:, None] * (1 - t) + dark * t)
@lru_cache(None)
def cut_():
    """the jacket that all five are made from, before anything is cut away: its cloth (the threads and the checks run calmly over small unevennesses), the neck seam, the two sleeve ends, and how high its hem is"""
    c = room(calm(loose(Shell("blazer"), least=.013), .388), arm=0, body=.004, elbow=0, cuff=0); c = pressed(tailored(c)); S = toneck(c, neckseam(clear=.0170), clear=.0170); n = shellnormals(c); z = c.v[:, 2]; c.v = c.v + n * (.0035 * fall(z, 1.17, 1.22) * ~c.arm * fall(np.abs(c.v[:, 0]), .10, .15) + .002 * ss(1.05, 1.15, z) * fall(z, 1.20, 1.25) * ~c.arm)[:, None]; c.smooth_(1); c.smooth_(30, underarm(c.v, .012, .050))      # in the armpit no small fold is left that would stand out when the arm is lifted
    s = setin(longat(c, c.p()), c.arm); s["flat"] = s["V"] + lap(s["flat"] - s["V"], edges_of(c.q), 1., 24); return s, S, [c.v[c.rim(side(q))[0]] for q in (1, -1)], c.rim(HEMSIDE)[0]
def sewnon(s, *ps):
    """what is sewn on goes with the bones of the cloth right under it"""
    k = cKDTree(s["V"]); return [p if "at" in p else p | dict(at=p["V"] + (s["at"] - s["V"])[k.query(p["V"])[1]]) for p in ps]
THICK = .0058      # how thick the turned edges of the jackets look: two layers of wool with an interlining
def sleeveend(w, q, h=.010):
    """the end of a sleeve: cut straight, open round the wrist, and as thick as the jacket's other edges. Its inside can be seen a little way up"""
    t = THICK; up = FORE * [q, 1, 1]; P = turned(around(w, 80, 8), up); c = armline(inarm(P * [q, 1, 1])[0].mean()[None])[0][0] * [q, 1, 1]; r = P - c; r = unit(r - np.outer(r @ up, up))
    prof = [(1.3, -.0010, 1), (1.1, .0002, 1), (.5, .0005, 1), (.12, .0005, 1), (.0, .0002, 1), (-.09, -t * .20, 1), (-.13, -t * .5, .9), (-.09, -t * .8, .7), (.0, -t * .97, .55), (.5, -t, .40), (1.6, -t, .26), (3.0, -t, .15)]; A = np.array([a[:2] for a in prof]); G = P[:, None] + up * (A[:, :1] * h)[None] + r[:, None] * A[None, :, 1:]
    d = np.gradient(A * [h, 1], axis=0); D = r[:, None] * d[None, :, :1] - up * d[None, :, 1:]; D = -unit(D); f = sheet(G, D, closed=True, ao=np.array([a[2] if a[2] == 1 else -a[2] for a in prof])); f["N"] = D.reshape(-1, 3); return f
def sleeveends(s, wr, knob, n=3):
    """the turned hem of the sleeves and the buttons beside it. knob(cloth, spots) makes them"""
    cf = [sleeveend(w, q) for w, q in zip(wr, (1, -1))]; return [*cf, *[b for w, q, f in zip(wr, (1, -1), cf) for b in knob(glue(s, f), [(w[:, 0].mean() + q * (.012 - .002 * k), w[:, 2].mean() + .025 + k * .0125) for k in range(n)])]]
small = lambda sh, spots: brass(sh, spots, r=.0043, h=.0030)
def horn(sh, spots, r=.0072):
    """flat buttons with four holes in the second colour"""
    return [b for x, z in spots for b in buttons(sh, [z], (x,), r=r, tone=1)]
def lapels(O, low, **more):
    """the two lapels. At their lower ends they are pressed flat, so that they go over into the front edges"""
    out = []
    for q in (-1, 1):
        a, b = O.lapel(q, **more)
        n, h = O.G.at(a["V"]); a["V"] = a["V"] - n * ((h - np.clip(h, -.0030, .0014)) * fall(a["V"][:, 2], low + .002, low + .026) ** .7)[:, None]
        z = b["V"][:, 2]; b["V"] = b["V"] + b["N"] * (.0007 - .0035 * fall(z, low + .026, low + .046))[:, None]; b["ao"] = b["ao"] + (1 - b["ao"]) * fall(z, low + .030, low + .070); out.append((a, b))      # what lies flat throws no shadow
    return out
def flat(ps): return [q for p in ps for q in p]
def dress(O, low, *parts):
    """the opening's collar and lapels, with everything else"""
    return put(O.stand(), *flat(lapels(O, low, wide=.060)), *O.collar(point=.040, up=.019), *parts)

# ---------- the front edges ----------
def denser(p, near, least, it=2):
    """splits the triangles of a piece where near(places) is true until their sides are short: an edge that is cut there gets a clean line"""
    p = dict(p); keys = [k for k in ("V", "N", "c", "uv", "ao", "at", "flat") if k in p]
    for _ in range(it):
        T = p["T"]; V = p["V"]; w = near(V); S = np.sort(np.stack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1), 2); E, i = np.unique(S.reshape(-1, 2), axis=0, return_inverse=True); long_ = (w[E[:, 0]] | w[E[:, 1]]) & (np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1) > least); new = np.where(long_, len(V) + np.cumsum(long_) - 1, -1); M = new[i.reshape(-1)].reshape(-1, 3); k = (M >= 0).sum(1); out = [T[k == 0]]
        for r in range(3):
            a, b, c = T[:, r], T[:, (r + 1) % 3], T[:, (r + 2) % 3]; x, y, z = M[:, r], M[:, (r + 1) % 3], M[:, (r + 2) % 3]; f = (k == 1) & (x >= 0); out += [np.c_[a, x, c][f], np.c_[x, b, c][f]]; f = (k == 2) & (x < 0); out += [np.c_[y, c, z][f], np.c_[a, b, y][f], np.c_[a, y, z][f]]
        f = k == 3; out += [np.c_[T[f, 0], M[f, 0], M[f, 2]], np.c_[M[f, 0], T[f, 1], M[f, 1]], np.c_[M[f, 2], M[f, 1], T[f, 2]], M[f]]; E = E[long_]
        for q in keys: p[q] = np.r_[p[q], p[q][E].mean(1)]
        p["N"] = unit(p["N"]); p["T"] = np.concatenate(out)
    return p
class Fronts:
    """the two front edges: under its lapel each goes straight down from (x, low) to z1 and then in a round curve out to the hem, `away` metres further out. x > 0: the jacket hangs open; x < 0: its left front lies over the right one, and below the lowest button they part"""
    def __init__(s, O, low, z1, away, hem):
        s.x, s.low = O.slope[1] @ [low, 1], low; s.in_ = s.x - .0040; f = np.linspace(0, np.pi / 2, 90); up = np.arange(low, 1.34, .002); s.fold = np.c_[np.polyval(O.slope[1], up) + (s.in_ - s.x) * fall(up, low + .004, low + .028) + .005 * np.clip((up - max(low, O.low)) / .03, 0, 1), up][::-1]
        z = np.linspace(low, z1, 40, endpoint=False); s.line = np.r_[np.c_[np.full(40, s.in_), z], np.c_[s.in_ + away * (1 - np.cos(f)), z1 - (z1 - hem + .003) * np.sin(f)]]; s.P = dense(np.c_[np.r_[s.fold, s.line], np.zeros(len(s.fold) + len(s.line))], .0008)[:, :2]; t = unit(np.gradient(s.P, axis=0)); s.n = np.c_[-t[:, 1], t[:, 0]]; s.tree = cKDTree(s.P)
    def off(s, V, q):
        """metres outside the edge on the figure's left (1) or right (-1), seen from the front"""
        X = np.c_[V[:, 0] * q, V[:, 2]]; d, i = s.tree.query(X); return ((X - s.P[i]) * s.n[i]).sum(1)
    def keep(s, V): return np.where(V[:, 1] < .035, np.maximum(s.off(V, 1), s.off(V, -1)), 1.)
    def shows(s, V, wide=.045): return np.where(V[:, 1] < .035, wide - s.keep(V), -1.)
    def cut(s, p):
        """the cloth without what lies between the front edges, with the row of stitches along them"""
        near = lambda V: (V[:, 1] < .035) & (V[:, 2] < s.low + .02) & (np.abs(s.keep(V)) < .012); p = denser(p, near, .0034); d = s.keep(p["V"]); f = (p["V"][:, 1] < .035) & (p["V"][:, 2] < s.low + .004); p["uv"][:, 0] = np.where(f & (s.x > 0), np.minimum(p["uv"][:, 0], np.clip(d, 0, .06) / .06), p["uv"][:, 0])
        if s.x < 0: l = np.where(p["V"][:, 2] < s.line[:, 1].max(), s.off(p["V"], 1), 9); r = s.off(p["V"], -1); d = np.where(l >= -.0002, l, r); p["uv"][:, 0] = np.where(f, np.minimum(p["uv"][:, 0], np.clip(d, 0, .06) / .06), p["uv"][:, 0])
        return trim(p, d if s.x > 0 else s.keep(p["V"]))
    def ledge(s, over, lift=.0036):
        """where the left front lies over the right one, down to where they part"""
        k = s.line[:, 0] <= 0; return ledge(s.line[k][::-1], over, -1, lift)
def rim(p, keep):
    """the open edge of a piece where keep(places) is true: its points in order, one list for each stretch, with the cloth on their left"""
    T = p["T"]; E = np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]; key = E[:, 0].astype(np.int64) * len(p["V"]) + E[:, 1]; E = E[~np.isin(key, E[:, 1].astype(np.int64) * len(p["V"]) + E[:, 0])]; k = keep(p["V"]); nxt = {a: b for a, b in E[k[E].all(1)].tolist()}; first = [a for a in nxt if a not in set(nxt.values())]; out = []
    while nxt:
        a = first.pop() if first else next(iter(nxt)); L = [a]
        while a in nxt: a = nxt.pop(a); L.append(a)
        out.append(np.array(L))
    return sorted((l for l in out if len(l) > 8), key=len, reverse=True)
def turnedin(p, keep, deep=.040, thick=None, low=None):
    """the inside of every open edge where keep(places) is true: the cloth is turned in, so that the edge is round and as thick as cloth that is folded, and `deep` metres of its inside can be seen. Gives the pieces and the lines of the edges"""
    V, N, T = p["V"], p["N"], p["T"]; thick = (thick or THICK) * (1 - .5 * ss(low - .035, low, V[:, 2]) * (V[:, 1] < .03) if low else np.ones(len(V))); Ls = rim(p, keep); on_ = np.concatenate(Ls); d = cKDTree(V[on_]).query(V)[0]; t = T[(d[T] < deep).all(1)]; u = np.unique(np.r_[t.ravel(), on_]); m = -np.ones(len(V), int); m[u] = np.arange(len(u)); get = lambda i: {k: p[k][i] for k in ("uv", "at", "flat") if k in p}
    X = V[u] - N[u] * (thick[u] * (.60 + .40 * ss(0, .005, d[u])))[:, None]; out = [piece(X, m[t][:, ::-1], N=-N[u], ao=-(.60 - .34 * ss(0, deep, d[u])), x=p["c"][u, 2]) | get(u) | dict(uv=np.ones((len(u), 2)))]; lines = []
    for L in Ls:
        closed = L[0] == L[-1]; A, n = V[L], N[L]; g = np.gradient(A, axis=0)
        if closed: g[0] = g[-1] = A[1] - A[-2]
        o = even(unit(np.cross(unit(g), n)), 2); o = unit(o); w = np.array([[1., 0], [.80, .62], [0, 1.], [-.80, .62]]); off_ = np.array([[0, 0], [-.14, .0009], [-.34, .0012], [-.60, 0]]); m_ = len(w); G = A[:, None] + n[:, None] * (off_[:, 0] * thick[L][:, None])[..., None] + o[:, None] * off_[:, 1][None, :, None]; q = sheet(G, n[:, None] * (w[:, 0] * [1, 1, 0, 0] + [0, 0, 0, -1])[None, :, None] + o[:, None] * w[:, 1][None, :, None], ao=np.array([1., 1., .85, .62])); q["N"] = unit(n[:, None] * w[:, 0][None, :, None] + o[:, None] * w[:, 1][None, :, None]).reshape(-1, 3)
        i = np.repeat(L, m_); out.append(q | {k: p[k][i] for k in ("at", "flat") if k in p}); lines.append((A, n, o, closed))
    return out, lines
def piping(P, N, r=.0027, high=.0030, closed=False, seg=10):
    """a white cord along the line P. N = which way is out from the cloth"""
    P = np.asarray(P, float); g = np.gradient(P, axis=0)
    if closed: g[0] = g[-1] = P[1] - P[-2]
    g = unit(g); a = unit(np.cross(g, N)); b = np.cross(a, g); q = np.linspace(0, 2 * np.pi, seg, endpoint=False); D = a[:, None] * (np.cos(q) * r)[None, :, None] + b[:, None] * (np.sin(q) * high)[None, :, None]; n = unit(a[:, None] * (np.cos(q) / r)[None, :, None] + b[:, None] * (np.sin(q) / high)[None, :, None]); V = (P[:, None] + D).reshape(-1, 3); m = len(P)
    I = np.arange(m * seg).reshape(m, seg); J = np.roll(I, -1, 1); T = np.r_[np.c_[I[:-1].ravel(), J[:-1].ravel(), J[1:].ravel()], np.c_[I[:-1].ravel(), J[1:].ravel(), I[1:].ravel()]]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f * n.reshape(-1, 3)[T[:, 0]]).sum() > 0 else T[:, ::-1]
    if not closed: V = np.r_[V, P[:1] - g[:1] * r * .6, P[-1:] + g[-1:] * r * .6]; T = np.r_[T, np.c_[np.full(seg, m * seg), J[0], I[0]], np.c_[np.full(seg, m * seg + 1), I[-1], J[-1]]]; n = np.r_[n.reshape(-1, 3), -g[:1], g[-1:]]
    return piece(V, T, c=1., uv=np.ones((len(V), 2)), N=n.reshape(-1, 3), ao=1.72)

# ---------- what is worn under it ----------
def tucked(ps, s, gap=.0070):
    """the pieces of a shirt, all moved in by as much as its cloth has to go to lie `gap` metres inside the jacket s, below the open neck"""
    t, _ = shirtbody(); G = Ground(s, .30); n, h = G.at(t.v); m = np.minimum(np.maximum(h + gap, 0) * ~t.arm, np.maximum(skin(t.v)[1] - .0025, 0)) * fall(t.v[:, 2], 1.06, 1.16); m = lap(np.maximum(m, lap(m[:, None], edges_of(t.q), 1., 5)[:, 0])[:, None], edges_of(t.q), 1., 3); D = -n * m; k = cKDTree(t.v); out = []
    for p in ps: d, i = k.query(p["V"], k=4); w = 1 / (d + 1e-4) ** 2; w /= w.sum(1)[:, None]; out.append(p | dict(V=p["V"] + (D[i] * w[..., None]).sum(1)))
    return out
def under(O, s, cuffs=None, tie=False):
    """the white shirt in the opening (formal.py); with cuffs = the jacket's sleeve ends its own cuffs show a centimetre below them; tie = its buttons lie under a tie"""
    ps = undershirt(O); return tucked([p for p in ps if np.ptp(p["V"][:, 2]) > .015] if tie else ps, s, .0125 if tie else .0070) + ([showing(w, q) for w, q in zip(cuffs, (1, -1))] if cuffs else [])
def showing(w, q, h=.0105, light_=True, ribs=False):
    """the end of a shirt's sleeve below the jacket's, on the side q"""
    prof = [(1.4, -.0076), (.2, -.0072), (-.55, -.0070), (-.90, -.0074), (-1., -.0084), (-.92, -.0096), (-.2, -.0102), (1., -.0104)]; p = band(w, FORE * [q, 1, 1], h, out=0, n=72, prof=prof, col=(0, 1. if light_ else 0)); p["c"][:, 2] = 1. if ribs else 0; p["uv"] = p["uv"] if ribs else np.ones_like(p["uv"]); return p
def fitted(c, s, gap=.0065, least=.0030):
    """draws a garment in until it lies at least `gap` metres inside the jacket s everywhere, but not closer than `least` to the body"""
    G = Ground(s, .30); E = edges_of(c.q)
    for _ in range(4): n, h = G.at(c.v); m = np.minimum(np.maximum(h + gap, 0) * ~c.arm, np.maximum(skin(c.v)[1] - least, 0)); m = np.maximum(m, lap(m[:, None], E, 1., 6)[:, 0]); c.v = c.v - n * m[:, None]
    c.smooth_(4, fall(c.v[:, 2], 1.20, 1.24) * ~c.arm); return c
def folds(c, deep=.0062, seed=0.):
    """soft folds that run down from the chest, deeper towards the hem: a thin garment that is worn loose under a jacket"""
    x, z = c.v[:, 0], c.v[:, 2]; u = x + .22 * (z - .95) * np.sin(3. * x / .1 + 1. + seed) + .010 * np.sin(z / .045 + seed); w = .62 * (.5 + .5 * np.sin(u / .052 * 2 * np.pi + seed)) ** 1.6 + .38 * (.5 + .5 * np.sin(u / .031 * 2 * np.pi + 2. * z / .1 + 1.7 * seed)); d = deep * w * (.55 + .45 * fall(z, .84, 1.08)) * fall(z, 1.10, 1.20) * ~c.arm
    c.v = c.v - shellnormals(c) * np.minimum(d, np.maximum(skin(c.v)[1] - .0025, 0))[:, None]; return c
def suit_tee():
    """a white T-shirt with a round neck, worn loose over the trousers"""
    s, O, F, *_ = opened(.040, **HANG); shows = F.shows; c = folds(fitted(calm(loose(Shell("longtee")), .392), s), seed=.6); S = toneck(c, neckseam(1.250, 1.289, 1.297, .011)); p = c.p(); q = trim(p, shows(p["V"])); inn = turnedin(q, lambda V: V[:, 2] < .80, .03, .0024)[0]; return glue(q, *inn, crewneck(p))

# ---------- the five ----------
HANG = dict(low=.962, z1=.765, away=.050); CLOSED = dict(low=.950, z1=.872, away=.092)
@lru_cache(None)
def opened(x, low, z1, away, stand=.027):
    """the jacket cut open: cloth, opening, front edges, the inside of its edges and their lines"""
    s, S, wr, hem = cut_(); O = Opening(S, s, left=(x, low), back=stand, side_=.019, down=.040, thick=.0046); F = Fronts(O, low, z1, away, s["V"][hem][:, 2].mean()); body = F.cut(s); inn, lines = turnedin(body, lambda V: (V[:, 2] < low + .006) & (np.abs(V[:, 0]) < .22), (.085 if x > 0 else .040), low=low); return s, O, F, wr, body, inn, lines
def pockets(s, **k): return [p for q in (1, -1) for p in pocketflap(s, q * .097, .850, w=.086, **k)]
def tab(s, x, z, w, h, tilt=0., lift=.0030, k=13, **more):
    """a small flat piece on the cloth, w x h, with clean edges; tilt = how much its line rises outwards"""
    e = np.array([0, .00025, .0007, .0014]); row = lambda L, k: (lambda m: np.r_[e * m, np.linspace(.0020 * m, L - .0020 * m, k), L - e[::-1] * m])(min(1, L / .005)); a, b = row(w, k), row(h, 5); U, V = np.meshgrid(a, b, indexing="ij"); r = Rays((s["V"], s["T"])); q = np.sign(x); u, v = U - w / 2, V - h / 2
    p, n = onfront(r, x + q * (u - tilt * v), z + v + tilt * u, 0); n = unit(lap(n, edges_of(grid(*U.shape)), 1., 25)); d = np.minimum(np.minimum(U, w - U), np.minimum(V, h - V)).ravel(); t = np.clip(d / .0014, 0, 1); P = p + n * (-.0008 + (lift + .0008) * np.sqrt(t * (2 - t)))[:, None]; return sheet(P.reshape(*U.shape, 3), np.array([0, -1., 0]), ao=-(1 - .25 * (1 - t)).reshape(U.shape), **more)
def holes(s, x, zs, w=.016):
    """buttonholes: a short, dark slit with stitches round it"""
    return [q for z in zs for q in (tab(s, x, z, w, .0042, lift=.0011) | {}, tab(s, x, z, w - .003, .0014, lift=.0016) | dict(ao=np.full(21 * 13, -.30)))]
def top_openblazer():
    """number 5: hangs open over a white T-shirt"""
    s, O, F, wr, body, inn, _ = opened(.040, **HANG); lo = s["V"][:, 2].min(); X = [(-.053, .952), (-.053, .868)]
    return dress(O, HANG["low"], body, *inn, backseam(s, low=lo + .004), *sewnon(s, *sleeveends(s, wr, lambda sh, p: horn(sh, p, .0044), 2), *horn(s, X), *holes(s, .051, [.952, .868]), *pockets(s)))
def top_checkblazer():
    """number 17: hangs open over a black polo neck (suit-polo), in checked wool"""
    s, O, F, wr, body, inn, _ = opened(.036, **HANG); lo = s["V"][:, 2].min(); X = [(-.049, .952), (-.049, .868)]
    return dress(O, HANG["low"], body, *inn, backseam(s, low=lo + .004), *sewnon(s, *sleeveends(s, wr, lambda sh, p: horn(sh, p, .0044), 2), *horn(s, X), *holes(s, .047, [.952, .868]), *pockets(s)))
def suit_polo():
    """the polo neck under it: fine knit with a high neck folded once, a ribbed hem and the ends of its sleeves"""
    s, O, F, wr, body, *_ = opened(.036, **HANG); c = folds(fitted(calm(loose(Shell("longtee")), .392), s, .0085), .0052, 2.); S = toneck(c); p = c.p(); p["uv"][:] = 1.; hem = band(c.v[c.rim(HEMSIDE)[0]], [0, 0, 1], .040, out=-.0005, tight=.965, prof=CUFF); g = glue(*[trim(q, F.shows(q["V"])) for q in (p, hem)])
    return glue(g, *rollneck(S, p, back=.046, front=.040, thick=.0036), *[showing(w, q, .008, False, True) for w, q in zip(wr, (1, -1))])
def top_tux():
    """number 16: a dinner jacket. Its silk (lapels, bow tie, covered button) is suit-silk"""
    s, O, F, wr, body, inn, _ = opened(-.010, **CLOSED); lo = s["V"][:, 2].min(); silk = peaks(O)
    square = tab(s, .097, 1.096, .036, .0105, .14, .0030, c=1.); fold_ = tab(s, .097, 1.0885, .042, .0095, .14, .0036)
    return put(O.stand(), body, *inn, F.ledge(s), *[q[1] for q in silk], *O.collar(point=.040, up=.016), backseam(s, low=lo + .004), *sewnon(s, *sleeveends(s, wr, small), *pockets(s), square, fold_, covered(s)[1]), *under(O, s, wr))
def peaks(O): return lapels(O, CLOSED["low"], wide=.058, tip=.017, belly=1.7)
def covered(s): return brass(s, [(.004, CLOSED["low"] - .012)], r=.0092, h=.0042)
def suit_silk():
    s, O, F, wr, *_ = opened(-.010, **CLOSED); knob = covered(s)[0]; knob["c"][:] = [0, 0, .15]
    return put(bowtie(O), *sewnon(s, knob), *[q[0] for q in peaks(O)])
@lru_cache(None)
def shirtfront():
    """the shirt with its strip and collar, for what is tied round it"""
    s, strip, _, S = shirt(pocket=False); j, *_ = cut_(); g = glue(*tucked([s, strip, *shirtcollar(S, glue(s, strip), s, roll=.0028)[:2]], j)); return g["V"], g["T"]
def bowtie(O, z=1.244, wide=.050, tall=.0245):
    """a bow tie: two wings that are narrow at the knot and wide at their ends, with folds that run out from the knot"""
    r = Rays(shirtfront()); u = np.linspace(-1, 1, 61); y = np.array([onfront(r, np.full(5, x * wide), z + np.linspace(-.012, .012, 5), 0)[0][:, 1].min() for x in u]); y = np.minimum(y, y[30] + .012 * np.abs(u) ** 1.5); y = gaussian_filter1d((y + y[::-1]) / 2, 4) - .0042; a = np.abs(u); H = .0078 + (tall - .0078) * ss(.05, 1.02, a) ** .85; out = []
    e = np.clip((1 - a) / .06, 0, 1); round_ = np.sqrt(np.maximum(e * (2 - e), 0)); m = 27; v = np.linspace(-1, 1, m); ed = np.sqrt(np.maximum(1 - np.abs(v) ** 5, 0)); U, W = np.meshgrid(u, v, indexing="ij"); A = np.abs(U); pleat = np.cos(W * np.pi * 3.1 + .5 * np.sign(U)) * .0014 * fall(A, .25, 1.) * ss(.06, .22, A); puff = .0062 * np.sin(np.pi * np.clip(A * .80 + .14, 0, 1)) + .0016
    for k in (1, -1): Y = y[:, None] - k * (puff * (.35 + .65 * ed[None]) * ed[None] * (.25 + .75 * round_[:, None]) + (pleat if k > 0 else 0) * ed[None]); G = np.stack([U * wide * (1 + .03 * (1 - W ** 2)), Y, z + W * H[:, None] + .0008 * np.sin(5 * U)], -1); out.append(sheet(G, np.array([0, -k, 0]), ao=1.))
    n = 24; q = np.linspace(0, 2 * np.pi, n, endpoint=False); t = np.linspace(-1, 1, 9); sq = lambda c, p: np.sign(c) * np.abs(c) ** p; R = np.stack([np.stack([.0098 * (1 - .10 * np.cos(np.pi * h)) * sq(np.cos(q), .7), y[30] - .0030 + .0088 * sq(np.sin(q), .8) * (1 - .25 * abs(h) ** 4), np.full(n, z + .0125 * np.sign(h) * abs(h) ** .8)], 1) for h in t], 1); out.append(sheet(R, unit(R - np.array([0, y[30] - .003, z])), closed=True, ao=1.))
    return glue(*out)
def top_schoolblazer():
    """number 20: a school blazer with white piping along all its edges. Its tie is suit-tie"""
    s, O, F, wr, body, inn, lines = opened(-.010, **CLOSED); lo = s["V"][:, 2].min(); L = lapels(O, CLOSED["low"], wide=.058); col = O.collar(point=.040, up=.019); cords = []
    for q, (lf, _) in zip((-1, 1), L): cords.append(corded(O, lf, q))
    cords += corded(O, col[0], 0); G = Ground(s)
    A, n, o, _ = max(lines, key=lambda q: len(q[0])); i = np.argmax(A[:, 2] * (A[:, 1] < 0)); A, n, o = (np.r_[X[i:-1], X[:i + 1]] for X in (A, n, o)); P = A - n * .0014 - o * .0012; t = F.line[F.line[:, 0] <= 0]; p, m = onfront(Rays((s["V"], s["T"])), t[:, 0], t[:, 1], .0030); m = unit(gaussian_filter1d(m, 3, axis=0, mode="nearest"))
    if P[8, 0] < 0: P, n = P[::-1], n[::-1]
    P, n = np.r_[cords[1]["V"][:10].mean(0)[None], p[1:-2], P[2:]], np.r_[m[:-2], n[2:]]; k = line_(P, .0035); P, n = P[k], n[k]; P = even(P, 3); front = piping(P, unit(even(n, 4)))
    ends_ = [piping(np.r_[w, w[:1]], unit(np.r_[w, w[:1]] - w.mean(0)), closed=True) for w in (around(w, 90, 4) + .0 for w in wr)]
    welt_ = tab(s, .097, 1.092, .046, .0125, .10, .0030, c=1.); mid = tab(s, .097, 1.092, .0395, .0062, .10, .0040)
    return put(O.stand(), body, *inn, F.ledge(s), *L[0], *L[1], *col, *cords, backseam(s, low=lo + .004), *sewnon(s, front, *ends_, *sleeveends(s, wr, small, 2), *brass(s, [(.006, .938), (.004, .868)], r=.0088, h=.0050), *pockets(s, cord=True), welt_, mid), *under(O, s, tie=True))
def line_(P, step):
    """which points of a line to keep so that they lie at least `step` apart"""
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return np.unique(np.searchsorted(d, np.arange(0, d[-1], step)).clip(0, len(P) - 1))
def corded(O, lf, side_):
    """white piping along the outer edge of a lapel (side_ = 1 or -1) or of the collar (0), up to the notch between them"""
    E, A = lf["edge"], lf["away"]; N, h = O.G.at(E); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(E, axis=0), axis=1))]; W = np.linalg.norm(O.corner[1][1] - np.array([O.corner[1][0], 0])) * .56; far = lambda q: np.linalg.norm(E - O.place(np.array([[O.corner[q][0], 0.]])), axis=1); make = lambda k: (lambda i: piping(even((E - A * .0010 + N * .0006)[k][i], 2), N[k][i]) | {})(line_(E[k], .0030)); at = lambda p: p | dict(at=beside(p["V"] - O.G.at(p["V"])[0] * O.G.at(p["V"])[1][:, None]))
    if side_: k = far(side_) > W; k &= (O.outside(E, 1) < .0020) if side_ < 0 else True; return at(make(k))
    return [at(make((far(1) > W) & (far(-1) > W)))]
def suit_tie():
    """a tie: a knot that is narrower below, and the blade that comes out from under it with a small dent, widens downwards and goes in under the jacket"""
    s, *_ = opened(-.010, **CLOSED); r, j = Rays(shirtfront()), Rays((s["V"], s["T"])); top, end = 1.268, .945; z = np.linspace(1.240, end, 60); w = np.interp(z, [end, 1.00, 1.215, 1.240], [.0290, .0280, .0150, .0125]); v = np.linspace(-1, 1, 15); Z, W = np.meshgrid(z, v, indexing="ij"); y = onfront(r, np.zeros(60), z, 0)[0][:, 1]; y = gaussian_filter1d(minimum_filter1d(y, 5), 5, mode="nearest") - .0046
    dent = .0032 * ss(1.12, 1.215, z)[:, None] * np.exp(-(W / .33) ** 2); X = W * w[:, None]; Y = y[:, None] + W ** 2 * .0012; J = onfront(j, X, Z, 0)[0][:, 1].reshape(X.shape); push = np.maximum(J + .0075 - Y, 0) * fall(Z, 1.02, 1.07); Y = Y + gaussian_filter1d(push.max(1), 2, mode="nearest")[:, None]; out = []
    for k in (1, 0): h = np.sqrt(np.maximum(1 - np.abs(W) ** 6, 0)); out.append(sheet(np.stack([X, Y - k * (h * (.0034 + .0012 * (1 - W ** 2)) - dent * h), Z], -1), np.array([0, -1. if k else 1., 0]), ao=1.))
    q = np.linspace(0, 2 * np.pi, 28, endpoint=False); t = np.linspace(0, 1, 12); sq = lambda c, p: np.sign(c) * np.abs(c) ** p; ky = onfront(r, np.zeros(1), np.array([1.245]), 0)[0][0, 1] - .0030; R = []
    for a in t: f = np.sqrt(max(1 - max(abs(a * 2 - 1) - .72, 0) ** 2 / .0784, .0)) * .9 + .1; hw = np.interp(a, [0, .15, 1], [.0205, .0212, .0140]); R.append(np.stack([hw * f * sq(np.cos(q), .72) + .0006 * np.sin(6 * a), ky + .0090 * f * sq(np.sin(q), .8) + .002 * a, np.full(28, top - .002 - .038 * a) + .0012 * np.cos(q)], 1))
    R = np.stack(R, 1); out.append(sheet(R, unit(R - np.array([0, ky, top - .021])), closed=True, ao=1.)); return glue(*out)
def top_dbblazer():
    """number 18: notched lapels, the left front over the right, eight domed brass buttons in two rows that come closer together downwards, pockets with loose flaps and buttons at the cuff,
    tailored: padded shoulders, slim sleeves, taken in at the waist, with a seam down the back, over a white shirt"""
    x, low = .046, .924; s, S, wr, hem = cut_(); O = Opening(S, s, left=(-x, low), back=.027, side_=.019, down=.040, thick=.0046); lo = s["V"][hem][:, 2].mean()
    return put(O.stand(), *O.lapel(-1, wide=.060), *O.lapel(1, wide=.060), *O.collar(point=.040, up=.019), O.cut(s), lining(s, hem, .026, THICK * .9), ledge([(-x, lo + .020), (-x, low)], s, -1, .0036), backseam(s, low=lo + .004), *sewnon(s, *sleeveends(s, wr, small), *brass(s, [(q * w, z) for w, z in ((.076, 1.012), (.058, .958), (.035, .903), (.035, .850)) for q in (1, -1)]), *pockets(s)), *undershirt(O))

def top_velvetblazer():
    """a velvet jacket in the same ironed cut, not from the sheet: closed with one covered button, notched lapels, a chest pocket, over a white shirt that is open at the neck"""
    s, O, F, wr, body, inn, _ = opened(-.010, **CLOSED); lo = s["V"][:, 2].min()
    return dress(O, CLOSED["low"], body, *inn, F.ledge(s), backseam(s, low=lo + .004), *sewnon(s, *sleeveends(s, wr, small), *pockets(s), tab(s, .097, 1.092, .046, .0125, .10, .0030), *covered(s)), *under(O, s))

HIDES = ["upper", "fore", "yoke"]; ROW = dict(stuff="worsted", worn=1., seam=[.006, .030], hang=.10, knobs=1, pit=1, over=[.706, .007])
PIECES = [
    ("top-dbblazer", top_dbblazer, "cloth", HIDES, ROW),
    ("top-openblazer", top_openblazer, "cloth", HIDES, ROW | {"with": [["suit-tee", "cloth", "chalk"]]}), ("suit-tee", suit_tee, "cloth", [], dict(stuff="jersey", seam=[.012, 0])),
    ("top-tux", top_tux, "cloth", HIDES, ROW | {"with": [["suit-silk", "cloth", ""]]}), ("suit-silk", suit_silk, "cloth", [], dict(stuff="silk", knobs=1)),
    ("top-checkblazer", top_checkblazer, "cloth", HIDES, ROW | {"stuff": "suitcheck", "with": [["suit-polo", "cloth", "soot"]]}), ("suit-polo", suit_polo, "cloth", [], dict(stuff="merino")),
    ("top-schoolblazer", top_schoolblazer, "cloth", HIDES, ROW | {"with": [["suit-tie", "cloth", "midnight"]]}), ("suit-tie", suit_tie, "cloth", [], dict(stuff="silk")),
    ("top-velvetblazer", top_velvetblazer, "cloth", HIDES, ROW | {"stuff": "pile"}),
]
