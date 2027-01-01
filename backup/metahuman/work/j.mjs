import {connect,done,M} from './c.mjs';import {writeFileSync} from 'node:fs'
const {b,p}=await connect();const r=await p.evaluate(()=>{const m=humanoit.stage.model,b=humanoit.runtime.root,names=b.jointNames??b.joints??b.names;return {keys:Object.keys(m).join(' ').slice(0,700),bk:Object.keys(b).join(' ').slice(0,900),rest:Array.from(m.restJoints),pose:Array.from(m.joints),names:Array.isArray(names)?names:null,stature:m.stature,n:m.positions.length/3}})
writeFileSync(M+'joints.json',JSON.stringify(r));console.log(r.keys,'\n--',r.bk,'\n--',r.stature,r.n,r.names?.length,r.rest.length/3);done(b)
