import {writeFileSync} from 'node:fs'
import {connect,s,done,M} from './c.mjs'
const {b,p}=await connect()
const r=await p.evaluate(()=>{
  const f=humanoit.stage.figure,m=humanoit.stage.model,B=f.body
  const enc=a=>{const u=new Uint8Array(a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength));let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}
  const keys=Object.entries(B).map(([k,v])=>k+(ArrayBuffer.isView(v)?':'+v.constructor.name+v.length:'')).join(' ')
  const uv=B.tileUV??B.uv,tri=B.triangles??B.indices,c=humanoit.stage.camera
  return {keys,uvType:uv?.constructor.name,uvLen:uv?.length,triLen:tri?.length,pos:enc(Float32Array.from(m.positions)),uv:uv&&enc(Float32Array.from(uv)),idx:tri&&enc(Uint32Array.from(tri)),gp:f.group.position.toArray(),cam:{p:c.position.toArray(),fov:c.fov,aspect:c.aspect},eyes:B.head?.eyeCenters}})
for(const k of ['pos','uv','idx'])if(r[k]){writeFileSync(M+'fig_'+k+'.bin',Buffer.from(r[k],'base64'));delete r[k]}
writeFileSync(M+'fig.json',JSON.stringify(r));console.log(s(),JSON.stringify(r).slice(0,2600));done(b)
