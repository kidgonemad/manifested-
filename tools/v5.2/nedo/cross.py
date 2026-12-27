# how often does the cloth pass through itself?  counts cloth edges that pierce another triangle: v5.1 shape / NeDO's own result / what the page draws (picked folds)
from check import *
import numba as nb_
ED=np.unique(np.sort(np.r_[FW[:,[0,1]],FW[:,[1,2]],FW[:,[2,0]]],1),axis=0)
@nb_.njit(cache=True)
def hits(P,F,Ed,c):
    lo=np.array([P[:,k].min() for k in range(3)])-c;n=np.array([int((P[:,k].max()-lo[k])/c)+3 for k in range(3)]);N=n[0]*n[1]*n[2];m=len(F)
    cnt=np.zeros(N+1,np.int64);A=np.empty((m,6),np.int64)
    for t in range(m):
        for k in range(3):
            q=P[F[t],k];A[t,k]=int((q.min()-lo[k])/c);A[t,k+3]=int((q.max()-lo[k])/c)
        for x in range(A[t,0],A[t,3]+1):
            for y in range(A[t,1],A[t,4]+1):
                for z in range(A[t,2],A[t,5]+1):cnt[(x*n[1]+y)*n[2]+z+1]+=1
    cnt=np.cumsum(cnt);pos=cnt.copy();I=np.empty(cnt[-1],np.int64)
    for t in range(m):
        for x in range(A[t,0],A[t,3]+1):
            for y in range(A[t,1],A[t,4]+1):
                for z in range(A[t,2],A[t,5]+1):
                    h=(x*n[1]+y)*n[2]+z;I[pos[h]]=t;pos[h]+=1
    out=np.zeros(len(Ed),np.bool_);last=np.full(m,-1)
    for e in range(len(Ed)):
        a,b=Ed[e];p=P[a];d=P[b]-p;l=np.minimum(p,P[b]);u=np.maximum(p,P[b])
        for x in range(int((l[0]-lo[0])/c),int((u[0]-lo[0])/c)+1):
            for y in range(int((l[1]-lo[1])/c),int((u[1]-lo[1])/c)+1):
                for z in range(int((l[2]-lo[2])/c),int((u[2]-lo[2])/c)+1):
                    h=(x*n[1]+y)*n[2]+z
                    for s in range(cnt[h],cnt[h+1]):
                        t=I[s]
                        if last[t]==e:continue
                        last[t]=e;i,j,k=F[t]
                        if a==i or a==j or a==k or b==i or b==j or b==k:continue
                        e1=P[j]-P[i];e2=P[k]-P[i];q=np.cross(d,e2);D=(e1*q).sum()
                        if abs(D)<1e-14:continue
                        w=p-P[i];U=(w*q).sum()/D
                        if U<0 or U>1:continue
                        r=np.cross(w,e1);V=(d*r).sum()/D
                        if V<0 or U+V>1:continue
                        T=(e2*r).sum()/D
                        if T>=0 and T<=1:out[e]=True
    return out
if __name__=='__main__':
    s,sb,r_,pen=[float(v) for v in sys.argv[2:6]]
    for n in (sys.argv[6].split(',') if len(sys.argv)>6 else Q):
        z=np.load(f'{run}/{n}.npz');f=FW.astype(np.int64);h=lambda P:int(hits(P.astype(float),f,ED,.008).sum())
        RR=[k for k in R if k!=n];d=blend(wt(n,s,sb,int(r_),pen,RR),DK[[R.index(k) for k in RR]])
        if mode(n)==2:
            N=normals(X[first])[W] if len(normals(X[first]))!=len(X) else normals(X[first]);q=(d*N).sum(1);d=d-N*np.where(q<0,q*.85,0)[:,None]
        P=np.zeros((nw,3));g=np.einsum('vij,vj->vi',turnmat(PJ['out'][n]),d);P[W]=z['x0'][W]+g
        print('%-9s'%n,'pierced edges of',len(ED),'| v5.1 shape',h(z['x0']),'| NeDO',h(z['y']),'| page',h(P),flush=True)
