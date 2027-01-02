import json,gzip,base64,numpy as np
S='/tmp/claude-0/s/321239564340/scratchpad/';V='/home/user/manifested-/v7/'
R=json.load(open(S+'him_site/data/rig.json'));raw=open(S+'dec/body.bin','rb').read()
T={'float32':'<f4','uint32':'<u4','uint16':'<u2','uint8':'u1','int16':'<i2'}
B={k:np.frombuffer(raw,T[t],n,o) for k,(t,o,n) in R['bins'].items()}
rest=B['rest'].reshape(-1,3).astype(float);tri=B['tri'].reshape(-1,3).astype(int);sI=B['skinI'].reshape(-1,5).astype(int);sW=B['skinW'].reshape(-1,5)/65535.
nC,nV=R['nC'],R['nV'];J=np.array(R['J']);names=R['names'];par=R['parent']
F=json.load(open(S+'dec/face_v4.json'));b64=lambda s,t:np.frombuffer(base64.b64decode(s),t)
fpos=b64(F['pos'],'<f4').reshape(-1,3).astype(float)
h=json.load(open(V+'head/him/head.json'));b=open(V+'head/him/base.bin','rb').read();b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
d=np.frombuffer(b,'<i2').astype(np.int64).reshape(3,-1);his=((np.cumsum(d,1)&65535)*h['k']).T+np.array(h['lo'])
hJ=np.array(h['joints']).reshape(-1,3)
def rigid(a,b,scale=True):
  ca,cb=a.mean(0),b.mean(0);U,D,Vt=np.linalg.svd((b-cb).T@(a-ca));E=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]);r=U@E@Vt;s=(D*np.diag(E)).sum()/((a-ca)**2).sum() if scale else 1
  return s,r,cb-s*r@ca
H=json.load(open(V+'engine/assets/human.json'));A=H['arrays'];hb=open(V+'engine/assets/human.bin','rb').read();hb=gzip.decompress(hb) if hb[:2]==b'\x1f\x8b' else hb
def arr(n):
  a=A[n];return np.frombuffer(hb,np.dtype(a['dtype']).newbyteorder('<'),int(np.prod(a['shape'])),a['off']).reshape(a['shape'])
ft=b64(F['tri'],'<u2').reshape(-1,3).astype(int);h2g=arr('headToGeo').astype(int);bi=b64(F['bodyIndex'],'<u2').astype(int)
_h=np.zeros(nC,bool);_h[bi]=1;_o=np.zeros(nC,bool);_o[h2g]=1
m=np.zeros(nC,int);m[bi]=h2g;m[np.where(~_h)[0]]=np.where(~_o)[0]
him=his[m]   # his point for each of hers
main=sI[np.arange(nV),sW.argmax(1)]
