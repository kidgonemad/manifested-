import numpy as np,numba as nb
@nb.njit(cache=True)
def _r(P,F,N,w,h,Z,I):
    for t in range(len(F)):
        a,b,c=P[F[t,0]],P[F[t,1]],P[F[t,2]];d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(d)<1e-9: continue
        x0=max(0,int(min(a[0],b[0],c[0])));x1=min(w-1,int(max(a[0],b[0],c[0]))+1);y0=max(0,int(min(a[1],b[1],c[1])));y1=min(h-1,int(max(a[1],b[1],c[1]))+1)
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                u=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/d;v=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/d
                if u<0 or v<0 or u+v>1: continue
                z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2])
                if z>Z[y,x]:
                    Z[y,x]=z
                    for k in range(3): I[y,x,k]=N[F[t,0],k]*(1-u-v)+N[F[t,1],k]*u+N[F[t,2],k]*v
def shot(P,F,N,yaw=0,w=560,h=440,c=None,span=.76,pitch=0,gloss=True):
    cy,sy=np.cos(yaw),np.sin(yaw);R=np.array([[cy,0,-sy],[0,1,0],[sy,0,cy]]);cp,sp=np.cos(pitch),np.sin(pitch);R=np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]])@R
    c=(P.min(0)+P.max(0))/2 if c is None else np.asarray(c);Q=(P-c)@R.T;n=N@R.T;s=w/span;S=np.c_[Q[:,0]*s+w/2,h/2-Q[:,1]*s,Q[:,2]];Z=np.full((h,w),-9.);I=np.zeros((h,w,3));_r(S,F,n,w,h,Z,I)
    m=Z>-9;I/=np.linalg.norm(I,axis=2)[...,None]+1e-9;I*=np.where(I[...,2:]<0,-1,1);r=2*I[...,2:]*I-[0,0,1]
    k=np.array([-.6,.52,.61]);kr=np.array([-.56,.50,.66]);kr/=np.linalg.norm(kr)
    if gloss:v=.035+.10*np.clip(I@k,0,1)+.05*np.clip(I[...,1]*.5+.5,0,1)+.75*np.clip((r@kr-.62)/.38,0,1)**1.6+.12*np.clip(r@np.array([.86,.18,.47]),0,1)**6
    else:v=.18+.75*np.clip(I@k,0,1)
    return (np.where(m,np.clip(v,0,1)**(1/2.2),.95)*255).astype(np.uint8)
