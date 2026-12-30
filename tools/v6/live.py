# Builds v6/live.js out of the live page's engine.js: python3 live.py engine.js live.js
# It takes the engine's own code for loading, cloth, light and hand, and swaps the page around it for v6's.
# If engine.js no longer has a part this needs, it stops and says which, and nothing is written.
import re,sys
L=open(sys.argv[1],encoding='utf8').read().split('\n')
class Str(str):
    def replace(s,a,b,n=-1):
        if a not in s:raise SystemExit('engine.js changed, tools/v6/live.py needs a look. Not found: '+a[:160])
        return Str(str.replace(s,a,b,n))
def find(s,a=0):
    for i in range(a,len(L)):
        if L[i].startswith(s):return i
    raise SystemExit('engine.js changed, tools/v6/live.py needs a look. No line starts with: '+s)
head='''/* live.js : your clothes in live 3D, drawn into whatever picture the page asks for.
   This is the v5.1 engine (engine.js) without its own canvas and page logic: main.js lends it a renderer.
   shot() draws one piece into a texture, hold()/tick() run the piece you can grab.
   Each .bin is gzip: [uint32 header length][JSON header][planar delta-coded arrays]. Light was path traced in Blender and
   stored per vertex. cloth.js moves a coarse cage; the vertex shader hangs every detailed vertex on three cage points. */
const LIVE=(R,cv,still,resting,on)=>{
const T=THREE,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10)};
const PANTS=w=>w==='black'||w==='grey',S={strap:true,worn:1,who:'w'};   // worn: 0 empty on its rail, 1 filled out, 2 somebody you can't see wears it on the concrete (walk.js). who: a woman (w) or a man (m), body.js
let st=null,sim=null,dirty=0,vw=1,vh=1;const tellUI=()=>on.state(sim),mesh={value:0},HOME=[0,0,0],walker=s=>s&&s.walker&&s.walker.phase?s.walker:null,place=()=>{const w=walker(sim);return w?w.at:HOME};
const dimOf=(a,l)=>{const m=[0,0,0];for(let i=0;i<a.length;i++)m[i%3]+=(a[i]/255)**2;return new T.Vector3(...m.map(v=>v/(a.length/3)*1.6/(l||1)*.34))};
const scene=new T.Scene(),cam=new T.PerspectiveCamera(20,1,.1,30),tl=new T.TextureLoader();'''.split('\n')
a=find('const tex=');b=find('/* load + decode */')
core='\n'.join(L[a:b])
c=find('const undelta=');d=find('const EX=')
dec='\n'.join(L[c:d])
load='''
/* load + decode */
const sets={},pending={},sims={},prog={},lost={},used=[];
async function get(w){
  const r=await fetch(vf(PANTS(w)?w+'.bin':`m/${w}.bin`));if(!r.ok)throw Error('file '+r.status);
  const rd=r.body.getReader(),parts=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;prog[w]=Math.min(.99,n/BYTES[w])}
  return new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}'''
want=L[find('const EX=')]+'''
const idle=()=>new Promise(r=>{const f=()=>resting()?r():setTimeout(f,60);f()});   // unpack a piece while the page is resting, so dragging never catches
// somebody gets in and the cloth comes to rest before anybody sees it, a few steps at a time
const settle=async(s,n)=>{if(s.p.rigid)return;s.calm=true;for(let i=0;i<n;i++){s.step(1/60);if(i%6===5)await idle()}s.calm=still};
const want=w=>{if(sets[w])return Promise.resolve(sets[w]);if(pending[w]||(lost[w]||0)>2)return pending[w];if(Worn.has(w))Worn.early(w);return pending[w]=get(w).then(async b=>{await Folds.load(w);await idle();const G=build(w,b,await Cloth.make());G.visible=false;scene.add(G);belt(G);const s=sims[w];if(Worn.has(w))Worn.sew(w,G,s);s.loose=0;s.todo=0;await settle(s,160);if(s.me){s.dress('m',true);await settle(s,150);s.dress('w',true);await settle(s,30)}/* both know how it lies on them before anybody looks */if(Folds.has(w))await Folds.dress(w,G,s);if(Worn.has(w)){await idle();await Worn.open(w,s,R)}prog[w]=1;sets[w]=G;touchSet(w);on.ready(w);return G}).catch(e=>{console.warn(e);pending[w]=null;lost[w]=(lost[w]||0)+1;prog[w]=0})};
// three pieces stay unpacked; the ones before that give their memory back and load again when needed
const drop3=w=>{const G=sets[w],s=sims[w];if(Worn.has(w))Worn.close(w,s);scene.remove(G);shScene.remove(s.cage);for(const m of G.children){m.geometry.dispose();for(const u of['bp','bq','br','bt','photo','inner','atl','clr','fd','fn','fw','atp'])if(m.material.uniforms[u]&&m.material.uniforms[u].value)m.material.uniforms[u].value.dispose();m.material.dispose()}delete sets[w];delete sims[w];pending[w]=null;prog[w]=0};
const touchSet=w=>{const i=used.indexOf(w);if(i>=0)used.splice(i,1);used.push(w);for(const v of used.slice(0,-3))if(v!==(st&&st.w)&&sets[v]){used.splice(used.indexOf(v),1);drop3(v)}};'''
e=find('function belt(G)');f=find('/* ---------- camera and hand')
mid='\n'.join(x for x in L[e:f] if not x.startswith(('const wash=','const ground=')))
g=find('const fit=');h=find('function pass(w,c)')
camsec='\n'.join(x for x in L[g:h] if x.strip())
draw='''function pass(w,to,floorOn){const s=sims[w];for(const k in sets){sets[k].visible=k===w;sims[k].cage.visible=k===w}uni.ex.value=EX[w]||1;uni.loose.value=s.loose||0;ride(s);if(s.folds&&s.folds.draw)s.folds.draw(R);floor.visible=!!floorOn;if(floorOn)shadow();R.setRenderTarget(to);R.setClearColor(0,0);R.clear();R.render(scene,cam)}
/* one piece into a picture. o.y turn, o.p tilt, o.h how much of the picture's height the piece fills, o.mesh the simulated threads */
const wire=new T.ShaderMaterial({wireframe:true,vertexShader:`void main(){vec4 e=viewMatrix*modelMatrix*vec4(position,1.);e.z+=.02;gl_Position=projectionMatrix*e;}`,fragmentShader:`void main(){gl_FragColor=vec4(vec3(.92),1.);}`});
const box=w=>{const s=sims[w];if(!s.box){if(s.p.rigid)s.box=[-s.r,s.r,s.base,s.base+s.top];else{const b=[9,-9,9,-9],X=s.X;for(let i=0;i<s.ns;i++){b[0]=Math.min(b[0],X[i*3]);b[1]=Math.max(b[1],X[i*3]);b[2]=Math.min(b[2],X[i*3+1]);b[3]=Math.max(b[3],X[i*3+1])}for(const k of[2,3])b[k]+=s.lift||0;s.box=b}}return s.box};
function shot(w,to,o){if(!sets[w])return false;const s=sims[w],b=box(w),tn=Math.tan(Math.PI/18),d=(b[3]-b[2])/o.h/2/tn,cp=Math.cos(o.p),cy=(b[2]+b[3])/2,cx=s.p.rigid?0:(b[0]+b[1])/2*Math.cos(o.y);
  cam.clearViewOffset();cam.aspect=to.width/to.height;cam.updateProjectionMatrix();cam.position.set(cx+Math.sin(o.y)*cp*d,cy+Math.sin(o.p)*d,Math.cos(o.y)*cp*d);cam.lookAt(cx,cy,0);cam.updateMatrixWorld();
  mesh.value=o.mesh?1:0;pass(w,to,false);if(o.mesh&&!s.p.rigid){const m=s.cage,a=m.material;m.material=wire;for(const k in sims)sims[k].cage.visible=k===w;R.render(shScene,cam);m.material=a}mesh.value=0;return true}
/* keep a piece breathing while it is on show, without anyone holding it */
let acc2=0;const breathe=(w,dt)=>{const s=sims[w];if(!s)return;acc2=Math.min(acc2+dt,.034);if(s.todo>0){const k=Math.min(s.todo,3);s.calm=true;for(let i=0;i<k;i++)s.step(1/60);s.calm=still;s.todo-=k;s.push()}let n=0;while(acc2>=1/60&&n<2){s.step(1/60);acc2-=1/60;n++}if(n)s.push()};'''
WEAR='''  wear(v){if(!sim||v===S.worn||v===0&&sim.p.rigid)return;const was=S.worn,s=sim;S.worn=v;s.grab=null;hand=null;
if(v===2){front();const w=s.walker&&(s.p.rigid||s.walker.phase||s.walker.who===S.who)?s.walker:s.walker=s.p.rigid?new Fall(s):new Walker(s,st.w,S.who);w.start(...from_())}
    else{const w=s.walker&&s.walker.phase?s.walker:null;if(w)w.leave(v===1);else if(v===1&&!s.body){s.body=true;s.hang()}else s.body=v===1}state()},
  // a woman or a man. On the concrete the one jumps up and the other comes down, filled out the shape changes, empty there is nobody
  who(v){if(v===S.who)return;S.who=v;const s=sim,w=walker(s);if(s&&s.me){if(w&&S.worn===2){front();w.swap(v,from_())}else if(w)w.next=v;else if(still||S.worn!==1)clean(s,v);else s.dress(v)}state()},
'''
# who is inside: body.js knows the shapes
assert dec.count("const sim=new Cloth(H,buf,B,wm)")==1;dec=dec.replace("const sim=new Cloth(H,buf,B,wm)","H.phys.form=Body.form(w,'w')||H.phys.form;const sim=new Cloth(H,buf,B,wm)")
# worn.js (v5.2's folds and leather) asks for the name of every part and for the places where it hangs
for x,y in(("let k=0;\n   sim.poses.push(","let k=0;g.userData.poses=P;\n   sim.poses.push("),("m.frustumCulled=false;m.userData.g=p.group;","m.frustumCulled=false;m.userData.g=p.group;m.userData.name=p.name;"),("m.userData.g=p.group||'main';","m.userData.g=p.group||'main';m.userData.name=p.name;")):
    if dec.count(x)!=1:raise SystemExit('engine.js changed, tools/v6/live.py needs a look. Not found once: '+x)
    dec=dec.replace(x,y)
i=find('const ray=new T.Raycaster()');j=find('/* ---------- moving the canvas')
hand=Str('\n'.join(L[i:j])).replace("free=()=>!!(st&&st.play&&st.play())","free=()=>!!st")
for q in ["cv.style.cursor='ns-resize';","cv.style.cursor='grabbing';","cv.style.cursor='';"]:hand=hand.replace(q,'')
hand=hand.replace("if(!sim||sim.tween)return -1;","if(!sim||sim.tween||walker(sim)&&walker(sim).busy)return -1;").replace("if(!sim||!sim.p.zip||!free())return false;","if(!sim||!sim.p.zip||!free()||walker(sim)&&walker(sim).busy)return false;")
# nothing falls: a pull is only ever so strong. The finger's own place is kept apart (r), leash() turns it into a pull
hand=hand.replace("else{const i=g.i[0]*3,x=s.x,X=s.X;/* top edge lifted back to where it hung: hook it on */if(!s.held&&X[i+1]>.86*s.top&&x[i+1]>.9*s.top){s.body=S.full;s.hang()}}setTimeout(state,0)","setTimeout(state,0)").replace("sim.take(i,[hit.x,hit.y,hit.z],h);","sim.take(i,[hit.x,hit.y,hit.z],h);sim.grab.tame=true;sim.grab.r=[hit.x,hit.y,hit.z];").replace("const t=sim.grab.t;","const t=sim.grab.r;")
a=hand.index('  drop(){');b=hand.index('  zip(){');hand=Str(hand[:a]+WEAR+hand[b:]).replace("strap(){setStrap(!S.strap)},floor(){setFloor(!ground())},","strap(){setStrap(!S.strap)},")
hand=hand.replace("if(!o){if(e.pointerType==='mouse')cv.style.cursor=st&&st.link?'pointer':over(e)>=0?'grab':'ew-resize';return}","if(!o)return;").replace(";if(tap&&st&&st.link)st.link()","")
hand=hand.replace("cv.addEventListener('pointerdown',e=>{moved=0;","cv.addEventListener('pointerdown',e=>{if(!st||e.button>0)return;moved=0;").replace("cv.addEventListener('pointermove',e=>{\n","cv.addEventListener('pointermove',e=>{if(!st)return;\n").replace("const up=e=>{","const up=e=>{if(!st)return;").replace("if(!e.ctrlKey&&!e.metaKey||!free())return;","if(!free())return;").replace("Math.exp(-e.deltaY*.01)","Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015))").replace("cv.addEventListener('keydown',e=>{const k=","cv.addEventListener('keydown',e=>{if(!st)return;const k=")
k=find('function posed(s,q)');m=find('function frame(t)')
look=Str('\n'.join(L[k:m])).replace("C.ox=q.ox||0;C.oy=q.oy||0;","C.ox=q.ox||0;C.oy=q.oy||0;{const w=walker(s),a=w?w.k:0;if(w&&!w.rigid)C.h+=s.lift-s.base;if(a){const b=box(st.w),P=w.shots(Math.max(-b[0],b[1]),clamp(w.up+s.top-s.top/.42,0,.04),cam.aspect<.8),i=Math.min(P.length-2,Math.floor(w.near)),n=w.near-i,A=seen_(P[i]),B=seen_(P[i+1]);C.h=mix(C.h,mix(A.h,B.h,n)+w.sky,a);C.z*=Math.pow(mix(A.z,B.z,n)*eye.z/C.z,a);C.p=mix(C.p,mix(A.p,B.p,n)+eye.p,a)}}").replace("const f=ease(follow.on);C.x=follow.x*f;C.k=follow.k*f;C.h=mix(C.h,follow.h,f);C.p=mix(C.p,Math.max(C.p,.26),f)}","}")
look=Str(re.sub(r'\nfunction watch\(s,dt\)\{.*','',look)).replace("const z=(by(st.id).z||1);","const z=st.z||1;").replace("LOOK[st.id].wk||1","st.wk||1").replace("*eye.z;C.ox","*eye.z*(st.room||1);C.ox")
tail='''/* on the slab: how high and how close the camera has to be so that everything in q.see [side, height, towards you] is in the free part of the picture */
const seen_=q=>{const tn=Math.tan(cam.fov*Math.PI/360),hp=2*tn*Math.max(1.36/2/tn*1.08,1.02/2/tn/cam.aspect),H=(st.fh||.8)*hp*.97,W=(st.fw||1)*hp*cam.aspect*.95,c=Math.cos(q.p),n=Math.sin(q.p);let h=.6,z=1;
  for(let i=0;i<8;i++){const D=hp/2/tn/z;let a=9,b=-9,u=0;for(const[x,y,t]of q.see){const k=D/(D-(y-h)*n-t*c),v=((y-h)*c-t*n)*k;a=Math.min(a,v);b=Math.max(b,v);u=Math.max(u,x*k)}h+=(a+b)/2;z=Math.min(H/(b-a),W/2/u)}return{h,z,p:q.p}};
// whoever comes down starts a little to the side, seen from where you are, and walks to the middle
const front=()=>{spinV=0;user.y=Math.round(user.y/Math.PI/2)*Math.PI*2;user.p=0;user.z=1},from_=()=>[cam.aspect>1?.24:.07,C.y-eye.y+user.y,still];
const leash=s=>{const g=s.grab;if(!g||!g.r)return;if(s.p.rigid){const h=walker(s)&&walker(s).lie||s.home(),d=g.r.map((v,c)=>v-h[c]),l=Math.hypot(...d),k=Math.min(1,.40/(l||1));for(let c=0;c<3;c++)g.t[c]=h[c]+d[c]*k;return}
  const a=g.i[0]*3,m=(s.p.tug||.11)*.92,d=[0,1,2].map(c=>g.r[c]+g.d[c]-s.x[a+c]),l=Math.hypot(...d),k=Math.min(1,m/(l||1));for(let c=0;c<3;c++)g.t[c]=s.x[a+c]-g.d[c]+d[c]*k};
/* the piece in your hands: hold(w) takes it, tick() moves and draws it, let_() puts it back */
let ms=6,acc=0,oldY;
const clean=(s,who)=>{if(s.walker&&s.walker.phase)s.walker.reset();if(s.me)s.dress(who,true);const n=s.me&&!s.me.lay;fresh(s);if(n)s.todo=120};
const hold=(w,o)=>{let_();st={w,...o};user.y=user.p=0;user.z=1;Object.assign(eye,{y:0,p:0,z:1});spinV=0;look=null;S.worn=1;oldY=undefined;if(sims[w])clean(sims[w],S.who);if(!S.strap)setStrap(true);fu.k.value=0;tellUI()};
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
};'''
out=Str('\n'.join(head+[core]+load.split('\n')+[dec,want,mid,'/* ---------- camera and hand ---------- */',camsec,draw,hand,look,tail]))
# the mesh view, in every fabric and in the silver
n1="void main(){vec3 n=normalize(vN),v=normalize(vV);if(!gl_FrontFacing)n=-n;vec3 vc=vC;float fz=1.;"
assert out.count(n1)==1;out=out.replace(n1,"uniform float mesh;"+n1+"if(mesh>.5){gl_FragColor=vec4(vec3(.055+.42*pow(1.-abs(dot(n,v)),1.6)),1.);return;}")
n2="on:o.on||uni.on,";assert out.count(n2)==1;out=out.replace(n2,"mesh,"+n2)
n3="const oxide=f=>{const u={rdy:{value:0}}";assert out.count(n3)==1;out=out.replace(n3,"const oxide=f=>{const u={mesh,rdy:{value:0}}")
n4="void main(){vec3 n0=normalize(vN),v=normalize(vV),";assert out.count(n4)==1;out=out.replace(n4,"uniform float mesh;"+n4,1).replace("b=cross(n0,t)*(vS<0.?-1.:1.);","b=cross(n0,t)*(vS<0.?-1.:1.);if(mesh>.5){gl_FragColor=vec4(vec3(.055+.62*pow(1.-abs(dot(n0,v)),1.6)),1.);return;}",1)
for bad in ['S.full','S.floor','follow.','stages','say.','by(','LOOK','bar(','innerWidth','scrollY']:
    for ln in out.split('\n'):
        if re.search(r'(?<![\w.])'+re.escape(bad),ln):raise SystemExit('engine.js changed, tools/v6/live.py needs a look. Page code left in: '+ln[:160])
# measured sizes from models.js, and the caller's own object as the stage
a=out.index("const box=w=>{");b=out.index("\n",a);out=Str(out[:a]+"const box=w=>SITS[w];"+out[b:])
for x,y in(("cx=s.p.rigid?0:(b[0]+b[1])/2*Math.cos(o.y)","cx=(b[0]+b[1])/2*Math.cos(o.y)"),("st={w,...o};","st=o;o.w=w;")):
    assert out.count(x)==1,x;out=out.replace(x,y)
# a layer worn under another one stays under it in the picture, even where the two cage layers touch, and is never pitch black (dim: a third of its own average colour)
out=out.replace("uniform float push,thin,","uniform vec3 dim;uniform float push,tuck,thin,",1).replace("e.z-=push;","e.z-=push+tuck*smoothstep(0.,.35,dot(n,normalize(vV)));",1).replace("push:{value:o.push||0},","push:{value:o.push||0},tuck:{value:o.tuck||0},dim:{value:o.dim||new T.Vector3()},",1).replace("hinge,push,thin:p.name","hinge,push,tuck:p.name==='inner_waist'?.022:p.name==='inner_layer'?.01:0,dim:/^inner_/.test(p.name)&&a?dimOf(a,H.lsc):null,thin:p.name",1).replace("f=cOff*cOff*1.6/lsc;","f=cOff*cOff*1.6/lsc;a=max(a,dim);f=max(f,dim);",1)
# the slab stays where it is while the piece walks over it: p is a place on the slab, l the same place as the piece sees it
turn="mat2(cos(at.z),sin(at.z),-sin(at.z),cos(at.z))"
out=out.replace("vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`","vertexShader:`uniform vec3 at;varying vec3 p;varying vec2 l;void main(){p=position;l="+turn+"*(p.xz-at.xy);gl_Position=projectionMatrix*viewMatrix*vec4(l.x,0.,l.y,1.);}`",1)
out=out.replace("uniform sampler2D sa,sc,conc,cg,cd;uniform float k;varying vec3 p;","uniform sampler2D sa,sc,conc,cg,cd;uniform float k;uniform vec3 eye;uniform vec4 ft[2];varying vec3 p;varying vec2 l;",1).replace("vec2 u=p.xz/3.8+.5;float r=length(p.xz),f=1.-smoothstep(1.05,1.85,r),s=1.-texture2D(sa,u).r*f;","vec2 u=l/3.8+.5;float r=length(p.xz),f=1.-smoothstep(1.05,1.85,length(l)),s=1.-texture2D(sa,u).r*f;for(int i=0;i<2;i++){vec2 d=p.xz-ft[i].xy;float a=ft[i].w;d=vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a)-.05);s*=1.-.62*exp(-ft[i].z*26.)*exp(-d.x*d.x/.0026-d.y*d.y/.0125);}",1)
assert out.count("cameraPosition-p)")>=2;fl=out.index("uniform sampler2D sa,sc,");fe=out.index("`}));",fl);out=Str(out[:fl]+str(out[fl:fe]).replace("cameraPosition-p","eye-p")+out[fe:])
out=out.replace("FR:{value:4.6}}","FR:{value:4.6},at:{value:new T.Vector3()},eye:{value:new T.Vector3()},ft:{value:[new T.Vector4(0,0,9,0),new T.Vector4(0,0,9,0)]}}",1)
out=out.replace("shU={sd:{value:0}}","shU={sd:{value:0},sl:{value:new T.Vector2(.62,-.50)}}",1).replace("uniform float sd;varying float h;void main(){vec4 w=modelMatrix","uniform float sd;uniform vec2 sl;varying float h;void main(){vec4 w=modelMatrix",1).replace("(sd==1.?h:0.)*vec2(.62,-.50)","(sd==1.?h:0.)*sl",1)
# the cuff is shown seven times its size and stands on its thorns: its shadow on the slab is as deep as that of something small
x="sd>1.5?.30*exp(-h*3.2)+.68*exp(-h*24.):";assert out.count(x)==1;out=out.replace(x,"sd>1.5?.30*exp(-h*hs*3.2)+.68*exp(-h*hs*24.):").replace("uniform float sd;varying float h;void main(){gl_FragColor","uniform float sd,hs;varying float h;void main(){gl_FragColor",1).replace("shU={sd:{value:0},","shU={sd:{value:0},hs:{value:1},",1)
x="floor.visible=!!floorOn;if(floorOn)shadow()";assert out.count(x)==1;out=out.replace(x,"floor.visible=!!floorOn;shU.hs.value=s.p.rigid?.28:1;if(floorOn)shadow()")
out=out.replace("cam.lookAt(c.x,c.h,c.k);cam.updateMatrixWorld()};","cam.lookAt(c.x,c.h,c.k);{const[x,z,a]=place(),C=Math.cos(a),S=Math.sin(a),p=cam.position,u=p.x-x,v=p.z-z;fu.at.value.set(x,z,a);fu.eye.value.copy(p);shU.sl.value.set(.62*C+.50*S,.62*S-.50*C);if(x||z||a){p.x=u*C-v*S;p.z=u*S+v*C;cam.quaternion.premultiply(TURN.setFromAxisAngle(UP_,-a))}}cam.updateMatrixWorld()};const TURN=new T.Quaternion(),UP_=new T.Vector3(0,1,0);",1)
open(sys.argv[2],'w',encoding='utf8').write(out)
