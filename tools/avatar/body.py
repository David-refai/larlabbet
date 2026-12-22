"""The avatar's body: head with face, torso, arms with hands, legs."""
import numpy as np
from sdf import *

HEAD = V(0, 1.30, 0)
EYE = V(.062, 1.293, .1); ER = .046
# sculpted with arms and legs held out, so sleeves and trouser legs never melt together; the poses lower them
SH, EL, WR = (.118, 1.012, -.008), (.273, .872, -.014), (.408, .741, .004)
HIP, KN, AN = (.06, .655, 0), (.090, .36, .006), (.112, .075, -.014)
DX = .042                                                                                              # feet and shoes are modelled at x=.07 and moved out
def in_arm(P): return np.abs(P[:, 0]) - .128 - np.maximum(1.0 - P[:, 1], 0) * .35                      # >0 on the arm's side

# ---------- head ----------
def eye_open(P, grow=0.0):
    """2D almond around the eye, <0 inside (mirrored)"""
    x = np.abs(P[:, 0]) - EYE[0]; y = P[:, 1] - EYE[1] - x * .10
    up = .0275 * np.sqrt(np.clip(1 - (x / .0425) ** 2, 0, 1)) ; lo = -.0235 * np.sqrt(np.clip(1 - (x / .0425) ** 2, 0, 1))
    inside = np.maximum(y - up, lo - y)
    return np.maximum(inside, np.abs(x) - .0425) - grow
def mouth_xy(P):
    x = P[:, 0]; y = P[:, 1] - 1.2015
    return x, y - 7.2 * x * x * np.where(np.abs(x) > .0, 1, 1)
def head_base(P, face=0, nose=0, full=True):
    """face: 0 oval, 1 round, 2 slim, 3 square; nose: 0 button, 1 longer, 2 wide"""
    Q = ax(P); q = Q - HEAD
    d = ell(q, (0, .047, -.012), (.157, .152, .168))
    jw, jh, ch = [(.133, .143, .078), (.144, .138, .092), (.122, .150, .064), (.137, .144, .099)][face]
    d = smin(d, ell(q, (0, -.035, .026), (jw, jh, .124)), .05)
    d = smin(d, ell(q, (0, -.105, .05), (ch + .014, .066, .082)), .055)
    d = smin(d, ell(q, (.072, -.062, .082), (.058 + (face == 1) * .008, .05, .054)), .05)          # cheeks
    d = smin(d, ell(q, (0, -.143, .088), (.03 + (face == 3) * .014, .022, .026)), .035)                       # chin
    d = smin(d, ell(q, (.04, .062, .082), (.085, .066, .062)), .06)                                       # forehead and brow, one soft shape
    # eye sockets
    d = smax(d, -ell(q, (.064, -.006, .178), (.05, .034, .034)), .04)
    # nose
    ny = [0, -.006, 0][nose]; nr = [.0185, .0172, .0205][nose]; ww = [.0155, .0135, .0215][nose]
    d = smin(d, cone(q, (0, .012, .118), (0, -.04 + ny, .148), .009, .0125), .03)
    n = smin(ball(q, (0, -.046 + ny, .158 + (nose == 1) * .005), nr), ell(q, (ww, -.051 + ny, .147), (.0115, .0095, .012)), .012)
    d = smin(d, n, .016)
    if full: d = smax(d, -ell(q, (.0085 + (nose == 2) * .003, -.0635 + ny, .157), (.0046, .0034, .006)), .005)
    return d
def mouth_masks(P):
    x, y = mouth_xy(P); front = step(.06, .1, P[:, 2]); w = np.clip(1 - (np.abs(x) / .05) ** 2.6, 0, 1)
    up = bump(y - .0068 - .0015 * bump(np.abs(x) - .011, .008), .0058) * w; lo = bump(y + .0088, .0074) * np.clip(1 - (np.abs(x) / .038) ** 2.4, 0, 1)
    line = bump(y, .0031) * np.clip(1.12 - (np.abs(x) / .052) ** 4, 0, 1) * front
    return up * front, lo * front, line
def head(P, face=0, nose=0, lid=True):
    d = head_base(P, face, nose); Q = ax(P)
    # lids: skin wrapped over the eyeball, with an almond opening
    d = smin(d, ell(Q, tuple(EYE), (ER + .0042, ER + .0036, ER + .0036)), .014)
    cut = np.maximum(eye_open(P), EYE[2] + .004 - P[:, 2])
    d = smax(d, -cut, .004)
    d = smax(d, -(np.linalg.norm(Q - EYE, axis=1) - ER - .0003), .0008)
    # a soft crease over the upper lid
    x = np.abs(P[:, 0]) - EYE[0]; y = P[:, 1] - EYE[1] - x * .1
    cr = bump(y - .0375 * np.sqrt(np.clip(1 - (x / .052) ** 2, .05, 1)), .0042) * step(.06, .1, P[:, 2]) * step(.05, .036, np.abs(x)); d = d + .0026 * cr
    u, l, m = mouth_masks(P); d = d - .0034 * u - .0046 * l + .0058 * m
    mx, my = mouth_xy(P); d = d + .0035 * bump(np.hypot(np.abs(mx) - .055, my), .007) * step(.05, .09, P[:, 2])   # smile corners
    # ears
    e = Q - V(.150, 1.283, -.012); R = rot(0, 28, -8)
    ear = ell(e, (.008, .004, 0), (.013, .041, .029), R); ear = smin(ear, ell(e, (.004, -.03, .004), (.011, .016, .014), R), .015)
    ear = smax(ear, -ell(e, (.021, .008, .007), (.012, .026, .017), R), .008); ear = smin(ear, ell(e, (.008, .002, .012), (.007, .012, .006), R), .008)
    return smin(d, ear, .010)
def neck(P): return cone(P, (0, 1.03, -.018), (0, 1.17, -.004), .053, .047)
def head_neck(P, **k):
    d = smin(head(P, **k), neck(P), .022)
    chest = ell(P, (0, 1.0, -.014), (.085, .042, .046)); return smin(d, chest, .04)

# ---------- torso, arms, legs ----------
TORSO = [(.60, .098, .078, -.002), (.655, .118, .083, -.006), (.70, .115, .078, -.004), (.78, .101, .069, 0), (.86, .108, .072, 0), (.94, .119, .073, -.004), (1.0, .118, .062, -.008), (1.04, .075, .052, -.012), (1.07, .055, .05, -.014)]
_torso = loft(TORSO, 2.25)
def arm(P, g=0.0):
    Q = ax(P); a = cone(Q, SH, EL, .041 + g, .032 + g); return smin(a, cone(Q, EL, WR, .032 + g, .0225 + g), .02)
def fingers(P):
    Q = ax(P); f = V(*WR) - V(*EL); f /= np.linalg.norm(f); w = V(*WR)
    side = V(0, 0, 1); nrm = np.cross(f, side); nrm /= np.linalg.norm(nrm); side = np.cross(nrm, f)     # nrm points to the body
    q = Q - w; L = np.stack([q @ f, q @ side, q @ nrm], 1)          # along, towards the thumb, towards the palm
    palm = ell(L, (.034, .001, .003), (.036, .031, .0165)); palm = smin(palm, cone(L, (-.02, 0, 0), (.02, 0, .001), .0225, .022), .02)
    d = palm
    for i, (s, ln, r) in enumerate([(.0225, .040, .0098), (.0078, .046, .0102), (-.0068, .043, .0099), (-.0205, .034, .0088)]):
        a = (.055 - abs(i - 1.3) * .003, s, .002); b = (a[0] + ln * .55, s * 1.12, .006); c = (b[0] + ln * .42, s * 1.1, .017)
        fg = smin(cone(L, a, b, r, r * .97), cone(L, b, c, r * .97, r * .86), .004); d = smin(d, fg, .0065)
    th = smin(cone(L, (.012, .018, .006), (.036, .041, .013), .0125, .0112), cone(L, (.036, .041, .013), (.060, .044, .019), .0112, .0096), .006)
    return smin(d, th, .012)
def leg(P, g=0.0):
    Q = ax(P); a = cone(Q, (.06, .645, -.002), KN, .067 + g, .044 + g); b = cone(Q, KN, AN, .042 + g, .027 + g); b = smin(b, ell(Q, (.098, .265, -.018), (.04 + g, .085, .042 + g)), .03)
    return smin(a, b, .025)
def foot(P):
    Q = ax(P) - V(DX, 0, 0); d = ell(Q, (.074, .03, .045), (.036, .03, .082)); d = smin(d, ell(Q, (.071, .034, -.02), (.029, .036, .034)), .03); return np.maximum(smin(d, cone(Q, (.07, .11, -.014), (.071, .05, -.016), .027, .03), .03), .004 - P[:, 1])
def body(P, g=0.0):
    d = _torso(P, g); d = smin(d, arm(P, g), .035); d = smin(d, leg(P, g), .02); return d
def body_skin(P):
    d = body(P); d = smin(d, fingers(P), .012); d = smin(d, foot(P), .02); return smin(d, neck(P), .035)

# ---------- skeleton ----------
BONES = [("hips", None, (0, .66, 0)), ("spine", "hips", (0, .76, 0)), ("chest", "spine", (0, .9, 0)), ("neck", "chest", (0, 1.06, -.014)), ("head", "neck", (0, 1.14, -.004)),
  ("armL", "chest", SH), ("foreL", "armL", EL), ("handL", "foreL", WR), ("armR", "chest", (-SH[0],) + SH[1:]), ("foreR", "armR", (-EL[0],) + EL[1:]), ("handR", "foreR", (-WR[0],) + WR[1:]),
  ("legL", "hips", HIP), ("shinL", "legL", KN), ("footL", "shinL", AN), ("legR", "hips", (-HIP[0],) + HIP[1:]), ("shinR", "legR", (-KN[0],) + KN[1:]), ("footR", "shinR", (-AN[0],) + AN[1:])]
ID = {b[0]: i for i, b in enumerate(BONES)}
SEG = {"hips": ((0, .60, 0), (0, .69, 0), .085), "spine": ((0, .75, 0), (0, .84, 0), .085), "chest": ((0, .92, 0), (0, 1.0, 0), .085), "neck": ((0, 1.07, -.014), (0, 1.12, -.006), .045), "head": ((0, 1.2, 0), (0, 1.4, 0), .13),
  "arm": (SH, EL, .03), "fore": (EL, WR, .025), "hand": (WR, (.482, .67, .006), .02), "leg": ((.062, .62, 0), KN, .05), "shin": (KN, AN, .03), "foot": ((.112, .05, 0), (.117, .02, .1), .025)}
def weights(P, only=None, p=5):
    W = np.zeros((len(P), len(BONES)), np.float32)
    for name, (a, b, r) in SEG.items():
        for s, suf in ((1, "L"), (-1, "R")) if name in ("arm", "fore", "hand", "leg", "shin", "foot") else ((1, ""),):
            if only and name not in only: continue
            a_, b_ = V(a[0] * s, a[1], a[2]), V(b[0] * s, b[1], b[2]); ab = b_ - a_; t = np.clip((P - a_) @ ab / (ab @ ab), 0, 1)
            d = np.linalg.norm(P - a_ - t[:, None] * ab, axis=1); W[:, ID[name + suf]] = np.maximum(d / r, .15) ** -p
    if not only or "leg" in only:                                 # a leg never follows the other side's leg
        side = step(-.02, .02, P[:, 0])
        for n in ("leg", "shin", "foot"): W[:, ID[n + "L"]] *= side; W[:, ID[n + "R"]] *= 1 - side
    # below the armpit a sleeve belongs to the arm and the side of a jumper to the body, even where they almost touch
    if not only or "arm" in only and "hips" in only:
        k = step(.014, -.014, arm(P) - _torso(P)); low = step(1.0, .90, P[:, 1]); side = step(-.02, .02, P[:, 0])
        for n in ("hips", "spine", "chest", "neck", "legL", "legR", "shinL", "shinR"): W[:, ID[n]] *= 1 - k * low
        for n in ("arm", "fore", "hand"):
            q = 1 - (1 - k) * (low if n == "arm" else 1); W[:, ID[n + "L"]] *= q * side; W[:, ID[n + "R"]] *= q * (1 - side)
    return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
