# what a patch of cloth "feels": stretch (6 numbers) and bending (how the way it faces changes towards its neighbours, 6 numbers), both seen from the cloth itself
from folds import *
CX=C.astype(float);cf=M['CF'];EE=np.unique(np.sort(e,1),axis=0)
CN0=normals(CX,cf)
def bend(n):
    p=PJ['out'][n];x=np.array(p['x']).reshape(-1,3);N=normals(x,cf);i,j=EE[:,0],EE[:,1];d=CX[j]-CX[i];L=np.linalg.norm(d,axis=1);d/=L[:,None]
    v=x[j]-x[i];l=np.linalg.norm(v,axis=1)+1e-9;k=((N[j]-N[i])*v).sum(1)/l/L-((CN0[j]-CN0[i])*d).sum(1)/L   # 1/m along this edge
    A=np.zeros((nb,6));c=np.zeros(nb);q=np.stack([d[:,0]**2,d[:,1]**2,d[:,2]**2,d[:,0]*d[:,1],d[:,0]*d[:,2],d[:,1]*d[:,2]],1)*k[:,None]
    for a in(i,j):np.add.at(A,a,q);np.add.at(c,a,1)
    return A*2/c[:,None]

def mode(n):q=PJ['out'][n];return 2 if not q['held'] else 0 if q['body'] else 1
