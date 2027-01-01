// restore.mjs [state.json]: open the editor fresh and put his saved state back
import {readFileSync} from 'node:fs'
import {connect,s,done,M} from './c.mjs'
const {b,p}=await connect('?preset=neutral&quality=Epic&motion=off')
const st=JSON.parse(readFileSync(M+(process.argv[2]||'him_state.json')))
console.log(s(),await p.evaluate(async h=>{const st=humanoit.snapshot();st.head=h.head;const maps=st.attachments;st.look={...h.look,textureOverrides:false};st.name='him';await humanoit.replace(st,{id:humanoit.saveId,keep:true,fit:false})
  const r=humanoit.stage.renderer;return JSON.stringify({tone:r.toneMapping,exp:r.toneMappingExposure,space:r.outputColorSpace,lights:humanoit.stage.scene?.children.filter(x=>x.isLight).map(l=>l.type+':'+l.intensity.toFixed(2)),keys:Object.keys(humanoit.stage).slice(0,60)})},st))
done(b)
