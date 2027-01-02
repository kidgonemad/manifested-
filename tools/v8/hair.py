from common import *
from scipy.spatial import cKDTree
from PIL import Image
rng=np.random.default_rng(7);O=S+'mine/';P=np.load(S+'dec/face_new.npz')['P'];ok=fpos[:,1]>1.47
sc,ro,tr=rigid(his[h2g][ok],P[ok]);print('head map',sc,np.degrees(np.arccos(min(1,(np.trace(ro)-1)/2))),'err mm',1e3*np.abs(sc*his[h2g][ok]@ro.T+tr-P[ok]).max())
mp=lambda x:sc*x@ro.T+tr
def load(level,l):
  B_=V+'engine/src/hair/hair_'+level;H_=json.load(open(B_+'.json'));b_=open(B_+'.bin','rb').read();b_=gzip.decompress(b_) if b_[:2]==b'\x1f\x8b' else b_
  L=H_['layers'][l];n,K=L['n'],L['K'];t,o,c=L['parts']['raw'];D=np.frombuffer(b_,'<'+{'int16':'i2'}[t],c,o).reshape(K,3,n).astype(np.int64)
  a=np.zeros((K,3,n),np.int64);a[0]=D[0];d=D[1].copy();a[1]=a[0]+d
  for k in range(2,K):d=d+D[k];a[k]=a[k-1]+d
  t,o,c=L['parts']['wid'];return (a.transpose(2,0,1)*H_['q']+np.array(H_['centre'])),np.frombuffer(b_,'<u2',c,o)*1e-8
W_,wid=load('light','scalp');W_=mp(W_)[rng.permutation(len(W_))];n=len(W_);print('hair',n,W_.shape,'width um',wid.mean()*1e6,'from',W_.min((0,1)),W_.max((0,1)))
K=16
def resample(x,K):
  u=np.linspace(0,x.shape[1]-1,K);i=np.minimum(u.astype(int),x.shape[1]-2);f=(u-i)[None,:,None];return x[:,i]*(1-f)+x[:,i+1]*f
X=resample(W_,K).astype(np.float32);G=2700
# guides spread evenly over the roots
root=X[:,0];order=rng.permutation(n);cell=np.floor(root/.0029).astype(int);_,first=np.unique(cell[order],axis=0,return_index=True);g=order[first];print('cells',len(g))
g=rng.permutation(g)[:G] if len(g)>=G else np.r_[g,rng.choice(np.setdiff1d(np.arange(n),g),G-len(g),replace=False)];Gd=X[g]
T_=np.empty_like(Gd);T_[:,1:-1]=Gd[:,2:]-Gd[:,:-2];T_[:,0]=Gd[:,1]-Gd[:,0];T_[:,-1]=Gd[:,-1]-Gd[:,-2];T_/=np.linalg.norm(T_,axis=2,keepdims=True)+1e-12
d=Gd[:,1]-Gd[:,0];l=np.hypot(d[:,0],d[:,2])+1e-12;N=np.stack([-d[:,2]/l,0*l,d[:,0]/l],1);U=np.empty_like(Gd)
for k in range(K):
  N=N-(N*T_[:,k]).sum(1,keepdims=True)*T_[:,k];N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;U[:,k]=N
Vv=np.cross(T_,U)
# each strand takes the guide it resembles most
c=cKDTree(Gd[:,0]).query(root,k=8)[1];best=np.full(n,1e9);own=np.zeros(n,int)
for j in range(8):
  gi=c[:,j];dx=X-Gd[gi];dv=dx-dx[:,:1];e=np.linalg.norm(dv,axis=2).mean(1)+.6*np.abs((dx[:,0]*T_[gi,0]).sum(1))+.15*np.linalg.norm(dx[:,0],axis=1);b_=e<best;best[b_]=e[b_];own[b_]=gi[b_]
mate=c[np.arange(n),rng.integers(1,8,n)];d0=root-Gd[own,0]
ro3=np.stack([(d0*U[own,0]).sum(1),(d0*Vv[own,0]).sum(1),(d0*T_[own,0]).sum(1)],1);km=K*2//3;dm=X[:,km]-Gd[own,km];off=np.stack([(dm*U[own,km]).sum(1),(dm*Vv[own,km]).sum(1)],1);ln=np.linalg.norm(off,axis=1,keepdims=True);off*=np.minimum(1,.004/np.maximum(ln,1e-9))
wave=np.zeros((n,5),'<f4');wave[:,0]=rng.uniform(.0002,.0007,n);wave[:,1]=rng.uniform(.5,1.3,n);wave[:,2]=rng.uniform(.5,1.3,n);wave[:,3:]=rng.uniform(0,6.28,(n,2))
arrs={'still':Gd.astype('<f4'),'own':own.astype('<u2'),'mate':mate.astype('<u2'),'beta':rng.uniform(0,.12,(n,1)).astype('<f4'),'root':ro3.astype('<f4'),'off':off.astype('<f4'),'wave':wave,'cut':(rng.uniform(0,.18,n)).astype('<f4'),'lo':np.ones((G,K),'<f4')}
lo_=X.min((0,1))-.001;un=float((X.max((0,1))-lo_).max()+.002)/65535;arrs['pts']=np.round((X-lo_)/un).astype('<u2');ptlo=[*map(float,lo_),un]
tie=np.array([0,1.6,-.05,0,0,1,.01],'<f4');arrs['tie']=tie
pad=lambda b_:b_+b'\0'*(-len(b_)%4)
at=0;meta={};body=b''
ty={'<f4':'float32','<u2':'uint16'}
for k_,v in arrs.items():
  b_=pad(v.tobytes());meta[k_]={'type':'float32' if v.dtype==np.dtype('<f4') else 'uint16','shape':list(v.shape),'at':at};at+=len(b_);body+=b_
head={'k':K,'ka':K,'bend':K,'guides':G,'hairs':n,'frames':1,'fps':60.0,'tied':False,'centre':W_.mean((0,1)).round(5).tolist(),'color':[.014,.0088,.0066],'room':.7,'keyShare':.85,'tip':[.6,8,-1000],'sheen':[.95,1,1.28],'wisp':[5000,1.05,.7,.14],'radius':5.5e-5,'ptlo':ptlo,'arrays':meta}
j_=json.dumps(head).encode();j_+=b' '*(-len(j_)%4);open(O+'hair/his.bin','wb').write(len(j_).to_bytes(4,'little')+j_+body)
# brows and goatee, pinned to the skin
c_=F['parts'][0]['coarse'];src=b64(c_['src'],'<u2').astype(int);uv=b64(c_['uv'],'<u2').reshape(-1,2)/65535.;it=b64(c_['idx'],'<u2').reshape(-1,3).astype(int)
im=np.asarray(Image.open(V+'head/him/skin.webp').convert('L')).astype(float)/255;S_=im.shape[0]
tv=P[src[it]];tu=uv[it];nr=np.cross(tv[:,1]-tv[:,0],tv[:,2]-tv[:,0]);ar=np.linalg.norm(nr,axis=1)/2;cen=tv.mean(1);ch=P[src];chin=ch[(np.abs(ch[:,0])<.004)&(ch[:,2]>.1)];print('front middle y',chin[:,1].min(),'uv dir',np.corrcoef(uv[:,1],ch[:,1])[0,1])
flip=np.corrcoef(uv[:,1],ch[:,1])[0,1]>0;lum=lambda q:im[np.clip(((1-q[:,1]) if flip else q[:,1])*S_,0,S_-1).astype(int),np.clip(q[:,0]*S_,0,S_-1).astype(int)]
mouth=P[np.array(F['mouth']['lip'])].mean(0);print('mouth',mouth)
def sample(box,n,dark):
  i=np.where((cen[:,2]>.06)&box(cen-mouth)&(nr[:,2]>-1))[0];p=ar[i]/ar[i].sum();q=rng.choice(i,n,p=p);a=rng.random((n,2));f_=a.sum(1)>1;a[f_]=1-a[f_];w=np.c_[1-a.sum(1),a];uvq=np.einsum('nk,nkc->nc',w,tu[q]);L_=lum(uvq);keep=rng.random(n)<np.clip((dark-L_)/.16,0,1);return q[keep],w[keep]
lipv=set(F['lips']['v'])
q1,w1=sample(lambda d:(np.abs(d[:,0])<.034)&(d[:,1]<-.011)&(d[:,1]>-.062),9000,.36)
q2,w2=sample(lambda d:(np.abs(d[:,0])<.034)&(d[:,1]>.0035)&(d[:,1]<.017),9000,.38)
print('goatee',len(q1),'mustache',len(q2));take=lambda q,w,n:(lambda s:(q[s],w[s]))(rng.permutation(len(q))[:n]);q1,w1=take(q1,w1,3200);q2,w2=take(q2,w2,900)
SEG=5;tri_,wt,offs,rad=[],[],[],[]
def add(f3,w,pts,r):
  a,b_,c__=P[f3[:,0]],P[f3[:,1]],P[f3[:,2]];I=b_-a;I/=np.linalg.norm(I,axis=1,keepdims=True);n_=np.cross(I,c__-a);n_/=np.linalg.norm(n_,axis=1,keepdims=True);m_=np.cross(n_,I);o_=w[:,:1]*a+w[:,1:2]*b_+w[:,2:]*c__
  dl=(pts-o_[:,None]);loc=np.stack([(dl*e[:,None]).sum(2) for e in(I,m_,n_)],2)*1e3*(1/F['headScale']);tri_.append(f3);wt.append(w[:,1:]);offs.append(loc);rad.append(np.broadcast_to(r,(len(f3),SEG+1)))
def grow(q,w,dirf,ln,lift,r0):
  f3=src[it[q]];nn=nr[q]/np.linalg.norm(nr[q],axis=1,keepdims=True);o_=np.einsum('nk,nkc->nc',w,tv[q]);dr=dirf(o_-mouth)+rng.normal(0,.16,(len(q),3));dr-=(dr*nn).sum(1,keepdims=True)*nn;dr/=np.linalg.norm(dr,axis=1,keepdims=True);L_=(ln*rng.uniform(.6,1.15,len(q)))[:,None,None];s=np.linspace(0,1,SEG+1)[None,:,None]
  curl=rng.normal(0,.12,(len(q),1,3))*s*s;pts=o_[:,None]+L_*(s*dr[:,None]+lift*np.sin(s*1.9)*nn[:,None]+curl);add(f3,w,pts-nn[:,None]*.0002,r0*np.array([1,1,.95,.85,.65,.25]))
grow(q1,w1,lambda d:np.stack([d[:,0]*6,-np.ones(len(d)),0*d[:,0]+.1],1),.0062,.42,.036)
grow(q2,w2,lambda d:np.stack([np.sign(d[:,0])*1.1,-np.full(len(d),.75),0*d[:,0]],1),.0045,.3,.033)
Br,bw=load('full','brows');Br=resample(mp(Br),SEG+1);print('brows',len(Br))
# his brow hairs: nearest place on the skin; a few more like them
Br=np.concatenate([Br]+[Br+rng.normal(0,[.0009,.0005,0],(len(Br),3))[:,None] for _ in range(3)]);fc=np.where(cen[:,2]>.03)[0];KT=cKDTree(cen[fc]);nb=KT.query(Br[:,0],k=6)[1];bd=np.full(len(Br),9.);bq=np.zeros(len(Br),int);bw_=np.zeros((len(Br),3))
for j in range(6):
  t_=fc[nb[:,j]];a,b_,c__=tv[t_,0],tv[t_,1],tv[t_,2];v0,v1,v2=b_-a,c__-a,Br[:,0]-a;dd=lambda x,y:(x*y).sum(1);d00,d01,d11,d20,d21=dd(v0,v0),dd(v0,v1),dd(v1,v1),dd(v2,v0),dd(v2,v1);de=d00*d11-d01*d01;v=(d11*d20-d01*d21)/de;w=(d00*d21-d01*d20)/de;bb=np.clip(np.c_[1-v-w,v,w],0,1);bb/=bb.sum(1,keepdims=True);e=np.linalg.norm(np.einsum('nk,nkc->nc',bb,tv[t_])-Br[:,0],axis=1);k_=e<bd;bd[k_]=e[k_];bq[k_]=t_[k_];bw_[k_]=bb[k_]
print('brow hair off the skin mm',np.percentile(bd*1e3,[50,95]));o_=np.einsum('nk,nkc->nc',bw_,tv[bq]);add(src[it[bq]],bw_,Br+(o_-Br[:,0])[:,None],np.array([.034,.036,.036,.032,.025,.012]))
f=json.load(open(O+'face/face_v4.json'));tri_=np.concatenate(tri_);wt=np.concatenate(wt);offs=np.concatenate(offs);rad=np.concatenate(rad);e64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode();sm=float(np.abs(offs).max())
f['brow']={**F['brow'],'n':len(tri_),'seg':SEG,'scale':sm,'rmax':.1,'tri':e64(tri_.astype('<u2')),'w':e64(np.round(wt*65535).astype('<u2')),'o':e64(np.round(offs/sm*32767).astype('<i2')),'r':e64(np.round(rad/.1*255).astype('u1')),'color':[.012,.0078,.006]}
json.dump(f,open(O+'face/face_v4.json','w'));print('pinned hairs',len(tri_))
a=open(S+'dec/app0.js').read()
def swap(x,y):
  global a
  assert a.count(x)==1,(x,a.count(x));a=a.replace(x,y)
swap(',w0.layers.disableAll()','');swap('tied:"bun.bin"','tied:"his.bin"');swap('C===yt.tied&&Pl(w0),','');swap('seen:C!==yt.tied?null:we()?"bun_seen.bin":"bun_seen_all.bin"','seen:null');swap('"hair/bun.bin"]','"hair/his.bin"]')
swap('uniform sampler2D uNeckW; uniform vec3 uLo','uniform highp sampler2D uExact; uniform sampler2D uNeckW; uniform vec3 uLo')
swap('  outP = uvec4(uvec3(clamp((x - uLo)','  x = texelFetch(uExact, ivec2(id % 2048, id / 2048), 0).xyz; outP = uvec4(uvec3(clamp((x - uLo)')
m_=__import__('re').search(r'uNeckW:\{value:(\w+)\}',a);swap(m_[0],m_[0]+',uExact:{value:(()=>{let q=i.pts,c=i.ptlo,n=q.length/3,H=Math.ceil(n/2048),v=new Float32Array(2048*H*4);for(let j=0;j<n;j++)for(let e=0;e<3;e++)v[4*j+e]=c[e]+c[3]*q[3*j+e];return y(v,2048,H)})()}')
swap('ot=[0,1.5455,.0383,.064,.085,.071]','ot=[0,1.608,.038,.058,.078,.066]');swap('[0,1.559,.031]','[0,1.625,.031]')
swap('color:[.042,.0301,.0232],sheen:[.86,.94,1.23]','color:[.02,.0125,.0085],sheen:[1.02,.97,.92]')
open(O+'app.js','w').write(a)
