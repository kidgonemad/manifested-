/* Runs inside the page that is being checked. It only looks at the running cloth and at what the graphics card draws, never at the source.
   CHK.drawn(): the place of every drawn point, exactly as the page's own shader puts it (each material draws its points once more, into a table of numbers instead of a picture). */
window.CHK=(()=>{const G=n=>{try{return(0,eval)(n)}catch(e){return undefined}};
const six=()=>!!window.__m,L=()=>six()?__m.live:G('E'),R=()=>six()?__m.R:G('E').R;
const up=()=>{const e=L();return!!(e&&e.ok!==false&&e.sim)},sim=()=>L().sim,key=()=>six()?L().st.w:L().st.key();
let rt=null,cam=null,scn=null;const mats=new Map(),geos=new Map();
/* the cloth in the piece's own space, or on the slab in v6 where walk.js only gives the camera a place and a turn */
const drawn=(w=key(),only)=>{const T=window.THREE,r=R(),set=L().sets[w],W=512,out=[];const F=L().sims[w].folds;if(F&&F.draw)F.draw(r);/* v5.2 blends its folds on the graphics card first, exactly as its own E.pass() does just before drawing */cam=cam||(()=>{const c=new T.PerspectiveCamera(20,1,.1,30);c.position.set(0,.8,5);c.lookAt(0,.8,0);c.updateMatrixWorld();return c})();scn=scn||new T.Scene();
 const keep=r.getRenderTarget(),auto=r.autoClear;r.autoClear=false;
 set.children.forEach((m,i)=>{const M=m.material,g=m.geometry;if(!g||!g.attributes.position||!M.vertexShader||only&&!only.includes(i)){out.push(null);return}const n=g.attributes.position.count;if(!n){out.push(new Float32Array(0));return}const H=Math.ceil(n/W);
  if(!rt||rt.height<H){if(rt)rt.dispose();rt=new T.WebGLRenderTarget(W,Math.max(H,256),{type:T.FloatType,format:T.RGBAFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false})}
  let q=mats.get(M);if(!q||q.v!==M.vertexShader){const v=M.vertexShader.replace(/void\s+main\s*\(\s*(void)?\s*\)/,'void main_()')+`\nvarying vec3 W_;void main(){main_();vec4 g=gl_Position;float z=-g.w;vec3 e=vec3((g.x-projectionMatrix[2][0]*z)/projectionMatrix[0][0],(g.y-projectionMatrix[2][1]*z)/projectionMatrix[1][1],z);W_=(inverse(viewMatrix)*vec4(e,1.)).xyz;int k=gl_VertexID;gl_Position=vec4((float(k%${W})+.5)/${W}.*2.-1.,(float(k/${W})+.5)/TH*2.-1.,0.,1.);gl_PointSize=1.;}`;
   q={v:M.vertexShader,m:new T.ShaderMaterial({uniforms:M.uniforms,defines:{...M.defines},vertexShader:'uniform float TH;'+v,fragmentShader:'varying vec3 W_;void main(){gl_FragColor=vec4(W_,1.);}',depthTest:false,depthWrite:false,blending:T.NoBlending,side:T.DoubleSide})};q.m.uniforms={...M.uniforms,TH:{value:rt.height}};mats.set(M,q)}
  q.m.uniforms={...M.uniforms,TH:{value:rt.height}};q.m.uniformsNeedUpdate=true;
  const h=new T.BufferGeometry();for(const a in g.attributes)h.setAttribute(a,g.attributes[a]);h.setDrawRange(0,n);const P=new T.Points(h,q.m);P.frustumCulled=false;P.applyMatrix4(m.matrixWorld);scn.add(P);r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(scn,cam);scn.remove(P);
  const a=new Float32Array(W*H*4);r.readRenderTargetPixels(rt,0,0,W,H,a);const o=new Float32Array(n*3);let bad=0;for(let k=0;k<n;k++){o[k*3]=a[k*4];o[k*3+1]=a[k*4+1];o[k*3+2]=a[k*4+2];if(a[k*4+3]!==1)bad++}if(bad)o.missed=bad;out.push(o)});
 r.setRenderTarget(keep);r.autoClear=auto;return out};
const index=(w=key())=>L().sets[w].children.map(m=>m.geometry.index?m.geometry.index.array:null);
const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const un64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
/* the whole state of the cloth, to put the same moment into two pages */
const ARR=['x','v','o','xd','ty'],ONE=['held','body','hood','hoodTo','zipAt','zipTo','vel','velTo','lift','tween','loose','ev','strapOn'],LST=['roll','rollTo','fl','flTo','off'];
const save=()=>{const s=sim(),r={};for(const k of ARR)if(s[k])r[k]=b64(s[k]);for(const k of ONE)if(s[k]!==undefined)r[k]=s[k];for(const k of LST)if(s[k])r[k]=Array.from(s[k]);return r};
const load=r=>{const s=sim();for(const k of ARR)if(s[k]&&r[k])s[k].set(un64(r[k],Float32Array));for(const k of ONE)if(k in r)s[k]=r[k];for(const k of LST)if(s[k]&&r[k])for(let i=0;i<r[k].length;i++)s[k][i]=r[k][i]};
// the page's clock, wound by hand: film(n) is n sixtieths of a second, the same on a slow and on a fast computer
let vt=null;const now0=performance.now.bind(performance);performance.now=()=>vt===null?now0():vt;const stop=()=>{{const c=sim();if(c&&c.p)c.sub=c.p.sub||8}/* full accuracy, however busy this computer is */if(!six())L().hold=true;if(vt===null)vt=now0()},film=n=>{const s=sim();for(let i=0;i<n;i++){vt+=1000/60;s.step(1/60);s.push()}},free=()=>{vt=null;if(!six())L().hold=false};
/* the switch for who wears it, pressed like a person would. false: there is none */
const button=t=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t)||null,who=v=>{const b=button(v==='m'?'Man':'Woman');if(!b)return false;b.click();return true};
/* how much of the photo's own creases a cloth point shows (1 all, 0 none), as handed to the graphics card. null: the piece has no calculated folds */
const photo=()=>{const F=sim().folds;if(!F)return null;const n=sim().ns,o=new Float32Array(n),W=F.W;for(let i=0;i<n;i++)o[i]=W[F.oP+i*4];return o};
const folded=()=>{const F=sim().folds;return!!F};
/* one picture of the piece without the page round it */
const picture=(o={})=>{const E=L(),s=sim(),w=key(),W=o.w||500,H=o.h||600;Object.assign(E.st.el.style,{position:'fixed',left:0,top:0,width:W+'px',height:H+'px',minHeight:0,zIndex:9});E.R.setPixelRatio(o.r||1);E.size();const Z=Math.max(s.span[0],s.p.H||1.06);Object.assign(E.C,{x:0,k:0,ox:0,oy:0,y:0,p:.05,h:s.lift+(s.p.H||1.06)*.5,z:1.02/Z},o.c||{});s.loose=s.held?0:1;for(let i=0;i<8&&s.folds;i++)E.pass(w,E.C);/* v5.2 hands its folds to the graphics card in parts, over a few frames */E.pass(w,E.C);const c=document.createElement('canvas');c.width=E.cv.width;c.height=E.cv.height;const x=c.getContext('2d');if(o.bg){x.fillStyle=o.bg;x.fillRect(0,0,c.width,c.height)}x.drawImage(E.cv,0,0);return o.png?c.toDataURL('image/png'):[c.width,c.height,b64(x.getImageData(0,0,c.width,c.height).data)]};
const run=n=>{const s=sim();for(let i=0;i<n;i++)s.step(1/60)},push=n=>{const s=sim();for(let i=0;i<n;i++)s.push()};
const clean=()=>{const s=sim();s.grab=null;s.held=true;s.body=true;s.tween=0;if(s.hw)s.hood=s.hoodTo=0;s.zipAt=s.zipTo=0;s.vel=s.velTo=0;if(s.off)s.off.fill(0);if(s.fl){s.fl.fill(0);s.flTo.fill(0);s.fv&&s.fv.fill(0)}if(s.roll){s.roll=[.5,.5];s.rollTo=[.5,.5]}s.calm=true;s.swx=s.swz=0;s.v.fill(0);s.place(s.base);s.loose=0};
/* the cloth point nearest to a place given in parts of the piece's own box (0..1 across, 0..1 up, front +1 or back -1), on the outside */
const spot=(u,v,side=1)=>{const s=sim(),X=s.X,n=s.ns;let a=9,b=-9,c=9,d=-9;for(let i=0;i<n;i++){a=Math.min(a,X[i*3]);b=Math.max(b,X[i*3]);c=Math.min(c,X[i*3+1]);d=Math.max(d,X[i*3+1])}const x=a+(b-a)*u,y=c+(d-c)*v;let k=0,bd=9;for(let i=0;i<n;i++){const e=(X[i*3]-x)**2+(X[i*3+1]-y)**2-.02*Math.max(-.2,X[i*3+2]*side);if(e<bd){bd=e;k=i}}return k};
/* a hand: takes point i and moves it by d (metres) within f frames */
const pull=(i,d,f=50,wait=90)=>{const s=sim(),x=s.x;s.take(i,[x[i*3],x[i*3+1],x[i*3+2]]);const g=s.grab;g.tame=true;const o=g.t.slice();for(let k=1;k<=f;k++){for(let c=0;c<3;c++)g.t[c]=o[c]+d[c]*k/f;film(1)}film(wait);return g.i.slice()};
const speed=(n=180)=>{const s=sim(),m=s.p.rigid?0:s.ns*3,a=s.p.rigid?null:s.x.slice(0,m);let sum=0,top=0;for(let k=0;k<n;k++){s.step(1/60);let q=0;for(let i=0;i<m;i+=3)q+=Math.hypot(s.x[i]-a[i],s.x[i+1]-a[i+1],s.x[i+2]-a[i+2]);q=q/s.ns*60*1000;sum+=q;top=Math.max(top,q);a.set(s.x.subarray(0,m))}return[sum/n,top]};
return{L,R,G,six,up,sim,key,drawn,index,save,load,stop,film,free,button,who,photo,folded,picture,run,push,clean,spot,pull,speed,b64,un64}})();
