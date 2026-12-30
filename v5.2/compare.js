/* compare.js : one piece three times next to each other: the Crop Tee (v5.2/compare.html) and the Leather Pants (v5.2/compare-pants.html).
   There is only one moving cloth. It is drawn three times, so every version gets exactly the same pull at the same moment and only the creases differ. */
(()=>{
const T=THREE,$=q=>document.querySelector(q),W=$('#app').dataset.piece||'leather-tee',PLAIN=W+'-plain',FILE=W+'-folds-plain.bin',legs=W==='leather-leggings';
const[NAME,MANY,ONE]=legs?['Leather Pants','pairs','pair']:['Crop Tee','tees','tee'];
const V=[
 ['GarmentCode','As it was. The creases are a photo and never move.'],
 ['NeDO','Their code as it is. It always springs back smooth.'],
 ['NeDO, changed by us',legs?'Creased when it hangs, stretched when worn.':'Hard bends leave a crease. Photo creases at rest.']];
document.title=NAME+', three versions | Manifested Studios';
const label=(v,i)=>`<b>${i+1}. ${v[0]}</b><span>${v[1]}</span>`;   // on an upright phone a pair of pants is small: there a tap on its name shows that version alone, from close up
$('#app').innerHTML=`<section class="cmp${legs?' legs':''}"><div class="tx"><h1>One pull. Three ${MANY}.</h1><p>Pull any of them. The other two get the same pull.</p></div>
 <div class="trio stage"><img class="still" alt="" src="${vf('st/'+W+'-0.webp')}"></div>
 <ol class="names">${V.map((v,i)=>`<li>${legs?`<button type="button" data-one="${i}" aria-pressed="false">${label(v,i)}</button>`:label(v,i)}</li>`).join('')}</ol>
 <div class="ctl"><div class="acts" role="group" aria-label="Try it"></div><p class="tip" role="status"></p></div>
 <p class="note">All three have the same shape and hang from the same moving cloth. Only the creases are made in a different way.</p></section>`;
const stage=$('.trio'),names=$('.names'),acts=$('.acts'),tip=$('.tip');
if(!E.ok){tip.textContent='This browser can’t show 3D.';return}

/* ---------- three looks on one cloth ---------- */
const twin=(L,look)=>{const mats=new Map();return L.map(m=>{let M=mats.get(m.material);if(!M){M=m.material.clone();M.uniforms={...m.material.uniforms};M.defines={...m.material.defines};mats.set(m.material,M)}
  const g=new T.BufferGeometry();g.setIndex(m.geometry.index);for(const k in m.geometry.attributes)g.setAttribute(k,m.geometry.attributes[k]);
  const c=new T.Mesh(g,M);c.frustumCulled=false;c.userData={...m.userData,look};c.renderOrder=m.renderOrder;return c})};
let second=null,one=-1;const tall=matchMedia('(max-aspect-ratio:115/100)'),alone=()=>legs&&tall.matches?one:-1;   // second: number 2's own folds on the pants. one: which version is shown alone, -1 = all three
if(legs){ // v5.2/folds.js: the shaders learn about folds while the piece is put together, the folds themselves follow in the background
  Folds.sets[PLAIN]={f:FILE,s:Folds.sets[W].s};const sew=Folds.sew,tend=Folds.tend;
  Folds.sew=(w,G,s)=>{if(w!==W)return sew(w,G,s);
    const first=[...G.children],two=twin(first,1),three=twin(first,2);first.forEach(m=>m.userData.look=0);Folds.dim(first);G.add(...two,...three);   // the first one stays as it was, only the light on the floor is the same for all three
    second=Object.assign(Object.create(s),{sheet:null,folds:null,noFolds:null});sew(W,{children:two},second);sew(W,{children:three},s);   // the same cloth, seen by somebody with folds of his own
    const push=s.push;s.push=()=>{push();if(second.folds)second.folds.beat()};Object.defineProperty(s,'both',{get:()=>[second.folds,s.folds]})};
  Folds.tend=(w,...a)=>{tend(w,...a);if(second&&w===W){Folds.open(PLAIN,second);[second,E.sim].forEach((s,i)=>{if(s&&s.noFolds)names.children[i+1].querySelector('span').textContent='This one can’t be shown right now.'})}};
}else{    // v5.1's folds.js: load first, then dress
  // this page shows the tee as v5.1 has it, with v5.1's own folds. v5.2 has newer ones under the same name
  delete OWN['m/leather-tee-folds.bin'];
  Folds.sets[PLAIN]=[FILE,Folds.sets[W][1]];const load=Folds.load,dress=Folds.dress;
  Folds.load=w=>w===W?Promise.all([load(W),load(PLAIN)]):load(w);
  Folds.dress=async(w,G,s)=>{if(w!==W)return dress(w,G,s);
    const first=[...G.children],two=twin(first,1),three=twin(first,2);first.forEach(m=>m.userData.look=0);Folds.dim(first);
    await dress(PLAIN,{children:two},s);const plain=s.folds;await dress(W,{children:three},s);
    if(!plain||s.folds===plain)throw Error('the calculated folds did not load');s.both=[plain,s.folds];
    // the first one stays as it was, only the light on the floor is the same for all three: the sheet with the photographed creases, and nothing calculated
    G.add(...two,...three)}}
const across=()=>legs||stage.clientWidth>stage.clientHeight*1.15;
E.parts={grid:()=>alone()>=0?[1,1]:across()?[3,1]:[1,3],show:(i,G)=>{if(alone()>=0)i=one;if(i===1&&second&&second.folds)second.folds.draw(E.R);for(const m of G.children)m.visible=m.userData.look===i}};

/* ---------- the page pulls by itself: out, hold, let go ---------- */
// where it takes hold (across, how high, front or back), then how far it pulls. The pants: seat, thigh, knee, always on the side you are looking at
const PULLS=legs?[[-.085,.80,-.1,-.05,.03,-.08],[.09,.60,-.1,.05,0,-.08],[-.09,.42,-.1,-.05,-.02,-.09]]:[[-.15,.03,.1,-.05,-.08,.10],[.12,.62,.1,.10,-.03,.12]];let run=-1;const LEN=3.1;
const views=legs?{back:Math.PI,front:0,side:-1.45}:{front:0,back:Math.PI};let view=Object.keys(views)[0];const START=views[view];
let lie=0,near=1,back=1;const pose=(dt,s)=>{lie=clamp(lie+(s.held?-dt*1.8:dt*1.4));const w=across(),f=ease(lie),a=E.cam.aspect;let Z,oy,ox=0,high=legs?.44:.5;
  if(legs){ // as large as the field allows: the whole garment (1.09 m high on her, 1.15 m on him, .39 m with a little room to pull) below its name, or next to it on a phone held sideways. Zooming in keeps the waist where it is, so what grows is the seat
    const L=[...names.querySelectorAll('button')],beside=L[0].offsetWidth<L[0].parentNode.offsetWidth*.7,t=beside?0:Math.max(...L.map(b=>b.offsetHeight))/stage.clientHeight,see=Math.max(mix(beside?1.27:1.21,.62,f)/(.98-t),mix(.39,.62,f)/a);
    Z=Math.max(1.47,1.02/a)/see/1.36*1.32*s.top;oy=beside?.04-f*.1:.04-t/2+f*.05;if(beside)ox=.21*(1-f);near+=(Math.max(1,E.user.z)-near)*(1-Math.exp(-dt*12));high=Math.min(.84,1-.56/near)}
  // lying on the floor it is seen from above. The tee sits a little low, under its name
  else{Z=Math.min(1.4*a,w?1.6:1.58);oy=(w?-.045:-.105)+f*.03}
  const k=(by(W).z||1)*(a>1.05?LOOK[W].wk||1:1);let z=Z;for(let i=0;i<5;i++)z=Z/(1+(k-1)*clamp(2.2-z));
  const q={P:[high,START,.05+.72*f,legs?z:z*(1+.12*f)],ox,oy};if(run>=0){run+=dt;const k=Math.floor(run/LEN),t=run-k*LEN;if(k>=PULLS.length){run=-1;paint()}else{q.rule=true;const f=ease(t/.9)*(t<2.1?1:0);if(t<2.1){const p=PULLS[k].slice();p[2]*=back;p[5]*=back;q.tug={q:p,f}}}}return q};
E.add({el:stage,id:W,key:()=>W,play:()=>true,keep:1,pose});E.prime([W]);

/* ---------- buttons ---------- */
const paint=()=>{const s=E.sim;$('.cmp').classList.toggle('slab',E.ground());if(!s){acts.innerHTML='';return}const h=s.held,B=(t,a,p,d)=>`<button type="button" data-a="${a}"${p===undefined?'':` aria-pressed="${!!p}"`}${d?' disabled':''}>${t}</button>`;
 let o=B('Pull it for me','pull',run>=0,!h)+B(h?'Drop it':'Pick it up','drop')+B('Front','front',view==='front')+B('Back','back',view==='back')+(legs?B('Side','side',view==='side'):'')+B('Filled out','fill',s.body!==false,!h);
 if(legs&&h&&s.body)o+=`<span class="who" role="group" aria-label="Body shape">${B('Woman','who:0',S.who==='w')+B('Man','who:1',S.who==='m')}</span>`;
 if(acts._h!==o){const k=legs&&acts.contains(document.activeElement)&&document.activeElement.dataset.a;acts._h=o;acts.innerHTML=o;const n=k&&$(`[data-a="${k}"]`);if(n)n.focus({preventScroll:true})}
 for(const b of names.querySelectorAll('button')){b.disabled=!tall.matches;b.setAttribute('aria-pressed',+b.dataset.one===alone())}names.classList.toggle('one',alone()>=0);
 tip.textContent=h?`Drag a ${ONE} to pull it. Drag beside it to turn. ${matchMedia('(pointer:coarse)').matches?'Pinch':'Double click'} to zoom.${legs&&tall.matches?' Tap a name for a closer look.':''}`:'Lift it high to hang it back.'};
acts.onclick=e=>{const a=(e.target.dataset||{}).a;if(!a)return;if(a==='pull'){run=run<0?0:-1;back=legs&&Math.cos(E.C.y)>0?-1:1}else{run=-1;if(a in views){view=a;E.act.spin(views[a])}else{const[f,v]=a.split(':');E.act[f](v&&+v)}}paint()};
names.onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=+b.dataset.one;if(one<0)E.user.z=2.4;one=one===n?-1:n;if(one<0)E.user.z=1;paint()};if(legs)tall.onchange=()=>{one=-1;E.user.z=1;paint()};
stage.addEventListener('pointerdown',()=>{if(run>=0){run=-1;paint()}},true);
E.on('state',paint);
})();
