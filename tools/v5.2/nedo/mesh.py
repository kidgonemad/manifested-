import gzip,json,struct,sys,numpy as np
from scipy.spatial import cKDTree
b=gzip.open(sys.argv[1]).read();hl=struct.unpack('<I',b[:4])[0];H=json.loads(b[4:4+hl]);B=4+hl
def und(o,n,k,t):
    s=np.frombuffer(b,'<i2',n*k,B+o).reshape(k,n).astype(np.int64);return np.cumsum(s,1).T.astype(t)
def pl(o,n,k,t): return np.frombuffer(b,t,n*k,B+o).reshape(k,n).T
lo,hi=np.array(H['lo']),np.array(H['hi']);P=H['phys']
out={}
for p in H['parts']:
    n=p['n'];q=und(p['p'],n,3,np.uint16)/65535*(hi-lo)+lo
    ix=np.cumsum(np.frombuffer(b,'<i4',p['i'],B+p['ix'])).reshape(-1,3)
    d=dict(p=q,f=ix,nr=pl(p['nr'],n,3,'i1')/127.,bi=und(p['bi'],n,3,np.uint16),bw=pl(p['bw'],n,2,'u1')/255.,c=pl(p['c_on'],n,3,'u1')/255.)
    if p['at']>=0:d['at']=und(p['at'],n,2,np.uint16)/65535
    if p['uv']>=0:d['st']=und(p['uv'],n,2,np.int16)
    out[p['name']]=d
C=np.frombuffer(b,'<f4',P['bones']*3,B+P['x']).reshape(-1,3);CF=np.frombuffer(b,'<u2',P['nf']*3,B+P['f']).reshape(-1,3).astype(np.int64)
s=out['skin'];q,f,at,st=s['p'],s['f'],s['at'],s['st']
print('cage lo/hi',C.min(0),C.max(0));print('mesh lo/hi',q.min(0),q.max(0))
sw=np.c_[q[:,0],q[:,2],-q[:,1]]
for nm,g in(('xzy',q[:,[0,2,1]]),('x z -y',sw)):print(nm,np.percentile(cKDTree(C).query(g)[0],[50,99,100]))
def ar(a):u,v=a[f[:,1]]-a[f[:,0]],a[f[:,2]]-a[f[:,0]];return np.abs(np.cross(u,v)) if a.shape[1]==3 else u[:,0]*v[:,1]-u[:,1]*v[:,0]
A3=np.linalg.norm(np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]]),axis=1)/2;print('area m2',A3.sum(),'tri',len(f),'edge mm',np.sqrt(A3.mean()*4/3**.5)*1000)
E=np.unique(np.sort(np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]],1),axis=0);L=np.linalg.norm(q[E[:,0]]-q[E[:,1]],axis=1)
for nm,a in(('at',at*[1,1.25]),('st',st.astype(float))):
    r=np.linalg.norm(a[E[:,0]]-a[E[:,1]],axis=1)/np.maximum(L,1e-6);k=L>.001;print(nm,'per metre',np.percentile(r[k],[1,10,50,90,99]))
w=cKDTree(q).query_pairs(2e-5,output_type='ndarray')
import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc
n=len(q);k,l=cc(sp.coo_matrix((np.ones(len(w)),(w[:,0],w[:,1])),(n,n)));F=l[f];print('welded verts',k)
F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];e=np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1);u,c=np.unique(e,axis=0,return_counts=True);print('edge use',np.bincount(c))
kc,lc=cc(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(k,k)));print('components',np.sort(np.bincount(lc))[::-1][:12])
np.savez(S:=sys.argv[2],p=q,f=f,at=at,st=st,nr=s['nr'],bi=s['bi'],bw=s['bw'],c=s['c'],C=C,CF=CF,weld=l,lo=lo,hi=hi)
import os;D=os.path.dirname(os.path.abspath(sys.argv[2]));json.dump(P['form'],open(D+'/form.json','w'));json.dump(P['pin'],open(D+'/pin.json','w'))
