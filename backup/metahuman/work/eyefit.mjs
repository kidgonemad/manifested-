// lid rows of the model for the present controls and for each control +20 -> eyefit.json
import {connect,s,done,M} from './c.mjs';import {writeFileSync} from 'node:fs'
const {b,p}=await connect();p.setDefaultTimeout(0)
const r=await p.evaluate(async()=>{const {lids,lidRims}=await import('/src/portrait/cornea.js');const ids=['lidUpper','lidLower','outerCanthus','innerCanthus','canthalSpan','lidFoldHeight','lidHood'];const wait=ms=>new Promise(f=>setTimeout(f,ms));const an=()=>humanoit.s.head.anatomy
  const rows=[lids[0][0],lidRims[0],lids[1][0],lidRims[1]],read=()=>{const P=humanoit.stage.model.positions;return rows.map(q=>q.flatMap(i=>[P[3*i],P[3*i+1],P[3*i+2]]))}
  const start=JSON.parse(JSON.stringify({l:an().left,r:an().right}));const out={start,base:read(),rows,ids,d:{}}
  for(const k of ids){for(const [sd,o] of [['left',start.l],['right',start.r]])humanoit.edit(st=>{st.head.anatomy[sd][k]=(o[k]||0)+(o[k]>70?-20:20)});await wait(700);out.d[k]=read();for(const [sd,o] of [['left',start.l],['right',start.r]])humanoit.edit(st=>{st.head.anatomy[sd][k]=o[k]||0});await wait(200)}
  await wait(500);out.back=read();return out})
writeFileSync(M+'eyefit.json',JSON.stringify(r));console.log(s(),Object.keys(r.start.l).length,r.base.map(x=>x.length/3).join(' '));done(b)
