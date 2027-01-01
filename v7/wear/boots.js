// Test only: our finished clothes (site/body.bin) as one more surface of Photohuman's renderer. Light formulas follow its materials/cloth.js:77-88.
import { BONES } from '../move/move.js';
export async function wear(M, file) { // file: pack/<level>/wear (shop/small.py), otherwise wear_grey
  const e = M.e, gl = e.gl, h = e.human, [{ MeshMaterial }, { imageTexture }] = await Promise.all([import('../engine/src/core/renderer.js'), import('../engine/src/core/gl.js')]);
  const F = file || '/__c/site/wear_grey', J = await (await fetch(F + '.json')).json(), raw = await (await fetch(F + '.bin')).arrayBuffer(), z = new Uint8Array(raw, 0, 2), buf = z[0] === 31 && z[1] === 139 ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raw, T = { float32: Float32Array, uint32: Uint32Array, uint16: Uint16Array, uint8: Uint8Array, int8: Int8Array };
  // packed numbers (lo, hi or k beside them) become what they were; aux: height at rest; ao: only the first number is read
  const arr = n => { const p = J.parts[n]; if (!p) { if (n.endsWith('_aux')) { const x = arr(n.replace('_aux', '_pos')), a = new Float32Array(x.length / 3 * 4); for (let i = 0; i < x.length / 3; i++) a[i * 4] = x[i * 3 + 1]; return a; } throw Error(n); } const a = new T[p.type](buf, p.off, p.n), w = p.shape[1] || 1; if (p.lo) return Float32Array.from(a, (v, i) => p.lo[i % w] + v / 65535 * (p.hi[i % w] - p.lo[i % w])); if (p.k) { const b = Float32Array.from(a, v => v * p.k); if (!n.endsWith('_ao')) return b; const c = new Float32Array(b.length * 2); b.forEach((v, i) => c[i * 2] = v); return c; } return a; };
  const tile = async u => imageTexture(gl, u, { wrap: 'repeat' }), twill = null, jersey = null, LIFT = .0343;
  const lin = c => c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  // dye, sheen | rough, tile per metre, relief, kind (0 tee, 1 trousers, 2 boots, 3 skin)
  const LOOK = { tee: [[.56, .56, .565, .09], [.78, 1.35 / .0128, .6, 0], jersey], seat: [[.104, .095, .081, .05], [.74, 1 / .0096, .65, 1], twill], upper: [[.026, .0262, .027, .05], [.86, 60, 0, 2], twill], sole: [[.017, .0172, .018, 0], [.72, 62, 0, 2], twill], lace: [[.014, .014, .015, .05], [.8, 59, 0, 2], twill], arms: [[0, 0, 0, 0], [.48, 60, 0, 3], twill] }; LOOK.legL = LOOK.legR = LOOK.seat;
  const solid = [[], []];
  const parts = ['upper', 'sole', 'lace'].map(n => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); [['pos', 3], ['nor', 3], ['uv', 2], ['aux', 4], ['ao', 2]].forEach(([k, s], i) => { const a = arr(`${n}_${k}`).slice(); if (!i) for (let j = 1; j < a.length; j += 3) a[j] -= LIFT; if (i < 2 && n !== 'lace') solid[i].push(a); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 0, 0); });
    const I = arr(n + '_idx'), eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null); return { n, vao, count: I.length, look: LOOK[n] };
  });
  const vertex = BONES + BONES.replace(/tBones/g, 'tBonesQ').replace(/\bbone\(/g, 'boneQ(').replace(/\bbootgo\(/g, 'bootgoQ(') + `layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec2 aUv;layout(location=3) in vec4 aAux;layout(location=4) in vec2 aAo;out vec4 vAux;out vec2 vAo;
void geometry(out vec3 P,out vec3 N,out vec3 Q,out vec2 uv){P=bootgo(aPos,vec4(aPos,1));Q=bootgoQ(aPos,vec4(aPos,1));N=bootgo(aPos,vec4(aNor,0));uv=aUv;vAux=aAux;vAo=aAo;
#ifndef SHADOW
 {float k=.06*smoothstep(.055,.1,aPos.y+${LIFT.toFixed(4)});vec3 r=(P-uCam.xyz)*(k/max(length(P-uCam.xyz),.1));P+=r;Q+=r;} /* the shaft is under the trousers: up to 6 cm further away when it is asked what hides what, so it never comes through them */
#endif
}`;
  const fragment = `in vec4 vAux;in vec2 vAo;uniform sampler2D tTile;uniform vec4 uDye,uKind;uniform vec3 uTone;
float D_ch(float NoH,float a){float i=1./a,s2=max(1.-NoH*NoH,.0078);return (2.+i)*pow(s2,i*.5)/(2.*PI);}
vec3 bend(vec3 n,vec2 g){vec3 q0=dFdx(vP),q1=dFdy(vP);vec2 s0=dFdx(vUV),s1=dFdy(vUV);vec3 c1=cross(q1,n),c0=cross(n,q0),T=c1*s0.x+c0*s1.x,B=c1*s0.y+c0*s1.y;float m=max(dot(T,T),dot(B,B));m=m<=0.?0.:inversesqrt(m);return normalize(n-(T*g.x+B*g.y)*m);}
vec3 lift(vec3 n,float h){vec3 x=dFdx(vP),y=dFdy(vP),r1=cross(y,n),r2=cross(n,x);float d=dot(x,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(max(abs(d),1e-12)*n-g);}
void surface(inout Out o){
 vec3 P=vP,V=normalize(uCam.xyz-P);float ff=gl_FrontFacing?1.:-1.;vec3 Ng=normalize(vN)*ff,N=Ng;float px=max(length(dFdx(P)),length(dFdy(P))),kind=uKind.w,nz=ign(gl_FragCoord.xy,uTime.z);
 vec4 t=texture(tTile,vUV*uKind.y);float near=1.-smoothstep(.24,.5,px*uKind.y*4.);vec3 alb=uDye.rgb;float rough=uKind.x,cav=1.,line=0.;
 if(kind<1.5){float hem=vAux.y,side=vAux.x,neck=vAux.z,W=sqrt(6e-7+px*px*.5);float rid=0.,pk=0.;
  if(kind<.5){rid=neck>.5?.0009*smoothstep(.0205,.0175,hem):.0006*smoothstep(.0225,.0205,hem);line=neck>.5?exp(-pow((hem-.0195)/W,2.)):exp(-pow((hem-.018)/W,2.))+exp(-pow((hem-.0225)/W,2.));}
  else{pk=(vnoise(vec3(vUV.y*95.,vUV.x*30.,1.))-.5)*exp(-side/.011)*.0011;rid=.0007*smoothstep(.0075,.0050,side)+.0008*smoothstep(.0225,.0205,hem);line=exp(-pow(side/W,2.))+exp(-pow((hem-.0215)/W,2.));pk+=(fbm(P*34.)-.5)*.0022;}
  N=lift(N,(rid+pk)*min(1.,.0025/px));N=bend(N,(t.xy*2.-1.)*uKind.z*near);cav=mix(1.,1.-.9*uKind.z*uKind.z+(1.1-1.+.9*uKind.z*uKind.z)*mix(.645,smoothstep(0.,.92,t.b),near),1.);
  float wash=fbm(P*34.)-.47,wash2=vnoise(P*11.+7.)-.5;alb*=1.+(t.a-.5)*2.*.10*near;alb*=1.+(kind<.5?.05:.22)*(wash*.6+wash2*.5);if(kind>.5)alb*=1.+clamp(vAo.y*1.1,-.30,.55);alb*=1.-.42*min(1.,line)*min(1.,.0012/W);}
 else if(kind<2.5){ // black nubuck work boot: q = across, along from the heel (metres), hb = height. Overlays with double seams, a worn toe, dust; the sole with welt stitches and lugs
  vec2 q=vUV;float hb=vAux.x,W=sqrt(1.4e-7+px*px*.3),fade=min(1.,.0016/px),st=0.,ov=0.,groove=0.;bool sole=uKind.y>61.5,lace=uKind.y<59.5;
  float nap=fbm(P*420.)-.5,mott=fbm(P*26.)-.5,worn=fbm(P*70.+3.)-.5;
  if(!sole&&!lace){float cap=q.y-(.212-9.*q.x*q.x-.10*max(hb-.05,0.)),qu=q.y-(.128+.55*(hb-.05)),hc=q.y-(.050-.35*(hb-.05)),top=.198-hb;
   // each overlay lies a millimetre above what it is sewn on
   ov=.0011*(smoothstep(-.0006,.0006,cap)+smoothstep(.0006,-.0006,qu)*step(.045,abs(q.x)+hb*.3)+smoothstep(.0006,-.0006,hc)+smoothstep(.0006,-.0006,top));
   float d1=min(min(abs(cap-.0025),abs(cap-.0055)),min(min(abs(qu+.0025),abs(qu+.0055)),min(abs(hc+.0025),abs(top-.004))));float dash=smoothstep(.25,.45,abs(fract((q.x+hb)*260.)-.5)*2.);
   st=exp(-pow(d1/W,2.))*mix(1.,dash,smoothstep(.0012,.0005,px));groove=exp(-pow(min(min(abs(cap),abs(qu)),abs(hc))/W,2.));
   float flex=smoothstep(.150,.168,q.y)*smoothstep(.215,.195,q.y)*smoothstep(.045,.075,hb);ov+=flex*(fbm(vec3(q.x*22.,q.y*150.,1.))-.5)*.0030;ov+=mott*.0014;}
  if(sole){float per=fract((q.y+abs(q.x)*.35)*62.);groove=smoothstep(.42,.5,abs(per-.5)*1.)*0.+smoothstep(.30,.36,abs(per-.5))*smoothstep(.019,.016,hb);ov=-.0026*groove+.0008*smoothstep(.0225,.0235,hb);st=exp(-pow((hb-.0285)/W,2.))*smoothstep(.3,.5,abs(fract(q.y*150.+q.x*40.)-.5)*2.);}
  N=lift(N,(ov+nap*.00022)*fade);float up=saturate(N.y);
  alb*=1.+nap*.5*fade+mott*.45;alb=mix(alb,alb*1.7+.006,saturate(.35+worn*2.)*smoothstep(.19,.25,q.y)*(sole?0.:.6)); // rubbed toe
  float dust=saturate(.18+mott*1.4+worn*.8)*(.35*smoothstep(.075,.03,hb)+.30*up)+(sole?.10:0.);alb=mix(alb,vec3(.120,.110,.097),dust*.42);
  alb*=1.-.55*groove*(sole?1.:fade);alb=mix(alb,sole?vec3(.10,.095,.085):vec3(.012),st*(sole?.5:.6)*min(1.,.0012/W));cav=1.-.45*groove;rough=sole?.72:.86;}
 else{float m=fbm(P*38.)-.5,b=fbm(P*11.)-.5;alb=uTone*(1.+m*.16+b*.14);N=lift(N,(fbm(P*vec3(420.,300.,420.))-.5)*.00018*min(1.,.002/px));}
 if(dot(N,V)<.05)N=normalize(N+V*(.05-dot(N,V)));float NoV=saturate(dot(N,V))+1e-3,a=rough*rough,bake=min(1.,vAo.x/.74)*(ff>0.?1.:.4),ao=screenAO(gl_FragCoord.xy),dao=cav*mix(1.,bake,.85);
 vec3 dif=envDiffuse(N)*aoBounce(min(ao,1.)*dao,alb),spc=vec3(0),sc=mix(vec3(1),sqrt(alb),.55)*uDye.w;float sh[4];for(int i=0;i<4;i++)sh[i]=1.;vec3 back=uFlags.x>.5?.30*alb*alb:vec3(0);bool skin=kind>2.5;vec3 wr=skin?vec3(.11,.085,.075):vec3(.14);
 for(int i=0;i<lightCount();i++){vec3 l=uLDir[i].xyz;float gm=dot(Ng,l),nl=dot(N,l);if(gm<-.25){sh[i]=0.;continue;}float s=shadow(i,P,Ng,nz,.0011);sh[i]=s;vec3 w=saturate((nl+wr)/((1.+wr)*(1.+wr)))*smoothstep(-.25,.12,gm);w*=saturate(nl+2.*dao*dao-1.+.35)*.5+.5;dif+=uLCol[i].rgb*w*mix(back,vec3(1),s)/PI;
  float c=saturate(nl);if(c>0.){vec3 h=normalize(l+V);float nh=saturate(dot(N,h));spc+=sc*uLCol[i].rgb*c*s*D_ch(nh,.42)/(4.*(c+NoV-c*NoV))*dao;if(uLCol[i].w>.5)spc+=uLCol[i].rgb*c*s*D_GGX(nh,a)*V_Smith(NoV,c,a)*F_Schlick(.04,saturate(dot(l,h)))*dao;}}
 vec3 R=reflect(-V,N);vec2 q=envBRDF(rough,NoV);float so=specOcc(NoV,ao*dao,rough);vec3 er=envSpecular(R,rough);if(kind>1.5&&kind<2.5)er=vec3(luma(er));vec3 env=er*(.04*q.x+q.y*.8)*so*specShadow(R,rough,sh);
 o.albedo=alb;o.N=N;o.rough=rough;if(skin){o.diffuse=dif;o.sss=1.;o.specular=spc+env*.8;}else{o.diffuse=vec3(0);o.sss=0.;o.specular=dif*alb+spc+env;}
}`;
  const mat = new MeshMaterial(e, { name: 'own', vertex, fragment, cull: false, id: 5, visible: () => own.on, draw(e, p, pass) { p.set({ tBones: M.him.tBones, tBonesQ: M.him.tBonesQ }); for (const m of parts) { if (own.hide.includes(m.n)) continue; if (pass === 'SHADE') p.set({ uDye: m.look[0], uKind: m.look[1], uTone: own.tone, tTile: m.look[2] }); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0); } gl.bindVertexArray(null); } });
  const own = { on: true, hide: [], tone: lin((J.neck||[180,140,120])).map((v, i) => v * [.9, .885, .86][i]), lift: LIFT, mat,
    /** Our clothes on, theirs off: their skin below the collar goes, the neck stays. */ dress() { const m = new Uint8Array(h.nBody), T = h.template; for (let i = h.nHead; i < h.nBody; i++) m[i] = T[i * 3 + 1] < 1.415 || Math.abs(T[i * 3]) > .115 ? 1 : 0; h.setHidden(m); h.drop = LIFT; e.reset = true; } };
  { const all = L => { const o = new Float32Array(L.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of L) { o.set(a, i); i += a.length; } return o; }, pos = all(solid[0]); let top = -9; for (let i = 1; i < pos.length; i += 3) top = Math.max(top, pos[i]); own.solid = { pos, nor: all(solid[1]), top }; } // what the trousers lie on (touch.js)
  e.addMaterial(mat); return own;
}
