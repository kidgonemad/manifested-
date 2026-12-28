# the sweats pressed completely smooth, as a model file for a test page (every layer moved by flat.npz the way the page does it).   python pressed.py <black|grey> <folder with sheet.npz and flat.npz> <out.bin> [share]
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from flat import *
def main(w,folder,out,share=1.):
    share=float(share);M=Model(w);Z=np.load(folder+'/sheet.npz');R=np.load(folder+'/flat.npz') if os.path.isdir(folder) and os.path.exists(folder+'/flat.npz') else np.load(os.environ['FLAT']);b=bytearray(M.raw);X=Z['X'].astype(float);F=Z['FW'].astype(np.int64);dN=normals(X+R['fl']*share,F)-normals(X,F);T=cKDTree(X);sp_=M.hi-M.lo;ns=M.H['phys']['ns']
    def put(o,a,t):a=a.astype(t);b[M.B+o:M.B+o+a.nbytes]=a.tobytes()
    for q in M.parts:
        bi,bw=M.bind(q);S,wt,ok=place(Z,bi,bw);p=M.space(q);away=~ok
        if away.any():
            cloth=(bi[away]<ns).all(1);j=T.query(p[away])[1];S[away]=j[:,None];wt[away]=np.where(cloth,1.,0.)[:,None]*[1,0,0]
        s=(R['fl'][S]*wt[...,None]).sum(1)*share;p=p+s;raw=np.c_[p[:,0],-p[:,2],p[:,1]];U=np.clip(np.round((raw-M.lo)/sp_*65535),0,65535).astype(np.int64);d=np.diff(U,axis=0,prepend=0);put(q['p'],((d+32768)%65536-32768).T,'<i2')
        n=M.normal(q)+(dN[S]*wt[...,None]).sum(1)*share;n/=np.linalg.norm(n,axis=1)[:,None]+1e-9;put(q['nr'],np.round(np.c_[n[:,0],-n[:,2],n[:,1]]*127).T,np.int8)
        if q['name']=='shell':
            k=4**(((R['fc'][S]*wt).sum(1)-.5)*share)
            for c in('c_on','c_off'):
                if q.get(c,-1)>=0:put(q[c],np.clip(np.round(M.plain(q[c],q['n'],3,np.uint8)*k[:,None]),0,255).T,np.uint8)
    open(out,'wb').write(gzip.compress(bytes(b),1));print(w,'pressed',out)
if __name__=='__main__':main(*sys.argv[1:5])
