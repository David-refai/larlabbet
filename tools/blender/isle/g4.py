"""Island 4: the tree houses. Two houses in a giant tree with a bridge of ropes between them, stairs round the trunk, a trodden path between logs, mushrooms and pines."""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from toon import *
import toon, kit, g7
from g8 import base, cyl2
PAINT={
 'grass':lambda: paint('grass','#2f9156','#6cc56c','#125048',.8,.15,.12,.5,.6,.7), 'grassd':lambda: paint('grassd','#29854e','#5eb562','#0f4841',.8,.15,.08,.8,.6,.7), 'grass2':lambda: paint('grass2','#a09a3a','#d3c863','#5a5f36',.8,.15,.12,.5,.6,.7), 'grass2d':lambda: paint('grass2d','#948e34','#c5ba58','#525730',.8,.15,.08,.8,.6,.7), 'grass3':lambda: paint('grass3','#2f8f96','#79d2bd','#145468',.8,.15,.12,.5,.6,.7), 'grass3d':lambda: paint('grass3d','#29848b','#6ac3ae','#114c5e',.8,.15,.08,.8,.6,.7),
 'tuft':lambda: paint('tuft','#57b452','#a5e06a','#1f6e4a',.8,.15,.05,2,.4,.3), 'rock':lambda: paint('rock','#94684a','#c9986a','#54344a',.85,.15,.13,.9,.6,.8), 'stone':lambda: paint('stone','#a9a596','#d3d3b4','#5f6470',.75,.2,.08,1.7,.75,.5),
 'leaf':lambda: paint('leaf','#2f8a48','#83c94e','#114e48',.75,.2,.1,2.2,.8,.45), 'leaf2':lambda: paint('leaf2','#5aa63c','#b5dd58','#22683f',.75,.2,.1,2.2,.8,.45), 'pine':lambda: paint('pine','#1f7550','#58b06a','#0b4246',.75,.2,.1,2.2,.8,.45), 'bark':lambda: paint('bark','#8a5a3a','#b98154','#4a2c33',.85,.15,.12,2.4), 'birch':lambda: paint('birch','#ece6da','#ffffff','#9a94a4',.7,.2,.1,2.4),
 'path':lambda: paint('path','#b98055','#dda878','#754636',.88,.1,.14,.9,.85,.5), 'pathe':lambda: paint('pathe','#94603f','#b27a52','#5c3632',.88,.1,.08,1.5), 'curb':lambda: paint('curb','#8d5a37','#bb8250','#4c2c30',.8,.15,.14,2.6,.8,.35,isl=.10), 'cut':lambda: paint('cut','#e9b877','#ffdca0','#a8703f',.7,.2,.06,3,.5,.3),
 'cap4':lambda: paint('cap4','#e2483c','#ff8a68','#8f1f3a',.35,.5,.04,1.2,.6,.4,coat=.3), 'stem':lambda: paint('stem','#f6e6cc','#fffaf0','#bd9a86',.6,.25,.05,1.4,.7,.4), 'rope':lambda: paint('rope','#d9b27a','#f5d8a2','#8c6240',.8,.15), 'bone':lambda: paint('bone','#f2ead9','#fffdf4','#b3a7a8',.55,.3),
 'shir':lambda: paint('shir','#d9583f','#f58d62','#8a2838',.6,.25,.05,1.2,.7,.35,isl=.12), 'shib':lambda: paint('shib','#3b86c9','#7dbdf0','#22458f',.6,.25,.05,1.2,.7,.35,isl=.12), 'deck':lambda: plank('deck','#c07a42','#e6a862','#6d3a34'),
}
EDGE=lambda t: .75*math.cos(TAU*t)+.35*math.cos(2*TAU*t)      # sides that go in and out as they like
CURB=tuple((.715+.15*math.cos(PI*(1.12-1.24*i/7)),.11+.17*math.sin(PI*(1.12-1.24*i/7))) for i in range(8)); BLOCK=1.55; GAP=.05; CUT='cut'
BLOOMS=['line','lilac','yellow','line','red']; BEDS=(['line','lilac'],['yellow','line'],['red','line'])
def lay(I,P,a,b,skip):
    """a trodden path with flat stones in it"""
    ribbon('pathe',P,1.44,.05,.09); ribbon('path',P,1.24,.12,.05); at,L=I.along(P); n=round((L-a-b)/.78)
    for q in range(-math.ceil(a/.78),n+math.ceil(b/.78)):
        d=a+(q+.5)*(L-a-b)/n
        if .3<d<L-.3: p=at(d); r=random.Random(q*7+int(L)); o=(.2 if q%2 else -.2); t=at(d+.1)-at(d-.1); t.normalize(); x,y=p.x-t.y*o,p.y+t.x*o; prism('pave',[(x+.27*(1+r.uniform(-.14,.14))*math.cos(TAU*i/8),y+.23*(1+r.uniform(-.14,.14))*math.sin(TAU*i/8)) for i in range(8)],p.z+.08,p.z+.195)
PAINT['nut']=lambda: paint('nut','#5b3527','#7a4a33','#35202a',.7,.2)
PAINT['pave']=lambda: paint('pave','#cbb395','#e9d6b4','#8a6c62',.75,.2,.05,1.4,.6,.2,isl=.08)
def log(a,b,r,m='curb'):
    a,b=Vector(a),Vector(b); d=(b-a).normalized(); tube(m,[a,a.lerp(b,.33),a.lerp(b,.66),b],[r,r*1.04,r*.97,r],12); [tube('cut',[p-d*.012,p+d*.012],r*.93,12) for p in (a,b)]
def pile(I,s,x0,x1,zz):
    """the ramp rests on a pile of logs"""
    j=0
    while .30*(j+1)<I.DZ+.1:
        z=.30*j+.13; a=next((x for x in [x0+(x1-x0)*i/60 for i in range(61)] if zz(x)>z+.10),None)
        if a is not None: log((s*(a+.05*(j%2)),I.YR-.80,z),(s*(x1+.1),I.YR-.80,z),.155)
        j+=1
    for i in range(1,5): x=x0+(x1-x0)*(i+.55)/5.3; log((s*x,I.YR-1.0,0),(s*x,I.YR-1.0,zz(x)+.05),.10)
def lip(sg): rocks([(0,0,.26)],4+sg); ball('leaf2',(0,0,.27),.17,10,.45)
def fence(I,P):
    """posts and rope"""
    at,L=I.along(P); n=max(1,round(L/1.15)); Q=[at(L*i/n) for i in range(n+1)]
    for p in Q: log((p.x,p.y,p.z-.05),(p.x,p.y,p.z+.62),.085)
    for a,b in zip(Q,Q[1:]): tube('rope',[(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t+.50-.16*(1-(2*t-1)**2)) for t in [i/8 for i in range(9)]],.032,6)
def shroom(x,y,z,s,m='cap4',tilt=0,seed=1):
    rnd=random.Random(seed); push(x,y,z,seed,s); lathe('stem',(0,0,0),[(0,0),(.26,0),(.20,.25),(.17,.6),(.2,.95),(0,.95)],18); lathe('stem',(0,0,.86),[(.1,.0),(.62,.02),(.66,.08)],28); lathe(m,(0,0,.88),[(.60,.0),(.70,.05),(.68,.2),(.52,.46),(.28,.62),(0,.68)],30)
    for i in range(9): a=TAU*i/6+.3*(i//6); e=[.35,1.0][i//6] if i<8 else 1.5; q=.70*math.cos(e*.9); ball('stem',(q*math.cos(a),q*math.sin(a),.90+.64*math.sin(e*.95)),.10+.03*(i%2),8,.55)
    pop()
def tree(k):
    """0: an oak, 1: a pine, 2: a birch, 3: a mushroom as big as a tree"""
    rnd=random.Random(k)
    if k==0: ttree(0,0,2.8,1.05,'leaf',5,0); return
    if k==1:
        tube('bark',[(0,0,-.1),(0,0,1.0)],[.2,.13],10)
        for j in range(5): r=.98-.18*j; z=.62+.44*j; lathe('pine',(0,0,z),[(r*.35,.05),(r*.98,-.10),(r,-.02),(r*.62,.30),(.10,.66),(0,.70)],22); [ball('pine',(r*.93*math.cos(a),r*.93*math.sin(a),z-.06),.17*r+.03,8,.7) for a in [TAU*i/11+j for i in range(11)]]
        return
    if k==2:
        tube('birch',[(0,0,-.1),(.05,0,.8),(-.02,0,1.6),(.03,0,2.3)],[.14,.11,.09,.06],10); [box('ink',(.02+.09*math.sin(i*3),-.1,.3+.24*i),(.13,.06,.035)) for i in range(6)]; clump('leaf2',[(0,0,2.25,.62)]+[(math.cos(a)*.42,math.sin(a)*.4,1.75+.25*(i%2),.42) for i,a in enumerate([TAU*i/5 for i in range(5)])],8); return
    shroom(0,0,0,1.7,'cap4',0,1); shroom(.85,-.35,0,.8,'orange',0,2); shroom(-.7,-.4,0,.55,'cap4',0,3)
def fern(x,y,z,s,seed=1):
    push(x,y,z,seed,s)
    for i in range(9):
        a=TAU*i/9+.2*(i%2); L=.75 if i%2 else .6; P=[(L*t*math.cos(a),L*t*math.sin(a),.75*L*math.sin(t*2.3)) for t in [j/7 for j in range(8)]]; tube('leaf2',P,[.02]*8,5)
        for j in range(1,8): w=.16*(1-j/9); x_,y_,z_=P[j]; [ball('leaf2' if i%2 else 'leaf',(x_-sg*w*math.sin(a)*.8,y_+sg*w*math.cos(a)*.8,z_),w*.62,6,.35) for sg in (-1,1)]
    pop()
def bush(k):
    if k==0: fern(0,0,0,1.0,2)
    elif k==1: tbush(0,0,.48,'leaf',45,0); [ball('blue',(.45*math.cos(a),.42*math.sin(a)-.05,.32+.18*math.sin(i*2.2)),.07,8) for i,a in enumerate([TAU*i/11 for i in range(11)])]
    elif k==2: tbush(0,0,.48,'leaf2',47,0)
    else: shroom(0,0,0,.55,'cap4',0,4); shroom(.38,-.12,0,.36,'cap4',0,5); shroom(-.3,-.15,0,.30,'orange',0,6)
def bushf(k,c): fern(0,0,0,.95,k) if k==4 else (tbush(0,0,.46,'leaf',52,0),[ball('red',(.43*math.cos(a),.4*math.sin(a)-.05,.32+.18*math.sin(i*2.2)),.075,8) for i,a in enumerate([TAU*i/10 for i in range(10)])])
def stones(k): rocks([(0,0,.32),(.5,-.12,.2)],k); ball('leaf2',(0,.02,.34),.22,10,.4)
def swim():
    """a frog on a water-lily"""
    for x,y,r in ((0,0,.42),(-.75,.25,.3)): prism('leaf2',[(x+r*math.cos(a),y+r*math.sin(a)) for a in [.35+(TAU-.6)*i/18 for i in range(19)]]+[(x,y)],.0,.05)
    ball('mint',(0,0,.17),.2,14,.75); ball('mint',(.05,-.1,.3),.15,12,.8); [(ball('mint',(.05+q,-.12,.42),.065,8),ball('ink',(.05+q,-.17,.44),.035,6)) for q in (-.09,.09)]; ball('pink',(-.75,.25,.12),.12,10,.7)
def hut(roof,rz=0):
    """a tree house: a round floor with a rail of rope, plank walls, a gable roof with big shingles"""
    R=1.42; cyl('curb',(0,0,-.16),R+.04,.12,28); prism('deck',circ(0,0,R),-.05,.08); 
    for i in range(12):
        a=TAU*i/12+.13; log((1.3*math.cos(a),1.3*math.sin(a),.05),(1.3*math.cos(a),1.3*math.sin(a),.55),.05)
    tube('rope',[(1.3*math.cos(TAU*i/48+.13),1.3*math.sin(TAU*i/48+.13),.48-.07*abs(math.sin(TAU*i/8))) for i in range(48)],.028,6,True)
    w,d,h=.82,.68,1.15; push(0,.12,.08,rz)
    for i in range(7): x=-w+2*w*(i+.5)/7; (box('wood',(x,-d,h/2),(2*w/7*.96,.09,h)) if i not in (4,5) else None); box('wood',(x,d,h/2),(2*w/7*.96,.09,h))
    for sg in (-1,1):
        for i in range(5): box('wood',(sg*w,-d+2*d*(i+.5)/5,h/2),(.09,2*d/5*.96,h))
        [log((sg*w,y,0),(sg*w,y,h),.075) for y in (-d,d)]
    box('woodz',(.36,-d,h-.12),(.5,.1,.24)); slab('warm',.12,-d+.05,.6,-d+.07,0,h-.2); box('deck',(.16,-d-.2,.46),(.07,.42,.9),.3); slab('warm',-.62,-d-.055,-.16,-d-.05,.42,.84); [box('white',c,sz) for c,sz in (((-.39,-d-.06,.86),(.56,.05,.06)),((-.39,-d-.06,.40),(.62,.09,.07)),((-.39,-d-.06,.63),(.04,.05,.44)),((-.64,-d-.06,.63),(.05,.05,.46)),((-.14,-d-.06,.63),(.05,.05,.46)))]
    [slab('warm',w+.05,-.25,w+.055,.25,.42,.84)]; [box('white',(w+.06,0,z),(.05,.62,.06)) for z in (.4,.86)]
    H=.78; ov=.24
    for y in (-d,d): add('wood',[(-w,y-.045,h),(w,y-.045,h),(0,y-.045,h+H*.88),(-w,y+.045,h),(w,y+.045,h),(0,y+.045,h+H*.88)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)])
    n=5
    for sg in (-1,1):
        for j in range(n):          # rows of shingles
            t0,t1=j/n,(j+1.35)/n; L=w+ov
            for i in range(6):
                y0=-d-ov+(2*d+2*ov)*(i+(.0 if j%2 else .0))/6+.012; y1=y0+(2*d+2*ov)/6-.024; X=lambda t: sg*L*(1-t); Z=lambda t: h-.20+(H+.24)*t; t1b=min(1,t1); u=.075*(1-j*.0); V=[(X(t0),y0,Z(t0)+.02),(X(t0),y1,Z(t0)+.02),(X(t1b),y1,Z(t1b)-.05),(X(t1b),y0,Z(t1b)-.05)]; V+=[(x,y,z+u+(.03 if q<2 else 0)) for q,(x,y,z) in enumerate(V)]; add(roof,V,FB if sg<0 else [f[::-1] for f in FB])
    log((0,-d-ov-.05,h+H+.09),(0,d+ov+.05,h+H+.09),.07); pop()
DOOR=(.25,2.0); TURN=-.12; TALL=7.4
def house():
    tx,ty=0,1.5; L=(-2.05,-.05,1.95); Rr=(2.1,.25,3.05)
    # the trunk with its roots, and the boughs
    tube('bark',[(tx,ty,-.1),(tx-.05,ty,.5),(tx+.05,ty,1.7),(tx,ty,3.2),(tx-.15,ty+.1,4.6)],[1.25,.92,.78,.72,.5],18)
    for i in range(8): a=TAU*i/8+.25; r=1.75+.35*(i%3); tube('bark',[(tx+.55*math.cos(a),ty+.55*math.sin(a),.95),(tx+1.05*math.cos(a),ty+1.05*math.sin(a),.32),(tx+r*math.cos(a+.12),ty+r*math.sin(a+.12),-.08)],[.38,.30,.10],10)
    for P,r in (((( tx,ty,2.6),(1.1,1.3,3.7),(2.3,1.5,4.9)),(.42,.3,.2)),(((tx,ty,2.4),(-1.2,1.35,3.5),(-2.3,1.6,4.7)),(.42,.3,.2)),(((tx,ty,3.6),(.4,2.0,4.8),(.6,2.2,5.6)),(.5,.35,.25)),(((tx,ty,1.2),(-1.0,.7,1.55),(-1.9,.1,1.8)),(.3,.24,.16)),(((tx,ty,2.3),(1.1,.85,2.65),(1.95,.4,2.92)),(.3,.24,.16))): tube('bark',P,r,12)
    clump('leaf',[(0,2.3,5.9,1.5,.8),(-1.7,2.1,5.2,1.25,.8),(1.85,2.0,5.4,1.25,.8),(-.6,3.0,6.6,1.2,.8),(1.0,3.0,6.5,1.15,.8),(-2.7,2.5,4.7,.85,.8),(2.95,2.3,4.95,.85,.8)],3,k=6); clump('leaf2',[(-.55,1.55,6.35,.75,.75),(.95,1.45,6.2,.7,.75),(-1.75,1.25,5.65,.62,.75),(2.0,1.15,5.85,.62,.75),(.2,2.4,7.25,.8,.75)],8,k=5)
    push(*L,.18); hut('shir'); pop(); push(*Rr,-.2); hut('shib'); pop()
    for (x,y,z) in (L,Rr):          # struts under the floors
        for a in (-2.6,-1.57,-.5): log((x+.35*math.cos(a),y+.35*math.sin(a),z-.85),(x+1.15*math.cos(a),y+1.15*math.sin(a),z-.15),.07)
        log((x,y,z-1.15),(x,y,z-.1),.13)
    # the bridge of ropes, in front of the trunk
    A,B=(-.78,-.42,2.05),(.82,-.35,3.12); n=11; f=lambda t: (A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t-.0,A[2]+(B[2]-A[2])*t-.30*(1-(2*t-1)**2)); rz=math.atan2(B[1]-A[1],B[0]-A[0])
    for i in range(n): x,y,z=f((i+.5)/n); box('deck',(x,y,z),(.13,.62,.06),rz)
    for q in (-.3,.3):
        for h,r in ((.0,.03),(.42,.032)): tube('rope',[(f(i/12)[0],f(i/12)[1]+q,f(i/12)[2]+h) for i in range(13)],r,6)
        [tube('rope',[(f(i/6)[0],f(i/6)[1]+q,f(i/6)[2]),(f(i/6)[0],f(i/6)[1]+q,f(i/6)[2]+.42)],.018,5) for i in range(1,6)]
    # the stairs: round the trunk from the ground to the left floor
    m=11
    for i in range(m): a=math.radians(-62-9.6*i); z=.14+(L[2]-.18)*i/(m-1); r0,r1=.78,1.72; w=.17; prism('deck',[(tx+r0*math.cos(a-w*.7),ty+r0*math.sin(a-w*.7)),(tx+r1*math.cos(a-w),ty+r1*math.sin(a-w)),(tx+r1*math.cos(a+w),ty+r1*math.sin(a+w)),(tx+r0*math.cos(a+w*.7),ty+r0*math.sin(a+w*.7))],z-.06,z+.06); (log((tx+1.62*math.cos(a),ty+1.62*math.sin(a),z),(tx+1.62*math.cos(a),ty+1.62*math.sin(a),z+.6),.045) if i%2==0 else None)
    tube('rope',[(tx+1.62*math.cos(math.radians(-62-9.6*i)),ty+1.62*math.sin(math.radians(-62-9.6*i)),.14+(L[2]-.18)*i/(m-1)+.55) for i in range(m)],.032,6)
    # a slice of a trunk with the four, a rope ladder, lamps on a string, a swing
    push(.05,.45,3.95); disc2('cut',.80,.2); disc2('nut',.68,.24); pop(); text('4',.05,.26,3.47,1.4,'yellow',.13)
    for q in (-.17,.17): tube('rope',[(3.0+q,-.95,3.0),(3.02+q,-1.0,.05)],.025,5)
    for i in range(9): log((2.83,-.97,.3+.3*i),(3.2,-.97,.3+.3*i),.035,'wood')
    P=lambda t: (-2.9+5.9*t,-.85+.35*t,3.9+1.1*t-.75*(1-(2*t-1)**2)); tube('ink',[P(i/20) for i in range(21)],.014,5); [ball('lamp' if i%2 else 'warm',(P((i+.5)/11)[0],P((i+.5)/11)[1],P((i+.5)/11)[2]-.1),.085,10) for i in range(11)]
    glowlight(L[0],L[1]-1.0,L[2]+.9,16); glowlight(Rr[0],Rr[1]-1.0,Rr[2]+.9,16)
def disc2(m,r,w):
    """a round plate that stands"""
    n=32; add(m,[(r*math.cos(TAU*i/n),y,r*math.sin(TAU*i/n)) for y in (-w/2,w/2) for i in range(n)],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)])
def gate(name='Åk 4'):
    """two trees that lean together, with a sign of planks in ropes"""
    for sg in (-1,1):
        tube('bark',[(sg*2.0,0,-.1),(sg*1.95,0,.6),(sg*2.05,0,1.8),(sg*1.7,0,2.9),(sg*.75,0,3.55),(0,0,3.72)],[.48,.34,.28,.25,.2,.17],14); [tube('bark',[(sg*2.0+.2*math.cos(a),.2*math.sin(a),.45),(sg*2.0+.85*math.cos(a),.75*math.sin(a),-.05)],[.2,.06],8) for a in (.4,1.7,2.9,4.1,5.3)]; tube('bark',[(sg*2.0,0,2.1),(sg*2.7,.05,2.7)],[.16,.08],8)
        tube('rope',[(sg*1.0,-.12,3.4),(sg*.98,-.35,2.95)],.03,6)
    clump('leaf',[(-2.3,.1,3.3,.85,.8),(2.3,.1,3.3,.85,.8),(-1.2,.15,3.95,.7,.75),(1.2,.15,3.95,.7,.75),(0,.2,4.1,.75,.7)],5); clump('leaf2',[(-1.75,-.25,3.75,.45,.75),(1.8,-.25,3.8,.42,.75),(.1,-.2,4.35,.42,.75)],9)
    box('deck',(0,-.4,2.72),(2.4,.13,.46)); box('wood',(0,-.4,2.25),(2.55,.13,.46)); text(name,0,-.49,2.2,.86,'yellow',.1,bev=.02); shroom(-1.35,-.45,0,.42,'cap4',0,3); shroom(2.75,-.35,0,.5,'cap4',0,4); fern(-2.75,-.35,0,.7,3)
YARD=(lambda: camp(),lambda: (log((-.5,0,.18),(.5,.1,.18),.18),log((-.45,.38,.18),(.55,.45,.18),.18),log((-.4,.2,.48),(.5,.28,.48),.18)))
def camp():
    [box('bark',(0,0,.1),(.8,.18,.18),a) for a in (0,1.05,2.1)]; lathe('warm',(0,0,.15),[(.24,0),(.2,.25),(0,.7)],10); lathe('lamp',(0,0,.15),[(.14,0),(.1,.18),(0,.42)],8); [ball('stone',(.55*math.cos(a),.55*math.sin(a),.07),.13,8,.8) for a in [TAU*i/9 for i in range(9)]]; glowlight(0,-.2,.6,12)
def under(I,O):
    """roots that hang out of the earth"""
    for x,n in ((-I.HW*.62,1),(-I.HW*.3,2),(I.HW*.36,3),(I.HW*.66,4)): roots(x,min(q[1] for q in O if abs(q[0]-x)<.9)-.35,-.45,1.0+.25*(n%2),n)
def roots(x,y,z,s,seed):
    rnd=random.Random(seed)
    for i in range(3): u=(i-1)*.7+rnd.uniform(-.15,.15); L=rnd.uniform(.55,1.15)*s; q=rnd.uniform(-.35,.35); P=[(x+u*.5,y+.35,z+.1),(x+u*.9*s,y-.22,z-.35*L),(x+u*1.1*s+q*.5,y-.24,z-.9*L),(x+u*1.0*s+q,y-.12,z-1.35*L),(x+u*.9*s+q*1.6,y-.02,z-1.7*L)]; tube('bark',P,[.17*s,.13*s,.085*s,.05*s,.015],8)
def front(I,s,cl):
    for x,k in ((-I.HW+5.0,2),(-I.HW+6.7,3)): I.push(s*x,I.F-1.0,.1); (fern(0,0,0,.7,k) if k==2 else bush(3)); pop()
# ---------- landmarks, from the lessons of grade 4 ----------
def blocks10():
    """thousands, hundreds, tens and ones"""
    base(1.55,.62,.2); u=.125
    push(-.85,0,.2); box('blue',(0,0,.5*10*u),(10*u*.98,10*u*.98,10*u*.98)); [(box('line',(-.625+u*i*1,-.622,.625),(.014,.012,1.2)),box('line',(0,-.622,u*i),(1.2,.012,.014)),box('line',(-.625+u*i,0,1.232),(.014,1.2,.012)),box('line',(0,-.625+u*i,1.232),(1.2,.014,.012)),box('line',(.622,-.625+u*i,.625),(.012,.014,1.2)),box('line',(.622,0,u*i),(.012,1.2,.014))) for i in range(1,10)]; pop()
    box('mint',(.25,.05,.82),(.17,1.0,1.24)); [box('mint',(.48+.0*i,.05,.82),(.12,1.0,1.24)) for i in range(1)]; [cyl3('yellow',.80+.2*i,0,.2,.075,1.05) for i in range(2)]; [box('red',(.78+.24*i,-.42,.29),(.17,.17,.17)) for i in range(3)]
def cyl3(m,x,y,z,r,h): box(m,(x,y,z+h/2),(r*2,r*2,h))
def rounding():
    """a ball between two valleys: down to 30 or up to 40"""
    n=36; f=lambda x: .35+.95*math.exp(-(x*1.5)**2)+.22*max(0,abs(x)-1.1); X=[-1.6+3.2*i/n for i in range(n+1)]; V=[(x,-.32,f(x)) for x in X]+[(x,.32,f(x)) for x in X]+[(x,-.32,0) for x in X]+[(x,.32,0) for x in X]; k=n+1
    add('leaf2',V,[(i,i+1,k+i+1,k+i) for i in range(n)]+[(2*k+i,2*k+i+1,i+1,i) for i in range(n)]+[(k+i,k+i+1,3*k+i+1,3*k+i) for i in range(n)]+[(0,k,3*k,2*k),(n,2*k+n,3*k+n,k+n)])
    for x,t in ((-1.15,'30'),(1.15,'40')): tube('woodz',[(x,.25,.3),(x,.25,1.35)],.05,8); box('wood',(x,.2,1.35),(.72,.1,.46)); text(t,x,.13,1.2,.42,'line',.015)
    ball('red',(.32,-.02,f(.32)+.27),.26,18); [box('line',(x,-.325,.18),(.03,.02,.16 if i%5 else .26)) for i,x in enumerate([-1.45+.29*i for i in range(11)])]
def eggs():
    """3 times 4"""
    rslab('blue',-1.0,-.75,1.0,.75,0,.22,.14)
    for i in range(4):
        for j in range(3): x,y=-.72+.48*i,-.46+.46*j; cyl('dblue2',(x,y,.2),.19,.06,16); ball(['bone','cream','bone'][(i+j)%3],(x,y,.38),.175,14,1.25)
    add('blue',[(-1.0,.74,.2),(1.0,.74,.2),(1.0,1.25,1.25),(-1.0,1.25,1.25),(-1.0,.84,.2),(1.0,.84,.2),(1.0,1.35,1.25),(-1.0,1.35,1.25)],FB)
PAINT['dblue2']=lambda: paint('dblue2','#2a6cc0','#4d95e0','#173f8a',.6,.2)
def pizza():
    """seven eighths of a pizza"""
    cyl('wood',(0,0,0),1.15,.12,36); 
    for i in range(8):
        a0,a1=TAU*i/8+.03,TAU*(i+1)/8-.03; o=(0,0,0) if i!=6 else (.35*math.cos((a0+a1)/2),.35*math.sin((a0+a1)/2),.12); arc=[a0+(a1-a0)*k/6 for k in range(7)]; W=lambda r: [(o[0],o[1])]+[(o[0]+r*math.cos(a),o[1]+r*math.sin(a)) for a in arc]; prism('crust',W(1.0),.12+o[2],.26+o[2]); prism('cheese',W(.86),.2+o[2],.285+o[2]); tube('crust',[(o[0]+.96*math.cos(a),o[1]+.96*math.sin(a),.28+o[2]) for a in arc],.09,8)
        m=(a0+a1)/2; [cyl('red',(o[0]+r*math.cos(m+q),o[1]+r*math.sin(m+q),.27+o[2]),.12,.045,14) for r,q in ((.62,.12),(.38,-.1))]; ball('leaf',(o[0]+.68*math.cos(m-.2),o[1]+.68*math.sin(m-.2),.3+o[2]),.06,8,.5)
PAINT['crust']=lambda: paint('crust','#d9903f','#f7c06e','#8f5028',.7,.2); PAINT['cheese']=lambda: paint('cheese','#ffd257','#fff0a0','#d98a2a',.5,.3)
def ruler():
    """a ruler and a pencil"""
    push(0,.1,0,0); rslab('yellow',-1.5,-.12,1.5,.12,0,.75,.03); [box('ink',(-1.38+.23*i,-.125,.62 if i%2 else .57),(.03,.02,.2 if i%2 else .3)) for i in range(13)]; [text(str(i),-1.38+.46*i,-.125,.12,.30,'ink',.008) for i in range(7)]; pop()
    a,b=Vector((-1.3,-.65,.17)),Vector((.75,-.75,.17)); tube('red',[a,b],.16,6); tube('cut',[b,b+Vector((.34,-.015,0))],[.16,.06],6); tube('ink',[b+Vector((.33,-.015,0)),b+Vector((.45,-.02,0))],[.062,.01],6); tube('metal',[a-Vector((.18,0,0)),a],.165,12); ball('pink',a-Vector((.2,0,0)),.16,12)
def cuckoo():
    """a cuckoo clock"""
    tube('bark',[(0,.25,0),(0,.25,1.2)],.14,10); box('wood',(0,0,1.55),(1.15,.6,1.15)); add('shir',[(-.85,-.42,2.05),(0,-.42,2.75),(.85,-.42,2.05),(-.85,.4,2.05),(0,.4,2.75),(.85,.4,2.05),(-.85,-.42,2.2),(0,-.42,2.92),(.85,-.42,2.2),(-.85,.4,2.2),(0,.4,2.92),(.85,.4,2.2)],[(0,1,7,6),(1,2,8,7),(6,7,10,9),(7,8,11,10),(3,9,10,4),(4,10,11,5),(0,3,4,1),(1,4,5,2),(0,6,9,3),(2,5,11,8)])
    push(0,-.32,1.45); disc2('bone',.42,.08); [box('ink',(.33*math.sin(TAU*i/12),-.05,.33*math.cos(TAU*i/12)),(.035,.02,.09)) for i in range(12)]; beam('ink',(0,-.06,0),(.2,-.06,.12),.05,.03); beam('red',(0,-.07,0),(0,-.07,.33),.04,.03); pop(); slab('ink',-.14,-.33,.14,-.29,2.05,2.35); ball('yellow',(0,-.45,2.18),.12,12); lathe('orange',(0,-.55,2.17),[(.04,0),(0,.05)],8)
    for x,z in ((-.25,.5),(.2,.7)): tube('brass',[(x,-.1,1.0),(x,-.1,z+.2)],.015,5); lathe('bark',(x,-.1,z-.12),[(0,0),(.1,.08),(.08,.3),(0,.34)],10)
def field():
    """how long is the fence, how big is the bed?"""
    rslab('soil',-1.2,-.75,1.2,.75,0,.16,.06)
    for i in range(5):
        for j in range(3): x,y=-.85+.425*i,-.45+.45*j; lathe('orange',(x,y,.12),[(0,0),(.09,.0),(.1,.1),(0,.14)],10); [tube('leaf2',[(x,y,.24),(x+.1*math.cos(a),y+.1*math.sin(a),.48)],[.03,.01],5) for a in (0,2.1,4.2)]
    X=[(-1.3+.52*i,s) for i in range(6) for s in (-.85,.85)]; [box('white',(x,y,.3),(.12,.06,.6)) for x,y in X]; [box('white',(s,y,.3),(.06,.12,.6)) for s in (-1.3,1.3) for y in (-.42,0,.42)]; [(box('white',(0,s,z),(2.6,.04,.08)),) for s in (-.85,.85) for z in (.22,.45)]; [box('white',(s,0,z),(.04,1.7,.08)) for s in (-1.3,1.3) for z in (.22,.45)]
def tangram():
    """a fox of triangles and squares"""
    base(1.0,.4); 
    def pl(m,P): n=len(P); P=P if area(P)>0 else P[::-1]; add(m,[(x,-.1,z+.25) for x,z in P]+[(x,.1,z+.25) for x,z in P],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)])
    pl('orange',[(-.7,0),(.55,0),(-.08,.9)]); pl('red',[(.57,0),(1.05,.0),(.62,.75)]); pl('yellow',[(-.72,.02),(-.12,.9),(-.72,1.1)]); pl('bone',[(-.9,1.15),(-.1,1.15),(-.5,.72)]); pl('orange',[(-.92,1.17),(-.52,1.17),(-.92,1.75)]); pl('red',[(-.08,1.17),(-.48,1.17),(-.08,1.75)]); [ball('ink',(x,-.12,1.28),.045,8) for x in (-.68,-.32)]; ball('ink',(-.5,-.12,1.0),.06,8)
def applebars():
    """a diagram of apples"""
    base(1.3,.4); slab('wood',-1.25,.12,1.25,.24,.2,2.1)
    for i,(n,m) in enumerate(((2,'red'),(4,'yellow'),(3,'leaf2'),(1,'red'))):
        for k in range(n): x,z=-.9+.6*i,.42+.42*k; ball(m,(x,-.08,z),.19,14,.92); tube('bark',[(x,-.08,z+.14),(x+.03,-.08,z+.24)],.02,5); ball('leaf',(x+.09,-.08,z+.22),.05,6,.5)
def school():
    """a red school"""
    rslab('stone',-1.2,-.7,1.2,.7,0,.12,.08); box('shir2',(0,0,.7),(2.1,1.1,1.15)); [box('white',(sx*1.05,sy*.55,.7),(.1,.1,1.15)) for sx in (-1,1) for sy in (-1,1)]; H=.75
    add('ink',[(-1.25,-.78,1.2),(1.25,-.78,1.2),(1.25,0,1.2+H),(-1.25,0,1.2+H),(-1.25,-.72,1.32),(1.25,-.72,1.32),(1.25,0,1.33+H),(-1.25,0,1.33+H)],FB); add('ink',[(-1.25,0,1.2+H),(1.25,0,1.2+H),(1.25,.78,1.2),(-1.25,.78,1.2),(-1.25,0,1.33+H),(1.25,0,1.33+H),(1.25,.72,1.32),(-1.25,.72,1.32)],FB); [add('shir2',[(sx*1.03,-.55,1.25),(sx*1.03,.55,1.25),(sx*1.03,0,1.2+H)],[(0,1,2) if sx>0 else (2,1,0)]) for sx in (-1,1)]
    slab('white',-.22,-.6,.22,-.54,.12,.95); slab('blue',-.17,-.62,.17,-.58,.12,.9); [(slab('white',x-.2,-.59,x+.2,-.54,.55,1.0),slab('warm',x-.15,-.6,x+.15,-.57,.6,.95)) for x in (-.68,.68)]; slab('warm',1.05,-.2,1.07,.2,.55,.95); box('white',(-.0,0,2.05),(.42,.42,.4)); lathe('ink',(0,0,2.25),[(0,0),(.36,0),(0,.4)],4,PI/4,PI/4+TAU); ball('gold',(0,-.2,2.05),.1,10); text('4A',0,-.6,1.02,.0001,'line',.01)
PAINT['shir2']=lambda: plank('shir2','#c8402f','#e8694a','#7c1f2c')
def dog():
    """the dog Kexi and its house"""
    box('wood',(.55,.2,.5),(1.1,1.0,1.0)); push(.55,-.31,.4); disc2('ink',.32,.03); pop(); slab('ink',.23,-.325,.87,-.295,0,.4); [add('shib',[(.55,-.45,1.55),(.55,.85,1.55),(.55+sg*.78,.85,.85),(.55+sg*.78,-.45,.85),(.55,-.45,1.68),(.55,.85,1.68),(.55+sg*.78,.85,.98),(.55+sg*.78,-.45,.98)],[f[::-1] for f in FB] if sg>0 else FB) for sg in (-1,1)]; add('wood',[(0,-.3,1),(1.1,-.3,1),(.55,-.3,1.5)],[(0,1,2)])
    c='cream'; x=-.75; lathe(c,(x,-.35,0),[(0,0),(.34,.02),(.36,.25),(.24,.6),(0,.7)],18); ball(c,(x,-.42,.88),.31,18,.92); ball('white',(x,-.66,.80),.16,12,.8); ball('ink',(x,-.81,.84),.055,8); [(ball('ink',(x+q,-.68,.97),.042,8),ball('orange',(x+q*2.3,-.4,.95),.12,10,1.6),ball(c,(x+q*1.6,-.68,.08),.11,10,.8)) for q in (-.12,.12)]; torus('red',(x,-.38,.64),.23,.045); tube(c,[(x-.2,-.1,.12),(x-.45,.05,.3),(x-.45,.05,.5)],[.08,.06,.04],8); push(-.05,-.85,.0); lathe('blue',(0,0,0),[(0,0),(.26,0),(.2,.16),(.15,.1),(0,.1)],18); pop()
def torus(m,c,r,w): tube(m,[(c[0]+r*math.cos(TAU*i/24),c[1]+r*math.sin(TAU*i/24),c[2]) for i in range(24)],w,8,True)
def seesaw():
    """heavy and light: a stone and a feather"""
    log((0,-.35,.32),(0,.35,.32),.3); beam('wood',(-1.45,0,.28),(1.45,0,1.02),.5,.1); push(-1.05,0,.45); rocks([(0,0,.42)],5); pop(); P=[(1.0+.12*math.sin(t*2),-.05,1.0+.95*t) for t in [i/8 for i in range(9)]]; tube('line',P,.025,6); [ball('white' if i%2 else 'cream',(P[i][0]+sg*.13*math.sin(PI*(i+.6)/9),-.05,P[i][2]+.04),.15*math.sin(PI*(i+.9)/9.6)+.02,8,.8) for i in range(1,9) for sg in (-1,1)]
def snowman():
    ball('line2',(0,0,.5),.58,24,.92); ball('line2',(0,0,1.25),.42,22,.95); ball('line2',(0,0,1.85),.31,20,.97); lathe('orange',(0,0,0),[(0,0)],4) if 0 else tube('orange',[(0,-.28,1.85),(0,-.62,1.82)],[.075,.01],8); [ball('ink',(q,-.27,1.95),.045,8) for q in (-.11,.11)]; [ball('ink',(0,-.42+.0*i,1.15+.2*i),.05,8) for i in range(2)]; torus('red',(0,0,1.60),.27,.085); beam('red',(.16,-.26,1.58),(.24,-.44,1.15),.14,.07); cyl('ink',(0,0,2.08),.36,.05,20); cyl('ink',(0,0,2.1),.23,.34,20); cyl('red',(0,0,2.13),.24,.08,20); [tube('bark',[(sg*.35,0,1.35),(sg*.85,-.05,1.65),(sg*1.0,-.05,1.9)],[.035,.03,.015],6) for sg in (-1,1)]; [tube('bark',[(sg*.85,-.05,1.65),(sg*1.05,-.05,1.65)],[.025,.012],5) for sg in (-1,1)]; [ball('line2',(1.1*math.cos(a),.7*math.sin(a),.02),.3,12,.35) for a in (.2,1.5,2.9,4.0,5.2)]
PAINT['line2']=lambda: paint('line2','#eaf3fc','#ffffff','#9fb6de',.5,.3,.03,1,.6,.4)
def key():
    """where is the key? by the door"""
    rslab('stone',-.75,-.4,.75,.4,0,.18,.1); box('wood',(0,.1,1.15),(1.1,.16,1.95)); [box('shir',(0,.0,z),(.95,.06,.75)) for z in (.75,1.62)]; box('white',(0,.12,2.18),(1.35,.22,.16)); [box('white',(sg*.62,.12,1.15),(.16,.2,2.0)) for sg in (-1,1)]; ball('gold',(.38,-.1,1.15),.09,10)
    x,y,z=-.62,-.62,.95; torus2('gold',(x,y,z),.27,.07); tube('gold',[(x+.2,y,z-.2),(x+.85,y,z-.85)],.065,8); [beam('gold',(x+q,y,z-q),(x+q+.17,y,z-q+.17),.09,.09) for q in (.62,.80)]
def torus2(m,c,r,w): tube(m,[(c[0]+r*math.cos(TAU*i/28),c[1],c[2]+r*math.sin(TAU*i/28)) for i in range(28)],w,8,True)
def cake():
    """the party"""
    cyl('white',(0,0,0),1.0,.1,36); cyl('pink',(0,0,.1),.82,.5,36); cyl('cream',(0,0,.55),.86,.14,36); [ball('cream',(.84*math.cos(a),.84*math.sin(a),.5-.06*(i%3)),.11,10,1.3) for i,a in enumerate([TAU*i/18 for i in range(18)])]; cyl('mint',(0,0,.69),.52,.38,32); cyl('cream',(0,0,1.03),.55,.1,32); [ball('red',(.7*math.cos(a),.7*math.sin(a),.76),.085,10) for a in [TAU*i/10 for i in range(10)]]
    for i in range(4): a=TAU*i/4+.4; x,y=.3*math.cos(a),.3*math.sin(a); cyl(['blue','yellow','red','lilac'][i],(x,y,1.12),.04,.36,8); lathe('lamp',(x,y,1.5),[(.0,0),(.045,.05),(0,.16)],8)
    for x,y,z,m in ((-1.35,.35,2.0,'red'),(-1.1,.55,2.45,'blue'),(1.3,.4,2.2,'yellow')): ball(m,(x,y,z),.33,18,1.18); tube('ink',[(x,y,z-.38),(x*.93,y,z-.9),(x*.95,y,.1)],.012,4)
def heart():
    """the heart"""
    base(.75,.5); n=40; f=lambda t: (.062*16*math.sin(t)**3,.062*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))); V=[];m=7
    for j in range(m): e=PI*j/(m-1); k=math.sin(e)**.5 if 0<j<m-1 else .12; V+=[(f(TAU*i/n)[0]*k,-.38*math.cos(e),1.35+f(TAU*i/n)[1]*k) for i in range(n)]
    add('red',V,[(j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n) for j in range(m-1) for i in range(n)]+[tuple(range(n)),tuple(range((m)*n-1,(m-1)*n-1,-1))]); tube('blue',[(-.25,.0,1.9),(-.3,.0,2.35),(-.7,.0,2.45)],.13,10); tube('red',[(.15,.0,1.9),(.2,.0,2.45),(.65,.0,2.4)],.15,10); tube('line',[(-.95,-.42,1.4),(-.45,-.42,1.4),(-.3,-.42,1.75),(-.1,-.42,1.0),(.1,-.42,1.55),(.2,-.42,1.4),(.9,-.42,1.4)],.04,6)
def bones():
    """a friendly skeleton that waves"""
    base(.7,.4); [tube('bone',[(sg*.17,0,.2),(sg*.15,0,.95)],.07,8) for sg in (-1,1)]; [ball('bone',(sg*.17,-.06,.25),.12,10,.7) for sg in (-1,1)]; ball('bone',(0,0,1.0),.23,14,.6); tube('bone',[(0,0,1.0),(0,0,1.75)],.055,8); [torus3('bone',(0,0,1.28+.16*i),.24+.03*i,.04) for i in range(3)]; tube('bone',[(-.42,0,1.72),(.42,0,1.72)],.055,8); tube('bone',[(.42,0,1.72),(.68,0,1.4),(.62,-.1,1.05)],.05,8); tube('bone',[(-.42,0,1.72),(-.75,0,1.6),(-.85,-.05,2.05)],.05,8); [ball('bone',p,.1,10) for p in ((.62,-.1,1.0),(-.86,-.05,2.12))]; ball('bone',(0,-.02,2.18),.34,20,.95); rslab('bone',-.17,-.3,.17,.0,1.80,1.98,.06); [ball('ink',(q,-.3,2.2),.085,10) for q in (-.13,.13)]; tube('ink',[(-.13+.065*i,-.35,2.0-.04*math.sin(PI*i/4)) for i in range(5)],.018,5)
def torus3(m,c,r,w): tube(m,[(c[0]+r*math.cos(TAU*i/24),c[1]+r*.7*math.sin(TAU*i/24),c[2]) for i in range(24)],w,8,True)
def brain():
    """the brain, in a glass dome"""
    cyl('wood',(0,0,0),.85,.22,32); cyl('brass',(0,0,.2),.80,.08,32); [clump('pink',[(sg*.31,0,1.12,.52,.95),(sg*.32,-.36,1.02,.34,.95),(sg*.32,.36,1.0,.36,.9)],sg+3,lump=.30,freq=2.9,k=5) for sg in (-1,1)]; tube('pink',[(0,.12,.85),(0,.15,.3)],[.17,.11],10)
    for i,(x,z) in enumerate(((-1.0,1.7),(1.05,1.5),(.6,2.15))): star3up(x,-.1,z,.17)
def star3up(x,y,z,r): V=[(x+(r if i%2==0 else r*.48)*math.sin(TAU*i/10),z+(r if i%2==0 else r*.48)*math.cos(TAU*i/10)) for i in range(10)]; n=10; V=V if area(V)>0 else V[::-1]; add('gold',[(a,y-.04,b) for a,b in V]+[(a,y+.04,b) for a,b in V],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)])
def sunflower(x=0,y=0,h=2.0,s=1.0):
    tube('leaf2',[(x,y,0),(x+.05,y,h*.5),(x,y-.05,h)],.06*s,8); [ball('leaf2',(x+sg*.28*s,y,h*(.35+.12*(sg>0))),.24*s,10,.35) for sg in (-1,1)]; push(x,y-.1,h,0,s)
    for i in range(14): a=TAU*i/14; ball('yellow',(.40*math.cos(a),-.02,.40*math.sin(a)),.15,8)
    push(0,-.08,0); disc2('bark',.30,.16); pop(); [ball('ink',(q,-.17,.05),.035,6) for q in (-.1,.1)]; tube('ink',[(-.1+.05*i,-.17,-.08-.05*math.sin(PI*i/4)) for i in range(5)],.018,5); pop()
def photosyn():
    """a plant that lives on light"""
    lathe('orange',(-.35,0,0),[(0,0),(.36,0),(.5,.6),(.55,.6),(.55,.72),(.4,.72),(.4,.62),(0,.62)],24); push(-.35,0,.6); sunflower(0,0,1.2,.95); pop(); ball('lamp2',(1.0,.1,2.35),.34,20); [tube('lamp2',[(1.0+.44*math.cos(a),.1,2.35+.44*math.sin(a)),(1.0+.62*math.cos(a),.1,2.35+.62*math.sin(a))],.05,6) for a in [TAU*i/10 for i in range(10)]]; [tube('lamp2',[(.62-.13*i,.05,1.95+.12*i),(.38-.13*i,.03,1.65+.12*i)],.03,5) for i in (0,1)]
PAINT['lamp2']=lambda: kit.emit('lamp2','#ffd23e',1.25); toon.SOFT|={'lamp2'}
def butterfly():
    """egg, caterpillar, butterfly"""
    log((-1.3,.15,.75),(1.2,.15,1.05),.12); tube('bark',[(-.9,.2,0),(-.8,.17,.8)],[.16,.1],8); tube('bark',[(.9,.2,0),(.75,.17,1.0)],[.16,.1],8); [ball('leaf2',(.95+.2*q,.1,1.3+.12*abs(q)),.17,10,.5) for q in (-1,0,1)]
    for i in range(6): ball(['leaf2','yellow'][i%2],(-1.05+.19*i,.1,1.0+.02*i+.07*math.sin(i*1.4)),.14,12)
    [ball('ink',(-1.18,.0+q,1.05),.03,6) for q in (-.05,.12)]; c=(.42,-.15,1.95); tube('ink',[(c[0],c[1],c[2]-.3),(c[0],c[1],c[2]+.32)],.055,8); ball('ink',(c[0],c[1],c[2]+.36),.08,8)
    for sg in (-1,1): push2=[(.42,.30,.36,'orange'),(.36,-.22,.27,'yellow')]; [(ball3(m,(c[0]+sg*x,c[1]-.06,c[2]+z),r),ball3('line',(c[0]+sg*x*1.15,c[1]-.12,c[2]+z),r*.3)) for x,z,r,m in push2]; tube('ink',[(c[0],c[1],c[2]+.4),(c[0]+sg*.16,c[1],c[2]+.62)],.014,5)
def ball3(m,c,r): lathe3(m,c,r)
def lathe3(m,c,r):
    n=20; V=[];k=5
    for j in range(k): e=PI*j/(k-1); q=max(.02,math.sin(e))*r; V+=[(c[0]+q*math.cos(TAU*i/n),c[1]-.06*math.cos(e),c[2]+q*math.sin(TAU*i/n)) for i in range(n)]
    add(m,V,[(j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n) for j in range(k-1) for i in range(n)])
def bins():
    """sorting: the cycle of matter"""
    for x,m in ((-.95,'blue'),(0,'leaf2'),(.95,'yellow')): prism(m,[(x-.32,-.3),(x+.32,-.3),(x+.32,.3),(x-.32,.3)],.08,.95); rslab(m,x-.4,-.38,x+.4,.38,.95,1.08,.08); [cyl('ink',(x+q,.25,0),.09,.1,10) for q in (-.22,.22)]; push(x,-.32,.52); [tube('line',[(.17*math.cos(a+t),-.0,.17*math.sin(a+t)) for t in [i*.3 for i in range(6)]],.03,6) for a in (0.3,2.4,4.5)]; pop()
    box('bone',(-.95,0,1.25),(.35,.3,.3),.3); ball('red',(0,0,1.2),.17,12); lathe('flask',(.95,0,1.05),[(.12,0),(.12,.3),(.05,.42),(.05,.55)],14)
def toycar():
    """what stopped the car?"""
    rslab('red',-1.2,-.42,.35,.42,.28,.72,.12); rslab('red',-.85,-.36,-.05,.36,.7,1.12,.12); slab('ink',-.78,-.375,-.12,-.34,.78,1.02); slab('ink',-.055,-.28,-.03,.28,.78,1.02); [push(x,-.42,.28) or cyl2('ink',.25,.16) or pop() for x in (-.85,0)]; ball('lamp2',(.35,-.25,.52),.08,8); rocks([(1.0,0,.55)],7); [tube('yellow',[(.55,-.5,.9+.25*i),(.75,-.6,1.05+.3*i)],.035,5) for i in range(2)]
def orbit():
    """day and night: the sun, the earth and the moon"""
    cyl('wood',(0,0,0),.6,.18,28); tube('brass',[(0,0,.15),(0,0,1.5)],.06,8); ball('lamp2',(0,0,1.75),.42,22); tube('brass',[(0,0,1.0),(1.1,-.35,1.0),(1.1,-.35,1.35)],.04,8); ball('blue',(1.1,-.35,1.62),.3,20); [ball('leaf2',(1.1+.2*math.cos(a),-.35-.2*abs(math.sin(a)),1.62+q),.12,10) for a,q in ((2.2,.1),(1.2,-.08),(.6,.14))]; tube('brass',[(1.1,-.35,1.2),(1.62,-.55,1.2),(1.62,-.55,1.5)],.022,6); ball('bone',(1.62,-.55,1.6),.12,12); tube('brass',[(1.15*math.cos(TAU*i/40),1.15*math.sin(TAU*i/40),1.0) for i in range(40)],.022,6,True)
def ice():
    """why does ice melt? three blocks of ice, a puddle and the sun"""
    [prism(m,[(k*1.35*math.cos(TAU*i/48)*(1+.10*math.sin(3*TAU*i/48+1)),-.1+k*.85*math.sin(TAU*i/48)*(1+.08*math.sin(5*TAU*i/48))) for i in range(48)],0,z) for m,k,z in (('foam',1,.03),('water',.93,.05))]
    for x,y,z,w,a in ((-.42,.05,.42,.78,.15),(.46,-.05,.38,.70,-.25),(.0,.05,1.10,.64,.5)): box('ice',(x,y,z),(w,w,w),a); [ball('white',(x+dx*w,y-w*.42,z+dz*w),.05*w,8) for dx,dz in ((-.2,.15),(-.05,-.2),(.22,.05))]
    [ball('ice',p,r,10,1.3) for p,r in (((-.85,-.42,.12),.09),((.88,-.5,.12),.10),((.1,-.62,.10),.08))]
    push(1.05,.35,1.75); ball('lamp2',(0,0,0),.34,20); [beam('lamp2',(.45*math.cos(a),0,.45*math.sin(a)),(.62*math.cos(a),0,.62*math.sin(a)),.09,.09) for a in [TAU*i/10 for i in range(10)]]; pop()
PAINT['ice']=lambda: paint('ice','#8fdcf7','#e6fbff','#4fa3dc',.12,.7,.03,1.2,.5,.4,coat=.6,glow=.10)
SHEET={'blocks10':(2.4,1.8,1.9,.9,-.25,blocks10),'rounding':(2.4,1.7,1.8,.6,-.15,rounding),'eggs':(1.9,1.3,1.7,1.0,-.2,eggs),'pizza':(1.9,1.4,1.2,1.1,0,pizza),'ruler':(2.1,1.7,.95,.9,-.15,ruler),'cuckoo':(2.6,1.1,2.8,.5,-.25,cuckoo),'field':(2.0,1.6,1.3,1.0,-.2,field),'tangram':(2.2,1.3,2.0,.6,-.25,tangram),'applebars':(2.6,1.5,2.0,.6,-.25,applebars),
 'school':(2.6,1.5,2.6,.8,-.3,school),'dog':(2.1,1.6,2.0,.8,-.1,dog),'camp':(1.4,1.0,1.0,.7,0,camp),'seesaw':(2.6,1.7,2.0,.7,-.15,seesaw),'snowman':(2.4,1.5,2.4,.8,0,snowman),'key':(2.6,1.1,2.4,.8,-.25,key),'cake':(2.9,1.7,2.6,.9,0,cake),'bun':(2.9,1.5,2.7,.8,-.2,lambda: __import__('landmarks').lm_bun()),
 'heart':(2.5,1.2,2.4,.6,-.15,heart),'bones':(2.4,1.1,2.5,.6,-.15,bones),'brain':(2.0,1.4,2.1,.8,0,brain),'photosyn':(2.7,1.7,2.7,.6,0,photosyn),'butterfly':(2.3,1.5,2.4,.6,0,butterfly),'bins':(2.1,1.6,1.7,.7,-.2,bins),'toycar':(2.0,1.7,1.4,.7,-.2,toycar),'orbit':(2.2,2.0,2.1,.8,0,orbit),'ice':(2.2,2.0,2.7,1.0,0,ice)}
CAM=dict(scale=14.2,cz=1.7)
def outside(Y):
    O=[(-4.6,-3.0),(-1.9,-4.1),(1.0,-3.9),(3.6,-3.7),(5.0,-1.8),(4.7,1.0),(4.9,2.7),(1.9,3.8),(-1.6,3.5),(-4.0,3.9),(-5.2,1.6),(-4.7,-.7)]; G=land(O,6,5.0); push(.15,.55,0); house(); pop()
    a=smooth([(-4.1,-2.7),(-2.9,-3.35),(-1.75,-2.9),(-1.9,-1.9),(-3.2,-1.6),(-4.2,-1.9)],2); tpool(a,seed=2); push(-2.7,-2.3,.13); swim(); pop(); Y.spill((-3.9,-3.0),(-2.95,-3.5)); Y.landing(1.0,-3.85,'deck')
    for i in range(5): stepstone(.95+.12*math.sin(i*2),-2.95+.52*i,.33,.08,i)
    push(3.2,-2.35,.1); camp(); pop(); push(3.95,-1.3,.1,.9); log((-.6,0,.17),(.6,0,.17),.17); pop(); push(2.4,-3.2,.1,.2); log((-.55,0,.17),(.55,0,.17),.17); pop()
    for x,y,s,k,q in ((-4.35,2.75,1.0,1,.3),(4.3,2.2,1.05,1,.5),(-4.55,.35,.75,2,.2),(4.45,.2,.42,3,0),(-3.5,3.4,.75,1,0),(3.6,3.0,.8,1,1)): Y.tree(x,y,.08,s,k,q)
    for i,(x,y,s,k) in enumerate(((-4.3,-.9,.9,3),(-1.2,-3.6,.8,0),(4.3,-2.5,.8,0),(2.6,2.9,.8,1),(-2.6,2.9,.9,0),(-4.75,1.4,.7,3),(2.35,-1.3,.7,3))): Y.bush(x,y,.1,s,k,i)
    S=smooth(O,3); [roots(x,min(q[1] for q in S if abs(q[0]-x)<.4)-.1,-.45,.8,n) for x,n in ((-1.2,1),(2.7,3),(3.9,2))]; Y.meadow(G,[circ(.15,2.0,2.6),rect(.2,-4,1.8,-.6),offset(a,.35),circ(3.2,-2.35,.8)],BLOOMS,90,24)
