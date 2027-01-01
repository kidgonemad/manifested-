import json,numpy as np
from PIL import Image
S='/tmp/claude-0/s/561182722596/scratchpad/v7/'
j=json.load(open(S+'site/head.json')); b=open(S+'site/head.bin','rb').read(); q=j['parts']['pos']
P=np.frombuffer(b,dtype='float32',count=q['n'],offset=q['off']).reshape(-1,3)
c=(P.max(0)+P.min(0))/2; sc=2439.; px=lambda p:(450+(p[0]-c[0])*sc,450-(p[1]-c[1])*sc)
m=P[(abs(P[:,0])<.0022)]; f=[]
for y in np.arange(.17,.31,.0015):
    r=m[abs(m[:,1]-y)<.0016]
    if len(r): f.append((y,r[:,2].max()))
f=np.array(f)
for y,z in f: print('%.4f z=%.1fmm row=%.0f'%(y,z*1000,450-(y-c[1])*sc),end=' | ')
n=P[P[:,2].argmax()]; print('\nnose tip',px(n)); al=P[(abs(P[:,1]-n[1])<.006)&(P[:,2]>.105)]; print('alar',px(al[al[:,0].argmin()]),px(al[al[:,0].argmax()]))
i=Image.open(S+'lane/meta/humanoit_head_overview.png').convert('RGB'); a=i.crop((325,265,575,320)).resize((900,198)); d=i.crop((370,425,530,500)).resize((900,422)); o=Image.new('RGB',(900,630)); o.paste(a,(0,0)); o.paste(d,(0,205)); o.save(S+'lane/meta/zoom.png')
