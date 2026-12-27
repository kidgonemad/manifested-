# honest check: 4 positions the page never got folds for. Pick folds the way the page does, compare with what NeDO finds there.
from feat import *
run=sys.argv[1];R=[n for n in TR if os.path.exists(f'{run}/{n}.npz')];Q=[n for n in TE if os.path.exists(f'{run}/{n}.npz')]
DK=np.stack([fold(run,n) for n in R]);sm=lambda a:SM@(SM@a);F={n:feat(n) for n in R+Q};B={n:sm(bend(n)) for n in R+Q};N0=normals(X[first]);nrm=lambda d:normals((X+d)[first]);er=lambda a,b:np.degrees(np.arccos(np.clip((a*b).sum(1),-1,1)))
def wt(n,s,sb,r,pen=4,R=R):
    d=np.stack([((F[n]-F[k])**2)@G6/(s*s)+((B[n]-B[k])**2)@G6/(sb*sb) for k in R],1)
    for _ in range(r):d=SM@d
    d=d+pen*np.array([mode(k)!=mode(n) for k in R])
    w=np.exp(-.5*(d-d.min(1,keepdims=True)));w/=w.sum(1,keepdims=True)
    for _ in range(2):w=SM@w
    return w
if __name__=='__main__':
    print(len(R),'positions known, test on',Q);T={n:nrm(fold(run,n)) for n in Q};A={n:er(T[n],N0)>8 for n in Q}
    for n in Q:print(n,'folded %.0f%% of the skin | no folds %.1f deg off | folds that never move %.1f | best single position %.1f'%(A[n].mean()*100,er(N0,T[n])[A[n]].mean(),er(nrm(DK[R.index('worn')]),T[n])[A[n]].mean(),min(er(nrm(d),T[n])[A[n]].mean() for d in DK)))
    for s,sb,r,pen in((.012,2,2,0),(.012,2,2,4),(.012,2,2,20),(.008,1,2,4),(.02,3,2,4),(.02,3,4,4),(.03,5,3,4),(.03,5,3,20),(.05,8,3,20),(.03,1e9,2,4)):
        N={n:nrm(blend(wt(n,s,sb,r,pen),DK)) for n in Q}
        print((s,sb,r,pen),' '.join('%s %.1f'%(n[2:],er(N[n],T[n])[A[n]].mean()) for n in Q),'| mean %.2f'%np.mean([er(N[n],T[n])[A[n]].mean() for n in Q]),'| fold strength kept %.0f%%'%(100*np.mean([er(N[n],N0)[A[n]].mean()/er(T[n],N0)[A[n]].mean() for n in Q])))
