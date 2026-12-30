# the fabric without its painted creases.   python -I smooth.py <piece> [out folder, default v5.2/m] [quality, default: the piece's own, or about the size of the original]
#   leather-leggings | camo-shorts | waffle-long-sleeve | strapped-hoodie | strapped-hoodie-short        reads m/<piece>-a.webp (and -c.webp of the hoodies) and m/<piece>.bin, writes <piece>-s.webp (and -sc.webp)
# What the sheet holds (see `atl` in engine.js): brightness = light on the cloth, D=(3*(Y-.28))^2, 156 is neutral; the two colour channels = which way the cloth leans. All three are full of the creases of the one photo.
# How they go away, panel by panel (never across a border):
#   1 grain      everything finer than a crease stays the photo's own. Where a crease ate the grain, new grain is laid from quiet places of the same cloth (patches with cut edges, so no repeats and no blur)
#   2 seams      next to a seam, a border, a strap or a pocket edge the light is averaged ALONG the line only: the groove and the shadow stay, creases that run across it go
#   3 the rest   gets one even light per area, as bright as the area was, so mixing photo and smooth sheet never changes the colour. The soft crease shadows in the light per corner of the model (cOn) are cancelled here too
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from model import *
from PIL import Image
from scipy.ndimage import gaussian_filter,distance_transform_edt as DT,binary_dilation,binary_erosion,binary_closing,zoom,map_coordinates,label,sobel,maximum_filter,minimum_filter
from scipy.spatial import cKDTree
# grain: groups of parts cut from the same cloth. band: how far a seam's own light reaches (mm, full / gone). keep: gathers and ribs that are sewn in, they are not creases. even: how much of the broad light of an area stays
SET={'leather-leggings':dict(groups=[['skin']],band=(4,13),cut=5,quiet=22,wide=85,even=.42,calm=2,pw=2.9,keep='waist',cloud=1),
 'camo-shorts':dict(groups=[['cloth','cloth_b'],['cloth_p','cloth_f']],band=(4,12),cut=5,quiet=30,wide=45,even=.6,calm=.5,pw=1,keep='elastic',level=.75,comp=0,fine=2),
 'waffle-long-sleeve':dict(groups=[['waffle','waffleP','waffleM'],['rib','ribP','ribM']],band=(4,13),cut=7,quiet=40,lift=1.9,wide=60,even=.6,calm=.5,pw=1,keep='marks',ribs=6,quality=93),
 'strapped-hoodie':dict(groups=[['fleece','hood','vest'],['rib'],['loop'],['waffle']],band=(4,13),cut=7,quiet=32,wide=60,even=.6,calm=.5,pw=1,keep=None,ribs=4),
 'strapped-hoodie-short':dict(groups=[['fleece','hood','vest'],['rib'],['loop'],['waffle']],band=(4,13),cut=7,quiet=32,wide=60,even=.6,calm=.5,pw=1,keep=None,ribs=4)}
TO=np.array([[.299,.587,.114],[-.168736,-.331264,.5],[.5,-.418688,-.081312]],np.float32);OF=np.linalg.inv(TO).astype(np.float32)
rgb=lambda q:(q-np.array([0,128,128],np.float32))@OF.T
ycc=lambda q:q@TO.T+np.array([0,128,128],np.float32)
def lp(a,w,s): # blur of what lies inside the panel only; wide blurs on a smaller copy
    if a.ndim==3:return np.dstack([lp(a[...,k],w,s) for k in range(a.shape[2])])
    if s>10:
        k=int(min(s//4,8));h,l=a.shape;H,L=-(-h//k)*k,-(-l//k)*k;p=lambda x:np.pad(x,((0,H-h),(0,L-l))).reshape(H//k,k,L//k,k).mean((1,3))
        W=p(w);A=p(a*w);n=gaussian_filter(A,s/k,mode='constant');d=gaussian_filter(W,s/k,mode='constant');o=n/np.maximum(d,1e-6);y=(np.arange(h)+.5)/k-.5;x=(np.arange(l)+.5)/k-.5
        return map_coordinates(o,np.meshgrid(y,x,indexing='ij'),order=1,mode='nearest').astype(np.float32)
    return (gaussian_filter(a*w,s,mode='constant')/np.maximum(gaussian_filter(w,s,mode='constant'),1e-6)).astype(np.float32)
@nb.njit(cache=True)
def along(X,G,W,m,need,n,sg): # average along the line of equal distance to the seam. X values, G direction across the seam, W trust, n steps each way
    h,w,K=X.shape;O=np.zeros_like(X)
    for y in range(h):
        for x in range(w):
            if not need[y,x]:continue
            s=np.zeros(K);t=0.
            for c in range(K):s[c]=X[y,x,c]*W[y,x]
            t=W[y,x]
            for q in(-1.,1.):
                py=float(y);px=float(x);ty=G[y,x,1]*q;tx=-G[y,x,0]*q
                for i in range(1,n+1):
                    py+=ty;px+=tx;iy=int(py+.5);ix=int(px+.5)
                    if iy<0 or ix<0 or iy>=h or ix>=w or not m[iy,ix]:break
                    a=G[iy,ix,1];b=-G[iy,ix,0];e=a*ty+b*tx
                    if abs(e)<.5:break   # a corner: the other seam starts here
                    if e<0:a=-a;b=-b
                    ty=.6*ty+.4*a;tx=.6*tx+.4*b;l=np.sqrt(ty*ty+tx*tx)+1e-9;ty/=l;tx/=l
                    g=np.exp(-.5*(i/sg)**2)*W[iy,ix];t+=g
                    for c in range(K):s[c]+=g*X[iy,ix,c]
            for c in range(K):O[y,x,c]=s[c]/max(t,1e-6)
    return O
@nb.njit(cache=True)
def quilt(E,at,own,trust,need,p,o,N,seed): # lays patches of quiet cloth E (starting corners `at`) over the panel; every patch is chosen to fit its neighbours and cut along the line where they differ least
    np.random.seed(seed);h,w,K=own.shape;O=np.zeros_like(own);done=np.zeros((h,w),np.bool_);st=p-o
    for y0 in range(-o,h,st):
        for x0 in range(-o,w,st):
            any_=False
            for y in range(max(y0,0),min(y0+p,h),3):
                for x in range(max(x0,0),min(x0+p,w),3):
                    if need[y,x]:any_=True;break
                if any_:break
            if not any_:continue
            best=1e18;bi=0
            for c in range(N):
                j=np.random.randint(len(at));ey=at[j,0];ex=at[j,1];s=0.;k=0
                for y in range(max(y0,0),min(y0+p,h),2):
                    for x in range(max(x0,0),min(x0+p,w),2):
                        u=0.
                        if done[y,x]:
                            for q in range(K):d=O[y,x,q]-E[ey+y-y0,ex+x-x0,q];u+=d*d
                            s+=u;k+=1
                        elif trust[y,x]>.5:
                            for q in range(K):d=own[y,x,q]-E[ey+y-y0,ex+x-x0,q];u+=d*d
                            s+=u*.5;k+=1
                s/=max(k,1)
                if s<best:best=s;bi=j
            ey,ex=at[bi];cost=np.full((p,p),0.)
            for y in range(p):
                for x in range(p):
                    a=y0+y;b=x0+x
                    if 0<=a<h and 0<=b<w and done[a,b]:
                        for q in range(K):d=O[a,b,q]-E[ey+y,ex+x,q];cost[y,x]+=d*d
            left=x0>0 and False;cx=np.zeros(p,np.int64);cy=np.zeros(p,np.int64)
            ym=min(max(y0+p//2,0),h-1);xm=min(max(x0+p//2,0),w-1)
            if x0+o//2>=0 and done[ym,min(max(x0+1,0),w-1)]:   # cut on the left side
                D=cost[:,:o].copy()
                for y in range(1,p):
                    for x in range(o):
                        m=D[y-1,x]
                        if x>0 and D[y-1,x-1]<m:m=D[y-1,x-1]
                        if x<o-1 and D[y-1,x+1]<m:m=D[y-1,x+1]
                        D[y,x]+=m
                x=int(np.argmin(D[p-1]));cx[p-1]=x
                for y in range(p-2,-1,-1):
                    b=x
                    if x>0 and D[y,x-1]<D[y,b]:b=x-1
                    if x<o-1 and D[y,x+1]<D[y,b]:b=x+1
                    x=b;cx[y]=x
            if y0+o//2>=0 and done[min(max(y0+1,0),h-1),xm]:   # and on the upper side
                D=cost[:o,:].copy()
                for x in range(1,p):
                    for y in range(o):
                        m=D[y,x-1]
                        if y>0 and D[y-1,x-1]<m:m=D[y-1,x-1]
                        if y<o-1 and D[y+1,x-1]<m:m=D[y+1,x-1]
                        D[y,x]+=m
                y=int(np.argmin(D[:,p-1]));cy[p-1]=y
                for x in range(p-2,-1,-1):
                    b=y
                    if y>0 and D[y-1,x]<D[b,x]:b=y-1
                    if y<o-1 and D[y+1,x]<D[b,x]:b=y+1
                    y=b;cy[x]=y
            for y in range(p):
                for x in range(p):
                    a=y0+y;b=x0+x
                    if a<0 or b<0 or a>=h or b>=w:continue
                    g=1.
                    if done[a,b]:g=min(max((x-cx[y])*.4+.5,0.),1.)*min(max((y-cy[x])*.4+.5,0.),1.)
                    for q in range(K):O[a,b,q]=O[a,b,q]*(1-g)+E[ey+y,ex+x,q]*g
                    done[a,b]=True
    return O
def soft(lc,ms,w,u): # the soft crease shadows in the light per corner: how many stops they have to be lifted
    z=lp(lc,w,30/u)
    for _ in range(3):k=np.exp(-.5*((lc-z)/.45)**2);k=np.where(ms,k,0).astype(np.float32);z=np.where(lp(k,w,25/u)>.08,lp(lc,k+1e-5,25/u),lc)
    r=int(7/u);jump=maximum_filter(np.where(ms,lc,-99),2*r+1)-minimum_filter(np.where(ms,lc,99),2*r+1);far=1-step(1.1,2.2,lp(jump.clip(0,9).astype(np.float32),w,4/u))   # where light falls into deep shadow (under an arm, below another layer) that is no crease
    up=np.where(lc>z,1.2,.6);return (np.clip((z-lc)*np.exp(-.5*((lc-z)/up)**2),-1.2,.7)*far*w).astype(np.float32)
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
light=lambda y:(np.maximum(y/255-.28,0)*3)**2
unlight=lambda D:(np.sqrt(np.maximum(D,0))/3+.28)*255
def lines(M,D,sheet,edge_mm=2.2): # pixels on sewn threads, panel borders and edges of layers lying on top, one pixel wide
    from skimage.morphology import skeletonize,remove_small_objects
    isl,P,mm=D['isl'],D['P'],D['mm'];m=isl>=0;h,w=m.shape;ys,xs=np.nonzero(m);out=np.zeros((h,w),bool)
    if len(D['thread']):
        d,_=cKDTree(D['thread']).query(P[m],distance_upper_bound=.002);t=np.zeros((h,w),bool);t[ys,xs]=d<.0013;r=int(np.ceil(2.5/np.median(mm[m])));y,x=np.ogrid[-r:r+1,-r:r+1]
        t=binary_closing(np.pad(t,r),x*x+y*y<=r*r)[r:-r,r:-r]&m;s=skeletonize(t);s=remove_small_objects(s,max_size=int(14/np.median(mm[m])),connectivity=2);out|=s
    # borders: own ones, and those of other panels that lie on this one
    b=np.zeros((h,w),bool)
    for i,p,l,a in D['edge']:
        a=a.astype(int);ok=(a.min(1)>=0)&(a[:,1]<h)&(a[:,0]<w);b[a[ok,1],a[ok,0]]=1
    own=binary_dilation(b,iterations=2)&m;big=np.bincount(isl[m]);o=np.zeros((h,w),bool);sub=np.zeros((h,w),bool);sub[::2,::2]=1;sub&=m;ys,xs=np.nonzero(sub);Q=P[sub];I=isl[sub]
    E=np.concatenate([p for i,p,l,a in D['edge']]);L=np.concatenate([l for i,p,l,a in D['edge']]);ok=(big[np.minimum(L,len(big)-1)]>400)&(L<len(big));E=E[ok];L=L[ok]
    d,j=cKDTree(E).query(Q,k=6,distance_upper_bound=edge_mm/1000);hit=np.zeros(len(Q),bool)
    for k in range(6):g=np.isfinite(d[:,k]);hit[g]|=L[j[g,k]]!=I[g]
    o[ys[hit],xs[hit]]=1;o=binary_dilation(o,np.ones((3,3)))&m&~binary_dilation(own,iterations=int(3/np.median(mm[m])));s=skeletonize(o);s=remove_small_objects(s,max_size=int(14/np.median(mm[m])),connectivity=2)
    return out|s|own,out,s
def segments(isl,ln,part): # what lies between the lines: a strap, a stripe, a panel. Pixels on a line belong to the nearest one
    h,w=isl.shape;m=isl>=0;l,n=label(m&~binary_dilation(ln,np.ones((3,3))));c=np.bincount(l.ravel(),minlength=n+1);k=np.zeros(n+1,int);big=np.nonzero(c>900)[0];big=big[big>0];k[big]=np.arange(1,len(big)+1);s=k[l]
    i=DT(s==0,return_distances=False,return_indices=True);near=s[i[0],i[1]];same=(isl[i[0],i[1]]==isl)&m;return np.where(same,near,0),len(big)
def room(O,m): # the space between the panels: the panels' own values run on softly, wide steps first, fine ones near the border. No streaks and no hard edge, so small versions of the sheet pick up nothing strange
    h,w=m.shape;F=np.broadcast_to(np.median(O[m][::97],0),O.shape).astype(np.float32);m=m.astype(np.float32)   # far from every panel: the usual value of the cloth
    for s in(128,64,32,16,8,4,2,1.2):
        k=max(1,int(s//6));H,W=-(-h//k)*k,-(-w//k)*k;p=lambda x:np.pad(x,((0,H-h),(0,W-w))).reshape(H//k,k,W//k,k).mean((1,3));n=gaussian_filter(p(m),s/k,mode='constant');y=(np.arange(h)+.5)/k-.5;x=(np.arange(w)+.5)/k-.5;up=lambda q:map_coordinates(q,np.meshgrid(y,x,indexing='ij'),order=1,mode='nearest').astype(np.float32)
        V=np.dstack([up(gaussian_filter(p(O[...,c]*m),s/k,mode='constant')/np.maximum(n,1e-6)) for c in range(O.shape[2])]);a=up(np.clip(n*4,0,1))[...,None];F=F*(1-a)+V*a
    return np.where(m[...,None]>0,O,F)
def join(B,D,F,reach=60): # two panels cut apart in the sheet but sewn edge to edge meet at the same brightness and tint: half of the step on each side, running out over `reach` mm
    isl=D['isl'];m=isl>=0;e=np.zeros_like(m)
    for a,b in((np.s_[1:],np.s_[:-1]),(np.s_[:,1:],np.s_[:,:-1])):x=isl[a]!=isl[b];e[a]|=x;e[b]|=x
    P,I,V,bx=[],[],[],[]
    for i,b in enumerate(B):y,x=np.nonzero(e[b['c']]&b['ms']);P.append(D['P'][b['c']][y,x]);V.append(F[i][y,x]);I.append(np.full(len(y),i));bx.append(D['N'][b['c']][y,x])
    P,I,V,N=map(np.concatenate,(P,I,V,bx));d,j=cKDTree(P).query(P,k=24,distance_upper_bound=.0022);ok=np.isfinite(d);j=np.where(ok,j,0);ok&=(I[j]!=I[:,None])&((N[j]*N[:,None]).sum(2)>.6);has=ok.any(1);k=np.argmax(ok,1);diff=(V[j[np.arange(len(P)),k]]-V)*.5;has&=np.abs(diff[:,0])<.5;diff[:,0]=np.clip(diff[:,0],-.35,.35);big=0   # a bigger step is a shadow on one side (a pocket, a layer on top), that one is right
    for i,b in enumerate(B):
        q=(I==i)&has
        if q.sum()<20:continue
        st=4;g=D['P'][b['c']][::st,::st].astype(np.float64);gm=b['ms'][::st,::st];T=cKDTree(P[q]);n=min(48,int(q.sum()));dd,jj=T.query(g[gm],k=n,distance_upper_bound=reach/1000);fin=np.isfinite(dd);w=np.where(fin,np.exp(-.5*((np.where(fin,dd,0)-dd[:,:1].clip(0,1))/.012)**2),0);dq=diff[q];v=(dq[np.where(fin,jj,0)]*w[...,None]).sum(1)/np.maximum(w.sum(1),1e-9)[:,None]*(1-step(0,reach/1000,np.minimum(dd[:,0],1)))[:,None]
        G=np.zeros(gm.shape+(v.shape[1],),np.float32);G[gm]=v;w1=gm.astype(np.float32);h,l=b['ms'].shape;yx=np.meshgrid(np.arange(h)/st,np.arange(l)/st,indexing='ij');den=np.maximum(map_coordinates(gaussian_filter(w1,1.),yx,order=1,mode='nearest'),1e-3)
        F[i]=F[i]+np.dstack([map_coordinates(gaussian_filter(G[...,c]*w1,1.),yx,order=1,mode='nearest')/den for c in range(G.shape[2])]);big=max(big,float(np.abs(dq[:,0]).max()))
    print('  panels joined: %d border points, largest half step in light %.2f (log2)'%(has.sum(),big));return F
T0=__import__('time').time();tick=lambda t:print('  %4.0f s  %s'%(__import__('time').time()-T0,t),flush=True)
def main(piece,out,quality=None):
    S=SET[piece];quality=quality or S.get('quality');src=f'{ROOT}/m/{piece}-a.webp';A=np.asarray(Image.open(src).convert('YCbCr')).astype(np.float32);H,W=A.shape[:2];hood='hoodie' in piece;print(piece,'before mean',A.reshape(-1,3).mean(0,np.float64).round(1),'sd',A.reshape(-1,3).std(0,np.float64).round(1))
    X=A
    if hood:cs=f'{ROOT}/m/{piece}-c.webp';Cc=np.asarray(Image.open(cs).convert('YCbCr')).astype(np.float32);X=np.dstack([A,Cc])
    ink=0
    if piece=='camo-shorts': # its light sheet also carries what the print sheet lost (white is lighter, black is duller). That belongs to the print: learn it as a curve over the print's brightness and set it aside
        P=np.asarray(Image.open(f'{ROOT}/m/{piece}-c.webp').convert('L')).astype(np.float32);M0=X[...,0]!=0;b=np.clip(P/255*31.99,0,31).astype(int);curve=np.zeros(32)
        for _ in range(4):
            r=X[...,0]-np.interp(P,np.arange(32)*8+4,curve).astype(np.float32);r=X[...,0]-lp(r,M0.astype(np.float32),25);curve=np.array([np.median(r[b==i][::11]) if (b==i).sum()>3000 else np.nan for i in range(32)]);ok=np.isfinite(curve);curve=np.interp(np.arange(32),np.nonzero(ok)[0],curve[ok]);curve-=np.average(curve,weights=np.bincount(b.ravel(),minlength=32))
        ink=gaussian_filter(np.interp(P,np.arange(32)*8+4,curve),.7).astype(np.float32);print('  print in the light sheet, black to white:',curve[[2,8,14,20,26,30]].round(1));X=X.copy();X[...,0]-=ink
    M=Model(piece);D=maps(M,W,H,f'm/{piece}-a.webp');isl,par,mm=D['isl'],D['par'],D['mm'];m=isl>=0;ln,th,ov=lines(M,D,src);seg,n=segments(isl,ln,par);names=[q['name'] for q in M.parts]
    np.savez(f'{TMP}/{piece}_dbg.npz',ln=ln,th=th,ov=ov,seg=seg);tick('panels and seams')
    O=X.copy();info=[];group={names.index(b):g for g,G in enumerate(S['groups']) for b in G if b in names};K=X.shape[2]
    wt=np.array([1,1.5,1.5]+[.5,.7,.7][:K-3],np.float32) # how much the channels count when grain is compared
    kinds=[slice(0,1),slice(1,3)]+([slice(3,6)] if hood else [])   # light, lean, colour: each has to be quiet by itself
    B=[]
    for s in range(1,n+1): # every panel piece on its own, in a cut-out with room for the blurs
        ys,xs=np.nonzero(seg==s);y0,y1,x0,x1=max(ys.min()-4,0),min(ys.max()+5,H),max(xs.min()-4,0),min(xs.max()+5,W);c=(slice(y0,y1),slice(x0,x1));ms=seg[c]==s;w=ms.astype(np.float32);pi=int(np.bincount(par[c][ms]).argmax());u=float(np.median(mm[c][ms]));x=X[c]*w[...,None]
        d=DT(np.pad(~ln[c],2,constant_values=True))[2:-2,2:-2]*u;d=np.where(ms,d,0).astype(np.float32);b0,b1=S['band'];band=(1-step(b0,b1,d))*w
        free=w*(step(b0*.6,b0*1.4,d)*.98+.02) # blurs don't look at the grooves next to a seam
        own=(x-lp(x,free,S['cut']/u))*w[...,None];e=[np.sqrt(np.maximum(lp(((own[...,k]*wt[k])**2).sum(2),w,5/u),1e-4)) for k in kinds]
        B.append(dict(c=c,ms=ms,w=w,pi=pi,u=u,d=d,band=band,free=free,own=own,e=e,x=x,g=group.get(pi,-1)))
    # what quiet cloth looks like, per cloth
    lev={}
    for g in range(len(S['groups'])):
        lev[g]=[]
        for k in range(len(kinds)):e=np.concatenate([b['e'][k][(b['band']<.3)&b['ms']][::7] for b in B if b['g']==g] or [np.ones(9)]);e=e[e>np.percentile(e,60)*.25];lev[g].append(float(np.percentile(e,S['quiet'])))
    for b in B:
        q=b['w'].copy()
        for k in range(len(kinds)):
            if b['g']>=0:x=b['e'][k]/lev[b['g']][k];q*=1-step(1.12,1.6,x);bl=1-step(.45,.7,x) if k==0 else bl   # too much: a crease. Next to nothing: the photo had no cloth here, the hole was only filled
        b['q']=(q*(1-bl)).astype(np.float32) if b['g']>=0 else q;b['bl']=bl*q if b['g']>=0 else q*0
    print('  quiet level',{'+'.join(S['groups'][g]):np.round(v,2).tolist() for g,v in lev.items()},'panel pieces',n,'quiet share',{'+'.join(S['groups'][g]):round(float(np.sum([b['q'].sum() for b in B if b['g']==g])/max(np.sum([b['w'].sum() for b in B if b['g']==g]),1)),2) for g in lev})
    bank={}
    def quiet_cloth(g,u,p): # corners of patches that are quiet everywhere, in the wanted scale
        key=(g,round(np.log(u)*8));
        if key in bank:return bank[key]
        best=None
        for qmin in(.9,.7,.5,.3):
            tiles=[];at=[];Hh=0
            for b in B:
                if b['g']!=g:continue
                k=b['u']/u
                if k>1.9 or k<.4:continue
                own=b['own']*(b['w']>0)[...,None];ok=(b['q']>qmin)&(b['band']<.35)
                if ok.sum()*k*k<p*p*1.5:continue
                own=zoom(own,(k,k,1),order=1);ok=zoom(ok.astype(np.uint8),k,order=0)[:own.shape[0],:own.shape[1]]>0;I=ok.astype(np.int64).cumsum(0).cumsum(1);I=np.pad(I,((1,0),(1,0)));f=I[p:,p:]-I[:-p,p:]-I[p:,:-p]+I[:-p,:-p]
                yy,xx=np.nonzero(f>=p*p*.97);
                if len(yy):tiles.append((own,Hh));at.append(np.c_[yy+Hh,xx]);Hh+=own.shape[0]
            if at and sum(map(len,at))>1500:break
        if not at:return None
        E=np.zeros((Hh,max(t.shape[1] for t,_ in tiles),K),np.float32)
        for t,h0 in tiles:E[h0:h0+t.shape[0],:t.shape[1]]=t
        at=np.concatenate(at)
        if S.get('cloud'): # leather has no thread, only soft clouds, and its quiet places show the blocks of the picture format: draw new clouds with the same strength at every size
            rg=np.random.default_rng(5);n=64;w2=np.outer(np.hanning(n),np.hanning(n));pw_=np.zeros((n,n,K));j=rg.permutation(len(at))[:600];j=[i for i in j if at[i,0]+n<=E.shape[0] and at[i,1]+n<=E.shape[1]]
            for i in j:pw_+=np.abs(np.fft.fft2((E[at[i,0]:at[i,0]+n,at[i,1]:at[i,1]+n])*w2[...,None],axes=(0,1)))**2
            pw_/=len(j)*(w2**2).sum();N=1024;f=np.abs(np.fft.fftfreq(n))*n;fr=np.hypot(*np.meshgrid(f,f,indexing='ij'));fb=np.abs(np.fft.fftfreq(N))*n;fR=np.hypot(*np.meshgrid(fb,fb,indexing='ij'));Q=[]
            for k in range(K):
                b=np.array([pw_[...,k][(fr>=i-.5)&(fr<i+.5)].mean() for i in range(33)]);b[0]=0;Q.append(np.fft.ifft2(np.fft.fft2(rg.normal(size=(N,N)))*np.sqrt(np.interp(fR,np.arange(33),b))).real)
            E=np.stack(Q,2).astype(np.float32);E[...,1:]=0   # only light, no lean: less than one step of colour comes out of the picture format as squares, and gloss shows every one
            print('  clouds, spread per channel',E.std((0,1)).round(2));at=rg.integers(0,N-p-1,(100000,2));bank[key]=(E,at);return bank[key]
        bank[key]=(E,at[np.random.default_rng(1).permutation(len(at))[:200000]]);print('  grain for','+'.join(S['groups'][g]),'at %.2f mm: %d places, quiet > %.1f'%(u,len(at),qmin));return bank[key]
    lum=lambda Yc:(np.maximum(Yc,1)/255)**2.2;pw=S['pw'];part={}
    for b in B: # how bright a whole part is
        L=light(b['x'][...,0])*(lum(b['x'][...,3]) if hood else 1);v=b['w']*np.maximum(D['C'][b['c']],.02)*(S['calm']+b['q']);k=part.setdefault((b['pi']),[0,0]);k[0]+=(L**pw*v).sum();k[1]+=v.sum()
    for b in B:
        c,w,ms,u,d,x,band,free=[b[k] for k in('c','w','ms','u','d','x','band','free')];q=b['q']
        # 1 grain
        own=b['own'].copy()
        if b['g']>=0:
            for k,z in enumerate(kinds):own[...,z]*=np.minimum(1,1.1*lev[b['g']][k]/b['e'][k])[...,None];need=(q<.98)&ms;det=own
        if b['g']>=0 and need.any():
            if S.get('cloud'):q=q*0;need=ms;b['bl']=b['bl']*0   # leather: new clouds everywhere, or the picture format's blocks show in the gloss
            p=int(np.clip(round(18/u),20,48));bk=quiet_cloth(b['g'],u,p)
            if bk is not None:
                syn=quilt(bk[0],bk[1],own.astype(np.float32),q,need,p,max(6,p//4),160,7);a=q[...,None];z=b['bl'][...,None];syn=syn*(1-z)+own*z;det=(own*a+syn*(1-a))/np.sqrt(a*a+(1-a)**2+2*a*(1-a)*(.5+.5*z))
        # 2 seams: average along the line, then the stitch-fine rest of the photo on top
        G=np.dstack([gaussian_filter(sobel(np.pad(d,3,mode='edge'),k),1)[3:-3,3:-3] for k in(0,1)]).astype(np.float32);G/=np.linalg.norm(G,axis=2)[...,None]+1e-6;base=lp(x,free*(.05+q),14/u);res=(x-base)*w[...,None]
        C=np.maximum(D['C'][c],.004);lc=np.log2(C).astype(np.float32);cmp=soft(lc,ms,w,u) if S.get('comp',1) else np.zeros_like(lc)
        prof=along(np.dstack([res,cmp]).astype(np.float32),G,(w*(.12+q)).astype(np.float32),ms,band>.004,int(70/u),32/u);cmp=cmp-prof[...,-1]*band;prof=prof[...,:-1];r=(res-prof)*w[...,None]   # the shadow a seam always has stays in the light per corner
        if hood:prof[...,3]=np.minimum(prof[...,3],5)   # the light rim the cut-out photo has along its outline is no part of the cloth
        fine=r-lp(r,w,2.5/u);f=np.sqrt(np.maximum(lp((fine[...,0])**2,w,3/u),1e-4));k=np.minimum(1,1.6*np.median(f[ms])/f);k+=(1-k)*(1-step(2.5,5,d));fine*=k[...,None]   # on the seam itself stitches and holes stay exactly as in the photo
        a=band[...,None];Z=det*(1-a)+(prof+fine)*a
        if S.get('fine'):v=S['fine']/u;Z+=((x-lp(x,w,v))-(Z-lp(Z,w,v)))*w[...,None]*(1-a)
        if S.get('ribs') and (piece in KNIT or S['groups'][b['g']]==['waffle']): # the ribs of the knit stay the photo's own, evened out where a crease makes them harder
            k=((boxes(KNIT[piece],seg.shape)[c] if piece in KNIT else 1)*(1-band)*ms)[...,None];b['kn']=k[...,0];v=S['ribs']/u;y=x-lp(x,free,v)
            if piece not in KNIT:n=np.sqrt(np.maximum(lp(y*y,w,12/u),1e-4));y=y*np.minimum(1,1.1*np.median(n[ms],0)/n)
            Z=Z*(1-k)+y*k
        # 3 even light
        Cs=C*2**cmp;comp=2**cmp;L=light(x[...,0])*(lum(x[...,3]) if hood else 1);v=w*np.maximum(C,.02);near=lp((L**pw*v).astype(np.float32),w,S['wide']/u)/np.maximum(lp((v*comp**pw).astype(np.float32),w,S['wide']/u),1e-5);k=part[b['pi']];far=k[0]/k[1];Kb=near**S['even']*far**(1-S['even']);fld=[np.log2(np.maximum(Kb,1e-9))/pw+np.log2(Cs)]
        if hood:q1=w*(.03+q*(1-band));t=lp(x[...,3:],q1,S['wide']/u);t0=(x[...,3:]*q1[...,None]).sum((0,1))/q1.sum();fld+=[t[...,k]*.7+t0[k]*.3 for k in range(3)]
        b['Z']=Z.astype(np.float32);b['f']=np.dstack(fld).astype(np.float32)
    # grain as strong as usual in the photo: the middle of all spots that show grain at all (some hidden cloth is blank there), so creases don't count. The three finest sizes (1, 2, 4 dots) and every channel by themselves
    for g in range(len(S['groups'])):
        T=[b for b in B if b['g']==g];E=[[],[]]
        if not T:continue
        fine_=lambda x,w:[x-lp(x,w,1),lp(x,w,1)-lp(x,w,2),lp(x,w,2)-lp(x,w,4)]
        for b in T:
            i=(b['band']<.3)&b['ms'];b['fb']=fine_(b['Z'],b['w'])
            for e,q in zip(E,(fine_(b['x'],b['w']),b['fb'])):e.append(np.stack([np.sqrt(np.maximum(lp(v*v,b['w'],24),0))[i][::23] for v in q],1))
        E=[np.concatenate(e) for e in E];y=E[0][:,0,0];live=y>.35*np.median(y[y>.25]) if (y>.25).any() else y>=0
        G=np.median(E[0][live],0)/np.maximum(np.median(E[1][live],0),1e-3)/np.array([[.9],[.96],[1]]);G=np.clip(G,1,[[2.4],[1.9],[S.get('lift',1.4)]])   # webp takes a tenth of the finest size; much more of the coarse one looks blotchy
        print('  grain of','+'.join(S['groups'][g]),'lifted by',*G.T.round(2)[[0,3] if hood else [0]],'(1 2 4 dots; light, colour)')
        for b in T:
            for v,a in zip(b.pop('fb'),G):b['Z']+=v*(a-1)*((1-b['band'])*(1-b.get('kn',0))*(1-b['bl']))[...,None]
    F=join(B,D,[b['f'] for b in B])
    for b,f in zip(B,F):
        c=b['c'];o=np.zeros_like(b['x']);o[...,1:3]=128;lt=2**f[...,0]/np.maximum(D['C'][c],.004)
        if hood:o[...,3:]=f[...,1:];lt/=lum(f[...,1])
        o[...,0]=unlight(lt);O[c]=np.where(b['ms'][...,None],o+b['Z'],O[c])
    if S['keep']:k=KEEP[S['keep']](D,M,ln,th,seg)[...,None];np.save(f'{TMP}/{piece}_keep.npy',k[...,0]>.5);done=(seg>0).astype(np.float32);O=O*(1-k)+(X-S.get('level',0)*(lp(X,done,14)-lp(O,done,14)))*k   # level: pleats stay, the broad waves they lie on go
    O[...,0]+=ink;X=A if not hood else X
    done=seg>0;d=(X[done].mean(0,np.float64)-O[done].mean(0,np.float64)).clip(-3,3);d[1:3]=d[1:3].round() if S.get('cloud') else d[1:3];
    if hood: # what one sees is light x colour: per part that stays as bright and as coloured as the photo on average
        d[[0,3]]=0;O+=d*done[...,None];w=done*np.maximum(D['C'],.004);seen=lambda Q:(rgb(Q[...,3:]).clip(0,255)/255)**2.2*(light(Q[...,0])*w)[...,None]
        a=seen(X)
        for i in np.unique(D['par'][done]):
            k=done&(D['par']==i)
            if k.sum()<3000 or X[k][:,3].mean()<14:continue
            for _ in range(3):r=(a[k].mean(0,np.float64)/seen(O)[k].mean(0,np.float64))**(1/2.2);O[k,3:]=ycc(rgb(O[k,3:])*r)
            print('   %-9s colour moved by'%M.parts[i]['name'],(O[k,3:].mean(0)-X[k,3:].mean(0)).round(1))
    else:O[done]+=d
    print('  panels: mean moved by',d.round(1));H=O-lp(O,done.astype(np.float32),4);H=H.clip(-3*H[done].std(0),3*H[done].std(0));O=room(O,done)
    # nothing of the room between the panels is ever drawn, only small versions of the sheet mix a little of it into a panel's edge. So next to a panel its own values and grain run on; further out it gets the same treatment as the cloth: broad waves out, the photo's fine lines stay
    r,(iy,ix)=DT(~done,return_indices=True);yy,xx=np.indices(done.shape);my,mx=(2*iy-yy).clip(0,done.shape[0]-1),(2*ix-xx).clip(0,done.shape[1]-1);O+=(H[my,mx]*(done[my,mx]&~done&(r<24))[...,None])*(1-step(8,24,r))[...,None]
    w=step(4,20,r)[...,None]*~done[...,None];m0=O[done].mean(0);v=gaussian_filter(done.astype(np.float32),50)[...,None]+.01;near=np.dstack([gaussian_filter((O[...,k]-m0[k])*done,50) for k in range(O.shape[2])])/v+m0   # out there: the colour of the panels around it
    for c in range(0,O.shape[2],3): # light sheet, colour sheet; black parts of the photo sheet are no cloth
        i=~done&(X[...,c]>14)
        if i.sum()>999:k=np.s_[...,c:c+3];F=X[k]-lp(X[k],(X[...,c]>14).astype(np.float32),8);a=X[k][i].mean(0,np.float64);t=(near[k]+a-near[k][i].mean(0,np.float64) if c else .2*a+.8*m0[k] if hood else a).astype(np.float32);O[k]=np.where(i[...,None],O[k]*(1-w)+(t+F)*w,np.where(done[...,None],O[k],X[k]) if c else O[k])
    small=m&~done;O[small]=X[small];O=np.clip(O,0,255);print('  after  mean',O[...,:3].reshape(-1,3).mean(0,np.float64).round(1),'sd',O[...,:3].reshape(-1,3).std(0,np.float64).round(1))
    os.makedirs(out,exist_ok=True)
    def save(Q,f,like):
        im=Image.fromarray(Q.round().astype(np.uint8),'YCbCr').convert('RGB');lim=os.path.getsize(like)*1.15;qs=[quality] if quality else [92,90,88,85,82,78]
        for q in qs:
            im.save(f,quality=q,method=6)
            if os.path.getsize(f)<=lim:break
        print('  ',f,os.path.getsize(f)//1024,'KB at quality',q,'(photo sheet',os.path.getsize(like)//1024,'KB)')
    save(O[...,:3],f'{out}/{piece}-s.webp',src)
    if hood:save(O[...,3:],f'{out}/{piece}-sc.webp',cs)
def waist(D,M,ln,th,seg): # leggings: the gathers sewn into the elastic at the top stay, and run out over 14 mm below its stitches
    y=np.where(seg>0,D['P'][...,1],0);t=th&(y>.75*y.max());d=DT(~t)*np.median(D['mm'][seg>0]);k=1-step(3,15,d);c=[s for s in range(1,seg.max()+1) if (y[seg==s]).mean()>.9*y.max() and (seg==s).sum()*np.median(D['mm'][seg>0])**2<9000]
    return np.maximum(k,np.isin(seg,c)).astype(np.float32)*(y>.7*y.max())
def elastic(D,M,ln,th,seg): # camo shorts: the pleats of the two elastic waistbands are sewn in
    n=[q['name'] for q in M.parts].index('cloth_b');y=D['P'][...,1];return np.where(D['par']==n,1,step(.368,.386,y)*(seg>0)).astype(np.float32)
def boxes(L,shape): # soft-edged rectangles x0,y0,x1,y1, edge
    yy,xx=np.indices(shape,np.float32);k=np.zeros(shape,np.float32)
    for x0,y0,x1,y1,e in L:k=np.maximum(k,step(0,e,np.minimum(np.minimum(xx-x0,x1-xx),np.minimum(yy-y0,y1-yy))))
    return k
# waffle: what was done to the cloth on purpose. The smashed bullets with the cloth they pull in, the tears and small holes on the back, the pale spot, the raw edges of the inner sleeves
OWN=[(405,540,468,600,10),(612,790,692,885,10),(792,635,872,705,10),(575,2775,840,2835,14),(630,2860,770,2935,14),(566,2464,640,2538,12),(138,2822,170,2850,8),(206,2825,234,2853,8),(1400,642,1436,700,8),(940,2768,1160,2864,16),(1246,2768,1412,2864,16)]
# and where the photo is sharp enough to show the ribs of the knit itself
KNIT={'waffle-long-sleeve':[(140,185,325,1090,34),(860,95,1066,460,34),(790,690,935,1000,30),(1770,260,1962,720,30),(1150,150,1262,760,30)]}
def marks(D,M,ln,th,seg):
    s=M.space(M.parts[[q['name'] for q in M.parts].index('slug')]);P=D['P'][::2,::2];d,_=cKDTree(s).query(P.reshape(-1,3),distance_upper_bound=.05);d=np.minimum(d,.05).reshape(P.shape[:2]).repeat(2,0).repeat(2,1)*1000
    return (np.maximum(1-step(8,20,d),boxes(OWN,seg.shape))*(seg>0)).astype(np.float32)
KEEP=dict(waist=waist,elastic=elastic,marks=marks);TMP=os.environ.get('TMP_FABRIC','/tmp')
if __name__=='__main__':main(sys.argv[1],sys.argv[2] if len(sys.argv)>2 else ROOT+'/v5.2/m',int(sys.argv[3]) if len(sys.argv)>3 else None)
