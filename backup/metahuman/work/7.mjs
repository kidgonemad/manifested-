import {writeFileSync} from 'node:fs'
import {connect,s,done,M} from './c.mjs'
const {b,p}=await connect()
const r=await p.evaluate(()=>{const B=humanoit.stage.figure.body,enc=a=>{const u=new Uint8Array(a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength));let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};return {base:enc(Uint32Array.from(B.baseIndex)),ridx:enc(Uint32Array.from(B.indices))}})
for(const k in r)writeFileSync(M+'fig_'+k+'.bin',Buffer.from(r[k],'base64'));done(b)
