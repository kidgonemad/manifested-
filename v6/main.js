/* Manifested Studios v6. The pixelvault.fit site (code used with permission), rebuilt for manifested.
   Every piece starts as its real photo and turns into the live 3D model once that has loaded.
   This file holds what every page shares (renderer, photos, live 3D, curtain, routes), the home slider
   and the page where you pull a piece. Shop and Playground are in pages.js, the 3D is in live.js,
   names, prices and photos are in pieces.js. */
{
const $=id=>document.getElementById(id), T=THREE;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches, touch=matchMedia('(pointer:coarse)').matches;
const N=PIECES.length,idx=s=>PIECES.findIndex(p=>p.id===s),TILT=p=>p.id==='thorn-cuff'?.24:.05;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), mod=(a,n)=>((a%n)+n)%n, ss=x=>x*x*(3-2*x), lag=(k,dt)=>1-Math.pow(1-k,dt*60);

/* ---------- text effects ---------- */
const GLYPH='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*<>', pickOf=s=>s[Math.random()*s.length|0];
const jobs=new WeakMap();
// letters shuffle, then settle
const scramble=(el,text,{chars=text.replace(/\s/g,''),ms=50,steps=10,sweep=false}={})=>{clearInterval(jobs.get(el));if(still||!chars){el.textContent=text;return}let t=0;
  jobs.set(el,setInterval(()=>{if(t++>=steps){clearInterval(jobs.get(el));jobs.delete(el);el.textContent=text;return}
    el.textContent=[...text].map((c,i)=>/\s/.test(c)||(sweep&&i<=text.length*t/steps)?c:pickOf(chars)).join('')},ms))};
document.querySelectorAll('[data-s]').forEach(b=>{const t=b.textContent;b.setAttribute('aria-label',t.replace(/[[\]]/g,''));b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')scramble(b,t,{chars:GLYPH,ms:40,sweep:true})})});

// a bar of choices (.seg): the light pill slides to the chosen one, and a finger can slide it there
const seg=box=>{let set=false,d=null,skip=0;const all=()=>[...box.querySelectorAll('button')],put=(b=box.querySelector('[aria-pressed=true]'))=>{if(b&&!b.offsetWidth)return;box.classList.toggle('jump',!set);box.style.setProperty('--x',(b?b.offsetLeft:0)+'px');box.style.setProperty('--w',(b?b.offsetWidth:0)+'px');if(!set){void getComputedStyle(box,'::before').translate;box.classList.remove('jump');set=!!b}};
  new MutationObserver(()=>put()).observe(box,{subtree:true,childList:true,attributeFilter:['aria-pressed']});new ResizeObserver(()=>{set=false;put()}).observe(box);
  box.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b&&!e.button)d={id:e.pointerId,b,far:false}});
  addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const b=all().find(b=>{const r=b.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right});if(b&&b!==d.b){d.b=b;d.far=true;put(b)}});
  for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(!d||e.pointerId!==d.id)return;const{b,far}=d;d=null;if(!far)return;skip=performance.now()+60;if(n==='pointerup'&&b.getAttribute('aria-pressed')!=='true')b.click();else put()});
  box.addEventListener('click',e=>{if(e.isTrusted&&performance.now()<skip)e.stopPropagation()},true)};
document.querySelectorAll('.seg').forEach(seg);
// something new glides in
const glide=(el,x,y)=>{if(!still)el.animate([{opacity:0,translate:x+'px '+y+'px'},{opacity:1,translate:'0 0'}],{duration:500,easing:'cubic-bezier(.32,.72,0,1)'})};
document.addEventListener('touchstart',()=>{},{passive:true}); // iOS shows a pressed button only with this
// the ring around a button is for people on a keyboard
addEventListener('keydown',()=>document.body.classList.add('keys'),true);addEventListener('pointerdown',()=>document.body.classList.remove('keys'),true);

/* ---------- sound: made in the browser, off until asked for ---------- */
const snd=(()=>{let ac=null,out=null,hum=null,on=false,lastDrag=0;
  const tone=(f0,f1,d,g,type='square')=>{if(!on)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(out);o.start(t);o.stop(t+d)};
  const air=(d,g,f0,f1)=>{if(!on)return;const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=b;f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(f0,ac.currentTime);f.frequency.exponentialRampToValueAtTime(f1,ac.currentTime+d);a.gain.value=g;s.connect(f).connect(a).connect(out);s.start()};
  return{click:()=>tone(1500,700,.05,.05),drag:()=>{const n=performance.now();if(n-lastDrag<120)return;lastDrag=n;tone(260,180,.03,.03)},woosh:()=>air(.9,.35,300,1800),drop:()=>{air(.3,.5,500,90);tone(90,45,.28,.22,'sine')},step:k=>{air(.09,.34*k,900,240);tone(84,48,.12,.16*k,'sine')},
    toggle(){on=!on;try{if(on&&!ac){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.connect(ac.destination);hum=ac.createGain();hum.gain.value=0;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=220;for(const q of[55,55.4,82.6]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=q;o.connect(f);o.start()}f.connect(hum).connect(out)}
      if(ac){ac.resume();hum.gain.setTargetAtTime(on?.05:0,ac.currentTime,.3)}}catch(e){on=false}return on}}})();
$('sound').onclick=()=>{const on=snd.toggle();$('sound').setAttribute('aria-pressed',on);snd.click()};

/* ---------- readouts ---------- */
const TITLE=p=>p.name+(p.wash?' ‘'+p.wash+'’':''),CASH=p=>p.price?'$'+p.price.toFixed(2):'Not on sale yet',THEM=p=>p.many?'them':'it';
const pad=n=>String(n).padStart(2,'0');
const client=(()=>{const u=navigator.userAgent;return/Firefox|FxiOS/.test(u)?'FIREFOX':/Edg/.test(u)?'EDGE':/Chrome|CriOS/.test(u)?'CHROME':/Safari/.test(u)||/iPhone|iPad/.test(u)?'SAFARI':'BROWSER'})();
let focusP=0,mode='home',live=null;
const hudText=()=>{const d=new Date(),n=x=>x.toLocaleString('en-US'),p=PIECES[focusP],on=live&&live.sets[p.w],c=on?live.count(p.w):null,g=live&&live.prog[p.w]||0;return{
  top:`* MANIFESTED STUDIOS / ${TITLE(p).toUpperCase()}\n  ${p.line.toUpperCase()}\n  ${touch?'HOLD':'MOVE OVER'} ${THEM(p).toUpperCase()} TO SEE THE ${on?p.id==='thorn-cuff'?'SHAPE':'THREADS':'NEGATIVE'}`,
  shop:`* SHOP / ${N} PIECES\n  DRAG THE WALL · ${touch?'TAP':'CLICK'} A PIECE TO OPEN IT`,
  hl:`STATUS\n------------\n\nDATE     : [${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}]\nTIME     : [${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}]\nVIEW     : (${on?'LIVE 3D':g>0?'LOADING 3D '+Math.round(g*100)+'%':'PHOTO'})\n\nDISPLAY  : (${innerWidth}X${innerHeight}PX)\nCLIENT   : (${client})\nPIECE    : (${focusP+1}/${N})`,
  hr:`PIECE\n------------\n\nPRICE    : (${CASH(p).toUpperCase()})\nSIZES    : (${p.sizes.join(' ').toUpperCase()})\nSTOCK    : (${p.sold?'SOLD OUT':p.price?'ON SALE':'NOT YET'})\n\nVERTICES : [${c?n(c[0]):'-'}]\nPHYSICS  : [${c?c[2]?n(c[2])+' POINTS':'SOLID':'-'}]`}};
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
const pieceRT=()=>new T.WebGLRenderTarget(4,4,{samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
const rtP=pieceRT(),rtMesh=pieceRT(),rtPlay=new T.WebGLRenderTarget(4,4,{...plain,samples:4,depthBuffer:true});
const V2=(x=1,y=1)=>({value:new T.Vector2(x,y)}),V=v=>({value:v});
const fsScene=new T.Scene(),fsCam=new T.OrthographicCamera(-1,1,1,-1,0,1),fsQuad=new T.Mesh(new T.PlaneGeometry(2,2),null);fsQuad.frustumCulled=false;fsScene.add(fsQuad);
const fx=(f,uniforms,o={})=>new T.ShaderMaterial({vertexShader:SH.quad,fragmentShader:f,uniforms,depthTest:false,depthWrite:false,...o});
const pass=(m,to)=>{fsQuad.material=m;R.setRenderTarget(to);R.render(fsScene,fsCam)};
const mGround=fx(SH.skyF,{uFlat:V(0)});

const mCopy=fx(SH.copyF,{tDiffuse:V(null),uTexel:V2()}),mBlur=fx(SH.blurF,{tDiffuse:V(null),uRes:V2(),uDir:V2(1,0),uMax:V(0),uK:V(0),uBand:{value:new T.Vector4()},uCurve:V(.5)}),mMix=fx(SH.mixF,{tDiffuse:V(null),tBlur:V(q1.texture),uRes:V2(),uMax:V(0),uK:V(0),uChroma:V(0),uBand:{value:new T.Vector4()},uCurve:V(.5)});
const mFinal=fx(SH.finalF,{tDiffuse:V(null),uRes:V2(),uTime:V(0),uDither:V(0),uCell:V(4)});
const noise=new Float32Array(64*64*4).map(Math.random),noiseT=new T.DataTexture(noise,64,64,T.RGBAFormat,T.FloatType);noiseT.needsUpdate=true;
const mGlitch=fx(SH.glitchF,{tDiffuse:V(rtB.texture),tDisp:V(noiseT),amount:V(0),angle:V(0),seed:V(0),seed_x:V(0),seed_y:V(0),distortion_x:V(0),distortion_y:V(0)});
const mPlay=fx('uniform sampler2D uMap;varying vec2 vUv;void main(){gl_FragColor=texture2D(uMap,vUv);}',{uMap:V(rtPlay.texture)},{transparent:true,premultipliedAlpha:true});
// blur and colour split towards the screen edges; returns the target that holds the result
const tierMix=(A,t,log)=>{const i=Math.min(t|0,2),f=t-i;return log?A[i]*Math.pow(A[i+1]/A[i],f):A[i]+(A[i+1]-A[i])*f};
const edgeBlur=(src,{k,tier=0,max=tierMix([32,64,128,256],tier,true),chroma=tierMix([9,18,27,36],tier),curve=.5,band})=>{const to=src===rtScene?rtB:rtScene,b=mBlur.uniforms,m=mMix.uniforms;b.uBand.value.fromArray(band);m.uBand.value.fromArray(band);b.uCurve.value=m.uCurve.value=curve;
  mCopy.uniforms.tDiffuse.value=src.texture;pass(mCopy,q1);b.uMax.value=max*dpr/4;b.uK.value=k;b.tDiffuse.value=q1.texture;b.uDir.value.set(1,0);pass(mBlur,q2);b.tDiffuse.value=q2.texture;b.uDir.value.set(0,1);pass(mBlur,q1);
  m.tDiffuse.value=src.texture;m.uMax.value=max*dpr;m.uK.value=k;m.uChroma.value=chroma*dpr;pass(mMix,to);return to};

/* ---------- curtain between pages ---------- */
const cu={uTime:V(0),uProgress:V(0),uRes:V2(),uBody:V(new T.Color('#c7c7c9')),uEdge:V(new T.Color('#272727'))};let cR=null,cRaf=0;
const cScene=new T.Scene(),cQuad=new T.Mesh(new T.PlaneGeometry(2,2),fx(SH.curtainF,cu,{blending:T.NoBlending}));cQuad.frustumCulled=false;cScene.add(cQuad);
try{cR=new T.WebGLRenderer({canvas:$('curtain'),alpha:true,antialias:false});cR.toneMapping=T.NoToneMapping;cR.outputColorSpace=T.LinearSRGBColorSpace;cR.setClearColor(0,0)}catch(e){}
const cSize=()=>{if(!cR)return;cR.setPixelRatio(1);cR.setSize(innerWidth,innerHeight,false);cu.uRes.value.set(innerWidth,innerHeight);if(cu.uProgress.value<1)cR.render(cScene,fsCam)};
const curtain=(to,sec,ease)=>new Promise(done=>{if(!cR||still){cu.uProgress.value=to;if(cR){cR.clear();if(to<1)cR.render(cScene,fsCam)}done();return}
  cancelAnimationFrame(cRaf);const from=cu.uProgress.value,t0=performance.now();
  const f=()=>{const t=(performance.now()-t0)/1000,k=clamp(t/sec,0,1);cu.uTime.value=performance.now()/1000;cu.uProgress.value=from+(to-from)*ease(k);cR.render(cScene,fsCam);if(k<1)cRaf=requestAnimationFrame(f);else{if(to>=1)cR.clear();done()}};f()});
const inOut=k=>k<.5?(1-Math.sqrt(1-4*k*k))/2:(Math.sqrt(1-Math.pow(-2*k+2,2))+1)/2,outQ=k=>1-(1-k)*(1-k);

/* ---------- photos ---------- */
const blank=new T.DataTexture(new Uint8Array(4),1,1);blank.needsUpdate=true;
const texL=new T.TextureLoader(),pics={};
const pic=f=>pics[f]||(pics[f]=(()=>{const o={t:blank,ok:false};o.p=new Promise(r=>texL.load('p/'+f+'.webp',t=>{t.colorSpace=T.NoColorSpace;t.premultiplyAlpha=true;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());o.t=t;o.ok=true;r(true)},undefined,()=>r(false)));return o})());
// where the front photo sits in a picture that is .5625 wide and 1 high
const FIT=PIECES.map(p=>{const[,w,h]=p.ph[0],a=w/h,H=Math.min(.7,.53/a);return{h:H,w:H*a,v:new T.Vector4(.5-H*a/1.125,.5-H/2,H*a/.5625,H)}});
const pieceU=()=>({uMap:V(blank),uLive:V(rtP.texture),uMesh:V(rtMesh.texture),uFit:{value:new T.Vector4(0,0,1,1)},uMix:V(0),uNeg:V(1)});
const wear=(U,p)=>{U.uMap.value=pic(PIECES[p].ph[0][0]).t;U.uFit.value.copy(FIT[p].v);const on=PIECES[p].w===lv.w;U.uMix.value=on?ss(lv.mix):0;U.uNeg.value=on&&lv.mix>.9?0:1};

/* ---------- the live 3D that takes over from a photo ---------- */
const lv={w:null,mix:0,yaw:0,ask:null,since:0};
live=LIVE(R,cv,still,()=>!u.drag&&!(pages&&pages.busy())&&fxs.edge<.1,{ready:()=>{hud(true);if(pages)pages.shop.say()},state:()=>playState(),step:k=>snd.step(k)});
const shotOf=(p,yaw,up,mesh)=>{const q=PIECES[p],b=live.box(q.w),h=q.id==='thorn-cuff'?FIT[p].w*.88*(b[3]-b[2])/(b[1]-b[0]):FIT[p].h;live.shot(q.w,mesh?rtMesh:rtP,{y:yaw,p:up,h,mesh})};
// p is the piece in front, on: it is standing still and may come alive
function liven(p,dt,on,{yaw=0,up=TILT(PIECES[p]),mesh=false}={}){const w=PIECES[p].w,now=performance.now();
  if(on){if(lv.ask!==w){lv.ask=w;lv.since=now}else if(!live.sets[w]&&now-lv.since>450)live.want(w)}else lv.ask=null;
  if(lv.w!==w){lv.mix-=dt*7;if(lv.mix<=0||!live.sets[lv.w]){lv.w=w;lv.mix=0;lv.yaw=0}else return}
  const good=on&&live.sets[w];lv.mix=clamp(lv.mix+(good?dt*(still?60:1.7):-dt*7),0,1);if(!live.sets[w])lv.mix=0;if(!lv.mix){lv.yaw=0;return}
  live.touch(w);live.breathe(w,dt);shotOf(p,yaw+lv.yaw,up,false);if(mesh)shotOf(p,yaw+lv.yaw,up,true)}

/* ---------- slider state (numbers from the original) ---------- */
const u={cur:0,tgt:0,speed:0,ls:0,drag:null,moved:false,keyT:0,boost:0},fxs={edge:0,tier:0,bend:0},lens={v:0,over:false,uv:new T.Vector2(.5,.5)};
let L={},panels=[],view='home',item=-1,pages=null,quick=!touch,spin=!still,dith=0,dithT=0,wild=0,ready=false,intro=false;
const slideCam=new T.PerspectiveCamera(45,1,.01,100);slideCam.position.z=10;const HALF=10*Math.tan(Math.PI/8);
const slides=new T.Scene(),planeG=new T.PlaneGeometry(.5625,1,32,32),bend=V(0);
const slideMat=()=>new T.ShaderMaterial({vertexShader:SH.slideV,fragmentShader:SH.slideF,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,uniforms:{...pieceU(),uBend:bend,uMouse:V(lens.uv),uSize:V(0),uStrength:V(0),uAspect:V(.5625),uOpacity:V(1)}});
const pulse=new T.Mesh(planeG,new T.ShaderMaterial({vertexShader:SH.slideV,fragmentShader:SH.pulseF,transparent:true,premultipliedAlpha:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,uniforms:{...pieceU(),uBend:bend,uTime:V(0),uIntensity:V(1)}}));pulse.renderOrder=50;pulse.frustumCulled=false;slides.add(pulse);
const measure=()=>{const w=innerWidth;L=w<=480?{sp:3.6,sc:5.8,a:1.2,i:.65}:w<=768?{sp:3.6,sc:5.8,a:1.15,i:.7}:w<=1024?{sp:2.9,sc:6,a:1.2,i:.75}:{sp:4,sc:6.6,a:1.22,i:.75};L.phone=w<=768;L.half=HALF*W/H;L.ppu=H/(2*HALF);
  L.n=Math.ceil((L.half+.5625*L.i*L.sc/2)/L.sp)+1;while(panels.length<L.n*2+1){const m=new T.Mesh(planeG,slideMat());m.frustumCulled=false;slides.add(m);panels.push(m)}panels.forEach((m,i)=>m.visible=i<L.n*2+1)};
const setSize=()=>{W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;R.setPixelRatio(dpr);R.setSize(W,H,false);const w=Math.round(W*dpr),h=Math.round(H*dpr);
  rtScene.setSize(w,h);rtB.setSize(w,h);q1.setSize(Math.ceil(w/4),Math.ceil(h/4));q2.setSize(Math.ceil(w/4),Math.ceil(h/4));for(const m of[mMix,mFinal])m.uniforms.uRes.value.set(w,h);mBlur.uniforms.uRes.value.set(q1.width,q1.height);mCopy.uniforms.uTexel.value.set(1/w,1/h);mFinal.uniforms.uCell.value=Math.max(2,Math.round(2*dpr));
  slideCam.aspect=W/H;slideCam.updateProjectionMatrix();measure();const page=pages&&pages[mode];if(page)page.size();fitLive();if(mode==='cloth'){rtPlay.setSize(w,h);roomy()}cSize()};
// the live picture is drawn at the size it is shown
const fitLive=()=>{const ph=Math.min(2200,Math.round((mode==='shop'?pages.shop.picture():L.sc*L.a*L.ppu)*dpr)),pw=Math.round(ph*.5625);for(const r of[rtP,rtMesh])if(r.height!==ph)r.setSize(pw,ph)};

// edge effects follow the speed in pixels per second, on every page
const tierOf=v=>v<=20?0:v<1000?(v-20)/980:v<3000?1+(v-1000)/2000:v<6000?2+(v-3000)/3000:3;
const speedFx=(v,dt)=>{const to=(a,b)=>{const n=a+(b-a)*(1-Math.exp(-(b>a?10:2.5)*dt));return Math.abs(b-n)<.001?b:n};fxs.edge=to(fxs.edge,v>20?1:0);fxs.tier=to(fxs.tier,tierOf(v))};
function slide(dt){
  // same feel as the original: speed decays, target snaps to a slide, position eases after it
  const before=u.cur;u.speed=clamp(u.speed*Math.pow(.95,120*dt),-1,1);if(Math.abs(u.speed)<.001)u.speed=0;u.ls=touch?0:u.ls+(Math.abs(u.speed)-u.ls)*lag(.1,dt);
  const r=Math.round(u.tgt);u.tgt+=(r-u.tgt)*lag(.1,dt);u.cur+=(u.tgt-u.cur)*lag(performance.now()<u.boost?.08:touch?.12:.04,dt);if(!u.drag&&Math.abs(u.tgt-r)<1e-4&&Math.abs(u.cur-r)<1e-4)u.tgt=u.cur=r;
  const m=-u.cur,base=Math.floor(m),sp=L.sp*(1+u.ls);let focus=null,best=9;
  for(let j=0;j<L.n*2+1;j++){const q=panels[j],i=base+j-L.n,d=i-m,ad=Math.abs(d),p=mod(i,N),f=ss(1-Math.min(ad,1)),U=q.material.uniforms,s=(L.i+(L.a-L.i)*f)*L.sc;
    q.position.set(d*sp,0,0);q.scale.setScalar(s);q.renderOrder=20-ad;wear(U,p);U.uSize.value=0;U.uStrength.value=0;
    U.uOpacity.value=L.phone?1:Math.max(.2,1-ad*.4);const on=Math.abs(q.position.x)-s*.28<L.half&&U.uOpacity.value>.01;q.visible=on;if(ad<best){best=ad;focus=q;q.userData={p,f,hand:ss(clamp((.5-ad)/.35,0,1))}}}
  const {p,hand}=focus.userData;if(p!==focusP&&best<.3&&Math.abs(u.tgt-u.cur)<1.5){focus_(p)}
  // scan window
  if(ptr.in){lens.uv.set((ptr.wx-focus.position.x)/(focus.scale.x*.5625)+.5,(ptr.wy-focus.position.y)/focus.scale.y+.5)}
  const inside=Math.abs(lens.uv.x-.5)<.5&&Math.abs(lens.uv.y-.5)<.5;
  if(intro&&Math.abs(u.tgt-u.cur)<.02)intro=false;
  lens.over=ptr.in&&inside&&!ptr.ui&&!intro&&ready&&view==='home'&&(ptr.mouse||ptr.hold);lens.v+=((lens.over?.085:0)-lens.v)*(1-Math.exp(-dt*9));if(lens.v<.001)lens.v=0;
  const size=lens.v*hand;focus.material.uniforms.uSize.value=size;focus.material.uniforms.uStrength.value=1;cursor(size*2*focus.scale.y*L.ppu);
  pulse.position.copy(focus.position);pulse.scale.copy(focus.scale);wear(pulse.material.uniforms,p);pulse.material.uniforms.uIntensity.value=still?0:hand;
  const v=still?0:Math.abs((before-u.cur)*sp*L.ppu/Math.max(dt,.001));speedFx(v,dt);const bt=Math.min(v*.06,300);fxs.bend+=(bt-fxs.bend)*(1-Math.exp(-(bt>fxs.bend?8:4)*dt));bend.value=fxs.bend;
  return{p,size,moving:v>40}}
const focus_=p=>{if(p===focusP)return;focusP=p;hud(true)};

/* ---------- one piece, full size, in your hands ---------- */
let clothP=0,from='playground';const stage={z:1,wk:1,room:1,oy:0,ox:0};
const mPhoto=fx(SH.photoF,{uMap:V(blank),uFit:{value:new T.Vector4(0,0,1,1)}},{transparent:true,premultipliedAlpha:true});
// keep the piece clear of the header and of the buttons
const roomy=()=>{const d=$('dock').getBoundingClientRect(),side=H<=520,top=$('name').getBoundingClientRect().bottom+2,low=side?16:H-d.top+8,wide=side?W-d.width-32:W,hd=1.36*1.08,wd=1.02*H/wide;stage.room=Math.max(hd,1.02*H/W)/Math.max(hd*H/Math.max(H-top-low,120),wd);stage.oy=(low-top)/2/H;stage.ox=(wide-W)/2/W;stage.fh=(H-top-low)/H;stage.fw=wide/W;
  const[f,w,h]=PIECES[clothP].ph[0],k=Math.min((H-top-low)*.9/h,wide*.8/w);mPhoto.uniforms.uMap.value=pic(f).t;mPhoto.uniforms.uFit.value.set((wide-w*k)/2/W,(low+(H-top-low-h*k)/2)/H,w*k/W,h*k/H)};
const take=p=>{clothP=p;focus_(p);const q=PIECES[p],P0=[.5,-.35,TILT(q),.98];Object.assign(stage,{z:q.z,wk:q.wk});live.hold(q.w,Object.assign(stage,{pose:()=>({P:P0,oy:stage.oy,ox:stage.ox})}));live.want(q.w);if($('pname').textContent!==TITLE(q)){$('pname').textContent=TITLE(q);glide($('pname'),way*16,0)}way=0;tipFor='';playState();roomy()};
let tipT=0;
function playFrame(dt){pass(mGround,rtScene);if(live.tick(dt,rtPlay,W,H))pass(mPlay,rtScene);else{pass(mPhoto,rtScene);if(performance.now()-tipT>200){tipT=performance.now();const w=PIECES[clothP].w;$('tip').className='';$('tip').textContent=(live.lost[w]||0)>0&&!live.prog[w]?'The 3D file didn\'t load. Check the connection and reload.':`Loading 3D ${Math.round((live.prog[w]||0)*100)}%`}}}
// switches for the piece itself: [name, on, what it does]. One bar for how it is shown: empty on its rail, filled out, or worn on the concrete
let actsH='',tipFor='',tipOff=0;
function playState(){if(mode!=='cloth'&&view!=='cloth')return;const s=live.sim,q=PIECES[clothP],box=$('acts'),bar=$('worn'),who=$('who');if(!s){who.className='seg off';if(actsH){actsH='';box.replaceChildren();bar.replaceChildren()}return}
  const A=[],b=(t,on,f,v)=>A.push([t,on,f,v]);
  if(s.hw)b('Hood up',!(s.hoodTo>.5||s.again),'hood');if(s.p.zip)b('Zipped',s.zipTo<=.5,'zip');if(s.off)b('Strapped',s.stuck(),'velcro');
  if(s.roll){b('Left sleeve up',s.rollTo[0]>.72,'sleeve',0);b('Right sleeve up',s.rollTo[1]>.72,'sleeve',1)}if(q.id.startsWith('strap-pocket'))b('Belt on',live.strapOn,'strap');if(s.fl)b('Pockets open',s.flTo.every(v=>v>.5),'pockets');
  const B=s.p.rigid?[['Hanging',1],['Concrete',2]]:[['Hanging',0],['Filled out',1],['Concrete',2]],key=q.id+A.map(a=>a[0]),btn=(t,f)=>{const e=document.createElement('button');e.type='button';e.textContent=t;e.onclick=()=>{snd.click();f();playState()};return e};
  who.hidden=!!s.p.rigid;who.className=live.worn?'seg':'seg off';[...who.children].forEach(b=>{b.setAttribute('aria-pressed',b.dataset.who===live.who);b.disabled=!live.worn});   // empty on the rail there is nobody to change
  if(key!==actsH){actsH=key;box.replaceChildren(...A.map(([t,,f,v])=>{const e=btn(t,()=>live.act[f](v));e.dataset.act=f;e.setAttribute('role','switch');e.append(document.createElement('i'));return e}));glide(box,0,8);
    bar.replaceChildren(...B.map(([t,v])=>{const e=btn(t,()=>live.act.wear(v));e.dataset.worn=v;return e}));if(mode==='cloth')roomy()}
  A.forEach((a,i)=>box.children[i].setAttribute('aria-checked',!!a[1]));B.forEach((a,i)=>bar.children[i].setAttribute('aria-pressed',a[1]===live.worn));
  const tip=live.worn===2?s.p.rigid?'Lift it and let it fall. Drag beside to turn.':'Drag to turn. Pull the cloth.':s.p.rigid?'Drag it to swing it.':s.p.zip?'Drag the zip, a strap or the cloth.':s.roll?'Drag a cuff up, or pull the cloth.':s.fl?'Tap a pocket to open it, or pull the cloth.':'Pull the cloth. Drag beside to turn.';
  if(tip!==tipFor){tipFor=tip;const e=$('tip');e.textContent=tip;e.className='';clearTimeout(tipOff);tipOff=setTimeout(()=>e.className='off',7000)}}
// who wears it: kept from piece to piece, always the woman after a reload
$('who').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.who===live.who)return;snd.click();live.act.who(b.dataset.who);playState()};
const nextPiece=d=>{go('cloth-'+PIECES[mod(clothP+d,N)].id,true);way=d};let way=0;$('pprev').onclick=()=>nextPiece(-1);$('pnext').onclick=()=>nextPiece(1);

/* ---------- pointer ---------- */
const ptr={in:false,mouse:false,hold:false,ui:false,x:0,y:0,wx:0,wy:0};let holdT=0;
const cur=$('cur');let curOpen=false;
const cursor=px=>{const o=px>14;if(o)cur.style.setProperty('--size',Math.round(px)+'px');if(o!==curOpen){curOpen=o;cur.classList.toggle('open',o);if(!o)cur.style.removeProperty('--size')}};
const track=e=>{const up=e.pointerType==='mouse'?0:90;ptr.mouse=e.pointerType==='mouse';ptr.x=e.clientX;ptr.y=e.clientY-up;ptr.wx=(ptr.x/W*2-1)*L.half;ptr.wy=(1-ptr.y/H*2)*HALF;ptr.in=true;ptr.ui=ptr.mouse&&e.target!==cv;if(ptr.mouse||ptr.hold)cur.style.transform=`translate3d(${ptr.x}px,${ptr.y}px,0)`};
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||ptr.hold)track(e)});document.addEventListener('pointerleave',()=>{ptr.in=false});
cv.addEventListener('pointerdown',e=>{if(!ready||e.button>0)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}cv.classList.add('hold');cur.classList.add('down');
  if(pages[mode]){pages[mode].down(e);return}
  if(mode==='cloth')return; // live.js has its own hands
  if(u.drag)return;u.drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:u.tgt,axis:null};u.moved=false;
  if(e.pointerType!=='mouse'){clearTimeout(holdT);holdT=setTimeout(()=>{if(u.drag&&!u.moved){ptr.hold=true;track(e)}},260)}});
cv.addEventListener('pointermove',e=>{if(!ready)return;if(pages[mode]){pages[mode].move(e);return}if(mode==='cloth')return;
  const g=u.drag;if(!g||g.id!==e.pointerId||ptr.hold)return;const t=e.pointerType!=='mouse';let o=e.clientX-g.x;const dy=e.clientY-g.y;
  if(t){if(!g.axis&&Math.max(Math.abs(o),Math.abs(dy))>8)g.axis=Math.abs(dy)>Math.abs(o)?'y':'x';if(g.axis==='y')o=dy;if(L.phone)o*=1.4}
  if(Math.abs(o)>5){u.moved=true;clearTimeout(holdT);snd.drag()}u.speed=o*.001;u.tgt=g.t+o*.005});
const lift=e=>{cv.classList.remove('hold');cur.classList.remove('down');clearTimeout(holdT);if(pages&&pages[mode]){pages[mode].up(e);return}
  const g=u.drag;if(!g||g.id!==e.pointerId)return;u.drag=null;const held=ptr.hold;ptr.hold=false;if(e.pointerType!=='mouse')ptr.in=false;
  const a=e.clientX/W,b=e.clientY/H;if(e.type==='pointerup'&&view==='home'&&!u.moved&&!held&&a>.35&&a<.65&&b>.2&&b<.8)go('shop-'+PIECES[focusP].id)};
cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();if(!ready)return;if(pages[mode]){pages[mode].wheel(e);return}if(mode==='cloth')return;if(u.drag)return;
  const o=-(e.deltaX+e.deltaY)*(e.deltaMode===1?30:1)*.5;u.tgt+=o*.001;u.speed=o*75e-5;if(o)snd.drag()},{passive:false});
const step=d=>{u.tgt=Math.round(u.tgt)+d;u.boost=performance.now()+700;snd.drag()};
addEventListener('keydown',e=>{if(!ready||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return;if(e.key==='Escape'&&view==='cloth'){go(from);return}if(e.key==='Escape'&&view!=='home'&&item<0){go('home');return}
  if(pages[mode]){if(pages[mode].key(e,true))e.preventDefault();return}
  const d={ArrowLeft:1,ArrowRight:-1}[e.key];if(!d)return;e.preventDefault();if(mode==='cloth'){if(e.target!==cv)live.act.turn(-d*.25);return}const n=performance.now();if(n-u.keyT<200)return;u.keyT=n;step(d)});
cv.addEventListener('keydown',e=>{if(e.key==='Enter'&&view==='home'&&mode==='home'&&ready){e.stopPropagation();go('shop-'+PIECES[focusP].id)}});
addEventListener('keyup',e=>{if(pages&&pages[mode])pages[mode].key(e,false)});addEventListener('blur',()=>{if(pages&&pages[mode])pages[mode].blur()});

/* ---------- routes: #shop, #shop-<piece>, #playground, #cloth-<piece> ---------- */
const route=h=>h.startsWith('shop')?['shop',idx(h.slice(5))]:h==='playground'?[h,-1]:h.startsWith('cloth')?['cloth',idx(h.slice(6))]:['home',-1];
const go=(h,swapIt)=>{if(location.hash.slice(1)===h||(h==='home'&&!location.hash))show(h);else if(swapIt)location.replace('#'+h);else location.hash=h};
let busy=Promise.resolve();
const LABEL={home:'Manifested Studios: slider of every piece. Left and right arrow keys move between them. Enter opens the piece in front.',shop:'Shop wall. Arrow keys move the wall, Enter opens the piece in the middle.',playground:'Wheel of product photos. Left and right arrow keys turn it.',cloth:'The piece in live 3D. Drag it to pull it, drag beside it to turn. Arrow keys turn it too.'};
function show(h){const[p,i]=route(h);if(p===view&&i===item)return;const same=p===view;if(p==='cloth'&&!same)from=view==='shop'&&item>=0?'shop-'+PIECES[item].id:view==='home'?'home':'playground';view=p;item=i;
  paintModes();
  if(same){if(mode==='shop'&&p==='shop')pages.shop.route(i);else if(mode==='cloth'&&p==='cloth'&&i>=0){snd.woosh();take(i)}return}
  document.body.dataset.page='';snd.woosh();busy=busy.then(()=>curtain(0,.7,inOut)).then(()=>{swap();return curtain(1,1.1,outQ)})}
let moved=false; // a page opened from its link keeps the browser's own focus
function swap(){const v=view;document.body.dataset.page=v;$('play').inert=v!=='cloth';$('modes').inert=v!=='playground'&&v!=='cloth';paintModes();cv.setAttribute('aria-label',LABEL[v]);if(v===mode)return;write();
  if(pages[mode])pages[mode].leave();if(mode==='cloth'){rtPlay.setSize(4,4);live.let_();actsH=tipFor='';$('acts').replaceChildren();$('worn').replaceChildren()}
  mode=v;u.drag=null;lv.mix=0;lv.w=null;fxs.edge=fxs.tier=fxs.bend=0;cursor(0);
  hud(true);if(v==='cloth')take(item>=0?item:focusP);
  else if(v==='shop')pages.shop.enter(item);else if(v==='playground')pages.playground.enter();else u.cur=u.tgt=Math.round(u.cur)+mod(-focusP-Math.round(u.cur),N);
  dpr=maxDpr;cut=null;sharp=false;slow=0;setSize();if(moved)cv.focus({preventScroll:true});moved=true}
// a new page: the small logo writes itself again, facing you, then goes on turning
const write=()=>{const m=$('mark');m.classList.remove('write');m.style.animation='none';void m.offsetWidth;m.style.animation='';m.classList.add('write')};
// where you are: the dot in the header, the pill in the playground bar
const paintModes=()=>{for(const[b,on]of[['toshop',view==='shop'],['toplay',view==='playground'||view==='cloth']])$(b).setAttribute('aria-current',on?'page':'false');const k=view==='cloth'?2:gridOn?1:0;$('modes').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===k))};
let gridOn=false;$('modes').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.v;if(k==='cloth'){go('cloth');return}gridOn=k==='grid';pages.playground.grid(gridOn?1:0);snd.click();if(view==='cloth')go('playground');paintModes()};
addEventListener('hashchange',()=>{if(ready)show(location.hash.slice(1)||'home')});
$('home').onclick=()=>go('home');$('toshop').onclick=()=>go('shop',view==='shop');$('toplay').onclick=()=>go('playground');$('hang').onclick=()=>go(from);
$('tocontact').onclick=()=>{snd.click();$('contact').showModal()};$('cx').onclick=()=>$('contact').close();
$('logo').onclick=()=>{if(!ready)return;dithT=dithT?0:.85;if(dithT&&!still){wild=performance.now()+600;snd.woosh()}$('logo').setAttribute('aria-pressed',!!dithT)};

/* ---------- frame ---------- */
let last=0,tick=0,slow=0,rest=0,mean=.016,cut=null,sharp=false;
function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000,dt=clamp(raw,.001,.05);last=t;if(!pages||ready&&document.querySelector('dialog.page[open]'))return;
  // when the phone can't keep up, try fewer pixels. If that doesn't help, the wait is somewhere else (a phone saving battery never draws more than 30 a second): back to sharp
  if(ready&&raw<.25&&!document.hidden&&!sharp){mean+=(raw-mean)*.06;if(rest>0)rest-=raw;else if(cut){if(mean>cut*.85)dpr=maxDpr;sharp=true;cut=null;setSize()}else{slow=raw>1/45?slow+raw:Math.max(0,slow-raw*.5);if(slow>1.5){slow=0;rest=1.6;if(quick)quick=false;else if(maxDpr>1.5){cut=mean;dpr=1.5;setSize()}else sharp=true}}}
  draw(dt,t/1000)}   // last: a new size empties the canvas, drawing before it would show one empty frame
function draw(dt,now){
  tick++;dith+=(dithT-dith)*(1-Math.exp(-dt*5));if(dith<.004&&!dithT)dith=0;
  mGround.uniforms.uFlat.value=dith/.85;let out=rtScene;
  if(mode==='cloth'){cursor(0);playFrame(dt)}else if(pages&&pages[mode]){cursor(0);out=pages[mode].frame(dt,now)}
  else{
    const s=slide(dt);liven(s.p,dt,!s.moving&&!intro&&ready,{mesh:s.size>.002});if(spin&&lv.mix===1)lv.yaw+=dt*.42;
    pulse.material.uniforms.uTime.value=now;
    pass(mGround,rtScene);R.render(slides,slideCam);
    const e=ss(clamp(fxs.edge,0,1));if(e>.001)out=edgeBlur(rtScene,{k:e,tier:fxs.tier,band:[0,0,.5,.5]});}
  const gl=performance.now()<wild,F=mFinal.uniforms;F.uTime.value=now;F.uDither.value=dith;F.tDiffuse.value=out.texture;
  if(!gl){pass(mFinal,null);return}
  const to=out===rtScene?rtB:rtScene,g=mGlitch.uniforms,r=(a,b)=>a+Math.random()*(b-a);pass(mFinal,to);g.tDiffuse.value=to.texture;g.seed.value=Math.random();g.amount.value=Math.random()/30;g.angle.value=r(-Math.PI,Math.PI);g.seed_x.value=r(-1,1);g.seed_y.value=r(-1,1);g.distortion_x.value=Math.random();g.distortion_y.value=Math.random();pass(mGlitch,null)}

/* ---------- start ---------- */
const ctx={$,T,R,V,V2,fx,pass,clamp,mod,ss,lag,still,touch,snd,scramble,pic,FIT,TILT,TITLE,CASH,THEM,pieceU,wear,lv,liven,live,fitLive,rtScene,rtB,fxs,speedFx,tier:tierOf,edgeBlur,mGround,cv,go,focus:focus_,get W(){return W},get H(){return H},get quick(){return quick},get tick(){return tick},get page(){return mode},get focused(){return focusP}};
const snapView=()=>swap();
setSize();addEventListener('resize',setSize);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('load').classList.remove('gone');fail('The 3D view stopped. Reload the page.')});
{const first=PIECES.map(p=>pic(p.ph[0][0]));let n=0;for(const o of first)o.p.then(()=>{load.p=Math.min(.98,++n/N)});
Promise.all([...first.map(o=>o.p),document.fonts.load('150px DotGothic16').catch(()=>{})]).then(async()=>{if(!first.some(o=>o.ok))throw Error('no photos');pages=PAGES(ctx);load.p=1;cSize();const f=location.hash.slice(1);requestAnimationFrame(t=>{last=t;frame(t)});
  // the logo gets to finish writing itself, also when everything was there at once
  const pen=still?null:document.querySelector('#load b+b').getAnimations()[0];await new Promise(r=>setTimeout(r,still?0:Math.max(350,pen?1300-(pen.currentTime||0):0)));clearInterval(lj);load.done=true;$('loadt').textContent='['+NAME+']';$('loadn').textContent='100%';$('load').classList.add('gone');ready=true;hud(true);for(const p of PIECES)for(const q of p.ph)pic(q[0]);
  if(!still){intro=true;u.cur=4;u.tgt=0;if(!touch)u.speed=u.ls=1}
  if(route(f)[0]!=='home'){u.cur=u.tgt=0;u.speed=u.ls=0;intro=false;[view,item]=route(f);snapView();curtain(1,1.8,outQ)}else curtain(1,2,outQ);
}).catch(e=>{console.error(e);fail('The photos didn\'t load. Check the connection and reload.')})}
window.__m={R,u,ptr,fxs,lens,lv,live,show,draw,get focusP(){return focusP},get pages(){return pages},get item(){return item},get mode(){return mode},get view(){return view},get ready(){return ready},get dpr(){return dpr},set spin(v){spin=v}}; // handy in the console
}}
