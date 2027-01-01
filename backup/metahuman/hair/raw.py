"""raw.py <name>: npz -> raw + json for pack.mjs. Slots are interleaved, so that drawing fewer strands never empties one lock"""
import sys,json,numpy as np;n=sys.argv[1];z=np.load(f'mh/{n}.npz');NF=20000;slot=np.arange(NF)*7919%NF;F=np.empty_like(z['fibers']);L=np.empty(NF,int);Q=np.empty(NF,int);F[slot]=z['fibers'];L[slot]=z['links'];Q[slot]=np.arange(NF)
with open(f'mh/raw/{n}.raw','wb') as f:
    for a,t in((z['src'],'<f4'),(F,'<f4'),(np.arange(480),'<i4'),(L,'<i4'),(Q,'<u4'),(L,'<u2')):np.ascontiguousarray(a).astype(t).tofile(f)
t=z['tone'];gw=z['gw'].tolist() if 'gw' in z.files else [];k=np.clip((t-np.quantile(t,.55))/(np.quantile(t,.98)-np.quantile(t,.55)+1e-9),0,1)*.7;json.dump(dict(gw=gw,typ=z['typ'].tolist(),tint=[[int(i),round(float(k[i]),3)] for i in range(480) if k[i]>.05]),open(f'mh/raw/{n}.json','w'))
