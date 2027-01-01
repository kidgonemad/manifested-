# lidfix.py <map in> <map out> <render_front.png> [strength] : lower lids, eye corners and sockets: broad color error photo/render of the front, both sides averaged, eyeball and brows left out
import sys;mine=sys.argv[1:];sys.argv=['x','none','none','-'];sys.path.insert(0,'/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta')
src=open('/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/inv5.py').read();exec(src[:src.index("num,den=run(")])
st=float(mine[3]) if len(mine)>3 else .8;V=view('front',M+mine[2]);el=lambda x,y,p,q:((xx-x)/p)**2+((yy-y)/q)**2;zone=np.zeros((n,n));ball=zone.copy()
for m in(0,1):
    X=(lambda x:640-x) if m else (lambda x:x);zone=np.maximum(zone,np.clip((1.25-el(X(270),245,46,32))*2.5,0,1));ball=np.maximum(ball,(el(X(266),240,25,9)<1)*1.)
zone*=np.clip((yy-222)/6,0,1);zone=nd.gaussian_filter(zone,6)*(~hairzone)
use=V['vis']&hit&(V['face']>.15)&(ball<.5)&~hairzone&(zone>.02);img=np.zeros_like(V['ok']);img[V['yi'][use].astype(int),V['xi'][use].astype(int)]=1;img=nd.binary_closing(img,iterations=2)
LB=rgb2lab(V['B']);sk=lambda L:(L[...,0]>24)&(L[...,1]>3);img&=sk(V['LA'])&sk(LB);dl=(LB-V['LA'])[img];print('zone px',img.sum(),'ours minus photo L %+.1f a %+.1f b %+.1f  dE %.1f'%(*dl.mean(0),np.linalg.norm(dl,axis=1).mean()))
w=nd.gaussian_filter(img*1.,4);g=lambda I:np.stack([nd.gaussian_filter(unf(lin(I[...,k]))*img,4) for k in range(3)],-1);R_=np.log((g(V['A'])+.002*w[...,None]+1e-6)/(g(V['B'])+.002*w[...,None]+1e-6))
K=np.stack([V['samp'](R_[...,k]) for k in range(3)],-1);W=use*np.clip(V['samp'](w)*2-.4,0,1);b=nd.gaussian_filter(W.astype(float),4)+1e-3;K=np.stack([nd.gaussian_filter(K[...,k]*W,4) for k in range(3)],-1)/b[...,None]*np.clip(b*3,0,1)[...,None]
K=((K+K[:,::-1])/2).clip(-.35,.6)*zone[...,None]*st;print('correction log: median %+.2f  max %+.2f  min %+.2f'%(np.median(K[zone>.5]),K.max(),K.min()))
a=np.asarray(Image.open(M+mine[0]).convert('RGB')).astype(float)/255;f=a.shape[0]//n;l=np.log(lin(a)+.002)+nd.zoom(K,(f,f,1),order=1);o=np.clip(np.exp(l)-.002,0,1);o=np.where(o<=.0031308,o*12.92,1.055*o**(1/2.4)-.055);Image.fromarray((o*255+.5).astype('u1')).save(M+mine[1])
