import sys,time,json,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
os.environ['NUMBA_NUM_THREADS']=os.environ.get('TH','1')
import cpu,torch,numpy as np
torch.set_num_threads(int(os.environ.get('TH','1')))
from tee import *;from ras import shot
from nedo.config import *;from nedo.model import ModelBuilder;from nedo.nn.network import LearnedOptimizer;from nedo.solver.solver import Solver;from nedo.state import Control,State;from nedo.energy import StitchEnergy
A=dict(a.split('=') for a in sys.argv[3:]);g=lambda k,d:float(A.get(k,d))
name,out=sys.argv[1],sys.argv[2];pose=PJ['out'][name]
w=inference_weights(load_checkpoint(os.environ['NEDO']+'/checkpoints/2026-12-05.pt'));net=LearnedOptimizer(**w['config']['network']).eval();net.load_state_dict(w['network'])
P0=skin(pose);x0=np.zeros((nw,3));cn=np.zeros(nw);np.add.at(x0,W,P0);np.add.at(cn,W,1);x0/=cn[:,None]
rw=X[first];T=lambda a:torch.tensor(a,dtype=torch.float32)
mat=Material(density=g('rho',.33),tri_ke=g('ke',60),tri_ka=g('ka',60),edge_ke=g('b',.01),friction=.5)
dt=g('dt',1/300);phy=PhysicsConfig(dt=dt,gravity=g('grav',9.81),damping_rate=g('damp',6))
m=ModelBuilder(T(rw),torch.tensor(FW)).build(mat,phy)
tw,tl=held(pose);fit=g('fit',1);dm,ar,good=flat(g('mix',.5)*(1-.8*fit*np.maximum(tw,tl)),1+(g('ex',1)-1)*(1-fit*tw),1+(g('ey',1)-1)*(1-fit*tl),give(pose));m.dm_inverse=T(np.linalg.inv(dm)).contiguous();m.face_area=T(ar)
# seams, piping and hems are built bends: they keep the shape they were made in, only the plain leather wants to lie flat
bd=m.bending_indices.numpy();e0,e1,o0,o1=rw[bd[:,2]],rw[bd[:,3]],rw[bd[:,0]],rw[bd[:,1]];n0=np.cross(e1-e0,o0-e0);n1=np.cross(o1-e0,e1-e0);an=np.arccos(np.clip((n0*n1).sum(1)/np.linalg.norm(n0,axis=1)/np.linalg.norm(n1,axis=1),-1,1));soft=np.exp(-(an/.22)**2)+.02;bnd=bands();soft=soft*np.where(bnd[bd[:,2]]&bnd[bd[:,3]],g('band',8),1)
m.bending_weight=(m.bending_weight*T(soft)).contiguous()
def turn(P): # how much the leather is bent at every edge, same sign as in NeDO
    p0,p1,p2,p3=(P[bd[:,k]] for k in range(4));f1=np.cross(p2-p0,p3-p0);f2=np.cross(p3-p1,p2-p1);ed=p3-p2;u=lambda v:v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-12);f1,f2,ed=u(f1),u(f2),u(ed);return np.arctan2((ed*np.cross(f1,f2)).sum(1),(f1*f2).sum(1))
if os.environ.get('KINK'):
    ref=turn(np.load(os.environ['FLAT']+'/worn.npz')['y']);k=np.zeros(len(bd));
    for c in A.get('src','floorA,T_floor').split(','):
        q=turn(np.load(os.environ['FLAT']+f'/{c}.npz')['y'])-ref;q=np.where(np.abs(q)>1.2,0,q);q=np.sign(q)*np.maximum(np.abs(q)-g('yield',.06),0);k=np.where(np.abs(q)>np.abs(k),q,k)
    k*=g('kink',.6)*(soft>.3)
    if pose['body'] and pose['held']: # what hanging and lying about has bent is pulled out again where the body holds the leather, and is weaker everywhere else
        t=np.zeros(nw);w_=np.zeros(nw)
        for c in range(3):np.add.at(t,FW[:,c],1-(1-tw)*(1-tl));np.add.at(w_,FW[:,c],1)
        t/=np.maximum(w_,1);k*=g('wear',.5)*(1-fit*(t[bd[:,2]]+t[bd[:,3]])/2)
    print('kinked edges %.0f%% p99 %.2f rad'%((np.abs(k)>.02).mean()*100,np.percentile(np.abs(k),99)),flush=True);m.bending_weight=T(np.r_[m.bending_weight.numpy(),k]).contiguous()
bod=pose['body'] and pose['held']
hdr=json.load(open(D+'form.json'))
if bod:bv,bf=body(np.c_[np.array(pose['c1']).reshape(-1,6),np.array(pose['cR']).reshape(-1,2)] if 'c1' in pose else hdr,pose['lift'])
else:
    if pose['held']:bv,bf=np.zeros((0,3)),np.zeros((0,3),int)
    else:
        s=1.2;bv=np.array([[x,y,z] for y in(-.1,.0) for x,z in((-s,-s),(s,-s),(s,s),(-s,s))]);bf=np.array([[4,6,5],[4,7,6],[0,1,2],[0,2,3],[0,5,1],[0,4,5],[1,6,2],[1,5,6],[2,7,3],[2,6,7],[3,4,0],[3,7,4]])
qr=g('qr',.008);sol=Solver(m,net,torch.tensor(np.ascontiguousarray(bf)),config=SolverConfig(cuda_graph=False,dat=True,reuse_contacts=True,iterations=int(g('it',12)),query_radius=qr))
ids=np.arange(nw);k=g('att',.5)
hard=np.zeros(len(C),bool);hard[hdr_pin:=json.load(open(D+'pin.json')) if pose['held'] else []]=True
if pose['grab']:hard[pose['grab']]=True
hv=hard[bi[first][:,0]];ids=np.r_[ids,np.repeat(np.flatnonzero(hv),int(round(6/k)))]
sol.energy=StitchEnergy(sol.energy,torch.empty((0,3),dtype=torch.long),torch.empty(0),0.,torch.tensor(ids),k)
tg=T(x0[ids]);st=State(T(np.load(A['from'])['y'] if 'from' in A else x0),torch.zeros((nw,3)));B=T(bv);t=time.time();n=int(g('n',60));last=None
for s in range(n):
    e=sol.step(st,Control(B,B,None,tg),compute_energy=s==n-1)
    if s in(4,n//2,n-1):
        y=st.positions.numpy();d=np.linalg.norm(y-x0,axis=1);v=np.linalg.norm(st.velocity.numpy(),axis=1)
        print(name,s+1,'%.2f s/step'%((time.time()-t)/(s+1)),'moved mm p50/p99/max',(np.percentile(d,[50,99,100])*1000).round(1),'speed p99 m/s %.3f'%np.percentile(v,99),'pairs',len(st.collision_snapshot.contacts.edge_a),sol.detector.n,flush=True)
np.savez(out,y=st.positions.numpy(),x0=x0)
print({a:round(float(b),4) for a,b in e.items()})
