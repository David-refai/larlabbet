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
def nearest_on(V, T, P, k=10):
    """the nearest place on the triangles T to each point of P: how far away it is, the three corners round it and how much each of them counts there"""
    m = np.r_[np.eye(3), (1 - np.eye(3)) / 2, np.full((1, 3), 1 / 3)]; ix = cKDTree(np.einsum("sc,tcx->tsx", m, V[T]).reshape(-1, 3)).query(P, k=min(k, len(T) * 7))[1] // 7; a, b, c = np.moveaxis(V[T[ix]], 2, 0); p = P[:, None]
    dot = lambda u, v: (u * v).sum(-1); e, f, g = b - a, c - a, p - a; ee, ef, ff, eg, fg = dot(e, e), dot(e, f), dot(f, f), dot(e, g), dot(f, g); n = np.maximum(ee * ff - ef * ef, 1e-18); v, w = (ff * eg - ef * fg) / n, (ee * fg - ef * eg) / n; o = np.zeros_like(v)
    t0, t1, t2 = (np.clip(dot(p - q, r) / np.maximum(dot(r, r), 1e-18), 0, 1) for q, r in ((a, e), (b, c - b), (a, f))); own = (v >= 0) & (w >= 0) & (v + w <= 1)      # inside the triangle, or on one of its three sides
    B = np.stack([np.stack(q, -1) for q in ((np.where(own, 1 - v - w, 1 - t0), np.where(own, v, t0), np.where(own, w, 0)), (1 - t0, t0, o), (o, 1 - t1, t1), (1 - t2, o, t2))], 2); d = np.linalg.norm((B[..., None] * V[T[ix]][:, :, None]).sum(3) - p[:, None], axis=-1)
    i = np.arange(len(P)); j = d.reshape(len(P), -1).argmin(1); return d.reshape(len(P), -1)[i, j], T[ix[i, j // 4]], B[i, j // 4, j % 4]
def banded(W, V, T, near=.0075, up=.060, down=.050):
    """the ribbed band under a top and the cloth above it move as one. The band is a layer of its own, so follow() evened out its weights by themselves: its upper edge went
    with the legs more than the cloth it is sewn to, and behind a lifted leg a slit opened between the two (up to 3 cm). Here they meet halfway: the cloth changes from `up`
    metres above the band, the band down to `down` metres below the edge of the cloth, and where they lie on each other both have the same weights. What lies on them there
    (a zip, a button) goes with them. A figure that stands looks as before: only weights change, and where the cloth stands out more than 9 mm over its band (the bomber jacket)
    the band's upper row, which nobody sees, goes out to the inside of the cloth, or one would look in between them when the leg goes out to the side. Returns weights and places"""
    j = np.unique(np.round(V / 2e-5).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); m = j.max() + 1; one = np.zeros(m, int); one[j] = np.arange(len(V)); v, X = V[one], W[one]
    t = j[T]; t = t[(t != t[:, [1, 2, 0]]).all(1)]; e, n = np.unique(np.sort(np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]], 1), axis=0, return_counts=True); q = connected_components(coo_matrix((np.ones(len(e)), e.T), (m, m)), directed=False)[1]
    lo, hi = np.full((2, q.max() + 1, 3), 9.); np.minimum.at(lo, q, v); np.minimum.at(hi, q, -v); hi = -hi; size, high = np.bincount(q), (hi - lo)[:, 2]; hip = (np.abs(v[:, 0]) < .24) & (v[:, 2] < 1.); whole = (high > .15) & (size > 800)
    e = e[n == 1]; e = e[whole[q[e[:, 0]]] & hip[e].all(1)]; bands, own = [], set()      # the open edges of the cloth round the hips, and the bands that hang from them
    if not len(e): return W, V
    f = np.linspace(0, 1, 9)[None, :, None]; edge = (v[e[:, 0]][:, None] * (1 - f) + v[e[:, 1]][:, None] * f).reshape(-1, 3); tree = cKDTree(edge)
    for b in np.nonzero((high < .12) & (np.maximum(-lo, hi)[:, 0] < .24) & (hi[:, 0] - lo[:, 0] > .10) & (size > 200) & (lo[:, 2] < 1.))[0]:
        d, u = tree.query(v[q == b]); s = d < near; of = np.unique(q[e[u[s] // 9, 0]])
        if s.sum() < 12 or np.median(edge[u[s], 2]) - lo[b, 2] < .020 or np.mean(cKDTree(v[np.isin(q, of)]).query(v[q == b])[0] < .010) > .75: continue      # a lining or a seam lies on the cloth, a band hangs below it
        bands.append(b); own.update(of.tolist())
    if not bands: return W, V
    c, r = np.isin(q, list(own)), np.isin(q, bands); low = hip[t].all(1); Y = X.copy(); at = lambda F, k, w: (F[k] * w[..., None]).sum(1)
    def spread(P, D, to): d, i = cKDTree(P).query(to, k=min(4, len(P))); w = 1 / (d + .001) ** 2; return d[:, 0], (D[i] * (w / w.sum(1)[:, None])[..., None]).sum(1)
    b = np.nonzero(r)[0]; d, k, w = nearest_on(v, t[c[t[:, 0]] & low], v[b]); over = v[b, 2] - edge[tree.query(v[b])[1], 2]; s = d < np.where(over > 0, 2 * near, near); b, d, k, w, over = b[s], d[s], k[s], w[s], over[s]      # a blousing edge stands out over its band: up under it the two may lie further apart
    far = np.zeros(m, bool); s = np.zeros(len(b), bool)
    for n in bands: i = (q[b] == n) & (over > .004); s |= i & (d > .009) & (i.any() and np.median(d[i]) > .009)
    far[b[s]] = True; p = at(v, k, w); v = v.copy(); v[b[s]] = p[s] + (v[b[s]] - p[s]) * (.004 / d[s])[:, None]
    d, D = spread(v[b], at(X, k, w) - X[b], v[c]); Y[c] -= .5 * D * ss(up, .010, d)[:, None]; d, D = spread(v[b], at(Y, k, w) - X[b], v[r]); Y[r] += D * ss(down, .010, d)[:, None]; Y[b] = at(Y, k, w)
    o = np.nonzero(~(c | r))[0]; g = ss(up, .010, cKDTree(v[b]).query(v[o])[0]); o, g = o[g > 0], g[g > 0]
    if len(o): d, k, w = nearest_on(v, t[(c | r)[t[:, 0]] & low], v[o]); lies = np.bincount(q[o], d < .010, q.max() + 1) > .7 * np.bincount(q[o], minlength=q.max() + 1); Y[o] += (at(Y, k, w) - Y[o]) * (g * ss(.020, .010, d) * lies[q[o]])[:, None]
    Y = np.maximum(Y, 0); Y /= Y.sum(1, keepdims=True); moved = (np.abs(Y - X).sum(1) > 1e-6)[j]; W = W.copy(); W[moved] = Y[j[moved]]; V = V.copy(); V[far[j]] = v[j[far[j]]]; return W, V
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
def upperarm(P):
    """where points lie round the left upper arm, whose skin is P: a function that gives for places how many metres down from the shoulder they are and the way to them from the middle of the arm (which is not the line between its joints), and two ways across the arm"""
    at = {n: np.array(q) for n, q, *_ in BONES}; way = unit(at["foreL"] - at["armL"]); e1 = unit(np.cross(way, [0, 1, 0])); e = np.stack([e1, np.cross(way, e1)])
    def split(p): r = p - at["armL"]; d = r @ way; return d, r - d[:, None] * way
    d, r = split(P); r = r @ e.T; k = np.arange(.04, .20, .01); c = np.array([(r[np.abs(d - x) < .008].min(0) + r[np.abs(d - x) < .008].max(0)) / 2 for x in k]); f = [np.polyfit(k, c[:, j], 2) for j in (0, 1)]
    def round_(p): d, r = split(p); x = np.clip(d, .04, .19); return d, r - np.stack([np.polyval(g, x) for g in f], 1) @ e
    return round_, e
class Underarm:
    """A garment with sleeves when the arm is lifted. Cloth goes by the nearest skin, and in the armpit that is now the arm's and now the side's: the corner came out ragged, and a thick jacket took its whole side up
    with the arm, like a wing. So the sleeve goes by the skin of the arm and the side by the skin of the body, the one goes over into the other in one long bend round the armpit, and the cloth that lies crumpled
    right in it is laid smooth. On a figure that stands nothing of it shows (the pressed suit jackets have `eased` instead)"""
    def __init__(s, V, T, sleeve, parts=None):
        s.j = np.unique(np.round(V / 2e-5).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); n = s.j.max() + 1; one = np.zeros(n, int); one[s.j] = np.arange(len(V)); s.v = V[one]      # points in the same place are one point here, or a seam would open
        t = s.j[T]; s.t = t[(t != t[:, [1, 2, 0]]).all(1)]; s.E = edges_of(s.t); s.arm = np.bincount(s.j, sleeve, n) > 0; q = connected_components(coo_matrix((np.ones(len(s.E)), s.E.T), (n, n)), directed=False)[1]; s.own = np.isin(q, q[s.arm])      # own: the cloth the sleeves are sewn to, not a vest over it
        m = s.v[s.E[s.arm[s.E].sum(1) == 1]].mean(1); m[:, 0] = np.abs(m[:, 0]); m = m[(np.abs(m[:, 0] - .145) < .05) & (np.abs(m[:, 1] - .05) < .05) & (np.abs(m[:, 2] - 1.105) < .06)]; s.pit = m[m[:, 2] < m[:, 2].min() + .012].mean(0)      # the armpit: the lowest place where sleeve and side meet
        s.d = np.linalg.norm((np.c_[np.abs(s.v[:, 0]), s.v[:, 1:]] - s.pit) * [1, .8, 1], axis=1); e = s.E[(s.d[s.E] < .06).all(1)]; s.net = (.0085 / np.linalg.norm(s.v[e[:, 0]] - s.v[e[:, 1]], axis=1).mean()) ** 2      # the finer the net, the more rounds the brush needs to reach as far
        # The other layers. `main` is what hangs on the shoulders: the jacket itself, or the vest over a jumper. What is sewn on it, a lining, a pocket, a collar and the shoulder of a jumper under a vest go along with it
        low = np.full(q.max() + 1, 9.); np.minimum.at(low, q, s.v[:, 2]); size = np.bincount(q) * (low <= 1.); s.vest = False
        for name, a, m in parts or []:
            if name == "vest": s.vest = True; size *= np.isin(np.arange(len(size)), q[s.j[T[a // 3:(a + m) // 3]]])
        s.main = q == size.argmax(); e, c = np.unique(np.sort(np.r_[s.t[:, :2], s.t[:, 1:], s.t[:, [2, 0]]], 1), axis=0, return_counts=True); rim = np.zeros(n, bool); rim[e[c == 1]] = True; rim &= (np.abs(s.v[:, 0]) < .20) & (s.v[:, 2] > 1.02) & (s.v[:, 2] < 1.22); a, b = np.nonzero(rim & s.main)[0], np.nonzero(rim & ~(s.main | s.own))[0]; s.sewn = np.zeros(n, bool); s.tie = np.zeros((0, 2), int)
        if len(a) and len(b) and not parts:      # the lower part of a blouse, gathered under a yoke, with the seam through the armpit: where the edges of the two lie together they are sewn, and are one cloth here
            d, i = cKDTree(s.v[a]).query(s.v[b]); on = d < .012; s.tie = np.c_[b, a[i]][on]; much = np.bincount(q[b[on & (s.d[b] < .05)]], minlength=q.max() + 1); s.sewn = np.isin(q, np.nonzero(much > 8)[0]); s.tie = s.tie[s.sewn[s.tie[:, 0]]]; s.E = np.r_[s.E, s.tie]
        s.on = np.nonzero(~(s.own | s.main | s.sewn) & (s.v[:, 2] > 1.) & (np.abs(s.v[:, 0]) > .07))[0]; m = np.nonzero(s.main)[0]; s.tuck = np.zeros(len(s.v)); s.big = s.own | s.main | s.sewn
        def near(x, m=m): d, i = cKDTree(s.v[m]).query(s.v[x], k=4); w = 1 / (d + 1e-4) ** 2; return m[i], (w / w.sum(1, keepdims=True))[..., None], d[:, 0]
        s.by, s.share, d = near(s.on); lo, hi = np.full(q.max() + 1, 9.), np.full(q.max() + 1, -9.); np.minimum.at(lo, q, s.v[:, 0]); np.maximum.at(hi, q, s.v[:, 0]); w = np.nonzero(((lo < -.07) & (hi > .07))[q[s.on]])[0]      # what reaches from one side to the other (a lining) goes by the body and never by a sleeve beside it
        if len(w): s.by[w], s.share[w], d[w] = near(s.on[w], np.nonzero(s.main & ~s.arm)[0])
        s.seam = np.full(len(s.on), not s.vest); s.seam[w] = False; s.much = (fall(d, .012, .025) * ss(.07, .10, np.abs(s.v[s.on, 0])))[:, None]
        s.flat = np.zeros(len(s.on), bool)      # a flap or a pocket on the chest is a stiff piece: its corner by the armpit stays with the chest and is not drawn out by a lifted arm
        for on in np.unique(q[s.on]):
            i = np.nonzero(q[s.on] == on)[0]; p = s.v[s.on[i]]; s.flat[i] = len(i) > 40 and np.linalg.svd(p - p.mean(0), compute_uv=False)[1] / np.sqrt(len(i)) * 3.5 > .030 and np.ptp(p[:, 0]) < .16 and np.median(np.abs(p[:, 0])) < .140 and not s.arm[s.on[i]].any()
        s.firm = s.on[s.flat]; far = np.nonzero(s.main & ~s.arm & (s.d > .080))[0]
        if len(s.firm): s.at, s.give, _ = near(s.firm, far)
        s.under = np.nonzero(~(s.main | s.sewn) & (s.v[:, 2] > 1.13) & (np.abs(s.v[:, 0]) > .06) & (np.abs(s.v[:, 0]) < .22))[0]; s.up, s.part, d = near(s.under); s.with_ = (fall(d, .007, .016) * ss(1.13, 1.17, s.v[s.under, 2]) * ss(.06, .08, np.abs(s.v[s.under, 0])))[:, None]
        edge = np.unique(e[(c == 1) & s.main[e].all(1)]); n = normals(s.v, s.t); deep = ((s.v[s.up] - s.v[s.under][:, None]) * n[s.up]).sum(2).mean(1); s.shut = np.zeros(len(s.v), bool)
        if s.vest:      # the sleeve comes out from under a vest, which is not sewn to it: the vest stays as it lies, and so does the sleeve from its end under there until it is well out of the armhole
            i = np.unique(e[(c == 1) & s.own[e].all(1)]); i = i[(np.abs(s.v[i, 0]) < .19) & (s.v[i, 2] > .98)]; s.big = s.own; s.tuck = fall(dijkstra(coo_matrix((np.linalg.norm(s.v[s.E[:, 0]] - s.v[s.E[:, 1]], axis=1), s.E.T), (len(s.v), len(s.v))).tocsr(), directed=False, indices=i, min_only=True), .022, .050) * s.own
        if len(edge): s.shut[s.under] = (deep > .0008) & (d < .016) & (np.abs(s.v[s.under, 0]) > .085) & (cKDTree(s.v[edge]).query(s.v[s.under])[0] > .024)      # what lies deep under it is never seen, and would only come through in a fold on the shoulder
    def smooth(s, V, N):
        k = fall(s.d, .030, .065) * (1 - s.tuck); v = s.v
        for _ in range(2): k = np.maximum(k, s.crumpled(v) * (1 - s.tuck)); v = lap(v, s.E, k * s.big, int(np.clip(60 * s.net, 20, 300)))
        n = normals(v, s.t)
        if len(s.tie):      # the gathered cloth goes 6 mm in under the edge of the yoke, or the seam would stand open; what is next to it goes along
            b, a = s.tie.T; e = s.E[s.main[s.E].all(1)]; r, c = np.unique(np.sort(np.r_[s.t[:, :2], s.t[:, 1:], s.t[:, [2, 0]]], 1), axis=0, return_counts=True); r = r[(c == 1) & s.main[r].all(1)]; h = np.zeros(len(v)); h[r] = fall(s.d[r], .070, .110)
            v = lap(v, r, h, 40); h = fall(s.d, .060, .095) * s.main; h[r] = 0; v = lap(v, e, h, 10); n = normals(v, s.t)      # first that edge itself: one soft line down through the armpit
            up = np.zeros((len(v), 3)); np.add.at(up, e[:, 0], v[e[:, 1]] - v[e[:, 0]]); np.add.at(up, e[:, 1], v[e[:, 0]] - v[e[:, 1]]); up = up[a] - n[a] * (up[a] * n[a]).sum(1, keepdims=True); v[b] += (v[a] + unit(up) * .006 - n[a] * .0015 - v[b]) * fall(s.d[b], .065, .100)[:, None]
            h = np.zeros(len(v)); i = np.nonzero(s.sewn)[0]; h[i] = fall(cKDTree(v[b]).query(v[i])[0], .010, .030) * fall(s.d[i], .065, .100); h[b] = 0; s.near = h; v = lap(v, s.E[s.sewn[s.E].all(1)], h, 12); n = normals(v, s.t)
        v[s.on] += ((v - s.v)[s.by] * s.share).sum(1) * s.much; h = np.zeros(len(v)); h[s.on] = not s.vest; v = lap(v, s.E, k * h * .6, 12)
        v[s.on] -= ((n[s.by] * s.share).sum(1) * (.0035 * fall(s.d[s.on], .050, .066) * s.seam)[:, None]); h[:] = 0; h[s.on] = (s.d[s.on] < .052) & s.seam; s.gone = (h[s.j] > 0) | s.shut[s.j]      # a jacket's raised seams sink into the cloth before they come to the armpit, and right in it there are none
        s.v = v; n = normals(s.v, s.t); on = (k > 0)[s.j][:, None]; k = lap((k > 0)[:, None] * 1., s.E, 1., 1)[s.j]
        return np.where(on, s.v[s.j], V), np.where(k > 0, unit(N * (1 - k) + n[s.j] * k), N)
    def crumpled(s, v):
        """where the sleeve and the side are folded sharper than 45 degrees under the arm, 0 to 1. In a thick, padded jacket, with its coarser net, that is a good way down the sleeve; in the others the folds there are meant"""
        r = .105 if s.net < .7 else .065; f = unit(np.cross(v[s.t[:, 1]] - v[s.t[:, 0]], v[s.t[:, 2]] - v[s.t[:, 0]])); e = np.sort(np.r_[s.t[:, :2], s.t[:, 1:], s.t[:, [2, 0]]], 1); w = np.tile(np.arange(len(s.t)), 3); o = np.lexsort(e.T); e, w = e[o], w[o]; i = np.nonzero((e[1:] == e[:-1]).all(1))[0]
        h = np.zeros(len(v)); h[e[i[(f[w[i]] * f[w[i + 1]]).sum(1) < .7]]] = 1; h *= s.big * fall(s.d, r, r + .02) * (np.abs(v[:, 0]) < .235) * fall(v[:, 2], s.pit[2] + .02, s.pit[2] + .05); return np.minimum(1, lap(h[:, None], s.E, 1., 3)[:, 0] * 3)
    def room(s, V, P, skin, want=.008):
        """a short sleeve lies nowhere closer than `want` to the arm from 6 cm below the shoulder to its hem, or the skin would come out beside the hem of a lifted arm, first on a broad build. All layers move the same way: the lining and the band go along with the sleeve"""
        a = skin[:, [i for i, n in enumerate(NAMES) if n[:-1] in {"arm", "fore"}]].sum(1) > .5; V = V.copy(); on = s.sleeve()
        for side in (1, -1):
            m = np.array([side, 1, 1]); i = np.nonzero(a & (P[:, 0] * side > 0))[0]; t = np.nonzero(on & (V[:, 0] * side > 0))[0]; round_, e = upperarm(P[i] * m); turn = lambda q: np.arctan2(q @ e[1], q @ e[0])
            d, q = round_(P[i] * m); w = turn(q); tr = cKDTree(np.c_[d, np.cos(w) * .05, np.sin(w) * .05]); thick = np.linalg.norm(q, axis=1)
            d, q = round_(V[t] * m); w = turn(q); r = np.linalg.norm(q, axis=1); g, j = tr.query(np.c_[d, np.cos(w) * .05, np.sin(w) * .05], k=6); h = 1 / (g + .002) ** 2; back = q[:, 1] / np.maximum(r, 1e-4)
            much = want + .014 * ss(.195, .225, d[back > .7].max()) * ss(.10, .15, d); need = np.maximum(0, much - (r - (thick[j] * h).sum(1) / h.sum(1))) * ss(.035, .065, d) * (d < .21)      # and a sleeve that reaches over the elbow has room for its corner when the arm is bent, on all sides, since the arm turns in it
            G = np.zeros((20, 24)); np.maximum.at(G, (np.clip((d / .01).astype(int), 0, 19), ((w / (2 * np.pi) + 1) * 24).astype(int) % 24), need); G = np.max([np.roll(G, b, 1) for b in (-1, 0, 1)], 0); G = np.maximum(G, np.maximum(np.r_[G[1:], G[-1:]], np.r_[G[:1], G[:-1]]))      # what the innermost layer needs, by its place on the arm, and a little further
            for _ in range(2): G = (2 * G + np.roll(G, 1, 1) + np.roll(G, -1, 1)) / 4; G = (2 * G + np.r_[G[:1], G[:-1]] + np.r_[G[1:], G[-1:]]) / 4
            u, z = np.clip(d / .01 - .5, 0, 18.999), ((w / (2 * np.pi) + 1) * 24 - .5) % 24; a0, b0 = u.astype(int), z.astype(int) % 24; b1 = (b0 + 1) % 24; u, z = u - a0, z % 1; more = (G[a0, b0] * (1 - u) + G[a0 + 1, b0] * u) * (1 - z) + (G[a0, b1] * (1 - u) + G[a0 + 1, b1] * u) * z
            V[t] += q / np.maximum(r, 1e-4)[:, None] * (more * ss(.03, .05, d))[:, None] * m
        return V
    def sleeve(s):
        """the points of the sleeves with everything on them: a lining, the band at the end, a button"""
        rest = ~s.arm; q = connected_components(coo_matrix((np.ones(rest[s.E].all(1).sum()), s.E[rest[s.E].all(1)].T), (len(s.v),) * 2), directed=False)[1]; x = np.abs(s.v[:, 0]) - .148; far = (x * .4787 - (s.v[:, 2] - 1.185) * .8648) > .05; n = np.bincount(q)
        return (s.arm | (rest & (np.bincount(q, far * (np.abs(s.v[:, 0]) > .17)) > .8 * n)[q]))[s.j]
    def weights(s, W, P, skin):
        X = np.zeros((len(s.v), W.shape[1])); np.add.at(X, s.j, W); X /= X.sum(1, keepdims=True); z = s.v[:, 2]; low = fall(z, s.pit[2] + .015, s.pit[2] + .065)[:, None]; limb = [i for i, n in enumerate(NAMES) if n[:-1] in {"arm", "fore", "hand"} | FINGERS]; a = skin[:, limb].sum(1)
        rest = ~s.arm; q = connected_components(coo_matrix((np.ones(rest[s.E].all(1).sum()), s.E[rest[s.E].all(1)].T), (len(s.v),) * 2), directed=False)[1]; arm = s.arm | (rest & (np.bincount(q, X[:, limb].sum(1)) > .5 * np.bincount(q))[q])      # and the band at the end of a sleeve, a button or a pocket on it
        for mine, on in ((arm & (low[:, 0] > 0), a >= .5), (~arm & (low[:, 0] > 0) & (np.abs(s.v[:, 0]) > .06) & (z > .95), a < .5)):
            d, i = cKDTree(P[on]).query(s.v[mine], k=8); w = 1 / (d + .004) ** 2; w /= w.sum(1)[:, None]; X[mine] += ((skin[on][i] * w[..., None]).sum(1) - X[mine]) * low[mine]
        # the end of a short sleeve goes with the arm all the way round, also underneath, where it lies close to the side: or a lifted arm leaves its hem behind and pulls it into a point
        at = {n: np.array(q) for n, q, *_ in BONES}; way = unit(at["handL"] - at["armL"]); p = np.c_[np.abs(s.v[:, 0]), s.v[:, 1:]] - at["armL"]; down = p @ way; p = p - down[:, None] * way; e1 = unit(np.array([.8648, 0, .4787])); hold = np.zeros(len(X)); turn = ((np.arctan2(p @ np.cross(way, e1), p @ e1) / (2 * np.pi) + 1) * 24).astype(int) % 24
        for q in (s.v[:, 0] < 0, s.v[:, 0] > 0):
            i = np.nonzero(q & arm & (np.linalg.norm(p, axis=1) < .13))[0]; end = np.full(24, -1.); np.maximum.at(end, turn[i], down[i]); end = np.maximum(end, np.maximum(np.roll(end, 1), np.roll(end, -1))); hold[i] = np.maximum(hold[i], fall(end[turn[i]] - down[i], .014, .040) * fall(end[turn[i]], .14, .20))
        t = np.nonzero(hold)[0]
        if len(t): d, i = cKDTree(P[a >= .98]).query(s.v[t], k=8); w = 1 / (d + .004) ** 2; w /= w.sum(1)[:, None]; X[t] += ((skin[a >= .98][i] * w[..., None]).sum(1) - X[t]) * hold[t][:, None]
        if s.vest: t = np.nonzero(s.tuck * low[:, 0])[0]; i = np.nonzero(~s.own & (z > .95))[0]; d, j = cKDTree(s.v[i]).query(s.v[t], k=4); w = 1 / (d + .002) ** 2; w /= w.sum(1)[:, None]; much = (s.tuck[t] * low[t, 0])[:, None]; tucked = lambda X: X[t] + ((X[i[j]] * w[..., None]).sum(1) - X[t]) * much; X[t] = tucked(X)
        k = fall(s.d, .050, .140) * fall(z, s.pit[2] + .015, s.pit[2] + .065) * (1 - s.tuck) * (1 - hold); X = lap(X, s.E, k, int(np.clip(140 * s.net, 60, 500))); X = lowered(X / X.sum(1, keepdims=True), k)
        if s.vest: X[t] = tucked(X)      # once more, now that the vest has its own: or on a broad build the end of the sleeve came out through its side
        X[s.under] += ((X[s.up] * s.part).sum(1) - X[s.under]) * s.with_; X[s.on] += ((X[s.by] * s.share).sum(1) - X[s.on]) * s.much; h = np.zeros(len(X)); h[s.on] = fall(s.d[s.on], .070, .100)
        if len(s.firm): X[s.firm] += ((X[s.at] * s.give).sum(1) - X[s.firm]) * fall(s.d[s.firm], .085, .120)[:, None]
        X = lap(X, s.E, h, 20)
        if len(s.tie): b = s.tie[:, 0]; i = np.nonzero(s.main)[0]; d, j = cKDTree(s.v[i]).query(s.v[b], k=4); w = 1 / (d + .001) ** 2; X[b] = (X[i[j]] * (w / w.sum(1, keepdims=True))[..., None]).sum(1); X = lap(X, s.E[s.sewn[s.E].all(1)], s.near, 12)
        return (X / X.sum(1, keepdims=True))[s.j]
def without(g, gone):
    """a piece without the triangles that only lie between these points; its parts and the thin layers at its end stay the same ones"""
    f = ~gone[g["T"]].all(1); k = np.r_[0, np.cumsum(f)]; n = len(f); g = {**g, "T": g["T"][f]}
    if g.get("thin"): g["thin"] = int(k[n] - k[n - g["thin"]])
    if "parts" in g: g["parts"] = [[q, int(k[a // 3]) * 3, m if m < 0 else int(k[(a + m) // 3] - k[a // 3]) * 3] for q, a, m in g["parts"]]
    return g
def skirted(W, V, on, w):
    """a skirt hangs from one leg to the other: its points go evenly over from the right leg to the left one, and the feet don't pull at it"""
    W = W.copy(); k = .5 + .5 * np.sin(np.pi / 2 * np.clip(V[on, 0] / w, -1, 1))
    for q in "LR": W[on, IX["shin" + q]] += W[on, IX["foot" + q]]; W[on, IX["foot" + q]] = 0
    for a in ("leg", "shin"): L, R = IX[a + "L"], IX[a + "R"]; s = W[on, L] + W[on, R]; W[on, L], W[on, R] = s * k, s * (1 - k)
    return W
