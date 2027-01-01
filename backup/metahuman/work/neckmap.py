# neckmap.py <name> [start] : silhouette of neck (photo rows 745..869) -> per point offset app/public/him_neck.bin (mm, head points), adds to the present one; start = begin at zero
import os;from necksil import *
n=sys.argv[1];F=M+'app/public/him_neck.bin';b=np.fromfile(M+n+'_pos.bin','<f4').reshape(-1,3).astype(float);T=np.fromfile(M+n+'_tri.bin','<u4').astype(int);T=np.fromfile(M+'fig_base.bin','<u4').astype(int)[T].reshape(-1,3);k,R,o=frame();P0=np.array(c['P'])
old=np.zeros((24049,3)) if 'start' in sys.argv or not os.path.exists(F) else np.fromfile(F,'<f4').reshape(-1,3).astype(float)
ss=lambda a,b_,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b_-a),0,1));rows=[h for h in PH if h>=750];P=b.copy()
for it in range(8):
    s=outline(P,T,rows);q=((P-o)@R/k-j)@Q.T+P0;y=c['c'][1]+c['f']*q[:,1]/q[:,2];hs=np.array(rows,float);dl=np.array([s[h][0]-PH[h][0] for h in rows]);dr=np.array([PH[h][1]-s[h][1] for h in rows])
    if it==0:e0=max(abs(dl).max(),abs(dr).max())
    D=np.where(P[:,0]<0,np.interp(y,hs,dl),np.interp(y,hs,dr))*.00036;ax=abs(P[:,0]);w=np.clip(ax/.06,0,1)**2*(1-ss(.095,.150,ax))*ss(742,762,y)*(1-ss(872,935,y))*(P[:,1]<1.72);w[24049:]=0;P[:,0]+=np.sign(P[:,0])*D.clip(-.02,.02)*w*.8
d=(P-b)[:24049]*1000;new=old+d/.963;new.astype('<f4').tofile(F);print('worst before %.1f px, after on the mesh %.1f px'%(e0,max(abs(dl).max(),abs(dr).max())),'step mm max %.1f, whole map max %.1f'%(np.linalg.norm(d,axis=1).max(),np.linalg.norm(new,axis=1).max()))
