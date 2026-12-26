/* The silver cuff: one rigid piece with real weight. Same handles as Cloth, so the page treats both alike.
   It is shown 7 times life size; gravity is scaled to match what the eye expects of something this big. */
class Ring{
  constructor(H){const K=this.K=7.2,c=H.com;this.com=c;this.pts=H.pts.map(q=>[(q[0]-c[0])*K,(q[1]-c[1])*K,(q[2]-c[2])*K]);let lo=9,hi=-9,r=0;for(const q of this.pts){lo=Math.min(lo,q[1]);hi=Math.max(hi,q[1]);r=Math.max(r,Math.hypot(q[0],q[2]))}
    this.lo=lo;this.r=r;this.top=hi-lo;this.base=this.lift=.34;this.span=[r*2,this.top];this.p={rigid:1};this.held=true;this.body=true;this.grab=null;this.tween=0;this.t=0;this.ns=1;this.x=new Float32Array(3);
    this.P=[0,this.base-lo,0];this.Q=[0,0,0,1];this.V=[0,0,0];this.W=[0,0,0];this.I=[.5*r*r*.8,r*r*.8,.5*r*r*.8]}
  home(){return[0,this.base-this.lo+.006*Math.sin(this.t*1.1),0]}
  rot(v,s=1){const q=this.Q,a=q[0]*s,b=q[1]*s,c=q[2]*s,w=q[3],tx=2*(b*v[2]-c*v[1]),ty=2*(c*v[0]-a*v[2]),tz=2*(a*v[1]-b*v[0]);return[v[0]+w*tx+b*tz-c*ty,v[1]+w*ty+c*tx-a*tz,v[2]+w*tz+a*ty-b*tx]}
  iI(v){const l=this.rot(v,-1),I=this.I;return this.rot([l[0]/I[0],l[1]/I[1],l[2]/I[2]])}
  kick(r,j){const x=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],w=this.iI(x(r,j));for(let k=0;k<3;k++){this.V[k]+=j[k];this.W[k]+=w[k]}}
  mass(r,n){const c=[r[1]*n[2]-r[2]*n[1],r[2]*n[0]-r[0]*n[2],r[0]*n[1]-r[1]*n[0]],i=this.iI(c),d=[i[1]*r[2]-i[2]*r[1],i[2]*r[0]-i[0]*r[2],i[0]*r[1]-i[1]*r[0]];return 1/(1+d[0]*n[0]+d[1]*n[1]+d[2]*n[2])}
  at(r){const W=this.W,V=this.V;return[V[0]+W[1]*r[2]-W[2]*r[1],V[1]+W[2]*r[0]-W[0]*r[2],V[2]+W[0]*r[1]-W[1]*r[0]]}
  step(dt){const N=6,h=dt/N;this.t+=dt;for(let s=0;s<N;s++){const P=this.P,V=this.V,W=this.W,g=this.grab;
      if(this.held){const H=this.home(),q=this.Q,s=q[3]<0?-1:1,k=g?6:46,c=g?1.5:11;for(let i=0;i<3;i++){V[i]+=((H[i]-P[i])*k-V[i]*c)*h;W[i]+=(-q[i]*s*2*k-W[i]*c)*h}W[0]+=(this.swz||0)*.5*h;W[2]-=(this.swx||0)*.5*h}
      else V[1]-=16*h;
      if(g){const r=this.rot(g.l),v=this.at(r),f=[0,1,2].map(i=>((g.t[i]-P[i]-r[i])*220-v[i]*16)*h);this.kick(r,f);for(let i=0;i<3;i++)W[i]*=1-3*h}
      for(let i=0;i<3;i++){P[i]+=V[i]*h;V[i]*=1-.12*h;W[i]*=1-.35*h}
      const q=this.Q,a=W[0]*h/2,b=W[1]*h/2,c=W[2]*h/2,w=q[3],x=q[0],y=q[1],z=q[2];q[0]+=a*w+b*z-c*y;q[1]+=b*w+c*x-a*z;q[2]+=c*w+a*y-b*x;q[3]-=a*x+b*y+c*z;const l=Math.hypot(...q);for(let i=0;i<4;i++)q[i]/=l;
      let deep=0;for(let it=0;it<3;it++)for(const p of this.pts){const r=this.rot(p),y=P[1]+r[1];if(y>.002)continue;if(!it)deep=Math.max(deep,.002-y);const v=this.at(r);if(v[1]<0){const n=[0,1,0],j=-(1+(v[1]<-.5?.32:0))*v[1]*this.mass(r,n);this.kick(r,[0,j,0]);const u=this.at(r),l=Math.hypot(u[0],u[2]);if(l>1e-4){const t=[u[0]/l,0,u[2]/l],m=Math.min(l*this.mass(r,t),.42*j);this.kick(r,[-t[0]*m,0,-t[2]*m])}}}
      if(deep){P[1]+=deep*.5;for(let i=0;i<3;i++)W[i]*=1-1.2*h}
      if(!this.held&&!g&&deep&&Math.hypot(...V)<.03&&Math.hypot(...W)<.12)for(let i=0;i<3;i++){V[i]*=.8;W[i]*=.8}}
    this.x.set(this.P);if(g_strain(this))this.drop()}
  drop(){this.held=false;this.body=false;this.onstate&&this.onstate()}
  hang(){this.held=true;this.body=true;this.grab=null;this.onstate&&this.onstate()}
  place(l){this.P=[0,this.base-this.lo,0];this.Q=[0,0,0,1];this.V=[0,0,0];this.W=[0,0,0]}
  pick(ro,rd){const a=this.ray(ro,rd);return a?0:-1}
  ray(ro,rd){ // the band as a ring of short balls
    let best=null,bt=9;for(let k=0;k<72;k++){const a=(k-36)*Math.PI/42;if(Math.abs(a)>2.62)continue;const c=this.rot([Math.sin(a)*this.r*.86,0,Math.cos(a)*this.r*.84]),d=[this.P[0]+c[0]-ro.x,this.P[1]+c[1]-ro.y,this.P[2]+c[2]-ro.z],t=d[0]*rd.x+d[1]*rd.y+d[2]*rd.z;if(Math.hypot(d[0]-t*rd.x,d[1]-t*rd.y,d[2]-t*rd.z)<this.top*.52&&t<bt){bt=t;best=c}}return best&&{c:best,t:bt}}
  take(i,pt,h){const c=h?h.c:[0,0,0];this.grab={l:this.rot(c,-1),t:[this.P[0]+c[0],this.P[1]+c[1],this.P[2]+c[2]]}}
}
const g_strain=s=>s.held&&s.grab&&!s.grab.tame&&Math.hypot(s.grab.t[0]-s.home()[0],s.grab.t[1]-s.home()[1],s.grab.t[2]-s.home()[2])>.42;
