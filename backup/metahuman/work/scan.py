# scan.py : character 1's standing skin (cur.bin) as the scan for the program's body fit, and his joints in that pose -> body_scan.obj (cm), scan.npz
import sys,json,numpy as np;V='/tmp/claude-0/s/561182722596/scratchpad/v7/';M=V+'lane/meta/';sys.path.insert(0,V+'my')
from space import *
import os;os.chdir(V+'lane/skin');s=Space();a=s.arr;C=np.fromfile('out/cur.bin','f4').reshape(-1,4)[:,:3].astype(float);B=np.fromfile('out/base1.bin','f4').reshape(-1,3).astype(float);n=len(C)
rg=np.ravel(a['rGeo']).astype(int);T=np.concatenate([rg[np.ravel(a[k]).astype(int)].reshape(-1,3) for k in('idx_skinHead','idx_skinBody')]);T=T[(T<n).all(1)];T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
J=np.array(json.load(open('out/joints1.json'))).reshape(-1,3);names=['hips','spine1','spine2','chest','neck','head','eye_l','eye_r','clavicle_l','shoulder_l','elbow_l','hand_l','clavicle_r','shoulder_r','elbow_r','hand_r'];P=[]
for j in J:                                   # joint in the standing pose: how the skin right around it moved
    d=np.linalg.norm(B-j,axis=1);i=np.argsort(d)[:260];w=np.exp(-(d[i]/d[i].max()*1.5)**2)[:,None];X=np.c_[B[i]-j,np.ones(260)];m,_,_,_=np.linalg.lstsq(X*w,C[i]*w,rcond=None);P.append(m[3])
P=np.array(P)
for q,p,b in zip(names,P,J):print(q.ljust(11),'rest',b.round(3),'standing',p.round(3))
y=C[:,1]
def width(h,xmax=.16,zmin=-9):k=(abs(y-h)<.006)&(abs(C[:,0])<xmax);return np.ptp(C[k,0]) if k.any() else 0
print('neck widths cm',{h:round(width(h)*100,1) for h in(1.56,1.58,1.60,1.62,1.64)},'head width',round(np.ptp(C[(y>1.74)&(y<1.80),0])*100,1),'base1 head width',round(np.ptp(B[(B[:,1]>1.60)&(B[:,1]<1.65),0])*100,1))
used=np.unique(T);re=np.full(n,-1);re[used]=np.arange(len(used));np.savez(M+'scan.npz',P=C[used],T=re[T],J=P,names=names)
open(M+'body_full.obj','w').write(''.join('v %.4f %.4f %.4f\n'%tuple(v*100) for v in C[used])+''.join('f %d %d %d\n'%tuple(t+1) for t in re[T]))
print('points',len(used),'triangles',len(T),'height',np.ptp(C[:,1]).round(3))
