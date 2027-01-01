// sheet.mjs <from> <to>: the detail layers one after the other, same close-up (BOX), pictures S_<i>.png
import {readFileSync} from 'node:fs'
import {connect,s,done,M} from './c.mjs'
const F=JSON.parse(readFileSync(M+'full.json')),full=F.look,L=F.him.layers
const off={mapFaceDetail:100,skinLines:0,skinScatter:0,skinShadow:0,skinTransmission:0,fuzzDensity:0,beardJawDensity:0,beardNeckDensity:0,beardSideburnDensity:0,beardCheeks:0,eyeVeins:0,eyeRing:0,eyeWetness:0,lipFine:0,lipGloss:0,lipWetness:0}
const keys=[[],[],['skinLines'],[],[],['skinScatter','skinShadow','skinTransmission'],['fuzzDensity','beardJawDensity','beardNeckDensity','beardSideburnDensity','beardCheeks'],['eyeVeins','eyeRing','eyeWetness','lipFine','lipGloss','lipWetness']]
const names=['1 base color','2 + pigment','3 + folds','4 + pores','5 + gloss','6 + light in the skin','7 + fuzz, stubble','8 + eyes, lashes, lips']
const {b,p}=await connect();const c=JSON.parse(readFileSync(M+'cams.json')).front,box=(process.env.BOX||'255,440,240,200').split(',').map(Number),k=3.4,w=Math.round(box[2]*k),h=Math.round(box[3]*k)
await p.setViewportSize({width:w,height:h})
const aim=()=>p.evaluate(({c,w,h,box,k})=>{humanoit.ruler=false;(globalThis.HIM??={}).turn=0;const st=humanoit.stage,host=st.renderer.domElement.parentElement;host.style.cssText+=`;position:fixed!important;left:0;top:0;width:${w}px;height:${h}px;z-index:99999;max-width:none;max-height:none`;for(let e=host.parentElement;e&&e!==document.body;e=e.parentElement){e.style.transform='none';e.style.contain='none';e.style.overflow='visible';e.style.zIndex='99998'}
 const cam=st.camera;cam.position.set(...c.pos);cam.up.set(...c.up);st.orbit.target.set(...c.pos.map((x,i)=>x+c.fwd[i]*1.1));cam.fov=c.fov;cam.near=.05;cam.aspect=c.full[0]/c.full[1];cam.setViewOffset(c.full[0]*k,c.full[1]*k,(c.crop[0]+box[0])*k,(c.crop[1]+box[1])*k,w,h);st.orbit.update();cam.updateProjectionMatrix();st.render()},{c,w,h,box,k})
await aim();await p.waitForTimeout(1500)
for(let i=+process.argv[2];i<=+process.argv[3];i++){const look={...off};for(let j=0;j<=i;j++)for(const q of keys[j])look[q]=full[q];for(const q in full)if(!(q in look))look[q]=full[q]
  const l=[i>0?L[0]:0,i>1?L[1]:0,i>2?L[2]:0,i>3?L[3]:0],eye=i>6
  await p.evaluate(({look,l,eye,H})=>{HIM.layers.set(...l);HIM.lash.set(...(eye?H.lash:[0,0]));humanoit.edit(s=>{Object.assign(s.look,look);s.head.lashes=eye?'ShortThin':'none'},'commit',{panel:true});humanoit.stage.render()},{look,l,eye,H:F.him})
  await p.waitForTimeout(500);await aim();await p.waitForTimeout(+(process.env.WAIT||8500));await p.screenshot({path:M+(process.env.TAG||'S')+'_'+i+'.png'});console.log(s(),names[i])}
done(b)
