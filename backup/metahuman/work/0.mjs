import {connect,s,done} from './c.mjs'
const {b,p}=await connect('?preset=neutral&quality=Epic&motion=off')
console.log(s(),await p.evaluate(async()=>{
  const {faceFidelityStudy}=await import('/src/content/face-fidelity.js')
  humanoit.edit(st=>{const keep=structuredClone(st.head);faceFidelityStudy(st,humanoit.body.root??humanoit.body);const lashes=st.head.lashes;st.head=keep;st.head.lashes=lashes;st.name='him'
    Object.assign(st.look,{eyeColor:'#4a2f1d',eyeInnerColor:'#6b4427',clothing:false})},'commit',{panel:true})
  return JSON.stringify({v:humanoit.s.head.values,l:humanoit.s.look.faceFidelity,beard:humanoit.s.look.beardStyle}).slice(0,400)}))
done(b)
