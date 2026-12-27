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
 ['const s=sims[w];s.loose=0;','const s=sims[w];if(Folds.has(w))await Folds.dress(w,G,s);s.loose=0;']]));
fs.writeFileSync(V+'ui.js','/* built from ../ui.js by tools/v5.2/build.js. Do not edit it by hand */\n'+swap(read(ROOT+'/ui.js'),'ui.js',[['src="shop/${p.id}-${i+1}.jpg"','src="${p.id===PANTS?"":"../"}shop/${p.id}-${i+1}.jpg"'],
 // the pants: the real flat photos (v5.2/shop/), front and back, in place of the two drawn from the 3D model
 ['const buy=p=>',"PIECES.find(p=>p.id===PANTS).photos=['Washed Black, front','Washed Black, back','Ash, front','Ash, back'];\nconst buy=p=>"],
 // choosing a wash also shows its photos
 ["function shelf(){const p=by(cur),ash=cur===PANTS&&S.wash==='grey';if(!p||!$('buy'))return;","function shelf(){const p=by(cur),ash=cur===PANTS&&S.wash==='grey';if(!p||!$('buy'))return;if(cur===PANTS){const c=document.querySelector('.pics');c.scrollTo({left:c.clientWidth*(ash?2:0),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}"]]));
let h=read(ROOT+'/index.html');h=swap(h,'index.html',[['Manifested Studios v5.1','Manifested Studios v5.2',1],['content="https://kidgonemad.github.io/manifested-/"','content="https://kidgonemad.github.io/manifested-/v5.2/"'],['href="brand/','href="../brand/',1],['href="style.css','href="../style.css']]);
h=h.replace(/<script src="(cloth|ring|story|themes)\.js/g,'<script src="../$1.js').replace(/<script src="(engine|ui)\.js(\?\w+)?"/g,(m,f)=>`${f==='engine'?`<script src="folds.js?${sha(V+'folds.js')}"></script>`:''}<script src="${f}.js?${sha(V+f+'.js')}"`);fs.writeFileSync(V+'index.html',h);
console.log('v5.2 built. Its own files: '+own.join(', '));
