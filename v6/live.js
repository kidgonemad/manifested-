/* live.js : your clothes in live 3D, drawn into whatever picture the page asks for.
   This is the v5.1 engine (engine.js) without its own canvas and page logic: main.js lends it a renderer.
   shot() draws one piece into a texture, hold()/tick() run the piece you can grab.
   Each .bin is gzip: [uint32 header length][JSON header][planar delta-coded arrays]. Light was path traced in Blender and
   stored per vertex. cloth.js moves a coarse cage; the vertex shader hangs every detailed vertex on three cage points. */
const LIVE=(R,cv,still,resting,on)=>{
const T=THREE,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10)};
const PANTS=w=>w==='black'||w==='grey',S={strap:true,worn:1,who:'w'};   // worn: 0 empty on its rail, 1 filled out, 2 somebody you can't see wears it on the concrete (walk.js). who: a woman (w) or a man (m), body.js
let st=null,sim=null,dirty=0,vw=1,vh=1;const tellUI=()=>on.state(sim),mesh={value:0},HOME=[0,0,0],walker=s=>s&&s.walker&&s.walker.phase?s.walker:null,place=()=>{const w=walker(sim);return w?w.at:HOME};
const dimOf=(a,l)=>{const m=[0,0,0];for(let i=0;i<a.length;i++)m[i%3]+=(a[i]/255)**2;return new T.Vector3(...m.map(v=>v/(a.length/3)*1.6/(l||1)*.34))};
const scene=new T.Scene(),cam=new T.PerspectiveCamera(20,1,.1,30),tl=new T.TextureLoader();
const tex=(f,rep)=>{const t=tl.load(vf(f),()=>{dirty=3});t.colorSpace=T.NoColorSpace;t.flipY=!!rep;if(/^[yk]_/.test(f))t.format=T.RedFormat;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping}t.anisotropy=Math.min(12,R.capabilities.getMaxAnisotropy());return t};
const TONE=`
vec3 tone(vec3 c,float ex){ // filmic curve close to the Blender renders, output in sRGB
  c*=ex; c=max(vec3(0.),c-.0016); c=(c*(6.2*c+.5))/(c*(6.2*c+1.7)+.06); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.86);return mix(c,smoothstep(0.,1.,c),.12);
}`;
const uni={on:{value:1},ex:{value:1},loose:{value:0}},meso=tex('t_meso.webp',true);
const mat=(tile,o={})=>new T.ShaderMaterial({side:T.DoubleSide,defines:{...(tile?{TILE:1}:{}),...(o.soft?{SOFT:1}:{}),...(o.pouch?{POUCH:1}:{}),...(o.metal?{METAL:1}:{}),...(o.silver?{SILVER:1}:{}),...(o.hole?{HOLE:1}:{}),...(o.roll?{ROLL:1}:{}),...(o.copper?{COPPER:1}:{}),...(o.print?{PRINT:1}:{}),...(o.plain?{PLAIN:1}:{}),...(o.skin?{SKIN:1}:{}),...(o.atlas?{ATLAS:1}:{}),...(o.shade?{SHADE:1}:{}),...(o.cshade?{CSHADE:1}:{}),...(o.color?{COLOR:1}:{}),...(o.fur?{FUR:1}:{}),...(o.nickel?{NICKEL:1}:{}),...(o.macro?{MACRO:1}:{}),...(o.hinge?{HINGE:1}:{}),...(o.hoodm?{HOODM:1}:{})},
 uniforms:{...(o.hoodm?{hm:{value:new T.Vector3(...o.hoodm)}}:{}),mesh,on:o.on||uni.on,ha:o.hinge?o.hinge.ha:{value:null},fo:o.hinge?o.hinge.fo:{value:0},ex:uni.ex,loose:uni.loose,lo:o.lo,hi:o.hi,bp:o.bp,bq:o.bq,br:o.br,map:{value:tile||null},meso:{value:meso},fab:{value:o.fab||null},relief:{value:o.relief||0},fleck:{value:o.fleck||0},sheen:{value:o.sheen||0},back:{value:o.back||new T.Color(.4,.4,.4)},rim:{value:o.rim||0},under:{value:0},push:{value:o.push||0},tuck:{value:o.tuck||0},dim:{value:o.dim||new T.Vector3()},thin:{value:o.thin||0},roll:o.roll||{value:null},lsc:{value:o.lsc||1},print:{value:o.print||null},atl:{value:o.atlas||null},shd:{value:o.shade||null},clr:{value:o.color||null},fold:{value:o.fold===undefined?1:o.fold},ts:{value:o.ts||1},bt:o.bt||{value:null},live:o.live||{value:0},fs:{value:4.8/16*(o.fw||1)/(o.ts||1)},crs:{value:o.bt?tex2('t_fold.webp'):null},pk:{value:o.pk||1},gloss:{value:o.gloss||1},tint:{value:o.tint||new T.Color(1,1,1)},fur:{value:new T.Vector2(...(o.fur||[1,0]))}},
 vertexShader:`uniform vec3 dim;uniform float push,tuck,thin,lsc,ts;uniform float under;attribute vec3 nrm;
 #ifdef FUR
 uniform vec2 fur;varying float vL;
 #endif
 #ifdef ROLL
 attribute vec3 pos2,nrm2,bi2;attribute vec2 bw2;uniform vec2 roll;
 #endif
 attribute vec3 cOn;attribute vec3 cOff;attribute vec2 st;attribute vec3 bi;attribute vec2 bw;uniform vec3 lo,hi;uniform float on,loose;uniform highp sampler2D bp,bq,br;varying vec3 vC,vN,vV;varying vec2 vS,vM;varying float vA;
 #ifdef ATLAS
 attribute vec2 aT;varying vec2 vT;varying vec3 vR,vE,vF;uniform highp sampler2D bt;uniform float live;
 #ifdef HOODM
 varying float vH;
 #endif
 #endif
 #ifdef HINGE
 attribute vec3 hp,hq;attribute vec2 hw;attribute float hk;uniform vec3 ha[16],fo[16];
 #endif
 vec3 rot(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}
 float lit(vec3 n){return .42+.22*n.y+.62*max(0.,dot(n,vec3(-.60,.52,.61)))+.34*max(0.,dot(n,vec3(-.52,.42,-.74)))+.30*max(0.,dot(n,vec3(.64,.50,-.58)))+.14*max(0.,dot(n,vec3(.75,.2,.62)));}
 void hang(vec3 X,vec3 N,vec3 bi,vec2 bw,inout vec3 p,inout vec3 n,float g){vec3 w=vec3(1.-bw.x-bw.y,bw);
  for(int k=0;k<3;k++){float wk=w[k]*g;if(wk<.002)continue;int i=int(bi[k]+.5);ivec2 c=ivec2(i%64,i/64);vec4 q=texelFetch(bq,c,0);p+=wk*(rot(q,X-texelFetch(br,c,0).xyz)+texelFetch(bp,c,0).xyz);n+=wk*rot(q,N);}}
 void main(){vec3 b=lo+position*(hi-lo);vec3 X=vec3(b.x,b.z,-b.y),N=normalize(vec3(nrm.x,nrm.z,-nrm.y)),p=vec3(0.),n=vec3(0.);float mx=on;
 #if defined(HINGE)&&defined(POUCH)
  mx=1.-clamp(fo[int(hk+.5)].x*1.4,0.,1.);
 #endif
 #ifdef ROLL
  mx=1.-(X.x>0.?roll.x:roll.y);vec3 b2=lo+pos2*(hi-lo);vec3 N2=normalize(vec3(nrm2.x,nrm2.z,-nrm2.y));hang(vec3(b2.x,b2.z,-b2.y),N2,bi2,bw2,p,n,1.-mx);hang(X,N,bi,bw,p,n,mx);N=normalize(mix(N2,N,mx));
 #else
 #ifdef HINGE   // a flap that is sewn down at both sides: its middle folds up over itself (hq), then tilts out from the top seam (hp)
  int hi_=int(hk+.5);vec3 A=ha[hi_],F=fo[hi_],o=lo+hq*(hi-lo),Z=X,Q=N;if(F.x>.0005&&hw.x+hw.y>.001){o=vec3(o.x,o.z,-o.y);float g=F.x*F.z*hw.y;vec4 q=vec4(A*sin(g*.5),cos(g*.5));Z=o+rot(q,X-o);Q=rot(q,N);o=lo+hp*(hi-lo);o=vec3(o.x,o.z,-o.y);g=F.x*F.y*hw.x;q=vec4(A*sin(g*.5),cos(g*.5));Z=o+rot(q,Z-o);Q=rot(q,Q);}
  hang(Z,Q,bi,bw,p,n,1.);
 #else
  hang(X,N,bi,bw,p,n,1.);
 #endif
 #endif
  n=normalize(n);p-=n*thin*smoothstep(.95,.88,X.y);
 #ifdef FUR
  vL=float(gl_InstanceID)/fur.x;p+=n*fur.y*vL;p.y-=fur.y*.35*vL*vL;   // hair standing off the cloth: thin slices of the same height map, one above the other
 #endif
  p.y=max(p.y,.002+.004*fract(X.x*37.+X.y*51.));
  vec3 a=cOn*cOn*1.6/lsc,f=cOff*cOff*1.6/lsc;a=max(a,dim);f=max(f,dim);
 #ifdef HINGE
  float r=clamp(lit(n)/lit(N),.66,1.5);
 #else
  float r=clamp(lit(n)/lit(N),.32,1.7);
 #endif
  vC=mix(f,a,mx)*r;vA=mix(1.,.45+.55*smoothstep(0.,.16,p.y),loose);
  vN=n;vV=cameraPosition-p;vS=st/384.*ts;vM=vS*.2609;
 #ifdef ATLAS
  vT=aT;vR=X;vE=vF=vec3(0.);if(live>.5){vec3 w=vec3(1.-bw.x-bw.y,bw);int r=textureSize(bt,0).y/2;for(int k=0;k<3;k++){int i=int(bi[k]+.5);ivec2 c=ivec2(i%64,i/64);vE+=w[k]*texelFetch(bt,c,0).xyz;vF+=w[k]*texelFetch(bt,c+ivec2(0,r),0).xyz;}}
  #ifdef HOODM
  vE*=mx;vF*=mx;vH=mx;
  #endif
 #endif
 #ifdef POUCH
  vM+=fract(vec2(bi.x*.3819,bi.x*.7243));
 #endif
  vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;e.z-=push+tuck*smoothstep(0.,.35,dot(n,normalize(vV)));e.z-=under*clamp(-4.*dot(normalize(vN),normalize(vV)),0.,1.);vec4 z=projectionMatrix*e;gl_Position.z=z.z/z.w*gl_Position.w;}`,
 fragmentShader:`uniform float ex,rim,relief,fleck,sheen,pk,gloss;uniform vec3 back,tint;
 #ifdef FUR
 varying float vL;
 #endif
 uniform sampler2D map,meso,fab,print,atl,shd,clr;uniform float fold;varying vec3 vC,vN,vV;varying vec2 vS,vM;varying float vA;
 #ifdef ATLAS
 varying vec2 vT;varying vec3 vR,vE,vF;uniform sampler2D crs;uniform float live,fs;
 #ifdef HOODM
 varying float vH;uniform vec3 hm;
 #endif
 #endif
 ${TONE}
 const vec3 KEY=vec3(-.599,.519,.609);
 float box(vec3 r,vec3 d,vec3 u,vec2 s){float z=dot(r,d);if(z<.05)return 0.;vec3 k=normalize(cross(u,d));vec2 q=abs(vec2(dot(r,k),dot(r,cross(d,k)))/z)/s;return smoothstep(1.12,.9,max(q.x,q.y));}
 float sbox(vec3 r,vec3 d,vec3 u,vec2 s,float e){float z=dot(r,d);if(z<.05)return 0.;vec3 k=normalize(cross(u,d));vec2 q=abs(vec2(dot(r,k),dot(r,cross(d,k)))/z)/s;return smoothstep(1.+e,1.-e,max(q.x,q.y));}
 float nearK=0.;
 uniform float mesh;void main(){vec3 n=normalize(vN),v=normalize(vV);if(!gl_FrontFacing)n=-n;vec3 vc=vC;float fz=1.;if(mesh>.5){gl_FragColor=vec4(vec3(.055+.42*pow(1.-abs(dot(n,v)),1.6)),1.);return;}
 #ifdef ATLAS
  { // what the dense cloth knows: light in the folds and which way they face
   vec3 q=texture2D(atl,vT,-.5).rgb;float y=dot(q,vec3(.299,.587,.114)),D=max(y-.28,0.)*3.;D*=D;vec2 k=vec2((q.b-y)/1.772,(q.r-y)/1.402)*7.5;
   vec2 a=dFdx(vS),b=dFdy(vS);vec3 qx=dFdx(vV),qy=dFdy(vV),qr=dFdx(vR),qs=dFdy(vR);float t=a.x*b.y-a.y*b.x,f=gl_FrontFacing?1.:-1.,sm=fold;
   #ifdef HOODM
   sm*=.12+.42*vH;
   #endif
   if(abs(t)>1e-12){float g=t<0.?-1.:1.;vec3 e1=normalize(qx*b.y-qy*a.y)*g,e2=normalize(qy*a.x-qx*b.x)*g;
    if(live>.5){ // creases that come and go: squeezed cloth folds across the squeeze, stretched cloth goes smooth
     vec3 r1=normalize(qr*b.y-qs*a.y)*g,r2=normalize(qs*a.x-qr*b.x)*g;vec2 u=vS*fs,sl=vec2(0.);float hh=0.,st=0.;
     for(int i=0;i<4;i++){float c=i==0?1.:i==1?.7071:i==2?0.:-.7071,s=i==0?0.:i==2?1.:.7071;vec3 d=normalize(r1*c+r2*s);float e=dot(d*d,vE)+2.*(d.x*d.y*vF.x+d.x*d.z*vF.y+d.y*d.z*vF.z);st=max(st,-e);{vec3 o=normalize(r2*c-r1*s);float p=-(dot(o*o,vE)+2.*(o.x*o.y*vF.x+o.x*o.z*vF.y+o.y*o.z*vF.z));e=smoothstep(.02,.24,e+.55*max(p-.03,0.));}if(e<.004)continue;vec3 z=texture2D(crs,vec2(dot(u,vec2(c,s)),dot(u,vec2(-s,c)))+float(i)*.37,-.3).rgb*2.-1.;sl+=e*2.*(z.y*vec2(c,s)+z.z*vec2(-s,c));hh+=e*z.x;}
     sm*=1.-.75*smoothstep(.02,.22,st);k=k*sm+sl*.85;D=mix(1.,D,sm);vec3 n1=normalize(n+f*(e1*sl.x+e2*sl.y)*.55);D*=clamp(1.+.45*hh,.35,1.5)*max(1.+.9*dot(KEY,n1),.2)/max(1.+.9*dot(KEY,n),.2);}
    else{k*=sm;D=mix(1.,D,sm);}
    n=normalize(n+f*(e1*k.x+e2*k.y));}
   vc*=gl_FrontFacing?D:mix(1.,D,.7);
   #ifdef COLOR
   #ifdef MACRO
   nearK=1.-smoothstep(1.3,4.6,max(length(dFdx(vS*pk)),length(dFdy(vS*pk)))*2048.);
   #endif
   #ifdef HOODM
   {vec3 a=pow(texture2D(clr,vT,-.6+2.6*nearK).rgb,vec3(2.2)),b=pow(textureLod(clr,vT,4.6).rgb,vec3(2.2));vc*=mix(hm*clamp(dot(a,vec3(.33))/max(dot(b,vec3(.33)),.02),.66,1.45),a,vH*.35);}
   #else
   vc*=pow(texture2D(clr,vT,-.6+2.6*nearK).rgb,vec3(2.2));
   #endif
   #endif
  }
 #endif
 #ifdef PRINT
  vec3 pr=pow(texture2D(print,vS*pk,-.6).rgb,vec3(2.2));
  #ifdef MACRO
  // closer than the print can follow: let its blurry patches go and leave the yarn to speak
  nearK=1.-smoothstep(1.3,4.6,max(length(dFdx(vS*pk)),length(dFdy(vS*pk)))*2048.);pr=mix(pr,pow(textureLod(print,vS*pk,8.).rgb,vec3(2.2)),nearK*.82);
  #endif
  if(gl_FrontFacing)vc*=pr;
 #endif
  vec3 c=vc;
 #ifdef METAL
  vec3 r=reflect(-v,n);float sh=clamp(dot(vC,vec3(.33))*22.,.25,1.);
  float s=.020+.10*smoothstep(-.2,1.,r.y)+2.3*box(r,normalize(vec3(-.6,.62,.5)),vec3(0,1,0),vec2(.42,.30))+.9*box(r,normalize(vec3(.8,.25,.45)),vec3(0,1,0),vec2(.10,.85))+.5*box(r,normalize(vec3(.1,.95,-.3)),vec3(0,0,1),vec2(.7,.3));
  c=vec3(.33,.345,.37)*s*sh*(.75+.9*pow(1.-max(dot(n,v),0.),4.));
  #ifdef COPPER
  #ifdef NICKEL
  c=vC*gloss*(s*1.25+.16+.42*smoothstep(.15,.95,r.z))*(.85+.9*pow(1.-max(dot(n,v),0.),4.));
  #else
  #ifdef COLOR
  { // worn copper: warm places are bare metal, cold ones are patina and stay matt
   float w=smoothstep(.05,.42,(vc.r-vc.b)/max(vc.r,1e-3)),fr=pow(1.-max(dot(n,v),0.),4.),dl=max(dot(n,KEY),0.);
   float e=.05+.22*smoothstep(-.35,1.,r.y)+.66*sbox(r,normalize(vec3(-.6,.62,.5)),vec3(0,1,0),vec2(.60,.46),.55)+.34*sbox(r,normalize(vec3(-.55,.60,.58)),vec3(0,1,0),vec2(.26,.20),.45)+.55*sbox(r,normalize(vec3(.8,.25,.45)),vec3(0,1,0),vec2(.24,.95),.6)+.4*sbox(r,normalize(vec3(.1,.95,-.3)),vec3(0,0,1),vec2(.8,.4),.6);
   c=mix(vc*(.13+.62*dl)+vec3(.012)*e,vc*(e*(1.15+.7*fr)+.09+.20*dl),w);}
  #else
  c=vC*(s*1.05+.10)*(.8+.9*pow(1.-max(dot(n,v),0.),4.));
  #endif
  #endif
  #endif
  #ifdef SILVER
  c=c*1.5+.05;
  #endif
 #endif
 #ifdef TILE
  vec2 dx=dFdx(vS),dy=dFdy(vS);float fw=max(length(dx),length(dy))*6.,mi=1.-smoothstep(.035,.11,fw),H=texture2D(map,vS,-.6).r,g=H*2.;
  vec3 px=dFdx(vV),py=dFdy(vV);float dt=dx.x*dy.y-dx.y*dy.x;vec3 B1=vec3(0.),nd=n;
  vec3 M=texture2D(meso,vM,-.4).rgb,M2=texture2D(meso,vM*.377+.31).rgb;
  float sg=dt<0.?-1.:1.;vec3 tu=-normalize(px*dy.y-py*dx.y)*sg,tv=-normalize(py*dx.x-px*dy.x)*sg;
  if(abs(dt)>1e-12){const float E=1.4/1024.;vec2 sl=vec2(texture2D(map,vS+vec2(E,0.),-.6).r-H,texture2D(map,vS+vec2(0.,E),-.6).r-H)*relief*(.35+.65*mi);
   #ifdef SOFT
   const float F=2./1024.;sl+=vec2(texture2D(meso,vM+vec2(F,0.)).g-M.g,texture2D(meso,vM+vec2(0.,F)).g-M.g)*relief*.55;
   #endif
   nd=normalize(n-tu*sl.x-tv*sl.y);}
  #ifdef SHADE
  g=mix(1.,g,.22);
  #endif
  c*=mix(g,g*g*.5+.5,mi*.35)*max(1.+.75*dot(KEY,nd),.15)/max(1.+.75*dot(KEY,n),.15);
  #ifdef SOFT
  vec3 fb=texture2D(fab,vM*.7188,-.7).rgb*2.;c*=pow(fb,vec3(fleck))*(1.+.55*(M.r-.5)+.35*(M2.b-.5));
  #endif
  #ifdef SHADE
  #ifdef CSHADE
  c*=pow(texture2D(shd,vS,-.7).rgb*2.,vec3(fleck));   // a fibre shade with colour in it (file name not k_, those load as one channel)
  #else
  c*=pow(texture2D(shd,vS,-.7).r*2.,fleck*(1.+.3*nearK));
  #endif
  #endif
  #ifdef FUR
  if(vL>.01&&(!gl_FrontFacing||H<.44+.32*vL))discard;c*=mix(.86,1.07,vL);
  #endif
  #ifdef SKIN
  { // coated stretch leather: black, one tight soft window sliding over it; the baked folds decide where it lands, the grain breaks it into sparkle.  Inside: the satiny knit it is backed with
   float L=vc.g,gv=max(dot(nd,v),.02);vec3 r1=reflect(-v,normalize(mix(n,nd,.45)));
   float w1=pow(max(dot(r1,vec3(-.50,.52,.69))*.5+.5,0.),3.9026),w2=pow(max(dot(r1,vec3(-.48,.50,-.72))*.5+.5,0.),3.9026);
   float s=0.0226+0.075*smoothstep(-.35,1.,r1.y)+0.6186*w1+0.1022*w2+0.6075*sbox(r1,normalize(vec3(-.56,.50,.66)),vec3(0,1,0),vec2(.34,.55),.95)+.10*sbox(r1,normalize(vec3(.86,.18,.47)),vec3(0,1,0),vec2(.45,.95),.98)+0.2143*sbox(r1,normalize(vec3(-.5,.4,-.77)),vec3(0,1,0),vec2(.42,.62),.95)+.12*sbox(r1,normalize(vec3(.6,.35,-.72)),vec3(0,1,0),vec2(.45,.85),.97);
   float occ=pow(clamp(L,0.,2.8),2.912),e=dot(nd-n,vec3(-.62,.62,.2)),gr=clamp(1.+3.4*e,.2,2.6)*(.66+.68*H)+0.8*smoothstep(.06,.30,e)*H;
   vec3 sp=vec3(.945,.968,1.02)*(vc/max(L,1e-4))*s*gloss*occ*(.056+.05*pow(1.-gv,4.))*mix(.45,1.,smoothstep(.04,.50,max(dot(n,v),0.)));
   c=tint*vc*(.55+.9*H)+.88*(1.-exp(-sp/.88))*gr;c*=c/(c+0.002);   // the window never burns out, the grain sparkles in it, the folds go properly black
   if(!gl_FrontFacing){float sf=smoothstep(.40,.72,texture2D(meso,vec2(dot(vM,vec2(.84,.54))*.62,dot(vM,vec2(-.54,.84))*.11)).b);c=back*vc*(.20+.40*s+(.30+2.1*sf)*(.18+1.25*w1*w1+.55*w2))*(.8+.4*H);}}
  #else
  float nv=max(dot(nd,v),.02),nl=max(dot(nd,KEY),0.);vec3 hv=normalize(KEY+v);float nh=max(dot(nd,hv),0.),s2=max(1.-nh*nh,.0079);
  float D=(2.+1./.42)*pow(s2,.5/.42)/6.2832,V=1./(4.*(nl+nv-nl*nv)+1e-3);
  c+=vc*sheen*(D*V*nl*3.+.9*pow(1.-nv,4.))*(.55+.9*H);fz=.4+1.2*H;
  #endif
 #endif
 #ifdef HOLE
  c=vC;
 #endif
  #ifndef SKIN
  if(!gl_FrontFacing)c*=back;else c+=vc*rim*pow(1.-abs(dot(n,v)),3.)*fz;
  #endif
  #ifdef PLAIN
  gl_FragColor=vec4(pow(clamp(c*vA*ex,0.,1.),vec3(.4545)),1.);
  #else
  gl_FragColor=vec4(tone(c*vA,ex),1.);
  #endif
 }`});
/* cloth cut from the real garment's photos: front and back panel, relit as it moves */
const photoMat=(o)=>{const m=mat(o.tile,o);Object.assign(m.defines,{PHOTO:1,...(o.leather?{LEATHER:1}:{})});m.uniforms.photo={value:o.photo};m.uniforms.inner={value:o.inner};m.uniforms.gloss={value:o.gloss||1};
 m.vertexShader=m.vertexShader.replace('attribute vec3 nrm;','attribute vec3 nrm;attribute vec2 ph,pi;varying vec2 vP,vI;').replace('vec3 b=lo+','vP=ph;vI=pi;vec3 b=lo+');
 m.fragmentShader=`uniform float ex,relief,gloss;uniform sampler2D photo,inner;${o.tile?'uniform sampler2D map;':''}varying vec3 vC,vN,vV;varying vec2 vS,vM,vP,vI;varying float vA;
 const vec3 KEY=vec3(-.599,.519,.609);
 float box(vec3 r,vec3 d,vec3 u,vec2 s,float e){float z=dot(r,d);if(z<.05)return 0.;vec3 k=normalize(cross(u,d));vec2 q=abs(vec2(dot(r,k),dot(r,cross(d,k)))/z)/s;return smoothstep(1.+e,1.-e,max(q.x,q.y));}
 void main(){vec3 n=normalize(vN),v=normalize(vV);bool f=gl_FrontFacing;if(!f)n=-n;
  vec3 a=f?texture2D(photo,vP,-.5).rgb:texture2D(inner,vI,-.5).rgb;a=pow(a,vec3(2.2));vec3 nd=n;
  vec2 dx=dFdx(vS),dy=dFdy(vS);float fw=max(length(dx),length(dy))*6.,mi=1.-smoothstep(.035,.11,fw),dt=dx.x*dy.y-dx.y*dy.x,g=1.;
  if(abs(dt)>1e-12){vec3 px=dFdx(vV),py=dFdy(vV);float sg=dt<0.?-1.:1.;vec3 tu=-normalize(px*dy.y-py*dx.y)*sg,tv=-normalize(py*dx.x-px*dy.x)*sg;vec2 sl=vec2(0.);
  #ifdef TILE
   const float E=1.4/1024.;float H=texture2D(map,vS,-.6).r;sl=vec2(texture2D(map,vS+vec2(E,0.),-.6).r-H,texture2D(map,vS+vec2(0.,E),-.6).r-H)*relief;g=mix(1.,H*2.,.62*mi);
  #endif
   nd=normalize(n-tu*sl.x-tv*sl.y);}
  float nv=max(dot(nd,v),.02);
  #ifdef LEATHER
   float l=dot(a,vec3(.3,.59,.11));a*=(.62+.38*smoothstep(.0,.03,l))/(1.+l*3.2/(gloss*gloss));
   vec3 r=reflect(-v,nd);float s=.10+.16*smoothstep(-.1,1.,r.y)+1.5*box(r,normalize(vec3(-.6,.55,.58)),vec3(0,1,0),vec2(.55,.40),.45)+.30*box(r,normalize(vec3(.85,.2,.45)),vec3(0,1,0),vec2(.45,.9),.8)+.7*box(r,normalize(vec3(-.5,.4,-.75)),vec3(0,1,0),vec2(.4,.5),.5);
   vec3 c=a*vC*g+vec3(.95,.97,1.)*s*gloss*(.045+.42*pow(1.-nv,5.))*min(vC.g,1.3)*(.6+.4*g)*(f?1.:.35);
  #else
   vec3 c=a*vC*g*max(1.+.75*dot(KEY,nd),.15)/max(1.+.75*dot(KEY,n),.15);if(f)c+=a*vC*.22*pow(1.-nv,3.);
  #endif
  if(!f)c*=.50;
  gl_FragColor=vec4(pow(clamp(c*vA*ex,0.,1.),vec3(.4545)),1.);}`;return m};
const tiles={};
const tex2=f=>tiles[f]||(tiles[f]=tex(f,true));
const tileOf=(n,w)=>{if(n[1]==='_')return tex2(n+'.webp');const k=n==='fleece'?'fleece_'+w:n;return tiles[k]||(tiles[k]=tex('t_'+k+'.webp',true))};



/* floor: the shadow is drawn live, looking up from the ground at the moving piece */
const conc=tex('concrete.webp',true),concG=tex('concrete_g.webp',true),concD=tex('concrete_d.webp',true),FL=1.9;
const rtO={minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true},rtA=new T.WebGLRenderTarget(256,256,rtO),rtB=new T.WebGLRenderTarget(256,256,rtO),rtC=new T.WebGLRenderTarget(256,256,rtO);
const shCam=new T.OrthographicCamera(-FL,FL,FL,-FL,0,2);shCam.position.set(0,-.01,0);shCam.up.set(0,0,1);shCam.lookAt(0,1,0);
// two shadows from the same silhouette: what sits right under the cloth, and what the window throws to the side
const shU={sd:{value:0},hs:{value:1},sl:{value:new T.Vector2(.62,-.50)}},shScene=new T.Scene(),shMat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:shU,vertexShader:`uniform float sd;uniform vec2 sl;varying float h;void main(){vec4 w=modelMatrix*vec4(position,1.);h=w.y;w.xz+=(sd==1.?h:0.)*sl;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform float sd,hs;varying float h;void main(){gl_FragColor=vec4(vec3(sd>1.5?.30*exp(-h*hs*3.2)+.68*exp(-h*hs*24.):sd>.5?.86*exp(-h*.95):.26*exp(-h*2.2)+.62*exp(-h*16.)),1.);}`});
const blurS=new T.Scene(),blurU={t:{value:null},d:{value:new T.Vector2()}},quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:blurU,depthTest:false,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){float s=0.,w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)/22.);s+=texture2D(t,u+d*float(i)).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`}));quad.frustumCulled=false;blurS.add(quad);
const soften=(rt,L)=>{for(const q of L){blurU.t.value=rt.texture;blurU.d.value.set(q/256,0);R.setRenderTarget(rtB);R.render(blurS,shCam);blurU.t.value=rtB.texture;blurU.d.value.set(0,q/256);R.setRenderTarget(rt);R.render(blurS,shCam)}};
const shadow=()=>{R.setClearColor(0,1);{const near=fu.k.value>.5;shU.sd.value=near?2:0;R.setRenderTarget(rtA);R.clear();R.render(shScene,shCam);soften(rtA,near?[.55,.9]:[1,2.6])}if(fu.k.value>.01){shU.sd.value=1;R.setRenderTarget(rtC);R.clear();R.render(shScene,shCam);soften(rtC,[.8,1.5])}R.setRenderTarget(null);R.setClearColor(0,0)};
// the page shows through: the floor only adds its shadow, or a real slab when asked
const fu={sa:{value:rtA.texture},sc:{value:rtC.texture},conc:{value:conc},cg:{value:concG},cd:{value:concD},k:{value:0},kt:{value:0},FR:{value:4.6},at:{value:new T.Vector3()},eye:{value:new T.Vector3()},ft:{value:[new T.Vector4(0,0,9,0),new T.Vector4(0,0,9,0)]}};
const floor=new T.Mesh(new T.CircleGeometry(4.6,96).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:fu,blending:T.NoBlending,
 vertexShader:`uniform vec3 at;varying vec3 p;varying vec2 l;void main(){p=position;l=mat2(cos(at.z),sin(at.z),-sin(at.z),cos(at.z))*(p.xz-at.xy);gl_Position=projectionMatrix*viewMatrix*vec4(l.x,0.,l.y,1.);}`,
 fragmentShader:`uniform sampler2D sa,sc,conc,cg,cd;uniform float k;uniform vec3 eye;uniform vec4 ft[2];varying vec3 p;varying vec2 l;
 float box(vec3 r,vec3 d,vec2 s,float e){vec3 x=normalize(cross(vec3(0.,1.,0.),d)),y=cross(d,x);float f=dot(r,d);if(f<=0.)return 0.;vec2 q=abs(vec2(dot(r,x),dot(r,y))/f)/s;return (1.-smoothstep(1.-e,1.+e,q.x))*(1.-smoothstep(1.-e,1.+e,q.y));}
 void main(){vec2 u=l/3.8+.5;float r=length(p.xz),f=1.-smoothstep(1.05,1.85,length(l)),s=1.-texture2D(sa,u).r*f;for(int i=0;i<2;i++){vec2 d=p.xz-ft[i].xy;float a=ft[i].w;d=vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a)-.05);s*=1.-.62*exp(-ft[i].z*26.)*exp(-d.x*d.x/.0026-d.y*d.y/.0125);}vec4 page=vec4(0.,0.,0.,1.-s);if(k<.004){gl_FragColor=page;return;}
  vec2 q=(p.xz+vec2(.95,.55))/2.4;vec3 v=normalize(eye-p);float dist=length(eye-p);
  // turn every second slab, so the pattern never repeats side by side
  vec3 c=pow(texture2D(conc,q,-.5).rgb,vec3(2.2));float g=texture2D(cg,q).r,d=texture2D(cd,p.xz/.32,-.4).r*2.,d2=texture2D(cd,p.zx/.117+.3,-.3).r*2.;
  float cl=1.-smoothstep(.7,3.6,dist);c*=mix(1.,d*mix(1.,d2,.6),.35+.65*cl);
  float cs=1.-.92*texture2D(sc,u).r*f,am=s*s;
  // window light from the upper left, falling off across the room
  vec2 lp=p.xz-vec2(-.55,.35);float fall=.62+.62*exp(-dot(lp,lp)*.30);c*=fall*(.20+.82*cs)*(.10+.92*am);
  vec3 n=normalize(vec3((d-1.)*.10,1.,(d2-1.)*.07)),R=reflect(-v,n);float nv=max(dot(n,v),.03),F=.035+.55*pow(1.-nv,5.);
  float sp=box(R,normalize(vec3(-.62,.42,-.66)),vec2(.55,.50),.85)+.55*box(R,normalize(vec3(.75,.38,-.55)),vec2(.35,.70),.9)+.35*smoothstep(-.1,.7,R.y);
  c+=vec3(.95,.97,1.)*sp*F*(.25+1.35*g*g)*(.35+.65*cs)*am;
  c=pow(max(c,0.),vec3(1./2.2));float a=1.-smoothstep(1.7,4.3,r);a*=a*(3.-2.*a);gl_FragColor=mix(page,vec4(c*a,a),k);}`}));
scene.add(floor);R.setClearColor(0,0);
/* oxidized silver: satin where it is worn, black in the cuts. t = how worn (4K), x y = slope of the surface along and across the vine (4K) */
const oxide=f=>{const u={mesh,rdy:{value:0}};let k=0;for(const[n,c]of[['atl','t'],['photo','x'],['inner','y']]){const t=tl.load(vf(f+'-'+c+'.webp'),()=>{if(++k===3)u.rdy.value=1;dirty=3});t.colorSpace=T.NoColorSpace;t.flipY=false;t.format=T.RedFormat;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());u[n]={value:t}}
 return new T.ShaderMaterial({uniforms:u,vertexShader:`attribute vec4 ca,tn;varying vec3 vN,vV,vT,vB;varying vec2 vU;varying float vA,vS;void main(){vec4 p=modelMatrix*vec4(position,1.);mat3 m=mat3(modelMatrix);vN=m*normal;vT=m*tn.xyz;vS=tn.w;vB=m*(ca.yzw*2.55-1.28);vA=ca.x;vU=uv;vV=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`uniform sampler2D atl,photo,inner;uniform float rdy;varying vec3 vN,vV,vT,vB;varying vec2 vU;varying float vA,vS;
 float bx(vec3 r,vec3 d,vec2 s,float e){float z=dot(r,d);if(z<.02)return 0.;vec3 k=normalize(cross(vec3(0.,1.,0.),d));vec2 q=abs(vec2(dot(r,k),dot(r,cross(d,k)))/z)/s;return (1.-smoothstep(1.-e,1.+e,q.x))*(1.-smoothstep(1.-e,1.+e,q.y));}
 // a white room: a big soft window upper left, paper all round, the darker side lower right. It stays with the camera, as in the photos: the piece turns in the light
 float env(vec3 r,float e){float s=.17+.50*smoothstep(-.70,1.,dot(r,vec3(-.52,.78,.35)))+.08*smoothstep(.2,1.,-r.y)-.12*smoothstep(-.1,1.,dot(r,vec3(.72,-.42,.55)));
  s+=.80*bx(r,normalize(vec3(-.52,.62,.58)),vec2(.58,.40),.16+e)+.24*bx(r,normalize(vec3(.88,.24,.40)),vec2(.15,.9),.2+e)+.40*bx(r,normalize(vec3(.15,.70,-.70)),vec2(.8,.45),.25+e)-.10*bx(r,normalize(vec3(.12,.06,1.)),vec2(.42,.30),.4+e);return s;}
 uniform float mesh;void main(){vec3 n0=normalize(vN),v=normalize(vV),t=normalize(vT-n0*dot(vT,n0)),b=cross(n0,t)*(vS<0.?-1.:1.);if(mesh>.5){gl_FragColor=vec4(vec3(.055+.62*pow(1.-abs(dot(n0,v)),1.6)),1.);return;}
  float w=mix(.6,texture2D(atl,vU,-.5).r,rdy);vec2 q=(vec2(texture2D(photo,vU,-.5).r,texture2D(inner,vU,-.5).r)*2.-1.00392)*rdy;q=q/(1.-abs(q));
  vec3 n=normalize(n0-t*q.x-b*q.y);float nv=dot(n,v);if(nv<.05){n=normalize(n+v*(.05-nv));nv=.05;}
  mat3 Y=mat3(vec3(viewMatrix[0][0],0.,-viewMatrix[2][0]),vec3(0.,1.,0.),vec3(viewMatrix[2][0],0.,viewMatrix[0][0]));   // turns with the camera, never tilts
  float o=vA,e=mix(.85,.22,w*w);vec3 bn=normalize(vB),r=reflect(-v,n);
  // brushed along the vine, so a light smears across it
  vec3 a=normalize(cross(t,n))*(.09+.09*w);float s=.4*env(Y*r,e)+.3*env(Y*normalize(r+a),e)+.3*env(Y*normalize(r-a),e);
  float c=sqrt(max(1.-o,0.)),so=mix(smoothstep(c-.40,c+.40,dot(r,bn)+.10),1.,smoothstep(.92,1.,o));s=mix(.10,s,so);
  vec3 m=Y*n;float d=(.20+.62*smoothstep(-.75,1.,dot(m,vec3(-.52,.74,.42)))-.10*smoothstep(0.,1.,dot(m,vec3(.72,-.42,.55))))*o*o;
  float g=pow(w,2.2),k=s*(.016+.92*g+(.10+.25*w)*pow(1.-nv,5.))*.90+d*(.010+.62*g)*.44;
  k*=mix(.30,1.,smoothstep(.0,.46,nv+.10*n.y));   // where the metal turns away it mirrors the dark of the room
  k=pow(clamp(k*1.30,0.,1.),.4545);k=mix(k,k*k*(3.-2.*k),.35);gl_FragColor=vec4(vec3(.985,.99,1.)*k,1.);}`})};


/* load + decode */
const sets={},pending={},sims={},prog={},lost={},used=[];
async function get(w){
  const r=await fetch(vf(PANTS(w)?w+'.bin':`m/${w}.bin`));if(!r.ok)throw Error('file '+r.status);
  const rd=r.body.getReader(),parts=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;prog[w]=Math.min(.99,n/BYTES[w])}
  return new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
const undelta=(buf,o,n,k,Out)=>{const s=new Int16Array(buf,o,n*k),d=new Out(n*k);for(let c=0;c<k;c++){let a=0;for(let i=0,j=c*n;i<n;i++,j++){a=(a+s[j]);d[i*k+c]=a}}return d};
const planar=(buf,o,n,k,V)=>{const s=new V(buf,o,n*k),d=new V(n*k);for(let c=0;c<k;c++)for(let i=0,j=c*n;i<n;i++,j++)d[i*k+c]=s[j];return d};
function build(w,buf,wm){
  const hl=new DataView(buf).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),B=4+hl,G=new T.Group(),mats={};
  const lo={value:new T.Vector3(...H.lo)},hi={value:new T.Vector3(...H.hi)};
  if(H.kind==='silver')return silver(w,H,buf,B,G);
  const fb=FABRIC[w];if(fb){const p=H.phys,e=new Float32Array(buf,B+p.el,p.ne);let m=0;for(const v of e)m+=v;m/=p.ne;const kg=fb.gsm/1000*m*m*.866;if(fb.knit)p.sk=kg/fb.knit;if(fb.soft)p.sk=(p.sk||2e-9)*fb.soft;p.bk=(p.bk||6e-6)*Math.max(.6,Math.min(1.6,fb.gsm/320))/(fb.bend||1);p.drag=(p.drag||1.1)*Math.max(1,Math.min(1.25,Math.sqrt(380/fb.gsm)));p.wind=Math.max(.45,Math.min(1.5,380/fb.gsm))}
  if(H.atlas){const p=H.phys;p.rad=p.rad||.022;p.limp=p.limp||12;if(p.ds===undefined)p.ds=2}
  H.phys.form=Body.form(w,'w')||H.phys.form;const sim=new Cloth(H,buf,B,wm),dt=a=>{const t=new T.DataTexture(a,sim.W,sim.Hh,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t},bp={value:dt(sim.tp)},bq={value:dt(sim.tq)},br={value:dt(sim.tr)};let bt=null,live={value:0};if(H.atlas){sim.xd=sim.xd||sim.x.slice();sim.squeeze();const t=new T.DataTexture(sim.tt,sim.W,sim.Hh*2,T.RGBAFormat,T.FloatType);t.needsUpdate=true;bt={value:t}}
  sim.rollU={value:new T.Vector2(sim.roll?sim.roll[0]:0,sim.roll?sim.roll[1]:0)};sim.settle=n=>{const c=sim.calm;sim.calm=true;for(let i=0;i<n;i++)sim.step(1/60);sim.calm=c;sim.push()};sim.onU={value:1};sim.push=()=>{sim.skin();if(bt){sim.squeeze();live.value=sim.live;bt.value.needsUpdate=true}if(sim.off)sim.onU.value=1-sim.vel;if(sim.roll){sim.rollU.value.set(sim.roll[0],sim.roll[1]);if(sim.poses)for(const f of sim.poses)f()}else if(sim.hw&&H.phys.hood.m){let u=clamp((sim.hood-.22)/.72);u=u*u*(3-2*u);sim.rollU.value.set(u,u)}bp.value.needsUpdate=true;bq.value.needsUpdate=true;cg.attributes.position.needsUpdate=true};
  const cg=new T.BufferGeometry();cg.setAttribute('position',new T.BufferAttribute(sim.x,3));cg.setIndex(new T.BufferAttribute(sim.f,1));sim.place(sim.base);sim.span=[Math.max(...H.hi.map((v,i)=>i===2?0:v-H.lo[i])),H.phys.H||1.06];sim.cage=new T.Mesh(cg,shMat);sim.cage.frustumCulled=false;sim.cage.visible=false;shScene.add(sim.cage);sim.onstate=state;sim.calm=still;sim.tip={'strapped-hoodie':[3,.6],'strapped-hoodie-short':[3.4,.7],'waffle-long-sleeve':[3,.6],'leather-tee':[3,.6]}[w];sims[w]=sim;
  // a third pose: 0 down, .5 as worn, 1 pushed up.  Only two are blended at a time, the buffers change places in the middle; the detail map belongs to the middle pose
  sim.poses=[];const threePose=(p,g,U)=>{const n=p.n,a=g.attributes,BA=T.BufferAttribute,P=[{position:a.position,nrm:a.nrm,bi:a.bi,bw:a.bw,c:a.cOn},{position:a.pos2,nrm:a.nrm2,bi:a.bi2,bw:a.bw2,c:a.cOff}],M=P[1],add=(b,d,A)=>{const q=new A(d.length);for(let i=0;i<q.length;i++)q[i]=b[i]+d[i];return q};
   P.push({position:new BA(add(M.position.array,undelta(buf,B+p.p3,n,3,Int16Array),Uint16Array),3,true),nrm:new BA(add(M.nrm.array,planar(buf,B+p.nr3,n,3,Int8Array),Int8Array),3,true),bi:new BA(add(M.bi.array,undelta(buf,B+p.bi3,n,3,Int16Array),Uint16Array),3,false),bw:new BA(planar(buf,B+p.bw3,n,2,Uint8Array),2,true),c:new BA(planar(buf,B+p.c_3,n,3,Uint8Array),3,true)});let k=0;g.userData.poses=P;
   sim.poses.push(()=>{const t=sim.roll[p.arm],s=t>.5?1:0,x=2*t-s;U.roll.value.set(x,x);U.fold.value=1-Math.abs(2*t-1);if(s===k)return;k=s;const a=P[s],b=P[s+1];for(const[q,r]of[['position','pos2'],['nrm','nrm2'],['bi','bi2'],['bw','bw2']]){g.setAttribute(q,a[q]);g.setAttribute(r,b[q])}g.setAttribute('cOn',a.c);g.setAttribute('cOff',b.c)})};
  const FL=H.phys.flaps||[],V3=T.Vector3,fpad=f=>Array.from({length:16},(_,k)=>new V3(...(FL[k]?f(FL[k]):[0,0,1]))),HG={ha:{value:fpad(f=>f.ax)},fo:{value:fpad(f=>[0,f.a,f.d])}},SH=FL.map(()=>({value:1}));if(FL.length){const h=sim.push;sim.push=()=>{FL.forEach((f,k)=>{HG.fo.value[k].x=sim.fl[k];SH[k].value=1-clamp(sim.fl[k]*1.5)});h()}}
  for(const p of H.parts){
    const g=new T.BufferGeometry(),n=p.n,hinge=p.hp===undefined?null:HG,own=p.fl===undefined?null:SH[p.fl],fk=(own?'#'+p.fl:'')+(hinge?'h':'');
    if(hinge){for(const a of['hp','hq'])g.setAttribute(a,new T.BufferAttribute(undelta(buf,B+p[a],n,3,Uint16Array),3,true));g.setAttribute('hw',new T.BufferAttribute(planar(buf,B+p.hw,n,2,Uint8Array),2,true));g.setAttribute('hk',new T.BufferAttribute(new Uint8Array(buf,B+p.hk,n).slice(),1,false))}
    g.setAttribute('position',new T.BufferAttribute(undelta(buf,B+p.p,n,3,Uint16Array),3,true));
    g.setAttribute('nrm',new T.BufferAttribute(planar(buf,B+p.nr,n,3,Int8Array),3,true));
    const a=p.c_on>=0?planar(buf,B+p.c_on,n,3,Uint8Array):null,b=p.c_off>=0?planar(buf,B+p.c_off,n,3,Uint8Array):a;
    const A=new T.BufferAttribute(a||b,3,true);g.setAttribute('cOn',A);g.setAttribute('cOff',b===a||!a?A:new T.BufferAttribute(b,3,true));
    g.setAttribute('bi',new T.BufferAttribute(undelta(buf,B+p.bi,n,3,Uint16Array),3,false));g.setAttribute('bw',new T.BufferAttribute(planar(buf,B+p.bw,n,2,Uint8Array),2,true));
    if(p.uv>=0)g.setAttribute('st',new T.BufferAttribute(undelta(buf,B+p.uv,n,2,Int16Array),2,false));
    const ix=new Int32Array(buf,B+p.ix,p.i),I=new Uint32Array(p.i);let s=0;for(let i=0;i<p.i;i++){s+=ix[i];I[i]=s}
    g.setIndex(new T.BufferAttribute(I,1));
    if(p.mat==='photo'){g.setAttribute('ph',new T.BufferAttribute(undelta(buf,B+p.ph,n,2,Uint16Array),2,true));g.setAttribute('pi',new T.BufferAttribute(undelta(buf,B+p.pi,n,2,Uint16Array),2,true));const q=f=>tiles[f]||(tiles[f]=tex(f,false));const m=new T.Mesh(g,photoMat({lo,hi,bp,bq,br,tile:p.tile?tileOf(p.tile,'grey'):null,relief:p.tile?1.6:0,leather:H.kind==='leather'&&p.photo<2,gloss:H.phys.gloss,photo:q(`m/${w}-${p.photo+1}.webp`),inner:q(`m/${w}-${p.photo===2?1:H.inner||1}.webp`)}));m.frustumCulled=false;m.userData.g='main';G.add(m);continue}
    if(p.at>=0)g.setAttribute('aT',new T.BufferAttribute(undelta(buf,B+p.at,n,2,Uint16Array),2,true));
    if(p.p2!==undefined){const d=undelta(buf,B+p.p2,n,3,Int16Array),a0=g.attributes.position.array,q=new Uint16Array(n*3);for(let i=0;i<q.length;i++)q[i]=a0[i]+d[i];g.setAttribute('pos2',new T.BufferAttribute(q,3,true));const e=planar(buf,B+p.nr2,n,3,Int8Array),n0=g.attributes.nrm.array,m=new Int8Array(n*3);for(let i=0;i<m.length;i++)m[i]=n0[i]+e[i];g.setAttribute('nrm2',new T.BufferAttribute(m,3,true));const f=undelta(buf,B+p.bi2,n,3,Int16Array),b0=g.attributes.bi.array,o=new Uint16Array(n*3);for(let i=0;i<o.length;i++)o[i]=b0[i]+f[i];g.setAttribute('bi2',new T.BufferAttribute(o,3,false));g.setAttribute('bw2',new T.BufferAttribute(planar(buf,B+p.bw2,n,2,Uint8Array),2,true))}
    if(H.mats&&H.mats[p.mat]){const q=H.mats[p.mat],mk='@'+p.mat+fk+(p.p2!==undefined&&p.p3===undefined?'r':'');mats[mk]=mats[mk]||mat(p.tile?tileOf(p.tile,'grey'):null,{lo,hi,bp,bq,br,hinge,pouch:q.pouch,hoodm:p.p2!==undefined&&H.phys.hood&&H.phys.hood.m&&H.phys.hood.m[p.name],push:q.push||0,lsc:q.lsc||H.lsc,copper:q.metal,metal:q.metal,roll:p.p3!==undefined?{value:new T.Vector2()}:p.p2!==undefined?sim.rollU:null,soft:q.soft,plain:q.plain,skin:q.skin,gloss:q.gloss||(p.mat==='silver'?1.45:0),tint:q.tint?new T.Color(...q.tint):null,fur:q.fur,nickel:q.metal===2,macro:q.macro,relief:q.relief||0,fleck:q.fleck||0,sheen:q.sheen||0,rim:q.rim||0,back:new T.Color(...(q.back||[.5,.5,.5])),fab:q.fab?tex2(q.fab):tex2('f_grey.webp'),print:q.print?tex2(q.print):null,pk:(q.pk||1)/(q.ts||1),ts:q.ts,atlas:p.at>=0&&(q.atl||H.atlas)?tiles[q.atl||H.atlas]||(tiles[q.atl||H.atlas]=tex(q.atl||H.atlas,false)):null,fold:q.fold,bt:q.metal?null:bt,live:q.metal?null:live,fw:q.fw,shade:q.shade?tex2(q.shade):null,cshade:q.shade&&!/^k_/.test(q.shade),color:q.clr||q.color&&H.color?tiles[q.clr||H.color]||(tiles[q.clr||H.color]=tex(q.clr||H.color,false)):null});mats[mk].uniforms.on=own||(H.phys.strap?uni.on:sim.onU);if(p.p3!==undefined)threePose(p,g,mats[mk].uniforms);let gg=g;if(q.fur){gg=new T.InstancedBufferGeometry();gg.index=g.index;gg.attributes=g.attributes;gg.instanceCount=q.fur[0]+1}const m=new T.Mesh(gg,mats[mk]);m.frustumCulled=false;m.userData.g=p.group||'main';m.userData.name=p.name;if(p.name==='vest')m.material.uniforms.under.value=.008; /* the wrong side of the vest counts as a little further away, so it never shows in front of the pocket */ G.add(m);continue}
    const dark=w==='black'||H.kind==='knit',k=p.mat+(p.name==='strap_pouches'?'~':''),push=p.name==='inner_layer'?.03:p.name==='inner_waist'?.004:p.group==='strap'||p.group==='on'||p.group==='off'?(p.group==='strap'?-.012:-.013):p.name==='shell'||/^cargo/.test(p.name)||FL.length&&/^(pocket|hand_side)/.test(p.name)?0:FL.length&&/^clip_loops/.test(p.name)?-.007:/^flap/.test(p.name)?-.0006:-.004,mk=k+push+fk;mats[mk]=mats[mk]||mat(p.tile?tileOf(p.tile,w):null,{lo,hi,bp,bq,br,on:own,hinge,push,tuck:p.name==='inner_waist'?.022:p.name==='inner_layer'?.01:0,dim:/^inner_/.test(p.name)&&a?dimOf(a,H.lsc):null,thin:p.name==='inner_layer'?.007:0,roll:p.p2!==undefined?sim.rollU:null,lsc:p.mat==='copper'?1:H.lsc,copper:p.mat==='copper',metal:p.mat==='gunmetal'||p.mat==='silver'||p.mat==='copper',silver:p.mat==='silver',hole:p.mat==='hole'&&w==='grey',soft:p.tile==='fleece'||p.tile==='rib',pouch:p.name==='strap_pouches',relief:({fleece:2.6,rib:2.6,welt:2.4,waffle:1.6,thermal:2.0,twill:2.2,tape:2.0}[p.tile]||0)*(H.kind==='knit'?1.5:1),fleck:p.tile==='fleece'?(w==='black'?1.6:1.15):.7,fab:p.tile==='fleece'||p.tile==='rib'?tex2('f_'+(w==='grey'?'grey':H.kind==='knit'?'black_top':/leg|plain/.test(p.mat)&&!/top/.test(p.mat)?'black_leg':'black_top')+'.webp'):null,sheen:dark?.55:.22,rim:p.tile?(H.kind==='knit'?.3:dark?.9:.35):0,back:H.kind==='knit'?new T.Color(.85,.85,.87):w==='grey'?new T.Color(.62,.56,.48):new T.Color(.36,.36,.38)});
    const m=new T.Mesh(g,mats[mk]);m.frustumCulled=false;m.userData.g=p.group;m.userData.name=p.name;G.add(m);
  }
  return G;
}


function silver(w,H,buf,B,G){const p=H.parts[0],s=new Ring(H),K=s.K,back=(q,n)=>{const P=new Float32Array(n*3);for(let i=0;i<n*3;i++){const k=i%3;P[i]=(H.lo[k]+q[i]/65535*(H.hi[k]-H.lo[k])-H.com[k])*K}return P},faces=p=>{const d=new Int32Array(buf,B+p.ix,p.i),I=new Uint32Array(p.i);let a=0;for(let i=0;i<p.i;i++){a+=d[i];I[i]=a}return I},shape=p=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(back(undelta(buf,B+p.p,p.n,3,Uint16Array),p.n),3));g.setIndex(new T.BufferAttribute(faces(p),1));return g};
  const n=p.n,g=shape(p),P=g.attributes.position.array,I=g.index.array,N=undelta(buf,B+p.nr,n,3,Int16Array),U=undelta(buf,B+p.uv,n,2,Uint16Array),nr=new Int16Array(n*3),uv=new Float32Array(n*2),c=new Int8Array(buf,B+p.ca,n*4),ca=new Uint8Array(n*4),tg=new Float32Array(n*3),tn=new Int8Array(n*4);
  for(let k=0;k<4;k++)for(let i=0,a=0;i<n;i++){a+=c[k*n+i];ca[i*4+k]=a}
  for(let i=0;i<n*3;i++)nr[i]=N[i]*32;for(let i=0;i<n;i++){uv[i*2]=U[i*2]/8/H.wh[0];uv[i*2+1]=U[i*2+1]/8/H.wh[1]}
  // which way the grain runs at every point, and on which side of it the map's other axis lies
  const sg=new Float32Array(n);for(let f=0;f<I.length;f+=3){const a=I[f],b=I[f+1],d=I[f+2],x1=P[b*3]-P[a*3],y1=P[b*3+1]-P[a*3+1],z1=P[b*3+2]-P[a*3+2],x2=P[d*3]-P[a*3],y2=P[d*3+1]-P[a*3+1],z2=P[d*3+2]-P[a*3+2],u1=U[b*2]-U[a*2],v1=U[b*2+1]-U[a*2+1],u2=U[d*2]-U[a*2],v2=U[d*2+1]-U[a*2+1],q=u1*v2-u2*v1,r=q<0?-1:1,x=(x1*v2-x2*v1)*r,y=(y1*v2-y2*v1)*r,z=(z1*v2-z2*v1)*r;for(const i of[a,b,d]){tg[i*3]+=x;tg[i*3+1]+=y;tg[i*3+2]+=z;sg[i]+=q}}
  for(let i=0;i<n;i++){const x=tg[i*3],y=tg[i*3+1],z=tg[i*3+2],l=127/(Math.hypot(x,y,z)||1);tn[i*4]=x*l;tn[i*4+1]=y*l;tn[i*4+2]=z*l;tn[i*4+3]=sg[i]<0?-127:127}
  g.setAttribute('normal',new T.BufferAttribute(nr,3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('ca',new T.BufferAttribute(ca,4,true));g.setAttribute('tn',new T.BufferAttribute(tn,4,true));
  const m=new T.Mesh(g,oxide(H.map));m.frustumCulled=false;m.userData.g='main';G.add(m);s.cage=new T.Mesh(H.shadow?shape(H.shadow):g,shMat);s.cage.frustumCulled=false;s.cage.visible=false;shScene.add(s.cage);
  s.push=()=>{for(const o of[m,s.cage]){o.position.set(...s.P);o.quaternion.set(...s.Q)}};s.settle=()=>s.push();s.onstate=state;s.push();sims[w]=s;return G}

const EX={black:1.05,grey:1.1,'waffle-long-sleeve':1.2};
const idle=()=>new Promise(r=>{const f=()=>resting()?r():setTimeout(f,60);f()});   // unpack a piece while the page is resting, so dragging never catches
// somebody gets in and the cloth comes to rest before anybody sees it, a few steps at a time
const settle=async(s,n)=>{if(s.p.rigid)return;s.calm=true;for(let i=0;i<n;i++){s.step(1/60);if(i%6===5)await idle()}s.calm=still};
const want=w=>{if(sets[w])return Promise.resolve(sets[w]);if(pending[w]||(lost[w]||0)>2)return pending[w];if(Worn.has(w))Worn.early(w);return pending[w]=get(w).then(async b=>{await Folds.load(w);await idle();const G=build(w,b,await Cloth.make());G.visible=false;scene.add(G);belt(G);const s=sims[w];if(Worn.has(w))Worn.sew(w,G,s);s.loose=0;s.todo=0;await settle(s,160);if(s.me){s.dress('m',true);await settle(s,150);s.dress('w',true);await settle(s,30)}/* both know how it lies on them before anybody looks */if(Folds.has(w))await Folds.dress(w,G,s);if(Worn.has(w)){await idle();await Worn.open(w,s,R)}prog[w]=1;sets[w]=G;touchSet(w);on.ready(w);return G}).catch(e=>{console.warn(e);pending[w]=null;lost[w]=(lost[w]||0)+1;prog[w]=0})};
// three pieces stay unpacked; the ones before that give their memory back and load again when needed
const drop3=w=>{const G=sets[w],s=sims[w];if(Worn.has(w))Worn.close(w,s);scene.remove(G);shScene.remove(s.cage);for(const m of G.children){m.geometry.dispose();for(const u of['bp','bq','br','bt','photo','inner','atl','clr','fd','fn','fw','atp'])if(m.material.uniforms[u]&&m.material.uniforms[u].value)m.material.uniforms[u].value.dispose();m.material.dispose()}delete sets[w];delete sims[w];pending[w]=null;prog[w]=0};
const touchSet=w=>{const i=used.indexOf(w);if(i>=0)used.splice(i,1);used.push(w);for(const v of used.slice(0,-3))if(v!==(st&&st.w)&&sets[v]){used.splice(used.indexOf(v),1);drop3(v)}};
function belt(G){const a=S.strap;for(const m of G.children){const g=m.userData.g;m.visible=g==='main'||(g==='off')!==a}}
const setStrap=a=>{if(S.strap===a)return;S.strap=a;uni.on.value=a?1:0;for(const k in sims)sims[k].strapOn=a;for(const k in sets)belt(sets[k]);dirty=3;tellUI()};
const fresh=s=>{s.held=true;s.body=true;s.grab=null;if(s.p.rigid){s.place();return}s.zipAt=s.zipTo=s.vel=s.velTo=0;if(s.fl){s.fl.fill(0);s.flTo.fill(0);s.fv.fill(0)}if(s.hw)s.hood=s.hoodTo=0;if(s.off)s.off.fill(0);if(s.roll){s.rollTo=[.5,.5];s.roll=[.5,.5]}s.place(s.base);s.loose=0;s.todo=24};
const state=()=>{dirty=3;tellUI()};

/* ---------- camera and hand ---------- */
const fit=s=>s.p.rigid?1.02/(s.span[0]*1.16):s.p.pouch&&s.p.pouch.length?1:Math.min(1.36/(s.top*1.32),1.02/(s.span[0]*1.18));
const user={y:0,p:0,z:1},eye={y:0,p:0,z:1},C={h:.7,y:0,p:.05,z:1,x:0,k:0,ox:0,oy:0},follow={x:0,k:0,h:0,on:0};let spinV=0;
/* zip sliders: polished nickel, shaped body with a bridge, an oval link and a tapered pull with a scooped end. One rides the zip, one waits at the hem */
const pullM=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{ex:uni.ex},vertexShader:`attribute vec3 crown;varying vec3 vN,vV;varying float vK;void main(){vec4 p=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normalize(normal+crown));vV=cameraPosition-p.xyz;vK=clamp(.35+position.z*260.,.35,1.);gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 vN,vV;varying float vK;float bx(vec3 r,vec3 d,vec3 u,vec2 h){vec3 x=normalize(cross(u,d)),y=cross(d,x);float z=dot(r,d);vec2 q=vec2(dot(r,x),dot(r,y))/max(z,.001);vec2 e=smoothstep(h+.10,h-.10,abs(q));return z>0.?e.x*e.y:0.;}
 void main(){vec3 n=normalize(vN),v=normalize(vV);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);
  // polished nickel in a white studio: a dark room, a hard horizon, one big window and a strip light
  float h=r.y+.10*r.x,s=mix(.42,.035,smoothstep(-.16,-.02,h))+.30*smoothstep(-.95,-.35,-h)*step(0.,-h)*.4+.20*smoothstep(.30,1.,h)+2.3*bx(r,normalize(vec3(-.55,.55,.62)),vec3(0,1,0),vec2(.50,.36))+1.25*bx(r,normalize(vec3(.80,.10,.55)),vec3(0,1,0),vec2(.13,1.1))+.75*bx(r,normalize(vec3(.05,.98,.18)),vec3(0,0,1),vec2(.9,.22))+smoothstep(.45,.92,r.z)*(1.05*smoothstep(-.02,.34,h)+.16*smoothstep(-.10,-.45,h));
  float f=pow(1.-max(dot(n,v),0.),5.);vec3 c=mix(vec3(.95,.93,.90),vec3(1.),f)*(s*vK+.30*f);gl_FragColor=vec4(pow(min(c,vec3(1.)),vec3(.4545)),1.);}`});
const slider=flip=>{const g=new T.Group(),tb=new T.Group(),mm=.001,
  put=(q,p,k,z=0)=>{q.computeBoundingBox();const b=q.boundingBox,P=q.attributes.position,c=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){c[i*3]=((P.getX(i)-b.min.x)/(b.max.x-b.min.x)*2-1)*k;c[i*3+1]=((P.getY(i)-b.min.y)/(b.max.y-b.min.y)*2-1)*k*.8}q.setAttribute('crown',new T.BufferAttribute(c,3));const m=new T.Mesh(q,pullM);m.position.z=z;p.add(m);return m},
  shp=(pts,hole)=>{const s=new T.Shape();const R=(a,s)=>{const n=a.length;for(let i=0;i<n;i++){const[p,q,r]=[a[(i+n-1)%n],a[i],a[(i+1)%n]],d=q[2]||.6,u=(m,w)=>{const L=Math.hypot(m[0]-w[0],m[1]-w[1]),k=Math.min(d/L,.5);return[(w[0]+(m[0]-w[0])*k)*mm,(w[1]+(m[1]-w[1])*k)*mm]},A=u(p,q),B=u(r,q);i?s.lineTo(...A):s.moveTo(...A);s.quadraticCurveTo(q[0]*mm,q[1]*mm,...B)}s.closePath()};R(pts,s);if(hole){const h=new T.Path();R(hole,h);s.holes.push(h)}return s},
  ex=(s,d,b)=>new T.ExtrudeGeometry(s,{depth:d*mm,bevelEnabled:true,bevelThickness:b*mm,bevelSize:b*mm,bevelOffset:-b*mm,bevelSegments:4,curveSegments:8});
 const body=new T.Group();
 put(ex(shp([[-4.3,5.4,1.6],[4.3,5.4,1.6],[4.1,1.2,2],[3.0,-5.4,1.4],[-3.0,-5.4,1.4],[-4.1,1.2,2]]),.7,.45),body,.20,.0013);     // front plate, wide where the teeth part
 {const a=new T.Shape();a.moveTo(4.6*mm,0);a.quadraticCurveTo(4.4*mm,2.9*mm,1.6*mm,2.9*mm);a.lineTo(-1.2*mm,2.7*mm);a.quadraticCurveTo(-3.6*mm,2.4*mm,-3.8*mm,0);a.lineTo(-2.7*mm,0);a.quadraticCurveTo(-2.5*mm,1.5*mm,-1.*mm,1.7*mm);a.lineTo(1.4*mm,1.9*mm);a.quadraticCurveTo(3.2*mm,1.8*mm,3.4*mm,0);a.closePath();const q=ex(a,1.4,.35);q.rotateY(-Math.PI/2);q.rotateX(Math.PI/2);q.rotateY(0);q.translate(.7*mm,0,0);
  const P=q.attributes.position,N=q.attributes.normal;for(let i=0;i<P.count;i++){const y=P.getY(i),z=P.getZ(i);const ny=N.getY(i),nz=N.getZ(i);P.setY(i,-z);P.setZ(i,y);N.setY(i,-nz);N.setZ(i,ny)}if(q.boundingBox)q.boundingBox=null;q.computeBoundingBox();const B=q.boundingBox;if(B.max.z+B.min.z<0){for(let i=0;i<P.count;i++){P.setZ(i,-P.getZ(i));N.setZ(i,-N.getZ(i))}}q.boundingBox=null;put(q,body,.12,.0021)}   // the bridge the link runs through
 body.rotation.z=flip?Math.PI:0;g.add(body);
 {const w=2.35,h=3.5,r=1.5,pts=[];for(const[cx,cy,a]of[[w-r,h-r,0],[-(w-r),h-r,1],[-(w-r),-(h-r),2],[w-r,-(h-r),3]])for(let k=0;k<=5;k++){const t=(a+k/5)*Math.PI/2;pts.push(new T.Vector3((cx+r*Math.cos(t))*mm,(cy+r*Math.sin(t)-2.6)*mm,0))}put(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true,'centripetal'),56,.62*mm,10,true),tb,0)}   // link
 put(ex(shp([[-1.9,-4.6,.5],[1.9,-4.6,.5],[2.0,-7.4,.4],[-2.0,-7.4,.4]]),.9,.4),tb,.10,-.00045);
 put(ex(shp([[-2.1,-7.0,.5],[2.1,-7.0,.5],[4.0,-17.2,1.9],[2.6,-19.2,2.2],[-2.6,-19.2,2.2],[-4.0,-17.2,1.9]],[[-2.5,-15.9,.9],[-2.2,-17.6,1.3],[2.2,-17.6,1.3],[2.5,-15.9,.9]]),.6,.35),tb,.42,-.0003);
 tb.position.set(0,flip?.0006:-.0002,.0042);g.add(tb);g.visible=false;return[g,tb]};
const[pull,tab]=slider(false),[pull2,tab2]=slider(true);
scene.add(pull,pull2);const PX=new T.Vector3(),PY=new T.Vector3(),PZ=new T.Vector3(),PM=new T.Matrix4(),hit=new T.Vector3();let swing=0;
const seat=(g,q,dn)=>{const L=Math.hypot(...q.d)||1;PY.set(-q.d[0],-q.d[1],-q.d[2]).normalize();PZ.set(...q.n).normalize();PX.crossVectors(PY,PZ).normalize();PZ.crossVectors(PX,PY);PM.makeBasis(PX,PY,PZ);g.quaternion.setFromRotationMatrix(PM);g.position.set(...q.at.map((v,c)=>v+q.d[c]/L*dn))};
const ride=s=>{const a=!!(s&&s.p.zip);pull.visible=pull2.visible=a;if(!a)return;seat(pull2,s.pull(1),.002);pull2.position.addScaledVector(PZ,.0022);tab2.rotation.x=-.30;const q=s.pull();PY.set(-q.d[0],-q.d[1],-q.d[2]).normalize();PZ.set(...q.n).normalize();PX.crossVectors(PY,PZ).normalize();PZ.crossVectors(PX,PY);PM.makeBasis(PX,PY,PZ);pull.quaternion.setFromRotationMatrix(PM);pull.position.set(...q.at).addScaledVector(PZ,-.0004);swing+=((hand&&hand.zip?.55:.10)-swing)*.2;tab.rotation.x=-swing};
const aimCam=(s,c)=>{const tn=Math.tan(cam.fov*Math.PI/360),d=Math.max(1.36/2/tn*1.08,1.02/2/tn/cam.aspect)/c.z,cp=Math.cos(c.p);cam.position.set(c.x+Math.sin(c.y)*cp*d,c.h+Math.sin(c.p)*d,c.k+Math.cos(c.y)*cp*d);cam.setViewOffset(vw,vh,-c.ox*vw,c.oy*vh,vw,vh);cam.lookAt(c.x,c.h,c.k);{const[x,z,a]=place(),C=Math.cos(a),S=Math.sin(a),p=cam.position,u=p.x-x,v=p.z-z;fu.at.value.set(x,z,a);fu.eye.value.copy(p);shU.sl.value.set(.62*C+.50*S,.62*S-.50*C);if(x||z||a){p.x=u*C-v*S;p.z=u*S+v*C;cam.quaternion.premultiply(TURN.setFromAxisAngle(UP_,-a))}}cam.updateMatrixWorld()};const TURN=new T.Quaternion(),UP_=new T.Vector3(0,1,0);
function pass(w,to,floorOn){const s=sims[w];for(const k in sets){sets[k].visible=k===w;sims[k].cage.visible=k===w}uni.ex.value=EX[w]||1;uni.loose.value=s.loose||0;ride(s);if(s.folds&&s.folds.draw)s.folds.draw(R);floor.visible=!!floorOn;shU.hs.value=s.p.rigid?.28:1;if(floorOn)shadow();R.setRenderTarget(to);R.setClearColor(0,0);R.clear();R.render(scene,cam)}
/* one piece into a picture. o.y turn, o.p tilt, o.h how much of the picture's height the piece fills, o.mesh the simulated threads */
const wire=new T.ShaderMaterial({wireframe:true,vertexShader:`void main(){vec4 e=viewMatrix*modelMatrix*vec4(position,1.);e.z+=.02;gl_Position=projectionMatrix*e;}`,fragmentShader:`void main(){gl_FragColor=vec4(vec3(.92),1.);}`});
const box=w=>SITS[w];
function shot(w,to,o){if(!sets[w])return false;const s=sims[w],b=box(w),tn=Math.tan(Math.PI/18),d=(b[3]-b[2])/o.h/2/tn,cp=Math.cos(o.p),cy=(b[2]+b[3])/2,cx=(b[0]+b[1])/2*Math.cos(o.y);
  cam.clearViewOffset();cam.aspect=to.width/to.height;cam.updateProjectionMatrix();cam.position.set(cx+Math.sin(o.y)*cp*d,cy+Math.sin(o.p)*d,Math.cos(o.y)*cp*d);cam.lookAt(cx,cy,0);cam.updateMatrixWorld();
  mesh.value=o.mesh?1:0;pass(w,to,false);if(o.mesh&&!s.p.rigid){const m=s.cage,a=m.material;m.material=wire;for(const k in sims)sims[k].cage.visible=k===w;R.render(shScene,cam);m.material=a}mesh.value=0;return true}
/* keep a piece breathing while it is on show, without anyone holding it */
let acc2=0;const breathe=(w,dt)=>{const s=sims[w];if(!s)return;acc2=Math.min(acc2+dt,.034);if(s.todo>0){const k=Math.min(s.todo,3);s.calm=true;for(let i=0;i<k;i++)s.step(1/60);s.calm=still;s.todo-=k;s.push()}let n=0;while(acc2>=1/60&&n<2){s.step(1/60);acc2-=1/60;n++}if(n)s.push()};
const ray=new T.Raycaster(),nd=new T.Vector2(),plane=new T.Plane(),free=()=>!!st;
const aim=e=>{const r=cv.getBoundingClientRect();nd.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(nd,cam)};
const over=e=>{if(!sim||sim.tween||walker(sim)&&walker(sim).busy)return -1;aimCam(sim,C);aim(e);return sim.pick(ray.ray.origin,ray.ray.direction)};
const onscreen=v=>{hit.copy(v).project(cam);const b=cv.getBoundingClientRect();return[(hit.x+1)/2*b.width+b.left,(1-hit.y)/2*b.height+b.top]};
const near=(e,r)=>{if(!sim||!sim.p.zip||!free()||walker(sim)&&walker(sim).busy)return false;ride(sim);aimCam(sim,C);const[x,y]=onscreen(pull.position);return PZ.dot(PX.copy(cam.position).sub(pull.position))>0&&Math.hypot(e.clientX-x,e.clientY-y)<r};
const cuffAt=(a,t)=>{const r=sim.p.roll;PX.set((a?-1:1)*.265,mix(r.o0[a],r.o1[a],t)+.03+sim.lift,.02);return onscreen(PX)[1]};
const zipTo=e=>{const Z=sim.p.zip;let m=1e9,s=0;Z.forEach(([i,j],k)=>{PX.set((sim.tp[i*4]+sim.tp[j*4])/2,(sim.tp[i*4+1]+sim.tp[j*4+1])/2,(sim.tp[i*4+2]+sim.tp[j*4+2])/2);const d=Math.abs(e.clientY-onscreen(PX)[1]);if(d<m){m=d;s=sim.zs[k]}});sim.zipTo=s;tellUI()};
const slide=e=>{let m=1e9,s=0;for(let k=0;k<=24;k++){const d=Math.abs(e.clientY-hand.dy-cuffAt(hand.arm,k/24));if(d<m){m=d;s=k/24}}sim.rollTo[hand.arm]=s;tellUI()};
// the pocket under the finger, on the leg or on the belt: it opens and shuts on a tap
const pocketAt=e=>{if(!sim||!sim.fl||sim.tween)return -1;aimCam(sim,C);aim(e);let b=-1,bd=9;sim.p.flaps.forEach((f,k)=>{const sp=sim.p.pouch&&sim.p.pouch.length;if(sp&&k>1&&!sim.strapOn)return;const[o,n]=sim.on([f.b,f.w,f.c,f.n]);PX.set(...o);PY.set(...n).normalize();PZ.copy(ray.ray.origin).sub(PX);const D=PZ.length();if(PZ.normalize().dot(PY)<.12)return;let d=ray.ray.distanceToPoint(PX);if(sp&&k<2){hit.set(o[0],o[1]-(sim.held?.09:0),o[2]);d=Math.min(d,ray.ray.distanceToPoint(hit))}if(d<f.r&&D+d*.5<bd){bd=D+d*.5;b=k}});return b};
let hand=null;const P=new Map();let pd=0,moved=0;
// scrolling always wins, except on a hands-on stage: there, a finger on the cloth holds the cloth
cv.addEventListener('touchstart',e=>{if(!free())return;if(e.touches.length>1||near(e.touches[0],30)||over(e.touches[0])>=0)e.preventDefault()},{passive:false});
cv.addEventListener('pointerdown',e=>{if(!st||e.button>0)return;moved=0;const mouse=e.pointerType==='mouse';if((free()||mouse&&st&&!st.link)&&!hand&&!P.size&&sim){
    if(near(e,30)){hand={id:e.pointerId,zip:1};cv.setPointerCapture(e.pointerId);zipTo(e);return}
    const i=over(e);if(i>=0){if(free()&&sim.roll&&sim.arm[i]>=0&&sim.X[i*3+1]<sim.cuffY(sim.arm[i],'o')+.075){const a=sim.arm[i];hand={id:e.pointerId,arm:a,dy:e.clientY-cuffAt(a,sim.roll[a])};cv.setPointerCapture(e.pointerId);return}
      hand={id:e.pointerId,x:e.clientX,y:e.clientY,pk:pocketAt(e)};cv.setPointerCapture(e.pointerId);const h=sim.p.rigid?sim.ray(ray.ray.origin,ray.ray.direction):null,x=sim.x;if(h)hit.set(sim.P[0]+h.c[0],sim.P[1]+h.c[1],sim.P[2]+h.c[2]);else hit.set(x[i*3],x[i*3+1],x[i*3+2]);plane.setFromNormalAndCoplanarPoint(cam.getWorldDirection(PX).negate(),hit);ray.ray.intersectPlane(plane,hit);sim.take(i,[hit.x,hit.y,hit.z],h);sim.grab.tame=true;sim.grab.r=[hit.x,hit.y,hit.z];return}}
  P.set(e.pointerId,[e.clientX,e.clientY]);spinV=0;pd=0});
cv.addEventListener('pointermove',e=>{if(!st)return;
  if(hand&&e.pointerId===hand.id){moved=hand.x===undefined?9:Math.max(moved,Math.hypot(e.clientX-hand.x,e.clientY-hand.y));if(hand.zip){zipTo(e);return}if(hand.arm!==undefined){aimCam(sim,C);slide(e);return}aimCam(sim,C);aim(e);if(sim.grab&&ray.ray.intersectPlane(plane,hit)){const t=sim.grab.r;t[0]=clamp(hit.x,-1.1,1.1);t[1]=clamp(hit.y,.02,1.7);t[2]=clamp(hit.z,-1.1,1.1)}return}
  const o=P.get(e.pointerId);if(!o)return;
  const dx=e.clientX-o[0],dy=e.clientY-o[1];moved+=Math.abs(dx)+Math.abs(dy);P.set(e.pointerId,[e.clientX,e.clientY]);
  if(P.size===1){const k=5.2/Math.min(vw,900)/Math.sqrt(C.z);user.y-=dx*k;spinV=-dx*k;if(e.pointerType==='mouse'&&free())user.p=clamp(user.p+dy*k*.6,-.15,1)}
  else if(free()){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)user.z=clamp(user.z*d/pd,.75,5);pd=d}});
const up=e=>{if(!st)return;const tap=e.type==='pointerup'&&moved<8;if(hand&&e.pointerId===hand.id){if(tap&&hand.pk>=0)act.pocket(hand.pk);hand=null;if(sim&&sim.grab){const g=sim.grab,s=sim;s.grab=null;if(s.p.rigid){if(!s.held&&s.P[1]>s.base*.95-s.lo)s.hang()}
      setTimeout(state,0)}}
  P.delete(e.pointerId);pd=0};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{if(!free())return;e.preventDefault();user.z=clamp(user.z*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),.75,5)},{passive:false});
cv.addEventListener('dblclick',()=>{if(free())user.z=user.z>1.4?1:2.4});
cv.addEventListener('keydown',e=>{if(!st)return;const k={ArrowLeft:()=>user.y-=.25,ArrowRight:()=>user.y+=.25,'+':()=>user.z=Math.min(5,user.z*1.2),'=':()=>user.z=Math.min(5,user.z*1.2),'-':()=>user.z=Math.max(.75,user.z/1.2)}[e.key];if(k){e.preventDefault();k()}});

/* ---------- what the buttons do ---------- */
const act={
  spin(y){spinV=0;const b=C.y-eye.y,t=Math.PI*2;user.y=y-b+Math.round((user.y-y+b)/t)*t},turn(d){spinV=0;user.y+=d},
  wear(v){if(!sim||v===S.worn||v===0&&sim.p.rigid)return;const was=S.worn,s=sim;S.worn=v;s.grab=null;hand=null;
if(v===2){front();const w=s.walker&&(s.p.rigid||s.walker.phase||s.walker.who===S.who)?s.walker:s.walker=s.p.rigid?new Fall(s):new Walker(s,st.w,S.who);w.start(...from_())}
    else{const w=s.walker&&s.walker.phase?s.walker:null;if(w)w.leave(v===1);else if(v===1&&!s.body){s.body=true;s.hang()}else s.body=v===1}state()},
  // a woman or a man. On the concrete the one jumps up and the other comes down, filled out the shape changes, empty there is nobody
  who(v){if(v===S.who)return;S.who=v;const s=sim,w=walker(s);if(s&&s.me){if(w&&S.worn===2){front();w.swap(v,from_())}else if(w)w.next=v;else if(still||S.worn!==1)clean(s,v);else s.dress(v)}state()},
  zip(){if(sim&&sim.p.zip){sim.zipTo=sim.zipTo>.5?0:1;state()}},
  hood(){if(sim&&sim.hw){sim.hoodTo=sim.hoodTo>.5?0:1;state()}},
  pockets(){if(sim&&sim.fl){const t=sim.flTo.every(v=>v>.5)?0:1;sim.flTo.fill(t);state()}},
  pocket(k){if(sim&&sim.fl){sim.flTo[k]=sim.flTo[k]>.5?0:1;state()}},
  velcro(){if(!sim||!sim.off)return;if(sim.stuck())sim.velTo=1;else{sim.vel=Math.max(sim.vel,.98);sim.velTo=0}state()},
  sleeve(a){if(sim&&sim.roll){sim.rollTo[a]=sim.rollTo[a]>.72?0:1;state()}},
  strap(){setStrap(!S.strap)},
  view(v){user.y=user.p=0;user.z=1;look=v;spinV=0}};
let look=null;const seen=[0,0,0,0];

function posed(s,q){const z=st.z||1;C.h=q.P[0]*s.top+s.base;C.y=q.P[1]+eye.y;C.p=q.P[2]+eye.p;const near=clamp(2.2-q.P[3]),wk=cam.aspect>1.05?st.wk||1:1;C.z=q.P[3]*fit(s)*(1+(z*wk-1)*near)*eye.z*(st.room||1);C.ox=q.ox||0;C.oy=q.oy||0;{const w=walker(s),a=w?w.k:0;if(w&&!w.rigid)C.h+=s.lift-s.base;if(a){const b=box(st.w),P=w.shots(Math.max(-b[0],b[1]),clamp(w.up+s.top-s.top/.42,0,.04),cam.aspect<.8),i=Math.min(P.length-2,Math.floor(w.near)),n=w.near-i,A=seen_(P[i]),B=seen_(P[i+1]);C.h=mix(C.h,mix(A.h,B.h,n)+w.sky,a);C.z*=Math.pow(mix(A.z,B.z,n)*eye.z/C.z,a);C.p=mix(C.p,mix(A.p,B.p,n)+eye.p,a)}}
  }
const sway=(s,y,dt)=>{const o=oldY;oldY=y;if(o===undefined||still||s.held===false){s.swx=s.swz=0;return}const v=clamp((y-o)/Math.max(dt,.008)*-1.1,-3.2,3.2),g=s.sg=(s.sg||0)*.8+v*.2;s.swx=g*Math.cos(y);s.swz=-g*Math.sin(y)};
/* on the slab: how high and how close the camera has to be so that everything in q.see [side, height, towards you] is in the free part of the picture */
const seen_=q=>{const tn=Math.tan(cam.fov*Math.PI/360),hp=2*tn*Math.max(1.36/2/tn*1.08,1.02/2/tn/cam.aspect),H=(st.fh||.8)*hp*.97,W=(st.fw||1)*hp*cam.aspect*.95,c=Math.cos(q.p),n=Math.sin(q.p);let h=.6,z=1;
  for(let i=0;i<8;i++){const D=hp/2/tn/z;let a=9,b=-9,u=0;for(const[x,y,t]of q.see){const k=D/(D-(y-h)*n-t*c),v=((y-h)*c-t*n)*k;a=Math.min(a,v);b=Math.max(b,v);u=Math.max(u,x*k)}h+=(a+b)/2;z=Math.min(H/(b-a),W/2/u)}return{h,z,p:q.p}};
// whoever comes down starts a little to the side, seen from where you are, and walks to the middle
const front=()=>{spinV=0;user.y=Math.round(user.y/Math.PI/2)*Math.PI*2;user.p=0;user.z=1},from_=()=>[cam.aspect>1?.24:.07,C.y-eye.y+user.y,still];
const leash=s=>{const g=s.grab;if(!g||!g.r)return;if(s.p.rigid){const h=walker(s)&&walker(s).lie||s.home(),d=g.r.map((v,c)=>v-h[c]),l=Math.hypot(...d),k=Math.min(1,.40/(l||1));for(let c=0;c<3;c++)g.t[c]=h[c]+d[c]*k;return}
  const a=g.i[0]*3,m=(s.p.tug||.11)*.92,d=[0,1,2].map(c=>g.r[c]+g.d[c]-s.x[a+c]),l=Math.hypot(...d),k=Math.min(1,m/(l||1));for(let c=0;c<3;c++)g.t[c]=s.x[a+c]-g.d[c]+d[c]*k};
/* the piece in your hands: hold(w) takes it, tick() moves and draws it, let_() puts it back */
let ms=6,acc=0,oldY;
const clean=(s,who)=>{if(s.walker&&s.walker.phase)s.walker.reset();if(s.me)s.dress(who,true);const n=s.me&&!s.me.lay;fresh(s);if(n)s.todo=120};
const hold=(w,o)=>{let_();st=o;o.w=w;user.y=user.p=0;user.z=1;Object.assign(eye,{y:0,p:0,z:1});spinV=0;look=null;S.worn=1;oldY=undefined;if(sims[w])clean(sims[w],S.who);if(!S.strap)setStrap(true);fu.k.value=0;tellUI()};
const let_=()=>{if(!st)return;if(sim)sim.grab=null;hand=null;P.clear();if(sims[st.w])clean(sims[st.w],'w');/* photos and pictures of the pieces go with the woman */S.worn=1;if(!S.strap)setStrap(true);st=null;sim=null};
function tick(dt,to,W,H){if(!st)return false;const w=st.w;if(!sets[w]){sim=null;return false}vw=W;vh=H;cam.aspect=W/H;
  for(const k in eye)eye[k]+=(user[k]-eye[k])*(1-Math.exp(-dt*12));if(!P.size&&Math.abs(spinV)>1e-4){user.y+=spinV;spinV*=.93}
  if(sim!==sims[w]){sim=sims[w];sim.strapOn=S.strap;if(sim.me&&sim.me.who!==S.who)clean(sim,S.who);tellUI()}const s=sim,q=st.pose(dt);if(look){for(let i=0;i<4;i++)seen[i]+=(look[i]-seen[i])*(1-Math.exp(-dt*7));q.P=seen}else for(let i=0;i<4;i++)seen[i]=q.P[i];
  {const f=walker(sim),g=f&&f.down?1:0,k=fu.k.value,d=g-k;if(d)fu.k.value=Math.abs(d)<.004?g:k+d*(1-Math.exp(-dt*(g?7:5)))}
  if(s.todo>0){const k=Math.min(s.todo,3);s.calm=true;for(let i=0;i<k;i++)s.step(1/60);s.calm=still;s.todo-=k}
  posed(s,q);sway(s,C.y,dt);const wk=walker(s);if(wk){wk.sx=s.swx;wk.sz=s.swz}acc=Math.min(acc+dt,.034);let n=0;while(acc>=1/60&&n<2){const t0=performance.now();if(wk)wk.step(1/60,on.step);leash(s);s.step(1/60);ms=ms*.95+(performance.now()-t0)*.05;acc-=1/60;n++}if(n)s.push();if(ms>11&&s.sub>5){s.sub--;ms=8}
  for(let i=0;i<2;i++){const f=wk&&!wk.rigid?wk.feet[i]:null;fu.ft.value[i].set(f?f[0]:0,f?f[1]:0,f?f[2]:9,f?f[3]:0)}cam.updateProjectionMatrix();aimCam(s,C);pass(w,to,true);return true}
const count=w=>{let v=0,t=0;for(const m of sets[w]?sets[w].children:[]){v+=m.geometry.attributes.position.count;t+=m.geometry.index.count/3}return[v,t,sims[w]&&sims[w].p.n||0]};
return{want,shot,box,breathe,hold,let_,tick,act,prog,lost,sets,sims,count,strap:setStrap,get worn(){return S.worn},get who(){return S.who},get walk(){return walker(sim)},touch:touchSet,C,cam,get st(){return st},get sim(){return sim},get strapOn(){return S.strap}};
};