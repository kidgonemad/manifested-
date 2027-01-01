# width.py <front.png> : face and neck edge in the picture against the photo, row by row, 864 x 1152 pixels, about .3 mm each; + = ours wider
import sys,numpy as np;from PIL import Image;from skimage.color import rgb2lab;from scipy import ndimage as nd
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';f=lambda p:nd.gaussian_filter(rgb2lab(np.asarray(Image.open(p).convert('RGB').resize((864,1152),3))),(1,1,0))
A,B=f(S+'ref/front.jpg'),f(sys.argv[1]);sk=lambda L:((L[...,1]>7)&(L[...,2]>9))|(L[...,0]<30);out=[]
for y in range(600,880,20):
    r=[]
    for L in(A,B):
        s=nd.binary_closing(sk(L)[y],iterations=3);x=434
        while x>150 and s[x-4:x+1].any():x-=1
        z=434
        while z<720 and s[z:z+5].any():z+=1
        r+=[x,z]
    out.append((y,r[0]-r[2],r[3]-r[1]));print('%4d photo %3d %3d  ours %3d %3d   %+3d %+3d'%(y,*r,r[0]-r[2],r[3]-r[1]))
for n_,L in(('photo',A),('ours',B)):
    d=(L[...,0]<30);col=[np.nonzero(d[780:940,x])[0] for x in(380,407,434,461,488)];print(n_,'goatee from/to at x 380..488:',[(780+c.min(),780+c.max()) if len(c) else None for c in col])
