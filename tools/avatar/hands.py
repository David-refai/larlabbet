"""The hands (David 2026-12-24: the fingers looked like threads without features, the hand must be made again).
In the body's mesh a finger is a tube of 8 points round, narrowing to a point, the same from every side, and the thumb's last part is flat as a spatula.
Here every finger gets one more round of points (`FINE`, for `fine` in build.py) and a shape of its own: a cross-section that is flatter on the palm side,
a knuckle that stands out over each joint on the back, soft pads between the joints on the palm side, a round tip and a nail.
Every finger keeps its middle line, its length and the place where it grows out of the palm, so poses, gloves and the bag in the hand still fit.
The joints are each finger's own (`JOINTS`, rig.py), and the weights of each part of a finger come from the base mesh's own parts of it (`weights()`)."""
import numpy as np
from drape import P0, Q, FS
from geom import ss, unit, finest, normals

# the base mesh's parts of each finger, from the palm out (face sets), and the palm and the ball of the thumb
FINGER = {"index": (278, 283, 282), "middle": (277, 279, 272), "grip": (280, 274, 275), "little": (281, 286, 276), "thumb": (285, 284)}
PALM, BALL = 273, 359
HAND = np.isin(FS, [f for v in FINGER.values() for f in v] + [PALM, BALL])
FINE = HAND.copy()                                     # the hand gets the extra points
# for each finger: its width at the root and at the tip (m), depth as part of the width, how far the knuckles stand out on the back,
# the pads on the palm side, and half the angle the nail takes up (degrees)
SHAPE = {"index": (.0204, .0188, .91, .0003, .0002, 40.), "middle": (.0210, .0193, .91, .0003, .0002, 40.), "grip": (.0200, .0184, .91, .0003, .0002, 40.),
         "little": (.0172, .0156, .91, .0003, .0002, 40.), "thumb": (.0224, .0200, .88, .0014, .0008, 42.)}   # David 21:16 and 2026-12-27 13:10 (his reference sheets): round, slightly tapered fingers, the little one thinnest; the thumb thicker than all of them
LOW, BESIDE, DEEP = .86, .14, 1.4                     # the shade on the palm side, on the sides between the fingers, and the power on the shade between them
EDGE = [("index", -1, (-.026, -.016, 0., .010, .020, .028), (.0093, .0098, .0106, .0118, .0142, .0190)),
        ("little", 1, (-.028, -.020, -.008, 0., .012, .024, .036), (.0080, .0083, .0092, .0105, .0135, .0163, .0185))]   # the outline of the hand on its two sides, see shape()
OUTER = np.array([-.026, -.018, -.010, 0., .010, .020, .038]), np.array([.0146, .0132, .0118, .0104, .0099, .0097, .0096])     # the same edge of the index finger drawn smooth at the end (fair()): places from its root joint out along the finger, how far out from its line
PINKY = (.318, .324, .330, .336, .342, .351), (.0150, .0162, .0167, .0171, .0173, .0174)          # and the outer edge of the folded little finger, from its middle joint to its root: how far out of the palm, how far back. One thickness, so that its folded end doesn't stand out below it as a bump (17:56)
THUMB_EDGES = (-.024, -.015, -.006, 0., .006, .012, .018, .023), (.0093, .0095, .0096, .0096, .0096, .0095, .0089, .0076), (.0163, .0140, .0126, .0119, .0112, .0102, .0088, .0069)     # the thumb's edges in the open hand: place from the joint before the nail along the thumb, how far out on the side of the index finger, and on the other
HEEL = (-.022, (.795, .805, .815, .825, .835, .845, .856), (.0194, .0178, .0155, .0131, .0112, .0106, .0145))
CMC, MCP = (.335, -.036, .838), (.3341, -.0668, .7895)      # the thumb's joints at the wrist and where it leaves the hand (left hand); the one before the nail is measured (joints()). The two outer parts are nearly as long as each other, about a quarter and a bit more of the hand's width, as measured in David's reference (2026-12-27 18:33: the folded thumb was a third too long, most of it in the middle part)
WAIST = (-.034, -.024, -.014, -.006, 0., .006, .013, .021, .030), (.0126, .0124, .0122, .0119, .0115, .0112, .0105, .0090, .0066)     # half the thumb's width, at places along it from the joint before the nail (m): one even width with a slim end, no waist at the joint (David 2026-12-27 14:36: nothing crooked)
FILL = (-.020, .0190, -.0034)                            # and on the side toward the index finger: where along it, how long, how much fuller. Slimmer at the root, so that this edge runs in one straight line from the hand to the end and doesn't look swollen (David's lines of 14:36 and 17:56)
LEAN = .0016                                             # and its end leans that much to the same side (m), so that the straight edge runs on to the tip and the other edge curves in to it
END = -.0030                                           # the thumb's last part this much shorter (m)
PADS = (.774, .046, .0088, .0036), (.772, .027, .0086, .0038), (.774, .008, .0086, .0036), (.780, -.006, .0074, .0028), (.805, -.001, .0135, .0026)
VALLEY = (.788, .034), (.806, .0282), .0080, .0016
BOWL = (-.0055, .0420, .0145, .0145, .0068), (-.0020, .0245, .0080, .0110, .0022), (-.0300, .0310, .0110, .0120, -.0012)     # the open palm is a bowl and not a flat board (David 2026-12-27 21:17: the depth of the palm was gone): across the hand and over the wrist in the frame of TRACE_AT, half its size across and along, how deep (m; less than 0 = it stands up: the thumb's muscle). Laid on last, on a palm that is smooth already, so that nothing breaks its soft round shape
CREASE = {"index": (0, .0035), "middle": (.0015, .0045), "grip": (.0015, .0045), "little": (.0010, .0045)}     # on the palm side the two folds of a straight finger lie nearer the hand than its joints do, so that they part it in three nearly equal pieces, as measured in David's two sheets of 2026-12-27 (m; the same in shade.ts skinOf())
WRIST = (.000, .034)                                     # the skin this near the ring where the hand meets the arm is drawn smooth (m)
BALL = (.790, .800, .810, .820, .830, .838, .845, .852, .858), (0., .0014, .0028, .0036, .0030, .0008, -.0016, -.0014, 0.)     # and the edge of the hand from the thumb's root to the wrist is round, as the muscle there is: height, how much further out (m)
TRACE_AT = (.339, -.022, .840), (.218, -.086, -.972), (.097, .995, 0.), (.990, -.086, .136)     # the outline of the open hand as in David's sheet of 2026-12-27 21:28, traced from its picture: where the wrist is in the left hand, the way up to the fingers, across to the little finger, and out of the back
TRACE = ((-1, .024, (0., .005, .010, .015, .020, .025, .030, .035, .040, .045, .050, .056, .062), (.0322, .0368, .0415, .0455, .0490, .0518, .0540, .0557, .0570, .0582, .0594, .0612, .0640)),
         (1, .016, (0., .005, .010, .015, .020, .025, .030, .035, .040, .045, .050, .055, .060, .066, .072), (.0284, .0314, .0344, .0370, .0390, .0403, .0412, .0418, .0420, .0419, .0420, .0425, .0435, .0452, .0474)),
         (0, .009, (.004, .010, .015, .020, .025, .030, .035, .040, .045, .050, .055, .060, .066), (.0212, .0224, .0236, .0247, .0255, .0260, .0262, .0259, .0247, .0237, .0232, .0236, .0246)))     # its two edges, on the thumb's side (-1) and under the little finger (1), and the pads of the palm seen from the side (0): how far in from there the skin goes with it, height over the wrist, how far out (m)
DOME = (-.004, .004, .020, .045, .066, .082), (.0008, .0014, .0026, .0034, .0040, 0.)     # and the back of the hand is rounder than the base mesh's: height over the wrist, how much further out (m)
SLEEVE = -.045                                           # what the wrist moves for this goes over into the arm down to here, as softly as a skin can (m over the wrist)
WEBS = (("index", "middle", .0012), ("middle", "grip", .0040), ("grip", "little", .0038)), .024, .0040     # the skin between two fingers reaches this much further out, as there; over how long a piece of the fingers it is taken up, and how near the middle between the two (m)
CUP = {"index": (-.0027, .0014), "middle": (.0035, 0.), "grip": (.0010, -.0016), "little": (.0104, -.0060)}   # how far each finger's root moves as it folds, as the bones of a real hand do: out of the palm, and across it toward the middle finger (m; cupped() in moves/hands.ts). The fingers then lie close side by side, the middle one reaches furthest and the others end nearly in one line (David 2026-12-27 17:35), and the little finger's knuckle stands in line with the others (14:53)
KNOB = (.0016, .0013)                                     # a folded finger's middle joint: how far it stands out, and how much less there is on both sides of that (m)
LAST = (1.5, .9)                                          # and its last joint in the fist, just over the nail, in shares of KNOB: it stands out too, so that one sees the nail go into the palm (David 2026-12-27 16:14)
TOUCH = {"index": (.8038, .0492), "middle": (.799, .0297), "grip": (.8005, .0105), "little": (.807, -.006)}   # where the nails of a closed fist go into the palm (height, forwards)
PRESS = .0016, .0016                                     # there the palm gives way, and swells below the fingertips (m)
WIDE, SQUARE = (.0098, .0101, .0096, .0082), 3.           # half the width of the folded fingers, index to little: where the seam between two of them lies; and how square a finger is on the side that lies against the next (2 = round)
CORNER = .0014                                           # how far the thumb's joint at the edge of the hand stands out (m)
THENAR, BEND, SOFT = (.030, .013), (.0045, .0025), 2      # how far from its line the thumb's first part takes the skin with it, how near the two outer joints the skin goes from one part to the next (m), and rounds of blending
KNUCKLE = .0022                                        # how far the knuckles at the roots of the four fingers stand out on the back of the hand
PROX = {"index": .004, "middle": .004, "grip": .004, "little": .0045, "thumb": 0.}   # the first part of each finger this much longer (m): in a fist it is the long side seen from the back
LONGER = {"index": 1.045, "middle": 1.085, "grip": 1.08, "little": 1.07, "thumb": 1.03}   # David 2026-12-24: the fingers a little longer (from where each grows out of the hand)
TIP = 3.0                                              # the round tip: the last rings of the mesh (of 14) that make it
NAIL = (.665, .305)                                    # the middle of the nail along the last part of the finger, and half its length, as parts of that part's length (nailAt() in shade.ts paints it there)
ROLL = 45.                                             # the thumb's nail looks this much (degrees) away from the back of the hand, towards the free side of the thumb


def _rings(q):
    """the rings of a finger: 0 for the points where it grows out of the hand, then 1, 2 ... up to its tip"""
    E = np.concatenate([q[:, [i, (i + 1) % 4]] for i in range(4)]); k, c = np.unique(np.sort(E, 1), axis=0, return_counts=True); lev = {int(v): 0 for v in np.unique(k[c == 1])}; front = set(lev); n = 0
    while front:
        n += 1; nx = {int(b) for a, b in np.r_[k, k[:, ::-1]] if int(a) in front and int(b) not in lev}; lev.update({v: n for v in nx}); front = nx
    return lev


def _finger(name, sg):
    """the rings of one finger of one hand (sg 1 = left, -1 = right), where its joints lie among them, and the direction of the back of the hand"""
    fs = FINGER[name]; q = Q[np.isin(FS, fs)]; q = q[(P0[q][:, :, 0] * sg).min(1) > 0]; lev = _rings(q); top = max(lev.values())
    seg = {f: set(Q[(FS == f) & ((P0[Q][:, :, 0] * sg).min(1) > 0)].ravel().tolist()) for f in fs}
    joints = [float(np.mean([k for v, k in lev.items() if v in seg[a] and v in seg[b]])) for a, b in zip(fs, fs[1:])]
    return lev, top, joints


def _stretch(name, sg):
    """where a finger grows out of the hand and the line along it: it is made longer from there (LONGER), and its joints with it (joints())"""
    lev, top, js = _finger(name, sg); cen = np.array([P0[[v for v, k in lev.items() if k == i]].mean(0) for i in range(top + 1)]); return cen[0], unit(cen[-1] - cen[0])


def _prox(name, sg, q):
    """the first part of a finger made longer by PROX: the skin from just before the middle joint on moves out along the finger"""
    e = PROX[name]
    if not e: return q
    lev, top, js = _finger(name, sg); cen = np.array([P0[[v for v, k in lev.items() if k == i]].mean(0) for i in range(top + 1)]); c0, ax = _stretch(name, sg)
    pip = np.array([np.interp(js[0], np.arange(top + 1), cen[:, i]) for i in range(3)]); Lp = ((pip - c0) @ ax) * LONGER[name]
    return q + np.outer(e * ss(Lp - .008, Lp, (q - c0) @ ax), ax)


def _back(sg):
    """the direction the back of the hand faces: away from the thigh, outwards"""
    return np.array([sg, 0., 0.])


def _outline(Y, E, on, a, o, at):
    """how far the surface reaches in the direction o at places `at` along a (it is cut there, so the answer doesn't jump with the points). E = the edges of the mesh, on = which points count"""
    e = E[on[E].all(1)]; p, q = Y[e[:, 0]], Y[e[:, 1]]; sp, sq, lp, lq = p @ a, q @ a, p @ o, q @ o; out = []
    for t in at:
        c = (sp - t) * (sq - t) < 0; u = (t - sp[c]) / (sq[c] - sp[c]); l = lp[c] + u * (lq[c] - lp[c]); out.append(l.max() if len(l) else np.nan)
    return np.array(out)


def fair(Y, E, on, a, o, line, reach=.006, ends=(.004, .004), rounds=5, much=1.):
    """draws an outline smooth: at the places line[0] along a the surface is to reach line[1] in the direction o (David 2026-12-27 17:56: no wiggles along the index finger). The points near the outline go there, those
    `reach` metres in from it stay, and it fades out over the two ends; much = how much each point goes along. Returns the points"""
    at = np.arange(line[0][0], line[0][-1] + 1e-6, .001); from scipy.interpolate import PchipInterpolator
    want = PchipInterpolator(*line)(at); Y = Y.copy()
    for _ in range(rounds):
        cur = _outline(Y, E, on, a, o, at); ok = np.isfinite(cur); need = np.clip(np.where(ok, want - np.where(ok, cur, 0), 0), -.004, .004); need = np.convolve(np.pad(need, 1, "edge"), [.25, .5, .25], "valid"); i = np.flatnonzero(on); t = Y[i] @ a
        k = ss(at[0], at[0] + ends[0], t) * ss(at[-1], at[-1] - ends[1], t) * ss(reach, reach * .2, np.interp(t, at, np.where(ok, cur, 9.)) - Y[i] @ o); Y[i] += np.outer(np.interp(t, at, need) * k * (much if np.isscalar(much) else much[i]), o)
    return Y


def shape(P, S, T):
    """P, T = the skin (P = S @ P0, with FINE among the quads that got extra points). Returns the points with the fingers shaped, and for every point how much of it is nail (above .5 = nail)"""
    P = P.copy(); n = len(P); nail = np.zeros(n); shade = np.ones((n, 2)); HANDP = (S @ np.isin(np.arange(len(P0)), Q[HAND].ravel()).astype(float)) > .999
    roots = []
    for sg in (1., -1.):
        for name, (w0, w1, dep, knk, pad, nw) in SHAPE.items():
            lev, top, joints = _finger(name, sg); l0 = np.zeros(len(P0)); own = np.zeros(len(P0)); l0[list(lev)] = list(lev.values()); own[list(lev)] = 1
            core = (S @ own > .999); s = (S @ l0)[core]; ix = np.flatnonzero(core)
            cen = np.array([P0[[v for v, k in lev.items() if k == i]].mean(0) for i in range(top + 1)])
            # each part of the finger is one straight piece between its joints (David 16:17: no waviness from the root to the first joint)
            K = [0., *joints, float(top)]; kv = np.array([[np.interp(x, np.arange(top + 1), cen[:, i]) for i in range(3)] for x in K])
            cen = np.stack([np.interp(np.arange(top + 1), K, kv[:, i]) for i in range(3)], 1)
            A = np.r_[0, np.cumsum(np.linalg.norm(np.diff(cen, axis=0), axis=1))]                         # length along the finger at each ring
            # the old middle line ends in the tip point; the round tip begins TIP rings before it
            st = top - (TIP + (.8 if name == "thumb" else 0)); At = np.interp(st, np.arange(top + 1), A)
            if name == "thumb": At = max(At, A[-1] - .0145 / LONGER[name])                                     # the thumb's end is broad and round, not a cone
            R = A[-1] - At
            c = np.stack([np.interp(s, np.arange(top + 1), cen[:, i]) for i in range(3)], 1)
            d = unit(np.stack([np.interp(np.minimum(s, top - 1), np.arange(top + 1), np.gradient(cen[:, i])) for i in range(3)], 1))
            b = _back(sg); b = unit(b - (d @ b)[:, None] * d); sd = np.cross(d, b) * sg
            turn = 0.
            if name == "thumb":                                                                             # the thumb's nail looks a little to its free side (ROLL): the frame turns round the thumb's own line
                b0, sd0 = b, sd; o = np.sign(-sd[:, 1:2]); ro = np.radians(ROLL); b, sd = b * np.cos(ro) + sd * o * np.sin(ro), sd * np.cos(ro) - b * o * np.sin(ro); turn = ro * o[:, 0]
            dot = lambda p, q: (p * q).sum(1)
            r = P[ix] - c; th = np.arctan2(dot(r, b), dot(r, sd))                                                   # round the finger: 90 degrees = the middle of the back
            if name == "thumb":                                                                             # in the base mesh its end is flat as a spatula, with nearly all points at its two edges: they are spread evenly round it
                rb, rs = dot(r, b0), dot(r, sd0); lv = np.unique(np.round(s * 2) / 2); ext = lambda v: np.interp(s, lv, [np.abs(v[np.round(s * 2) / 2 == x]).max() for x in lv]); th = np.arctan2(rb / np.maximum(ext(rb), 1e-5), rs / np.maximum(ext(rs), 1e-5)) + turn; th = (th + np.pi) % (2 * np.pi) - np.pi
            a = np.interp(s, np.arange(top + 1), A)                                                         # how far along
            u = a / A[-1]; hw = (w0 + (w1 - w0) * ss(0, 1, u)) / 2
            if name == "thumb": hw = np.interp(a - np.interp(joints[0], np.arange(top + 1), A), *WAIST)   # one even width, slim at the end: only the line shows where its joint is
            # knuckles on the back over each joint and the root, pads on the palm side between them
            Aj = [np.interp(j, np.arange(top + 1), A) for j in joints]; up = np.clip(np.sin(th), 0, 1) ** 2; dn = np.clip(-np.sin(th), 0, 1) ** 1.5
            bump = sum(knk * np.exp(-((a - x) / .0042) ** 2) for x in Aj) * up
            Ap = [x - o for x, o in zip(Aj, CREASE.get(name, (0, 0)))]; mids = [(x + y) / 2 for x, y in zip([0] + Ap, Ap + [At])]; bump += sum(pad * np.exp(-((a - x) / .0055) ** 2) for x in mids) * dn
            bump -= sum(.0003 * np.exp(-((a - x) / .0030) ** 2) for x in Ap) * dn                         # soft, shallow folds on the palm side
            # the round tip
            tip = a > At; ang = np.clip((a - At) / max(R, 1e-6), 0, 1) * np.pi / 2; rho = np.where(tip, np.cos(ang) ** .9, 1.)   # a round tip, not a squared one (David 16:53)
            along = np.where(tip, At + R * np.sin(ang), a)
            # the nail: on top of the last part
            Al = Aj[-1]; L3 = A[-1] - Al; v_ = (along - Al) / L3; g = 1 - (np.abs((np.degrees(th) - 90) / nw) ** 3 + np.abs((v_ - NAIL[0]) / NAIL[1]) ** 3) ** (1 / 3)
            flat = .10 * ss(-.2, .3, g) * (np.sin(th) > 0)
            hx = hw * rho + bump * rho; hz = hw * dep * rho * (1 - flat) + bump * rho
            co, si = np.cos(th), np.sin(th); x = hx * np.sign(co) * np.abs(co) ** .97; y = np.where(si > 0, hz * si ** .97, hz * -np.abs(si) ** .9)
            # the middle line: as it was, and at the tip on along the last direction
            ce = c + d * (along - a)[:, None]
            q = ce + sd * x[:, None] + b * y[:, None]; c0, ax = _stretch(name, sg); q = q + np.outer(np.maximum((q - c0) @ ax, 0), ax) * (LONGER[name] - 1); q = _prox(name, sg, q)
            if name == "thumb":
                t_ = a - Aj[-1]; di = np.cross(d, [sg, 0., 0.]); di = unit(di); di *= np.sign(di[:, 1:2]); side = np.clip(((q - q.mean(0)) * 0 + sd * x[:, None] + b * y[:, None]) @ di.mean(0) / np.maximum(np.hypot(x, y), 1e-6), 0, 1)
                q = q + np.outer(FILL[2] * np.exp(-((t_ - FILL[0]) / FILL[1]) ** 2) * side + LEAN * ss(.35, 1., t_ / L3), di.mean(0)) + d * (END * np.clip(t_ / L3, 0, 1) * (t_ > 0))[:, None]
            k = ss(0, .9, s)[:, None]                                                                       # from the root the skin goes over smoothly from the palm into the finger
            # the stored light (shade.ts turns little light into the skin's own warm dark tone): darker on the palm side, on the sides that face the next finger,
            # in the creases of the palm side and on the underside of the tip; and the shade the bake finds between two fingers deeper (a power)
            kk = ss(0, 3., s); fac = 1 - (1 - LOW) * dn - BESIDE * np.abs(co) ** 3 * (np.abs(si) < .7) - sum(.13 * np.exp(-((a - x + o) / .0028) ** 2) for x, o in zip(Aj, CREASE.get(name, (0, 0)))) * dn ** .7
            fac = np.clip(fac, .35, 1); shade[ix, 0] = 1 + (DEEP - 1) * kk; shade[ix, 1] = 1 + (fac - 1) * kk
            roots.append(np.flatnonzero((S @ own > 1e-6) & (S @ l0 < .35)))
            P[ix] = P[ix] + (q - P[ix]) * k; nail[ix] = np.maximum(nail[ix], np.clip(.5 + g * .8, 0, 1) * (v_ > .3))
        # the knuckles at the roots of the fingers: round bumps on the back of the hand, over where each finger's first joint lies inside
        palm = np.flatnonzero((S @ np.isin(np.arange(len(P0)), Q[(FS == PALM) & ((P0[Q][:, :, 0] * sg).min(1) > 0)].ravel()).astype(float)) > .999)
        for name in ("index", "middle", "grip", "little"):
            lev, top, js = _finger(name, sg); cen = np.array([P0[[v for v, k in lev.items() if k == i]].mean(0) for i in range(2)]); j = cen[0] + (cen[0] - cen[1]) * .9
            r = P[palm] - j; back = r[:, 0] * sg; k = np.exp(-(np.linalg.norm(r[:, 1:], axis=1) / .0058) ** 2) * ss(-.002, .006, back)
            P[palm, 0] += sg * KNUCKLE * k * (1. if name != "little" else .7)
            # a tendon from each knuckle towards the middle of the wrist: a faint ridge, with a little shade beside it
            w_ = np.array([j[0], -.030, .830]); ax = unit(w_ - j); t_ = r @ ax; lat = np.linalg.norm(r - np.outer(t_, ax), axis=1); on = ss(-.004, .004, t_) * ss(.050, .015, t_) * ss(0., .006, back)
            P[palm, 0] += sg * .0005 * np.exp(-(lat / .0032) ** 2) * on; shade[palm, 1] *= 1 - .06 * np.exp(-((lat - .0060) / .0025) ** 2) * on
            shade[palm, 1] *= 1 - .25 * np.exp(-(np.linalg.norm(r[:, 1:], axis=1) / .006) ** 2) * ss(.004, -.004, back) * ss(-.004, .004, r[:, 2] * -1)
    # the palm soft and puffy, with the thenar mound at the thumb's base (David 21:16, his reference sheet): a broad swelling on the palm side, round between the
    # thumb's root and the middle of the palm, and the whole palm a little fuller
    JT = globals()["joints"]()                                                                        # (joints is also a name inside the loop above)
    for sg in (1., -1.):
        r0 = np.array(JT["thumb"][0]) * [sg, 1, 1]; mid = np.mean([np.array(JT[f][0]) * [sg, 1, 1] for f in ("index", "middle", "grip", "little")], 0) + [0, 0, .035]
        c = r0 + (mid - r0) * .40 + [-sg * .004, 0, -.004]; side = HANDP & (P[:, 0] * sg > .25)
        pal = ss(.000, -.010, (P[:, 0] - mid[0]) * sg) * side                                                # the palm side only
        mound = np.exp(-((np.linalg.norm(P - c, axis=1)) / .020) ** 2) * .0105 - np.exp(-((np.linalg.norm(P - mid, axis=1)) / .014) ** 2) * .0010   # the muscle full, the middle of the palm a little hollow: depth (David 21:37)
        P[:, 0] -= sg * mound * pal
        # the soft shade of the palm's hollow next to the thumb's muscle, which gives the mound its edge (the creases are drawn in shade.ts handLines)
        hol = np.exp(-(np.linalg.norm((P - [mid[0] - sg * .025, mid[1] - .006, mid[2] - .010])[:, 1:], axis=1) / .012) ** 2)
        shade[:, 1] *= 1 - .24 * hol * pal
    # the skin of the hand meets the skin of the arm in one ring of points. What is shaped here fades out before it, or the hand sits on a bare arm like the cuff of a glove
    from scipy.sparse import coo_matrix, diags; from scipy.sparse.linalg import splu; from scipy.spatial import cKDTree
    E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); A_ = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr(); deg = np.asarray(A_.sum(1)).ravel()
    ring = HANDP & (A_ @ (~HANDP).astype(float) > 0); far = cKDTree(P[ring]).query(P)[0]; inner = ss(.001, .016, far)
    # and the palm's own hills and valleys (David 2026-12-27 14:53: bends in the palm that show its depth): a pad at the root of each finger, a long one along the edge under the little finger, and a valley
    # between that one and the thumb's muscle, from the middle of the palm down to the wrist. PADS, VALLEY = height, forwards, how wide, how much (m); the same places as palmTone() in shade.ts
    for sg in (1., -1.):
        h_, f_ = P[:, 2], -P[:, 1]; pal = ss(.000, -.010, (P[:, 0] - np.mean([JT[f][0][0] for f in ("index", "middle", "grip", "little")]) * sg) * sg) * HANDP * (P[:, 0] * sg > .25) * inner
        up = sum(v * np.exp(-((h_ - a) ** 2 + (f_ - b) ** 2) / w ** 2) for a, b, w, v in PADS); a, b, w, v = VALLEY; e = np.subtract(b, a); u = np.clip(((h_ - a[0]) * e[0] + (f_ - a[1]) * e[1]) / (e @ e), 0, 1)
        P[:, 0] -= sg * (up - v * np.exp(-((h_ - a[0] - u * e[0]) ** 2 + (f_ - a[1] - u * e[1]) ** 2) / w ** 2)) * pal
        near = HANDP & (P[:, 0] * sg > .28) & (f_ > .03); zb = np.arange(.784, h_[near].max(), .0025); ed = np.array([f_[near & (np.abs(h_ - z) < .003)].max() for z in zb]); ed = np.convolve(np.pad(ed, 1, "edge"), [.25, .5, .25], "valid")
        P[:, 1] -= np.interp(h_, *BALL) * ss(.020, .002, np.interp(h_, zb, ed) - f_) * near
    # the outline of the hand (David 2026-12-27 13:10, his reference): the outer side of the index and of the little finger runs on into the edge of the hand in one soft line. In the
    # base mesh the finger is pinched at its root and the palm stands out beside it like the cuff of a glove. t = from the root joint into the hand, wide = how far the edge is from the finger's line
    for sg in (1., -1.):
        for name, o, at, wide in EDGE:
            J0, J1 = (np.array(JT[name][i]) * [sg, 1, 1] for i in (0, 1)); ax = unit(J1 - J0); la = unit(np.cross(ax, [1., 0, 0])); la *= np.sign(la[1]) * o
            r = P - J0; t = -(r @ ax); l = r @ la; near = HANDP & (P[:, 0] * sg > .25) & (l > 0) & (l < .022) & (t > at[0] - .004) & (t < at[-1] + .004) & (P[:, 0] * sg > (.345 if name == "index" else 0))
            tb = np.arange(at[0], at[-1] + .001, .002); cur = np.array([l[near & (np.abs(t - x) < .002)].max() for x in tb]); cur = np.convolve(np.pad(cur, 1, "edge"), [.25, .5, .25], "valid")
            m = HANDP & (P[:, 0] * sg > .25) & (l > 0) & (t > at[0]) & (t < at[-1]); k = ss(at[0], at[0] + .006, t) * ss(at[-1], at[-1] - .010, t) * (1 - ss(.015, .022, l)) if name == "index" else ss(at[0], at[0] + .006, t) * ss(at[-1], at[-1] - .010, t)
            f = np.interp(t, at, wide) / np.interp(t, tb, cur); P[m] += np.outer((l * (f - 1) * k)[m], la)
        # and the edge under the little finger goes in towards the wrist without the corner the base mesh has there. HEEL = height, how far out the edge is
        hh = (P[:, 0] * sg > .28) & (P[:, 1] > HEEL[0]) & (P[:, 2] > HEEL[1][0]) & (P[:, 2] < HEEL[1][-1]); zb = np.arange(HEEL[1][0], HEEL[1][-1] + .001, .0025); cu = np.array([P[hh & (np.abs(P[:, 2] - z_) < .003), 1].max() for z_ in zb])
        cu = np.convolve(np.pad(cu, 1, "edge"), [.25, .5, .25], "valid") - HEEL[0]; zz = P[hh, 2]; k = ss(HEEL[1][0], HEEL[1][0] + .008, zz) * ss(HEEL[1][-1], HEEL[1][-1] - .008, zz)
        P[hh, 1] = HEEL[0] + (P[hh, 1] - HEEL[0]) * (1 + ((np.interp(zz, *HEEL[1:]) - HEEL[0]) / np.interp(zz, zb, cu) - 1) * k)
        # the thumb's middle joint stands out a little at the edge of the hand
        M_ = np.array(MCP) * [sg, 1, 1]; o_ = unit(np.array([.35 * sg, -.85, -.35])); r = P - M_; m = HANDP & (P[:, 0] * sg > .25); P[m] += np.outer((CORNER * np.exp(-(np.linalg.norm(r - np.outer(r @ o_, o_), axis=1) / .0085) ** 2) * ss(.002, .009, r @ o_))[m], o_)
    # the wrist: the heel of the hand goes over into the arm in one soft curve
    i = np.flatnonzero(far < WRIST[1]); Ai = A_[i]; ki = (1 - ss(*WRIST, far[i]))[:, None] * .5
    for _ in range(36): P[i] += ((Ai @ P) / deg[i, None] - P[i]) * ki
    # the outline of the open hand as in David's sheet (TRACE), the rounder back and the webs between the fingers further out
    for sg in (1., -1.):
        P0_, up, ac, bk = (np.array(v) * [sg, 1, 1] for v in TRACE_AT); up, ac, bk = unit(up), unit(ac), unit(bk); r = P - P0_; h_ = r @ up; own = (P[:, 0] * sg > .28) & (np.linalg.norm(r, axis=1) < .13)
        for name, other, much in WEBS[0]:
            A0, a_ = _stretch(name, sg); B0, b_ = _stretch(other, sg); d_ = [np.linalg.norm((P - c) - np.outer((P - c) @ a, a), axis=1) for c, a in ((A0, a_), (B0, b_))]; ax = unit(a_ + b_); mid = (A0 + B0) / 2; t = (P - mid) @ ax
            k = np.exp(-((d_[0] - d_[1]) / 2 / WEBS[2]) ** 2) * own * HANDP * (np.linalg.norm((P - mid) - np.outer(t, ax), axis=1) < .016); P += np.outer(much * k * np.where(t < 0, ss(-.018, 0, t), np.clip(1 - t / WEBS[1], 0, 1) ** 2), ax)
        thumb = S @ np.isin(np.arange(len(P0)), Q[np.isin(FS, FINGER["thumb"])].ravel()).astype(float) > .4
        Y = P.copy(); low = h_ < .002; soft = own & low & (h_ > SLEEVE); W_ = own & ((~thumb & (h_ < .076)) | (h_ < .064))
        for o_, reach, at, wide in TRACE: o_ = ac * o_ if o_ else -bk; P = fair(P, E, W_ if o_ @ bk > -.5 else own & (~thumb | (h_ < .068)), up, o_, (np.array(at) + P0_ @ up, np.array(wide) + P0_ @ o_), reach=reach, ends=(.0005, .010), rounds=6)
        P += np.outer(np.interp(h_, *DOME) * ss(-.004, .010, (P - P0_) @ bk) * own * np.clip(1 - (((P - P0_) @ ac - .004) / .048) ** 2, 0, 1), bk)
        i = np.flatnonzero(soft); D = P - Y; D[low] = 0; B_ = A_[i]; L_ = diags(deg[i]) - B_[:, i]; D[i] = splu(L_.tocsc()).solve(B_ @ D); P = np.where(low[:, None], Y + D, P)     # below the wrist the skin follows as a stretched cloth does, without a step
        #    the palm is one soft surface: what is left of steps between its hills is smoothed out
        k = own * ss(.004, -.004, (P - P0_) @ bk) * ss(-.002, .008, h_) * ss(.084, .076, h_) * (1 - ss(.05, .5, thumb.astype(float))); i = np.flatnonzero(k > 0); Ai = A_[i]; ki = .5 * k[i, None]
        for _ in range(16):
            for lam in (1., -1.03): P[i] += ((Ai @ P) / deg[i, None] - P[i]) * ki * lam
        r = P - P0_; x_, y_ = r @ ac, r @ up; P += np.outer(sum(v * np.exp(-((x_ - a) / c) ** 2 - ((y_ - b) / d) ** 2) for a, b, c, d, v in BOWL) * ss(.004, -.008, r @ bk) * own * HANDP, bk)
    # the webs between the fingers: the skin round the roots is drawn smooth, so the gap between two fingers ends in a soft saddle and not in a cut
    rt = np.concatenate(roots); d = cKDTree(P[rt]).query(P)[0]; k = (1 - ss(.0015, .0105, d)) * HANDP; i = np.flatnonzero(k > 0); Ai = A_[i]; ki = k[i, None] * .5
    for _ in range(36):                                                                                  # Taubin: smooth without shrinking, so a finger leaves the hand as wide as it is (David 21:37)
        for lam in (1., -1.06): P[i] += ((Ai @ P) / deg[i, None] - P[i]) * ki * lam
    # the two edges of the index and the middle finger, which are seen against the light in most signs, and the edge of the hand below the index finger run without wiggles
    for sg in (1., -1.):
        thumb = S @ np.isin(np.arange(len(P0)), Q[np.isin(FS, FINGER["thumb"])].ravel()).astype(float) > .4
        for name, o_ in (("index", -1), ("index", 1), ("middle", -1), ("middle", 1)):
            J = [np.array(p) * [sg, 1, 1] for p in JT[name]]; own = S @ np.isin(np.arange(len(P0)), Q[np.isin(FS, FINGER[name])].ravel()).astype(float) > .5
            for k_ in (0, 1):
                a = unit(J[k_ + 1] - J[k_]); o = unit(np.cross(a, [1., 0, 0])); o *= np.sign(o[1]) * o_; L_ = np.linalg.norm(J[k_ + 1] - J[k_]); c = J[k_] @ a; m = J[k_] @ o; w = SHAPE[name]
                if k_ == 0 and (name, o_) == ("index", -1): on = HANDP & (P[:, 0] * sg > .29) & ~thumb & (np.abs((P - J[0]) @ o) < .017) & ((P - J[0]) @ o > 0); ln = OUTER[0] + c, OUTER[1] + m
                else:                                                                                    # a straight line from joint to joint, and wider in one soft curve where the finger goes over into the web
                    on = own & (P[:, 0] * sg > 0); t_ = np.array([.006, .009, .013, .018, .024, L_] if k_ == 0 else [0, L_]); ln = t_ + c, np.interp(t_, (0, L_), [(w[0] * .985, w[0] * .955), (w[0] * .955, w[0] * .935)][k_]) / 2 + m + ([.0017, .0012, .0007, .0003, .0001, 0] if k_ == 0 else 0)
                P = fair(P, E, on, a, o, ln)
        # and the thumb's two edges, as the open hand is seen: straight from the web to the tip on the side of the index finger, a little fuller over the joint on the other (17:56)
        J = [np.array(p) * [sg, 1, 1] for p in JT["thumb"]]; a = unit(J[2] - J[0]); o = unit(np.cross(unit(np.array([-.952 * sg, -.265, -.153])), a)); o *= np.sign(o @ [0, 1, -1]); on = thumb & (P[:, 0] * sg > 0)
        for o_, l in ((o, THUMB_EDGES[1]), (-o, THUMB_EDGES[2])): P = fair(P, E, on, a, o_, (np.array(THUMB_EDGES[0]) + J[1] @ a, np.array(l) + J[1] @ o_), ends=(.005, .004))
    # and the thumb goes over into the muscle at its root without a step
    for sg in (1., -1.):
        k = ss(.021, .010, np.linalg.norm(P - np.array(MCP) * [sg, 1, 1], axis=1)) * HANDP; i = np.flatnonzero(k > 0); Ai = A_[i]; ki = .5 * k[i, None]
        for _ in range(26):
            for lam in (1., -1.03): P[i] += ((Ai @ P) / deg[i, None] - P[i]) * ki * lam
    # the shade of the hand blended a little, so no line shows where a finger's own shade meets the palm (the base of the thumb)
    h = np.flatnonzero(HANDP); Ah = A_[h]
    for _ in range(6): shade[h] = shade[h] * .5 + .5 * (Ah @ shade) / deg[h, None]
    return P, nail, shade


def shaded(ao, shade):
    """the stored light of the skin with the hands' own shade in it"""
    return ao ** shade[:, 0] * shade[:, 1]


def joints():
    """where each finger of the left hand bends (rig.py): the root a little inside the palm, then the two joints between its parts, then the tip.
    The thumb: the place where the joint at its root was before, then the joint between its two parts, then the tip"""
    out = {}
    for name in FINGER:
        lev, top, js = _finger(name, 1.); cen = np.array([P0[[v for v, k in lev.items() if k == i]].mean(0) for i in range(top + 1)])
        at = lambda r: np.array([np.interp(r, np.arange(top + 1), cen[:, i]) for i in range(3)]); d = unit(cen[3] - cen[1])
        out[name] = [cen[1] - d * (np.linalg.norm(cen[1] - cen[0]) + .006), at(js[0]), at(js[1]), cen[-1]] if name != "thumb" else [np.array(MCP), at(js[0]), cen[-1]]
    for k, v in out.items(): c0, ax = _stretch(k, 1.); out[k] = [p + ax * max((p - c0) @ ax, 0) * (LONGER[k] - 1) for p in v]
    for k, v in out.items(): out[k] = [_prox(k, 1., p[None])[0] for p in v]
    out["thumb"][2] = out["thumb"][2] + unit(out["thumb"][2] - out["thumb"][1]) * END
    return {k: [tuple(round(float(x), 4) for x in p) for p in v] for k, v in out.items()}


FINGERS_ALL = [n + e for n in ("index", "middle", "grip", "little") for e in ("", "Tip", "End")] + ["thumb", "thumbTip", "thumbBase"]
def weights(W, P, IX):
    """the fingers take their part of the hand's weight, each part of a finger from the base mesh's own part of it (the face sets in FINGER), and they run
    softly into each other over a ring of the mesh at each joint. Where a finger meets the palm the palm goes with it over 8 mm. The thumb takes the ball of the
    thumb too, as before. At rest nothing moves, as the weights add up as before"""
    from scipy.spatial import cKDTree
    W = W.copy(); y, z = P[:, 1], P[:, 2]
    for sg, q in ((1., "L"), (-1., "R")):
        h = IX["hand" + q]; w = W[:, h] * (P[:, 0] * sg > 0); take = np.zeros(len(P))
        thumb = ss(-.060, -.067, y) * (1 - ss(.815, .832, z))
        for name in FINGER:
            lev, top, js = _finger(name, sg); ix = np.array(list(lev)); l = np.array(list(lev.values()), float)
            cut = [ss(j - .7, j + .7, l) for j in js]
            if name == "thumb":
                tip = np.zeros(len(P)); tip[ix] = cut[0]; W[:, IX["thumb" + q]] = w * thumb * (1 - tip); W[:, IX["thumbTip" + q]] = w * thumb * tip; take += thumb; continue
            f = np.zeros(len(P)); f[ix] = ss(-.3, .9, l) * .5 + .5
            root = ix[l == 0]; others = np.setdiff1d(np.flatnonzero(w > 0), ix); d = cKDTree(P[root]).query(P[others])[0]; f[others] = np.maximum(f[others], .5 * (1 - ss(0, .005, d))) * (1 - thumb[others])
            parts = [f * 0, f * 0, f * 0]; parts[0][ix] = 1 - cut[0]; parts[1][ix] = cut[0] * (1 - cut[1]); parts[2][ix] = cut[1]; parts[0][others] = 1
            for nm, k in zip((name, name + "Tip", name + "End"), parts): W[:, IX[nm + q]] = w * f * k
            take += f
        over = np.maximum(take, 1); fc = [IX[n + q] for n in FINGERS_ALL]; W[:, fc] /= over[:, None]; W[:, h] -= w * take / over
    return W


def corner(W, P, IX, T):
    """on the finer skin: on the back of the hand the skin turns at the root joint itself (a plane through it, across the finger), so a fist makes a corner at
    the knuckles, as in a real hand (David 2026-12-24), instead of going round into the fingers. Only the share between the hand and the root of each finger changes"""
    W = W.copy(); JT = joints()
    for sg, q in ((1., "L"), (-1., "R")):
        h = IX["hand" + q]
        for name in ("index", "middle", "grip", "little"):
            J = np.array(JT[name][0]) * [sg, 1, 1]; ax = unit((np.array(JT[name][1]) - np.array(JT[name][0])) * [sg, 1, 1]); r = P - J; t = r @ ax
            lat = r - np.outer(t, ax); back = lat[:, 0] * sg; side = np.linalg.norm(lat[:, 1:], axis=1)
            k = ss(.0005, .004, back) * ss(.0105, .0075, side) * ss(-.014, -.008, t) * ss(.016, .010, t)
            fb = [IX[name + e + q] for e in ("", "Tip", "End")]; tot = W[:, h] + W[:, fb].sum(1); want = ss(-.004, .006, t) * tot
            F = W[:, fb[0]]; new = F + (want - W[:, fb[1]] - W[:, fb[2]] - F).clip(-F, None) * k
            new = np.minimum(new, tot - W[:, fb[1]] - W[:, fb[2]]); W[:, h] = tot - new - W[:, fb[1]] - W[:, fb[2]]; W[:, fb[0]] = new
    # the thumb has three joints (David 2026-12-27: it has joints and is not bent like a hose): at the wrist (CMC), where it leaves the hand (MCP) and before the nail. Each part is stiff, and the skin
    # goes from one to the next within a few millimetres, so a bent thumb shows corners. The first part is the muscle at the thumb's base, which goes softly over into the palm
    from scipy.sparse import coo_matrix
    n = len(P); E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr(); deg = np.asarray(A.sum(1)).ravel()
    for sg, q in ((1., "L"), (-1., "R")):
        C, M, I, Z = (np.array(p) * [sg, 1, 1] for p in (CMC, *JT["thumb"])); a0, a1, a2 = unit(M - C), unit(I - M), unit(Z - I); ib = [IX[k + q] for k in ("hand", "thumbBase", "thumb", "thumbTip")]
        tot = W[:, ib].sum(1) * (P[:, 0] * sg > 0); on = np.flatnonzero(tot > 1e-6); f = np.zeros(n); f[on] = W[on][:, ib[1:]].sum(1) / tot[on]
        t = np.clip((P - C) @ (M - C) / ((M - C) @ (M - C)), 0, 1); r = np.linalg.norm(P - C - t[:, None] * (M - C), axis=1); f = np.maximum(f, ss(*THENAR, r) * ss(-.004, .014, (P - C) @ a0)) * (tot > 1e-6)
        inn = np.array([-.5 * sg, .85, 0]); inn = unit(inn - a0 * (inn @ a0)); wide = BEND[0] * (1 + 1.6 * ss(-.004, .008, (P - M) @ inn))      # on the inner side, where the skin is pressed together, over a longer piece, or it folds into itself
        s1, s2 = ss(-1, 1, (P - M) @ unit(a0 + a1) / wide), ss(-BEND[1], BEND[1], (P - I) @ unit(a1 + a2)); X = np.stack([1 - f, f * (1 - s1), f * s1 * (1 - s2), f * s1 * s2], 1); Ao = A[on]
        for _ in range(SOFT): X[on] = X[on] * .5 + .5 * (Ao @ X) / deg[on, None]
        X[on] /= X[on].sum(1, keepdims=True); W[np.ix_(on, ib)] = tot[on, None] * X[on]
    return W


def _rot(axis, a):
    axis = unit(np.asarray(axis, float)); x, y, z = axis; c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


THUMB_FIST = {"baseAway": 0.1, "baseAcross": 12.3, "baseTurn": -10.7, "away": 24.0, "across": 61.1, "turn": -11.9, "fold": 64.9}   # the thumb over the fist, in degrees (moves/hands.ts FOLDED)
THUMB_PEACE = {"baseAway": 9.2, "baseAcross": 4.2, "baseTurn": -15.2, "away": 39.4, "across": 69.3, "turn": 8.4, "fold": 66.0}   # and in the peace sign
FIST_CURL = {"index": (0.973, 1.215, .510), "middle": (1.074, 1.155, .403), "grip": (1.087, 1.198, .403), "little": (1.083, 1.323, .702)}   # as FIST there
CLOSE, LITTLE = {"index": -.056, "middle": -.052, "grip": -.150, "little": -.087}, .88   # as fingers() in app/src/avatar/moves/hands.ts
def fist_pose(sg, k=1.3, thumb=None):
    """the world turn and the place of each finger bone of one hand in a fist, the hand itself kept still (rig coordinates, as fingers() turns them)"""
    JT = joints(); out = {}; q = "L" if sg > 0 else "R"; m = lambda p: np.array(p) * [sg, 1, 1]
    for n in ("index", "middle", "grip", "little"):
        J = [m(p) for p in JT[n]]; R = np.eye(3); at = J[0] + [-sg * CUP[n][0], CUP[n][1], 0]; kk = k * (LITTLE if n == "little" else 1)
        for i, e in enumerate(("", "Tip", "End")):
            d = unit(J[i + 1] - J[i]); r = _rot(np.cross(d, [-sg, 0, 0]), kk * FIST_CURL[n][i])
            if i == 0: r = _rot([1, 0, 0], CLOSE[n] * min(1, max(0, k) / 1.3)) @ r
            if i: at = out[n + NAMES_[i - 1] + q][1] + out[n + NAMES_[i - 1] + q][0] @ (J[i] - J[i - 1])
            R = R @ r; out[n + e + q] = (R, at, J[i])
    J = [m(p) for p in JT["thumb"]]; C = m(CMC); th = {k: np.radians(v) for k, v in (thumb or THUMB_FIST).items()}
    B = _rot([1, 0, 0], th["baseAway"]) @ _rot([0, 0, 1], -sg * th["baseAcross"]) @ _rot([0, 1, 0], -sg * th["baseTurn"]); at = C + B @ (J[0] - C); out["thumbBase" + q] = (B, C, C)
    R = B @ _rot([1, 0, 0], th["away"]) @ _rot([0, 0, 1], -sg * th["across"]) @ _rot([0, 1, 0], -sg * th["turn"]); out["thumb" + q] = (R, at, J[0])
    out["thumbTip" + q] = (R @ _rot(hinge(sg), th["fold"]), at + R @ (J[1] - J[0]), J[1]); return out
def hinge(sg):
    """the line across the thumb's nail, round which its last joint bends (+ towards the pad)"""
    I, Z = (np.array(p) * [sg, 1, 1] for p in joints()["thumb"][1:]); d = unit(Z - I); b = _back(sg); b = unit(b - d * (d @ b)); sd = np.cross(d, b); n = b * np.cos(np.radians(ROLL)) + sd * -np.sign(sd[1]) * np.sin(np.radians(ROLL)); return unit(np.cross(n, d))
NAMES_ = ("", "Tip", "End")


def fist(P, W, T, IX, S):
    """the corrective shape of the closed fist, one for each hand (fistL, fistR): the fist is posed here as fingers() does it, the fingers are laid against
    each other where a small gap is left between them, the root of the little finger is made fuller (or a hollow opens there), and the change is
    taken back to the hand at rest, so that the app can blend it in with the curl. Returns {name: moves of all points (rig coordinates, metres)}"""
    from scipy.sparse import coo_matrix
    n = len(P); E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
    A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr(); deg = np.asarray(A.sum(1)).ravel()
    out = {}
    for sg, q in ((1., "L"), (-1., "R")):
        pose = fist_pose(sg); X = np.zeros_like(P); M = np.zeros((n, 3, 3)); tw = np.zeros(n)
        for b, (R, at, J) in pose.items():
            w = W[:, IX[b]]; i = np.flatnonzero(w > 1e-6); X[i] += w[i, None] * ((P[i] - J) @ R.T + at); M[i] += w[i, None, None] * R; tw[i] += w[i]
        rest = 1 - tw; X += rest[:, None] * P; M += rest[:, None, None] * np.eye(3)
        JT = joints(); roots = np.array([np.array(JT[f][0]) * [sg, 1, 1] for f in ("index", "middle", "grip", "little")])
        from scipy.spatial import cKDTree
        d = cKDTree(roots).query(P)[0]; hand = (W[:, [IX[b] for b in pose]].sum(1) + W[:, IX["hand" + q]]) > .5
        tips = W[:, [IX[f + e + q] for f in ("index", "middle", "grip", "little") for e in ("Tip", "End")]].sum(1)
        part = np.zeros(n, int)
        for g, f in enumerate(("index", "middle", "grip", "little", "thumb")):
            lev = _finger(f, sg)[0]; own = np.zeros(len(P0)); own[list(lev)] = 1; part[(S @ own) > .5] = g + 1
            if f == "little": l0 = np.zeros(len(P0)); l0[list(lev)] = list(lev.values()); ring_l = S @ l0; own_l = S @ own
        Y = X.copy()
        # 0) each finger keeps one width where it leaves the knuckle (David 17:12: in the fist they started thinner and looked rolled): the first part's
        #    cross-section near the root is widened, angle by angle, to what it is in the middle of that part
        for g, f in enumerate(("index", "middle", "grip", "little")):
            J0, J1 = (np.array(JT[f][k]) * [sg, 1, 1] for k in (0, 1)); a = J1 - J0; R0, at0, _ = pose[f + q]; a2 = R0 @ a
            me = np.flatnonzero(part == g + 1); t = (P[me] - J0) @ a / (a @ a); me, t = me[(t > -.15) & (t < .9)], t[(t > -.15) & (t < .9)]
            e1 = unit(np.cross(a, [1., 0, 0])); e2 = unit(np.cross(a, e1)); r0 = P[me] - J0 - t[:, None] * a
            pal = (r0 @ [-sg, 0, 0]) / np.maximum(np.linalg.norm(r0, axis=1), 1e-6); ang = np.arctan2(r0 @ e2, r0 @ e1); sec = ((ang + np.pi) / (2 * np.pi) * 12).astype(int) % 12
            tp = (Y[me] - at0) @ a2 / (a2 @ a2); rp = Y[me] - at0 - tp[:, None] * a2; rad = np.linalg.norm(rp, axis=1)
            for k_ in range(12):
                c = sec == k_; ref = c & (t > .4) & (t < .7)
                if ref.sum() < 3: continue
                want = np.median(rad[ref]); sc = np.clip(want / np.maximum(rad[c], 1e-5), 1, 1.4); sc = 1 + (sc - 1) * ss(-.15, .05, t[c]) * ss(.6, .35, t[c]) * ss(.4, .1, pal[c])     # not on the palm side, which folds into the fist
                Y[me[c]] = at0 + tp[c, None] * a2 + rp[c] * sc[:, None]
        # 1) the fingers pressed together: where the skin of one part of the hand faces another part across a small gap, both go halfway towards each other
        from geom import normals as _nm
        H = np.flatnonzero(hand); Nn = _nm(Y, T)[H]; mv = np.zeros((n, 3))
        for g in np.unique(part[H]):
            me, ot = H[part[H] == g], H[part[H] != g]; tr = cKDTree(Y[ot]); dd, jj = tr.query(Y[me]); v = Y[ot][jj] - Y[me]
            face = (v * Nn[part[H] == g]).sum(1) > .5 * dd; gap = ss(.010, .003, dd) * face; mv[me] = v * (.5 * gap)[:, None]
        for _ in range(4): mv[H] = mv[H] * .5 + .5 * (A[H] @ mv) / deg[H, None]
        Y = Y + mv * hand[:, None]; i = H
        #    and each finger is pressed flat against the next one along its whole length, so that only a line is left between two (David 2026-12-27 14:53): the side that faces the other goes out to the middle between their two lines
        ax_ = [np.array([pose[f + q][1], pose[f + "Tip" + q][1], pose[f + "End" + q][1], pose[f + "End" + q][1] + pose[f + "End" + q][0] @ (np.array(JT[f][3]) * [sg, 1, 1] - np.array(JT[f][2]) * [sg, 1, 1])]) for f in ("index", "middle", "grip", "little")]
        def line(p, l):
            best = np.full(len(p), 9.); at_ = np.zeros_like(p)
            for a_, b_ in zip(l[:-1], l[1:]):
                e = b_ - a_; c = a_ + np.outer(np.clip((p - a_) @ e / (e @ e), 0, 1), e); d_ = np.linalg.norm(p - c, axis=1); m = d_ < best; best[m] = d_[m]; at_[m] = c[m]
            return best, at_
        #    and it is square there rather than round, so that the seam between two folded fingers lies near the surface, as a thin line and not as a wide dark groove (17:35)
        def flanks(Y, pairs):
            mv = np.zeros((n, 3))
            for g, o in pairs:
                me = np.flatnonzero(part == g + 1); own_d, foot = line(Y[me], ax_[g]); r0 = P[me] - line(P[me], [np.array(p) * [sg, 1, 1] for p in JT[("index", "middle", "grip", "little")[g]]])[1]
                flank = ss(.75, .30, r0[:, 0] * -sg / np.maximum(np.linalg.norm(r0, axis=1), 1e-6))             # not the side that folds in
                J = [np.array(p) * [sg, 1, 1] for p in JT[("index", "middle", "grip", "little")[g]]]; along = lambda k: (P[me] - J[k]) @ (J[k + 1] - J[k]) / ((J[k + 1] - J[k]) @ (J[k + 1] - J[k])); flank = flank * ss(.15, .45, along(0)) * ss(.60, .05, along(2))      # nor the skin between the knuckles, nor the round tip with the nail
                of = line(Y[me], ax_[o])[1]; to = of - foot; ln = np.linalg.norm(to, axis=1); to = to / ln[:, None]; cs = ((Y[me] - foot) * to).sum(1) / np.maximum(own_d, 1e-6)
                half = ln * WIDE[g] / (WIDE[g] + WIDE[o]) - .0002; want = half * np.maximum(1 - (1 - np.clip(cs, 0, 1) ** 2) ** (SQUARE / 2), 0) ** (1 / SQUARE)
                mv[me] += to * (np.clip(want - cs * own_d, 0, .0035) * ss(.05, .35, cs) * ss(.026, .021, ln) * flank)[:, None]
            for _ in range(3): mv[H] = mv[H] * .5 + .5 * (A[H] @ mv) / deg[H, None]
            return mv
        beside = flanks(X, ((2, 3), (3, 2), (2, 1)))                                                                # the ring and the little finger, for every sign that folds these two: a shape of its own (sideL, sideR), blended in with their bend
        Y = Y + flanks(Y, ((0, 1), (1, 0), (1, 2), (2, 1), (2, 3), (3, 2)))
        web = (roots[:-1] + roots[1:]) / 2; kw = ss(.016, .009, cKDTree(np.r_[web, web + [0, 0, -.010]]).query(P)[0]) * hand          # the skin between two knuckles without small points
        for _ in range(26):
            for lam in (.55, -.57): Y = Y + (lam * kw)[:, None] * ((A @ Y) / deg[:, None] - Y)
        kw = ss(.010, .005, cKDTree(np.r_[web[2:], web[2:] + [0, 0, -.005], web[2:] + [0, 0, -.010]]).query(P)[0]) * hand                              # and between the ring and the little finger, which come closest together, without a fold in it
        for _ in range(14): Y = Y + (.5 * kw)[:, None] * ((A @ Y) / deg[:, None] - Y)
        # 2) the root of the little finger a little fuller, so it fills the hollow between it and the edge of the palm (the root of a curled finger seen from the side)
        Nn2 = _nm(Y, T); fl = .0032 * own_l * (1 - ss(2., 4.5, ring_l))
        for _ in range(6): fl = fl * .5 + .5 * (A @ fl) / deg
        Y = Y + Nn2 * fl[:, None]
        # 3) the knuckles in the fist (David 16:53): four soft humps on the back over the root joints, a shallow hollow between each two
        back = (P[:, 0] - roots[:, 0].mean()) * sg; on = ss(-.002, .006, back) * hand * (1 - ss(.3, .9, tips))
        #    first the small lumps the bend leaves round the knuckles are smoothed away (Taubin: smooths without shrinking), then each bone is laid on as a
        #    narrow ridge along the hand, highest at the middle finger and lower towards the little one (David 17:12: smaller, more defined, a slight hollow between)
        kz = on * ss(.026, .014, d)
        for _ in range(30):
            for lam in (.55, -.58): L_ = (A @ Y) / deg[:, None] - Y; Y = Y + (lam * kz)[:, None] * L_
        Nn3 = _nm(Y, T); kn = roots + [sg * .009, 0, .004]; tall = (.95, 1., .85, .65)
        hump = sum(h_ * np.exp(-(((P - r_) / [.0050, .0038, .0065]) ** 2).sum(1)) for r_, h_ in zip(kn, tall)) * .0072   # bones: narrow across the hand, longer along it
        dip = sum(np.exp(-(np.linalg.norm(P - (a_ + b_) / 2 - [0, 0, .003], axis=1) / .0045) ** 2) for a_, b_ in zip(kn[:-1], kn[1:])) * .0014  # between the bones, on the back of the hand
        Y = Y + Nn3 * ((hump - dip) * on)[:, None]
        Y = fair(Y, E, hand & (part == 4), np.array([sg, 0, 0.]), np.array([0, 1., 0]), tuple(map(np.array, PINKY)), ends=(.004, .006))
        Z = Y - X
        for _ in range(3): Z[i] = Z[i] * .5 + .5 * (A[i] @ Z) / deg[i, None]                                  # no small steps in the shape (they shine)
        back_ = lambda Z: np.linalg.solve(M[i], Z[i][:, :, None])[:, :, 0]; D = np.zeros_like(P); D[i] = back_(Z - beside); out["side" + q] = np.zeros_like(P); out["side" + q][i] = back_(beside)
        D = D + knuckles(P, W, IX, sg, index=(.6, 1), middle=(1.9, 1), grip=(.8, 0), little=(.4, 0)) + knuckles(P, W, IX, sg, at=2, **{f: LAST for f in ("index", "middle", "grip", "little")}) + pressed(P, W, IX, sg)
        # where the skin is pressed together at the roots a few triangles still turn over and show as light specks: they are drawn out flat, with what lies round them
        Y = X + (M @ (D + out["side" + q])[:, :, None])[:, :, 0]; Y0 = Y.copy(); Th = T[(hand[T].all(1)) & (part[T] != 5).all(1)]
        Y = untangle(Y, Th, A, deg)
        D[i] += back_(Y - Y0); out["fist" + q] = D
    return out


def untangle(Y, Th, A, deg):
    """triangles (Th) that have turned over are drawn out flat, with what lies round them"""
    for _ in range(40):
        f = np.cross(Y[Th[:, 1]] - Y[Th[:, 0]], Y[Th[:, 2]] - Y[Th[:, 0]]); f /= np.maximum(np.linalg.norm(f, axis=1), 1e-12)[:, None]; v = np.zeros_like(Y)
        for k in range(3): np.add.at(v, Th[:, k], f)
        v = v + A @ v; v /= np.maximum(np.linalg.norm(v, axis=1), 1e-9)[:, None]; over = (v[Th].sum(1) * f).sum(1) < .2
        if not over.any(): break
        m = np.zeros(len(Y)); m[Th[over].ravel()] = 1; m = np.maximum(m, (A @ m > 0) * .5); Y = Y + (.6 * m)[:, None] * ((A @ Y) / deg[:, None] - Y)
    return Y


def pressed(P, W, IX, sg):
    """the palm under the ends of a closed fist: it gives way where they press into it and swells toward the wrist beside that. Returns moves of the points of the hand at rest (m)"""
    D = np.zeros_like(P); q = "L" if sg > 0 else "R"; k = ss(.352, .344, P[:, 0] * sg) * W[:, [IX["hand" + q], IX["thumbBase" + q]]].sum(1) * (P[:, 0] * sg > .29); dent, swell = np.zeros(len(P)), np.zeros(len(P))
    for h, f in TOUCH.values():
        z, y = P[:, 2] - h, P[:, 1] + f; dent = np.maximum(dent, np.exp(-(z / .0045) ** 2 - (y / .0075) ** 2)); swell = np.maximum(swell, np.exp(-((z - .0100) / .0050) ** 2 - (y / .0110) ** 2))
    D[:, 0] = sg * (PRESS[0] * dent - PRESS[1] * swell) * k; return D


def knuckles(P, W, IX, sg, at=1, **how):
    """the middle joint of a folded finger stands out as a round arch, not a square corner (David's arcs over the folded fingers, 2026-12-27 14:36): a low ridge over the middle of its back, and less on
    both sides of it. how = {finger: (ridge, sides)}, in shares of KNOB; at = 2: the last joint instead, over the nail. Returns moves of the points of the hand at rest (m)"""
    JT = joints(); D = np.zeros_like(P); q = "L" if sg > 0 else "R"
    for f, (ridge, sides) in how.items():
        a, b, c = (np.array(JT[f][k]) * [sg, 1, 1] for k in (at - 1, at, at + 1)); d = unit(c - a); r = P - b; t = r @ d; r = r - np.outer(t, d); rl = np.maximum(np.linalg.norm(r, axis=1), 1e-6)
        bk = unit(np.array([sg, 0, 0]) - d * (sg * d[0])); cs = r @ bk / rl; k = np.exp(-(t / (.0062, .0042)[at - 1]) ** 2) * ss(.4, .8, W[:, [IX[f + e + q] for e in ("", "Tip", "End")]].sum(1))
        D += (r / rl[:, None]) * ((KNOB[0] * ridge * np.clip(cs, 0, 1) ** 4 - KNOB[1] * sides * np.exp(-((cs - .55) / .32) ** 2)) * k)[:, None]
    return D


BACK = (0., .5, 1.), (.0155, .0184, .0202)               # how far the back of the folded thumb's first part is from the line through its joints, from the joint before the nail to the one at the edge of the hand (m)
def folded(P, W, T, IX):
    """the corrective shape of the thumb folded over the fingers, one for each hand (thumbL, thumbR), blended in with its bend (David's red lines of 2026-12-27 14:07). The bend alone leaves a dip where the
    thumb goes out of the hand: here its back runs in one straight line from the joint before the nail to the joint at the edge of the hand, with a corner at each, and its underside goes in at the joint
    before the nail. Made on the thumb of the fist and of the peace sign, half of each"""
    from scipy.sparse import coo_matrix
    n = len(P); E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
    A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr(); deg = np.asarray(A.sum(1)).ravel(); out = {}
    for sg, q in ((1., "L"), (-1., "R")):
        D = np.zeros_like(P); fingers = W[:, [IX[f + e + q] for f in ("index", "middle", "grip", "little") for e in ("", "Tip", "End")]].sum(1); mine = W[:, [IX[b + q] for b in ("hand", "thumbBase", "thumb", "thumbTip")]].sum(1) * (P[:, 0] * sg > 0)
        th = W[:, IX["thumb" + q]] + W[:, IX["thumbTip" + q]]
        for thumb in (THUMB_FIST, THUMB_PEACE):
            pose = {b: v for b, v in fist_pose(sg, thumb=thumb).items() if b.startswith("thumb")}; X = np.zeros_like(P); M = np.zeros((n, 3, 3)); tw = np.zeros(n)
            for b, (R, at, J) in pose.items():
                w = W[:, IX[b]]; i = np.flatnonzero(w > 1e-6); X[i] += w[i, None] * ((P[i] - J) @ R.T + at); M[i] += w[i, None, None] * R; tw[i] += w[i]
            rest = 1 - tw; X += rest[:, None] * P; M += rest[:, None, None] * np.eye(3)
            I_, M_ = pose["thumbTip" + q][1], pose["thumb" + q][1]; L = np.linalg.norm(M_ - I_); ax = (M_ - I_) / L; out_ = np.array([-sg, 0, 0])
            up = np.cross(ax, out_) ; up = unit(up - ax * (up @ ax)); up *= -np.sign(up[2]); out_ = unit(out_ - ax * (out_ @ ax)); no = unit(up + .35 * out_)        # up = across the thumb in the palm's plane, towards the fingertips
            r = X - I_; a = r @ ax; t = a / L; rv = r - np.outer(np.clip(a, 0, L), ax); rho = np.linalg.norm(rv, axis=1); c = (rv @ no) / np.maximum(rho, 1e-6)
            near = ss(.25, .90, mine) * ss(-.30, -.05, t)
            want = np.interp(t, *BACK) * (1 - .22 * ss(1., 1.5, a / L)); push = np.maximum(want - rho, 0) * ss(.15, .75, c) * near * ss(-.004, .004, rho)
            Z = rv / np.maximum(rho, 1e-6)[:, None] * push[:, None]
            Z += np.outer(.0060 * np.exp(-((a - .001) / .0042) ** 2) * ss(-.2, -.8, c) * near * th, no)
            on = np.flatnonzero(mine > .3)
            for _ in range(7): Z[on] = Z[on] * .5 + .5 * (A[on] @ Z) / deg[on, None]
            # the edge of the hand beside the corner drawn smooth (Taubin), from the root of the index finger to the thumb's muscle: the push alone leaves small steps in the outline there
            Y = X + Z; g_ = (ss(.034, .024, np.linalg.norm(X - M_ - .008 * up, axis=1)) * ss(.55, .95, t) * ss(.2, .5, mine + W[:, IX["index" + q]]))[on, None]
            for _ in range(14):
                for lam in (.55, -.57): Y[on] += lam * g_ * ((A[on] @ Y) / deg[on, None] - Y[on])
            Z = Y - X
            D[on] += .5 * np.linalg.solve(M[on], Z[on][:, :, None])[:, :, 0]
        # the muscle at the thumb's root is pressed together when the thumb is folded: it rounds up beside its fold in the palm (the same line as foldLines() in shade.ts), and the fold is a shallow furrow
        h_ = P[:, 2] - .807; dd = (-P[:, 1] - .0374 - 88 * h_ ** 2) / np.sqrt(1 + 30976 * h_ ** 2); k = ss(.350, .340, P[:, 0] * sg) * ss(.786, .796, P[:, 2]) * ss(.822, .808, P[:, 2]) * mine * (P[:, 0] * sg > .29)
        D[:, 0] -= sg * (.0013 * ss(.0005, .007, dd) * ss(.026, .012, dd) - .0012 * np.exp(-((dd + .0005) / .0030) ** 2)) * k
        out["thumb" + q] = D + knuckles(P, W, IX, sg, grip=(1, 1), little=(1, 1), middle=(1, 0))             # the ring and the little finger are folded in every sign with a folded thumb; the middle one stands in the peace sign
    return out


# the edge of the hand on the thumb's side, from the index finger down over its root and on over the corner of the folded thumb, in the three signs where it is seen against the light (David's lines of 2026-12-27 17:56: no
# wiggles, and in the fist a round, full corner). How far along the hand from the index finger's root joint (- = towards the wrist) and how far out from it the edge is, seen from 15 degrees less than the pupil's view of the palm,
# from that view itself, and from 15 degrees more (mm). The thumb is folded in all three; index = how the finger stands (degrees back, spread)
SIGNS = {
    "point": (THUMB_FIST, (-8, 2), (-62, -56, -50, -44, -38, -32, -26, -20, -14, -8, -2, 4, 10, 16, 22), (20.8, 23.7, 25.6, 26.8, 27.3, 26.9, 24.6, 20, 15.2, 12.2, 10.8, 10.2, 9.9, 9.8, 9.7), (17, 19, 20.2, 20.7, 20.5, 19.9, 18.4, 15.4, 12.4, 10.7, 10.1, 9.8, 9.7, 9.6, 9.5), (13.9, 15, 15.3, 15.5, 15.5, 15.2, 14.2, 12.8, 11.6, 10.6, 10.3, 10, 9.6, 9.3, 9.1)),
    "peace": (THUMB_PEACE, (-8, -13), (-62, -56, -50, -44, -38, -32, -26, -20, -14, -8, -2, 4, 10, 16, 22), (18.6, 21.3, 22.4, 22.6, 22.4, 21.4, 19, 15.4, 12.4, 11, 10.9, 11.5, 12.8, 14.3, 15.4), (15.7, 17.5, 17.7, 17, 16, 14.9, 13.3, 11.7, 10.8, 10.4, 10.6, 11.3, 12.5, 13.9, 14.9), (13.1, 14.1, 13.6, 13, 12.5, 11.9, 11.3, 10.7, 10.4, 10.3, 10.6, 11.1, 12, 13.1, 14)),
    "fist": (THUMB_FIST, None, (-62, -56, -50, -44, -38, -32, -26, -20, -14, -8, -2, 4, 8), (20.8, 23.7, 25.6, 26.8, 27.3, 26.9, 24.8, 20.8, 17.9, 16.2, 14.9, 13.4, 12), (17, 19, 20.3, 20.8, 20.7, 20.3, 19.2, 16.8, 15.2, 14.7, 14.2, 12.9, 11.3), (13.9, 15, 15.4, 15.6, 15.7, 15.5, 14.6, 13.4, 13, 13.1, 12.9, 11.4, 9.6))}
def settle(P, W, T, IX, F):
    """the last touch on the shapes from fist() and folded(): the hand is posed in each of the three signs with its shapes on, its edge on the thumb's side is drawn along SIGNS, and what that takes goes into the thumb's shape
    (a third from each sign) and then, away from the thumb, into the fist's: what the fist needs on the thumb stays out of the fist's own shape, or it would show as a step on the thumb of a thumbs-up"""
    E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); F = {k: v.copy() for k, v in F.items()}; from scipy.sparse import coo_matrix
    A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(len(P), len(P))).tocsr(); deg = np.asarray(A.sum(1)).ravel()
    for sg, q in ((1., "L"), (-1., "R")):
        J = [np.array(p) * [sg, 1, 1] for p in joints()["index"]]; on = (P[:, 0] * sg > .29) & (P[:, 2] < .86); a = unit(np.array([sg * .155, .013, -.988])); o = np.array([sg * .264, -.964, .029]); o = unit(o - a * (a @ o)); v = unit(np.array([sg, 0, 0]) - a * (sg * a[0]) - o * (sg * o[0]))
        near = on & (np.linalg.norm((P - J[0]) - np.outer((P - J[0]) @ a, a), axis=1) < .05); Th = T[near[T].all(1) & (np.linalg.norm(P[T].mean(1) - J[0], axis=1) < .055)]; H = np.flatnonzero(on); AH, dH, EH = A[H], deg[H, None], E[on[E].all(1)]
        own = (ss(.35, .75, W[:, [IX[b + q] for b in ("thumbBase", "thumb", "thumbTip")]].sum(1)) * ss(.10, .0, W[:, IX["index" + q]]))[:, None]
        def bring(sign, D, share, last=False, below=99):
            thumb, index, t, *lines = SIGNS[sign]; m_ = np.array(t) <= below; t, *lines = (np.array(v)[m_] for v in (t, *lines)); pose = {b: p for b, p in fist_pose(sg, thumb=thumb).items() if sign == "fist" or b.startswith("thumb")}
            if index:
                R = _rot([1, 0, 0], np.radians(index[1])) @ _rot(np.cross(unit(J[1] - J[0]), [-sg, 0, 0]), np.radians(index[0])); pose["index" + q] = (R, J[0], J[0]); R2 = R @ _rot(np.cross(unit(J[2] - J[1]), [-sg, 0, 0]), np.radians(-19)); at = J[0] + R @ (J[1] - J[0]); pose["indexTip" + q] = (R2, at, J[1]); pose["indexEnd" + q] = (R2, at + R2 @ (J[2] - J[1]), J[2])
            X = P + F["thumb" + q] + F["side" + q] + (F["fist" + q] if sign == "fist" else 0); Y = np.zeros_like(P); M = np.zeros((len(P), 3, 3)); tw = np.zeros(len(P))
            for b, (R, at, j) in pose.items():
                w = W[:, IX[b]]; i = np.flatnonzero(w > 1e-6); Y[i] += w[i, None] * ((X[i] - j) @ R.T + at); M[i] += w[i, None, None] * R; tw[i] += w[i]
            Y += (1 - tw)[:, None] * X; M += (1 - tw)[:, None, None] * np.eye(3); Z = Y
            for turn, l in zip((-15, 0, 15), lines):
                c = np.radians(turn); n = o * np.cos(c) + v * np.sin(c); Z = fair(Z, EH, on, a, n, (t / 1e3 + J[0] @ a, l / 1e3 + J[0] @ n), reach=.008, ends=(.004, .004), rounds=1); S_ = Z - Y
                for _ in range(2): S_[H] = S_[H] * .5 + .5 * (AH @ S_) / dH
                Z = Y + S_
            if last:
                Z = untangle(Z, Th, A, deg)
                if sign == "fist":                                                                       # and its corner over the knuckle round, without a step
                    k = (.6 * near * ss(.017, .010, np.linalg.norm(P - J[0] - a * .006 - o * .008, axis=1)))[:, None]
                    for _ in range(12):
                        for lam in (1., -1.03): Z = Z + lam * k * ((A @ Z) / deg[:, None] - Z)
            Z = Y + (Z - Y) * share; i = np.flatnonzero(np.abs(Z - Y).max(1) > 1e-7); D[i] += np.linalg.solve(M[i], (Z - Y)[i][:, :, None])[:, :, 0]
        for k in range(10): D = np.zeros_like(P); bring("point", D, 1 / 3, k > 7); bring("peace", D, 1 / 3, k > 7); bring("fist", D, own / 3, k > 7, -20); F["thumb" + q] += D
        for k in range(8): D = np.zeros_like(P); bring("fist", D, 1 - own, k > 6); F["fist" + q] += D
    return F


# the thumb of a thumbs-up (David 2026-12-30: it does not stand clearly up, and its shape is to be the reference's). How it stands, in degrees (moves/hands.ts UP), and how far its joint slides out of the hand (LIFT there, m).
# UP_AT = the hand as one sees it then, in the left hand's own directions: across to the thumb's pad, up, and out to the one who looks. UP_EDGE = the two edges of the thumb in David's reference: height over the joint before the nail,
# how far out on the nail's side and on the pad's (mm): straight along the nail, a full pad, narrower under the joint, wider again where it leaves the hand
THUMB_UP, UP_LIFT = {"baseAway": -18.3, "baseAcross": -14.3, "baseTurn": 2.7, "away": -8.1, "across": -11.2, "turn": 0., "fold": -20.3}, -.0040
UP_AT = (-.9935, -.0621, -.0957), (.0963, -.9063, -.4115), (.0611, .418, -.9064)
UP_EDGE = ((-16.8, -12.6, -8.4, -4.2, 0, 4.2, 8.4, 12.6, 16.8, 21., 25.2, 28., 30., 31.8, 32.5),
           (-18.6, -15.9, -13.9, -12.8, -12.3, -12.1, -11.9, -11.5, -11.3, -11.5, -11.3, -10.3, -8.8, -5.8, -2.8),
           (9.5, 8.7, 8.6, 9.3, 9.9, 11.0, 11.4, 11.2, 10.6, 9.5, 8.0, 6.4, 4.7, 2.0, -0.6))
# and the edges of the whole hand in the same picture (his thumbs-up of 2026-12-30 11:16; mm from the same joint, up and across): the side of the knuckles, where the root of the thumb runs softly into the index finger's knuckle,
# the thumb's root on the other side, and the middle joints of the four fingers. UP_SEAMS = the seams between the fingers, which go on as valleys between the knuckles: how high, how deep
UP_SEAMS = (-41.2, -61.4, -81.2), .0030                                        # how high (mm), how deep
UP_BACK = ((-103., -98., -93., -88.5, -84.5, -82.3, -81.2, -80.1, -77.5, -74., -71.3, -68.5, -65., -62.6, -61.4, -60.2, -57.5, -54., -51.3, -48.5, -45., -42.4, -41.2, -40., -37., -33., -29., -25.5, -22.8, -20.9, -17.8, -14.0, -10.2, -6.4, -2.6),      # the side of the knuckles: one round bow for each,
           (-25.5, -31.2, -34.2, -35.4, -34.9, -34.0, -33.6, -34.0, -35.4, -36.4, -36.7, -36.4, -35.5, -34.3, -33.9, -34.4, -35.8, -36.8, -37.1, -36.8, -35.8, -34.6, -34.1, -34.2, -34.4, -34.6, -34.2, -32.0, -28.8, -25.0, -20.4, -17.2, -15.1, -13.6, -12.4))      # and a soft dip at each seam (David 2026-12-30 13:07)
UP_ROOT = (-19., -14., -10.2, -6.4, -2.6), (9.2, 8.3, 8.2, 8.6, 9.3)
UP_WEB = (-38., -32., -26., -21., -16.8, -12.6, -8.4), (-27.4, -25.8, -23.9, -21.6, -19.0, -16.1, -13.9)
UP_FRONT = (-102.0, -100.3, -99.6, -97.8, -95.9, -91.7, -87.1, -83.3, -81.2, -79.2, -77.0, -73.4, -69.8, -64.5, -61.4, -57.3, -54.1, -50.3, -46.3, -43.1, -41.2, -39.0, -35.7, -32.6, -26.0, -21.0, -19.5), (10.0, 14.0, 18.5, 21.5, 23.2, 24.2, 24.2, 23.2, 23.6, 26.0, 27.6, 28.6, 28.4, 27.3, 25.2, 27.3, 29.3, 30.2, 29.3, 27.3, 25.0, 27.2, 28.9, 28.7, 27.3, 23.2, 18.0)
UP_FOLD = .0034                                                                 # and how deep the narrow folds are in which the lines between the fingers go on toward the knuckles
# the four fingers as straight, level bars of one width: upper and lower edge, how far out the end reaches (mm), and how much rounder than the others its upper corner is. UP_KNUCKLES = how far the knuckles stand out (above 0)
# and the taut skin between them sinks in, along the height (David 2026-12-30 12:17: the lines between the fingers a little longer, the knuckles as a wave, no crookedness)
UP_BARS = {"index": (-19.4, -42.3, 28.9, 1.6), "middle": (-41.1, -62.3, 30.2, 1.), "grip": (-61.3, -81.2, 28.6, 1.), "little": (-80.4, -100.6, 24.2, 1.)}
UP_KNUCKLES = (-103., -98., -91.5, -87., -82.7, -78., -72.5, -67., -62.7, -58., -52.5, -47., -41.7, -36., -31., -25., -19.), (0., .5, 1.4, .3, -1.6, .3, 1.8, .3, -1.7, .4, 2.2, .3, -1.8, .2, 1.5, .5, 0.)


def _round_end(Z, E, on, axes, I, bar, deep=10., much=1.):
    """the bent finger's end as one sees it in the thumbs-up: a full, round corner above and below (the points are moved out or in from a middle point, all in the same proportion, so that no corner stands out)"""
    hi, lo, end, top = bar; e = E[on[E].all(1)]; i = np.flatnonzero(on); f = np.linspace(0, 1, 9)[:, None]; bins = np.linspace(-90, 90, 37); Z = Z.copy()
    for _ in range(4):
        a, b = ((Z - I) @ axes[0] * 1e3 - (end - deep), (Z - I) @ axes[1] * 1e3 - (hi + lo) / 2); x, y = ((g[e[:, 0]] * (1 - f) + g[e[:, 1]] * f).ravel() for g in (a, b)); ok = x > 0; t = np.degrees(np.arctan2(y[ok], x[ok])); d = np.hypot(x, y)[ok]
        c = np.array([d[np.abs(t - m) < 4].max(initial=0) for m in bins]); half = (hi - lo) / 2; n = np.where(bins > 0, 2.4 - .4 * (top - 1), 2.15); q = np.radians(bins); w = (np.abs(np.cos(q) / deep) ** n + np.abs(np.sin(q) / half) ** n) ** (-1 / n)
        m = np.where(c > 0, w / np.maximum(c, 1), 1); t, d = np.degrees(np.arctan2(b[i], a[i])), np.hypot(a[i], b[i]); k = 1 + (np.interp(t, bins, m) - 1) * ss(.4, .95, d / np.maximum(np.interp(t, bins, c), 1)) * ss(0, 3, a[i]) * much[i]
        Z[i] += np.outer((k - 1) * a[i] / 1e3, axes[0]) + np.outer((k - 1) * b[i] / 1e3, axes[1])
    return Z


def _raise(P, W, IX, F, sg, q):
    """the hand as it stands in the thumbs-up, with the shapes F in it: the points, how each one is turned, the pose, and how far the thumb is lifted"""
    J = [np.array(p) * [sg, 1, 1] for p in joints()["thumb"]]; C = np.array(CMC) * [sg, 1, 1]; pose = fist_pose(sg, thumb=THUMB_UP); slide = pose["thumbBase" + q][0] @ unit(J[0] - C) * UP_LIFT; X = np.zeros_like(P); M = np.zeros((len(P), 3, 3)); tw = np.zeros(len(P)); P = P + F
    for b, (R, at, j) in pose.items(): w = W[:, IX[b]]; i = np.flatnonzero(w > 1e-6); X[i] += w[i, None] * ((P[i] - j) @ R.T + at + (slide if b in ("thumb" + q, "thumbTip" + q) else 0)); M[i] += w[i, None, None] * R; tw[i] += w[i]
    return X + (1 - tw)[:, None] * P, M + (1 - tw)[:, None, None] * np.eye(3), pose, slide


def rounder(P, W, T, IX, S, src, F, *more):
    """more points where the outline of the thumbs-up showed the corners of the triangles: the knuckles, the finger ends and the index finger's upper edge (David 2026-12-30 13:07: soft bows). Each new one lies halfway along a side, a little out on
    the round of the two normals, as the hand is seen: in the raised hand for upL and upR, at rest for the others. The old points stay where they are. F = the corrective shapes, more = other numbers for each point. Returns P, W, T, S, src, F and more, for the new points too"""
    from scipy.sparse import eye; near = np.zeros(len(P), bool); seen = {}
    for sg, q in ((1., "L"), (-1., "R")):
        X, M, pose, slide = _raise(P, W, IX, F["fist" + q] + F["side" + q] + F["up" + q], sg, q); seen[q] = X; u, h, v = ((X - pose["thumbTip" + q][1] - slide) @ (np.array(a) * [sg, 1, 1]) * 1e3 for a in UP_AT); tip = W[:, [IX[f + NAMES_[2] + q] for f in ("index", "middle", "grip", "little")]].sum(1)
        near |= (P[:, 0] * sg > .27) & (h < -14) & (h > -106) & (v > 24) & (tip < .5) & (W[:, [IX[b + q] for b in ("thumb", "thumbTip", "thumbBase")]].sum(1) < .3) & ((u < -16) | (u > 13) | (h > -30))
    R, T2, src2 = finest(eye(len(P), format="csr"), T, src, near); a, b = (R[len(P):].indices.reshape(-1, 2)[:, k] for k in (0, 1))
    def half(Y):
        N = normals(Y, T); d = Y[b] - Y[a]; o = ((d * N[a]).sum(1)[:, None] * N[a] - (d * N[b]).sum(1)[:, None] * N[b]) / 8; return np.r_[Y, (Y[a] + Y[b]) / 2 - o * np.minimum(1, .15 * np.linalg.norm(d, axis=1) / np.maximum(np.linalg.norm(o, axis=1), 1e-9))[:, None]]
    P2 = half(P); W2 = R @ W; F2 = {k: half(P + d) - P2 for k, d in F.items() if k[:2] != "up"}
    for sg, q in ((1., "L"), (-1., "R")): X, M, *_ = _raise(P2, W2, IX, F2["fist" + q] + F2["side" + q], sg, q); D = half(seen[q]) - X; i = np.flatnonzero((np.abs(D).max(1) > 1e-7) & (P2[:, 0] * sg > .27)); up = np.zeros_like(P2); up[i] = np.linalg.solve(M[i], D[i][:, :, None])[:, :, 0]; up[:len(P)] = F["up" + q]; F2["up" + q] = up
    return P2, W2, T2, (R @ S).tocsr(), src2, F2, *(R @ m for m in more)


def lit(pk, P, W, T, IX, F):
    """how the light falls on the raised hand. The app works out which way the skin faces in the hand at rest, with the shapes on, and turns it with the bones: beside the index finger's knuckle, where a point follows two bones that lie at a right angle, that
    was up to 160 degrees wrong, and showed as a dark notch. So the way each point faces is worked out here in the raised hand and lies with upL and upR in the file (bytes, 127 = 2), as what is to be added to the skin's own way and the fist's (figure.ts fistTarget())"""
    from pack import ax; n0 = normals(P, T)
    for sg, q in ((1., "L"), (-1., "R")):
        X, M, *_ = _raise(P, W, IX, F["fist" + q] + F["side" + q] + F["up" + q], sg, q); own = P[:, 0] * sg > .27; d = np.zeros_like(P)
        d[own] = (unit(np.linalg.solve(M[own], normals(X, T)[own][:, :, None])[:, :, 0]) - normals(P + F["fist" + q], T)[own] - normals(P + F["side" + q], T)[own] + n0[own]); mo = pk.meshes["skin"]["mo"]["up" + q]; a, n = mo[2:4]; mo.append(pk._add(np.round(np.clip(ax(d[pk.order["skin"]])[a:a + n] / 2, -1, 1) * 127).astype(np.int8)))


def raised(P, W, T, IX, F):
    """the corrective shape of the thumbs-up, one for each hand (upL, upR), blended in as the thumb is lifted (upright() in moves/hands.ts), on top of the fist's (F): the thumb's edges are UP_EDGE, and the hand's the ones above.
    No other sign has it"""
    from scipy.sparse import coo_matrix; from scipy.interpolate import PchipInterpolator
    n = len(P); E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr(); deg = np.asarray(A.sum(1)).ravel(); out = {}
    for sg, q in ((1., "L"), (-1., "R")):
        C = np.array(CMC) * [sg, 1, 1]; X, M, pose, slide = _raise(P, W, IX, F["fist" + q] + F["side" + q], sg, q); I = pose["thumbTip" + q][1] + slide; ac, up, vi = (np.array(v) * [sg, 1, 1] for v in UP_AT)
        u, h, v = ((X - I) @ a * 1e3 for a in (ac, up, vi)); th = W[:, [IX["thumb" + q], IX["thumbTip" + q]]].sum(1) * (P[:, 0] * sg > 0); on = th > .3; full = ss(.15, .9, th) * ss(-22, -9, h); top = h[th > .5].max()
        Y = X + np.outer(np.where(h > 0, (UP_EDGE[0][-1] - top) * (np.clip(h, 0, top) / top) ** 1.4, 0) * full / 1e3, up); hh = (Y - I) @ up * 1e3; at = np.arange(-20, UP_EDGE[0][-1] - .4, .5)
        edge = lambda o: _outline(Y, E, on, up, o, at / 1e3 + I @ up) * 1e3 - I @ o * 1e3
        a_ = np.array(UP_EDGE[0]); t_ = np.clip(at, a_[0], a_[-1]); L, H, TL, TR, c = (np.interp(hh, at, z) for z in (-edge(-ac), edge(ac), PchipInterpolator(a_, UP_EDGE[1])(t_), PchipInterpolator(a_, UP_EDGE[2])(t_), .5 * (edge(vi) - edge(-vi))))
        f = full * ss(-16, -6, hh); u2 = TL + (u - L) * (TR - TL) / np.maximum(H - L, 1); Z = Y + np.outer((u2 - u) * f / 1e3, ac) + np.outer((v - c) * .05 * f / 1e3, vi)
        Z -= np.outer(.0014 * np.exp(-((hh + .6) / 1.6) ** 2) * ss(-.5, .5, (u2 - (TL + TR) / 2) / np.maximum((TR - TL) / 2, 1)) * full, ac)                                      # the furrow under the pad, at the joint
        D = Z - X; k = (.5 * ss(.05, .5, th) * ss(-26, -14, h))[:, None]
        for _ in range(3): D += ((A @ D) / deg[:, None] - D) * k
        Z = X + D; k = (.6 * ss(.024, .013, np.linalg.norm(X - pose["thumb" + q][1] - slide, axis=1)) * ss(.02, .2, W[:, [IX["thumb" + q], IX["thumbBase" + q]]].sum(1)))[:, None]     # and where it leaves the hand without a step
        for _ in range(60):
            for lam in (1., -1.02): Z = Z + lam * k * ((A @ Z) / deg[:, None] - Z)
        # the skin over the thumb's muscle, pressed together at the wrist as the thumb lifts, and the web beside the index finger are drawn smooth too
        mid = (pose["thumb" + q][1] + slide + C) / 2; k = (.6 * ss(.046, .034, np.linalg.norm(X - mid, axis=1)) * ss(.9, .5, th) * ss(.785, .795, P[:, 2]) * (P[:, 0] * sg > .28) * np.maximum(ss(.02, .15, W[:, IX["thumbBase" + q]]), ss(.03, .02, np.linalg.norm(X - C, axis=1))))[:, None]
        for _ in range(60):
            for lam in (1., -1.02): Z = Z + lam * k * ((A @ Z) / deg[:, None] - Z)
        # the edges of the hand (UP_BACK, UP_ROOT, UP_FRONT), and the valleys between the knuckles
        base = W[:, [IX[b + q] for b in ("thumb", "thumbTip", "thumbBase")]].sum(1); hand = (base + W[:, [IX[b] for b in pose]].sum(1) + W[:, IX["hand" + q]] > .5) & (P[:, 0] * sg > .27); line = lambda t, o: (np.array(t[0]) / 1e3 + I @ up, np.array(t[1]) / 1e3 * o + I @ (ac * o))
        Z0 = Z.copy(); Z = fair(Z, E, hand, up, -ac, line(UP_BACK, -1), reach=.012, ends=(.006, .004)); Z = fair(Z, E, hand & (base > .2), up, ac, line(UP_ROOT, 1), reach=.012, ends=(.004, .004)); tip = W[:, [IX[f + NAMES_[2] + q] for f in ("index", "middle", "grip", "little")]].sum(1); in_ = ss(0, .9, W[:, IX["little" + NAMES_[2] + q]]); Z += np.outer(in_ * .0022, up); Z -= np.outer(in_ * .0066 + ss(0, .9, W[:, IX["grip" + NAMES_[2] + q]]) * .0014, ac); Z = fair(Z, E, hand & (W[:, [IX[f + e + q] for f in ("index", "middle", "grip", "little") for e in NAMES_]].sum(1) > .5) & (tip < .35), up, ac, line(UP_FRONT, 1), reach=.016, ends=(.004, .004))
        F4 = ("index", "middle", "grip", "little"); w4 = [W[:, [IX[f + e + q] for e in NAMES_]].sum(1) for f in F4]
        def level(Z):
            """the crease between two fingers lies level, at the height of the line between them, all the way in to the knuckles"""
            for a_, b_, s_ in zip(w4, w4[1:], UP_SEAMS[0]):
                u, h, v = ((Z - I) @ a * 1e3 for a in (ac, up, vi)); i = np.flatnonzero(hand & (np.abs(a_ - b_) < .06) & (np.minimum(a_, b_) > .03) & (v > 47) & (u < -3) & (np.abs(h - s_) < 6)); g = np.arange(-30, -3.9, 2); w = np.exp(-((u[i] - g[:, None]) / 1.6) ** 2) + 1e-9; at = np.interp(u, g, w @ h[i] / w.sum(1))
                Z = Z + np.outer((s_ - at) * np.exp(-((h - at) / 8) ** 2) * ss(-1, -5, u) * ss(-36, -28, u) * ss(25, 42, v) * hand / 1e3, up)
            return Z
        flat = lambda t, o: (np.array(t[0]) / 1e3 + I @ ac, np.array(t[1]) / 1e3 * o + I @ (up * o)); one = lambda f: hand & (W[:, IX[f + q]] + W[:, IX[f + NAMES_[1] + q]] > .5) & (tip < .35)
        u, h, v = ((Z - I) @ a * 1e3 for a in (ac, up, vi)); Z += np.outer(PchipInterpolator(*UP_KNUCKLES)(np.clip(h, -103, -19)) / 1e3 * np.exp(-((u + 27) ** 2 + (v - 50) ** 2) / 260) * hand, vi * .6 - ac * .8)
        Z = level(fair(Z, E, hand, up, -ac, line(UP_BACK, -1), reach=.012, ends=(.004, .004)))
        for _ in range(3):
            v = (Z - I) @ vi * 1e3
            for f, (hi, lo, end, top_) in UP_BARS.items():
                # only the side one sees: the part of the finger that bends in behind it keeps its thickness
                deep = v - (pose[f + NAMES_[1] + q][1] - I) @ vi * 1e3; much = ss(-8, -2, deep); near = one(f) & (deep > -5); at = (-17., -5., 5., end - 10., end - 5.6, end - 3., end - 1.2); d = np.array([0, 0, 0, 0, .3, 2., 4.4]); Z = fair(Z, E, one(f) if f == 'index' else near, ac, up, flat(((-2., 2.) + at[2:], hi - d * top_) if f == 'index' else (at, hi - d * top_), 1), reach=.009, ends=(.006, .0005)); Z = fair(Z, E, near, ac, -up, flat((at, lo + d), -1), reach=.009, ends=(.006, .0005), much=much); Z = fair(Z, E, one(f) & (deep > 1), ac, -up, flat((at, lo + d), -1), reach=.007, ends=(.006, .0005))
            Z = fair(Z, E, one("index") | one("middle") | one("grip") | one("little"), up, ac, line(UP_FRONT, 1), reach=.012, ends=(.002, .002))
        # under the flare of the thumb's root the skin goes on in one line to the back of the hand (UP_WEB): seen from above the root stood out over the hand like a boot
        u, h, v = ((Z - I) @ a * 1e3 for a in (ac, up, vi)); web = hand & (np.abs(v - 1) < 13) & (u < 0) & (h < 4) & (h > -48); Z = fair(Z, E, web, up, -ac, line(UP_WEB, -1), reach=.014, ends=(.006, .004), rounds=8); k = (.6 * hand * ss(-2, -8, u) * ss(-2, -10, h) * ss(-44, -34, h) * ss(17, 10, np.abs(v - 1)))[:, None]
        for _ in range(40):
            for lam in (1., -1.03): Z = Z + lam * k * ((A @ Z) / deg[:, None] - Z)
        u, h, v = ((Z - I) @ a * 1e3 for a in (ac, up, vi)); near = v > 48
        for s_ in UP_SEAMS[0]: Z -= np.outer(UP_SEAMS[1] * np.exp(-((h - s_) / 2.4) ** 2) * ss(-26, -10, u) * ss(6, -3, u) * near * hand, vi)
        D = Z - Z0; k = (.5 * hand)[:, None]
        for _ in range(4): D += ((A @ D) / deg[:, None] - D) * k
        Z = Z0 + D; u, h, v = ((Z - I) @ a * 1e3 for a in (ac, up, vi)); k = (.6 * hand * np.maximum.reduce([ss(-22, -30, u) * ss(-14, -20, h) * ss(-56, -46, h), ss(8, 0, u) * ss(-12, -18, h) * ss(-44, -37, h) * ss(6, 14, v), ss(2, 8, u) * ss(.5, .9, W[:, [IX["little" + e + q] for e in NAMES_]].sum(1)) * ss(-81, -85, h)]))[:, None]          # the index finger's knuckle and the end of the little finger round, without corners
        for _ in range(16):
            for lam in (1., -1.04): Z = Z + lam * k * ((A @ Z) / deg[:, None] - Z)
        for f, bar in UP_BARS.items(): deep = (Z - pose[f + NAMES_[1] + q][1]) @ vi * 1e3; Z = _round_end(Z, E, one(f) & (deep > -7), (ac, up), I, bar, much=ss(-9, -2, deep))
        # the skin beside the index finger's knuckle lay in a tight fold there, seen from above
        k = (.6 * hand * ss(8, 4, np.linalg.norm((Z - I) @ np.stack([ac, up, vi], 1) * 1e3 - np.array([-9., -22.5, 41.]), axis=1)))[:, None]
        for n_ in range(40):
            for lam in (1., -.9 if n_ < 12 else -1.02): Z = Z + lam * k * ((A @ Z) / deg[:, None] - Z)
        # the side of the knuckles once more, after all the smoothing, the index finger's upper edge in one line from its knuckle on, and the folds between the fingers, which go on level toward the knuckles, narrow, and die away there (David 2026-12-30 12:17, 13:07)
        kn = lambda Z, reach, rounds: fair(Z, E, hand & (Z @ vi > I @ vi + .020) & (base < .2), up, -ac, line([t[2:27] for t in UP_BACK], -1), reach=reach, ends=(.006, .005), rounds=rounds, much=ss(20, 44, (Z - I) @ vi * 1e3)); Z1 = Z; Z = kn(level(Z), .014, 5); D = Z - Z1; k = (.5 * hand * ss(-10, -18, (Z - I) @ ac * 1e3))[:, None]
        for _ in range(8): D += ((A @ D) / deg[:, None] - D) * k
        Z = kn(Z1 + D, .012, 2)
        u, h, v = ((Z - I) @ a * 1e3 for a in (ac, up, vi)); Z = fair(Z, E, hand & (base < .2) & (v > 28) & (h > -32), ac, up, flat(((-26., -22., -10., 4., 12.), (-21., -19.8, -19.4, -19.4, -19.4)), 1), reach=.007, ends=(.004, .006))
        u, h, v = ((Z - I) @ a * 1e3 for a in (ac, up, vi)); k = (.6 * hand * (tip < .1) * ss(-15, -10, u) * ss(6, 1, u) * ss(42, 47, v) * np.maximum.reduce([ss(5, 2.5, np.abs(h - s_ - 1)) for s_ in UP_SEAMS[0][1:]]))[:, None]              # where the middle and the ring finger part, and the ring and the little one: no wave in the line
        for _ in range(14):
            for lam in (1., -1.03): Z = Z + lam * k * ((A @ Z) / deg[:, None] - Z)
        deep = (Z - pose[F4[2] + NAMES_[1] + q][1]) @ vi * 1e3; Z = fair(Z, E, one("grip") & (deep > -4), ac, -up, flat(((-9., 0., UP_BARS["grip"][2] - 9.), (UP_BARS["grip"][1],) * 3), -1), reach=.006, ends=(.003, .004))                  # the ring finger lies in front of the little one, so there one sees its lower edge
        for f, (hi, _, end, _) in list(UP_BARS.items())[1:]: deep = (Z - pose[f + NAMES_[1] + q][1]) @ vi * 1e3; Z = fair(Z, E, hand & (w4[F4.index(f)] > .4) & (tip < .35) & (deep > -12), ac, up, flat(((-13., 0., end - 10., end - 5.6, end - 3.), (hi, hi, hi, hi - .3, hi - 2.)), 1), reach=.006, ends=(.003, .002))
        u, h, v = ((Z - I) @ a * 1e3 for a in (ac, up, vi))
        for a_, b_ in zip(w4, w4[1:]): Z -= np.outer(UP_FOLD * np.exp(-((a_ - b_) / .22) ** 2) * ss(.03, .10, np.minimum(a_, b_)) * ss(-23, -6, u) * ss(4, -3, u) * (hand & (tip < .1) & (v > 40)), vi)
        Z = untangle(Z, T[hand[T].all(1)], A, deg)
        D = Z - X; i = np.flatnonzero(np.abs(D).max(1) > 1e-7); out["up" + q] = np.zeros_like(P); out["up" + q][i] = np.linalg.solve(M[i], D[i][:, :, None])[:, :, 0]
    return out
