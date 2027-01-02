/** The shop's own pieces in Photohuman's renderer. three.js only loads them and works out the folds; what is drawn are the shop's own shaders
 *  (vertex: hanging on the cloth, folds, baked light; fragment: fibre, print, stitches), wrapped in Photohuman's MeshMaterial. Their light is taken out
 *  (baked light over the light it was baked in) and Photohuman's light goes in: surroundings, lamps with shadows, contact shade.
 *  own = await dress(M,{base:'/__c/site/',outfit:'grey'}) */
const K = 1.90 / 1.80, Z0 = .012;
/** How far a point has moved since the last picture: the cloth points it hangs on, now and then. Without it the blending of pictures smears him as soon as he moves. */
const WAS = `uniform highp sampler2D uWasP,uWasQ;
vec3 went(vec3 p,vec3 I,vec2 W){vec3 b=v6_lo+p*(v6_hi-v6_lo),X=vec3(b.x,b.z,-b.y),w=vec3(1.-W.x-W.y,W),d=vec3(0.);for(int k=0;k<3;k++){if(w[k]<.002)continue;int i=int(I[k]+.5);ivec2 c=ivec2(i%64,i/64);vec3 r=X-texelFetch(v6_br,c,0).xyz;d+=w[k]*(v6_rot(texelFetch(v6_bq,c,0),r)+texelFetch(v6_bp,c,0).xyz-v6_rot(texelFetch(uWasQ,c,0),r)-texelFetch(uWasP,c,0).xyz);}return d;}
#ifdef v6_ROLL
vec3 moved(){float m=1.-(v6_position.x*(v6_hi.x-v6_lo.x)+v6_lo.x>0.?v6_roll.x:v6_roll.y);return went(v6_pos2,v6_bi2,v6_bw2)*(1.-m)+went(v6_position,v6_bi,v6_bw)*m;}
#else
vec3 moved(){return went(v6_position,v6_bi,v6_bw);}
#endif`;
const KEEP = new Set(`void main return if else for while do break continue discard const in out inout uniform varying attribute layout location flat invariant highp mediump lowp precision struct true false
float int uint bool vec2 vec3 vec4 ivec2 ivec3 ivec4 uvec2 uvec3 uvec4 bvec2 bvec3 bvec4 mat2 mat3 mat4 sampler2D sampler3D samplerCube
radians degrees sin cos tan asin acos atan pow exp log exp2 log2 sqrt inversesqrt abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize reflect refract inverse transpose determinant
texture textureLod textureGrad texelFetch textureSize dFdx dFdy fwidth lessThan greaterThan any all not equal define undef ifdef ifndef endif elif defined
uCam uView uLDir uLCol uSH`.split(/\s+/)); KEEP.delete('main');
const own = s => s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ').replace(/(?<![\w.])[A-Za-z_]\w*/g, w => KEEP.has(w) || w.startsWith('gl_') || w.startsWith('v6_') ? w : 'v6_' + w);
const swap = (s, a, b) => { if (!(a instanceof RegExp ? a.test(s) : s.includes(a))) throw Error('shader text not found: ' + String(a).slice(0, 80)); return s.replace(a, typeof b === 'string' ? () => b : b); };
/** The text of one of the shop's shaders for Photohuman: attributes → numbered inputs. */
export function texts(m, attrs) {
  let v = 'attribute vec3 position;uniform float hem,sink;' + m.vertexShader, f = m.fragmentShader;
  v = swap(v, '(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz', 'uEyeP'); const cut = v.indexOf('vec4 e=modelViewMatrix'); if (cut < 0) throw Error('no end'); 
  v = v.slice(0, cut) + 'far=mix(push,0.,hem*smoothstep(.945,.965,lo.z+position.z*(hi.z-lo.z)))+sink*smoothstep(.925,.95,lo.z+position.z*(hi.z-lo.z))+tuck*smoothstep(0.,.35,abs(dot(n,normalize(vV))))+under*clamp(-4.*dot(normalize(vN),normalize(vV)),0.,1.);oP=p;oN=n;}'; // sink: the whole waist of the sweats lies behind the hoodie, whatever he does; hem: clips, loops and belt ends are not drawn nearer there (clips.js). tuck: both faces go back by the same amount, or the inside of a fold in the waistband shows in front of its outside
  v = v.replace(/float his\(vec3 n\)\{/, 'float his(vec3 n){return .77*amt.x;'); // his light comes from Photohuman, point by point in the picture
  if (v.includes('float r=clamp(lit(n)/lit(N)')) v = v.replace(/float r=clamp\(lit\(n\)\/lit\(N\)/, 'float r=clamp(1./lit(N)');
  v = v.replace(/(vC=mix\(f,a,mx\)[^;]*;)/, '$1{float q=max(vC.r,max(vC.g,vC.b)),lo=uTop*.86;if(q>lo)vC*=(lo+(uTop-lo)*2.*(1.-exp(-(q-lo)/((uTop-lo)*2.))))/q;}'); // no edge brighter than the open cloth
  v = own(v).replace(/(attribute)\s+(\w+)\s+([^;]+);/g, (_, a, t, n) => n.split(',').map(x => { const k = x.trim(), i = attrs.indexOf(k.slice(3)); return i < 0 ? `const ${t} ${k}=${t}(0);` : `layout(location=${i}) in ${t} ${k};`; }).join('')).replace(/\bvarying\b/g, 'out');
  f = f.replace(/uniform vec3 KEY;/, ''); f = f.replace(/if\(mesh>\.5\)\{[^}]*\}/, '');
  f = swap(f, 'gl_FragColor=vec4(pow(clamp(c*vA*ex,0.,1.),vec3(.4545)),1.);', 'oC=clamp(c*vA*ex,0.,1.);oN=n;'); f = swap(f, 'gl_FragColor=vec4(tone(c*vA,ex),1.);', 'oC=pow(max(tone(c*vA,ex),0.),vec3(2.2));oN=n;');
  f = own(f.replace(/texture2D/g, 'texture')).replace(/\bvarying\b/g, 'in');
  return [v, f];
}
export async function dress(M, { base = new URL('./', import.meta.url).href, outfit = 'grey', hide = `/__c/shop/hide-${outfit}`, lift = .0343, occ = true, level = null, same = null } = {}) {
  const e = M.e, gl = e.gl, h = e.human, [{ MeshMaterial }, S] = await Promise.all([import('../engine/src/core/renderer.js'), import('./shop.js')]);
  if (!globalThis.THREE) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = base + 'three.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); const T = globalThis.THREE;
  const R = new T.WebGLRenderer({ canvas: e.canvas, context: gl }), him = { light: { sh: { value: [0, 0, 0, 0, 0, 0, 0, 0, 0] }, toLight: { value: new T.Matrix3() }, gain: { value: new T.Vector3(1, 1, 1) }, keep: { value: 0 } } };
  const grab = async u => { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); const b = await r.arrayBuffer(), z = new Uint8Array(b, 0, 2); return z[0] === 31 && z[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }, P0 = level ? base + `pack/${level}/wear` : base + `wear_${outfit}`, D = await S.shop(T, him, R, base, { level, same }), J = await (await fetch(P0 + '.json')).json(), buf = await grab(P0 + '.bin'), arr = n => { const p = J.parts[n]; return new ({ float32: Float32Array, uint32: Uint32Array, uint8: Uint8Array })[p.type](buf, p.off, p.n); };
  const open = (a, w) => { if (/hoodie/.test(w)) for (let i = 3; i < a.length; i += 4) if (a[i] < 96) a[i] = 96 - (96 - a[i]) * .4; return a; }, pieces = []; for (const w of J.pieces) pieces.push(await D.wear(w, occ && J.parts['occ_' + w] ? open(arr('occ_' + w).slice(), w) : null, 0));
  const GLT = { Float32Array: gl.FLOAT, Uint16Array: gl.UNSIGNED_SHORT, Int16Array: gl.SHORT, Uint8Array: gl.UNSIGNED_BYTE, Int8Array: gl.BYTE, Uint32Array: gl.UNSIGNED_INT }, tex = new Map();
  const tx = t => { if (!tex.has(t)) { let g = R.properties.get(t).__webglTexture; if (!g) { R.initTexture(t); g = R.properties.get(t).__webglTexture; } tex.set(t, { tex: g, target: gl.TEXTURE_2D }); } return tex.get(t); };
  const val = v => v == null ? null : typeof v === 'number' || typeof v === 'boolean' ? +v : v.isTexture ? tx(v) : v.isColor ? [v.r, v.g, v.b] : v.elements ? v.elements : v.toArray ? v.toArray() : Array.isArray(v) || ArrayBuffer.isView(v) ? (v[0] && v[0].toArray ? v.flatMap(x => x.toArray()) : Array.from(v)) : null;
  const groups = new Map(), all = [];
  for (const P of pieces) { P.off = [0, (P.G.position.y) - lift, P.G.position.z]; for (const m of P.G.children) {
    const u = m.material, g = m.geometry; if (!m.visible || !u.vertexShader || !g.index || !g.index.count) continue; const A = g.attributes, names = Object.keys(A).sort(), defs = Object.keys(u.defines || {}).sort();
    const vao = gl.createVertexArray(), consts = []; gl.bindVertexArray(vao); names.forEach((k, i) => { const a = A[k], x = a.array, int = k === 'fi' || k === 'fi2'; if (a.isInstancedBufferAttribute || a.count < A.position.count) { consts.push([i, int, a.itemSize]); return; } const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, x, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); int ? gl.vertexAttribIPointer(i, a.itemSize, gl.UNSIGNED_INT, 0, 0) : gl.vertexAttribPointer(i, a.itemSize, GLT[x.constructor.name], a.normalized, 0, 0); });
    const eb = gl.createBuffer(), I = g.index.array; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null);
    const [v, f] = texts(u, names), key = defs.join() + '|' + names.join() + '|' + v.length + '|' + f.length, part = { P, m, vao, consts, n: I.length, type: GLT[I.constructor.name], name: m.name, id: (() => { const s = u.uniforms.map?.value?.image?.src || '', f = /t_fleece_grey/.test(s), r = /t_rib/.test(s), k = +/^strapped/.test(m.name); return f ? [k, 1 - k, 0] : r ? [k, 1 - k, 1] : [0, 0, 0]; })() };
    if (!groups.has(key)) groups.set(key, { defs, v, f, parts: [], src: u }); groups.get(key).parts.push(part); all.push(part); } }
  const lights = { main: [0, .5, .8], ref: 1 };
  const uni = (e, part) => { const c = e.eyePos || [0, 1, 5], U = {}; for (const [k, x] of Object.entries(part.m.material.uniforms)) { const v = val(x.value); if (v !== null) U['v6_' + k] = v; } if (U.v6_sink) { U.v6_sink *= 1 - out.low; U.v6_hem *= 1 - out.low; } /* worn low: what is under the sweats there is the boxers, and the clips are far below the hoodie */ U.uOff = part.P.off; U.uOffQ = part.P.offQ || part.P.off; if (part.P.was) { U.uWasP = part.P.was[0]; U.uWasQ = part.P.was[1]; } U.v6_uTop = out.top[part.name.split('/')[0]] ?? 9; U.v6_uEyeP = c.map((x, i) => (x - part.P.off[i]) / K); return U; };
  const out = { on: true, low: 0, hide: [], parts: all, pieces, D, R, T, lift, lights, gain: { grey: 1, 'strapped-hoodie': 1 }, ao: .5, top: { 'strapped-hoodie': 1.6 } };
  for (const [, g] of groups) {
    const vertex = `uniform float v6_uTop;uniform vec3 v6_uEyeP,uOff,uOffQ;float v6_far=0.;vec3 v6_oP,v6_oN;out vec3 v6_P0;\n${g.v}
${/sampler2D v6_bp\b/.test(g.v) ? WAS : 'vec3 moved(){return vec3(0);}'}
void geometry(out vec3 P,out vec3 N,out vec3 Q,out vec2 uv){v6_main();P=v6_oP*${K.toFixed(8)}+uOff;N=v6_oN;uv=vec2(0);v6_P0=P;
#ifndef SHADOW
 if(v6_far!=0.){vec3 r=P-uCam.xyz;P=uCam.xyz+r*(1.+v6_far/max(length(r),.1));}
 Q=P-moved()*${K.toFixed(8)}-(uOff-uOffQ);
#else
 Q=P;
#endif
}`;
    const fragment = `uniform vec4 uRef;uniform vec3 uKey;uniform float uGain;uniform vec3 uId,uTag;uniform float uDeep;\n#define v6_KEY uKey\nin vec3 v6_P0;\nvec3 v6_oC,v6_oN;\n${g.f}
vec3 unfilm(vec3 y){y=clamp(y,0.,.96);vec3 a=1.2236-1.1879*y,b=.0298-.0492*y,x=(-b+sqrt(b*b+.3996*a*y))/(2.*a)-.0045;float l=luma(x);return max(mix(vec3(l),x,1.18),0.);}
void surface(inout Out o){v6_main();vec3 N=normalize(v6_oN),Ng=normalize(gl_FrontFacing?vN:-vN),P=mix(v6_P0,vP,uDeep);float nz=ign(gl_FragCoord.xy,uTime.z);
 vec3 E=envDiffuse(N);for(int i=0;i<lightCount();i++){vec3 l=uLDir[i].xyz;float w=saturate((dot(N,l)+.12)/1.2544)*smoothstep(-.25,.12,dot(Ng,l));if(w>0.)E+=uLCol[i].rgb*w*shadow(i,P,Ng,nz,.0016)/PI;}
 float ao=mix(1.,screenAO(gl_FragCoord.xy),uRef.y);
#ifdef v6_METAL
 E=mix(E,vec3(uRef.x),.6);
#endif
 vec3 c=unfilm(v6_oC)*uGain*E/uRef.x*ao;if(uRef.w<-5.5)c=vec3(max(gl_FragCoord.x/uRes.x-.32,0.)*1.7);else if(uRef.w<-4.5)c=uTag;else if(uRef.w<-3.5)c=N*.2+.25;else if(uRef.w<-2.5)c=unfilm(v6_oC)*uGain;else if(uRef.w<-1.5)c=v6_vC*uId.x;else if(uRef.w<-.5)c=uId;else if(uRef.w>.1){float q=max(v6_vC.r,max(v6_vC.g,v6_vC.b))/uRef.w;c=q>1.2?vec3(1,1,1):q>1.?vec3(1,0,0):q>.85?vec3(1,.6,0):q>.7?vec3(0,.6,0):q>.5?vec3(0,0,1):vec3(.02);}o.albedo=clamp(v6_oC,0.,1.);o.N=N;o.rough=.8;o.diffuse=vec3(0);o.sss=0.;o.specular=c;}`;
    const defines = Object.fromEntries(g.defs.map(d => ['v6_' + d, 1]));
    const mat = new MeshMaterial(e, { name: 'shop ' + g.parts[0].name, vertex, fragment, cull: false, id: 5, defines, visible: () => out.on, draw(e, p, pass) {
      if (pass === 'SHADE') { const L = e.lights?.[0], a = Math.atan2(1, 0); p.set({ uRef: [out.ref(e), out.ao, 1, out.debug || 0], uKey: out.key(e) }); }
      for (const t of g.parts) { if (out.hide.some(x => t.name.includes(x))) continue; p.set(uni(e, t)); if (pass === 'SHADE') p.set({ uGain: out.gain[t.name.split('/')[0]] ?? 1, uId: t.id, uTag: t.tag, uDeep: /inner_layer$/.test(t.name) ? 1 : 0 }); /* the mesh in the holes lies deep and dark, as if a centimetre further in */ gl.bindVertexArray(t.vao); for (const [i, int] of t.consts) int ? gl.vertexAttribI4ui(i, 0, 0, 0, 0) : gl.vertexAttrib4f(i, 0, 0, 0, 0); gl.drawElements(gl.TRIANGLES, t.n, t.type, 0); } gl.bindVertexArray(null); } });
    g.mat = mat; e.addMaterial(mat); }
  out.groups = [...groups.values()]; { const V = [.02, .14, .45], K = ['strapped-hoodie/fleece', 'strapped-hoodie/hood', 'strapped-hoodie/rib', 'strapped-hoodie/vest', 'strapped-hoodie/strap', 'grey/shell', 'grey/shell2', 'grey/inner_waist', 'grey/inner_waist2', 'grey/strap_pouches', 'grey/cargo_flap', 'grey/pocket_l', 'grey/pocket_r', 'grey/pocket_back', 'grey/strap', 'grey/hand_', 'grey/back_welt', 'grey/belt_loops', 'grey/trim', 'grey/clip_loops', 'grey/flap_in'], seen = {}; for (const t of all) { let n = t.name; if (seen[n]) n += '2'; seen[t.name] = 1; let k = K.findIndex(x => n === x); if (k < 0) k = K.findIndex(x => n.startsWith(x) && !/shell|inner_waist|strap/.test(x)); t.cls = k < 0 ? 'rest' : K[k]; k = k < 0 ? 26 : k; t.tag = [V[k % 3], V[(k / 3 | 0) % 3], V[k / 9 | 0]]; } }
  /** where the main light comes from, and how bright a surface is that looks at the photo's camera (the shop's colours are true there) */
  const yawed = (d, a) => [Math.cos(a) * d[0] + Math.sin(a) * d[2], d[1], -Math.sin(a) * d[0] + Math.cos(a) * d[2]];
  out.key = e => { const l = e.lights || []; let b = null; for (const x of l) { const p = x.irr[0] + x.irr[1] + x.irr[2]; if (!b || p > b.p) b = { p, d: x.dir }; } return b ? b.d : yawed([-.5, .57, .65], e.env.yaw || 0); };
  out.ref = e => { const n = yawed([0, .14, .99], e.env.yaw || 0), m = e.env.cur.meta, I = e.params.envIntensity * (m.level || 1), r = e.env.rot(), q = [r[0] * n[0] + r[1] * n[2], n[1], -r[1] * n[0] + r[0] * n[2]], s = m.sh; let E = 0; for (let c = 0; c < 3; c++) { const v = s[0][c] * .282095 + s[1][c] * .488603 * q[1] + s[2][c] * .488603 * q[2] + s[3][c] * .488603 * q[0] + s[4][c] * 1.092548 * q[0] * q[1] + s[5][c] * 1.092548 * q[1] * q[2] + s[6][c] * .315392 * (3 * q[2] * q[2] - 1) + s[7][c] * 1.092548 * q[0] * q[2] + s[8][c] * .546274 * (q[0] * q[0] - q[1] * q[1]); E += Math.max(v, 0) * I / 3; } for (const l of e.lights || []) E += (l.irr[0] + l.irr[1] + l.irr[2]) / 3 * Math.max(0, Math.min(1, (n[0] * l.dir[0] + n[1] * l.dir[1] + n[2] * l.dir[2] + .12) / 1.2544)) / Math.PI; return out.E = Math.max(E, .01); };
  /** his own skin: all of him is there, under the clothes too. Where cloth lies on him the flesh gives way by up to soft (metres). Some layers of the clothes (inner waistband, mesh in the holes) are drawn further in than they lie:
   *  so covered skin counts as a little further from the camera when it comes to what hides what (materials/skin.js), 45 mm on the trunk, 90 from the waist down (the waist of the sweats is drawn further in, and a bent knee pushes far into the mesh), 16 on the arms. */
  out.skin = async (soft = .004) => { const keep = new Uint8Array(await grab(hide + '.keep.bin')); if (!M.A.pressed) {
      const push = new Float32Array(await grab(hide + '.push.bin')), B = Float32Array.from(h.personBase), N = new Float32Array(B.length), G = h.a.rGeo; for (const X of [h.a.idx_skinBody, h.a.idx_skinHead]) for (let i = 0; X && i < X.length; i += 3) { const [a, b, c] = [G[X[i]] * 3, G[X[i + 1]] * 3, G[X[i + 2]] * 3], u = [0, 1, 2].map(k => B[b + k] - B[a + k]), v = [0, 1, 2].map(k => B[c + k] - B[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q + k] += n[k]; }
      for (let i = 0; i < push.length; i++) if (push[i]) { const q = i * 3, l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1, d = Math.max(push[i], -soft); for (let k = 0; k < 3; k++) B[q + k] += N[q + k] / l * d; } h.personBase = B; M.A.pressed = true; }
    // towards the hand that fades out: a raised arm draws the sleeve back, and a step in the skin would show there as a dark notch
    const { P, B: bone, skin: { idx: who, wgt: share }, meta: { names } } = M.him, fore = i => { let t = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (/^(fore|twist|hand|thumb|index|middle|ring|little)/.test(names[who[k]])) t += share[k]; return t > .5; } /* a wrist beside the thigh is no thigh */, arms = [...'LR'].map(s => { const H = P[bone['hand' + s]], F = P[bone['fore' + s]], d = F.map((v, c) => v - H[c]), l = Math.hypot(...d); return i => { const t = (d[0] * (h.personBase[i * 3] - H[0]) + d[1] * (h.personBase[i * 3 + 1] - H[1]) + d[2] * (h.personBase[i * 3 + 2] - H[2])) / l, q = Math.max(0, Math.min(1, (t + .004) / .026)); return q * q * (3 - 2 * q); }; });
    for (let i = 0; i < h.nBody; i++) h.cur[i * 4 + 3] = i < h.nHead || keep[i] ? 0 : fore(i) || Math.abs(h.personBase[i * 3]) > .225 && h.personBase[i * 3 + 1] > .7 ? .35 * arms[h.personBase[i * 3] > 0 ? 0 : 1](i) : 1 + Math.max(0, Math.min(1, (1.16 - h.personBase[i * 3 + 1]) / .1)); h.dirtyShape = true; h.setHidden(null); h.drop = lift; e.reset = true; };
  for (const t of all) uni(e, t); // every texture is on the card now, three.js is not needed again until the cloth moves
  R.resetState(); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL); for (const k of ['ROW_LENGTH', 'IMAGE_HEIGHT', 'SKIP_PIXELS', 'SKIP_ROWS', 'SKIP_IMAGES']) gl.pixelStorei(gl['UNPACK_' + k], 0); for (let i = 0; i < 16; i++) { gl.activeTexture(gl.TEXTURE0 + i); for (const t of [gl.TEXTURE_2D, gl.TEXTURE_CUBE_MAP, gl.TEXTURE_3D, gl.TEXTURE_2D_ARRAY]) gl.bindTexture(t, null); } gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.colorMask(true, true, true, true); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.frontFace(gl.CCW); e.reset = true;
  return out;
}
