import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
import bpy,math,random
kind=os.environ.get('KIND','done'); out=os.environ['OUT']
TOP={'done':('#d9f7e6','#a9e8c6','#7fd3a6'),'now':('#dfe3ff','#b4bdfd','#8c95ee'),'todo':('#f4f6fb','#e4e8f2','#c9d0e1'),'exam':('#fbf7ee','#efe6d4','#dccdb2')}[kind]
reset(); lights()
# slab: rounded square turned 45 degrees, thick
bpy.ops.mesh.primitive_cube_add(size=2); s=bpy.context.object; s.scale=(1.35,1.35,0.24); s.rotation_euler=(0,0,math.radians(45)); s.location=(0,0,0)
bpy.ops.object.transform_apply(scale=True,rotation=False)
bv=s.modifiers.new('b','BEVEL'); bv.width=0.30; bv.segments=8; bv.limit_method='NONE'
shade_smooth(s)
m,mp=ramp_mat('slab',[(0.0,TOP[2]),(0.55,TOP[2]),(0.8,TOP[1]),(1.0,TOP[0])],coat=0.4,rough=0.35)
mp.inputs['From Min'].default_value=-1; mp.inputs['From Max'].default_value=1
s.data.materials.append(m)
# rock: a faceted, rounded mass that follows the slab and narrows to a soft bottom
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1); r=bpy.context.object
random.seed(7)
for v in r.data.vertices:
    x,y,z=v.co
    if z>0: z=z*0.08
    t=max(0,-z)
    k=1-0.62*t**1.4
    j=lambda: random.uniform(-0.07,0.07)
    v.co.x=(x*1.5*k)+j(); v.co.y=(y*1.5*k)+j(); v.co.z=z*1.75+j()-0.1
r.rotation_euler=(0,0,math.radians(45))
bpy.ops.object.transform_apply(rotation=True)
for pl in r.data.polygons: pl.use_smooth=True
r.data.use_auto_smooth=True if hasattr(r.data,'use_auto_smooth') else None
try: r.data.auto_smooth_angle=math.radians(28)
except Exception as e: print('as',e)
rm,rmp=ramp_mat('rock',[(0.0,'#b0805f'),(0.4,'#d6ab88'),(0.75,'#efd2b8'),(1.0,'#f7e3d0')],coord='object',rough=0.8)
rmp.inputs['From Min'].default_value=-1.9; rmp.inputs['From Max'].default_value=0.1
r.data.materials.append(rm)
# clouds hugging the base: metaballs
random.seed({'done':1,'now':2,'todo':3,'exam':4}[kind])
puffs=[]
def puff(x,y,z,rad):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=rad,location=(x,y,z)); o=bpy.context.object; o.scale=(1,1,0.85); shade_smooth(o); puffs.append(o)
def bank(cx,cy,cz,w,n,r0):
    for i in range(n):
        t=i/(n-1)-0.5
        puff(cx+t*w+random.uniform(-0.06,0.06),cy+random.uniform(-0.12,0.12),cz+0.22*math.cos(t*3.1)+random.uniform(-0.04,0.04),r0*(1-0.4*abs(t*2))*random.uniform(0.9,1.1))
bank(-1.75,-0.45,-0.42,1.3,5,0.42)
bank(1.75,-0.35,-0.40,1.2,5,0.40)
bank(0.5,-0.9,-1.55,0.9,4,0.30)
cm,cmp=ramp_mat('cloud',[(0.0,'#e9d6e4'),(0.45,'#f7eef2'),(0.75,'#ffffff'),(1.0,'#ffffff')],rough=0.95)
cmp.inputs['From Min'].default_value=-1; cmp.inputs['From Max'].default_value=1
for o in puffs: o.data.materials.append(cm)
cam(5.6,(720,620),el=30,z=-0.55)
render(out)
