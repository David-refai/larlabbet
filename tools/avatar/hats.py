"""Hats (David's sheet of 10, 2026-12-23). Every hat is one grid of points: the rows go from the inside of the brim, round its edge, over the brim,
up the band and the crown to the top, and the columns go once round the head. The band is fitted to the skull, so every hat sits on the head and
not in it; above the band a hat either follows the skull (caps, visor, beret, flat cap) or has its own shape (fedora, cowboy hat, fez ...).
Hats follow the head bone stiffly, like the glasses. Each hat also stores `fit`: where its band runs and how much room it leaves, so the app can
press the hair under it (`underHat` in app/src/avatar/figure.ts). Hats with `logo` get a small patch on the front for a brand mark; the mark itself
is a picture made in the app (brands.ts), so no logo is in this file.
tint: r = light, g = second colour (band, button), b = third colour (under the peak, tassel), a = the stuff: see STUFF."""
from clothes import *
from hair import C, Skull, direction, slerp, gaussian_filter
from scipy.ndimage import map_coordinates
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
def brim(g, B, O, U, e, w, h, t=.0055, b=0., c=0., x="twill", under=None, n=7, ahead=0., u=None):
    """a brim out from the band B: w (per column) metres wide, h(u) its height at u = 0..1 of the way out, with rows at n even steps or at `u`; the underside has colour c (or `under`)"""
    fw_ = np.array([0, -1., 0]); fw_ = unit(fw_ - U * (fw_ @ U)); e = unit(e * (1 - ahead) + fw_ * ahead) if ahead else e      # a peak points forward, not out to the sides
    u = np.linspace(0, 1, n) if u is None else np.array(u, float); n = len(u); wk = np.clip(np.broadcast_to(w, NA + 1) / .02, 0, 1)[:, None]; S = [B + e * (w * k)[:, None] + U * np.asarray(h(k))[..., None] * np.ones((NA + 1, 1)) * wk for k in u]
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
    def surface(s): return [s.z0, -s.y0, s.k, s.s]                       # for the app, which leads big glasses in under the peak (app/src/avatar/peak.ts)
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
    def add(s, g, B, t, b=PEAK, under=0., x="twill"):
        """rows for the grid g: the underside from the crown's edge B out, round the rim and back over the top"""
        E = s.outline(B); w = np.linalg.norm(E - B, axis=1); t = (t * np.clip(w / .04, 0, 1))[:, None]; S = []; N = []
        for u in (0, .05, .22, .42, .62, .82, 1):
            P = B + (E - B) * u; P[:, 2] = s.z(P) + (B[:, 2] - s.z(B)) * (1 - u) + (E[:, 2] - s.z(E)) * u; S.append(P); N.append(unit(np.stack([2 * s.k * P[:, 0], np.full(NA + 1, -s.s), np.ones(NA + 1)], 1)))
        for P, n in zip(S, N): g.add(P - n * t / 2, b, under, x)
        g.add(E + unit(S[-1] - S[-2] + 1e-9 * N[-1]) * t * .5, b, under / 2, x)
        for P, n in zip(S[::-1], N[::-1]): g.add(P + n * t / 2, b, 0., x)
        return E
    def uv(s, p, E, n=7):
        """uv.y = 1 at the outer edge and from there the distance to it, in metres, so the rows of stitches follow the edge. The crown starts at 2 at its hem"""
        V = p["V"].reshape(NA + 1, -1, 3); uv = p["uv"].reshape(NA + 1, -1, 2); k = np.abs(AZ) <= s.end + 4; Q = E[k]; Q = np.concatenate([Q[:-1] + (Q[1:] - Q[:-1]) * q for q in np.linspace(0, 1, 8)[:-1]])
        d = np.linalg.norm(V[:, n + 1:2 * n + 1, None] - Q[None, None], axis=3).min(2) * (np.abs(AZ) < s.end)[:, None]; m = 2 * n + 1
        uv[:, :n + 1, 1] += 1 - uv[:, n:n + 1, 1]; uv[:, m:, 1] += 2 - uv[:, m:m + 1, 1]; uv[:, n + 1:m, 1] = 1 + d; p["uv"] = uv.reshape(-1, 2)
        ao = p["ao"].reshape(NA + 1, -1); w = np.clip(np.linalg.norm(E - V[:, m], axis=1) / .03, 0, 1)[:, None]; ao[:, m - 1:m + 1] *= 1 - .80 * w; ao[:, m - 2:m - 1] *= 1 - .25 * w; ao[:, m + 1:m + 2] *= 1 - .50 * w; p["ao"] = ao.reshape(-1); return p      # the seam lies in a fine shadow
HEM = np.array([.004, .010, .018, .030, .048]), np.array([.0014, .0018, .0016, .0011, .0005])
def hem(R, O):
    """the lowest rows of a crown (at the shares HEM[0] of the way up) are a hem that lies on the peak: it stands out a little, so there is a fine dark line where they meet"""
    for k, o in enumerate(HEM[1]): R[k + 1] = R[k + 1] + unit(R[k + 1] - O) * o
    return R
def cap(hd, flat=False):
    """1 baseball cap with a bent peak, 2 snapback with a flat peak. Six sewn panels: the two at the front are stiff and stand straight up, the sides go
    up almost as straight, then the crown rounds over low and close to the head. A peak with rows of stitches along its edge, a stitched hem that lies
    on the peak, sewn eyelets and a flat button. The cap's outline from the front was measured on David's sheets"""
    f, b, off = (74, 103, .009) if not flat else (70, 100, .009); B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid(); a = np.radians(AZ); dg = np.degrees(a)
    front, back = np.clip(np.cos(a), 0, 1) ** 1.2, np.clip(-np.cos(a), 0, 1) ** 1.2; H = reach(hd, O, U) + (.011 if not flat else .016); hz = B - O
    # each column is a curve from the band B up to the button T. P1: how high it goes straight up; P2: how far out and how high its shoulder lies
    up, sh, hi = (.68 + .04 * front - .12 * back, .85 - .05 * front - .13 * back, .91 - .02 * front + .11 * back) if not flat else (.64 + .10 * front, .78 + .03 * front, 1.03 - .13 * front)
    P1 = B + e * (-.001 + (.012 if not flat else .009) * front)[:, None] + U * (H * up)[:, None]
    P2 = O + hz * sh[:, None] + U * (H * hi)[:, None]; T = np.array([C[0], C[1], (O + U * H)[2] + (.0130 if not flat else .0085)])      # the panels meet right above the middle of the head
    def F(s_):
        s_ = s_[:, None]; P = (1 - s_) ** 3 * B + 3 * s_ * (1 - s_) ** 2 * P1 + 3 * s_ ** 2 * (1 - s_) * P2 + s_ ** 3 * T
        q = P - C; l = np.linalg.norm(q, axis=1); d = q / l[:, None]; m = hd.sk.r(d) + off; x_ = l - m
        return C + d * (m + np.where(s_[:, 0] > 0, .5 * (x_ + np.sqrt(x_ * x_ + .005 ** 2)), x_))[:, None]
    if flat:
        brim(g, B, O, U, e, np.clip(1 - (dg / 86) ** 2, 0, 1) ** 1.3 * .106, lambda u: -.012 * u, t=.0062, b=PEAK, c=0., under=1., ahead=.78); R = [F(np.full(NA + 1, q)) for q in np.linspace(0, 1, 26)]; f0 = f
    else:
        bent = Bent(z0=1.6045, y0=-.156, k=5.1, slope=.25, tip=.113, end=94, back=lambda P: 1.5265 - .18 * (P[:, 1] - .012)); f0 = 73
        a_ = bent.cut(F); R = [F(a_ + (1 - a_) * q) for q in np.r_[0, HEM[0], np.linspace(.075, 1, 24)]]; E = bent.add(g, R[0], t=.0046); R = hem(R, C)
    for P in R: g.add(P)
    p = peak_uv(g.piece()) if flat else bent.uv(g.piece(), E); n_ = np.array([0, 0, 1.]); ry = Rays((p["V"], p["T"])); top = ry.hit(C + n_ * .5, -n_)[0][0]
    btn = button(top, n_, .0128 if not flat else .0105, .0082 if not flat else .0078)
    holes = []
    for az_ in (-150, -90, -30, 30, 90, 150):                          # one in the middle of each panel
        nn = direction(np.array(float(az_)), np.array(37.)); P_, m_, _ = (q[0] if np.ndim(q) else q for q in ry.hit(C + nn * .5, -nn)); m_ = unit(m_) * np.sign(m_ @ nn)
        t1 = unit(np.cross(m_, U)); t2 = np.cross(m_, t1); holes.append(ring_of(np.stack([P_ + (np.cos(q) * t1 + np.sin(q) * t2) * .0036 for q in np.linspace(0, 2 * np.pi, 15)[:-1]]), .0011, 6, b=.30)); holes.append(tube(np.array([P_ - m_ * .0006, P_ + m_ * .0005]), .0030, 12, b=1.))
    return [p, btn, *holes], dict(fit=[f0, b, None, off - .003, 22], seam=[6, 0, .0062], logo=(0, 51 if flat else 49.5, .044, .034, off + .010), **({} if flat else dict(peak=bent.surface())))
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
    p = bent.uv(g.piece(), E); return [p], dict(fit=[73, 103, 44, .008, 14], seam=[0, 0, .0062], logo=(0, 52, .044, .024, off + .003), peak=bent.surface())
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
def plain(hd):
    """the plain bucket hat (no. 10 on David's sheet of head coverings): a crown like a low cone with a flat top, sewn to a brim that slopes down all round
    like a bell, with rows of stitches. Nothing on the crown and no cord. It sits a little back on the head, so the brim is highest over the forehead"""
    f, b, off = 58, 95, .019; B, d0 = hd.band(f, b, off); O, U, e = frame(B); g = Grid(); a = RA; r = np.abs(B[:, 0]).max(); sewn = np.where(np.abs(AZ) == 90, .0196, 0); wave = .0020 * np.sin(4 * a + .7) + .0014 * np.sin(7 * a + 2.)
    brim(g, B, O, U, e, np.full(NA + 1, .355 * r), lambda u: -r * (.27 * u + .26 * u * u) + wave * u * u, t=.0058, b=sewn, u=(0, .06, .2, .36, .52, .68, .84, 1)); n = (len(g.rows) - 1) // 2
    # the outline from the front, measured on the sheet: a hem that lies on the brim, the side, the shoulder, the raised seam round the top, and the top
    side = [(1, -.0004, .0026), (1, .0016, .0034), (1, .0020, .0062), (.998, .0014, .0099), (.995, .0005, .014), (.990, 0, .022), (.980, 0, .034), (.967, 0, .048), (.952, 0, .063), (.935, 0, .079), (.918, 0, .094), (.900, 0, .106), (.877, 0, .1165), (.849, 0, .1255), (.817, 0, .1325), (.782, 0, .1380), (.768, .0009, .1406)]
    flat = [(.768, .0009, .1406), (.752, .0005, .1420), (.740, 0, .1421), (.68, 0, .1448), (.57, 0, .1474), (.43, 0, .1494), (.24, 0, .1505), (0, 0, .1509)]
    k = (reach(hd, O, U) + .009) / flat[-1][2]
    def shape(P, f_, h):
        h = h / k; P = P + (e * min(f_ * 1.3, 1) + U * .5 * f_) * (float(ss(.02, .06, h) * (1 - .8 * ss(.10, .14, h))) * (.0021 * np.sin(3 * a + .4 + h * 26) + .0013 * np.sin(5 * a + 2.4 - h * 34)))[:, None]      # soft cotton gives a little here and there
        q = P - C; l = np.linalg.norm(q, axis=1)[:, None]; m = hd.sk.r(q / l)[:, None] + .013; x = l - m; return C + q / l * (m + .5 * (x + np.sqrt(x * x + .003 ** 2)))                              # and never lies on the head
    lathe(g, O, U, e, B, [(q[0], q[1], q[2] * k) for q in side + flat], b=sewn, shape=shape)                      # brim and crown are two pieces of cloth each, sewn together over the ears
    p = g.piece(); uv = p["uv"].reshape(NA + 1, -1, 2); y = uv[..., 1].copy(); c = 2 * n + 1; m = c + len(side); L = y[:, m - 1] - y[:, c]
    uv[:, :c, 1] = np.abs(y[:, :c] - y[:, n:n + 1]); uv[:, c:m, 1] = 2 + (y[:, c:m] - y[:, c:c + 1]) * (L.mean() / L)[:, None]; uv[:, m:, 1] = 3 + y[:, m:] - y[:, m:m + 1]; p["uv"] = uv.reshape(-1, 2)      # the rows of stitches are counted from the brim's edge
    ao = p["ao"].reshape(NA + 1, -1); ao[:, c - 1:c + 1] = .25; ao[:, c - 2] = .72; ao[:, c + 1] = .6; p["ao"] = ao.reshape(-1)
    return [p], dict(fit=[f, b, None, .007, 18], seam=[0, .0165, float(2 + L.mean() - .0048)], drop=1, logo=(0, f - 20, .038, .026, off + .012))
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
def toward(a, deg, p=1.):
    """1 for the columns at deg, 0 for those straight across"""
    return (.5 + .5 * np.cos(a - np.radians(deg))) ** p
def bezier(p, t): return (1 - t) ** 3 * p[0] + 3 * t * (1 - t) ** 2 * p[1] + 3 * t * t * (1 - t) * p[2] + t ** 3 * p[3]
def fold(P, p, q, h, w, v=0., bow=0.):
    """a soft fold in the cloth P[column, row]: how far each point is lifted. A crest h metres high and w wide runs from p to q (degrees round, 0..1 up
    the column; bow bends it) and dies out at both ends; along one side of it lies a hollow |v| deep, on the other side if v < 0"""
    t = np.linspace(0, 1, 28); m = P.shape[1]; i = ((p[0] + (q[0] - p[0]) * t + bow * np.sin(np.pi * t) + 180) % 360) / 360 * NA; L = np.stack([map_coordinates(P[..., c], [i, (p[1] + (q[1] - p[1]) * t) * (m - 1)], order=1, mode="nearest") for c in range(3)], 1)
    d = P[:, :, None] - L; r = np.linalg.norm(d, axis=3); j = r.argmin(2); r = np.take_along_axis(r, j[..., None], 2)[..., 0]; d = np.take_along_axis(d, j[..., None, None], 2)[:, :, 0]
    side = np.sign((np.cross(unit(P - C), unit(np.gradient(L, axis=0))[j]) * d).sum(2) * (v or 1)); fade = np.sin(np.pi * np.clip(t[j], .03, .97)) ** .7
    return fade * (h * np.exp(-(r / w) ** 2) - abs(v) * np.exp(-((side * r - 1.6 * w) / (1.4 * w)) ** 2))
def beret(hd):
    """8 beret: a roomy disc of felt drawn in to a narrow band. It leans to the figure's left and hangs out, slack, at the back; the stalk sits where the
    felt meets on top. Each column is two soft curves, from the band out to the rim and from the rim up to the stalk, and over them lie a few folds"""
    f, b, off = 62, 96, .006; a = RA; B = hd.at(direction(AZ, bandth(f, b) + 4.5 * np.sin(a)), off); O, U, e = frame(B); g = Grid(); H = reach(hd, O, U); u_ = lambda x: x[:, None] * U
    out = .026 + .048 * toward(a, 125, 1.3) + .008 * toward(a, -70, 2) - .012 * np.exp(-(a / .8) ** 2)            # how far the rim stands out from the band: most at the back on the left
    fr = np.exp(-(a / .9) ** 2); up = .066 - .024 * np.sin(a) - .028 * toward(a, 180) + .018 * fr + .016 * toward(a, -90, 3); hang = .014 * toward(a, 130, 2); hem = .012      # how high over the band it lies, and how far the felt hangs down before it
    T = O + U * (H + .032) + np.array([.036, -.030, 0]); B0 = B + U * hem - e * .0005; R = B + e * out[:, None] + u_(up); o = R - T; o = o - np.outer(o @ U, U); w = np.linalg.norm(o, axis=1); o = o / w[:, None]
    lo = [B0, B0 + e * (out * (.62 - .50 * fr))[:, None] + u_(.030 * fr - hang), R - u_((up - hem) * .60 + .006), R]      # over the forehead the felt rises softly from the band, elsewhere it turns straight out
    hi = [R, R + u_(((T - R) @ U) * (.62 - .25 * toward(a, 110) - .14 * toward(a, -80, 2))), T + (o + u_(.03 + .11 * np.cos(np.arctan2(o[:, 0], -o[:, 1]) + np.radians(60)))) * (w * .55)[:, None], T]      # the high side rises above the stalk
    P = np.stack([bezier(lo, t) for t in np.linspace(0, 1, 11)[:-1]] + [bezier(hi, t) for t in np.linspace(0, 1, 27)], 1); s = np.linspace(0, 1, P.shape[1]); A = a[:, None]
    D = .0022 * np.sin(3 * A + 1 + 2.2 * s) + .0016 * np.sin(5 * A + .6 - 3 * s)
    for k in BERET: D = D + fold(P, *k)
    D = gaussian_filter(D[:-1], (1.1, .9), mode=("wrap", "nearest")); D = np.concatenate([D, D[:1]]) * ss(0, .10, s) * (1 - ss(.92, 1., s))
    n = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); n[0] = n[-1] = n[0] + n[-1]; n = unit(n); P = P + n * np.sign((n * (P - C)).sum(2).mean()) * D[..., None]
    q = P - C; l = np.linalg.norm(q, axis=2); d = q / l[..., None]; m = hd.sk.r(d) + off + .002; x = l - m; P = np.where((s > .03)[None, :, None], C + d * (m + .5 * (x + np.sqrt(x * x + .004 ** 2)))[..., None], P)      # never into the head
    g.add(B - unit(B - C) * .005, x="felt"); g.add(B, x="felt")
    for k in range(P.shape[1]): g.add(P[:, k], x="felt")
    p = g.piece(); p["ao"] = np.concatenate([np.full((NA + 1, 1), .45), np.full((NA + 1, 1), .8), .93 + .07 * np.clip(D / .005, 0, 1) - .42 * np.clip(-D / .010, 0, 1) - (.40 - .12 * fr)[:, None] * np.exp(-((s - .06 - .07 * fr[:, None]) / .10) ** 2)], 1).reshape(-1)                 # shade in the hollows and where the felt turns in to the band
    k = np.array([-.004, 0, .004, .008, .012, .016, .020, .0235, .0262, .0280, .0290]); st = tube(T + np.outer(k, unit([.06, -.16, 1.])) + np.outer(np.clip(k - .003, 0, 1) ** 1.6 * 5.2, [1., -.12, 0]), np.array([.0062, .0060, .0058, .0057, .0056, .0056, .0056, .0055, .0048, .0034, .0014]), 16, b=1.)      # the little stalk
    return [p, st], dict(fit=[f + 2, b - 2, None, off - .002, 18], seam=[0, 0, 0])
BERET = [((-80, .32), (-22, .66), .010, .017, -.012, 8), ((-100, .20), (-84, .54), .007, .018, .007), ((-26, .20), (54, .18), -.007, .024), ((-10, .43), (46, .38), .007, .026), ((50, .86), (74, .31), .013, .022, .018, -8),
         ((126, .80), (142, .26), .011, .026, .014, 7), ((-178, .78), (-164, .28), .010, .026, .013, -7), ((-128, .72), (-118, .27), .008, .022, .011, 6)]      # its folds: from, to, height, width, hollow, bow
def flatcap(hd):
    """9 flat cap (newsboy): eight soft tweed panels sewn together under a button on top; low and wide. In front the cloth rolls forward and lies
    down on a peak bent like the cap's"""
    f, b, off, t, n = 64, 100, .008, .0056, 40; g = Grid(); a = RA; F = lambda s_: hd.at(direction(AZ, 125 - 90 * s_), off)
    bent = Bent(z0=1.603, y0=-.152, k=3.8, slope=.30, tip=.062, end=84, back=lambda P: 1.543 - .315 * (P[:, 1] - .012)); B = F(bent.cut(F)); d0 = unit(B - C); O, U, e = frame(B)
    g.add(B - e * .006 + U * .022, x="tweed"); g.add(B - e * .004, x="tweed"); bent.add(g, B, t=t, x="tweed"); m = len(g.rows)              # the lining, then the peak
    front = np.clip(np.cos(a), 0, 1) ** 1.3; side = np.abs(np.sin(a)) ** 1.6 * (1 - .35 * np.clip(-np.cos(a), 0, 1))                       # the cloth is cut wide: it hangs out over the ears and falls
    soft = lambda s: (.0062 * np.sin(3 * a + .9 + 5 * s) + .0050 * np.sin(5 * a + 2.4 - 7 * s) + .0026 * np.sin(9 * a + 1. + 9 * s)) * float(ss(.08, .26, s)) * (1 - float(ss(.58, .92, s)))   # soft folds
    T = hd.at(np.array([0, 0, 1.]), off); R = []; S = np.linspace(0, 1, n) ** 1.25
    for s in S:
        # out from the skull: a quick roll at the front (the fold over the peak), a gentle puff all round, and little on top. The panels are a little puffed between their seams
        d = unit(slerp(d0, np.broadcast_to([0, 0, 1.], d0.shape), s)); l = .002 + .040 * front * ss(.0, .09, s) * (1 - .75 * ss(.12, .55, s)) + .014 * ss(.0, .22, s) * (1 - .55 * ss(.40, .95, s)) + .026 * side * ss(.0, .13, s) * (1 - .85 * ss(.18, .75, s))
        P = hd.at(d, off + l - .007 * ss(.05, .3, s) * (1 - ss(.55, .9, s)) * (1 - np.abs(np.sin(a * 4))) ** 6) - U * (.017 * front * bell(s, .07, .06) + .020 * side * bell(s, .12, .10))[:, None]
        y = P[:, 1] - T[1]; q = P[:, 2] - T[2] - .012 + .08 * y + 1.8 * P[:, 0] ** 2 + np.where(y < 0, 1.7, .35) * y * y; P = P - np.outer(.5 * (q + np.sqrt(q * q + .024 ** 2)) * float(ss(.0, .28, s)), [0, 0, 1.])         # the top is pressed down to a low dome, highest under the button
        q = P - C; w = np.linalg.norm(q, axis=1)[:, None]; P = C + q / w * np.maximum(w + .8 * soft(s)[:, None], hd.sk.r(q / w)[:, None] + off - .001)
        lie = bent.z(P) + t / 2 + .0006 - P[:, 2]; P[:, 2] += np.where(np.abs(AZ) < bent.end, .5 * (lie + np.sqrt(lie ** 2 + .003 ** 2)), 0) * float(ss(0, .03, s)) * (1 - float(ss(.2, .3, s)))      # the front lies on the peak, not in it
        g.add(P, x="tweed"); R.append(1 - .28 * np.clip(-soft(s) / .008, 0, 1))
    p = g.piece(); uv = p["uv"].reshape(NA + 1, -1, 2); uv[:, m:, 1] -= uv[:, m:m + 1, 1]; p["uv"] = uv.reshape(-1, 2)
    p["ao"] = np.stack([np.full(NA + 1, .3)] * 2 + [np.ones(NA + 1)] * (m - 2) + R, 1).reshape(-1); n_ = np.array([0, 0, 1.]); btn = button(Rays((p["V"], p["T"])).hit(C + n_ * .5, -n_)[0][0], n_, .0158, .0135)
    return [p, btn], dict(fit=[f - 1, b - 5, None, off - .002, 13], seam=[8, 0, 0], peak=bent.surface())
HATS = dict(cap=lambda h: cap(h), snap=lambda h: cap(h, True), visor=visor, bucket=bucket, plain=plain, fedora=lambda h: fedora(h), straw=straw, fez=fez, beret=beret, flat=flatcap, cowboy=lambda h: fedora(h, True))
MATS = dict(cap="twill", snap="twill", visor="twill", bucket="twill", plain="twill", fedora="felt", straw="straw", fez="felt", beret="felt", flat="tweed", cowboy="felt")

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
        # the hair is pressed a little below the hat's edge too, so none peeks out under it, and further down under a peak, so a fringe does not stick out in front.
        # The last number is how many degrees further down it has its own shape again: many give a soft fall, but let the ears show through long hair if the hat sits low
        ft = info["fit"]; ft[0] += 11 if k in ("cap", "snap", "flat", "visor", "bucket", "plain") else 3; ft[1] += 13 if k in ("bucket", "plain") else 3; ft[4] = dict(bucket=16, plain=16, cap=10, visor=10, snap=6, beret=18).get(k, 13)
        items["hat-" + k] = dict(slot="hat", mat="hat", **info)
        if lg:
            p = logo_patch(hd, *lg); d_ = unit(p["V"] - C); hit, _, ok = Rays((g["V"], g["T"])).hit(C + d_ * .4, -d_); p["V"] = np.where(ok[:, None], hit + d_ * .0018, p["V"]); p["N"] = normals(p["V"], p["T"]); pk.add("hatlogo-" + k, p["V"], p["T"], np.ones((len(p["V"]), 4)), uv=p["uv"], nm=p["N"], bone="head"); items["hat-" + k]["logo"] = "hatlogo-" + k; items["hatlogo-" + k] = dict(slot="hatlogo", mat="logo")
        print(f"hat-{k:8s} {len(g['V']):6d} v {len(g['T']):6d} t", flush=True)
    R = np.round(sk.R[::2, ::2] * 10000).astype(int)            # the skull every 8 degrees, for pressing hair under a hat
    return dict(R=R.reshape(-1).tolist(), rows=int(R.shape[0]), cols=int(R.shape[1]), step=8, c=[float(C[0]), float(C[2]), float(-C[1])])
