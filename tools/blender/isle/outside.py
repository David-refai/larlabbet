"""An island from outside: g<grade>.py says what stands on it, here are the parts they share.
usage: GRADE=8 W=1300 blender -b --python outside.py -- out.png"""
import sys, os, math, random, importlib, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from toon import *
import toon, kit, landmarks
GRADE=os.environ.get('GRADE','7'); G=importlib.import_module('g'+GRADE); T.update(getattr(G,'PAINT',{})); landmarks.G=G
tree,bush=landmarks.treeat,landmarks.bushat
def spill(a,b,drop=3.3,seed=1):
    """water that runs over the edge between the points a and b"""
    V=[];n=9;m=16
    for i in range(m+1):
        t=i/m; out=.55*min(1,t*5)**.6; z=.17-.10*min(1,t*6)-(drop*max(0,t-.12)**1.35)
        for j in range(n+1): u=j/n; V.append((a[0]+(b[0]-a[0])*u+.03*math.sin(j*2+i),a[1]+(b[1]-a[1])*u-out-.03*math.sin(j*2.3),z))
    add('water',V,[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(m) for j in range(n)])
    for u,z0,l in ((.08,-.2,.7),(.2,-.9,1.1),(.33,-.1,.5),(.42,-1.2,.9),(.55,-.4,.9),(.66,-1.5,.7),(.78,-.15,.8),(.9,-1.0,1.2)): x=a[0]+(b[0]-a[0])*u; y=a[1]+(b[1]-a[1])*u-.66; tube('fallw',[(x,y,z0),(x,y,z0-l*.5),(x,y,z0-l)],[.012,.032,.01],6)
    for i in range(13): ball('foam',(a[0]-.12+(b[0]-a[0]+.24)*(i/12),a[1]+(b[1]-a[1])*i/12-.62+.12*math.sin(i*3),.58-drop+.16*math.cos(i*4)),.15+.07*math.sin(i*7),12)
def landing(x,y,m='deck'):
    """where the bridge comes in"""
    rslab('stone',x-.9,y-.7,x+.9,y+.7,-.32,.12,.3); [rslab(m,x-.75,y-.65+.3*i,x+.75,y-.39+.3*i,.1,.2,.05) for i in range(4)]; [lantern(x+q,y-.5,.9,.1) for q in (-.8,.8)]
def meadow(O,bare,cols,n=70,flowers=26,seed=4):
    tufts(O,n,seed,bare); rnd=random.Random(5); xs=[p[0] for p in O]; ys=[p[1] for p in O]; Q=offset(O,-.4); k=0
    for _ in range(900):
        x,y=rnd.uniform(min(xs),max(xs)),rnd.uniform(min(ys),max(ys))
        if k<flowers and inside(Q,[x],[y])[0] and not any(inside(b,[x],[y])[0] for b in bare): flower(x,y,rnd.choice(cols),.12,rnd.uniform(.12,.26)); k+=1
if __name__=='__main__':
    t=time.time(); landmarks.PROTO.clear()
    if GRADE=='7': G.outside()
    else: toon.start(); G.outside(sys.modules[__name__]); toon.finish(math.radians(getattr(G,'SPIN',-32)))
    W=int(os.environ.get('W','700')); C=getattr(G,'CAM',{}); kit.camera(C.get('scale',12.9),(W,int(W*1.08)),C.get('cz',.25),0,float(os.environ.get('EL','30'))); kit.render(sys.argv[-1]); print('DONE',round(time.time()-t,1))
