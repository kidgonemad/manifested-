# neckview.py <name> <out.jpg> [yaws] : gray view of the shape, to see ridges the outline does not show
import numpy as np,sys;M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/'
from PIL import Image
if sys.argv[1].startswith('scan'):z_=np.load(M+sys.argv[1]+'.npz');T=z_['T'].astype(int);b=z_['P'].astype(float)
else:T=np.fromfile(M+'body2_tri.bin','<u4').astype(int);T=np.fromfile(M+'fig_base.bin','<u4').astype(int)[T].reshape(-1,3);b=np.fromfile(M+sys.argv[1]+'_pos.bin','<f4').reshape(-1,3).astype(float)
n=np.zeros_like(b);f=np.cross(b[T[:,1]]-b[T[:,0]],b[T[:,2]]-b[T[:,0]])
for i in range(3):np.add.at(n,T[:,i],f)
n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
def view(yaw,s=1500,W=520,H=520,cy=1.70):
    c_,s_=np.cos(yaw),np.sin(yaw);Rm=np.array([[c_,0,-s_],[0,1,0],[s_,0,c_]]);p=b@Rm.T;m=n@Rm.T;x=p[:,0]*s+W/2;y=(cy-p[:,1])*s+H/2;L=np.array([.45,.55,.7]);L/=np.linalg.norm(L);sh=(m@L).clip(0,1)*.85+.12
    im=np.zeros((H,W));z=np.full((H,W),-9.)
    for q in T[(p[T,1]>1.5).all(1)]:
        X,Y=x[q],y[q];x0,x1,y0,y1=int(max(0,X.min())),int(min(W-1,X.max()+1)),int(max(0,Y.min())),int(min(H-1,Y.max()+1))
        if x1<x0 or y1<y0:continue
        d=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0])
        if abs(d)<1e-9:continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));u=((gx-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(gy-Y[0]))/d;v=((X[1]-X[0])*(gy-Y[0])-(gx-X[0])*(Y[1]-Y[0]))/d;zz=p[q[0],2]*(1-u-v)+p[q[1],2]*u+p[q[2],2]*v;k=(u>=0)&(v>=0)&(u+v<=1)&(zz>z[y0:y1+1,x0:x1+1])
        z[y0:y1+1,x0:x1+1][k]=zz[k];im[y0:y1+1,x0:x1+1][k]=(sh[q[0]]*(1-u-v)+sh[q[1]]*u+sh[q[2]]*v)[k]
    return im
Image.fromarray((np.hstack([view(np.radians(float(a))) for a in (sys.argv[3] if len(sys.argv)>3 else '0,45,-45').split(',')])**.8*255).astype('u1')).save(M+sys.argv[2],quality=88)
