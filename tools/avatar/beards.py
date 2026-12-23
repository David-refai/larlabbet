"""Beards and moustaches (grades 7-9): a sculpted layer that lies on the skin of the lower face.

A beard is a shell over the skin: the skin's triangles where it grows, each cut in four (`FINE` times), and every point pushed out along the
smoothed skin normal by the beard's thickness there; long beards also hang down below the chin. The thickness goes softly to nothing at the
edges, so the shell closes on the skin. Soft locks are cut into it, and the hair shader draws strands along the way the hair grows.

The file keeps very little, so phones load it fast: which skin triangles, the smoothed normals at their points, and for every point of the
finer mesh its thickness, how far it hangs, how much light reaches it, and which lock it is in and which way that runs (6 bytes). The app cuts the triangles the same way (`beard.ts`),
lays the points on the skin of the face that is shown, and so a beard follows every face, chin, mouth and body build without stored moves.

A style is a function of where a point is on the head, in degrees seen from the middle of the skull C (hair.py):
a = degrees round from the middle of the face, th = degrees down from the top. It returns (thickness, lane = which lock, turn = which way the lock runs: 0 = down, pi/2 = outwards) and how far it hangs, in millimetres."""
import numpy as np
from geom import ss, fall, unit, lap, normals, ambient, Rays
from hair import C, angles

FINE = 2                      # how many times every triangle is cut in four
H_STEP, G_STEP, ZERO = 1e-4, 5e-4, 20   # metres per step of the stored thickness and hang; ZERO = the stored thickness of nothing: below it a point lies under the skin, so the edge is a clean curve
S_STEP = 1 / 1024             # the lane a point lies in (which lock of hair), two bytes
DOWN = unit(np.array([0., -.30, -1.]))   # the way a long beard hangs: down and a little forwards

# ---------- drawing on the face: outlines and strokes in (a, th), one half, mirrored ----------
SQ = np.array([.80, 1.])                 # a degree round the head is a little shorter than a degree down
def _round(P, it=2):
    """an outline with its corners rounded"""
    P = np.asarray(P, float)
    for _ in range(it): Q = np.roll(P, -1, 0); P = np.stack([.75 * P + .25 * Q, .25 * P + .75 * Q], 1).reshape(-1, 2)
    return P
def area(a, th, pts, it=2):
    """how deep inside an outline a point is, in degrees (< 0 outside). The outline begins and ends at the middle of the face (a = 0)"""
    P = np.asarray(pts, float); P = _round(np.r_[P, P[::-1] * [-1, 1]], it) * SQ; X = np.c_[np.ravel(a), np.ravel(th)] * SQ; A, B = P, np.roll(P, -1, 0); d = np.full(len(X), 1e9); ins = np.zeros(len(X), bool)
    for p, q in zip(A, B):
        e = q - p; t = np.clip((X - p) @ e / max(e @ e, 1e-12), 0, 1); d = np.minimum(d, np.hypot(*(X - p - t[:, None] * e).T)); c = (p[1] > X[:, 1]) != (q[1] > X[:, 1]); ins ^= c & (X[:, 0] < p[0] + (X[:, 1] - p[1]) * e[0] / (e[1] if abs(e[1]) > 1e-12 else 1e-12))
    return np.where(ins, d, -d).reshape(np.shape(a))
def stroke(a, th, pts, n=70):
    """a lock of hair along a curve through (a, th, half width). Returns how deep inside, how far across (-1..1) and how far along (0..1)"""
    from scipy.interpolate import PchipInterpolator
    P = np.asarray(pts, float); k = np.r_[0, np.cumsum(np.hypot(*(np.diff(P[:, :2], axis=0) * SQ).T))]; k /= k[-1]; t = np.linspace(0, 1, n); C_ = PchipInterpolator(k, P)(t); Q, w = C_[:, :2] * SQ, C_[:, 2]; X = np.c_[np.ravel(a), np.ravel(th)] * SQ; best = np.full(len(X), -1e9); v, al = np.zeros(len(X)), np.zeros(len(X))
    for i in range(n - 1):
        e = Q[i + 1] - Q[i]; L = np.hypot(*e); u = np.clip((X - Q[i]) @ e / L ** 2, 0, 1); r = X - Q[i] - u[:, None] * e; ww = w[i] + (w[i + 1] - w[i]) * u; d = ww - np.hypot(*r.T); m = d > best; best[m] = d[m]; v[m] = ((e[0] * r[:, 1] - e[1] * r[:, 0]) / L / ww)[m]; al[m] = (t[i] + u * (t[i + 1] - t[i]))[m]
    q = np.shape(a); return best.reshape(q), np.clip(v, -1.5, 1.5).reshape(q), al.reshape(q)
def bulge(d, e):
    """a rounded edge: nothing at the outline, full thickness e degrees inside, and under the skin outside it"""
    t = np.clip(d / e, 0, 1); return np.where(d > 0, np.sqrt(1 - (1 - t) ** 2), 0) + np.where(d > 0, 0, np.maximum(d, -3) * .12)
def lane(a, th, w, wob=.12):
    """which lock a point of the beard lies in: locks about w degrees wide that wave a little on their way down, one of them in the middle (.5)"""
    return .5 + a / w + wob * np.sin(np.radians(th) * 11 + a * .06) + .04 * np.sin(np.radians(th) * 27 + a * .2)
def ragged(x): return .42 * np.sin(x * 9.7 + 1.3 * np.sin(x * 2.3)) * (.6 + .4 * np.sin(x * 4.1 + 2)) + .22 * np.sin(x * 23.3 + 2 * np.sin(x * 3.7)) - .12      # uneven hair tips along an edge
def tuft(s): return np.abs(np.sin(np.pi * s))                                                          # 1 on the middle of a lock, 0 between two

# ---------- the pieces ----------
def beard(a, th, d, mm, edge, w=8., depth=.25, spike=.7, wob=.12):
    """a piece of beard: d = how deep inside its outline. The outline ends in small tufts (spike, degrees), the locks are cut in between"""
    s = lane(a, th, w, wob); f = tuft(s); d = d + spike * ragged(a / w); return mm * bulge(d, edge) * np.where(d > 0, 1 - depth * (1 - f ** .55) * ss(0, edge, d), 1), s, np.zeros_like(s)
def moustache(a, th, pts, mm, depth=.22):
    """two lobes from under the nose; the locks run out along them"""
    d, v, t = stroke(a, th, pts); s = 20 + v * 1.5 + .25 * np.sin(t * 9); h = mm * bulge(d + .22 * (tuft(s * 2) - .5) * ss(.1, .5, t) * ss(1, .7, t), 1.7) * np.where(d > 0, 1 - depth * (1 - tuft(s) ** .6), 1) * np.where(d > 0, 1 - .16 * np.exp(-(a / 1.6) ** 2), 1)
    i = 1e-2; P = np.asarray(pts, float); k = np.r_[0, np.cumsum(np.hypot(*(np.diff(P[:, :2], axis=0) * SQ).T))]; k /= k[-1]; q = np.stack([np.interp(np.clip(t + i, 0, 1), k, P[:, c]) - np.interp(np.clip(t - i, 0, 1), k, P[:, c]) for c in (0, 1)]); return h, s, np.arctan2(q[0] * SQ[0], q[1])
def over(x, y, gap=1.1):
    """y lies on top of x, with a shadow line between them"""
    h = np.where(y[0] > 0, y[0] + .72 * np.maximum(x[0], 0), np.where(x[0] > 0, x[0] * (1 - .28 * ss(-.12 * gap, 0, y[0])), np.maximum(x[0], y[0]))); m = y[0] > 0; return h, np.where(m, y[1], x[1]), np.where(m, y[2], x[2])
def join(x, y): m = y[0] > x[0]; return np.maximum(x[0], y[0]), np.where(m, y[1], x[1]), np.where(m, y[2], x[2])

# ---------- outlines, after David's sheet of ten (2026-12-23) ----------
# The upper lip bulges forwards in the middle, so a line with the same th all the way sinks about 7 mm there and a moustache drawn on it looks like
# the top of a heart. A moustache therefore starts higher in the middle (th 119, between nose and lip) and falls all the way out (th 124 at a = 21).
SOUL = [(0, 130.8), (8, 130.8), (5.5, 133), (7.5, 135.1)]                                                # the tuft under the lower lip and its narrow neck
def cheeks(low): return [(0, 119.5), (18, 121.8), (26, 125), (34, 126.2), (45, 125.4), (57, 121), (64, 114), (69, 104), (75, 95), (80, 88), (88, 88), *low]      # a full beard: the cheek line, the sideburn, and back under the jaw
WINDOW = [(0, 117), (20, 118), (24.5, 125), (25, 131), (20, 135), (10, 136.6), (6.5, 135), (4.5, 133), (7, 130.8), (0, 130.6)]        # the skin round the mouth, on both sides of the tuft
def around(a, th, mm): return moustache(a, th, [(0, 119.1, 1.5), (7, 119.9, 1.45), (14, 121.0, 1.5), (20, 122.6, 1.6), (25, 125, 1.7), (28, 129, 2.0), (28, 133.5, 2.3), (25.5, 138, 2.8)], mm)          # a moustache that goes on down round the mouth

# ---------- the styles: (thickness and its lane and direction, hang) of (a, th); millimetres ----------
def st_short(a, th):              # kort skägg (2)
    d = np.minimum(area(a, th, cheeks([(88, 116), (72, 133), (42, 145), (0, 148)])), -area(a, th, WINDOW)); return join(beard(a, th, d, 6.5 * (.5 + .5 * ss(100, 130, th)), 3, 6, .16, .5), around(a, th, 6)), 0 * a
def st_full(a, th):               # helskägg (3)
    w = [(0, 117), (20, 118), (22, 128), (20, 132), (14, 133.6), (10, 133), (9, 131.4), (0, 131)]; d = np.minimum(area(a, th, cheeks([(88, 120), (72, 136), (42, 147), (0, 152)])), -area(a, th, w)); b = beard(a, th, d, 15 * (.38 + .62 * ss(98, 134, th)), 6, 9, .34, 1.1)
    return over(b, moustache(a, th, [(0, 119.2, 1.7), (7, 120.1, 1.9), (14, 121.4, 2.2), (22, 124.2, 2.1), (28, 127, 1.5), (33, 129, .3)], 7.5)), 24 * ss(130, 148, th) * fall(a, 4, 52) * ss(153, 146, th) * (.88 + .12 * tuft(b[1]))
def st_long(a, th):               # långt skägg (4)
    w = [(0, 117), (20, 118), (23, 127), (20, 131), (14, 132), (11, 130.8), (0, 130.6)]; d = np.minimum(area(a, th, cheeks([(88, 122), (72, 138), (42, 149), (0, 154)])), -area(a, th, w)); b = beard(a, th, d, 19 * (.36 + .64 * ss(98, 134, th)), 7, 9, .36, 1.2)
    return over(b, moustache(a, th, [(0, 119.2, 1.8), (7, 120.2, 2.1), (14, 121.6, 2.5), (22, 124.2, 2.5), (30, 127.4, 1.8), (36, 128.3, 1), (40, 127, .2)], 8.5)), 84 * ss(126, 150, th) * fall(a, 2, 78) * ss(155, 147, th) * (.90 + .10 * tuft(b[1]))
def st_circle(a, th):             # cirkelskägg (5)
    d = area(a, th, [*SOUL, (13, 136.6), (20, 135), (26, 131), (30, 131), (30, 137), (24.5, 141.4), (14, 143.8), (0, 144.4)]); return join(beard(a, th, d, 6.5, 3, 6, .18, .5), around(a, th, 6)), 0 * a
def st_chinstrap(a, th):          # kantskägg (6)
    d = area(a, th, [(0, 134.6), (7, 135.4), (18, 135.8), (30, 133), (45, 127.6), (59, 119.4), (70, 106), (76, 95), (79, 87), (88, 87), (88.5, 101), (84, 115), (74, 128.5), (61, 137), (45, 142), (30, 144.6), (15, 145.6), (0, 146)]); return beard(a, th, d, 6.2 * (.6 + .4 * fall(a, 30, 78)), 3.2, 6, .18, .8), 0 * a
def st_mous(a, th):               # mustasch (7)
    return moustache(a, th, [(0, 119.2, 1.75), (7, 120.1, 2.0), (14, 121.8, 2.6), (21, 124, 2.8), (26.5, 126, 2.1), (30, 127, 1.1)], 8), 0 * a
def st_vandyke(a, th):            # spetsskägg (8)
    d = area(a, th, [*SOUL, (13, 136.2), (19, 135), (27.5, 131), (27, 135.5), (21, 140), (13, 143.4), (6, 146.5), (0, 149)]); b = beard(a, th, d, 8, 3.2, 6.5, .24, .6)
    return over(b, moustache(a, th, [(0, 119.2, 1.5), (7, 120.1, 1.7), (14, 121.6, 2.15), (21, 123.9, 2.1), (28, 126, 1.5), (33.5, 125.5, .9), (37, 123.2, .4)], 6.5)), 20 * ss(134, 143, th) * ss(150, 143, th) * fall(a, 0, 17)
def st_anchor(a, th):             # ankarskägg (9)
    d = area(a, th, [*SOUL, (13, 136.6), (19, 135.4), (24, 132), (27, 134.2), (36, 132.4), (48, 128), (59, 121), (68, 112.5), (66, 123), (58, 132.5), (47, 139), (34, 142.6), (20, 144.6), (0, 145.4)]); return over(beard(a, th, d, 6.2 * (.5 + .5 * fall(a, 24, 58)), 2.8, 5, .20, .7), moustache(a, th, [(0, 119.1, 1.3), (7, 119.9, 1.3), (14, 121.0, 1.4), (21, 123.2, 1.4), (26, 126, 1.3), (27.5, 129.2, .6)], 5)), 0 * a
def st_soul(a, th):               # hakskägg (10): a tuft under the lip and, apart from it, a small beard on the chin
    d = np.maximum(area(a, th, [(0, 130.8), (8, 130.8), (6.4, 132.8), (3, 134.8), (0, 135.4)]), area(a, th, [(0, 137.6), (10, 137.4), (18, 136.2), (22.5, 134.6), (23, 137.5), (20, 141), (12, 143.8), (0, 144.6)])); return beard(a, th, d, 5.8, 2.6, 5, .20, .7), 2 * ss(138, 143, th) * fall(a, 4, 16)
# the number saved in a look -> its piece (1 = stubble is drawn by the skin shader, not here); new styles go last
STYLES = {2: ("mous", st_mous), 3: ("soul", st_soul), 4: ("short", st_short), 5: ("full", st_full), 6: ("long", st_long), 7: ("circle", st_circle), 8: ("chin", st_chinstrap), 9: ("vandyke", st_vandyke), 10: ("anchor", st_anchor)}

# ---------- the shell (beard.ts does the same sums) ----------
def finer(V, T, N, A):
    """every triangle into four; a new point halfway along each edge, with the edge's first point as its skin point"""
    e = np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1); u, inv = np.unique(e, axis=0, return_inverse=True); m = len(V) + np.arange(len(u)); inv = inv.reshape(3, -1).T
    V2 = np.r_[V, (V[u[:, 0]] + V[u[:, 1]]) / 2]; N2 = np.r_[N, unit(N[u[:, 0]] + N[u[:, 1]])]; A2 = np.r_[A, A[u[:, 0]]]; a, b, c = T.T; ab, bc, ca = m[inv[:, 0]], m[inv[:, 1]], m[inv[:, 2]]
    return V2, np.r_[np.c_[a, ab, ca], np.c_[ab, b, bc], np.c_[ca, bc, c], np.c_[ab, bc, ca]], N2, A2
def shell(P, T, Ns, style, out):
    """P, T: the skin, numbered as the file stores it; Ns: smoothed normals; out: 1 where the skin is the outside of the face.
    Returns the stored values and, to look at, the finished points and triangles"""
    az, th = angles(unit(P - C)); h0 = style(np.abs(az), th)[0][0]; tri = np.where(((h0 > -.15) & (out > .5))[T].any(1) & (P[T][:, :, 2].min(1) > 1.20))[0]
    t = T[tri]; ids = np.unique(t); re = np.full(len(P), -1); re[ids] = np.arange(len(ids)); t = re[t]; nb = np.round(Ns[ids] * 127).astype(np.int8); V, N, A = P[ids], unit(nb / 127.), ids.copy()
    for _ in range(FINE): V, t, N, A = finer(V, t, N, A)
    az, th = angles(unit(V - C)); a = np.abs(az); (h, lane_, turn), g = style(a, th); hq = np.clip(np.round(h * .001 / H_STEP) + ZERO, 0, 255).astype(np.uint8); gq = np.clip(np.round(np.where(h > 0, g, 0) * .001 / G_STEP), 0, 255).astype(np.uint8)
    O = V + N * ((hq.astype(float) - ZERO) * H_STEP)[:, None] + DOWN * (gq * G_STEP)[:, None]; tk = t[(hq[t] > ZERO).any(1)]
    ao = np.ones(len(O)); used = np.unique(tk); ao[used] = ambient(Rays((O, tk), (P, T)), O[used] + N[used] * .0006, normals(O, tk)[used], far=.05, k=48, off=.0015); ao[hq <= ZERO] = .7
    sq = np.clip(np.round(lane_ / S_STEP), 0, 65535).astype(np.uint16); return dict(tri=tri, nb=nb, v=np.c_[hq, gq, np.round(np.clip(ao * 1.15, 0, 1) * 255).astype(np.uint8), np.round(np.clip(turn / np.pi, 0, 1) * 255).astype(np.uint8)], s=sq), (O, tk, A)

def add(pk, items, P, T, inm, only=None, log=print):
    """puts every beard in the file. P, T = the skin as it is stored (only its kept triangles); inm = 1 inside the mouth"""
    ids, first = np.unique(T.reshape(-1), return_index=True); order = ids[np.argsort(first)]; num = np.full(len(P), -1); num[order] = np.arange(len(order))   # the skin's points in the order pack.py stores them
    Pn, Tn = P[order], num[T]; E = np.unique(np.sort(np.r_[Tn[:, [0, 1]], Tn[:, [1, 2]], Tn[:, [2, 0]]], 1), axis=0); N = normals(Pn, Tn); Ns = unit(lap(N, E, (Pn[:, 2] > 1.25).astype(float), 30))
    out = (1 - inm[order]) * ((N * unit(Pn - C)).sum(1) > .15)
    for k, (name, f) in STYLES.items():
        n = "beard-" + name
        if only and n not in only: continue
        d, (O, t, _) = shell(Pn, Tn, Ns, f, out)
        pk.meshes[n] = dict(beard=dict(fine=FINE, tri=pk._add(d["tri"].astype(np.uint16).reshape(-1, 1)), nt=len(d["tri"]), nb=pk._add(d["nb"]), nv=len(d["nb"]), v=pk._add(d["v"]), s=pk._add(d["s"].reshape(-1, 1)), n=len(d["v"]), zero=ZERO, ss=S_STEP, hs=H_STEP, gs=G_STEP, down=[float(DOWN[0]), float(DOWN[2]), float(-DOWN[1])]))
        items[n] = dict(slot="beard", mat="hair", shine=.35); log(n, O, t)
