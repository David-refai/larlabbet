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
    """the shirt's cloth: the long T-shirt's shell with a little room, the neck cut even"""
    return room(neckline(calm(loose(Shell("longtee")), .392)), arm=arm, body=body, elbow=.007, cuff=.008, sleeve=.392)
def cuffbutton(b, wr, s, h=.040):
    """the button on a cuff, on the side of the wrist that faces away from the body"""
    c = wr.mean(0); k = np.argmax(wr[:, 0] * s); d = unit((wr[k] - c) * [1, 1, 0]); p = wr[k] + d * .0030 - FORE * [s, 1, 1] * (h * .5); return [button(p, d, r=.0040, h=.0016)]
def shirt(collar=True, pocket=True):
    c = shirtbody(); nk = c.v[c.rim(NECKSIDE)[0]]; L = c.rim(HEMSIDE)[0]; wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]; s = c.p()
    top = nk[:, 2].min() - .001; out = [s, lining(s, L, .020, .0024), placket(s, top, c.v[L][:, 2].mean() + .010, w=.0110, n=60)]
    cf = [plainband(w, FORE * [q, 1, 1], .040, out=.0015, tight=.95, n=56) for w, q in zip(wr, (1, -1))]; out += cf
    for w, q, b in zip(wr, (1, -1), cf): out += cuffbutton(b, w, q)
    if collar: out.append(pointed(nk, over=s))
    if pocket: out.append(patch(s, .068, 1.060, lambda u, v: np.minimum(.028 - np.abs(u), np.minimum(.031 - np.abs(v), .031 + v - .010 * (1 - np.abs(u) / .028) * (v < 0))), .060, .066, lift=.0018, rough=.06))
    return glue(*out), c
def pointed(L, n=200, stand=.013, fallw=.022, point=.040, over=None):
    """a shirt collar with two sharp points in front: it stands up from the neck seam, folds over and lies on the shoulders"""
    P = turned(around(L, n, 6), [0, 0, 1]); N, g = skin(P); a = np.arctan2(P[:, 0], NC[1] - P[:, 1]); A = np.abs(a); sd = unit(np.c_[P[:, 0], P[:, 1] - NC[1], 0 * a]) * [1, 1, 0]
    top = P + [0, 0, stand] + N * .002; R = [P - [0, 0, .002] - N * .002, P + N * .0012, top - [0, 0, .003], top + N * .0026, top + N * .0045 - [0, 0, .002]]
    tip = np.clip(1 - np.abs(A - .20) / .34, 0, 1) ** 1.6 * (A > .20) + np.clip(1 - (.20 - A) / .07, 0, 1) * (A <= .20); w = fallw + point * tip; w = np.where(A < .13, fallw * .25 + (w - fallw * .25) * ss(.06, .13, A), w)      # a straight edge from the point back to the shoulder, a cut at the front
    low = top + sd * w[:, None] * .55 - np.c_[0 * a, 0 * a, w * .80 + .004] + np.c_[-np.sign(a) * point * .25 * tip, 0 * a, 0 * a]
    for _ in range(3): d, h = skin(low); low = low + d * (.0055 - h)[:, None]
    if over is not None:      # it lies on the garment: each point is moved out along the skin's normal until it clears the cloth under it, then the row is smoothed, so the edge stays straight
        r = Rays((over["V"], over["T"])); d, _ = skin(low); gap = .03 - r.dist(low + d * .03, -d, .03); low = low + d * (np.maximum(gap, 0) + .0050)[:, None]; low = relaxed(low, 8)
    mid = (top + low) * .5 + N * .006; R += [mid, low + N * .0012, low - N * .0004]
    p = rows_(R); p["c"][:, 2] = 0; p["uv"][:] = 1.; p["ao"] = np.tile(np.r_[-.45, -.6, 1.8, 1.85, 1.85, 1.8, 1.7, -.5], n); return p
def light(p):
    """the whole piece in the third colour (the white of a shirt under a jacket)"""
    p = dict(p); p["c"] = p["c"].copy(); p["c"][:, :2] = [0, 1.]; return p
def top_shirt():
    """a shirt: collar, a strip with buttons, a chest pocket on the left, buttoned cuffs; worn loose over the trousers"""
    return shirt()[0]

def undershirt(cut, collar=True):
    """the white shirt where an open neck shows it: its front, its button strip and its collar"""
    sh, c = shirt(collar=False, pocket=False); v = sh["V"]; keep = cut(v); f = keep[sh["T"]].all(1); u = np.unique(sh["T"][f]); m = -np.ones(len(v), int); m[u] = np.arange(len(u))
    p = dict({k: sh[k][u] for k in ("V", "N", "c", "uv", "ao")}, T=m[sh["T"][f]]); out = [light(p)]
    if collar: out.append(light(pointed(c.v[c.rim(NECKSIDE)[0]], over=sh)))
    return glue(*out)

def lapel(c, L, s, zv, w=.040, n=70):
    """one lapel: from the top button up along the V to the shoulder, folded back and lying on the jacket's front, widest at the chest, with a notch near the top"""
    P = c.v[L]; P = P[(P[:, 0] * s > .002) & (P[:, 1] < NC[1] - .01)]; P = P[np.argsort(P[:, 2])]; P = relaxed(resampled(P, n), 4); P[0] = c.v[L][np.argmin(c.v[L][:, 2])]
    N = shellnormals(c); tr = cKDTree(c.v); t = unit(np.gradient(P, axis=0)); n0 = N[tr.query(P)[1]]; o = unit(np.cross(t, n0)); o = o * np.sign(o[:, 0:1] * s + 1e-9)
    k = (P[:, 2] - zv) / (P[-1, 2] - zv); W = w * np.clip(k / .25, 0, 1) ** .7 * (1 - .35 * ss(.75, 1, k)); W *= 1 - .65 * np.exp(-((k - .84) / .035) ** 2)       # narrow at the button, widest on the chest, a notch where the collar meets it
    rows = [P - o * (W * .14 + .002)[:, None] - n0 * .0020]
    for a, lift in ((-.14, .0012), (-.10, .0034), (0., .0046), (.05, .0050), (.3, .0048), (.65, .0046), (.92, .0038), (1., .0020), (1.03, .0002)):
        X = P + o * (W * a)[:, None]; j = tr.query(X)[1]; X = c.v[j] + (X - c.v[j]) - N[j] * ((X - c.v[j]) * N[j]).sum(1, keepdims=True); rows.append(X + N[j] * lift)
    rows = [relaxed(r, 2) for r in rows]; m = len(rows); V = np.stack(rows, 1).reshape(-1, 3); T = grid(n, m); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f * n0[T[:, 0] // m]).sum() > 0 else T[:, ::-1]
    return piece(V, T, uv=np.ones((len(V), 2)), ao=np.tile([-.55, 1.6, 1.85, 1.85, 1.85, 1.85, 1.85, 1.8, 1.7, -.5], n))
def only(p, keep):
    """the part of a piece whose places pass a test"""
    f = keep(p["V"])[p["T"]].all(1); u = np.unique(p["T"][f]); m = -np.ones(len(p["V"]), int); m[u] = np.arange(len(u)); q = {k: p[k][u] for k in p if k in ("V", "N", "c", "uv", "ao", "at", "flat")}; q["T"] = m[p["T"][f]]; return q
def backonly(p, a0=.95):
    """only the part of a collar behind the neck (|angle from the front| over a0), for a jacket whose front is the lapels"""
    return only(p, lambda v: np.abs(np.arctan2(v[:, 0], NC[1] - v[:, 1])) > a0)
def top_blazer():
    """a smart-casual blazer to the hip: single-breasted with two buttons, lapels, a collar at the back, flap pockets, a chest pocket and buttons at the cuff, over a white shirt"""
    zv = .905; c = room(calm(loose(Shell("coat-hip"), least=.020), .388), arm=.002, body=.006, elbow=.004, cuff=.004); n = shellnormals(c); z = c.v[:, 2]; c.v = c.v + n * (.0035 * fall(z, 1.17, 1.22) + .002 * ss(1.05, 1.15, z) * ~c.arm)[:, None]; c.smooth_(3)
    nk = c.v[c.rim(NECKSIDE)[0]]; wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]; L = vcut(c, zv, w0=.0005, w1=.066); s = longat(c, c.p()); tail = lone = s
    lp = [lapel(c, L, q, zv) for q in (1, -1)]; col = backonly(flatcollar(nk, stand=.016, fallw=.032, point=.0, over=s), .85)
    cf = [plainband(w, FORE * [q, 1, 1], .012, out=.0010, tight=.97, n=56) for w, q in zip(wr, (1, -1))]
    cb = [b for w, q in zip(wr, (1, -1)) for k in range(3) for b in buttons(glue(s, cf[0 if q > 0 else 1]), [w[:, 2].mean() + .030 + k * .011], (w[:, 0].mean() + q * .016,), r=.0032, tone=1)]
    shirt_ = undershirt(lambda v: (np.abs(v[:, 0]) < .075) & (v[:, 1] < .03) & (v[:, 2] > zv - .06))
    b = glue(s, lining(s, c.rim(HEMSIDE)[0], .026, .0030), *lp, col, *cf, overlap(lone, zv - .005, .717, x0=.006), *buttons(lone, [zv - .012, zv - .082], (.0,), r=.0068, tone=1), *[flap(tail, q, x=.098, z=.800, w=.092, h=.018) for q in (1, -1)],
             patch(s, .082, 1.065, lambda u, v: np.minimum(.030 - np.abs(u), .0065 - np.abs(v)), .064, .016, lift=.0024, rough=.05), *cb, shirt_)
    return b

def top_knitvest():
    """a knitted vest with a V neck and ribbed edges, over a white shirt with its collar out"""
    zv = .985; c = room(calm(loose(Shell("sweater"), least=.016), .388), arm=0, elbow=0, cuff=0, body=.005); c.v = c.v + shellnormals(c) * .0065; L = vcut(c, zv, w1=.060); hem = c.v[c.rim(HEMSIDE)[0]]
    v, t, n, holes = cutsleeves(c); s = piece(v, t, N=n); s["at"] = beside(v)
    arms = [binding(v[l], q, .014) for l, q in zip(holes, (1, -1))]
    out = [s, edgeband(c, L, .016), band(hem, [0, 0, 1], .044, out=-.0005, tight=.965, prof=CUFF), *arms]; sh = shirt(pocket=False)[0]; out.append(light(beneath(only(sh, lambda v: (v[:, 2] > zv - .02) | (np.abs(v[:, 0]) > .165)), glue(*out))))
    return glue(*out)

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
    """a polished leather loafer: a low opening with a rolled edge, a stitched seam round the top of the toes, a strap across the instep with a small metal bar in the second colour, a thin sole and a short light sock"""
    import shoes as S_
    u, t, n, op, D = S_.upper(); y = u[:, 1]; v, t, n = clip(u, t, n, .058 + .045 * ss(-.005, -.050, y) - u[:, 2]); n = unit(normals(v, t)); Ls = loops(t); top = max(Ls, key=lambda l: v[l][:, 2].mean())
    body = piece(v, t, N=n, ao=np.where(v[:, 2] < .030, 1.6, 1.)); lining = piece(v - n * .0014, t[:, ::-1], ao=-.30); P = turned(around(v[top], 72, 4), [0, 0, 1]); rim = S_.lip(P, .0028, -.0012); rim["c"][:] = 0
    r = Rays((v, t)); k = np.linspace(-1, 1, 41); a = k * np.pi / 2; yy = -.040 - .060 * np.cos(a) ** 1.3; xx = S_.footline(yy) + .022 * np.sin(a); p, nn, _ = r.hit(np.c_[xx, yy, np.full(41, .3)], [0, 0, -1.]); nn = unit(lap(nn, np.c_[np.arange(40), np.arange(1, 41)], 1., 4)); moc = tube(p + nn * .0010, .0011, 8); moc["ao"] = np.full(len(moc["V"]), -.55)
    k = np.linspace(-1, 1, 17); ys = -.034 + .0015 * k * k; p, nn, _ = r.hit(np.c_[S_.footline(ys) + k * .029, ys, np.full(17, .3)], [0, 0, -1.]); nn = unit(lap(nn, np.c_[np.arange(16), np.arange(1, 17)], 1., 4)); p = p + nn * .0016; p[[0, -1]] -= nn[[0, -1]] * .0030; strap = S_.tape(p, nn, w=.013, h=.0024); strap["c"][:] = 0
    m = p[8] + nn[8] * .0022; bit = tube([m - [.008, 0, 0], m, m + [.008, 0, 0]], .0014, 8); bit["c"][:] = [1., 0, 0]
    so = S_.sole(); so["V"][:, 2] *= .62; so["c"][:] = 0; so["ao"] = np.full(len(so["V"]), -.42)
    A = np.linspace(0, 2 * np.pi, 72, endpoint=False); D = np.c_[np.sin(A), -np.cos(A)]; ring = lambda z, o: np.c_[[.110, .068] + D * (legr(A, z) + o)[:, None], np.full(72, z)]
    zs = np.r_[np.linspace(.056, .128, 9), .134, .139, .141, .140]; sk = rows_([ring(z, .0022 + .0036 * ss(.058, .068, z) + (.0010 if .13 < z < .141 else 0) - (.0026 if i == len(zs) - 1 else 0)) for i, z in enumerate(zs)]); sk["c"][:] = [0, 1., 0]
    sk["ao"] = np.tile(np.r_[np.linspace(.55, 1, 3), np.ones(len(zs) - 3)], 72)      # a light sock to the ankle bone, starting inside the shoe and narrower than its heel, so it never comes through the leather
    ank = rows_([ring(z, .0008 + .0040 * ss(.056, .066, z) - .0008 * ss(.126, .132, z)) for z in np.linspace(.044, .132, 14)]); ank["c"][:] = [0, 0, 1.]; ank["ao"] = np.full(len(ank["V"]), 1.)       # inside the sock and under tights and trouser hems: a dark matt knitted sock (tint.a = 1 in the plain material), so no gap shows when the light sock is hidden; over the tights' lower edge, below the light sock's top and inside it
    return parted(("shoe", mirrored(glue(so, body, lining, rim, moc, strap, bit, ank))), ("sock", mirrored(sk)))

# what the dress wears with its own piece: [piece, material, colour], or the dress's own when left out
WITH = {"dress-fest": [["top-blouse"], ["bot-maxi"]], "dress-velvet": [["top-blouse"], ["bot-maxi"]]}
PIECES = [
    ("top-shirt", top_shirt, "cloth", ["upper", "fore", "yoke"], dict(stuff="poplin", seam=[.012, .004])),
    ("top-blazer", top_blazer, "cloth", ["upper", "fore", "yoke"], dict(stuff="wool", worn=.6, seam=[.006, .003], hang=.10)),
    ("top-knitvest", top_knitvest, "knit", ["upper", "fore", "yoke"], {}),
    ("dress-fest", dress_fest, "cloth", ["upper", "fore", "legs"], dict(stuff="satin", seam=[0, 0], **{"with": WITH["dress-fest"]})),
    ("top-velvetblazer", None, "cloth", ["upper", "fore", "yoke"], dict(of="top-blazer", stuff="velvet", seam=[.006, .003], hang=.10)),
    ("dress-velvet", None, "cloth", ["upper", "fore", "legs"], dict(of="dress-fest", stuff="velvet", seam=[0, 0], **{"with": WITH["dress-velvet"]})),
    ("shoe-loafer", loafer, "plain", ["feet"], {}),
]
