// back.mjs <name>: the strands as the program really draws them (after binding and settling) -> back_<name>.raw (20000 x 24 x 4 floats, slot order)
import {writeFileSync} from 'node:fs';import {connect,s,done,M} from './c.mjs'
const {b,p}=await connect();p.setDefaultTimeout(0);const r=await p.evaluate(()=>{let q;humanoit.stage.scene.traverse(m=>{if(m.name==='Hair Studio fibers')q=m});const d=q.material.uniforms.fiberPath.value.image.data,u=new Uint8Array(d.buffer,d.byteOffset,d.byteLength);let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode(...u.subarray(i,i+32768));return [btoa(t),q.matrixWorld.elements]})
writeFileSync(M+'back_'+process.argv[2]+'.raw',Buffer.from(r[0],'base64'));console.log(s(),r[1].map(x=>+x.toFixed(4)).join(' '));done(b)
