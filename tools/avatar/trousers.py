"""Jeans and trousers beyond the first pair (David 2026-12-23: many more clothes, sorted in sections).
Our own designs; David's Snapchat photos were only a guide to the kinds and the cut.
    python3 trousers.py wide baggy ...     cuts these and lets them fall again (tailor.py, half a minute each); results in cache/tr-<name>.npz
build.py reads PIECES at the end: (name, function, material, what it hides, {more}), the arguments of wearit()."""
import sys
from clothes import *

# ---------- the cuts: every shape falls in the cloth simulation (tailor.py) on a body that wears its shoes ----------
import tailor
from tailor import DENIM, FLEECE
WASHED = dict(bend=(20., 44.), rub=2., damp=4., still=8, calm=30)         # softer than denim: canvas, washed cotton
CRISP = dict(bend=(12., 28.), rub=2., damp=4., still=8, calm=30)          # pressed cotton: few, calm folds
LINEN = dict(bend=(28., 60.), thick=.0034, rub=2., damp=4., still=8, calm=30)
CHUTE = dict(bend=(34., 80.), thick=.0040, rub=1.6, damp=3.5, still=8, calm=34)      # thin nylon: many small folds
GROUND = .004
FALL = dict(floor=GROUND, last=True, rub=(2., 2., .1, .1, .6))          # long legs slide down over the shoe (the parts of tailor.hang: the legs, the shoes, the ground), so the hem lies on it in one clean line
SHOE = {**FALL, "long": .034, "lift": .036, "hem": .062, "start": .110, "sit": (.098, .056)}      # the hem lies in one clean line on the shoe, and the leg is cut a little longer: that lies in folds above it, as in the jeans David approved
WIDER = {"sit": (.080, .038), "hem": .044}      # a wide hem reaches further out on the shoe, where it is lower
def slouch(half, gap, crotch, arch=.080, low=.009, slack=-.012, brk=.45, behind=.022, flush=.034, deep=.90, seams=.003, apart=.10, kneel=.6, stack=None, boot=None, waist=.80, front=0., tidy=None, **kw):
    """baggy trousers that hang low, after David's three photos: half and gap = how far out from the middle of the figure the outside and the inside of the leg are at each height, crotch = where the legs part (the body parts at .69), so seat and thighs are one wide, calm piece of cloth.
    The hem is longer than the leg: it lies on the ground beside and behind the shoe, and in front it goes up over the laces in an arch (arch = its height there, low = beside the shoe). slack = how much longer the whole leg is cut, brk = how much of the arch is made of cloth that folds over the shoe (the rest is cut away), behind = how much shorter it is cut behind, or it sags in a loop there, flush = how far out the cloth between the legs is brought, so that it is plain there, deep = how deep a leg is for its width, front = how much further out it hangs in front over the thigh, so that it falls straight from the waist.
    tidy = (front, behind): a hem without slack instead, one straight line round the shoe that lies on the laces in front and goes down over the heel behind, at these two heights (David 2026-12-27)"""
    from tailor import Cut, moves, posed, legline, level, clear, hang, lasts, carried, inset, P0, ZB, STEP0
    START, WAIST = .110, waist; M = moves(0, 0, apart); k = inset(256, 257, 258, 288, 259) & (ZB < WAIST + .06) & (ZB > START - .03); c = Cut(k, STEP0, .012 * (1 - .5 * ss(.66, .74, ZB))).smooth(10, .9); c.refine(1)
    s = np.where(c.home[:, 0] >= 0, 1., -1.); f = np.c_[s, np.ones((len(s), 2))]; hs, C = legline(); H, X = np.array(half).T; G = np.interp(H, *np.array(gap).T); gx, gy = np.array(gap).T
    # as wide as it is cut: every leg goes from the middle of the figure out to `half`
    A = c.v * f; z = A[:, 2]; mid = np.stack([np.interp(z, hs, C[:, 0]), np.interp(z, hs, C[:, 1])], 1); d = A[:, :2] - mid; w = 1 - ss(.66, .78, z); g = np.interp(z, gx, gy); R = (np.interp(z, H, X) - g) / 2; r = np.linalg.norm(d, axis=1) + 1e-9; ph = -d[:, 1] / r
    to = np.stack([R + g + d[:, 0] / r * R, mid[:, 1] + d[:, 1] / r * np.maximum(R * deep, .074) - front * ss(.34, .60, z) * np.maximum(-d[:, 1] / r, 0)], 1); A[:, :2] += (to - A[:, :2]) * w[:, None]; c.v = A * f; c.smooth(3)
    loops = [next(l for l in c.rim(lambda p: p[:, 2] < .5) if q[l].all()) for q in (s > 0, s < 0)]
    for L, q in zip(loops, (s > 0, s < 0)): c.v[:, 2] += level(c, L, c.v[:, 2], START, START + .10) * q * (c.v[:, 2] < .45)
    # the legs part further down: the cloth between them is let down, the seam inside the leg gets shorter by as much
    A = c.v * f; z = A[:, 2]; zc = z[np.abs(c.home[:, 0]) < .003].min(); drop = zc - crotch; inner = 1 - ss(.0, .125, A[:, 0]); h = np.where(z > zc, 1 - ss(0, 1, (z - zc) / (.850 - zc)), 1 - ss(0, 1, (zc - z) / (zc - .200))); c.v[:, 2] -= drop * h * inner
    c.v[:, 1] += np.where(c.v[:, 1] < .027, -1, 1.1) * flush * inner * fall(np.abs(c.v[:, 2] - .65), .03, .11)      # and it goes nearly straight across from one leg to the other
    E = edges_of(c.q); c.v = lap(c.v, E, fall(np.hypot(c.v[:, 0], (c.v[:, 2] - crotch - .05) * .7), .03, .12) * .8, 12); c.v = clear(c.v, P0, .005, E, 4); z = c.v[:, 2]
    # the hem's own line round the shoe
    v, t = lasts(); on = v[:, 0] > 0; tN = normals(v, t); tr = cKDTree(v[on]); a = np.linspace(0, 2 * np.pi, 181)[:-1]; rx = (X[0] - G[0]) / 2; cx, cy = rx + G[0], .066; ax = lambda y: np.interp(y, [-.117, .125], [.141, .115])
    p = np.c_[cx + rx * np.sin(a), cy - rx * deep * np.cos(a), 0 * a]; front = ss(.045, -.020, p[:, 1]); u = (p[:, 0] - ax(p[:, 1])) / .070; over = (.5 + .5 * np.cos(np.pi * np.clip(np.abs(u) / 1.35, 0, 1))) ** .85 * front; p[:, 2] = low + (arch - low) * over; p[:, 1] += .018 * over
    if tidy:      # it lies on the laces, not round them: as high in front as the shoe under it needs
        k = np.clip(.5 + .5 * np.cos(a), 0, 1); p[:, 1] = cy - rx * deep * np.cos(a) - .016 * k + .012 * k * (rx > .09); near = cKDTree(v[on][:, :2]).query_ball_point(p[:, :2], .007); top = np.array([v[on][q, 2].max() if len(q) else 0. for q in near]); brk = 0.; low = tidy[1]
        p[:, 2] = low + (max(tidy[0], max((h + .006 - low) / j for h, j in zip(top, k) if j > .45)) - low) * k; slope = p[:, 2].copy()
    for i in range(24):
        q, j = tr.query(p); n = tN[on][j]; g = ((p - v[on][j]) * n).sum(1); m = np.maximum(.0065 - g, 0) * (q < .06); p += n * m[:, None]; p[:, 2] = np.maximum(p[:, 2], low) if not tidy else slope
        if i < 20: p = p + .35 * (np.roll(p, 1, 0) + np.roll(p, -1, 0) - 2 * p) * [1, 1, .6]
    A = c.v * f; an = np.arctan2(A[:, 0] - cx, -(A[:, 1] - cy)) % (2 * np.pi); line_ = np.stack([np.interp(an, np.r_[a, 2 * np.pi], np.r_[p[:, i], p[0, i]]) for i in range(3)], 1); end = z < START + .010
    seat = np.where(end[:, None], (line_ + np.c_[0 * z, 0 * z, z - START]) * f, c.v); cut_ = low + (line_[:, 2] - low) * (1 - brk)
    rest = c.v.copy(); near = 1 - ss(START, START + .20, z); shorter = behind * np.clip((A[:, 1] - np.interp(z, hs, C[:, 1])) / .09, 0, 1) * (1 - ss(START, .56, z)); rest[:, 2] -= (START - cut_) * near + slack * (1 - ss(START, .60, z)) - shorter; c.flat = rest.copy(); c.flat[:, 2] += slack * (1 - ss(START, .60, z)) - shorter
    A0 = posed(c.home, c.w, STEP0); steps = [M, moves(0, 0, apart * .8, kneel), moves(0, 0, apart * .4, kneel * .5), moves()]; path = []
    for S in steps:
        k_ = len(path) / (len(steps) - 1); Y = np.where(end[:, None], c.v * (1 - k_) + seat * k_, c.v + posed(c.home, c.w, S) - A0); path.append(carried(carried(Y, end & (s > 0), "shinL", STEP0, S), end & (s < 0), "shinR", STEP0, S))
    side_ = np.abs(A[:, 1] - np.interp(z, hs, C[:, 1])); kw["pull"] = np.maximum(seams * np.exp(-(side_ / .013) ** 2) * (1 - ss(.56, .64, z)), .03 * np.exp(-np.maximum(z - START - .008, 0) / .006)); c.v = path[0].copy()
    hang(c, steps, (c.flat[:, 2] > .752) | end, rest, path, legs=True, last=True, **kw); k = fall(np.hypot(c.flat[:, 0], (c.flat[:, 2] - crotch - .06) * .6), .025, .095); c.v, c.flat = lap(c.v, E, k, 30), lap(c.flat, E, k, 30)
    x, y, z = c.flat.T; k = fall(np.abs(x), .06, .15) * ss(crotch - .01, crotch + .07, z) * (1 - ss(.715, .750, z)); n = normals(c.v, quads2tris(c.v, c.q)); n = unit(lap(n, E, 1., 40)); c.v += n * ((lap(c.v, E, k * .9, 160) - c.v) * n).sum(1, keepdims=True); c = outlined(c, half, gap, crotch); c = piled(c, *stack) if stack else c; return ankled(c, boot) if boot else c      # straight in or out, so the pattern isn't pulled together; seat and lap are plain: no shape of what is under them
def outlined(c, half, gap, crotch, soft=.030):
    """when it has fallen: the outline of each leg, outside and inside, is moved to where the photo has it. Only the slow change down the leg, so every fold stays"""
    s = np.where(c.flat[:, 0] >= 0, 1., -1.); x, z = c.v[:, 0] * s, c.v[:, 2]; zs = np.arange(.0, .80, .01); at = lambda f, w: np.array([f(x[np.abs(z - q) < w]) if (np.abs(z - q) < w).sum() > 8 else np.nan for q in zs])
    def calm(y, soft=soft): ok = ~np.isnan(y); y = np.interp(zs, zs[ok], y[ok]); k = np.exp(-((zs[:, None] - zs) / soft) ** 2 / 2); return k @ y / k.sum(1)
    O, I = calm(at(lambda q: np.percentile(q, 99.5), .012)), calm(np.where(zs < crotch - .016, at(lambda q: max(np.percentile(q, .5), 0), .008), np.nan), .010); on = 1 - ss(.70, .76, z); o, i = np.interp(z, zs, O), np.interp(z, zs, I)
    wide, in0 = np.interp(z, zs, calm(np.interp(zs, *np.array(half).T))), np.interp(z, zs, calm(np.interp(zs, *np.array(gap).T), .012)); out = (wide - o) * on; foot = z[(np.abs(x) < .002) & (z > crotch - .05)].min(); in_ = (in0 - i) * (1 - ss(foot, foot + .008, z)); k = ss(0, 1, (x - i) / np.maximum(o - i, .02)); new = x + out * k + in_ * (1 - k); c.v[:, 0] = s * np.where((x > .0006) | (z < foot), np.maximum(new, .0006), x); return c
LOOSE = {**DENIM, "floor": GROUND, "rub": FALL["rub"], "bend": (26., 58.)}
def ankled(c, room, at=(.110, .030)):
    """a boot reaches up round the ankle, higher than the shoes the legs were draped over (`lasts`): no fold goes in closer to the middle of the ankle than `room`"""
    s = np.where(c.flat[:, 0] >= 0, 1., -1.); d = np.c_[c.v[:, 0] * s - at[0], c.v[:, 1] - at[1]]; q = np.maximum(np.linalg.norm(d, axis=1), 1e-6); z = c.v[:, 2]; m = np.maximum(room - q, 0) * (1 - ss(.135, .185, z)) * ss(.088, .104, z); E = edges_of(c.q); m = np.maximum(m, lap(m[:, None], E, 1., 3)[:, 0]); d = d / q[:, None] * m[:, None]; c.v[:, 0] += d[:, 0] * s; c.v[:, 1] += d[:, 1]; return c
def piled(c, at, out=.015, tilt=.030):
    """one large fold across the front of each shin, where cloth that is too long comes to rest on the cloth below: it hangs out over a sharp lower edge at the height `at` and rises to one side"""
    E = edges_of(c.q); s = np.where(c.flat[:, 0] >= 0, 1., -1.); n = normals(lap(c.v, E, 1., 25), quads2tris(c.v, c.q)); n = unit(n * [1, 1, 0]); z = c.v[:, 2]; u = np.clip((c.v[:, 0] - s * .140) / .115, -1, 1); e = at + tilt * u + .006 * np.sin(u * 5 + s); w = .25 + .75 * ss(.2, -.5, n[:, 1])
    up = ss(e - .009, e + .005, z) * (1 - ss(e + .010, e + .080, z)); under = ss(e - .055, e - .014, z) * (1 - ss(e - .010, e, z)); c.v += n * (w * (out * up - .006 * under))[:, None]; c.v[:, 2] -= w * out * .55 * up; c.v = lap(c.v, E, .5 * fall(np.abs(z - e), .02, .05), 2); return c
def middle(half, gap, z):
    """how far out the middle of a leg is, at each height"""
    q = np.linspace(.03, .76, 60); return np.interp(z, q, (np.interp(q, *np.array(half).T) + np.interp(q, *np.array(gap).T)) / 2)
def lapfront(c, crotch, top=(.815, .845)):
    """in front and behind the cloth hangs straight from its fullest place down to the thigh: hollows are filled, so nothing shows of what is under it. Only outwards, and first the plain front as one calm piece"""
    E = edges_of(c.q); T = quads2tris(c.v, c.q); n = normals(c.v, T); f = lap(ss(.25, .70, np.abs(n[:, 1]))[:, None], E, 1., 6)[:, 0]; z = c.v[:, 2]; n = unit(lap(n, E, 1., 60) * [1, 1, .3]); m = f * ss(crotch - .010, crotch + .055, z) * (1 - ss(*top, z))
    m = np.where(n[:, 1] > 0, f * ss(crotch - .020, crotch + .030, z) * (1 - ss(*top, z)), m)      # behind from further down: a seat in one calm piece
    for i in range(340): c.v += n * (m * np.maximum(((lap(c.v, E, 1., 3) - c.v) * n).sum(1), 0) * 1.6)[:, None]
    c.v += n * ((lap(c.v, E, m * .9, 60) - c.v) * n).sum(1, keepdims=True); x, y, z = c.v.T.copy(); w = .056; dy = 0 * y      # between the legs it goes nearly straight across, down to where they part: no pit under the seat or in the lap
    for f_, deep in ((y > .045, .001), (y < .010, .008)):
        e = f_ & (np.abs(np.abs(x) - w) < .011); q = np.arange(crotch, .80, .008); out = np.sign(y[e].mean() - .03); ye = np.array([np.median(y[e & (np.abs(z - h) < .012)]) for h in q]); u = np.minimum(np.abs(x) / w, 1); want = np.interp(z, q, ye) - out * deep * (1 - u ** 2) ** 2; dy += f_ * (u < 1) * ss(crotch - .004, crotch + np.where(y > .03, .020, .040), z) * (1 - ss(.74, .78, z)) * np.maximum((want - y) * out, 0) * out
    c.v[:, 1] += dy; k = fall(np.hypot(x, (z - crotch - .04) * .7), .035, .075) * (np.abs(y - .03) > .02) * (z > crotch) * np.where(y > .03, .4 * ss(crotch + .020, crotch + .045, z), 1); return smoothed(c, E, k)
def smoothed(c, E, k, turns=14): c.v = lap(c.v, E, k * .7, turns); return c
def fitted(c, crotch, top=(.735, .772), full=.137, leg=.110):
    """behind, after David's words on the first ones (2026-12-24: they hung down like a farmer's trousers): the cloth lies plainly over the seat, as school trousers do, and goes in to the leg where that begins. One calm surface from side to side: only the cut of the cloth, no shape of what is under it. The folds of the leg stay. full = how far back it reaches at the fullest, leg = where the leg begins"""
    E = edges_of(c.q); x, y, z = c.v.T.copy(); n = unit(lap(normals(c.v, quads2tris(c.v, c.q)), E, 1., 30)); b = ss(.05, .55, n[:, 1]); zs = np.arange(max(.44, z.min() + .012), .80, .01); at = np.array([np.median(y[(np.abs(z - q) < .009) & (np.abs(x) > .045) & (np.abs(x) < .095) & (y > .04)]) for q in zs]); g = np.exp(-((zs[:, None] - zs) / .012) ** 2 / 2); at = g @ at / g.sum(1)
    want = np.interp(zs, [crotch - .16, crotch - .035, crotch + .010, crotch + .045, .755, .80], [at[np.argmin(np.abs(zs - crotch + .16))], leg, leg + .008, full - .008, full, full]); want = g @ want / g.sum(1); on = ss(crotch - .16, crotch - .06, z) * (1 - ss(*top, z)); y = y + b * np.interp(z, zs, want - at) * on
    w = np.interp(z, zs, [np.abs(x[np.abs(z - q) < .010]).max() for q in zs]) + .002; Y = np.interp(z, zs, want); plain = .03 + (Y + .004 - .03) * (1 - np.clip(np.abs(x) / w, 0, 1) ** 2.7) ** (1 / 2.7); k = b * ss(crotch + .002, crotch + .045, z) * (1 - ss(*top, z)); c.v[:, 1] = y + (plain - y) * k * .92; return smoothed(c, E, k * .5, 6)
def undented(c, turns=26):
    """above the shoe the cloth may be pinched into a small, pointed dent, that looks like a hole: it is filled from its bottom, the folds round it stay"""
    E = edges_of(c.q); z = c.v[:, 2]; n = unit(lap(normals(c.v, quads2tris(c.v, c.q)), E, 1., 12)); m = ss(.100, .125, z) * (1 - ss(.186, .206, z)); far = ((lap(c.v, E, 1., 10) - c.v) * n).sum(1); k = lap(ss(.0022, .0050, far)[:, None], E, 1., 3)[:, 0]; k = np.clip(k * 3, 0, 1)
    for i in range(turns): c.v += n * (m * k * np.maximum(((lap(c.v, E, 1., 2) - c.v) * n).sum(1), 0) * 1.5)[:, None]
    return c
def creased(c, half, gap, folds):
    """soft folds where trousers that are worn bend: across the knee, down from the hip, behind the knee. Each is (leg, from, to, how far out, how broad): leg 1 = the left one, -1 = the right one, a place = metres round the leg from the middle of its front (outwards) and the height. The upper side of a fold is long, the lower one short with a hollow under it, as when cloth hangs over itself"""
    hs, C = tailor.legline(); s = np.where(c.flat[:, 0] >= 0, 1., -1.); z = c.v[:, 2]; E = edges_of(c.q); L = lap(c.v, E, 1., 20); n = unit(lap(normals(c.v, quads2tris(c.v, c.q)), E, 1., 20) * [1, 1, 0]); dx, dy = L[:, 0] * s - middle(half, gap, z), L[:, 1] - np.interp(z, hs, C[:, 1]); arc = np.arctan2(dx, -dy) * .095; out = 0 * z
    for leg, p, q, high_, w in folds:
        p, q = np.array(p, float), np.array(q, float); g = q - p; l = np.linalg.norm(g); g = g / l; m = np.array([-g[1], g[0]]); m = m * np.sign(m[1] + 1e-9)
        for turn in (-.095 * 2 * np.pi, 0, .095 * 2 * np.pi):
            v = np.c_[arc + turn, z] - p; t = v @ g / l; d = v @ m + .10 * l * (.25 - (np.clip(t, -.2, 1.2) - .5) ** 2); env = ss(-.12, .30, t) * (1 - ss(.62, 1.12, t)); up = np.exp(-(np.maximum(d, 0) / (1.7 * w)) ** 2 - (np.minimum(d, 0) / (.75 * w)) ** 2); out += (s == leg) * env * high_ * (up - .45 * np.exp(-((d + 1.7 * w) / w) ** 2))
    c.v += n * out[:, None]; c.v[:, 2] -= .35 * np.maximum(out, 0); return c
CROTCH = dict(flarepant=.664, straight=.662, carpenter=.660, wide=.660, flare=.664, chino=.664, linen=.656, pleated=.660, suit=.664, palazzo=.658, track=.660, widejog=.654, jog=.656, cargo=.660, para=.654, crop=.664, shorts=.660)      # where the legs part (the body parts at .69). Not lower: David 2026-12-24, on the backs: no farmer's trousers
def worn(n, half, gap, folds=(), **kw):
    """trousers that reach the floor, as David wants all of them (2026-12-24): cut a little too long, so that the hem hangs down beside the shoe and goes up over it in an arch (slouch), straight from the waist to the thigh, and creased where a leg bends. n = its name in CROTCH, half and gap as in slouch, the gap from the hem up to where the legs meet"""
    crotch = CROTCH[n]; gap = (*gap, (crotch, .0)); c = fitted(undented(lapfront(slouch(half, gap, crotch, **{**LOOSE, "front": .014, **kw}), crotch, (.735, .772))), crotch); x, y, z = c.v.T; c = smoothed(c, edges_of(c.q), fall(np.abs(x), .045, .085) * ss(crotch - .150, crotch - .085, z) * (1 - ss(crotch - .012, crotch + .010, z)) * (y > .035), 24); c.flat += (c.v - c.flat) * ss(.46, .64, c.v[:, 2])[:, None]; return creased(c, half, gap, folds)
def roomier(crotch, c, folds, top=(.735, .772)):
    """the same for trousers that end above the shoe or in a cuff: the legs part lower, the front and the seat hang straight, and the leg is creased where it bends"""
    crotch = CROTCH.get(crotch, crotch); x, z = c.flat[:, 0].copy(), c.v[:, 2].copy(); zc = z[np.abs(x) < .003].min(); drop = zc - crotch; inner = 1 - ss(0, .085, np.abs(x)); by = drop * inner * np.where(z > zc, 1 - ss(0, 1, (z - zc) / (top[0] + .065 - zc)), 1 - ss(0, 1, (zc - z) / .24)); c.v[:, 2] -= by; c.flat[:, 2] -= by
    c = fitted(lapfront(c, crotch, top), crotch, top); s = np.where(x >= 0, 1., -1.); X = c.v[:, 0] * s; hs = [q for q in np.arange(.10, .77, .06) if (np.abs(c.v[:, 2] - q) < .012).any()]; at = lambda f: [(q, f(X[np.abs(c.v[:, 2] - q) < .012])) for q in hs]
    c.flat += (c.v - c.flat) * ss(.46, .64, c.v[:, 2])[:, None]; return creased(c, at(np.max), at(np.min), folds)
def plumb(c, hip=.705, more=.007, end=.128):
    """the side of the leg hangs in one straight line from the hip and stands out nowhere beyond it (David 2026-12-30, on the joggers: the leg was wider than the trousers above it). more = how much further out the line is at the bottom. Only what is outside the line moves in, most at the side and nothing at the inside of the leg"""
    s = np.where(c.flat[:, 0] >= 0, 1., -1.); x, z = c.v[:, 0] * s, c.v[:, 2]; zs = np.arange(end, .80, .01); O, I = (np.array([np.percentile(x[np.abs(z - q) < .012], f) for q in zs]) for f in (99.5, .5)); k = np.exp(-((zs[:, None] - zs) / .025) ** 2 / 2); k /= k.sum(1, keepdims=True); O, I = k @ O, k @ I
    line = np.interp(hip, zs, O) + more * np.clip((hip - zs) / (hip - end), 0, 1); by = np.maximum(O - line, 0) * (1 - ss(hip - .02, hip + .02, zs)); t = np.clip((x - np.interp(z, zs, I)) / np.interp(z, zs, O - I), 0, 1.1); m = np.interp(z, zs, by) * ss(end + .008, end + .034, z) * t ** 1.5
    c.v[:, 0] -= s * m; c.flat[:, 0] -= s * m; z = c.v[:, 2]; return smoothed(c, edges_of(c.q), ss(end + .001, end + .008, z) * (1 - ss(end + .035, end + .065, z)), 45)      # and it rests on the cuff in a soft bend, without a sharp point
def other(folds, n):
    """the same kind of creases in other places: no two pairs bend alike"""
    r = np.random.default_rng(n); f = -1 if n % 2 else 1; return [(leg * f, (p[0] + r.uniform(-.012, .012), p[1] + (dz := r.uniform(-.024, .024))), (q[0] + r.uniform(-.018, .018), q[1] + dz + r.uniform(-.012, .012)), high_ * r.uniform(.85, 1.15), w) for leg, p, q, high_, w in folds]
WORN = [(1, (.115, .640), (.010, .560), .0050, .012), (1, (.120, .520), (.035, .470), .0045, .012), (1, (-.085, .455), (.045, .425), .0060, .012), (1, (.110, .385), (.000, .400), .0050, .011), (1, (-.080, .335), (.020, .300), .0045, .011),
        (-1, (.110, .610), (.020, .520), .0050, .012), (-1, (.115, .470), (-.010, .435), .0062, .012), (-1, (-.085, .500), (.000, .455), .0045, .011), (-1, (-.080, .390), (.030, .370), .0050, .011), (-1, (.110, .345), (.020, .305), .0045, .011),
        (1, (.150, .505), (.375, .448), .0056, .013), (1, (.250, .410), (.420, .425), .0040, .012), (-1, (.180, .438), (.410, .474), .0058, .013), (-1, (.140, .392), (.300, .418), .0040, .012)]
# no two pairs crease alike: the flared ones are close at the knee and break there, pressed cloth lies in few, long folds, and thick corduroy in round ones
KNEES = [(1, (.125, .655), (.040, .612), .0042, .012), (1, (-.085, .502), (.020, .456), .0052, .011), (1, (.120, .496), (.034, .450), .0050, .011), (1, (-.085, .428), (.012, .420), .0050, .011), (1, (.115, .398), (.020, .422), .0045, .011),
         (-1, (.120, .640), (.030, .585), .0045, .012), (-1, (.115, .522), (.010, .468), .0056, .012), (-1, (-.085, .472), (.030, .440), .0056, .011), (-1, (.110, .432), (.000, .404), .0046, .011),
         (1, (.170, .440), (.410, .478), .0056, .012), (1, (.150, .400), (.300, .420), .0040, .011), (-1, (.145, .496), (.370, .444), .0056, .012), (-1, (.255, .408), (.430, .418), .0038, .011)]
LONG = [(1, (.125, .575), (-.035, .480), .0056, .016), (1, (-.085, .405), (.065, .350), .0060, .015), (-1, (.125, .505), (-.045, .420), .0062, .016), (-1, (-.085, .560), (.030, .505), .0042, .015), (-1, (.115, .372), (-.005, .328), .0050, .014), (1, (.150, .505), (.390, .430), .0058, .016), (-1, (.170, .428), (.400, .486), .0054, .016)]
ROUND = [(1, (.120, .612), (-.005, .535), .0056, .015), (1, (-.085, .478), (.055, .430), .0064, .015), (1, (.115, .398), (.005, .372), .0056, .014), (-1, (.120, .572), (.020, .505), .0056, .015), (-1, (-.085, .424), (.065, .458), .0064, .015), (-1, (.110, .386), (-.012, .345), .0056, .014),
         (1, (.155, .490), (.390, .436), .0060, .015), (1, (.230, .372), (.400, .392), .0040, .014), (-1, (.165, .426), (.400, .468), .0062, .015)]
LOW_ONLY = lambda folds: [q for q in folds if min(q[1][1], q[2][1]) < .44 or abs(q[1][0]) < .09]      # beside a cargo pocket the cloth is held flat
def calmer(folds):
    """for a tidy hem: the creases from the knee down are half as deep, so that the leg hangs straight down to the shoe"""
    return [(leg, p, q, high_ * (.45 + .55 * ss(.36, .47, min(p[1], q[1]))), w) for leg, p, q, high_, w in folds]
EASY = dict(low=.015, arch=.075, brk=.05)      # the wide ones keep their slack, but less of it: the hem hangs beside the shoe without lying on the ground in waves, and less cloth is folded over the laces
CUTS = {
    "wide": lambda: worn("wide", ((.03, .224), (.15, .218), (.30, .208), (.45, .198), (.58, .180), (.69, .160), (.76, .149)), ((.03, .018), (.15, .015), (.30, .011), (.45, .006), (.60, .005)), calmer(other(WORN, 5)), **EASY, slack=-.004, seams=.005),      # 4: straight from the hip to the shoe, with a soft break on it
    # David's three photos, each measured on its own (2026-12-24): from the waistband to the floor they are cut quite differently
    "baggy": lambda: slouch(((.03, .268), (.15, .256), (.30, .238), (.45, .219), (.58, .199), (.69, .168), (.76, .146)), ((.03, .020), (.15, .018), (.30, .014), (.45, .006), (.53, .001), (.575, .0)), .575, brk=.28, slack=-.018, **LOOSE),      # 1: a straight line from a narrow waist out to the widest hem, the legs part high
    "ripbaggy": lambda: slouch(((.03, .226), (.12, .242), (.20, .264), (.34, .257), (.45, .245), (.58, .222), (.69, .186), (.76, .150)), ((.03, .028), (.12, .022), (.20, .014), (.34, .024), (.45, .018), (.51, .003), (.55, .0)), .550, brk=.30, slack=-.016, stack=(.175,), **LOOSE),      # 2: round legs that stand apart, a little too long, so that they pile up in one large fold above a narrow hem
    "leopard": lambda: slouch(((.03, .226), (.16, .242), (.33, .248), (.50, .232), (.62, .202), (.69, .172), (.76, .146)), ((.03, .017), (.20, .012), (.35, .007), (.46, .001), (.505, .0)), .505, brk=.20, slack=-.024, boot=.047, **{**LOOSE, "bend": (40., 90.)}),      # 3: the longest seat, round and smooth, drawn in a little at the hem
    "flare": lambda: worn("flare", ((.03, .238), (.12, .225), (.22, .199), (.34, .173), (.45, .165), (.58, .166), (.69, .159), (.76, .148)), ((.03, .012), (.15, .018), (.30, .027), (.45, .021), (.60, .005)), calmer(other(KNEES, 7)), **EASY, slack=-.002, seams=.005, bend=(30., 66.)),      # 5: close over the thigh and the knee, wide from the knee down
    "flarepant": lambda: worn("flarepant", ((.03, .226), (.12, .214), (.22, .194), (.34, .174), (.45, .167), (.58, .167), (.69, .159), (.76, .148)), ((.03, .016), (.15, .020), (.30, .026), (.45, .020), (.60, .005)), calmer(other(KNEES, 19)), tidy=(.076, .015), slack=-.012, seams=.004, bend=(30., 66.)),      # 25: the same line as 5 in cloth, a clean hem
    "chino": lambda: worn("chino", ((.03, .179), (.12, .182), (.22, .181), (.34, .177), (.45, .173), (.58, .170), (.69, .159), (.76, .149)), ((.03, .045), (.15, .039), (.30, .028), (.45, .015), (.60, .005)), calmer(other(LONG, 11)), tidy=(.082, .022), slack=-.010, seams=.005, bend=(30., 68.)),      # 13: calm and slim, a few folds above the shoe
    "cargo": lambda: roomier("cargo", tailor.trousers(width=(.090, .088, .080), start=.128, cuff=.047, gather=1., long=.058, crook=(.050, .030), thigh=.70, full=.08, seams=.03, patch=(.468, .602, .050), **{**WASHED, "bend": (30., 68.)}), LOW_ONLY(other(WORN, 21))),             # roomy, cut long, so that it falls in folds over the knee and the ankle, where a cord draws it in
    "linen": lambda: worn("linen", ((.03, .222), (.15, .218), (.30, .212), (.45, .204), (.58, .184), (.69, .161), (.76, .149)), ((.03, .017), (.15, .014), (.30, .010), (.45, .005), (.60, .005)), calmer(other(ROUND, 13)), **EASY, slack=-.002, seams=.004, bend=(36., 84.), thick=.0034),      # 20: light and airy
    "para": lambda: roomier("para", tailor.trousers(width=(.094, .098, .088), start=.128, cuff=.046, gather=1., long=.072, crook=(.060, .040), thigh=.70, full=.12, seams=.03, patch=(.468, .602, .050), **CHUTE), LOW_ONLY(other(KNEES, 22))),                                   # parachute trousers: a lot of thin cloth, drawn in at the ankle
    # added for David's sheet of twenty trousers (2026-12-24); his numbers. They end on the shoe with hardly a break, as on the sheet
    "straight": lambda: worn("straight", ((.03, .184), (.12, .187), (.22, .186), (.34, .181), (.45, .177), (.58, .172), (.69, .160), (.76, .149)), ((.03, .042), (.15, .036), (.30, .026), (.45, .013), (.60, .005)), calmer(WORN), tidy=(.082, .024), slack=-.008, seams=.005),      # 1, 3, 10: a plain straight leg down to the shoe
    "carpenter": lambda: worn("carpenter", ((.03, .192), (.12, .194), (.22, .193), (.34, .190), (.45, .187), (.58, .178), (.69, .161), (.76, .149)), ((.03, .036), (.15, .030), (.30, .019), (.45, .009), (.60, .005)), calmer(other(ROUND, 3)), tidy=(.082, .022), slack=-.008, seams=.005, bend=(34., 80.)),      # 2: work jeans, stiffer, with a double knee
    "pleated": lambda: worn("pleated", ((.03, .186), (.12, .190), (.22, .191), (.34, .190), (.45, .190), (.58, .182), (.69, .162), (.76, .149)), ((.03, .040), (.15, .032), (.30, .021), (.45, .010), (.60, .005)), calmer(other(ROUND, 2)), tidy=(.082, .022), slack=-.008, seams=.005, bend=(36., 84.)),      # 7, 9: full over the thigh and narrower towards the shoe
    "suit": lambda: worn("suit", ((.03, .180), (.12, .181), (.22, .180), (.34, .176), (.45, .173), (.58, .171), (.69, .159), (.76, .149)), ((.03, .044), (.15, .040), (.30, .030), (.45, .017), (.60, .005)), calmer(other(LONG, 4)), tidy=(.082, .022), slack=-.012, seams=.004, bend=(18., 40.)),      # 11, 12: calm and pressed
    "palazzo": lambda: worn("palazzo", ((.03, .244), (.15, .238), (.30, .228), (.45, .216), (.58, .187), (.69, .162), (.76, .149)), ((.03, .015), (.15, .013), (.30, .010), (.45, .005), (.60, .005)), calmer(other(LONG, 9)), tidy=(.070, .012), slack=-.014, seams=.003, bend=(34., 80.)),      # 14: very wide from the hip, soft folds from the pleats down
    "crop": lambda: roomier("crop", tailor.trousers(width=(.082, .074, .070), long=-.002, crook=(.018, .004), lift=.0, hem=.184, start=.184, thigh=.70, seams=.005, **CRISP), other(LONG, 15)),              # 15: slim, ends above the ankle
    "track": lambda: worn("track", ((.03, .190), (.12, .193), (.22, .192), (.34, .188), (.45, .184), (.58, .175), (.69, .160), (.76, .149)), ((.03, .038), (.15, .031), (.30, .021), (.45, .011), (.60, .005)), calmer(other(WORN, 8)), tidy=(.082, .022), slack=-.006, seams=.004, bend=(40., 92.)),      # 16: smooth and light, straight to the shoe
    "leggings": lambda: tailor.trousers(width=(.030, .030, .030), lift=.0, ease=.010, hem=.140, start=.140, close=True),                                   # 18: close to the leg, plain at the top
    "widejog": lambda: worn("widejog", ((.03, .214), (.15, .213), (.30, .211), (.45, .209), (.58, .189), (.69, .162), (.76, .149)), ((.03, .022), (.15, .018), (.30, .012), (.45, .006), (.60, .005)), calmer(other(ROUND, 6)), **EASY, slack=-.002, seams=.005, bend=(22., 50.)),      # 19: thick and soft, wide to the floor
    "jog": lambda: plumb(roomier("jog", tailor.trousers(width=(.086, .082, .074), start=.128, cuff=.045, long=.022, crook=(.014, .008), thigh=.70, seams=.004, **{**FLEECE, "bend": (30., 68.)}), calmer(other(ROUND, 17)))),        # 17, and the sport and pyjama trousers: soft cloth that hangs down (David 2026-12-27: fewer folds), only a little longer than the leg, so that it rests on the cuff
    "shorts": lambda: roomier("shorts", tailor.trousers(width=(.082, .096, .100), long=.0, crook=(.0, .0), lift=.0, hem=.478, start=.478, thigh=.74, kneel=.3, seams=.004, **CRISP), [(1, (.130, .655), (.015, .570), .0030, .016), (-1, (.125, .610), (.005, .550), .0034, .016), (1, (.180, .555), (.340, .600), .0028, .017), (-1, (.170, .600), (.350, .548), .0030, .017)]),      # to the knee
}

DEEP = {"leggings": 1., "crop": .8, "shorts": .8, **dict.fromkeys(("wide", "flare", "linen", "widejog", "hw-wide", "hw-flare", "hw-cord", "hw-pleat", "hw-soft", "hw-rib"), .4)}      # how much of the depth of its folds a pair keeps, the others FOLDS
FOLDS = .5
BROAD = dict(jeans=170, jog=150, cargo=150, para=150)      # cloth that is gathered at the ankle lies in larger folds: how many turns of the brush it takes to find the calm shape under them
def shallower(c, n):
    """the bends of the lower leg are less deep (David 2026-12-27: they went too deep, more than is natural, but not all of them are to go). Every fold stays where it lies: what stands out over the calm shape of the leg, or goes in under it, does so by DEEP of what it did. The hem keeps its line"""
    k, far = DEEP.get(n, FOLDS), BROAD.get(n, 70)
    if k == 1: return c
    E = edges_of(c.q); v = c.v; a = lap(v, E, 1., far); calm = 2 * a - lap(a, E, 1., far); n = unit(lap(normals(v, quads2tris(v, c.q)), E, 1., 40)); L = np.concatenate([v[c.rim(LEGSIDE(s))[0]] for s in (1, -1)])
    m = ss(.004, .040, cKDTree(L).query(v)[0]) * (1 - ss(.46, .60, v[:, 2])); d = calm - v; c.v = v + (1 - k) * m[:, None] * (n * (d * n).sum(1, keepdims=True) + .5 * (d - n * (d * n).sum(1, keepdims=True))); return c
def shell(n):
    """a garment from the cache, with the waist where every top expects it"""
    c = shallower(Shell(n if n == "jog" else "tr-" + n), n); c.cut(c.v[:, 2] < .866); c.v = waisted(c.v); return c

def own(p, part=(.56, .66)):
    """each leg goes with its own bone: a fold on the inside of a wide leg lies as near to the other leg, and would be pulled along by it in a step"""
    F, a = p["flat"], p.get("at", p["V"]).copy(); s = np.where(F[:, 0] >= 0, 1., -1.); a[:, 0] = np.maximum(a[:, 0] * s, .045 * (1 - ss(*part, F[:, 2]))) * s; return p | dict(at=a)

def between(W, F, crotch):
    """trousers that part low (slouch): the cloth over the place where the legs part goes evenly over from one leg to the other in a step. F = where each point lies on the garment as it is cut"""
    from rig import IX
    W = W.copy(); z = F[:, 2]; m = ss(crotch - .045, crotch + .020, z) * (1 - ss(.74, .80, z)); k = .5 + .5 * np.sin(np.pi / 2 * np.clip(F[:, 0] / (.012 + .070 * ss(crotch - .045, crotch + .050, z)), -1, 1))
    for a in ("leg", "shin"): L, R = IX[a + "L"], IX[a + "R"]; t = W[:, L] + W[:, R]; W[:, L] += m * (t * k - W[:, L]); W[:, R] += m * (t * (1 - k) - W[:, R])
    return W

def hemin(p, L, deep=.024):
    """the inside of a plain hem"""
    return lining(p, np.asarray(L), deep)
def raised(p, to=.892):
    """the upper edge of trousers or a skirt goes on up to where the jeans end, so that no gap shows under a short top, not even with lifted arms. It is hidden under every top. Pieces that reach as high already stay as they are"""
    from clothes import waistr; V, T = p["V"], p["T"]; n = len(V); e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); key = np.sort(e, 1) @ [n, 1]; u, c = np.unique(key, return_counts=True); e = e[np.isin(key, u[c == 1])]      # open edges
    top = V[e, 2].max(initial=0); d = V[e[:, 1]] - V[e[:, 0]]; e = e[(V[e][:, :, 2] > top - .035).all(1) & (np.hypot(d[:, 0], d[:, 1]) > np.abs(d[:, 2]))]
    if top < .75 or V[e, 2].min() > .8745: return p      # tights that end under a skirt, and what is high enough
    # the jeans that a skirt's waist was measured on have a gap at the very top, and a few points of the skirt fell through it to the other side: they go back over the points below them
    free = V[:, 2] > .850
    if free.any() and top < .875: q = lap(V, edges_of(T), free * 1., 400)[:, :2] - AXIS; b = np.arctan2(q[:, 0], -q[:, 1]); q = V[:, :2] - AXIS; a = np.arctan2(q[:, 0], -q[:, 1]); lost = free & ((np.hypot(*q.T) < .081) | (np.abs(np.angle(np.exp(1j * (a - b)))) > .30)); V = V.copy(); V[lost, :2] = AXIS + (np.c_[np.sin(b), -np.cos(b)] * waistr(b, np.minimum(V[:, 2], .860))[:, None])[lost]; p = p | dict(V=V)
    ring = np.unique(e); at = np.full(n, -1); at[ring] = np.arange(len(ring)); x, y, z = V[ring].T; a, r = np.arctan2(x - AXIS[0], AXIS[1] - y), np.hypot(x - AXIS[0], y - AXIS[1]); off = r - waistr(a, np.minimum(z, .860)); k, m = 2, len(ring); more = []
    for i in range(1, k + 1): h = z + (np.maximum(z, to) - z) * i / k; R = waistr(a, np.minimum(h, .860)) + off; more.append(np.c_[AXIS[0] + np.sin(a) * R, AXIS[1] - np.cos(a) * R, h])
    more = np.concatenate(more); low = lambda i, q: q if i == 0 else n + (i - 1) * m + at[q]; new = np.concatenate([np.r_[np.c_[low(i, e[:, 1]), low(i, e[:, 0]), low(i + 1, e[:, 0])], np.c_[low(i, e[:, 1]), low(i + 1, e[:, 0]), low(i + 1, e[:, 1])]] for i in range(k)])
    out = {q: np.concatenate([x, np.tile(x[ring], (k,) + (1,) * (x.ndim - 1))]) if isinstance(x, np.ndarray) and q != "T" and len(x) == n else x for q, x in p.items()}; out["V"] = np.concatenate([V, more])
    for q in ("at", "flat"):
        if q in p: out[q][n:] += more - np.tile(V[ring], (k, 1))
    if "parts" in p: j, K = p["parts"][0][2] // 3, len(new) * 3; out["parts"] = [[p["parts"][0][0], 0, p["parts"][0][2] + K]] + [[q, b + K, c] for q, b, c in p["parts"][1:]]      # it belongs to the first part: the skirt, not its tights
    else: j = len(T) - p.get("thin", 0)
    out["T"] = np.concatenate([T[:j], new, T[j:]]); return out

def hemmed(c, deep=.022, part=(.56, .66)):
    """a plain sewn hem at the end of each leg: the cloth turns in, and its edge reads as one clean line"""
    p = own(c.p(), part); out = [p]
    for s in (1, -1):
        out.append(hemin(p, c.rim(LEGSIDE(s))[0], deep))
    return out

HIGHSEAT, LOWSEAT = (.078, .789, 1.), (.077, .768, .95)      # the pockets behind: the middle of the upper edge, and their size. The same numbers as SEATS in shade.ts, which draws the stitches
def onseat(sh, U, s, at):
    """points on the cloth behind: U = places on a pocket (out from its middle, up from its upper edge), which leans with the yoke"""
    cx, zt, k = at; u, v = U.T * k; X, Z = cx + u * .985 - v * .172, zt + u * .172 + v * .985; P, N, ok = Rays((sh["V"], sh["T"])).hit(np.c_[s * X, 0 * X + .6, Z], np.tile([0, -1., 0], (len(X), 1))); return P, N
def seat_pocket(sh, s, at=LOWSEAT, lift=.0036):
    """a patch pocket behind, sewn on: five-sided, broader above, of cloth that is folded in at its edges, so it is thick there and throws a shadow. Its upper edge is hemmed and stands a little open. Rows of points from the outline inwards, so that the edge is one clean line"""
    w = lambda v: .0455 + .055 * v; a, b = -.096 + .40 * .0402, -.0960; o = [(-w(0), 0)] + [(-w(v), v) for v in np.linspace(0, a, 18)[1:]] + [(x, b + abs(x) * .40) for x in np.linspace(-w(a), w(a), 25)[1:-1]] + [(w(v), v) for v in np.linspace(a, 0, 18)[:-1]] + [(w(0), 0)] + [(x, 0) for x in np.linspace(w(0), -w(0), 27)[1:-1]]; o = np.array(o); n = len(o); q = o.copy()
    for _ in range(2): q[1:-1] = .25 * q[:-2] + .5 * q[1:-1] + .25 * q[2:]      # corners as cloth has them
    o = q; mid = np.array([0, -.043]); es = np.array([0, .0001, .0007, .0018, .0034, .0062, .0095, .0140, .0200, .0275, .0340]); hs_ = np.array([-.0016, .55, .86, 1., 1., .93, .86, .84, .84, .84, .84]); d = mid - o; l = np.linalg.norm(d, axis=1); U = np.stack([o + d / l[:, None] * np.minimum(e * 1.15, l * .93)[:, None] for e in es], 1).reshape(-1, 2)
    P0_, N = onseat(sh, U, s, at); k = len(es); E = edges_of(grid(n, k, True)); P = lap(P0_, E, 1., 8); N = unit(lap(N, E, 1., 14)); P = P + N * lap(np.maximum(((P0_ - P) * N).sum(1), 0)[:, None], E, 1., 2); h = np.tile(hs_, n); up = np.where(h > 0, h * (lift + .0016 * np.exp(U[:, 1] / .010) * np.clip(1 - (U[:, 0] / .046) ** 2, 0, 1)), h); V = P + N * up[:, None]
    T = grid(n, k, True); V = np.r_[V, [V[k - 1::k].mean(0)]]; T = np.r_[T, np.c_[np.arange(n) * k + k - 1, (np.arange(n) + 1) % n * k + k - 1, np.full(n, n * k)]]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = np.where(f[:, 1:2] * np.sign(f[:, 1].sum()) > -9, T if f[:, 1].sum() > 0 else T[:, ::-1], T); return piece(V, T, uv=np.tile([1., 0], (len(V), 1)))
def welt(sh, s, at=LOWSEAT, half=.043, h=.0052, lift=.0022):
    """a pocket cut into the seat of cloth trousers: two narrow lips that lie against each other, and a button under them"""
    us = np.linspace(-half, half, 34); out = []
    for lo, hi in ((.0003, h), (-h, -.0003)):
        vs = np.r_[lo, np.linspace(lo, hi, 7), hi]; g = np.r_[-.0010, np.sqrt(np.clip(1 - np.linspace(-1, 1, 7) ** 2 * .75, 0, 1)) * lift, -.0010]; uu, vv = np.meshgrid(us, vs, indexing="ij"); P, N = onseat(sh, np.c_[uu.ravel(), vv.ravel()], s, at); E = edges_of(grid(len(us), len(vs))); P = lap(P, E, 1., 4); N = unit(lap(N, E, 1., 8)); e = ss(0, .0016, half - np.abs(uu.ravel())); V = P + N * (np.tile(g, len(us)) * e - .0010 * (1 - e))[:, None]; T = grid(len(us), len(vs)); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); out.append(piece(V, T if f[:, 1].sum() > 0 else T[:, ::-1], uv=np.tile([1., 0], (len(V), 1))))
    P, N = onseat(sh, np.array([[0., -.0165]]), s, at); k = button(P[0], N[0], r=.0050, h=.0018, seg=18); k["c"] = np.zeros_like(k["c"]); k["ao"] = k["ao"] * .72; return glue(*out, k)      # a button in the colour of the cloth, a little darker
def back_pocket(sh, s, lift=.0026, over=False):
    """a patch pocket on the seat, sewn on: the same five-sided shape the denim draws its stitches round (shade.ts), raised from the cloth with a soft edge, so it throws a little shadow"""
    r = Rays((sh["V"], sh["T"])); g = .0020; xs = np.arange(.030, .114, g); zs = np.arange(.698, .788, g); X, Z = np.meshgrid(xs, zs, indexing="ij"); nu, nv = X.shape
    bx = np.abs(X - .071); e = np.minimum.reduce([np.interp(Z, [.71, .78], [.034, .040]) - bx, (Z - .703 - bx * .50) * .894, .784 - Z])
    o = np.c_[s * X.ravel(), np.full(nu * nv, .6), Z.ravel()]; P, N, ok = r.hit(o, np.tile([0, -1., 0], (nu * nv, 1))); E = edges_of(grid(nu, nv)); q = P; P = lap(P, E, 1., 8); N = unit(lap(N, E, 1., 12)); P = P + N * lap(np.maximum(((q - P) * N).sum(1), 0)[:, None], E, 1., 2) * over      # over = nowhere under the cloth
    e = e.ravel(); t = np.clip(e / .0030, 0, 1); V = P + N * (-.0008 + (lift + .0008) * np.sqrt(t * (2 - t)))[:, None]; T = grid(nu, nv); T = T[(e[T] > -1e-9).all(1) & ok[T].all(1)]
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if f[:, 1].sum() > 0 else T[:, ::-1]; u = np.unique(T); m = -np.ones(len(V), int); m[u] = np.arange(len(u))
    return piece(V[u], m[T], uv=np.c_[np.minimum(np.maximum(e[u], 0), .06) / .06, np.zeros(len(u))])
def pockets(sh, over=False): return [back_pocket(sh, s, over=over) for s in (1, -1)]
def behind(p, both=True): return [seat_pocket(p, s) for s in ((1, -1) if both else (-1,))]
def denimlegs(n, up=0, part=(.56, .66)):
    """jeans from a shell: the waist goes on up under the top, and the legs end in a hem (or are turned up)"""
    c = shell(n); p = own(c.p(), part); w = c.rim(lambda q: q[:, 2] > .78)[0]; legs_ = [c.rim(LEGSIDE(s))[0] for s in (1, -1)]
    D = np.stack([edgedist(c.v, quads2tris(c.v, c.q), l) for l in legs_], 1).min(1); p["uv"] = np.c_[np.minimum(D, .06) / .06, np.zeros(len(c.v))]
    out = [p, waistup(p, w), *behind(p)]; t = quads2tris(c.v, c.q)
    for l in legs_: out += [turnup(c.v, t, l, h=up)] if up else [hemin(p, l)]
    return glue(*out)
# where the mouth of a front pocket runs on the baggy ones: metres from it, more than 0 on the front of the trousers. u = metres round from the middle (atan(x, .025 - y) * .135, as in shade.ts), z = height. Low enough to be seen under a top
SCOOP = lambda u, z: (np.hypot((.215 - u) / .135, (.790 - z) / .122) - 1) * .126
SLANT = lambda u, z: -((u - .082) * .6101 + (z - .755) * .7923)
LOWSCOOP = lambda u, z: (np.hypot((.215 - u) / .125, (.800 - z) / .110) - 1) * .115      # on the jeans with an ordinary waist (LOWSCOOP in shade.ts)
STEEP = lambda u, z: -((u - .135) * .80 + (z - .770) * .60)      # on cloth trousers: a slanting mouth (STEEP in shade.ts)
def sewn(P, N, e, lift, nu, nv, ok, face):
    """a strip of cloth sewn on: e = metres from its free edge, which stands up `lift` and is round; it sinks into the cloth again 3 cm in"""
    E = edges_of(grid(nu, nv)); P = lap(P, E, 1., 8); N = unit(lap(N, E, 1., 12)); t = np.clip(e / .0026, 0, 1); V = P + N * (-.0008 + (lift + .0008) * np.sqrt(t * (2 - t)) * (1 - ss(.012, .032, e)))[:, None]
    T = grid(nu, nv); T = T[(e[T] > -1e-9).all(1) & ok[T].all(1)]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f @ face).sum() > 0 else T[:, ::-1]; u = np.unique(T); m = -np.ones(len(V), int); m[u] = np.arange(len(u))
    return piece(V[u], m[T], uv=np.c_[np.minimum(np.maximum(e[u], 0), .06) / .06, np.zeros(len(u))])
def front_pocket(sh, s, mouth, lift=.0032, low=.655, top=.7975):
    """the edge of the front beside a pocket's mouth"""
    r = Rays((sh["V"], sh["T"])); us, vs = np.arange(.060, .2090, .0018), np.arange(low, top, .0018); U, Z = (q.ravel() for q in np.meshgrid(us, vs, indexing="ij")); a = U / .135; d = np.c_[np.sin(a) * s, -np.cos(a), 0 * a]; P, N, ok = r.hit(np.c_[0 * a, 0 * a + .025, Z] + d * .5, -d); e = mouth(U, Z); return sewn(P, N, e, lift * (1 - ss(.192, .208, U)), len(us), len(vs), ok & (e < .034), np.array([.6 * s, -.8, 0]))
def fly(sh, lift=.0028, foot=.622, top=.7975):
    """the fly: a straight strip over the zip, down the middle of the front, that ends in a curve. Flat: it is only cloth on cloth"""
    r = Rays((sh["V"], sh["T"])); xs, zs = np.arange(0, .0361, .0018), np.arange(foot, top, .0024); X, Z = (q.ravel() for q in np.meshgrid(xs, zs, indexing="ij")); P, N, ok = r.hit(np.c_[X, 0 * X - .6, Z], np.tile([0, 1., 0], (len(X), 1))); return sewn(P, N, X, lift, len(xs), len(zs), ok & (Z > foot + .034 * (X / .036) ** 2), np.array([0, -1., 0]))
def onfoot(p):
    """the whole hem goes with the shin, the inside of it too: it lies beside the shoe and would follow the foot, and the two sides of the cloth would cross each other in a step"""
    a = p["at"].copy(); x = p["flat"][:, 0]; s = np.where(np.where(np.isnan(x), p["V"][:, 0], x) >= 0, 1., -1.); low = a[:, 2] < .30; a[low, 0] = np.maximum(a[low, 0] * s[low], .045) * s[low]; a[low, 2] = .20 + (a[low, 2] - .009) * .10 / .291; return p | dict(at=a)
def evenly(p, crotch):
    """the seat and the lap are plain: the shade that gathers over the place where the legs part is kept light there"""
    x, y, z = p["V"].T; w = fall(np.abs(x), .040, .085) * ss(crotch - .012, crotch + .020, z) * (1 - ss(crotch + .10, crotch + .15, z)) * ss(.30, .70, np.abs(p["N"][:, 1])) * ss(-.62, -.25, p["N"][:, 2]); ao = np.where((w > .01) & (p["ao"] == 1), 1 + np.where(y > .03, .90, .80) * w, p["ao"]); k = w * .75 * ((y > .03) & (p["N"][:, 1] > 0))
    return p | dict(ao=ao, N=unit(p["N"] * (1 - k)[:, None] + np.outer(k, [0, 1, .05])))
def baggy(n, crotch, mouth, printed=False, foot=.622):
    """jeans that hang down over the shoe (slouch), with the raised edges of their side pockets and the fly"""
    q = denimlegs(n, part=(crotch - .03, crotch + .05)); q = evenly(q, crotch) if n in CROTCH else q; top = .7975 if n in CROTCH else .775; p = onfoot(glue(q, *[front_pocket(q, s, mouth, top=top) for s in (1, -1)], *([] if printed else [fly(q, foot=foot, top=top)]))); return spread(p, len(shell(n).v), crotch) if printed else p
def hanging(n, foot=.690, back="welt", floor=True, deep=.022):
    """the same in another cloth: slanting side pockets, and a fly that ends at `foot` (0 = none). back = the pockets behind: "welt" = cut in, "patch" = sewn on, "one" = sewn on, only on the right, as on soft trousers, "" = none. PATCH and WELT in shade.ts draw them (`backOf` says which)"""
    crotch = CROTCH[n]; c = shell(n); w = c.rim(lambda q: q[:, 2] > .8)[0]; out = hemmed(c, deep, part=(crotch - .03, crotch + .05)); p = out[0] = evenly(out[0], crotch); return (onfoot if floor else dict)(glue(*out, waistup(p, w), *([welt(p, s, LOWSEAT) for s in (1, -1)] if back == "welt" else behind(p, back == "patch") if back else []), *[front_pocket(p, s, STEEP) for s in (1, -1)], *([fly(p, foot=foot)] if foot else [])))
def laid_flat(V, T, uv, turns=40):
    """a piece of cloth spread out on a table so that every triangle keeps its shape as nearly as it can (as rigid as possible: turn each triangle, then solve for the points, again and again). uv = where to begin"""
    from scipy.sparse import coo_matrix; from scipy.sparse.linalg import splu
    n = len(V); a, b, c = (V[T[:, i]] for i in range(3)); x = unit(b - a); y = unit(np.cross(np.cross(b - a, c - a), x)); P = np.stack([np.zeros((len(T), 2)), np.c_[((b - a) * x).sum(1), 0 * a[:, 0]], np.c_[((c - a) * x).sum(1), ((c - a) * y).sum(1)]], 1)
    I, J, W, D, K = [], [], [], [], []
    for i in range(3):
        j, k = (i + 1) % 3, (i + 2) % 3; p, q = P[:, i] - P[:, k], P[:, j] - P[:, k]; w = np.clip((p * q).sum(1) / np.maximum(np.abs(p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]), 1e-9), .05, 20) / 2; I.append(T[:, i]); J.append(T[:, j]); W.append(w); D.append(P[:, i] - P[:, j]); K.append(np.arange(len(T)))
    I, J, W, D, K = (np.concatenate(q) for q in (I, J, W, D, K)); L = coo_matrix((np.r_[W, W, -W, -W, [1e-6]], (np.r_[I, J, I, J, [0]], np.r_[I, J, J, I, [0]])), (n, n)).tocsc(); solve = splu(L).solve
    for _ in range(turns):
        E = (uv[I] - uv[J]) * W[:, None]; S = np.zeros((len(T), 2, 2)); np.add.at(S, K, E[:, :, None] * D[:, None, :]); A, _, B = np.linalg.svd(S); f = np.linalg.det(A @ B) < 0; A[f, :, 1] *= -1; R = (A @ B)[K]
        d = (R @ D[:, :, None])[:, :, 0] * W[:, None]; g = np.zeros((n, 2)); np.add.at(g, I, d); np.add.at(g, J, -d); uv = solve(g); uv = uv - uv.mean(0)
    return uv
def spread(p, n, crotch):
    """a print for baggy trousers lies on the cloth as it was before it was sewn: each half of the first n points is one piece, cut open down the middle and along the inside of the leg, and laid flat. uv = metres on the table, so the spots keep their size and shape over the seat and between the legs. What is sewn on goes along with the cloth under it"""
    V, T = p["V"], p["T"]; main = T[(T < n).all(1)]; rest_ = T[~(T < n).all(1)]; x, z = V[:, 0], V[:, 2]; hs, C = tailor.legline(); keep, uv, new, k = [], [], [], 0; mid = lambda q: np.interp(q, hs, C[:, 1]); g = V[main].mean(1); foot = V[:n][np.abs(x[:n]) < .003]; foot = foot[np.argmin(foot[:, 2])]
    for s in (1, -1):
        t = main[g[:, 0] * s > 0]; m = V[t].mean(1); y0 = lambda q: np.interp(q, [crotch - .12, crotch], [0, 1]) * (foot[1] - mid(q)) + mid(q); inner = x * s < np.interp(z, hs, C[:, 0]); front = m[:, 1] < y0(m[:, 2]); key = t * 3 + np.where(inner[t], np.where(front[:, None], 1, 2), 0); u, q = np.unique(key, return_inverse=True); q = q.reshape(-1, 3); v = u // 3; back = u % 3 == 2
        P = V[v]; cx = np.interp(P[:, 2], hs, C[:, 0]) * (1 - ss(crotch - .06, crotch + .08, P[:, 2])); a = np.arctan2(P[:, 0] * s - cx, -(P[:, 1] - y0(P[:, 2]))); a = np.where(back & (a < 0), a + 2 * np.pi, a); a = np.where((u % 3 == 1) & (a > np.pi), a - 2 * np.pi, a); R = np.interp(P[:, 2], [.1, crotch, .72], [.115, .115, .150]); start = np.c_[a * R * s, P[:, 2]]; f = laid_flat(P, q, start - start.mean(0))
        A = f - f.mean(0); B = start - start.mean(0); hip = P[:, 2] > crotch; U_, _, W_ = np.linalg.svd((B[hip] - B[hip].mean(0)).T @ (A[hip] - A[hip].mean(0))); f = A @ (U_ @ W_).T; f += [.5 - np.median(f[:, 0]), .03 - f[:, 1].min()]; keep.append(v); uv.append(f); new.append(q + k); k += len(v)
    P, uv = V[np.concatenate(keep)], np.concatenate(uv); own_ = np.repeat([1, -1], [len(q) for q in keep]); more = np.arange(n, len(V)); add = np.zeros((len(more), 2)); as_ = np.arange(len(V)); as_[more] = k + more - n
    for s in (1, -1):
        h = np.where(own_ == s)[0]; on = np.where((x[more] >= 0) == (s > 0))[0]; d, j = cKDTree(P[h]).query(V[more[on]], 10); j = h[j]; w = (np.exp(-(d / .010) ** 2) * (np.linalg.norm(uv[j] - uv[j[:, :1]], axis=2) < .05) + 1e-9 * (np.arange(10) == 0))[:, :, None]; w = w / w.sum(1, keepdims=True); a, b = (P[j] * w).sum(1), (uv[j] * w).sum(1); A, B = P[j] - a[:, None], uv[j] - b[:, None]; G = np.linalg.solve(A.transpose(0, 2, 1) @ (A * w) + 1e-7 * np.eye(3), A.transpose(0, 2, 1) @ (B * w)); add[on] = b + ((V[more[on]] - a)[:, None] @ G)[:, 0]      # a flat piece of the table through the nearest points
    order = np.r_[np.concatenate(keep), more]; assert (rest_ >= n).all() and uv.min() > 0 and uv.max() < 1; return {a: b[order] for a, b in p.items() if a != "T"} | dict(T=np.r_[np.concatenate(new), as_[rest_]], uv=np.r_[uv, add])

def plain(n):
    """trousers of another cloth than denim, with back pockets"""
    c = shell(n); w = c.rim(lambda q: q[:, 2] > .8)[0]; out = hemmed(c); return glue(*out, waistup(out[0], w), *pockets(out[0]))
def bot_linen(): return hanging("linen", foot=0, back="patch")
def onside(r, s, y, z, R=.092, flat=False):
    """the cloth on the outside of a leg: y = how far round it to go, as a length on a leg of the radius R. Met by rays towards the middle of the leg, so that something wide lies round it (flat = straight from the side, for a skirt): places and the way out from there"""
    if flat: P, N, _ = r.hit(np.c_[np.full(y.size, .5 * s), y.ravel(), z.ravel()], np.tile([-s, 0, 0.], (y.size, 1))); return P, N
    hs, C = tailor.legline(); y, z = y.ravel(), z.ravel(); m = np.c_[np.interp(z, hs, C[:, 0]) * s, np.interp(z, hs, C[:, 1])]; a = y / R; d = np.c_[np.cos(a) * s, np.sin(a), 0 * a]; o = np.c_[m, z] + d * .4; P, N, ok = r.hit(o, -d); far = ((P - np.c_[m, z]) * d).sum(1); ok = ok & (far > .03)
    if not ok.all(): j = np.where(ok)[0][cKDTree(np.c_[y, z][ok]).query(np.c_[y, z][~ok])[1]]; N[~ok] = N[j]; P[~ok] = np.c_[m, z][~ok] + d[~ok] * far[j][:, None]
    return P, N
def side_pocket(sh, s, z0=.468, z1=.602, y0=-.064, y1=.030, flap=.036, flat=False):
    """a cargo pocket on the outside of the thigh: a bag with steep sides and a pleat down its middle that lets it open, and over it a flap with cut corners and two buttons"""
    r = Rays((sh["V"], sh["T"])); near = np.r_[0, .0012, .0030, .0060]; out = []; m = (y0 + y1) / 2
    for kind, a, b, lift, wide in (("bag", z0, z1 - .004, .0075, 0.), ("flap", z1 - flap, z1 + .004, .0115, .0030)):
        w = (y1 - y0) / 2 + wide; us = np.r_[-w + near, np.linspace(-w + .010, w - .010, 26), w - near[::-1]]; vs = np.r_[a + near, np.linspace(a + .010, b - .008, 24 if kind == "bag" else 8), b - near[::-1]]; nu, nv = len(us), len(vs); u, v = np.meshgrid(us, vs, indexing="ij"); E = edges_of(grid(nu, nv))
        if kind == "flap": cut = .012 * np.clip((np.abs(u) - (w - .014)) / .014, 0, 1); v = np.maximum(v, a + cut + (v - a) * (1 - cut / (b - a)))
        P, N = onside(r, s, m + u, v, flat=flat); q = lap(P, E, 1., 60); N = unit(lap(N, E, 1., 60)); P = q + N * np.percentile(((P - q) * N).sum(1), 85); e = np.minimum(np.minimum(u + w, w - u), np.minimum(v - a, b - v) if kind == "bag" else np.where(v > b - .02, b - v, v - a - (cut if kind == "flap" else 0))).ravel(); e = np.maximum(e, 0)
        up = -.0012 + (lift + .0012) * np.minimum(ss(-.0002, .0030, e) + 0, 1); U = u.ravel()
        if kind == "bag": up = up - .0045 * ss(.0085, .0060, np.abs(np.abs(U) - .011) + .0040) * ss(0, .006, e)      # the pleat: two folds beside the middle
        else: up = up - (1 - ss(b - .010, b - .001, v.ravel())) * 0
        V = P + N * up[:, None]; T = grid(nu, nv); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f[:, 0] * s).sum() > 0 else T[:, ::-1]; q = piece(V, T, uv=np.c_[np.minimum(e, .06) / .06, np.zeros(len(V))], ao=1.)
        if kind == "bag": q["ao"] = np.where(v.ravel() > z1 - flap - .004, -.60, 1.)        # under the flap
        out.append(q)
        if kind == "flap":
            for x in (-.030, .030): k = np.argmin(np.hypot(U - x, v.ravel() - (a + .012))); out.append(button(V[k], N[k], r=.0052, h=.0018, seg=18))
    return glue(*out)
def toggle(P, s):
    """the cord of a tunnel at the ankle: a loop that hangs out on the outer side and a round stopper on it"""
    k = np.argmax(P[:, 0] * s - P[:, 1] * .4); a = P[k]; d = unit((a - P.mean(0)) * [1, 1, 0]); t = np.cross(d, [0, 0, 1.]); u = np.linspace(0, 1, 26); L = .052
    loop = a + d * (.0068 + .004 * np.sin(np.pi * u))[:, None] + t * (.0085 * np.sin(2 * np.pi * u) * np.sin(np.pi * u) ** .5)[:, None] + np.array([0, 0, -1.]) * (L * np.sin(np.pi * u) + .012)[:, None]; q = tube(loop, .0016, seg=6, c=1.)
    h = np.linspace(0, .013, 6); st = tube(a + d * .0085 + np.array([0, 0, -1.]) * (.026 + h)[:, None], np.array([.0040, .0052, .0056, .0056, .0052, .0040]), seg=12, c=1.); return glue(q, st)
def drawn(n, room=.0):
    """trousers that are drawn in with a cord at the ankle, with a cargo pocket on each thigh and pockets behind"""
    c = shell(n); crotch = CROTCH[n]; p = evenly(own(c.p(), (crotch - .03, crotch + .05)), crotch); w = c.rim(lambda q: q[:, 2] > .8)[0]; rims = [c.v[c.rim(LEGSIDE(s))[0]] for s in (1, -1)]
    return glue(p, waistup(p, w), *[side_pocket(p, s) for s in (1, -1)], *behind(p), *[front_pocket(p, s, STEEP) for s in (1, -1)], *[band(r, [0, 0, 1], .026, out=.0005 + room, tight=.97, n=84, ribs=56, prof=CUFF) for r in rims], *[toggle(around(r, 72, 8), s) for r, s in zip(rims, (1, -1))])
def joggers():
    """soft trousers with a cuff at the ankle, slanting side pockets and two behind"""
    c = shell("jog"); crotch = CROTCH["jog"]; p = evenly(own(c.p(), (crotch - .03, crotch + .05)), crotch); w = c.rim(lambda q: q[:, 2] > .8)[0]
    return glue(p, waistup(p, w), *behind(p), *[front_pocket(p, s, STEEP) for s in (1, -1)], *[band(c.v[c.rim(LEGSIDE(s))[0]], [0, 0, 1], .034, out=-.001, tight=.93, n=60, prof=CUFF) for s in (1, -1)])
def shorts(): return hanging("shorts", floor=False, back="patch")
def bot_para(): return drawn("para")
def bot_cargo(): return drawn("cargo")
def loop(sh, s, y=-.004, z0=.520, z1=.622, w=.0125, t=.0030):
    """a hammer loop on the side of the thigh: a doubled strip of denim, sewn on at both ends, that stands a little off the leg between them"""
    r = Rays((sh["V"], sh["T"])); z = np.linspace(z1, z0, 26); k = np.linspace(0, 1, 26); P, N = onside(r, s, np.full(26, y), z); N = unit(lap(N, np.c_[np.arange(25), np.arange(1, 26)], 1., 30)); lift = .0006 + .0125 * np.sin(np.pi * np.clip((k - .08) / .84, 0, 1)) ** .8; sd = unit(np.cross(N, np.gradient(P, axis=0)))
    ring = [(-w, 0), (-w * .96, t * .8), (-w * .80, t), (0, t * 1.05), (w * .80, t), (w * .96, t * .8), (w, 0), (w * .8, -.0004), (-w * .8, -.0004)]; V = np.stack([P + sd * a + N * (lift + b)[:, None] for a, b in ring], 1).reshape(-1, 3); T = grid(26, len(ring), False); n = len(ring); i = np.arange(25); T = np.r_[T, np.c_[i * n + n - 1, (i + 1) * n + n - 1, (i + 1) * n], np.c_[i * n + n - 1, (i + 1) * n, i * n]]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); o = (P + N * lift[:, None])[np.minimum(T[:, 0] // n, 25)]; T = T if (f * (V[T].mean(1) - o)).sum() > 0 else T[:, ::-1]
    return piece(V, T, uv=np.ones((len(V), 2)) * [1., 0.])
def bot_carpenter(): p = baggy("carpenter", CROTCH["carpenter"], LOWSCOOP, foot=.688); return glue(p, loop(p, 1))
def simple(n): return lambda: plain(n)

OVER, ANKLE = ["legs", "shaft", "sock", "bow"], []        # an ankle-length leg hides nothing: skin shows between it and a low shoe
PIECES = [
    ("bot-wide", lambda: baggy("wide", CROTCH["wide"], LOWSCOOP, foot=.688), "denim", OVER, dict(seam=[1, 0, 13], web=CROTCH["wide"])),
    ("bot-flare", lambda: baggy("flare", CROTCH["flare"], LOWSCOOP, foot=.688), "denim", OVER, dict(seam=[1, 0, 13], web=CROTCH["flare"])),
    ("bot-chino", lambda: hanging("chino"), "cloth", OVER, dict(web=CROTCH["chino"], seam=[.016, 0, 1], stuff="drill")),
    ("bot-cargo", bot_cargo, "cloth", ["legs", "tongue", "bow"], dict(web=CROTCH["cargo"], seam=[0, 0, 6], stuff="canvas")),                      # 8
    ("bot-para", bot_para, "cloth", ["legs", "tongue", "bow"], dict(web=CROTCH["para"], seam=[0, 0, 6], stuff="chute")),                         # 6
    ("bot-linen", bot_linen, "cloth", OVER, dict(web=CROTCH["linen"], seam=[.024, 0, 1], stuff="linen")),
    # added for David's sheet of twenty (2026-12-24), with his numbers. The rest of them: 4 bot-wide, 5 bot-flare, 13 bot-chino, 17 bot-jog (build.py), 20 bot-linen
    ("bot-straight", lambda: baggy("straight", CROTCH["straight"], LOWSCOOP, foot=.688), "denim", OVER, dict(seam=[1, 0, 13], web=CROTCH["straight"])),                                          # 1
    ("bot-carpenter", bot_carpenter, "denim", OVER, dict(seam=[1, 0, 15], web=CROTCH["carpenter"])),                                                        # 2
    ("bot-corduroy", lambda: hanging("pleated", back="patch"), "cord", OVER, dict(web=CROTCH["pleated"], seam=[.020, 0, 1])),                                                   # 7
    ("bot-leather", None, "cloth", OVER, dict(of="bot-straight", seam=[.014, 0, 7], stuff="leather", web=CROTCH["straight"])),                            # 10
    ("bot-suit", lambda: hanging("suit"), "cloth", OVER, dict(web=CROTCH["suit"], seam=[0, 0, 8], stuff="suiting")),                                           # 11
    ("bot-flannel", None, "cloth", OVER, dict(web=CROTCH["suit"], of="bot-suit", seam=[0, 0, 5], stuff="flannel")),                                   # 12
    ("bot-palazzo", lambda: hanging("palazzo"), "cloth", OVER, dict(web=CROTCH["palazzo"], seam=[0, 0, 8], stuff="suiting")),                                     # 14
    ("bot-cropped", lambda: hanging("crop", floor=False), "cloth", ANKLE, dict(web=CROTCH["crop"], seam=[.016, 0, 1], stuff="suiting")),                                       # 15
    ("bot-trackwide", lambda: hanging("track", foot=0, back="patch"), "track", OVER, dict(web=CROTCH["track"], seam=[0, 0, 6], stuff="tricot")),                                       # 16
    ("bot-leggings", lambda: glue(*hemmed(shell("leggings"), .012)), "cloth", ANKLE, dict(seam=[.008, 0, 9], stuff="stretch")),    # 18
    ("bot-widejog", lambda: hanging("widejog", foot=0, back="one"), "cloth", OVER, dict(web=CROTCH["widejog"], seam=[.022, 0, 2], stuff="sweat")),                                   # 19
    # the same shapes, only drawn differently: of = whose mesh it borrows.
    # seam for cloth: y -1 = the pockets behind are sewn on, not cut in. seam for denim: x 1 = stitches along the hem (not where it is turned up); z 1 = worn at the knees, 2 = a skirt, 3 = curved panels, 4 = patchwork, 5 = embroidered planets and stars, 6 = splashes of paint, 7 = work jeans; for print: y = which print, z 2 = a skirt
    ("bot-ripped", None, "denim", OVER, dict(of="bot-straight", seam=[1, 0, 14], web=CROTCH["straight"])),                                             # 3
    ("bot-flarepant", lambda: baggy("flarepant", CROTCH["flarepant"], LOWSCOOP, foot=.688), "cloth", OVER, dict(web=CROTCH["flarepant"], seam=[.018, 0, 5], stuff="drill")),
    ("bot-stripes", bot_linen, "print", OVER, dict(web=CROTCH["linen"], of="bot-linen", seam=[0, 1, 0], stuff="linen")),
    ("bot-winter", None, "print", ["legs", "tongue", "bow"], dict(web=CROTCH["jog"], of="bot-jog", seam=[0, 4, 0], stuff="sweat")),
    ("bot-check", None, "print", OVER, dict(web=CROTCH["pleated"], of="bot-corduroy", seam=[0, 9, 0], stuff="flannel")),                              # 9
    # the baggy ones, after David's photos; they take the place of the first baggy cut
    ("bot-baggy", lambda: baggy("baggy", .575, SCOOP), "denim", OVER, dict(seam=[1, 0, 9], web=.575)),
    ("bot-ripbaggy", lambda: baggy("ripbaggy", .550, SLANT), "denim", OVER, dict(seam=[1, 0, 8], web=.550)),
    ("bot-leopard", lambda: baggy("leopard", .505, SLANT, True), "print", OVER, dict(seam=[0, 3, 0], stuff="drill", web=.505)),
]

if __name__ == "__main__":
    for n in sys.argv[1:] or CUTS: c = CUTS[n](); tailor.keep(n if n == "jog" else "tr-" + n, c); print(n, len(c.v), "points", c.v.min(0).round(3), c.v.max(0).round(3), flush=True)
