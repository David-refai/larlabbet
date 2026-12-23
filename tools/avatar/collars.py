"""Collars for every top (David 2026-12-23: the first ones had no height and frayed edges). One way for all of them:
a stand that rises round the neck from the neck seam, a soft fold at its top, and a fall that comes down over the stand and lies on the garment,
with a thickness and a rounded, smooth edge. collar() makes a shirt collar with two points in front; stand() a collar that only stands (puffer, coat, bomber).

    collar(neck_loop, garment)            neck_loop = points of the garment's neck edge, garment = the piece it lies on (V, T, N)
    collar(neck_loop, garment, fall=0)    the same as stand()
The result is a piece: glue it to the garment. Its second colour is never used, so it takes the garment's own colour."""
from clothes import *

def _ring(P, n, it=10):
    P = turned(around(P, n, it), [0, 0, 1]); return P
def _smooth(X, it):
    for _ in range(it): X = .25 * np.roll(X, 1, 0) + .5 * X + .25 * np.roll(X, -1, 0)
    return X
def collar(L, over, stand=.024, fall=.040, point=.030, gap=.12, lean=.25, thick=.0028, n=220, front_low=.006):
    """stand = how high the stand rises at the back (a little lower in front), fall = how far the fall comes down at the back, point = how much longer it is at the two points,
    gap = half the angle (radians) between the points in front, where the fall is cut back to the stand, lean = how much the stand leans out from the neck"""
    P = _ring(L, n); N, _ = skin(P); a = np.arctan2(P[:, 0], NC[1] - P[:, 1]); A = np.abs(a); C = P.mean(0)
    out = P - [C[0], C[1], P[:, 2].mean()]; out[:, 2] = 0; out = unit(out)                                   # outwards, seen from above
    up = unit(np.array([0, 0, 1.]) + out * lean); h = stand * (1 - .25 * np.exp(-(a / .9) ** 2)); h = _smooth(h, 6)
    S = P - N * .0008; F = S + up * h[:, None]                                                                 # the seam and the fold
    # how far the fall comes down: longer at the points, cut back between them, every step smooth so the edge is a clean line
    w = fall + point * np.exp(-(np.abs(A - gap - .09) / .11) ** 1.4); k = ss(gap * .45, gap + .02, A); w = w * k + h * .80 * (1 - k); w = _smooth(w, 10) if fall > 0 else 0 * h
    O = (F - S); O[:, 2] = 0; dr = unit(out + 0 * O)
    if fall > 0:
        E = F + dr * (w * .36)[:, None] - np.c_[0 * a, 0 * a, w * .90]                                         # where the edge would lie with nothing under it
        r = Rays((over["V"], over["T"])); k = cKDTree(over["V"]).query(E)[1]; nn = unit(over["N"][k]); far = E + nn * .08; d = r.dist(far, -nn, .2); hit = far - nn * np.minimum(d, .08)[:, None]
        E = np.where((d < .15)[:, None], hit + nn * (thick + .0020), E); E = _smooth(E, 10); nn = _smooth(nn, 10)
        T = unit(np.roll(E, -1, 0) - np.roll(E, 1, 0)); down = unit(E - F)                                     # along the edge, and from the fold towards it
        mid = (F + E) * .5 + dr * (.0040 + .0020 * w / max(fall, 1e-6))[:, None]                              # the fall bows out a little over the stand
        R = [S - up * .0010 - N * .0006, S + N * .0004, F - dr * .0012 - up * .0020,                           # the inside of the stand
             F + up * .0012, F + dr * (thick * .9) + up * .0008,                                              # the soft fold at the top
             mid + dr * thick * .5, E + nn * thick * .9 - down * .0030,                                        # the outside of the fall
             E + down * .0010 + nn * thick * .45, E - nn * .0002 - down * .0004,                               # the rounded edge
             E - down * .0045 + nn * .0001, mid - dr * .0010, F + dr * .0010 - up * .0060]                     # its underside, back up to the stand, where it is hidden
        ao = [-.40, -.55, 1.55, 1.85, 1.9, 1.9, 1.88, 1.8, -.50, -.40, -.35, -.40]
    else:
        R = [S - up * .0010 - N * .0006, S + N * .0004 - up * 0, F - dr * .0015 - up * .0025, F + up * .0010, F + dr * thick + up * .0002, F + dr * thick * 1.2 - up * .004, S + dr * (thick + .0008) + up * .006, S + dr * (thick * .9) - up * .0025]
        ao = [-.72, -.78, 1.75, 1.85, 1.9, 1.88, 1.85, -.6]
    p = rows_(R); p["c"][:] = 0; p["uv"][:] = 1.; p["ao"] = np.tile(np.array(ao, float), n); p["N"] = unit(normals(p["V"], p["T"])); return p
def stand(L, over=None, h=.030, lean=.10, thick=.0040, n=200): return collar(L, over, stand=h, fall=0, lean=lean, thick=thick, n=n)
