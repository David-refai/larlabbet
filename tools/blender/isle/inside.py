"""The inside of an island, in pieces that fit each other: the page (app/src/ui/horisont/isle/) lays them out for the lessons there are.
Every piece is seen from 38 degrees above without perspective. One unit is a metre; x to the right, y inwards, z up.

  gate            the landing with the grade's gate (the bottom)
  step-<c>-<s>    the ramp up along the cliff, the front of the next terrace with its first row of lessons, and the waterfall.
                  s = the side the ramp lands on (r or l), c = the colour of the upper terrace
  row-<c>-<s>     one more row of lessons, s = the side its road goes to
  back-<c>        the back of a terrace, behind the last row
  top-<s>         like a step, with the grade's main building
  sprites         everything that stands on the ground: stations, landmarks, plants (one sheet, cut up by cut.py)

A road crosses every seam at x = +-TX, so any order of rows fits. usage:
  SAMPLES=48 blender -b --python inside.py -- <outdir> <w|n> <piece> [<piece> ...]      w = computer, n = phone
"""
import sys, os, json, math, random
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from toon import *
import toon, kit, g7
from landmarks import *
EL=math.radians(38); SN,CS=math.sin(EL),math.cos(EL); PPU=int(os.environ.get('PPU','96'))
# X = the columns of stations, TX = where the road turns, HW = half the width of the ground, DY = from row to row, DZ = from terrace to terrace, RUN = the ramp (12 degrees)
SETS={'w':dict(X=(-4.05,-1.35,1.35,4.05),TX=5.95,HW=7.45,DY=3.0/SN,DZ=1.5,RUN=7.1,CW=8.5,HOUSE=(.55,1.06)),
      'n':dict(X=(-2.9,0,2.9),TX=4.4,HW=5.5,DY=3.25/SN,DZ=1.1,RUN=5.25,CW=6.1,HOUSE=(.35,.92))}
R=1.5; YR=1.5; F=YR+1.2; FADE=.55
def dims(k):
    global X,TX,HW,DY,DZ,RUN,CW,HOUSE,Y1,OUT
    for n,v in SETS[k].items(): globals()[n]=v
    Y1=F+3.35; OUT=Y1+DY/2                 # the first row of the upper terrace, and the seam after it (from the seam below the ramp)
def edge(y,yc): return HW-.16+.26*math.cos(TAU*(y-yc)/DY)   # the sides swell at every row
def wave(x):
    c=math.cos(PI*(x-X[1])/(X[1]-X[0])); w=max(0,min(1,(abs(X[0])+.62-abs(x))/.55)); return .17*c*w*w*(3-2*w)
def fillet(P,r=R,k=14):
    """a line with round corners"""
    out=[P[0]]
    for a,b,c in zip(P,P[1:],P[2:]):
        a,b,c=Vector(a),Vector(b),Vector(c); u=(a-b).normalized(); v=(c-b).normalized(); d=min(r,(a-b).length*.98,(c-b).length*.98)
        out+= [tuple((1-t)**2*(b+u*d)+2*t*(1-t)*(b+u*d*.41)*.0+0*b) if False else tuple(((1-t)**3)*(b+u*d)+3*(1-t)**2*t*(b+u*d*.448)+3*(1-t)*t*t*(b+v*d*.448)+t**3*(b+v*d)) for t in [i/k for i in range(k+1)]]
    out.append(P[-1]); return out
def dense(P,s=.22):
    out=[P[0]]
    for a,b in zip(P,P[1:]):
        n=max(1,int(math.dist(a,b)/s)); out+= [tuple(a[i]+(b[i]-a[i])*j/n for i in range(len(a))) for j in range(1,n+1)]
    return out
def soft(P,k=5):
    """no kinks where a wave of the road meets a bend or a ramp"""
    for _ in range(k): P=[P[0]]+[tuple((a+2*b+c)/4 for a,b,c in zip(*q)) for q in zip(P,P[1:],P[2:])]+[P[-1]]
    return P
def lay(P): ribbon('pathe',P,1.46,.09,.05); ribbon('path',P,1.16,.12,.06)
def rowroad(s,y,z,a,b):
    """in from below on one side (a below the row), along the row to side s, and out upwards (b above it)"""
    P=dense(fillet([(-s*TX,y-a),(-s*TX,y),(s*TX,y),(s*TX,y+b)])); return soft([(x,q+wave(x)*max(0,1-abs(q-y)*3),z) for x,q in P])
ALL=[]   # points of the road, so that nothing grows on it
def road(P,low=0): lay([(x,y,z-low) for x,y,z in P]); ALL.extend(P)
def sow(x0,x1,y0,y1,z,n,seed,ok=lambda x,y:True,stations=()):
    """tufts of grass and small flowers in the ground itself"""
    rnd=random.Random(seed); c=0; t=0
    while c<n and t<n*30:
        t+=1; x,y=rnd.uniform(x0,x1),rnd.uniform(y0,y1)
        if not ok(x,y) or any(math.hypot(x-p[0],y-p[1])<.95 for p in ALL[::2]) or any(math.hypot(x-a,y-b)<1.1 for a,b in stations): continue
        c+=1
        if c%5==0: push(x,y,z); flower(0,0,rnd.choice(['pink','yellow','lilac','red','line']),.13,rnd.uniform(.1,.2)); pop(); continue
        for _ in range(3): q=rnd.random()*TAU; h=rnd.uniform(.16,.3); add('tuft',[(x+.045*math.cos(q+1.6),y+.045*math.sin(q+1.6),z+.08),(x-.045*math.cos(q+1.6),y-.045*math.sin(q+1.6),z+.08),(x+.05*math.cos(q),y+.05*math.sin(q),z+.1+h*.6),(x+.1*math.cos(q),y+.1*math.sin(q),z+.1+h)],[(0,1,2),(1,3,2),(0,2,3)])
def patches(m,x0,x1,y0,y1,z,n,seed):
    """soft spots of a darker green"""
    rnd=random.Random(seed)
    for q in range(n):
        x,y,a,b=rnd.uniform(x0,x1),rnd.uniform(y0,y1),rnd.uniform(.7,1.7),rnd.uniform(.45,.85); prism(m+'d',smooth([(x+a*(1+rnd.uniform(-.25,.25))*math.cos(TAU*i/9),y+b*(1+rnd.uniform(-.3,.3))*math.sin(TAU*i/9)) for i in range(9)],2),z+.05,z+.123+.002*q)
def catcher(z=0):
    """the ground below, only there to take the shadows"""
    O=backline(); me=bpy.data.meshes.new('c'); me.from_pydata([(x,y,z) for x,y in O],[],[tuple(range(len(O)))]); o=bpy.data.objects.new('catch',me); bpy.context.scene.collection.objects.link(o); o.is_shadow_catcher=True; me.materials.append(kit.mat('grass'))
def backline(): return sides(-DY,1.2,-DY/2)+[(HW-.05,3.2),(HW-.9,5.0),(HW-2.6,5.7),(0,5.9),(-HW+2.6,5.7),(-HW+.9,5.0),(-HW+.05,3.2)]+sides(1.2,-DY,-DY/2,-1)
def sides(y0,y1,yc,s=1): return [(s*edge(y,yc),y) for y in [y0+(y1-y0)*i/40 for i in range(41)]]
# ---------- the pieces: each returns what it shows, from and to on the screen upwards (in units), and the points the page needs ----------
def p_row(c,s):
    toon.start(); road(rowroad(s,0,0,DY/2+2,DY/2+2)); O=sides(-DY*1.5,DY*1.5,0)+sides(DY*1.5,-DY*1.5,0,-1); cap(O,.1,5 if s>0 else 9,m=c); patches(c,-HW+1.6,HW-1.6,-DY/2+.4,DY/2-.2,0,6,4 if s>0 else 12)
    sow(-HW+.5,HW-.5,-DY/2-.5,DY/2+.8,0,34,3 if s>0 else 8,stations=[(x,wave(x)) for x in X]); toon.finish(0); return -DY/2*SN,(DY/2+FADE)*SN,{}
def p_back(c):
    toon.start(); cap(backline(),.1,4,m=c); patches(c,-HW+1.5,HW-1.5,0,1.5,0,3,2)
    for sg in (-1,1): ALL.extend([(sg*TX,y/4) for y in range(0,8)])
    sow(-HW+.5,HW-.5,0,1.2,0,8,5); toon.finish(0); return 0,6.4*SN,{}
def front(s,yb):
    """the upper terrace from its front: a round bay where the ramp lands, and a round corner with the pond on the other side"""
    a=[(-HW+.02,F+3.9),(-HW+.75,F+1.7),(-HW+2.3,F+.75),(-HW+4.2,F+.2),(LX-1.4,F-.05),(LX-.1,F-.1),(LX+.0,YR-.6),(LX+.55,YR-1.25),(HW-1.7,YR-1.3),(HW-.35,YR-.75),(HW+.0,F),(HW-.05,F+1.7)]
    a=[(s*x,y) for x,y in a]; body=[(s*x,y) for x,y in sides(F+3.4,yb,Y1)]; rest=[(s*x,y) for x,y in sides(yb,F+5.0,Y1,-1)]; return a+body+rest
def ramp(s,on):
    """the road in one piece: in at the seam, up the ramp, round the landing and on through the first row (on = its last points)"""
    x0,x1=LX-RUN,LX; zz=lambda x: DZ*max(0,min(1,(x-x0)/RUN)); n=int(RUN/.62); z=0; P=[]
    for x,y in dense(fillet([(-s*TX,-2),(-s*TX,YR),(s*TX,YR),(s*TX,Y1)]+on)):
        if abs(y-YR)<.02: z=zz(s*x)
        P.append((x,y+(wave(x)*max(0,1-abs(y-Y1)*3) if z>DZ*.99 else 0),z))
    road(soft(P))
    for i in range(n):          # a wall of blocks that carries it
        a=x0+RUN*(i+.0)/n; b=x0+RUN*(i+1)/n; h=zz(a)-.02
        if h<.12: continue
        k=max(1,round(h/.42))
        for j in range(k): sh=(.5 if j%2 else 0)*(b-a); prism('stone',[(s*(a+.012),YR-.74-.02*((i+j)%3)),(s*(b-.012),YR-.74-.02*((i+j)%3)),(s*(b-.012),YR+.6),(s*(a+.012),YR+.6)][::s],h*j/k+.012,h*(j+1)/k-.012)
    V=[(s*x,YR+d,z) for d in (-.70,.66) for x,z in ((x0,0),(x1,0),(x1,DZ+.02),(x0,.02))]; add('stone',V,FB if s>0 else [f[::-1] for f in FB])
    slope=[(s*x,YR,zz(x)) for x in [x0+RUN*i/30 for i in range(31)]]; ribbon('stone',[(x,y,z-.02) for x,y,z in slope],1.62,.0,.07)
def water(s):
    """a pond on the upper terrace that runs over the edge into a pool below"""
    px=-s*(HW-1.85); a=smooth([(px-1.0,F+1.55),(px-.1,F+1.2),(px+1.0,F+1.5),(px+1.05,F+2.15),(px+.1,F+2.6),(px-1.0,F+2.3)],2)
    push(0,0,DZ); tpool(a,z=.13,seed=4); pop()
    cx,w=px-s*.05,.62; ye=F+.78 if CW>7 else F+.72          # over the lip
    V=[];n=8;m=18
    for i in range(m+1):
        t=i/m; y=F+1.42-(F+1.42-(ye-.42))*min(1,t*2.2); z=DZ+.21-.1*min(1,t*2.2)-(DZ+.02)*max(0,(t-.42)/.58)**1.5
        for j in range(n+1): u=j/n-.5; V.append((cx+u*2*w*(1+.18*t)+.02*math.sin(j*2+i),y-.05*math.sin(j*2.1)*t,z))
    add('water',V,[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(m) for j in range(n)])
    for sg in (-1,1): push(cx+sg*(w+.16),ye+.1,DZ); rocks([(0,0,.24)],3+sg); pop()
    for i,u in enumerate((-.4,-.22,-.05,.12,.27,.42)): x=cx+u*2*w; z0=DZ-.05-.12*(i%3); tube('fallw',[(x,ye-.5,z0),(x,ye-.52,z0-.35),(x,ye-.55,z0-.8)],[.012,.04,.012],6)
    b=smooth([(cx-1.15,ye-1.25),(cx,ye-1.6),(cx+1.15,ye-1.25),(cx+1.0,ye-.1),(cx,ye+.1),(cx-1.0,ye-.1)],2); tpool(b,z=.17,seed=7)
    for i in range(9): ball('foam',(cx-w*1.1+2.2*w*i/8,ye-.55+.1*math.sin(i*3),.2),.13+.05*math.sin(i*5),10)
    return dict(fall=[round(cx,3),round(w,3),round((ye-.5)*SN+(DZ+.05)*CS,3),round((ye-.6)*SN,3)],pond=[round(px,3),round((F+1.9)*SN+DZ*CS,3)],pool=[round(cx,3),round((ye-.8)*SN,3)])
def p_step(c,s,top=False):
    toon.start(); catcher(.12); global LX; LX=RUN-(TX-R)+.0     # where the ramp has reached the upper level
    LX=min(LX,TX-R); ramp(s,[(-s*TX,Y1),(-s*TX,OUT+2)] if not top else [(-s*X[-1],Y1)]); yb=OUT+3 if not top else Y1+9.2; O=front(s,yb)
    if top: O=[p for p in O if p[1]<Y1+3.4]; i=max(range(len(O)),key=lambda k:s*O[k][0]*1e-3+O[k][1]); 
    if top:
        O=[(s*x,y) for x,y in [(-HW,F+5.2),(-HW+.05,F+3.6),(-HW+.75,F+1.7),(-HW+2.3,F+.75),(-HW+4.2,F+.2),(LX-1.4,F-.05),(LX-.1,F-.1),(LX+.0,YR-.6),(LX+.55,YR-1.25),(HW-1.7,YR-1.3),(HW-.35,YR-.75),(HW+.05,F),(HW,F+2.2),(HW+.15,Y1+2.5),(HW-.4,Y1+6),(HW-2.4,Y1+8.3),(0,Y1+9),(-HW+2.4,Y1+8.3),(-HW+.4,Y1+6),(-HW-.15,Y1+2.5)]]
    cap(O,DZ+.1,6,m=c); patches(c,-HW+3.4,HW-1.6,F+1.0,OUT-.4,DZ,7,9); cl=[(s*x,y) for x,y in [(-HW+.1,F+7),(-HW+.15,F+3.7),(-HW+.85,F+1.85),(-HW+2.35,F+.95),(-HW+4.2,F+.45),(LX+.2,F+.25),(LX+.75,YR-.4),(LX+1.1,YR-1.05),(HW-1.7,YR-1.1),(HW-.5,YR-.6),(HW-.1,F),(HW-.1,F+7)]]; cliff(cl,DZ,DZ+.5,11 if s>0 else 5)
    pts=water(s); wx,wy=-s*(HW-1.85),F+1.9; st=[(x,Y1+wave(x)) for x in X]
    if not top: far=lambda x,y: math.hypot(x-wx,y-wy)>1.6 and (y>F+1.2 or s*x>LX+.6); sow(-HW+.6,HW-.6,YR-.6,OUT+.6,DZ,40,21,far,st)
    else:
        hx,hs=HOUSE; hy=Y1+4.55; cyl('pathe',(-s*X[-1],Y1+wave(-s*X[-1]),DZ-.1),.73,.225,30); cyl('path',(-s*X[-1],Y1+wave(-s*X[-1]),DZ-.1),.58,.262,30)
        dx=hx+hs*1.02; dy=hy-hs*1.75; road([(dx,Y1+(dy-Y1)*i/9,DZ) for i in range(10)],.045); push(hx,hy,DZ+.05,-.30,hs); g7.house(); pop()
        for x,y,sz,k in ((-HW+1.5,Y1+3.2,1.0,0),(-HW+2.6,Y1+5.6,.9,1),(HW-1.3,Y1+3.0,.95,2),(HW-1.6,Y1+5.4,1.05,1),(-HW+1.2,Y1+5.2,.8,3),(HW-2.6,Y1+6.9,.8,0)): treeat(x,y,DZ+.1,sz,k,x*2)
        for i,(x,y,r) in enumerate(((-HW+1.0,Y1+1.6,.8),(HW-.95,Y1+1.4,.9),(-HW+2.6,Y1+2.6,.75),(HW-2.4,Y1+2.0,.7),(-HW+3.4,Y1+4.4,.8))): bushat(x,y,DZ+.1,r,i,i*1.3)
        if CW>7: push(-HW+3.9,Y1+2.0,DZ+.1); g7.books(0,0,0,2,5,1.3); pop(); push(HW-3.3,Y1+1.9,DZ+.1); flaskg(0,0,0,.42,'liquid2',.9,8); pop()
        sow(-HW+.6,HW-.6,F+.4,Y1+4,DZ,36,21,lambda x,y: math.hypot(x-wx,y-wy)>1.6 and (abs(x-hx)>4.2*hs or y<hy-2.4),st)
    toon.finish(0); lo=-.0; hi=(OUT+FADE)*SN+DZ*CS if not top else (Y1+9.6)*SN+(DZ+5.4)*CS
    pts.update(row=round(Y1,4),out=round(OUT,4),dz=DZ,ramp=[[round(-s*TX,3),0,0],[round(-s*TX,3),YR,0],[round(s*(LX-RUN),3),YR,0],[round(s*LX,3),YR,DZ],[round(s*TX,3),YR,DZ],[round(s*TX,3),round(Y1,4),DZ]]); return lo,hi,pts
def p_gate():
    """the bottom: the landing where the bridge from the grade below comes in, the gate, and the rock the whole island hangs on"""
    toon.start(); g=HW-1.0; y1=5.6; O=[(-g+1.2,-.2),(-g*.45,-1.0),(0,-1.25),(g*.45,-1.0),(g-1.2,-.2),(g-.1,1.4),(g+.3,2.9),*sides(y1-1.2,y1+4,y1-DY/2),*sides(y1+4,y1-1.2,y1-DY/2,-1),(-g-.3,2.9),(-g+.1,1.4)]; cap(O,.1,3); cliff([p for p in O if p[1]<y1+1]+[(HW-1,y1+2),(-HW+1,y1+2)],0,6.2 if CW>7 else 5.0,3)
    rslab('stone',-1.6,-2.3,1.6,.1,-.4,.17,.3); [rslab('deck',-1.35,-2.2+.32*i,1.35,-1.92+.32*i,.1,.22,.05) for i in range(6)]; [lantern(x,-2.0,1.0,.1) for x in (-1.45,1.45)]
    P=dense(fillet([(0,-.4),(0,y1-1.35),(-TX,y1-1.35),(-TX,y1+2)])); road([(x,y,0) for x,y in P]); ALL.extend([(-1.9,1.9),(1.9,1.9),(g-1.2,2.7)])
    for i,(x,y,r) in enumerate(((-g+1.0,.6,.95),(-g+2.0,-.1,.7),(g-1.4,.4,.85),(g-2.5,-.25,.7),(-2.7,.2,.6))): bushat(x,y,.1,r,i,i)
    sow(-g+.6,g-.6,-.6,y1,0,34,6,lambda x,y: abs(x)>1.2 and not (abs(abs(x)-1.9)<.8 and abs(y-1.9)<.8) and math.hypot(x-g+1.2,y-2.7)>1.2); toon.finish(0)
    return (-2.3*SN-7.4*CS if CW>7 else -2.3*SN-6.2*CS),(y1+FADE)*SN,dict(out=y1,road=[[0,-.4,0],[0,y1-1.35,0],[-TX,y1-1.35,0],[-TX,y1,0]],english=[round(g-1.2,3),2.7],gate=[0,1.9])
def shoot(path,lo,hi,info):
    W=round(2*CW*PPU); H=round((hi-lo)*PPU); mid=(lo+hi)/2; kit.camera(max(2*CW,(hi-lo)*1.0),(W,H),0,0,38); cam=bpy.context.scene.camera; cam.data.clip_end=400; cam.location=Vector((0,-90*CS,90*SN))+Vector((0,SN,CS))*mid; kit.render(path); json.dump(dict(info,w=W,h=H,lo=round(lo,4),hi=round(hi,4)),open(path[:-4]+'.json','w'))
def make(out,st,name):
    import time; t=time.time(); dims(st); ALL.clear(); TREES.clear(); BUSH.clear(); p=name.split('-'); s=1 if p[-1]=='r' else -1
    r=p_row(p[1],s) if p[0]=='row' else p_back(p[1]) if p[0]=='back' else p_step(p[1],s) if p[0]=='step' else p_step('grass',s,True) if p[0]=='top' else p_gate()
    shoot(f'{out}/{st}-{name}.png',*r); print('DONE',st,name,round(time.time()-t,1),flush=True)
# ---------- everything that stands on the ground, on one sheet ----------
# a station is a low step (.10 m), so that the figure can walk over it: a foot, a fat round rim and a domed button in it
def disc(c,r,rim='rim'):
    cyl('foot',(0,0,-.03),r+.035,.055,48); lathe(rim,(0,0,0),[(r-.23,.02),(r,.02),(r+.015,.055),(r-.02,.09),(r-.08,.105),(r-.14,.09),(r-.17,.05),(r-.23,.03)],56); cyl('foot',(0,0,0),r-.1,.035,48)
    lathe('b'+c,(0,0,0),[(0,.02),(r-.215,.02),(r-.21,.07),(r-.25,.10),(r-.36,.118),(0,.125)],56)
def st(c): disc(c,.79)
def ring(): disc('gold',.79); tube('lamp',[(.95*math.cos(TAU*i/48),.95*math.sin(TAU*i/48),.05) for i in range(48)],.05,8,True)
def cup():
    lathe('gold',(0,0,.09),[(0,0),(.40,0),(.40,.10),(.26,.16),(.10,.30),(.09,.52),(.20,.62),(.50,.86),(.60,1.20),(.62,1.52),(.54,1.52),(.50,1.2),(.36,.92),(0,.86)],36)
    for sg in (-1,1): tube('gold',[(sg*.58,0,1.50),(sg*.86,0,1.46),(sg*.92,0,1.22),(sg*.74,0,.98),(sg*.46,0,.92)],.065,10)
def goldst(): disc('gold',.93)
def ducks(): g7.duck(0,0,.0,.25,-.6); g7.duck(-.75,.35,.0,.17,.4)
def garden(cols,n,seed):
    rnd=random.Random(seed)
    for i in range(n): a=rnd.random()*TAU; r=.5*math.sqrt(rnd.random()); push(r*math.cos(a)*1.3,r*math.sin(a),-.08); flower(0,0,cols[i%len(cols)],.14,rnd.uniform(.12,.3)); pop()
def dice(): die(-.35,.1,0,.9,-.4); die(.72,-.25,0,.7,.5,'red')
def sign():
    tube('woodz',[(0,0,-.1),(0,0,1.7)],.1,10)
    for z,r,d in ((1.4,.12,1),(.95,-.14,-1)): box('wood',(.18*d,-.1,z),(1.25,.12,.36),0,Matrix.Rotation(-r,3,'Y'))
def bushf(k,c): tbush(0,0,.5,['leaf2','leaf'][k%2],k+60,0,c)
def stones2(k): rocks([(0,0,.32),(.5,-.12,.2)],k)
# name: (left, right, up, down in units on the screen, turned, how it is made)
SHEET={**{'st-'+c:(1.5,1.0,.95,.75,0,lambda c=c: st(c)) for c in ('blue','lilac','orange','mint','red','pink','yellow')},
 'ring':(1.6,1.15,.95,.85,0,ring),'star':(.9,.7,.6,.5,0,lambda: star3(0,0,.10,.42,'gold',.13)),'goldst':(1.7,1.15,1.0,.85,0,goldst),'cup':(1.9,1.2,2.2,.6,0,cup),
 'abacus':(3.0,1.7,3.1,.6,-.2,lm_abacus),'scale':(2.8,1.8,2.7,.9,-.2,lm_scale),'shapes':(2.9,1.9,2.8,.9,-.25,lm_shapes),'percent':(2.6,1.4,2.5,.6,-.25,lm_percent),'stats':(2.6,1.5,2.3,.7,-.25,lm_stats),'dice':(1.7,1.4,1.5,.7,0,dice),
 'book':(2.4,2.0,1.8,1.1,-.25,lm_book),'goal':(2.5,1.6,1.9,1.0,-.15,lm_goal),'tent':(2.6,2.4,2.5,1.4,.25,lm_tent),'stage':(3.6,2.1,2.9,1.0,-.12,lm_stage),'bun':(2.9,1.5,2.7,.8,-.2,lm_bun),
 'atom':(2.6,1.5,2.8,.7,0,lm_atom),'thermo':(3.0,1.2,3.0,.7,0,lm_thermo),'pend':(3.1,1.7,2.8,.9,-.3,lm_pend),'lever':(2.6,2.2,2.0,1.0,-.2,lm_lever),'balloon':(4.4,1.8,4.6,.9,0,lm_balloon),'tank':(3.0,1.9,3.0,1.1,-.25,lm_tank),
 'gate':(4.6,2.9,4.6,.7,0,lambda: gate(os.environ.get('GATE','Åk 7'))),'booth':(2.9,1.1,3.0,.7,-.45,booth),'sign':(1.9,1.1,1.7,.4,-.15,sign),
 **{f'tree-{k}':(3.0,1.5,3.3,.7,0,lambda k=k: treeat(0,0,0,1,k,k*2)) for k in range(4)},**{f'bush-{k}':(1.4,.9,.95,.6,0,lambda k=k: bushat(0,0,0,1,k,k)) for k in range(4)},
 'bush-4':(1.4,.9,1.05,.6,0,lambda: bushf(4,'pink')),'bush-5':(1.4,.9,1.05,.6,0,lambda: bushf(5,'yellow')),'rock-0':(.9,.9,.6,.5,0,lambda: stones2(3)),'rock-1':(.9,.9,.6,.5,0,lambda: stones2(8)),
 'fl-0':(1.1,1.0,.7,.6,0,lambda: garden(['pink','line'],9,1)),'fl-1':(1.1,1.0,.7,.6,0,lambda: garden(['yellow','red'],9,2)),'fl-2':(1.1,1.0,.7,.6,0,lambda: garden(['lilac','line'],9,3)),'ducks':(1.3,.6,.7,.4,0,ducks)}
def sheet(out,only=None):
    toon.start(); TREES.clear(); BUSH.clear(); BW=27.0;
    bpy.data.objects['sun'].rotation_euler=Vector((-.40,.36,-.85)).to_track_quat('-Z','Y').to_euler()      # shorter shadows, so that they stay on the island
    x=0; top=0; h=0; pos={}
    for n,(l,r,u,d,rz,f) in sorted(SHEET.items(),key=lambda q:-(q[1][2]+q[1][3])):
        if only and n not in only: continue
        if x+l+r>BW: x=0; top+=h; h=0
        pos[n]=(x+l-BW/2,-(top+u),l,r,u,d); x+=l+r; h=max(h,u+d)
    H=top+h
    for n,(px,su,l,r,u,d) in pos.items(): push(px,su/SN,0,SHEET[n][4]); SHEET[n][5](); pop()
    me=bpy.data.meshes.new('c'); me.from_pydata([(-60,-90,0),(60,-90,0),(60,20,0),(-60,20,0)],[],[(0,1,2,3)]); o=bpy.data.objects.new('catch',me); bpy.context.scene.collection.objects.link(o); o.is_shadow_catcher=True; me.materials.append(kit.mat('grass')); toon.finish(0)
    W=round(BW*PPU); Hp=round(H*PPU); kit.camera(max(BW,H),(W,Hp),0,0,38); cam=bpy.context.scene.camera; cam.data.clip_end=600; cam.location=Vector((0,-200*CS,200*SN))+Vector((0,SN,CS))*(-H/2); kit.render(f'{out}/sprites.png')
    json.dump({n:dict(box=[round((px-l+BW/2)*PPU),round((-su-u)*PPU),round((px+r+BW/2)*PPU),round((-su+d)*PPU)],at=[round((px+BW/2)*PPU,1),round(-su*PPU,1)]) for n,(px,su,l,r,u,d) in pos.items()},open(f'{out}/sprites.json','w')); print('DONE sprites',W,Hp,flush=True)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:]; os.makedirs(a[0],exist_ok=True)
    for n in a[2:]: sheet(a[0],os.environ.get('ONLY','').split() or None) if n=='sprites' else make(a[0],a[1],n)
