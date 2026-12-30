# the sweats without their folds: a shift that presses them smooth, and light without fold shadows.   python flat.py <black|grey> <folder with sheet.npz> [out.npz]
# Here the folds are in the 3D shape itself and in the light per corner (c_on / c_off), not in a sheet. The moving cloth carries a finer sheet of points (sheet.npz, see tools/v5.2/nedo). For every point of it this file gives
#   Xs  n x 3, metres: the sheet itself pressed smooth. New folds are calculated from here, so they come on top and nothing is taken away twice
#   fl  n x 3, metres, rest space, added before skinning (times the wanted share): folded shape -> pressed shape
#   fc  n, 0..1: how much brighter the light would be there without folds.  colour = baked colour * 4^((fc-.5)*share), so .5 = no change, 0 = half, 1 = twice.  The same for strap on (c_on) and off (c_off)
# How: the sheet is a net of springs without the short waves. Waves longer than LC stay (the shape of the legs, seat, waist), shorter ones go. The two hems and the waist are smoothed as closed lines first, so they don't shrink.
import sys,os,re;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from model import *
import scipy.sparse as sp;from scipy.sparse.linalg import splu,spsolve;from scipy.spatial import cKDTree
LC=dict(black=.17,grey=.185)   # the ash pair is a little more rumpled
LO=float(os.environ.get('LO','.5'))
def cot(X,F): # how strongly neighbours hold each other, and the cloth area per point
    n=len(X);W=sp.csr_matrix((n,n));A=np.zeros(n)
    for a,b,c in((0,1,2),(1,2,0),(2,0,1)):
        i,j,k=F[:,a],F[:,b],F[:,c];u=X[i]-X[k];v=X[j]-X[k];cr=np.linalg.norm(np.cross(u,v),axis=1);w=np.clip((u*v).sum(1)/np.maximum(cr,1e-12),.05,5)*.5;W=W+sp.coo_matrix((np.r_[w,w],(np.r_[i,j],np.r_[j,i])),shape=(n,n)).tocsr();np.add.at(A,i,cr/6);np.add.at(A,j,cr/6);np.add.at(A,k,cr/6)
    return sp.diags(np.asarray(W.sum(1)).ravel())-W,np.maximum(A/2*2,1e-9)
def normals(X,F):
    n=np.zeros_like(X);c=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]);[np.add.at(n,F[:,k],c) for k in range(3)];return n/(np.linalg.norm(n,axis=1)[:,None]+1e-12)
def loops(F): # open borders as closed lines of points
    e=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]];k=np.sort(e,1);_,i,c=np.unique(k,axis=0,return_index=True,return_counts=True);e=e[i[c==1]];nx={};[nx.setdefault(a,[]).append(b) for a,b in e];out=[]
    while nx:
        a=next(iter(nx));L=[a]
        while a in nx:
            b=nx[a].pop();
            if not nx[a]:del nx[a]
            a=b
            if a==L[0]:break
            L.append(a)
        out.append(np.array(L))
    return out
def place(Z,bi,bw): # a corner of the model -> its three sheet points and their weights
    m=int(Z['m']);IJ=[(i,j,m-i-j) for i in range(m+1) for j in range(m+1-i)];at={a:k for k,a in enumerate(IJ)};lat=Z['lat'];CF=Z['CF'];d={};
    for t,f in enumerate(CF):d[tuple(sorted(f))]=t
    T=np.array([d.get(tuple(t),-1) for t in np.sort(bi,1)]);w=np.c_[1-bw.sum(1),bw];o=np.argsort(bi,1);wo=np.take_along_axis(w,o,1);W=np.zeros((len(bi),3));ok=T>=0;co=np.argsort(CF[T[ok]],1);tmp=np.zeros((ok.sum(),3));np.put_along_axis(tmp,co,wo[ok],1);W[ok]=np.clip(tmp,0,1);W[ok]/=W[ok].sum(1)[:,None]
    g=W*m;f=np.minimum(np.floor(g+1e-9),m).astype(int);r=g-f;s=f.sum(1);S3=np.zeros((len(bi),3),int);w3=np.zeros((len(bi),3));A=np.zeros((m+1,)*3,int)
    for k,v in at.items():A[k]=v
    E=np.eye(3,dtype=int)
    for lack in(0,1,2):
        q=ok&(m-s==lack)
        for k in range(3):
            if lack==0:c=f[q];wt=np.full(q.sum(),1. if k==0 else 0.)
            elif lack==1:c=f[q]+E[k];wt=r[q][:,k]
            else:c=f[q]+1-E[k];wt=1-r[q][:,k]
            S3[q,k]=lat[T[q],A[c[:,0],c[:,1],c[:,2]]];w3[q,k]=wt
    return S3,w3,ok
def main(wash,folder,out=None):
    Z=np.load(folder+'/sheet.npz');X=Z['X'].astype(float);F=Z['FW'].astype(np.int64);n=len(X);M=Model(wash);L,A=cot(X,F);Mi=sp.diags(1/A);LC_=LC[wash];kc=2*np.pi/LC_
    # 1 closed lines first
    pin=np.zeros(n);P=X.copy()
    for l in loops(F):
        p=X[l];s=np.r_[0,np.linalg.norm(np.diff(np.r_[p,p[:1]],axis=0),axis=1).cumsum()];print('  open line',len(l),'points, %.0f mm, height %.3f'%(s[-1]*1000,p[:,1].mean()))
        if s[-1]<.3:continue
        N=512;u=np.linspace(0,s[-1],N,endpoint=False);q=np.stack([np.interp(u,s,np.r_[p[:,c],p[0,c]]) for c in range(3)],1);f=np.fft.fft(q,axis=0);k=np.abs(np.fft.fftfreq(N,s[-1]/N));f*=(1/(1+(k*LC_*1.1)**6))[:,None];q=np.fft.ifft(f,axis=0).real;P[l]=np.stack([np.interp(s[:-1],np.r_[u,s[-1]],np.r_[q[:,c],q[0,c]]) for c in range(3)],1);pin[l]=1
    # 2 the net: only waves longer than LC pass (sixth order, so the round of a leg is not pulled in)
    B=L@Mi@L@Mi@L/kc**6;G=(sp.diags(A*(1+pin*200))+B).tocsc();Y=splu(G).solve((A*(1+pin*200))[:,None]*np.where(pin[:,None]>0,P,X));big=Y-X;print('  sheet moves mm: median %.1f p95 %.1f most %.1f'%tuple(np.percentile(np.linalg.norm(big,axis=1),[50,95,100])*1000))
    # cloth that lay in a fold at the hem gets its length back: a side may not end up shorter than 70 % (nor longer than 115 %) of what it was. The hem is free to slide down for that
    E_=np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1);E_=np.unique(E_,axis=0);l0=np.linalg.norm(X[E_[:,0]]-X[E_[:,1]],axis=1);dg=np.bincount(E_.ravel(),minlength=n)[:,None];Q=Y.copy()
    nb_=sp.coo_matrix((np.ones(len(E_)*2),(np.r_[E_[:,0],E_[:,1]],np.r_[E_[:,1],E_[:,0]])),shape=(n,n)).tocsr();nb_=sp.diags(1/np.maximum(np.asarray(nb_.sum(1)).ravel(),1))@nb_;inner=pin==0
    for it in range(240):
        d=Q[E_[:,1]]-Q[E_[:,0]];l=np.linalg.norm(d,axis=1)+1e-12;c=np.where(l<LO*l0,LO*l0-l,np.where(l>1.25*l0,1.25*l0-l,0))[:,None]*d/l[:,None]*.5;m=np.zeros_like(Q)
        for k in range(3):m[:,k]=np.bincount(E_[:,1],c[:,k],n)-np.bincount(E_[:,0],c[:,k],n)
        m*=1.6/dg*3;mv=nb_@m;Q=Q+.5*m+.5*mv
        if it<200:hot=np.linalg.norm(Q-Y,axis=1)>2e-4;z=(nb_@Q-Q);Q[hot&inner]+=.15*z[hot&inner]
        Q[:,1]=np.maximum(Q[:,1],.002)
    Y=Q;big=Y-X;r=np.linalg.norm(Y[E_[:,0]]-Y[E_[:,1]],axis=1)/l0;print('  length kept, 0.1%% 1%% 50%% 99%% 99.9%%'%(),np.percentile(r,[.1,1,50,99,99.9]).round(2),'moved mm most %.1f'%(np.linalg.norm(big,axis=1).max()*1000))
    # 3 the real surface has finer folds than the cage: where the legs' corners stand over the sheet, evened out the same way
    q=[q for q in M.parts if q['name']=='shell'];V=np.concatenate([M.space(p) for p in q]);bb=[M.bind(p) for p in q];S3,w3,ok=place(Z,np.concatenate([b[0] for b in bb]),np.concatenate([b[1] for b in bb]));nv=len(V);W=sp.csr_matrix((w3.ravel(),(np.repeat(np.arange(nv),3),S3.ravel())),shape=(nv,n));print('  corners on the sheet',ok.mean())
    N=normals(X,F);Nv=W@N;Nv/=np.linalg.norm(Nv,axis=1)[:,None];off=V-W@X;h=(off*Nv).sum(1);print('  corners stand off the sheet mm',np.percentile(h*1000,[1,25,50,75,99]).round(1))
    Fv=np.concatenate([M.tris(p).astype(np.int64)+sum(x['n'] for x in q[:i]) for i,p in enumerate(q)]);wl=welds(V);av=np.zeros(nv);cr=np.linalg.norm(np.cross(V[Fv[:,1]]-V[Fv[:,0]],V[Fv[:,2]]-V[Fv[:,0]]),axis=1)/6;[np.add.at(av,Fv[:,k],cr) for k in range(3)]
    D=sp.diags(av);hs=splu((W.T@D@W+B*1.+sp.diags(A*1e-4)).tocsc()).solve(W.T@(av*np.clip(h,-.03,.03))+A*1e-4*np.median(h));t=W@big+(W@hs-h)[:,None]*Nv
    # under the cargo pockets the legs are hidden and the shift only carries the pocket: there it is kept very even, or the layers of the flap (half a millimetre apart) would come through each other
    cov=np.zeros(n)
    for p in M.parts:
        if re.match('cargo_flap|flap_|pocket_|snap_',p['name']):a,w,_=place(Z,*M.bind(p));np.add.at(cov,a.ravel(),w.ravel())
    cov=np.clip(cov/2,0,1);kp=1-.98*(W@cov);Dp=sp.diags(av*kp);ev=L@sp.diags((1+400*cov)/A)@L*2e-10
    fl=splu((W.T@Dp@W+sp.diags(A*3e-3)+ev).tocsc()).solve(W.T@((av*kp)[:,None]*t)+(A*3e-3)[:,None]*(big));rest=((t-W@fl)*M_n(M,q)).sum(1);print('  shift mm: median %.1f p95 %.1f p99.9 %.1f most %.1f'%tuple(np.percentile(np.linalg.norm(fl,axis=1),[50,95,99.9,100])*1000),' rest per corner mm rms %.2f p99 %.2f'%(rest.std()*1000,np.percentile(np.abs(rest),99)*1000))
    # 4 the light: the baked light per corner without its short waves. The shadows of pockets, belt and rims are far darker than a fold, they are left out of the average and stay as they are
    q0=q;c=np.concatenate([M.color(p,'c_off').mean(1) for p in q0]);z=np.log(np.maximum(c,.01));u,wi=np.unique(wl,return_inverse=True);nu=len(u);Pu=sp.csr_matrix((np.ones(nv),(np.arange(nv),wi)),shape=(nv,nu));Lv,Av=cot(V[u],wi[Fv][(np.diff(np.sort(wi[Fv],1),axis=1)>0).all(1)]);zu=(Pu.T@z)/np.asarray(Pu.sum(0)).ravel()
    e=np.sort(np.r_[Fv[:,[0,1]],Fv[:,[1,2]],Fv[:,[2,0]]],1);e=np.sort(wi[e],1);ue,cn=np.unique(e,axis=0,return_counts=True);rim=np.unique(ue[cn==1]);d,_=cKDTree(V[u][rim]).query(V[u]);step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));away=step(.004,.014,d)
    kl=2*np.pi/.15;Bv=Lv@sp.diags(1/Av)@Lv/kl**4;k=.05+away;sm=zu
    for _ in range(4):g=sp.diags(Av*k);sm=splu((g+Bv+sp.diags(Av*1e-5)).tocsc()).solve(Av*k*zu+Av*1e-5*np.median(zu));k=(.05+away)*(np.exp(-.5*((zu-sm)/.3)**2)+1e-3)
    r=(sm-zu)*np.exp(-.5*((zu-sm)/.45)**2)*away;r=np.clip(r,-np.log(2),np.log(2))[wi];Wn=W;lr=splu((Wn.T@D@Wn+sp.diags(A*3e-3)+L*3e-7).tocsc()).solve(Wn.T@(av*r));fc=np.clip(.5+lr/np.log(4),0,1);left=r-Wn@lr
    print('  light: baked spread of the short waves %.3f, after %.3f (log), factor 1%%..99%% %.2f..%.2f'%(np.sqrt((av*r**2).sum()/av.sum()),np.sqrt((av*left**2).sum()/av.sum()),*np.exp(np.percentile(lr,[1,99]))))
    np.savez_compressed(out or folder+'/flat.npz',Xs=Y.astype(np.float32),fl=fl.astype(np.float32),fc=fc.astype(np.float32));return fl,fc
def M_n(M,q):return np.concatenate([M.normal(p) for p in q])
if __name__=='__main__':main(*sys.argv[1:4])
