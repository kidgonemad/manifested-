/* ui.js : three layouts over the same engine.  1 Stacked, 2 Full screen, 3 Line-up */
const $=id=>document.getElementById(id),el=(q,r=document)=>r.querySelector(q),all=(q,r=document)=>[...r.querySelectorAll(q)];
const LOGO='<svg viewBox="14 14 1328 175" aria-hidden="true"><use href="#ms"/></svg>';
const title=p=>p.n.join(' '),money=p=>p.price?'$'+p.price.toFixed(2):'Price not set',LIVE=PIECES;
let V=+(new URLSearchParams(location.search).get('v')||(()=>{try{return localStorage.getItem('ms-look')}catch(e){}})()||1);if(!(V>=1&&V<=3))V=1;
let cur=null,TL=null,size='M',homeY=0,first=true;history.scrollRestoration='manual';
const app=$('app'),vh=()=>innerHeight;

/* ---------- pieces of page ---------- */
const stage=(kind,id,cls='')=>`<div class="stage ${cls}" data-kind="${kind}" data-id="${id}" style="--wk:${LOOK[id].wk||1}">${kind==='story'?'':`<img class="still" src="st/${id}-0.webp" alt="" decoding="async">`}</div>`;
const tone=id=>`style="--bg:${LOOK[id].bg};--ink:#1d1d1f;--soft:#5f5f64"`;
const cta=p=>`<div class="cta"><a class="pill" href="#${p.id}">See it</a><a class="pill ghost" href="#${p.id}/buy">${p.price?'Buy '+money(p):'Sizes'}</a></div>`;
const lineup=(skip)=>`<section class="lineup"><h2>${skip?'Keep looking.':'The line-up.'}</h2><div class="strip">${PIECES.filter(p=>p.id!==skip).map(p=>`<a href="#${p.id}"><img src="st/${p.id}-0.webp" alt="" loading="lazy"><b>${title(p)}</b><span>${money(p)}</span></a>`).join('')}</div></section>`;
const foot=()=>`<footer>${LOGO}<span>Made in Canada</span><a href="https://manifestedstudios.com">manifestedstudios.com</a></footer>`;
const chapters=p=>p.ch.filter(c=>V===3?!c.play:c.t&&!c.play).map(c=>c.grey&&S.wash==='grey'?{...c,t:c.grey[0],b:c.grey[1]}:c);
const shots=p=>p.ch.map((c,i)=>({...c,i})).filter(c=>c.t&&!c.play&&!c.drop);
const highlights=p=>`<section class="hi"><h2>Get the highlights.</h2><div class="cards" tabindex="0" aria-label="Highlights">${shots(p).map(c=>`<figure ${tone(p.id)}><img src="st/${p.id}-${c.i}.webp" alt="" loading="lazy"><figcaption><b>${c.t}</b>${c.b?' '+c.b:''}</figcaption></figure>`).join('')}</div><div class="dots"><button type="button" data-d="-1" aria-label="Previous">‹</button><i></i><button type="button" data-d="1" aria-label="Next">›</button></div></section>`;
const statement=p=>`<section class="say"><p>${LOOK[p.id].say.split(' ').map(w=>`<span>${w}</span>`).join(' ')}</p></section>`;
const facts=p=>`<section class="facts">${LOOK[p.id].facts.map((f,i)=>`<div><b>${f[0]}</b><span>${f[1]}</span></div>`).join('')}</section>`;
const pinned=p=>`<section class="story" data-id="${p.id}" ${tone(p.id)}><div class="pin">${stage('story',p.id)}<div class="caps">${TL.ch.map(c=>!c.t||c.play?'<div></div>':`<div class="cap${c.r?' r':''}"><h2>${c.t}</h2>${c.b?`<p>${c.b}</p>`:''}</div>`).join('')}</div><ol class="tick" aria-hidden="true">${TL.ch.map(()=>'<li></li>').join('')}</ol></div></section>`;
const chips=p=>`<div class="ctl"><div class="views" role="group" aria-label="Views">${views(p).map((v,i)=>`<button type="button" data-view="${i}" aria-pressed="${!i}">${v.t}</button>`).join('')}</div><div class="acts" role="group" aria-label="Try it"></div><p class="tip" role="status"></p></div>`;
const views=p=>[{t:'Front',a:[.5,0,.05,1]},{t:'Side',a:[.5,-1.45,.05,1]},{t:'Back',a:[.5,Math.PI,.05,1]},...shots(p).filter(c=>c.v).map(c=>({t:c.v,a:c.e||c.a}))];
const closer=p=>`<section class="closer" id="closer"><h2>Take a closer look.</h2><div class="panel" ${tone(p.id)}>${stage('closer',p.id)}${chips(p)}</div></section>`;
const buy=p=>`<section class="buy" id="buy"><div class="pics" tabindex="0" aria-label="Photos">${p.photos.map((a,i)=>`<img src="shop/${p.id}-${i+1}.jpg" alt="${title(p)}, ${a.toLowerCase()}" loading="lazy">`).join('')}</div><div class="cfg"><h2 id="bname"></h2><p class="price">${money(p)}</p>${p.id===PANTS?`<h3>Wash</h3><div class="opts"><button type="button" data-wash="black">Washed Black</button><button type="button" data-wash="grey">Ash</button></div>`:''}<h3>Size</h3><div class="opts" id="size">${p.sizes.map(a=>`<button type="button" aria-pressed="${a===size}">${a}</button>`).join('')}</div><button class="pill big" id="add" type="button">Add to bag</button><p class="msg" id="msg" role="status"></p><ul id="specs"></ul></div></section>`;

/* ---------- the three layouts ---------- */
const HOME={
 1:()=>`<h1 class="sr">Manifested Studios</h1><div class="tiles">${PIECES.map((p,i)=>`<section class="tile${i<2?' wide':''}" ${tone(p.id)}><div class="tx"><h2>${title(p)}</h2><p>${p.line}</p>${cta(p)}</div>${stage('tile',p.id)}</section>`).join('')}</div>${foot()}`,
 2:()=>`<h1 class="sr">Manifested Studios</h1>${PIECES.map(p=>`<section class="scene" ${tone(p.id)}>${stage('scene',p.id)}<div class="tx"><h2>${p.n.map(a=>`<span>${a}</span>`).join(' ')}</h2><p>${p.line}</p>${cta(p)}</div></section>`).join('')}${foot()}`,
 3:()=>`<section class="room"><h1>Eight pieces.<br><span>Slide, then tap one.</span></h1><div class="rail" tabindex="0" aria-label="All pieces">${PIECES.map(p=>`<a class="item" href="#${p.id}" aria-label="${title(p)}">${stage('rail',p.id)}</a>`).join('')}</div><div class="card" id="card"></div></section>${foot()}`};
const PAGE={
 1:p=>`<section class="hero" ${tone(p.id)}><div class="tx"><h1>${title(p)}</h1><p>${p.line}</p><p class="price">${money(p)}</p></div>${stage('hero',p.id)}</section>${highlights(p)}${statement(p)}${pinned(p)}${closer(p)}${facts(p)}${buy(p)}${lineup(p.id)}${foot()}`,
 2:p=>`<section class="hero" ${tone(p.id)}>${stage('hero',p.id)}<div class="tx"><h1>${p.n.map(a=>`<span>${a}</span>`).join(' ')}</h1><p>${p.line}</p></div></section>${statement(p)}${pinned(p)}${facts(p)}${closer(p)}${buy(p)}${lineup(p.id)}${foot()}`,
 3:p=>`<section class="desk" data-id="${p.id}"><div class="pin">${stage('cards',p.id)}</div><div class="over"><div class="top"><h1>${title(p)}</h1><p>${p.line}</p></div>${TL.ch.map((c,i)=>!i||c.play?'':`<article class="glass" data-k="${i}"><h2>${c.t}</h2>${c.b?`<p>${c.b}</p>`:''}</article>`).join('')}<div class="hands">${chips(p)}</div></div></section><div class="sheet">${buy(p)}${facts(p)}${lineup(p.id)}</div>${foot()}`};

/* ---------- scroll timeline: a chapter holds for its len, then travels for GAP ---------- */
const GAP=.8;
const plan=p=>{let u=0;const ch=chapters(p).concat(V===3?p.ch.filter(c=>c.play):[]).map((c,i,a)=>{const q={...c,u0:u,u1:u+=(c.len||.6),z:c.zip||[0,0],v:c.vel||[0,0],l:c.roll||[.5,.5],s:c.strap===0?0:1};if(i<a.length-1)u+=GAP;return q});return{ch,total:u}};
function at(u){const C=TL.ch;let k=0;while(k<C.length-1&&u>C[k].u1+GAP*.999)k++;const c=C[k],n=C[Math.min(k+1,C.length-1)],s=clamp((u-c.u0)/(c.u1-c.u0)),r=u>c.u1?ease((u-c.u1)/GAP):0,e=c.e||c.a,P=c.a.map((v,i)=>mix(mix(v,e[i],s),n.a[i],r)),q=f=>mix(mix(c[f][0],c[f][1],s),n[f][0],r),lead=r<.5?c:n;
  return{k,s,r,P,zip:q('z'),vel:q('v'),roll:q('l'),strap:lead.s,drop:!!lead.drop,tug:c.tug&&!r?{q:c.tug,f:Math.sin(Math.PI*s)}:null,side:mix(!c.t||c.drop?0:c.r?-1:1,n.play||n.drop?0:n.r?-1:1,r),dr:mix(c.drop?1:0,n.drop?1:0,r),end:mix(c.play?1:0,n.play?1:0,r)}}

/* ---------- how each kind of stage moves ---------- */
const through=e=>{const r=e.getBoundingClientRect();return(r.top+r.height/2-vh()/2)/vh()};   // -1 above, 0 centred, 1 below
const wide=()=>innerWidth>=834&&innerWidth>innerHeight*.95;
const KINDS={
 tile:(d,p)=>({link:()=>{location.hash=p.id},pose:()=>{const t=clamp(through(d),-1,1);return{P:[.5,-.25+t*1.15,p.id==='thorn-cuff'?.24:.05,1.02],oy:.02}}}),
 scene:(d,p)=>({link:()=>{location.hash=p.id},pose:()=>{const t=clamp(through(d),-1,1);return{P:[.5,-.3+t*1.3,p.id==='thorn-cuff'?.24:.05,wide()?.98:1.04],ox:wide()?.16:0,oy:wide()?0:.115,drop:t<-.22}}}),
 hero:(d,p)=>({pose:()=>{const t=clamp(-through(d),0,1);return{P:[.5,-.45+t*1.2,p.id==='thorn-cuff'?.26:.05,1.02],ox:V===2&&wide()?.16:0,oy:V===2&&!wide()?.10:0}}}),
 rail:(d,p)=>({link:()=>{location.hash=p.id},pose:()=>{const r=d.getBoundingClientRect(),t=clamp((r.left+r.width/2-innerWidth/2)/innerWidth,-1,1);return{P:[.5,-.25+t*2.2,p.id==='thorn-cuff'?.24:.05,1.0]}}}),
 story:(d,p)=>{const box=d.closest('.story'),pin=el('.pin',box);let U=null;return{pin:1,pri:1.4,pose:dt=>{const to=clamp(-box.getBoundingClientRect().top/pin.clientHeight,0,TL.total);U=U===null?to:U+(to-U)*(1-Math.exp(-dt*11));const q=at(U),w=wide();caps(box,U);return q}}},
 cards:(d,p)=>{const box=d.closest('.desk'),L=all('.glass',box),hands=el('.hands',box);let U=null;const o={pin:1,pri:1.4,play:()=>{const r=hands.getBoundingClientRect();return r.top<vh()*.35&&r.bottom>vh()*.6},pose:dt=>{
    const F=vh()*.62,H=vh()*.24;let u=0;const ys=[...L.map(c=>{const r=c.getBoundingClientRect();return[+c.dataset.k,r.top+r.height/2]}),[TL.ch.length-1,hands.getBoundingClientRect().top+vh()*.62]];let pk=0,py=el('.top',box).getBoundingClientRect().top+vh()*.25;
    for(const[k,y]of ys){const c=TL.ch[k],b=TL.ch[pk];if(F>=y-H){pk=k;py=y;u=mix(c.u0,c.u1,clamp((F-y+H)/(2*H)));continue}const a0=py+H,a1=y-H;if(F>a0&&a1>a0)u=mix(b.u1,c.u0,clamp((F-a0)/(a1-a0)));break}
    U=U===null?u:U+(u-U)*(1-Math.exp(-dt*9));const q=at(U);const w=wide();const f=clamp(U/.5);q.ox=w?.13:0;q.oy=w?0:mix(-.085,.10,f)*(1-q.dr)*(1-q.end);q.rule=!o.play();return q}};return o},
 closer:(d,p)=>({play:()=>true,keep:1,pose:()=>({P:[.5,0,p.id==='thorn-cuff'?.26:.05,.98],oy:wide()?0:.0})}),
};
function caps(box,u){const L=el('.caps',box).children,T=all('.tick li',box);TL.ch.forEach((c,i)=>{const d=u<c.u0?u-c.u0:u>c.u1?u-c.u1:0,o=c.play||!c.t?0:1-clamp((Math.abs(d)-.03)/(GAP*.34)),e=L[i],v=o.toFixed(3);if(e._o!==v){e._o=v;e.style.opacity=v;e.style.visibility=o<.004?'hidden':'visible'}if(o>.004)e.style.transform=`translateY(${(-d*vh()*(V===1?.05:.14)).toFixed(1)}px)`;if(T[i])T[i].className=u>c.u0-GAP*.5&&u<=c.u1+GAP*.5?'on':''})}

/* ---------- putting a page up ---------- */
function mount(){E.clear();all('.stage',app).forEach(d=>{const p=by(d.dataset.id),k=KINDS[d.dataset.kind](d,p);E.add({el:d,id:p.id,key:()=>keyOf(p.id),...k})});
  E.prime(cur?[cur]:PIECES.slice(0,2).map(p=>p.id));wire()}
function render(){const p=cur?by(cur):null;document.body.dataset.v=V;document.body.dataset.page=p?'piece':'home';document.documentElement.classList.toggle('snap',V===2&&!p);if(p){TL=plan(p);size=p.sizes.includes('M')?'M':p.sizes[0]}
  app.innerHTML=p?PAGE[V](p):HOME[V]();all('.story').forEach(s=>s.style.setProperty('--len',TL.total.toFixed(3)));$('tobuy').hidden=!p;document.title=p?title(p)+' | Manifested Studios':'Manifested Studios';all('#flip button').forEach((b,i)=>b.setAttribute('aria-pressed',i+1===V));mount();if(p)shelf();onScroll()}
function route(){const[id,part]=location.hash.slice(1).split('/'),p=by(id),next=p?p.id:null,same=next===cur&&!first;if(!same){if(!cur&&!first)homeY=scrollY;cur=next;first=false;render()}
  if(part==='buy')$('buy').scrollIntoView();else if(!same)scrollTo(0,p?0:homeY)}
$('flip').addEventListener('click',e=>{const i=all('#flip button').indexOf(e.target.closest('button'));if(i<0||i+1===V)return;V=i+1;homeY=0;try{localStorage.setItem('ms-look',V)}catch(e){}render();scrollTo(0,0)});
$('home').onclick=e=>{e.preventDefault();homeY=0;if(cur){history.pushState(null,'',location.pathname+location.search);route()}scrollTo(0,0)};
$('tobuy').onclick=()=>{const b=$('buy');b.scrollIntoView({behavior:still||Math.abs(b.getBoundingClientRect().top)>vh()*2.5?'auto':'smooth'})};
addEventListener('hashchange',route);addEventListener('popstate',route);

/* ---------- small behaviours ---------- */
function onScroll(){const h=vh();for(const s of all('.say')){const r=s.getBoundingClientRect(),w=all('span',s),f=clamp((h*.82-r.top)/(r.height*.72+h*.12))*w.length;w.forEach((e,i)=>{const o=(.16+.84*clamp(f-i)).toFixed(2);if(e._o!==o){e._o=o;e.style.opacity=o}})}}
addEventListener('scroll',onScroll,{passive:true});
function wire(){
  for(const s of all('.hi')){const c=el('.cards',s),n=c.children.length,i=el('i',s),step=()=>c.children[1]?c.children[1].offsetLeft-c.children[0].offsetLeft:1,go=()=>{i.textContent=`${Math.min(n,Math.round(c.scrollLeft/step())+1)} of ${n}`};c.addEventListener('scroll',go,{passive:true});go();s.onclick=e=>{const d=e.target.dataset.d;if(d)c.scrollBy({left:d*step(),behavior:still?'auto':'smooth'})}}
  const rail=el('.rail');if(rail){const items=all('.item',rail),card=$('card');let on=-1;const go=()=>{const m=innerWidth/2;let b=0,bd=1e9;items.forEach((it,i)=>{const r=it.getBoundingClientRect(),d=(r.left+r.width/2-m)/r.width,a=Math.abs(d);if(a<bd){bd=a;b=i}it.style.setProperty('--s',(1-.26*clamp(a)).toFixed(3));it.style.setProperty('--o',(1-.55*clamp(a)).toFixed(3))});if(b!==on){on=b;const p=PIECES[b];card.innerHTML=`<h2>${title(p)}</h2><p>${p.line}</p>${cta(p)}<div class="count">${PIECES.map((_,i)=>`<i class="${i===b?'on':''}"></i>`).join('')}</div>`}};rail.addEventListener('scroll',go,{passive:true});requestAnimationFrame(go);
    rail.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();rail.scrollBy({left:d*items[0].offsetWidth,behavior:'smooth'})}})}
  const ctl=el('.ctl');if(ctl&&cur){const L=views(by(cur));ctl.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.view){all('[data-view]',ctl).forEach(x=>x.setAttribute('aria-pressed',x===b));E.act.view(L[+b.dataset.view].a);return}const a=b.dataset.act;if(a==='wash'){S.wash=S.wash==='black'?'grey':'black';E.wash();shelf();acts()}else if(a){const[f,v]=a.split(':');E.act[f](v===undefined?undefined:+v)}}}
  const sz=$('size');if(sz)sz.onclick=e=>{if(e.target.tagName==='BUTTON'){size=e.target.textContent;all('button',sz).forEach(b=>b.setAttribute('aria-pressed',b===e.target))}};
  all('.opts [data-wash]').forEach(b=>b.onclick=()=>{S.wash=b.dataset.wash;E.wash();shelf()});
  const add=$('add');if(add)add.onclick=()=>{const p=by(cur);bag.push([$('bname').textContent,`${size}, ${money(p)}`,p.price]);drawBag();$('msg').textContent=`Added: ${$('bname').textContent}, ${size}.`};
}
const MANY=/pants|shorts|leggings/;
function acts(){const box=el('.acts'),s=E.sim;if(!box)return;if(!s){box.innerHTML=box._h='';return}const h=s.held,B=(t,a,p,d)=>`<button type="button" data-act="${a}"${p===undefined?'':` aria-pressed="${!!p}"`}${d?' disabled':''}>${t}</button>`,it=MANY.test(cur)?'them':'it';let o='';
  if(s.p.zip)o+=B(s.zipTo>.5?'Zip up':'Unzip','zip');if(s.off)o+=B(s.stuck()?'Undo straps':'Close straps','velcro');if(s.roll)o+=B('Left sleeve up','sleeve:0',s.rollTo[0]>.72)+B('Right sleeve up','sleeve:1',s.rollTo[1]>.72);
  if(cur===PANTS)o+=B(S.strap?'Belt off':'Belt on','strap')+B(S.wash==='black'?'Show Ash':'Show Black','wash');if(!s.p.rigid)o+=B('Filled out','fill',!!s.body||!h&&S.full,!h);o+=B('Concrete','floor',S.floor)+B(h?'Drop '+it:'Pick '+it+' up','drop');
  if(box._h!==o){box._h=o;box.innerHTML=o}
  const tip=el('.tip');if(tip)tip.textContent=h?s.p.rigid?'Drag it to swing it.':s.p.zip?'Drag the zip, peel a strap, or pull the cloth.':s.roll?'Drag a cuff up the arm, or pull the cloth.':'Drag the cloth to pull it. Drag beside it to turn.':`Lift ${it} high to hang ${it} back.`;
  if(E.st)E.st.el.classList.toggle('concrete',S.floor)}
E.on('state',acts);
function shelf(){const p=by(cur),ash=cur===PANTS&&S.wash==='grey';if(!p||!$('buy'))return;$('bname').textContent=title(p)+(cur===PANTS?ash?' ‘Ash’ V2':' ‘Washed Black’':'');$('specs').innerHTML=(p.specs.black?p.specs[S.wash]:p.specs).map(a=>`<li>${a}</li>`).join('');$('add').disabled=ash||!p.price;$('add').textContent=ash?'Sold out':p.price?'Add to bag':'Not on sale yet';all('.opts [data-wash]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.wash===S.wash))}
const bag=[];
const drawBag=()=>{$('bagn').textContent=bag.length;$('bagl').innerHTML=bag.map((b,i)=>`<li><span>${b[0]}<br><small>${b[1]}</small></span><button type="button" data-i="${i}">Remove</button></li>`).join('');$('bagm').textContent=bag.length?`Total $${bag.reduce((a,b)=>a+b[2],0).toFixed(2)}`:'Nothing in here yet.';$('out').hidden=!bag.length};
$('bagl').addEventListener('click',e=>{const i=e.target.dataset.i;if(i!==undefined){bag.splice(+i,1);drawBag()}});$('bagbtn').onclick=()=>$('bag').showModal();$('bagx').onclick=()=>$('bag').close();$('bag').addEventListener('click',e=>{if(e.target===$('bag'))$('bag').close()});drawBag();
route();
