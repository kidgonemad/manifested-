# neckdepth.py <name> : throat and nape line, photo against shape, in mm (+ = further forward), rows by height in the body
from necksil import *;from PIL import Image,ImageDraw;from skimage.color import rgb2lab
b=np.fromfile(M+sys.argv[1]+'_pos.bin','<f4').reshape(-1,3).astype(float);T=np.fromfile(M+'body2_tri.bin','<u4').astype(int);T=np.fromfile(M+'fig_base.bin','<u4').astype(int)[T].reshape(-1,3);k,R,o=frame();cams=json.load(open(S+'site/head.json'))['cams']
def depth(show=True):
    res={}
    for v,sg in(('v0',-1),('v4',1)):
        im=Image.open(S+f'ref/{v}.png').convert('RGB');W,H=im.size;c=cams[v];Q,j,P=map(np.array,(c['Q'],c['j'],c['P']));q=((b-o)@R/k-j)@Q.T+P;x=c['c'][0]+c['f']*q[:,0]/q[:,2];y=c['c'][1]+c['f']*q[:,1]/q[:,2]
        L=rgb2lab(np.asarray(im).astype(float)/255);t=T[(b[T,1]>1.50).all(1)&(abs(b[T,0])<.2).all(1)];m=Image.new('L',im.size,0);d=ImageDraw.Draw(m)
        for q3 in t:d.polygon([(x[i],y[i]) for i in q3],fill=255)
        m=np.asarray(m)>0;mm=q[:,2].mean()/c['f']*1000
        for h in range(1170,1300,12):
            r=L[h-2:h+3].mean(0);chroma=np.hypot(r[:,1],r[:,2]);skin=(chroma>12)&(r[:,0]>18);xs=np.nonzero(m[h])[0]
            if not len(xs):continue
            col=np.nonzero(skin)[0]
            if len(col)<30:continue
            f=(col.min(),col.max()) if sg<0 else (col.max(),col.min());g=(xs.min(),xs.max()) if sg<0 else (xs.max(),xs.min())
            hb=np.interp(h,*(lambda s:(y[s],b[s,1]))(np.argsort(np.where(abs(b[:,0])<.02,y,9e9))[:300]));res[(v,h)]=(f,g,mm);
            if show:print(v,h,'throat mine %+.1f'%(sg*(g[0]-f[0])*mm),'nape mine %+.1f'%(sg*(g[1]-f[1])*mm),'depth photo %.0f mine %.0f'%(abs(f[0]-f[1])*mm,abs(g[0]-g[1])*mm),'photo px',f,'mine',g)
    return res
if __name__=='__main__':depth()
