/* Builds v5.2/ from the live v5.1 page.   node tools/v5.2/build.js
   v5.2 is v5.1 with real folds on every piece except the bracelet: calculated with NeDO, they come and go with the cloth (v5.2/folds.js).
   An invisible woman or man (body.js) fills the clothes, a small switch next to "Filled out" changes who.
   The buy section of the pants shows their real photos (v5.2/shop/).
   Everything else is read straight from v5.1's own files one folder up, so nothing is copied and v5.1 itself is never touched.
   If v5.1 changes so much that a line can't be found any more, this stops and says which one. */
const fs=require('fs'),path=require('path'),crypto=require('crypto');const ROOT=path.resolve(__dirname,'../..'),V=ROOT+'/v5.2/',read=f=>fs.readFileSync(f,'utf8'),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,7);
const swap=(s,f,L)=>{for(const[a,b,all]of L){if(!s.includes(a)){console.error(`STOPPED: ${f} has no "${a.slice(0,80)}" any more`);process.exit(1)}s=all?s.replaceAll(a,b):s.replace(a,b)}return s};
for(const f of['v5.2/folds.js','body.js','cloth.js'])try{new(require('vm').Script)(read(ROOT+'/'+f),{filename:f})}catch(e){console.error('STOPPED: '+e.message+' in '+f);process.exit(1)}
// ONLY=leather-tee,leather-leggings node tools/v5.2/build.js   to publish some pieces before the others: the rest keep their own shape and get no Woman | Man switch
const ONLY=process.env.ONLY?process.env.ONLY.split(','):null;
const own=[];const walk=d=>{for(const e of fs.readdirSync(V+d,{withFileTypes:true})){const f=d+e.name;if(e.isDirectory())walk(f+'/');else if(/\.(webp|bin)$/.test(f))own.push(f)}};walk('');own.sort();
const OWN=Object.fromEntries(own.map(f=>[f,sha(V+f)]));
fs.writeFileSync(V+'engine.js','/* built from ../engine.js by tools/v5.2/build.js. Do not edit it by hand */\n'+swap(read(ROOT+'/engine.js'),'engine.js',[
 ['vf=f=>f+(FV[f]?"?"+FV[f]:"")',`OWN=${JSON.stringify(OWN)},vf=f=>OWN[f]?f+"?"+OWN[f]:"../"+f+(FV[f]?"?"+FV[f]:"")`],
 // calculated folds: the shaders learn about them while a piece is put together, the folds themselves follow later. (compare.html loads v5.1's folds.js, which works the old way)
 ['await Folds.load(w);','if(!Folds.sew)await Folds.load(w);'],['if(Folds.has(w))await Folds.dress(w,G,s);','if(Folds.sew)Folds.sew(w,G,s);else if(Folds.has(w))await Folds.dress(w,G,s);'],
 ['let k=0;\n   sim.poses.push(','let k=0;g.userData.poses=P;\n   sim.poses.push('],['m.frustumCulled=false;m.userData.g=p.group;','m.frustumCulled=false;m.userData.g=p.group;m.userData.name=p.name;'],
 ["m.userData.g=p.group||'main';","m.userData.g=p.group||'main';m.userData.name=p.name;"],
 // the wrong side of the vest's cloth counts as 8 mm further away: with the zip open the underside of the pockets came through at their lower corner. Not needed any more once ../engine.js does it itself
 ...(read(ROOT+'/engine.js').includes('under:{value:0}')?[]:[["m.userData.g=p.group||'main';","m.userData.g=p.group||'main';if(p.name==='vest')m.material.uniforms.under.value=.008;"],
  ['push:{value:','under:{value:0},push:{value:'],['uniform float push,thin,lsc,ts;','uniform float push,under,thin,lsc,ts;'],['e.z-=push;','e.z-=push+under*clamp(-4.*dot(normalize(vN),normalize(vV)),0.,1.);']]),
 ['ride(s);aimCam(s,c);shadow();','ride(s);aimCam(s,c);if(s.folds&&s.folds.draw)s.folds.draw(R);shadow();'],
 ['const keep=new Set(stages.filter(','if(Folds.tend&&stages.length)Folds.tend(st&&!st.link?w0:null,stages.filter(o=>!o.link).flatMap(o=>o.id===PANTS?["black","grey"]:[o.key()]),sims,sets,R);\n  const keep=new Set(stages.filter('],
 // who is inside: the same woman or man in every piece. body.js changes the shape from one to the other in half a second
 ["floor:null,full:true};","floor:null,full:true,who:'w'};"],
 ['const sim=new Cloth(H,buf,B,wm)',`if(typeof Body!=="undefined"${ONLY?`&&${JSON.stringify(ONLY)}.includes(w)`:''})H.phys.form=Body.form(w,S.who)||H.phys.form;const sim=`+'new Cloth(H,buf,B,wm)'],
 ['  if(s.todo>0){const k=Math.min(s.todo,3)','  if(s.me&&s.me.who!==S.who)s.dress(S.who,!(s.held&&s.body));\n  if(s.todo>0){const k=Math.min(s.todo,3)'],
 // a piece appears already worn: whoever is inside gets in while it still loads, and a piece from before that wears the other person changes unseen
 ['s.loose=0;s.todo=s.p.rigid?0:60;','s.loose=0;s.todo=s.p.rigid?0:60;if(s.me){s.calm=true;for(let i=0;i<160;i++){s.step(1/60);if(i%4===3)await new Promise(r=>setTimeout(r,0))}s.calm=still;s.todo=0}'],
 ['{sim=sims[w];follow.on=sim.held?0:1;','{sim=sims[w];follow.on=sim.held?0:1;if(sim.me&&sim.me.who!==S.who){sim.dress(S.who,true);if(sim.held&&sim.body){sim.todo=sim.me.lay?24:120;sim.place(sim.base)}}'],
 ['if(st.drawn++===1)st.el',"if(!(s.me&&s.todo>0)&&st.drawn++===1)st.el"],
 ["  zip(){if(sim&&sim.p.zip)","  who(v){S.who=v?'m':'w';state()},\n  zip(){if(sim&&sim.p.zip)"],
 // compare.html: one cloth, drawn several times next to each other (parts), and a finger works in the field where it came down
 ['let sim=null,leave=()=>{};','let sim=null,leave=()=>{},parts=null,field=[0,0];const grid=()=>parts?parts.grid():[1,1],cell=()=>{const g=grid();return[Math.round(st.el.clientWidth/g[0]),Math.round(st.el.clientHeight/g[1])]},rect=e=>{const r=cv.getBoundingClientRect();if(!parts)return r;const g=grid(),w=r.width/g[0],h=r.height/g[1];if(e&&!hand)field=[clamp(Math.floor((e.clientX-r.left)/w),0,g[0]-1),clamp(Math.floor((e.clientY-r.top)/h),0,g[1]-1)];return{left:r.left+field[0]*w,top:r.top+field[1]*h,width:w,height:h}};'],
 ['shadow();R.clear();R.render(scene,cam)}','shadow();R.clear();if(!parts){R.render(scene,cam);return}const g=grid();R.setScissorTest(true);for(let i=0;i<g[0]*g[1];i++){const x=i%g[0]*vw,y=(g[1]-1-Math.floor(i/g[0]))*vh;R.setViewport(x,y,vw,vh);R.setScissor(x,y,vw,vh);parts.show(i,sets[w]);R.render(scene,cam)}R.setScissorTest(false);R.setViewport(0,0,vw*g[0],vh*g[1])}'],
 // and the page's own pull can take hold at the back too, not only at the front
 ['+(X[i*3+2]-.1)**2','+(X[i*3+2]-G[2])**2'],
 ['const r=cv.getBoundingClientRect();nd.set(','const r=rect(e);nd.set('],
 ['const b=cv.getBoundingClientRect();return[','const b=rect();return['],
 ['const w=Math.round(st.el.clientWidth),h=Math.round(st.el.clientHeight);if(!w||!h)return;if(w!==vw||h!==vh||cv.width!==Math.floor(w*ratio)){vw=w;vh=h;R.setSize(vw,vh,false);','const[w,h]=cell(),g=grid();if(!w||!h)return;if(w!==vw||h!==vh||cv.width!==Math.floor(w*g[0]*ratio)){vw=w;vh=h;R.setSize(vw*g[0],vh*g[1],false);'],
 ['if(st.el.clientWidth!==vw||st.el.clientHeight!==vh)size();','{const c=cell();if(c[0]!==vw||c[1]!==vh)size()}'],
 ['get dirty(){return dirty}};','get dirty(){return dirty},set parts(v){parts=v}};']]));
fs.writeFileSync(V+'ui.js','/* built from ../ui.js by tools/v5.2/build.js. Do not edit it by hand */\n'+swap(read(ROOT+'/ui.js'),'ui.js',[['src="shop/${p.id}-${i+1}.jpg"','src="${p.id===PANTS?"":"../"}shop/${p.id}-${i+1}.jpg"'],
 // the pants: the real flat photos (v5.2/shop/), front and back, in place of the two drawn from the 3D model
 ['const buy=p=>',"PIECES.find(p=>p.id===PANTS).photos=['Washed Black, front','Washed Black, back','Ash, front','Ash, back'];\nconst buy=p=>"],
 // the tee and the leather pants: a way to the three versions next to each other
 ['const closer=p=>',"const COMPARE={'leather-tee':'compare.html','leather-leggings':'compare-pants.html'};\nconst closer=p=>"],
 ['${chips(p)}</div></section>`',"${chips(p)}</div>${COMPARE[p.id]?`<div class=\"cta\"><a class=\"pill\" href=\"${COMPARE[p.id]}\">Compare three versions</a></div>`:''}</section>`"],
 // who fills it out: only shown while somebody does. A pressed button keeps the keyboard's place when the row is written again
 ["if(!s.p.rigid)o+=B('Filled out','fill',!!s.body||!h&&S.full,!h);","if(!s.p.rigid)o+=B('Filled out','fill',!!s.body||!h&&S.full,!h);if(s.me&&h&&s.body)o+=`<span class=\"who\" role=\"group\" aria-label=\"Body shape\">${B('Woman','who:0',S.who==='w')+B('Man','who:1',S.who==='m')}</span>`;"],
 ["if(box._h!==o){box._h=o;box.innerHTML=o}\n","if(box._h!==o){const a=document.activeElement,k=box.contains(a)&&a.dataset.act;box._h=o;box.innerHTML=o;const n=k&&el(`[data-act=\"${k}\"]`,box);if(n)n.focus({preventScroll:true})}\n"],
 // choosing a wash also shows its photos
 ["function shelf(){const p=by(cur),ash=cur===PANTS&&S.wash==='grey';if(!p||!$('buy'))return;","function shelf(){const p=by(cur),ash=cur===PANTS&&S.wash==='grey';if(!p||!$('buy'))return;if(cur===PANTS){const c=document.querySelector('.pics');c.scrollTo({left:c.clientWidth*(ash?2:0),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}"]]));
let h=read(ROOT+'/index.html');h=swap(h,'index.html',[['Manifested Studios v5.1','Manifested Studios v5.2',1],['content="https://kidgonemad.github.io/manifested-/"','content="https://kidgonemad.github.io/manifested-/v5.2/"'],['href="brand/','href="../brand/',1],['href="style.css','href="../style.css']]);
h=h.replace(/<script src="(cloth|ring|story|themes|folds)\.js/g,'<script src="../$1.js').replace(/<script src="(engine|ui)\.js(\?\w+)?"/g,(m,f)=>`<script src="${f}.js?${sha(V+f+'.js')}"`);
const body=fs.existsSync(ROOT+'/body.js')?`<script src="../body.js?${sha(ROOT+'/body.js')}"></script>`:'';if(!body)console.warn('there is no body.js yet: every piece keeps its own shape');
const WHO='<style>.acts .who{flex:none;display:inline-flex;border-radius:980px;box-shadow:inset 0 0 0 1px rgb(128 128 132/.55)}.acts .who button,.acts .who button[aria-pressed=true]{box-shadow:none;background:none;color:var(--soft,var(--mut))}.acts .who button[aria-pressed=true]{background:rgb(128 128 132/.22);color:var(--ink,var(--txt))}</style>';
const own52=swap(h.replace(/<script src="\.\.\/folds\.js[^>]*><\/script>/,()=>`<script src="folds.js?${sha(V+'folds.js')}"></script>`).replace(/(<script src="\.\.\/cloth\.js[^>]*><\/script>)/,(m,a)=>a+body),'index.html',[['</head>',WHO+'\n</head>'],['<script src="folds.js?','<script src="folds.js?']]);fs.writeFileSync(V+'index.html',own52);
// the comparison pages: same head, own script in place of ui.js, no bag. The tee is the one v5.1 shows, so its page keeps v5.1's folds.js and v5.1's body. The pants only have folds in v5.2, so their page loads what v5.2 loads
const compare=(h,file,name,id,back)=>{h=swap(h,'index.html',[['<title>Manifested Studios v5.2</title>',`<title>${name}, three versions | Manifested Studios</title>`],['content="https://kidgonemad.github.io/manifested-/v5.2/"',`content="https://kidgonemad.github.io/manifested-/v5.2/${file}"`],['<meta name="viewport"','<meta name="robots" content="noindex">\n<meta name="viewport"'],['id="home" href="#"','id="home" href="./"'],['</head>',`<link rel="stylesheet" href="compare.css?${sha(V+'compare.css')}">\n</head>`]]);
 h=h.replace(/<div><button id="tobuy"[\s\S]*?<\/div><\/header>/,`<div><a class="back" href="./#${id}">${back}</a></div></header>`).replace(/<dialog[\s\S]*?<\/dialog>\n/,'').replace(/<script src="ui\.js[^>]*><\/script>/,`<script src="compare.js?${sha(V+'compare.js')}"></script>`);if(/tobuy|<dialog|ui\.js/.test(h)||!h.includes('compare.js')){console.error(`STOPPED: ${file} does not fit index.html any more`);process.exit(1)}fs.writeFileSync(V+file,h)};
compare(h,'compare.html','Crop Tee','leather-tee','Back to the tee');
compare(swap(own52,'index.html',[['<main id="app">','<main id="app" data-piece="leather-leggings">']]),'compare-pants.html','Leather Pants','leather-leggings','Back to the pants');
console.log('v5.2 built. Its own files: '+own.join(', '));
