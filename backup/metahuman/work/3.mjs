import {connect,shot,s,done} from './c.mjs'
const {b,p}=await connect()
await p.evaluate(()=>{humanoit.focus('head',false);humanoit.view.orient('front',false)});await shot(p,'m-front',14000)
await p.evaluate(()=>humanoit.view.rotate(-Math.PI/4/.009,0));await shot(p,'m-45',12000)
await p.evaluate(()=>humanoit.view.orient('left',false));await shot(p,'m-90',12000)
done(b)
