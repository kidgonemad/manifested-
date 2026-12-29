/* Can you tell who wears it?   node tools/check/tell.js <piece>
   Everything is measured on the cloth as it is drawn in v5.2, filled out and left alone, never on the body inside: a body with the right sizes is no use when the cloth hides it.
   Tops from the front: how far the chest stands out over the ribs under it. Bottoms from the back: how much wider the hips are than the waist, and how far the seat stands out behind the thigh under it.
   Her number has to be clearly larger than his. Wide pieces (sweater, shorts, sweats) may show less of it than tight ones. */
const l=require('./lib.js'),w=process.argv[2];
const TOP=/tee|sleeve|hoodie/.test(w),WIDE=/sleeve|shorts|black|grey/.test(w),mm=v=>(v*1000).toFixed(0)+' mm';
(async()=>{const b=await l.chrome(),s=await l.serve(),p=await l.live5(b,s,'/v5.2/',w,l.SMALL);
 const look=async who=>{await p.evaluate(()=>CHK.free());if(!await p.evaluate(v=>CHK.who(v),who))throw Error('no switch Woman | Man');/* the page itself changes the person: its clock has to run for that */await p.waitForFunction(v=>{const s=CHK.sim();return s.me&&s.me.who===v&&!s.was},who,{timeout:30000,polling:100});return p.evaluate(([who,TOP])=>{CHK.stop();CHK.film(40);CHK.clean();CHK.film(260);CHK.push(20);const s=CHK.sim(),up=Body.up(s.me.list.fit.piece,who),P=Body.PEOPLE[who],D=CHK.drawn(),lift=s.lift||0,Q=[];
   // the cloth itself (the moving points), at heights above the ground. Pockets, straps and laces drawn on top of it would only blur the outline
   for(let i=0;i<s.ns;i++)Q.push([s.xd[i*3],s.xd[i*3+1]-lift+up,s.xd[i*3+2]]);
   const band=(y,h,f)=>Q.filter(q=>Math.abs(q[1]-y)<h&&f(q)),q95=(L,k)=>{if(L.length<4)return null;const v=L.map(k).sort((a,b)=>a-b);return v[Math.floor(v.length*.95)]};
   const front=y=>q95(band(y,.018,q=>Math.abs(q[0])<.14),q=>q[2]),back=y=>q95(band(y,.018,q=>Math.abs(q[0])<.15),q=>-q[2]),wide=y=>{const a=q95(band(y,.018,()=>true),q=>q[0]),b=q95(band(y,.018,()=>true),q=>-q[0]);return a===null||b===null?null:a+b};
   const best=(f,a,b)=>{let m=null,at=0;for(let y=a;y<=b;y+=.01){const v=f(y);if(v!==null&&(m===null||v>m)){m=v;at=y}}return[m,at]};
   const bustY=P.bust[5],seatY=P.seat[5];
   if(TOP){const[m,y]=best(front,bustY-.05,bustY+.07),under=front(y-.11)??front(y-.09);return{out:under===null?null:m-under,at:y}}
   const lo=Math.min(...Q.map(q=>q[1])),hi=Math.max(...Q.map(q=>q[1])),[m,y]=best(back,seatY-.06,seatY+.08),thigh=back(Math.max(lo+.03,y-.16)),[hip]=best(wide,seatY-.08,seatY+.08),waist=wide(hi-.035);return{out:thigh===null?null:m-thigh,ratio:hip/waist,at:y}},[who,TOP])};
 const a=await look('w'),m=await look('m'),need=WIDE?.010:.018;
 if(TOP)l.say('tell',w,'chest from the front: her bust stands out, his does not',a.out!==null&&m.out!==null&&a.out-m.out>=need,`woman ${mm(a.out)}, man ${mm(m.out)} over the ribs`,`${mm(need)} apart`);
 else{l.say('tell',w,'seat from the back: hers is rounder',a.out!==null&&m.out!==null&&a.out-m.out>=need,`woman ${mm(a.out)}, man ${mm(m.out)} behind the thigh`,`${mm(need)} apart`);
  const r=WIDE?.04:.08;l.say('tell',w,'hips from the back: hers are wider than the waist',a.ratio-m.ratio>=r,`woman ${a.ratio.toFixed(2)}, man ${m.ratio.toFixed(2)} of the waist`,`${r} apart`)}
 if(p.err.length)l.say('tell',w,'without errors',false,p.err.join(' | '),'none');await b.close();process.exit(0)})().catch(e=>{l.say('tell',w,'who wears it',false,'stopped: '+e.message.split('\n')[0],'has to run');process.exit(1)});
