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
def lidloop(ring=0):
    """a ring round the left eye in order: from the outer corner over the top to the inner corner and back below; 0 = the lid's outer edge, 2 = the edge against the eyeball"""
    i = np.where((RING == ring) & (V0[:, 0] > 0))[0]; a = np.arctan2(V0[i, 2] - EYE0[2], V0[i, 0] - .0525); a = np.where(a < -.06, a + 2 * np.pi, a); return i[np.argsort(a)]
LIPU = [(0, 1.3896), (.004, 1.3909), (.0085, 1.3912), (.013, 1.3896), (.019, 1.3863), (.025, 1.3825), (.0298, 1.3790)]
LIPL = [(0, 1.3642), (.006, 1.3646), (.011, 1.3660), (.017, 1.3692), (.023, 1.3734), (.0298, 1.3786)]
SLIT = [(0, 1.3777), (.006, 1.3777), (.012, 1.3777), (.018, 1.3778), (.024, 1.3778), (.0285, 1.3782), (.0305, 1.3790)]
def marks(P):
    r = lambda a: np.round(a, 4).tolist(); lid = to_uv(P[lidloop()]); lin = to_uv(P[lidloop(2)]); L = P[lidloop(2)]; t = np.linspace(0, 1, 14); x0, x1, top = L[:, 0].min(), L[:, 0].max(), L[:, 2].max()
    brow = np.stack([x0 - .004 + (x1 - x0 + .010) * t, 0 * t, top + .034 + .0125 * np.sin(np.pi * (.10 + .74 * t)) - .008 * t], -1)
    return dict(lid=r(lid), lidIn=r(lin), lipU=r(to_uv(follow_front(LIPU, P))), lipL=r(to_uv(follow_front(LIPL, P))), slit=r(to_uv(follow_front(SLIT, P))), nostril=r(to_uv(follow_front([(.0115, 1.4035)], P))), brow=r(to_uv(brow)))
def lashes(P, n=26, w=.0021, wing=1.):
    """the line of the upper lashes: a thin rounded band along the lid's edge that is widest at the outer corner and ends in a small wing"""
    lp = lidloop(2); k = int(len(lp) * .47); L = P[lp[:k]]; t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; t /= t[-1]; u = np.linspace(0, .97, n) ** 1.1; Q_ = np.stack([np.interp(u, t, L[:, j]) for j in range(3)], 1)
    for _ in range(4): Q_[1:-1] = .25 * Q_[:-2] + .5 * Q_[1:-1] + .25 * Q_[2:]
    N = unit(Q_ - EYEC); Q_ = Q_ + N * .0016; up = unit(np.array([1., .10, .62])); W0 = np.stack([Q_[0] + up * d + np.array([0, 0, .5 * d * d / .014]) for d in np.array([.0150, .0105, .0062, .0028]) * wing]); Q_ = np.r_[W0, Q_]; N = np.r_[np.tile(N[0], (4, 1)), N]
    for _ in range(2): Q_[1:-1] = .25 * Q_[:-2] + .5 * Q_[1:-1] + .25 * Q_[2:]
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q_, axis=0), axis=1))]; s /= s[-1]; W = w * ss(-.03, .20, s) * (1 - .72 * ss(.25, 1, s)); tg = unit(np.gradient(Q_, axis=0)); B = unit(np.cross(tg, N)); N = np.cross(B, tg); a = 2 * np.pi * np.arange(8) / 8
    V = (Q_[:, None] + (B[:, None] * np.cos(a)[None, :, None] + N[:, None] * np.sin(a)[None, :, None] * .8) * W[:, None, None]).reshape(-1, 3); m = len(Q_); i, j = (q.ravel() for q in np.meshgrid(np.arange(m - 1), np.arange(8), indexing="ij")); q = lambda i, j: i * 8 + j % 8; T = np.concatenate([np.c_[q(i, j), q(i, j + 1), q(i + 1, j + 1)], np.c_[q(i, j), q(i + 1, j + 1), q(i + 1, j)]])
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f * (V[T[:, 0]] - Q_[T[:, 0] // 8])).sum() > 0 else T[:, ::-1]; uv = np.zeros((len(V), 2)); return np.r_[V, V * [-1, 1, 1]], np.r_[T, T[:, ::-1] + len(V)], np.r_[uv, uv]
if __name__ == "__main__":
    for k, v in marks(default()).items(): print(k, v)
