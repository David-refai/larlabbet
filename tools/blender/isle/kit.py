# Building kit for the climbing islands: everything is collected per material and becomes one mesh each.
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector, Matrix, noise
TAU=math.tau
def hexc(h):
    h=h.lstrip('#'); f=lambda c: c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
    return tuple(f(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
BUF={}; MATS={}; BARE=[]; LAWN=[]
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); BUF.clear(); MATS.clear(); BARE.clear(); LAWN.clear()
    sc=bpy.context.scene; sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=int(os.environ.get('SAMPLES','48'))
    c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.adaptive_threshold=.03
    c.max_bounces=8; c.diffuse_bounces=3; c.glossy_bounces=3; c.transmission_bounces=4; c.transparent_max_bounces=24; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=6
    sc.render.film_transparent=True; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
    sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.55
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements
    e[0].position=.0; e[0].color=hexc('#dfe6f2'); e[1].position=1; e[1].color=hexc('#7fb0ea'); m=e.new(.42); m.color=hexc('#fff3e2'); m=e.new(.62); m.color=hexc('#cfe3fb')
    mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1
    nt.links.new(tc.outputs['Generated'],sp.inputs[0]); nt.links.new(sp.outputs[2],mp.inputs[0]); nt.links.new(mp.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.85
    s=bpy.data.lights.new('sun','SUN'); s.energy=3.6; s.angle=math.radians(4); s.color=(1,.93,.82); o=bpy.data.objects.new('sun',s); sc.collection.objects.link(o)
    d=Vector((-.62,.42,-.80)); o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
def camera(scale,res,cz=0,cx=0,el=27):
    sc=bpy.context.scene; c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=scale; o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); a=math.radians(90-el)
    o.rotation_euler=(a,0,0); d=60; o.location=(cx,-d*math.sin(a),cz+d*math.cos(a)); sc.camera=o; c.clip_end=200; sc.render.resolution_x,sc.render.resolution_y=res
# ---------- materials ----------
def principled(n,col,rough=.6,metal=0,spec=.4,var=0,bump=0,scale=6,isl=0,coat=0,emit=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=hexc(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Specular IOR Level'].default_value=spec; b.inputs['Coat Weight'].default_value=coat
    if emit: b.inputs['Emission Color'].default_value=hexc(col); b.inputs['Emission Strength'].default_value=emit
    L=nt.links.new; N=nt.nodes.new; src=None
    if var or bump:
        tc=N('ShaderNodeTexCoord'); no=N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; no.inputs['Detail'].default_value=6; no.inputs['Roughness'].default_value=.62; L(tc.outputs['Object'],no.inputs['Vector'])
    if var or isl:
        hs=N('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value=hexc(col); val=None
        if var: mr=N('ShaderNodeMapRange'); mr.inputs[1].default_value=.3; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=1-var; mr.inputs[4].default_value=1+var; L(no.outputs['Fac'],mr.inputs[0]); val=mr.outputs[0]
        if isl:
            g=N('ShaderNodeNewGeometry'); mr=N('ShaderNodeMapRange'); mr.inputs[3].default_value=1-isl; mr.inputs[4].default_value=1+isl; L(g.outputs['Random Per Island'],mr.inputs[0])
            if val: mm=N('ShaderNodeMath'); mm.operation='MULTIPLY'; L(val,mm.inputs[0]); L(mr.outputs[0],mm.inputs[1]); val=mm.outputs[0]
            else: val=mr.outputs[0]
        L(val,hs.inputs['Value']); L(hs.outputs[0],b.inputs['Base Color'])
    if bump:
        bp=N('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.08; L(no.outputs['Fac'],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal'])
    return m
def wood(n,col,axis='X'):
    m=principled(n,col,.55,spec=.3,isl=.14); nt=m.node_tree; L=nt.links.new; N=nt.nodes.new; b=nt.nodes['Principled BSDF']
    tc=N('ShaderNodeTexCoord'); mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value={'X':(1.2,14,14),'Z':(14,14,1.2)}[axis]; no=N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.2; no.inputs['Detail'].default_value=5; L(tc.outputs['Object'],mp.inputs[0]); L(mp.outputs[0],no.inputs['Vector'])
    old=b.inputs['Base Color'].links[0].from_socket; mx=N('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.45; cr=N('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.3; cr.color_ramp.elements[0].color=(.45,.36,.28,1); cr.color_ramp.elements[1].position=.62
    L(no.outputs['Fac'],cr.inputs[0]); L(old,mx.inputs[6]); L(cr.outputs[0],mx.inputs[7]); L(mx.outputs[2],b.inputs['Base Color']); return m
def glass(n,tint='#d6ecf7',mixk=.16,rough=.03):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes.new; L=nt.links.new
    t=N('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=hexc(tint); g=N('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=rough; g.inputs[0].default_value=(1,1,1,1)
    f=N('ShaderNodeLayerWeight'); f.inputs[0].default_value=.5; p=N('ShaderNodeMath'); p.operation='POWER'; p.inputs[1].default_value=3; L(f.outputs['Facing'],p.inputs[0]); a=N('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=.55; a.inputs[2].default_value=mixk*.45; a.use_clamp=True; mx=N('ShaderNodeMixShader'); o=N('ShaderNodeOutputMaterial'); L(p.outputs[0],a.inputs[0]); L(a.outputs[0],mx.inputs[0]); L(t.outputs[0],mx.inputs[1]); L(g.outputs[0],mx.inputs[2]); L(mx.outputs[0],o.inputs[0]); return m
def leaf(n,col,isl=.35):
    m=principled(n,col,.55,spec=.25,isl=isl); nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value=0
    N=nt.nodes.new; L=nt.links.new; tr=N('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=hexc(col); ad=N('ShaderNodeMixShader'); ad.inputs[0].default_value=.3; o=[x for x in nt.nodes if x.type=='OUTPUT_MATERIAL'][0]; L(b.outputs[0],ad.inputs[1]); L(tr.outputs[0],ad.inputs[2]); L(ad.outputs[0],o.inputs[0]); return m
def water(n):
    m=principled(n,'#3fb0c9',.05,spec=.5,bump=.1,scale=2.6); b=m.node_tree.nodes['Principled BSDF']; return m
def emit(n,col,k,alpha=1):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes.new; e=N('ShaderNodeEmission'); e.inputs[0].default_value=hexc(col); e.inputs[1].default_value=k; o=N('ShaderNodeOutputMaterial')
    if alpha<1: t=N('ShaderNodeBsdfTransparent'); mx=N('ShaderNodeMixShader'); mx.inputs[0].default_value=alpha; nt.links.new(t.outputs[0],mx.inputs[1]); nt.links.new(e.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o.inputs[0])
    else: nt.links.new(e.outputs[0],o.inputs[0])
    return m
SPEC={
 'stone':lambda: principled('stone','#e9e4dc',.75,var=.05,bump=.12,scale=9),
 'pave':lambda: principled('pave','#ddd5c8',.8,var=.05,isl=.07,bump=.15,scale=12),
 'white':lambda: principled('white','#f4f3f0',.55),
 'metal':lambda: principled('metal','#cfd6dc',.35,metal=.55),
 'dark':lambda: principled('dark','#7d8791',.4,metal=.4),
 'brass':lambda: principled('brass','#d6b06a',.3,metal=.9),
 'copper':lambda: principled('copper','#8fc3b4',.5,metal=.25,var=.08),
 'wood':lambda: wood('wood','#d9a873'), 'woodz':lambda: wood('woodz','#d6a26a','Z'), 'deck':lambda: wood('deck','#cf9d68'), 'bark':lambda: principled('bark','#8b6a4e',.9,var=.25,bump=.8,scale=7),
 'shingle':lambda: principled('shingle','#b98458',.8,isl=.2),
 'rock':lambda: principled('rock','#9c8570',.9,var=.16,isl=.13,bump=.5,scale=2.6),
 'grass':lambda: principled('grass','#7fae55',.9,var=.15,bump=.4,scale=8), 'blade':lambda: leaf('blade','#8dbb5a',.3),
 'leaf':lambda: leaf('leaf','#5e9a48'), 'leaf2':lambda: leaf('leaf2','#86b455'), 'cyp':lambda: leaf('cyp','#4a7f4c'), 'ivy':lambda: leaf('ivy','#6fa54f'),
 'pink':lambda: principled('pink','#f0a3b4',.6,isl=.15), 'yellow':lambda: principled('yellow','#f6d365',.6,isl=.1), 'lilac':lambda: principled('lilac','#b7a3e6',.6,isl=.12), 'red':lambda: principled('red','#e08a6d',.6,isl=.2), 'blue':lambda: principled('blue','#7fa9e6',.6,isl=.2),
 'soil':lambda: principled('soil','#6f5340',.95), 'sofa':lambda: principled('sofa','#efe6d6',.9), 
 'glass':lambda: glass('glass'), 'glassb':lambda: glass('glassb','#b9dcf3',.2), 'bridge':lambda: glass('bridge','#a5d2ff',.24),
 'water':lambda: water('water'), 'tile':lambda: principled('tile','#bfe6ea',.5),
 'holo':lambda: emit('holo','#6fc4ff',3.2), 'glow':lambda: emit('glow','#ffd9a0',2.4), 'portal':lambda: emit('portal','#9be4ff',1.3,.45), 'line':lambda: emit('line','#d8f0ff',2.2),
}
XF=[Matrix.Identity(4)]
def push(x,y,z=0,rz=0,s=1): XF.append(XF[-1]@Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(s,4))
def pop(): XF.pop()
def add(mat,V,F):
    if len(XF)>1: M=np.array(XF[-1]); V=np.asarray(V,float)@M[:3,:3].T+M[:3,3]
    b=BUF.setdefault(mat,[[],[],0]); b[0].append(np.asarray(V,float)); n=b[2]; b[1]+= [tuple(i+n for i in f) for f in F]; b[2]+=len(V)
FB=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def box(m,c,s,rz=0,M=None):
    x,y,z=s[0]/2,s[1]/2,s[2]/2; V=np.array([(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)])
    if M is not None: V=V@np.array(M.to_3x3()).T
    if rz: a,b=math.cos(rz),math.sin(rz); V=V@np.array([[a,b,0],[-b,a,0],[0,0,1]])
    add(m,V+np.array(c),FB)
def beam(m,a,b,w,h=None,up=(0,0,1)):
    a,b=Vector(a),Vector(b); d=b-a; L=d.length
    if L<1e-5: return
    x=d.normalized(); u=Vector(up); y=u.cross(x)
    if y.length<1e-3: y=Vector((0,1,0)).cross(x)
    if y.length<1e-3: y=Vector((1,0,0))
    y.normalize(); z=x.cross(y); M=Matrix((x,y,z)).transposed(); box(m,(a+b)/2,(L,w,h or w),0,M)
def prism(m,P,z0,z1):
    n=len(P); V=[(p[0],p[1],z0) for p in P]+[(p[0],p[1],z1) for p in P]; add(m,V,[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
def lathe(m,c,prof,n=48,a0=0,a1=TAU,close=False):
    full=abs(a1-a0-TAU)<1e-6; k=n if full else n+1; V=[(c[0]+r*math.cos(a0+(a1-a0)*i/n),c[1]+r*math.sin(a0+(a1-a0)*i/n),c[2]+z) for i in range(k) for r,z in prof]; p=len(prof); F=[]
    for i in range(n):
        j=(i+1)%k if full else i+1
        for q in range(p if close else p-1): q2=(q+1)%p; F.append((i*p+q,j*p+q,j*p+q2,i*p+q2))
    add(m,V,F)
def cyl(m,c,r,h,n=32,r2=None):
    if c[2]<.2 and r>.2: BARE.append(circ(c[0],c[1],r+.02))
    r2=r if r2 is None else r2; lathe(m,c,[(0,0),(r,0),(r2,h),(0,h)],n)
def tube(m,P,r,n=8,closed=False):
    P=[Vector(p) for p in P]; k=len(P); V=[]; F=[]; up=Vector((0,0,1)); r=r if hasattr(r,'__len__') else [r]*k; pu=None
    for i,p in enumerate(P):
        t=((P[(i+1)%k] if closed or i<k-1 else p)-(P[i-1] if closed or i else p)).normalized(); u=pu-t*pu.dot(t) if pu else t.cross(up)
        if u.length<1e-3: u=t.cross(Vector((0,1,0)))
        u.normalize(); pu=u; w=t.cross(u)
        V+= [p+(u*math.cos(TAU*j/n)+w*math.sin(TAU*j/n))*r[i] for j in range(n)]
    for i in range(k if closed else k-1):
        a,b=i*n,((i+1)%k)*n; F+= [(a+j,a+(j+1)%n,b+(j+1)%n,b+j) for j in range(n)]
    if not closed: F+= [tuple(range(n-1,-1,-1)),tuple((k-1)*n+j for j in range(n))]
    add(m,V,F)
def ball(m,c,r,seg=16,sq=1): lathe(m,c,[(r*math.sin(math.pi*i/(seg//2)),-r*sq*math.cos(math.pi*i/(seg//2))) for i in range(seg//2+1)],seg)
# ---------- parts of buildings ----------
def wall(a,b,z0,z1,nx,nz,frame='metal',g='glass',t=.06,h=None):
    """a glass wall from a to b (2D) with nx x nz panes"""
    ax,ay=a; bx,by=b; L=math.hypot(bx-ax,by-ay); rz=math.atan2(by-ay,bx-ax); c=((ax+bx)/2,(ay+by)/2); box(g,(c[0],c[1],(z0+z1)/2),(L,.02,z1-z0),rz)
    for i in range(nx+1): k=i/nx; box(frame,(ax+(bx-ax)*k,ay+(by-ay)*k,(z0+z1)/2),(t,t*1.3,z1-z0),rz)
    for j in range(nz+1): box(frame,(c[0],c[1],z0+(z1-z0)*j/nz),(L,t*1.2,t),rz)
def room(x0,y0,x1,y1,z0,z1,nx,ny,nz,frame='metal',g='glass',t=.06):
    for a,b,n in (((x0,y0),(x1,y0),nx),((x1,y0),(x1,y1),ny),((x1,y1),(x0,y1),nx),((x0,y1),(x0,y0),ny)): wall(a,b,z0,z1,n,nz,frame,g,t)
def slab(m,x0,y0,x1,y1,z0,z1): box(m,((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),(x1-x0,y1-y0,z1-z0))
def rail(P,z,h=.38,closed=False,top='metal'):
    P=list(P)+([P[0]] if closed else [])
    for a,b in zip(P,P[1:]):
        L=math.hypot(b[0]-a[0],b[1]-a[1]); rz=math.atan2(b[1]-a[1],b[0]-a[0]); c=((a[0]+b[0])/2,(a[1]+b[1])/2); box('glassb',(c[0],c[1],z+h/2),(L,.02,h),rz); box(top,(c[0],c[1],z+h),(L+.03,.05,.035),rz)
        for i in range(max(2,int(L/.7)+1)): k=i/max(1,int(L/.7)); box(top,(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,z+h/2),(.03,.03,h),rz)
def stairs(m,p,ang,w,n,rise=.12,run=.24,z=0,side='stone'):
    """n steps going down from p (top edge) in direction ang"""
    c,s=math.cos(ang),math.sin(ang); BARE.append([(p[0]+c*u-s*v,p[1]+s*u+c*v) for u,v in ((0,-w/2),(n*run,-w/2),(n*run,w/2),(0,w/2))])
    for i in range(n): d=run*(i+.5); zt=z-rise*i-.006; box(m,(p[0]+c*d,p[1]+s*d,zt-rise*(n-i)/2-.0),(run*1.02,w,rise*(n-i)),ang)
def pool(P,z=.1,rim=.14,m='stone'):
    P=[tuple(p) for p in P]; n=len(P); O=offset(P,rim); BARE.append(offset(P,rim+.03)); prism('tile',P,z-.02,z); prism('water',P,z+.03,z+.05)
    for i in range(n):
        j=(i+1)%n; add(m,[(*P[i],z-.2),(*P[j],z-.2),(*O[j],z-.2),(*O[i],z-.2),(*P[i],z+.1),(*P[j],z+.1),(*O[j],z+.1),(*O[i],z+.1)],FB)
def area(P): return sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)))/2
def offset(P,d):
    n=len(P); s=1 if area(P)>0 else -1; out=[]
    for i in range(n):
        a,b,c=Vector(P[i-1]),Vector(P[i]),Vector(P[(i+1)%n]); e1=(b-a).normalized(); e2=(c-b).normalized(); n1=Vector((e1.y,-e1.x))*s; n2=Vector((e2.y,-e2.x))*s; m=(n1+n2); m=m/max(.5,(1+n1.dot(n2))); out.append(tuple(b+m*d))
    return out
def smooth(P,k=3):
    for _ in range(k): P=[q for i in range(len(P)) for a,b in [(P[i],P[(i+1)%len(P)])] for q in ((a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75))]
    return P
def inside(P,x,y):
    P=np.asarray(P); x=np.asarray(x); y=np.asarray(y); r=np.zeros(x.shape,bool); j=len(P)-1
    for i in range(len(P)):
        a,b=P[i],P[j]; c=((a[1]>y)!=(b[1]>y)); with_=np.where(c,(b[0]-a[0])*(y-a[1])/((b[1]-a[1]) or 1e-9)+a[0],-1e9); r^=c&(x<with_); j=i
    return r
# ---------- ground, rock and plants ----------
def ground(outline,seed=1,depth=4.6,bare=(),tip=(0,0),k=3):
    """plateau with a stone rim, grass, and the hanging rock. bare = polygons without grass blades"""
    rnd=random.Random(seed); O=smooth(outline,k); prism('stone',O,-.42,.0); prism('stone',offset(O,-.1),-.1,.06); G=offset(O,-.26); prism('grass',G,-.05,.09)
    LAWN.append((G,seed)); BARE.extend(bare)
    me=bpy.data.meshes.new('rock'); bm=bmesh.new(); cx=sum(p[0] for p in O)/len(O); cy=sum(p[1] for p in O)/len(O); rows=7
    for r in range(rows):
        t=r/(rows-1); f=(1-t)**.8*.93+.05; m=max(1,int(25*(1-t)**1.05)+1); size=(1.25-.45*t)*(1+.0*r)
        for ring in ((1,.55,.15) if r<4 else (1,.35)):
            mm=max(1,int(m*ring))
            for i in range(mm):
                q=O[int((i+rnd.random()*.7)/mm*len(O))%len(O)]; s=size*(.62+.5*rnd.random()); D=math.hypot(q[0]-cx,q[1]-cy); k2=ring*max(.02,f*(.95+.05*rnd.random())-(s*.93+.12)/D*(1 if ring==1 else 0)); px=cx+(q[0]-cx)*k2+tip[0]*t; py=cy+(q[1]-cy)*k2+tip[1]*t; pz=-.55-depth*(t**1.02)*.86-rnd.random()*.35; sz=s*(1.25+.8*rnd.random())
                pts=[]
                for _ in range(13): v=Vector((rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(0,1))).normalized(); pts.append(bm.verts.new((px+v.x*s*.95,py+v.y*s*.95,min(-.36,pz+v.z*sz))))
                bmesh.ops.convex_hull(bm,input=pts)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('rock',me); bpy.context.collection.objects.link(o); me.materials.append(mat('rock')); b=o.modifiers.new('b','BEVEL'); b.width=.05; b.segments=2; b.limit_method='ANGLE'; b.angle_limit=math.radians(22)
    return O
def mat(n):
    if n not in MATS: MATS[n]=SPEC[n]()
    return MATS[n]
def raw(name,m,V,F):
    me=bpy.data.meshes.new(name); me.from_pydata([],[],[]); n=len(V); k=F.shape[1]; me.vertices.add(n); me.vertices.foreach_set('co',np.asarray(V,np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,k,dtype=np.int32)); me.update(calc_edges=True); me.materials.append(mat(m)); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
LEAF=[]
def leaves(balls,m='leaf',per=900,size=.085,seed=1):
    """leaves on the outside of balls (x,y,z,r[,squash])"""
    g=np.random.default_rng(seed); Vs=[]
    for b in balls:
        x,y,z,r=b[:4]; sq=b[4] if len(b)>4 else .85; n=int(per*max(.12,r*r)); d=g.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1)[:,None]; lump=1+.13*np.sin(d[:,0]*7+seed)*np.cos(d[:,1]*6+z)+.08*np.sin(d[:,2]*9+x*3); p=d*(r*lump*g.uniform(.72,1.03,n))[:,None]*np.array([1,1,sq])+np.array([x,y,z])
        u=np.cross(d,g.normal(size=(n,3))); u/=np.linalg.norm(u,axis=1)[:,None]+1e-9; w=np.cross(d,u)+d*g.uniform(-.5,.6,n)[:,None]; s=size*g.uniform(.6,1.25,n)[:,None]; Vs.append(np.stack([p-u*s*.5,p+w*s*.35,p+u*s*.5+d*s*.25,p-w*s*.35],1))
        ball_core(m,x,y,z,r*.74,sq)
    V=np.concatenate(Vs).reshape(-1,3); raw('leaves',m,V,np.arange(len(V)).reshape(-1,4))
def ball_core(m,x,y,z,r,sq): ball(m,(x,y,z),r,14,sq)
def tree(x,y,h=2.2,r=.75,m='leaf',seed=1,z=.05):
    rnd=random.Random(seed); tube('bark',[(x,y,z),(x+.04,y,z+h*.3),(x-.03,y+.03,z+h*.62)],[.10*h/2.2,.075*h/2.2,.05*h/2.2]); B=[(x,y,z+h*.78,r)]
    for i in range(6): a=TAU*i/6+rnd.random(); B.append((x+math.cos(a)*r*.62,y+math.sin(a)*r*.62,z+h*(.62+.28*rnd.random()),r*(.5+.2*rnd.random())))
    leaves(B,m,1500,.1,seed)
def cypress(x,y,h=1.7,r=.27,seed=1): leaves([(x,y,.15+h*(i+.5)/7,r*(math.sin(math.pi*(.18+.8*(i+.3)/7))**.8),1.5) for i in range(7)],'cyp',2600,.07,seed); cyl('bark',(x,y,.05),.05,.3,8)
def bush(x,y,r=.3,m='leaf2',seed=1,z=.06,fl=None):
    rnd=random.Random(seed); B=[(x+rnd.uniform(-1,1)*r*.7,y+rnd.uniform(-1,1)*r*.7,z+r*.45,r*rnd.uniform(.6,.95)) for _ in range(4)]; leaves(B,m,2600,.075,seed)
    if fl: flowers(x,y,r*1.15,fl,10,z+r*.6,seed,r*.6)
def flowers(x,y,r,cols,n,z=.12,seed=1,dz=.04):
    rnd=random.Random(seed*7+3); cols=[cols] if isinstance(cols,str) else cols
    for _ in range(n): a=rnd.random()*TAU; q=r*math.sqrt(rnd.random()); ball(rnd.choice(cols),(x+math.cos(a)*q,y+math.sin(a)*q,z+rnd.uniform(0,dz)+.03),.045+.02*rnd.random(),8)
def hedge(P,r=.2,m='leaf2',seed=1,fl=None,z=.06):
    for i,(a,b) in enumerate(zip(P,P[1:])):
        L=math.hypot(b[0]-a[0],b[1]-a[1]); k=max(1,int(L/(r*1.5)))
        for j in range(k+1): bush(a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k,r,m,seed+i*17+j,z,fl)
def flag(x,y,w=.5,h=.4,rz=0,z=.1,m='pave'): box(m,(x,y,z),(w,h,.08),rz)
def paving(x0,y0,x1,y1,nx,ny,z=.1,gap=.025,m='pave'):
    BARE.append(rect(x0,y0,x1,y1))
    for i in range(nx):
        for j in range(ny): slab(m,x0+(x1-x0)*i/nx+gap/2,y0+(y1-y0)*j/ny+gap/2,x0+(x1-x0)*(i+1)/nx-gap/2,y0+(y1-y0)*(j+1)/ny-gap/2,z-.12,z+.03)
def decking(x0,y0,x1,y1,z=.2,n=None,h=.14,m='deck'):
    n=n or int((y1-y0)/.16)
    for j in range(n): slab(m,x0,y0+(y1-y0)*j/n+.008,x1,y0+(y1-y0)*(j+1)/n-.008,z-h,z)
def rect(x0,y0,x1,y1): return [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
def circ(x,y,r,n=28): return [(x+r*math.cos(TAU*i/n),y+r*math.sin(TAU*i/n)) for i in range(n)]
def sow(G,seed):
    g=np.random.default_rng(seed); xs=[p[0] for p in G]; ys=[p[1] for p in G]; n=52000; x=g.uniform(min(xs),max(xs),n); y=g.uniform(min(ys),max(ys),n); ok=inside(offset(G,-.05),x,y)
    for b in BARE: ok&=~inside(b,x,y)
    x,y=x[ok],y[ok]; n=len(x); a=g.uniform(0,TAU,n); h=g.uniform(.05,.12,n); w=.014; lean=g.normal(0,.04,(n,2)); V=np.empty((n,3,3)); V[:,0]=np.stack([x-w*np.cos(a),y-w*np.sin(a),np.full(n,.08)],1); V[:,1]=np.stack([x+w*np.cos(a),y+w*np.sin(a),np.full(n,.08)],1); V[:,2]=np.stack([x+lean[:,0],y+lean[:,1],.08+h],1)
    raw('blades','blade',V.reshape(-1,3),np.arange(3*n).reshape(-1,3))
def finish(rz=0,bevel=.014):
    for G,sd in LAWN: sow(G,sd)
    sharp={'glass','glassb','bridge','water','portal','holo','glow','line'}
    for m,(V,F,n) in BUF.items():
        me=bpy.data.meshes.new(m); me.from_pydata(np.concatenate(V).tolist(),[],F); me.validate(); me.materials.append(mat(m)); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38)); o=bpy.data.objects.new(m,me); bpy.context.collection.objects.link(o)
        if m not in sharp and bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=2; b.limit_method='ANGLE'; b.angle_limit=math.radians(50); b.harden_normals=False
    BUF.clear()
    if rz:
        e=bpy.data.objects.new('turn',None); bpy.context.collection.objects.link(e); e.rotation_euler=(0,0,rz)
        for o in bpy.context.collection.objects:
            if o.type=='MESH': o.parent=e
def render(path): bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
