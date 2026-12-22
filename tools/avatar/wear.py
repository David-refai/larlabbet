"""Everything the figure can put on: hair, brows, lashes, glasses, tops, trousers, shoes."""
import numpy as np
from sdf import *
from body import *
from body import _torso

# ====================================================================== hair
C0 = V(0, 1.345, -.012)
def skull(P):
    q = P - HEAD; d = ell(q, (0, .047, -.012), (.157, .152, .168)); d = smin(d, ell(q, (0, -.035, .02), (.135, .143, .122)), .05)
    return smin(d, ell(q, (0, .062, .08), (.12, .066, .064)), .06)
def keep_out(P):
    """long hair rests on the neck, shoulders and a jumper"""
    return np.minimum(skull(P), smin(neck(P), _torso(P, .022), .05))
def on_skull(az, el):
    """az: 0 front, 90 the avatar's left, 180 back. el: 90 top"""
    a, e = np.radians(az), np.radians(el); d = V(np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)); r = .1
    for _ in range(30): r = r - skull((C0 + d * r)[None])[0]
    return C0 + d * r
_hl = curve([0, 28, 48, 62, 74, 88, 100, 116, 135, 160, 180], [1.405, 1.402, 1.378, 1.335, 1.296, 1.296, 1.335, 1.262, 1.215, 1.196, 1.194])
def hairline(P, up=0.0):
    az = np.degrees(np.arctan2(np.abs(P[:, 0]), P[:, 2] - C0[2])); return P[:, 1] - _hl(az) - up
def cap_sdf(off=.012, up=0.0, rough=0.0):
    def f(P):
        h = hairline(P, up); o = off * step(-.002, .035, h) - .005 * step(.012, -.006, h)
        if rough: o = o + rough * noise(P * V(1, .35, 1), 60) * step(0, .03, h)
        return np.maximum(skull(P) - o, -(h + .012))
    return f
def cap(off=.012, up=0.0, rough=0.0, faces=5000, dark=.62):
    f = cap_sdf(off, up, rough); v, t, n = mesh(f, (-.21, 1.15, -.23), (.21, 1.54, .21), .004, faces)
    az = np.arctan2(v[:, 0], v[:, 2] - C0[2]) / (2 * np.pi) + .5; uv = np.stack([az, np.clip((v[:, 1] - 1.15) / .4, 0, 1)], 1)
    return dict(v=v, t=t, n=n, uv=uv, c=col(np.full(len(v), dark), 0, 1))
def col(ao, g=0, b=0, a=0): z = np.zeros_like(ao); return np.stack([ao, z + g, z + b, z + a], 1)
def vnormals(v, t):
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v)
    for i in range(3): np.add.at(n, t[:, i], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def tube(path, width, thick, up, rnd=0.0, light=1.0, sides=8, ridge=.0, round_end=False):
    """a lock of hair: an oval swept along a path; up = the outward direction at each point"""
    p = np.asarray(path, np.float32); m = len(p); T = np.gradient(p, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    U = up - (up * T).sum(1, keepdims=True) * T; U /= np.linalg.norm(U, axis=1, keepdims=True) + 1e-9; B = np.cross(T, U)
    a = np.linspace(0, 2 * np.pi, sides + 1); ca, sa = np.cos(a), np.sin(a)
    v = p[:, None] + B[:, None] * (ca[None, :, None] * width[:, None, None]) + U[:, None] * ((sa + ridge * np.maximum(sa, 0) ** 4)[None, :, None] * thick[:, None, None])
    n = B[:, None] * (ca[None, :, None] / np.maximum(width, 1e-4)[:, None, None]) + U[:, None] * (sa[None, :, None] / np.maximum(thick, 1e-4)[:, None, None]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    s1 = sides + 1; q = np.arange(m - 1)[:, None] * s1 + np.arange(sides); t = np.concatenate([np.stack([q, q + 1, q + s1], -1).reshape(-1, 3), np.stack([q + 1, q + s1 + 1, q + s1], -1).reshape(-1, 3)])
    V_ = v.reshape(-1, 3); fn = np.cross(V_[t[:, 1]] - V_[t[:, 0]], V_[t[:, 2]] - V_[t[:, 0]])
    if (fn * n.reshape(-1, 3)[t[:, 0]]).sum() < 0: t = t[:, ::-1]
    k = np.linspace(0, 1, m); uv = np.stack([np.tile(np.abs(a / np.pi - 1) * .3, m) + rnd * .65, np.repeat(k, s1)], 1)
    ao = (.60 + .40 * (sa[None] * .5 + .5)) * light * (.72 + .28 * np.minimum(1, k * 3))[:, None]; tip = (.55 * k ** 2 + .18 * rnd)[:, None] * np.ones(s1)
    return dict(v=V_.astype(np.float32), t=t.astype(np.int32), n=n.reshape(-1, 3).astype(np.float32), uv=uv, c=col(ao.reshape(-1), tip.reshape(-1)))
def join(parts):
    o = 0; T = []
    for p in parts: T.append(p["t"] + o); o += len(p["v"])
    return dict(v=np.concatenate([p["v"] for p in parts]).astype(np.float32), t=np.concatenate(T), n=np.concatenate([p["n"] for p in parts]).astype(np.float32), uv=np.concatenate([p["uv"] for p in parts]), c=np.concatenate([p["c"] for p in parts]))
def lock(root, comb, length, w, lift=(.012, .02), grav=0.0, seg=12, thick=.42, tip=.12, rnd=0.0, light=1.0, body=False, stick=.75, wave=0.0, wavef=3.0, fat=.35, sink=.006):
    """grows a lock from the scalp: it follows comb(p, t) but is pushed out of the head (and shoulders), so it lies on them"""
    f = keep_out if body else skull; p = np.array(root, np.float32); ds = length / seg; P, U = [], []; prev = None
    for i in range(seg + 1):
        t = i / seg; g = grad(f, p[None])[0]; g /= np.linalg.norm(g) + 1e-6; L = lift[0] + (lift[1] - lift[0]) * t - sink * (1 - min(1, t * 4))
        d = f(p[None])[0]
        if d < L: p = p + g * (L - d)
        elif stick and (not body or p[1] > 1.27): p = p + g * (L - d) * stick
        P.append(p.copy()); U.append(g)
        c = np.array(comb(p, t), np.float32) + V(0, -grav * t, 0); c = c - g * (min(0, c @ g) if not stick or body and p[1] < 1.27 else c @ g) if d < L + .012 or stick else c; c /= np.linalg.norm(c) + 1e-6
        if prev is not None: c = c * .55 + prev * .45; c /= np.linalg.norm(c) + 1e-6
        prev = c; p = p + c * ds
    P, U = np.array(P), np.array(U); k = np.linspace(0, 1, seg + 1)
    if wave: B = np.cross(np.gradient(P, axis=0), U); B /= np.linalg.norm(B, axis=1, keepdims=True) + 1e-9; P = P + B * (np.sin(k * wavef * 2 * np.pi + rnd * 6) * wave * np.minimum(1, k * 3))[:, None]
    prof = (fat + (1 - fat) * step(0, .3, k)) * (tip + (1 - tip) * np.sqrt(np.clip(1 - np.clip((k - .45) / .55, 0, 1) ** 2, 0, 1)))
    return tube(P, w * prof, w * prof * thick, U, rnd, light, ridge=.25)
R = np.random.RandomState(7)
def toward(*d): d = V(*d); return lambda p, t: d
def around(p): r = p - C0; r[1] = 0; return r / (np.linalg.norm(r) + 1e-6)

def side_locks(n=26, length=.10, w=.021, lift=(.007, .010), el=(8, 34), az=(62, 180), down=(0, -1, -.35), light=.8):
    out = []
    for i in range(n):
        s = 1 if i % 2 else -1; a = az[0] + (az[1] - az[0]) * ((i // 2) + .5) / (n // 2) + R.uniform(-4, 4); e = R.uniform(*el)
        out.append(lock(on_skull(a * s, e), lambda p, t: V(0, down[1], down[2]), length * R.uniform(.85, 1.1), w, lift, rnd=R.rand(), light=light, seg=8))
    return out
def trim(parts, up=-.012):
    """no lock hangs below the hairline by more than a little: used by short styles"""
    return parts

def h_short():       # side parting, swept over the forehead
    L = [cap(.016)]; L += side_locks(34, .085)
    for row, (e, n, ln, w, li) in enumerate([(38, 15, .15, .030, .018), (54, 13, .19, .034, .026), (70, 10, .20, .036, .034), (84, 6, .19, .036, .040)]):
        for i in range(n):
            a = -170 + 340 * (i + .5) / n + R.uniform(-6, 6); front = np.cos(np.radians(a)) > .1
            if row == 0 and front: continue
            r = on_skull(a, e); L.append(lock(r, (lambda p, t: V(-.85, -.25, .55 - t * .5)) if front else (lambda p, t: around(p) * .5 + V(-.2, -.8, -.1)), ln * R.uniform(.85, 1.1), w, (li * .7, li), rnd=R.rand(), light=.8 + .07 * row))
    crown(L, .13, 9, .034, (.030, .034), 82, 200, thick=.45)
    for i in range(9):   # the fringe itself
        x = .085 - i * .021; r = V(x, 1.462 - abs(x) * .25, .108 - abs(x) * .4); L.append(lock(r, lambda p, t: V(-.75, .15 - t * 1.5, .35 - .3 * t), R.uniform(.12, .15), .027, (.022, .012), rnd=R.rand(), light=1, thick=.5))
    return L
def h_crop():        # very short
    return [cap(.011, 0, .0015, 9000, .95)]
def h_quiff():       # short sides, tall top combed up and back
    L = [cap(.010, dark=.8)]; L += side_locks(30, .06, .017, (.004, .006), light=.85)
    for row, e in enumerate((66, 54, 41, 29)):
        n = 9 + row % 2; wide = (62, 60, 56, 48)[row]
        for i in range(n):
            a = -wide + 2 * wide * i / (n - 1) + R.uniform(-3, 3); ca = np.cos(np.radians(a)); el_ = e + (1 - ca) * 22; up = 1.35 if row == 3 else 1.0
            L.append(lock(on_skull(a, el_), lambda p, t, a=a, up=up: V(.15 - np.sin(np.radians(a)) * .2, up - 2.35 * t, (.45 if up > 1.2 else .0) - 1.9 * t), (.125 + .012 * row) * (.75 + .25 * ca) * R.uniform(.9, 1.08), R.uniform(.026, .032), (.014, .016), stick=0, rnd=R.rand(), light=.82 + .06 * row, thick=.62, tip=.08))
    for row, (e, n, ln) in enumerate([(30, 13, .11), (46, 11, .13), (62, 9, .14), (78, 7, .15)]):
        for i in range(n): L.append(lock(on_skull(100 + 160 * (i + .5) / n, e), lambda p, t: around(p) * .3 + V(.15, -.9, 0), ln * R.uniform(.9, 1.1), .032, (.006 + .006 * row, .010 + .006 * row), rnd=R.rand(), light=.82 + .05 * row, thick=.5, sink=.014))
    return L
def h_messy():       # longer, loose locks in all directions
    L = [cap(.018)]
    for row, (e, n, ln, li) in enumerate([(4, 22, .085, .013), (22, 22, .12, .020), (42, 18, .15, .028), (62, 13, .16, .036), (80, 7, .15, .042)]):
        for i in range(n):
            a = -180 + 360 * (i + .5 * (row % 2)) / n + R.uniform(-7, 7); ca = np.cos(np.radians(a))
            if ca > .05 and e < 36 or e < 20 and abs(a) < 105: continue
            tw = R.uniform(-.55, .55); L.append(lock(on_skull(a, e), lambda p, t, tw=tw: around(p) * (.75 + .5 * t) + np.cross(V(0, 1, 0), around(p)) * tw + V(.18, -.75 + .35 * t, 0), ln * R.uniform(.85, 1.2), R.uniform(.024, .031), (li * .7, li + .006), rnd=R.rand(), light=.74 + .06 * row, thick=.5, tip=.06))
    for i in range(10):
        x = -.10 + i * .0225; L.append(lock(on_skull(np.degrees(np.arctan2(x, .13)), 47), lambda p, t, x=x: V(.35 + x * 2, -.8, .45 - .6 * t), R.uniform(.085, .115), .024, (.018, .012), rnd=R.rand(), light=1, thick=.5, tip=.06))
    return L
def blobs(f_pts, rad, h=.0045, faces=16000, base=None, curl=.0):
    """tight curls: a crowd of small balls melted together"""
    from scipy.spatial import cKDTree
    pts = np.array(f_pts); tr = cKDTree(pts); rd = np.array(rad)
    def f(P):
        d, i = tr.query(P, k=6, workers=-1); s = d - rd[i]; o = s[:, 0]
        for k in range(1, 6): o = smin(o, s[:, k], .007)
        if curl: q = P - pts[i[:, 0]]; o = o + curl * np.sin(np.linalg.norm(q * V(1, 1.3, 1) + V(.004, 0, 0), axis=1) * 620 + i[:, 0])
        return np.minimum(o, base(P)) if base else o
    lo, hi = pts.min(0) - .05, pts.max(0) + .05; v, t, n = mesh(f, lo, hi, h, faces); ao = occlusion(f, v, n, (.006, .014, .028)); r = np.linalg.norm(v - C0, axis=1)
    return dict(v=v, t=t, n=n, uv=np.stack([(v[:, 0] * 2.2 + v[:, 1] * 1.3) % 1, np.clip(v[:, 2] + .5, 0, 1)], 1) * V(.5, 1), c=col(.45 + .55 * ao, .45 * step(.5, 1, ao)))
def sphere_pts(n, el0=-20):
    i = np.arange(n) + .5; e = np.degrees(np.arcsin(1 - 2 * i / n)); a = (i * 137.508) % 360 - 180; return [(x, y) for x, y in zip(a, e) if y > el0]
def h_curly():       # short curls, more on top
    pts, rad = [], []
    for a, e in sphere_pts(330):
        p = on_skull(a, e)
        if hairline(p[None], .010)[0] < 0: continue
        out = (p - C0) / np.linalg.norm(p - C0); top = step(1.38, 1.47, p[1]); pts.append(p + out * (.008 + .022 * top + R.uniform(-.003, .007))); rad.append(R.uniform(.0145, .019) + .003 * top)
    return [blobs(pts, rad, .0036, 26000, cap_sdf(.012), .0016)]
def h_afro():
    pts, rad = [], []
    for a, e in sphere_pts(760, -40):
        p = on_skull(a, max(e, -28)); h = hairline(p[None], .004)[0]
        if h < 0: continue
        out = (p - C0) / np.linalg.norm(p - C0); pts.append(p + out * (.016 + .062 * step(0, .07, h) + R.uniform(-.004, .004))); rad.append(R.uniform(.017, .022))
    core = lambda P: smax(skull(P) - .044 * step(-.005, .07, hairline(P)) + .002, -(hairline(P) + .004), .01)
    return [blobs(pts, rad, .0045, 26000, core, .0012)]
def crown(L, ln, n=13, w=.034, lift=(.026, .030), el=78, spread=150, **k):
    for i in range(n): a = 180 + spread * ((i + .5) / n - .5) * 2 * .5; L.append(lock(on_skull(a, el - 10 * (i % 2)), lambda p, t: around(p) * .3 + V(0, -1, 0), ln * R.uniform(.94, 1.05), w, lift, rnd=R.rand(), light=.95, **k))
def drape(length, n=34, w=.034, wave=0.0, part=.018, fringe=False, lift=(.014, .02), tips=.12):
    """long hair from a parting down over the shoulders, in an under and an upper layer"""
    L = [cap(.018)]
    for layer in range(2):
        for i in range(n):
            s = 1 if i % 2 else -1; k = (i // 2 + .5) / (n // 2); z = .118 - k * .27; x0 = s * .004 + (part if layer else part * .5); y = 1.7
            a = np.degrees(np.arctan2(x0, z - C0[2])); e = np.degrees(np.arctan2(.16, abs(z - C0[2]))); r = on_skull(a, min(e, 88))
            back = k > .42; fwd = .42 * (1 - k / .3) if k < .3 else 0
            def comb(p, t, s=s, k=k, fwd=fwd, back=back):
                side = V(s, 0, 0) * (1 if p[1] > 1.36 else .08 if p[1] > 1.27 else -.22); return side * (1.0 if not back else max(.0, 1.2 - k)) + V(0, -1.0 if p[1] < 1.42 else -.25, (-.9 * (k - .3) if p[1] > 1.36 else 0) - (.16 if k < .3 and p[1] > 1.25 else 0) + (.12 if k < .3 and p[1] > 1.40 else 0))
            L.append(lock(r, comb, (length + .13 - .05 * abs(k - .3)) * R.uniform(.94, 1.04), w * R.uniform(.85, 1.1), (lift[0] + layer * .010, lift[1] + layer * .008), seg=22, rnd=R.rand(), light=.72 + .28 * layer, body=True, wave=wave, wavef=2.6, tip=tips, thick=.36))
    crown(L, length + .13, 17, .036, (lift[0] + .008, lift[1] + .008), body=True, seg=22, wave=wave, wavef=2.6, tip=tips, thick=.36)
    if fringe: L += bangs()
    return L
def bangs(n=11, ln=.092):
    return [lock(on_skull(np.degrees(np.arctan2(x, .13)), 52), lambda p, t, x=x: V(x * 1.5, -.9, .4 - .5 * t), ln + R.uniform(-.008, .008), .0215, (.020, .010), rnd=R.rand(), light=1, thick=.42, tip=.25) for x in np.linspace(-.098, .098, n)]
def h_bob(): return drape(.165, 34, .034, fringe=True, tips=.5)
def h_long(): return drape(.50, 38, .034)
def h_wavy(): return drape(.44, 36, .036, wave=.012, part=-.02, lift=(.016, .03))
def pulled(target, n=34, w=.030, front=True):
    """hair combed tight to one point"""
    L = [cap(.013, dark=.7)]; T = V(*target)
    for i in range(n * 2):
        az = -180 + 360 * (i + .5) / (n * 2); p = None
        for e in np.linspace(75, -40, 60):
            q = on_skull(az, e)
            if hairline(q[None], .006)[0] < 0: break
            p = q
        d = np.linalg.norm(T - p)
        if d < .05: continue
        L.append(lock(p, lambda q, t: (T - q) / (np.linalg.norm(T - q) + 1e-6), d * 1.12, w * (.55 + .5 * min(1, d / .2)), (.006, .016), rnd=R.rand(), light=.92, seg=12, thick=.3, tip=.4, fat=.5))
    return L
def tie(c, axis, r=.018, w=.009):
    a = np.linspace(0, 2 * np.pi, 17); ax_ = V(*axis) / np.linalg.norm(axis); b = np.cross(ax_, V(1, 0, .01)); b /= np.linalg.norm(b); d = np.cross(ax_, b)
    P = V(*c) + (np.cos(a)[:, None] * b + np.sin(a)[:, None] * d) * r; t = tube(P, np.full(17, w), np.full(17, w * .7), P - V(*c)); t["c"][:, 0] = .5; t["c"][:, 1] = 0; return t
def h_pony():
    T = (0, 1.44, -.185); L = pulled(T) + [tie((0, 1.442, -.198), (0, .35, -1), .021, .008)]
    for i in range(20):
        a = i * 2.4; r = .013 * np.sqrt(i / 20); st = V(np.cos(a) * r, 1.442 + np.sin(a) * r, -.20); sp = V(np.cos(a), np.sin(a) * .6, 0)
        L.append(lock(st, lambda p, t, sp=sp: V(0, .5 - 3.2 * t, -1.0 + 1.55 * t) + sp * (.45 * (1 - t) - .22 * t), R.uniform(.30, .35), .025, (.02, .035), rnd=R.rand(), light=.75 + .25 * (i > 8), seg=18, body=True, stick=0, thick=.6, tip=.08, sink=0))
    return L
def braid(top, bot, r=.021, n=8):
    """three strands woven in and out"""
    a, b = V(*top), V(*bot); out = []; m = n * 7 + 1; k = np.linspace(0, 1, m); base = a + (b - a) * k[:, None]; D = (b - a) / np.linalg.norm(b - a); X = np.cross(D, V(0, 0, 1)); X /= np.linalg.norm(X); Z = np.cross(X, D)
    for s in range(3):
        ph = k * n * np.pi + s * 2 * np.pi / 3; g = 1 - .35 * k; P = base + X * (np.sin(ph) * r * .72 * g)[:, None] + Z * (np.sin(2 * ph) * r * .42 * g)[:, None]
        out.append(tube(P, r * .62 * g, r * .52 * g, np.tile(Z if Z[2] > 0 else -Z, (m, 1)), s / 3, .98)); out[-1]["c"][:, 1] *= .4
    out.append(tie(b, D, r * .42, .006))
    for i in range(6): an = i * 1.05; o = X * np.cos(an) + Z * np.sin(an); out.append(tube(b + D * np.linspace(0, .035, 6)[:, None] + o * np.linspace(.002, .010, 6)[:, None], np.array([.006, .008, .008, .007, .005, .001]), np.array([.006, .008, .008, .007, .005, .001]) * .8, np.tile(o, (6, 1)), i / 6, .9))
    return out
def h_braids():
    L = [cap(.014, dark=.7)]
    for i in range(44):
        s = 1 if i % 2 else -1; k = (i // 2 + .5) / 22; z = .115 - k * .27; T = V(s * .128, 1.225, -.05); r = on_skull(np.degrees(np.arctan2(s * .006, z - C0[2])), np.degrees(np.arctan2(.16, abs(z - C0[2])))); d = np.linalg.norm(T - r)
        L.append(lock(r, lambda q, t, T=T, s=s: (T - q) / np.linalg.norm(T - q) + V(s * .7 * (1 - t), 0, 0), d * 1.42, .029, (.010, .016), rnd=R.rand(), light=.92, thick=.32, tip=.45, seg=14))
    for s in (1, -1): L += braid((s * .138, 1.225, -.03), (s * .150, .985, .075)); L.append(tie((s * .137, 1.226, -.032), (0, 1, 0), .016, .007))
    return L
def h_bun():
    L = pulled((0, 1.485, -.12)); c = V(0, 1.532, -.135)
    for i in range(16):
        a0 = i * .7; tilt = R.uniform(-.5, .5); a = np.linspace(0, 3.4, 16) + a0; r = .036 + .004 * np.sin(i); h = np.sin(a * 1.0 + i) * .020 + tilt * .02
        P = c + np.stack([np.cos(a) * r, h, np.sin(a) * r], 1) * V(1.1, 1.1, 1.1); L.append(tube(P, np.full(16, .016) * np.sin(np.linspace(.3, 2.84, 16)) ** .5, np.full(16, .012) * np.sin(np.linspace(.3, 2.84, 16)) ** .5, P - c, R.rand(), .95))
    f = lambda P: ell(P, tuple(c), (.040, .036, .040)); v, t, n = mesh(f, c - .06, c + .06, .005, 900); L.append(dict(v=v, t=t, n=n, uv=np.zeros((len(v), 2)), c=col(np.full(len(v), .55))))
    L.append(tie(c - V(0, .033, -.004), (0, 1, -.3), .030, .008)); return L
HAIR = dict(short=h_short, crop=h_crop, quiff=h_quiff, messy=h_messy, curly=h_curly, afro=h_afro, bob=h_bob, long=h_long, wavy=h_wavy, pony=h_pony, braids=h_braids, bun=h_bun)

def hair_weights(v):
    W = np.zeros((len(v), len(BONES)), np.float32); k = step(1.19, 1.05, v[:, 1]); W[:, ID["head"]] = 1 - k; W[:, ID["neck"]] = k * .45; W[:, ID["chest"]] = k * .55; return W
def head_only(v): W = np.zeros((len(v), len(BONES)), np.float32); W[:, ID["head"]] = 1; return W

def hijab(P):
    d = head_base(P, full=False) - .014; d = smin(d, skull(P) - .022, .02); d = smin(d, ell(P, (0, 1.24, -.01), (.15, .125, .125)), .05)
    fall = loft([(.90, .168, .108, .0), (.97, .160, .102, .0), (1.03, .128, .094, .002), (1.09, .092, .088, .004), (1.16, .098, .098, .004)], 2.15)(P); d = smin(d, fall, .06)
    x, y, z = P.T; low = step(1.22, 1.10, y); e = face_hole(P)
    d = d + .0046 * np.sin((y + x * .5 + .2 * z) * 130 + 2.4 * noise(P, 8)) * low * step(.88, .95, y) + .0030 * np.sin(e * 260) * step(.09, .03, e) * step(-.02, .05, z) * (1 - low) - .004 * bump(e - .006, .008) * step(0, .04, z)
    return d + .002 * noise(P, 16)
def face_hole(P): return np.where(P[:, 2] > .015, (np.sqrt((P[:, 0] / .108) ** 2 + ((P[:, 1] - 1.281) / np.where(P[:, 1] > 1.281, .125, .142)) ** 2) - 1) * .115, 1)
def hijab_edge(P): return np.maximum(-face_hole(P), .945 + .30 * np.abs(P[:, 0]) - P[:, 1] - .05 * np.clip(P[:, 2], 0, 1) + (.03 if False else 0))

def brow(kind):
    out = []; inner, mid, outer, w = [(.030, .062, .100, .0080), (.030, .066, .102, .0062), (.028, .062, .102, .0108), (.030, .066, .104, .0070)][kind]
    yi, ym, yo = [(1.3465, 1.3565, 1.344), (1.343, 1.3615, 1.345), (1.3465, 1.355, 1.342), (1.3435, 1.351, 1.349)][kind]
    k = np.linspace(0, 1, 14); x = inner + (outer - inner) * k; y = (1 - k) ** 2 * yi + 2 * k * (1 - k) * (2 * ym - (yi + yo) / 2) + k * k * yo
    for s in (1, -1):
        P = np.stack([x * s, y, np.full(14, .2)], 1).astype(np.float32)
        for _ in range(25): P[:, 2] -= np.clip(head_base(P), -.02, .02)
        P[:, 2] += .0015; g = grad(head_base, P); pr = np.array([.55, .85, 1, 1, 1, .98, .95, .9, .84, .76, .66, .54, .4, .2]); out.append(tube(P, w * pr, w * pr * .55, g, .3, 1.0))
        out[-1]["c"][:, 0] = 1; out[-1]["c"][:, 1] *= .2
    return out
def lash_curve(s, k):
    x = -.0425 + .085 * k; y = .0275 * np.sqrt(np.clip(1 - (x / .0425) ** 2, 0, 1)) + x * .10; r = ER + .0038
    z = np.sqrt(np.clip(r * r - x * x - y * y, 1e-6, 1)); return np.stack([(EYE[0] + x) * s, EYE[1] + y, EYE[2] + z], 1).astype(np.float32)
def lashline():
    out = []
    for s in (1, -1):
        k = np.linspace(.04, .985, 26); P = lash_curve(s, k); w = .0024 * (.35 + .65 * step(0, .5, k)) * (1 - .4 * step(.9, 1, k)); out.append(tube(P, w * 1.1, w, P - EYE * V(s, 1, 1), 0, 1, 6))
    return out
def lashes():
    out = []
    for s in (1, -1):
        for j, k in enumerate(np.linspace(.42, .97, 7)):
            p = lash_curve(s, np.array([k]))[0]; o = V(s * (.15 + 1.15 * (k - .42)), .75 - .35 * (k - .42), .75 - .7 * (k - .42)); o /= np.linalg.norm(o); ln = .010 + .009 * (k - .42) / .55; t = np.linspace(0, 1, 6)[:, None]
            P = p + o * ln * t + V(0, 1, -.35) * (.0052 * t ** 2); out.append(tube(P, .0017 * (1 - t[:, 0] * .9), .0013 * (1 - t[:, 0] * .9), np.tile(V(0, .5, 1), (6, 1)), 0, 1, 5))
    return out
def glasses(kind):
    """kind round | square"""
    def rim(P):
        Q = ax(P); x, y = Q[:, 0] - .0645, Q[:, 1] - 1.287; z = Q[:, 2] - (.1625 - .55 * np.maximum(x, 0) ** 1.5 * 1.6 - x * .10)
        r = np.hypot(x, y) - .050 if kind == "round" else box(np.stack([x, y - .12 * x, 0 * x], 1), (0, 0, 0), (.052, .038, .1), .020)
        d = np.hypot(r, z) - .0040; br = np.hypot(np.hypot(Q[:, 0], Q[:, 1] - 1.250) - .0455, Q[:, 2] - .167) - .0036; d = smin(d, np.maximum(br, np.maximum(Q[:, 0] - .021, 1.27 - Q[:, 1])), .004)
        ex = .1155 if kind == "round" else .118; return smin(d, smin(cone(Q, (ex, 1.300, .135), (.158, 1.302, .075), .0040, .0040), cone(Q, (.158, 1.302, .075), (.165, 1.298, -.03), .0040, .0036), .003), .004)
    return rim

# ====================================================================== clothes
def folds(P, a=.0035, f=15, s=(1, .45, 1)): return a * noise(P * V(*s), f) + a * .45 * noise(P * V(*s) + 7, f * 2.3)
def body_top(y0, w=1.0, wide=0.0): return loft([(y0, .152 * w, .113 * w, -.002), (.70, .144 * w, .106 * w, -.001), (.80, .131 * w, .094 * w, .002), (.92, .131 * w, .090 * w, -.002), (.985, .127 * w, .077 * w, -.007), (1.03, .098, .064, -.012), (1.065, .064, .056, -.014)], 2.35)
def sleeve(P, end, r0, r1, r2):
    Q = ax(P); d = cone(Q, (.112, 1.004, -.008), EL, r0, r1)
    return smin(d, cone(Q, EL, WR, r1, r2), .02) if end > .5 else d
def along(P):  # 0 at the shoulder, .5 at the elbow, 1 at the wrist
    A, C = V(*SH), V(*WR); return (ax(P) - A) @ (C - A) / ((C - A) @ (C - A))
def cut_neck(P, r=.066, y=1.052, dip=.03): return cone(P, (0, 1.050, -.012), (0, 1.2, -.006), .046, .066) + dip * 0
def is_arm(P, slv): Q = ax(P); return cone(Q, SH, EL, .05, .045) < _torso(P, .02)
def shell(d, th=.006): return np.maximum(d, -(d + th))

def make_top(kind):
    slv = dict(tee=.30, stripe=.965, hoodie=.985, knit=.975, jacket=.985)[kind]; loose = dict(tee=1.0, stripe=1.0, hoodie=1.09, knit=1.04, jacket=1.10)[kind]; y0 = dict(tee=.600, stripe=.605, hoodie=.622, knit=.612, jacket=.625)[kind]
    bt = body_top(y0 - .03, loose); r = dict(tee=(.053, .060, .05), stripe=(.050, .042, .033), hoodie=(.062, .056, .046), knit=(.057, .050, .040), jacket=(.064, .057, .047))[kind]; rib = kind in ("hoodie", "knit", "jacket")
    def cuffm(P): a = along(P); return step(.895, .91, a) * (a > .5) if rib else 0 * a
    def hemm(P): return step(y0 + .042, y0 + .036, P[:, 1]) if rib else 0 * P[:, 1]
    def solid(P):
        B = bt(P); A = sleeve(P, slv, *r); a = along(P); y = P[:, 1]
        if rib:
            B = B + .010 * hemm(P) - .006 * bump(y - y0 - .055, .022); A = A + .012 * cuffm(P) - .005 * bump(a - .86, .05)
        d = smin(B, A, .045); fo = {"tee": .0036, "stripe": .0034, "hoodie": .0052, "knit": .003, "jacket": .005}[kind]
        d = d + folds(P, fo) * (1 - cuffm(P)) * (1 - hemm(P))
        # creases that pull from the armpit and gather at the elbow
        Q = ax(P); d = d + .0017 * np.sin((a - .5) * 62 + 2.5 * noise(P, 14)) * bump(a - .5, .11) * step(-.02, .03, in_arm(P) - .02) * (slv > .5)
        d = d + .0026 * np.sin((Q[:, 1] * .8 - Q[:, 0] * .9) * 150) * bump(np.linalg.norm(Q - V(.125, .945, .03), axis=1), .05)
        if kind == "jacket": d = d - .0052 * np.abs(np.sin((y - .02 * np.abs(P[:, 0])) * 74)) * (1 - hemm(P)) * step(1.03, 1.0, y) * (in_arm(P) < 0) - .0045 * np.abs(np.sin(a * 24)) * (1 - cuffm(P)) * (in_arm(P) >= 0)
        return d
    def f(P):
        d = solid(P); Q = ax(P); a = along(P); y = P[:, 1]
        d = smax(d, -cut_neck(P), .004)
        fw = V(*(WR if slv > .5 else EL)) - V(*(EL if slv > .5 else SH)); L = np.linalg.norm(fw); fw /= L; org = V(*(EL if slv > .5 else SH)); e = (slv - .5) * 2 * L if slv > .5 else slv * 2 * L
        inarm = in_arm(P)
        if kind in ("tee", "stripe", "knit"):                                       # collar
            c = np.linalg.norm((P - V(0, 1.052, -.012)) * V(1, 0, 1.06), axis=1); tilt = y - 1.051 - (P[:, 2] + .012) * -.26; d = smin(d, np.hypot((c - .060) / 1.0, tilt / 1.5) - (.0068 if kind != "knit" else .0095), .004)
        if kind == "hoodie":
            c = np.linalg.norm((P - V(0, 1.06, -.016)) * V(1, 0, 1.0), axis=1); th = np.arctan2(P[:, 2] + .016, P[:, 0]); back = .5 - .5 * np.sin(th)
            y_ = y - 1.064 + (P[:, 2]) * .22 - .012 * back; roll = np.hypot((c - .070 - .024 * back) / (1 + .9 * back), y_ / (1 + .8 * back)) - (.0165 + .005 * back) + .0025 * noise(P, 26)
            hood = ell(P, (0, 1.035, -.095), (.092, .070, .052)) + .003 * noise(P, 22); d = smin(d, smin(roll, np.maximum(hood, -.025 - P[:, 2] - .0), .02), .012)
            d = smax(d, -cone(P, (0, 1.0, .0), (0, 1.2, .004), .05, .062), .008)
            pk_ = box(P, (0, .700, .1), (.075 , .042, .08), .015) + np.maximum(0, np.abs(P[:, 0]) - .045) * np.clip((y - .69) * 14, 0, 1); d = np.minimum(d, np.maximum(solid(P) - .0055, pk_))
            for s in (1, -1): d = np.minimum(d, cone(P, (s * .030, 1.032, .078), (s * .036, .93, .1005), .0035, .0035)); d = np.minimum(d, cone(P, (s * .036, .93, .1005), (s * .0362, .915, .1008), .0046, .0046))
        if kind == "jacket":                                                       # high collar, open at the front
            c = np.linalg.norm((P - V(0, 1.06, -.014)) * V(1, 0, 1.03), axis=1); col_ = np.maximum(np.abs(c - .069 - .10 * (y - 1.06)) - .0085, np.abs(y - 1.068) - .036) - .004; d = smin(d, col_, .012)
        return d
    def edge(P):                                                                   # >0 where the cloth ends: hem, cuffs, open front
        Q = ax(P); y = P[:, 1]; A, B, C = V(*SH), V(*EL), V(*WR); org, to = (B, C) if slv > .5 else (A, B); L = np.linalg.norm(to - org); e = ((slv - .5) * 2 if slv > .5 else slv * 2) * L
        h = y0 - y + (0 if rib else -.010 + .012 * bump(P[:, 0], .1)); inarm = in_arm(P); r = np.where(inarm > 0, np.maximum((Q - org) @ (to - org) / L - e, h if slv < .5 else -1), h)
        if kind == "jacket": r = np.maximum(r, np.where(P[:, 2] > 0, .021 + .055 * np.clip((y - .70) / .36, 0, 1) ** 1.6 - np.abs(P[:, 0]), -1))
        return r
    return f, y0, cuffm, hemm, slv, edge
def top_col(kind, v, ao, y0, cuffm, hemm, slv):
    g = np.zeros(len(v)); b = g.copy(); x, y, z = v.T; a = along(v); arm_ = in_arm(v) > 0
    if kind == "tee": pass
    if kind == "hoodie": b = ((np.hypot(np.abs(x) - .034, z - .092) < .012) & (y > .905) & (y < 1.034) & (z > .06)) * step(.0935, .0965, z + (y - .93) * .19 + (np.abs(x) - .036) * .1) * 1.0
    if kind == "jacket": g = (cuffm(v) + hemm(v)) * .0
    return col(ao, g, b, np.clip(cuffm(v) + hemm(v), 0, 1))

def trousers(kind):
    r = dict(jeans=(.079, .060, .052), jog=(.084, .066, .046), shorts=(.090, .083, .08), legging=(.0705, .0475, .0305))[kind]; hem = dict(jeans=.052, jog=.085, shorts=.395, legging=.092)[kind]
    waist = loft([(.585, .122, .097, -.004), (.64, .128, .097, -.005), (.69, .121, .088, -.004), (.74, .116, .083, -.002)], 2.3) if kind != "legging" else (lambda P: _torso(P, .004))
    def solid(P):
        Q = ax(P); A = cone(Q, (.061, .640, -.002), KN, r[0], r[1]); B = cone(Q, KN, (.1125, .06, -.012), r[1], r[2]); d = smin(A, B, .02); d = smin(d, smax(waist(P), .55 - P[:, 1], .03), .025); d = smax(d, P[:, 1] - .728, .004); y = P[:, 1]
        if kind == "legging": return d
        d = d + folds(P, .0036 if kind != "jeans" else .0028, 14, (1, .6, 1)) + .0028 * np.sin(y * 150 + 2 * noise(P, 10)) * bump(y - .355, .05) * (kind != "shorts") * step(.0, -.03, P[:, 2] - .02)
        if kind == "jeans": d = d + .0040 * np.sin(y * 170 + 3 * noise(P, 12)) * step(.17, .07, y) * step(.05, .075, y); d = d - .0035 * step(.698, .701, y); d = d - .006 * step(.085, .082, y)
        if kind == "jog": d = d - .010 * bump(y - .125, .03) + .010 * step(.105, .098, y) - .0035 * step(.70, .703, y)
        if kind == "shorts": d = d - .0035 * step(.70, .703, y)
        return d
    def f(P): return solid(P)
    return f, hem
def trouser_col(kind, v, ao, n):
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; g = np.zeros(len(v)); a = g.copy()
    if kind == "jog": a = step(.107, .102, y) + step(.698, .702, y)
    if kind == "jeans": a = np.clip(bump(y - .50, .1) * (z > .02) + .8 * bump(y - .36, .05) * (z > .02), 0, 1)
    return col(ao, np.clip(g, 0, 1), 0, a)
def skirt(long):
    end = .115 if long else .425; k = [(.725, .118, .086, -.002), (.69, .122, .088, -.003), (.615, .134, .098, -.001), (.54, .160, .134, .001), (.48, .178, .155, .002), (end - .05, .20 if not long else .215, .175 if not long else .19, .002)]
    if long: k.insert(5, (.30, .200, .175, .002))
    lf = loft(k, 2.05)
    def f(P):
        y = P[:, 1]; a = np.arctan2(P[:, 0], P[:, 2]); m = step(.64, .55, y); tri = np.abs(((a * 24 / (2 * np.pi)) % 1) - .5) * 2 if not long else .5 + .5 * np.sin(a * 13 + 1.5 * noise(P * V(1, .2, 1), 8))
        d = lf(P) + (tri - .5) * (.018 if not long else .022) * m * (1 + 1.2 * step(.6, .3, y)) - .003 * step(.700, .703, y); return smax(d, y - .727, .003)
    return f, end
def shoe(kind):
    """one shoe in three clean parts: upper, sole and laces"""
    hi = kind == "high"
    def loc(P): q = P - V(.0735 + DX, 0, .0); c, s_ = np.cos(.10), np.sin(.10); return np.stack([q[:, 0] * c - q[:, 2] * s_, q[:, 1], q[:, 2] * c + q[:, 0] * s_], 1).astype(np.float32)
    def plan(q, g=0.0): a, b = V(-.001, -.026), V(.003, .083); p = q[:, [0, 2]]; ab = b - a; t = np.clip((p - a) @ ab / (ab @ ab), 0, 1); return np.linalg.norm(p - a - t[:, None] * ab, axis=1) - (.0315 + (.0405 - .0315) * step(0, 1, t)) - g
    def upper(P):
        q = loc(P); y, z = q[:, 1], q[:, 2]; top = curve([-.06, -.02, .015, .05, .085, .125], [.088, .084, .080, .064, .053, .040])(z)
        d = smax(plan(q) + .42 * np.maximum(y - .030, 0) * step(-.03, .06, z) + .10 * np.maximum(y - .03, 0), y - top, .026)
        h = .158 if hi else .094; ank = cone(P, (.1125, .05, -.016), (.1125, .20, -.016), .0375, .0385); ank = smax(ank, y - h - .18 * np.maximum(-z - .02, 0) + .12 * np.maximum(z, 0), .010); d = smin(d, ank, .022)
        t = ell(q, (.0, h + .004, .023 if not hi else .024), (.020, .027, .0085), rot(-14 if not hi else -4)); d = smin(d, t, .007)
        d = smax(d, -np.maximum(cone(P, (.1125, .05, -.017), (.1125, .30, -.017), .0305, .0315), .07 - y), .005); return np.maximum(d, .014 - y)
    def sole(P):
        q = loc(P); y, z = q[:, 1], q[:, 2]; lift = .008 * step(.07, .135, z) ** 2; mid = .0145 + .5 * lift; d = smax(plan(q, .0055), np.abs(y - mid) - .0135 - .003 * step(-.02, -.06, z), .007); return d + .0016 * bump(y - .017, .0022)
    parts = [(upper, 6500, 0), (sole, 2600, 1)]; out = []; both = lambda P: np.minimum(upper(P), sole(P))
    for f, n_, white in parts:
        v, t, n = mesh(f, (.055, -.012, -.09), (.18, .20, .16), .0021, n_); out.append(dict(v=v, t=t, n=n, c=col(occlusion(both, v, n), 0, white), uv=np.zeros((len(v), 2))))
    for i in range(6 if hi else 4):
        if i < 4: z0, y0 = .072 - i * .0145, .2
        else: z0, y0 = None, .100 + (i - 4) * .022
        x = np.linspace(-.0185, .0185, 9); q = np.stack([x, np.full(9, y0), np.full(9, .2 if z0 is None else z0)], 1); ax_ = 2 if z0 is None else 1; c, s_ = np.cos(.10), np.sin(.10); w2 = lambda q: (np.stack([q[:, 0] * c + q[:, 2] * s_, q[:, 1], q[:, 2] * c - q[:, 0] * s_], 1) + V(.0735 + DX, 0, 0)).astype(np.float32)
        for _ in range(60): q[:, ax_] -= np.clip(upper(w2(q)), -.02, .02) * .8
        P = w2(q); g = grad(upper, P); P = P + g * .0012; e = np.full(9, .0036); e[[0, -1]] = .0022; tb = tube(P, e * 1.1, e * .75, g, 0, 1); tb["c"][:, :3] = [.95, 0, 1]; out.append(tb)
    return join(out)

def piece(job):
    """makes one piece (or a small group) in its own process"""
    kind, k = job; out = []; global R; R = np.random.RandomState(7)
    def put(name, m, W, slot, mat, hides=()): out.append((name, m, W, dict(slot=slot, mat=mat, hides=list(hides))))
    if kind == "hair": m = join(HAIR[k]()); put("hair-" + k, m, hair_weights(m["v"]), "hair", "buzz" if k == "crop" else "hair")
    if kind == "hijab": v, t, n = mesh(hijab, (-.24, .86, -.24), (.24, 1.55, .24), .0032, 17000); m = rim(clip(dict(v=v, t=t, n=n, c=col(occlusion(hijab, v, n))), hijab_edge)); put("hair-hijab", m, weights(m["v"], ("head", "neck", "chest", "arm"), 5), "hair", "cloth")
    if kind == "face":
      for i in range(4): m = join(brow(i)); put(f"brow-{i}", m, head_only(m["v"]), "brow", "hair")
      m = join(lashline()); m["c"][:, :2] = [1, 0]; put("lashline", m, head_only(m["v"]), "lash", "plain"); m = join(lashes()); m["c"][:, :2] = [1, 0]; put("lash", m, head_only(m["v"]), "lash", "plain")
      for k in ("round", "square"): f = glasses(k); v, t, n = mesh(f, (-.18, 1.21, -.05), (.18, 1.36, .19), .0014, 5200); put("glass-" + k, dict(v=v, t=t, n=n, c=col(np.ones(len(v)))), head_only(v), "glass", "plain")
    if kind == "top":
        f, y0, cu, he, slv, edge = make_top(k); v, t, n = mesh(f, (-.50, .55, -.18), (.50, 1.13, .17), .0026, 17000 if k != "tee" else 10000); full = lambda P: np.minimum(f(P), body(P)); m = dict(v=v, t=t, n=n, c=top_col(k, v, occlusion(full, v, n), y0, cu, he, slv))
        m = rim(clip(m, edge))
        if k == "jacket":
            f2, y2, cu2, he2, s2, _e = make_top("tee"); g2 = lambda P: smax(np.maximum(f2(P), .60 - P[:, 1]), np.abs(P[:, 0]) - .105, .002); v2, t2, n2 = mesh(g2, (-.13, .57, -.13), (.13, 1.13, .15), .0030, 5000); c2 = col(occlusion(lambda P: np.minimum(f(P), g2(P)), v2, n2), 0, 1); m = join([dict(m, uv=np.zeros((len(m["v"]), 2))), dict(v=v2, t=t2, n=n2, c=c2, uv=np.zeros((len(v2), 2)))]); m.pop("uv")
        put("top-" + k, m, weights(m["v"], ("hips", "spine", "chest", "neck", "arm", "fore")), "top", "knit" if k == "knit" else "marine" if k == "stripe" else "cloth", ("torso",) + (("arms",) if slv > .5 else ()))
    if kind == "bot":
        f, hem = trousers(k); v, t, n = mesh(f, (-.24, .0, -.14), (.24, .75, .14), .0028, 14000); m = rim(clip(dict(v=v, t=t, n=n, c=trouser_col(k, v, occlusion(lambda P: np.minimum(f(P), body(P)), v, n), n)), lambda P: hem - P[:, 1])); put("bot-" + k, m, weights(m["v"], ("hips", "leg", "shin", "spine")), "bottom", "denim" if k == "jeans" else "stripe" if k != "legging" else "cloth", ("legs",) if k != "shorts" else ())
    if kind == "skirt":
        f, end = skirt(k == "maxi"); v, t, n = mesh(f, (-.27, end - .06, -.25), (.27, .74, .25), .0034, 15000); sk = rim(clip(dict(v=v, t=t, n=n, c=col(occlusion(lambda P: np.minimum(f(P), body(P)), v, n))), lambda P: end - P[:, 1])); v = sk["v"]; s = step(-.12, .12, v[:, 0]); dn = step(.68, .42, v[:, 1]); W = np.zeros((len(v), len(BONES)), np.float32); W[:, 0] = 1 - .72 * dn; lo = step(.42, .12, v[:, 1]) * .5
        for nm, q in (("L", s), ("R", 1 - s)): W[:, ID["leg" + nm]] = .72 * dn * q * (1 - lo); W[:, ID["shin" + nm]] = .72 * dn * q * lo
        fl, h2 = trousers("legging"); v2, t2, n2 = mesh(fl, (-.2, .07, -.12), (.2, .75, .12), .004, 6000); m = join([dict(sk, uv=np.zeros((len(v), 2))), dict(v=v2, t=t2, n=n2, c=col(occlusion(lambda P: np.minimum(f(P), fl(P)), v2, n2), 0, 1), uv=np.zeros((len(v2), 2)))]); m.pop("uv")
        put("bot-" + k, m, np.concatenate([W, weights(v2, ("hips", "leg", "shin", "spine"))]), "bottom", "cloth", ("legs",))
    if kind == "shoe":
        o = shoe(k); v, t, n, c = o["v"], o["t"], o["n"], o["c"]; m = dict(v=np.concatenate([v, v * V(-1, 1, 1)]), t=np.concatenate([t, t[:, ::-1] + len(v)]), n=np.concatenate([n, n * V(-1, 1, 1)]), c=np.concatenate([c, c])); W = np.zeros((len(m["v"]), len(BONES)), np.float32); hi = step(.09, .15, m["v"][:, 1]) * .9; L = m["v"][:, 0] > 0
        for nm, q in (("L", L), ("R", ~L)): W[:, ID["foot" + nm]] = q * (1 - hi); W[:, ID["shin" + nm]] = q * hi
        put("shoe-" + k, m, W, "shoes", "rubber", ("feet",))
    return out
JOBS = [("top", k) for k in ("hoodie", "jacket", "knit", "stripe", "tee")] + [("hijab", ""), ("face", "")] + [("bot", k) for k in ("jeans", "jog", "shorts")] + [("skirt", k) for k in ("skirt", "maxi")] + [("shoe", k) for k in ("sneak", "high")] + [("hair", k) for k in HAIR]
def build(pk, items, log):
    from multiprocessing import Pool
    with Pool(4) as p:
        for out in p.imap(piece, JOBS):
            for name, m, W, it in out: pk.add(name, m["v"], m["t"], m["n"], m["c"], W, uv=m.get("uv")); items[name] = it; log(name, m["v"], m["t"])
