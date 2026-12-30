# pictures as bare clay: before | NeDO, front and back.   PIECE=<folder> python look2.py out.png <results>      PAGE=1: the folds as the page draws them      ZOOM=x0,y0,x1,y1 (parts of the picture, 0-1) for a closer look
import sys,os;from cloth import *;from ras import shot;from PIL import Image,ImageDraw
def page(f,z,G={}): # what the page draws: folds picked from all positions, less of them where the photo's own creases stay
    import match as t;n=os.path.basename(f)[:-4]
    if not G:G['R']=[k for k in NAMES if os.path.exists(os.path.dirname(f)+f'/{k}.npz')];G['D']=np.stack([t.fold(np.load(os.path.dirname(f)+f'/{k}.npz'),k) for k in G['R']]);G['F']={k:t.feat(k) for k in G['R']};G['B']={k:t.sm(t.bend(k)) for k in G['R']}
    ph=t.photo(n,G['F'],G['B'],t.HEAD);d=t.onto(t.pick(n,G['R'],G['F'],G['B'],t.HEAD),G['D'])
    if t.mode(n)==2:N=normals(X);q=(d*N).sum(1);d=d-N*np.where(q<0,q*.85,0)[:,None]
    return z['x0']+np.einsum('vij,vj->vi',t.turnmat(PJ['out'][n]),d*(1-sum(bw[:,k]*ph[bi[:,k]] for k in range(3)))[:,None])
rows=[];Z=[float(v) for v in os.environ.get('ZOOM','0,0,1,1').split(',')];gl=bool(os.environ.get('GLOSS'));k=1/(Z[2]-Z[0])
for f in sys.argv[2:]:
    z=np.load(f);c=(z['x0'].min(0)+z['x0'].max(0))/2;fl=not PJ['out'][os.path.basename(f)[:-4]]['held'] if os.path.basename(f)[:-4] in PJ['out'] else False;sp=max(np.ptp(z['x0'],0).max()*1.08,.5);r=[]
    for yaw in(0,3.14):
        for v in(z['x0'],page(f,z) if os.environ.get('PAGE') else z['y']):v=v.astype(float);a=shot(v,FW,normals(v),yaw,c=c,pitch=1.2 if fl else 0,w=int(460*k),h=int(480*k),span=sp,gloss=gl);r.append(a[int(Z[1]*480*k):int(Z[3]*480*k),int(Z[0]*460*k):int(Z[2]*460*k)])
    rows.append(np.hstack(r))
w=min(r.shape[1] for r in rows);I=Image.fromarray(np.vstack([r[:,:w] for r in rows]));d=ImageDraw.Draw(I);y=0
for r,f in zip(rows,sys.argv[2:]):d.text((6,y+4),f[-60:],fill=90);y+=r.shape[0]
I.save(sys.argv[1])
