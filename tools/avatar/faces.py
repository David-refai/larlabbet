"""The choices for the face, as small moves of the same points (morphs): face shapes, eyes, noses, mouths, chins and a blink.
The weights are measured on the base mesh (V0), the moves are made on the girl's face and then go through `finish` like everything else."""
from marks import *
Y0, ZZ = V0[:, 1], V0[:, 2]; FRONT = ss(-.03, -.075, Y0); LOWER = inset(46, 48) & ~inset(44, 47); UPPER = inset(44, 47) & ~inset(46, 48); SLIT_Z, CORNER = 1.3777, .0300
def mouth(X, open=0., wide=1., smile=0., skew=0., full=1.):
    """open = laughing, smile = corners up or down, skew = a lopsided smile, full = thicker lips"""
    X = X.copy(); d = ZZ - SLIT_Z - .0012 * ss(.6, 1.1, X0 / CORNER); m = np.exp(-(X0 / .050) ** 6) * np.exp(-np.abs(d / .022) ** 3) * FRONT; m = np.where(INMOUTH, np.maximum(m, FRONT), m); u = np.minimum(X0 / CORNER, 1.35); g = np.maximum(1 - (X0 / CORNER) ** 2, 0) ** .75
    X[:, 0] += X[:, 0] * (wide - 1) * m; X[:, 2] += smile * (u ** 2 - .25) * m; X[:, 1] += np.maximum(smile, -.002) * .5 * ss(.5, 1, u) * m; X[:, 2] += skew * np.tanh(V0[:, 0] / .018) * u * m * np.where(V0[:, 0] > 0, 1, .35)
    lip = np.exp(-np.abs(d / np.where(d > 0, .0095, .0125)) ** 4) * fall(X0, .023, .035) * FRONT * ~INMOUTH; X[:, 2] += d * (full - 1) * lip; X[:, 1] -= .0045 * (full - 1) * lip * np.exp(-((np.abs(d) - .004) / .006) ** 2)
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
def nose(X, out=0., down=0., wide=0., wing=0., bridge=0., scan=0.):
    """out and down = where the tip goes, wide = nostrils further apart, bridge = higher or lower, scan = how much of the young man's nose"""
    D = np.zeros_like(X); w = _nz + _wing * .8; D[:, 1] -= out * w + bridge * _bridge; D[:, 2] -= down * np.minimum(w, 1); D[:, 0] += SIDE * wide * _wing; D[:, 1] -= wing * _wing
    if scan: k = fall(np.hypot(X0 / .026, (ZZ - 1.424) / .034), .55, 1.15) * FRONT * ~EYELID * ~RIM; D += lap(M - G, E0, CALM, 40) * (scan * k)[:, None]
    return X + lap(D, E0, .8 * FRONT * ~INMOUTH, 4)
def roundface(): return jaw(smile(like(K, .75), 1.35), cheek=.0050, side=.0035, chin=.10, long=-.0040)
FACES = {1: lambda: finish(roundface(), high=1.9), 2: lambda: finish(jaw(girl(), slim=.075, long=.0050, cheek=-.0015)), 3: lambda: finish(jaw(boy(.55), side=.0035, square=.0030), high=1.9), 4: lambda: finish(jaw(girl(), cheek=.0050, side=-.0050, point=.13, long=.0020))}
EYES = {1: dict(wide=1.34, high=1.42, up=.0016, tilt=.0030), 2: dict(wide=1.36, high=1.16, up=.0008, tilt=.0012), 3: dict(wide=1.14, high=1.98, up=.0026), 4: dict(wide=1.26, high=1.50, up=.0014, tilt=-.0040), 5: dict(wide=1.02, high=1.42, up=.0010)}
NOSES = {1: dict(out=.0050, down=.0062, bridge=.0042), 2: dict(wide=.0072, out=-.0004, wing=.0034), 3: dict(out=.0020, down=-.0064, bridge=-.0030), 4: dict(scan=1., bridge=.0055, out=.0040, wide=.0030, down=.0016)}
MOUTHS = {1: dict(open=1., wide=1.10, smile=.0022), 2: dict(smile=-.0062, wide=.95), 3: dict(skew=.0050, smile=-.0028, wide=.98), 4: dict(full=1.45, smile=-.0024, wide=.97), 5: dict(wide=.74, full=1.12, smile=-.0020)}
CHINS = {1: dict(point=.17, long=.0060), 2: dict(chin=.20, long=-.0030, square=.0030), 3: dict(chin=.28, square=.0075, long=.0015), 4: dict(chin=.10, long=.0075)}
def shut(P):
    """the upper lids go down to the lower ones and stay on the eyeball"""
    q = (P * MIR - EYEC) / EYER; r = np.linalg.norm(q, axis=1); x, z = q[:, 0], q[:, 2]; i = lidloop(2); e = q[i]; a, b = np.argmin(e[:, 0]), np.argmax(e[:, 0]); mid = np.interp(e[:, 0], [e[a, 0], e[b, 0]], [e[a, 2], e[b, 2]]); edge = lambda s: (lambda m: (lambda o: (m[o, 0], m[o, 2]))(np.argsort(m[:, 0])))(e[(e[:, 2] - mid) * s >= -1e-9])
    top, bot = np.interp(x, *edge(1)), np.interp(x, *edge(-1)); goal = bot - .02; near = (r < 1.75) & (q[:, 1] < .1); f = np.where(z >= top - .02, fall(z - top, -.02, .80), np.where(z > (top + bot) / 2, 1., 0.)) * ss(1.04, .86, np.abs(x - (e[a, 0] + e[b, 0]) / 2) / ((e[b, 0] - e[a, 0]) / 2)) * near; nz = z + (goal - top) * f
    h = np.hypot(x, nz); y = np.where(near & (h < r * .995), -np.sqrt(np.maximum(r ** 2 - h ** 2, 1e-12)), q[:, 1]); y = q[:, 1] + (y - q[:, 1]) * near * fall(r, 1.25, 1.7); return np.c_[x, y, nz] * EYER * MIR + EYEC * MIR
def morphs():
    """name -> the whole face with that choice"""
    out = {f"face{k}": f() for k, f in FACES.items()}; out.update({f"eye{k}": finish(girl(), **v) for k, v in EYES.items()}); out.update({f"nose{k}": finish(nose(girl(), **v)) for k, v in NOSES.items()}); out.update({f"mouth{k}": finish(mouth(girl(), **v)) for k, v in MOUTHS.items()}); out.update({f"chin{k}": finish(jaw(girl(), **v)) for k, v in CHINS.items()}); return out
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
