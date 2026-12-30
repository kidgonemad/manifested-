# which folds belong to a moment: what a patch of cloth "feels" (stretch and bending) against every calculated position. Used by pack.py and check.py, and the page does the same.
import os
from cloth import *
import scipy.sparse as sp
e=np.r_[CF[:,[0,1]],CF[:,[1,2]],CF[:,[2,0]]];AD=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(nb,nb)).tocsr();AD.data[:]=1;SM=sp.diags(1/(np.asarray(AD.sum(1)).ravel()+1))@(AD+sp.eye(nb));EE=np.unique(np.sort(e,1),axis=0)
G6=np.array([1,1,1,2,2,2.]);CN0=normals(C.astype(float),CF);sm=lambda a:SM@(SM@a)
def feat(n):a,b=(np.array(t,np.float32).reshape(-1,4)[:nb,:3] for t in PJ['out'][n]['tt']);return np.c_[a,b]
def bend(n): # how the way the cloth faces changes towards its neighbours, 1/m, against the cut piece
    x=np.array(PJ['out'][n]['x']).reshape(-1,3)[:nb];N=normals(x,CF);i,j=EE[:,0],EE[:,1];d=C[j]-C[i];L=np.linalg.norm(d,axis=1);d=d/L[:,None]
    v=x[j]-x[i];l=np.linalg.norm(v,axis=1)+1e-9;k=((N[j]-N[i])*v).sum(1)/l/L-((CN0[j]-CN0[i])*d).sum(1)/L
    A=np.zeros((nb,6));c=np.zeros(nb);q=np.stack([d[:,0]**2,d[:,1]**2,d[:,2]**2,d[:,0]*d[:,1],d[:,0]*d[:,2],d[:,1]*d[:,2]],1)*k[:,None]
    for a in(i,j):np.add.at(A,a,q);np.add.at(c,a,1)
    return A*2/np.maximum(c,1)[:,None]
def mode(n):q=PJ['out'][n];return 2 if not q['held'] else 0 if q['body'] else 1
import numba as nbj
@nbj.njit(cache=True)
def level(d,E,L,lim,n): # neighbours may not be shifted further apart than lim times their distance: pull both together a little, only where it is needed
    for r in range(n):
        c=0
        for e in range(len(E)):
            i,j=E[e];x=d[i,0]-d[j,0];y=d[i,1]-d[j,1];z=d[i,2]-d[j,2];l=np.sqrt(x*x+y*y+z*z);m=lim*L[e]
            if l>m:
                k=(l-m)/l*.5;c+=1
                for q,v in((0,x*k),(1,y*k),(2,z*k)):d[i,q]-=v;d[j,q]+=v
        if not c:break
    return d
SE=np.unique(np.sort(np.r_[FW[:,[0,1]],FW[:,[1,2]],FW[:,[2,0]]],1),axis=0).astype(np.int64);SL=np.linalg.norm(X[SE[:,0]]-X[SE[:,1]],axis=1)
SOFT=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fabrics.json'))).get(os.path.basename(os.path.normpath(D)),{}).get('soft',0);CALM=[];LOW={};WIDE=float(os.environ.get('WIDE','.05'))
def wide(d,w=None): # the wide, even part of a shift, over about 10 cm along the cloth (front and back don't mix)
    w=w or WIDE
    if w not in LOW:
        from scipy.sparse.linalg import splu
        v=1/np.maximum(SL,2e-3)**2;v*=2/np.bincount(SE.ravel(),np.r_[v,v].reshape(2,-1).T.ravel(),nw).mean();A=sp.coo_matrix((np.r_[v,v],(np.r_[SE[:,0],SE[:,1]],np.r_[SE[:,1],SE[:,0]])),(nw,nw)).tocsr();h2=np.mean(SL**2)
        LOW[w]=splu((sp.eye(nw)+w**2/h2*(sp.diags(np.asarray(A.sum(1)).ravel())-A)).tocsc())
    return LOW[w].solve(LOW[w].solve(d))
def poke(y,q,thin=.042): # the cloth that lies on a thin part of the mannequin, a foot or a hand, and 2 cm around it
    c=np.array(q['c1']).reshape(-1,6);r=np.array(q['cR']).reshape(-1,2);m=np.zeros(len(y),bool);P=y-np.array([0,q['lift'],0])
    for k in range(len(c)):
        v=c[k,3:]-c[k,:3];u=np.clip((P-c[k,:3])@v/max(v@v,1e-10),0,1);w=r[k,0]+(r[k,1]-r[k,0])*u;m|=(w<thin)&(np.linalg.norm(P-c[k,:3]-u[:,None]*v,axis=1)<w+.006)
    for _ in range(3):a=m[SE[:,0]].copy();b=m[SE[:,1]].copy();np.logical_or.at(m,SE[:,0],b);np.logical_or.at(m,SE[:,1],a)
    return m
def fill(d,m): # takes the shift in a spot from the cloth around it
    from scipy.sparse.linalg import spsolve
    A=sp.coo_matrix((np.ones(2*len(SE)),(np.r_[SE[:,0],SE[:,1]],np.r_[SE[:,1],SE[:,0]])),(nw,nw)).tocsr();L=sp.diags(np.asarray(A.sum(1)).ravel()+1e-6)-A;i=np.flatnonzero(m);o=np.flatnonzero(~m);d=d.copy();d[i]=spsolve(L[i][:,i].tocsc(),-(L[i][:,o]@d[o]));return d
IRON=float(os.environ.get('IRON',json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fabrics.json'))).get(os.path.basename(os.path.normpath(D)),{}).get('iron',0)));IRONED={}
def iron(y,n): # shiny leather shows every wave of half a millimetre as a ragged patch of light. Where the body holds it tight it is drawn smooth over about 6*IRON; where it has room (crotch, under the seat, behind the knee, at the hand) and at seams and hems it keeps its folds. Only in and out, never along the cloth, and wide round shapes stay as they are
    q=PJ['out'][n]
    if not IRON or not(q['held'] and q['body']):return y
    k=(n,float(np.abs(y).sum()))
    if k not in IRONED:
        from scipy.sparse.linalg import splu
        tw,tl=taut(q);t=np.zeros(nb);c=np.zeros(nb);np.add.at(t,CF.ravel(),np.repeat(tw*tl,3));np.add.at(c,CF.ravel(),1);t=((t/np.maximum(c,1))[bi]*bw).sum(1)
        e=np.sort(np.r_[FW[:,[0,1]],FW[:,[1,2]],FW[:,[2,0]]],1);u,m=np.unique(e,axis=0,return_counts=True);rim=np.zeros(nw);rim[u[m==1].ravel()]=1
        if q['grab']:p=np.array(q['x']).reshape(-1,3)[q['grab'][0]];t*=1-np.exp(-(np.linalg.norm(y-p,axis=1)/.06)**2)
        A=sp.coo_matrix((np.ones(2*len(SE)),(np.r_[SE[:,0],SE[:,1]],np.r_[SE[:,1],SE[:,0]])),(nw,nw)).tocsr();g=np.asarray(A.sum(1)).ravel();mean=sp.diags(1/np.maximum(g,1))@A
        for _ in range(3):rim=np.maximum(rim,mean@rim)
        t=t*(1-np.clip(rim*3,0,1))
        for _ in range(4):t=(t+mean@t)/2
        L=(sp.eye(nw)-mean)*(IRON**2/(np.mean(SL**2)/4));w=np.clip(t,0,1)**2;x=y
        s=splu((sp.eye(nw)+L.T@sp.diags(w)@L).tocsc()).solve(y);N=normals(s);IRONED[k]=y+N*((s-y)*N).sum(1)[:,None]
    return IRONED[k]
def fold(z,n,all=False): # the shift in the cloth's own frame. Where three cage points are twisted against each other the turn can hardly be undone: a little damping keeps the shift small there
    R=turnmat(PJ['out'][n]);g=(iron(z['y'].astype(float),n)-z['x0']).astype(float);d=np.linalg.solve(np.einsum('vji,vjk->vik',R,R)+.01*np.eye(3),1.01*np.einsum('vji,vj->vi',R,g)[...,None])[...,0]
    if not all and WIDE: # folds only: NeDO also lets the whole piece slide down the body by up to 3 cm, and the print would slide along with every pull. Under the hand nothing changes
        s=wide(d);q=PJ['out'][n]
        if q['grab']:p=C[q['grab'][0]];r=np.linalg.norm(X-p,axis=1);s*=(1-np.exp(-(r/.05)**2))[:,None]
        d=d-s
        if SOFT and q['held'] and q['body']: # when a hem is pulled the mannequin's foot can stick through the cloth, and thick cloth then lies round it in a hard ring. Nobody sees a foot on the page
            m=poke(z['y'],q)
            if m.any():d=fill(d,m);d=d+np.clip(3*wide(m*1.,.02),0,1)[:,None]*(wide(d,SOFT)-d)
        if not CALM:CALM.append(np.load(D+'calm.npy')[:,None] if os.path.exists(D+'calm.npy') else None)
        if CALM[0] is not None:d=d*CALM[0] # softer where the cloth is pinched, see calm.py
    l=np.linalg.norm(d,axis=1);d*=np.minimum(1,.05/np.maximum(l,1e-9))[:,None];return level(d,SE,SL,.9,60)
def dist(n,R,F,B,s,sb,r):
    d=np.stack([((F[n]-F[k])**2)@G6/(s*s)+((B[n]-B[k])**2)@G6/(sb*sb) for k in R],1)
    for _ in range(r):d=SM@d
    return d
def pick(n,R,F,B,H): # exactly what folds.js does: nearest positions per patch, helped by the whole piece, smoothed over the neighbours
    d=dist(n,R,F,B,H['s'],H['sb'],H['r']);g=np.minimum(d,30).mean(0)*H['all'];d=d+g-g.min()+np.array([0 if mode(k)==mode(n) else H['pen'] if (mode(k)==2)==(mode(n)==2) else 1e5 for k in R])
    w=np.exp(-.5*(d-d.min(1,keepdims=True)));w/=w.sum(1,keepdims=True)
    for _ in range(2):w=SM@w
    return w
def photo(n,F,B,H,worn=None): # how much of the photo's own creases stays: 1 = untouched
    who=[k for k in(worn or ('worn','worn-m','empty')) if k in F];a=dist(n,who,F,B,H['s'],H['sb'],H['r']).min(1);q=np.clip((a-H['keep'][0])/(H['keep'][1]-H['keep'][0]),0,1);z=1-q*q*(3-2*q);return H['lie']+(1-H['lie'])*z if mode(n)==2 else z*H.get('wear',1) if mode(n)==0 else z
def onto(w,DK):v=sum(bw[:,k:k+1]*w[bi[:,k]] for k in range(3));return np.einsum('vk,kvc->vc',v,DK)
HEAD=dict(s=.008,sb=1.,r=2,ease=.2,all=.5,pen=6.,rest=0.,keep=[5,34],lie=.5,back=.8,mem=.3,fade=20,gain=1.,deep=60)
HEAD.update(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fabrics.json'))).get(os.path.basename(os.path.normpath(D)),{}).get('page',{})) # what the page does differently for this fabric. wear: how much of the photo's creases stays while somebody fills the piece
