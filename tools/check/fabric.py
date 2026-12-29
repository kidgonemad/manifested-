# Lane "fabric": the fabric without its fixed creases. Plan, table row "fabric".
# fabric.py <piece>      reads m/<piece>-a.webp and v5.2/m/<piece>-s.webp (light), -c and -sc (colour), and for the sweats flat.npz next to the fold sheet
# The limits come from the one pair everybody has accepted, the tee (m/leather-tee-a.webp and -s.webp), measured with this file: grain 1.05, 1.18 and 0.99 of before, creases 0.26, strongest fine lines 0.57, new edges 0.47 % of the sheet.
# A strong fine line can be a sharp crease as well as a seam, that is why even a good sheet keeps only a part of them.
import sys,os,json,tempfile,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
ROOT=os.environ.get('CHECK_ROOT') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'));S=os.environ.get('CHECK_WORK') or os.path.join(tempfile.gettempdir(),'manifested-check');w=sys.argv[1]
def say(name,state,got,limit,more=''):print(json.dumps(dict(lane='fabric',piece=w,name=name,state=state if isinstance(state,str) else 'ok' if state else 'FAIL',got=got,limit=limit,**({'more':more} if more else {}))),flush=True)
def sheet(a,b,what):
    from PIL import Image
    from scipy.ndimage import gaussian_filter as g,binary_erosion
    A,B=(Image.open(os.path.join(ROOT,f)) for f in(a,b));say(what+': same size and kind',A.size==B.size and A.mode==B.mode,f'{B.size[0]}x{B.size[1]} {B.mode}',f'{A.size[0]}x{A.size[1]} {A.mode}')
    if A.size!=B.size:return
    x,y=(np.asarray(i.convert('RGB')).astype(np.float32) for i in(A,B));gx,gy=x.mean(2),y.mean(2);use=binary_erosion(gx>12,iterations=6)
    d=[abs(x[...,c][use].mean()-y[...,c][use].mean())/x[...,c][use].mean() for c in range(3)];say(what+': as light as before',max(d)<=.03,'%.1f %% off'%(max(d)*100),'3 %, every colour channel')
    band=lambda i,lo,hi:(i if lo==0 else g(i,lo))-g(i,hi);r=lambda lo,hi:float(band(gy,lo,hi)[use].std()/band(gx,lo,hi)[use].std())
    gr=[r(0,1),r(1,2),r(2,4)];say(what+': the grain keeps its strength',all(.80<=v<=1.30 for v in gr),'%.2f, %.2f, %.2f of before'%tuple(gr),'0.80 to 1.30 (waves of 1, 2 and 4 dots)')
    cr=r(16,64);say(what+': the fixed creases are gone',cr<=.45,'%.2f of before'%cr,'0.45 (the accepted tee: 0.26)','per width: '+', '.join('%d-%d dots %.2f'%(a,b,r(a,b)) for a,b in((4,8),(8,16),(16,32),(32,64))))
    # seams and stitches: the strongest fine lines of the old picture, are they still there, on the same side (dark stays dark)?
    P,Q=band(gx,1,5),band(gy,1,5);k=use&(np.abs(P)>np.quantile(np.abs(P[use]),.99));s=float((P[k]*Q[k]).sum()/(P[k]**2).sum());say(what+': seams and stitches are still there',s>=.50,'%.2f of the strongest fine lines'%s,'0.50 (the accepted tee: 0.57)')
    # no blots: the smooth sheet has no steep steps that the old one didn't have
    e=lambda i:np.hypot(*np.gradient(g(i,3)));p,q=e(gx),e(gy);new=use&(q>np.maximum(6*np.quantile(p[use],.5),1.6*g(p,6)+1.5));say(what+': no new edges or blots',new[use].mean()<=.006,'%.2f %% of the sheet'%(new[use].mean()*100),'0.6 % (the accepted tee: 0.47)')
def pair(a,b,what):
    if not os.path.exists(os.path.join(ROOT,b)):
        for n in('same size and kind','the grain keeps its strength','the fixed creases are gone','seams and stitches are still there'):say(what+': '+n,'not ready','no '+b,'the smooth sheet')
        return
    sheet(a,b,what)
if w in('black','grey'):
    f=f'{S}/all/w/{w}/flat.npz';sh=f'{S}/all/w/{w}/sheet.npz'
    if not os.path.exists(f):say('pressed shape','not ready','no flat.npz','there');sys.exit()
    Z=np.load(f);G=np.load(sh);X=G['X'];F=G['FW'].astype(int);n=len(X);fl,fc=Z['fl'].astype(float),Z['fc'].astype(float).reshape(-1);Y=Z['Xs'].astype(float) if 'Xs' in Z else X+fl
    if len(fl)!=n or len(fc)!=n:say('pressed shape: fits the fold sheet',False,f'{len(fl)} and {len(fc)} points',str(n));sys.exit()
    say('pressed shape: fits the fold sheet',bool(np.isfinite(fl).all() and np.isfinite(fc).all()),f'{n} points','the same number, no broken ones')
    m=np.linalg.norm(fl,axis=1);say('pressed shape: how far it moves the cloth',float(m.max())<=.06,'%.0f mm at most, middle %.1f mm'%(m.max()*1000,np.median(m)*1000),'60 mm')
    E=np.unique(np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1),axis=0);a=np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1);ok=a>1e-5;q=np.linalg.norm(Y[E[:,0]]-Y[E[:,1]],axis=1)[ok]/a[ok];say('pressed shape: cloth is not torn or crushed',float(((q<.4)|(q>1.8)).mean())<=.005,'%.2f %% of the edges'%(((q<.4)|(q>1.8)).mean()*100),'0.5 % shorter than 0.4 or longer than 1.8 times','1 %% shortest %.2f, 1 %% longest %.2f'%tuple(np.quantile(q,[.01,.99])))
    def nrm(P):c=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);return c,c/(np.linalg.norm(c,axis=1)[:,None]+1e-15)
    ca,na=nrm(X);cb,nb=nrm(Y);say('pressed shape: nothing is turned inside out',float((((na*nb).sum(1))<0).mean())<=.01,'%.2f %% of the triangles'%(((na*nb).sum(1)<0).mean()*100),'1 %')
    import scipy.sparse as sp
    e2={};
    for k,(i,j) in enumerate(((0,1),(1,2),(2,0))):
        for t,(u,v) in enumerate(np.sort(F[:,[i,j]],1)):e2.setdefault((int(u),int(v)),[]).append(t)
    T=np.array([v for v in e2.values() if len(v)==2]);bend=lambda N:float(np.degrees(np.arccos(np.clip((N[T[:,0]]*N[T[:,1]]).sum(1),-1,1))).mean());p,r=bend(na),bend(nb);say('pressed shape: the folds are gone',r<=.55*p,'%.1f degrees between neighbours, before %.1f'%(r,p),'0.55 of before')
    # the size of the piece stays: girth of waist and hems = the open borders
    b=np.array([k for k,v in e2.items() if len(v)==1]);nx={};[nx.setdefault(int(u),[]).append(int(v)) or nx.setdefault(int(v),[]).append(int(u)) for u,v in b];seen=set();bad=[];t=[]
    for s0 in nx:
        if s0 in seen:continue
        st=[s0];c=[];seen.add(s0)
        while st:
            i=st.pop();c.append(i)
            for j in nx[i]:
                if j not in seen:seen.add(j);st.append(j)
        if len(c)<30:continue
        c=set(c);k=np.array([e for e in b if int(e[0]) in c]);l0,l1=(np.linalg.norm(P[k[:,0]]-P[k[:,1]],axis=1).sum() for P in(X,Y));t.append('%.0f to %.0f cm'%(l0*100,l1*100));hull=lambda P:np.ptp(P[list(c)],axis=0)
        if abs(l1/l0-1)>.08 and abs(np.linalg.norm(hull(Y))/np.linalg.norm(hull(X))-1)>.05:bad.append(t[-1])
    say('pressed shape: waist and hems keep their size',not bad and bool(t),', '.join(t),'8 % (measured along the border, folds included), or 5 % across')
    say('light without folds: in range',0<=fc.min() and fc.max()<=1 and abs(float(np.median(fc))-.5)<.15,'%.2f to %.2f, middle %.2f'%(fc.min(),fc.max(),np.median(fc)),'0 to 1, middle near 0.5')
    # what one sees is the baked light times this correction: it may not have harder steps than the baked light alone, and its folds have to be gone
    import gzip,struct
    b=gzip.open(f'{ROOT}/{w}.bin').read();h=struct.unpack('<I',b[:4])[0];H=json.loads(b[4:4+h]);b=b[4+h:];p=next(p for p in H['parts'] if p['name']=='shell');nv=p['n'];bi=np.cumsum(np.frombuffer(b,'<i2',nv*3,p['bi']).reshape(3,nv).astype(np.int64),1).T.astype(np.uint16).astype(int);bw=np.frombuffer(b,'u1',nv*2,p['bw']).reshape(2,nv).T/255.
    lat,CF,m=G['lat'],G['CF'].astype(int),int(G['m']);IJ=[(i,j,m-i-j) for i in range(m+1) for j in range(m+1-i)];no=np.zeros((m+3,)*2,int)
    for q,(i,j,_) in enumerate(IJ):no[i,j]=q
    tri={tuple(sorted(t)):q for q,t in enumerate(CF.tolist())};T=np.array([tri.get(tuple(sorted(t)),-1) for t in bi.tolist()]);W=np.c_[1-bw.sum(1),bw];g=np.zeros((nv,3));on=T>=0
    for a in range(3):
        for c in range(3):g[:,a]+=np.where(CF[T][:,a]==bi[:,c],W[:,c],0)
    g=np.clip(g,0,1);g/=g.sum(1)[:,None]+1e-12;g*=m;f0=np.floor(g+1e-9).astype(int);r=g-f0;left=m-f0.sum(1);v=np.zeros(nv);wt=np.zeros(nv)
    for a in range(3):
        for n2 in(0,1,2):
            q=on&(left==n2);u=f0[q].copy();z=r[q][:,a] if n2==1 else 1-r[q][:,a] if n2==2 else np.full(q.sum(),1. if a==0 else 0.)
            if n2==1:u[:,a]+=1
            if n2==2:u+=1;u[:,a]-=1
            z=np.where((u>=0).all(1)&(u.sum(1)==m),np.clip(z,0,1),0);u=np.clip(u,0,m);v[q]+=z*fc[lat[T[q],no[u[:,0],u[:,1]]]];wt[q]+=z
    on&=wt>1e-6;v[on]/=wt[on];ix=np.cumsum(np.frombuffer(b,'<i4',p['i'],p['ix']).astype(np.int64)).reshape(-1,3)
    if ix.max()>=nv:say('light without folds: soft','not ready','cannot read the corners of the model','');sys.exit()
    ed=np.unique(np.sort(np.r_[ix[:,[0,1]],ix[:,[1,2]]],1),axis=0);ed=ed[on[ed].all(1)]
    for what in('c_on','c_off'):
        c=np.log2(np.frombuffer(b,'u1',nv*3,p[what]).reshape(3,nv).mean(0)/255.+.02);z=c+2*(v-.5);a,q=(np.abs(t[ed[:,0]]-t[ed[:,1]]) for t in(c,z));A,Q=np.quantile(a,.999),np.quantile(q,.999);say('light without folds: no harder steps than the baked light, belt '+what[2:],float(Q)<=A*1.05,'%.2f stops from corner to corner (99.9 %%), baked %.2f'%(Q,A),'not more than the baked light (5 % measuring room)','middle step %.4f, baked %.4f'%(q.mean(),a.mean()))
else:
    pair(f'm/{w}-a.webp',f'v5.2/m/{w}-s.webp' if w!='leather-tee' or os.path.exists(f'{ROOT}/v5.2/m/{w}-s.webp') else f'm/{w}-s.webp','light')
    if 'hoodie' in w:pair(f'm/{w}-c.webp',f'v5.2/m/{w}-sc.webp','colour')
    elif os.path.exists(f'{ROOT}/v5.2/m/{w}-sc.webp'):pair(f'm/{w}-c.webp',f'v5.2/m/{w}-sc.webp','colour')
