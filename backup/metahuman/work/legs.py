# legs.py <name> : middle of the left and right leg at several heights, mine against character 1 (scan_v1, standing); distance to its surface
import sys,numpy as np;from scipy.spatial import cKDTree;M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/';P=np.fromfile(M+sys.argv[1]+'_pos.bin','<f4').reshape(-1,3).astype(float);z=np.load(M+'scan_v1.npz');S,T=z['P'].astype(float),z['T'].astype(int)
rng=np.random.default_rng(1);a=np.linalg.norm(np.cross(S[T[:,1]]-S[T[:,0]],S[T[:,2]]-S[T[:,0]]),axis=1);f=rng.choice(len(T),600000,p=a/a.sum());u,v=rng.random((2,600000));k=u+v>1;u[k],v[k]=1-u[k],1-v[k];D=S[T[f,0]]+u[:,None]*(S[T[f,1]]-S[T[f,0]])+v[:,None]*(S[T[f,2]]-S[T[f,0]]);D[:,2]-=.0085*(D[:,1]<1.6)
def mid(Q,y,sg):m=(abs(Q[:,1]-y)<.012)&(Q[:,0]*sg>0)&(abs(Q[:,0])<.235);q=Q[m];return (q[:,0].max()+q[:,0].min())*500,(q[:,2].max()+q[:,2].min())*500
for y in(.72,.6,.48,.36,.24,.14,.05):print('%.2f'%y,' '.join('%s x %+6.1f z %+6.1f'%('LR'[sg<0],*(np.array(mid(P,y,sg))-mid(D,y,sg))) for sg in(1,-1)))
d,_=cKDTree(D).query(P)
for n,m in dict(torso=(P[:,1]>1.0)&(P[:,1]<1.5)&(abs(P[:,0])<.17),arms=(abs(P[:,0])>.21)&(P[:,1]<1.5)&(P[:,1]>1.0),hands=(abs(P[:,0])>.21)&(P[:,1]<.95)&(P[:,1]>.7),legs=(P[:,1]<.85)&(P[:,1]>.12)&(abs(P[:,0])<.21),feet=P[:,1]<.12).items():print(n,'%.1f/%.1f'%(np.median(d[m])*1000,np.quantile(d[m],.95)*1000),end='  ')
print('mm to its surface (median/p95)')
