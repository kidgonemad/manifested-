/* Shared by every check: a small web server for the repo, a headless Chrome with software 3D, and the way results are written down.
   A result is one line of JSON on stdout: {lane, piece, name, state: ok | FAIL | not ready, got, limit}. run.js collects them.
   THREE_JS=<three.min.js> serves three.js from disk where the CDN can't be reached. */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const ROOT=process.env.CHECK_ROOT||path.resolve(__dirname,'../..'),S=process.env.CHECK_WORK||path.join(os.tmpdir(),'manifested-check');
// CHECK_WORK=<folder> is where results, pictures and calculated folds (all/w/<piece>) are kept. PY=<python> needs numpy, scipy, numba and pillow; without it the one in $CHECK_WORK/nv, or python3
const PY=process.env.PY||[S+'/nv/bin/python'].find(f=>fs.existsSync(f))||'python3';if(!process.env.THREE_JS&&fs.existsSync(S+'/dl/package/build/three.min.js'))process.env.THREE_JS=S+'/dl/package/build/three.min.js';
const BOARD=process.env.CHECK_BOARD||S+'/all/board',SHOTS=S+'/all/shots',TMP=S+'/all/check';for(const d of[BOARD,SHOTS,TMP])fs.mkdirSync(d,{recursive:true});
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const CLOTH=['leather-tee','leather-leggings','camo-shorts','waffle-long-sleeve','strapped-hoodie','strapped-hoodie-short','black','grey'],ALL=[...CLOTH,'thorn-cuff'];
const wash=w=>/^(black|grey)$/.test(w),pageOf=w=>wash(w)?'strap-pocket-pants':w,v6Of=w=>w==='black'?'strap-pocket-pants-black':w==='grey'?'strap-pocket-pants-ash':w,binOf=w=>wash(w)?w+'.bin':`m/${w}.bin`,foldsOf=w=>`m/${w}-folds.bin`;
// ask(url) may answer: undefined = the normal file, null = 404, {file}, {wait: ms}
const serve=ask=>new Promise(ok=>{const s=http.createServer(async(q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);let f=path.join(ROOT,u.endsWith('/')?u+'index.html':u);const a=ask&&ask(u);if(a&&a.wait)await new Promise(k=>setTimeout(k,a.wait));if(a&&a.file)f=a.file;
 if(a===null||!f.startsWith('/')||!(a&&a.file)&&!f.startsWith(ROOT)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1',()=>ok(s))});
const DESK={viewport:{width:1440,height:900}},PHONE={viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true},LAND={viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true},SMALL={viewport:{width:600,height:560}};
const FLAGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
const chrome=()=>require('playwright').chromium.launch({args:FLAGS});
const HELP=fs.readFileSync(__dirname+'/inpage.js','utf8');
/* a page with ears: err = what may never happen, note = warnings, asked = files it loaded */
const open=async(b,srv,url,opt=SMALL,before)=>{const p=await(await b.newContext({deviceScaleFactor:1,...opt})).newPage(),err=[],note=[],asked=[];p.on('pageerror',e=>err.push(e.message.slice(0,300)));p.on('console',m=>{const t=m.type();if(t==='error'&&!/favicon|Failed to load resource/.test(m.text()))err.push(m.text().slice(0,300));else if(t==='warning'&&!/GPU stall|GL Driver|swiftshader|GroupMarker/i.test(m.text()))note.push(m.text().slice(0,300))});
 p.on('response',r=>{const u=new URL(r.url());if(u.hostname==='127.0.0.1')asked.push(u.pathname);if(r.status()>399&&!/favicon/.test(u.pathname))err.push(r.status()+' '+u.pathname)});
 if(process.env.THREE_JS)await p.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({path:process.env.THREE_JS,contentType:'text/javascript'}));await p.addInitScript(HELP);if(before)await before(p);p.setDefaultTimeout(60000);await p.goto(`http://127.0.0.1:${srv.address().port}${url}`);return Object.assign(p,{err,note,asked})};
/* v5.1 ('/') or v5.2 ('/v5.2/') with one piece live. The page's own clock is stopped: the check winds it */
const live5=async(b,srv,base,w,opt,before)=>{const p=await open(b,srv,base+'#'+pageOf(w),opt,before);await p.waitForFunction(()=>CHK.up(),null,{timeout:70000,polling:150});if(w==='grey'){await p.evaluate(()=>{(0,eval)('S').wash='grey';(0,eval)('E').wash()});await p.waitForFunction(()=>CHK.up()&&CHK.L().sims.grey===CHK.L().sim,null,{timeout:60000,polling:150})}return p};
/* v6, the page with one piece in your hands */
const live6=async(b,srv,w,opt,before)=>{const p=await open(b,srv,'/v6/index.html#cloth-'+v6Of(w),{reducedMotion:'no-preference',...opt},before);await p.waitForFunction(w=>window.__m&&__m.ready&&__m.mode==='cloth'&&__m.live.sim&&__m.live.st.w===w&&document.getElementById('worn').children.length>0,w,{timeout:70000,polling:150});return p};
let bad=0;const say=(lane,piece,name,state,got,limit,more)=>{if(state===true)state='ok';else if(state===false)state='FAIL';if(state==='FAIL')bad++;console.log(JSON.stringify({lane,piece,name,state,got:got===undefined?'':typeof got==='number'?+got.toPrecision(4):String(got).slice(0,400),limit:limit===undefined?'':String(limit),...(more?{more:String(more).slice(0,500)}:{})}))};
/* run one part file: node <lane>.js <piece> [check[:w|:m],…]      :w a woman wears it, :m a man */
const part=(lane,todo)=>{const[,,piece,only]=process.argv;(async()=>{const b=await chrome(),L=only?only.split(','):Object.keys(todo);for(const q of L){const[k,who]=q.split(':');if(!todo[k]){say(lane,piece,k,false,'no such check','');continue}try{await todo[k](piece,b,who||'w')}catch(e){say(lane,piece,q,false,'stopped: '+e.message.split('\n')[0],'has to run')}}await b.close();process.exit(0)})()};
const WHO={w:'woman',m:'man'};
/* who wears it: presses the page's own switch. A page without one has only the woman */
const dress=async(p,lane,piece,who,name)=>{const got=await p.evaluate(w=>CHK.who(w),who);if(!got&&who==='m'){say(lane,piece,'man: '+name,'not ready','no switch Woman | Man on this page','a man can wear it');return false}return true};
module.exports={ROOT,S,PY,BOARD,SHOTS,TMP,CLOTH,ALL,DESK,PHONE,LAND,SMALL,WHO,wash,pageOf,v6Of,binOf,foldsOf,serve,chrome,open,live5,live6,say,part,dress,has:f=>fs.existsSync(path.join(ROOT,f))};
