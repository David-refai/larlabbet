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
def _grown(X): return X + (X - NECK) * (HS - 1) * GROW[:, None]
# ---------- the shape of the skull (David 2026-12-23, after Snapchat's figure) ----------
# A rounder, wider skull above and behind the ears, a back of the head that bulges out over a slimmer neck with a soft hollow at the nape,
# and ears that stand out from the head with room behind them for the arms of glasses. The front of the face does not move, so the eyes,
# brows, nose and mouth stay where they are, and the skin below the neckline (1.285 m) stays still, so the collars still fit.
_R = _grown(G); _rx, _ry, _rz = np.abs(_R[:, 0]), _R[:, 1], _R[:, 2]
_KEEP = 1 - bell(_rx, 0, .085, 4) * ss(-.035, -.095, _ry)                                                    # 0 = the front of the face
_ROOT = cKDTree(_R[~EAR & (_rz > 1.36)]).query(_R)[0] * EAR                                                  # how far a point of the ear is from the head
def _down():
    """how much each point of the head faces down (the underside of the jaw)"""
    n = np.zeros_like(_R); f = np.cross(_R[Q[:, 2]] - _R[Q[:, 0]], _R[Q[:, 3]] - _R[Q[:, 1]])
    for k in range(4): np.add.at(n, Q[:, k], f)
    return -unit(n)[:, 2]
_SUB = ss(.35, .85, _down()) * bell(_rz, 1.322, .028) * ss(.01, -.04, _ry) * fall(_rx, .045, .085) * ~EAR            # the skin under the chin
def _skull(R):
    x, y, z = np.abs(R[:, 0]), R[:, 1], R[:, 2]; D = np.zeros_like(R); s = np.sign(R[:, 0])
    up = bell(z, 1.57, .12) * ss(.035, .115, x)                                                            # wider over the temples and above the ears
    back = bell(z, 1.445, .05) * ss(.01, .08, y) * ss(.03, .09, x)                                            # the back of the skull rounder at the sides
    occ = bell(z, 1.50, .075) * ss(.03, .14, y)                                                               # and further back
    D[:, 0] += s * (SKULL["temple"] * up + SKULL["back"] * back); D[:, 1] += SKULL["occiput"] * occ
    nape = bell(z, 1.365, .035) * ss(.02, .09, y) * ss(1.290, 1.320, z); D[:, 1] -= SKULL["nape"] * nape        # a hollow at the nape, under the skull
    neck = ss(1.290, 1.315, z) * ss(1.400, 1.350, z) * ss(-.075, -.02, y); D[:, 0] -= R[:, 0] * SKULL["neck"] * neck  # a slimmer neck
    D = D * _KEEP[:, None]; D[:, 2] += SKULL["tall"] * ss(1.53, 1.66, z) * (1 - .35 * ss(.0, .12, y))          # a higher dome and forehead (David: Snapchat's head is taller, so the hair has room)
    return D
SKULL = dict(temple=.012, back=.012, occiput=.012, nape=.012, neck=.06, ear=7., earout=.0, shape=1.3, tall=.032, chin=0., lift=0., throat=.022)
def _detail(X, w): return X - lap(X, E0, w, 30)
_EW = EAR * 1.
EARD = (_detail(V0, _EW) * .9 - _detail(G, _EW)) * ss(.006, .016, _ROOT)[:, None]                            # the rim and the bowl of the base mesh's own ear, which the models had smoothed away
_edge = E0[EAR[E0[:, 0]] != EAR[E0[:, 1]]].ravel(); _edge = _edge[_R[_edge, 1] > .060]                       # where the ear's part of the mesh ends behind the ear
_BEHIND = .75 * fall(cKDTree(_R[_edge]).query(_R)[0], .005, .014) * ss(.050, .064, _ry)
def headscale(X):
    X = _grown(X + EARD * SKULL["shape"]); D = _skull(X); E = EAR
    for q in (1, -1):                                                                                        # each ear moves as one piece with the skin round its root
        i = E & (np.sign(_R[:, 0]) == q); root = i & (_ROOT < .015); D[i] = D[root].mean(0)
    X = X + D
    # a longer lower face (David: Snapchat's chin comes further down): below the eyes the face is drawn out downwards, most at the chin and little
    # towards the angle of the jaw, so the jaw line slopes up to the ear; and the whole head stands a little higher on a longer neck, so the chin keeps clear of the collars
    z = X[:, 2]; front = ss(.025, -.045, _ry) * ~EAR; X[:, 2] -= SKULL["chin"] * np.maximum(1.465 - z, 0) * front * ss(1.300, 1.335, z + .5 * np.maximum(-_ry - .06, 0))
    X[:, 2] += SKULL["lift"] * ss(1.288, 1.345, _rz)
    w = lap(_SUB[:, None] * [0, 1, .6], E0, ss(1.25, 1.30, _rz), 6); X[:, 1] += SKULL["throat"] * w[:, 1]; X[:, 2] += SKULL["throat"] * w[:, 2]     # tighter and higher under the chin, so the jaw meets the neck at an angle
    a = np.radians(SKULL["ear"]); c, s_ = np.cos(a), np.sin(a)
    for q in (1, -1):
        i = np.where(E & (np.sign(_R[:, 0]) == q))[0]; p = X[i]; h = p[np.argmin(p[:, 1])]; w = ss(.009, .030, _ROOT[i])[:, None]
        dx, dy = (p[:, 0] - h[0]) * q, p[:, 1] - h[1]; nx, ny = dx * c + dy * s_, -dx * s_ + dy * c
        t = np.c_[h[0] + q * nx, h[1] + ny, p[:, 2]]; t[:, 0] += q * SKULL["earout"]; X[i] = p + (t - p) * w
    for q in (1, -1):
        i = np.where(E & (np.sign(_R[:, 0]) == q))[0]; p = X[i] * [q, 1, 1]; f = (p - p.mean(0)) @ np.c_[EARBACK, [0, 0, 1.]] * 1e3 + EARMID; d = np.c_[earline(f) - f, earlean(f, ss(.010, .026, _ROOT[i]))] * ss(.004, .016, _ROOT[i])[:, None] * 1e-3
        X[i] = (p + d[:, :1] * EARBACK + d[:, 1:2] * [0, 0, 1.] + d[:, 2:] * EAROUT) * [q, 1, 1]
    return chinbreak(lap(X, E0, _BEHIND, 16)) + taut()                                                       # no edge where the skin behind the ear meets the head
OPEN, SUNK = .22, 5.5
def earlean(p, open=1.):
    """how far (mm) the ear stands out more above and less below, so that seen from the front it narrows down to the lobe, and OPEN of the way back: turned towards the front (David 2026-12-30, his ten faces: each ear shows about a tenth of the head's width). open = less near the root, so that the skin behind the ear stays where it is and the arms of glasses have room. SUNK = the whole ear sits this much further in, so that from the front the cheek hides its inner part (David 2026-12-30)"""
    return (np.interp(p[:, 1], [-45, -25, 0, 25, 45], [-7, -5, 0, 5, 6]) * np.clip((p[:, 0] + 22) / 50, 0, 1) + open * (OPEN * np.clip(p[:, 0] + 22, 0, None) - SUNK * ss(-22, 2, p[:, 0])))[:, None]
EAROUT = unit(np.array([.98318, .18264, 0.])); EARBACK = np.array([-EAROUT[1], EAROUT[0], 0]); EARMID = np.array([8.03, -1.43])      # the way the ear faces, backwards along it, and the middle of its points in the millimetres of ears.py
def earline(p):
    """the outline of a real ear, wide above and narrow below (David 2026-12-30: not round, with a lobe): p = millimetres backwards and up in the ear's own plane, moved to where they belong.
    The front stays at the cheek. The upper back goes out, the lower back comes in towards the lobe, and the lobe hangs a little lower. The top is drawn up, most towards the back, after the line David drew on the picture"""
    a, b = p[:, 0], p[:, 1]; up = [-52, -42, -33, -23.5, -14, -4, 11, 26, 36, 46]; back = np.interp(b, up, [4, 12, 23, 29, 31.5, 33, 33.5, 30, 24, 8]); out = np.interp(b, up, [-5, -5.5, -10.5, -10, -4.5, 2, 6.5, 9, 10.5, 10])
    return np.c_[a + out * np.clip((a + 22) / (back + 22), 0, 1.15), b - 6 * ss(-14, -44, b) + 11.5 * ss(4, 44, b) * (.78 + .32 * np.clip(a / 25, -.5, 1))]
BREAK = dict(dent=.0095, pad=.0045, down=.0040, tuck=.0090)
def chinbreak(X, dent=None, pad=None, down=None, tuck=None):
    """the soft break between the cheek and the chin (David 2026-12-23, from a Snapchat girl): seen at an angle the cheek comes down and in, the outline turns a little
    below the corner of the mouth, and the chin goes on as a form of its own. dent = how far the skin there goes in (along its normal), pad = the chin's own round front out, down = the chin a little longer,
    tuck = the soft skin under the jaw, between the chin and the throat, drawn up and in, so it does not hang there like a swelling (David) and the edge of the jaw shows"""
    b = BREAK; dent, pad, down, tuck = (b[k] if v is None else v for k, v in (("dent", dent), ("pad", pad), ("down", down), ("tuck", tuck)))
    z = V0[:, 2]; front = ss(-.03, -.075, V0[:, 1]) * ~EAR * ~INMOUTH; n = normals(X, quads2tris(X, Q))
    a, e = np.array([.036, 1.372]), np.array([.054, 1.344]); t = np.clip(((np.c_[X0, z] - a) @ (e - a)) / ((e - a) @ (e - a)), 0, 1)                  # a line from under the corner of the mouth down and out to the jaw
    g = np.exp(-(np.linalg.norm(np.c_[X0, z] - (a + t[:, None] * (e - a)), axis=1) / .0080) ** 2) * np.sin(np.pi * (.15 + .7 * t)) * front              # where the cheek turns into the chin
    c = np.exp(-((z - 1.345) / .0110) ** 2 - (X0 / .0210) ** 2) * front                                           # the chin's own round front
    D = n * (pad * c - dent * g)[:, None]; D[:, 2] -= down * ss(1.364, 1.338, z) * fall(X0, .022, .050) * front
    u = ss(-.25, -.65, n[:, 2]) * ss(-.02, -.07, V0[:, 1]) * ss(1.300, 1.318, z) * ss(1.352, 1.338, z) * fall(X0, .055, .080) * ~EAR; D[:, 2] += tuck * u; D[:, 1] += tuck * .5 * u
    lips = ss(1.360, 1.368, z) * ss(1.402, 1.394, z) * fall(X0, .032, .044); return X + lap(D, E0, ~INMOUTH * (1 - lips) * .7, 6) * ss(1.300, 1.322, z + .4 * np.maximum(-V0[:, 1] - .03, 0))[:, None]
TAUT = dict(edge=(-14., -5.), corner=(1.3535, 1.3600), low=1.310, slim=.0020, sharp=2.6); _TAUT = []
def taut():
    """the neck and the skin under the chin drawn tight (David 2026-12-27: a straight, even line there and no swelling). In every plane out from the middle of the neck the skin went from the jaw to the neck in one
    slack bend that hung lower towards the throat. Here it goes straight in from the edge of the jaw, turns in a small bend and goes straight down. edge = where that begins, in degrees seen from the middle of the head,
    corner = how high the bend lies (m), both as (at the chin, under the ear); slim = how much narrower the neck is (m); sharp = how tight the bend is.
    It is worked out once, on the head that all faces come from, so faces, chins and jaws keep what is their own"""
    if _TAUT: return _TAUT[0]
    from geom import Rays
    _TAUT.append(0.); X = headscale(onbody(smile(G, 1.3))); O = np.array([0, .045, 1.392]); d = X - O; r = np.hypot(d[:, 0], d[:, 1]); a = np.degrees(np.arctan2(np.abs(d[:, 0]), -d[:, 1])); f = np.degrees(np.arctan2(d[:, 2], r))
    tri = quads2tris(X, Q); tri = tri[(~EAR & ~INMOUTH)[tri].all(1)]; ray = Rays((X, tri)); A = np.arange(0, 131, 5.); n = 60; far = np.zeros((len(A), n + 1)); way = np.zeros((len(A), n + 1, 2)); F = np.zeros((len(A), n + 1))
    for i, q in enumerate(A):
        k = float(ss(15, 85, q)); h = np.radians(q); aim = lambda t: np.c_[np.cos(t) * np.sin(h), -np.cos(t) * np.cos(h), np.sin(t)]; first = TAUT["edge"][0] * (1 - k) + TAUT["edge"][1] * k
        t = np.radians(np.linspace(first, -75, 300)); low = np.degrees(t[np.argmax(ray.dist(O + aim(t) * 0., aim(t), .30) * np.sin(t) < TAUT["low"] - O[2])])      # down to where the neck is only neck
        F[i] = np.linspace(first, low, n + 1); t = np.radians(F[i]); l = ray.dist(O + aim(t) * 0., aim(t), .30); P = np.c_[l * np.cos(t), l * np.sin(t)]; C, B = P[0], P[-1]; E = np.array([B[0] - TAUT["slim"], TAUT["corner"][0] * (1 - k) + TAUT["corner"][1] * k - O[2]])
        w = np.linspace(0, 1, 400)[:, None]; b = ((1 - w) ** 2 * C + 2 * w * (1 - w) * TAUT["sharp"] * E + w ** 2 * B) / ((1 - w) ** 2 + 2 * w * (1 - w) * TAUT["sharp"] + w ** 2)
        along = lambda p: np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; g, m = along(P), along(b); way[i] = np.c_[[np.interp(g / g[-1] * m[-1], m, b[:, j]) for j in (0, 1)]].T - P; far[i] = l
    i = np.clip(a / 5, 0, len(A) - 1.001); i0 = i.astype(int); x = i - i0; M = np.zeros((len(X), 2)); L = np.zeros(len(X)); inside = np.zeros(len(X))
    for j, w in ((i0, 1 - x), (i0 + 1, x)):
        u = (f - F[j, 0]) / (F[j, -1] - F[j, 0]) * n; v = np.clip(u, 0, n - 1e-3); k = v.astype(int); y = v - k; M += (w * ((u > 0) & (u < n)))[:, None] * (way[j, k] * (1 - y)[:, None] + way[j, k + 1] * y[:, None]); L += w * (far[j, k] * (1 - y) + far[j, k + 1] * y)
    M *= (ss(125, 95, a) * ~EAR * ~INMOUTH * (np.abs(np.linalg.norm(d, axis=1) - L) < .012))[:, None]
    D = np.c_[d[:, :2] / np.maximum(r, 1e-6)[:, None] * M[:, :1], M[:, 1]]; _TAUT[0] = lap(even_(D), E0, .5 * ~INMOUTH, 3) * ss(1.288, 1.300, X[:, 2])[:, None]
    _TAUT[0][:, 1] += .028 * INMOUTH * ss(-.045, -.012, X[:, 1]) * ss(1.366, 1.350, X[:, 2]); return _TAUT[0]                      # the back of the mouth lies behind the skin of the neck
def unscale(p): return (np.asarray(p, float) - NECK) / HS + NECK
def onbody(X): X = K * (1 - JOIN[:, None]) + X * JOIN[:, None]; near = fall(np.abs(_zw - 1.335 - .05 * ss(-.03, .05, V0[:, 1])), .02, .06) * (V0[:, 2] > 1.25) * ~EAR * ~(INMOUTH); return lap(X, E0, near * .6 * (_front < .06), 10)

# ---------- the shapes of the face (the eyes are made in eyes.py) ----------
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
