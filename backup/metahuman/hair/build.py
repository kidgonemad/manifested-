"""build.py [name]: MetaHuman's own hair in Humanoit's way. 480 locks picked from the lines traced in his photos (bench/dress.npz), 20,000 followers made here in small bundles, roots on the MetaHuman scalp from the photo's
hairline (green.npz) on. -> mh/<name>.npz (guides, fibers in the editor's standing pose); pack.mjs makes the .hair"""
import sys,json,numpy as np;sys.path.insert(0,'my');from space import *
from scipy.spatial import cKDTree;from scipy import ndimage as nd
name=sys.argv[1] if len(sys.argv)>1 else 'a1';O=dict(main=345,fill=80,up=6,wide=1.,edge=0.);O.update(json.loads(sys.argv[2]) if len(sys.argv)>2 else {})
rg=np.random.default_rng(11);N=24;NF=20000;C=np.array([0,.32,.025]);s=Space();un=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12);ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
z=np.load('bench/dress.npz');P=z['P'].astype(float);kd=z['kind'];hm=z['home'];tone=np.load('bench/tone.npy').reshape(len(P),-1).mean(1)
q=np.load('mh/scalp.npz');X,I=q['X'].astype(float),q['I'];tc=X[I].mean(1);tn=un(np.cross(X[I[:,1]]-X[I[:,0]],X[I[:,2]]-X[I[:,0]]));m=(tc[:,1]>.20);tc,tn=tc[m],tn[m];tn*=np.sign((tn*(tc-C)).sum(1))[:,None];tt=cKDTree(tc)
def gap(Q):
    d,i=tt.query(Q,k=3);return ((Q[...,None,:]-tc[i])*tn[i]).sum(-1).mean(-1),un(tn[i].mean(-2))
# ---- the photo's hairline: x -> y of the first skin below the hair, and the side edges beside the brows (pixels of the 864x1152 front)
g=np.load('mh/green.npz')['l0'];SIDE=np.array([(290,264,568),(300,259,572),(320,249,591),(340,242,605),(360,239,614),(380,240,616),(400,237,617),(420,231,622),(440,228,624),(470,226,626)],float)
def inside(uv):
    """how far inside his bare forehead a pixel is (px, > 0 = skin in the photo)"""
    x,y=uv[...,0],uv[...,1];top=y-np.interp(x,g[:,0],g[:,1],left=1e4,right=1e4);top=np.where((x<246)|(x>615),1e3,top);l=x-np.interp(y,SIDE[:,0],SIDE[:,1],left=264-(290-280)*0,right=226);r=np.interp(y,SIDE[:,0],SIDE[:,2],left=568,right=626)-x
    e=np.minimum(l,r);return np.where(y<290,np.where((x<246)|(x>615),-50,top),np.minimum(e,np.where((x<246)|(x>615),50,top)))*1.
sc=s.cam['front']['size'][0]/864 if s.cam['front']['size'][0]>900 else 1.;px=lambda Q:s.to('front',Q)[0]/sc
# ---- 1 the locks: chosen so that together they fill his hair as the five photos show it (cells of the picture, the outline counts more) and its surface in space
VW=['front','v0','v1','v3','v4'];MK={v:s.mask(v)['hair'] for v in VW};CELL=9;lng=np.linalg.norm(np.diff(P,axis=1),axis=2).sum(1)
def cells(Q,v,both=False):
    """numbers of the picture cells each curve crosses on the side that this photo sees (or at its outline); 9 px of an 864 px wide picture"""
    uv,_=s.to(v,Q);W=MK[v].shape[1];k=W/864;c=np.floor(uv/k/CELL).astype(int);e=un(s.eye(v)-C);see=(un(Q-C)@e)>-.12;H_=int(MK[v].shape[0]/k/CELL)+1;w=864//CELL+1;good=see&(c[...,0]>=0)&(c[...,0]<w)&(c[...,1]>=0)&(c[...,1]<H_);return np.where(good,c[...,1]*w+c[...,0],-1),(H_,w)
TW=[];off=0;LST=[[] for _ in range(len(P))];cand=np.where(((kd==0)|(kd==1))&(lng>.030)&~((inside(px(P[:,2:]))>4).mean(1)*(P[:,:,2].max(1)>.05)>.06))[0]
for v,wv in zip(VW,(3.,1.,1.,1.,1.)):
    c,(h_,w_)=cells(P[cand],v);k=MK[v].shape[1]/864;yy,xx=np.mgrid[0:h_,0:w_];M=nd.map_coordinates(nd.gaussian_filter(MK[v],2*k),[(yy+.5)*CELL*k,(xx+.5)*CELL*k],order=1,mode='constant');inn=M>.5;rim_=(nd.distance_transform_edt(inn)<=2.5)&inn;TW.append(np.where(inn,wv*np.where(rim_,2.6,1.),-1.2*wv*(M<.15)).ravel())
    for a,i in enumerate(cand):q_=np.unique(c[a][c[a]>=0]);LST[i].append(q_+off)
    off+=h_*w_
aim=P[(kd==0)|(kd==1)][:,3:].reshape(-1,3);aim=aim[rg.choice(len(aim),12000,replace=False)];t3=cKDTree(aim)
for i in cand:LST[i]=np.concatenate(LST[i]+[np.unique(np.concatenate(t3.query_ball_point(P[i,4:],.0045)).astype(int))+off])
TW=np.concatenate(TW+[np.full(len(aim),.35)]);cov=np.zeros(len(TW));DEC=np.array([1.,.45,.2,.08,.03]+[0.]*40);gain=np.full(len(P),-1.);main=[]
pre=np.where(hm!=9,1.5,1.)*np.where(kd==1,1.15,1.);val=lambda i:pre[i]*(np.where(TW[LST[i]]>0,TW[LST[i]]*DEC[np.minimum(cov[LST[i]],44).astype(int)],TW[LST[i]])).sum()/(1.+lng[i]/.08)
for i in cand:gain[i]=val(i)
while len(main)<O['main']:
    j=int(np.argmax(gain));n_=val(j)
    if n_<gain[j]-1e-9:gain[j]=n_;continue
    gain[j]=-9;main.append(j);cov[LST[j]]+=1
print('cells filled per photo',[round(float((cov[a:b][TW[a:b]>0]>0).mean()),2) for a,b in zip(np.r_[0,np.cumsum([((MK[v].shape[0]*864//MK[v].shape[1])//CELL+1)*(864//CELL+1) for v in VW])][:-1],np.cumsum([((MK[v].shape[0]*864//MK[v].shape[1])//CELL+1)*(864//CELL+1) for v in VW]))],'curls',int((kd[main]==1).sum()))
c0=np.where((kd==0)&(lng>.030))[0];c3=np.where(kd==3)[0];t_=cKDTree(P[c3][:,3:].reshape(-1,3)[::6]);cv=np.zeros(t_.n);fill=[];LL=[np.unique(np.concatenate(t_.query_ball_point(P[i,3:],.012)).astype(int)) for i in c3];g3=np.array([len(l) for l in LL],float)
while len(fill)<O['fill']:
    j=int(np.argmax(g3));n_=np.array([1,.3,.05]+[0]*60)[cv[LL[j]].astype(int)].sum()
    if n_<g3[j]-1e-9:g3[j]=n_;continue
    g3[j]=-1;fill.append(c3[j]);cv[LL[j]]+=1
# locks that begin at the hairline: every 5 mm along the green line one, led like the traced lock that begins nearest
line=[(x,y) for x,y in g]+[(a,y) for y,a,b in SIDE[1:]]+[(b,y) for y,a,b in SIDE[1:]];line=np.array(line)*1.
def ground(uv):
    d=s.ray('front',uv*sc);e=s.eye('front');T=np.linspace(.6,1.3,1400);out=np.full((len(uv),3),np.nan)
    for i in range(len(uv)):
        Q=e+d[i]*T[:,None];h,_=gap(Q);a=np.where(h<0)[0]
        if len(a):out[i]=Q[a[0]]
    return out
G0=ground(line);okl=~np.isnan(G0[:,0]);G0=G0[okl];line=line[okl];keep=[0]
for i in np.argsort(np.arctan2(G0[:,0],G0[:,1]-.30)):
    if min(np.linalg.norm(G0[i]-G0[j]) for j in keep)>.0050:keep.append(i)
G0=G0[keep];rt=cKDTree(P[c0][:,0]);print('hairline locks',len(G0),'| locks',len(main),len(fill))
E_=[]
for p in G0:
    d,i=rt.query(p,k=6);i=i[np.argmax(lng[c0[i]]-d*2)];q=P[c0[i]].copy();a=np.linspace(0,1,N)[:,None];h,n_=gap(p[None]);d0=p-np.array([0,.318,p[2]]);d0[2]=-.02;d0=un(d0-n_[0]*(d0@n_[0]));t0=np.diff(q,axis=0);l0=np.linalg.norm(t0,axis=1,keepdims=True);b0=1-ss(0,.42,a[1:]);t1=un(un(t0)*(1-b0)+un(d0+.30*n_[0])*b0)*l0;E_.append(p+np.r_[np.zeros((1,3)),np.cumsum(t1,0)])
E_=np.array(E_);A=np.concatenate([P[main],E_,P[fill]]);typ=np.r_[np.where(kd[main]==1,2,0),np.ones(len(E_)),np.full(len(fill),3)].astype(int);tn_=np.r_[tone[main],np.zeros(len(E_)),tone[fill]-1]
if len(A)>480:cut=len(A)-480;k0=np.where(typ==3)[0][-cut:];A=np.delete(A,k0,0);tn_=np.delete(tn_,k0);typ=np.delete(typ,k0)
while len(A)<480:i=int(rg.integers(len(main)));A=np.r_[A,P[main[i]][None]+rg.normal(0,.002,3)];typ=np.r_[typ,0];tn_=np.r_[tn_,tone[main[i]]]
# ---- 2 roots on this head's scalp, nothing under the skin
def seat(Q,lift=.0004):
    h,n=gap(Q[:,0]);u=np.linspace(0,1,N);Q=Q-(n*(h+.0006)[:,None])[:,None]*(1-ss(0,.30,u))[None,:,None]
    for _ in range(2):
        h,n=gap(Q[:,1:]);need=np.clip(lift+.0022*ss(0,.22,u[1:])[None]-h,0,.02);Q[:,1:]+=n*need[...,None]
    return Q
def apart(Q,d=.0068,n=40):
    R0=Q[:,0].copy();R=R0.copy();fr=typ!=1
    for _ in range(n):
        t=cKDTree(R);pr=t.query_pairs(d,output_type='ndarray');v=R[pr[:,0]]-R[pr[:,1]];l=np.linalg.norm(v,axis=1,keepdims=True)+1e-6;mv=np.zeros_like(R);c=v/l*(d-l)*.3;np.add.at(mv,pr[:,0],c);np.add.at(mv,pr[:,1],-c);mv[~fr]=0;N_=R+mv;f_=(inside(px(N_))>-O['up']-4)&(N_[:,2]>.045);N_[f_]=R[f_];h,nn=gap(N_);R=N_-nn*h[:,None]
    u=np.linspace(0,1,N);return Q+(R-R0)[:,None]*(1-ss(0,.45,u))[None,:,None],np.linalg.norm(R-R0,axis=1)
A,mvd=apart(A);print('roots moved apart mm 50/95 %',np.percentile(mvd*1000,[50,95]).round(1));A=seat(A)
# ---- 3 followers: bundles of 5 to 7 hairs, three to six bundles a lock; wide at the scalp, together from a quarter of the way on, thin at the tip
wd=O['wide']*np.array([.0085,.0065,.0055,.018])[typ]*rg.uniform(.8,1.25,480);dp=np.array([.0042,.0024,.0030,.005])[typ];share=np.array([1.,.8,.8,1.1])[typ];cnt=np.maximum(10,np.floor(share/share.sum()*NF).astype(int));cnt[np.argsort(-share)[:NF-cnt.sum()]]+=1
u=np.linspace(0,1,N);F=[];link=[];src=[]
for i in range(480):
    c=A[i];t=un(np.gradient(c,axis=0));L=np.linalg.norm(np.diff(c,axis=0),axis=1).sum();out=un(c-C);ax=np.cross(t,out);ax=un(nd.gaussian_filter1d(un(ax),2,axis=0,mode='nearest'));no=un(np.cross(ax,t));n=cnt[i];nb=max(3,int(round(n/rg.uniform(6,10))));b=rg.integers(0,nb,n);b[0]=0
    ba=(np.argsort(rg.random(nb))+.5+rg.uniform(-.3,.3,nb))/nb-.5;bb=rg.uniform(-.5,.5,nb);ph=rg.uniform(0,6.28,(nb,3));bt=rg.normal(0,.035,nb);ba[0]=bb[0]=0;bt[0]=0
    sa=rg.normal(0,1,n);sb=rg.normal(0,1,n);r1=rg.uniform(-.5,.5,n);r2=rg.uniform(-.5,.5,n);sa[0]=sb[0]=r1[0]=r2[0]=0;loose=(rg.random(n)<.05)*1.;loose[0]=0;pq=rg.uniform(0,6.28,(n,2))
    root=1-ss(0,.30,u);end=1-.62*ss(.55,1,u);wave=np.sin(u*5.5+ph[b,0][:,None])*.22*ss(.1,.5,u);wide={0:1.5,1:1.35,2:1.6,3:1.1}[typ[i]]
    a=(ba[b][:,None]+wave)*end*(1-root)+(r1[:,None]*wide)*root+sa[:,None]*(.055+.16*loose[:,None]*ss(.2,.8,u))*(1-root)*(1-.5*ss(.6,1,u)); d=(bb[b][:,None]*end)*(1-root)+r2[:,None]*root*.3+sb[:,None]*.09*(1-root)
    a+=loose[:,None]*.35*np.sin(u*7+pq[:,0][:,None])*ss(.2,.7,u);d+=loose[:,None]*.6*np.sin(u*6+pq[:,1][:,None])*ss(.2,.7,u)
    ut=np.clip(u[None]*(1+np.minimum(0,bt[b]+rg.normal(-.02,.03,n)*(np.arange(n)>0))[:,None]),0,1)*(N-1);f0=np.floor(ut).astype(int).clip(0,N-2);fr=(ut-f0)[...,None];at=lambda V:V[f0]*(1-fr)+V[f0+1]*fr
    F.append(at(c)+at(ax)*(a*wd[i])[...,None]+at(no)*(d*dp[i])[...,None]);link+=[i]*n;src.append(F[-1][0])
F=seat(np.concatenate(F),.0002);link=np.array(link);first=np.r_[0,np.cumsum(cnt)[:-1]]
# ---- 4 the photo's hairline: no root and no strand on bare forehead; a few single hairs may
front=F[:,0,2]>.045;e=inside(px(F))+O['up'];rootin=(e[:,0]>-rg.gamma(1.3,1.3,len(F)))&front;over=(np.where(F[:,1:,2]>.045,e[:,1:],-99).max(1)>rg.gamma(1.5,2.,len(F)))&(rg.random(len(F))>.012);drop=rootin|over;drop[first]=False
# the hairs taken off the forehead begin anew, freely along the photo's hairline: dense a little behind it, single ones at it; each soon joins the lock it stands next to
ln=line[np.argsort(np.arctan2(line[:,0]-432,480-line[:,1]))];sg=np.r_[0,np.cumsum(np.linalg.norm(np.diff(ln,axis=0),axis=1))];nn_=1400;q_=rg.uniform(0,sg[-1],nn_);pt=np.stack([np.interp(q_,sg,ln[:,0]),np.interp(q_,sg,ln[:,1])],1);tg=np.stack([np.interp(q_+4,sg,ln[:,0])-np.interp(q_-4,sg,ln[:,0]),np.interp(q_+4,sg,ln[:,1])-np.interp(q_-4,sg,ln[:,1])],1);nrm=un(np.stack([tg[:,1],-tg[:,0]],1));nrm*=np.sign((nrm*(pt-np.array([432,420]))).sum(1))[:,None]
back=np.where(rg.random(nn_)<.16,rg.uniform(-3,3,nn_),2+rg.gamma(1.6,5.,nn_));pt=pt+nrm*(back+O['edge'])[:,None];RT=ground(pt);RT=RT[~np.isnan(RT[:,0])];jj=np.where(drop)[0];pickr=rg.integers(0,len(RT),len(jj));e1=np.where(typ==1)[0];te=cKDTree(A[e1][:,0]);u=np.linspace(0,1,N)
keepf=np.where(~drop)[0];tk=cKDTree(F[keepf][:,1]);D_,near=tk.query(RT,k=24);R_=RT[pickr]+rg.normal(0,.0006,(len(jj),3));ch=near[pickr,rg.integers(0,24,len(jj))];B_=F[keepf[ch]];link[jj]=link[keepf[ch]];stop=rg.uniform(.35,.75,len(jj))[:,None]
F[jj]=B_+(R_-B_[:,0])[:,None]*(1-ss(0,1,u[None]/stop))[...,None]+(rg.normal(0,.0007,(len(jj),1,3))*ss(.1,.6,u)[None,:,None]);F[jj]=seat(F[jj],.0002)
print('fibers moved off the forehead',int(drop.sum()),'of',len(F));e=inside(px(F));print('roots inside by px 50/95/99 %',np.percentile(e[(F[:,0,2]>.045)][:,0],[50,95,99]).round(1))
r=np.load('mh/reg.npz');to=lambda Q:(Q.reshape(-1,3)@r['R'].T*float(r['k'])+r['o']).reshape(Q.shape);np.savez(f'mh/{name}.npz',src=to(F[first]).astype('f4'),fibers=to(F).astype('f4'),links=link,typ=typ,tone=tn_,my=F.astype('f4'));L=np.linalg.norm(np.diff(F,axis=1),axis=2).sum(1)*1000;print('length mm',np.percentile(L,[5,50,95]).round(),'finite',np.isfinite(F).all())

# ---- how it fills the photo's shape, without rendering: share of the photo's hair covered, share of mine outside it
def fillof(F,v):
    k=MK[v].shape[1]/864;Q=np.concatenate([F[:,:-1],F[:,1:]*.5+F[:,:-1]*.5],1).reshape(-1,3);uv,_=s.to(v,Q);uv=(uv/k/2).astype(int);h_,w_=int(MK[v].shape[0]/k/2),432;m=(uv[:,0]>=0)&(uv[:,0]<w_)&(uv[:,1]>=0)&(uv[:,1]<h_);I_=np.zeros((h_,w_));np.add.at(I_,(uv[m,1],uv[m,0]),1.);I_=nd.gaussian_filter(I_,.8)>.55
    M=nd.zoom(MK[v],(h_/MK[v].shape[0],w_/MK[v].shape[1]),order=1)>.5;return M,I_
from PIL import Image
row=[]
for v in VW:M_,I_=fillof(F,v);far=nd.distance_transform_edt(~M_)>3;print(v,'photo hair covered %.2f'%(M_&I_).sum().__truediv__(M_.sum()),'| mine outside %.3f'%((I_&far).sum()/M_.sum()),end='  ');h_=560;im=np.zeros((h_,432,3),'u1');a=im[:min(h_,M_.shape[0])];MM,II=M_[:h_],I_[:h_];a[MM&II]=(90,90,90);a[MM&~II]=(230,60,40);a[~MM&II]=(60,140,255);row.append(im)
Image.fromarray(np.concatenate(row,1)).save(f'mh/{name}_shape.png');print()
