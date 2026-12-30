"""Small geometry toolbox: smooth steps, smoothing brush, subdivision, ambient light. Coordinates are Blender's: x = the figure's left, -y = forward, z = up, metres."""
import numpy as np, os
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.sparse import coo_matrix, diags, csr_matrix, vstack
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__))
def ss(a, b, x): t = np.clip((np.asarray(x) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def fall(d, r0, r1): return 1 - ss(r0, r1, d)
def bell(x, c, w, p=2): return np.exp(-np.abs((x - c) / w) ** p)
def unit(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

def adj(n, E): return coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr()
def lap(V, E, w, it, lam=.6):
    """the smoothing brush; w = strength per vertex"""
    A = adj(len(V), E); M = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1e-9)) @ A; V = V.copy(); w = (np.broadcast_to(w, len(V)) * lam)[:, None]
    for _ in range(it): V += w * (M @ V - V)
    return V
def fill(V, E, free):
    """the calmest surface over the free vertices (biharmonic)"""
    A = adj(len(V), E); L = diags(np.asarray(A.sum(1)).ravel()) - A; Q = (L @ L).tocsr(); u, k = np.where(free)[0], np.where(~free)[0]
    V = V.copy(); V[u] = np.asarray(spsolve(Q[u][:, u].tocsc(), -(Q[u][:, k] @ V[k]))).reshape(-1, V.shape[1]); return V

def edges_of(Q):
    e = np.concatenate([Q[:, [i, (i + 1) % Q.shape[1]]] for i in range(Q.shape[1])]); return np.unique(np.sort(e, 1), axis=0)
def subdivide(n, Q, fine=None):
    """Catmull-Clark on a closed quad mesh, only on the chosen faces. Returns (S, T, src): new points = S @ points, triangles, and which quad each triangle came from.
    Faces beside the fine part take in the extra points, so there are no cracks."""
    nf = len(Q); fine = np.ones(nf, bool) if fine is None else fine
    H = np.concatenate([Q[:, [i, (i + 1) % 4]] for i in range(4)]); key, inv = np.unique(np.sort(H, 1), axis=0, return_inverse=True); ne = len(key); inv = inv.reshape(4, nf).T   # inv[f, i] = edge from corner i to i+1
    F = coo_matrix((np.full(nf * 4, .25), (np.repeat(np.arange(nf), 4), Q.ravel())), shape=(nf, n)).tocsr()
    ef = coo_matrix((np.ones(nf * 4), (inv.ravel(), np.repeat(np.arange(nf), 4))), shape=(ne, nf)).tocsr()
    ev = coo_matrix((np.ones(ne * 2), (np.repeat(np.arange(ne), 2), key.ravel())), shape=(ne, n)).tocsr(); bd = np.asarray(ef.sum(1)).ravel() < 2
    Ep = diags(np.where(bd, 0, .25)) @ (ev + ef @ F) + diags(np.where(bd, .5, 0)) @ ev
    val = np.asarray(ev.sum(0)).ravel(); vf = coo_matrix((np.ones(nf * 4), (Q.ravel(), np.repeat(np.arange(nf), 4))), shape=(n, nf)).tocsr(); I = diags(np.ones(n))
    onb = np.asarray(ev.T @ bd.astype(float)).ravel() > 0; nfv = np.maximum(np.asarray(vf.sum(1)).ravel(), 1)
    inner = diags(1 / val) @ (diags(1 / nfv) @ vf @ F + 2 * diags(1 / val) @ (ev.T @ (ev * .5)) + diags(val - 3) @ I)
    be = ev.T @ diags(bd.astype(float)) @ ev   # neighbours along the border
    border = .125 * be + diags(np.where(onb, .5, 0))
    Vp = diags(np.where(onb, 0, 1)) @ inner + diags(np.where(onb, 1., 0)) @ border
    S = vstack([Vp, Ep, F]).tocsr(); T = []; src = []
    efine = np.asarray(ef @ fine.astype(float)).ravel() > 0
    for f in range(nf):
        q, e = Q[f], inv[f]
        if fine[f]:
            c = n + ne + f
            for i in range(4): a, b, d = q[i], n + e[i], n + e[i - 1]; T += [(a, b, c), (a, c, d)]; src += [f, f]
        else:
            P = []; mid = None
            for i in range(4):
                P.append(q[i])
                if efine[e[i]]: mid = len(P) if mid is None else mid; P.append(n + e[i])
            k = mid or 0; P = P[k:] + P[:k]
            for i in range(1, len(P) - 1): T.append((P[0], P[i], P[i + 1])); src.append(f)
    T = np.array(T); src = np.array(src); used = np.unique(T); m = -np.ones(S.shape[0], int); m[used] = np.arange(len(used)); return S[used], m[T], src

def finest(S, T, src, near):
    """every triangle with all its points near gets a point halfway along each side, and those beside it take in the extra ones: for a crease, which can't be narrower than the triangles that lie across it. near = one yes or no for each point"""
    e = np.sort(np.r_[T[:, :2], T[:, 1:], T[:, [2, 0]]], 1); on = near[e].all(1); key = np.unique(e[on], axis=0); n = S.shape[0]; new = {(a, b): n + i for i, (a, b) in enumerate(key.tolist())}; T2, src2 = [], []
    for t, k in zip(T.tolist(), src.tolist()):
        m = [new.get((min(t[i], t[(i + 1) % 3]), max(t[i], t[(i + 1) % 3]))) for i in range(3)]; c = [i for i in range(3) if m[i] is not None]
        if len(c) == 3: q = [[t[0], m[0], m[2]], [m[0], t[1], m[1]], [m[2], m[1], t[2]], m]
        elif c: i = c[0]; q = [[t[i], m[i], t[(i + 2) % 3]], [m[i], t[(i + 1) % 3], t[(i + 2) % 3]]]
        else: q = [t]
        T2 += q; src2 += [k] * len(q)
    return vstack([S, (S[key[:, 0]] + S[key[:, 1]]) * .5]).tocsr(), np.array(T2, T.dtype), np.array(src2, src.dtype)
def finer(S, T, src, fine, near):
    """one more step of subdivide(), only on the quads of the fine part where near is true (one for each, in the order of quadsof()): a joint that bends far would show its corners. Round the edge the points stay, and the triangles beside it take in the extra ones"""
    at, Q = quadsof(T, src, fine); Q = Q[near]; n, nq = S.shape[0], len(Q); H = np.concatenate([Q[:, [i, (i + 1) % 4]] for i in range(4)]); key, inv, cnt = np.unique(np.sort(H, 1), axis=0, return_inverse=True, return_counts=True); ne = len(key); inv = inv.reshape(4, nq).T
    F = coo_matrix((np.full(nq * 4, .25), (np.repeat(np.arange(nq), 4), Q.ravel())), shape=(nq, n)).tocsr(); ef = coo_matrix((np.ones(nq * 4), (inv.ravel(), np.repeat(np.arange(nq), 4))), shape=(ne, nq)).tocsr(); ev = coo_matrix((np.ones(ne * 2), (np.repeat(np.arange(ne), 2), key.ravel())), shape=(ne, n)).tocsr(); on = cnt == 1
    E = diags(np.where(on, .5, .25)) @ ev + diags(np.where(on, 0, .25)) @ ef @ F; used = np.unique(np.r_[T[~np.isin(np.arange(len(T)), at[near])].ravel(), key[on].ravel()]); inner = np.zeros(n, bool); inner[Q.ravel()] = True; inner[used] = False
    vf = coo_matrix((np.ones(nq * 4), (Q.ravel(), np.repeat(np.arange(nq), 4))), shape=(n, nq)).tocsr(); val = np.maximum(np.asarray(vf.sum(1)).ravel(), 1)
    V = diags(np.where(inner, 1 / val, 0)) @ (diags(1 / val) @ vf @ F + diags(1 / val) @ ev.T @ ev + diags(val - 3.)) + diags(np.where(inner, 0, 1.))
    e, c = n + inv, n + ne + np.arange(nq); new = np.concatenate([np.stack([np.c_[Q[:, i], e[:, i], c], np.c_[Q[:, i], c, e[:, i - 1]]], 1) for i in range(4)], 1).reshape(-1, 3)
    mid = {tuple(k): n + i for i, k in enumerate(key) if on[i]}; keep = np.ones(len(T), bool); keep[at[near].ravel()] = False; T2, src2 = [], []
    for t, w in zip(T[keep].tolist(), src[keep].tolist()):
        p, k = [], 0
        for i in range(3):
            p.append(t[i]); m = mid.get((min(t[i], t[(i + 1) % 3]), max(t[i], t[(i + 1) % 3])))
            if m is not None: k = len(p); p.append(m)
        p = p[k:] + p[:k]
        for i in range(1, len(p) - 1): T2.append((p[0], p[i], p[i + 1])); src2.append(w)
    return (vstack([V, E, F]) @ S).tocsr(), np.r_[np.array(T2), new], np.r_[np.array(src2), np.repeat(src[at[near][:, 0]], 8)]
def quadsof(T, src, fine):
    """the quads that subdivide() made on the fine faces: which two triangles each one is, and its corners"""
    at = np.where(fine[src])[0].reshape(-1, 2); return at, np.c_[T[at[:, 0]], T[at[:, 1], 2]]

def normals(V, T):
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V)
    for i in range(3): np.add.at(N, T[:, i], f)
    return unit(N)
def quads2tris(V, Q):
    """splits each quad along its shorter diagonal"""
    a = np.linalg.norm(V[Q[:, 0]] - V[Q[:, 2]], axis=1) <= np.linalg.norm(V[Q[:, 1]] - V[Q[:, 3]], axis=1)
    return np.concatenate([np.where(a[:, None], Q[:, [0, 1, 2]], Q[:, [0, 1, 3]]), np.where(a[:, None], Q[:, [0, 2, 3]], Q[:, [1, 2, 3]])])

class Rays:
    """fast rays against one or more triangle meshes"""
    def __init__(s, *parts):
        from embreex import rtcore_scene; from embreex.mesh_construction import TriangleMesh
        V, T, k = [], [], 0
        for v, t in parts: V.append(v); T.append(t + k); k += len(v)
        s.V, s.T = np.concatenate(V).astype(np.float32), np.concatenate(T).astype(np.int32); s.scene = rtcore_scene.EmbreeScene(); TriangleMesh(s.scene, s.V, s.T)
        s.fn = unit(np.cross(s.V[s.T[:, 1]] - s.V[s.T[:, 0]], s.V[s.T[:, 2]] - s.V[s.T[:, 0]]))
    def dist(s, o, d, far=1e6):
        r = s.scene.run(np.asarray(o, np.float32), np.asarray(d, np.float32), query="DISTANCE"); return np.where(r > 1e5, far, r)
    def hit(s, o, d):
        """first hit: (point, normal towards the ray, hit?)"""
        o, d = np.atleast_2d(np.asarray(o, float)), np.atleast_2d(np.asarray(d, float)); d = np.broadcast_to(d, o.shape); i = s.scene.run(o.astype(np.float32), d.astype(np.float32)); t = s.dist(o, d); ok = i >= 0
        n = s.fn[np.maximum(i, 0)].astype(float); n = np.where(((n * d).sum(1) > 0)[:, None], -n, n); return o + d * np.where(ok, t, 0)[:, None], n, ok
_dirs = None
def ambient(rays, P, N, far=.16, k=96, off=.0012, chunk=20000):
    """how much light from all around reaches each point: 1 = open, 0 = deep in a fold"""
    r = np.random.default_rng(5); u, a = (np.arange(k) + .5) / k, np.arange(k) * 2.399963; h = np.sqrt(u); D = np.c_[h * np.cos(a), h * np.sin(a), np.sqrt(1 - u)]; out = np.empty(len(P))
    for c in range(0, len(P), chunk):
        p, n = P[c:c + chunk], N[c:c + chunk]; t = unit(np.cross(n, np.where(np.abs(n[:, :1]) < .8, [[1., 0, 0]], [[0, 1., 0]]))); b = np.cross(n, t); rot = r.uniform(0, 6.283, len(p)); cr, sr = np.cos(rot)[:, None], np.sin(rot)[:, None]; t, b = t * cr + b * sr, b * cr - t * sr
        d = (t[:, None] * D[None, :, :1] + b[:, None] * D[None, :, 1:2] + n[:, None] * D[None, :, 2:]).reshape(-1, 3); o = np.repeat(p + n * off, k, 0); q = rays.dist(o, d, 9).reshape(-1, k); out[c:c + chunk] = 1 - np.clip(1 - q / far, 0, 1).mean(1) if False else 1 - (np.clip(1 - q / far, 0, 1) ** .7).mean(1)
    return out
def beside_layers(V, T, N, a, rays, reach=.007):
    """the shade of a garment where one layer lies on another (a band, a pocket or a collar on the cloth). A point under the layer is black, but nobody sees it, and the points round the layer's edge are dark or light depending on where the net happens to have them: drawn as it is, the shade runs out from under the edge in small dark teeth. So the points underneath take the shade of the cloth beside them, only a little darker, and round the edge it is evened out: one soft shadow along the whole edge"""
    j = np.unique(np.round(V / 2e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True); k = j[2].reshape(-1); t = k[T]; m = len(j[1]); A = adj(m, edges_of(t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])])); near = np.maximum(np.asarray(A.sum(1)).ravel(), 1)
    o = (V + N * .0004).astype(np.float32); i = rays.scene.run(o, N.astype(np.float32)); own = connected_components(A)[1][k]; under = (own[rays.T[np.maximum(i, 0), 0]] != own) | ((rays.fn[np.maximum(i, 0)] * N).sum(1) > .3)      # another piece, or the back of the same cloth; the other side of a fold is no layer
    hid = (i >= 0) & under & (rays.dist(o, N, .05) < reach)
    if not hid.any() or hid.all(): return a
    n = np.bincount(k, ~hid, m); v = np.bincount(k, np.where(hid, 0, a), m) / np.maximum(n, 1); seen = n > 0; known = seen.copy()
    for _ in range(4): n = A @ (known * 1.); new = ~known & (n > 0); v[new] = (A @ (v * known))[new] / n[new]; known |= new
    v[~seen] *= .80; zone = ~seen | (A @ (~seen * 1.) > 0); zone = np.maximum(zone, .6 * (A @ (zone * 1.) > 0))
    for _ in range(5): v += (A @ v / near - v) * .6 * zone
    return np.where(known[k], v[k], a)
def hollows(V, T, N, it=(3, 14), dip=(.0012, .0045)):
    """how much each point lies in the bottom of a fold (0..1) and how much on its ridge (0..1), measured at two sizes of fold. `dip` = the depth in metres that counts as a full fold.
    Points in the same place count as one, so a seam between two pieces is no edge"""
    j = np.unique(np.round(V / 2e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True); k = j[2].reshape(-1); P = V[j[1]]; t = k[T]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])]; E = edges_of(t); n = np.zeros_like(P); np.add.at(n, k, N); n = unit(n); low = np.zeros(len(P)); high = np.zeros(len(P)); Q, done = P, 0
    for i, d in zip(it, dip): Q = lap(Q, E, 1., i - done, 1.); done = i; h = ((Q - P) * n).sum(1) / d; low = np.maximum(low, ss(-.15, 1.15, h)); high = np.maximum(high, ss(-.15, 1.15, -h))
    m = lap(np.c_[low, high], E, 1., 2, 1.); return m[k, 0], m[k, 1]
