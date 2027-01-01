# eyesolve.py : solves the lid controls so that the lid edges move by (photo - ours), both read off the x10 crops -> lids_new.json
import json,numpy as np;from scipy.optimize import lsq_linear
S='/tmp/claude-0/s/561182722596/scratchpad/v7/';M=S+'lane/meta/';r=json.load(open(M+'eyefit.json'));g=np.load(M+'reg.npz');k,R,o=float(g['k']),g['R'],g['o'];c=json.load(open(S+'site/head.json'))['cams']['front'];Q,jj,PP=map(np.array,(c['Q'],c['j'],c['P']))
def pr(a):X=(np.array(a).reshape(-1,3)-o)@R/k;q=(X-jj)@Q.T+PP;return np.c_[c['c'][0]+c['f']*q[:,0]/q[:,2],c['c'][1]+c['f']*q[:,1]/q[:,2]]
base=[pr(a) for a in r['base']];back=[pr(a) for a in r['back']];print('controls set back, rest px',max(abs(a-b).max() for a,b in zip(base,back)).round(3))
C={ # photo curve, our curve (864 x 1152 pixels)
 'right':dict(photo_u=[(290,499),(300,489),(310,481.5),(320,479),(330,478),(340,478.5),(350,481),(360,486),(368,492)],ours_u=[(290,494),(300,486.5),(310,482),(320,480),(330,480),(340,481),(350,485),(360,489),(368,493)],photo_l=[(292,500),(300,504),(310,506.5),(320,507.5),(330,507.5),(340,506),(350,503),(360,500.5)],ours_l=[(292,496),(300,501),(310,504.5),(320,505.5),(330,505),(340,503),(350,501),(360,500)],out=0),
 'left':dict(photo_u=[(486,492),(494,487),(504,482),(514,480),(524,480),(534,480),(544,483),(554,490),(564,497)],ours_u=[(486,492),(494,488.5),(504,484),(514,481),(524,480.5),(534,480.7),(544,483),(554,487.5),(564,493)],photo_l=[(494,502.5),(504,505),(514,506.5),(524,507),(534,507),(544,506),(554,504),(564,501.5)],ours_l=[(494,499),(504,500.5),(514,503),(524,504),(534,504.5),(544,504),(554,501),(564,495)],out=6)}
new={}
for side,(ku,kl) in dict(right=(2,3),left=(0,1)).items():       # which rows lie on which side: by the sign of x
    if (np.array(r['base'][ku]).reshape(-1,3)[:,0].mean()>0)!=(side=='left'):ku,kl=ku^2,kl^2
    t=C[side];A,y,w=[],[],[];ids=['lidUpper','lidLower','outerCanthus','innerCanthus','canthalSpan'];st=r['start'][side[0]]
    step={i:(-20 if (st.get(i) or 0)>70 else 20) for i in ids}
    for row,ph,ou in((ku,'photo_u','ours_u'),(kl,'photo_l','ours_l')):
        b=base[row];D=[(pr(r['d'][i][row])-b)/step[i] for i in ids];x=b[:,0];p_,q_=np.array(t[ph]),np.array(t[ou]);inside=(x>p_[0,0]-3)&(x<p_[-1,0]+3);want=np.interp(x,p_[:,0],p_[:,1])-np.interp(x,q_[:,0],q_[:,1])
        A+=list(np.stack([d[inside,1] for d in D],1));y+=list(want[inside]);w+=[1]*inside.sum()
        e=np.argmin(x) if side=='right' else np.argmax(x);A.append([d[e,0] for d in D]);y.append(t['out']);w.append(1.5)
    A,y,w=np.array(A),np.array(y),np.array(w,float);lo=np.array([-100-(st.get(i) or 0) for i in ids]);hi=np.array([100-(st.get(i) or 0) for i in ids]);A2=np.r_[A*w[:,None],np.eye(5)*.004];s_=lsq_linear(A2,np.r_[y*w,np.zeros(5)],(lo-1e-6,hi+1e-6)).x
    print(side,'asked px rms %.1f -> left %.1f, max %.1f'%(np.sqrt((y**2).mean()),np.sqrt(((A@s_-y)**2).mean()),abs(A@s_-y).max()),{i:(round(st.get(i) or 0,1),round((st.get(i) or 0)+v,1)) for i,v in zip(ids,s_)});new[side]={i:round((st.get(i) or 0)+v,1) for i,v in zip(ids,s_)}
    # crease: higher by 6 px in the middle; model says how much one step moves the platform
    new[side]['lidFoldHeight']=round((st.get('lidFoldHeight') or 0)+75,1);new[side]['lidHood']=5
json.dump(new,open(M+'lids_new.json','w'));print(new)
