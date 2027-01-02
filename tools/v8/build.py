import shutil,os,sys
from cl import *
from scipy.spatial import cKDTree
from PIL import Image
O=S+'mine/';os.makedirs(O,exist_ok=True)
if not os.path.exists(O+'app.js'):shutil.copytree(S+'him_site',O,dirs_exist_ok=True)
z=np.load(S+'dec/shape.npz');new,Jn,Sc,used=z['new'],z['J'],z['S'],z['used'];sz=float(z['k'])
i=np.where(used)[0][::5];KT=cKDTree(rest[i]);dis=new-rest
def near(P,k=10):  # how the flesh there moved
  d,j=KT.query(P,k=k);w=1/(d+.002)**2;w/=w.sum(-1,keepdims=True);return np.einsum('...k,...kc->...c',w,dis[i[j]])
b=bytearray(raw)
def put(name,v):t,o,n=R['bins'][name];b[o:o+np.dtype(T[t]).itemsize*n]=np.ascontiguousarray(v.astype(T[t])).tobytes()
put('rest',new);open(O+'data/body.bin','wb').write(b);r=json.loads(json.dumps(R));rd=lambda a:np.round(a,6).tolist()
def drop(f):
  if os.path.exists(O+f):os.remove(O+f)
drop('data/body.bin.json')
r['J']=rd(Jn);child={}
ax=np.array(R['axis'])
for j,p in enumerate(par):
  if p>=0:child.setdefault(p,[]).append(j)
for j in range(64):
  c=[q for q in child.get(j,[])]
  if len(c)==1:
    u,v=J[c[0]]-J[j],Jn[c[0]]-Jn[j];u/=np.linalg.norm(u);v/=np.linalg.norm(v)
    if abs(u@ax[j])>.99:r['axis'][j]=rd(v*np.sign(u@ax[j]))
for t in r['toes']:t['pivot']=rd(np.array(t['pivot'])+near(np.array([t['pivot']]))[0])
for key in('capsules','occ'):
  for c in r[key]:
    a0,b0=np.array(c['a']),np.array(c['b'])
    for e,ra in(('a','ra'),('b','rb')):
      q=np.array(c[e]);d=np.linalg.norm(rest[i]-q,axis=1);w=np.exp(-((d-d.min())/.03)**2);w/=w.sum();cen=w@rest[i];s=np.sqrt((w@((new[i]-w@new[i])**2).sum(1))/(w@((rest[i]-cen)**2).sum(1)))
      c[ra]=round(c[ra]*float(s),5);c[e]=rd(q+w@dis[i])
r['collar']['rest']=rd(np.array(R['collar']['rest'])*np.linalg.norm(Jn[33]-Jn[32])/np.linalg.norm(J[33]-J[32]))
json.dump(r,open(O+'data/rig.json','w'))
# clothes: cut again for him
x=C['x'].reshape(-1,3).astype(float);bd=C['bodyDrape'].reshape(-1,3).astype(float);bv=C['bv'];dd=dis[bv];K2=cKDTree(bd)
d,j=K2.query(x,k=14);w=1/(d+.004)**2;w/=w.sum(1,keepdims=True);mv=np.einsum('nk,nkc->nc',w,dd[j])
E2=C['E'].reshape(-1,2)
for _ in range(12):
  a=np.zeros_like(mv);n=np.zeros(len(mv));np.add.at(a,E2[:,0],mv[E2[:,1]]);np.add.at(a,E2[:,1],mv[E2[:,0]]);np.add.at(n,E2[:,0],1);np.add.at(n,E2[:,1],1);mv=.5*mv+.5*a/np.maximum(n,1)[:,None]
x2=x+mv;Tt=C['T'].reshape(-1,3)
def loc(x):
  e1,e2=x[Tt[:,1]]-x[Tt[:,0]],x[Tt[:,2]]-x[Tt[:,0]];u=e1/np.linalg.norm(e1,axis=1,keepdims=True);nn=np.cross(e1,e2);ar=np.linalg.norm(nn,axis=1);nn/=ar[:,None];v=np.cross(nn,u)
  return np.stack([np.stack([(e1*u).sum(1),(e2*u).sum(1)],1),np.stack([(e1*v).sum(1),(e2*v).sum(1)],1)],1),ar/2
A0,a0=loc(x);A1,a1=loc(x2);B0=C['Tb'].reshape(-1,2,2).astype(float)
G=A1@np.linalg.inv(A0);U,_,Vt=np.linalg.svd(G);Rr=U@Vt
B1=np.linalg.inv(A1)@Rr@A0@B0;rat=a1/a0;print('cloth cut larger by',np.percentile(rat,[5,50,95]))
W={k:np.array(v) for k,v in C.items()};W['x']=x2;W['Tb']=B1;W['Ta']=C['Ta']*rat;W['Tm']=(C['Tm'].reshape(-1,4)*rat[:,None]);W['bodyDrape']=bd+dd
lenr=lambda q:np.linalg.norm(x2[q[:,0]]-x2[q[:,1]],axis=1)/np.linalg.norm(x[q[:,0]]-x[q[:,1]],axis=1)
bE=C['bE']  # edges of the band: which edges
print('band',bE.max(),len(E2));W['bL']=C['bL']*lenr(E2[bE])
out=bytearray(open(S+'dec/tank_shorts.bin','rb').read())
for k,(t,o,l) in h_['arrays'].items():
  dt={'Float32Array':'<f4','Int32Array':'<i4','Uint32Array':'<u4'}[t];out[off+o:off+o+4*l]=np.ascontiguousarray(W[k].astype(dt)).tobytes()
open(O+'cloth/tank_shorts.bin','wb').write(out);drop('cloth/tank_shorts.bin.json')
# face
f=json.loads(json.dumps(F));e64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
off_=fpos-rest[bi];P=new[bi]+off_*0;f['pos']=e64(P.astype('<f4'));dP=P-fpos;KF=cKDTree(fpos)
eyeof=[]
for e in(0,1):
  i_=b64(F['eyeV'][e],'<u2').astype(int);s_,_,t_=rigid(fpos[i_],P[i_]);c=np.array(F['eyes'][e]);eyeof.append(s_);f['eyes'][e]=rd(np.r_[s_*c[:3]+(P[i_].mean(0)-s_*fpos[i_].mean(0)),c[3:]*s_])
print('eyes',eyeof,f['eyes'])
ea=f['ear'];q=b64(ea['pos'],'<i2').reshape(-1,3)/32767*ea['s']+np.array(ea['c']);dist,jj=KF.query(q,k=60);w=1/(dist+.006)**2;w/=w.sum(1,keepdims=True);q2=np.zeros_like(q)
for sd in(-1,1):
  v=q[:,0]*sd>0;cc=q[v].mean(0);n_=np.argsort(np.linalg.norm(fpos-cc,axis=1))[:900];sc,ro,tr=rigid(fpos[n_],P[n_]);far=sc*q[v]@ro.T+tr;loc_=q[v]+np.einsum('nk,nkc->nc',w[v],dP[jj[v]]);g_=np.clip(dist[v][:,:1]/.012,0,1);q2[v]=loc_*(1-g_)+far*g_;print('ear',sd,'%.3f'%sc)
ea['c']=((q2.min(0)+q2.max(0))/2).tolist();ea['s']=float(np.abs(q2-np.array(ea['c'])).max());ea['pos']=e64(np.round((q2-np.array(ea['c']))/ea['s']*32767).astype('<i2'))
for d in f['dense']:
  an=d['anchor'];q0=(np.array(d['lo'])+np.array(d['hi']))/2;j_=KF.query(q0,k=400)[1];j_=j_[fpos[j_][:,2]>.05];s_,_,_=rigid(fpos[an],P[an]);s_=float(np.clip(s_,.85,1.02));c0,c1=fpos[an].mean(0),P[an].mean(0)
  d['lo']=rd(s_*(np.array(d['lo'])-c0)+c1);d['hi']=rd(s_*(np.array(d['hi'])-c0)+c1);print(d['name'],d['up'],'%.3f'%s_)
json.dump(f,open(O+'face/face_v4.json','w'));np.savez(S+'dec/face_new.npz',P=P,dP=dP)
print({k:v for k,v in F['ear'].items() if not isinstance(v,(str,list)) or len(v)<8});
# skin
if 1:
  pass
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);enc=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-9,None)**(1/2.4)-.055)
hi=Image.open(V+'head/him/skin.webp').convert('RGB');a=np.asarray(hi).copy()
n=a.shape[0];k=int(n*.06);  # corners hold our closed lid pictures
for s in(slice(0,int(n*.12)),slice(int(n*.88),n)):a[:k,s]=a[k+4,s]
from scipy.ndimage import gaussian_filter as gf
hf0=lin(np.asarray(Image.open(S+'him_site/data/body_skin.jpg').convert('RGB').resize((1024,1024)))/255.)
q=lin(a/255.);lu=lambda z:z@np.array([.2126,.7152,.0722]);Y=lu(q);N=q.shape[0];c_=F['parts'][0]['coarse'];src=b64(c_['src'],'<u2').astype(int);uv=b64(c_['uv'],'<u2').reshape(-1,2)/65535.;yy,xx=np.mgrid[0:N,0:N]
med=np.median(q[int(.42*N):int(.6*N),int(.3*N):int(.7*N)].reshape(-1,3),0);skinm=((Y>.45*lu(med))&(Y<2.2*lu(med))).astype(float)
red=q[...,0]/np.maximum(q[...,1],1e-4);skinm*=red<3.4   # not hair, not lips
sg=N*.018;low=np.stack([gf(q[...,k]*skinm,sg) for k in range(3)],2)/np.maximum(gf(skinm,sg),1e-3)[...,None];chl=low/np.maximum(lu(low),1e-4)[...,None]
face_=(slice(int(.3*N),int(.66*N)),slice(int(.28*N),int(.72*N)));m_=skinm[face_]>0;goal=np.median(chl[face_][m_],0);goal=goal/lu(goal)
g_=np.clip((goal/chl),.6,1.6)**.55;q2=q*g_;w=gf(skinm,N*.004)[...,None];q=q*(1-w)+q2*w
# towards the collar his face picture takes the tone of the body
body=goal*np.median(lu(low)[int(.6*N):int(.72*N),int(.3*N):int(.7*N)])*1.0
low=np.stack([gf(q[...,k],N*.03,mode='nearest') for k in range(3)],2);hem=used[bi]&False
yv=P[src][:,1];vv=1-uv[:,1];lo_=vv[yv<np.percentile(yv,2)];top=vv[(np.abs(P[src][:,0])<.04)&(P[src][:,2]>.02)&(np.abs(yv-1.45)<.004)];print('hem rows',lo_.min(),lo_.max(),'neck rows',top.min() if len(top) else None)
e0=float(np.median(top)) if len(top) else .72;e1=float(np.percentile(lo_,20));tt=np.clip((yy/N-e0)/(e1-e0),0,1);tt=(tt*tt*(3-2*tt))[...,None];q=q*((1-tt)+tt*np.clip(body/low,.4,2.5))
a=(np.clip(enc(q),0,1)*255+.5).astype('u1');print('body tone',body)
Image.fromarray(a).resize((4096,4096),Image.BICUBIC).save(O+'face/skin_v4.jpg',quality=93)
hf=np.asarray(Image.open(S+'him_site/face/skin_v4.jpg').convert('RGB').resize((1024,1024)))/255.;mf=a[::2,::2]/255.
reg=(slice(700,900),slice(120,900));hn,mn=lin(hf[reg]).reshape(-1,3).mean(0),body;print('tone',hn,mn)
for p in('body','hand','foot'):
  q=lin(np.asarray(Image.open(S+f'him_site/data/{p}_skin.jpg').convert('RGB'))/255.);q=np.clip(q/hn,0,None)**.9*mn;Image.fromarray((np.clip(enc(q),0,1)*255+.5).astype('u1')).save(O+f'data/{p}_skin.jpg',quality=92)
  for sz_,tg in((2048,'_2k'),(1024,'_1k')):
    if os.path.exists(S+f'him_site/data/{p}_skin{tg}.jpg'):Image.open(O+f'data/{p}_skin.jpg').resize((sz_,sz_),Image.LANCZOS).save(O+f'data/{p}_skin{tg}.jpg',quality=92)

a=open(S+'him_site/app.js').read()
def swap(x,y):
  global a
  assert a.count(x)==1,(x,a.count(x));a=a.replace(x,y)
swap('{w0.material?.transparent&&(w0.renderOrder=3)}','{w0.material?.transparent&&(w0.renderOrder=3),w0.layers.disableAll()}')  # her bun is not drawn
open(O+'app.js','w').write(a)

open(S+'dec/app0.js','w').write(a)
