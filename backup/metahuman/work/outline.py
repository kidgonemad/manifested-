# outline.py : edge of the skin in the photo against our head and against his GNM head, row by row (photo pixels, 1 px = about .3 mm)
import sys;sys.argv=['x'];sys.path.insert(0,'/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta')
from reg import *
from PIL import Image;from skimage.color import rgb2lab
from scipy import ndimage as nd
r=np.load(M+'reg.npz');k,R,o=r['k'],r['R'],r['o'];c=j['cams']['front'];Q0,jj,PP=map(np.array,(c['Q'],c['j'],c['P']))
def proj(X):q=(X-jj)@Q0.T+PP;f=c['f'];return np.c_[c['c'][0]+f*q[:,0]/q[:,2],c['c'][1]+f*q[:,1]/q[:,2]]
A=proj(P);X=(F[:24049]-o)@R/k;B=proj(X);L=rgb2lab(np.asarray(Image.open(S+'ref/front.jpg').convert('RGB')));L=nd.gaussian_filter(L,(1,1,0))
skin=(L[...,1]>9)&(L[...,2]>10)&(L[...,0]>30);print('   y  photo L/R      ours L/R       his GNM L/R    ours minus photo (+ = ours wider)')
for y in range(520,860,20):
    s=np.nonzero(skin[y])[0];s=s[(s>150)&(s<720)];run=np.split(s,np.nonzero(np.diff(s)>4)[0]+1);m=[q for q in run if len(q) and q[0]<434<q[-1]] or [max(run,key=len)];pl,pr=m[0][0],m[0][-1]
    f=lambda V,z:V[(abs(V[:,1]-y)<5)&(z>-.03)];b=f(B,X[:,2]);a=f(A,P[:,2]);print('%4d  %4d %4d     %4d %4d      %4d %4d      %+4d %+4d'%(y,pl,pr,b[:,0].min(),b[:,0].max(),a[:,0].min(),a[:,0].max(),pl-b[:,0].min(),b[:,0].max()-pr))
