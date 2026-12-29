# one position of one piece: PIECE=<folder> NEDO=<copy of NeDO> python drape.py <position> <result.npz> key=value…
import sys,time,json,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));os.environ['NUMBA_NUM_THREADS']=os.environ.get('TH','1')
if os.path.exists(sys.argv[2]):sys.exit()
import cpu,torch,numpy as np
torch.set_num_threads(int(os.environ.get('TH','1')))
from cloth import *
from nedo.config import *;from nedo.model import ModelBuilder;from nedo.nn.network import LearnedOptimizer;from nedo.solver.solver import Solver;from nedo.state import Control,State;from nedo.energy import StitchEnergy
from scipy.spatial import cKDTree
A=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/fabrics.json'))[os.path.basename(os.environ['PIECE'])];A.update(a.split('=') for a in sys.argv[3:]);g=lambda k,d:float(A.get(k,d))
name,out=sys.argv[1],sys.argv[2];lat_of=lambda i:int(np.linalg.norm(X-C[i],axis=1).argmin());pose=PJ['out'][name];w=inference_weights(load_checkpoint(os.environ['NEDO']+'/checkpoints/2026-12-05.pt'));net=LearnedOptimizer(**w['config']['network']).eval();net.load_state_dict(w['network'])
x0=skin(pose);T=lambda a:torch.tensor(a,dtype=torch.float32);mat=Material(density=g('rho',.33),tri_ke=g('ke',60),tri_ka=g('ka',g('ke',60)),edge_ke=g('b',.01),friction=.5)
m=ModelBuilder(T(X),torch.tensor(FW)).build(mat,PhysicsConfig(dt=1/g('fps',300),gravity=9.81,damping_rate=g('damp',12)));tw,tl=(np.repeat(v,len(FW)//len(CF)) for v in taut(pose));fit=g('fit',1);dm,ar=flat(1+(g('ex',1.03)-1)*(1-fit*tw),1+(g('ey',1.01)-1)*(1-fit*tl),give(pose));m.dm_inverse=T(np.linalg.inv(dm)).contiguous();m.face_area=T(ar)
bd=m.bending_indices.numpy();u=lambda v:v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-12)
def turn(P):
    p0,p1,p2,p3=(P[bd[:,k]] for k in range(4));f1,f2,ed=u(np.cross(p2-p0,p3-p0)),u(np.cross(p3-p1,p2-p1)),u(p3-p2);return np.arctan2((ed*np.cross(f1,f2)).sum(1),(f1*f2).sum(1))
an=np.abs(turn(X));an=np.minimum(an,np.pi-an) if (an>1.6).mean()>.5 else an;soft=np.exp(-(an/.28)**2)+.02;edge=cKDTree(X[border()]).query(X)[0]<.022;soft=soft*np.where(edge[bd[:,2]]&edge[bd[:,3]],g('band',4),1);m.bending_weight=(m.bending_weight*T(soft)).contiguous()
if os.environ.get('KINK'): # cloth that was bent hard on the floor, more than when it hangs, keeps a crease
    flat_=os.environ['FLAT'];ref=turn(np.load(flat_+'/empty.npz')['y']);k=np.zeros(len(bd))
    for c in('floor0','floor1'):
        q=turn(np.load(f'{flat_}/{c}.npz')['y'])-ref;q=np.where(np.abs(q)>1.2,0,q);q=np.sign(q)*np.maximum(np.abs(q)-g('yield',.06),0);k=np.where(np.abs(q)>np.abs(k),q,k)
    k*=g('kink',.6)*(soft>.3)
    if pose['body'] and pose['held']: # what hanging and lying about has bent is pulled out again where the body holds the cloth, and is weaker everywhere else
        t=np.zeros(nw);w=np.zeros(nw)
        for c in range(3):np.add.at(t,FW[:,c],1-(1-tw)*(1-tl));np.add.at(w,FW[:,c],1)
        t/=np.maximum(w,1);k*=g('wear',.5)*(1-fit*(t[bd[:,2]]+t[bd[:,3]])/2)
    m.bending_weight=T(np.r_[m.bending_weight.numpy(),k]).contiguous()
if pose['body'] and pose['held']:bv,bf=body(pose)
elif pose['held']:bv,bf=np.zeros((0,3)),np.zeros((0,3),int)
else:s=1.6;bv=np.array([[x,y,z] for y in(-.1,.0) for x,z in((-s,-s),(s,-s),(s,s),(-s,s))]);bf=np.array([[4,6,5],[4,7,6],[0,1,2],[0,2,3],[0,5,1],[0,4,5],[1,6,2],[1,5,6],[2,7,3],[2,6,7],[3,4,0],[3,7,4]])
sol=Solver(m,net,torch.tensor(np.ascontiguousarray(bf)),config=SolverConfig(cuda_graph=False,dat=True,reuse_contacts=True,iterations=int(g('it',8)),query_radius=g('qr',.006)))
hard=np.zeros(nb,bool);top=C[:,1].max()
if pose['held']:hard[PJ['pin']]=True;hard|=(C[:,1]>top-.03) if not PJ['pin'] else False
k=g('att',.04);ids=np.arange(nw);hv=(hard[bi]*(bw>0)).sum(1)>=(bw>0).sum(1);cnt=hv*round(6/k)
if pose['grab']: # the hand holds firmly in the middle and lets go towards the rim, or a hard ring shows in the cloth
    r=np.linalg.norm(x0-x0[lat_of(pose['grab'][0])],axis=1);G=np.zeros(nb,bool);G[pose['grab']]=1;in_=(G[bi]*(bw>0)).sum(1)>0;cnt=np.maximum(cnt,in_*np.round(6/k*np.exp(-(r/.026)**2)).astype(int))
ids=np.r_[ids,np.repeat(np.arange(nw),cnt)];sol.energy=StitchEnergy(sol.energy,torch.empty((0,3),dtype=torch.long),torch.empty(0),0.,torch.tensor(ids),k)
tg=T(x0[ids]);st=State(T(x0),torch.zeros((nw,3)));B_=T(bv);t=time.time();n=int(g('n',50))
for s in range(n):
    sol.step(st,Control(B_,B_,None,tg),compute_energy=False)
    if s in(4,n//2,n-1):y=st.positions.numpy();d=np.linalg.norm(y-x0,axis=1);v=np.linalg.norm(st.velocity.numpy(),axis=1);print(name,s+1,'%.2f s/step'%((time.time()-t)/(s+1)),'moved mm p50/p99/max',(np.percentile(d,[50,99,100])*1000).round(1),'speed p99 m/s %.3f'%np.percentile(v,99),'pins',hv.sum(),flush=True)
np.savez(out+'.tmp.npz',y=st.positions.numpy().astype(np.float32),x0=x0.astype(np.float32));os.rename(out+'.tmp.npz',out)
