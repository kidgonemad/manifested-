// loadhair.mjs <file.hair> [color] : puts a .hair file on him through the program's own importer (no agreement, nothing leaves the page). Prints how far the roots land from where the file has them
import {readFileSync} from 'node:fs';import {connect,s,done} from './c.mjs'
const {b,p}=await connect();p.setDefaultTimeout(0);const f=process.argv[2];
const r=await p.evaluate(async([d,name,color])=>{globalThis.HIM_HAIR=undefined;const u=Uint8Array.from(atob(d),c=>c.charCodeAt(0));const L=await import('/src/hair-studio/library.js');
  try{const st=await L.readHairFile(new File([u],name));if(color)st.color=color;await L.applyStyle(humanoit,st);await new Promise(q=>setTimeout(q,4000));const o=[];humanoit.stage.scene.traverse(m=>{if(/Hair Studio/.test(m.name))o.push([m.name,m.visible,m.geometry?.instanceCount??0])});return {cut:st.groom.cut,density:st.groom.density,mode:st.groom.renderMode,o}}catch(e){return {error:e.message,stack:String(e.stack).slice(0,400)}}},[readFileSync(f).toString('base64'),f.split('/').pop(),process.argv[3]||''])
console.log(s(),JSON.stringify(r).slice(0,900));done(b)
