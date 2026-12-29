# the tee as NeDO sees it: welded fine mesh, flat pattern as rest size, places taken from the live cloth
import json,gzip,struct,numpy as np
import os;D=os.environ['WORK']+'/'
M=np.load(D+'tee.npz');PJ=json.load(open(D+'poses.json'))
sw=lambda a:np.c_[a[:,0],a[:,2],-a[:,1]]
X=sw(M['p']);NR=sw(M['nr']);NR/=np.linalg.norm(NR,axis=1)[:,None]+1e-9
F=M['f'];AT=M['at']*[1,1.25]/1.1735;W=M['weld'];nw=W.max()+1;first=np.full(nw,-1);first[W[::-1]]=np.arange(len(W))[::-1]
FW=W[F];ok=(FW[:,0]!=FW[:,1])&(FW[:,1]!=FW[:,2])&(FW[:,0]!=FW[:,2]);F,FW=F[ok],FW[ok]
bi=M['bi'].astype(int);bw=np.c_[1-M['bw'].sum(1),M['bw']];C=M['C']
def rot(q,v):t=2*np.cross(q[...,:3],v);return v+q[...,3:]*t+np.cross(q[...,:3],t)
def skin(pose,V=None,delta=False):
    p=np.array(pose['x']).reshape(-1,3);q=np.array(pose['q']).reshape(-1,4);V=X if V is None else V;o=np.zeros_like(V)
    for k in range(3):
        b=bi[:,k];o+=bw[:,k:k+1]*(rot(q[b],V) if delta else rot(q[b],V-C[b])+p[b])
    return o
def turnmat(pose):
    q=np.array(pose['q']).reshape(-1,4);R=np.zeros((len(X),3,3))
    for c in range(3):
        e=np.zeros((len(X),3));e[:,c]=1
        for k in range(3):R[:,:,c]+=bw[:,k:k+1]*rot(q[bi[:,k]],e)
    return R
def normals(P,f=FW):
    n=np.zeros_like(P);c=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]])
    for k in range(3):np.add.at(n,f[:,k],c)
    return n/(np.linalg.norm(n,axis=1)[:,None]+1e-12)
def give(pose): # on a body the leather gives: every side of a cage triangle gets longer by its own factor -> one stretch per triangle of the fine mesh, 3 x 3
    g=PJ.get('give',{}).get(pose.get('who')) if pose['body'] and pose['held'] else None
    if not g:return None
    CF=M['CF'];CF=CF[(CF<len(C)).all(1)];k={(int(a),int(b)):s for a,b,s in g};E=np.stack([C[CF[:,1]]-C[CF[:,0]],C[CF[:,2]]-C[CF[:,0]]],2).astype(float);s=np.array([[k.get((min(a,b),max(a,b)),1.) for a,b in((t[0],t[1]),(t[0],t[2]),(t[1],t[2]))] for t in CF.tolist()])
    q=s**2*np.stack([(E[:,:,0]**2).sum(1),(E[:,:,1]**2).sum(1),((E[:,:,1]-E[:,:,0])**2).sum(1)],1);e1=E[:,:,0]/np.linalg.norm(E[:,:,0],axis=1)[:,None];n=np.cross(E[:,:,0],E[:,:,1]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-15;P=np.stack([e1,np.cross(n,e1)],2)
    A=np.einsum('tcd,tce->tde',P,E);G=np.zeros((len(CF),2,2));G[:,0,0]=q[:,0];G[:,1,1]=q[:,1];G[:,0,1]=G[:,1,0]=(q[:,0]+q[:,1]-q[:,2])/2;Ai=np.linalg.inv(A);w,V=np.linalg.eigh(np.swapaxes(Ai,1,2)@G@Ai);U=(V*np.sqrt(np.clip(w,.25,6))[:,None])@np.swapaxes(V,1,2);T=P@U@np.swapaxes(P,1,2)+n[:,:,None]*n[:,None]
    from scipy.spatial import cKDTree
    return T[cKDTree(C[CF].mean(1)).query(X[F].mean(1))[1]]
def held(pose): # see taut.py: one pair per triangle of the fine mesh
    if not(pose['body'] and pose['held']):return np.zeros(len(F)),np.zeros(len(F))
    from taut import taut;from scipy.spatial import cKDTree
    CF=M['CF'];CF=CF[(CF<len(C)).all(1)].astype(int);a,b=taut(C,CF,np.array(pose['x']).reshape(-1,3)[:len(C)]);i=cKDTree(C[CF].mean(1)).query(X[F].mean(1),k=4)[1];return a[i].mean(1),b[i].mean(1)
def flat(mix=1.,ex=1.,ey=1.,S=None): # each can be one number or one per triangle
    a=AT[F];u,v=a[:,1]-a[:,0],a[:,2]-a[:,0];s=np.sign(u[:,0]*v[:,1]-u[:,1]*v[:,0]);A=np.abs(u[:,0]*v[:,1]-u[:,1]*v[:,0])/2
    P=X[F];A3=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)/2;good=(A/A3>.8)&(A/A3<1.25)
    # each edge has to agree with the 3D mesh too, or the triangle sits on a sheet border
    L2=np.stack([np.linalg.norm(a[:,(k+1)%3]-a[:,k],axis=1) for k in range(3)],1);L3=np.stack([np.linalg.norm(P[:,(k+1)%3]-P[:,k],axis=1) for k in range(3)],1);r=L2/L3;good&=(r.min(1)>.75)&(r.max(1)<1.33)
    e1=P[:,1]-P[:,0];l=np.linalg.norm(e1,axis=1);b0=e1/l[:,None];e2=P[:,2]-P[:,0];x=(e2*b0).sum(1);y=np.linalg.norm(e2-x[:,None]*b0,axis=1)
    dm=np.zeros((len(F),2,2));dm[:,0,0]=l;dm[:,0,1]=x;dm[:,1,1]=y;v=v*np.c_[np.ones(len(s)),s];u=u*np.c_[np.ones(len(s)),s]
    m3=dm.copy();dm[good,:,0]=u[good];dm[good,:,1]=v[good]
    ex,ey,mix=(np.broadcast_to(v,len(F))[:,None] for v in(ex,ey,mix));dm[good,0]*=ex[good];dm[good,1]*=ey[good]
    if (mix<1).any(): # between the cut size and the size it has when worn: the seams of the real one are eased in, not gathered
        G=mix[...,None]*np.swapaxes(dm,1,2)@dm+(1-mix[...,None])*np.swapaxes(m3,1,2)@m3;dm=np.swapaxes(np.linalg.cholesky(G),1,2)
    if S is not None: # dm is upper triangular now: its first direction is the first side of the triangle
        nn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-15;B=np.stack([b0,np.cross(nn,b0)],2);dm=np.einsum('tcd,tce,tef->tdf',B,S@B,dm) if (mix<1).any() else dm
    return dm,np.abs(np.linalg.det(dm))/2,good
def bands(w=.024):
    e=np.sort(np.r_[FW[:,[0,1]],FW[:,[1,2]],FW[:,[2,0]]],1);u,c=np.unique(e,axis=0,return_counts=True);b=np.unique(u[c==1])
    from scipy.spatial import cKDTree
    return cKDTree(X[first][b]).query(X[first])[0]<w
def body(form,lift):
    from skimage.measure import marching_cubes
    f=np.array(form);a,b,ra,rb=f[:,:3],f[:,3:6],f[:,6],f[:,7];lo=np.minimum(a,b).min(0)-.13;hi=np.maximum(a,b).max(0)+.13;h=.006
    g=np.stack(np.meshgrid(*[np.arange(l,u,h) for l,u in zip(lo,hi)],indexing='ij'),-1);sd=np.full(g.shape[:3],9.)
    for i in range(len(f)):
        d=b[i]-a[i];l=(d*d).sum();t=np.clip(((g-a[i])@d)/max(l,1e-10),0,1);sd=np.minimum(sd,np.linalg.norm(g-a[i]-t[...,None]*d,axis=-1)-ra[i]-(rb[i]-ra[i])*t)
    v,fc,_,_=marching_cubes(sd,0.);v=v*h+lo;v[:,1]+=lift;n=np.cross(v[fc[:,1]]-v[fc[:,0]],v[fc[:,2]]-v[fc[:,0]]);vol=(v[fc[:,0]]*n).sum()
    return v,fc if vol>0 else fc[:,::-1]
