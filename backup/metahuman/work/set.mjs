// set.mjs '<json {look,values,anatomy,him,lashes}>' : change his state; him = photo light and skin tint (globalThis.HIM)
import {connect,s,done} from './c.mjs'
const {b,p}=await connect();const o=JSON.parse(process.argv[2]||'{}')
console.log(s(),await p.evaluate(async o=>{const H=globalThis.HIM??={};const {tone,white,iris,lash,...r}=o.him||{};if(lash)H.lash.set(...lash);if(r.layers){H.layers.set(...r.layers);delete r.layers};Object.assign(H,r);if(tone)H.tone.set(...tone);if(white)H.white.set(...white);if(iris)H.iris.set(...iris)
  humanoit.edit(st=>{Object.assign(st.look,o.look||{});if(o.lashType)st.head.lashes=o.lashType;Object.assign(st.head.values,o.values||{});if(o.lashes)Object.assign(st.head.lashes??={},o.lashes)
    if(o.anatomy){st.head.anatomy??={};for(const k of ['left','right'])st.head.anatomy[k]={...st.head.anatomy[k],...(o.anatomy.both||{}),...(o.anatomy[k]||{})}}},'commit',{panel:true})
  humanoit.stage.light.setMood(humanoit.s.look.light,humanoit.s.look);humanoit.stage.render()
  return JSON.stringify({an:humanoit.s.head.anatomy,lashes:humanoit.s.head.lashes,him:{...H,tone:H.tone?.toArray?.()}})},o))
done(b)
