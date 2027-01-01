import {writeFileSync} from 'node:fs'
import {connect,call,s,done,M} from './c.mjs'
const {b,p}=await connect()
const marks=[[341,293.5],[407,293.5],[492,293.5],[560.5,296],[449.5,379],[449.5,410],[449.5,535],[388.7,464.5],[512.2,465],[403,385],[496,385],[449.5,432],[449.5,484]].map(p=>p.map(Math.round))
const o=await call(p,'humanoit_head_overview',{file:'head.obj',turn:0});console.log(s(),o.error||o.overviewId)
const r=await call(p,'humanoit_fit_head',{overviewId:o.overviewId,marks,guardMotion:true,refine:true,...JSON.parse(process.argv[2]||'{}')})
writeFileSync(M+'fit.json',JSON.stringify(r,null,1));const v=x=>x?.All&&JSON.stringify(x.All)
console.log(s(),r.error||'',r.log||'','fitId',r.fitId,'rms',r.alignmentRmsMm,'\ninitial',v(r.initial),'\nsliders',v(r.sliders),'\nfinal',v(r.final),'\nadded',r.addedPoints,r.stop,r.safetyFlags,'limits',r.limits?.length,'controls',r.controls)
if(r.fitId){const a=await call(p,'humanoit_apply_head_fit',{fitId:r.fitId});console.log(s(),JSON.stringify(a))}
done(b)
