# the moving cloth of any piece as one fine sheet for NeDO: every triangle of the cage cut into m x m.   sheet.py <model.bin> <m> <out folder>
import gzip,json,struct,sys,os,numpy as np
f,m,out=sys.argv[1],int(sys.argv[2]),sys.argv[3];os.makedirs(out,exist_ok=True)
b=gzip.open(f).read();hl=struct.unpack('<I',b[:4])[0];H=json.loads(b[4:4+hl]);P=H['phys'];B=4+hl
C=np.frombuffer(b,'<f4',P['bones']*3,B+P['x']).reshape(-1,3).astype(float);F=np.frombuffer(b,'<u2',P['nf']*3,B+P['f']).reshape(-1,3).astype(int)
ns=P['ns'];F=F[(F<ns).all(1)]
c=np.cross(C[F[:,1]]-C[F[:,0]],C[F[:,2]]-C[F[:,0]]);N=np.zeros_like(C);[np.add.at(N,F[:,k],c) for k in range(3)];N/=np.linalg.norm(N,axis=1)[:,None]+1e-12
IJ=[(i,j,m-i-j) for i in range(m+1) for j in range(m+1-i)];at={a:k for k,a in enumerate(IJ)};L=len(IJ);W=np.array(IJ)/m
# points on shared edges are the same point
key={};lat=np.zeros((len(F),L),int);bi=[];bw=[]
for t,tri in enumerate(F):
    for k,a in enumerate(IJ):
        s=tuple(sorted((int(tri[q]),a[q]) for q in range(3) if a[q]))
        i=key.get(s)
        if i is None:i=key[s]=len(bi);bi.append(tri);bw.append(W[k])
        lat[t,k]=i
bi=np.array(bi);bw=np.array(bw)
p=np.einsum('nk,nkc->nc',bw,C[bi]) # rounded instead of flat facets, but sharp where the piece is folded over
h=np.einsum('nk,nkc->nc',bw,p[:,None]-(np.einsum('nkc,nkc->nk',p[:,None]-C[bi],N[bi]))[...,None]*N[bi]);nn=np.einsum('nkc,nlc->nkl',N[bi],N[bi]).min((1,2));X=p+.7*(h-p)*np.clip((nn-.3)/.4,0,1)[:,None]
T=[]
for i in range(m):
    for j in range(m-i):
        k=m-i-j;T.append((at[i+1,j,k-1],at[i,j+1,k-1],at[i,j,k]))
        if i+j<m-1:T.append((at[i+1,j,k-1],at[i+1,j+1,k-2],at[i,j+1,k-1]))
# same winding as the cage triangle, whose corners are i=m, j=m, k=m
FW=lat[:,np.array(T)].reshape(-1,3);n1=np.cross(X[FW[:,1]]-X[FW[:,0]],X[FW[:,2]]-X[FW[:,0]]);r=(np.repeat(c,len(T),0)*n1).sum(1);print(os.path.basename(out),'points',len(X),'triangles',len(FW),'edge mm %.1f'%(np.linalg.norm(X[FW[:,0]]-X[FW[:,1]],axis=1).mean()*1000),'turned over %.4f'%(r<=0).mean(),'rounding mm p99 %.1f'%(np.percentile(np.linalg.norm(X-p,axis=1),99)*1000))
if (r<0).mean()>.5:FW=FW[:,[0,2,1]]
np.savez(out+'/sheet.npz',X=X,FW=FW,bi=bi,bw=bw,C=C[:ns],CF=F,lat=lat,m=m,lo=H['lo'],hi=H['hi'],N=N[:ns])
json.dump(dict(form=P.get('form') or [],pin=P.get('pin') or [],H=P.get('H'),lift=P.get('lift'),kind=[k for k in P if not isinstance(P[k],list)]),open(out+'/phys.json','w'))
