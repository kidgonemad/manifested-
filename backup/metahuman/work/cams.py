import json,numpy as np;S='/tmp/claude-0/s/561182722596/scratchpad/v7/';M=S+'lane/meta/';r=np.load(M+'reg.npz');k,R,o=r['k'],r['R'],r['o'];c=json.load(open(S+'site/head.json'))['cams'];out={}
for v,a in c.items():
    Q,j,P=map(np.array,(a['Q'],a['j'],a['P']));C=k*R@(-Q.T@P+j)+o;W,H=a['size'];cx,cy=a['c'];fw=2*max(cx,W-cx);fh=2*max(cy,H-cy)
    out[v]=dict(pos=C.tolist(),fwd=(R@Q[2]).tolist(),up=(-R@Q[1]).tolist(),fov=float(np.degrees(2*np.arctan(fh/2/a['f']))),full=[fw,fh],crop=[fw/2-cx,fh/2-cy,W,H])
json.dump(out,open(M+'cams.json','w'));print({v:(round(x['fov'],1),[round(t) for t in x['full']],[round(t) for t in x['crop']]) for v,x in out.items()})
