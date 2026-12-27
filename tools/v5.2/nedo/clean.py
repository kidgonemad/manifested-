# the crease sheet without its painted folds: seams, hem lines and grain stay, everything wider than a few millimetres goes to neutral
import sys,gzip,json,struct,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G,binary_dilation,distance_transform_edt as DT
from scipy.spatial import cKDTree
src,binf,npz,out=sys.argv[1:5]
A=np.asarray(Image.open(src).convert('YCbCr')).astype(np.float32);H,Wd=A.shape[:2];print(A.reshape(-1,3).mean(0),A.reshape(-1,3).std(0))
M=np.load(npz);at=M['at'];p=M['p'];f=M['f']
uv=at*[Wd,H];ins=np.zeros((H,Wd),bool)
from PIL import ImageDraw
im=Image.new('1',(Wd,H));d=ImageDraw.Draw(im)
for t in uv[f]:
    if np.ptp(t,0).max()<40:d.polygon([tuple(q) for q in t],fill=1)
ins=np.asarray(im)
# where the stitching runs: the thread mesh, carried over to the sheet
b=gzip.open(binf).read();hl=struct.unpack('<I',b[:4])[0];Hd=json.loads(b[4:4+hl]);B=4+hl;lo,hi=np.array(Hd['lo']),np.array(Hd['hi']);q=[x for x in Hd['parts'] if x['name']=='thread'][0];n=q['n']
T=np.cumsum(np.frombuffer(b,'<i2',n*3,B+q['p']).reshape(3,n).astype(int),1).T.astype(np.uint16)/65535*(hi-lo)+lo
s=np.zeros((H,Wd),bool);u=uv[np.unique(cKDTree(p).query(T,k=3)[1])].astype(int);s[np.clip(u[:,1],0,H-1),np.clip(u[:,0],0,Wd-1)]=1
q=Wd/820. # sewn lines without visible thread: shoulder yokes and the two lines on each sleeve
im=Image.new('1',(Wd,H));d=ImageDraw.Draw(im)
for a,b,c,e in((45,365,148,393),(318,393,428,365),(42,828,162,873),(311,873,430,828),(572,46,572,182),(718,46,718,182),(572,500,572,636),(717,500,717,636)):d.line([a*q,b*q,c*q,e*q],fill=1,width=3)
s|=np.asarray(im);dist=DT(~s);keep=np.clip(1-(dist-10)/14,0,1)
def nblur(a,sg):w=ins.astype(np.float32);return G(a*w,sg)/np.maximum(G(w,sg),1e-3)
o=A.copy();neu=[0.3*0,0,0]
for c in range(3):
    base=np.median(A[...,c][ins]) if c==0 else 128.
    hp=A[...,c]-nblur(A[...,c],float(sys.argv[5]));sd=A[...,c]-nblur(A[...,c],22)
    ls=np.sqrt(nblur(hp**2,14));hp=np.clip(hp/np.maximum(ls,.8)*float(sys.argv[6]),-3*float(sys.argv[6]),3*float(sys.argv[6]))*(c==0);v=base+hp*(1-keep)+sd*keep;o[...,c]=np.where(ins,v,base)
idx=DT(~ins,return_distances=False,return_indices=True);near=DT(~ins)<24
for c in range(3):o[...,c]=np.where(near&~ins,o[...,c][idx[0],idx[1]],o[...,c])
Image.fromarray(np.clip(o,0,255).round().astype(np.uint8),'YCbCr').convert('RGB').save(out,quality=88,method=6)
