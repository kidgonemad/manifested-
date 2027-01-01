# lids.py <in> <out>: takes the printed highlight and lash roots off the upper lids and gives the inner lid area skin color (in the head UV)
import sys,numpy as np;from PIL import Image;from scipy import ndimage as nd
M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/';a=np.asarray(Image.open(M+sys.argv[1]).convert('RGB')).astype(np.float32)/255;l=np.log(np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)+.002);n=a.shape[0];yy,xx=np.mgrid[:n,:n].astype(np.float32)*640/n
el=lambda x,y,p,q:((xx-x)/p)**2+((yy-y)/q)**2;tone=[]
for m in(0,1):
    X=lambda x:640-x if m else x;t=l[(el(X(247),226,7,4)<1)|(el(X(285),219,6,3)<1)];tone.append(np.median(t,0))
tone=np.mean(tone,0);print('lid tone srgb',(np.where(np.exp(tone)<.0031,0,1.055*np.exp(tone)**(1/2.4)-.055)*255).round())
top=tone+np.array([-.10,-.13,-.12]);w=np.zeros((n,n),np.float32);v=w.copy()
for m in(0,1):
    X=lambda x:640-x if m else x;w=np.maximum(w,np.clip((1.2-el(X(275),228,24,10))*3,0,1));v=np.maximum(v,np.clip((1.1-el(X(273),242,19,13))*3,0,1))
w,v=[nd.gaussian_filter(k,5)[...,None] for k in(w,v)]
hi=l-np.maximum(l-top,0)*.85                                  # highlight: only what is brighter than the lid itself
lash=nd.gaussian_filter(l,(7,7,0));hi=np.maximum(hi,np.minimum(lash,top)-.06)          # single lash roots out
o=l*(1-w)+w*hi;o=o*(1-.45*v)+.45*v*(tone+np.array([-.30,-.42,-.42]))      # inner lid: halfway to skin, in shade
bag=np.zeros((n,n),np.float32)
for m in(0,1):
    X=lambda x:640-x if m else x;bag=np.maximum(bag,np.clip((1.3-np.minimum(el(X(266),257,27,8),el(X(247),247,11,9)))*2,0,1))
bag=nd.gaussian_filter(bag,8)[...,None];lo=nd.gaussian_filter(o,(14,14,0));goal=tone+np.array([-.02,-.10,-.10]);o=o+bag*.75*np.maximum(goal-lo,0)      # lower lid: the light makes its shade, the color must not
o=np.clip(np.exp(o)-.002,0,1);o=np.where(o<=.0031308,o*12.92,1.055*o**(1/2.4)-.055);Image.fromarray((o*255+.5).astype('u1')).save(M+sys.argv[2])
