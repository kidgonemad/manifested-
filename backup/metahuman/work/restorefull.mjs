// restorefull.mjs <file> : fresh page, neck map, whole state back (body included)
import {readFileSync,existsSync} from 'node:fs';import {connect,s,done,M} from './c.mjs'
const {b,p}=await connect('?preset=neutral&quality=Epic&motion=off');p.setDefaultTimeout(0);const N=M+'app/public/him_neck.bin'
await p.evaluate(d=>{const u=Uint8Array.from(atob(d),c=>c.charCodeAt(0));globalThis.HIM_NECK=new Float32Array(u.buffer)},readFileSync(N).toString('base64'))
console.log(s(),await p.evaluate(async j=>{const st=JSON.parse(j,(k,v)=>v&&v.__t?new globalThis[v.__t](v.a):v);st.look.textureOverrides=false;try{await humanoit.replace(st,{id:humanoit.saveId,keep:true,fit:false})}catch(e){return 'ERROR '+e.message}return 'stature '+humanoit.stage.model.stature},readFileSync(M+(process.argv[2]||'body_full.json'),'utf8')));done(b)
