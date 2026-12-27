"""The skeleton and how the skin follows it. Clothes take their weights from the skin under them."""
from eyes import *
BONES = [("hips", (0, .025, .79), (0, .020, .90), None), ("spine", (0, .020, .90), (0, .022, 1.05), "hips"), ("chest", (0, .022, 1.05), (0, .040, 1.22), "spine"), ("neck", (0, .040, 1.22), (0, .038, 1.315), "chest"), ("head", (0, .038, 1.315), (0, .0, 1.69), "neck")]
for s, q in ((1, "L"), (-1, "R")):
    BONES += [("shoulder" + q, (.030 * s, .030, 1.205), (.148 * s, .038, 1.185), "chest"), ("arm" + q, (.148 * s, .038, 1.185), (.249 * s, .036, 1.000), "shoulder" + q), ("fore" + q, (.249 * s, .036, 1.000), (.339 * s, -.022, .840), "arm" + q), ("hand" + q, (.339 * s, -.022, .840), (.360 * s, -.033, .715), "fore" + q),
              ("leg" + q, (.080 * s, .025, .745), (.0936 * s, .041, .43), "hips"), ("shin" + q, (.0936 * s, .041, .43), (.1105 * s, .061, .10), "leg" + q), ("foot" + q, (.1105 * s, .061, .10), (.128 * s, -.10, .02), "shin" + q)]
# finger joints (2026-12-23, for pointing): last in the list, so the places of the bones above keep their meaning. Since 2026-12-24 (David: the fingers
# looked like threads) every finger bends where its own parts meet in the base mesh, in three joints (`JOINTS`, measured by hands.joints()), and the thumb
# in three (thumbBase, thumb, thumbTip). The names that were there keep their place: index/indexTip, grip/gripTip (`grip` is the ring finger), thumb, middle/middleTip, little/littleTip;
# the joints at the fingertips (…End) and the thumb's second one (thumbTip) come last. Where a movement says nothing about the middle and the little
# finger they follow `grip` (hands.ts)
JOINTS = {"index": [(.358, -.0493, .7651), (.3561, -.051, .7273), (.3473, -.0494, .7054), (.3417, -.0481, .6867)], "middle": [(.3619, -.0286, .7656), (.3604, -.0258, .726), (.3515, -.0227, .7014), (.3451, -.0193, .6821)], "grip": [(.3591, -.0085, .7716), (.3605, .001, .7349), (.3545, .0069, .7122), (.3507, .0124, .6941)], "little": [(.3606, .0099, .7813), (.3548, .0208, .7522), (.3497, .0259, .7349), (.3473, .0301, .7212)], "thumb": [(.3362, -.062, .798), (.3281, -.0803, .7661), (.3232, -.0944, .7441)], "thumbBase": [(.335, -.036, .838), (.3362, -.062, .798)]}
def _j(n, i, s): p = JOINTS[n][i]; return (p[0] * s, p[1], p[2])
for s, q in ((1, "L"), (-1, "R")):
    BONES += [("index" + q, _j("index", 0, s), _j("index", 1, s), "hand" + q), ("indexTip" + q, _j("index", 1, s), _j("index", 2, s), "index" + q),
              ("grip" + q, _j("grip", 0, s), _j("grip", 1, s), "hand" + q), ("gripTip" + q, _j("grip", 1, s), _j("grip", 2, s), "grip" + q),
              ("thumb" + q, _j("thumb", 0, s), _j("thumb", 1, s), "hand" + q)]
for s, q in ((1, "L"), (-1, "R")):
    for n in ("middle", "little"): BONES += [(n + q, _j(n, 0, s), _j(n, 1, s), "hand" + q), (n + "Tip" + q, _j(n, 1, s), _j(n, 2, s), n + q)]
for s, q in ((1, "L"), (-1, "R")):
    BONES += [(n + "End" + q, _j(n, 2, s), _j(n, 3, s), n + "Tip" + q) for n in ("index", "middle", "grip", "little")] + [("thumbTip" + q, _j("thumb", 1, s), _j("thumb", 2, s), "thumb" + q)]
# the thumb's own first joint, down by the wrist (David 2026-12-27: the thumb has joints and is not bent like a hose): a real thumb has three, at the wrist, where it leaves the hand, and before the nail.
# It is last in the list and still what `thumb` hangs on (figure.ts makes all the joints first and then hangs them up). A movement that says nothing about it leaves it still
for s, q in ((1, "L"), (-1, "R")): BONES += [("thumbBase" + q, _j("thumbBase", 0, s), _j("thumbBase", 1, s), "hand" + q)]
BONES = [(n, h, t, "thumbBase" + n[-1] if n[:-1] == "thumb" else p) for n, h, t, p in BONES]
FINGERS = {"index", "indexTip", "grip", "gripTip", "thumb", "middle", "middleTip", "little", "littleTip", "indexEnd", "middleEnd", "gripEnd", "littleEnd", "thumbTip", "thumbBase"}
NAMES = [b[0] for b in BONES]; IX = {n: i for i, n in enumerate(NAMES)}
def fingers(W, P):
    """the fingers take their part of the hand's weight, part by part (hands.weights())"""
    import hands; return hands.weights(W, P, IX)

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
