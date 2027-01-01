import sys,json,numpy as np
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';M=S+'lane/meta/';sys.path.insert(0,M+'py')
from scipy.spatial import cKDTree
j=json.load(open(S+'site/head.json'));b=open(S+'site/head.bin','rb').read()
g=lambda k:np.frombuffer(b,dtype=j['parts'][k]['type'],count=j['parts'][k]['n'],offset=j['parts'][k]['off']).reshape(j['parts'][k]['shape'])
P,UV,T=g('pos').astype(float),g('uv').astype(float),g('idx').astype(int)
F=np.fromfile(M+'fig_pos.bin','f4').reshape(-1,3).astype(float)
def dense(P,T,n,seed=0):
    r=np.random.default_rng(seed);a=P[T];ar=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1);t=r.choice(len(T),n,p=ar/ar.sum());u=r.random((n,2));f=u.sum(1)>1;u[f]=1-u[f];w=np.c_[1-u.sum(1),u];return t,w,np.einsum('ij,ijk->ik',w,a[t])
an=[825,938,4009,3896,17088,17148,16958]
def sim(A,B):
    a,b=A.mean(0),B.mean(0);U,s,V=np.linalg.svd((B-b).T@(A-a));D=np.diag([1,1,np.sign(np.linalg.det(U@V))]);R=U@D@V;k=(s*np.diag(D)).sum()/((A-a)**2).sum();return k,R,b-k*R@a
if __name__=='__main__':
    welded=F[:24049];print('head verts y',welded[:,1].min(),welded[:,1].max(),'anchors',F[an].round(4).tolist())
    c=(P.max(0)+P.min(0))/2;mk=np.array([[341,293.5],[407,293.5],[492,293.5],[560.5,296],[449.5,379],[449.5,410],[449.5,535]]);xy=np.c_[(mk[:,0]-450)/2439+c[0],c[1]-(mk[:,1]-450)/2439]
    t,w,Q=dense(P,T,400000);front=Q[Q[:,2]>.06];tr=cKDTree(front[:,:2]);A=np.array([front[max(tr.query_ball_point(p,.0012),key=lambda i:front[i,2])] for p in xy])
    k,R,o=sim(A,F[an]);X=F[:24049];sel=(X[:,2]>X[:,2].max()-.105)&(X[:,1]>F[16958,1]-.02)&(X[:,1]<F[825,1]+.07);X=X[sel];tr=cKDTree(Q)
    for it in range(40):
        q=(X-o)@R/k;d,i=tr.query(q);good=d*k<np.quantile(d*k,.85);k,R,o=sim(Q[i[good]],X[good])
    print('scale',k,'o',o,'residual mm median %.2f p85 %.2f'%(np.median(d*k)*1000,np.quantile(d*k,.85)*1000));print(R.round(4));np.savez(M+'reg.npz',k=k,R=R,o=o)
