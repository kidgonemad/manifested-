# from NeDO results to what the page needs: every fold shape in the cloth's own frame, plus how the cloth was squeezed there
import sys
from tee import *
import os
TR=os.environ['TR'].split(',') if 'TR' in os.environ else [n for n in PJ['order'] if not n.startswith('T_')];TE=[n for n in PJ['order'] if n.startswith('T_')]
nb=len(C)
def feat(n):
    t=np.array(PJ['out'][n]['tt'],np.float32);o=len(t)//2;return np.c_[t[:o].reshape(-1,4)[:nb,:3],t[o:].reshape(-1,4)[:nb,:3]]
def fold(run,n):
    z=np.load(f'{run}/{n}.npz');d=(z['y']-z['x0'])[W];return np.linalg.solve(turnmat(PJ['out'][n]),d[...,None])[...,0]
# neighbours in the cage
import scipy.sparse as sp
e=np.r_[M['CF'][:,[0,1]],M['CF'][:,[1,2]],M['CF'][:,[2,0]]];AD=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(nb,nb)).tocsr();AD.data[:]=1;SM=sp.diags(1/(AD.sum(1).A1+1))@(AD+sp.eye(nb))
G6=np.array([1,1,1,2,2,2.])
def weights(f,FK,s,r,floor=0):
    d=np.stack([((f-k)**2)@G6 for k in FK],1)
    for _ in range(r):d=SM@d
    w=np.exp(-(d-d.min(1,keepdims=True))/(2*s*s));w/=w.sum(1,keepdims=True)
    for _ in range(2):w=SM@w
    return w/w.sum(1,keepdims=True)
def blend(w,DK):
    wv=sum(bw[:,k:k+1]*w[bi[:,k]] for k in range(3));return np.einsum('vk,kvc->vc',wv,DK)
