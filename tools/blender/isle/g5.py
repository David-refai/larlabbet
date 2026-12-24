"""Island 5: the observatory. A dome of green copper with a telescope on a round hall of timber, a model of the planets, blue evening ground, moon rock with craters, lamps like small moons."""
import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from toon import *
import toon, kit, g7
from g8 import base, cyl2
from g4 import disc2, torus, torus2, ball3, star3up
PAINT={
 'grass':lambda: paint('grass','#4c62c6','#8da4f4','#26307e',.8,.15,.12,.5,.6,.7), 'grassd':lambda: paint('grassd','#4458b8','#7c92e6','#222b74',.8,.15,.08,.8,.6,.7), 'grass2':lambda: paint('grass2','#a3529f','#dd97cf','#582a6e',.8,.15,.12,.5,.6,.7), 'grass2d':lambda: paint('grass2d','#964a92','#cd87bf','#502564',.8,.15,.08,.8,.6,.7),
 'tuft':lambda: paint('tuft','#6f8cf0','#bccbff','#33449e',.8,.15,.05,2,.4,.3), 'rock':lambda: paint('rock','#b5b1c8','#e9e6f2','#625d8a',.88,.12,.13,.9,.6,.8), 'stone':lambda: paint('stone','#c9c6dc','#f2f0fa','#7671a2',.75,.2,.07,1.7,.75,.5),
 'leaf':lambda: paint('leaf','#2f5fae','#7fb2ee','#1b2a6c',.75,.2,.1,2.2,.8,.45), 'leaf2':lambda: paint('leaf2','#7a56c8','#c3a2f6','#3b2580',.75,.2,.1,2.2,.8,.45), 'spruce':lambda: paint('spruce','#3a86a0','#94d6dc','#1c3f6e',.75,.2,.1,2.2,.8,.45), 'bark':lambda: paint('bark','#6c4a5c','#a07888','#36233e',.85,.15,.1,3),
 'path':lambda: paint('path','#7b8cc6','#aebcea','#434f8e',.6,.25,.05,1,.7,.4,isl=.05), 'pathe':lambda: paint('pathe','#4a5596','#6674b8','#2c3268',.8,.1,.05,1.5), 'curb':lambda: paint('curb','#4fb59b','#a5ead0','#1f6a72',.45,.35,.08,2.4,.65,.3), 'copper':lambda: paint('copper','#4fb59b','#a5ead0','#1f6a72',.4,.4,.10,1.6,.65,.4),
 'water':lambda: twater('water','#2b46b8','#4f86e8'), 'shallow':lambda: paint('shallow','#8fb6ff','#bcd5ff','#4f6fd0',.2,.4,.03,1,.3,.2), 'deck':lambda: plank('deck','#b87a4c','#dfa671','#643742'), 'wood':lambda: plank('wood','#c98550','#eeb478','#74403f'), 'woodz':lambda: paint('woodz','#c98550','#eeb478','#74403f',.6,.25,.08,2.5,isl=.08),
 'moon':lambda: kit.emit('moon','#fff0b8',1.15), 'starl':lambda: kit.emit('starl','#ffdf6b',1.3), 'night':lambda: paint('night','#2b3578','#4e5fb4','#151a48',.45,.35), 'screen5':lambda: kit.emit('screen5','#7ff0c0',1.1),
}
toon.SOFT|={'moon','starl','screen5'}
EDGE=lambda t: 1.35*abs(math.cos(PI*t))**.7-.55      # sides of round bays
CURB=tuple((.715+.125*math.cos(PI*(1.05-1.1*i/7)),.12+.17*math.sin(PI*(1.05-1.1*i/7))) for i in range(8)); BLOCK=1.05; GAP=.09; WALL='stone'
BLOOMS=['starl','line','pink','starl','lilac']; BEDS=(['starl','line'],['pink','starl'],['lilac','line'])
def lay(I,P,a,b,skip):
    """slate with stars of brass set into it"""
    ribbon('pathe',P,1.44,.05,.09); I.tiles('path',P,a,b,.62,1.16,.12,.07,.035); at,L=I.along(P); l=1.86; n=max(1,round((L-a-b)/l)); s=(L-a-b)/n
    for q in range(-math.ceil(a/s),n+math.ceil(b/s)):
        d=a+(q+.5)*s
        if .3<d<L-.3: p=at(d); star3(p.x,p.y,p.z+.185,.24,'brass',.022)
    for d in [a+q*(L-a-b)/round((L-a-b)/BLOCK) for q in range(-2,round((L-a-b)/BLOCK)+3)]:          # a ball of brass between the bars of copper
        if .1<d<L-.1 and a+b>0:
            p=at(d); t=at(d+.1)-at(d-.1); t.z=0; t.normalize()
            for sg in (-1,1):
                x,y=p.x-t.y*.715*sg,p.y+t.x*.715*sg
                if not any(math.hypot(x-u,y-v)<c for u,v,c in skip): ball('brass',(x,y,p.z+.16),.155,12)
def lip(sg): cyl('stone',(0,0,-.3),.2,.6,16); ball('moon',(0,0,.42),.17,14)
def fence(I,P):
    """lamps like small moons with a chain between them"""
    at,L=I.along(P); n=max(1,round(L/1.45)); Q=[at(L*i/n) for i in range(n+1)]
    for p in Q: cyl('night',(p.x,p.y,p.z),.11,.06,14); tube('night',[(p.x,p.y,p.z),(p.x,p.y,p.z+.56)],.045,8); ball('moon',(p.x,p.y,p.z+.68),.13,14)
    for a,b in zip(Q,Q[1:]): tube('brass',[(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t+.48-.18*(1-(2*t-1)**2)) for t in [i/10 for i in range(11)]],.026,6)
def crater(c,r,n):
    """a ring that stands up from the rock, n = the way it faces"""
    n=Vector(n).normalized(); u=n.cross(Vector((0,0,1))).normalized(); v=n.cross(u); c=Vector(c); tube('rock',[c+(u*math.cos(TAU*i/22)+v*math.sin(TAU*i/22))*r for i in range(22)],r*.26,8,True); add('rockd',[c-n*.03+(u*math.cos(TAU*i/22)+v*math.sin(TAU*i/22))*r*.98 for i in range(22)],[tuple(range(22)),tuple(range(21,-1,-1))])
PAINT['rockd']=lambda: paint('rockd','#8b86a8','#b5b0cc','#565080',.9,.1); toon.SOFT|={'rockd'}
def tree(k):
    """0: a round blue one, 1: a silver spruce, 2: a violet one with stars in it, 3: a lamp like a moon"""
    if k==0: ttree(0,0,2.5,.95,'leaf',13,0); return
    if k==1:
        tube('bark',[(0,0,-.1),(0,0,1.0)],[.19,.12],10)
        for j in range(5): r=.92-.165*j; z=.6+.45*j; lathe('spruce',(0,0,z),[(r*.35,.05),(r*.98,-.10),(r,-.02),(r*.62,.30),(.10,.66),(0,.70)],22); [ball('spruce',(r*.93*math.cos(a),r*.93*math.sin(a),z-.06),.17*r+.03,8,.7) for a in [TAU*i/11+j for i in range(11)]]
        star3up(0,0,3.12,.22); return
    if k==2:
        ttree(0,0,2.5,.9,'leaf2',9,0); [star3up(x,y,z,.15) for x,y,z in ((-.5,-.78,1.7),(.35,-.88,1.55),(.02,-.86,2.05),(.7,-.62,1.95))]; return
    cyl('night',(0,0,0),.3,.14,20); tube('night',[(0,0,.1),(0,0,1.75)],[.09,.06],10); ball('moon',(0,0,2.25),.52,24); torus('brass',(0,0,2.25),.74,.045); [ball('starl',(.26*math.cos(a),-.40,2.25+.26*math.sin(a)),.07,8,.8) for a in (.5,2.4,4.4)]
def bush(k):
    if k==3: rocks([(0,0,.42),(.5,-.15,.22)],6); [crater((x,y,z),r,(x*.6,-1,.9)) for x,y,z,r in ((-.08,-.36,.36,.12),(.2,-.34,.2,.08))]; return
    tbush(0,0,.48,['leaf2','leaf','spruce'][k%3],k+50,0); [ball('starl' if i%2 else 'line',(.45*math.cos(a),.42*math.sin(a)-.05,.32+.18*math.sin(i*2.2)),.055,8) for i,a in enumerate([TAU*i/11 for i in range(11)])]
def bushf(k,c): tbush(0,0,.47,'leaf' if k==4 else 'leaf2',k+60,0,['line','starl'][k-4])
def stones(k): rocks([(0,0,.32),(.5,-.12,.2)],k); star3up(-.28,-.34,.2,.0001)
def swim():
    """paper boats with a star"""
    for x,y,s,m in ((0,0,1,'red'),(-.75,.25,.7,'line')): push(x,y,0,.4,s); add('white',[(-.42,0,.24),(.42,0,.24),(.2,-.16,0),(-.2,-.16,0),(.2,.16,0),(-.2,.16,0),(0,-.0,.24)],[(0,3,2,1),(1,4,5,0),(3,5,4,2),(0,5,3),(1,2,4)]); add(m,[(-.17,-.05,.12),(.17,-.05,.12),(0,-.0,.52),(-.17,.05,.12),(.17,.05,.12)],[(0,1,2),(4,3,2),(3,0,2),(1,4,2)]); pop()
def saturn(c,r,m='orange',ring='cream',tilt=.42):
    ball(m,c,r,28); [torus4(r*math.sqrt(1-q*q)*1.004,c,q*r,m2) for q,m2 in ((.35,'yellow'),(-.1,'yellow'),(-.5,'red'))]
    M=Matrix.Rotation(tilt,3,'Y')@Matrix.Rotation(.25,3,'X'); n=44; V=[]
    for q,h in ((1.35,-.03),(1.35,.03),(1.95,.03),(1.95,-.03)): V+=[tuple(Vector(c)+M@Vector((q*r*math.cos(TAU*i/n),q*r*math.sin(TAU*i/n),h))) for i in range(n)]
    add(ring,V,[(j*n+i,((j+1)%4)*n+i,((j+1)%4)*n+(i+1)%n,j*n+(i+1)%n) for j in range(4) for i in range(n)])
def torus4(q,c,z,m): tube(m,[(c[0]+q*math.cos(TAU*i/32),c[1]+q*math.sin(TAU*i/32),c[2]+z) for i in range(32)],.05,6,True)
def orrery(s=1):
    """the planets on arms of brass round a sun"""
    push(0,0,0,0,s); cyl('stone',(0,0,0),.72,.2,28); cyl('brass',(0,0,.2),.35,.12,20); tube('brass',[(0,0,.3),(0,0,1.7)],[.09,.06],10); ball('starl',(0,0,1.95),.38,24)
    for r,a,m,q,z in ((.75,2.6,'orange',.13,1.05),(1.12,-.6,'blue',.21,.86),(1.5,3.6,'red',.17,.67),(1.85,-1.5,'mint',.26,.5)): x,y=r*math.cos(a),r*math.sin(a); tube('brass',[(0,0,z),(x,y,z),(x,y,z+.42)],.035,8); ball(m,(x,y,z+.42+q),q,18); torus('brass',(0,0,z),r,.018)
    pop()
DOOR=(0,2.85); TURN=0; TALL=5.6
def house():
    # steps and the floor
    for i in range(3): cyl('stone',(0,.4,-.1+.0*i),3.25-.24*i,.24+.14*i,56)
    z0=.42; H=2.55; R=2.45; cyl('deck',(0,.4,z0-.02),R-.1,.05,48); cyl('warmw',(0,.55,z0),R-.85,H-z0,40)
    # the round hall: columns of timber, glass and warm light between them, a door in front
    n=26
    for i in range(n):
        a=-PI/2+TAU*(i+.5)/n; x,y=R*math.cos(a),.4+R*math.sin(a); d=abs((a+PI/2+PI)%TAU-PI)
        if d<.20: continue
        box('woodz',(x,y,(z0+H)/2),(.30,.17,H-z0),a+PI/2)
    [box('glass',((R-.12)*math.cos(a),.4+(R-.12)*math.sin(a),(z0+H)/2),(TAU*R/n,.03,H-z0),a+PI/2) for a in [-PI/2+TAU*i/n for i in range(1,n)]]
    slab('night',-.62,-2.18,.62,-2.0,z0,2.2); [slab('glassb',-.52+.56*i,-2.2,-.04+.56*i,-2.16,.6,2.05) for i in (0,1)]; [slab('brass',-.08+.12*i,-2.25,-.04+.12*i,-2.2,1.05,1.5) for i in (0,1)]; [slab('woodz',x-.12,-2.3,x+.12,-1.95,z0,2.35) for x in (-.74,.74)]; rslab('red',-.55,-2.95,.55,-2.15,z0-.05,z0+.0,.08); star3up(0,-2.2,2.28,.0001)
    # cornice and balcony
    lathe('white',(0,.4,H),[(0,0),(R+.22,0),(R+.42,.14),(R+.42,.40),(R+.30,.46),(0,.46)],64); lathe('brass',(0,.4,H+.2),[(R+.42,0),(R+.46,.05),(R+.42,.1)],64); zz=H+.46; cyl('deck',(0,.4,zz-.02),R+.22,.05,48)
    for i in range(24): a=TAU*i/24; tube('brass',[((R+.2)*math.cos(a),.4+(R+.2)*math.sin(a),zz),((R+.2)*math.cos(a),.4+(R+.2)*math.sin(a),zz+.42)],.028,6)
    torus('brass',(0,.4,zz+.44),R+.2,.045); torus('brass',(0,.4,zz+.22),R+.2,.025)
    # the drum and the dome of copper, with an open slit
    D=1.95; cyl('white',(0,.4,zz),D,.5,56); [box('warm',(D*math.cos(a),.4+D*math.sin(a),zz+.26),(.34,.05,.24),a+PI/2) for a in [-PI/2+TAU*i/14 for i in range(14)]]; lathe('copper',(0,.4,zz+.48),[(D+.12,0),(D+.14,.08),(D+.12,.16),(D,.18)],56); dz=zz+.62; c0=(0,.4,dz); face=-PI/2-.45; gap=.27
    m=30; k=16; V=[]; A=[face+gap+(TAU-2*gap)*i/m for i in range(m+1)]
    for r in (D,D-.12):
        for a in A:
            for j in range(k+1): e=PI/2*j/k*.985; V.append((c0[0]+r*math.cos(e)*math.cos(a),c0[1]+r*math.cos(e)*math.sin(a),c0[2]+r*1.02*math.sin(e)))
    q=k+1; s=(m+1)*q; Fc=[(i*q+j,(i+1)*q+j,(i+1)*q+j+1,i*q+j+1) for i in range(m) for j in range(k)]; add('copper',V,Fc+[tuple(s+x for x in f[::-1]) for f in Fc]+[(j+1,j,s+j,s+j+1) for j in range(k)]+[(m*q+j,m*q+j+1,s+m*q+j+1,s+m*q+j) for j in range(k)])
    for i in range(10): a=face+gap+(TAU-2*gap)*i/9; tube('copper',[(c0[0]+(D+.02)*math.cos(e)*math.cos(a),c0[1]+(D+.02)*math.cos(e)*math.sin(a),c0[2]+(D+.02)*1.02*math.sin(e)) for e in [PI/2*j/14 for j in range(14)]],.055 if i%9 else .10,8)
    ball('brass',(0,.4,dz+D*1.02+.05),.17,16); tube('brass',[(0,.4,dz+D),(0,.4,dz+D+.75)],.035,8); star3up(0,.4,dz+D+.85,.2)
    # the telescope looks out through the slit
    u=Vector((math.cos(face)*math.cos(.72),math.sin(face)*math.cos(.72),math.sin(.72))); o=Vector(c0)+Vector((0,0,.15)); pt=lambda t: tuple(o+u*t); tube('white',[pt(.2),pt(1.55)],.34,24); tube('brass',[pt(1.5),pt(1.66)],.39,24); tube('white',[pt(1.62),pt(2.55)],.43,24); tube('brass',[pt(2.5),pt(2.66)],.49,24); tube('night',[pt(2.6),pt(2.68)],.40,24); tube('blue',[pt(2.665),pt(2.69)],.33,24); w=Vector((-math.sin(face),math.cos(face),0)); tube('white',[tuple(o+u*.5+w*.05+Vector((0,0,.45))),tuple(o+u*1.75+Vector((0,0,.55)))],.09,12)
    text('5',0,-2.42,H+.08,1.9,'yellow',.2); rslab('white',-.75,-2.62,.75,-2.1,H-.02,H+.18,.1)
    glowlight(0,-1.4,1.7,45); glowlight(-1.7,-.6,1.7,30); glowlight(1.7,-.6,1.7,30); glowlight(0,.2,dz+.6,40,(1,.8,.45),.4)
def gate(name='Åk 5'):
    """a ring of brass with planets on its orbit, between two pillars"""
    for x in (-2.0,2.0): cyl('stone',(x,0,0),.62,.3,28); lathe('night',(x,0,.3),[(0,0),(.42,0),(.34,.2),(.28,1.7),(.38,1.95),(0,1.95)],24); torus('brass',(x,0,.52),.40,.05); torus('brass',(x,0,2.1),.34,.05); ball('moon',(x,0,2.62),.40,22)
    n=48; C=(0,0,2.5); tube('brass',[(1.72*math.cos(t),0,C[2]+1.72*math.sin(t)) for t in [math.radians(-28+236*i/n) for i in range(n+1)]],.13,12); tube('copper',[(1.45*math.cos(t),.0,C[2]+1.45*math.sin(t)) for t in [math.radians(-8+196*i/n) for i in range(n+1)]],.05,8)
    for t,r,m in ((40,.24,'blue'),(92,.36,'orange'),(142,.2,'red')): a=math.radians(t); c=(1.72*math.cos(a),0,C[2]+1.72*math.sin(a)); saturn(c,r) if m=='orange' else ball(m,c,r,18)
    rslab('night',-1.5,-.34,1.5,-.1,2.35,3.35,.08); [slab('brass',-1.52,-.37,1.52,-.33,z,z+.07) for z in (2.4,3.24)]; text(name,0,-.40,2.55,.92,'yellow',.1,bev=.02); [star3up(x,-.36,3.05,.09) for x in (-1.3,1.3)]
YARD=(lambda: orrery(.9),lambda: scope())
def scope():
    """a small telescope on three legs"""
    [tube('woodz',[(0,0,1.0),(.5*math.cos(a),.5*math.sin(a),0)],.05,8) for a in (-1.4,.7,2.8)]; ball('brass',(0,0,1.05),.13,12); u=Vector((-.62,-.35,.7)).normalized(); o=Vector((0,0,1.15)); tube('red',[tuple(o-u*.55),tuple(o+u*.5)],.14,16); tube('white',[tuple(o+u*.45),tuple(o+u*1.0)],.19,18); tube('brass',[tuple(o+u*.95),tuple(o+u*1.06)],.22,18); tube('ink',[tuple(o-u*.7),tuple(o-u*.5)],.09,12)
def under(I,O):
    low=lambda x: min([q[1] for q in O if abs(q[0]-x)<1.2] or [min((q for q in O if q[1]<I.F+3),key=lambda q: abs(q[0]-x))[1]])
    for x,z,r in ((-I.HW*.55,-1.75,.42),(-I.HW*.38,-3.0,.28),(I.HW*.45,-2.0,.36),(I.HW*.66,-1.35,.26),(-.35,-3.1,.45),(1.4,-4.2,.3)): y=low(x)-(.98 if z>-2.2 else .75 if z>-3.2 else .3); crater((x,y,z),r,(.15*x/I.HW,-1,.25))
    for x,z in ((-I.HW*.75,-2.2),(I.HW*.22,-1.4),(I.HW*.6,-3.2),(-I.HW*.15,-1.8)): star3up(x,low(x)-1.25,z,.17)
def front(I,s,cl):
    for x in (-I.HW+4.9,-I.HW+6.7): I.push(s*x,I.F-1.0,.1); stones(int(x*3)%7+1); pop()
# ---------- landmarks, from the lessons of grade 5 ----------
def million():
    """a counter that shows a million"""
    base(1.35,.45); rslab('night',-1.3,-.22,1.3,.25,.2,1.35,.12); 
    for i,c in enumerate('1000000'): x=-1.08+.35*i+(.04 if i>0 else 0)+(.04 if i>3 else 0); slab('white',x-.145,-.27,x+.145,-.2,.42,1.12); text(c,x,-.28,.55,.52,'ink' if i else 'red',.01)
    tube('brass',[(1.3,0,.8),(1.55,0,.8),(1.55,0,1.25)],.05,8); ball('red',(1.55,0,1.32),.13,12); [star3up(x,0,1.62+.12*(i%2),.16) for i,x in enumerate((-.8,0,.8))]
def minus():
    """a thermometer above and below zero"""
    cyl('stone',(0,0,0),.75,.2,24); ball('blue',(0,0,.6),.45,20); tube('flask',[(0,0,.7),(0,0,2.7)],.24,20); tube('blue',[(0,-.02,.7),(0,-.02,1.25)],.14,12); tube('white',[(0,.1,.7),(0,.1,2.75)],.34,20); ball('white',(0,.1,2.75),.34,16); tube('blue',[(0,-.27,.8),(0,-.27,1.28)],.115,12)
    [box('ink',(.2,-.25,1.05+.25*i),(.28 if i==3 else .17,.04,.05)) for i in range(7)]; box('red',(.0,-.26,1.8),(.62,.03,.04)); text('0',.62,-.2,1.62,.48,'line',.02); text('−',.62,-.2,.95,.48,'cryb5',.02); text('+',.62,-.2,2.2,.48,'red',.02); [ball('white',(-.75+.3*i,-.55-.1*(i%2),.12),.2,10,.6) for i in range(6)]
PAINT['cryb5']=lambda: paint('cryb5','#7fd4ff','#d2f3ff','#2f86d0',.4,.4)
def juice():
    """two and a half glasses"""
    base(1.3,.5,.2)
    for i,f in enumerate((1,1,.5)): x=-.85+.85*i; lathe('flask',(x,0,.2),[(.24,0),(.36,1.25)],28); lathe('liqo',(x,0,.22),[(0,0),(.235,0),(.235+.115*f,1.12*f),(0,1.12*f)],28); tube('white',[(x+.36*math.cos(TAU*k/28),.36*math.sin(TAU*k/28),1.45) for k in range(28)],.03,6,True); tube(['red','blue','mint'][i],[(x+.05,0,.35),(x+.22,.05,1.75),(x+.42,.05,1.85)],.04,8)
PAINT['liqo']=lambda: kit.emit('liqo','#ff9d2e',1.05); toon.SOFT|={'liqo'}
def battery():
    """75 percent"""
    base(1.0,.5,.2); rslab('night',-.85,-.4,.85,.4,.2,2.0,.14); rslab('grey5',-.35,-.25,.35,.25,2.0,2.2,.08); slab('ink',-.72,-.43,.72,-.38,.32,1.88); [slab(m,-.62,-.47,.62,-.42,.42+.36*i,.70+.36*i) for i,m in enumerate(('leaf5','leaf5','leaf5'))]; slab('night',-.62,-.45,.62,-.42,1.5,1.78); text('75%',0,-.48,.84,.52,'line',.02)
PAINT['grey5']=lambda: paint('grey5','#a9b0cc','#d8deee','#5f668e',.4,.4); PAINT['leaf5']=lambda: paint('leaf5','#4cc46a','#a5f090','#1f7a5a',.5,.3,glow=.15)
def kitchen():
    """how heavy is the flour?"""
    rslab('red',-.75,-.5,.75,.5,0,.62,.16); slab('white',-.4,-.53,.4,-.48,.12,.5); push(0,-.52,.3); disc2('white',.3,.06); [box('ink',(.23*math.sin(a),-.04,.23*math.cos(a)),(.025,.02,.05)) for a in [TAU*i/10 for i in range(10)]]; beam('red',(0,-.05,0),(.13,-.05,.17),.03,.02); pop(); cyl('grey5',(0,0,.62),.12,.2,12); cyl('grey5',(0,0,.8),.78,.08,32); prism('page5',rr(-.48,-.28,.12,.28,.06),.88,1.72); box('blue',(-.18,-.285,1.3),(.5,.02,.34)); text('kg',-.18,-.3,1.2,.3,'line',.008); [ball('orange',(.42+.0*i,-.1+.26*i,1.02),.14,12) for i in range(2)]; ball('red',(.42,.02,1.24),.14,12)
PAINT['page5']=lambda: paint('page5','#f6ead2','#fffaf0','#b79c8c',.7,.2,.04,1.2,.5,.3)
def boat():
    """sails that are triangles"""
    [ball('foam',(-1.2+.3*i,-.35+.1*math.sin(i*2),.06),.2,10,.45) for i in range(9)]; prism('red',smooth([(-1.0,-.05),(-.6,-.38),(.7,-.38),(1.35,0),(.7,.38),(-.6,.38),(-1.0,.05)],1),.05,.5); prism('wood',smooth([(-.85,-.02),(-.5,-.28),(.6,-.28),(1.1,0),(.6,.28),(-.5,.28),(-.85,.02)],1),.42,.54); tube('woodz',[(.1,0,.4),(.1,0,2.85)],.055,8)
    for V,m in (([(.2,-.03,.75),(1.15,-.03,.75),(.2,-.03,2.45)],'yellow'),([(0,-.03,.75),(-.85,-.03,.75),(0,-.03,2.75)],'white')): W=[(x,y+.05,z) for x,y,z in V]; o=(V[1][0]>V[0][0]); add(m,V+W,[(0,1,2) if o else (2,1,0),(5,4,3) if o else (3,4,5),(0,3,4,1),(1,4,5,2),(2,5,3,0)])
    beam('ink',(.2,-.05,.95),(.4,-.05,.95),.02,.02); beam('ink',(.4,-.05,.95),(.4,-.05,.75),.02,.02); add('red',[(.1,0,2.85),(.1,0,2.6),(-.35,0,2.72)],[(0,1,2),(2,1,0)])
def protractor():
    base(1.25,.4); n=30; A=[PI*i/n for i in range(n+1)]; V=[(r*math.cos(a),y,.35+r*math.sin(a)) for r,y in ((1.15,-.06),(1.15,.06),(.55,.06),(.55,-.06)) for a in A]; k=n+1; add('mint',V,[(j*k+i,j*k+i+1,((j+1)%4)*k+i+1,((j+1)%4)*k+i) for j in range(4) for i in range(n)]+[(0,k,2*k,3*k),(3*k+n,2*k+n,k+n,n)]); slab('mint',-1.15,-.06,1.15,.06,.22,.45); [box('line',(1.02*math.cos(a),-.07,.35+1.02*math.sin(a)),(.16 if i%3==0 else .09,.02,.03),0,Matrix.Rotation(-a,3,'Y')) for i,a in enumerate([PI*j/18 for j in range(19)])]
    tube('red',[(0,-.12,.35),(1.35,-.12,.35)],.045,8); tube('red',[(0,-.12,.35),(.86,-.12,1.5)],.045,8); ball('yellow',(0,-.12,.35),.11,12); tube('yellow',[(.5*math.cos(a),-.12,.35+.5*math.sin(a)) for a in [.93*i/10 for i in range(11)]],.035,6)
def treasure():
    """the treasure lies at (3, 2)"""
    push(-.35,.1,0,0); rslab('page5',-1.0,-.8,1.0,.8,0,.1,.04); [box('blue',(-1.0+.4*i,0,.105),(.02,1.55,.015)) for i in range(1,5)]; [box('blue',(0,-.8+.4*i,.105),(1.95,.02,.015)) for i in range(1,4)]; tube('red',[(-.95,-.75,.13),(.95,-.75,.13)],.03,6); tube('red',[(-.95,-.75,.13),(-.95,.75,.13)],.03,6); [beam('red',(.2-.15*sg,-.15,.13),(.2+.15*sg,.15,.13),.07,.04) for sg in (-1,1)]; tube('woodz',[(.2,0,.1),(.2,0,1.1)],.035,8); add('red',[(.2,0,1.1),(.2,0,.72),(.75,0,.9)],[(0,1,2),(2,1,0)]); pop()
    push(1.05,-.35,0,-.3); box('wood',(0,0,.25),(.8,.55,.5)); n=10; V=[(x,.275*math.cos(PI*i/n)+.22,.5+.25*math.sin(PI*i/n)+.12) for x in (-.4,.4) for i in range(n+1)]; k=n+1; add('wood',V,[tuple(range(n,-1,-1)),tuple(range(k,2*k)),(0,k,k+n,n)]+[(i,i+1,k+i+1,k+i) for i in range(n)]); [ball('gold',(-.28+.14*i,-.1+.1*(i%2),.52),.10,8,.6) for i in range(5)]; box('brass',(0,-.28,.42),(.16,.05,.2)); [box('brass',(x,0,.25),(.08,.57,.52)) for x in (-.32,.32)]; pop()
def wheel():
    """the wheel of fortune"""
    base(.9,.5); [beam('woodz',(sg*.6,.1,.15),(0,.1,1.5),.12,.12) for sg in (-1,1)]; n=8; C=1.55
    for i in range(n): a0,a1=TAU*i/n,TAU*(i+1)/n; arc=[a0+(a1-a0)*k/5 for k in range(6)]; P=[(0,0)]+[(1.0*math.cos(a),1.0*math.sin(a)) for a in arc]; q=len(P); add(['red','yellow','blue','mint'][i%4],[(x,-.12,C+z) for x,z in P]+[(x,.02,C+z) for x,z in P],[tuple(range(q)),tuple(range(2*q-1,q-1,-1))]+[(j,q+j,q+(j+1)%q,(j+1)%q) for j in range(q)])
    torus2('white',(0,-.05,C),1.02,.08); [ball('brass',(1.02*math.cos(TAU*i/16),-.14,C+1.02*math.sin(TAU*i/16)),.05,8) for i in range(16)]; ball('brass',(0,-.16,C),.16,14); add('ink',[(-.14,-.2,C+1.32),(.14,-.2,C+1.32),(0,-.2,C+.92),(-.14,-.1,C+1.32),(.14,-.1,C+1.32),(0,-.1,C+.92)],[(2,1,0),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)])
def wolf():
    """facts: the wolf, on its rock under the moon"""
    rocks([(0,.1,.62),(.7,.0,.40),(-.7,-.05,.38)],9); c='wolfg'; push(.05,-.05,.62,0,1.15); ball(c,(.22,0,.62),.30,18,.86); ball(c,(-.16,0,.66),.33,18,.95); ball('white',(-.30,-.10,.60),.24,14,1.1); [tube(c,[(x,y,.6),(x-.03,y,.02)],[.12,.07],8) for x in (-.26,.36) for y in (-.16,.16)]; tube(c,[(-.28,0,.85),(-.46,0,1.12)],[.24,.2],12); ball(c,(-.50,-.02,1.22),.25,16,.95); tube('white',[(-.62,-.03,1.17),(-.92,-.05,1.12)],[.15,.075],12); tube(c,[(-.58,-.03,1.25),(-.88,-.05,1.18)],[.13,.06],10); ball('ink',(-.95,-.05,1.16),.06,8); [tube(c,[(-.42,y,1.36),(-.38,y*1.25,1.66)],[.11,.015],8) for y in (-.14,.12)]; ball('starl',(-.63,-.2,1.3),.045,8); ball('ink',(-.655,-.23,1.3),.026,6); tube(c,[(.46,0,.68),(.72,0,.62),(.95,0,.38)],[.10,.17,.03],10); pop(); ball('moon',(-1.05,.4,2.5),.34,22)
PAINT['wolfg']=lambda: paint('wolfg','#7a84a8','#b4bcd8','#434a70',.8,.15,.10,3,.6,.4)
def pumpkin():
    """the biggest pumpkin"""
    for i in range(10): a=TAU*i/10; ball('orange',(.42*math.cos(a),.42*math.sin(a),.72),.56,18,1.18)
    tube('leaf6',[(0,0,1.25),(.05,0,1.5),(.25,0,1.68)],[.14,.09,.07],10); [ball('leaf6',(x,y,.12),.3,10,.35) for x,y in ((-1.0,-.35),(.95,-.4),(-.85,.45))]; tube('leaf6',[(-.9,-.3,.1),(-.6,-.85,.2),(0,-1.0,.1),(.5,-.95,.25),(.95,-.4,.1)],.05,6); push(.0,-1.02,.75); disc2('blue',.26,.05); pop(); text('1',.0,-1.05,.62,.4,'line',.01); push(.0,-1.0,.5); add('blue',[(-.12,0,.05),(-.2,0,-.35),(-.04,0,-.25),(.04,0,-.25),(.2,0,-.35),(.12,0,.05)],[(0,1,2),(3,4,5),(0,2,3,5)]); pop()
PAINT['leaf6']=lambda: paint('leaf6','#4ea64a','#a2dc62','#1f6a4a',.75,.2,.08,2)
def planet():
    cyl('stone',(0,0,0),.6,.18,26); tube('brass',[(0,0,.15),(0,0,1.0)],.07,8); saturn((0,0,1.65),.68); ball('bone5',(1.15,-.4,2.35),.17,14); star3up(-1.1,-.1,2.5,.17)
PAINT['bone5']=lambda: paint('bone5','#dcd8ea','#ffffff','#8580a8',.7,.2)
def storm():
    """the storm: a cloud, lightning, rain and an umbrella"""
    for x,y,z,r in ((-.6,0,2.2,.42),(0,0,2.4,.55),(.6,0,2.2,.44),(.1,-.2,2.1,.42),(-.3,-.15,2.08,.36)): ball('grey5',(x,y,z),r,18,.85)
    V=[(.35,2.0),(.05,1.35),(.3,1.35),(.1,.75),(.75,1.55),(.48,1.55),(.7,2.0)]; V=V if area(V)>0 else V[::-1]; n=7; add('starl',[(x,-.36,z) for x,z in V]+[(x,-.24,z) for x,z in V],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)]); [tube('blue',[(x,-.3,z),(x-.06,-.3,z-.22)],.03,6) for x,z in ((-.75,1.7),(-.45,1.55),(-.15,1.72),(-.6,1.3),(-.25,1.2),(.95,1.6))]
    for i in range(8): lathe(['red','page5'][i%2],(-.45,-.35,.35),[(0,.62),(.42,.45),(.66,.05),(.62,.05),(.4,.38),(0,.55)],3,TAU*i/8,TAU*(i+1)/8)
    tube('woodz',[(-.45,-.35,.0),(-.45,-.35,1.02)],.035,8)
def pig():
    """the guinea pig of the class"""
    rslab('wood',-1.1,-.65,1.1,.65,0,.32,.08); rslab('straw',-1.0,-.55,1.0,.55,.28,.38,.08); [tube('grey5',[(x,y,.3),(x,y,1.35)],.022,5) for x in [-1.0+.25*i for i in range(9)] for y in (.55,)]; [tube('grey5',[(x,y,.3),(x,y,1.35)],.022,5) for y in [-.55+.22*i for i in range(6)] for x in (-1.0,1.0)]; tube('grey5',[(-1.0,-.55,1.35),(-1.0,.55,1.35),(1.0,.55,1.35),(1.0,-.55,1.35)],.035,6)
    ball('cream',(.0,-.05,.68),.36,18,.85); ball('brown5',(.28,-.05,.66),.33,18,.86); ball('white',(-.3,-.08,.70),.29,18,.9); ball('brown5',(-.36,.05,.80),.19,12,.8); [ball('brown5',(-.22,y,.96),.1,10,.7) for y in (-.22,.14)]; ball('pink',(-.585,-.12,.68),.05,8); ball('ink',(-.45,-.31,.78),.045,8); lathe('blue',(.75,-.3,.36),[(0,0),(.2,0),(.24,.16),(.18,.14),(0,.08)],16); lathe('leaf6',(-.75,-.35,.36),[(0,0),(.16,.05),(.12,.2),(0,.24)],8)
PAINT['straw']=lambda: paint('straw','#eec867','#fff0a8','#a8783a',.85,.1,.12,4); PAINT['brown5']=lambda: paint('brown5','#a8683e','#d99a64','#5a3030',.7,.2)
def viking():
    """a ship of the Vikings"""
    n=14; f=lambda t: (1.5*(2*t-1),.42*math.sin(PI*t)**.7,.45+.75*abs(2*t-1)**2.6); V=[]
    for i in range(n+1):
        x,w,z=f(i/n); V+=[(x,-w,z),(x,-w*.75,z*.45+.02),(x,0,max(.02,z-.62)),(x,w*.75,z*.45+.02),(x,w,z)]
    add('wood',V,[(i*5+j,i*5+j+1,(i+1)*5+j+1,(i+1)*5+j) for i in range(n) for j in range(4)][::1]+[((i+1)*5+j,(i+1)*5+j+1,i*5+j+1,i*5+j) for i in range(n) for j in range(4)]); [tube('woodz',[(f(i/n)[0],sg*f(i/n)[1],f(i/n)[2]) for i in range(n+1)],.045,8) for sg in (-1,1)]; tube('woodz',[(-1.5,0,1.1),(-1.72,0,1.55),(-1.6,0,1.95),(-1.85,0,2.05)],[.09,.08,.09,.04],10); tube('woodz',[(1.5,0,1.1),(1.68,0,1.5),(1.5,0,1.75)],[.09,.06,.03],10)
    for i in range(5): push(-.75+.38*i,-.44+.02*abs(i-2),.55+.05*abs(i-2)); disc2(['red','yellow','blue'][i%3],.18,.05); push(0,-.03,0); disc2('brass',.06,.05); pop(); pop()
    tube('woodz',[(0,0,.1),(0,0,2.75)],.06,8); tube('woodz',[(-.95,-.05,2.5),(.95,-.05,2.5)],.05,8); m=6
    for i in range(m): x0,x1=-.9+1.8*i/m,-.9+1.8*(i+1)/m; k=6; W=[(x,-.08-.24*math.sin(PI*j/k),2.48-1.45*j/k) for x in (x0,x1) for j in range(k+1)]; Fq=[(j,j+1,k+1+j+1,k+1+j) for j in range(k)]; add(['red','page5'][i%2],W,Fq+[q[::-1] for q in Fq])
    [ball('foam',(-1.3+.33*i,-.55+.08*math.sin(i*2),.06),.2,10,.45) for i in range(9)]
def podium():
    """the race: first, second and third"""
    for x,h,m,t in ((-.8,.65,'blue','2'),(0,1.0,'red','1'),(.8,.42,'mint','3')): rslab(m,x-.39,-.4,x+.39,.4,0,h,.06); text(t,x,-.41,h-.42 if h>.5 else .06,.44,'line',.015)
    push(0,0,1.0,0,.62); lathe('gold',(0,0,0),[(0,0),(.40,0),(.40,.10),(.26,.16),(.10,.30),(.09,.52),(.20,.62),(.50,.86),(.60,1.20),(.62,1.52),(.54,1.52),(.50,1.2),(.36,.92),(0,.86)],30); [tube('gold',[(sg*x,0,z) for x,z in ((.58,1.41),(.86,1.37),(.92,1.13),(.74,.89),(.46,.83))],.065,8) for sg in (-1,1)]; pop()
    [ball(['red','yellow','blue','mint','pink'][i%5],(1.2*math.cos(i*2.4),-.1+.3*math.sin(i),1.4+.12*(i%6)),.055,6) for i in range(16)]
SHEET={'million':(2.4,1.8,1.9,.7,-.2,million),'minus':(3.0,1.2,3.0,.9,0,minus),'juice':(2.5,1.6,1.9,.7,-.2,juice),'battery':(2.6,1.2,2.2,.7,-.3,battery),'kitchen':(2.0,1.1,1.8,.7,-.3,kitchen),'boat':(2.7,1.7,2.7,.7,-.2,boat),'protractor':(2.4,1.7,1.7,.6,-.2,protractor),'treasure':(2.1,1.8,1.4,1.0,-.15,treasure),'wheel':(2.7,1.3,2.7,.6,-.2,wheel),'scale':(2.8,1.8,2.7,.9,-.2,lambda: g7.scale(0,0,1.25,0)),
 'wolf':(2.6,1.4,2.8,.8,0,wolf),'pumpkin':(2.0,1.5,1.9,1.0,0,pumpkin),'planet':(2.7,1.6,2.5,.6,0,planet),'storm':(2.6,1.3,2.6,.7,0,storm),'pig':(2.0,1.4,1.5,.8,-.2,pig),'viking':(2.7,1.9,2.6,.8,-.15,viking),'podium':(2.3,1.5,2.0,.7,-.15,podium),'tent':(2.6,2.4,2.5,1.4,.25,lambda: __import__('landmarks').lm_tent())}
CAM=dict(scale=13.6,cz=1.0); SPIN=0
def outside(Y):
    O=circ(0,.2,5.1,16); O=[(x*(1+.03*math.sin(i*2.1)),y*.86) for i,(x,y) in enumerate(O)]; G=land(O,5,5.0); push(-.3,.9,0,0,1.0); house(); pop()
    slabs(-1.05,-3.7,.45,-2.35,3,2,.1,3); Y.landing(-.3,-3.95); push(3.35,-1.95,.1); orrery(.82); pop(); a=smooth([(-4.2,-1.6),(-3.1,-2.6),(-2.0,-2.75),(-1.75,-2.1),(-2.9,-1.25),(-3.9,-.8)],2); tpool(a,seed=2); push(-2.75,-1.95,.14); swim(); pop(); Y.spill((-3.75,-2.2),(-2.8,-2.95))
    for x,y,s,k,q in ((-4.15,2.1,1.0,1,.3),(4.25,1.6,.95,0,.5),(3.3,3.0,.85,1,.2),(-3.0,3.5,.8,2,0),(1.55,-3.35,.55,3,0),(-4.65,.2,.6,3,0),(4.75,-.3,.55,2,0)): Y.tree(x,y,.08,s,k,q)
    for i,(x,y,s,k) in enumerate(((-1.6,-3.3,.7,0),(2.2,-3.1,.7,1),(4.3,-2.4,.7,2),(2.4,3.6,.8,0),(-4.3,1.0,.6,1),(1.95,-2.6,.55,3))): Y.bush(x,y,.1,s,k,i)
    S=smooth(O,3)
    for x,z,r in ((-2.0,-2.2,.4),(-1.0,-1.7,.3),(1.6,-2.2,.45),(3.0,-1.6,.3),(.3,-3.1,.4)): crater((x,min(q[1] for q in S if abs(q[0]-x)<.4)+(.15 if z>-2 else .55 if z>-3 else 1.3),z),r,(.12*x,-1,.25))
    Y.meadow(G,[circ(-.3,1.3,3.4),rect(-1.4,-4,1.0,-2),offset(a,.35),circ(3.35,-1.95,1.5)],BLOOMS,60,24)
