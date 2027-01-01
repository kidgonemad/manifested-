// Brings him into the page: Photohuman's renderer, the head from its folder, his clothes, his movement.
import { Engine } from './engine/src/core/renderer.js';
import { Human } from './engine/src/core/human.js';
import { Environment } from './engine/src/core/env.js';
import { imageTexture } from './engine/src/core/gl.js';
import { assemble } from './engine/src/assemble.js';
import { studio, LIGHT } from './light.js'; export { LIGHT };
import { life } from './move/move.js';
import { rope } from './move/rope.js'; import { put } from './wear/wear.js'; import { grab } from './unpack.js';
const BASE = new URL('./', import.meta.url).href, get = async u => { const r = await fetch(u); if (!r.ok) throw Error(`${u}: ${r.status}`); return r; };
/** head: a folder with everything that is him (see head/README.txt). light: fewer and thicker hairs, for phones. onStage(name, share): how far it has come. */
export async function bring(canvas, { head = 'head/him/', outfit = 'grey', still = false, light = false, onStage = () => {} } = {}) {
  const at = BASE + head, h = await (await get(at + 'head.json')).json(); if (h.module) return (await import(at + h.module)).bring(canvas, { at, h, outfit, still, light, onStage }); // a head that brings its own renderer
  const e = new Engine(canvas, { base: BASE + 'engine/assets/' }), M = { e, A: {}, head: h, him: null, wear: null };
  e.init = async () => { e.human = new Human(e.gl, e.base); e.env = new Environment(e.gl, e.base); await Promise.all([e.human.load(), studio(e.env, BASE)]); e.params.env = 'studio'; }; onStage('body', .1);
  const file = grab(at + h.base).then(b => { // steps from point to point, 16 bits each: x of all, y of all, z of all
    const d = new Int16Array(b), n = d.length / 3, o = new Float32Array(n * 3); for (let k = 0; k < 3; k++) for (let i = 0, v = 0; i < n; i++) { v = v + d[k * n + i] & 65535; o[i * 3 + k] = v * h.k + h.lo[k]; } return o; });
  await assemble(e, { only: ['skin', 'eyes', 'hair', 'acting'] }); const lost = Object.entries(e.failed); if (lost.length) throw Error(lost.map(([k, v]) => `${k}: ${v.message}`).join('; ')); onStage('head', .35);
  const base = await file, tex = { albedo: await imageTexture(e.gl, at + h.skin, { srgb: true, aniso: 8 }), relief: await imageTexture(e.gl, at + h.relief, { aniso: 8 }) };
  const H = e.human, p = { id: h.name, local: !!h.real, base, joints: Float32Array.from(h.joints), eyes: h.eyes, tex, params: { ...h.params, body: h.body } };
  for (const k in H.sliders.body) H.setBody(k, h.body[k] || 0); for (const k in H.sliders.face) H.setFace(k, h.face?.[k] || 0); e.set(h.params); if (h.params.hair.level && light) e.set({ hair: { ...e.params.hair, level: 'light' } }); e.set(LIGHT.look); H.setPerson(p);
  if (h.iris) { e.eyes.own = await imageTexture(e.gl, at + h.iris, { srgb: true, wrap: 'repeat', filter: 'linear', aniso: 0 }); e.eyes.ownGain = h.irisGain || 1; }
  for (const k of ['acting', 'skin', 'eyes', 'hair']) await e[k].setPerson?.(p); onStage('hair', .55); await e.hair.ready(); H.shape(); onStage('life', .7);
  e.clothes = { worn: [], update() {} }; const him = M.him = await life(e, { src: BASE + 'engine/src/', data: BASE + 'move/', calm: still, arms: 4 }); rope(e, him); onStage('clothes', .75);
  M.wear = await put(M, { outfit, level: light ? 'light' : 'full', base: BASE + 'wear/' }); e.reset = true; onStage('ready', 1); return M;
}
