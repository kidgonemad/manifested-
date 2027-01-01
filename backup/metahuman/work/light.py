# splits the photo light (RGBE equirect) into one key lamp and a 9 term SH rest
import numpy as np,json
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';b=np.fromfile(S+'lane/skin/out/light_front.bin','u1').reshape(256,512,4).astype(float)
L=b[...,:3]*np.where(b[...,3:]>0,2.**(b[...,3:]-136),0);H,W=L.shape[:2]
th=(np.arange(H)+.5)/H*np.pi;ph=(np.arange(W)+.5)/W*2*np.pi;dw=(np.pi/H)*(2*np.pi/W)*np.sin(th)[:,None]
avg=(L*dw[...,None]).sum((0,1));L*=avg@[.2126,.7152,.0722]/avg;lum=L@[.2126,.7152,.0722];print('color balance',avg/avg[1]);print('range',lum.min().round(3),np.median(lum).round(3),lum.max().round(3),'mean',(lum*dw).sum()/4/np.pi)
from PIL import Image;Image.fromarray((np.clip(L/np.percentile(lum,99.5),0,1)**(1/2.2)*255).astype('u1')).save(S+'lane/meta/light_map.png')
np.save(S+'lane/meta/light_lin.npy',L.astype('f4'))
for q in (90,97,99,99.7):
    m=lum>=np.percentile(lum,q);e=(lum*dw)[m].sum()/(lum*dw).sum();y,x=np.nonzero(m);print(q,'share',round(e,3),'row',y.mean().round(),'col',x.mean().round(),x.min(),x.max())
# directions as in the engine of character 1: u=.5+atan2(x,-z)/2pi, v=acos(y)/pi
u=(np.arange(W)+.5)/W;az=(u-.5)*2*np.pi;D=np.stack([np.sin(th)[:,None]*np.sin(az)[None],np.repeat(np.cos(th)[:,None],W,1),-np.sin(th)[:,None]*np.cos(az)[None]],-1)
R=L.copy();lamps=[];FR=.5
for sgn in(1,-1):
    m=(D[...,0]*sgn>0)&(D[...,1]>.0)&(D[...,2]>-.2);w=lum*dw*m;c=(D*w[...,None]).sum((0,1));c/=np.linalg.norm(c)
    near=np.clip(((D@c)-np.cos(np.radians(50)))/(1-np.cos(np.radians(50)))*2,0,1)*m*FR;E=(L*(near*dw)[...,None]*(D@c)[...,None]).sum((0,1));R-=L*near[...,None]
    lamps.append(dict(dir=c.tolist(),rgb=E.tolist()));print('lamp',c.round(3),E.round(3))
x,y,z=D[...,0],D[...,1],D[...,2];Y=[.282095+0*x,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)]
sh=[(R*(k*dw)[...,None]).sum((0,1)).tolist() for k in Y];json.dump(dict(lamps=lamps,sh=sh),open(S+'lane/meta/app/src/him_light.json','w'))
def irr(n):
    a=[.886227,1.023328,1.023328,1.023328,.858086,.858086,.247708,.858086,.429043];n=np.array(n,float);n/=np.linalg.norm(n);X,Yy,Z=n;s=np.array(sh)
    return s[0]*.886227+2*.511664*(s[1]*Yy+s[2]*Z+s[3]*X)+2*.429043*(s[4]*X*Yy+s[5]*Yy*Z+s[7]*X*Z)+s[6]*(.743125*Z*Z-.247708)+.429043*s[8]*(X*X-Yy*Yy)
for n in([0,0,1],[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,0,0]):
    v=np.array(n)/np.linalg.norm(n);true=(L*(np.clip(D@v,0,None)*dw)[...,None]).sum((0,1));mine=irr(n)+sum(np.array(l['rgb'])*max(0,np.dot(v,l['dir'])) for l in lamps);print(n,'true',true.round(3),'mine',mine.round(3),'rest only',irr(n).round(3))
