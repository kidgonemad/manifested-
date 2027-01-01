"""How clearly the jaw stands out from the neck: brightness (Lab L) just inside and just outside the photo's jaw outline, photo and ours. python jawedge.py <picture>..."""
import sys,numpy as np;from PIL import Image;from scipy import ndimage as nd
V='/tmp/claude-0/s/561182722596/scratchpad/v7/';k=191/197;W,H=1000,1250
A=np.asarray(Image.open(V+'ref/front.jpg').convert('RGB').transform((W,H),Image.AFFINE,(1/k,0,428.5-501.5/k,0,1/k,491-538/k),Image.BICUBIC)).astype(float)
F=nd.binary_fill_holes(np.load(V+'lane/skin/face_photo.npy')>.5);F=nd.gaussian_filter(F.astype(float),3)>.5;D=np.where(F,nd.distance_transform_edt(F),-nd.distance_transform_edt(~F))
def L(I):c=(I/255);l=np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)@[.2126,.7152,.0722];return 116*np.cbrt(np.maximum(l,.0089))-16
gy,gx=np.mgrid[:H,:W];zones={'left corner':(gx<395)&(gx>338)&(gy>770),'left to chin':(gx>=395)&(gx<440)&(gy>800),'right corner':(gx>605)&(gx<662)&(gy>770),'right to chin':(gx<=605)&(gx>560)&(gy>800)}
P={'photo':A};P.update({q[:6]:np.asarray(Image.open(V+f'lane/meta/{q}.png').convert('RGB').resize((864,1152),3).transform((W,H),Image.AFFINE,(1/k,0,428.5-501.5/k,0,1/k,491-538/k),Image.BICUBIC)).astype(float) for q in sys.argv[1:]})   # my pictures are in the photo's frame
for n,z in zones.items():
    print(n)
    for q,I in P.items():
        l=L(I);v=[np.median(l[z&(D>a)&(D<=a+4)]) for a in range(-28,28,4)];ins=np.mean(v[8:11]);outs=np.mean(v[3:6]);print('   %-6s'%q,' '.join('%5.1f'%x for x in v),'| step %+.1f'%(ins-outs))
