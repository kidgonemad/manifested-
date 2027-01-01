import { grab } from './unpack.js';
// The light of the studio, and nothing else: change numbers here only.
// light/light.bin: 512 x 256 surroundings (RGBE), what shiny things mirror and where the soft light comes from in photos.
export const LIGHT = {
  gain: .62,                                          // everything together
  lamps: [                                            // dir: towards the lamp (x his left, y up, z in front), irr: strength (red, green, blue), size in radians
    { dir: [0, .4293, .9032], irr: [2.0388, 2.0388, 2.0388], size: .42 },      // the soft one from the front above (times gain)
    { dir: [.95, .03, .31], irr: [.6774, .6323, .5935], size: .2 },            // the small one from his left: .4 x [1.05, .98, .92], divided by gain
  ],
  sh: [2.58415, .07123, .14987, 0, 0, -.07593, .11465, 0, -.02876],     // soft light from all around (spherical harmonics)
  follow: 1,                                          // share of the camera's turn the lamps go along with: 0 the light stands in the studio, 1 it stays with the camera
  lag: .9,                                            // seconds until it has caught up
  look: { exposure: 1, contrast: 1, saturation: 1, warmth: 0, bloom: .03, vignette: .06, grain: .012, sharpen: .25, aperture: 0, backdrop: 'plain', backdropColor: [.40, .372, .335] },
};
/** Gives the engine this light in place of its rooms. */
export async function studio(env, base) {
  const G = LIGHT.gain, grey = x => Array.isArray(x) ? x.map(v => v * G) : [x * G, x * G, x * G]; env.index = { size: [512, 256], enc: [64, 64] };
  env.list = [{ id: 'studio', behind: .5, level: 1, height: 1.15, bytes: await grab(base + 'light/light.bin'), lights: LIGHT.lamps.map(l => ({ dir: l.dir, irr: grey(l.irr), rad: l.size })), sh: LIGHT.sh.map(grey), room: null }];
  await env.set('studio');
}
