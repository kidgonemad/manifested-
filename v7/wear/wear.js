// His clothes in motion. shopph.js (from the clothes lane) draws the shop's own pieces in Photohuman's renderer; here they hang on his bones: the shop's cage of each piece is
// carried along by a Walker whose bones are his (move.js), falls and swings by itself (cloth.js), and its folds follow (worn.js).
import { dress } from './shopph.js'; import { wear as boots } from './boots.js'; import { texture } from '../engine/src/core/gl.js';
const K = 1.90 / 1.80, script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(Error(src)); document.head.append(s); });
/** In a quick bend an arm slips out of its sleeve or a leg out of its trousers, and nothing would bring it back. So no point may be further from where his bones want it than r (metres): the cuff 2 cm, the forearm 4, the upper arm 5, the trunk 9, trousers 6 at the hips to 11 at the hem, straps and cords 20. The hood is free. */
const leash = (W, s) => {
  const n = s.n, r = new Float32Array(n), w = W.W, body = s.p.ns + s.p.nt, mix = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t)); const fore = W.arms && (a => { const A = a[1], B = a[2] || a[1], u = B.map((v, c) => v - A[c]), l = Math.hypot(...u) || 1; return p => ((Math.abs(p[0]) - A[0]) * u[0] + (p[1] - A[1]) * u[1] + (p[2] - A[2]) * u[2]) / l / l; })(W.arms);
  for (let i = 0; i < n; i++) { const a = i * 12, p = [W.Y[i * 3], W.Y[i * 3 + 1], W.Y[i * 3 + 2]]; if (s.hw?.[i] > .01) r[i] = 9; else if (i >= body) r[i] = .2; else if (W.top) { const up = w[a + 7] + w[a + 9], fo = w[a + 8] + w[a + 10]; r[i] = mix(mix(.09, .05, up), mix(.045, .02, (fore(p) - .45) / .4), fo); } else r[i] = mix(.06, .11, (w[a + 1] + w[a + 4]) * .5 + w[a + 2] + w[a + 5] + w[a + 3] + w[a + 6]); }
  return () => { const { x, o, lift } = s, { Y, D } = W; let far = 0; for (let i = 0; i < n; i++) { const a = i * 3, dx = x[a] - Y[a] - D[a], dy = x[a + 1] - Y[a + 1] - D[a + 1] - lift, dz = x[a + 2] - Y[a + 2] - D[a + 2], d = Math.hypot(dx, dy, dz); if (d <= r[i]) continue; far++; const k = r[i] / d - 1; x[a] += dx * k; o[a] += dx * k; x[a + 1] += dy * k; o[a + 1] += dy * k; x[a + 2] += dz * k; o[a + 2] += dz * k; } return far; }; };
const SHOP = new URL('../../v6/', import.meta.url).href; // the shop's own folder beside this one: cloth, walk and fabrics are the same files
/** level: full, or light = a third of the points for phones */
export async function put(M, { outfit = 'grey', level = 'full', base }) {
  const { e, him } = M, gl = e.gl, own = await dress(M, { outfit, base, level, same: SHOP, hide: `${base}pack/hide-${outfit}` }), shoes = await boots(M, `${base}pack/${level}/wear`); await script(SHOP + 'walk.js'); const Walker = (0, eval)('Walker'), Body = (0, eval)('Body'), person = await (await fetch(base + 'person.json')).json(), R = own.R; await own.skin();
  const list = own.pieces.map(p => { const s = p.s, up = Body.up(p.w, 'h'), z = Body.FITS[p.w].z, W = s.walker = new Walker(s, p.w, 'h'); W.phase = 'walk'; him.walker(W, { up, z, z0: person.z0 }); s.calm = false; const U = new Set(); for (const m of p.G.children) for (const u of Object.values(m.material.uniforms || {})) if (u.value?.isDataTexture) U.add(u.value); return { ...p, up, W, tex: [...U], ms: 0, leash: leash(W, s) }; });
  /** What three.js and Photohuman each believe about the graphics card is wrong after the other one was at work. */
  const mine = () => R.resetState(), theirs = () => { R.resetState(); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL); for (const k of ['ROW_LENGTH', 'IMAGE_HEIGHT', 'SKIP_PIXELS', 'SKIP_ROWS', 'SKIP_IMAGES']) gl.pixelStorei(gl['UNPACK_' + k], 0); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.colorMask(true, true, true, true); for (const k of [gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.BLEND, gl.CULL_FACE]) gl.disable(k); gl.frontFace(gl.CCW); };
  const out = { own, shoes, list, on: true, ms: 0,
    /** one step of the cloth; draw: also bring it to the graphics card (once per picture is enough) */
    step(dt, draw = true) {
      if (!out.on) return; const t = performance.now(); for (const p of list) { p.W.ride(true, p.up); p.s.step(dt); p.leash(); }
      if (draw) out.show(); out.ms = performance.now() - t;
    },
    show() {
      before(); mine(); for (const p of list) { const s = p.s, lift = (p.up - s.lift) * K; s.push(); p.P = own.pieces.find(q => q.s === s); p.P.off[1] = lift - own.lift; for (const m of p.G.children) if (m.material.uniforms?.ground) { m.material.uniforms.ground.value = s.lift - p.up; } for (const t of p.tex) R.initTexture(t); if (s.folds?.draw) s.folds.draw(R); } theirs(); for (const p of list) p.now = [...places(p).map(t => t.data.slice()), p.P.off.slice()];
    } };
  const places = p => p.at ||= ['bp', 'bq'].map(k => p.G.children.find(m => m.material.uniforms?.[k]).material.uniforms[k].value.image);
  /** what was on the picture becomes what was: where every point of the cloth came from */
  const before = () => { for (const p of list) { if (!p.now) continue; const { width: W, height: H } = places(p)[0]; p.P.offQ = p.now[2]; p.P.was ||= [0, 1].map(() => texture(gl, W, H, 'RGBA32F')); p.P.was.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.FLOAT, p.now[i]); }); } };
  const was = e.step; e.step = function (dt) { if (M.hold) { this.dt = dt; if (!this.human.rests) { before(); this.human.stay(); } return; } was.call(this, dt); if (dt > 1e-4) out.step(min(dt, .05), !out.dry); }; const min = Math.min; return out;
}
