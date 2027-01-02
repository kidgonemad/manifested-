const fs=require('fs');const src=fs.readFileSync('rd/app.js','utf8').split('\n');const a=src.findIndex(l=>l.startsWith('var lc ')),b=src.findIndex(l=>l.startsWith('var Ar '));
const {br,hi}=new Function(src.slice(a,b).join('\n')+';return {br,hi}')();
(async()=>{const S='him_site/',L=['data/body','data/low','cloth/tank_shorts','data/corr','data/wobble','data/clips','hair/bun','hair/bun_seen','hair/bun_seen_all','face/under_v5','anat/anat','anat/skel'];
for(const f of L){const i=JSON.parse(fs.readFileSync(S+f+'.bin.json'))[0],s=new Uint8Array(Buffer.from(i.base64,'base64'));const r=i.head?await br(i.head,s):s.buffer.slice(s.byteOffset,s.byteOffset+s.length);fs.writeFileSync('dec/'+f.split('/')[1]+'.bin',Buffer.from(r));console.log(f,r.byteLength)}
const i=JSON.parse(fs.readFileSync(S+'face/face_v4.json'))[0];const t=await hi(i.head,new Uint8Array(Buffer.from(i.base64,'base64')));fs.writeFileSync('dec/face_v4.json',t);console.log('face',t.length)})()
