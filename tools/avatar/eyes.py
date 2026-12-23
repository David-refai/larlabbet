"""The kinds of eyes. Each is drawn from the front as a few curves: the edge of the upper and the lower lid and the fold above (EYES).
They are laid on a round eyeball, first the lids, then the fold, and the skin further out follows softly. So a kind of eye looks the same on every face."""
from face import *
from scipy.interpolate import splprep, splev

# ---------- which points lie where: 36 columns round the left eye, each a row of rings from inside the lid (0) over its edge (2 = against the eyeball, 4 = outer edge) out over the skin (5..12) ----------
def lidloop(ring=0):
    """a ring round the left eye in order: from the outer corner over the top to the inner corner and back below; 0 = the lid's outer edge, 2 = the edge against the eyeball"""
    i = np.where((RING == ring) & (V0[:, 0] > 0))[0]; a = np.arctan2(V0[i, 2] - EYE0[2], V0[i, 0] - .0525); a = np.where(a < -.06, a + 2 * np.pi, a); return i[np.argsort(a)]
def _around():
    """how many steps each point of the skin is from the lid's outer edge"""
    r = np.where(LIDEDGE, 0, 99); A = adj(N0, E0)
    for k in range(1, 15): r = np.where((r == 99) & ~RIM & ~SOCKET & (np.asarray(A @ (r == k - 1).astype(float)).ravel() > 0), k, r)
    return r
AROUND = _around(); LEFT = V0[:, 0] > 0
def _columns():
    A = adj(N0, E0); C = {2: lidloop(2)}
    def step(src, m): return np.array([next(u for u in A.indices[A.indptr[v]:A.indptr[v + 1]] if m[u]) for v in src])
    for k, frm, m in [(1, 2, RING == 3), (0, 1, RING == 4), (3, 2, RING == 1), (4, 3, RING == 0)] + [(4 + j, 3 + j, (AROUND == j) & LEFT) for j in range(1, 5)]: C[k] = step(C[frm], m)
    return np.array([C[k] for k in range(9)])
COL = _columns(); OUT, INN = 34, 16                                                                          # the columns at the outer and the inner corner
TOP, LOW = np.r_[34, 35, 0:17], np.arange(16, 35)                                                            # over the top from the outer corner to the inner one, and back below

# ---------- the ten kinds, measured in steps of 1.1 mm from the middle of the iris: outwards, up ----------
_p = lambda s: np.array([[float(q) for q in w.split(",")] for w in s.split()])
EYES = [
    dict(line=4., tip=(44, 3.5), iris=16,   up="33.5,0 28,6.5 23,10 18,12 13,13.5 8,14 3,14 -2,13.5 -7,12 -12,9.5 -17,5 -22,-1.5 -26,-8 -29.5,-14", low="33.5,0 30,-5.5 25,-10.5 18,-14.5 11,-16.5 3,-16.8 -4,-16.3 -12,-15.2 -20,-14.3 -29.5,-14",
         fold="37.5,10.5 33,15 28,18.5 23,21 18,22.3 8,23 1,22.5 -5,21 -12,17.8 -18,12.5 -22,7.5"),
    dict(line=4.5, tip=(42, 3), iris=18,   up="34,.5 32.5,7.5 30,12 25,18 20,21.5 15,23.3 10,24 5,24.2 0,23.5 -5,21.7 -10,18.5 -15,13 -20,4.5 -23,-2.5 -25.5,-9.5 -26,-13.5", low="34,.5 33,-5.5 30,-11.5 25,-17.5 20,-21 15,-23 10,-24.2 3,-24.5 -3,-24 -10,-22.5 -17,-20 -23,-17 -26,-13.5",
         fold="38,14.5 33,23 27,28.5 20,31.8 13,33.2 5,33.3 -2,32 -10,28.5 -17,22 -22,14.5"),
    dict(line=2.4, tip=(37, 2.7), iris=14.3, up="30,.2 26,3.2 21,5.7 16,7.5 11,8.2 4,8.4 -3,7.2 -9,4.7 -14,1.2 -18,-3.3 -21,-7.8 -24.5,-13.6", low="30,.2 26,-4.3 21,-7.8 14,-11.1 7,-13 -1,-13.3 -9,-13.3 -17,-13.6 -24.5,-13.6", crease=0),
    dict(line=2.5, tip=(41, -4.5), heavy=.0052, bag=.2, skin=((8, 21, 28, 10, .0045), (4, 38, 38, 7, -.0030)), iris=15.3, up="30.5,-2 26,2 20,5.5 15,7.5 10,9 3,9.5 -4,9 -10,7.2 -15,4.5 -20,0 -24,-4.5 -29,-11.5", low="30.5,-2 27,-7.5 22,-11.5 16,-14.5 8,-16.3 0,-16.5 -8,-15.2 -16,-13.5 -22,-12.8 -29,-11.5",
         fold="36,-1.5 31,1.8 26,4.6 20,7.8 14,9.9 8,10.8 1,11.2 -7,11.2 -12,10 -17,7.2 -22,3 -26,-2.5"),
    dict(line=5., tip=(48, 16.5), iris=16.3, up="33.5,3.7 31,6.7 26,10.2 21,12.2 15,13.4 9,13.7 2,13.4 -5,11.7 -11,8.2 -16,4.2 -21,-2.8 -25,-10.3 -28.5,-18.3", low="33.5,3.7 32.5,-2.3 30,-7.8 26,-12.3 21,-15.6 14,-18 7,-18.8 -1,-18.9 -11,-18.1 -21,-18 -28.5,-18.3",
         fold="38,14 34,17.2 29,20.2 24,22 17,23.5 9,23.9 2,22.7 -6,19.7 -13,14.7 -19,8.7 -23,2.7"),
    dict(line=4., tip=(41.7, -2.7), bag=.15, iris=16.2, up="32.2,-3 28.7,1.3 23.7,5.5 18.7,8.6 13.7,10.8 8.7,11.8 1.7,12.3 -5.3,11.6 -11.3,9.3 -16.3,5.8 -21.3,-.2 -25.3,-6.7 -28.6,-13.7", low="32.2,-3 29.7,-8.2 25.7,-12.7 20.7,-16.2 13.7,-18.9 6.7,-19.8 -1.3,-19.5 -11.3,-17.4 -19.3,-15.5 -28.6,-13.7",
         fold="37.7,6.8 33.7,10.8 28.7,14.8 23.7,17.8 18.7,19.8 8.7,22.3 -1.3,23.6 -7.3,23.8 -13.3,21.8 -19.3,16.8 -24.3,9.8"),
    dict(line=2.6, tip=(36, -2.2), heavy=.0050, bag=.25, back=.0045, skin=((0, 0, 44, 30, -.0055), (4, 48, 40, 12, .0060)), iris=14.7, up="30.5,-2.7 26.5,1.8 22.5,4.8 17.5,7.5 12.5,9.1 7.5,10 1.5,10.3 -4.5,9.6 -9.5,8 -14.5,4.8 -19.5,.3 -23.5,-4.2 -30.5,-10", low="30.5,-2.7 27.5,-7.2 22.5,-11.4 17.5,-14.2 11.5,-16.3 4.5,-17.2 -2.5,-16.7 -9.5,-15 -17.5,-12.5 -24.5,-11.3 -30.5,-10",
         fold="34.5,7.8 30.5,12.3 25.5,16.1 20.5,18.5 14.5,20 7.5,20.5 -2.5,20.3 -10.5,18.8 -15.5,15.3 -20.5,9.8 -25.5,1.8"),
    dict(line=2.2, tip=(41, 3), iris=14.2, up="29.8,-.2 25.3,2 20.3,3.7 15.3,4.8 10.3,5.3 3.3,5.4 -3.7,4.3 -9.7,2.2 -14.7,-.7 -19.7,-4.7 -23.7,-9.3 -27.4,-14.3", low="29.8,-.2 25.3,-5 20.3,-8.3 14.3,-10.5 8.3,-11.3 -1.7,-11.7 -9.7,-11.7 -17.7,-12.2 -22.7,-13 -27.4,-14.3", crease=0),
    dict(line=2.4, tip=(39, -3.2), heavy=.0030, full=.0014, bag=.2, iris=16.2, up="34.5,-4.5 28,-2.5 21,-1.2 13,-.2 3,.5 -7,.2 -14,-.5 -20,-2.2 -25,-5.2 -29.5,-10", low="34.5,-4.5 31,-9.2 26,-13.7 20,-16.9 13,-19.2 5,-19.9 -4,-19.2 -12,-17.2 -20,-14.4 -29.5,-10",
         fold="34,5.8 30,13.8 25,20.3 19,24.8 12,26.6 5,27.1 -2,26.2 -9,23.3 -16,17.3 -22,9.8 -28,-.2"),
    dict(line=6., tip=(48, 7), iris=19.5, up="37,-1.5 35.5,5 32.5,11 27.5,17.5 22.5,22.3 15.5,26 8.5,27.2 2.5,27 -4.5,25 -11.5,20.7 -17.5,13 -22.5,3 -26,-7 -27,-14", low="37,-1.5 35.5,-9 32.5,-15 27.5,-21 20.5,-25.5 13.5,-27.7 5.5,-28.5 -2.5,-27.8 -11.5,-25.2 -19.5,-21.5 -25.5,-17.5 -27,-14",
         fold="42,14 37.5,22 32.5,29 26.5,34 19.5,37 12.5,38.3 5.5,38.5 -1.5,37 -9.5,33.3 -16.5,27 -21.5,20 -26.5,9"),
    # new kinds (2026-12-23), last so that saved looks keep their eyes: small, small round, smiling, fox (upturned without a fold), prominent
    dict(line=3.2, tip=(33, 2.6), iris=14.2, up="25.3,-.3 21.2,4.6 17.5,7.1 13.8,8.6 10.1,9.7 6.4,10.1 2.7,10.1 -1,9.7 -4.7,8.6 -8.4,6.8 -12.1,3.4 -15.8,-1.4 -18.7,-6.2 -21.3,-10.6", low="25.3,-.3 22.7,-4.3 19,-8 13.8,-11 8.7,-12.5 2.7,-12.7 -2.4,-12.3 -8.4,-11.5 -14.3,-10.8 -21.3,-10.6",
         fold="28.3,8 24.9,11.3 21.2,13.9 17.5,15.8 13.8,16.7 6.4,17.3 1.3,16.9 -3.2,15.8 -8.4,13.4 -12.8,9.5 -15.8,5.8"),
    dict(line=3.6, tip=(32, 3.5), iris=15, up="25,-.5 21.2,7.1 17.3,10.6 13.5,13 9.7,14.4 5.8,15 2,14.8 -1.8,13.7 -5.7,11.9 -9.5,9.2 -13.3,5.6 -17.2,.8 -21,-8", low="25,-.5 21.2,-7.7 17.3,-12.2 13.5,-15.7 9.7,-18.4 5.8,-20.2 2,-21.2 -1.8,-21.5 -5.7,-20.9 -9.5,-19.5 -13.3,-17.2 -17.2,-14 -21,-8",
         fold="29,6.5 24.9,12.7 20.8,15.5 16.8,17.3 12.7,18.4 8.6,18.9 4.5,18.8 .4,18 -3.7,16.6 -7.8,14.6 -11.8,11.8"),
    dict(line=4., tip=(43, 5), bag=.3, skin=((2, -21, 28, 9, .0040),), iris=16, up="33.5,1.5 28,7.6 23,11 18,13 13,14.2 8,14.6 3,14.4 -2,13.6 -7,12 -12,9.4 -17,5 -22,-1 -26,-7.5 -29.5,-13.9", low="33.5,1.5 29,-1.8 23,-3.8 16,-5 9,-5.4 2,-5.6 -5,-6.2 -12,-7.6 -18,-9.4 -24,-11.6 -29.5,-13.9",
         fold="37.5,9.5 33,14 28,17.5 23,20 18,21.3 8,22 1,21.5 -5,20 -12,16.8 -18,11.5 -22,6.5"),
    dict(line=3.8, tip=(48, 17), iris=15, up="36,7 31,11.5 25,14 19,15 13,15 7,14 1,12.3 -5,9.8 -11,6.5 -17,2.3 -22.5,-3.5 -28,-13", low="36,7 30.7,1.3 25.3,-2.9 20,-6.5 14.7,-9.5 9.3,-12.1 4,-14 -1.3,-15.4 -6.7,-16.2 -12,-16.5 -17.3,-16.2 -22.7,-15.3 -28,-13", crease=0),
    dict(line=4.2, tip=(41, 3.5), back=-.0050, iris=17, up="33,.5 28,8.1 23,11.3 18,13.2 13,14.2 8,14.4 3,13.8 -2,12.3 -7,10.1 -12,7 -17,2.9 -22,-2.3 -27,-12", low="33,.5 28,-6.8 23,-11.4 18,-15.2 13,-18.1 8,-20.3 3,-21.8 -2,-22.4 -7,-22.3 -12,-21.4 -17,-19.8 -22,-17.2 -27,-12",
         fold="37,6.5 31.9,12.8 26.8,15.5 21.8,17.1 16.7,18 11.6,18.2 6.5,17.8 1.4,16.6 -3.7,14.8 -8.8,12.4 -13.8,9.1"),
]
U = .0011; IRIS = 1.14                                                                                       # one step in metres, and how much larger than measured the iris is
EYEC, EYER = np.array([.0645, -.0745, 1.4965]), .0500                                                        # the middle and the radius of the eyeball; the lids lie on it
LEAN = np.array([.22, -.14])                                                                                 # the eyeball leans back towards the temple, and forward at the top, as the face does there
def ball(k): return EYEC + np.array([0, EYES[k].get("r", EYER) - EYER, 0]) + np.array([0, EYES[k].get("back", 0), 0]), EYES[k].get("r", EYER)
def tob(P, k):
    """places in the head (left half) -> places round a ball with the radius 1, where every eyeball is the same"""
    c, r = ball(k); q = (P - c) / r; q[..., 1] -= q[..., 0] * LEAN[0] + q[..., 2] * LEAN[1]; return q
def fromb(q, k): c, r = ball(k); q = np.array(q, float); q[..., 1] += q[..., 0] * LEAN[0] + q[..., 2] * LEAN[1]; return q * r + c
def onto(x, z, g, k):
    """the place g metres outside the eyeball that lies at (x, z) seen from the front; past its side it goes straight on backwards"""
    r = ball(k)[1]; R = 1 + np.asarray(g) / r; u, w = x / r, z / r; d = np.maximum(np.hypot(u, w), 1e-9); e = np.minimum(d, .84 * R); y = -np.sqrt(R * R - e * e) + (d - e) * e / np.sqrt(R * R - e * e); return fromb(np.stack([u, y, w], -1), k)
def smooth(pts, t):
    """a calm curve through the measured points, at the parts t of its length"""
    p = _p(pts); w = np.ones(len(p)); w[[0, -1]] = 30; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; tck, _ = splprep(p.T, u=s / s[-1], w=w, s=len(p) * .10); q = np.array(splev(np.linspace(0, 1, 400), tck)).T; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; return np.stack([np.interp(t, s / s[-1], q[:, j]) for j in (0, 1)], -1)
_X = headscale(onbody(cheeks(girl()))); _E = _X[COL][:, :, [0, 2]]                                           # the girl's own lids tell how the columns are spread round the eye
def _spread(i): s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(_E[2, i], axis=0), axis=1))]; return .5 * s / s[-1] + .5 * np.linspace(0, 1, len(i))
def _ringed(a, n=1):
    for _ in range(n): a = .25 * np.roll(a, 1, 0) + .5 * a + .25 * np.roll(a, -1, 0)
    return a
AWAY = _ringed(unit(_E[8] - _E[2]), 2); AWAY = unit(AWAY)                                                      # the way each column goes from the eye, seen from the front
def rails(k, shut=0.):
    """where the points of the lids go, seen from the front, in steps: (9 rings, 36 columns, 2), and how strong the fold is in each column"""
    e = EYES[k]; p = np.zeros((36, 2)); p[TOP] = smooth(e["up"], _spread(TOP)); lo = smooth(e["low"], 1 - _spread(LOW)); p[LOW[1:-1]] = lo[1:-1]; c = e.get("crease", 1.); s = np.full(36, np.nan)
    if "fold" in e:                                                                                      # the fold: how far out along its column each point meets it
        f = smooth(e["fold"], np.linspace(0, 1, 200))
        for i in TOP[1:-1]:
            d = f - p[i]; a = d @ AWAY[i]; b = d[:, 0] * AWAY[i][1] - d[:, 1] * AWAY[i][0]; h = np.where((b[:-1] * b[1:] <= 0) & (a[:-1] > 0))[0]
            if len(h): j = h[0]; w = b[j] / (b[j] - b[j + 1] + 1e-12); s[i] = a[j] + (a[j + 1] - a[j]) * w
    else: s[TOP[2:-2]] = 10
    s[OUT], s[INN] = e.get("ends", (7, 5)); t = np.linspace(0, 1, 19); v = s[TOP]; ok = ~np.isnan(v); s[TOP] = np.interp(t, t[ok], v[ok]); s[LOW[1:-1]] = np.interp(t, [0, .25, .75, 1], [s[INN], 9, 10, s[OUT]])[1:-1]; s = _ringed(s, 1)
    up = np.zeros(36); up[TOP] = ss(0, .22, t) * ss(1, .80, t); low = np.zeros(36); low[LOW] = ss(0, .25, t) * ss(1, .75, t)
    fold = p + AWAY * s[:, None]; n = AWAY.copy()
    if shut:                                                                                             # the upper lid comes down to the lower one, the fold stays where it was
        o = np.argsort(lo[:, 0]); x = p[TOP, 0]; z = np.interp(x, lo[o, 0], lo[o, 1]) + .6; q = p.copy(); q[TOP, 1] += np.minimum(z - q[TOP, 1], 0) * shut; q[[OUT, INN]] = p[[OUT, INN]]; p = q; fold = fold - up[:, None] * [0, 1.2]; d = fold - p; s0, s = s, np.linalg.norm(d, axis=1); n = d / s[:, None]
    cr = c * up + e.get("bag", 0.) * low; w = np.minimum(1.4, (s0 if shut else s) * .3); q = s0 if shut else s; mid = np.maximum(.52 * q + .3 * w, np.minimum(.8 * q, .9 * e["line"])) + (.14 * (s - s0) if shut else 0)       # a closed lid is stretched above the dark line, not in it
    R = [p + n * 4.5, p + n * 1.6, p, p + n * (.35 * w)[:, None], p + n * w[:, None], p + n * mid[:, None], fold + n * (.5 * cr)[:, None], fold + n * (.7 * cr + 2.6 * (1 - cr))[:, None], fold + n * 6.5]
    return np.array(R), cr, up, low

_dg = np.r_[Q[:, [0, 2]], Q[:, [1, 3]]]; ROUND = diags(np.full(N0, 9 / 16)) + adj(N0, E0) * (3 / 32) + adj(N0, _dg) * (1 / 64)      # where a point of an even net lands when the mesh is refined
def _calm(X, free):
    """the matrix that measures how unevenly a move is spread over the skin (near points count more than far ones)"""
    A = adj(N0, E0).tocoo(); d = np.linalg.norm(X[A.row] - X[A.col], axis=1); W = csr_matrix((1 / np.maximum(d, 5e-4), (A.row, A.col)), shape=(N0, N0)); return diags(1.0 * free) @ (diags(np.ones(N0)) - diags(1 / np.asarray(W.sum(1)).ravel()) @ W)
def eyes(X, k=0, shut=0.):
    """gives a face the eyes of kind k; shut = 1 closes them"""
    X = X.copy(); e = EYES[k]; R, cr, up, low = rails(k, shut); D = np.zeros_like(X); bag = e.get("bag", 0.)
    for x, z, rx, rz, out in e.get("skin", ()): q = (X - EYEC)[:, [0, 2]] / U; X[:, 1] -= out * np.exp(-((q[:, 0] - x) / rx) ** 2 - ((q[:, 1] - z) / rz) ** 2) * LEFT * (X[:, 1] < -.02) * ~SOCKET * ~RIM
    heavy = e.get("heavy", .0022); arc = np.linalg.norm(R[6] - R[5], axis=1) * U; arc = arc ** 2 / (8 * ball(k)[1]) * up * shut                             # a long closed lid is lifted, or its straight pieces would cut into the ball
    g = [-.0075, -.0018, .0004, .0017, .0024, .0028 + e.get("full", 0.) * up + arc, .0032 - .0024 * cr + arc * .6, .0036 + heavy * cr + arc * .3]; hold = [1, 1, 1, 1, 1, up + .35 * low, up + bag * low, up + bag * low]
    hard = np.zeros(N0, bool); T = np.zeros_like(X); w = np.zeros(N0)
    for j in range(8): i = COL[j]; T[i] = onto(R[j][:, 0] * U, R[j][:, 1] * U, g[j], k); w[i] = hold[j]; hard[i] = j < 5
    i = np.where(SOCKET & ~RIM & LEFT)[0]; q = tob(X[i], k); q *= (.80 / np.maximum(np.linalg.norm(q, axis=1), 1e-6))[:, None]; q[:, 1] = np.minimum(q[:, 1], .2); T[i] = fromb(q, k); hard[i] = True       # what lies behind the eyeball stays there
    d = np.hypot(*((X - EYEC)[:, [0, 2]] / [.062, .078]).T); free = LEFT & (AROUND >= 1) & (AROUND <= 10) & (d < 1) & (X[:, 1] < -.01) & ~hard; D[hard] = (T - X)[hard]
    # between the lids and the face the skin is as calm as it can be; further out only the move is calm, and the face keeps its own shape
    L = _calm(X, LEFT & (AROUND <= 11)); M = (L.T @ L).tocsr(); own = L.T @ (fall(AROUND, 3.5, 8)[:, None] * (L @ X)); s = 2. * w ** 2 * free; u, f = np.where(free)[0], np.where(~free)[0]
    D[u] = np.asarray(spsolve((M[u][:, u] + diags(s[u])).tocsc(), s[u][:, None] * (T - X)[u] - M[u][:, f] @ D[f] - own[u])); X = X + D
    for _ in range(4): i = COL[1:8]; m = np.array([np.broadcast_to(h, 36) for h in hold[1:]]); X[i] += (T - ROUND @ X)[i] * .8 * m[..., None]       # the mesh is rounded once more later (Catmull-Clark): the points are set so that the lids end up where they should
    r = np.where(LEFT)[0]; X[TWIN[r]] = X[r] * [-1, 1, 1]; return X
def finish(X, k=0, then=lambda q: q): return eyes(then(headscale(onbody(cheeks(X)))), k)                      # then = one more change of the whole head before the eyes are laid on it
def boyface(): return finish(boy())
def default(): return finish(girl())
def finish_shut(k): return eyes(headscale(onbody(cheeks(girl()))), k, 1.)
def eyeball(k):
    """for the app: the middle and the radius of the eyeball, the radius of the iris, and the opening between the lids seen from the front (outwards, up; in radii)"""
    c, r = ball(k); return dict(c=[round(float(q), 5) for q in (c[0], c[2], -c[1])], r=round(float(r), 5), iris=round(EYES[k]["iris"] * U * IRIS / r, 4), open=np.round(rails(k)[0][2] * U / r, 3).tolist())
