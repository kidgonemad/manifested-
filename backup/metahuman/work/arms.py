# arms.py : scan.npz (standing, arms down) -> arms raised to the program's neutral pose by his own skin weights -> body_full.obj, scan_rest.npz
import sys,json,os,numpy as np;V='/tmp/claude-0/s/561182722596/scratchpad/v7/';M=V+'lane/meta/';sys.path.insert(0,V+'my')
from space import *
os.chdir(V+'lane/skin');s=Space();a=s.arr;C=np.fromfile('out/cur.bin','f4').reshape(-1,4)[:,:3];n=len(C);rg=np.ravel(a['rGeo']).astype(int);T=np.concatenate([rg[np.ravel(a[k]).astype(int)].reshape(-1,3) for k in('idx_skinHead','idx_skinBody')]);T=T[(T<n).all(1)];T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];used=np.unique(T)
z=np.load(M+'scan.npz');P=z['P'].astype(float);assert len(P)==len(used);J=z['J'];wi=np.asarray(a['skinIdx']).reshape(-1,4)[used].astype(int);ww=np.asarray(a['skinWgt']).reshape(-1,4)[used].astype(float);ww/=ww.sum(1,keepdims=True);print('joints used',np.unique(wi),'weight sum ok',ww.sum(1).min())
W=np.zeros((len(P),len(J)));[np.add.at(W,(np.arange(len(P)),wi[:,k]),ww[:,k]) for k in range(4)]
r=json.load(open(M+'joints.json'));nm=r['names'];nm=[x if isinstance(x,str) else x['name'] for x in nm];R=np.array(r['rest']).reshape(-1,3);g=lambda k:R[nm.index(k)]
def rot(u,v):
    u,v=u/np.linalg.norm(u),v/np.linalg.norm(v);c=np.cross(u,v);s_=np.linalg.norm(c);d=u@v;K=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);return np.eye(3)+K+K@K*((1-d)/(s_*s_+1e-12))
Q=P.copy();JJ=J.copy()
for side,(sh,el,ha) in dict(l=(9,10,11),r=(13,14,15)).items():
    A=rot(J[el]-J[sh],g('lowerarm_'+side)-g('upperarm_'+side));e2=J[sh]+A@(J[el]-J[sh]);h1=A@(J[ha]-J[el]);B=rot(h1,g('hand_'+side)-g('lowerarm_'+side))@A;h2=e2+B@(J[ha]-J[el])
    MA=lambda X:J[sh]+(X-J[sh])@A.T;MB=lambda X:e2+(X-J[el])@B.T;w1,w2=W[:,sh],W[:,el]+W[:,ha];Q+=w1[:,None]*(MA(P)-P)+w2[:,None]*(MB(P)-P);JJ[el],JJ[ha]=e2,h2;print(side,'elbow',e2.round(3),'hand',h2.round(3))
np.savez(M+'scan_rest.npz',P=Q,T=z['T'],J=JJ,names=z['names'],used=used,W=W);open(M+'body_full.obj','w').write(''.join('v %.4f %.4f %.4f\n'%tuple(v*100) for v in Q)+''.join('f %d %d %d\n'%tuple(t+1) for t in z['T']))
from PIL import Image;im=np.full((960,900,3),255,'u1');q=Q[np.argsort(Q[:,2])];im[(950-q[:,1]*480).astype(int).clip(0,959),(450+q[:,0]*480).astype(int).clip(0,899)]=np.c_[[(120+q[:,2]*400).clip(0,220)]*3].T;Image.fromarray(im).save(M+'arms.png')
