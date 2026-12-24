"""Tops and jackets cut for a girl (David 2026-12-24: "the jackets, the jumpers and the trousers are nearly all for men"). Everything older hangs straight and wide from the shoulder down over the hips.
Here the cut is another: a short body that ends at the waistband (0.84 to 0.85 m), or a seam at the waist with a skirt sewn to it, a closer shoulder, full sleeves gathered into a cuff, round collars, frills and bows, and softer colours.
It is only the cut: no bust and no hips are drawn (rule 5 in samordning.md), and the figure under it is the same.
The shells are cut and dropped as in tailor.py and kept in cache/girl-*.npz: python3 girltops.py [name ...], about 20 seconds each."""
import sys, tailor, gowns as D
from gowns import *; from gowns import gathered as gathered_
from formal import light, bow_
from jackets import *
from tailor import KNIT, FLEECE, HEAVY, COATING, SHIRTING, ROUND, OVAL
SHORT = .893          # where the cloth of a short top ends. The band that is sewn on goes 5 cm further
SHELLS = {
    "girl-knit": lambda: tailor.top(fine=1, hem=SHORT, sleeve=.376, oval=ROUND, ease=.017, drop=.020, belly=.0, behind=.6, long=.008, crook=.022, arm=(.058, .060, .068), cuff=.040, waist=.006, **KNIT),
    "girl-cardi": lambda: tailor.mirrored(tailor.top(fine=1, hem=SHORT, sleeve=.384, oval=ROUND, ease=.012, drop=.012, belly=.0, behind=.6, long=.036, crook=.030, arm=(.056, .048, .043), cuff=.034, waist=.004, **{**KNIT, "thick": .0040})),
    "girl-hood": lambda: tailor.top(fine=1, hem=SHORT, sleeve=.374, ease=.018, drop=.022, belly=.1, behind=.7, long=.010, crook=.024, arm=(.060, .060, .066), cuff=.042, waist=.008, **FLEECE),
    "girl-jacket": lambda: tailor.top(fine=1, hem=SHORT - .008, sleeve=.381, oval=ROUND, ease=.018, drop=.010, belly=.0, behind=.6, long=.036, crook=.032, arm=(.060, .051, .045), cuff=.040, waist=.012, **HEAVY),
    "girl-box": lambda: tailor.top(fine=1, hem=.850, sleeve=.381, oval=ROUND, ease=.016, drop=.004, belly=.0, behind=.4, long=.030, crook=.030, arm=(.058, .050, .044), cuff=.040, waist=None, **HEAVY),
    "girl-belted": lambda: tailor.top(fine=1, hem=.822, sleeve=.346, oval=ROUND, ease=.018, drop=0., long=.018, crook=.024, arm=(.062, .052, .046), cuff=0, waist=None, **COATING)}
def saved(name, v): c, L, R, S = v; np.savez_compressed(os.path.join(CACHE, f"open-{name}.npz"), v=c.v.astype(np.float32), q=c.q.astype(np.uint16), arm=c.arm, flat=c.flat.astype(np.float32), L=L, R=R, S=S.astype(np.float32)); return c
OPENED = {      # and those that are worn open, as in jackets.py
    "girl-denim": lambda: opened("girl-jacket", lambda z: .050 + .020 * ss(1.20, .86, z)),
    "girl-tweed": lambda: opened("girl-box", lambda z: .012 + .030 * ss(1.16, 1.26, z) + .012 * ss(1.10, .86, z), clear=.016, more=mirror),
    "girl-teddy": lambda: opened("girl-jacket", lambda z: .046 + .020 * ss(1.20, .86, z), clear=.018, thick=.0055, bend=(10., 22.)),
    "girl-belted": lambda: opened("girl-belted", necked(1.165, .044), clear=.017),
    "girl-biker": lambda: opened("girl-jacket", lambda z: .040 + .026 * ss(1.20, .86, z), clear=.015, thick=.0050, more=mirror)}
CREASES.update({"girl-knit": dict(arms=1.2, chest=.8, sleeves=.5), "girl-cardi": dict(arms=1.4, chest=1., sleeves=.6), "girl-hood": dict(arms=1.3, chest=.8, sleeves=.5), "girl-jacket": dict(arms=1.5, chest=1.), "girl-box": dict(arms=1.3, chest=.9)})

def shortshell(name, sleeve, **k):
    """a short shell with its loose folds, calm in the middle of the front, clear of the waistband under it"""
    return calm(loose(Shell(name), least=.015), sleeve, **k)
def full(c, r0=.064, r1=.043, reach=.060):
    """full sleeves round off softly into their cuffs like a balloon, without a shelf that hangs over them. r0, r1 = their radius `reach` metres above the cuff and at the cuff"""
    for q in (1, -1):
        L = c.rim(side(q))[0]; k = np.where(c.arm & (c.v[:, 0] * q > 0))[0]; m = c.v[L].mean(0); ax = FORE * [q, 1, 1]; X = c.v[k]; h = (m - X) @ ax; h = h if np.median(h) > 0 else -h; ax = ax if np.median((m - X) @ ax) > 0 else -ax; w = fall(h, reach * .55, reach * 1.25)[:, None]; t = np.clip(h / reach, 0, 1); mid = m - np.outer(h, ax)
        far = np.array([X[np.abs(h - z) < .012].mean(0) for z in np.linspace(.0, reach * 1.3, 9)]); mid = np.stack([np.interp(h, np.linspace(0, reach * 1.3, 9), far[:, n]) for n in range(3)], 1); d = X - mid; d -= np.outer(d @ ax, ax); r = np.linalg.norm(d, axis=1); want = r1 + (r0 - r1) * np.sin(np.pi / 2 * t) ** .75; own = np.clip(r / np.maximum(want, 1e-4), .90, 1.10); c.v[k] = X + d / np.maximum(r, 1e-6)[:, None] * (want * own - r)[:, None] * w
    return c.smooth_(6, fall(cKDTree(np.concatenate(ends_of(c))).query(c.v)[0], reach, reach * 1.3) * c.arm)
def hemband(c, h=.046, **k): return band(c.v[c.rim(HEMSIDE)[0]], [0, 0, 1], h, **{**dict(out=-.001, tight=.965, prof=CUFF), **k})
def ribs(c, h, tight=.90, out=-.001): return [band(w, FORE * [q, 1, 1], h, out=out, tight=tight, n=56, prof=CUFF) for w, q in zip(ends_of(c), (1, -1))]
def rounded(S, over, cloth=None, wide=.058, back=.014, front=.007, gap=.035, turn_=.040, scallop=0., waves=30, thick=.0034, low=.012, spread=.10, stitch=(.006, .006), n=170, rows=7, holes=False):
    """a round, flat collar: it lies on the shoulders from the neck seam, `wide` metres broad, and its two ends in front are round. low = how high its two straight front edges are, turn_ = how long the round of its ends is,
    scallop = how far its edge goes in and out in `waves` small bows, holes = an embroidered hole in every bow, as in lace"""
    a, _ = columns(gap, n); P, o, l = frame(S, a); u = unit(o * .10 + [0, 0, 1.]); F = P + u * (height(a, back, front)[:, None] - thick / 2); t = np.clip((np.abs(a) - gap) * .066 / turn_, 0, 1); w = low + (wide - low) * np.sqrt(t * (2 - t)); k = np.clip((np.abs(a) - gap) / 1.3, 0, 1); aside = np.sign(a) * spread * (1 - ss(0, 1, k)); roll = .0036; G = Ground(over)
    M = settle(F, u, o, l, w, aside, G, thick / 2 + .0006, roll, .55); full = along_(M, np.zeros((len(M), 1)))[1]; E = along_(M, full)[0][:, 0]; far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(E, axis=0), axis=1))]; ph = far / far[-1] * waves; bow = np.abs(np.sin(np.pi * ph)) ** .6; full = full + (scallop * (bow - .5) * ss(0, .25, t))[:, None]      # the bows are drawn when the collar has settled: it lies on a calm line
    X, _ = along_(M, np.c_[np.linspace(0, 1, rows) * (full - EDGE[-1]), full - EDGE[-2::-1]]); lf = hemmed(np.concatenate([overfold(F, u, o, roll, .0045), X], 1), o, G, cloth or over, thick, P, stitch, FOLD + rows // 2); out = [stand(S, back, front, .10, thick, 0.), *lf]
    if holes:
        c = np.array([np.argmin(np.abs(ph - i - .5)) for i in range(waves) if ss(0, .25, t[np.argmin(np.abs(ph - i - .5))]) > .6]); n_ = across(X); n_ = n_ * np.sign((n_[:, 2:-6] * o[:, None]).sum()); y, _ = along_(M, full - .0075); q = np.linspace(0, 2 * np.pi, 10, endpoint=False)
        for i in c: m = n_[i, -6]; e = unit(l[i] - m * (l[i] @ m)); f = np.cross(m, e); r = y[i, 0] + m * (thick / 2 + .0005); V = np.r_[[r], r + .0021 * (np.cos(q)[:, None] * e + np.sin(q)[:, None] * f)]; T = np.c_[np.zeros(10, int), 1 + np.arange(10), 1 + (np.arange(10) + 1) % 10]; T = T if np.cross(V[1] - V[0], V[2] - V[0]) @ m > 0 else T[:, ::-1]; out[0] = glue(out[0], piece(V, T, uv=np.ones((11, 2)), ao=-.50, N=np.tile(m, (11, 1))) | dict(at=np.tile(P[i], (11, 1))))
    return out
def onarms(p, r=.026):
    """a full sleeve hangs nearer the hip than the arm inside it, and would stay hanging there when the arm is lifted. So its weights are taken at the arm itself, `r` metres from its line, from a hand's breadth under the shoulder and down"""
    x = p["c"][:, 2]; V = p["V"]; k = np.where((x == .5) | (x == 0))[0]; arm = (x[k] == .5)[cKDTree(V[k]).query(V)[1]] & (np.abs(V[:, 0]) > .12); at = np.array(p.get("at", V)); m = np.c_[np.sign(V[arm, 0]), np.ones((arm.sum(), 2))]; s, a, far = inarm(V[arm] * m); c, d, o, b = armline(s); f = np.minimum(far, r)[:, None]; q = c + (o * np.cos(a)[:, None] + b * np.sin(a)[:, None]) * f; w = ss(.04, .16, s)[:, None]; at[arm] += (q * m - at[arm]) * w; return p | dict(at=at)
def white(*ps): return [light(p) | {k: p[k] for k in ("thin", "edge", "away") if k in p} for p in ps]

def lived(c, like, **k):
    """the thin blouses get folds of their own: from the arms over chest and back, and soft bends down the sleeves"""
    c.v = creased(c.v, c.q, c.arm, c.flat, like=like, **{**dict(arms=1.5, chest=1.1, sleeves=1.3, wide=1.1), **k}); return c
# ---------- jumpers and blouses ----------
def top_cropknit():
    """1: a short, chunky jumper with full sleeves gathered into long ribbed cuffs"""
    c = room(shortshell("girl-knit", .376), body=.002); toneck(c, neckseam(1.250, 1.289, 1.297, .011), clear=.011, reach=.11); full(c); s = c.p(); return glue(s, hemband(c, .050), *ribs(c, .062, .88), crewneck(s, thick=.0050))
def top_softcardi():
    """2: a short, soft cardigan with pearl buttons, a little open at the neck, over a white top"""
    c = room(shortshell("girl-cardi", .384), body=.002); zv = 1.120; whole = (c.v.copy(), quads2tris(c.v, c.q)); L = vcut(c, zv, w0=.0110, w1=.058); P = c.v[L]; k = np.maximum(ss(zv + .06, zv + .11, P[:, 2]), P[:, 1] > .02)[:, None]; fitted(c, L, P + (relaxed(P, 14) - P) * k, .030); s = c.p()
    hb = hemband(c, .046); low = hb["V"][:, 2][(np.abs(hb["V"][:, 0]) < .01) & (hb["V"][:, 1] < 0)].min() + .001; nb, inn = buttonband(c, L, Rays(whole, (hb["V"], hb["T"])), low, w=.0110); on_ = glue(s, hb, nb)
    out = [on_, *ribs(c, .050), *buttons(on_, np.linspace(zv - .004, low + .022, 6), r=.0060, tone=2)]
    return glue(*out, undertee(on_, lambda v: np.where((v[:, 1] < .045) & (v[:, 2] > zv + .02), inn(v) - .006 * ss(1.20, 1.25, v[:, 2]), -.01)))
def top_collarknit():
    """3: a fine jumper with a wide, white round collar with a scalloped edge"""
    c = room(shortshell("girl-cardi", .384), body=.002); S = toneck(c); s = c.p(); return put(s, hemband(c, .046), *ribs(c, .050), *white(*rounded(S, s, wide=.070, scallop=.0070, holes=True, stitch=None)))
def top_peplum():
    """4: a blouse with a seam at the waist and a gathered frill below it, small pleats at the neck and full sleeves"""
    seam_ = .912; c, p = bodice("balloon", seam_, own=lambda c: lived(c, 21), pull=.008, folds=26, deep=.0072, reach=.170); pleatedneck(c, p, deep=.0034, reach=.095); R = relaxed(waistring(p, seam_), 6); sk = tierpiece(*gathered_(R, .795, .050, folds=38, deep=.015, seed=5, long=.75, step=.0085, wide=.80, puff=.004)); return aloft(glue(p, *gatheredcuffs(c, p), plainneck(c), *sk))
def level(c, z, reach=.030):
    """a shell cut off at the height z, with a straight hem"""
    c.cut(c.arm | (c.v[:, 2] > z - .002)); L = c.rim(HEMSIDE)[0]; Q = relaxed(c.v[L], 30); Q[:, 2] = z; v = c.v.copy(); fitted(c, L, Q, reach); c.flat = c.flat + c.v - v; return c
def yoked(c, zy=1.150, folds=40, deep=.0056, seed=4):
    """a seam across chest and back; the cloth under it is gathered and falls in small folds from there. Moves the shell, and gives what to do with the finished piece: it is cut along the seam, so that the seam is a clean line"""
    def at(F): return zy + .012 * ss(.0, .06, F[:, 1]) - F[:, 2]
    d = c.v[:, :2] - AXIS; a = np.arctan2(d[:, 0], -d[:, 1]); u = at(c.flat) / .36; k = 1 - ss(.105, .145, np.abs(c.flat[:, 0])) * ss(1.02, 1.08, c.flat[:, 2]); q = np.maximum(u, 0); w = ss(1.3, 1.9, np.abs(a)); S = np.where(~c.arm & (u > 0), foldlines(a, q, folds, seed, .8, 1.1) * (1 - w) + foldlines(a, q, 22, seed + 3, .8, 1.35) * w, 0) * k; c.v[:, :2] -= unit(d) * (~c.arm * deep * ss(0, .09, u) * (S - .30 * k))[:, None]
    def finish(p, n):
        m = len(p["V"]); body = np.r_[~c.arm, np.zeros(m - n, bool)]; h = np.where(body, at(np.nan_to_num(p["flat"])), -1.); p["c"][:n, 0] = np.where(c.arm, p["c"][:n, 0], .1 + .9 * S); p["uv"][body, 1] = np.clip(h[body] / .06, 0, 1); lo, up = trim(p, h + .006), trim(p, -h); arm = up["c"][:, 2] == .5; up["uv"][~arm, 1] = 1; up["c"][~arm, 0] = .1; up["V"] = up["V"] + up["N"] * (~arm * .0012 * ss(-.012, -.002, at(np.nan_to_num(up["flat"]))))[:, None]; return glue(lo, up)
    return finish
def top_bowblouse():
    """5: a thin blouse with a small standing collar, a yoke that the cloth is gathered under and a dark bow tied at the neck, full sleeves"""
    c = lived(loose(Shell("balloon")), 34, chest=.6); b = ~c.arm; c.v[b, :2] -= (c.v[b, :2] - AXIS) * (.075 * ss(1.08, .86, c.v[b, 2]))[:, None]; c = loose(level(c, .800), least=.012); S = toneck(c); finish = yoked(c); p = longat(c, c.p()); p["uv"][:, 1] = 1; p["c"][:, 0] = .1; sl = gatheredcuffs(c, p); hem = lining(p, c.rim(HEMSIDE)[0], .020, .0022); p = finish(p, len(c.v)); st = stand(S, .026, .021, .04, .0036)
    W = turned(around(S, 140, 4), [0, 0, 1.]) + [0, 0, .014]; o = W - np.r_[NC, 0]; o[:, 2] = 0; bow = tied(glue(p, st), W + unit(o) * .0030, 0., .016, loops_=.060, tail=.150, w=.038); bow["c"][:, 1] = 1; return glue(p, hem, *sl, st, bow)
def top_shorthood():
    """6: a short hoodie with full sleeves"""
    c = full(loose(Shell("girl-hood"), least=.015)); c.smooth_(14, fall(np.abs(c.v[:, 0]), .012, .05) * ss(.95, 1.02, c.v[:, 2]) * ~c.arm); s = c.p(); h = hood(); a = np.arctan2(c.v[:, 0], .046 - c.v[:, 1]); rb = np.hypot(.073 * np.sin(a), .080 * np.cos(a))
    s["c"][:, 1] = (np.hypot(c.v[:, 0], c.v[:, 1] - .046) < rb + .013 + .016 * np.exp(-(a / .8) ** 2)) * (c.v[:, 2] > 1.17) * ~c.arm; pk_ = pocket(s, .900, .082, .054, .092); s = resting(resting(s, hood(288, 96)), pk_, .012, .80); st = strings(glue(s, h)); b = glue(s, hemband(c, .050, tight=.955), *ribs(c, .052, .88), pk_)
    return dict(glue(b, h, *st), thin=sum(len(q["T"]) for q in st), parts=[["hoodie", 0, len(b["T"]) * 3], ["hood", len(b["T"]) * 3, -1]])

# ---------- jackets and coats ----------
def undertop():
    """what a short jacket is worn over: a thin, short top with ribs at the neck and at the waistband. A T-shirt would hang out under the jacket"""
    c = calm(loose(Shell("girl-cardi"), least=.013), .384); toneck(c, neckseam(1.250, 1.289, 1.297, .0075), clear=.0075); s = c.p(); return glue(s, hemband(c, .046), crewneck(s, clear=.0075, thick=.0030))
def worn(c, g): return dressed(c, g, undertop())
def top_cropdenim():
    """7: a short jeans jacket down to the waistband, worn open over a short white top"""
    c = Open("girl-denim", soft=.25, body=.4, like=3, arms=1.4, chest=.8, sleeves=.5); s, B, lone, st, out = trucker(c); return worn(c, put(s, *out, *studs(st, (.045, .115, .185, .255)), *recoded(*collar(c.S, lone.g, s, gap=c.gap + .05, open_=c.gap, **OPENCOLLAR))))
def top_princess():
    """8: a wool coat with a seam at the waist and a wide skirt that swings, a round collar, a row of buttons and a bow behind"""
    seam_, x = .912, .024
    def own(c): c = room(calm(loose(c, least=.020), .388), arm=.002, body=.004, elbow=.003, cuff=.003); c.v = c.v + shellnormals(c) * (.0030 * fall(c.v[:, 2], 1.17, 1.22))[:, None]; c.smooth_(3); return ironed(c, .45, .7, slim=.24)
    c, p = bodice("gown-coat", seam_, tint=False, own=D.necked(own), folds=0, slim=.15, pull=.004); S = c.seam; p["c"][~c.arm, 0] = .1; wr = ends_of(c); R = relaxed(waistring(p, seam_), 12); sk = glue(*smoothseam(tierpiece(*circular(R, .535, .110, folds=13, deep=.027, seed=8, calm_=.32, n=180, step=.0078)))); both = glue(p, sk)
    e = Base(both).own(ledge([(-x, .540), (-x, S[:, 2].min() - .004)], both, -1, lift=.0034)); W = waist(both, seam_ + .014, .030); b = D.belt(W, .030); g = glue(both, e, b); return put(D.aloft(glue(p, sk, e, *[plainband(w, FORE * [q, 1, 1], .046, out=.0035, tight=.98, n=56) for w, q in zip(wr, (1, -1))], b, tied(g, W, np.pi, .030, loops_=.066, tail=.190, w=.042), *D.buttons(glue(both, e), [1.190, 1.115, 1.040, .965], (0.,), r=.0090))), *rounded(S, p, wide=.082, turn_=.050, back=.020, front=.009, thick=.0040))
def top_tweed():
    """9: a short jacket without a collar, trimmed with braid along all its edges, with four small pockets and brass buttons"""
    c = Open("girl-tweed", soft=.2, body=.3, like=5, arms=1.1, chest=.7, sleeves=.4); s = plain(c); B = Base(s); st = {q: frontstrip(B, c, q, w=.013, lift=.0030) for q in (1, -1)}; tr = lambda p: tinted(p, (1., 0.)); P, D_, N = hemline(c); pk = []
    for q in (1, -1):
        for z in (1.085, .950): a = panel(B, q * .078, z, .060, .052, lift=.0030); t = tr(panel(Base(B.g, a), q * .078, z + .002, .062, .011, lift=.0026)); pk += [a, t, *snaps(Base(B.g, a, t), [z - .0035], q * .078, .0050, (0, .5))]
    neck = tr(recoded(stand(c.S, .014, .012, .02, .0040, c.gap))[0]); wr = ends_of(c); cf = [tr(cuffband(w + FORE * [q, 1, 1] * .002, FORE * [q, 1, 1], .015, out=.0022, tight=1., n=56)) for w, q in zip(wr, (1, -1))]
    return worn(c, put(s, *[tr(st[q][0]) for q in (1, -1)], *studs(st, (.030, .095, .160, .225, .290), tone=(0, .5), r=.0062, holes=False), *pk, *sleeveseams(B, c), tr(bandround(P, D_, N, .008, over=.008, lift=.0030)), *cf, neck))
def top_teddy():
    """10: a short jacket of thick, curly fleece with a wide collar, a zip and two pockets of smooth cloth"""
    c = calmends(Open("girl-teddy", soft=.4, body=.6, like=6, arms=1.2, chest=.8, sleeves=.7)); mine = (0., 0.); s = plain(c); B = Base(s); s = fleecy(s, .0016, .022, mine); pk = [tinted(p, (1., 0.)) for q in (1, -1) for p in (panel(B, q * .112, .985, .056, .074, lift=.0060),)]; pk += [tinted(panel(Base(B.g, *pk), q * .112, .990, .060, .016, lift=.0034), (1., 0.)) for q in (1, -1)]
    cl = fleececollar(c.S, Base(s).g, s, gap=c.gap + .05, back=.036, front=.030, fall_=.064, point=.088); cl[0]["c"][:, :2] = cl[1]["c"][:, :2] = mine; P, D_, N = hemline(c)
    return worn(c, put(s, *zipped(B, c), *pk, tinted(bandround(P, D_, N, .026, lift=.0040), (1., 0.)), *[tinted(cuffband(w + FORE * [q, 1, 1] * .004, FORE * [q, 1, 1], .026, out=.0030, tight=.98, n=56), (1., 0.)) for w, q in zip(ends_of(c), (1, -1))], *cl))
def top_puffbelt():
    """11: a padded jacket that is drawn in at the waist by a belt, with a short skirt of padding under it and a high collar"""
    c = Open("girl-belted"); hem = c.v[c.H][:, 2].mean(); flatter(puffed(c, pitch=.068, arm=.066, depth=.0115, base=.0065, z0=hem, cuff=.346)); cinched(c, .925, .024, .075); s = quilted(c); B = Base(s); P, D_, N = ringline(c); h = gathered(P[:-1], [0, 0, 1.], .018, tight=.98, n=220, folds=40, out=.004); z = zipped(B, c, (glue(s, h), lowest(h)), strip=.010); b = belt(Base(s, *z), .925, .034, lift=.0050); on_ = Base(s, *z, b)
    return worn(c, put(s, *z, h, b, *buckle(on_, (0., .925), .046, .040, .0026), *elastic(ends_of(c), out=.004), padcollar(c), slider(B, c)))
def top_biker():
    """12: a short leather jacket: a wide collar, slanted zips and a belt with a buckle at the hem"""
    c = calmends(stiff(Open("girl-biker", soft=.35, body=.6, like=14, arms=1.3, chest=.9, sleeves=.9, wide=.8), (.095, .960, .030, .050))); s = plain(c); B = Base(s); hem = c.v[c.H][:, 2].mean(); P, D_, N = hemline(c); sm = [*sleeveseams(B, c)]; metal_ = []; edge = lambda z: np.abs(np.interp(z, c.v[c.L][::-1, 2], c.v[c.L][::-1, 0]))
    def zip_(a, b, w=.0060):
        t = np.linspace(0, 1, 26); y = line(before(B, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), .003, 40); n = unit(even(B.lie(y)[1], 40)); y = y + n * .0012; d = unit(np.cross(n, unit(np.gradient(y, axis=0)))); return [teeth_(y, d, n, w=w), puller(y[1], n[1])]
    for q in (1, -1):
        sm.append(seam(B, behind(B, q * .092, np.linspace(1.120, hem + .010, 40)), [q, 0, 0])); metal_ += zip_((q * .076, .985), (q * .122, .905)); x = np.linspace(edge(1.13) + .022, .150, 24); sm += [seam(B, before(B, q * x, 1.128 - .010 * ss(.10, .15, x)), [0, 0, 1.])]
        x = np.linspace(-.150, .150, 50); q > 0 and sm.append(seam(B, behind(B, x, 1.140 - .010 * ss(.10, .15, np.abs(x))), [0, 0, 1.]))
    metal_ += zip_((.062, 1.085), (.104, 1.098), .0050); st = zipped(B, c, strip=.016); hb = bandround(P, D_, N, .036, lift=.0034); g = Base(s, hb); bk = [strap(g, before(g, np.linspace(q * (edge(.9) + .012), q * .125, 20), hem - .014 + 0 * np.zeros(20)), .020, lift=.0036, tip=.006 if q > 0 else 0.) for q in (1, -1)]; g2 = Base(s, hb, *bk)
    cf = [cuffband(w + FORE * [q, 1, 1] * .006, FORE * [q, 1, 1], .030, out=.0020, tight=.97, n=56) for w, q in zip(ends_of(c), (1, -1))]; lp = recoded(*collar(c.S, B.g, s, gap=c.gap + .05, open_=c.gap, thick=.0044, spread=.62, point=.088, fall_=.048, back=.034, front=.024))
    return worn(c, put(s, *sm, *st, *metal_, hb, *bk, *buckle(g2, (edge(.9) + .030, hem - .014), .030, .028, .0022), *cf, *lp))

GIRL = ["upper", "fore"]
PIECES = [("top-cropknit", top_cropknit, "knit", GIRL, {}),
          ("top-softcardi", top_softcardi, "knit", GIRL, {}),
          ("top-collarknit", top_collarknit, "knit", [*GIRL, "yoke"], {}),
          ("top-peplum", top_peplum, "cloth", GIRL, dict(seam=[.012, 0], stuff="gauze", arms=[.13, .13])),
          ("top-bowblouse", top_bowblouse, "cloth", [*GIRL, "yoke"], dict(seam=[.012, 0], stuff="chambray", arms=[.13, .13], dye=["#e2d9c6", "#2d3040"])),
          ("top-shorthood", top_shorthood, "cloth", [*GIRL, "yoke"], dict(seam=[.007, .003], hood=1, stuff="fleece")),
          ("top-cropdenim", top_cropdenim, "sewn", [*GIRL, "yoke"], dict(seam=[1, 1, 0], stuff="denim")),
          ("top-princess", top_princess, "cloth", [*GIRL, "yoke"], dict(seam=[.006, .003], hang=.12, stride=.75, hood=1, stuff="melton", over=[.535, .004])),
          ("top-tweed", top_tweed, "sewn", [*GIRL, "yoke"], dict(seam=[5, 0, 2], stuff="boucle", dye=["#f0eae0", "#f3f0ea"])),
          ("top-teddy", top_teddy, "sewn", [*GIRL, "yoke"], dict(seam=[6, 0, 1], hood=1, stuff="twill", dye=["#a98a6c", "#f3f0ea"])),
          ("top-puffbelt", top_puffbelt, "sewn", [*GIRL, "yoke"], dict(seam=[3, 0, 1], hood=1, stuff="nylon")),
          ("top-biker", top_biker, "sewn", [*GIRL, "yoke"], dict(seam=[2, 0, 1], hood=1, stuff="aviator", dye=["#b4b8bf", "#f3f0ea"]))]
PIECES = [(n, (lambda f: lambda: onarms(f()))(f), mat, hides, {"pit": int(n[4:] not in ("peplum", "princess", "bowblouse")), **more}) for n, f, mat, hides, more in PIECES]

if __name__ == "__main__":
    for k in sys.argv[1:] or [*SHELLS, *("open-" + k for k in OPENED)]: c = saved(k[5:], OPENED[k[5:]]()) if k[:5] == "open-" else SHELLS[k](); k[:5] == "open-" or tailor.keep(k, c); print(k, len(c.v), "points", flush=True)
