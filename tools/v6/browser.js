/* A small web server for the repo and a headless Chrome with software 3D, shared by sync.js and test.js.
   THREE_JS=<file> serves three.min.js from disk where the CDN can't be reached. */
const http=require('http'),fs=require('fs'),path=require('path'),ROOT=path.resolve(__dirname,'../..');
const TYPES={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
// find(url) gives the file for a path that starts with /, or null for a 404
const serve=find=>new Promise(ok=>{const s=http.createServer((q,r)=>{const f=find(decodeURIComponent(q.url.split('?')[0]));if(!f){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,()=>ok(s))});
const inside=u=>{const f=path.join(ROOT,u);return f.startsWith(ROOT+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?f:null};
const open=async opt=>{const{chromium}=require('playwright'),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),c=await b.newContext({reducedMotion:'reduce',...opt}),p=await c.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,300))});
 if(process.env.THREE_JS)await p.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({path:process.env.THREE_JS,contentType:'text/javascript'}));return{b,p,errs}};
module.exports={ROOT,serve,inside,open};
