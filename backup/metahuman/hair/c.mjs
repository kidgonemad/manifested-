// connect to the open browser; keeps the editor page between jobs
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
const {chromium}=createRequire('/opt/node-tools/node_modules/x.js')('playwright')
export const M='/tmp/claude-0/s/561182722596/scratchpad/v7/lane/hair/mh/'
const t0=Date.now();export const s=()=>((Date.now()-t0)/1000).toFixed(1)+'s'
export async function connect(query){
  const b=await chromium.connectOverCDP('http://127.0.0.1:9343')
  const c=b.contexts()[0]
  let p=c.pages().find(p=>p.url().includes(':5860'))
  if(!p||query){
    p??=c.pages()[0]??await c.newPage()
    await p.setViewportSize({width:760,height:860})
    await p.route('**/*',r=>{const u=new URL(r.request().url());if(['127.0.0.1','localhost'].includes(u.hostname)||['data:','blob:'].includes(u.protocol))return r.continue();console.log('BLOCKED',u.origin);return r.abort()})
    p.on('dialog',d=>{console.log('DIALOG',d.type(),d.message().slice(0,200));(d.type()==='beforeunload'?d.accept():d.dismiss()).catch(()=>{})})
    await p.goto('http://127.0.0.1:5860/editor.html'+query,{waitUntil:'domcontentloaded'})
    await p.waitForFunction(()=>document.documentElement.dataset.ready==='true',null,{timeout:600000,polling:1000})
    await p.evaluate(()=>humanoit.maximize())
    console.log(s(),'editor ready')
  }
  p.setDefaultTimeout(100000)
  p.on('console',m=>{if(m.type()==='error')console.log(s(),m.text().slice(0,300))})
  return {b,p}
}
export async function shot(p,name,wait=9000){
  await p.waitForTimeout(wait)
  const clip=await p.evaluate(()=>{const r=humanoit.stage.renderer.domElement.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})
  await p.screenshot({path:M+name+'.jpg',type:'jpeg',quality:88,clip});console.log(s(),name)
}
// the same function the MCP command calls, with an in-memory project folder that holds one mesh
export async function call(p,name,args){
  if(!await p.evaluate(()=>!!window.meshStore)){
    const obj=readFileSync(M+'head.obj','utf8')
    await p.evaluate(obj=>{const f=new File([obj],'head.obj');window.meshStore={id:'local-test',connected:true,readMesh:async()=>f}},obj)
  }
  const r=await p.evaluate(async([name,args])=>{
    const {headFit}=await import('/src/automation/headfit.js');const {commands}=await import('/src/automation/headfit-protocol.js')
    try{return await headFit(humanoit,name,commands[name].inputSchema.parse(args),{guard(){},signal:new AbortController().signal,progress(m){(window.fitLog??=[]).push(m)}},meshStore)}
    catch(e){return {error:e.message,stack:String(e.stack).slice(0,500),log:window.fitLog?.slice(-3)}}
  },[name,args])
  if(r.image){writeFileSync(M+name+'.png',Buffer.from(r.image.data,'base64'));r.image='saved'}
  return r
}
export const done=b=>process.exit(0)
