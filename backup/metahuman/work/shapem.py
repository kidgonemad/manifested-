# shapem.py <name> : head size against his real head (GNM), neck and jaw widths against the photo, height
import sys,json,numpy as np;M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/meta/';S='/tmp/claude-0/s/561182722596/scratchpad/v7/'
L=lambda n,k:np.fromfile(M+f'{n}_{k}.bin','<f4').reshape(-1,3).astype(float);a,b=L('body0','pos'),L(sys.argv[1],'pos');r=np.load(M+'reg_old.npz')
face=(a[:24049,2]>.06)&(a[:24049,1]>1.56);A,B=a[:24049][face],b[:24049][face];ca,cb=A.mean(0),B.mean(0);U,s,V=np.linalg.svd((B-cb).T@(A-ca));R=U@V;k=(s).sum()/((A-ca)**2).sum();o=cb-k*R@ca;R2=R@r['R'];k2=k*float(r['k']);o2=k*R@r['o']+o;np.savez(M+'reg_body.npz',k=k2,R=R2,o=o2)
print('head size against his own %.4f'%k2,'height %.4f'%np.ptp(b[:,1]),'eyes at %.3f'%(k2*(R2@np.array([0,.303,.1]))+o2)[1])
c=json.load(open(S+'site/head.json'))['cams']['front'];Q,j,P=map(np.array,(c['Q'],c['j'],c['P']));q=((b-o2)@R2/k2-j)@Q.T+P;x=c['c'][0]+c['f']*q[:,0]/q[:,2];y=c['c'][1]+c['f']*q[:,1]/q[:,2]
ph={700:(229,631),720:(234,627),740:(244,619),750:(249,614),760:(253,609),780:(252,609),800:(253,610),820:(253,610),840:(253,612),860:(251,620)}
z=((b-o2)@R2/k2)[:,2]
for h,(l,rr) in ph.items():
    m=(abs(y-h)<4.5)&(abs(x-431)<215)&(z>-.09);xs=np.sort(x[m]);print(h,'photo %d %d'%(l,rr),'ours %.0f %.0f'%(xs[0],xs[-1]),'diff %+.0f %+.0f'%(l-xs[0],xs[-1]-rr))
