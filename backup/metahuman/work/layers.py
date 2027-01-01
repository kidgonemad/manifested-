# layers.py <map.png>: splits his calibrated map into layers and writes them in the program's face tile
#  face_base.png  base color: smooth skin; brows, beard, lips, lids and nostrils stay sharp (they are features, not pigment)
#  app/public/him_skin.png  R pigment brown, G pigment red (log, 128 = none), B roughness, A pore strength per region
#  face_folds.png  tangent normals of the large folds from the photo (bench/relief_front.png, .5 mm = full range)
import sys,json,numpy as np;from PIL import Image;from scipy import ndimage as nd
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';M=S+'lane/meta/';lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
a=np.asarray(Image.open(M+sys.argv[1]).convert('RGB')).astype(np.float32)/255;n=a.shape[0];l=np.log(lin(a)+.002).astype(np.float32);yy,xx=np.mgrid[:n,:n].astype(np.float32)*640/n;L=l.mean(-1)
bl=lambda I,s:nd.gaussian_filter(I,s) if I.ndim==2 else np.stack([nd.gaussian_filter(I[...,k],s) for k in range(I.shape[-1])],-1);el=lambda x,y,p,q:np.exp(-(((xx-x)/p)**2+((yy-y)/q)**2))
# features keep their detail in the base color
dark=np.clip((bl(L,40)-bl(L,2.5)-.22)/.18,0,1);dark=nd.maximum_filter(dark,9);keep=np.maximum.reduce([bl(dark,4),np.clip(el(320,340,46,17)*2.2,0,1),np.clip(el(270,242,36,20)*2,0,1),np.clip(el(370,242,36,20)*2,0,1),np.clip(el(320,303,26,9)*2,0,1),np.clip((130-yy)/10,0,1)*(abs(xx-320)<300)]);keep=np.maximum(keep,(yy<290)*np.clip((abs(xx-320)-105)/8,0,1));keep=np.maximum(keep,np.clip(np.minimum((72-abs(xx-320))/8,np.minimum((yy-347)/5,(455-yy)/8)),0,1)*np.clip((-1.75-bl(L,9))/.35,0,1));keep=np.clip(keep,0,1)   # goatee and soul patch stay whole
w=1-keep*.98;s=12;low=bl(l*w[...,None],s)/bl(w,s)[...,None];dev=(l-low);pig=dev*(1-keep)[...,None];base=l-pig;q=(1-keep)>.9;q&=(yy>130)&(yy<460)
GAIN=1+.75*el(320,160,95,42)+.45*(el(235,215,30,50)+el(405,215,30,50))+.40*(el(240,300,42,48)+el(400,300,42,48))+.45*el(320,390,60,34)+.6*np.clip((yy-415)/30,0,1);pig=pig*GAIN[...,None]
d=pig[q][::37];C=np.cov(d.T);e,V=np.linalg.eigh(C);A1=np.ones(3)/3**.5;rest=d-(d@A1)[:,None]*A1;e2,V2=np.linalg.eigh(np.cov(rest.T));A2=V2[:,-1]*np.sign(V2[0,-1]);print('pigment: std log rgb',d.std(0).round(3),'red axis',A2.round(3),'share of the variance in two axes %.3f'%(((d@A1)**2+(d@A2)**2).sum()/(d**2).sum()));p1,p2=pig@A1,pig@A2
# gloss and pores per region (young, good skin)
rough=.57-.07*el(320,165,85,38)-.13*el(320,287,15,12)+.02*el(320,240,14,40)+.06*(el(238,295,34,40)+el(402,295,34,40))-.05*el(320,385,30,22)-.02*(el(270,268,26,7)+el(370,268,26,7))+.16*(el(270,232,34,13)+el(370,232,34,13));rough+=np.clip(p1,-.2,.2)*-.10
pore=.38+.60*el(320,280,34,36)+.42*(el(275,290,30,32)+el(365,290,30,32))+.22*el(320,165,80,36)+.18*el(320,372,50,22);pore*=1-.9*np.clip((el(270,242,36,19)+el(370,242,36,19))*1.8,0,1);pore*=1-.75*np.clip(el(320,340,44,15)*2,0,1)
sm=lambda I,u:np.stack([nd.map_coordinates(I[...,k],[(1-u[:,1])*I.shape[0]-.5,u[:,0]*I.shape[1]-.5],order=1,mode='nearest') for k in range(I.shape[-1])],1)
enc=np.stack([.5+p1/1.2,.5+p2/.6,rough,.25+.75*pore/1.4],-1).astype(np.float32);z=np.load(M+'uvmap.npz');u,far,hit,p=z['u'],z['far'],z['hit'],z['pos'];N=hit.shape[0];inner=(np.abs(p[:,0])<.031)&(p[:,1]>1.516)&(p[:,1]<1.556)&(p[:,2]>.08)&((u[:,0]>.8)|(far>.0025));fade=np.clip((far*1000-4)/6,0,1)[:,None]
c=sm(enc,u)*(1-fade)+np.array([.5,.5,.55,.5])*fade;c[inner]=[.5,.5,.4,.25];h=nd.binary_erosion(hit,iterations=1);ix=nd.distance_transform_edt(~h,return_distances=False,return_indices=True)
def put(v,f):im=np.zeros((N,N,v.shape[1]),np.float32);im[hit]=v;im=im[ix[0],ix[1]];Image.fromarray((np.clip(im,0,1)*255+.5).astype('u1'),'RGBA' if v.shape[1]==4 else 'RGB').save(f);return im
put(c,M+'app/public/him_skin.png');o=np.clip(np.exp(base)-.002,0,1);o=np.where(o<=.0031308,o*12.92,1.055*o**(1/2.4)-.055);Image.fromarray((o*255+.5).astype('u1')).save(M+'base_uv.png')
# folds: height -> slope per metre in the tile. Noise out, only where he has folds: under and beside the eyes, nose to mouth, a little forehead
H=np.asarray(Image.open(S+'bench/relief_front.png').convert('RGB')).astype(np.float32).mean(-1);H=(bl(H,3.0)-bl(H,60))/255*16.0;H=np.sign(H)*np.maximum(np.abs(H)-.025,0)
where=np.clip(1.6*(el(268,262,36,15)+el(372,262,36,15)),0,1)+np.clip(1.3*(el(284,318,9,24)+el(356,318,9,24)),0,1)+.45*el(320,165,80,34)+.6*np.clip(el(238,240,14,20)+el(402,240,14,20),0,1);H=H*np.clip(where,0,1);print('fold height mm p1 p99',np.quantile(H[q],[.01,.99]).round(3));hh=np.zeros((N,N),np.float32);hh[hit]=nd.map_coordinates(H,[(1-u[:,1])*n-.5,u[:,0]*n-.5],order=1)*(1-fade[:,0]);P=np.full((N,N,3),np.nan,np.float32);P[hit]=p*1000
def slope(ax):
    d=np.linalg.norm(np.roll(P,-1,ax)-np.roll(P,1,ax),axis=-1);g=(np.roll(hh,-1,ax)-np.roll(hh,1,ax))/np.maximum(d,.02);return np.where(np.isfinite(d)&(d<1.5),g,0)
gx,gy=slope(1),-slope(0);gx,gy=[nd.gaussian_filter(g,.7).clip(-.6,.6) for g in(gx,gy)];print('fold slope std %.3f'%gx[hit].std());nn=np.stack([-gx,-gy,np.ones_like(gx)],-1);nn/=np.linalg.norm(nn,axis=-1,keepdims=True);nn=nn[ix[0],ix[1]];Image.fromarray(((nn*.5+.5)*255+.5).astype('u1')).save(M+'face_folds.png')
json.dump(dict(red=A2.tolist()),open(M+'app/src/him_axes.json','w'))
r=[Image.fromarray(np.uint8(np.clip(k,0,1)*255)).resize((420,420)) for k in(enc[...,0],enc[...,1],enc[...,2],enc[...,3],np.clip(.5+H*8,0,1),keep)];s_=Image.new('L',(1270,845),255);[s_.paste(k,((i%3)*424,(i//3)*424)) for i,k in enumerate(r)];s_.save(M+'layers.jpg')
