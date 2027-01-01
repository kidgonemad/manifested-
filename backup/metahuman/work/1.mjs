import {connect,call,s,done} from './c.mjs'
const {b,p}=await connect('?preset=neutral&study=face-fidelity&quality=Epic&motion=off')
const r=await call(p,'humanoit_head_overview',{file:'head.obj',turn:0});console.log(s(),JSON.stringify(r).slice(0,700));done(b)
