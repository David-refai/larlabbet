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
H_STEP, G_STEP, ZERO = 1e-4, 5e-4, 24   # metres per step of the stored thickness and hang; ZERO = the stored thickness of nothing: below it a point lies under the skin, so the edge is a clean curve
S_STEP, MIRROR = 1 / 1024, 44 # the lane a point lies in (which lock of hair), two bytes; lanes round MIRROR (moustaches) are the same on both sides of the face, the others count on from left to right
DOWN = unit(np.array([0., -.30, -1.]))   # the way a long beard hangs: down and a little forwards

# ---------- drawing on the face: outlines in (a, th), one half, mirrored ----------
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
def bulge(d, e, mm):
    """a rounded edge: nothing at the outline, mm thick e degrees inside, and as steeply under the skin outside it, so that the edge on the skin is a clean curve"""
    return np.where(d > 0, mm * np.sin(np.pi / 2 * np.clip(d / e, 0, 1)), np.maximum(np.maximum(mm * np.pi / 2 / e, .8) * d, -12))
def lane(a, th, w, wob=.07):
    """which lock a point of the beard lies in: locks about w degrees wide that wave a little on their way down, one of them in the middle (.5)"""
    return .5 + a / w + wob * np.sin(np.radians(th) * 11 + a * .06) + .04 * np.sin(np.radians(th) * 27 + a * .2)
def ragged(x): return .42 * np.sin(x * 9.7 + 1.3 * np.sin(x * 2.3)) * (.6 + .4 * np.sin(x * 4.1 + 2)) + .22 * np.sin(x * 23.3 + 2 * np.sin(x * 3.7)) - .12      # uneven hair tips along an edge
def tips(a): return np.maximum((.4 + .6 * ss(6, 11, a)) * fall(a, 15, 21), ss(30, 35, a) * (1 - .8 * ss(61, 67, a)))      # ... where the edge lies across the hair: not down beside the mouth, and hardly in front of the ears
def tuft(s): return np.abs(np.sin(np.pi * s))                                                          # 1 on the middle of a lock, 0 between two
def point(s): return 1 - np.abs(2 * (s % 1) - 1)                                                       # the same, with straight sides: for the tips at the bottom

# ---------- as seen from the front: millimetres out from the middle and up from 1.30 m ----------
# On this face the nose ends at 128 and the chin at 27. The upper lip runs from (0, 105) to the corner of the mouth at (50, 109), and the mouth line sags to 95 in the middle: it smiles.
FACE = []                                                                                              # the start face: add() puts it here
def front(pts):
    """places on the start face, given as seen from the front -> (a, th)"""
    q = np.asarray(pts, float) / 1000; o = np.c_[q[:, 0], np.full(len(q), -.6), 1.3 + q[:, 1]]; y = -.6 + np.min([FACE[0].dist(o + [0, 0, k], np.tile([0., 1, 0], (len(q), 1)), 1.) for k in (-.0025, 0, .0025)], 0)      # the nearest of three, so that none slips in between the lips
    return [tuple(p) for p in np.stack(angles(unit(np.c_[q[:, 0], y, o[:, 2]] - C)), 1)]
def even(pts, n=36):
    """a smooth curve through a few points, as n points at even distances"""
    from scipy.interpolate import PchipInterpolator
    P = np.asarray(pts, float); k = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; Q = PchipInterpolator(k, P)(np.linspace(0, k[-1], 400)); l = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; return np.stack([np.interp(np.linspace(0, l[-1], n), l, Q[:, c]) for c in (0, 1)], 1)

# ---------- the pieces ----------
def beard(a, th, d, mm, edge, w=8., depth=.25, spike=.7, wob=.07):
    """a piece of beard: d = how deep inside its outline. The outline ends in small tufts (spike, degrees), the locks are cut in between"""
    s = lane(a, th, w, wob); f = tuft(s); d = d + spike * tips(a) * ragged(a / w); return bulge(d, edge, mm) * np.where(d > 0, 1 - depth * (1 - f ** .55) * ss(0, edge, d), 1), s, np.zeros_like(s)
class Lobes:
    """a moustache, seen from the front: its upper and lower edge from the middle to the tip. Both begin with a small v: the parting under the nose, and the bit of skin over the middle of the lip"""
    def __init__(s, top, low): s.top, s.low = top, low
    def lay(s): return np.array(front(even(s.top))), np.array(front(even(s.low)))
    def mid(s, k=7, upto=1.): M = sum(s.lay()) / 2; return [tuple(p) for p in M[np.linspace(0, (len(M) - 1) * upto, k).astype(int)]]
    def place(s, a, th, A, B):
        """where in the moustache a point is: how far along (t, 0 = the parting, 1 = the tip) and how far down (v, -1 = the upper edge, 1 = the lower)"""
        X = np.c_[np.ravel(a), np.ravel(th)] * SQ; L = B - A; n = len(A); side = L[:, 0] * (X[:, 1:] - A[:, 1]) - L[:, 1] * (X[:, :1] - A[:, 0]); best = np.full(len(X), 1e9); t, v = np.ones(len(X)), np.zeros(len(X))
        for i in range(n - 1):       # between which two lines from edge to edge
            p, r = side[:, i], side[:, i + 1]; u = np.clip(p / np.where(np.abs(p - r) > 1e-12, p - r, 1e-12), 0, 1); a0 = A[i] + u[:, None] * (A[i + 1] - A[i]); l = L[i] + u[:, None] * (L[i + 1] - L[i]); w = 2 * ((X - a0) * l).sum(1) / np.maximum((l * l).sum(1), .02) - 1
            c = a0 + l * (np.clip(w, -1, 1)[:, None] + 1) / 2; far = np.hypot(*(X - c).T); m = far < best - 1e-9; best[m] = far[m]; t[m] = (i + u[m]) / (n - 1); v[m] = w[m]
        return t.reshape(np.shape(a)), np.clip(v, -1.6, 1.6).reshape(np.shape(a))
    def __call__(s, a, th, mm, edge=2.3, locks=9., depth=.20, part=.24):
        """the locks fan out from the parting, down and outwards, and run together at the tip"""
        A, B = s.lay(); d = area(a, th, np.r_[A, B[::-1]], 1); A, B = A * SQ, B * SQ; t, v = s.place(a, th, A, B); n = MIRROR + 1.2 * v - locks * (1 - (1 - t) ** 1.7) / 1.7 + .08 * np.sin(t * 17 + v * 2)
        h = bulge(d + .20 * (tuft(n) - .6) * ss(-.2, .6, v) * ss(.04, .2, t) * ss(1, .8, t), edge, mm * (1 - .5 * ss(.5, 1, t))) * np.where(d > 0, (1 - depth * (.35 + .65 * ss(.10, .45, t)) * (1 - tuft(n) ** .6)) * (1 - part * np.exp(-(a / 1.5) ** 2)), 1)
        k = np.linspace(0, 1, len(A)); at = lambda Q: np.stack([np.interp(t, k, Q[:, c]) for c in (0, 1)]); q = (at(np.gradient(A, axis=0)) * (1 - v) / 2 + at(np.gradient(B, axis=0)) * (1 + v) / 2) * (len(A) - 1) * 1.2 + at(B - A) / 2 * locks * (1 - t) ** .7      # the way along a lock: where n stays the same
        return h, n, np.clip(np.arctan2(q[0], q[1]), 0, np.pi)
def over(x, y):
    """y lies on top of x, in a soft hollow with a shadow along its edge"""
    h = np.where(y[0] > 0, y[0] + .74 * np.maximum(x[0], 0), np.where(x[0] > 0, x[0] * (1 - .26 * ss(-10, 0, y[0])), np.maximum(x[0], y[0]))); m = y[0] > 0; return h, np.where(m, y[1], x[1]), np.where(m, y[2], x[2]), np.where(x[0] > 0, .45 * np.exp(-(np.where(m, y[0], y[0] / 2.5) / 1.3) ** 2), 0)
def join(x, y): m = y[0] > x[0]; return np.maximum(x[0], y[0]), np.where(m, y[1], x[1]), np.where(m, y[2], x[2])

# ---------- outlines after David's sheet of ten (2026-12-23), with its proportions between nose, mouth and chin ----------
RING = Lobes([(0, 121), (4.5, 123), (11, 125.2), (21, 125.4), (34, 123.6), (47, 119.6), (59, 112.5), (68, 103), (72.5, 92), (72.5, 80)], [(0, 107.6), (4, 106.6), (9, 107.2), (19, 108.4), (30, 109.2), (41, 109.6), (50, 110.2), (57, 106.5), (60.5, 98), (59, 86), (54, 76)])      # goes on down round the mouth
SEVEN = Lobes([(0, 121.5), (5, 123.6), (13, 125.6), (22, 125.6), (33, 123.4), (45, 119.6), (56, 115), (65, 109.8), (71.5, 104), (74, 99)], [(0, 106.6), (5, 103.4), (12, 100.4), (20, 99.6), (29, 101.4), (38, 104.2), (45, 105.4), (51, 102.8), (58, 98), (65, 95), (71, 95.4), (74, 99)])
CURLED = Lobes([(0, 121), (5, 123.4), (13, 125.8), (23, 125.4), (36, 121.8), (50, 116), (63, 111), (75, 108.8), (85, 110.5), (91, 114.5), (95, 120)], [(0, 106.8), (5.5, 103.8), (13, 100.8), (23, 100.4), (33, 102.4), (42, 104.6), (49, 104.6), (56, 102.2), (65, 100.8), (76, 101.5), (86, 105.5), (93, 112.5), (95, 120)])
THIN = Lobes([(0, 121), (4.5, 123), (10, 125), (20, 125.2), (33, 123), (46, 118.5), (57, 112), (65.5, 103.5), (68.5, 95), (67.5, 88.5), (64.5, 86)], [(0, 107.6), (4, 106.5), (9, 107), (19, 108.2), (30, 109), (41, 109.4), (49.5, 108), (55, 103), (58.5, 96), (61, 89), (64.5, 86)])
THICK = Lobes([(0, 121), (5, 123.4), (13, 125.6), (25, 125), (39, 121), (52, 114), (63, 105), (73, 95), (79, 86), (78.5, 82)], [(0, 106.8), (4.5, 103.8), (11, 100.4), (19, 99.4), (28, 100.8), (37, 103.6), (45, 104.6), (51, 101), (57, 93.5), (64, 86.5), (72, 82.5), (78.5, 82)])
WIDE = Lobes([(0, 120.6), (5, 123.4), (14, 126), (27, 125.2), (41, 120), (54, 111), (65, 101), (75, 93), (83, 89.5), (90, 90.5)], [(0, 106.8), (4, 103.8), (10, 100), (18, 98.6), (27, 99.8), (36, 102.8), (44, 104.2), (50, 101.8), (56, 94.5), (63, 86.5), (71, 82), (79, 81.5), (86, 85), (90, 90.5)])
TUFT = [(0, 76.5), (19.5, 77.5), (10.5, 69), (16, 61.3)]                                             # the tuft under the lower lip and its narrow neck
def cheeks(m, k, line, low):
    """a full beard: from the moustache m (as far as k along it) out along the cheek line, up in front of the ear as a narrow sideburn (`side` in shade.ts draws the hair above it just as narrow), and back under the jaw"""
    return [*m.mid(6, k), *front(line), (48, 125.6), (56, 122.2), (62.5, 118), (68, 113), (72.4, 107.5), (75, 101.5), (75.6, 95), (75.6, 84), (87.5, 84), (88, 104), *low]
def window(m, k, line): return [*m.mid(6, k), *front(line)]                                            # the skin round the mouth, on both sides of the tuft
def burns(a, th, d):
    """in front of the ear a beard ends in single tips, the longest of them by the ear. From them and up to the hair of the head, short hairs are drawn on the skin (`burn` in shade.ts), so that the two grow together"""
    t = 1 - np.abs(2 * ((a / 3.3 + .35 * np.sin(a * .9)) % 1) - 1); return np.minimum(d, (th - 110 + 14 * t * (.7 + .3 * np.sin(a * 1.7)) * ss(72, 79, a)) * .35)
def thin(th, low=136): return .12 + .88 * ss(100, low, th)                                             # ... and it is thin there

# ---------- the styles: (thickness and its lane and direction, hang) of (a, th); millimetres ----------
def st_short(a, th):              # kort skägg (2)
    d = np.minimum(area(a, th, cheeks(RING, .62, [(73, 89), (80, 97), (94, 110)], [(90, 116), (72, 133), (42, 145), (0, 148)])), -area(a, th, window(RING, .55, [(60.5, 96), (59, 86), (53.5, 76), (44, 68), (35, 62.5), (26, 60.5), *TUFT[::-1]]))); return join(beard(a, th, burns(a, th, d), 6.5 * np.maximum(thin(th), fall(a, 40, 60)), 3, 6, .16, .5), RING(a, th, 6)), 0 * a
def st_full(a, th):               # helskägg (3)
    d = np.minimum(area(a, th, cheeks(THICK, .8, [(79, 92), (88, 103), (96, 113)], [(90, 120), (72, 136), (42, 147), (0, 152)])), -area(a, th, window(THICK, .5, [(58, 94), (57, 84), (52, 75), (44, 67), (35, 64), (24, 65.5), (21, 69), (17, 76), (0, 76)]))); b = beard(a, th, burns(a, th, d), 15 * np.maximum(thin(th), .75 * fall(a, 36, 60)), 6, 9, .34, 1.1)
    return over(b, THICK(a, th, 7.5)), 24 * ss(0, 4, d) * ss(130, 148, th) * fall(a, 4, 52) * ss(153, 146, th) * (.74 + .26 * point(b[1]))
def st_long(a, th):               # långt skägg (4)
    d = np.minimum(area(a, th, cheeks(WIDE, .75, [(82, 92), (89, 102), (97, 113)], [(90, 122), (72, 138), (42, 149), (0, 154)])), -area(a, th, window(WIDE, .45, [(56, 92), (55.5, 83), (51, 74), (43, 67), (34, 64), (24, 65.5), (21, 69), (17, 76.5), (0, 76.5)]))); b = beard(a, th, burns(a, th, d), 19 * np.maximum(thin(th), .75 * fall(a, 36, 60)), 7, 9, .36, 1.2)
    return over(b, WIDE(a, th, 8.5)), 84 * ss(0, 6, d) * ss(126, 150, th) * fall(a, 2, 78) * ss(155, 147, th) * (.82 + .18 * point(b[1]))
def st_circle(a, th):             # cirkelskägg (5)
    d = area(a, th, [*front([*TUFT, (26, 60.5), (35, 62.5), (44, 68), (53.5, 76), (59, 86), (72.5, 86)]), (31, 135), (29, 138.6), (23, 141.6), (13, 143.8), (0, 144.6)]); return join(beard(a, th, d, 6.5, 3, 6, .18, .5), RING(a, th, 6)), 0 * a
def st_chinstrap(a, th):          # kantskägg (6)
    d = area(a, th, [(0, 134.6), (7, 135.4), (18, 135.8), (30, 133.2), (45, 128.4), (56, 123.6), (64.5, 117.5), (71, 110.5), (74.6, 103.5), (75.6, 96), (75.6, 84), (87.5, 84), (87.5, 101), (85, 115), (74, 128.5), (61, 137), (45, 142), (30, 144.6), (15, 145.6), (0, 146)]); return beard(a, th, burns(a, th, d), 6.2 * thin(th, 130), 3.2, 6, .18, .8), 0 * a
def st_mous(a, th): return SEVEN(a, th, 8), 0 * a                                                      # mustasch (7)
def st_vandyke(a, th):            # spetsskägg (8)
    d = area(a, th, [*front([*TUFT, (22, 57.5), (34, 58.5), (44, 61.5), (51, 66)]), (23.8, 135), (26.6, 137.5), (22.5, 141), (13.5, 144.2), (6, 146.8), (0, 149.4)]); b = beard(a, th, d, 8, 3.2, 6.5, .24, .6)
    return over(b, CURLED(a, th, 7)), 20 * ss(0, 3, d) * ss(134, 143, th) * ss(150, 143, th) * fall(a, 0, 17)
def st_anchor(a, th):             # ankarskägg (9)
    d = area(a, th, [*front([*TUFT, (22, 57.5), (35, 58.5), (47, 61)]), (22.5, 136.6), (25, 134), (29, 138), (38, 136.6), (47, 134), (56, 130.4), (63.5, 125.5), (62.5, 131), (56, 136.5), (46, 140.5), (34, 143.2), (20, 144.9), (0, 145.7)]); return over(beard(a, th, d, 6.2 * (.5 + .5 * fall(a, 24, 58)), 2.8, 5, .20, .7), THIN(a, th, 5.5)), 0 * a
def st_soul(a, th):               # hakskägg (10): a tuft under the lip and, apart from it, a small beard on the chin
    d = np.maximum(area(a, th, [(0, 130.8), (8, 130.8), (6.4, 132.8), (3, 134.8), (0, 135.4)]), area(a, th, [(0, 137.6), (10, 137.4), (18, 136.2), (22.5, 134.6), (23, 137.5), (20, 141), (12, 143.8), (0, 144.6)])); return beard(a, th, d, 5.8, 2.6, 5, .20, .7), 2 * ss(138, 143, th) * fall(a, 4, 16)
# the number saved in a look -> its piece (1 = stubble is drawn by the skin shader, not here); new styles go last
STYLES = {2: ("mous", st_mous), 3: ("soul", st_soul), 4: ("short", st_short), 5: ("full", st_full), 6: ("long", st_long), 7: ("circle", st_circle), 8: ("chin", st_chinstrap), 9: ("vandyke", st_vandyke), 10: ("anchor", st_anchor)}

# ---------- the shell (beard.ts does the same sums) ----------
def finer(V, T, N):
    """every triangle into four, with a new point halfway along each edge"""
    e = np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1); u, inv = np.unique(e, axis=0, return_inverse=True); m = len(V) + np.arange(len(u)); inv = inv.reshape(3, -1).T
    V2 = np.r_[V, (V[u[:, 0]] + V[u[:, 1]]) / 2]; N2 = np.r_[N, unit(N[u[:, 0]] + N[u[:, 1]])]; a, b, c = T.T; ab, bc, ca = m[inv[:, 0]], m[inv[:, 1]], m[inv[:, 2]]
    return V2, np.r_[np.c_[a, ab, ca], np.c_[ab, b, bc], np.c_[ca, bc, c], np.c_[ab, bc, ca]], N2
def shell(P, T, Ns, style, out):
    """P, T: the skin, numbered as the file stores it; Ns: smoothed normals; out: 1 where the skin is the outside of the face.
    Returns the stored values and, to look at, the finished points and triangles"""
    def cut(tri):
        t = T[tri]; ids = np.unique(t); re = np.full(len(P), -1); re[ids] = np.arange(len(ids)); t = re[t]; nb = np.round(Ns[ids] * 127).astype(np.int8); V, N = P[ids], unit(nb / 127.)
        for _ in range(FINE): V, t, N = finer(V, t, N)
        return V, t, N, nb
    az, th = angles(unit(P - C)); h0 = style(np.abs(az), th)[0][0]; tri = np.where(((h0 > -11) & (out > .5))[T].any(1) & (P[T][:, :, 2].min(1) > 1.20))[0]
    V, t, N, nb = cut(tri); az, th = angles(unit(V - C)); some = (style(np.abs(az), th)[0][0] * .001 / H_STEP > .5)[t].any(1); tri = tri[np.unique(np.where(some)[0] % len(tri))]; V, t, N, nb = cut(tri)      # only the triangles with a bit of the beard on them
    az, th = angles(unit(V - C)); a = np.abs(az); (h, lane_, turn, *dark), g = style(a, th); E = np.unique(np.sort(np.r_[t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]], 1), axis=0)
    h = np.maximum(h + np.clip(((lap(V, E, (h > 0) * 1., 60) - V) * N).sum(1) * 1000, -2, 2) * ss(0, 1.2, h), np.minimum(h, h * .4))      # the hair evens out the small bumps and flat triangles of the skin under it
    hq = np.clip(np.round(h * .001 / H_STEP) + ZERO, 0, 255).astype(np.uint8); gq = np.clip(np.round(np.where(h > 0, g, 0) * .001 / G_STEP), 0, 255).astype(np.uint8)
    O = V + N * ((hq.astype(float) - ZERO) * H_STEP)[:, None] + DOWN * (gq * G_STEP)[:, None]; tk = t[(hq[t] > ZERO).any(1)]
    ao = np.ones(len(O)); used = np.unique(tk); ao[used] = .25 + .75 * ambient(Rays((O, tk), (P, T)), O[used] + N[used] * .0006, normals(O, tk)[used], far=.05, k=48, off=.0015); ao[hq <= ZERO] = .8; ao = lap(ao[:, None], E, (hq > ZERO) * 1., 3)[:, 0] * (1 - (dark[0] if dark else 0))
    sq = np.clip(np.round(lane_ / S_STEP), 0, 65535).astype(np.uint16); return dict(tri=tri, nb=nb, v=np.c_[hq, gq, np.round(np.clip(ao * 1.15, 0, 1) * 255).astype(np.uint8), np.round(np.clip(turn / np.pi, 0, 1) * 255).astype(np.uint8)], s=sq), (O, tk)

def add(pk, items, P, T, inm, only=None, log=print):
    """puts every beard in the file. P, T = the skin as it is stored (only its kept triangles); inm = 1 inside the mouth"""
    FACE[:] = [Rays((P, T))]; ids, first = np.unique(T.reshape(-1), return_index=True); order = ids[np.argsort(first)]; num = np.full(len(P), -1); num[order] = np.arange(len(order))   # the skin's points in the order pack.py stores them
    Pn, Tn = P[order], num[T]; E = np.unique(np.sort(np.r_[Tn[:, [0, 1]], Tn[:, [1, 2]], Tn[:, [2, 0]]], 1), axis=0); N = normals(Pn, Tn); Ns = unit(lap(N, E, (Pn[:, 2] > 1.25).astype(float), 30))
    out = (1 - inm[order]) * ((N * unit(Pn - C)).sum(1) > .15)
    for k, (name, f) in STYLES.items():
        n = "beard-" + name
        if only and n not in only: continue
        d, (O, t) = shell(Pn, Tn, Ns, f, out)
        pk.meshes[n] = dict(beard=dict(fine=FINE, tri=pk._add(d["tri"].astype(np.uint16).reshape(-1, 1)), nt=len(d["tri"]), nb=pk._add(d["nb"]), nv=len(d["nb"]), v=pk._add(d["v"]), s=pk._add(d["s"].reshape(-1, 1)), n=len(d["v"]), zero=ZERO, ss=S_STEP, mid=MIRROR, hs=H_STEP, gs=G_STEP, down=[float(DOWN[0]), float(DOWN[2]), float(-DOWN[1])]))
        items[n] = dict(slot="beard", mat="hair", shine=.35); log(n, O, t)
