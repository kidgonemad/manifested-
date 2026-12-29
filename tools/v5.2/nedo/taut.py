# worn: how much the body holds the cloth, 0 loose .. 1 stretched, per cage triangle: across the piece, and along it.
# Stretched cloth has no room for folds, and what hanging or the floor has bent into it is pulled out. In the bend of a knee or under the seat there is room along the leg: that is where worn cloth folds
import numpy as np
from scipy.spatial import cKDTree
def taut(C,CF,p,flip=()):
    ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));side=lambda P,f:np.stack([P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]],2).astype(float);A,B=side(C,CF),side(p,CF);nb=len(C)
    n=np.cross(A[:,:,0],A[:,:,1]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-15;up=np.array([0,1.,0])-n*n[:,1:2];up/=np.linalg.norm(up,axis=1)[:,None]+1e-9;F=B@np.linalg.pinv(A)
    along,across=(np.linalg.norm(np.einsum('tcd,td->tc',F,v),axis=1) for v in(up,np.cross(up,n)))
    f=CF.copy();f[flip]=f[flip][:,[0,2,1]] if len(flip) else f[flip];N=np.zeros((nb,3));c=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
    for k in range(3):np.add.at(N,f[:,k],c)
    N/=np.linalg.norm(N,axis=1)[:,None]+1e-12;T=cKDTree(p);Z=np.zeros(nb)
    for i,Q in enumerate(T.query_ball_point(p,.075)): # hollow or round, up and down the piece
        q=np.array(Q);d=p[q]-p[i];l=np.linalg.norm(d,axis=1);o=(l>.03)&(np.abs(d[:,1])>.8*l)&(N[q]@N[i]>.3);Z[i]=(2*(d[o]@N[i])/l[o]**2).mean() if o.sum()>2 else 0
    for _ in range(3):Z=np.array([Z[q].mean() for q in T.query_ball_point(p,.03)])
    return ss(across,1.,1.05),(1-(1-ss(along,.99,1.04))*(1-ss(across,1.03,1.25)))*(1-ss(Z,1.,6.)[CF].mean(1))   # cloth that is stretched round the body gets shorter along it
