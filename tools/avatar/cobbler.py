"""Shoes sewn the way a shoemaker does it (David 2026-12-24: the shape and the shine of his sheet, "never like putty").
Every part is a surface of its own, laid between drawn lines: the wall goes from the sole up to the seam round the toes and on to the opening, the vamp lies inside that seam,
the tongue, the strap and the heel piece are leather with a thickness on top of them, and the sole is cut with sharp edges. Nothing is melted together.

The left foot; x = the figure's left (the outer side), -y = forwards, z = up, metres.
tint: light; metres from the edge of the part / .012; colour + seam (slot * 4 + seam + .5) / 32; what it is made of (index in STUFF + .5) / 16. uv: metres along the edge and metres in from it. Drawn by app/src/avatar/leather.ts."""
from clothes import *
from scipy.interpolate import CubicSpline, RBFInterpolator
STUFF = {k: i for i, k in enumerate(["polish", "rubber", "lining", "sock", "thread", "waxed", "metal", "calf", "mesh", "canvas", "nubuck", "gloss", "knit", "nylon", "check", "burnished"])}
def dress(p, slot, stuff, seam=0, edge=1.):
    """gives a part its colour, stuff and seam (0 none, 1 a row of stitches along the edge, 2 gathered at the edge, as round the toes of a moccasin)"""
    n = len(p["V"]); p["c"] = np.c_[np.broadcast_to(edge, n), np.full(n, (slot * 4 + seam + .5) / 32), np.full(n, (STUFF[stuff] + .5) / 16)]; return p
def only(p, k):
    """some of the triangles of a piece, with the points they need"""
    T = p["T"][k]; i, j = np.unique(T, return_inverse=True); return dict({q: p[q][i] for q in ("V", "N", "c", "uv", "ao")}, T=j.reshape(-1, 3))
def table(x, y): return PchipInterpolator(np.asarray(x, float), np.asarray(y, float))

# ---------- surfaces ----------
def sheet(P, out, closed=False, uv=None, ao=1., N=None):
    """a net through a grid of points (m x n x 3); out = a direction, or one for each point, that its front looks to"""
    m, n = P.shape[:2]; V = P.reshape(-1, 3); T = grid(m, n, closed)
    if N is None:
        a = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0); b = np.gradient(P, axis=1); N = np.cross(a, b); N = unit(N)
    O = np.broadcast_to(out, P.shape); N = N * np.where((N * O).sum() < 0, -1, 1); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f * N.reshape(-1, 3)[T[:, 0]]).sum() > 0 else T[:, ::-1]
    return piece(V, T, N=N.reshape(-1, 3), uv=None if uv is None else np.asarray(uv).reshape(-1, 2), ao=ao)
def creased(p, deg=38):
    """sharp edges stay sharp: a point gets a normal of its own on each side of an edge that bends more than `deg`"""
    V, T = p["V"], p["T"]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ok = np.linalg.norm(f, axis=1) > 1e-13; T, f = T[ok], f[ok]; w = np.unique(np.round(V / 2e-6).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); F = unit(f); c = np.repeat(np.arange(len(T)), 3); k = w[T.ravel()]
    o = np.argsort(k, kind="stable"); at = np.r_[0, np.flatnonzero(np.diff(k[o])) + 1, len(o)]; N = np.zeros((len(c), 3)); lim = np.cos(np.radians(deg))
    for a, b in zip(at[:-1], at[1:]): j = o[a:b]; G = F[c[j]]; N[j] = ((G @ G.T) > lim) @ f[c[j]]
    N = unit(N); key = np.c_[T.ravel(), np.round(N * 60).astype(int)]; _, i, j = np.unique(key, axis=0, return_index=True, return_inverse=True); v = T.ravel()[i]
    return dict({q: p[q][v] for q in ("V", "c", "uv", "ao")}, N=N[i], T=j.reshape(-1, 3))
def slab(P, N, th, slot, stuff, seam=0, round_=.0006, uv=None, sides=(1, 1, 1, 1), lift=None):
    """a piece of leather: a grid of points on what it lies on, with a thickness, a rounded edge and a cut side. sides = which of its four edges are cut (first and last row, first and last column)"""
    m, n = P.shape[:2]; th = np.broadcast_to(th, (m, n)); top = P + N * th[..., None]; du = np.linalg.norm(np.diff(top, axis=0), axis=2); dv = np.linalg.norm(np.diff(top, axis=1), axis=2); U = np.r_[np.zeros((1, n)), np.cumsum(du, 0)]; W = np.c_[np.zeros((m, 1)), np.cumsum(dv, 1)]
    E = np.full((m, n), 1.); far = [U, U[-1:] - U, W, W[:, -1:] - W]
    for k, d in zip(sides, far): E = np.minimum(E, d if k else 1.)
    first = np.where(np.minimum(far[2] if sides[2] else 9, far[3] if sides[3] else 9) <= np.minimum(far[0] if sides[0] else 9, far[1] if sides[1] else 9), U, W); drop = round_ * (1 - np.sqrt(np.clip(1 - (1 - np.clip(E / (round_ * 1.6), 0, 1)) ** 2, 0, 1)))
    body = sheet(top - N * drop[..., None], N, uv=np.stack([first, np.minimum(E, .05)], -1)); body["ao"][:] = 1; out = [dress(body, slot, stuff, seam, np.clip(E / .012, 0, 1).ravel())]
    for k, (a, nn, inn, t) in zip(sides, [(top[0] - N[0] * drop[0][:, None], N[0], top[1] - top[0], th[0]), (top[-1] - N[-1] * drop[-1][:, None], N[-1], top[-2] - top[-1], th[-1]), (top[:, 0] - N[:, 0] * drop[:, 0][:, None], N[:, 0], top[:, 1] - top[:, 0], th[:, 0]), (top[:, -1] - N[:, -1] * drop[:, -1][:, None], N[:, -1], top[:, -2] - top[:, -1], th[:, -1])]):
        if k: o = -unit(inn - nn * (inn * nn).sum(-1, keepdims=True)); q = np.stack([a, a + o * .00025 - nn * (t * .35)[:, None], a + o * .0001 - nn * (t + .0012)[:, None]], 1); out.append(dress(sheet(q, o[:, None], N=np.stack([unit(nn * .5 + o), o, o], 1)), slot, stuff, 3, 0.))      # the cut edge is dyed and matt
    return glue(*out)

# ---------- the sole ----------
def ring(P, n):
    """n even points along a closed line, with the direction out from it"""
    P = np.asarray(P); L = np.r_[0, np.cumsum(np.linalg.norm(np.roll(P, -1, 0) - P, axis=1))]; c = CubicSpline(L, np.r_[P, P[:1]], bc_type="periodic"); t = np.linspace(0, L[-1], n, endpoint=False); return c(t), L[-1]
def outs(P): t = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); o = np.c_[t[:, 1], -t[:, 0]]; return o if ((P - P.mean(0)) * o).sum() > 0 else -o
def lugsole(O, top, low, out=.0036, step=.0150, gap=.0036, deep=.0060, tall=.0085, welt=.0040, arch=((.055, .059), (-.012, .026)), up=.012, slots=(1, 1, 1)):
    """a thick rubber sole with a sharp cut tread: a welt with a groove under it, straight sides, notches in the lower edge, a heel and an arch.
    O = the line of the upper on the sole seen from above, top(y) and low(y) = the heights of its upper and lower side, arch = where the heel ends and the tread begins (y), up = how far the arch stands off the ground"""
    P, L = ring(O, 480); k = int(round(L / step)); s = []; cut = []
    for i in range(k): c = (i + .5) * L / k; s += [c - gap / 2 - .0002, c - gap / 2 + .0002, c + gap / 2 - .0002, c + gap / 2 + .0002]; cut += [0, 1, 1, 0]; s += list(np.linspace(c + gap / 2, c + L / k - gap / 2, 4)[1:-1]); cut += [0] * 2
    s = np.array(s); cut = np.array(cut, float); q, _ = ring(O, 960); g = np.linspace(0, L, 961); q = np.r_[q, q[:1]]; P = np.c_[np.interp(s % L, g, q[:, 0]), np.interp(s % L, g, q[:, 1])]; o = outs(q[:-1]); o = np.r_[o, o[:1]]; o = unit(np.c_[np.interp(s % L, g, o[:, 0]), np.interp(s % L, g, o[:, 1])]); y = P[:, 1]
    rise = up * ss(arch[1][0], arch[1][1], y) * (y < (arch[0][0] + arch[0][1]) / 2); inside = (y > arch[1][0] + .004) & (y < arch[0][1]); cut = np.where(inside, 0, cut); z1 = top(y); z0 = low(y) + rise; r = out - .0012 * bell(y, .03, .03) + .0052 * ss(.085, .125, y)
    line = lambda d, z: np.c_[P + o * np.broadcast_to(d, len(y))[:, None], np.broadcast_to(z, len(y))]; c = 1 - cut
    side = [line(r - .0010, z1 - welt - .0009), line(r + .0002, z1 - welt - .0014), line(r + .0006, z1 - welt - .0030), line(r + .0005, z0 + tall), line(r + .0004 - deep * cut, z0 + tall - .0002), line(r - .0002 - deep * cut, z0 + .0012), line(r - .0011 - deep * cut, z0 + .0001), line(-.012, z0)]
    X = np.stack(side, 1); a = sheet(X, np.r_[0, 0, 1.], True); a["T"] = facing(a, P); a = creased(dict(a, uv=np.c_[np.repeat(s, 8), a["V"][:, 2]]), 34)
    w = [line(r - .0012, z1 - welt - .0010), line(r - .0004, z1 - welt - .0002), line(r + .0004, z1 - welt + .0006), line(r + .0006, z1 - .0012), line(r + .0002, z1 - .0003), line(r - .0006, z1), line(-.0040, z1 + .0002)]; X = np.stack(w, 1); b = sheet(X, np.r_[0, 0, 1.], True, ao=np.tile([1, 1, 1, 1, .9, .45, .05], len(y))); b["T"] = facing(b, P); b = creased(dict(b, uv=np.c_[np.repeat(s, 7), b["V"][:, 2]]), 50)
    # the underside, and the straight front of the heel
    C = np.c_[footline(y), y]; X = np.stack([np.c_[P * (1 - t) + C * t - o * .012 * (1 - t), z0 + .0002] for t in np.linspace(0, 1, 3)], 1); u = sheet(X, [0, 0, -1.], True); u["N"][:] = [0, 0, -1.]
    h = []
    for y0, face in ((arch[0][1] + .0004, -1.), (arch[1][0] - .0004, 1.)) if up else ():
        x = [np.interp(y0, *(lambda e: (e[np.argsort(e[:, 1])][:, 1], e[np.argsort(e[:, 1])][:, 0]))(P[(P[:, 0] - footline(P[:, 1])) * sg > 0])) for sg in (-1, 1)]; xs = np.linspace(x[0] - out + .0016, x[1] + out - .0016, 9); h.append(sheet(np.stack([np.c_[xs, np.full(9, y0), np.full(9, low(np.array([y0]))[0] + zz)] for zz in (.0002, up + .004)], 1), [0, face, 0]))
    return glue(dress(a, slots[0], "rubber"), dress(b, slots[1], "rubber", 1, 0.), dress(u, slots[2], "rubber"), *[dress(q, slots[2], "rubber") for q in h])
def facing(p, P):
    """triangles that look away from the middle of a ring"""
    V, T = p["V"], p["T"]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); c = P.mean(0); return T if (f[:, :2] * (V[T[:, 0], :2] - c)).sum() > 0 else T[:, ::-1]

# ---------- the loafer (17) ----------
# one row for each place round the shoe, from the toes along the outer side to the heel: the line on the sole (out from the middle of the foot, y); the upper line of the wall (the same, and its height): first the seam round the toes, then the opening;
# how far the wall bulges out over the sole, and how it leans in at the upper line (in, up)
OUTER = [(0, -.1330, 0, -.1170, .0525, .0036, .020, .007), (.0200, -.1288, .0165, -.1130, .0530, .0036, .020, .007), (.0325, -.1155, .0265, -.1010, .0540, .0038, .020, .008), (.0393, -.0955, .0318, -.0820, .0560, .0040, .019, .010), (.0438, -.0700, .0335, -.0620, .0595, .0040, .018, .012), (.0436, -.0420, .0340, -.0440, .0645, .0036, .015, .017),
         (.0392, -.0140, .0350, -.0270, .0672, .0032, .009, .024), (.0370, .0120, .0400, -.0060, .0660, .0030, .003, .026), (.0378, .0400, .0428, .0340, .0700, .0030, .000, .026), (.0394, .0700, .0422, .0690, .0750, .0034, .001, .028), (.0342, .1025, .0338, .0985, .0855, .0040, .004, .030), (.0198, .1268, .0184, .1202, .0928, .0046, .006, .030), (0, .1342, 0, .1258, .0948, .0048, .007, .030)]
LONG = lambda y: np.where(np.asarray(y) < -.015, -.015 + (np.asarray(y) + .015) * 1.095, y)      # a slim, long front
OUTER = [(q[0] * (1 - .085 * float(ss(.02, -.05, q[1]))), float(LONG(q[1])), q[2] * (1 - .085 * float(ss(.02, -.05, q[1]))), float(LONG(q[3])), q[4] - .0040 * float(ss(.0, -.05, q[3])), *q[5:]) for q in OUTER]
INNER = [(-q[0] * k, q[1] + d, -q[2] * m, *q[3:]) for q, k, d, m in zip(OUTER[1:-1], (.93, .92, .94, .97, .96, .94, .95, .97, .98, .98, 1), (.0010, .0030, .0040, 0, -.004, -.002, 0, 0, 0, 0, 0), (.95, .95, .97, .98, .98, .98, 1, 1.02, 1.01, 1, 1))]
THICK = lambda y: .0238 + .0088 * ss(-.050, .090, y)                       # the sole: how thick it is
SPRING = lambda y: .0115 * np.maximum((-.030 - y) / .114, 0) ** 1.4     # and how much it lifts from the ball of the foot to the toes; the upper follows with a part of it
FOLLOW = .42
JOIN = -.0190                                                           # where the opening begins, under the back edge of the strap
class Wall:
    """the side of the shoe as a surface: at(a, t), a = 0..1 round the shoe from the toes over the outer side, t = 0 at the sole, 1 at the upper line"""
    def __init__(s, outer=OUTER, inner=INNER, top=THICK, spring=SPRING):
        R = np.array(outer + inner[::-1], float); b = R[:, :2]; L = np.r_[0, np.cumsum(np.linalg.norm(np.roll(b, -1, 0) - b, axis=1))]; s.k = L / L[-1]; c = CubicSpline(s.k, np.r_[R, R[:1]], bc_type="periodic"); s.c = c; s.top = lambda y: top(y) + spring(y); s.spring = spring; s.heel = s.k[len(outer) - 1]
    def lines(s, a):
        q = s.c(np.asarray(a) % 1.); B = np.stack([q[..., 0] + footline(q[..., 1]), q[..., 1], s.top(q[..., 1]) - .0010], -1); U = np.stack([q[..., 2] + footline(q[..., 3]), q[..., 3], q[..., 4] + s.spring(q[..., 1]) * FOLLOW], -1); return B, U, q
    def at(s, a, t):
        a, t = np.broadcast_arrays(np.asarray(a, float), np.asarray(t, float)); B, U, q = s.lines(a); h = 1e-4; B1 = s.lines(a + h)[0]; B0 = s.lines(a - h)[0]; g = unit(B1 - B0); o = unit(np.stack([g[..., 1], -g[..., 0], 0 * a], -1)); o = o * np.sign((o[..., :2] * (B[..., :2] - np.stack([footline(np.clip(B[..., 1], -.085, .085)), np.clip(B[..., 1], -.085, .085)], -1))).sum(-1, keepdims=True))
        H = U[..., 2:] - B[..., 2:]; T0 = o * (q[..., 5:6] * 4.2) + np.array([0, 0, 1.]) * H * 1.15; T1 = -o * q[..., 6:7] * 2.0 + np.array([0, 0, 1.]) * q[..., 7:8] * 1.35; t = t[..., None]
        return B * (2 * t ** 3 - 3 * t ** 2 + 1) + T0 * (t ** 3 - 2 * t ** 2 + t) + U * (3 * t ** 2 - 2 * t ** 3) + T1 * (t ** 3 - t ** 2)
    def normal(s, a, t):
        h = 1e-3; t = np.asarray(t, float); da = s.at(np.asarray(a) + h, t) - s.at(np.asarray(a) - h, t); dt = s.at(a, np.minimum(t + h, 1)) - s.at(a, np.maximum(t - h, 0)); return unit(np.cross(da, dt))
    def patch(s, a, t, **k): A, T = np.meshgrid(a, t, indexing="ij"); return s.at(A, T), s.normal(A, T)
    def where(s, y, side=1):
        """a at a place along the upper line"""
        a = np.linspace(0, s.heel, 900) if side > 0 else np.linspace(s.heel, 1, 900); u = s.lines(a)[1][:, 1]; return float(np.interp(y, u, a) if side > 0 else np.interp(-y, -u, a))
RISE = table(LONG([-.118, -.103, -.087, -.068, -.054, -.040, -.026, -.012, 0, .010]), [.0500, .0563, .0602, .0637, .0680, .0745, .0830, .0915, .0980, .1015])          # the line over the toes and the instep: a little lower behind the toes, then up
def loafer():
    w = Wall(); lift = lambda y: SPRING(y) * FOLLOW; out = []
    a0, a1 = w.where(JOIN), w.where(JOIN, -1); A = np.linspace(0, 1, 144, endpoint=False); t = np.r_[np.linspace(0, .86, 10), .92, .965, 1.]
    P, N = w.patch(np.r_[A, 1.], t); sgn = np.sign((N[..., :2] * (P[..., :2] - np.stack([footline(P[..., 1]), np.clip(P[..., 1], -.08, .08)], -1))).sum()); fix = lambda N: N * sgn; N = fix(N); al = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, -1], axis=0), axis=1))]; up = np.cumsum(np.c_[np.zeros(len(P)), np.linalg.norm(np.diff(P, axis=1), axis=2)], 1); D = up[:, -1:] - up
    front = (P[:, :1, 1] < JOIN - .010) * 1.                                        # the seam round the toes is gathered, the opening is not
    wall = sheet(P, N, N=N, uv=np.stack([np.broadcast_to(al[:, None], D.shape), np.minimum(D, .05)], -1)); wall = dress(wall, 0, "polish", 2, np.clip(D / .012, 0, 1).ravel()); wall["ao"] = .08 + .92 * ss(.0008, .0060, up.ravel()); wall["c"][:, 1] = np.where(np.broadcast_to(front, D.shape).ravel() > 0, 2.5, .5) / 32; out.append(wall)
    # the vamp inside the seam
    a = np.r_[np.linspace(a1 - 1, a0, 98)]; U, Nu = w.at(a, 1.), fix(w.normal(a, 1.)); yc = np.where(U[:, 1] > -.081, U[:, 1], -.081 - .0085 * (1 - np.exp((U[:, 1] + .081) / .0085)))
    C = np.c_[footline(yc), yc, RISE(yc) + lift(yc)]; q = np.linspace(0, 1, 15) ** 1.2; f = 1 - (1 - q) ** 2.2; inn = unit((C - U) * [1, 1, 0]); edge = U - Nu * .0006
    V = edge[:, None] * [1, 1, 0] + (C - edge)[:, None] * [1, 1, 0] * q[None, :, None]; z = edge[:, 2:] + (C - edge)[:, 2:] * f[None]; V = np.concatenate([V[..., :2], z[..., None]], -1); al2 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(U, axis=0), axis=1))]; d = np.linalg.norm((C - U)[:, :2], axis=1)[:, None] * q;
    # it was drawn with lines that all run together on the instep; one calm skin is laid through them, as leather is pulled over a last
    G = V[::2, ::2].reshape(-1, 3) * 100; skin = RBFInterpolator(G[:, :2], G[:, 2], kernel="thin_plate_spline", smoothing=.12); high = lambda xy: skin(xy.reshape(-1, 2) * 100).reshape(xy.shape[:-1]) / 100; h = 4e-4; keep = ss(.10, .0, q)[None]; Vz = high(V[..., :2]); V[..., 2] = V[..., 2] * keep + Vz * (1 - keep)
    Nv = unit(np.stack([-(high(V[..., :2] + [h, 0]) - high(V[..., :2] - [h, 0])) / (2 * h), -(high(V[..., :2] + [0, h]) - high(V[..., :2] - [0, h])) / (2 * h), np.ones(V.shape[:2])], -1)); vamp = sheet(V, [0, 0, 1.], N=Nv, uv=np.stack([np.broadcast_to(al2[:, None], d.shape), np.minimum(d, .05)], -1)); out.append(dress(vamp, 0, "polish", 3, np.clip(d / .012, 0, 1).ravel()))
    # the rolled seam itself, drawn in at every stitch
    k = np.linspace(w.where(-.043, -1) - 1, w.where(-.043), 400); S = w.at(k, 1.); n = fix(w.normal(k, 1.)); ls = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]; st = .5 + .5 * np.cos(ls / .0031 * 2 * np.pi); out.append(dress(tube(S + (n * .5 + [0, 0, .5]) * .0001, .00125 + .00030 * st, 5), 0, "polish", 3, 0.))
    # the tongue
    v = 1 - (1 - np.linspace(0, 1, 26)) ** 1.8; ys = -.042 + .0465 * v; q = np.linspace(-1, 1, 25); M = np.c_[footline(ys), ys, RISE(ys) + .0006 * ss(0, .5, v) - .0012 * ss(.25, 0, v)]; W = (.0325 + .0015 * bell(v, .45, .4)) * (1 - .93 * v ** 8) ** .45; dr = table(np.array([-.024, 0, .010, .0215]) - .017, [.0125, .0185, .0195, .0150])(ys); X = q[None] * W[:, None]
    V = np.stack([M[:, None, 0] + X * (1 - .06 * np.abs(q) ** 3), np.broadcast_to(M[:, 1:2], X.shape) + .010 * (np.abs(X) / .035) ** 2.4 * ss(-.027, .003, ys)[:, None] , M[:, 2:] - dr[:, None] * (np.abs(X) / .035) ** 2.5], -1); n = np.cross(np.gradient(V, axis=0), np.gradient(V, axis=1)); n = unit(n); n = n * np.sign(n[..., 2:].sum()); out.append(slab(V, n, (.0008 + .0022 * ss(.1, .75, v))[:, None], 0, "polish", 0, .0009, sides=(0, 1, 1, 1))); tongueback = sheet((V - n * .0014)[::2, ::2] if len(V) % 2 else np.concatenate([(V - n * .0014)[:-1:2, ::2], (V - n * .0014)[-1:, ::2]]), -n[-1, 12], ao=.45); out.append(dress(tongueback, 2, "lining"))
    # the strap over the instep, laid on what is under it
    r = Rays(*[(p["V"], p["T"]) for p in out]); q = np.r_[np.linspace(-1, 1, 65)]; j = np.r_[np.linspace(0, .47, 9), np.linspace(.53, 1, 9)]; th = np.radians(q * 98); yf = -.0510 + .0160 * np.abs(q) ** 2.2; yb = -.0185 + .0195 * np.abs(q) ** 2.2; slit = .036 * np.sqrt(np.clip(1 - (q / .37) ** 2, 0, 1)); j = np.where(j < .5, j / .47 * 1, (j - .53) / .47); half = np.r_[np.zeros(9), np.ones(9)]
    mid = .50; J = np.where(half[None] == 0, j[None] * (mid - slit[:, None]), (mid + slit[:, None]) + j[None] * (1 - mid - slit[:, None])); Y = yf[:, None] * (1 - J) + yb[:, None] * J; o = np.stack([footline(Y), Y, np.full(Y.shape, .047)], -1); d = np.stack([np.sin(th)[:, None] + 0 * Y, 0 * Y, np.cos(th)[:, None] + 0 * Y], -1); hit, _, ok = r.hit((o + d * .13).reshape(-1, 3), -d.reshape(-1, 3)); R = np.where(ok, ((hit - o.reshape(-1, 3)) * d.reshape(-1, 3)).sum(1), 0).reshape(Y.shape); R = np.where(R < .015, np.nan, R); R = np.stack([np.interp(q, q[~np.isnan(c)], c[~np.isnan(c)]) for c in R.T], 1)      # a ray through a gap between two parts takes its neighbours' height
    R0 = R; R = np.empty_like(R0)      # leather that is pulled over a step does not follow it: across the strap only one calm bend is left
    for i in range(len(q)): k = np.stack([np.ones(18), J[i] - .5, (J[i] - .5) ** 2], 1); R[i] = k @ np.linalg.solve(k.T @ k + np.diag([0, .02, .6]), k.T @ R0[i])
    R0 = gaussian_filter1d(R0, 2., axis=0, mode="nearest"); hug = fall(J, 0, .30); R = R * (1 - hug) + (R0 + .0002) * hug      # its front edge lies close to the vamp
    R = gaussian_filter1d(R, 2.5, axis=0, mode="nearest"); R = R + gaussian_filter1d(np.maximum(R0 - R, 0).max(1), 4, mode="nearest")[:, None] * .75 * (1 - .8 * hug)
    end = ss(.72, .95, np.abs(q))[:, None]; R = R * (1 - end) + (R0 + .0001) * end; thick = .0019 - .0017 * end      # its ends are thinned and lie flat on the wall
    shut = slit < 1e-6; R[shut, 8] = R[shut, 9] = (R[shut, 8] + R[shut, 9]) / 2; B = o + d * R[..., None]; n = np.cross(np.gradient(B, axis=0), np.gradient(B, axis=1)); n = unit(n); n = n * np.sign((n * d).sum()); n[:, 8] = n[:, 7]; n[:, 9] = n[:, 10]; n[shut, 8] = n[shut, 9] = unit(n[shut, 7] + n[shut, 10]); c = np.abs(q) <= .37 + 1e-9; i0, i1 = np.flatnonzero(c)[[0, -1]]
    # it is one piece with a slit: the two halves meet outside the slit
    for h_, sd in ((slice(0, 9), (0, 0, 1, 0)), (slice(9, 18), (0, 0, 0, 1))): out.append(slab(B[:, h_], n[:, h_], thick, 0, "polish", 0, .0008, sides=sd))
    e = B[i0:i1 + 1]; m = n[i0:i1 + 1]
    for c_, g in ((8, 1), (9, -1)): b = unit(e[:, 9] - e[:, 8] + 1e-9) * g; q2 = np.stack([e[:, c_] + m[:, c_] * .0019, e[:, c_] + m[:, c_] * .0015 + b * .0003, e[:, c_] - m[:, c_] * .0010 + b * .0003], 1); out.append(dress(sheet(q2, b[:, None], N=np.stack([unit(m[:, c_] + b), b, b], 1), ao=.6), 0, "polish", 0, 0.))
    # the heel piece and the edging of the opening, sewn on
    hb = [w.heel - .066, w.heel + .066]; aa = np.linspace(*hb, 32); tt = np.linspace(.0, .84, 11); A_, T_ = np.meshgrid(aa, tt, indexing="ij"); out.append(slab(w.at(A_, T_), fix(w.normal(A_, T_)), .0011, 0, "polish", 1, .0005, sides=(1, 1, 0, 0)))
    e0, e1 = w.where(JOIN), w.where(JOIN, -1); aa = np.linspace(e0, e1, 92); w1 = up[:, -1]; ht = np.interp(aa, np.r_[A, 1.], w1); tt = np.linspace(0, 1, 5); T_ = .992 - (1 - tt[None]) * (.0085 / ht)[:, None]; A_ = np.broadcast_to(aa[:, None], T_.shape); out.append(slab(w.at(A_, T_), fix(w.normal(A_, T_)), .0013, 0, "polish", 1, .0005, sides=(0, 0, 1, 0)))
    E, n = w.at(aa, 1.), fix(w.normal(aa, 1.)); out.append(dress(tube(E - n * .0004, .0020, 7), 0, "polish"))
    # the inside
    T_ = np.linspace(0, 1, 6); A_, TT = np.meshgrid(aa[np.r_[0:91:2, 91]], T_, indexing="ij"); I, n = w.at(A_, TT), fix(w.normal(A_, TT)); lin = sheet(I - n * .0021, -n, ao=np.tile(np.linspace(.10, .55, 6), len(I))); out.append(dress(lin, 2, "lining"))
    O = w.at(np.linspace(0, 1, 400, endpoint=False), 0.); g = O[::5]; c = np.c_[footline(g[:, 1]), g[:, 1], g[:, 2]]; F = np.stack([g + [0, 0, .004], c + [0, 0, .004]], 1); out.append(dress(sheet(F, [0, 0, 1.], True, ao=.22), 2, "lining"))
    return glue(lugsole(O[:, :2], lambda y: w.top(y), SPRING), *out)
def anklet(top=.150, skin=None, slot=3):
    """a ribbed sock with a foot in it: under the tongue it goes forwards over the instep, so that the shoe is filled. skin = the leather it has to stay inside of (points, the directions out, how high each may be), if it is not the loafer's"""
    p = sock(top, .058); v = p["V"]; e = v[:, :2] - ANKLE; r = np.linalg.norm(e, axis=1); c = np.maximum(-e[:, 1] / r, 0) ** 2; z = v[:, 2]; v[:, :2] = ANKLE + e * (1 + (.034 * c * ss(.112, .078, z) - .0065 * (1 - c) * ss(.103, .084, z)) / r)[:, None]; v[:, 0] += (footline(v[:, 1]) - ANKLE[0]) * ss(.106, .082, z)
    over = .002
    if skin is None: w = Wall(); P, N = w.patch(np.linspace(0, 1, 240, endpoint=False), np.linspace(0, 1, 24)); P, N = P.reshape(-1, 3), N.reshape(-1, 3); N = N * np.sign((N[:, :2] * (P[:, :2] - np.c_[footline(P[:, 1]), np.clip(P[:, 1], -.08, .08)])).sum()); skin = P, N, w.lines(np.repeat(np.linspace(0, 1, 240, endpoint=False), 24))[1][:, 2], .0042
    else: over = .012                                  # these stand closer round the ankle: just above the edge too the sock keeps inside, as far up as the skin of the leg (from .106) lets it
    P, N, high, room = skin
    for _ in range(3): d, k = cKDTree(P).query(v); h = ((v - P[k]) * N[k]).sum(1) + room; near = (d < .02) & (h > 0) & (v[:, 2] < high[k] + over); h = h * (1 if over < .003 else ss(over, .001, v[:, 2] - high[k]) * ss(.109, .098, v[:, 2])); v[near] -= N[k][near] * [1, 1, 0] * h[near][:, None]      # it stays inside the leather
    p["N"] = normals(v, p["T"]); return dress(p, slot, "sock")
ANKLE = np.array([.110, .068])
def hemroom(shoe, c=(.113, .030, .030), cols=40, rows=19, lo=-30.):
    """how far the shoe reaches from a point low down in it, for every direction round it and upwards: trouser legs are moved out to that (app/src/avatar/hems.ts). Above the edge of the opening the numbers run out gently, so that the cloth gets no step there"""
    c = np.asarray(c, float); A, E = np.meshgrid(np.arange(cols) * 2 * np.pi / cols, np.radians(np.linspace(lo, 90, rows)), indexing="xy"); fine = []
    for da in (-.25, .25):
        for de in (-.25, .25): a = A + da * 2 * np.pi / cols; e = np.clip(E + de * np.radians((90 - lo) / (rows - 1)), -1.5, 1.5707); d = np.stack([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)], -1).reshape(-1, 3); q, _, ok = Rays((shoe["V"], shoe["T"])).hit(c + d * .26, -d); fine.append(np.where(ok, ((q - c) * d).sum(1), 0).reshape(rows, cols))
    R = np.max(fine, 0); st = (90 - lo) / (rows - 1); S = R.copy()
    for k in range(1, rows): S[k] = np.maximum(R[k], S[k - 1] - .0010 * st)
    S = np.maximum.reduce([S, np.roll(S, 1, 1) - .003, np.roll(S, -1, 1) - .003]); return dict(c=[round(float(c[0]), 4), round(float(c[2]), 4), round(float(-c[1]), 4)], cols=cols, rows=rows, lo=lo, r=np.round(np.maximum(S, 0) * 2000).astype(int).ravel().tolist())
def footed(b, s, loose=()):
    """a shoe b with its sock s. Trousers hide the sock and its cuff, but where they end above the shoe one still sees a foot in it. Tights hide only the cuff: the rest is their foot (figure.ts). loose = what stands out at the heel and all trousers hide (`bow`)"""
    z = s["V"][s["T"]][:, :, 2]; low, cuff = z.max(1) < .1045, z.min(1) > .122; f = only(s, low)
    return dict(parted(("shoe", mirrored(b)), ("foot", mirrored(f)), ("sock", mirrored(only(s, ~low & ~cuff))), ("cuff", mirrored(only(s, cuff))), *([("bow", mirrored(glue(*loose)))] if loose else [])), wide=True, twin=True, hem=hemroom(glue(b, f)))
def shoe17(): return footed(loafer(), anklet())
PIECES = [("shoe-loafer", shoe17, "leather", ["feet"], dict(pal=["c", "#1f2226", "#0c0c0d", "sock", "c", "c", "c", "c"]))]
