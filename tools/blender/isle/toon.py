# Cartoon 3D kit: thick rounded forms, colours painted by light and height, sculpted rock, clumpy leaves, drawn water.
import sys, os, math, random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import *
from mathutils import noise
PI=math.pi
def paint(n,base,light,shade,rough=.62,spec=.25,var=.07,scale=1.6,ao=.75,aod=.55,metal=0,coat=0,isl=0,glow=0):
    """top faces take the light colour, undersides the shade; hollows sink into the shade; a slow brush noise breaks it up"""
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; N=nt.nodes.new; L=nt.links.new; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=spec; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.15
    g=N('ShaderNodeNewGeometry'); s=N('ShaderNodeSeparateXYZ'); L(g.outputs['Normal'],s.inputs[0]); tc=N('ShaderNodeTexCoord'); no=N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; no.inputs['Detail'].default_value=3; L(tc.outputs['Object'],no.inputs['Vector'])
    ad=N('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.5; ad.inputs[2].default_value=.5; L(s.outputs[2],ad.inputs[0]); a2=N('ShaderNodeMath'); a2.operation='MULTIPLY_ADD'; a2.inputs[1].default_value=var*5; L(no.outputs['Fac'],a2.inputs[0]); a3=N('ShaderNodeMath'); a3.operation='SUBTRACT'; a3.inputs[1].default_value=var*2.5; L(ad.outputs[0],a2.inputs[2]); L(a2.outputs[0],a3.inputs[0])
    cr=N('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.08; e[0].color=hexc(shade); e[1].position=.93; e[1].color=hexc(light); q=e.new(.5); q.color=hexc(base); L(a3.outputs[0],cr.inputs[0]); out=cr.outputs[0]
    if isl:
        hs=N('ShaderNodeHueSaturation'); mr=N('ShaderNodeMapRange'); mr.inputs[3].default_value=1-isl; mr.inputs[4].default_value=1+isl; L(g.outputs['Random Per Island'],mr.inputs[0]); L(mr.outputs[0],hs.inputs['Value']); L(out,hs.inputs['Color']); out=hs.outputs[0]
    o=N('ShaderNodeAmbientOcclusion'); o.samples=6; o.inputs['Distance'].default_value=aod; mp=N('ShaderNodeMapRange'); mp.inputs[1].default_value=.25; mp.inputs[2].default_value=.95; mp.inputs[3].default_value=ao; mp.inputs[4].default_value=0; L(o.outputs['AO'],mp.inputs[0]); mx=N('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; L(mp.outputs[0],mx.inputs[0]); L(out,mx.inputs[6]); mx.inputs[7].default_value=hexc(shade); L(mx.outputs[2],b.inputs['Base Color'])
    if glow: L(mx.outputs[2],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=glow
    return m
def plank(n,base,light,shade):
    m=paint(n,base,light,shade,.6,.25,.05,isl=.13); nt=m.node_tree; N=nt.nodes.new; L=nt.links.new; b=nt.nodes['Principled BSDF']; tc=N('ShaderNodeTexCoord'); mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,7,7); w=N('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=1.5; w.inputs['Detail'].default_value=2; L(tc.outputs['Object'],mp.inputs[0]); L(mp.outputs[0],w.inputs['Vector'])
    old=b.inputs['Base Color'].links[0].from_socket; r=N('ShaderNodeMapRange'); r.inputs[1].default_value=.52; r.inputs[2].default_value=.6; r.inputs[4].default_value=.35; L(w.outputs['Fac'],r.inputs[0]); mx=N('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; L(r.outputs[0],mx.inputs[0]); L(old,mx.inputs[6]); mx.inputs[7].default_value=hexc(shade); L(mx.outputs[2],b.inputs['Base Color']); return m
def pane(n,tint='#bfe9ff',body='#8fd4f7',k=.34):
    """cartoon glass: a see-through blue with a drawn diagonal shine"""
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes.new; L=nt.links.new
    t=N('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=hexc(tint); p=N('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value=hexc(body); p.inputs['Roughness'].default_value=.12; p.inputs['Emission Color'].default_value=hexc(body); p.inputs['Emission Strength'].default_value=.12
    lw=N('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.4; f=N('ShaderNodeMath'); f.operation='MULTIPLY_ADD'; f.inputs[1].default_value=.22; f.inputs[2].default_value=k; f.use_clamp=True; L(lw.outputs['Facing'],f.inputs[0]); mx=N('ShaderNodeMixShader'); L(f.outputs[0],mx.inputs[0]); L(t.outputs[0],mx.inputs[1]); L(p.outputs[0],mx.inputs[2])
    tc=N('ShaderNodeTexCoord'); sp=N('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'],sp.inputs[0]); a=N('ShaderNodeMath'); a.operation='ADD'; L(sp.outputs[0],a.inputs[0]); L(sp.outputs[1],a.inputs[1]); c=N('ShaderNodeMath'); c.operation='MULTIPLY_ADD'; c.inputs[1].default_value=-.75; L(sp.outputs[2],c.inputs[0]); L(a.outputs[0],c.inputs[2]); d=N('ShaderNodeMath'); d.operation='MULTIPLY'; d.inputs[1].default_value=.62; L(c.outputs[0],d.inputs[0]); fr=N('ShaderNodeMath'); fr.operation='FRACT'; L(d.outputs[0],fr.inputs[0]); cr=N('ShaderNodeValToRGB'); cr.color_ramp.interpolation='CONSTANT'; e=cr.color_ramp.elements; e[0].color=(0,0,0,1); e[1].position=.20; e[1].color=(0,0,0,1)
    for pos,v in ((.0,0),(.12,.42),(.27,0),(.33,.26),(.385,0)): q=e.new(pos); q.color=(v,v,v,1)
    L(fr.outputs[0],cr.inputs[0]); em=N('ShaderNodeEmission'); em.inputs[0].default_value=(1,1,1,1); em.inputs[1].default_value=1.0; m2=N('ShaderNodeMixShader'); L(cr.outputs[0],m2.inputs[0]); L(mx.outputs[0],m2.inputs[1]); L(em.outputs[0],m2.inputs[2]); o=N('ShaderNodeOutputMaterial'); L(m2.outputs[0],o.inputs[0]); return m
def twater(n,deep,mid):
    """drawn water: turquoise, darker patches, thin light net"""
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; N=nt.nodes.new; L=nt.links.new; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.12; b.inputs['Specular IOR Level'].default_value=.5
    tc=N('ShaderNodeTexCoord'); wn=N('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value=1.4; L(tc.outputs['Object'],wn.inputs['Vector']); ad=N('ShaderNodeMix'); ad.data_type='RGBA'; ad.blend_type='LINEAR_LIGHT'; ad.inputs[0].default_value=.22; L(tc.outputs['Object'],ad.inputs[6]); L(wn.outputs['Color'],ad.inputs[7]); mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,0); L(ad.outputs[2],mp.inputs[0]); v=N('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=1.9; L(mp.outputs[0],v.inputs['Vector'])
    cr=N('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.0; e[0].color=(1,1,1,1); e[1].position=.055; e[1].color=(0,0,0,1); L(v.outputs[0],cr.inputs[0]); c2=N('ShaderNodeValToRGB'); e=c2.color_ramp.elements; e[0].position=.35; e[0].color=hexc(deep); e[1].position=.65; e[1].color=hexc(mid); L(wn.outputs['Fac'],c2.inputs[0]); mx=N('ShaderNodeMix'); mx.data_type='RGBA'; k=N('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=.55; L(cr.outputs[0],k.inputs[0]); L(k.outputs[0],mx.inputs[0]); L(c2.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=hexc('#d9fbff'); L(mx.outputs[2],b.inputs['Base Color']); L(mx.outputs[2],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=.18; return m
T={
 # the stations, each colour as button (b), foot (d), rim (l) and shine (s)
 'bblue':lambda: paint('bblue','#1b6bce','#4da2e6','#0d3f9c',.28,.5,.02,1,.35,.2,coat=.5), 'dblue':lambda: paint('dblue','#0d3f9c','#155ac2','#082965',.6,.2,.02,1,.4,.3), 'lblue':lambda: paint('lblue','#9ecafb','#cfe9ff','#4b97f4',.4,.4,.02,1,.7,.25), 'sblue':lambda: kit.emit('sblue','#e7f4ff',1.0),
 'blilac':lambda: paint('blilac','#6b42ce','#9e7ee6','#3f1fa0',.28,.5,.02,1,.35,.2,coat=.5), 'dlilac':lambda: paint('dlilac','#3f1fa0','#5a34c4','#291468',.6,.2,.02,1,.4,.3), 'llilac':lambda: paint('llilac','#c8b3fb','#e6dbff','#9670f4',.4,.4,.02,1,.7,.25), 'slilac':lambda: kit.emit('slilac','#f2edff',1.0),
 'borange':lambda: paint('borange','#d3690e','#e6a140','#9c3f05',.28,.5,.02,1,.35,.2,coat=.5), 'dorange':lambda: paint('dorange','#9c3f05','#c45a0a','#652903',.6,.2,.02,1,.4,.3), 'lorange':lambda: paint('lorange','#fcc890','#ffe6c2','#f8953c',.4,.4,.02,1,.7,.25), 'sorange':lambda: kit.emit('sorange','#fff2e0',1.0),
 'bmint':lambda: paint('bmint','#0d9d78','#47cca7','#06614f',.28,.5,.02,1,.35,.2,coat=.5), 'dmint':lambda: paint('dmint','#06614f','#0a886a','#043f33',.6,.2,.02,1,.4,.3), 'lmint':lambda: paint('lmint','#95e8d0','#c9fbea','#3ec8a4',.4,.4,.02,1,.7,.25), 'smint':lambda: kit.emit('smint','#e4fdf4',1.0),
 'bred':lambda: paint('bred','#c6332a','#e67260','#8a1720',.28,.5,.02,1,.35,.2,coat=.5), 'dred':lambda: paint('dred','#8a1720','#b32728','#5a0f15',.6,.2,.02,1,.4,.3), 'lred':lambda: paint('lred','#f8ada5','#ffd9d2','#ec6259',.4,.4,.02,1,.7,.25), 'sred':lambda: kit.emit('sred','#ffece8',1.0),
 'bpink':lambda: paint('bpink','#ce4478','#e685aa','#93194f',.28,.5,.02,1,.35,.2,coat=.5), 'dpink':lambda: paint('dpink','#93194f','#bc316a','#601033',.6,.2,.02,1,.4,.3), 'lpink':lambda: paint('lpink','#fbb4cf','#ffdbe9','#f372a2',.4,.4,.02,1,.7,.25), 'spink':lambda: kit.emit('spink','#ffedf4',1.0),
 'byellow':lambda: paint('byellow','#d39109','#e6be45','#9c5a00',.28,.5,.02,1,.35,.2,coat=.5), 'dyellow':lambda: paint('dyellow','#9c5a00','#c47e04','#653a00',.6,.2,.02,1,.4,.3), 'lyellow':lambda: paint('lyellow','#fcdc8b','#fff0bd','#f8bb37',.4,.4,.02,1,.7,.25), 'syellow':lambda: kit.emit('syellow','#fff8de',1.0),
 'bgold':lambda: paint('bgold','#d39109','#e6be45','#a55f00',.28,.5,.02,1,.35,.2,coat=.5), 'dgold':lambda: paint('dgold','#a55f00','#c98004','#6b3e00',.6,.2,.02,1,.4,.3), 'lgold':lambda: paint('lgold','#fcde94','#fff3c9','#f8bc3a',.4,.4,.02,1,.7,.25), 'sgold':lambda: kit.emit('sgold','#fff9e4',1.0),
 'curb':lambda: paint('curb','#e39a4e','#ffd08a','#8c4530',.6,.3,.06,1.3,.75,.3,isl=.09),
 'rock':lambda: paint('rock','#bd8a5c','#eec48c','#80536a',.85,.15,.13,.9,.6,.8),
 'grass':lambda: paint('grass','#74bf3c','#a4dc4f','#2f7f45',.8,.15,.12,.5,.6,.7), 'grass2':lambda: paint('grass2','#a3c93f','#d3e663','#4f8a45',.8,.15,.12,.5,.6,.7), 'grass3':lambda: paint('grass3','#45bb8a','#86e0a4','#1c7a78',.8,.15,.12,.5,.6,.7), 'grassd':lambda: paint('grassd','#6cb83a','#99d54b','#2a7541',.8,.15,.08,.8,.6,.7), 'grass2d':lambda: paint('grass2d','#9ac23c','#c9df5e','#467f42',.8,.15,.08,.8,.6,.7), 'grass3d':lambda: paint('grass3d','#3fb283','#7bd89c','#186d6d',.8,.15,.08,.8,.6,.7), 'tuft':lambda: paint('tuft','#7fca42','#c0ec66','#3a8a42',.8,.15,.05,2,.4,.3),
 'leaf':lambda: paint('leaf','#3fa04a','#9bd84e','#17604f',.75,.2,.1,2.2,.8,.45), 'leaf2':lambda: paint('leaf2','#6db83f','#c9ea5c','#2b7a48',.75,.2,.1,2.2,.8,.45), 'bark':lambda: paint('bark','#8a5a3a','#b98154','#4a2c33',.85,.15,.1,3),
 'white':lambda: paint('white','#e9eaf2','#fffdf6','#9aa3cf',.5,.3,.03,1,.7,.6), 'stone':lambda: paint('stone','#cfcbd6','#f3efe9','#7f7fa8',.75,.2,.07,1.7,.75,.5), 'path':lambda: paint('path','#dba964','#efc98a','#9c5f3c',.85,.1,.12,.9,.85,.5), 'pathe':lambda: paint('pathe','#bf8550','#d9a468','#7c4a3c',.85,.1,.08,1.5), 'gold':lambda: paint('gold','#ffc62e','#ffe778','#c96a18',.35,.5,.04,1,.5,.3,glow=.12), 'pave':lambda: paint('pave','#d6cfd0','#f4ece0','#8784a8',.75,.2,.05,1.4,.8,.3,isl=.06),
 'wood':lambda: plank('wood','#cf8745','#f0b568','#7b3f33'), 'deck':lambda: plank('deck','#c57c3f','#eaa95e','#743a32'), 'woodz':lambda: paint('woodz','#cf8745','#f0b568','#7b3f33',.6,.25,.08,2.5,isl=.1),
 'metal':lambda: paint('metal','#5f7fc4','#9dbcf0','#2f3f86',.4,.4,.04,1,.6,.4), 'dark':lambda: paint('dark','#4a5688','#7f90c9','#272c5a',.5,.3), 'brass':lambda: paint('brass','#f2b233','#ffe07a','#a8561e',.3,.6,.05,1.5,.6,.3,metal=.25),
 'roof':lambda: paint('roof','#3f7fe0','#77b4ff','#2743a0',.45,.35,.05,1.2,.7,.6), 'red':lambda: paint('red','#ef5f4c','#ff9a75','#9b2747',.5,.35), 'pink':lambda: paint('pink','#ff86ab','#ffc2d3','#b8427e',.6,.2), 'yellow':lambda: paint('yellow','#ffc93c','#ffe98a','#c9731e',.55,.3), 'lilac':lambda: paint('lilac','#9c7cf0','#cdb6ff','#5538a8',.55,.3), 'blue':lambda: paint('blue','#4fa3f5','#9ed6ff','#2a50b0',.5,.35), 'mint':lambda: paint('mint','#45d0ae','#a2f5d8','#187c80',.4,.4), 'cream':lambda: paint('cream','#ffe3b3','#fff6dd','#cc8a5c',.7,.2), 'orange':lambda: paint('orange','#ff9838','#ffd07a','#b84a28',.5,.3), 'soil':lambda: paint('soil','#7a4b38','#9c6648','#452733',.9,.1),
 'glass':lambda: pane('glass','#e2f6ff','#a6e0ff',.10), 'glassb':lambda: pane('glassb','#d5f2ff','#a9e0ff',.22), 'flask':lambda: pane('flask','#e4fbff','#c5f0ff',.16),
 'water':lambda: twater('water','#1f9fd0','#35c4dc'), 'foam':lambda: kit.emit('foam','#f2feff',.95), 'shallow':lambda: paint('shallow','#7fe6e6','#a5f3ec','#3ab7d0',.2,.4,.03,1,.3,.2),
 'warm':lambda: kit.emit('warm','#ffb23e',1.25), 'warmw':lambda: paint('warmw','#ffb04a','#ffd98a','#d8743a',.8,.1,.04,1,.5,.6,glow=1.0), 'fallw':lambda: kit.emit('fallw','#eafcff',1.0,.7), 'fall':lambda: kit.emit('fall','#d9f7ff',1.0,.86), 'lamp':lambda: kit.emit('lamp','#ffe08a',5), 'liquid':lambda: kit.emit('liquid','#38e6a0',1.15), 'liquid2':lambda: kit.emit('liquid2','#b57bff',1.2), 'bub':lambda: kit.emit('bub','#d6fff0',1.4), 'ink':lambda: paint('ink','#2c3160','#4a5296','#171a3c',.5,.3), 'line':lambda: kit.emit('line','#ffffff',1.0),
}
def start():
    kit.reset(); kit.SPEC.clear(); kit.SPEC.update(T); sc=bpy.context.scene; sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.view_settings.gamma=1
    nt=sc.world.node_tree; bg=nt.nodes['Background']; bg.inputs[1].default_value=.62; r=[n for n in nt.nodes if n.type=='VALTORGB'][0].color_ramp.elements
    for e,c in zip(r,('#9a8fd6','#c9b7f0','#bfe0ff','#79b8ff')): e.color=hexc(c)
    s=bpy.data.objects['sun']; s.data.energy=3.5; s.data.angle=math.radians(7); s.data.color=(1,.90,.72); s.rotation_euler=Vector((-.58,.50,-.78)).to_track_quat('-Z','Y').to_euler()
    l=bpy.data.lights.new('rim','SUN'); l.energy=1.7; l.angle=math.radians(12); l.color=(.62,.78,1); l.use_shadow=False; o=bpy.data.objects.new('rim',l); sc.collection.objects.link(o); o.rotation_euler=Vector((.75,-.62,-.45)).to_track_quat('-Z','Y').to_euler()
def rr(x0,y0,x1,y1,r,k=6):
    P=[]
    for cx,cy,a in ((x1-r,y0+r,-PI/2),(x1-r,y1-r,0),(x0+r,y1-r,PI/2),(x0+r,y0+r,PI)): P+=[(cx+r*math.cos(a+PI/2*i/k),cy+r*math.sin(a+PI/2*i/k)) for i in range(k+1)]
    return P
def rslab(m,x0,y0,x1,y1,z0,z1,r=.25): prism(m,rr(x0,y0,x1,y1,r),z0,z1)
def mesh(name,m,V,F,bevel=0,seg=3,smooth=True,sharp=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],F); me.validate(); (me.transform(kit.XF[-1]) if len(kit.XF)>1 else None); me.materials.append(kit.mat(m)); (me.shade_smooth() if smooth else None); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if sharp: me.set_sharp_from_angle(angle=math.radians(sharp))
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(40)
    return o
def land(outline,seed=7,depth=5.0,k=3,z=0,lip=.16,rows=6,rockm='rock',grassm='grass'):
    """a grass cap that hangs over the edge in soft tongues, and a sculpted rock under it"""
    rnd=random.Random(seed); O=smooth(outline,k); n=len(O); per=[0]
    for i in range(n): per.append(per[-1]+math.dist(O[i],O[(i+1)%n]))
    L=per[-1]; M=300; ring=[]
    for j in range(M):
        d=L*j/M; i=max(0,min(n-1,next(q for q in range(n) if per[q+1]>=d))); t=(d-per[i])/(per[i+1]-per[i] or 1); a,b=O[i],O[(i+1)%n]; ring.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
    drop=[]; w=0; cells=[]; tot=0
    while tot<M: c=rnd.randint(9,17); cells.append((c,rnd.uniform(.10,.42))); tot+=c
    for c,h in cells: drop+=[h*math.sin(PI*(i+.5)/c)**.7 for i in range(c)]
    drop=drop[:M]; V=[]; F=[]; prof=[(-1.1,.10),(-.35,.12),(-.05,.09),(lip*.7,.0),(lip,-.12),(lip*1.05,-.26),(lip*.8,-.36),(-.1,-.36)]; rings=[offset(ring,o) for o,_ in prof]
    for j in range(M):
        for p,(o,zz) in enumerate(prof): V.append((*rings[p][j],z+zz-(drop[j]*(p-4)/2 if p>4 else 0)))
    P=len(prof); F=[(j*P+p,j*P+p+1,((j+1)%M)*P+p+1,((j+1)%M)*P+p) for j in range(M) for p in range(P-1)]; F.append(tuple(j*P for j in range(M))); mesh('cap',grassm,V,F)
    bm=bmesh.new(); cx=sum(p[0] for p in O)/n; cy=sum(p[1] for p in O)/n
    for r in range(rows):
        t=r/(rows-1); f=(1-t)**.72*.92+.09; m=max(1,int(11*(1-t)**.9)+1); size=1.75-.75*t
        for rg in ((1,.5,.1) if r<rows-2 else (1,.3)):
            for i in range(max(1,int(m*rg))):
                q=O[int((i+rnd.random()*.6+r*.37)/max(1,int(m*rg))*n)%n]; s=size*(.75+.4*rnd.random()); D=math.hypot(q[0]-cx,q[1]-cy); k2=rg*max(.02,f-(s*.86+.02)/D*(1 if rg==1 else 0)); px=cx+(q[0]-cx)*k2; py=cy+(q[1]-cy)*k2; pz=z-.7-depth*t*.86-rnd.random()*.3; pts=[]
                for _ in range(10): v=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1))).normalized(); pts.append(bm.verts.new((px+v.x*s,py+v.y*s,min(z-.2,pz+v.z*s*1.35))))
                bmesh.ops.convex_hull(bm,input=pts)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); me=bpy.data.meshes.new('rock'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('rock',me); bpy.context.collection.objects.link(o); me.materials.append(kit.mat(rockm))
    b=o.modifiers.new('r','REMESH'); b.mode='VOXEL'; b.voxel_size=float(os.environ.get('VOX','.07')); b.use_smooth_shade=True; s=o.modifiers.new('s','SMOOTH'); s.factor=.6; s.iterations=5; return O
ICO={}
def ico(k):
    if k not in ICO: bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=k,radius=1); ICO[k]=([v.co.copy() for v in bm.verts],[tuple(v.index for v in f.verts) for f in bm.faces]); bm.free()
    return ICO[k]
def clump(m,balls,seed=1,lump=.17,freq=2.6,k=5):
    """leaves as sculpted clumps"""
    Vs=[]; Fs=[]; V0,F0=ico(k)
    for b in balls:
        x,y,z,r=b[:4]; sq=b[4] if len(b)>4 else .88; o=Vector((x*3.1+seed,y*2.7,z*1.9)); n=len(Vs)
        for v in V0: d=noise.voronoi(v*freq+o)[0]; h=r*(1+lump*(.55-1.5*d[0])*1.4); Vs.append((x+v.x*h,y+v.y*h,z+v.z*h*sq))
        Fs+=[tuple(i+n for i in f) for f in F0]
    mesh('clump',m,Vs,Fs)
def ttree(x,y,h=2.4,r=.85,m='leaf',seed=1,z=.08):
    rnd=random.Random(seed); tube('bark',[(x,y,z-.1),(x+.03,y,z+.12),(x+.08,y,z+h*.32),(x-.02,y+.02,z+h*.62)],[.30*r,.2*r,.15*r,.13*r],12); B=[(x,y,z+h*.80,r*.86)]
    for i in range(5): a=TAU*i/5+rnd.random()*.7; B.append((x+math.cos(a)*r*.62,y+math.sin(a)*r*.62,z+h*(.62+.12*rnd.random()),r*(.52+.14*rnd.random())))
    B.append((x+.1*r,y,z+h*.98,r*.55)); clump(m,B,seed)
def tbush(x,y,r=.4,m='leaf2',seed=1,z=.1,fl=None):
    rnd=random.Random(seed); clump(m,[(x,y,z+r*.5,r)]+[(x+math.cos(a)*r*.75,y+math.sin(a)*r*.6,z+r*.32,r*.66) for a in (rnd.random()*TAU,rnd.random()*TAU)],seed,k=4)
    if fl:
        for i in range(6): a=TAU*i/6+rnd.random(); e=rnd.uniform(.35,.95); bloom(x+math.cos(a)*r*.95*math.cos(e),y+math.sin(a)*r*.95*math.cos(e),z+r*.5+r*.95*math.sin(e),fl,.10)
def bloom(x,y,z,m,s=.12): ball(m,(x,y,z),s,10,.7); ball('yellow',(x,y-s*.3,z+s*.55),s*.42,8)
def flower(x,y,m='pink',s=.13,h=.26):
    tube('tuft',[(x,y,.08),(x+.02,y,.1+h)],.02,5)
    for i in range(5): a=TAU*i/5+x; ball(m,(x+math.cos(a)*s*.72,y+math.sin(a)*s*.72,.13+h),s*.52,8,.6)
    ball('yellow',(x,y,.16+h),s*.42,8)
def tufts(P,n,seed,bare,z=.1):
    rnd=random.Random(seed); xs=[p[0] for p in P]; ys=[p[1] for p in P]; Q=offset(P,-.35); c=0
    while c<n:
        x,y=rnd.uniform(min(xs),max(xs)),rnd.uniform(min(ys),max(ys))
        if not inside(Q,[x],[y])[0] or any(inside(b,[x],[y])[0] for b in bare): c+=.05; continue
        c+=1
        for i in range(rnd.randint(3,5)): a=rnd.random()*TAU; h=rnd.uniform(.16,.30); l=.10; add('tuft',[(x+.045*math.cos(a+1.6),y+.045*math.sin(a+1.6),z-.03),(x-.045*math.cos(a+1.6),y-.045*math.sin(a+1.6),z-.03),(x+l*.5*math.cos(a),y+l*.5*math.sin(a),z+h*.6),(x+l*math.cos(a),y+l*math.sin(a),z+h)],[(0,1,2),(1,3,2),(0,2,3)])
def rocks(P,seed=1,m='stone'):
    rnd=random.Random(seed)
    for x,y,s in P:
        bm=bmesh.new(); pts=[]
        for _ in range(12): v=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1))).normalized(); pts.append(bm.verts.new((x+v.x*s,y+v.y*s*.85,.12+s*.35+v.z*s*.62)))
        bmesh.ops.convex_hull(bm,input=pts); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); me=bpy.data.meshes.new('st'); bm.to_mesh(me); bm.free(); me.transform(kit.XF[-1]); me.materials.append(kit.mat(m)); me.shade_smooth(); o=bpy.data.objects.new('st',me); bpy.context.collection.objects.link(o); b=o.modifiers.new('b','BEVEL'); b.width=s*.16; b.segments=3
def tpool(P,z=.12,rim=.24,m='stone',seed=1):
    n=len(P); O=offset(P,rim); h=.2; prism('shallow',P,z-.06,z-.02); prism('foam',offset(P,-.03),z-.02,z+.0); prism('shallow',offset(P,-.10),z,z+.012); prism('water',offset(P,-.22),z+.012,z+.022)
    # rim stones, each a block of its own
    per=[(P[i],P[(i+1)%n],O[i],O[(i+1)%n]) for i in range(n)]; acc=0; seg=[]; rnd=random.Random(seed)
    tot=sum(math.dist(a,b) for a,b,_,_ in per); c=max(8,int(tot/.62)); pts=[]
    def pt(d,Q):
        for i in range(n):
            l=math.dist(P[i],P[(i+1)%n])
            if d<=l+1e-9: t=d/l; return (Q[i][0]+(Q[(i+1)%n][0]-Q[i][0])*t,Q[i][1]+(Q[(i+1)%n][1]-Q[i][1])*t)
            d-=l
        return Q[0]
    for j in range(c):
        d0,d1=tot*(j+.05)/c,tot*(j+.95)/c; k=4; a=[pt(d0+(d1-d0)*i/k,P) for i in range(k+1)]; b=[pt(d0+(d1-d0)*i/k,O) for i in range(k+1)]; prism(m,a+b[::-1],z-.12,z+h*.8+rnd.uniform(0,.04))
def stepstone(x,y,r=.42,z=.08,seed=1,m='pave'):
    rnd=random.Random(seed); prism(m,[(x+r*(1+rnd.uniform(-.1,.1))*math.cos(TAU*i/9),y+r*.9*(1+rnd.uniform(-.1,.1))*math.sin(TAU*i/9)) for i in range(9)],z-.1,z+.1)
def slabs(x0,y0,x1,y1,nx,ny,z=.1,seed=1,m='pave'):
    rnd=random.Random(seed)
    for i in range(nx):
        for j in range(ny): a=(x1-x0)/nx; b=(y1-y0)/ny; rslab(m,x0+a*i+.03,y0+b*j+.03,x0+a*(i+1)-.03,y0+b*(j+1)-.03,z-.15,z+.06+rnd.uniform(0,.03),.08)
def lantern(x,y,h=1.15,z=.08):
    cyl('ink',(x,y,z),.17,.1,12); tube('ink',[(x,y,z),(x,y,z+h)],.055,8); cyl('ink',(x,y,z+h),.15,.06,10); cyl('lamp',(x,y,z+h+.06),.115,.24,10); cyl('ink',(x,y,z+h+.3),.19,.05,10); lathe('ink',(x,y,z+h+.35),[(.17,0),(.05,.13),(0,.15)],10)
def text(s,x,y,z,size=1,m='yellow',depth=.12,rz=0,tilt=PI/2,bev=None):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.font=bpy.data.fonts.load(os.environ.get('FONT',os.path.join(os.path.dirname(os.path.abspath(__file__)),'baloo.ttf')),check_existing=True); c.size=size; c.extrude=depth; c.bevel_depth=((.035 if size>.6 else .006) if bev is None else bev)*size; c.bevel_resolution=3; c.align_x='CENTER'; o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(tilt,0,rz); o.matrix_world=kit.XF[-1]@Matrix.LocRotScale(Vector((x,y,z)),__import__('mathutils').Euler((tilt,0,rz)),None); c.materials.append(kit.mat(m)); return o
def flaskg(x,y,z,r,liq='liquid',neck=1.0,seed=1):
    """round flask with liquid and bubbles"""
    pr=[(r*math.sin(PI*i/20),-r*math.cos(PI*i/20)) for i in range(17)]; nr=pr[-1][0]; pr+= [(nr*.86,pr[-1][1]+.12*r),(nr*.8,pr[-1][1]+neck*r)]; lathe('flask',(x,y,z+r),pr,40); top=z+r+pr[-1][1]; lathe('white',(x,y,top),[(nr*.72,-.02),(nr*1.05,-.02),(nr*1.05,.12*r+.04),(nr*.72,.12*r+.04)],28,close=True)
    lv=.12; q=[(r*.9*math.sin(PI*i/24),-r*.9*math.cos(PI*i/24)) for i in range(25) if -math.cos(PI*i/24)<=lv]; lathe(liq,(x,y,z+r),q+[(0,q[-1][1])],36); rnd=random.Random(seed)
    for i in range(9): a=rnd.random()*TAU; d=r*.55*rnd.random(); ball('bub',(x+d*math.cos(a),y+d*math.sin(a)-.1*r,z+r*(1.1+.12*i)),r*rnd.uniform(.05,.12),10)
def done(rz,bevel=.05): kit.finish(rz,0); 
SOFT={'glass','glassb','flask','water','foam','shallow','warm','lamp','liquid','liquid2','bub','line','tuft','holo','holo2','neon','fallw'}      # materials without bevelled edges
def finish(rz=0,bevel=.045,seg=3):
    kit.XF[:]=kit.XF[:1]
    soft=SOFT
    for m,(V,F,n) in kit.BUF.items():
        o=mesh(m,m,np.concatenate(V).tolist(),F,0 if m in soft else bevel,seg,sharp=38); 
        for b in o.modifiers: b.angle_limit=math.radians(48)
    kit.BUF.clear(); e=bpy.data.objects.new('turn',None); bpy.context.collection.objects.link(e); e.rotation_euler=(0,0,rz)
    for o in bpy.context.collection.objects:
        if (o.type in ('MESH','FONT') or o.type=='LIGHT' and o.data.type=='POINT') and not o.parent: o.parent=e
def glowlight(x,y,z,w,c=(1,.62,.25),r=.3): l=bpy.data.lights.new('g','POINT'); l.energy=w; l.color=c; l.shadow_soft_size=r; o=bpy.data.objects.new('g',l); bpy.context.collection.objects.link(o); o.location=kit.XF[-1]@Vector((x,y,z))

def cliff(outline,z,depth,seed=1,m='rock',front=None):
    """sculpted rock along the edge of a terrace"""
    rnd=random.Random(seed); O=smooth(outline,2); n=len(O); bm=bmesh.new(); per=[math.dist(O[i],O[(i+1)%n]) for i in range(n)]; L=sum(per); cx=sum(p[0] for p in O)/n; cy=sum(p[1] for p in O)/n
    for row in range(max(1,int(depth/1.1)+1)):
        d=rnd.random()
        while d<L:
            e=d; i=0
            while e>per[i]: e-=per[i]; i+=1
            t=e/per[i]; x=O[i][0]+(O[(i+1)%n][0]-O[i][0])*t; y=O[i][1]+(O[(i+1)%n][1]-O[i][1])*t; s=rnd.uniform(.85,1.25); dx,dy=O[(i+1)%n][0]-O[i][0],O[(i+1)%n][1]-O[i][1]; l=math.hypot(dx,dy); sg=1 if area(O)>0 else -1; nx,ny=-dy/l*sg,dx/l*sg; back=s*.72+row*.10*depth/2; x+=nx*back; y+=ny*back; pts=[]
            for _ in range(10): v=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1))).normalized(); pts.append(bm.verts.new((x+v.x*s,y+v.y*s,min(z-.2,z-.7-row*1.1+v.z*s*1.25))))
            bmesh.ops.convex_hull(bm,input=pts); d+=s*rnd.uniform(.95,1.3)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); me=bpy.data.meshes.new('rock'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('rock',me); bpy.context.collection.objects.link(o); me.materials.append(kit.mat(m)); b=o.modifiers.new('r','REMESH'); b.mode='VOXEL'; b.voxel_size=.085; b.use_smooth_shade=True; q=o.modifiers.new('s','SMOOTH'); q.factor=.6; q.iterations=5
def cap(outline,z,seed=1,lip=.16,m='grass'):
    """only the grass of land()"""
    rnd=random.Random(seed); O=smooth(outline,3); n=len(O); per=[math.dist(O[i],O[(i+1)%n]) for i in range(n)]; L=sum(per); M=int(L*9); ring=[]; i=0; acc=0
    for j in range(M):
        d=L*j/M
        while d>acc+per[i]: acc+=per[i]; i+=1
        t=(d-acc)/per[i]; a,b=O[i],O[(i+1)%n]; ring.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
    for _ in range(8): ring=[tuple(.25*p+.5*q+.25*r for p,q,r in zip(ring[i-1],ring[i],ring[(i+1)%M])) for i in range(M)]
    drop=[]
    while len(drop)<M: c=rnd.randint(7,14); h=rnd.uniform(.12,.5); drop+=[h*math.sin(PI*(q+.5)/c)**.7 for q in range(c)]
    prof=[(-.62,.02),(-.22,.02),(-.05,-.01),(lip*.7,-.09),(lip,-.21),(lip*1.05,-.35),(lip*.8,-.45),(-.1,-.45)]; rings=[offset(ring,o) for o,_ in prof]; P=len(prof); A=np.array(ring); B=np.roll(A,-1,0); D=B-A; LL=(D*D).sum(1)
    for q in (0,1):          # in a tight corner the inner lines cross themselves: pull those points to the nearest good one
        ok=[]
        for p in rings[q]: t=np.clip(((np.array(p)-A)*D).sum(1)/LL,0,1); ok.append(np.hypot(*(A+D*t[:,None]-np.array(p)).T).min()>-prof[q][0]-.03)
        good=[i for i in range(M) if ok[i]]; rings[q]=[rings[q][i] if ok[i] else rings[q][min(good,key=lambda g:min(abs(g-i),M-abs(g-i)))] for i in range(M)]
    V=[(*rings[p][j],z+zz-(drop[j]*(p-4)/2 if p>4 else 0)) for j in range(M) for p,(o,zz) in enumerate(prof)]
    mesh('cap',m,V,[(j*P+p,j*P+p+1,((j+1)%M)*P+p+1,((j+1)%M)*P+p) for j in range(M) for p in range(P-1)])
    # the top itself is a mesh with points inside, so that there are no long thin triangles
    from mathutils.geometry import delaunay_2d_cdt
    inner=[]
    for a_,b_ in zip(rings[0],rings[1]):
        p=(a_[0]*.15+b_[0]*.85,a_[1]*.15+b_[1]*.85)
        if not inner or math.dist(p,inner[-1])>.08: inner.append(p)
    k=len(inner); xs=[p[0] for p in inner]; ys=[p[1] for p in inner]; sm=offset(inner[::3],-.4); grid=[(min(xs)+.9*i,min(ys)+.9*j) for i in range(int((max(xs)-min(xs))/.9)+1) for j in range(int((max(ys)-min(ys))/.9)+1)]
    r=delaunay_2d_cdt([Vector(p) for p in inner]+[Vector(p) for p in grid if inside(sm,[p[0]],[p[1]])[0]],[(i,(i+1)%k) for i in range(k)],[],1,1e-5); mesh('captop',m,[(v[0],v[1],z+.0185) for v in r[0]],[tuple(f) if (lambda q:(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]))([r[0][i] for i in f])>0 else tuple(f)[::-1] for f in r[2]]); return O
def ribbon(m,P,w,z0,h=.05):
    """a road: P = points (x,y,z)"""
    V=[];F=[]; n=len(P)
    for i,p in enumerate(P):
        a,b=P[max(0,i-1)],P[min(n-1,i+1)]; dx,dy=b[0]-a[0],b[1]-a[1]; l=math.hypot(dx,dy) or 1; nx,ny=-dy/l*w/2,dx/l*w/2; V+=[(p[0]+nx,p[1]+ny,p[2]+z0-.3),(p[0]+nx,p[1]+ny,p[2]+z0+h),(p[0]-nx,p[1]-ny,p[2]+z0+h),(p[0]-nx,p[1]-ny,p[2]+z0-.3)]
    for i in range(n-1): a,b=i*4,i*4+4; F+=[(a+k,b+k,b+(k+1)%4,a+(k+1)%4) for k in range(4)]
    F+=[(0,1,2,3),((n-1)*4+3,(n-1)*4+2,(n-1)*4+1,(n-1)*4)]; add(m,V,F)
def star3(x,y,z,r,m='gold',h=.1): prism(m,[(x+(r if i%2==0 else r*.48)*math.sin(TAU*i/10),y+(r if i%2==0 else r*.48)*math.cos(TAU*i/10)) for i in range(9,-1,-1)],z,z+h)
