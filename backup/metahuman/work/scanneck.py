# scanneck.py : scan_v1.npz -> scan.npz : neck and start of the trapezius of the scan bent to the photo's silhouette, row by row, each side for itself
import numpy as np,sys;sys.path.insert(0,'/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta')
from necksil import *
z=np.load(M+'scan_v1.npz');P=z['P'].astype(float);T=z['T'].astype(int);k,R,o=frame();rows=[760,775,790,805,820,835,845,852,858,864,869];ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def show(tag):
    s=outline(P,T,rows);print(tag,' '.join('%d:%+.0f/%+.0f'%(h,PH[h][0]-s[h][0],s[h][1]-PH[h][1]) for h in rows));return s
s=show('scan before (+ = wider than the photo)')
def pix(b):q=((b-o)@R/k-j)@Q.T+P0;return c['c'][0]+c['f']*q[:,0]/q[:,2],c['c'][1]+c['f']*q[:,1]/q[:,2]
P0=np.array(c['P']);mm=.00036
for it in range(6):
    x,y=pix(P);hs=np.array(rows,float);dl=np.array([s[h][0]-PH[h][0] for h in rows]);dr=np.array([PH[h][1]-s[h][1] for h in rows]);D=np.where(P[:,0]<0,np.interp(y,hs,dl),np.interp(y,hs,dr))*mm
    ax=abs(P[:,0]);w=np.clip(ax/.06,0,1)**2*(1-ss(.095,.150,ax))*ss(745,765,y)*(1-ss(872,930,y))*(P[:,1]<1.72);lift=np.where((y>852)&(ax>.055),1,0)
    P[:,0]+=np.sign(P[:,0])*D.clip(-.02,.02)*w*.8;s=outline(P,T,rows)
s=show('scan after');d=np.linalg.norm(P-z['P'],axis=1)*1000;print('moved mm max %.1f'%d.max(),'points',(d>.3).sum());np.savez(M+'scan.npz',P=P,T=z['T'],J=z['J'],names=z['names'])
