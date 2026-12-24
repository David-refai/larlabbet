import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plib import *

PROP = os.environ['PROP']; OUT = os.environ.get('OUTDIR', '/tmp/bl/out')
EL = 32
reset(); lights()
R = 480

def stand(objs, tilt=18, roll=0, yaw=0):
    """objects built facing +Z: stand them up facing the camera, tilted back by `tilt` deg"""
    e = parent_all(objs)
    e.rotation_euler = (math.radians(90-tilt), math.radians(roll), math.radians(yaw))
    return e

# ------------------------------------------------------------------ trophy
def trophy():
    g = gold()
    prof = [(0, 0.20), (0.56, 0.20), (0.58, 0.30), (0.40, 0.36), (0.18, 0.46), (0.13, 0.62), (0.13, 0.74),
            (0.24, 0.80), (0.24, 0.88), (0.15, 0.94), (0.24, 1.04), (0.55, 1.22), (0.78, 1.55), (0.88, 1.95),
            (0.92, 2.10), (0.84, 2.14), (0.76, 1.98), (0.62, 1.70), (0, 1.62)]
    cup = lathe('cup', prof, n=128, smooth=3); setm(cup, g)
    hs = []
    for s in (1, -1):
        h = tube('h', [(s*0.80, 0, 1.92), (s*1.22, 0, 1.92), (s*1.30, 0, 1.58), (s*1.02, 0, 1.30), (s*0.66, 0, 1.30)], 0.085)
        setm(h, g); hs.append(h)
    st = shape('star', [fillet(star_pts(0.30, 0.15), 0.035, 6)], extrude=0.03, bevel=0.035, bres=5)
    st.rotation_euler = (math.radians(90+14), 0, 0); st.location = (0, -0.735, 1.48)
    setm(st, glossy('starl', '#fff1a8', rough=0.25, coat=0.6))
    wood = mat('wood', '#a8673a', rough=0.45, spec=0.4, coat=0.35)
    b1 = rbox('b1', (1.55, 1.55, 0.34), 0.10, loc=(0, 0, -0.10)); setm(b1, wood)
    b2 = rbox('b2', (1.25, 1.25, 0.18), 0.07, loc=(0, 0, 0.14)); setm(b2, mat('wood2', '#bf7b48', rough=0.45, coat=0.35))
    pl = rbox('plate', (0.60, 0.04, 0.16), 0.02, loc=(0, -0.79, -0.10)); setm(pl, gold('plate', '#ffd56a'))
    parent_all([cup, st, b1, b2, pl] + hs).rotation_euler = (0, 0, math.radians(0))

# ------------------------------------------------------------------ lock
def lock():
    g = gold('lg', '#ffcf4a', metal=0.6, rough=0.28)
    body = rbox('body', (1.5, 0.72, 1.22), 0.26, seg=10, loc=(0, 0, 0.61)); setm(body, g)
    pts = [(-0.46, 0, 1.0), (-0.46, 0, 1.45)]
    for i in range(1, 12):
        a = math.pi - math.pi*i/12
        pts.append((0.46*math.cos(a), 0, 1.55+0.46*math.sin(a)))
    pts += [(0.46, 0, 1.45), (0.46, 0, 1.0)]
    sh = tube('shackle', pts, 0.13, res=12); setm(sh, mat('silver', '#d3d9e6', rough=0.22, spec=0.6, metal=0.75, coat=0.3))
    c = (0, 0.10); r = 0.15; lp = [(0.075, -0.28)]
    a0 = math.atan2(-0.075, 0) if False else math.radians(-60)
    for i in range(0, 41):
        a = math.radians(-60)+math.radians(300)*i/40
        lp.append((c[0]+r*math.cos(a), c[1]+r*math.sin(a)))
    lp.append((-0.075, -0.28))
    kh = shape('key', [fillet(lp, 0.03, 4)], extrude=0.03, bevel=0.02, bres=4)
    kh.rotation_euler = (math.radians(90), 0, 0); kh.location = (0, -0.375, 0.58)
    setm(kh, mat('dark', '#3b3050', rough=0.4, spec=0.3))
    ring = shape('ring', [circle_pts(0.30, 0, 0.03, 64), list(reversed(circle_pts(0.22, 0, 0.03, 64)))], extrude=0.01, bevel=0.03)
    ring.rotation_euler = (math.radians(90), 0, 0); ring.location = (0, -0.36, 0.58)
    setm(ring, gold('ringg', '#ffe08a', metal=0.6))

# ------------------------------------------------------------------ star
def star(col, rough=0.25, metal=0.0, coat=0.7):
    st = shape('star', [fillet(star_pts(1.0, 0.52), 0.13, 8)], extrude=0.13, bevel=0.15, bres=8)
    setm(st, mat('st', col, rough=rough, spec=0.55, metal=metal, coat=coat))
    stand([st], tilt=22, roll=-8, yaw=-8)

# ------------------------------------------------------------------ glyphs
GCOL = {'1': '#ff8f8f', '2': '#6fe0b0', '3': '#b49cff', 'plus': '#6fe0b0', 'minus': '#7fb6ff', 'eq': '#b49cff', 'div': '#ff8f8f'}
def glyph(k):
    col = GCOL[k]
    if k in '123':
        o = text('g', k, size=2.0, extrude=0.16, bevel=0.11, bres=8, offset=-0.095)
        rm = o.modifiers.new('rm', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.012; rm.use_smooth_shade = True
        sm = o.modifiers.new('sm', 'SMOOTH'); sm.factor = 0.8; sm.iterations = 14
        objs = [o]
    else:
        L, W = 1.5, 0.5
        if k == 'plus':
            a, b = L/2, W/2
            p = [(-b, -a), (b, -a), (b, -b), (a, -b), (a, b), (b, b), (b, a), (-b, a), (-b, b), (-a, b), (-a, -b), (-b, -b)]
            loops = [fillet(p, 0.12, 8)]
        elif k == 'minus':
            loops = [rrect(L, W, 0.2)]
        elif k == 'eq':
            loops = [rrect(L, 0.44, 0.18, cy=0.36), rrect(L, 0.44, 0.18, cy=-0.36)]
        else:
            loops = [rrect(L, 0.42, 0.18), circle_pts(0.24, 0, 0.66), circle_pts(0.24, 0, -0.66)]
        o = shape('g', loops, extrude=0.20, bevel=0.10, bres=6)
        objs = [o]
    setm(o, mat('gm', col, rough=0.28, spec=0.5, coat=0.6))
    random.seed(sum(map(ord,k))*7+3)
    stand(objs, tilt=20+random.uniform(-5, 5), roll=random.uniform(-12, 12), yaw=random.uniform(-14, 14))

# ------------------------------------------------------------------ balloon
def balloon():
    prof = [(0.0, 0.02), (0.30, 0.0), (0.42, 0.22), (0.78, 0.80), (1.06, 1.45), (1.12, 1.95), (0.98, 2.45), (0.60, 2.80), (0, 2.90)]
    G = 12
    env = lathe('env', prof, n=192, smooth=3, rfun=lambda a, z: 0.965+0.035*abs(math.sin(G*a/2)) if z > 0.1 else 1)
    m = mat('env', '#ffffff', rough=0.4, spec=0.35, coat=0.3); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    at = nt.nodes.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; nt.links.new(sp.outputs[1], at.inputs[0]); nt.links.new(sp.outputs[0], at.inputs[1])
    mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = G/(2*math.pi); nt.links.new(at.outputs[0], mu.inputs[0])
    fl = nt.nodes.new('ShaderNodeMath'); fl.operation = 'FLOOR'; nt.links.new(mu.outputs[0], fl.inputs[0])
    md = nt.nodes.new('ShaderNodeMath'); md.operation = 'FLOORED_MODULO'; md.inputs[1].default_value = 2; nt.links.new(fl.outputs[0], md.inputs[0])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
    nt.links.new(md.outputs[0], mx.inputs['Factor'])
    mx.inputs[6].default_value = hexc('#ffc8aa'); mx.inputs[7].default_value = hexc('#fff4ea')
    nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    setm(env, m)
    sk = lathe('skirt', [(0.30, -0.12), (0.33, -0.10), (0.34, 0.06), (0.31, 0.08)], n=96, smooth=1); setm(sk, mat('sk', '#f39b7f', rough=0.4, coat=0.3))
    wick = mat('wick', '#c98a57', rough=0.6, spec=0.3)
    bk = lathe('basket', [(0, -1.25), (0.26, -1.25), (0.30, -1.20), (0.33, -0.88), (0, -0.88)], n=96, smooth=2); setm(bk, wick)
    rim = lathe('rim', [(0.30, -0.92), (0.37, -0.90), (0.38, -0.84), (0.30, -0.82)], n=96, smooth=2); setm(rim, mat('rim', '#a8693e', rough=0.6))
    rope = mat('rope', '#9b6a4a', rough=0.7)
    for i in range(4):
        a = math.radians(45+90*i)
        t = tube('rope', [(0.30*math.cos(a), 0.30*math.sin(a), -0.10), (0.33*math.cos(a), 0.33*math.sin(a), -0.86)], 0.022, caps=True)
        setm(t, rope)
    for o in list(C.scene.objects):
        if o.type == 'MESH': o.rotation_euler[2] = math.radians(8)

# ------------------------------------------------------------------ cap
def cap():
    dark = mat('dark', '#2e3042', rough=0.38, spec=0.45, coat=0.4)
    board = rbox('board', (2.2, 2.2, 0.12), 0.05, seg=6, loc=(0, 0, 0.62)); setm(board, dark)
    board.rotation_euler[2] = math.radians(45)
    sk = lathe('skull', [(0, 0.0), (0.66, 0.0), (0.70, 0.05), (0.72, 0.35), (0.70, 0.58), (0, 0.58)], n=96, smooth=2)
    setm(sk, mat('dark2', '#25273a', rough=0.4, spec=0.4, coat=0.3))
    g = gold('tg', '#ffc53a', metal=0.6)
    bt = sphere('btn', 0.11, (0, 0, 0.69)); bt.scale = (1, 1, 0.55); setm(bt, g)
    e = 1.55
    cord = tube('cord', [(0, 0, 0.71), (0.7, 0, 0.705), (1.40, 0, 0.70), (e+0.03, 0, 0.62), (e+0.05, 0, 0.35), (e+0.05, 0, 0.12)], 0.035)
    setm(cord, g)
    kn = sphere('knot', 0.075, (e+0.05, 0, 0.10)); setm(kn, g)
    ts = lathe('tassel', [(0, 0.08), (0.07, 0.07), (0.09, 0.0), (0.13, -0.32), (0.14, -0.42), (0, -0.44)], n=64, smooth=2,
               rfun=lambda a, z: 1+0.06*math.sin(14*a) if z < 0.0 else 1)
    ts.location = (e+0.05, 0, 0.0); setm(ts, g)

# ------------------------------------------------------------------ stone
def stone():
    bpy.ops.mesh.primitive_cube_add(size=2); s = C.object; s.scale = (0.72, 0.58, 0.17)
    bpy.ops.object.transform_apply(scale=True)
    bv = s.modifiers.new('b', 'BEVEL'); bv.width = 0.16; bv.segments = 8; bv.limit_method = 'NONE'; smooth_all(s)
    m, mp = ramp_mat('slab', [(0.0, '#c3c9de'), (0.55, '#d6dbea'), (0.85, '#eceef7'), (1.0, '#f7f8fc')], coat=0.4, rough=0.35)
    setm(s, m)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1); r = C.object
    random.seed(11)
    for v in r.data.vertices:
        x, y, z = v.co
        if z > 0: z *= 0.08
        t = max(0, -z); k = 1-0.6*t**1.3
        j = lambda: random.uniform(-0.035, 0.035)
        v.co.x = x*0.64*k+j(); v.co.y = y*0.50*k+j(); v.co.z = z*0.85+j()-0.10
    smooth_all(r)
    rm, rmp = ramp_mat('rock', [(0.0, '#b98a6a'), (0.5, '#d4a987'), (1.0, '#e7c7aa')], coord='object', rough=0.8)
    rmp.inputs['From Min'].default_value = -0.95; rmp.inputs['From Max'].default_value = -0.05
    setm(r, rm)
    parent_all([s, r]).rotation_euler[2] = math.radians(35)

# ------------------------------------------------------------------ medal
def lighten(h, f=0.35):
    h=h.lstrip('#'); c=[int(h[i:i+2],16) for i in (0,2,4)]
    return '#'+''.join('%02x'%int(v+(255-v)*f) for v in c)
MED = {'bronze': ('#d98c55', '#6fd29b', '#b6f0cf'), 'silver': ('#d7dde8', '#ff8f8f', '#ffd0d0'), 'gold': ('#ffc53a', '#7fb6ff', '#cfe3ff')}
def medal(k):
    mc, rc, rl = MED[k]
    metal = mat('met', mc, rough=0.25, spec=0.6, metal=0.75, coat=0.35)
    disc = lathe('disc', [(0, -0.10), (0.92, -0.10), (1.0, -0.02), (1.0, 0.12), (0.93, 0.18), (0.84, 0.16), (0.80, 0.08), (0, 0.08)], n=128, smooth=2)
    setm(disc, metal)
    st = shape('star', [fillet(star_pts(0.56, 0.28), 0.05, 6)], extrude=0.04, bevel=0.05, bres=5); st.location = (0, -0.02, 0.10)
    setm(st, mat('met2', lighten(mc), rough=0.22, spec=0.6, metal=0.5, coat=0.5))
    loop = tube('loop', [(0.16*math.cos(a), 1.0+0.16*math.sin(a)+0.02, 0) for a in [math.radians(-30+240*i/12) for i in range(13)]], 0.05)
    loop = None
    objs = [disc, st]
    rm = mat('rib', rc, rough=0.45, spec=0.35, coat=0.3); rl_m = mat('ribl', rl, rough=0.45, coat=0.3)
    for s in (1, -1):
        p = [(-0.24, 0), (0.24, 0), (0.24, 1.05), (0, 0.88), (-0.24, 1.05)]
        rb = shape('rib', [fillet(p, 0.03, 3)], extrude=0.02, bevel=0.015, bres=3); setm(rb, rm)
        sp = shape('ribs', [rrect(0.10, 0.80, 0.04, cy=0.42)], extrude=0.02, bevel=0.01, bres=2); setm(sp, rl_m)
        sp.location = (0, 0, 0.03)
        e = parent_all([rb, sp], 'r'); e.location = (s*0.18, 0.62, -0.16 - (0.05 if s > 0 else 0)); e.rotation_euler = (0, 0, math.radians(-s*22))
        objs.append(e)
    stand(objs, tilt=24, roll=0, yaw=-6)

if PROP == 'trophy': trophy()
elif PROP == 'lock': lock()
elif PROP == 'star': star('#ffd23f', rough=0.22)
elif PROP == 'star-off': star('#dfe3ee', rough=0.3, coat=0.5)
elif PROP.startswith('glyph-'): glyph(PROP[6:])
elif PROP == 'balloon': balloon()
elif PROP == 'cap': cap()
elif PROP == 'stone': stone()
elif PROP.startswith('medal-'): medal(PROP[6:])
frame(R, 0.80, EL)
render(f'{OUT}/{PROP}.png')
