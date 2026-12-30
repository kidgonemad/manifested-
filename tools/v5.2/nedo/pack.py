# NeDO results -> leather-tee-folds.bin.   WORK=<folder> python pack.py <results> <out.bin> s r ease deep sb pen
from feat import *
run,out=sys.argv[1:3];s,r,ease,deep,sb=[float(v) for v in sys.argv[3:8]];sb0=.02;sd=float(os.environ.get('SD','8e-5'));sf=5e-4
DK=[fold(run,n) for n in TR];FK=[feat(n) for n in TR];BK=[SM@(SM@bend(n)) for n in TR];n=len(X);K=len(TR);assert K%4==0
def enc(a): # (rows,k) -> steps, zigzag, low bytes then high bytes
    a=np.round(a).astype(np.int64);d=np.diff(a,axis=0,prepend=0);z=((d<<1)^(d>>63)).T.reshape(-1);assert z.max()<65536;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
f=enc(np.concatenate(FK)/sf);I=M['f'].astype(int);wl0=first[W];FA=wl0[I];lo_=[[] for _ in range(n)]
for a_,b_,c_ in FA:
    for u,v in((a_,b_),(b_,c_),(c_,a_)):
        if u!=v:lo_[max(u,v)].append(min(u,v))
def near(DD): # every point as the difference to its finished neighbours, one direction after the other
    out=[]
    for A in DD:
        A=np.round(A/sd).astype(np.int64);E=np.zeros_like(A);last=np.zeros(3,np.int64)
        for i in range(n):
            if wl0[i]!=i:continue
            L=lo_[i]
            p_=(2*A[L].sum(0)+len(L))//(2*len(L)) if L else last
            E[i]=A[i]-p_;last=A[i]
        out.append(E.T.reshape(-1))
    e=np.concatenate(out);z=(e<<1)^(e>>63);assert z.max()<65536;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
d=near(DK);bb=enc(np.concatenate(BK)/sb0);wl=first[W].astype('<u2').tobytes()
o={};b=b'';
for k,v in(('f',f),('b',bb),('d',d),('w',wl)):b+=b'\0'*(-len(b)%4);o[k]=len(b);b+=v
pen=float(sys.argv[8]) if len(sys.argv)>8 else 4.;H=dict(names=TR,mode=[mode(n) for n in TR],who=[PJ['out'][n].get('who') or '' if mode(n)==0 else '' for n in TR],pen=pen,all=.5,gain=1.15,mem=.3,wear=0.,fade=20,mode0=[0. for n in TR],rest=.25,keep=[5,34],lie=.5,back=.8,k=K,n=n,nb=nb,sd=sd,sf=sf,s=s,r=int(r),ease=ease,sb=sb,sb0=sb0,deep=deep,look=dict(BX='.5',SO='.7',GB='.10',GT='2.6',GK='2.8',GW='.10',GR='3.2',OC='1.7',FZ='.063'),lo=M['lo'].tolist(),hi=M['hi'].tolist(),**o);h=json.dumps(H).encode();h+=b' '*(-(len(h)+4)%4)
# PLAIN: only what NeDO itself gives, without the photo's creases and without the page's own memory
if os.environ.get('PLAIN'):H.update(rest=1.,keep=[-2,-1],lie=0.,mem=0.);h=json.dumps(H).encode();h+=b' '*(-(len(h)+4)%4)
z=gzip.compress(struct.pack('<I',len(h))+h+b,9,mtime=0);open(out+'.new','wb').write(z);os.replace(out+'.new',out);print(out,len(z),'raw',len(b))
