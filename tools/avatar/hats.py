"""Hats (David's sheet of 10, 2026-12-23). Every hat is one grid of points: the rows go from the inside of the brim, round its edge, over the brim,
up the band and the crown to the top, and the columns go once round the head. The band is fitted to the skull, so every hat sits on the head and
not in it; above the band a hat either follows the skull (caps, visor, beret, flat cap) or has its own shape (fedora, cowboy hat, fez ...).
Hats follow the head bone stiffly, like the glasses. Each hat also stores `fit`: where its band runs and how much room it leaves, so the app can
press the hair under it (`underHat` in app/src/avatar/figure.ts). Hats with `logo` get a small patch on the front for a brand mark; the mark itself
is a picture made in the app (brands.ts), so no logo is in this file.
tint: r = light, g = second colour (band, button), b = third colour (under the peak, tassel), a = the stuff: see STUFF."""
from clothes import *
from hair import C, Skull, direction, slerp, gaussian_filter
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
        al = np.c_[np.zeros(NA + 1), np.cumsum(np.linalg.norm(np.diff(R, axis=1), axis=2), 1)]; ar = np.r_[np.zeros((1, m)), np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=2), 0)]; ar = ar - ar[NA // 2]      # counted from the middle of the front, so a weave is straight where one looks
        uv = np.stack([ar, al], -1).reshape(-1, 2)              # metres round the head and along the rows
        return dict(V=V, T=T, N=N, c=c, uv=uv, ao=np.ones(len(V)))
def brim(g, B, O, U, e, w, h, t=.0055, b=0., c=0., x="twill", under=None, n=7, ahead=0.):
    """a brim out from the band B: w (per column) metres wide, h(u) its height at u = 0..1 of the way out; the underside has colour c (or `under`)"""
    fw_ = np.array([0, -1., 0]); fw_ = unit(fw_ - U * (fw_ @ U)); e = unit(e * (1 - ahead) + fw_ * ahead) if ahead else e      # a peak points forward, not out to the sides
    u = np.linspace(0, 1, n); wk = np.clip(np.broadcast_to(w, NA + 1) / .02, 0, 1)[:, None]; S = [B + e * (w * k)[:, None] + U * np.asarray(h(k))[..., None] * np.ones((NA + 1, 1)) * wk for k in u]
    n_ = [unit(np.cross(np.gradient(S_, axis=0), (S[min(i + 1, n - 1)] - S[max(i - 1, 0)]) + 1e-9 * e)) for i, S_ in enumerate(S)]; n_ = [q * np.sign((q * U).sum(1))[:, None] for q in n_]
    uc = c if under is None else under; t = t * np.clip(w / .03, 0, 1)[:, None] if np.ndim(w) else t          # no lip where there is no brim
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
def button(top, n_, r, h):
    """a cloth-covered button with a round, smooth top, h metres high, standing on `top` along n_"""
    t = np.linspace(0, np.pi / 2, 9); up = np.r_[-.004, h * .25, h * .5 + h * .5 * np.sin(t)]
    return tube(top + n_ * up[:, None], np.r_[r, r, r * np.maximum(np.cos(t), .06)], 20, b=.35)
def ring_of(P, r, seg=8, **k): return tube(np.r_[P, P[:2]], r, seg, **k)

# ---------- the ten hats, in David's order ----------
def peak_uv(p, n=7):
    """for a hat with a peak: uv.y is 1 at the outer edge and grows, in metres, over the top of the peak and on up the crown (the shader sews rows along the edge)"""
    uv = p["uv"].reshape(NA + 1, -1, 2); uv[..., 1] += 1 - uv[:, n:n + 1, 1]; p["uv"] = uv.reshape(-1, 2); return p
PEAK = .04                                                              # the tint that marks a peak for the shader
def meet(F, z):
    """for every column of a surface F(s), s = 0 (low) .. 1 (top): the s where it comes above the height z(P)"""
    t = np.linspace(0, 1, 161); v = []
    for q in t: P = F(np.full(NA + 1, q)); v.append(P[:, 2] - z(P))
    v = np.stack(v); i = np.clip((v > 0).argmax(0), 1, 160); c = np.arange(NA + 1); return np.clip(t[i - 1] + (t[i] - t[i - 1]) * -v[i - 1, c] / np.maximum(v[i, c] - v[i - 1, c], 1e-9), 0, 1)
class Bent:
    """a peak bent like a real one: a piece of a cylinder that points forwards, so the crown is cut in an arch in front and the sides hang. Measured on
    David's sheet (2026-12-23). z0, y0 = the middle of the seam at the crown, slope = how much it goes down forwards, k = how much it is bent, tip = metres
    from the seam to the tip, end = the column (degrees) where it runs out in the hat's own edge, back(P) = the height of that edge, sq = how square and
    slim = how much narrower it is in front"""
    def __init__(s, z0, y0, k, slope, tip, end, back, sq=3.2, slim=.12): s.z0, s.y0, s.k, s.s, s.tip, s.end, s.back, s.sq, s.slim = z0, y0, k, slope, tip, end, back, sq, slim
    def z(s, P): return s.z0 + s.s * (P[..., 1] - s.y0) - s.k * P[..., 0] ** 2
    def edge(s, P):
        """height of the hat's lower edge at P: the seam of the peak in front, softly over to the edge at the back"""
        q = np.clip((np.abs(AZ) - s.end + 36) / 44, 0, 1); q = q * q * (3 - 2 * q); return s.z(P) * (1 - q) + s.back(P) * q
    def cut(s, F):
        """where the columns of a crown F(s), s = 0 (low) .. 1 (top), meet that edge"""
        a = meet(F, s.edge); a[:-1] = gaussian_filter(a[:-1], 2.2, mode="wrap"); a[-1] = a[0]; return a      # no corner in the seam at the temples
    def outline(s, B):
        """the outer edge of the peak for every column. Its last bit rises or falls softly into the hat's own edge, so the line flows on round the head"""
        i = NA // 2 + int(round(s.end / 360 * NA)); ye = B[i, 1]; L = ye - (s.y0 - s.tip); f = np.linspace(0, np.pi / 2, 600); fy = np.cos(f) ** (2 / s.sq)
        X, Y = B[i, 0] * np.sin(f) ** (2 / s.sq) * (1 - s.slim * fy * (2 - fy)), ye - L * fy; l = np.r_[0, np.cumsum(np.hypot(np.diff(X), np.diff(Y)))]; Z = s.z(np.c_[X, Y])
        c = np.searchsorted(l, l[-1] * .48); h = l[-1] - l[c]; q = np.clip((l - l[c]) / h, 0, 1); m0 = (Z[c + 5] - Z[c - 5]) / (l[c + 5] - l[c - 5]) * h; m1 = (B[i + 1, 2] - B[i, 2]) / np.linalg.norm((B[i + 1] - B[i])[:2]) * h
        Z = np.where(q > 0, (2 * q ** 3 - 3 * q ** 2 + 1) * Z[c] + (q ** 3 - 2 * q ** 2 + q) * m0 + (3 * q ** 2 - 2 * q ** 3) * B[i, 2] + (q ** 3 - q ** 2) * m1, Z)
        w = np.clip(np.abs(AZ) / AZ[i], 0, 1) * l[-1]; E = np.c_[np.interp(w, l, X) * np.sign(AZ), np.interp(w, l, Y), np.interp(w, l, Z)]; on = np.abs(AZ) < AZ[i]; E[~on] = B[~on]; return E
    def add(s, g, B, t, b=PEAK, under=0.):
        """rows for the grid g: the underside from the crown's edge B out, round the rim and back over the top"""
        E = s.outline(B); w = np.linalg.norm(E - B, axis=1); t = (t * np.clip(w / .04, 0, 1))[:, None]; S = []; N = []
        for u in (0, .05, .22, .42, .62, .82, 1):
            P = B + (E - B) * u; P[:, 2] = s.z(P) + (B[:, 2] - s.z(B)) * (1 - u) + (E[:, 2] - s.z(E)) * u; S.append(P); N.append(unit(np.stack([2 * s.k * P[:, 0], np.full(NA + 1, -s.s), np.ones(NA + 1)], 1)))
        for P, n in zip(S, N): g.add(P - n * t / 2, b, under)
        g.add(E + unit(S[-1] - S[-2] + 1e-9 * N[-1]) * t * .5, b, under / 2)
        for P, n in zip(S[::-1], N[::-1]): g.add(P + n * t / 2, b, 0.)
        return E
    def uv(s, p, E, n=7):
        """uv.y = 1 at the outer edge and from there the distance to it, in metres, so the rows of stitches follow the edge; on up the crown it goes on growing"""
        V = p["V"].reshape(NA + 1, -1, 3); uv = p["uv"].reshape(NA + 1, -1, 2); k = np.abs(AZ) <= s.end + 4; Q = E[k]; Q = np.concatenate([Q[:-1] + (Q[1:] - Q[:-1]) * q for q in np.linspace(0, 1, 8)[:-1]])
        d = np.linalg.norm(V[:, n + 1:2 * n + 1, None] - Q[None, None], axis=3).min(2) * (np.abs(AZ) < s.end)[:, None]; up = uv[:, 2 * n:, 1] - uv[:, 2 * n:2 * n + 1, 1]
        uv[:, :n + 1, 1] += 1 - uv[:, n:n + 1, 1]; uv[:, n + 1:2 * n + 1, 1] = 1 + d; uv[:, 2 * n:, 1] = 1 + d[:, -1:] + up; p["uv"] = uv.reshape(-1, 2)
        ao = p["ao"].reshape(NA + 1, -1); ao[:, 2 * n:2 * n + 2] *= 1 - .58 * np.clip(np.linalg.norm(E - V[:, 2 * n + 1], axis=1) / .03, 0, 1)[:, None]; p["ao"] = ao.reshape(-1); return p      # the seam lies in a fine shadow
def cap(hd, flat=False):
    """1 baseball cap with a bent peak, 2 snapback with a flat peak. Six sewn panels: the two at the front are stiff and stand straight up, then the
    crown rounds over low and close to the head. A peak with rows of stitches along its edge, sewn eyelets and a flat button"""
    f, b, off = (74, 103, .008) if not flat else (70, 100, .009); B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid(); a = np.radians(AZ); dg = np.degrees(a)
    front = np.clip(np.cos(a), 0, 1) ** 1.2; H = reach(hd, O, U) + (.013 if not flat else .016); hz = B - O
    P1 = B + e * (-.001 + .009 * front)[:, None] + U * (H * (.56 + .10 * front if not flat else .64 + .10 * front))[:, None]
    P2 = O + hz * (.70 + .03 * front if not flat else .78 + .03 * front)[:, None] + U * (H * (1.03 - .13 * front))[:, None]; T = np.array([C[0], C[1], (O + U * H)[2] + .0085])      # the panels meet right above the middle of the head
    def F(s_):
        s_ = s_[:, None]; P = (1 - s_) ** 3 * B + 3 * s_ * (1 - s_) ** 2 * P1 + 3 * s_ ** 2 * (1 - s_) * P2 + s_ ** 3 * T
        q = P - C; l = np.linalg.norm(q, axis=1); d = q / l[:, None]; m = hd.sk.r(d) + off; x_ = l - m
        return C + d * (m + np.where(s_[:, 0] > 0, .5 * (x_ + np.sqrt(x_ * x_ + .005 ** 2)), x_))[:, None]
    if flat:
        brim(g, B, O, U, e, np.clip(1 - (dg / 86) ** 2, 0, 1) ** 1.3 * .106, lambda u: -.012 * u, t=.0062, b=PEAK, c=0., under=1., ahead=.78); R = [F(np.full(NA + 1, q)) for q in np.linspace(0, 1, 26)]; f0 = f
    else:
        bent = Bent(z0=1.6045, y0=-.156, k=5.1, slope=.25, tip=.113, end=94, back=lambda P: 1.5265 - .18 * (P[:, 1] - .012)); f0 = 73
        a_ = bent.cut(F); R = [F(a_ + (1 - a_) * q) for q in np.r_[0, .02, np.linspace(.06, 1, 25)]]; E = bent.add(g, R[0], t=.0046)
    for P in R: g.add(P)
    p = peak_uv(g.piece()) if flat else bent.uv(g.piece(), E); n_ = np.array([0, 0, 1.]); ry = Rays((p["V"], p["T"])); top = ry.hit(C + n_ * .5, -n_)[0][0]
    btn = button(top, n_, .0105, .0078)
    holes = []
    for az_ in (-150, -90, -30, 30, 90, 150):                          # one in the middle of each panel
        nn = direction(np.array(float(az_)), np.array(37.)); P_, m_, _ = (q[0] if np.ndim(q) else q for q in ry.hit(C + nn * .5, -nn)); m_ = unit(m_) * np.sign(m_ @ nn)
        t1 = unit(np.cross(m_, U)); t2 = np.cross(m_, t1); holes.append(ring_of(np.stack([P_ + (np.cos(q) * t1 + np.sin(q) * t2) * .0036 for q in np.linspace(0, 2 * np.pi, 15)[:-1]]), .0011, 6, b=.30)); holes.append(tube(np.array([P_ - m_ * .0006, P_ + m_ * .0005]), .0030, 12, b=1.))
    return [p, btn, *holes], dict(fit=[f0, b, None, off - .003, 22], seam=[6, 0, .0062], logo=(0, 51 if flat else 49.5, .044, .034, off + .010))
def visor(hd):
    """3 a sun visor: only a padded band and a bent peak, the top of the head is open"""
    off = .0108; _, d0 = hd.band(74, 103, off); g = Grid(); up = np.broadcast_to(direction(np.array(180.), np.array(0.)), d0.shape)
    F = lambda s, o=0.: hd.at(unit(slerp(d0, up, s[:, None])), off + o)
    bent = Bent(z0=1.602, y0=-.158, k=4.9, slope=.26, tip=.102, end=94, back=lambda P: 1.5245 - .17 * (P[:, 1] - .012)); a = bent.cut(F); B = F(a); E = bent.add(g, B, t=.0050)
    z_ = meet(F, lambda P: 1.671 - .47 * (P[:, 1] + .150)); band = [F(a + (z_ - a) * q, o) for q, o in ((0, 0), (.06, .0004), (.28, .0021), (.52, .0029), (.76, .0028), (1, .002))]; mid, top = band[-3], band[-1]      # the upper edge lies in one plane: tall over the forehead, a strap at the back
    T = .0065; n_ = unit(top - C); t_ = unit(top - mid)                  # the band is about 6 mm thick, its top edge rolled round
    for P in band[:-1]: g.add(P)
    g.add(top - t_ * .002 + n_ * .0006)
    for q in np.linspace(.25, .75, 3) * np.pi: g.add(top - t_ * .002 + t_ * (T / 2 + .0005) * np.sin(q) - n_ * (T / 2) * (1 - np.cos(q)))
    g.add(top - t_ * .002 - n_ * T); g.add(mid - n_ * T); g.add(B - unit(B - C) * T)
    p = bent.uv(g.piece(), E); return [p], dict(fit=[73, 103, 44, .008, 14], seam=[0, 0, .0062], logo=(0, 52, .044, .024, off + .003))
def bucket(hd):
    """4 bucket (boonie) hat: soft cotton crown with a belt in loops, air holes, a limp brim that hangs at the sides with stitched rings, and a chin cord"""
    f, b, off = 70, 92, .010; B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid(); a = np.radians(AZ); sd = np.sin(a) ** 2
    brim(g, B, O, U, e, .074 + .006 * np.cos(a), lambda u: -(.034 + .016 * sd) * u - (.006 + .018 * sd) * u * u + (.0045 * np.sin(3 * a + .8) + .0030 * np.sin(5 * a + 2.)) * u ** 2, t=.0050, n=9)
    prof = [(1, 0, 0), (.997, 0, .008), (.995, 0, .022), (.990, 0, .032), (.989, 0, .0345), (.988, 0, .037), (.985, 0, .044), (.978, 0, .056), (.97, 0, .066), (.95, 0, .080), (.915, 0, .091), (.86, 0, .099), (.78, 0, .1045), (.66, 0, .108), (.45, 0, .111), (.22, 0, .112), (0, 0, .112)]
    # soft cotton: it gives a little here and there, most round the upper edge
    slack = lambda h: float(ss(.035, .085, h)) * (.0036 * np.sin(4 * a + .6 + h * 40) + .0026 * np.sin(7 * a + 2.1 - h * 55))
    lathe(g, O, U, e, B, prof, shape=lambda P, f_, h: P + e * (slack(h) * min(f_ * 1.2, 1))[:, None] + U * (slack(h) * .6 * f_)[:, None], hd=hd, top=.009, off=off)
    p = g.piece(); ry = Rays((p["V"], p["T"]))
    def on(h, az, o):                                                   # the point h metres up the side of the crown, o metres out from it
        e_ = np.stack([np.interp(az, AZ, e[:, k]) for k in range(3)], -1); e_ = unit(e_); q = O + U * np.asarray(h)[..., None]; hit = ry.hit(np.broadcast_to(q, e_.shape) + e_ * .30, -e_)[0]; return hit + e_ * np.asarray(o)[..., None]
    loops_ = np.arange(-180, 180, 360 / 16) + 360 / 32; gap = np.abs(((AZ[:, None] - loops_ + 180) % 360) - 180).min(1) / (360 / 32)     # 0 at a loop, 1 midway
    puff = .0016 + .0034 * np.sin(np.pi / 2 * np.clip(gap, 0, 1)) ** .8; r = Grid()
    for h, k in ((.0125, -.6), (.0125, .6), (.0150, 1.), (.0225, 1.12), (.0300, 1.), (.0325, .6), (.0325, -.6)): r.add(on(np.full(NA + 1, h), AZ, puff * k), .22)
    bars = [tube(on(np.array([.0085, .0115, .0225, .0335, .0365]), np.full(5, z), np.array([.0004, .0030, .0036, .0030, .0004])), np.array([.0030, .0034, .0034, .0034, .0030]), 8, b=.38) for z in loops_]
    holes = []
    for z in (-68, -52, 52, 68):
        m = on(np.array([.060]), np.array([float(z)]), np.array([.0006]))[0]; q = on(np.array([.060, .064]), np.array([z + 2., float(z)]), np.array([.0006, .0006])); u_, v_ = unit(q[0] - m), unit(q[1] - m)
        holes.append(ring_of(np.stack([m + (np.cos(t_) * u_ + np.sin(t_) * v_) * .0040 for t_ in np.linspace(0, 2 * np.pi, 13)[:-1]]), .0013, 6, b=1.)); holes.append(tube(np.array([m - np.cross(u_, v_) * .0006, m + np.cross(u_, v_) * .0006]), .0036, 10, b=1.))
    return [p, r.piece(), *bars, *holes], dict(fit=[f, b, None, off - .003, 18], seam=[0, .013, .150], cord=(f, b, off), logo=(0, f - 21, .040, .026, off + .012))
def fedora(hd, cowboy=False):
    """5 fedora: a dented crown with a ribbon, the brim down at the front and up at the back.  10 cowboy hat: higher crown, sides of the brim curled up"""
    f, b, off = (71, 92, .013) if not cowboy else (70, 91, .014); B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid(); a = np.radians(AZ)
    if not cowboy: brim(g, B, O, U, e, np.full(NA + 1, .090), lambda u: (-.028 * np.clip(np.cos(a), 0, 1) ** 2 + .018 * np.clip(-np.cos(a), 0, 1) ** 2 + .014 * np.sin(a) ** 2) * u ** 1.6, t=.0060, x="felt")
    else: brim(g, B, O, U, e, .108 + .012 * np.sin(a) ** 2, lambda u: (.070 * np.sin(a) ** 2 * u ** 2.2 - .026 * np.cos(a) ** 2 * u), t=.0060, x="felt", n=9)
    H = .118 if not cowboy else .136; rib = .030 if not cowboy else .012
    prof = [(1, 0, 0, 1.), (.995, 0, rib * .5, 1.), (.99, 0, rib, 1.), (.985, .0012, rib + .0012), (.97, 0, rib + .006), (.955, 0, H * .42), (.94, 0, H * .52), (.925, 0, H * .62), (.905, 0, H * .71), (.885, 0, H * .79), (.86, 0, H * .87), (.835, 0, H * .93), (.80, 0, H * .97), (.70, 0, H), (.55, 0, H * .96), (.35, 0, H * .90), (.15, 0, H * .86), (0, 0, H * .85)]
    top_ = .040 if not cowboy else .050; k0 = (reach(hd, O, U) + top_) / H
    def shape(P, f_, h_):
        q = P - O; s = np.clip((h_ / k0 - rib) / (H - rib), 0, 1); side = (q @ np.cross(U, e[0]))[:, None] if False else None
        x_ = q @ np.array([1., 0, 0]); y_ = q @ np.array([0, -1., 0])                                     # across, forward
        hz = q - U * (q @ U)[:, None]; fr = np.clip(np.cos(a), 0, 1)
        P = P - np.c_[x_, 0 * x_, 0 * x_] * (.17 * ss(.15, 1, s) * fr ** .8)[:, None]                  # the crown narrows towards the front
        pinch = np.exp(-((np.abs(np.degrees(a)) - 31) / 12) ** 2) * np.exp(-((s - .76) / .20) ** 2)     # and is pinched on both sides there: two soft, oval dents
        P = P - unit(hz + 1e-9) * (pinch * (.030 if cowboy else .030) * np.clip(np.linalg.norm(hz, axis=1) / .08, 0, 1))[:, None]
        crease = np.exp(-(x_ / .034) ** 2) * ss(.45, 1, s) ** 1.5 * (.8 + .2 * np.tanh(-y_ / .04)) * (.024 if not cowboy else .028)   # the long dent along the top
        return P - U * crease[:, None]
    lathe(g, O, U, e, B, prof, x="felt", shape=shape, hd=hd, top=top_, off=off)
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
def puffed(g, hd, d0, off, lift, n=18, x="felt", flat=None, seams=0, dip=.0, pole=(180., 6.), sag=None):
    """a soft crown over the skull: lift(s, az) metres out from it at s = 0 (band) .. 1 (top); flat = (O, U, h): the top is pressed flat h metres
    above the band's middle; seams: that many panels, each a little puffed between its seams"""
    T0 = direction(np.array(pole[0], float), np.array(pole[1], float)); rows = []
    for s_ in np.linspace(0, 1, n):
        d = unit(slerp(d0, np.broadcast_to(T0, d0.shape), s_)); l = lift(s_, AZ)
        if seams: l = l - dip * ss(.05, .3, s_) * (1 - np.abs(np.sin(np.radians(AZ) * seams / 2))) ** 6
        P = hd.at(d, off + l)
        if sag is not None: P = P + sag(s_)                             # the soft front falls a little over the peak
        if flat is not None:
            O, U, h = flat; up = (P - O) @ U; over = .5 * (up - h + np.sqrt((up - h) ** 2 + .010 ** 2)); P = P - U * over[:, None] * float(ss(.0, .5, s_))
        rows.append(P)
    for P in rows: g.add(P, x=x)
def beret(hd):
    """8 beret: soft felt that lies over the head, puffs out a little past it and leans to one side; a little stalk on top"""
    f, b, off = 58, 96, .006; B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid(); a = np.radians(AZ)
    g.add(B - unit(B - C) * .005, x="felt")
    lean = np.sin(a - .30); k = .5 + .5 * lean                          # k = 1 on the figure's left, the low side; 0 on the high side
    H = reach(hd, O, U); T = O + U * (H + .020) + np.array([-.012, .010, 0])   # the middle of the top, a little over to the high side
    # each column is one soft curve: out from the band, round the rim and over to the middle. The low side hangs out and down, the high side stands up
    fr = np.exp(-(np.angle(np.exp(1j * (a - .30))) / .85) ** 2)                 # over the forehead the fold comes forward and hangs a little over the edge
    g.add(B, .18, x="felt"); g.add(B + U * .007 - e * .001, .18, x="felt"); B0 = B + U * .009 - e * .001           # a narrow edge, in the shade under the fold
    P1 = B0 + e * (.022 + .062 * k ** 1.4 + .034 * fr)[:, None] + U * (.006 - .034 * k ** 1.6 - .016 * fr)[:, None]
    P2 = B0 + e * (.012 + .046 * k + .022 * fr)[:, None] + U * (H * (1.10 - .42 * k - .10 * fr))[:, None]
    dark = [np.full(NA + 1, .55)] * 3
    for s_ in 1 - (1 - np.linspace(0, 1, 30)) ** 1.15:
        P = (1 - s_) ** 3 * B0 + 3 * s_ * (1 - s_) ** 2 * P1 + 3 * s_ ** 2 * (1 - s_) * P2 + s_ ** 3 * T
        q = P - C; l = np.linalg.norm(q, axis=1); d = q / l[:, None]; m = hd.sk.r(d) + off + .002; x_ = l - m
        l = m + .5 * (x_ + np.sqrt(x_ * x_ + .006 ** 2)) * float(ss(0, .08, s_)) + np.maximum(x_, 0) * (1 - float(ss(0, .08, s_)))      # never into the head, without a crease
        dent = (.0088 * np.sin(3 * a + 1.0 + 2.2 * s_) + .0055 * np.sin(5 * a + .6 - 3 * s_)) * np.sin(np.pi * s_) ** 1.5; l = l + dent       # wide, soft dents in the felt
        dark.append(1 - .16 * np.clip(-dent / .010, 0, 1) - .64 * (.40 + .60 * fr) * bell(s_, .06, .17))                        # shade in the dents and where the fold turns in under itself
        g.add(C + d * l[:, None], x="felt")
    p = g.piece(); p["ao"] = np.stack(dark, 1).reshape(-1); hit, _, _ = Rays((p["V"], p["T"])).hit(C + [0, 0, .5], [0, 0, -1.]); top = hit[0]; n_ = np.array([0, 0, 1.])
    st = glue(tube(np.array([top - n_ * .004, top + n_ * .010 + [.003, 0, 0], top + n_ * .019 + [.009, 0, 0]]), np.array([.0046, .0042, .0046]), 12, b=1.), tube(np.array([top - n_ * .001, top + n_ * .0015]), .0055, 12, b=1.))   # the little stalk and the tuft it sits in
    return [p, st], dict(fit=[f, b, None, off - .002, 16], seam=[0, 0, 0])
def flatcap(hd):
    """9 flat cap (newsboy): eight soft tweed panels sewn together under a button on top; low and flat, and at the front the cloth rolls
    forward and falls over a short peak"""
    f, b, off = 64, 100, .008; B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid(); a = np.radians(AZ)
    brim(g, B, O, U, e, np.clip(1 - (np.degrees(a) / 68) ** 2, 0, 1) ** .45 * .027, lambda u: -.018 * u - .006 * u * u, t=.0055, x="tweed", ahead=.45)
    front = np.clip(np.cos(a), 0, 1) ** 1.3
    # out from the skull: a quick roll at the front (the fold over the peak), a gentle puff all round, and little on top
    side = np.abs(np.sin(a)) ** 1.6 * (1 - .35 * np.clip(-np.cos(a), 0, 1))                          # the cloth is cut wide: it hangs out over the ears and falls
    fold = lambda s: (.0062 * np.sin(3 * a + .9 + 5 * s) + .0050 * np.sin(5 * a + 2.4 - 7 * s) + .0026 * np.sin(9 * a + 1. + 9 * s)) * float(ss(.08, .26, s)) * (1 - float(ss(.58, .92, s)))   # soft folds
    lift = lambda s, az: .002 + .040 * front * ss(.0, .09, s) * (1 - .75 * ss(.12, .55, s)) + .014 * ss(.0, .22, s) * (1 - .55 * ss(.40, .95, s)) + .026 * side * ss(.0, .13, s) * (1 - .85 * ss(.18, .75, s)) + fold(s)
    sag = lambda s: -U * (.010 * front * bell(s, .07, .06) + .020 * side * bell(s, .12, .10))[:, None]
    puffed(g, hd, d0, off, lift, n=40, x="tweed", seams=8, dip=.007, pole=(0., 0.), sag=sag, flat=(O, U, reach(hd, O, U) + off - .002))
    p = g.piece(); m = len(g.rows); p["ao"] = np.stack([np.ones(NA + 1)] * (m - 40) + [1 - .28 * np.clip(-fold(q) / .008, 0, 1) for q in np.linspace(0, 1, 40)], 1).reshape(-1); hit, _, _ = Rays((p["V"], p["T"])).hit(C + [0, 0, .5], [0, 0, -1.]); top = hit[0]
    btn = button(top, np.array([0, 0, 1.]), .0140, .0195)
    return [p, btn], dict(fit=[f + 4, b, None, off - .002, 20], seam=[8, 0, 0])
HATS = dict(cap=lambda h: cap(h), snap=lambda h: cap(h, True), visor=visor, bucket=bucket, fedora=lambda h: fedora(h), straw=straw, fez=fez, beret=beret, flat=flatcap, cowboy=lambda h: fedora(h, True))
MATS = dict(cap="twill", snap="twill", visor="twill", bucket="twill", fedora="felt", straw="straw", fez="felt", beret="felt", flat="tweed", cowboy="felt")

def chin_cord(hd, f, b, off, faces):
    """the bucket hat's cord: a taut string from both sides of the band, down in front of the ears and under the chin. It is the lower half of the
    outline of all the face shapes together, cut by one plane, so it is smooth and clear of every one of them"""
    from scipy.spatial import ConvexHull
    B, _ = hd.band(f, b, off); L, R = (B[int(np.argmin(np.abs(AZ - q)))] for q in (74, -74)); mid = (L + R) / 2; X = unit(L - R); Y = np.array([0, -.070, 1.292]) - mid; Y = unit(Y - X * (Y @ X)); n_ = np.cross(X, Y)
    F = np.concatenate(faces); F = F[(F[:, 2] > 1.27) & (np.abs((F - mid) @ n_) < .006)] - mid; w = np.linalg.norm(L - R) / 2
    Q = np.c_[F @ X, F @ Y]; Q = np.concatenate([Q[Q[:, 1] > .02], [[w, 0], [-w, 0]]]); Q = Q[ConvexHull(Q).vertices]; Q = Q + unit(Q - [0, Q[:, 1].max() * .4]) * .0035
    k = np.argsort(np.arctan2(Q[:, 0], Q[:, 1])); Q = Q[k]; Q = np.concatenate([[[-w, -.004]], Q[(Q[:, 1] > .004)], [[w, -.004]]]); q = resampled(np.c_[Q, 0 * Q[:, :1]], 61)[:, :2]
    for _ in range(14): q[1:-1] = .25 * q[:-2] + .5 * q[1:-1] + .25 * q[2:]
    P = mid + X * q[:, :1] + Y * (q[:, 1:] + .002); low = P[30]; dn = np.array([0, -.10, -1.]); dn = unit(dn)
    bead = tube(low + dn * np.array([-.004, -.002, .004, .010, .012])[:, None], np.array([.0030, .0046, .0052, .0046, .0030]), 12, b=1.)
    ends = [tube(resampled(np.array([low + dn * .010, low + dn * .020 + [s * .003, 0, 0], low + dn * .034 + [s * .006, -.002, 0]]), 6), .0017, 6, b=.4) for s in (1, -1)]
    return [tube(P, .0019, 7, b=.4), bead, *ends]

def add_hats(pk, items, skin, faces, ONLY=None):
    """called from build.py: every hat as hat-<id> (bone head), and the logo patch hatlogo-<id> where a brand mark can go"""
    sk = Skull(P0, T0); hd = Head(sk); out = {}
    for k, f in HATS.items():
        if ONLY and "hat-" + k not in ONLY: continue
        parts, info = f(hd)
        if "cord" in info: parts += chin_cord(hd, *info.pop("cord"), faces)
        g = glue(*parts); stuff = STUFF[MATS[k]]; g["c"][:, 2] = np.where(g["c"][:, 2] > 0, g["c"][:, 2], stuff)
        if k in ("cap", "snap", "visor"): g["c"][:, 2] = np.where(np.arange(len(g["V"])) >= len(parts[0]["V"]), STUFF["twill"], g["c"][:, 2])
        a_ = ambient(Rays((g["V"], g["T"]), skin), g["V"], g["N"], far=.10, off=.002) * g["ao"]; lg = info.pop("logo", None)
        pk.add("hat-" + k, g["V"], g["T"], np.c_[np.clip(a_ * 1.08, 0, 1), g["c"]], uv=g["uv"], nm=g["N"], wide=True, bone="head")
        ft = info["fit"]; ft[0] += 11 if k in ("cap", "snap", "flat", "visor") else 3; ft[1] += 3; ft[4] = 6
        if k == "bucket": ft[0] += 8; ft[1] += 10; ft[4] = 16      # the brim hangs down, so the hair stays in under it too
        if k in ("cap", "visor"): ft[4] = 10
            # under a peak the fringe is pressed further down, so it does not stick out in front
                       # the hair is pressed a little below the hat's edge too, so none peeks out under it
        items["hat-" + k] = dict(slot="hat", mat="hat", **info)
        if lg:
            p = logo_patch(hd, *lg); d_ = unit(p["V"] - C); hit, _, ok = Rays((g["V"], g["T"])).hit(C + d_ * .4, -d_); p["V"] = np.where(ok[:, None], hit + d_ * .0018, p["V"]); p["N"] = normals(p["V"], p["T"]); pk.add("hatlogo-" + k, p["V"], p["T"], np.ones((len(p["V"]), 4)), uv=p["uv"], nm=p["N"], bone="head"); items["hat-" + k]["logo"] = "hatlogo-" + k; items["hatlogo-" + k] = dict(slot="hatlogo", mat="logo")
        print(f"hat-{k:8s} {len(g['V']):6d} v {len(g['T']):6d} t", flush=True)
    R = np.round(sk.R[::2, ::2] * 10000).astype(int)            # the skull every 8 degrees, for pressing hair under a hat
    return dict(R=R.reshape(-1).tolist(), rows=int(R.shape[0]), cols=int(R.shape[1]), step=8, c=[float(C[0]), float(C[2]), float(-C[1])])
