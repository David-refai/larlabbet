"""The folds of the ear. The base mesh has only a bowl with a thick, smooth rim, so the front of the ear is laid out flat and given a relief of its own, drawn here by hand from how
an ear is built: a rolled rim, a groove inside it, the inner ridge that forks at the top, the bowl, the two small flaps at the ear canal and a soft lobe.
The outline (wide above, narrow below, with a lobe) is made in face.py (`earline`, `earlean`), for every head; the numbers here are from before it and are moved along with it."""
from geom import *
from scipy.interpolate import RBFInterpolator, CubicSpline
from face import EAROUT as OUTWARD, EARBACK as BACK, earline, earlean
AT = np.array([.158, .042, 1.472])                       # the middle of the bowl
UP = np.array([0, 0, 1.])
# points of the relief in mm: backwards, up, out from the ear's plane
LINES = dict(
    rim=[(-17, 26, -4), (-12.5, 35, 3), (-3, 39.5, 9.5), (8, 38.5, 16), (18, 32, 22), (25, 21.5, 26), (28.3, 8, 27), (28, -6, 24.5), (24.5, -18.5, 18), (18.5, -29, 10.5), (11, -37, 3.5)],
    groove=[(-9, 29, -8), (-2, 32.5, -2), (7, 31.5, 4), (14.5, 25, 8), (20, 15, 11), (21.5, 3, 11), (20.5, -9, 8.5), (16.5, -20, 4.5), (11, -28, 3)],
    ridge=[(8, -23, 4), (12, -14, 13.5), (14, -3, 18), (13, 7, 18.5), (10, 15, 16.5), (7.5, 21, 14.5), (4, 25.5, 11.5)], fork=[(9.5, 8.5, 15.5), (3.5, 10.5, 9), (-3.5, 14, 1.5), (-10, 18.5, -6)],
    root=[(-15, 18, -9), (-13.5, 11.5, -11), (-10.5, 6.5, -13.5)], flap=[(-14, 0, -13), (-12.5, -5.5, -7), (-11, -11, -9.5)])
SPOTS = [(3, 17.5, 2), (-1, 21, -6), (-6, 24, -10), (3.5, 3, -12), (-4, 7, -16), (5.5, -9, -12), (-0.5, -3, -18), (-6.5, -5, -20.5), (-1, -14.5, -15.5),
         (-5, -18, -16), (1, -22.5, -2.5), (5, -24.5, 1), (-1, -29, -7.5), (0, -36, -2.5), (-7, -36, -3.5), (7, -36, -1), (-13, -30, -9), (-9, -27, -10), (0, -41, -6), (-12, -39, -8)]          # the hollow in the fork, the bowl, the canal, the notch, the lobe
SOFT = 3.
FRONT = [(-21, 33), (-22, 14), (-21, 0), (-22, -14), (-26, -22), (-26, -36)]                                  # where the ear ends towards the face
def flat(P): q = (P - AT) * 1e3; return np.c_[q @ BACK, q @ UP, q @ OUTWARD]
def outline(e):
    """what the ear covers seen straight from outside, as a polygon"""
    a = np.radians(np.arange(-100, 131, 4.)); c = np.array([0, -2.]); p = e - c; w = np.arctan2(p[:, 1], p[:, 0]); r = np.hypot(*p.T)
    return np.array([c + np.array([np.cos(t), np.sin(t)]) * r[np.abs(w - t) < .10].max() for t in a] + FRONT)
def within(p, poly):
    """which points lie inside a polygon"""
    a, b = poly, np.roll(poly, -1, 0); x, y = p[:, :1], p[:, 1:]; c = (a[:, 1] > y) != (b[:, 1] > y); d = np.where(b[:, 1] == a[:, 1], 1e-9, b[:, 1] - a[:, 1]); return (c & (x < (b[:, 0] - a[:, 0]) * (y - a[:, 1]) / d + a[:, 0])).sum(1) % 2 == 1
def along(p):
    """a point for every millimetre along a line through p"""
    p = np.array(p, float)
    if len(p) < 2: return p
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p[:, :2], axis=0), axis=1))]; u = np.linspace(0, s[-1], int(s[-1]) + 2); return CubicSpline(s, p)(u) if len(p) > 2 else np.c_[[np.interp(u, s, p[:, k]) for k in range(3)]].T
def sides(t): return np.sort(np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]], 1)
def border(t): k, c = np.unique(sides(t), axis=0, return_counts=True); return k[c == 1]
def filled(tri, all_):
    """the largest piece of tri, with the holes in it filled from all_"""
    n = all_.max() + 1; piece = lambda t: connected_components(adj(n, sides(t)))[1][t[:, 0]]; a = piece(tri); tri = tri[a == np.bincount(a).argmax()]
    have = {tuple(x) for x in np.sort(tri, 1).tolist()}; rest = all_[[tuple(x) not in have for x in np.sort(all_, 1).tolist()]]; edge = {tuple(x) for x in border(tri).tolist()}; a = piece(rest)
    return np.concatenate([tri] + [rest[a == k] for k in np.unique(a) if all(tuple(x) in edge for x in border(rest[a == k]).tolist())])
def folds(P, T, ear):
    """P with the folds pressed into the front of both ears. ear = one yes or no for each point"""
    P = P.copy(); E = edges_of(T)
    for q in (1, -1):
        m = np.array([q, 1, 1.]); R = P * m; T_ = T[:, ::q]; f = flat(R); i = ear & (R[:, 0] > 0); t = T_[i[T_].all(1)]; s = np.where(i)[0]
        vis = np.zeros(len(P), bool); vis[s[Rays((R, T_)).dist(R[s] + OUTWARD * .0005, np.tile(OUTWARD, (len(s), 1)), .1) > .09]] = True; vis &= normals(R, T_) @ OUTWARD > .1
        front = vis & (f[:, 2] > -34); front &= within(f[:, :2], outline(f[front & (f[:, 0] > -16) & (f[:, 2] > -20), :2])); tri = filled(t[front[t].all(1)], t)
        # the front laid out flat: its edge stays, and the points inside are spread evenly
        u, idx = np.unique(tri, return_inverse=True); idx = idx.reshape(-1, 3); edge = np.isin(u, border(tri)); A = adj(len(u), edges_of(idx)); D = (diags(np.asarray(A.sum(1)).ravel()) - A).tocsr(); a, b = np.where(~edge)[0], np.where(edge)[0]
        w = f[u]; e = np.searchsorted(u, border(tri)); M = adj(len(u), e) * .5
        for k in range(60): w[b] += (.6, -.62)[k % 2] * ((M @ w)[b] - w[b])                                     # the edge runs in steps from one row of points to the next: drawn out to an even curve
        xy = w[:, :2].copy(); xy[a] = spsolve(D[a][:, a].tocsc(), -(D[a][:, b] @ xy[b])); h = w[:, 2]
        C = np.r_[np.concatenate([along(v) for v in LINES.values()]), SPOTS]; C = np.c_[earline(C[:, :2]), C[:, 2:] + earlean(C)]; rim = np.c_[xy[b], h[b]]; C = np.r_[C[cKDTree(rim[:, :2]).query(C[:, :2])[0] > 3.], rim]; C = C[np.unique(np.round(C[:, :2], 1), axis=0, return_index=True)[1]]
        z = RBFInterpolator(C[:, :2], C[:, 2], kernel="thin_plate_spline", smoothing=SOFT)(xy); z[b] = h[b]; P[u] = (AT + (xy[:, :1] * BACK + xy[:, 1:] * UP + z[:, None] * OUTWARD) * 1e-3) * m
        near = np.zeros(len(P)); near[u[b]] = 1; A = adj(len(P), E)
        for k in (1., 1., .8, .5, .25): near = np.where(near == 0, k * (A @ near > 0), near)
        M = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1e-9)) @ A; near[u] = np.maximum(near[u], .3); near = (near * i)[:, None]
        for k in range(47): P += (.6, -.59)[k % 2 if k < 42 else 0] * near * (M @ P - P)                                          # and no line shows where the new front meets the old back; it doesn't shrink
    return P
def evened(P, N, a, s=.0022):
    """a, with each point given the mean of what lies within a few millimetres on the same side of the ear: the points of the bowl lie much closer than the others"""
    e = cKDTree(P).query_pairs(2.2 * s, output_type="ndarray"); w = np.exp(-((P[e[:, 0]] - P[e[:, 1]]) ** 2).sum(1) / (2 * s * s)) * np.maximum((N[e[:, 0]] * N[e[:, 1]]).sum(1), 0); n = len(P)
    M = coo_matrix((np.r_[w, w], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr() + diags(np.ones(n)); return (M @ a) / np.asarray(M.sum(1)).ravel()
