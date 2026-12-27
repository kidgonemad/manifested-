/* compare.js : the Crop Tee three times next to each other (v5.2/compare.html).
   There is only one moving cloth. It is drawn three times, so every version gets exactly the same pull at the same moment and only the creases differ. */
(()=>{
const W='leather-tee',PLAIN='leather-tee-plain',T=THREE,$=q=>document.querySelector(q);
const V=[
 ['GarmentCode','As in v5.1. The creases are a photo and never move.'],
 ['NeDO','Their code as it is. It always springs back smooth.'],
 ['NeDO, changed by us','Hard bends leave a crease. Photo creases at rest.']];
document.title='Crop Tee, three versions | Manifested Studios';
$('#app').innerHTML=`<section class="cmp"><div class="tx"><h1>One pull. Three tees.</h1><p>Pull any of them. The other two get the same pull.</p></div>
 <div class="trio stage"><img class="still" alt="" src="${vf('st/'+W+'-0.webp')}"></div>
 <ol class="names">${V.map((v,i)=>`<li><b>${i+1}. ${v[0]}</b><span>${v[1]}</span></li>`).join('')}</ol>
 <div class="ctl"><div class="acts" role="group" aria-label="Try it"></div><p class="tip" role="status"></p></div>
 <p class="note">All three have the same shape and hang from the same moving cloth. Only the creases are made in a different way.</p></section>`;
const stage=$('.trio'),acts=$('.acts'),tip=$('.tip');
if(!E.ok){tip.textContent='This browser can’t show 3D.';return}

/* ---------- three looks on one cloth ---------- */
const load=Folds.load,dress=Folds.dress;
Folds.load=w=>w===W?Promise.all([load(W),load(PLAIN)]):load(w);
const twin=(L,look)=>{const mats=new Map();return L.map(m=>{let M=mats.get(m.material);if(!M){M=m.material.clone();M.uniforms={...m.material.uniforms};M.defines={...m.material.defines};mats.set(m.material,M)}
  const g=new T.BufferGeometry();g.setIndex(m.geometry.index);for(const k in m.geometry.attributes)g.setAttribute(k,m.geometry.attributes[k]);
  const c=new T.Mesh(g,M);c.frustumCulled=false;c.userData={...m.userData,look};c.renderOrder=m.renderOrder;return c})};
Folds.dress=async(w,G,s)=>{if(w!==W)return dress(w,G,s);
  const one=[...G.children],two=twin(one,1),three=twin(one,2),smooth=vf('m/'+W+'-a.webp').split('?')[0];one.forEach(m=>m.userData.look=0);
  await dress(PLAIN,{children:two},s);const plain=s.folds;await dress(W,{children:three},s);
  if(!plain||s.folds===plain)throw Error('the calculated folds did not load');s.both=[plain,s.folds];
  // the first one is v5.1 as it is: the sheet with the photographed creases, and nothing calculated
  for(const m of one){const a=m.material.uniforms.atl;if(a&&a.value&&m.geometry.attributes.aT)m.material.uniforms.atl={value:Folds.photo[W]}}
  G.add(...two,...three)};
const across=()=>stage.clientWidth>stage.clientHeight*1.15;
E.parts={grid:()=>across()?[3,1]:[1,3],show:(i,G)=>{for(const m of G.children)m.visible=m.userData.look===i}};

/* ---------- the page pulls by itself: out, hold, let go ---------- */
const PULLS=[[-.15,.03,.1,-.05,-.08,.10],[.12,.62,.1,.10,-.03,.12]];let run=-1;const LEN=3.1;
// lying on the floor it is seen from above. The tee sits a little low, under its name
let lie=0;const pose=(dt,s)=>{lie=clamp(lie+(s.held?-dt*1.8:dt*1.4));const w=across(),f=ease(lie),a=E.cam.aspect,Z=Math.min(1.4*a,w?1.6:1.58);let z=Z;if(a>1.05)for(let i=0;i<5;i++)z=Z/(1+(LOOK[W].wk-1)*clamp(2.2-z)); // as large as the field allows, with room to pull
  const q={P:[.5,0,.05+.72*f,z*(1+.12*f)],oy:(w?-.045:-.105)+f*.03};if(run>=0){run+=dt;const k=Math.floor(run/LEN),t=run-k*LEN;if(k>=PULLS.length){run=-1;paint()}else{q.rule=true;const f=ease(t/.9)*(t<2.1?1:0);if(t<2.1)q.tug={q:PULLS[k],f}}}return q};
E.add({el:stage,id:W,key:()=>W,play:()=>true,keep:1,pose});E.prime([W]);

/* ---------- buttons ---------- */
const views={front:0,back:Math.PI};let view='front';
const paint=()=>{const s=E.sim;$('.cmp').classList.toggle('slab',E.ground());if(!s){acts.innerHTML='';return}const h=s.held,B=(t,a,p,d)=>`<button type="button" data-a="${a}"${p===undefined?'':` aria-pressed="${!!p}"`}${d?' disabled':''}>${t}</button>`;
 const o=B('Pull it for me','pull',run>=0,!h)+B(h?'Drop it':'Pick it up','drop')+B('Front','front',view==='front')+B('Back','back',view==='back')+B('Filled out','fill',s.body!==false,!h);if(acts._h!==o){acts._h=o;acts.innerHTML=o}
 tip.textContent=h?`Drag a tee to pull it. Drag beside it to turn. ${matchMedia('(pointer:coarse)').matches?'Pinch':'Double click'} to zoom.`:'Lift it high to hang it back.'};
acts.onclick=e=>{const a=(e.target.dataset||{}).a;if(!a)return;if(a==='pull')run=run<0?0:-1;else{run=-1;if(a in views){view=a;E.act.spin(views[a])}else E.act[a]()}paint()};
stage.addEventListener('pointerdown',()=>{if(run>=0){run=-1;paint()}},true);
E.on('state',paint);
})();
