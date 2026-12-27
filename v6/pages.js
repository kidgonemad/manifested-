/* v6: Shop and Playground, ported from pixelvault.fit (code used with permission) and refitted for
   manifested. The wall, the strips, the wheel and the big slides show the real product photos;
   on a product page the photo turns into the live 3D piece once that has loaded.
   main.js calls PAGES once the first photos are in and hands over what the pages share. */
let used=false;for(const e of['pointerdown','keydown'])addEventListener(e,()=>used=true,{capture:true,once:true}); // a link opened cold keeps its focus where it is
const PAGES=X=>{
const {$,T,R,V,V2,fx,pass,clamp,mod,ss,lag,still,touch,snd,scramble,pic,FIT,TILT,TITLE,CASH,THEM,pieceU,wear,lv,liven,live,fitLive,rtScene,rtB,fxs,speedFx,edgeBlur,mGround}=X;
const PI=Math.PI,TAU=PI*2,out1=k=>1-(1-k)*(1-k),out2=k=>1-Math.pow(1-k,3),out3=k=>1-Math.pow(1-k,5),io3=k=>k<.5?8*k**4:1-Math.pow(-2*k+2,4)/2,ioE=k=>k<=0?0:k>=1?1:k<.5?Math.pow(2,20*k-10)/2:(2-Math.pow(2,-20*k+10))/2;
const smooth=(a,b,x)=>ss(clamp((x-a)/(b-a),0,1)),phone=()=>innerWidth<=768;

/* ---------- tweens, run from the frame loop ---------- */
const tws=new Set();
const stop=o=>{for(const t of tws)if(t.o===o)tws.delete(t)};
const tween=(o,to,sec,ease,done)=>{for(const t of tws)if(t.o===o)for(const k in to)delete t.to[k];if(still)sec=0;const from={};for(const k in to)from[k]=o[k];tws.add({o,to:{...to},from,sec,ease,done,t:0})};
const runTweens=dt=>{for(const t of[...tws]){t.t+=dt;const k=t.sec?clamp(t.t/t.sec,0,1):1,e=t.ease(k);for(const q in t.to)t.o[q]=t.from[q]+(t.to[q]-t.from[q])*e;if(k>=1){tws.delete(t);if(t.done)t.done()}}};

/* ---------- photos and close-ups, as 3:4 cards ---------- */
// c: scale and offset from the card to the photo file. Close-ups are parts of the same photos
const full=(P,[f,w,h,n])=>{const H=Math.max(h/.86,w/.86/.75),a=H*.75/w,b=H/h;return{f,n,full:true,c:[a,b,(1-a)/2,(1-b)/2]}};
const close=(P,[i,x,y,k,n])=>{const[f,w,h]=P.ph[i],a=k*h*.75/w;return{f,n,c:[a,k,x-a/2,1-y-k/2]}};
const wide=PIECES.map(P=>P.ph.map(q=>full(P,q))),near=PIECES.map(P=>P.cr.map(q=>close(P,q))),big=SLIDES.map(q=>close(PIECES[q[0]],q.slice(1)));
// on the product page they take turns: whole piece, close-up, whole piece, close-up...
const photo=PIECES.map((_,p)=>{const a=[...wide[p]],b=[...near[p]],o=[];while(a.length||b.length){if(a.length)o.push(a.shift());if(b.length)o.push(b.shift())}return o});
const flat={minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};

/* ---------- photo cards and the strands between them ---------- */
const px=new T.Scene(),pxCam=new T.OrthographicCamera(-1,1,1,-1,-100,100),cardG=new T.PlaneGeometry(1,1,24,24);
const bendU={uBend:V(0),uF:V(0),uB:V(0),uWR:V(300),uWH:V(100)},layer=()=>{const g=new T.Group();g.visible=false;px.add(g);return g};
const show=g=>{for(const c of px.children)c.visible=c===g};
const matOf=(f,u,wheel)=>new T.ShaderMaterial({vertexShader:SH.cardV,fragmentShader:f,uniforms:{...bendU,...u},defines:wheel?{WHEEL:1}:{},side:T.DoubleSide,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false});
const card=(g,wheel)=>{const m=new T.Mesh(cardG,matOf(SH.cardF,{uMap:V(null),uCrop:{value:new T.Vector4(1,1,0,0)},uTone:V(0),uOp:V(1)},wheel));m.frustumCulled=false;g.add(m);return m};
// fill a w x h card: close-ups are cropped to fit, whole pieces never are (the studio grey goes on behind them)
const put=(m,s,x,y,w,h,r=0,o=1,tone=0)=>{const u=m.material.uniforms,a=w/h/.75,q=(a>1)!==!!s.full,sx=q?1:a,sy=q?1/a:1,c=s.c;u.uMap.value=pic(s.f).t;u.uCrop.value.set(sx*c[0],sy*c[1],(1-sx)/2*c[0]+c[2],(1-sy)/2*c[1]+c[3]);u.uOp.value=o;u.uTone.value=tone;m.position.set(x,y,0);m.rotation.z=r;m.scale.set(w,h,1);m.visible=o>.002};
const NS=16,NC=8;
const link=(g,wheel)=>{const b=new T.BufferGeometry(),n=(NS+1)*(NC+1),uv=new Float32Array(n*2),ix=[];for(let i=0;i<=NS;i++)for(let j=0;j<=NC;j++){const k=i*(NC+1)+j;uv[k*2]=i/NS;uv[k*2+1]=j/NC;if(i<NS&&j<NC)ix.push(k,k+NC+1,k+1,k+1,k+NC+1,k+NC+2)}
  b.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));b.setAttribute('uv',new T.BufferAttribute(uv,2));b.setIndex(ix);
  const m=new T.Mesh(b,matOf(SH.linkF,{uTexA:V(null),uTexB:V(null),uCropA:V(null),uCropB:V(null),uEnd:{value:new T.Vector4()},uTones:V2(0,0),uSide:V(0),uHeight:V(1),uPinch:V(.2),uPres:V(1),uPos:V(.5),uOp:V(1)},wheel));m.frustumCulled=false;m.visible=false;m.renderOrder=-1;g.add(m);return m};
// side 0: strand leaves left/right edges, side 1: top/bottom edges
function tie(m,A,B,side,{pres,lag:off=0,pinch,max=1e9,op=1}){
  const ax=A.position.x,ay=A.position.y,dx=B.position.x-ax,dy=B.position.y-ay,len=Math.hypot(dx,dy),ext=side?A.scale.y:A.scale.x,wide=(side?A.scale.x:A.scale.y)*.5,gap=len-ext;
  if(!(m.visible=pres>.001&&gap>0&&gap<=max&&A.visible&&B.visible))return;
  const dir=q=>side?[-Math.sin(q.rotation.z),Math.cos(q.rotation.z)]:[Math.cos(q.rotation.z),Math.sin(q.rotation.z)],a=dir(A),b=dir(B),sa=dx*a[0]+dy*a[1]>=0?1:-1,sb=dx*b[0]+dy*b[1]<0?1:-1;
  a[0]*=sa;a[1]*=sa;b[0]*=sb;b[1]*=sb;const e=ext/2-1,x0=ax+a[0]*e,y0=ay+a[1]*e,x1=B.position.x+b[0]*e,y1=B.position.y+b[1]*e,O=Math.hypot(x1-x0,y1-y0),P=m.geometry.attributes.position;
  for(let i=0;i<=NS;i++){const t=i/NS,t2=t*t,t3=t2*t,p=2*t3-3*t2+1,h=t3-2*t2+t,n=-2*t3+3*t2,k=t3-t2,q=6*t2-6*t,r=3*t2-4*t+1,s=3*t2-2*t,cx=p*x0+h*a[0]*O+n*x1-k*b[0]*O,cy=p*y0+h*a[1]*O+n*y1-k*b[1]*O;let tx=q*x0+r*a[0]*O-q*x1-s*b[0]*O,ty=q*y0+r*a[1]*O-q*y1-s*b[1]*O;const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
    for(let j=0;j<=NC;j++){const w=(j/NC*2-1)*wide/2;P.setXYZ(i*(NC+1)+j,cx-ty*w,cy+tx*w,0)}}
  P.needsUpdate=true;const u=m.material.uniforms,ua=A.material.uniforms,ub=B.material.uniforms,fa=sa>0?0:1,fb=sb>0?1:0;u.uTexA.value=ua.uMap.value;u.uTexB.value=ub.uMap.value;u.uCropA.value=ua.uCrop.value;u.uCropB.value=ub.uCrop.value;u.uTones.value.set(ua.uTone.value,ub.uTone.value);
  u.uEnd.value.set(sa>0?1:0,side?1-fa:fa,sb>0?1:0,side?1-fb:fb);u.uSide.value=side;u.uHeight.value=wide;u.uPinch.value=pinch;u.uPres.value=pres;u.uPos.value=.5+off;u.uOp.value=op}
const mVeil=fx('uniform float uOp;void main(){gl_FragColor=vec4(.78,.78,.788,1.)*uOp;}',{uOp:V(0)},{transparent:true,premultipliedAlpha:true});

/* ================================ SHOP ================================ */
const SP=3.5,ROWS=5,FOV=2*Math.tan(PI/8);
// wide pieces are shown a little larger, so a pair of shorts holds its own next to full-length pants
const BIG=FIT.map(f=>Math.min(1.4,Math.sqrt(.7/f.h)));
const S={x:0,y:0,tx:0,ty:0,vx:0,vy:0,J:0,sel:null,auto:false,yaw:0,rx:0,ry:0,mx:0,my:0,sx:0,sy:0,drag:null,ease:.1,anim:false,k:0,keys:new Set(),trail:0,dy:0};
const eye={z:15},rip={p:3},tr={a:0};let ps=2.476,COLS=7,cells=[],prodZ=3.4,want=null,size='M';
const shopScene=new T.Scene(),shopCam=new T.PerspectiveCamera(45,1,.1,100),tA=new T.WebGLRenderTarget(4,4,flat),tB=new T.WebGLRenderTarget(4,4,flat);
const mTrail=fx(SH.trailF,{tPrev:V(null),uA:V2(.5,.5),uB:V2(.5,.5),uAspect:V(1),uFade:V(.94),uAdd:V(0)}),mLens=fx(SH.lensF,{tDiffuse:V(null),uZoom:V(1)}),mRip=fx(SH.rippleF,{tDiffuse:V(null),uRes:V2(),uC:V2(.5,.5),uP:V(0),uTime:V(0)});
const world3=(f,u)=>new T.ShaderMaterial({vertexShader:SH.worldV,fragmentShader:f,uniforms:u,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false});
const itemM=PIECES.map(()=>world3(SH.itemF,{...pieceU(),uTrail:V(null),uRes:V2(),uShow:V(0),uOp:V(1)})),itemG=new T.PlaneGeometry(.5625,1);
const wall=new T.Mesh(new T.PlaneGeometry(1,1),world3(SH.wallF,{uSp:V(SP),uOp:V(.22),uOff:V2(0,0),uCol:V(new T.Color('#272727'))}));wall.renderOrder=1;wall.position.z=-.5;shopScene.add(wall);
// the product's name, huge and faint behind it
const wc=document.createElement('canvas');wc.width=1024;wc.height=512;const wx=wc.getContext('2d'),wt=new T.CanvasTexture(wc);wt.colorSpace=T.NoColorSpace;const word=new T.Mesh(new T.PlaneGeometry(2,1),world3(SH.wordF,{uMap:V(wt),uOp:V(0),uCol:V(new T.Color('#272727'))}));word.renderOrder=0;word.position.z=-.6;shopScene.add(word);
let wordT=0,wordN=0;const writeWord=()=>{const L=PIECES[S.sel?S.sel.p:X.focused].n,n=wordN++%18;wx.clearRect(0,0,1024,512);wx.fillStyle='#fff';wx.textAlign='center';wx.textBaseline='middle';wx.font='150px DotGothic16, monospace';L.forEach((s,i)=>{const a=s.replace(/[\s‘’]/g,'');wx.fillText(still||n>9?s:[...s].map(c=>/[\s‘’]/.test(c)?c:a[Math.random()*a.length|0]).join(''),512,170+i*172,1000)});wt.needsUpdate=true};
function fillWall(){COLS=phone()?5:7;for(const c of cells)shopScene.remove(c.m);cells=[];for(let i=0;i<COLS;i++)for(let j=0;j<ROWS;j++){const m=new T.Mesh(itemG,itemM[0]);m.renderOrder=2;m.frustumCulled=false;shopScene.add(m);cells.push({m,x:(i-(COLS-1)/2)*SP,y:(j-(ROWS-1)/2)*SP,p:(i+j*4)%PIECES.length})}}
const wallZ=()=>{const w=innerWidth;return w<=480?14:w<=768?12:w<=1024?10:8};
const setItem=(c,p)=>{c.p=p;c.m.material=itemM[p]};
// lens distortion, so a tap lands on what is seen
const warp=(u,v)=>{const a=u-.5,b=v-.5,k=1-.38*(a*a+b*b);return[a*k+.5,b*k+.5]};
const at=(cx,cy)=>{const[u,v]=warp(cx/X.W,1-cy/X.H),h=FOV*eye.z/2;return[(u*2-1)*h*X.W/X.H,(v*2-1)*h]};
const under=(cx,cy)=>{const[a,b]=at(cx,cy),k=c=>ps*BIG[c.p]/2;return cells.find(c=>Math.abs(c.x+S.x-a)<Math.max(k(c)*FIT[c.p].w,.45)&&Math.abs(c.y+S.y-b)<Math.max(k(c)*FIT[c.p].h,.45))};
let slots=[];
function layoutProduct(){const r=$('strip').getBoundingClientRect(),ph=phone(),low=X.H<=520,q=$('bars').getBoundingClientRect();
  slots=[...$('strip').children].map(e=>e.getBoundingClientRect()).filter(e=>e.width>0).map(e=>({x:e.left+e.width/2-X.W/2,y:X.H/2-e.top-e.height/2,w:e.width,h:e.height}));St.on=ph&&r.height>0&&r.width>X.W*.9;St.y=X.H/2-r.top-r.height/2;St.n=r.height;
  const under=ph&&PIECES[S.sel?S.sel.p:X.focused].low?document.querySelector('.col.l').getBoundingClientRect().bottom:0,top=low?50:ph?Math.max($('buy').getBoundingClientRect().bottom,under)+4:72,bot=low?X.H-14:ph?q.top-10:q.top-30,off=ph?.24:.12,p=S.sel?S.sel.p:X.focused,F=FIT[p],k=ps*BIG[p]*X.H/FOV,room=ph||low?X.W*(low?.4:.9):Math.max(240,document.querySelector('.col.r').getBoundingClientRect().left-document.querySelector('.col.l').getBoundingClientRect().right-70),t=X.H*(1-warp(.5,1-top/X.H)[1]),b=X.H*(1-warp(.5+off,1-bot/X.H)[1]),hp=(b-t)*.97;prodZ=Math.max(F.h*k/hp,F.w*k/room);S.dy=(X.H/2-(t+b)/2)*FOV*prodZ/X.H}
const itemPx=()=>ps*BIG[S.sel?S.sel.p:X.focused]/(FOV*prodZ)*X.H;

// a turn starts from the front, the way the photo was taken
const face=()=>{S.yaw=0;S.auto=!still};
function openItem(p,cell,cx=X.W/2,cy=X.H/2){
  if(S.sel){if(S.sel.p===p)return;setItem(S.sel,p);X.focus(p);ripple(cx,cy);paint();layoutProduct();fitLive();face();stop(S);tween(S,{tx:-S.sel.x,ty:-S.sel.y+S.dy},.8,out2);tween(eye,{z:prodZ},.8,out2);wordN=0;return}
  if(!cell){let d=1e9;for(const c of cells)if(c.p===p){const e=Math.hypot(c.x+S.x,c.y+S.y);if(e<d){d=e;cell=c}}}
  S.sel=cell;S.anim=true;S.vx=S.vy=0;S.rx=S.ry=0;face();X.focus(p);paint();layoutProduct();fitLive();setTimeout(()=>S.anim=false,still?0:1300);
  tween(S,{tx:-cell.x,ty:-cell.y+S.dy},1.2,ioE);tween(eye,{z:prodZ},1.2,ioE);ripple(cx,cy);wordN=0;St.cur=St.tgt=0;St.t0=performance.now()+1500;
  $('prod').classList.add('on');$('prod').inert=false;document.body.classList.add('open');document.querySelectorAll('#prod [data-t]').forEach(e=>scramble(e,e.textContent));
  setTimeout(()=>{if(S.sel&&used)$('back').focus({preventScroll:true})},700)}
function closeItem(){if(!S.sel)return;stop(S);S.sel=null;S.tx=S.x;S.ty=S.y;S.anim=true;setTimeout(()=>S.anim=false,still?0:1000);tween(eye,{z:wallZ()},1,ioE);
  $('prod').classList.remove('on');$('prod').inert=true;document.body.classList.remove('open');X.cv.focus({preventScroll:true})}
const ripple=(cx,cy)=>{snd.drop();if(still)return;stop(rip);rip.p=-.1;mRip.uniforms.uC.value.set(cx/X.W,1-cy/X.H);tween(rip,{p:2.5},1.8,out1,()=>rip.p=3)};

/* the phone's photo strip */
const stripL=layer(),stripC=[],stripK=[];for(let i=0;i<11;i++)stripC.push(card(stripL));for(let i=0;i<10;i++)stripK.push(link(stripL));
const St={on:false,y:0,n:78,cur:0,tgt:0,ls:0,lag:0,t0:0,drag:null,v:0};
function drawThumbs(to,dt,op){const p=S.sel?S.sel.p:X.focused,G=photo[p];bendU.uBend.value=0;for(const m of[...stripC,...stripK])m.visible=false;
  if(!St.on)slots.slice(0,4).forEach((s,i)=>put(stripC[i],G[i],s.x,s.y,s.w,s.h,0,op));
  else{const now=performance.now(),q=St.n+6,r=Math.round(St.tgt),was=St.cur;if(!St.drag)St.tgt+=(r-St.tgt)*lag(.1,dt);St.cur+=(St.tgt-St.cur)*lag(.06,dt);if(!St.drag&&!still&&Math.abs(St.cur-r)<.01&&now-St.t0>3000){St.tgt=r+1;St.t0=now}
    const v=(St.cur-was)*q/dt;St.ls+=(Math.min(Math.abs(v)/(q*8),1)-St.ls)*lag(.1,dt);St.lag+=(clamp(-v*.0009,-.4,.4)-St.lag)*(1-Math.exp(-6*dt));const e=q*(1+St.ls*.6),b=Math.round(St.cur),pres=smooth(.02,.22,St.ls);
    for(let i=0;i<11;i++){const k=b+i-5;put(stripC[i],G[mod(k,G.length)],(k-St.cur)*e,St.y,St.n,St.n,0,op)}for(let i=0;i<10;i++)tie(stripK[i],stripC[i],stripC[i+1],0,{pres,lag:St.lag,pinch:6/Math.max(e-St.n,6),op})}
  show(stripL);R.setRenderTarget(to);R.render(px,pxCam)}
{const e=$('strip');let moved=false;e.addEventListener('pointerdown',q=>{moved=false;if(!St.on)return;try{e.setPointerCapture(q.pointerId)}catch(_){}St.drag={x:q.clientX,t:St.tgt}});
  e.addEventListener('pointermove',q=>{const d=St.drag;if(!d)return;const o=q.clientX-d.x;if(Math.abs(o)>5)moved=true;if(moved)snd.drag();St.tgt=d.t-o/(St.n+6);St.t0=performance.now()});
  for(const n of['pointerup','pointercancel'])e.addEventListener(n,()=>{St.drag=null;St.t0=performance.now()});e.addEventListener('click',()=>{if(!moved)openPhotos()});e.addEventListener('keydown',q=>{if(q.key==='Enter'||q.key===' '){q.preventDefault();openPhotos()}})}

/* photos full screen: upward or rightward */
const phL=layer(),phC=[],phK=[];const NP=6;for(let i=0;i<NP;i++){phC.push(card(phL));phK.push(link(phL))} // every piece has six pictures
const Ph={k:0,open:false,cur:0,tgt:0,side:0,sideT:0,gap:0,lag:0,edge:0,tier:0,bend:0,drag:null,v:0};
function openPhotos(){if(Ph.open)return;snd.click();$('photos').showModal();document.body.classList.add('photos');Ph.open=true;Ph.tgt=0;Ph.cur=still?0:5;Ph.edge=Ph.tier=Ph.bend=Ph.gap=0}
const closePhotos=()=>{Ph.open=false;document.body.classList.remove('photos');Ph.drag=null;snd.click()};
$('photos').addEventListener('close',closePhotos);$('phx').onclick=()=>$('photos').close();
$('phs').onclick=e=>{const b=e.target.closest('button');if(!b)return;Ph.sideT=+b.dataset.v;Ph.tgt=Math.round(Ph.tgt);snd.click();for(const q of $('phs').children)q.setAttribute('aria-pressed',q===b)};
{const e=$('photos'),c=q=>Ph.sideT?q.clientX:q.clientY;const pitch=()=>phC[0].scale[Ph.sideT?'x':'y']+50;
  e.addEventListener('pointerdown',q=>{if(q.target.closest('button,.seg'))return;try{e.setPointerCapture(q.pointerId)}catch(_){}Ph.drag={p:c(q),t:performance.now(),x0:q.clientX,y0:q.clientY,far:false};Ph.v=0});
  e.addEventListener('pointermove',q=>{const d=Ph.drag;if(!d)return;const n=c(q),o=(n-d.p)/pitch()*1.25,t=performance.now();d.p=n;Ph.tgt+=o;Ph.v+=(o/Math.max((t-d.t)/1e3,.004)-Ph.v)*.4;d.t=t;if(Math.hypot(q.clientX-d.x0,q.clientY-d.y0)>6)d.far=true;if(d.far)snd.drag()});
  e.addEventListener('pointerup',q=>{const d=Ph.drag;if(!d)return;Ph.drag=null;if(performance.now()-d.t<100)Ph.tgt+=clamp(Ph.v*.15,-2,2);if(!d.far&&Math.abs(q.clientX-X.W/2)>phC[0].scale.x*.6&&Math.abs(q.clientY-X.H/2)>40)e.close()});e.addEventListener('pointercancel',()=>Ph.drag=null);
  e.addEventListener('wheel',q=>{q.preventDefault();Ph.tgt-=(q.deltaX+q.deltaY)*(q.deltaMode===1?.18:.006);snd.drag()},{passive:false});
  e.addEventListener('keydown',q=>{const d={ArrowUp:1,ArrowLeft:1,ArrowDown:-1,ArrowRight:-1}[q.key];if(d){q.preventDefault();Ph.tgt=Math.round(Ph.tgt)+d;snd.drag()}})}
// draws over whatever is in src and returns the target holding the result
function drawPhotos(src,dt){Ph.k+=((Ph.open?1:0)-Ph.k)*(1-Math.exp(-dt*(still?60:7)));if(Ph.k<.004&&!Ph.open){Ph.k=0;return src}if(Ph.k>.995)Ph.k=1;
  const r=Math.round(Ph.tgt),was=Ph.cur;if(!Ph.drag)Ph.tgt+=(r-Ph.tgt)*lag(.1,dt);Ph.cur+=(Ph.tgt-Ph.cur)*lag(touch?.12:.05,dt);Ph.side+=(Ph.sideT-Ph.side)*lag(.08,dt);
  const h=Math.min(X.H*(phone()?.7:.6),X.W*(phone()?.78:.5)/.75),w=h*.75,s=Ph.side,pv=h+50+Ph.gap,ph=w+50+Ph.gap,v=(was-Ph.cur)*(s>.5?ph:pv)/dt,av=still?0:Math.abs(v),to=(a,b,u,d)=>a+(b-a)*(1-Math.exp(-(b>a?u:d)*dt));
  Ph.edge=to(Ph.edge,av>20?1:0,10,2.5);Ph.tier=to(Ph.tier,X.tier(av),10,2.5);Ph.bend=to(Ph.bend,Math.min(av*.06,300),8,4);Ph.gap=to(Ph.gap,Math.min(av*.04,120),8,4);Ph.lag+=(clamp(v*.00008,-.4,.4)-Ph.lag)*(1-Math.exp(-6*dt));bendU.uBend.value=Ph.bend;
  const G=photo[S.sel?S.sel.p:X.focused];phC.forEach((m,i)=>{const a=mod(-i-Ph.cur+NP/2,NP)-NP/2;put(m,G[i%G.length],-a*ph*s,a*pv*(1-s),w,h,0,Ph.k)});
  const side=s>.5?0:1,pres=Math.abs(s-Ph.sideT)>.02?0:smooth(.35,2,Ph.tier),g=(side?pv:ph)-(side?h:w);phK.forEach((m,i)=>tie(m,phC[i],phC[(i+1)%NP],side,{pres,lag:Ph.lag,pinch:50/Math.max(g,50),max:g+4,op:Ph.k}));
  mVeil.uniforms.uOp.value=Ph.k;pass(mVeil,src);show(phL);R.setRenderTarget(src);R.render(px,pxCam);bendU.uBend.value=0;
  const e=ss(clamp(Ph.edge,0,1));return e>.001?edgeBlur(src,{k:e,tier:Ph.tier,band:s>.5?[0,0,.225,.225]:[.225,.225,0,0]}):src}

/* what the product page says */
const li=t=>{const e=document.createElement('li');e.textContent=t;return e},shut=P=>P.sold?'SOLD OUT':P.price?'':'NOT ON SALE YET';
function say(){const P=PIECES[S.sel?S.sel.p:X.focused];$('pull').textContent=live.sets[P.w]?P.id==='thorn-cuff'?'TAP TO SWING IT':'TAP TO PULL THE CLOTH':'TAP FOR LIVE 3D'}
function paint(){const P=PIECES[S.sel?S.sel.p:X.focused],no=shut(P),wash=!!P.wash;if(!P.sizes.includes(size))size=P.sizes[P.sizes.length>1?P.sizes.indexOf('M'):0];
  $('prod').setAttribute('aria-label',TITLE(P));$('pn').textContent=P.name;$('pw').textContent=P.wash||'';$('pw').hidden=!wash;$('pp').textContent=CASH(P);$('ps').textContent=P.sold?'Sold out':'';$('ps').hidden=!P.sold;$('pd').textContent=P.line;$('pm').replaceChildren(...P.specs.slice(0,2).flatMap((t,i)=>i?[document.createElement('br'),t]:[t]));
  $('size').replaceChildren(...P.sizes.map(v=>{const b=document.createElement('button');b.type='button';b.dataset.v=v;b.textContent=v;b.setAttribute('aria-pressed',v===size);return b}));$('fit').hidden=!wash;
  $('washes').hidden=!wash;$('wash').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===P.id));$('buy').disabled=!!no;$('buy').textContent=no||'BUY NOW';
  $('dn').textContent=TITLE(P);$('dt').textContent=P.say;$('mt').replaceChildren(...P.specs.map(li));$('order').textContent=`${TITLE(P)}, ${P.sizes.length>1?'size '+size:'one size'}, ${CASH(P)}.`;say()}
$('size').onclick=e=>{const b=e.target.closest('button');if(!b)return;size=b.dataset.v;snd.click();paint();[...$('size').children].find(q=>q.dataset.v===size).focus()};
$('wash').onclick=e=>{const b=e.target.closest('button');if(b)X.go('shop-'+b.dataset.v,true)};
$('back').onclick=()=>X.go('shop',true);$('bars').onclick=()=>X.go('cloth-'+PIECES[X.focused].id);
const sheet=k=>{snd.click();for(const s of $('sheet').querySelectorAll('section'))s.hidden=s.dataset.k!==k;$('sheet').setAttribute('aria-label',k);$('sheet').showModal();$('sheet').scrollTop=0};
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>sheet(b.dataset.open));$('sheetx').onclick=()=>$('sheet').close();
// measured on the 3D model, in centimetres
const cm=[['Waist',94],['Hip',119],['Thigh',81],['Knee',79],['Hem',77],['Length',110]];
const table=inch=>{$('units').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',!!i===inch));$('chart').replaceChildren(...cm.map(([n,v])=>{const r=document.createElement('tr'),a=document.createElement('th'),b=document.createElement('td');a.scope='row';a.textContent=n;b.textContent=inch?(v/2.54).toFixed(1)+' in':v+' cm';r.append(a,b);return r}))};
$('units').onclick=e=>{const b=e.target.closest('button');if(b){snd.click();table(b.dataset.u==='in')}};table(false);

const shop={
  enter(item){fillWall();Object.assign(S,{x:0,y:0,tx:0,ty:0,vx:0,vy:0,sel:null,drag:null,anim:false});for(const c of cells)setItem(c,c.p);tws.clear();rip.p=3;Ph.k=0;this.size();eye.z=still?wallZ():15;tween(eye,{z:wallZ()},item>=0?1:2.5,io3);want=item>=0?item:null;if(want!==null)setTimeout(()=>{if(want!==null&&X.page==='shop'&&!S.sel)openItem(want);want=null},still?0:950)},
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
    const hw=COLS*SP/2,hh=ROWS*SP/2,vh=FOV*eye.z/2,vw=vh*X.W/X.H,seen=new Set();
    for(const c of cells){if(!S.sel){if(c.x+S.x>hw)c.x-=hw*2;else if(c.x+S.x<-hw)c.x+=hw*2;if(c.y+S.y>hh)c.y-=hh*2;else if(c.y+S.y<-hh)c.y+=hh*2}
      const me=S.sel===c,o=S.sel&&!me?1+S.k*.5:1,a=(c.x+S.x)*o,b=(c.y+S.y)*o,k=ps*BIG[c.p];c.m.position.set(a,b,0);c.m.scale.setScalar(k);c.m.rotation.y=still?0:Math.sin(S.J*1.6+c.x*1.7+c.y*2.3)*.26*(me||!S.sel?1-S.k:1);c.m.visible=Math.abs(a)-k*.3<vw&&Math.abs(b)-k*.4<vh;if(c.m.visible)seen.add(c.p)}
    if(!full){
      const t=mTrail.uniforms,show=S.sel&&!S.anim;S.trail*=Math.pow(.94,f);t.uAdd.value=show&&S.hot?1:0;if(S.hot&&show)S.trail=1;t.uFade.value=Math.pow(.94,f);S.hot=false;const on=S.trail>.02;
      if(S.sel){const p=S.sel.p;S.rx+=(S.sy*.3-S.rx)*z;S.ry+=(S.sx*.4-S.ry)*z;if(!lv.mix)S.yaw=0;else if(S.auto&&lv.mix===1&&!S.drag)S.yaw+=dt*.32;liven(p,dt,!S.anim,{yaw:S.yaw+S.ry,up:TILT(PIECES[p])+S.rx,mesh:on})}
      // pointer trail over the product
      if(on){t.tPrev.value=tA.texture;pass(mTrail,tB);t.tPrev.value=tB.texture;const a=t.uAdd.value;t.uAdd.value=0;t.uFade.value=1;pass(mTrail,tA);t.uAdd.value=a}
      for(const p of seen){const U=itemM[p].uniforms,me=S.sel&&S.sel.p===p;wear(U,p);if(!me)U.uMix.value=0;U.uOp.value=me?1:1-S.k;U.uShow.value=on&&me?1:0;U.uTrail.value=tA.texture}
      wall.material.uniforms.uOff.value.set(S.x,S.y);word.visible=S.k>0;if(word.visible){word.material.uniforms.uOp.value=.09*S.k;const a=Math.min(vw*2*(phone()?1.1:.62),1.5*vh*2);word.scale.setScalar(a/2);word.position.y=S.dy;if(!still&&now-wordT>.07||!wordN){wordT=now;writeWord()}}
      shopCam.position.set(0,0,eye.z);pass(mGround,rtScene);R.setRenderTarget(rtScene);R.render(shopScene,shopCam)}
    else pass(mGround,rtScene);
    let cur=rtScene;const flip=()=>cur===rtScene?rtB:rtScene;
    if(!full){const e=ss(clamp(fxs.edge,0,1));if(e>.001)cur=edgeBlur(cur,{k:e,tier:fxs.tier,band:[.3,.3,.3,.3]});mLens.uniforms.tDiffuse.value=cur.texture;mLens.uniforms.uZoom.value=1-S.k;let to=flip();pass(mLens,to);cur=to;
      if(S.k>.01)drawThumbs(cur,dt,smooth(.5,1,S.k))}
    cur=drawPhotos(cur,dt);
    if(rip.p<2.5&&!full){const u=mRip.uniforms;u.tDiffuse.value=cur.texture;u.uP.value=rip.p;u.uTime.value=now;const to=flip();pass(mRip,to);cur=to}
    return cur},
  down(e){S.drag={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,yaw:S.yaw,far:false};if(!S.sel)S.vx=S.vy=0;this.seen(e,true)},
  seen(e,jump){S.mx=(e.clientX/X.W*2-1)*.5;S.my=(1-e.clientY/X.H*2)*.5;const[u,v]=warp(e.clientX/X.W,1-e.clientY/X.H),t=mTrail.uniforms;t.uA.value.copy(jump||!S.trail?{x:u,y:v}:t.uB.value);t.uB.value.set(u,v);S.hot=true},
  move(e){this.seen(e);const d=S.drag;if(!d||d.id!==e.pointerId)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>5)d.far=true;if(S.sel){if(d.far&&!S.anim){stop(S);S.auto=false;S.yaw=d.yaw+(e.clientX-d.x)*.011}return}
    const k=.005*(e.pointerType==='touch'&&phone()?1.3*eye.z/8:eye.z/8),a=(e.clientX-d.lx)*k,b=-(e.clientY-d.ly)*k;S.tx+=a;S.ty+=b;S.vx=a;S.vy=b;d.lx=e.clientX;d.ly=e.clientY;if(d.far)snd.drag()},
  up(e){const d=S.drag;if(!d||d.id!==e.pointerId)return;S.drag=null;if(d.far||e.type!=='pointerup')return;const c=under(e.clientX,e.clientY);if(S.sel){if(c!==S.sel&&!S.anim)X.go('shop',true)}else if(c){S.hit=c;S.hx=e.clientX;S.hy=e.clientY;X.go('shop-'+PIECES[c.p].id)}},
  wheel(e){if(S.sel)return;const k=(e.deltaMode===1?16:1)*.005;S.tx-=e.deltaX*k;S.ty+=e.deltaY*k;S.vx=S.vy=0;snd.drag()},
  key(e,down){const k=e.key.toLowerCase();if(!down){S.keys.delete(k);return false}if(k==='escape'&&S.sel){X.go('shop',true);return true}if(S.sel){const d={arrowleft:1,arrowright:-1}[k];if(d&&!e.target.closest('#prod')){S.auto=false;S.yaw-=d*.25;return true}return false}
    if(k==='enter'&&e.target===X.cv){let b=null,n=1e9;for(const c of cells){const q=Math.hypot(c.x+S.x,c.y+S.y);if(q<n){n=q;b=c}}S.hit=b;S.hx=S.hy=undefined;X.go('shop-'+PIECES[b.p].id);return true}
    if(/^(arrow(up|down|left|right)|[wasd])$/.test(k)){S.keys.add(k);return true}return false},
  blur(){S.keys.clear();S.drag=null},say,S,Ph,St,get cells(){return cells}};

/* ============================= PLAYGROUND ============================= */
const N=16,wheelL=layer(),slideL=layer(),wc_=[],wk=[],sl=[],gp=[];
for(let i=0;i<N;i++)wc_.push(card(wheelL,true));for(let i=0;i<N;i++)wk.push(link(wheelL,true));for(let i=0;i<7;i++)sl.push(card(slideL));
const gapM=new T.ShaderMaterial({vertexShader:SH.flatV,fragmentShader:SH.gapF,uniforms:{uCore:V(0),uGlow:V(0),uGap:V(0),uW:V(1)},transparent:true,premultipliedAlpha:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false});
for(let i=0;i<6;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1),gapM);m.frustumCulled=false;m.renderOrder=5;slideL.add(m);gp.push(m)}
const Q={cur:0,tgt:0,sp:0,ls:0,drag:null,keyT:0,boost:0,intro:false,grid:0,gridT:0,seen:0,vis:1,f:0,b:0,dir:1,s:0,lag:0,e:0,out:-1,name:-1},fly={x:0,y:0,r:0,k:1};let base=[],rest=0,D={};
const measure=()=>{const ph=phone(),k=Math.min(1,(X.H-(ph?300:190))/2/(ph?178:350));D={ph,R:(ph?150:300)*k,w:(ph?38:70)*k,h:(ph?57:100)*k,gap:(ph?80:160)*k,slide:X.W*(ph?.8:.45)}};
const wake=()=>{Q.seen=performance.now()};
const title=n=>{if(n===Q.name)return;Q.name=n;scramble($('word'),n)};
const nudge=d=>{Q.intro=false;Q.tgt=Math.round(Q.tgt)+d;Q.boost=performance.now()+700;snd.drag();wake()};
function pick(i){if(Q.out>=0)return;Q.out=i;snd.click();const b=base[i],big=Math.min(X.H*.56/D.h,X.W*.62/D.w);Object.assign(fly,{x:b.x,y:b.y,r:b.r,k:1});const r=Math.round(b.r/TAU)*TAU;const[p,j]=WHEEL[i];X.focus(p);title(`${PIECES[p].name} / ${PIECES[p].ph[j][3]}`.toUpperCase());$('title').style.top=X.H/2+D.h*big/2-30+'px';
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
    pass(mGround,rtScene);const e=1+Q.ls,c0=Math.round(-Q.cur);if(!busy)title(big[mod(c0,big.length)].n);
    if(Q.vis>0){sl.forEach((m,i)=>{const k=c0+i-3;put(m,big[mod(k,big.length)],(k+Q.cur)*w*e,0,w+2,X.H,0,Q.vis*.8,mod(k,2))});const g=w*(e-1),core=smooth(0,6,g)*Q.vis,glow=smooth(0,140,g)*Q.vis,W=g+70*12+8;gapM.uniforms.uCore.value=core;gapM.uniforms.uGlow.value=glow;gapM.uniforms.uGap.value=g;gapM.uniforms.uW.value=W;
      gp.forEach((m,i)=>{m.visible=core>.001;m.position.set((c0+i-3+.5+Q.cur)*w*e,0,0);m.scale.set(W,X.H*1.3,1)});show(slideL);R.setRenderTarget(rtScene);R.render(px,pxCam)}
    const s=Q.grid,tot=N*D.gap,turn=Q.cur*w,line=D.ph?-X.H/4:-Math.min(260,X.H*.30);
    for(let i=0;i<N;i++){const a=i*TAU/N+turn*.0015,gx=mod(i*D.gap+turn*.5,tot)-tot/2,x=Math.cos(a)*D.R,y=-Math.sin(a)*D.R,b={x:x+(gx*(1+Math.abs(Q.s)*.6*D.w/D.gap)-x)*s,y:y+(line-y)*s,r:-(mod(a+PI/2+PI,TAU)-PI)*(1-s)},o=WHEEL[i],rt=wide[o[0]][o[1]],m=wc_[i];base[i]=b;
      if(i===Q.out){put(m,rt,fly.x,fly.y,D.w*fly.k,D.h*fly.k,fly.r,1,i%2);m.renderOrder=10}else{put(m,rt,b.x,b.y,D.w,D.h,b.r,1,i%2);m.renderOrder=0}}
    const pres=smooth(.35,2,fxs.tier);wk.forEach((m,i)=>{const j=(i+1)%N;if(i===Q.out||j===Q.out)m.visible=false;else tie(m,wc_[i],wc_[j],0,{pres,lag:Q.lag,pinch:.175,max:D.gap*2})});show(wheelL);R.setRenderTarget(rtScene);R.render(px,pxCam);
    const want=busy?0:Math.min(av/600,1);Q.e+=(want-Q.e)*(1-Math.exp(-(want>Q.e?10:2.5)*dt));if(Q.e<.001)Q.e=0;return Q.e>0?edgeBlur(rtScene,{k:Q.e,max:64,chroma:18,curve:1,band:[0,0,.3,.3]}):rtScene},
  down(e){if(Q.out>=0)return;Q.intro=false;Q.drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:Q.tgt,axis:null,far:false};wake()},
  move(e){const d=Q.drag;if(!d||d.id!==e.pointerId)return;let o=e.clientX-d.x;if(e.pointerType==='touch'){const y=e.clientY-d.y;if(!d.axis&&Math.max(Math.abs(o),Math.abs(y))>8)d.axis=Math.abs(y)>Math.abs(o)?'y':'x';if(d.axis==='y')o=y;if(D.ph)o*=1.4}if(Math.abs(o)>5){d.far=true;snd.drag()}Q.sp=o*.001;Q.tgt=d.t+o*.005;wake()},
  up(e){const d=Q.drag;if(!d||d.id!==e.pointerId)return;Q.drag=null;wake();if(e.type!=='pointerup'||d.far)return;const x=e.clientX-X.W/2,y=X.H/2-e.clientY,pad=touch?6:0;for(let i=0;i<N;i++){const b=base[i],c=Math.cos(-b.r),s=Math.sin(-b.r),u=x-b.x,v=y-b.y;if(Math.abs(u*c-v*s)<D.w/2+pad&&Math.abs(u*s+v*c)<D.h/2+pad){pick(i);return}}},
  wheel(e){if(Q.out>=0||Q.drag)return;const o=-(e.deltaX+e.deltaY)*(e.deltaMode===1?30:1)*.5;Q.intro=false;Q.tgt+=o*.001*(Math.abs(o)<60?1:2.4);Q.sp=o*75e-5;snd.drag();wake()},
  key(e,down){if(!down)return false;const d={ArrowLeft:1,a:1,ArrowRight:-1,d:-1,' ':-1}[e.key];if(!d||Q.out>=0||(e.key===' '&&e.target!==X.cv))return false;const n=performance.now();if(n-Q.keyT>=200){Q.keyT=n;nudge(d)}return true},
  blur(){Q.drag=null},Q,pick};
return{shop,playground,photo,wide,near,busy:()=>X.page==='shop'?!!S.drag||S.anim:X.page==='playground'}};
