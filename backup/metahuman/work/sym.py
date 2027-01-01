# f10map without its baked light: broad gradients in log space mirrored left/right and averaged
import sys,numpy as np;from PIL import Image;from scipy import ndimage as nd
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';M=S+'lane/meta/'
a=np.asarray(Image.open(sys.argv[1] if len(sys.argv)>1 else S+'lane/skin/out/f10map.png').convert('RGB')).astype(np.float32)/255;l=np.log(np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)+.002)
# mirror axis: best x shift
g=nd.zoom(l.mean(-1),.25,order=1);best=min(((np.abs(g[40:300]-np.roll(g[:,::-1],k,1)[40:300]).mean(),k) for k in range(-12,13)));print('axis shift',best);k=best[1]*4
dark=nd.binary_dilation(l.mean(-1)<np.log(.035),iterations=10)            # brows, beard, lips and hair don't count in the gradients
w=(~dark).astype(np.float32);G=lambda x,s:nd.zoom(nd.gaussian_filter(nd.zoom(x,.125,order=1),s/8),8,order=1)
low=np.stack([G(l[...,c]*w,45)/np.maximum(G(w,45),1e-3) for c in range(3)],-1);m=np.roll(low[:,::-1],k,1);d=(m-low)/2
f=np.clip(G(w,45)*3,0,1)[...,None]*np.clip(np.roll(G(w,45)[:,::-1],k,1)*3,0,1)[...,None];out=np.exp(l+d*f)-.002;out=np.clip(out,0,1);s=np.where(out<=.0031308,out*12.92,1.055*out**(1/2.4)-.055)
im=Image.fromarray((s*255+.5).clip(0,255).astype('u1'));im.save(sys.argv[2] if len(sys.argv)>2 else M+'map0.png');im.resize((640,640)).save(M+'map0_s.jpg')
from skimage.color import rgb2lab
q=rgb2lab(np.asarray(im.resize((640,640),3)));p=lambda x,y,r=12:q[y-r:y+r,x-r:x+r].mean((0,1)).round(1);print('fore',p(275,165),p(365,165),'cheek',p(245,290),p(395,290))
