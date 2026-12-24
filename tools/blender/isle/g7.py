import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from toon import *
import toon
def duck(x,y,z,s=.22,a=0):
    ball('yellow',(x,y,z+s*.5),s,14,.72); ball('yellow',(x+s*.62*math.cos(a),y+s*.62*math.sin(a),z+s*1.35),s*.6,14); ball('orange',(x+s*1.2*math.cos(a),y+s*1.2*math.sin(a),z+s*1.28),s*.24,10,.5)
    for q in (-.5,.5): ball('ink',(x+s*1.08*math.cos(a+q),y+s*1.08*math.sin(a+q),z+s*1.55),s*.09,8)
def scale(x,y,s=1.0,z=.1):
    """the balance of equations: x on one side, weights on the other"""
    cyl('stone',(x,y,z),.62*s,.16,24); cyl('brass',(x,y,z+.16),.4*s,.1,24); tube('brass',[(x,y,z+.2),(x,y,z+1.75*s)],[.13*s,.09*s],12); ball('brass',(x,y,z+1.82*s),.16*s,14); t=.10; A=(x-1.0*s,y,z+(1.68+t)*s); B=(x+1.0*s,y,z+(1.68-t)*s); tube('brass',[A,(x,y,z+1.72*s),B],.075*s,10)
    for (px,py,pz),kind in ((A,0),(B,1)):
        for a in (0,TAU/3,2*TAU/3): tube('ink',[(px,py,pz),(px+.42*s*math.cos(a),py+.42*s*math.sin(a),pz-.78*s)],.014*s,5)
        lathe('brass',(px,py,pz-.8*s),[(0,-.12*s),(.3*s,-.09*s),(.5*s,.04*s),(.46*s,.06*s),(.28*s,-.03*s),(0,-.05*s)],28)
        if kind==0: box('lilac',(px,py,pz-.55*s),(.42*s,.42*s,.42*s),.0); text('x',px,py-.225*s,pz-.67*s,.42*s,'line',.01)
        else:
            for dx,h,m in ((-.17,.3,'red'),(.17,.3,'blue'),(0,.6,'yellow')): cyl(m,(px+dx*s*(1 if h<.5 else 0),py-.05*s,pz-.82*s+(.0 if h<.5 else .3*s)),.15*s,.28*s,16)
def books(x,y,z,seed=1,n=4,s=1):
    rnd=random.Random(seed)
    for i in range(n): c=['red','blue','mint','yellow','lilac'][(i+seed)%5]; a=rnd.uniform(-.3,.3); h=.15*s; box(c,(x,y,z+h*(i+.5)),(.62*s,.44*s,h*.96),a); box('cream',(x+.03*s,y-.02*s,z+h*(i+.5)),(.6*s,.43*s,h*.6),a)
def house():
    x0,x1,y0,y1=-3.0,1.3,-.9,2.0; zf=.42; H=2.35
    # house: a low glass pavilion with very thick frames
    rslab('stone',x0-.55,y0-.6,x1+.55,y1+.4,-.1,.24,.35); rslab('white',x0-.3,y0-.3,x1+.3,y1+.25,.2,zf,.3); rslab('deck',x0+.1,y0+.1,x1-.1,y1-.1,zf,zf+.05,.1)
    for x,y in ((x0,y0),(x1,y0),(x0,y1),(x1,y1),((x0+x1)/2,y0),((x0+x1)/2,y1)): rslab('white',x-.17,y-.17,x+.17,y+.17,zf,H,.07)
    for y in (y0,): 
        for a,b in ((x0,(x0+x1)/2),((x0+x1)/2,x1)): box('glass',((a+b)/2,y,(zf+H)/2),(b-a,.03,H-zf)); 
        box('metal',((x0+x1)/2,y,H-.10),(x1-x0,.2,.2)); box('metal',(x0+(x1-x0)*.25,y,zf+.10),((x1-x0)*.5,.2,.2)); box('metal',(x0+(x1-x0)*.25,y,1.55),((x1-x0)*.5,.12,.11)); box('metal',(x0+(x1-x0)*.25,y,1.4),(.11,.12,1.9))
    box('glass',(x1,(y0+y1)/2,(zf+H)/2),(.03,y1-y0,H-zf)); box('metal',(x1,(y0+y1)/2,H-.1),(.2,y1-y0,.2)); box('metal',(x1,(y0+y1)/2,zf+.1),(.2,y1-y0,.2)); box('metal',(x1,(y0+y1)/2,1.55),(.12,y1-y0,.11)); box('metal',(x1,(y0+y1)/2,1.4),(.12,.11,1.9))
    slab('warmw',x0+.05,y1-.12,x1-.05,y1+.05,zf,H); slab('warmw',x0-.05,y0+.1,x0+.1,y1,zf,H); slab('warm',x0+.3,y1-.14,x1-.3,y1-.12,1.9,2.12)
    # door, wide open, with an awning
    dx=(x0+x1)/2+.95; slab('metal',dx-.68,y0-.14,dx-.5,y0+.1,zf,1.98); slab('metal',dx+.5,y0-.14,dx+.68,y0+.1,zf,1.98); slab('metal',dx-.68,y0-.14,dx+.68,y0+.1,1.8,2.0); box('glass',(x1-.12,y0,(zf+H)/2),(.3,.03,H-zf)); [(box('orange',(dx+sg*.62,y0-.34,1.12),(.09,.52,1.3),sg*.25), box('warm',(dx+sg*.62-sg*.0,y0-.34,1.35),(.11,.3,.45),sg*.25), ball('brass',(dx+sg*.56,y0-.55,1.0),.05,10)) for sg in (-1,1)]; rslab('red',dx-.5,y0-.62,dx+.5,y0-.16,zf-.02,zf+.04,.1); 
    for i in range(6): add(['red','white'][i%2],[(dx-.9+.3*i,y0-.05,2.02),(dx-.6+.3*i,y0-.05,2.02),(dx-.6+.3*i,y0-.75,1.72),(dx-.9+.3*i,y0-.75,1.72),(dx-.9+.3*i,y0-.05,2.12),(dx-.6+.3*i,y0-.05,2.12),(dx-.6+.3*i,y0-.78,1.8),(dx-.9+.3*i,y0-.78,1.8)],FB)
    # inside: shelves, a bench with small flasks, a board
    for z in (.95,1.4): slab('wood',x0+.35,y1-.45,x0+1.9,y1-.1,z,z+.07)
    for i in range(7): c=['red','blue','mint','yellow','lilac','pink','orange'][i]; slab(c,x0+.42+i*.2,y1-.4,x0+.57+i*.2,y1-.15,1.02,1.02+.26+.05*(i%3)); slab(c,x0+.45+i*.2,y1-.4,x0+.6+i*.2,y1-.15,1.47,1.47+.24+.05*(i%2))
    rslab('wood',x0+.5,.0,x0+1.9,.55,1.02,1.14,.08); [box('woodz',(x0+.6+1.2*i,.27,.75),(.12,.4,.6)) for i in (0,1)]; flaskg(x0+.8,.25,1.14,.2,'liquid2',.9,3); flaskg(x0+1.3,.3,1.14,.24,'liquid',.8,4); cyl('blue',(x0+1.68,.25,1.14),.09,.32,12)
    rslab('ink',x1-1.35,y1-.2,x1-.25,y1-.08,1.0,1.85,.06); slab('line',x1-1.2,y1-.22,x1-.75,y1-.2,1.6,1.64); slab('line',x1-1.2,y1-.22,x1-.55,y1-.2,1.4,1.44); slab('line',x1-1.2,y1-.22,x1-.85,y1-.2,1.2,1.24)
    # roof: a fat rounded slab with a garden and the giant flask
    rslab('white',x0-.65,y0-.75,x1+.65,y1+.55,H,H+.42,.5); rslab('roof',x0-.72,y0-.82,x1+.72,y1+.62,H+.1,H+.27,.54); rslab('grass',x0-.35,y0-.42,x1+.35,y1+.25,H+.40,H+.52,.35)
    fx,fy=-1.95,.75; cyl('white',(fx,fy,H+.42),.92,.24,40); cyl('metal',(fx,fy,H+.62),.78,.14,40); flaskg(fx,fy,H+.66,1.02,'liquid',.75,5); [tube('ink',[(fx+.8*math.cos(a),fy+.8*math.sin(a),H+.7),(fx+1.0*math.cos(a),fy+1.0*math.sin(a),H+1.45)],.06,8) for a in (.3,2.4,4.5)]; tube('ink',[(fx+1.03*math.cos(TAU*i/40),fy+1.03*math.sin(TAU*i/40),H+1.5) for i in range(40)],.06,8,True)
    for i,(x,y,r) in enumerate(((.9,1.5,.42),(.2,1.75,.34),(1.3,.6,.3),(-.45,1.7,.3))): tbush(x,y,r,['leaf2','leaf'][i%2],i+3,H+.5,'pink' if i%2==0 else None)
    rslab('white',-.35,y0-.5,1.35,y0+.25,H+.4,H+.62,.2); text('7',.5,y0-.12,H+.58,2.15,'yellow',.2)
    glowlight(-1.6,.5,1.9,95); glowlight(.4,.6,1.9,70); glowlight(dx,y0-.5,1.2,14); glowlight(fx,fy,H+1.6,26,(.3,1,.65),.6)
def i7():
    toon.start(); O=[(-4.7,-3.0),(-1.4,-4.2),(1.6,-4.1),(4.6,-3.2),(5.1,-.4),(4.2,2.6),(.8,3.6),(-3.4,3.2),(-5.1,.6)]
    G=land(O,7,5.0); x0,x1,y0,y1=-3.0,1.3,-.9,2.0; zf=.42; H=2.35
    pl=[(-4.0,-3.25),(-1.4,-3.75),(-.9,-2.9),(-1.2,-1.9),(-3.9,-1.75),(-4.45,-2.4)]; pool1=smooth(pl,3); pool2=smooth([(2.3,.6),(4.2,.3),(4.4,1.6),(3.4,2.6),(2.2,2.3)],3)
    house()
    dx=(x0+x1)/2+.95; fx,fy=-1.95,.75
    # yard
    slabs(-.9,-3.3,1.9,-1.55,4,3,.1,3); slabs(1.0,-1.5,2.0,-.9,1,1,.1,4); tpool(pool1,seed=2); tpool(pool2,seed=5); duck(-2.4,-2.7,.14,.25,-.6); duck(-3.3,-2.3,.14,.17,.4)
    for i in range(4): box('deck',(-1.35+.0*i,-2.95+.27*i,.36),(1.0,.23,.09),0); 
    [cyl('woodz',(-1.75,-2.95+.8*i,.1),.07,.3,8) for i in (0,1)]
    scale(3.1,-1.75,1.12); books(-.3,-1.35,.16,1,4,.9); books(3.95,-.55,.1,3,3,.9); flaskg(2.45,-2.85,.1,.32,'liquid2',.9,8); cyl('woodz',(4.25,-2.3,.08),.3,.52,16); cyl('brass',(4.25,-2.3,.2),.315,.07,16); cyl('brass',(4.25,-2.3,.42),.315,.07,16)
    for x,y in ((-1.05,-3.6),(1.85,-.75)): lantern(x,y)
    sx,sy=-4.55,-1.0; tube('woodz',[(sx,sy,.05),(sx,sy,1.35)],.08,8)
    for z,r,c in ((1.15,.15,'wood'),(.8,-.2,'wood')): box(c,(sx+.12*(1 if r>0 else -1),sy-.08,z),(.95,.1,.26),r)
    ttree(-4.25,1.6,2.9,1.05,'leaf',3); ttree(3.4,2.95,2.2,.78,'leaf2',5); ttree(-3.3,2.75,1.9,.62,'leaf2',9)
    for i,(x,y,r,m,f) in enumerate(((-4.6,-.1,.42,'leaf2','pink'),(1.5,3.0,.4,'leaf',None),(2.3,3.1,.34,'leaf2','yellow'),(4.75,.2,.36,'leaf',None),(3.5,-3.15,.42,'leaf2','pink'),(4.35,-1.5,.34,'leaf2',None),(-4.7,-1.9,.36,'leaf',None),(-2.0,2.9,.4,'leaf2','lilac'),(.0,3.0,.4,'leaf',None))): tbush(x,y,r,m,i+20,.1,f)
    rocks([(4.65,-2.75,.34),(-4.95,.75,.36),(3.4,-3.75,.26),(-.6,-3.85,.28),(4.75,1.3,.3),(-3.0,-3.75,.26)],3)
    bare=[rr(x0-.6,y0-.7,x1+.6,y1+.5,.3),rect(-1.0,-3.4,2.0,-.8),offset(pool1,.35),offset(pool2,.35),circ(3.1,-1.75,.8)]; tufts(G,70,4,bare); rnd=random.Random(5); k=0
    while k<26:
        x,y=rnd.uniform(-4.8,4.8),rnd.uniform(-3.8,3.2)
        if inside(offset(G,-.4),[x],[y])[0] and not any(inside(b,[x],[y])[0] for b in bare): flower(x,y,rnd.choice(['pink','yellow','lilac','red','line']),.12,rnd.uniform(.12,.26)); 
        k+=1
    # the pool runs over the edge
    V=[];F=[];n=9;m=16;a=(-3.35,-3.66);b=(-2.45,-3.86)
    for i in range(m+1):
        t_=i/m; out=.55*min(1,t_*5)**.6; z=.17-.10*min(1,t_*6)-(3.3*max(0,t_-.12)**1.35)
        for j in range(n+1): u=j/n; V.append((a[0]+(b[0]-a[0])*u*1.0+.03*math.sin(j*2+i),a[1]+(b[1]-a[1])*u-out-.03*math.sin(j*2.3),z))
    F=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(m) for j in range(n)]; add('water',V,F)
    for i,(u,z0,l) in enumerate(((.08,-.2,.7),(.2,-.9,1.1),(.33,-.1,.5),(.42,-1.2,.9),(.55,-.4,.9),(.66,-1.5,.7),(.78,-.15,.8),(.9,-1.0,1.2))): x=a[0]+(b[0]-a[0])*u; y=a[1]+(b[1]-a[1])*u-.66; tube('fallw',[(x,y,z0),(x,y,z0-l*.5),(x,y,z0-l)],[.012,.032,.01],6)
    for i in range(13): ball('foam',(a[0]-.12+(b[0]-a[0]+.24)*(i/12),a[1]-.02*i-.62+.12*math.sin(i*3),-2.72+.16*math.cos(i*4)),.15+.07*math.sin(i*7),12)
    # landing for the bridge
    rslab('stone',1.1,-4.75,2.9,-3.35,-.32,.12,.3); [rslab('deck',1.25,-4.7+.3*i,2.75,-4.44+.3*i,.1,.2,.05) for i in range(4)]; lantern(1.2,-4.55,.9,.1); lantern(2.8,-4.55,.9,.1)
    toon.finish(math.radians(-32))
if __name__=='__main__':
    import time; t=time.time(); i7(); W=int(os.environ.get('W','700')); el=float(os.environ.get('EL','30')); kit.camera(12.9,(W,int(W*1.08)),.25,0,el); exec("r=bpy.context.scene.render; b=[float(v) for v in os.environ.get('BOX','').split(',') if v]\nif b: r.use_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=b"); kit.render(sys.argv[-1]); print('DONE',round(time.time()-t,1))
