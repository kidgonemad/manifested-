# Where in the sheet do grain, creases and strong lines stand? The page check measures the whole sheet at once; this one splits it: empty room between the panels (never seen), sewn-in gathers that stay,
# a strip along real seams and pocket edges, and open cloth. Needs the panel masks smooth.py leaves in TMP_FABRIC, so run smooth.py on the piece first.
# usage: TMP_FABRIC=<folder> python where.py <piece> [map.png]
import sys,os
import numpy as np;from PIL import Image
from scipy.ndimage import gaussian_filter as g,distance_transform_edt as dt,binary_erosion as er,binary_dilation as di
R=os.path.dirname(os.path.abspath(__file__))+'/../../../';p=sys.argv[1];TMP=os.environ.get('TMP_FABRIC','/tmp')
Z=np.load(f'{TMP}/{p}_dbg.npz');M0,L0=Z['seg']>0,Z['ln'];K=f'{TMP}/{p}_keep.npy';K0=np.load(K) if os.path.exists(K) else np.zeros_like(M0);maps=[]
for s,t in(('a','s'),('c','sc')):
    if not os.path.exists(f'{R}v5.2/m/{p}-{t}.webp'):continue
    A,B=[np.asarray(Image.open(f).convert('L')).astype(np.float32) for f in(f'{R}m/{p}-{s}.webp',f'{R}v5.2/m/{p}-{t}.webp')]
    q=lambda x:x if x.shape==A.shape else np.asarray(Image.fromarray(x.astype(np.uint8)*255).resize(A.shape[::-1],0))>0
    M,ln,keep=q(M0),q(L0),q(K0);use=er(A>12,iterations=6);m=er(M,iterations=4)&use;d=dt(~ln);w=M.astype(np.float32);b=lambda x,s:g(x*w,s)/np.maximum(g(w,s),1e-3)
    seam=m&~keep&(d<=40);far=m&~keep&(d>40);C=[b(x,16)-b(x,64) for x in(A,B)];r=lambda k:C[1][k].std()/C[0][k].std() if k.sum()>99 else float('nan')
    F=[[x-g(x,1),g(x,1)-g(x,2),g(x,2)-g(x,4)] for x in(A,B)];n=np.maximum(g(far.astype(np.float32),24),1e-3);rms=lambda x:np.sqrt(g(x*x*far,24)/n)[far][::23];a,c=[[rms(v) for v in x] for x in F];live=a[0]>.35*np.median(a[0][a[0]>.25])
    P,Q=[g(x,1)-g(x,5) for x in(A,B)];top=m&(np.abs(P)>np.quantile(np.abs(P[m]),.99));near=top&((d<=9)|keep);kept=lambda k:(P[k]*Q[k]).sum()/(P[k]**2).sum()
    print(f'{p} -{t}: room {100*(use&~M).sum()/use.sum():.0f} %, gathers {100*(m&keep).sum()/m.sum():.0f} %, seam strips {100*seam.sum()/m.sum():.0f} %, open cloth {100*far.sum()/m.sum():.0f} % (blank in the photo sheet {100*(~live).mean():.0f} %)')
    print('   mean inside the panels %+.1f %%'%(100*(B[m].mean()/A[m].mean()-1)),'| grain, usual spot',*['%.2f'%(np.median(y[live])/np.median(x[live])) for x,y in zip(a,c)],f'| creases left: open cloth {r(far):.2f}, seam strips {r(seam):.2f}, gathers {r(m&keep):.2f}',f'| strongest 1 % of lines: {100*near.sum()/top.sum():.0f} % are seams, kept {kept(near):.2f}; the rest are creases, kept {kept(top&~near):.2f}')
    if len(sys.argv)>2: # red = strong lines at seams, blue = strong lines in open cloth (creases)
        S=(A.shape[1]//3,A.shape[0]//3);z=lambda x:np.asarray(Image.fromarray(x.astype(np.uint8)).resize(S,3));sm=lambda k:z(di(k)*255)>60;x,y=z(A),z(B);c=np.dstack([x]*3);c[sm(top&~near)]=[60,120,255];c[sm(near)]=[255,40,40];maps.append(np.hstack([c,np.dstack([y]*3)]))
if maps:Image.fromarray(np.vstack(maps)).save(sys.argv[2])
