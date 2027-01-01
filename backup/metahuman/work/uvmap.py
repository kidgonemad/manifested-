from reg import *
from PIL import Image
r=np.load(M+'reg.npz');k,R,o=r['k'],r['R'],r['o'];N=2048
uv=np.fromfile(M+'fig_uv.bin','f4').reshape(-1,2).astype(float);base=np.fromfile(M+'fig_base.bin','u4');tri=np.fromfile(M+'fig_ridx.bin','u4').reshape(-1,3)
f=tri[(uv[tri][:,:,0]<.5).all(1)&(base[tri]<24049).all(1)];print('face tris',len(f),'uv',uv[f].min((0,1)),uv[f].max((0,1)))
px=np.stack([uv[:,0]*2*N,(1-uv[:,1])*N],1);W=F[base];pos=np.zeros((N,N,3));hit=np.zeros((N,N),bool)
for a in f:
    p=px[a];lo=np.floor(p.min(0)-1).astype(int).clip(0,N-1);hi=np.ceil(p.max(0)+1).astype(int).clip(0,N-1)
    y,x=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];d=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
    if abs(d)<1e-9:continue
    u=((p[1,1]-p[2,1])*(x+.5-p[2,0])+(p[2,0]-p[1,0])*(y+.5-p[2,1]))/d;v=((p[2,1]-p[0,1])*(x+.5-p[2,0])+(p[0,0]-p[2,0])*(y+.5-p[2,1]))/d;w=1-u-v
    e=.6/max(1,abs(d)**.5);m=(u>-e)&(v>-e)&(w>-e);q=u[m][:,None]*W[a[0]]+v[m][:,None]*W[a[1]]+w[m][:,None]*W[a[2]];pos[y[m],x[m]]=q;hit[y[m],x[m]]=1
t,w,Q=dense(P,T,1500000);qu=np.einsum('ij,ijk->ik',w,UV[T[t]]);hz=(w*g('hairy')[T[t]]).sum(1)
X=(pos[hit]-o)@R/k;d,i=cKDTree(Q).query(X,k=3,workers=2);ww=1/(d+1e-5)**2;ww/=ww.sum(1,keepdims=True);u0=qu[i[:,0]][:,None];near=(np.abs(qu[i]-u0).max(-1)<.01);ww=ww*near;ww/=ww.sum(1,keepdims=True)
u=(qu[i]*ww[...,None]).sum(1);h=(hz[i]*ww).sum(1);np.savez(M+'uvmap.npz',pos=pos[hit].astype('f4'),u=u.astype('f4'),far=d[:,0].astype('f4'),h=h.astype('f4'),hit=hit);print('uvmap',u.shape)
