import {createRequire} from 'node:module'
const {chromium}=createRequire('/opt/node-tools/node_modules/x.js')('playwright')
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--remote-debugging-port=9333','--remote-debugging-address=127.0.0.1','--no-proxy-server','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
console.log('open');b.on('disconnected',()=>process.exit(0));setInterval(()=>{},1e6)
