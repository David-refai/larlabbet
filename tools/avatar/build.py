"""Builds the figure's file.   python3 build.py                       everything -> app/public/body/avatar.bin
                             python3 build.py part.bin hair-long,top-tee   only these pieces, to look at them with view.mjs"""
import sys, time; from clothes import *; from hair import *; from faces import *; from pack import Pack; import styles
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "..", "app", "public", "body", "avatar.bin"); ONLY = set(sys.argv[2].split(",")) if len(sys.argv) > 2 else None
T1 = time.time(); pk = Pack(); items = {}
def log(n, v, t): print(f"{n:14s} {len(v):6d} v {len(t):6d} t  {time.time() - T1:5.1f}s", flush=True)
W0 = weights(P0); c = V0[Q].mean(1); fine = (c[:, 2] > 1.33) & (c[:, 1] < .03); S, T, src = subdivide(N0, Q, fine); P = S @ P0; W = S @ W0; N = normals(P, T); skin = (P, T)
ao = ambient(Rays(skin), P, N, far=.12); q = S @ finish(girl(), 2); k_ = S @ (fall(AROUND, 7, 9) * 1.); ao += (ambient(Rays((q, T)), q, normals(q, T), far=.12) - ao) * k_             # round the eyes the light of the calmest kind, as the folds are painted for each kind
inm = S @ INMOUTH.astype(float); ear = S @ EAR.astype(float)
x, y, z = P.T; frontw = ss(.01, -.04, y) * ss(1.285, 1.32, z) * (1 - ss(.7, 1, ear)); UV = to_uv(P)
# only the skin that can be seen is kept: head and neck, arms, hands, legs and feet. What clothes always cover is not in the file.
f = FS[src]; ct = P[T].mean(1); reg = np.full(len(T), -1); reg[np.isin(f, (6, 27, 28, 29, 37, 44, 45, 46, 47, 48, 49))] = 0; reg[np.isin(f, (259, 260)) & (ct[:, 2] > 1.215) & (np.hypot(ct[:, 0], ct[:, 1] - NC[1]) < .105)] = 6
al = along(ct); reg[np.isin(f, (262, 263))] = 2; reg[np.isin(f, (262, 263)) & (al < .095)] = 1; reg[(f >= 272) & (f <= 286) | (f == 359)] = 3; reg[(f == 257) | ((f == 256) & (ct[:, 2] < .52))] = 4; reg[(f == 288) | ((f >= 316) & (f <= 322))] = 5
o = np.argsort(reg, kind="stable"); o = o[reg[o] >= 0]; Tk = T[o]; parts = [[n_, int((reg[o] < k).sum()) * 3, int((reg == k).sum()) * 3] for k, n_ in enumerate(("head", "upper", "fore", "hands", "legs", "feet", "yoke"))]
FM = morphs(); KINDS = [P0] + [FM[f"eye{k}"] for k in range(1, len(EYES))]; MO = {k: S @ (q - P0) for k, q in FM.items()}; SHUT = [finish_shut(k) for k in range(len(EYES))]; MO.update({f"shut{k}": S @ (q - KINDS[k]) for k, q in enumerate(SHUT)})
fl = P0.copy(); q_ = unit(fl - C); o_ = Skull(P, T).off(fl); fl = np.where((EAR & (o_ > .0035))[:, None], C + q_ * (np.linalg.norm(fl - C, axis=1) - (o_ - .0035) * 1.)[:, None], fl); MO["flat"] = S @ (lap(fl, E0, EAR * .6, 6) - P0)                    # the ears lie flat under a hijab
yk = np.zeros(len(P)); yk[np.unique(T[reg == 6])] = 1; P = P - N * (.014 * yk * ss(1.290, 1.262, z))[:, None]          # the neckline goes in under the clothes
q = (P * np.c_[np.where(x < 0, -1, 1), np.ones((len(P), 2))]); a_ = along(P); ax_ = SHOULDER + a_[:, None] * ARMD; k_ = (S @ ARM.astype(float)) * ss(.150, .118, a_) * .14; q = q + (ax_ - q) * k_[:, None]; P = q * np.c_[np.where(x < 0, -1, 1), np.ones((len(P), 2))]      # and the arm goes in under the sleeve
seen = (P, T[(reg == 0) | (reg == 2) | (reg == 3)])                                                    # the skin that shades the clothes
pk.add("skin", P, Tk, np.c_[ao, frontw, np.where(hairline(*angles(unit(P - C)), side=101, burn=112) > -.12, 1 - ss(.0, .5, ear), beard(P)), ss(.5, 1, inm)], W, uv=UV, parts=parts, morphs=MO); log("skin", P, Tk)
LA = [lashes((S @ q, T), k) for k, q in enumerate(KINDS)]; v, t, uv = LA[0]; pk.add("lash", v, t, np.ones((len(v), 4)), uv=uv, bone="head", morphs={**{f"face{k}": lashes((S @ FM[f"face{k}"], T))[0] - v for k in FACES}, **{f"eye{k}": LA[k][0] - v for k in range(1, len(EYES))}, **{f"shut{k}": lashes((S @ q, T), k, 1.)[0] - LA[k][0] for k, q in enumerate(SHUT)}}); items["lash"] = dict(slot="lash", mat="lash")
v, t, col = teeth(FM["mouth1"]); pk.add("teeth", v, t, col, bone="head", morphs={f"face{k}": teeth(FM["mouth1"] + FM[f"face{k}"] - P0)[0] - v for k in FACES}); items["teeth"] = dict(slot="teeth", mat="plain")
def wearit(name, g, mat, hides, under=seen, hang=0, **kw):
    if ONLY and name not in ONLY: return
    g = g(); a_ = ambient(Rays((g["V"], g["T"]), under), g["V"], g["N"], far=.12, off=.002); a_ = np.where(g["ao"] < 0, -g["ao"], np.minimum(a_, g["ao"])); W_ = follow(g["V"], P, W, g["T"]); pt = {}
    if hang: W_ = skirted(W_, g["V"], np.unique(g["T"][:g["parts"][0][2] // 3] if "parts" in g else g["T"]), hang)
    if "parts" in g: pt = dict(parts=[[n, a, k if k >= 0 else len(g["T"]) * 3 - a] for n, a, k in g["parts"]])
    pk.add(name, g["V"], g["T"], np.c_[a_, g["c"]], W_, uv=g["uv"], nm=g["N"], **pt); items[name] = dict(slot=name.split("-")[0], mat=mat, hides=hides, **kw); log(name, g["V"], g["T"])
wearit("top-hoodie", top_hoodie, "cloth", ["upper", "fore", "yoke"]); wearit("top-tee", tee, "cloth", ["upper"]); wearit("top-stripe", top_stripe, "stripe", ["upper", "fore"], seam=[.018, 0]); wearit("top-knit", top_knit, "knit", ["upper", "fore"]); wearit("top-jacket", top_jacket, "jacket", ["upper", "fore"]); wearit("bot-jog", bot_jog, "cloth", ["legs"]); wearit("bot-skirt", bot_skirt, "cloth", ["legs", "sock"], hang=.10, seam=[.012, 0]); wearit("bot-maxi", bot_maxi, "cloth", ["legs"], hang=.12); wearit("bot-shorts", bot_shorts, "cloth", [], seam=[.020, 0]); wearit("bot-jeans", jeans, "denim", ["legs", "shaft", "sock"]); wearit("shoe-sneak", shoes, "shoe", ["feet"]); wearit("shoe-high", lambda: shoes(True), "shoe", ["feet", "ankle"])
for k_ in RIMS:
    if not ONLY or "glass-" + k_ in ONLY: g = glasses(k_, [P0, KINDS[1], KINDS[9], *[FM[f"face{i}"] for i in FACES]]); pk.add("glass-" + k_, g["V"], g["T"], np.c_[np.ones(len(g["V"])), g["c"]], bone="head"); items["glass-" + k_] = dict(slot="glass", mat="plain"); log("glass-" + k_, g["V"], g["T"])
from hats import add_hats; pk.extra["skull"] = add_hats(pk, items, skin, [P0, *[FM[k] for k in FM if k[:4] in ("face", "chin")]], ONLY)       # the ten hats (hats.py)
sk = Skull(S @ P0, T); body = (cKDTree(S @ P0), S @ P0, N)
T_ = {}
for n_, f_ in styles.STYLES.items():
    if ONLY and "hair-" + n_ not in ONLY: continue
    g_, info = f_(sk, body); L_ = {**LINE, **info.pop("line", {})}; pf = info.pop("puffs", None); tn = 0
    if pf:      # tight curls: small coils, each a piece of its own
        k = np.cumsum([0] + [len(q["V"]) for q in pf]); v, n, l_, u_, to, se = (np.concatenate([q[x] for q in pf]) for x in ("V", "N", "L", "U", "tone", "seed")); t = np.concatenate([q["T"] + a for q, a in zip(pf, k)]); a_ = ambient(Rays((v, t), skin), v, n, far=.05, off=.002, k=40); tn = len(t)
        pk.add("cap-" + n_, v, t, np.c_[np.clip(a_ * 1.25, 0, 1), np.clip(a_, 0, 1) ** 2 * .5, to, se], uv=u_, nm=n, al=l_, wide=True, bone="head"); items["cap-" + n_] = dict(slot="cap", mat="hair", shine=info.pop("shine", 1))
    if g_: lit(g_, [skin]); pk.locks("hair-" + n_, g_)
    tie = info.pop("tie", None)
    if tie: v, t = tie; n = normals(v, t); pk.add("tie-" + n_, v, t, np.c_[np.clip(ambient(Rays((v, t), *[mesh_of(g)[:2] for g in g_]), v, n, far=.05, off=.002) * 1.2, 0, 1), np.zeros((len(v), 3))], bone="head"); items["tie-" + n_] = dict(slot="tie", mat="cloth")
    items["hair-" + n_] = dict(slot="hair", mat="hair", line=[L_[q] for q in ("front", "temple", "side", "nape", "burn")], **info); print(f"hair-{n_:9s} {sum(len(g['P']) for g in g_):5d} paths {tn + sum(tris(g) for g in g_):6d} t  {time.time() - T1:5.1f}s", flush=True)
if not ONLY or "hair-hijab" in ONLY:
    hd = top_hoodie(); m_ = hd["parts"][0][2]; sv, st = hd["V"], hd["T"][:m_ // 3]; v, t, n, uv = styles.hijab(sk, (sv, st, normals(sv, st))); a_ = ambient(Rays((v, t), (P + MO["flat"], T[reg == 0])), v, n, far=.12, off=.002); hw = follow(v, P, W, t); k_ = ss(1.225, 1.330, v[:, 2])[:, None]; low = hw.copy(); low[:, [i for i, x in enumerate(NAMES) if x[:3] in ("arm", "for", "han", "sho")]] *= .35; low[:, IX["chest"]] += .4; low /= low.sum(1, keepdims=True); hw = low * (1 - k_); hw[:, IX["head"]] += k_[:, 0]
    pk.add("hair-hijab", v, t, np.c_[np.clip(a_ * 1.1, 0, 1), np.zeros((len(v), 3))], hw, uv=uv, nm=n, morphs=worn(v, P, MO)); items["hair-hijab"] = dict(slot="hair", mat="cloth", hides=["hood"], seam=[.006, 0]); log("hair-hijab", v, t)
import beards; beards.add(pk, items, P, Tk, inm, ONLY, log)                                       # beards lie on the skin as it is stored
bones = [[n, p, [round(h[0], 5), round(h[2], 5), round(-h[1], 5)]] for n, h, t, p in BONES]
pk.save(OUT, bones=bones, items=items, marks=dict(marks(P0, KINDS), noses=[[1, 0]] * 5), eyes=[eyeball(k) for k in range(len(EYES))], lean=LEAN.tolist()); print(os.path.getsize(OUT) // 1024, "KB")
