"""Things that stand on the ground: landmarks for the lessons (each at its own origin, about two units big), the gate, trees and bushes."""
import os, math, random
from toon import *
import kit, toon, g7
# ---- landmarks: each at its own origin, about 2 units big ----
def lm_abacus():
    for x in (-1.1,1.1): rslab('wood',x-.14,-.3,x+.14,.3,0,2.3,.08)
    rslab('wood',-1.35,-.36,1.35,.36,0,.24,.1); rslab('wood',-1.3,-.2,1.3,.2,2.2,2.45,.1)
    for r,(z,c,n,o) in enumerate(((.62,'red',5,-.85),(1.08,'yellow',4,.1),(1.54,'blue',5,-.6),(1.96,'mint',3,.3))): tube('ink',[(-1.1,0,z),(1.1,0,z)],.035,6); [ball(c,(o+.27*i,0,z),.19,14,.95) for i in range(n)]
def lm_scale(): g7.scale(0,0,1.25,0)
def lm_shapes():
    box('orange',(-.55,.1,.45),(.9,.9,.9),.35); prism('blue',[(.35+.0,-.35),(1.45,-.35),(1.45,.45),(.35,.45)],0,.12); lathe('blue',(.9,.05,.0),[(0,0),(.62,0),(.0,1.5)],4,PI/4,PI/4+TAU); ball('red',(-.25,-.75,.33),.33,18); cyl('mint',(-.6,.1,.9),.36,.8,28)
    for a,b in (((1.5,.7,0),(1.15,.75,2.3)),((.8,.8,0),(1.15,.75,2.3))): beam('brass',a,b,.12)
    ball('brass',(1.15,.75,2.36),.15,12)
def lm_percent(): rslab('stone',-1.0,-.4,1.0,.4,0,.3,.15); text('%',0,.12,.42,2.3,'mint',.2)
def lm_stats():
    rslab('stone',-1.2,-.45,1.2,.45,0,.2,.12); [rslab(c,-1.0+.5*i,-.25,-.62+.5*i,.25,.2,.2+h,.08) for i,(h,c) in enumerate(((.6,'blue'),(1.1,'mint'),(1.6,'yellow'),(2.1,'red')))]
def die(x,y,z,s,rz,m='white'):
    push(x,y,z,rz); box(m,(0,0,s/2),(s,s,s)); [ball('ink',(dx*s,-s/2,s/2+dz*s),s*.09,8) for dx,dz in ((-.25,-.25),(.25,.25),(0,0),(-.25,.25),(.25,-.25))]; [ball('ink',(dx*s,dy*s,s),s*.09,8) for dx,dy in ((-.22,-.22),(.22,.22),(0,0))]; [ball('ink',(s/2,dy*s,s/2+dz*s),s*.09,8) for dy,dz in ((-.2,.2),(.2,-.2))]; pop()
def lm_book():
    rslab('wood',-.5,-.3,.5,.3,0,.5,.1)
    for sg in (-1,1):
        P=[(sg*(1.35*i/8),.0,.62+.28*math.sin(PI*.9*i/8)**.8+.10*i/8) for i in range(9)]; Pb=[(x,z) for x,_,z in P]
        V=[(x,y,z) for x,z in Pb for y in (-.95,.95)]+[(x,y,z-.2) for x,z in Pb for y in (-.95,.95)]; n=18; F=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(8)]+[(n+2*i,n+2*i+1,n+2*i+3,n+2*i+2) for i in range(8)]+[(2*i,n+2*i,n+2*i+2,2*i+2) for i in range(8)]+[(2*i+1,2*i+3,n+2*i+3,n+2*i+1) for i in range(8)]+[(16,17,n+17,n+16)]
        if sg<0: F=[f[::-1] for f in F]
        add('cream',V,F); box('red',(sg*.72,0,.55),(1.5,2.05,.1),0,Matrix.Rotation(-sg*.10,3,'Y'))
        for l in range(5): x0,x1=.2*sg,(1.1 if l%2 else .9)*sg; add('ink',[(x0,.65-.3*l,.96),(x1,.65-.3*l,1.0),(x1,.57-.3*l,1.0),(x0,.57-.3*l,.96)],[(0,1,2,3) if sg<0 else (3,2,1,0)])
def lm_goal():
    for x in (-1.2,1.2): tube('white',[(x,0,0),(x,0,1.5)],.09,10); tube('white',[(x,0,1.5),(x,.9,0)],.06,8)
    tube('white',[(-1.2,0,1.5),(1.2,0,1.5)],.09,10)
    for i in range(9): x=-1.2+.3*i; tube('line',[(x,.02,1.48),(x,.9,.02)],.012,4)
    for i in range(5): t=i/5; tube('line',[(-1.2,.9*t,1.5*(1-t)),(1.2,.9*t,1.5*(1-t))],.012,4)
    ball('white',(.7,-.75,.32),.32,20); [ball('ink',(.7+.27*math.cos(a)*math.cos(e),-.75-.27*math.sin(a)*math.cos(e),.32+.27*math.sin(e)),.09,8) for a,e in ((.5,.1),(1.6,.35),(2.6,-.1),(1.2,-.6),(1.9,1.0))]
def lm_tent():
    A,B=(-1.0,-.6),(1.0,.9); V=[(-1.1,-.8,0),(1.1,-.8,0),(0,-.8,1.7),(-1.1,1.0,0),(1.1,1.0,0),(0,1.0,1.7)]; add('orange',V,[(0,2,5,3),(1,4,5,2),(3,5,4)]); add('warm',[(-1.0,-.7,0.02),(1.0,-.7,.02),(0,-.7,1.55)],[(0,1,2)]); add('orange',[(-1.1,-.8,0),(-.35,-.95,0),(0,-.8,1.7)],[(0,1,2)]); add('orange',[(1.1,-.8,0),(0,-.8,1.7),(.35,-.95,0)],[(0,1,2)]); tube('woodz',[(0,-.85,0),(0,-.85,1.8)],.05,8); tube('woodz',[(0,-.8,1.72),(0,1.05,1.72)],.05,8)
    x,y=1.5,-1.2; [box('bark',(x,y,.1),(.8,.18,.18),a) for a in (0,1.05,2.1)]; lathe('warm',(x,y,.15),[(.24,0),(.2,.25),(0,.7)],10); lathe('lamp',(x,y,.15),[(.14,0),(.1,.18),(0,.42)],8); [ball('stone',(x+.55*math.cos(a),y+.55*math.sin(a),.07),.13,8,.8) for a in [TAU*i/9 for i in range(9)]]; glowlight(x,y-.2,.6,12)
def lm_stage():
    rslab('deck',-1.6,-.9,1.6,.7,0,.4,.1); rslab('lilac',-1.6,.45,1.6,.7,.4,2.3,.1); [rslab('woodz',x-.12,-.05,x+.12,.6,.4,2.4,.06) for x in (-1.55,1.55)]; rslab('yellow',-1.8,.1,1.8,.65,2.25,2.6,.1)
    for sg in (-1,1): [tube('red',[(sg*(1.35-.16*i),.3,.42),(sg*(1.38-.13*i),.3,1.4),(sg*(1.45-.15*i),.3,2.25)],.13,8) for i in range(4)]
    for i in range(7): ball('lamp',(-1.5+.5*i,.05,2.43),.09,8)
    tube('ink',[(0,-.2,.4),(0,-.2,1.3)],.035,6); ball('ink',(0,-.2,1.38),.12,10)
def lm_bun():
    rslab('wood',-.9,-.45,.9,.45,0,.75,.1); [tube('woodz',[(x,.35,.7),(x,.35,2.0)],.05,8) for x in (-.8,.8)]
    for i in range(6): add(['pink','white'][i%2],[(-1.05+.35*i,.5,2.25),(-.70+.35*i,.5,2.25),(-.70+.35*i,-.6,1.8),(-1.05+.35*i,-.6,1.8),(-1.05+.35*i,.5,2.35),(-.70+.35*i,.5,2.35),(-.70+.35*i,-.65,1.88),(-1.05+.35*i,-.65,1.88)],FB)
    for x in (-.5,.05,.6): tube('cream',[(x+(.20-.028*i)*math.cos(i*.9),-.1+(.2-.028*i)*math.sin(i*.9),.82+.02*i) for i in range(7)],.075,8)
def lm_atom():
    cyl('stone',(0,0,0),.6,.2,24); tube('metal',[(0,0,.2),(0,0,.9)],.08,8); c=(0,0,1.55); [ball(m,(c[0]+dx,c[1]+dy,c[2]+dz),.26,16) for dx,dy,dz,m in ((-.14,0,.08,'red'),(.15,-.05,.1,'blue'),(0,-.12,-.14,'red'),(.02,.14,.0,'blue'))]
    for i,(ax,m) in enumerate(((0,'yellow'),(PI/3,'mint'),(-PI/3,'pink'))): P=[(1.05*math.cos(TAU*k/40),.34*math.sin(TAU*k/40)) for k in range(40)]; Q=[(c[0]+a*math.cos(ax)-b*math.sin(ax)*.9,c[1]-b*.55,c[2]+a*math.sin(ax)+b*math.cos(ax)) for a,b in P]; tube('white',Q,.035,6,True); ball(m,Q[7+i*11],.14,12)
def lm_thermo():
    cyl('stone',(0,0,0),.75,.2,24); ball('red',(0,0,.62),.5,20); tube('flask',[(0,0,.7),(0,0,2.7)],.24,20); tube('red',[(0,0,.7),(0,0,1.95)],.13,14); tube('white',[(0,.1,.7),(0,.1,2.75)],.33,20); ball('white',(0,.1,2.75),.33,16); [box('ink',(.2,-.24,1.2+.25*i),(.18 if i%2 else .28,.04,.05)) for i in range(6)]
    tube('red',[(0,-.26,.9),(0,-.26,1.95)],.11,12)
def lm_pend():
    for sg in (-1,1): tube('wood',[(sg*1.0,-.5,0),(sg*.85,0,2.4)],.1,8); tube('wood',[(sg*1.0,.5,0),(sg*.85,0,2.4)],.1,8)
    tube('wood',[(-1.0,0,2.4),(1.0,0,2.4)],.11,10); a=.45; tube('ink',[(0,0,2.4),(1.65*math.sin(a),0,2.4-1.65*math.cos(a))],.03,6); ball('brass',(1.75*math.sin(a),0,2.4-1.75*math.cos(a)),.32,18)
def lm_lever():
    lathe('blue',(0,0,0),[(0,0),(.55,0),(0,.85)],4,PI/4,PI/4+TAU); beam('wood',(-1.6,0,1.12),(1.6,0,.55),.5,.14); rslab('red',-1.6,-.3,-.95,.3,1.14,1.74,.08); box('ink',(1.2,0,.98),(.8,.6,.55)); text('kg',1.2,-.32,.82,.4,'line',.01)
def lm_balloon():
    P=[(1.05*math.sin(PI*i/16)*(1 if i<9 else 1-.02*(i-8)),-1.15*math.cos(PI*i/16)) for i in range(17)]; c=(0,0,3.0)
    for s in range(12): lathe(['red','yellow'][s%2],c,[(max(.12,r) if i==0 else r,z) for i,(r,z) in enumerate(P)],4,TAU*s/12,TAU*(s+1)/12)
    rslab('wood',-.36,-.36,.36,.36,.9,1.4,.1); [tube('ink',[(.3*sx,.3*sy,1.4),(.55*sx,.55*sy,2.15)],.02,5) for sx in (-1,1) for sy in (-1,1)]; tube('ink',[(.3,-.3,1.0),(1.1,-.7,.05)],.02,5); cyl('stone',(1.1,-.7,0),.15,.15,10)
def lm_tank():
    rslab('stone',-1.3,-.8,1.3,.8,0,.25,.12); box('flask',(0,0,.95),(2.4,1.4,1.4)); box('water',(0,0,.75),(2.3,1.3,1.0)); [box('metal',(sx*1.2,sy*.7,.95),(.09,.09,1.45)) for sx in (-1,1) for sy in (-1,1)]; add('red',[(-.6,-.25,1.2),(.6,-.25,1.2),(.6,.25,1.2),(-.6,.25,1.2),(-.8,-.38,1.6),(.8,-.38,1.6),(.8,.38,1.6),(-.8,.38,1.6)],FB); tube('woodz',[(0,0,1.5),(0,0,2.7)],.05,8); add('white',[(.06,0,1.75),(.95,0,1.75),(.06,0,2.65),(.06,.05,1.75),(.95,.05,1.75),(.06,.05,2.65)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)])
def gate(name='Åk 7'):
    for x in (-1.9,1.9): rslab('stone',x-.55,-.5,x+.55,.5,0,.5,.12); rslab('white',x-.36,-.36,x+.36,.36,.5,2.7,.1); rslab('roof',x-.46,-.46,x+.46,.46,2.55,2.8,.1)
    A=[(2.0*math.cos(PI*i/20),0,2.75+1.15*math.sin(PI*i/20)) for i in range(21)]; tube('white',A,.3,14); tube('roof',[(x*1.0,-.27,z+.02) for x,_,z in A],.10,8); cyl('white',(0,.0,3.0),.0,.0,4); rslab('roof',-1.25,-.55,1.25,-.36,3.15,4.25,.05); text(name,0,-.74,3.42,.95,'yellow',.1,bev=.02); [lantern(x,-.9,1.0,.05) for x in (-1.9,1.9)]
def booth():
    rslab('red',-.55,-.55,.55,.55,0,.22,.08); [box('red',(sx*.45,sy*.45,1.25),(.18,.18,2.1)) for sx in (-1,1) for sy in (-1,1)]; [box('red',(0,-.45,z),(.8,.1,.08)) for z in (.75,1.2,1.65)]; [box('red',(.45,0,z),(.1,.8,.08)) for z in (.75,1.2,1.65)]; box('warm',(0,.1,1.2),(.7,.6,1.7)); rslab('red',-.62,-.62,.62,.62,2.2,2.5,.1); ball('red',(0,0,2.45),.52,18,.45); slab('white',-.42,-.635,.42,-.6,2.26,2.44)
G=None      # the module of the island that is drawn (set by inside.py)
def mine(G,n,d=None):
    """what the island's own module says about n. What it only got from the shared kit (its tree, its wall) does not count"""
    v=vars(G).get(n,d) if G else d; return d if callable(v) and getattr(v,'__module__',None) in ('kit','toon','landmarks') and v is not d else v
PROTO={}
def grown(kind,k,fn,x,y,z,s,rz):
    """a plant is made once and then set out in many places"""
    if (kind,k) not in PROTO:
        before=set(bpy.context.collection.objects); old=kit.XF[:]; kit.XF[:]=[Matrix.Identity(4)]; save=dict(kit.BUF); kit.BUF.clear(); fn(k)
        for m,(V,F,_) in kit.BUF.items(): mesh(m,m,np.concatenate(V).tolist(),F,0 if m=='bark' or m in toon.SOFT else .045,3,sharp=None if m=='bark' else 38)
        kit.BUF.clear(); kit.BUF.update(save); kit.XF[:]=old; PROTO[kind,k]=[o.copy() for o in bpy.context.collection.objects if o not in before]
        for o in [o for o in bpy.context.collection.objects if o not in before]: bpy.data.objects.remove(o)
    for p in PROTO[kind,k]: o=p.copy(); bpy.context.collection.objects.link(o); o.matrix_world=kit.XF[-1]@Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(s,4)
def tree(k): ttree(0,0,2.6,.95,['leaf','leaf2','leaf','leaf2'][k],k*7+3,0)
def bush(k): tbush(0,0,.5,['leaf','leaf2'][k%2],k+40,0)
def treeat(x,y,z,s,k,rz): grown('tree',k,mine(G,'tree',tree),x,y,z,s,rz)
def bushat(x,y,z,s,k,rz): grown('bush',k,mine(G,'bush',bush),x,y,z,s,rz)
