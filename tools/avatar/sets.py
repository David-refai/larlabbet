"""Tracksuits (David 2026-12-23: "more clothes, and sports sets"): a zipped track jacket and track trousers with a stripe down each side.
They are two ordinary pieces, top-track and bot-track, so that each can be worn with other clothes too; the page offers them together as a set (SETS in look.ts).
The trousers borrow the joggers' shape (`of` in their row) and are only drawn differently. The jacket stands off the body (`roomy`): loose at the elbows and above the cuffs, ballooning a little above its hem band. The stripes and the zip's teeth are drawn per pixel by the material `track` in shade.ts."""
from clothes import *
def zipline(sh, top, low=.752, n=60):
    """the zip: a slim, raised line down the middle of the front, from the hem to the top of the collar, with a pull at its upper end"""
    r = Rays((sh["V"], sh["T"])); z = np.linspace(low, top, n); p, m = onfront(r, np.zeros(n), z, .0010)
    for _ in range(4): p[1:-1] = .25 * p[:-2] + .5 * p[1:-1] + .25 * p[2:]
    tape = tube(p, .0024, 8, c=.5)           # third colour .5: the shader draws the teeth on it
    a = p[-4]; d = m[-4]; pull = tube([a + d * .0022, a + d * .0034 - [0, 0, .006], a + d * .0040 - [0, 0, .020], a + d * .0040 - [0, 0, .021]], [.0030, .0034, .0034, .0030], 10, c=.5); pull["ao"][:] = 1.85
    return glue(tape, pull)
def collar(c, h=.040):
    """a stand-up collar: a band that goes up from the neck opening and leans a little in towards the neck"""
    L = c.v[c.rim(NECKSIDE)[0]]; prof = [(.10, -.003), (.05, .0015), (0, .0030), (-.3, .0038), (-.6, .0036), (-.92, .0022), (-1, -.0005), (-.96, -.0050), (-.6, -.0060), (-.2, -.0058)]
    return band(L, [0, 0, -1.], h, out=.001, tight=.90, prof=prof, n=110)
# ---------- room for the cloth (David 2026-12-23: the clothes looked like the body painted; they should stand off it as a layer). Folds and the feel of the cloth are drawn by the common method in shade.ts ----------
def armframe(v):
    """for every point: metres down the arm from the shoulder, and the way out from the arm's line"""
    q = v * np.c_[np.sign(v[:, 0]), np.ones((len(v), 2))]; a = (q - SHOULDER) @ ARMD; r = q - SHOULDER - np.outer(a, ARMD); return a, r * np.c_[np.sign(v[:, 0]), np.ones((len(v), 2))]
def roomy(c, cuff):
    """a track jacket is loose: the sleeves stand further off the arm, most round the elbow and just above the cuff, where the cloth gathers into the rib; the body balloons a little above its hem band"""
    a, r = armframe(c.v); m = c.arm; k = .0045 + .0035 * np.exp(-((a - np.linalg.norm(ELB - SHOULDER)) / .05) ** 2) + .0060 * ss(cuff - .10, cuff - .035, a) * fall(a, cuff - .025, cuff + .002) - .004 * fall(a, .0, .05)
    c.v[m] = c.v[m] + unit(r[m]) * k[m, None]
    z = c.v[:, 2]; b = ~m; d = c.v[:, :2] - [0, .026]; out = .0060 * ss(.752, .785, z) * fall(z, .80, .92) * ss(.17, .12, np.abs(c.v[:, 0]))
    c.v[b, :2] = c.v[b, :2] + unit(np.c_[d, 0 * z])[b, :2] * out[b, None]; return c.smooth_(3, (ss(.0, .04, a) * m + b * ss(.74, .76, z)).astype(float) * .5)
def top_track():
    c = roomy(neckline(calm(loose(Shell("sweater")), .388)), .388); s = c.p(); s["c"][:, 2] = .5 * c.arm      # extra .5 on the sleeves: the stripes run down them
    hem = c.v[c.rim(HEMSIDE)[0]]; col = collar(c); top = col["V"][:, 2][np.abs(col["V"][:, 0]) < .01].max() - .004
    out = [s, band(hem, [0, 0, 1], .040, out=-.001, tight=.965, prof=CUFF), *[band(c.v[c.rim(side(s_))[0]], FORE * [s_, 1, 1], .036, out=-.001, tight=.90, n=56, prof=CUFF) for s_ in (1, -1)], col]
    whole = glue(*out); z = zipline(whole, top); return dict(glue(whole, z), thin=0)
# the other sets are pieces that are already there, drawn in the material `track` with another trim (seam.z, see shade.ts): they cost the file nothing
PIECES = [("top-track", top_track, "track", ["upper", "fore"], dict(seam=[.006, .003])),
          ("bot-track", None, "track", ["legs", "tongue", "bow"], dict(of="bot-jog", seam=[0, 0, 2])),
          ("top-trackhood", None, "track", ["upper", "fore", "yoke"], dict(of="top-hoodie", seam=[.007, .003, 3])),       # hooded set with three stripes
          ("bot-track3", None, "track", ["legs", "tongue", "bow"], dict(of="bot-jog", seam=[0, 0, 3])),
          ("top-sweat", None, "track", ["upper", "fore"], dict(of="top-knit", seam=[0, 0, 4])),                         # plain sweat set
          ("bot-sweat", None, "track", ["legs", "tongue", "bow"], dict(of="bot-jog", seam=[0, 0, 4])),
          ("top-kit", None, "track", ["upper"], dict(of="top-tee", seam=[.016, .0125, 5])),                             # football kit: shirt with the number 10, shorts with two stripes
          ("bot-kit", None, "track", [], dict(of="bot-shorts", seam=[.020, 0, 1]))]
