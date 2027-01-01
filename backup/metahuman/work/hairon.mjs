// hairon.mjs [color] : loads app/public/him_hair.bin and puts it on through the program's strand view
import {connect,s,done} from './c.mjs'
const {b,p}=await connect();p.setDefaultTimeout(0)
const r=await p.evaluate(async color=>{const a=await(await fetch('/him_hair.bin?'+Date.now())).arrayBuffer(),n=new Uint32Array(a,0,1)[0],q=n*24
  globalThis.HIM_HAIR={count:n,out:new Float32Array(a,4,q*3),shade:new Float32Array(a,4+q*12,n),widths:new Uint8Array(a,4+q*12+n*4,q)}
  const {settings}=await import('/src/hair-studio/curves.js');const had=humanoit.s.look.groom?.cut
  humanoit.edit(st=>{st.look.hair='studio';st.look.hairColor=color;st.look.groom={...settings('waves'),density:600+Math.floor(Math.random()*50),renderMode:'strands',strandDetail:true,adaptiveStrands:false,width:100,frizz:0,clump:0,gloss:32,roots:20,tips:0,...(globalThis.HIM?.groom||{})}})
  await new Promise(f=>setTimeout(f,4000));const o=[];humanoit.stage.scene.traverse(m=>{if(/Hair Studio/.test(m.name))o.push([m.name,m.visible,m.geometry?.instanceCount??0])});return {n,hair:humanoit.s.look.hair,o}},process.argv[2]||'#1c1512')
console.log(s(),JSON.stringify(r).slice(0,500));done(b)
