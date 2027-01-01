"""build2.py <name> ['{options}']: MetaHuman's own hair in Humanoit's way, second build. About 1,400 fine locks picked from the lines traced in his five photos (bench/dress.npz) so that together they fill his hair as the photos show it;
480 of them are the program's guides, the others hang on the nearest guide. 20,000 followers made here: small bundles that part at the tips, single hairs above, thin loops on the forehead. Roots on the MetaHuman scalp from the
photo's hairline (green.npz) on. Nothing is taken from the shared strands, no SAFE-Hair. -> mh/<name>.npz + <name>_shape.png"""
import sys,json,numpy as np;sys.path.insert(0,'my');from space import *
from scipy.spatial import cKDTree;from scipy import ndimage as nd;from PIL import Image
name=sys.argv[1];O=dict(main=1130,fill=130,up=6.,wide=1.,halo=700,baby=34,split=1.,seed=11);O.update(json.loads(sys.argv[2]) if len(sys.argv)>2 else {})
rg=np.random.default_rng(O['seed']);N=24;NF=20000;NG=480;C=np.array([0,.32,.025]);s=Space();un=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12);ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));u=np.linspace(0,1,N)
z=np.load('bench/dress.npz');P=z['P'].astype(float);kd=z['kind'];hm=z['home'];tone=np.load('bench/tone.npy').reshape(len(P),-1).mean(1);lng=np.linalg.norm(np.diff(P,axis=1),axis=2).sum(1)
q=np.load('mh/scalp.npz');X,I=q['X'].astype(float),q['I'];tc=X[I].mean(1);tn=un(np.cross(X[I[:,1]]-X[I[:,0]],X[I[:,2]]-X[I[:,0]]));m=(tc[:,1]>.20);tc,tn=tc[m],tn[m];tn*=np.sign((tn*(tc-C)).sum(1))[:,None];tt=cKDTree(tc)
def gap(Q):d,i=tt.query(Q,k=3);return ((Q[...,None,:]-tc[i])*tn[i]).sum(-1).mean(-1),un(tn[i].mean(-2))
g=np.load('mh/green.npz')['l0'];SIDE=np.array([(290,264,568),(300,259,572),(320,249,591),(340,242,605),(360,239,614),(380,240,616),(400,237,617),(420,231,622),(440,228,624),(470,226,626)],float)
def inside(uv):
    """how far inside his bare forehead a pixel is (px of the 864 wide front, > 0 = skin in the photo)"""
    x,y=uv[...,0],uv[...,1];o=(x<246)|(x>615);top=np.where(o,1e3,y-np.interp(x,g[:,0],g[:,1]));e=np.minimum(x-np.interp(y,SIDE[:,0],SIDE[:,1],left=264,right=226),np.interp(y,SIDE[:,0],SIDE[:,2],left=568,right=626)-x);return np.where(y<290,np.where(o,-50.,top),np.minimum(e,np.where(o,50.,top)))
VW=['front','v0','v1','v3','v4'];MK={v:s.mask(v)['hair'] for v in VW};sc=MK['front'].shape[1]/864;px=lambda Q:s.to('front',Q)[0]/sc
# ---- 1 which locks
CELL=8
def cells(Q,v):
    uv,_=s.to(v,Q);k=MK[v].shape[1]/864;c=np.floor(uv/k/CELL).astype(int);see=(un(Q-C)@un(s.eye(v)-C))>-.12;h=int(MK[v].shape[0]/k/CELL)+1;w=864//CELL+1;ok=see&(c[...,0]>=0)&(c[...,0]<w)&(c[...,1]>=0)&(c[...,1]<h);return np.where(ok,c[...,1]*w+c[...,0],-1),h,w
cand=np.where(((kd==0)|(kd==1))&(lng>.026)&~((inside(px(P[:,2:]))>4).mean(1)*(P[:,:,2].max(1)>.05)>.06))[0];LST=[[] for _ in range(len(P))];TW=[];D=[];off=0
for v,wv in zip(VW,(3.,1.1,1.,1.,1.1)):
    c,h_,w_=cells(P[cand],v);k=MK[v].shape[1]/864;yy,xx=np.mgrid[0:h_,0:w_];M=nd.map_coordinates(nd.gaussian_filter(MK[v],2*k),[(yy+.5)*CELL*k,(xx+.5)*CELL*k],order=1,mode='constant');inn=M>.45;rim=(nd.distance_transform_edt(inn)<=2.5)&inn
    d=np.where(rim,2.2,2.4);ypx=(yy+.5)*CELL;d=np.where((ypx>515)&(v=='front'),7.,d);d=np.where((ypx>560)&(v!='front'),3.2,d);TW.append(np.where(inn,wv*np.where(rim,2.2,1.),-1.0*wv*(M<.12)).ravel());D.append(np.where(inn,d,1.).ravel())
    for a,i in enumerate(cand):LST[i].append(np.unique(c[a][c[a]>=0])+off)
    off+=h_*w_
aim=P[(kd==0)|(kd==1)][:,3:].reshape(-1,3);aim=aim[rg.choice(len(aim),12000,replace=False)];t3=cKDTree(aim)
for i in cand:LST[i]=np.concatenate(LST[i]+[np.unique(np.concatenate(t3.query_ball_point(P[i,4:],.0032)).astype(int))+off])
TW=np.concatenate(TW+[np.full(len(aim),.35)]);D=np.concatenate(D+[np.full(len(aim),2.)]);cov=np.zeros(len(TW));pre=np.where(hm!=9,1.5,1.)*np.where(kd==1,1.1,1.)*np.where((kd==1)&(hm==0),1.6,1.)
val=lambda i:pre[i]*np.where(TW[LST[i]]>0,TW[LST[i]]*np.maximum(.03,1-cov[LST[i]]/D[LST[i]]),TW[LST[i]]).sum()/(1.+lng[i]/.08);gain=np.full(len(P),-1e9);main=[]
for i in cand:gain[i]=val(i)
while len(main)<O['main']:
    j=int(np.argmax(gain));n_=val(j)
    if n_<gain[j]-1e-9:gain[j]=n_;continue
    gain[j]=-1e9;main.append(j);cov[LST[j]]+=1
print('picked',len(main),'curls',int((kd[main]==1).sum()),'from photos',int((hm[main]!=9).sum()),'| cells empty',round(float((cov[TW>0]<1).mean()),3))
c3=np.where(kd==3)[0];t_=cKDTree(P[c3][:,3:].reshape(-1,3)[::6]);cv=np.zeros(t_.n);fill=[];LL=[np.unique(np.concatenate(t_.query_ball_point(P[i,3:],.009)).astype(int)) for i in c3];g3=np.array([len(l) for l in LL],float)
while len(fill)<O['fill']:
    j=int(np.argmax(g3));n_=np.maximum(0,1-cv[LL[j]]/2.).sum()
    if n_<g3[j]-1e-9:g3[j]=n_;continue
    g3[j]=-1;fill.append(c3[j]);cv[LL[j]]+=1
el=sph(P[c3][:,10]-C)[1];hi=c3[(el>.75)&~np.isin(c3,fill)];fill+=list(rg.choice(hi,min(70,len(hi)),replace=False)) # a dark layer under the crown
# ---- 2 locks that begin at the photo's hairline
line=np.array([(x,y) for x,y in g]+[(a,y) for y,a,b in SIDE[1:]]+[(b,y) for y,a,b in SIDE[1:]])*1.;eye=s.eye('front')
def ground(uv):
    d=s.ray('front',uv*sc);T=np.linspace(.6,1.3,700);out=np.full((len(uv),3),np.nan)
    for a in range(0,len(uv),200):
        Q=eye+d[a:a+200,None]*T[None,:,None];h,_=gap(Q);b=h<0;j=b.argmax(1);k=np.where(b.any(1)&(j>0))[0];h0=h[k,j[k]-1];h1=h[k,j[k]];f=(h0/(h0-h1))[:,None];out[a+k]=Q[k,j[k]-1]*(1-f)+Q[k,j[k]]*f
    return out
ln=line[np.argsort(np.arctan2(line[:,0]-432,480-line[:,1]))];sg=np.r_[0,np.cumsum(np.linalg.norm(np.diff(ln,axis=0),axis=1))]
def along(q_,back):
    pt=np.stack([np.interp(q_,sg,ln[:,0]),np.interp(q_,sg,ln[:,1])],1);tg=np.stack([np.interp(q_+4,sg,ln[:,i])-np.interp(q_-4,sg,ln[:,i]) for i in(0,1)],1);n=un(np.stack([tg[:,1],-tg[:,0]],1));n*=np.sign((n*(pt-np.array([432,420]))).sum(1))[:,None];return pt+n*np.asarray(back)[:,None],un(tg),n
E_=[];c0=np.where((kd==0)&(lng>.030))[0];rt=cKDTree(P[c0][:,0])
for step,b0 in((9.,3.),(12.,17.),(16.,32.)):
    q_=np.arange(step/2,sg[-1],step);q_=q_+rg.uniform(-.5,.5,len(q_))*step;G=ground(along(q_,b0+rg.uniform(-3,4,len(q_)))[0]);G=G[~np.isnan(G[:,0])]
    for p in G:
        d,i=rt.query(p,k=10);i=c0[i[np.argsort(d-lng[c0[i]]*.25)[int(rg.integers(0,3))]]];q=P[i];h,n_=gap(p[None]);d0=p-np.array([0,.318,p[2]]);d0[2]=-.02;d0=un(d0-n_[0]*(d0@n_[0]));t0=np.diff(q,axis=0);l0=np.linalg.norm(t0,axis=1,keepdims=True);w=(1-ss(0,.36,u[1:]))[:,None];t1=un(un(t0)*(1-w)+un(d0*.8+un(t0[3])*.35+.24*n_[0])*w)*l0;E_.append(p+np.r_[np.zeros((1,3)),np.cumsum(t1,0)])
E_=np.array(E_);A=np.concatenate([E_,P[main],P[fill]]);typ=np.r_[np.ones(len(E_)),np.where(kd[main]==1,2,0),np.full(len(fill),3)].astype(int);tn_=np.r_[rg.normal(0,.2,len(E_)),tone[main],tone[fill]-.8]
def apart(Q,d=.0040,n=25):
    R0=Q[:,0].copy();R=R0.copy()
    for _ in range(n):
        pr=cKDTree(R).query_pairs(d,output_type='ndarray');v=R[pr[:,0]]-R[pr[:,1]];l=np.linalg.norm(v,axis=1,keepdims=True)+1e-6;mv=np.zeros_like(R);c=v/l*(d-l)*.3;np.add.at(mv,pr[:,0],c);np.add.at(mv,pr[:,1],-c);mv[typ==1]=0;N_=R+mv;f_=(inside(px(N_))>-O['up']-4)&(N_[:,2]>.045);N_[f_]=R[f_];h,nn=gap(N_);R=N_-nn*h[:,None]
    return Q+(R-R0)[:,None]*(1-ss(0,.45,u))[None,:,None]
def seat(Q,lift=.0004):
    h,n=gap(Q[:,0]);Q=Q-(n*(h+.0006)[:,None])[:,None]*(1-ss(0,.30,u))[None,:,None]
    for _ in range(2):h,n=gap(Q[:,1:]);need=np.clip(lift+.0020*ss(0,.22,u[1:])[None]-h,0,.02);Q[:,1:]+=n*need[...,None]
    return Q
A=seat(apart(A));K=len(A)
# ---- 3 single hairs above the hair, and thin loops on the forehead (drawn in the picture, laid on the skin)
c2=np.where((kd==2)&((inside(px(P))>2).mean(1)<.02))[0];halo=seat(P[rg.choice(c2,min(O['halo'],len(c2)),replace=False)].copy());BB=[]
nl=O['baby']*4;q_=rg.uniform(.10,.90,nl)*sg[-1];p0,tg,nr=along(q_,rg.uniform(0,6,nl))
for i in range(nl):
    side=np.sign(p0[i,0]-432)*(1 if rg.random()<.8 else -1);t_=tg[i]*np.sign(tg[i,0]*side+1e-9);Lp=rg.uniform(60,150);a0=np.arctan2(-nr[i,1],-nr[i,0]);a1=np.arctan2(t_[1],t_[0]);df=(a1-a0+np.pi)%(2*np.pi)-np.pi;a=a0+df*rg.uniform(.0,.55);turn=np.sign(df)*rg.uniform(1.4,3.0);th=a+turn*(u**1.25);st=np.stack([np.cos(th),np.sin(th)],1)*Lp/(N-1);BB.append(p0[i]+np.r_[np.zeros((1,2)),np.cumsum(st[1:],0)])
BB=np.array(BB);G=ground(BB.reshape(-1,2)).reshape(-1,N,3);mx=inside(BB).max(1);okb=~np.isnan(G).any((1,2))&(mx<rg.uniform(26,58,nl))&(mx>13);G=G[okb][:O['baby']];h,n_=gap(G);baby=G+n_*((.0002+.0011*np.sin(np.pi*u**.8))*rg.uniform(.6,1.4,(len(G),1)))[...,None];single=np.concatenate([halo,baby])
# ---- 4 guides: hairline 60, chosen locks in their order, some below, 24 fine ones for the single hairs
e1=np.linspace(0,len(E_)-1,60).astype(int);m1=len(E_)+np.arange(366);f1=len(E_)+len(main)+np.linspace(0,len(fill)-1,30).astype(int);gl=np.r_[e1,m1,f1];isg=np.full(K,-1);isg[gl]=np.arange(len(gl));mid=lambda Q:Q[:,4::4].reshape(len(Q),-1)
tg_=cKDTree(mid(A[gl]));own=np.where(isg>=0,isg,tg_.query(mid(A))[1]);ns=NG-len(gl);nb_=6;hs=halo[np.linspace(0,len(halo)-1,ns-nb_).astype(int)];bs=baby[np.linspace(0,len(baby)-1,nb_).astype(int)];SRC=np.concatenate([A[gl],hs,bs]);ls=len(gl)+np.where(np.arange(len(single))<len(halo),cKDTree(mid(hs)).query(mid(single))[1],ns-nb_+cKDTree(mid(bs)).query(mid(single))[1])
# ---- 5 followers
wd=O['wide']*np.array([.0042,.0036,.0032,.0100])[typ]*np.exp(rg.normal(0,.36,K)).clip(.5,2.1);dp=np.array([.0022,.0018,.0019,.0040])[typ];sh=(wd/wd.mean())**.6*np.array([1.,.95,.95,1.2])[typ];lowz=px(A[:,14]);lz=(lowz[:,1]>500)&(A[:,14,2]>-.045);sh=sh*np.where(lz,1.5,1.);wd=wd*np.where(lz,1.35,1.);nf=NF-len(single);cnt=np.maximum(6,np.floor(sh/sh.sum()*nf).astype(int));d_=nf-cnt.sum();od=np.argsort(-sh);cnt[od[:abs(d_)]]+=np.sign(d_)
F=[];link=[]
for i in range(K):
    c=A[i];t=un(np.gradient(c,axis=0));L=np.linalg.norm(np.diff(c,axis=0),axis=1).sum();out=un(c-C);ax=un(nd.gaussian_filter1d(un(np.cross(t,out)),2,axis=0,mode='nearest'));no=un(np.cross(ax,t));n=cnt[i];nb=int(rg.integers(2,5)) if n>8 else 2;b=rg.integers(0,nb,n);b[0]=0
    ba=(np.arange(nb)+.5+rg.uniform(-.3,.3,nb))/nb-.5;rg.shuffle(ba);bb=rg.uniform(-.5,.5,nb);fi=rg.uniform(0,6.28,nb);am=rg.uniform(.025,.085,nb)*L*O['split'];bt=rg.normal(-.03,.06,nb);ph=rg.uniform(0,6.28,(nb,2));ba[0]*=.3;bb[0]*=.3;am[0]*=.4;bt[0]=0
    sa,sb=rg.normal(0,1,(2,n));r1,r2=rg.uniform(-.5,.5,(2,n));lo=(rg.random(n)<.10)*1.;u0=rg.uniform(.25,.7,n)[:,None];la=rg.normal(0,1,(n,2))*rg.uniform(.0015,.0050,(n,1));pq=rg.uniform(0,6.28,(n,2))
    if isg[i]>=0:sa[0]=sb[0]=r1[0]=r2[0]=lo[0]=0;ba[0]=bb[0]=am[0]=0;ph[0]=0
    root=1-ss(0,.28,u);free=1-root;part=ss(.45,1,u);R=np.array([.0062,.0045,.0060,.0100])[typ[i]]
    a=(ba[b][:,None]*wd[i]*(1-.35*part)+wd[i]*.18*np.sin(u*6+ph[b,0][:,None])*(b>0)[:,None]*1.)*free+(am[b]*np.cos(fi[b]))[:,None]*part+r1[:,None]*R*root+sa[:,None]*(.00026+.00030*part)*free
    d=(bb[b][:,None]*dp[i])*free+(am[b]*np.sin(fi[b]))[:,None]*part*.7+r2[:,None]*R*.25*root+sb[:,None]*(.00024+.00028*part)*free
    lv=np.clip((u[None]-u0)/(1-u0),0,1)**1.3*lo[:,None];a+=lv*(la[:,:1]+.0012*np.sin(u*9+pq[:,:1]));d+=lv*(abs(la[:,1:])+.0010*np.sin(u*8+pq[:,1:]))
    ut=np.clip(u[None]*(1+np.minimum(.0,bt[b]+rg.normal(-.03,.045,n)*(np.arange(n)>0))[:,None]),0,1)*(N-1);f0=np.floor(ut).astype(int).clip(0,N-2);fr=(ut-f0)[...,None];at=lambda V:V[f0]*(1-fr)+V[f0+1]*fr
    F.append(at(c)+at(ax)*a[...,None]+at(no)*d[...,None]);link+=[own[i]]*n
F=seat(np.concatenate(F),.0002);link=np.array(link);st=np.r_[0,np.cumsum(cnt)[:-1]];first=st[gl]
# ---- 6 nothing on bare forehead: such hairs begin anew, freely along the hairline
e=inside(px(F))+O['up'];fr_=F[:,:,2]>.045;drop=((e[:,0]>-rg.gamma(1.3,1.3,len(F)))&fr_[:,0])|((np.where(fr_[:,1:],e[:,1:],-99).max(1)>rg.gamma(1.5,2.,len(F)))&(rg.random(len(F))>.010));drop[first]=False;jj=np.where(drop)[0]
nn_=2600;RT=ground(along(rg.uniform(0,sg[-1],nn_),np.where(rg.random(nn_)<.12,rg.uniform(-3,3,nn_),2+rg.gamma(1.7,7.,nn_)))[0]);RT=RT[~np.isnan(RT[:,0])];kp=np.where(~drop)[0];near=cKDTree(F[kp][:,1]).query(RT,k=30)[1];pk=rg.integers(0,len(RT),len(jj));ch=near[pk,rg.integers(0,30,len(jj))];B_=F[kp[ch]];link[jj]=link[kp[ch]];stop=rg.uniform(.3,.7,len(jj))[:,None]
F[jj]=B_+(RT[pk]+rg.normal(0,.0006,(len(jj),3))-B_[:,0])[:,None]*(1-ss(0,1,u[None]/stop))[...,None]+(rg.normal(0,.0007,(len(jj),1,3))*ss(.1,.6,u)[None,:,None]);F[jj]=seat(F[jj],.0002);print('begun anew at the hairline',len(jj))
def fall(F):
    """beside the brows the hairs run down and back along the edge, as in the photo, not towards the face"""
    uv=px(F[:,0]);z_=(F[:,0,2]>.02)&(uv[:,1]>292)&(uv[:,1]<500);e_=inside(uv);w0=np.where(z_&(e_>-46),ss(292,330,uv[:,1])*(1-ss(16,46,-e_)),0);i=np.where(w0>.01)[0];Q=F[i];h,n=gap(Q[:,0]);dn=np.array([0,-.80,-.60])+rg.normal(0,.16,(len(i),3));dn=un(dn-n*(dn*n).sum(1)[:,None])+n*.05;d=np.diff(Q,axis=1);l=np.linalg.norm(d,axis=2,keepdims=True);w=((1-ss(.10,.55,u[1:]))[None]*w0[i][:,None])[...,None];t=un(un(d)*(1-w)+dn[:,None]*w)*l;F[i]=Q[:,:1]+np.concatenate([np.zeros((len(i),1,3)),np.cumsum(t,1)],1);F[i]=seat(F[i],.0002);return i
it=fall(F);e=inside(px(F[it]))*(F[it][:,:,2]>.03);bad=np.where(e.max(1)>3)[0];good=np.where(e.max(1)<=1)[0];keepb=~np.isin(it[bad],first);bad=bad[keepb];c_=cKDTree(F[it[good]][:,0]).query(F[it[bad]][:,0],k=8)[1][np.arange(len(bad)),rg.integers(0,8,len(bad))];F[it[bad]]=F[it[good[c_]]]+rg.normal(0,.0006,(len(bad),1,3));link[it[bad]]=link[it[good[c_]]];F[it[bad]]=seat(F[it[bad]],.0002);print('temple hairs laid down and back',len(it),'moved',len(bad))
fine=it[(inside(px(F[it][:,0]))>-16)&~np.isin(it,first)];F=np.concatenate([F,single]);link=np.r_[link,ls];link[fine]=len(gl)+cKDTree(mid(hs)).query(mid(F[fine]))[1]; SRC[:len(gl)]=F[first];gw=np.r_[np.clip(100*np.exp(rg.normal(0,.20,len(gl))),62,150),np.full(ns-nb_,50),np.full(nb_,125)].round().astype(int);assert len(F)==NF and link.max()<NG and np.isfinite(F).all()
gt=np.r_[typ[gl],np.full(ns,4)];gtone=np.r_[tn_[gl],np.full(ns,-9)];r=np.load('mh/reg.npz');to=lambda Q:(Q.reshape(-1,3)@r['R'].T*float(r['k'])+r['o']).reshape(Q.shape);np.savez(f'mh/{name}.npz',src=to(SRC).astype('f4'),fibers=to(F).astype('f4'),links=link,typ=gt,tone=gtone,gw=gw,my=F.astype('f4'));print('locks',K,'followers a lock',np.percentile(cnt,[5,50,95]),'single',len(halo),'forehead',len(baby),'length mm',(np.percentile(np.linalg.norm(np.diff(F,axis=1),axis=2).sum(1),[5,50,95])*1000).round())
# ---- 7 against the photo's hair shape, without rendering
row=[]
for v in VW:
    k=MK[v].shape[1]/864;see=(un(F-C)@un(s.eye(v)-C))>-.2;Q=np.concatenate([F[:,:-1]*(1-f)+F[:,1:]*f for f in(0,.33,.67)],1).reshape(-1,3);vs=np.concatenate([see[:,:-1]]*3,1).ravel();uv=(s.to(v,Q)[0]/k/2).astype(int);h_,w_=int(MK[v].shape[0]/k/2),432;m=vs&(uv[:,0]>=0)&(uv[:,0]<w_)&(uv[:,1]>=0)&(uv[:,1]<h_);I_=np.zeros((h_,w_));np.add.at(I_,(uv[m,1],uv[m,0]),1.);I_=nd.gaussian_filter(I_,.9);M=nd.zoom(MK[v],(h_/MK[v].shape[0],w_/MK[v].shape[1]),order=1)>.5;deep=nd.distance_transform_edt(M)>5;H1=I_>.5;print(v,'covered %.3f, thin %.3f'%((M&H1).sum()/M.sum(),(deep&(I_<1.2)).sum()/deep.sum()),end=' | ');a=np.zeros((560,432,3),'u1');b=a[:min(560,h_)];x=np.clip(I_*28,0,255)[:560];b[...]=np.stack([x,x,x],-1);b[(M&~H1)[:560]]=(230,60,40);b[(~M&H1)[:560]]=b[(~M&H1)[:560]]//2+np.array([20,60,127],'u1');row.append(a)
Image.fromarray(np.concatenate(row,1)).save(f'mh/{name}_shape.png');print()
