"""Beards and moustaches (grades 7-9): a sculpted layer that lies on the skin of the lower face.

A beard is a shell over the skin: the skin's triangles where it grows, each cut in four (`FINE` times), and every point pushed out along the
smoothed skin normal by the beard's thickness there; long beards also hang down below the chin. The thickness goes softly to nothing at the
edges, so the shell closes on the skin. Soft locks are cut into it, and the hair shader draws strands along the way the hair grows.

The file keeps very little, so phones load it fast: which skin triangles, the smoothed normals at their points, and for every point of the
finer mesh its thickness, how far it hangs and how much light reaches it (3 bytes). The app cuts the triangles the same way (`beard.ts`),
lays the points on the skin of the face that is shown, and so a beard follows every face, chin, mouth and body build without stored moves.

A style is a function of where a point is on the head, in degrees seen from the middle of the skull C (hair.py):
a = degrees round from the middle of the face, th = degrees down from the top. It returns the thickness and how far it hangs, in metres."""
import numpy as np
from geom import ss, fall, unit, lap, normals, ambient, Rays
from hair import C, angles

FINE = 2                      # how many times every triangle is cut in four
H_STEP, G_STEP = 1e-4, 5e-4   # metres per step of the stored thickness and hang (one byte each)
DOWN = unit(np.array([0., -.30, -1.]))   # the way a long beard hangs: down and a little forwards

# ---------- landmarks of the start face, in (a, th) ----------
def _f(xs, ys): return lambda a: np.interp(a, xs, ys)
LIP_TOP = _f([0, 2, 4, 6.5, 10.3, 14.6, 18.7, 21], [123.2, 122.9, 122.8, 123, 123.8, 124.7, 125.6, 126.2])        # upper edge of the upper lip
LIP_LOW = _f([0, 3.2, 6, 9.7, 13.7, 18.8, 21], [129.9, 129.9, 129.7, 128.8, 127.6, 126.0, 126.2])                  # lower edge of the lower lip
CORNER = 20.0                                                                                                     # the mouth's corners
CHEEK = _f([0, 14, 20, 27, 34, 45, 57, 64, 69, 75, 86], [122, 123, 123.5, 124, 125, 125, 121, 114, 104, 96, 93])  # where a full beard begins on the cheek (as beard() in faces.py)
NECK = _f([0, 40, 70, 88], [152, 148, 138, 126])                                                                 # where it ends on the neck
CHIN = _f([0, 10, 20, 30, 45, 60, 75, 88], [139, 139, 138.5, 137.5, 135, 130, 122, 112])                         # the edge of the jaw, where the face turns under

def band(x, a, b, w):
    """1 well inside a..b, going softly to 0 at a and at b over w"""
    return ss(a, a + w, x) * ss(b, b - w, x)
def nolips(a, th, gap=.6):
    """0 on the lips, so they stay free"""
    return 1 - ss(LIP_TOP(a) - gap - 1.2, LIP_TOP(a) - gap, th) * ss(LIP_LOW(a) + gap + 1.2, LIP_LOW(a) + gap, th) * fall(a, CORNER + .5, CORNER + 2.5)
def locks(a, th, w, wob=.35, depth=.35, sharp=.6):
    """soft locks side by side, about w degrees wide: 1 on a lock's middle, 1 - depth in the groove between two"""
    s = a / w + wob * np.sin(np.radians(th) * 9 + a * .05); return 1 - depth + depth * np.abs(np.sin(np.pi * s)) ** sharp
def dome(k, p=.55): return np.clip(k, 0, 1) ** p                                                       # a rounded edge instead of a step

# ---------- the parts that styles are made of ----------
def moustache(a, th, mm=6., reach=25., droop=0., curl=0., top=0.):
    """from under the nose over the upper lip, thinner towards the ends; droop = the ends go down beside the mouth, curl = the ends turn up onto the cheeks"""
    t = np.clip(a / reach, 0, 1.2); lip = LIP_TOP(np.minimum(a, CORNER)); lo = lip + 1.1 + droop * ss(.6, 1., t) * 6 - curl * ss(.78, 1.05, t) * 6
    hi = 116.5 + top + .10 * a + droop * ss(.6, 1., t) * 4.5 - curl * ss(.72, 1.05, t) * 6.5
    c, w = (hi + lo) / 2, np.maximum(lo - hi, .5) / 2 * (1 - .55 * t ** 2); k = np.cos(np.pi / 2 * np.clip(np.abs(th - c) / w, 0, 1)) ** .4 * np.clip(1 - t ** 2.2, 0, 1) ** .7
    return mm * k * (1 - .22 * np.exp(-(a / 2.4) ** 2)) * nolips(a, th, .1)
def fullbeard(a, th, mm, cheek=0., neck=0., soul=True, lock=None):
    """everything below the cheek line down to the neck, with the lips left free; the edges are rounder the thicker it is, and the locks (w, depth) only show inside"""
    e = 2.5 + mm * .35; k = band(th, CHEEK(a) + cheek, NECK(a) + neck, e) * ss(89, 89 - e, a) * nolips(a, th, .8)
    if not soul: k = k * (1 - band(th, LIP_LOW(a) - 1, LIP_LOW(a) + 5, 1.5) * fall(a, 5, 9))
    g = 1. if lock is None else 1 - (1 - locks(a, th, lock[0], wob=lock[2] if len(lock) > 2 else .35, depth=lock[1])) * np.clip(k, 0, 1) ** 1.5
    return mm * dome(k) * g * (.40 + .60 * ss(96, 134, th))                                         # thin at the sideburns, thickest on the chin
def jawline(a, th, mm, width=7.):
    """a band along the edge of the jaw from the sideburns round the chin"""
    c = CHIN(a); return mm * dome(band(th, c - width * .65, c + width * .55, width * .4) * ss(89, 83, a))
def chinpatch(a, th, mm, width=9., top=1., low=141.):
    """a patch from under the lower lip down over the chin"""
    return mm * dome(band(a, -width, width, np.minimum(3., width * .6)) * band(th, LIP_LOW(a) + top, low, 2.5))

def _mm(*h): return np.maximum.reduce([np.asarray(x, float) for x in h]) / 1000

# ---------- the styles: (thickness, hang) of (a, th), in metres ----------
def st_short(a, th):              # kort skägg (ref 2): close and even, with the moustache
    return _mm(fullbeard(a, th, 6.5, lock=(7, .12)), moustache(a, th, 6.5, 24)), 0 * a
def st_full(a, th):               # helskägg (ref 3): thick, rounded, a little below the chin
    k = locks(a, th, 9, depth=.25, wob=.5); hang = 18 * ss(126, 146, th) * fall(a, 28, 64) * ss(NECK(a) + 1, NECK(a) - 7, th) * k
    return _mm(fullbeard(a, th, 15, cheek=.5, lock=(9, .28, .5)), moustache(a, th, 8, 25, droop=.5)), hang / 1000
def st_long(a, th):               # långt skägg (ref 4): full, hangs down onto the chest
    k = locks(a, th, 10, depth=.3, wob=.6); hang = 88 * ss(122, 150, th) * fall(a, 34, 80) ** 1.2 * ss(NECK(a) + 1, NECK(a) - 7, th) * (.82 + .18 * k)
    return _mm(fullbeard(a, th, 18, cheek=.3, lock=(10, .32, .6)), moustache(a, th, 9, 26, droop=.9)), hang / 1000
def st_circle(a, th):             # cirkelskägg (ref 5): moustache joined round the mouth to a beard on the chin
    side = dome(band(a, CORNER - 3, CORNER + 5.5, 2.5) * band(th, 118.5, 141, 2.5))
    return _mm(moustache(a, th, 6, 25, droop=1.), 5.5 * side * nolips(a, th), chinpatch(a, th, 6, width=CORNER + 5, top=.8, low=142)), 3 * ss(130, 140, th) * fall(a, 8, 20) / 1000
def st_chinstrap(a, th):          # kantskägg (ref 6): only along the edge of the jaw
    return _mm(jawline(a, th, 5, width=8)), 0 * a
def st_mous(a, th):               # mustasch (ref 7): a full moustache with the ends a little down
    return _mm(moustache(a, th, 7.5, 27, droop=.8, top=-.3) * locks(a, th, 3, depth=.12, wob=.1)), 0 * a
def st_vandyke(a, th):            # spetsskägg (ref 8): turned-up moustache and a pointed beard on the chin
    pt = chinpatch(a, th, 6.5, width=10 * fall(th, 132, 152) + 2.5, top=1.5, low=147)
    return _mm(moustache(a, th, 5.5, 30, curl=1.), pt), 18 * ss(132, 145, th) * fall(a, 2, 10) / 1000
def st_anchor(a, th):             # ankarskägg (ref 9): moustache, a thin line along the jaw and a point on the chin
    return _mm(moustache(a, th, 5.5, 24), jawline(a, th, 3.5, width=4.5) * fall(a, 50, 62), chinpatch(a, th, 5, width=6.5, top=1.2, low=142)), 7 * ss(132, 142, th) * fall(a, 3, 9) / 1000
def st_soul(a, th):               # hakskägg (ref 10): a small tuft on the chin
    return _mm(chinpatch(a, th, 4.5, width=5.5, top=2.5, low=141)), 6 * ss(133, 141, th) * fall(a, 2, 6) / 1000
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
    az, th = angles(unit(P - C)); h0, _ = style(np.abs(az), th); tri = np.where(((h0 > 1e-4) & (out > .5))[T].any(1) & (P[T][:, :, 2].min(1) > 1.20))[0]
    t = T[tri]; ids = np.unique(t); re = np.full(len(P), -1); re[ids] = np.arange(len(ids)); t = re[t]; nb = np.round(Ns[ids] * 127).astype(np.int8); V, N, A = P[ids], unit(nb / 127.), ids.copy()
    for _ in range(FINE): V, t, N, A = finer(V, t, N, A)
    az, th = angles(unit(V - C)); h, g = style(np.abs(az), th); hq = np.clip(np.round(h / H_STEP), 0, 255).astype(np.uint8); gq = np.clip(np.round(np.broadcast_to(g, h.shape) / G_STEP), 0, 255).astype(np.uint8)
    O = V + N * (np.maximum(hq, 3) * H_STEP)[:, None] + DOWN * (gq * G_STEP)[:, None]; tk = t[(hq[t] > 2).any(1)]
    ao = np.ones(len(O)); used = np.unique(tk); ao[used] = ambient(Rays((O, tk), (P, T)), O[used], normals(O, tk)[used], far=.05, k=48, off=.0015)
    return dict(tri=tri, nb=nb, v=np.c_[hq, gq, np.round(np.clip(ao * 1.15, 0, 1) * 255).astype(np.uint8)]), (O, tk, A)

def add(pk, items, P, T, inm, only=None, log=print):
    """puts every beard in the file. P, T = the skin as it is stored (only its kept triangles); inm = 1 inside the mouth"""
    ids, first = np.unique(T.reshape(-1), return_index=True); order = ids[np.argsort(first)]; num = np.full(len(P), -1); num[order] = np.arange(len(order))   # the skin's points in the order pack.py stores them
    Pn, Tn = P[order], num[T]; E = np.unique(np.sort(np.r_[Tn[:, [0, 1]], Tn[:, [1, 2]], Tn[:, [2, 0]]], 1), axis=0); N = normals(Pn, Tn); Ns = unit(lap(N, E, (Pn[:, 2] > 1.25).astype(float), 30))
    out = (1 - inm[order]) * ((N * unit(Pn - C)).sum(1) > .15)
    for k, (name, f) in STYLES.items():
        n = "beard-" + name
        if only and n not in only: continue
        d, (O, t, _) = shell(Pn, Tn, Ns, f, out)
        pk.meshes[n] = dict(beard=dict(fine=FINE, tri=pk._add(d["tri"].astype(np.uint16).reshape(-1, 1)), nt=len(d["tri"]), nb=pk._add(d["nb"]), nv=len(d["nb"]), v=pk._add(d["v"]), n=len(d["v"]), hs=H_STEP, gs=G_STEP, down=[float(DOWN[0]), float(DOWN[2]), float(-DOWN[1])]))
        items[n] = dict(slot="beard", mat="hair", shine=.55); log(n, O, t)
