# necksil.py <name> : outline of neck and jaw of the shape against the photo's silhouette, with the vertex that makes it
import sys,json,numpy as np;M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/';S='/tmp/claude-0/s/561182722596/scratchpad/v7/'
PH={700:(229,631),720:(234,627),740:(244,619),750:(249,614),760:(253,609),775:(252,609),790:(252,609),805:(253,610),820:(253,610),835:(253,610.5),845:(253,612.5),852:(252.5,615),858:(251,621),864:(244,630),869:(234,640)}
c=json.load(open(S+'site/head.json'))['cams']['front'];Q,j,P=map(np.array,(c['Q'],c['j'],c['P']))
def frame():r=np.load(M+'reg_body.npz');return float(r['k']),r['R'],r['o']
def outline(b,tri,rows=PH):
    k,R,o=frame();q=((b-o)@R/k-j)@Q.T+P;x=c['c'][0]+c['f']*q[:,0]/q[:,2];y=c['c'][1]+c['f']*q[:,1]/q[:,2];e=np.r_[tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]];keep=(abs(b[e[:,0],0])<.2)&(b[e[:,0],1]>1.56)&(b[e[:,0],1]<1.80);e=e[keep];out={}
    for h in rows:
        a=(y[e[:,0]]-h)*(y[e[:,1]]-h)<=0;f=e[a];t=(h-y[f[:,0]])/np.where(abs(y[f[:,1]]-y[f[:,0]])<1e-9,1,y[f[:,1]]-y[f[:,0]]);xs=x[f[:,0]]+t.clip(0,1)*(x[f[:,1]]-x[f[:,0]]);l,r=np.argmin(xs),np.argmax(xs);out[h]=(xs[l],xs[r],f[l,0],f[r,0])
    return out
if __name__=='__main__':
    n=sys.argv[1];b=np.fromfile(M+n+'_pos.bin','<f4').reshape(-1,3).astype(float);T=np.fromfile(M+n+'_tri.bin','<u4').astype(int);T=np.fromfile(M+'fig_base.bin','<u4').astype(int)[T].reshape(-1,3)
    for h,(l,r,i,k_) in outline(b,T).items():print(h,'photo %5.1f %5.1f ours %5.1f %5.1f  diff %+5.1f %+5.1f'%(*PH[h],l,r,PH[h][0]-l,r-PH[h][1]),' vertex',i,k_,b[k_].round(3),'head' if k_<24049 else 'BODY')
