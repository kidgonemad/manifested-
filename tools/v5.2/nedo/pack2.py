# NeDO results -> <piece>-folds.bin, format 2.   PIECE=<folder> python pack2.py <results> <out.bin> [key=value for the header …]      SD=<step of the shift in metres>
# PLAIN=1: only what NeDO itself gives, for the comparison page: no photo creases, no memory on the page, and nothing made softer by calm.py
# gzip of: header length (u32), JSON header, blocks. Points of the sheet are stored per cage triangle (lat), so any page mesh that rides on the cage can use them.
import sys,os,gzip,struct,json,numpy as np,numba as nbj
def enc(a): # (rows,k) -> steps from row to row, zigzag, low bytes then high bytes
    a=np.round(a).astype(np.int64);d=np.diff(a,axis=0,prepend=0);z=((d<<1)^(d>>63)).T.reshape(-1);assert z.max()<65536;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
def tris(lat,m): # the small triangles, both from the lattice alone
    IJ=[(i,j) for i in range(m+1) for j in range(m+1-i)];at={a:k for k,a in enumerate(IJ)};T=[]
    for i in range(m):
        for j in range(m-i):
            T.append((at[i+1,j],at[i,j+1],at[i,j]))
            if i+j<m-1:T.append((at[i+1,j],at[i+1,j+1],at[i,j+1]))
    return lat[:,np.array(T)].reshape(-1,3)
def before(FT,n): # for every point: its neighbours with a smaller number (one entry per triangle side, so an inner side counts twice)
    a=np.r_[FT[:,[0,1]],FT[:,[1,2]],FT[:,[2,0]]];hi,lo=a.max(1),a.min(1);o=np.argsort(hi,kind='stable');return np.r_[0,np.cumsum(np.bincount(hi,minlength=n))].astype(np.int64),lo[o].astype(np.int64)
@nbj.njit(cache=True)
def near(A,off,L,back): # difference to the mean of the finished neighbours (rounded half up); without any: to the point before
    n=len(A);E=np.zeros_like(A)
    for i in range(n):
        c=off[i+1]-off[i]
        for k in range(3):
            if c:
                s=0
                for e in range(off[i],off[i+1]):s+=(E if back else A)[L[e],k]
                p=(2*s+c)//(2*c)
            else:p=((E if back else A)[i-1,k] if i else 0)
            E[i,k]=A[i,k]+p if back else A[i,k]-p
    return E
def read(f): # back again, the way the page does it
    b=gzip.open(f).read();hl=struct.unpack('<I',b[:4])[0];H=json.loads(b[4:4+hl]);B=4+hl;assert B%4==0
    def by(o,c):q=np.frombuffer(b,'u1',c*2,B+o).astype(np.int64);z=q[:c]|q[c:]<<8;return (z>>1)^-(z&1)
    def dec(o,n,k):return np.cumsum(by(o,n*k).reshape(k,n),1).T
    m,k,n,nb,nf=(H[q] for q in('m','k','n','nb','nf'));L=(m+1)*(m+2)//2;R=dict(cf=np.frombuffer(b,'<u2',nf*3,B+H['cf']).reshape(-1,3).astype(int),lat=np.frombuffer(b,'<u2',nf*L,B+H['lat']).reshape(-1,L).astype(int),x=dec(H['x'],n,3)*H['sx']+H['xlo'])
    R['f']=dec(H['f'],nb*k,6).reshape(k,nb,6)*H['sf'];R['b']=dec(H['b'],nb*k,6).reshape(k,nb,6)*H['sb0'];off,lo=before(tris(R['lat'],m),n);e=by(H['d'],n*3*k).reshape(k,3,n);R['d']=np.stack([near(e[i].T.copy(),off,lo,True) for i in range(k)])*H['sd']
    if H['flat']:R['fl']=dec(H['fl'],n,3)*H['sd'];R['fc']=np.frombuffer(b,'u1',n,B+H['fc'])/255
    return H,R
if __name__=='__main__':
    from match import *
    run,out=sys.argv[1:3];A=dict(a.split('=') for a in sys.argv[3:]);sd=float(os.environ.get('SD','1e-4'));sf,sb0,sx=5e-4,.02,4e-5;TR=[n for n in NAMES if os.path.exists(f'{run}/{n}.npz')]
    AS={}
    if os.environ.get('TEST') and 'worn' not in TR:TR=['worn']+TR;AS={'worn':'empty'} # a first file to try the page with, before anybody wears the piece
    PLAIN=dict(rest=1.,keep=[-2,-1],lie=0.,mem=0.) if os.environ.get('PLAIN') else {}
    if PLAIN:CALM[:]=[None]
    while len(TR)%4:TR.append(TR[len(TR)%4])
    of=lambda n:AS.get(n,n)
    m=int(M['m']);lat=M['lat'];K=len(TR);DK=[fold(np.load(f'{run}/{of(n)}.npz'),of(n)) for n in TR];FK=[feat(of(n)) for n in TR];BK=[sm(bend(of(n))) for n in TR];off,lo=before(tris(lat,m),nw);xl=X.min(0)
    def shifts(DD):
        e=np.concatenate([near(np.round(D/sd).astype(np.int64),off,lo,False).T.reshape(-1) for D in DD]);z=(e<<1)^(e>>63);assert z.max()<65536;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
    B=dict(cf=CF.astype('<u2').tobytes(),lat=lat.astype('<u2').tobytes(),x=enc((X-xl)/sx),f=enc(np.concatenate(FK)/sf),b=enc(np.concatenate(BK)/sb0),d=shifts(DK));flatf=D+'flat.npz';fl=os.path.exists(flatf) and not os.environ.get('NOFLAT')
    # fl: the softened way from the photographed to the ironed cloth, it moves every layer. fr: what it leaves out, so the page gets the photographed cloth back exactly
    if fl:SHEET=np.load(D+'sheet.npz')['X'].astype(float)
    if fl:q=np.load(flatf);B['fl']=enc(q['fl']/sd);B['fr']=enc((q['Xs'].astype(float)-SHEET-q['fl'])/sd);B['fc']=np.clip(np.round(q['fc'].reshape(-1)*255 if q['fc'].dtype.kind=='f' else q['fc'].reshape(-1)),0,255).astype(np.uint8).tobytes()
    o={};b=b''
    for k,v in B.items():b+=b'\0'*(-len(b)%4);o[k]=len(b);b+=v
    who=[PJ['out'].get(n,{}).get('who') or ('w' if n=='worn' else '') for n in TR];H=dict(v=2,m=m,k=K,names=TR,mode=[0 if n in AS else mode(n) for n in TR],who=who,n=nw,nb=nb,nf=len(CF),lo=M['lo'].tolist(),hi=M['hi'].tolist(),xlo=xl.tolist(),cage=round(float(C.astype(np.float32).astype(np.float64).sum()),3),sx=sx,sd=sd,sf=sf,sb0=sb0,flat=int(fl),turn=TURN.tolist(),**{**HEAD,**PLAIN,**{k:json.loads(v) for k,v in A.items()}},**o)
    h=json.dumps(H).encode();h+=b' '*(-(len(h)+4)%4);z=gzip.compress(struct.pack('<I',len(h))+h+b,9,mtime=0);open(out+'.new','wb').write(z);os.replace(out+'.new',out)
    H2,R=read(out);w=lambda a,b:np.abs(a-b).max();assert (R['lat']==lat).all() and (R['cf']==CF).all()
    print(os.path.basename(out),'%.2f MB'%(len(z)/1e6),'| %d positions %d points'%(K,nw),'| read back, worst error mm: shift %.3f place %.3f, stretch %.4f bend %.3f'%(w(R['d'],np.array(DK))*1e3,w(R['x'],X)*1e3,w(R['f'],np.array(FK)),w(R['b'],np.array(BK))),'| shift mm p99/max %.1f/%.1f'%tuple(np.percentile(np.linalg.norm(DK,axis=2),[99,100])*1e3))
