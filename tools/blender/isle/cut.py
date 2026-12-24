"""From the pictures inside.py has drawn to the pictures of the page: cut to size, the upper edge of each piece faded out over the next one, saved as webp;
the measures go to app/src/ui/horisont/isle/pieces.json. usage: python3 cut.py <grade> <rendered> <app/public/body> <pieces.json>
Everything of a grade lies in body/isle<grade>, except what island 7 shares with the others (body/isle)."""
import sys, os, json, glob
import numpy as np
from PIL import Image, ImageChops
GR,SRC,BODY,OUT=sys.argv[1:5]; SN,CS=.6156614753,.7880107536; FADE=.55*SN; PPU=96
SETS={'w':dict(X=[-4.05,-1.35,1.35,4.05],TX=5.95,HW=7.45,CW=8.5,DY=3.0),'n':dict(X=[-2.9,0,2.9],TX=4.4,HW=5.5,CW=6.1,DY=3.25)}
OWN={'gate','abacus','scale','shapes','percent','stats','dice','book','goal','tent','stage','bun','atom','thermo','pend','lever','balloon','tank'}   # what belongs to grade 7; the rest is shared by all islands
os.makedirs(f'{BODY}/isle',exist_ok=True); os.makedirs(f'{BODY}/isle{GR}',exist_ok=True); data=json.load(open(OUT)) if os.path.exists(OUT) else dict(kits={},isles={}); I=data['isles'].setdefault(GR,dict(w={},n={},sprites={}))
r=lambda v: round(v,3)
def save(im,name,own,q=82): im.save(f"{BODY}/{'isle'+GR if own else 'isle'}/{name}.webp",'WEBP',quality=q,method=4)
for k,s in SETS.items():
    P={}
    for f in sorted(glob.glob(f'{SRC}/{k}-*.json')):
        n=os.path.basename(f)[2:-5]; j=json.load(open(f)); im=Image.open(f[:-5]+'.png').convert('RGBA'); lo,hi=j['lo'],j['hi']; dz=j.get('dz',0)*CS
        if not n.startswith(('back','top')):
            m=Image.new('L',im.size,255); m.paste(Image.linear_gradient('L').resize((im.width,int(FADE*PPU))),(0,0)); im.putalpha(ImageChops.multiply(im.getchannel('A'),m))
        bb=im.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox(); im=im.crop((0,bb[1],im.width,im.height if lo>-2.5 else bb[3])); lo=hi-(bb[3] if lo<=-2.5 else round((hi-lo)*PPU))/PPU; hi-=bb[1]/PPU
        own=GR!='7' or n.startswith(('top','gate')); save(im,f'{k}-{n}',own); d=dict(lo=r(lo),hi=r(hi))
        if 'row' in j: d.update(row=r(j['row']*SN+dz),out=r(j['out']*SN+dz),up=r(dz),fall=j['fall'],pond=j['pond'],pool=j['pool'],ramp=[[r(x),r(y*SN+z*CS)] for x,y,z in j['ramp']])
        elif 'out' in j: d.update(out=r(j['out']*SN),road=[[r(x),r(y*SN)] for x,y,_ in j['road']],english=[j['english'][0],r(j['english'][1]*SN)],gate=[0,r(j['gate'][1]*SN)])
        if own: d['own']=1
        P[n]=d
    I[k].update(P); data['kits'][k]={q:s[q] for q in ('X','TX','HW','CW','DY')}
for sheet in ('sprites','stations'):      # stations lie in a sheet of their own, without shadows: the page puts a light under them instead
    if not os.path.exists(f'{SRC}/{sheet}.png'): continue
    im=Image.open(f'{SRC}/{sheet}.png').convert('RGBA')
    for n,j in json.load(open(f'{SRC}/{sheet}.json')).items():
        c=im.crop(j['box']); a=np.array(c.getchannel('A')).astype(float); h,w=a.shape; e=np.minimum(np.minimum(np.arange(w),np.arange(w)[::-1])[None,:],np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]); a=np.clip((a-5)*255/250,0,255)*np.clip(e/14,0,1); c.putalpha(Image.fromarray(a.astype('uint8'))); bb=c.getchannel('A').point(lambda v:255 if v>3 else 0).getbbox()
        if not bb: print('empty:',n); continue
        c=c.crop(bb); ox,oy=j['at'][0]-j['box'][0]-bb[0],j['at'][1]-j['box'][1]-bb[1]; save(c,n,GR!='7' or n in OWN); I['sprites'][n]=[r(ox/PPU),r(oy/PPU),r(c.width/PPU),r(c.height/PPU)]+([1] if GR=='7' and n in OWN else [])
if os.path.exists(f'{SRC}/out.png'): save(Image.open(f'{SRC}/out.png').convert('RGBA'),'out',1)      # the island from outside
# how much of a picture is the thing itself, without its shadow: from its foot, metres [to the left, up, to the right, down]. The page keeps names and signs off it (settle.ts)
I['solid']={}
for n,q in I['sprites'].items():
    f=f"{BODY}/isle{GR if GR!='7' or len(q)>4 else ''}/{n}.webp"
    if not os.path.exists(f): continue
    a=np.array(Image.open(f).convert('RGBA').getchannel('A'))>200; X,Y=np.where(a.sum(0)>2)[0],np.where(a.sum(1)>2)[0]
    if len(X) and len(Y): h,w=a.shape; I['solid'][n]=[r(X[0]/w*q[2]-q[0]),r(q[1]-Y[0]/h*q[3]),r((X[-1]+1)/w*q[2]-q[0]),r(q[1]-(Y[-1]+1)/h*q[3])]
json.dump(data,open(OUT,'w'),separators=(',',':')); print(round(sum(os.path.getsize(f) for d in ('isle','isle'+GR) for f in glob.glob(f'{BODY}/{d}/*.webp'))/1024),'KB')
