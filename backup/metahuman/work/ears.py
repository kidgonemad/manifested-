# ears.py <in> <out>: the ears carry the photo's shade in the map; the light makes it again. Pull them to the cheek tone, keep a third of the relief
import sys,numpy as np;from PIL import Image;from scipy import ndimage as nd
M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/';a=np.asarray(Image.open(M+sys.argv[1]).convert('RGB')).astype(np.float32)/255;l=np.log(np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)+.002);n=a.shape[0];k=n/640
yy,xx=np.mgrid[:n,:n]/k;c=np.median(l[int(270*k):int(300*k),int(235*k):int(255*k)].reshape(-1,3),0)*.5+np.median(l[int(270*k):int(300*k),int(385*k):int(405*k)].reshape(-1,3),0)*.5-np.array([.10,.16,.18])
w=sum((((xx-x0)/40)**2+((yy-252)/66)**2<1) for x0 in(135,505)).astype(np.float32);w=nd.gaussian_filter(w,6*k/3.2)[...,None];hair=l.mean(-1)<np.log(.02)
o=np.exp(l*(1-w)+w*(c+(l-c)*.32))-.002;o=np.where(o<=.0031308,o*12.92,1.055*np.clip(o,0,1)**(1/2.4)-.055);im=Image.fromarray((o*255+.5).clip(0,255).astype('u1'));im.save(M+sys.argv[2]);im.crop((int(60*k),int(160*k),int(220*k),int(340*k))).resize((320,360)).save(M+'ear.jpg')
