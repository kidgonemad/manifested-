import {writeFileSync} from 'node:fs'
import {connect,done,M} from './c.mjs'
const {b,p}=await connect();const st=await p.evaluate(()=>{const s=humanoit.snapshot();return JSON.stringify({head:s.head,look:s.look,preset:s.preset,targets:s.targets,camera:s.camera})})
writeFileSync(M+'him_state.json',st);console.log(st.length)
console.log(await p.evaluate(()=>{let t=0,o=[];humanoit.stage.figure.group.traverse(m=>{if(m.isMesh&&m.visible){const n=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;t+=n;o.push(m.name+' '+Math.round(n))}});return t+' triangles: '+o.join(', ')}));done(b)
