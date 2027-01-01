import json,numpy as np
S='/tmp/claude-0/s/561182722596/scratchpad/v7/'
j=json.load(open(S+'site/head.json')); b=open(S+'site/head.bin','rb').read()
def g(k):
    p=j['parts'][k]; return np.frombuffer(b,dtype=p['type'],count=p['n'],offset=p['off']).reshape(p['shape'])
pos,uv,idx=g('pos'),g('uv'),g('idx')
print('min',pos.min(0),'max',pos.max(0)); print({k:v for k,v in j.items() if k not in('parts','eyes')}.keys()); print([ (e['c'],e['r']) for e in j['eyes']])
with open(S+'v7/lane/meta/head.obj' if False else S+'lane/meta/head.obj','w') as f:
    for p in pos: f.write('v %.6f %.6f %.6f\n'%tuple(p))
    for t in uv: f.write('vt %.6f %.6f\n'%tuple(t))
    for a,c,d in idx+1: f.write(f'f {a}/{a} {c}/{c} {d}/{d}\n')
