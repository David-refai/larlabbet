"""Recorded human motion laid on the figure's skeleton (docs/avatar.md, "Movements").

    python3 tools/avatar/motion.py            writes every clip in CLIPS to app/src/avatar/moves/clips/<name>.ts
    python3 tools/avatar/motion.py run wave   only these
    python3 tools/avatar/motion.py --json out/ run     the same as plain JSON, to look at with view.mjs before it is in the app

Moves that were posed by hand looked like a doll: only the arm moved, and "the hand feels like a piece of its own, not joined to the body" (David 2026-12-23).
In a recording everything answers: the hips and the back carry the arm, the shoulder lifts with it, the other arm balances, the knees give after.

The recordings are fetched to a cache outside the repo (they must not lie in it) and only the turns of our own joints are written down:
- Microsoft Rocketbox motions (MIT, (c) 2020 Microsoft): gestures, with fingers. The notice in clips/LICENSE.md goes with them.
- CMU Graphics Lab Motion Capture Database: walking, running, jumping. Free to use in products; the recordings themselves may not be sold."""
import base64, json, os, re, struct, sys, urllib.request
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "../../app/src/avatar/moves/clips"); CACHE = os.environ.get("MOTION_CACHE", os.path.expanduser("~/.cache/larlabbet-motion"))
FROM = "https://huggingface.co/datasets/codepawl/"

# ---- turns (x, y, z, w), many at a time -------------------------------------------------------------------------------------------------
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
def mul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)
inv = lambda q: q * np.array([-1, -1, -1, 1.])
def rot(q, v): u, w = q[..., :3], q[..., 3:]; t = 2 * np.cross(u, v); return v + w * t + np.cross(u, t)
def slerp(a, b, k):
    d = (a * b).sum(-1, keepdims=True); b = np.where(d < 0, -b, b); d = np.abs(d).clip(0, 1); th = np.arccos(d); s = np.sin(th); near = s < 1e-5; s = np.where(near, 1, s)
    return unit(np.where(near, a + (b - a) * k, (np.sin((1 - k) * th) * a + np.sin(k * th) * b) / s))
ONE = np.array([0, 0, 0, 1.]); X, Y, Z = np.eye(3)
def turn(axis, ang): ang = np.asarray(ang, float)[..., None]; return np.concatenate([np.asarray(axis, float) * np.sin(ang / 2), np.cos(ang / 2)], -1)
def quat(m):
    """turn matrices -> turns"""
    f = np.asarray(m).reshape(-1, 3, 3); o = np.empty((len(f), 4)); d = np.stack([f[:, 0, 0], f[:, 1, 1], f[:, 2, 2], f.trace(0, 1, 2)], -1); k = d.argmax(-1)
    for i, a in enumerate(f):
        if k[i] == 3: o[i] = a[2, 1] - a[1, 2], a[0, 2] - a[2, 0], a[1, 0] - a[0, 1], 1 + d[i, 3]
        else: p = k[i]; q, r = (p + 1) % 3, (p + 2) % 3; o[i, p] = 1 + a[p, p] - a[q, q] - a[r, r]; o[i, q] = a[q, p] + a[p, q]; o[i, r] = a[r, p] + a[p, r]; o[i, 3] = a[r, q] - a[q, r]
    return unit(o).reshape(np.shape(m)[:-2] + (4,))
def frame(d, h):
    """the turn whose columns are a bone's direction, the axis it bends round (made square to it) and the third"""
    d = unit(d); h = unit(h - (h * d).sum(-1, keepdims=True) * d); return quat(np.stack([d, h, np.cross(d, h)], -1))
def same(q):
    """a turn has two signs: goes on with the one that is nearest to the picture before"""
    q = q.copy()
    for i in range(1, len(q)):
        if (q[i] * q[i - 1]).sum() < 0: q[i] = -q[i]
    return q
def soft(x, s):
    """evens out over about s pictures (Gauss), ends held"""
    if s <= 0: return x
    n = int(np.ceil(s * 3)); k = np.exp(-.5 * (np.arange(-n, n + 1) / s) ** 2); k /= k.sum(); p = np.concatenate([np.repeat(x[:1], n, 0), x, np.repeat(x[-1:], n, 0)]); return np.stack([(p[i:i + 2 * n + 1].T * k).T.sum(0) for i in range(len(x))])
step = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))

# ---- our skeleton (JS axes: x to the figure's left, y up, z to the front; no joint is turned at rest; the places are those of rig.py) ------
REST = {"hips": [0, .79, -.025], "spine": [0, .9, -.02], "chest": [0, 1.05, -.022], "neck": [0, 1.22, -.04], "head": [0, 1.315, -.038]}
for s, q in ((1, "L"), (-1, "R")): REST.update({k + q: [s * x, y, z] for k, (x, y, z) in dict(shoulder=(.03, 1.205, -.03), arm=(.148, 1.185, -.038), fore=(.249, 1.0, -.036), hand=(.339, .84, .022), leg=(.08, .745, -.025), shin=(.0936, .43, -.041), foot=(.1105, .1, -.061)).items()})
UP = {"hips": None, "spine": "hips", "chest": "spine", "neck": "chest", "head": "neck"}
for q in "LR": UP.update({"shoulder" + q: "chest", "arm" + q: "shoulder" + q, "fore" + q: "arm" + q, "hand" + q: "fore" + q, "leg" + q: "hips", "shin" + q: "leg" + q, "foot" + q: "shin" + q})
REST = {k: np.array(v, float) for k, v in REST.items()}
BODY = ["hips", "spine", "chest", "neck", "head"] + [n + q for q in "LR" for n in ("shoulder", "arm", "fore", "hand")]; LEGS = [n + q for q in "LR" for n in ("leg", "shin", "foot")]
SOLE = np.array([[0, -.10, -.064], [0, -.10, .10], [0, -.088, .175]])   # the shoe under the ankle: heel, ball, tip
PALM = {q: np.array([s * .236, -.972, 0]) * .075 for s, q in ((1, "L"), (-1, "R"))}   # from the wrist to the middle of the open hand
F0 = {}
for s, q in ((1, "L"), (-1, "R")):
    a, f = REST["fore" + q] - REST["arm" + q], REST["hand" + q] - REST["fore" + q]; h = np.cross(a, f); F0["arm" + q], F0["fore" + q] = frame(a, h), frame(f, h)
    F0["hand" + q] = frame(np.array([s * .236, -.972, 0]), np.array([-s * .154, 0, .988]))   # wrist to the middle knuckle; from the little finger to the index finger
    for n, m in (("leg", "shin"), ("shin", "foot")): F0[n + q] = frame(REST[m + q] - REST[n + q], X)

# ---- a recording: glTF with one skeleton and one animation --------------------------------------------------------------------------------
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
class Glb:
    """names, and for every picture the turn R (T, J, 4) and the place P (T, J, 3) of each joint in the room"""
    def __init__(self, path, fps=30.):
        f = open(path, "rb").read(); n = struct.unpack("<I", f[12:16])[0]; j = self.j = json.loads(f[20:20 + n]); self.bin = f[20 + n + 8:]; N = j["nodes"]; up = [-1] * len(N)
        for i, x in enumerate(N):
            for c in x.get("children", []): up[c] = i
        A = j["animations"][0]; ends = [self.acc(s["input"]) for s in A["samplers"]]; t0, t1 = min(e.min() for e in ends), max(e.max() for e in ends); T = self.T = int(round((t1 - t0) * fps)) + 1; ts = t0 + np.arange(T) / fps; self.fps = fps
        t, r = [np.repeat(np.array([x.get(k, d) for x in N], float)[None], T, 0) for k, d in (("translation", [0, 0, 0]), ("rotation", [0, 0, 0, 1]))]; size = np.array([x.get("scale", [1, 1, 1]) for x in N], float)
        for c in A["channels"]:
            s = A["samplers"][c["sampler"]]; k = self.acc(s["input"]).reshape(-1).astype(float); v = self.acc(s["output"]).astype(float); i, p = c["target"].get("node"), c["target"]["path"]
            if s.get("interpolation") == "CUBICSPLINE": v = v.reshape(len(k), 3, -1)[:, 1]
            a = np.searchsorted(k, ts, side="right").clip(1, max(1, len(k) - 1)) - 1; b = (a + 1).clip(0, len(k) - 1); w = ((ts - k[a]) / np.maximum(k[b] - k[a], 1e-9)).clip(0, 1)[:, None]
            if p == "rotation": r[:, i] = slerp(unit(v[a]), unit(v[b]), w)
            elif p == "translation": t[:, i] = v[a] + (v[b] - v[a]) * w
        self.R, self.P = np.zeros((T, len(N), 4)), np.zeros((T, len(N), 3)); S = np.ones((len(N), 3)); todo = [i for i, u in enumerate(up) if u < 0]; self.ix = {x.get("name", str(i)): i for i, x in enumerate(N)}
        while todo:
            i = todo.pop(); u = up[i]; todo += N[i].get("children", [])
            if u < 0: self.R[:, i], self.P[:, i], S[i] = r[:, i], t[:, i], size[i]
            else: self.R[:, i] = unit(mul(self.R[:, u], r[:, i])); self.P[:, i] = self.P[:, u] + rot(self.R[:, u], S[u] * t[:, i]); S[i] = S[u] * size[i]
    def acc(self, i):
        a = self.j["accessors"][i]; v = self.j["bufferViews"][a["bufferView"]]; d = CT[a["componentType"]]; c = NC[a["type"]]; o = v.get("byteOffset", 0) + a.get("byteOffset", 0); w = np.dtype(d).itemsize * c; st = v.get("byteStride") or w
        x = np.frombuffer(self.bin, d, a["count"] * c, o).reshape(-1, c) if st == w else np.stack([np.frombuffer(self.bin, d, c, o + k * st) for k in range(a["count"])]); return np.maximum(x / {5120: 127., 5121: 255., 5122: 32767., 5123: 65535.}[a["componentType"]], -1) if a.get("normalized") else x
    def turns(self, n): return self.R[:, self.ix[n]]
    def at(self, n): return self.P[:, self.ix[n]]
def fetch(url, name):
    p = os.path.join(CACHE, name)
    if not (os.path.exists(p) and os.path.getsize(p) > 1000): os.makedirs(os.path.dirname(p), exist_ok=True); urllib.request.urlretrieve(FROM + url, p)
    return p

# ---- a take: the turn of each of our joints in the room (W), the hips' way, the ankles, the fingers -------------------------------------------
class Take:
    """W[joint] (T, 4) in the room, hip (T, 3) = the hips' way from standing, foot[side] = the ankle's place (T, 3) as it would be for our leg, G[side] (T, 3) = index, grip, thumb (hands.ts),
    E (T, FACE + 1) = the face, if it was recorded (`face`)"""
    def __init__(self, W, hip, foot, G, fps, E=None): self.W, self.hip, self.foot, self.G, self.fps, self.E = W, hip, foot, G, fps, np.zeros((len(hip), len(FACE) + 1)) if E is None else E
    def __len__(self): return len(self.hip)
    def map(self, f): return Take({k: f(v) for k, v in self.W.items()}, f(self.hip), {k: f(v) for k, v in self.foot.items()}, {k: f(v) for k, v in self.G.items()}, self.fps, f(self.E))
    def cut(self, a, b): return self.map(lambda x: x[int(round(a * self.fps)):int(round(b * self.fps)) + 1])
    def local(self): return {k: self.W[k] if UP[k] is None else mul(inv(self.W[UP[k]]), self.W[k]) for k in UP}
    def places(self, W=None):
        """where our joints are"""
        W = W or self.W; P = {}
        for k in UP: P[k] = REST[k] + self.hip if UP[k] is None else P[UP[k]] + rot(W[UP[k]], (REST[k] - REST[UP[k]])[None])
        return P
# ---- the face of the same person ----------------------------------------------------------------------------------------------------------------
FACE = "jaw upL upR outL outR upper lower cheekL cheekR mid inL inR tailL tailR lidL lidR underL underR side rise".split()   # as in moves/face.ts; a take has the eyes' way in the room instead of side and rise: three numbers
KIND = {}
def limit(x, m): return m * np.tanh(np.asarray(x) / m)   # a small movement stays as large as it is, a very large one is held back
frown = lambda x: np.where(x < 0, x * .35, x)   # brows that go down towards the nose make our face look angry long before a real one does
def face(c, name):
    """Rocketbox's people have bones in the face too. How far each has gone from this person's quiet face, seen from the head (x up, y forwards, z to the left), as the muscles of our face (mimic.ts).
    Our face is larger and our mouth already smiles a little when it rests, so everything goes about one and a half times as far, but never further than looks good (`limit`)"""
    B = "Bip01 "; kind = name[0]
    def places(c):
        H, O = inv(c.turns(B + "Head")), c.at(B + "Head"); return lambda n: rot(H, c.at(B + n) - O) * 1000
    if kind not in KIND: q = f"{kind}-idle-breathe-01"; g = Glb(fetch(f"rocketbox-motions-glb/resolve/main/skeleton/{q}/{q}.glb", f"rocketbox/{q}.glb")); KIND[kind] = {k[len(B):]: places(g)(k[len(B):])[:1] for k in g.ix if k.startswith(B)}
    now, rest = places(c), KIND[kind]; up = lambda n: (now(n) - rest[n])[:, 0]; T = c.T; o = {}
    jaw = np.maximum(0, -up("MJawNub")); o["jaw"] = limit(jaw * 1.5 / 17.5, 1.15); o["upper"] = limit(np.max([up("MUpperLip"), up("LUpperlip"), up("RUpperlip")], 0) * 1.5 / 7, .9); o["lower"] = limit((up("MBottomLip") + jaw) * 1.5 / 6, 1.)
    for q, s in (("L", 1), ("R", -1)):
        o["up" + q] = limit((up(q + "MouthCorner") * 1.5 + 11.5 * o["jaw"]) / 10, 1.);   # a jaw that opens takes our corner down with it (11.5 mm)
        o["out" + q] = limit((now(q + "MouthCorner") - rest[q + "MouthCorner"])[:, 2] * s * 1.5 / 9, 1.); o["cheek" + q] = limit(np.maximum(up(q + "Cheek"), up(q + "Caninus")) * 1.5 / 11, 1.1)
        o["in" + q] = frown(limit(up(q + "InnerEyebrow") * 1.9 / 15, 1.2)); o["tail" + q] = limit(up(q + "OuterEyebrow") * 1.9 / 15, 1.2)
        top = up(q + "EyeBlinkTopNub"); o["lid" + q] = np.where(top < 0, -top / 11.7, -limit(top * .12, .22)).clip(-.25, 1); o["under" + q] = limit(up(q + "EyeBlinkBottomNub") / 10, 1.).clip(-.3, 1)
    o["mid"] = frown(limit(up("MMiddleEyebrow") * 1.9 / 15, 1.2))
    eye = lambda p: unit(np.mean([p(q + "EyeNub") - p(q + "Eye") for q in "LR"], 0)); a = eye(now); b = eye(lambda n: rest[n])[0]; tilt = np.arcsin(b[0]); u, f = a[:, 0] * np.cos(tilt) - a[:, 1] * np.sin(tilt), a[:, 0] * np.sin(tilt) + a[:, 1] * np.cos(tilt)   # that person's eyes at rest look straight ahead
    head = mul(c.turns(B + "Head"), inv(c.turns(B + "Head")[:1])); return np.concatenate([np.stack([o[k] for k in FACE[:-2]], -1), rot(head, unit(np.stack([a[:, 2], u, f], -1)))], 1)
def rocketbox(name):
    """Microsoft Rocketbox (a 3ds Max Biped): every clip of a standing person begins in the same quiet stance, which is the one our turns are counted from"""
    c = Glb(fetch(f"rocketbox-motions-glb/resolve/main/skeleton/{name}/{name}.glb", f"rocketbox/{name}.glb")); B = "Bip01 "; R, P = lambda n: c.turns(B + n), lambda n: c.at(B + n); W, G = {}, {}; from0 = lambda n: mul(R(n), inv(R(n)[:1])); ang = lambda a, b: np.arccos((unit(a) * unit(b)).sum(-1).clip(-1, 1))
    W["hips"], W["chest"], W["neck"], W["head"] = map(from0, ("Pelvis", "Spine2", "Neck", "Head")); W["spine"] = slerp(from0("Spine"), from0("Spine1"), .5)
    for q in "LR":
        p, r = lambda n: P(q + " " + n), lambda n: R(q + " " + n); W["shoulder" + q], W["foot" + q] = from0(q + " Clavicle"), from0(q + " Foot")
        for n, a, b in (("arm", "UpperArm", "Forearm"), ("fore", "Forearm", "Hand"), ("leg", "Thigh", "Calf"), ("shin", "Calf", "Foot")): W[n + q] = mul(frame(p(b) - p(a), -rot(r(a), Z)), inv(F0[n + q]))
        W["hand" + q] = mul(frame(p("Finger2") - p("Hand"), p("Finger1") - p("Finger4")), inv(F0["hand" + q])); f = []
        for i in range(1, 5): a, b, d, e = [p(f"Finger{i}{k}") for k in ("", 1, 2, "Nub")]; f.append(ang(a - p("Hand"), b - a) + ang(b - a, d - b) + ang(d - b, e - d))
        th = ang(p("Finger0Nub") - p("Finger01"), p("Finger1") - p("Hand")); g = ((f[1] + f[2] + f[3]) / 3 - .45) / 2.6; g = g.clip(0, 1.3); G[q] = np.stack([((f[0] - .35) / 2.6).clip(0, 1.3), g, ((.55 - th) * .6).clip(-.2, .3) + .7 * ((g - .5) / .8).clip(0, 1)], -1)
    k = (REST["legL"] - REST["footL"])[1] / (P("L Thigh") - P("L Foot"))[0, 1]; return Take(W, (P("Pelvis") - P("Pelvis")[:1]) * k, {q: REST["foot" + q] + (P(q + " Foot") - P(q + " Foot")[:1]) * k for q in "LR"}, G, c.fps, face(c, name))
def cmu(name, stand, at=0., span=None, front=None):
    """CMU: joints that are not turned in a T-pose. Which way the back and the head point when this person simply stands is read from another recording (`stand`, second `at`). `span` = the seconds that are wanted: there the person is turned to the front, or in the seconds `front`, if they turn round at the end"""
    get = lambda n: Glb(fetch(f"cmu-mocap-glb/resolve/main/skeleton/{n}/{n}_skeleton.glb", f"cmu/{n}.glb")); c, o = get(name), get(stand); i = int(at * o.fps)
    def ahead(g, a):
        """the turn round the up axis that brings the way the hips look to the front"""
        f = rot(g.turns("root")[a], Z); return turn(Y, -np.arctan2(f[..., 0], f[..., 2]))
    cut = lambda a, b: slice(int(round(a * c.fps)), int(round(b * c.fps)) + 1); part = cut(*(span or (0, c.T / c.fps))); H = unit(same(ahead(c, cut(*front) if front else part)).mean(0))[None]; H0 = ahead(o, slice(i, i + 1)); R = lambda n: mul(H, c.turns(n)); R0 = lambda n: mul(H0, o.turns(n)[i:i + 1]); P = lambda n: rot(H, c.at(n)); d0 = lambda n: mul(R(n), inv(R0(n)))
    W = {"hips": d0("root"), "spine": d0("upperback"), "chest": d0("thorax"), "neck": d0("lowerneck"), "head": d0("head")}; G = {}
    for s, q, l in ((1, "L", "l"), (-1, "R", "r")):
        on = lambda n, d, h: mul(frame(rot(R(l + n), np.array(d, float)), rot(R(l + n), np.array(h, float))), inv(F0[{"humerus": "arm", "radius": "fore", "femur": "leg", "tibia": "shin"}[n] + q]))
        W["shoulder" + q] = d0(l + "clavicle"); W["arm" + q], W["fore" + q] = [on(n, (s, 0, 0), (0, -s * .866, s * .5)) for n in ("humerus", "radius")]
        W["leg" + q], W["shin" + q] = on("femur", (s * .135, -.371, 0), (.94, s * .342, 0)), on("tibia", (s * .142, -.389, 0), (.94, s * .342, 0)); W["foot" + q] = d0(l + "foot"); W["hand" + q] = W["fore" + q].copy(); G[q] = np.tile([.25, .32, .05], (c.T, 1))
    leg = np.linalg.norm(c.at("lfemur") - c.at("ltibia"), axis=-1).mean() + np.linalg.norm(c.at("ltibia") - c.at("lfoot"), axis=-1).mean(); k = (np.linalg.norm(REST["legL"] - REST["shinL"]) + np.linalg.norm(REST["shinL"] - REST["footL"])) / leg
    P0 = lambda n: rot(H0, o.at(n)[i:i + 1])[0]; low = min(P0("lfoot")[1], P0("rfoot")[1]); hip = (P("root") - [0, P0("root")[1], 0]) * k; z = (REST["footL"] - REST["hips"])[2] - k * ((P0("lfoot") + P0("rfoot")) / 2 - P0("root"))[2]
    return Take(W, hip, {q: P(l + "foot") * k + [0, REST["foot" + q][1] - low * k, z] for q, l in (("L", "l"), ("R", "r"))}, G, c.fps).map(lambda x: x[part])

# ---- what is done with a take ---------------------------------------------------------------------------------------------------------------
HINGE = {q: unit(np.cross(REST["fore" + q] - REST["arm" + q], REST["hand" + q] - REST["fore" + q])) for q in "LR"}   # the elbow bends forwards round it
def power(q, k): q = np.where(q[..., 3:] < 0, -q, q); v = np.linalg.norm(q[..., :3], axis=-1, keepdims=True); a = np.arctan2(v, q[..., 3:]) * k; return np.concatenate([q[..., :3] / np.maximum(v, 1e-9) * np.sin(a), np.cos(a)], -1)
def join(t, L):
    """the turns in the room again, after a joint has been changed against the one above it"""
    for k in UP: t.W[k] = L[k] if UP[k] is None else mul(t.W[UP[k]], L[k])
    return t
def more(t, **k):
    """a figure that is small on the screen needs a little more of the same movement: a joint goes k times as far from its middle (rounds only). arm = both arms"""
    L = t.local()
    for n, v in k.items():
        for q in ("L", "R") if n + "L" in L else ("",): m = unit(same(L[n + q]).mean(0))[None]; L[n + q] = mul(power(mul(L[n + q], inv(m)), v), m)
    return join(t, L)
def bend(t, side, ang):
    """the elbow bends so much more"""
    L = t.local(); L["fore" + side] = mul(L["fore" + side], turn(HINGE[side], np.zeros(len(t)) + ang)); return join(t, L)
def lean(t, ang, **part):
    """the back leans (radians, + = forwards), shared out over the joints that are named"""
    L = t.local()
    for n, v in part.items(): L[n] = mul(turn(X, np.zeros(len(t)) + ang * v), L[n])
    return join(t, L)
def spun(t, q):
    """the whole take turned round the up axis through the middle of the room, with a turn for each picture"""
    H = REST["hips"]; t.W = {k: mul(q, v) for k, v in t.W.items()}; t.hip = rot(q, t.hip + H) - H; t.foot = {k: rot(q, v) for k, v in t.foot.items()}; return t
def inplace(t):
    """it goes on the spot: the way is taken off the hips and the feet"""
    n = np.arange(len(t)) / (len(t) - 1); v = t.hip[-1] - t.hip[0]; mid = t.hip.mean(0); off = np.outer(n - .5, v) + mid; off[:, 1] = 0; t.hip = t.hip - off; t.foot = {q: f - off for q, f in t.foot.items()}; return t
def onspot(t, s=.13):
    """it goes on the spot, however its speed changes (start, stop): the hips' way over the ground is taken off, evened out over `s` seconds. Gives the take and that way (metres), for the one who moves the figure"""
    p = np.cumsum(soft(np.gradient(t.hip[:, 2]), s * t.fps)); off = np.stack([soft(t.hip[:, 0], s * t.fps), 0 * p, p + (t.hip[:, 2] - p).mean()], -1); t.hip = t.hip - off; t.foot = {q: f - off for q, f in t.foot.items()}; return t, p
def loop(t):
    """a take that ends where it began, as a round: what still differs between its end and its beginning is spread out over the whole"""
    c = inplace(t); n = np.arange(len(c)) / (len(c) - 1); W = {}
    for k, q in c.W.items(): q = same(q); d = mul(q[:1], inv(q[-1:])); W[k] = mul(slerp(np.repeat(ONE[None], len(q), 0), np.repeat(d, len(q), 0), n[:, None]), q)
    line = lambda x: x + np.outer(n, x[0] - x[-1]); c.W, c.hip, c.foot, c.G = W, line(c.hip), {q: line(f) for q, f in c.foot.items()}, {q: line(g) for q, g in c.G.items()}; return c.map(lambda x: x[:-1])
def mirror(t):
    o = lambda n: n[:-1] + ("R" if n[-1] == "L" else "L") if n[-1] in "LR" else n; f = np.array([1, -1, -1, 1.]); m = np.array([-1, 1, 1.])
    return Take({k: t.W[o(k)] * f for k in t.W}, t.hip * m, {q: t.foot[o(q)] * m for q in "LR"}, {q: t.G[o(q)] for q in "LR"}, t.fps, np.concatenate([t.E[:, [FACE.index(o(k)) for k in FACE[:-2]]], t.E[:, -3:] * m], 1))
def even(t):
    """nobody walks quite evenly: the round is made as good to the left as to the right (the middle between it and its mirror image half a round later)"""
    n = len(t) // 2 * 2; u = np.arange(n) / n * len(t); i = np.floor(u).astype(int); w = (u - i)[:, None]; at = lambda x: x[i % len(t)] * (1 - w) + x[(i + 1) % len(t)] * w; turns = lambda x: unit(at(np.where((x * np.roll(x, -1, 0)).sum(-1, keepdims=True) < 0, x, x)))
    r = Take({k: slerp(v[i % len(t)], v[(i + 1) % len(t)], w) for k, v in t.W.items()}, at(t.hip), {k: at(v) for k, v in t.foot.items()}, {k: at(v) for k, v in t.G.items()}, t.fps); m = mirror(r).map(lambda x: np.roll(x, n // 2, 0))
    return Take({k: slerp(r.W[k], m.W[k], .5) for k in r.W}, (r.hip + m.hip) / 2, {k: (r.foot[k] + m.foot[k]) / 2 for k in "LR"}, {k: (r.G[k] + m.G[k]) / 2 for k in "LR"}, t.fps)
def within(t, u):
    """a round (loop) at the places u in it (0..1, and on into the next)"""
    n = len(t); x = np.mod(u, 1) * n; i = np.floor(x).astype(int) % n; j = (i + 1) % n; w = (x - np.floor(x))[:, None]; at = lambda v: v[i] * (1 - w) + v[j] * w
    return Take({k: slerp(v[i], v[j], w) for k, v in t.W.items()}, at(t.hip), {q: at(f) for q, f in t.foot.items()}, {q: at(g) for q, g in t.G.items()}, t.fps)
def paced(way, w, r, still=1):
    """the way over the ground (from 0) of a take that goes over into the round of running `r`: with the weight w (0..1 at every picture) it gets the speed of the run, and `still` (1..0) brings it to rest"""
    v = (np.gradient(way) * (1 - w) + r.way[0] / len(r) * w) * still; return np.concatenate([[0], np.cumsum((v[1:] + v[:-1]) / 2)])
def into(a, b, w):
    """one take goes over into another, with a weight at every picture (0 = a, 1 = b), the feet too"""
    k = w[:, None]; x, y = a.local(), b.local(); mix = lambda p, q: {n: p[n] * (1 - k) + q[n] * k for n in p}
    return legs(join(Take({}, a.hip * (1 - k) + b.hip * k, mix(a.foot, b.foot), mix(a.G, b.G), a.fps), {n: slerp(x[n], y[n], k) for n in x}), 1)
def stride(t, long, high):
    """longer steps with the feet lifted higher (rounds only)"""
    for q in "LR": f, y = t.foot[q], REST["foot" + q][1]; f[:, 1] = y + (f[:, 1] - y) * high; f[:, 2] = f[:, 2].mean() + (f[:, 2] - f[:, 2].mean()) * long
    return t
def legs(t, tip=.75):
    """our legs are short and our shoes large, so the angles of a grown-up's legs would not put the feet on the ground: the ankles go where that person's went (as far as our legs reach) and the knees follow. tip = how much of the foot's rise on its toes is kept"""
    W = t.W; P = t.places()
    for q in "LR":
        f = W["foot" + q]; pitch = 2 * np.arctan2(f[:, 0], f[:, 3]); W["foot" + q] = f = mul(f, turn(X, -pitch * (1 - tip))); at = t.foot[q].copy(); low = np.stack([(rot(f, p[None]) + at)[:, 1] for p in SOLE], -1).min(-1); at[:, 1] += np.maximum(0, -low)
        v1, v2 = REST["shin" + q] - REST["leg" + q], REST["foot" + q] - REST["shin" + q]; a, b = np.linalg.norm(v1), np.linalg.norm(v2); H = P["leg" + q]; d = at - H; l = np.linalg.norm(d, axis=-1, keepdims=True); d = d / l; l = np.minimum(l, (a + b) * .9985)
        side = unit(rot(W["leg" + q], X[None]) + rot(W["shin" + q], X[None])); side = unit(side - (side * d).sum(-1, keepdims=True) * d); ahead = np.cross(d, side); c = ((a * a + l * l - b * b) / (2 * a * l)).clip(-1, 1); up = d * c + ahead * -np.sqrt(1 - c * c) * np.sign((ahead * Z).sum(-1, keepdims=True)) * -1; knee = H + up * a
        W["leg" + q] = mul(frame(up, side), inv(F0["leg" + q])); W["shin" + q] = mul(frame(H + d * l - knee, side), inv(F0["shin" + q])); t.foot[q] = H + d * l
    return t
def retime(t, speed):
    """plays the take with another speed at every picture (1 = as recorded)"""
    at = np.concatenate([[0], np.cumsum(1 / np.asarray(speed)[:-1])]); n = int(np.floor(at[-1])) + 1; u = np.interp(np.arange(n), at, np.arange(len(t))); i = np.floor(u).astype(int).clip(0, len(t) - 1); j = (i + 1).clip(0, len(t) - 1); w = (u - i)[:, None]
    return Take({k: slerp(v[i], v[j], w) for k, v in t.W.items()}, *[({k: v[i] * (1 - w) + v[j] * w for k, v in x.items()} if isinstance(x, dict) else x[i] * (1 - w) + x[j] * w) for x in (t.hip, t.foot, t.G)], t.fps, t.E[i] * (1 - w) + t.E[j] * w)
def leap(t, high, tip=.8):
    """a jump on the spot, at most `high` metres (there is no more room over the figure's head); a lower jump is also a shorter one, or it would float. The feet leave the ground where they stand and come back there (legs.ts)"""
    for q in "LR": f = t.W["foot" + q]; pitch = 2 * np.arctan2(f[:, 0], f[:, 3]); t.W["foot" + q] = mul(f, turn(X, -pitch * (1 - tip)))
    sole = lambda t: np.stack([(rot(t.W["foot" + q], p[None]) + t.foot[q])[:, 1] for q in "LR" for p in SOLE], -1).min(-1); up = np.maximum(0, sole(t) - .012); top = up.max(); k = min(1, high / top); down = up * (1 - k)
    t.hip[:, 1] -= down
    for q in "LR": t.foot[q][:, 1] -= down
    air = soft((up > .01).astype(float), 1.5); t = retime(t, 1 + (1 / np.sqrt(k) - 1) * air); up = np.maximum(0, sole(t) - .004); fly = np.cumsum(up > .01) / max(1, (up > .01).sum()); a, b = [np.mean([t.foot[q][i] for q in "LR"], 0) for i in (0, -1)]; way = a + np.outer(soft(fly, 1), b - a); way[:, 1] = 0
    t.hip = t.hip - way; t.hip[:, [0, 2]] -= t.hip[:1, [0, 2]]; t.lift = {}
    for q in "LR": f = t.foot[q] - way; f[:, 1] = np.maximum(f[:, 1], REST["foot" + q][1] - np.stack([rot(t.W["foot" + q], p[None])[:, 1] for p in SOLE], -1).min(-1) - .10); m0, m1 = f[0], f[-1]; f = f - m0 - np.outer(soft(fly, 1), m1 - m0) * [1, 0, 1]; r = t.W["foot" + q]; n = len(t); t.lift[q] = (f, mul(r, inv(slerp(np.repeat(r[:1], n, 0), np.repeat(r[-1:], n, 0), soft(fly, 1)[:, None]))))
    return t
def feel(t, w, **k):
    """the face shows a little more (or less) of something than that person's did, with a weight at every picture. up = both corners of the mouth, and so on (FACE)"""
    for n, v in k.items():
        for i, f in enumerate(FACE[:-2]):
            if f in (n, n + "L", n + "R"): t.E[:, i] += v * w
    return t
def hush(t, k=.35):
    """people who talk in their recording, while our figure has no voice: only so much of what their mouth does is kept"""
    t.E[:, :FACE.index("cheekL")] *= k; return t
def smile(t, w, k=1.):
    """a kind smile, half as wide as in the greeting"""
    return feel(t, w * k, up=.50, out=.42, upper=.10, cheek=.42, under=.22, mid=.12, **{"in": .15, "tail": .15})
def glee(t):
    """who bends forward laughing does not go on looking up from under the brows (that looks sly): the eyes close and the brows rise as far as the head goes down"""
    down = np.arcsin(-rot(t.W["head"], Z)[:, 1].clip(-1, 1)); return feel(t, step(.10, .34, down), lid=.95, mid=.30, tail=.20, **{"in": .30})
def pad(t, n): return t.map(lambda x: np.concatenate([x, np.repeat(x[-1:], max(0, n - len(x)), 0)])[:n]) if n > 0 else t
def splice(t, *parts, fade=.2):
    """pieces of one take after each other ((from, to) in seconds), each going softly over into the next"""
    out = t.cut(*parts[0]); m = int(fade * t.fps)
    for a, b in parts[1:]:
        c = t.cut(a, b); w = step(0, 1, np.arange(1, m + 1) / (m + 1))[:, None]; o = out
        turns = lambda x, y: np.concatenate([x[:-m], slerp(x[-m:], y[:m], w), y[m:]]); nums = lambda x, y: np.concatenate([x[:-m], x[-m:] * (1 - w) + y[:m] * w, y[m:]])
        out = Take({k: turns(o.W[k], c.W[k]) for k in o.W}, nums(o.hip, c.hip), {q: nums(o.foot[q], c.foot[q]) for q in "LR"}, {q: nums(o.G[q], c.G[q]) for q in "LR"}, t.fps, nums(o.E, c.E))
    return out
ARMS = [n + q for q in "LR" for n in ("shoulder", "arm", "fore", "hand")]
def over(t, u, arms, body):
    """another take laid over this one, with a weight at every picture for the arms and one for the rest of the body; the feet stay this one's"""
    a, b = t.local(), u.local(); w = {k: arms if k in ARMS else body for k in BODY}; t.E = t.E * (1 - arms[:, None]) + u.E * arms[:, None]; t.hip = t.hip * (1 - body[:, None]) + u.hip * body[:, None]
    for q in "LR": t.G[q] = t.G[q] * (1 - arms[:, None]) + u.G[q] * arms[:, None]
    for k in BODY: a[k] = slerp(a[k], b[k], w[k][:, None])
    return join(t, a)
def air(t): f = np.nonzero(np.minimum(t.lift["L"][0][:, 1], t.lift["R"][0][:, 1]) > .02)[0]; return f[0] / t.fps, f[-1] / t.fps
HEAD, WIDE = np.array([0, .175, .03]), np.array([.165, .195, .175])   # the middle of the head seen from its joint, and how far it reaches (with ears and some hair)
def clear(t, side, room=.055, over=.02, most=1.1, seen=(0, .33), when=1):
    """our head is much larger than a grown-up's, so a hand that was beside that person's face would be in front of ours. The whole arm swings out from the shoulder until the palm is beside the head (`room` metres from it), softly before and after. `seen` = how far the figure is turned (radians) for those who look at it: from none of these places the hand may cover the face. `when` = a weight at every picture"""
    s = 1 if side == "L" else -1; P = t.places(); S = P["arm" + side]; h = P["hand" + side] + rot(t.W["hand" + side], PALM[side][None]) - S; mid = P["head"] + rot(t.W["head"], HEAD[None]) - S; need = np.zeros(len(t)); w = WIDE + room
    for a in np.arange(0, most, .02):
        for v in seen: p = rot(turn(Y, np.array([v])), rot(turn(Z, np.full(len(t), -s * a)), h) - mid); inside = ((p[:, 0] / w[0]) ** 2 + (p[:, 1] / w[1]) ** 2 < 1) & (p[:, 2] > -w[2] - over); need = np.where(inside, a + .02, need)
    n = int(.14 * t.fps); wide = np.array([need[max(0, i - n):i + n + 1].max() for i in range(len(t))]); return swing(t, side, Z, -s * soft(wide, .09 * t.fps) * when)
def swing(t, side, axis, ang):
    """the arm turns `ang` radians round an axis of the room through the shoulder; the collarbone takes a part of it"""
    q = turn(axis, ang); half = turn(axis, np.asarray(ang) * .15); t.W["shoulder" + side] = mul(half, t.W["shoulder" + side])
    for n in ("arm", "fore", "hand"): t.W[n + side] = mul(q, t.W[n + side])
    return t
def window(t, a, b, fade=.25): x = np.arange(len(t)) / t.fps; return step(a - fade, a, x) * step(b + fade, b, x)
def gaze(t, k=.6, neck=.35):
    """the head looks to the front instead of where that person looked; the neck helps a little"""
    n = len(t); one = np.repeat(ONE[None], n, 0); t.W["head"] = slerp(t.W["head"], one, k); t.W["neck"] = slerp(t.W["neck"], one, k * neck); return t
def turned(t, k, body=1.):
    """the head and the neck turn only k of the way (and the back `body` of it), so that the face can still be seen when the figure looks to the side"""
    L = t.local()
    for n, v in (("head", k), ("neck", k), ("chest", body), ("spine", body)): L[n] = power(L[n], v)
    return join(t, L)
def grip(t, side, index, rest, thumb, w): g = np.array([index, rest, thumb]); t.G[side] = t.G[side] * (1 - w[:, None]) + g * w[:, None]; return t
def hand(t, side, q, w): t.W["hand" + side] = slerp(t.W["hand" + side], np.repeat(np.asarray(q, float)[None], len(t), 0), w[:, None]); return t
def move(t, side, way, w):
    """the wrist goes `way` metres further (x out from the body, y up, z to the front); the elbow gives after and stays on its side"""
    s = 1 if side == "L" else -1; P = t.places(); S, E, H = P["arm" + side], P["fore" + side], P["hand" + side]; a, b = [np.linalg.norm(REST[m + side] - REST[n + side]) for n, m in (("arm", "fore"), ("fore", "hand"))]; to = H + np.outer(w, np.array(way) * [s, 1, 1]) - S
    was = unit(H - S); l = np.linalg.norm(to, axis=-1, keepdims=True).clip(abs(a - b) + .02, (a + b) * .998); d = unit(to); pole = (E - S) - ((E - S) * was).sum(-1, keepdims=True) * was; ax = np.cross(was, d); c = (was * d).sum(-1, keepdims=True); pole = rot(unit(np.concatenate([ax, 1 + c], -1)), pole); pole = unit(pole - (pole * d).sum(-1, keepdims=True) * d)
    k = ((a * a + l * l - b * b) / (2 * a * l)).clip(-1, 1); up = d * k + pole * np.sqrt(1 - k * k); fore = unit(d * l - up * a); h = np.cross(up, fore); q = frame(up, h); old = t.W["fore" + side].copy()
    t.W["arm" + side] = mul(q, inv(F0["arm" + side])); t.W["fore" + side] = mul(frame(fore, h), inv(F0["fore" + side])); t.W["hand" + side] = mul(mul(t.W["fore" + side], inv(old)), t.W["hand" + side]); return t

SCALE = np.array([100.] * (len(FACE) - 2) + [250, 250])   # how the numbers of the face are written: whole numbers of one byte
def feelings(t):
    """the face as it is written down: the eyes as they are turned in our head (which does not always turn as far as that person's did), and the blinks by themselves: they are too quick for the few keys, so only the moments are kept (seconds)"""
    E, V, winks = t.E[:, :-3].copy(), t.E[:, -3:], []; lids, k = [FACE.index(n) for n in ("lidL", "lidR", "underL", "underR")], 0; shut = E[:, lids[:2]].min(1) > .45; fps = int(t.fps)
    while k < len(t):
        e = k
        while e < len(t) and shut[e]: e += 1
        if 0 < e - k <= .4 * fps:
            a, b = max(0, k - 3), min(len(t) - 1, e + 2); f = np.linspace(0, 1, b - a + 1)[:, None]; E[a:b + 1, lids] = E[a, lids] * (1 - f) + E[b, lids] * f
            if k > 2 and e < len(t) - 2: winks.append(round((k - 2) / fps, 2))
        k = e + 1
    if not V.any(): return np.concatenate([E, np.zeros((len(t), 2))], 1), winks
    v = rot(inv(t.W["head"]), unit(V + 1e-9)); return np.concatenate([E, np.stack([limit(np.arctan2(v[:, 0], v[:, 2]), .42), limit(np.arcsin(v[:, 1].clip(-1, 1)), .30)], -1)], 1), winks

# ---- the file ---------------------------------------------------------------------------------------------------------------------------------
def pack(t, out=15., legs=False, loop=False):
    """each channel as small whole numbers, differences from key to key. legs = with the turns of the legs (walking, running); else the feet stay where they stand (legs.ts), unless `t.lift` says how they leave the ground. loop = goes on from the beginning"""
    T = len(t); n = int(round((T if loop else T - 1) / t.fps * out)) + (not loop); at = np.arange(n) / n * T if loop else np.arange(n) / out * t.fps; i = np.floor(at).astype(int); w = (at - i)[:, None]; j = (i + 1) % T if loop else (i + 1).clip(0, T - 1); i = i.clip(0, T - 1)
    num = lambda x, k: np.round((x[i] * (1 - w) + x[j] * w) * k); tur = lambda q: (lambda r: np.round(np.where(r[:, 3:] < 0, -r, r)[:, :3] * 32767))(slerp(q[i], q[j], w)); L = t.local(); names = BODY + (LEGS if legs else [])
    C = [tur(L[k]) for k in names] + [num(t.hip, 20000)] + [num(t.G[q], 10000) for q in "LR"]; lift = getattr(t, "lift", None)
    if lift: C += [x for q in "LR" for x in (num(lift[q][0], 20000), tur(lift[q][1]))]
    A = np.concatenate(C, 1); assert np.abs(A).max() < 32768; A = A.astype(np.int16); D = A.copy(); D[1:] = A[1:] - A[:-1]
    way = getattr(t, "way", None)   # metres over the ground at each key (of a round: for the whole of it)
    E, winks = feelings(t); E = {"e": base64.b64encode(np.round((E[i] * (1 - w) + E[j] * w) * SCALE).clip(-127, 127).astype(np.int8).T.tobytes()).decode()} if E.any() else {}
    return {"n": n, "fps": round(n / (T / t.fps), 3) if loop else out, "j": " ".join(names), "g": 1, **({"f": 1} if lift else {}), **({"loop": 1} if loop else {}), **({} if way is None else {"way": np.round(way if loop else np.interp(at, np.arange(T), way), 3).tolist()}), **({"yaw": np.round(np.degrees(np.interp(at, np.arange(T), t.yaw)), 1).tolist()} if hasattr(t, "yaw") else {}), **({"on": t.on} if hasattr(t, "on") else {}), **({"round": t.round} if hasattr(t, "round") else {}), **({"b": winks} if winks else {}), **E, "d": base64.b64encode(D.T.astype("<i2").tobytes()).decode()}

# ---- the clips ------------------------------------------------------------------------------------------------------------------------------
def run():
    """a run as people really run: the body leans into it, the arms pump from the shoulders against the legs, the chest turns against the hips, both feet leave the ground"""
    c = cmu("09_01-run", "16_03-high-jump", 0, (0, .733)); far = (c.hip[-1] - c.hip[0])[2]; t = even(loop(c)); t = more(t, hips=1.35, spine=1.6, chest=1.7, arm=1.85, shoulder=1.8); t = lean(t, .24, spine=.55, chest=.45)
    for s, q in ((1, "L"), (-1, "R")): t = bend(swing(t, q, Y, np.full(len(t), s * .22)), q, .30); t = grip(t, q, 1.0, 1.05, 1.6, np.ones(len(t)))
    t = stride(t, 1.12, 1.3); t.hip[:, 1] = t.hip[:, 1] + (t.hip[:, 1] - t.hip[:, 1].mean()) * .35; t = legs(gaze(t, .85)); t.way = np.array([far * 1.12]); return t
ROUNDS = 16   # as many pictures of a round as the islands show (trip.ts): a start and a stop join it at one of them
def start():
    """from standing into the run: down and forward, one leg pushes off, the first short steps. Its end is a place in the round of running (`on`)"""
    t, way = onspot(mirror(cmu("143_03-start-to-run", "16_03-high-jump", 0, (0, 2.0)))); a, b, on = 28, 48, 9 / ROUNDS; t = t.map(lambda x: x[a:b + 1]); x = (np.arange(len(t)) - (b - a)) / t.fps
    for s, q in ((1, "L"), (-1, "R")): t = swing(t, q, Y, np.full(len(t), s * .12))
    r = run(); w = step(-.24, 0, x); t = into(legs(gaze(t, .85)), within(r, on + x * r.fps / len(r)), w); t.way = paced(way[a:b + 1], w, r)
    t.on = round(on - (b - a) / t.fps % (1 / KEYS["start"]) * r.fps / len(r), 4); return t   # its last key comes a little before its last picture
def stop():
    """from the run to standing: shorter steps, one leg brakes in front with the body behind it, the other comes up beside it. Its beginning is a place in the round of running (`on`)"""
    t, way = onspot(cmu("16_08-run-jog-sudden-stop", "16_03-high-jump", 0, (0, 2.0))); a, b, on = 6, 44, 5 / ROUNDS; t = t.map(lambda x: x[a:b + 1]); x = np.arange(len(t)) / t.fps
    for s, q in ((1, "L"), (-1, "R")): t = swing(t, q, Y, np.full(len(t), s * .12))
    r = run(); w = step(0, .24, x); t = into(within(r, on + x * r.fps / len(r)), legs(gaze(t, .85)), w); t.way, t.on = paced(way[a:b + 1], 1 - w, r, step(x[-1], x[-1] - .4, x)), on; return t
def walk():
    """a brisk walk: the arms swing from the shoulders against the steps, the hips and the chest turn against each other"""
    t = even(loop(cmu("02_01-walk", "16_03-high-jump", 0, (1.1, 2.2)))); t = more(t, hips=1.3, spine=1.5, chest=1.4, arm=1.25, shoulder=1.4)
    for q in "LR": t = grip(t, q, .3, .42, .1, np.ones(len(t)))
    return legs(gaze(t, .85))
def stroll():
    """a happy walk, all of it as that person did it: from standing, the left foot first, to standing again, and round to the right in the last step, towards the one who looks. How far round is kept by itself (`yaw`), so that it can be made to fit.
    One round of it, two steps (`round`, the keys it lies between), looks the same where it begins and where it ends, and in the middle it is the mirror image of that. So a step can be left out or added there and the walk goes on as its mirror image: that makes the way longer or shorter"""
    a, b, A, pair = 13.05, 17.4, 26, 16; t, way = onspot(cmu("142_08-happy", "142_08-happy", .5, (a, b), (14.2, 16.2))); f = t.fps; v = np.gradient(way)[:, None]; at = [int(round(k / 15 * f)) for k in (A, A + pair // 2, A + pair)]; n = np.arange(len(t)); m = mirror(t)
    near = [step(.26 * f, 0, np.abs(n - i))[:, None] for i in at]; side = (t, m, t); three = lambda get: [get(s)[i] for s, i in zip(side, at)]
    def turns(k):
        q = t.W[k]; S = [unit(sum(x * np.sign((x * y[0]).sum()) for x in y)) for y in (three(lambda s: s.W[k]), three(lambda s: (m if s is t else t).W[k]))]
        for w, i, to in zip(near, at, (S[0], S[1], S[0])): d = mul(to, inv(q[i])); q = mul(slerp(np.repeat(ONE[None], len(q), 0), np.repeat((d * np.sign(d[3]))[None], len(q), 0), w), q)
        return q
    def nums(get):
        x = get(t); S = [sum(y) / 3 for y in (three(get), three(lambda s: get(m if s is t else t)))]
        return x + sum(w * (to - x[i]) for w, i, to in zip(near, at, (S[0], S[1], S[0])))
    W = {k: turns(k) for k in t.W}; hip, foot, G = nums(lambda s: s.hip), {q: nums(lambda s: s.foot[q]) for q in "LR"}, {q: nums(lambda s: s.G[q]) for q in "LR"}; v = nums(lambda s: v)[:, 0]; t = Take(W, hip, foot, G, f)
    sec = n / f + a; h = rot(t.W["hips"], Z); yaw = soft((np.unwrap(np.arctan2(h[:, 0], h[:, 2])) * step(16.35, 16.75, sec))[:, None], .06 * f)[:, 0]; t = spun(t, turn(Y, -yaw))
    # that person goes on turning; ours stays there, so the end goes slower and slower until just before the other foot would lift
    n = (sec <= 17.1).sum(); pace = 1 - .72 * step(16.7, 17.1, sec[:n]); on = np.concatenate([[0], np.cumsum(1 / pace[:-1])]); k = np.arange(int(on[-1]) + 1); t = retime(t.map(lambda x: x[:n]), pace); rest = step(0, .5, (k[-1] - k) / f / .5); v = np.interp(k, on, v[:n] * pace) * rest
    t = legs(gaze(t, .35)); t.way, t.yaw, t.round = np.concatenate([[0], np.cumsum((v[1:] + v[:-1]) / 2)]), np.concatenate([[0], np.cumsum(np.diff(np.interp(k, on, yaw[:n])) * rest[1:])]), [A, A + pair]; return t
def arrive():
    """from the run to standing, as one who gets there: shorter steps, one leg brakes in front, and round to the right in the last step, towards the one who looks (`yaw`, as in the short walk). It begins as `stop` and goes over into the end of `stroll`, where the same foot stands in both, the knees are bent as much and both go equally fast. Its beginning is a place in the round of running (`on`)"""
    a, b, i, j, w = stop(), stroll(), 27, 108, 6; n = np.arange(i + len(b) - j); k = step(i - w, i + w, n); c, d = n.clip(0, len(a) - 1), n + j - i; v = np.gradient(a.way)[c] * (1 - k) + np.gradient(b.way)[d] * k
    t = into(a.map(lambda x: x[c]), b.map(lambda x: x[d]), k); t.way, t.yaw, t.on = np.concatenate([[0], np.cumsum((v[1:] + v[:-1]) / 2)]), b.yaw[d] * k, a.on; return t
def leaped():
    """down in the knees with the arms back (that person waits there a while, so it goes faster), up with the whole body and the arms out, a soft landing"""
    t = cmu("13_39-jump", "13_42-jump", 0, (0, 2.95)); x = np.arange(len(t)) / t.fps; return leap(retime(t, 1 + 2.2 * step(.3, .5, x) * step(1.0, .85, x)), .18)
def hop():
    """a jump on the spot, as the figure does on its island: down in the knees with the arms back, up with the whole body and the arms, a soft landing on bent knees"""
    t = leaped(); a, b = air(t); x = np.arange(len(t)) / t.fps; w = step(a - .22, a + .05, x) * step(b + .12, b - .12, x); lift = t.lift
    for s, q in ((1, "L"), (-1, "R")): t = swing(t, q, Z, s * .55 * w)
    t = gaze(t, .7); t.lift = lift; return t
def cheer():
    """a jump for joy when the figure is ready: both fists fly up as it leaves the ground and shake up there after the landing"""
    t = leaped(); a, b = air(t); u = splice(rocketbox("m-cheer-04"), (.30, 2.0), (3.25, 4.75)); up = window(u, .75, 2.0, .35)
    for q in "LR": u = grip(move(u, q, (.05, .13, -.10), up), q, 1.2, 1.25, 2, up)
    n = int((a - .42) * 30) + len(u); lift = t.lift; t = pad(t, n); k = n - len(u); lead = u.map(lambda x: np.concatenate([np.repeat(x[:1], k, 0), x])); x = np.arange(n) / 30
    t = over(t, lead, step(a - .42, a - .12, x), step(b + .05, b + .5, x)); t = gaze(clear(clear(t, "R", .05), "L", .05), .7)
    ends = lambda v: np.concatenate([v, np.repeat(v[-1:], n - len(v), 0)]); t.lift = {q: (ends(f), ends(r)) for q, (f, r) in lift.items()}; return t
def wave():
    """hello: the weight goes over on the other leg, the whole body leans into it, the shoulder lifts with the arm and the hand waves beside the head"""
    return gaze(clear(rocketbox("f-wave-01").cut(.5, 4.0), "R"), .7)
def wave2():
    """a calmer hello: the body turns into it"""
    return gaze(clear(rocketbox("m-wave-01"), "R"), .6)
def back(t):
    """the same way back again"""
    return t.map(lambda x: x[::-1].copy())
def point():
    """you! The arm comes up from the shoulder and points at the one who looks, the body leans into it and the head goes with it"""
    t = rocketbox("m-gestic-talk-neutral-03"); t = splice(t, (49.75, 51.55)); u = back(rocketbox("m-gestic-talk-neutral-03").cut(49.75, 51.05)); n = len(t)
    j = lambda x, y: np.concatenate([x, y[1:]]); t = Take({k: j(t.W[k], u.W[k]) for k in t.W}, j(t.hip, u.hip), {q: j(t.foot[q], u.foot[q]) for q in "LR"}, {q: j(t.G[q], u.G[q]) for q in "LR"}, t.fps, j(t.E, u.E)); w = window(t, .85, 1.95, .4)
    # the elbow stays bent and the finger rises a little: straight at the one who looks, neither the arm nor the finger could be seen
    t = move(t, "R", (-.02, -.04, -.05), w); t = hand(t, "R", mul(turn(Z, -.55), mul(turn(Y, .25), turn(X, -2.2))), w); t = feel(smile(hush(t), window(t, .7, 2.3, .4)), window(t, .75, 1.5, .3), mid=.4, tail=.35, **{"in": .4}); return gaze(grip(t, "R", -.05, 1.25, 1., w), .5)
def thumb():
    """thumb up: the fist comes up in front of the chest and is held there a moment, with a nod of the whole back"""
    t = rocketbox("m-cheer-03").cut(.2, 3.9); w = window(t, .80, 2.35, .35); t = move(t, "R", (.03, -.09, .06), w); t = hand(t, "R", mul(turn(Z, .15), mul(turn(Y, .6), turn(X, -1.6))), w); return feel(gaze(grip(t, "R", 1.25, 1.25, -1.1, w), .5), window(t, .75, 1.5, .3), mid=.4, tail=-.2, **{"in": .45})
def offer():
    """look at this! The head turns to the side, the arm sweeps out there with an open hand, and the head turns back to the one who looks"""
    t = splice(rocketbox("m-gestic-presentation-right-01"), (.20, 3.55), (5.15, 6.9), fade=.5); x = np.arange(len(t)) / t.fps; t = feel(smile(hush(t, .5), window(t, .8, 4.2, .5)), window(t, .7, 2.0, .4), mid=.35, tail=.3, **{"in": .35}); return turned(retime(t, 1 + .3 * step(1.6, 1.2, x)), .65)
def nod():
    """yes: both hands open a little and the head nods"""
    t = rocketbox("f-gestic-listen-accept-02"); L = t.local(); L["head"], L["neck"] = power(L["head"], 1.5), power(L["neck"], 1.3); return smile(hush(join(t, L)), window(t, .5, 1.7, .4), 1.2)
def ponder():
    """hm: one arm across the body, the other hand at the chin, the head tilts"""
    return splice(rocketbox("f-gestic-thoughtful-01"), (.6, 3.0), (5.2, 7.9), fade=.4)
def idea():
    """thinks with a hand at the chin, and then: I know!"""
    t = rocketbox("f-cheer-04").cut(.7, 5.7); x = np.arange(len(t)) / t.fps; t = clear(t, "R", when=step(2.0, 2.4, x)); w = window(t, 2.35, 3.5, .3)
    t = move(t, "R", (-.08, 0, .04), w); t = hand(t, "R", mul(turn(Y, -2.0), turn(X, -2.9)), w); t = grip(t, "R", 0, 1.25, .9, w); return retime(t, 1 - .38 * window(t, 3.1, 4.3, .3))   # the finger straight up beside the head, turned so far that the thumb and the index finger are nearest to the viewer: seen from the little finger's side it could be taken for the middle finger
def laugh():
    """laughs out loud: the head goes back, the whole body shakes and bends forward, the eyes close, and then it gets its breath again"""
    t = splice(rocketbox("f-gestic-laugh-loud"), (.1, 6.2), (8.5, 10.1), fade=.4); t = feel(feel(turned(t, .85, .85), window(t, .5, 5.6, .5), upper=.45, up=.1), window(t, 6.0, 9, .4), lid=-.22); return glee(t)
def giggle():
    """something is funny: a smile that turns into a quiet laugh"""
    return glee(turned(rocketbox("f-gestic-laugh-low").cut(.1, 5.7), .85))
def sad():
    """sad: looks down and away, and up again with raised, slanting brows and the corners of the mouth down. Our face smiles a little when it rests, and that has to go first"""
    t = rocketbox("m-gestic-listen-sad-01").cut(4.75, 8.75); return feel(t, np.ones(len(t)), up=-.8, cheek=-.15, lower=.3, mid=.25, tail=-.25, lid=.08, under=.15, **{"in": .4})
def wow():
    """oh! Both hands fly up beside the face and then in front of the mouth, the eyes are wide open and the brows high; then it is glad"""
    t = splice(rocketbox("m-cheer-01"), (11.0, 12.7), (13.5, 15.7), fade=.3); w = window(t, .35, 1.9, .3); t = feel(t, w, jaw=.5, up=-.75, out=-.45, cheek=-.2, upper=-.1, mid=.95, tail=.8, lid=-.48, under=-.25, **{"in": .95}); w = window(t, .1, 1.15, .3); return gaze(clear(clear(t, "R", .02, when=w), "L", .02, when=w), .5)
def look():
    """looks out to the left; the chest and the shoulders go with it"""
    return turned(rocketbox("f-idle-look-around-01"), .5, .7)
def look2():
    """looks out to the right"""
    return turned(rocketbox("m-idle-look-around-01"), .42, .7)
def idle():
    """standing: breathes, shifts its weight a little and moves its head, as people do who wait. Only what is new since the first picture, to be added to the stance in idle.ts"""
    t = turned(rocketbox("f-idle-neutral-02"), .45, .7); x = np.arange(len(t)) / t.fps; w = (step(0, 1.2, x) * step(x[-1], x[-1] - 1.2, x))[:, None]; t.hip = t.hip * w; return join(t, {k: power(mul(q, inv(q[:1])), w) for k, q in t.local().items()})
CLIPS = [wave, wave2, point, thumb, offer, nod, ponder, idea, look, look2, laugh, giggle, sad, wow, cheer, hop, run, start, stop, walk, stroll, arrive, idle]
LEGGED, ROUND = {"run", "walk", "start", "stop", "stroll", "arrive"}, {"run", "walk", "idle"}; KEYS = {"run": 20, "start": 20, "stop": 20, "arrive": 20, "walk": 15, "idle": 5, "ponder": 10, "look": 10, "look2": 10, "idea": 12, "offer": 12, "wave2": 12, "laugh": 12, "giggle": 10, "sad": 10, "wow": 12}   # with the turns of the legs; without an end; keys a second (15 for the others): a calm movement needs few

def write(name, folder=None):
    f = globals()[name]; t = f(); t.E *= name not in ROUND; c = pack(t, KEYS.get(name, 15), name in LEGGED, name in ROUND); note = re.sub(r"\s+", " ", f.__doc__).strip()
    if folder: os.makedirs(folder, exist_ok=True); json.dump(c, open(os.path.join(folder, name + ".json"), "w"))
    else:
        text = re.sub(r'"(\w+)": ', r"\1: ", json.dumps(c)); os.makedirs(OUT, exist_ok=True)
        open(os.path.join(OUT, name + ".ts"), "w").write(f"/* {note}\n   Written by tools/avatar/motion.py from a recording; where it comes from: LICENSE.md */\nimport type {{Clip}} from \"../clip\";\n\nexport const {name}: Clip = {text};\n")
    print(f"{name:8s} {c['n']:3d} keys {(c['n'] if name in ROUND else c['n'] - 1) / c['fps']:5.2f} s {len(c['d']) / 1024:5.1f} KB"); return len(c["d"])
if __name__ == "__main__":
    a = sys.argv[1:]; folder = a[a.index("--json") + 1] if "--json" in a else None; known = [f.__name__ for f in CLIPS]; names = [x for x in a if x in known and x != folder] or known
    print(f"{sum(write(n, folder) for n in names) / 1024:.0f} KB in all")
