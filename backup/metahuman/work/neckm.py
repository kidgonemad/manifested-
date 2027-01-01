# neckm.py <png|photo> ... : skin edge and silhouette (skin or shirt against the background) row by row, 864 x 1152 pixels
import sys,numpy as np;from PIL import Image;from skimage.color import rgb2lab;from scipy import ndimage as nd
S='/tmp/claude-0/s/561182722596/scratchpad/v7/'
def edges(p):
    L=rgb2lab(np.asarray(Image.open(S+'ref/front.jpg' if p=='photo' else p).convert('RGB').resize((864,1152),3)).astype(float)/255);L=nd.gaussian_filter(L,(.7,.7,0));bg0=np.median(L[60:200,20:80].reshape(-1,3),0);out={}
    for y in range(764,925,12):
        r=L[y];sk=(np.hypot(r[:,1],r[:,2])>11)&(r[:,0]>22);bg=nd.gaussian_filter1d(L[y-1:y+2].mean(0),1,axis=0);b=np.median(np.r_[bg[4:30],bg[-30:-4]],0) if y<840 else None
        x=434;l=x
        while l>60 and sk[max(0,l-3):l+1].any():l-=1
        q=434
        while q<800 and sk[q:q+4].any():q+=1
        g=np.abs(np.gradient(bg[:,0]));out[y]=(l,q)
    return out,L
R=[edges(p) for p in sys.argv[1:]];print('   y ',*[f'{p.split("/")[-1][:14]:>16s}' for p in sys.argv[1:]])
for y in R[0][0]:print(y,*['   %3d %3d = %3d'%(*r[0][y],r[0][y][1]-r[0][y][0]) for r in R])
