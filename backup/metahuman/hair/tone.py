"""tone.py <tag...>: colour of the hair, front, photo against mine: Lab of the middle (blurred 2 px) in the photo's hair area where mine is hair too; holes on top = light spots inside the hair"""
import sys,numpy as np;from PIL import Image,ImageFilter;from scipy import ndimage as nd
def lab(i):
    a=np.asarray(i.filter(ImageFilter.GaussianBlur(1.2)),float)/255;a=np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92);x=a@np.array([[.4124,.2126,.0193],[.3576,.7152,.1192],[.1805,.0722,.9505]])/np.array([.9505,1,1.089]);f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116);return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
P=lab(Image.open('mh/e8_next_to_photo.jpg').convert('RGB').crop((0,0,864,1152)));m=np.asarray(Image.open('bench/mask/front_a.png').resize((864,1152)))[...,0]>200;m=nd.binary_erosion(m,iterations=8);yy,xx=np.mgrid[:1152,:864];Z={'front':m&(yy<300)&(abs(xx-430)<170),'sides':m&(yy>300)&(yy<520),'low':m&(yy>520)}
def line(n,A):
    o=[]
    for k,z in Z.items():v=A[z];v=v[v[:,0]<62];o.append(f"{k}: L 5/50/90/98 % {' '.join('%.0f'%x for x in np.percentile(v[:,0],[5,50,90,98]))} a {v[:,1].mean():.1f} b {v[:,2].mean():.1f}")
    top=m&(yy<200);print(n.ljust(6),' | '.join(o),'| light spots on top %.2f %%'%(100*(A[top][:,0]>62).mean()),'low %.2f %%'%(100*(A[Z['low']][:,0]>62).mean()))
line('photo',P)
for t in sys.argv[1:]:line(t,lab(Image.open(f'mh/{t}_front.png').convert('RGB').resize((864,1152),3)))
