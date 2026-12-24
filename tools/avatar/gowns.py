"""The other dresses from David's sheet of twenty (2026-12-24), at the level of the two he approved (dresses.py, `tee` and `tiered`): loose cloth in two tones, folds that run down from the seam they are sewn to, small pleats where something is gathered.
Our own designs after his cuts: a top from dressfall.py that has fallen in the cloth simulation, and a skirt sewn to it, or the whole dress in one piece. The skirts are drawn here, fold by fold, because a skirt that hangs freely round the legs has to be calm in front and end in an even hem.
build.py reads PIECES at the end. Rule 5 in samordning.md: a pupil of 8 to 15, always sleeves, an inner top where a neck is open, tights with everything that ends at the knee."""
from coats import *
from formal import shirtcollar as leafcollar
from dresses import tierpiece, aloft, onepiece, bot_tights, HEMLOW
from dressfall import on, crest
FRONT = np.array([0., -1.])
def round_(n): a = np.linspace(-np.pi, np.pi, n, endpoint=False); return a, np.c_[np.sin(a), -np.cos(a)]          # 0 = the middle of the front
def hung(ring, low, flare, n, step, wide):
    """the plain form of a skirt sewn to `ring`: rows of angles from the seam down to `low` (a height, or one for each angle), `flare` wider at the hem -> how far down each row is (0..1), radius, height"""
    R0 = on(ring, n); a, D = round_(n); r0 = gaussian_filter1d(np.hypot(*(R0[:, :2] - AXIS).T), 3, mode="wrap"); z0 = R0[:, 2]; low = low(a) if callable(low) else np.full(n, low); K = round((z0.mean() - low.min()) / step); u = np.arange(K + 1)[:, None] / K
    f = flare(a) if callable(flare) else flare; return a, D, u, r0[None] + f * u ** wide, z0[None] + (low - z0)[None] * u
def closed_(D, r, z, S): G = np.stack([AXIS[0] + D[None, :, 0] * r, AXIS[1] + D[None, :, 1] * r, z * np.ones_like(r)], -1); return G.reshape(-1, 3), r.shape[0], r.shape[1], np.clip(S, 0, 1).ravel()
def foldlines(a, u, folds, seed=1, long=.42, thin=1., calm_=0.):
    """how far back in a fold each place lies (0..1): a = its angle, u = how far down from the seam it is (0..1). The folds start at the seam, narrow and close together, and run down from there. Some of them (`long`) reach the hem and open on the way, the others lie down after a while, as cloth does. Each has one sharp and one soft side"""
    rng = np.random.default_rng(seed); w = rng.uniform(.7, 1.3, folds); c = (np.cumsum(w) - w / 2) / w.sum() * 2 * np.pi - np.pi; c = (c + rng.uniform(0, .2) + np.pi) % (2 * np.pi) - np.pi; far = rng.permutation(folds) < long * folds; S = np.zeros(np.broadcast(a, u).shape)
    for i in range(folds):
        L = 1.6 if far[i] else rng.uniform(.22, .75); w0 = 2 * np.pi / folds * rng.uniform(.30, .44) * thin; f = rng.uniform(.7, 1.) if far[i] else rng.uniform(.45, .8); q = ((a - c[i] - rng.uniform(-.05, .05) * u) + np.pi) % (2 * np.pi) - np.pi; q = q / (w0 * (.55 + (1.35 if far[i] else .5) * np.maximum(u, 0) ** .7)) * rng.choice([-1, 1])
        p = np.where(q < 0, np.exp(-(q / .42) ** 2), np.exp(-(q / 1.05) ** 2)); S = np.maximum(S, p * f * (1 - ss(.45 * L, L, u)) * (1 - .25 * ss(.1, .0, u)) * (ss(calm_, calm_ * 1.5, abs(c[i])) if calm_ else 1.))
    return S
def gathered(ring, low, flare, folds=34, deep=.011, seed=1, calm_=0., long=.42, n=264, step=.0150, wide=.62, puff=.007, last=True, thin=1.):
    """a gathered skirt: its folds run down from the seam (`foldlines`), and their bottom is the darker tone (`gauze` and the other cloths in fabric.ts). calm_ = half the angle in the middle of the front that stays plain (under a strip of buttons), thin = how narrow the dark line is"""
    a, D, u, r, z = hung(ring, low, flare, n, step, wide); S = foldlines(a[None], u, folds, seed, long, thin, calm_)
    S = gaussian_filter1d(gaussian_filter1d(S, .5, axis=1, mode="wrap"), .7, axis=0, mode="nearest"); d = .0028 + (deep - .0028) * ss(0, .6, u); d = d if last else d * (1 - ss(.86, 1, u) * .6); r = r + puff * np.sin(np.pi * np.clip(u / .30, 0, 1)) + d * (.30 - S); return closed_(D, r, z + .003 * (S - .3) * ss(.7, 1, u), S)
def knife(ring, low, flare, pleats=44, per=8, deep=.0075, seed=1, step=.024, wide=.66):
    """a skirt in narrow pressed pleats: every pleat is flat, with a sharp edge that lies over the next one and shades it. Pressed shut at the seam, a little open at the hem"""
    n = pleats * per; a, D, u, r, z = hung(ring, low, flare, n, step, wide); rng = np.random.default_rng(seed); i = np.arange(n) // per; k = np.arange(n) % per; h = np.interp(k, [0, per - 2, per - 1], [1., .16, .0]); s_ = np.interp(k, [0, per - 4, per - 2, per - 1], [.0, .06, .62, 1.]); own = rng.uniform(.78, 1.15, pleats)[i]
    turn = gaussian_filter1d(rng.normal(0, 1, pleats), .8, mode="wrap")[i] * .010; ang = a[None] + turn[None] * u ** 1.5; D2 = np.stack([np.sin(ang), -np.cos(ang)], -1); o = .34 + .66 * ss(0, .85, u); r = r + deep * own * o * (h - .5) + .004 * np.sin(3 * a + 1.) * u ** 2; S = s_[None] * (.75 + .25 * o) * own; G = np.stack([AXIS[0] + D2[..., 0] * r, AXIS[1] + D2[..., 1] * r, z * np.ones_like(r)], -1); return G.reshape(-1, 3), r.shape[0], n, np.clip(S, 0, 1).ravel()
def circular(ring, low, flare, folds=11, deep=.020, seed=1, n=240, step=.0150, wide=.66, begin=.0, calm_=0.):
    """a skirt cut as part of a circle: smooth at the waist, with a few large, round folds that grow towards the hem"""
    a, D, u, r, z = hung(ring, low, flare, n, step, wide); rng = np.random.default_rng(seed); w = rng.uniform(.75, 1.25, folds); edge = np.r_[0, np.cumsum(w)] / w.sum() * 2 * np.pi - np.pi; ph = np.interp(a, edge, 2 * np.pi * np.arange(folds + 1)); full = np.interp((ph / (2 * np.pi)) % folds, np.arange(folds + 1), np.r_[g := rng.uniform(.7, 1.1, folds), g[0]])
    h = .5 + .5 * np.cos(ph + .55 * np.sin(ph)); grow = ss(begin, 1.0, u) ** .9 * full * (ss(calm_, calm_ * 2.2, np.abs(a)) if calm_ else 1.); low_ = (1 - h) ** 2.2; r = r + deep * grow * (h - .42); return closed_(D, r, z + .004 * (low_ - .3) * grow, low_[None] * np.minimum(grow * 1.5, 1.))
def smoothseam(ps, plain=False):
    ps[0]["uv"][:, 1] = 1; ps[0]["c"][:, 0] *= not plain; return ps          # nothing is gathered there, so no small pleats
def shirttail(low, up=.050): return lambda a: low + up * np.exp(-((np.abs(a) - np.pi / 2) / .42) ** 2)          # the hem of a shirt: longer in front and behind, cut away in a curve at the sides

def bodice(name, seam, under=.022, pull=.012, tint=True, own=None, slim=.125, folds=30, deep=.0056, reach=.110, calm_=0., seed=3, long=True):
    """the top of a dress with a waist seam at the height `seam`: a shell from dressfall.py, cut off a little below the seam and drawn in under the skirt that is sewn there. slim = how much narrower it gets towards the seam (a part of its width), so that it doesn't stand out over the skirt like a jumper.
    folds = small folds that run up from the seam, where the cloth is held, and lie down after `reach` metres; tint = small pleats above the seam (the shader draws them); own = work on the shell before it is cut, long = the sleeves are sewn on plainly, not gathered at the shoulder
    -> the shell, the piece"""
    c = Shell(name); c = own(c) if own else c; c.cut(c.arm | (c.v[:, 2] > seam - under)); b = ~c.arm; z = c.v[:, 2]; d = c.v[:, :2] - AXIS; c.v[:, :2] -= (d * (slim * ss(seam + .190, seam - .01, z) * b)[:, None]); a = np.arctan2(d[:, 0], -d[:, 1]); S = foldlines(a, (z - seam) / reach, folds, seed, 0., 1.2, calm_) * b * (z > seam - .004) * (z < seam + reach) if folds else 0 * z
    c.v[:, :2] -= unit(d) * (pull * ss(seam + .005, seam - .006, z) * b + deep * (S - .3 * ss(seam + reach, seam + .02, z) * b * (folds > 0)))[:, None]; p = c.p(); p["uv"][~c.arm | long, 1] = 1; p["c"][:, 0] = .1; b = b & (z < 1.0); p["uv"][b, 0] = 1
    p["c"][b, 0] = .1 + .9 * S[b]
    if tint: p["uv"][b, 1] = np.clip((z[b] - seam) / .06, 0, 1)
    return c, p
def necked(f):
    """work on a shell, whose cloth is then taken on up to the neck seam (kept as c.seam), where a collar is sewn on"""
    def own(c): c = f(c); c.seam = toneck(c); return c
    return own
def long_(c): return neckline(calm(loose(c), .392))
def cuffs(c, h=.034, out=.0012, tight=.94, **k): return [plainband(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], h, out=out, tight=tight, n=56, **k) for q in (1, -1)]
def gatheredcuffs(c, p, h=.032):
    """the wide sleeves end in a plain cuff, with small pleats and folds in the cloth above it"""
    a, arm = along(c.v), c.arm; end = a[arm].max(); up = np.clip((end - a) / .06, 0, 1); k = arm & (a > end - .058); p["uv"][k, 1] = np.clip(up[k], .0, 1); p["uv"][k, 0] = 1; p["c"][k, 0] = .1; return cuffs(c, h, out=.0022, tight=.93)
def plainneck(c, h=.010):
    """a narrow binding of the dress's own cloth round the neck"""
    nb = neckband(c, h, FLAT_, out=.0003); nb["c"][:, 2] = 0; nb["uv"][:] = 1; return nb
def pleatedneck(c, p, deep=.0024, reach=.075, n=9, half=1.15):
    """the cloth is laid in small pleats at the neck in front, and they open downwards over the chest"""
    P = c.v[c.rim(NECKSIDE)[0]]; d, i = cKDTree(P).query(c.v); a = np.arctan2(c.v[:, 0], NC[1] - c.v[:, 1]); m = ss(half, half * .7, np.abs(a)) * ss(reach, reach * .15, d) * ~c.arm; f = np.cos(a / half * n * np.pi + .3) * .5 + .5; k = m > .02; p["V"] = p["V"] - p["N"] * (deep * m * (1 - f))[:, None]; p["N"] = normals(p["V"], p["T"])
    near = k & (d < .058); p["c"][k, 0] = np.maximum(.1, .1 + .9 * (m * (1 - f) * 1.1)[k].clip(0, 1)); p["uv"][near, 1] = np.minimum(p["uv"][near, 1], d[near] / .06); return p
def onhips(p):
    """what is sewn to the skirt goes along with it: the weights are taken from inside hips and legs"""
    v = p["V"]; p["at"] = np.c_[AXIS + (v[:, :2] - AXIS) * (1 - .45 * ss(.86, .78, v[:, 2]))[:, None], v[:, 2]]; return p
def trunkof(p): t = p["T"]; return t[(np.abs(p["c"][t][:, :, 2] - .5) > .05).all(1) & (np.abs(p["V"][t][:, :, 0]).max(1) < .26)]          # without the sleeves
def waistring(p, z, n=200): return loopat(dict(V=p["V"], T=trunkof(p)), z, n)          # the seam a skirt is sewn to
def waist(over, z, h, n=140):
    """the ring a belt starts from (its upper edge): at every angle as far out as the top or the skirt reaches anywhere behind the belt, the sleeves left out"""
    r = Rays((over["V"], trunkof(over))); a, D = round_(n); R = .4 - np.min([r.dist(np.c_[AXIS + D * .4, np.full(n, z + h / 2 - k)], np.c_[-D, 0 * a], 9) for k in np.linspace(0, h, 7)], 0); R = gaussian_filter1d(maximum_filter1d(R, 7, mode="wrap"), 3.5, mode="wrap"); return np.c_[AXIS + D * R[:, None], np.full(n, z + h / 2)]
def belt(W, h, out=.0004, n=140):
    b = plainband(W, [0, 0, 1.], h, out=out, tight=1., n=n); return onhips(b)
def at_(W, ang):
    """the place on a belt's ring at an angle from the front (+ = the figure's left), and which way is out there"""
    k = np.argmin(np.abs((np.arctan2(W[:, 0] - AXIS[0], AXIS[1] - W[:, 1]) - ang + np.pi) % (2 * np.pi) - np.pi)); o = unit(np.r_[W[k, :2] - AXIS, 0]); return W[k], o
def ribbon(P, W, w, th=.0026, m=14, soft_=.75):
    """a flat band of cloth along the points P (k x 3): W = which way its width lies at each point, w = its width there, th = how thick it is. A closed, flattened tube"""
    T_ = unit(np.gradient(P, axis=0)); W = unit(W - (W * T_).sum(1)[:, None] * T_); N = np.cross(T_, W); a = np.linspace(0, 2 * np.pi, m, endpoint=False); x, y = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** soft_, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .9; w = np.broadcast_to(w, len(P)); X = np.stack([P[i] + np.outer(x, W[i]) * w[i] * .5 + np.outer(y, N[i]) * th * .5 for i in range(len(P))], 1)
    V = X.reshape(-1, 3); T = grid(m, len(P), True); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); mid = np.tile(P, (m, 1)); T = T if (f * (V[T[:, 0]] - mid[T[:, 0]])).sum() > 0 else T[:, ::-1]; q = piece(V, T); q["uv"][:] = 1; return q
def tied(over, W, ang, h, loops_=.054, tail=.178, w=.033, drop=0.):
    """a sash tied at one side: a soft knot on the belt, two loops that lie down against the skirt, and two ends that hang down over it, one a little longer"""
    C, o = at_(W, ang); C = C - [0, 0, h / 2 + drop]; s_ = np.cross([0, 0, 1.], o); up = np.array([0, 0, 1.]); r = Rays((over["V"], trunkof(over))); out = []; t = np.linspace(0, 1, 34)
    def lie(P, gap):
        d = np.c_[P[:, :2] - AXIS, 0 * t[:len(P)]]; R = np.hypot(*d.T[:2]); d = unit(d); s = .4 - r.dist(np.c_[AXIS + d[:, :2] * .4, P[:, 2]], -d, .4); g = gaussian_filter1d(np.maximum.accumulate(np.maximum(s + gap, 0)), 2., mode="nearest"); return np.c_[AXIS + d[:, :2] * np.maximum(R * 0 + g, 0)[:, None], P[:, 2]]
    if loops_:
        for s, k in ((1, 1.), (-1, .92)):
            b = 2 * np.pi * t; x = s * loops_ * k * (.5 - .5 * np.cos(b)); y = .0095 * np.sin(b) + .0065; z = -.42 * loops_ * (.5 - .5 * np.cos(b)) ** 1.3 * k; P = C + np.outer(x, s_) + np.outer(y, o) + np.outer(z, up); out.append(ribbon(P, np.tile(up, (34, 1)) + np.outer(.25 * np.sin(b), o), w * (.55 + .65 * (.5 - .5 * np.cos(b)) ** .8)))
    for s, L in ((1, tail), (-1, tail * .84)):
        u = t[:26] / t[25]; P = C + np.outer(s * (.004 + .017 * u ** .8 + .003 * np.sin(5 * u + s)), s_) - np.outer(.004 + L * u, up); P = lie(P, .0040 + .0008 * (s > 0)); P[:3] += np.outer([.004, .0025, .001], o); out.append(ribbon(P, np.tile(s_, (26, 1)) + np.outer(s * .35 * np.sin(4 * u + .5), o), w * (.62 + .38 * ss(0, .35, u)), th=.0022))
    k = np.linspace(-1, 1, 9); P = C + np.outer(k * w * .50, up) + np.outer(.0075 + .0030 * (1 - k ** 2), o); out.append(ribbon(P, np.tile(s_, (9, 1)), .0190 * (1 - .18 * k ** 2), th=.0110, soft_=1.)); g = glue(*out); return onhips(g)
def buttonstrip(sh, top, low, w=.0125, knobs=8, n=90, first=.030, tone=None, r=.0046, x0=0.):
    """the strip of buttons down the front of a shirt dress, over the waist seam and the skirt down to the hem"""
    r_ = Rays((sh["V"], sh["T"])); pr = [(-1.07, -.0024), (-1., .0011), (-.88, .0022), (-.45, .0025), (0, .0026), (.45, .0025), (.88, .0022), (1., .0011), (1.07, -.0024)]; z = np.linspace(low, top, n); u = np.array([a for a, _ in pr]); X, Z = np.meshgrid(x0 + u * w, z, indexing="ij"); p, m = onfront(r_, X, Z, 0); E = edges_of(grid(len(u), n)); e = np.tile(np.minimum(np.arange(n), np.arange(n)[::-1]) > 0, len(u)) * 1.; q = lap(p, E, e, 10); m = unit(lap(m, E, 1., 20)); lift = np.maximum(((p - q) * m).sum(1), 0).reshape(len(u), n).max(0); lift = gaussian_filter1d(maximum_filter1d(lift, 5), 2.); V = q + m * np.tile(lift, len(u))[:, None] + m * (np.array([o for _, o in pr])[:, None] * (1 - .5 * ss(top - .016, top - .004, z))).reshape(-1)[:, None]
    T = grid(len(u), n); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]; d = np.repeat((1 - np.abs(np.clip(u, -1, 1))) * w, n); s_ = piece(V, T, uv=np.c_[np.minimum(d + .0088, .06) / .06, np.ones(len(V))]); return onhips(s_), glue(s_, sh), np.linspace(top - first, low + .050, knobs)
def sewnon(sh, zs, x=0., r=.0048, tone=0.):
    r_ = Rays((sh["V"], sh["T"])); out = []
    for z in zs: b = glue(*buttons(sh, [z], (x,), r=r, tone=tone)); b["V"] = b["V"] - onfront(r_, np.array([x]), np.array([z]), 0)[1][0] * .0030; out.append(b)
    return onhips(glue(*out))
def buckle(W, h, ang=0., w=.036):
    """a square buckle on a belt, covered with the belt's own cloth, and its pin"""
    C, o = at_(W, ang); C = C - [0, 0, h / 2] + o * .0050; s_ = np.cross([0, 0, 1.], o); up = np.array([0, 0, 1.]); a = np.linspace(0, 2 * np.pi, 41); H = h * 1.24; f = lambda v, q: np.sign(v) * np.abs(v) ** q; P = C + np.outer(f(np.cos(a), .35) * w / 2, s_) + np.outer(f(np.sin(a), .35) * H / 2, up); out = [tube(P, .0024, 10), tube([C - s_ * w * .5 + o * .001, C + o * .0016, C + s_ * w * .5 + o * .001], .0017, 8)]
    for q in out: q["c"][:, 2] = .15; q["ao"][:] = -.72
    return onhips(glue(*out))
def hemmed(c, p, h=.020): return lining(p, c.rim(HEMLOW)[0], h, .0026)
def tail_(c, up, start=.80, low=None):
    """a shirt's hem on a dress in one piece: it is cut away in a curve at the sides"""
    z = c.v[:, 2]; lo = z[~c.arm].min(); a = np.arctan2(c.v[:, 0] - AXIS[0], AXIS[1] - c.v[:, 1]); k = up * np.exp(-((np.abs(a) - np.pi / 2) / .42) ** 2) * np.clip((start - z) / (start - lo), 0, 1) ** 1.5 * ~c.arm; c.v[:, 2] += k; c.flat = c.flat.copy(); c.flat[:, 2] += k; return c

# ---------- tiers and pleats: 11, 12, 13, 17, 20 ----------
def sewnto(up, low, n=264):
    """the hidden edge of a tier (`low`) is the hem of the one it is sewn to (`up`), and its first row goes along with that hem, so the seam stays shut when the knees bend"""
    low[0]["V"][:n] = up["V"][-n:]; low[0]["at"][:2 * n] = np.tile(up["at"][-n:], (2, 1)); low[0]["N"] = normals(low[0]["V"], low[0]["T"]); return low
def dress_ruffle():
    """no. 11: a plain bodice with wide sleeves gathered into cuffs, a long gathered skirt and one ruffle at its hem"""
    seam = .915; c, p = bodice("balloon", seam, pull=.006); R = relaxed(waistring(p, seam), 4); a = gathered(R, .430, .088, folds=44, deep=.014, seed=7, long=.55, last=False, wide=.75); b = gathered(crest(a[0][-a[2]:]), .305, .036, folds=52, deep=.012, seed=9, long=.6, step=.0095, wide=.85, puff=.004)
    top = tierpiece(*a, last=False); return aloft(glue(p, *gatheredcuffs(c, p), plainneck(c), *top, *sewnto(top[0], tierpiece(*b))))
def dress_navy():
    """no. 13: the same top over three gathered tiers, wider and wider"""
    seam = .915; c, p = bodice("balloon", seam, pull=.006); R = relaxed(waistring(p, seam), 4); out = []; lows = (.715, .515, .310)
    for k, (lo, fl) in enumerate(zip(lows, (.044, .044, .044))): t = gathered(R, lo, fl, folds=(36, 44, 52)[k], deep=.012, seed=12 + k, long=.62, last=k == 2, step=.0100, wide=.85, puff=.004); q = tierpiece(*t, last=k == 2); out += sewnto(out[-1], q) if out else q; R = crest(t[0][-t[2]:])
    return aloft(glue(p, *gatheredcuffs(c, p), plainneck(c), *out))
def pleatdress(low, flare, tie, deep=.0075, pleats=44):
    seam, h = .908, .026; c, p = bodice("balloon", seam); pleatedneck(c, p); R = relaxed(waistring(p, seam), 8); sk = glue(*tierpiece(*knife(R, low, flare, pleats=pleats, deep=deep))); both = glue(p, sk); W = waist(both, seam + .012, h); b = belt(W, h); return c, p, sk, both, W, b, h
def dress_pleated():
    """no. 12: small pleats at the neck, wide sleeves, a narrow belt with a buckle and a long skirt in narrow pressed pleats"""
    c, p, sk, both, W, b, h = pleatdress(.310, .085, False); return aloft(glue(p, *gatheredcuffs(c, p), plainneck(c), sk, b, buckle(W, h)))
def dress_bow():
    """no. 17: pleats at the neck, wide sleeves, a sash tied in a bow at one side and a pleated skirt to the knee"""
    c, p, sk, both, W, b, h = pleatdress(.455, .070, True, deep=.0085, pleats=38); return aloft(glue(p, *gatheredcuffs(c, p), plainneck(c), sk, b, tied(glue(both, b), W, .42, h)))
def dress_flutter():
    """no. 20: wide, airy sleeves, a gathered band at the waist and a long, soft skirt of thin cloth"""
    seam, h = .908, .030; c, p = bodice("fluttertop2", seam, long=False); R = relaxed(waistring(p, seam), 6); sk = glue(*tierpiece(*gathered(R, .310, .095, folds=46, deep=.015, seed=21, long=.5, wide=.68, thin=.85))); W = waist(glue(p, sk), seam + .014, h)
    return aloft(glue(p, *[lining(p, c.rim(side(q))[0], .014, .0020) for q in (1, -1)], plainneck(c, .009), sk, belt(W, h)))

# ---------- a waist and a circle skirt: 14, 16, 18 ----------
def dress_satin():
    """no. 16: satin with pleats at the neck, wide sleeves with cuffs, a waist band and a skirt cut as a circle, to the knee"""
    seam, h = .908, .026; c, p = bodice("balloon", seam); pleatedneck(c, p, deep=.0030, n=7); R = relaxed(waistring(p, seam), 8); sk = glue(*smoothseam(tierpiece(*circular(R, .455, .115, folds=10, deep=.026, seed=5)))); W = waist(glue(p, sk), seam + .012, h); return aloft(glue(p, *gatheredcuffs(c, p, .036), plainneck(c), sk, belt(W, h)))
def dress_wine():
    """no. 18: velvet with a round neck and straight long sleeves, a seam at the waist and a wide skirt to the knee"""
    seam = .912; c, p = bodice("gown-longtee", seam, tint=False, own=long_, folds=18, reach=.150, pull=.005); R = relaxed(waistring(p, seam), 10); sk = glue(*smoothseam(tierpiece(*circular(R, .455, .105, folds=13, deep=.027, seed=8)))); return aloft(glue(p, *cuffs(c, .030, out=.0004, tight=.97), plainneck(c), sk))

# ---------- the shirt family: 1, 5, 9, 15 ----------
def collared(g, st, *neck):
    """the dress g (all but its strip of buttons and its collar), the strip st and a collar from collars.py, sewn together with the collar's own shadow on both"""
    return put(aloft(g), st | dict(near=1), *neck)
def shirtcollar(S, p, st, **k): return leafcollar(S, glue(p, st), p, **k)
def pointed(L, n=200, stand=.013, fallw=.022, point=.040, over=None):
    """a shirt collar with two sharp points in front: it stands up from the neck seam, folds over and lies on the shoulders"""
    P = turned(around(L, n, 6), [0, 0, 1]); N, g = skin(P); a = np.arctan2(P[:, 0], NC[1] - P[:, 1]); A = np.abs(a); sd = unit(np.c_[P[:, 0], P[:, 1] - NC[1], 0 * a]) * [1, 1, 0]
    top = P + [0, 0, stand] + N * .002; R = [P - [0, 0, .002] - N * .002, P + N * .0012, top - [0, 0, .003], top + N * .0026, top + N * .0045 - [0, 0, .002]]
    tip = np.clip(1 - np.abs(A - .20) / .34, 0, 1) ** 1.6 * (A > .20) + np.clip(1 - (.20 - A) / .07, 0, 1) * (A <= .20); w = fallw + point * tip; w = np.where(A < .13, fallw * .25 + (w - fallw * .25) * ss(.06, .13, A), w)      # a straight edge from the point back to the shoulder, a cut at the front
    low = top + sd * w[:, None] * .55 - np.c_[0 * a, 0 * a, w * .80 + .004] + np.c_[-np.sign(a) * point * .25 * tip, 0 * a, 0 * a]
    for _ in range(3): d, h = skin(low); low = low + d * (.0055 - h)[:, None]
    if over is not None:      # it lies on the garment: each point is moved out along the skin's normal until it clears the cloth under it, then the row is smoothed, so the edge stays straight
        r = Rays((over["V"], over["T"])); d, _ = skin(low); gap = .03 - r.dist(low + d * .03, -d, .03); low = low + d * (np.maximum(gap, 0) + .0050)[:, None]; low = relaxed(low, 8)
    mid = (top + low) * .5 + N * .006; R += [mid, low + N * .0012, low - N * .0004]
    p = rows_(R); p["c"][:, 2] = 0; p["uv"][:] = 1.; p["ao"] = np.tile(np.r_[-.45, -.6, 1.8, 1.85, 1.85, 1.8, 1.7, -.5], n); return p
def outward(k):
    """a collar whose rows came out turned inside out is turned the right way"""
    V, N = k["V"], k["N"]; o = V - [0, 0, 1.25]; o[:, 2] = .5
    if (np.sum(N * unit(o), 1) > 0).mean() < .5: k["T"] = k["T"][:, ::-1].copy(); k["N"] = -N
    return k
def softcollar(c, p, **k): return outward(pointed(c.v[c.rim(NECKSIDE)[0]], over=p, **{**dict(stand=.015, fallw=.030, point=.050), **k}))
def dress_shirt():
    """no. 1: a shirt dress of light cotton: collar, short sleeves with a turned edge, buttons all the way down, a belt tied at the front and soft folds under it"""
    seam, h = .908, .025; c, p = bodice("gown-tee", seam, own=necked(lambda c: calm(loose(c), .170)), calm_=.22); S = c.seam; R = relaxed(waistring(p, seam), 6); sk = glue(*tierpiece(*gathered(R, .455, .085, folds=34, deep=.017, seed=33, calm_=.15, long=.6, wide=.68))); both = glue(p, sk); st, on_, zs = buttonstrip(both, S[:, 2].min() - .0005, .462, knobs=9); zs = zs[np.abs(zs - .92) > .022]
    W = waist(glue(both, st), seam + .012, h); turn = [plainband(c.v[c.rim(side(q))[0]], ARMD * [q, 1, 1], .024, out=.0022, tight=1., n=64) for q in (1, -1)]; return collared(glue(p, *turn, sk, sewnon(on_, zs), belt(W, h), tied(glue(both, st), W, .26, h, w=.031)), st, *shirtcollar(S, p, st))
def rolled(c, at=.238):
    """long sleeves cut off at the elbow, where they are rolled up"""
    t = along(c.v); c.cut(~c.arm | (t < at)); [evened(c, c.rim(side(q))[0], 24, .030) for q in (1, -1)]; return c
def dress_utility():
    """no. 5: a shirt dress of cotton twill: two chest pockets with buttoned flaps, sleeves rolled up to the elbow, a belt tied with a knot, a straight skirt with a shirt's hem"""
    seam, h = .908, .025; c, p = bodice("gown-longtee", seam, own=necked(lambda c: rolled(calm(loose(c), .392))), calm_=.22); S = c.seam; R = relaxed(waistring(p, seam), 6); sk = glue(*tierpiece(*gathered(R, shirttail(.470), .045, folds=30, deep=.015, seed=43, calm_=.22, long=.5))); both = glue(p, sk); st, on_, zs = buttonstrip(both, S[:, 2].min() - .0005, .476, knobs=8); zs = zs[np.abs(zs - .92) > .022]
    W = waist(glue(both, st), seam + .012, h); roll = [plainband(c.v[c.rim(side(q))[0]], ARMD * [q, 1, 1], .040, out=.0060, tight=1.02, n=64) for q in (1, -1)]; return collared(glue(p, *roll, sk, sewnon(on_, zs, tone=0), *[flap(p, q, x=.066, z=1.050, w=.080, h=.078, point=.012, knob=0) for q in (1, -1)], belt(W, h), tied(glue(both, st), W, .24, h, loops_=.046, w=.030, tail=.160)), st, *shirtcollar(S, p, st))
def swung(c, p, z0, folds=12, deep=.020, seed=1, calm_=.12):
    """long folds in a dress that hangs from the shoulders and is wide at the hem: they begin at `z0` and grow all the way down (the same as in `circular`), with the deeper tone in their bottom"""
    v = p["V"]; low = v[~c.arm][:, 2].min(); d = v[:, :2] - AXIS; a = np.arctan2(d[:, 0], -d[:, 1]); u = np.clip((z0 - v[:, 2]) / (z0 - low), 0, 1); rng = np.random.default_rng(seed); w = rng.uniform(.75, 1.25, folds); ph = np.interp(a, np.r_[0, np.cumsum(w)] / w.sum() * 2 * np.pi - np.pi, 2 * np.pi * np.arange(folds + 1)); full = rng.uniform(.7, 1.1, folds)[np.minimum((ph / (2 * np.pi)).astype(int), folds - 1)]; h = .5 + .5 * np.cos(ph + .55 * np.sin(ph)); grow = u ** .9 * full * ss(calm_, calm_ * 2.4, np.abs(a)) * ~c.arm
    p["V"] = v + np.c_[unit(d) * (deep * grow * (h - .42))[:, None], 0 * u]; p["N"] = normals(p["V"], p["T"]); p["uv"][:, 1] = 1; p["c"][:, 0] = .1 + .9 * (1 - h) ** 2.2 * np.minimum(grow * 1.5, 1); c.v = p["V"].copy(); return c, longat(c, p)
def shirtshell(name, up=0.):
    c = Shell(name); c = tail_(c, up) if up else c; return c, longat(c, c.p())
def dress_flannel():
    """no. 9: a loose shirt of brushed cotton in tartan, down to the knee: collar, buttons, cuffs, a shirt's curved hem"""
    c, p = shirtshell("shirtdress", .055); nk = c.v[c.rim(NECKSIDE)[0]][:, 2].min(); st, on_, zs = buttonstrip(p, nk - .002, .516, knobs=8); cf = cuffs(c, .040, out=.0015, tight=.95); return aloft(glue(p, hemmed(c, p), st, sewnon(on_, zs), softcollar(c, p), *cf))
def dress_long():
    """no. 15: a long, wide shirt dress with a small standing collar and hidden width that falls in folds, buttons down to the hem"""
    c, p = shirtshell("longshirt"); c, p = swung(c, p, 1.02, folds=13, deep=.024, seed=6); nk = c.v[c.rim(NECKSIDE)[0]]; st, on_, zs = buttonstrip(p, nk[:, 2].min() - .002, .330, knobs=11, n=130); return aloft(glue(p, hemmed(c, p), st, sewnon(on_, zs), stand(ringof(nk), back=.026, front=.026, lean=.10, thick=.0036), *cuffs(c, .036, out=.0015, tight=.95)))

# ---------- in one piece: 6, 8, 10 ----------
TURTLE = [(.10, -.003), (.05, .002), (0, .0034), (-.2, .0062), (-.45, .0080), (-.7, .0080), (-.9, .0062), (-1, .0030), (-.98, -.0010), (-.7, -.0030), (-.3, -.0034)]
def dress_jumper():
    """no. 6: a long jumper in rib knit with a high, folded neck, ribbed cuffs and hem"""
    c, p = onepiece("jumperdress"); hem = c.v[c.rim(HEMLOW)[0]]; nk = c.v[c.rim(NECKSIDE)[0]]; return aloft(glue(p, onhips(band(hem, [0, 0, 1], .050, out=-.001, tight=.955, prof=CUFF)), *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .060, out=-.001, tight=.90, n=56, prof=CUFF) for q in (1, -1)], band(nk, [0, 0, -1.], .066, out=.003, tight=1., prof=TURTLE, n=110, it=10)))
def dress_hoodie():
    """no. 8: the hoodie as a dress: hood, strings, one big pocket, ribbed cuffs and hem"""
    c, s = onepiece("hoodiedress"); h = hood(); a = np.arctan2(c.v[:, 0], .046 - c.v[:, 1]); rb = np.hypot(.073 * np.sin(a), .080 * np.cos(a)); s["c"][:, 1] = (np.hypot(c.v[:, 0], c.v[:, 1] - .046) < rb + .013 + .016 * np.exp(-(a / .8) ** 2)) * (c.v[:, 2] > 1.17) * ~c.arm
    pk_ = pocket(s, .790); s = resting(resting(s, hood(288, 96)), pk_, .012, .80); st = strings(glue(s, h)); hem = c.v[c.rim(HEMLOW)[0]]
    b = aloft(glue(s, onhips(band(hem, [0, 0, 1], .054, out=-.001, tight=.945, prof=CUFF)), *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .044, out=-.001, tight=.90, n=56, prof=CUFF) for q in (1, -1)], pk_)); g = glue(b, h, *st); return dict(g, thin=sum(len(q["T"]) for q in st), parts=[["hoodie", 0, len(b["T"]) * 3], ["hood", len(b["T"]) * 3, -1]])
def brownbuttons(zs, sh, x=0., r=.0075):
    """buttons in a piece of their own, so that they keep their brown colour whatever colour the dress has"""
    return sewnon(sh, zs, x, r=r)
def cardigan():
    c = Shell("jumperdress"); zv = 1.02; c.under = uncut(c); vcut(c, zv, w1=.052); s = longat(c, c.p()); hem = c.v[c.rim(HEMLOW)[0]]; L = c.rim(lambda p: p[:, 2] > zv - .03)[0]; hb = onhips(band(hem, [0, 0, 1], .046, out=-.001, tight=.965, prof=CUFF)); st, on_, zs = buttonstrip(glue(s, hb), zv - .008, .486, w=.0150, knobs=6, first=.034); return c, s, L, hb, st, on_, zs, zv
def dress_cardigan():
    """no. 10: a long cardigan in rib knit, worn as a dress: a deep V with a wide band, brown buttons, two patch pockets, over a white T-shirt"""
    c, s, L, hb, st, on_, zs, zv = cardigan(); pk_ = [onhips(patch(s, q * .086, .700, lambda u, v: np.minimum(.044 - np.abs(u), .050 - np.abs(v)), .090, .102, lift=.0060, rough=.06)) for q in (1, -1)]
    return aloft(glue(s, edgeband(c, L, .020), hb, *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .055, out=-.001, tight=.90, n=56, prof=CUFF) for q in (1, -1)], st, *pk_, inner(c.under, zv, .052)))
def dress_cardigan_knobs(): c, s, L, hb, st, on_, zs, zv = cardigan(); return brownbuttons(zs, on_)

# ---------- the wrap, the pinafore and the blazer: 14, 7, 19 ----------
def edging(sh, X, Z, w=.0055, lift=.0026, n=70):
    """a narrow, turned edge that lies on the front along the line (X, Z), where one layer of cloth lies over the other"""
    P = resampled(np.c_[X, Z, 0 * np.asarray(X)], n); d = unit(np.gradient(P, axis=0)); q = np.c_[-d[:, 1], d[:, 0]]; r = Rays((sh["V"], sh["T"])); pr = [(-1.05, -.0014), (-.9, lift * .7), (-.4, lift), (.4, lift), (.9, lift * .7), (1.05, -.0014)]; k = len(pr); p, m = [], []
    for u, _ in pr: a, b = onfront(r, P[:, 0] + q[:, 0] * u * w, P[:, 1] + q[:, 1] * u * w, 0); p.append(a); m.append(b)
    p, m = np.stack(p, 0), np.stack(m, 0); p = gaussian_filter1d(p, 1.2, axis=1, mode="nearest"); m = unit(gaussian_filter1d(m, 3., axis=1, mode="nearest")); V = (p + m * np.array([o for _, o in pr])[:, None, None]).reshape(-1, 3); T = grid(k, n); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]; return onhips(piece(V, T, uv=np.ones((len(V), 2))))
def dress_wrap():
    """no. 14: one side of the front lies over the other in a V and is tied with a bow at the waist, wide sleeves with cuffs, a long skirt that swings, open in one line down the front. A white T-shirt shows in the V"""
    seam, h, zv = .908, .026, 1.075; e = {}
    def own(c): e["under"] = uncut(c); L = vcut(c, zv, w1=.056); e["L"] = c.v[L]; return c
    c, p = bodice("balloon", seam, own=own, folds=26); L = e["L"]; half = L[(L[:, 1] < NC[1] - .02) & (L[:, 0] * -1 > .001)]; half = half[np.argsort(-half[:, 2])]; xz = np.r_[half[::2, [0, 2]], [[.030, 1.030], [.066, .975], [.092, seam + .012]]]; line = resampled(np.c_[xz, 0 * xz[:, :1]], 60)
    for _ in range(10): line[1:-1] = .25 * line[:-2] + .5 * line[1:-1] + .25 * line[2:]
    k0 = np.argmax(line[:, 1] < zv - .002); R = relaxed(waistring(p, seam), 8); sk = glue(*tierpiece(*gathered(R, .320, .090, folds=32, deep=.017, seed=23, long=.6, wide=.68, puff=.002))); both = glue(p, sk); W = waist(both, seam + .012, h)
    zs = np.linspace(seam - .010, .326, 40); u = (seam - zs) / (seam - .326); return aloft(glue(p, *gatheredcuffs(c, p, .036), edgeneck(c, L), edging(p, line[k0:, 0], line[k0:, 1], w=.0060), sk, edging(sk, .090 + .020 * u, zs, w=.0060), belt(W, h), tied(both, W, .60, h, loops_=.062, w=.036, tail=.205), inner(e["under"], zv, .056)))
def uncut(c):
    """the shell as it is before a V is cut in it: the T-shirt under the V has the same shape, a little further in (`inner`)"""
    q = Shell.__new__(Shell); q.name, q.v, q.q, q.arm, q.flat = c.name, c.v.copy(), c.q.copy(), c.arm.copy(), None if c.flat is None else c.flat.copy(); return q
def inner(c0, zv, w1, top=1.24, deep=.0042):
    """the white T-shirt in an open V. It has the shape of the dress itself before the V was cut, 4 mm further in, so it lies under the edge everywhere and never comes through"""
    nb = neckband(c0, .013, FLAT_, out=.0005); nb["V"] = nb["V"] - skin(nb["V"])[0] * .0036; n = shellnormals(c0); w = lambda z: (lambda k: w1 * (.7 * k + .3 * k * k * (3 - 2 * k)))(np.clip((z - zv) / (top - zv), 0, 1)) + .030; c0.v = c0.v - n * deep; c0.cut((np.abs(c0.v[:, 0]) < w(c0.v[:, 2])) & (c0.v[:, 1] < .045) & (c0.v[:, 2] > zv - .035) & ~c0.arm); p = piece(c0.v, quads2tris(c0.v, c0.q)); nb = only(nb, lambda v: (v[:, 1] < .030) & (np.abs(v[:, 0]) < .078))
    for q in (p, nb): q["c"][:] = [0, 1., 0]; q["uv"][:] = 1
    return glue(p, nb)
def edgeneck(c, L, h=.010):
    """a turned edge round a neck that is cut in a V"""
    b = edgeband(c, c.rim(lambda p: p[:, 2] > L[:, 2].min() - .02)[0], h, prof=PLAIN); b["c"][:, 2] = 0; b["uv"][:] = 1; return b
def outside(G, under, gap=.004):
    """a skirt's grid (from `gathered` or `circular`) moved out wherever the top under it reaches further"""
    V, m, n, S = G; r = Rays((under["V"], trunkof(under))); d = V[:, :2] - AXIS; R = np.hypot(*d.T); d = d / R[:, None]; far = .4 - r.dist(np.c_[AXIS + d * .4, V[:, 2]], np.c_[-d, 0 * R], 9); more = np.maximum(far + gap - R, 0) * (far > 0); more = more.reshape(m, n); more = gaussian_filter1d(maximum_filter1d(maximum_filter1d(more, 5, axis=1, mode="wrap"), 3, axis=0), 1.5, axis=0, mode="nearest"); V = V.copy(); V[:, :2] = AXIS + d * (R + more.ravel())[:, None]; return V, m, n, S
def bibcut(v, low=.884):
    """where the bib has cloth (>= 0): a straight upper edge in front and behind, straps that lean out to the shoulders clear of the neck, and nothing at the arms"""
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; fr = ss(.06, -.02, y); top = 1.108 * fr + 1.150 * (1 - fr) - z; i = .050 + .036 * ss(1.10, 1.23, z); a_, b_ = .104 - x, 1.012 - z; arm = np.minimum(.5 * (a_ + b_ + np.sqrt((a_ - b_) ** 2 + .012 ** 2)), .136 + .030 * ss(1.0, .92, z) - x); return np.where(z > 1.17, np.minimum(x - i, i + .044 - x), np.minimum.reduce([z - low, np.maximum(top, np.minimum(x - i, i + .044 - x)), np.maximum(arm, np.minimum(np.minimum(x - i, i + .044 - x), z - 1.05))]))
def welded(v, t, n):
    """points that lie in the same place become one, so that a piece made of two halves doesn't open along its middle"""
    _, i, k = np.unique(np.round(v, 5), axis=0, return_index=True, return_inverse=True); k = k.ravel(); m = np.zeros((len(i), 3)); np.add.at(m, k, n); t = k[t]; return v[i], t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])], unit(m)
def over_cloth(v, n, under, gap):
    """how far out each point must go to lie `gap` metres over the cloth under it. Looked for from 8 cm outside, so its outermost fold counts"""
    d = Rays((under["V"], under["T"])).dist(v + n * .08, -n, 9.); return np.maximum(gap, np.where(d < .11, .08 - d + gap, 0))
def undertop():
    """the long-sleeved top under the pinafore: `top_stripe` in this file's own shell"""
    c = neckline(calm(loose(Shell("gown-longtee")), .392)); s_ = c.p(); return glue(s_, lining(s_, c.rim(HEMSIDE)[0], .020, .0026), *[band(c.v[c.rim(side(q))[0]], FORE * [q, 1, 1], .024, out=-.0015, tight=.95, n=56, prof=CREW) for q in (1, -1)], neckband(c, .017, FLAT_, out=.0005))
def bib():
    sh = undertop(); v, t, n = welded(*atneck(*twohalves(*RAW("tee")))); cut = bibcut; v, t, n = finer(v, t, n, lambda q: np.abs(cut(q)) < .008, least=.0045, it=2); v, t, n = clip(v, t, n, cut(v)); was = v.copy()
    for l in loops(t): v[l] = relaxed(v[l], 7)          # calm edges
    for l in loops(t): d_, i_ = cKDTree(was[l]).query(was); v = np.where((d_ > 0)[:, None], v + (v[l] - was[l])[i_] * fall(d_, 0, .016)[:, None], v)
    E = np.unique(np.sort(np.r_[t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]], 1), axis=0); k = over_cloth(v, n, dict(V=sh["V"], T=trunkof(sh)), gap=.0085); k = np.maximum(lap(k[:, None], E, 1., 8)[:, 0], k); v = v + n * k[:, None]; p = piece(v, t, N=n); Ls = [l for l in loops(t) if len(l) > 12]
    D = np.stack([edgedist(v, t, l) for l in Ls], 1).min(1); p["uv"] = np.c_[np.minimum(D, .06) / .06, np.ones(len(v))]; nv = normals(v, t); return glue(p, *[inside(p, l, [(lambda q, l=l: q - nv[l] * .0030, .5), (lambda q, l=l: q - nv[l] * .0030 + (v[l].mean(0) - q) * .03, .3)]) for l in Ls]), sh
def dress_cordbib():
    """no. 7: a pinafore dress of brown corduroy over a cream top with long sleeves: a bib with a pocket, broad straps with metal buckles, a waistband, a skirt with a seam down the middle and two big pockets"""
    b, sh = bib(); seam, h = .905, .034; W = waist(glue(b, sh), seam, h); W0 = W - [0, 0, h - .004]; sk = glue(*smoothseam(tierpiece(*outside(circular(W0, .545, .075, folds=9, deep=.007, seed=3, begin=.15, calm_=.35), sh)), plain=True))
    slant = lambda q: (lambda u, v: np.minimum.reduce([.040 - np.abs(u), .056 - np.abs(v), (.046 - v) * .82 + (u * q + .012) * -.57 + .012])); front = [onhips(patch(sk, q * .088, .770, slant(q), .084, .116, lift=.0052, rough=.05)) for q in (1, -1)]
    return aloft(glue(b, patch(b, 0., 1.020, lambda u, v: np.minimum(.054 - np.abs(u), .043 - np.abs(v)), .112, .090, lift=.0050, rough=.05), sk, belt(W, h), *front, onhips(overlap(sk, seam - h * .5, .552, x0=.0015))))
def dress_cordbib_top():
    """the cream top under it: only what shows, and near the edges it lies under the corduroy, also on a wider body"""
    b, sh = bib(); f = ~((sh["V"][sh["T"]][:, :, 2] < .925) & (sh["c"][sh["T"]][:, :, 2] < .45)).all(1); sh = dict(sh, T=sh["T"][f]); return beneath(sh, b, edge=.022, gap=.0060)
def dress_cordbib_metal():
    """its buckles, in a piece of their own so that they stay metal"""
    b, sh = bib(); r = Rays((b["V"], b["T"])); out = []
    for x in (.074, -.074):
        p, m = onfront(r, np.array([x]), np.array([1.104]), 0); p, m = p[0], m[0]; s_ = unit(np.cross([0, 0, 1.], m)); up = np.cross(m, s_); a = np.linspace(0, 2 * np.pi, 41); f = lambda v, q: np.sign(v) * np.abs(v) ** q; X, Y = f(np.cos(a), .4) * .0200, f(np.sin(a), .4) * .0125; q = p + np.outer(X, s_) + np.outer(Y, up) + m * .0052; out += [tube(q, .0021, 10), button(p + m * .0040 - up * .001, m, r=.0068, h=.0030, seg=20)]
    g = glue(*out); g["c"][:] = [0, 0, .15]; return g
def overlap(sh, top, low, x0=.052, n=90):
    """the edge of the front panel that lies over the other one: a step in the cloth with a shadow under it, from the collar to the hem"""
    r = Rays((sh["V"], sh["T"])); u = np.array([-.006, -.0035, -.0015, 0., .0006, .002]); up = np.array([.0016, .0024, .0030, .0032, .0012, -.0010]); z = np.linspace(low + .004, top, n); X, Z = np.meshgrid(x0 + u, z, indexing="ij"); p, m = onfront(r, X, Z, 0); p, m = p.reshape(len(u), n, 3), m.reshape(len(u), n, 3)
    V = (p + m * up[:, None, None]).reshape(-1, 3); T = grid(len(u), n); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]; return piece(V, T, ao=np.repeat([1.9, 1.9, 1.9, 1.85, -.62, -.50], n), uv=np.ones((len(V), 2)))
def underfront(cut):
    """the front of the white T-shirt where an open neck shows it"""
    t = tee(); v = t["V"]; keep = cut(v); f = keep[t["T"]].all(1); u = np.unique(t["T"][f]); m = -np.ones(len(v), int); m[u] = np.arange(len(u)); und = dict({k: t[k][u] for k in ("V", "N", "c", "uv", "ao")}, T=m[t["T"][f]]); und["c"][:] = [0, 1., 0]; und["uv"][:] = 1; return und
def polygon(P):
    """how far inside a closed outline (k x 2) a place lies (metres, negative outside), for `patch`"""
    P = np.asarray(P, float); Q = np.roll(P, -1, 0)
    def f(u, v):
        X = np.stack([u, v], -1)[..., None, :]; e = Q - P; t = np.clip(((X - P) * e).sum(-1) / (e ** 2).sum(-1), 0, 1); d = np.linalg.norm(X - P - t[..., None] * e, axis=-1).min(-1); x, y = X[..., 0, 0][..., None], X[..., 0, 1][..., None]; up = (P[:, 1] > y) != (Q[:, 1] > y); at = P[:, 0] + (y - P[:, 1]) / np.where(up, Q[:, 1] - P[:, 1], 1.) * (Q[:, 0] - P[:, 0]); return np.where((up & (x < at)).sum(-1) % 2 == 1, d, -d)
    return f
def cutout(sh, A, B, lift=.0050, n=44):
    """a flat piece of cloth that lies on the front, between two lines (x, z) that go the same way: a clean, rounded edge all the way round"""
    A, B = (resampled(np.c_[np.asarray(q, float), np.zeros(len(q))], n)[:, :2] for q in (A, B)); a = np.r_[0, .025, .07, np.linspace(.15, .85, 8), .93, .975, 1]; k = np.r_[0, .3, np.arange(1, n - 1), n - 1.3, n - 1]; A, B = (np.stack([np.interp(k, np.arange(n), q[:, c]) for c in (0, 1)], 1) for q in (A, B)); G = A[:, None] * (1 - a)[None, :, None] + B[:, None] * a[None, :, None]; m, w = len(k), len(a)
    r = Rays((sh["V"], sh["T"])); p, nn = onfront(r, G[..., 0], G[..., 1], 0); E = edges_of(grid(m, w)); nn = unit(lap(nn, E, 1., 24)); q = lap(p, E, 1., 10); p = np.c_[G[..., 0].ravel(), np.minimum(q[:, 1], p[:, 1] + .001), G[..., 1].ravel()]; t = np.clip(polygon(np.r_[A, B[::-1]])(G[..., 0], G[..., 1]).ravel(), 0, 1) / .0030; t = np.clip(t, 0, 1)
    V = p + nn * (-.0014 + (lift + .0014) * np.sqrt(t * (2 - t)))[:, None]; T = grid(m, w); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() < 0 else T[:, ::-1]; return piece(V, T, uv=np.c_[np.minimum(t * .0030 + .0035, .06) / .06, np.ones(len(V))], ao=1 + .97 * np.clip(t * 2, .3, 1))
def lapels(sh, zv, w1, low, over=.030, top=1.24):
    """broad lapels with a point upwards. The figure's right side goes over the left one: its lapel ends `over` metres past the middle"""
    v = lambda z: w1 * (.7 * (k := np.clip((z - zv) / (top - zv), 0, 1)) + .3 * k * k * (3 - 2 * k)) - .0015; Z = np.linspace(zv, 1.166, 9); out = []
    for s in (1, -1):
        A = [(.002, zv - .014), *[(v(z), z) for z in Z]]; B = [(.004, zv - .015), (.040, zv + .004), (.070, 1.054), (.090, 1.104), (.104, 1.166)]
        if s < 0: A = [(-over, low), (-over * .5, (low + zv) / 2)] + [(v(z), z) for z in Z]; B = [(-over + .004, low - .001), (.012, low + .014), (.046, zv + .010), (.072, 1.056), (.091, 1.106), (.104, 1.166)]
        A = np.array(A); B = np.array(B); A[-1, 1] -= .010; flip = np.array([s, 1.]); out.append(cutout(sh, A * flip, B * flip, lift=.0072 if s > 0 else .0084))
    return out
COLLAR = [(-.05, -.0030), (-.06, .0010), (-.02, .0040), (.06, .0052), (.35, .0056), (.75, .0052), (.94, .0044), (1, .0024), (.985, -.0010)]
def jacketcollar(c, h=.036, low=1.148):
    """a jacket's collar: one strip of cloth along the edge, from the lapels round the neck, that lies flat on the shoulders"""
    b = edgeband(c, c.rim(lambda p: p[:, 2] > .97)[0], h, prof=COLLAR, n=260); r = Rays((c.v, quads2tris(c.v, c.q))); n = skin(b["V"])[0]; o = np.resize([q for _, q in COLLAR], len(n)); up = .03 - r.dist(b["V"] + n * .03, -n, .05); up = np.where(np.abs(up) < .03, up, 0); k = len(COLLAR); m = len(n) // k; up = gaussian_filter1d(maximum_filter1d(np.maximum(up + o, 0).reshape(m, k), 5, axis=0, mode="wrap"), 2., axis=0, mode="wrap").ravel(); b["V"] = b["V"] + n * (up * (o > 0))[:, None]; b["N"] = normals(b["V"], b["T"]); b["c"][:] = 0; b["uv"][:] = 1; return only(b, lambda v: v[:, 2] > low)
def blazerdress():
    c = room(calm(loose(Shell("gown-coat"), least=.020), .388), arm=.002, body=.004, elbow=.003, cuff=.003); n = shellnormals(c); z = c.v[:, 2]; c.v = c.v + n * (.0030 * fall(z, 1.17, 1.22))[:, None]; c.smooth_(3); zv = 1.000; c.under = uncut(c); L = vcut(c, zv, w0=.0005, w1=.064); return c, L, zv, longat(c, c.p())
def dress_blazer():
    """no. 19: a double-breasted blazer long enough to be a dress: broad lapels, six brown buttons, two pockets with flaps, over a white T-shirt"""
    c, L, zv, s = blazerdress(); wr = [c.v[c.rim(side(q))[0]] for q in (1, -1)]; low = c.v[~c.arm][:, 2].min(); wide_ = underfront(lambda v: (np.abs(v[:, 0]) < .11) & (v[:, 1] < .05) & (v[:, 2] > zv - .06)); col = jacketcollar(c); cf = [plainband(w, FORE * [q, 1, 1], .012, out=.0010, tight=.97, n=56) for w, q in zip(wr, (1, -1))]
    return aloft(glue(s, lining(s, c.rim(HEMLOW)[0], .026, .0030), col, *lapels(glue(s, wide_), zv, .064, zv - .034), *cf, onhips(overlap(s, zv - .036, low + .004, x0=.056)), *[onhips(cutout(s, [(q * .056, z) for z in (.812, .778)], [(q * .146, z) for z in (.806, .772)], lift=.0064, n=16)) for q in (1, -1)], inner(c.under, zv, .064)))
def dress_blazer_knobs():
    c, L, zv, s = blazerdress(); return glue(*[brownbuttons([z], s, x * q, r=.0098) for z, x in ((.968, .062), (.892, .040), (.816, .040)) for q in (1, -1)])

GOWN = dict(gown=1, hang=.12, stride=.85); FULL = ["upper", "fore", "legs", "sock"]; T_ = {"with": [["bot-tights", "cloth"]]}
def row(name, fn, stuff, hides=FULL, tights_=True, mat="cloth", **k): return ("dress-" + name, fn, mat, hides, {**GOWN, "seam": [.010, 0], "stuff": stuff, "worn": .25, **(T_ if tights_ else {}), **k})
def KNOBS(name, fn, kind="knobs"): return (f"dress-{name}-{kind}", fn, "cloth", [], dict(GOWN, seam=[0, 0], stuff="poplin", worn=.1))          # buttons and buckles that keep their own colour
PIECES = [row("ruffle", dress_ruffle, "gauze", arms=[.13, .13]), row("navy", dress_navy, "georgette", arms=[.13, .13]), row("pleated", dress_pleated, "georgette", arms=[.13, .13]), row("bow", dress_bow, "georgette", arms=[.13, .13]), row("flutter", dress_flutter, "voile", ["upper", "legs", "sock"], arms=[.13, .13]),
          row("satin", dress_satin, "charmeuse", arms=[.13, .13]), row("wine", dress_wine, "velour", arms=[.13, .13]),
          row("shirt", dress_shirt, "chambray", ["upper", "legs", "sock", "yoke"], arms=[.13, .13]), row("utility", dress_utility, "chambray", ["upper", "legs", "sock", "yoke"]), row("flannel", dress_flannel, "tartan", FULL + ["yoke"], seam=[.012, .003]), row("long", dress_long, "georgette", FULL + ["yoke"], seam=[.012, 0], arms=[.13, .13]),
          row("jumper", dress_jumper, "ribknit", FULL + ["yoke"], seam=[0, 0]), row("hoodie", dress_hoodie, "loopback", FULL + ["yoke"], seam=[.007, .003], hood=1), row("cardigan", dress_cardigan, "ribknit", seam=[0, 0], **{"with": [["bot-tights", "cloth"], ["dress-cardigan-knobs", "cloth", "horn", "poplin"]]}), KNOBS("cardigan", dress_cardigan_knobs),
          row("wrap", dress_wrap, "georgette", arms=[.13, .13]), row("cordbib", dress_cordbib, "manchester", mat="cord", **{"with": [["bot-tights", "cloth"], ["dress-cordbib-top", "cloth", "cream", "jersey"], ["dress-cordbib-metal", "cloth", "straw", "satin"]]}), KNOBS("cordbib", dress_cordbib_metal, "metal"), ("dress-cordbib-top", dress_cordbib_top, "cloth", ["upper", "fore"], dict(GOWN, seam=[.012, .003], stuff="jersey", worn=.5)),
          row("blazer", dress_blazer, "worsted", seam=[.006, .003], **{"with": [["bot-tights", "cloth"], ["dress-blazer-knobs", "cloth", "horn", "poplin"]]}), KNOBS("blazer", dress_blazer_knobs),
          row("breton", None, "breton", ["upper", "legs", "sock"], of="dress-tee", seam=[.016, .003])]
