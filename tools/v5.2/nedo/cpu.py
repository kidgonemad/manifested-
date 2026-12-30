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
def _pt(X,p,a,b,c): # point to triangle, squared; plain numbers, no small arrays: this runs a million times per step
    px,py,pz=X[p,0],X[p,1],X[p,2];ax,ay,az=X[a,0],X[a,1],X[a,2];bx,by,bz=X[b,0],X[b,1],X[b,2];cx,cy,cz=X[c,0],X[c,1],X[c,2]
    ux,uy,uz,vx,vy,vz,rx,ry,rz=bx-ax,by-ay,bz-az,cx-ax,cy-ay,cz-az,px-ax,py-ay,pz-az
    nx,ny,nz=uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx;A=nx*nx+ny*ny+nz*nz
    if A>0:
        s=((ry*vz-rz*vy)*nx+(rz*vx-rx*vz)*ny+(rx*vy-ry*vx)*nz)/A;w=((uy*rz-uz*ry)*nx+(uz*rx-ux*rz)*ny+(ux*ry-uy*rx)*nz)/A
        if s>=0 and w>=0 and s+w<=1:d=rx*nx+ry*ny+rz*nz;return d*d/A
    return min(_ps(px,py,pz,ax,ay,az,bx,by,bz),_ps(px,py,pz,ax,ay,az,cx,cy,cz),_ps(px,py,pz,bx,by,bz,cx,cy,cz))
@nb.njit(fastmath=True,cache=True)
def _ss(X,p,q,u,v): # edge to edge, squared
    px,py,pz,ux,uy,uz=X[p,0],X[p,1],X[p,2],X[u,0],X[u,1],X[u,2];ax,ay,az,bx,by,bz,rx,ry,rz=X[q,0]-px,X[q,1]-py,X[q,2]-pz,X[v,0]-ux,X[v,1]-uy,X[v,2]-uz,px-ux,py-uy,pz-uz
    a=ax*ax+ay*ay+az*az;e=bx*bx+by*by+bz*bz;f=bx*rx+by*ry+bz*rz;c=ax*rx+ay*ry+az*rz;b=ax*bx+ay*by+az*bz;D=a*e-b*b
    s=min(1.,max(0.,(b*f-c*e)/D)) if D>1e-14*a*e+1e-30 else 0.
    t=(b*s+f)/e
    if t<0:t=0.;s=min(1.,max(0.,-c/a))
    elif t>1:t=1.;s=min(1.,max(0.,(b-c)/a))
    x,y,z=rx+ax*s-bx*t,ry+ay*s-by*t,rz+az*s-bz*t;return x*x+y*y+z*z
@nb.njit(cache=True)
def _has(k,key):
    i=np.searchsorted(k,key);return i<len(k) and k[i]==key
@nb.njit(fastmath=True,cache=True)
def _near(X,src,tgt,vt,filt,off,R,cap):
    # everything closer than R that is not a neighbour in the mesh. Targets lie in small cells by their middle, sorted, with their boxes next to each other in memory
    n,m=len(src),len(tgt);c=np.empty((m,3),np.float32);h=np.zeros(3)
    for j in range(m):
        for k in range(3):
            a=X[tgt[j,0],k];b=a
            for v in range(1,tgt.shape[1]):a=min(a,X[tgt[j,v],k]);b=max(b,X[tgt[j,v],k])
            c[j,k]=(a+b)/2;h[k]=max(h[k],(b-a)/2+1e-7)
    lo=np.empty(3);dim=np.empty(3,np.int64);cell=max(.005,R*.7)
    for k in range(3):lo[k]=c[:,k].min();dim[k]=int((c[:,k].max()-lo[k])/cell)+1
    start=np.zeros(dim[0]*dim[1]*dim[2]+1,np.int64);key=np.empty(m,np.int64)
    for j in range(m):
        q=0
        for k in range(3):q=q*dim[k]+min(dim[k]-1,int((c[j,k]-lo[k])/cell))
        key[j]=q;start[q+1]+=1
    start=np.cumsum(start);pos=start.copy();order=np.empty(m,np.int64);bx=np.empty((m,6),np.float32)
    for j in range(m):order[pos[key[j]]]=j;pos[key[j]]+=1
    for o in range(m):
        t=tgt[order[o]]
        for k in range(3):
            a=X[t[0],k];b=a
            for v in range(1,len(t)):a=min(a,X[t[v],k]);b=max(b,X[t[v],k])
            bx[o,k]=a-1e-6;bx[o,k+3]=b+1e-6
    A=np.empty(cap,np.int32);B=np.empty(cap,np.int32);N=0;r2=R*R;l=np.empty(3);u=np.empty(3);i0=np.empty(3,np.int64);i1=np.empty(3,np.int64)
    for i in range(n):
        s=src[i];p=X[s[0]];p2=X[s[len(s)-1]];go=True
        for k in range(3):
            l[k]=min(p[k],p2[k])-R;u[k]=max(p[k],p2[k])+R;i0[k]=max(0,int(np.floor((l[k]-h[k]-lo[k])/cell)));i1[k]=min(dim[k]-1,int(np.floor((u[k]+h[k]-lo[k])/cell)))
        F=filt[off[i]:off[i+1]];first=N
        for x in range(i0[0],i1[0]+1):
            for y in range(i0[1],i1[1]+1):
                w=(x*dim[1]+y)*dim[2]
                for o in range(start[w+i0[2]],start[w+i1[2]+1]) if i0[2]<=i1[2] else range(0):
                    if bx[o,0]>u[0] or bx[o,3]<l[0] or bx[o,1]>u[1] or bx[o,4]<l[1] or bx[o,2]>u[2] or bx[o,5]<l[2]:continue
                    j=order[o]
                    if not vt and j<=i:continue
                    t=tgt[j]
                    if vt:
                        if s[0]==t[0] or s[0]==t[1] or s[0]==t[2]:continue
                        d=_pt(X,s[0],t[0],t[1],t[2])
                    else:
                        if s[0]==t[0] or s[0]==t[1] or s[1]==t[0] or s[1]==t[1]:continue
                        d=_ss(X,s[0],s[1],t[0],t[1])
                    if d<r2 and not _has(F,j):
                        if N==cap:return A,B,-1
                        A[N]=i;B[N]=j;N+=1
        B[first:N]=np.sort(B[first:N])
    return A[:N],B[:N],N
@nb.njit(fastmath=True,cache=True)
def _still(X,src,tgt,vt,A,B,rad):
    a=np.empty(len(A),np.int32);b=np.empty(len(A),np.int32);n=0;r2=rad*rad
    for e in range(len(A)):
        i=A[e];j=B[e];d=_pt(X,i,tgt[j,0],tgt[j,1],tgt[j,2]) if vt else _ss(X,src[i,0],src[i,1],tgt[j,0],tgt[j,1])
        if d<r2:a[n]=i;b[n]=j;n+=1
    return a[:n].copy(),b[:n].copy()
class CpuDetector:
    # the list is made a little too wide (skin) and used again until a point has moved half of that
    def __init__(s,model,config=None):
        s.model=model;s.config=config;s.buffers={};s.n=s.made=0;s.skin=.002;s.X0=None;s.used=0
        F=model.faces.numpy().astype(np.int64);E=model.edges.numpy().astype(np.int64);n=len(model.rest)
        s.S=[]
        for vt,src,tgt,key in((True,np.arange(n)[:,None],F,model.vertex_triangle_filter),(False,E,E,model.edge_edge_filter)):
            k=key.numpy();a=k//len(tgt);s.S.append([vt,src,tgt,k%len(tgt),np.searchsorted(a,np.arange(len(src)+1)),400000,None])
    def detect(s,x,radius,edge_eps=None,capture=False):
        s.n+=1;X=x.numpy().astype(np.float64)
        if s.X0 is None or np.sqrt(((X-s.X0)**2).sum(1).max())>=s.skin*.499 or radius!=s.rad:
            if s.X0 is not None:s.skin=max(.0004,s.skin*.6) if s.used<2 else min(.004,s.skin*1.25) if s.used>3 else s.skin
            s.X0=X.copy();s.rad=radius;s.used=0;s.made+=1
            for S in s.S:
                while 1:
                    a,b,n=_near(X,S[1],S[2],S[0],S[3],S[4],radius+s.skin,S[5])
                    if n>=0:break
                    S[5]*=2
                S[6]=(a,b)
        s.used+=1;R=[]
        for S in s.S:R+=[torch.from_numpy(q) for q in _still(X,S[1],S[2],S[0],*S[6],radius)]
        return ContactPairs(*R)
_sv.Detector=CpuDetector
