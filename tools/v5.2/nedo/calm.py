# the few spots where NeDO's folds are made softer: where worn cloth sinks into a gap of the mannequin that nobody has (between the thighs), and where picked folds push cloth through itself (crotch, armpit).   PIECE=<folder> python calm.py <results>   -> calm.npy, used by match.fold
import match;from check2 import *
run=sys.argv[1];f=D+'calm.npy';os.path.exists(f) and os.remove(f);match.CALM[:]=[None];R=[n for n in NAMES if os.path.exists(f'{run}/{n}.npz')];Z={n:np.load(f'{run}/{n}.npz') for n in R};F={n:feat(n) for n in R};B={n:sm(bend(n)) for n in R};H=dict(HEAD)
T=[n for n in R if mode(n)<2 and n not in('worn','worn-m','empty')];Q={};own={n:pierced(Z[n]['x0'].astype(float),FL,ED,.008) for n in T};DK=np.stack([fold(Z[n],n) for n in R]);c=np.ones(nw)
for n in T:
    un=1-sum(bw[:,k]*photo(n,F,B,H)[bi[:,k]] for k in range(3));RR=[k for k in R if k!=n];ro=turnmat(PJ['out'][n]);Q[n]=[np.einsum('vij,vj->vi',ro,onto(pick(n,RQ,F,B,H),DK[[R.index(k) for k in RQ]])*un[:,None]) for RQ in(RR,R)] # not knowing this position, and knowing it
def grow(m,r,s): # r rings wider, then soft at the rim
    for _ in range(r):a=m[SE[:,0]].copy();b=m[SE[:,1]].copy();np.maximum.at(m,SE[:,0],b);np.maximum.at(m,SE[:,1],a)
    for _ in range(s):a=np.zeros(nw);k=np.zeros(nw);np.add.at(a,SE[:,0],m[SE[:,1]]);np.add.at(a,SE[:,1],m[SE[:,0]]);np.add.at(k,SE.ravel(),1);m=(m+a/np.maximum(k,1))/2
    return m
N=normals(X);m=np.zeros(nw);A=sp.coo_matrix((np.ones(2*len(SE)),(np.r_[SE[:,0],SE[:,1]],np.r_[SE[:,1],SE[:,0]])),(nw,nw)).tocsr();A=sp.diags(np.asarray(A.sum(1)).ravel())-A
from scipy.sparse.linalg import splu
soft=splu((sp.eye(nw)+.02**2/np.mean(SL**2)*A/6).tocsc())
for n in('worn','worn-m'):
    G=give(PJ['out'][n]) if n in R else None
    if G is None:continue
    w=np.zeros(nb);k=np.zeros(nb);np.add.at(w,CF.ravel(),np.repeat(np.linalg.eigvalsh((G+G.transpose(0,2,1))/2)[:,-1],3));np.add.at(k,CF.ravel(),1);w/=np.maximum(k,1);tight=(bw*w[bi]).sum(1)>1.15 # only stretched cloth is drawn into a gap, a dent in loose cloth is a fold
    m[tight&(soft.solve((DK[R.index(n)]*N).sum(1))<-.0025)]=1
print('sinks into the mannequin: %.2f%% of the cloth'%(m.mean()*100),end=', ');m=grow(m,5,6);c*=1-.92*m;print('softer there: %.1f%%'%((m>.05).mean()*100))
for it in range(2):
    m=np.zeros(nw);s=[0,0]
    for n in T:
        hs=[pierced(Z[n]['x0']+q*c[:,None],FL,ED,.008) for q in Q[n]];s[0]+=own[n].sum();s[1]+=hs[0].sum()
        for h in hs:m[ED[h&~own[n]].ravel()]=1
    print('round',it,'pierced edges: v5.1',s[0],'page',s[1],'| points made softer %.2f%%, on average to %.0f%%'%((c<.95).mean()*100,c[c<.95].mean()*100 if (c<.95).any() else 100))
    if it==1:break
    m=grow(m,2,3)
    c*=1-.9*m
np.save(f,c.astype(np.float32))
