import json,subprocess,numpy as np;M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/';z=np.load(M+'target.npz');t,ok=z['t'],z['ok'];A=json.load(open(M+'pose_fit.json'));cur={f'{j}_{s}':list(A.get(f'{j}_{s}',[0,0,0])) for j in('clavicle','upperarm','lowerarm','hand') for s in 'lr'}
rel=json.load(open(M+'pose_arm.json')) if 0 else None;g=lambda n:np.fromfile(M+f'as_{n}.bin','<f4').reshape(-1,3).astype(float)
for it in range(7):
    subprocess.run(['node',M+'armsolve.mjs',json.dumps(cur)],check=True);B=g('0');r=[]
    for s,sg in(('l',1),('r',-1)):
        m=ok&(sg*t[:,0]>.13)&(t[:,1]>.80)&(t[:,1]<1.56);m[24049:][::1];m&=(np.arange(len(m))%4==0);e=(t-B)[m].ravel();K=[(j,x) for j in('clavicle','upperarm','lowerarm','hand') for x in range(3)];D=np.array([((g(f'{j}{x}')-B)[m]/4).ravel() for j,x in K]).T;lam=np.array([.3 if j=='clavicle' else .02 for j,_ in K])*np.linalg.norm(D,axis=0).max();st=np.linalg.lstsq(np.r_[D,np.diag(lam)],np.r_[e,np.zeros(12)],rcond=None)[0].clip(-25,25)
        for (j,x),v in zip(K,st):cur[f'{j}_{s}'][x]+=float(v)
        r.append('%s mean %.1f mm p95 %.1f'%(s,np.linalg.norm((t-B)[m],axis=1).mean()*1000,np.quantile(np.linalg.norm((t-B)[m],axis=1),.95)*1000))
    print(it,r,flush=True)
A.update({k:[round(x,2) for x in v] for k,v in cur.items()});json.dump(A,open(M+'pose_stand.json','w'));print({k:A[k] for k in cur if k.endswith('_l')})
