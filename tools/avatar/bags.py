"""Bags (2026-12-23): a school backpack, a small cross-body bag, a tote over the shoulder and a drawstring gym bag.
Our own designs after the kinds in David's reference photos; nothing is copied.
Every bag is built on the T-shirt and the jeans, the closest clothes. On the device `bags.ts` lifts it over whatever really lies under it there
(a hoodie and its hood, a jacket, a head cloth, long hair) from the `probes` in its row: points with the way out, where the lift is measured.
Straps are drawn tight: where the body curves in under them (the middle of the chest, the hollow of the back) they go straight across.
Colours in the piece (tint): g = the second colour (straps, trim), b = dark (zips, cords' ends), a = what it is made of (BAG_STUFF).
Coordinates are Blender's: x = the figure's left, -y = forward, z = up, metres."""
from clothes import *
from rig import IX
BAG_STUFF = dict(nylon=0., canvas=.25, leather=.5, metal=.75, webbing=.95)
_SURF = None
def surf():
    """what a bag lies on: the T-shirt, the jeans and the skin of the arms' roots, as rays"""
    global _SURF
    if _SURF is None:
        t, j = tee(), scanned(); _SURF = Rays((t["V"], t["T"]), (j["V"], j["T"]))
    return _SURF
SPINE = [((0, .026, .78), (0, .026, 1.20))]
def core(p):
    """the nearest point inside the body that a point on the surface is seen from: the spine, or over the shoulders the line out to the shoulder joint"""
    p = np.atleast_2d(p); best = np.zeros_like(p); bd = np.full(len(p), 9.)
    segs = SPINE + [((0, .030, 1.17), (s * .125, .036, 1.17)) for s in (1, -1)]
    for a, b in segs:
        a, b = np.array(a), np.array(b); d = b - a; k = np.clip((p - a) @ d / (d @ d), 0, 1); q = a + k[:, None] * d; e = np.linalg.norm(p - q, axis=1); w = e < bd; best[w] = q[w]; bd[w] = e[w]
    return best
def onto(P, gap):
    """points moved onto the outside of the clothes, `gap` above it, seen from inside the body; returns the points and the way out"""
    P = np.atleast_2d(np.asarray(P, float)); c = core(P); d = unit(P - c); hit, n, ok = surf().hit(c + d * .45, -d)
    q = np.where(ok[:, None], hit, P); return q + d * gap, d
def tight(C, gap, it=60, keep=()):
    """a strap pulled tight along a line of points on the clothes: where the surface curves in under it, it goes straight across"""
    C, D = onto(C, gap)
    for _ in range(it):
        m = C.copy(); m[1:-1] = (C[:-2] + C[2:]) / 2; s, D = onto(m, gap)
        out = ((m - s) * D).sum(1) > 0; C = np.where(out[:, None], m, s)                    # never under the cloth, else as straight as the neighbours allow
        for k in keep: C[k] = m[k] if out[k] else s[k]
    for _ in range(12):                                                     # a strap has no small waves: even it out, and lift it again where that took it under the cloth
        m = C.copy(); m[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4; s, D = onto(m, gap); C = np.where((((m - s) * D).sum(1) > 0)[:, None], m, s)
    return C, D
def path(P, n):
    """n even points along a smooth line through P"""
    P = np.asarray(P, float); P = P[np.r_[True, np.linalg.norm(np.diff(P, axis=0), axis=1) > 1e-6]]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, L[-1], n)
    from scipy.interpolate import CubicSpline
    return CubicSpline(L, P, bc_type="natural")(t)
def ribbon(C, out, w, th, seg=14, b=0., c=0., x=0., ends=True, pad=0.):
    """a flat strap along C: w wide (one number or one per point), th thick, its flat side facing `out`. pad > 0 puffs the outer side (a padded strap)"""
    C = np.asarray(C, float); n = len(C); tg = unit(np.gradient(C, axis=0)); N = unit(out - tg * (out * tg).sum(1, keepdims=True)); B = np.cross(tg, N)
    W = np.broadcast_to(np.asarray(w, float), n); a = np.linspace(0, 2 * np.pi, seg, endpoint=False); ca, sa = np.cos(a), np.sin(a)
    ex = np.sign(ca) * np.abs(ca) ** .25; ey = np.sign(sa) * np.abs(sa) ** .25                                         # a rounded rectangle
    puff = np.where(sa > 0, pad * np.clip(1 - ca ** 2, 0, 1) ** .6, 0)
    V = C[:, None] + B[:, None] * (ex[None, :, None] * W[:, None, None] / 2) + N[:, None] * ((ey * th / 2)[None, :, None] + puff[None, :, None])
    V = V.reshape(-1, 3); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    uv = np.c_[np.repeat(L, seg) % 1, np.tile(a / (2 * np.pi), n) * W.mean() * 1.6]
    i, j = np.meshgrid(np.arange(n - 1), np.arange(seg), indexing="ij"); i, j = i.ravel(), j.ravel(); q = lambda i, j: i * seg + j % seg
    T = np.concatenate([np.c_[q(i, j), q(i + 1, j), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i, j + 1)]])
    if ends:
        e = len(V); V = np.r_[V, C[[0, -1]]]; uv = np.r_[uv, [[0, 0], [0, 0]]]; T = np.r_[T, [(e, k, (k + 1) % seg) for k in range(seg)], [(e + 1, (n - 1) * seg + (k + 1) % seg, (n - 1) * seg + k) for k in range(seg)]]
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); mid = V[T].mean(1); o = C[np.clip(T[:, 0] // seg, 0, n - 1)]
    if ((f * (mid - o)).sum(1) < 0).mean() > .5: T = T[:, ::-1]
    return piece(V, T, b, c, x, uv=uv)
def cord(C, r, seg=8, b=0., c=0., x=0.):
    p = tube(C, r, seg, b, c, x); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; p["uv"] = np.r_[np.c_[np.repeat(L, seg) % 1, np.tile(np.arange(seg) / seg * .02, len(C))], [[0, 0], [0, 0]]]; return p
def outline_rr(w, h, r, n=64):
    """a rounded rectangle, w wide and h high, as n points counter-clockwise from the middle of the lower edge"""
    k = np.linspace(0, 1, 2000, endpoint=False); P = np.array([_rr(q * _rrlen(w, h, r), w, h, r) for q in k]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[P, P[:1]], axis=0), axis=1))]
    t = np.linspace(0, L[-1], n, endpoint=False); return np.c_[np.interp(t, L, np.r_[P[:, 0], P[0, 0]]), np.interp(t, L, np.r_[P[:, 1], P[0, 1]])]
def _rrlen(w, h, r): return 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * np.pi * r
def _rr(k, w, h, r):
    a, b = w - 2 * r, h - 2 * r; q = np.pi * r / 2
    for (L, f) in ((a / 2, lambda d: (d, -h / 2)), (q, lambda d: (a / 2 + r * np.sin(d / r), -b / 2 - r * np.cos(d / r))), (b, lambda d: (w / 2, -b / 2 + d)), (q, lambda d: (a / 2 + r * np.cos(d / r), b / 2 + r * np.sin(d / r))),
                   (a, lambda d: (a / 2 - d, h / 2)), (q, lambda d: (-a / 2 - r * np.sin(d / r), b / 2 + r * np.cos(d / r))), (b, lambda d: (-w / 2, b / 2 - d)), (q, lambda d: (-a / 2 - r * np.cos(d / r), -b / 2 - r * np.sin(d / r))), (a / 2, lambda d: (-a / 2 + d, -h / 2))):
        if k <= L + 1e-12: return f(min(k, L))
        k -= L
    return (0, -h / 2)
def slab(O, U, Up, out, ol, depth, rc=.016, bulge=.010, back=None, flat=7, shape=None):
    """a soft bag body. O = its middle on the back side, U and Up = across and up (unit), out = the way from the back side to the front.
    ol = its outline as (u, v) points round the edge, depth = thickness (number or depth(u, v)), rc = how round the edge is, bulge = how much the front swells.
    back(u, v) = how far the back side lies along `out` (to sit on a curved back). shape(u, v, y, front) may move points afterwards.
    Returns a piece; uv = metres on the cloth; `front` = 1 on the front half"""
    O, U, Up, out = (np.asarray(a, float) for a in (O, U, Up, out)); ol = np.asarray(ol, float); n = len(ol); c = ol.mean(0); dist = np.linalg.norm(ol - c, axis=1)
    # the profile from the middle of the back round the edge to the middle of the front: (part of the way in to the middle, metres in from the edge, height as a part of the edge's round, front?)
    prof = [(1 - k, 0, 0., 0) for k in np.linspace(0, 1, flat, endpoint=False)]
    prof += [(0, rc * (1 - np.sin(a)), 1 - np.cos(a), 0) for a in np.linspace(0, np.pi / 2, 5)]
    prof += [(0, rc * (1 - np.sin(a)), 1 - np.cos(a), 1) for a in np.linspace(np.pi / 2, 0, 5)]
    prof += [(k, 0, 0., 1) for k in np.linspace(0, 1, flat + 1)[1:]]
    nv = len(prof); V = np.zeros((n, nv, 3)); UV = np.zeros((n, nv, 2)); FR = np.zeros((n, nv))
    for j, (fk, m, h, fr) in enumerate(prof):
        f = np.clip(np.maximum(fk, m / np.maximum(dist, 1e-4)) if fk else m / np.maximum(dist, 1e-4), 0, 1); q = c + (ol - c) * (1 - f)[:, None]
        u, v = q[:, 0], q[:, 1]; d = depth(u, v) if callable(depth) else np.full(n, float(depth)); b0 = back(u, v) if back else np.zeros(n); r = np.minimum(rc, d / 2)
        y = b0 + (d - r * h + bulge * f ** .6 if fr else r * h)
        if shape is not None: u, v, y = shape(u, v, y, fr)
        V[:, j] = O + u[:, None] * U + v[:, None] * Up + y[:, None] * out; UV[:, j] = np.c_[u + .5 + (fr * 2 - 1) * 0, v + .5]; FR[:, j] = fr
    V = V.reshape(-1, 3); T = grid(n, nv, closed=True); p = piece(V, T, uv=UV.reshape(-1, 2) % 1); p["_uv"] = UV.reshape(-1, 2) - .5
    f_ = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); m_ = V.mean(0)
    if ((f_ * (V[T].mean(1) - m_)).sum(1) < 0).mean() > .5: p["T"] = T[:, ::-1]; p["N"] = normals(V, p["T"])
    p["front"] = FR.reshape(-1); p["n"] = (n, nv); return p
def backside(xs, zs, gap=.006, y0=.10):
    """where the back of the clothes is, as a calm curve y = a + b x² + c z + d z² laid just outside every point under it (a stiff bag doesn't follow each hollow)"""
    X, Z = np.meshgrid(xs, zs); P = np.c_[X.ravel(), np.full(X.size, y0), Z.ravel()]; c = np.c_[np.zeros(len(P)), np.full(len(P), .026), np.clip(P[:, 2], .80, 1.19)]
    hit, _, ok = surf().hit(c + [0, .5, 0], np.tile([0, -1., 0], (len(P), 1))); y = hit[:, 1]; A = np.c_[np.ones(len(P)), P[:, 0] ** 2, P[:, 2], P[:, 2] ** 2]; k = np.linalg.lstsq(A[ok], y[ok], rcond=None)[0]
    k[0] += max(0, (y[ok] - A[ok] @ k).max()) + gap; return lambda x, z: k[0] + k[1] * x ** 2 + k[2] * z + k[3] * z ** 2
def on_slab(p, u, v, fr, lift=0.):
    """the point of a bag body (built by slab) nearest to (u, v) on its back (fr 0) or front (fr 1), lifted `lift` along its normal"""
    k = np.where(p["front"] == fr)[0]; n, nv = p["n"]; c = p["V"][k]; q = p["_uv"][k]; i = np.argmin(np.hypot(q[:, 0] - u, q[:, 1] - v)); return c[i] + p["N"][k][i] * lift
def strap_line(ctrl, n, gap, keep=()):
    C = path(ctrl, n); return tight(C, gap, keep=keep)
def stiff(f):
    """a bag follows the trunk, never an arm: its weights are taken from the skin nearer the middle (`at`), so a strap over the shoulder moves with the shoulder
    and a bag under the arm stays at the side when the arm goes up"""
    def g():
        p = f(); V = p["V"]; p["at"] = np.c_[V[:, 0] * .55, V[:, 1] * .9 + .0026, V[:, 2]]; return p
    g.__name__ = f.__name__; return g
PROBES = {}
def probe(name, P, D, every=1, most=.026):
    """points where the lift over the clothes is measured on the device, with the way out and the most it may be lifted (a strap lies on the cloth
    on the shoulder and is not pushed up the side of a head cloth; the back of a bag clears a hood); in three.js' axes"""
    P, D = np.asarray(P)[::every], unit(np.asarray(D)[::every]); PROBES.setdefault(name, []).extend(np.round(np.c_[P[:, 0], P[:, 2], -P[:, 1], D[:, 0], D[:, 2], -D[:, 1], np.full(len(P), most)], 4).tolist())
def backpack():
    PROBES["backpack"] = PROBES.get("backpack", []); del PROBES["backpack"][:]
    W, H, D, z0 = .270, .345, .115, 1.010; S = backside(np.linspace(-.14, .14, 9), np.linspace(z0 - H / 2, z0 + H / 2, 9)); yb = S(0, z0)
    def shape(u, v, y, fr):                                      # narrower and rounder at the top, and the front leans back towards the top, as a full bag does
        t = (v + H / 2) / H; u = u * (1 - .12 * t ** 1.6); y = np.where(fr, yb + (y - yb) * (1 - .32 * t ** 2.2), y); return u, v, y
    body = slab((0, 0, z0), (1, 0, 0), (0, 0, 1), (0, 1, 0), outline_rr(W, H, .075, 84), D, rc=.030, bulge=.014, back=lambda u, v: S(u, z0 + v) - yb, shape=shape)
    body["V"][:, 1] += yb; body["c"][:] = [0, 0, BAG_STUFF["nylon"]]
    bk = (body["front"] < .5) & (np.abs(body["_uv"][:, 0]) < W / 2 - .01); probe("backpack", body["V"][bk], np.tile([0, 1., 0], (bk.sum(), 1)), 3, .080)
    # the front pocket: a smaller soft box on the front, in the second colour, laid on a calm curve through the front of the bag
    pz = z0 - .075; fm = (body["front"] > 0) & (np.abs(body["V"][:, 0]) < .12) & (np.abs(body["V"][:, 2] - pz) < .09); F = body["V"][fm]; A = lambda x, z: np.c_[np.ones(len(x)), x ** 2, z - pz, (z - pz) ** 2]
    kf = np.linalg.lstsq(A(F[:, 0], F[:, 2]), F[:, 1], rcond=None)[0]; fy = lambda u, v: A(u, pz + v) @ kf
    pk_ = slab((0, 0, pz), (1, 0, 0), (0, 0, 1), (0, 1, 0), outline_rr(.200, .150, .045, 64), .036, rc=.016, bulge=.008, back=lambda u, v: fy(u, v) - .010)
    pk_["c"][:] = [1, 0, BAG_STUFF["nylon"]]
    parts = [body, pk_, piping(body, .30), piping(pk_, .35, .0018)]
    # zips: round the top of the main part and over the top of the pocket
    E = edge_line(body, z0 - .040, .62)
    parts.append(cord(E, .0032, 6, 0, 1, BAG_STUFF["metal"] * 0))
    PE = edge_line(pk_, pz + .035, .80)
    parts.append(cord(PE, .0028, 6, 0, 1, 0))
    # pullers
    for e in (E[6], E[-7], PE[4]): parts.append(cord(path([e, e + [0, .004, -.012], e + [0, .006, -.026]], 6), .0035, 6, 0, 0, BAG_STUFF["metal"]))
    # the handle on top
    tz = z0 + H / 2 - .004; ty = yb + .030; parts.append(cord(path([(-.035, ty, tz - .006), (-.026, ty, tz + .022), (0, ty, tz + .030), (.026, ty, tz + .022), (.035, ty, tz - .006)], 24), .0055, 10, 1, 0, BAG_STUFF["webbing"]))
    # the shoulder straps: padded from the top of the bag over the shoulder and down the front, then a webbing round the side to the lower corner
    for s in (1, -1):
        ctrl = [(s * .055, yb + .012, z0 + H / 2 - .030), (s * .070, .150, 1.240), (s * .085, .095, 1.300), (s * .098, .010, 1.300), (s * .108, -.060, 1.235), (s * .112, -.080, 1.150), (s * .118, -.080, 1.060)]
        C, Dn = strap_line(ctrl, 60, .0075); w = .052 - .016 * ss(.3, 1, np.linspace(0, 1, 60)); parts.append(ribbon(C, Dn, w, .010, 14, 1, 0, BAG_STUFF["nylon"], pad=.004)); probe("backpack", C, Dn, 3)
        lo = (s * (W / 2 - .025), yb + .012, z0 - H / 2 + .040)
        C2, D2 = strap_line([C[-3], (s * .140, -.050, 1.020), (s * .158, .030, .975), (s * .140, .100, .940), lo], 40, .004); parts.append(ribbon(C2, D2, .022, .0030, 10, 1, 0, BAG_STUFF["webbing"])); probe("backpack", C2, D2, 3)
        parts.append(ribbon(*strap_line([C[-6], C[-1]], 8, .0135), .030, .006, 10, 0, 1, BAG_STUFF["metal"]))      # the buckle where the padding ends
    return glue(*parts)
def piping(p, at=.5, r=.0022, above=-9.):
    """the seam round the edge of a bag body: a thin round cord in the second colour, so the edge has a thickness of its own"""
    E = edge_line(p, above, at, closed=above < -1); return cord(E, r, 6, 1, 0, BAG_STUFF["nylon"])
def edge_line(p, above, at, closed=False):
    """the line round the edge of a slab above the height `above`, `at` of the way from its back to its front (0.5 = the middle of the edge)"""
    n, nv = p["n"]; V = p["V"].reshape(n, nv, 3); fr = p["front"].reshape(n, nv)[0]; k = np.where(np.diff(fr) > 0)[0][0]; ring = V[:, int(round(k - 4.5 + at * 9))]
    if closed: return np.r_[ring, ring[:1]]
    idx = np.where(ring[:, 2] > above)[0]; idx = np.roll(idx, -int(np.argmax(np.diff(np.r_[idx[-1] - n, idx]) > 1))); return path(ring[idx], len(idx) * 2)
def frame(az, z, r0=.0):
    """a place on the body: az = degrees round from the front towards the figure's left (+) or right (-), z = height. Returns (point on the clothes, across, up, out)"""
    a = np.radians(az); out = np.array([np.sin(a), -np.cos(a), 0]); U = np.array([np.cos(a), np.sin(a), 0]); c = np.array([0, .026, z]); hit, _, ok = surf().hit(c + out * .45, -out); return hit[0], U, np.array([0, 0, 1.]), out
def conform(O, U, Up, out, us, vs, gap=.005):
    """like backside, in a frame: how far along `out` the clothes are under a stiff bag, as a calm curve in (u, v) laid just outside every point"""
    A_, B_ = np.meshgrid(us, vs); u, v = A_.ravel(), B_.ravel(); P = O + u[:, None] * U + v[:, None] * Up; c = core(P); d = unit(P - c)
    hit, _, ok = surf().hit(P + out * .30, np.tile(-out, (len(P), 1))); y = (hit - O) @ out; A = np.c_[np.ones(len(u)), u, v, v ** 2]; k = np.linalg.lstsq(A[ok], y[ok], rcond=None)[0]
    k[0] += max(0, (y[ok] - A[ok] @ k).max()) + gap; return lambda u, v: k[0] + k[1] * u + k[2] * v + k[3] * v ** 2
def at_bag(p, u, v, fr, O, U, Up, out, lift=0.):
    """the point of a slab nearest to (u, v) on its back (fr 0) or its front (fr 1)"""
    k = np.where(p["front"] == fr)[0]; i = k[np.argmin(np.hypot(p["_uv"][k, 0] - u, p["_uv"][k, 1] - v))]; return p["V"][i] + p["N"][i] * lift
def cross():
    """the small shoulder bag: on the right hip, its strap across the chest to the left shoulder and down the back. Leather, with a flap and a gold clasp"""
    PROBES["cross"] = PROBES.get("cross", []); del PROBES["cross"][:]
    W, H, D = .175, .125, .050; O, U, Up, out = frame(-32, .905); S = conform(O, U, Up, out, np.linspace(-W / 2, W / 2, 7), np.linspace(-H / 2, H / 2, 5))
    def shape(u, v, y, fr): return u * (1 + .05 * (v / H)), v, y
    body = slab(O, U, Up, out, outline_rr(W, H, .030, 72), D, rc=.016, bulge=.006, back=S, shape=shape); body["c"][:] = [0, 0, BAG_STUFF["leather"]]
    bk = body["front"] < .5; probe("cross", body["V"][bk], np.tile(out, (bk.sum(), 1)), 3, .060)
    # the flap over the upper two thirds of the front, round at its lower edge, with the clasp
    # the flap over the upper two thirds of the front, round at its lower corners, on a calm curve through the front of the bag
    fm = body["front"] > .5; Fp = body["V"][fm]; u_, v_ = (Fp - O) @ U, (Fp - O) @ Up; A = lambda u, v: np.c_[np.ones(len(u)), u, u ** 2, v, v ** 2, u * v]
    kf = np.linalg.lstsq(A(u_, v_), (Fp - O) @ out, rcond=None)[0]; fh = H * .68; fo = outline_rr(W + .004, fh, .026, 72); fo[:, 1] += H / 2 - fh / 2 + .003
    flap = slab(O, U, Up, out, fo, .0035, rc=.0016, bulge=0., back=lambda u, v: A(u, np.minimum(v, H / 2 - .010)) @ kf + .0028); flap["c"][:] = [1, 0, BAG_STUFF["leather"]]
    clasp_c = O + Up * (H / 2 - fh + .020) + out * (A(np.array([0.]), np.array([H / 2 - fh + .020])) @ kf + .006)[0]
    a = np.linspace(0, 2 * np.pi, 25); ring_ = clasp_c + (np.cos(a)[:, None] * U * .011 + np.sin(a)[:, None] * Up * .008)
    clasp = cord(ring_, .0022, 8, 0, 0, BAG_STUFF["metal"])
    parts = [body, flap, clasp, piping(body, .5, .0018)]
    # the strap: from the inner top corner up across the chest, over the left shoulder, down the back and round the right side to the outer corner
    ci = O + U * (W / 2 - .012) + Up * (H / 2 - .006) + out * (D / 2); co = O - U * (W / 2 - .012) + Up * (H / 2 - .006) + out * (D / 2)
    ctrl = [ci, (-.040, -.100, 1.050), (.040, -.090, 1.200), (.095, -.030, 1.295), (.100, .060, 1.295), (.060, .135, 1.200), (-.040, .140, 1.060), (-.120, .110, .960), (-.160, .030, .930), co]
    C, Dn = strap_line(ctrl, 150, .003); w = np.full(len(C), .020); parts.append(ribbon(C, Dn, w, .0028, 10, 1, 0, BAG_STUFF["leather"])); probe("cross", C, Dn, 4)
    for e in (C[0], C[-1]): parts.append(cord(path([e - Up * .004 - out * .010, e + Up * .006, e + Up * .006 + out * .004], 8), .0030, 8, 0, 0, BAG_STUFF["metal"]))      # rings where the strap is fixed
    return glue(*parts)
def tote():
    """the tote: canvas, wider at the top, hanging at the left side under the arm, which it holds out a little (`arms` in its row). The arm goes through
    both handles: each runs from the front of the bag's top edge up in front of the shoulder, over it, and down behind to the back of the edge"""
    PROBES["tote"] = PROBES.get("tote", []); del PROBES["tote"][:]
    W, H, D = .270, .290, .040; O, U, Up, out = frame(94, .925); S = conform(O, U, Up, out, np.linspace(-W / 2, W / 2, 7), np.linspace(-H / 2, H / 2, 7), gap=.006)
    def shape(u, v, y, fr): t = (v + H / 2) / H; return u * (.88 + .12 * t), v, y - fr * (.010 * t ** 3 - .010 * np.sin(np.pi * t) * (1 - (2 * u / W) ** 2))
    body = slab(O, U, Up, out, outline_rr(W, H, .012, 96), D, rc=.012, bulge=.010, back=S, shape=shape, flat=10); body["c"][:] = [0, 0, BAG_STUFF["canvas"]]
    top = body["_uv"][:, 1] > H / 2 - .035; body["c"][top, 0] = 1                                       # a hem in the second colour round the top
    bk = body["front"] < .5; probe("tote", body["V"][bk], np.tile(out, (bk.sum(), 1)), 3, .060)
    parts = [body, piping(body, .5, .0020)]
    for fr, dep in ((0, .007), (1, D - .006)):
        ends = [O + U * (side * .062) + Up * (H / 2 - .018) + out * (S(np.array([side * .062]), np.array([H / 2]))[0] + dep) for side in (-1, 1)]
        w_ = .012 * fr; ctrl = [ends[0], ends[0] + Up * .05, (.150 + w_, -.070, 1.190), (.130 + w_ * .5, -.035, 1.285), (.120, .030, 1.312), (.125 + w_ * .5, .095, 1.270), (.150 + w_, .105, 1.180), ends[1] + Up * .05, ends[1]]
        C, Dn = strap_line(ctrl, 70, .003 + .0035 * fr); parts.append(ribbon(C, Dn, .024, .0030, 10, 1, 0, BAG_STUFF["webbing"])); probe("tote", C, Dn, 4)
    return glue(*parts)
def gym():
    """the gym bag (gympåse): a soft sack on the back, drawn together at the top by two cords that go over the shoulders and come back to the lower corners"""
    PROBES["gym"] = PROBES.get("gym", []); del PROBES["gym"][:]
    W, H, D, z0 = .300, .345, .030, .995; S = backside(np.linspace(-.15, .15, 9), np.linspace(z0 - H / 2, z0 + H / 2, 9)); yb = S(0, z0)
    def shape(u, v, y, fr):
        t = np.clip((v + H / 2) / H, 0, 1); g = ss(.40, 1, t); u2 = u * (1 - .66 * g)                     # gathered at the top, in folds that run out downwards
        wr = (.011 * np.sin(u / W * 2 * np.pi * 4.5 + 1.3) + .004 * np.sin(u / W * 2 * np.pi * 9.5)) * g ** 1.6 * fr; return u2, v, y + wr + fr * .026 * np.sin(np.pi * t) ** .8 * (1 - (2 * u / W) ** 2) ** .7
    body = slab((0, 0, z0), (1, 0, 0), (0, 0, 1), (0, 1, 0), outline_rr(W, H, .020, 84), D, rc=.012, bulge=.006, back=lambda u, v: S(u, z0 + v) - yb, shape=shape)
    body["V"][:, 1] += yb; body["c"][:] = [0, 0, BAG_STUFF["nylon"]]
    bk = body["front"] < .5; probe("gym", body["V"][bk], np.tile([0, 1., 0], (bk.sum(), 1)), 3, .080)
    parts = [body, piping(body, .5, .0020)]
    tz = z0 + H / 2 - .010; hem = path([(-.060, yb + .014, tz - .004), (0, yb + .020, tz), (.060, yb + .014, tz - .004)], 20); parts.append(cord(hem, .0075, 10, 1, 0, BAG_STUFF["nylon"]))      # the channel the cords run in
    for s in (1, -1):
        ctrl = [(s * .030, yb + .016, tz), (s * .065, .155, 1.245), (s * .088, .095, 1.300), (s * .098, .010, 1.300), (s * .108, -.060, 1.235), (s * .118, -.075, 1.120), (s * .135, -.060, 1.040), (s * .158, .020, .960), (s * .142, .095, .880), (s * (W / 2 - .018), yb + .012, z0 - H / 2 + .022)]
        C, Dn = strap_line(ctrl, 110, .0040); parts.append(cord(C, .0034, 8, 1, 0, BAG_STUFF["webbing"])); probe("gym", C, Dn, 4)
        cn = np.array([s * (W / 2 - .020), yb + D * .3, z0 - H / 2 + .022]); parts.append(cord(path([cn - [0, 0, .012], cn + [0, 0, .012]], 6), .0065, 8, 0, 1, BAG_STUFF["leather"]))      # the dark corner where the cord goes through
    return glue(*parts)
PIECES = [("bag-backpack", stiff(backpack), "bag", [], {"probes": PROBES.setdefault("backpack", [])}), ("bag-cross", stiff(cross), "bag", [], {"probes": PROBES.setdefault("cross", [])}),
          ("bag-tote", stiff(tote), "bag", [], {"probes": PROBES.setdefault("tote", []), "arms": [.20, 0]}), ("bag-gym", stiff(gym), "bag", [], {"probes": PROBES.setdefault("gym", [])})]
