import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import bpy, bmesh
from mathutils import Vector, Matrix

C = bpy.context

def link(o):
    C.collection.objects.link(o); return o

def smooth_all(o):
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True

# ---------- 2D outlines ----------
def fillet(pts, r, n=8):
    """round every corner of a closed 2D polygon with radius r (r may be list)"""
    out = []
    N = len(pts)
    for i in range(N):
        P = Vector(pts[i]); A = Vector(pts[i-1]); B = Vector(pts[(i+1) % N])
        rr = r[i] if isinstance(r, (list, tuple)) else r
        u = (A-P); v = (B-P); la, lb = u.length, v.length; u.normalize(); v.normalize()
        ang = u.angle(v)
        if rr <= 0 or ang > math.pi-1e-3:
            out.append(P); continue
        t = rr/math.tan(ang/2)
        t = min(t, la*0.48, lb*0.48); rr = t*math.tan(ang/2)
        bis = (u+v).normalized()
        c = P + bis*(rr/math.sin(ang/2))
        p1 = P+u*t; p2 = P+v*t
        a1 = math.atan2(p1.y-c.y, p1.x-c.x); a2 = math.atan2(p2.y-c.y, p2.x-c.x)
        d = a2-a1
        while d > math.pi: d -= 2*math.pi
        while d < -math.pi: d += 2*math.pi
        for k in range(n+1):
            a = a1+d*k/n
            out.append(Vector((c.x+rr*math.cos(a), c.y+rr*math.sin(a))))
    return [(p.x, p.y) for p in out]

def star_pts(ro=1.0, ri=0.5, n=5, rot=90):
    pts = []
    for i in range(2*n):
        a = math.radians(rot)+i*math.pi/n
        r = ro if i % 2 == 0 else ri
        pts.append((r*math.cos(a), r*math.sin(a)))
    return pts

def circle_pts(r, cx=0, cy=0, n=48):
    return [(cx+r*math.cos(2*math.pi*i/n), cy+r*math.sin(2*math.pi*i/n)) for i in range(n)]

def rrect(w, h, r, cx=0, cy=0):
    p = [(cx-w/2, cy-h/2), (cx+w/2, cy-h/2), (cx+w/2, cy+h/2), (cx-w/2, cy+h/2)]
    return fillet(p, r, 10)

def shape(name, loops, extrude=0.15, bevel=0.1, bres=6, offset=0.0):
    """extruded + round-bevelled 2D shape lying in XY, thickness along Z. returns mesh object"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = extrude; cu.bevel_depth = bevel; cu.bevel_resolution = bres; cu.offset = offset
    for lp in loops:
        sp = cu.splines.new('POLY'); sp.points.add(len(lp)-1)
        for i, (x, y) in enumerate(lp): sp.points[i].co = (x, y, 0, 1)
        sp.use_cyclic_u = True
    o = link(bpy.data.objects.new(name, cu))
    return to_mesh(o)

def to_mesh(o):
    for ob in C.view_layer.objects: ob.select_set(False)
    C.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = C.view_layer.objects.active
    smooth_all(o)
    return o

def text(name, body, font='/usr/share/fonts/opentype/inter/Inter-Black.otf', size=1.5, extrude=0.18, bevel=0.08, bres=6, offset=0.0):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = body
    cu.font = bpy.data.fonts.load(font); cu.size = size
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.extrude = extrude; cu.bevel_depth = bevel; cu.bevel_resolution = bres; cu.offset = offset
    o = link(bpy.data.objects.new(name, cu))
    return to_mesh(o)

# ---------- 3D tubes ----------
def tube(name, pts, r, res=16, caps=True):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = r; cu.bevel_resolution = 6; cu.use_fill_caps = caps; cu.resolution_u = res
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for i, p in enumerate(pts):
        bp = sp.bezier_points[i]; bp.co = p; bp.handle_left_type = 'AUTO'; bp.handle_right_type = 'AUTO'
    o = link(bpy.data.objects.new(name, cu))
    return to_mesh(o)

# ---------- lathe ----------
def chaikin(pts, it=3, keep=()):
    for _ in range(it):
        new = [pts[0]]
        for i in range(len(pts)-1):
            a, b = pts[i], pts[i+1]
            if i in keep: pass
            new.append((0.75*a[0]+0.25*b[0], 0.75*a[1]+0.25*b[1]))
            new.append((0.25*a[0]+0.75*b[0], 0.25*a[1]+0.75*b[1]))
        new.append(pts[-1]); pts = new
    return pts

def lathe(name, prof, n=96, smooth=3, rfun=None):
    """prof: list of (r,z). r==0 endpoints become poles."""
    prof = chaikin(prof, smooth) if smooth else prof
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    rings = []
    for (r, z) in prof:
        if r < 1e-5:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            ring = []
            for i in range(n):
                a = 2*math.pi*i/n; rr = r*(rfun(a, z) if rfun else 1)
                ring.append(bm.verts.new((rr*math.cos(a), rr*math.sin(a), z)))
            rings.append(ring)
    for k in range(len(rings)-1):
        A, B = rings[k], rings[k+1]
        if len(A) == 1 and len(B) == 1: continue
        if len(A) == 1:
            for i in range(n): bm.faces.new((A[0], B[(i+1) % n], B[i]))
        elif len(B) == 1:
            for i in range(n): bm.faces.new((A[i], A[(i+1) % n], B[0]))
        else:
            for i in range(n): bm.faces.new((A[i], A[(i+1) % n], B[(i+1) % n], B[i]))
    bm.normal_update(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); smooth_all(o)
    return o

def rbox(name, size, bev, seg=8, loc=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = C.object; o.name = name
    o.scale = size; bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'NONE'
    smooth_all(o); return o

def sphere(name, r, loc=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=loc)
    o = C.object; o.name = name; smooth_all(o); return o

def cyl(name, r, h, loc=(0, 0, 0), bev=0.0, verts=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc); o = C.object; o.name = name
    if bev > 0:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 6; b.limit_method = 'ANGLE'
    smooth_all(o)
    try:
        o.data.use_auto_smooth = True; o.data.auto_smooth_angle = math.radians(40)
    except Exception: pass
    return o

def parent_all(objs, name='root'):
    e = bpy.data.objects.new(name, None); link(e)
    for o in objs: o.parent = e
    return e

# ---------- materials ----------
def glossy(name, col, rough=0.28, coat=0.6, spec=0.5):
    return mat(name, col, rough=rough, spec=spec, coat=coat)

def gold(name='gold', col='#ffc53a', rough=0.25, metal=0.8):
    m = mat(name, col, rough=rough, spec=0.6, metal=metal, coat=0.3)
    return m

def setm(o, m):
    o.data.materials.clear(); o.data.materials.append(m)

# ---------- framing ----------
def frame(res=480, fill=0.80, el=32):
    cam(4, (res, res), el=el)
    sc = C.scene; co = sc.camera
    C.view_layer.update()
    dg = C.evaluated_depsgraph_get()
    inv = co.matrix_world.inverted()
    xs, ys = [], []
    for o in sc.objects:
        if o.type not in ('MESH', 'CURVE', 'FONT'): continue
        ev = o.evaluated_get(dg); me = ev.to_mesh()
        mw = ev.matrix_world
        for v in me.vertices:
            p = inv @ (mw @ v.co); xs.append(p.x); ys.append(p.y)
        ev.to_mesh_clear()
    cx = (min(xs)+max(xs))/2; cy = (min(ys)+max(ys))/2
    w = max(xs)-min(xs); h = max(ys)-min(ys)
    co.data.ortho_scale = max(w, h)/fill
    co.location = co.matrix_world @ Vector((cx, cy, 0))
