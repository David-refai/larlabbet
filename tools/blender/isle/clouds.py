"""The clouds round the islands: made of mist that the light goes through, not of a surface. Dense and bright in the middle, thinner towards the edges, each one its own white.
usage: python3 clouds.py <app/public/body>"""
import sys, os
import numpy as np
from PIL import Image
from scipy.ndimage import zoom, map_coordinates
W,H,D=720,360,150; SX,SY=2.0,1.0; PX=W/(2*SX)      # the box: x -2..2, y -1..1 (up), z towards the viewer
SUN=np.array([-.42,.62,.70]); SUN/=np.linalg.norm(SUN)
def noise(rng,cell,shape):
    """soft noise, cell = size of its lumps in px"""
    g=rng.random([int(np.ceil(n/cell))+3 for n in shape]).astype('f4'); idx=np.meshgrid(*[np.arange(n,dtype='f4')/cell+1 for n in shape],indexing='ij',sparse=True)
    return zoom(g,cell,order=2,mode='nearest',grid_mode=True)[tuple(slice(int(cell),int(cell)+n) for n in shape)]
def cloud(seed,puffs,edge,rough,thick,light,shade,lumps=5):
    """puffs: balls (x,y,z,r). edge: how wide the thin part is; rough: how torn the outline is; thick: how dense the middle is"""
    rng=np.random.default_rng(seed); q=2; w,h,d=W//q,H//q,D//q; x=((np.arange(w)+.5)*q/PX-SX).astype('f4')[None,:,None]; y=(SY-(np.arange(h)+.5)*q/PX).astype('f4')[:,None,None]; z=((np.arange(d)+.5)*q/PX-D/PX/2).astype('f4')[None,None,:]
    f=np.full((h,w,d),0,'f4')
    for a,b,c,r in list(puffs): puffs=puffs+[(a+r*.62*np.cos(t),b+r*.62*np.sin(t),c+r*k,r*g) for t,k,g in zip(rng.uniform(-.2,3.3,lumps),rng.uniform(.05,.6,lumps),rng.uniform(.34,.52,lumps))]      # smaller lumps on top and in front
    for a,b,c,r in puffs: f+=np.exp(-4.2*((x-a)**2+(y-b)**2*1.12+(z-c)**2)/r**2)      # the balls melt together
    f=np.log(f+1e-6)/4.2+1; n=sum(noise(rng,c,(h,w,d))*k for c,k in ((26,.5),(13,.28),(6,.15),(3,.07)))-.5
    f+=rough*n*2; f-=np.clip((-.42-y)/.25,0,2)*.9      # flat underneath
    rho=np.clip(f/edge,0,1)**1.6*thick; near=np.minimum(np.minimum(1.9-abs(x),.95-abs(y))*7,1).clip(0); rho*=near
    s=.055; tau=np.zeros_like(rho); gy,gx,gz=np.meshgrid(np.arange(h,dtype='f4'),np.arange(w,dtype='f4'),np.arange(d,dtype='f4'),indexing='ij')
    for i in range(1,13): k=s*i*PX/q; tau+=map_coordinates(rho,[gy-SUN[1]*k,gx+SUN[0]*k,gz+SUN[2]*k],order=1,mode='constant')*s
    lit=.72*np.exp(-tau*1.15)+.28*np.exp(-tau*.28); dz=q/PX; a=1-np.exp(-rho*dz); t=np.cumprod((1-a)[:,:,::-1],2); t=np.concatenate([np.ones((h,w,1),'f4'),t[:,:,:-1]],2); m=t*a[:,:,::-1]
    A=m.sum(2); L=(m*lit[:,:,::-1]).sum(2)/np.maximum(A,1e-4); L=np.clip((L-.10)/.58,0,1)**.75
    rgb=np.array(shade)[None,None]*(1-L[...,None])+np.array(light)[None,None]*L[...,None]; im=np.dstack([rgb,A*255]).clip(0,255).astype('uint8')
    im=Image.fromarray(im,'RGBA').resize((W,H),Image.LANCZOS); b=im.getchannel('A').point(lambda v:255 if v>3 else 0).getbbox(); return im.crop(b)
WHITE,WARM,PALE=(255,255,255),(255,251,244),(246,250,255); BLUE,LILAC,HAZE=(158,190,238),(186,190,236),(196,220,250)
CLOUDS=dict(      # two that are full with thin edges, one torn, two that are only a veil
 a=(3,[(-.95,-.18,0,.50),(-.35,.08,0,.70),(.38,.0,0,.60),(.98,-.2,.0,.44)],.55,.42,15,WHITE,BLUE,6),
 b=(8,[(-.7,-.22,0,.46),(-.1,.0,0,.58),(.55,.12,.0,.64),(1.05,-.18,0,.40)],.75,.55,10,WARM,LILAC,5),
 c=(21,[(-1.15,-.2,0,.36),(-.55,-.1,0,.5),(.15,-.02,0,.5),(.8,-.16,0,.48),(1.3,-.26,0,.3)],1.0,.85,6,WHITE,HAZE,3),
 d=(12,[(-1.25,-.2,0,.34),(-.85,-.1,0,.44),(-.4,.0,0,.46),(.05,-.06,0,.5),(.5,-.1,0,.48),(.95,-.04,0,.42),(1.35,-.14,0,.32)],1.35,.8,2.6,PALE,HAZE,1),
 e=(33,[(-1.0,.06,0,.32),(-.6,-.02,0,.42),(-.1,-.12,0,.46),(.4,-.1,0,.44),(.85,-.2,0,.36)],1.3,.9,3.2,WHITE,HAZE,2))
if __name__=='__main__':
    os.makedirs(f'{sys.argv[1]}/isle',exist_ok=True)
    for n,c in CLOUDS.items(): im=cloud(*c); p=f'{sys.argv[1]}/isle/cloud-{n}.webp'; im.save(p,'WEBP',quality=80,method=5); print(n,im.size,os.path.getsize(p)//1024,'KB')
