import {connect,shot,s,done} from './c.mjs'
const {b,p}=await connect()
const js=process.argv[3];const r=await p.evaluate(js);if(r)console.log(typeof r==='string'?r.slice(0,3000):JSON.stringify(r).slice(0,3000))
if(process.argv[2]!=='-')await shot(p,process.argv[2],+process.argv[4]||14000)
done(b)
