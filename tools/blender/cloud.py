import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
import bpy,math,random
seed=int(os.environ.get('SEED','1')); out=os.environ['OUT']; wide=float(os.environ.get('WIDE','4'))
reset(); sc=bpy.context.scene; sc.cycles.samples=48
w=sc.world.node_tree.nodes['Background']; w.inputs[0].default_value=hexc('#d9d4f2'); w.inputs[1].default_value=0.8
s=bpy.data.lights.new('key','SUN'); s.energy=3.2; s.angle=math.radians(35); s.color=hexc('#fff0de')[:3]
o=bpy.data.objects.new('key',s); bpy.context.collection.objects.link(o); o.rotation_euler=(math.radians(38),math.radians(-22),math.radians(-35))
cm,cmp=ramp_mat('cloud',[(0.0,'#e3cde3'),(0.35,'#f6e3e6'),(0.65,'#fff3ec'),(1.0,'#fffaf6')],rough=1.0)
cmp.inputs['From Min'].default_value=-1; cmp.inputs['From Max'].default_value=1
cm.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0.05
random.seed(seed)
def puff(x,y,z,r):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=r,location=(x,y,z)); p=bpy.context.object; p.scale=(1,1,0.85); shade_smooth(p); p.data.materials.append(cm)
n=int(wide*1.3)+3
for i in range(n):
    t=i/(n-1)-0.5; h=math.cos(t*math.pi)
    puff(t*wide+random.uniform(-.12,.12),random.uniform(-.3,.3),0.1+0.6*h+random.uniform(-.1,.1),0.55+0.8*h*random.uniform(.8,1.15))
for i in range(n+2):
    t=i/(n+1)-0.5
    puff(t*wide*1.08+random.uniform(-.15,.15),-0.7+random.uniform(-.1,.1),-0.2+random.uniform(-.05,.05),random.uniform(.45,.6))
cam(wide+1.8,(int(150*(wide+1.8)),int(150*(wide+1.8)*0.62)),el=22,z=0.45)
render(out)
