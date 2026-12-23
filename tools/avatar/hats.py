"""Hats (David's sheet of 10, 2026-12-23). Every hat is one grid of points: the rows go from the inside of the brim, round its edge, over the brim,
up the band and the crown to the top, and the columns go once round the head. The band is fitted to the skull, so every hat sits on the head and
not in it; above the band a hat either follows the skull (caps, visor, beret, flat cap) or has its own shape (fedora, cowboy hat, fez ...).
Hats follow the head bone stiffly, like the glasses. Each hat also stores `fit`: where its band runs and how much room it leaves, so the app can
press the hair under it (`underHat` in app/src/avatar/figure.ts). Hats with `logo` get a small patch on the front for a brand mark; the mark itself
is a picture made in the app (brands.ts), so no logo is in this file.
tint: r = light, g = second colour (band, button), b = third colour (under the peak, tassel), a = the stuff: see STUFF."""
from clothes import *
from hair import C, Skull, direction, slerp
STUFF = dict(twill=0., mesh=.2, felt=.4, straw=.6, tweed=.8, leather=1.)
NA = 96; AZ = np.linspace(-180, 180, NA + 1); RA = np.radians(AZ)       # one column more than round: the last one is the first again, so patterns meet
def bandth(f, b, az=AZ): return f + (b - f) * (1 - np.cos(np.radians(az))) / 2      # degrees down from the top: f at the forehead, b at the nape
class Head:
    def __init__(s, sk): s.sk = sk
    def at(s, d, off): return C + d * (s.sk.r(d) + off)[..., None]
    def band(s, f, b, off): d = direction(AZ, bandth(f, b)); return s.at(d, off), d
def frame(B):
    """the band's own middle, its up direction and the way out from the middle to each point"""
    O = B[:-1].mean(0); U = np.linalg.svd(B[:-1] - O)[2][2]; U = U if U[2] > 0 else -U; e = B - O; e = unit(e - np.outer(e @ U, U)); return O, U, e
class Grid:
    """rows of NA + 1 points; every row also says its colours and stuff"""
    def __init__(s): s.rows, s.tint = [], []
    def add(s, P, b=0., c=0., x="twill"): s.rows.append(np.asarray(P, float)); s.tint.append(np.c_[np.broadcast_to(b, NA + 1), np.broadcast_to(c, NA + 1), np.broadcast_to(STUFF[x], NA + 1)]); return s
    def piece(s, top=None):
        R = np.stack(s.rows, 1); m = R.shape[1]; V = R.reshape(-1, 3); c = np.stack(s.tint, 1).reshape(-1, 3)
        i, j = np.meshgrid(np.arange(NA), np.arange(m - 1), indexing="ij"); i, j = i.ravel(), j.ravel(); q = lambda i, j: i * m + j
        T = np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]])
        a = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1); T = T[a > 1e-11]
        N = normals(V, T).reshape(NA + 1, m, 3); N[0] = N[-1] = unit(N[0] + N[-1]); N = N.reshape(-1, 3)
        al = np.c_[np.zeros(NA + 1), np.cumsum(np.linalg.norm(np.diff(R, axis=1), axis=2), 1)]; ar = np.r_[np.zeros((1, m)), np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=2), 0)]
        uv = np.stack([ar, al], -1).reshape(-1, 2)              # metres round the head and along the rows
        return dict(V=V, T=T, N=N, c=c, uv=uv, ao=np.ones(len(V)))
def brim(g, B, O, U, e, w, h, t=.0055, b=0., c=0., x="twill", under=None, n=7):
    """a brim out from the band B: w (per column) metres wide, h(u) its height at u = 0..1 of the way out; the underside has colour c (or `under`)"""
    u = np.linspace(0, 1, n); S = [B + e * (w * k)[:, None] + U * np.asarray(h(k))[..., None] * np.ones((NA + 1, 1)) for k in u]
    n_ = [unit(np.cross(np.gradient(S_, axis=0), (S[min(i + 1, n - 1)] - S[max(i - 1, 0)]) + 1e-9 * e)) for i, S_ in enumerate(S)]; n_ = [q * np.sign((q * U).sum(1))[:, None] for q in n_]
    uc = c if under is None else under
    for k in range(n): g.add(S[k] - n_[k] * t / 2, b, uc, x)
    out = unit(S[-1] - S[-2] + 1e-9 * e); g.add(S[-1] + out * t * .45, b, (uc + c) / 2 if np.isscalar(uc) else c, x)
    for k in reversed(range(n)): g.add(S[k] + n_[k] * t / 2, b, c, x)
def lathe(g, O, U, e, B, prof, b=0., c=0., x="twill", shape=None, hd=None, top=0., off=.010):
    """crown with its own shape: rows of (f, w, h): from the middle out by f of the band, w metres further, h metres up.
    With hd the heights are stretched so the top lies `top` metres above the skull, and no point is closer to the skull than `off`"""
    k_ = 1.
    if hd is not None: H = max(p[2] for p in prof); k_ = (reach(hd, O, U) + top) / H
    for f, w, h, *k in prof:
        P = O + (B - O) * f + e * w + U * h * k_
        if shape: P = shape(P, f, h * k_)
        if hd is not None: q = P - C; l = np.linalg.norm(q, axis=1); d = q / l[:, None]; P = C + d * np.maximum(l, hd.sk.r(d) + off)[:, None]
        g.add(P, k[0] if k else b, c, x)
    return k_
def reach(hd, O, U):
    """how far above the band's middle the skull reaches"""
    az, th = np.meshgrid(np.arange(-180, 180, 6.), np.arange(0, 70, 3.)); return float(((hd.at(direction(az, th), 0) - O) @ U).max())
def fitted(g, hd, d0, off, top=(180, 8), n=12, b=0., c=0., x="twill", lift=lambda s, az: 0):
    """crown that follows the skull from the band (directions d0) to the top"""
    T0 = direction(np.array(top[0], float), np.array(top[1], float))
    for s in np.linspace(0, 1, n):
        d = unit(slerp(d0, np.broadcast_to(T0, d0.shape), s)); g.add(hd.at(d, off + lift(s, AZ)), b, c, x)
def logo_patch(hd, az, th, w, hgt, off):
    """a small grid on the front of a crown for a brand mark, uv 0..1"""
    a, t = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(-1, 1, 9)); d = direction(az + a * np.degrees(w / .17), th - t * np.degrees(hgt / .17)); V = hd.at(d, off).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(8), np.arange(8), indexing="ij"); i, j = i.ravel(), j.ravel(); q = lambda i, j: i * 9 + j; T = np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]])
    p = piece(V, T, uv=np.c_[(a.ravel() + 1) / 2, (t.ravel() + 1) / 2]); p["N"] = -p["N"] if (p["N"][:, 1].mean() > 0) else p["N"]; T = p["T"] if (normals(V, T)[:, 1].mean() < 0) else p["T"][:, ::-1]; p["T"] = T; p["N"] = normals(V, T); return p
def ring_of(P, r, seg=8, **k): return tube(np.r_[P, P[:2]], r, seg, **k)

# ---------- the ten hats, in David's order ----------
def cap(hd, flat=False):
    """1 baseball cap with a curved peak, 2 snapback with a flat peak; six panels and a button"""
    f, b = (56, 102) if not flat else (54, 100); off = .010; B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid()
    fw = np.clip(np.cos(np.radians(AZ) * .98), 0, 1) ** .55 * (.118 if not flat else .124)
    if flat: brim(g, B, O, U, e, fw, lambda u: -.006 * u - .004 * u * u, t=.0075, c=0., under=1.)
    else: brim(g, B, O, U, e, fw, lambda u: -.020 * u - .018 * u * u - .030 * np.sin(np.radians(AZ)) ** 2 * u ** 1.6, t=.0060, c=0., under=0.)
    hi = .014 if flat else .008
    fitted(g, hd, d0, off, n=14, lift=lambda s, az: (hi * np.cos(np.radians(az) / 2) ** 4 + .004) * np.sin(np.pi * np.minimum(s * 1.4, 1)) ** .7)
    p = g.piece(); top = hd.at(direction(np.array(180.), np.array(8.)), off + .005); btn = tube(np.array([top - [0, 0, .002], top + [0, 0, .0045]]), .0065, 12, b=1.)
    return [p, btn], dict(fit=[f, b, None, off - .003, 22], seam=[6, 0, 0], logo=(0, f - 19, .050, .038, off + .010 if flat else off + .007))
def visor(hd):
    """3 a sun visor: only a band and a peak, the top of the head is open"""
    f, b, off, H = 64, 98, .008, .046; B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid()
    brim(g, B, O, U, e, np.clip(np.cos(np.radians(AZ) * .92), 0, 1) ** .5 * .130, lambda u: -.016 * u - .016 * u * u - .026 * np.sin(np.radians(AZ)) ** 2 * u ** 1.6, t=.0060, under=0.)
    up = [hd.at(unit(slerp(d0, np.broadcast_to(direction(np.array(180.), np.array(0.)), d0.shape), k)), off + .002) for k in (.0, .18, .26)]
    hb = np.linalg.norm(up[2] - up[0], axis=1); s_ = H / np.maximum(hb, 1e-6) * (.75 + .25 * np.cos(np.radians(AZ)))
    top = [hd.at(unit(slerp(d0, np.broadcast_to(direction(np.array(180.), np.array(0.)), d0.shape), (.26 * s_ * k)[:, None])), off + .002) for k in (.5, 1.)]
    g.add(top[0]); g.add(top[1]); t_ = unit(top[1] - top[0]); n_ = unit(top[1] - C); g.add(top[1] + t_ * .003 - n_ * .003); g.add(top[1] - n_ * .006); g.add(top[0] - n_ * .006); g.add(B - unit(B - C) * .006)
    p = g.piece(); return [p], dict(fit=[f, b, 17, off - .002, 14], seam=[0, 0, 0], logo=(0, f - 9, .044, .020, off + .003))
def bucket(hd):
    """4 bucket hat: soft crown, a brim that slopes down all round with stitched rings, air holes and a chin cord"""
    f, b, off = 70, 92, .012; B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid()
    brim(g, B, O, U, e, np.full(NA + 1, .085) * (1 + .06 * np.cos(np.radians(AZ))), lambda u: -.030 * u - .010 * u * u, t=.0060)
    prof = [(1, 0, 0), (1, .002, .012), (.99, .002, .030, 1.), (.98, .001, .038, 1.), (.97, 0, .046), (.95, 0, .072), (.92, 0, .090), (.86, 0, .102), (.70, 0, .113), (.45, 0, .118), (.0, 0, .120)]
    lathe(g, O, U, e, B, prof, shape=lambda P, f, h: P + unit(P - C) * .006 * np.sin(np.pi * min(h / .12, 1)), hd=hd, top=.010, off=off)
    p = g.piece()
    holes = [ring_of(O + (B[i] - O) * .96 + U * .066 + e[i] * .003 + np.stack([np.cos(a_) * np.cross(U, e[i]) * .0062 + np.sin(a_) * U * .0062 for a_ in np.linspace(0, 2 * np.pi, 13)[:-1]]), .0016, 6, b=1.) for i in (NA // 4, 3 * NA // 4)]
    return [p, *holes], dict(fit=[f, b, None, off - .003, 18], seam=[0, .010, 0], cord=(f, b, off), logo=(0, f - 14, .046, .030, off + .012))
def fedora(hd, cowboy=False):
    """5 fedora: a dented crown with a ribbon, the brim down at the front and up at the back.  10 cowboy hat: higher crown, sides of the brim curled up"""
    f, b, off = (71, 92, .013) if not cowboy else (70, 91, .014); B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid(); a = np.radians(AZ)
    if not cowboy: brim(g, B, O, U, e, np.full(NA + 1, .090), lambda u: (-.026 * np.cos(a) ** 2 * np.sign(np.cos(a)) + .006) * u ** 1.3, t=.0060, x="felt")
    else: brim(g, B, O, U, e, .108 + .012 * np.sin(a) ** 2, lambda u: (.070 * np.sin(a) ** 2 * u ** 2.2 - .026 * np.cos(a) ** 2 * u), t=.0060, x="felt", n=9)
    H = .118 if not cowboy else .136; rib = .030 if not cowboy else .012
    prof = [(1, 0, 0, 1.), (.995, 0, rib * .5, 1.), (.99, 0, rib, 1.), (.985, .0012, rib + .0012), (.97, 0, rib + .006), (.92, 0, H * .62), (.86, 0, H * .86), (.80, 0, H * .97), (.70, 0, H), (.55, 0, H * .96), (.35, 0, H * .90), (.15, 0, H * .86), (0, 0, H * .85)]
    def shape(P, f_, h_):
        q = P - O; s = np.clip((h_ - rib) / (H - rib), 0, 1); side = (q @ np.cross(U, e[0]))[:, None] if False else None
        x_ = q @ np.array([1., 0, 0]); y_ = q @ np.array([0, -1., 0])                                     # across, forward
        pinch = .30 * np.exp(-((np.abs(np.degrees(a)) - 40) / 20) ** 2) * s ** 2                     # the two dents at the front
        P = P - np.c_[x_, -y_ * 0, np.zeros_like(x_)] * (pinch * .26)[:, None]
        crease = np.exp(-(x_ / .034) ** 2) * ss(.45, 1, s) ** 1.5 * (.8 + .2 * np.tanh(-y_ / .04)) * (.024 if not cowboy else .034)   # the long dent along the top
        return P - U * crease[:, None]
    lathe(g, O, U, e, B, prof, x="felt", shape=shape, hd=hd, top=.040 if not cowboy else .046, off=off)
    return [g.piece()], dict(fit=[f, b, None, off - .003, 22], seam=[0, 0, 0])
def straw(hd):
    """6 straw hat with a wide, soft brim and a ribbon"""
    f, b, off = 70, 92, .014; B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid(); a = np.radians(AZ)
    brim(g, B, O, U, e, np.full(NA + 1, .150) * (1 + .05 * np.cos(a)), lambda u: (.004 * u - .036 * u * u) * (1 + .3 * np.cos(2 * a) * 0) + .010 * np.cos(3 * a + .5) * u ** 3, t=.0050, x="straw", n=9)
    prof = [(1, 0, 0, 1.), (.995, .001, .016, 1.), (.99, .001, .030, 1.), (.98, 0, .034), (.95, 0, .070), (.88, 0, .094), (.75, 0, .106), (.5, 0, .112), (0, 0, .114)]
    lathe(g, O, U, e, B, prof, x="straw", hd=hd, top=.008, off=off)
    return [g.piece()], dict(fit=[f, b, None, off - .003, 24], seam=[0, 0, 0])
def fez(hd):
    """7 fez: a short, flat-topped cone of felt and a tassel"""
    f, b, off = 50, 78, .010; B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid()
    g.add(B - unit(B - C) * .006, x="felt")
    prof = [(1, 0, 0), (.96, 0, .040), (.91, 0, .085), (.88, 0, .110), (.87, 0, .1135), (.84, 0, .1160), (.6, 0, .1165), (0, 0, .1170)]
    k_ = lathe(g, O, U, e, B, prof, x="felt", hd=hd, top=.030, off=off); p = g.piece()
    top = O + U * .1185 * k_; sd = unit(np.cross(U, [0, 1., 0])); back = unit(np.array([0, 1., 0]) - U * U[1])
    cord = resampled(np.array([top, top + back * .03 + U * .002, O + (B[NA // 2 + 10] - O) * .9 + U * .110 * k_, O + (B[NA // 2 + 10] - O) * 1.0 + U * .075 * k_, O + (B[NA // 2 + 10] - O) * 1.04 + U * .050 * k_]), 24)
    for _ in range(3): cord[1:-1] = .25 * cord[:-2] + .5 * cord[1:-1] + .25 * cord[2:]
    t1 = tube(cord, .0022, 7, c=1.); end = cord[-1]
    brush = []
    for k in range(14):
        an = k / 14 * 2 * np.pi; o_ = np.array([np.cos(an), np.sin(an), 0]) * .0035; q = np.array([end + o_ * .5, end + o_ - [0, 0, .012], end + o_ * 1.7 - [0, 0, .040]]); brush.append(tube(resampled(q, 6), np.linspace(.0016, .0011, 6), 5, c=1.))
    knot = tube(np.array([end + [0, 0, .004], end - [0, 0, .008]]), .0050, 10, c=1.)
    return [p, t1, knot, *brush], dict(fit=[f, b, None, off - .003, 12], seam=[0, 0, 0])
def beret(hd):
    """8 beret: a soft, flat cushion that leans over to one side, with a little stalk"""
    f, b, off = 52, 94, .008; B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid()
    side = unit(np.array([1., 0, -.05]) - U * U[0]); Ht = reach(hd, O, U) + .014
    g.add(B - unit(B - C) * .005, x="felt")
    prof = [(1, 0, 0), (1.0, .002, .010), (1.10, 0, .16), (1.32, 0, .36), (1.46, 0, .54), (1.50, 0, .66), (1.44, 0, .76), (1.24, 0, .85), (.92, 0, .92), (.48, 0, .97), (0, 0, .98)]
    def shape(P, f_, h_):
        s_ = ss(.0, .7, h_ / Ht); lean = ((P - O) @ side) / .15; return P + side * (.040 * s_) - U * (.055 * s_ * lean)[:, None]
    k_ = lathe(g, O, U, e, B, prof, x="felt", shape=shape, hd=hd, top=.014, off=off)
    p = g.piece(); top = O + U * Ht + side * .036 - U * .012; top = C + unit(top - C) * max(np.linalg.norm(top - C), hd.sk.r(unit(top - C)) + .02); st = tube(np.array([top - U * .004, top + U * .009 + side * .002]), .0032, 8)
    return [p, st], dict(fit=[f, b, None, off - .003, 16], seam=[0, 0, 0])
def flatcap(hd):
    """9 flat cap (newsboy): eight puffed tweed panels pulled forward over a short peak, a button on top"""
    f, b, off = 54, 100, .010; B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid(); a = np.radians(AZ)
    brim(g, B, O, U, e, np.clip(np.cos(a * .98), 0, 1) ** .6 * .060, lambda u: -.016 * u - .008 * u * u - .010 * np.sin(a) ** 2 * u, t=.0060, x="tweed")
    fwd = np.array([0, -1., 0]); fwd = unit(fwd - U * (fwd @ U))
    prof = [(1, .000, .000), (1.0, .004, .010), (1.01, .010, .022), (1.02, .016, .034), (.98, .020, .046), (.86, .020, .058), (.66, .014, .066), (.40, .008, .070), (0, 0, .071)]
    def shape(P, f_, h_): s = min(h_ / (.071 * (reach(hd, O, U) + .011) / .071), 1); return P + fwd * (.032 * np.sin(np.pi * min(s * 1.2, 1)) ** .8 + .022 * s) * (1 if f_ < 1.0 or h_ > .02 else .2)
    k_ = lathe(g, O, U, e, B, prof, x="tweed", shape=shape, hd=hd, top=.011, off=off)
    p = g.piece(); top = O + U * .072 * k_ + fwd * .022; top = C + unit(top - C) * (hd.sk.r(unit(top - C)) + off + .004); btn = tube(np.array([top - U * .002, top + U * .004]), .0060, 12, b=1.)
    return [p, btn], dict(fit=[f, b, None, off - .003, 20], seam=[8, 0, 0])
HATS = dict(cap=lambda h: cap(h), snap=lambda h: cap(h, True), visor=visor, bucket=bucket, fedora=lambda h: fedora(h), straw=straw, fez=fez, beret=beret, flat=flatcap, cowboy=lambda h: fedora(h, True))
MATS = dict(cap="twill", snap="twill", visor="twill", bucket="twill", fedora="felt", straw="straw", fez="felt", beret="felt", flat="tweed", cowboy="felt")

def chin_cord(hd, f, b, off, faces):
    """the bucket hat's cord: from both sides of the band, down behind the jaw and together under the chin, clear of every face shape"""
    trees = [(cKDTree(F), F) for F in faces]; sides = []
    for s in (1, -1):
        B, _ = hd.band(f, b, off); i = NA // 4 if s > 0 else 3 * NA // 4; p0 = B[i] + np.array([0, 0, -.004])
        q = resampled(np.array([p0, p0 + [s * .004, -.004, -.045], [s * .118, -.060, 1.330], [s * .060, -.110, 1.262], [0, -.118, 1.246]]), 30)
        for _ in range(4): q[1:-1] = .25 * q[:-2] + .5 * q[1:-1] + .25 * q[2:]
        for _ in range(3):
            for tr, F in trees:
                dd, ii = tr.query(q, k=8); w = 1 / (dd + 1e-3) ** 2; w /= w.sum(1)[:, None]; hp = (F[ii] * w[..., None]).sum(1); hn = unit((NB[ii] * w[..., None]).sum(1)) if F is P0 else unit(q - C)
                q = q + hn * np.maximum(.0060 - ((q - hp) * hn).sum(1), 0)[:, None]
            q[1:-1] = .25 * q[:-2] + .5 * q[1:-1] + .25 * q[2:]
        sides.append(tube(q, .0017, 6))
    end = np.array([0, -.118, 1.246]); tg = tube(np.array([end + [0, 0, .006], end - [0, 0, .008]]), .0048, 8)
    for tr, F in trees:
        d_, _ = tr.query(tg["V"]); tg["V"] = tg["V"] + np.array([0, -1., 0]) * np.maximum(.006 - d_, 0)[:, None]
    return [*sides, tg]

def add_hats(pk, items, skin, faces, ONLY=None):
    """called from build.py: every hat as hat-<id> (bone head), and the logo patch hatlogo-<id> where a brand mark can go"""
    sk = Skull(P0, T0); hd = Head(sk); out = {}
    for k, f in HATS.items():
        if ONLY and "hat-" + k not in ONLY: continue
        parts, info = f(hd)
        if "cord" in info: parts += chin_cord(hd, *info.pop("cord"), faces)
        g = glue(*parts); stuff = STUFF[MATS[k]]; g["c"][:, 2] = np.where(g["c"][:, 2] > 0, g["c"][:, 2], stuff)
        if k in ("cap", "snap", "visor"): g["c"][:, 2] = np.where(np.arange(len(g["V"])) >= len(parts[0]["V"]), STUFF["twill"], g["c"][:, 2])
        a_ = ambient(Rays((g["V"], g["T"]), skin), g["V"], g["N"], far=.10, off=.002); lg = info.pop("logo", None)
        pk.add("hat-" + k, g["V"], g["T"], np.c_[np.clip(a_ * 1.08, 0, 1), g["c"]], uv=g["uv"], nm=g["N"], wide=True, bone="head")
        ft = info["fit"]; ft[0] += 3; ft[1] += 3; ft[4] = 6                 # the hair is pressed a little below the hat's edge too, so none peeks out under it
        items["hat-" + k] = dict(slot="hat", mat="hat", **info)
        if lg:
            p = logo_patch(hd, *lg); d_ = unit(p["V"] - C); hit, _, ok = Rays((g["V"], g["T"])).hit(C + d_ * .4, -d_); p["V"] = np.where(ok[:, None], hit + d_ * .0009, p["V"]); p["N"] = normals(p["V"], p["T"]); pk.add("hatlogo-" + k, p["V"], p["T"], np.ones((len(p["V"]), 4)), uv=p["uv"], nm=p["N"], bone="head"); items["hat-" + k]["logo"] = "hatlogo-" + k; items["hatlogo-" + k] = dict(slot="hatlogo", mat="logo")
        print(f"hat-{k:8s} {len(g['V']):6d} v {len(g['T']):6d} t", flush=True)
    R = np.round(sk.R[::2, ::2] * 10000).astype(int)            # the skull every 8 degrees, for pressing hair under a hat
    return dict(R=R.reshape(-1).tolist(), rows=int(R.shape[0]), cols=int(R.shape[1]), step=8, c=[float(C[0]), float(C[2]), float(-C[1])])
