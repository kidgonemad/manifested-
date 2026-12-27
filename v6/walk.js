/* walk.js : the invisible person. On Concrete somebody you can't see drops from the rail wearing the piece, lands, walks a few
   steps towards you, spins once and stands there. Back to Hanging or Filled out they jump up to the rail again.
   Bottoms get hips and legs, tops get a chest and arms. The feet are planned first, step by step, and stay where they land;
   knees and elbows follow from that. The body inside the cloth (the capsules in cloth.js) moves with those bones and the cloth
   rides on it. The piece itself is computed on the spot: where it is on the slab is only a place and a turn (at), which live.js
   gives to the camera and the floor. Forces that come from moving (falling, landing, stopping, spinning) are added to the cloth.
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
  /* ---- the way: a short curve from under the rail, a little back in the picture, to the middle; then once round on the spot.
     Counted in steps (g): 0 is where they land, n where the walk ends, m = n + 4 where the turn ends */
  plan(room,from){const u0=-Math.max(.04,Math.min(.26,room)),v0=-1.15,ca=Math.cos(from),sa=Math.sin(from),x0=u0*ca+v0*sa,z0=v0*ca-u0*sa,y0=from+.75,q0=1.25,T0=[Math.sin(y0)*q0,Math.cos(y0)*q0],T1=[0,q0],P=[];let L=0;for(let i=0;i<=80;i++){const t=i/80,a=2*t*t*t-3*t*t+1,b=t*t*t-2*t*t+t,d=t*t*t-t*t,q=[a*x0+b*T0[0]+d*T1[0],a*z0+b*T0[1]+d*T1[1]];if(i)L+=Math.hypot(q[0]-P[i-1][0],q[1]-P[i-1][1]);P.push([q[0],q[1],L])}
    for(let i=0;i<=80;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(80,i+1)];P[i].push(Math.atan2(b[0]-a[0],b[1]-a[1]))}P[80][3]=0;this.P=P;this.L=L;this.n=Math.max(3,Math.round(L/.42));this.m=this.n+4;this.end=this.m+.7;this.len=L/this.n}
  on(s){const P=this.P;if(s<=0)return[P[0][0],P[0][1],P[0][3]];if(s>=this.L)return[0,0,0];let a=0,b=80;while(b-a>1){const m=a+b>>1;if(P[m][2]>s)b=m;else a=m}const t=(s-P[a][2])/(P[b][2]-P[a][2]||1);return[0,1,3].map(c=>P[a][c]+(P[b][c]-P[a][c])*t)}
  gone(g){const n=this.n;if(g<=-.4)return 0;if(g<1){const t=(g+.4)/1.4;return this.len*(3*t*t-2*t*t*t+1.4*(t*t*t-t*t))}if(g<=n-1)return this.len*g;const t=Math.min(1,(g-n+1)/1.7),h=t*t*t-2*t*t+t,e=t*t*(3-2*t);return this.len*(n-1+h*1.7+e)}   // how far the hips are after g steps: from a standstill, easing to a stop
  way(g){const q=this.on(this.gone(g)),t=Math.max(0,Math.min(1,(g-this.n+.3)/4.6));q[2]+=Math.PI*2*(t*.35+t*t*(3-2*t)*.65);return q}   // the hips: [x, z, turn]
  foot(sd,g){ // where that foot is on the slab: [x, z, heel off the ground, turn, toe up or down]
    const M=this.m,b=this.b,A=b.legs?b.legs[2]:[.12,0,-.03],even=i=>i%2===0;let i=Math.floor(g+1.4);if(even(i)!==(sd>0))i--;if(i>M+1){i=M+1;if(even(i)!==(sd>0))i--}
    const land=j=>{const q=this.way(j<=0?-1:j>=M?this.end:j),w=j<=0||j>=M?A[0]:b.wide||.10,z=A[2];return[q[0]+Math.cos(q[2])*sd*w+Math.sin(q[2])*z,q[1]-Math.sin(q[2])*sd*w+Math.cos(q[2])*z,q[2]]},ease=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)};
    const u=Math.max(0,Math.min(1,(g-i+1.4)/.8)),to=land(i);if(u>=1){const off=i>=M?0:ease(.28,.62,g-i)*(i>=this.n?.6:1);return[to[0]+Math.sin(to[2])*off*.035,to[1]+Math.cos(to[2])*off*.035,off*.055,to[2],off*.5]}
    const from=land(i-2),e=ease(0,1,u),q=1-u,h=i<2?0:i-2>=this.n?.6:1;return[from[0]+Math.sin(from[2])*.035*q*h+(to[0]-from[0])*e,from[1]+Math.cos(from[2])*.035*q*h+(to[1]-from[1])*e,.055*q*q*h+.075*Math.sin(Math.PI*u),from[2]+(to[2]-from[2])*e,.5*q*q*h-.30*Math.sin(Math.PI*Math.min(1,u*1.05))*u]}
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
  ride(pose,up,all,whole){const s=this.s,b=this.b,o=[0,0,0],f=all?1:b.ride||.86,dy=(up-s.lift)*(whole?1:f);this.bones(pose);if(whole&&s.tween>0&&s.l0)for(let i=1;i<s.n*3;i+=3)s.l0[i]+=dy;s.lift=up;const m=s.c1.length/3;
    for(let k=0;k<m;k++){this.put(this.cw,k*4,this.c0,k*3,o);for(let c=0;c<3;c++)s.c1[k*3+c]=this.c0[k*3+c]+o[c]}
    if(b.legs&&pose&&this.ank)for(let k=0;k<m;k++){const y=this.c0[k*3+1],mid=this.c0[(k>>1)*6]+this.c0[(k>>1)*6+3];if(y>b.legs[2][1]-.005||b.up||Math.abs(mid)<.06)continue;/* shoes: flat on the ground, or tipped with the heel up */const q=mid>0?0:1,[a0,a1]=this.ank[q],t=pose.toe[q],c=Math.cos(t),n=Math.sin(t),u=y-a0[1],v=this.c0[k*3+2]-a0[2];s.c1[k*3]=this.c0[k*3]-a0[0]+a1[0];s.c1[k*3+1]=a1[1]+u*c-v*n;s.c1[k*3+2]=a1[2]+u*n+v*c}
    const x=s.x,O=s.o,D=this.D,W=this.W;if(dy)for(let i=1;i<s.n*3;i+=3){x[i]+=dy;O[i]+=dy}
    for(const i of this.li){this.put(W,i*4,s.X,i*3,o);for(let c=0;c<3;c++){const a=i*3+c,d=(o[c]-D[a])*f;D[a]=o[c];x[a]+=d;O[a]+=d}}}
  /* ---- the scene: ready (still on the rail, the camera steps back, the slab appears far below) > fall > land > walk (and spin) > stand;
     crouch > jump > catch (the rail has it again). lift is how high the piece is, k how far the camera has gone over to
     the slab, sky how much higher than usual it looks, so that all of it stays in the picture. from: the side the camera looks from */
  start(room,from,still){if(this.phase&&this.phase!=='ready'){this.redo=[room,from,still];this.fill=true;return}   // on their way up: they come right back
    const s=this.s;this.redo=null;this.quit=false;this.plan(room,from);this.still=still;this.clk=0;this.lo=s.base;if(this.rigid)this.b0=this.lo;if(still){this.dress();return}
    this.go('ready');this.a0=this.at.slice();this.T=.75;if(!this.rigid&&!s.body){s.body=true;s.hang();this.T=1.35}s.grab=null}
  leave(fill){const p=this.phase;this.redo=null;this.fill=fill;if(!p)return;if(this.still){this.home();return}
    if(p==='catch'){if(!this.rigid&&fill!==this.s.body){this.s.body=fill;if(fill)this.s.hang()}}else if(p==='ready'){this.go('catch');this.from();this.lo0=0}else if(p==='fall')this.quit=true;else if(p!=='crouch'&&p!=='jump'){this.go('crouch');this.from()}}
  go(p){this.phase=p;this.t=0}
  from(){const w=v=>Math.atan2(Math.sin(v),Math.cos(v)),a=this.at;this.a0=[a[0],a[1],w(a[2])];a[2]=this.a0[2];this.u0=this.s.lift;this.k0=this.k;this.p0=this.pose0||this.rest();this.kick=null}
  home(){const s=this.s;if(!this.rigid){this.ride(null,s.base,true,true);s.body=this.fill}this.reset()}
  reset(){this.phase='';this.k=this.sky=0;this.at.fill(0);this.g=0;this.pose0=null;this.feet.forEach(f=>f[2]=9);if(this.rigid){this.s.base=this.s.lift=this.b0||this.s.base;return}this.bones(null);this.D.fill(0);this.s.c1.set(this.c0);this.s.lift=this.s.base}
  get busy(){return!!this.phase&&this.phase!=='stand'}
  get down(){return this.phase&&this.phase!=='jump'&&this.phase!=='catch'}   // there is a slab
  rest(){const b=this.b,A=b.legs&&b.legs[2];return{foot:A?[1,-1].map(k=>[A[0]*k,A[1],A[2]]):[],toe:A?[0,0]:[],arm:[[0,0,0],[0,0,0]]}}
  mix(p,q,u){const m=(a,b)=>a.map((v,c)=>v+(b[c]-v)*u);return{foot:p.foot.map((f,k)=>m(f,q.foot[k])),toe:m(p.toe,q.toe),arm:p.arm.map((a,k)=>m(a,q.arm[k]))}}
  /* one moment that is not walking: the pose, how high, and where the feet's shadows go */
  hold(pose,up,whole){const s=this.s,C=Math.cos(this.at[2]),S=Math.sin(this.at[2]),A=this.b.legs?this.b.legs[2]:[.12,0,-.03];this.feet.forEach((F,k)=>{const f=pose.foot[k]||[A[0]*(k?-1:1),0,A[2]],h=this.b.legs?f[1]-A[1]+up-this.up:Math.max(0,up-this.up);F[0]=this.at[0]+f[0]*C+f[2]*S;F[1]=this.at[1]-f[0]*S+f[2]*C;F[2]=this.phase==='catch'?9:Math.max(whole?.3:0,h);F[3]=this.at[2]});
    if(this.rigid){this.high(up);this.pose0=pose;return}this.ride(pose,up,false,whole);this.pose0=pose}
  high(y){const s=this.s;s.P[1]+=y-s.base;s.base=s.lift=y}   // the cuff hangs on a spring: it goes along at once
  /* in the air: legs drawn up (a) and arms out (o), or with the knees bent and the feet on the ground */
  air(a,up,o=a){const p=this.rest(),b=this.b,dn=b.down||0,low=Math.max(0,this.up-up);p.foot.forEach((f,k)=>{f[1]+=low+a*(k?.035:.075);f[2]+=a*(k?.02:.07);p.toe[k]=a*.55});p.arm=[0,1].map(k=>[o*.30-low*1.6,o*.45+low*1.8,dn-o*(b.down?.45:.38)-low*.5]);return p}
  pose(g){const n=this.n,M=this.m,b=this.b,cl=v=>Math.max(0,Math.min(1,v)),sm=v=>{v=cl(v);return v*v*(3-2*v)},A=sm((g+.4)/1.2)*(1-.55*sm(g-n+1))*sm((this.end-g)/1.5),q=this.way(g),c=Math.cos(Math.PI*g),d=Math.cos(Math.PI*(g+.5)),t=this.clk,idle=this.still?0:sm(t/1.5);
    const sw=.016*c*A+.0035*Math.sin(t*.9)*idle,yaw=q[2]-(b.legs?.065:-.05)*d*A+.004*Math.sin(t*.6)*idle;this.at[0]=q[0]+Math.cos(q[2])*sw;this.at[1]=q[1]-Math.sin(q[2])*sw;this.at[2]=yaw;
    const up=this.up+(-.026+.013*Math.cos(2*Math.PI*g))*A+.0012*Math.sin(t*1.7)*idle,C=Math.cos(yaw),S=Math.sin(yaw),foot=[],toe=[];
    for(const k of[0,1]){const f=this.foot(k?-1:1,g),x=f[0]-this.at[0],z=f[1]-this.at[1],F=this.feet[k];F[0]=f[0];F[1]=f[1];F[2]=f[2];F[3]=f[3];if(b.legs){foot.push([x*C-z*S,b.legs[2][1]+this.up+f[2]-up,x*S+z*C]);toe.push(f[4]*A)}}
    const dn=b.down||0,out=g>n-1?.22*sm(g-n+1)*sm((this.end-g)/1.8):0;return{up,foot,toe,arm:[-1,1].map(k=>{const f=k*d*A;return[f*.40,(.10+.26*Math.max(0,f))*A,dn-out]})}}   // the arms lift a little in the spin
  /* what moving does to the cloth: stopping swings it on, falling makes it light, landing heavy, spinning throws it outwards */
  force(dt){const p=this.at,s=this.s,lim=(q,m)=>q<-m?-m:q>m?m:q,K=this.kick||(this.kick={x:p[0],z:p[1],a:p[2],y:s.lift,vx:0,vz:0,w:0,vy:null,ax:0,az:0,al:0}),vx=(p[0]-K.x)/dt,vz=(p[1]-K.z)/dt,w=Math.atan2(Math.sin(p[2]-K.a),Math.cos(p[2]-K.a))/dt,vy=(s.lift-K.y)/dt;
    K.ax+=((vx-K.vx)/dt-K.ax)*.25;K.az+=((vz-K.vz)/dt-K.az)*.25;K.al+=((w-K.w)/dt-K.al)*.2;const ay=K.vy===null?0:lim((vy-K.vy)/dt,24)*.75;K.x=p[0];K.z=p[1];K.a=p[2];K.y=s.lift;K.vx=vx;K.vz=vz;K.w=w;K.vy=vy;
    const C=Math.cos(p[2]),S=Math.sin(p[2]),ax=lim(-K.ax,2.6)*.85-vx*.22,az=lim(-K.az,2.6)*.85-vz*.22;s.swx=(this.sx||0)+ax*C-az*S;s.swz=(this.sz||0)+ax*S+az*C;if(this.rigid)return;s.hushT=.9;s.hush=0;
    const o=Math.min(w*w,40)*.8*dt,l=lim(K.al,14)*.5*dt,y=-lim(ay,18)*dt,v=s.v,x=s.x;if(o>1e-4||Math.abs(l)>1e-4||Math.abs(y)>1e-4)for(let i=0;i<s.n*3;i+=3){const a=x[i],b=x[i+2];v[i]+=a*o-b*l;v[i+1]+=y;v[i+2]+=b*o+a*l}}
  step(dt,onStep){if(!this.phase)return;this.t+=dt;const s=this.s,ease=v=>{v=v<0?0:v>1?1:v;return v*v*(3-2*v)},mix=(a,b,u)=>a+(b-a)*u,G=9,H=.36,top=this.up+H,hit=k=>onStep&&onStep(k);let t=this.t;
    if(this.phase==='ready'){const u=ease(t/this.T),q=this.way(-1);if(!this.lo0){this.lo0=s.lift;this.k0=this.k}for(let i=0;i<3;i++)this.at[i]=mix(this.a0[i],q[i],u);this.k=mix(this.k0,1,u);this.sky=.38*u;this.hold(this.mix(this.rest(),this.air(.35,top),ease((t/this.T-.6)/.4)),mix(this.lo0,top,u),true);if(t>=this.T){this.lo0=0;this.go('fall');this.kick=null}}
    else if(this.phase==='fall'){const y=top-G*t*t/2,v=G*t;if(y>this.up){this.hold(this.air(mix(.35,.9,ease(t/.12))*(1-ease((t-.1)/.18)),y,mix(.35,1,ease(t/.26))),y);this.force(dt)}else{this.go('land');this.y=0;this.v=-Math.min(v,2.6);if(this.rigid)s.W[0]+=2.2;hit(1.7);t=0}}
    if(this.phase==='land'){const w=9;for(let i=0;i<4;i++){this.v+=(-w*w*this.y-1.4*w*this.v)*dt/4;this.y+=this.v*dt/4}this.hold(this.air(0,this.up+this.y,1-ease(t/.42)),this.up+this.y);this.force(dt);if(this.quit&&this.v>0){this.quit=false;this.go('jump');this.from()}else if(t>.62){this.go('walk');this.g=-.4;this.p1=this.pose0}}
    else if(this.phase==='walk'){const g=this.g;this.sky=.38*(1-ease((g+.4)/(this.n-.2)));const r=g<this.n-.6?1.85:g<this.m-.6?2.45:1.7;this.r=(this.r||1.85)+(r-(this.r||1.85))*.08;this.g=Math.min(this.end,g+dt*this.r);if(Math.floor(g+.6)!==Math.floor(this.g+.6)&&this.g+.6<this.m+2&&this.g>0)hit(this.g>this.n?.55:1);
      const p=this.pose(this.g),u=ease((this.g+.4)/.5);if(this.rigid){this.high(p.up);const a=Math.PI*this.g,A=Math.max(0,Math.min(1,this.n-this.g+.2));s.swx=3*Math.cos(a)*A;s.swz=-2.4*Math.sin(a)*A}else{const q=u<1?this.mix(this.p1,p,u):p;this.ride(q,mix(s.lift,p.up,u<1?.35:1));this.force(dt);this.pose0=q}if(this.g>=this.end)this.go('stand')}
    else if(this.phase==='stand'){this.clk+=dt;this.sky=0;const p=this.pose(this.end);if(this.rigid)this.high(p.up);else{this.ride(p,p.up);this.pose0=p;s.swx=this.sx||0;s.swz=this.sz||0}}
    else if(this.phase==='crouch'){this.sky*=.9;const u=ease(t/.28),y=mix(this.u0,this.up-.15,u);this.hold(this.mix(this.p0,this.air(0,y),u),y);this.force(dt);if(t>=.28){this.go('jump');this.from()}}
    else if(this.phase==='jump'){const u=Math.min(1,t/.40),q=u<.3?u*u/.3:1-(1-u)*(1-u)/.7,y=mix(this.u0,top,q),a=ease((y-this.up)/.24),o=.6*ease(t/.36);if(t-dt<=0)hit(.9);this.k=this.k0*(1-ease(t/1.0));this.sky=Math.max(this.sky*.9,.8*Math.max(0,y-this.up));this.turn(ease(t/1.0));this.hold(this.air(a,y,o),y);this.force(dt);if(u>=1){this.p2=this.pose0;this.t1=t;this.go('catch');this.u0=s.lift}}
    else if(this.phase==='catch'){if(!this.t1){this.t1=0;this.p2=this.p0}const v=ease((t+this.t1)/1.0),u=ease(t/.6);this.k=Math.min(this.k,this.k0*(1-v));this.turn(v);if(!this.rigid&&t>.45&&s.body&&!this.fill&&!this.redo)s.body=false;   // arms down first, then they let go
      this.hold(this.mix(this.p2,this.rest(),ease(t/.45)),mix(this.u0,this.lo,u),true);if(t+this.t1>=1.0&&t>=.6){const a=this.redo;this.t1=0;this.reset();if(a)this.start(...a)}}}
  turn(u){for(let i=0;i<3;i++)this.at[i]=this.a0[i]*(1-u)}
  dress(){const s=this.s;this.g=this.end;this.k=1;this.go('stand');if(this.rigid){this.b0=this.b0||s.base;s.base=s.lift=this.up;s.place();return}
    const hood=s.hw?s.hoodTo:0;s.grab=null;s.body=true;s.held=true;s.c1.set(this.c0);this.D.fill(0);s.place(this.up);if(hood){s.hoodTo=1;s.hood=.02}this.ride(this.pose0=this.pose(this.g),this.pose0.up,true);s.v.fill(0);s.todo=50}
}
