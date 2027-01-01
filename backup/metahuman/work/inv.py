# inv.py <render_front.png> <map in> <map out> [strength]: broad color error photo/render carried back into his map
import sys;args=sys.argv[1:];sys.argv=['x'];sys.path.insert(0,'/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta')
from reg import *
import os;from PIL import Image;from scipy import ndimage as nd
c=j['cams']['front'];Q0,jj,PP=map(np.array,(c['Q'],c['j'],c['P']));n=1024
def proj(X):q=(X-jj)@Q0.T+PP;f=c['f'];return np.stack([c['c'][0]+f*q[...,0]/q[...,2],c['c'][1]+f*q[...,1]/q[...,2],q[...,2]],-1)
if not os.path.exists(M+'gnmpos.npz'):
    pos=np.zeros((n,n,3));hit=np.zeros((n,n),bool);px=np.stack([UV[:,0]*n,(1-UV[:,1])*n],1)
    for a in T:
        p=px[a];lo=np.floor(p.min(0)-1).astype(int).clip(0,n-1);hi=np.ceil(p.max(0)+1).astype(int).clip(0,n-1)
        if (hi-lo).max()>200:continue
        y,x=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];d=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
        if abs(d)<1e-9:continue
        u=((p[1,1]-p[2,1])*(x+.5-p[2,0])+(p[2,0]-p[1,0])*(y+.5-p[2,1]))/d;v=((p[2,1]-p[0,1])*(x+.5-p[2,0])+(p[0,0]-p[2,0])*(y+.5-p[2,1]))/d;w=1-u-v;m=(u>-.05)&(v>-.05)&(w>-.05)
        pos[y[m],x[m]]=u[m][:,None]*P[a[0]]+v[m][:,None]*P[a[1]]+w[m][:,None]*P[a[2]];hit[y[m],x[m]]=1
    N_=np.zeros_like(P);fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);[np.add.at(N_,T[:,i],fn) for i in range(3)];N_/=np.linalg.norm(N_,axis=1)[:,None]+1e-12
    i=cKDTree(P).query(pos[hit])[1];nor=np.zeros_like(pos);nor[hit]=N_[i];np.savez(M+'gnmpos.npz',pos=pos.astype('f4'),nor=nor.astype('f4'),hit=hit)
z=np.load(M+'gnmpos.npz');pos,nor,hit=z['pos'].astype(float),z['nor'].astype(float),z['hit'];W,H=c['size']
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
x=np.linspace(0,4,20000);y=(x+.0045)*(1.2236*(x+.0045)+.0298)/((x+.0045)*(1.1879*(x+.0045)+.0492)+.0999);unfilm=lambda a:np.interp(np.clip(a,0,.985),y,x)
A,B=[lin(np.asarray(i.convert('RGB').resize((W,H),3)).astype(float)/255) for i in(Image.open(S+'ref/front.jpg'),Image.open(args[0]))]
q=proj(pos);# visible: nearest surface in a coarse depth image
D=np.full((H//4+2,W//4+2),9.);pv=proj(dense(P,T,900000)[2]);np.minimum.at(D,((pv[:,1]/4).astype(int).clip(0,H//4),(pv[:,0]/4).astype(int).clip(0,W//4)),pv[:,2]);D=nd.minimum_filter(D,3)
xi,yi=q[...,0].clip(0,W-1),q[...,1].clip(0,H-1);cam=jj-Q0.T@PP;v=cam-pos;v/=np.linalg.norm(v,axis=-1,keepdims=True)+1e-9;face=(nor*v).sum(-1);vis=hit&(q[...,2]<D[(yi/4).astype(int),(xi/4).astype(int)]+.012)
yy,xx=np.mgrid[:H,:W];bg=lambda I:(np.abs(I-I[:60,:60].mean((0,1))).sum(-1)<.12);lum=lambda I:I@[.2126,.7152,.0722]
ok=np.zeros((H,W),bool);s=vis&(face>.25);ok[yi[s].astype(int),xi[s].astype(int)]=1;ok=nd.binary_closing(ok,iterations=4);ok&=~nd.binary_dilation(bg(A)&(yy<900),iterations=3)&~nd.binary_dilation(bg(B),iterations=3)
ex,ey=(35,13) if len(args)>4 and float(args[4])<8 else (42,20);eye=sum(((xx-x0)/ex)**2+((yy-492)/ey)**2<1 for x0 in(331,523))>0;ok&=~eye;ok&=~((lum(A)<.045)^(lum(B)<.045));ok&=~((yy<300)&(lum(A)<.12))&(yy<960)
sg=float(args[4]) if len(args)>4 else 11;g=lambda I:nd.gaussian_filter(I*ok,sg);w=nd.gaussian_filter(ok.astype(float),sg);R_=np.stack([np.log((g(unfilm(A[...,k]))+.002*w)/(g(unfilm(B[...,k]))+.002*w+1e-9)+1e-9) for k in range(3)],-1);R_[w<.05]=0
st=float(args[3]) if len(args)>3 else .8;sm=lambda I:nd.map_coordinates(I,[yi.ravel(),xi.ravel()],order=1).reshape(n,n)
C=np.stack([sm(R_[...,k]) for k in range(3)],-1);wt=vis*np.clip((face-.2)/.35,0,1)*np.clip(sm(w)*2-.6,0,1)
# to the sides: spread the correction and let it fade
def ext(s):b=nd.gaussian_filter(wt,s);return np.stack([nd.gaussian_filter(C[...,k]*wt,s) for k in range(3)],-1)/np.maximum(b,1e-4)[...,None],b
e1,b1=ext(14);e2,b2=ext(45);far=e1*np.clip(b1*8,0,1)[...,None]+(1-np.clip(b1*8,0,1)[...,None])*e2*np.clip(b2*12,0,1)[...,None];K=C*wt[...,None]+far*(1-wt[...,None]);K=np.clip(K*st,-.55,.55)
m=np.asarray(Image.open(M+args[1]).convert('RGB')).astype(float)/255;K=np.stack([nd.zoom(K[...,k],2,order=1) for k in range(3)],-1);o_=np.clip(lin(m)*np.exp(K),0,.92);o_=np.where(o_<=.0031308,o_*12.92,1.055*o_**(1/2.4)-.055)
Image.fromarray((o_*255+.5).clip(0,255).astype('u1')).save(M+args[2]);print('correction (log) median',np.median(R_[ok],0).round(3),'p5',np.quantile(R_[ok],.05,0).round(2),'p95',np.quantile(R_[ok],.95,0).round(2),'pixels',ok.sum())
Image.fromarray(np.uint8(np.clip(.5+R_,0,1)*255*ok[...,None])).resize((432,576)).save(M+'inv_dbg.jpg')
