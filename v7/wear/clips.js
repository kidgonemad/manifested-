/** The two metal clips of the pouch belt. On the model they float two to three centimetres off the waistband and lay on top of the hoodie; the loop the right one hangs in is torn, the left one has none.
 *  Here, before anything is worn: clips and belt ends go in to the waistband, each hook gets a loop that comes down from the waistband, and the hoodie lies over them with a small bulge.
 *  All numbers in metres on the cloth as it lies flat: x to his left, y up, z to the front. */
import { open, tube } from './edges.js';
const { hypot, sqrt, cos, sin, PI, min, max } = Math, sm = (a, b, v) => { v = max(0, min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** out: away from him; end: where the belt meets the clip; eye: tip of the hook; to: away from him there; in_: how far the clip goes in, at this height */
const CLIP = [{ s: 1, out: [.80, 0, .60], end: [.1513, .9801, .1181], eye: [.1835, 1.0165, .0868], to: [.97, 0, .24], in_: y => .0125 + .009 * sm(.985, 1.015, y) }, { s: -1, out: [-.66, 0, .75], end: [-.0983, .9535, .1521], eye: [-.1365, .9985, .1490], to: [-.66, 0, .75], in_: y => .011 + .012 * sm(.945, 1, y) }];
/** own: clips, loops and belt ends, which below are drawn nearer than they are. The waist of the sweats is drawn 22 mm further in, all its layers alike (the skin under it is 90 mm in), so the hoodie always covers it; the loops, which swing with the hooks, 60 mm */
const under = (m, own) => { m.material = Object.assign(m.material.clone(), { uniforms: { ...m.material.uniforms, hem: { value: own } , sink: { value: /clip_loop$/.test(m.name) ? .06 : .022 } } }); };
/** the sweats */
export function clips(T, G) {
  const name = m => m.name.split('/').pop(); let band = null;
  for (const m of G.children) { const k = name(m); if (k === 'clip_loops') { m.visible = false; continue; } if (!/^(swivel_clips|clip_gates|strap|strap_end_\d|strap_pouches|fray_strap|nick_holes_strap|rolled_edges_strap|topstitch_strap|trim_strap)$/.test(k)) continue; if (k === 'strap') band ||= m;
    const all = /clip|strap_end/.test(k); const A = m.geometry.attributes, lo = m.material.uniforms.lo.value.toArray(), hi = m.material.uniforms.hi.value.toArray();
    for (const q of new Set([A.position, A.pos2])) if (q) { for (let i = 0; i < q.count; i++) { const a = i * 3, b = [0, 1, 2].map(c => lo[c] + q.array[a + c] / 65535 * (hi[c] - lo[c])), p = [b[0], b[2], -b[1]], C = CLIP[p[0] > .02 ? 0 : 1], w = all ? 1 : sm(.085, .02, hypot(...p.map((v, c) => v - C.end[c]))); if (!w) continue; const d = C.in_(p[1]) * w, put = (v, c) => q.array[a + c] = Math.round(max(0, min(1, (v - lo[c]) / (hi[c] - lo[c]))) * 65535); put(p[0] - C.out[0] * d, 0); put(-(p[2] - C.out[2] * d), 1); } q.needsUpdate = true; } }
  const clip = G.children.find(m => name(m) === 'swivel_clips'); if (!band || !clip) return; const o = open(band), h = open(clip);
  for (const C of CLIP) { const d = C.in_(C.eye[1]), E = C.eye.map((v, c) => v - C.out[c] * d), D = unit(C.eye.map((v, c) => v - C.end[c])); let hold = 0, e = 9; for (let i = 0; i < h.n; i++) { const l = hypot(h.X[i * 3] - E[0], h.X[i * 3 + 1] - E[1], h.X[i * 3 + 2] - E[2]); if (l < e) { e = l; hold = i; } }
    // down in front of the wire, round it, up behind it: [along the hook, away from him]
    const way = [[.032, -.001], [.027, .0005], [.021, .0018], [.014, .0030], [.008, .0036], [.002, .0036]]; for (let i = 1; i < 8; i++) { const a = i / 8 * PI; way.push([.001 - .0045 * sin(a), .0036 * cos(a)]); } way.push([.002, -.0036], [.010, -.0036], [.022, -.0036], [.036, -.0034], [.046, -.003]);
    const /* it lies on the waistband, which goes round him and in towards the top */ at = ([s, r]) => { const up = sm(0, .03, s) * .6, v = unit([D[0] * (1 - up), D[1] * (1 - up) + up, D[2] * (1 - up)]); return E.map((x, c) => x + v[c] * s + C.out[c] * r - C.to[c] * (C.s > 0 ? .95 : .55) * max(0, s - .004)); }, P = way.map(at), side = unit(cross(D, C.out));
    tube(T, o, G.name + '/clip_loop', P.map((p, i) => { const t = unit(P[min(P.length - 1, i + 1)].map((v, c) => v - P[max(0, i - 1)][c])), b = unit(cross(t, side)); return { p, a: side.map(v => v * .0062), b: b.map(v => v * .0008), from: h, hold }; }), 10);  }
  for (const m of G.children) { const k = name(m); if (!/pouch/.test(k)) under(m, +/clip|^strap|_strap$/.test(k)); }
}
/** the hoodie: where it hangs over the clips it stands off a little */
const OVER = [[[.090, .058, .040], [.80, 0, .60], .011, .030], [[.108, .068, .022], [.90, 0, .43], .010, .028], [[-.078, .054, .052], [-.66, 0, .75], .013, .034]];
export function drape(G) {
  for (const m of G.children) { const u = m.material.uniforms; if (!u?.lo) continue; const A = m.geometry.attributes, lo = u.lo.value.toArray(), hi = u.hi.value.toArray();
    for (const q of new Set([A.position, A.pos2])) if (q) for (let i = 0; i < q.count; i++) { const a = i * 3, b = [0, 1, 2].map(c => lo[c] + q.array[a + c] / 65535 * (hi[c] - lo[c])); if (b[2] > .16 || Math.abs(b[0]) > .17) continue; for (const [p, out, d, r] of OVER) { const l = hypot(b[0] - p[0], b[2] - p[1], -b[1] - p[2]), w = d * Math.exp(-((l / r) ** 2) * .8); if (w < 2e-4) continue; b[0] += out[0] * w; b[1] -= out[2] * w; } q.array[a] = Math.round(max(0, min(1, (b[0] - lo[0]) / (hi[0] - lo[0]))) * 65535); q.array[a + 1] = Math.round(max(0, min(1, (b[1] - lo[1]) / (hi[1] - lo[1]))) * 65535); } }
}
