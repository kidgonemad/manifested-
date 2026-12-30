/* built from ../ui.js by tools/v5.2/build.js. Do not edit it by hand */
/* ui.js : the page over the engine: stacked tiles, then a product page that scrolls through the live piece */
const $=id=>document.getElementById(id),el=(q,r=document)=>r.querySelector(q),all=(q,r=document)=>[...r.querySelectorAll(q)];
const LOGO='<svg viewBox="14 14 1328 175" aria-hidden="true"><use href="#ms"/></svg>';
const title=p=>p.n.join(' '),money=p=>p.price?'$'+p.price.toFixed(2):'Price not set',LIVE=PIECES;
let cur=null,TL=null,size='M',homeY=0,first=true;history.scrollRestoration='manual';
const app=$('app'),vh=()=>innerHeight;

/* ---------- pieces of page ---------- */
const stage=(kind,id,cls='')=>`<div class="stage ${cls}" data-kind="${kind}" data-id="${id}" style="--wk:${LOOK[id].wk||1}">${kind==='story'?'':`<img class="still" src="${vf(`st/${id}-0.webp`)}" alt="" decoding="async">`}</div>`;
const tone=id=>`style="--bg:${LOOK[id].bg};--ink:#1d1d1f;--soft:#5f5f64"`;
const cta=p=>`<div class="cta"><a class="pill" href="#${p.id}">See it</a><a class="pill ghost" href="#${p.id}/buy">${p.price?'Buy '+money(p):'Sizes'}</a></div>`;
const lineup=(skip)=>`<section class="lineup"><h2>${skip?'Keep looking.':'The line-up.'}</h2><div class="strip">${PIECES.filter(p=>p.id!==skip).map(p=>`<a href="#${p.id}"><img src="${vf(`st/${p.id}-0.webp`)}" alt="" loading="lazy"><b>${title(p)}</b><span>${money(p)}</span></a>`).join('')}</div></section>`;
const foot=()=>`<footer>${LOGO}<span>Made in Canada</span><a href="https://manifestedstudios.com">manifestedstudios.com</a></footer>`;
const chapters=p=>p.ch.filter(c=>c.t&&!c.play).map(c=>c.grey&&S.wash==='grey'?{...c,t:c.grey[0],b:c.grey[1]}:c);
const shots=p=>p.ch.map((c,i)=>({...c,i})).filter(c=>c.t&&!c.play&&!c.drop);
const highlights=p=>`<section class="hi"><h2>Get the highlights.</h2><div class="cards" tabindex="0" aria-label="Highlights">${shots(p).map(c=>`<figure ${tone(p.id)}><img src="${vf(`st/${p.id}-${c.i}.webp`)}" alt="" loading="lazy"><figcaption><b>${c.t}</b>${c.b?' '+c.b:''}</figcaption></figure>`).join('')}</div><div class="dots"><button type="button" data-d="-1" aria-label="Previous">‹</button><i></i><button type="button" data-d="1" aria-label="Next">›</button></div></section>`;
const statement=p=>`<section class="say"><p>${LOOK[p.id].say.split(' ').map(w=>`<span>${w}</span>`).join(' ')}</p></section>`;
const facts=p=>`<section class="facts">${LOOK[p.id].facts.map((f,i)=>`<div><b>${f[0]}</b><span>${f[1]}</span></div>`).join('')}</section>`;
const pinned=p=>`<section class="story" data-id="${p.id}" ${tone(p.id)}><div class="pin">${stage('story',p.id)}<div class="caps">${TL.ch.map(c=>!c.t||c.play?'<div></div>':`<div class="cap${c.r?' r':''}"><h2>${c.t}</h2>${c.b?`<p>${c.b}</p>`:''}</div>`).join('')}</div><ol class="tick" aria-hidden="true">${TL.ch.map(()=>'<li></li>').join('')}</ol></div></section>`;
const chips=p=>`<div class="ctl"><div class="views" role="group" aria-label="Views">${views(p).map((v,i)=>`<button type="button" data-view="${i}" aria-pressed="${!i}">${v.t}</button>`).join('')}</div><div class="acts" role="group" aria-label="Try it"></div><p class="tip" role="status"></p></div>`;
const views=p=>[{t:'Front',a:[.5,0,.05,1]},{t:'Side',a:[.5,-1.45,.05,1]},{t:'Back',a:[.5,Math.PI,.05,1]},...shots(p).filter(c=>c.v).map(c=>({t:c.v,a:c.e||c.a}))];
const COMPARE={'leather-tee':'compare.html','leather-leggings':'compare-pants.html'};
const closer=p=>`<section class="closer" id="closer"><h2>Take a closer look.</h2><div class="panel" ${tone(p.id)}>${stage('closer',p.id)}${chips(p)}</div>${COMPARE[p.id]?`<div class="cta"><a class="pill" href="${COMPARE[p.id]}">Compare three versions</a></div>`:''}</section>`;
PIECES.find(p=>p.id===PANTS).photos=['Washed Black, front','Washed Black, back','Ash, front','Ash, back'];
const buy=p=>`<section class="buy" id="buy"><div class="pics" tabindex="0" aria-label="Photos">${p.photos.map((a,i)=>`<img src="${p.id===PANTS?"":"../"}shop/${p.id}-${i+1}.jpg" alt="${title(p)}, ${a.toLowerCase()}" loading="lazy">`).join('')}</div><div class="cfg"><h2 id="bname"></h2><p class="price">${money(p)}</p>${p.id===PANTS?`<h3>Wash</h3><div class="opts"><button type="button" data-wash="black">Washed Black</button><button type="button" data-wash="grey">Ash</button></div>`:''}<h3>Size</h3><div class="opts" id="size">${p.sizes.map(a=>`<button type="button" aria-pressed="${a===size}">${a}</button>`).join('')}</div><button class="pill big" id="add" type="button">Add to bag</button><p class="msg" id="msg" role="status"></p><ul id="specs"></ul></div></section>`;

/* ---------- the two pages ---------- */
const HOME=()=>`<h1 class="sr">Manifested Studios</h1><div class="tiles">${PIECES.map((p,i)=>`<section class="tile${i<2?' wide':''}" ${tone(p.id)}><div class="tx"><h2>${title(p)}</h2><p>${p.line}</p>${cta(p)}</div>${stage('tile',p.id)}</section>`).join('')}</div>${foot()}`;
const PAGE=p=>`<section class="hero" ${tone(p.id)}><div class="tx"><h1>${title(p)}</h1><p>${p.line}</p><p class="price">${money(p)}</p></div>${stage('hero',p.id)}</section>${highlights(p)}${statement(p)}${pinned(p)}${closer(p)}${facts(p)}${buy(p)}${lineup(p.id)}${foot()}`;

/* ---------- scroll timeline: a chapter holds for its len, then travels for GAP ---------- */
const GAP=.8;
const near=(v,c,end)=>{const q=v.slice();if(!c.drop)q[3]*=v[3]>1.6?(end?1.12:1.62):(end?1.04:1.30);return q};
const plan=p=>{let u=0;const ch=chapters(p).map((c,i,a)=>{const q={...c,u0:u,u1:u+=(c.len||.6),a:near(c.a,c,0),e:near(c.e||c.a,c,1),z:c.zip||[0,0],f:c.flap||[0,0],h:c.hood||[0,0],v:c.vel||[0,0],l:c.roll||[.5,.5],s:c.strap===0?0:1};if(i<a.length-1)u+=GAP;return q});return{ch,total:u}};
function at(u){const C=TL.ch;let k=0;while(k<C.length-1&&u>C[k].u1+GAP*.999)k++;const c=C[k],n=C[Math.min(k+1,C.length-1)],s=clamp((u-c.u0)/(c.u1-c.u0)),r=u>c.u1?ease((u-c.u1)/GAP):0,e=c.e||c.a,P=c.a.map((v,i)=>mix(mix(v,e[i],s),n.a[i],r)),q=f=>mix(mix(c[f][0],c[f][1],s),n[f][0],r),lead=r<.5?c:n;
  return{k,s,r,P,zip:q('z'),flap:q('f'),hood:q('h'),vel:q('v'),roll:q('l'),strap:lead.s,drop:!!lead.drop,tug:c.tug&&!r?{q:c.tug,f:Math.sin(Math.PI*s)}:null,side:mix(!c.t||c.drop?0:c.r?-1:1,n.play||n.drop?0:n.r?-1:1,r),dr:mix(c.drop?1:0,n.drop?1:0,r),end:mix(c.play?1:0,n.play?1:0,r)}}

/* ---------- how each kind of stage moves ---------- */
const through=e=>{const r=e.getBoundingClientRect();return(r.top+r.height/2-vh()/2)/vh()};   // -1 above, 0 centred, 1 below
const wide=()=>innerWidth>=834&&innerWidth>innerHeight*1.15;
const KINDS={
 tile:(d,p)=>({link:()=>{location.hash=p.id},pose:()=>{const t=clamp(through(d),-1,1);return{P:[.5,-.25+t*1.15,p.id==='thorn-cuff'?.24:.05,1.02],oy:.02}}}),
 hero:(d,p)=>({pose:()=>{const t=clamp(-through(d),0,1);return{P:[.5,-.45+t*1.2,p.id==='thorn-cuff'?.26:.05,1.02]}}}),
 story:(d,p)=>{const box=d.closest('.story'),pin=el('.pin',box);let U=null;return{pin:1,pri:1.4,pose:dt=>{const to=clamp(-box.getBoundingClientRect().top/pin.clientHeight,0,TL.total);U=U===null?to:U+(to-U)*(1-Math.exp(-dt*11));const q=at(U),w=wide();q.ox=w?.17*(1-q.dr*.5):0;q.oy=w?0:.13;caps(box,U);return q}}},
 closer:(d,p)=>({play:()=>true,keep:1,pose:()=>({P:[.5,0,p.id==='thorn-cuff'?.26:.05,.98],oy:wide()?0:.0})}),
};
function caps(box,u){const L=el('.caps',box).children,T=all('.tick li',box);TL.ch.forEach((c,i)=>{const d=u<c.u0?u-c.u0:u>c.u1?u-c.u1:0,o=c.play||!c.t?0:1-clamp((Math.abs(d)-.03)/(GAP*.34)),e=L[i],v=o.toFixed(3);if(e._o!==v){e._o=v;e.style.opacity=v;e.style.visibility=o<.004?'hidden':'visible'}if(o>.004)e.style.transform=`translateY(${(-d*vh()*(wide()?.10:.05)).toFixed(1)}px)`;if(T[i])T[i].className=u>c.u0-GAP*.5&&u<=c.u1+GAP*.5?'on':''})}

/* ---------- putting a page up ---------- */
function mount(){E.clear();all('.stage',app).forEach(d=>{const p=by(d.dataset.id),k=KINDS[d.dataset.kind](d,p);E.add({el:d,id:p.id,key:()=>keyOf(p.id),...k})});
  E.prime(cur?[cur]:PIECES.slice(0,2).map(p=>p.id));wire()}
function render(){const p=cur?by(cur):null;document.body.dataset.page=p?'piece':'home';if(p){TL=plan(p);size=p.sizes.includes('M')?'M':p.sizes[0]}
  app.innerHTML=p?PAGE(p):HOME();all('.story').forEach(s=>s.style.setProperty('--len',TL.total.toFixed(3)));$('tobuy').hidden=!p;document.title=p?title(p)+' | Manifested Studios':'Manifested Studios';mount();if(p)shelf();onScroll()}
function route(){const[id,part]=location.hash.slice(1).split('/'),p=by(id),next=p?p.id:null,same=next===cur&&!first;if(!same){if(!cur&&!first)homeY=scrollY;cur=next;first=false;render()}
  if(part==='buy')$('buy').scrollIntoView();else if(!same)scrollTo(0,p?0:homeY)}
$('home').onclick=e=>{e.preventDefault();homeY=0;if(cur){history.pushState(null,'',location.pathname+location.search);route()}scrollTo(0,0)};
$('tobuy').onclick=()=>{const b=$('buy');b.scrollIntoView({behavior:still||Math.abs(b.getBoundingClientRect().top)>vh()*2.5?'auto':'smooth'})};
addEventListener('hashchange',route);addEventListener('popstate',route);

/* ---------- small behaviours ---------- */
function onScroll(){const h=vh();for(const s of all('.say')){const r=s.getBoundingClientRect(),w=all('span',s),f=clamp((h*.82-r.top)/(r.height*.72+h*.12))*w.length;w.forEach((e,i)=>{const o=(.16+.84*clamp(f-i)).toFixed(2);if(e._o!==o){e._o=o;e.style.opacity=o}})}}
addEventListener('scroll',onScroll,{passive:true});
function wire(){
  for(const s of all('.hi')){const c=el('.cards',s),n=c.children.length,i=el('i',s),step=()=>c.children[1]?c.children[1].offsetLeft-c.children[0].offsetLeft:1,go=()=>{i.textContent=`${Math.min(n,Math.round(c.scrollLeft/step())+1)} of ${n}`};c.addEventListener('scroll',go,{passive:true});go();s.onclick=e=>{const d=e.target.dataset.d;if(d)c.scrollBy({left:d*step(),behavior:still?'auto':'smooth'})}}
  const ctl=el('.ctl');if(ctl&&cur){const L=views(by(cur));ctl.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.view){all('[data-view]',ctl).forEach(x=>x.setAttribute('aria-pressed',x===b));E.act.view(L[+b.dataset.view].a);return}const a=b.dataset.act;if(a==='wash'){S.wash=S.wash==='black'?'grey':'black';E.wash();shelf();acts()}else if(a){const[f,v]=a.split(':');E.act[f](v===undefined?undefined:+v)}}}
  const sz=$('size');if(sz)sz.onclick=e=>{if(e.target.tagName==='BUTTON'){size=e.target.textContent;all('button',sz).forEach(b=>b.setAttribute('aria-pressed',b===e.target))}};
  all('.opts [data-wash]').forEach(b=>b.onclick=()=>{S.wash=b.dataset.wash;E.wash();shelf()});
  const add=$('add');if(add)add.onclick=()=>{const p=by(cur);bag.push([$('bname').textContent,`${size}, ${money(p)}`,p.price]);drawBag();$('msg').textContent=`Added: ${$('bname').textContent}, ${size}.`};
}
const MANY=/pants|shorts|leggings/;
function acts(){const box=el('.acts'),s=E.sim;if(!box)return;if(!s){box.innerHTML=box._h='';return}const h=s.held,B=(t,a,p,d)=>`<button type="button" data-act="${a}"${p===undefined?'':` aria-pressed="${!!p}"`}${d?' disabled':''}>${t}</button>`,it=MANY.test(cur)?'them':'it';let o='';
  if(s.hw)o+=B(s.hoodTo>.5||s.again?'Hood up':'Hood down','hood');
  if(s.p.zip)o+=B(s.zipTo>.5?'Zip up':'Unzip','zip');if(s.off)o+=B(s.stuck()?'Undo straps':'Close straps','velcro');if(s.roll)o+=B('Left sleeve up','sleeve:0',s.rollTo[0]>.72)+B('Right sleeve up','sleeve:1',s.rollTo[1]>.72);
  if(s.fl)o+=B(s.flTo.every(v=>v>.5)?'Close pockets':'Open pockets','pockets');
  if(cur===PANTS)o+=B(S.strap?'Belt off':'Belt on','strap')+B(S.wash==='black'?'Show Ash':'Show Black','wash');if(!s.p.rigid)o+=B('Filled out','fill',!!s.body||!h&&S.full,!h);if(s.me&&h&&s.body)o+=`<span class="who" role="group" aria-label="Body shape">${B('Woman','who:0',S.who==='w')+B('Man','who:1',S.who==='m')}</span>`;o+=B('Concrete','floor',E.ground())+B(h?'Drop '+it:'Pick '+it+' up','drop');if(!s.p.rigid)o+=B('Lay flat','lay',!!s.flat);if(!h)o+=B('Flash','flash',S.flash);
  if(box.classList.contains('down')===h){box.classList.toggle('down',!h);box.scrollLeft=0}if(box._h!==o){const a=document.activeElement,k=box.contains(a)&&a.dataset.act;box._h=o;box.innerHTML=o;const n=k&&el(`[data-act="${k}"]`,box);if(n)n.focus({preventScroll:true})}
  const tip=el('.tip');if(tip)tip.textContent=h?s.p.rigid?'Drag it to swing it.':s.fl?'Tap any pocket to open it. Drag the cloth to pull it.':s.p.zip?'Drag the zip, peel a strap, or pull the cloth.':s.roll?'Drag a cuff up the arm, or pull the cloth.':'Drag the cloth to pull it. Drag beside it to turn.':s.flat?'Front and Back turn '+it+' over. Drag to turn the picture.':s.p.rigid?'Drag it around on the concrete.':'Drag the cloth, or lay '+it+' flat for a photo.';
  if(E.st)E.st.el.classList.toggle('concrete',E.ground())}
E.on('state',acts);
function shelf(){const p=by(cur),ash=cur===PANTS&&S.wash==='grey';if(!p||!$('buy'))return;if(cur===PANTS){const c=document.querySelector('.pics');c.scrollTo({left:c.clientWidth*(ash?2:0),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}$('bname').textContent=title(p)+(cur===PANTS?ash?' ‘Ash’ V2':' ‘Washed Black’':'');$('specs').innerHTML=(p.specs.black?p.specs[S.wash]:p.specs).map(a=>`<li>${a}</li>`).join('');$('add').disabled=ash||!p.price;$('add').textContent=ash?'Sold out':p.price?'Add to bag':'Not on sale yet';all('.opts [data-wash]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.wash===S.wash))}
const bag=[];
const drawBag=()=>{$('bagn').textContent=bag.length;$('bagl').innerHTML=bag.map((b,i)=>`<li><span>${b[0]}<br><small>${b[1]}</small></span><button type="button" data-i="${i}">Remove</button></li>`).join('');$('bagm').textContent=bag.length?`Total $${bag.reduce((a,b)=>a+b[2],0).toFixed(2)}`:'Nothing in here yet.';$('out').hidden=!bag.length};
$('bagl').addEventListener('click',e=>{const i=e.target.dataset.i;if(i!==undefined){bag.splice(+i,1);drawBag()}});$('bagbtn').onclick=()=>$('bag').showModal();$('bagx').onclick=()=>$('bag').close();$('bag').addEventListener('click',e=>{if(e.target===$('bag'))$('bag').close()});drawBag();
route();
