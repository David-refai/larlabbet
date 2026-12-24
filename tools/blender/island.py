import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
import bpy,math,random,json
from bpy_extras.object_utils import world_to_camera_view
kind=os.environ.get('KIND','done'); out=os.environ['OUT']
# top plate, slab top, slab side
C={'done':('#d6f7e4','#bdf0d3','#6fcf9c'),'now':('#dadfff','#c3c9ff','#7d86ec'),
   'todo':('#ffffff','#f3f4f9','#cfd4e2'),'exam':('#ffffff','#f5f3ef','#d6d2cc'),'perch':('#ffffff','#f3f4f9','#cfd4e2')}[kind]
perch=kind=='perch'
reset()
sc=bpy.context.scene; sc.cycles.samples=int(os.environ.get('SAMPLES','64'))
w=sc.world.node_tree.nodes['Background']; w.inputs[0].default_value=hexc('#d9d4f2'); w.inputs[1].default_value=0.75
s=bpy.data.lights.new('key','SUN'); s.energy=3.4; s.angle=math.radians(35); s.color=hexc('#fff0de')[:3]
o=bpy.data.objects.new('key',s); bpy.context.collection.objects.link(o); o.rotation_euler=(math.radians(38),math.radians(-22),math.radians(-35))
f=bpy.data.lights.new('rim','SUN'); f.energy=1.0; f.angle=math.radians(50); f.color=hexc('#ffd9c4')[:3]
o=bpy.data.objects.new('rim',f); bpy.context.collection.objects.link(o); o.rotation_euler=(math.radians(110),0,math.radians(160))
def rsq(half,th,z,bev,col,rough=0.35,coat=0.3):
    bpy.ops.mesh.primitive_cube_add(size=2); b=bpy.context.object; b.scale=(half,half,th/2); b.rotation_euler=(0,0,math.radians(45)); b.location=(0,0,z)
    bpy.ops.object.transform_apply(scale=True,rotation=True)
    m=b.modifiers.new('b','BEVEL'); m.width=bev; m.segments=10; m.limit_method='NONE'
    shade_smooth(b); b.data.materials.append(col); return b
def side_mat(name,top,side):
    m,mp=ramp_mat(name,[(0.0,side),(0.62,side),(0.85,top),(1.0,top)],coat=0.35,rough=0.32)
    mp.inputs['From Min'].default_value=-1; mp.inputs['From Max'].default_value=1; return m
H=1.32 if not perch else 0.62
# thick slab with coloured side, then a lighter raised plate with a soft rim
rsq(H,0.46,0,0.22,side_mat('slab',C[1],C[2]))
rsq(H*0.86,0.10,0.25,0.08,side_mat('plate',C[0],C[1]))
# rock: wide, shallow, rounded, gently faceted
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1); r=bpy.context.object
random.seed(11 if not perch else 5)
for v in r.data.vertices:
    x,y,z=v.co
    z=min(z,0)
    a=math.atan2(y,x); sq=(1/max(abs(math.cos(a)),abs(math.sin(a))))**0.85
    t=-z; k=(1-0.42*t**1.8)*sq
    j=lambda: random.uniform(-0.07,0.07)
    sx=H*0.97
    zz=z*(H*1.05)
    if zz<-H*0.85: zz=-H*0.85+(zz+H*0.85)*0.3
    v.co.x=x*sx*k+j(); v.co.y=y*sx*k+j(); v.co.z=zz+j()-0.16
r.rotation_euler=(0,0,math.radians(45)); bpy.ops.object.transform_apply(rotation=True)
sub=r.modifiers.new('s','SUBSURF'); sub.levels=1; sub.render_levels=1
for pl in r.data.polygons: pl.use_smooth=False
rm,rmp=ramp_mat('rock',[(0.0,'#b98466'),(0.4,'#d3a27f'),(0.78,'#e8c09f'),(1.0,'#f2d3b8')],coord='object',rough=0.85)
rmp.inputs['From Min'].default_value=-(H*0.9+0.2); rmp.inputs['From Max'].default_value=-0.1
r.data.materials.append(rm)
# big soft cream clouds the island sinks into
if not perch:
    cm=bpy.data.materials.new('cloud'); cm.use_nodes=True; nt=cm.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=hexc('#fff1ea'); b.inputs['Roughness'].default_value=1.0
    try: b.inputs['Specular IOR Level'].default_value=0.05
    except: pass
    b.inputs['Subsurface Weight'].default_value=0.6; b.inputs['Subsurface Radius'].default_value=(0.9,0.6,0.8); b.inputs['Subsurface Scale'].default_value=0.25
    try: b.inputs['Subsurface Color'].default_value=hexc('#f6cfc8')
    except: pass
    random.seed({'done':1,'now':2,'todo':3,'exam':4}[kind])
    def puff(x,y,z,rad):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=rad,location=(x,y,z)); p=bpy.context.object; p.scale=(1,1,0.88); shade_smooth(p); p.data.materials.append(cm)
    side={'done':1,'now':1,'todo':-1,'exam':-1}[kind]
    # a main bank on one side, at the front, hugging the rock
    cx=side*1.15
    for i,(dx,dy,dz,rad) in enumerate([(-0.6,-0.9,-0.62,0.40),(-0.05,-1.05,-0.5,0.56),(0.5,-0.85,-0.55,0.5),(0.95,-0.6,-0.72,0.38),(0.2,-1.2,-0.95,0.42),(-0.35,-0.7,-0.95,0.36),(0.7,-1.0,-1.0,0.34)]):
        puff(cx+side*dx+random.uniform(-.04,.04),dy,dz,rad)
    # a smaller puff low on the other side
    for dx,dz,rad in [(0,-0.95,0.32),(0.32,-1.05,0.26),(-0.25,-1.1,0.26)]:
        puff(-side*(0.95+dx),-0.75,dz,rad)
cam(5.2 if not perch else 2.6,(1040,900),el=28,z=-0.5 if not perch else -0.25)
render(out)
cam_o=sc.camera; p=world_to_camera_view(sc,cam_o,Vector((0,0,0.3)))
json.dump({'x':p.x,'y':1-p.y},open(out+'.json','w'))
