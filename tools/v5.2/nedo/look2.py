# pictures as bare clay: before | NeDO, front and back.   PIECE=<folder> python look.py out.png <results>      ZOOM=x0,y0,x1,y1 (parts of the picture, 0-1) for a closer look
import sys,os;from cloth import *;from ras import shot;from PIL import Image,ImageDraw
rows=[];Z=[float(v) for v in os.environ.get('ZOOM','0,0,1,1').split(',')];gl=bool(os.environ.get('GLOSS'));k=1/(Z[2]-Z[0])
for f in sys.argv[2:]:
    z=np.load(f);c=(z['x0'].min(0)+z['x0'].max(0))/2;fl=not PJ['out'][os.path.basename(f)[:-4]]['held'] if os.path.basename(f)[:-4] in PJ['out'] else False;sp=max(np.ptp(z['x0'],0).max()*1.08,.5);r=[]
    for yaw in(0,3.14):
        for v in(z['x0'],z['y']):v=v.astype(float);a=shot(v,FW,normals(v),yaw,c=c,pitch=1.2 if fl else 0,w=int(460*k),h=int(480*k),span=sp,gloss=gl);r.append(a[int(Z[1]*480*k):int(Z[3]*480*k),int(Z[0]*460*k):int(Z[2]*460*k)])
    rows.append(np.hstack(r))
w=min(r.shape[1] for r in rows);I=Image.fromarray(np.vstack([r[:,:w] for r in rows]));d=ImageDraw.Draw(I);y=0
for r,f in zip(rows,sys.argv[2:]):d.text((6,y+4),f[-60:],fill=90);y+=r.shape[0]
I.save(sys.argv[1])
