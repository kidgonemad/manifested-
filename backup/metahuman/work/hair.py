# hair.py [n_scalp=40000] [face=1] : lane/hair/out/strands.npz -> app/public/him_hair.bin for the program's strand renderer (positions in the editor's standing pose). Nothing is resampled: whole strands are picked evenly, the width makes up for the ones left out
import sys,numpy as np;S='/tmp/claude-0/s/561182722596/scratchpad/v7/';M=S+'lane/meta/';nmax=int(sys.argv[1]) if len(sys.argv)>1 else 40000;face=int(sys.argv[2]) if len(sys.argv)>2 else 1
z=np.load(S+'lane/hair/out/strands.npz');r=np.load(M+'reg.npz');P,W,g,C=z['P'],z['width'],z['group'],z['colour'];sel=[];wf=[]
i=np.nonzero(g==0)[0];q=np.unique(np.linspace(0,len(i)-1,min(nmax,len(i))).round().astype(int));sel.append(i[q]);wf.append(np.full(len(q),(len(i)/len(q))**.8))
use=[1]+([5] if face>=1 else [])+([4,3] if face>=2 else [])
for k in use:j=np.nonzero(g==k)[0];sel.append(j);wf.append(np.full(len(j),{1:1.0,5:2.3}.get(k,1.6)))
sel,wf=np.concatenate(sel),np.concatenate(wf);X=(P[sel].reshape(-1,3).astype(float)@r['R'].T)*float(r['k'])+r['o'];X=X.reshape(-1,24,3)
# strands that grow out of the face: root onto the skin of this head, every knot at least .25 mm above it
from scipy.spatial import cKDTree
F=np.fromfile(M+'fig_pos.bin','<f4').reshape(-1,3)[:24049].astype(float);I=np.fromfile(M+'fig_idx.bin','<u4').reshape(-1,3).astype(int);I=I[(I<24049).all(1)];c0=F[I].mean(1);N=np.cross(F[I[:,1]]-F[I[:,0]],F[I[:,2]]-F[I[:,0]]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;skin_=(c0[:,2]>.03)&(c0[:,1]<1.62);c0,N=c0[skin_],N[skin_];t=cKDTree(c0)
fc=np.nonzero(g[sel]!=0)[0];fc=fc[g[sel][fc]!=1];Y=X[fc]
def gap(Q):_,i=t.query(Q,k=4);return ((Q[:,None]-c0[i])*N[i]).sum(-1).mean(1),(lambda v:v/np.linalg.norm(v,axis=1,keepdims=True))(N[i].mean(1))
s_,nn=gap(Y[:,0]);print('face strands: root above the skin mm',np.quantile(s_*1000,[.05,.5,.95]).round(2));Y=Y-(nn*(s_-.0001)[:,None])[:,None]*np.linspace(1,.4,24)[None,:,None]
push=np.zeros(len(Y))
for j in range(1,24):e,v=gap(Y[:,j]);need=np.clip(.0001+.0004*min(j/5,1)-e,0,.004);push=np.maximum(push,need);Y[:,j]+=v*need[:,None]
# goatee: the photo's hairs hang over the chin edge: tips a little longer and forward/down
gg=g[sel][fc]==5;t_=np.linspace(0,1,24)[None,:,None];Y[gg]=Y[gg,:1]+(Y[gg]-Y[gg,:1])*(1+.45*t_)+np.array([0,-.0012,.0008])*t_**2
for _ in range(3):Y[:,1:-1]=Y[:,1:-1]*.5+(Y[:,:-2]+Y[:,2:])*.25      # no kinks from the pushing
seg=np.linalg.norm(np.diff(Y,axis=1),axis=2);turn=(np.diff(Y,axis=1)[:,1:]*np.diff(Y,axis=1)[:,:-1]).sum(2)/(seg[:,1:]*seg[:,:-1]+1e-12);bad=(turn.min(1)<.3)|(push>.0022)|(abs(Y[:,0,0])>.034)&(Y[:,0,1]<np.quantile(Y[:,0,1],.35));Y[bad]=Y[bad][:,:1]+np.array([0,-1e-5,0])*np.arange(24)[None,:,None];print('kinked or lost beard hairs left out',int(bad.sum()))
k_=cKDTree(Y[:,0]);dn=np.array([len(q)-1 for q in k_.query_ball_point(Y[:,0],.0025)]);wf[fc]*=np.clip(.45+.55*dn/12,.45,1)          # single hairs beside the goatee are fine ones
X[fc]=Y;X=X.reshape(-1,3);half=.0000021*100*1000   # mm half width at 255
w=np.clip(W[sel]*wf[:,None]*float(r['k'])*1000/2/half*255,1,255).round().astype('u1');shade=.72+.56*np.random.default_rng(3).random(len(sel));shade[g[sel]>1]*=.22   # beard hair is black, not brown
with open(M+'app/public/him_hair.bin','wb') as f:np.array([len(sel)],'<u4').tofile(f);X.astype('<f4').tofile(f);shade.astype('<f4').tofile(f);w.tofile(f)
c=np.median(C[sel],0);s=np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055);print('strands',len(sel),'groups',{int(k):int((g[sel]==k).sum()) for k in np.unique(g[sel])},'width factor %.2f'%wf[0],'colour #%02x%02x%02x'%tuple((s*255).round().astype(int)),'y',X[:,1].min().round(3),X[:,1].max().round(3))
