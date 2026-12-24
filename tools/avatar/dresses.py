"""Dresses (David 2026-12-23: "more clothes, in sections"). A dress fills the top and the bottom at once: it is saved in `dress` (look.ts), and top and bottom stay saved under it.
Each dress is a top and a skirt that are already in the file, drawn in the dress's own cloth (`with` in its row), and a small piece of its own: a flat band that covers
the top's hem where it lies over the skirt, and for the pinafore its bodice and pockets. So a dress fits every build and moves as the tops and skirts do, and costs the file only its own piece.
The figure is a pupil of 8 to 15 (rule 5 in samordning.md): every dress has sleeves or a T-shirt under it, and the short ones come with the dark tights."""
from clothes import *
from coats import flatcollar
def waistline(g, under, h=.032, n=120):
    """the ring the waist band starts from: at every angle a little above the lowest height where the top is met from outside, and as far out as the top or the skirt (`under`) reach anywhere over the band's height (the sleeves are left out)"""
    side = lambda p: p["T"][np.abs(p["V"][p["T"]][:, :, 0]).max(1) < .24]; r = Rays((g["V"], side(g))); a = np.linspace(0, 2 * np.pi, n, endpoint=False); d = np.c_[np.sin(a), -np.cos(a), 0 * a]; zs = np.arange(.70, .95, .002); at = lambda r, z: r.dist(np.c_[AXIS + d[:, :2] * .4, np.broadcast_to(z, n)], -d, 9)
    D = np.stack([at(r, z) for z in zs], 1); i = np.argmax(D < .4, 1); z = gaussian_filter1d(maximum_filter1d(zs[i], 7, mode="wrap"), 1.5, mode="wrap") + h * .80
    both = Rays((np.r_[g["V"], under["V"]], np.r_[side(g), side(under) + len(g["V"])])); R = .4 - np.min([at(both, z - k) for k in np.linspace(0, h, 9)], 0); R = gaussian_filter1d(maximum_filter1d(R, 5, mode="wrap"), 2, mode="wrap")
    return np.c_[AXIS + d[:, :2] * R[:, None], z]
def sash(g, under, h=.032):
    """the flat band at the waist, over the top's hem and the skirt, lying on whichever of the two stands out most"""
    return plainband(waistline(g, under, h), [0, 0, 1.], h, out=.0010, tight=1., n=120)
def gathers(g, under, h=.032, down=.055, n=240, waves=46, seed=4):
    """the gathers where the skirt is sewn to the band: a ring of cloth from the band's lower edge down over the skirt, in small soft pleats that fan out and lie down on the skirt at their lower end"""
    top = waistline(g, under, h); top = top[np.r_[np.arange(len(top)), 0]]; a0 = np.linspace(0, 2 * np.pi, len(top)); a = np.linspace(0, 2 * np.pi, n, endpoint=False); d = np.c_[np.sin(a), -np.cos(a)]
    R0 = np.interp(a, a0, np.hypot(*(top[:, :2] - AXIS).T)); z0 = np.interp(a, a0, top[:, 2]) - h + .004; r = Rays((under["V"], under["T"])); rng = np.random.default_rng(seed); ph = np.cumsum(rng.uniform(.75, 1.25, n)); ph = ph / ph[-1] * waves * 2 * np.pi
    rows = []; ts = np.linspace(0, 1, 14)
    for t in ts:
        z = z0 - down * t; Rs = .4 - r.dist(np.c_[AXIS + d * .4, z], np.c_[-d, 0 * a], .4); R = R0 * (1 - ss(0, .7, t)) + (Rs + .0016) * ss(0, .7, t); amp = .0055 * np.sin(np.pi * min(1, t * 1.25)) ** .8 * (1 - t) ** .6
        rows.append(np.c_[AXIS + d * (R + amp * (.5 + .5 * np.cos(ph + 1.3 * t)))[:, None], z])
    p = rows_(rows); p["c"][:] = 0; p["uv"][:] = 1; p["ao"][:] = 1.; return p
def skirt(name):
    c = skirtshell(name); return glue(soft(c.p(), c.q), fold(c, c.rim(lambda p: p[:, 2] < .6)[0], .010 if name == "short" else .012, .002))

def top_bodice():
    """the top half of the checked dress and the shirt under the pinafore: the bodice that fell in the simulation (dressfall.py), roomy, bloused a little over the waist band, short sleeves that stand off the arm with a turned hem, and a narrow band round the neck"""
    c = neckline(calm(loose(Shell("bodice")), .190)); s_ = c.p(); return glue(s_, *[lining(s_, c.rim(k)[0], .020, .0026) for k in (HEMSIDE, side(1), side(-1))], neckband(c, .014, FLAT_, out=.0005))
def outward(k):
    """a collar whose rows came out turned inside out (it looked grey, lit from below) is turned the right way"""
    V, N = k["V"], k["N"]; o = V - [0, 0, 1.25]; o[:, 2] = .5
    if (np.sum(N * unit(o), 1) > 0).mean() < .5: k["T"] = k["T"][:, ::-1].copy(); k["N"] = -N
    return k
def dress_collar():
    """a round, flat collar of white cotton on the checked dress, as on a child's summer dress: it stands a little from the neck seam and lies down on the shoulders, with a small gap in front"""
    c = neckline(calm(loose(Shell("bodice")), .190)); s_ = c.p(); nk = c.v[c.rim(NECKSIDE)[0]]; return outward(flatcollar(nk, stand=.006, fallw=.036, point=.0, over=s_))
HEMLOW = lambda p: p[:, 2] < .62          # the lower edge of a dress in one piece
def bot_tights(): return parted(("tights", tights(.118, .640)), ("ankle", tights(.068, .138)))
def onepiece(name):
    """a dress that hangs in one piece from the shoulders (dressfall.py), with its weights below the waist taken from inside hips and legs"""
    c = Shell(name); return c, longat(c, c.p())
def aloft(p, up=.6):
    """what is drawn on the cloth takes its place from `flat`, and below the hips the shader measures round each leg, as on trousers. A dress goes round both: its place is told as higher up, so the threads run on without a break. The sleeves keep theirs, so they are cut loose along the armhole"""
    arm = p["c"][:, 2] == .5; a = arm[p["T"]].any(1); out = []
    for f, d in ((a, 0.), (~a, up)): u = np.unique(p["T"][f]); m = -np.ones(len(arm), int); m[u] = np.arange(len(u)); q = {k: w[u].copy() for k, w in p.items() if k != "T"}; q["T"] = m[p["T"][f]]; q["flat"][:, 2] += d; out.append(q)
    return glue(*out)
def dress_tee():
    """a T-shirt dress (no. 3 on David's sheet): one piece from the shoulders to the knee, turned hems, a narrow ribbed band round the neck"""
    c, p = onepiece("teedress"); return aloft(glue(p, *[lining(p, c.rim(k)[0], .020, .0028) for k in (HEMLOW, side(1), side(-1))], neckband(c, .015, FLAT_, out=.0005)))
def tierpiece(V, m, n, back, last=True, deep=2):
    """a skirt or a tier that hangs from a seam, m rows of n points from the seam down, as a piece. How the shader (GATHER in fabric.ts) knows it: the first tint is .1 to 1 for how far back in a fold a place lies, and uv.y (6 cm = 1) how far under the seam it is, where the small pleats are"""
    V = np.asarray(V, float).reshape(-1, 3); e = V[:n].copy(); e[:, :2] -= unit(e[:, :2] - AXIS) * .007; e[:, 2] += .008; V = np.r_[e, V]; m += 1          # the seam allowance: it goes up under the edge above, so nobody sees in through the seam
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing="ij"); i, j = i.ravel(), j.ravel(); f = lambda i, j: i * n + j % n
    T = np.r_[np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1)], np.c_[f(i, j), f(i + 1, j + 1), f(i, j + 1)]]; c = V[T].mean(1); nn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (nn[:, :2] * (c[:, :2] - AXIS)).sum() > 0 else T[:, ::-1]
    p = piece(V, T, b=.1 + .9 * np.r_[np.zeros(n), np.ravel(back)]); down = np.maximum(V[n:2 * n, 2][None] - V.reshape(m, n, 3)[:, :, 2], 0).ravel(); low = edgedist(V, T, np.arange((m - 1) * n, m * n)); p["uv"] = np.c_[np.minimum(low, .06) / .06 if last else np.ones(len(V)), np.minimum(down, .06) / .06]; p["at"] = V.copy(); p["at"][:, :2] = AXIS + (V[:, :2] - AXIS) * (1 - .45 * ss(.86, .78, V[:, 2]))[:, None]
    a = np.linspace(-np.pi, np.pi, n, endpoint=False); p["flat"] = np.c_[np.tile(np.c_[AXIS + np.c_[np.sin(a), -np.cos(a)] * .16], (m, 1)), np.repeat(V.reshape(m, n, 3)[:, :, 2].mean(1), n)]
    if not last: return [p]
    from trousers import gridhem
    return [p, gridhem(p, m, n, deep)]
def fallentiers(name):
    """the tiers from dressfall.py as pieces, a turned hem on the last"""
    z = np.load(os.path.join(CACHE, name + ".npz")); K = sum(k[0] == "s" for k in z.files); return [q for k in range(K) for q in tierpiece(z[f"v{k}"], *z[f"s{k}"], z[f"b{k}"], k == K - 1)]
def dress_tiered():
    """a dress in tiers (no. 2 on David's sheet): a plain top with short, wide sleeves, sewn above the waist to three gathered tiers"""
    c = Shell("fluttertop"); c.cut(c.arm | (c.v[:, 2] > .903)); k = .012 * ss(.930, .919, c.v[:, 2]) * ~c.arm; d = c.v[:, :2] - AXIS; c.v[:, :2] -= unit(d) * k[:, None]; p = c.p(); z = p["V"][:, 2]; arm = c.arm
    # over the waist seam the bodice has the same small pleats, upwards (its lower edge is hidden in the seam, so it has no hem), and so has the sleeve where it is sewn on
    b = ~arm & (z < 1.0); p["uv"][b, 0] = 1; p["uv"][b, 1] = np.clip((z[b] - .925) / .06, 0, 1); p["c"][b | arm, 0] = .1
    nb = neckband(c, .009, FLAT_, out=.0003); nb["c"][:, 2] = 0; nb["uv"][:] = 1; return aloft(glue(p, *[lining(p, c.rim(side(q))[0], .018, .0024) for q in (1, -1)], nb, *fallentiers("tiered")))
def dress_check():
    """a checked dress: the T-shirt and the short skirt in gingham (the material `check`), over the skirt's dark tights"""
    t, sk = top_bodice(), skirt("short"); nk = t["V"][(np.abs(t["V"][:, 0]) < .006) & (t["V"][:, 1] < 0)][:, 2].max(); return glue(sash(t, sk), gathers(t, sk), buttons(t, nk - .004, .868))
def buttons(sh, top, low, w=.0120):
    """a buttoned strip down the front, from the neck to the waist band (the blouse's `placket`)"""
    p = placket(sh, top, low, w=w); return p

def pinafore_cut(v, low=.812):
    """where a pinafore's bodice has cloth (>= 0): a square neck in front and behind, broad straps over the shoulders, and nothing at the arms"""
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; fr = ss(.06, -.02, y); top = 1.115 * fr + 1.165 * (1 - fr) - z; strap = np.minimum(x - .046, .104 - x); a_, b_ = .108 - x, 1.012 - z; arm = .5 * (a_ + b_ + np.sqrt((a_ - b_) ** 2 + .012 ** 2))      # the arm hole: straight down beside the arm, flat across under it (a round corner), so it is cut along the height, which runs cleanly round the side
    return np.minimum.reduce([z - low, np.maximum(top, strap), arm])
def clear(v, n, under, gap=.0042, deep=.03):
    """how far out the bodice must lie: 4 mm over the bare T-shirt, and over the T-shirt as it is now (looser at the sides, made in tailor.py) wherever that lies further out"""
    r = Rays((under["V"], under["T"])); d = r.dist(v + n * .08, -n, 9.); out = np.where(d < .08 + deep, .08 - d + gap, 0)          # looked for from 8 cm outside, so its outermost layer counts: a blouse that blouses
    return np.maximum(gap, out)
def dress_pinafore():
    """a pinafore dress of corduroy over the white T-shirt, with two patch pockets on the skirt: its own piece is the bodice, laid 4 mm over the T-shirt, the band and the pockets"""
    v, t, n = atneck(*twohalves(*RAW("tee"))); v, t, n = finer(v, t, n, lambda q: np.abs(pinafore_cut(q)) < .008, least=.0045, it=2)
    # corduroy is stiff: the bodice lies over the folds of the blouse under it, not down into them
    v, t, n = clip(v, t, n, pinafore_cut(v)); sh = top_bodice(); E = np.unique(np.sort(np.r_[t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]], 1), axis=0); k = clear(v, n, sh, gap=.0055); k = np.maximum(lap(k[:, None], E, 1., 8)[:, 0], k); v = v + n * k[:, None]; p = piece(v, t, N=n); Ls = [l for l in loops(t) if len(l) > 12]
    D = np.stack([edgedist(v, t, l) for l in Ls], 1).min(1); p["uv"] = np.c_[np.minimum(D, .06) / .06, np.ones(len(v))]; nv = normals(v, t)
    edges = [inside(p, l, [(lambda q, l=l: q - nv[l] * .0030, .5), (lambda q, l=l: q - nv[l] * .0030 + (v[l].mean(0) - q) * .03, .3)]) for l in Ls]
    sk = skirt("short"); pk = [patch(sk, s * .068, .690, lambda u, w: np.minimum(.027 - np.abs(u), .025 - np.abs(w)), .056, .052, lift=.0030) for s in (1, -1)]
    bod = glue(p, *edges); w = glue(bod, sh); r = Rays((bod["V"], bod["T"])); q, m = onfront(r, np.array([.075, -.075]), np.array([1.100, 1.100]), .0008)
    return glue(bod, sash(w, sk), gathers(w, sk), *pk, *[button(a, b, r=.0062, h=.0024, seg=20) for a, b in zip(q, m)])      # a button where each strap meets the bib       # the band lies over the T-shirt's hem too

def dress_flower():
    """a long dress with small flowers (the material `flora`): the blouse, with its gathered sleeves and buttons, over the long skirt, and a band low at the blouse's hem"""
    t, sk = top_blouse(), skirt("maxi"); return glue(sash(t, sk), gathers(t, sk, down=.075, waves=54))

# what each dress wears with its own piece: [piece, material, colour], or the dress's own material and colour when they are left out
WITH = {"dress-check": [["top-bodice"], ["bot-skirt"], ["top-dresscollar", "cloth", "white", "poplin"]], "dress-pinafore": [["top-bodice", "cloth", "white"], ["bot-skirt"]], "dress-flower": [["top-blouse"], ["bot-maxi"]]}
PIECES = [("dress-tiered", dress_tiered, "cloth", ["upper", "legs", "sock"], dict(gown=1, arms=[.13, .13], hang=.12, stride=.85, seam=[.010, 0], stuff="gauze", worn=.15, **{"with": [["bot-tights"]]})),
          ("bot-tights", bot_tights, "cloth", ["legs", "sock"], dict(stride=.85)), ("dress-tee", dress_tee, "cloth", ["upper", "legs", "sock"], dict(gown=1, hang=.12, stride=.85, seam=[.016, .003], stuff="melange", worn=.8, **{"with": [["bot-tights"]]})),
          ("top-dresscollar", dress_collar, "cloth", [], dict(seam=[0, 0], stuff="poplin")),
          ("top-bodice", top_bodice, "cloth", ["upper"], dict(seam=[.016, .003], stuff="poplin")),      # no choice of its own: the dresses are sewn from it
          ("dress-check", dress_check, "check", ["upper", "legs", "sock"], dict(seam=[0, 0], stuff="poplin", worn=.5, **{"with": WITH["dress-check"]})),
          ("dress-pinafore", dress_pinafore, "cord", ["upper", "legs", "sock"], dict(seam=[.010, 0], stuff="cord", worn=.5, **{"with": WITH["dress-pinafore"]})),
          ("dress-flower", dress_flower, "flora", ["upper", "fore", "legs"], dict(seam=[0, 0], stuff="viscose", worn=.5, **{"with": WITH["dress-flower"]}))]
