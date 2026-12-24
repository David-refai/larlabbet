"""A small, fast cloth simulator (numba). A net of squares hangs from its pinned points, stays outside a body that moves, does not go through itself, and falls in folds.
Every step moves the points and then puts the threads back to their length (position based dynamics with many small steps), so nothing can explode.
40 000 points and 90 frames take about a minute on one core; Blender's cloth needs that for one or two frames.  needs: pip install numba"""
import time, numpy as np
from numba import njit
from scipy.spatial import cKDTree

@njit(cache=True, fastmath=True)
def _threads(x, w, P, L, soft, only):
    """keeps pairs of points at their length; soft = 0 stiff, larger = weaker; only = 1: the pair may not come nearer than its length, but it may be further apart"""
    for k in range(len(P)):
        a, b = P[k, 0], P[k, 1]; s = w[a] + w[b]
        if s == 0: continue
        dx, dy, dz = x[a, 0] - x[b, 0], x[a, 1] - x[b, 1], x[a, 2] - x[b, 2]; l = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; c = l - L[k]
        if only and c > 0: continue
        q = c / (l * s * (1 + soft)); qa, qb = q * w[a], q * w[b]
        x[a, 0] -= dx * qa; x[a, 1] -= dy * qa; x[a, 2] -= dz * qa; x[b, 0] += dx * qb; x[b, 1] += dy * qb; x[b, 2] += dz * qb
@njit(cache=True, fastmath=True)
def _body(x, x0, w, J, B0, B1, N0, N1, s, ds, gap, rub):
    """out of the body: every point stays `gap` outside the plane through its nearest point on the body, and is dragged along by it (rub)"""
    for i in range(len(x)):
        j = J[i]
        if j < 0 or w[i] == 0: continue
        nx, ny, nz = N0[j, 0] + (N1[j, 0] - N0[j, 0]) * s, N0[j, 1] + (N1[j, 1] - N0[j, 1]) * s, N0[j, 2] + (N1[j, 2] - N0[j, 2]) * s; l = 1 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-12); nx, ny, nz = nx * l, ny * l, nz * l
        h = (x[i, 0] - B0[j, 0] - (B1[j, 0] - B0[j, 0]) * s) * nx + (x[i, 1] - B0[j, 1] - (B1[j, 1] - B0[j, 1]) * s) * ny + (x[i, 2] - B0[j, 2] - (B1[j, 2] - B0[j, 2]) * s) * nz; c = gap - h
        if c <= 0: continue
        x[i, 0] += nx * c; x[i, 1] += ny * c; x[i, 2] += nz * c
        tx, ty, tz = x[i, 0] - x0[i, 0] - (B1[j, 0] - B0[j, 0]) * ds, x[i, 1] - x0[i, 1] - (B1[j, 1] - B0[j, 1]) * ds, x[i, 2] - x0[i, 2] - (B1[j, 2] - B0[j, 2]) * ds; n = tx * nx + ty * ny + tz * nz; tx, ty, tz = tx - n * nx, ty - n * ny, tz - n * nz
        l = np.sqrt(tx * tx + ty * ty + tz * tz) + 1e-12; k = min(1., rub * c / l); x[i, 0] -= tx * k; x[i, 1] -= ty * k; x[i, 2] -= tz * k
@njit(cache=True, fastmath=True)
def _self(x, x0, w, P, thick, rub):
    """the cloth does not go through itself: two points that are not neighbours stay `thick` apart (P[k] = the pair, thick[k] = how far)"""
    for k in range(len(P)):
        a, b = P[k, 0], P[k, 1]; s = w[a] + w[b]
        if s == 0: continue
        dx, dy, dz = x[a, 0] - x[b, 0], x[a, 1] - x[b, 1], x[a, 2] - x[b, 2]; d2 = dx * dx + dy * dy + dz * dz; t = thick[k]
        if d2 >= t * t or d2 == 0: continue
        l = np.sqrt(d2); q = (l - t) / (l * s); qa, qb = q * w[a], q * w[b]
        x[a, 0] -= dx * qa; x[a, 1] -= dy * qa; x[a, 2] -= dz * qa; x[b, 0] += dx * qb; x[b, 1] += dy * qb; x[b, 2] += dz * qb
        ma, mb = rub * w[a] / s, rub * w[b] / s
        for j in range(3): m = (x[a, j] - x0[a, j]) - (x[b, j] - x0[b, j]); x[a, j] -= m * ma; x[b, j] += m * mb
@njit(cache=True, fastmath=True)
def _go(x, x0, v, w, T0, T1, s0, s1, dt, g, keep, vmax, push, Q):
    n = len(x)
    if push.any():
        for f in range(len(Q)):                       # air or padding inside presses outwards
            a, b, c, d = Q[f]; ux, uy, uz = x[c, 0] - x[a, 0], x[c, 1] - x[a, 1], x[c, 2] - x[a, 2]; px, py, pz = x[d, 0] - x[b, 0], x[d, 1] - x[b, 1], x[d, 2] - x[b, 2]; nx, ny, nz = uy * pz - uz * py, uz * px - ux * pz, ux * py - uy * px; l = 1 / (np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12)
            for i in (a, b, c, d): k = push[i] * dt * .25 * l; v[i, 0] += nx * k; v[i, 1] += ny * k; v[i, 2] += nz * k
    for i in range(n):
        x0[i] = x[i]
        if w[i] == 0:
            for j in range(3): x[i, j] = T0[i, j] + (T1[i, j] - T0[i, j]) * s1
            continue
        v[i, 2] -= g * dt; l = 0.
        for j in range(3): v[i, j] *= keep; l += v[i, j] * v[i, j]
        l = np.sqrt(l); k = vmax / l if l > vmax else 1.
        for j in range(3): x[i, j] += v[i, j] * k * dt
@njit(cache=True, fastmath=True)
def _after(x, x0, v, w, T0, T1, s1, pull, dt):
    for i in range(len(x)):
        if w[i] == 0: v[i] = 0; continue
        if pull[i] > 0:
            for j in range(3): x[i, j] += (T0[i, j] + (T1[i, j] - T0[i, j]) * s1 - x[i, j]) * pull[i]
        for j in range(3): v[i, j] = (x[i, j] - x0[i, j]) / dt
def lines(n, Q):
    """the threads of a net of squares: its sides, its diagonals, and the pairs of points that are 2 and 4 squares apart along a thread, with how long the way between them is (as sums of sides)"""
    H = np.concatenate([Q[:, [i, (i + 1) % 4]] for i in range(4)]); E = np.unique(np.sort(H, 1), axis=0); D = np.r_[Q[:, [0, 2]], Q[:, [1, 3]]]; at = {}
    for a, b, c, d in Q.tolist():
        for p, q, r in ((d, a, b), (a, b, c), (b, c, d), (c, d, a)): at.setdefault((q, p), []).append(r); at.setdefault((q, r), []).append(p)      # at q, beside the thread to p, lies the thread to r
    on = {}
    for (q, p), r in at.items():
        if len(r) == 2:      # the thread q-p has a square on each side: r[0] and r[1] lie on one thread through q
            on.setdefault((r[0], q), r[1]); on.setdefault((r[1], q), r[0])
    A = np.array([(a, q, b) for (a, q), b in on.items() if a < b]); F = []
    for (a, q), b in on.items():
        c = on.get((q, b)); d = on.get((b, c)) if c is not None else None
        if d is not None and a < d: F.append((a, q, b, c, d))
    return E, D, A, np.array(F)
def simulate(v, q, pin, path, rest, body, faces, parts=None, still=12, move=40, calm=36, sub=20, gap=.004, thick=.0035, bend=(20., 40.), shear=6., damp=2.5, rub=.4, stick=.35, g=9.8, push=0., pull=0., noise=.0004, seed=1, flat=1., log=0, stretch=0.):
    """v, q = the net where it starts; pin > 0 = points that are held and follow `path` (a list of places for all points, one for each step of the movement, or one array); rest = the shape it is cut to;
    body = the same steps for the body's points, faces = its triangles, parts = groups of the body's points that are looked at one by one (an arm beside the trunk); they overlap a little, and the open edge of a group doesn't count. still, move, calm = frames before, during and after the movement.
    bend = how weak the cloth is against bending over 2 and 4 squares (small = thick cloth with large folds), push = pressure from inside (m/s2, a number or one for each point), pull = how hard every point is held to its path (0 = not), rub = how much the body drags the cloth along (a number, or one for each part)"""
    from geom import normals
    n = len(v); x = np.array(v, float); rest = np.asarray(rest, float); rng = np.random.default_rng(seed); w = np.where(np.asarray(pin) > 0, 0., 1.); x += rng.normal(0, noise, x.shape) * w[:, None]; vel = np.zeros_like(x); x0 = x.copy(); path = path if isinstance(path, (list, tuple)) else [path]; body = body if isinstance(body, (list, tuple)) else [body]
    E, D, A, F = lines(n, np.asarray(q)); ln = lambda a, b: np.linalg.norm(rest[a] - rest[b], axis=1); o = rng.permutation(len(E)); E = E[o]; Le = ln(E[:, 0], E[:, 1]); Ld = ln(D[:, 0], D[:, 1]); La = (ln(A[:, 0], A[:, 1]) + ln(A[:, 1], A[:, 2])) * flat; Lf = sum(ln(F[:, i], F[:, i + 1]) for i in range(4)) * flat; A2, F2 = A[:, [0, 2]].astype(np.int64), F[:, [0, 4]].astype(np.int64); E, D = E.astype(np.int64), D.astype(np.int64); Q = np.asarray(q).astype(np.int64)
    rubs = np.broadcast_to(np.asarray(rub, float), len(parts or [0])); push = np.broadcast_to(np.asarray(push, float), n).copy(); pull = np.broadcast_to(np.asarray(pull, float), n).copy(); parts = parts or [np.arange(len(body[0]))]; NM = [normals(b, faces) for b in body]; dt = 1 / 60 / sub; T = time.time()
    fe = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]); groups = []
    for g_ in parts:
        m = np.zeros(len(body[0]), bool); m[g_] = True
        for _ in range(4): m[np.unique(fe[m[fe].any(1)])] = True
        out = np.zeros(len(m), bool); out[np.unique(fe[~m[fe].all(1)])] = True; groups.append((np.where(m)[0], out & m))
    def at(S, t):
        u = t * (len(S) - 1); i = min(int(u), len(S) - 2) if len(S) > 1 else 0; return S[0] if len(S) == 1 else S[i] + (S[i + 1] - S[i]) * (u - i)
    ease = lambda f: (lambda t: t * t * (3 - 2 * t))(np.clip((f - still) / max(move, 1), 0, 1))
    for f in range(still + move + calm):
        a, b = ease(f), ease(f + 1); P0_, P1_, B0, B1, N0, N1 = at(path, a), at(path, b), at(body, a), at(body, b), at(NM, a), at(NM, b); J = []
        for g_, edge in groups: d, j = cKDTree(B0[g_]).query(x, workers=1); j = g_[j]; J.append(np.where((d < .06) & ~edge[j], j, -1))
        pr = cKDTree(x).query_pairs(thick * 2.2, output_type="ndarray") if thick else np.zeros((0, 2), np.int64); r = np.linalg.norm(rest[pr[:, 0]] - rest[pr[:, 1]], axis=1); m = r > thick * 1.3; pr = pr[m].astype(np.int64); th = np.minimum(thick, r[m] * .75)
        for s in range(sub):
            s0, s1 = s / sub, (s + 1) / sub; _go(x, x0, vel, w, P0_, P1_, s0, s1, dt, g, 1 - damp * dt, .25 * max(thick, .003) / dt, push, Q)
            _threads(x, w, E, Le, stretch, 0); _threads(x, w, D, Ld, shear, 0); _threads(x, w, A2, La, bend[0], 1); _threads(x, w, F2, Lf, bend[1], 1); _threads(x, w, E[::-1], Le[::-1], stretch, 0)
            if len(pr): _self(x, x0, w, pr, th, stick * .1)
            for j, r_ in zip(J, rubs): _body(x, x0, w, j, B0, B1, N0, N1, s1, 1 / sub, gap, r_)
            _after(x, x0, vel, w, P0_, P1_, s1, pull, dt)
        if log and (f + 1) % log == 0: print(f"  frame {f + 1}  {time.time() - T:.0f}s  {len(pr)} pairs, thread {np.mean(np.linalg.norm(x[E[:, 0]] - x[E[:, 1]], axis=1) / Le):.3f}", flush=True)
    return x
