# posetarget.py : target of every body point in his standing pose (nearest place on scan_rest, same place on scan) -> target.npz
import numpy as np;from scipy.spatial import cKDTree;M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/'
r=np.load(M+'scan_rest.npz');print({k:r[k].shape for k in r.files});s=np.load(M+'scan.npz');A=r['P'].astype(float);T=(r['T'] if 'T' in r.files else s['T']).astype(int);S=s['P'].astype(float)
if len(A)!=len(S):S=S[r['used']] if 'used' in r.files else S
import sys;B=np.fromfile(M+(sys.argv[1] if len(sys.argv)>1 else 'body2_rest')+'.bin','<f4').reshape(-1,3).astype(float);print('mine y',B[:,1].min().round(3),B[:,1].max().round(3),'x',np.ptp(B[:,0]).round(3),'scan_rest y',A[:,1].min().round(3),A[:,1].max().round(3),'x',np.ptp(A[:,0]).round(3))
rng=np.random.default_rng(1);a=np.linalg.norm(np.cross(A[T[:,1]]-A[T[:,0]],A[T[:,2]]-A[T[:,0]]),axis=1);f=rng.choice(len(T),900000,p=a/a.sum());u,v=rng.random((2,900000));k=u+v>1;u[k],v[k]=1-u[k],1-v[k];g=lambda Q:Q[T[f,0]]+u[:,None]*(Q[T[f,1]]-Q[T[f,0]])+v[:,None]*(Q[T[f,2]]-Q[T[f,0]])
DA=g(A);DS=g(S);off=np.zeros(3)
for _ in range(3):
    d,i=cKDTree(DA).query(B-off);m=(np.arange(len(B))>=24049)&(d<np.quantile(d[24049:],.9));off+=np.median((B-off-DA[i])[m],0)
d,i=cKDTree(DA).query(B-off);print('offset',off.round(4),'distance rest mm median %.2f p95 %.2f'%(np.median(d[24049:])*1000,np.quantile(d[24049:],.95)*1000));t=DS[i]+(B-off-DA[i]);np.savez(M+'target.npz',t=t,ok=(d<.004)&(np.arange(len(B))>=24049))
