"""The choices for the face, as small moves of the same points (morphs): face shapes, eyes, noses, mouths, chins and a blink.
The weights are measured on the base mesh (V0), the moves are made on the girl's face and then go through `finish` like everything else."""
from scipy.spatial import cKDTree
from marks import *
from scipy.interpolate import RegularGridInterpolator
Y0, ZZ = V0[:, 1], V0[:, 2]; FRONT = ss(-.03, -.075, Y0); LOWER = inset(46, 48) & ~inset(44, 47); UPPER = inset(44, 47) & ~inset(46, 48); SLIT_Z, CORNER = 1.3777, .0300
def mouth(X, open=0., wide=1., smile=0., skew=0., full=1., up=1., lo=1., bow=0., mid=0., pout=0.):
    """open = laughing, smile = corners up or down, skew = a lopsided smile (the expression, MOUTHS); the shape of the lips themselves (LIPS):
    full = thicker lips, up / lo = only the upper / lower lip thicker, bow = a clearer Cupid's bow (two peaks on the upper lip, a dip between them),
    mid = the fullness gathered in the middle with thin corners (+) or the same all along (-), pout = the lips further forwards.
    The cheek beside the mouth gives way slowly (`m`): let go too close to the corner, a wide mouth pushes up a fold there"""
    X = X.copy(); d = ZZ - SLIT_Z - .0012 * ss(.6, 1.1, X0 / CORNER); m = fall(X0, .030, .085) * np.exp(-np.abs(d / .022) ** 3) * FRONT; m = np.where(INMOUTH, np.maximum(m, FRONT), m); u = np.minimum(X0 / CORNER, 1.35); g = np.maximum(1 - (X0 / CORNER) ** 2, 0) ** .75
    X[:, 0] += SIDE * np.minimum(X0, .034) * (wide - 1) * m; X[:, 2] += smile * (u ** 2 - .25) * m; X[:, 1] += np.maximum(smile, -.002) * .5 * ss(.5, 1, u) * m; X[:, 2] += skew * np.tanh(V0[:, 0] / .018) * u * m * np.where(V0[:, 0] > 0, 1, .35)
    lip = np.exp(-np.abs(d / np.where(d > 0, .0115, .0145)) ** 4) * fall(X0, .023, .035) * FRONT * ~INMOUTH; f = full * np.where(d > 0, up, lo) - 1 + mid * (np.exp(-(X0 / .013) ** 2) - .35) * lip
    X[:, 2] += d * f * lip; X[:, 1] -= (.0045 * f + pout) * lip * np.exp(-((np.abs(d) - .004) / .006) ** 2)
    X[:, 2] += bow * np.clip(d / .009, 0, 1.2) * (np.exp(-((X0 - .0080) / .0050) ** 2) - .9 * np.exp(-(X0 / .0032) ** 2)) * lip                                 # the two peaks of the upper lip and the dip between them
    if open:
        lo = np.where(INMOUTH, 1., np.exp(-np.maximum(-d - .010, 0) / .020)) * LOWER * FRONT; hi = np.where(INMOUTH, 1., np.exp(-np.maximum(d - .007, 0) / .008)) * UPPER * FRONT
        X[:, 2] += open * (-.0150 * g ** .8 * lo + .0028 * g * hi); X[:, 1] += open * .0018 * g * lo; X[:, 2] -= open * .0045 * LOWER * ~INMOUTH * ss(1.368, 1.350, ZZ) * fall(X0, .03, .07) * ss(.02, -.05, Y0)
    return X
def jaw(X, cheek=0., side=0., chin=0., long=0., slim=0., square=0., point=0.):
    """cheek = rounder cheeks, side = wider jaw, chin = wider chin, long = chin further down, slim = the whole face narrower, square = corners beside the chin"""
    D = np.zeros_like(X); f = ss(.045, -.01, Y0) * ss(1.300, 1.325, ZZ + .4 * np.maximum(-Y0 - .03, 0)) * ~EAR; keep = 1 - np.exp(-(X0 / .012) ** 2)
    D[:, 0] += SIDE * f * keep * (cheek * np.exp(-((ZZ - 1.392) / .034) ** 2) * ss(.03, .07, X0) + side * np.exp(-((ZZ - 1.362) / .026) ** 2) * ss(.025, .06, X0) + square * np.exp(-((ZZ - 1.340) / .016) ** 2) * np.exp(-((X0 - .036) / .020) ** 2))
    D[:, 0] += X[:, 0] * f * (chin * ss(1.372, 1.345, ZZ) * fall(X0, .035, .07) - slim * ss(1.475, 1.41, ZZ) - point * ss(1.40, 1.345, ZZ)); D[:, 1] -= f * cheek * .35 * np.exp(-((ZZ - 1.392) / .03) ** 2 - ((X0 - .05) / .025) ** 2)
    D[:, 2] -= f * long * ss(1.370, 1.342, ZZ) * fall(X0, .028, .075); lips = ss(1.360, 1.368, ZZ) * ss(1.402, 1.394, ZZ) * fall(X0, .032, .044) * FRONT; return X + lap(D, E0, ~INMOUTH * (1 - lips), 8)
_nz = np.exp(-((ZZ - 1.412) / .013) ** 2 - (X0 / .015) ** 2) * FRONT; _wing = np.exp(-((ZZ - 1.407) / .011) ** 2 - ((X0 - .0145) / .008) ** 2) * FRONT; _bridge = np.exp(-(X0 / .009) ** 2) * ss(1.414, 1.424, ZZ) * ss(1.462, 1.446, ZZ) * FRONT
_TIP = int(np.argmin(np.where(X0 < .004, Y0, 9.))); _TY = Y0[_TIP]; _AHEAD = ss(_TY + .034, _TY + .016, Y0)          # the tip of the nose, and the skin well in front of the cheeks
_lobe = np.exp(-((ZZ - 1.4150) / .0095) ** 2 - (X0 / .0125) ** 2) * FRONT * _AHEAD                                       # the round end of the nose
_low = np.exp(-((ZZ - 1.4090) / .0150) ** 2) * fall(X0, .021, .036) * FRONT * ss(_TY + .046, _TY + .024, Y0)            # tip and wings together: the lower nose
_hump = np.exp(-((ZZ - 1.4375) / .0085) ** 2 - (X0 / .0105) ** 2) * FRONT; _ridge = ss(1.414, 1.426, ZZ) * ss(1.466, 1.448, ZZ) * fall(X0, .010, .024) * FRONT
_hole = np.exp(-((ZZ - 1.4040) / .0060) ** 2 - ((X0 - .0110) / .0070) ** 2) * FRONT                                       # the skin round the nostrils, seen from below
_hang = np.exp(-((ZZ - 1.4140) / .0110) ** 2 - (X0 / .0170) ** 2) * FRONT * _AHEAD                                         # the end and the skin beside it, for a hanging end
_whole = fall(np.hypot(X0 / .026, (ZZ - 1.424) / .034), .55, 1.15) * FRONT * ~EYELID * ~RIM
def nose(X, out=0., down=0., wide=0., wing=0., bridge=0., scan=0., bulb=0., width=0., flare=0., hump=0., hook=0., broad=0., size=0., flat=0.):
    """out and down = where the tip goes, wide = nostrils further apart, bridge = higher or lower, scan = how much of the young man's nose.
    The real kinds of nose (David 2026-12-23: not only higher or lower) use the rest: bulb = a bigger, rounder end (fleshy), width = the whole lower nose wider (share),
    flare = the wings bent out round the nostrils, hump = a bump on the bridge (Roman, hawk), hook = the end bent down over the nostrils,
    broad = the bridge wider (share), size = the whole nose bigger or smaller round its root (share), flat = the end pressed back towards the face"""
    D = np.zeros_like(X); w = _nz + _wing * .8; D[:, 1] -= out * w + bridge * _bridge; D[:, 2] -= down * np.minimum(w, 1); D[:, 0] += SIDE * wide * _wing; D[:, 1] -= wing * _wing
    if scan: k = fall(np.hypot(X0 / .026, (ZZ - 1.424) / .034), .55, 1.15) * FRONT * ~EYELID * ~RIM; D += lap(M - G, E0, CALM, 40) * (scan * k)[:, None]
    t = X[_TIP]; R = np.zeros_like(X)                                                                         # the real kinds: smoothed further, so no fold shows where a move ends
    if bulb: R += (X - (t + [0, .011, -.001])) * (bulb * _lobe)[:, None]
    if width: R[:, 0] += (X[:, 0] - t[0]) * width * _low
    if flare: f = _wing * ss(.004, .012, X0); R[:, 0] += SIDE * flare * f; R[:, 1] -= .45 * flare * f; R[:, 2] += .25 * flare * _hole
    if hump: R[:, 1] -= hump * _hump
    if hook: h = _hang * ss(1.402, 1.414, ZZ); R[:, 2] -= hook * h; R[:, 1] -= .3 * hook * h
    if broad: R[:, 0] += (X[:, 0] - t[0]) * broad * _ridge
    if flat: R[:, 1] += flat * _low * (.4 + .6 * _lobe)
    if size: R += (X - (t + [0, .024, .014])) * (size * _whole)[:, None]
    D += lap(R, E0, .8 * FRONT * ~INMOUTH, 10)
    return X + lap(D, E0, .8 * FRONT * ~INMOUTH, 4)
# ---------- the outline of the face, seen from the front ----------
_ZK = np.array([1.300, 1.310, 1.320, 1.330, 1.340, 1.350, 1.360, 1.370, 1.380, 1.390, 1.400, 1.420, 1.440, 1.460, 1.480, 1.500])
_HW = np.array([.071, .055, .049, .049, .050, .063, .072, .080, .086, .089, .093, .100, .102, .106, .109, .113])   # half the girl's width at these heights
LEVELS = dict(chin=1.338, jaw=1.356, mouth=1.378, cheek=1.398, bone=1.425, eye=1.455, temple=1.490)
def outline(X, w=None, long=0., full=0., under=0., hollow=0., bone=0., round=0.):
    """w = {level: how far the edge of the face goes out (+) or in (-) there, in m}; long = the chin further down; full = cheeks further forwards;
    under = a soft roll under the chin; hollow = cheeks in under the cheekbones; bone = cheekbones out and forwards; round = the whole chin wider, so the jaw ends in a U and not a V. The middle (eyes, nose, mouth) stays as it is."""
    w = w or {}; ZB = ZZ + .4 * np.maximum(-Y0 - .03, 0); f = ss(.07, .00, Y0) * ss(1.300, 1.322, ZB) * ~EAR; ks = sorted(LEVELS.items(), key=lambda q: q[1])
    zs = np.r_[1.300, [z for _, z in ks], 1.52]; dx = np.r_[0, [w.get(k, 0.) for k, _ in ks], 0]; r = X0 / np.interp(ZZ, _ZK, _HW); hi = ss(1.405, 1.435, ZZ); reach = ss(.42, 1.0, r) * (1 - hi) + ss(.78, 1.0, r) * hi                                    # beside the eyes only the very edge moves
    D = np.zeros_like(X); D[:, 0] = SIDE * f * reach * np.interp(ZZ, zs, dx)
    D[:, 0] += SIDE * f * (bone * np.exp(-((ZZ - 1.425) / .016) ** 2) * ss(.55, .95, r) - hollow * np.exp(-((ZZ - 1.392) / .015) ** 2) * ss(.45, .9, r) * ss(-.07, -.02, Y0))
    D[:, 1] -= f * (full * np.exp(-((ZZ - 1.392) / .028) ** 2) * np.exp(-((r - .62) / .30) ** 2) + bone * .5 * np.exp(-((ZZ - 1.425) / .014) ** 2) * np.exp(-((r - .72) / .2) ** 2) - hollow * .6 * np.exp(-((ZZ - 1.390) / .016) ** 2) * np.exp(-((r - .7) / .22) ** 2))
    D[:, 2] -= f * long * ss(1.385, 1.338, ZZ) * fall(r, .9, 1.3)
    D[:, 0] += X[:, 0] * f * round * ss(1.372, 1.336, ZZ)
    if under: g = ss(.02, -.02, Y0) * np.exp(-((ZZ - 1.336) / .010) ** 2) * fall(X0, .035, .070) * ~EAR; D[:, 1] -= under * .4 * g; D[:, 2] -= under * g
    lips = ss(1.360, 1.368, ZZ) * ss(1.402, 1.394, ZZ) * fall(X0, .032, .044) * FRONT; eye = np.exp(-((ZZ - 1.462) / .022) ** 2) * fall(X0, .065, .085) * FRONT
    return X + lap(D, E0, ~INMOUTH * (1 - lips) * (1 - eye) * .9, 44) * ss(1.285, 1.315, ZB)[:, None]                                    # the neckline stays where it is, or the skin would come through the collar
# ---------- the ten faces after David's sheet of 2026-12-30: the edge of the face is measured and laid where the sheet has it ----------
EDGE_D = np.array([.05, .10, .16, .23, .31, .40, .50, .61, .73, .86])          # heights above the edge of the chin, in half head widths
_TQ = quads2tris(V0, Q); _EQ = np.unique(np.sort(np.r_[_TQ[:, [0, 1]], _TQ[:, [1, 2]], _TQ[:, [2, 0]]], 1), axis=0); _EQ = _EQ[(~EAR)[_EQ].all(1)]
_lids = np.flatnonzero((RIM | EYELID) & ~INMOUTH); _far, _lid = cKDTree(V0[_lids]).query(V0); _lid = _lids[_lid]
def eyesback(Y, X):
    """the skin round the eyes back to where it was in X, less and less over 3.5 cm: a wide face drew the outer corner out to a little wing. Holding it still while the cheek moves gives a dent under the eye instead"""
    return Y - lap((Y - X)[_lid] * ss(.036, .003, _far)[:, None], E0, ss(.004, .012, _far) * .8, 10)
def halfwidth(X, z, front=9.):
    """half the width of the head at the height z, the ears not counted; front = only the skin in front of that y (the chin before the neck)"""
    a, b = X[_EQ[:, 0]], X[_EQ[:, 1]]; c = (a[:, 2] - z) * (b[:, 2] - z) < 0; a, b = a[c], b[c]; p = a + ((z - a[:, 2]) / (b[:, 2] - a[:, 2]))[:, None] * (b - a); p = p[p[:, 1] < front]
    return np.abs(p[:, 0]).max() if len(p) else 0.
def heights(X):
    """the heights of the eyes, the mouth, the edge of the chin and the top of a grown head, and half its greatest width"""
    m = X[INMOUTH & (X0 < .004)]; m = m[np.argmin(m[:, 1]), 2]; e = X[RIM][:, 2].mean(); c = X[(X0 < .004) & (X[:, 1] < -.085) & (X[:, 2] > m - .13) & ~INMOUTH & (X[:, 2] < m), 2].min(); t = X[~EAR, 2].max()
    return e, m, c, t, max(halfwidth(X, z) for z in np.linspace(e + .05, t - .05, 12))
def edge(X, share, length, form=(), under=0.):
    """share = half the width of the face at EDGE_D, as a share of half the head's width; length = from the eyes to the chin, as a share of the head's width: all below the eyes is drawn out alike, the nose and the
    mouth too, so a longer face gets more cheek and not only more chin. The edge is moved, measured and moved again until it is there (beside the eyes a little less, see eyesback). The numbers are read off the sheet from the chin upwards, so every jaw and chin keeps
    the slope it has there; our face is shorter from the eyes to the chin than the sheet's (David wanted the head no longer), and ends at the eyes with a little less cheek.
    form = what a front view only shows as light, the cheeks above all: (height as in EDGE_D, how far out as a share of the face's half width there, how far out (+) or in (-) along the skin in m, how high, how wide)"""
    share = np.asarray(share, float); e, m, c, top, H = heights(X); X = X.copy(); ZB = ZZ + .4 * np.maximum(-Y0 - .03, 0); hold = ss(1.285, 1.315, ZB); lips = ss(1.360, 1.368, ZZ) * ss(1.402, 1.394, ZZ) * fall(X0, .032, .044) * FRONT
    e0 = e - .012; k = 2 * H * length / (e - c); u = np.maximum(e0 - X[:, 2], 0); D = np.zeros_like(X); D[:, 2] = -(k - 1) * (e - c) / (e0 - c) * u * u / (u + .010) * ss(.075, -.035, Y0) * ~EAR * ss(1.300, 1.335, ZB); X = X + lap(D, E0, .9 * ~INMOUTH, 6)
    e, m, c = heights(X)[:3]; X1 = X; X = outline(X, under=under); zs = c + EDGE_D * H; want = share * H; d, r = (X[:, 2] - c) / H, np.abs(X[:, 0]) / np.interp(X[:, 2], zs, want); v = np.zeros(len(X))
    for d0, r0, out, sd, sr in form: v += out * np.exp(-((d - d0) / sd) ** 2 - ((r - r0) / sr) ** 2)
    X = X + lap(normals(X, _TQ) * (v * ss(.03, -.02, Y0) * ~EAR * ~INMOUTH * ss(-.05, .05, d))[:, None], E0, ~INMOUTH * (1 - lips) * .7, 6)
    ask = np.zeros(len(share)); back = ss(.060, -.015, Y0) * ~EAR; eye = np.exp(-((X[:, 2] - e) / .024) ** 2) * fall(X0, .065, .085) * FRONT; Y = X
    neck = ss(-.030, -.070, X[:, 1]) + (1 - ss(-.030, -.070, X[:, 1])) * ss(c + .012, c + .045, X[:, 2])                                  # the neck behind the chin keeps its width
    for _ in range(9):
        c = heights(Y)[2]; zs = c + EDGE_D * H; have = np.array([halfwidth(Y, z, -.045 if d < .36 else .02) for z, d in zip(zs, EDGE_D)]); ask = np.where(zs < e - .010, ask + .8 * (want - have), 0)
        z = X[:, 2]; kz, kd, kh = np.r_[c - .012, zs, max(e, zs[-1]) + .03, 2.], np.r_[ask[0] * .6, ask, 0, 0], np.r_[have[0] * .8, have, H, H]
        r = np.abs(X[:, 0]) / np.interp(z, kz, np.maximum(kh, .02)); low = ss(m - .1 * (m - c), m - .55 * (m - c), z); reach = ss(.45, 1.02, r) * (1 - low) + np.minimum(r, 1.) * low
        D = np.zeros_like(X); D[:, 0] = SIDE * np.interp(z, kz, kd) * reach * back * neck; Y = X + lap(D, E0, ~INMOUTH * (1 - lips) * (1 - eye) * .8, 14) * hold[:, None]
    return eyesback(Y, X1)
LONGER = .045          # all nine a little longer from the eyes to the chin, as a share of the head's width: David chose it on 2026-12-30 before the shorter one (0)
def S(share, length, **k):
    """a finished face with this edge: made after the head has been joined to the neck, so a longer chin or a double chin is not lost there, and before the eyes, so they lie the same on it.
    Every shape starts from the same girl, so the eyes, the nose and the mouth are alike in all ten and only the pupil's own choices change them"""
    return finish(girl(), then=lambda q: edge(q, share, length + LONGER, **k))
# from the chin upwards, at EDGE_D
# No cheek comes out past the edge above it (David, 2026-12-30: no cheeks that swell like balloons): the numbers never get smaller upwards. 6 was the pear (Päron), which he crossed out; the number stays empty, and a saved 6 becomes 8 (look.ts)
FACES = {1: lambda: S([.26, .42, .56, .67, .77, .84, .89, .91, .925, .94], .53, form=[(.62, .58, .006, .26, .26)]),                                   # 2 on the sheet: round, full cheeks beside the nose and the mouth
         2: lambda: S([.21, .32, .40, .46, .52, .58, .64, .70, .76, .80], .605, form=[(.90, .70, .004, .14, .20), (.52, .74, -.004, .18, .20)]),        # 8: narrow, a V down to a small chin, the cheekbones high
         3: lambda: S([.32, .46, .57, .67, .76, .83, .875, .90, .91, .925], .595, form=[(.42, .80, .003, .16, .16), (.62, .62, -.004, .22, .16)]),        # 3: square, flat cheeks that end in the corners of the jaw
         4: lambda: S([.15, .25, .36, .48, .60, .72, .81, .88, .93, .95], .570, form=[(.80, .62, .011, .20, .24)]),                                    # 4: a heart, soft apples high up over a small pointed chin
         5: lambda: S([.26, .38, .48, .56, .64, .71, .77, .82, .86, .89], .615, form=[(.62, .70, -.005, .24, .20)]),                                   # 6: long, straight and flat cheeks
         7: lambda: S([.25, .35, .42, .49, .57, .66, .76, .85, .92, .955], .600, form=[(.92, .80, .014, .12, .17), (.52, .72, -.017, .17, .17)]),        # 5: a diamond, cheekbones that stand out and the cheeks in under them
         8: lambda: S([.38, .54, .66, .76, .84, .89, .915, .92, .94, .97], .57, form=[(.60, .56, .005, .28, .28), (.28, .56, .004, .14, .28)], under=.016),   # 9: chubby, full cheeks all over, a soft double chin
         9: lambda: S([.29, .42, .52, .60, .68, .76, .83, .87, .89, .90], .605, form=[(.92, .78, .013, .12, .18), (.58, .70, -.024, .17, .16), (.40, .94, .006, .12, .12)])}   # 10: angular, sharp cheekbones, hollow cheeks, a strong jaw
NOSES = {1: dict(out=.0050, down=.0062, bridge=.0042), 2: dict(wide=.0072, out=-.0004, wing=.0034), 3: dict(out=.0020, down=-.0064, bridge=-.0030), 4: dict(scan=1., bridge=.0055, out=.0040, wide=.0030, down=.0016),
         5: dict(bulb=1.10, width=.22, flare=.0020, out=.0025),                                                              # fleshy: a big round end, the most common nose
         6: dict(width=.85, flare=.0050, broad=1.0, bridge=-.0060, flat=.0050, bulb=.35),                                    # flat and wide: low broad bridge, wide base
         7: dict(width=.55, bridge=-.0020, down=.0050, size=.12, hook=.0020, flare=.0035),                                   # long and wide (Lång och bred): long, low bridge, wide base, the end hanging
         8: dict(hump=.0130, bridge=.0070, out=.0040, down=.0040, size=.10),                                                  # Roman: a high bridge with a soft bump
         9: dict(hump=.0120, bridge=.0080, hook=.0130, out=.0050, size=.14),                                                  # hawk: a strong bump, the end bent down
         10: dict(out=-.0030, down=-.0030, width=-.14, bulb=.45),                                                              # button: small and round
         11: dict(bridge=.0100, broad=-.22, width=-.12, out=.0030),                                                          # straight (Greek): a straight line from the brow, narrow
         12: dict(flare=.0090, width=.30, down=-.0025)}                                                                      # wide nostrils: the wings bent out
# the painted nostrils for each nose: further apart (share), higher (share of the picture), bigger (share), rounder (share)
NOSTRILS = {6: [1, 0, 1.45, 1.35], 7: [1, 0, 1.25, 1.15], 12: [1, 0, 1.65, 1.40], 5: [1, 0, 1.15, 1.1], 10: [1, 0, .85, 1]}
MOUTHS = {1: dict(open=1., wide=1.10, smile=.0022), 2: dict(smile=-.0062, wide=.95), 3: dict(skew=.0050, smile=-.0028, wide=.98), 4: dict(smile=.0048, wide=1.07), 5: dict(smile=-.0100, wide=.96)}      # the expression: smiling, laughing, calm, lopsided, broad smile, serious
LIPS = {1: dict(full=1.85, wide=.98, pout=.0010), 2: dict(full=.50, wide=1.03, mid=-.4), 3: dict(wide=1.21, full=1.05), 4: dict(wide=.75, full=1.15), 5: dict(up=1.75, lo=1.25, bow=.0030, mid=.6, wide=.92),          # the lips' own shape, the same with every expression: full, thin, wide, small, heart,
        6: dict(lo=2.0, up=.85, pout=.0006), 7: dict(up=2.0, lo=.95, pout=.0006), 8: dict(wide=.80, full=1.70, mid=1.0, pout=.0020), 9: dict(bow=.0040, up=1.25), 10: dict(wide=1.18, full=1.75, pout=.0010), 11: dict(full=.72, mid=-.7, bow=-.0012, wide=1.06)}   # fuller lower, fuller upper, round, clear bow, wide and full, straight
def chin(X, w=0., point=0., long=0., fwd=0., ball=0., square=0.):
    """only the chin itself, below the mouth: w = narrower (-) or wider (+), point = narrower towards its tip, long = further down, fwd = forwards (+) or back (-),
    ball = a small round bump on its front, square = corners beside it. It is the same move on every face shape, so it adds to any of them"""
    D = np.zeros_like(X); f = FRONT * ss(1.300, 1.322, ZZ + .4 * np.maximum(-Y0 - .03, 0)) * ~EAR; c = ss(1.374, 1.342, ZZ) * fall(X0, .032, .070) * f; low = ss(1.362, 1.334, ZZ) * f
    D[:, 0] += X[:, 0] * (w * c - point * low * fall(X0, .04, .075)); D[:, 2] -= long * c * fall(X0, .026, .060); D[:, 1] -= fwd * c * fall(X0, .022, .055)
    D[:, 1] -= ball * np.exp(-(X0 / .016) ** 2 - ((ZZ - 1.350) / .010) ** 2) * f; D[:, 0] += SIDE * square * np.exp(-((ZZ - 1.340) / .014) ** 2) * np.exp(-((X0 - .030) / .014) ** 2) * f
    lips = ss(1.360, 1.368, ZZ) * ss(1.402, 1.394, ZZ) * fall(X0, .032, .044) * FRONT; return X + lap(D, E0, ~INMOUTH * (1 - lips) * .8, 14)
CHINS = {1: dict(point=.55, w=-.18, long=.0090),                    # Spetsig: narrow, ends in a point
         2: dict(w=-.12, ball=.0090, fwd=.0020, long=.0030, point=-.10),        # Rund: small and round
         3: dict(w=.30, square=.0090, long=.0015),                  # Bred: broad, square corners
         4: dict(w=-.08, long=.0040),                               # Grop: the dimple is painted (paint.ts)
         5: dict(w=-.36, long=-.0080, fwd=-.0015),                  # Liten: small and short
         6: dict(w=-.22, long=.0170, point=.15),                    # Lång: long and narrow
         7: dict(w=-.06, fwd=.0120, long=.0040, ball=.0025),        # Framskjuten: comes forwards
         8: dict(w=-.10, fwd=-.0130, long=-.0030)}                  # Tillbakadragen: lies back under the mouth
# ---------- cheekbones, jawline and dimples: one more choice each, made as `chin…` moves so everything worn on the head follows them like a chin ----------
def cheekbone(X, out=0., fwd=0., up=0., hollow=0., apple=0.):
    """out and fwd = the cheekbone further out and forwards, up = it sits higher, hollow = a soft hollow below it, apple = the round front of the cheek when one smiles"""
    D = np.zeros_like(X); f = ss(.06, -.01, Y0) * ~EAR; r = X0 / np.interp(ZZ, _ZK, _HW); zb = 1.426 + up; g = np.exp(-((ZZ - zb) / .015) ** 2) * np.exp(-((r - .80) / .22) ** 2) * f
    h = np.exp(-((ZZ - (zb - .030)) / .013) ** 2) * np.exp(-((r - .74) / .20) ** 2) * f; a = np.exp(-((ZZ - 1.404) / .014) ** 2 - ((X0 - .046) / .016) ** 2) * FRONT
    D[:, 0] += SIDE * (out * g - hollow * .5 * h); D[:, 1] -= fwd * g - hollow * h - apple * a; D[:, 2] += apple * .4 * a
    eye = np.exp(-((ZZ - 1.462) / .020) ** 2) * fall(X0, .065, .085) * FRONT; return X + lap(D, E0, ~INMOUTH * (1 - eye) * .9, 16)
_JAWA = [18, 32, 46, 60, 74, 86, 96, 106]                             # round the head: degrees from straight ahead, seen from a point between the ears
_JAWZ = [1.343, 1.344, 1.347, 1.353, 1.362, 1.370, 1.380, 1.394]     # height of the jaw's lower edge there, from beside the chin to the angle below the ear
def jawline(X, fill=0., front=.4, sharp=2., slim=0., tuck=0.):
    """made on the grown head (finish(..., then=)), as the neck join would take most of it away. From the cheek to the neck the head slopes in like a cone, without any edge.
    fill = how far that slope goes out towards the corner of a real jaw (0..1), most at the angle below the ear and `front` of it beside the chin; sharp = how tight the corner is;
    tuck = the skin under the jaw further up; slim = the lower face narrower towards the chin (a V)"""
    c = np.array([0., -.005]); P = X[:, :2] - c; r = np.linalg.norm(P, axis=1); a = np.degrees(np.arctan2(np.abs(P[:, 0]), -P[:, 1])); z = X[:, 2]; skin = ~EAR & ~INMOUTH; aa = np.clip(a, 10, 118)
    A = np.arange(10, 121, 4.); H = np.arange(1.330, 1.446, .005); sd = np.stack([np.sin(np.radians(A)), -np.cos(np.radians(A))], 1); tri = quads2tris(X, Q)
    tri = tri[skin[tri].all(1)]; tri = tri[(z[tri].min(1) < 1.46) & (z[tri].max(1) > 1.31)]; ray = Rays((X, tri))
    R = np.stack([.30 - ray.dist(np.c_[c + sd * .30, 0 * A + h], np.c_[-sd, 0 * A]) for h in H], 1); f = RegularGridInterpolator((A, H), np.clip(R, 0, .2), bounds_error=False, fill_value=None)
    at = lambda h: f(np.c_[aa, np.broadcast_to(h, aa.shape)]); ze = np.interp(aa, _JAWA, _JAWZ); zc, zb = 1.436, ze - .006
    C, B, E = np.c_[at(zc), 0 * r + zc], np.c_[at(zb), zb], np.c_[at(ze + .040), ze - .004]; q = np.c_[r, z]                                     # cheek, neck and the corner of the jaw, in the plane out from the middle
    u = np.clip(((q - C) * (B - C)).sum(1) / ((B - C) ** 2).sum(1), 0, 1)[:, None]; w = [(1 - u) ** 2, 2 * u * (1 - u) * sharp, u ** 2]; T = (w[0] * C + w[1] * E + w[2] * B) / sum(w)
    near = skin * ss(16, 34, a) * ss(108, 92, a) * (r > .02) * (np.abs(r - f(np.c_[aa, z])) < .02); on = near * ss(0, .06, u[:, 0]) * ss(1, .94, u[:, 0]) * (front + (1 - front) * ss(38, 78, a))
    M = (T - q) * (fill * on)[:, None]; M[:, 1] += tuck * near * np.exp(-((u[:, 0] - .97) / .16) ** 2) * ss(1.325, 1.345, z); M[:, 0] -= slim * r * near * ss(1.432, 1.375, z) * ss(1.330, 1.345, z) * ss(100, 62, a)
    D = np.c_[P / np.maximum(r, 1e-6)[:, None] * M[:, :1], M[:, 1]]; lips = ss(1.360, 1.368, ZZ) * ss(1.402, 1.394, ZZ) * fall(X0, .032, .044) * FRONT; return X + lap(D, E0, ~INMOUTH * (1 - lips) * .5, 2)
def dimples(X, deep=.0030):
    """two dimples, out from the corners of the mouth and a little lower, about under the middle of the eye: a small upright dent, as the cheek muscle pulls the skin in"""
    D = np.zeros_like(X); g = np.exp(-((X0 - .054) / .0050) ** 2 - ((ZZ - 1.371) / .0085) ** 2) * FRONT * ~INMOUTH; D[:, 1] += deep * g; D[:, 0] -= SIDE * deep * .25 * g; return X + lap(D, E0, .3 * FRONT * ~INMOUTH, 1)
CHEEKS = {1: dict(out=.0150, fwd=.0100, up=.005),                   # Höga: high cheekbones
          2: dict(out=.0170, fwd=.0100, hollow=.0100),              # Markerade: clear cheekbones, a soft hollow below
          3: dict(apple=.0120, fwd=.0020)}                          # Runda: round, soft cheeks
JAWS = {1: dict(fill=.42, front=.8, sharp=1.),                      # Mjuk: a soft, rounded jaw
        2: dict(fill=.55, front=.32, sharp=5., tuck=.007),         # Markerad: a clear edge along the jaw and an angle below the ear
        3: dict(fill=.34, front=.30, sharp=4.5, tuck=.004, slim=.10)}   # Smal: a slim jaw, a V towards the chin
def worn(V, P, MO, near=.012, far=.045):
    """what a piece worn on the head (a hijab, a hat) does with each face shape: it follows the skin under it, and further than `far` from the skin it stays put.
    V = its points, P = the skin's points, MO = the skin's moves by name -> {"face1": moves of V, ...}"""
    d, i = cKDTree(P).query(V, 8); w = 1 / np.maximum(d, 1e-4); w /= w.sum(1, keepdims=True); k = fall(d[:, 0], near, far)[:, None]
    return {n: (np.einsum("ij,ijk->ik", w, m[i]) * k).astype(np.float32) for n, m in MO.items() if n.startswith("face")}
def morphs():
    """name -> the whole face with that choice"""
    out = {f"face{k}": f() for k, f in FACES.items()}; out.update({f"eye{k}": finish(girl(), k) for k in range(1, len(EYES))}); out.update({f"nose{k}": finish(nose(girl(), **v)) for k, v in NOSES.items()}); out.update({f"mouth{k}": finish(mouth(girl(), **v)) for k, v in MOUTHS.items()}); out.update({f"lips{k}": finish(mouth(girl(), **v)) for k, v in LIPS.items()}); out.update({f"chin{k}": finish(chin(girl(), **v)) for k, v in CHINS.items()}); out.update({f"chinB{k}": finish(cheekbone(girl(), **v)) for k, v in CHEEKS.items()}); out.update({f"chinJ{k}": finish(girl(), then=lambda q, v=v: jawline(q, **v)) for k, v in JAWS.items()}); out["chinD1"] = finish(dimples(girl())); return out
def teeth(P):
    """the upper teeth and the tongue of a finished face with an open smile (seen only there): they follow the edges of its lips. b = 1 for the tongue"""
    def edge(m): i = np.where(m & (V0[:, 0] > -1e-6))[0]; i = i[np.argsort(P[i, 0])]; return lambda x: (np.interp(np.abs(x), P[i, 0], P[i, 1]), np.interp(np.abs(x), P[i, 0], P[i, 2]), P[i, 0].max())
    up, lo = edge(inset(44) & inset(47)), edge(inset(46) & inset(48)); w = up(0)[2] * .80; u, v = np.linspace(-1, 1, 65), np.linspace(0, 1, 7); U, W_ = np.meshgrid(u, v, indexing="ij"); gap = np.abs(np.sin(U * 4 * np.pi)); y, z, _ = up(U * w); far = np.abs(U)
    V1 = np.stack([U * w, y + .0042 + .0050 * far ** 2 + .0010 * W_ ** 2 + .0007 * (1 - gap) ** 6, z + .0060 - W_ * (.0142 - .0062 * far ** 2) + .0010 * (1 - gap) ** 5 * W_], -1).reshape(-1, 3); grid = lambda n, m: np.array([q for i in range(n - 1) for j in range(m - 1) for q in ((i * m + j, i * m + j + 1, i * m + j + m + 1), (i * m + j, i * m + j + m + 1, i * m + j + m))])
    a, b = np.meshgrid(np.linspace(-1, 1, 25), np.linspace(0, 1, 13), indexing="ij"); r = np.sqrt(np.clip(1 - np.abs(a) ** 2.6, 0, 1)); y, z, _ = lo(0); V2 = np.stack([a * .0240, y + .0100 + .010 * a ** 2 + .030 * b, z - .0062 + .0120 * r * np.sin(np.pi * .5 * np.minimum(b / .55, 1)) ** .8 - .0016 * np.exp(-(a / .12) ** 2) * b ** .5], -1).reshape(-1, 3)
    f = lambda V, T, up: T if np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]).sum(0) @ up > 0 else T[:, ::-1]; T = np.r_[f(V1, grid(65, 7), np.array([0, -1., 0])), f(V2, grid(25, 13), np.array([0, 0, 1.])) + len(V1)]; k = np.r_[np.zeros(len(V1)), np.ones(len(V2))]
    ao = np.r_[((.62 + .38 * ss(1.02, .35, far)) * (.72 + .28 * ss(.35, .75, W_)) * (.86 + .14 * ss(0, .35, gap))).ravel(), (.72 + .28 * ss(.75, .1, b)).ravel()]; return np.r_[V1, V2], T, np.c_[ao, k, 0 * k, 0 * k]
def beard(P):
    """where a beard can grow: 0 = not at all, then from .05 at its upper edge (sideburns, cheeks, under the nose) to 1 at the lower edge under the chin"""
    from hair import C, angles
    az, th = angles(unit(P - C)); a = np.abs(az); top = np.interp(a, [0, 14, 20, 27, 34, 45, 57, 64, 69, 75, 86], [122, 123, 123.5, 124, 125, 125, 121, 114, 104, 96, 93]); low = np.interp(a, [0, 40, 70, 88], [152, 148, 138, 126]); return np.clip(.05 + .95 * (th - top) / (low - top), 0, 1) * (th > top) * fall(th, low + 2, low + 9) * fall(a, 85, 91)
