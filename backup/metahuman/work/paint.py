# paint.py <map.png> [out.png]: skin map in his UV -> the program's face tile
import sys,numpy as np;from PIL import Image;from scipy import ndimage as nd
M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/';z=np.load(M+'uvmap.npz');u,far,hit=z['u'],z['far'],z['hit'];N=hit.shape[0]
sk=np.asarray(Image.open(sys.argv[1] if '/' in sys.argv[1] else M+sys.argv[1]).convert('RGB')).astype(np.float32);n=sk.shape[0];b0=sk[8:40,8:40].mean((0,1))
c=np.stack([nd.map_coordinates(sk[...,k],[(1-u[:,1])*n-.5,u[:,0]*n-.5],order=1,mode='nearest') for k in range(3)],1);m=np.clip((far*1000-4)/6,0,1)[:,None];lip=((np.abs(u[:,0]-.5)<.075)&(np.abs((1-u[:,1])-.532)<.028))[:,None];c=np.where(lip,c*(1-.75*np.clip((far*1000-.8)/4,0,1)[:,None]),c*(1-m)+b0*m)
p=z['pos'];inner=(np.abs(p[:,0])<.031)&(p[:,1]>1.516)&(p[:,1]<1.556)&(p[:,2]>.08)&((u[:,0]>.8)|(far>.0012));from scipy.spatial import cKDTree
q=(np.abs(p[:,0])<.034)&(p[:,1]>1.510)&(p[:,1]<1.562)&(p[:,2]>.075)&~inner;d,i_=cKDTree(p[q][::3]).query(p[inner]);k=np.exp(-(d*1000/2.6)**1.3)[:,None];c[inner]=c[q][::3][i_]*(.34+.50*k)*np.array([1,.80,.80])   # inside of the lips: goes on from the lip's own color and gets dark within 2 mm
im=np.zeros((N,N,3),np.float32);im[hit]=c;h=nd.binary_erosion(hit,iterations=1);i=nd.distance_transform_edt(~h,return_distances=False,return_indices=True);im=im[i[0],i[1]]
Image.fromarray((im+.5).clip(0,255).astype('u1')).save(M+(sys.argv[2] if len(sys.argv)>2 else 'face_pad.png'));print('painted')
