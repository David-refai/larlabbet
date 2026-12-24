"""Trousers and jeans with a high waist that is seen: a thin top is tucked into them (app/src/avatar/tuck.ts), a thick one hangs outside and presses the waistband flat (the move `under`).
David 2026-12-24: nearly all trousers were for men. These are cut for girls, and what makes them so is the cut of the cloth: waistband, pleats, belt and bow, wide or flared legs. From the waistband to the thigh they hang straight, over every hollow, so they never show the shape of the body under them.
    python3 highwaist.py wide straight ...     cuts these and lets them fall again (half a minute each); results in cache/hw-<name>.npz"""
import sys
from clothes import *
import tailor
from tailor import DENIM
from trousers import LOOSE, SHOE, WIDER, WASHED, CRISP, OVER, ANKLE, own, hemin, back_pocket, slouch, spread
from skirts import round_, buckle, belt, rope, facing, copper
TOP, LOW = .900, .862            # the waistband: its upper and its lower edge
_BLOCK = None
def blockr(a, z, ease=.010):
    """how far out the cloth lies at an angle (0 = forward) and a height, from the waistband down to the seat: straight down over the body, a little further out the lower it is"""
    global _BLOCK
    if _BLOCK is None:
        from scipy.spatial import ConvexHull; from scipy.interpolate import RegularGridInterpolator
        an = np.linspace(-np.pi, np.pi, 145); D = np.c_[np.sin(an), -np.cos(an)]; zs = np.linspace(.91, .68, 47); R = []
        for q in zs: X = tailor.P0[(np.abs(tailor.ZB - q) < .010) & ~tailor.ARM & (np.abs(tailor.P0[:, 0]) < .19)][:, :2] - AXIS; h = ConvexHull(X).equations; k = D @ h[:, :2].T; R.append(np.where(k > 1e-6, -h[:, 2] / np.maximum(k, 1e-6), 9).min(1))
        R = np.array(R); R = (R + R[:, ::-1]) / 2; R = np.maximum.accumulate(R, 0)
        for _ in range(10): R[:, 1:-1] = .25 * R[:, :-2] + .5 * R[:, 1:-1] + .25 * R[:, 2:]; R[:, 0] = R[:, -1] = (R[:, 1] + R[:, -2]) / 2; R[1:-1] = .25 * R[:-2] + .5 * R[1:-1] + .25 * R[2:]
        _BLOCK = RegularGridInterpolator((zs[::-1], an), R[::-1], bounds_error=False, fill_value=None)
    a, z = np.broadcast_arrays(np.asarray(a, float), z); return _BLOCK(np.c_[np.clip(z, .68, .91).ravel(), ((a + np.pi) % (2 * np.pi) - np.pi).ravel()]).reshape(a.shape) + .0045 + ease * ss(.880, .760, z)
def polar(V): d = V[:, :2] - AXIS; return np.arctan2(d[:, 0], -d[:, 1]), np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-6), d
def high(ease=.010, drop=.022, crease=0., **kw):
    """trousers from tailor.py that go on up to the waist. drop = how much lower the legs part than on the body, crease = how sharp the pressed line down the middle of each leg is, in front and behind"""
    c = tailor.trousers(waist=.85, **kw); E = edges_of(c.q); a, r, d = polar(c.v); z = c.v[:, 2]; k = ss(.700, .790, z); c.v[:, :2] = AXIS + d * (1 + k * (blockr(a, z, ease) / r - 1))[:, None]
    # the front and the seat are plain, and go over into the legs without a hollow: no shape of what is under them. The legs part a little lower, as on every loose pair of trousers
    x, y, z = c.flat.T; zc = z[np.abs(x) < .003].min(); inner = 1 - ss(0, .085, np.abs(x)); c.v[:, 2] -= drop * inner * np.where(z > zc, 1 - ss(0, 1, (z - zc) / (.840 - zc)), 1 - ss(0, 1, (zc - z) / .20))
    n0 = normals(c.v, quads2tris(c.v, c.q)); n = unit(lap(n0, E, 1., 40)); k = fall(np.abs(x), .075, .150) * ss(.640, .715, z) * (1 - ss(.800, .850, z)) * lap(ss(.35, .75, np.abs(n0[:, 1]))[:, None], E, 1., 3)[:, 0]; c.v += n * ((lap(c.v, E, k * .95, 260) - c.v) * n).sum(1, keepdims=True).reshape(-1, 1); c.v = lap(c.v, E, .6 * fall(np.abs(z - .74), .04, .09), 8)
    # the insides of the legs lie close to each other from where they part
    s = np.where(x >= 0, 1., -1.); zb = np.arange(.30, .70, .01); inn = np.array([np.min(np.abs(c.v[(np.abs(c.v[:, 2] - q) < .008), 0]), initial=.09) for q in zb]); g = np.maximum(np.interp(c.v[:, 2], zb, np.convolve(np.pad(inn, 2, "edge"), np.ones(5) / 5, "valid")) - .004, 0); w = 1 - ss(0, .075, np.abs(c.v[:, 0]) - g); c.v[:, 0] -= s * g * w * ss(.30, .45, c.v[:, 2]) * (np.abs(x) > .002)
    if crease: hs, C = tailor.legline(); s = np.sign(x); u = c.v[:, 0] * s - np.interp(c.v[:, 2], hs, C[:, 0]) - .004; m = ss(.13, .20, z) * (1 - ss(.60, .70, z)); f = np.where(normals(c.v, quads2tris(c.v, c.q))[:, 1] < 0, -1., 1.); c.v[:, 1] += f * crease * np.exp(-np.abs(u) / .010) * m
    c.flat += (c.v - c.flat) * ss(.46, .64, z)[:, None]; return c
def loose(half, gap, crotch, ease=.012, crease=0., folds=(), **kw):
    """the ones that reach the floor, after David's words on the first ten (2026-12-24): they looked stretched, and the hem was cut off straight. They fall as his three baggy ones do (slouch): the hem hangs down beside the shoe and goes up over it in an arch, and the leg is cut a little too long, so that it breaks into folds at the sides and in the middle"""
    c = slouch(half, gap, crotch, waist=.85, front=.016, **{**LOOSE, **kw}); a, r, d = polar(c.v); z = c.v[:, 2]; k = ss(.715, .800, z); c.v[:, :2] = AXIS + d * (1 + k * (blockr(a, z, ease) / r - 1))[:, None]
    c = lapfront(c, crotch); c = undented(c); c = creased(c, half, gap, folds)
    if crease: hs, C = tailor.legline(); s = np.sign(c.flat[:, 0]); x, z = c.v[:, 0] * s, c.v[:, 2]; mid = middle(half, gap, z); m = ss(.16, .24, z) * (1 - ss(.60, .70, z)); c.v[:, 1] += np.where(normals(c.v, quads2tris(c.v, c.q))[:, 1] < 0, -1., 1.) * crease * np.exp(-np.abs(x - mid) / .010) * m
    c.flat += (c.v - c.flat) * ss(.46, .64, c.v[:, 2])[:, None]; return c
def middle(half, gap, z): q = np.linspace(.03, .76, 60); return np.interp(z, q, (np.interp(q, *np.array(half).T) + np.interp(q, *np.array(gap).T)) / 2)
def lapfront(c, crotch):
    """in front and behind the cloth hangs straight from its fullest place down to the thigh: hollows are filled, so nothing shows of what is under it. Only outwards, and first the plain front as one calm piece"""
    E = edges_of(c.q); T = quads2tris(c.v, c.q); n = normals(c.v, T); f = lap(ss(.25, .70, np.abs(n[:, 1]))[:, None], E, 1., 6)[:, 0]; z = c.v[:, 2]; n = unit(lap(n, E, 1., 60) * [1, 1, .3]); m = f * ss(crotch - .010, crotch + .055, z) * (1 - ss(.815, .845, z))
    for i in range(260): c.v += n * (m * np.maximum(((lap(c.v, E, 1., 3) - c.v) * n).sum(1), 0) * 1.6)[:, None]
    c.v += n * ((lap(c.v, E, m * .9, 60) - c.v) * n).sum(1, keepdims=True); return c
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
WORN = [(1, (.115, .640), (.010, .560), .0050, .012), (1, (.120, .520), (.035, .470), .0045, .012), (1, (-.085, .455), (.045, .425), .0060, .012), (1, (.110, .385), (.000, .400), .0050, .011), (1, (-.080, .335), (.020, .300), .0045, .011),
        (-1, (.110, .610), (.020, .520), .0050, .012), (-1, (.115, .470), (-.010, .435), .0062, .012), (-1, (-.085, .500), (.000, .455), .0045, .011), (-1, (-.080, .390), (.030, .370), .0050, .011), (-1, (.110, .345), (.020, .305), .0045, .011),
        (1, (.215, .500), (.330, .470), .0055, .012), (1, (.225, .435), (.345, .450), .0060, .012), (-1, (.215, .480), (.330, .460), .0060, .012), (-1, (.225, .415), (.345, .435), .0055, .012)]
# no two pairs crease alike: the flared ones are close at the knee and break there, pressed cloth lies in few, long folds, and thick corduroy in round ones
KNEES = [(1, (.125, .655), (.040, .612), .0042, .012), (1, (-.085, .502), (.020, .456), .0052, .011), (1, (.120, .496), (.034, .450), .0050, .011), (1, (-.085, .428), (.012, .420), .0050, .011), (1, (.115, .398), (.020, .422), .0045, .011),
         (-1, (.120, .640), (.030, .585), .0045, .012), (-1, (.115, .522), (.010, .468), .0056, .012), (-1, (-.085, .472), (.030, .440), .0056, .011), (-1, (.110, .432), (.000, .404), .0046, .011),
         (1, (.220, .472), (.345, .455), .0055, .012), (1, (.215, .422), (.330, .440), .0050, .011), (-1, (.225, .456), (.345, .434), .0058, .012), (-1, (.215, .404), (.335, .422), .0045, .011)]
LONG = [(1, (.125, .575), (-.035, .480), .0056, .016), (1, (-.085, .405), (.065, .350), .0060, .015), (-1, (.125, .505), (-.045, .420), .0062, .016), (-1, (-.085, .560), (.030, .505), .0042, .015), (-1, (.115, .372), (-.005, .328), .0050, .014), (1, (.205, .490), (.350, .438), .0060, .015), (-1, (.210, .446), (.350, .476), .0060, .015)]
ROUND = [(1, (.120, .612), (-.005, .535), .0056, .015), (1, (-.085, .478), (.055, .430), .0064, .015), (1, (.115, .398), (.005, .372), .0056, .014), (-1, (.120, .572), (.020, .505), .0056, .015), (-1, (-.085, .424), (.065, .458), .0064, .015), (-1, (.110, .386), (-.012, .345), .0056, .014),
         (1, (.215, .468), (.345, .440), .0060, .015), (1, (.220, .640), (.300, .600), .0040, .014), (-1, (.215, .436), (.345, .462), .0062, .015)]
CUTS = {
    "wide": lambda: loose(((.03, .236), (.15, .230), (.30, .218), (.45, .204), (.58, .186), (.69, .163), (.76, .148)), ((.03, .018), (.15, .015), (.30, .012), (.45, .006), (.57, .001), (.615, .0)), .615, folds=WORN, brk=.26, slack=-.004, seams=.005),
    "straight": lambda: high(width=(.084, .072, .064), hem=.118, start=.118, lift=0., long=-.002, crook=(.020, .006), thigh=.70, seams=.004, **{**DENIM, "bend": (24., 54.)}),   # roomy at the top, straight, ends above the ankle and is turned up
    "flare": lambda: loose(((.03, .246), (.12, .232), (.22, .204), (.34, .176), (.45, .164), (.58, .163), (.69, .154), (.76, .145)), ((.03, .012), (.15, .018), (.30, .026), (.45, .020), (.58, .003), (.635, .0)), .635, folds=KNEES, brk=.26, slack=-.002, seams=.005, bend=(30., 66.)),
    "cord": lambda: loose(((.03, .238), (.12, .226), (.22, .205), (.34, .186), (.45, .177), (.58, .171), (.69, .158), (.76, .147)), ((.03, .013), (.15, .017), (.30, .022), (.45, .016), (.58, .002), (.625, .0)), .625, folds=ROUND, brk=.30, slack=.004, seams=.005, bend=(44., 96.)),
    "pleat": lambda: loose(((.03, .234), (.15, .228), (.30, .220), (.45, .210), (.58, .194), (.69, .170), (.76, .152)), ((.03, .018), (.15, .014), (.30, .010), (.45, .005), (.56, .001), (.605, .0)), .605, ease=.015, crease=.0035, folds=LONG, brk=.26, slack=-.006, seams=.004, bend=(34., 80.)),
    "paper": lambda: high(width=(.083, .075, .062), hem=.118, start=.118, lift=0., long=-.002, crook=(.024, .008), thigh=.72, kneel=.40, full=.10, seams=.004, ease=.015, **{**WASHED, "bend": (26., 58.)}),      # full under the gathers, narrower down to the ankle
    "culotte": lambda: high(width=(.088, .101, .112), hem=.270, start=.270, lift=0., long=-.004, crook=(.0, .0), thigh=.73, kneel=.15, full=.16, ease=.015, crease=.003, **{**CRISP, "bend": (26., 56.)}),      # as wide as a skirt, ends in the middle of the shin
    "soft": lambda: loose(((.03, .240), (.15, .232), (.30, .222), (.45, .210), (.58, .192), (.69, .168), (.76, .151)), ((.03, .014), (.15, .011), (.30, .008), (.45, .004), (.55, .001), (.600, .0)), .600, ease=.014, folds=LONG, brk=.24, slack=.002, seams=.004, bend=(44., 100.), thick=.0034),
    "rib": lambda: loose(((.03, .222), (.15, .222), (.30, .212), (.45, .200), (.58, .184), (.69, .163), (.76, .149)), ((.03, .020), (.15, .016), (.30, .012), (.45, .006), (.57, .001), (.610, .0)), .610, ease=.013, folds=ROUND, brk=.26, slack=.002, seams=.004, bend=(24., 54.)),
}
def waves(t, n, p): return np.sin(n * t + 1.3 * np.sin(3 * t + p) + .8 * np.sin(7 * t + 2 * p))
def gathers(t, h):
    """small, uneven gathers round the waist, -1 to 1: t = the angle, h = metres from where the cloth is drawn together. There are fewer of them further away"""
    return (waves(t, 19, .4) * .62 + waves(t, 31, 1.7) * .38 * np.exp(-h / .030)) * (.66 + .34 * np.sin(5 * t + .8))
def shell(n, gather=0., fade=.070, draw=.883):
    """gather = how deep the cloth lies in small folds under a waist that is drawn together at the height `draw`"""
    c = Shell("hw-" + n, like=0); top = draw + .006 if gather and draw > LOW + .010 else LOW + .010
    if gather: a, r, d = polar(c.v); h = np.maximum(draw - c.v[:, 2], 0); c.v[:, :2] += d / r[:, None] * ((gathers(a, h) + .4) * gather * np.exp(-h / fade) * ss(0, .010, h) * ss(.62, .72, c.v[:, 2]))[:, None]
    c.cut(c.v[:, 2] < top); return c
def ring(a, z, out, ease=.010): return np.c_[AXIS + np.c_[np.sin(a), -np.cos(a)] * (blockr(a, z, ease) + out)[:, None], np.broadcast_to(z, np.shape(a))]
def waistband(lo=LOW, hi=TOP, out=.0026, n=168, deep=.030, x=0.):
    """the waistband: a stiff strip of the same cloth, folded over at its upper edge, that goes on down on the inside"""
    a = 2 * np.pi * np.arange(n) / n; pr = [(lo, -.0010), (lo + .0004, out * .70), (lo + .0022, out), ((lo + hi) / 2, out + .0003), (hi - .0026, out), (hi - .0006, out * .55), (hi, -.0010), (hi - .0010, -.0026), (hi - .006, -.0036), (hi - deep, -.0044)]; k = len(pr)
    V = np.stack([ring(a, np.full(n, z), o) for z, o in pr], 1).reshape(-1, 3); T = facing_out(V, grid(n, k, True)); return piece(V, T, x=x, uv=np.tile([1., 0], (n * k, 1)), ao=np.tile([.60, .85, 1, 1, 1, 1, .9, .7, .5, .35], n)) | dict(flat=V + [0, 0, .10])      # drawn as a place of its own: no pocket or seam of the trousers runs up over it
def facing_out(V, T): f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); q = V[T[:, 0]].copy(); q[:, :2] -= AXIS; q[:, 2] = 0; return T if (f * q).sum() > 0 else T[:, ::-1]
def tab(a, lo=LOW - .006, hi=TOP + .001, w=.0048, lift=.0052, col=0.):
    """a belt loop: a narrow strip sewn on above and below, that stands off the waistband between its ends"""
    zs = np.linspace(lo, hi, 13); t = np.linspace(-1, 1, 13); h = .0026 + lift * (1 - t ** 6) ** .5; out = []
    for dz, o in ((-w, -.6), (-w, .75), (-w * .7, 1.), (0, 1.03), (w * .7, 1.), (w, .75), (w, -.6)): aa = np.full(13, a + dz / float(blockr(np.array([a]), np.array([.88]))[0])); out.append(np.c_[AXIS + np.c_[np.sin(aa), -np.cos(aa)] * (blockr(aa, zs) + np.where(o < 0, .0010, h * o))[:, None], zs])
    V = np.stack(out, 1).reshape(-1, 3); return piece(V, facing_out(V, grid(13, 7)), uv=np.ones((len(V), 2)) * [.5, 0], ao=np.tile([.5, .8, 1, 1, 1, .8, .5], 13), c=col) | dict(flat=V + [0, 0, .10])
def on_(a, z, lift):
    """a place on the waistband, and the way out from there (what skirts.py lays its buckles with)"""
    a, z = np.broadcast_arrays(np.asarray(a, float), z); return ring(a, z, lift), np.c_[np.sin(a), -np.cos(a), 0 * a]
def strap(lo=.8695, hi=.8915, out=.0062, n=168, col=1., end=.34):
    """a leather belt all the way round, its free end laid over it and held by a buckle in front"""
    a = 2 * np.pi * np.arange(n) / n; pr = [(lo, .0022), (lo + .0003, out - .0010), (lo + .0014, out), ((lo + hi) / 2, out + .0003), (hi - .0014, out), (hi - .0003, out - .0010), (hi, .0022)]; k = len(pr); V = np.stack([ring(a, np.full(n, z), o) for z, o in pr], 1).reshape(-1, 3); m = (lo + hi) / 2
    tongue = belt(lambda a, z, l: on_(a, z, l + out), 0, m, .012, end, w=(hi - lo) / 2 - .0006, lift=.0022); B = buckle(on_, 0., m, w=.0150, h=.0158, bar=.0032, thick=.0022, lift=out + .0030)
    for q in tongue: q["c"][:, 0] = col
    return [piece(V, facing_out(V, grid(n, k, True)), b=col, uv=np.tile([1., 0], (n * k, 1)), ao=np.tile([.5, .85, 1, 1, 1, .85, .5], n)), *tongue, *B]
def bow(at, a, z, size=1., w=.0105, tails=(.128, .150), lift=.010, b=0.):
    """a tied bow: two soft loops, two ends that hang down, and the knot over them. at = on_, a = where it sits, b = the second colour"""
    C, n = (q[0] for q in at(np.array([a]), np.array([z]), lift)); n = unit(n); u = np.cross([0, 0, 1.], n); u = unit(u); v = np.array([0, 0, 1.]); out = []
    def band_(P, side, w, th=.0016):      # a flat band along the line P; side = which way it is broad there, w = half as broad as it is
        side = unit(np.asarray(side)); t = np.gradient(P, axis=0); m = unit(np.cross(t, side)); w = np.broadcast_to(w, len(P)); pr = [(-1, 0), (-.94, .8), (-.6, 1), (0, 1.1), (.6, 1), (.94, .8), (1, 0), (.94, -.8), (0, -1.1), (-.94, -.8)]; k = len(pr); V = np.stack([P + side * (w * x)[:, None] + m * (th * y - .0016 * x * x) for x, y in pr], 1).reshape(-1, 3); T = grid(len(P), k); i = np.arange(len(P) - 1); T = np.r_[T, np.c_[i * k + k - 1, (i + 1) * k + k - 1, (i + 1) * k], np.c_[i * k + k - 1, (i + 1) * k, i * k]]
        f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f * (V[T[:, 0]] - P[T[:, 0] // k])).sum() > 0 else T[:, ::-1]; caps = [(j0 * k + 0, j0 * k + j, j0 * k + j + 1) for j0 in (0, len(P) - 1) for j in range(1, k - 1)]; return piece(V, np.r_[T, caps], b=b, uv=np.tile([1., 0], (len(V), 1)))
    for s, (l, h, dr) in zip((1, -1), ((.050, .017, .014), (.046, .016, .020))):      # a loop goes out, turns and comes back behind itself
        t = np.linspace(0, 1, 30); q = 2 * np.pi * t; x = l * size * np.sin(np.pi * t) ** .72; f = h * size * np.sin(q) * .55 * np.sin(np.pi * t) ** .4; P = C + np.outer(s * x, u) - np.outer(dr * size * (x / (l * size)) ** 1.6, v) + np.outer(.004 + f + .002, n); out.append(band_(P, np.tile(v, (30, 1)) + np.outer(-s * .45 * np.sin(np.pi * t), u), w * size * (.50 + .85 * np.sin(np.pi * t) ** .8)))
    for s, L in zip((1, -1), tails):
        t = np.linspace(0, 1, 26); y = t * L * size; an = a + s * (.030 + .13 * t + .020 * np.sin(4 * t)) * size; zz = z - .004 - y; P = at(an, np.maximum(zz, .70), lift + .0010 + .0035 * np.sin(3.4 * t + s) * t - .003 * t)[0]; P[:, 2] = zz; out.append(band_(P, np.tile(u, (26, 1)) + np.outer(.30 * np.sin(2.5 * t + s), n), w * size * (.50 + .50 * ss(0, .35, t))))
    a_ = np.linspace(0, 2 * np.pi, 20, endpoint=False); ring_ = [C + np.outer(np.cos(a_) * .0105 * size * r_, u) + np.outer(np.sin(a_) * .0120 * size * r_, v) + n * o for r_, o in ((1., .001), (1.08, .006), (.95, .0110), (.60, .0135), (.02, .0142))]; V = np.stack(ring_, 1).reshape(-1, 3); T = grid(20, 5, True); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); out.append(piece(V, T if (f @ n).sum() > 0 else T[:, ::-1], b=b, uv=np.tile([1., 0], (len(V), 1)))); return out
def frill(top=.918, low=.868, draw=.883, deep=.0052, n=288):
    """the cloth above the cord of a paper-bag waist: it stands up in the gathers it is drawn into, open at the top, and has an inside"""
    a = 2 * np.pi * np.arange(n) / n; zs = np.r_[np.linspace(low, draw, 4), np.linspace(draw, top, 9)[1:]]; X = lambda z, o: ring(a, np.full(n, z), .0010 + .0052 * ss(draw, top, z) + o + (gathers(a, abs(z - draw)) + .3) * deep * ss(0, .024, abs(z - draw)))
    P = [X(z, 0.) for z in zs] + [X(top + .0012, -.0010), X(top, -.0024)] + [X(z, -.0028) for z in zs[::-1][1:9]]; k = len(P); V = np.stack(P, 1).reshape(-1, 3); ao = np.r_[np.full(len(zs), 1.), .95, .7, np.linspace(.6, .35, k - len(zs) - 2)]; return piece(V, facing_out(V[:n * k], grid(n, k, True)), uv=np.tile([1., 0], (n * k, 1)), ao=np.tile(ao, n)) | dict(flat=V + [0, 0, .10])
def sash(lo=.871, hi=.895, out=.0068, n=168, b=0.):
    """the band that ties a paper-bag waist"""
    a = 2 * np.pi * np.arange(n) / n; m = (lo + hi) / 2; pr = [(lo + .0016, .0010), (lo, out * .55), (lo + .0020, out), (m, out + .0009), (hi - .0020, out), (hi, out * .55), (hi - .0016, .0010)]; k = len(pr); V = np.stack([ring(a, np.full(n, z) + .0007 * np.sin(9 * a), o + .0005 * waves(a, 13, 1.) * (0 < i < 6)) for i, (z, o) in enumerate(pr)], 1).reshape(-1, 3); return piece(V, facing_out(V, grid(n, k, True)), b=b, uv=np.tile([1., 0], (n * k, 1)), ao=np.tile([.45, .8, 1, 1, 1, .8, .45], n)) | dict(flat=V + [0, 0, .10])
CROTCH = .672
LOOPS = [.62, -.62, 1.75, -1.75, np.pi - .02]
def knob(r=.0082, z=.8805, a=0., lift=.0030, metal=True):
    p = ring(np.array([a]), np.array([z]), lift)[0]; n = np.array([np.sin(a), -np.cos(a), 0]); b = button(p, n, r=r, h=.0030, seg=24); return copper(b) if metal else b
def pleat(sh, x, s, foot=.640, lift=.0068, lean=.06, wide=.034):
    """a pleat laid in the cloth under the waistband: its fold is an edge that stands up, open at the top and gone where the thigh begins. x = where it begins, lean = how much it slants outwards going down"""
    r = Rays((sh["V"], sh["T"])); us, zs = np.arange(0, wide + .001, .0017), np.arange(foot, LOW + .004, .0030); U, Z = (q.ravel() for q in np.meshgrid(us, zs, indexing="ij")); X = s * (x + (LOW - Z) * lean + U); P, N, ok = r.hit(np.c_[X, 0 * X - .6, Z], np.tile([0, 1., 0], (len(X), 1)))
    return sewn(P, N, U, lift * ss(foot, foot + .20, Z) ** .8 + .0002, len(us), len(zs), ok, np.array([0, -1., 0]))
def sewn(P, N, e, lift, nu, nv, ok, face, back=.030):
    """a strip of the cloth itself, raised along a free edge and gone `back` metres in: there it takes the light as the cloth beside it does, so that nobody sees where it ends"""
    E = edges_of(grid(nu, nv)); P = lap(P, E, 1., 6); N = unit(lap(N, E, 1., 6)); t = np.clip(e / .0034, 0, 1); f_ = 1 - ss(.35 * back, back, e); V = P + N * (-.0010 * (1 - f_) - .0006 * (1 - t) + lift * np.sqrt(t * (2 - t)) * f_ + .0003)[:, None]
    T = grid(nu, nv); T = T[(e[T] > -1e-9).all(1) & ok[T].all(1)]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = T if (f @ face).sum() > 0 else T[:, ::-1]; w = (f_ * np.clip(np.broadcast_to(lift, e.shape) / .0015, 0, 1))[:, None]; N = unit(N * (1 - w) + normals(V, T) * w); u = np.unique(T); m = -np.ones(len(V), int); m[u] = np.arange(len(u))
    return piece(V[u], m[T], N=N[u], uv=np.tile([1., 0], (len(u), 1)))
SCOOP = lambda u, z: (np.hypot((.215 - u) / .118, (.870 - z) / .092) - 1) * .100      # the mouth of a jeans pocket: metres from its curved edge, more than 0 on the front (HIGHSCOOP in shade.ts)
def scoop(sh, s, lift=.0036):
    """the curved edge of the front over the pocket of a pair of jeans: it stands up from the pocket's bag, that lies deeper and darker inside it"""
    r = Rays((sh["V"], sh["T"])); us, vs = np.arange(.080, .2090, .0018), np.arange(.735, LOW + .004, .0018); U, Z = (q.ravel() for q in np.meshgrid(us, vs, indexing="ij")); a = U / .135; d = np.c_[np.sin(a) * s, -np.cos(a), 0 * a]; P, N, ok = r.hit(np.c_[0 * a, 0 * a + .025, Z] + d * .5, -d); e = SCOOP(U, Z); return sewn(P, N, e, lift * (1 - ss(.196, .209, U)), len(us), len(vs), ok & (e < .034), np.array([.6 * s, -.8, 0]))
def zip_(sh, lift=.0026, foot=.716):
    """the fly: a straight strip over the zip that ends in a curve, flat, cloth on cloth"""
    r = Rays((sh["V"], sh["T"])); xs, zs = np.arange(0, .0343, .0018), np.arange(foot, LOW + .004, .0024); X, Z = (q.ravel() for q in np.meshgrid(xs, zs, indexing="ij")); P, N, ok = r.hit(np.c_[X, 0 * X - .6, Z], np.tile([0, 1., 0], (len(X), 1))); return sewn(P, N, X, lift, len(xs), len(zs), ok & (Z > foot + .034 * (X / .034) ** 2), np.array([0, -1., 0]))
def slant(sh, s, lift=.0034):
    """the edge of a slanting side pocket"""
    r = Rays((sh["V"], sh["T"])); us, vs = np.arange(-.002, .036, .0018), np.arange(.700, LOW + .003, .0030); U, Z = (q.ravel() for q in np.meshgrid(us, vs, indexing="ij")); a = (.095 + (LOW - Z) * .40 - U) / .125; d = np.c_[np.sin(a) * s, -np.cos(a), 0 * a]; P, N, ok = r.hit(np.c_[AXIS + d[:, :2] * .4, Z], -d); return sewn(P, N, U + .002, lift * ss(.700, .716, Z), len(us), len(vs), ok, np.array([.5 * s, -.8, 0]))
def patch(sh, s, z0=.716, z1=.812, x0=.034, x1=.104, lift=.0034):
    """a patch pocket on the front of flared jeans: straight above, round below. Rows of points from its outline inwards, so that the edge is one clean line"""
    r = Rays((sh["V"], sh["T"])); m, w, R = (x0 + x1) / 2, (x1 - x0) / 2, .030; q = np.linspace(0, np.pi / 2, 14); o = np.r_[np.c_[np.full(20, w), np.linspace(z1, z0 + R, 20)], np.c_[w - R + R * np.cos(q), z0 + R - R * np.sin(q)][1:]]; o = np.r_[o, np.c_[np.linspace(w - R, R - w, 6), np.full(6, z0)][1:-1], (o * [-1, 1])[::-1], np.c_[np.linspace(-w, w, 26), np.full(26, z1)][1:-1]]; n = len(o); mid = np.array([0, z0 + (z1 - z0) * .55])
    es = np.array([0, .0008, .0020, .0036, .0062, .0095, .0135, .019, .026, .034]); d = mid - o; l = np.linalg.norm(d, axis=1); U = np.stack([o + d / l[:, None] * np.minimum(e * 1.12, l * .985)[:, None] for e in es], 1).reshape(-1, 2); P, N, ok = r.hit(np.c_[s * (U[:, 0] + m), 0 * U[:, 0] - .6, U[:, 1]], np.tile([0, 1., 0], (len(U), 1))); k = len(es); E = edges_of(grid(n, k, True)); P = lap(P, E, 1., 6); N = unit(lap(N, E, 1., 10)); e = np.tile(es, n); t = np.clip(e / .0030, 0, 1); V = P + N * (-.0008 + (lift + .0008) * np.sqrt(t * (2 - t)))[:, None]
    q = np.roll(o, -1, 0); e = cKDTree(np.concatenate([o + (q - o) * t_ for t_ in np.linspace(0, 1, 9)[:-1]])).query(U)[0]; T = grid(n, k, True); V = np.r_[V, [V[k - 1::k].mean(0)]]; T = np.r_[T, np.c_[np.arange(n) * k + k - 1, (np.arange(n) + 1) % n * k + k - 1, np.full(n, n * k)]]; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T = np.where(f[:, 1:2] < 0, T, T[:, ::-1]); return piece(V, T, uv=np.c_[np.r_[e, .034] / .06, np.zeros(n * k + 1)])
def under(q, p):
    """the move `under`: a top that hangs outside presses the trousers in to where every other pair lies under a top. p = the cloth itself: what is sewn onto it (pleats, pockets, the band, a bow) goes with it and stays outside, only flatter"""
    V = q["V"]; a, r, d = polar(V); z = V[:, 2]; m = z > .70; a, r, d, z = a[m], r[m], d[m] / r[m, None], z[m]; to = V.copy(); top = p["V"][:, 2].max() - .004
    cloth = .4 - Rays((p["V"], p["T"])).dist(np.c_[AXIS + d * .4, np.minimum(z, top)], -np.c_[d, 0 * z], .4); cloth = np.where(cloth > .05, cloth, r); o = r - cloth; k = ss(.700, .775, z)
    want = np.minimum(waistr(a, np.minimum(z, .860)) * (1 - .10 * ss(.866, .900, z)) - .002 + np.clip(cloth - blockr(a, z), -.004, .008) * .25, cloth); flat = np.where(o < .0015, o, .0015 + (o - .0015) * .3)
    to[m, :2] = AXIS + d * (cloth + k * (want - cloth) + o + k * (flat - o))[:, None]; return q | dict(morphs={"under": to - V})
def seated(q, denim):
    """a back pocket: on denim the stitches are drawn by themselves, on another cloth the row that goes round a hem 2 cm up lies 4 mm from the pocket's edge"""
    if not denim: q["uv"][:, 0] = np.minimum(q["uv"][:, 0] + .018 / .06, 1)
    return q
def legs_(n, up=0, denim=True, back=True, **kw):
    c = shell(n, **kw); p = own(c.p()); rims = [c.rim(LEGSIDE(s))[0] for s in (1, -1)]; t = quads2tris(c.v, c.q); D = np.stack([edgedist(c.v, t, l) for l in rims], 1).min(1); p["uv"] = np.c_[np.minimum(D, .06) / .06, np.zeros(len(c.v))]; out = [p]
    for l in rims: out.append(turnup(c.v, t, l, h=up) if up else hemin(p, l, .024 if denim else .022))
    return p, [glue(*out), *([seated(back_pocket(p, s), denim) for s in (1, -1)] if back else [])]
def jeans(n, up=0, front="", flat=False):
    p, out = legs_(n, up); q = glue(*out, waistband(), *[tab(a) for a in LOOPS], *[f(p, s) for s in (1, -1) for f in ([scoop] if front == "scoop" else [slant] if front == "slant" else [])], *([zip_(p)] if front else []), knob())
    return under(spread(q, len(p["V"]), CROTCH) if flat else q, p)
def pleated(n, strap_=True):
    p, out = legs_(n, denim=False); out += [pleat(p, x, s, lean=.14, foot=.62) for s in (1, -1) for x in (.054, .086)] + [slant(p, s) for s in (1, -1)] + [zip_(p), waistband()]; return under(glue(*out, *(strap() if strap_ else []), *[tab(a, lift=.0088 if strap_ else .0052) for a in LOOPS]), p)
def paperbag(n, up=0):
    """a waist drawn together with a tied band: the cloth stands up in a frill above it and lies in soft gathers under it"""
    p, out = legs_(n, up, denim=False, gather=.0062, fade=.080); return under(glue(*out, *[slant(p, s) for s in (1, -1)], frill(), sash(), *bow(on_, .20, .883)), p)
def culotte():
    p, out = legs_("culotte", denim=False, back=False); out += [pleat(p, x, s, foot=.560, lift=.0062, lean=.10) for s in (1, -1) for x in (.036, .068)] + [slant(p, s) for s in (1, -1)] + [waistband()]; return under(spread(glue(*out), len(p["V"]), CROTCH), p)
def elastic(n, cord=False, back=False):
    """a soft waist with elastic in it: a band that is gathered all the way round"""
    p, out = legs_(n, denim=False, back=back, gather=.0036 if cord else .0050, fade=.050 if cord else .090, draw=.866); m = 288; a = 2 * np.pi * np.arange(m) / m; g = (waves(a, 47, .3) * .6 + waves(a, 71, 1.1) * .4); lo, hi = LOW, TOP
    pr = [(lo, -.0010, 0), (lo + .0005, .0018, .5), (lo + .003, .0032, 1), (lo + .011, .0042, 1), (lo + .0125, .0030, .5), (lo + .014, .0042, 1), (lo + .024, .0042, 1), (lo + .0255, .0030, .5), (lo + .027, .0042, 1), (hi - .003, .0034, 1), (hi - .0006, .0018, .6), (hi, -.0004, .3), (hi - .001, -.0026, .2), (hi - .008, -.0036, 0), (hi - .030, -.0044, 0)]; k = len(pr)
    V = np.stack([ring(a, np.full(m, z), o + .0011 * g * w) for z, o, w in pr], 1).reshape(-1, 3); out.append(piece(V, facing_out(V, grid(m, k, True)), uv=np.tile([1., 0], (m * k, 1)), ao=np.tile([.55, .8, 1, 1, .8, 1, 1, .8, 1, 1, .95, .85, .7, .5, .35], m)) | dict(flat=V + [0, 0, .10]))
    if cord: out += string()
    return under(spread(glue(*out, *[slant(p, s) for s in (1, -1)]), len(p["V"]), CROTCH), p)
def string(z=.881, b=1.):
    """a round cord tied in a bow, with a knot at each end"""
    P = lambda a, zz, l: np.c_[on_(a, zz, l)[0]]; out = []; t = np.linspace(0, 1, 34); w = .0026
    for s in (1, -1):
        q = np.pi * t; out.append(rope(P(s * (.02 + .34 * np.sin(q) ** .8), z + .012 * np.sin(2 * q) - .018 * np.sin(q) ** 2, .0085 + .003 * np.sin(2 * q)), w, seg=8, b=b)); L = .118 if s > 0 else .098; T = P(s * (.02 + .10 * t + .02 * np.sin(5 * t)), z - .002 - L * t, .0085 - .001 * t); T[:, 2] = z - .002 - L * t; out.append(rope(T, w, seg=8, b=b)); e = T[-1]; h = np.linspace(0, .012, 7); out.append(rope(e + np.outer(h, [0, 0, -1.]) + [0, 0, .004], np.array([.0028, .0044, .0050, .0050, .0048, .0040, .0030]), seg=10, b=b))
    k = np.linspace(-1, 1, 9); C, n = on_(np.array([0.]), np.array([z]), .0100); out.append(rope(C[0] + np.outer(k * .0062, [1., 0, .15]), .0046 * np.sqrt(np.clip(1.15 - k ** 2, .02, 1)), seg=12, b=b)); return out
def rise(top=TOP, out=0., n=32): a = 2 * np.pi * np.arange(n) / n; return dict(top=round(top, 4), at=[round(float(AXIS[0]), 4), round(float(-AXIS[1]), 4)], r=[int(round((x + out) * 1e4)) for x in blockr(a, np.full(n, top))])
PAPER = dict(rise=rise(.912, .0052))
PIECES = [
    ("bot-hiwide", lambda: jeans("wide", front="scoop"), "denim", OVER, dict(seam=[1, 1, 11])),
    ("bot-hiflare", lambda: jeans("flare", front="scoop"), "denim", OVER, dict(seam=[1, 1, 12])),
    ("bot-himom", lambda: jeans("straight", up=.030), "denim", ANKLE, dict(seam=[0, 0, 0])),
    ("bot-hipleat", lambda: pleated("pleat"), "cloth", OVER, dict(seam=[.022, 0, 10], stuff="drill", dye=["#8a5a38", "#c8a765"])),
    ("bot-bowpant", lambda: paperbag("paper"), "cloth", ANKLE, dict(seam=[.022, 0, 10], stuff="drill", **PAPER)),
    ("bot-hiflower", None, "denim", OVER, dict(of="bot-hiwide", seam=[1, 0, 10])),
    ("bot-culotte", culotte, "cloth", ANKLE, dict(seam=[0, 0, 11], stuff="linen")),
    ("bot-softflower", lambda: elastic("soft"), "flora", OVER, dict(seam=[0, 0, 1], stuff="viscose", dye=["#dd9d9c"])),
    ("bot-ribwide", lambda: elastic("rib", cord=True), "cloth", OVER, dict(seam=[0, 0, 11], stuff="ribknit", dye=["#efe8da"])),
    ("bot-cordflare", lambda: jeans("cord", front="slant", flat=True), "cord", OVER, dict(seam=[0, 0, 10])),   # its ribs follow the cloth
]
for q in PIECES: q[4].setdefault("rise", rise())      # where a tucked-in top disappears (tuck.ts)
if __name__ == "__main__":
    for n in sys.argv[1:] or CUTS: c = CUTS[n](); tailor.keep("hw-" + n, c); print(n, len(c.v), "points", flush=True)
