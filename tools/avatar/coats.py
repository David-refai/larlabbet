"""Coats, jackets and more tops (David 2026-12-23: many more clothes, in sections). Each is a top: one at a time, with what shows under it.
build.py reads PIECES at the end: (name, function, material, what it hides, more of wearit()'s arguments)."""
from clothes import *
from collars import *
import hoods
from scipy.ndimage import minimum_filter1d

def room(c, arm=.005, body=.006, elbow=.010, cuff=.012, sleeve=.388):
    """clothes are not painted on: the shell stands further off the body. The sleeves get room at the elbow and over the cuff, where the cloth gathers, and the body falls loose below the chest. Shoulders and neck stay, as long hair and head cloths lie on them.
    A shell from tailor.py is loose already and has its own folds, so there it is only half as much, and nothing at the elbow and the cuff"""
    if c.flat is not None: arm, body, elbow, cuff = arm * .5, body * .5, 0, 0
    n = shellnormals(c); z, a = c.v[:, 2], along(c.v); out = np.where(c.arm, ss(.03, .10, a) * (arm + elbow * np.exp(-((a - .225) / .045) ** 2) + cuff * np.exp(-((a - (sleeve - .045)) / .030) ** 2) * fall(a, sleeve - .012, sleeve)), body * ss(1.13, .98, z))
    c.v = c.v + n * out[:, None]; return c.smooth_(3)
def shellnormals(c): return unit(normals(c.v, quads2tris(c.v, c.q)))
def puffed(c, pitch=.070, arm=.060, depth=.0095, base=.0065, top=1.215, z0=.80, cuff=.388):
    """a padded jacket: the cloth stands out from the shell and swells between the stitched lines. Rings round the body every `pitch` metres from the hem up, round the sleeves every `arm` metres down from the shoulder"""
    n = shellnormals(c); z, a = c.v[:, 2], along(c.v); ph = np.where(c.arm, (a - .02) / arm, (z - z0) / pitch); b = np.abs(np.sin(np.pi * ph)) ** .38
    k = fall(z, top - .03, top + .02) * np.where(c.arm, fall(a, cuff - .045, cuff - .010), ss(z0 - .005, z0 + .025, z)) + 0 * z; k = np.maximum(k, .35)
    lift = (base + depth * b) * k; lift *= np.where(c.arm, 1., 1 - .35 * ss(1.12, 1.20, z))           # less over the shoulders, where long hair and head cloths lie
    ang = np.arctan2(c.v[:, 0], c.v[:, 1] - .02) + 3 * a; near = np.exp(-((np.abs((ph + .5) % 1 - .5)) * np.where(c.arm, arm, pitch) / .010) ** 2); lift = lift * (1 - .30 * near * (.5 + .5 * np.sin(ang * 26)))      # the padding is pulled into small puckers along each stitched line
    c.v = c.v + n * lift[:, None]; c.lines = .58 + .42 * ss(.0, .55, b); c.stitch = np.clip(.030 + np.where(c.arm, arm, pitch) / np.pi * np.sin(np.pi * ph), 0, .06) / .06; return c
def quilted_at(c, v, was, pitch, z0):
    """the shade and the stitched lines of a padded vest at its points v, that were at `was` when it was padded: round the armhole they have been moved, and there the lines run on level"""
    k = cKDTree(c.v).query(was)[1]; m = ss(.001, .005, np.linalg.norm(v - was, axis=1)); p = np.sin(np.pi * (v[:, 2] - z0) / pitch); return c.lines[k] + (.58 + .42 * ss(.0, .55, np.abs(p) ** .38) - c.lines[k]) * m, c.stitch[k] + (np.clip(.030 + pitch / np.pi * p, 0, .06) / .06 - c.stitch[k]) * m
def frontline(sh, top, low, w=.0055, lift=.0026, n=150, metal=0.):
    """the zip down the middle of the front: a narrow raised strip with a dark groove in its middle. It runs straight on over the grooves of a padded jacket"""
    r = Rays((sh["V"], sh["T"])); u = np.array([-1.6, -1., -.6, -.15, 0, .15, .6, 1., 1.6]); z = np.linspace(low, top, n); X, Z = np.meshgrid(u * w, z, indexing="ij"); p, m = onfront(r, X, Z, 0); p, m = p.reshape(len(u), n, 3), m.reshape(len(u), n, 3); k = .0040 / (z[1] - z[0])
    p[..., 1] = gaussian_filter1d(minimum_filter1d(gaussian_filter1d(p[..., 1], 1, axis=0, mode="nearest"), 2 * int(k) + 1, axis=1, mode="nearest"), k, axis=1, mode="nearest"); m = unit(gaussian_filter1d(np.repeat(m.mean(0)[None], len(u), 0), 2 * k, axis=1, mode="nearest"))
    up = np.array([-.0012, lift * .7, lift, lift * .6, lift * .35, lift * .6, lift, lift * .7, -.0012]); V = (p + m * up[:, None, None]).reshape(-1, 3); T = grid(len(u), n); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]
    ao = np.repeat([-.70, 1., 1., -.55, -.35, -.55, 1., 1., -.70], n); return piece(V, T, ao=ao, uv=np.ones((len(V), 2)), c=metal * np.repeat([0, 0, 1., 1., 1., 1., 1., 0, 0], n)), p[4], m[4]
def pull(c, n, L=.024):
    """the zip's pull, hanging from its top"""
    d = unit(np.array([0, 0, -1.]) - n * (n @ [0, 0, -1.])); P = c + n * .004 + d * np.linspace(0, L, 6)[:, None] + n * (.0015 * np.sin(np.linspace(0, np.pi, 6)))[:, None]; return tube(P, np.r_[.0022, np.full(4, .0030), .0022], 8, c=1.)
def top_puffer():
    """a padded winter jacket, zipped up, with a standing collar, elastic cuffs and hem"""
    c = room(calm(loose(Shell("coat"), least=.022), .388)); S = toneck(c); hem = c.v[c.rim(HEMSIDE)[0]]; wr = [c.v[c.rim(side(s))[0]] for s in (1, -1)]
    puffed(c); s = c.p(); s["uv"] = np.c_[c.stitch, np.ones(len(c.v))]; s["ao"] = c.lines
    col, dark = upright(S, s); zp, mid, mn = frontline(glue(s, col), S[:, 2].min() + .036, hem[:, 2].mean() + .012)
    hemb = plainband(hem, [0, 0, 1], .030, out=.010, tight=.97, n=110); cf = [plainband(w, FORE * [q, 1, 1], .028, out=.006, tight=.92, n=56) for w, q in zip(wr, (1, -1))]
    return glue(s, dark, zp, col, hemb, *cf, pull(mid[-1], mn[-1]))

def under_sleeves(inn=.100):
    """the sleeves of the plain long-sleeved shirt under a vest, in the third colour (off-white), with their cuffs. The vest is closed up to the neck, so nothing else of the shirt shows"""
    c = calm(loose(Shell("longtee")), .392); cf = [band(c.v[c.rim(side(s))[0]], FORE * [s, 1, 1], .038, out=-.0015, tight=.95, n=56, prof=CREW) for s in (1, -1)]; c.cut(np.abs(c.v[:, 0]) > inn); p = c.p(); p["uv"][:] = 1.; p = glue(p, *cf); p["c"][:, :2] = [0, 1.]; return p
def binding(L, s, h=.014):
    """a soft edge round an armhole, turned in towards the body"""
    P = np.asarray(L); q = P - P.mean(0); d = np.linalg.svd(q)[2][2]; d = d if d[0] * s > 0 else -d; return plainband(P, d, h, out=.005, tight=1., n=72)
def over_shirt(vest, shirt):
    """a vest and what is worn under it, as two parts: the edge of the vest lies on the shoulder, and a lifted arm turns it less than the sleeve that comes out of it (app/src/avatar/moves/yoke.ts)"""
    n = len(vest["T"]) * 3; return dict(glue(vest, shirt), parts=[["vest", 0, n], ["shirt", n, -1]])
def top_vest():
    """a padded vest, zipped up, over a long-sleeved shirt"""
    c = room(calm(loose(Shell("coat"), least=.024), .388), arm=0, elbow=0, cuff=0); S = toneck(c); hem = c.v[c.rim(HEMSIDE)[0]]; puffed(c, base=.0085)
    v, t, n, holes, was = vestholes(c); lines, stitch = quilted_at(c, v, was, .070, .80); s = piece(v, t, N=n, uv=np.c_[stitch, np.ones(len(v))], ao=lines); s["at"] = beside(v)
    col, dark = upright(S, s, back=.046, front=.038); zp, mid, mn = frontline(glue(s, col), S[:, 2].min() + .032, hem[:, 2].mean() + .012)
    hemb = plainband(hem, [0, 0, 1], .026, out=.011, tight=.97, n=110); arms = [binding(v[l], q) for l, q in zip(holes, (1, -1))]
    return over_shirt(glue(s, dark, zp, col, hemb, *arms, pull(mid[-1], mn[-1])), beneath(under_sleeves(), glue(s, *arms)))

def sleevezip(sh, s=1, a=.090, L=.060):
    """a small zipped pocket on the upper sleeve (bomber jackets): a dark strip that runs down the arm on its outer side"""
    r = Rays((sh["V"], sh["T"])); c, d, o, b = armline(np.linspace(a, a + L, 24)); P = c + o * .2; P = P * [s, 1, 1]; D = -(o * [s, 1, 1]); p, n, ok = r.hit(P, D); W = np.cross(d * [s, 1, 1], n)
    V = np.stack([p + n * .0018 + W * .0028, p + n * .0026, p + n * .0018 - W * .0028], 1).reshape(-1, 3); T = grid(24, 3); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f * n[T[:, 0] // 3]).sum() > 0 else T[:, ::-1]; return piece(V, T, ao=np.tile([-.55, -.40, -.55], 24), uv=np.ones((len(V), 2)))
def top_bomber():
    """a bomber jacket, zipped up, smooth and a little padded, with ribbed collar, cuffs and a wide ribbed hem, slanted pockets and a zipped pocket on the sleeve"""
    c = room(calm(loose(Shell("sweater"), least=.022), .388)); S = toneck(c); hem = c.v[c.rim(HEMSIDE)[0]]; wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]
    n = shellnormals(c); z, a = c.v[:, 2], along(c.v); c.v = c.v + n * (.0045 * fall(z, 1.17, 1.22) + np.where(c.arm, .007 * np.exp(-((a - .335) / .045) ** 2), .011 * np.exp(-((z - .845) / .050) ** 2)))[:, None]; c.smooth_(4); s = c.p()
    col, dark = ribneck(S, s); zp, mid, mn = frontline(glue(s, col), S[:, 2].min() + .026, hem[:, 2].mean() + .004, w=.0045, metal=1.)
    hb = band(hem, [0, 0, 1], .060, out=-.001, tight=.94, prof=CUFF); cf = [band(w, FORE * [q, 1, 1], .045, out=-.001, tight=.90, n=56, prof=CUFF) for w, q in zip(wr, (1, -1))]
    return glue(s, dark, zp, col, hb, *cf, *[welt(s, q, x=.098, z=.905) for q in (1, -1)], sleevezip(s, 1), pull(mid[-1], mn[-1]))

def tab(sh, x0, z1, w, H, point=0., lift=.0050):
    """the flap itself, from its upper edge z1: a net whose rows follow the lower edge, so that the edge is clean however it slants. It is as thick as cloth: at the edges it goes straight down to what it lies on (`foot`)"""
    r = Rays((sh["V"], sh["T"])); e = np.r_[0, 0, .0009, .0026]; us = np.r_[e, np.linspace(.0050, w - .0050, 31), w - e[::-1]] - w / 2; L = H + point * (1 - np.abs(us) / (w / 2)); vs = np.stack([np.r_[e, np.linspace(.0045, l - .0045, 12), l - e[::-1]] for l in L]); nu, nv = vs.shape
    p, n = onfront(r, x0 + np.repeat(us, nv), z1 - vs.ravel(), 0); T = grid(nu, nv); E = edges_of(T); p[:, 1:2] = lap(p[:, 1:2], E, 1., 12); n = unit(lap(n, E, 1., 12)); i, j = (q.ravel() for q in np.meshgrid(np.arange(nu), np.arange(nv), indexing="ij")); k = np.minimum.reduce([i, nu - 1 - i, j, nv - 1 - j])
    V = p + n * np.array([-.0012, lift - .0013, lift - .0003, lift])[np.minimum(k, 3)][:, None]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]; return piece(V, T, ao=-np.where(k < 2, .80, 1.))
def flap(sh, s, x=.095, z=.700, w=.090, h=.085, point=0., knob=None):
    """a pocket with a flap over it; point = how far the flap's lower edge comes down in its middle, knob = the tone of a button on the flap"""
    box = lambda u, v, W, H: np.minimum(W / 2 - np.abs(u), H / 2 - np.abs(v)); out = [patch(sh, s * x, z, lambda u, v: box(u, v, w, h), w + .004, h + .004, lift=.0030, rough=.10)]
    H = .030; fl = tab(glue(sh, out[0]), s * x, z + h / 2 - .010 + H / 2, w + .006, H, point); out.append(fl)
    if knob is not None: out += buttons(glue(sh, fl), [z + h / 2 - .010 - H / 2 - point * .55], (s * x,), r=.0042, tone=knob)
    return glue(*out)
def parkashell():
    c = room(calm(loose(Shell("coat-mid"), least=.024), .388)); S = toneck(c); wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]; n = shellnormals(c); z = c.v[:, 2]; c.v = c.v + n * (.0050 * fall(z, 1.17, 1.22) + .002)[:, None]; c.smooth_(2); cinched(c, .835); return c, S, wr
def parkacollar(S, s): return upright(S, s, back=.038, front=.040, thick=.0052, rolls=1, lean=.04)
def top_parka():
    """a parka to the middle of the thigh: zipped, with a flap over the zip, a drawstring at the waist, two big pockets, and a lined hood that hangs down the back as cloth does (hoods.py)"""
    c, S, wr = parkashell(); s = longat(c, c.p()); tail = lone = s; draw = plainband(loopat(s, .845), [0, 0, 1], .020, out=.0022, tight=1., n=110)
    col, dark = parkacollar(S, s); zp, mid, mn = frontline(glue(lone, col), S[:, 2].min() + .032, .606, w=.011, lift=.0034)
    d = hoods.saved("parka"); h = hoods.sewn(d, lined=(0., .13)); h = glue(hoods.seenpart(h, (s["V"], s["T"]), (col["V"], col["T"]), (P0, T0)), *hoods.cords(d, glue(s, h))); s = hoods.shaded_(s, h); cf = [plainband(w, FORE * [q, 1, 1], .030, out=.003, tight=.92, n=56) for w, q in zip(wr, (1, -1))]
    b = glue(s, lining(s, c.rim(HEMSIDE)[0], .030, .0036), draw, dark, col, zp, *cf, *[flap(tail, q) for q in (1, -1)], *[welt(s, q, x=.105, z=.960) for q in (1, -1)]); return dict(glue(b, h), parts=[["parka", 0, len(b["T"]) * 3], ["hood", len(b["T"]) * 3, -1]])

def zipshell(): c = room(loose(Shell("hoodie")), sleeve=.385); c.smooth_(14, fall(np.abs(c.v[:, 0]), .012, .05) * ss(.95, 1.02, c.v[:, 2]) * ~c.arm); return c, toneck(c)
def top_ziphood():
    """a hoodie zipped all the way up, with pockets at the sides instead of the big one in front, and a hood with white cords that hangs down the back as cloth does"""
    c, S = zipshell(); s = c.p(); d = hoods.saved("ziphood"); h = hoods.sewn(d, lined=(0., 0.)); h = glue(hoods.seenpart(h, (s["V"], s["T"]), (P0, T0)), *hoods.cords(d, glue(s, h), L=.095, stop=False)); s = glue(hoods.shaded_(s, h), hoods.tape(S)); hem = c.v[c.rim(HEMSIDE)[0]]
    zp, mid, mn = frontline(s, S[:, 2].min() - .002, hem[:, 2].mean() + .004, w=.0042, metal=1.)
    b = glue(s, band(hem, [0, 0, 1], .050, out=-.001, tight=.955, prof=CUFF), *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .040, out=-.001, tight=.90, n=56, prof=CUFF) for q in (1, -1)], zp, *[welt(s, q, x=.098, z=.880) for q in (1, -1)], pull(mid[-1], mn[-1]))
    return dict(glue(b, h), parts=[["hoodie", 0, len(b["T"]) * 3], ["hood", len(b["T"]) * 3, -1]])

def buttons(sh, zs, xs=(0.,), r=.0058, tone=0.):
    """buttons sewn on the front: tone 0 = a darker shade of the cloth (horn on a coat), 1 = the second colour (copper on denim), 2 = the light third colour"""
    rr = Rays((sh["V"], sh["T"])); out = []
    for z in zs:
        for x in xs:
            p, nn = onfront(rr, np.array([x]), np.array([z]), 0); b = button(p[0] + nn[0] * .0034, nn[0], r=r, h=.0021); k = len(b["V"]); b["c"][:] = [1. if tone == 1 else 0, 1. if tone == 2 else 0, .15]
            if tone == 0: b["ao"] = np.full(k, -.50)
            out.append(b); a = np.linspace(0, 2 * np.pi, 4, endpoint=False) + .78; u = unit(np.cross(nn[0], [0, 0, 1.])); v = np.cross(nn[0], u)
            for q in a: out.append(tube([p[0] + nn[0] * .0046 + (u * np.cos(q) + v * np.sin(q)) * r * .30 + nn[0] * d for d in (-.0004, .0004)], .0007, 6, b=b["c"][0, 0], c=b["c"][0, 1]) | dict(ao=np.full(14, -.18)))
    return out
def jumper(show):
    """the white roll-neck jumper under an open coat: only the part that shows"""
    c = calm(loose(Shell("longtee")), .392); S = toneck(c); p = c.p(); p["uv"][:] = 1.; q = glue(trim(p, show(p["V"])), *rollneck(S, p, back=.046, front=.040, thick=.0036)); q["c"][:, :2] = [0, 1.]; return q
def top_coat():
    """a long wool coat to above the knee, double-breasted, with a collar and lapels, two rows of buttons and flap pockets, over a white roll-neck jumper"""
    c = room(calm(loose(Shell("coat-long"), least=.024), .388), body=.004); S = toneck(c, neckseam(clear=.015), clear=.015); wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]
    n = shellnormals(c); z = c.v[:, 2]; c.v = c.v + n * (.0040 * fall(z, 1.17, 1.22) + .002)[:, None]; c.smooth_(2); s = longat(c, c.p()); x = .045; low = 1.050; O = Opening(S, s, left=(-x, low))
    cf = [plainband(w, FORE * [q, 1, 1], .045, out=.003, tight=.95, n=56) for w, q in zip(wr, (1, -1))]; cb = [b for w, q in zip(wr, (1, -1)) for b in buttons(glue(s, cf[0 if q > 0 else 1]), [w[:, 2].mean() + .022], (w[:, 0].mean() + q * .014,), r=.0050)]
    return put(O.cut(s), lining(s, c.rim(HEMSIDE)[0], .030, .0036), O.stand(), *O.lapel(-1), *O.lapel(1), *O.collar(), ledge([(-x, .524), (-x, low)], s, -1), *cf, *cb, *[flap(s, q, x=.100, z=.720, h=.020) for q in (1, -1)], *buttons(s, [1.010, .915, .820], (-.028, .028), r=.0075), jumper(O.shows))
def top_denim():
    """a denim jacket buttoned up, with a shirt collar, two chest pockets with flaps, a waistband and buttoned cuffs"""
    c = room(calm(loose(Shell("jacket"), least=.020), .388)); S = toneck(c); hem = c.v[c.rim(HEMSIDE)[0]]; wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]; s = c.p(); strip = plait(s, S[:, 2].min() - .0005, hem[:, 2].mean() + .010); lone = glue(s, strip)
    wb = plainband(hem, [0, 0, 1], .040, out=.002, tight=.98, n=110); cf = [plainband(w, FORE * [q, 1, 1], .040, out=.002, tight=.94, n=56) for w, q in zip(wr, (1, -1))]
    cb = [b for w, q in zip(wr, (1, -1)) for b in buttons(glue(s, cf[0 if q > 0 else 1]), [w[:, 2].mean() + .010], (w[:, 0].mean() + q * .010,), r=.0045, tone=1)]
    return put(s, strip, wb, *cf, *collar(S, lone, s, thick=.0036), *[flap(s, q, x=.072, z=1.065, w=.062, h=.060, point=.012, knob=1) for q in (1, -1)], *buttons(lone, [1.232, 1.150, 1.068, .986, .904], r=.0055, tone=1), *cb)

# ---------- tops ----------
def edgeband(c, L, h=.018, prof=CUFF, n=200):
    """a ribbed band along any closed edge of a shell, lying in the cloth's own surface and going in from the edge. At the tip of a V its two sides meet in a seam down the middle"""
    P = around(c.v[L], n, 10); w = (fall(P[:, 2], P[:, 2].min() + .10, P[:, 2].min() + .17) * (P[:, 1] < 0))[:, None]; P = P + (around(c.v[L], n, 0) - P) * w; N, _ = skin(P); t = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); tr = cKDTree(c.v); d = np.array([c.v[tr.query_ball_point(p, .022)].mean(0) - p for p in P]); d = d - N * (d * N).sum(1, keepdims=True) - t * (d * t).sum(1, keepdims=True)
    for _ in range(6): d = .25 * np.roll(d, 1, 0) + .5 * d + .25 * np.roll(d, -1, 0)
    d = -unit(d); q = np.sign(P[:, 0]); tip = fall(np.abs(P[:, 0]), h * .5, h * 1.6) * (P[:, 1] < 0) * (P[:, 2] < P[:, 2].min() + .16)
    d = unit(d * (1 - tip)[:, None] + np.c_[-q, 0 * q, 0 * q] * tip[:, None]); k = len(prof); V = np.stack([P + d * (-a * h) + N * o for a, o in prof], 1); m = np.repeat((tip > 0)[:, None], k, 1) & (V[..., 0] * q[:, None] < .0002); V[..., 0] = np.where(m, q[:, None] * .0002, V[..., 0]); V[..., 2] -= .004 * (tip * fall(P[:, 2] - P[:, 2].min(), .001, .006))[:, None]; V = V.reshape(-1, 3)
    ln = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1).sum(); return ribbed(V, n, k, max(8, round(ln / .0082)), (0, 0), lambda v: skin(v)[0])
BAND = np.array([(-.12, -.0040), (.01, .0014), (.08, .0032), (.18, .0040), (.30, .0044), (.42, .0045), (.58, .0045), (.70, .0044), (.82, .0040), (.92, .0032), (.98, .0016), (1., -.0008), (.97, -.0034), (.60, -.0040)])
def buttonband(c, L, r, low, w=.0125, ribs=.0082):
    """the knitted band of a cardigan, all in one piece: up the front from the hem, along one side of the V, round the neck and down the other side, where its end lies under the front. L = the edge that vcut(c, zv, w0=w) gave, r = Rays of the cloth before the cut. Also gives a measure of places: how far inside the band's middle line they lie"""
    P = around(c.v[L], 420, 3); P = np.roll(P, -np.argmin(P[:, 2] + 9 * (P[:, 1] > 0) + 9 * (np.abs(P[:, 0]) > .004)), 0); P = P if P[40, 0] > 0 else P[::-1]; zv = P[:, 2].min(); P = P[(P[:, 1] > 0) | (P[:, 2] > zv + .004)]
    N, _ = skin(P); d = np.cross(N, unit(np.gradient(P, axis=0))); d = unit(d if d[0, 0] < 0 else -d); a = np.r_[low + .0002, low + .0006, low + .0020, np.arange(low + .006, zv, .005)]; b = zv - .0045 * np.arange(4); O = [0, -1., 0]
    Q = np.r_[np.c_[a * 0 + w, a * 0, a], P, np.c_[b * 0 - w, b * 0, b]]; D = np.r_[np.tile([-1., 0, 0], (len(a), 1)), d, np.tile([1., 0, 0], (4, 1))]; M = np.r_[np.tile(O, (len(a), 1)), N, np.tile(O, (4, 1))]; z = Q[:, 2]; m = len(Q); first = np.arange(m) < m / 2
    g = (Q[:, 1] < .02) * fall(z, 1.16, 1.21); f = (fall(z, zv + .05, zv + .10) * g)[:, None]; D = unit(D * (1 - f) + np.sign(D[:, :1]) * [[1., 0, 0]] * f)      # g: here it lies in the front of the cloth, f: here it goes straight up
    X = Q[:, None] + D[:, None] * BAND[:, :1] * (2 * w * (.84 + .16 * g))[:, None, None]; p, n = onfront(r, X[..., 0], X[..., 2], 0); g = g[:, None, None]; X = X * (1 - g) + p.reshape(X.shape) * g; n = unit(M[:, None] * (1 - g) + n.reshape(X.shape) * g)
    for _ in range(6): X[1:-1] = .25 * X[:-2] + .5 * X[1:-1] + .25 * X[2:]; n[1:-1] = unit(.25 * n[:-2] + .5 * n[1:-1] + .25 * n[2:])
    o = BAND[:, 1] + np.where(first, .0034 * fall(z, zv + .06, zv + .12) * ss(zv - .05, zv - .015, z), -.0010 * fall(z, zv, zv + .05))[:, None]; o[0] = -.002; V = X + n * o[..., None]
    p = sheet(V, n, ao=1.); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X[:, 6], axis=0), axis=1))]; k = len(BAND); p["uv"] = np.c_[np.repeat(ln / ribs / 256, k), np.tile(np.linspace(0, 1, k), m)]; p["c"][:, 2] = 1; tr = cKDTree(X[:, 6]); return p, lambda v: ((v - X[tr.query(v)[1], 6]) * D[tr.query(v)[1]]).sum(1)
def top_cardigan():
    """a knitted cardigan with a deep V at the neck and a knitted band with buttons down the front, over a white T-shirt"""
    c = room(calm(loose(Shell("sweater"), least=.018), .388)); zv = .985; whole = (c.v.copy(), quads2tris(c.v, c.q)); L = vcut(c, zv, w0=.0125, w1=.060); P = c.v[L]; k = np.maximum(ss(zv + .10, zv + .17, P[:, 2]), P[:, 1] > .02)[:, None]; fitted(c, L, P + (relaxed(P, 14) - P) * k, .030); s = c.p(); hem = c.v[c.rim(HEMSIDE)[0]]
    hb = band(hem, [0, 0, 1], .050, out=-.001, tight=.965, prof=CUFF); low = hb["V"][:, 2][(np.abs(hb["V"][:, 0]) < .01) & (hb["V"][:, 1] < 0)].min() + .001; nb, inn = buttonband(c, L, Rays(whole, (hb["V"], hb["T"])), low); on = glue(s, hb, nb)
    out = [on, *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .045, out=-.001, tight=.90, n=56, prof=CUFF) for q in (1, -1)], *buttons(on, np.linspace(zv - .004, low + .024, 5), r=.0062, tone=1)]
    return glue(*out, undertee(on, lambda v: np.where((v[:, 1] < .045) & (v[:, 2] > zv + .02), inn(v) - .006 * ss(1.20, 1.25, v[:, 2]), -.01)))

def top_turtle():
    """a knitted jumper with a high, folded neck"""
    c = room(calm(loose(Shell("sweater")), .388)); S = toneck(c); s = c.p(); hem = c.v[c.rim(HEMSIDE)[0]]
    return glue(s, band(hem, [0, 0, 1], .050, out=-.001, tight=.965, prof=CUFF), *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .060, out=-.001, tight=.90, n=56, prof=CUFF) for q in (1, -1)], *rollneck(S, s))
def top_sweat():
    """a big, soft sweatshirt that hangs low, with a wide ribbed hem, cuffs and a round neck"""
    c = room(calm(loose(Shell("hoodie"), least=.016), .385), body=.009, cuff=.014); toneck(c, neckseam(1.250, 1.289, 1.297, .011), clear=.011, reach=.11); s = c.p(); hem = c.v[c.rim(HEMSIDE)[0]]
    return glue(s, band(hem, [0, 0, 1], .056, out=.001, tight=.94, prof=CUFF), *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .050, out=-.001, tight=.88, n=56, prof=CUFF) for q in (1, -1)], crewneck(s))
def top_polo():
    """a polo shirt: short sleeves with a knitted band, a soft knitted collar folded down round the neck and a short strip with two buttons"""
    c = calm(loose(Shell("tee")), .170); S = toneck(c); s = c.p(); s = glue(s, lining(s, c.rim(HEMSIDE)[0], .020, .0026)); top = S[:, 2].min(); strip = plait(s, top - .001, top - .105, w=.0135, lift=.0016, seam=.016); on = glue(s, strip)
    return put(s, *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .022, out=-.0015, tight=.95, n=56, prof=[(.42, -.0030), *CREW]) for q in (1, -1)], strip, *collar(S, on, s, back=.026, front=.018, fall_=.040, point=.054, spread=.62, thick=.0026, stitch=None), *buttons(on, [top - .026, top - .062], r=.0050, tone=2))

PIECES = [
    ("top-puffer", top_puffer, "cloth", ["upper", "fore", "yoke"], dict(seam=[.030, 0], stuff="nylon")),
    ("top-bomber", top_bomber, "cloth", ["upper", "fore", "yoke"], dict(seam=[.007, .003])),
    ("top-parka", top_parka, "cloth", ["upper", "fore", "yoke"], dict(seam=[.006, .003], hang=.12, hood=2, over=[.540, .027])),
    ("top-turtle", top_turtle, "knit", ["upper", "fore", "yoke"], {}),
    ("top-sweat", top_sweat, "cloth", ["upper", "fore"], dict(seam=[.007, .003], stuff="fleece")),
    ("top-polo", top_polo, "cloth", ["upper", "yoke"], dict(seam=[.016, .003], stuff="jersey")),
    ("top-ziphood", top_ziphood, "cloth", ["upper", "fore", "yoke"], dict(seam=[.007, .003], hood=2, stuff="fleece")),
    ("top-cardigan", top_cardigan, "knit", ["upper", "fore"], {}),
    ("top-coat", top_coat, "cloth", ["upper", "fore", "yoke"], dict(seam=[.006, .003], hang=.14, stuff="wool", over=[.455, .025])),
    ("top-denim", top_denim, "cloth", ["upper", "fore", "yoke"], dict(seam=[.006, .003], stuff="denim")),
    ("top-vest", top_vest, "cloth", ["upper", "fore", "yoke"], dict(seam=[.030, 0], stuff="nylon")),
]
