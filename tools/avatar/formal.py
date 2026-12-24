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

def tailored(c, waist=.0120, at=.905):
    """a tailored jacket is not a box: the body is taken in at the waist at the sides and the back (less where it is close to the body already), the cloth left over lies in two long soft folds from below the shoulder blades to the waist,
    and the sleeves crease inside the elbow and stand out a little behind it"""
    from scipy.spatial import cKDTree; from sets import armframe
    v = c.v; z = v[:, 2]; b = ~c.arm; d = cKDTree(P0).query(v)[0]; r = v[:, :2] - AXIS; ang = np.arctan2(r[:, 0], -r[:, 1]); away = ss(.5, 1.4, np.abs(ang))          # 0 in the middle of the front, 1 at the sides and the back
    k = waist * np.exp(-((z - at) / .065) ** 2) * away * b; k = np.minimum(k, np.maximum(d - .006, 0)); v[:, :2] -= unit(r) * k[:, None]
    back = b * (v[:, 1] > .02) * ss(1.10, 1.02, z) * fall(z, .80, .74); u = np.abs(v[:, 0]) + .35 * (1.08 - z); v[:, 1] += .0075 * back * np.exp(-((u - .062) / .014) ** 2) - .0030 * back * np.exp(-((u - .095) / .012) ** 2)
    a, rr = armframe(v); L1 = np.linalg.norm(ELB - SHOULDER); m = c.arm; o = unit(rr); fr = np.clip(-o[:, 1], 0, 1); bk = np.clip(o[:, 1], 0, 1); e = np.exp(-((a - L1) / .040) ** 2)
    out = (.0065 * np.cos(2 * np.pi * (a - L1) / .030) * fr + .0060 * bk ** 2) * e * m; v[m] += o[m] * out[m, None]; c.v = v; return c
def undershade(sh, x, z, w, deep=.007, n=40):
    """the soft shadow a flap casts on the cloth below its edge (x, z = the middle of that edge, w = its width)"""
    r = Rays((sh["V"], sh["T"])); U = np.linspace(-w / 2, w / 2, n); V = np.linspace(0, deep, 6); UU, VV = np.meshgrid(U, V, indexing="ij"); p, nn = onfront(r, (x + UU).ravel(), (z - VV).ravel(), .0036)
    t = VV / deep; side_ = np.clip((w / 2 - np.abs(UU)) / .006, 0, 1); return sheet(p.reshape(n, 6, 3), np.array([0, -1., 0]), ao=1 - .50 * (1 - t) ** 1.4 * side_)
def backseam(over, top=1.235, low=.72, n=140):
    """the seam down the middle of a jacket's back: a narrow groove with the cloth a little raised on either side of it, and its shadow"""
    r = Rays((over["V"], over["T"])); row = [(-.010, .0, 1.), (-.0045, .00030, 1.), (-.0018, .00025, .92), (-.0006, -.00030, .62), (0., -.00045, .55), (.0006, -.00030, .62), (.0018, .00025, .92), (.0045, .00030, 1.), (.010, .0, 1.)]
    Z = np.linspace(low, top, n); X = np.array([q[0] for q in row]); XX, ZZ = np.meshgrid(X, Z, indexing="ij"); o = np.stack([XX.ravel(), np.full(XX.size, .6), ZZ.ravel()], -1); p, nn, ok = r.hit(o, [0, -1., 0])
    lift = np.tile(np.array([q[1] for q in row])[:, None], (1, n)).ravel() + .0006; p = p + nn * lift[:, None]; return sheet(p.reshape(len(X), n, 3), np.array([0, 1., 0]), ao=np.tile(np.array([q[2] for q in row])[:, None], (1, n)))
def top_dbblazer():
    """a double-breasted blazer to the hip (David's sheet, number 18): notched lapels, the left front over the right, eight buttons in two rows (the top two set wider), flap pockets, a chest pocket and buttons at the cuff,
    taken in at the waist, with a seam down the back, over a white shirt"""
    x = .048; low = .995; c = room(calm(loose(Shell("coat-hip"), least=.020), .388), arm=.002, body=.006, elbow=.004, cuff=.004); S = toneck(c, neckseam(clear=.0170), clear=.0170); n = shellnormals(c); z = c.v[:, 2]; c.v = c.v + n * (.0035 * fall(z, 1.17, 1.22) + .002 * ss(1.05, 1.15, z) * fall(z, 1.20, 1.25) * ~c.arm)[:, None]; c.smooth_(3); c = tailored(c)
    s = longat(c, c.p()); wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]; O = Opening(S, s, left=(-x, low), back=.027, side_=.019, down=.040); lo = c.v[c.rim(HEMSIDE)[0]][:, 2].mean()
    cf = [plainband(w, FORE * [q, 1, 1], .012, out=.0010, tight=.97, n=56) for w, q in zip(wr, (1, -1))]
    cb = [b for w, q in zip(wr, (1, -1)) for k in range(3) for b in buttons(glue(s, cf[0 if q > 0 else 1]), [w[:, 2].mean() + .030 + k * .011], (w[:, 0].mean() + q * .016,), r=.0032, tone=1)]
    return put(O.cut(s), lining(s, c.rim(HEMSIDE)[0], .026, .0030), O.stand(), *O.lapel(-1, wide=.060), *O.lapel(1, wide=.060), *O.collar(point=.040, up=.019), ledge([(-x, .717), (-x, low)], s, -1), backseam(s, low=lo + .004), *cf, *cb,
               *buttons(s, [low + .030], (-.054, .054), r=.0068, tone=1), *buttons(s, [low - .022, low - .074, low - .126], (-.034, .034), r=.0068, tone=1), *[flap(s, q, x=.098, z=.790, w=.094, h=.030) for q in (1, -1)], *[undershade(s, q * .098, .790 - .0105, .100) for q in (1, -1)],
               patch(s, .098, 1.062, lambda u, v: np.minimum(.028 - np.abs(u), .0065 - np.abs(v)), .060, .016, lift=.0024, rough=.05), *undershirt(O))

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
    ("top-dbblazer", top_dbblazer, "cloth", ["upper", "fore", "yoke"], dict(stuff="wool", worn=1., seam=[.006, .003], hang=.10)),
    ("top-knitvest", top_knitvest, "knit", ["upper", "fore", "yoke"], {}),
    ("dress-fest", dress_fest, "cloth", ["upper", "fore", "legs"], dict(stuff="satin", seam=[0, 0], **{"with": WITH["dress-fest"]})),
    ("top-velvetblazer", None, "cloth", ["upper", "fore", "yoke"], dict(of="top-blazer", stuff="velvet", seam=[.006, .003], hang=.10)),
    ("dress-velvet", None, "cloth", ["upper", "fore", "legs"], dict(of="dress-fest", stuff="velvet", seam=[0, 0], **{"with": WITH["dress-velvet"]})),
    ("shoe-loafer", loafer, "plain", ["feet"], {}),
]
