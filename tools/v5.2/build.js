/* Builds v5.2/ from the live v5.1 page.   node tools/v5.2/build.js
   v5.2 is v5.1 with one garment changed: the Crop Tee has folds that were calculated with NeDO and move with the cloth (v5.2/folds.js).
   The buy section of the pants shows their real photos (v5.2/shop/).
   Everything else is read straight from v5.1's own files one folder up, so nothing is copied and v5.1 itself is never touched.
   If v5.1 changes so much that a line can't be found any more, this stops and says which one. */
const fs=require('fs'),path=require('path'),crypto=require('crypto');const ROOT=path.resolve(__dirname,'../..'),V=ROOT+'/v5.2/',read=f=>fs.readFileSync(f,'utf8'),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,7);
const swap=(s,f,L)=>{for(const[a,b,all]of L){if(!s.includes(a)){console.error(`STOPPED: ${f} has no "${a.slice(0,80)}" any more`);process.exit(1)}s=all?s.replaceAll(a,b):s.replace(a,b)}return s};
const own=[];const walk=d=>{for(const e of fs.readdirSync(V+d,{withFileTypes:true})){const f=d+e.name;if(e.isDirectory())walk(f+'/');else if(/\.(webp|bin)$/.test(f))own.push(f)}};walk('');own.sort();
const OWN=Object.fromEntries(own.map(f=>[f,sha(V+f)]));
fs.writeFileSync(V+'engine.js','/* built from ../engine.js by tools/v5.2/build.js. Do not edit it by hand */\n'+swap(read(ROOT+'/engine.js'),'engine.js',[
 ['vf=f=>f+(FV[f]?"?"+FV[f]:"")',`OWN=${JSON.stringify(OWN)},vf=f=>OWN[f]?f+"?"+OWN[f]:"../"+f+(FV[f]?"?"+FV[f]:"")`],
 ['if(focus()!==w)await idle();const G=build(','await Folds.load(w);if(focus()!==w)await idle();const G=build('],
 ['const s=sims[w];s.loose=0;','const s=sims[w];if(Folds.has(w))await Folds.dress(w,G,s);s.loose=0;'],
 // compare.html: one cloth, drawn several times next to each other (parts), and a finger works in the field where it came down
 ['let sim=null,leave=()=>{};','let sim=null,leave=()=>{},parts=null,field=[0,0];const grid=()=>parts?parts.grid():[1,1],cell=()=>{const g=grid();return[Math.round(st.el.clientWidth/g[0]),Math.round(st.el.clientHeight/g[1])]},rect=e=>{const r=cv.getBoundingClientRect();if(!parts)return r;const g=grid(),w=r.width/g[0],h=r.height/g[1];if(e&&!hand)field=[clamp(Math.floor((e.clientX-r.left)/w),0,g[0]-1),clamp(Math.floor((e.clientY-r.top)/h),0,g[1]-1)];return{left:r.left+field[0]*w,top:r.top+field[1]*h,width:w,height:h}};'],
 ['shadow();R.clear();R.render(scene,cam)}','shadow();R.clear();if(!parts){R.render(scene,cam);return}const g=grid();R.setScissorTest(true);for(let i=0;i<g[0]*g[1];i++){const x=i%g[0]*vw,y=(g[1]-1-Math.floor(i/g[0]))*vh;R.setViewport(x,y,vw,vh);R.setScissor(x,y,vw,vh);parts.show(i,sets[w]);R.render(scene,cam)}R.setScissorTest(false);R.setViewport(0,0,vw*g[0],vh*g[1])}'],
 ['const r=cv.getBoundingClientRect();nd.set(','const r=rect(e);nd.set('],
 ['const b=cv.getBoundingClientRect();return[','const b=rect();return['],
 ['const w=Math.round(st.el.clientWidth),h=Math.round(st.el.clientHeight);if(!w||!h)return;if(w!==vw||h!==vh||cv.width!==Math.floor(w*ratio)){vw=w;vh=h;R.setSize(vw,vh,false);','const[w,h]=cell(),g=grid();if(!w||!h)return;if(w!==vw||h!==vh||cv.width!==Math.floor(w*g[0]*ratio)){vw=w;vh=h;R.setSize(vw*g[0],vh*g[1],false);'],
 ['if(st.el.clientWidth!==vw||st.el.clientHeight!==vh)size();','{const c=cell();if(c[0]!==vw||c[1]!==vh)size()}'],
 ['get dirty(){return dirty}};','get dirty(){return dirty},set parts(v){parts=v}};']]));
fs.writeFileSync(V+'ui.js','/* built from ../ui.js by tools/v5.2/build.js. Do not edit it by hand */\n'+swap(read(ROOT+'/ui.js'),'ui.js',[['src="shop/${p.id}-${i+1}.jpg"','src="${p.id===PANTS?"":"../"}shop/${p.id}-${i+1}.jpg"'],
 // the pants: the real flat photos (v5.2/shop/), front and back, in place of the two drawn from the 3D model
 ['const buy=p=>',"PIECES.find(p=>p.id===PANTS).photos=['Washed Black, front','Washed Black, back','Ash, front','Ash, back'];\nconst buy=p=>"],
 // the tee: a way to the three versions next to each other
 ['${chips(p)}</div></section>`',"${chips(p)}</div>${p.id==='leather-tee'?'<div class=\"cta\"><a class=\"pill\" href=\"compare.html\">Compare three versions</a></div>':''}</section>`"],
 // choosing a wash also shows its photos
 ["function shelf(){const p=by(cur),ash=cur===PANTS&&S.wash==='grey';if(!p||!$('buy'))return;","function shelf(){const p=by(cur),ash=cur===PANTS&&S.wash==='grey';if(!p||!$('buy'))return;if(cur===PANTS){const c=document.querySelector('.pics');c.scrollTo({left:c.clientWidth*(ash?2:0),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}"]]));
let h=read(ROOT+'/index.html');h=swap(h,'index.html',[['Manifested Studios v5.1','Manifested Studios v5.2',1],['content="https://kidgonemad.github.io/manifested-/"','content="https://kidgonemad.github.io/manifested-/v5.2/"'],['href="brand/','href="../brand/',1],['href="style.css','href="../style.css']]);
h=h.replace(/<script src="(cloth|ring|story|themes)\.js/g,'<script src="../$1.js').replace(/<script src="(engine|ui)\.js(\?\w+)?"/g,(m,f)=>`${f==='engine'?`<script src="folds.js?${sha(V+'folds.js')}"></script>`:''}<script src="${f}.js?${sha(V+f+'.js')}"`);fs.writeFileSync(V+'index.html',h);
// the comparison page: same head, own script in place of ui.js, no bag
h=swap(h,'index.html',[['<title>Manifested Studios v5.2</title>','<title>Crop Tee, three versions | Manifested Studios</title>'],['content="https://kidgonemad.github.io/manifested-/v5.2/"','content="https://kidgonemad.github.io/manifested-/v5.2/compare.html"'],['<meta name="viewport"','<meta name="robots" content="noindex">\n<meta name="viewport"'],['id="home" href="#"','id="home" href="./"'],['</head>',`<link rel="stylesheet" href="compare.css?${sha(V+'compare.css')}">\n</head>`]]);
h=h.replace(/<div><button id="tobuy"[\s\S]*?<\/div><\/header>/,'<div><a class="back" href="./#leather-tee">Back to the tee</a></div></header>').replace(/<dialog[\s\S]*?<\/dialog>\n/,'').replace(/<script src="ui\.js[^>]*><\/script>/,`<script src="compare.js?${sha(V+'compare.js')}"></script>`);if(/tobuy|<dialog|ui\.js/.test(h)||!h.includes('compare.js')){console.error('STOPPED: compare.html does not fit index.html any more');process.exit(1)}fs.writeFileSync(V+'compare.html',h);
console.log('v5.2 built. Its own files: '+own.join(', '));
