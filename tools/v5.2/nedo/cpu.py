# NeDO on a normal processor: same network, weights and energies; only the CUDA stream lookup and the fused GPU kernel are bypassed
import sys
import os
sys.path.insert(0,os.environ['WORK']+'/nedo-kinks' if os.environ.get('KINK') else os.environ['NEDO'])
import torch,warp as wp
wp.config.quiet=True
_gs=wp.get_stream
wp.get_stream=lambda d=None:(_gs(d) if wp.get_device(d).is_cuda else None)
from nedo.nn.fused import FusedOptimizer
FusedOptimizer.supports=staticmethod(lambda n:False)
# nearby-cloth search on the processor. Same rules as nedo/collision/hash.py: point-triangle and edge-edge pairs closer than the radius, neighbours filtered out, every edge pair once
import numpy as np,numba as nb
from nedo.state import ContactPairs
from nedo.solver import solver as _sv
@nb.njit(fastmath=True,cache=True,inline='always')
def _ps(px,py,pz,ax,ay,az,bx,by,bz):
    ux,uy,uz=bx-ax,by-ay,bz-az;l=ux*ux+uy*uy+uz*uz
    t=((px-ax)*ux+(py-ay)*uy+(pz-az)*uz)/l if l>0 else 0.
    t=min(1.,max(0.,t));x,y,z=px-ax-t*ux,py-ay-t*uy,pz-az-t*uz;return x*x+y*y+z*z
@nb.njit(fastmath=True,cache=True)
def _pt(p,a,b,c):
    u=b-a;v=c-a;n=np.array((u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]));A=n[0]*n[0]+n[1]*n[1]+n[2]*n[2];r=p-a
    if A>0:
        s=((r[1]*v[2]-r[2]*v[1])*n[0]+(r[2]*v[0]-r[0]*v[2])*n[1]+(r[0]*v[1]-r[1]*v[0])*n[2])/A
        w=((u[1]*r[2]-u[2]*r[1])*n[0]+(u[2]*r[0]-u[0]*r[2])*n[1]+(u[0]*r[1]-u[1]*r[0])*n[2])/A
        if s>=0 and w>=0 and s+w<=1:
            d=(r[0]*n[0]+r[1]*n[1]+r[2]*n[2]);return d*d/A
    return min(_ps(p[0],p[1],p[2],a[0],a[1],a[2],b[0],b[1],b[2]),_ps(p[0],p[1],p[2],a[0],a[1],a[2],c[0],c[1],c[2]),_ps(p[0],p[1],p[2],b[0],b[1],b[2],c[0],c[1],c[2]))
@nb.njit(fastmath=True,cache=True)
def _ss(p,q,u,v):
    d1=q-p;d2=v-u;r=p-u;a=(d1*d1).sum();e=(d2*d2).sum();f=(d2*r).sum();c=(d1*r).sum();b=(d1*d2).sum();D=a*e-b*b
    s=min(1.,max(0.,(b*f-c*e)/D)) if D>1e-14*a*e+1e-30 else 0.
    t=(b*s+f)/e
    if t<0: t=0.;s=min(1.,max(0.,-c/a))
    elif t>1: t=1.;s=min(1.,max(0.,(b-c)/a))
    w=r+d1*s-d2*t;return (w*w).sum()
@nb.njit(cache=True)
def _has(k,key):
    i=np.searchsorted(k,key);return i<len(k) and k[i]==key
def _grid(lo,cell,dim,c):
    q=np.minimum(np.maximum(((c-lo)/cell).astype(np.int64),0),dim-1);k=q[:,0]+dim[0]*(q[:,1]+dim[1]*q[:,2]);o=np.argsort(k,kind='stable')
    return o,np.searchsorted(k[o],np.arange(dim.prod()+1)),q
@nb.njit(parallel=True,fastmath=True,cache=True)
def _pairs(X,src,tgt,vt,q,order,start,dim,rad,filt,off,cap,out,cnt,tl,th):
    r2=rad*rad
    for i in nb.prange(len(src)):
        n=0;s=src[i];p=X[s[0]]
        lo=p.copy();hi=p.copy()
        if not vt:
            p2=X[s[1]]
            for k in range(3): lo[k]=min(p[k],p2[k]);hi[k]=max(p[k],p2[k])
        F=filt[off[i]:off[i+1]]
        for z in range(max(0,q[i,2]-1),min(dim[2],q[i,2]+2)):
            for y in range(max(0,q[i,1]-1),min(dim[1],q[i,1]+2)):
                b=dim[0]*(y+dim[1]*z)
                for o in range(start[b+max(0,q[i,0]-1)],start[b+min(dim[0],q[i,0]+2)]):
                    j=order[o]
                    if not vt and j<=i: continue
                    g=0.
                    for k in range(3):
                        d=max(max(lo[k]-th[j,k],tl[j,k]-hi[k]),0.);g+=d*d
                    if g>=r2: continue
                    t=tgt[j]
                    if vt:
                        if s[0]==t[0] or s[0]==t[1] or s[0]==t[2]: continue
                        d=_pt(p,X[t[0]],X[t[1]],X[t[2]])
                    else:
                        if s[0]==t[0] or s[0]==t[1] or s[1]==t[0] or s[1]==t[1]: continue
                        d=_ss(p,p2,X[t[0]],X[t[1]])
                    if d<r2 and not _has(F,j):
                        if n<cap: out[i,n]=j
                        n+=1
        cnt[i]=n
@nb.njit(parallel=True,cache=True)
def _pack(cnt,out,off,a,b):
    for i in nb.prange(len(cnt)):
        o=off[i]
        for k in range(cnt[i]): a[o+k]=i;b[o+k]=out[i,k]
class CpuDetector:
    def __init__(s,model,config=None):
        s.model=model;s.config=config;s.buffers={};s.n=0
        F=model.faces.numpy().astype(np.int64);E=model.edges.numpy().astype(np.int64);n=len(model.rest)
        s.S=[]
        for vt,src,tgt,key in((True,np.arange(n)[:,None],F,model.vertex_triangle_filter),(False,E,E,model.edge_edge_filter)):
            k=key.numpy();a=k//len(tgt);s.S.append([vt,src,tgt,k%len(tgt),np.searchsorted(a,np.arange(len(src)+1)),64])
    def detect(s,x,radius,edge_eps=None,capture=False):
        s.n+=1;X=x.numpy().astype(np.float64);R=[]
        for S in s.S:
            vt,src,tgt,f,off,cap=S;T=X[tgt];tl,th=T.min(1),T.max(1);half=float(((th-tl)/2).max())
            c=(tl+th)/2;sc=X[src].mean(1);hs=0 if vt else half;cell=radius+half+hs+1e-6
            lo=np.minimum(c.min(0),sc.min(0));dim=((np.maximum(c.max(0),sc.max(0))-lo)/cell).astype(np.int64)+1
            order,start,_=_grid(lo,cell,dim,c);q=np.minimum(np.maximum(((sc-lo)/cell).astype(np.int64),0),dim-1)
            cnt=np.empty(len(src),np.int64)
            while 1:
                out=np.empty((len(src),cap),np.int32);_pairs(X,src,tgt,vt,q,order,start,dim,radius,f,off,cap,out,cnt,tl,th)
                if cnt.max()<=cap:break
                cap=S[5]=int(cnt.max()*1.4)
            o=np.r_[0,np.cumsum(cnt)];a=np.empty(o[-1],np.int32);b=np.empty(o[-1],np.int32);_pack(cnt,out,o,a,b);R+=[torch.from_numpy(a),torch.from_numpy(b)]
        return ContactPairs(*R)
_sv.Detector=CpuDetector
