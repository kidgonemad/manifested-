# eyem.py <png> ... : both eyes measured the same way in the photo and in each picture, 864 x 1152 pixels (x4 for the edges)
import sys,numpy as np;from PIL import Image;from skimage.color import rgb2lab;from scipy import ndimage as nd
S='/tmp/claude-0/s/561182722596/scratchpad/v7/'
def load(p):return rgb2lab(np.asarray(Image.open(p).convert('RGB').resize((864,1152),3)).astype(float)/255)
def pupil(L,x0,y0):          # centre of the iris: best dark disc against its ring, radius free
    l=nd.gaussian_filter(L[...,0],.6);yy,xx=np.mgrid[-22:23,-26:27];best=None;P=l[y0-22:y0+23,x0-26:x0+27]
    for r in np.arange(11,18.1,.5):
        for cx in np.arange(-8,8.1,.5):
            for cy in np.arange(-6,6.1,.5):
                d=np.hypot(xx-cx,yy-cy);side=abs(yy-cy)<.45*r;i=(d<r-.7)&(d>r-3.2)&side;o=(d>r+.7)&(d<r+3.2)&side;s=P[o].mean()-P[i].mean()
                if best is None or s>best[0]:best=(s,r,x0+cx,y0+cy)
    return best
def eye(L,x0,y0):
    s,r,cx,cy=pupil(L,x0,y0);f=lambda x,y,k=0:nd.map_coordinates(L[...,k],[np.atleast_1d(y),np.atleast_1d(x)],order=1);o=dict(cx=cx,cy=cy,r=r)
    # lids in the column of the centre: strongest dark->light / light->dark steps
    ys=np.arange(cy-30,cy+30,.25);c=nd.gaussian_filter1d(np.mean([f(np.full(len(ys),cx+q),ys) for q in(-3,-1.5,0,1.5,3)],0),3);a=nd.gaussian_filter1d(np.mean([f(np.full(len(ys),cx+q),ys,1) for q in(-3,0,3)],0),3)
    g=np.gradient(c,.25);low=(ys>cy+5)&(ys<cy+22);up=(ys<cy-4)&(ys>cy-26);o['low']=ys[low][np.argmax(g[low])]-cy;o['up']=cy-ys[up][np.argmin(g[up])]
    yy,xx=np.mgrid[:1152,:864];d=np.hypot(xx-cx,yy-cy);l=L[...,0]
    for n,sg in(('wL',-1),('wR',1)):m=(d>r+3)&(d<r+10)&(sg*(xx-cx)>0)&(yy>cy-3)&(yy<cy+5);q=np.argsort(l[m])[-max(6,m.sum()//2):];o[n]=L[m][q].mean(0)
    o['pupil']=L[(d<3.2)&(yy>cy-1)].mean(0);
    for n,(p,q) in dict(inner=(6.5,9),middle=(9,11.5),outer=(11.5,14)).items():m=(d>p)&(d<q)&(yy>cy-3);o[n]=L[m].mean(0)
    # radial profile of the iris, lower half, round the true centre (circle through the lower edge, radius 19)
    y9=cy+o['low']-19;o['yc']=487.;d2=np.hypot(xx-cx,yy-487.);low_=(yy>488)&(yy<505)
    o['prof']=[L[(d2>q-1)&(d2<=q+1)&low_].mean(0) for q in(2,5,7,9,11,13,15,17,19)]
    m=(abs(xx-cx)<18)&(yy>cy+o['low']+4)&(yy<cy+o['low']+12);o['under']=L[m].mean(0);m=(abs(xx-cx)<18)&(yy<cy-o['up']-4)&(yy>cy-o['up']-10);o['lid']=L[m].mean(0)
    m=(d<9)&(yy<cy+2);k=np.argmax(np.where(m,l,-9));o['spot']=(k%864-cx,k//864-cy,l.flat[k]);o['edge']=l[(abs(xx-cx)<14)&(yy>cy-o['up']-2.5)&(yy<cy-o['up']+2)].mean();return o
R=[('photo',load(S+'ref/front.jpg'))]+[(p.split('/')[-1][:-4],load(p)) for p in sys.argv[1:]]
for side,(x,y) in dict(his_right=(331,492),his_left=(523,492)).items():
    E=[eye(L,x,y) for _,L in R];print('--',side,'  ',[n for n,_ in R])
    for k in('cx','cy','r','up','low'):print(k.ljust(7),*['%7.1f'%e[k] for e in E])
    print('opening',*['%7.1f'%(e['up']+e['low']) for e in E]);print('edge L ',*['%7.1f'%e['edge'] for e in E]);print('spot   ',*['  %+.1f %+.1f L%.0f'%e['spot'] for e in E])
    for n_,q in enumerate((2,5,7,9,11,13,15,17,19)):print('iris r%2d'%q,*['  %4.1f %+5.1f %+5.1f'%tuple(e['prof'][n_]) for e in E])
    for k in('wL','wR','under','lid'):print(k.ljust(7),*['  %4.1f %+5.1f %+5.1f'%tuple(e[k]) for e in E])
