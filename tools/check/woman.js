/* The two people the checks expect, and how a body made of rounded cones is measured with a tape.
   Heights are parts of the body height (Drillis and Contini 1966, the usual table: shoulder .818, elbow .630, hip joint .530, wrist .485, knee .285, ankle .039;
   chest line, narrowest waist, widest hip and crotch are the usual ratios in the 2012 US Army survey, ANSUR II: women .72 .62 .505 .47, men .725 .615 .51 .48).
   Girths are the middle of size M in the European tables (EN 13402-3): women bust 88, waist 72, hip 96 cm, men chest 98, waist 86, hip 101 cm.
   Written down from memory of those tables: this job has no internet. Everything may differ by 5 %, as the plan says; that covers about one size up and down. */
const TOL=.05,one=(H,f,g,name)=>({name,H,GIRTH:g,HEIGHT:Object.fromEntries(Object.entries({shoulder:.818,elbow:.630,wrist:.485,knee:.285,ankle:.039,...f}).map(([k,v])=>[k,v*H]))});
const PEOPLE={w:one(1.72,{bust:.72,waist:.62,hip:.505,crotch:.47},{bust:.88,waist:.72,hip:.96},'woman'),m:one(1.80,{bust:.725,waist:.615,hip:.51,crotch:.48},{bust:.98,waist:.86,hip:1.01},'man')};
/* The leather pants are worn by a curvier woman. That is wanted, not a mistake: the owner chose this shape after a photo and asked for it twice (sculpted, lifting pants).
   So pieces with curvy:1 in body.js have their own row for her waist and hips, the sizes she was given then. The wide trousers show the same shape in part (curvy:.5):
   there the row lies as far between the table and this one as curvy says. All heights, the crotch too, and the 5 % stay as in the table above. */
const CURVY={waist:.66,hip:1.12},FITS=()=>{const p=require('path');return new Function(require('fs').readFileSync(p.join(process.env.CHECK_ROOT||p.resolve(__dirname,'../..'),'body.js'),'utf8').split('/* How a piece is worn')[0]+';return Body.FITS')()};
const inside=(who,piece)=>{const P=PEOPLE[who],u=who==='w'&&(FITS()[piece]||{}).curvy||0,G={...P.GIRTH};for(const k in CURVY)G[k]+=(CURVY[k]-G[k])*u;return u?{...P,GIRTH:G}:P};   // who the checks expect in this piece
/* where a garment sits on somebody who stands, in metres above the ground: [lowest, highest].
   The cloth over the middle of the shoulder lies 0 to 8 cm above the shoulder joint (.818): the shoulder slopes up to the neck.
   A waistband belongs between the widest hip and a little over the narrowest waist. Cuffs end at the wrist (.485), up to 5 cm over it and 7 cm under it for a loose sleeve on a bent arm. */
const SITS=P=>({shoulder:[P.HEIGHT.shoulder-.005,P.HEIGHT.shoulder+.08],band:[P.HEIGHT.hip,P.HEIGHT.waist+.04],hemLong:[-.005,.12],cuff:[P.HEIGHT.wrist-.07,P.HEIGHT.wrist+.07]});
const hull=P=>{P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=L=>{const o=[];for(const p of L){while(o.length>1&&c(o[o.length-2],o[o.length-1],p)<=0)o.pop();o.push(p)}o.pop();return o};return[...h(P),...h(P.slice().reverse())]};
const tape=P=>{if(P.length<3)return 0;const h=hull(P);let s=0;for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length];s+=Math.hypot(a[0]-b[0],a[1]-b[1])}return s};
/* round discs of every cone at height y: [x, z, radius, cone] */
const cut=(C,y)=>{const o=[];C.forEach((q,k)=>{const n=24;for(let i=0;i<=n;i++){const t=i/n,m=(a,b)=>a+(b-a)*t,r=m(q[6],q[7]),d=y-m(q[1],q[4]);if(Math.abs(d)<r)o.push([m(q[0],q[3]),m(q[2],q[5]),Math.sqrt(r*r-d*d),k])}});return o};
// discs that touch each other are one part of the body
const parts=D=>{const id=D.map((_,i)=>i),f=i=>id[i]===i?i:id[i]=f(id[i]);for(let i=0;i<D.length;i++)for(let j=0;j<i;j++)if(Math.hypot(D[i][0]-D[j][0],D[i][1]-D[j][1])<D[i][2]+D[j][2])id[f(i)]=f(j);const m={};D.forEach((d,i)=>(m[f(i)]=m[f(i)]||[]).push(d));return Object.values(m)};
const ring=D=>{const P=[];for(const[x,z,r]of D)for(let a=0;a<32;a++)P.push([x+r*Math.cos(a*Math.PI/16),z+r*Math.sin(a*Math.PI/16)]);return P};
/* an arm is a chain of cones that starts at a shoulder joint, 14 to 24 cm beside the middle and near the top of the trunk, and goes outwards or down from there */
const arms=(C,g,P)=>{const A=C.map(()=>false),S=P.HEIGHT.shoulder,end=(q,e)=>[q[e*3],q[e*3+1]+g,q[e*3+2]],d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);const go=(k,e)=>{A[k]=true;const t=end(C[k],1-e);C.forEach((q,j)=>{if(!A[j])for(const u of[0,1])if(d(end(q,u),t)<.012&&Math.min(q[6],q[7])<.065)go(j,u)})};
 C.forEach((q,k)=>{for(const e of[0,1]){const a=end(q,e),b=end(q,1-e),r=Math.max(q[6],q[7]);if(!A[k]&&Math.abs(a[0])>.13&&Math.abs(a[0])<.26&&Math.abs(a[1]-S)<.12&&r<.075&&a[0]*b[0]>0&&d(a,b)>.10&&(Math.abs(b[0])>Math.abs(a[0])+.05||b[1]<a[1]-.12&&Math.abs(b[0])>Math.abs(a[0])-.02))go(k,e)}});return A};
/* C: cones, g: height of the piece's own zero above the ground, P: who. Gives every size the cones reach */
const measure=(C,g,P)=>{const A=arms(C,g,P),T=C.filter((_,k)=>!A[k]),lo=Math.min(...C.map(q=>Math.min(q[1]-q[6],q[4]-q[7])))+g,hi=Math.max(...T.map(q=>Math.max(q[1]+q[6],q[4]+q[7])))+g,at=y=>{const D=cut(T,y-g);if(!D.length)return null;const Q=parts(D),mid=Q.filter(p=>p.some(d=>Math.abs(d[0])<d[2]*.98)).flat(),R=ring(mid.length?mid:D),x=R.map(p=>p[0]),z=R.map(p=>p[1]);return{one:mid.length?tape(R):0,wide:Math.max(...x)-Math.min(...x),deep:Math.max(...z)-Math.min(...z),front:Math.max(...z)}};
 const o={lo,hi,arms:A.filter(Boolean).length,girth:{},height:{}},E=P.HEIGHT,scan=(a,b,f)=>{let best=null;for(let y=a;y<=b;y+=.005){const s=at(y);if(!s||!s.one)continue;if(!best||f(s.one,best[1]))best=[y,s.one]}return best},has=(a,b)=>lo<=a&&hi>=b;
 if(has(E.waist-.06,E.waist+.08)){const q=scan(E.waist-.10,Math.min(hi-.04,E.waist+.10),(a,b)=>a<b);if(q){o.girth.waist=q[1];o.height.waist=q[0]}}
 if(has(E.crotch+.04,E.hip+.08)){const q=scan(E.crotch+.02,E.hip+.08,(a,b)=>a>b);if(q){o.girth.hip=q[1];o.height.hip=q[0];o.hipWide=at(q[0]).wide}}
 if(has(E.bust-.05,E.bust+.08)){const q=scan(E.bust-.06,E.bust+.05,(a,b)=>a>b);if(q){o.girth.bust=q[1];o.height.bust=q[0];const u=at(E.bust+.09),v=at(E.bust-.11);if(u&&v)o.bustOut=at(q[0]).front-(u.front+v.front)/2}}   // how far the chest stands out in front of the ribs under it and the chest over it
 if(has(E.crotch-.12,E.crotch+.10))for(let y=E.crotch-.12;y<E.hip+.06;y+=.0025){const s=at(y);if(s&&s.one){o.height.crotch=y;break}}
 {let m=-9,w=0;for(const q of C)for(let i=0;i<=24;i++){const t=i/24,x=Math.abs(q[0]+(q[3]-q[0])*t),r=q[6]+(q[7]-q[6])*t,d=Math.abs(x-.105*P.H),y=q[1]+(q[4]-q[1])*t+g;if(d<r)m=Math.max(m,y+Math.sqrt(r*r-d*d));if(Math.abs(y-E.shoulder+.04)<.05)w=Math.max(w,x+r)}if(m>E.shoulder-.2){o.height.shoulder=m;o.shoulderWide=2*w}}   // the top of the shoulder, right over the joint
 return o};
module.exports={TOL,PEOPLE,inside,SITS,measure,cut,parts,arms,tape,ring};
