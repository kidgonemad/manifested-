import sys;sys.path.insert(0,'.')
from tee import *;from ras import shot;from PIL import Image,ImageDraw
out=sys.argv[1];rows=[]
for f in sys.argv[2:]:
    z=np.load(f);r=[]
    c=(z['x0'].min(0)+z['x0'].max(0))/2;p=1.2 if z['x0'].max(0)[1]<.35 else 0
    for v in(z['x0'],z['y']):
        for yaw in(0,3.14):r.append(shot(v,FW,normals(v),yaw,c=c,pitch=p,w=500,h=400))
    rows.append(np.hstack([r[0],r[2],r[1],r[3]]))
I=Image.fromarray(np.vstack(rows));d=ImageDraw.Draw(I)
for i,f in enumerate(sys.argv[2:]):d.text((6,i*400+4),f+'  front: before | NeDO   back: before | NeDO',fill=120)
I.save(out)
