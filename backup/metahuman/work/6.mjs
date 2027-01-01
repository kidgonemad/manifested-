import {connect,done} from './c.mjs'
const {b,p}=await connect()
console.log(await p.evaluate(()=>{const f=humanoit.stage.figure,o=[];f.group.traverse(m=>{if(m.isMesh&&m.visible)o.push([m.name||m.material?.name||m.material?.type,m.geometry.attributes.position?.count,m.geometry.index?.count/3,m.isInstancedMesh?m.count:0,Object.entries(m.geometry.attributes).map(([k,a])=>k+':'+a.itemSize).join(' ')].join(' | '))});return [Object.keys(f).join(' '),Object.keys(humanoit.stage.model).join(' '),...o].join('\n')}));done(b)
