# inv5.py <tag> <map in> <map out|-> [strength] : color error photo/render over front + v0 v1 v3 v4 at once. Prints dE per view (before) and per zone
import sys;args=sys.argv[1:];sys.argv=['x'];sys.path.insert(0,'/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta')
from reg import *
import os;from PIL import Image;from scipy import ndimage as nd;from skimage.color import rgb2lab
n=1024;z=np.load(M+'gnmpos.npz');pos,nor,hit=z['pos'].astype(float),z['nor'].astype(float),z['hit'];DD=dense(P,T,900000)[2]
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);lum=lambda I:I@[.2126,.7152,.0722]
x=np.linspace(0,4,20000);y=(x+.0045)*(1.2236*(x+.0045)+.0298)/((x+.0045)*(1.1879*(x+.0045)+.0492)+.0999);unf=lambda a:np.interp(np.clip(a,0,.985),y,x)
def view(v,ren):
    c=j['cams'][v];Q0,jj,PP=map(np.array,(c['Q'],c['j'],c['P']));W0,H0=c['size'];s=1152/H0;W,H=round(W0*s),1152
    def proj(X):q=(X-jj)@Q0.T+PP;f=c['f'];return np.stack([(c['c'][0]+f*q[...,0]/q[...,2])*s,(c['c'][1]+f*q[...,1]/q[...,2])*s,q[...,2]],-1)
    im=lambda p:np.asarray(Image.open(p).convert('RGB').resize((W,H),3)).astype(float)/255
    A=im(S+'ref/'+('front.jpg' if v=='front' else v+'.png'));B=im(ren) if ren else None
    q=proj(pos);D=np.full((H//4+2,W//4+2),9.);pv=proj(DD);np.minimum.at(D,((pv[:,1]/4).astype(int).clip(0,H//4),(pv[:,0]/4).astype(int).clip(0,W//4)),pv[:,2]);D=nd.minimum_filter(D,3)
    xi,yi=q[...,0].clip(0,W-1),q[...,1].clip(0,H-1);cam=jj-Q0.T@PP;d=cam-pos;d/=np.linalg.norm(d,axis=-1,keepdims=True)+1e-9;face=(nor*d).sum(-1);vis=hit&(q[...,2]<D[(yi/4).astype(int),(xi/4).astype(int)]+.012)
    ok=np.zeros((H,W),bool);t=vis&(face>.2);ok[yi[t].astype(int),xi[t].astype(int)]=1;ok=nd.binary_closing(ok,iterations=4)
    LA=rgb2lab(A);skin=lambda L:(L[...,1]>6)&(L[...,2]>7)&(L[...,0]>22);dark=lambda L:nd.binary_dilation(~skin(L),iterations=2)
    samp=lambda I:nd.map_coordinates(I,[yi.ravel(),xi.ravel()],order=1).reshape(n,n)
    return dict(A=A,B=B,LA=LA,ok=ok,face=face,vis=vis,samp=samp,xi=xi,yi=yi,skin=skin)
yy,xx=np.mgrid[:n,:n]*640/n;ey=sum(((xx-x0)/34)**2+((yy-240)/22)**2<1 for x0 in(270,370))>0      # eyes in his UV
hairuv=np.asarray(Image.open(S+'lane/skin/out/f10map.png').convert('L').resize((n,n),2)).astype(float);scalp=nd.binary_dilation(nd.binary_opening((hairuv<78)&(yy<285)&((abs(xx-320)>95)|(yy<150)),iterations=3),iterations=5)
hairzone=(hairuv<95)&(((yy>347)&(yy<450)&(abs(xx-320)<70))|((yy>192)&(yy<228)&(abs(xx-320)>22)&(abs(xx-320)<92)))
def run(tag,sg=9):
    out={};soft=1-np.clip(nd.gaussian_filter(nd.binary_dilation(ey|scalp,iterations=6).astype(float),7)*1.3,0,1);num=np.zeros((n,n,3));den=np.zeros((n,n));gain=None
    f,b=view('front',None),view('v2',None);u=f['vis']&b['vis']&(f['face']>.8)&~ey&~scalp;g=[np.median(np.log(unf(lin(nd.map_coordinates(nd.gaussian_filter(b['A'][...,k],4),[b['yi'][u],b['xi'][u]],order=1)))/unf(lin(nd.map_coordinates(nd.gaussian_filter(f['A'][...,k],4),[f['yi'][u],f['xi'][u]],order=1))))) for k in range(3)];print('photo set v against front.jpg (log rgb)',np.round(g,3))
    for v in('front','v1','v3','v0','v4'):
        p=M+f'{tag}_{v}.png'
        if not os.path.exists(p):continue
        V=view(v,p);LB=rgb2lab(V['B']);uv=V['vis']&(V['face']>.3)&~ey&~scalp;inimg=np.zeros_like(V['ok']);inimg[V['yi'][uv].astype(int),V['xi'][uv].astype(int)]=1;inimg=nd.binary_closing(inimg,iterations=3)
        ok=V['ok']&inimg&~nd.binary_dilation((V['LA'][...,1]<5)|(V['LA'][...,0]<18),iterations=2)&~nd.binary_dilation((LB[...,1]<4)|(LB[...,0]<12),iterations=2)
        hz=np.zeros_like(ok);uz=V['vis']&(V['face']>.3)&hairzone;hz[V['yi'][uz].astype(int),V['xi'][uz].astype(int)]=1;hz=nd.binary_closing(hz,iterations=3);ok|=hz
        bl=lambda I:np.stack([nd.gaussian_filter(I[...,k]*ok,4)/np.maximum(nd.gaussian_filter(ok*1.,4),.05) for k in range(3)],-1);dl=bl(LB)-bl(V['LA']);dE=np.linalg.norm(dl,axis=-1);print(v.ljust(6),'skin off %.1f  L %+.1f a %+.1f b %+.1f   90%% under %.1f'%(dE[ok].mean(),*dl[ok].mean(0),np.quantile(dE[ok],.9)))
        w=nd.gaussian_filter(ok*1.,sg);G=lambda I,e:np.stack([nd.gaussian_filter(unf(lin(I[...,k]))*np.exp(-e[k])*ok,sg) for k in range(3)],-1);e=g if v!='front' else [0,0,0];R_=np.log((G(V['A'],e)+.002*w[...,None]+1e-6)/(G(V['B'],[0,0,0])+.002*w[...,None]+1e-6));wt=V['vis']*np.clip((V['face']-.25)/.6,0,1)**2*np.clip(V['samp'](w)*2-.7,0,1)*soft*(2.6 if v=='front' else 1)
        num+=np.stack([V['samp'](R_[...,k]) for k in range(3)],-1)*wt[...,None];den+=wt
    return num,den
num,den=run(args[0])
if args[2]!='-':
    st=float(args[3]) if len(args)>3 else .8;wt=np.clip(den/.3,0,1);b_=nd.gaussian_filter(den,5);K=np.stack([nd.gaussian_filter(num[...,k],5) for k in range(3)],-1)/np.maximum(b_,.02)[...,None];wt=nd.gaussian_filter(wt,5)
    def ext(s):b=nd.gaussian_filter(wt,s);return np.stack([nd.gaussian_filter(K[...,k]*wt,s) for k in range(3)],-1)/np.maximum(b,1e-3)[...,None],b
    e1,b1=ext(12);e2,b2=ext(50);a=np.clip(b1*8,0,1)[...,None];far=e1*a+(1-a)*e2*np.clip(b2*12,0,1)[...,None];K=K*wt[...,None]+far*(1-wt[...,None])
    lo=np.stack([nd.gaussian_filter(K[...,k],22) for k in range(3)],-1);K=K-lo+(lo+lo[:,::-1])/2;print('correction rms broad %.3f  fine %.3f'%(np.sqrt((lo[hit]**2).mean()),np.sqrt(((K-lo)[hit]**2).mean())))
    K=np.clip(K*st,-.6,.6);m=np.asarray(Image.open(M+args[1]).convert('RGB')).astype(float)/255;K=np.stack([nd.zoom(K[...,k],2,order=1) for k in range(3)],-1);o_=np.clip(lin(m)*np.exp(K),0,.92);o_=np.where(o_<=.0031308,o_*12.92,1.055*o_**(1/2.4)-.055);im=Image.fromarray((o_*255+.5).clip(0,255).astype('u1'));im.save(M+args[2]);im.resize((640,640)).save(M+'map_s.jpg')
