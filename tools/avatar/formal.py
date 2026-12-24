"""Smart clothes for the collections Akademi and Fest & Eid (David 2026-12-23: "shirts, a smart-casual suit jacket and a cheerful long dress").
build.py reads PIECES at the end: (name, function, material, what it hides, more of wearit()'s arguments).
- top-shirt: a shirt with a collar, a button strip, a chest pocket and buttoned cuffs, worn loose over the trousers.
- top-blazer: a single-breasted jacket with lapels, two buttons, flap pockets and a chest pocket, over a white shirt whose collar and front show in the V.
- top-knitvest: a V-necked knitted vest over the white shirt (Akademi).
- shoe-loafer: polished leather loafers with a strap and a small metal bar.
- top-velvetblazer and dress-velvet: the blazer and the party dress in velvet (the cloth `velvet` in fabric.ts).
- dress-fest: a long, cheerful party dress: the blouse over the long skirt, with a waist band, a bow and two ruffles round the skirt.
The figure is a pupil of 8 to 15 (rule 5 in samordning.md): long sleeves, nothing tight, flat chest."""
from coats import *

def shirtbody(arm=.003, body=.004):
    """the shirt's cloth: the long T-shirt's shell with a little room, taken up to the neck seam. Gives the shell and the seam"""
    c = room(calm(loose(Shell("longtee")), .392), arm=arm, body=body, elbow=.007, cuff=.008, sleeve=.392); return c, toneck(c)
def cuffbutton(b, wr, s, h=.040):
    """the button on a cuff, on the side of the wrist that faces away from the body"""
    c = wr.mean(0); k = np.argmax(wr[:, 0] * s); d = unit((wr[k] - c) * [1, 1, 0]); p = wr[k] + d * .0030 - FORE * [s, 1, 1] * (h * .5); return [button(p, d, r=.0040, h=.0016)]
def shirt(pocket=True):
    """a shirt without its collar: its cloth, the strip with the buttons, a list of all the rest, and the neck seam"""
    c, S = shirtbody(); L = c.rim(HEMSIDE)[0]; low = c.v[L][:, 2].mean(); wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]; s = c.p(); strip = plait(s, S[:, 2].min() - .0005, low + .010, w=.0125, lift=.0016, seam=.012)
    cf = [plainband(w, FORE * [q, 1, 1], .040, out=.0015, tight=.95, n=56) for w, q in zip(wr, (1, -1))]; rest = [lining(s, L, .020, .0024), *cf, *[b for w, q, f in zip(wr, (1, -1), cf) for b in cuffbutton(f, w, q)], *buttons(glue(s, strip), np.linspace(1.234, low + .055, 7), r=.0046, tone=2)]
    if pocket: rest.append(patch(s, .068, 1.060, lambda u, v: np.minimum(.028 - np.abs(u), np.minimum(.031 - np.abs(v), .031 + v - .010 * (1 - np.abs(u) / .028) * (v < 0))), .060, .066, lift=.0018, rough=.06))
    return s, strip, rest, S
def shirtcollar(S, over, cloth=None, **k):
    """the collar of a dress shirt: a thin stand and a crisp leaf with two sharp points, stitched 5 mm from its edge"""
    return collar(S, over, cloth, **dict(dict(back=.033, front=.025, fall_=.042, point=.064, gap=.05, spread=.46, thick=.0026, stitch=(.005, .012)), **k))
def light(p):
    """the whole piece in the third colour (the white of a shirt under a jacket)"""
    p = dict(p); p["c"] = p["c"].copy(); p["c"][:, :2] = [0, 1.]; return p
def top_shirt():
    """a shirt: collar, a strip with buttons, a chest pocket on the left, buttoned cuffs; worn loose over the trousers"""
    s, strip, rest, S = shirt(); return put(s, strip, *rest, *shirtcollar(S, glue(s, strip), s))

def undershirt(O):
    """the white shirt in the opening O of a jacket: its front with the button strip, and its collar, which shows a little above the jacket's own. Only what can be seen is kept"""
    s, strip, rest, S = shirt(pocket=False); st, lf, dark = shirtcollar(S, glue(s, strip), s, roll=.0028); show = lambda p: light(trim(p, O.within(p["V"]))); return [show(s), show(shaded(strip, lf)), *[show(p) for p in rest if (np.abs(p["V"][:, 0]) < .03).all() and O.shows(p["V"]).min() > 0], show(st), show(lf) | {k: lf[k] for k in ("thin", "edge", "away")}, show(dark)]

def top_blazer():
    """a smart-casual blazer to the hip: single-breasted with two buttons, a collar with lapels, flap pockets, a chest pocket and buttons at the cuff, over a white shirt"""
    zv = .905; x = .012; c = room(calm(loose(Shell("coat-hip"), least=.020), .388), arm=.002, body=.006, elbow=.004, cuff=.004); S = toneck(c, neckseam(clear=.0170), clear=.0170); n = shellnormals(c); z = c.v[:, 2]; c.v = c.v + n * (.0035 * fall(z, 1.17, 1.22) + .002 * ss(1.05, 1.15, z) * fall(z, 1.20, 1.25) * ~c.arm)[:, None]; c.smooth_(3)
    s = longat(c, c.p()); wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]; O = Opening(S, s, left=(-x, zv), back=.027, side_=.019, down=.040)
    cf = [plainband(w, FORE * [q, 1, 1], .012, out=.0010, tight=.97, n=56) for w, q in zip(wr, (1, -1))]
    cb = [b for w, q in zip(wr, (1, -1)) for k in range(3) for b in buttons(glue(s, cf[0 if q > 0 else 1]), [w[:, 2].mean() + .030 + k * .011], (w[:, 0].mean() + q * .016,), r=.0032, tone=1)]
    return put(O.cut(s), lining(s, c.rim(HEMSIDE)[0], .026, .0030), O.stand(), *O.lapel(-1, wide=.056), *O.lapel(1, wide=.056), *O.collar(point=.046, up=.019), ledge([(-x, .717), (-x, zv)], s, -1), *cf, *cb, *buttons(s, [zv - .012, zv - .082], (.0,), r=.0068, tone=1), *[flap(s, q, x=.098, z=.800, w=.092, h=.018) for q in (1, -1)],
               patch(s, .098, 1.062, lambda u, v: np.minimum(.028 - np.abs(u), .0065 - np.abs(v)), .060, .016, lift=.0024, rough=.05), *undershirt(O))

def tailored(c, close=.0165, slim=.15, pad=.0085):
    """what makes the shell `blazer` (tailor.py: cut in at the waist, fallen with its own folds) a tailored jacket: it is slim beside the chest and at the waist and goes out a little over the hips, its hem runs in one calm line, and the shoulders are padded and end in a corner where the sleeve is set in.
    close = how far the front and the back stand off the figure at the hem, slim = how much of the sleeves' extra room goes, pad = how high the shoulder pads are"""
    v = c.v; z = v[:, 2]; b = ~c.arm; r = v[:, :2] - AXIS; 
    away = ss(.4, 1.3, np.abs(np.arctan2(r[:, 0], -r[:, 1]))); k = .45 * np.maximum(skin(v)[1] - close, 0) * ss(.95, .76, z) * (1 - .6 * away) + .88 * np.maximum(skin(v)[1] - .0105, 0) * np.exp(-((z - .985) / .062) ** 2) - .0085 * ss(.905, .800, z) * away; v[:, :2] -= unit(r) * (np.minimum(k, np.maximum(skin(v)[1] - .0080, 0)) * b)[:, None]
    L = c.rim(HEMSIDE)[0]; q = np.linspace(-np.pi, np.pi, 181)[:-1]; al = np.arctan2(v[L, 0] - AXIS[0], AXIS[1] - v[L, 1]); i = np.argsort(al); R = np.linalg.norm(v[L, :2] - AXIS, axis=1); R = np.interp(q, al[i], R[i], period=2 * np.pi); H = np.interp(q, al[i], v[L, 2][i], period=2 * np.pi); dR = gaussian_filter1d(R, 9, mode="wrap") - R
    r = v[:, :2] - AXIS; ang = np.arctan2(r[:, 0], -r[:, 1]); w = fall(z, .70, .82) * b; v[:, :2] += unit(r) * (np.interp(ang, q, dR, period=2 * np.pi) * w)[:, None]; v[:, 2] += np.interp(ang, q, H.mean() - H, period=2 * np.pi) * w
    m = c.arm; g = np.array([1., 1, 1]) * np.c_[np.sign(v[:, 0]), np.ones((len(v), 2))]; X = v * g; s, _, rr = inarm(X); C = armline(s)[0]; o = unit(X - C); v[m] -= (o * (slim * np.maximum(skin(v)[1] - .0065, 0) * ss(-.01, .05, s))[:, None] * g)[m]
    h = armhole(v, None, None); up = pad * np.where(h > .004, fall(h, .010, .092), fall(-h, .000, .030)) * ss(1.16, 1.205, z); v[:, 2] += up; v[:, 0] -= np.sign(v[:, 0]) * .007 * np.exp(-((h + .036) / .016) ** 2) * ss(1.09, 1.14, z); c.v = v; c.smooth_(1); v = c.v; z = v[:, 2]
    h = armhole(v, None, None); n = shellnormals(c); v += n * (.0030 * np.exp(-((h + .007) / .006) ** 2) * ss(1.14, 1.18, z))[:, None]                      # the sleeve's head stands up a little beside its seam
    s = inarm(v * g)[0]; c.v = v; c.smooth_(16, ss(.300, .345, s) * m); v = c.v; X = v * g; s, _, rr = inarm(X); q = np.linspace(.30, .41, 23); at = lambda f, w=.006: np.array([(f[m] * np.exp(-((s[m] - t) / w) ** 2)).sum() / np.exp(-((s[m] - t) / w) ** 2).sum() for t in q]); R = at(rr); to = np.interp(q, [.32, .40], [R[(q > .31) & (q < .33)].mean(), .0415]); v += (unit(X - armline(s)[0]) * (np.interp(s, q, to - R) * ss(.315, .345, s) * m)[:, None]) * g; X = v * g; s = inarm(X)[0]; d = armline(s)[1]; v += (d * (.011 * ss(.12, .38, s) * m)[:, None]) * g; c.v = v; return c          # the sleeves reach the hand
def setin(p, arm):
    """the seam of a set-in sleeve at the end of the shoulder, and on from the armpit the seam of the side panel down to the pocket: uv.y = 0.5 on the line, so that it is drawn with seam=[.., .030]"""
    v = p["flat"] if "flat" in p else p["V"]; z = v[:, 2]; low = z < 1.132; h = np.where(low, np.where(arm, -.03, .138 - .035 * (1.132 - z) - np.abs(v[:, 0])), armhole(v, None, None)); h[np.abs(v[:, 0]) < .09] = .03; p["uv"][:, 1] = np.clip(h + .030, 0, .06) / .06; return p
def pocketflap(sh, x, z, w=.080, h=.036, lift=.0030, off=.0092):
    """a pocket set into the cloth with a loose flap: a narrow welt above it, and the flap hangs from there, stands off the cloth at its lower edge (off) and throws its shadow on it. x, z = the middle of the flap. Measured along the cloth, so that it keeps its shape where the jacket goes round to the side"""
    r = Rays((sh["V"], sh["T"])); q = np.sign(x); xs = np.linspace(.020, .150, 260); c = onfront(r, q * xs, np.full(260, z), 0)[0]; c = gaussian_filter1d(c, 4, axis=0, mode="nearest"); arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c[:, :2], axis=0), axis=1))]; mid = np.interp(abs(x), xs, arc)
    def lay(U, V): p, n = onfront(r, q * np.interp(mid + U, arc, xs).ravel(), (z + V).ravel(), 0); return p, unit(lap(n, edges_of(grid(*U.shape)), 1., 25))
    near = np.array([0, .0002, .0007, .0015, .0026, .0042]); row = lambda L, k: (lambda m: np.r_[near * m, np.linspace(.0060 * m, L - .0060 * m, k), L - near[::-1] * m])(min(1, L / .016))
    def raised(W, H, up, at=0., c_=0.):
        """a piece W x H that is up(t) metres thick at the height t (0 = its upper edge, 1 = its lower one), with a round edge and, below, round corners (c_ = their radius)"""
        V, S = row(H, 12), row(W, 34) / W * 2 - 1; half = W / 2 - (c_ - np.sqrt(np.maximum(c_ ** 2 - np.maximum(c_ - V, 0) ** 2, 0)) if c_ else 0 * V); U, V = S[:, None] * half[None], np.broadcast_to(V, (len(S), len(V))); p, n = lay(U, V - H / 2 + at); a, b = W / 2 - np.abs(U), V
        e = np.where((a < c_) & (b < c_), c_ - np.hypot(c_ - a, c_ - b), np.minimum(np.minimum(a, b), H - b)).ravel(); t = np.clip(e / .0024, 0, 1); P = p + n * (-.0010 + (up(1 - V.ravel() / H) + .0010) * np.sqrt(np.maximum(t * (2 - t), 0)))[:, None]
        return sheet(P.reshape(*U.shape, 3), np.array([0, -1., 0]), ao=-(1 - .22 * (1 - t)).reshape(U.shape)) | dict(uv=np.c_[np.clip(e, 0, .06) / .06, np.ones(len(e))])
    U, V = np.meshgrid(np.linspace(-w / 2 - .006, w / 2 + .006, 54), np.linspace(-.006, .017, 13), indexing="ij"); p, n = lay(U, -h / 2 - V); k = fall(V, .001, .016) * ss(w / 2 + .006, w / 2 - .006, np.abs(U))
    return [raised(w + .005, .0080, lambda t: .0024 + 0 * t, at=h / 2 + .0030), raised(w, h, lambda t: lift + (off - lift) * np.clip(t, 0, 1) ** 1.3, c_=.009), sheet((p + n * .0006).reshape(54, 13, 3), np.array([0, -1., 0]), ao=1 - .62 * k)]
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
def top_dbblazer():
    """a double-breasted blazer to the hip (David's sheet, number 18): notched lapels, the left front over the right, eight domed brass buttons in two rows that come closer together downwards, pockets with loose flaps and buttons at the cuff,
    tailored: padded shoulders, slim sleeves, taken in at the waist, with a seam down the back, over a white shirt"""
    x = .046; low = .924; c = room(calm(loose(Shell("blazer"), least=.013), .388), arm=0, body=.004, elbow=0, cuff=0); c = tailored(c); S = toneck(c, neckseam(clear=.0170), clear=.0170); n = shellnormals(c); z = c.v[:, 2]; c.v = c.v + n * (.0035 * fall(z, 1.17, 1.22) * ~c.arm * fall(np.abs(c.v[:, 0]), .10, .15) + .002 * ss(1.05, 1.15, z) * fall(z, 1.20, 1.25) * ~c.arm)[:, None]; c.smooth_(1)
    s = setin(longat(c, c.p()), c.arm); wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]; O = Opening(S, s, left=(-x, low), back=.027, side_=.019, down=.040); lo = c.v[c.rim(HEMSIDE)[0]][:, 2].mean()
    cf = [plainband(w, FORE * [q, 1, 1], .012, out=.0010, tight=.97, n=56) for w, q in zip(wr, (1, -1))]
    cb = [b for w, q in zip(wr, (1, -1)) for b in brass(glue(s, cf[0 if q > 0 else 1]), [(w[:, 0].mean() + q * (.012 - .002 * k), w[:, 2].mean() + .025 + k * .0125) for k in range(3)], r=.0043, h=.0030)]
    return put(O.cut(s), lining(s, c.rim(HEMSIDE)[0], .026, .0030), O.stand(), *O.lapel(-1, wide=.060), *O.lapel(1, wide=.060), *O.collar(point=.040, up=.019), ledge([(-x, lo + .020), (-x, low)], s, -1), backseam(s, low=lo + .004), *cf, *cb,
               *brass(s, [(q * w, z) for w, z in ((.076, 1.012), (.058, .958), (.035, .903), (.035, .850)) for q in (1, -1)]), *[p for q in (1, -1) for p in pocketflap(s, q * .097, .850, w=.086)], *undershirt(O))

def top_knitvest():
    """a knitted vest with a V neck and ribbed edges, over a white shirt with its collar out"""
    zv = .985; c = room(calm(loose(Shell("sweater"), least=.016), .388), arm=0, elbow=0, cuff=0, body=.005); c.v = c.v + shellnormals(c) * .0065; L = vcut(c, zv, w1=.060); hem = c.v[c.rim(HEMSIDE)[0]]
    v, t, n, holes = cutsleeves(c); s = piece(v, t, N=n); s["at"] = beside(v); arms = [binding(v[l], q, .014) for l, q in zip(holes, (1, -1))]
    vest = glue(s, edgeband(c, L, .016), band(hem, [0, 0, 1], .044, out=-.0005, tight=.965, prof=CUFF), *arms); b, strip, rest, S = shirt(pocket=False)
    def inv(X): k = np.clip((X[:, 2] - zv) / (1.24 - zv), 0, 1); return np.where(X[:, 1] < .035, np.minimum(.060 * (.7 * k + .3 * k * k * (3 - 2 * k)) - .005 - np.abs(X[:, 0]), X[:, 2] - zv - .015), -1)      # the part that shows in the V, up to the middle of its band
    front = [trim(p, inv(p["V"])) for p in (b, strip, *[q for q in rest if inv(q["V"]).min() > 0])]; sleeves = beneath(only(glue(b, *rest), lambda v: np.abs(v[:, 0]) > .105), vest)
    st, lf, _ = shirtcollar(S, glue(*front, vest), stitch=None, top=True); lf = {k: v for k, v in lf.items() if k not in ("thin", "edge", "away")}; return glue(vest, *[light(p) for p in (*front, sleeves, st, lf)])

def ruffle(sk, z, down=.070, n=260, waves=26, seed=3, out=.004):
    """a gathered ruffle sewn round the skirt at height z: it stands off at the seam and flares out lower down in soft waves"""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); d = np.c_[np.sin(a), -np.cos(a)]; r = Rays((sk["V"], sk["T"])); rng = np.random.default_rng(seed); ph = np.cumsum(rng.uniform(.75, 1.25, n)); ph = ph / ph[-1] * waves * 2 * np.pi; rows = []
    for t in np.linspace(0, 1, 14):
        zz = z - down * t; R = .5 - r.dist(np.c_[AXIS + d * .5, np.full(n, zz)], np.c_[-d, 0 * a], .5); amp = (.003 + .016 * t ** 1.1); R = R + out * (.4 + .6 * t) + .022 * t ** 1.4
        rows.append(np.c_[AXIS + d * (R + amp * (.5 + .5 * np.cos(ph + 2.1 * t)))[:, None], np.full(n, zz)])
    p = rows_(rows); p["c"][:] = 0; p["uv"][:] = 1; p["ao"] = np.tile(np.r_[np.full(13, 1.), .6], n); return p
def bow_(c, n, size=1.):
    """a soft bow on the waist band: two loops and two hanging ends"""
    up = np.array([0, 0, 1.]); sd = unit(np.cross(up, n)); out = []; a = np.linspace(0, 1, 21)
    for s in (1, -1):
        P = c + sd * (s * (.004 + .034 * np.sin(np.pi * a) ** .9))[:, None] * size + up * ((.012 * np.sin(2 * np.pi * a)) * size)[:, None] + n * ((.004 + .006 * np.sin(np.pi * a)) * size)[:, None]; out.append(tube(P, .0075 * size * (.6 + .4 * np.sin(np.pi * a)), 10))
        E = c + sd * (s * (.004 + .016 * a))[:, None] * size - up * (.075 * a * size)[:, None] + n * (.004 * size); out.append(tube(E, .0060 * size, 8))
    out.append(tube([c + n * .002 - up * .006, c + n * .006, c + n * .002 + up * .006], .0075 * size, 10)); return glue(*out)
def dress_fest():
    """a long, cheerful party dress: the blouse over the long skirt in one cloth, a waist band with a big bow at the side and two ruffles round the skirt"""
    from dresses import skirt, sash, gathers, waistline
    t, sk = top_blouse(), skirt("maxi"); band_ = sash(t, sk, h=.036); W = waistline(t, sk, .036); k = np.argmin(np.abs(np.arctan2(W[:, 0] - AXIS[0], AXIS[1] - W[:, 1]) - .55)); nrm = unit((W[k] - np.r_[AXIS, W[k, 2]]) * [1, 1, 0])
    lo = sk["V"][:, 2].min(); return glue(band_, gathers(t, sk, down=.075, waves=58), ruffle(sk, lo + .250, .110), ruffle(sk, lo + .115, .115, seed=5), bow_(W[k] + nrm * .008 - [0, 0, .018], nrm, 1.5))

def loafer():
    """a polished leather loafer: a low opening with a rolled edge, a stitched seam round the top of the toes, a strap across the instep with a small metal bar in the second colour, and a thin sole"""
    import shoes as S_
    u, t, n, op, D = S_.upper(); y = u[:, 1]; v, t, n = clip(u, t, n, .058 + .045 * ss(-.005, -.050, y) - u[:, 2]); n = unit(normals(v, t)); Ls = loops(t); top = max(Ls, key=lambda l: v[l][:, 2].mean())
    body = piece(v, t, N=n, ao=np.where(v[:, 2] < .030, 1.6, 1.)); lining = piece(v - n * .0014, t[:, ::-1], ao=-.30); P = turned(around(v[top], 72, 4), [0, 0, 1]); rim = S_.lip(P, .0028, -.0012); rim["c"][:] = 0
    r = Rays((v, t)); k = np.linspace(-1, 1, 41); a = k * np.pi / 2; yy = -.040 - .060 * np.cos(a) ** 1.3; xx = S_.footline(yy) + .022 * np.sin(a); p, nn, _ = r.hit(np.c_[xx, yy, np.full(41, .3)], [0, 0, -1.]); nn = unit(lap(nn, np.c_[np.arange(40), np.arange(1, 41)], 1., 4)); moc = tube(p + nn * .0010, .0011, 8); moc["ao"] = np.full(len(moc["V"]), -.55)
    k = np.linspace(-1, 1, 17); ys = -.034 + .0015 * k * k; p, nn, _ = r.hit(np.c_[S_.footline(ys) + k * .029, ys, np.full(17, .3)], [0, 0, -1.]); nn = unit(lap(nn, np.c_[np.arange(16), np.arange(1, 17)], 1., 4)); p = p + nn * .0016; p[[0, -1]] -= nn[[0, -1]] * .0030; strap = S_.tape(p, nn, w=.013, h=.0024); strap["c"][:] = 0
    m = p[8] + nn[8] * .0022; bit = tube([m - [.008, 0, 0], m, m + [.008, 0, 0]], .0014, 8); bit["c"][:] = [1., 0, 0]
    so = S_.sole(); so["V"][:, 2] *= .62; so["c"][:] = 0; so["ao"] = np.full(len(so["V"]), -.42)
    return parted(("shoe", mirrored(glue(so, body, lining, rim, moc, strap, bit))))

# what the dress wears with its own piece: [piece, material, colour], or the dress's own when left out
WITH = {"dress-fest": [["top-blouse"], ["bot-maxi"]], "dress-velvet": [["top-blouse"], ["bot-maxi"]]}
PIECES = [
    ("top-shirt", top_shirt, "cloth", ["upper", "fore", "yoke"], dict(stuff="poplin", seam=[.012, .004])),
    ("top-blazer", top_blazer, "cloth", ["upper", "fore", "yoke"], dict(stuff="wool", worn=.6, seam=[.006, .003], hang=.10)),
    ("top-dbblazer", top_dbblazer, "cloth", ["upper", "fore", "yoke"], dict(stuff="suiting", worn=1., seam=[.006, .030], hang=.10)),
    ("top-knitvest", top_knitvest, "knit", ["upper", "fore", "yoke"], {}),
    ("dress-fest", dress_fest, "cloth", ["upper", "fore", "legs"], dict(stuff="satin", seam=[0, 0], **{"with": WITH["dress-fest"]})),
    ("top-velvetblazer", None, "cloth", ["upper", "fore", "yoke"], dict(of="top-blazer", stuff="velvet", seam=[.006, .003], hang=.10)),
    ("dress-velvet", None, "cloth", ["upper", "fore", "legs"], dict(of="dress-fest", stuff="velvet", seam=[0, 0], **{"with": WITH["dress-velvet"]})),
    ("shoe-loafer", loafer, "plain", ["feet"], {}),
]
