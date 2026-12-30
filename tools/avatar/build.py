"""Builds the figure's files.  python3 build.py                       everything -> app/public/body/avatar/ (one file for each piece) and body/avatar/
                             python3 build.py part.bin hair-long,top-tee   only these pieces in one file, to look at them with view.mjs"""
import sys, time; from shoes import *; from hair import *; from faces import *; from pack import Pack; import cuts, morecuts, boys, girls, coils, feet, ears, hands
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "..", "app", "public", "body", "avatar"); ONLY = set(sys.argv[2].split(",")) if len(sys.argv) > 2 else None
T1 = time.time(); pk = Pack(); items, WORN = {}, {}
def log(n, v, t): print(f"{n:14s} {len(v):6d} v {len(t):6d} t  {time.time() - T1:5.1f}s", flush=True)
def elbowed(p, up, down, point):
    """what lies round an elbow: from `up` metres before it to `down` metres past it on the side it bends to, and `point` metres on both sides of it all the way round"""
    e = np.c_[np.abs(p[:, 0]), p[:, 1:]] - [.249, .036, 1.]; a = e @ [.479, -.157, -.864]; return (np.linalg.norm(e - np.outer(a, [.479, -.157, -.864]), axis=1) < .07) & (a > -up) & (a < down) & ((e @ [-.038, -.987, .158] > -.010) | (np.abs(a) < point))
W0 = weights(P0); c = V0[Q].mean(1); fine = (c[:, 2] > 1.33) & (c[:, 1] < .03) | feet.FINE | hands.FINE | elbowed(P0[Q].mean(1), .088, .072, .034); S, T, src = subdivide(N0, Q, fine); S, T, src = finer(S, T, src, fine, elbowed((S @ P0)[quadsof(T, src, fine)[1]].mean(1), .064, .050, .022) | EAR[Q[src[quadsof(T, src, fine)[0][:, 0]]]].any(1)); S, T, src = finest(S, T, src, elbowed(S @ P0, .016, .016, .0)); P, NAILS, TOESHADE = feet.toes(S @ P0, S, T); P = ears.folds(P, T, S @ (EAR * 1.) > .5)
P, HNAILS, HSHADE = hands.shape(P, S, T); NAILS = np.maximum(NAILS, HNAILS); W = hands.corner(S @ W0, P, IX, T)                  # the toes (feet.py), the ears (ears.py), then the fingers (hands.py)
FIST = hands.settle(P, W, T, IX, {**hands.fist(P, W, T, IX, S), **hands.folded(P, W, T, IX)}); FIST |= hands.raised(P, W, T, IX, FIST); P, W, T, S, src, FIST, NAILS, TOESHADE, HSHADE = hands.rounder(P, W, T, IX, S, src, FIST, NAILS, TOESHADE, HSHADE)                                          # the corrective shape of the closed fist (hands.py), blended in by the app
N = normals(P, T); skin = (P, T); sk = Skull(P, T, neck=True); LINE.update(nape=sk.nape - NAPE, ear=sk.ear)
ao = ambient(Rays(skin), P, N, far=.12); q = S @ finish(girl(), 2); k_ = S @ (fall(AROUND, 7, 9) * 1.); ao += (ambient(Rays((q, T)), q, normals(q, T), far=.12) - ao) * k_             # round the eyes the light of the calmest kind, as the folds are painted for each kind
inm = S @ INMOUTH.astype(float); ear = S @ EAR.astype(float); e_ = np.where(ear > .5)[0]; deep = np.zeros(len(P)); deep[e_] = 1 - ambient(Rays((P, T)), P[e_], N[e_], far=.022); deep[e_], ao[e_] = (ears.evened(P[e_], N[e_], q_[e_]) for q_ in (deep, ao)); ao = ao * (1 - .72 * ss(.10, .55, deep) * ear)      # the folds of the ear are small: they get a shade of their own size
FLUSH = lap((ear * (.30 + .70 * ss(.08, .48, deep)) * (.45 + .55 * ss(-.3, .3, (N * np.c_[np.sign(P[:, 0]), np.ones((len(P), 2))]) @ ears.OUTWARD)))[:, None], edges_of(T), np.where(P[:, 2] > 1.33, 1., 0), 5)[:, 0] * ss(.085, .105, np.abs(P[:, 0]))      # the ear is a little redder than the rest, most down in its folds (shade.ts)
bare = S @ earless(sk, P0, T0, EAR).astype(float)
x, y, z = P.T; frontw = ss(.01, -.04, y) * ss(1.285, 1.32, z) * (1 - ss(.7, 1, ear)); UV = to_uv(P)
# only the skin that can be seen is kept: head and neck, arms, hands, legs and feet. What clothes always cover is not in the file.
f = FS[src]; ct = P[T].mean(1); reg = np.full(len(T), -1); reg[np.isin(f, (6, 27, 28, 29, 37, 44, 45, 46, 47, 48, 49))] = 0; reg[np.isin(f, (259, 260)) & (ct[:, 2] > 1.215) & (np.hypot(ct[:, 0], ct[:, 1] - NC[1]) < .105)] = 6
al = along(ct); reg[np.isin(f, (262, 263))] = 2; reg[np.isin(f, (262, 263)) & (al < .095)] = 1; reg[(reg == 1) & (al < .040)] = -1; reg[(f >= 272) & (f <= 286) | (f == 359)] = 3; reg[(f == 257) | ((f == 256) & (ct[:, 2] < .52))] = 4; reg[(f == 288) | ((f >= 316) & (f <= 322))] = 5
o = np.argsort(reg, kind="stable"); o = o[reg[o] >= 0]; Tk = T[o]; parts = [[n_, int((reg[o] < k).sum()) * 3, int((reg == k).sum()) * 3] for k, n_ in enumerate(("head", "upper", "fore", "hands", "legs", "feet", "yoke"))]
FM = morphs(); KINDS = [P0] + [FM[f"eye{k}"] for k in range(1, len(EYES))]; MO = {k: S @ (q - P0) for k, q in FM.items()}; SHUT = [finish_shut(k) for k in range(len(EYES))]; MO.update({f"shut{k}": S @ (q - KINDS[k]) for k, q in enumerate(SHUT)})
fl = P0.copy(); q_ = unit(fl - C); o_ = sk.off(fl); fl = np.where((EAR & (o_ > .0035))[:, None], C + q_ * (np.linalg.norm(fl - C, axis=1) - (o_ - .0035) * 1.)[:, None], fl); MO["flat"] = S @ (lap(fl, E0, EAR * .6, 6) - P0)                    # the ears lie flat under a hijab
fl = P + MO["flat"]; q_, o_ = unit(fl - C), sk.off(fl); MO["flat"] -= q_ * (ss(.0, .3, ear) * np.maximum(o_ - .0015, 0))[:, None]      # and so do their folds (ears.py), which P has and P0 has not, or they come through a tight one
yk = np.zeros(len(P)); yk[np.unique(T[reg == 6])] = 1; P = P - N * (.014 * yk * ss(1.290, 1.262, z))[:, None]          # the neckline goes in under the clothes
q = (P * np.c_[np.where(x < 0, -1, 1), np.ones((len(P), 2))]); a_ = along(P); ax_ = SHOULDER + a_[:, None] * ARMD; k_ = (S @ ARM.astype(float)) * ss(.150, .118, a_) * .14; q = q + (ax_ - q) * k_[:, None]; arm_ = S @ ARM.astype(float); d_, r_ = upperarm(q[arm_ > .5])[0](q); q -= r_ * (arm_ * ss(.112, .070, d_) * .38)[:, None]; P = q * np.c_[np.where(x < 0, -1, 1), np.ones((len(P), 2))]      # and the arm goes in under the sleeve; further in, where nobody sees it, it is thinner still, or it would come out through the cloth when it is lifted
seen = (P, T[(reg == 0) | (reg == 2) | (reg == 3)])                                                    # the skin that shades the clothes
pk.add("skin", P, Tk, np.c_[hands.shaded(feet.shaded(ao, TOESHADE), HSHADE), frontw, np.where(hairline(*angles(unit(P - C)), **{**LINE, "burn": 112}, skin=True) > np.where(np.abs(angles(unit(P - C))[0]) > 120, -.25, -.12), 1 - ss(.0, .5, bare), beard(P)), np.maximum(np.maximum(ss(.5, 1, inm), NAILS), FLUSH)], W, uv=UV, parts=parts, morphs=MO); log("skin", P, Tk)
for k_, dv in FIST.items(): pk.move("skin", k_, dv)                                              # fistL, fistR, sideL, sideR, thumbL, thumbR, upL, upR
hands.lit(pk, P, W, T, IX, FIST)                                                               # and how the light falls on the raised hand
LA = [lashes((S @ q, T), k) for k, q in enumerate(KINDS)]; v, t, uv = LA[0]; pk.add("lash", v, t, np.ones((len(v), 4)), uv=uv, bone="head", morphs={**{f"face{k}": lashes((S @ FM[f"face{k}"], T))[0] - v for k in FACES}, **{f"eye{k}": LA[k][0] - v for k in range(1, len(EYES))}, **{f"shut{k}": lashes((S @ q, T), k, 1.)[0] - LA[k][0] for k, q in enumerate(SHUT)}}); items["lash"] = dict(slot="lash", mat="lash")
v, t, col = teeth(FM["mouth1"]); pk.add("teeth", v, t, col, bone="head", morphs={f"{n}{k}": teeth(FM["mouth1"] + FM[f"{n}{k}"] - P0)[0] - v for n, K in (("face", FACES), ("lips", LIPS)) for k in K}); items["teeth"] = dict(slot="teeth", mat="plain")
CLOTH = ("cloth", "stripe", "denim", "print", "knit", "jacket", "track", "check", "flora", "cord", "sewn")
def laid(V, F):
    """where a hem, a pocket or a collar lay before the cloth fell: it goes along with the nearest cloth, and what is further than 5 cm from it stays where it is"""
    k = ~np.isnan(F[:, 0]); d, j = cKDTree(V[k]).query(V[~k]); F = F.copy(); F[~k] = V[~k] + (F[k] - V[k])[j] * fall(d, .012, .05)[:, None]; return F
def hemline(name, V, W_, kw, n=24):
    """how high the hem of a top or a skirt is, all the way round: it shades what it hangs over (shade.ts, `edge`)"""
    if name[:4] != "top-" and not (name[:4] == "bot-" and (kw.get("stride", 1) < 1 or V[:, 2].min() > .3)): return {}
    arm = W_[:, [IX[b + s] for b in ("arm", "fore", "hand") for s in "LR"]].sum(1); a = np.arctan2(V[:, 0], -(V[:, 1] - .026)); ok = (arm < .3) & (V[:, 2] < 1.); z = np.array([np.min(V[ok & (np.abs(np.angle(np.exp(1j * (a - t)))) < .07), 2], initial=1.) for t in np.arange(n) * 2 * np.pi / n])
    f = [-2, -1, 0, 1, 2] if z[0] - min(z[-2], z[2]) > .010 else [-1, 0, 1]; z[f] = z[f].max(); return dict(edge=[int(round(x * 1e4)) for x in z])      # between the fronts of an open jacket the shade comes from the T-shirt's hem and is even: a wedge of light there drew a shape on the trousers, which have to be plain
def hardparts(g, order):
    """the buttons of a piece, [first point, how many] each, as they lie in the file: a broad build moves them and does not stretch them (figure.ts)"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    T = g["T"]; n = len(g["V"]); h = np.abs(g["c"][:, 2] - .15) < .01; at = np.full(n, -1); at[order] = np.arange(len(order)); E = np.r_[T[:, :2], T[:, 1:]]; k = connected_components(coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (n, n)), directed=False)[1]; k = np.where(h & (at >= 0), k, -1); out = []
    for c in np.unique(k[k >= 0]): i = at[k == c]; assert np.ptp(i) == len(i) - 1; out.append([int(i.min()), len(i)])
    return sorted(out)
def wearit(name, g, mat, hides, under=seen, hang=0, **kw):
    if ONLY and name not in ONLY: return
    if g is None or "of" in kw: items[name] = dict(slot=name.split("-")[0], mat=mat, hides=hides, **kw); return      # the same shape as another piece, only drawn differently, or a dress that is only other pieces (`with`)
    g = g()
    if name[:4] == "bot-" and "rise" not in kw: from trousers import raised; g = raised(g)      # no gap at the waist under a short top
    sl = (g["c"][:, 2] > .25) & (g["c"][:, 2] < .8) | g.get("arm", False); pit = Underarm(g["V"], g["T"], sl, g.get("parts")) if name[:4] in ("top-", "dres") and sl.sum() > 100 and not kw.get("pit") else None
    if pit: V_, N_ = pit.smooth(g["V"], g["N"]); V_ = V_ if "fore" in hides else pit.room(V_, P, W); g = without({**g, "V": V_, "N": N_}, pit.gone)
    own = g["T"][:len(g["T"]) - g.get("thin", 0)]; a_ = beside_layers(g["V"], g["T"], g["N"], ambient(Rays((g["V"], own), under), g["V"], g["N"], far=.12, off=.002), Rays((g["V"], own))); a_ = np.where(g["ao"] < 0, -g["ao"], np.where(g["ao"] > 1, np.maximum(a_, g["ao"] - 1), np.minimum(a_, g["ao"])))
    if kw.get("worn", 1) and mat in CLOTH: low, high = hollows(g["V"], g["T"], g["N"]); k_ = kw.get("worn", 1); a_ = a_ * (1 - (.32 * low + .06 * (1 - high)) * k_)              # folds: darker in the bottom, lighter on the ridge
    W_ = follow(g["V"], P, W, g["T"], at=g.get("at")); pt = {}
    if kw.pop("pit", 0): W_, a_ = eased(W_, a_, g["V"], g["T"])
    elif pit: W_ = pit.weights(W_, P, W)
    if "web" in kw: from trousers import between; W_ = between(W_, laid(g["V"], g["flat"]), kw["web"])      # trousers whose legs part low; the row keeps it, since a long coat presses them in (figure.ts)
    if hang: W_ = skirted(W_, g["V"], np.unique(g["T"][:g["parts"][0][2] // 3] if "parts" in g else g["T"]), hang)
    if "flat" in g: pt["flat"] = laid(g["V"], g["flat"])
    if "wide" in g: pt["wide"] = True
    if "twin" in g: pt["twin"] = True
    if "parts" in g: pt["parts"] = ([[n, a, k if k >= 0 else len(g["T"]) * 3 - a] for n, a, k in g["parts"]])
    if "carry" in kw: W_ = None; pt["bone"] = "handL"                                      # a bag in the hand hangs from it (app/src/avatar/moves/carry.ts)
    kw = {**kw, **hemline(name, g["V"], W_, kw)}; knobs = kw.pop("knobs", 0); order = pk.add(name, g["V"], g["T"], np.c_[a_, g["c"]], W_, uv=g["uv"], nm=g["N"], morphs=g.get("morphs"), **pt); items[name] = dict(slot=name.split("-")[0], mat=mat, hides=hides, **kw, **(dict(knobs=hardparts(g, order)) if knobs else {})); log(name, g["V"], g["T"])
    for f_ in ("hem", "bed", "hall"):
        if f_ in g: items[name][f_] = g[f_]
    if name[:4] in ("top-", "dres"): k = np.zeros(len(g["V"]), bool); k[np.unique(np.concatenate([g["T"][a // 3:(a + n) // 3].ravel() for q, a, n in pt.get("parts", [["", 0, len(g["T"]) * 3]]) if q != "hood"]))] = 1; WORN[name] = np.where(k[:, None], g["V"], 0), W_      # what a head cloth lies on
wearit("top-hoodie", top_hoodie, "cloth", ["upper", "fore", "yoke"], seam=[.007, .003], hood=1, stuff="fleece"); wearit("top-tee", top_tee, "cloth", ["upper"], seam=[.016, .003], stuff="jersey"); wearit("top-fit", lambda: roomy(tee()), "cloth", ["upper"], seam=[.016, .0125], stuff="jersey"); wearit("top-stripe", top_stripe, "stripe", ["upper", "fore"], seam=[.012, .003], stuff="jersey"); wearit("top-knit", top_knit, "knit", ["upper", "fore"]); wearit("top-jacket", top_jacket, "jacket", ["upper", "fore"], seam=[.006, .003], stuff="wool"); wearit("top-blouse", top_blouse, "cloth", ["upper", "fore"], seam=[.012, .006], stuff="poplin"); import trousers; wearit("bot-jog", trousers.joggers, "cloth", ["legs", "tongue", "bow"], seam=[0, 0, 2], stuff="sweat", web=trousers.CROTCH["jog"]); wearit("bot-skirt", bot_skirt, "cloth", ["legs", "sock"], hang=.10, seam=[.012, 0], stride=.85); wearit("bot-maxi", bot_maxi, "cloth", ["legs"], hang=.12, seam=[.012, 0, 4], stride=.55, stuff="linen", worn=1.); wearit("bot-shorts", trousers.shorts, "cloth", [], seam=[.020, -1, 1], stuff="drill", web=trousers.CROTCH["shorts"]); wearit("bot-jeans", jeans, "denim", ["legs", "shaft", "sock", "tongue", "bow"], seam=[0, 0, 17]); wearit("shoe-sneak", sneaker, "shoe", ["feet"]); wearit("shoe-high", hightop, "shoe", ["feet", "ankle"])
# top-fit: a T-shirt that sits close, no choice of its own: dresses are sewn from it, and it is what a pinafore is worn over
for m in ("coats", "jackets", "trousers", "firstcuts", "skirts", "highwaist", "sets", "dresses", "bags", "purses", "formal", "blazers", "gowns", "cobbler", "boots", "trainers", "lowshoes", "runners", "highshoes", "sandals", "girltops"):                                              # more clothes, one file for each kind: PIECES = [(name, function, material, what it hides, {more for wearit or for the piece's row})]
    if os.path.exists(os.path.join(HERE, m + ".py")):
        for n_, g_, mat_, hides_, more in __import__(m).PIECES: wearit(n_, g_, mat_, hides_, **more)
from skirts import hips; pk.extra["hips"] = hips()                                                 # how far out a skirt lies at the least: a long coat presses a wide one in to that (figure.ts)
from specs import add_specs; add_specs(pk, items, FM, [KINDS[1], KINDS[9]], ONLY, log)               # glasses, headphones and earrings (specs.py)
from hats import add_hats; pk.extra["skull"] = add_hats(pk, items, skin, [P0, *[FM[k] for k in FM if k[:4] in ("face", "chin")]], ONLY)       # the ten hats (hats.py)
body = (cKDTree(S @ P0), S @ P0, N)
fl = S @ P0 + MO["flat"]; k = ear < .5; lying = ((cKDTree(fl[k]), fl[k], normals(fl, T)[k]), (fl, T))         # under hair that falls over them the ears lie flat, and their folds push no lock aside
for n_ in cuts.STYLES:                                                                                # the hairstyles (cuts.py, morecuts.py)
    if not ONLY or "hair-" + n_ in ONLY: print(f"hair-{n_:9s} {cuts.add_hair(pk, items, n_, sk, body, skin, lying):6d} t  {time.time() - T1:5.1f}s", flush=True)
from covers import add_covers, pressed; CO = add_covers(pk, items, P, W, T, reg, MO, ONLY, log)       # hijabs, turban, ghutra and shemagh, beanie (covers.py)
for k_ in CO if WORN else ():
    for n_, m in pressed(WORN, CO[k_], (P, T, W)).items(): pk.move(n_, "veil-" + k_, m); print(f"{n_:14s} gives way {np.abs(m).max() * 1000:.0f} mm under {k_}")
import beards; beards.add(pk, items, P, Tk, inm, ONLY, log)                                       # beards lie on the skin as it is stored
for q in items.values(): q.update({k: v for k, v in items.get(q.get("of"), {}).items() if k == "web" and k not in q})      # where the legs part goes with the shape
bones = [[n, p, [round(h[0], 5), round(h[2], 5), round(-h[1], 5)]] for n, h, t, p in BONES]
pk.save(OUT, bones=bones, items=items, marks=dict(marks(P0, KINDS), noses=[NOSTRILS.get(k, [1, 0, 1, 1]) for k in range(len(NOSES) + 1)]), eyes=[eyeball(k) for k in range(len(EYES))], lean=LEAN.tolist())
if OUT.endswith(".bin"): print(os.path.getsize(OUT) // 1024, "KB")
else:
    size = {f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in os.listdir(OUT)}; print(sum(size.values()), "KB in", len(size), "files; the largest:", *sorted(size.items(), key=lambda q: -q[1])[:8])
    if len(sys.argv) < 2: import shutil; to = os.path.join(HERE, "..", "..", "body", "avatar"); shutil.rmtree(to, ignore_errors=True); shutil.copytree(OUT, to)       # the site at the top of the repository has its own copy
