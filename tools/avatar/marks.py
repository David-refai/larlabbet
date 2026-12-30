"""Where the drawn parts of the face go: curves given on the base mesh, followed to the finished face, as places on the face picture (0..1)."""
from rig import *
X0_, Z0_, SIZE = -.22, 1.28, .44
def to_uv(P): return np.stack([(P[..., 0] - X0_) / SIZE, (P[..., 2] - Z0_) / SIZE], -1)
_t = quads2tris(V0, Q); _r = Rays((V0, _t))
def follow_front(pts, P):
    """points (x, z) seen from the front on the base mesh -> the same places on the shaped mesh P"""
    pts = np.asarray(pts, float); o = np.c_[pts[:, 0], np.full(len(pts), -.6), pts[:, 1]]; d = np.tile([0, 1., 0], (len(pts), 1)); i = _r.scene.run(o.astype(np.float32), d.astype(np.float32)); T = _t[i]; a, b, c = (V0[T[:, j]][:, [0, 2]] for j in range(3)); q = pts
    den = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); u = ((b[:, 1] - c[:, 1]) * (q[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (q[:, 1] - c[:, 1])) / den; v = ((c[:, 1] - a[:, 1]) * (q[:, 0] - c[:, 0]) + (a[:, 0] - c[:, 0]) * (q[:, 1] - c[:, 1])) / den
    return P[T[:, 0]] * u[:, None] + P[T[:, 1]] * v[:, None] + P[T[:, 2]] * (1 - u - v)[:, None]
LIPU = [(0, 1.3896), (.004, 1.3909), (.0085, 1.3912), (.013, 1.3896), (.019, 1.3863), (.025, 1.3825), (.0298, 1.3790)]
LIPL = [(0, 1.3642), (.006, 1.3646), (.011, 1.3660), (.017, 1.3692), (.023, 1.3734), (.0298, 1.3786)]
SLIT = [(0, 1.3777), (.006, 1.3777), (.012, 1.3777), (.018, 1.3778), (.024, 1.3778), (.0285, 1.3782), (.0305, 1.3790)]
def thick(k, t):
    """how thick the dark line along the upper lid is in steps, from the outer corner (0) to the inner one (1)"""
    return EYES[k]["line"] * (1 + .35 * ss(.34, .04, t)) * (1 - .74 * ss(.42, .95, t))
def marks(P, kinds):
    """P = the finished face the picture is painted for, kinds = the face with each kind of eyes"""
    r = lambda a: np.round(a, 4).tolist(); t = np.linspace(0, 1, 14); x0, x1, top = .0300, .1010, 1.5165
    brow = np.stack([x0 - .004 + (x1 - x0 + .010) * t, 0 * t, top + .034 + .0125 * np.sin(np.pi * (.10 + .74 * t)) - .008 * t], -1); uv = to_uv(P[COL[2:9]]); ink = []
    for k, q in enumerate(kinds):                                                                        # where the dark line ends on the picture so that it gets the right thickness on each kind of eye
        c = q[COL[2:9]][:, TOP][..., [0, 2]]; s = np.r_[np.zeros((1, 19)), np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=2), axis=0)] / U; w = thick(k, np.linspace(0, 1, 19)) * ss(1, .80, np.linspace(0, 1, 19)); ink.append(r(np.array([[np.interp(w[i] * f, s[:, i], uv[:, TOP[i], j]) for j in (0, 1)] for f in (.62,) for i in range(19)])))
    return dict(mid=r(to_uv(EYEC)), rings=[r(a) for a in uv], ink=ink, lipU=r(to_uv(follow_front(LIPU, P))), lipL=r(to_uv(follow_front(LIPL, P))), slit=r(to_uv(follow_front(SLIT, P))), nostril=r(to_uv(follow_front([(.0115, 1.4035)], P))), brow=r(to_uv(brow)))
def lashes(skin, k=0, shut=0., n=34):
    """the thick dark line of the upper lashes with its wing: a thin rounded band that lies on the lid. skin = (points, triangles) of the finished head"""
    R = rails(k, shut)[0]; t = np.linspace(0, 1, 19); f = lambda s, j: np.stack([np.interp(s, t, R[j][TOP, i]) for i in (0, 1)], -1); s0, s1 = np.linspace(0, .97, n), np.linspace(.11, .97, n)
    def away(s): d = f(s + .02, 2) - f(np.maximum(s - .02, 0), 2); d = unit(np.stack([d[:, 1], -d[:, 0]], -1)); return d * np.where((d * (f(s, 5) - f(s, 2))).sum(1) < 0, -1, 1)[:, None]        # straight out from the edge
    over = lambda s: f(s, 2) + away(s) * (thick(k, s) * ss(1.0, .80, s))[:, None]
    tip = np.array(EYES[k]["tip"], float) + [0, -2.0 * shut]; a, b = f(np.zeros(1), 2)[0] + [1.2, -1.0], over(s1)[0]; v = np.linspace(0, 1, 10)[:-1, None]; bend = lambda p, c, q: (1 - v) ** 2 * p + 2 * v * (1 - v) * c + v * v * q; d = over(s1)[0] - over(s1)[1]
    lowr, uppr = np.r_[bend(tip, (tip + a) / 2 + [.4, -.9], a), f(s0, 2) + away(s0) * .2], np.r_[bend(tip, b + unit(d) * np.linalg.norm(tip - b) * .45, b), over(s1)]                # the wing: from its tip along the lid's corner below and in a soft bow above
    wide = np.linalg.norm(uppr - lowr, axis=1); q = (lowr[:, None] + (uppr - lowr)[:, None] * np.linspace(0, 1, 6)[None, :, None]).reshape(-1, 2) * U; lift = (np.array([.35, .85, 1., 1., .85, .35]) * (.0006 + .0010 * ss(0, 4, wide))[:, None]).ravel()
    h, _, _ = Rays(skin).hit(np.c_[q[:, 0] + EYEC[0], np.full(len(q), -.5), q[:, 1] + EYEC[2]], [0, 1., 0]); y = h[:, 1]; b = onto(q[:, 0], q[:, 1], .0012, k)[:, 1]; y = np.where(y > b + .003, b, y) if not shut else y; y = y.reshape(-1, 6); near = lambda y: np.minimum.reduce([y, *(np.pad(y, 1, mode='edge')[1 + i:len(y) + 1 + i, 1 + j:7 + j] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))])
    y = np.where(near(y) > y - .004, near(y), y); y[1:-1] = .25 * y[:-2] + .5 * y[1:-1] + .25 * y[2:]; y = y.ravel(); V = np.c_[q[:, 0] + EYEC[0], y - lift, q[:, 1] + EYEC[2]]
    lowr = lowr[:, 0]
    c = 6; i, j = (w.ravel() for w in np.meshgrid(np.arange(len(lowr) - 1), np.arange(c - 1), indexing="ij")); T = np.r_[np.c_[i * c + j, i * c + j + 1, (i + 1) * c + j + 1], np.c_[i * c + j, (i + 1) * c + j + 1, (i + 1) * c + j]]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]
    uv = np.zeros((len(V), 2)); return np.r_[V, V * [-1, 1, 1]], np.r_[T, T[:, ::-1] + len(V)], np.r_[uv, uv]
if __name__ == "__main__":
    for k, v in marks(default(), [finish(girl(), k) for k in range(10)]).items(): print(k, v)
