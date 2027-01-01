# eyepaint.py            : after paint.py, on face_base.png: lid surface clean, inner eye corner pink, plus the measured correction eyeK.npy
# eyepaint.py add <png>  : measures photo / picture round the eyes (picture made with the present eyeK) and adds it to eyeK.npy, both eyes averaged
import sys,os,json,numpy as np;from PIL import Image;from scipy import ndimage as nd;from skimage.draw import polygon
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';M=S+'lane/meta/';z=np.load(M+'uvmap.npz');p,hit=z['pos'].astype(float),z['hit'];N=hit.shape[0];r=np.load(M+'reg.npz');c=json.load(open(S+'site/head.json'))['cams']['front'];Q,jj,PP=map(np.array,(c['Q'],c['j'],c['P']))
q=((p-r['o'])@r['R']/float(r['k'])-jj)@Q.T+PP;X=c['c'][0]+c['f']*q[:,0]/q[:,2];Y=c['c'][1]+c['f']*q[:,1]/q[:,2];MID=427.25;H,W=1152,864
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);srgb=lambda o:np.where(o<=.0031308,o*12.92,1.055*np.maximum(o,1e-9)**(1/2.4)-.055)
def poly(pts,s=1.0):m=np.zeros((H,W));a=np.array(pts,float);rr,cc=polygon(a[:,1],a[:,0],(H,W));m[rr,cc]=1;return nd.gaussian_filter(m,s)
def both(R,L):return np.maximum(poly(R),poly(L))
crR=[(277,489),(281,482),(290,472),(300,465),(310,461.5),(320,459.5),(330,459.5),(340,460),(350,463),(360,471),(370,484),(374,492)];upR=[(366,493),(360,489),(350,484),(340,480),(330,478.5),(320,479),(310,482),(300,487),(290,494),(283,496)]
crL=[(478,494),(484,483),(494,471),(504,463),(514,460),(524,459.5),(534,460),(544,461),(554,465),(564,471),(574,481),(578,489)];upL=[(570,497),(564,492),(554,486),(544,482),(534,479.5),(524,478.5),(514,479.5),(504,483),(494,489),(486,493)]
loR=[(292,500),(300,506),(310,508),(320,508),(330,507),(340,505),(350,502.5),(361,501)];loL=[(494,502),(504,503),(514,505),(524,507),(534,508),(544,508.5),(554,508),(563,503)]
lid=both(crR+upR,crL+upL);ball=both([(290,499)]+[(x,y) for x,y in upR[::-1] if x>=290]+loR[::-1],[(565,499)]+[(x,y) for x,y in upL if x<=566]+loL)
at=lambda I:nd.map_coordinates(I,[Y,X],order=1,mode='nearest');near=(abs(X-MID)<178)&(Y>425)&(Y<628)
if len(sys.argv)>1:
    im=lambda f:np.asarray(Image.open(f).convert('RGB').resize((W,H),3)).astype(float)/255;x_=np.linspace(0,4,20000);y_=(x_+.0045)*(1.2236*(x_+.0045)+.0298)/((x_+.0045)*(1.1879*(x_+.0045)+.0492)+.0999);unf=lambda a:np.interp(np.clip(a,0,.985),y_,x_)
    A,B=im(S+'ref/front.jpg'),im(sys.argv[2]);yy,xx=np.mgrid[:H,:W];below=nd.gaussian_filter(((ball<.3)&(yy>495)&(yy<532)&((abs(xx-330)<62)|(abs(xx-524.5)<62)))*1.,1.5)[...,None];cl=lambda I:np.stack([nd.grey_closing(I[...,k],size=(5,7)) for k in range(3)],-1);A,B=[I*(1-below)+cl(I)*below for I in(A,B)];la,lb=[I@[.2126,.7152,.0722] for I in(A,B)];ok=(la>.13)&(lb>.13)&(ball<.35);ok=nd.binary_erosion(ok)*1.
    g=lambda I:np.stack([nd.gaussian_filter(unf(lin(I[...,k]))*ok,2.6) for k in range(3)],-1);w=nd.gaussian_filter(ok,2.6);K=np.log((g(A)+.002*w[...,None]+1e-6)/(g(B)+.002*w[...,None]+1e-6));K[w<.12]=0
    zone=np.maximum.reduce([np.clip((1.3-((xx-x0)/66)**2-((yy-492)/42)**2)*2.2,0,1) for x0 in(330,524.5)]+[np.clip((1.25-((xx-MID)/62)**4-((yy-545)/72)**4)*2.2,0,1)])*np.clip((yy-456)/8,0,1);mirror=lambda I:np.stack([nd.map_coordinates(I[...,k],[yy,2*MID-xx],order=1,mode='nearest') for k in range(3)],-1);wm=nd.map_coordinates(w,[yy,2*MID-xx],order=1,mode='nearest')
    d=K[(zone>.5)&(w>.4)];print('photo/ours in the zone: log rgb mean',d.mean(0).round(3),'rms',np.sqrt((d**2).mean()).round(3));K=(K*w[...,None]+mirror(K)*wm[...,None])/np.maximum(w+wm,.1)[...,None];K=np.where((abs(xx-MID)<62)[...,None]&(yy>505)[...,None],K.clip(-.3,.2),K);K=np.clip(K,-.6,.9);top=np.quantile(K[lid>.7].mean(1),.92);print('lid cap',round(float(top),2));K=np.where((lid>.3)[...,None],np.minimum(K,top+.05),np.clip(K,-.45,.35));K=np.stack([nd.gaussian_filter(K[...,k]*zone,1.2) for k in range(3)],-1)
    old=np.load(M+'eyeK.npy') if os.path.exists(M+'eyeK.npy') else 0;np.save(M+'eyeK.npy',(old+.85*K).astype('f4'));sys.exit()
im=np.asarray(Image.open(M+'face_base.png').convert('RGB')).astype(float)/255;C=np.log(lin(im[hit])+.002);i=np.nonzero(near)[0]
# lid surface: wide blur in the picture plane, only from lid texels that are not lash prints
wl=at(lid)[i];xi,yi=X[i].clip(0,W-1).astype(int),Y[i].clip(0,H-1).astype(int);med=np.median(C[i][wl>.8].mean(1));use=(wl>.6)&(C[i].mean(1)>med-.06)&(C[i].mean(1)<med+.25);acc=np.zeros((H,W,3));n_=np.zeros((H,W));np.add.at(acc,(yi[use],xi[use]),C[i][use]);np.add.at(n_,(yi[use],xi[use]),1);acc/=np.maximum(n_,1)[...,None];n_=(n_>0)*1.
sm=np.stack([nd.gaussian_filter(acc[...,k]*n_,7) for k in range(3)],-1)/np.maximum(nd.gaussian_filter(n_,7),1e-3)[...,None];v=np.stack([at(sm[...,k])[i] for k in range(3)],1);C[i]=C[i]*(1-wl[:,None])+wl[:,None]*(v+.25*(C[i]-v).clip(-.12,.12))
# inner corner: white goes on, then pink and wet
for pts,x0,sg in(([(358,485),(364,488),(371,493),(377,499),(370,502),(358,503)],360,1),([(497,485),(490,488),(483,493),(477,499),(484,502.5),(497,503)],494.5,-1)):
    w_=at(poly(pts,.8))[i];t=np.clip(sg*(X[i]-x0)/12,0,1)[:,None];col=np.log(lin(np.array([176,150,140])/255)+.002)*(1-t)+np.log(lin(np.array([138,80,66])/255)+.002)*t;C[i]=C[i]*(1-w_[:,None])+col*w_[:,None]
# fine lines and pores of the photo on lid and lower lid (no lashes, no highlights), and the light wet rim of the lower lid
ph=np.log(lin(np.asarray(Image.open(S+'ref/front.jpg').convert('RGB')).astype(float)/255)+.004);yy,xx=np.mgrid[:H,:W];hp=ph-np.stack([nd.gaussian_filter(ph[...,k],2.4) for k in range(3)],-1);hp=np.repeat(hp.mean(-1)[...,None],3,-1).clip(-.10,.10)
und=np.maximum(*[np.clip((1.15-((xx-x0)/50)**2-((yy-520)/15)**2)*3,0,1) for x0 in(322,533)])*(ball<.2);lz=np.clip(lid*1.2-.2,0,1)*(yy<476);D=hp*(und*.8+lz*1.8)[...,None];C[i]+=np.stack([at(D[...,k])[i] for k in range(3)],1)
rim=np.zeros((H,W))
for lo in(loR,loL):
    a=np.array(lo,float);xs=np.arange(a[0,0]+4,a[-1,0]-2,.25);ys=np.interp(xs,a[:,0],a[:,1])+1.3;rim[ys.round().astype(int),xs.round().astype(int)]=1
rim=np.clip(nd.gaussian_filter(rim,(.8,.8))*1.9,0,1);C[i]+=at(rim)[i][:,None]*np.array([.30,.34,.36])
if os.path.exists(M+'eyeK.npy'):K=np.load(M+'eyeK.npy');C[i]+=np.stack([at(K[...,k])[i] for k in range(3)],1)
im[hit]=srgb(np.clip(np.exp(C)-.002,0,1));h=nd.binary_erosion(hit);d=nd.distance_transform_edt(~h,return_distances=False,return_indices=True);im=im[d[0],d[1]];Image.fromarray((im*255+.5).clip(0,255).astype('u1')).save(M+'face_base.png');print('eyes painted')
