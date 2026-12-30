/* Brings the garments of the live page (the files in the repo's root) into v6/.   node tools/v6/sync.js [--measure]
   1. copies every model, texture and cloth file that changed on the live page since the last run (state.json knows which)
   2. rebuilds v6/live.js from engine.js (live.py)
   3. opens v6 in a browser, loads all pieces, fetches textures that are new and measures the models that changed
   4. writes v6/models.js (sizes, file sizes, cloth numbers, versions) and stamps the versions in v6/index.html
   Names, prices, photos and texts are not touched: those are yours, in v6/pieces.js. --measure measures every piece again.
   Files listed in keep.json stay as they are in v6, whatever the live page does. Take one off the list and the next run brings the live one. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFileSync}=require('child_process'),{ROOT,serve,inside,open}=require('./browser.js');
const V=ROOT+'/v6/',STATE=__dirname+'/state.json',read=f=>fs.readFileSync(f,'utf8'),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,12);
const stop=m=>{console.error('STOPPED: '+m);process.exit(1)},all=process.argv.includes('--measure');
// what may come from the live page: models, textures, and the files that move the cloth, its folds and the cuff
const OURS=/^(m\/[\w-]+\.(webp|bin)|[\w-]+\.(webp|bin)|cloth\.js|body\.js|ring\.js|folds\.js)$/,list=d=>[...fs.readdirSync(d),...fs.readdirSync(d+'/m').map(f=>'m/'+f)].filter(f=>OURS.test(f)).concat(fs.existsSync(d+'body.js')||d!==V?[]:['body.js']).sort();
const keep=JSON.parse(read(__dirname+'/keep.json')).files;
const seen=fs.existsSync(STATE)?JSON.parse(read(STATE)):{},now={},news=[];
/* v6 has people in the clothes, the live page a simple filling. The calculated folds of the tee compare the cloth with the tee on that filling,
   so on somebody it would think it is pulled everywhere and lose the creases of its photo. In v6 it first looks how it lies on the person who wears it
   while nobody touches it, and compares with that. */
const OWN={'folds.js':[["const steps=[()=>{a=E;b=Q;feel();","const base=()=>{const B=sim.me;if(!B||kw<0)return;const u=sim.was?0:sim.wear||0;if(u===1&&B.quiet>36&&B.quiet!==B.fq&&(B.fn||0)<90){B.fq=B.quiet;const n=B.fn=(B.fn||0)+1,F=B.fv||(B.fv=new Float32Array(nb*12));for(let i=0;i<F.length;i++)F[i]+=(V[i]-F[i])/n}\n   // from one person to the other in half a second, like the cloth\n   const T=B.fv;if(!T)return;const M=sim.fm||(sim.fm=T.slice()),k=first?1:.12;for(let i=0;i<M.length;i++){M[i]+=(T[i]-M[i])*k;V[i]-=(M[i]-FS[kw*nb*12+i])*(sim.wear||0)}};\n  const steps=[()=>{a=E;b=Q;feel();base();"]]};
/* The fixed clothes of v5.2: these pieces wear v5.2's fabric without photo creases, its light on leather and its calculated folds (worn.js is v5.2/folds.js under another name).
   The tee keeps v5.1's folds.js until it is on this list too. */
const WORN=['leather-leggings'],V52=ROOT+'/v5.2/',WF={};for(const w of WORN)for(const e of['-folds.bin','-s.webp','-sc.webp','-a.webp'])if(fs.existsSync(V52+'m/'+w+e))WF['m/'+w+e]=V52+'m/'+w+e;
const worn=()=>{const a='const Folds=(()=>{',b='return{sets:SETS,sew,',c=read(V52+'folds.js');if(c.split(a).length!==2||c.split(b).length!==2||!c.includes('const open=async(w,sim)=>{'))stop('v5.2/folds.js changed, tools/v6/sync.js needs a look');
 return '/* worn.js : written by tools/v6/sync.js from v5.2/folds.js. Do not edit it by hand */\n'+c.replace(a,()=>'const Worn=(()=>{').replace('const open=async(w,sim)=>{',()=>'const open=async(w,sim,R)=>{if(R)R0=R;').replace(b,()=>`for(const k in SETS)if(!${JSON.stringify(WORN)}.includes(k))delete SETS[k];\n`+b)};
const take=f=>{let own=OWN[f]&&read(ROOT+'/'+f);if(own){for(const[a,b]of OWN[f]){if(own.split(a).length!==2)stop(f+' changed, tools/v6/sync.js needs a look. Not found: '+a);own=own.replace(a,()=>b)}fs.writeFileSync(V+f,own)}else fs.copyFileSync(ROOT+'/'+f,V+f);now[f]=sha(ROOT+'/'+f);news.push(f)};
for(const f in WF){const h=sha(WF[f]);now['v5.2/'+f]=h;if(h!==seen['v5.2/'+f]||!fs.existsSync(V+f)){fs.copyFileSync(WF[f],V+f);news.push(f)}}
{const t=worn(),h=crypto.createHash('sha256').update(t).digest('hex').slice(0,12);now['worn.js']=h;if(h!==seen['worn.js']||!fs.existsSync(V+'worn.js')){fs.writeFileSync(V+'worn.js',t);news.push('worn.js')}}
for(const f of list(V)){if(WF[f])continue;if(keep.includes(f)){now[f]='kept';if(fs.existsSync(ROOT+'/'+f)&&sha(ROOT+'/'+f)!==sha(V+f))console.log(`KEPT: ${f} in v6 stays as it is, the live page has a different one (tools/v6/keep.json).`);continue}if(!fs.existsSync(ROOT+'/'+f)){if(seen[f])now[f]=seen[f];continue}now[f]=sha(ROOT+'/'+f);if(now[f]!==seen[f])take(f)}
for(const f of['engine.js','story.js'])now[f]=sha(ROOT+'/'+f);now['tools/v6/live.py']=sha(__dirname+'/live.py');now['tools/v6/sync.js']=sha(__filename);if(now['tools/v6/sync.js']!==seen['tools/v6/sync.js'])for(const f in OWN)if(!news.includes(f)&&!keep.includes(f))take(f);const engine=now['engine.js']!==seen['engine.js']||now['tools/v6/live.py']!==seen['tools/v6/live.py'];
const story=new Function(read(ROOT+'/story.js')+';return{PIECES,FABRIC}')(),shop=new Function(read(V+'pieces.js')+';return PIECES')();
const old=new Function(read(V+'models.js')+';return{SITS,BYTES}')(),SITS=old.SITS,bin=w=>/^(black|grey)$/.test(w)?w+'.bin':'m/'+w+'.bin',known=new Set(shop.map(p=>p.ph[0][0].replace(/-\d+$/,'')));
for(const p of story.PIECES)if(!known.has(p.id))console.log(`NOTE: the live page has a piece v6 doesn't show yet: ${p.id}. It needs cut-out photos in v6/p/ and an entry in v6/pieces.js.`);
for(const p of shop)if(!fs.existsSync(ROOT+'/'+bin(p.w)))console.log(`NOTE: ${p.id} is no longer on the live page. v6 keeps the model it has.`);
if(engine||all)try{execFileSync('python3',[__dirname+'/live.py',ROOT+'/engine.js',V+'live.js'],{stdio:'pipe'})}catch(e){stop(String(e.stderr||e.message).trim())}

const J=o=>JSON.stringify(o).replace(/"(\w+)":/g,'$1:'),put=(f,s)=>{if(!fs.existsSync(f)||read(f)!==s)fs.writeFileSync(f,s)};
function write(){const FV={},BYTES={};for(const f of list(V))if(!f.endsWith('.js'))FV[f]=sha(V+f).slice(0,7);for(const p of shop)BYTES[p.w]=fs.statSync(V+bin(p.w)).size;
 put(V+'models.js',`/* models.js : written by tools/v6/sync.js from the live page's models. Don't edit it by hand, the next sync replaces it. */
// where each 3D piece hangs, in metres: left, right, bottom, top. Measured on the drawn piece, so photo and 3D line up
const SITS=${J(SITS)};
// size of each model file, for the loading readout
const BYTES=${J(BYTES)};
/* Cloth numbers. gsm: weight in grams per square metre. knit: stretch stiffness in N/m, low = stretchy. bend: 1 = soft fleece, higher = stiffer. */
const FABRIC=${J(story.FABRIC)};
// a new version of a file gets a new address, so nobody sees an old model with new code
const FV=${J(FV)},vf=f=>FV[f]?f+'?'+FV[f]:f;
`);
 put(V+'index.html',read(V+'index.html').replace(/<script src="([\w-]+\.js)(\?\w+)?">/g,(m,f)=>`<script src="${f}?${sha(V+f).slice(0,7)}">`))}

(async()=>{write();
 const work=all||news.length||engine||now['story.js']!==seen['story.js'];
 if(!work){put(STATE,JSON.stringify(now,Object.keys(now).sort(),1)+'\n');console.log('Nothing new on the live page.');return}
 const lost=[],srv=await serve(u=>{const f=inside(u);if(f)return f;const n=u.replace(/^\/v6\//,'');if(OURS.test(n)&&fs.existsSync(ROOT+'/'+n)){take(n);return V+n}lost.push(u);return null}),{b,p,errs}=await open({viewport:{width:390,height:600}});
 await p.goto('http://localhost:'+srv.address().port+'/v6/index.html#shop');await p.waitForFunction(()=>window.__m&&__m.ready,null,{timeout:60000});
 for(let i=0;i<shop.length;i++){const q=shop[i],m=all||news.includes(bin(q.w))||!SITS[q.w];
  const box=await p.evaluate(async([i,measure])=>{const L=__m.live,R=__m.R,T=THREE,w=PIECES[i].w;await L.want(w);if(!L.sets[w])return null;for(let k=0;k<30;k++)L.breathe(w,.034);if(!measure)return SITS[w];
   SITS[w]=SITS[w]||[-.4,.4,.1,1.3];for(let pass=0;pass<2;pass++){const B=L.box(w),h=B[3]-B[2],H=1000,W=Math.ceil(H*Math.max(1,.8*(B[1]-B[0])/h)),rt=new T.WebGLRenderTarget(W,H,{depthBuffer:true}),d=new Uint8Array(W*H*4),ring=L.sims[w].p.rigid;let x0=W,x1=-1,y0=H,y1=-1;
    // a ring turns freely, so its width is the widest of eight sides
    for(let k=0;k<(ring?8:1);k++){L.shot(w,rt,{y:k*Math.PI/4,p:0,h:.5});R.readRenderTargetPixels(rt,0,0,W,H,d);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(!k){if(y<y0)y0=y;if(y>y1)y1=y}}}rt.dispose();if(x1<0)return null;if(ring){const r=Math.max(W/2-x0,x1+1-W/2);x0=W/2-r;x1=W/2+r-1}
    const px=h/.5/H,cx=(B[0]+B[1])/2,cy=(B[2]+B[3])/2;SITS[w]=[cx+(x0-W/2)*px,cx+(x1+1-W/2)*px,cy+(y0-H/2)*px,cy+(y1+1-H/2)*px].map(v=>+v.toFixed(3))}return SITS[w]},[i,m]);
  if(!box)stop(`${q.id} did not load in 3D. ${errs.join(' | ')}`);if(m)console.log(`${q.id} measured: ${(SITS[q.w]||[]).join(' ')} -> ${box.join(' ')}`);SITS[q.w]=box}
 await p.waitForTimeout(1500);await b.close();srv.close();
 if(lost.length)stop('files missing on both pages: '+[...new Set(lost)].join(', '));if(errs.length)stop('errors in the page: '+errs.join(' | '));
 write();put(STATE,JSON.stringify(now,Object.keys(now).sort(),1)+'\n');
 const said=[...new Set(news.map(f=>shop.find(p=>f.startsWith('m/'+p.w+'.')||f.startsWith('m/'+p.w+'-')&&!shop.some(o=>o.w.length>p.w.length&&f.startsWith('m/'+o.w))||f===p.w+'.bin')).filter(Boolean).map(p=>p.id))];
 console.log('From the live page: '+(news.join(', ')||'engine or cloth numbers')+'.');if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'what='+(said.join(', ')||'3D engine')+'\n');process.exit(0)})().catch(e=>stop(e.message.slice(0,500)));
