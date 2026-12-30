"""The toes (David 2026-12-24: in a sandal or a slide the toes were not formed right, not apart from each other).
In the body's mesh a toe is a stub of 48 quads, and each is wider than the room it has, so the five lay in each other and looked like one lump with a ragged edge.
Here they get one more round of points (`FINE`, for `fine` in build.py) and a shape of their own: five toes that lie against each other (David: no empty room between them, yet each one its own), natural lengths, a big toe that differs,
round tips and a nail on each. Each toe is a little wider than its room, so two neighbours meet in a crease, and the stored light makes that crease a thin dark line in the skin's own tone. Every toe stays inside the outline it had, so shoes, socks and hems that were fitted to the old foot still fit."""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree
from drape import P0, Q, FS
from geom import ss, unit

TOES = np.isin(FS, np.arange(318, 323))                 # the quads of the toes, big toe first
def _beside(): v = np.zeros(len(P0), bool); v[np.unique(Q[TOES])] = True; return v[Q].any(1)
FINE = _beside()                                        # the toes and the quads round their roots: these get the extra points
# The widths are the toes' rooms plus 2 mm: each toe reaches 1 mm into the next, also where it is thinnest, so there is never a gap to see the sole through.
# for each toe, from the big one: how far its middle moves outwards (m), its width, its height, its length from the middle of its root, how high its underside lies, half the angle its nail takes up (degrees)
SHAPE = [(-.0036, .0290, .0190, .0396, .0020, 42.), (-.0010, .0245, .0155, .0336, .0035, 40.), (-.0017, .0220, .0145, .0291, .0050, 39.), (-.0012, .0194, .0130, .0245, .0075, 38.), (.0007, .0156, .0115, .0207, .0085, 38.)]
UC, SC = .72, 4 / 6                                     # where the round tip begins: along the toe, and in rings of the mesh (the last two rings and the point are the tip)
S1 = .17                                                # from this ring on a toe has its own shape; before it the skin runs smoothly from the foot into the toe
NAIL = (.745, .150)                                     # the middle of the nail along the toe and half its length, as parts of the toe's length

# David 2026-12-24: more contrast under the toes and between them, so that they look round. The stored light of the skin knows where a toe has another toe beside it, but not that it lies on a sole:
LOW, BESIDE, DEEP = .60, .26, 1.                          # how much light the lower half of a toe loses, how much the side towards the next toe, and how much deeper the stored shade between the toes gets (as a power)

def _axis():
    """the direction the left foot points in and the one out to its side, both level"""
    X = P0[np.unique(Q[np.isin(FS, (316, 317))])]; X = X[(X[:, 0] > 0) & (X[:, 2] < .05)][:, :2]; a = np.linalg.svd(X - X.mean(0))[2][0]; a = a * (-1 if a[1] > 0 else 1); return np.array([a[0], a[1], 0.]), np.array([-a[1], a[0], 0.])
def _rings(q):
    """the rings of a toe: 0 for the points where it grows out of the foot, then 1, 2 ... up to its tip"""
    E = np.concatenate([q[:, [i, (i + 1) % 4]] for i in range(4)]); k, c = np.unique(np.sort(E, 1), axis=0, return_counts=True); lev = {int(v): 0 for v in np.unique(k[c == 1])}; front = set(lev); n = 0
    while front:
        n += 1; nx = {int(b) for a, b in np.r_[k, k[:, ::-1]] if int(a) in front and int(b) not in lev}; lev.update({v: n for v in nx}); front = nx
    return lev
def toes(P, S, T, reach=.009, rounds=40):
    """P, T = the skin (P = S @ P0, with FINE among the quads that got extra points). Returns the points with the toes shaped, and for every point how much of it is nail (above .5 = nail)"""
    old = P; P = P.copy(); n = len(P); nail = np.zeros(n); shade = np.ones((n, 2)); ring = np.zeros(n, bool); fa, la = _axis(); up = np.array([0, 0, 1.]); done = np.zeros(n, bool); root = np.zeros(n, bool); flank = np.zeros(n)
    for sg in (1., -1.):
        m = np.array([sg, 1, 1]); X0, X = P0 * m, P * m
        for j, (shift, w, h, L, zb, nw) in enumerate(SHAPE):
            q = Q[FS == 318 + j]; q = q[X0[q][:, :, 0].min(1) > 0]; lev = _rings(q); top = max(lev.values()); l0 = np.zeros(len(P0)); own = np.zeros(len(P0)); l0[list(lev)] = [v / top for v in lev.values()]; own[list(lev)] = 1
            s = S @ l0; mine = S @ own > 1e-6; core = (S @ own > .999) & (s > 0); s = np.clip(s / s[core].max(), 0, 1); c0 = X0[[v for v, k in lev.items() if k == 0]].mean(0); set_ = core & (s >= S1); root |= mine & ~set_; done |= set_; ring |= mine & ~core
            if j in (0, 4): e = c0 @ la + shift + w / 2 * (j - 2) / 2; flank = np.maximum(flank, ss(.004, .0005, (X @ la - e) * (2 - j) / 2) * (X[:, 0] > 0))      # the edge of the foot beside the big toe and beside the little one
            # where each point lies round the old toe: the angle from straight out to the side, seen along the toe
            cen = np.array([X0[[v for v, k in lev.items() if k == i]].mean(0) for i in range(top + 1)]); d = unit(cen[-1] - cen[0]); side = unit(la - (la @ d) * d); over = np.cross(d, side); over = over * np.sign(over[2])
            sc = s[set_]; r = X[set_] - np.stack([np.interp(sc * top, np.arange(top + 1), cen[:, i]) for i in range(3)], 1); th = np.arctan2(r @ over, r @ side)
            # the new toe: straight along the foot, a little thinner behind its pad, with a round tip
            a = np.clip((sc - SC) / (1 - SC), 0, 1) * np.pi / 2; u = np.where(sc < SC, UC * sc / SC, UC + (1 - UC) * np.sin(a)); rho = np.cos(a) ** .60; waist = np.exp(-((u - .30) / .22) ** 2); pad = np.exp(-((u - .70) / .20) ** 2); wide, high = 1 - .05 * waist + .03 * pad, 1 - .10 * waist + .04 * pad
            hw, hh = w / 2 * wide * rho, h / 2 * high * rho; co, si = np.cos(th), np.sin(th); x = hw * np.sign(co) * np.abs(co) ** .8; z = hh * np.where(si > 0, si ** .95, -np.abs(si) ** .72)
            # the nail: on top of the last part, its edge where the value is .5; the toe is a little flatter under it
            g = 1 - (np.abs((np.degrees(th) - 90) / nw) ** 3 + np.abs((u - NAIL[0]) / NAIL[1]) ** 3) ** (1 / 3); z = z - hh * .07 * ss(-.15, .25, g) * (si > 0)
            zc = c0[2] + (zb + h / 2 * high - c0[2]) * ss(0, .45, u); P[set_] = (np.outer(c0 @ fa + L * u, fa) + np.outer(c0 @ la + shift * ss(0, .22, u) + x, la) + np.outer(zc + z, up)) * m; nail[set_] = np.clip(.5 + g * .8, 0, 1) * ss(.3, .5, u)
            # less light on its lower half, where it lies on the sole, and on the side that faces another toe
            low = ss(.25, -.60, si); beside = ss(.5, .95, np.abs(co)) * ((j > 0) | (co > 0)) * ((j < 4) | (co < 0)); shade[set_, 1] = 1 - (LOW * low + BESIDE * beside * (1 - low)) * ss(.12, .42, u)
    # between the foot and the toes the skin is drawn smooth: the points there move towards the middle of their neighbours, less and less the further they lie from a toe's root, so that the web between two toes is one soft saddle and the foot keeps its shape.
    # Not along the two edges of the foot: there the skin would draw in and leave a notch behind the big toe and behind the little one, so there it stays as it was and the toe goes on from it
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.unique(np.sort(E, 1), axis=0); A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr(); deg = np.asarray(A.sum(1)).ravel()
    k = np.where(root, 1., ss(reach, .002, cKDTree(old[ring]).query(old)[0])) * ~done * (1 - flank); i = np.flatnonzero(k > 0); Ai = A[i]; ki = k[i, None] * .6
    for _ in range(rounds): P[i] += ((Ai @ P) / deg[i, None] - P[i]) * ki
    shade[:, 0] = 1 + DEEP * np.maximum(done, k); return P, nail, shade
def shaded(ao, shade):
    """the skin's stored light (1 = open, 0 = deep in a fold) with the toes' own shade in it"""
    return ao ** shade[:, 0] * shade[:, 1]
