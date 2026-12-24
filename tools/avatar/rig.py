"""The skeleton and how the skin follows it. Clothes take their weights from the skin under them."""
from eyes import *
BONES = [("hips", (0, .025, .79), (0, .020, .90), None), ("spine", (0, .020, .90), (0, .022, 1.05), "hips"), ("chest", (0, .022, 1.05), (0, .040, 1.22), "spine"), ("neck", (0, .040, 1.22), (0, .038, 1.315), "chest"), ("head", (0, .038, 1.315), (0, .0, 1.69), "neck")]
for s, q in ((1, "L"), (-1, "R")):
    BONES += [("shoulder" + q, (.030 * s, .030, 1.205), (.148 * s, .038, 1.185), "chest"), ("arm" + q, (.148 * s, .038, 1.185), (.249 * s, .036, 1.000), "shoulder" + q), ("fore" + q, (.249 * s, .036, 1.000), (.339 * s, -.022, .840), "arm" + q), ("hand" + q, (.339 * s, -.022, .840), (.360 * s, -.033, .715), "fore" + q),
              ("leg" + q, (.080 * s, .025, .745), (.0936 * s, .041, .43), "hips"), ("shin" + q, (.0936 * s, .041, .43), (.1105 * s, .061, .10), "leg" + q), ("foot" + q, (.1105 * s, .061, .10), (.128 * s, -.10, .02), "shin" + q)]
# finger joints (2026-12-23, for pointing): last in the list, so the places of the bones above keep their meaning. The index finger and the
# other three together each bend in two joints (one joint alone folds a finger flat), and the thumb in one. Measured on the base mesh's hand.
for s, q in ((1, "L"), (-1, "R")):
    BONES += [("index" + q, (.355 * s, -.049, .770), (.355 * s, -.049, .738), "hand" + q), ("indexTip" + q, (.355 * s, -.049, .738), (.355 * s, -.049, .695), "index" + q),
              ("grip" + q, (.356 * s, .002, .770), (.356 * s, .002, .741), "hand" + q), ("gripTip" + q, (.356 * s, .002, .741), (.356 * s, .002, .700), "grip" + q),
              ("thumb" + q, (.338 * s, -.058, .805), (.328 * s, -.088, .765), "hand" + q)]
# the middle and the little finger by themselves (2026-12-24, for the peace sign and other signs), and `grip` is the ring finger's. All three bend
# round the same line, so where a movement says nothing about the two they follow `grip` (hands.ts) and the hand looks as it did with one joint
for s, q in ((1, "L"), (-1, "R")):
    for n, y in (("middle", -.025), ("little", .024)): BONES += [(n + q, (.356 * s, y, .770), (.356 * s, y, .741), "hand" + q), (n + "Tip" + q, (.356 * s, y, .741), (.356 * s, y, .700), n + q)]
FINGERS = {"index", "indexTip", "grip", "gripTip", "thumb", "middle", "middleTip", "little", "littleTip"}
NAMES = [b[0] for b in BONES]; IX = {n: i for i, n in enumerate(NAMES)}
def apart(P):
    """how much of a point of the hand goes with the middle finger and how much with the little one, the rest with the ring finger. Below the gaps each finger
    is a piece of its own in the mesh (they lie too close to be told apart by place); above them, where they meet, the shares run softly into each other"""
    y = P[:, 1]; hand = np.abs(P[:, 0]) > .3; low = np.nonzero(hand & (P[:, 2] < .755) & (y > -.0605))[0]; at = np.full(len(P), -1); at[low] = np.arange(len(low)); e = at[E0]; e = e[(e >= 0).all(1)]
    piece = connected_components(coo_matrix((np.ones(len(e)), e.T), (len(low),) * 2), directed=False)[1]; mid, lit = 1 - ss(-.0165, -.0085, y), ss(.0095, .0175, y)
    m = np.bincount(piece, y[low]) / np.bincount(piece); assert len(m) == 8, "four fingers on each hand"; mid[low], lit[low] = m[piece] < -.012, m[piece] > .013
    soft = hand & (at < 0); return lap(np.c_[mid, lit], E0, soft * 1., 8).T
def fingers(W, P):
    """the fingers take their part of the hand's weight: the index finger and the other three by how far forward a point lies (the fingers
    are apart), each in two pieces split at the middle joint, the thumb with the ball of the thumb. At rest nothing moves, as the weights add up as before"""
    y, z = P[:, 1], P[:, 2]; W = W.copy()
    thumb = ss(-.060, -.067, y) * (1 - ss(.815, .832, z)); down = ss(.779, .763, z) * (1 - thumb); front = ss(-.032, -.041, y); mid, lit = apart(P); rest = down * (1 - front); base = 1 - ss(.748, .734, z)
    for q in "LR":
        h = IX["hand" + q]; side = (P[:, 0] > 0) if q == "L" else (P[:, 0] < 0); w = W[:, h] * side
        for nm, k in (("index", down * front * (1 - ss(.745, .731, z))), ("indexTip", down * front * ss(.745, .731, z)),
                      *((n + e, rest * k * f) for n, k in (("middle", mid), ("grip", 1 - mid - lit), ("little", lit)) for e, f in (("", base), ("Tip", 1 - base))), ("thumb", thumb)):
            W[:, IX[nm + q]] = w * k
        W[:, h] -= w * (thumb + down)
    return W

ARM = inset(262, 263, *range(272, 287), 359)
def weights(P):
    """weights for the points of the base mesh (N0 x bones)"""
    D = np.zeros((N0, len(BONES))); sx = P[:, 0]; z = P[:, 2]
    for i, (nm, h, t, p) in enumerate(BONES):
        if nm[:-1] in FINGERS: continue
        h, t = np.array(h), np.array(t); d = t - h; k = np.clip((P - h) @ d / (d @ d), 0, 1); q = np.linalg.norm(P - h - k[:, None] * d, axis=1)
        side = {"L": 1, "R": -1}.get(nm[-1], 0) if nm not in ("head",) else 0; limb = nm[:3] in ("arm", "for", "han"); leg = nm[:3] in ("leg", "shi", "foo"); sho = nm[:3] == "sho"; w = 1 / (q + .006) ** 5
        if side: w = w * (ss(-.012, .012, sx * side) if leg else (sx * side > 0))
        if limb: w = w * (ARM | ((np.abs(sx) > .165) & (z > 1.06)))
        elif sho: w = w * np.where(ARM, .4, .25)
        else: w = w * ~ARM
        if leg: w = w * (1 - ss(.70, .81, z))
        elif nm == "hips": w = w * ss(.62, .75, z)
        elif not limb and not sho: w = w * (z > .74)
        D[:, i] = w
    W = D / np.maximum(D.sum(1), 1e-9)[:, None]; hd = z > 1.350; W[hd] = 0; W[hd, IX["head"]] = 1; W = lap(W, E0, np.where(hd, 0, 1.), 14); W = W / np.maximum(W.sum(1), 1e-6)[:, None]; return fingers(W, P)
def follow(P, skinP, skinW, T=None, it=6, k=8, at=None):
    """weights for a garment: from the skin points nearest to it (or to `at`), then smoothed over the cloth"""
    d, ix = cKDTree(skinP).query(P if at is None else at, k=k); w = 1 / (d + .004) ** 2; w /= w.sum(1)[:, None]; X = (skinW[ix] * w[..., None]).sum(1)
    if T is not None and it: X = lap(X, edges_of(T), 1., it)
    j = np.unique(np.round(P / 2e-5).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); S = np.zeros((j.max() + 1, X.shape[1])); np.add.at(S, j, X); X = S[j]      # points in the same place move together, or the seam would open
    return X / X.sum(1, keepdims=True)
PIT = np.array([.140, .053, 1.115])
def underarm(P, near=.050, far=.140):
    """1 round the armpit of a sleeve, going softly to 0 `far` metres from it. The seam of the shoulder and what lies on the chest are not in it"""
    d = np.linalg.norm((np.c_[np.abs(P[:, 0]), P[:, 1:]] - PIT) * [1, .8, 1], axis=1); return fall(d, near, far) * fall(P[:, 2], 1.13, 1.18)
def lowered(W, k, p=1.8):
    """under a raised arm the side of the body stays more where it is than the cloth of the sleeve does, or it would stand out as a wing"""
    W = W.copy()
    for q in "LR": i = [IX[n + q] for n in ("arm", "fore")]; j = [n for n in range(W.shape[1]) if n not in i]; a = W[:, i].sum(1); b = a ** (1 + (p - 1) * k); W[:, i] *= (b / np.maximum(a, 1e-9))[:, None]; W[:, j] *= ((1 - b) / np.maximum(1 - a, 1e-9))[:, None]
    return W / W.sum(1, keepdims=True)
def eased(W, a, P, T, it=140, least=.50):
    """a sleeve that is lifted takes the side of the jacket with it in one long bend: round the armpit the weights change slowly, and the shade there is even and not black, since it comes out into the light. At rest nothing moves"""
    k = underarm(P); E = edges_of(T); W = lap(W, E, k, it); W = W / W.sum(1, keepdims=True); W = lowered(W, k); s = lap(a[:, None], E, k, 40)[:, 0]; s = s + np.maximum(least - s, 0) * k; return W, s * (1 - .62 * underarm(P, .010, .045))      # only the innermost corner stays in shade
def skirted(W, V, on, w):
    """a skirt hangs from one leg to the other: its points go evenly over from the right leg to the left one, and the feet don't pull at it"""
    W = W.copy(); k = .5 + .5 * np.sin(np.pi / 2 * np.clip(V[on, 0] / w, -1, 1))
    for q in "LR": W[on, IX["shin" + q]] += W[on, IX["foot" + q]]; W[on, IX["foot" + q]] = 0
    for a in ("leg", "shin"): L, R = IX[a + "L"], IX[a + "R"]; s = W[on, L] + W[on, R]; W[on, L], W[on, R] = s * k, s * (1 - k)
    return W
