# Lane "folds": the folds files themselves, format 2 (PLAN, "Fold file format 2") and check D.   folds.py <piece>
# Own reader, written from the plan and from the tee's first file, so a mistake in the builder's writer doesn't hide itself here.
import sys,os,json,gzip,struct,numpy as np,numba as nb
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from pierce import hits,edges
ROOT=os.environ.get('CHECK_ROOT') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'));w=sys.argv[1];rel=f'v5.2/m/{w}-folds.bin';f=os.path.join(ROOT,rel)
def say(name,state,got,limit,more=''):print(json.dumps(dict(lane='folds',piece=w,name=name,state=state if isinstance(state,str) else 'ok' if state else 'FAIL',got=got,limit=limit,**({'more':more} if more else {}))),flush=True)
NAMES=['size of the file','belongs to today\'s model','woman and man worn','longest shift','no spikes','passes through itself, worn','positions differ']
if not os.path.exists(f):
    for n in NAMES:say(n,'not ready','no '+rel,'the file')
    sys.exit()
def read(p):b=gzip.open(p).read();n=struct.unpack('<I',b[:4])[0];return json.loads(b[4:4+n]),b[4+n:]
H,D=read(f);size=os.path.getsize(f);say('size of the file',size<=4*1048576,'%.2f MB'%(size/1048576),'4 MB')
M,B=read(os.path.join(ROOT,{'black':'black.bin','grey':'grey.bin'}.get(w,f'm/{w}.bin')));P=M['phys'];ns=P['ns'];C=np.frombuffer(B,'<f4',P['bones']*3,P['x']).reshape(-1,3).astype(float);F=np.frombuffer(B,'<u2',P['nf']*3,P['f']).reshape(-1,3).astype(int);F=F[(F<ns).all(1)]
if w=='leather-tee' and H.get('v',1)==1: # the tee keeps its first format, one shift per point of the drawn skin. Shift, spikes, seams and "through itself" are measured in the page (page.js, folds)
    nm=H['names'];say('belongs to today\'s model',np.allclose(H['lo'],M['lo'],atol=1e-6) and np.allclose(H['hi'],M['hi'],atol=1e-6) and H['nb']==ns,f"{H['nb']} cage points",f'{ns}, same size');say('a multiple of four positions, all named',H['k']%4==0 and len(nm)==H['k'],str(H['k']),'a multiple of 4');say('woman and man worn','worn' in nm and 'worn-m' in nm,', '.join(v for v in nm if v.startswith('worn')) or 'none','worn, worn-m');sys.exit()
if H.get('v')!=2:say('format',False,f"v {H.get('v')}",'2');sys.exit()
K,n,nf,m=H['k'],H['n'],H['nf'],H['m'];L=(m+1)*(m+2)//2;IJ=[(i,j,m-i-j) for i in range(m+1) for j in range(m+1-i)];at={a:q for q,a in enumerate(IJ)}
def rows(o,r,c,scale):a=np.frombuffer(D,'u1',r*c*2,o).astype(np.int64);z=a[:r*c]|a[r*c:]<<8;return np.cumsum(((z>>1)^-(z&1)).reshape(c,r),1).T*scale
cf=np.frombuffer(D,'<u2',nf*3,H['cf']).reshape(-1,3).astype(int);lat=np.frombuffer(D,'<u2',nf*L,H['lat']).reshape(nf,L).astype(int);x=rows(H['x'],n,3,H['sx']);x+=np.array(H['xlo']) if 'xlo' in H else C[cf[0,0]]-x[lat[0,at[(m,0,0)]]]   # where the steps start; a first test file did not say it
same=np.allclose(H['lo'],M['lo'],atol=1e-6) and np.allclose(H['hi'],M['hi'],atol=1e-6) and H['nb']==ns and len(cf)==len(F) and np.array_equal(np.sort(np.sort(cf,1).view('i8,i8,i8').ravel()) if 0 else np.unique(np.sort(cf,1),axis=0),np.unique(np.sort(F,1),axis=0));say('belongs to today\'s model',bool(same),f"{H['nb']} cage points, {len(cf)} triangles"+('' if same else ', does not match'),f'{ns} cage points, {len(F)} triangles, same corners and size')
photo=x   # the sweats: the file holds the ironed cloth and two shifts back to the cloth as photographed, which is what lies on the model
if 'fl' in H and 'fr' in H:photo=x-rows(H['fl'],n,3,H['sd'])-rows(H['fr'],n,3,H['sd'])
c=np.array([at[(m,0,0)],at[(0,m,0)],at[(0,0,m)]]);e=np.linalg.norm(photo[lat[:,c]]-C[cf],axis=2).max() if lat.max()<n else 9.;say('the sheet lies on the model',lat.max()<n and len(np.unique(lat))==n and e<.002,'corners %.2f mm off, %d of %d points used'%(e*1000,len(np.unique(lat)),n),'2 mm, all')
nm,mo=H['names'],H['mode'];say('a multiple of four positions, all named',K%4==0 and len(nm)==K==len(mo) and {0,1,2}<=set(mo),f'{K}: {sum(v==0 for v in mo)} worn, {sum(v==1 for v in mo)} on the rail, {sum(v==2 for v in mo)} on the floor','a multiple of 4, some of each');say('woman and man worn','worn' in nm and 'worn-m' in nm,', '.join(v for v in nm if v.startswith('worn')) or 'none','worn, worn-m')
T=[]
for i in range(m):
    for j in range(m-i):
        k=m-i-j;T.append((at[i+1,j,k-1],at[i,j+1,k-1],at[i,j,k]))
        if i+j<m-1:T.append((at[i+1,j,k-1],at[i+1,j+1,k-2],at[i,j+1,k-1]))
FW=lat[:,np.array(T)].reshape(-1,3);FW=FW[(FW[:,0]!=FW[:,1])&(FW[:,1]!=FW[:,2])&(FW[:,0]!=FW[:,2])];E=edges(FW)
@nb.njit
def undo(z,n,S,N,K): # every point is stored as the difference to the middle of its finished neighbours, or to the point before it
    out=np.empty((K,n,3),np.int64)
    for k in range(K):
        for c in range(3):
            l=0
            for i in range(n):
                s=S[i];g=S[i+1]-s
                if g:
                    t=0
                    for q in range(s,S[i+1]):t+=out[k,N[q],c]
                    t=(2*t+g)//(2*g)
                else:t=l
                out[k,i,c]=t+z[(k*3+c)*n+i];l=out[k,i,c]
    return out
tri=np.r_[FW[:,[0,1]],FW[:,[1,2]],FW[:,[2,0]]];hi=tri.max(1);lo=tri.min(1);o=np.argsort(hi,kind='stable');S_=np.searchsorted(hi[o],np.arange(n+1));a=np.frombuffer(D,'u1',K*3*n*2,H['d']).astype(np.int64);z=a[:K*3*n]|a[K*3*n:]<<8;z=(z>>1)^-(z&1);d=undo(z,n,S_.astype(np.int64),lo[o].astype(np.int64),K)*H['sd']
if not np.isfinite(d).all() or np.abs(d).max()>1:say('longest shift',False,'the shifts read as nonsense (%.1f m)'%np.abs(d).max(),'60 mm');sys.exit()
r=np.linalg.norm(d,axis=2);q=np.unravel_index(r.argmax(),r.shape);say('longest shift',float(r.max())<=.06,'%.1f mm (%s)'%(r.max()*1000,nm[q[0]]),'60 mm','middle of all points %.1f mm'%(np.median(r)*1000))
# limits as in page.js: a leaning fold is steeper than 1x, a spike is a jump of several times the distance (the accepted tee: 0.34 % over 1x, steepest 1.9x)
le=np.linalg.norm(x[E[:,0]]-x[E[:,1]],axis=1);ok=le>2e-4;E1=E[ok];u=[np.linalg.norm(d[k][E1[:,0]]-d[k][E1[:,1]],axis=1)/le[ok] for k in range(K)];bad=[(q>1).mean() for q in u];top=[q.max() for q in u];k=int(np.argmax(bad));j=int(np.argmax(top));say('no spikes',bad[k]<=.005 and top[j]<=3,'%.3f %% of the edges over 1x (%s), steepest %.1fx (%s)'%(bad[k]*100,nm[k],top[j],nm[j]),'0.5 % over 1x their length, none over 3x',', '.join('%s %.2f %%, %.1fx'%(nm[i],bad[i]*100,top[i]) for i in np.argsort(bad)[::-1][:5]))
W=[i for i in range(K) if nm[i] in('worn','worn-m')]
if W:
    b0=int(hits(x,FW,E,.008));t=[];good=True
    for k in W:v=int(hits(x+d[k],FW,E,.008));t.append(f'{nm[k]} {v}');good&=v<=max(b0*1.25,b0+len(E)*.001)
    say('passes through itself, worn',good,'pierced edges: '+', '.join(t)+f' (smooth sheet {b0})','the smooth sheet + 25 % (or 0.1 % of all edges)')
else:say('passes through itself, worn','not ready','no worn position','worn, worn-m')
pl=[i for i in range(K) if mo[i]==0 and not nm[i].startswith('worn')];pr=[(i,j,float(np.sqrt(((d[i]-d[j])**2).sum(1).mean()))) for a_,i in enumerate(pl) for j in pl[:a_]]
if pr:
    i,j,v=min(pr,key=lambda t:t[2]);say('positions differ',v>.0005,'%s and %s only differ by %.2f mm'%(nm[i],nm[j],v*1000),'> 0.5 mm between any two pulled positions')
