/* walk.js : the invisible person. On Concrete somebody you can't see walks in wearing the piece, and stands there.
   Bottoms get hips and legs, tops get a chest and arms. The feet are planned first, step by step along a curve, and stay where
   they land; knees and elbows follow from that. The body inside the cloth (the capsules in cloth.js) moves with those bones and
   the cloth rides on it. The piece itself is computed on the spot: where it is on the slab is only a place and a turn (at),
   which live.js gives to the camera and the floor.
   Lengths are metres in the piece's own rest pose: y 0 is its lowest hem. up = how high that hem is above the slab when worn. */
const WORN=(()=>{const sweats={legs:[[.095,.90,-.005],[.160,.49,-.020],[.237,.075,-.054]],up:0,wide:.13};return{
  grey:sweats,black:sweats,
  'leather-leggings':{legs:[[.076,.80,0],[.082,.463,.004],[.072,.02,-.003]],up:.07,wide:.09,ride:.95},
  'camo-shorts':{legs:[[.105,.36,0],[.140,-.04,-.004],[.150,-.45,-.02]],up:.42,wide:.11},
  'waffle-long-sleeve':{arms:[[.205,.715,-.010],[.258,.40,-.008],[.266,.10,.022]],caps:[12,32],up:.41},
  'strapped-hoodie':{arms:[[.180,.570,-.008],[.240,.32,-.018],[.246,.06,.036]],caps:[15,19,20,24],up:.37},
  'strapped-hoodie-short':{arms:[[.165,.345,-.008],[.285,.14,.004],[.340,-.02,.008]],caps:[15,19,20,24],up:.47,down:.10},
  'leather-tee':{arms:[[.165,.385,-.002],[.300,.285,.002],[.375,.24,.002]],caps:[28,34,35,41],up:.47,down:.45},
  'thorn-cuff':{up:.34}}})();
class Walker{
  constructor(s,w){this.s=s;const b=this.b=WORN[w]||{up:Math.max(.02,s.base-.1)};this.up=b.up;this.at=[0,0,0];this.feet=[[0,0,9,0],[0,0,9,0]];this.phase='';this.t=this.clk=0;this.k=0;this.rigid=!!s.p.rigid;if(this.rigid)return;
    this.c0=s.c1.slice();const n=s.ns+s.p.nt,X=s.X,N=this.N=s.n,W=this.W=new Float32Array(N*4),m=s.cR.length/2;   // four bones a point can follow: upper and lower, side + and side -
    const sm=(a,b,v)=>{v=(v-a)/(b-a);v=v<0?0:v>1?1:v;return v*v*(3-2*v)};
    if(b.legs){const[H,K]=b.legs;this.w=(x,y)=>{const up=sm(H[1]+.07,H[1]-.15,y),lo=sm(K[1]+.07,K[1]-.07,y),r=y>H[1]-.16?sm(-.05,.05,x):x>0?1:0;return[up*(1-lo)*r,up*lo*r,up*(1-lo)*(1-r),up*lo*(1-r)]};
      this.cw=new Float32Array(m*8);for(let k=0;k<m*2;k++){const q=k*3,c=this.c0,sd=c[(k>>1)*6]+c[(k>>1)*6+3];/* a bar that runs across both legs, as in the shorts, is cut in the middle by its own ends */const f=this.w(c[q],c[q+1]);if(Math.abs(sd)>.06){const u=f[0]+f[2],l=f[1]+f[3];f.fill(0);f[sd>0?0:2]=u;f[sd>0?1:3]=l}this.cw.set(f,k*4)}
      for(let i=0;i<n;i++)W.set(this.w(X[i*3],X[i*3+1]),i*4)}
    else if(b.arms){const isArm=k=>{for(let q=0;q<b.caps.length;q+=2)if(k>=b.caps[q]&&k<b.caps[q+1])return true;return false},[S,E]=b.arms,far=(x,y,z)=>{const u=[E[0]-S[0],E[1]-S[1],E[2]-S[2]],L=Math.hypot(...u);return((Math.abs(x)-S[0])*u[0]+(y-S[1])*u[1]+(z-S[2])*u[2])/L},L=Math.hypot(E[0]-S[0],E[1]-S[1],E[2]-S[2]);
      this.w=(x,y,z)=>{const d=far(x,y,z),u=sm(-.01,.09,d),l=sm(L-.05,L+.05,d),r=x>0?1:0;return[u*(1-l)*r,u*l*r,u*(1-l)*(1-r),u*l*(1-r)]};
      this.cw=new Float32Array(m*8);for(let k=0;k<m*2;k++)if(isArm(k>>1))this.cw.set(this.w(...this.c0.subarray(k*3,k*3+3)),k*4);
      for(let i=0;i<n;i++){let a=9,t=9;for(let k=0;k<m;k++){const d=s.cone(this.c0,k,X[i*3],X[i*3+1],X[i*3+2]);if(isArm(k)){if(d<a)a=d}else if(d<t)t=d}const f=sm(-.012,.02,t-a);if(f>0)W.set(this.w(X[i*3],X[i*3+1],X[i*3+2]).map(v=>v*f),i*4)}}
    else this.cw=new Float32Array(m*8);
    for(let it=0;it<10;it++){const D=W.slice(),A=s.adj;for(let i=0;i<n;i++)for(let c=0;c<4;c++){let a=0,k=0;for(let g=i*12;g<i*12+12;g++){const j=A[g];if(j<0)break;if(j>=n)continue;a+=D[j*4+c];k++}if(k)W[i*4+c]=D[i*4+c]*.5+a/k*.5}}   // no hard edge between a sleeve and its shoulder
    this.li=[];for(let i=0;i<n;i++)if(W[i*4]+W[i*4+1]+W[i*4+2]+W[i*4+3]>.004)this.li.push(i);this.D=new Float32Array(N*3);
    this.R=[0,1,2,3].map(()=>[1,0,0,0,1,0,0,0,1]);this.O=[0,1,2,3].map(()=>[0,0,0]);this.C=[0,1,2,3].map(()=>[0,0,0]);this.bones(null)}
  /* ---- the way in: a curve from beside the picture to the middle, facing you at the end */
  plan(half){const x0=-(half+.34),z0=-1.15-half*.35,A=[x0,z0],T0=[-x0*1.5,-z0*.35],T1=[0,-z0*1.5],P=[];let L=0;for(let i=0;i<=80;i++){const t=i/80,a=2*t*t*t-3*t*t+1,b=t*t*t-2*t*t+t,d=t*t*t-t*t,q=[a*A[0]+b*T0[0]+d*T1[0],a*A[1]+b*T0[1]+d*T1[1]];if(i)L+=Math.hypot(q[0]-P[i-1][0],q[1]-P[i-1][1]);P.push([q[0],q[1],L])}
    for(let i=0;i<=80;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(80,i+1)];P[i].push(Math.atan2(b[0]-a[0],b[1]-a[1]))}P[80][3]=0;this.P=P;this.L=L;this.n=Math.max(3,Math.round(L/.58));this.len=L/this.n}
  on(s){const P=this.P;if(s<=0){const p=P[0],y=p[3];return[p[0]+Math.sin(y)*s,p[1]+Math.cos(y)*s,y]}if(s>=this.L)return[0,0,0];let a=0,b=80;while(b-a>1){const m=a+b>>1;if(P[m][2]>s)b=m;else a=m}const t=(s-P[a][2])/(P[b][2]-P[a][2]||1);return[0,1,3].map(c=>P[a][c]+(P[b][c]-P[a][c])*t)}
  gone(g){const n=this.n;if(g<=n-1)return this.len*g;const t=Math.min(1,(g-n+1)/1.7),h=t*t*t-2*t*t+t,e=t*t*(3-2*t);return this.len*(n-1+h*1.7+e)}   // how far the hips are after g steps, easing to a stop
  foot(sd,g){ // where that foot is on the slab: [x, z, heel off the ground, turn, toe up or down]
    const n=this.n,b=this.b,A=b.legs?b.legs[2]:[.12,0,-.03],even=i=>i%2===0;let i=Math.floor(g+1.4);if(even(i)!==(sd>0))i--;if(i>n+1){i=n+1;if(even(i)!==(sd>0))i--}
    const land=j=>{const q=this.on(Math.min(j,n)*this.len),last=j>=n,w=last?A[0]:b.wide||.10,z=A[2];return[q[0]+Math.cos(q[2])*sd*w+Math.sin(q[2])*z,q[1]-Math.sin(q[2])*sd*w+Math.cos(q[2])*z,q[2]]},ease=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)};
    const u=Math.max(0,Math.min(1,(g-i+1.4)/.8)),to=land(i);if(u>=1){const off=i>=n?0:ease(.28,.62,g-i);return[to[0]+Math.sin(to[2])*off*.035,to[1]+Math.cos(to[2])*off*.035,off*.055,to[2],off*.5]}
    const from=land(i-2),e=ease(0,1,u),q=1-u;return[from[0]+Math.sin(from[2])*.035*q+(to[0]-from[0])*e,from[1]+Math.cos(from[2])*.035*q+(to[1]-from[1])*e,.055*q*q+.075*Math.sin(Math.PI*u),from[2]+(to[2]-from[2])*e,.5*q*q-.30*Math.sin(Math.PI*Math.min(1,u*1.05))*u]}
  /* ---- bones: a turn and a shift for each of the four, from the rest pose to now. pose=null: the rest pose */
  bones(pose){const b=this.b,I=k=>{const R=this.R[k];R.fill(0);R[0]=R[4]=R[8]=1;this.O[k].fill(0);this.C[k].fill(0)};for(let k=0;k<4;k++)I(k);if(!pose)return;
    const arc=(R,a,b)=>{const la=Math.hypot(...a),lb=Math.hypot(...b),u=a.map(v=>v/la),v=b.map(q=>q/lb),c=u[0]*v[0]+u[1]*v[1]+u[2]*v[2],x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0],k=1/(1+c);R[0]=c+k*x*x;R[1]=k*x*y-z;R[2]=k*x*z+y;R[3]=k*x*y+z;R[4]=c+k*y*y;R[5]=k*y*z-x;R[6]=k*x*z-y;R[7]=k*y*z+x;R[8]=c+k*z*z},set=(k,o,c)=>{for(let q=0;q<3;q++){this.O[k][q]=o[q];this.C[k][q]=c[q]}};   // turn round o, then put o at c
    if(b.legs)for(const sd of[1,-1]){const[h,k0,a0]=b.legs.map(q=>[q[0]*sd,q[1],q[2]]),q=sd>0?0:2,a1=pose.foot[sd>0?0:1],l1=Math.hypot(h[0]-k0[0],h[1]-k0[1],h[2]-k0[2]),l2=Math.hypot(k0[0]-a0[0],k0[1]-a0[1],k0[2]-a0[2]);
      const knee=a=>{const d=[a[0]-h[0],a[1]-h[1],a[2]-h[2]],D=Math.min(Math.hypot(...d),(l1+l2)*.9992),l=Math.hypot(...d);for(let c=0;c<3;c++)d[c]/=l;const m=(D*D+l1*l1-l2*l2)/2/D,o=Math.sqrt(Math.max(0,l1*l1-m*m)),f=[0-d[2]*d[0],0-d[2]*d[1],1-d[2]*d[2]],F=Math.hypot(...f);return[[0,1,2].map(c=>h[c]+d[c]*m+f[c]/F*o),[0,1,2].map(c=>h[c]+d[c]*D)]};
      const r=this['r'+q]||(this['r'+q]=knee(a0)[0].map((v,c)=>k0[c]-v)),[k1,a2]=knee(a1);for(let c=0;c<3;c++)k1[c]+=r[c];
      arc(this.R[q],k0.map((v,c)=>v-h[c]),k1.map((v,c)=>v-h[c]));set(q,h,h);arc(this.R[q+1],a0.map((v,c)=>v-k0[c]),a2.map((v,c)=>v-k1[c]));set(q+1,k0,k1);(this.ank||(this.ank=[]))[q>>1]=[a0,a2]}
    else if(b.arms)for(const sd of[1,-1]){const[S,E]=b.arms.map(q=>[q[0]*sd,q[1],q[2]]),q=sd>0?0:2,[f,e,d]=pose.arm[sd>0?0:1],turn=(R,ax,az)=>{const c=Math.cos(ax),s=Math.sin(ax),C=Math.cos(az),Z=Math.sin(az);R[0]=C;R[1]=-Z;R[2]=0;R[3]=c*Z;R[4]=c*C;R[5]=-s;R[6]=s*Z;R[7]=s*C;R[8]=c};
      turn(this.R[q],-f,-d*sd);set(q,S,S);const u=[E[0]-S[0],E[1]-S[1],E[2]-S[2]],R=this.R[q];turn(this.R[q+1],-f-e,-d*sd);set(q+1,E,[0,1,2].map(c=>S[c]+R[c*3]*u[0]+R[c*3+1]*u[1]+R[c*3+2]*u[2]))}}
  put(W,i,X,j,out){let a=0,b=0,c=0;const x=X[j],y=X[j+1],z=X[j+2];for(let k=0;k<4;k++){const w=W[i+k];if(w<.001)continue;const R=this.R[k],O=this.O[k],C=this.C[k],u=x-O[0],v=y-O[1],q=z-O[2];a+=w*(R[0]*u+R[1]*v+R[2]*q+C[0]-x);b+=w*(R[3]*u+R[4]*v+R[5]*q+C[1]-y);c+=w*(R[6]*u+R[7]*v+R[8]*q+C[2]-z)}out[0]=a;out[1]=b;out[2]=c}
  /* move the body to the bones, and take the cloth most of the way along: what is left is what makes it swing */
  ride(pose,up,all){const s=this.s,b=this.b,o=[0,0,0],f=all?1:b.ride||.86,dy=(up-s.lift)*f;this.bones(pose);s.lift=up;const m=s.c1.length/3;
    for(let k=0;k<m;k++){this.put(this.cw,k*4,this.c0,k*3,o);for(let c=0;c<3;c++)s.c1[k*3+c]=this.c0[k*3+c]+o[c]}
    if(b.legs&&pose&&this.ank)for(let k=0;k<m;k++){const y=this.c0[k*3+1],mid=this.c0[(k>>1)*6]+this.c0[(k>>1)*6+3];if(y>b.legs[2][1]-.005||b.up||Math.abs(mid)<.06)continue;/* shoes: flat on the ground, or tipped with the heel up */const q=mid>0?0:1,[a0,a1]=this.ank[q],t=pose.toe[q],c=Math.cos(t),n=Math.sin(t),u=y-a0[1],v=this.c0[k*3+2]-a0[2];s.c1[k*3]=this.c0[k*3]-a0[0]+a1[0];s.c1[k*3+1]=a1[1]+u*c-v*n;s.c1[k*3+2]=a1[2]+u*n+v*c}
    const x=s.x,O=s.o,D=this.D,W=this.W;if(dy)for(let i=1;i<s.n*3;i+=3){x[i]+=dy;O[i]+=dy}
    for(const i of this.li){this.put(W,i*4,s.X,i*3,o);for(let c=0;c<3;c++){const a=i*3+c,d=(o[c]-D[a])*f;D[a]=o[c];x[a]+=d;O[a]+=d}}}
  /* ---- the scene: off (slides off its rail) > wait (dressed, out of sight) > walk > stand; back (they are gone, it hangs again) */
  start(half,still){this.half=half;this.plan(half);this.pv=null;this.t=this.clk=0;this.still=still;this.phase=still?'dress':'off';this.from=this.at[0]}
  leave(){if(!this.phase||this.phase.startsWith('back'))return;this.phase=this.phase==='off'?'back0':'back';this.t=0;this.a0=this.at.slice();this.u0=this.s.lift}   // back0: it never got dressed
  reset(){this.phase='';this.k=0;this.at.fill(0);this.g=0;this.feet.forEach(f=>f[2]=9);if(this.rigid){this.s.base=this.s.lift=this.b0||this.s.base;return}this.bones(null);this.D.fill(0);this.s.c1.set(this.c0);this.s.lift=this.s.base}
  get busy(){return!!this.phase&&this.phase!=='stand'}
  pose(g){const n=this.n,b=this.b,amp=g<n-1?1:Math.max(0,1-(g-n+1)/1.5),A=amp*amp*(3-2*amp),q=this.on(this.gone(g)),c=Math.cos(Math.PI*g),d=Math.cos(Math.PI*(g+.5)),t=this.clk,idle=this.still?0:1;
    const sw=.016*c*A+.0035*Math.sin(t*.9)*idle,yaw=q[2]-(b.legs?.065:-.05)*d*A+.004*Math.sin(t*.6)*idle;this.at[0]=q[0]+Math.cos(q[2])*sw;this.at[1]=q[1]-Math.sin(q[2])*sw;this.at[2]=yaw;
    const up=this.up+(-.026+.013*Math.cos(2*Math.PI*g))*A+.0012*Math.sin(t*1.7)*idle,C=Math.cos(yaw),S=Math.sin(yaw),foot=[],toe=[];
    for(const k of[0,1]){const f=this.foot(k?-1:1,g),x=f[0]-this.at[0],z=f[1]-this.at[1],F=this.feet[k];F[0]=f[0];F[1]=f[1];F[2]=f[2];F[3]=f[3];if(b.legs){foot.push([x*C-z*S,b.legs[2][1]+this.up+f[2]-up,x*S+z*C]);toe.push(f[4]*A)}}
    const dn=b.down||0;return{up,foot,toe,arm:[-1,1].map(k=>{const f=k*d*A;return[f*.40,(.10+.26*Math.max(0,f))*A,dn]})}}
  force(dt){const p=this.at,v=this.pv||(this.pv=[p[0],p[1],0,0,0,0]),s=this.s,vx=(p[0]-v[0])/dt,vz=(p[1]-v[1])/dt,lim=q=>q<-2.6?-2.6:q>2.6?2.6:q;if(this.fresh){v[2]=vx;v[3]=vz;this.fresh=false}v[4]+=((vx-v[2])/dt-v[4])*.25;v[5]+=((vz-v[3])/dt-v[5])*.25;v[0]=p[0];v[1]=p[1];v[2]=vx;v[3]=vz;   // stopping swings the cloth on, walking leans it back
    const C=Math.cos(p[2]),S=Math.sin(p[2]),ax=lim(-v[4])*.85-vx*.22,az=lim(-v[5])*.85-vz*.22;s.swx=(this.sx||0)+ax*C-az*S;s.swz=(this.sz||0)+ax*S+az*C;s.hushT=.9;s.hush=0}
  step(dt,onStep){if(!this.phase)return;this.t+=dt;const s=this.s,t=this.t,ease=v=>{v=v<0?0:v>1?1:v;return v*v*(3-2*v)};
    if(this.phase==='off'){const u=Math.min(1,t/.5);this.at[0]=this.from+u*u*u*(this.half+.55);this.k=ease(t/.5);if(!this.rigid)this.force(dt);else s.swx=-u*3;if(u>=1)this.phase='dress'}
    else if(this.phase==='dress'){this.dress();this.t=0;this.k=1;this.phase=this.still?'stand':'wait'}
    else if(this.phase==='wait'){if(!this.rigid)s.hushT=.9;if(t>.12){this.phase='walk';this.t=0;this.fresh=true}}
    if(this.phase==='walk'){const left=this.n+.7-this.g,r=1.9*(left<1.8?.72+.28*left/1.8:1),was=this.g;this.g=Math.min(this.n+.7,was+dt*r);if(onStep&&Math.floor(was+.6)!==Math.floor(this.g+.6)&&this.g+.6<this.n+2)onStep(this.g>this.n-1?.6:1);this.wear();if(this.g>=this.n+.7){this.phase='stand';this.t=0}}
    else if(this.phase==='stand'){this.clk+=dt;this.wear()}
    else if(this.phase==='back'||this.phase==='back0'){const u=ease(t/.8),q=1-u;this.k=this.phase==='back0'?Math.min(this.k,q):q;for(let i=0;i<3;i++)this.at[i]=this.a0[i]*q;this.feet.forEach(f=>f[2]+=dt*3);
      if(this.phase==='back'){if(this.rigid)s.base=s.lift=this.b0+(this.up0-this.b0)*q;else{const p=this.pose0;s.hushT=.5;const mixv=(a,b)=>a.map((v,c)=>b[c]+(v-b[c])*q),b=this.b;this.ride(p&&{foot:p.foot.map((f,k)=>mixv(f,[b.legs[2][0]*(k?-1:1),b.legs[2][1],b.legs[2][2]])),toe:p.toe.map(v=>v*q),arm:p.arm.map(a=>mixv(a,[0,0,0]))},s.base+(this.u0-s.base)*q)}}
      if(u>=1)this.reset()}}
  dress(){const s=this.s;this.g=this.still?this.n+.7:0;if(this.rigid){this.b0=this.b0||s.base;this.up0=this.up;s.base=s.lift=this.up;s.place();this.wear();return}
    const hood=s.hw?s.hoodTo:0;s.grab=null;s.body=true;s.held=true;s.c1.set(this.c0);this.D.fill(0);s.place(this.up);if(hood){s.hoodTo=1;s.hood=.02}this.ride(this.pose0=this.pose(this.g),this.pose0.up,true);s.v.fill(0);s.todo=still_(this)}
  wear(){const p=this.pose(this.g),s=this.s;if(this.rigid){const a=Math.PI*this.g,A=Math.max(0,Math.min(1,this.n-this.g+.2));s.swx=3*Math.cos(a)*A;s.swz=-2.4*Math.sin(a)*A;return}this.ride(p,p.up);this.pose0=p;if(this.phase==='walk')this.force(1/60);else{s.swx=this.sx||0;s.swz=this.sz||0}}
}
const still_=w=>w.still?50:26;
