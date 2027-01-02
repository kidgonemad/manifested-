from common import *
import scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.spatial import cKDTree
ix={n:i for i,n in enumerate(names)};ctrl=np.array(R['ctrl']+[0]*20)
for t in R['toes']:ctrl[t['bone']]=ix['left_foot' if t['name'].startswith('left') else 'right_foot'] if t['bone']>=88 else 0
bone=np.zeros((nV,64));
for k in range(5):np.add.at(bone,(np.arange(nV),ctrl[sI[:,k]]),sW[:,k])
bone/=bone.sum(1,keepdims=True)
used=np.zeros(nV,bool);used[tri]=1;cu=np.where(used[:nC])[0]
def fitw(a,b,w,scale=True):
  w=w/w.sum();ca,cb=w@a,w@b;U,D,Vt=np.linalg.svd(((b-cb)*w[:,None]).T@(a-ca));E=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]);r=U@E@Vt;s=(D*np.diag(E)).sum()/(w@((a-ca)**2).sum(1)) if scale else 1
  return s,r,cb-s*r@ca
def joints(P,Q,ids):  # her joints carried by the flesh round them
  out=J.copy();S=np.ones(64)
  for j in range(64):
    d=np.linalg.norm(P[ids]-J[j],axis=1);r=max(.07,np.sort(d)[min(60,len(d)-1)]);w=np.exp(-(d/r*1.5)**2)
    s,r_,t=fitw(P[ids],Q[ids],w+1e-12);out[j]=s*r_@J[j]+t;S[j]=s
  return out,S
p=him.copy();j0,_=joints(rest[:nC],p,cu)
leg=lambda q:sum(np.linalg.norm(q[ix[a]]-q[ix[b]]) for a,b in(('left_leg','left_knee'),('left_knee','left_foot')))
k=leg(J)/leg(j0);print('leg his/her',leg(j0),leg(J),'size',k)
p=p*k;j0,_=joints(rest[:nC],p,cu)
print('joint check (fit vs v7) mm',{n:round(1e3*np.linalg.norm(j0[ix[n]]-k*hJ[i])) for i,n in enumerate(H['joints'])})
def mini(a,b):
  a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
Rb=np.tile(np.eye(3),(64,1,1))
for side in('left','right'):
  for b,c,kids in(('arm','elbow',[]),('elbow','hand',['hand']+[f'hand_{f}_{i}' for f in('thumb','index','middle','ring','pinky') for i in(1,2,3,4)]),('leg','knee',[]),('knee','foot',['foot','toe_base'])):
    b,c=ix[f'{side}_{b}'],ix[f'{side}_{c}'];w=bone[cu,b];i=w>.6
    _,r,_=rigid(p[cu[i]],rest[cu[i]]);r=mini(r@(j0[c]-j0[b]),J[c]-J[b])@r;Rb[b]=r
    for q in kids:Rb[ix[f'{side}_{q}']]=r
def polar(M):
  U,_,Vt=np.linalg.svd(M);return U@Vt
Rv=polar(np.einsum('vb,bij->vij',bone[:nC],Rb))
t=tri
E=np.unique(np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1),axis=0)
# coarse edges from our own mesh (same one), back in her order
g=arr('rGeo').astype(int);back=np.zeros(nC,int);back[m]=np.arange(nC)
ours=np.concatenate([back[g[arr(q).astype(int)]].reshape(-1,3) for q in A if q.startswith('idx_')])
Ec=np.unique(np.sort(np.concatenate([ours[:,[0,1]],ours[:,[1,2]],ours[:,[2,0]]]),1),axis=0);Ec=Ec[used[Ec].all(1)]
Re=polar((Rv[Ec[:,0]]+Rv[Ec[:,1]])/2);de=np.einsum('eij,ej->ei',Re,p[Ec[:,0]]-p[Ec[:,1]])
n=len(Ec);D=sp.csr_matrix((np.r_[np.ones(n),-np.ones(n)],(np.r_[np.arange(n),np.arange(n)],np.r_[Ec[:,0],Ec[:,1]])),(n,nC))
cen=bone[:nC,:8].sum(1);anc=np.where(cen>.999,.02,1e-7);
M=(D.T@D+sp.diags(anc)).tocsc();f=sl.factorized(M);q=np.stack([f(D.T@de[:,c]+anc*p[:,c]) for c in range(3)],1)
cj,S=joints(rest[:nC],q,cu)
for n_ in('left_leg','left_knee','left_foot','left_arm','left_elbow','left_hand','neck','head'):print(n_,'new',cj[ix[n_]].round(3),'hers',J[ix[n_]].round(3),'scale %.2f'%S[ix[n_]])
# everything else of hers: in-between points, hands, feet
key={};uid=np.zeros(nV,int)
for i,c in enumerate(map(tuple,np.round(rest,6))):uid[i]=key.setdefault(c,len(key)) if used[i] else -1
U=len(key);print('unique points',U)
d=np.zeros((U,3));fixed=np.zeros(U,bool)
d[uid[cu]]=q[cu]-rest[cu];fixed[uid[cu]]=1
hs={}
for side in('left','right'):
  for w,js in(('hand',[b for b in range(64) if names[b].startswith(f'{side}_hand')]),('foot',[ix[f'{side}_foot'],ix[f'{side}_toe_base']])):
    jb=ix[f'{side}_{w}'];gg=np.where((bone[:nC][:,js].sum(1)>.98)&~used[:nC])[0]
    gg=gg if w=="foot" else gg[bone[gg][:,ix[f"{side}_hand"]]>.7]
    s,_,_=rigid(rest[gg],p[gg]) if len(gg)>50 else (1,0,0);a=np.ptp(rest[gg],0) if len(gg) else 0
    s=min(s,1.08);hs[side,w]=s
    v=np.where(used&(np.arange(nV)>=nC)&(bone[:,js].sum(1)>.5))[0]
    bd=cu[np.linalg.norm(rest[cu]-J[jb],axis=1)<.12]
    dist=cKDTree(rest[bd]).query(rest[v])[0]
    far=v[dist>.035];x=cj[jb]+s*(rest[far]-J[jb]);
    if w=='foot':x[:,1]=s*rest[far][:,1]   # soles stay on the ground
    d[uid[far]]=x-rest[far];fixed[uid[far]]=1;print(side,w,len(gg),'size %.3f'%s,len(v),len(far))
Eu=np.unique(np.sort(uid[E],1),axis=0);Eu=Eu[Eu[:,0]!=Eu[:,1]];n=len(Eu)
wt=1/np.maximum(np.linalg.norm((lambda r:r[Eu[:,0]]-r[Eu[:,1]])(np.array(list(key))),axis=1),1e-4)
Wm=sp.coo_matrix((np.r_[wt,wt],(np.r_[Eu[:,0],Eu[:,1]],np.r_[Eu[:,1],Eu[:,0]])),(U,U)).tocsr();L=sp.diags(np.asarray(Wm.sum(1)).ravel())-Wm
L=sp.diags(1/np.asarray(Wm.sum(1)).ravel())@L;Q=(L.T@L).tocsr();fr=~fixed
Aff=Q[fr][:,fr].tocsc()+1e-9*sp.eye(fr.sum());fs=sl.factorized(Aff.tocsc());rhs=-Q[fr][:,fixed]@d[fixed]
d[fr]=np.stack([fs(rhs[:,c]) for c in range(3)],1)
new=rest.copy();new[used]+=d[uid[used]]
i=np.where(~used)[0];new[:nC][~used[:nC]]=q[~used[:nC]]
print('moved most mm',1e3*np.abs(new-rest)[used].max(),'low',new[used][:,1].min(),'high',new[used][:,1].max(),'nan',np.isnan(new).any())
np.savez('dec/shape.npz',new=new,J=cj,S=S,used=used,bone=bone,hs=np.array([hs['left','hand'],hs['left','foot']]),k=k)
