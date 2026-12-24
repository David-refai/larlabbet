import bpy, math, sys, os
from mathutils import Vector
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=int(os.environ.get('SAMPLES','48'))
    sc.cycles.use_denoising=False; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=0.02
    sc.cycles.max_bounces=4; sc.cycles.diffuse_bounces=2; sc.cycles.glossy_bounces=2; sc.cycles.transmission_bounces=2
    sc.cycles.filter_width=1.8
    sc.render.film_transparent=True; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
    sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
    bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(0.80,0.86,1.0,1); bg.inputs[1].default_value=0.55
    return sc
def lights(key=3.2):
    s=bpy.data.lights.new('key','SUN'); s.energy=key; s.angle=math.radians(25); s.color=(1,0.97,0.92)
    o=bpy.data.objects.new('key',s); bpy.context.collection.objects.link(o); o.rotation_euler=(math.radians(40),math.radians(-28),math.radians(-30))
    f=bpy.data.lights.new('fill','SUN'); f.energy=0.9; f.angle=math.radians(60); f.color=(1,0.85,0.8)
    o=bpy.data.objects.new('fill',f); bpy.context.collection.objects.link(o); o.rotation_euler=(math.radians(120),0,math.radians(150))
def cam(scale,res,el=34,z=0.0,y=0.0):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=scale
    o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o)
    a=math.radians(90-el); o.rotation_euler=(a,0,0); d=30
    o.location=(0,y-d*math.sin(a),z+d*math.cos(a)); bpy.context.scene.camera=o
    sc=bpy.context.scene; sc.render.resolution_x,sc.render.resolution_y=res; sc.render.resolution_percentage=100
def hexc(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c: c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
    return (f(r),f(g),f(b),1)
def mat(name,col,rough=0.45,spec=0.3,metal=0.0,coat=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=hexc(col) if isinstance(col,str) else col
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    try: b.inputs['Specular IOR Level'].default_value=spec
    except: pass
    try: b.inputs['Coat Weight'].default_value=coat
    except: pass
    return m
def ramp_mat(name,stops,coord='normal',rough=0.45,coat=0.0,axis=2):
    """colour by face normal Z (top vs sides) or by object Z"""
    m=mat(name,'#ffffff',rough,coat=coat); nt=m.node_tree; b=nt.nodes['Principled BSDF']
    cr=nt.nodes.new('ShaderNodeValToRGB'); el=cr.color_ramp.elements
    el[0].position,el[0].color=stops[0][0],hexc(stops[0][1]); el[1].position,el[1].color=stops[-1][0],hexc(stops[-1][1])
    for p,c in stops[1:-1]:
        e=el.new(p); e.color=hexc(c)
    sep=nt.nodes.new('ShaderNodeSeparateXYZ')
    if coord=='normal':
        g=nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(g.outputs['Normal'],sep.inputs[0])
    else:
        t=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(t.outputs['Object'],sep.inputs[0])
    mp=nt.nodes.new('ShaderNodeMapRange')
    if coord!='normal':
        mp.inputs['From Min'].default_value=stops_range[0] if False else -1; mp.inputs['From Max'].default_value=1
    nt.links.new(sep.outputs[axis],mp.inputs['Value']); nt.links.new(mp.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],b.inputs['Base Color'])
    return m,mp
def shade_smooth(o):
    for p in o.data.polygons: p.use_smooth=True
def render(path):
    bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
