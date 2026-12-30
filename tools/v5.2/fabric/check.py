# measures the smooth sheets against the photo sheets.   python check.py [folder with the -s sheets, default v5.2/m] [piece…]
#   creases   how strong the pattern is at each size (mm), photo -> smooth, inside the panels away from seams. Under 2 mm is grain and should stay, over 4 mm is creases and should go
#   seams     how deep the sewn lines are, photo -> smooth
#   light     brightness of every 60 mm spot as it is drawn (sheet x light per corner), smooth / photo: should be 1, or the mix of the two would flicker. (Leather: with the power its gloss has)
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from smooth import *
def check(piece,folder):
    H=lambda f:np.asarray(Image.open(f).convert('YCbCr')).astype(np.float32);src=f'{ROOT}/m/{piece}-a.webp';new=f'{folder}/{piece}-s.webp';A,B=H(src),H(new);S=SET[piece];hood='hoodie' in piece;M=Model(piece);h,w=A.shape[:2];D=maps(M,w,h,f'm/{piece}-a.webp');ln,th,ov=lines(M,D,src);seg,n=segments(D['isl'],ln,D['par']);m=seg>0;mm=float(np.median(D['mm'][m]));d=DT(~ln)*mm;ins=m&(d>9)
    if S['keep']:ins&=KEEP[S['keep']](D,M,ln,th,seg)<.02
    print(f"\n{piece}   same size {A.shape==B.shape}, {os.path.getsize(src)//1024} -> {os.path.getsize(new)//1024} KB")
    P=[('light',A[...,0],B[...,0]),('lean 1',A[...,1],B[...,1]),('lean 2',A[...,2],B[...,2])]
    if hood:Ac,Bc=H(f'{ROOT}/m/{piece}-c.webp'),H(f'{folder}/{piece}-sc.webp');P.append(('colour',Ac[...,0],Bc[...,0]));print(f"   colour sheet {os.path.getsize(f'{ROOT}/m/{piece}-c.webp')//1024} -> {os.path.getsize(f'{folder}/{piece}-sc.webp')//1024} KB")
    wt=m.astype(np.float32);R=[.5,1,2,4,8,16,32];print('   mean and spread in the panels:',', '.join(f"{k} {a[m].mean(dtype=np.float64):.1f}/{a[m].std(dtype=np.float64):.1f} -> {b[m].mean(dtype=np.float64):.1f}/{b[m].std(dtype=np.float64):.1f}" for k,a,b in P));print('   size mm      '+''.join(f'{x:>13}' for x in ['.5-1','1-2','2-4','4-8','8-16','16-32']))
    for k,a,b in P:
        s=[]
        for x in(a,b):l=[lp(x,wt,r/mm/2) for r in R];s.append([(l[i]-l[i+1])[ins].std(dtype=np.float64) for i in range(6)])
        print(f'   {k:12} '+''.join(f'{p:6.2f}>{q:5.2f} ' for p,q in zip(*s)))
    t=binary_dilation(th,iterations=1)&m;f=m&(d>5)&(d<9)
    if th.any():print('   seams, light on the line minus beside it: %.1f -> %.1f'%tuple(x[...,0][t].mean(dtype=np.float64)-x[...,0][f].mean(dtype=np.float64) for x in(A,B)))
    lum=lambda y:(np.maximum(y,1)/255)**2.2;pw=S['pw'];LA,LB=[(np.maximum(D['C'],.002)*light(x[...,0])*(lum(c[...,0]) if hood else 1))**pw for x,c in((A,Ac if hood else 0),(B,Bc if hood else 0))];k=int(60/mm);q=lambda x:np.add.reduceat(np.add.reduceat(np.where(m,x,0).astype(np.float64),np.arange(0,h,k),0),np.arange(0,w,k),1)
    c=q(np.ones((h,w)));r=(q(LB)/np.maximum(q(LA),1e-9))[c>.4*k*k];print('   light per 60 mm spot, smooth / photo: middle %.2f, 10%% %.2f, 90%% %.2f, whole %.3f'%(np.median(r),*np.percentile(r,[10,90]),LB[m].sum(dtype=np.float64)/LA[m].sum(dtype=np.float64)))
if __name__=='__main__':
    a=sys.argv[1:];folder=a.pop(0) if a and os.path.isdir(a[0]) else ROOT+'/v5.2/m'
    for p in a or SET:check(p,folder)
