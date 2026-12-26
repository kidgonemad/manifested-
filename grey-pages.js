/* grey.html: Shop and Playground, ported from pixelvault.fit (code used with permission) and
   refitted for manifested. Their products were model files and photos. Here both come from the
   live pants: the wall shows them turning, and every photo is a still taken when the page loads.
   grey.js calls PAGES once the pants are ready and hands over what the pages share. */
const PAGES=X=>{
const {$,T,R,V,V2,fx,pass,clamp,mod,ss,lag,still,touch,snd,scramble,uni,world,dress,yaw,shoot,rtP,rtMesh,rtScene,rtB,fxs,speedFx,edgeBlur,mGround,mBlit}=X;
const TAU=Math.PI*2,out1=k=>1-(1-k)*(1-k),out2=k=>1-Math.pow(1-k,3),out3=k=>1-Math.pow(1-k,5),io3=k=>k<.5?8*k**4:1-Math.pow(-2*k+2,4)/2,ioE=k=>k<=0?0:k>=1?1:k<.5?Math.pow(2,20*k-10)/2:(2-Math.pow(2,-20*k+10))/2;
const smooth=(a,b,x)=>ss(clamp((x-a)/(b-a),0,1)),phone=()=>innerWidth<=768;

/* ---------- tweens, run from the frame loop ---------- */
const tws=new Set();
const stop=o=>{for(const t of tws)if(t.o===o)tws.delete(t)};
const tween=(o,to,sec,ease,done)=>{for(const t of tws)if(t.o===o)for(const k in to)delete t.to[k];if(still)sec=0;const from={};for(const k in to)from[k]=o[k];tws.add({o,to:{...to},from,sec,ease,done,t:0})};
const runTweens=dt=>{for(const t of[...tws]){t.t+=dt;const k=t.sec?clamp(t.t/t.sec,0,1):1,e=t.ease(k);for(const q in t.to)t.o[q]=t.from[q]+(t.to[q]-t.from[q])*e;if(k>=1){tws.delete(t);if(t.done)t.done()}}};

/* ---------- stills: photos of the live pants ---------- */
// p: strap on / off, y: turn, u: camera height, t: what it looks at (metres), h: height of the view, m: mesh view, g: backdrop
const PI=Math.PI,LIGHT=['#e9e9e9','#bdbdbd'],MID=['#c2c2c2','#8c8c8c'],NIGHT=['#1d1d1d','#0a0a0a'];
const PHOTOS=[
  {n:'WAIST',y:.32,u:.10,t:[0,1.07,0],h:.50},{n:'FRONT',y:0,t:[0,.745,0],h:1.36},
  {n:'BACK, CLOSE',y:PI-.42,u:.08,t:[0,1.02,0],h:.54},{n:'BACK',y:PI,t:[0,.745,0],h:1.36},
  {n:'SIDE, CLOSE',y:PI/2-.35,u:.06,t:[.06,1.0,0],h:.48},{n:'SIDE',y:PI/2,t:[0,.745,0],h:1.36},
  {n:'KNEE',y:-.30,u:.02,t:[-.15,.66,.03],h:.44},{n:'TURNED',y:-.75,u:.05,t:[0,.745,0],h:1.36}];
const SLIDES=[
  {n:'TWELVE POUCHES',p:0,y:.55,u:.12,t:[.04,1.02,.05],h:.40,g:LIGHT},{n:'EVERY THREAD',p:0,y:-.4,t:[0,.80,0],h:.92,m:1,g:NIGHT},
  {n:'TWO WAISTBANDS',p:1,y:-.25,u:.16,t:[0,1.16,0],h:.36,g:MID},{n:'OPEN KNEE',p:0,y:-.42,u:.02,t:[-.16,.66,.04],h:.42,g:MID},
  {n:'FROM BEHIND',p:0,y:PI-.25,u:.05,t:[0,.86,0],h:.86,g:LIGHT},{n:'STACKED HEM',p:1,y:.62,u:.10,t:[.16,.33,.02],h:.42,g:MID},
  {n:'HELD BY NOTHING',p:1,y:2.6,t:[0,.98,0],h:.62,m:1,g:NIGHT},{n:'ONE CLIP-ON STRAP',p:0,y:-1.15,u:.08,t:[-.05,1.0,0],h:.46,g:LIGHT}];
const CW=600,CH=800,SW=768,SH_=1024,flat={minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
const lensCam=new T.PerspectiveCamera(20,.75,.05,30),mBack=fx(SH.groundF,{uRes:V2(3,4),uC:V2(.5,.52),uA:V(new T.Color()),uB:V(new T.Color())});
const photo=[[],[]],slide=[],todo=[];
const keep=(w,h)=>new T.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});
for(const p of[0,1])PHOTOS.forEach((o,i)=>{photo[p][i]=keep(CW,CH);todo.push([photo[p][i],{g:LIGHT,...o,p}])});
SLIDES.forEach((o,i)=>{slide[i]=keep(SW,SH_);todo.push([slide[i],o])});
let studio=null;
function snap(){const j=todo.shift();if(!j)return false;const[to,o]=j,w=to.width,h=to.height;if(!studio)studio=new T.WebGLRenderTarget(w,h,{samples:4,depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter});studio.setSize(w,h);
  const d=o.h/2/Math.tan(PI/18),u=o.u??.05,[x,y,z]=o.t;lensCam.position.set(x+Math.sin(o.y)*Math.cos(u)*d,y+Math.sin(u)*d,z+Math.cos(o.y)*Math.cos(u)*d);lensCam.lookAt(x,y,z);lensCam.updateMatrixWorld();
  mBack.uniforms.uA.value.set(o.g[0]);mBack.uniforms.uB.value.set(o.g[1]);R.setRenderTarget(studio);R.clear();pass(mBack,studio);dress(o.p);uni.mesh.value=o.m?1:0;X.lines.visible=!!o.m;R.render(world,lensCam);uni.mesh.value=0;X.lines.visible=false;
  mBlit.uniforms.uMap.value=studio.texture;pass(mBlit,to);R.setRenderTarget(null);if(!todo.length){studio.dispose();studio=null}return true}
const snapAll=()=>{while(snap());};

/* ---------- photo cards and the strands between them ---------- */
const px=new T.Scene(),pxCam=new T.OrthographicCamera(-1,1,1,-1,-100,100),cardG=new T.PlaneGeometry(1,1,24,24);
const bendU={uBend:V(0),uF:V(0),uB:V(0),uWR:V(300),uWH:V(100)},layer=()=>{const g=new T.Group();g.visible=false;px.add(g);return g};
const show=g=>{for(const c of px.children)c.visible=c===g};
const matOf=(f,u,wheel)=>new T.ShaderMaterial({vertexShader:SH.cardV,fragmentShader:f,uniforms:{...bendU,...u},defines:wheel?{WHEEL:1}:{},side:T.DoubleSide,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false});
const card=(g,wheel)=>{const m=new T.Mesh(cardG,matOf(SH.cardF,{uMap:V(null),uCrop:{value:new T.Vector4(1,1,0,0)},uInv:V(0),uOp:V(1)},wheel));m.frustumCulled=false;g.add(m);return m};
// fill a w x h card with a picture, cropped like object-fit: cover
const put=(m,rt,x,y,w,h,r=0,o=1,inv=0)=>{const u=m.material.uniforms,a=rt.width/rt.height,b=w/h,sx=b>a?1:b/a,sy=b>a?a/b:1;u.uMap.value=rt.texture;u.uCrop.value.set(sx,sy,(1-sx)/2,(1-sy)/2);u.uOp.value=o;u.uInv.value=inv;m.position.set(x,y,0);m.rotation.z=r;m.scale.set(w,h,1);m.visible=o>.002};
const NS=16,NC=8;
const link=(g,wheel)=>{const b=new T.BufferGeometry(),n=(NS+1)*(NC+1),uv=new Float32Array(n*2),ix=[];for(let i=0;i<=NS;i++)for(let j=0;j<=NC;j++){const k=i*(NC+1)+j;uv[k*2]=i/NS;uv[k*2+1]=j/NC;if(i<NS&&j<NC)ix.push(k,k+NC+1,k+1,k+1,k+NC+1,k+NC+2)}
  b.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));b.setAttribute('uv',new T.BufferAttribute(uv,2));b.setIndex(ix);
  const m=new T.Mesh(b,matOf(SH.linkF,{uTexA:V(null),uTexB:V(null),uCropA:V(null),uCropB:V(null),uEnd:{value:new T.Vector4()},uInvs:V2(0,0),uSide:V(0),uHeight:V(1),uPinch:V(.2),uPres:V(1),uPos:V(.5),uOp:V(1)},wheel));m.frustumCulled=false;m.visible=false;m.renderOrder=-1;g.add(m);return m};
// side 0: strand leaves left/right edges, side 1: top/bottom edges
function tie(m,A,B,side,{pres,lag:off=0,pinch,max=1e9,op=1}){
  const ax=A.position.x,ay=A.position.y,dx=B.position.x-ax,dy=B.position.y-ay,len=Math.hypot(dx,dy),ext=side?A.scale.y:A.scale.x,wide=(side?A.scale.x:A.scale.y)*.5,gap=len-ext;
  if(!(m.visible=pres>.001&&gap>0&&gap<=max&&A.visible&&B.visible))return;
  const dir=q=>side?[-Math.sin(q.rotation.z),Math.cos(q.rotation.z)]:[Math.cos(q.rotation.z),Math.sin(q.rotation.z)],a=dir(A),b=dir(B),sa=dx*a[0]+dy*a[1]>=0?1:-1,sb=dx*b[0]+dy*b[1]<0?1:-1;
  a[0]*=sa;a[1]*=sa;b[0]*=sb;b[1]*=sb;const e=ext/2-1,x0=ax+a[0]*e,y0=ay+a[1]*e,x1=B.position.x+b[0]*e,y1=B.position.y+b[1]*e,O=Math.hypot(x1-x0,y1-y0),P=m.geometry.attributes.position;
  for(let i=0;i<=NS;i++){const t=i/NS,t2=t*t,t3=t2*t,p=2*t3-3*t2+1,h=t3-2*t2+t,n=-2*t3+3*t2,k=t3-t2,q=6*t2-6*t,r=3*t2-4*t+1,s=3*t2-2*t,cx=p*x0+h*a[0]*O+n*x1-k*b[0]*O,cy=p*y0+h*a[1]*O+n*y1-k*b[1]*O;let tx=q*x0+r*a[0]*O-q*x1-s*b[0]*O,ty=q*y0+r*a[1]*O-q*y1-s*b[1]*O;const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
    for(let j=0;j<=NC;j++){const w=(j/NC*2-1)*wide/2;P.setXYZ(i*(NC+1)+j,cx-ty*w,cy+tx*w,0)}}
  P.needsUpdate=true;const u=m.material.uniforms,ua=A.material.uniforms,ub=B.material.uniforms,fa=sa>0?0:1,fb=sb>0?1:0;u.uTexA.value=ua.uMap.value;u.uTexB.value=ub.uMap.value;u.uCropA.value=ua.uCrop.value;u.uCropB.value=ub.uCrop.value;u.uInvs.value.set(ua.uInv.value,ub.uInv.value);
  u.uEnd.value.set(sa>0?1:0,side?1-fa:fa,sb>0?1:0,side?1-fb:fb);u.uSide.value=side;u.uHeight.value=wide;u.uPinch.value=pinch;u.uPres.value=pres;u.uPos.value=.5+off;u.uOp.value=op}
const mVeil=fx('uniform float uOp;void main(){gl_FragColor=vec4(vec3(.79),1.)*uOp;}',{uOp:V(0)},{transparent:true,premultipliedAlpha:true});

/* ================================ SHOP ================================ */
const ITEMS=['strap-on','strap-off'],SP=3.5,ROWS=5,FOV=2*Math.tan(PI/8),TALL=.727; // the pants fill 72.7% of their picture's height
const S={x:0,y:0,tx:0,ty:0,vx:0,vy:0,J:still?-.35:0,off:[0,0],sel:null,yaw:0,rx:0,ry:0,mx:0,my:0,sx:0,sy:0,drag:null,ease:.1,anim:false,k:0,keys:new Set(),trail:0,dy:0};
const eye={z:15},rip={p:3},tr={a:0};let ps=2.476,COLS=7,cells=[],prodZ=3.4,want=null;
const shopScene=new T.Scene(),shopCam=new T.PerspectiveCamera(45,1,.1,100),tA=new T.WebGLRenderTarget(4,4,flat),tB=new T.WebGLRenderTarget(4,4,flat);
const mTrail=fx(SH.trailF,{tPrev:V(null),uA:V2(.5,.5),uB:V2(.5,.5),uAspect:V(1),uFade:V(.94),uAdd:V(0)}),mLens=fx(SH.lensF,{tDiffuse:V(null),uZoom:V(1)}),mRip=fx(SH.rippleF,{tDiffuse:V(null),uRes:V2(),uC:V2(.5,.5),uP:V(0),uTime:V(0)});
const world3=(f,u)=>new T.ShaderMaterial({vertexShader:SH.worldV,fragmentShader:f,uniforms:u,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false});
const itemM=[0,1].map(p=>world3(SH.itemF,{uMap:V(rtP[p].texture),uBackMap:V(rtMesh.texture),uTrail:V(null),uRes:V2(),uShow:V(0),uOp:V(1)})),itemG=new T.PlaneGeometry(.5625,1);
const wall=new T.Mesh(new T.PlaneGeometry(1,1),world3(SH.wallF,{uSp:V(SP),uOp:V(.22),uOff:V2(0,0),uCol:V(new T.Color('#121212'))}));wall.renderOrder=1;wall.position.z=-.5;shopScene.add(wall);
// the product's name, huge and faint behind it
const wc=document.createElement('canvas');wc.width=1024;wc.height=512;const wx=wc.getContext('2d'),wt=new T.CanvasTexture(wc);wt.colorSpace=T.NoColorSpace;const word=new T.Mesh(new T.PlaneGeometry(2,1),world3(SH.wordF,{uMap:V(wt),uOp:V(0),uCol:V(new T.Color('#121212'))}));word.renderOrder=0;word.position.z=-.6;shopScene.add(word);
let wordT=0,wordN=0;const writeWord=()=>{const L=['Strap','pocket pants'],n=wordN++%18;wx.clearRect(0,0,1024,512);wx.fillStyle='#fff';wx.textAlign='center';wx.textBaseline='middle';wx.font='150px DotGothic16, monospace';L.forEach((s,i)=>{const a=s.replace(/\s/g,'');wx.fillText(still||n>9?s:[...s].map(c=>c===' '?c:a[Math.random()*a.length|0]).join(''),512,170+i*172)});wt.needsUpdate=true};
function fillWall(){COLS=phone()?5:7;for(const c of cells)shopScene.remove(c.m);cells=[];for(let i=0;i<COLS;i++)for(let j=0;j<ROWS;j++){const m=new T.Mesh(itemG,itemM[0]);m.renderOrder=2;m.frustumCulled=false;shopScene.add(m);cells.push({m,x:(i-(COLS-1)/2)*SP,y:(j-(ROWS-1)/2)*SP,p:(i+j)%2})}}
const wallZ=()=>{const w=innerWidth;return w<=480?14:w<=768?12:w<=1024?10:8};
const setItem=(c,p)=>{c.p=p;c.m.material=itemM[p]};
// lens distortion, so a tap lands on what is seen
const warp=(u,v)=>{const a=u-.5,b=v-.5,k=1-.38*(a*a+b*b);return[a*k+.5,b*k+.5]};
const at=(cx,cy)=>{const[u,v]=warp(cx/X.W,1-cy/X.H),h=FOV*eye.z/2;return[(u*2-1)*h*X.W/X.H,(v*2-1)*h]};
const under=(cx,cy)=>{const[a,b]=at(cx,cy);return cells.find(c=>Math.abs(c.x+S.x-a)<ps*.20&&Math.abs(c.y+S.y-b)<ps*TALL/2)};
let slots=[];
function layoutProduct(){const r=$('strip').getBoundingClientRect(),ph=phone(),low=X.H<=520,q=$('bars').getBoundingClientRect();
  slots=[...$('strip').children].map(e=>e.getBoundingClientRect()).filter(e=>e.width>0).map(e=>({x:e.left+e.width/2-X.W/2,y:X.H/2-e.top-e.height/2,w:e.width,h:e.height}));St.on=ph&&r.height>0;St.y=X.H/2-r.top-r.height/2;St.n=r.height;
  const top=low?50:ph?$('buy').getBoundingClientRect().bottom+4:72,bot=low?X.H-14:ph?q.top-10:q.top-30,off=ph?.24:.12,t=X.H*(1-warp(.5,1-top/X.H)[1]),b=X.H*(1-warp(.5+off,1-bot/X.H)[1]),hp=(b-t)*.97;prodZ=TALL*ps*X.H/(FOV*hp);S.dy=(X.H/2-(t+b)/2)*FOV*prodZ/X.H}
const itemPx=()=>ps/(FOV*prodZ)*X.H;

function openItem(p,cell,cx=X.W/2,cy=X.H/2){
  if(S.sel){if(S.sel.p===p)return;setItem(S.sel,p);X.focus(p);ripple(cx,cy);paint();return}
  if(!cell){let d=1e9;for(const c of cells)if(c.p===p){const e=Math.hypot(c.x+S.x,c.y+S.y);if(e<d){d=e;cell=c}}}
  S.sel=cell;S.anim=true;S.vx=S.vy=0;S.yaw=S.J+S.off[p];S.off[p]=0;S.rx=S.ry=0;X.focus(p);layoutProduct();
  let to=Math.ceil(S.yaw/TAU)*TAU-.22;if(to-S.yaw<PI&&!still)to+=TAU;tween(S,{yaw:to},2.5,out2);setTimeout(()=>S.anim=false,still?0:1300);
  tween(S,{tx:-cell.x,ty:-cell.y+S.dy},1.2,ioE);tween(eye,{z:prodZ},1.2,ioE);ripple(cx,cy);wordN=0;St.cur=St.tgt=0;St.t0=performance.now()+1500;
  $('prod').classList.add('on');$('prod').inert=false;document.body.classList.add('open');paint();document.querySelectorAll('#prod [data-t]').forEach(e=>scramble(e,e.dataset.t));
  setTimeout(()=>{if(S.sel)$('back').focus({preventScroll:true})},700)}
function closeItem(){if(!S.sel)return;const p=S.sel.p;let o=mod(S.yaw-S.J,TAU);if(o>PI)o-=TAU;stop(S);S.sel=null;S.off[p]=o;const f={v:o};tween(f,{v:0},1.2,k=>{const e=out1(k);S.off[p]=o*(1-e);return e});S.tx=S.x;S.ty=S.y;S.anim=true;setTimeout(()=>S.anim=false,still?0:1000);tween(eye,{z:wallZ()},1,ioE);
  $('prod').classList.remove('on');$('prod').inert=true;document.body.classList.remove('open');X.cv.focus({preventScroll:true})}
const ripple=(cx,cy)=>{snd.drop();if(still)return;stop(rip);rip.p=-.1;mRip.uniforms.uC.value.set(cx/X.W,1-cy/X.H);tween(rip,{p:2.5},1.8,out1,()=>rip.p=3)};

/* the phone's photo strip */
const stripL=layer(),stripC=[],stripK=[];for(let i=0;i<11;i++)stripC.push(card(stripL));for(let i=0;i<10;i++)stripK.push(link(stripL));
const St={on:false,y:0,n:78,cur:0,tgt:0,ls:0,lag:0,t0:0,drag:null,v:0};
const THUMB=[1,0,3,2];
function drawThumbs(to,dt,op){const p=S.sel?S.sel.p:X.focused,G=photo[p];bendU.uBend.value=0;for(const m of[...stripC,...stripK])m.visible=false;
  if(!St.on)slots.slice(0,4).forEach((s,i)=>put(stripC[i],G[THUMB[i]],s.x,s.y,s.w,s.h,0,op));
  else{const now=performance.now(),q=St.n+6,r=Math.round(St.tgt),was=St.cur;if(!St.drag)St.tgt+=(r-St.tgt)*lag(.1,dt);St.cur+=(St.tgt-St.cur)*lag(.06,dt);if(!St.drag&&!still&&Math.abs(St.cur-r)<.01&&now-St.t0>3000){St.tgt=r+1;St.t0=now}
    const v=(St.cur-was)*q/dt;St.ls+=(Math.min(Math.abs(v)/(q*8),1)-St.ls)*lag(.1,dt);St.lag+=(clamp(-v*.0009,-.4,.4)-St.lag)*(1-Math.exp(-6*dt));const e=q*(1+St.ls*.6),b=Math.round(St.cur),pres=smooth(.02,.22,St.ls);
    for(let i=0;i<11;i++){const k=b+i-5;put(stripC[i],G[mod(k,8)],(k-St.cur)*e,St.y,St.n,St.n,0,op)}for(let i=0;i<10;i++)tie(stripK[i],stripC[i],stripC[i+1],0,{pres,lag:St.lag,pinch:6/Math.max(e-St.n,6),op})}
  show(stripL);R.setRenderTarget(to);R.render(px,pxCam)}
{const e=$('strip');let moved=false;e.addEventListener('pointerdown',q=>{moved=false;if(!St.on)return;try{e.setPointerCapture(q.pointerId)}catch(_){}St.drag={x:q.clientX,t:St.tgt}});
  e.addEventListener('pointermove',q=>{const d=St.drag;if(!d)return;const o=q.clientX-d.x;if(Math.abs(o)>5)moved=true;if(moved)snd.drag();St.tgt=d.t-o/(St.n+6);St.t0=performance.now()});
  for(const n of['pointerup','pointercancel'])e.addEventListener(n,()=>{St.drag=null;St.t0=performance.now()});e.addEventListener('click',()=>{if(!moved)openPhotos()});e.addEventListener('keydown',q=>{if(q.key==='Enter'||q.key===' '){q.preventDefault();openPhotos()}})}

/* photos full screen: UPWARD / RIGHTWARD */
const phL=layer(),phC=[],phK=[];for(let i=0;i<8;i++){phC.push(card(phL));phK.push(link(phL))}
const Ph={k:0,open:false,cur:0,tgt:0,side:0,sideT:0,gap:0,lag:0,edge:0,tier:0,bend:0,drag:null,v:0};
function openPhotos(){if(Ph.open)return;snd.click();$('photos').showModal();document.body.classList.add('photos');Ph.open=true;Ph.tgt=0;Ph.cur=still?0:5;Ph.edge=Ph.tier=Ph.bend=Ph.gap=0}
const closePhotos=()=>{Ph.open=false;document.body.classList.remove('photos');Ph.drag=null;snd.click()};
$('photos').addEventListener('close',closePhotos);$('phx').onclick=()=>$('photos').close();
$('phs').onclick=()=>{Ph.sideT=1-Ph.sideT;Ph.tgt=Math.round(Ph.tgt);snd.click();$('phs').querySelectorAll('i').forEach((e,i)=>e.classList.toggle('on',i===Ph.sideT))};
{const e=$('photos'),c=q=>Ph.sideT?q.clientX:q.clientY;const pitch=()=>phC[0].scale[Ph.sideT?'x':'y']+50;
  e.addEventListener('pointerdown',q=>{if(q.target.closest('button'))return;try{e.setPointerCapture(q.pointerId)}catch(_){}Ph.drag={p:c(q),t:performance.now(),x0:q.clientX,y0:q.clientY,far:false};Ph.v=0});
  e.addEventListener('pointermove',q=>{const d=Ph.drag;if(!d)return;const n=c(q),o=(n-d.p)/pitch()*1.25,t=performance.now();d.p=n;Ph.tgt+=o;Ph.v+=(o/Math.max((t-d.t)/1e3,.004)-Ph.v)*.4;d.t=t;if(Math.hypot(q.clientX-d.x0,q.clientY-d.y0)>6)d.far=true;if(d.far)snd.drag()});
  e.addEventListener('pointerup',q=>{const d=Ph.drag;if(!d)return;Ph.drag=null;if(performance.now()-d.t<100)Ph.tgt+=clamp(Ph.v*.15,-2,2);if(!d.far&&Math.abs(q.clientX-X.W/2)>phC[0].scale.x*.6&&Math.abs(q.clientY-X.H/2)>40)e.close()});e.addEventListener('pointercancel',()=>Ph.drag=null);
  e.addEventListener('wheel',q=>{q.preventDefault();Ph.tgt-=(q.deltaX+q.deltaY)*(q.deltaMode===1?.18:.006);snd.drag()},{passive:false});
  e.addEventListener('keydown',q=>{const d={ArrowUp:1,ArrowLeft:1,ArrowDown:-1,ArrowRight:-1}[q.key];if(d){q.preventDefault();Ph.tgt=Math.round(Ph.tgt)+d;snd.drag()}})}
// draws over whatever is in src and returns the target holding the result
function drawPhotos(src,dt){Ph.k+=((Ph.open?1:0)-Ph.k)*(1-Math.exp(-dt*(still?60:7)));if(Ph.k<.004&&!Ph.open){Ph.k=0;return src}if(Ph.k>.995)Ph.k=1;
  const r=Math.round(Ph.tgt),was=Ph.cur;if(!Ph.drag)Ph.tgt+=(r-Ph.tgt)*lag(.1,dt);Ph.cur+=(Ph.tgt-Ph.cur)*lag(touch?.12:.05,dt);Ph.side+=(Ph.sideT-Ph.side)*lag(.08,dt);
  const h=Math.min(X.H*(phone()?.7:.6),X.W*(phone()?.78:.5)/.75),w=h*.75,s=Ph.side,pv=h+50+Ph.gap,ph=w+50+Ph.gap,v=(was-Ph.cur)*(s>.5?ph:pv)/dt,av=still?0:Math.abs(v),to=(a,b,u,d)=>a+(b-a)*(1-Math.exp(-(b>a?u:d)*dt));
  Ph.edge=to(Ph.edge,av>20?1:0,10,2.5);Ph.tier=to(Ph.tier,X.tier(av),10,2.5);Ph.bend=to(Ph.bend,Math.min(av*.06,300),8,4);Ph.gap=to(Ph.gap,Math.min(av*.04,120),8,4);Ph.lag+=(clamp(v*.00008,-.4,.4)-Ph.lag)*(1-Math.exp(-6*dt));bendU.uBend.value=Ph.bend;
  const G=photo[S.sel?S.sel.p:X.focused];phC.forEach((m,i)=>{const a=mod(-i-Ph.cur+4,8)-4;put(m,G[[1,0,3,2,5,4,7,6][i]],-a*ph*s,a*pv*(1-s),w,h,0,Ph.k)});
  const side=s>.5?0:1,pres=Math.abs(s-Ph.sideT)>.02?0:smooth(.35,2,Ph.tier),g=(side?pv:ph)-(side?h:w);phK.forEach((m,i)=>tie(m,phC[i],phC[(i+1)%8],side,{pres,lag:Ph.lag,pinch:50/Math.max(g,50),max:g+4,op:Ph.k}));
  mVeil.uniforms.uOp.value=Ph.k;pass(mVeil,src);show(phL);R.setRenderTarget(src);R.render(px,pxCam);bendU.uBend.value=0;
  const e=ss(clamp(Ph.edge,0,1));return e>.001?edgeBlur(src,{k:e,tier:Ph.tier,band:s>.5?[0,0,.225,.225]:[.225,.225,0,0]}):src}

/* what the product page says */
let size='M';
function paint(){const p=S.sel?S.sel.p:X.focused;$('size').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===size));$('strap').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===p));$('order').textContent=`Strap pocket pants, grey heather, strap ${p?'off':'on'}, size ${size}.`}
$('size').onclick=e=>{const b=e.target.closest('button');if(b){size=b.dataset.v;snd.click();paint()}};
$('strap').onclick=e=>{const b=e.target.closest('button');if(b)X.go('shop/'+ITEMS[+b.dataset.v],true)};
$('back').onclick=()=>X.go('shop',true);$('bars').onclick=()=>X.go('playground/cloth');
const sheet=k=>{snd.click();for(const s of $('sheet').querySelectorAll('section'))s.hidden=s.dataset.k!==k;$('sheet').setAttribute('aria-label',k);$('sheet').showModal();$('sheet').scrollTop=0};
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>sheet(b.dataset.open));$('sheetx').onclick=()=>$('sheet').close();
// measured on the 3D model, in centimetres
const cm=[['Waist',93],['Hip',118],['Thigh',82],['Knee',78],['Hem',77],['Length',109]];
const table=inch=>{$('units').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',!!i===inch));$('chart').replaceChildren(...cm.map(([n,v])=>{const r=document.createElement('tr'),a=document.createElement('th'),b=document.createElement('td');a.scope='row';a.textContent=n;b.textContent=inch?(v/2.54).toFixed(1)+' in':v+' cm';r.append(a,b);return r}))};
$('units').onclick=e=>{const b=e.target.closest('button');if(b){snd.click();table(b.dataset.u==='in')}};table(false);

const shop={
  enter(item){fillWall();Object.assign(S,{x:0,y:0,tx:0,ty:0,vx:0,vy:0,sel:null,drag:null,anim:false,off:[0,0]});for(const c of cells)setItem(c,c.p);tws.clear();rip.p=3;Ph.k=0;this.size();eye.z=still?wallZ():15;tween(eye,{z:wallZ()},item>=0?1:2.5,io3);want=item>=0?item:null;if(want!==null)setTimeout(()=>{if(want!==null&&X.page==='shop'&&!S.sel)openItem(want);want=null},still?0:950)},
  leave(){want=null;tws.clear();S.sel=null;$('prod').classList.remove('on');$('prod').inert=true;document.body.classList.remove('open');if($('photos').open)$('photos').close();Ph.k=0},
  route(item){want=null;if(item<0)closeItem();else openItem(item,S.hit,S.hx,S.hy);S.hit=null},
  size(){ps=phone()?3.095:2.476;if((phone()?5:7)!==COLS&&!S.sel){fillWall();for(const c of cells)setItem(c,c.p)}shopCam.aspect=X.W/X.H;shopCam.updateProjectionMatrix();Object.assign(pxCam,{left:-X.W/2,right:X.W/2,top:X.H/2,bottom:-X.H/2});pxCam.updateProjectionMatrix();wall.scale.set(COLS*SP,ROWS*SP,1);
    layoutProduct();if(S.sel){stop(eye);eye.z=prodZ;S.tx=-S.sel.x;S.ty=-S.sel.y+S.dy}else if(!tws.size)eye.z=wallZ();
    const w=rtScene.width,h=rtScene.height;for(const m of itemM)m.uniforms.uRes.value.set(w,h);mRip.uniforms.uRes.value.set(w,h);for(const t of[tA,tB])t.setSize(Math.ceil(w/6),Math.ceil(h/6));mTrail.uniforms.uAspect.value=w/h},
  picture(){return itemPx()},
  frame(dt,now){runTweens(dt);const f=dt*60,full=Ph.k===1&&Ph.open;
    if(!S.drag&&!S.sel){let a=0,b=0;const K=S.keys;if(K.has('w')||K.has('arrowup'))b-=.1;if(K.has('s')||K.has('arrowdown'))b+=.1;if(K.has('a')||K.has('arrowleft'))a+=.1;if(K.has('d')||K.has('arrowright'))a-=.1;if(a||b){S.vx=a;S.vy=b}S.tx+=S.vx*f;S.ty+=S.vy*f;const q=lag(.05,dt);S.vx-=S.vx*q;S.vy-=S.vy*q}
    S.ease+=((S.anim?.5:.1)-S.ease)*lag(.1,dt);const q=lag(S.ease,dt),ox=S.x,oy=S.y;S.x+=(S.tx-S.x)*q;S.y+=(S.ty-S.y)*q;speedFx(S.sel||still?0:Math.hypot(S.x-ox,S.y-oy)*X.H/(FOV*eye.z)/dt,dt);
    if(!still)S.J+=.016*f;const z=lag(.05,dt);S.sx+=(S.mx-S.sx)*z;S.sy+=(S.my-S.sy)*z;S.k+=((S.sel?1:0)-S.k)*(1-Math.exp(-dt*5));if(S.k<.002)S.k=0;
    const hw=COLS*SP/2,hh=ROWS*SP/2,vh=FOV*eye.z/2,vw=vh*X.W/X.H,seen=[false,false];
    for(const c of cells){if(!S.sel){if(c.x+S.x>hw)c.x-=hw*2;else if(c.x+S.x<-hw)c.x+=hw*2;if(c.y+S.y>hh)c.y-=hh*2;else if(c.y+S.y<-hh)c.y+=hh*2}
      const a=c.x+S.x,b=c.y+S.y;c.m.position.set(a,b,0);c.m.scale.setScalar(ps);c.m.visible=Math.abs(a)-ps*.25<vw&&Math.abs(b)-ps*.4<vh;if(c.m.visible)seen[c.p]=true}
    if(!full){
      yaw[0]=S.J+S.off[0];yaw[1]=S.J+S.off[1];let up=.05;if(S.sel){S.rx+=(S.sy*.3-S.rx)*z;S.ry+=(S.sx*.4-S.ry)*z;yaw[S.sel.p]=S.yaw+S.ry;up+=S.rx}
      const both=X.quick||!X.tick;for(const p of[0,1])if(seen[p]&&(both||S.sel?.p===p||X.tick%2===p))shoot(p,rtP[p],false,S.sel?.p===p?up:.05);
      // pointer trail over the product
      const t=mTrail.uniforms,show=S.sel&&!S.anim;S.trail*=Math.pow(.94,f);t.uAdd.value=show&&S.hot?1:0;if(S.hot&&show)S.trail=1;t.uFade.value=Math.pow(.94,f);S.hot=false;
      const on=S.trail>.02;if(on){t.tPrev.value=tA.texture;pass(mTrail,tB);t.tPrev.value=tB.texture;const a=t.uAdd.value;t.uAdd.value=0;t.uFade.value=1;pass(mTrail,tA);t.uAdd.value=a;if(S.sel)shoot(S.sel.p,rtMesh,true,up)}
      for(const p of[0,1]){itemM[p].uniforms.uOp.value=S.sel&&S.sel.p!==p?1-S.k:S.sel?1:Math.max(1-S.k,itemM[p].uniforms.uOp.value);itemM[p].uniforms.uShow.value=on&&S.sel?.p===p?1:0;itemM[p].uniforms.uTrail.value=tA.texture}
      wall.material.uniforms.uOff.value.set(S.x,S.y);word.visible=S.k>0;if(word.visible){word.material.uniforms.uOp.value=.09*S.k;const a=Math.min(vw*2*(phone()?1.1:.62),1.5*vh*2);word.scale.setScalar(a/2);word.position.y=S.dy;if(!still&&now-wordT>.07||!wordN){wordT=now;writeWord()}}
      shopCam.position.set(0,0,eye.z);mGround.uniforms.uC.value.set(.5,.53);pass(mGround,rtScene);R.setRenderTarget(rtScene);R.render(shopScene,shopCam)}
    else pass(mGround,rtScene);
    let cur=rtScene;const flip=()=>cur===rtScene?rtB:rtScene;
    if(!full){const e=ss(clamp(fxs.edge,0,1));if(e>.001)cur=edgeBlur(cur,{k:e,tier:fxs.tier,band:[.3,.3,.3,.3]});mLens.uniforms.tDiffuse.value=cur.texture;mLens.uniforms.uZoom.value=1-S.k;let to=flip();pass(mLens,to);cur=to;
      if(S.k>.01)drawThumbs(cur,dt,smooth(.5,1,S.k))}
    cur=drawPhotos(cur,dt);
    if(rip.p<2.5&&!full){const u=mRip.uniforms;u.tDiffuse.value=cur.texture;u.uP.value=rip.p;u.uTime.value=now;const to=flip();pass(mRip,to);cur=to}
    return cur},
  down(e){S.drag={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,yaw:S.yaw,far:false};if(!S.sel)S.vx=S.vy=0;this.seen(e,true)},
  seen(e,jump){S.mx=(e.clientX/X.W*2-1)*.5;S.my=(1-e.clientY/X.H*2)*.5;const[u,v]=warp(e.clientX/X.W,1-e.clientY/X.H),t=mTrail.uniforms;t.uA.value.copy(jump||!S.trail?{x:u,y:v}:t.uB.value);t.uB.value.set(u,v);S.hot=true},
  move(e){this.seen(e);const d=S.drag;if(!d||d.id!==e.pointerId)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>5)d.far=true;if(S.sel){if(d.far&&!S.anim){stop(S);S.yaw=d.yaw+(e.clientX-d.x)*.011}return}
    const k=.005*(e.pointerType==='touch'&&phone()?1.3*eye.z/8:eye.z/8),a=(e.clientX-d.lx)*k,b=-(e.clientY-d.ly)*k;S.tx+=a;S.ty+=b;S.vx=a;S.vy=b;d.lx=e.clientX;d.ly=e.clientY;if(d.far)snd.drag()},
  up(e){const d=S.drag;if(!d||d.id!==e.pointerId)return;S.drag=null;if(d.far||e.type!=='pointerup')return;const c=under(e.clientX,e.clientY);if(S.sel){if(c!==S.sel&&!S.anim)X.go('shop',true)}else if(c){S.hit=c;S.hx=e.clientX;S.hy=e.clientY;X.go('shop/'+ITEMS[c.p])}},
  wheel(e){if(S.sel)return;const k=(e.deltaMode===1?16:1)*.005;S.tx-=e.deltaX*k;S.ty+=e.deltaY*k;S.vx=S.vy=0;snd.drag()},
  key(e,down){const k=e.key.toLowerCase();if(!down){S.keys.delete(k);return false}if(k==='escape'&&S.sel){X.go('shop',true);return true}if(S.sel){const d={arrowleft:1,arrowright:-1}[k];if(d&&!e.target.closest('#prod')){stop(S);S.yaw-=d*.25;return true}return false}
    if(k==='enter'&&e.target===X.cv){let b=null,n=1e9;for(const c of cells){const q=Math.hypot(c.x+S.x,c.y+S.y);if(q<n){n=q;b=c}}S.hit=b;S.hx=S.hy=undefined;X.go('shop/'+ITEMS[b.p]);return true}
    if(/^(arrow(up|down|left|right)|[wasd])$/.test(k)){S.keys.add(k);return true}return false},
  blur(){S.keys.clear();S.drag=null},S,Ph,get cells(){return cells}};

/* ============================= PLAYGROUND ============================= */
const N=16,wheelL=layer(),slideL=layer(),wc_=[],wk=[],sl=[],gp=[];
for(let i=0;i<N;i++)wc_.push(card(wheelL,true));for(let i=0;i<N;i++)wk.push(link(wheelL,true));for(let i=0;i<7;i++)sl.push(card(slideL));
const gapM=new T.ShaderMaterial({vertexShader:SH.flatV,fragmentShader:SH.gapF,uniforms:{uCore:V(0),uGlow:V(0),uGap:V(0),uW:V(1)},transparent:true,premultipliedAlpha:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false});
for(let i=0;i<6;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1),gapM);m.frustumCulled=false;m.renderOrder=5;slideL.add(m);gp.push(m)}
// wheel order: photo i of strap on, then strap off, every other one as a negative
const WHEEL=Array.from({length:N},(_,i)=>({p:i>>3,i:i%8,inv:i%2}));
const Q={cur:0,tgt:0,sp:0,ls:0,drag:null,keyT:0,boost:0,intro:false,grid:0,gridT:0,seen:0,vis:1,f:0,b:0,dir:1,s:0,lag:0,e:0,out:-1,name:-1},fly={x:0,y:0,r:0,k:1};let base=[],rest=0,D={};
const measure=()=>{const ph=phone(),k=Math.min(1,(X.H-(ph?300:190))/2/(ph?178:350));D={ph,R:(ph?150:300)*k,w:(ph?38:70)*k,h:(ph?57:100)*k,gap:(ph?80:160)*k,slide:X.W*(ph?.8:.45)}};
const wake=()=>{Q.seen=performance.now()};
const title=n=>{if(n===Q.name)return;Q.name=n;scramble($('word'),n)};
const nudge=d=>{Q.intro=false;Q.tgt=Math.round(Q.tgt)+d;Q.boost=performance.now()+700;snd.drag();wake()};
function pick(i){if(Q.out>=0)return;Q.out=i;snd.click();const b=base[i],big=Math.min(X.H*.56/D.h,X.W*.62/D.w);Object.assign(fly,{x:b.x,y:b.y,r:b.r,k:1});const r=Math.round(b.r/TAU)*TAU;title(`STRAP ${WHEEL[i].p?'OFF':'ON'} / ${PHOTOS[WHEEL[i].i].n}`);$('title').style.top=X.H/2+D.h*big/2-30+'px';
  tween(fly,{x:0,y:0,r,k:big},1.2,out3,()=>{rest=setTimeout(()=>{const c=base[i];tween(fly,{x:c.x,y:c.y,r:c.r,k:1},1,io3,()=>{Q.out=-1;$('title').style.top='';wake()})},still?1600:1100)});wake()}
const playground={
  enter(){measure();this.size();tws.clear();clearTimeout(rest);Object.assign(Q,{drag:null,out:-1,name:-1,vis:1,intro:!still,cur:Math.round(Q.tgt),tgt:Math.round(Q.tgt)+(still?0:5)});if(!touch&&!still)Q.sp=Q.ls=1;$('title').style.top='';wake()},
  leave(){tws.clear();clearTimeout(rest);Q.out=-1},
  size(){measure();Object.assign(pxCam,{left:-X.W/2,right:X.W/2,top:X.H/2,bottom:-X.H/2});pxCam.updateProjectionMatrix()},
  grid(v){Q.gridT=v;wake()},
  frame(dt){runTweens(dt);const was=Q.cur,busy=Q.out>=0;
    if(!busy){Q.sp=clamp(Q.sp*Math.pow(.95,120*dt),-1,1);if(Math.abs(Q.sp)<.001)Q.sp=0;Q.ls=touch?0:Q.ls+(Math.abs(Q.sp)-Q.ls)*lag(.1,dt);const r=Math.round(Q.tgt);Q.tgt+=(r-Q.tgt)*lag(.1,dt);Q.cur+=(Q.tgt-Q.cur)*lag(performance.now()<Q.boost?.08:touch?.12:.04,dt);if(!Q.drag&&Math.abs(Q.tgt-r)<1e-4&&Math.abs(Q.cur-r)<1e-4){Q.tgt=Q.cur=r;Q.intro=false}}
    Q.grid+=(Q.gridT-Q.grid)*lag(.08,dt);if(Q.drag||busy||Q.cur!==Q.tgt||Q.sp)wake();
    const w=D.slide,v=still?0:(Q.cur-was)*w/dt,av=Math.abs(v),to=(a,b,u,d)=>{const n=a+(b-a)*(1-Math.exp(-(Math.abs(b)>Math.abs(a)?u:d)*dt));return Math.abs(b-n)<.01?b:n};
    Q.s+=(v/60*.015-Q.s)*lag(.1,dt);speedFx(av,dt);Q.lag+=(clamp(-v*.00008,-.4,.4)-Q.lag)*(1-Math.exp(-6*dt));if(av>1)Q.dir=v<0?1:-1;
    const amt=Math.min(av*.04,100)*(1-Q.grid);Q.f=to(Q.f,Q.dir>0?amt:0,8,4);Q.b=to(Q.b,Q.dir<0?-amt:0,8,4);bendU.uF.value=Q.f;bendU.uB.value=Q.b;bendU.uWR.value=D.R;bendU.uWH.value=D.h;bendU.uBend.value=0;
    // slides behind the wheel fade out when nothing has moved for two seconds
    const gone=performance.now()-Q.seen>2000&&!Q.gridT||busy;Q.vis+=((gone?0:1)-Q.vis)*(1-Math.exp(-4*dt));if(Q.vis<.004&&gone)Q.vis=0;$('title').classList.toggle('off',gone&&!busy);
    pass(mGround,rtScene);const e=1+Q.ls,c0=Math.round(-Q.cur);if(!busy)title(SLIDES[mod(c0,8)].n);
    if(Q.vis>0){sl.forEach((m,i)=>{const k=c0+i-3;put(m,slide[mod(k,8)],(k+Q.cur)*w*e,0,w+2,X.H,0,Q.vis*.8,SLIDES[mod(k,8)].m?1:0)});const g=w*(e-1),core=smooth(0,6,g)*Q.vis,glow=smooth(0,140,g)*Q.vis,W=g+70*12+8;gapM.uniforms.uCore.value=core;gapM.uniforms.uGlow.value=glow;gapM.uniforms.uGap.value=g;gapM.uniforms.uW.value=W;
      gp.forEach((m,i)=>{m.visible=core>.001;m.position.set((c0+i-3+.5+Q.cur)*w*e,0,0);m.scale.set(W,X.H*1.3,1)});show(slideL);R.setRenderTarget(rtScene);R.render(px,pxCam)}
    const s=Q.grid,tot=N*D.gap,turn=Q.cur*w,line=D.ph?-X.H/4:-Math.min(260,X.H*.30);
    for(let i=0;i<N;i++){const a=i*TAU/N+turn*.0015,gx=mod(i*D.gap+turn*.5,tot)-tot/2,x=Math.cos(a)*D.R,y=-Math.sin(a)*D.R,b={x:x+(gx*(1+Math.abs(Q.s)*.6*D.w/D.gap)-x)*s,y:y+(line-y)*s,r:-(mod(a+PI/2+PI,TAU)-PI)*(1-s)},o=WHEEL[i],rt=photo[o.p][o.i],m=wc_[i];base[i]=b;
      if(i===Q.out){put(m,rt,fly.x,fly.y,D.w*fly.k,D.h*fly.k,fly.r,1,o.inv);m.renderOrder=10}else{put(m,rt,b.x,b.y,D.w,D.h,b.r,1,o.inv);m.renderOrder=0}}
    const pres=smooth(.35,2,fxs.tier);wk.forEach((m,i)=>{const j=(i+1)%N;if(i===Q.out||j===Q.out)m.visible=false;else tie(m,wc_[i],wc_[j],0,{pres,lag:Q.lag,pinch:.175,max:D.gap*2})});show(wheelL);R.setRenderTarget(rtScene);R.render(px,pxCam);
    const want=busy?0:Math.min(av/600,1);Q.e+=(want-Q.e)*(1-Math.exp(-(want>Q.e?10:2.5)*dt));if(Q.e<.001)Q.e=0;return Q.e>0?edgeBlur(rtScene,{k:Q.e,max:64,chroma:18,curve:1,band:[0,0,.3,.3]}):rtScene},
  down(e){if(Q.out>=0)return;Q.intro=false;Q.drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:Q.tgt,axis:null,far:false};wake()},
  move(e){const d=Q.drag;if(!d||d.id!==e.pointerId)return;let o=e.clientX-d.x;if(e.pointerType==='touch'){const y=e.clientY-d.y;if(!d.axis&&Math.max(Math.abs(o),Math.abs(y))>8)d.axis=Math.abs(y)>Math.abs(o)?'y':'x';if(d.axis==='y')o=y;if(D.ph)o*=1.4}if(Math.abs(o)>5){d.far=true;snd.drag()}Q.sp=o*.001;Q.tgt=d.t+o*.005;wake()},
  up(e){const d=Q.drag;if(!d||d.id!==e.pointerId)return;Q.drag=null;wake();if(e.type!=='pointerup'||d.far)return;const x=e.clientX-X.W/2,y=X.H/2-e.clientY,pad=touch?6:0;for(let i=0;i<N;i++){const b=base[i],c=Math.cos(-b.r),s=Math.sin(-b.r),u=x-b.x,v=y-b.y;if(Math.abs(u*c-v*s)<D.w/2+pad&&Math.abs(u*s+v*c)<D.h/2+pad){pick(i);return}}},
  wheel(e){if(Q.out>=0||Q.drag)return;const o=-(e.deltaX+e.deltaY)*(e.deltaMode===1?30:1)*.5;Q.intro=false;Q.tgt+=o*.001*(Math.abs(o)<60?1:2.4);Q.sp=o*75e-5;snd.drag();wake()},
  key(e,down){if(!down)return false;const d={ArrowLeft:1,a:1,ArrowRight:-1,d:-1,' ':-1}[e.key];if(!d||Q.out>=0||(e.key===' '&&e.target!==X.cv))return false;const n=performance.now();if(n-Q.keyT>=200){Q.keyT=n;nudge(d)}return true},
  blur(){Q.drag=null},Q,pick};
return{shop,playground,snap,snapAll,ITEMS,photo,slide}};
