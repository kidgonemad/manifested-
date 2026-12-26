/* grey.html: the pixelvault.fit home slider (code used with permission), rebuilt for manifested.
   Their panels played jacket videos. Ours show the strap pocket pants live: grey.bin on the
   cloth simulation in cloth.js, drawn into one texture per product each frame.
   This file also holds what every page shares (renderer, pants, curtain, routes) and the page where
   you pull the cloth. Shop and Playground are in grey-pages.js. */
{
const $=id=>document.getElementById(id), T=THREE;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches, touch=matchMedia('(pointer:coarse)').matches;
const FILE='grey.bin', BYTES=5686435;
const PRODUCTS=['ON','OFF'],SLUG=['strap-on','strap-off']; // the two slides: strap on, strap off
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), mod=(a,n)=>((a%n)+n)%n, ss=x=>x*x*(3-2*x), lag=(k,dt)=>1-Math.pow(1-k,dt*60);

/* ---------- text effects ---------- */
const GLYPH='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*<>', pickOf=s=>s[Math.random()*s.length|0];
const jobs=new WeakMap();
// letters shuffle, then settle
const scramble=(el,text,{chars=text.replace(/\s/g,''),ms=50,steps=10,sweep=false}={})=>{clearInterval(jobs.get(el));if(still||!chars){el.textContent=text;return}let t=0;
  jobs.set(el,setInterval(()=>{if(t++>=steps){clearInterval(jobs.get(el));jobs.delete(el);el.textContent=text;return}
    el.textContent=[...text].map((c,i)=>/\s/.test(c)||(sweep&&i<=text.length*t/steps)?c:pickOf(chars)).join('')},ms))};
document.querySelectorAll('[data-s]').forEach(b=>{const t=b.textContent;b.setAttribute('aria-label',t.replace(/[[\]]/g,''));b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')scramble(b,t,{chars:GLYPH,ms:40,sweep:true})})});

/* ---------- sound: made in the browser, off until asked for ---------- */
const snd=(()=>{let ac=null,out=null,hum=null,on=false,lastDrag=0;
  const tone=(f0,f1,d,g,type='square')=>{if(!on)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(out);o.start(t);o.stop(t+d)};
  const air=(d,g,f0,f1)=>{if(!on)return;const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=b;f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(f0,ac.currentTime);f.frequency.exponentialRampToValueAtTime(f1,ac.currentTime+d);a.gain.value=g;s.connect(f).connect(a).connect(out);s.start()};
  return{click:()=>tone(1500,700,.05,.05),drag:()=>{const n=performance.now();if(n-lastDrag<120)return;lastDrag=n;tone(260,180,.03,.03)},woosh:()=>air(.9,.35,300,1800),drop:()=>{air(.3,.5,500,90);tone(90,45,.28,.22,'sine')},
    toggle(){on=!on;try{if(on&&!ac){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.connect(ac.destination);hum=ac.createGain();hum.gain.value=0;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=220;for(const q of[55,55.4,82.6]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=q;o.connect(f);o.start()}f.connect(hum).connect(out)}
      if(ac){ac.resume();hum.gain.setTargetAtTime(on?.05:0,ac.currentTime,.3)}}catch(e){on=false}return on}}})();
$('sound').onclick=()=>{const on=snd.toggle();$('sound').setAttribute('aria-pressed',on);$('sound').textContent=on?'SOUND ON':'SOUND';snd.click()};

/* ---------- readouts ---------- */
const info={model:'LOADING',verts:0,tris:0,pts:0};
const pad=n=>String(n).padStart(2,'0');
const client=(()=>{const u=navigator.userAgent;return/Firefox|FxiOS/.test(u)?'FIREFOX':/Edg/.test(u)?'EDGE':/Chrome|CriOS/.test(u)?'CHROME':/Safari/.test(u)||/iPhone|iPad/.test(u)?'SAFARI':'BROWSER'})();
let focusP=0,mode='home';
const hudText=()=>{const d=new Date(),n=x=>x.toLocaleString('en-US');return{
  top:`* MANIFESTED / STRAP POCKET PANTS / GREY HEATHER\n  ${focusP?'STRAP OFF · TWO WAISTBANDS · OPEN KNEES':'TWELVE POUCHES ON ONE CLIP-ON STRAP'}\n  ${touch?'HOLD':'MOVE OVER'} THEM TO SEE THE MESH`,
  shop:`* SHOP / STRAP POCKET PANTS / GREY HEATHER\n  DRAG THE WALL · ${touch?'TAP':'CLICK'} A PAIR TO OPEN IT`,
  hl:`STATUS\n------------\n\nDATE     : [${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}]\nTIME     : [${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}]\nMODEL    : (${info.model})\n\nDISPLAY  : (${innerWidth}X${innerHeight}PX)\nCLIENT   : (${client})\nSTRAP    : (${PRODUCTS[focusP]})`,
  hr:`CLOTH\n------------\n\nVERTICES : [${n(info.verts)}]\nTRIANGLES: [${n(info.tris)}]\nPHYSICS  : [${n(info.pts)} POINTS]\n\nWASH     : (GREY HEATHER)\nPRICE    : (NOT SET)`}};
const hud=run=>{const t=hudText();if(mode==='shop')t.top=t.shop;delete t.shop;for(const k in t){if(run)scramble($(k),t[k]);else if(!jobs.has($(k)))$(k).textContent=t[k]}};
hud();setInterval(hud,1000);

/* ---------- preloader ---------- */
const load={p:0,done:false};
const NAME='MANIFESTED';let lt=0;
const lj=setInterval(()=>{lt++;const s=load.p,k=NAME.length-((lt/3|0)%NAME.length),r=s>=1?NAME:NAME.slice(k)+NAME.slice(0,k);$('loadt').textContent='['+(still||s>=1?NAME:[...r].map(c=>Math.random()<s*.8?c:pickOf(GLYPH)).join(''))+']';if(!load.done)$('loadn').textContent=s>0?Math.round(s*100)+'%':'Loading'},40);
const fail=m=>{clearInterval(lj);load.done=true;$('loadt').textContent='['+NAME+']';$('loadn').textContent=m};

/* ---------- renderer ---------- */
T.ColorManagement.enabled=false;
const cv=$('cv');let R=null;
try{R=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:'high-performance'})}catch(e){fail('This browser can\'t show 3D.')}
if(R){
R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;R.autoClear=false;
const maxDpr=Math.min(devicePixelRatio||1,2);let dpr=maxDpr,W=1,H=1;
const plain={minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
const rtScene=new T.WebGLRenderTarget(1,1,plain),rtB=new T.WebGLRenderTarget(1,1,plain),q1=new T.WebGLRenderTarget(1,1,plain),q2=new T.WebGLRenderTarget(1,1,plain);
const pantsRT=()=>new T.WebGLRenderTarget(4,4,{samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
const rtP=[pantsRT(),pantsRT()],rtMesh=pantsRT(),rtPlay=new T.WebGLRenderTarget(4,4,{...plain,samples:4,depthBuffer:true});
const V2=(x=1,y=1)=>({value:new T.Vector2(x,y)}),V=v=>({value:v});
const fsScene=new T.Scene(),fsCam=new T.OrthographicCamera(-1,1,1,-1,0,1),fsQuad=new T.Mesh(new T.PlaneGeometry(2,2),null);fsQuad.frustumCulled=false;fsScene.add(fsQuad);
const fx=(f,uniforms,o={})=>new T.ShaderMaterial({vertexShader:SH.quad,fragmentShader:f,uniforms,depthTest:false,depthWrite:false,...o});
const pass=(m,to)=>{fsQuad.material=m;R.setRenderTarget(to);R.render(fsScene,fsCam)};
const mGround=fx(SH.groundF,{uRes:V2(),uC:V2(.5,.53),uA:V(new T.Color('#dedede')),uB:V(new T.Color('#9c9c9c'))});
const gA=new T.Color('#dedede'),gB=new T.Color('#9c9c9c');
const mCopy=fx(SH.copyF,{tDiffuse:V(null),uTexel:V2()}),mBlur=fx(SH.blurF,{tDiffuse:V(null),uRes:V2(),uDir:V2(1,0),uMax:V(0),uK:V(0),uBand:{value:new T.Vector4()},uCurve:V(.5)}),mMix=fx(SH.mixF,{tDiffuse:V(null),tBlur:V(q1.texture),uRes:V2(),uMax:V(0),uK:V(0),uChroma:V(0),uBand:{value:new T.Vector4()},uCurve:V(.5)});
const mFinal=fx(SH.finalF,{tDiffuse:V(null),uRes:V2(),uTime:V(0),uDither:V(0),uCell:V(4)});
const noise=new Float32Array(64*64*4).map(Math.random),noiseT=new T.DataTexture(noise,64,64,T.RGBAFormat,T.FloatType);noiseT.needsUpdate=true;
const mGlitch=fx(SH.glitchF,{tDiffuse:V(rtB.texture),tDisp:V(noiseT),amount:V(0),angle:V(0),seed:V(0),seed_x:V(0),seed_y:V(0),distortion_x:V(0),distortion_y:V(0)});
const mPlay=fx('uniform sampler2D uMap;varying vec2 vUv;void main(){gl_FragColor=texture2D(uMap,vUv);}',{uMap:V(rtPlay.texture)},{transparent:true,premultipliedAlpha:true}),mBlit=fx(mPlay.fragmentShader,{uMap:V(null)});
// blur and colour split towards the screen edges; returns the target that holds the result
const tierMix=(A,t,log)=>{const i=Math.min(t|0,2),f=t-i;return log?A[i]*Math.pow(A[i+1]/A[i],f):A[i]+(A[i+1]-A[i])*f};
const edgeBlur=(src,{k,tier=0,max=tierMix([32,64,128,256],tier,true),chroma=tierMix([9,18,27,36],tier),curve=.5,band})=>{const to=src===rtScene?rtB:rtScene,b=mBlur.uniforms,m=mMix.uniforms;b.uBand.value.fromArray(band);m.uBand.value.fromArray(band);b.uCurve.value=m.uCurve.value=curve;
  mCopy.uniforms.tDiffuse.value=src.texture;pass(mCopy,q1);b.uMax.value=max*dpr/4;b.uK.value=k;b.tDiffuse.value=q1.texture;b.uDir.value.set(1,0);pass(mBlur,q2);b.tDiffuse.value=q2.texture;b.uDir.value.set(0,1);pass(mBlur,q1);
  m.tDiffuse.value=src.texture;m.uMax.value=max*dpr;m.uK.value=k;m.uChroma.value=chroma*dpr;pass(mMix,to);return to};

/* ---------- curtain between pages ---------- */
const cu={uTime:V(0),uProgress:V(0),uRes:V2(),uBody:V(new T.Color('#dedede')),uEdge:V(new T.Color('#121212'))};let cR=null,cRaf=0;
const cScene=new T.Scene(),cQuad=new T.Mesh(new T.PlaneGeometry(2,2),fx(SH.curtainF,cu,{blending:T.NoBlending}));cQuad.frustumCulled=false;cScene.add(cQuad);
try{cR=new T.WebGLRenderer({canvas:$('curtain'),alpha:true,antialias:false});cR.toneMapping=T.NoToneMapping;cR.outputColorSpace=T.LinearSRGBColorSpace;cR.setClearColor(0,0)}catch(e){}
const cSize=()=>{if(!cR)return;cR.setPixelRatio(1);cR.setSize(innerWidth,innerHeight,false);cu.uRes.value.set(innerWidth,innerHeight);if(cu.uProgress.value<1)cR.render(cScene,fsCam)};
const curtain=(to,sec,ease)=>new Promise(done=>{if(!cR||still){cu.uProgress.value=to;if(cR){cR.clear();if(to<1)cR.render(cScene,fsCam)}done();return}
  cancelAnimationFrame(cRaf);const from=cu.uProgress.value,t0=performance.now();
  const f=()=>{const t=(performance.now()-t0)/1000,k=clamp(t/sec,0,1);cu.uTime.value=performance.now()/1000;cu.uProgress.value=from+(to-from)*ease(k);cR.render(cScene,fsCam);if(k<1)cRaf=requestAnimationFrame(f);else{if(to>=1)cR.clear();done()}};f()});
const inOut=k=>k<.5?(1-Math.sqrt(1-4*k*k))/2:(Math.sqrt(1-Math.pow(-2*k+2,2))+1)/2,outQ=k=>1-(1-k)*(1-k);

/* ---------- pants ---------- */
const world=new T.Scene(),cam=new T.PerspectiveCamera(20,.5625,.1,30),tl=new T.TextureLoader();
const uni={on:V(1),ex:V(1.12),loose:V(0),mesh:V(0)},tiles={},waits=[];
const tile=n=>{const k=n==='fleece'?'fleece_grey':n;if(tiles[k])return tiles[k];let ok;waits.push(new Promise(r=>ok=r));const t=tl.load('t_'+k+'.jpg',()=>ok(),undefined,()=>ok());t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return tiles[k]=t};
const mat=(map,o)=>new T.ShaderMaterial({side:T.DoubleSide,defines:{...(map?{TILE:1}:{}),...(o.metal?{METAL:1}:{}),...(o.hole?{HOLE:1}:{})},uniforms:{...uni,lo:o.lo,hi:o.hi,bp:o.bp,bq:o.bq,br:o.br,map:V(map),back:V(new T.Color(.60,.57,.53)),rim:V(map?.35:0),push:V(o.push)},vertexShader:SH.pantsV,fragmentShader:SH.pantsF});
let sim=null,pants=null,lines=null;
async function get(){
  const r=await fetch(FILE);if(!r.ok)throw Error('file '+r.status);const rd=r.body.getReader(),parts=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;load.p=Math.min(.96,n/BYTES)}
  return new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
const undelta=(buf,o,n,k,Out)=>{const s=new Int16Array(buf,o,n*k),d=new Out(n*k);for(let c=0;c<k;c++){let a=0;for(let i=0,j=c*n;i<n;i++,j++){a+=s[j];d[i*k+c]=a}}return d};
const planar=(buf,o,n,k,A)=>{const s=new A(buf,o,n*k),d=new A(n*k);for(let c=0;c<k;c++)for(let i=0,j=c*n;i<n;i++,j++)d[i*k+c]=s[j];return d};
const shScene=new T.Scene();
function build(buf){
  const hl=new DataView(buf).getUint32(0,true),Hd=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),B=4+hl,G=new T.Group(),mats={};
  const lo=V(new T.Vector3(...Hd.lo)),hi=V(new T.Vector3(...Hd.hi)),BA=T.BufferAttribute;
  sim=new Cloth(Hd,buf,B);const dt=a=>{const t=new T.DataTexture(a,sim.W,sim.Hh,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return V(t)},bp=dt(sim.tp),bq=dt(sim.tq),br=dt(sim.tr);
  const xs=new BA(sim.x,3),cage=new T.BufferGeometry(),wire=new T.BufferGeometry();cage.setAttribute('position',xs);cage.setIndex(new BA(sim.f,1));wire.setAttribute('position',xs);wire.setIndex(new BA(sim.e,1));
  sim.push=()=>{sim.skin();bp.value.needsUpdate=true;bq.value.needsUpdate=true;xs.needsUpdate=true};
  const shade=new T.Mesh(cage,new T.ShaderMaterial({side:T.DoubleSide,vertexShader:SH.shadeV,fragmentShader:SH.shadeF}));shade.frustumCulled=false;shScene.add(shade);
  lines=new T.LineSegments(wire,new T.ShaderMaterial({vertexShader:SH.cageV,fragmentShader:SH.cageF}));lines.frustumCulled=false;lines.visible=false;world.add(lines);
  for(const p of Hd.parts){const g=new T.BufferGeometry(),n=p.n;info.verts+=n;info.tris+=p.i/3;
    g.setAttribute('position',new BA(undelta(buf,B+p.p,n,3,Uint16Array),3,true));g.setAttribute('nrm',new BA(planar(buf,B+p.nr,n,3,Int8Array),3,true));
    const a=p.c_on>=0?planar(buf,B+p.c_on,n,3,Uint8Array):null,b=p.c_off>=0?planar(buf,B+p.c_off,n,3,Uint8Array):a,A=new BA(a||b,3,true);g.setAttribute('cOn',A);g.setAttribute('cOff',b===a||!a?A:new BA(b,3,true));
    g.setAttribute('bi',new BA(undelta(buf,B+p.bi,n,3,Uint16Array),3,false));g.setAttribute('bw',new BA(planar(buf,B+p.bw,n,2,Uint8Array),2,true));if(p.uv>=0)g.setAttribute('st',new BA(undelta(buf,B+p.uv,n,2,Int16Array),2,false));
    const ix=new Int32Array(buf,B+p.ix,p.i),I=new Uint32Array(p.i);let s=0;for(let i=0;i<p.i;i++){s+=ix[i];I[i]=s}g.setIndex(new BA(I,1));
    const push=p.name==='inner_layer'?.03:p.group==='strap'||p.group==='on'||p.group==='off'?-.012:p.name==='shell'||p.name.startsWith('cargo')?0:-.004,k=p.mat+push;
    mats[k]=mats[k]||mat(p.tile?tile(p.tile):null,{lo,hi,bp,bq,br,push,metal:p.mat==='gunmetal',hole:p.mat==='hole'});
    if(p.name==='strap_pouches'){const q=g.attributes.position.array,bi=g.attributes.bi.array,X=new Float32Array(n*3),J=new Uint16Array(n);for(let i=0;i<n;i++){J[i]=bi[i*3];const a=Hd.lo.map((l,c)=>l+q[i*3+c]/65535*(Hd.hi[c]-l));X[i*3]=a[0];X[i*3+1]=a[2];X[i*3+2]=-a[1]}sim.pads(X,J)}
    const m=new T.Mesh(g,mats[k]);m.frustumCulled=false;m.userData.g=p.group;G.add(m)}
  world.add(G);pants=G;info.pts=sim.n;info.model='LIVE';sim.calm=still;sim.strapOn=true;sim.onstate=playState;
}
const dress=p=>{uni.on.value=p?0:1;for(const m of pants.children){const g=m.userData.g;m.visible=g==='main'||(g==='off')!==!p}};

/* ---------- slider state (numbers from the original) ---------- */
const u={cur:0,tgt:0,speed:0,ls:0,drag:null,moved:false,keyT:0,boost:0},fxs={edge:0,tier:0,bend:0},lens={v:0,over:false,uv:new T.Vector2(.5,.5)};
let L={},panels=[],view='home',item=-1,pages=null,quick=!touch,yaw=[-.35,2.5],spin=!still,dith=0,dithT=0,wild=0,ready=false,intro=false;
const slideCam=new T.PerspectiveCamera(45,1,.01,100);slideCam.position.z=10;const HALF=10*Math.tan(Math.PI/8);
const slides=new T.Scene(),planeG=new T.PlaneGeometry(.5625,1,32,32),bend=V(0);
const slideMat=()=>new T.ShaderMaterial({vertexShader:SH.slideV,fragmentShader:SH.slideF,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,uniforms:{uBend:bend,uMap:V(null),uBackMap:V(rtMesh.texture),uMouse:V(lens.uv),uSize:V(0),uStrength:V(0),uAspect:V(.5625),uOpacity:V(1)}});
const pulse=new T.Mesh(planeG,new T.ShaderMaterial({vertexShader:SH.slideV,fragmentShader:SH.pulseF,transparent:true,premultipliedAlpha:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,uniforms:{uBend:bend,uMap:V(null),uTime:V(0),uIntensity:V(1)}}));pulse.renderOrder=50;pulse.frustumCulled=false;slides.add(pulse);
const measure=()=>{const w=innerWidth;L=w<=480?{sp:3.6,sc:5.8,a:1.2,i:.65}:w<=768?{sp:3.6,sc:5.8,a:1.15,i:.7}:w<=1024?{sp:2.9,sc:6,a:1.2,i:.75}:{sp:4,sc:6.6,a:1.3,i:.75};L.phone=w<=768;L.half=HALF*W/H;L.ppu=H/(2*HALF);
  L.n=Math.ceil((L.half+.5625*L.i*L.sc/2)/L.sp)+1;while(panels.length<L.n*2+1){const m=new T.Mesh(planeG,slideMat());m.frustumCulled=false;slides.add(m);panels.push(m)}panels.forEach((m,i)=>m.visible=i<L.n*2+1)};
const setSize=()=>{W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;R.setPixelRatio(dpr);R.setSize(W,H,false);const w=Math.round(W*dpr),h=Math.round(H*dpr);
  rtScene.setSize(w,h);rtB.setSize(w,h);q1.setSize(Math.ceil(w/4),Math.ceil(h/4));q2.setSize(Math.ceil(w/4),Math.ceil(h/4));for(const m of[mGround,mMix,mFinal])m.uniforms.uRes.value.set(w,h);mBlur.uniforms.uRes.value.set(q1.width,q1.height);mCopy.uniforms.uTexel.value.set(1/w,1/h);mFinal.uniforms.uCell.value=Math.max(2,Math.round(2*dpr));
  slideCam.aspect=W/H;slideCam.updateProjectionMatrix();measure();const page=pages&&pages[mode];if(page)page.size();const ph=Math.min(2200,Math.round((mode==='shop'?page.picture():L.sc*L.a*L.ppu)*dpr)),pw=Math.round(ph*.5625);for(const r of[...rtP,rtMesh])r.setSize(pw,ph);if(mode==='cloth')rtPlay.setSize(w,h);cSize()};

const FRAME=1.5,DIST=FRAME/2/Math.tan(Math.PI/18);
const shoot=(p,to,mesh,up=.05)=>{const y=yaw[p],c=.76,f=Math.cos(up)*DIST;cam.clearViewOffset();cam.aspect=.5625;cam.updateProjectionMatrix();cam.position.set(Math.sin(y)*f,c+Math.sin(up)*DIST,Math.cos(y)*f);cam.lookAt(0,c,0);cam.updateMatrixWorld();
  dress(p);uni.mesh.value=mesh?1:0;lines.visible=!!mesh;R.setRenderTarget(to);R.setClearColor(0,0);R.clear();R.render(world,cam);uni.mesh.value=0;lines.visible=false};

// edge effects follow the speed in pixels per second, on every page
const tierOf=v=>v<=20?0:v<1000?(v-20)/980:v<3000?1+(v-1000)/2000:v<6000?2+(v-3000)/3000:3;
const speedFx=(v,dt)=>{const to=(a,b)=>{const n=a+(b-a)*(1-Math.exp(-(b>a?10:2.5)*dt));return Math.abs(b-n)<.001?b:n};fxs.edge=to(fxs.edge,v>20?1:0);fxs.tier=to(fxs.tier,tierOf(v))};
function slide(dt){
  // same feel as the original: speed decays, target snaps to a slide, position eases after it
  const before=u.cur;u.speed=clamp(u.speed*Math.pow(.95,120*dt),-1,1);if(Math.abs(u.speed)<.001)u.speed=0;u.ls=touch?0:u.ls+(Math.abs(u.speed)-u.ls)*lag(.1,dt);
  const r=Math.round(u.tgt);u.tgt+=(r-u.tgt)*lag(.1,dt);u.cur+=(u.tgt-u.cur)*lag(performance.now()<u.boost?.08:touch?.12:.04,dt);if(!u.drag&&Math.abs(u.tgt-r)<1e-4&&Math.abs(u.cur-r)<1e-4)u.tgt=u.cur=r;
  const m=-u.cur,base=Math.floor(m),sp=L.sp*(1+u.ls);let focus=null,best=9;const seen=[false,false];
  for(let j=0;j<L.n*2+1;j++){const q=panels[j],i=base+j-L.n,d=i-m,ad=Math.abs(d),p=mod(i,2),f=ss(1-Math.min(ad,1)),U=q.material.uniforms,s=(L.i+(L.a-L.i)*f)*L.sc;
    q.position.set(d*sp,0,0);q.scale.setScalar(s);q.renderOrder=20-ad;U.uMap.value=rtP[p].texture;U.uSize.value=0;U.uStrength.value=0;
    U.uOpacity.value=L.phone?1:Math.max(.2,1-ad*.4);const on=Math.abs(q.position.x)-s*.28<L.half&&U.uOpacity.value>.01;q.visible=on;if(on)seen[p]=true;if(ad<best){best=ad;focus=q;q.userData={p,f,hand:ss(clamp((.5-ad)/.35,0,1))}}}
  const {p,hand}=focus.userData;if(p!==focusP&&best<.3&&Math.abs(u.tgt-u.cur)<1.5){focus_(p)}
  // scan window
  if(ptr.in){lens.uv.set((ptr.wx-focus.position.x)/(focus.scale.x*.5625)+.5,(ptr.wy-focus.position.y)/focus.scale.y+.5)}
  const inside=Math.abs(lens.uv.x-.5)<.5&&Math.abs(lens.uv.y-.5)<.5;
  if(intro&&Math.abs(u.tgt-u.cur)<.02)intro=false;
  lens.over=ptr.in&&inside&&!ptr.ui&&!intro&&ready&&view==='home'&&(ptr.mouse||ptr.hold);lens.v+=((lens.over?.085:0)-lens.v)*(1-Math.exp(-dt*9));if(lens.v<.001)lens.v=0;
  const size=lens.v*hand;focus.material.uniforms.uSize.value=size;focus.material.uniforms.uStrength.value=1;cursor(size*2*focus.scale.y*L.ppu);
  pulse.position.copy(focus.position);pulse.scale.copy(focus.scale);pulse.material.uniforms.uMap.value=rtP[p].texture;pulse.material.uniforms.uIntensity.value=still?0:hand;
  const v=still?0:Math.abs((before-u.cur)*sp*L.ppu/Math.max(dt,.001));speedFx(v,dt);const bt=Math.min(v*.06,300);fxs.bend+=(bt-fxs.bend)*(1-Math.exp(-(bt>fxs.bend?8:4)*dt));bend.value=fxs.bend;
  return{p,seen,size,moving:v>40}}
const focus_=p=>{if(p===focusP)return;focusP=p;sim.strapOn=!p;hud(true)};

/* ---------- the same cloth, full size, in your hands ---------- */
const FL=1.9,sA=new T.WebGLRenderTarget(256,256,{...plain,depthBuffer:true}),sB=new T.WebGLRenderTarget(256,256,plain),shCam=new T.OrthographicCamera(-FL,FL,FL,-FL,0,2);shCam.position.set(0,-.01,0);shCam.up.set(0,0,1);shCam.lookAt(0,1,0);
const mSh=fx(SH.shadeBlurF,{t:V(null),d:V2()});
const floor=new T.Mesh(new T.CircleGeometry(FL,64).rotateX(-Math.PI/2),new T.ShaderMaterial({vertexShader:SH.floorV,fragmentShader:SH.floorF,uniforms:{sa:V(sA.texture)},transparent:true,premultipliedAlpha:true,depthWrite:false}));floor.renderOrder=-1;floor.visible=false;world.add(floor);
const C={h:.73,y:-.4,p:.09,z:1,x:0,k:0},G={...C};let pSpin=!still,vel=0;
function playFrame(dt){
  uni.loose.value+=((sim.held?0:1)-uni.loose.value)*Math.min(1,dt*3);
  if(!sim.held){let a=0,b=0,c=0,n=0;for(let i=0;i<sim.ns*3;i+=12){a+=sim.x[i];b+=sim.x[i+1];c+=sim.x[i+2];n++}if(!sim.grab){G.x=a/n;G.k=c/n;G.h=clamp(b/n+.12,.36,.75)}}else if(G.x||G.k){G.x=G.k=0;G.h=.73}
  if(pSpin)G.y+=dt*.28;if(!P.size&&Math.abs(vel)>1e-4){G.y+=vel;vel*=Math.pow(.93,dt*60)}
  const k=1-Math.exp(-dt*9);for(const q in C)C[q]+=(G[q]-C[q])*k;
  cam.aspect=W/H;const tn=Math.tan(Math.PI/18),top=52,low=L.phone?164:112,d=Math.max(1.36/2/tn*H/(H-top-low),1.06/2/tn/cam.aspect)/C.z,cp=Math.cos(C.p);cam.setViewOffset(W,H,0,(low-top)/2,W,H);cam.position.set(C.x+Math.sin(C.y)*cp*d,C.h+Math.sin(C.p)*d,C.k+Math.cos(C.y)*cp*d);cam.lookAt(C.x,C.h,C.k);cam.updateMatrixWorld();
  R.setClearColor(0,1);R.setRenderTarget(sA);R.clear();R.render(shScene,shCam);for(const q of[1,2.6]){mSh.uniforms.t.value=sA.texture;mSh.uniforms.d.value.set(q/256,0);pass(mSh,sB);mSh.uniforms.t.value=sB.texture;mSh.uniforms.d.value.set(0,q/256);pass(mSh,sA)}
  dress(focusP);floor.visible=true;R.setClearColor(0,0);R.setRenderTarget(rtPlay);R.clear();R.render(world,cam);floor.visible=false;
  mGround.uniforms.uC.value.set(.5,.56);pass(mGround,rtScene);pass(mPlay,rtScene)}
function playState(){if(!sim)return;const h=sim.held;if(!h&&mode==='cloth'){pSpin=false;G.z=Math.min(G.z,1);G.p=Math.max(G.p,.24);snd.drop()}
  $('drop').textContent=h?'Drop':'Hang back up';$('man').setAttribute('aria-pressed',sim.body);$('man').disabled=!h;$('tip').textContent=h?(sim.body?'Grab the cloth and pull. Drag beside it to turn.':'Hung by the waist. Pull hard to tug them off.'):'Pick them up. Lift the waistband high to hang them.'}
const rehang=body=>{sim.body=body;sim.hang();G.p=.09;G.h=.73;playState()};
$('drop').onclick=()=>{if(!sim)return;if(sim.held)sim.drop();else{rehang(true);snd.woosh()}};
$('man').onclick=()=>{if(!sim||!sim.held)return;snd.click();if(sim.body){sim.body=false;playState()}else rehang(true)};

/* ---------- pointer ---------- */
const ptr={in:false,mouse:false,hold:false,ui:false,x:0,y:0,wx:0,wy:0},P=new Map();let pinch=0,holdT=0,hand=null;
const cur=$('cur');let curOpen=false;
const cursor=px=>{const o=px>14;if(o)cur.style.setProperty('--size',Math.round(px)+'px');if(o!==curOpen){curOpen=o;cur.classList.toggle('open',o);if(!o)cur.style.removeProperty('--size')}};
const track=e=>{const up=e.pointerType==='mouse'?0:90;ptr.mouse=e.pointerType==='mouse';ptr.x=e.clientX;ptr.y=e.clientY-up;ptr.wx=(ptr.x/W*2-1)*L.half;ptr.wy=(1-ptr.y/H*2)*HALF;ptr.in=true;ptr.ui=ptr.mouse&&e.target!==cv;if(ptr.mouse||ptr.hold)cur.style.transform=`translate3d(${ptr.x}px,${ptr.y}px,0)`};
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||ptr.hold)track(e)});document.addEventListener('pointerleave',()=>{ptr.in=false});
const ray=new T.Raycaster(),nd=new T.Vector2(),plane=new T.Plane(),hit=new T.Vector3();
const aim=e=>{nd.set(e.clientX/W*2-1,1-e.clientY/H*2);ray.setFromCamera(nd,cam)},over=e=>{if(!sim||sim.tween)return-1;aim(e);return sim.pick(ray.ray.origin,ray.ray.direction)};
cv.addEventListener('pointerdown',e=>{if(!ready||e.button>0)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}cv.classList.add('hold');cur.classList.add('down');
  if(pages[mode]){pages[mode].down(e);return}
  if(mode==='cloth'){if(!hand&&!P.size){const i=over(e);if(i>=0){hand=e.pointerId;pSpin=false;const x=sim.x;plane.setFromNormalAndCoplanarPoint(cam.getWorldDirection(hit).negate(),new T.Vector3(x[i*3],x[i*3+1],x[i*3+2]));ray.ray.intersectPlane(plane,hit);sim.take(i,[hit.x,hit.y,hit.z]);snd.click();return}}P.set(e.pointerId,[e.clientX,e.clientY]);vel=0;pinch=0;return}
  if(u.drag)return;u.drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:u.tgt,axis:null};u.moved=false;
  if(e.pointerType!=='mouse'){clearTimeout(holdT);holdT=setTimeout(()=>{if(u.drag&&!u.moved){ptr.hold=true;track(e)}},260)}});
cv.addEventListener('pointermove',e=>{if(!ready)return;if(pages[mode]){pages[mode].move(e);return}
  if(mode==='cloth'){if(e.pointerId===hand){aim(e);if(sim.grab&&ray.ray.intersectPlane(plane,hit)){const t=sim.grab.t;t[0]=clamp(hit.x,-1.1,1.1);t[1]=clamp(hit.y,.02,1.6);t[2]=clamp(hit.z,-1.1,1.1)}return}
    const o=P.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];P.set(e.pointerId,[e.clientX,e.clientY]);pSpin=false;
    if(P.size===1){const k=5.2/Math.min(W,900)/Math.sqrt(C.z);G.y-=dx*k;vel=-dx*k;G.p=clamp(G.p+dy*k*.6,-.05,1.1)}else{const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)G.z=clamp(G.z*d/pinch,.8,4.5);pinch=d}return}
  const g=u.drag;if(!g||g.id!==e.pointerId||ptr.hold)return;const t=e.pointerType!=='mouse';let o=e.clientX-g.x;const dy=e.clientY-g.y;
  if(t){if(!g.axis&&Math.max(Math.abs(o),Math.abs(dy))>8)g.axis=Math.abs(dy)>Math.abs(o)?'y':'x';if(g.axis==='y')o=dy;if(L.phone)o*=1.4}
  if(Math.abs(o)>5){u.moved=true;clearTimeout(holdT);snd.drag()}u.speed=o*.001;u.tgt=g.t+o*.005});
const lift=e=>{cv.classList.remove('hold');cur.classList.remove('down');clearTimeout(holdT);if(pages&&pages[mode]){pages[mode].up(e);return}
  if(e.pointerId===hand){hand=null;if(sim.grab){const i=sim.grab.i[0]*3,x=sim.x,X=sim.X;sim.grab=null;if(!sim.held&&X[i+1]>.95&&x[i+1]>.98)rehang(true)}return}P.delete(e.pointerId);pinch=0;
  const g=u.drag;if(!g||g.id!==e.pointerId)return;u.drag=null;const held=ptr.hold;ptr.hold=false;if(e.pointerType!=='mouse')ptr.in=false;
  const a=e.clientX/W,b=e.clientY/H;if(e.type==='pointerup'&&view==='home'&&!u.moved&&!held&&a>.35&&a<.65&&b>.2&&b<.8)go('shop/'+SLUG[focusP])};
cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();if(!ready)return;if(pages[mode]){pages[mode].wheel(e);return}if(mode==='cloth'){pSpin=false;G.z=clamp(G.z*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),.8,4.5);return}if(u.drag)return;
  const o=-(e.deltaX+e.deltaY)*(e.deltaMode===1?30:1)*.5;u.tgt+=o*.001;u.speed=o*75e-5;if(o)snd.drag()},{passive:false});
const step=d=>{u.tgt=Math.round(u.tgt)+d;u.boost=performance.now()+700;snd.drag()};
addEventListener('keydown',e=>{if(!ready||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return;if(e.key==='Escape'&&view!=='home'&&item<0){go(view==='cloth'?'playground':'home');return}
  if(pages[mode]){if(pages[mode].key(e,true))e.preventDefault();return}
  const d={ArrowLeft:1,ArrowRight:-1}[e.key];if(!d)return;e.preventDefault();if(mode==='cloth'){pSpin=false;G.y-=d*.25;return}const n=performance.now();if(n-u.keyT<200)return;u.keyT=n;step(d)});
cv.addEventListener('keydown',e=>{if(e.key==='Enter'&&view==='home'&&mode==='home'&&ready){e.stopPropagation();go('shop/'+SLUG[focusP])}});
addEventListener('keyup',e=>{if(pages&&pages[mode])pages[mode].key(e,false)});addEventListener('blur',()=>{if(pages&&pages[mode])pages[mode].blur()});

/* ---------- routes: #shop, #shop/strap-on, #playground, #playground/cloth ---------- */
const route=h=>{const[a,b]=h.split('/');return a==='shop'?['shop',SLUG.indexOf(b)]:a==='playground'?[b==='cloth'?'cloth':'playground',-1]:['home',-1]};
const go=(h,swapIt)=>{if(location.hash.slice(1)===h||(h==='home'&&!location.hash))show(h);else if(swapIt)location.replace('#'+h);else location.hash=h};
let busy=Promise.resolve();
const FOCUS={cloth:'drop'};
const LABEL={home:'Manifested strap pocket pants in grey heather, turning in 3D. Left and right arrow keys switch between strap on and strap off. Enter opens the product.',shop:'Shop wall. Arrow keys move the wall, Enter opens the product in the middle.',playground:'Wheel of photos of the pants. Left and right arrow keys turn it.',cloth:'The pants as live cloth. Drag them to pull, drag beside them to turn.'};
function show(h){const[p,i]=route(h);if(p===view&&i===item)return;const same=p===view;view=p;item=i;
  $('toshop').setAttribute('aria-current',p==='shop'?'page':'false');$('toplay').setAttribute('aria-current',p==='playground'||p==='cloth'?'page':'false');
  if(same){if(mode==='shop'&&p==='shop')pages.shop.route(i);return}
  document.body.dataset.page='';snd.woosh();busy=busy.then(()=>curtain(0,.7,inOut)).then(()=>{swap();return curtain(1,1.1,outQ)})}
let moved=false; // a page opened from its link keeps the browser's own focus
function swap(){const v=view;document.body.dataset.page=v;$('play').inert=v!=='cloth';$('modes').inert=v!=='playground'&&v!=='cloth';paintModes();cv.setAttribute('aria-label',LABEL[v]);if(v===mode)return;
  if(pages[mode])pages[mode].leave();if(mode==='cloth'){rtPlay.setSize(4,4);uni.loose.value=0;sim.grab=null;if(!sim.held||!sim.body){sim.body=true;sim.hang()}}
  mode=v;hand=null;P.clear();u.drag=null;fxs.edge=fxs.tier=fxs.bend=0;cursor(0);if(v!=='home')pages.snapAll();
  hud(true);if(v==='cloth'){Object.assign(G,{h:.73,y:-.35,p:.09,z:1,x:0,k:0});Object.assign(C,G);pSpin=!still;playState()}
  else if(v==='shop')pages.shop.enter(item);else if(v==='playground')pages.playground.enter();
  setSize();if(moved)($(FOCUS[v])||cv).focus({preventScroll:true});moved=true}
const paintModes=()=>{const k=view==='cloth'?2:gridOn?1:0;$('modes').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===k))};
let gridOn=false;$('modes').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.v;if(k==='cloth'){go('playground/cloth');return}gridOn=k==='grid';pages.playground.grid(gridOn?1:0);snd.click();if(view==='cloth')go('playground');paintModes()};
addEventListener('hashchange',()=>{if(ready)show(location.hash.slice(1)||'home')});
$('home').onclick=()=>go('home');$('toshop').onclick=()=>go('shop',view==='shop');$('toplay').onclick=()=>go('playground');$('hang').onclick=()=>go('playground');
$('tocontact').onclick=()=>{snd.click();$('contact').showModal()};$('cx').onclick=()=>$('contact').close();
$('logo').onclick=()=>{if(!ready)return;dithT=dithT?0:.85;if(dithT&&!still){wild=performance.now()+600;snd.woosh()}$('logo').setAttribute('aria-pressed',!!dithT)};

/* ---------- frame ---------- */
let last=0,acc=0,ms=6,tick=0,slow=0,rest=0;
function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000,dt=clamp(raw,.001,.05);last=t;if(!sim||ready&&document.querySelector('dialog.page[open]'))return;draw(dt,t/1000);
  // drop the resolution a notch if the phone can't keep up, never below 1
  if(ready&&raw<.25&&dpr>1&&!document.hidden){if(rest>0)rest-=raw;else{slow=raw>1/45?slow+raw:Math.max(0,slow-raw*.5);if(slow>1.5){slow=0;rest=1;if(quick)quick=false;else{dpr=Math.max(1,dpr-.25);setSize()}}}}}
function draw(dt,now){
  if(mode==='playground')acc=0;else acc=Math.min(acc+dt,.034);let k=0;while(acc>=1/60&&k<2){const t0=performance.now();sim.step(1/60);ms=ms*.95+(performance.now()-t0)*.05;acc-=1/60;k++}if(k)sim.push();if(ms>11&&sim.sub>5){sim.sub--;ms=8}
  tick++;dith+=(dithT-dith)*(1-Math.exp(-dt*5));if(dith<.004&&!dithT)dith=0;
  mGround.uniforms.uB.value.copy(gB).lerp(gA,dith/.85);let out=rtScene;
  if(mode==='cloth'){cursor(0);playFrame(dt)}else if(pages&&pages[mode]){cursor(0);out=pages[mode].frame(dt,now)}
  else{
    if(spin){yaw[0]+=dt*.42;yaw[1]+=dt*.42}
    const s=slide(dt);
    // the front slide is redrawn every frame, the other one less often
    if(s.moving){const q=tick&1;if(s.seen[q])shoot(q,rtP[q]);else if(s.seen[1-q])shoot(1-q,rtP[1-q])}else{shoot(s.p,rtP[s.p]);if(s.seen[1-s.p]&&tick%3===0)shoot(1-s.p,rtP[1-s.p])}
    if(s.size>.002)shoot(s.p,rtMesh,true);
    pulse.material.uniforms.uTime.value=now;mGround.uniforms.uC.value.set(.5,.53);
    pass(mGround,rtScene);R.render(slides,slideCam);
    const e=ss(clamp(fxs.edge,0,1));if(e>.001)out=edgeBlur(rtScene,{k:e,tier:fxs.tier,band:[0,0,.5,.5]});
    // take the photos for the other pages one at a time while the slider rests
    if(ready&&!intro&&pages&&!s.moving&&tick%3===1)pages.snap()}
  const gl=performance.now()<wild,F=mFinal.uniforms;F.uTime.value=now;F.uDither.value=dith;F.tDiffuse.value=out.texture;
  if(!gl){pass(mFinal,null);return}
  const to=out===rtScene?rtB:rtScene,g=mGlitch.uniforms,r=(a,b)=>a+Math.random()*(b-a);pass(mFinal,to);g.tDiffuse.value=to.texture;g.seed.value=Math.random();g.amount.value=Math.random()/30;g.angle.value=r(-Math.PI,Math.PI);g.seed_x.value=r(-1,1);g.seed_y.value=r(-1,1);g.distortion_x.value=Math.random();g.distortion_y.value=Math.random();pass(mGlitch,null)}

/* ---------- start ---------- */
const ctx={$,T,R,V,V2,fx,pass,clamp,mod,ss,lag,still,touch,snd,scramble,uni,world,dress,yaw,shoot,rtP,rtMesh,rtScene,rtB,fxs,speedFx,tier:tierOf,edgeBlur,mGround,mBlit,cv,go,focus:focus_,ITEMS:SLUG,get lines(){return lines},get W(){return W},get H(){return H},get quick(){return quick},get tick(){return tick},get page(){return mode},get focused(){return focusP}};
const snapView=()=>{$('toshop').setAttribute('aria-current',view==='shop'?'page':'false');swap()};
setSize();addEventListener('resize',setSize);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('load').classList.remove('gone');fail('The 3D view stopped. Reload the page.')});
get().then(async b=>{build(b);await Promise.all([...waits,document.fonts.load('150px DotGothic16').catch(()=>{})]);pages=PAGES(ctx);for(let i=0;i<40;i++)sim.step(1/60);sim.push();shoot(0,rtP[0]);shoot(1,rtP[1]);load.p=1;cSize();const f=location.hash.slice(1);requestAnimationFrame(t=>{last=t;frame(t)});
  await new Promise(r=>setTimeout(r,still?0:350));clearInterval(lj);load.done=true;$('loadt').textContent='['+NAME+']';$('loadn').textContent='100%';$('load').classList.add('gone');ready=true;hud(true);
  if(!still){intro=true;u.tgt=-4;if(!touch)u.speed=u.ls=1}
  if(route(f)[0]!=='home'){u.cur=u.tgt=0;u.speed=u.ls=0;intro=false;[view,item]=route(f);snapView();curtain(1,1.8,outQ)}else curtain(1,2,outQ);
}).catch(e=>{console.error(e);fail('The 3D file didn\'t load. Check the connection and reload.')});
window.__m={u,cam,yaw,ptr,fxs,lens,C,G,show,draw,get pages(){return pages},get item(){return item},get sim(){return sim},get mode(){return mode},get view(){return view},get ready(){return ready},get dpr(){return dpr},set spin(v){spin=v}}; // handy in the console
}}
