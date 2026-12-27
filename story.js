/* Everything the site says, and where the camera goes as you scroll.
   a / e : camera at the start / end of a chapter: [height (0 hem, 1 top), turn, tilt, zoom (1 = whole piece)]
   len   : how long a chapter holds, in screens.  zip, vel, roll, tug : scrubbed by the scroll, from 0 to 1. */
const PI=Math.PI;
const PIECES=[
{id:'waffle-long-sleeve',z:1.06,n:['‘Bulletproof’','Sweater'],price:145.88,line:'Mid-weight cotton with bullet implants.',sizes:['S','M','L'],
 photos:['Front','Back'],
 specs:['Mid-weight 100% cotton','Custom Manifested Studios bullet implants','Free shipping on all sweaters','Ships within 3 to 5 weeks','Note: this product is not bulletproof'],
 ch:[
 {b:'Mid-weight cotton with bullet implants.',a:[.50,-.62,.05,.96],e:[.50,-.16,.05,1],roll:[.5,.5],len:.45},
 {v:'Bullets',t:'Smashed bullets.',b:'Custom Manifested Studios implants, set into the front.',a:[.60,-.42,.02,3.1],e:[.63,.30,.03,2.7],len:.8,r:1},
 {v:'Neck',t:'Double neck.',b:'One waffle crew worn inside another.',a:[.89,.36,.26,3.2],e:[.885,-.12,.30,3.9],len:.6},
 {v:'Weave',t:'100% cotton.',b:'Mid-weight waffle. Raised bars both ways, soft squares between.',a:[.42,-.25,.02,4.4],e:[.36,-.05,.02,4.0],len:.55,r:1},
 {t:'Push the sleeves up.',b:'Either arm. They stack where you leave them and stay on.',a:[.42,-1.15,.05,1.55],e:[.46,-.75,.05,1.5],roll:[.05,1],len:1.1},
 {t:'Torn across the back.',b:'The outer layer stops at a raw edge. The inner one carries on down.',a:[.60,-2.75,.10,1.5],e:[.62,-3.35,.08,1.7],roll:[.55,.55],len:.8,r:1},
 {t:'Let it drop.',b:'It falls with the weight of real cotton.',a:[.42,-6.0,.34,1.05],drop:1,roll:[.55,.55],len:.9},
 {t:'Your turn.',a:[.5,-6.45,.05,.98],roll:[.5,.5],play:1,len:.35}]},

{id:'strapped-hoodie',z:1.2,n:['‘Restraint’','Zip Hoodie'],price:185.88,line:'Bound with hook-and-loop straps.',sizes:['S','M','L'],
 photos:['Strapped','Loose','Back'],
 specs:['Heather grey zip hoodie bound with hook-and-loop straps','Waffle-lined hood','Structured shoulder panels','Two-way zip','Ships within 3 to 5 weeks'],
 ch:[
 {b:'Bound with hook-and-loop straps.',a:[.50,.55,.05,.96],e:[.50,.08,.05,1],len:.45},
 {v:'Straps',t:'Bound at the waist.',b:'Hook-and-loop straps pull across the front, over the zip.',a:[.44,.45,.04,2.5],e:[.44,-.05,.04,2.3],len:.6,r:1},
 {t:'Peel them off.',b:'Each strap lifts away from the strip underneath.',a:[.44,-.18,.06,2.1],e:[.44,-.42,.06,2.0],vel:[0,1],len:1},
 {t:'Zip it open.',b:'Metal teeth, neck to hem.',a:[.52,-.10,.05,1.35],e:[.50,.16,.05,1.25],zip:[0,1],vel:[1,1],len:1.2,r:1},
 {v:'Shoulders',t:'Structured shoulders.',b:'Panels that stand out past the sleeve.',a:[.70,-.62,.12,2.35],e:[.70,-.28,.14,2.2],zip:[0,0],vel:[1,.6],len:.6},
 {v:'Hood',t:'Waffle‑lined hood.',b:'Padded edge, folded in and stitched.',a:[.88,.02,.08,2.3],e:[.88,-.30,.05,2.2],zip:[.22,.30],vel:[.4,0],len:.6,r:1},
 {v:'Hood down',t:'Drop the hood.',b:'Fleece outside, waffle inside.',a:[.80,-1.9,.14,1.85],e:[.78,-2.75,.12,1.75],hood:[0,1],len:1},
 {t:'Panelled back.',a:[.52,-3.0,.05,1.25],e:[.52,-3.5,.05,1.2],hood:[1,1],len:.6},
 {t:'Let it drop.',b:'Heavy fleece lands heavy.',a:[.42,-6.1,.34,1.05],drop:1,len:.9,r:1},
 {t:'Your turn.',a:[.5,-6.38,.05,.98],play:1,len:.35}]},

{id:'strap-pocket-pants',z:1.04,n:['Slayr','Sweats'],price:206.88,line:'Cut and layered by hand.',sizes:['XS','S','M','L'],
 photos:['Washed Black','Ash'],
 specs:{black:['Washed black cargo sweats, cut and layered by hand','Stacked pouch pockets and double waistband','Distressed by hand, no two alike','Clip hardware at the waist','Ships within 3 to 5 weeks'],grey:['380 GSM terry twill cotton shell','260 GSM waffle knit lining','Cargo belt with hardware','Exaggerated oversized fit','1 of 1 hand distressing','Made in Canada']},
 ch:[
 {b:'Cut and layered by hand.',a:[.50,.50,.05,.96],e:[.50,-.10,.05,1],len:.45},
 {v:'Pouches',t:'Stacked pouch pockets.',b:'Twelve of them, on one belt that wraps the hips.',a:[.735,.62,.10,2.0],e:[.735,-.45,.10,1.9],len:.8,r:1},
 {t:'The belt comes off.',b:'Clip hardware at each side of the waist.',a:[.72,-1.05,.08,1.7],e:[.72,-1.25,.08,1.65],strap:0,len:.6},
 {v:'Waist',t:'Double waistband.',b:'A pair over a pair, with a drawcord on both.',a:[.84,-.45,.16,2.3],e:[.84,.10,.18,2.2],strap:0,len:.6,r:1},
 {v:'Knees',t:'Distressed by hand.',b:'Ripped through to the waffle lining. No two alike.',a:[.44,-.30,.03,2.2],e:[.44,.12,.03,2.1],len:.6},
 {v:'Side pockets',t:'Big side pockets.',b:'Two snaps on each, waffle knit under the flap.',a:[.46,-1.25,.10,2.6],e:[.46,-1.62,.16,2.6],flap:[.2,1.4],len:.8,r:1},
 {v:'Hem',t:'Long enough to stack.',b:'The hem is torn open at the back so it pools over a boot.',grey:['380 GSM terry twill.','Over a 260 GSM waffle knit lining.'],a:[.13,-.75,.12,2.3],e:[.13,-.35,.12,2.4],len:.6,r:1},
 {t:'Let them drop.',b:'Both layers and twelve pouches go down together.',a:[.42,-.5,.34,1.05],drop:1,len:.9},
 {t:'Your turn.',a:[.5,-.12,.05,.98],play:1,len:.35}]},

{id:'leather-tee',n:['‘Second Skin’','Crop Tee'],price:95.88,line:'Faux leather, cropped and fitted.',sizes:['S','M','L'],
 photos:['Front','Back'],specs:['Faux leather cropped tee','Panelled shoulders','Fitted crop','Ships within 3 to 5 weeks'],
 ch:[
 {b:'Faux leather, cropped and fitted.',a:[.5,-.6,.05,.92],e:[.5,-.1,.05,.96],len:.45},
 {v:'Shoulder',t:'Panelled shoulders.',b:'The seam runs from the collar out over the arm.',a:[.80,.75,.30,2.2],e:[.80,.25,.34,2.2],len:.6,r:1},
 {t:'Faux leather.',b:'Turn it and the light slides across.',a:[.45,-.9,.05,1.9],e:[.45,.9,.05,1.8],len:.9},
 {t:'Same cut behind.',a:[.5,2.9,.05,1.2],e:[.5,3.5,.05,1.2],len:.6,r:1},
 {t:'Let it drop.',b:'Coated cloth holds its creases on the way down.',a:[.42,6.0,.34,1.05],drop:1,len:.9},
 {t:'Your turn.',a:[.5,6.18,.05,.94],play:1,len:.35}]},

{id:'thorn-cuff',n:['‘Thr0ugh The','Wire’ Cuff'],price:50.88,line:'9.25 silver plated.',sizes:['One size'],
 photos:['Front','Three-quarter','Side','Top'],specs:['9.25 silver plated','One size fits all, adjustable','In-house oxidization and finishing','First 20 orders ship next day','Expect 0 to 1 weeks shipping'],
 ch:[
 {b:'9.25 silver plated.',a:[.5,-.55,.30,.94],e:[.5,-.05,.24,1],len:.45},
 {v:'Thorns',t:'Every thorn.',b:'Two vines twist round each other the whole way.',a:[.5,.55,.10,2.1],e:[.5,-.55,.14,2.0],len:.9,r:1},
 {t:'Oxidized in house.',b:'Dark in the cuts, bright on the high points.',a:[.5,-1.1,.05,2.8],e:[.5,-1.5,.12,2.5],len:.7},
 {v:'Opening',t:'One size, adjustable.',b:'It opens at the back.',a:[.5,-3.1,.55,1.02],e:[.5,-3.4,.95,1.0],len:.7,r:1},
 {t:'Let it drop.',a:[.42,-6.0,.34,1.05],drop:1,len:.9},
 {t:'Your turn.',a:[.5,-6.45,.26,.98],play:1,len:.35}]},

{id:'camo-shorts',n:['Slayr Shorts','‘Camo’'],price:125.88,line:'Grey camo cargo.',sizes:['S','M','L'],
 photos:['Front','Back'],specs:['Grey camo cargo shorts','Double waistband with drawcord','Stacked pouch pockets','Ships within 3 to 5 weeks'],
 ch:[
 {b:'Grey camo cargo.',a:[.5,.6,.05,.94],e:[.5,.05,.05,.98],len:.45},
 {v:'Waist',t:'Double waistband.',b:'Two gathered bands, a cotton cord through each.',a:[.82,.42,.16,2.0],e:[.78,-.18,.16,2.1],len:.7,r:1},
 {v:'Pockets',t:'Stacked pouch pockets.',b:'Eight of them: three in front, three behind, one on each side.',a:[.50,1.30,.08,1.75],e:[.50,.70,.08,1.7],flap:[.2,1.4],len:.8},
 {v:'Hem',t:'A pair over a pair.',b:'The second hem shows under the first.',a:[.10,.50,.06,2.3],e:[.12,-.20,.06,2.2],len:.6,r:1},
 {t:'All the way round.',b:'Three more pockets behind.',a:[.5,2.7,.05,1.05],e:[.5,3.6,.05,1.05],len:.7},
 {t:'Let them drop.',a:[.42,6.0,.34,1.05],drop:1,len:.9,r:1},
 {t:'Your turn.',a:[.5,6.2,.05,.95],play:1,len:.35}]},

{id:'leather-leggings',z:1.16,n:['‘Second Skin’','Leather Pants'],price:165.88,line:'Faux leather that moves like a second skin.',sizes:['S','M','L'],
 photos:['Front','Back'],specs:['Faux leather pants that move like a second skin','Elastic waist','Slim straight leg with front seam','Ships within 3 to 5 weeks'],
 ch:[
 {b:'Faux leather that moves like a second skin.',a:[.5,-.7,.05,.94],e:[.5,-.15,.05,.98],len:.45},
 {v:'Waist',t:'Elastic waist.',a:[.92,-.3,.22,3.0],e:[.92,.25,.24,2.9],len:.55,r:1},
 {t:'It stretches.',b:'Pull it and it comes back.',a:[.62,.15,.05,1.9],e:[.62,-.10,.05,1.8],tug:[.11,.52,.10,.10,.0,.07],len:1.1},
 {v:'Seam',t:'Slim straight leg.',b:'With a seam down the front.',a:[.35,-.5,.03,1.9],e:[.25,.2,.03,2.1],len:.7,r:1},
 {t:'Let them drop.',a:[.42,-.4,.34,1.05],drop:1,len:.9},
 {t:'Your turn.',a:[.5,-.1,.05,.95],play:1,len:.35}]},

{id:'strapped-hoodie-short',z:1.12,n:['Cropped','Strap Hoodie'],price:null,line:'Short sleeves, same straps.',sizes:['S','M','L'],
 photos:['Front','Back'],specs:['Heather grey zip hoodie, cropped','Hook-and-loop straps at the waist','Waffle-lined hood'],
 ch:[
 {b:'Short sleeves, same straps.',a:[.5,-.55,.05,.94],e:[.5,-.08,.05,.98],len:.45},
 {t:'Peel the straps.',b:'Hook and loop, on pale blue strips across the front.',a:[.36,.35,.05,2.2],e:[.36,-.10,.05,2.0],vel:[0,1],len:1,r:1},
 {t:'Zip it open.',b:'Metal teeth, neck to hem.',a:[.45,-.20,.05,1.45],e:[.45,.15,.05,1.35],zip:[0,1],vel:[1,1],len:1.1},
 {v:'Hood',t:'Waffle‑lined hood.',b:'Padded edge, folded in and stitched.',a:[.86,.5,.10,2.1],e:[.86,-.1,.10,2.0],zip:[.5,0],vel:[1,0],len:.6,r:1},
 {v:'Hood down',t:'Drop the hood.',b:'Fleece outside, waffle inside.',a:[.74,-1.9,.14,1.6],e:[.70,-2.75,.12,1.5],hood:[0,1],len:1},
 {t:'Cropped at the back.',a:[.45,-2.9,.05,1.2],e:[.45,-3.5,.05,1.2],hood:[1,1],len:.6},
 {t:'Let it drop.',a:[.42,-6.0,.34,1.05],drop:1,len:.9,r:1},
 {t:'Your turn.',a:[.5,-6.35,.05,.95],play:1,len:.35}]},
];
/* Cloth numbers. gsm: weight in grams per square metre. knit: stretch stiffness in N/m, low = stretchy. bend: 1 = soft fleece, higher = stiffer.
   The sweats use the studio's own 380 + 260 GSM. The others are usual values for that kind of cloth. */
const FABRIC={
 black:{gsm:640,bend:1.6},grey:{gsm:640,bend:1.6},
 'waffle-long-sleeve':{gsm:520,knit:110,bend:.8},
 'strapped-hoodie':{gsm:420,knit:1400,bend:1.6,soft:6},'strapped-hoodie-short':{gsm:420,knit:1400,bend:1.6,soft:6},
 'leather-tee':{gsm:330,knit:700,bend:2.2,soft:6},'leather-leggings':{gsm:300,knit:95,bend:1.3},
 'camo-shorts':{gsm:500,knit:2500,bend:.35},
};
