"""Clothes start as a copy of the body's surface, a little larger than the body. Blender's cloth simulation then lets them hang, which gives the real folds.
Each result is kept in cache/, so only a changed garment is simulated again.   python3 drape.py hoodie tee ...   (needs the bpy package)"""
import sys
from rig import *
CACHE = os.path.join(HERE, "cache"); P0 = default(); T0 = quads2tris(P0, Q); NB = normals(P0, T0); ZB = P0[:, 2]
TRUNK = ~ARM; SHOULDER = np.array([.148, .038, 1.185]); ARMD = unit(np.array([.339, -.022, .840]) - SHOULDER); ELB, WRIST = np.array([.249, .036, 1.000]), np.array([.339, -.022, .840]); FORE = unit(ELB - WRIST)      # the left forearm, from the wrist up
def along(P): return (P * np.c_[np.sign(P[:, 0]), np.ones((len(P), 2))] - SHOULDER) @ ARMD        # metres down the arm from the shoulder
class Cloth:
    """a piece of the body's surface that becomes a garment"""
    def __init__(s, keep, off, fine=True):
        ids = np.where(keep)[0]; m = -np.ones(N0, int); m[ids] = np.arange(len(ids)); q = m[Q]; q = q[(q >= 0).all(1)]; used = np.unique(q); m2 = -np.ones(len(ids), int); m2[used] = np.arange(len(used)); ids = ids[used]; s.q = m2[q]; s.src = ids
        s.v = P0[ids] + NB[ids] * np.broadcast_to(off, N0)[ids][:, None]; s.arm = ARM[ids]; s.fine = fine
    def smooth(s, it, w=1.): s.v = lap(s.v, edges_of(s.q), w, it); return s
    def refine(s):
        n = len(s.v); H = np.concatenate([s.q[:, [i, (i + 1) % 4]] for i in range(4)]); key, inv = np.unique(np.sort(H, 1), axis=0, return_inverse=True); S, _, _ = subdivide(n, s.q); inv = inv.reshape(4, -1).T; ne, nf = len(key), len(s.q); f = n + ne + np.arange(nf)
        s.arm = (S @ s.arm.astype(float)) > .5; s.v = S @ s.v; s.q = np.concatenate([np.c_[s.q[:, i], n + inv[:, i], f, n + inv[:, i - 1]] for i in range(4)]); return s
    def rim(s, sel):
        """the open edges in the chosen place, as ordered loops of point numbers"""
        H = np.concatenate([s.q[:, [i, (i + 1) % 4]] for i in range(4)]); k, c = np.unique(np.sort(H, 1), axis=0, return_counts=True); k = k[c == 1]; k = k[sel(s.v[k].mean(1))]; nb = {}
        for a, b in k: nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
        out = []; left = set(nb)
        while left:
            a = min(left); L = [a]; left.discard(a); p = None
            while True:
                n = [x for x in nb[L[-1]] if x in left]
                if not n: break
                L.append(n[0]); left.discard(n[0])
            out.append(L)
        return sorted(out, key=len, reverse=True)
def simulate(c, pin, grow=.06, frames=30, bend=.5, mass=.3, grav=1., stiff=15, body=None, damp=3, gap=.004, rest=None):
    """rest = the shape the cloth was cut to, when it is longer or wider than where it starts"""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    def obj(n, v, q): me = bpy.data.meshes.new(n); me.from_pydata(v.tolist(), [], q.tolist()); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
    b = obj("body", *(body or (P0, Q))); m = b.modifiers.new("col", "COLLISION"); b.collision.thickness_outer = gap; b.collision.cloth_friction = 8
    o = obj("cloth", c.v, c.q); g = o.vertex_groups.new(name="pin"); [g.add([int(i)], float(w), "REPLACE") for i, w in enumerate(pin) if w > 0]
    m = o.modifiers.new("cloth", "CLOTH"); s = m.settings; s.quality = 5; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = 5; s.bending_stiffness = bend; s.shrink_min = -grow; s.vertex_group_mass = "pin"; s.pin_stiffness = 1; s.effector_weights.gravity = grav; s.air_damping = damp
    if rest is not None: o.shape_key_add(name="Basis"); r = o.shape_key_add(name="rest"); r.data.foreach_set("co", rest.ravel()); s.rest_shape_key = r
    k = m.collision_settings; k.distance_min = gap; k.collision_quality = 2; k.use_self_collision = True; k.self_distance_min = .004; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); a = np.empty(len(e.vertices) * 3); e.vertices.foreach_get("co", a); c.v = a.reshape(-1, 3); return c
def even(c, loop, z, top, k=1.):
    """brings a hem that rode up back to one height; the folds above it follow"""
    L = c.v[loop]; m = L.mean(0); a = np.arctan2(L[:, 1] - m[1], L[:, 0] - m[0]); o = np.argsort(a); a, h = a[o], L[o, 2]; b = np.arctan2(c.v[:, 1] - m[1], c.v[:, 0] - m[0]); h = np.interp(b, np.r_[a - 2 * np.pi, a, a + 2 * np.pi], np.tile(h, 3))
    t = np.clip((c.v[:, 2] - h) / (top - h), 0, 1); return np.where(c.v[:, 2] < top, z + t * (top - z), c.v[:, 2]) * k + c.v[:, 2] * (1 - k)
NC = np.array([0, .042]); OVAL = (.074, .078, .062)
def neckr(P, rx, rf, rb): d = P[:, :2] - NC; a = np.arctan2(d[:, 0], -d[:, 1]); k = np.where(np.cos(a) > 0, rf, rb); return np.hypot(d[:, 0], d[:, 1]) / (1 / np.sqrt((np.sin(a) / rx) ** 2 + (np.cos(a) / k) ** 2)), d
def crew(c, size):
    """cuts the neck opening clean: its edge lands on an oval and keeps to the shoulders"""
    L = np.array(c.rim(lambda p: (np.abs(p[:, 0]) < .13) & (p[:, 2] > 1.19))[0]); k, d = neckr(c.v[L], *size); c.v[L, :2] = NC + d / k[:, None]
    for _ in range(12): c.v[L, 2] = .25 * np.roll(c.v[L, 2], 1) + .5 * c.v[L, 2] + .25 * np.roll(c.v[L, 2], -1)
    w = fall(np.linalg.norm(c.v[:, None] - c.v[L][None], axis=2).min(1), .01, .05); w[L] = 0; c.smooth(12, w); return L
def evenarm(c, s, target, start):
    """the same for the end of a sleeve: every point of its edge ends up equally far down the arm"""
    L = c.rim(lambda p: p[:, 0] * s > .19)[0]; D, O = ARMD * [s, 1, 1], SHOULDER * [s, 1, 1]; e1 = unit(np.cross(D, [0, 1, 0])); e2 = np.cross(D, e1); f = lambda P: ((P - O) @ D, np.arctan2((P - O) @ e1, (P - O) @ e2))
    h, a = f(c.v[L]); o = np.argsort(a); a, h = a[o], h[o]; al, b = f(c.v); h = np.interp(b, np.r_[a - 2 * np.pi, a, a + 2 * np.pi], np.tile(h, 3)); t = np.clip((al - start) / np.maximum(h - start, 1e-3), 0, 1.05); m = c.arm & (c.v[:, 0] * s > 0) & (al > start); c.v = c.v + D * (np.where(m, start + t * (target - start) - al, 0))[:, None]; return c
def straight(c, k=.97, ref=1.08):
    """lets the body of a top fall straight down from the chest instead of following the waist"""
    m = ~c.arm & (c.v[:, 2] < ref + .03); o = np.array([0, .025]); d = c.v[:, :2] - o; a, r = np.arctan2(d[:, 0], -d[:, 1]), np.hypot(d[:, 0], d[:, 1]); b = ~c.arm & (np.abs(c.v[:, 2] - ref) < .02); B = a[b]; q = np.linspace(-np.pi, np.pi, 49)
    R = np.array([np.max(r[b][np.abs(np.angle(np.exp(1j * (B - t)))) < .20], initial=0) for t in q]); R = np.convolve(np.r_[R[-3:-1], R, R[1:3]], np.ones(5) / 5, "valid"); want = np.interp(a, q, R) * k; nr = np.where(m, np.maximum(r, want * ss(ref + .03, ref - .04, c.v[:, 2]) + r * (1 - ss(ref + .03, ref - .04, c.v[:, 2]))), r)
    c.v[:, :2] = o + d * (nr / np.maximum(r, 1e-6))[:, None]; return c
def topbody(off_arm, off_trunk, sleeve, hem, neck=1.300, puff=.0, smooth=14, oval=None, fall_=.96):
    """the shared start of all tops: sleeve = metres down the arm, oval = the neck opening"""
    k = inset(6, 256, 258, 259, 260, 262, 263); al = along(P0); k &= (ZB < neck) & ~(TRUNK & (ZB < hem)) & ~(ARM & (al > sleeve)); off = np.where(ARM, off_arm, off_trunk) + puff * np.exp(-((ZB - hem - .05) / .10) ** 2) * TRUNK; off = np.where(ZB > 1.215, off * (1 - .75 * ss(1.215, 1.29, ZB)), off)
    if oval: k &= (ZB < 1.30) & ~((ZB > 1.18) & (neckr(P0, *oval)[0] < 1.02) & TRUNK)
    c = Cloth(k, off).smooth(smooth).refine(); straight(c, fall_).smooth(6, ~c.arm * fall(c.v[:, 2], 1.08, 1.13)); oval and crew(c, oval); al = along(c.v); far = c.arm & (np.abs(c.v[:, 0]) > .20); neckw = ss(1.245, 1.275, c.v[:, 2]) if not oval else fall(neckr(c.v, *oval)[0], 1.0, 1.35) * (c.v[:, 2] > 1.17); return c, al, far, neckw
def hoodie(hem=.800, grow=.06, bend=1.6, name="hoodie", neck=1.300, oa=.020, ot=.022, puff=.010, sleeve=.385, grav=.8, oval=None):
    c, al, far, nw = topbody(oa, ot, sleeve, hem, neck, puff, oval=oval); wp = ss(sleeve - .034, sleeve - .012, al) * far; hm = (1 - ss(hem + .004, hem + .022, c.v[:, 2])) * ~c.arm; pin = np.maximum.reduce([nw, wp, hm])
    sg = np.sign(c.v[:, 0])[:, None] * [1, 0, 0] + [0, 1, 1]; A = c.v * sg; ct = SHOULDER + along(c.v)[:, None] * ARMD; A = np.where(far[:, None], A + (ct - A) * (.20 * ss(sleeve - .06, sleeve - .01, al))[:, None], A); c.v = A * sg       # the ribs pull the wrists and the hem in
    q = (1 - ss(hem, hem + .05, c.v[:, 2])) * ~c.arm; c.v[:, 0] *= 1 - .06 * q; c.v[:, 1] *= 1 - .06 * q; simulate(c, pin, grow, 30, bend, grav=grav); c.smooth(2, 1 - nw * .5); crew(c, oval) if oval else c.smooth(40, ss(1.225, 1.25, c.v[:, 2])); L = c.rim(lambda p: (np.abs(p[:, 0]) < .2) & (p[:, 2] < 1.0))[0]; m = (c.v[:, 2] < .99) & ~c.arm; c.v[:, 2] = np.where(m, even(c, L, hem - .004, .99), c.v[:, 2]); [evenarm(c, s, sleeve, sleeve - .10) for s in (1, -1)]; return c
def sweater(): return hoodie(hem=.785, grow=.09, bend=1.4, neck=1.30, oa=.019, ot=.021, puff=.012, sleeve=.388, oval=(.072, .072, .060))
def longtee(): return hoodie(hem=.775, grow=.07, bend=.35, neck=1.30, oa=.0125, ot=.0145, puff=.010, sleeve=.392, grav=.6, oval=OVAL)
def legs(c, r0, r1, top=.60, flat=.0):
    """rounds the legs of a garment: r0 = radius under the knee, r1 = at the hem"""
    sg, z = np.sign(c.v[:, 0]), c.v[:, 2]; low = 1 - ss(.34, top, z); hs = np.linspace(.05, .6, 16); ce = np.array([[(np.abs(P0[:, 0]))[(np.abs(ZB - h) < .03) & (P0[:, 0] > 0) & TRUNK].mean(), P0[(np.abs(ZB - h) < .03) & (P0[:, 0] > 0) & TRUNK][:, 1].mean()] for h in np.maximum(hs, .12)]); cx, cy = np.interp(z, hs, ce[:, 0]), np.interp(z, hs, ce[:, 1])
    A = np.c_[np.abs(c.v[:, 0]) - cx, c.v[:, 1] - cy]; r = np.linalg.norm(A, axis=1) + 1e-6; want = np.interp(z, [.05, .30], [r1, r0]); A *= ((r + (np.maximum(r, want) * .35 + want * .65 - r) * low) / r)[:, None]; c.v[:, 0] = np.where(low > 0, sg * (A[:, 0] + cx), c.v[:, 0]); c.v[:, 1] = np.where(low > 0, A[:, 1] + cy, c.v[:, 1]); return c
def trousers(off, r0, r1, bottom, grow, bend, name, grav=.8, pinhem=.25, smooth=2, stiff=25, waist=.80, calm=0, more=0.):
    """more = how much longer the legs are cut than they reach: that part gathers above the cuffs"""
    k = inset(256, 257, 258, 288, 259) & (ZB < waist + .06) & (ZB > max(bottom - .02, .055)); o = off - .5 * off * ss(.66, .74, ZB); c = Cloth(k, o).smooth(10, .9); c.v[:, 2] -= .022 * (1 - ss(.06, .4, c.v[:, 2])) * (bottom < .11); legs(c, r0, r1); c.refine(); z = c.v[:, 2]
    if more:
        for s in (1, -1): L = c.rim(lambda p: (p[:, 2] < .6) & (p[:, 0] * s > 0))[0]; m = (c.v[:, 0] * s > 0) & (c.v[:, 2] < .5); c.v[:, 2] = np.where(m, even(c, L, bottom, .5), c.v[:, 2])
        z = c.v[:, 2]
    rest = np.c_[c.v[:, :2], z - more * (1 - ss(bottom, bottom + .30, z))] if more else None
    pin = np.maximum(ss(.72, .76, z), (1 - ss(bottom + .006, bottom + .025, z)) * pinhem); simulate(c, pin, grow, 24 if not more else 34, bend, grav=grav, stiff=stiff, rest=rest); c.smooth(smooth)
    if calm: c.smooth(calm, 1 - ss(.30, .42, c.v[:, 2]) * .8)
    for s in (1, -1): L = c.rim(lambda p: (p[:, 2] < .6) & (p[:, 0] * s > 0))[0]; m = (c.v[:, 0] * s > 0) & (c.v[:, 2] < .5); c.v[:, 2] = np.where(m, even(c, L, bottom, .5), c.v[:, 2])
    return c
def skirt(hem, slope, n=168, rows=34, bend=.6, grow=0., frames=46):
    """a cone from the waist that falls down over the legs; the wider it is cut, the more folds"""
    from clothes import waistr, AXIS
    a = 2 * np.pi * np.arange(n) / n; z0 = .866; zt = np.r_[np.linspace(z0, .790, 7)[:-1], np.zeros(rows)]; R = np.array([waistr(a, np.full(n, z)) for z in zt[:6]]); hip = .790; L = hip - hem; t = np.linspace(0, 1, rows); top = waistr(a, np.full(n, hip)); d = np.c_[np.sin(a), -np.cos(a)]; P = [np.c_[AXIS + d * r[:, None], np.full(n, z)] for r, z in zip(R, zt)]
    run, r, z = 0, top.copy(), hip
    for q in t:
        P.append(np.c_[AXIS + d * r[:, None], np.full(n, z)]); k = slope * ss(0, .25, q + .02); step = L / (rows - 1); r = r + step * np.sin(k) * (1 + .10 * np.cos(2 * a)); z = z - step * np.cos(k)
    P = np.array(P); m = len(P); i, j = (x.ravel() for x in np.meshgrid(np.arange(m - 1), np.arange(n), indexing="ij")); f = lambda i, j: i * n + j % n; c = Cloth.__new__(Cloth); c.v = P.reshape(-1, 3); c.q = np.c_[f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]; c.arm = np.zeros(len(c.v), bool); c.src = None
    rng = np.random.default_rng(3); c.v[7 * n:] += np.c_[rng.normal(0, .0006, (len(c.v) - 7 * n, 3))]; row = np.repeat(np.arange(m), n); pin = np.where(row < 7, 1., 0.); simulate(c, pin, grow, frames, bend, mass=.25, grav=1., stiff=18, damp=4); c.smooth(3, np.where(row > 6, 1., 0.)); X = c.v.reshape(m, n, 3); low = X[-1, :, 2]; g = np.clip((X[..., 2] - low) / (hip - low), 0, 1); X[..., 2] = np.where(np.arange(m)[:, None] > 6, hem + .35 * (low - low.mean()) * (1 - g) + g * (hip - hem), X[..., 2]); c.v = X.reshape(-1, 3); return c
def jog(): return trousers(.018, .068, .050, .128, .045, .9, "jog", pinhem=1., calm=2, more=.050)
def short(): return skirt(.470, .62, rows=26)
def maxi(): return skirt(.105, .20, rows=46, frames=50)
ALL = dict(hoodie=hoodie, sweater=sweater, longtee=longtee, jog=jog, short=short, maxi=maxi)
def load(n):
    z = np.load(os.path.join(CACHE, n + ".npz")); return z["v"].astype(float), z["q"].astype(int), z["arm"].astype(bool)
def fitted(c, loop, Q, reach=.020):
    """moves an edge to the places Q, and the cloth beside it goes along"""
    P = c.v[loop]; d, i = cKDTree(P).query(c.v, k=4); w = 1 / (d + 1e-5) ** 2; w /= w.sum(1)[:, None]; c.v = c.v + ((Q - P)[i] * w[..., None]).sum(1) * fall(d[:, 0], 0, reach)[:, None]; return c
def evened(c, loop, it=8, reach=.020):
    """a hem is stiff with its seams: its edge runs in one calm line, and the cloth just above goes along"""
    Q = c.v[loop]
    for _ in range(it): Q = .25 * np.roll(Q, 1, 0) + .5 * Q + .25 * np.roll(Q, -1, 0)
    return fitted(c, loop, Q, reach)
def unfolded(n): z = np.load(os.path.join(CACHE, n + ".npz")); return z["flat"].astype(float) if "flat" in z else None      # where each point lay before the cloth fell (tailor.py)
if __name__ == "__main__":
    os.makedirs(CACHE, exist_ok=True)
    for n in sys.argv[1:] or ALL: c = ALL[n](); np.savez_compressed(os.path.join(CACHE, n + ".npz"), v=c.v.astype(np.float32), q=c.q.astype(np.uint16), arm=c.arm); print(n, len(c.v), len(c.q), c.v.min(0).round(3), c.v.max(0).round(3), flush=True)
