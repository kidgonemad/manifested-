# reads a model file and lays its sheet out flat: for every pixel of m/<piece>-a.webp which panel it is, where it sits in space and how many millimetres it covers.   used by smooth.py, flat.py and check.py
import gzip,json,struct,os,numpy as np,numba as nb
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'))
class Model:
    def __init__(s,piece):
        s.piece=piece;f=f'{ROOT}/{piece}.bin' if piece in('black','grey') else f'{ROOT}/m/{piece}.bin';s.raw=b=gzip.open(f).read();hl=struct.unpack('<I',b[:4])[0];s.H=json.loads(b[4:4+hl]);s.B=4+hl
        s.lo,s.hi=np.array(s.H['lo']),np.array(s.H['hi']);s.parts=s.H['parts']
    def delta(s,o,n,k,signed=False): # like undelta() in engine.js
        a=np.frombuffer(s.raw,'<i2',n*k,s.B+o).reshape(k,n).astype(np.int64).cumsum(1).T
        return ((a+32768)%65536-32768) if signed else a%65536
    def plain(s,o,n,k,t):return np.frombuffer(s.raw,t,n*k,s.B+o).reshape(k,n).T
    def space(s,q,swap=True): # positions, turned the way the page holds them (y up)
        p=s.delta(q['p'],q['n'],3)/65535*(s.hi-s.lo)+s.lo;return np.c_[p[:,0],p[:,2],-p[:,1]] if swap else p
    def normal(s,q):
        n=s.plain(q['nr'],q['n'],3,np.int8).astype(float);n=np.c_[n[:,0],n[:,2],-n[:,1]];return n/(np.linalg.norm(n,axis=1)[:,None]+1e-9)
    def tris(s,q):return np.frombuffer(s.raw,'<i4',q['i'],s.B+q['ix']).cumsum().reshape(-1,3)
    def sheet(s,q):return s.delta(q['at'],q['n'],2)/65535
    def cut(s,q):return s.delta(q['uv'],q['n'],2,True)/384. # the flat pattern; one unit = 16 cm (see fs in engine.js)
    def bind(s,q):return s.delta(q['bi'],q['n'],3),s.plain(q['bw'],q['n'],2,np.uint8)/255.
    def color(s,q,k='c_on'):return s.plain(q[k],q['n'],3,np.uint8)/255. if q.get(k,-1)>=0 else None
@nb.njit(cache=True)
def fill(P,F,w,h,T,U,V,t0): # which triangle covers a pixel, and where in it
    for t in range(len(F)):
        a,b,c=P[F[t,0]],P[F[t,1]],P[F[t,2]];d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(d)<1e-9:continue
        x0=max(0,int(np.floor(min(a[0],b[0],c[0])-.5)));x1=min(w-1,int(max(a[0],b[0],c[0]))+1);y0=max(0,int(np.floor(min(a[1],b[1],c[1])-.5)));y1=min(h-1,int(max(a[1],b[1],c[1]))+1)
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                px=x+.5;py=y+.5;u=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))/d;v=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))/d
                if u<-1e-6 or v<-1e-6 or u+v>1+1e-6:continue
                T[y,x]=t0+t;U[y,x]=u;V[y,x]=v
def welds(p,tol=2e-5):
    _,i,j=np.unique(np.round(p/tol).astype(np.int64),axis=0,return_index=True,return_inverse=True);return i[j.reshape(-1)]
def charts(F,n): # islands of the sheet: triangles that share a corner
    from scipy.sparse.csgraph import connected_components;from scipy.sparse import coo_matrix
    return connected_components(coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(n,n)))[1]
def maps(M,W,H,sheet): # per pixel: island (-1 = none), part, place in space, millimetres per pixel; and the 3D points of all island borders and sewn threads
    isl=np.full((H,W),-1,np.int32);par=isl.copy();P=np.zeros((H,W,3),np.float32);N=P.copy();mm=np.zeros((H,W),np.float32);C=np.zeros((H,W),np.float32);k=0;edge=[];thread=[]
    for i,q in enumerate(M.parts):
        if q['name'].startswith('thread'):
            # a stitch is a little tube: its corners four or five at a time are enough
            thread.append(M.space(q))
        if q.get('at',-1)<0 or (M.H['mats'].get(q['mat'],{}).get('atl') or sheet)!=sheet:continue
        at=M.sheet(q)*[W,H];F=M.tris(q);p=M.space(q);n=M.normal(q);l=charts(F,q['n']);c=M.color(q);c=(c*c*1.6).mean(1)
        a=at[F];ar=np.abs((a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,1,1]-a[:,0,1])*(a[:,2,0]-a[:,0,0]))/2;A=np.linalg.norm(np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]]),axis=1)/2
        t=np.full((H,W),-1,np.int32);U=np.zeros((H,W),np.float32);V=U.copy();fill(at,F,W,H,t,U,V,0);m=(t>=0)&(isl<0);y,x=np.nonzero(m);f=F[t[m]];w=np.c_[1-U[m]-V[m],U[m],V[m]]
        isl[m]=k+l[f[:,0]];par[m]=i;P[m]=np.einsum('ij,ijk->ik',w,p[f]);N[m]=np.einsum('ij,ijk->ik',w,n[f]);C[m]=(w*c[f]).sum(1);sc=np.sqrt(A/np.maximum(ar,1e-6))*1000;mm[m]=sc[t[m]];k+=l.max()+1
        # borders: sides of only one triangle once equal corners are welded inside the island
        e=np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1);u,cn=np.unique(e,axis=0,return_counts=True);u=u[cn==1];s=np.linspace(0,1,5)[:,None,None];edge.append((i,(p[u[:,0]]*(1-s)+p[u[:,1]]*s).reshape(-1,3),np.tile(l[u[:,0]]+k-l.max()-1,5),(at[u[:,0]]*(1-s)+at[u[:,1]]*s).reshape(-1,2)))
    return dict(isl=isl,par=par,P=P,N=N,mm=mm,C=C,edge=edge,thread=np.concatenate(thread) if thread else np.zeros((0,3)))
