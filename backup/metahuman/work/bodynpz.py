# bodynpz.py : body2_* -> out/body.npz (metres, y up, z front, feet on the floor, standing pose, editor frame)
import json,numpy as np;from scipy.spatial import cKDTree;M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/'
i=json.load(open(M+'body2.json'));P=np.fromfile(M+'body2_pos.bin','<f4').reshape(-1,3);t=np.fromfile(M+'body2_tri.bin','<u4').astype(int);b=np.fromfile(M+'fig_base.bin','<u4').astype(int)
T=b[t].reshape(-1,3);T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];J=np.fromfile(M+'body2_joints.bin','<f4').reshape(-1,3);r=np.load(M+'reg_body.npz')
np.savez(M+'out/body.npz',points=P.astype('f4'),triangles=T.astype('i4'),joints=J.astype('f4'),joint_names=np.array(i['names']),joint_parents=np.array(i['parents']),head_points=np.int32(24049),head_from_gnm_k=r['k'],head_from_gnm_R=r['R'],head_from_gnm_o=r['o'])
z=np.load(M+'scan.npz');S=z['P'];o=np.load(M+'scan_v1.npz')['P'];used=np.zeros(len(P),bool);used[T.ravel()]=1;d,_=cKDTree(S).query(P);print(P.shape,T.shape,J.shape,'floor',P[used,1].min().round(4),'height',np.ptp(P[used,1]).round(4))
for n,m in dict(torso=(P[:,1]>1.0)&(P[:,1]<1.5)&(abs(P[:,0])<.17),arms=(abs(P[:,0])>.21)&(P[:,1]<1.5)&(P[:,1]>1.0),hands=(abs(P[:,0])>.2)&(P[:,1]<.95),legs=(P[:,1]<.85)&(P[:,1]>.12)&(abs(P[:,0])<.2),feet=P[:,1]<.12).items():
    m=m&used;print(n.ljust(6),'to the nearest point of character 1, mm: median %.1f  p95 %.1f'%(np.median(d[m])*1000,np.quantile(d[m],.95)*1000))
e=lambda Q,y0,xm:(lambda k:(np.ptp(Q[k,0])*1000,np.ptp(Q[k,2])*1000))((abs(Q[:,1]-y0)<.008)&(abs(Q[:,0])<xm))
for n,y,x in(('chest',1.38,.185),('waist',1.12,.17),('hips',.98,.2),('all at .75 legs',.75,.19),('calves',.35,.25)):print(n.ljust(16),'char 1 %.0f x %.0f  mine %.0f x %.0f'%(*e(o,y,x),*e(P[used],y,x)))
