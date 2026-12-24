"""Island 6: the workshop. A tall gable of timber with a loft, a water wheel under a trough, gears of brass, a road of planks, wheat-yellow and terracotta ground on red canyon rock."""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from toon import *
import toon, kit, g7, g9
from g8 import base, cyl2
from g4 import disc2, torus, torus2, log, star3up, shroom
PAINT={
 'grass':lambda: paint('grass','#e6b741','#fbe188','#a8702c',.8,.15,.12,.5,.6,.7), 'grassd':lambda: paint('grassd','#dba936','#f0d274','#996428',.8,.15,.08,.8,.6,.7), 'grass2':lambda: paint('grass2','#e08a5c','#fbbd92','#96463f',.8,.15,.12,.5,.6,.7), 'grass2d':lambda: paint('grass2d','#d47d50','#efac80','#883d38',.8,.15,.08,.8,.6,.7),
 'tuft':lambda: paint('tuft','#c9b23a','#f3e07a','#7d7a2e',.8,.15,.05,2,.4,.3), 'rock':lambda: paint('rock','#bd6644','#eda475','#6d2f3e',.85,.15,.14,.9,.6,.8), 'stone':lambda: paint('stone','#dcbf98','#f8e5c2','#94705f',.75,.2,.07,1.7,.75,.5),
 'leaf':lambda: paint('leaf','#6f9a3c','#b9d160','#345f45',.75,.2,.1,2.2,.8,.45), 'leaf2':lambda: paint('leaf2','#a3b545','#dee07a','#5b7238',.75,.2,.1,2.2,.8,.45), 'gleaf':lambda: paint('gleaf','#f0a034','#ffd874','#a8522e',.75,.2,.1,2.2,.8,.45), 'bark':lambda: paint('bark','#84503a','#b57d56','#44272e',.85,.15,.1,3),
 'path':lambda: plank('path','#c98a4e','#ebb576','#7d4838'), 'path2':lambda: plank('path2','#bd7c43','#dfa568','#734034'), 'pathe':lambda: paint('pathe','#74432f','#8f5a3c','#452730',.8,.1,.05,1.5), 'curb':lambda: plank('curb','#8f5330','#bd7c4a','#4e2a2a'), 'cut':lambda: paint('cut','#e9b877','#ffdca0','#a8703f',.7,.2,.06,3,.5,.3),
 'deck':lambda: plank('deck','#c57c3f','#eaa95e','#743a32'), 'wood':lambda: plank('wood','#cf8745','#f0b568','#7b3f33'), 'dwood':lambda: plank('dwood','#7d4630','#a86a45','#452430'), 'shin':lambda: paint('shin','#4f9a94','#98d8c4','#22585f',.6,.25,.06,1.2,.7,.35,isl=.12),
 'iron':lambda: paint('iron','#5d6480','#9ca5c2','#2c3050',.4,.45,.05,1,.6,.4), 'wheat':lambda: paint('wheat','#f3c84e','#fff0a0','#b5762e',.8,.15,.08,3), 'fire':lambda: kit.emit('fire','#ff8a2e',1.4),
}
PAINT=g9.PAINT|PAINT      # the pages of its landmarks come from grade 9: what has no paint here keeps that grade's
toon.SOFT|={'fire'}
EDGE=lambda t: 1.3*(abs(((t+.5)%1)-.5)*-4+1)*.8      # sides that go in and out in straight lines, like a canyon
CURB=((.585,-.02),(.585,.29),(.60,.31),(.79,.31),(.805,.29),(.805,-.02)); BLOCK=1.75; GAP=.035; CUT='cut'; SQUARE=True
BLOOMS=['red','orange','line','red','yellow']; BEDS=(['red','line'],['orange','yellow'],['line','red'])
def lay(I,P,a,b,skip):
    """a road of planks with nails"""
    ribbon('pathe',P,1.44,.02,.09); I.tiles(['path','path2','path'],P,a,b,.33,1.18,.12,.075,.035,1); at,L=I.along(P); n=round((L-a-b)/.33); s=(L-a-b)/n
    for q in range(-math.ceil(a/s),n+math.ceil(b/s)):
        d=a+(q+.5)*s
        if .2<d<L-.2:
            p=at(d); t=at(d+.1)-at(d-.1); t.z=0; t.normalize(); [ball('iron',(p.x-t.y*o,p.y+t.x*o,p.z+.197),.028,6,.5) for o in (-.45,.45)]
def pile(I,s,x0,x1,zz):
    """the ramp stands on a trestle of beams"""
    X=[x0+(x1-x0)*q for q in (.16,.34,.52,.70,.88,1.0)]
    for y in (-.72,.5):
        for i,x in enumerate(X):
            z=zz(x); beam('curb',(s*x,I.YR+y,0),(s*x,I.YR+y,z+.06),.2,.2)
            if i and z>.35: q=X[i-1]; beam('dwood',(s*q,I.YR+y,.08),(s*x,I.YR+y,z-.08),.11,.13); (beam('dwood',(s*x,I.YR+y,.08),(s*q,I.YR+y,zz(q)-.05),.11,.13) if zz(q)>.4 else None)
    beam('curb',(s*x0,I.YR-.74,.0),(s*x1,I.YR-.74,I.DZ),.16,.2); slope=[(s*x,I.YR,zz(x)-.05) for x in [x0+(x1-x0)*i/20 for i in range(21)]]; ribbon('dwood',slope,1.5,-.0,.05)
def lip(sg): beam('curb',(0,-.05,-.4),(0,-.05,.5),.22,.22); box('cut',(0,-.05,.52),(.2,.2,.03))
def fence(I,P):
    """a fence of crossed planks"""
    at,L=I.along(P); n=max(1,round(L/1.25)); Q=[at(L*i/n) for i in range(n+1)]
    for p in Q: beam('curb',(p.x,p.y,p.z-.05),(p.x,p.y,p.z+.62),.13,.13)
    for a,b in zip(Q,Q[1:]): [beam('wood',(a.x,a.y,a.z+u),(b.x,b.y,b.z+v),.05,.09) for u,v in ((.12,.5),(.5,.12))]; beam('wood',(a.x,a.y,a.z+.56),(b.x,b.y,b.z+.56),.07,.09)
def gear(c,r,m='brass',w=.16,teeth=12,a0=0,flat=False):
    """a gear that stands (or lies)"""
    n=teeth*4; R=[r*(1.16 if i%4 in (1,2) else .98) for i in range(n)]; A=[TAU*(i+(.15 if i%4==1 else -.15 if i%4==2 else 0))/n+a0 for i in range(n)]; H=.42; q=lambda x,z,y: (c[0]+x,c[1]+y,c[2]+z) if not flat else (c[0]+x,c[1]+z,c[2]+y)
    V=[q(R[i]*math.cos(A[i]),R[i]*math.sin(A[i]),y) for y in (-w/2,w/2) for i in range(n)]+[q(r*H*math.cos(A[i]),r*H*math.sin(A[i]),y) for y in (-w/2,w/2) for i in range(n)]; F=[]
    for i in range(n): j=(i+1)%n; F+=[(i,2*n+i,2*n+j,j),(n+i,n+j,3*n+j,3*n+i),(i,j,n+j,n+i),(2*n+i,3*n+i,3*n+j,2*n+j)]
    if not flat: F=[f[::-1] for f in F]; F=[f[::-1] for f in F]
    add(m,V,F if not flat else [f[::-1] for f in F])
    for k in range(4): a=a0+TAU*k/8; beam(m,q(r*.62*math.cos(a),r*.62*math.sin(a),0),q(-r*.62*math.cos(a),-r*.62*math.sin(a),0),w*.7,w*.7) if r>.5 and k<2 else None
def waterwheel(c,r,w=.62,axis='y',spokes=8):
    """two rims of timber, spokes and boards, water on the boards that go down"""
    q=(lambda a,rr,d: (c[0]+rr*math.cos(a),c[1]+d,c[2]+rr*math.sin(a))) if axis=='y' else (lambda a,rr,d: (c[0]+d,c[1]+rr*math.cos(a),c[2]+rr*math.sin(a))); n=spokes*2
    for d in (-w/2,w/2):
        for i in range(n): a0,a1=TAU*i/n,TAU*(i+1)/n; beam('wood',q(a0-.02,r,d),q(a1+.02,r,d),.10,.2); beam('wood',q(a0,r*.72,d),q(a1,r*.72,d),.07,.1)
        for i in range(spokes): a=TAU*i/spokes; beam('curb',q(a,.1,d),q(a,r,d),.09,.12)
    for i in range(n): a=TAU*(i+.5)/n; b=a+.1; V=[q(a,r*.74,-w/2),q(a,r*.74,w/2),q(b,r*1.06,w/2),q(b,r*1.06,-w/2)]; off=.05; V+=[q(a+off,r*.74,-w/2),q(a+off,r*.74,w/2),q(b+off,r*1.06,w/2),q(b+off,r*1.06,-w/2)]; add('deck',V,FB+[f[::-1] for f in FB])
    ax=[q(0,0,-w/2-.25),q(0,0,w/2+.25)]; tube('iron',ax,.13,14); [tube('brass',[p,tuple(Vector(p)+(Vector(p)-Vector(c)).normalized()*.06)],.2,14) for p in ax]
def orange(x,y,z): ball('orange',(x,y,z),.115,10)
def tree(k):
    """0: an orange tree, 1: an olive tree, 2: a golden poplar, 3: a wind pump"""
    if k==0: ttree(0,0,2.4,.95,'leaf',17,0); [orange(x,y,z) for x,y,z in ((-.62,-.72,1.55),(.1,-1.0,1.35),(.65,-.72,1.6),(-.2,-.88,1.95),(.42,-.75,2.15),(-.72,-.45,2.0),(.9,-.3,1.5))]; return
    if k==1: tube('bark',[(0,0,-.1),(.12,0,.4),(-.1,0,.85),(.08,0,1.25)],[.27,.19,.15,.1],12); clump('leaf2',[(.1,0,1.55,.72,.7),(-.55,.05,1.4,.5,.7),(.72,-.05,1.45,.5,.7),(.15,-.35,1.8,.45,.7)],12,lump=.22); return
    if k==2: tube('bark',[(0,0,-.1),(0,0,.6)],.12,10); clump('gleaf',[(0,0,.6+.34*i,.52*math.sin(PI*(.22+.72*(i+.4)/7))**.8+.04,1.05) for i in range(7)],5,lump=.14); return
    [beam('dwood',(sx*.42,sy*.42,0),(sx*.08,sy*.08,2.2),.08,.08) for sx in (-1,1) for sy in (-1,1)]; [beam('dwood',(-.42+.12*j,sy*(.42-.12*j),.05+.7*j),(.42-.12*(j+1),sy*(.42-.12*(j+1)),.05+.7*(j+1)),.05,.05) for j in range(3) for sy in (-1,1)]
    for i in range(10): a=TAU*i/10; c,s=math.cos(a),math.sin(a); add('white' if i%2 else 'red',[(c*.12,-.28,2.35+s*.12),(c*.72-s*.13,-.34,2.35+s*.72+c*.13),(c*.72+s*.13,-.24,2.35+s*.72-c*.13)],[(0,1,2),(2,1,0)])
    ball('brass',(0,-.32,2.35),.11,12); beam('iron',(0,-.25,2.35),(0,.55,2.35),.06,.06); add('red',[(0,.5,2.35),(0,.95,2.6),(0,.95,2.1)],[(0,1,2),(2,1,0)])
def sheaf(x,y,s,seed=1):
    rnd=random.Random(seed); push(x,y,0,seed,s)
    for i in range(26): a=rnd.random()*TAU; r=.26*math.sqrt(rnd.random()); t=(r*1.5*math.cos(a),r*1.5*math.sin(a),.95+rnd.uniform(-.1,.1)); tube('wheat',[(r*math.cos(a),r*math.sin(a),0),(r*.55*math.cos(a),r*.55*math.sin(a),.5),t],.022,5); ball('wheat',(t[0]*1.1,t[1]*1.1,t[2]+.06),.055,6,1.9)
    torus('red',(0,0,.48),.19,.04); pop()
def sunfl(x,y,h,s): from_g4=__import__('g4').sunflower; from_g4(x,y,h,s)
def bush(k):
    if k%5==0: sheaf(0,0,1.0,2); sheaf(.42,-.1,.75,5)
    elif k%5==1: tbush(0,0,.48,'leaf',44,0); [ball('orange',(.45*math.cos(a),.42*math.sin(a)-.05,.32+.18*math.sin(i*2.2)),.07,8) for i,a in enumerate([TAU*i/10 for i in range(10)])]
    elif k%5==2: tbush(0,0,.48,'leaf2',47,0)
    elif k%5==3: sunfl(-.18,0,.95,.72); sunfl(.28,.05,.72,.6)
    else: barrel(-.15,0,.5); barrel(.42,-.12,.36)
def barrel(x,y,s,fill='water'): push(x,y,0,0,s); lathe('wood',(0,0,0),[(0,0),(.5,0),(.62,.5),(.5,1.05),(.43,1.05),(.43,.95),(0,.95)],16); [lathe('iron',(0,0,z),[(r,0),(r+.03,.0),(r+.03,.11),(r,.11)],24) for z,r in ((.16,.555),(.74,.575))]; cyl(fill,(0,0,.93),.43,.03,20); pop()
def bushf(k,c): bush(3 if k==4 else 0)
def stones(k): rocks([(0,0,.32),(.5,-.12,.2)],k,'rock' if k==3 else 'stone')
def swim(): g7.duck(0,0,.0,.25,-.6); g7.duck(-.75,.35,.0,.17,.4)
DOOR=(-.62,2.45); TURN=-.45; TALL=5.6
CLEAR=lambda x,y: 1.7<x*math.cos(.45)-y*math.sin(.45)<5.2 and -2.6<x*math.sin(.45)+y*math.cos(.45)<3.0      # where the wheel and its pool are
def house():
    w,y0,y1=2.35,-1.2,2.7; z0=.35; T=5.25
    rslab('stone',-w-.45,y0-.75,w+.35,y1+.4,-.1,.2,.2); slab('deck',-w-.1,y0-.35,w+.1,y1,z0-.12,z0); f=lambda z: w*(1-(z-z0)/(T-z0))      # half the width at a height
    # inside: warm light at the back, a bench with tools, gears on the wall, a loft
    add('warmw',[(-f(z0)+.1,y1-.1,z0),(f(z0)-.1,y1-.1,z0),(0,y1-.1,T-.2)],[(0,1,2)]); rslab('wood',-1.55,.3,.0,.95,1.02,1.14,.06); [beam('curb',(x,.6,z0),(x,.6,1.02),.14,.14) for x in (-1.4,-.15)]; gear((-1.15,.35,1.45),.24,'brass',.1,10); box('red',(-.55,.6,1.24),(.42,.26,.2)); beam('iron',(-.75,.5,1.38),(-.35,.5,1.38),.05,.05); barrel(1.35,1.2,.62,'wood'); sheaf(-1.7,1.6,.8,3)
    slab('deck',-f(2.75),y0+.7,f(2.75),y1,2.70,2.82); gear((-.35,y1-.2,1.9),.52,'brass',.12,12); gear((.62,y1-.2,2.15),.36,'iron',.12,9,.2); box('wood',(.35,1.3,3.1),(.6,.5,.5)); box('blue',(-.3,1.3,3.05),(.4,.4,.42)); ball('lamp',(.0,.35,2.45),.14,12); tube('ink',[(0,.35,2.7),(0,.35,2.55)],.02,5)
    # the ribs of timber: five gables, the first one stands in front
    for i in range(5):
        y=y0+(y1-y0)*i/4; k=.24 if i==0 else .17; o=.30 if i==0 else .05
        for sg in (-1,1): beam('curb',(sg*(w+.12+o*.3),y,z0-.3),(-sg*o*.35,y,T+.1+o*.75),k,k*1.15,(0,1,0))
        if i in (0,): beam('curb',(-f(2.76)-.05,y,2.76),(f(2.76)+.05,y,2.76),.2,.24); beam('curb',(-f(3.95),y,3.95),(f(3.95),y,3.95),.13,.16); beam('curb',(0,y,2.76),(0,y,T),.14,.14)
    # glass in the gable, a double door that stands open, windows beside it
    for sg in (-1,1): add('glass',[(0,y0+.05,2.86),(sg*(f(2.86)-.12),y0+.05,2.86),(0,y0+.05,T-.2)],[(0,1,2) if sg>0 else (2,1,0)])
    [slab('curb',x-.09,y0-.06,x+.09,y0+.1,z0,2.7) for x in (-.72,.72)]; [box('glass',(sg*1.1,y0+.03,1.5),(.62,.03,2.2)) for sg in (-1,1)]; [slab('curb',min(sg*.72,sg*1.62),y0-.03,max(sg*.72,sg*1.62),y0+.07,1.42,1.52) for sg in (-1,1)]
    for sg in (-1,1): push(sg*.68,y0-.05,z0,sg*1.15 if sg>0 else -1.15); box('shin',(-sg*.33*0+sg*.33,0,.98),(.64,.09,1.9)); [beam('white',(sg*.05,-.06,a),(sg*.61,-.06,b),.05,.08) for a,b in ((.12,.92),(1.04,1.84))]; pop()
    # the roof: shingles from the ridge down to a glass strip above the ground
    n=9
    for sg in (-1,1):
        for j in range(n):
            za=1.45+(T-1.3)*j/n; zb=1.45+(T-1.3)*(j+1.3)/n
            for i in range(7): ya=y0+.28+(y1-y0+.1)*i/7+.015; yb=ya+(y1-y0+.1)/7-.03; X=lambda z,u: sg*(f(z)+.13+u); V=[(X(za,.13),ya,za-.02),(X(za,.13),yb,za-.02),(X(zb,.02),yb,zb),(X(zb,.02),ya,zb),(X(za,.23),ya,za+.05),(X(za,.23),yb,za+.05),(X(zb,.10),yb,zb+.05),(X(zb,.10),ya,zb+.05)]; add('shin',V,FB if sg>0 else [q[::-1] for q in FB])
        V=[(sg*(f(z)+.06),y,z) for z,y in ((z0,y0+.1),(z0,y1),(1.45,y1),(1.45,y0+.1))]; add('glassb',V,[(0,1,2,3) if sg>0 else (3,2,1,0)]); beam('curb',(sg*(f(1.45)+.16),y0-.1,1.42),(sg*(f(1.45)+.16),y1+.1,1.42),.14,.16)
    beam('curb',(0,y0-.35,T+.2),(0,y1+.3,T+.2),.22,.24); tube('iron',[(-1.05,1.9,3.2),(-1.05,1.9,5.1)],.16,14); lathe('iron',(-1.05,1.9,5.1),[(.26,0),(.26,.06),(0,.25)],16); [ball('white',(-1.05+.12*i,1.9+.05*i,5.6+.32*i),.17+.05*i,12) for i in range(3)]
    # the six on a gear above the door
    gear((0,y0-.28,3.45),.80,'brass',.2,14); push(0,y0-.38,3.45); disc2('dwood',.62,.14); pop(); text('6',0,y0-.44,3.0,1.25,'yellow',.13)
    # the wheel on the side, the trough above it and the pool below
    P=rr(w+.35,-1.35,w+2.25,2.35,.4); tpool(P,z=.13,seed=5); cx=w+1.25; waterwheel((cx,.45,1.72),1.42,.72,'x'); [beam('curb',(cx+q,.45+d,.1),(cx+q,.45,1.72),.17,.17) for q in (-.68,.68) for d in (-.62,.62)]
    beam('curb',(w-.2,.45,1.72),(cx-.5,.45,1.72),.2,.2); [box('deck',(cx+q,2.05,3.52),(.1,2.3,.36)) for q in (-.36,.36)]; box('deck',(cx,2.05,3.38),(.7,2.3,.1)); box('water',(cx,2.05,3.52),(.62,2.3,.12)); [beam('curb',(cx+q,y,.1),(cx+q*.8,y,3.4),.15,.15) for q in (-.42,.42) for y in (1.95,3.05)]
    V=[];k=12
    for i in range(k+1): t=i/k; [V.append((cx+u*.29,.92-.38*math.sin(t*1.6),3.58-.1*t-.55*t*t)) for u in (-1,-.33,.33,1)]
    add('water',V,[(i*4+j,i*4+j+1,(i+1)*4+j+1,(i+1)*4+j) for i in range(k) for j in range(3)]); [tube('fallw',[(cx+u,-.95-.1*abs(u),1.3),(cx+u,-1.02,.75),(cx+u,-1.02,.25)],[.02,.05,.02],6) for u in (-.24,-.08,.1,.26)]; [ball('foam',(cx-.35+.14*i,-.98+.08*math.sin(i*3),.2),.13,10) for i in range(6)]
    glowlight(-.2,.2,1.9,85); glowlight(0,.6,3.9,40); glowlight(0,y0-.7,1.4,14)
def gate(name='Åk 6'):
    """a gable of beams with gears"""
    for x in (-2.0,2.0): rslab('stone',x-.45,-.45,x+.45,.45,0,.32,.08); beam('curb',(x,0,.3),(x,0,3.0),.36,.36); beam('dwood',(x*.98,0,1.75),(x*.45,0,2.85),.18,.18); [box('iron',(x,0,z),(.42,.42,.1)) for z in (.5,2.5)]
    beam('curb',(-2.75,0,3.0),(2.75,0,3.0),.36,.34); [beam('curb',(sg*2.6,0,3.12),(-sg*.15,0,4.72),.26,.28) for sg in (-1,1)]; [[add('shin',[(sg*(2.62-.52*j),-.42,3.33+.305*j),(sg*(2.62-.52*j),.42,3.33+.305*j),(sg*(2.02-.52*j),.42,3.69+.305*j),(sg*(2.02-.52*j),-.42,3.69+.305*j),(sg*(2.65-.52*j),-.42,3.45+.305*j),(sg*(2.65-.52*j),.42,3.45+.305*j),(sg*(2.02-.52*j),.42,3.76+.305*j),(sg*(2.02-.52*j),-.42,3.76+.305*j)],FB if sg>0 else [f[::-1] for f in FB]) for j in range(5)] for sg in (-1,1)]
    gear((0,-.22,3.82),.50,'brass',.14,12); gear((.86,-.2,3.52),.30,'iron',.12,9,.3); gear((-.84,-.2,3.50),.30,'iron',.12,9,.1); [tube('iron',[(x,-.1,2.85),(x,-.2,2.6)],.03,6) for x in (-.9,.9)]; box('dwood',(0,-.24,2.2),(2.5,.14,.9)); box('wood',(0,-.30,2.2),(2.3,.08,.72)); text(name,0,-.37,1.92,.84,'yellow',.1,bev=.02); [ball('lamp',(x*.86,-.42,2.55),.13,10) for x in (-2.0,2.0)]; sheaf(-2.7,-.2,.75,3); barrel(2.75,-.25,.5)
YARD=(lambda: anvil(),lambda: (barrel(0,0,.62),barrel(-.75,.15,.62,'wood'),barrel(-.38,.1,.0001)))
def anvil():
    """a fire and an anvil"""
    cyl('dwood',(.45,0,0),.34,.42,16); push(.45,0,.42); box('iron',(0,0,.12),(.36,.3,.24)); prism('iron',[(-.62,0),(-.3,-.17),(.42,-.17),(.42,.17),(-.3,.17)],.24,.44); beam('dwood',(.1,-.05,.5),(.35,.45,.62),.05,.05); box('iron',(.08,-.08,.5),(.2,.12,.12),.4); pop(); lathe('stone',(-.55,.1,0),[(0,0),(.5,0),(.42,.55),(.34,.55),(.3,.4),(0,.4)],14); [ball('fire',(-.55+.13*math.cos(i*2.1),.1+.13*math.sin(i*2.1),.47),.12,8) for i in range(4)]; lathe('fire',(-.55,.1,.5),[(.2,0),(.15,.18),(0,.5)],10); glowlight(-.55,-.1,.95,10)
def under(I,O):
    """old wheels and beams in the rock"""
    Q=smooth(O,3); edge=lambda x: min(Q,key=lambda q: abs(q[0]-x)+(9 if q[1]>I.F+3 else 0))[1]
    for x,z,r in ((-I.HW*.5,-1.7,.62),(-I.HW*.22,-2.6,.42),(I.HW*.55,-2.0,.72)): y=edge(x)-(1.15 if z>-2.3 else .95); gear((x,y,z),r,'brass' if r>.5 else 'iron',.26,12,x)
    for x in (I.HW*.24,I.HW*.32): y=edge(x)-.9; beam('curb',(x,y+.6,-.9),(x+.25,y,-3.2),.22,.22)
def front(I,s,cl):
    """a small water wheel beside the fall"""
    waterwheel((-s*(I.HW-3.55),I.F-.42,.92),.74,.34,'y',6)
# ---------- landmarks, from the lessons of grade 6 ----------
def primes():
    """bricks that can't be divided"""
    base(1.2,.5)
    for i,(t,x,z,m) in enumerate((('2',-.78,.2,'red'),('3',0,.2,'blue'),('5',.78,.2,'mint'),('7',-.39,.92,'yellow'),('11',.39,.92,'lilac'),('13',0,1.64,'orange'))): rslab(m,x-.36,-.34,x+.36,.34,z,z+.69,.06); text(t,x,-.355,z+.16,.5,'line',.015)
def ops():
    """which sign goes first?"""
    for i,(h,m) in enumerate(((1.65,'red'),(1.1,'blue'),(.55,'mint'))): rslab(m,-1.41+.95*i,-.42,-.49+.95*i,.42,0,h,.06)
    L=lambda x,z,a,r=.13: beam('line',(x-r*math.cos(a),-.43,z-r*math.sin(a)),(x+r*math.cos(a),-.43,z+r*math.sin(a)),.055,.055); text('( )',-.95,-.43,1.15,.42,'line',.015)
    [L(-.2,.82,a) for a in (PI/4,-PI/4)]; L(.2,.82,0); [ball('line',(.2,-.43,.82+d),.045,8) for d in (-.11,.11)]; [L(.75,.29,a) for a in (0,PI/2)]; L(1.15,.29,0)
    push(-.95,0,1.65); star3up(0,0,.35,.3); pop()
def fracbars():
    """one half and one third in sixths"""
    base(1.35,.4)
    for r,(n,cs) in enumerate(((6,['yellow']*5+['white']),(3,['mint','white','white']),(2,['red','white']))):
        for i in range(n): w=2.4/n; rslab(cs[i],-1.2+w*i+.025,-.2,-1.2+w*(i+1)-.025,.2,.24+.55*r,.24+.55*r+.5,.04)
def plan6():
    """a house and its drawing to scale"""
    rslab('blue',-1.35,-.75,.55,.75,0,.09,.04); [box('line',(-1.35+.19*i,0,.095),(.01,1.45,.012)) for i in range(1,10)]; [box('line',(-.4,-.75+.19*i,.095),(1.85,.01,.012)) for i in range(1,8)]; [box('line',c,s) for c,s in (((-.4,-.28,.11),(1.2,.05,.02)),((-.4,.4,.11),(1.2,.05,.02)),((-1.0,.06,.11),(.05,.72,.02)),((.2,.06,.11),(.05,.72,.02)),((-.3,.17,.11),(.05,.45,.02)))]
    push(1.05,.2,0,-.2); box('cream',(0,0,.4),(.85,.75,.8)); [add('red',[(-.5,sy*.5,.72),(.5,sy*.5,.72),(.5,0,1.3),(-.5,0,1.3),(-.5,sy*.5,.82),(.5,sy*.5,.82),(.5,0,1.4),(-.5,0,1.4)],FB if sy<0 else [f[::-1] for f in FB]) for sy in (-1,1)]; [add('cream',[(sx*.42,-.37,.8),(sx*.42,.37,.8),(sx*.42,0,1.25)],[(0,1,2) if sx>0 else (2,1,0)]) for sx in (-1,1)]; slab('dwood',-.12,-.39,.12,-.37,0,.5); slab('warm',.2,-.385,.36,-.37,.35,.58); pop(); a,b=(-1.15,-1.02,.09),(.35,-1.12,.09); tube("yellow",[a,b],.09,6); tube("ink",[b,(.55,-1.13,.09)],[.07,.01],6); text('1:50',-.4,-.74,.1,.42,'line',.01,tilt=0)
def bike():
    """circles: a bicycle"""
    for x in (-.85,.85): torus2('ink',(x,0,.62),.56,.065); torus2('grey6',(x,0,.62),.49,.025); [tube('grey6',[(x,0,.62),(x+.5*math.cos(a),0,.62+.5*math.sin(a))],.012,4) for a in [TAU*i/12 for i in range(12)]]; ball('brass',(x,0,.62),.08,10)
    P=dict(r=(-.85,0,.62),b=(-.1,0,.58),s=(-.32,0,1.35),h=(.62,0,1.38),f=(.85,0,.62)); [tube('red',[P[a],P[b]],.05,8) for a,b in ('rb','rs','bs','sh','bh','hf')]; tube('red',[P['h'],(.55,0,1.62)],.04,8); tube('ink',[(.45,-.3,1.68),(.56,0,1.64),(.45,.3,1.68)],.045,8); tube('ink',[P['s'],(-.38,0,1.52)],.035,6); ball('dwood',(-.4,0,1.58),.2,12,.4); disc_at=(-.1,-.08,.58); push(*disc_at); disc2('brass',.17,.05); pop(); tube('ink',[(-.1,-.12,.58),(.08,-.12,.36)],.03,6); box('ink',(.1,-.2,.35),(.18,.16,.05)); box('wood',(.98,0,1.35),(.42,.42,.32)); [ball(m,(.88+.1*i,-.05+.1*(i%2),1.56),.1,8) for i,m in enumerate(('red','yellow','leaf2'))]; beam('ink',(-.85,.08,.5),(-1.15,.35,0),.05,.05)
PAINT['grey6']=lambda: paint('grey6','#b9bfd0','#eceff6','#697090',.4,.45)
def crate():
    """how many cubes fit in the box?"""
    [slab('wood',*q) for q in ((-1.0,-.62,1.0,-.54,.0,.16),(-1.0,.54,1.0,.62,.0,1.5),(-1.0,-.62,-.92,.62,.0,1.5))]; slab('wood',-1.0,-.62,1.0,.62,0,.08); [beam('curb',(x,y,0),(x,y,1.55),.11,.11) for x,y in ((-1.0,-.6),(-1.0,.6),(1.0,.6),(1.0,-.6))]; [beam('curb',a,b,.09,.09) for a,b in (((-1,-.6,1.5),(1,-.6,1.5)),((1,-.6,1.5),(1,.6,1.5)),((-1,.6,1.5),(1,.6,1.5)),((-1,-.6,1.5),(-1,.6,1.5)))]
    u=.36
    for i in range(5):
        for j in range(3):
            for k in range(3):
                if k==0 or (k==1 and i<4) or (k==2 and i<2 and j>0): box(['orange','yellow','red'][(i+j+k)%3],(-.72+u*i,-.36+u*j,.1+u*(k+.5)),(u*.94,)*3)
    box('orange',(1.35,-.4,.18),(u,u,u),.4)
def arm():
    """a robot that follows its program"""
    cyl('iron',(0,0,0),.6,.2,24); cyl('orange',(0,0,.2),.4,.35,20); J=[(0,0,.6),(-.45,0,1.55),(.55,0,2.2),(1.15,0,1.75)]; [beam('orange',J[i],J[i+1],.3-.05*i,.3-.05*i,(0,1,0)) for i in range(3)]
    for i,p in enumerate(J): push(p[0],p[1],p[2]); disc2('iron',.24-.03*i,.42-.05*i); disc2('brass',.11,.46-.05*i); pop()
    tube('iron',[(1.15,0,1.7),(1.15,0,1.45)],.07,8); [beam('iron',(1.15,0,1.45),(1.15+q,0,1.25),.07,.07) for q in (-.17,.17)]; [beam('iron',(1.15+q,0,1.27),(1.15+q*.9,0,1.0),.06,.08) for q in (-.17,.17)]; box('blue',(1.15,0,.98),(.28,.28,.28)); [box(m,(1.15+x,0,z),(.34,.34,.34),.1) for x,z,m in ((0,.17,'yellow'),(-.0,.51,'mint'))]; rslab('ink',-1.45,-.3,-.7,.3,.0,.12,.05); box('ink',(-1.08,.1,.55),(.8,.08,.6)); [box(m,(-1.28+w/2,.05,.72-.13*i),(w,.02,.05)) for i,(w,m) in enumerate(((.3,'mint'),(.42,'yellow'),(.24,'pink')))]
def matches():
    """a pattern of squares"""
    base(1.5,.4); 
    for x0,n,c in ((-1.25,1,'red'),(-.45,2,'yellow'),(.95-.42,0,'red')):
        for k in range(n): x=x0+.0; u=.46; [beam('cut',(a[0],0,a[1]),(b[0],0,b[1]),.07,.07) for a,b in (((x+u*k,.3),(x+u*k+u,.3)),((x+u*k,.3+u),(x+u*k+u,.3+u)),((x+u*k,.3),(x+u*k,.3+u)),((x+u*k+u,.3),(x+u*k+u,.3+u)))]
def hammer():
    """Mjölnir, the hammer of Thor"""
    rocks([(0,.05,.55),(.75,.1,.36),(-.75,-.05,.34)],5); push(0,-.05,.85); rslab('grey6',-.78,-.38,.78,.38,.0,.72,.07); [box('gold',(x,0,.36),(.1,.82,.78)) for x in (-.62,.62)]; [box('blue',(0,-.385,.36),(.5,.02,.34))]; star3up(0,-.41,.36,.16); tube('dwood',[(0,0,.7),(0,0,1.75)],.12,12); [torus('gold',(0,0,z),.125,.03) for z in (.85,1.1,1.35)]; ball('gold',(0,0,1.82),.17,14); torus2('dwood',(.0,0,2.05),.15,.035); pop()
    for q in (-1,1): V=[(q*.95,2.3),(q*.72,1.75),(q*.92,1.75),(q*.75,1.2),(q*1.25,1.9),(q*1.05,1.9),(q*1.2,2.3)]; V=V if area(V)>0 else V[::-1]; n=7; add('fly',[(x,-.05,z) for x,z in V]+[(x,.05,z) for x,z in V],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)])
PAINT['fly']=lambda: kit.emit('fly','#ffe14d',1.25); toon.SOFT|={'fly'}
def tram():
    """the yellow tram of Lisbon"""
    [tube('iron',[(-1.7,y,.06),(1.7,y,.06)],.045,6) for y in (-.32,.32)]; rslab('tramy',-1.25,-.45,1.25,.45,.3,1.0,.12); rslab('white',-1.22,-.43,1.22,.43,.98,1.62,.12); rslab('tramy',-1.32,-.5,1.32,.5,1.6,1.75,.15); rslab('white',-.95,-.3,.95,.3,1.75,1.9,.1)
    for i in range(5): slab('ink',-1.08+.44*i,-.455,-.74+.44*i,-.42,1.06,1.52); [slab('ink',1.2,y-.17,1.235,y+.17,1.06,1.52) for y in (-.2,.2)]; ball('lamp',(1.27,0,.72),.1,10); slab('red',-1.27,-.465,1.27,.465,.62,.68); [push(x,-.42,.27) or cyl2('iron',.2,.12) or pop() for x in (-.7,.7)]; beam('iron',(0,0,1.9),(-.5,0,2.45),.04,.04); tube('ink',[(-1.7,0,2.47),(1.7,0,2.47)],.015,4)
PAINT['tramy']=lambda: paint('tramy','#ffc531','#ffe88a','#c4741e',.35,.45,.03,1,.6,.4,coat=.3)
def birdhouse():
    """build a bird box"""
    tube('bark',[(0,.1,0),(.02,.1,1.3)],[.14,.11],10); box('wood',(0,0,1.75),(.95,.8,1.0)); push(0,-.41,1.85); disc2('ink',.2,.04); pop(); tube('curb',[(0,-.4,1.5),(0,-.68,1.5)],.035,6); [add('red',[(0,-.62,2.62),(0,.55,2.62),(sg*.78,.55,2.12),(sg*.78,-.62,2.12),(0,-.62,2.74),(0,.55,2.74),(sg*.78,.55,2.24),(sg*.78,-.62,2.24)],FB if sg<0 else [f[::-1] for f in FB]) for sg in (-1,1)]; add('wood',[(-.47,-.4,2.24),(.47,-.4,2.24),(0,-.4,2.58)],[(0,1,2)])
    c=(.08,-.72,1.62); ball('blue',c,.17,14); ball('blue',(c[0]-.1,c[1]-.04,c[2]+.17),.12,12); ball('yellow',(c[0]-.02,c[1]-.1,c[2]-.03),.12,10); lathe('orange',(0,0,0),[(0,0)],4) if 0 else tube('orange',[(c[0]-.2,c[1]-.06,c[2]+.17),(c[0]-.31,c[1]-.07,c[2]+.15)],[.035,.006],6); ball('ink',(c[0]-.15,c[1]-.14,c[2]+.2),.022,6); tube('blue',[(c[0]+.1,c[1],c[2]),(c[0]+.36,c[1]+.02,c[2]+.1)],[.09,.03],8)
    beam('dwood',(.75,-.25,.05),(1.2,-.55,.05),.07,.07); box('iron',(.72,-.23,.1),(.14,.32,.13),.6); [tube('iron',[(.5+.12*i,-.75,.03),(.6+.12*i,-.85,.03)],.018,5) for i in range(3)]
def pancakes():
    """pancakes with jam"""
    cyl('blue',(0,0,0),1.05,.1,36); cyl('white',(0,0,.08),.92,.06,36)
    for i in range(7): x,y=.05*math.sin(i*2),.05*math.cos(i*3); lathe('panc',(x,y,.14+.15*i),[(0,0),(.70,0),(.76,.07),(.70,.14),(0,.14)],30)
    z=.14+1.05; lathe('red',(0,0,z-.02),[(0,0),(.5,0),(.44,.08),(0,.09)],22); [tube('red',[(.42*math.cos(a),.42*math.sin(a),z),(.76*math.cos(a),.76*math.sin(a),z-.06),(.79*math.cos(a),.79*math.sin(a),z-.35-.12*(i%2))],[.12,.10,.08],8) for i,a in enumerate((-2.4,-1.5,-.7))]; ball('foam',(0,0,z+.14),.24,14,.75); ball('blue',(.12,-.12,z+.32),.08,8); ball('blue',(-.1,-.14,z+.3),.08,8); ball('red',(.02,.04,z+.36),.09,8); beam('grey6',(1.2,-.55,.05),(1.35,.65,.05),.09,.05); [beam('grey6',(1.34+q,.62,.05),(1.38+q,.95,.05),.03,.04) for q in (-.07,0,.07)]
PAINT['panc']=lambda: paint('panc','#dd9a4a','#ffd794','#94552e',.7,.2,.12,2)
def idun():
    """the golden apples of Idun"""
    lathe('wood',(0,0,0),[(0,0),(.62,0),(.85,.62),(.78,.62),(.6,.35),(0,.35)],22); [torus('curb',(0,0,z),r,.05) for z,r in ((.12,.68),(.36,.77),(.6,.85))]; tube('curb',[(.82*math.cos(a),0,.6+1.0*math.sin(a)) for a in [PI*i/20 for i in range(21)]],.07,8)
    for i,(x,y,z) in enumerate(((-.42,-.2,.66),(.05,-.38,.68),(.45,-.12,.66),(-.2,.25,.7),(.3,.3,.7),(0,-.05,.92))): ball('gapple',(x,y,z),.25,18,.92); tube('bark',[(x,y,z+.18),(x+.04,y,z+.34)],.022,5); ball('leaf2',(x+.12,y,z+.3),.075,8,.5)
    ball('gapple',(1.1,-.45,.22),.24,18,.92); tube('bark',[(1.1,-.45,.4),(1.14,-.45,.55)],.022,5); [star3up(x,-.2,z,.13) for x,z in ((-1.0,1.35),(.98,1.7),(-.55,1.95))]
PAINT['gapple']=lambda: paint('gapple','#ffc62e','#fff0a0','#c9701a',.22,.6,.04,1,.5,.3,coat=.5,glow=.12)
def rabbit():
    """how to look after a rabbit"""
    rslab('wood',-.2,-.35,1.2,.65,.32,1.15,.05); [beam('curb',(x,y,0),(x,y,.35),.1,.1) for x in (-.1,1.1) for y in (-.25,.55)]; slab('ink',-.1,-.37,.62,-.33,.42,1.05); [tube('grey6',[(-.1+.12*i,-.38,.42),(-.1+.12*i,-.38,1.05)],.014,4) for i in range(7)]; [tube('grey6',[(-.1,-.38,.42+.125*i),(.62,-.38,.42+.125*i)],.014,4) for i in range(6)]; slab('shin',.7,-.38,1.12,-.33,.42,1.05); add('red',[(-.35,-.55,1.12),(1.35,-.55,1.12),(1.35,.8,1.45),(-.35,.8,1.45),(-.35,-.55,1.24),(1.35,-.55,1.24),(1.35,.8,1.57),(-.35,.8,1.57)],FB)
    push(-.85,-.35,0,.3); c='white'; ball(c,(.12,0,.32),.34,18,.9); ball(c,(-.2,0,.55),.25,16); [tube(c,[(-.17,y,.72),(-.08,y*1.5,1.05),(-.02,y*1.7,1.2)],[.07,.09,.03],10) for y in (-.09,.09)]; [ball('ink',(-.38,y,.6),.035,6) for y in (-.11,.11)]; ball('pink',(-.45,0,.52),.04,6); ball(c,(.45,0,.35),.12,10); [ball(c,(-.15,y,.07),.1,10,.7) for y in (-.14,.14)]; pop(); tube('orange',[(-1.55,-.6,.08),(-1.2,-.68,.1)],[.02,.09],8); [tube('leaf',[(-1.2,-.68,.1),(-1.02,-.7+q,.2)],.03,5) for q in (-.1,0,.1)]
def violin():
    """Näcken plays by the water"""
    rocks([(-.55,.1,.42),(.1,.15,.36)],8); [prism(m,[(k*1.2*math.cos(TAU*i/40)*(1+.06*math.sin(TAU*i/8)),-.25+k*.72*math.sin(TAU*i/40)) for i in range(40)],0,z) for m,k,z in (('foam',1,.03),('water',.92,.05))]; [ball('leaf',(x,y,.06),.15,12,.25) for x,y in ((-.95,-.55),(-.6,-.75),(.8,-.6))]; ball('pink',(-.93,-.57,.13),.08,8); push(-.1,-.15,.55); M=lambda x,z: (x*math.cos(.35)+z*math.sin(.35),-x*math.sin(.35)*0+0,z*math.cos(.35)-x*math.sin(.35))
    hw=lambda t: math.sin(PI*t)**.45*(.43-.10*t-.13*math.exp(-((t-.55)/.12)**2)); R=[.5-.5*math.cos(PI*i/22) for i in range(23)]; B=[(hw(t),1.28*t) for t in R[1:-1]]+[(-hw(t),1.28*t) for t in R[::-1][1:-1]]; n=len(B)
    V=[(p[0],y,p[2]) for y in (-.11,.11) for p in [M(x,z) for x,z in B]]; add('viol',V,[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)]); q=lambda x,z,y: (M(x,z)[0],y,M(x,z)[2]); beam('ink',q(0,.75,-.15),q(0,1.95,-.13),.10,.06); beam('viol',q(0,1.9,-.08),q(0,2.2,-.08),.11,.12); ball('viol',q(0,2.24,-.08),.1,10); [tube('ink',[q(-.16,1.98+.1*i,-.08),q(.16,1.98+.1*i,-.08)],.025,6) for i in range(2)]; [tube('line',[q(x,.35,-.15),q(x*.7,1.95,-.17)],.009,4) for x in (-.05,-.017,.017,.05)]; beam('cut',q(-.12,.42,-.15),q(.12,.42,-.15),.05,.09); [tube('ink',[q(sg*.2,.48,-.12),q(sg*.17,.62,-.12),q(sg*.22,.76,-.12)],.018,5) for sg in (-1,1)]; tube('dwood',[(-1.0,-.25,.6),(1.05,-.35,1.25)],.025,6); tube('line',[(-.98,-.25,.54),(1.05,-.35,1.18)],.014,5); pop()
    for x,z in ((1.0,1.95),(1.25,2.35)): ball('ink',(x,-.1,z),.09,10,.8); tube('ink',[(x+.08,-.1,z),(x+.08,-.1,z+.4),(x+.2,-.1,z+.3)],.02,5)
PAINT['viol']=lambda: paint('viol','#b8532a','#ea8d50','#642328',.25,.55,.08,1.4,.5,.3,coat=.5)
def market():
    """which costs less for a kilo?"""
    rslab('wood',-.95,-.45,.95,.45,0,.75,.08); [tube('curb',[(x,.35,.7),(x,.35,2.0)],.05,8) for x in (-.85,.85)]
    for i in range(6): add(['shin','white'][i%2],[(-1.05+.35*i,.5,2.25),(-.70+.35*i,.5,2.25),(-.70+.35*i,-.6,1.8),(-1.05+.35*i,-.6,1.8),(-1.05+.35*i,.5,2.35),(-.70+.35*i,.5,2.35),(-.70+.35*i,-.65,1.88),(-1.05+.35*i,-.65,1.88)],FB)
    for x,m in ((-.6,'orange'),(0,'red'),(.6,'leaf2')): box('curb',(x,-.05,.82),(.5,.6,.16)); [ball(m,(x-.13+.26*(i%2),-.2+.2*(i//2),.95),.12,10) for i in range(6)]
    [(slab('white',x-.2,-.49,x+.2,-.455,.3,.58),text(t,x,-.495,.35,.2,'ink',.004)) for x,t in ((-.45,'2 kg'),(.45,'5 kg'))]
SHEET={'primes':(2.3,1.4,2.2,.7,-.2,primes),'ops':(2.3,1.6,2.1,.7,-.2,ops),'fracbars':(2.4,1.6,1.8,.6,-.2,fracbars),'market':(2.9,1.5,2.7,.8,-.2,market),'plan6':(1.9,1.9,1.5,1.2,-.1,plan6),'bike':(2.3,1.8,1.7,.6,-.2,bike),'crate':(2.2,1.7,1.6,.9,-.2,crate),'arm':(2.8,1.8,2.4,.7,-.15,arm),'scale':(2.8,1.8,2.7,.9,-.2,lambda: g7.scale(0,0,1.25,0)),
 'hammer':(2.9,1.6,2.6,.8,-.15,hammer),'tram':(2.7,2.0,2.3,.9,-.25,tram),'birdhouse':(2.6,1.5,2.6,.8,-.2,birdhouse),'pancakes':(1.8,1.7,1.7,1.0,0,pancakes),'idun':(2.2,1.6,2.1,.9,0,idun),'rabbit':(2.2,1.8,1.6,.9,-.1,rabbit),'violin':(2.6,1.7,2.6,.8,0,violin),'post':(2.4,1.1,2.1,.6,-.3,g9.post)}
CAM=dict(scale=13.8,cz=1.15); SPIN=-26
def outside(Y):
    O=[(-4.6,-2.9),(-3.0,-3.9),(-.6,-3.8),(1.9,-4.3),(4.0,-3.6),(5.3,-1.7),(5.4,.9),(4.4,3.1),(1.4,3.9),(-2.2,3.6),(-4.4,3.0),(-5.2,.3)]; G=land(O,8,5.0); push(-.75,.65,0); house(); pop()
    [box(['path','path2'][i%2],(-.75,-3.35+.29*i,.16),(1.5,.26,.1)) for i in range(8)]; Y.landing(-.75,-3.95); push(-3.35,-1.75,.1); anvil(); pop(); Y.spill((1.9,-2.7) if 0 else (2.35,-3.55),(3.25,-3.6)); a=rr(1.55,-3.35,3.7,-1.0,.4); tpool(a,seed=3); push(2.4,-2.6,.14); swim(); pop()
    for x,y,s,k,q in ((-4.25,2.1,1.0,0,.3),(-4.75,.2,.75,2,.2),(4.55,2.0,.8,2,.5),(-3.0,3.3,.8,1,0),(3.0,3.4,.8,0,1),(4.65,-1.6,.8,3,.2)): Y.tree(x,y,.08,s,k,q)
    for i,(x,y,s,k) in enumerate(((-4.5,-1.4,.9,3),(-2.3,-3.3,.85,0),(.75,-3.55,.7,4),(4.9,.2,.8,3),(-3.9,-2.6,.7,1),(4.2,-2.9,.8,0))): Y.bush(x,y,.1,s,k,i)
    S=smooth(O,3); [gear((x,min(q[1] for q in S if abs(q[0]-x)<.4)+d,z),r,'brass' if r>.4 else 'iron',.26,12,x) for x,z,r,d in ((-2.2,-1.9,.55,.1),(-.9,-2.8,.36,.5),(.9,-2.3,.45,.15))]
    Y.meadow(G,[rr(-3.4,-1.6,4.1,3.9,.3),rect(-1.6,-4.2,.1,-1),offset(a,.35),circ(-3.35,-1.75,1.0)],BLOOMS,80,24)
