# The two things the Leather Pants need after smooth.py:   python -I smooth.py leather-leggings <folder>, then python -I pants.py <folder> [out folder, default v5.2/m]
#   the side: one seam down the middle instead of three lines. The photos show a seam beside the side on the front and one on the back, and the model adds the line where
#             front and back meet. Both seams go, and their own groove is laid into the middle. In leather-leggings-s.webp (worn) and, as a copy of its own, leather-leggings-a.webp
#             (hanging). The light stored in the model has the two seams as well, v5.2/folds.js evens that out
#   the seat: a soft crease under each cheek, from the middle to the outside, and a fainter one below. Only in the worn leather
# The sheet: light is the brightness (YCbCr), blue and red say which way the leather leans. 2.4 pixels are 1 mm, the four pieces stand next to each other, waist down
import sys,os,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,gaussian_filter1d,median_filter
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..');SRC=sys.argv[1] if len(sys.argv)>1 else '';out=sys.argv[2] if len(sys.argv)>2 else R+'/v5.2/m'
PX=2.4;TOP=21.5;U=6.284                      # pixels per mm, where the hem lies, units of the pattern per mm
FRONT,BACK=(7.5,1028.5),(486.5,1507.5)       # x of the middle of the side, left and right leg
W=np.array([.299,.587,.114]);step=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def split(f):q=np.asarray(Image.open(f).convert('RGB')).astype(np.float32)/255;y=q@W;return y,(q[...,2]-y)/1.772*7.5,(q[...,0]-y)/1.402*7.5
def save(f,y,kx,ky,q=92,lean=1): # lean: stored that much stronger, v5.2/folds.js takes it back. webp keeps colour coarsely, in squares of 16 dots, and the shine shows them
    kx=kx*lean;ky=ky*lean;b=kx*1.772/7.5+y;r=ky*1.402/7.5+y;g=(y-.299*r-.114*b)/.587;Image.fromarray(np.uint8(np.clip(np.dstack([r,g,b])*255+.5,0,255))).save(f,quality=q,method=6);print(os.path.basename(f),os.path.getsize(f)//1024,'KB')
def side(y,kx,ky): # the lean of the photo's edge goes, over 16 mm, and both halves get the same light where they meet
    h,w=y.shape;mean=[]
    for x0 in FRONT+BACK:a=int(round(x0));mean.append(gaussian_filter1d(y[:,a+2:a+14].mean(1),40))
    for n in(0,1):
        m=(mean[n]+mean[n+2])/2
        for x0,own in((FRONT[n],mean[n]),(BACK[n],mean[n+2])):
            a=int(round(x0));e=a+int(16*PX);d=(np.arange(a-5,e)-x0)/PX;d=np.where(d<0,0,d);t=1-step(5,16,d);s=slice(max(0,a-5),e);d0=max(0,5-a);t=t[d0:]
            for k in(kx,ky):
                p=k[:,s];p[:,:max(1,5-d0)]=p[:,max(1,5-d0)][:,None];p-=gaussian_filter(p,(50,.8))*t
            y[:,s]+=(m-own)[:,None]*t
    return y,kx,ky
RUN=(((7,29.0),(51,28.8),(112,28.5),(160,28.3),(230,28.3),(282,29.3),(339,30.2),(391,31.2),(453,32.5),(505,33.9),(562,35.3),(618,36.8),(671,38.2),(719,37.9),(775,37.4),(828,36.9),(889,36.3),(941,35.3),(993,35.2)),
     ((0,18.2),(60,17.8),(164,17.8),(225,18.0),(278,18.3),(339,18.8),(396,19.3),(452,19.7),(505,20.4),(557,21.0),(618,21.8),(671,22.4),(990,22.4)))   # the two seams of the photo, front and back: mm above the hem, mm from the middle of the side
WAVE=((234,0),(252,-.6),(258,-.8),(264,-.3),(270,.4),(279,.7),(288,.6),(306,-.1),(354,-.5),(366,-.2),(375,.7),(396,.1),(462,0),(474,.5),(480,.9),(486,.7),(492,-.2),(498,-1.2),(504,-1.),(510,.2),(516,1.2),(522,1.),(528,-.1),(534,-1.2),(540,-1.),(552,.1),(600,.6),(606,.5),(612,0),(630,-.9),(636,-1.2),(642,-.9),(648,.2),(654,1.6),(660,1.5),(666,.6),(678,-.4),(696,0))   # worn, front and back don't meet in a straight line: mm above the hem, mm too far to the front. The same on both legs, for her and him. The seam is laid beside it by as much, then it runs straight
def seam(y,kx,ky,clean): # clean: the worn sheet. There everything from the middle of the side to 11 mm behind the old seam becomes quiet leather: the shine makes a line out of the smallest step in light or lean
    h,w=y.shape;R=13;d=np.arange(-R-6,R+7);ys=np.arange(h);t=1-step(R-4,R+3,np.abs(d));far=R+8;hem=(ys-TOP)/PX;tall=(step(20,28,hem)*(1-step(972,986,hem)))[:,None]
    for X0,run,way in((FRONT,RUN[0],-1),(BACK,RUN[1],1)):
        m,o=zip(*run);mid=way*PX*np.interp(hem,*zip(*WAVE))*clean
        for x0 in X0:
            c=x0+PX*np.interp((ys-TOP)/PX,m,o);L=gaussian_filter1d(y,5,axis=0);k=np.arange(-5,6);c=gaussian_filter1d(median_filter(np.rint(c).astype(int)+k[np.argmin(L[ys[:,None],np.rint(c).astype(int)[:,None]+k],1)],91).astype(float),10)   # the darkest pixel near by is the groove
            at=np.rint(c).astype(int)[:,None];a=int(round(x0))
            for q,light in((y,1),(kx,0),(ky,0)):
                v=q[ys[:,None],at+d].copy();l=q[ys[:,None],at-R-np.arange(1,6)].mean(1);r=q[ys[:,None],at+R+np.arange(1,6)].mean(1);l,r=(gaussian_filter1d(z,4) for z in(l,r))
                p=q[ys[:,None],at+d+2*far-4];grain=p-gaussian_filter(p,(3,7));u=np.clip((d+R)/(2*R),0,1)[None];n=l[:,None]*(1-u)+r[:,None]*u+grain;new=v+(n-v)*t;q[ys[:,None],at+d]=new
                half=gaussian_filter((v-new)[:,d>=0]*(1-step(6,14,d[d>=0])),(1.5,0))
                if clean: # its own leather from further in, 37 mm of it back and forth, at the brightness it has there and with a third of its clouds (the shine makes specks out of them). Never from the gathers at the waist or the hem
                    b=int(c.max()-a)+40;e=np.arange(b);u=(b-1-e)%180;u=a+b+np.minimum(u,179-u);z=np.clip(ys,80,2290);z=np.clip(2*z-ys,80,2290);p=q[z][:,u];lev=gaussian_filter1d(np.median(q[z,a+b:a+b+90],1),150)[:,None] if light else 0.;g=(1-step(-14,0,e[None]-(c[:,None]-a+40)))*tall;q[:,a:a+b]+=(lev+.35*(p-gaussian_filter(p,18))-q[:,a:a+b])*g
                else: # hanging, the creases of the photo run on. What is left of the old seam in them gets soft
                    e=np.arange(-40,41);z=q[ys[:,None],np.maximum(at+e,0)];q[ys[:,None],np.maximum(at+e,0)]=z+(gaussian_filter(z,(3,10))-z)*(1-step(9,27,np.abs(e)))*tall*.85
                e=np.arange(half.shape[1]+6)-mid[:,None];i=np.minimum(np.abs(e),half.shape[1]-1.001);j=i.astype(int);q[:,a:a+e.shape[1]]+=(half[ys[:,None],j]*(1-i+j)+half[ys[:,None],j+1]*(i-j))*(np.clip(e+.5,-1,1) if q is kx and clean else 1);q[:,max(0,a-6):a]=q[:,a:a+1]
    return y,kx,ky
def crease(y,kx,ky,x0,seed): # height in mm along the cloth -> how far the leather leans, and the shadow in the groove
    r=np.random.default_rng(seed);xs=np.arange(int(x0+16*PX),int(x0+225*PX));X=(xs-x0)/PX;ya=int(TOP+690*PX);ys=np.arange(ya,int(TOP+860*PX));Y=(ys-TOP)/PX;H=np.zeros((len(ys),len(xs)),np.float32);A=np.zeros_like(H)
    wob=lambda s,a:gaussian_filter1d(r.standard_normal(len(xs)+400),s*PX)[200:-200]*a*np.sqrt(2*np.sqrt(np.pi)*s*PX)
    #        points along the crease, mm from the middle of the side and from the hem        deep  half width  fades outside    fades inside
    for P,deep,wide,o0,o1,i0,i1 in(([(30,812),(75,793),(120,780),(165,777),(205,792)],2.3,5.2,26,165,190,214),([(110,756),(150,753),(180,759),(205,772)],1.1,4.2,112,176,184,206),([(30,790),(60,782),(100,776)],.8,5.0,28,58,66,104),([(95,812),(130,801),(170,799)],.6,5.5,96,130,140,172)):
        P=np.array(P,float);c=np.poly1d(np.polyfit(P[:,0],P[:,1],2 if len(P)<5 else 3))(X)+wob(9,.9);f=step(o0,o1,X)*(1-step(i0,i1,X));f*=np.clip(1+wob(11,.28),.35,1.5);d=Y[:,None]-c[None];g=wide*(1+.18*wob(14,1))[None]
        H+=deep*f*(-np.exp(-(d/g)**2)+.55*np.exp(-((d-2.4*g)/(1.9*g))**2)+.30*np.exp(-((d+2.3*g)/(1.7*g))**2));A+=deep*f*np.exp(-(d/(1.15*g))**2)
    s=np.ix_(ys,xs);kx[s]-=np.gradient(H,axis=1)*PX;ky[s]-=np.gradient(H,axis=0)*PX;y[s]-=.030*A
    return y,kx,ky
if __name__=='__main__':
    src=SRC+'/leather-leggings-s.webp'
    if not SRC or os.path.realpath(SRC)==os.path.realpath(out):sys.exit('give the folder smooth.py wrote to. Never the finished sheet: it would get the seam and the crease twice')
    q=seam(*side(*split(src)),True)
    for n,x0 in enumerate(BACK):q=crease(*q,x0,5+n)
    save(out+'/leather-leggings-s.webp',*q,95,2);save(out+'/leather-leggings-a.webp',*seam(*side(*split(R+'/m/leather-leggings-a.webp')),False))
