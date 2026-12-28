/* Fits the two people of body.js into the clothes and writes what it finds into body.js (SIZES).   node tools/v6/fit.js [piece…]   (about a minute; no piece: all)
   Run it again when a model or a person changes. For every piece and person:
   1. a tape measure round the cloth and round the body at every height: where the piece is tighter than the person its fabric gives, up to FITS.gives,
      and what is still missing the person gets slimmer; arms the same, square to the sleeve
   2. the cloth is put on them with its hanging points free to slide, until nothing pulls any more: that is where those points lie when it is worn */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),ROOT=path.resolve(__dirname,'../..')+'/';
global.window=global.window||{};
const fresh=()=>new Function(fs.readFileSync(ROOT+'cloth.js','utf8')+fs.readFileSync(ROOT+'body.js','utf8')+';return{Cloth,Body}')();
const PIECES=['leather-tee','leather-leggings','camo-shorts','waffle-long-sleeve','strapped-hoodie','strapped-hoodie-short','black','grey'];
const open=w=>{const b=zlib.gunzipSync(fs.readFileSync(ROOT+(/^(black|grey)$/.test(w)?w+'.bin':'m/'+w+'.bin'))),buf=b.buffer.slice(b.byteOffset,b.byteOffset+b.length),hl=new DataView(buf).getUint32(0,true);return{buf,B:4+hl,H:JSON.parse(Buffer.from(buf,4,hl).toString())}};
// the moving cloth of a piece, on somebody
const wear=async(E,w,who,form)=>{const{buf,B,H}=open(w);H.phys.form=form===undefined?E.Body.form(w,who):form||H.phys.form;const s=new E.Cloth(H,buf,B,await E.Cloth.make());s.calm=true;s.strapOn=true;return s};
/* cut the cage with a flat plane: the pieces of the line, longest first: {l: length, closed, p: points} */
const cut=(C,F,o,n)=>{const s=i=>(C[i*3]-o[0])*n[0]+(C[i*3+1]-o[1])*n[1]+(C[i*3+2]-o[2])*n[2],seg=new Map(),pt=new Map(),key=(a,b)=>a<b?a*65536+b:b*65536+a;
 for(let t=0;t<F.length;t+=3){const v=[F[t],F[t+1],F[t+2]],d=v.map(s),k=[];for(let e=0;e<3;e++){const f=(e+1)%3;if(d[e]>0!==d[f]>0){const u=d[e]/(d[e]-d[f]),q=key(v[e],v[f]);pt.set(q,[0,1,2].map(c=>C[v[e]*3+c]+(C[v[f]*3+c]-C[v[e]*3+c])*u));k.push(q)}}if(k.length===2)for(const[a,b]of[[k[0],k[1]],[k[1],k[0]]])seg.has(a)?seg.get(a).push(b):seg.set(a,[b])}
 const left=new Set(pt.keys()),out=[];while(left.size){let a=null;for(const q of left)if(seg.get(q).length===1){a=q;break}if(a===null)a=left.values().next().value;const L=[a];left.delete(a);for(;;){const b=seg.get(L[L.length-1]).find(q=>left.has(q));if(b===undefined)break;L.push(b);left.delete(b)}
  const p=L.map(q=>pt.get(q)),closed=L.length>2&&seg.get(L[L.length-1]).includes(L[0]);let l=0;for(let i=1;i<p.length;i++)l+=dist(p[i],p[i-1]);const gap=dist(p[0],p[p.length-1]);out.push({l:l+(closed?gap:0),closed,gap,p})}return out.sort((a,b)=>b.l-a.l)};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
/* the same for cones: the tightest line round the cut at height y. box: only x between */
const tape=(L,y,box)=>{let P=[];for(const[ax,ay,az,bx,by,bz,ra,rb]of L)for(let i=0;i<=40;i++){const t=i/40,cx=ax+(bx-ax)*t,cy=ay+(by-ay)*t,cz=az+(bz-az)*t,r=ra+(rb-ra)*t,h=y-cy;if(Math.abs(h)>=r)continue;const q=Math.sqrt(r*r-h*h);for(let a=0;a<48;a++){const u=a*Math.PI/24,x=cx+q*Math.cos(u);if(!box||x>box[0]&&x<box[1])P.push([x,cz+q*Math.sin(u)])}}if(P.length<3)return null;
 P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const h=Q=>{const S=[];for(const p of Q){while(S.length>1&&(S[S.length-1][0]-S[S.length-2][0])*(p[1]-S[S.length-2][1])-(S[S.length-1][1]-S[S.length-2][1])*(p[0]-S[S.length-2][0])<=0)S.pop();S.push(p)}return S.slice(0,-1)},H=h(P).concat(h(P.reverse()));let g=0;for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length];g+=Math.hypot(a[0]-b[0],a[1]-b[1])}const x=H.map(p=>p[0]),z=H.map(p=>p[1]);return{g,x:[Math.min(...x),Math.max(...x)],z:[Math.min(...z),Math.max(...z)]}};
const AIR=.026;   // cloth rests 4 mm above the cones: that much more round the body
/* girths of a piece by height: {y, kind: trunk or leg, g} */
const girths=(C,F)=>{let top=0;for(let i=1;i<C.length;i+=3)top=Math.max(top,C[i]);const out=[];for(let y=.01;y<top;y+=.02){const q=cut(C,F,[0,y,0],[0,1,0]).filter(k=>k.l>.04),lo=k=>Math.min(...k.p.map(p=>p[0])),hi=k=>Math.max(...k.p.map(p=>p[0])),mid=q.filter(k=>lo(k)<-.03&&hi(k)>.03),leg=q.filter(k=>k.closed&&lo(k)>-.012&&hi(k)>.03);
  if(mid.length)out.push({y,kind:'trunk',g:mid.reduce((a,k)=>a+k.l+(k.closed?0:mid.length>1?k.gap:Math.min(k.gap,.03)),0),whole:mid.length===1&&(mid[0].closed||mid[0].gap<.05)});else if(leg.length)out.push({y,kind:'leg',g:leg[0].l,whole:true})}return out};
const round=(v,n)=>+v.toFixed(n),smooth=(R,f)=>R.map(r=>{let a=0,b=0;for(const q of R){const w=Math.exp(-(((q.y-r.y)/.022)**2));a+=w*q[f];b+=w}return a/b});
/* step 1 */
function sizes(E,w,who,C,F){const{Body}=E,f=Body.FITS[w],up=Body.up(w,who),sy=f.short||1;Body.SIZES[w]=Body.SIZES[w]||{};Body.SIZES[w][who]={};Body.forget();const T=Body.parts(w,'torso',who),L=Body.parts(w,'leg',who),v={};
 const legs=/leggings|shorts|black|grey/.test(w),R=girths(C,F).filter(r=>r.whole&&(r.kind==='trunk'||legs)).map(r=>{const y=r.y*sy,b=tape(r.kind==='leg'?L:T,y,r.kind==='leg'?[0,9]:null);return b&&b.g>.12?{...r,at:y+up,b:b.g}:null}).filter(Boolean);
 for(const r of R){r.s=Math.min(f.gives,Math.max(1,(r.b+AIR)/r.g));r.m=Math.min(1,(r.g*r.s-AIR)/r.b)}const s=smooth(R,'s');R.forEach((r,i)=>{r.s=Math.min(f.gives,s[i]);r.m=Math.min(1,(r.g*r.s-AIR)/r.b)});const m=smooth(R,'m'),keep=(a,n)=>{const o=[];for(let i=R.length-1;i>=0;i--)if((R.length-1-i)%3===0||i===0)o.push([a(R[i],i),n(R[i],i)]);return o};
 if(R.some(r=>r.s>1.004))v.give=keep(r=>round(r.y,2),r=>round(r.s,3));if(m.some(q=>q<.996)){v.slim=keep(r=>round(r.at,2),(r,i)=>round(Math.min(1,m[i]),3));const e=v.slim[v.slim.length-1];if(!legs&&e[1]<1)v.slim.push([round(e[0]-.05,2),1])}   // under the hem of a top nothing holds them in
 // arms: the sleeve square to the bone, a little inside both ends
 if(f.arm){const J=Body.joints(w,who).arms,A=Body.PEOPLE[who].armR.slice(),g2=(a,b,t)=>{const d=b.map((q,c)=>q-a[c]),o=a.map((q,c)=>q+d[c]*t),k=cut(C,F,o,d).filter(k=>k.closed&&k.l>.12&&Math.min(...k.p.map(p=>p[0]))>.06&&dist(k.p.reduce((s,p)=>s.map((q,c)=>q+p[c]/k.p.length),[0,0,0]),o)<.06)[0];return k?k.l:null};
  for(let i=0;i+1<J.length;i++)for(const e of[0,1]){let G=null;for(let t=e?.95:.1;t>=.05&&t<=.95&&G===null;t+=e?-.05:.05)G=g2(J[i],J[i+1],t);if(G!==null)A[i*2+e]=Math.min(A[i*2+e],round((G*Math.max(1,Math.min(f.gives,1.05))-AIR)/2/Math.PI,4))}if(A.some((r,i)=>r<Body.PEOPLE[who].armR[i]-1e-4))v.arm=A}
 Body.SIZES[w][who]=v;Body.forget();return R}
/* step 2 */
async function pins(E,w,who){const s=await wear(E,w,who),f=E.Body.FITS[w],X=s.X,P=s.pin;if(!s.p.pin)return null;const L=s.lift,T=s.now.w,sy=f.short||1,hood=i=>s.hw&&s.hw[i]>.02,n=460;P.forEach((i,k)=>{if(!hood(i))T[k*3+1]=X[i*3+1]*sy});
 for(let i=0;i<n;i++){s.step(1/60);if(s.wear<1)continue;const g=i<n*.8?.5:.1;P.forEach((i,k)=>{if(hood(i))return;const q=k*3,a=i*3,d=[0,1,2].map(e=>s.x[a+e]-(e===1?L:0)-T[q+e]);for(const e of[0,2])T[q+e]+=Math.max(-.004,Math.min(.004,d[e]*g));const y=X[a+1]*sy;T[q+1]+=(Math.max(y-.012,Math.min(y+.012,T[q+1]+d[1]*.3))-T[q+1])*.5;
   for(let r=0;r<3;r++){let bd=9,b=0;for(let c=0;c<s.cR.length/2;c++){const d=s.cone(s.c1,c,T[q],T[q+1],T[q+2]);if(d<bd){bd=d;b=c}}if(bd<.0045){s.cone(s.c1,b,T[q],T[q+1],T[q+2]);const e=.0045-bd;T[q]+=s.cx*e;T[q+1]+=s.cy*e;T[q+2]+=s.cz*e}}})}
 const o=[];P.forEach((i,k)=>{if(!hood(i))for(let c=0;c<3;c++)o.push(Math.round(T[k*3+c]*1e4))});return o}
/* how a settled piece sits: how far she shows through, stretch against the rest length she is allowed, and how still it is */
const check=s=>{const ns=s.p.ns,L=s.lift,m=s.cR.length/2,q=(a,p)=>a[Math.min(a.length-1,Math.floor(a.length*p))];let deep=[],st=[];for(let i=0;i<ns;i++){let d=9;for(let k=0;k<m;k++)d=Math.min(d,s.cone(s.c1,k,s.x[i*3],s.x[i*3+1]-L,s.x[i*3+2]));deep.push(d*1000)}
 for(let k=0;k<s.el.length;k++){const i=s.e[2*k]*3,j=s.e[2*k+1]*3;if(i<ns*3&&j<ns*3)st.push(Math.hypot(s.x[i]-s.x[j],s.x[i+1]-s.x[j+1],s.x[i+2]-s.x[j+2])/s.el[k])}deep.sort((a,b)=>a-b);st.sort((a,b)=>a-b);let v=0,V=0;const a=s.x.slice(),n=10;for(let k=0;k<n;k++)s.step(1/60);for(let i=0;i<ns;i++){const d=Math.hypot(a[i*3]-s.x[i*3],a[i*3+1]-s.x[i*3+1],a[i*3+2]-s.x[i*3+2])*6000/n*10/10;v+=d/ns;V=Math.max(V,d)}
 return{through:deep.filter(d=>d<-4).length/ns*100,deepest:deep[0],touch:deep.filter(d=>d<6).length/ns*100,stretch:[q(st,.01),q(st,.5),q(st,.99),q(st,1)],speed:v,fastest:V}};
// what is found is written piece by piece, so nothing is lost when a run is stopped
const save=(w,v)=>{const f=ROOT+'body.js',S=fresh().Body.SIZES,J=o=>JSON.stringify(o).replace(/"(\w+)":/g,'$1:');S[w]=v;fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/const SIZES=\{[\s\S]*?\};\n/,()=>'const SIZES={'+PIECES.filter(w=>w!=='grey'&&S[w]).map(w=>`\n  '${w}':{w:${J(S[w].w)},\n    m:${J(S[w].m)}}`).join(',')+'};\n'))};
module.exports={ROOT,PIECES,fresh,open,wear,cut,tape,girths,check};
if(require.main===module)(async()=>{const only=process.argv.slice(2).filter(a=>PIECES.includes(a)),E=fresh();for(const w of only.length?only:PIECES){if(w==='grey')continue;/* the same cut as black */const{H,buf,B}=open(w),P=H.phys,C=new Float32Array(buf,B+P.x,P.ns*3),F=new Uint16Array(buf,B+P.f,P.nf*3),G=[];for(let t=0;t<F.length;t+=3)if(F[t]<P.ns&&F[t+1]<P.ns&&F[t+2]<P.ns)G.push(F[t],F[t+1],F[t+2]);
  for(const who of['w','m']){sizes(E,w,who,C,G);const p=await pins(E,w,who);if(p)E.Body.SIZES[w][who].pins=p;E.Body.forget();const s=await wear(E,w,who);for(let i=0;i<240;i++)s.step(1/60);const c=check(s);console.log(w,who,E.Body.form(w,who).length,'cones | through the cloth '+c.through.toFixed(2)+' % deepest '+c.deepest.toFixed(1)+' mm | stretch 1/50/99/100 %:',c.stretch.map(v=>v.toFixed(2)).join(' '),'| mean speed '+c.speed.toFixed(2)+' mm/s, most '+c.fastest.toFixed(1))}
  save(w,E.Body.SIZES[w])}
})();
