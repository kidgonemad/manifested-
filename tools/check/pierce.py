# How often does a sheet of cloth pass through itself?  Counts the edges that go through a triangle they don't belong to.
# pierce.py <file> …   a file: u32 points, u32 triangles, then float32 x y z per point and u32 a b c per triangle. Points that lie on each other must already be one point.
# prints: file, edges, pierced edges, and with WHERE=1 the places with the most of them (cm: x, height, z)
import os,sys,numpy as np,numba as nb
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))   # folds.py uses the same cache and calls this file "pierce": numba has to find it under that name
@nb.njit(cache=True)
def find(P,F,E,c):
    lo=np.empty(3)
    for k in range(3):lo[k]=P[:,k].min()-c
    M=1<<20;cnt=np.zeros(M+1,np.int64);m=len(F);pos=np.zeros(M+1,np.int64);I=np.empty(1,np.int64)
    box=np.empty((m,6),np.int64)
    for t in range(m):
        for k in range(3):
            a=min(P[F[t,0],k],P[F[t,1],k],P[F[t,2],k]);b=max(P[F[t,0],k],P[F[t,1],k],P[F[t,2],k]);box[t,k]=int((a-lo[k])/c);box[t,k+3]=int((b-lo[k])/c)
    for r in range(2):
        if r==1:
            s=0
            for i in range(M+1):q=cnt[i];cnt[i]=s;s+=q
            pos=cnt.copy();I=np.empty(s,np.int64)
        for t in range(m):
            for x in range(box[t,0],box[t,3]+1):
                for y in range(box[t,1],box[t,4]+1):
                    for z in range(box[t,2],box[t,5]+1):
                        h=((x*73856093)^(y*19349663)^(z*83492791))&(M-1)
                        if r==0:cnt[h]+=1
                        else:I[pos[h]]=t;pos[h]+=1
    seen=np.full(m,-1);bad=0;at=np.zeros(len(E),np.bool_)
    for e in range(len(E)):
        a,b=E[e];hit=False;x0=[0,0,0];x1=[0,0,0]
        for k in range(3):x0[k]=int((min(P[a,k],P[b,k])-lo[k])/c);x1[k]=int((max(P[a,k],P[b,k])-lo[k])/c)
        dx,dy,dz=P[b,0]-P[a,0],P[b,1]-P[a,1],P[b,2]-P[a,2]
        for x in range(x0[0],x1[0]+1):
            for y in range(x0[1],x1[1]+1):
                for z in range(x0[2],x1[2]+1):
                    h=((x*73856093)^(y*19349663)^(z*83492791))&(M-1)
                    for s in range(cnt[h],pos[h]):
                        t=I[s]
                        if hit or seen[t]==e:continue
                        seen[t]=e;i,j,k=F[t]
                        if a==i or a==j or a==k or b==i or b==j or b==k:continue
                        ux,uy,uz=P[j,0]-P[i,0],P[j,1]-P[i,1],P[j,2]-P[i,2];vx,vy,vz=P[k,0]-P[i,0],P[k,1]-P[i,1],P[k,2]-P[i,2]
                        px,py,pz=dy*vz-dz*vy,dz*vx-dx*vz,dx*vy-dy*vx;D=ux*px+uy*py+uz*pz
                        if abs(D)<1e-16:continue
                        wx,wy,wz=P[a,0]-P[i,0],P[a,1]-P[i,1],P[a,2]-P[i,2];U=(wx*px+wy*py+wz*pz)/D
                        if U<0 or U>1:continue
                        qx,qy,qz=wy*uz-wz*uy,wz*ux-wx*uz,wx*uy-wy*ux;V=(dx*qx+dy*qy+dz*qz)/D
                        if V<0 or U+V>1:continue
                        T=(vx*qx+vy*qy+vz*qz)/D
                        if T>1e-6 and T<1-1e-6:hit=True
        bad+=hit;at[e]=hit
    return bad,at
def hits(P,F,E,c):return find(P,F,E,c)[0]
def edges(F):return np.unique(np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1),axis=0)
if __name__=='__main__':
    for f in sys.argv[1:]:
        b=open(f,'rb').read();n,m=(int(v) for v in np.frombuffer(b,'<u4',2));P=np.frombuffer(b,'<f4',n*3,8).reshape(-1,3).astype(float);F=np.frombuffer(b,'<u4',m*3,8+n*12).reshape(-1,3).astype(np.int64);F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];E=edges(F)
        n,at=find(P,F,E,.008);print(f,len(E),int(n),flush=True)
        if os.environ.get('WHERE') and n:q,c=np.unique(np.round(P[E[at,0]]/.05).astype(int)*5,axis=0,return_counts=True);o=np.argsort(-c)[:7];print('   ',', '.join('%s: %d'%(tuple(int(v) for v in q[i]),c[i]) for i in o))
