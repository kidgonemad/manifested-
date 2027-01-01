# necksmooth.py <name of the body without map> : smooth sideways field over the surface that puts the neck on the photo's silhouette; chin, jaw, chest fixed. -> him_neck.bin (head, full) + scan.npz (same field), so the program's mix of both gets all of it
import scipy.sparse as sp;from scipy.sparse.linalg import spsolve;from scipy.spatial import cKDTree;from necksil import *
b=np.fromfile(M+sys.argv[1]+'_pos.bin','<f4').reshape(-1,3).astype(float);T=np.fromfile(M+'body2_tri.bin','<u4').astype(int);T=np.fromfile(M+'fig_base.bin','<u4').astype(int)[T].reshape(-1,3);N=len(b)
rows=[h for h in PH if h>=765]
x,y,z=b.T;ax=abs(x);zone=(y>1.565)&(y<1.75)&(ax<.17)&(z<.115);fixed=zone&((y>1.735)|((z>.012)&(y>1.722-.55*(z-.015)))|(y<1.575)|(ax>.15));used=np.zeros(N,bool);used[T.ravel()]=1;zone&=used;idx=np.nonzero(zone)[0];loc=-np.ones(N,int);loc[idx]=np.arange(len(idx))
e=np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]];e=e[zone[e].all(1)];e=np.unique(np.sort(e,1),axis=0);l=1/np.linalg.norm(b[e[:,0]]-b[e[:,1]],axis=1).clip(5e-4);n=len(idx);W=sp.coo_matrix((np.r_[l,l],(loc[np.r_[e[:,0],e[:,1]]],loc[np.r_[e[:,1],e[:,0]]])),(n,n)).tocsr();dg=np.asarray(W.sum(1)).ravel().clip(1e-9);L=sp.eye(n)-sp.diags(1/dg)@W;Q_=L.T@L
rim=np.zeros(n,bool);out=np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]];out=out[zone[out[:,0]]&~zone[out[:,1]]];rim[loc[out[:,0]]]=1;fx=fixed[idx]|rim;D=np.zeros(N);rows_c={}
for it in range(7):
    P=b.copy();P[:,0]+=D;s=outline(P,T,rows);A=[];r=[]
    for h in rows:
        for v,err in((s[h][2],PH[h][0]-s[h][0]),(s[h][3],PH[h][1]-s[h][1])):rows_c.setdefault((v),[]);rows_c[v]=[D[v]+err*.00036*.9]
    vs=[v for v in rows_c if zone[v] and not fixed[v]];ww=np.array([.6 if y[v]<1.664 else .05 for v in vs]);C=sp.coo_matrix((np.ones(len(vs)),(np.arange(len(vs)),loc[vs])),(len(vs),n)).tocsr();t=np.array([rows_c[v][0] for v in vs]);d=spsolve((Q_*1.+C.T@sp.diags(ww)@C+sp.diags(np.where(fx,1e3,1e-7))).tocsc(),C.T@(ww*t));D[idx]=d
P=b.copy();P[:,0]+=D;s=outline(P,T,rows);print('rest px',' '.join('%d:%+.1f/%+.1f'%(h,PH[h][0]-s[h][0],s[h][1]-PH[h][1]) for h in rows));print('field mm %.1f..%.1f'%(D.min()*1000,D.max()*1000))
BACK=-.0085 if 'start' in sys.argv else 0.      # neck and body this far back under the head (photos v0, v4: depth right, column 8 to 10 mm too far forward)
jaw=1.722-.55*(z-.015);neck=np.where(z>.0,y<jaw-.016,y<1.722);low=(y<1.585)|((ax>.125)&(y<1.66));hold=fixed&~low;fz=hold[idx]|(rim&~low[idx]);lowi=low[idx]
wt=np.where(fz,1e3,np.where(lowi,1e3,np.where(neck[idx],.004,1e-7)));tz=np.where(fz,0,BACK);Z=np.zeros(N);Z[idx]=spsolve((Q_+sp.diags(wt)).tocsc(),wt*tz);Z[low]=BACK;P[:,2]+=0
NAPE=next((float(a[5:])/1000 for a in sys.argv if a.startswith('nape=')),0.)                       # nape=-6 : back of the neck this many mm further back, throat stays
if NAPE:
    bk=zone&(z<-.015+BACK)&(ax<.055)&(y>1.625)&(y<1.70);th=(z>.0)&(y<1.70);w2=np.where(fz|(rim&lowi)|(low[idx]),1e3,np.where(bk[idx],.01,np.where(th[idx],.004,1e-7)));Z[idx]+=spsolve((Q_+sp.diags(w2)).tocsc(),w2*np.where(bk[idx],NAPE,0))
P[:,2]+=Z
F=M+'app/public/him_neck.bin';o_=np.zeros((24049,3)) if 'start' in sys.argv else np.fromfile(F,'<f4').reshape(-1,3);o_=o_.astype(float);o_[:,0]+=D[:24049]*1000/.963;o_[:,2]+=Z[:24049]*1000/.963;o_.astype('<f4').tofile(F)
z_=np.load(M+('scan_v1.npz' if 'start' in sys.argv else 'scan.npz'));Ps=z_['P'].astype(float)
src=np.nonzero(used&(y>1.46)&(y<1.80))[0];Z[used&(y<=1.585)]=BACK;dd,ii=cKDTree(b[src]).query(Ps,k=60);sg=np.maximum(.006,dd[:,12:13]);w=np.exp(-.5*(dd/sg)**2);w/=w.sum(1)[:,None];near=(Ps[:,1]>1.47)&(Ps[:,1]<1.79);f=np.where(near,(D[src][ii]*w).sum(1),0);g=np.where(near,(Z[src][ii]*w).sum(1),np.where(Ps[:,1]<1.6,BACK,0));Ps[:,0]+=f;Ps[:,2]+=g
Jn=z_['J'].copy();Jn[Jn[:,1]<1.70,2]+=BACK;np.savez(M+'scan.npz',P=Ps,T=z_['T'],J=Jn,names=z_['names']);P.astype('<f4').tofile(M+'nkt_pos.bin')
