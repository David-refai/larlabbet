"""Coats, jackets and more tops (David 2026-12-23: many more clothes, in sections). Each is a top: one at a time, with what shows under it.
build.py reads PIECES at the end: (name, function, material, what it hides, more of wearit()'s arguments)."""
from clothes import *
from collars import *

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
def frontline(sh, top, low, w=.0055, lift=.0026, n=60, metal=0.):
    """the zip down the middle of the front: a narrow raised strip with a dark groove in its middle"""
    r = Rays((sh["V"], sh["T"])); u = np.array([-1.6, -1., -.6, -.15, 0, .15, .6, 1., 1.6]); z = np.linspace(low, top, n); X, Z = np.meshgrid(u * w, z, indexing="ij"); p, m = onfront(r, X, Z, 0); p, m = p.reshape(len(u), n, 3), m.reshape(len(u), n, 3)
    up = np.array([-.0008, lift * .7, lift, lift * .6, lift * .35, lift * .6, lift, lift * .7, -.0008]); V = (p + m * up[:, None, None]).reshape(-1, 3); T = grid(len(u), n); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]
    ao = np.repeat([-.70, 1., 1., -.55, -.35, -.55, 1., 1., -.70], n); return piece(V, T, ao=ao, uv=np.ones((len(V), 2)), c=metal * np.repeat([0, 0, 1., 1., 1., 1., 1., 0, 0], n)), p[4], m[4]
def pull(c, n, L=.024):
    """the zip's pull, hanging from its top"""
    d = unit(np.array([0, 0, -1.]) - n * (n @ [0, 0, -1.])); P = c + n * .004 + d * np.linspace(0, L, 6)[:, None] + n * (.0015 * np.sin(np.linspace(0, np.pi, 6)))[:, None]; return tube(P, np.r_[.0022, np.full(4, .0030), .0022], 8, c=1.)
def slot(sh, s, **k):
    """a pocket that closes with a hidden zip: a dark slanted slit"""
    w = welt(sh, s, **k); w["c"][:] = 0; w["ao"] = np.full(len(w["V"]), -.42); return w
def top_puffer():
    """a padded winter jacket, zipped up, with a standing collar, elastic cuffs and hem"""
    c = room(calm(loose(Shell("coat"), least=.022), .388)); S = toneck(c); hem = c.v[c.rim(HEMSIDE)[0]]; wr = [c.v[c.rim(side(s))[0]] for s in (1, -1)]
    puffed(c); s = c.p(); s["uv"] = np.c_[c.stitch, np.ones(len(c.v))]; s["ao"] = c.lines
    col, dark = upright(S, s); zp, mid, mn = frontline(glue(s, col), S[:, 2].min() + .036, hem[:, 2].mean() + .012)
    hemb = plainband(hem, [0, 0, 1], .030, out=.010, tight=.97, n=110); cf = [plainband(w, FORE * [q, 1, 1], .028, out=.006, tight=.92, n=56) for w, q in zip(wr, (1, -1))]
    return glue(s, dark, zp, col, hemb, *cf, pull(mid[-1], mn[-1]))

def under_sleeves(inn=.100):
    """the sleeves of the plain long-sleeved shirt under a vest, in the third colour (off-white), with their cuffs. The vest is closed up to the neck, so nothing else of the shirt shows"""
    c = calm(loose(Shell("longtee")), .392); cf = [band(c.v[c.rim(side(s))[0]], FORE * [s, 1, 1], .022, out=-.0015, tight=.95, n=56, prof=CREW) for s in (1, -1)]; c.cut(np.abs(c.v[:, 0]) > inn); p = c.p(); p["uv"][:] = 1.; p = glue(p, *cf); p["c"][:, :2] = [0, 1.]; return p
def binding(L, s, h=.014):
    """a soft edge round an armhole, turned in towards the body"""
    P = np.asarray(L); q = P - P.mean(0); d = np.linalg.svd(q)[2][2]; d = d if d[0] * s > 0 else -d; return plainband(P, d, h, out=.005, tight=1., n=72)
def top_vest():
    """a padded vest, zipped up, over a long-sleeved shirt"""
    c = room(calm(loose(Shell("coat"), least=.024), .388), arm=0, elbow=0, cuff=0); S = toneck(c); hem = c.v[c.rim(HEMSIDE)[0]]; puffed(c, base=.0085); lines, stitch = c.lines, c.stitch
    v, t, n, holes = cutsleeves(c); k = cKDTree(c.v).query(v)[1]; s = piece(v, t, N=n, uv=np.c_[stitch[k], np.ones(len(v))], ao=lines[k]); s["at"] = beside(v)
    col, dark = upright(S, s, back=.046, front=.038); zp, mid, mn = frontline(glue(s, col), S[:, 2].min() + .032, hem[:, 2].mean() + .012)
    hemb = plainband(hem, [0, 0, 1], .026, out=.011, tight=.97, n=110); arms = [binding(v[l], q) for l, q in zip(holes, (1, -1))]
    return glue(s, dark, zp, col, hemb, *arms, pull(mid[-1], mn[-1]), under_sleeves())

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

def coattail(hem=.600, top=.835, more=.018, fold_=.010):
    """the part of a long coat below the waist: the short skirt's cloth, let out so that it hangs over trousers and both skirts, and cut at `hem`"""
    c = skirtshell("short"); z = c.v[:, 2]; d = c.v[:, :2] - AXIS; r = np.hypot(*d.T); c.v[:, :2] = AXIS + d * ((r + .002 + more * ss(.80, .66, z)) / r)[:, None]
    f = (z <= top + .002); c.cut(f); h = c.v[:, 2] - hem; v, t, n = clip(c.v, quads2tris(c.v, c.q), normals(c.v, quads2tris(c.v, c.q)), h); L = loops(t); low = min(L[:2], key=lambda l: v[l, 2].mean())
    p = drawnin(soft(piece(v, t, N=n), t)); p["uv"] = np.c_[np.minimum(edgedist(v, t, low), .06) / .06, np.ones(len(v))]; m = v[low].mean(0); inn = inside(p, low, [(lambda q: m + (q - m) * [.994, .994, 1] + [0, 0, .003], .45), (lambda q: m + (q - m) * [.990, .990, 1] + [0, 0, fold_], .40)]); return glue(p, inn), v, t
def flap(sh, s, x=.095, z=.700, w=.090, h=.085, point=0., knob=None):
    """a pocket with a flap over it; point = how far the flap's lower edge comes down in its middle, knob = the tone of a button on the flap"""
    box = lambda u, v, W, H: np.minimum(W / 2 - np.abs(u), H / 2 - np.abs(v)); out = [patch(sh, s * x, z, lambda u, v: box(u, v, w, h), w + .004, h + .004, lift=.0030, rough=.10)]
    H = .030; fl = patch(glue(sh, out[0]), s * x, z + h / 2 - .010, lambda u, v: np.minimum(box(u, v + point / 2, w + .006, H + point), v + H / 2 + point * (1 - np.abs(u) / ((w + .006) / 2))), w + .010, H + point + .004, lift=.0050, rough=.06); out.append(fl)
    if knob is not None: out += buttons(glue(sh, fl), [z + h / 2 - .010 - H / 2 - point * .55], (s * x,), r=.0042, tone=knob)
    return glue(*out)
def tab(sh, wrist, s, tone=0., L=.050, w=.016):
    """a strap with a button on the outer side of the sleeve, just above the cuff"""
    c = wrist.mean(0); x, z = c[0] + s * .004, c[2] + .040; p = patch(sh, x, z, lambda u, v: np.minimum(w / 2 - np.abs(u), L / 2 - np.abs(v)), w + .004, L + .004, lift=.0030, rough=.08); return glue(p, *buttons(glue(sh, p), [z - L / 2 + .010], (x,), r=.0042, tone=tone))
def top_parka():
    """a parka to the middle of the thigh: zipped, with a flap over the zip, a drawstring at the waist, a hood lying round the neck and two big pockets"""
    c = room(calm(loose(Shell("coat"), least=.024), .388)); nk = c.v[c.rim(NECKSIDE)[0]]; hem = c.v[c.rim(HEMSIDE)[0]]; wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]
    n = shellnormals(c); z, a = c.v[:, 2], along(c.v); c.v = c.v + n * (.0050 * fall(z, 1.17, 1.22) + np.where(c.arm, .003, .009 * fall(z, .84, .90)))[:, None]; c.smooth_(4); s = c.p()
    tail, tv, tt = coattail(); hem = c.v[c.rim(HEMSIDE)[0]]; draw = plainband(hem, [0, 0, 1], .026, out=.004, tight=1., n=110)
    lone = glue(s, tail); zp, mid, mn = frontline(lone, nk[:, 2].min() + .002, .606, w=.011, lift=.0034)
    h = hood(); cf = [plainband(w, FORE * [q, 1, 1], .030, out=.003, tight=.92, n=56) for w, q in zip(wr, (1, -1))]
    b = glue(s, tail, draw, zp, *cf, *[flap(tail, q) for q in (1, -1)], *[welt(s, q, x=.105, z=.960) for q in (1, -1)]); return dict(glue(b, h), parts=[["parka", 0, len(b["T"]) * 3], ["hood", len(b["T"]) * 3, -1]])

def top_ziphood():
    """a hoodie zipped all the way up, with pockets at the sides instead of the big one in front, and no strings"""
    c = room(loose(Shell("hoodie")), sleeve=.385); c.smooth_(14, fall(np.abs(c.v[:, 0]), .012, .05) * ss(.95, 1.02, c.v[:, 2]) * ~c.arm); s = c.p(); h = hood(); a = np.arctan2(c.v[:, 0], .046 - c.v[:, 1]); rb = np.hypot(.073 * np.sin(a), .080 * np.cos(a))
    s["c"][:, 1] = (np.hypot(c.v[:, 0], c.v[:, 1] - .046) < rb + .013 + .016 * np.exp(-(a / .8) ** 2)) * (c.v[:, 2] > 1.17) * ~c.arm; s = resting(s, hood(288, 96)); hem = c.v[c.rim(HEMSIDE)[0]]
    zp, mid, mn = frontline(s, 1.205, hem[:, 2].mean() + .004, w=.0042, metal=1.)
    b = glue(s, band(hem, [0, 0, 1], .050, out=-.001, tight=.955, prof=CUFF), *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .040, out=-.001, tight=.90, n=56, prof=CUFF) for q in (1, -1)], zp, *[welt(s, q, x=.098, z=.880) for q in (1, -1)], pull(mid[-1], mn[-1]))
    return dict(glue(b, h), parts=[["hoodie", 0, len(b["T"]) * 3], ["hood", len(b["T"]) * 3, -1]])

def buttons(sh, zs, xs=(0.,), r=.0058, tone=0.):
    """buttons sewn on the front: tone 0 = a darker shade of the cloth (horn on a coat), 1 = the second colour (copper on denim), 2 = the light third colour"""
    rr = Rays((sh["V"], sh["T"])); out = []
    for z in zs:
        for x in xs:
            p, nn = onfront(rr, np.array([x]), np.array([z]), 0); b = button(p[0] + nn[0] * .0034, nn[0], r=r, h=.0021); k = len(b["V"]); b["c"][:] = [1. if tone == 1 else 0, 1. if tone == 2 else 0, 0]
            if tone == 0: b["ao"] = np.full(k, -.50)
            out.append(b); a = np.linspace(0, 2 * np.pi, 4, endpoint=False) + .78; u = unit(np.cross(nn[0], [0, 0, 1.])); v = np.cross(nn[0], u)
            for q in a: out.append(tube([p[0] + nn[0] * .0046 + (u * np.cos(q) + v * np.sin(q)) * r * .30 + nn[0] * d for d in (-.0004, .0004)], .0007, 6, b=b["c"][0, 0], c=b["c"][0, 1]) | dict(ao=np.full(14, -.18)))
    return out
def section(body, z):
    """a shell's outline at the height z, seen from above and without the arms: for each place its angle round AXIS (0 = forward), how far out it lies, which way the cloth faces there and what `flat` adds"""
    v = body.v; t = quads2tris(v, body.q); t = t[~body.arm[t].any(1)]; e = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0); a, b = e[(v[e[:, 0], 2] - z) * (v[e[:, 1], 2] - z) < 0].T; w = ((z - v[a, 2]) / (v[b, 2] - v[a, 2]))[:, None]
    mix = lambda x: x[a] * (1 - w) + x[b] * w; p = mix(v)[:, :2] - AXIS; q = np.arctan2(p[:, 0], -p[:, 1]); i = np.argsort(q); N = mix(normals(v, t)); f = mix((body.flat if body.flat is not None else v) - v); return q[i], np.hypot(*p.T)[i], unit(N)[i], f[i]
def straighttail(body, hem=.520, top=.840, gap=.010, flare=.030, A=256, K=40):
    """the part of a coat below the waist as calm rings: it goes on from the shell's own outline at `top`, folds and all, then hangs straight down over hips and legs (their outline seen from above), a little wider at the hem. The shell's cloth ends at `top`: see above()"""
    from scipy.spatial import ConvexHull
    a = np.linspace(0, 2 * np.pi, A, endpoint=False); D = np.c_[np.sin(a), -np.cos(a)]; zs = np.r_[top + .004, np.linspace(top, hem, K - 1)]; q, r, n0, f0 = section(body, top); at = lambda y: np.interp(a, q, y, period=2 * np.pi); r0 = at(r); n0 = unit(np.stack([at(y) for y in n0.T], 1)); f0 = np.stack([at(y) for y in f0.T], 1); R = []
    for z in np.minimum(zs, .80):
        X = P0[(np.abs(P0[:, 2] - z) < .012) & ~ARM & (np.abs(P0[:, 0]) < .19)][:, :2] - AXIS; h = ConvexHull(X).equations; k = D @ h[:, :2].T; R.append(np.where(k > 1e-6, -h[:, 2] / np.maximum(k, 1e-6), 9).min(1) + .010)      # the trousers lie about a centimetre out
    R = np.maximum.accumulate(np.array(R), 0) + gap + flare * ss(.76, hem, zs)[:, None]
    for _ in range(12): R = .25 * np.roll(R, 1, 1) + .5 * R + .25 * np.roll(R, -1, 1)
    calm_ = gaussian_filter1d(r0, A / 24, mode="wrap"); R = np.maximum(R, calm_ * .985); w = ss(top, top - .09, zs)[:, None]; R = calm_ * (1 - w) + R * w + (r0 - calm_) * (1 - ss(top, top - .20, zs))[:, None]; R[0] = r0 - .0010
    rings = [np.c_[AXIS + D * R[i][:, None], np.full(A, zs[i])] for i in range(K)]; rings += [np.c_[AXIS + D * (R[-1] - .0030)[:, None], np.full(A, hem + .003)], np.c_[AXIS + D * (R[-1] - .0045)[:, None], np.full(A, hem + .030)]]
    p = rows_(rings); p["uv"] = np.c_[np.tile(np.minimum(np.r_[zs - hem, 0, .03], .06) / .06, A), np.ones(len(p["V"]))]; p["ao"] = np.tile(np.r_[np.ones(K), -.45, -.35], A); w = np.tile(np.r_[1 - ss(top, top - .05, zs), 0, 0], A)[:, None]; p["N"] = unit(p["N"] * (1 - w) + np.repeat(n0, K + 2, 0) * w); p["flat"] = p["V"] + np.repeat(f0, K + 2, 0); return drawnin(p)
def above(p, body, top):
    """a shell's piece without the cloth below `top`, where straighttail() goes on"""
    return trim(p, np.where(body.arm, 1., p["V"][:, 2] - top))
def drawnin(p, k=.55):
    """a piece that hangs round the hips and legs takes its weights from inside them, never from the hands beside it"""
    v = p["V"]; p["at"] = np.c_[AXIS + (v[:, :2] - AXIS) * k, v[:, 2]]; return p

def overlap(sh, top, low, x0=.052, n=90):
    """the edge of the front panel that lies over the other one: a step in the cloth with a shadow under it, from the collar to the hem"""
    r = Rays((sh["V"], sh["T"])); u = np.array([-.006, -.0035, -.0015, 0., .0006, .002]); up = np.array([.0016, .0024, .0030, .0032, .0012, -.0010]); z = np.linspace(low + .004, top, n); X, Z = np.meshgrid(x0 + u, z, indexing="ij"); p, m = onfront(r, X, Z, 0); p, m = p.reshape(len(u), n, 3), m.reshape(len(u), n, 3)
    V = (p + m * up[:, None, None]).reshape(-1, 3); T = grid(len(u), n); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]; return piece(V, T, ao=np.repeat([1.9, 1.9, 1.9, 1.85, -.62, -.50], n), uv=np.ones((len(V), 2)))
def jumper(show):
    """the white roll-neck jumper under an open coat: only the part that shows"""
    c = calm(loose(Shell("longtee")), .392); S = toneck(c); p = c.p(); p["uv"][:] = 1.; q = glue(trim(p, show(p["V"])), *rollneck(S, p, back=.046, front=.040, thick=.0036)); q["c"][:, :2] = [0, 1.]; return q
def top_coat():
    """a long wool coat to above the knee, double-breasted, with a collar and lapels, two rows of buttons and flap pockets, over a white roll-neck jumper"""
    c = room(calm(loose(Shell("coat"), least=.024), .388), body=.008); S = toneck(c, neckseam(clear=.015), clear=.015); wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]
    n = shellnormals(c); z = c.v[:, 2]; c.v = c.v + n * (.0040 * fall(z, 1.17, 1.22) + np.where(c.arm, .002, .009 * fall(z, .84, .90)))[:, None]; c.smooth_(4); tail = straighttail(c); s = above(c.p(), c, .840); lone = glue(s, tail); x = .045; low = 1.050; O = Opening(S, lone, left=(-x, low))
    cf = [plainband(w, FORE * [q, 1, 1], .045, out=.003, tight=.95, n=56) for w, q in zip(wr, (1, -1))]; cb = [b for w, q in zip(wr, (1, -1)) for b in buttons(glue(s, cf[0 if q > 0 else 1]), [w[:, 2].mean() + .022], (w[:, 0].mean() + q * .014,), r=.0050)]
    return put(O.cut(s), tail, O.stand(), *O.lapel(-1), *O.lapel(1), *O.collar(), ledge([(-x, .520), (-x, low)], lone, -1), *cf, *cb, *[flap(tail, q, x=.100, z=.720, h=.020) for q in (1, -1)], *buttons(lone, [1.010, .915, .820], (-.028, .028), r=.0075), jumper(O.shows))
def top_denim():
    """a denim jacket buttoned up, with a shirt collar, two chest pockets with flaps, a waistband and buttoned cuffs"""
    c = room(calm(loose(Shell("coat"), least=.020), .388)); S = toneck(c); hem = c.v[c.rim(HEMSIDE)[0]]; wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]; s = c.p(); strip = plait(s, S[:, 2].min() - .0005, hem[:, 2].mean() + .010); lone = glue(s, strip)
    wb = plainband(hem, [0, 0, 1], .040, out=.002, tight=.98, n=110); cf = [plainband(w, FORE * [q, 1, 1], .040, out=.002, tight=.94, n=56) for w, q in zip(wr, (1, -1))]
    cb = [b for w, q in zip(wr, (1, -1)) for b in buttons(glue(s, cf[0 if q > 0 else 1]), [w[:, 2].mean() + .018], (w[:, 0].mean() + q * .012,), r=.0045, tone=1)]
    return put(s, strip, wb, *cf, *collar(S, lone, s, thick=.0036), *[flap(s, q, x=.072, z=1.065, w=.062, h=.060, point=.012, knob=1) for q in (1, -1)], *buttons(lone, [1.232, 1.150, 1.068, .986, .904], r=.0055, tone=1), *cb)

# ---------- tops ----------
def edgeband(c, L, h=.018, prof=CUFF, n=160):
    """a ribbed band along any closed edge of a shell, lying in the cloth's own surface and going in from the edge"""
    P = around(c.v[L], n, 10); N, _ = skin(P); t = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); tr = cKDTree(c.v); d = np.array([c.v[tr.query_ball_point(p, .022)].mean(0) - p for p in P]); d = d - N * (d * N).sum(1, keepdims=True) - t * (d * t).sum(1, keepdims=True)
    for _ in range(6): d = .25 * np.roll(d, 1, 0) + .5 * d + .25 * np.roll(d, -1, 0)
    d = -unit(d)
    k = len(prof); V = np.stack([P + d * (-a * h) + N * o for a, o in prof], 1).reshape(-1, 3); ln = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1).sum(); return ribbed(V, n, k, max(8, round(ln / .0082)), (0, 0), lambda v: skin(v)[0])
def underfront(cut):
    """the front of the white T-shirt where an open neck shows it"""
    t = tee(); v = t["V"]; keep = cut(v); f = keep[t["T"]].all(1); u = np.unique(t["T"][f]); m = -np.ones(len(v), int); m[u] = np.arange(len(u)); und = dict({k: t[k][u] for k in ("V", "N", "c", "uv", "ao")}, T=m[t["T"][f]]); und["c"][:] = [0, 1., 0]; und["uv"][:] = 1; return und
def top_cardigan():
    """a knitted cardigan with a deep V at the neck, buttoned down the front, over a white T-shirt"""
    c = room(calm(loose(Shell("sweater"), least=.018), .388)); zv = 1.02; w = lambda z: .052 * ss(zv, 1.24, z) + .003
    c.cut(~((np.abs(c.v[:, 0]) < w(c.v[:, 2])) & (c.v[:, 1] < .01) & (c.v[:, 2] > zv - .01))); s = c.p(); hem = c.v[c.rim(HEMSIDE)[0]]; L = c.rim(lambda p: p[:, 2] > zv - .03)[0]
    out = [s, edgeband(c, L, .020), band(hem, [0, 0, 1], .050, out=-.001, tight=.965, prof=CUFF), *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .045, out=-.001, tight=.90, n=56, prof=CUFF) for q in (1, -1)]]
    r = Rays((s["V"], s["T"]))
    for z in np.linspace(zv - .03, hem[:, 2].mean() + .065, 5): p, nn = onfront(r, np.array([0.]), np.array([z]), 0); out.append(button(p[0] + nn[0] * .0046, nn[0], r=.0052))
    return glue(*out, underfront(lambda v: (np.abs(v[:, 0]) < .056) & (v[:, 1] < .03) & (v[:, 2] > zv - .03)))

def top_turtle():
    """a knitted jumper with a high, folded neck"""
    c = room(calm(loose(Shell("sweater")), .388)); S = toneck(c); s = c.p(); hem = c.v[c.rim(HEMSIDE)[0]]
    return glue(s, band(hem, [0, 0, 1], .050, out=-.001, tight=.965, prof=CUFF), *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .060, out=-.001, tight=.90, n=56, prof=CUFF) for q in (1, -1)], *rollneck(S, s))
def top_sweat():
    """a big, soft sweatshirt that hangs low, with a wide ribbed hem, cuffs and a round neck"""
    c = room(neckline(calm(loose(Shell("hoodie"), least=.016), .385)), body=.009, cuff=.014); s = c.p(); hem = c.v[c.rim(HEMSIDE)[0]]
    return glue(s, band(hem, [0, 0, 1], .056, out=.001, tight=.94, prof=CUFF), *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .050, out=-.001, tight=.88, n=56, prof=CUFF) for q in (1, -1)], neckband(c, .026, CREW, out=.001))
def flatcollar(L, n=120, stand=.010, fallw=.030, point=.026, over=None):
    """a shirt collar: it stands up from the neck seam, folds over and lies down on the shoulders, longer at the two points in front"""
    P = turned(around(L, n, 6), [0, 0, 1]); N, g = skin(P); a = np.arctan2(P[:, 0], NC[1] - P[:, 1]); front = np.exp(-(a / .55) ** 2); sd = unit(np.c_[P[:, 0], P[:, 1] - NC[1], 0 * a]) * [1, 1, 0]
    top = P + [0, 0, stand] + N * .002; R = [P - [0, 0, .002] - N * .002, P + N * .0012, top - [0, 0, .003], top + N * .0026, top + N * .0045 - [0, 0, .002]]
    A = np.abs(a); w = fallw + point * np.exp(-((A - .30) / .22) ** 2) - fallw * .85 * np.exp(-(a / .13) ** 2); low = top + sd * w[:, None] * .80 - np.c_[0 * a, 0 * a, w * .62 + .004]      # two points in front with a gap between them
    for _ in range(3): d, h = skin(low); low = low + d * (.0055 - h)[:, None]
    if over is not None:      # it lies on the garment, not on the skin
        tr = cKDTree(over["V"]); k = tr.query(low)[1]; low = over["V"][k] + over["N"][k] * .0032 + (low - over["V"][k]) - over["N"][k] * ((low - over["V"][k]) * over["N"][k]).sum(1, keepdims=True); low = relaxed(low, 5)
    mid = (top + low) * .5 + N * .006; R += [mid, low + N * .0012, low - N * .0004]
    p = rows_(R); p["c"][:, 2] = 0; p["uv"][:] = 1.; p["ao"] = np.tile(np.r_[-.45, -.6, 1.8, 1.85, 1.85, 1.8, 1.7, -.5], n); return p
def top_polo():
    """a polo shirt: short sleeves, a soft knitted collar folded down round the neck and a short strip with two buttons"""
    v, t, n = atneck(*twohalves(*RAW("tee"))); L = max(loops(t)[1:4], key=lambda l: v[l, 2].mean()); S = ringof(v[L]); tt = tee(); top = S[:, 2].min(); strip = plait(tt, top - .001, top - .105, w=.0135, lift=.0016, seam=.016); lone = glue(tt, strip)
    return put(tt, strip, *collar(S, lone, tt, back=.026, front=.018, fall_=.040, point=.054, spread=.62, thick=.0026, stitch=None), *buttons(lone, [top - .026, top - .062], r=.0050, tone=2))

PIECES = [
    ("top-puffer", top_puffer, "cloth", ["upper", "fore", "yoke"], dict(seam=[.030, 0])),
    ("top-bomber", top_bomber, "cloth", ["upper", "fore", "yoke"], dict(seam=[.007, .003])),
    ("top-parka", top_parka, "cloth", ["upper", "fore", "yoke"], dict(seam=[.006, .003], hang=.12, hood=1)),
    ("top-turtle", top_turtle, "knit", ["upper", "fore", "yoke"], {}),
    ("top-sweat", top_sweat, "cloth", ["upper", "fore"], dict(seam=[.007, .003])),
    ("top-polo", top_polo, "cloth", ["upper", "yoke"], dict(seam=[.016, .0125], stuff="jersey")),
    ("top-ziphood", top_ziphood, "cloth", ["upper", "fore", "yoke"], dict(seam=[.007, .003], hood=1)),
    ("top-cardigan", top_cardigan, "knit", ["upper", "fore"], {}),
    ("top-coat", top_coat, "cloth", ["upper", "fore", "yoke"], dict(seam=[.006, .003], hang=.14, stuff="wool")),
    ("top-denim", top_denim, "cloth", ["upper", "fore", "yoke"], dict(seam=[.006, .003], stuff="denim")),
    ("top-vest", top_vest, "cloth", ["upper", "fore", "yoke"], dict(seam=[.030, 0])),
]
