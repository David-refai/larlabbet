"""Island 9: the white library. Two floors with terraces and full bookshelves, an open book on the roof, cherry trees in blossom, a marble road between clipped hedges."""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from toon import *
import toon, kit, g7
from g8 import base, cyl2
PAINT={
 'grass':lambda: paint('grass','#f0a3ba','#ffd0da','#b4587f',.8,.15,.12,.5,.6,.7), 'grassd':lambda: paint('grassd','#e892ac','#fbbfcd','#a64d74',.8,.15,.08,.8,.6,.7), 'grass2':lambda: paint('grass2','#a5d59b','#d3efb8','#4f9478',.8,.15,.12,.5,.6,.7), 'grass2d':lambda: paint('grass2d','#97ca90','#c3e5ab','#47886e',.8,.15,.08,.8,.6,.7),
 'tuft':lambda: paint('tuft','#8fce7e','#d2f2a8','#3f8a5e',.8,.15,.05,2,.4,.3), 'rock':lambda: paint('rock','#dcc9b4','#fbeed9','#a07f86',.85,.15,.13,.9,.6,.8),
 'leaf':lambda: paint('leaf','#3f9a58','#8fd07a','#1c5c4c',.75,.2,.1,2.2,.8,.45), 'leaf2':lambda: paint('leaf2','#5fb05a','#b4e07e','#2a6e50',.75,.2,.1,2.2,.8,.45), 'blos':lambda: paint('blos','#fa9dbd','#ffe0ea','#c0527f',.75,.2,.12,2.4,.8,.45), 'blos2':lambda: paint('blos2','#fdd3df','#ffffff','#d98aa8',.75,.2,.12,2.4,.7,.45),
 'path':lambda: paint('path','#e3d3b4','#f7ecd4','#a98d74',.6,.25,.05,1,.7,.4,isl=.05), 'pathe':lambda: paint('pathe','#b79d7c','#d2bb98','#87695a',.8,.1,.05,1.5), 'curb':lambda: paint('curb','#46a05c','#93d47c','#1f6350',.8,.15,.1,3.2,.7,.35),
 'marb':lambda: paint('marb','#ece4da','#fffaf0','#ad9aa4',.45,.4,.05,1.2,.7,.5), 'stone':lambda: paint('stone','#e9e0d6','#fffaf0','#a895a2',.55,.3,.05,1.7,.75,.5), 'pave':lambda: paint('pave','#e6d9c4','#fbf2e2','#a9927f',.7,.2,.05,1.4,.7,.3,isl=.06), 'deck':lambda: paint('deck','#ecdfc8','#fff8ea','#ad9680',.6,.25,.04,1.4,.7,.3,isl=.05),
 'grey':lambda: paint('grey','#8f97b8','#c3cae2','#4d5480',.5,.35), 'page':lambda: paint('page','#fdf6e4','#ffffff','#c9b7a6',.7,.2,.03,1,.5,.3), 'glass':lambda: pane('glass','#e6f6ff','#b8e6ff',.08), 'screen':lambda: kit.emit('screen','#3f7bf0',1.0),
}
toon.SOFT|={'screen'}
EDGE=lambda t: .55*math.cos(TAU*t)+.45*math.cos(2*TAU*t)*0+.0      # nearly straight sides, as a park
CURB=((.60,-.02),(.585,.30),(.62,.40),(.70,.43),(.78,.40),(.825,.30),(.81,-.02)); BLOCK=1.5; GAP=.05; WALL='marb'
BLOOMS=['line','red','yellow','line','blos']; BEDS=(['red','line'],['yellow','blos'],['line','lilac'])
def lay(I,P,a,b,skip):
    ribbon('pathe',P,1.44,.05,.09); I.tiles('path',P,a,b,.60,1.18,.12,.07,.03)
def lip(sg): cyl('marb',(0,0,-.3),.2,.62,16); ball('gold',(0,0,.42),.16,14)
def baluster(x,y,z,h=.42): lathe('marb',(x,y,z),[(0,0),(.065,0),(.05,.05),(.032,.1),(.07,h*.45),(.03,h*.8),(.055,h),(0,h)],10)
def fence(I,P):
    """a white balustrade"""
    at,L=I.along(P); n=max(1,round(L/1.35)); k=n*6
    for i in range(k+1):
        p=at(L*i/k)
        if i%6==0: box('marb',(p.x,p.y,p.z+.27),(.2,.2,.56)); ball('marb',(p.x,p.y,p.z+.62),.1,12)
        else: baluster(p.x,p.y,p.z+.06)
    Q=[at(L*i/40) for i in range(41)]; ribbon('marb',Q,.15,.47,.07); ribbon('marb',Q,.17,.0,.07)
def petals(r,n,seed,z=.02):
    rnd=random.Random(seed)
    for _ in range(n): a=rnd.random()*TAU; d=.75*r*math.sqrt(rnd.random()); ball(['blos','blos2'][_%2],(d*math.cos(a),d*math.sin(a),z),.05,6,.4)
def tree(k):
    """0, 1, 3: cherry trees in blossom, 2: a cypress"""
    if k==2: tube('bark',[(0,0,-.1),(0,0,.4)],.1,10); clump('leaf',[(0,0,.45+.27*i,.40*math.sin(PI*(.2+.76*(i+.4)/9))**.8+.03,1.1) for i in range(9)],3,lump=.1); return
    rnd=random.Random(k+2); r=[.95,.85,0,1.05][k]; h=[2.6,2.4,0,2.8][k]; m=['blos','blos2',0,'blos'][k]
    tube('bark',[(0,0,-.1),(.04,0,.15),(.12,0,h*.32),(-.05,.02,h*.6)],[.27*r,.18*r,.14*r,.1*r],12); tube('bark',[(.10,0,h*.32),(.5*r,.1,h*.55)],[.1*r,.06*r],8); tube('bark',[(.08,0,h*.36),(-.5*r,-.05,h*.56)],[.1*r,.06*r],8)
    B=[(0,0,h*.8,r*.8)]+[(math.cos(a)*r*.68,math.sin(a)*r*.62,h*(.62+.14*rnd.random()),r*(.48+.14*rnd.random())) for a in [TAU*i/6+rnd.random()*.6 for i in range(6)]]+[(.15,0,h*1.0,r*.5)]; clump(m,B,k+5); petals(1.2*r,16,k)
def bush(k):
    if k in (0,2): clump('leaf' if k else 'leaf2',[(0,0,.30,.42,.95)],k+3,k=4,lump=.08); [bloom(.4*math.cos(a)*math.cos(e),.4*math.sin(a)*math.cos(e),.3+.4*math.sin(e),['red','line'][k//2],.09) for a,e in [(TAU*i/7,.25+.5*(i%3)/2) for i in range(7)]]
    elif k==1: tbush(0,0,.46,'leaf',44,0)
    else: clump('blos2',[(0,0,.26,.40,.8),(.3,.05,.18,.28,.8),(-.3,0,.18,.28,.8)],7,k=4)
def bushf(k,c): tbush(0,0,.46,'leaf' if k==4 else 'leaf2',k+60,0,['red','line'][k-4])
def stones(k): rocks([(0,0,.28),(.42,-.1,.17)],k,'marb')
def swan(x,y,s,a):
    push(x,y,0,a,s); lathe('line' if 0 else 'white',(0,0,.06),[(0,-.05),(.3,.0),(.42,.18),(.3,.32),(0,.38)],18); ball('white',(-.34,0,.32),.2,12,.7); tube('white',[(.3,0,.25),(.46,0,.45),(.40,0,.7),(.46,0,.88)],[.13,.09,.08,.1],10); ball('white',(.5,0,.9),.12,12); tube('orange',[(.58,0,.89),(.74,0,.84)],[.06,.02],8); [ball('ink',(.55,q,.95),.025,6) for q in (-.09,.09)]; pop()
def swim(): swan(0,0,.72,-.5); swan(-.72,.3,.5,.5)
def bigbook(s=1):
    """an open book"""
    for sg in (-1,1):
        P=[(sg*(1.5*i/10),.08+.34*math.sin(PI*.92*i/10)**.8+.05*i/10) for i in range(11)]; V=[(x,y,z) for x,z in P for y in (-1.05,1.05)]+[(x,y,z*.25-.02) for x,z in P for y in (-1.05,1.05)]; n=22; F=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(10)]+[(n+2*i,n+2*i+1,n+2*i+3,n+2*i+2) for i in range(10)]+[(2*i,n+2*i,n+2*i+2,2*i+2) for i in range(10)]+[(2*i+1,2*i+3,n+2*i+3,n+2*i+1) for i in range(10)]+[(20,21,n+21,n+20)]
        if sg<0: F=[f[::-1] for f in F]
        add('page',[(x*s,y*s,z*s) for x,y,z in V],F); box('blue',(sg*.8*s,0,-.02*s),(1.66*s,2.24*s,.1*s),0)
        for l in range(5):
            y=(.72-.33*l)*s; Q=[(sg*(.3+(.95 if l%3 else .7)*i/6)) for i in range(7)]; zz=lambda x: .08+.34*math.sin(PI*.92*min(1,abs(x)/1.5))**.8+.05*abs(x)/1.5+.015
            for a,b in zip(Q,Q[1:]): add('grey',[(a*s,y,zz(a)*s),(b*s,y,zz(b)*s),(b*s,y-.09*s,zz(b)*s),(a*s,y-.09*s,zz(a)*s)],[(0,1,2,3) if sg<0 else (3,2,1,0)])
    tube('red',[(.05*s,1.0*s,.14*s),(.05*s,-1.0*s,.14*s),(.05*s,-1.35*s,.0)],.05*s,6)
def shelf(x0,x1,y,z0,rows,seed=1,dz=.52):
    """a bookcase full of books, seen from the front"""
    rnd=random.Random(seed); h=dz*rows; slab('wood',x0,y,x1,y+.3,z0,z0+h+.08); 
    for j in range(rows):
        x=x0+.07; slab('warmw',x0+.05,y-.012,x1-.05,y,z0+.07+dz*j,z0+dz*(j+1)-.01)
        while x<x1-.16: w=rnd.uniform(.07,.13); slab(['red','blue','mint','yellow','lilac','orange','pink','cream'][rnd.randrange(8)],x,y-.16,x+w*.93,y+.0,z0+.07+dz*j,z0+.07+dz*j+dz*rnd.uniform(.58,.82)); x+=w
        slab('wood',x0,y-.18,x1,y,z0+dz*j,z0+dz*j+.06)
    slab('wood',x0,y-.18,x1,y,z0+h,z0+h+.07); [slab('wood',x-.04,y-.18,x+.04,y,z0,z0+h) for x in (x0+.02,x1-.02)]
def grail(P,z,h=.42):
    """a rail of glass round a terrace"""
    for a,b in zip(P,P[1:]):
        L=math.dist(a,b); rz=math.atan2(b[1]-a[1],b[0]-a[0]); box('glassb',((a[0]+b[0])/2,(a[1]+b[1])/2,z+h/2),(L,.03,h),rz); tube('white',[(*a,z+h),(*b,z+h)],.045,8)
    for p in P: tube('white',[(*p,z-.05),(*p,z+h)],.045,8)
DOOR=(.15,2.3); TURN=-.26
def house():
    x0,x1,y0,y1=-3.1,3.0,-1.1,2.9; z0=.5; H=2.75; U=5.0; w='white'
    # the steps and the floor below
    for i in range(3): rslab('marb',x0-.55+.16*i,y0-1.05+.26*i,x1+.55-.16*i,y1+.4,-.1+.0*i,.2+.15*i,.25)
    slab('deck',x0,y0,x1,y1,z0,z0+.04); slab('warmw',x0+.05,y1-.08,x1-.05,y1-.02,z0,H); slab('warmw',x0+.03,y0+.1,x0+.08,y1,z0,H); shelf(x0+.3,-.85,y0+.75,z0+.02,3,1); shelf(1.15,x1-.3,y0+.75,z0+.02,3,2); shelf(-.8,.8,y1-.5,z0+.02,4,5)
    for a,b in (((x0,y0),(-.65,y0)),((.95,y0),(x1,y0)),((x1,y0),(x1,y1))):
        L=math.dist(a,b); n=2; rz=math.atan2(b[1]-a[1],b[0]-a[0]); box('glass',((a[0]+b[0])/2,(a[1]+b[1])/2,(z0+H)/2),(L,.03,H-z0),rz); [box('white',(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,(z0+H)/2),(.11,.13,H-z0),rz) for i in range(1,n)]; box('white',((a[0]+b[0])/2,(a[1]+b[1])/2,2.15),(L,.12,.1),rz)
    for x in (x0,-.65,.95,x1): lathe('marb',(x,y0-.02,z0-.03),[(0,0),(.27,0),(.27,.1),(.19,.18),(.165,1.9),(.26,2.05),(.27,H-z0+.05),(0,H-z0+.05)],20)
    rslab(w,x1-.17,y1-.17,x1+.17,y1+.17,z0,H,.05); rslab(w,x0-.17,y1-.17,x0+.17,y1+.17,z0,H,.05)
    # door
    slab('wood',-.45,y0+.02,.75,y0+.12,z0,2.45); [(slab('glass',-.35+.6*i,y0-.02,.1+.6*i,y0+.02,.85,2.3),slab('gold',.08+.12*i,y0-.05,.12+.12*i,y0+.0,1.2,1.6)) for i in (0,1)]; slab('red',-.5,y0-1.2,.8,y0+.0,z0-.02,z0+.02)
    # the terrace on the first roof, and the floor above, drawn back
    rslab(w,x0-.5,y0-.55,x1+.5,y1+.4,H,H+.36,.22); rslab('gold',x0-.52,y0-.57,x1+.52,y1+.42,H+.13,H+.19,.22); rslab('deck',x0-.25,y0-.3,x1+.25,y1+.2,H+.34,H+.40,.15); zz=H+.4
    grail([(x0-.35,y1),(x0-.35,y0-.4),(-.75,y0-.4)],zz); grail([(1.05,y0-.4),(x1+.35,y0-.4),(x1+.35,y1)],zz)
    ux0,ux1,uy0,uy1=-2.9,1.35,.35,2.75; slab('warmw',ux0+.05,uy1-.08,ux1-.05,uy1-.02,zz,U); slab('warmw',ux0+.03,uy0+.1,ux0+.08,uy1,zz,U); shelf(ux0+.25,-.95,uy0+.55,zz+.02,3,7); shelf(-.6,ux1-.25,uy0+.55,zz+.02,3,8)
    box('glass',((ux0+ux1)/2,uy0,(zz+U)/2),(ux1-ux0,.03,U-zz)); box('glass',(ux1,(uy0+uy1)/2,(zz+U)/2),(.03,uy1-uy0,U-zz)); [box('white',(ux0+(ux1-ux0)*i/4,uy0,(zz+U)/2),(.11,.13,U-zz)) for i in range(1,4)]
    for x,y in ((ux0,uy0),(ux1,uy0),(ux0,uy1),(ux1,uy1)): rslab(w,x-.16,y-.16,x+.16,y+.16,zz,U,.05)
    rslab(w,ux0-.65,uy0-.85,ux1+.6,uy1+.4,U,U+.36,.25); rslab('gold',ux0-.67,uy0-.87,ux1+.62,uy1+.42,U+.13,U+.19,.25)
    # on the terrace: a table with a sunshade, plants
    cyl('white',(2.35,.5,zz),.36,.07,20); cyl('white',(2.35,.5,zz),.05,1.35,10); cyl('wood',(2.35,.5,zz+.42),.42,.07,20); [lathe(['red','page'][i%2],(2.35,.5,zz+1.3),[(.0,.42),(.95,.0),(.93,-.05),(0,.3)],2,TAU*i/8,TAU*(i+1)/8) for i in range(8)]; [cyl(['blue','mint'][i],(2.35+q,.45,zz),.15,.28,12) for i,q in enumerate((-.62,.6))]
    for x,y,k in ((-3.0,y0+.05,0),(1.55,y0-.05,2),(3.0,y1-.4,1)): push(x,y,zz-.02,0,.8); rslab('white',-.36,-.26,.36,.26,0,.22,.08); push(0,0,.12,0,.9); bush(k); pop(); pop()
    # on the roof: the open book and the nine
    push(-.8,1.75,U+.42,.0,1.0); bigbook(1.0); pop(); rslab(w,-1.5,uy0-.8,.25,uy0-.2,U+.34,U+.5,.12); text('9',-.62,uy0-.5,U+.42,1.75,'yellow',.18)
    glowlight(-1.6,.8,2.1,70); glowlight(1.7,.8,2.1,60); glowlight(-.8,1.4,4.3,60); glowlight(.15,y0-.6,1.5,14)
def gate(name='Åk 9'):
    """a temple front with laurels"""
    for x in (-1.95,-1.3,1.3,1.95): lathe('marb',(x,0,0),[(0,0),(.34,0),(.34,.28),(.25,.36),(.21,.5),(.18,2.5),(.27,2.68),(.31,2.72),(.31,2.95),(0,2.95)],20)
    for sg in (-1,1): rslab('marb',sg*1.625-.75,-.45,sg*1.625+.75,.45,0,.2,.08)
    rslab('marb',-2.5,-.45,2.5,.45,2.92,3.75,.06); slab('blue',-2.3,-.475,2.3,.4,3.07,3.64); slab('gold',-2.52,-.47,2.52,.47,2.98,3.05); slab('gold',-2.52,-.47,2.52,.47,3.66,3.73); add('marb',[(-2.75,-.5,3.74),(2.75,-.5,3.74),(0,-.5,4.72),(-2.75,.5,3.74),(2.75,.5,3.74),(0,.5,4.72)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)]); text(name,0,-.5,3.1,.7,'yellow',.1,bev=.02)
    ball('gold',(0,-.5,4.12),.2,16); [ball('leaf',(sg*(.32+.13*i),-.5,4.0+.05*i*(2-i*.5)),.11,8,.6) for sg in (-1,1) for i in range(4)]; [push(x,-.55,0,0,.9) or bush(k) or pop() for x,k in ((-2.55,0),(2.55,2))]
def fountain():
    lathe('marb',(0,0,0),[(0,0),(.85,0),(.85,.3),(.74,.34),(.68,.2),(0,.2)],32); cyl('water',(0,0,.2),.7,.05,32); lathe('marb',(0,0,.2),[(0,0),(.14,0),(.1,.5),(.42,.68),(.40,.72),(0,.66)],24); cyl('water',(0,0,.86),.36,.03,24); lathe('marb',(0,0,.85),[(0,0),(.07,0),(.05,.3),(.12,.4),(0,.42)],14)
    for i in range(8): a=TAU*i/8; tube('fallw',[(.1*math.cos(a),.1*math.sin(a),1.25),(.25*math.cos(a),.25*math.sin(a),1.35),(.38*math.cos(a),.38*math.sin(a),1.1),(.46*math.cos(a),.46*math.sin(a),.5),(.5*math.cos(a),.5*math.sin(a),.25)],.022,5)
def bench():
    for x in (-.6,.6): box('marb',(x,0,.2),(.14,.4,.4))
    [box('wood',(0,-.15+.15*i,.44),(1.6,.12,.07)) for i in range(3)]; [box('wood',(0,.26,.62+.17*i),(1.6,.06,.12)) for i in range(2)]; g7.books(.45,-.02,.48,3,3,.6)
YARD=(lambda: bench(),lambda: fountain())
def under(I,O):
    """ivy that hangs over the edge"""
    for x,n in ((-I.HW*.6,7),(-I.HW*.32,5),(I.HW*.42,6),(I.HW*.68,8)): ivy(x,min(q[1] for q in O if abs(q[0]-x)<.9)-.18,0,n,int(x*3))
def ivy(x,y,z,n,seed):
    rnd=random.Random(seed)
    for v in range(4):
        L=n*.24*rnd.uniform(.55,1.1); k=int(L/.11); q=x+.26*(v-1.5)
        for i in range(k): t=i/k; e=.17*(1-.55*t); ball(['leaf','leaf2','leaf'][rnd.randrange(3)],(q+.10*math.sin(i*.45+v)+rnd.uniform(-.09,.09),y-.12-rnd.uniform(0,.12),z-.12-L*t),e,8,.75); (ball('blos',(q+.10*math.sin(i*.45+v)+rnd.uniform(-.1,.1),y-.3,z-.12-L*t),.07,8) if i%4==1 else None)
def front(I,s,cl):
    for x,n in ((-I.HW+5.0,2),(-I.HW+6.6,1)): ivy(s*x,I.F+.02,I.DZ,n+1,int(x*7))
# ---------- landmarks, from the lessons of grade 9 ----------
def square():
    """(a+b) squared as four tiles"""
    base(1.2,.42,.22,'marb'); a,b=1.25,.75; z=.3; x=-1.0
    for x0,w,z0,h,m,t in ((x,a,z,a,'blue','a²'),(x+a,b,z,a,'mint','ab'),(x,a,z+a,b,'mint','ab'),(x+a,b,z+a,b,'yellow','b²')): slab(m,x0+.03,-.12,x0+w-.03,.14,z0+.03,z0+h-.03); text(t,x0+w/2,-.13,z0+h/2-.16,.44,'line',.015)
def hoop():
    """a basket ball flies in a parabola"""
    cyl('ink',(1.3,.2,0),.36,.12,20); tube('grey',[(1.3,.2,.1),(1.3,.2,2.2),(1.15,.1,2.45)],.08,10); slab('white',.6,.0,1.75,.1,2.1,2.95); slab('red',.98,-.03,1.38,.0,2.25,2.6); C=(1.0,-.38,2.15); tube('orange',[(C[0]+.3*math.cos(TAU*i/24),C[1]+.3*math.sin(TAU*i/24),C[2]) for i in range(24)],.04,6,True); [tube('line',[(C[0]+.3*math.cos(TAU*i/8),C[1]+.3*math.sin(TAU*i/8),C[2]),(C[0]+.18*math.cos(TAU*i/8+.3),C[1]+.18*math.sin(TAU*i/8+.3),C[2]-.45)],.014,4) for i in range(8)]
    f=lambda x: 3.0-1.05*(x-.05)**2
    for i in range(9): x=-1.35+.27*i; ball('yellow',(x,-.38,f(x)),.055+.008*i,8)
    ball('orange',(-1.55,-.38,.42),.30,20); tube('ink',[(-1.55+.305*math.cos(TAU*i/24),-.38,.42+.305*math.sin(TAU*i/24)) for i in range(24)],.016,5,True); tube('ink',[(-1.55,-.38+.305*math.cos(TAU*i/24),.42+.305*math.sin(TAU*i/24)) for i in range(24)],.016,5,True)
def cross():
    """two lines that meet: a system of equations"""
    base(1.3,.42,.22,'marb'); slab('page',-1.2,-.05,1.2,.08,.3,2.4); [tube('grey',[(-1.2+.4*i,-.06,.32),(-1.2+.4*i,-.06,2.38)],.012,4) for i in range(1,6)]; [tube('grey',[(-1.18,-.06,.3+.35*i),(1.18,-.06,.3+.35*i)],.012,4) for i in range(1,6)]
    tube('blue',[(-1.1,-.1,.55),(1.1,-.1,2.15)],.055,8); tube('red',[(-1.1,-.12,2.2),(1.1,-.12,.7)],.055,8); ball('gold',(-.03,-.15,1.37+.06),.17,16)
def growth():
    """1, 2, 4, 8, 16"""
    base(1.5,.42,.22,'marb')
    for i,h in enumerate((.16,.32,.62,1.2,2.3)): rslab(['mint','bmint','blue','lilac','pink'][i],-1.35+.56*i,-.24,-.92+.56*i,.24,.22,.22+h,.08)
    P=[(-1.15+.56*i,-.3,.22+h+.18) for i,h in enumerate((.16,.32,.62,1.2,2.3))]; tube('red',P,.045,8); lathe('red',(P[-1][0]+.02,-.3,P[-1][2]-.06),[(.15,0),(0,.3)],12)
def sale():
    """percent in several steps: prices with one, two, three cuts"""
    for i,(x,z,m,t) in enumerate(((-.95,1.75,'red','−20%'),(.05,1.25,'orange','+10%'),(1.0,.75,'mint','−5%'))): slab('marb',x-.5,-.3,x+.5,.3,0,z-.5); push(x,0,z-.12); V=[(-.55,-.32),(.35,-.32),(.6,0),(.35,.32),(-.55,.32)]; n=5; add(m,[(q,-.08,w) for q,w in V]+[(q,.08,w) for q,w in V],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(j,n+j,n+(j+1)%n,(j+1)%n) for j in range(n)]); text(t,-.06,-.09,-.13,.36,'line',.012); ball('ink',(.42,-.09,0),.05,8); pop()
def round3():
    """cone, pyramid and ball"""
    base(1.5,.6,.22,'marb'); lathe('red',(-.95,0,.22),[(0,0),(.5,0),(0,1.55)],36); lathe('yellow',(.2,.05,.22),[(0,0),(.78,0),(0,1.3)],4,PI/4,PI/4+TAU); ball('blue',(1.05,-.05,.68),.46,24)
def net():
    """a box folded out"""
    s=.74; [prism(m,rect(x*s+.03,y*s+.03,(x+1)*s-.03,(y+1)*s-.03),0,.1) for x,y,m in ((-1.5,0,'mint'),(-.5,-1,'orange'),(-.5,1,'orange'),(.5,0,'mint'))]; box('blue',(0,s/2,.05+s/2),(s*.94,s*.94,s)); prism('yellow',rect(1.5*s+.03,.03,2.5*s-.03,s-.03),0,.1)
def ladder():
    """the ladder against the wall: Pythagoras in everyday life"""
    slab('red',.55,-.45,1.15,.75,0,2.4); [slab('cream',.535,-.45+.3*((i+j)%2)+.6*j-.0,.56,-.44+.3*((i+j)%2)+.6*j,.0,.0) for i in range(1) for j in range(1)]; [slab('dred',.53,-.47,1.17,.77,.38*i,.38*i+.03) for i in range(1,7)]; rslab('white',.45,-.55,1.25,.85,2.4,2.55,.05)
    for y in (-.2,.3): beam('wood',(-1.0,y,0),(.52,y,2.1),.09,.12)
    for i in range(1,8): t=i/8; beam('woodz',(-1.0+1.52*t,-.2,2.1*t),(-1.0+1.52*t,.3,2.1*t),.07,.07)
    prism('yellow',rect(.28,-.42,.52,-.32),0,.05); slab('yellow',.28,-.42,.33,-.32,0,.24); slab('yellow',.28,-.42,.52,-.32,.2,.24)
def lockc():
    """how many codes are there?"""
    rslab('gold',-.75,-.32,.75,.32,.05,1.35,.14); tube('grey',[(-.45,0,1.3),(-.45,0,1.85),(-.32,0,2.12),(0,0,2.25),(.32,0,2.12),(.45,0,1.85),(.45,0,1.3)],.12,12)
    for i,c in enumerate('493'): slab('page',-.6+.42*i,-.36,-.24+.42*i,-.28,.4,1.0); text(c,-.42+.42*i,-.37,.5,.46,'ink',.01)
def urn():
    """balls in a bowl: with and without putting them back"""
    cyl('marb',(0,0,0),.5,.2,28); lathe('flask',(0,0,.2),[(.3,0),(.62,.25),(.8,.7),(.72,1.15),(.5,1.4),(.52,1.5)],36); tube('white',[(.52*math.cos(TAU*i/32),.52*math.sin(TAU*i/32),1.7) for i in range(32)],.05,6,True); rnd=random.Random(3)
    for i in range(16): a=TAU*i/6+i//6; r=(.42 if i<12 else .2); ball(['red','blue','yellow','red','mint'][i%5],(r*math.cos(a),r*math.sin(a),.45+.28*(i//6)),.18,14)
    ball('red',(1.0,-.3,.18),.18,14); ball('blue',(1.25,.05,.18),.18,14)
def lens():
    """look closely at a diagram"""
    base(1.1,.4,.2,'marb'); slab('page',-1.0,-.02,1.0,.1,.25,1.95); [slab(m,-.8+.42*i,-.06,-.5+.42*i,.0,.4,.4+h) for i,(h,m) in enumerate(((.5,'blue'),(.75,'blue'),(.62,'blue'),(1.2,'red')))]; C=(.68,-.45,1.25); tube('ink',[(C[0]+.5*math.cos(TAU*i/32),C[1],C[2]+.5*math.sin(TAU*i/32)) for i in range(32)],.075,10,True); n=32; add('glassb',[(C[0]+.46*math.cos(TAU*i/n),C[1],C[2]+.46*math.sin(TAU*i/n)) for i in range(n)],[tuple(range(n))]); tube('wood',[(C[0]+.38,C[1],C[2]-.4),(C[0]+.85,C[1]-.1,C[2]-1.0)],[.08,.12],10)
def laptop():
    """a program"""
    rslab('grey',-1.0,-.75,1.0,.55,.0,.14,.12); slab('ink',-.85,-.25,.85,.4,.13,.17); [slab('white',-.78+.24*i,-.18+.2*j,-.6+.24*i,-.03+.2*j,.16,.2) for i in range(7) for j in range(3)]; rslab('ink',-.3,-.65,.3,-.33,.13,.16,.05); M=Matrix.Rotation(-.22,3,'X'); box('grey',(0,.72,.85),(2.0,.1,1.45),0,M); box('ink',(0,.665,.86),(1.84,.05,1.27),0,M)
    for l,(x,w,m) in enumerate(((-.75,.5,'pink'),(-.55,.9,'mint'),(-.35,.7,'yellow'),(-.35,.5,'line'),(-.55,.35,'mint'),(-.75,.6,'pink'))): z=1.32-.18*l; box(m,(x+w/2,.625+.22*(z-.85),z),(w,.03,.08),0,M)
def train():
    """the short story The Train"""
    [box('bark',(-1.5+.4*i,0,.05),(.14,1.1,.09)) for i in range(9)]; [tube('grey',[(-1.65,y,.14),(1.85,y,.14)],.045,6) for y in (-.36,.36)]
    rslab('red',-1.4,-.45,1.2,.45,.38,1.55,.18); P=[(1.0,.38),(1.65,.38),(1.72,.62),(1.45,1.25),(1.1,1.55),(1.0,1.55)]; n=6; add('red',[(x,-.43,z) for x,z in P]+[(x,.43,z) for x,z in P],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(j,n+j,n+(j+1)%n,(j+1)%n) for j in range(n)]); slab('page',-1.42,-.47,1.25,.47,.72,.8); [slab('ink',-1.2+.55*i,-.47,-.8+.55*i,-.42,.92,1.32) for i in range(4)]; add('ink',[(1.36,-.32,1.36),(1.6,-.32,.92),(1.6,.32,.92),(1.36,.32,1.36)],[(0,1,2,3)]); ball('lamp',(1.72,-.28,.56),.09,10); ball('lamp',(1.72,.28,.56),.09,10); [push(x,-.42,.3) or cyl2('ink',.2,.14) or pop() for x in (-1.0,-.5,.6,1.1)]; rslab('white',-1.3,-.35,1.0,.35,1.5,1.66,.1)
def bigclock():
    """should school begin later?"""
    lathe('marb',(0,0,0),[(0,0),(.5,0),(.5,.2),(.2,.32),(.14,1.2),(.24,1.3),(0,1.3)],20); C=(0,0,2.05); n=36
    for r,y0,y1,m in ((.82,-.2,.2,'blue'),(.70,-.24,-.18,'page')): add(m,[(r*math.cos(TAU*i/n),y,C[2]+r*math.sin(TAU*i/n)) for y in (y0,y1) for i in range(n)],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)])
    [box('ink',(.58*math.sin(TAU*i/12),-.25,C[2]+.58*math.cos(TAU*i/12)),(.05,.03,.13 if i%3==0 else .07),0,Matrix.Rotation(TAU*i/12,3,'Y')) for i in range(12)]; beam('ink',(0,-.27,C[2]),(-.27,-.27,C[2]+.2),.07,.04); beam('red',(0,-.29,C[2]),(0,-.29,C[2]+.5),.05,.04); ball('gold',(0,-.29,C[2]),.07,10); [ball('gold',(sg*.45,0,2.9),.2,14,.8) for sg in (-1,1)]
def earth():
    """the climate"""
    lathe('marb',(0,0,0),[(0,0),(.6,0),(.6,.15),(.15,.3),(.1,.55),(0,.55)],24); ball('blue',(0,0,1.45),.88,36); rnd=random.Random(4)
    for lon,lat,s in ((-1.9,.5,.42),(-1.3,-.1,.35),(-1.0,.75,.34),(-2.3,-.45,.3),(-.6,.15,.3),(-1.55,1.1,.25)):
        for j in range(5): a,b=lon+rnd.uniform(-.3,.3),lat+rnd.uniform(-.22,.22); ball('leaf2',(.70*math.cos(b)*math.cos(a),.70*math.cos(b)*math.sin(a),1.45+.70*math.sin(b)),s*.66,12)
    tube('leaf',[(0,0,2.3),(.03,0,2.65)],.05,8); [ball('leaf2',(sg*.2,0,2.72),.2,12,.55) for sg in (-1,1)]
def post():
    """the letter that never was sent"""
    tube('grey',[(0,0,0),(0,0,.9)],.09,10); rslab('yellow',-.6,-.42,.6,.42,.85,1.7,.1); n=16; V=[(x,.42*math.cos(PI*i/n),1.68+.38*math.sin(PI*i/n)) for x in (-.6,.6) for i in range(n+1)]; k=n+1; add('yellow',V,[tuple(range(n,-1,-1)),tuple(range(k,2*k))]+[(i,i+1,k+i+1,k+i) for i in range(n)]); slab('ink',-.35,-.445,.35,-.42,1.52,1.6); push(.05,-.62,1.18); box('page',(0,0,.2),(.85,.05,.56),0,Matrix.Rotation(.12,3,'Y')); beam('red',(-.36,-.035,.5),(0.02,-.035,.2),.035,.02); beam('red',(.38,-.035,.4),(.02,-.035,.2),.035,.02); pop(); text('Post',0,-.43,.95,.0001,'ink',.001)
def robot():
    """the debate about AI at school"""
    rslab('grey',-.55,-.4,.55,.4,.35,1.35,.15); rslab('white',-.62,-.45,.62,.45,1.5,2.4,.2); slab('ink',-.48,-.48,.48,-.43,1.65,2.2); [ball('neonb',(x,-.48,1.98),.11,12) for x in (-.22,.22)]; tube('neonb',[(-.18+.09*i,-.49,1.76-.05*math.sin(PI*i/4)) for i in range(5)],.03,6); tube('grey',[(0,0,1.3),(0,0,1.55)],.15,10); tube('grey',[(0,0,2.35),(0,0,2.65)],.04,8); ball('red',(0,0,2.72),.1,12)
    [tube('grey',[(sg*.55,0,1.15),(sg*.85,-.1,.85),(sg*.8,-.35,.65+.5*(sg>0))],.1,10) for sg in (-1,1)]; [ball('white',(sg*.8,-.4,.62+.5*(sg>0)),.16,12) for sg in (-1,1)]; [cyl('ink',(x,0,0),.2,.38,16) for x in (-.28,.28)]; box('mint',(0,-.41,.95),(.5,.04,.3))
PAINT['neonb']=lambda: kit.emit('neonb','#5ff0ff',1.3); toon.SOFT|={'neonb'}
def podium():
    """the speech on the last day: a desk, a student cap and flowers"""
    rslab('red',-1.3,-.8,1.3,.8,0,.2,.12); prism('wood',[(-.55,-.1),(.55,-.1),(.45,.5),(-.45,.5)],.2,1.35); box('wood',(0,.12,1.42),(1.25,.75,.1),0,Matrix.Rotation(.2,3,'X')); star3(0,-.06,.6,.0001); ball('gold',(0,-.12,.85),.2,14,1); tube('ink',[(.3,.2,1.45),(.35,.0,1.75),(.3,-.15,1.95)],.025,6); ball('ink',(.3,-.17,2.0),.08,10)
    push(-.95,-.35,.2); cyl('white',(0,0,.3),.36,.12,24); lathe('white',(0,0,.4),[(0,0),(.36,0),(.44,.1),(.4,.2),(0,.24)],24); cyl('ink',(0,0,.28),.375,.13,24); ball('ink',(0,-.3,.28),.26,14,.25); ball('gold',(0,-.37,.36),.06,8); pop()
    push(.95,-.35,.2); lathe('blue',(0,0,0),[(0,0),(.16,0),(.24,.35),(0,.35)],16); [bloom(.17*math.cos(a),.17*math.sin(a),.5+.1*math.sin(3*a),['red','yellow','line'][i%3],.13) for i,a in enumerate([TAU*i/7 for i in range(7)])]; pop()
SHEET={'square':(2.5,1.6,2.4,.6,-.25,square),'hoop':(2.8,2.2,3.1,.8,-.1,hoop),'cross':(2.6,1.6,2.3,.6,-.25,cross),'growth':(2.7,1.8,2.7,.7,-.25,growth),'sale':(2.6,1.9,2.0,.6,-.2,sale),'round3':(2.6,1.8,1.9,.8,-.2,round3),'net':(2.3,2.0,1.8,1.0,-.2,net),'ladder':(2.8,1.7,2.5,.8,.0,ladder),
 'lockc':(2.4,1.2,2.4,.6,-.3,lockc),'urn':(2.2,1.7,1.9,.7,0,urn),'lens':(2.4,2.1,1.9,.8,-.2,lens),'laptop':(2.3,1.4,2.0,.8,-.25,laptop),'train':(2.6,2.2,1.8,1.0,-.25,train),'bigclock':(2.8,1.1,3.0,.6,-.2,bigclock),'earth':(2.8,1.2,2.9,.6,0,earth),'post':(2.4,1.1,2.1,.6,-.3,post),'robot':(2.6,1.3,2.5,.6,-.25,robot),'podium':(2.4,1.8,2.1,1.0,-.2,podium)}
CAM=dict(scale=13.6,cz=1.2)
def outside(Y):
    O=[(-4.8,-3.0),(-2.2,-4.2),(2.2,-4.2),(4.9,-3.0),(5.4,-.2),(4.6,3.0),(1.2,4.0),(-3.6,3.7),(-5.4,1.2)]; G=land(O,4,5.0); push(.1,.6,0); house(); pop()
    slabs(-.75,-3.9,1.1,-1.55,3,3,.1,3); push(-2.9,-2.75,.1,0,1.0); fountain(); pop(); push(3.0,-2.55,.1,-.3); bench(); pop(); Y.landing(.2,-4.15); a=smooth([(4.0,-1.6),(5.0,-1.2),(4.95,.6),(4.25,.9),(3.95,-.3)],2); tpool(a,seed=3,m='marb'); push(4.45,-.4,.16,1.9,.8); swan(0,0,.7,0); pop()
    for x,y,s,k,q in ((-4.35,2.4,1.05,0,.3),(4.3,2.5,1.0,3,.5),(-4.9,.3,.7,2,.2),(-4.55,-1.35,.62,2,0),(3.75,-3.25,.62,2,0),(-1.9,-3.65,.55,1,0)): Y.tree(x,y,.08,s,k,q)
    for sg,x in ((-1,-1.05),(1,1.4)): [box('curb',(x,-3.55+.62*i,.3),(.3,.58,.42)) for i in range(4)]
    for i,(x,y,s) in enumerate(((-4.2,-2.3,.8),(2.0,-3.6,.8),(4.6,-2.4,.7),(-3.2,3.3,.8),(2.6,3.5,.8))): Y.bush(x,y,.1,s,i%4,i)
    S=smooth(O,3); [ivy(x,min(q[1] for q in S if abs(q[0]-x)<.25)-.1,0,n,int(x*5)) for x,n in ((-2.6,6),(1.9,5),(3.4,7),(-4.1,4))]
    push(0,0,.13); [ball(['blos','blos2'][i%2],(4.4*math.cos(i*2.4)*math.sqrt(i/60),3.3*math.sin(i*2.4)*math.sqrt(i/60)-.2,0),.05,6,.4) for i in range(60)]; pop(); Y.meadow(G,[rr(-3.9,-1.6,3.8,3.9,.3),rect(-1.4,-4.2,1.7,-1.2),offset(a,.35),circ(-2.9,-2.75,1.0),circ(3.0,-2.55,.9)],BLOOMS,60,20)
