import sys,os,random,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
import bpy
seed=int(os.environ.get('SEED','1')); out=os.environ['OUT']; wide=float(os.environ.get('WIDE','4'))
reset(); lights(2.6); random.seed(seed)
puffs=[]
def puff(x,y,z,r):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,radius=r,location=(x,y,z)); o=bpy.context.object; o.scale=(1,1,0.82); shade_smooth(o); puffs.append(o)
n=int(wide*1.1)+3
for i in range(n):
    t=i/(n-1)-0.5
    h=math.cos(t*math.pi)  # taller in the middle
    puff(t*wide+random.uniform(-0.1,0.1),random.uniform(-0.3,0.3),0.15+0.55*h+random.uniform(-0.1,0.1),0.6+0.75*h*random.uniform(0.8,1.15))
for i in range(n):
    t=i/(n-1)-0.5
    puff(t*wide*1.05+random.uniform(-0.15,0.15),-0.6+random.uniform(-0.1,0.1),-0.15+random.uniform(-0.05,0.05),random.uniform(0.5,0.62))
cm,cmp=ramp_mat('cloud',[(0.0,'#e6cfdf'),(0.4,'#f6ebf0'),(0.7,'#ffffff'),(1.0,'#ffffff')],rough=0.95)
cmp.inputs['From Min'].default_value=-1; cmp.inputs['From Max'].default_value=1
for o in puffs: o.data.materials.append(cm)
cam(wide+1.6,(int(160*(wide+1.6)),int(160*(wide+1.6)*0.5)),el=22,z=0.75)
render(out)
