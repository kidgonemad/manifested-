/* Pictures of the walk in v6, one strip for each person.   node tools/v6/film.js <out.png> <piece> [w|m|wm] [desk|phone|side] [moments]
   Moments: on (filled out), open (hood down, zip open), top (in the air), land, 1, 2 … (after so many steps), turn, stand, up (jumping back), back. Needs THREE_JS where the CDN is blocked. */
const fs=require('fs'),l=require('../check/lib.js'),[,,out,w,who='w',size='desk',...M]=process.argv,o={desk:l.DESK,phone:l.PHONE,side:l.LAND}[size],WANT=M.length?M:['on','top','land','1','2','turn','stand'];
const WHEN={on:'true',open:'true',top:"w.phase==='fall'",land:"w.phase==='land'&&w.t>.1||w.phase==='stand'",turn:'w.g>w.n+2.6||w.rigid',stand:"w.phase==='stand'&&(w.clk===undefined||w.clk>1.2)",up:"w.phase==='jump'&&w.t>.3||w.phase==='lift'&&w.t>.4",back:'!w.phase'};
(async()=>{const b=await l.chrome(),s=await l.serve(),files=[];for(const a of who){const p=await l.live6(b,s,w,o);await p.waitForTimeout(2500);if(a==='m')await p.evaluate(()=>__m.live.act.who('m'));
 // wind the page on by hand until fn says stop, without drawing
 const wind=(fn,n=900)=>p.evaluate(([f,n])=>{const R=__m.R,r=R.render,t=new Function('w','s','return '+f);R.render=()=>{};let k=0;try{for(;k<n;k++){__m.draw(1/60,performance.now()/1000);const s=__m.live.sim;if(t(s.walker||{},s))break}}finally{R.render=r}return k<n},[fn,n]);
 await wind('false',70);const row=[];let on=false;for(const m of WANT){if(m==='open'){await p.evaluate(()=>{const s=__m.live.sim;if(s.hw)s.hoodTo=1;if(s.p.zip)s.zipTo=1});await wind('false',200)}else if(m!=='on'&&!on){on=true;await p.evaluate(()=>__m.live.act.wear(2))}if(m==='up')await p.evaluate(()=>__m.live.act.wear(1));
  if(!await wind(WHEN[m]||`w.g>=${+m-.35}`))console.log(a,m,'never came');const n=`${out}.${a}.${m}.png`;await p.evaluate(()=>__m.draw(1/60,performance.now()/1000));await p.screenshot({path:n});row.push(n)}
 files.push(row);if(p.err.length)console.log(p.err.join(' | '));await p.context().close()}
 // one sheet
 const p=await(await b.newContext()).newPage(),h=size==='side'?250:size==='phone'?640:430,img=f=>`<img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">`;await p.setContent(`<style>body{margin:0;background:#fff;display:inline-block}div{display:flex;gap:4px;margin-bottom:4px}img{height:${h}px}</style>${files.map(r=>`<div>${r.map(img).join('')}</div>`).join('')}`);
 await p.locator('body').screenshot({path:out});for(const f of files.flat())fs.unlinkSync(f);await b.close();process.exit(0)})().catch(e=>{console.error(e.message.slice(0,600));process.exit(1)});
