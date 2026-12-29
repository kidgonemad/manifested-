# The side of the long hoodie: the back panel of the vest folds over the front panel, because the straps pull the hoodie tight.
#   python -I side.py <folder with the previous model> <folder for the new one> [piece, default strapped-hoodie]
#     reads  <previous>/m/<piece>.bin, -a.webp (light sheet), -c.webp (colour sheet)         writes the same three files to <new>/m/ and, byte for byte the same, to <new>/v6/m/
#     and <new>/v5.2/m/<piece>-s.webp and -sc.webp, the two sheets without fixed creases: the old ones, with only the changed panels taken from ../v5.2/fabric/smooth.py
# What it does, below the lower strap, on both sides:
#   1 the flap     The front end of the back panel gets the outline it has in the shop's photo: a nearly vertical edge from the strap down to a corner, and a hem that slopes down to the side. Its points only slide
#                  along the cloth, so the pattern is not stretched. It rests on the front panel, and its edge is a turned one, 3 mm thick. The stitches go along
#   2 the fold     Beside that edge the front panel bunches into a soft fold that comes down from the strap
#   3 the hanging  Every moved point hangs on the triangle of the moving cloth below it. The flap's edge hangs on the same places as the front panel under it, and the hidden end of the front panel on the
#                  same places as the flap over it and 5 to 8 mm lower, so the two layers move as one and never come through each other
#   4 the light    Shadow of the edge on the front panel; the flap is as bright as the panels on both sides of it
#   5 the sheets   The flap had no picture of its own, only plain grey. It gets cloth from the back panel (light and colour together, cut from the other side of the body), with grooves along its stitches
# The moving cloth (header.phys) and every count and offset in the file stay as they are: the new points take the places of the old ones.
import sys,os,gzip,json,struct,shutil,subprocess,tempfile,numpy as np
from PIL import Image
from scipy.interpolate import RBFInterpolator,LinearNDInterpolator
from scipy.ndimage import gaussian_filter,distance_transform_edt
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.sparse.csgraph import connected_components
HERE=os.path.dirname(os.path.abspath(__file__));W,Hh=2048,2560;PX=np.array([W,Hh],float)
# all outlines in dots of the light sheet (one dot of the back panel = 0.615 mm), y grows upwards on the body. -1: the wearer's right side, +1: the left side
#   top: where the edge meets the old one again (hidden under the strap); high: the edge at the strap; corner; join: from here on the hem is the old one
SET={'strapped-hoodie':dict(rows=[(1098,1426),(1426,1501)],panel=(75,860,1090,1501),mm=.615,low=.36,
  side={-1:dict(top=(81,1501),high=(34,1440),corner=(43,1210),hem=[(150,1163)],join=(262,1121),old=(110,1210),src=(470,26),cut=222,shadow=(.74,.0095),fold=(.0070,.010,.024,.0085),calm=.6,contact=.72,quiet=(.5,150),taper=(26,100)),
         1:dict(top=(855,1501),high=(853,1440),corner=(832,1204),hem=[(738,1147)],join=(674,1121),old=(822,1204),src=(-335,0),cut=716,shadow=(.70,.0080),fold=(.0062,.009,.021,.0080),band=(34,.45),contact=.68,bright=1.2,sidelight=1.3)})}
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
unit=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
KEYS=[(.62,(-.60,.52,.61)),(.34,(-.52,.42,-.74)),(.30,(.64,.50,-.58)),(.14,(.75,.2,.62))]
lit=lambda n:.42+.22*n[...,1]+sum(w*np.maximum(0,n@np.array(d)) for w,d in KEYS)   # the light of engine.js
# ---------- the file ----------
class File:
    def __init__(s,f):
        b=gzip.open(f).read();n=struct.unpack('<I',b[:4])[0];s.head=b[:4+n];s.H=json.loads(b[4:4+n]);s.d=bytearray(b[4+n:]);s.lo,s.hi=np.array(s.H['lo']),np.array(s.H['hi'])
    def und(s,o,n,k,t='<u2'):return np.cumsum(np.frombuffer(s.d,'<i2',n*k,o).reshape(k,n).astype(np.int64),1).T.astype(t).astype(np.int64)
    def pl(s,o,n,k,t='u1'):return np.frombuffer(s.d,t,n*k,o).reshape(k,n).T.astype(np.int64)
    def put(s,o,a):b=a.tobytes();s.d[o:o+len(b)]=b
    def delta(s,o,a):a=np.asarray(a).round().astype(np.int64).T;s.put(o,(np.diff(a,axis=1,prepend=0)&65535).astype('<u2'))
    def part(s,name):
        p=next(p for p in s.H['parts'] if p['name']==name);n=p['n'];q=s.und(p['p'],n,3);b=s.lo+q/65535*(s.hi-s.lo);r=dict(p=p,n=n,q=q,X=np.c_[b[:,0],b[:,2],-b[:,1]]);v=s.pl(p['nr'],n,3,'i1');r['nq']=v
        r['N']=unit(np.c_[v[:,0],v[:,2],-v[:,1]].astype(float));r['on']=(s.pl(p['c_on'],n,3)/255.)**2*1.6;r['off']=(s.pl(p['c_off'],n,3)/255.)**2*1.6;r['bi']=s.und(p['bi'],n,3);r['bw']=s.pl(p['bw'],n,2)
        if p['uv']>=0:r['uv']=s.und(p['uv'],n,2,'<i2').astype(float)
        if p['at']>=0:r['at']=s.und(p['at'],n,2)/65535*PX
        r['F']=np.cumsum(np.frombuffer(s.d,'<i4',p['i'],p['ix']).astype(np.int64)).reshape(-1,3);r['same']=np.ones(n,bool);return r
    def write(s,r): # points marked in r['same'] keep their old numbers to the last digit
        p,n=r['p'],r['n'];k=r['same'];X=r['X'];b=np.c_[X[:,0],-X[:,2],X[:,1]];q=((b-s.lo)/(s.hi-s.lo)*65535).round();assert q[~k].min(initial=0)>=0 and q[~k].max(initial=0)<=65535;q[k]=r['q'][k];s.delta(p['p'],q)
        v=np.c_[r['N'][:,0],-r['N'][:,2],r['N'][:,1]]*127;v=v.round().astype(int);v[k]=r['nq'][k];s.put(p['nr'],v.clip(-127,127).astype('i1').T)
        for a in('on','off'):
            o=p['c_'+a];c=s.pl(o,n,3).copy();z=(np.sqrt(np.clip(r[a],0,1.6)/1.6)*255).round().astype(int);m=r.get('lit',~k);c[m]=z[m];s.put(o,c.astype('u1').T)
        assert r["bw"].min()>=0 and r['bw'][~k].sum(1).max(initial=0)<=255;s.delta(p['bi'],r['bi']);s.put(p['bw'],r['bw'].astype('u1').T)
        if 'uv' in r:s.delta(p['uv'],r['uv'])
        if 'at' in r:s.delta(p['at'],r['at']/PX*65535)
        f=r['F'].reshape(-1);s.put(p['ix'],np.diff(f,prepend=0).astype('<i4'))
    def save(s,f):
        os.makedirs(os.path.dirname(f),exist_ok=True)
        with open(f,'wb') as o:
            with gzip.GzipFile('',mode='wb',compresslevel=9,fileobj=o,mtime=0) as z:z.write(s.head+bytes(s.d))
# ---------- round the body: angle (stretched so front, side and back get even shares), height, distance from the axis ----------
K=.45
def pol(X):return np.arctan2(X[:,0]*K,X[:,2]),np.hypot(X[:,0],X[:,2])
def xyz(th,y,ro):f=np.arctan2(np.sin(th)/K,np.cos(th));return np.c_[ro*np.sin(f),y,ro*np.cos(f)]
def closest(Q,V,F,D0=False): # nearest place on the triangles F: triangle corners and weights
    a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]];ab,ac,bc=b-a,c-a,c-b;bi=np.zeros((len(Q),3),np.int64);bw=np.zeros((len(Q),3));T=np.zeros(len(Q),int);D=np.zeros(len(Q));dot=lambda u,v:(u*v).sum(1)
    for i,p in enumerate(Q):
        ap,bp,cp=p-a,p-b,p-c;d1,d2,d3,d4,d5,d6=dot(ab,ap),dot(ac,ap),dot(ab,bp),dot(ac,bp),dot(ab,cp),dot(ac,cp);vc=d1*d4-d3*d2;vb=d5*d2-d1*d6;va=d3*d6-d5*d4;den=va+vb+vc+1e-30;v,w=vb/den,vc/den;out=(va<0)|(vb<0)|(vc<0)
        t1=np.clip(d1/(dot(ab,ab)+1e-30),0,1);t2=np.clip(d2/(dot(ac,ac)+1e-30),0,1);t3=np.clip(dot(bc,bp)/(dot(bc,bc)+1e-30),0,1);o=0*t1;C=(a+ab*v[:,None]+ac*w[:,None],a+ab*t1[:,None],a+ac*t2[:,None],b+bc*t3[:,None]);Z=((1-v-w,v,w),(1-t1,t1,o),(1-t2,o,t2),(o,1-t3,t3))
        E=np.array([((k-p)**2).sum(1) for k in C]);E[0][out]=9;j,t=np.unravel_index(E.argmin(),E.shape);bi[i]=F[t];bw[i]=[z[t] for z in Z[j]];T[i]=t;D[i]=E[j,t]**.5
    return bi,bw,T,D
def whole(w): # three weights as two bytes; the first is what is left
    w=np.clip(w,0,1);w=w/w.sum(1)[:,None];b=np.floor(w[:,1:]*255+.5).astype(np.int64);x=b.sum(1)-255;i=np.nonzero(x>0)[0];b[i,b[i].argmax(1)]-=x[i];return b
def rbf(p,v,s=0.,n=None):return RBFInterpolator(p,v,kernel='thin_plate_spline',smoothing=s,neighbors=n)
def thin(q,n):i=np.nonzero(q)[0];return i[np.linspace(0,len(i)-1,min(n,len(i))).astype(int)]
def curve(P,n):d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];t=np.linspace(0,d[-1],n);return np.c_[np.interp(t,d,P[:,0]),np.interp(t,d,P[:,1])]
def soft(P,r): # a line with its corners rounded
    Q=curve(P,900);l=np.linalg.norm(Q[1]-Q[0]);s=r/l;return np.c_[gaussian_filter(Q[:,0],s,mode='nearest'),gaussian_filter(Q[:,1],s,mode='nearest')] if r else Q
def inward(P,d,c): # the same line, d dots further in (c: a place inside)
    t=unit(np.gradient(P,axis=0));n=np.c_[-t[:,1],t[:,0]];n*=np.sign(((c-P)*n).sum())or 1;return P+n*d
def normals(X,F,n):
    u,i=np.unique(np.round(X/2e-6).astype(np.int64),axis=0,return_inverse=True);i=i.ravel();G=i[F];c=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]);N=np.zeros((len(u),3))
    for k in range(3):np.add.at(N,G[:,k],c)
    return unit(N)[i]
# ---------- painting ----------
def raster(at,F,V): # per dot of the sheet the value V of the points, straight across each triangle
    x0,y0=np.floor(at[F].min((0,1))).astype(int)-1;x1,y1=np.ceil(at[F].max((0,1))).astype(int)+2;x0,y0=max(x0,0),max(y0,0);O=np.full((y1-y0,x1-x0,V.shape[1]),np.nan)
    for f in F:
        a,b,c=at[f];d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(d)<1e-9:continue
        lx,ly=np.floor(at[f].min(0)-.5).astype(int);hx,hy=np.ceil(at[f].max(0)).astype(int);xx,yy=np.meshgrid(np.arange(max(lx,x0),min(hx+1,x1)),np.arange(max(ly,y0),min(hy+1,y1)));px,py=xx+.5,yy+.5
        u=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))/d;v=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))/d;m=(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6);O[yy[m]-y0,xx[m]-x0]=(1-u-v)[m][:,None]*V[f[0]]+u[m][:,None]*V[f[1]]+v[m][:,None]*V[f[2]]
    return O,x0,y0
light=lambda Y:(np.maximum(Y/255-.28,0)*3)**2
unlight=lambda D:(np.sqrt(np.maximum(D,0))/3+.28)*255
def signed(Q,P): # distance to the closed outline P, negative inside
    n=np.linalg.norm(np.roll(P,-1,0)-P,axis=1);R=np.concatenate([P[i]+(P[(i+1)%len(P)]-P[i])*np.linspace(0,1,max(2,int(l/n.sum()*4000)),endpoint=False)[:,None] for i,l in enumerate(n)]);d=cKDTree(R).query(Q)[0];x,y=Q[:,0],Q[:,1];inn=np.zeros(len(Q),bool)
    for (x0,y0),(x1,y1) in zip(P,np.roll(P,-1,0)):
        c=(y0>y)!=(y1>y)
        if c.any():inn[c]^=x[c]<x0+(y[c]-y0)/(y1-y0+1e-30)*(x1-x0)
    return np.where(inn,-d,d)
def chain(E,a,b): # the points of a border from a to b, the shorter way
    nx={}
    for u,v in E:nx.setdefault(u,[]).append(v);nx.setdefault(v,[]).append(u)
    from collections import deque
    q,pr=deque([a]),{a:-1}
    while q:
        i=q.popleft()
        for j in nx[i]:
            if j not in pr:pr[j]=i;q.append(j)
    o=[b]
    while o[-1]!=a:o.append(pr[o[-1]])
    return np.array(o[::-1])
def split(P,c):i=int(np.linalg.norm(P-c,axis=1).argmin());return P[:i+1],P[i:]
def slide(O,Nw,corner,old,inside): # how the pattern slides: border on border, and the first 16 mm next to it stay stiff, so hem and stitches keep their distance
    o=split(curve(O,900),old);n=split(curve(Nw,900),corner);u=[unit(n[0][-1]-n[0][-60]),unit(n[1][59]-n[1][0])];ang=np.pi-np.arccos(np.clip(u[0]@u[1],-1,1));A,B=[],[]
    for d in(0,13,26):
        for k in(0,1):
            m=len(n[k]);cut=int(m*min(.6,d/np.tan(ang/2)/np.linalg.norm(np.diff(n[k],axis=0),axis=1).sum()));x=inward(n[k],d,inside);x=x[:m-cut] if k==0 else x[cut:];A.append(curve(inward(o[k],d,inside),26));B.append(curve(x,26))
    return np.concatenate(A),np.concatenate(B)
def fill(F,n,known,val): # a soft run between known values over a mesh
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);A=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();A.data[:]=1;g=np.asarray(A.sum(1)).ravel();u=np.nonzero(~known&(g>0))[0];k=np.nonzero(known)[0];o=val.copy()
    if len(u):
        from scipy.sparse import diags
        o[u]=spsolve((diags(g[u])-A[u][:,u]).tocsc(),A[u][:,k]@val[k])
    return o
def main(prev,out,piece='strapped-hoodie'):
    C=SET[piece];M=File(f'{prev}/m/{piece}.bin');H=M.H;ph=H['phys'];cx=np.frombuffer(M.d,'<f4',ph['n']*3,ph['x']).reshape(-1,3).astype(float);cf=np.frombuffer(M.d,'<u2',ph['nf']*3,ph['f']).reshape(-1,3).astype(int);phys0=bytes(M.d[ph['hg']:])
    v=M.part('vest');t=M.part('thread');X,N,at,F,n=v['X'],v['N'],v['at'],v['F'],v['n'];X0,N0,at0=X.copy(),N.copy(),at.copy();same=v['same']
    ch=connected_components(coo_matrix((np.ones(2*len(F)),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(n,n)))[1];size=np.bincount(ch);big=[c for c in np.nonzero(size>400)[0]]
    box=lambda c:(at[ch==c].min(0),at[ch==c].max(0));lowc=[c for c in big if X[ch==c][:,1].min()<C['low']]
    _,wd=np.unique(v['q'],axis=0,return_inverse=True);wd=wd.ravel();sew=connected_components(coo_matrix((np.ones(2*len(F)),(np.r_[wd[F[:,0]],wd[F[:,1]]],np.r_[wd[F[:,1]],wd[F[:,2]]])),(n,n)))[1][wd];low=max(lowc,key=lambda c:size[c]*(box(c)[1][1]>1000)*(X[ch==c][:,1].min()<.2))   # the back panel, and what is sewn to it (the straps lie loose on it)
    pan=[c for c in lowc if sew[ch==c][0]==sew[ch==low][0] and any(abs(box(c)[0][1]-a)<6 and abs(box(c)[1][1]-b)<6 for a,b in C['rows']) and box(c)[1][0]-box(c)[0][0]>600];assert len(pan)==len(C['rows']),pan
    fr={int(np.sign(X[ch==c][:,0].mean())):c for c in lowc if box(c)[1][1]<400};assert set(fr)=={-1,1}
    P=np.isin(ch,pan);FP=F[P[F[:,0]]];rep=np.zeros(wd.max()+1,int);idx=np.nonzero(P)[0];rep[wd[idx]]=idx
    e=np.sort(np.concatenate([wd[FP[:,[0,1]]],wd[FP[:,[1,2]]],wd[FP[:,[2,0]]]]),axis=1);e,k=np.unique(e,axis=0,return_counts=True);bd=e[k==1];bv=np.unique(bd)
    use=(cx[cf][:,:,1].mean(1)<.50)&(np.abs(cx[cf][:,:,0]).mean(1)<.18)&(cf.max(1)<ph['ns']);cage=cf[use]
    # ---- round the body: s = metres round the waist, y = height
    th,ro=pol(X);O=(N[:,0]*X[:,0]+N[:,2]*X[:,2])>0;FR=np.isin(ch,list(fr.values()));mid=np.abs(X[:,1]-.27)<.012;g=np.radians(np.arange(-180,181,3));A=np.r_[th[P&mid]];B=ro[P&mid];q=FR&mid&(np.abs(th)<np.radians(48));A=np.r_[A,th[q]];B=np.r_[B,ro[q]+.004];o=np.argsort(A);A,B=A[o],B[o];R=np.interp(g,np.r_[A-2*np.pi,A,A+2*np.pi],np.tile(B,3));R=gaussian_filter(R,1.5,mode='wrap')
    c=xyz(g,g*0,R);S=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];S-=np.interp(0,g,S);toS=lambda th,g=g,S=S:np.interp(th,g,S);toT=lambda s,g=g,S=S:np.interp(s,S,g);s=toS(th)
    front=rbf(np.c_[s,X[:,1]][thin(FR&(np.abs(s)>.03),1100)]*10,ro[thin(FR&(np.abs(s)>.03),1100)],3e-3)
    inner=[M.part(k) for k in('fleece','rib')];Xi=np.concatenate([r['X'] for r in inner]);Ni=np.concatenate([r['N'] for r in inner]);q=(Xi[:,1]>.1)&(Xi[:,1]<.36)&(np.abs(Xi[:,0])<.165)&((Ni[:,0]*Xi[:,0]+Ni[:,2]*Xi[:,2])>0)&(Xi[:,2]>-.05);ti,ri=pol(Xi);q=thin(q,1100);inn=rbf(np.c_[toS(ti[q]),Xi[q,1]]*10,ri[q],3e-3)
    hang=lambda V:closest(V,cx,cage);hN=lambda i:(cx[v['bi'][i]]*np.c_[255-v['bw'][i].sum(1),v['bw'][i]][:,:,None]/255.).sum(1)
    qf=np.nonzero(FR)[0];hf=LinearNDInterpolator(np.c_[s,X[:,1]][qf],hN(qf))
    TH=3.0e-3;rest=lambda s,y:np.maximum(front(np.c_[s,y]*10),inn(np.c_[s,y]*10)+.0018)+TH+.0009   # where the flap's outside lies when it rests on what is below
    move=np.zeros(n,bool);old_line,new_line={},{};info={}
    for sd,c in C['side'].items():
        # ---- 1 the outline and how the pattern slides
        a,b=[bv[np.linalg.norm(at[rep[bv]]-c[k],axis=1).argmin()] for k in('top','join')];run=rep[chain(bd,a,b)];Old=at[run];cn=np.array(c['corner'],float);inside=np.array([468.,1330.])
        New=np.r_[soft(np.array([Old[0],[(Old[0][0]+c['high'][0])/2,1472],c['high'],c['corner']],float),9),soft(np.array([c['corner'],*c.get('hem',[]),Old[-1]],float),14)[1:]];New[0]=Old[0];New[-1]=Old[-1]
        p1,p2=slide(Old,New,cn,np.array(c['old'],float),inside);gx=np.arange(max(270,0),690,40.);fix=np.array([(x,y) for x in gx for y in(1125,1180,1240,1300,1360,1420,1480)]+[(x,1501) for x in np.arange(95,850,30)]+[(x,1530) for x in np.arange(80,860,60)],float)
        al=rbf(np.r_[p1,fix]/100,np.r_[p2-p1,fix*0],1e-4);half=P&((at0[:,0]-468)*sd>0);h=np.nonzero(half)[0];hp=at0[h];e_=np.abs(468-hp[:,0]);w=step(180,235,e_)*(1-step(1494,1500.5,hp[:,1]));dp=al(hp/100)*w[:,None];on=np.isin(wd[h],wd[run])
        # the border itself lands on the new outline exactly
        k=np.array([np.nonzero(wd[run]==i)[0][0] for i in wd[h][on]]);o1,o2=split(Old,np.array(c['old'],float));l=lambda Q:np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))];n1,n2=split(New,cn);f1,f2=l(o1)/l(o1)[-1],l(o2)/l(o2)[-1];pick=lambda Q,f:np.c_[np.interp(f*l(Q)[-1],l(Q),Q[:,0]),np.interp(f*l(Q)[-1],l(Q),Q[:,1])];B1=np.r_[pick(n1,f1),pick(n2,f2)[1:]];dp[on]=(B1-Old)[k]
        pn=hp+dp;mv=np.linalg.norm(dp,axis=1)>.02
        # ---- 2 the same slide on the body
        fit=np.nonzero(half&(np.abs(at0[:,0]-468)>150)&O)[0];fit=fit[np.linspace(0,len(fit)-1,min(900,len(fit))).astype(int)];maps=rbf(at0[fit]/100,np.c_[s,X0[:,1],ro][fit],2e-2);d=maps(pn/100)-maps(hp/100);s1=s[h]+d[:,0];y1=X0[h,1]+d[:,1];r1=ro[h]+d[:,2]
        far=cKDTree(curve(n1,600)).query(pn)[0];top=1-step(1440,1494,pn[:,1]);w=(1-step(*c.get('lie',(50,105)),far))*top;r2=rest(s1,y1);r1=r1*(1-w)+r2*w;mv|=w>1e-3
        Xn=xyz(toT(s1),y1,r1);i=h[mv];X[i]=Xn[mv];at[i]=pn[mv];v['uv'][i]+=384*.00966*dp[mv];move[i]=True;s[i]=s1[mv];info[sd]=dict(run=run,New=New)
        bs=np.c_[s[run],X[run,1]];tail=np.array([[sd*.345,bs[-1][1]],[sd*.345,.40],[bs[0][0],.40]]);new_line[sd]=np.r_[bs,tail];os_=np.c_[toS(pol(X0[run])[0]),X0[run,1]];old_line[sd]=np.r_[os_,np.array([[sd*.345,os_[-1][1]],[sd*.345,.40],[os_[0][0],.40]])];info[sd]['edge']=bs[:len(o1)]
        m=np.linalg.norm(X[FP[:,0]]-X[FP[:,1]],axis=1)/np.maximum(np.linalg.norm(at[FP[:,0]]-at[FP[:,1]],axis=1),1e-6)*1000;z=move[FP[:,0]];print(f'  side {sd:+d}: {mv.sum()} points of the flap moved, up to {np.linalg.norm(X[i]-X0[i],axis=1).max()*1000:.0f} mm; one dot of the sheet covers {np.percentile(m[z],2):.2f} to {np.percentile(m[z],98):.2f} mm (was {C["mm"]}); over the panel below by {(r1-front(np.c_[s1,y1]*10))[on].min()*1000:.1f} to {(r1-front(np.c_[s1,y1]*10))[on].max()*1000:.1f} mm at the edge')

    # ---- the fold in the front panel: a ridge beside the edge, growing on its way down from the strap
    lift=np.zeros(n);dn=np.full(n,9.);do=dn.copy();hill=np.zeros(n)
    for sd,c in C['side'].items():
        q=np.nonzero(ch==fr[sd])[0];Q=np.c_[s[q],X[q,1]];dn[q]=signed(Q,new_line[sd]);do[q]=signed(np.c_[s[q],X0[q,1]],old_line[sd]);A,a0,a1,wi=c['fold'];ed=info[sd]['edge'];yc=ed[-1,1];o=np.argsort(ed[:,1]);dx=(np.interp(Q[:,1],ed[o,1],ed[o,0])-Q[:,0])*sd   # how far from the edge, level with the point
        f_=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0,return_counts=True);b_=np.unique(f_[0][f_[1]==1]);b_=b_[ch[b_]==fr[sd]];rim=cKDTree(at0[b_]).query(at0[q])[0]
        ta=np.clip((.352-Q[:,1])/(.352-yc),0,1.3);g_=(.12+.88*step(0,.85,ta))*(1-step(1.02,1.24,ta))*step(3,34,rim);hill[q]=g_;lift[q]=A*g_*np.exp(-((dx-(a0+(a1-a0)*ta))/wi)**2)*(dn[q]>-.03)
    X=X+N0*lift[:,None];move|=lift>2e-5
    # small pieces of the turned edge that sit on lifted points go along (their first corner pair is a border point)
    lone=np.nonzero(size[ch]==8)[0];kd=cKDTree(X0[FR]);d,j=kd.query(X0[lone]);near=d<.013;cl=lone[near][FR.nonzero()[0].size*0:];lf=lift[np.nonzero(FR)[0][j[near]]];k=(sew[lone[near]]==sew[np.nonzero(FR)[0][j[near]]])&(lf>2e-5);X[cl[k]]+=N0[np.nonzero(FR)[0][j[near]]][k]*lf[k][:,None];move[cl[k]]=True
    # ---- which way everything faces now
    sheet_=P|FR;Fs=F[sheet_[F[:,0]]];Nn=normals(X,Fs,n);No=normals(X0,Fs,n);ch_=sheet_&(np.abs(Nn-No).max(1)>1e-3);N[ch_]=unit(N0[ch_]+Nn[ch_]-No[ch_]);keep=(np.einsum('ij,ij->i',N,Nn)<.8)&ch_;N[keep]=Nn[keep];turn=ch_.copy()
    # ---- the turned edge of the flap: the same eight points per piece as before, now a round edge TH thick that goes 9 mm back under the cloth
    V8=F.reshape(-1,3)[size[ch[F[:,0]]]==8];b8={}
    for f in V8:b8.setdefault(ch[f[0]],set()).update(f.tolist())
    key=lambda p:tuple(np.round(p/2e-6).astype(np.int64));newlight={}
    ends={}
    for c_,m_ in b8.items():
        m_=sorted(m_);ends[(key(X0[m_[0]]),key(X0[m_[2]]))]=m_
    made=0;rimv=np.zeros(n,bool);src=np.zeros(n,int)
    for sd,c in C['side'].items():
        run=info[sd]['run'];Q=X[run];pr=np.r_[[Q[0]],Q[:-1]];nx=np.r_[Q[1:],[Q[-1]]];T=unit(nx-pr);nn=unit(N[run]);ow=np.cross(T,nn);ap=at[run];tp=unit(np.r_[ap[1:],[ap[-1]]]-np.r_[[ap[0]],ap[:-1]]);op=np.c_[tp[:,1],-tp[:,0]];g_=np.sign(((ap-inside)*op).sum(1).mean());op*=g_
        inwd=np.array([X[np.unique(FP[(FP==i).any(1)])].mean(0) for i in run])-Q;ow*=np.where((ow*inwd).sum(1)>0,-1,1)[:,None];ow=unit(ow-nn*(ow*nn).sum(1)[:,None]);same_=lambda i:key(X0[run[i]])
        rows=[(Q,nn,ap,1.08,0),(Q+ow*.0016-nn*TH*.5,unit(ow-nn*.1),ap+op*3.6,.94,1),(Q+ow*.0002-nn*TH,unit(-nn+ow*.25),ap+op*7.2,.50,2),(Q-ow*.009-nn*TH*1.02,-nn,ap+op*21,.16,3)]
        pos={same_(i):i for i in range(len(run))}
        for (ka,kb),m_ in ends.items():
            if ka in pos and kb in pos and abs(pos[ka]-pos[kb])==1:
                i,j=pos[ka],pos[kb];made+=1
                for r_,(x_,n_,a_,l_,z_) in enumerate(rows):
                    for e_,k_ in ((0,i),(1,j)):
                        w_=m_[((0,2),(1,3),(4,5),(6,7))[r_][e_]];X[w_]=x_[k_];N[w_]=n_[k_];v['uv'][w_]=v['uv'][run[k_]]+384*.00966*(a_[k_]-ap[k_]);at[w_]=a_[k_];move[w_]=turn[w_]=rimv[w_]=True;src[w_]=run[k_];newlight[w_]=l_
    print(f'  turned edge: {made} of {sum(len(i["run"])-1 for i in info.values())} pieces rebuilt, {TH*1000:.1f} mm thick')
    # ---- 3 the hanging
    i=np.nonzero(move)[0];bi,bw,_,dist=hang(X[i]);h0=(cx[bi]*bw[:,:,None]).sum(1);th_,_=pol(X[i]);hh=hf(np.c_[toS(th_),X[i,1]]);fl=P[i]|rimv[i];ok=fl&np.isfinite(hh[:,0]);gap=np.linalg.norm(hh-h0,axis=1)*1000;print('  flap and front panel hang apart by %.1f mm (middle), %.1f mm (nine of ten) if each takes its own nearest place'%tuple(np.nanpercentile(gap[ok],[50,90])))
    d_=np.minimum(cKDTree(curve(info[-1]['New'],500)).query(at[i])[0],cKDTree(curve(info[1]['New'],500)).query(at[i])[0]);w=np.where(ok,1-step(45,110,d_),0)
    # near the lower border of the front panel the flap's own place takes over softly
    if ok.any():
        low_=cKDTree(np.c_[s,X[:,1]][qf]).query(np.c_[toS(th_),X[i,1]])[0];w*=1-step(.004,.012,low_)
    tgt=np.where((w>0)[:,None],h0*(1-w[:,None])+np.nan_to_num(hh)*w[:,None],h0);z=w>0;bi[z],bw[z],_,_=hang(tgt[z]);keep=~fl&~(lift[i]>2e-5);bi[~fl]=v['bi'][i[~fl]];b2=whole(bw);b2[~fl]=v['bw'][i[~fl]];v['bi'][i]=bi;v['bw'][i]=b2
    print(f'  hanging: {len(i)} points, weights add up to 255 of 255, corners {v["bi"][i].min()} to {v["bi"][i].max()}, {dist.min()*1000:.1f} to {dist.max()*1000:.1f} mm from the moving cloth')
    # what is hidden of the front panel hangs where the flap over it hangs and lies at least LOW under it (its far end 3 mm more), so the two can never come through each other
    LOW=.0050;pi=np.nonzero(P)[0];sy=np.c_[s,X[:,1]];_,rX=pol(X);over=LinearNDInterpolator(sy[pi],np.c_[hN(pi),rX[pi]]);fi=np.nonzero(FR&(dn<-.005))[0];o_=over(sy[fi]);g_=np.isfinite(o_[:,0]);fi,o_=fi[g_],o_[g_];wf=step(.005,.016,-dn[fi]);dH,dX=np.zeros((n,3)),np.zeros((n,3))
    dH[fi]=(o_[:,:3]-hN(fi))*wf[:,None];down=np.maximum(rX[fi]-(o_[:,3]-LOW-.003*step(.022,.045,-dn[fi])),0)*wf;dX[fi]=X[fi]*[1,0,1]/np.maximum(np.hypot(X[fi,0],X[fi,2]),1e-6)[:,None]*-down[:,None]
    qF=np.nonzero(FR)[0];d,j=cKDTree(X0[qF]).query(X0[lone]);z=(d<.013)&(sew[lone]==sew[qF[j]]);dH[lone[z]],dX[lone[z]]=dH[qF[j[z]]],dX[qF[j[z]]];q=np.nonzero(np.abs(dH).max(1)+np.abs(dX).max(1)>1e-5)[0];h_=hN(q)+dH[q];X+=dX;move[q]=True;a_,b_,_,_=hang(h_);v['bi'][q],v['bw'][q]=a_,whole(b_)
    print(f'  hidden part of the front panel: {len(q)} points hang with the flap, up to {down.max()*1000:.1f} mm lower than before')
    # ---- the stitches: one row along the edge, two along the hem, as many as there were. What the flap now hides of the front panel's own hem lends the missing ones
    TX,tF=t['X'],t['F'];tn=t['n'];tc=connected_components(coo_matrix((np.ones(2*len(tF)),(np.r_[tF[:,0],tF[:,1]],np.r_[tF[:,1],tF[:,2]])),(tn,tn)))[1];cnt=np.bincount(tc);cen=np.stack([np.bincount(tc,TX[:,k])/cnt for k in range(3)],1);order=np.argsort(tc,kind='stable');st_=np.r_[0,np.cumsum(cnt)];T0=dict(X=TX.copy(),N=t['N'].copy())
    cand=np.nonzero((cen[:,1]<.352)&(np.abs(cen[:,0])<.17)&(cnt==12))[0];who=np.zeros(len(cand),int);own=[None,None]
    for k,z in enumerate((P,FR)):
        tri=np.nonzero(z[F[:,0]]&(X0[F][:,:,1].min(1)<.37))[0];_,wb,ti,td=closest(cen[cand],X0,F[tri]);tr=F[tri[ti]];nn=unit(np.cross(X0[tr[:,1]]-X0[tr[:,0]],X0[tr[:,2]]-X0[tr[:,0]]));hg=((cen[cand]-np.einsum('ij,ijk->ik',wb,X0[tr]))*nn).sum(1);own[k]=(tr,wb,hg);who[(np.abs(hg)<.0013)&(td<.0016)&(who==0)]=k+1
    axis=lambda Z:np.linalg.svd(Z,full_matrices=False)[2][0]
    def lay(c_,p3,t3,n3,hgt=.0001): # one stitch: middle, direction, which way is up
        tv=order[st_[c_]:st_[c_+1]];k=np.nonzero(cand==c_)[0][0];tr,wb,_=[q[k] for q in own[who[k]-1]];up=unit(np.cross(X0[tr[1]]-X0[tr[0]],X0[tr[2]]-X0[tr[0]]));Z=T0['X'][tv]-cen[c_];u_=axis(Z);u_=unit(u_-up*(u_@up));A=np.c_[u_,np.cross(up,u_),up];t3=unit(t3-n3*(t3@n3));B=np.c_[t3,np.cross(n3,t3),n3];R_=B@A.T;t['X'][tv]=p3+n3*hgt+Z@R_.T;t['N'][tv]=T0['N'][tv]@R_.T;t['same'][tv]=False;q1,q2,_,_=hang(t['X'][tv]);return tv,q1,q2
    Lp=np.nonzero(P[F[:,0]])[0];TA=at[F[Lp]];d1,d2=TA[:,1]-TA[:,0],TA[:,2]-TA[:,0];det=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]
    def place(p): # a spot of the pattern on the body
        r_=p-TA[:,0];u=(r_[:,0]*d2[:,1]-r_[:,1]*d2[:,0])/det;w=(d1[:,0]*r_[:,1]-d1[:,1]*r_[:,0])/det;k=np.argmax(np.minimum(np.minimum(u,w),1-u-w));return F[Lp[k]],np.array([1-u[k]-w[k],u[k],w[k]]),np.linalg.inv(np.c_[d1[k],d2[k]])
    rows_=[]
    tmpl=[np.median([t[a][order[st_[c_]:st_[c_+1]]] for c_ in cand[(who==1)&(np.abs(cen[cand][:,0])<.09)]],axis=0) for a in('on','off')];t['lit']=np.zeros(tn,bool)
    for sd,c in C['side'].items():
        New=info[sd]['New'];n1,n2=split(New,np.array(c['corner'],float));ow,wb,_=own[0];pp=np.einsum('ij,ijk->ik',wb,at0[ow]);Old=at0[info[sd]['run']];dd,jj=cKDTree(Old).query(pp);mine=cand[(who==1)&((pp[:,0]-468)*sd>0)&(dd<45)&(jj<len(Old)-1)&(pp[:,1]<1470)]
        fw,fb,_=own[1];hid=cand[(who==2)&(cen[cand][:,0]*sd>0)&(np.einsum('ij,ij->i',fb,dn[fw])<-.012)]
        R1=curve(inward(n1,16,inside),400);R1=R1[R1[:,1]<1432];h1,h2=(curve(inward(curve(n2,400),k,inside),400) for k in(18,27));trim=lambda h:h[(np.interp(h[:,1],n1[::-1,1],n1[::-1,0])-h[:,0])*sd>5];lines=[R1[R1[:,1]>c['corner'][1]+20],trim(h1),trim(h2)];ln=[np.linalg.norm(np.diff(q,axis=0),axis=1).sum() for q in lines];pool=np.r_[mine,hid];pitch=max(5.05,sum(ln)/max(len(pool)-3,1));k=0
        for q,l_ in zip(lines,ln):
            m_=int(l_/pitch);Q=curve(q,m_+1);Tq=unit(np.gradient(Q,axis=0))
            for p_,tq in zip(Q[:-1] if q is not lines[0] else Q,Tq):
                if k>=len(pool):break
                f,w_,Ji=place(p_);x3=w_@X[f];n3=unit(w_@N[f]);e_=Ji@tq;t3=(X[f[1]]-X[f[0]])*e_[0]+(X[f[2]]-X[f[0]])*e_[1];tv,_,_=lay(pool[k],x3,t3,n3);h3=(cx[v['bi'][f]]*np.c_[255-v['bw'][f].sum(1),v['bw'][f]][:,:,None]/255.).sum(1);q1,q2,_,_=hang((w_@h3)[None]+(t['X'][tv]-x3));t['bi'][tv]=q1;t['bw'][tv]=whole(q2)
                for a,z in zip(('on','off'),tmpl):t[a][tv]=z
                t['lit'][tv]=True;rows_.append(np.r_[p_,tq*pitch*.5,1.]);k+=1
        spare=pool[k:];print(f'  stitches, side {sd:+d}: {len(mine)} of its own and {len(hid)} hidden ones, {k} laid {pitch*C["mm"]:.1f} mm apart, {sum(np.isin(spare,mine))} left over')
        for c_ in spare[np.isin(spare,mine)]:   # nothing left to sew: under the cloth, inside the flap's own thickness
            f,w_,_=place(lines[1][200]);n3=unit(w_@N[f]);tv,_,_=lay(c_,w_@X[f],X[f[1]]-X[f[0]],n3,-.0015)
        info[sd]['used']=pool[:k]
    used=np.concatenate([i['used'] for i in info.values()]);moved=under=0
    for k in np.nonzero((who==2)&~np.isin(cand,used))[0]:   # the front panel's own ones ride on the fold
        c_=cand[k];f,w_,hg=(q[k] for q in own[1])
        if np.abs(dH[f]).max()+np.abs(dX[f]).max()>1e-5:   # under the flap
            tv=order[st_[c_]:st_[c_+1]];t['X'][tv]+=w_@dX[f];t['same'][tv]=False;q1,q2,_,_=hang((cx[t['bi'][tv]]*np.c_[255-t['bw'][tv].sum(1),t['bw'][tv]][:,:,None]/255.).sum(1)+w_@dH[f]);t['bi'][tv]=q1;t['bw'][tv]=whole(q2);under+=1
        elif lift[f].max()>2e-5:
            n0=np.cross(X0[f[1]]-X0[f[0]],X0[f[2]]-X0[f[0]]);n1_=np.cross(X[f[1]]-X[f[0]],X[f[2]]-X[f[0]]);J=np.c_[X[f[1]]-X[f[0]],X[f[2]]-X[f[0]],unit(n1_)*.01]@np.linalg.inv(np.c_[X0[f[1]]-X0[f[0]],X0[f[2]]-X0[f[0]],unit(n0)*.01]);U,_,Vt=np.linalg.svd(J);tv=order[st_[c_]:st_[c_+1]];t['X'][tv]=w_@X[f]+unit(n1_)*hg+(T0['X'][tv]-cen[c_])@(U@Vt).T;t['N'][tv]=T0['N'][tv]@(U@Vt).T;t['same'][tv]=False;moved+=1
    rows_=np.array(rows_);print(f'  stitches: {len(rows_)} on the flap, {moved} of the front panel ride on the fold, {under} go down with its hidden part')
    # ---- 4 the light
    lum={}
    for a in('on','off'):
        L=v[a][:,0].copy();L1=L.copy()
        for sd,c in C['side'].items():
            q=np.nonzero(ch==fr[sd])[0];loc=np.zeros(n,int)-1;loc[q]=np.arange(len(q));Ff=loc[F[np.isin(F[:,0],q)]];kn=(do[q]>.026)|(do[q]<-.055);val=np.where(do[q]>0,L[q],c.get('sidelight',1.42));kn&=(X0[q,1]<.343)|(do[q]>.026);open_=fill(Ff,len(q),kn,val)
            S0,lam_=c['shadow'];d=dn[q];sh=np.where(d>=0,1-S0*np.exp(-np.maximum(d,0)/lam_),(1-S0)*np.exp(np.minimum(d,0)/.004));sh=np.maximum(sh,.05)
            rel=np.clip(lit(N[q])/lit(N0[q]),.55,1.25);reg=1-step(.045,.075,d);L1[q]=np.where(reg>0,(open_*sh*rel)*reg+L[q]*(1-reg),L[q])
            # the flap: as bright as its neighbours, a little shade is left on the side turned away from the window
            f=np.nonzero(P&((at0[:,0]-468)*sd>0)&(at0[:,1]<1501))[0];x_=at0[f,0];band=(at0[f,1]>1225)&(at0[f,1]<1385);g=np.arange(0,936,12.);col=np.array([np.median(L[f][band&(np.abs(x_-u)<14)]) if (band&(np.abs(x_-u)<14)).sum()>3 else np.nan for u in g]);k_=np.isfinite(col);col=gaussian_filter(np.interp(g,g[k_],col[k_]),1.2);e_=np.abs(468-at[f,0]);w=step(170,250,e_);want=c.get('bright',1.5);L1[f]=np.where(w>0,L[f]*(np.maximum(1,want/np.interp(x_,g,col))**(.85*w)),L[f]);L1[f]*=np.where(turn[f],np.clip(lit(N[f])/lit(N0[f]),.9,1.08),1)
        ri=np.nonzero(rimv)[0];L1[ri]=L1[src[ri]]*np.array([newlight[k] for k in ri]);v[a]=np.repeat(np.minimum(L1,1.6)[:,None],3,1)*np.where(L[:,None]>1e-6,v[a]/np.maximum(L[:,None],1e-6),1);lum[a]=L1
    v['lit']=np.abs(lum['on']-v0on(M,v))+np.abs(lum['off']-v0off(M,v))>1e-4
    v['X'],v['N'],v['at']=X,N,at;v['same']=~(move|turn);assert np.isfinite(X).all() and np.isfinite(N).all()
    for r_ in inner[:1]:   # the inner hoodie (not its rib band) only gets the soft shadow of the flap's new hem and corner, where the old one was further away
        Q=r_['X'];q=np.nonzero((Q[:,1]>.10)&(Q[:,1]<.30)&(np.abs(Q[:,0])<.165)&(Q[:,2]>-.02)&((r_['N'][:,0]*Q[:,0]+r_['N'][:,2]*Q[:,2])>0))[0];a_=np.c_[toS(pol(Q[q])[0]),Q[q,1]];g_=np.ones(len(q));sh_=lambda d:np.where(d>=0,1-.42*np.exp(-np.maximum(d,0)/.009),.58*np.exp(np.minimum(d,0)/.02))
        for sd in(-1,1):m_=a_[:,0]*sd>0;g_[m_]=np.minimum(1,sh_(signed(a_[m_],new_line[sd]))/sh_(signed(a_[m_],old_line[sd])))
        r_['lit']=np.zeros(r_['n'],bool);r_['lit'][q]=g_<.995
        for a in('on','off'):r_[a][q]*=g_[:,None]
        M.write(r_)
    M.write(v);M.write(t);assert bytes(M.d[ph['hg']:])==phys0;M.save(f'{out}/m/{piece}.bin')
    if os.environ.get('SIDE_DEBUG'):np.savez(os.environ['SIDE_DEBUG'],X=X,X0=X0,at=at,at0=at0,P=P,FR=FR,s=s,move=move,F=F,rows=rows_,dn=dn,do=do,lift=lift,on=lum['on'],hill=hill)
    paint(prev,out,piece,C,locals())
def v0on(M,v):return (M.pl(v['p']['c_on'],v['n'],3)[:,0]/255.)**2*1.6
def v0off(M,v):return (M.pl(v['p']['c_off'],v['n'],3)[:,0]/255.)**2*1.6
def read(f):return np.asarray(Image.open(f).convert('YCbCr')).astype(np.float32)
def store(Q,f,like,room=1.04): # as good as fits into about the size of the old picture
    im=Image.fromarray(np.clip(Q,0,255).round().astype(np.uint8),'YCbCr').convert('RGB');os.makedirs(os.path.dirname(f),exist_ok=True)
    for q in range(96,60,-1):
        im.save(f,quality=q,method=6)
        if os.path.getsize(f)<=os.path.getsize(like)*room:break
    print(f'  {f}: {os.path.getsize(f)} bytes at quality {q} (was {os.path.getsize(like)})')
def cut_line(E): # the way from top to bottom where two pictures differ least
    D=E.copy();h,w=D.shape
    for y in range(1,h):p=np.pad(D[y-1],1,constant_values=1e18);D[y]+=np.minimum(np.minimum(p[:-2],p[1:-1]),p[2:])
    x=int(D[-1].argmin());o=[x]
    for y in range(h-2,-1,-1):a=max(x-1,0);x=a+int(D[y,a:min(x+2,w)].argmin());o.append(x)
    return np.array(o[::-1])
def segs(P,D,shape,x0,y0,reach=14): # distance of every dot to the stitches (short straight lines)
    h,w=shape;O=np.full(shape,99.,np.float32)
    for p,d in zip(P,D):
        r=int(np.abs(d).max())+reach;xa,xb=max(int(p[0])-r-x0,0),min(int(p[0])+r-x0,w);ya,yb=max(int(p[1])-r-y0,0),min(int(p[1])+r-y0,h)
        if xa>=xb or ya>=yb:continue
        yy,xx=np.mgrid[ya:yb,xa:xb];q=np.stack([xx+x0+.5-p[0],yy+y0+.5-p[1]],-1);t_=np.clip(q@d/(d@d+1e-9),-1,1);O[ya:yb,xa:xb]=np.minimum(O[ya:yb,xa:xb],np.linalg.norm(q-t_[...,None]*d,axis=-1))
    return O
def paint(prev,out,piece,C,G):
    fa,fc=(f'{prev}/m/{piece}-{k}.webp' for k in'ac');A,Cc=read(fa),read(fc);X=np.dstack([A,Cc]);old=X.copy();rows=G['rows_']
    ch,at,F=G['ch'],G['at'],G['F'];others=np.zeros(X.shape[:2],bool);oth=~np.isin(ch,list(G['pan']))&(G['size'][ch]>8)
    for z in np.unique(ch[oth&(G['at0'][:,1]>1085)&(G['at0'][:,1]<1500)&(G['at0'][:,0]<935)]):o_,x0,y0=raster(G['at0'],F[ch[F[:,0]]==z],np.ones((len(ch),1)));others[y0:y0+o_.shape[0],x0:x0+o_.shape[1]]|=np.isfinite(o_[...,0])
    free=step(1,5,distance_transform_edt(~others))   # the straps use the rows above for their own cloth: those stay
    fm=[old[60:330,60:240,k].mean() for k in(3,4,5)];fm2=[old[60:330,890:1070,k].mean() for k in(3,4,5)];bm=[old[1150:1400,300:640,k].mean() for k in(3,4,5)];print('  colour of the front panels',np.round(fm,1),np.round(fm2,1),'back panel',np.round(bm,1),'light',round(float(light(old[60:330,60:240,0]).mean()),2),round(float(light(old[60:330,890:1070,0]).mean()),2),round(float(light(old[1150:1400,300:640,0]).mean()),2))
    for sd,c in C['side'].items():
        New=G['info'][sd]['New'];cut,dx=c['cut'],c['src'][0];ya,yb,yt=1092,1413,1456;pad=max(36,c.get('taper',(0,0))[1]+24);xa,xb=(11,cut+pad) if sd<0 else (cut-pad,929)
        # cloth of the back panel from the other side of the body, light and colour together
        own=old[ya:yt,xa:xb];Sx=np.arange(xa,xb)+dx;lim=(225,700);Sx=np.where(Sx<lim[0],2*lim[0]-Sx,np.where(Sx>lim[1],2*lim[1]-Sx,Sx));up=step(yb-26,yb-6,np.arange(ya,yt))[:,None,None];rows_y=np.clip(np.arange(ya,yt)-c['src'][1],0,yb-9);rows_y=np.where(rows_y<1162,2*1162-rows_y,rows_y);lowr=old[rows_y][:,Sx];src=lowr*(1-up)+old[np.arange(ya,yt)-52][:,Sx]*up
        cols=(np.arange(cut+2,cut+36) if sd<0 else np.arange(cut-36,cut-2))-xa;diff=gaussian_filter((own-src)[:,cols].mean(1),(30,0),mode='nearest');dist=(np.arange(xa,xb)-cut)*sd;fade=np.exp(-np.maximum(dist,0)/110.)[None,:,None];src=src+diff[:,None]*(.35+.65*fade)
        # broad light and dark of the other side of the body: half of it, the creases stay. The tint runs over into that of the front panel
        wide=lambda q:gaussian_filter(q,(38,38),mode='nearest')
        for k in(0,3):z=wide(src[...,k]);src[...,k]-=(z-z.mean())*c.get('even',.6)*(1-fade[...,0])*1.
        for k in(4,5):z=wide(src[...,k]);src[...,k]=z+(src[...,k]-z)*.55
        tone=np.array(fm2 if sd<0 else fm)-np.array(bm);src[...,3:]+=tone*(1-fade)*.85
        # creases copied from the other side slope the other way: near the join both they and the panel's own ones die out, down to the level of the grain, so no crease meets its mirror image
        def quiet(q,k): # k=1: nothing stronger than the usual unevenness of the cloth is left
            for i in range(6):lo_=wide(q[...,i]);fi_=gaussian_filter(q[...,i],1.5,mode='nearest');m_=fi_-lo_;t_=(3.2,1.4,1.4,5.5,1.2,1.2)[i];q[...,i]=q[...,i]-m_+m_*(1-k)+t_*np.tanh(m_/t_)*k*(1-.6*np.exp(-(dist/42.)**2))[None,:]
            return q
        a_,b_=c.get('quiet',(.35,130));src=quiet(src,(a_+(1-a_)*(1-step(b_*.35,b_,dist)))[None,:]);own=quiet(own.copy(),step(-c['taper'][1],-c['taper'][0],dist)[None,:]) if 'taper' in c else own
        band=slice(cut-xa,cut-xa+34) if sd<0 else slice(cut-xa-34,cut-xa);E=((own-src)[:,band]**2*np.array([1,1.5,1.5,.5,.7,.7])).sum(2);line=cut_line(gaussian_filter(E,1))+band.start;xx=np.arange(xb-xa)[None];side=(xx-line[:,None])*sd   # >0: the flap
        hi=step(-2,2,side)[...,None];lo=step(-16,16,gaussian_filter(side.astype(float),(6,0)))[...,None];bl=lambda q:gaussian_filter(q,(5,5,0),mode='nearest');mix=(bl(own)*(1-lo)+bl(src)*lo)+((own-bl(own))*(1-hi)+(src-bl(src))*hi)
        # above, under the strap, the old sheet goes on
        yy=np.arange(ya,yt)[:,None,None];keep=step(yt-10,yt-1,yy);far=np.maximum(dist,0)[None,:,None];upper=step(yb-6,yb+2,yy)*(1-step(20,60,far));mix=mix*(1-np.maximum(keep,upper))+own*np.maximum(keep,upper)
        fr_=free[ya:yt,xa:xb,None];X[ya:yt,xa:xb]=mix*fr_+own*(1-fr_)
        # grooves along the stitches, a little plumper cloth beside them
        q=rows[:,4]>0;q&=((rows[:,0]-468)*sd>0);P_,D_=rows[q,:2],rows[q,2:4]*1.05;d=segs(P_,D_,(yt-ya,xb-xa),xa,ya);w=step(-6,18,side);R=X[ya:yt,xa:xb];g=np.exp(-(d/1.7)**2);pl=np.exp(-((d-5.5)/3.)**2);Dl=light(R[...,0])*(1-w*.50*g)*(1+w*.11*pl);h=-(g*.00034)*w
        # no black specks of the old sheet's border along the hem and the edge
        edge=cKDTree(curve(New,3000)).query(np.stack(np.meshgrid(np.arange(xa,xb)+.5,np.arange(ya,yt)+.5),-1).reshape(-1,2))[0].reshape(d.shape);nr=(1-step(12,55,edge))*w;Dl*=1+nr*(np.maximum(1,.80/np.maximum(gaussian_filter(Dl,3),.05))-1);z=gaussian_filter(R[...,3],3);R[...,3]+=nr*np.maximum(tone[0]*.5+138-z,0)*.8
        lip=np.exp(-((edge-1.5)/3.)**2)*w;Dl*=1+.20*lip   # the rounded lip of the turned edge catches the light
        if 'band' in c: # the turned-back end of the cloth lies on the flap as a band along the edge
            off,st=c['band'];n1=split(New,np.array(c['corner'],float))[0];p=np.stack(np.meshgrid(np.arange(xa,xb)+.5,np.arange(ya,yt)+.5),-1).reshape(-1,2);ex=np.interp(p[:,1],n1[::-1,1],n1[::-1,0]);b=(((ex-p[:,0])*sd)-off).reshape(d.shape);hgt=np.interp(np.arange(ya,yt),[c['corner'][1]-40,c['corner'][1]+15,1330,1420],[0,.45,.8,1])[:,None]*st;Dl*=1-hgt*np.where(b>=0,np.exp(-b/3.2),np.exp(-(b/1.1)**2));Dl*=1+.05*hgt*(b<0)*step(-off,-off+4,b);h=h-hgt*.0006*step(-1.5,1.5,b)
        gy,gx=np.gradient(gaussian_filter(h,.6));fr_=free[ya:yt,xa:xb];R[...,0]=R[...,0]*(1-fr_)+unlight(Dl)*fr_;R[...,1]+=fr_*255*gx/(C['mm']/1000)/7.5;R[...,2]+=fr_*255*gy/(C['mm']/1000)/7.5;R[...,3]-=fr_*w*7*g
        # ---- the front panel beside it
        f=F[ch[F[:,0]]==G['fr'][sd]];V=np.c_[G['s'],G['X'][:,1],G['hill'],G['dn']];O,x0,y0=raster(at,f,V);m=np.isfinite(O[...,0])
        for _ in range(3):   # a few dots beyond the border, for the small versions of the sheet
            i=distance_transform_edt(~m,return_distances=False,return_indices=True);O=np.where(m[...,None],O,O[i[0],i[1]]);break
        u,y,hl=O[...,0],O[...,1],O[...,2];dl=signed(np.c_[u.ravel(),y.ravel()],G['new_line'][sd]).reshape(u.shape);ed=G['info'][sd]['edge'];o=np.argsort(ed[:,1]);dx_=(np.interp(y,ed[o,1],ed[o,0])-u)*sd;yc=ed[-1,1];ta=np.clip((.352-y)/(.352-yc),0,1.3);A_,a0,a1,wi=c['fold'];r0=a0+(a1-a0)*ta
        live=(distance_transform_edt(~m)<8)*(1-step(.05,.06,np.abs(dl)));k1=c.get('contact',.6);sh=np.where(dl>=0,1-k1*np.exp(-np.maximum(dl,0)/.0030),1-k1);v_=.36*r0;pin=.72*hl**1.6*np.exp(-((dx_-v_)/np.maximum(.42*v_,.0022))**2);sec=.20*hl*np.exp(-((dx_-(r0+1.75*wi))/.0035)**2);cr=.10*hl*np.exp(-((dx_-r0)/(.5*wi))**2)
        gone=step(-.006,-.001,dl);S=X[y0:y0+u.shape[0],x0:x0+u.shape[1]];z=c.get('calm',0)*(1-step(.014,.036,dl))*(dl>-.02);L_=light(S[...,0]);S[...,0]=unlight(np.where(L_<.9,.9*(np.maximum(L_,.02)/.9)**(1-z),L_));S[...,3]+=z*np.maximum(150-S[...,3],0)*.7;S[...,1:3]=128+(S[...,1:3]-128)*(1-z*.6)[...,None];mul=sh*(1-pin*gone)*(1-sec)*(1+cr);mul=1+(mul-1)*live;S[...,0]=unlight(np.minimum(light(S[...,0])*mul,4.));hh=gaussian_filter(-pin*.0016*gone*live,1);gy,gx=np.gradient(hh);pit=.000505;S[...,1]+=np.clip(255*gx/pit/7.5,-28,28);S[...,2]+=np.clip(255*gy/pit/7.5,-28,28);S[...,3]-=live*(16*pin*gone);S[...,5]+=live*3*pin*gone;S[...,4]-=live*3*pin*gone
    touched=np.abs(X-old).max(2)>1.5;store(X[...,:3],f'{out}/m/{piece}-a.webp',fa);store(X[...,3:],f'{out}/m/{piece}-c.webp',fc)
    for k in('.bin','-a.webp','-c.webp'):os.makedirs(f'{out}/v6/m',exist_ok=True);shutil.copyfile(f'{out}/m/{piece}{k}',f'{out}/v6/m/{piece}{k}')
    if os.environ.get('SIDE_SMOOTH')=='0':return
    # ---- the sheets without creases: the usual tool on the new model, and only the panels that changed are taken over
    with tempfile.TemporaryDirectory() as T:
        shutil.copytree(f'{HERE}/../v5.2/fabric',f'{T}/tools/v5.2/fabric',ignore=shutil.ignore_patterns('__pycache__'));shutil.copytree(f'{out}/m',f'{T}/m');subprocess.run([sys.executable,'-I','-B',f'{T}/tools/v5.2/fabric/smooth.py',piece,f'{T}/s','96'],check=True,env={**os.environ,'TMP_FABRIC':T})
        far=distance_transform_edt(~touched);w=(1-step(6,22,far))[...,None]
        for k in('s','sc'):
            o=f'{prev}/v5.2/m/{piece}-{k}.webp';B=read(o);store(B*(1-w)+read(f'{T}/s/{piece}-{k}.webp')*w,f'{out}/v5.2/m/{piece}-{k}.webp',o)
if __name__=='__main__':main(*sys.argv[1:4])
