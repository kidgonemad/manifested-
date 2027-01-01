// armsolve.mjs <json start angles> : positions of the page for start and every arm angle +4 degrees -> as_*.bin
import {connect,done,M} from './c.mjs';import {writeFileSync} from 'node:fs'
const {b,p}=await connect();p.setDefaultTimeout(0);const base=JSON.parse(process.argv[2]);const get=a=>p.evaluate(async a=>{humanoit.edit(st=>{for(const[k,v]of Object.entries(a))st.angles[k]=v});await new Promise(f=>setTimeout(f,700));const u=new Uint8Array(Float32Array.from(humanoit.stage.model.positions).buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},a)
const w=async(n,a)=>writeFileSync(M+'as_'+n+'.bin',Buffer.from(await get(a),'base64'));await w('0',base)
if(!process.argv[3])for(const j of ['clavicle','upperarm','lowerarm','hand'])for(let x=0;x<3;x++){const a=structuredClone(base);for(const s of 'lr')a[j+'_'+s][x]+=4;await w(j+x,a)}
await get(base);done(b)
