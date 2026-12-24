"""Loose clothes. Each one is cut larger than the body, put on with the arms raised and the legs a little apart, and hangs while the body goes to its place.
That is what makes a garment a layer of its own, with the folds a worn garment has: under the arm, inside the elbow, over the cuff, over the hem, behind the knee and on the shoe.
Each result is kept in cache/ as a net of squares.   python3 tailor.py hoodie jeans ...   (needs the bpy package)"""
import sys
from drape import *
W0 = weights(P0)
JOINT = {n: np.array(h) for n, h, t, p in BONES}
def turn(axis, a):
    """a turn by a radians round an axis"""
    x, y, z = unit(np.asarray(axis, float)); c, s = np.cos(a), np.sin(a); return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s], [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s], [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])
def moves(up=0., out=0., apart=0., bend=0.):
    """how each bone goes when the arms are raised by `up` radians to the sides, the elbows stretched by `out`, the legs `apart` and the knees bent by `bend`: bone -> (turn, shift)"""
    M = {}
    for s, q in ((1, "L"), (-1, "R")):
        sh, el, hip = (JOINT[b + q] for b in ("arm", "fore", "leg")); A = turn([0, -s, 0], up); a = (A, sh - A @ sh); up_, fo = unit(el - sh), unit(JOINT["hand" + q] - el); B = turn(np.cross(fo, up_), out); f = (A @ B, A @ (el - B @ el) + a[1]); L = turn([0, -s, 0], apart) @ turn([1, 0, 0], -.5 * bend); l = (L, hip - L @ hip); kn = JOINT["shin" + q]; K = turn([1, 0, 0], bend); low = (L @ K, L @ (kn - K @ kn) + l[1])
        M["arm" + q] = a
        for b in ("fore", "hand", *FINGERS): M[b + q] = f
        M["leg" + q] = l; M["shin" + q] = M["foot" + q] = low
    return M
STILL = (np.eye(3), np.zeros(3)); STEP0 = {}
def posed(P, W, M): return sum(W[:, IX[n]][:, None] * (P @ M.get(n, STILL)[0].T + M.get(n, STILL)[1]) for n in NAMES if W[:, IX[n]].any())
def unposed(V, W, M):
    """the other way round: from the pose M back to the figure's own"""
    on = [n for n in NAMES if W[:, IX[n]].any()]; A = sum(W[:, IX[n]][:, None, None] * M.get(n, STILL)[0] for n in on); t = sum(W[:, IX[n]][:, None] * M.get(n, STILL)[1] for n in on); return np.linalg.solve(A, (V - t)[..., None])[..., 0]
def carried(P, on, bone, A, B):
    """points that go rigidly with one bone, taken from pose A to pose B"""
    (Ra, ta), (Rb, tb) = A.get(bone, STILL), B.get(bone, STILL); P = P.copy(); P[on] = (P[on] - ta) @ Ra @ Rb.T + tb; return P
class Cut(Cloth):
    """a piece of the body's surface on its way to a garment. home = the place on the body each point belongs to, w = how it goes with the bones, both kept when the net is made finer.
    flat = where each point lies on the garment as it is cut, in the figure's own pose, before it falls into folds: what is sewn or printed is drawn there (clothes.py)"""
    def __init__(s, keep, M, off): Cloth.__init__(s, keep, off); s.home, s.w = P0[s.src], W0[s.src]; s.v = posed(s.v, s.w, M)
    def refine(s, times=1):
        for _ in range(times):
            n = len(s.v); H = np.concatenate([s.q[:, [i, (i + 1) % 4]] for i in range(4)]); key, inv = np.unique(np.sort(H, 1), axis=0, return_inverse=True); S, _, _ = subdivide(n, s.q); inv = inv.reshape(4, -1).T; ne, nf = len(key), len(s.q); f = n + ne + np.arange(nf)
            s.arm = (S @ s.arm.astype(float)) > .5; s.v, s.home, s.w = S @ s.v, S @ s.home, S @ s.w; s.q = np.concatenate([np.c_[s.q[:, i], n + inv[:, i], f, n + inv[:, i - 1]] for i in range(4)])
        return s
BODY = []
def finernet(q, *A):
    """every square becomes four; A = what belongs to the points (places, weights ...)"""
    n = int(q.max()) + 1; H = np.concatenate([q[:, [i, (i + 1) % 4]] for i in range(4)]); key, inv = np.unique(np.sort(H, 1), axis=0, return_inverse=True); S, _, _ = subdivide(n, q); inv = inv.reshape(4, -1).T; f = n + len(key) + np.arange(len(q)); return np.concatenate([np.c_[q[:, i], n + inv[:, i], f, n + inv[:, i - 1]] for i in range(4)]), *[S @ a for a in A]
_SHOES = []
def shoes():
    """both pairs of shoes at once, for trousers that fall down over them"""
    if not _SHOES: from shoes import sneaker, hightop; a, b = sneaker(), hightop(); _SHOES.append((np.r_[a["V"], b["V"]], np.r_[a["T"], b["T"] + len(a["V"])]))
    return _SHOES[0]
_LAST = []
def lasts():
    """the same as one calm shape for each foot that goes just outside both pairs of shoes, their laces and bow too (a lace is thinner than the squares of the cloth and would come through it). Seen from a point in the ankle: the farthest shoe in every direction, evened out"""
    if not _LAST:
        from shoes import sneaker, hightop
        from geom import Rays
        nu, nv = 72, 40; u = np.arange(nu) * 2 * np.pi / nu; e = np.linspace(-.42 * np.pi, .47 * np.pi, nv); U, E = np.meshgrid(u, e, indexing="ij"); d = np.stack([np.sin(U) * np.cos(E), -np.cos(U) * np.cos(E), np.sin(E)], -1).reshape(-1, 3); V, T = [], []; R = []
        o = np.array([.112, .015, .050])
        for p in (sneaker(), hightop()): r = Rays((p["V"], p["T"][(p["V"][p["T"]][..., 0] > 0).all(1)])); h = r.dist(o + d * .5, -d, .5); R.append(np.where(h < .5, .5 - h, 0))
        R = np.max(R, 0).reshape(nu, nv); hit = R > 0
        for s in (1, -1): R = np.maximum(R, .5 * (np.roll(R, s, 0) + R))
        for _ in range(3): R = .5 * R + .25 * (np.roll(R, 1, 0) + np.roll(R, -1, 0)); Q = np.pad(R, ((0, 0), (1, 1)), mode="edge"); R = .5 * R + .25 * (Q[:, 2:] + Q[:, :-2])
        P = o + d * (R.ravel() + .0030)[:, None]; i, j = np.meshgrid(np.arange(nu), np.arange(nv - 1), indexing="ij"); a, b, c_, e_ = (i * nv + j).ravel(), ((i + 1) % nu * nv + j).ravel(), ((i + 1) % nu * nv + j + 1).ravel(), (i * nv + j + 1).ravel(); T = np.r_[np.c_[a, b, c_], np.c_[a, c_, e_]]; T = T[hit.ravel()[T].all(1)]
        f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); T = T if ((P[T].mean(1) - o) * f).sum() > 0 else T[:, ::-1]; _LAST.append((np.r_[P, P * [-1, 1, 1]], np.r_[T, T[:, ::-1] + len(P)]))
    return _LAST[0]
def hang(c, steps, pin, rest, path=None, legs=False, again=0, detail={}, over=None, floor=None, last=False, **kw):
    """lets the cloth fall: steps = the poses from the first one to the figure's own (see moves), path = where the pinned points are in each of them. The options are weave.simulate's.
    over = something else it falls on, as points and triangles that stand still.
    again = that many frames more with a net twice as fine, which gives the small folds (detail = its options). floor = the height of the ground: wide legs that fall outside the shoe come to rest there. last = it falls on lasts() instead of on the shoes themselves"""
    import weave
    if not BODY: q, x = finernet(Q, P0); BODY.append((quads2tris(x, q), subdivide(N0, Q)[0]))
    T, S = BODY[0]; body = [S @ posed(P0, W0, M) for M in steps]; arm = S @ ARM.astype(float) > .5; x = (S @ P0)[:, 0]; parts = [np.where(~arm & (x > 0))[0], np.where(~arm & (x <= 0))[0]] if legs else [np.where(~arm)[0], np.where(arm)[0]]
    if legs:
        v, t = lasts() if last else shoes(); n = len(S @ P0); body = [np.r_[b, carried(carried(v, v[:, 0] > 0, "footL", STEP0, M), v[:, 0] < 0, "footR", STEP0, M)] for b, M in zip(body, steps)]; T = np.r_[T, t + n]; bare = (S @ P0)[:, 2] < .075; parts = [p[~bare[p]] for p in parts] + [n + np.where(v[:, 0] > 0)[0], n + np.where(v[:, 0] < 0)[0]]      # the feet are inside the shoes
        if floor is not None: g = np.linspace(-.40, .40, 41); m = len(body[0]); body = [np.r_[b, np.c_[np.repeat(g, 41), np.tile(g, 41), np.full(41 * 41, floor)]] for b in body]; i = (np.arange(40)[:, None] * 41 + np.arange(40)).ravel(); T = np.r_[T, np.r_[np.c_[i, i + 41, i + 42], np.c_[i, i + 42, i + 1]] + m]; parts.append(m + np.arange(41 * 41))
    if over: n = len(body[0]); body = [np.r_[b, over[0]] for b in body]; T = np.r_[T, over[1] + n]; parts = parts + [n + np.arange(len(over[0]))]
    c.v = weave.simulate(c.v, c.q, pin, path or [c.v], rest, body, T, parts, **kw)
    if again:
        q, v, r, p, h, w, a, c.flat = finernet(c.q, c.v, rest, (np.asarray(pin) > 0) * 1., c.home, c.w, c.arm * 1., c.flat); k = {**kw, "thick": kw.get("thick", .0035) * .7, "still": 0, "move": 0, "calm": again, "noise": .0002, **detail}; c.coarse = (c.v, c.q); c.v, c.q, c.home, c.w, c.arm = weave.simulate(v, q, p > .99, [v], r, body[-1:], T, parts, **k), q, h, w, a > .5
    return c
def armline(P, pose_):
    """for points of the left or the right sleeve: how far down the arm they are (metres), the point on the arm's middle line there, and which way that line goes"""
    s = np.where(P[:, 0] >= 0, 1., -1.); A = P * np.c_[s, np.ones((len(P), 2))]; sh, el, wr = pose_; L1, L2 = np.linalg.norm(el - sh), np.linalg.norm(wr - el); d1, d2 = unit(el - sh), unit(wr - el); t1, t2 = (A - sh) @ d1, (A - el) @ d2; low = t2 > 0; mid = np.where(low[:, None], el + d2 * t2[:, None], sh + d1 * t1[:, None]); t = np.where(low, L1 + t2, t1)
    f = np.c_[s, np.ones((len(P), 2))]; return t, mid * f, np.where(low[:, None], d2, d1) * f
def girth(c, sel, ref, wide=.20):
    """how far out the cloth is all the way round at the height `ref`: a function of the angle (0 = forward)"""
    o = np.array([0, .025]); d = c.v[:, :2] - o; a, r = np.arctan2(d[:, 0], -d[:, 1]), np.hypot(d[:, 0], d[:, 1]); b = sel & (np.abs(c.v[:, 2] - ref) < .02); q = np.linspace(-np.pi, np.pi, 49)
    R = np.array([np.max(r[b][np.abs(np.angle(np.exp(1j * (a[b] - t)))) < wide], initial=0) for t in q]); R = np.convolve(np.r_[R[-3:-1], R, R[1:3]], np.ones(5) / 5, "valid"); return lambda x: np.interp(x, q, R)
def trunk(V, w, f):
    """moves points out from or in to the body's middle line: f(angle, height, distance) = the new distance, w = how much of it"""
    o = np.array([0, .025]); d = V[:, :2] - o; a, r = np.arctan2(d[:, 0], -d[:, 1]), np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-6); V = V.copy(); V[:, :2] = o + d * (1 + w * (f(a, V[:, 2], r) / r - 1))[:, None]; return V
def clear(V, body, least=.006, E=None, it=3):
    """moves the points of a cloth that are nearer to the body than `least`, or inside it, out to that distance"""
    N = normals(body, T0); tree = cKDTree(body); V = V.copy()
    for i in range(it):
        d, j = tree.query(V, k=5); w = 1 / (d + 1e-3) ** 2; w /= w.sum(1)[:, None]; n = unit((N[j] * w[..., None]).sum(1)); h = ((V - (body[j] * w[..., None]).sum(1)) * n).sum(1); m = np.maximum(least - h, 0) * (d[:, 0] < .05); V = V + n * m[:, None]
        if E is not None and i < it - 1: V = lap(V, E, np.minimum(m / .002, 1), 2)
    return V
def level(c, loop, h, to, start):
    """makes an open edge even: h = how far along the garment each point is (metres), `to` = where the edge should be, start = where the change begins"""
    L = np.asarray(loop); d = np.zeros(len(c.v)); nb = cKDTree(c.v[L]).query(c.v, k=6); w = 1 / (nb[0] + 1e-4) ** 2; w /= w.sum(1)[:, None]; edge = (h[L][nb[1]] * w).sum(1); return np.clip((h - start) / np.where(np.abs(edge - start) < 1e-4, 1e-4, edge - start), 0, 1.02) * (to - edge)
def top(sleeve=.385, hem=.800, neck=1.300, oval=None, ease=.026, arm=(.070, .060, .054), cuff=.036, waist=.012, long=.06, crook=.035, drop=.028, belly=.3, behind=None, held=(0, 0), up=.45, out=.25, swing=((.30, -.35), (.12, -.55), (.02, -.25)), fine=2, pinned=1.268, tail=None, nip=0., tuck=0., **kw):
    """a top with sleeves. ease = how far it stands off the body, arm = the sleeve's radius at the shoulder, the elbow and above the cuff, cuff = the radius of the cuff (0 = an open sleeve), waist = how far the band at the hem stands off the hips (None = an open hem),
    long and drop = how much longer than the arm and the body the cloth is cut: that much gathers above the cuffs and above the band (belly = the part of `drop` that the middle of the front and of the back gets); crook = the same inside the elbow.
    behind = the same for the middle of the back, held = whether an open hem and open sleeves keep their edge where it is while the cloth falls, so that what is longer than the body lies in folds above it.
    nip = how much a tailored jacket is cut in at the waist at the sides and the back (metres), tuck = how hard it is held there, as by its buttons: with some `drop` the cloth above lies in soft folds at the sides and the small of the back.
    tail = (height, gap, flare): a long coat goes on below `hem` down to a height, `gap` outside trousers and `flare` wider at its lower edge.
    It is put on with the arms raised by `up` and the elbows stretched by `out`, and goes through the poses of `swing` (raised, stretched; below 0 = bent) to the figure's own: the elbows bend once on the way, which leaves folds in them"""
    k = inset(6, 256, 258, 259, 260, 262, 263); al = along(P0); k &= (ZB < neck) & ~(TRUNK & (ZB < hem)) & ~(ARM & (al > sleeve)); M = moves(up, out)
    if oval: k &= (ZB < 1.30) & ~((ZB > 1.18) & (neckr(P0, *oval)[0] < 1.02) & TRUNK)
    off = np.where(ARM, .014, .018); off = np.where(ZB > 1.215, off * (1 - .7 * ss(1.215, 1.29, ZB)), off); c = Cut(k, M, off).smooth(12); c.refine(fine); al, z, side_ = along(c.home), c.home[:, 2], c.home[:, 0] >= 0; aw = lap(c.arm.astype(float)[:, None], edges_of(c.q), 1., 12)[:, 0]
    J = lambda b: posed(JOINT[b][None], np.eye(len(NAMES))[[IX[b]]], M)[0]; sh, el, wr = J("armL"), J("foreL"), J("handL"); t, mid, d = armline(c.v, (sh, el, wr)); rad = c.v - mid; rad -= d * (rad * d).sum(1)[:, None]; r = np.linalg.norm(rad, axis=1); end = t[c.arm].max()
    R = np.interp(t, [.06, .20, .34], arm); cw = ss(end - .030, end - .010, t) * c.arm if cuff else 0 * t; R = R * (1 - cw) + (cuff or 0) * cw; w = ss(.05, .12, t) * ss(.3, .9, aw); c.v = c.v + unit(rad) * ((R - r) * w)[:, None]                                     # the sleeve: round, wide, and drawn in at the cuff
    G = girth(c, ~c.arm, 1.08); low = (1 - ss(1.02, 1.12, c.v[:, 2])) * (1 - aw); c.v = trunk(c.v, low, lambda a, z, r: np.maximum(r, G(a) + ease - .018)); hw = (1 - ss(hem + .010, hem + .045, z)) * ~c.arm if waist is not None else 0 * z
    if nip: c.v = trunk(c.v, np.exp(-((c.v[:, 2] - .955) / .070) ** 2) * (1 - aw), lambda a, z, r: r - nip * (.35 + .65 * ss(.5, 1.4, np.abs(a))))
    if waist is not None: H = hipline(); c.v = trunk(c.v, hw, lambda a, z, r: H(a) + waist)
    for q in (side_, ~side_): L = c.rim(lambda p: np.abs(p[:, 0]) > .26); L = next(l for l in L if (q[l]).all()); m = c.arm & q; c.v = c.v + d * (level(c, L, t, end - .004, end - .05) * m)[:, None]
    L = c.rim(lambda p: (np.abs(p[:, 0]) < .22) & (p[:, 2] < 1.0))[0]; c.v[:, 2] += level(c, L, c.v[:, 2], hem, hem + .06) * ~c.arm
    E = edges_of(c.q); c.smooth(4, 1 - np.maximum(ss(end - .012, end - .004, t) * c.arm, 1 - ss(hem + .004, hem + .010, z))); c.v = clear(c.v, posed(P0, W0, M), .0055, E, 6)
    if oval: neckcut(c, oval)
    rims = [(next(l for l in c.rim(lambda p: np.abs(p[:, 0]) > .26) if q[l].all()), q) for q in (side_, ~side_)]; hemrow = hemrow_(c)      # smoothing moved the open edges a little: they are cut straight once more
    for L, q in rims: c.v = c.v + d * (level(c, L, armline(c.v, (sh, el, wr))[0], end - .004, end - .04) * (c.arm & q))[:, None]
    c.v[:, 2] += level(c, hemrow, c.v[:, 2], hem, hem + .04) * ~c.arm; t, zc = armline(c.v, (sh, el, wr))[0], c.v[:, 2].copy()
    if tail:
        far_ = coatline(hem, *tail); K = round((hem - tail[0]) / .0095); zs = np.linspace(hem, tail[0], K + 1)[1:]; P = c.v[hemrow]; m, n0 = len(P), len(c.v); d2 = P[:, :2] - AX; r0, ang = np.hypot(*d2.T), np.arctan2(d2[:, 0], -d2[:, 1]); D = d2 / r0[:, None]
        w = ss(hem, hem - .07, zs)[:, None]; R = np.array([far_(ang, np.full(m, z_)) for z_ in zs]); R = r0 * (1 - w) + np.maximum(R, r0 * .99) * w; X = np.concatenate([np.c_[AX + D * r_[:, None], np.full(m, z_)] for r_, z_ in zip(R, zs)]); row = np.r_[hemrow, n0 + np.arange(K * m)].reshape(K + 1, m); nx = np.roll(row, -1, 1); q_ = np.stack([row[:-1], nx[:-1], nx[1:], row[1:]], -1).reshape(-1, 4)
        c.v = np.r_[c.v, X]; f = np.cross(c.v[q_[:, 1]] - c.v[q_[:, 0]], c.v[q_[:, 3]] - c.v[q_[:, 0]]); q_ = q_ if (f[:, :2] * (c.v[q_[:, 0]][:, :2] - AX)).sum() > 0 else q_[:, ::-1]; c.q = np.r_[c.q, q_]; c.home = np.r_[c.home, X]; c.w = np.r_[c.w, np.tile(c.w[hemrow], (K, 1))]; more = lambda a, v=0.: np.r_[a, np.full((K * m, *a.shape[1:]), v)]
        c.arm, al, aw, t, d, rad = c.arm.astype(float), *(more(a) for a in (al, aw, t, d)), more(rad, 1.); c.arm = more(c.arm) > .5; z, zc, side_ = np.r_[z, X[:, 2]], np.r_[zc, X[:, 2]], np.r_[side_, X[:, 0] >= 0]
    c.flat = unposed(c.v, c.w, M); L1 = np.linalg.norm(el - sh); front = .5 - .5 * unit(rad)[:, 1]; t2 = long * ss(.06, end - .01, t) + crook * front * ss(L1 - .055, L1 + .055, t); rest = c.v + d * (t2 * ss(.2, .9, aw))[:, None]      # more cloth in front of the elbow: that is where it creases
    turn_ = np.arctan2(c.home[:, 0], .025 - c.home[:, 1]); mid_ = np.where(np.cos(turn_) > 0, belly, belly if behind is None else behind); rest[:, 2] -= drop * (mid_ + (1 - mid_) * np.sin(turn_) ** 2) * (1 - ss(hem + .01, 1.12, z)) * (1 - ss(.1, .8, aw))      # most of it at the sides: in the middle it would lie as one deep hollow over the belly
    nw = (z > pinned) * 1. if not oval else (neckr(c.home, *oval)[0] < 1.12) * (z > 1.17) * 1.; cp = (t > end - .014) * c.arm * 1. if cuff or held[1] else 0 * z; hp = (zc < (tail[0] if tail else hem) + .010) * ~c.arm * 1. if waist is not None or held[0] else 0 * z; pin = np.maximum.reduce([nw, cp, hp])
    steps = [M] + [moves(*q) for q in swing] + [moves()]; path = []
    far = c.arm & (al > .2); A = posed(c.home, c.w, M)
    for S in steps: X = np.where(far[:, None], c.v, c.v + posed(c.home, c.w, S) - A); X = carried(X, far & side_, "foreL", M, S); path.append(carried(X, far & ~side_, "foreR", M, S))      # what is held goes with the body
    if tail: a = np.linspace(-np.pi, np.pi, 90, endpoint=False); zs = np.linspace(hem + .012, tail[0] - .03, 34); far_ = coatline(hem, tail[0], tail[1] - .004, tail[2] * .5); R = [np.c_[AX + np.c_[np.sin(a), -np.cos(a)] * (far_(a, np.full(90, z_)) - .012 * ss(hem - .03, hem + .012, z_))[:, None], np.full(90, z_)] for z_ in zs]; from clothes import rows_; p = rows_(R); kw["over"] = p["V"], p["T"]      # it falls on trousers, not on bare legs
    if tuck: kw["pull"] = tuck * np.exp(-((zc - .945) / .014) ** 2) * (1 - aw)
    hang(c, steps, pin, rest, path, **kw)
    if waist is None: evened(c, hemrow_(c))
    if not cuff: [evened(c, l) for l in c.rim(lambda p: np.abs(p[:, 0]) > .2)[:2]]
    return c
AX = np.array([.001, .026])
def coatline(hem, low, gap, flare):
    """how far out hips and legs reach, seen from above, with trousers on and `gap` more: a function of the angle and the height"""
    from scipy.spatial import ConvexHull; from scipy.interpolate import RegularGridInterpolator
    a = np.linspace(-np.pi, np.pi, 97); D = np.c_[np.sin(a), -np.cos(a)]; zs = np.linspace(hem, low, 24); R = []
    for z in np.minimum(zs, .80): X = P0[(np.abs(ZB - z) < .012) & ~ARM & (np.abs(P0[:, 0]) < .19)][:, :2] - AX; q = ConvexHull(X).equations; k = D @ q[:, :2].T; R.append(np.where(k > 1e-6, -q[:, 2] / np.maximum(k, 1e-6), 9).min(1) + .010)
    R = np.maximum.accumulate(np.array(R), 0) + gap + flare * ss(hem - .02, low, zs)[:, None]
    for _ in range(3): R[:, 1:-1] = .25 * R[:, :-2] + .5 * R[:, 1:-1] + .25 * R[:, 2:]
    f = RegularGridInterpolator((zs[::-1], a), R[::-1], bounds_error=False, fill_value=None); return lambda x, z: f(np.c_[np.clip(z, low, hem), x])
def hemrow_(c): return c.rim(lambda p: (np.abs(p[:, 0]) < .22) & (p[:, 2] < 1.0))[0]
def neckcut(c, oval):
    """the neck opening is cut out of the body's own net, so its edge goes in small steps: here it becomes one clean oval that rises evenly from the front to the nape, on the shoulders and the chest as before"""
    L = c.rim(lambda p: (np.abs(p[:, 0]) < .13) & (p[:, 2] > 1.17))[0]; P = c.v[L]; Q = P.copy(); d = P[:, :2] - NC; a = np.arctan2(d[:, 0], -d[:, 1]); Q[:, :2] = NC + d / neckr(P, *oval)[0][:, None]
    A = np.stack([np.cos(k * a) for k in range(6)] + [np.sin(k * a) for k in range(1, 6)], 1); _, _, h = skinned(P); Q[:, 2] = A @ np.linalg.lstsq(A, P[:, 2], rcond=None)[0]; h = A @ np.linalg.lstsq(A, h, rcond=None)[0]
    for _ in range(3): _, n, g = skinned(Q); Q = Q + n * (np.maximum(h, .008) - g)[:, None]
    fitted(c, L, Q, .035); E = edges_of(c.q); k = fall(cKDTree(c.v[L]).query(c.v)[0], .030, .075) * ~c.arm; k[L] = 0; c.v = lap(c.v, E, k, 12); return c
def skinned(V):
    """the nearest skin: a point on it, which way is out from it, and how far outside it V is"""
    d, i = cKDTree(P0).query(V, k=6); w = 1 / (d + 1e-3) ** 2; w /= w.sum(1)[:, None]; p, n = (P0[i] * w[..., None]).sum(1), unit((NB[i] * w[..., None]).sum(1)); return p, n, ((V - p) * n).sum(1)
_HIP = None
def hipline():
    """how far out the hips and what is worn on them reach at the height of a top's band, by the angle"""
    global _HIP
    if _HIP is None: from clothes import waistr; a = np.linspace(-np.pi, np.pi, 73); r = waistr(a, np.full(73, .80)); _HIP = lambda x: np.interp(x, a, r)
    return _HIP
def legline(M=None):
    """the middle of the left leg from the hip to the ankle: heights and places, on the body in the pose M"""
    hs = np.linspace(.09, .62, 20); m = (P0[:, 0] > 0) & TRUNK; C = np.array([P0[m & (np.abs(ZB - max(h, .12)) < .03)].mean(0) for h in hs]); C[:, 2] = hs; return hs, C
def trousers(width=(.074, .068, .068), hem=.036, start=.100, long=.055, crook=(.0, .0), ease=.012, waist=.80, apart=.10, kneel=.7, cuff=0, gather=0., lift=.030, pinned=.735, thigh=.66, fine=1, last=False, full=0., close=False, sit=None, seams=0., patch=None, **kw):
    """trousers or jeans. width = the radius of a leg under the hip, at the knee and at the hem, hem = the height it reaches down to, long = how much longer it is cut (that much stacks on the shoe), crook = more cloth behind the knee and in front of it, cuff = the radius of a band at the ankle (0 = an open leg, which falls over the shoe), gather = how much of the leg's width is gathered into that band (0 = none, 1 = all),
    lift = how much shorter an open leg is in front, where it lies on the shoe, full = how much wider the legs are cut than they hang (.2 = a fifth), which gives folds that run down them, close = the cloth stretches: it lies on the leg as it is, and nothing falls,
    sit = (how high the hem of an open leg is in front, behind): it is brought there in one clean line round the shoe, and what the leg is cut longer (`long`) lies in folds above it,
    seams = how hard the side seams hold the cloth where it was cut (about .02): then the extra length is gathered all the way down the leg instead of sinking to the ankle, and the folds run out from the seams, patch = (from, to, half its width) a pocket sewn on the outside of the thigh, which keeps the cloth there flat,
    ease = how far it stands off the hips. They are put on with the legs `apart`, and the knees bend once by `kneel` on the way, which leaves the folds behind the knee. Legs that are wider than there is room for between them lie further out. Above `pinned` nothing moves: that part stays plain"""
    k = inset(256, 257, 258, 288, 259) & (ZB < waist + .06) & (ZB > max(start - .03, .055)); M = moves(0, 0, apart); off = ease * (1 - .5 * ss(.66, .74, ZB)); c = Cut(k, STEP0, off).smooth(10, .9); c.refine(fine); s = np.where(c.home[:, 0] >= 0, 1., -1.); z = c.home[:, 2]
    hs, C = legline(); f = np.c_[s, np.ones((len(s), 2))]; A = c.v * f; mid = np.stack([np.interp(A[:, 2], hs, C[:, 0]), np.interp(A[:, 2], hs, C[:, 1])], 1); d = A[:, :2] - mid; r = np.linalg.norm(d, axis=1) + 1e-9; w = 1 - ss(thigh - .12, thigh, A[:, 2]); R = np.interp(A[:, 2], [.10, .45, .60], width[::-1]); d *= (1 + w * (np.maximum(R, r + .003) / r - 1))[:, None]; mid[:, 0] += w * np.maximum(R * (1 + .6 * full * (not cuff)) + .006 - mid[:, 0], 0); A[:, :2] = mid + d; c.v = A * f; c.smooth(3)
    for q in (s > 0, s < 0): L = next(l for l in c.rim(lambda p: p[:, 2] < max(.5, start + .05)) if q[l].all()); c.v[:, 2] += level(c, L, c.v[:, 2], start, start + .10) * q * (c.v[:, 2] < max(.45, start + .11))
    wide = c.v[:, :2].copy()
    if cuff: k = 1 - ss(start + .008, start + .040, c.v[:, 2]); A = c.v * f; d = A[:, :2] - C[0, :2]; r = np.linalg.norm(d, axis=1) + 1e-9; A[:, :2] = C[0, :2] + d * (1 + k * (cuff / r - 1))[:, None]; c.v = A * f
    c.v = clear(c.v, P0, .005, edges_of(c.q), 4); z = c.v[:, 2]; low = 1 - ss(start, .62, z); rest = c.v.copy(); rest[:, :2] += (wide - rest[:, :2]) * gather * bool(cuff); rest[:, :2] += (rest[:, :2] - np.stack([np.interp(z, hs, C[:, 0]) * s, np.interp(z, hs, C[:, 1])], 1)) * (full * (1 - ss(thigh - .10, thigh + .04, z)))[:, None]; ph = -(d[:, 1] / np.maximum(np.linalg.norm(d, axis=1), 1e-9)); rest[:, 2] -= (start - hem - lift * np.maximum(ph, 0) ** 2) * (1 - ss(start, start + .16, z)) * (not cuff) + long * low + (crook[0] * (.5 - .5 * ph) + crook[1] * (.5 + .5 * ph)) * (1 - ss(.385, .505, z)); A0 = posed(c.home, c.w, STEP0); c.flat = c.v.copy()
    if close: E = edges_of(c.q); k = fall(np.hypot(c.v[:, 0], (c.v[:, 2] - .705) * .8), .025, .085); c.v = lap(c.v, E, k, 40); c.flat = c.v.copy(); return c
    go = lambda S: c.v + posed(c.home, c.w, S) - A0; v0 = go(M); steps = [M, moves(0, 0, apart * .8, kneel), moves(0, 0, apart * .4, kneel * .5), moves()]; end = (z < start + .010) & bool(cuff or sit); path = []; seat = c.v
    if sit:      # the hem's own place: an oval round the ankle, lower behind than in front, and nowhere inside the shoe
        from geom import Rays
        v, t = lasts(); r_ = Rays((v, t[(v[t][..., 0] > 0).all(1)])); A = c.v * f; q = A[:, :2] - C[0, :2]; rq = np.linalg.norm(q, axis=1) + 1e-9; u = q / rq[:, None]; h_ = -u[:, 1]; zt = sit[0] + (sit[1] - sit[0]) * (.5 - .5 * h_) ** .9 + (A[:, 2] - start); o = np.c_[C[0, :2] + u * .5, zt]; ds = r_.dist(o[end], -np.c_[u, 0 * rq][end], .5); R_ = rq.copy(); R_[end] = np.maximum(rq[end], .5 - ds + .0045)
        i_ = np.where(end)[0]; an_ = np.arctan2(u[i_, 0], h_[i_]); qa = np.linspace(-np.pi, np.pi, 73)
        for m_ in (s[i_] > 0, s[i_] < 0): g_ = np.array([np.max(R_[i_][m_][np.abs(np.angle(np.exp(1j * (an_[m_] - x)))) < .22], initial=0) for x in qa]); g_ = np.convolve(np.r_[g_[-5:-1], g_, g_[1:5]], np.ones(9) / 9, "valid"); R_[i_[m_]] = np.maximum(np.interp(an_[m_], qa, g_), R_[i_[m_]] * 0)
        seat = np.where(end[:, None], np.c_[C[0, :2] + u * R_[:, None], zt] * f, c.v)
    for S in steps:
        X = go(S)
        if cuff or sit: k_ = len(path) / (len(steps) - 1); X = carried(carried(np.where(end[:, None], c.v * (1 - k_) + seat * k_, X), end & (s > 0), "shinL", STEP0, S), end & (s < 0), "shinR", STEP0, S)
        path.append(X)
    A = c.flat * f; side = np.abs(A[:, 1] - np.interp(A[:, 2], hs, C[:, 1])); kw["pull"] = np.maximum(seams * np.exp(-(side / .013) ** 2) * (1 - ss(.56, .64, A[:, 2])), .03 * np.exp(-np.maximum(A[:, 2] - start - .008, 0) / .006) * bool(sit))      # a hem is stiff with its seams
    if patch: a_, b_, w_ = patch; kw["pull"] = np.maximum(kw["pull"], .04 * (1 - ss(w_, w_ + .016, side)) * ss(a_ - .014, a_, A[:, 2]) * (1 - ss(b_, b_ + .014, A[:, 2])) * (A[:, 0] > np.interp(A[:, 2], hs, C[:, 0])))
    c.v = v0; hang(c, steps, (z > pinned) | end, rest, path, legs=True, last=last, **kw); E = edges_of(c.q); k = fall(np.hypot(c.flat[:, 0], (c.flat[:, 2] - .705) * .8), .025, .085); c.v, c.flat = lap(c.v, E, k, 40), lap(c.flat, E, k, 40)      # calm where the legs meet
    if cuff:      # where the cloth sags over the band it can be caught inside out: those places are smoothed until they lie right again
        near_ = (c.flat[:, 2] > start + .004) & (c.flat[:, 2] < start + .10) & ~np.isin(np.arange(len(z)), np.concatenate(c.rim(lambda p: p[:, 2] < max(.4, start + .05))[:2]))
        for _ in range(60):
            A = c.v * f; o = np.c_[A[:, :2] - np.stack([np.interp(A[:, 2], hs, C[:, 0]), np.interp(A[:, 2], hs, C[:, 1])], 1), 0 * A[:, 2]] * f; bad = near_ & ((normals(c.v, quads2tris(c.v, c.q)) * unit(o)).sum(1) < -.25)
            if not bad.any(): break
            for _ in range(3): b_ = bad.copy(); b_[E[bad[E[:, 0]], 1]] = True; b_[E[bad[E[:, 1]], 0]] = True; bad = b_ & near_
            c.v = lap(c.v, E, bad * .8, 3)
        c.v = lap(c.v, E, near_ * .6 * (1 - ss(start + .016, start + .040, c.flat[:, 2])), 8)
    if not cuff and not sit: [evened(c, l) for l in c.rim(lambda p: p[:, 2] < max(.4, start + .05))[:2]]
    return c
DENIM = dict(bend=(16., 36.), rub=2., damp=4., still=8, calm=30); KNIT = dict(thick=.0050, bend=(9., 20.), rub=2., damp=4.); COATING = dict(thick=.0055, bend=(26., 56.), rub=2., damp=4.); SUITING = dict(thick=.0045, bend=(9., 20.), rub=2., damp=4.); JERSEY = dict(thick=.0032, bend=(20., 40.), rub=2., damp=4.); FLEECE = dict(thick=.0045, bend=(8., 18.), rub=2., damp=4.); HEAVY = dict(thick=.0050, bend=(9., 20.), rub=2., damp=4.); SHIRTING = dict(thick=.0034, bend=(13., 28.), rub=2., damp=4.)           # how stiff the cloth is: denim bends in few, large folds
ROUND = (.072, .072, .060)
def longer(c, by):
    """a garment that hangs `by` metres longer, with the folds it has"""
    k = by * ss(1.10, .84, c.flat[:, 2]) * ~c.arm; c.v[:, 2] -= k; c.flat[:, 2] -= k; return c
def mirrored(c):
    """the same garment with its folds the other way round, so that not all of them crease on the same side"""
    for a in (c.v, c.flat, c.home): a[:, 0] *= -1
    c.q = c.q[:, ::-1]; return c
def coat(*tail, **kw):
    """a coat that goes on below the hips. It hangs straight from the shoulders and the hem is free; only the sleeves keep their edge while the cloth falls, which gives the folds round the elbows (those of the back are in folds.py)"""
    return top(**{**dict(fine=1, hem=.785, sleeve=.356, oval=ROUND, ease=.028, drop=.008, belly=.05, behind=.6, held=(0, 1), long=.034, crook=.036, arm=(.068, .056, .048), cuff=0, waist=None, tail=tail), **HEAVY, **kw})
ALL = {"hoodie": lambda: longer(top(fine=1, ease=.020, drop=.020, belly=.25, behind=.75, long=.065, crook=.03, sleeve=.376, arm=(.066, .050, .044), **FLEECE), .015),
       "sweater": lambda: mirrored(top(fine=1, hem=.768, sleeve=.384, oval=ROUND, ease=.022, drop=.020, belly=.0, behind=.7, long=.048, crook=.032, arm=(.067, .053, .047), waist=.012, **KNIT)),
       "jacket": lambda: top(fine=1, hem=.768, sleeve=.381, oval=ROUND, ease=.026, drop=.022, belly=.0, behind=.7, long=.050, crook=.034, arm=(.067, .053, .047), cuff=.041, waist=.014, **HEAVY),
       "coat": lambda: top(fine=1, hem=.765, sleeve=.346, oval=ROUND, ease=.026, drop=0., long=.020, crook=.026, arm=(.068, .055, .047), cuff=0, waist=None, **COATING),      # smooth, for what is quilted
       "coat-long": lambda: coat(.498, .008, .036, sleeve=.377), "coat-mid": lambda: mirrored(coat(.580, .010, .022, sleeve=.393)), "coat-hip": lambda: coat(.690, .002, .010, sleeve=.404, long=.030),
       "blazer": lambda: top(fine=1, hem=.785, sleeve=.402, oval=(.072, .072, .060), ease=.017, drop=.008, belly=0., long=.030, crook=.040, arm=(.064, .050, .043), cuff=.041, waist=None, tail=(.712, .002, .010), nip=.013, tuck=.25, **SUITING),
       "longtee": lambda: mirrored(top(fine=1, hem=.757, sleeve=.384, oval=OVAL, ease=.018, drop=.012, belly=.0, behind=.8, long=.044, crook=.030, arm=(.062, .051, .043), cuff=.034, waist=None, **SHIRTING)),
       "tee": lambda: top(fine=1, hem=.755, sleeve=.172, oval=OVAL, ease=.021, drop=.008, belly=.0, behind=.8, long=.020, crook=.0, arm=(.061, .058, .057), cuff=0, waist=None, **SHIRTING),
       "jog": lambda: trousers(width=(.080, .067, .058), start=.128, cuff=.045, long=.060, crook=(.030, .010), **FLEECE),
       "tr-jeans": lambda: trousers(width=(.075, .066, .066), long=.026, crook=(.030, .010), **DENIM)}
def keep(n, c, path=None): np.savez_compressed(path or os.path.join(CACHE, n + ".npz"), v=c.v.astype(np.float32), q=c.q.astype(np.uint16), arm=c.arm, flat=c.flat.astype(np.float32))
if __name__ == "__main__":
    for n in sys.argv[1:] or ALL: c = ALL[n](); keep(n, c); print(n, len(c.v), "points", flush=True)
