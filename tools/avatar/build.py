"""Sculpts every piece of the avatar and writes app/public/body/avatar.bin.   python3 tools/avatar/build.py"""
import sys, os, time
os.environ.setdefault("OMP_NUM_THREADS", "1"); os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *
from pack import Pack
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../app/public/body/avatar.bin")
T0 = time.time(); pk = Pack(); items = {}
def col(ao, g=0, b=0, a=0): z = np.zeros_like(ao); return np.stack([ao, z + g, z + b, z + a], 1)
def log(n, v, t): print(f"{n:14s} {len(v):6d} v {len(t):6d} t  {time.time() - T0:5.1f}s", flush=True)

# ---------- head, with other face shapes and noses as morphs on the same mesh ----------
def build_head():
    f = head_neck; v, t, n = mesh(f, (-.2, 1.0, -.21), (.2, 1.52, .21), .0017, 44000)
    u, l, m = mouth_masks(v); lip = np.clip(np.maximum(u, l) * 1.15, 0, 1); ln = np.clip(m * .75, 0, 1)
    Q = ax(v); blush = bump(np.linalg.norm((Q - V(.082, 1.238, .125)) / V(1, .8, 1), axis=1), .034) + .5 * bump(np.linalg.norm(v - V(0, 1.254, .175), axis=1), .018) + .5 * bump(np.linalg.norm(Q - V(.165, 1.29, 0), axis=1), .035)
    fre = np.clip(bump(np.linalg.norm((Q - V(.05, 1.248, .14)) / V(1.5, .8, 1.5), axis=1), .034) * 1.6, 0, 1) * step(.06, .1, v[:, 2])
    ao = occlusion(f, v, n) * (1 - .55 * ln)
    mo = {}
    for name, kw in [("face1", dict(face=1)), ("face2", dict(face=2)), ("face3", dict(face=3)), ("nose1", dict(nose=1)), ("nose2", dict(nose=2))]:
        g = lambda P: head_neck(P, **kw); w = v.copy()
        for _ in range(6): G = grad(g, w); w = w - np.clip(g(w) / np.maximum((G * G).sum(1), .2), -.006, .006)[:, None] * G
        mo[name] = w - v
    pk.add("head", v, t, n, col(ao, lip, blush, fre), weights(v, ("neck", "head", "chest"), 6), mo); log("head", v, t)

# ---------- body, cut in regions so that clothes can hide what they cover ----------
def region(P):
    y, x = P[:, 1], np.abs(P[:, 0]); r = np.zeros(len(P), int)
    r[(y < .62)] = 3; r[(y < .085)] = 4; ar = (in_arm(P) > .004) & (y > .5); r[ar] = 1
    f = V(*WR) - V(*EL); f /= np.linalg.norm(f); r[ar & ((ax(P) - V(*WR)) @ f > -.012)] = 2; return r
def build_body():
    v, t, n = mesh(body_skin, (-.54, -.01, -.13), (.54, 1.075, .17), .0034, 26000); ao = occlusion(body_skin, v, n); W = weights(v); r = region(v[t].mean(1))
    for k, name in enumerate(["torso", "arms", "hands", "legs", "feet"]):
        tt = t[r == k]; ids, inv = np.unique(tt, return_inverse=True); pk.add(name, v[ids], inv.reshape(-1, 3).astype(np.int32), n[ids], col(ao[ids]), W[ids]); log(name, ids, tt)
build_head(); build_body()
if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "wear.py")):
    import wear; wear.build(pk, items, log)
pk.save(OUT, bones=BONES, items=items, eye=EYE.tolist(), er=ER); print(os.path.getsize(OUT) // 1024, "KB")
