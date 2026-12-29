# any piece as NeDO sees it: the fine sheet out of sheet.py, laid where the live cloth is
import json,os,numpy as np
D=os.environ['PIECE']+'/';M=np.load(D+'sheet.npz');PJ=json.load(open(D+'poses.json'));X,FW,bi,bw,C,CF=M['X'],M['FW'],M['bi'],M['bw'],M['C'],M['CF'];nw,nb=len(X),len(C);NAMES=PJ['order']
if os.path.exists(D+'flat.npz'):X=np.load(D+'flat.npz')['Xs'].astype(float) # a piece whose photo creases are part of its shape (the sweats): folds start from its smooth surface
def turned(): # some cages have single triangles that face the other way than their neighbours; walk over the cloth and find them
    d={};go=np.full(len(CF),-1)
    for t,f in enumerate(CF.tolist()):
        for a,b in((f[0],f[1]),(f[1],f[2]),(f[2],f[0])):d.setdefault((min(a,b),max(a,b)),[]).append((t,a<b))
    to=[[] for _ in CF]
    for v in d.values():
        if len(v)==2:(p,x),(q,y)=v;to[p].append((q,x==y));to[q].append((p,x==y))
    for s in range(len(CF)):
        if go[s]>=0:continue
        go[s]=0;Q=[s]
        for t in Q:
            for q,o in to[t]:
                if go[q]<0:go[q]=go[t]^o;Q.append(q)
        if sum(go[t] for t in Q)*2>len(Q):
            for t in Q:go[t]^=1
    return np.flatnonzero(go==1)
TURN=turned();FW=FW.copy()
if len(TURN):q=np.isin(np.arange(len(FW))//(len(FW)//len(CF)),TURN);FW[q]=FW[q][:,[0,2,1]]
def rot(q,v):t=2*np.cross(q[...,:3],v);return v+q[...,3:]*t+np.cross(q[...,:3],t)
def quat(pose):return np.array(pose['q']).reshape(-1,4)
def skin(pose):
    p=np.array(pose['x']).reshape(-1,3);q=quat(pose);o=np.zeros_like(X)
    for k in range(3):b=bi[:,k];o+=bw[:,k:k+1]*(rot(q[b],X-C[b])+p[b])
    return o
def turnmat(pose):
    q=quat(pose);R=np.zeros((nw,3,3))
    for c in range(3):
        e=np.zeros((nw,3));e[:,c]=1
        for k in range(3):R[:,:,c]+=bw[:,k:k+1]*rot(q[bi[:,k]],e)
    return R
def normals(P,f=FW):
    n=np.zeros_like(P);c=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]])
    for k in range(3):np.add.at(n,f[:,k],c)
    return n/(np.linalg.norm(n,axis=1)[:,None]+1e-12)
def give(pose): # on a body the fabric gives: every side of a cage triangle gets longer by its own factor -> one stretch per cage triangle, 3 x 3, in its plane
    g=(PJ.get('XW') or {}).get(pose.get('who') or '') if pose['body'] and pose['held'] else None
    if not g:return None
    k={(int(a),int(b)):s for a,b,s in g['give']};E=np.stack([C[CF[:,1]]-C[CF[:,0]],C[CF[:,2]]-C[CF[:,0]]],2).astype(float);s=np.array([[k.get((min(a,b),max(a,b)),1.) for a,b in((t[0],t[1]),(t[0],t[2]),(t[1],t[2]))] for t in CF.tolist()])
    q=s**2*np.stack([(E[:,:,0]**2).sum(1),(E[:,:,1]**2).sum(1),((E[:,:,1]-E[:,:,0])**2).sum(1)],1);e1=E[:,:,0]/np.linalg.norm(E[:,:,0],axis=1)[:,None];n=np.cross(E[:,:,0],E[:,:,1]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-15;P=np.stack([e1,np.cross(n,e1)],2)
    A=np.einsum('tcd,tce->tde',P,E);G=np.zeros((len(CF),2,2));G[:,0,0]=q[:,0];G[:,1,1]=q[:,1];G[:,0,1]=G[:,1,0]=(q[:,0]+q[:,1]-q[:,2])/2;Ai=np.linalg.inv(A);w,V=np.linalg.eigh(np.swapaxes(Ai,1,2)@G@Ai);U=(V*np.sqrt(np.clip(w,.25,6))[:,None])@np.swapaxes(V,1,2)
    return P@U@np.swapaxes(P,1,2)+n[:,:,None]*n[:,None]
def taut(pose): # worn: how much the body holds the cloth, 0 loose .. 1 stretched. Per cage triangle, across and along the piece. In the bend of a knee or under the seat it has room along the leg, that is where worn cloth folds
    if not(pose['body'] and pose['held']):return np.zeros(len(CF)),np.zeros(len(CF))
    from scipy.spatial import cKDTree
    ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));p=np.array(pose['x']).reshape(-1,3);A=np.stack([C[CF[:,1]]-C[CF[:,0]],C[CF[:,2]]-C[CF[:,0]]],2).astype(float);B=np.stack([p[CF[:,1]]-p[CF[:,0]],p[CF[:,2]]-p[CF[:,0]]],2)
    n=np.cross(A[:,:,0],A[:,:,1]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-15;up=np.array([0,1.,0])-n*n[:,1:2];up/=np.linalg.norm(up,axis=1)[:,None]+1e-9;F=B@np.linalg.pinv(A);long=np.linalg.norm(np.einsum('tcd,td->tc',F,up),axis=1);wide_=np.linalg.norm(np.einsum('tcd,td->tc',F,np.cross(up,n)),axis=1)
    f=CF.copy();f[TURN]=f[TURN][:,[0,2,1]];N=np.zeros((nb,3));c=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
    for k in range(3):np.add.at(N,f[:,k],c)
    N/=np.linalg.norm(N,axis=1)[:,None]+1e-12;T=cKDTree(p);Z=np.zeros(nb)
    for i,Q in enumerate(T.query_ball_point(p,.075)): # hollow or round, up and down the piece
        q=np.array(Q);d=p[q]-p[i];l=np.linalg.norm(d,axis=1);o=(l>.03)&(np.abs(d[:,1])>.8*l)&(N[q]@N[i]>.3);Z[i]=(2*(d[o]@N[i])/l[o]**2).mean() if o.sum()>2 else 0
    for i in range(3):Z=np.array([Z[q].mean() for q in T.query_ball_point(p,.03)])
    hollow=ss(Z,1.,6.)[CF].mean(1);return ss(wide_,1.,1.05),(1-(1-ss(long,.99,1.04))*(1-ss(wide_,1.03,1.25)))*(1-hollow)   # cloth that is stretched round the leg gets shorter along it
def flat(ex,ey,S=None): # cut size: a little wider and longer than it hangs, that is where folds come from
    a,b,c=X[FW[:,0]],X[FW[:,1]],X[FW[:,2]];u,v=b-a,c-a
    if S is not None:S=np.repeat(S,len(FW)//len(CF),0);u,v=np.einsum('tcd,td->tc',S,u),np.einsum('tcd,td->tc',S,v)
    n=np.cross(u,v);A=np.linalg.norm(n,axis=1);n/=A[:,None];up=np.array([0,1.,0])-n*n[:,1:2];l=np.linalg.norm(up,axis=1);s=l<.05;up[s]=u[s];up/=np.linalg.norm(up,axis=1)[:,None];h=np.cross(up,n)
    dm=np.stack([np.stack([(u*h).sum(1)*ex,(v*h).sum(1)*ex],1),np.stack([(u*up).sum(1)*ey,(v*up).sum(1)*ey],1)],1);det=np.linalg.det(dm);dm[det<0,0]*=-1
    return dm,np.abs(det)/2
def border(least=.25): # points along real hems and openings; the small gaps some cages have in the middle of the cloth are none
    import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc
    e=np.sort(np.r_[FW[:,[0,1]],FW[:,[1,2]],FW[:,[2,0]]],1);u,c=np.unique(e,axis=0,return_counts=True);u=u[c==1];k,l=cc(sp.coo_matrix((np.ones(len(u)),(u[:,0],u[:,1])),(nw,nw)));L=np.bincount(l[u[:,0]],np.linalg.norm(X[u[:,0]]-X[u[:,1]],axis=1),k);return np.unique(u[L[l[u[:,0]]]>least])
def body(pose):
    from skimage.measure import marching_cubes
    c1=np.array(pose['c1']).reshape(-1,6);r=np.array(pose['cR']).reshape(-1,2);a,b,ra,rb=c1[:,:3],c1[:,3:],r[:,0],r[:,1];lo=np.minimum(a,b).min(0)-.2;hi=np.maximum(a,b).max(0)+.2;h=.008
    g=np.stack(np.meshgrid(*[np.arange(l,u,h) for l,u in zip(lo,hi)],indexing='ij'),-1).astype(np.float32);sd=np.full(g.shape[:3],9.,np.float32)
    for i in range(len(r)):
        d=(b[i]-a[i]).astype(np.float32);l=max((d*d).sum(),1e-10);t=np.clip(((g-a[i].astype(np.float32))@d)/l,0,1);sd=np.minimum(sd,np.linalg.norm(g-a[i].astype(np.float32)-t[...,None]*d,axis=-1)-ra[i]-(rb[i]-ra[i])*t)
    v,fc,_,_=marching_cubes(sd,0.);v=v*h+lo;v[:,1]+=pose["lift"];n=np.cross(v[fc[:,1]]-v[fc[:,0]],v[fc[:,2]]-v[fc[:,0]]);vol=(v[fc[:,0]]*n).sum();return v,fc if vol>0 else fc[:,::-1]
