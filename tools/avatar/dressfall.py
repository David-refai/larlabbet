"""the bodices of the dresses, cut larger than the body and let fall in the cloth simulation (tailor.py), like the approved T-shirt and hoodie:
roomy, a little longer than the body so that it blouses over the waist band, and short sleeves that stand off the arm. python3 dressfall.py [name] keeps cache/<name>.npz"""
import sys
import weave
from clothes import *
from tailor import top, keep, girth, coatline, AX, OVAL, JERSEY
T0 = quads2tris(P0, Q)
POPLIN = dict(thick=.0030, bend=(24., 46.), rub=2., damp=4.)          # a woven cotton: a little stiffer than jersey, so fewer and larger folds
ALL = {"bodice": lambda: top(fine=1, hem=.800, sleeve=.190, oval=OVAL, ease=.022, drop=.010, belly=.0, long=.0, crook=.0, arm=(.066, .064, .063), cuff=0, waist=.012, **POPLIN)}
def tube(low, gap, flare, hem=.80, n=120):
    """what the lower part of a dress falls over: a smooth form round hips and legs, so that it never hangs in between them"""
    f = coatline(hem, low, gap, flare); a = np.linspace(-np.pi, np.pi, n, endpoint=False); p = rows_([np.c_[AX + np.c_[np.sin(a), -np.cos(a)] * f(a, np.full(n, z))[:, None], np.full(n, z)] for z in np.linspace(hem, low - .03, 40)]); return p["V"], p["T"]
def fallen(v, q, pin, rest, over, **kw):
    """the net falls in the figure's own pose, over the body without its arms and over the form `over`: nothing moves, so nothing gets caught under the arms"""
    keep_ = ~ARM[T0].any(1); return weave.simulate(v, q, pin, [v], rest, np.r_[P0, over[0]], np.r_[T0[keep_], over[1] + len(P0)], [np.unique(T0[keep_]), len(P0) + np.arange(len(over[0]))], still=0, move=0, **kw)
def longer(low, gap, flare, form, free=(.96, 1.08), wide=1.07, base="tee", sleeve=.170, **kw):
    """a dress in one piece: the T-shirt, whose sleeves and shoulders stay as they fell, goes on below its hem down to `low`, `gap` outside hips and legs and `flare` wider at the edge. Everything below `free` falls anew"""
    c = neckline(calm(loose(Shell(base)), sleeve)); L = np.array(c.rim(HEMSIDE)[0]); P = c.v[L]; hem = P[:, 2].mean(); m, n0 = len(L), len(c.v); d = P[:, :2] - AX; r0, a = np.hypot(*d.T), np.arctan2(d[:, 0], -d[:, 1]); d = d / r0[:, None]; K = round((hem - low) / .0095); far = coatline(hem, low, gap, flare)
    ang = lambda V: np.arctan2(V[:, 0] - AX[0], AX[1] - V[:, 1]); top_ = girth(c, ~c.arm, 1.06); line = lambda a, z: (lambda u: top_(a) * (1 - u) + far(a, np.full(len(a), low)) * u)(np.clip((1.06 - z) / (1.06 - low), 0, 1))          # cut in one straight line from under the arms to the hem, so it hangs from the shoulders and doesn't stand out at the hips
    b = ~c.arm & (c.v[:, 2] < 1.06); e = c.v[b]; D = e[:, :2] - AX; r = np.hypot(*D.T); c.v[b, :2] = AX + D * (1 + ss(1.06, .90, e[:, 2]) * (np.maximum(r, line(ang(e), e[:, 2])) / r - 1))[:, None]; P = c.v[L]; r0 = np.hypot(*(P[:, :2] - AX).T)
    t = np.arange(1, K + 1) / K; X, R = [], []
    for u in t: z = P[:, 2] + (low - P[:, 2]) * u; w = ss(0, .35, u); r = np.maximum(line(a, z), r0 * (1 - w)); X.append(np.c_[AX + d * r[:, None], z]); R.append(np.c_[AX + d * (r * (1 + (wide - 1) * ss(0, .5, u)))[:, None], z])
    row = np.r_[L, n0 + np.arange(K * m)].reshape(K + 1, m); nx = np.roll(row, -1, 1); q = np.stack([row[:-1], nx[:-1], nx[1:], row[1:]], -1).reshape(-1, 4); v = np.r_[c.v, np.concatenate(X)]; f = np.cross(v[q[:, 1]] - v[q[:, 0]], v[q[:, 3]] - v[q[:, 0]]); q = q if (f[:, :2] * (v[q[:, 0]][:, :2] - AX)).sum() > 0 else q[:, ::-1]
    arm = np.r_[c.arm, np.zeros(K * m, bool)]; q = np.r_[c.q, q]; pin = np.where(arm | (v[:, 2] > free[1]), 1., 0.); x = fallen(v, q, pin, np.r_[c.v, np.concatenate(R)], tube(*form), **kw)
    k = ss(free[1], free[0], v[:, 2])[:, None] * ~arm[:, None]; c.flat = np.r_[c.flat, np.concatenate(X)]; c.v, c.q, c.arm = v * (1 - k) + x * k, q, arm; hem = row[-1]; return evened(c, hem, 6)
ALL["teedress"] = lambda: longer(.470, .016, .024, (.470, .0, .006), calm=50, **JERSEY)          # no. 3 on David's sheet: a T-shirt down to the knee
def gathered(ring, low, flare, full, form, n=300, step=.0085, seed=1, **kw):
    """one tier of a gathered skirt: a strip `full` times as wide as the edge it is sewn to (`ring`, round the axis), held there and left to fall down to `low`. The cloth that is too much makes the gathers"""
    R0 = on(ring, n); a = np.linspace(-np.pi, np.pi, n, endpoint=False); D = np.c_[np.sin(a), -np.cos(a)]; r0 = np.hypot(*(R0[:, :2] - AX).T); z0 = R0[:, 2]; K = round((z0.mean() - low) / step); rng = np.random.default_rng(seed)
    ph = np.cumsum(rng.uniform(.6, 1.4, n)); ph = ph / ph[-1] * 2 * np.pi * round(n / 7.5); X, F = [], []; r_ = r0.mean() * full
    for k in range(K + 1): u = k / K; z = z0 + (low - z0) * u; X.append(np.c_[AX + D * (r0 + flare * u + .0035 * np.sin(ph) * min(1, k / 2))[:, None], z]); F.append(np.c_[AX + D * (r_ + .4 * flare * u), z])
    v, rest = np.concatenate(X), np.concatenate(F); i, j = np.meshgrid(np.arange(K), np.arange(n), indexing="ij"); i, j = i.ravel(), j.ravel(); f = lambda i, j: i * n + j % n; q = np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]
    pin = np.zeros(len(v)); pin[:n] = 1; return fallen(v, q, pin, rest, tube(*form, hem=max(.80, z0.max())), **kw), q, K + 1, n
def on(ring, n):
    """a ring of points round the axis as n points at even angles"""
    d = ring[:, :2] - AX; a = np.arctan2(d[:, 0], -d[:, 1]); o = np.argsort(a); t = np.linspace(-np.pi, np.pi, n, endpoint=False); r, z = (np.interp(t, a[o], w[o], period=2 * np.pi) for w in (np.hypot(*d.T), ring[:, 2])); return np.c_[AX + np.c_[np.sin(t), -np.cos(t)] * r[:, None], z]
def crest(R):
    """an even line along the tops of the folds of an edge: a seam there doesn't draw the cloth in, so the dress goes on in one slope"""
    d = R[:, :2] - AX; r = np.hypot(*d.T); k = gaussian_filter1d(maximum_filter1d(r, 21, mode="wrap"), 14, mode="wrap") - .0015; return np.c_[AX + d * (k / r)[:, None], relaxed(R.copy(), 300)[:, 2]]
def tiers(name, seams, flares, fulls, form, **kw):
    """the tiers of a dress, each hanging from the hem of the one above; kept as cache/<name>.npz"""
    c = Shell("tee"); c = neckline(calm(loose(c), .170)); ring = relaxed(loopat(c.p(), seams[0], 200), 4); out = {}
    for k, (lo, fl, fu) in enumerate(zip(seams[1:], flares, fulls)):
        v, q, m, n = gathered(ring, lo, fl, fu, form, seed=k + 3, **kw)
        if k < len(flares) - 1: G = v.reshape(m, n, 3); e = crest(G[-1]); G += (e - G[-1])[None] * ss(.016, 0, (G[:, :, 2] - e[:, 2]).mean(1))[:, None, None]; v = G.reshape(-1, 3)          # its lower edge is sewn to the next one, so it runs even too
        out[f"v{k}"] = v.astype(np.float32); out[f"s{k}"] = np.array([m, n]); ring = crest(v[-n:])          # the next one is sewn to an even line, so its gathers start anew
        print(name, k, np.hypot(*(ring[:, :2] - AX).T).mean().round(3), flush=True)
    np.savez_compressed(os.path.join(CACHE, name + ".npz"), **out)
TIERS = {"tiered": lambda: tiers("tiered", (.925, .765, .605, .440), (.034, .040, .046), (1.16, 1.24, 1.30), (.44, .0, .060), calm=45, sub=16, **POPLIN)}          # no. 2 on David's sheet
if __name__ == "__main__":
    for n in [n for n in sys.argv[1:] or TIERS if n in TIERS]: TIERS[n]()
    for n in [n for n in sys.argv[1:] or ALL if n in ALL]: c = ALL[n](); keep(n, c); print(n, len(c.v), "points", flush=True)
