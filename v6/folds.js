/* folds.js : real folds instead of painted ones (Crop Tee)
   The fold shapes were calculated beforehand with NeDO (Neural Deformable Optimizer): a sheet of 28,806 points with the cut size of the real panels,
   in 32 positions: worn, hanging empty, pulled in many places, lifted, lying on the floor. Where the floor bent the leather hard, a lasting kink stays, so it never hangs perfectly smooth.
   Here every patch of leather looks at how it is squeezed and stretched right now, finds the positions in which it was squeezed the same way,
   and takes the folds it had there. So folds come and go with the movement. Where nobody touches the leather, it keeps the creases of the product photo (the -a sheet). The page still moves the cloth with cloth.js.
   If the model changes and the folds no longer belong to it, the piece simply keeps its photographed creases until they are calculated again (tools/v5.2/nedo/bake.sh).
   m/<piece>-folds.bin (gzip): header length, header, then per position the squeeze per cage point and the shift per point of the skin. */
const Folds=(()=>{
const T=THREE,SETS={'leather-tee':['m/leather-tee-folds.bin','m/leather-tee-s.webp']},got={},plain={};   // the folds, and the leather sheet without photographed creases
const load=async w=>{if(!SETS[w]||got[w])return;try{const r=await fetch(vf(SETS[w][0]));if(!r.ok)throw Error('file '+r.status);const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();plain[w]=await sheet(vf(SETS[w][1]));got[w]=b}catch(e){console.warn('folds',e.message)}};
const sheet=u=>new Promise((ok,no)=>new T.TextureLoader().load(u,t=>{t.colorSpace=T.NoColorSpace;t.flipY=false;t.anisotropy=8;ok(t)},undefined,()=>no(Error('leather sheet'))));
// low and high bytes of the steps from point to point, one direction after the other
const read=(b,o,n,k)=>{const L=new Uint8Array(b,o,n*k),H=new Uint8Array(b,o+n*k,n*k),d=new Int16Array(n*k);for(let c=0;c<k;c++){let a=0;for(let i=0,j=c*n;i<n;i++,j++){const z=L[j]|H[j]<<8;a+=z>>>1^-(z&1);d[i*k+c]=a}}return d};
// the shift of every point is stored as the difference to its neighbours that came before it
const shapes=async(b,o,n,K,weld,I)=>{const m=n*K*3,L=new Uint8Array(b,o,m),H=new Uint8Array(b,o+m,m),D=new Int16Array(m),at=new Uint32Array(n+1),each=f=>{for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const u=weld[I[t+e]],v=weld[I[t+(e+1)%3]];if(u!==v)f(Math.max(u,v),Math.min(u,v))}};
  each(a=>at[a+1]++);for(let i=0;i<n;i++)at[i+1]+=at[i];const to=new Uint16Array(at[n]),p=at.slice();each((a,c)=>{to[p[a]++]=c});
  for(let k=0,j=0;k<K;k++){if(k%4===3)await breath();for(let c=0;c<3;c++){const q=k*n*3+c;let last=0;for(let i=0;i<n;i++,j++){if(weld[i]!==i){D[q+i*3]=D[q+weld[i]*3];continue}const s=at[i],e=at[i+1],m=e-s;let v=last;if(m){v=0;for(let x=s;x<e;x++)v+=D[q+to[x]*3];v=Math.floor((2*v+m)/(2*m))}const z=L[j]|H[j]<<8;D[q+i*3]=last=v+(z>>>1^-(z&1))}}}return D};
const VERT={head:`attribute float vi;attribute vec3 vn;uniform highp sampler2D fd,fn,fw;uniform float fon;varying float vK,vP,vQ;\n`,
 body:`vec3 N0=N;{vec4 S=vec4(0.),Q=vec4(0.);vec3 w=vec3(1.-bw.x-bw.y,bw);int r=textureSize(fw,0).y/(KP+1),W=textureSize(fd,0).x,q=int(vi+.5);
  vP=0.;for(int k=0;k<3;k++){int i=int(bi[k]+.5);vP+=w[k]*texelFetch(fw,ivec2(i%64,i/64+r*KP),0).x;}float un=1.-vP*(1.-REST);vQ=max(vP,loose);
  for(int j=0;j<KP;j++){vec4 g=vec4(0.);for(int k=0;k<3;k++){int i=int(bi[k]+.5);g+=w[k]*texelFetch(fw,ivec2(i%64,i/64+r*j),0);}
   for(int c=0;c<4;c++){if(g[c]<.004)continue;int t=q+(j*4+c)*NV;ivec2 a=ivec2(t%W,t/W);S+=g[c]*texelFetch(fd,a,0);Q+=g[c]*texelFetch(fn,a,0);}}
  S*=un;Q*=un;float dn=dot(S.xyz,vn);if(dn<0.)S.xyz-=vn*dn*.85*loose; // lying down: folds rise away from the layer below, never through it
  X+=S.xyz*fon;
  #ifdef LABEL
  X-=vn*.0022;
  #endif
 N=normalize(N+Q.xyz*fon);vK=1.+(S.w)*fon;}\n`};
// coated leather, lit like the product photos: black, a big window upper left, a strip on the right. The shine comes from the way the folds face, nothing of it is painted on
const LEATHER=`{float L=vc.g,gv=max(dot(nd,v),.02);vec3 m=normalize(mix(n,nd,.40)),r1=reflect(-v,m);vec3 K1=normalize(vec3(-.56,.50,.66)),K2=normalize(vec3(-.5,.42,-.76)),K3=normalize(vec3(-.16,.62,.77));
   float h1=max(dot(r1,K1),0.),h2=max(dot(r1,K2),0.),w1=pow(max(dot(r1,vec3(-.50,.52,.69))*.5+.5,0.),3.9),w2=pow(max(dot(r1,vec3(-.48,.50,-.72))*.5+.5,0.),3.9);
   float s=.030+.085*smoothstep(-.4,1.,r1.y)+GW*w1+.16*w2+GT*(BX*sbox(r1,K3,vec3(0,1,0),vec2(.62,.34),SO)+(1.-BX)*pow(max(dot(r1,K3),0.),9.))+GK*(.62*sbox(r1,K1,vec3(0,1,0),vec2(.44,.62),SO)+.55*pow(h1,18.))+.30*sbox(r1,normalize(vec3(.86,.20,.47)),vec3(0,1,0),vec2(.22,.85),.9)+GK*(.46*sbox(r1,K2,vec3(0,1,0),vec2(.42,.62),.9)+GB*pow(h2,6.))+.20*sbox(r1,normalize(vec3(.6,.35,-.72)),vec3(0,1,0),vec2(.25,.85),.95);
   float occ=pow(clamp(L,0.,2.),OC),e=dot(nd-n,vec3(-.62,.62,.2)),gr=clamp(1.+GR*e,.2,2.6)*(.66+.68*H)+.8*smoothstep(.06,.30,e)*H;
   float sp=s*gloss*occ*(FZ+.30*pow(1.-gv,4.5))*mix(.5,1.,smoothstep(.03,.45,max(dot(n,v),0.)));
   c=tint*clamp(L,0.,2.)*(.55+.9*H)+vec3(.955,.972,1.012)*.80*(1.-exp(-sp/.80))*gr;c*=c/(c+.002);
   if(!gl_FrontFacing){float sf=smoothstep(.40,.72,texture2D(meso,vec2(dot(vM,vec2(.84,.54))*.62,dot(vM,vec2(-.54,.84))*.11)).b);c=back*vc*(.20+.40*s+(.30+2.1*sf)*(.18+1.25*w1*w1+.55*w2))*(.8+.4*H);}}`;
const breath=()=>new Promise(r=>setTimeout(r,0));
const dress=async(w,G,sim)=>{const buf=got[w],S0=plain[w];if(!buf||!S0||!sim.tt)return;const hl=new DataView(buf).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),B=4+hl,K=H.k,n=H.n,nb=H.nb,KP=K/4,skin=G.children.find(m=>m.geometry.attributes.position.count===n&&m.geometry.attributes.aT),u=skin&&skin.material.uniforms;if(!skin||[0,1,2].some(c=>Math.abs(u.lo.value.getComponent(c)-H.lo[c])+Math.abs(u.hi.value.getComponent(c)-H.hi[c])>1e-5)){console.warn('folds: '+w+' has a new model, its folds have to be calculated again');return}const PH=u.atl.value;
  const F=read(buf,B+H.f,nb*K,6),Bd=read(buf,B+H.b,nb*K,6),weld=new Uint16Array(buf.slice(B+H.w,B+H.w+n*2)),I=skin.geometry.index.array,D=await shapes(buf,B+H.d,n,K,weld,I),Wd=2048,hh=Math.ceil(n*K/Wd),half=T.DataUtils.toHalfFloat,fd=new Uint16Array(Wd*hh*4),fn=new Uint16Array(Wd*hh*4);
  const lo=H.lo,hi=H.hi,P=skin.geometry.attributes.position.array,X0=new Float32Array(n*3);for(let i=0;i<n;i++){const q=c=>lo[c]+P[i*3+c]/65535*(hi[c]-lo[c]);X0[i*3]=q(0);X0[i*3+1]=q(2);X0[i*3+2]=-q(1)}
  // the way every point faces, and how deep it lies between its neighbours (folds hold less light)
  const face=x=>{const N=new Float32Array(n*3),L=new Float32Array(n*3),A=new Float32Array(n);for(let t=0;t<I.length;t+=3){const a=weld[I[t]]*3,b=weld[I[t+1]]*3,c=weld[I[t+2]]*3;if(a===b||b===c||a===c)continue;const ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const i of[a,b,c]){N[i]+=nx;N[i+1]+=ny;N[i+2]+=nz;A[i/3]+=3;for(let k=0;k<3;k++)L[i+k]+=x[a+k]+x[b+k]+x[c+k]-3*x[i+k]}}
    const C=new Float32Array(n);for(let i=0;i<n*3;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l;if(A[i/3])C[i/3]=(L[i]*N[i]+L[i+1]*N[i+1]+L[i+2]*N[i+2])/A[i/3]}
    for(let r=0;r<2;r++){const S=new Float32Array(n),Z=new Float32Array(n);for(let t=0;t<I.length;t+=3){const a=weld[I[t]],b=weld[I[t+1]],c=weld[I[t+2]],s=C[a]+C[b]+C[c];S[a]+=s;S[b]+=s;S[c]+=s;Z[a]+=3;Z[b]+=3;Z[c]+=3}for(let i=0;i<n;i++)if(Z[i])C[i]=S[i]/Z[i]}return[N,C]};
  const[N0,C0]=face(X0),x=new Float32Array(n*3);
  for(let k=0;k<K;k++){await breath();for(let i=0;i<n*3;i++)x[i]=X0[i]+D[k*n*3+i]*H.sd;const[N,C]=face(x);
    for(let i=0;i<n;i++){const o=(k*n+i)*4,a=weld[i],e=(C[a]-C0[a])*H.deep;for(let c=0;c<3;c++){fd[o+c]=half(D[(k*n+i)*3+c]*H.sd);fn[o+c]=half(N[a*3+c]-N0[a*3+c])}fd[o+3]=half(Math.max(-.62,Math.min(.16,e>0?-e:-e*.4)))}}
  const dt=(a,w,h,t)=>{const q=new T.DataTexture(a,w,h,T.RGBAFormat,t);q.needsUpdate=true;return q},W=new Float32Array(64*sim.Hh*(KP+1)*4),U={fd:{value:dt(fd,Wd,hh,T.HalfFloatType)},fn:{value:dt(fn,Wd,hh,T.HalfFloatType)},fw:{value:dt(W,64,sim.Hh*(KP+1),T.FloatType)},atp:{value:PH},fon:{value:H.gain}};
  // stitches and the label ride on the nearest point of the skin
  const near=new Map(),cell=.012,key=(a,b,c)=>(a+512)*1048576+(b+512)*1024+c+512;for(let i=0;i<n;i++){const k=key(...[0,1,2].map(c=>Math.floor(X0[i*3+c]/cell)));const l=near.get(k);l?l.push(i):near.set(k,[i])}
  for(const m of G.children){const g=m.geometry,c=g.attributes.position.count,v=new Float32Array(c),p=g.attributes.position.array;if(m===skin)for(let i=0;i<c;i++)v[i]=i;else for(let i=0;i<c;i++){const q=e=>lo[e]+p[i*3+e]/65535*(hi[e]-lo[e]),x=q(0),y=q(2),z=-q(1),a=Math.floor(x/cell),b=Math.floor(y/cell),d=Math.floor(z/cell);let bd=9,bi=0;for(let r=-1;r<2;r++)for(let s=-1;s<2;s++)for(let t=-1;t<2;t++)for(const j of near.get(key(a+r,b+s,d+t))||[]){const e=(X0[j*3]-x)**2+(X0[j*3+1]-y)**2+(X0[j*3+2]-z)**2;if(e<bd){bd=e;bi=j}}v[i]=bi}
    g.setAttribute('vi',new T.BufferAttribute(v,1));const o=new Int8Array(c*4);for(let i=0;i<c;i++){const a=weld[v[i]]*3;for(let e=0;e<3;e++)o[i*4+e]=Math.round(N0[a+e]*127)}g.setAttribute('vn',new T.BufferAttribute(o,4,true));const M=m.material;if(M.uniforms.fd)continue;Object.assign(M.uniforms,U,{live:{value:0}});Object.assign(M.defines,{KP,NV:n,REST:H.rest.toFixed(3),...(c<1000?{LABEL:1}:{})});
    const cut=(s,a,b)=>{if(!s.includes(a))throw Error('folds.js does not fit this engine.js: '+a);return s.replace(a,b)};
    let s=cut(M.vertexShader,'float mx=on;','float mx=on;\n'+VERT.body);s=cut(s,'attribute vec3 cOn;',VERT.head+'attribute vec3 cOn;');s=s.replaceAll('lit(n)/lit(N)','lit(n)/lit(N0)');M.vertexShader=cut(s,'vC=mix(f,a,mx)*r;','vC=mix(f,a,mx)*r*vK;');if(M.defines.SKIN){M.uniforms.atl={value:S0};const f=M.fragmentShader,o=f.indexOf('{ // coated stretch leather'),e=f.indexOf('#else',o);if(o<0||e<0)throw Error('folds.js does not fit this engine.js: leather');M.fragmentShader=cut(cut(f.slice(0,o)+'vec3 c0=c,cn;float sh=vQ;if(sh<.996)'+LEATHER+'\n  cn=c;c=c0;if(sh>.004)'+f.slice(o,e)+'c=sh<.004?cn:sh>.996?c:mix(cn,c,sh);\n  '+f.slice(e),'vec3 q=texture2D(atl,vT,-.5).rgb;','vec3 q=mix(texture2D(atl,vT,-.5).rgb,texture2D(atp,vT,-.5).rgb,vP);'),'uniform sampler2D map,','varying float vP,vQ;uniform sampler2D atp;uniform sampler2D map,');Object.assign(M.defines,H.look)}M.needsUpdate=true}
  // which folds belong to this moment: compare stretch (sim.tt) and bending with every calculated position
  const E=new Float32Array(nb*K),Q=new Float32Array(nb*K),A=sim.adj,off=64*sim.Hh*4,FS=new Float32Array(nb*K*12),Gw=[1,1,1,2,2,2];for(let i=0;i<nb*K;i++)for(let c=0;c<6;c++){const g=Math.sqrt(Gw[c]);FS[i*12+c]=F[i*6+c]*H.sf*g/H.s;FS[i*12+6+c]=Bd[i*6+c]*H.sb0*g/H.sb}
  const ed=[],eq=[],X=sim.X;{const seen=new Set();for(let t=0;t<sim.f.length;t+=3)for(let k=0;k<3;k++){const a=sim.f[t+k],b=sim.f[t+(k+1)%3],i=Math.min(a,b),j=Math.max(a,b),h=i*4096+j;if(i===j||seen.has(h))continue;seen.add(h);ed.push(i,j)}}
  const ways=x=>{const N=new Float32Array(nb*3),f=sim.f;return()=>{N.fill(0);for(let k=0;k<f.length;k+=3){const a=f[k]*3,b=f[k+1]*3,c=f[k+2]*3,ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const i of[a,b,c]){N[i]+=nx;N[i+1]+=ny;N[i+2]+=nz}}for(let i=0;i<nb*3;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}return N}};
  const ne=ed.length/2,deg=new Float32Array(nb),N1=ways(X)();for(let e=0;e<ne;e++){const i=ed[2*e]*3,j=ed[2*e+1]*3;let x=X[j]-X[i],y=X[j+1]-X[i+1],z=X[j+2]-X[i+2];const L=Math.hypot(x,y,z)||1;x/=L;y/=L;z/=L;eq.push(x*x,y*y,z*z,x*y,x*z,y*z,1/L,((N1[j]-N1[i])*x+(N1[j+1]-N1[i+1])*y+(N1[j+2]-N1[i+2])*z)/L);deg[i/3]++;deg[j/3]++}
  let now=null;const V=new Float32Array(nb*12),R=new Float32Array(nb*6),Rb=new Float32Array(nb*6);
  const feel=()=>{const x=sim.xd,t=sim.tt;if(!now||now.x!==x)now={x,n:ways(x)};const N=now.n();R.fill(0);for(let e=0;e<ne;e++){const a=ed[2*e],b=ed[2*e+1],i=a*3,j=b*3,q=e*8,dx=x[j]-x[i],dy=x[j+1]-x[i+1],dz=x[j+2]-x[i+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,k=((N[j]-N[i])*dx+(N[j+1]-N[i+1])*dy+(N[j+2]-N[i+2])*dz)/l*eq[q+6]-eq[q+7];for(let c=0;c<6;c++){const v=k*eq[q+c];R[a*6+c]+=v;R[b*6+c]+=v}}
    for(let i=0;i<nb;i++)for(let c=0;c<6;c++)R[i*6+c]*=2/deg[i];ring(R,Rb,6);ring(Rb,R,6);
    for(let i=0;i<nb;i++)for(let c=0;c<6;c++){const g=Math.sqrt(Gw[c]);V[i*12+c]=(c<3?t[i*4+c]:t[off+i*4+c-3])*g/H.s;V[i*12+6+c]=R[i*6+c]*g/H.sb}};
  let first=true,last=0;const whole=new Float32Array(K);const Me=new Float32Array(nb*K);for(let i=0;i<nb;i++)for(let k=0;k<K;k++)Me[i*K+k]=H.mode0[k];const ring=(a,b,m)=>{for(let i=0;i<nb;i++){let c=1;const o=i*m;for(let k=0;k<m;k++)b[o+k]=a[o+k];for(let g=i*12;g<i*12+12;g++){const j=A[g];if(j<0)break;if(j>=nb)continue;c++;const q=j*m;for(let k=0;k<m;k++)b[o+k]+=a[q+k]}for(let k=0;k<m;k++)b[o+k]/=c}};
  // in three small steps, one per frame, so a phone keeps its frame rate
  const kw=H.names.indexOf('worn'),Pt=new Float32Array(nb),oP=64*sim.Hh*KP*4;
  let a=E,b=Q,mo=0,turn=0;const Tg=new Float32Array(nb*K);
  const base=()=>{const B=sim.me;if(!B||kw<0)return;const u=sim.was?0:sim.wear||0;if(u===1&&B.quiet>36&&B.quiet!==B.fq&&(B.fn||0)<90){B.fq=B.quiet;const n=B.fn=(B.fn||0)+1,F=B.fv||(B.fv=new Float32Array(nb*12));for(let i=0;i<F.length;i++)F[i]+=(V[i]-F[i])/n}
   // from one person to the other in half a second, like the cloth
   const T=B.fv;if(!T)return;const M=sim.fm||(sim.fm=T.slice()),k=first?1:.12;for(let i=0;i<M.length;i++){M[i]+=(T[i]-M[i])*k;V[i]-=(M[i]-FS[kw*nb*12+i])*(sim.wear||0)}};
  const steps=[()=>{a=E;b=Q;feel();base();for(let k=0;k<K;k++)for(let i=0;i<nb;i++){const f=(k*nb+i)*12,v=i*12;let d=0;for(let c=0;c<12;c++){const e=V[v+c]-FS[f+c];d+=e*e}E[i*K+k]=d}},
   ()=>{for(let r=0;r<H.r;r++){ring(a,b,K);[a,b]=[b,a]}
    // how far a patch is from the way it was photographed: 1 = untouched, 0 = really pulled or bent
    for(let i=0;i<nb;i++){const q=Math.max(0,Math.min(1,(a[i*K+kw]-H.keep[0])/(H.keep[1]-H.keep[0])));const z=1-q*q*(3-2*q);Pt[i]=mo===2?H.lie+(1-H.lie)*z:z}
    // where a patch can't tell, the position that fits the whole tee best decides; and worn, hanging and lying down keep to their own kind
    mo=sim.held===false?2:sim.body===false?1:0;let gm=1e9;for(let k=0;k<K;k++){let g=0;for(let i=0;i<nb;i++)g+=Math.min(30,a[i*K+k]);whole[k]=g/nb*H.all;gm=Math.min(gm,whole[k])}for(let k=0;k<K;k++)whole[k]+=(H.mode[k]===mo?0:(H.mode[k]===2)===(mo===2)?H.pen:1e5)-gm},
   ()=>{    for(let i=0;i<nb;i++){const o=i*K;for(let k=0;k<K;k++)a[o+k]+=whole[k];let m=1e9,s=0;for(let k=0;k<K;k++)if(a[o+k]<m)m=a[o+k];for(let k=0;k<K;k++)s+=a[o+k]=Math.exp((m-a[o+k])*.5);for(let k=0;k<K;k++)a[o+k]/=s}
    for(let r=0;r<2;r++){ring(a,b,K);[a,b]=[b,a]}Tg.set(a)}];
    // leather remembers: whatever folded it last stays faintly visible (H.mem) and fades; at first those are the creases of a tee that lay on the floor
  const show=()=>{const t=performance.now(),dt=Math.min(.1,(t-last)/1000);last=t;const e=first?1:H.ease,learn=first?0:1-Math.exp(-dt/(mo===2||sim.grab?1.2:1e9)),fade=1-Math.exp(-dt/H.fade),lie=mo===2?0:1;const first0=first;first=false;let far=0;
    for(let i=0;i<nb;i++)for(let k=0;k<K;k++){const o=i*K+k,q=((k>>2)*64*sim.Hh+i)*4+(k&3);if(learn>1e-6)Me[o]+=(Tg[o]-Me[o])*learn;else Me[o]+=((H.mode0[k]||0)-Me[o])*fade;const d=(Tg[o]+Me[o]*H.mem*lie-W[q])*e;W[q]+=d;if(d>far)far=d;else if(-d>far)far=-d}const back=first0?1:1-Math.exp(-dt/H.back);for(let i=0;i<nb;i++){const q=oP+i*4,z=Pt[i]-W[q],d=z*(z<0?e:back);W[q]+=d;if(d>far)far=d;else if(-d>far)far=-d}if(far>5e-5)U.fw.value.needsUpdate=true};
  const pick=()=>{for(const f of steps)f();show()};
  const push=sim.push;sim.push=()=>{push();steps[turn]();turn=(turn+1)%3;show()};sim.folds={U,W,K,H,D,Me,Pt,oP,E,each:steps,show,pick,feel,V,mats:G.children.map(m=>m.material),names:H.names};pick()};
return{sets:SETS,load,dress,has:w=>!!SETS[w]}})();
