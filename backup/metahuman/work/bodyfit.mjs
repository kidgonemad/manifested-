// bodyfit.mjs fit|apply : the program's own mesh fit of the standing body (no face), scan from memory
import {readFileSync} from 'node:fs'
import {connect,s,done,M} from './c.mjs'
const {b,p}=await connect();p.setDefaultTimeout(0)
if(process.argv[2]==='fit'){const obj=readFileSync(M+'body_full.obj','utf8');await p.evaluate(obj=>{const f=new File([obj],'body_full.obj');globalThis.bodyStore={id:'local-body',connected:true,readMesh:async()=>f}},obj)}
const r=await p.evaluate(async what=>{const {run}=await import('/src/automation/fit.js');const o={signal:new AbortController().signal,progress(m){(globalThis.fitLog??=[]).push(m)}}
  try{if(what==='fit'){const r=await run(humanoit,'humanoit_fit_mesh',{file:'body_full.obj',axis:'y',units:'cm',variant:'combined',fitFace:false},o);globalThis.FIT_ID=(r?.structuredContent??r?.data??r)?.fitId;return r}
    return await run(humanoit,'humanoit_apply_fit',{fitId:FIT_ID},o)}catch(e){return {error:e.message,stack:String(e.stack).slice(0,600),log:(globalThis.fitLog||[]).slice(-4)}}},process.argv[2])
console.log(s(),JSON.stringify(r).slice(0,1800));done(b)
