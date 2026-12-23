"""The body and the faces. Every shape uses the points of one base mesh (Blender Studio, Human Base Meshes 1.4.1, CC0; base.npz), laid on
David's own models (scan.npz: g = girl, k = child, m = young man; see docs/avatar.md). So all faces can be mixed, and the skeleton, the clothes and the painted
parts fit them all. The torso is only a stand-in for the clothes: it is never written to the app's file."""
from geom import *
B = np.load(os.path.join(HERE, "base.npz")); V0, Q, FS = B["V"].astype(float), B["Q"].astype(int), B["fs"].astype(int); E0 = edges_of(Q); N0 = len(V0)
def inset(*ids): a = np.zeros(N0, bool); a[np.unique(Q[np.isin(FS, ids)])] = True; return a   # the points of some of the base mesh's regions
_S = np.load(os.path.join(HERE, "scan.npz")); G, K, M = (_S[q].astype(float) for q in "gkm")
SIDE = np.where(V0[:, 0] < 0, -1., 1.); X0 = np.abs(V0[:, 0]); MIR = np.c_[SIDE, np.ones((N0, 2))]; TWIN = cKDTree(V0).query(V0 * [-1, 1, 1])[1]
EYE0 = np.array([.0473, -.080, 1.463])                                                                  # the eye on the base mesh
EYELID = inset(27); RIM = inset(28); SOCKET = inset(37); EAR = inset(29); LIDEDGE = RIM & EYELID; INMOUTH = inset(47, 48, 49)
def _rings():   # how many steps each point of the lid is from its outer edge: 2 is the edge one sees against the eyeball
    r = np.where(LIDEDGE, 0, 99); A = adj(N0, E0)
    for k in range(1, 5): r = np.where((r == 99) & RIM & (np.asarray(A @ (r == k - 1).astype(float)).ravel() > 0), k, r)
    return r
RING = _rings()
def even_(X): return (X + (X * [-1, 1, 1])[TWIN]) / 2

# ---------- the head on the child's body ----------
NECK = np.array([0, .030, 1.300]); HS = 1.20                                                                 # the head grows a little from here: a cartoon, but a natural one
_front = -V0[:, 1]; _zw = V0[:, 2] + .35 * np.maximum(_front - .05, 0)
JOIN = ss(1.318, 1.350, _zw - .085 * ss(-.03, .05, V0[:, 1]))                                                # 1 = the face's own shape, 0 = the neck and body of the child
GROW = ss(1.300, 1.350, _zw)
def headscale(X): return X + (X - NECK) * (HS - 1) * GROW[:, None]
def unscale(p): return (np.asarray(p, float) - NECK) / HS + NECK
def onbody(X): X = K * (1 - JOIN[:, None]) + X * JOIN[:, None]; near = fall(np.abs(_zw - 1.335 - .05 * ss(-.03, .05, V0[:, 1])), .02, .06) * (V0[:, 2] > 1.25) * ~EAR * ~(INMOUTH); return lap(X, E0, near * .6 * (_front < .06), 10)

# ---------- eyes: bigger than life, on a round eyeball ----------
BALL = .0440; BC = np.array([.0510, -.0555, 1.4650])                                                         # the eyeball before the head grows: radius and centre
def eyes(X, wide=1.24, high=1.55, out=.0015, up=.0015, tilt=0.):
    """makes the opening of the eyes larger and lays the lids on the eyeball"""
    X = X.copy(); lp = (RING == 2) & (V0[:, 0] > 0); R = X[lp]; c0 = (R.min(0) + R.max(0)) / 2; h = (R.max(0) - R.min(0)) / 2; q = X * MIR; d = q - c0; w = 1 - ss(.30, 1, np.hypot(d[:, 0] / .046, d[:, 2] / .042)); w = w * (q[:, 1] < -.03)
    c = lambda d, h: np.sign(d) * np.where(np.abs(d) < h, np.abs(d), h * (1.3 - .3 * np.exp(-np.maximum(np.abs(d) - h, 0) / (.3 * h))))      # outside the lids the skin moves as far as the lid does, and then less and less
    q[:, 0] += (c(d[:, 0], h[0]) * (wide - 1) + out) * w * ss(.002, .016, q[:, 0]); q[:, 2] += (c(d[:, 2], h[2]) * (high - 1) + up + tilt * np.clip(d[:, 0] / h[0], -1.3, 1.3)) * w; X = q * MIR
    def lay(X, m, g): q = X * MIR - BC; r = np.linalg.norm(q, axis=1); q[m] *= ((BALL + (g[m] if np.ndim(g) else g)) / r[m])[:, None]; return (q + BC) * MIR
    for ring, g in ((0, .0030), (1, .0027), (2, .0010), (3, -.0010), (4, -.0025)): X = lay(X, RING == ring, g)
    X = lay(X, SOCKET & ~RIM, -.006); rim = RIM | SOCKET; q = X * MIR; near = (np.linalg.norm((q - BC) * [1, .8, 1], axis=1) < .075) & ~rim & (q[:, 1] < -.02)
    for _ in range(4):                                                                                   # the skin round the eye flows into the lids and never sinks into the ball; further out it lets go of the ball softly, or the cheeks would get an edge there
        X = lap(X, E0, near * fall(np.linalg.norm((X * MIR - BC) * [1, .5, 1], axis=1), .046, .062) * .7, 4); q = X * MIR - BC; r = np.linalg.norm(q, axis=1); th = np.degrees(np.arccos(np.clip(-q[:, 1] / r, -1, 1))); R = BALL + .0030 - .022 * ss(42, 80, th); s = .0002 + .0024 * ss(38, 58, th); m = near & (r < R + 6 * s)
        q[m] *= ((R + s * np.logaddexp(0, (r - R) / s)) / r)[m][:, None]; X = (q + BC) * MIR
    q = X * MIR - BC; th = np.degrees(np.arccos(np.clip(-q[:, 1] / np.linalg.norm(q, axis=1), -1, 1))); X = lap(X, E0, near * ss(44, 60, th) * .8, 12)
    return even_(X)
FACE = fall(np.hypot(X0 / .080, (V0[:, 2] - 1.425) / .085), .95, 1.35) * ss(-.02, -.06, V0[:, 1])             # the front of the face, where the shapes differ
NOSE = (X0 < .034 - .55 * np.maximum(V0[:, 2] - 1.418, 0)) & (V0[:, 2] > 1.396) & (V0[:, 2] < 1.445) & (V0[:, 1] < -.085) & ~INMOUTH & ~EYELID
def smile(X, k=1.):
    """the corners of the mouth go up and out a little, and the cheeks follow"""
    x, z = X0, V0[:, 2]; f = ss(-.05, -.085, V0[:, 1]); m = np.exp(-((z - 1.380) / .021) ** 4) * f; c = (np.minimum(x, .036) / .030) ** 2 * fall(x, .031, .058) * m; X = X.copy(); X[:, 2] += k * .0046 * c; X[:, 0] += k * .0022 * SIDE * c; X[:, 1] += k * .0022 * c
    q = np.exp(-(((x - .048) / .020) ** 2 + ((z - 1.408) / .017) ** 2)) * f; X[:, 1] -= k * .0022 * q; X[:, 2] += k * .0016 * q; return X
def girl(): return smile(G, 1.3)
NOSTRIL = (X0 < .0225) & (X0 > .003) & (V0[:, 2] > 1.394) & (V0[:, 2] < 1.416) & (V0[:, 1] < -.080) & ~INMOUTH
CALM = np.maximum(NOSTRIL * .95, .5 * fall(np.hypot(X0 / .030, (V0[:, 2] - 1.408) / .030), .6, 1.2)) * (V0[:, 1] < -.07) * ~INMOUTH
def _soft(s=.013):
    """weights that give every point of the head the mean of what lies within a finger's breadth of it"""
    area = np.zeros(N0); c = np.linalg.norm(np.cross(V0[Q[:, 2]] - V0[Q[:, 0]], V0[Q[:, 3]] - V0[Q[:, 1]]), axis=1) / 8; np.add.at(area, Q.ravel(), np.repeat(c, 4)); src = np.where((V0[:, 2] > 1.29) & ~INMOUTH & ~SOCKET & ~RIM & ~EAR)[0]; to = np.where((V0[:, 2] > 1.28) & (V0[:, 1] < .03))[0]
    near = cKDTree(V0[src]).query_ball_point(V0[to], 2.6 * s); i = np.repeat(to, [len(q) for q in near]); j = src[np.concatenate([np.asarray(q, int) for q in near])]; W = csr_matrix((area[j] * np.exp(-((V0[i] - V0[j]) ** 2).sum(1) / (2 * s * s)), (i, j)), shape=(N0, N0)); return diags(1 / np.maximum(np.asarray(W.sum(1)).ravel(), 1e-12)) @ W
SOFT = _soft()
def like(X, w=1.):
    """the girl's face with another one's large shapes: they are mixed in as one smooth field, so the small ones (nostrils, lids) stay her own and no folds appear"""
    return G + SOFT @ ((X - G) * (FACE * w)[:, None])
def boy(k=.45):
    X = like(K * (1 - k) + M * k, 1 - .65 * fall(np.hypot(X0 / .055, (V0[:, 2] - 1.497) / .026), .5, 1.2)); return smile(lap(X, E0, .8 * fall(np.hypot(X0 / .050, (V0[:, 2] - 1.495) / .024), .5, 1.2) * (V0[:, 1] < -.05) * ~RIM * ~SOCKET, 8), 1.15)
def cheeks(X):
    """no hard fold where the nose meets the cheek"""
    return lap(X, E0, .9 * np.exp(-((X0 - .033) / .013) ** 2 - ((V0[:, 2] - 1.434) / .017) ** 2) * (V0[:, 1] < -.05) * ~EYELID * ~RIM * ~SOCKET * ~INMOUTH, 22)
def finish(X, **k): return headscale(onbody(eyes(cheeks(X), **{**dict(high=1.68, up=.0022), **k})))
def boyface(): return finish(boy())
def default(): return finish(girl())
EYEC, EYER, FLAT = (BC - NECK) * HS + NECK, BALL * HS, 1.0
