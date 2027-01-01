import json;from necksil import *;from scipy.optimize import lsq_linear
T=np.fromfile(M+'body2_tri.bin','<u4').astype(int);T=np.fromfile(M+'fig_base.bin','<u4').astype(int)[T].reshape(-1,3);g=lambda n:np.fromfile(M+f'ns_{n}_pos.bin','<f4').reshape(-1,3).astype(float);ids=['himNeck','himNeckLow','himNeckBase','himJaw'];B=g('base');O={i:g(i) for i in ids};rows=list(PH);s0=outline(B,T);f=json.load(open(M+'shape.json'))
for side,q in(('right',0),('left',1)):
    sg=1 if q else -1;x={i:0. for i in ids};
    for it in range(8):                      # outline is not linear (other vertices take over): repeat with the blended shape
        cur=B+sum((O[i]-B)*x[i]/50 for i in ids);s=outline(cur,T);e=np.array([sg*(PH[h][q]-s[h][q]) for h in rows]);A=[]
        for i in ids:s1=outline(cur+(O[i]-B)*.2,T);A.append([sg*(s1[h][q]-s[h][q])/10 for h in rows])
        A=np.array(A).T;w=np.ones(len(rows));w[-2:]=.6;st=lsq_linear(np.r_[A*w[:,None],np.eye(4)*.02],np.r_[e*w,np.zeros(4)],([-60-x[i]-1e-6 for i in ids],[100-x[i]+1e-6 for i in ids])).x
        for i,v in zip(ids,st):x[i]+=.7*v
    print(side,{i:round(v) for i,v in x.items()},'rest px',' '.join('%d:%+.0f'%(h,-v) for h,v in zip(rows,e)));f[side].update({i:round(v,1) for i,v in x.items()})
json.dump(f,open(M+'shape.json','w'))
