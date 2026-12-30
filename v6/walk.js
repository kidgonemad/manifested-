/* walk.js : the invisible person on Concrete. Somebody you can't see, a woman or a man (body.js), drops from the rail wearing the piece,
   lands, walks a few steps towards you, turns once and stands there. Back to Hanging or Filled out they jump up to the rail again.
   The feet are planned first, step by step, and stay where they land: a foot lands on its heel, lies flat, and rolls off over its ball.
   Hips, knees and elbows follow from that. The body inside the cloth (the cones in cloth.js) moves with those bones and the cloth rides
   on it. The piece itself is computed on the spot: where it is on the slab is only a place and a turn (at), which live.js gives to the
   camera and the floor. Forces that come from moving (falling, landing, stopping, turning) are added to the cloth.
   Lengths are metres in the piece's own space: y 0 is its lowest hem. up = how high that hem is above the slab when worn.
   The bracelet has nobody inside: Fall, at the end, lets it drop. */
/* how the two walk. n: steps from the rail to the middle, step: their length, pace: steps a second, dip: how far they sink into a step, thud: how suddenly.
   roll, yaw: how far the hips tip and turn, sway: how far the chest shifts over the standing foot, side: how much further than that the hips go (below 0: less).
   chest: the shoulders turn against the hips, lean: they tip towards the standing foot, round a point so far above the hips (over): she bends in the waist, he leans over as a whole.
   arm: swing, bend: elbows, soft: the forearm comes later, rest: a little more bent while standing, away: arms held off the body. out: toes point outwards. pose: she stands with the weight on one leg [shift, tip] */
const GAIT={w:{n:5,step:.43,pace:1.95,dip:.020,thud:0,roll:.062,yaw:.085,sway:.010,side:.012,chest:.040,lean:.028,over:.34,arm:.25,bend:.27,soft:.16,rest:.36,away:0,out:.04,pose:[.015,.045]},
            m:{n:4,step:.54,pace:1.66,dip:.036,thud:.4,roll:.022,yaw:.040,sway:.018,side:-.007,chest:.120,lean:.032,over:.04,arm:.36,bend:.17,soft:.04,rest:.10,away:.05,out:.17,pose:[0,0]}};
/* half the distance between the feet, walking, standing and turning, [her, him]. Wide legs need more room */
const APART={'':{go:[.047,.082],stand:[.080,.110],turn:[.120,.125]},'camo-shorts':{go:[.056,.090],stand:[.098,.125],turn:[.110,.130]},black:{go:[.088,.120],stand:[.130,.150],turn:[.130,.145]}};APART.grey=APART.black;
const EASE=v=>{v=v<0?0:v>1?1:v;return v*v*(3-2*v)},BETW=(a,b,v)=>EASE((v-a)/(b-a)),MIX=(a,b,u)=>a+(b-a)*u,LESS=(a,b)=>(a+b)/2-Math.hypot((a-b)/2,.0015);   // LESS: the smaller one, without a corner where they cross
const TALL=[.95,.76,.78,.80];   // see shots; the last one in metres: small pieces are not brought closer than that, and sleeves that swing out sideways in the turn need more
const BONES=12,CHEST=11;   // hips; thigh, shin, foot of side +; the same of side -; upper arm and forearm +; and -; chest. What follows none of them stays where the piece is
class Walker{
  constructor(s,w,who){this.s=s;this.w=w;this.rigid=false;this.at=[0,0,0];this.feet=[[0,0,9,0],[0,0,9,0]];this.phase='';this.t=this.clk=this.k=this.sky=this.near=0;
    this.R=Array.from({length:BONES},()=>[1,0,0,0,1,0,0,0,1]);this.O=Array.from({length:BONES},()=>[0,0,0]);this.C=Array.from({length:BONES},()=>[0,0,0]);this.build(who)}
  /* everything that depends on who it is: joints, which bone every cone and every point of the cloth follows */
  build(who){this.under=null;const s=this.s,w=this.w,P=Body.PEOPLE[who],F=Body.form(w,who),J=F.joints,N=P.leg,z0=Body.FITS[w].z,G=this.G=GAIT[who],i=who==='m'?1:0,q=P.foot,up=this.up=Body.up(w,who);this.who=who;this.next=null;
    const A=APART[w]||APART[''];this.wide=[A.go[i],A.stand[i],A.turn[i]];this.top=!!J.arms;   // a top is carried by the chest, trousers by the hips
    this.legs=J.legs||[[P.hipx,P.hip-up,z0-.002],[.083,N[2][0]-up,N[2][2]+z0],[.075,N[5][0]-up,N[5][2]+z0]];this.arms=J.arms||null;
    // the foot seen from the ankle: turned outwards by psi, heel and ball are balls it can stand on [forwards, height, radius]
    const ax=q[0]-0,az=q[2]-N[5][2],bx=q[4],bz=q[6]-N[5][2],psi=this.psi=Math.atan2(bx-ax,bz-az),f=(x,z)=>x*Math.sin(psi)+z*Math.cos(psi);this.heel=[f(ax,az),q[1],q[3]];this.ball=[f(bx,bz),q[5],q[7]];this.ank=N[5][0];
    this.hang=0;if(this.arms){const[S,E]=this.arms;this.hang=Math.max(0,Math.atan2(E[0]-S[0],S[1]-E[1])-.40)}   // sleeves that stand out in the photo hang down when somebody walks in them
    this.c0=s.me.c.slice();const c0=this.c0,m=s.cR.length/2,Y=this.Y=Float32Array.from(s.me.lay||s.now.lay||s.X),n=s.n,W=this.W=new Float32Array(n*BONES),cw=this.cw=new Float32Array(m*2*BONES),H=this.legs[0][1],K=this.legs[1][1];
    this.hips=y=>1-BETW(P.hip-up+.06,P.hip-up+.30,y);   // from the hips up to the ribs the trunk turns less and less with the hips
    for(let k=0;k<m*2;k++){const t=F.tag[k>>1],x=c0[k*3],y=c0[k*3+1],sd=c0[(k>>1)*6]+c0[(k>>1)*6+3]>0?0:3,a=k*BONES;
      if(t==='trunk'||t==='seat')cw[a]=this.hips(y);else if(t==='leg'){const v=y+up;cw[a+sd+(v>N[2][0]-.01?1:2)]=1}else if(t==='foot')cw[a+sd+3]=1;
      else if(t==='arm'){const j=(k>>1)-J.arm[0]>>1,o=sd?9:7;cw[a+o+(j||k&1?1:0)]=1}if(this.top){let v=0;for(let c=0;c<CHEST;c++)v+=cw[a+c];cw[a+CHEST]=1-v}}
    const isArm=k=>F.tag[k]==='arm',far=this.arms&&(([S,E])=>{const u=E.map((v,c)=>v-S[c]),L=Math.hypot(...u);return[(x,y,z)=>((Math.abs(x)-S[0])*u[0]+(y-S[1])*u[1]+(z-S[2])*u[2])/L,L]})(this.arms);
    for(let i=0;i<n;i++){const x=Y[i*3],y=Y[i*3+1],z=Y[i*3+2],a=i*BONES;let left=1;
      if(this.arms){let p=9,t=9;for(let k=0;k<m;k++){const d=s.cone(c0,k,x,y,z);if(isArm(k)){if(d<p)p=d}else if(d<t)t=d}const f=BETW(-.012,.02,t-p);if(f>0){const d=far[0](x,y,z),u=BETW(-.01,.09,d)*f,l=BETW(far[1]-.05,far[1]+.05,d),o=x>0?7:9;W[a+o]=u*(1-l);W[a+o+1]=u*l;left=1-u}}
      // trousers go with what is under them: hips, or the thigh that is nearer. The hem of a top lies on the thighs and goes along a little
      let th,r;if(this.top){th=.30*BETW(H-.02,H-.24,y);r=BETW(-.05,.05,x)}else{const d=[9,9,9];for(let k=0;k<m;k++){const t=F.tag[k],j=t==='leg'||t==='foot'?c0[k*6]+c0[k*6+3]>0?1:2:0;d[j]=Math.min(d[j],s.cone(c0,k,x,y,z))}th=y<K?1:BETW(-.02,.02,d[0]-Math.min(d[1],d[2]));r=BETW(-.02,.02,d[2]-d[1])}
      // the hollow of the knee needs a longer way to bend than the front, or the cloth folds up sharply there
      const kw=MIX(.07,.12,BETW(.01,-.03,z-this.legs[1][2])),lo=this.top?0:BETW(K+kw,K-kw,y),ft=this.top?0:.6*BETW(this.legs[2][1]-.01,this.legs[2][1]-.06,y);
      for(const[o,v]of[[1,r],[4,1-r]]){W[a+o]=left*th*(1-lo)*v;W[a+o+1]=left*th*lo*(1-ft)*v;W[a+o+2]=left*th*lo*ft*v}W[a]=left*(1-th)*this.hips(y)}
    for(let it=0;it<10;it++){const D=W.slice(),A=s.adj;for(let i=0;i<n;i++){let k=0;const S=[];for(let g=i*12;g<i*12+12;g++){const j=A[g];if(j<0)break;if(j<n){S.push(j*BONES);k++}}if(k)for(let c=0;c<BONES;c++){let a=0;for(const j of S)a+=D[j+c];W[i*BONES+c]=D[i*BONES+c]*.5+a/k*.5}}}   // no hard edge between a sleeve and its shoulder
    if(this.top)for(let i=0;i<n;i++){let v=0;for(let c=0;c<CHEST;c++)v+=W[i*BONES+c];W[i*BONES+CHEST]=1-v}
    this.li=[];for(let i=0;i<n;i++){let v=0;for(let c=0;c<BONES;c++)v+=W[i*BONES+c];if(v>.004)this.li.push(i)}
    this.F=new Float32Array(n);for(let i=0;i<n;i++){const a=i*BONES+7;this.F[i]=this.top?.88+.12*Math.min(1,(W[a]+W[a+1]+W[a+2]+W[a+3])*1.2):.96}   // how much of the way each point is taken along: a sleeve all the way, or a thin arm slips out of it
    this.D=new Float32Array(n*3);s.shift=new Float32Array(s.pin.length*3);
    // both arms: their cones, the forearm among them, and the points of the sleeve that go with it
    this.slip=[0,0];this.tries=[0,0];this.mend=this.loose=this.pulled=this.far=0;this.sleeve=this.arms?[7,9].map((o,j)=>{const k=[],p=[];for(let q=0;q<m;q++)if(isArm(q)&&(c0[q*6]+c0[q*6+3]>0?0:1)===j)k.push(q);for(let i=0;i<n;i++)if(W[i*BONES+o]+W[i*BONES+o+1]>.3)p.push(i);return{k,fore:k[1],p,low:p.filter(i=>W[i*BONES+o+1]>.7)}}):[];
    this.dip=null;this.flat=up;this.bones(null,up)}
  /* ---- the way: a short curve from under the rail, a little back in the picture, to the middle; then once round on the spot.
     Counted in steps (g): 0 is where they land, n where the walk ends, m = n + 6 where the turn ends */
  plan(room,from){const G=this.G,u0=-Math.max(.04,Math.min(.26,room)),ca=Math.cos(from),sa=Math.sin(from),y0=from+.45;let a=-.5,b=-4;
    const way=v0=>{const x0=u0*ca+v0*sa,z0=v0*ca-u0*sa,q=-v0*1.087,T=[Math.sin(y0)*q,Math.cos(y0)*q],P=[];let L=0;for(let i=0;i<=80;i++){const t=i/80,a=2*t*t*t-3*t*t+1,b=t*t*t-2*t*t+t,d=t*t*t-t*t,p=[a*x0+b*T[0],a*z0+b*T[1]+d*q];if(i)L+=Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1]);P.push([p[0],p[1],L])}return[P,L]};
    for(let i=0;i<16;i++){const m=(a+b)/2;if(way(m)[1]<G.n*G.step)a=m;else b=m}   // so far back that it takes them just their steps
    const[P,L]=way(b);for(let i=0;i<=80;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(80,i+1)];P[i].push(Math.atan2(b[0]-a[0],b[1]-a[1]))}P[80][3]=0;this.P=P;this.L=L;this.n=G.n;this.m=this.n+6;this.end=this.m+.7;this.len=L/this.n;this.x0=Math.abs(u0);this.z0=b;this.dip=this.deep();this.flat=LESS(this.up,this.room(-.4))}   // flat: how high they are with both feet on the ground, before the first step
  on(s){const P=this.P;if(s<=0)return[P[0][0],P[0][1],P[0][3]];if(s>=this.L)return[0,0,0];let a=0,b=80;while(b-a>1){const m=a+b>>1;if(P[m][2]>s)b=m;else a=m}const t=(s-P[a][2])/(P[b][2]-P[a][2]||1);return[0,1,3].map(c=>P[a][c]+(P[b][c]-P[a][c])*t)}
  gone(g){const n=this.n;if(g<=-.4)return 0;if(g<1){const t=(g+.4)/1.4;return this.len*(3*t*t-2*t*t*t+1.4*(t*t*t-t*t))}if(g<=n-1)return this.len*g;const t=Math.min(1,(g-n+1)/1.7),h=t*t*t-2*t*t+t,e=t*t*(3-2*t);return this.len*(n-1+h*1.7+e)}   // how far the hips are after g steps: from a standstill, easing to a stop
  way(g){const q=this.on(this.gone(g)),t=Math.max(0,Math.min(1,(g-this.n+.3)/6.6));q[2]+=Math.PI*2*(t*.35+t*t*(3-2*t)*.65);return q}   // the hips: [x, z, turn]
  /* where that foot is on the slab: [x, z, turn, tip, lift]. tip > 0: the heel is up and it stands on its ball, < 0: on its heel with the toes up */
  foot(sd,g){const M=this.m,n=this.n,az=this.legs[2][2],even=i=>i%2===0;let i=Math.floor(g+1.4);if(even(i)!==(sd>0))i--;if(i>M+1){i=M+1;if(even(i)!==(sd>0))i--}
    const land=j=>{const q=this.way(j<=0?-1:j>=M?this.end:j),w=j<=0||j>=M?this.wide[1]:j>n?this.wide[2]:this.wide[0],C=Math.cos(q[2]),S=Math.sin(q[2]);return[q[0]+C*sd*w+S*az,q[1]-S*sd*w+C*az,q[2]+sd*(j<=0||j>=M?this.G.out:this.G.out*.5)]},big=j=>j<=0?0:j>=M?0:j>=n?.45:1;
    const u=Math.max(0,Math.min(1,(g-i+1.4)/.8)),to=land(i),s=g-i,off=j=>j>=M?0:j===0||j===-1?.8:j>=n?.42:1;   // off: how far the heel comes up behind
    if(u>=1){const a=-.27*big(i)*(1-BETW(-.6,-.40,s)),b=Math.max(0,(s-.20)/.4);return[to[0],to[1],to[2],a+LIFT*off(i)*Math.pow(b,1.5),0]}
    const from=land(i-2),h=i<2?0:off(i-2),e=EASE(u),r=i<=n?.024*sd*Math.sin(Math.PI*u):0;return[from[0]+(to[0]-from[0])*e+Math.cos(to[2])*r,from[1]+(to[1]-from[1])*e-Math.sin(to[2])*r,from[2]+(to[2]-from[2])*e,LIFT*h*(1-BETW(0,.72,u)+(u<.3?3*u*(1-u/.3)**2:0))-.27*big(i)*BETW(.45,1,u),(i>=n?.028:.040)*Math.pow(Math.sin(Math.PI*Math.pow(u,.8)),1.4)]}
  /* a point of the foot, seen from the ankle's place on the ground [forwards, height], when it is tipped: round soles roll */
  tip(f,h,t){const p=t>0?this.ball:this.heel,c=Math.cos(t),s=Math.sin(t);return[p[0]+p[2]*t+(f-p[0])*c+(h-p[1])*s,p[1]+(h-p[1])*c-(f-p[0])*s]}
  /* how far the hips sink with both feet on the ground, so that the legs always reach them: found once by trying a whole step */
  low(g){const t=2*Math.PI*g;return(1-Math.cos(t+this.G.thud*(1-Math.cos(t))))/2}   // 0 in the middle of a step, 1 just after the next foot has landed
  deep(){let a=this.G.dip;for(let i=0;i<=40;i++){const g=1+i/40,c=this.low(g);if(c<.2)continue;const v=this.up-this.room(g);a=Math.max(a,(v-.010)/c)}return Math.min(a,.09)}
  reach(){const[h,k,a]=this.legs,d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);return(d(h,k)+d(k,a))*.997}
  // how high the hips can be so that both feet reach their places. A leg that is almost straight jerks at the knee, so they stay a little bent while walking
  room(g){let top=9;const l=this.reach()*(1-.004*Math.min(1,this.size(g)*2)),h=this.legs[0],p=this.sway_(g);for(const k of[0,1]){const sd=k?-1:1,f=this.foot(sd,g),t=this.tip(0,this.ank,f[3]),a=f[2]+sd*this.psi,x=f[0]+Math.sin(a)*t[0],z=f[1]+Math.cos(a)*t[0],C=Math.cos(p[2]),S=Math.sin(p[2]),cr=Math.cos(p[3]),sr=Math.sin(p[3]),hx=sd*h[0]*cr+.06*sr,X=p[0]+C*hx+S*h[2],Z=p[1]-S*hx+C*h[2],d=Math.min(l*.9,Math.hypot(X-x,Z-z));top=LESS(top,t[1]+f[4]+Math.sqrt(l*l-d*d)-h[1]-.06*(1-cr)-sd*h[0]*sr)}return top}
  size(g){return EASE((g+.4)/1.2)*(1-.6*EASE(g-this.n+1))*EASE((this.end-g)/1.5)}   // how big the movements are: they grow with the first step and get small in the turn
  ease_(g){return EASE((g-this.m+.9)/1.6)}   // she comes to stand with her weight on one leg
  sway_(g){const q=this.way(g),A=this.size(g),G=this.G,e=this.ease_(g),sw=(G.sway+G.side)*Math.cos(Math.PI*g)*A+G.pose[0]*e;return[q[0]+Math.cos(q[2])*sw,q[1]-Math.sin(q[2])*sw,q[2]-G.yaw*Math.cos(Math.PI*(g+.5))*A,G.roll*Math.cos(Math.PI*(g+.1))*A+G.pose[1]*e]}   // the hips while walking: [x, z, turn, roll]
  /* ---- bones: a turn and a shift for each, from how the piece hangs to now. pose=null: as it hangs */
  bones(pose,up){for(let k=0;k<BONES;k++){const R=this.R[k];R.fill(0);R[0]=R[4]=R[8]=1;this.O[k].fill(0);this.C[k].fill(0)}if(!pose)return;
    const set=(k,o,c,R)=>{for(let q=0;q<3;q++){this.O[k][q]=o[q];this.C[k][q]=c[q]}if(R)for(let q=0;q<9;q++)this.R[k][q]=R[q]},go=(k,p)=>{const R=this.R[k],O=this.O[k],C=this.C[k],x=p[0]-O[0],y=p[1]-O[1],z=p[2]-O[2];return[0,1,2].map(c=>R[c*3]*x+R[c*3+1]*y+R[c*3+2]*z+C[c])};   // turn round o, then put o at c
    const unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],frame=(a,f)=>{const y=unit(a),x=unit(cross(y,f));return[x,y,cross(x,y)]},turn=(A,B)=>{const R=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)R.push(B[0][r]*A[0][c]+B[1][r]*A[1][c]+B[2][r]*A[2][c]);return R};
    const[px,roll,yaw]=pose.hip,cr=Math.cos(roll),sr=Math.sin(roll),cy=Math.cos(yaw),sy=Math.sin(yaw),mid=[0,this.legs[0][1]+.06,this.legs[0][2]];set(0,mid,[mid[0]+px,mid[1],mid[2]],[cy*cr,-cy*sr,sy,sr,cr,0,-sy*cr,sy*sr,cy]);
    for(const sd of[1,-1]){const o=sd>0?1:4,[h0,k0,a0]=this.legs.map(q=>[q[0]*sd,q[1],q[2]]),f=pose.foot[sd>0?0:1],h=go(0,h0),l1=Math.hypot(h0[0]-k0[0],h0[1]-k0[1],h0[2]-k0[2]),l2=Math.hypot(k0[0]-a0[0],k0[1]-a0[1],k0[2]-a0[2]),ps=sd*this.psi;
      const th=f[2]+ps,t=this.tip(0,this.ank,f[3]),a=[f[0]+Math.sin(th)*t[0],t[1]+f[4]-up,f[1]+Math.cos(th)*t[0]],knee=(h,a,y,o)=>{const d=[a[0]-h[0],a[1]-h[1],a[2]-h[2]],l=Math.hypot(...d),D=Math.min(l,(l1+l2)*.9995),u=d.map(v=>v/l),m=(D*D+l1*l1-l2*l2)/2/D,b=Math.sqrt(Math.max(0,l1*l1-m*m)),g=[Math.sin(y),0,Math.cos(y)],e=g[0]*u[0]+g[2]*u[2],F=unit(g.map((v,c)=>v-e*u[c]));if(o){const q=[o[0]*Math.cos(y)+o[2]*Math.sin(y),o[1],o[2]*Math.cos(y)-o[0]*Math.sin(y)].map((v,c)=>v+F[c]*b),i=q[0]*u[0]+q[1]*u[1]+q[2]*u[2],w=unit(q.map((v,c)=>v-i*u[c]));return[0,1,2].map(c=>h[c]+u[c]*m+w[c]*b)}return[0,1,2].map(c=>h[c]+u[c]*m+F[c]*b)};   // o: the knee does not lie quite in front of the line from hip to ankle
      const r=knee(h0,a0,0),k=knee(h,a,f[2]*.5+yaw*.5,k0.map((v,c)=>v-r[c])),dir=y=>[Math.sin(y),0,Math.cos(y)],sub=(p,q)=>p.map((v,c)=>v-q[c]);
      set(o,h0,h,turn(frame(sub(k0,h0),dir(0)),frame(sub(k,h),dir(f[2]*.5+yaw*.5))));set(o+1,k0,k,turn(frame(sub(a0,k0),dir(0)),frame(sub(a,k),dir(f[2]*.85))));
      const c=Math.cos(f[3]),s=Math.sin(f[3]),C=Math.cos(th),S=Math.sin(th),cp=Math.cos(ps),sp=Math.sin(ps);   // the foot: turned back by its own angle, tipped, turned to where it points
      const M=[[cp,0,-sp],[-s*sp,c,-s*cp],[c*sp,s,c*cp]];set(o+2,a0,a,[0,1,2].map(i=>C*M[0][i]+S*M[2][i]).concat(M[1],[0,1,2].map(i=>-S*M[0][i]+C*M[2][i])))}
    if(this.top){const[a,x]=pose.chest,c=Math.cos(a),q=Math.sin(a),o=[0,mid[1]+this.G.over,mid[2]];set(CHEST,o,[x,o[1],o[2]],[c,-q,0,q,c,0,0,0,1])}   // the chest tips to one side and shifts against the hips
    if(this.arms)for(const sd of[1,-1]){const[S,E]=this.arms.map(q=>[q[0]*sd,q[1],q[2]]),o=sd>0?7:9,[f,e,d]=pose.arm[sd>0?0:1],R=(ax,az)=>{const c=Math.cos(ax),s=Math.sin(ax),C=Math.cos(az),Z=Math.sin(az);return[C,-Z,0,c*Z,c*C,-s,s*Z,s*C,c]};set(o,S,go(CHEST,S),R(-f,-d*sd));set(o+1,E,go(o,E),R(-f-e,-d*sd))}}
  put(W,i,X,j,out){let a=0,b=0,c=0;const x=X[j],y=X[j+1],z=X[j+2];for(let k=0;k<BONES;k++){const w=W[i+k];if(w<.001)continue;const R=this.R[k],O=this.O[k],C=this.C[k],u=x-O[0],v=y-O[1],q=z-O[2];a+=w*(R[0]*u+R[1]*v+R[2]*q+C[0]-x);b+=w*(R[3]*u+R[4]*v+R[5]*q+C[1]-y);c+=w*(R[6]*u+R[7]*v+R[8]*q+C[2]-z)}out[0]=a;out[1]=b;out[2]=c}
  /* move the body to the bones, and take the cloth most of the way along: what is left is what makes it swing */
  ride(pose,up,all,whole){const s=this.s,o=[0,0,0],F=this.F,f=all||whole?1:this.top?.88:.96,u0=s.lift,dy=(up-u0)*f;this.bones(pose,up);if(whole&&s.tween>0&&s.l0)for(let i=1;i<s.n*3;i+=3)s.l0[i]+=dy;s.lift=up;const m=s.c1.length/3;
    for(let k=0;k<m;k++){this.put(this.cw,k*BONES,this.c0,k*3,o);for(let c=0;c<3;c++)s.c1[k*3+c]=this.c0[k*3+c]+o[c]}
    const w=s.now.w;s.pin.forEach((i,k)=>{this.put(this.W,i*BONES,w,k*3,o);for(let c=0;c<3;c++)s.shift[k*3+c]=o[c]});   // the waistband hangs on the hips and goes with them
    const x=s.x,O=s.o,D=this.D,W=this.W;if(up!==u0)for(let i=0;i<s.n;i++){const d=f===1?dy:(up-u0)*F[i];x[i*3+1]+=d;O[i*3+1]+=d}
    for(const i of this.li){this.put(W,i*BONES,this.Y,i*3,o);for(let c=0;c<3;c++){const a=i*3+c,d=(o[c]-D[a])*(all?1:F[i]);D[a]=o[c];x[a]+=d;O[a]+=d}}}
  /* an arm that has come out of its sleeve, because somebody pulled hard, has the whole sleeve on one side of it. For a moment it gets as thin as a stick,
     the sleeve goes back round it, and it gets its size again. The same when a fold of the sleeve has caught behind the arm:
     standing, it then lies 9 cm and more from its place, and never more than 5 when nobody has pulled */
  back(dt){const s=this.s,N=s.now.r,R=s.me&&s.me.r,x=s.x,O=s.o,L=s.lift;if(s.was){this.slip.fill(0);this.mend=0}if(!R||s.was||s.tween>0||!s.body)return;this.whole(dt,N,R);if(this.mend)return;this.sleeve.forEach(({k,fore,p,low},j)=>{let t=this.slip[j];if(low.length<12)return;
    if(t<=.15){const a=fore*6,C=s.c1,b=[C[a+3]-C[a],C[a+4]-C[a+1],C[a+5]-C[a+2]],l=b[0]*b[0]+b[1]*b[1]+b[2]*b[2],S=[0,0,0];for(const i of low){const u=[x[i*3]-C[a],x[i*3+1]-L-C[a+1],x[i*3+2]-C[a+2]],h=(u[0]*b[0]+u[1]*b[1]+u[2]*b[2])/l,q=u.map((v,c)=>v-b[c]*h),d=Math.hypot(...q)||1;for(let c=0;c<3;c++)S[c]+=q[c]/d}
      let far=0;if(this.phase==='stand')for(const i of p){const a=i*3;if(Math.hypot(x[a]-this.Y[a]-this.D[a],x[a+1]-this.Y[a+1]-this.D[a+1]-L,x[a+2]-this.Y[a+2]-this.D[a+2])>.07)far++}
      const off=Math.hypot(...S)/low.length>.75||far>20;if(!off||s.grab)this.tries[j]=0;t=off&&!s.grab&&this.tries[j]<4?t+dt:0}else{t+=dt;const u=1-EASE((t-.5)/.35);for(const q of k)for(const e of[q*2,q*2+1])N[e]=MIX(R[e],Math.min(.006,R[e]),u*EASE((t-.15)/.1));for(const i of p)for(let c=0;c<3;c++){const a=i*3+c,d=(this.Y[a]+this.D[a]+(c===1?L:0)-x[a])*.35*u;x[a]+=d;O[a]+=d;s.v[a]*=1-.35*u}if(t>.85){t=0;this.tries[j]++}}
    this.slip[j]=t})}
  /* after a hard pull anything can hang wrong: a hem over the arm, a leg of the pants beside the leg. Before the first pull it is remembered how far the cloth
     lies from where the body puts it (far, the 2 % that lie farthest). If it has not come back near that by itself, the body gets thin for a moment and the piece goes back to its place */
  whole(dt,N,R){const s=this.s,x=s.x,n=s.p.ns,L=s.lift,Y=this.Y,D=this.D,d=i=>{const a=i*3;return Math.hypot(x[a]-Y[a]-D[a],x[a+1]-Y[a+1]-D[a+1]-L,x[a+2]-Y[a+2]-D[a+2])};
    if(this.mend){const t=this.mend+=dt,u=1-EASE((t-.5)/.35),k=.35*u*EASE(t/.3);for(let e=0;e<R.length;e++)N[e]=MIX(R[e],Math.min(.006,R[e]),u*EASE(t/.15));
      for(let i=0;i<s.n;i++)for(let c=0;c<3;c++){const a=i*3+c,q=(Y[a]+D[a]+(c===1?L:0)-x[a])*k;x[a]+=q;s.o[a]+=q;s.v[a]*=1-k}if(t>.85){this.mend=0;this.loose=0;this.slip.fill(0)}return}
    if(this.phase!=='stand')return;if(s.grab){this.loose=0;this.pulled=3;return}
    if(!this.pulled){if(!this.far){const q=new Float32Array(n);for(let i=0;i<n;i++)q[i]=d(i);q.sort();this.far=q[Math.floor(n*.98)]}return}
    if((this.loose+=dt)<.7||!this.far)return;let k=0;for(let i=0;i<n;i++)if(d(i)>this.far+.04)k++;if(k>n*.02&&--this.pulled)this.mend=dt;else if(this.loose>3)this.pulled=0}
  /* cords that hang over pockets which are part of the cloth (the shorts): in a walk they would swing in under the edge of a pocket and disappear. So they go along with the cloth below them and keep only a little swing of their own */
  laces(){const s=this.s,T=s.tie;if(!T||!T.length||s.pm)return;const Y=this.Y,x=s.x,o=s.o,ns=s.p.ns;
    if(!this.under)this.under=T.map(([i])=>{let b=0,e=9;for(let j=0;j<ns;j++){const d=(Y[i*3]-Y[j*3])**2+(Y[i*3+1]-Y[j*3+1])**2+(Y[i*3+2]-Y[j*3+2])**2;if(d<e){e=d;b=j}}return b});
    for(let k=0;k<T.length;k++){const a=T[k][0]*3,b=this.under[k]*3;for(let c=0;c<3;c++){const d=x[b+c]+Y[a+c]-Y[b+c]+(c===2?.012*Math.min(1,T[k][1]/6):0)-x[a+c];x[a+c]+=d*.16;o[a+c]+=d*.15}}}
  /* ---- the scene: ready (still on the rail, the camera steps back, the slab appears far below) > fall > land > walk (and turn) > stand;
     crouch > jump > catch (the rail has it again). lift is how high the piece is, k how far the camera has gone over to the slab, near how far
     from the picture of the drop to the one of standing, sky how much higher it looks for a moment. from: the side the camera looks from */
  start(room,from,still){if(this.phase&&this.phase!=='ready'){this.redo=[room,from,still];this.fill=true;return}   // on their way up: they come right back
    const s=this.s;this.redo=null;this.quit=false;this.plan(room,from);this.still=still;this.clk=0;this.near=this.sky=0;this.lo=s.base;this.sleeves(true);if(still){this.dress();return}
    this.go('ready');this.a0=this.at.slice();this.T=.9;this.lo0=null;if(!s.body){s.body=true;s.hang();this.T=1.35}s.grab=null}
  leave(fill){const p=this.phase;this.redo=null;this.fill=fill;if(!p)return;if(this.still){this.home();return}
    if(p==='catch'){if(fill!==this.s.body){this.s.body=fill;if(fill)this.s.hang()}}else if(p==='ready'){this.go('catch');this.from();this.lo0=null}else if(p==='fall')this.quit=true;else if(p!=='crouch'&&p!=='jump'){this.go('crouch');this.from()}}
  // the other person: this one jumps up, on the rail they change places, and the other one comes down
  swap(who,again){if(!this.phase)return;this.next=who;if(this.still){this.home();this.start(...again);return}const p=this.phase;if(p!=='crouch'&&p!=='jump'&&p!=='catch'&&!this.quit)this.leave(true);this.redo=again;this.fill=true}
  sleeves(on){const s=this.s,r=s.p.roll;if(!r)return;if(on&&!this.cuffs){this.cuffs=s.rollTo.slice();for(const i of[0,1])if(s.rollTo[i]<PUSH)s.rollTo[i]=PUSH}else if(!on&&this.cuffs){for(const i of[0,1])if(s.rollTo[i]===PUSH)s.rollTo[i]=this.cuffs[i];this.cuffs=null}}   // long sleeves would hide the hands: whoever wears it pushes them up to the wrists
  go(p){this.phase=p;this.t=0}
  from(){const w=v=>Math.atan2(Math.sin(v),Math.cos(v)),a=this.at;this.a0=[a[0],a[1],w(a[2])];a[2]=this.a0[2];this.u0=this.s.lift;this.k0=this.k;this.p0=this.pose0||this.rest(this.u0);this.kick=null}
  home(){const s=this.s;this.ride(null,s.base,true,true);s.body=this.fill;this.reset()}
  reset(){const s=this.s;this.phase='';this.k=this.sky=this.near=0;this.at.fill(0);this.g=0;this.pose0=null;this.feet.forEach(f=>f[2]=9);this.sleeves(false);this.bones(null);this.D.fill(0);s.shift.fill(0);this.slip.fill(0);this.tries.fill(0);this.mend=this.loose=this.pulled=this.far=0;if(s.me&&!s.was)s.now.r.set(s.me.r);s.c1.set(this.c0);s.lift=s.base;
    const n=this.next;this.next=null;if(n&&n!==this.who&&s.me){s.dress(n,this.still);this.build(n)}}
  get busy(){return!!this.phase&&this.phase!=='stand'}
  get down(){return this.phase&&this.phase!=='jump'&&this.phase!=='catch'}   // there is a slab
  /* a pose: foot: where each foot is, seen from the piece [x, z, turn, tip, height above the slab]; hip: [shift, roll, turn]; arm: [forwards, elbow, down] */
  rest(up){const a=this.legs[2];return{foot:[1,-1].map(k=>[a[0]*k,a[2],0,0,up-this.up]),hip:[0,0,0],chest:[0,0],arm:[[0,0,0],[0,0,0]]}}
  mix(p,q,u){const m=(a,b)=>a.map((v,c)=>v+(b[c]-v)*u);return{foot:p.foot.map((f,k)=>m(f,q.foot[k])),hip:m(p.hip,q.hip),chest:m(p.chest,q.chest),arm:p.arm.map((a,k)=>m(a,q.arm[k]))}}
  /* one moment that is not walking: the pose, how high, and where the feet's shadows go */
  hold(pose,up,whole){const C=Math.cos(this.at[2]),S=Math.sin(this.at[2]);this.feet.forEach((F,k)=>{const f=pose.foot[k];F[0]=this.at[0]+f[0]*C+f[1]*S;F[1]=this.at[1]-f[0]*S+f[1]*C;F[2]=this.phase==='catch'?9:Math.max(whole?.3:0,f[4]);F[3]=this.at[2]+f[2]});this.ride(pose,up,false,whole);this.pose0=pose}
  /* in the air: legs drawn up (a) and arms out (o), or with the knees bent and the feet on the ground */
  air(a,up,o=a){const low=Math.max(0,this.flat-up),high=Math.max(0,up-this.flat),w=this.wide[1],z=this.legs[2][2];return{foot:[0,1].map(k=>[(k?-1:1)*w,z+a*(k?.02:.07),(k?-1:1)*this.G.out,a*.5,high+a*(k?.035:.075)]),hip:[0,0,0],chest:[0,0],arm:[0,1].map(k=>[o*.22-low*1.3,o*.35+low*1.7,this.hang-o*(this.hang?.42:.22)-low*.4])}}
  pose(g){const n=this.n,G=this.G,A=this.size(g),q=this.way(g),c=Math.cos(Math.PI*g),d=Math.cos(Math.PI*(g+.5)),t=this.clk,idle=this.still?0:EASE(t/1.5),h=this.sway_(g),o=.0022*Math.sin(t*.8)*idle,at=this.at;
    const e=this.ease_(g);if(this.top){const sw=G.sway*c*A+G.pose[0]*e+o;at[0]=q[0]+Math.cos(q[2])*sw;at[1]=q[1]-Math.sin(q[2])*sw;at[2]=q[2]+G.chest*d*A}else{at[0]=h[0]+Math.cos(q[2])*o;at[1]=h[1]-Math.sin(q[2])*o;at[2]=h[2]}
    let up=this.up-(.010+this.dip*this.low(g))*Math.min(1,A*1.2)*(1-.6*EASE(g-n+1))+.0008*Math.sin(t*1.6)*idle;up=LESS(up,this.room(g));
    const C=Math.cos(at[2]),S=Math.sin(at[2]),foot=[];for(const k of[0,1]){const f=this.foot(k?-1:1,g),x=f[0]-at[0],z=f[1]-at[1],F=this.feet[k],a=f[2]+(k?-1:1)*this.psi,e=this.tip(0,0,f[3]);F[0]=f[0]+Math.sin(a)*e[0];F[1]=f[1]+Math.cos(a)*e[0];F[2]=Math.max(0,e[1])+f[4];F[3]=f[2];foot.push([x*C-z*S,x*S+z*C,f[2]-at[2],f[3],f[4]])}
    const out=g>n-1?.16*EASE(g-n+1)*EASE((this.end-g)/1.8):0;   // the arms lift a little in the turn
    const s=Math.cos(Math.PI*(g+.5-G.soft));return{up,foot,hip:this.top?[G.side*c*A,h[3],h[2]-at[2]]:[0,h[3],0],chest:[-G.lean*c*A-G.pose[1]*.4*e,-G.pose[0]*.7*e],arm:[-1,1].map(k=>{const f=k*d*A;return[.04+f*G.arm,G.bend*(.6+.4*A)+G.rest*(1-A)+.24*Math.max(0,k*s*A),this.hang-out-G.away*(.4+.6*A)]})}}
  /* what moving does to the cloth: stopping swings it on, falling makes it light, landing heavy, turning throws it outwards */
  force(dt){const p=this.at,s=this.s,lim=(q,m)=>q<-m?-m:q>m?m:q,K=this.kick||(this.kick={x:p[0],z:p[1],a:p[2],y:s.lift,vx:0,vz:0,w:0,vy:null,ax:0,az:0,al:0}),vx=(p[0]-K.x)/dt,vz=(p[1]-K.z)/dt,w=Math.atan2(Math.sin(p[2]-K.a),Math.cos(p[2]-K.a))/dt,vy=(s.lift-K.y)/dt;
    K.ax+=((vx-K.vx)/dt-K.ax)*.25;K.az+=((vz-K.vz)/dt-K.az)*.25;K.al+=((w-K.w)/dt-K.al)*.2;const ay=K.vy===null?0:lim((vy-K.vy)/dt,24)*.75;K.x=p[0];K.z=p[1];K.a=p[2];K.y=s.lift;K.vx=vx;K.vz=vz;K.w=w;K.vy=vy;
    const C=Math.cos(p[2]),S=Math.sin(p[2]),ax=lim(-K.ax,2.6)*.85-vx*.22,az=lim(-K.az,2.6)*.85-vz*.22;s.swx=(this.sx||0)+ax*C-az*S;s.swz=(this.sz||0)+ax*S+az*C;s.hushT=.9;s.hush=0;
    const o=Math.min(w*w,40)*.8*dt,l=lim(K.al,14)*.5*dt,y=-lim(ay,18)*dt,v=s.v,x=s.x;if(o>1e-4||Math.abs(l)>1e-4||Math.abs(y)>1e-4){const H=s.hw&&s.hood>0?s.hw:null;/* a hood that lies on the back stays there, it isn't thrown over the head */for(let i=0;i<s.n*3;i+=3){const a=x[i],b=x[i+2],f=H?1-.9*s.hood*(H[i/3]||0):1;v[i]+=(a*o-b*l)*f;v[i+1]+=y>0?y*f:y;v[i+2]+=(b*o+a*l)*f}}}
  step(dt,onStep){if(!this.phase)return;this.t+=dt;this.back(dt);const s=this.s,G=9,top=this.up+RISE,hit=k=>onStep&&onStep(k);let t=this.t;
    if(this.phase==='ready'){const u=EASE(t/this.T),q=this.way(-1);if(this.lo0===null){this.lo0=s.lift;this.k0=this.k}for(let i=0;i<3;i++)this.at[i]=MIX(this.a0[i],q[i],u);this.k=MIX(this.k0,1,u);const y=MIX(this.lo0,top,u);this.hold(this.mix(this.rest(y),this.air(.35,top),EASE(EASE((t/this.T-.5)/.5))),y,true);if(t>=this.T&&!(s.tween>0)&&s.wear>=1&&!s.was||t>4){this.lo0=null;this.go('fall');this.kick=null}}
    else if(this.phase==='fall'){const y=top-G*t*t/2,v=G*t;if(y>this.flat){this.hold(this.air(.35*(1-EASE(t/.25))+.35*Math.pow(Math.sin(Math.PI*Math.min(1,t/.26)),2),y,MIX(.35,1,EASE(t/.26))),y);this.force(dt)}else{this.go('land');this.y=0;this.v=-Math.min(v,2.6);hit(1.7);t=0}}
    if(this.phase==='land'){const w=9;for(let i=0;i<4;i++){this.v+=(-w*w*this.y-(this.v>0?2:1.4)*w*this.v)*dt/4;this.y+=this.v*dt/4}this.hold(this.air(0,this.flat+this.y,1-EASE(t/.42)),this.flat+this.y);this.force(dt);if(this.quit&&this.v>0){this.quit=false;this.go('jump');this.from()}else if(t>.62){this.go('walk');this.g=-.4;this.p1=this.pose0}}
    else if(this.phase==='walk'){const g=this.g,P=this.G.pace,r=P*(g<this.n-.6?1:g<this.m-.6?1.32:.92);this.near=EASE((g+.4)/(this.n+.6));this.r=(this.r||P)+(r-(this.r||P))*.08;this.g=Math.min(this.end,g+dt*this.r);if(Math.floor(g+.6)!==Math.floor(this.g+.6)&&this.g+.6<this.m+2&&this.g>0)hit((this.g>this.n?.55:1)*(1+(this.G.thud?.15:-.2)));
      const p=this.pose(this.g),u=EASE((this.g+.4)/.5),q=u<1?{...this.mix(this.p1,p,u),foot:p.foot}:p;this.ride(q,Math.min(p.up,MIX(s.lift,p.up,u<1?.35:1)));this.force(dt);this.pose0=q;if(this.g>=this.end)this.go('stand')}
    else if(this.phase==='stand'){this.clk+=dt;this.near=1+(this.top?EASE((this.clk-.3)/1.9):0);const p=this.pose(this.end);this.ride(p,p.up);this.pose0=p;s.swx=this.sx||0;s.swz=this.sz||0}
    else if(this.phase==='crouch'){const u=EASE(t/.28),y=MIX(this.u0,this.up-.15,u);this.hold({...this.mix(this.p0,this.air(0,y),u),foot:this.p0.foot},y);this.force(dt);if(t>=.28){this.go('jump');this.from()}}
    else if(this.phase==='jump'){const u=Math.min(1,t/.40),q=u<.3?u*u/.3:1-(1-u)*(1-u)/.7,y=MIX(this.u0,top,q),a=EASE((y-this.flat)/.24),o=.6*EASE(t/.36);if(t-dt<=0)hit(.9);this.k=this.k0*(1-EASE(t/1.0));this.sky=Math.max(0,y-this.up)*.9;this.turn(EASE(t/1.0));this.hold(this.mix({...this.p0,foot:y<this.flat?this.p0.foot:this.p0.foot.map(f=>[...f.slice(0,4),y-this.flat])},this.air(a,y,o),BETW(this.flat-.02,this.flat+.10,y)),y);this.force(dt);if(u>=1){this.p2=this.pose0;this.t1=t;this.go('catch');this.u0=s.lift}}
    else if(this.phase==='catch'){if(!this.t1){this.t1=0;this.p2=this.p0}const v=EASE((t+this.t1)/1.0),u=EASE(t/.6),y=MIX(this.u0,this.lo,u);this.k=Math.min(this.k,this.k0*(1-v));this.turn(v);if(t>.45&&s.body&&!this.fill&&!this.redo)s.body=false;   // arms down first, then they let go
      this.hold(this.mix(this.p2,this.rest(y),EASE(t/.45)),y,true);this.sky*=.93;if(t+this.t1>=1.0&&t>=.6){const a=this.redo;this.t1=0;this.reset();if(a)this.start(...a)}}}
  turn(u){for(let i=0;i<3;i++)this.at[i]=this.a0[i]*(1-u)}
  dress(){const s=this.s;this.g=this.end;this.k=1;this.near=this.top?2:1;this.clk=9;this.go('stand');if(s.roll)s.roll=s.rollTo.slice();
    const hood=s.hw?s.hoodTo:0;s.grab=null;s.body=true;s.held=true;s.c1.set(this.c0);this.D.fill(0);s.place(this.up);if(hood){s.hoodTo=1;s.hood=.02}this.ride(this.pose0=this.pose(this.g),this.pose0.up,true);s.v.fill(0);s.todo=90}
  /* the pictures the camera goes between: the drop, the whole person with their feet, and for a top, once they stand, closer, with the slab still in
     the picture: how far it tips down, and what has to be seen: [side, height, towards you] */
  // on a phone held upright the buttons take the lower third, and with the feet above them a hoodie was half as big as filled out. There the picture goes by the piece: it fills this part of the free height
  // when it comes down, while it walks and when it stands. The feet are then behind the buttons, long pants reach the slab and are seen down to it as before.
  // And it goes along with whoever walks, instead of waiting for them in front: they are as big from the first step on. m: room for arms that swing, his swing out further
  shots(half,low,tall){const T=this.s.top,h=T+.03,b=this.up+h,k=half+.03,q=this.s.p;
    if(tall){const n=Math.min(1,this.near),z=this.at[1],m=k+(this.top?this.who==='m'?q.zip?.08:.05:.02:0),x=this.x0*(1-n)+m,L=(f,v,q)=>Math.max(v,b-Math.max(T/f,q||TALL[3]));const p=this.top?.25:.15;return[{p,see:[[x,b+RISE*(1-EASE(n*5)),z-.12],[x,b,z+.12],[x,L(TALL[0],0),z+.16]]},{p,see:[[m,b,z-.12],[m,b,z+.12],[m,L(this.top?TALL[1]:TALL[2],-.02,q.roll?1.42:q.zip?1.05:0),z+.16]]},...(this.top?[{p:.28,see:[[k,b,-.12],[k,b,.12],[k,L(TALL[2],low,q.roll?1.28:0),0]]}]:[])]}
    return[{p:.15,see:[[this.x0+k,b+RISE,this.z0-.15],[this.x0+k,0,this.z0+.3],[k,.05,.1]]},{p:.15,see:[[k,b,-.12],[k,b,.12],[k,-.02,.16]]},...(this.top?[{p:.28,see:[[k,b,-.12],[k,b,.12],[k,low,0]]}]:[])]}
}
const RISE=.36,LIFT=.72,PUSH=1;   // how far they fall; how far the heel tips up behind; how far long sleeves are pushed up
/* the bracelet: nobody wears it. It drops from its hook onto the slab, bounces a little and lies there, and goes back up in one move. Same words as Walker */
class Fall{
  constructor(s){this.s=s;this.w='';this.rigid=true;this.at=[0,0,0];this.feet=[[0,0,9,0],[0,0,9,0]];this.phase='';this.up=0;this.t=this.k=this.sky=this.near=0}
  start(room,from,still){const s=this.s;s.grab=null;this.still=still;this.fill=true;if(still){this.k=this.near=1;this.let();for(let i=0;i<360;i++)s.step(1/60);this.rest_();this.go('stand');return}if(this.phase&&this.phase!=='lift')return;this.k0=this.k;this.go('ready')}
  let(){const s=this.s;s.held=false;s.V[1]=Math.min(0,s.V[1]);s.W[0]+=.5;s.W[2]+=.32}   // never quite level, so one side lands first
  rest_(){const s=this.s;this.lie=s.P.slice();this.bed=[s.P.slice(),s.Q.slice()]}   // it has stopped rocking on its thorns: from now on it lies dead still, until somebody lifts it
  leave(){const s=this.s;if(!this.phase)return;this.bed=null;this.calm=0;s.grab=null;if(this.still){s.held=true;s.place();this.reset();return}if(this.phase==='lift')return;this.k0=this.k;this.p0=s.P.slice();this.q0=s.Q.slice();s.held=true;this.go('lift')}
  go(p){this.phase=p;this.t=0}
  reset(){this.phase='';this.k=this.near=0;this.lie=this.bed=null;this.calm=0;if(!this.s.held){this.s.held=true;this.s.place()}}
  get busy(){return!!this.phase&&this.phase!=='stand'}
  get down(){return this.phase&&this.phase!=='lift'}
  step(dt,onStep){if(!this.phase)return;this.t+=dt;const s=this.s,t=this.t;
    if(this.phase==='ready'){this.k=MIX(this.k0,1,EASE(t/.5));if(t>=.5){this.let();this.go('fall')}}
    else if(this.phase==='fall'){let lo=9;if(!this.hit){for(const p of s.pts)lo=Math.min(lo,s.P[1]+s.rot(p)[1]);if(lo<.004){this.hit=true;onStep&&onStep(1.2)}}this.near=EASE((t-.25)/.8);const v=Math.hypot(...s.V)+Math.hypot(...s.W)*.1;this.calm=v<.012?(this.calm||0)+dt:0;if(t>.8&&this.calm>.35||t>4){this.hit=false;this.near=1;this.rest_();this.go('stand')}}
    else if(this.phase==='stand'){this.near=1;if(s.grab){this.bed=null;this.calm=0}else if(this.bed){s.P=this.bed[0].slice();s.Q=this.bed[1].slice();s.V=[0,0,0];s.W=[0,0,0]}else{const v=Math.hypot(...s.V)+Math.hypot(...s.W)*.1;this.calm=v<.012?(this.calm||0)+dt:0;if(this.calm>.35)this.rest_()}}
    else{const u=EASE(t/.75),h=s.home(),q=this.q0,k=q[3]<0?-1:1,Q=[q[0]*(1-u),q[1]*(1-u),q[2]*(1-u),q[3]*(1-u)+k*u],l=Math.hypot(...Q);for(let i=0;i<3;i++){s.P[i]=MIX(this.p0[i],h[i],u);s.V[i]=s.W[i]=0}s.Q=Q.map(v=>v/l);this.k=this.k0*(1-u);if(t>=.75)this.reset()}}
  shots(half){const s=this.s,b=s.base+s.top+.03,r=half+.02;return[{p:.15,see:[[r,b,0],[r,0,r]]},{p:.30,see:[[r,s.top*1.15,-r],[r,0,r]]}]}
}
{const cords=Cloth.prototype.cords;Cloth.prototype.cords=function(){cords.call(this);const w=this.walker;if(w&&w.phase&&w.laces)w.laces()}}
