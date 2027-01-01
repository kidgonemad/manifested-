// savefull.mjs <file> : whole state of the page (head, look, body, pose; attachments as keys into this browser's storage)
import {writeFileSync} from 'node:fs';import {connect,done,M} from './c.mjs'
const {b,p}=await connect();const r=await p.evaluate(()=>{const st=humanoit.snapshot();const enc=(k,v)=>ArrayBuffer.isView(v)?{__t:v.constructor.name,a:Array.from(v)}:v;return {j:JSON.stringify(st,enc),att:JSON.stringify(st.attachments,(k,v)=>ArrayBuffer.isView(v)?v.constructor.name+v.length:v).slice(0,900)}});writeFileSync(M+process.argv[2],r.j);console.log(r.j.length,r.att);done(b)
