"""Island 8: the laboratory. A tall cube of glass with shapes of light in it, pools with straight sides, a white road with a line of light, turquoise and ice-blue ground, crystals."""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from toon import *
import toon, kit, g7
PAINT={
 'grass':lambda: paint('grass','#33b396','#70d8ae','#13707a',.8,.15,.12,.5,.6,.7), 'grass2':lambda: paint('grass2','#9a86e6','#c9b6fb','#5540ac',.8,.15,.12,.5,.6,.7), 'grassd':lambda: paint('grassd','#2da68b','#62cca3','#12666f',.8,.15,.08,.8,.6,.7), 'grass2d':lambda: paint('grass2d','#8f7ade','#bba6f6','#4d389f',.8,.15,.08,.8,.6,.7),
 'tuft':lambda: paint('tuft','#7be0c0','#c9fbe4','#2a9a94',.8,.15,.05,2,.4,.3), 'rock':lambda: paint('rock','#7f86c4','#b9c3ee','#474a90',.85,.15,.13,.9,.6,.8),
 'leaf':lambda: paint('leaf','#1f9e8c','#6fdcb4','#0d5a66',.75,.2,.1,2.2,.8,.45), 'leaf2':lambda: paint('leaf2','#46b7c9','#a5eae6','#1f6f9c',.75,.2,.1,2.2,.8,.45), 'bark':lambda: paint('bark','#7a6f9c','#b0a6d0','#3f3866',.85,.15,.1,3),
 'path':lambda: paint('path','#b4c2e4','#cfdaf1','#7788bd',.6,.25,.05,1,.7,.4,isl=.035), 'pathe':lambda: paint('pathe','#7486b8','#8fa0cd','#4c5a94',.8,.1,.05,1.5), 'curb':lambda: paint('curb','#eef2fb','#ffffff','#a2addb',.5,.3,.03,1,.6,.3), 'wall8':lambda: paint('wall8','#c3cdea','#eef2fc','#7682bd',.6,.25,.05,1.2,.7,.4,isl=.05),
 'stone':lambda: paint('stone','#e3e9f7','#fbfcff','#98a4d4',.6,.25,.04,1.7,.7,.4), 'pave':lambda: paint('pave','#d3dcf0','#f3f6fd','#8b98c8',.7,.2,.04,1.4,.7,.3,isl=.05), 'deck':lambda: paint('deck','#d7e0f3','#f5f8fe','#8f9ccc',.6,.25,.04,1.4,.7,.3,isl=.05),
 'holo':lambda: kit.emit('holo','#4fe3ff',1.25,.72), 'holo2':lambda: kit.emit('holo2','#c58bff',1.3,.72), 'neon':lambda: kit.emit('neon','#5ff0ff',1.35), 'neonp':lambda: kit.emit('neonp','#c78cff',1.3), 'cry':lambda: paint('cry','#5fd8f2','#d2fbff','#2f7fd0',.18,.6,.05,1.2,.4,.3,glow=.28), 'cry2':lambda: paint('cry2','#a583f2','#e3d2ff','#5b3fc0',.18,.6,.05,1.2,.4,.3,glow=.28),
 'solar':lambda: paint('solar','#2f56b8','#5f93ea','#1c2f7c',.22,.6,.04,1,.5,.3,coat=.6), 'gl8':lambda: pane('gl8','#d8f3ff','#8fdcff',.13),
}
toon.SOFT|={'neonp','gl8'}
EDGE=lambda t: max(-1,min(1,1.55*math.cos(TAU*t)))      # sides with straight pieces and clear corners
CURB=((.60,-.02),(.60,.25),(.635,.285),(.80,.285),(.835,.25),(.84,-.02)); BLOCK=1.0; GAP=.03; WALL='wall8'; SQUARE=True
BLOOMS=['line','cryb','pink','line','yellow']; BEDS=(['line','blue'],['pink','line'],['cryb','line'])
PAINT['cryb']=lambda: paint('cryb','#38c7f0','#a8f0ff','#1f7cc4',.55,.3)
def lay(I,P,a,b,skip):
    ribbon('pathe',P,1.44,.05,.09); I.tiles('path',P,a,b,.72,1.16,.12,.07,.035); I.sideline('neon',P,.72,.055,.262,.03,skip)
def lip(sg): slab('stone',-.2,-.22,.2,.22,-.3,.34); slab('neon',-.21,-.23,.21,-.21,.1,.16)
def fence(I,P):
    """posts with panes of glass between them and a line of light"""
    at,L=I.along(P); n=max(1,round(L/1.0))
    for i in range(n+1): p=at(L*i/n); cyl('white',(p.x,p.y,p.z),.075,.5,12); ball('neon',(p.x,p.y,p.z+.53),.06,8)
    Q=[at(L*i/40) for i in range(41)]
    tube('white',[(p.x,p.y,p.z+.44) for p in Q],.035,8); V=[(p.x,p.y,p.z+h) for p in Q for h in (.08,.42)]; add('gl8',V,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(40)])
def crystal(x,y,z,h,r,m='cry',tilt=0,a=0):
    M=Matrix.Rotation(a,3,'Z')@Matrix.Rotation(tilt,3,'Y'); V=[]
    for q,zz in ((r*.72,-.1),(r,h*.18),(r*.86,h*.72)): V+=[tuple(M@Vector((q*math.cos(TAU*i/6),q*math.sin(TAU*i/6),zz))+Vector((x,y,z))) for i in range(6)]
    V.append(tuple(M@Vector((0,0,h))+Vector((x,y,z)))); add(m,V,[tuple(range(5,-1,-1))]+[(k*6+i,k*6+(i+1)%6,k*6+6+(i+1)%6,k*6+6+i) for k in (0,1) for i in range(6)]+[(12+i,12+(i+1)%6,18) for i in range(6)])
def cluster(s=1,m='cry',m2='cry2',seed=1):
    rnd=random.Random(seed); crystal(0,0,0,1.0*s,.21*s,m,.08,1)
    for i in range(5): a=TAU*i/5+rnd.random()*.6; crystal(.24*s*math.cos(a),.24*s*math.sin(a),0,s*rnd.uniform(.38,.72),s*rnd.uniform(.10,.15),[m,m2][i%2],rnd.uniform(.3,.55),a)
def tree(k):
    """0-1: a crown cut to a cube, 2: two cubes, 3: a big crystal"""
    if k==3: cluster(2.3,'cry','cry2',4); rocks([(-.75,-.3,.24),(.7,.25,.2)],3); return
    rnd=random.Random(k); tube('bark',[(0,0,-.1),(.02,0,.4),(-.02,0,1.1)],[.2,.14,.12],12); m=['leaf','leaf2','leaf'][k]
    def cube(c,s): 
        V=[];Fc=[];n=9
        for ax in range(3):
            for sg in (-1,1):
                b=len(V)
                for i in range(n+1):
                    for j in range(n+1):
                        u,v=2*i/n-1,2*j/n-1; p=[0,0,0]; p[ax]=sg; p[(ax+1)%3]=u; p[(ax+2)%3]=v; w=Vector(p); q=w.copy(); L=(abs(w.x)**7+abs(w.y)**7+abs(w.z)**7)**(1/7); q/=L; h=1+.09*(noise.noise(w*2.6+Vector((k*3,c[2]*5,0)))); V.append((c[0]+q.x*s*h,c[1]+q.y*s*h,c[2]+q.z*s*h))
                Fc+=[tuple(b+x for x in ((i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) if sg>0 else (i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j,i*(n+1)+j))) for i in range(n) for j in range(n)]
        mesh('crown',m,V,Fc)
    if k==2: cube((0,0,1.35),.72); cube((.05,0,2.45),.48)
    else: cube((0,0,1.75),.92)
def bush(k):
    if k==3: cluster(.75,'cry2','cry',9); return
    rnd=random.Random(k); clump(['leaf','leaf2','leaf'][k%3],[(0,0,.26,.46,.8),(.36,.05,.18,.32,.8),(-.34,-.05,.18,.32,.8)],k+3,k=4,lump=.08)
    for i in range(5): a=TAU*i/5+k; ball('line' if k%2 else 'cryb',(.36*math.cos(a),.3*math.sin(a),.42+.1*math.sin(i*2)),.06,8)
def bushf(k,c): cluster(.7,'cry','cry2',k) if k==4 else bush(1)
def stones(k): cluster(.42,'cry' if k==3 else 'cry2','cry2',k); rocks([(.36,-.1,.17)],k)
def swim():
    """a little boat with a sensor"""
    lathe('white',(0,0,.0),[(0,.0),(.2,.0),(.34,.16),(.3,.2),(0,.16)],20); ball('orange',(0,0,.26),.15,12); tube('ink',[(0,0,.3),(0,0,.62)],.025,6); ball('neon',(0,0,.65),.06,8)
def under(I,O):
    """crystals in the rock below the gate"""
    for x,z,s,k in ((-I.HW*.55,-2.0,1.5,3),(I.HW*.5,-2.6,1.7,7),(-.6,-3.9,1.6,5)): shard(x,min(q[1] for q in O if abs(q[0]-x)<1.3)-(.95 if z>-3 else .2),z,s,k)
def shard(x,y,z,s,k):
    for i in range(6): u=(i-2.5)/2.5; crystal(x+.3*s*u,y,z+.1*s*math.cos(u*2),s*(1.0-.5*abs(u)+.1*(i*k%3)),s*(.13+.02*(i%3)),['cry','cry2'][i%2],.55+.3*abs(u)+.12*(i%2),-PI/2+1.25*u)
def front(I,s,cl):
    """and some at the foot of the terrace"""
    for x,m,n,k in ((-I.HW+5.2,.62,'cry',2),(-I.HW+6.6,.45,'cry2',6)): I.push(s*x,I.F-1.05,.1); cluster(m,n,'cry2' if n=='cry' else 'cry',k); pop()
def cubewire(c,s,m,r=.035,rz=.4,tilt=.35):
    M=Matrix.Rotation(rz,3,'Z')@Matrix.Rotation(tilt,3,'X'); P=[tuple(M@Vector((x*s,y*s,z*s))+Vector(c)) for x in (-1,1) for y in (-1,1) for z in (-1,1)]
    for a in range(8):
        for b in range(a+1,8):
            if bin(a^b).count('1')==1: tube(m,[P[a],P[b]],r,6)
    for p in P: ball(m,p,r*2.1,8)
def octa(c,s,m,r=.035):
    P=[(s,0,0),(-s,0,0),(0,s,0),(0,-s,0),(0,0,s*1.25),(0,0,-s*1.25)]; P=[(c[0]+x*.9-y*.4,c[1]+x*.4+y*.9,c[2]+z) for x,y,z in P]
    for a,b in ((0,2),(2,1),(1,3),(3,0),*((i,4) for i in range(4)),*((i,5) for i in range(4))): tube(m,[P[a],P[b]],r,6)
def globe(c,r,m,w=.028):
    for i in range(4): a=PI*i/4; tube(m,[(c[0]+r*math.cos(t)*math.cos(a),c[1]+r*math.cos(t)*math.sin(a),c[2]+r*math.sin(t)) for t in [TAU*j/32 for j in range(32)]],w,6,True)
    for z in (-.5,0,.5): q=r*math.sqrt(1-z*z); tube(m,[(c[0]+q*math.cos(TAU*j/32),c[1]+q*math.sin(TAU*j/32),c[2]+z*r) for j in range(32)],w,6,True)
DOOR=(0,2.1); TURN=-.30
def house():
    """the cube: 4.2 m wide, 5.6 m high, with a lower wing"""
    x0,x1,y0,y1=-1.9,2.3,-1.1,2.7; z0=.4; H=5.5; f='white'
    rslab('stone',x0-2.9,y0-1.0,x1+.6,y1+.4,-.1,.22,.3); rslab('white',x0-2.6,y0-.4,x1+.3,y1+.2,.2,z0,.2)
    slab('neon',x0-2.62,y0-.42,x1+.32,y0-.40,.27,.33)
    # floors, walls that glow at the back, and what is in there
    slab('deck',x0,y0,x1,y1,z0,z0+.05); slab('white',x0+.1,y0+1.7,x1-.1,y1-.1,2.95,3.08); slab('warmw',x0+.05,y1-.1,x1-.05,y1-.05,z0,H); slab('warmw',x0+.05,y0+.1,x0+.1,y1,z0,H)
    for z in (1.15,1.7,3.7): slab('white',x0+.5,y1-.5,x1-1.2,y1-.1,z,z+.07)
    for i in range(9): c=['red','blue','mint','yellow','lilac'][i%5]; q=x0+.7+.27*i; cyl(c,(q,y1-.3,1.22),.08,.22+.05*(i%3),10); (flaskg(q,y1-.3,1.77,.1,['liquid','liquid2'][i%2],.8,i) if i%2 else None); cyl(['mint','lilac','yellow'][i%3],(q,y1-.3,3.77),.08,.24,10)
    rslab('white',x0+.6,.5,x0+2.2,1.15,1.05,1.17,.08); [cyl('metal',(x0+.8+1.2*i,.8,z0),.09,.66,10) for i in (0,1)]; flaskg(x0+.95,.8,1.17,.24,'liquid',.8,3); flaskg(x0+1.55,.85,1.17,.2,'liquid2',.9,4); cyl('orange',(x0+1.95,.7,1.17),.08,.3,12)
    cubewire((-.55,.6,3.95),.62,'neon',.045); globe((1.25,.9,4.25),.55,'neonp',.034); octa((1.25,-.1,2.35),.45,'neon',.04); [ball('lamp',(-.55,.6,3.95),.12,10),ball('holo2',(1.25,.9,4.25),.2,12)]
    # the glass and its frame
    for a,b in (((x0,y0),(x1,y0)),((x1,y0),(x1,y1))):
        nx=3; ax,ay=a; bx,by=b; L=math.hypot(bx-ax,by-ay); rz=math.atan2(by-ay,bx-ax)
        for i in range(3):
            for j in range(3):
                if j==0 and i==1 and ay==by: continue
                u0,u1=i/3,(i+1)/3; w0,w1=z0+(H-z0)*j/3,z0+(H-z0)*(j+1)/3; c=((u0+u1)/2); box('glass',(ax+(bx-ax)*c,ay+(by-ay)*c,(w0+w1)/2),(L/3,.03,w1-w0),rz)
        for i in (1,2): c=i/3; box('roof',(ax+(bx-ax)*c,ay+(by-ay)*c,(z0+H)/2),(.12,.14,H-z0),rz)
        for j in (1,2): box('roof',((ax+bx)/2,(ay+by)/2,z0+(H-z0)*j/3),(L,.14,.12),rz)
    for x,y in ((x0,y0),(x1,y0),(x0,y1),(x1,y1)): rslab(f,x-.2,y-.2,x+.2,y+.2,z0,H,.07)
    for x in (x0,x1): slab('neon',x-.03 if x<0 else x-.03,y0-.215,x+.03,y0-.2,z0+.2,H-.1)
    # door
    dx=(x0+x1)/2; slab('white',dx-.78,y0-.2,dx-.58,y0+.15,z0,2.12); slab('white',dx+.58,y0-.2,dx+.78,y0+.15,z0,2.12); slab('white',dx-.78,y0-.2,dx+.78,y0+.15,1.98,2.2); [slab('neon',dx+q-.03,y0-.215,dx+q+.03,y0-.19,z0+.1,2.05) for q in (-.68,.68)]; slab('neon',dx-.68,y0-.215,dx+.68,y0-.19,2.06,2.12); [(box('gl8b',(dx+q*.29,y0-.05,1.2),(.5,.05,1.55)), box('line',(dx+q*.09,y0-.1,1.15),(.04,.04,.5))) for q in (-1,1)]; rslab('blue',dx-.55,y0-.75,dx+.55,y0-.2,z0-.02,z0+.03,.1)
    # roof: a fat edge, solar panels, the eight in light
    rslab(f,x0-.45,y0-.45,x1+.45,y1+.4,H,H+.42,.35); rslab('roof',x0-.52,y0-.52,x1+.52,y1+.47,H+.12,H+.27,.38)
    for i in range(3):
        for j in range(3): rslab('solar',x0+.05+1.40*i,y0+.75+.98*j,x0+1.32+1.40*i,y0+1.62+.98*j,H+.4,H+.52,.07)
    rslab(f,dx-1.05,y0-.42,dx+1.05,y0+.3,H+.4,H+.58,.15); text('8',dx,y0-.04,H+.5,2.2,'yellow',.2)
    # the wing with a roof garden
    wx0,wx1,wy0,wy1=x0-2.35,x0-.1,.0,2.6; wh=2.5; slab('deck',wx0,wy0,wx1,wy1,z0,z0+.05); slab('warmw',wx0+.05,wy1-.1,wx1,wy1-.05,z0,wh)
    for i in range(2): box('glass',(wx0+(wx1-wx0)*(i+.5)/2,wy0,(z0+wh)/2),((wx1-wx0)/2,.03,wh-z0))
    for x in (wx0,(wx0+wx1)/2): rslab(f,x-.13,wy0-.13,x+.13,wy0+.13,z0,wh,.05)
    box('roof',((wx0+wx1)/2,wy0,1.5),(wx1-wx0,.12,.1)); lathe('white',(wx0+.75,1.0,z0),[(0,0),(.4,0),(.32,.7),(0,.7)],20); ball('holo',(wx0+.75,1.0,1.55),.3,16); box('lilac',(wx0+1.6,1.2,.95),(.5,.5,1.0),.2)
    rslab(f,wx0-.35,wy0-.4,wx1+.1,wy1+.3,wh,wh+.34,.25); rslab('grass',wx0-.12,wy0-.15,wx1-.1,wy1+.05,wh+.32,wh+.44,.2)
    for x,y,k in ((wx0+.4,wy0+.4,3),(wx0+1.2,wy1-.4,0),(wx0+.4,wy1-.5,1)): push(x,y,wh+.42,0,.85); bush(k); pop()
    slab('neon',wx0-.36,wy0-.42,wx1+.1,wy0-.40,wh+.13,wh+.19)
    glowlight(-.55,.4,3.6,60,(.45,.9,1),.4); glowlight(1.2,.6,4.2,45,(.8,.6,1),.4); glowlight(.2,.6,1.8,85); glowlight(wx0+1,1,1.8,50); glowlight(dx,y0-.6,1.2,14)
def gate(name='Åk 8'):
    for x in (-1.9,1.9): rslab('stone',x-.6,-.55,x+.6,.55,0,.42,.1); rslab('white',x-.38,-.38,x+.38,.38,.42,3.5,.08); slab('neon',x-.05,-.40,x+.05,-.375,.6,3.3); slab('roof',x-.43,-.43,x+.43,.43,.42,.6)
    rslab('white',-2.45,-.42,2.45,.42,3.3,3.78,.1); slab('neon',-2.3,-.44,2.3,-.415,3.36,3.42)
    slab('gl8',-1.35,-.52,1.35,-.42,3.45,4.75); [tube('neon',q,.045,8) for q in ([(-1.4,-.5,3.5),(1.4,-.5,3.5)],[(-1.4,-.5,4.8),(1.4,-.5,4.8)],[(-1.4,-.5,3.5),(-1.4,-.5,4.8)],[(1.4,-.5,3.5),(1.4,-.5,4.8)])]
    slab('ink',-1.33,-.45,1.33,-.38,3.5,4.75); text(name,0,-.62,3.8,1.0,'yellow',.1,bev=.02)
    cubewire((-1.95,0,4.35),.3,'neon',.04); octa((1.95,0,4.4),.34,'neonp',.04)
YARD=(lambda: tesla(),lambda: cluster(1.1,'cry2','cry',5))
def tesla():
    cyl('white',(0,0,0),.4,.2,20); cyl('metal',(0,0,.2),.15,.9,14); [lathe('orange',(0,0,.32+.17*i),[(.16,0),(.24,.05),(.16,.1)],20) for i in range(4)]; lathe('white',(0,0,1.2),[(.12*math.cos(t)+.26,.12*math.sin(t)) for t in [TAU*i/12 for i in range(12)]],24,close=True)
    for a in (.4,2.2,4.0): tube('neon',[(.36*math.cos(a),.36*math.sin(a),1.25),(.55*math.cos(a+.2),.55*math.sin(a+.2),1.5),(.6*math.cos(a),.6*math.sin(a),1.62),(.85*math.cos(a+.15),.85*math.sin(a+.15),1.95)],.022,5)
# ---------- landmarks, from the lessons of grade 8 ----------
def base(w,d,h=.22,m='stone'): rslab(m,-w,-d,w,d,0,h,.14)
def powers():
    """1, 8 and 27: the third powers in small cubes"""
    base(1.55,.75); u=.36
    for n,x,c in ((1,-1.2,('yellow','orange')),(2,-.45,('mint','blue')),(3,.75,('lilac','pink'))):
        for i in range(n):
            for j in range(n):
                for k in range(n): box(c[(i+j+k)%2],(x+(i-(n-1)/2)*u,(j-(n-1)/2)*u,.22+u*(k+.5)),(u*.94,u*.94,u*.94))
def speed():
    """a speedometer"""
    base(1.0,.5); prism('white',[(-.25,-.2),(.25,-.2),(.25,.2),(-.25,.2)],.2,.7); D=[(1.05*math.cos(a),1.05*math.sin(a)) for a in [PI*i/40*1.24-.12*PI for i in range(41)]]
    M=lambda P,y,z=1.35: [(x,y,z+q) for x,q in P]
    for P,y0,y1,m in ((D,-.12,.2,'ink'),([(x*.86,y*.86) for x,y in D],-.18,-.1,'white')): n=len(P); add(m,M(P,y0)+M(P,y1),[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)])
    for i in range(9): a=PI*(1.1-1.2*i/8); c=['mint','mint','mint','yellow','yellow','orange','orange','red','red'][i]; box(c,(.72*math.cos(a),-.2,1.35+.72*math.sin(a)),(.2,.05,.13),0,Matrix.Rotation(-a,3,'Y'))
    beam('red',(-.1,-.24,1.28),(.42,-.24,1.85),.09,.06); ball('ink',(0,-.24,1.35),.13,14)
def coins():
    """savings that grow"""
    base(1.35,.6)
    for i,n in enumerate((2,4,7,11)):
        for k in range(n): cyl('gold',(-1.0+.66*i+.02*math.sin(k*3),.02*math.cos(k*5),.22+.13*k),.27,.115,20)
    x,z=.98,.22+.13*11; tube('leaf',[(x,0,z),(x+.02,0,z+.25)],.035,6); [ball('mint',(x+sg*.13,0,z+.32),.13,10,.6) for sg in (-1,1)]
def graph():
    """a straight line in a system of coordinates"""
    base(1.25,.4); slab('ink',-1.15,-.03,1.15,.06,.35,2.35); slab('white',-1.25,-.06,1.25,.1,.22,.38); slab('white',-1.25,-.06,1.25,.1,2.32,2.48); [slab('white',x-.07,-.06,x+.07,.1,.3,2.4) for x in (-1.2,1.2)]
    for i in range(1,6): tube('metal',[(-1.15+.383*i,-.05,.4),(-1.15+.383*i,-.05,2.3)],.012,4); tube('metal',[(-1.15,-.05,.35+.33*i),(1.15,-.05,.35+.33*i)],.012,4)
    tube('line',[(-.77,-.07,.4),(-.77,-.07,2.28)],.03,6); tube('line',[(-1.1,-.07,.68),(1.1,-.07,.68)],.03,6); tube('neon',[(-1.05,-.1,.72),(1.0,-.1,2.2)],.05,8); [ball('yellow',(-1.05+2.05*t,-.12,.72+1.48*t),.1,12) for t in (.14,.51,.88)]
def dots():
    """a pattern that grows: 1, 4, 9"""
    base(1.75,.5)
    for n,x in ((1,-1.45),(2,-.65),(3,.75)):
        for i in range(n):
            for k in range(n): ball(['orange','yellow','mint'][max(i,k)],(x+(i-(n-1)/2)*.44,0,.42+.42*k),.2,14)
def pyth():
    """the squares on the sides of a right triangle, 3-4-5"""
    u=.3; A,B,C=(0,0),(4*u,0),(0,3*u); 
    push(-.75,-.35,.1); prism('yellow',[A,B,C],0,.2)
    def sq(o,ex,ey,n,m):
        for i in range(n):
            for j in range(n): p=[(o[0]+ex[0]*(i+a)*u+ey[0]*(j+b)*u,o[1]+ex[1]*(i+a)*u+ey[1]*(j+b)*u) for a,b in ((.04,.04),(.96,.04),(.96,.96),(.04,.96))]; p=p if area(p)>0 else p[::-1]; prism(m[(i+j)%2],p,0,.26)
    sq((0,0),(1,0),(0,-1),4,('blue','roof')); sq((0,0),(0,1),(-1,0),3,('red','orange')); h=(-.8,.6); g=(.6,.8); sq((4*u,0),h,g,5,('mint','bmint')); pop()
def solids():
    """a prism and a cylinder filled to different heights"""
    base(1.4,.65); cyl('flask',(-.75,0,.22),.52,1.75,32); cyl('liquid',(-.75,0,.24),.47,1.15,32); tube('white',[(-.75+.53*math.cos(TAU*i/32),.53*math.sin(TAU*i/32),1.98) for i in range(32)],.045,6,True)
    P=[(.15,-.5),(1.25,-.5),(.7,.5)]; prism('flask',P,.22,2.2); prism('liquid2',offset(P,-.05),.24,1.0); [tube('white',[(x,y,.22),(x,y,2.2)],.04,6) for x,y in P]; tube('white',[(x,y,2.2) for x,y in P],.045,6,True)
def similar():
    """the same figure in three sizes"""
    for i,(x,s,m) in enumerate(((-1.25,.45,'yellow'),(-.45,.75,'orange'),(.75,1.2,'red'))): prism(m,[(x-s*.55,-s*.35),(x+s*.55,-s*.35),(x+s*.55,s*.35),(x-s*.55,s*.35)],0,s*.85); lathe('white',(x,0,s*.85),[(0,0),(s*.85,0),(0,s*.7)],4,PI/4,PI/4+TAU); slab('ink',x-s*.14,-s*.36,x+s*.14,-s*.33,0,s*.45)
def boxplot():
    base(1.45,.4); slab('white',-1.4,-.05,1.4,.08,.2,2.0); slab('ink',-1.3,-.08,1.3,-.04,.32,1.88); tube('line',[(-1.1,-.12,1.15),(1.1,-.12,1.15)],.035,6); [tube('line',[(x,-.12,.9),(x,-.12,1.4)],.035,6) for x in (-1.1,1.1)]; box('mint',(-.02,-.13,1.15),(1.05,.12,.75)); box('yellow',(.12,-.2,1.15),(.09,.08,.75)); [tube('metal',[(-1.1+.44*i,-.1,.42),(-1.1+.44*i,-.1,.56)],.02,5) for i in range(6)]
def treed():
    """a tree of chances"""
    base(1.2,.45); P={'a':(0,2.3),'b':(-.65,1.4),'c':(.65,1.4),'d':(-1.0,.5),'e':(-.35,.5),'f':(.35,.5),'g':(1.0,.5)}
    for a,b in ('ab','ac','bd','be','cf','cg'): tube('white',[(P[a][0],0,P[a][1]),(P[b][0],0,P[b][1])],.05,8)
    for k,m in zip('abcdefg',('yellow','red','blue','red','blue','red','blue')): ball(m,(P[k][0],0,P[k][1]),.27 if k<'d' else .22,18)
def bus():
    rslab('red',-1.45,-.55,1.2,.55,.28,1.0,.2); rslab('white',-1.4,-.52,1.15,.52,.95,1.75,.18); rslab('red',-1.43,-.55,1.18,.55,1.7,1.88,.2)
    for i in range(4): slab('ink',-1.25+.6*i,-.545,-.8+.6*i,-.5,1.1,1.6)
    slab('ink',1.13,-.42,1.17,.42,1.05,1.62); [ball('lamp',(1.2,y,.62),.09,10) for y in (-.35,.35)]; [push(x,-.5,.3) or cyl2('ink',.28,.16) or pop() for x in (-.85,.65)]
    tube('ink',[(1.75,-.5,0),(1.75,-.5,1.9)],.05,8); rslab('blue',1.45,-.56,2.05,-.44,1.55,2.15,.05); text('H',1.75,-.58,1.68,.42,'line',.02)
def cyl2(m,r,w):
    """a wheel that stands"""
    n=24; V=[(r*math.cos(TAU*i/n),y,r*math.sin(TAU*i/n)) for y in (-w/2,w/2) for i in range(n)]; add(m,V,[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)]); q=r*.45; V=[(q*math.cos(TAU*i/n),y,q*math.sin(TAU*i/n)) for y in (-w/2-.03,w/2) for i in range(n)]; add('white',V,[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)])
def mirror():
    """the mirror of the short story"""
    base(.75,.4); P=[(.62*math.cos(TAU*i/40),0,1.45+.95*math.sin(TAU*i/40)) for i in range(40)]; n=40; add('gl8b',[(x*.98,.0,1.45+(z-1.45)*.98) for x,_,z in P],[tuple(range(n))]); tube('brass',P,.1,12,True); ball('brass',(0,0,2.5),.17,14); [ball('brass',(sg*.62,0,.75),.12,12) for sg in (-1,1)]; tube('brass',[(-.4,0,.2),(-.55,0,.75)],.07,8); tube('brass',[(.4,0,.2),(.55,0,.75)],.07,8); beam('line',(-.3,-.03,1.1),(.15,-.03,2.0),.09,.02); beam('line',(.0,-.03,1.0),(.3,-.03,1.6),.05,.02)
PAINT['gl8b']=lambda: paint('gl8b','#8fd8f7','#dff8ff','#4d8fd6',.1,.6,.05,1,.3,.3,glow=.2)
def vet():
    """a dog on the table of the vet"""
    base(1.2,.55); [cyl('metal',(x,0,.2),.08,.55,10) for x in (-.8,.8)]; rslab('white',-1.15,-.5,1.15,.5,.72,.88,.12)
    c='cream'; ball(c,(-.15,0,1.28),.36,18,.85); ball(c,(.15,0,1.32),.33,18,.9); [tube(c,[(x,y,1.2),(x+.02,y,.9)],.1,8) for x in (-.35,.3) for y in (-.17,.17)]; ball(c,(.52,-.05,1.72),.33,18,.95); ball('white',(.76,-.12,1.62),.17,12,.8); ball('ink',(.9,-.15,1.67),.06,8); [ball('ink',(.72,-.05+q,1.84),.045,8) for q in (-.2,.12)]; [ball('orange',(.42,y,1.82),.15,12,1.5) for y in (-.33,.24)]; tube(c,[(-.48,0,1.4),(-.7,0,1.65),(-.72,0,1.85)],[.09,.07,.05],8); tube('red',[(.36+.0,-.25+.5*i/8,1.45+.05*math.sin(PI*i/8)) for i in range(9)],.05,6)
    tube('metal',[(-1.0,.35,.85),(-1.0,.35,2.3)],.05,8); rslab('mint',-1.35,.29,-.65,.41,1.9,2.6,.06); box('line',(-1.0,.27,2.25),(.46,.03,.15)); box('line',(-1.0,.27,2.25),(.15,.03,.46))
def phone():
    """a telephone as big as a door, with an hourglass: screen time"""
    base(.8,.45); push(0,0,.2); V=rr(-.62,0,.62,2.35,.18); n=len(V); y0,y1=-.1,.12; add('ink',[(x,y0,z) for x,z in V]+[(x,y1,z) for x,z in V],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)]); slab('blue',-.53,-.13,.53,-.09,.2,2.15)
    for i in range(3):
        for j in range(4): slab(['yellow','mint','red','lilac','orange','pink'][(i+j*2)%6],-.44+.32*i,-.17,-.2+.32*i,-.12,.35+.42*j,.62+.42*j)
    pop()
    for z,h in ((.2,.08),(1.12,.08)): cyl('brass',(1.15,-.1,z),.3,h,20)
    lathe('flask',(1.15,-.1,.28),[(.22,0),(.22,.12),(.04,.42),(.22,.72),(.22,.84)],20); lathe('yellow',(1.15,-.1,.29),[(0,0),(.19,0),(.12,.16),(0,.22)],16); lathe('yellow',(1.15,-.1,.29),[(0,.44),(.03,.44),(.13,.6),(0,.6)],16)
def lighthouse():
    """the sea of the poem"""
    rocks([(-.6,-.35,.34),(.7,-.2,.3),(.1,-.6,.28),(-.2,.5,.4)],4)
    for i in range(5): r0,r1=.62-.06*i,.62-.06*(i+1); lathe(['white','red'][i%2],(0,0,.15+.46*i),[(0,0),(r0,0),(r1,.46),(0,.46)],28)
    cyl('ink',(0,0,2.45),.5,.1,24); cyl('lamp',(0,0,2.55),.22,.42,14); [tube('ink',[(.3*math.cos(a),.3*math.sin(a),2.55),(.3*math.cos(a),.3*math.sin(a),2.98)],.025,5) for a in [TAU*i/6 for i in range(6)]]; lathe('red',(0,0,2.96),[(0,0),(.42,0),(0,.42)],24); ball('brass',(0,0,3.42),.07,10); slab('ink',-.14,-.6,.14,-.52,.2,.7)
    for i in range(12): a=TAU*i/12; ball('foam',(1.0*math.cos(a),.75*math.sin(a)-.1,.05),.17,10,.5)
def talk():
    """two chairs and a microphone: the interview with grandfather"""
    for x,c,rz in ((-.85,'blue',.5),(.95,'orange',-.5)):
        push(x,.1,0,rz); rslab(c,-.42,-.38,.42,.38,.18,.55,.1); box(c,(0,.33,.85),(.84,.2,1.1)); [box(c,(sg*.45,0,.6),(.18,.74,.5)) for sg in (-1,1)]; [cyl('woodz',(a*.32,b*.28,0),.05,.2,8) for a in (-1,1) for b in (-1,1)]; pop()
    cyl('ink',(.05,-.5,0),.24,.07,18); tube('ink',[(.05,-.5,.05),(.05,-.5,1.25)],.035,8); ball('metal',(.05,-.5,1.42),.17,14,1.25); cyl('ink',(.05,-.5,1.2),.09,.12,12); tube('neon',[(.05+.3*math.cos(a),-.5,1.42+.3*math.sin(a)) for a in [-.7+.2*i for i in range(8)]],.025,5); tube('neon',[(.05-.3*math.cos(a),-.5,1.42+.3*math.sin(a)) for a in [-.7+.2*i for i in range(8)]],.025,5)
SHEET={'powers':(2.6,1.8,2.1,.8,-.25,powers),'speed':(2.4,1.4,2.6,.7,-.2,speed),'coins':(2.5,1.7,2.2,.7,-.2,coins),'graph':(2.8,1.5,2.4,.6,-.25,graph),'dots':(2.6,1.7,1.7,.7,-.2,dots),'pyth':(2.2,1.9,1.6,1.3,-.2,pyth),'solids':(2.6,1.7,2.3,.8,-.2,solids),
 'similar':(2.4,1.8,2.0,.8,-.25,similar),'boxplot':(2.8,1.7,2.1,.6,-.25,boxplot),'treed':(2.6,1.5,2.4,.7,-.2,treed),'bus':(2.9,2.4,2.3,.9,-.25,bus),'mirror':(2.6,1.2,2.6,.6,-.2,mirror),'vet':(2.8,1.6,2.6,.8,-.25,vet),'phone':(2.6,1.8,2.5,.6,-.3,phone),'fyr':(3.2,1.3,3.1,.8,0,lighthouse),'talk':(2.0,1.8,1.6,.9,0,talk)}
CAM=dict(scale=13.4,cz=1.15)
def outside(Y):
    O=[(-4.9,-2.9),(-2.6,-4.0),(2.2,-4.1),(4.8,-3.1),(5.3,-.2),(4.6,2.9),(1.6,3.9),(-3.4,3.7),(-5.2,1.6)]; G=land(O,3,5.0); push(.55,.35,0); house(); pop()
    a=rr(-4.4,-2.95,-1.15,-1.45,.3); b=rr(3.35,-1.75,4.75,1.6,.3); tpool(a,seed=2); tpool(b,seed=5); push(-3.2,-2.2,.15); swim(); pop(); globe((3.95,.0,1.0),.42,'neonp',.03); cyl('white',(4.05,0,.1),.12,.45,12)
    slabs(-.35,-3.75,1.85,-1.75,3,3,.1,3); [slab('neon',x-.03,-3.7,x+.03,-1.8,.1,.2) for x in (-.42,1.92)]; Y.spill((-4.05,-3.12),(-3.1,-3.55)); Y.landing(.75,-4.05)
    for x,y,s,k,q in ((-4.35,2.35,1.05,0,.3),(-4.7,.3,.75,2,.2),(3.85,2.75,.95,1,.5),(4.7,-2.5,.42,3,0)): Y.tree(x,y,.08,s,k,q)
    for i,(x,y,s) in enumerate(((-4.75,-.75,.8),(2.6,3.3,.8),(5.0,.9,.6),(2.75,-3.2,.8),(-2.9,3.4,.8),(4.55,-1.95,.6))): Y.bush(x,y,.1,s,i%4,i)
    push(2.75,-2.6,.1); cluster(1.0,'cry2','cry',5); pop(); push(-4.6,-3.0+.6,.1); pop(); push(3.3,-3.2,.1,.2,.8); tesla(); pop()
    for x,z,s,k in ((-2.7,-2.9,1.3,3),(2.6,-2.3,1.5,7),(.6,-4.4,1.2,5)): shard(x,-3.35+(.9 if z<-4 else 0),z,s,k)
    Y.meadow(G,[rr(-4.6,-1.8,3.6,3.6,.3),rect(-.5,-4,2.0,-1.6),offset(a,.35),offset(b,.35)],BLOOMS,60,22)
