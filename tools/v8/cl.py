from common import *
b=open(S+'dec/tank_shorts.bin','rb').read();n=int.from_bytes(b[:4],'little');h_=json.loads(b[4:4+n]);off=4+n
C={k:np.frombuffer(b,{'Float32Array':'<f4','Int32Array':'<i4','Uint32Array':'<u4'}[t],l,off+o) for k,(t,o,l) in h_['arrays'].items()}
if __name__=='__main__':
  x=C['x'].reshape(-1,3);bd=C['bodyDrape'].reshape(-1,3);bv=C['bv'];print('drape vs rest mm',1e3*np.abs(bd-rest[bv]).max(0),'mean',(bd-rest[bv]).mean(0),'x',x.min(0),x.max(0));print('xq-x',np.abs(C['xq'].reshape(-1,3)-x).max())
  T_=C['T'].reshape(-1,3);Tm=C['Tm'].reshape(-1,4);Tb=C['Tb'].reshape(-1,4);Ta=C['Ta'];e1=x[T_[:,1]]-x[T_[:,0]];e2=x[T_[:,2]]-x[T_[:,0]];ar=.5*np.linalg.norm(np.cross(e1,e2),axis=1)
  print('area/Ta',np.percentile(ar/Ta,[5,50,95]));print('Tb',Tb[:3],'Tm',Tm[:3]);print('1/(2 det Tb)/Ta',np.median(1/(2*np.abs(Tb[:,0]*Tb[:,3]-Tb[:,1]*Tb[:,2]))/Ta),'detTm',np.percentile(Tm[:,0]*Tm[:,3]-Tm[:,1]*Tm[:,2],[5,50,95]))
  for nm,M in(('a',Tb.reshape(-1,2,2)),('b',Tb.reshape(-1,2,2).transpose(0,2,1))):
    F_=np.einsum('nik,nkj->nij',np.stack([e1,e2],2),M);G=np.einsum('nki,nkj->nij',F_,F_);print(nm,np.percentile(np.sqrt(np.linalg.eigvalsh(G)),[5,50,95],axis=0))
  for k in('H','Hw','Ha','Hl','w','xi','fW','fD','fR','fG','pad','sl0','sy0','bE','bL','sO','sD','fQ','cPn','cSm','nE','nD','rPlace','E'):print(k,len(C[k]),C[k][:9],C[k].min(),C[k].max())
