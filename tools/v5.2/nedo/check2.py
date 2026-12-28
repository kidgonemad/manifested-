# are the folds good?   PIECE=<folder> python check2.py <results> [quick] [key=value of the header …]
# per position: biggest shift, spikes, cloth passing through itself (v5.1's own shape / NeDO / what the page picks when that position is left out), how far the picked folds face from the real ones, photo share
from match import *
import sys,numba as nbj
FL=FW.astype(np.int64);ED=np.unique(np.sort(np.r_[FL[:,[0,1]],FL[:,[1,2]],FL[:,[2,0]]],1),axis=0);LE=np.linalg.norm(X[ED[:,0]]-X[ED[:,1]],axis=1)
@nbj.njit(cache=True)
def pierced(P,F,Ed,c): # cloth edges that go through another triangle
    lo=np.array([P[:,k].min() for k in range(3)])-c;n=np.array([int((P[:,k].max()-lo[k])/c)+3 for k in range(3)]);N=n[0]*n[1]*n[2];m=len(F);cnt=np.zeros(N+1,np.int64);A=np.empty((m,6),np.int64)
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
                for z in range(A[t,2],A[t,5]+1):h=(x*n[1]+y)*n[2]+z;I[pos[h]]=t;pos[h]+=1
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
def spikes(d):return (np.linalg.norm(d[ED[:,0]]-d[ED[:,1]],axis=1)>LE).mean()
def steps(P,base):return (np.linalg.norm((P-base)[ED[:,0]]-(P-base)[ED[:,1]],axis=1)>LE).mean()
if __name__=='__main__':
    run=sys.argv[1];opt=[a for a in sys.argv[2:] if '=' not in a];H={**HEAD,**{k:json.loads(v) for k,v in(a.split('=') for a in sys.argv[2:] if '=' in a)}};R=[n for n in NAMES if os.path.exists(f'{run}/{n}.npz')]
    Z={n:np.load(f'{run}/{n}.npz') for n in R};DK=np.stack([fold(Z[n],n) for n in R]);F={n:feat(n) for n in R};B={n:sm(bend(n)) for n in R};N0=normals(X);way=lambda d:normals(X+d);er=lambda a,b:np.degrees(np.arccos(np.clip((a*b).sum(1),-1,1)));hit=lambda P:int(pierced(P.astype(float),FL,ED,.008).sum())
    print(os.path.basename(os.environ['PIECE']),len(R),'positions',nw,'points');bad=[];S=[]
    for i,n in enumerate(R):
        l=np.linalg.norm(DK[i],axis=1)*1e3;sp=spikes(DK[i]);off=np.percentile(np.linalg.norm(np.einsum('vij,vj->vi',turnmat(PJ['out'][n]),fold(Z[n],n,True))-(Z[n]['y']-Z[n]['x0']),axis=1),99)*1e3;ref=[k for k in('worn','worn-m','empty') if k in F];ph=photo(n,F,B,H) if ref else np.zeros(nb);x=np.array(PJ['out'][n]['x']).reshape(-1,3)[:nb];g=PJ['out'][n]['grab'];hand=''
        if g:q=np.linalg.norm(x-x[g[0]],axis=1);hand=' at the hand %3.0f%%, 30 cm away %3.0f%%'%(ph[q<.06].mean()*100,ph[q>.3].mean()*100)
        t='%-8s shift mm p50/p99/max %4.1f %5.1f %5.1f | off NeDO p99 %.2f | spikes %.3f%% | photo share %3.0f%%%s'%(n,*np.percentile(l,[50,99,100]),off,sp*100,ph.mean()*100,hand)
        rest=[k for k in R if k!=n and mode(k)==mode(n)]
        if rest and n not in('worn','worn-m','empty'):
            RR=[k for k in R if k!=n];w=pick(n,RR,F,B,H);d=onto(w,DK[[R.index(k) for k in RR]]);T=way(DK[i]);a=er(T,N0)>8;P0=way(np.mean([DK[R.index(k)] for k in rest],0));best=min(er(way(DK[R.index(k)]),T)[a].mean() for k in rest)
            t+=' | faces off: no folds %.1f, picked %.1f, best single %.1f, strength %.0f%%'%(er(N0,T)[a].mean(),er(way(d),T)[a].mean(),best,100*er(way(d),N0)[a].mean()/er(T,N0)[a].mean());S.append((er(N0,T)[a].mean(),er(way(d),T)[a].mean(),best))
            if 'quick' not in opt:
                if mode(n)==2:q=(d*N0).sum(1);d=d-N0*np.where(q<0,q*.85,0)[:,None]
                un=1-sum(bw[:,k]*ph[bi[:,k]] for k in range(3))*(1-H['rest']) # where the photo's creases stay, the page draws less of the folds
                Pg=Z[n]['x0']+np.einsum('vij,vj->vi',turnmat(PJ['out'][n]),d*un[:,None]*H['gain']);h=[hit(Z[n]['x0']),hit(Z[n]['y']),hit(Pg)];t+=' | pierced: v5.1 %d, NeDO %d, page %d'%tuple(h);bad.append((n,*h))
        elif 'quick' not in opt:h=[hit(Z[n]['x0']),hit(Z[n]['y'])];t+=' | pierced: v5.1 %d, NeDO %d'%tuple(h);bad.append((n,*h,h[1]))
        print(t,flush=True)
    if S:print('mean, degrees off: no folds %.1f, picked %.1f, best single %.1f'%tuple(np.mean(S,0)))
    if bad:b=np.array([q[1:] for q in bad]);print('pierced edges, sum: v5.1 %d NeDO %d (%+.0f%%) page %d (%+.0f%%)'%(b[:,0].sum(),b[:,1].sum(),(b[:,1].sum()/b[:,0].sum()-1)*100,b[:,2].sum(),(b[:,2].sum()/b[:,0].sum()-1)*100),'| worse than v5.1 + 25 %:',[q[0] for q in bad if q[3]>q[1]*1.25+20])
