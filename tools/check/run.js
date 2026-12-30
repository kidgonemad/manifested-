/* Runs the checks of the v5.2 / v6 plan ("What done means", A to J) and writes the table.
   node tools/check/run.js [lane] [piece]      lanes: v51 page flat folds body tell fabric zip break old   (nothing = everything)
   A third word picks one check, for example   run.js body black film   or   film:m  (:w a woman wears it, :m a man)
   Every part is its own process and takes turns on the processor (slot.sh). One line per check: ok, FAIL or "not ready" (a file is missing: that is not a pass).
   The table of the last result of every check is in $CHECK_WORK/all/board/checks.md and checks.json. */
const{spawn}=require('child_process'),fs=require('fs'),path=require('path'),l=require('./lib.js');
const PY=l.PY,SLOT=__dirname+'/slot.sh',js=f=>[process.execPath,path.join(__dirname,f)];
const per=(lane,kind,cmd,ids,checks)=>ids.flatMap(w=>checks.map(c=>({lane,piece:w,key:`${lane}/${w}/${c}`,kind,cmd:[...cmd,w,c]})));
const PLAN={
 v51:()=>[{lane:'v51',piece:'all',key:'v51/all/files',kind:'web',cmd:[...js('v51.js'),'all','files']}],
 page:()=>per('page','web',js('page.js'),l.CLOTH,['open','desk','phone','folds:w','folds:m','speed','load','who']),
 flat:()=>per('flat','web',js('flat.js'),l.ALL,['desk','phone']).concat(per('flat','web',js('flat.js'),l.CLOTH,['rough','layers'])),
 folds:()=>per('folds','sim',[PY,'-I','-B',path.join(__dirname,'folds.py')],l.CLOTH,['file']),
 body:()=>[{lane:'body',piece:'all',key:'body/all/same',kind:'web',cmd:[...js('body.js'),'all','same']},...per('body','web',js('body.js'),l.CLOTH,['film:w','film:m','film2:w','film2:m','film3:w','film3:m','jitter:w','jitter:m','who']),...per('body','web',js('body.js'),['thorn-cuff'],['cuff'])],
 tell:()=>per('tell','web',js('tell.js'),l.CLOTH,['who']),
 fabric:()=>per('fabric','sim',[PY,'-I','-B',path.join(__dirname,'fabric.py')],l.CLOTH,['sheet']),
 laces:()=>per('laces','web',js('laces.js'),['camo-shorts'],['v6:w','v6:m','v52:w','v52:m']),
 zip:()=>per('zip','web',js('zip.js'),['strapped-hoodie','strapped-hoodie-short'],['v51','v52:w','v52:m','v6:w','v6:m']),
 break:()=>[...per('break','web',js('break.js'),l.CLOTH,['hands','calm']),...per('break','web',js('break.js'),['black'],['wash','switch','resize','slow']),...per('break','web',js('break.js'),['strapped-hoodie','leather-tee'],['switch','resize','slow']),...per('break','web',js('break.js'),l.ALL,['six']),...per('break','web',js('break.js'),['black','strapped-hoodie','thorn-cuff'],['sixsize','sixcalm'])],
 old:()=>[['v5.2 test','tools/v5.2/test.js'],['v5.1 test','tools/v5.2/test.js','/'],...['cloth:0','cloth:6','cloth:1','cloth:2','cloth:3','cloth:4','cloth:5','cloth:7','cloth:8','product','touch','wall','wheel','home','nofile','sharp'].map(a=>['v6 '+a,'tools/v6/test.js',a])].map(([n,f,...a])=>({lane:'old',piece:n.split(' ')[0],key:'old/'+n,name:n,kind:'web',cmd:[process.execPath,path.join(l.ROOT,f),...a]}))};
const[,,lane,piece,only]=process.argv,OUT=l.BOARD+'/checks.json',old=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT)):{};
const known=new Set(Object.values(PLAN).flatMap(f=>f().map(j=>j.key)));   // results of checks that don't exist any more go
if(lane&&!PLAN[lane]){console.error('lanes: '+Object.keys(PLAN).join(' '));process.exit(2)}
const jobs=(lane?[lane]:Object.keys(PLAN)).flatMap(k=>PLAN[k]()).filter(j=>!piece||j.piece===piece||j.key.includes('/'+piece)).filter(j=>!only||only.split(',').some(o=>j.key.endsWith('/'+o)||j.key.split('/')[2].split(':')[0]===o));
const run=j=>new Promise(done=>{let out='',err='',late=false;const t0=Date.now(),c=spawn(SLOT,[j.kind,...j.cmd],{env:{...process.env,TH:'1',OMP_NUM_THREADS:'1',CHECK_WORK:l.S,NUMBA_CACHE_DIR:l.TMP+'/numba',NUMBA_NUM_THREADS:'1'},detached:true});c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>err+=d);const t=setTimeout(()=>{late=true;try{process.kill(-c.pid,'SIGKILL')}catch(e){}},9e5);
 c.on('close',k=>{clearTimeout(t);let rows=[];if(j.lane==='old'){const bad=out.split('\n').filter(x=>/FAIL/.test(x)).map(x=>x.slice(0,260));rows=[{lane:'old',piece:j.piece,name:j.name,state:k?'FAIL':'ok',got:k?bad.slice(0,3).join(' // ')||err.slice(-200)||'stopped':(out.match(/(^ok| pass )/gm)||[]).length+' passed',limit:'all pass'}]}
  else{for(const x of out.split('\n'))if(x.startsWith('{'))try{rows.push(JSON.parse(x))}catch(e){}if(late||k||!rows.length)rows.push({lane:j.lane,piece:j.piece,name:j.key.split('/')[2]+' ran to the end',state:'FAIL',got:late?'took over 15 minutes':(err.trim().split('\n').pop()||'no result').slice(0,300),limit:'yes'})}
  done({at:new Date().toISOString().slice(0,16),sec:Math.round((Date.now()-t0)/1000),rows})})});
(async()=>{const n=+process.env.JOBS||4,all=[],todo=[...jobs];await Promise.all([...Array(n)].map(async()=>{while(todo.length){const j=todo.shift(),r=await run(j);const now=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT)):{};now[j.key]=r;for(const k in now)if(!known.has(k))delete now[k];fs.writeFileSync(OUT,JSON.stringify(now,null,1));for(const q of r.rows){all.push(q);console.log(`${q.state.padEnd(9)} ${q.lane} ${q.piece}: ${q.name}: ${q.got}${q.limit?`  [${q.limit}]`:''}${q.more&&q.state!=='ok'?'  ('+q.more+')':''}`)}}}));
 table();const c=s=>all.filter(q=>q.state===s).length;console.log(`${c('ok')} ok, ${c('FAIL')} FAIL, ${c('not ready')} not ready`);process.exit(c('FAIL')?1:0)})();
function table(){const now=JSON.parse(fs.readFileSync(OUT)),R=Object.entries(now).flatMap(([k,v])=>v.rows.map(q=>({...q,at:v.at}))),esc=s=>String(s).replace(/\|/g,'/').replace(/\n/g,' ');let o='# Checks\n\nWritten by tools/check/run.js. The last result of every check.\n\n| lane | ok | FAIL | not ready |\n|---|---|---|---|\n';for(const k of Object.keys(PLAN)){const r=R.filter(q=>q.lane===k),c=s=>r.filter(q=>q.state===s).length;o+=`| ${k} | ${c('ok')} | ${c('FAIL')} | ${c('not ready')} |\n`}
 for(const st of['FAIL','not ready','ok'])o+=`\n## ${st}\n\n| lane | piece | check | measured | limit | when |\n|---|---|---|---|---|---|\n`+R.filter(q=>q.state===st).map(q=>`| ${q.lane} | ${q.piece} | ${esc(q.name)} | ${esc(q.got)}${q.more&&st!=='ok'?'<br>'+esc(q.more):''} | ${esc(q.limit)} | ${q.at.slice(5)} |`).join('\n')+'\n';fs.writeFileSync(l.BOARD+'/checks.md',o)}
