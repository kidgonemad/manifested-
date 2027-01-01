# neckside.py <name> : outline of the shape (red) on the side photos v0, v4 -> neckside.jpg ; numbers: throat and nape line in mm against the photo's edge
from necksil import *;from PIL import Image,ImageDraw;from scipy import ndimage as nd
b=np.fromfile(M+sys.argv[1]+'_pos.bin','<f4').reshape(-1,3).astype(float);T=np.fromfile(M+'body2_tri.bin','<u4').astype(int);T=np.fromfile(M+'fig_base.bin','<u4').astype(int)[T].reshape(-1,3);k,R,o=frame();cams=json.load(open(S+'site/head.json'))['cams'];out=[]
for v in('v0','v4'):
    im=Image.open(S+f'ref/{v}.png').convert('RGB');c=cams[v];Q,j,P=map(np.array,(c['Q'],c['j'],c['P']));q=((b-o)@R/k-j)@Q.T+P;f=c['f']*im.size[0]/c['size'][0];x=c['c'][0]*im.size[0]/c['size'][0]+f*q[:,0]/q[:,2];y=c['c'][1]*im.size[0]/c['size'][0]+f*q[:,1]/q[:,2]
    t=T[(b[T,1]>1.50).all(1)&(abs(b[T,0])<.2).all(1)];m=Image.new('L',im.size,0);d=ImageDraw.Draw(m)
    for q3 in t:d.polygon([(x[i],y[i]) for i in q3],fill=255)
    a=np.asarray(m)>0;edge=a&~nd.binary_erosion(a,iterations=3);A=np.asarray(im).copy();A[edge]=(255,30,30);W,H=im.size;ey=(1.70-0)*0;yy=y[np.argmin(np.linalg.norm(b-np.array([0,1.68,0]),axis=1))];y0=int(max(0,yy-650));out.append(Image.fromarray(A).crop((0,y0,W,min(H,y0+1150))).resize((560,int(560*min(1150,H-y0)/W))));print(v,im.size,'crop y0',y0,'mm per px %.2f'%(q[:,2].mean()/f*1000))
h=max(i.size[1] for i in out);s=Image.new('RGB',(1130,h));s.paste(out[0],(0,0));s.paste(out[1],(570,0));s.save(M+'neckside.jpg',quality=88)
