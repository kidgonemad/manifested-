// hairframe.mjs : matrix from the editor's standing pose to the frame of the hair (skull group) -> hairframe.json
import {connect,done,M} from './c.mjs';import {writeFileSync} from 'node:fs'
const {b,p}=await connect();const r=await p.evaluate(()=>{let m;humanoit.stage.scene.traverse(o=>{if(o.name==='Hair Studio')m=o.parent});m.updateWorldMatrix(true,false);return {skull:m.matrixWorld.elements,stature:humanoit.stage.model.stature}})
writeFileSync(M+'hairframe.json',JSON.stringify(r));console.log(r.stature,r.skull.map(x=>+x.toFixed(4)).join(' '));done(b)
