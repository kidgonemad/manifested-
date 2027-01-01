/* worn.js : written by tools/v6/sync.js from v5.2/folds.js. Do not edit it by hand */
/* v5.2/folds.js : real folds on every piece except the bracelet
   The fold shapes were calculated beforehand with NeDO (Neural Deformable Optimizer): the cloth of every piece as one fine sheet, in many positions
   (worn, hanging empty, pulled in many places, lying on the floor). m/<piece>-folds.bin holds how far each point of that sheet moves away from the smooth cloth.
   Where nobody touches the fabric it keeps the creases of its photo. Where it is pulled, bent or dropped, every patch of cloth looks at how it is squeezed and stretched
   right now and takes the folds of the positions in which it was squeezed the same way. So folds come and go with the movement.
   How it is drawn: the graphics card first blends the positions into one small picture of the sheet (how far, which way it faces, how deep it lies). Then every drawn point,
   outside, lining, pocket, stitch, tape or metal, reads the three sheet points next to it. All layers read the same picture, so they move together and nothing opens up.
   Folds load in the background. Without the file, or if it belongs to an older model, the piece looks as in v5.1 and the console says why. */
const Worn=(()=>{
const T=THREE,A=w=>({f:`m/${w}-folds.bin`,s:`m/${w}-s.webp`}),SETS={'leather-tee':A('leather-tee'),'leather-leggings':A('leather-leggings'),'camo-shorts':A('camo-shorts'),'waffle-long-sleeve':A('waffle-long-sleeve'),
 'strapped-hoodie':{...A('strapped-hoodie'),c:'m/strapped-hoodie-sc.webp'},'strapped-hoodie-short':{...A('strapped-hoodie-short'),c:'m/strapped-hoodie-short-sc.webp'},black:{f:'m/black-folds.bin'},grey:{f:'m/grey-folds.bin'}};
// how the coated leather shines where its photo creases are gone (STRIPS below), and how strongly light and shade of the calculated folds show in the other fabrics
const SHINE={'leather-tee':{OC:'1.7',FZ:'.063',ST:'.9',UP:'vec4(-.85,-.10,.15,.80)',TC:'1.',SIDE:'0.',QUIET:'.81',NOISE:'vec3(.12,.40,1.1)'},'leather-leggings':{OC:'3.0',FZ:'.014',ST:'2.2',UP:'vec4(-1.,-.35,.0,.70)',TC:'vec3(.965,.988,1.03)',SIDE:'sb',QUIET:'.887',NOISE:'vec3(.07,.30,9.)'}};
// how far, in metres, a point that lies away from the sheet may swing when the sheet under it tilts. At the end of a pulled zip the sheet folds over, and teeth and seams a centimetre away from it were thrown 3 cm
const SWING={'strapped-hoodie':'.002','strapped-hoodie-short':'.002',black:'.002'};
const note=(w,t)=>console.warn(`folds: ${w} ${t}`),HAVE=f=>(typeof OWN!=='undefined'&&OWN[f])||(typeof FV!=='undefined'&&FV[f]);
const SW=256,clip=(v,a,b)=>v<a?a:v>b?b:v,hermite=(a,b,v)=>{v=clip((v-a)/(b-a),0,1);return v*v*(3-2*v)};

/* ---------- what the shaders get in addition ---------- */
const HEAD=`attribute uvec3 fi;
 #ifdef ROLL
 attribute uvec3 fi2;
 #endif
 uniform highp sampler2D fS,fD;uniform float fon;varying float vP;float kL=0.,kP=0.,kF=0.;
 ivec2 spot(uint i){return ivec2(i%${SW}u,i/${SW}u);}
 // fi, packed because a graphics card only takes 16 numbers per point: three points of the sheet (16 bit each), the distance from it and the light without its old creases (8 each), then two weights and the way the sheet faces here (8 each)
 void crease(inout vec3 X,inout vec3 N,uvec3 fi,float g){uint far=(fi.y>>16)&255u,s=fi.y>>24;if(fon<.002||far==0u||g<.002){kP+=g;return;}
  vec4 fg=vec4(fi.z&255u,(fi.z>>8)&255u,(fi.z>>16)&255u,fi.z>>24)/255.;vec3 w=vec3(1.-fg.x-fg.y,fg.xy);ivec2 a=spot(fi.x&65535u),b=spot(fi.x>>16),c=spot(fi.y&65535u);vec4 S=w.x*texelFetch(fS,a,0)+w.y*texelFetch(fS,b,0)+w.z*texelFetch(fS,c,0),D=w.x*texelFetch(fD,a,0)+w.y*texelFetch(fD,b,0)+w.z*texelFetch(fD,c,0);
  vec2 q=fg.zw*2.-1.;vec3 o=vec3(q,1.-abs(q.x)-abs(q.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);
  float h=(float(far)-128.)*1.5e-4,on=fon*(1.-smoothstep(.005,.016,abs(h)));vec3 f=normalize(o+D.xyz*on),x=cross(o,f);float d=max(dot(o,f),-.9);
  X+=S.xyz*on+h*(f-o);N=N*d+cross(x,N)+x*(dot(x,N)/(1.+d));   // whatever lies on the sheet turns with it, so distances stay. What stands far away from it, like the wing of a shoulder, would swing like the end of a lever: the folds let go of it bit by bit (on)
  #ifdef LABEL
  X-=o*.0022*fon;
  #endif
  kL+=g*S.w*fon;kP+=g*mix(1.,D.w,fon);if(s>0u)kF+=g*(float(s)/255.-.5)*(1.-D.w)*fon;}
`;
// coated leather, lit like the product photos: black, a big window upper left, a strip on the right. The shine comes from the way the folds face, nothing of it is painted on
 // SIDE: down the side of the pants (vS.x counts from its middle, 1 is 24 mm) the strips would land left and right of the seam and look like two more of them. There they are wide and soft
 // stretched leather: two long, soft strips of light in front and two behind, bent round whatever is inside, and black in between. Small differences in the picture of the fabric don't count, only real seams do
 // QUIET: the light of a leather's sheet where nothing is on it. Measured against that, apart from the light of the model: a third of a step in the compressed picture was enough to draw square patches on the pants.
 // NOISE: how far from it counts as nothing (x) and as a real seam (y), and how much lighter than the rest it may get at all (z): beside the hem of the top the light strips of its photo came out in pieces
const STRIPS=`{float sb=1.-smoothstep(.52,1.55,abs(vS.x));float L=vc.g,gv=max(dot(nd,v),.02);if(QUIET>0.){float E=vC.g*QUIET,q=min(L/max(E,.001),NOISE.z);L=mix(1.,E,smoothstep(.12,.38,abs(1.-E)))*mix(1.,q,smoothstep(NOISE.x,NOISE.y,abs(1.-q)));}else L=mix(1.,L,smoothstep(.12,.38,abs(1.-L)));vec3 m=normalize(mix(n,nd,.18)),r1=rfl(-v,m);
    float w1=pow(max(dot(r1,vec3(-.50,.52,.69))*.5+.5,0.),3.9),w2=pow(max(dot(r1,vec3(-.48,.50,-.72))*.5+.5,0.),3.9),ln=length(r1.xz);vec2 q=r1.xz/max(ln,1e-3);float up=smoothstep(.02,.40,ln)*smoothstep(UP.x,UP.y,r1.y)*(1.-.92*smoothstep(UP.z,UP.w,r1.y));
    vec4 a=max(vec4(dot(q,vec2(-.60,.80)),dot(q,vec2(.66,.75)),dot(q,vec2(-.60,-.80)),dot(q,vec2(.66,-.75))),0.),p=pow(a,vec4(mix(14.,4.,SIDE)))*mix(1.,.55,SIDE),t=pow(a,vec4(mix(60.,8.,SIDE)))*mix(1.,.3,SIDE);float s=.07+up*(4.6*(p.x+p.z)+1.2*(p.y+p.w)+ST*(t.x+t.z));
    float occ=pow(clamp(L,0.,2.),OC),e=dot(nd-n,vec3(-.62,.62,.2)),gr=clamp(1.+.9*e,.5,1.8);
    float sp=s*gloss*occ*(FZ+.10*pow(1.-gv,4.))*mix(.5,1.,smoothstep(.03,.45,max(dot(n,v),0.)));
    c=tint*clamp(L,0.,2.)*.52*(.55+.9*H)+vec3(.955,.972,1.012)*TC*.80*(1.-exp(-sp/.80))*gr;c*=c/(c+.002);
if(!gl_FrontFacing){float sf=smoothstep(.40,.72,texture2D(meso,vec2(dot(vM,vec2(.84,.54))*.62,dot(vM,vec2(-.54,.84))*.11)).b);c=back*vc*(.20+.40*s+(.30+2.1*sf)*(.18+1.25*w1*w1+.55*w2))*(.8+.4*H);}}`;
// lying on the floor and seen from above, coated leather mirrors the ceiling, and that is dark: without it black leather was grey there (loose, in sew)
const DIM=['vc*=mix(1.,min(1.,.80/max(vc.g,1e-3)),loose);','c*=1.-.72*loose*smoothstep(.30,.95,rfl(-v,normalize(mix(n,nd,.45))).y);'];
const cut=(s,a,b)=>{if(!s.includes(a))throw Error('folds.js does not fit this engine.js: '+a);return s.replace(a,()=>b)};
const blank=(a,t=T.FloatType)=>{const q=new T.DataTexture(a,1,1,T.RGBAFormat,t);q.needsUpdate=true;return q},ZERO=blank(new Float32Array(4)),ONE=blank(new Float32Array([0,0,0,1])),NONE=new T.InstancedBufferAttribute(new Uint32Array(3),3,false,1e6);   // NONE: "not on the sheet" for every point at once

/* While a piece is being put together its shaders learn about folds. Nothing shows until there are some, and nothing has to be prepared twice later */
// Leather Pants, one seam down the side: tools/v5.2/fabric/pants.py takes the two beside it out of the leather, this takes them out of the light and the shape stored in the model.
// Once per model. Around the side every point gets the mean of what lies within 17 mm of it, on the same side of the cloth, so the shine runs over it in one go. The points along the old seams (they exist twice) don't count
const even=g=>{if(g.attributes.nrm.even)return;g.attributes.nrm.even=true;const A=g.attributes,t=A.aT.array,st=A.st.array,o=A.nrm.array.slice(),n=st.length/2,R=110,M=new Map(),C=new Map(),X=new Float32Array(n),L=[],uv=i=>t[i*2]*65536+t[i*2+1],cell=(i,a,b)=>((Math.floor(X[i]/R)+a+32)*256+Math.floor(st[i*2+1]/R)+b+8)*2+(t[i*2]>>15);
 for(let i=0;i<n;i++){X[i]=(t[i*2]/32768%1<.47?-1:1)*st[i*2];if(Math.abs(X[i])<500){L.push(i);M.set(uv(i),(M.get(uv(i))||0)+1)}}   // front counts backwards from the middle of the side, back forwards
 const old=i=>Math.abs(X[i])>100&&Math.abs(X[i])<250&&M.get(uv(i))>1;for(const i of L)if(!old(i)){const k=cell(i,0,0);C.has(k)?C.get(k).push(i):C.set(k,[i])}
 const V=['cOn','cOff','nrm'].map(k=>[A[k].array,A[k].array.slice()]);
 for(const i of L){const y=st[i*2+1],f=old(i)?1:(1-hermite(290,400,Math.abs(X[i])))*hermite(40,140,y)*(1-hermite(5840,5960,y));if(f<.01)continue;let w=0;const s=[0,0,0,0,0,0,0,0,0];
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of C.get(cell(i,a,b))||[]){const x=X[q]-X[i],z=st[q*2+1]-y,r=(x*x+z*z)/(R*R);if(r>1||o[q*3]*o[i*3]+o[q*3+1]*o[i*3+1]+o[q*3+2]*o[i*3+2]<4000)continue;const e=(1-r)*(1-r);w+=e;for(let k=0;k<9;k++)s[k]+=e*V[k/3|0][1][q*3+k%3]}
  if(w)for(let k=0;k<9;k++){const v=V[k/3|0],j=i*3+k%3;v[0][j]=Math.round(v[1][j]+(s[k]/w-v[1][j])*f)}}
 for(const k of['cOn','cOff','nrm'])A[k].needsUpdate=true};
// the crease under the seat is drawn once in the leggings' worn sheet, for her. On him the same line lay dead straight across the leg: there it bows, is wider and softer, and thins out towards the outside (mm from the side's middle and from the hem, as in pants.py)
const BOW=`if(mS>.003){vec2 k=vec2((mod(vT.x*2048.,1021.)-486.5)/2.4,(vT.y*2560.-21.5)/2.4);float b=mS*step(14.,k.x)*smoothstep(690.,745.,k.y)*(1.-smoothstep(815.,875.,k.y)),u=(k.x-172.)/60.;tS.y-=b*(15.*u*u/(1.+.45*u*u)-5.+1.6*sin(k.x*.075+.6))*2.4/2560.;float e=b*smoothstep(745.,765.,k.y)*(1.-smoothstep(815.,835.,k.y));gx*=1.+3.5*e;gy*=1.+3.5*e;lS=1.-b*(.12+.40*exp(-pow((k.x-138.)/12.,2.))+.40*(1.-smoothstep(70.,125.,k.x)));}`;
// the worn sheet of the leather top is grainy all over, and its shine made light speckles of that. Where no seam is near, a softer copy of the sheet is taken
const CALM=`{float l=max(3.,log2(max(max(length(gx),length(gy))*2560.,1.)));vec3 b=textureLod(atS,tS,l).rgb;qs=mix(b,qs,smoothstep(.022,.075,abs(dot(b,vec3(.299,.587,.114))-.5804)));}`;
const sew=(w,G,sim)=>{if(!SETS[w]||sim.sheet)return;const U={fS:{value:ZERO},fD:{value:ONE},fon:{value:0},mS:{value:0},atS:{value:null},clS:{value:null},a0:null,c0:null},seen=new Set();sim.sheet={U,G};
 for(const m of G.children){const M=m.material;if(!M.vertexShader||!M.vertexShader.includes('void hang(')||!M.uniforms.bp)continue;if(w==='leather-leggings'&&M.defines.SKIN&&M.defines.ATLAS)even(m.geometry);m.geometry.setAttribute('fi',NONE);if(M.defines.ROLL)m.geometry.setAttribute('fi2',NONE);if(seen.has(M))continue;seen.add(M);const u=M.uniforms;Object.assign(u,{fS:U.fS,fD:U.fD,fon:U.fon});sim.sheet.u=u;
  let s=cut(M.vertexShader,' vec3 rot(vec4 q,vec3 v)',HEAD+' vec3 rot(vec4 q,vec3 v)');
  s=cut(s,'hang(vec3(b2.x,b2.z,-b2.y),N2,bi2,bw2,p,n,1.-mx);hang(X,N,bi,bw,p,n,mx);','{vec3 Xa=vec3(b2.x,b2.z,-b2.y),Na=N2,Xb=X,Nb=N;crease(Xa,Na,fi2,1.-mx);crease(Xb,Nb,fi,mx);hang(Xa,Na,bi2,bw2,p,n,1.-mx);hang(Xb,Nb,bi,bw,p,n,mx);}');
  s=cut(s,'  hang(Z,Q,bi,bw,p,n,1.);','  crease(Z,Q,fi,1.);hang(Z,Q,bi,bw,p,n,1.);');s=cut(s,'  hang(X,N,bi,bw,p,n,1.);','  {vec3 Xb=X,Nb=N;crease(Xb,Nb,fi,1.);hang(Xb,Nb,bi,bw,p,n,1.);}');
  // the sweats have their folds in the baked light: where the calculated ones take over, that light goes back to an even one
  s=cut(s,'vec3 a=cOn*cOn*1.6/lsc,f=cOff*cOff*1.6/lsc;','vec3 a=cOn*cOn*1.6/lsc,f=cOff*cOff*1.6/lsc;vP=clamp(kP,0.,1.);if(kF!=0.){float e=exp2(4.*kF);a*=e;f*=e;}');
  s=cut(s,'vC=mix(f,a,mx)*r;','vC=mix(f,a,mx)*r*max(1.+kL,.1);');
  if(w==='leather-leggings'&&M.defines.ATLAS)s=cut(s,'vM=vS*.2609;','vM=vS*.2609;if(fract(aT.x*2.)>.47)vM.x=-vM.x;');   // the clouds in the leather run on round the side, front and back were each other's mirror image there
  if(M.defines.ATLAS){s=cut(s,'#ifdef HOODM\n  vE*=mx;','vE*=1.-fon;vF*=1.-fon;\n  #ifdef HOODM\n  vE*=mx;');  // the drawn creases of v5.1 step aside
   let f=M.fragmentShader;const a=u.atl&&u.atl.value,c=u.clr&&u.clr.value,own=a&&!M.defines.METAL;
   f=cut(f,'uniform sampler2D map,','varying float vP;uniform float loose,mS;uniform sampler2D atS,clS;uniform sampler2D map,');
   // the lean of the pants' worn sheet is stored twice as strong (pants.py)
   if(own){u.atS=U.atS;u.mS=U.mS;U.a0=U.atS.value=a;M.defines.SMOOTH=1;f=cut(f,'vec3 q=texture2D(atl,vT,-.5).rgb;','vec2 gx=dFdx(vT)*.7071068,gy=dFdy(vT)*.7071068;vec3 q=vec3(0.);if(vP>.003)q=textureGrad(atl,vT,gx,gy).rgb;if(vP<.997){vec2 tS=vT;float lS=1.;'+(w==='leather-leggings'?BOW:'')+'vec3 qs=textureGrad(atS,tS,gx,gy).rgb;'+(w==='leather-tee'?CALM:'')+(w==='leather-leggings'?'qs=mix(vec3(dot(qs,vec3(.299,.587,.114))),qs,.5*lS);':'')+'q=mix(qs,q,clamp(vP,0.,1.));}')}
   if(own&&c&&SETS[w].c){u.clS=U.clS;U.c0=U.clS.value=c;f=cut(f,'vec3 a=pow(texture2D(clr,vT,-.6+2.6*nearK).rgb,vec3(2.2))','vec3 a=pow(mix(texture2D(clS,vT,-.6+2.6*nearK).rgb,texture2D(clr,vT,-.6+2.6*nearK).rgb,vP),vec3(2.2))');f=cut(f,'vc*=pow(texture2D(clr,vT,-.6+2.6*nearK).rgb,vec3(2.2));','vc*=pow(mix(texture2D(clS,vT,-.6+2.6*nearK).rgb,texture2D(clr,vT,-.6+2.6*nearK).rgb,vP),vec3(2.2));')}
   if(M.defines.SKIN){const o=f.indexOf('{ // coated stretch leather'),e=f.indexOf('#else',o);if(o<0||e<0)throw Error('folds.js does not fit this engine.js: leather');f=f.slice(0,o)+'vec3 c0=c,cn;float sh=max(vP,loose);if(sh<.996)'+STRIPS+'\n  cn=c;c=c0;'+DIM[0]+'if(sh>.004)'+f.slice(o,e)+DIM[1]+'c=sh<.004?cn:sh>.996?c:mix(cn,c,sh);\n  '+f.slice(e);Object.assign(M.defines,SHINE[w])}
   M.fragmentShader=f}
  if(SWING[w])s=cut(s,'X+=S.xyz*on+h*(f-o);','vec3 sg=h*(f-o);X+=S.xyz*on+sg*inversesqrt(1.+dot(sg,sg)/('+SWING[w]+'*'+SWING[w]+'));');
  if(w==='leather-tee'&&m.geometry.attributes.position.count<1000)M.defines.LABEL=1;   // the neck label sits a little deeper than its stitches
  M.vertexShader=s;M.needsUpdate=true}};

/* ---------- reading the file, in small bites so the page never stops ---------- */
const breath=()=>new Promise(r=>setTimeout(r,0)),bites=stop=>{let t=performance.now(),b=5;return async()=>{const u=performance.now();if(u-t>b){await breath();if(stop())throw 0;t=performance.now();b=Math.min(60,Math.max(5,(t-u)/4))}}};   // where a frame takes long, a bigger bite is not noticed either
// low and high bytes of the steps from point to point, one direction after the other
const steps_=(b,o,n,k,Out=Int16Array)=>{const L=new Uint8Array(b,o,n*k),H=new Uint8Array(b,o+n*k,n*k),d=new Out(n*k);for(let c=0;c<k;c++){let a=0;for(let i=0,j=c*n;i<n;i++,j++){const z=L[j]|H[j]<<8;a+=z>>>1^-(z&1);d[i*k+c]=a}}return d};
// the shift of every point is stored as the difference to its neighbours that came before it
const shapes=async(b,o,n,K,weld,I,go)=>{const m=n*K*3,L=new Uint8Array(b,o,m),H=new Uint8Array(b,o+m,m),D=new Int16Array(m),at=new Uint32Array(n+1),each=f=>{for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const u=I[t+e],v=I[t+(e+1)%3];if(u!==v)f(Math.max(u,v),Math.min(u,v))}};
  each(a=>at[a+1]++);for(let i=0;i<n;i++)at[i+1]+=at[i];const to=new Uint16Array(at[n]),p=at.slice();each((a,c)=>{to[p[a]++]=c});await go();
  for(let k=0,j=0;k<K;k++)for(let c=0;c<3;c++){const q=k*n*3+c;let last=0;for(let i=0;i<n;i++,j++){if(weld&&weld[i]!==i){D[q+i*3]=D[q+weld[i]*3];continue}const s=at[i],e=at[i+1],m=e-s;let v=last;if(m){v=0;for(let x=s;x<e;x++)v+=D[q+to[x]*3];v=Math.floor((2*v+m)/(2*m))}const z=L[j]|H[j]<<8;D[q+i*3]=last=v+(z>>>1^-(z&1))}await go()}return D};
// the sheet itself. Format 2: every triangle of the moving cage cut into m x m. Format 1 (the tee): the drawn skin
const sheetOf=async(b,B,H,sim,G,go)=>{const n=H.n,X0=new Float32Array(n*3),sb=new Uint16Array(n*3),sw=new Float32Array(n*3),X=sim.X;let I,weld=null,cf=null,lat=null,fl=null,X1=X0;
  if(H.v===2){const m=H.m,L=(m+1)*(m+2)/2,nf=H.nf,row=[];for(let i=0,k=0;i<=m;i++){row.push(k);k+=m+1-i}const at=(i,j)=>row[i]+j;cf=new Uint16Array(b.slice(B+H.cf,B+H.cf+nf*6));lat=new Uint16Array(b.slice(B+H.lat,B+H.lat+nf*L*2));I=new Uint32Array(nf*m*m*3);let q=0;
    for(let t=0;t<nf;t++){const o=t*L;for(let i=0;i<m;i++)for(let j=0;j<m-i;j++){I[q++]=lat[o+at(i+1,j)];I[q++]=lat[o+at(i,j+1)];I[q++]=lat[o+at(i,j)];if(i+j<m-1){I[q++]=lat[o+at(i+1,j)];I[q++]=lat[o+at(i+1,j+1)];I[q++]=lat[o+at(i,j+1)]}}
      if(H.turn&&H.turn.includes(t))for(let g=q-m*m*3;g<q;g+=3){const v=I[g];I[g]=I[g+1];I[g+1]=v}   // a few faces of the sweats look the other way than their neighbours
      for(let i=0,k=0;i<=m;i++)for(let j=0;j<=m-i;j++,k++){const p=lat[o+k]*3;for(let c=0;c<3;c++)sb[p+c]=cf[t*3+c];sw[p]=i/m;sw[p+1]=j/m;sw[p+2]=(m-i-j)/m}}
    // the corners of the cage triangles are sheet points too: they say where the counting starts
    const x=steps_(b,B+H.x,n,3,Int32Array),a=lat[at(m,0)]*3,c0=cf[0]*3,o=H.xlo||[0,1,2].map(c=>X[c0+c]-x[a+c]*H.sx);for(let i=0;i<n*3;i++)X0[i]=o[i%3]+x[i]*H.sx;
    // the sweats: the file has the ironed cloth, and the way from the cloth as it was photographed to it
    if(H.flat&&H.fl!==undefined){fl=steps_(b,B+H.fl,n,3);X1=X0.slice();for(let i=0;i<n*3;i++)X0[i]-=fl[i]*H.sd;if(H.fr!==undefined){const r=steps_(b,B+H.fr,n,3);for(let i=0;i<n*3;i++)X0[i]-=r[i]*H.sd}}let far=0;for(let t=0;t<nf;t+=7){const a=lat[t*L+at(0,m)]*3,c=cf[t*3+1]*3;for(let k=0;k<3;k++)far=Math.max(far,Math.abs(X0[a+k]-X[c+k]))}if(far>.002)throw Error('belong to an older model and have to be calculated again');sheetOf.at=at;
  }else{weld=new Uint16Array(b.slice(B+H.w,B+H.w+n*2));const skin=G.children.find(m=>m.geometry.attributes.position.count===n&&m.geometry.attributes.aT);if(!skin)throw Error('belong to an older model and have to be calculated again');const g=skin.geometry,P=g.attributes.position.array,bi=g.attributes.bi.array,bw=g.attributes.bw.array,lo=H.lo,hi=H.hi,ix=g.index.array;I=new Uint32Array(ix.length);for(let i=0;i<ix.length;i++)I[i]=weld[ix[i]];
    for(let i=0;i<n;i++){const q=c=>lo[c]+P[i*3+c]/65535*(hi[c]-lo[c]);X0[i*3]=q(0);X0[i*3+1]=q(2);X0[i*3+2]=-q(1);for(let c=0;c<3;c++)sb[i*3+c]=bi[i*3+c];sw[i*3+1]=bw[i*2]/255;sw[i*3+2]=bw[i*2+1]/255;sw[i*3]=1-sw[i*3+1]-sw[i*3+2]}sheetOf.skin=skin}
  await go();return{X0,X1,fl,sb,sw,I,weld,cf,lat}};
// the neighbours of every point in order, eight at most: enough to know which way it faces
const rings=(n,I)=>{const at=new Uint32Array(n+1),R=new Float32Array(n*8);for(let t=0;t<I.length;t+=3)if(I[t]!==I[t+1]&&I[t+1]!==I[t+2]&&I[t]!==I[t+2])for(let e=0;e<3;e++)at[I[t+e]+1]++;for(let i=0;i<n;i++)at[i+1]+=at[i];const p=at.slice(),a=new Uint32Array(at[n]),b=new Uint32Array(at[n]);for(let t=0;t<I.length;t+=3)if(I[t]!==I[t+1]&&I[t+1]!==I[t+2]&&I[t]!==I[t+2])for(let e=0;e<3;e++){const i=I[t+e],q=p[i]++;a[q]=I[t+(e+1)%3];b[q]=I[t+(e+2)%3]}
  const L=[];for(let i=0;i<n;i++){const s=at[i],e=at[i+1];L.length=0;if(e>s){let st=s;for(let q=s;q<e;q++){let first=true;for(let r=s;r<e;r++)if(b[r]===a[q]){first=false;break}if(first){st=q;break}}let v=a[st],shut=false;for(let k=0;k<=e-s;k++){L.push(v);let q=-1;for(let r=s;r<e;r++)if(a[r]===v){q=r;break}if(q<0)break;v=b[q];if(v===L[0]){shut=true;break}}
     while(L.length>(shut?8:7))L.splice(1+(L.length*3>>2)%(L.length-2),1);while(L.length<8)L.push(shut?L[0]:i)}else while(L.length<8)L.push(i);for(let k=0;k<8;k++)R[i*8+k]=L[k]}return{R,at,a,b}};

/* ---------- the two small pictures: how far every sheet point moves and how deep it lies, then which way it faces ---------- */
const VS=`void main(){gl_Position=vec4(position.xy,0.,1.);}`,quad=new T.Mesh(new T.PlaneGeometry(2,2)),flat=new T.Scene(),eye=new T.Camera();quad.frustumCulled=false;flat.add(quad);
const pass=(n,D,U,f)=>new T.ShaderMaterial({defines:D,uniforms:U,depthTest:false,depthWrite:false,blending:T.NoBlending,vertexShader:VS,fragmentShader:`precision highp float;precision highp int;uniform highp sampler2D pc,fw;
 ivec2 spot(float i){int k=int(i+.5);return ivec2(k%${SW},k/${SW});}
 vec4 per(vec4 a,int j){float q=floor(a.w/1024.),x=q/1023.,y=(a.w-q*1024.)/1023.;vec3 w=vec3(x,y,1.-x-y);vec4 g=vec4(0.);for(int c=0;c<3;c++){int i=int(a[c]+.5);g+=w[c]*texelFetch(fw,ivec2(i%64,i/64+HH*j),0);}return g;}
 ${f}`});
const FAR=`uniform highp sampler2D fd,nz,fl;uniform int ur[KP],un;uniform float gain,rest,loose;
 void main(){ivec2 c=ivec2(gl_FragCoord.xy);int i=c.y*${SW}+c.x;if(i>=NV){gl_FragColor=vec4(0.);return;}
  vec4 a=texelFetch(pc,c,0),S=vec4(0.),M=per(a,KP);float P=M.x;
  for(int r=0;r<un;r++){int j=ur[r];vec4 g=per(a,j);for(int k=0;k<4;k++){if(g[k]<.004)continue;int t=i+(j*4+k)*NV;S+=g[k]*texelFetch(fd,ivec2(t%FW,t/FW),0);}}
  S*=gain*(1.-P*(1.-rest));vec3 n=texelFetch(nz,c,0).xyz;float d=dot(S.xyz,n);if(d<0.){S.xyz-=n*d*.85*loose;d*=1.-.85*loose;}   // lying down: folds rise away from the layer below, never through it
  float q=d>0.?M.y:M.z;S.xyz=(S.xyz-n*d)*M.w+n*d*M.w/(1.+abs(d)*M.w*q);   // in the hollow of a knee there is little room: folds may only go as far as the cloth on the other side of the bend lets them
  #ifdef FLAT
  S.xyz+=texelFetch(fl,c,0).xyz*(1.-P);
  #endif
  gl_FragColor=S;}`;
// where every sheet point really is, in the pose the cloth has now. Only the rest of a division by 1/16 m is kept: neighbours are a centimetre apart, and a phone's 16 bit numbers are exact to a hundredth of a millimetre that way
const POSE=`uniform highp sampler2D xr,sa,bp,bq,br;vec3 rot(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}
 void main(){ivec2 c=ivec2(gl_FragCoord.xy);int i=c.y*${SW}+c.x;if(i>=NV){gl_FragColor=vec4(0.);return;}
  vec4 a=texelFetch(pc,c,0);float g=floor(a.w/1024.),x=g/1023.,y=(a.w-g*1024.)/1023.;vec3 w=vec3(x,y,1.-x-y),X=texelFetch(xr,c,0).xyz+texelFetch(sa,c,0).xyz,p=vec3(0.);
  for(int k=0;k<3;k++){int b=int(a[k]+.5);ivec2 e=ivec2(b%64,b/64);p+=w[k]*(rot(texelFetch(bq,e,0),X-texelFetch(br,e,0).xyz)+texelFetch(bp,e,0).xyz);}
  gl_FragColor=vec4(p-floor(p*16.+.5)/16.,1.);}`;
// which way it faces. Worn or pulled, that is measured on the cloth as it is drawn: folds measured on the flat cut and then bent round a body are up to 30 degrees off, and leather showed it as ragged patches of light. Cloth that keeps the creases of its photo (P) is lit as before
const FACE=`uniform highp sampler2D xr,r1,r2,nz,sa,sp,bq;vec3 at(float i){ivec2 c=spot(i);return texelFetch(xr,c,0).xyz+texelFetch(sa,c,0).xyz;}
 vec3 rot(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}vec3 to(float i,vec3 o){vec3 d=texelFetch(sp,spot(i),0).xyz-o;return d-floor(d*16.+.5)/16.;}
 void main(){ivec2 c=ivec2(gl_FragCoord.xy);int i=c.y*${SW}+c.x;if(i>=NV){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec4 a=texelFetch(r1,c,0),b=texelFetch(r2,c,0),z=texelFetch(pc,c,0);vec3 n0=texelFetch(nz,c,0).xyz,n=vec3(0.),m=vec3(0.),o,p,q;float P=per(z,KP).x,l;
  if(P>.003){o=texelFetch(xr,c,0).xyz+texelFetch(sa,c,0).xyz;p=at(b.w)-o;for(int k=0;k<8;k++){q=at(k<4?a[k]:b[k-4])-o;n+=cross(p,q);p=q;}l=length(n);n=l>1e-12?n/l:n0;}
  if(P<.997){o=texelFetch(sp,c,0).xyz;p=to(b.w,o);for(int k=0;k<8;k++){q=to(k<4?a[k]:b[k-4],o);m+=cross(p,q);p=q;}l=length(m);
   if(l>1e-12){m/=l;float g=floor(z.w/1024.),x=g/1023.,y=(z.w-g*1024.)/1023.;vec3 w=vec3(x,y,1.-x-y),f=vec3(0.),e;vec4 Q[3];for(int k=0;k<3;k++){int j=int(z[k]+.5);Q[k]=texelFetch(bq,ivec2(j%64,j/64),0);f+=w[k]*rot(vec4(-Q[k].xyz,Q[k].w),m);}   // back into the flat cut: the points of the garment are turned by the same cloth again when they are drawn
    e=m;for(int k=0;k<3;k++)e-=w[k]*rot(Q[k],f);for(int k=0;k<3;k++)f+=w[k]*rot(vec4(-Q[k].xyz,Q[k].w),e);l=length(f);m=l>.05?f/l:n0;}else m=n0;}
  vec3 f=P>=.997?n:P<=.003?m:normalize(mix(m,n,P)+n0*1e-4);gl_FragColor=vec4(f-n0,P);}`;
const tex_=(a,n,t=T.FloatType)=>{const h=Math.ceil(n/SW),c=a.constructor,d=new c(SW*h*4);d.set(a);const q=new T.DataTexture(d,SW,h,T.RGBAFormat,t);q.needsUpdate=true;q.onUpdate=()=>{q.image={data:null,width:SW,height:h};q.onUpdate=null};return q};
let able;const can=R=>{if(able!==undefined)return able;able=false;if(R.capabilities.isWebGL2&&R.capabilities.maxVertexTextures>=8&&(R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float'))){const t=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false}),o=R.getRenderTarget(),g=R.getContext();R.setRenderTarget(t);able=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;R.setRenderTarget(o);t.dispose()}return able};

/* ---------- a piece gets its folds ---------- */
const CORDR=.035;
const make=async(w,b,sim,smooth,stop)=>{const{G,u,U}=sim.sheet,go=bites(stop),hl=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl))),B=4+hl,K=H.k,n=H.n,nb=H.nb,KP=K/4,X=sim.X,v2=H.v===2,old=()=>{throw Error('belong to an older model and have to be calculated again')};
  if([0,1,2].some(c=>Math.abs(u.lo.value.getComponent(c)-H.lo[c])+Math.abs(u.hi.value.getComponent(c)-H.hi[c])>1e-5)||nb!==sim.p.ns)old();if(H.cage!==undefined){let a=0;for(let i=0;i<nb*3;i++)a+=X[i];if(Math.abs(a-H.cage)>.002)old()}
  const Z=await sheetOf(b,B,H,sim,G,go),{X0,X1,fl,sb,sw,I,weld}=Z;const F=steps_(b,B+H.f,nb*K,6);await go();const Bd=steps_(b,B+H.b,nb*K,6);await go();const D=await shapes(b,B+H.d,n,K,weld,I,go);const ring8=rings(n,I);await go();
  // which way the smooth sheet faces, counted the same way as on the graphics card
  const N0=new Float32Array(n*4),R8=ring8.R;for(let i=0;i<n;i++){let x=0,y=0,z=0,p=R8[i*8+7]*3,px=X0[p]-X0[i*3],py=X0[p+1]-X0[i*3+1],pz=X0[p+2]-X0[i*3+2];for(let k=0;k<8;k++){const q=R8[i*8+k]*3,qx=X0[q]-X0[i*3],qy=X0[q+1]-X0[i*3+1],qz=X0[q+2]-X0[i*3+2];x+=py*qz-pz*qy;y+=pz*qx-px*qz;z+=px*qy-py*qx;px=qx;py=qy;pz=qz}const l=Math.hypot(x,y,z)||1;N0[i*4]=x/l;N0[i*4+1]=y/l;N0[i*4+2]=z/l}await go();
  // how deep every point lies between its neighbours (folds hold less light)
  const deep=x=>{const N=new Float32Array(n*3),L=new Float32Array(n*3),A=new Float32Array(n);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;if(a===b||b===c||a===c)continue;const ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const i of[a,b,c]){N[i]+=nx;N[i+1]+=ny;N[i+2]+=nz;A[i/3]+=3;for(let k=0;k<3;k++)L[i+k]+=x[a+k]+x[b+k]+x[c+k]-3*x[i+k]}}
    let C=new Float32Array(n);for(let i=0;i<n*3;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;if(A[i/3])C[i/3]=(L[i]*N[i]+L[i+1]*N[i+1]+L[i+2]*N[i+2])/l/A[i/3]}
    for(let r=0;r<2;r++){const S=new Float32Array(n),Z=new Float32Array(n);for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],s=C[a]+C[b]+C[c];S[a]+=s;S[b]+=s;S[c]+=s;Z[a]+=3;Z[b]+=3;Z[c]+=3}for(let i=0;i<n;i++)if(Z[i])C[i]=S[i]/Z[i]}return C};
  const half=T.DataUtils.toHalfFloat,HT=new Uint16Array(65536);for(let i=0;i<65536;i++)HT[i]=half((i>32767?i-65536:i)*H.sd);await go();
  const Wd=2048,hh=Math.ceil(n*K/Wd),fd=new Uint16Array(Wd*hh*4),C0=deep(X1),x=new Float32Array(n*3);for(let k=0;k<K;k++){const q=k*n*3;for(let i=0;i<n*3;i++)x[i]=X1[i]+D[q+i]*H.sd;await go();const C=deep(x);await go();for(let i=0;i<n;i++){const o=(k*n+i)*4,a=weld?weld[i]:i,e=(C[a]-C0[a])*H.deep;for(let c=0;c<3;c++)fd[o+c]=HT[D[q+i*3+c]&65535];fd[o+3]=half(clip(e>0?-e:-e*.4,-.62,.16))}await go()}
  const fc=H.flat&&H.fc!==undefined?new Uint8Array(b,B+H.fc,n):null;

  /* where every drawn point sits on the sheet: straight from its cage triangle, or, for what hangs on other points (lining, straps, loops), at the nearest place */
  const P=sim.p,cloth=P.n-P.chains.reduce((a,c)=>a+c[1],0),lo=H.lo,hi=H.hi,key=(a,b,c)=>a<b?b<c?(a*4096+b)*4096+c:a<c?(a*4096+c)*4096+b:(c*4096+a)*4096+b:a<c?(b*4096+a)*4096+c:b<c?(b*4096+c)*4096+a:(c*4096+b)*4096+a;
  const tri=new Map();if(v2)for(let t=0;t<H.nf;t++)tri.set(key(Z.cf[t*3],Z.cf[t*3+1],Z.cf[t*3+2]),t);const at=sheetOf.at,m=H.m,L=v2?(m+1)*(m+2)/2:0,skin=sheetOf.skin;
  const cell=.012,grid=new Map(),gk=(a,b,c)=>(a+512)*1048576+(b+512)*1024+c+512;for(let i=0;i<n;i++){if(weld&&weld[i]!==i)continue;const k=gk(Math.floor(X0[i*3]/cell),Math.floor(X0[i*3+1]/cell),Math.floor(X0[i*3+2]/cell)),l=grid.get(k);l?l.push(i):grid.set(k,[i])}await go();
  const out={p:[0,0,0],w:[0,0]};
  // two layers often lie in the very same place, at a zip or under a strap. A point only looks at the cloth it is joined to: what lies within 5 cm of its own cage points, measured along the fabric
  const kin=(()=>{if(!v2)return()=>null;const nx=Array.from({length:nb},()=>new Set());for(let t=0;t<Z.cf.length;t+=3)for(let e=0;e<3;e++){const a=Z.cf[t+e],b=Z.cf[t+(e+1)%3];if(a!==b){nx[a].add(b);nx[b].add(a)}}const mem=new Map();
   return b=>{if(b>=nb||!nx[b].size)return null;let M=mem.get(b);if(M)return M;M=new Map([[b,0]]);const q=[b];for(let h=0;h<q.length;h++){const i=q[h],d=M.get(i);for(const j of nx[i]){const e=d+Math.hypot(X[i*3]-X[j*3],X[i*3+1]-X[j*3+1],X[i*3+2]-X[j*3+2]);if(e<.05&&!(M.get(j)<=e+1e-6)){M.set(j,e);q.push(j)}}}mem.set(b,M);return M}})();
  const near=(x,y,z,own)=>{const a=Math.floor(x/cell),b=Math.floor(y/cell),d=Math.floor(z/cell);let bd=9,bi=-1;for(let R=1;R<5&&bi<0;R+=1)for(let r=-R;r<=R;r++)for(let s=-R;s<=R;s++)for(let t=-R;t<=R;t++){const l=grid.get(gk(a+r,b+s,d+t));if(l)for(const j of l){if(own&&!own.has(sb[j*3]))continue;const e=(X0[j*3]-x)**2+(X0[j*3+1]-y)**2+(X0[j*3+2]-z)**2;if(e<bd){bd=e;bi=j}}}if(bi<0)return false;
    let best=1e9;for(let q=ring8.at[bi];q<ring8.at[bi+1];q++){const A=bi*3,Bq=ring8.a[q]*3,C=ring8.b[q]*3,ux=X0[Bq]-X0[A],uy=X0[Bq+1]-X0[A+1],uz=X0[Bq+2]-X0[A+2],vx=X0[C]-X0[A],vy=X0[C+1]-X0[A+1],vz=X0[C+2]-X0[A+2],dx=x-X0[A],dy=y-X0[A+1],dz=z-X0[A+2],uu=ux*ux+uy*uy+uz*uz,uv=ux*vx+uy*vy+uz*vz,vv=vx*vx+vy*vy+vz*vz,du=dx*ux+dy*uy+dz*uz,dv=dx*vx+dy*vy+dz*vz,g=uu*vv-uv*uv;if(g<1e-16)continue;let s=clip((vv*du-uv*dv)/g,0,1),t=clip((uu*dv-uv*du)/g,0,1);const o=s+t;if(o>1){s/=o;t/=o}const e=(dx-ux*s-vx*t)**2+(dy-uy*s-vy*t)**2+(dz-uz*s-vz*t)**2;if(e<best){best=e;out.p[0]=bi;out.p[1]=ring8.a[q];out.p[2]=ring8.b[q];out.w[0]=s;out.w[1]=t}}
    if(best>1e8){out.p[0]=out.p[1]=out.p[2]=bi;out.w[0]=out.w[1]=0}return true};
  // some points lie over a gap between two panels, at an armhole for example, where the sheet has nothing. The nearest edge is once the one side and once the other, and neighbours were torn apart. They take a share of the three cage points that carry them instead
  const sheetAt=v2?new Int32Array(nb).fill(-1):null;if(v2)for(let t=0;t<H.nf;t++)for(let e=0;e<3;e++){const c=Z.cf[t*3+e];if(sheetAt[c]<0)sheetAt[c]=Z.lat[t*L+(e===0?at(m,0):e===1?at(0,m):at(0,0))]}
  const across=(b0,b1,b2,w1,w2,x,y,z)=>{if(!v2||b0>=nb||b1>=nb||b2>=nb)return;const p=[sheetAt[b0],sheetAt[b1],sheetAt[b2]];if(p.some(v=>v<0))return;const d=away(x,y,z),op=out.p,ow=out.w;out.p=p;out.w=[w1,w2];if(away(x,y,z)>Math.max(.004,d-.001)){out.p=op;out.w=ow}};
  let lk=-1,lt;const place=(b0,b1,b2,w1,w2,x,y,z)=>{if(b0>=cloth||b1>=cloth&&w1>.002||b2>=cloth&&w2>.002)return false;const k=v2&&b0<nb?key(b0,b1,b2):-1;if(k>=0){if(k!==lk){lk=k;lt=tri.get(k)}if(lt!==undefined){const c=Z.cf,q=lt*3,w0=1-w1-w2,wt=e=>c[q+e]===b0?w0:c[q+e]===b1?w1:w2;let i=wt(0)*m,j=wt(1)*m,fi=Math.min(m-1,Math.floor(i+1e-6)),fj=Math.floor(j+1e-6);if(fi+fj>m-1)fj=m-1-fi;let u=clip(i-fi,0,1),v=clip(j-fj,0,1);const o=lt*L,A=at(fi+1,fj),Bq=at(fi,fj+1);out.p[0]=Z.lat[o+A];out.p[1]=Z.lat[o+Bq];
      if(u+v<=1||fi+fj+1>m-1){const s=u+v;if(s>1){u/=s;v/=s}out.p[2]=Z.lat[o+at(fi,fj)];out.w[0]=v;out.w[1]=1-u-v}else{out.p[0]=Z.lat[o+at(fi+1,fj+1)];out.p[1]=Z.lat[o+A];out.p[2]=Z.lat[o+Bq];out.w[0]=1-v;out.w[1]=1-u}return true}}return near(x,y,z)};
  const away=(x,y,z)=>{const[a,b,d]=out.p,[s,t]=out.w,q=e=>(1-s-t)*X0[a*3+e]+s*X0[b*3+e]+t*X0[d*3+e];return Math.hypot(x-q(0),y-q(1),z-q(2))};
  const sit=async(pos,bi,bw,self,light)=>{const c=pos.count,p=pos.array,B3=bi.array,W2=bw.array,fi=new Uint32Array(c*3);for(let i=0;i<c;i++){if(i%4096===4095)await go();const x=lo[0]+p[i*3]/65535*(hi[0]-lo[0]),y=lo[2]+p[i*3+2]/65535*(hi[2]-lo[2]),z=-(lo[1]+p[i*3+1]/65535*(hi[1]-lo[1]));
     if(self){out.p[0]=out.p[1]=out.p[2]=weld[i];out.w[0]=out.w[1]=0}else{if(!place(B3[i*3],B3[i*3+1],B3[i*3+2],W2[i*2]/255,W2[i*2+1]/255,x,y,z))continue;
      // what lies on top of the cloth, a pocket or a tape, goes with the cloth right below it and keeps its distance
      if(away(x,y,z)>.0006){const own=v2&&B3[i*3]<nb&&tri.has(key(B3[i*3],B3[i*3+1],B3[i*3+2])),op=out.p,ow=out.w,d=away(x,y,z);out.p=[0,0,0];out.w=[0,0];if(!near(x,y,z,kin(B3[i*3]))){if(own){out.p=op;out.w=ow}else near(x,y,z)}
       // the raised edge of a panel is centimetres away from any cloth: which one is nearest changes from point to point there. It stays with the cloth that carries it, unless another is twice as near
       if(own){const e=away(x,y,z);if(e>.005&&e>d*.5){out.p=op;out.w=ow}}else across(B3[i*3],B3[i*3+1],B3[i*3+2],W2[i*2]/255,W2[i*2+1]/255,x,y,z)}}
     const[a,b,d]=out.p,[wb,wd]=out.w,wa=1-wb-wd,o=e=>wa*N0[a*4+e]+wb*N0[b*4+e]+wd*N0[d*4+e],q=e=>wa*X0[a*3+e]+wb*X0[b*3+e]+wd*X0[d*3+e];let nx=o(0),ny=o(1),nz=o(2);const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;let h=(x-q(0))*nx+(y-q(1))*ny+(z-q(2))*nz;const all=Math.hypot(x-q(0),y-q(1),z-q(2));if(all>.005)h=h<0?-all:all;   // far away is far away, sideways too
     const s=light?Math.max(1,Math.round(wa*light[a]+wb*light[b]+wd*light[d])):0;
     const g=Math.abs(nx)+Math.abs(ny)+Math.abs(nz);let ox=nx/g,oy=ny/g;if(nz<0){const t=ox;ox=(1-Math.abs(oy))*(ox<0?-1:1);oy=(1-Math.abs(t))*(oy<0?-1:1)}const r=Math.round;
     fi[i*3]=a|b<<16;fi[i*3+1]=d|clip(r(h/1.5e-4)+128,1,255)<<16|s<<24;fi[i*3+2]=r(wb*255)|r(wd*255)<<8|r((ox*.5+.5)*255)<<16|r((oy*.5+.5)*255)<<24}
    return new T.BufferAttribute(fi,3)};
  const put=[],swaps=[];for(const M of G.children){const g=M.geometry,a=g.attributes;if(!a.bi)continue;const shell=fc&&M.userData.name==='shell';if(g.userData.poses){const S=[];for(const q of g.userData.poses)S.push(await sit(q.position,q.bi,q.bw,false,null));const by=q=>S[g.userData.poses.findIndex(e=>e.bi===q)],f=()=>{const s=by(g.attributes.bi),t=by(g.attributes.bi2);if(g.attributes.fi!==s||g.attributes.fi2!==t){g.setAttribute('fi',s);g.setAttribute('fi2',t)}};swaps.push(f);put.push(f);continue}
    const s=await sit(a.position,a.bi,a.bw,M===skin&&!v2,shell?fc:null),t=a.pos2?await sit(a.pos2,a.bi2,a.bw2,false,null):null;put.push(()=>{g.setAttribute('fi',s);if(t)g.setAttribute('fi2',t)})}

  /* things that are rigid or loose, like pouches, clips and laces, and the zip slider: their own points move with the cloth below them. That needs a few sheet points here too */
  const eyes=new Map(),want=[];const ask=t=>{if(!t||eyes.has(t[2]))return;if(place(t[0][0],t[0][1],t[0][2],t[1][1],t[1][2],...t[2]))eyes.set(t[2],[want.push(out.p[0])-1,want.push(out.p[1])-1,want.push(out.p[2])-1,out.w.slice()])};
  if(P.track)for(const t of P.track){ask(t[1]);ask(t[2])}if(P.flaps)for(const f of P.flaps)ask([f.b,f.w,f.c,f.n]);const zero=want.length;let corner=null;const loose=P.frames.length||P.chains.length;if(loose&&v2){corner=new Int32Array(nb).fill(-1);for(let t=0;t<H.nf;t++)for(let e=0;e<3;e++){const c=Z.cf[t*3+e];if(corner[c]<0)corner[c]=want.push(Z.lat[t*L+(e===0?at(m,0):e===1?at(0,m):at(0,0))])-1}}
  const nw=want.length,DW=new Float32Array(K*nw*3);for(let k=0;k<K;k++)for(let i=0;i<nw;i++)for(let c=0;c<3;c++)DW[(k*nw+i)*3+c]=D[(k*n+want[i])*3+c]*H.sd*H.gain;await go();

  /* ---------- on the graphics card ---------- */
  const Hh=sim.Hh,W=new Float32Array(64*Hh*(KP+1)*4),fw=new T.DataTexture(W,64,Hh*(KP+1),T.RGBAFormat,T.FloatType),pcA=new Float32Array(n*4),xr=new Float32Array(n*4),r1=new Float32Array(n*4),r2=new Float32Array(n*4);fw.needsUpdate=true;
  for(let i=0;i<n;i++){for(let c=0;c<3;c++){pcA[i*4+c]=sb[i*3+c];xr[i*4+c]=X0[i*3+c]}pcA[i*4+3]=Math.round(sw[i*3]*1023)*1024+Math.round(sw[i*3+1]*1023);for(let c=0;c<4;c++){r1[i*4+c]=R8[i*8+c];r2[i*4+c]=R8[i*8+4+c]}}
  const V={pc:{value:tex_(pcA,n)},xr:{value:tex_(xr,n)},r1:{value:tex_(r1,n)},r2:{value:tex_(r2,n)},nz:{value:tex_(N0,n)},fw:{value:fw}};await go();const fdT=new T.DataTexture(fd,Wd,hh,T.RGBAFormat,T.HalfFloatType);fdT.needsUpdate=true;fdT.onUpdate=()=>{fdT.image={data:null,width:Wd,height:hh};fdT.onUpdate=null};V.fd={value:fdT};
  if(fl){const a=new Float32Array(n*4);for(let i=0;i<n;i++)for(let c=0;c<3;c++)a[i*4+c]=fl[i*3+c]*H.sd;V.fl={value:tex_(a,n)}}else V.fl={value:ZERO};const ur=new Int32Array(KP),un={value:0},lie={value:0},rt=()=>{const t=new T.WebGLRenderTarget(SW,Math.ceil(n/SW),{type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false,generateMipmaps:false});t.texture.generateMipmaps=false;return t},S1=rt(),S2=rt(),S3=rt(),def={NV:n,KP,HH:Hh,FW:Wd,...(fl?{FLAT:1}:{})};
  const m1=pass(n,def,{...V,ur:{value:ur},un,gain:{value:H.gain},rest:{value:H.rest},loose:lie},FAR),m3=pass(n,def,{...V,sa:{value:S1.texture},bp:u.bp,bq:u.bq,br:u.br},POSE),m2=pass(n,def,{...V,sa:{value:S1.texture},sp:{value:S3.texture},bq:u.bq},FACE);let stale=true,moved=true;
  // how far the points move only when the folds change; which way they face whenever the cloth has moved
  const draw=R=>{const l=sim.loose||0;if(Math.abs(l-lie.value)>.002){lie.value=l;stale=true}if(!stale&&!moved)return;const o=R.getRenderTarget(),go=(m,t)=>{quad.material=m;R.setRenderTarget(t);R.render(flat,eye)};if(stale){stale=false;go(m1,S1)}moved=false;go(m3,S3);go(m2,S2);R.setRenderTarget(o)};

  /* ---------- which folds belong to this moment: compare stretch (sim.tt) and bending with every calculated position ---------- */
  const oP=64*Hh*KP*4,E=new Float32Array(nb*K),Q=new Float32Array(nb*K),AJ=sim.adj,off=64*Hh*4,FS=new Float32Array(nb*K*12),Gw=[1,1,1,Math.SQRT2,Math.SQRT2,Math.SQRT2];for(let i=0;i<nb*K;i++)for(let c=0;c<6;c++){FS[i*12+c]=F[i*6+c]*H.sf*Gw[c]/H.s;FS[i*12+6+c]=Bd[i*6+c]*H.sb0*Gw[c]/H.sb}await go();
  const cf=v2?Z.cf:sim.f,ed=[],eq=[];{const seen=new Set();for(let t=0;t<cf.length;t+=3)for(let k=0;k<3;k++){const a=cf[t+k],b=cf[t+(k+1)%3],i=Math.min(a,b),j=Math.max(a,b),h=i*4096+j;if(i===j||seen.has(h))continue;seen.add(h);ed.push(i,j)}}
  const NN=new Float32Array(nb*3),ways=x=>{const N=NN,f=cf;N.fill(0);for(let k=0;k<f.length;k+=3){const a=f[k]*3,b=f[k+1]*3,c=f[k+2]*3,ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;N[a]+=nx;N[a+1]+=ny;N[a+2]+=nz;N[b]+=nx;N[b+1]+=ny;N[b+2]+=nz;N[c]+=nx;N[c+1]+=ny;N[c+2]+=nz}for(let i=0;i<nb*3;i+=3){const l=Math.sqrt(N[i]*N[i]+N[i+1]*N[i+1]+N[i+2]*N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}return N};
  const ne=ed.length/2,deg=new Float32Array(nb),N1=ways(X);let up=0;for(let i=0;i<n;i+=7){const j=sb[i*3]*3;up+=N0[i*4]*N1[j]+N0[i*4+1]*N1[j+1]+N0[i*4+2]*N1[j+2]}up=up<0?-1:1;for(let e=0;e<ne;e++){const i=ed[2*e]*3,j=ed[2*e+1]*3;let x=X[j]-X[i],y=X[j+1]-X[i+1],z=X[j+2]-X[i+2];const L=Math.hypot(x,y,z)||1;x/=L;y/=L;z/=L;eq.push(x*x,y*y,z*z,x*y,x*z,y*z,1/L,((N1[j]-N1[i])*x+(N1[j+1]-N1[i+1])*y+(N1[j+2]-N1[i+2])*z)/L);deg[i/3]++;deg[j/3]++}
  const Ed=Uint16Array.from(ed),Eq=Float32Array.from(eq),V12=new Float32Array(nb*12),Rn=new Float32Array(nb*6),Rb=new Float32Array(nb*6),Ro=new Float32Array(nb*4),Rp=new Float32Array(nb*4),room=H.room||[1.2,.35,.7];let fresh=false;
  // neighbours once, packed: the mean over a patch is taken many times
  const from=new Uint32Array(nb+1),to=[],nx=Array.from({length:nb},()=>[]);if(v2)for(let e=0;e<ne;e++){nx[ed[2*e]].push(ed[2*e+1]);nx[ed[2*e+1]].push(ed[2*e])}else for(let i=0;i<nb;i++)for(let g=i*12;g<i*12+12;g++){const j=AJ[g];if(j<0)break;if(j<nb)nx[i].push(j)}for(let i=0;i<nb;i++){to.push(...nx[i]);from[i+1]=to.length}const To=Uint16Array.from(to);
  const ring=(a,b,m)=>{for(let i=0;i<nb;i++){const o=i*m,s=from[i],e=from[i+1],f=1/(e-s+1);for(let k=0;k<m;k++)b[o+k]=a[o+k];for(let g=s;g<e;g++){const q=To[g]*m;for(let k=0;k<m;k++)b[o+k]+=a[q+k]}for(let k=0;k<m;k++)b[o+k]*=f}};
  const feel=()=>{const x=sim.xm||sim.xd,t=sim.tt,N=ways(x);Rn.fill(0);for(let i=0;i<nb*4;i+=4){Ro[i]=Ro[i+1]=0;Ro[i+2]=1}for(let e=0;e<ne;e++){const a=Ed[2*e],b=Ed[2*e+1],i=a*3,j=b*3,q=e*8,dx=x[j]-x[i],dy=x[j+1]-x[i+1],dz=x[j+2]-x[i+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,k=((N[j]-N[i])*dx+(N[j+1]-N[i+1])*dy+(N[j+2]-N[i+2])*dz)/l*Eq[q+6]-Eq[q+7];for(let c=0;c<6;c++){const v=k*Eq[q+c];Rn[a*6+c]+=v;Rn[b*6+c]+=v}
     // how sharply it is bent here, hollow or round (1/m), and the shortest any edge has become
     const y=up*((N[j]-N[i])*dx+(N[j+1]-N[i+1])*dy+(N[j+2]-N[i+2])*dz)/(l*l),u=l*Eq[q+6];for(const o of[a*4,b*4]){if(-y>Ro[o])Ro[o]=-y;if(y>Ro[o+1])Ro[o+1]=y;if(u<Ro[o+2])Ro[o+2]=u}}
    for(let i=0;i<nb*4;i+=4)Ro[i+2]=hermite(room[1],room[2],Ro[i+2]);ring(Ro,Rp,4);for(let i=0;i<nb;i++){const o=oP+i*4,q=i*4,u=Rp[q]*room[0]-W[o+1],v=Rp[q+1]*room[0]-W[o+2],w=Rp[q+2]-W[o+3];if(u*u+v*v>.25||w*w>1e-4)fresh=true;W[o+1]+=u*.5;W[o+2]+=v*.5;W[o+3]+=w*.5}
    for(let i=0;i<nb;i++){const f=2/(deg[i]||1);for(let c=0;c<6;c++)Rn[i*6+c]*=f}ring(Rn,Rb,6);ring(Rb,Rn,6);
    for(let i=0;i<nb;i++)for(let c=0;c<6;c++){V12[i*12+c]=(c<3?t[i*4+c]:t[off+i*4+c-3])*Gw[c]/H.s;V12[i*12+6+c]=Rn[i*6+c]*Gw[c]/H.sb}};
  for(let i=0;i<nb;i++)W[oP+i*4+3]=1;let first=true,last=0,a=E,c_=Q,mo=0,turn=0;const whole=new Float32Array(K),mem=H.mem>0,Me=mem?new Float32Array(nb*K):null;if(mem)for(let i=0;i<nb;i++)for(let k=0;k<K;k++)Me[i*K+k]=(H.mode0||[])[k]||0;
  // a hand on the cloth: the fabric around it can't keep the creases of a photo
  let grab=null,g0=null,close=null;const Dn=new Float32Array(nb),hand=()=>{if(!v2)return 0;const g=sim.grab;if(g!==grab){grab=g;if(g&&g.i[0]<nb){const s=g.i[0];g0=[sim.x[s*3],sim.x[s*3+1],sim.x[s*3+2]];Dn.fill(9);Dn[s]=0;const q=[s];for(let h=0;h<q.length&&h<4e4;h++){const i=q[h];for(let e=from[i];e<from[i+1];e++){const j=To[e],d=Dn[i]+Math.hypot(X[i*3]-X[j*3],X[i*3+1]-X[j*3+1],X[i*3+2]-X[j*3+2]);if(d<.16&&d<Dn[j]-1e-5){Dn[j]=d;q.push(j)}}}close=Float32Array.from(Dn,d=>1-hermite(.075,.15,d))}}
    if(!g||!close||g.i[0]>=nb)return 0;const s=g.i[0]*3;return hermite(.004,.03,Math.hypot(sim.x[s]-g0[0],sim.x[s+1]-g0[1],sim.x[s+2]-g0[2]))};
  // in small steps, one per frame, so a phone keeps its frame rate
  // untouched means: as this woman or this man wears it, or as it hangs empty. While one turns into the other, so does the measure. A file without the man learns him from the piece at rest
  const kW=H.names.indexOf('worn'),kM=-1/* how it lies on him is learned from the piece at rest, as for a file without a man */,kE=v2||H.wear===0?H.names.indexOf('empty'):-1,Rf=new Float32Array(nb*12),mine=kM<0?new Float32Array(nb*12):null;let Rd=new Float32Array(nb),Re=new Float32Array(nb),known=0;
  const man=()=>{if(!sim.me)return 0;const m=sim.me.who!=='w'?1:0;if(!sim.was)return m;const u=clip(sim.turned,0,1),q=u*u*(3-2*u);return m?q:1-q};
  // loose cotton never comes to rest twice in quite the same creases. So while nobody holds it, the measure slowly follows the cloth, a little way: what stays open or folded back keeps its calculated folds
  const Of=v2?new Float32Array(nb*12):null,FOL=.8,CAP=H.cap||11;let ot=0;
  const follow=()=>{const t=performance.now(),q=ot?1-Math.exp(-Math.min(.25,(t-ot)/1000)/FOL):1;ot=t;if(sim.grab||sim.held===false)return;for(let i=0;i<nb*12;i+=12){let l=0;for(let c=i;c<i+12;c++){Of[c]+=(V12[c]-Rf[c]-Of[c])*q;l+=Of[c]*Of[c]}if(l>CAP*CAP){l=CAP/Math.sqrt(l);for(let c=i;c<i+12;c++)Of[c]*=l}}};
  const calm=()=>{const b=man(),A=kW*nb*12,M=kM*nb*12,L=mine&&b>0;if(L){if(known<40&&!sim.grab&&sim.held&&sim.body&&!sim.was){for(let i=0;i<nb*12;i++)mine[i]+=(V12[i]-mine[i])*(known?.15:1);known++}}else if(mine)known=0;
    if(kE>=0&&sim.body===false)Rf.set(FS.subarray(kE*nb*12,(kE+1)*nb*12));else for(let i=0;i<nb*12;i++)Rf[i]=b>0?(1-b)*FS[A+i]+b*(L?mine[i]:FS[M+i]):FS[A+i];if(Of)follow();for(let i=0;i<nb;i++){let d=0;for(let c=i*12;c<i*12+12;c++){const e=V12[c]-Rf[c]-(Of?Of[c]:0);d+=e*e}Rd[i]=d}for(let r=0;r<H.r;r++){ring(Rd,Re,1);[Rd,Re]=[Re,Rd]}return!sim.grab&&(L&&known<40||!!sim.me&&!sim.me.lay&&sim.held&&sim.body)};   // body.js has not seen yet how it lies on this person: nothing to compare with, the photo stays
  // somebody fills it: leather is stretched then. The creases of the photo, taken while it hung, let go (H.wear: how much of them stays), and so do those from hanging and from the floor
  const WEAR=H.wear??1;
  // while stretched leather slides into place after it was filled, nobody pulls at it: the positions pulled by hand step back, or their folds would run across a thigh for seconds. After a pull they fade out within a second and a half
  const PULL=Float32Array.from(H.names,(n,k)=>H.mode[k]===0&&k!==kW&&k!==kM?8*(1-WEAR):0);let idle=9,it=0;const alone=()=>{const t=performance.now(),d=it?Math.min(.25,(t-it)/1000):0;it=t;idle=sim.grab?0:Math.min(9,idle+d);return Math.min(1,idle/1.5)};
  const Pt=new Float32Array(nb).fill(1),Tg=new Float32Array(nb*K),far=(i0,i1)=>{for(let i=i0;i<i1;i++){const v=i*12;for(let k=0;k<K;k++){const f=(k*nb+i)*12;let d=0;for(let c=0;c<12;c++){const e=V12[v+c]-FS[f+c];d+=e*e}E[i*K+k]=d}}};
  const steps=[()=>{a=E;c_=Q;feel()},()=>far(0,nb>>1),()=>far(nb>>1,nb),
   ()=>{for(let r=0;r<H.r;r++){ring(a,c_,K);[a,c_]=[c_,a]}
    // how far a patch is from the way it was photographed: 1 = untouched, 0 = really pulled or bent
    const h=hand(),still_=calm(),hw=sim.hw,down=hw?hermite(.02,.35,sim.hood):0;mo=sim.held===false?2:sim.body===false?1:0;
    for(let i=0;i<nb;i++){let d=still_?0:Rd[i];if(kE>=0&&a[i*K+kE]<d)d=a[i*K+kE];const q=clip((d-H.keep[0])/(H.keep[1]-H.keep[0]),0,1);let z=1-q*q*(3-2*q);if(h>0)z*=1-h*close[i];if(mo===2)z=H.lie+(1-H.lie)*z;else if(mo===0)z*=WEAR;if(down>0)z+=(1-z)*down*Math.min(1,hw[i]*1.5);Pt[i]=z}
    // where a patch can't tell, the position that fits the whole piece best decides; and worn, hanging and lying down keep to their own kind
    let gm=1e9;for(let k=0;k<K;k++){let g=0;for(let i=0;i<nb;i++)g+=Math.min(30,a[i*K+k]);whole[k]=g/nb*H.all;gm=Math.min(gm,whole[k])}const al=alone();for(let k=0;k<K;k++)whole[k]+=al*PULL[k]+(H.mode[k]===mo?0:(H.mode[k]===2)===(mo===2)?H.pen:1e5)-gm},
   ()=>{for(let i=0;i<nb;i++){const o=i*K;for(let k=0;k<K;k++)a[o+k]+=whole[k];let m=1e9,s=0;for(let k=0;k<K;k++)if(a[o+k]<m)m=a[o+k];for(let k=0;k<K;k++)s+=a[o+k]=Math.exp((m-a[o+k])*.5);for(let k=0;k<K;k++)a[o+k]/=s}},
   ()=>{for(let r=0;r<2;r++){ring(a,c_,K);[a,c_]=[c_,a]}Tg.set(a)}];
  if(nb*K<70000)steps.splice(1,2,()=>far(0,nb)),steps.splice(3,2,(s=>()=>{s[0]();s[1]()})(steps.slice(3,5)));
  // some cloth remembers: whatever folded it last stays faintly visible (H.mem) and fades
  const top=new Float32Array(KP);
  const show=()=>{const t=performance.now(),dt=Math.min(.1,(t-last)/1000);last=t;const e=first?1:H.ease,learn=first?0:1-Math.exp(-dt/(mo===2||sim.grab?1.2:1e9)),fade=1-Math.exp(-dt/(H.fade||20)),lie=mo===2?0:1,bk=first?1:1-Math.exp(-dt/H.back);first=false;let most=0;top.fill(0);
    for(let k=0;k<K;k++){const r=k>>2,o=r*64*Hh*4+(k&3);let mx=0;for(let i=0;i<nb;i++){const j=i*K+k,q=o+i*4;let g=Tg[j];if(mem){if(learn>1e-6)Me[j]+=(Tg[j]-Me[j])*learn;else Me[j]+=(((H.mode0||[])[k]||0)-Me[j])*fade;g+=Me[j]*H.mem*(mo===0&&H.mode[k]?WEAR:lie)}const d=(g-W[q])*e,v=W[q]+=d;if(v>mx)mx=v;if(d>most)most=d;else if(-d>most)most=-d}if(mx>top[r])top[r]=mx}
    for(let i=0;i<nb;i++){const q=oP+i*4,z=Pt[i]-W[q],d=z*(z<0?e:bk);W[q]+=d;if(d>most)most=d;else if(-d>most)most=-d}
    U.mS.value=man();if(U.fon.value<1){U.fon.value=Math.min(1,U.fon.value+dt*2.5);stale=true}if(most>5e-5||fresh){fresh=false;let c=0;for(let r=0;r<KP;r++)if(top[r]>.003)ur[c++]=r;un.value=c;fw.needsUpdate=true;stale=true}};
  // the shift of the few sheet points that are needed here: [x,y,z] at rest, before the cage turns it
  const SU=new Float32Array(nw*3),wu=new Float32Array(K),here=(j,o)=>{const p=want[j];for(let k=0;k<K;k++){let g=0;for(let c=0;c<3;c++)g+=sw[p*3+c]*W[((k>>2)*64*Hh+sb[p*3+c])*4+(k&3)];wu[k]=g}let ph=0,mo_=0,mi=0,ms=0;for(let c=0;c<3;c++){const g=sw[p*3+c],q=oP+sb[p*3+c]*4;ph+=g*W[q];mo_+=g*W[q+1];mi+=g*W[q+2];ms+=g*W[q+3]}const f=(1-ph*(1-H.rest))*U.fon.value;let x=0,y=0,z=0;for(let k=0;k<K;k++){const g=wu[k];if(g<.004)continue;const q=(k*nw+j)*3;x+=g*DW[q];y+=g*DW[q+1];z+=g*DW[q+2]}
    x*=f;y*=f;z*=f;const l=sim.loose||0,A=N0[p*4],B=N0[p*4+1],C=N0[p*4+2];let d=x*A+y*B+z*C;x-=A*d;y-=B*d;z-=C*d;if(d<0)d*=1-.85*l;d=d*ms/(1+Math.abs(d)*ms*(d>0?mo_:mi));x=x*ms+A*d;y=y*ms+B*d;z=z*ms+C*d;if(fl){const q=(1-ph)*H.sd*U.fon.value;x+=fl[p*3]*q;y+=fl[p*3+1]*q;z+=fl[p*3+2]*q}o[0]=x;o[1]=y;o[2]=z;return o};
  const s0=[0,0,0],on=sim.on;sim.on=t=>{const e=live&&eyes.get(t[2]);if(!e)return on.call(sim,t);const r=t[2].slice(),w=[1-e[3][0]-e[3][1],e[3][0],e[3][1]];for(let k=0;k<3;k++){here(e[k],s0);for(let c=0;c<3;c++)r[c]+=w[k]*s0[c]}return on.call(sim,[t[0],t[1],r,t[3]])};
  // rigid things and cords
  let carry=null;const bpT=u.bp.value,tp0=bpT.image.data;if(corner){const tp=new Float32Array(sim.tp),q=sim.q,SC=new Float32Array(nb*3),need=new Uint8Array(nb),turned=j=>{if(need[j])return;need[j]=1;here(corner[j],s0);const x=s0[0],y=s0[1],z=s0[2],a=q[j*4],b=q[j*4+1],c=q[j*4+2],w=q[j*4+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);SC[j*3]=x+w*tx+b*tz-c*ty;SC[j*3+1]=y+w*ty+c*tx-a*tz;SC[j*3+2]=z+w*tz+a*ty-b*tx};
    const close1=(x,i,s)=>{let b=s,bd=1e9;const D=j=>(x[i*3]-x[j*3])**2+(x[i*3+1]-x[j*3+1])**2+(x[i*3+2]-x[j*3+2])**2;if(b<0){for(let j=0;j<nb;j++){const d=D(j);if(d<bd){bd=d;b=j}}return b}bd=D(b);for(let r=0;r<8;r++){let m=b;for(let e=from[b];e<from[b+1];e++){const d=D(To[e]);if(d<bd){bd=d;m=To[e]}}if(m===b)break;b=m}return b};
    const FR=P.frames.map(js=>[...new Set(js.map(j=>j<nb?j:close1(X,j,-1)))]),CH=[];for(const[o,k]of P.chains)for(let i=o;i<o+k;i++)CH.push([i,close1(X,i,-1),i-o]);const cs=new Float32Array(CH.length*3);
    carry=()=>{tp.set(sim.tp);need.fill(0);const x=sim.xd||sim.x;FR.forEach((js,m)=>{const i=(P.n+m)*4;let a=0,b=0,c=0;for(const j of js){turned(j);a+=SC[j*3];b+=SC[j*3+1];c+=SC[j*3+2]}tp[i]+=a/js.length;tp[i+1]+=b/js.length;tp[i+2]+=c/js.length});
      for(let k=0;k<CH.length;k++){const C=CH[k],i=C[0];C[1]=close1(x,i,C[1]);let a=0,b=0,c=0,s=0;const add=j=>{const d=(x[i*3]-x[j*3])**2+(x[i*3+1]-x[j*3+1])**2+(x[i*3+2]-x[j*3+2])**2,q=Math.max(0,1-d/(CORDR*CORDR));if(q<=0)return;turned(j);const w=q*q;s+=w;a+=w*SC[j*3];b+=w*SC[j*3+1];c+=w*SC[j*3+2]};add(C[1]);for(let e=from[C[1]];e<from[C[1]+1];e++)add(To[e]);const f=s>1e-6?Math.min(1,s*3)/s:0;cs[k*3]=a*f;cs[k*3+1]=b*f;cs[k*3+2]=c*f}
      for(let r=0;r<2;r++)for(let k=1;k<CH.length-1;k++)if(CH[k][2]&&CH[k+1][2])for(let c=0;c<3;c++)cs[k*3+c]=.5*cs[k*3+c]+.25*(cs[k*3-3+c]+cs[k*3+3+c]);
      for(let k=0;k<CH.length;k++){const i=CH[k][0]*4;tp[i]+=cs[k*3];tp[i+1]+=cs[k*3+1];tp[i+2]+=cs[k*3+2]}};bpT.image.data=tp}
  /* ---------- on, and off again ---------- */
  let live=true;await go();for(const f of put)f();U.fS.value=S1.texture;U.fD.value=S2.texture;U.atS.value=smooth.s||U.a0;U.clS.value=smooth.c||U.c0;
  const drawn=!!u.bt&&!!u.bt.value||G.children.some(m=>m.material.uniforms&&m.material.uniforms.bt&&m.material.uniforms.bt.value);
  const beat=()=>{moved=true;for(const f of swaps)f();if(!drawn)sim.squeeze();steps[turn]();turn=(turn+1)%steps.length;show();if(carry)carry()};
  const pick=()=>{for(const f of steps)f();show();if(carry)carry()};
  sim.folds={H,K,nb,n,W,Hh,Pt,Tg,oP,U,E,V:V12,D:null,names:H.names,X0,N0,sb,sw,I,S1,S2,steps,show,pick,feel,draw,beat,want:SU,carry,room,redo(){let c=0;for(let r=0;r<KP;r++)ur[c++]=r;un.value=c;fw.needsUpdate=true;stale=moved=true},mb:(n*K*8+n*16*5+n*24+sim.W*Hh*(KP+1)*16)/1048576,
   off(){live=false;U.fon.value=0;U.fS.value=ZERO;U.fD.value=ONE;U.atS.value=U.a0;U.clS.value=U.c0;for(const k in V)if(V[k].value!==ZERO)V[k].value.dispose();S1.dispose();S2.dispose();S3.dispose();m1.dispose();m2.dispose();m3.dispose();smooth.s&&smooth.s.dispose();smooth.c&&smooth.c.dispose();for(const M of G.children)for(const k of['fi','fi2'])if(M.geometry.attributes[k])M.geometry.setAttribute(k,NONE);bpT.image.data=tp0;delete sim.on;sim.folds=null}};
  if(!drawn)for(let i=0;i<12;i++)sim.squeeze();pick();
  if(!sim.sheet.push){const push=sim.sheet.push=sim.push;sim.push=()=>{push();if(sim.folds)sim.folds.beat()}}return sim.folds};

/* ---------- when to load, and when to let go ---------- */
const busy={};let R0=null;
const sheet=f=>new Promise((ok,no)=>new T.TextureLoader().load(vf(f),t=>{t.colorSpace=T.NoColorSpace;t.flipY=false;t.anisotropy=8;ok(t)},undefined,()=>no(Error('are without their smooth sheet '+f))));
// v6 already fetches the folds while the model still loads
const soon={},early=w=>{const F=SETS[w];if(F&&HAVE(F.f)&&!soon[w])(soon[w]=fetch(vf(F.f))).catch(()=>{delete soon[w]})};
const open=async(w,sim,R)=>{if(R)R0=R;const F=SETS[w];if(!F||sim.folds||busy[w]||sim.noFolds)return;const me=busy[w]={},stop=()=>busy[w]!==me;
  try{if(!HAVE(F.f))throw Error('are not calculated yet');if(R0&&!can(R0))throw Error('need a newer graphics card, this one can\'t blend them');const got=f=>f&&(HAVE(f)?sheet(f):note(w,'work without '+f+' for now: the photo creases stay in the colour'));
    const q=soon[w]||fetch(vf(F.f));delete soon[w];const r=await q;if(!r.ok)throw Error('file '+r.status);const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),[s,c]=await Promise.all([got(F.s),got(F.c)]);if(stop())throw 0;await make(w,b,sim,{s,c},stop)}
  catch(e){if(e!==0){sim.noFolds=e.message||String(e);note(w,sim.noFolds+'. It keeps the look of v5.1')}}finally{if(busy[w]===me)delete busy[w]}};
const close=(w,sim)=>{delete busy[w];if(sim&&sim.folds)sim.folds.off()};
// called by the engine every now and then with the piece whose page is open
const tend=(w,mine,sims,sets,R)=>{R0=R;if(w&&sets[w]&&sims[w].sheet)open(w,sims[w]);for(const k in sims)if((sims[k].folds||busy[k])&&(sets[k]&&sets[k].cold&&k!==w||mine&&!mine.includes(k)))close(k,sims[k])};
for(const k in SETS)if(!["leather-tee","leather-leggings","camo-shorts","waffle-long-sleeve","strapped-hoodie","strapped-hoodie-short","black","grey"].includes(k))delete SETS[k];
return{sets:SETS,sew,early,tend,open,close,can,has:w=>!!SETS[w]}})();
