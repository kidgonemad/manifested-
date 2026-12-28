/* A new version of a file gets a new address, so nobody sees an old model with new code.   node tools/stamp.js
   Writes the versions of all models and pictures into engine.js (FV), and those of cloth.js, folds.js and engine.js into index.html. */
const fs=require('fs'),R=require('path').resolve(__dirname,'..')+'/',md=f=>require('crypto').createHash('md5').update(fs.readFileSync(R+f)).digest('hex').slice(0,7);
let e=fs.readFileSync(R+'engine.js','utf8'),n=0;const a=e.indexOf('const FV={')+9,b=e.indexOf('}',a)+1,FV=JSON.parse(e.slice(a,b));for(const f in FV)if(fs.existsSync(R+f)&&FV[f]!==md(f)){FV[f]=md(f);n++;console.log('new: '+f)}
fs.writeFileSync(R+'engine.js',e.slice(0,a)+JSON.stringify(FV)+e.slice(b));fs.writeFileSync(R+'index.html',fs.readFileSync(R+'index.html','utf8').replace(/<script src="(cloth|folds|engine)\.js\?\w+">/g,(m,f)=>`<script src="${f}.js?${md(f+'.js')}">`));console.log(n+' new versions');
