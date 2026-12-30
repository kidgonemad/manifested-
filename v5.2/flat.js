/* v5.2/flat.js : what lies on the concrete
   1. Whatever is let go is seen from straight above, turned the right way up and as large as fits. Drag beside it to tip the view.
   2. Lay flat: the piece tips back out of the air, is spread out and pressed flat, like a garment laid out for a photo. "Back" turns it over.
   3. Flash: the room goes dark and one hard light next to the camera hits it, with a hard shadow. It fires by itself when a piece has been laid flat.
   tools/v5.2/build.js puts the calls into engine.js. Nothing here runs while a piece hangs. */
const Flat=(()=>{
const P=Cloth.prototype,old={step:P.step,drop:P.drop,hang:P.hang,place:P.place,take:P.take,skin:P.skin,fill:P.fill,pairs:P.pairs},lim=(v,a=0,b=1)=>v<a?a:v>b?b:v,mx=(a,b,t)=>a+(b-a)*t,soft=t=>{t=lim(t);return t*t*t*(t*(t*6-15)+10)};
const UP=1.5,THIN=.13,TIME=1.5,OUT=.17;   // how steeply the camera looks down (a quarter turn is 1.57); how much of its depth a piece keeps when it is laid down (never more than 3 cm); how long laying down takes (s); how far sleeves are laid out to the side

/* where every point lies when the piece is flat, seen from the front: [side, height above the slab, up]. Pressing a round body flat needs room to the sides: the cloth keeps its lengths, so the points are pushed apart until every edge fits again */
const sheet=s=>{if(s.laid)return s.laid;const X=s.X,n=s.n,ns=s.p.ns+s.p.nt,e=s.e,L=s.e0||s.el,Y=new Float32Array(n*3);let lo=1e9,hi=-1e9,zm=0;for(let i=0;i<ns;i++){lo=Math.min(lo,X[i*3+1]);hi=Math.max(hi,X[i*3+1]);zm+=X[i*3+2]/ns}const ym=(lo+hi)/2;
 for(let i=0;i<n;i++){Y[i*3]=X[i*3];Y[i*3+1]=X[i*3+2]-zm;Y[i*3+2]=X[i*3+1]-ym}
 // sleeves that hang close to the body are laid out to the side: pressed flat both get wider, and would lie in each other
 const U=new Float32Array(ns).fill(1);if(s.arm)for(const k of[0,1]){const I=[];for(let i=0;i<ns;i++)if(s.arm[i]===k)I.push(i);if(!I.length)continue;let t=-1e9,sx=0,m=0;for(const i of I)t=Math.max(t,Y[i*3+2]);for(const i of I)if(Y[i*3+2]>t-.05){sx+=Y[i*3];m++}sx/=m;
  for(const i of I){const dx=Y[i*3]-sx,dz=Y[i*3+2]-t,q=OUT*soft(-dz/.16)*Math.sign(sx),c=Math.cos(q),d=Math.sin(q);U[i]+=2.1*soft((-dz-.02)/.16);Y[i*3]=sx+dx*c-dz*d;Y[i*3+2]=t+dz*c+dx*d}}
 // little by little, so a hood opens to the sides instead of crumpling. In the end cloth may crease a little where it has too much, but it never gets longer
 let zl=1e9,zh=-1e9;for(let i=0;i<ns;i++){zl=Math.min(zl,Y[i*3+1]);zh=Math.max(zh,Y[i*3+1])}
 // and nothing turns over: what faced the front keeps facing the front. Without this the cloth folded back over itself where it had too much, and a strip of it lay on top like a torn patch. fr: corners, and the least it has to cover, seen from the front.
 // Right at the sides the cloth faces neither way. There its surroundings decide (nz: which way they face on average), or it still folded there
 const fr=[],fa=[];let nz=new Float32Array(ns);for(let k=0;k<s.f.length;k+=3){const a=s.f[k],b=s.f[k+1],c=s.f[k+2];if(a>=ns||b>=ns||c>=ns)continue;const q=(X[b*3]-X[a*3])*(X[c*3+1]-X[a*3+1])-(X[c*3]-X[a*3])*(X[b*3+1]-X[a*3+1]);nz[a]+=q;nz[b]+=q;nz[c]+=q}
 for(let r=0;r<8;r++){const o=nz;nz=o.slice();for(let k=0;k<e.length;k+=2){const a=e[k],b=e[k+1];if(a>=ns||b>=ns)continue;nz[a]+=o[b]*.5;nz[b]+=o[a]*.5}let m=0;for(let i=0;i<ns;i++)m=Math.max(m,Math.abs(nz[i]));for(let i=0;i<ns;i++)nz[i]/=m||1}
 for(let k=0;k<s.f.length;k+=3){const a=s.f[k]*3,b=s.f[k+1]*3,c=s.f[k+2]*3;if(a>=ns*3||b>=ns*3||c>=ns*3)continue;const A=(u,v)=>(X[b+u]-X[a+u])*(X[c+v]-X[a+v])-(X[c+u]-X[a+u])*(X[b+v]-X[a+v]),q=A(0,1),l=Math.hypot(q,A(1,2),A(2,0)),z=nz[a/3]+nz[b/3]+nz[c/3];if(Math.abs(q)>.12*l){fr.push(a,b,c);fa.push(q*.4)}else if(z){fr.push(a,b,c);fa.push(Math.sign(z)*l*.05)}}
 const face=g=>{for(let k=0;k<fa.length;k++){const a=fr[k*3],b=fr[k*3+1],c=fr[k*3+2],m=fa[k],ux=Y[b]-Y[a],uy=Y[b+2]-Y[a+2],wx=Y[c]-Y[a],wy=Y[c+2]-Y[a+2],q=ux*wy-wx*uy;if(m>0?q>=m:q<=m)continue;const bx=wy,by=-wx,cx=-uy,cy=ux,ax=-bx-cx,ay=-by-cy,d=ax*ax+ay*ay+bx*bx+by*by+cx*cx+cy*cy;if(d<1e-9)continue;const z=Math.max(-.6,Math.min(.6,(m-q)/d))*g;Y[a]+=ax*z;Y[a+2]+=ay*z;Y[b]+=bx*z;Y[b+2]+=by*z;Y[c]+=cx*z;Y[c+2]+=cy*z}};
 // what lies on top of each other goes to the side together: a strap and the cloth below it, a pocket and the leg. Otherwise the inside of a strap came out next to it. co: such pairs (not further than 2 cm apart, both facing the same line, not sewn to each other)
 const co=[],F0=Y.slice(),nn=new Float32Array(ns*3);for(let k=0;k<s.f.length;k+=3){const I=[s.f[k],s.f[k+1],s.f[k+2]];if(Math.max(...I)>=ns)continue;const[a,b,c]=I.map(i=>i*3),A=(u,v)=>(X[b+u]-X[a+u])*(X[c+v]-X[a+v])-(X[c+u]-X[a+u])*(X[b+v]-X[a+v]),q=[A(1,2),A(2,0),A(0,1)];for(const i of I)for(let d=0;d<3;d++)nn[i*3+d]+=q[d]}
 {const R=.020,G=new Map(),key=(x,y,z)=>x*1e6+y*1e3+z,cl=i=>[0,1,2].map(d=>Math.floor(X[i*3+d]/R)+300),near=new Set();for(let k=0;k<e.length;k+=2)near.add(Math.min(e[k],e[k+1])*8192+Math.max(e[k],e[k+1]));for(let i=0;i<ns;i++){const l=Math.hypot(nn[i*3],nn[i*3+1],nn[i*3+2])||1;for(let d=0;d<3;d++)nn[i*3+d]/=l;const g=key(...cl(i));G.has(g)?G.get(g).push(i):G.set(g,[i])}
  for(let i=0;i<ns;i++){const c=cl(i),L=[];for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(let w=-1;w<2;w++)for(const j of G.get(key(c[0]+u,c[1]+v,c[2]+w))||[]){if(j<=i||near.has(i*8192+j)||s.arm&&s.arm[i]!==s.arm[j])continue;const d=Math.hypot(X[i*3]-X[j*3],X[i*3+1]-X[j*3+1],X[i*3+2]-X[j*3+2]);if(d<R&&Math.abs(nn[i*3]*nn[j*3]+nn[i*3+1]*nn[j*3+1]+nn[i*3+2]*nn[j*3+2])>.5)L.push([d,j])}L.sort((p,q)=>p[0]-q[0]);for(const[,j]of L.slice(0,3))co.push(i*3,j*3)}}
 const both=g=>{for(let k=0;k<co.length;k+=2){const a=co[k],b=co[k+1];for(const d of[0,2]){const q=((Y[a+d]-F0[a+d])-(Y[b+d]-F0[b+d]))*g;Y[a+d]-=q;Y[b+d]+=q}}};
 // a hood is as deep as it is wide: spread out like the rest, its cloth crumpled in the opening. It is pressed almost straight down instead
 const H=s.hw,thin=Math.min(THIN,.030/(zh-zl)),N=45,q0=Math.pow(thin,1/N);for(let t=0;t<N+40;t++){if(t<N)for(let i=0;i<ns;i++)Y[i*3+1]*=q0;for(let r=0;r<3;r++)for(let k=0;k<e.length;k+=2){const a=e[k]*3,b=e[k+1]*3;if(a>=ns*3||b>=ns*3)continue;const dx=Y[b]-Y[a],dz=Y[b+2]-Y[a+2],dy=Y[b+1]-Y[a+1],l=Math.sqrt(dx*dx+dz*dz),w=Math.sqrt(Math.max(0,L[k>>1]**2-dy*dy));if(l<1e-5)continue;const q=(l-w)/l*(l>w?.45:(t<N?.4:.05)*(H?1-.9*Math.max(H[a/3]||0,H[b/3]||0):1));Y[a]+=dx*q;Y[a+2]+=dz*q;Y[b]-=dx*q;Y[b+2]-=dz*q}both(.3);face(.7)}for(let r=0;r<12;r++)face(1)
 for(let i=ns;i<n;i++)Y[i*3+1]*=thin;
 // cords, laces and straps go where the cloth under them goes
 for(let i=ns;i<n;i++){let b=0,bd=9;for(let j=0;j<ns;j++){const d=(X[i*3]-X[j*3])**2+(X[i*3+1]-X[j*3+1])**2+(X[i*3+2]-X[j*3+2])**2;if(d<bd){bd=d;b=j}}Y[i*3]+=Y[b*3]-X[b*3];Y[i*3+2]+=Y[b*3+2]-(X[b*3+1]-ym)}
 const B=new Float32Array(s.bl.length);for(let k=0;k<B.length;k++){const a=s.b[k*2]*3,b=s.b[k*2+1]*3;B[k]=Math.hypot(Y[a]-Y[b],Y[a+1]-Y[b+1],Y[a+2]-Y[b+2])}
 return s.laid={Y,ym,zm,B,U}};
// what keeps cloth from bending remembers the shape somebody has worn, and would blow it up again. As long as it lies flat it remembers flat. body.js puts the worn shape back afterwards
P.fill=function(k){old.fill.call(this,k);if(this.flat)this.bl.set(sheet(this).B)};

// how far a piece is on its way: from upright (0) to lying (1), and from its front (0) to its back (pi)
const at=f=>{const u=lim(f.t/f.T);return[f.up?f.w0*(1-soft(u)):soft(mx(f.u0,1,u)),mx(f.over0,f.over,soft(u))]};
/* the way down. K: how firmly it is led, so it goes over from however it lies or hangs */
const lead=(s,f,dt,hold)=>{const{Y,ym,zm}=sheet(s),X=s.X,x=s.x,v=s.v,o=s.o,n=s.n,u=lim(f.t/f.T),[w,fi]=at(f),a=w*Math.PI/2,c=Math.cos(a),d=Math.sin(a),C=Math.cos(fi),D=Math.sin(fi),T=f.p||(f.p=new Float32Array(n*3)),had=f.on;let low=1e9;
 const K=hold!==undefined?hold:soft(f.t/f.lead);f.prev=f.prev||new Float32Array(n*3);if(had)f.prev.set(T);
 for(let i=0;i<n*3;i+=3){const p=mx(X[i],Y[i],w),b=mx(X[i+2]-zm,Y[i+1],w),h=mx(X[i+1]-ym,Y[i+2],w),p2=p*C+b*D,b2=b*C-p*D,y=h*c+b2*d;T[i]=p2;T[i+1]=y;T[i+2]=b2*c-h*d+zm*c;if(y<low)low=y}
 const H=Math.max(mx(ym+s.base,0,w)+.10*Math.sin(Math.PI*u)*(f.over0===f.over?0:1),.008-low);for(let i=1;i<n*3;i+=3)T[i]+=H;
 for(let i=0;i<n*3;i++){x[i]+=(T[i]-x[i])*K;o[i]=x[i];v[i]=v[i]*(1-K)+(had?lim((T[i]-f.prev[i])/dt,-3,3)*K:0)}f.on=true;
 // cords are drawn where they were before this, and stood up out of the waistband on the way up
 if(s.ty&&K>.05)s.tie.forEach((t,k)=>{for(let c=0;c<3;c++)s.ty[k*3+c]=x[t[0]*3+c]})};
P.lay=function(back){const s=this;if(s.p.rigid||!s.me)return;const was=s.flat,up=s.held&&!(s.tween>0),turn=was&&was.t>=was.T;if(s.hw)s.hood=s.hoodTo=0;if(s.roll)s.rollTo=[0,0];s.again=false;s.held=false;s.body=false;s.tween=0;s.grab=null;s.rest=s.down=0;
 s.flat={t:0,T:turn?1.2:TIME,u0:turn?1:up?0:.55,over0:turn?was.over:back?Math.PI:0,over:back?Math.PI:0,lead:turn?.12:up?.5:.75,back:!!back};s.onstate&&s.onstate()};
P.step=function(dt){const s=this,f=s.flat,g=s.rise;if(g){if(s.held&&!s.grab){g.t+=dt;old.step.call(s,dt);lead(s,g,dt,soft(g.t/.15)*(1-soft((g.t/g.T-.75)/.25)));if(g.t>=g.T)s.rise=null;return}s.rise=null}
 if(!f)return old.step.call(s,dt);if(s.held||s.grab){end(s);return old.step.call(s,dt)}
 f.t+=dt;if(f.t<f.T){s.rest=s.down=0;old.step.call(s,dt);lead(s,f,dt);return}
 // it has landed. Left alone now, layers that lie this close would push through each other, so it is still led, more loosely, until it lies dead still
 const e=f.t-f.T;if(!f.done){f.done=true;s.v.fill(0)}s.rest=Math.max(s.rest||0,e);old.step.call(s,dt);if(s.rest>2.3)return;lead(s,f,dt,mx(1,.30,soft(e/.5)))};
// and layers may lie closer together than they do on somebody: a hoodie has up to six on top of each other
P.pairs=function(){old.pairs.call(this);if(this.flat){const d=this.pd,n=this.np;for(let k=0;k<n;k++)d[k]*=.3}};
const end=s=>{if(s.flat){s.flat=null;s.worn=-1}};
for(const k of['drop','place','take'])P[k]=function(...a){end(this);this.rise=null;return old[k].apply(this,a)};
// picked up, it is led back the way it came. Pulled up by its waistband or shoulders alone, layers pressed this close would come out in the wrong order
P.hang=function(...a){const s=this,f=s.flat,u=f?lim(f.t/f.T):0,g=f?{t:0,T:1.3,up:true,w0:soft(mx(f.u0,1,u)),over0:mx(f.over0,f.over,soft(u)),over:0}:null;end(s);const q=old.hang.apply(s,a);s.rise=g;return q};

/* pressed this flat, the folds of the layer below would come up through the one on top. What faces up is drawn a little higher (the wide sweats, s.pm: much more, there is mesh behind their rips), and higher still what lies loose on it (cords, straps). The sweater's sleeves, rolled down, are drawn up to 2 cm inside the cloth that carries them: they need more */
P.skin=function(){old.skin.call(this);const s=this,f=s.flat;if(!f)return;const k=(s.pm?.040:.010)*soft((f.t-f.T*.5)/(f.T*.5)),N=s.N,T=s.tp,m=s.p.ns+s.p.nt;if(k<=0)return;for(let i=0;i<s.p.bones;i++){const a=i*3,y=i<m?N[a+1]/(Math.hypot(N[a],N[a+1],N[a+2])||1):1;T[i*4+1]+=k*(i<m?soft((y+(s.pm?.45:.15))/.6)*s.laid.U[i]:1.3)}};

/* Pressed flat, up to six layers lie within a few millimetres, and the graphics card could not tell which one is on top: linings came through in patches. So the piece is drawn flat, but what covers what is decided as if it still had its full thickness, front to back, as it was sewn, and APART times over. On the hoodies the inside of the cloth always loses against an outside (li): it came through at the shoulders. Not on the other pieces: there it lies right behind the outside and closes the finest gaps in it.
   ly: the way from its back to its front as it lies now, times how much of it counts, and how far everything goes down for that, so nothing comes too close to the camera (the slab makes room, GL.under). lz: its middle, front to back. lc: from which point on it is a lace that was laid on top of the cloth (body.js), and how much further out that is */
// the two zip pulls are pieces of their own: how far to the front their place on the zip was sewn, plus their own height
const APART=3;
const zipZ=(s,t)=>{const K=s.p.track,Z=s.p.zip,n=(K||Z).length,q=k=>K?K[k][0]:s.zs[k];let b=0;for(let k=1;k<n;k++)if(Math.abs(q(k)-t)<Math.abs(q(b)-t))b=k;return(K?(K[b][1][2][2]+K[b][2][2][2])/2:(s.X[Z[b][0]*3+2]+s.X[Z[b][1]*3+2])/2)+.014};
const sort=(s,dt)=>{const f=s&&!s.p.rigid&&(s.flat||s.rise),v=U.ly.value;let k=0;if(s&&s!==sort.s){sort.s=s;sort.k=0}if(f){const[w,fi]=at(f),a=w*Math.PI/2;s.ax=[Math.sin(fi),Math.cos(fi)*Math.sin(a),Math.cos(fi)*Math.cos(a)];k=APART*w*(1-THIN)*(f.up||f.over0!==f.over?1:soft(f.t/f.lead))}
 const o=sort.k||0;sort.k=lim(k,o-dt*4*APART,o+dt*6*APART);if(!s||!s.ax||sort.k<=0){const was=v[0]||v[1]||v[2];v.fill(0);return!!was}if(!s.deep){let a=1e9,b=-1e9;for(let i=2;i<s.n*3;i+=3){a=Math.min(a,s.X[i]);b=Math.max(b,s.X[i])}s.deep=[(a+b)/2,(b-a)/2+.02]}
 for(let i=0;i<3;i++)v[i]=s.ax[i]*sort.k;v[3]=Math.abs(v[1])*s.deep[1];U.lz.value=s.deep[0];U.li.value=s.hw&&!s.pm?1:0;U.lc.value[0]=s.cov?s.p.ns+(s.p.nt||0):1e6;if(s.p.zip)U.lp.value=[zipZ(s,s.zipAt),zipZ(s,1)];return sort.k!==o};

/* ---------- the view from above ---------- */
const box=[0,0,0,0];let on=null;
// q: the picture asked for (height, turn, tilt, how close). f: how far the camera has gone over to the floor. open: the piece to try out has the picture to itself, in the story there is the header and a text next to it or below
let pace=1/60;   // how long the last frame took: the camera follows as fast on a slow phone as on a quick one
const look=(s,C,q,f,user,eye,cam,open)=>{if(s.held){if(user.p<-.15)user.p=-.15}else if(user.p>0)user.p=0;if(f<=0){on=null;return}
 let a=1e9,b=-1e9,c=1e9,d=-1e9,up=0,lo=1e9,hi=-1e9;const x=s.x,n=(s.p.ns+(s.p.nt||0))*3||0;if(s.p.rigid)for(const p of s.pts){const r=s.rot(p);a=Math.min(a,s.P[0]+r[0]);b=Math.max(b,s.P[0]+r[0]);c=Math.min(c,s.P[2]+r[2]);d=Math.max(d,s.P[2]+r[2])}else for(let i=0;i<n;i+=6){up+=x[i+1]*6/n;lo=Math.min(lo,x[i+1]);hi=Math.max(hi,x[i+1]);a=Math.min(a,x[i]);b=Math.max(b,x[i]);c=Math.min(c,x[i+2]);d=Math.max(d,x[i+2])}
 const w=[a,b,c,d],k=on===s?1-Math.exp(-pace*(s.grab?1.3:9)):1;for(let i=0;i<4;i++)box[i]+=(w[i]-box[i])*k;on=s;
 const free=open?.80:.84-2*Math.abs(C.oy),wide=open?.90:C.ox?.62:.88,full=Math.PI*2,hp=Math.max(1.36*1.08,1.02/cam.aspect),L=box[3]-box[2]+.04,W=box[1]-box[0]+.04,y=Math.round(q.P[1]/full)*full+eye.y,cy=Math.abs(Math.cos(y)),sy=Math.abs(Math.sin(y)),p=mx(C.p,lim(UP+eye.p,.2,UP),f),fit=Math.min(free*hp/((L*cy+W*sy)*Math.sin(p)+Math.max(0,hi-lo)*Math.cos(p)*1.1),wide*hp*cam.aspect/(W*cy+L*sy),s.p.rigid?3.9:2.1);
 const near=lim((q.P[3]-1.05)/.4),P0=s.flat&&!s.held?near:0,ym=(s.top||0)*.5;   // a close view of a piece that lies flat goes to the same place on it
 C.x=mx(C.x,(box[0]+box[1])/2,f);C.k=mx(C.k,(box[2]+box[3])/2-P0*(q.P[0]*(s.top||0)-ym),f);C.h=mx(C.h,s.p.rigid?s.P[1]:up,f);C.y=mx(C.y,y,f);C.p=p;C.z=mx(C.z,fit*mx(1,q.P[3],near)*eye.z,f)};
// a finger that pulls from above also lifts, or the cloth would only be pushed along the floor
const lift=(s,cam,moved,V)=>s.held||s.p.rigid?0:Math.min(.22,moved*.0016)*lim((-cam.getWorldDirection(V).y-.6)/.3);

/* ---------- light ---------- */
const U={fl:{value:0},fg:{value:1},lay:{value:0},ly:{value:[0,0,0,0]},lz:{value:0},lc:{value:[1e6,.05]},li:{value:0},lp:{value:[0,0]},fp:{value:null},fr:{value:1.5}};let shot=0;
// fl: how far the room has gone over to the flash, fg: its burst, lay: a piece lies flat, so nothing keeps the light from it
const tick=(s,on_,dt)=>{pace=dt;const f=s&&s.flat,want=on_&&!s.held&&(!f||f.t>f.T+.45)?1:0,a=U.fl.value,b=U.lay.value,g=U.fg.value;if(want&&!shot){shot=1;U.fg.value=typeof still!=='undefined'&&still?1:1.9}if(!want)shot=0;
 U.fl.value=want?Math.min(1,a+dt*9):Math.max(0,a-dt*3);U.fg.value=mx(U.fg.value,1,1-Math.exp(-dt*7));const l=f&&!s.held?1:0;U.lay.value=lim(b+(l>b?dt*1.2:-dt*2),Math.min(b,l),Math.max(b,l));const moved=sort(s,dt);return moved||U.fl.value!==a||Math.abs(U.fg.value-g)>.002||U.lay.value!==b};
// next to the camera, up and to the left of it, but much nearer to the cloth
const aim=(C,cam,T)=>{const p=U.fp.value||(U.fp.value=new T.Vector3()),R=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion),V=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion),D=new T.Vector3().copy(cam.position).sub(p.set(C.x,C.h,C.k)).normalize(),r=1.3/Math.max(.55,Math.min(1.6,C.z));p.addScaledVector(D,r).addScaledVector(R,-.48*r).addScaledVector(V,.40*r);U.fr.value=r*1.16};
// how much of the flash arrives: the same all over the piece, almost nothing at the edges of the picture
const FALL='1.38/(1.+1.2*w+2.2*w*w)',DARK='1.02/(1.+1.8*w+9.*w*w)';
const GL={
 // z: where a point is in the piece, back to front. Only the depth moves, never the picture
 deep:'e.z+=(viewMatrix*vec4(ly.xyz*(rz-lz)-vec3(0.,ly.w,0.),0.)).z;',
 under:'if(ly.w>0.){vec4 e=viewMatrix*vec4(position,1.);e.z-=ly.w*3.2+.05;e=projectionMatrix*e;gl_Position.z=e.z/e.w*gl_Position.w;}',
 // c: the colour in the light of the room, s: how much it shines, e: how small the shine is
 cloth:`uniform float fl,fg,fr;uniform vec3 fp;vec3 flash(vec3 c,vec3 n,vec3 v,vec3 V,float s,float e){if(fl<.002)return c;vec3 L=fp-(cameraPosition-V);float q=dot(L,L),w=max(q/(fr*fr)-1.,0.);L/=sqrt(q);float a=max(dot(n,L),0.);
  return mix(c,(c*(.08+1.05*a*a)+vec3(1.,.985,.96)*s*pow(max(dot(n,normalize(L+v)),0.),e))*fg*${FALL},fl);}`,
 floor:`uniform float fl,fg,fr;uniform vec3 fp;`,
 slab:`if(fl>.002){vec3 L=fp-p;float q=dot(L,L),w=max(q/(fr*fr)-1.,0.),sh=1.-.96*texture2D(sc,u).r*f;L/=sqrt(q);vec3 e=c0*(.05+.95*sh)*(.30+.70*am)*max(L.y,0.)+vec3(1.,.985,.95)*pow(max(dot(n,normalize(L+v)),0.),42.)*.05*(.3+1.2*g)*sh;c=mix(c,e*fg*${DARK},fl);}`};
return{look,lift,tick,aim,U,GL}})();
