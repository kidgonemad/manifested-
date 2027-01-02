// move.js: his movement in Photohuman's renderer. Skeleton of 58 bones (the first 12 are those of the shop's Walker), how he stands, breathes, looks, and every move of the page.
// Face, lids, lashes, blinks and gaze come from Photohuman's own acting (src/acting); this file gives it a body that has legs, hands and a floor under its feet.
//   const him = await life(engine, { src: '/src/', data: '/site/', calm, arms: 4 });   engine.step(dt) moves everything.
//   him.move('walk')  him.amount(0..2)  him.look(x, y) or him.look()  him.walker(w) hands the pose to a Walker (v6/walk.js) that wears clothes.
// A change of move is no cross-fade: the new move starts at once, and only the difference in place and speed to what he did before fades out.
//   globalThis.LIFE_SEED = 7 before Photohuman is loaded makes pictures repeatable (idle.js, first lines, has to read it).
// Space: metres, x to his left, y up, z forward. The floor is at -sole (the bare feet stand at 0, the soles of the boots are under them).
import { grab } from '../unpack.js';
const { PI, sin, cos, min, max, abs, sqrt, hypot, exp, atan2, acos, asin, floor, ceil, sign } = Math, DEG = PI / 180;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// ---- quaternions [x, y, z, w] and vectors
const Q0 = [0, 0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => hypot(a[0], a[1], a[2]), unit = a => mul(a, 1 / (len(a) || 1)), lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], qi = q => [-q[0], -q[1], -q[2], q[3]], qa = (u, a) => { const s = sin(a / 2); return [u[0] * s, u[1] * s, u[2] * s, cos(a / 2)]; };
const qv = v => { const a = len(v); return a < 1e-9 ? [v[0] / 2, v[1] / 2, v[2] / 2, 1] : qa(mul(v, 1 / a), a); }, vq = q => { const s = hypot(q[0], q[1], q[2]), k = s < 1e-9 ? 2 : 2 * atan2(s, abs(q[3])) / s * (q[3] < 0 ? -1 : 1); return [q[0] * k, q[1] * k, q[2] * k]; }, part = (q, t) => qv(mul(vq(q), t)), all = (...a) => a.reduce(qm);
const rot = (q, v) => { const t = mul(cross(q, v), 2), u = cross(q, t); return [v[0] + q[3] * t[0] + u[0], v[1] + q[3] * t[1] + u[1], v[2] + q[3] * t[2] + u[2]]; };
/** The turn that takes the pair (direction a, front f) to (b, g). */
const basis = (a, f) => { const y = unit(a), x = unit(cross(y, f)), z = cross(x, y); return [x, y, z]; }, turnTo = (a, f, b, g) => { const A = basis(a, f), B = basis(b, g), m = (i, j) => B[0][i] * A[0][j] + B[1][i] * A[1][j] + B[2][i] * A[2][j], t = m(0, 0) + m(1, 1) + m(2, 2); let q; if (t > 0) { const s = sqrt(t + 1) * 2; q = [(m(2, 1) - m(1, 2)) / s, (m(0, 2) - m(2, 0)) / s, (m(1, 0) - m(0, 1)) / s, s / 4]; } else { const i = m(0, 0) > m(1, 1) ? m(0, 0) > m(2, 2) ? 0 : 2 : m(1, 1) > m(2, 2) ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = sqrt(1 + m(i, i) - m(j, j) - m(k, k)) * 2; q = [0, 0, 0, (m(k, j) - m(j, k)) / s]; q[i] = s / 4; q[j] = (m(j, i) + m(i, j)) / s; q[k] = (m(k, i) + m(i, k)) / s; } return q; };
/** Smooth curve through [[x, y], …]; level where two neighbours are. */
const curve = (K, x) => { const n = K.length; if (x <= K[0][0]) return K[0][1]; if (x >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (K[i + 1][0] < x) i++; const m = k => k <= 0 || k >= n - 1 || K[k][1] === K[k - 1][1] || K[k][1] === K[k + 1][1] ? 0 : (K[k + 1][1] - K[k - 1][1]) / (K[k + 1][0] - K[k - 1][0]), h = K[i + 1][0] - K[i][0], t = (x - K[i][0]) / h, a = t * t * t, b = t * t; return K[i][1] * (2 * a - 3 * b + 1) + m(i) * h * (a - 2 * b + t) + K[i + 1][1] * (3 * b - 2 * a) + m(i + 1) * h * (a - b); };

/** For everybody who draws something that moves with him: three rows of a matrix per bone in a small texture. */
export const BONES = `uniform highp sampler2D tBones;
vec3 bone(uint b,vec4 p){return vec3(dot(texelFetch(tBones,ivec2(b,0),0),p),dot(texelFetch(tBones,ivec2(b,1),0),p),dot(texelFetch(tBones,ivec2(b,2),0),p));}
/* boots: the front bends with the toes, the shaft goes with the shin and folds at the ankle. p at rest, w 1: a place, 0: a direction. left foot 3, 12; right foot 6, 13 */
vec3 bootgo(vec3 q,vec4 p){bool l=q.x>0.;float t=smoothstep(-.026,.026,(q.z-.082)+(abs(q.x)-.163)*.2);return mix(mix(bone(l?3u:6u,p),bone(l?12u:13u,p),t),bone(l?2u:5u,p),smoothstep(.055,.135,q.y));}
`;
const SKIN = `uniform sampler2D tRest,tWgt;uniform highp usampler2D tIdx;uniform vec2 uBreath;out vec4 o;${BONES}
void main(){ivec2 t=ivec2(gl_FragCoord.xy);vec3 p=texelFetch(tRest,t,0).xyz;uvec4 i=texelFetch(tIdx,t,0);vec4 w=texelFetch(tWgt,t,0);w/=max(w.x+w.y+w.z+w.w,1e-4);
/* the ribs lift: front of the chest forward and up, the belly follows a little */
float c=smoothstep(1.11,1.35,p.y)*smoothstep(1.55,1.43,p.y)*smoothstep(-.10,.10,p.z)*smoothstep(.24,.12,abs(p.x)),b=smoothstep(.98,1.10,p.y)*smoothstep(1.24,1.12,p.y)*smoothstep(0.,.10,p.z)*smoothstep(.20,.08,abs(p.x));p+=uBreath.x*(vec3(0,.0025,.0075)*c+vec3(0,0,.004)*b);
o=vec4(bone(i.x,vec4(p,1))*w.x+bone(i.y,vec4(p,1))*w.y+bone(i.z,vec4(p,1))*w.z+bone(i.w,vec4(p,1))*w.w,1.);}`;

/** What the floor under and beside each boot still sees of the sky: two small windows that travel with the feet. uA: middle of heel, height of its sole; uB: ball; uC: tip of the toes. */
const FLOORS = `uniform vec4 uBox[2];uniform vec3 uA[2],uB[2],uC[2];out vec4 o;
float seg(vec2 p,vec3 a,vec3 b,float ra,float rb,inout float h){vec2 q=b.xy-a.xy;float t=clamp(dot(p-a.xy,q)/max(dot(q,q),1e-6),0.,1.);h=mix(a.z,b.z,t);return length(p-a.xy-q*t)-mix(ra,rb,t);}
void main(){vec2 g=gl_FragCoord.xy/vec2(208.,160.);int i=g.x<.5?0:1;vec2 p=uBox[i].xy+vec2(fract(g.x*2.),g.y)/uBox[i].zw;float open=1.,h,d;
for(int k=0;k<2;k++){d=k==0?seg(p,uA[i],uB[i],.041,.052,h):seg(p,uB[i],uC[i],.052,.040,h);h=max(h,0.);float n=exp(-h/.030),c=exp(-h/.007);float s=d<0.?.62*n+.36*c:(.62*n*exp(-d/.030)+.30*c*exp(-d/.0045))*step(0.,d);open=min(open,1.-s);}o=vec4(open);}`;

// ---- how he stands. Everything is said for the left side; what differs on the right is said there. Angles in degrees, lengths in metres.
// lean: the leg that carries him, 1 right, -1 left. feet: [x, z, toes out]. hand: [forearm turned inwards, wrist bent to the palm, wrist towards the little finger]. curl: how far the fingers close beyond what the hand does by itself
const POSES = {
  ease: { lean: 1, shift: .046, tilt: 3.6, turn: -2.5, chest: [1.0, 1.7, 1.5], feet: { L: [.158, .048, 9], R: [-.118, -.014, 3] }, arm: { L: { out: 3.5, fwd: 1.5, roll: 5, bend: 15, hand: [24, 6, 4], curl: [6, 9, 12, 15, 17] }, R: { out: 2.0, fwd: -3, roll: 3, bend: 11, hand: [17, 3, 6], curl: [3, 13, 16, 18, 19] } } },
  even: { lean: 0, shift: 0, tilt: 0, turn: 0, chest: [1, 0, 0], feet: { L: [.142, .008, 6], R: [-.142, -.004, 5] }, arm: { L: { out: 7, fwd: 0, roll: 4, bend: 12, hand: [20, 4, 4], curl: [4, 9, 12, 14, 16] }, R: { out: 7, fwd: -1, roll: 4, bend: 13, hand: [18, 4, 4], curl: [4, 11, 13, 15, 17] } } },
};
const SHARE = [[.25, .9, .8], [.75, 1, .7], [.85, 1, .7], [.9, 1, .75], [.95, 1, .8]];        // how a finger's closing spreads over its three joints
// ---- how he walks: a calm walk of a man of 1.90 m. Angles in degrees
const GAIT = { step: .60, pace: 1.58, wide: .100, out: 1.5, lift: 47, land: -20, toes: 24, clear: .024, dip: .020, sway: .020, roll: 3.4, yaw: 5, chest: 4.4, lean: 1.8, arm: 14, elbow: 11, flex: 5, mid: 9 };

export async function life(engine, { src = '/src/', data = './', calm = false, arms = 0 } = {}) {
  const e = engine, H = e.human, gl = e.gl, [{ Program, texture, target, fullscreen, FULL_VS }, I, meta, buf] = await Promise.all([import(src + 'core/gl.js'), import(src + 'acting/idle.js'), fetch(data + 'bones.json').then(r => r.json()), grab(data + 'bones.bin')]);
  const { drift, spring, rand, gauss } = I; const N = meta.names.length, B = Object.fromEntries(meta.names.map((n, i) => [n, i])), at = meta.at, FLOOR = -meta.sole; H.sole = meta.sole; if (H.nBody !== meta.n) throw Error(`life.js: bones.bin is for ${meta.n} points, his body has ${H.nBody}`);
  // ---- which bones every point follows
  const planes = new Uint8Array(buf), n = meta.n, idx = new Uint8Array(n * 4), wgt = new Uint8Array(n * 4); for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { idx[i * 4 + k] = planes[k * n + i]; wgt[i * 4 + k] = planes[(4 + k) * n + i]; }
  const pose4 = (w, o, i, W) => { for (let k = 0; k < 4; k++) { let b = -1, m = 0; for (const [j, v] of w) if (v > m) { m = v; b = j; } if (b < 0) break; w.delete(b); o[i * 4 + k] = b; W[i * 4 + k] = min(255, Math.round(m * 255)); } };
  /** Clothes of Photohuman itself: each point follows what the skin under it follows, evened out over its neighbours. */
  const dress = g => { const M = g.n, F = new Float32Array(M * N); let A = F; for (let i = 0; i < M; i++) for (let c = 0; c < 4; c++) { const w = g.bindWgt[i * 4 + c], b = g.bindIdx[i * 4 + c]; if (w) for (let k = 0; k < 4; k++) A[i * N + idx[b * 4 + k]] += w * wgt[b * 4 + k] / 255; } for (let r = 0; r < 10; r++) { const O = new Float32Array(M * N); for (let i = 0; i < M; i++) for (let j = 0; j < 8; j++) { const q = g.ring[i * 8 + j] * N; for (let k = 0; k < N; k++) O[i * N + k] += A[q + k] / 16; } for (let i = 0; i < M * N; i++) O[i] += A[i] / 2; A = O; } const a = new Uint8Array(M * 4), b = new Uint8Array(M * 4); for (let i = 0; i < M; i++) { const w = new Map(); for (let k = 0; k < N; k++) if (A[i * N + k] > .004) w.set(k, A[i * N + k]); pose4(w, a, i, b); } g.skinIdx = a; g.skinWgt = b; g.life = true; };
  H._static(0, n, idx, wgt); const wasAdd = H.addGeometry; H.addGeometry = function (g) { if (!g.life) dress(g); return wasAdd.call(this, g); }; for (const g of H.extras) { dress(g); H._static(g.off, g.n, g.skinIdx, g.skinWgt); } H.cloth = null;
  const M = new Float32Array(N * 12), tBones = texture(gl, N, 3, 'RGBA32F', M), tBonesQ = texture(gl, N, 3, 'RGBA32F', M); H.pSkin = new Program(gl, 'skinning', FULL_VS, SKIN); if (H.curlScale) H.curlScale = 0;
  // ---- the skeleton at rest
  if (H.dirtyShape) H.shape(); const P = at.map(p => p.slice()), L = {}; [B.eyeL, B.eyeR].forEach((b, k) => { P[b] = Array.from(H.eyes[k]).slice(0, 3); });
  { const far = [[1, 'spine1'], [3, 'chest'], [4, 'neck'], [5, 'head'], [9, 'armL'], [11, 'handL']].map(([j, k]) => [k, hypot(...at[B[k]].map((v, c) => v - H.joints[j * 3 + c])) * 1e3]).sort((a, b) => b[1] - a[1])[0]; if (far[1] > 3) console.warn(`life.js: his body has changed since bones.bin was made (${far[0]} ${far[1].toFixed(0)} mm away). Run body/bones.py again.`); }
   for (const s of 'LR') { const h = P[B['thigh' + s]], k = P[B['shin' + s]], a = P[B['foot' + s]], t = P[B['toe' + s]], out = unit([t[0] - a[0], 0, t[2] - a[2]]); L[s] = { s: s === 'L' ? 1 : -1, h, k, a, l1: len(sub(h, k)), l2: len(sub(k, a)), psi: atan2(out[0], out[2]), side: [out[2], 0, -out[0]], up: a[1] - FLOOR, heel: sub([a[0] - out[0] * .098, FLOOR, a[2] - out[2] * .098], a), ball: sub(t, a), under: sub([t[0], FLOOR, t[2]], a), tip: sub([t[0] + out[0] * .088, FLOOR, t[2] + out[2] * .088], a) }; }
  const fore = Object.fromEntries([...'LR'].map(s => [s, unit(sub(P[B['hand' + s]], P[B['fore' + s]]))])), W16 = ['hips', 'spine1', 'spine2', 'chest', 'neck', 'head', 'eyeL', 'eyeR', 'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR'].map(k => B[k]), FING = ['thumb', 'index', 'middle', 'ring', 'little'], mir = (v, s) => s > 0 ? v : [v[0], -v[1], -v[2]];
  const Q = Array.from({ length: N }, () => Q0), C = P.map(p => p.slice()), up = meta.up, R = new Float32Array(9), put = (k, q) => { const u = up[k]; Q[k] = q; C[k] = add(C[u], rot(Q[u], sub(P[k], P[u]))); };
  // ---- state
  const T = { t: 0, effort: 0, move: 'stand', nom: POSES.ease.feet, lean: { x: 1, v: 0 }, goal: 1, next: 24, load: { x: 0, v: 0 }, walk: null, D: 0, breath: 0, arms: { x: arms, v: 0 }, open: arms, amt: { x: 1, v: 0 }, more: 1, spot: { L: POSES.ease.feet.L.slice(), R: POSES.ease.feet.R.slice() }, step: null, rest: 0, mt: 0, vel: null, fresh: false, off: Object.fromEntries([...'LR'].map(s => [s, { d: 1, t: 1, x: [0, 0, 0], v: [0, 0, 0], p: 0 }])), lag: { L: { x: 0, v: 0, b: null }, R: { x: 0, v: 0, b: null } }, dt: 1 / 60 }; // D: how far the ground has run back under him, metres
  // ---- a foot on the floor. at: {x, z, out}: where its ankle stands when it is flat; pitch: heel up +, toes up -. Gives ankle, turn of the foot, bend of the toes
  const stand = (l, p, pitch, lift = 0) => { const y = qa(Y, p.out), a0 = [p.x, l.up + FLOOR, p.z], ax = l.side, lim = GAIT.toes * DEG; if (pitch <= 0) { const q = qm(y, qa(ax, pitch)); return { a: add(sub(add(a0, rot(y, l.heel)), rot(q, l.heel)), [0, lift, 0]), q, toe: 0 }; } const b = pitch - 4 * DEG * Math.log1p(exp((pitch - lim) / (4 * DEG))), q1 = qm(y, qa(ax, b)), A = sub(add(a0, rot(y, l.ball)), rot(q1, l.ball)), tip = add(a0, rot(y, l.tip)), w = qa(rot(y, ax), pitch - b); return { a: add(add(tip, rot(w, sub(A, tip))), [0, lift, 0]), q: qm(w, q1), toe: b }; };
  /** Lowest point of the sole for a foot in the air. */
  const low = (l, q, toe, k = 0) => { const t = add(l.ball, rot(qa(l.side, -toe), sub(l.tip, l.ball))); const y = [rot(q, l.heel)[1], rot(q, l.under)[1], rot(q, t)[1]], m = min(...y); return k > 1e-4 ? m - k * Math.log(y.reduce((n, x) => n + exp((m - x) / k), 0)) : m; };
  // ---- channels: everything a move may say, one number each. px, pz: where the pelvis is over the floor; drop: lower than standing; fly: off the floor; lie: his hands carry him too, the pelvis is ph above the floor; c*: chest; h*: head on top of what the acting does; per side arm, hand, fingers c0..c4, the thumb away from the palm (to), away from the fingers (ta) and about itself (tr), the other fingers sideways towards the thumb (s1..s4),
  // shoulder up, and the foot: lx, ly, lz away from its spot, heel: up on the ball of the foot; grip: 1 = the fist stands on its place on the floor (PUSH). Degrees and metres
  const ONE = ['px', 'pz', 'drop', 'yaw', 'tilt', 'pitch', 'cp', 'cr', 'cy', 'hp', 'hy', 'hr', 'fly', 'ph', 'lie'], TWO = ['out', 'fwd', 'roll', 'bend', 'pr', 'wf', 'wd', 'c0', 'c1', 'c2', 'c3', 'c4', 'to', 'ta', 'tr', 's1', 's2', 's3', 's4', 'up', 'lx', 'ly', 'lz', 'heel', 'grip'], NV = ONE.length + 2 * TWO.length;
  /** Seconds until a difference has gone, per channel, when the move changes: the hips lead, hands and fingers come last. */
  const FADE = Float64Array.from([...ONE.map(n => ({ px: .55, pz: .55, drop: .5, fly: .4, ph: .5, lie: .5, yaw: .5, tilt: .5, pitch: .5, hp: .75, hy: .75, hr: .75 })[n] || .62), ...'LR'].flatMap(x => x === 'L' || x === 'R' ? TWO.map(n => ({ lx: .42, lz: .42, ly: .5, heel: .45, out: .62, fwd: .62, roll: .66, bend: .68, up: .6 })[n] || .78) : [x]));
  const blank = () => ({ ...Object.fromEntries(ONE.map(n => [n, 0])), L: Object.fromEntries(TWO.map(n => [n, 0])), R: Object.fromEntries(TWO.map(n => [n, 0])) }), flat = (v, o) => { let i = 0; for (const n of ONE) o[i++] = v[n]; for (const s of 'LR') for (const n of TWO) o[i++] = v[s][n]; return o; }, open = (o, v) => { let i = 0; for (const n of ONE) v[n] = o[i++]; for (const s of 'LR') for (const n of TWO) v[s][n] = o[i++]; return v; };
  /** What is left of a difference x0 that had the speed v0 after the share u of the time d: starts with exactly that place and speed, ends at rest. */
  const fade = (x0, v0, d, u) => { if (u >= 1) return 0; const c = u * u * u; return x0 * (1 - c * (10 - 15 * u + 6 * u * u)) + v0 * d * (u - 6 * c + 8 * c * u - 3 * c * u * u); };
  const E5 = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (10 - 15 * t + 6 * t * t); }, around = (x, s) => x * (1 + clamp(gauss() * s, -2 * s, 2 * s));
  /** Standing as POSES says, weight on the leg `le`. */
  const base = (v, A, le) => {
    for (const n of ONE) v[n] = 0; v.px = (A.feet.L[0] + A.feet.R[0]) / 2 - A.shift * le; v.pz = mix(A.feet.L[1], A.feet.R[1], .5 + .22 * le) + .012; v.tilt = -A.tilt * le; v.yaw = A.turn * le; [v.cp, v.cr, v.cy] = [A.chest[0], A.chest[1] * le, A.chest[2] * le];
    for (const s of 'LR') { const o = v[s], m = A.arm[s], l = s === 'L' ? 1 : -1; for (const n of TWO) o[n] = 0; o.out = m.out; o.fwd = m.fwd; o.roll = m.roll; o.bend = m.bend; [o.pr, o.wf, o.wd] = m.hand; for (let i = 0; i < 5; i++) o['c' + i] = m.curl[i]; o.up = l * le > 0 ? .7 : -.25; } return v;
  };
  const feet = (x, z = 0, out = 6) => ({ L: [x, z + .004, out + 1], R: [-x, z - .004, out] }), to = (o, w, e) => { for (const k in w) o[k] += (w[k] - o[k]) * e; }, plus = (o, w, e) => { for (const k in w) o[k] += w[k] * e; };
  const HANDS = { flat: { c0: 0, c1: 1, c2: 0, c3: 2, c4: 4 }, fist: { c0: 22, c1: 44, c2: 48, c3: 50, c4: 50 } };
  HANDS.hold = { c0: 34, c1: 74, c2: 80, c3: 82, c4: 80 }; HANDS.tight = { c0: 42, c1: 96, c2: 98, c3: 98, c4: 96 };
  // ---- hand signs: what an arm and its fingers do while he goes on standing or walking. The thumbs are solved on his own bones: they lie on the fingers and go through nothing
  const UPRIGHT = { out: 15, fwd: 30, roll: -16, bend: 128, pr: 66, wf: -3, wd: 0, up: 1 }, SIGNS = {
    peace: { R: { ...UPRIGHT, c0: 51, c1: -5, c2: -4, c3: 70, c4: 70, to: 16, ta: -2, s1: 11, s2: -9, s3: -3 } },
    thumb: { R: { out: 12, fwd: 16, roll: 16, bend: 84, pr: -38, wf: 2, wd: -4, up: 1, c0: -6, c1: 91, c2: 79, c3: 70, c4: 70, to: 4, ta: 26 }, live: (o, t) => { o.bend += 7 * E5(.45, .7, t) - 7 * E5(.7, 1.05, t); } },
    ok: { R: { ...UPRIGHT, c0: 22, c1: 35, c2: 13, c3: 5, c4: 0, to: 20, ta: -1, tr: -1, s2: -3, s3: -7, s4: -13 } },
    point: { R: { out: 5, fwd: 76, roll: 14, bend: 16, pr: 58, wf: 2, wd: 0, up: 2, c0: 50, c1: -5, c2: 79, c3: 70, c4: 70, to: 16, ta: 11, tr: -7 } },
    rock: { R: { ...UPRIGHT, c0: 45, c1: -5, c2: 79, c3: 70, c4: -5, to: 41, ta: -3, tr: 34, s1: 6, s4: -8 } },
    shaka: { R: { ...UPRIGHT, bend: 120, pr: 50, c0: -8, c1: 91, c2: 79, c3: 70, c4: 2, to: 2, ta: 34, s4: -20 }, live: (o, t) => { const k = S(.5, 1, t); o.pr += 17 * k * sin(2 * PI * 1.9 * t) * (.35 + .65 * S(-.2, .5, sin(2 * PI * t / 3.1))); }, goes: true },
    fist: { R: { out: 20, fwd: 40, roll: -14, bend: 118, pr: 40, wf: 0, wd: 0, up: 1.4, c0: 50, c1: 91, c2: 79, c3: 70, c4: 70, to: 36, ta: 16, tr: 20 } },
    come: { R: { out: 9, fwd: 46, roll: 6, bend: 62, pr: -76, wf: 8, wd: 0, up: 1, c0: 30, c1: 8, c2: 70, c3: 68, c4: 68, to: 20, ta: 4 }, live: (o, t) => { const u = t % 2.6, k = E5(.6, .85, u) - E5(.9, 1.15, u) + E5(1.25, 1.5, u) - E5(1.55, 1.85, u); o.c1 += 62 * k; o.wf += 7 * k; }, goes: true },
    hook: { L: { out: 6, fwd: -4, roll: 30, bend: 26, pr: 20, up: .6, c0: 32, c1: 6, c2: 8, c3: 13, c4: 20, to: -3, ta: 46, tr: 3 }, hold: { p: [.241, -.026, .071], q: [-.64, -1.11, .425], e: [.8, 0, -.6] }, stays: true }, // both thumbs in the waistband of low sweats, the other fingers outside on them. hold: where the left hand is, seen from his hips (place and turn against rest); the right one is its mirror. e: which way the elbow points
    // two that belong to an expression (app.js): his left forefinger at the corner of his mouth; both hands take the hoodie at its collar and pull it a little (wear.js, pinch). on: the bone the hand stays with
    lip: { L: { up: 2, out: 20, fwd: 40, bend: 100, c0: 50, c1: 22.5, c2: 79, c3: 70, c4: 70, to: 16, ta: 11, tr: -7 }, hold: { on: 'head', p: [.127, -.127, .127], q: [-1.734, -.414, -1.513], e: [.5, -1, .1] }, stays: true },
    collar: { L: { up: 3, out: 50, fwd: 30, bend: 110, c0: 22, c1: 35, c2: 62, c3: 70, c4: 74, to: 20, ta: -1, tr: -1 }, hold: { on: 'chest', p: [.222, .191, .15], q: [-1.978, -.84, -1.487], e: [.62, -1, .1], cloth: [.100, .222, .033] }, stays: true },
  }, FREE = new Set(['stand', 'walk', 'tiptoe', 'oneleg']), HIPS = SIGNS.hook.hold, SIGN = TWO.slice(0, TWO.indexOf('up') + 1), G6 = n => /^[cst]\w$/.test(n) ? 9 : 6.6; // FREE: moves that leave his hands to him
  for (const k of ['hook', 'collar']) SIGNS[k].R = SIGNS[k].L; T.sign = { name: null, t: 9, L: { w: 0, k: 0, h: 0, at: null, hold: HIPS, was: HIPS, x: 1 }, R: { w: 0, k: 0, h: 0, at: null, hold: HIPS, was: HIPS, x: 1 } }; for (const s of 'LR') T.sign[s].at = Object.fromEntries(SIGN.map(n => [n, { x: 0, v: 0, o: 0 }]));
  /** The sign takes the arm from wherever the move has it and gives it back the same way. */
  const sign = dt => {
    const G = T.sign, g = api.free(T.move) && !(T.walk?.kind === 'run') ? SIGNS[G.name] : null; G.t += dt; for (const s of 'LR') {
      const q = G[s], o = T.now[s], a = g?.[s]; if (a) { if (q.w < 1) for (const n of SIGN) { const c = q.at[n]; c.x = q.w > 0 ? c.o : o[n]; c.v = 0; } q.w = 1; const e = { ...a }; for (const n of SIGN) e[n] ??= 0; g.live?.(e, G.t); for (const n of SIGN) { const c = q.at[n]; spring(c, e[n], G6(n), 1, dt); } } else if (q.w > 0) { q.w = max(0, q.w - dt / .75); for (const n of SIGN) spring(q.at[n], o[n], G6(n) * .6, 1, dt); }
      if (a && g.hold && g.hold !== q.hold) { q.was = q.hold; q.hold = g.hold; q.x = q.h > 0 ? 0 : 1; } q.x = clamp(q.x + dt / .85); q.h = clamp(q.h + (a && g.hold ? dt : -dt) / .85); q.k += ((a ? 1 : 0) - q.k) * (1 - exp(-dt * 6)); const w = E5(0, 1, q.w); if (w > 0) for (const n of SIGN) o[n] = q.at[n].o = mix(o[n], q.at[n].x, w);
    }
  };
  /** How much higher the ankle is when he stands on the ball of the foot (degrees). */
  const tall = deg => stand(L.L, { x: 0, z: 0, out: 0 }, deg * DEG).a[1] - L.L.up - FLOOR;
  const hermite = (t, t0, a, va, t1, b, vb) => { if (t <= t0) return a; const d = t1 - t0, u = (t - t0) / d; if (u >= 1) return b + vb * (t - t1); const u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + va * d * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + vb * d * (u3 - u2); };
  /** An arm that lifts something: e from 0 (hangs) to 1 (hand at the shoulder). */
  const lift = (v, s, e, a) => { const o = v[s]; to(o, { ...HANDS.fist, out: 8, roll: -4 }, 1); o.bend += (min(119, 113 * a) - o.bend) * e; plus(o, { fwd: 19, up: .8 }, e); /* more than that, and the forearm goes into the sleeve of the upper arm and the fist into the chest */ o.pr += (-62 - o.pr) * E5(0, .5, e); o.wf += 12 * e; };
  /** Push-up: where his fists stand (beside, in front, the wrist above the floor), how far the feet go back, how steep they stand on the toes, how high the shoulders are with long arms, seconds until he is down. */
  const PUSH = { hx: .235, hz: .53, w: .052, back: 1.075, toes: 70, top: .608, D: 2.06 }; T.rope = { th: 0, len: 0, w: 11 }; T.push = T.after = null;
  T.v = blank(); T.now = blank(); T.vel = new Float64Array(NV);
  // ---- the moves. make(i, k): numbers of one round, a little different every time, with its length `d`; pose(v, t, p, k): what the channels are t seconds into the round. k: how strong (Less / More), 1 is normal. legs: starts when the feet are where they belong
  const MOVES = {
    stand: { feet: POSES.ease.feet, pose: v => v },
    walk: { go: 'walk', feet: POSES.ease.feet, pose: v => { base(v, POSES.even, 0); v.px = v.pz = 0; v.cp = 0; for (const s of 'LR') { v[s].out *= .55; v[s].bend *= .8; v[s].fwd = 1.5; for (let i = 0; i < 5; i++) v[s]['c' + i] += 3; } } },
    run: { go: 'run', feet: POSES.ease.feet, pose: v => { base(v, POSES.even, 0); v.px = v.pz = 0; v.cp = 0; for (const s of 'LR') { const l = s === 'L' ? 1 : -1; to(v[s], { out: 10, fwd: -9, roll: 20, bend: 88 + l, pr: 14, wf: 6, wd: 2, up: 1.2, ...HANDS.fist }, 1); } } },
    // a hello from the elbow: the upper arm stays out, its inside turned forward, so that bending the elbow swings the forearm from side to side like a wiper while the palm keeps facing the front. The hand comes a little late, the fingers are loose and apart
    wave: {
      feet: POSES.ease.feet, make: i => { const f = around(1.8, .05), n = i ? 2 + floor(rand(0, 2)) : 3; return { f, n, amp: around(14, .08), end: .62 + n / f, d: .62 + n / f + rand(2.6, 4.6), up: rand(-3, 3) }; },
      pose(v, t, p, k) { const e = E5(0, .7, t) - E5(p.end, p.end + .8, t), a = p.amp * (.7 + .3 * k) * (E5(.34, .7, t) - E5(p.end - .15, p.end + .2, t)), x = 2 * PI * p.f * (t - .5), w = sin(x) * a, late = sin(x - .9) * a, o = v.R, h = .7 + .3 * k;
        to(o, { out: 34 * h + p.up, fwd: 30 * h, roll: -55, bend: 116, pr: 11, wf: -7, wd: 0, c0: 0, c1: 2, c2: 2, c3: 1, c4: 0, to: 8, ta: 10, s1: 5, s2: 0, s3: -4, s4: -9 }, e); plus(o, { bend: -.72 * w, roll: -.72 * w, pr: -.45 * w, out: .1 * w, wd: .45 * late, c1: .10 * late, c2: .14 * late, c3: .18 * late, c4: .2 * late }, 1); plus(v, { cr: -1.6, cy: 2.2, hr: 3, hy: -1.5, hp: 1 }, e); },
    },
    bend: {
      feet: feet(.185), legs: true, make: (i, k) => ({ s: i & 1 ? -1 : 1, a: around(k, .06), hold: rand(.5, .9), d: 3.3 + rand(.2, .7) }),
      pose(v, t, p) { const e = E5(0, 1.25, t) - E5(1.25 + p.hold, 2.45 + p.hold, t), a = e * p.a, s = p.s, up = v[s > 0 ? 'L' : 'R'], dn = v[s > 0 ? 'R' : 'L']; plus(v, { cr: 23 * s, tilt: 4.5 * s, px: .042 * s, hr: 5 * s, cp: 1 }, a); const h = E5(0, 1.1, t) - E5(1.35 + p.hold, 2.6 + p.hold, t); to(up, { out: 114, fwd: 10, roll: -4, bend: 66, pr: 30, wf: 4, wd: 0, ...HANDS.flat }, h * min(1, .55 + .45 * p.a)); to(dn, { out: 6, fwd: -2, bend: 8 }, e); },
    },
    tiptoe: {
      feet: feet(.088, 0, 5), legs: true, make: (i, k) => ({ a: around(k, .04), hold: rand(1.4, 2.4), d: rand(.7, 1.2), n: rand(0, 99) }), length: p => 2.2 + p.hold + p.d,
      pose(v, t, p) { const e = E5(0, 1, t) - E5(1 + p.hold, 2.15 + p.hold, t), n = drift(t, .9, p.n); v.L.heel = v.R.heel = 47 * min(1.15, p.a) * e; plus(v, { pz: .082, cp: -1.2, hp: -1.5 }, e); plus(v, { px: .010, cr: 1.4 }, e * n); for (const s of 'LR') to(v[s], { out: 17 * p.a + 4 * n * (s === 'L' ? 1 : -1), fwd: 5, bend: 15, wf: -9, c1: 5, c2: 7, c3: 9, c4: 10 }, e); },
    },
    oneleg: {
      feet: feet(.092, 0, 4), legs: true, make: (i, k) => ({ s: i & 1 ? 'R' : 'L', a: clamp(around(k, .05), .4, 1.25), hold: rand(2.4, 3.6), n: rand(0, 99) }), length: p => 3 + p.hold,
      pose(v, t, p) { const w = E5(0, .8, t) - E5(1.7 + p.hold, 2.6 + p.hold, t), e = E5(.35, 1.35, t) - E5(1.35 + p.hold, 2.25 + p.hold, t), h = E5(.5, 1.45, t) - E5(1.25 + p.hold, 2.15 + p.hold, t), l = p.s === 'L' ? 1 : -1, n = drift(t, .8, p.n), m = drift(t, .7, p.n + 9), f = v[p.s]; plus(v, { px: -.098 * l + .008 * n, pz: .012 + .006 * m, tilt: 1.5 * l, cr: -1.6 * l }, w); plus(v, { cr: 1.8 * n, cp: 2 + m, drop: .012 }, e); f.ly = .34 * p.a * e; f.lz = .33 * p.a * h; f.heel = 16 * e; for (const s of 'LR') to(v[s], { out: 26 + 6 * n * (s === 'L' ? 1 : -1), fwd: 8, bend: 22, wf: -4 }, w); },
    },
    lunge: {
      feet: feet(.105, 0, 4), legs: true, make: (i, k) => ({ s: i & 1 ? 'R' : 'L', a: clamp(around(k, .04), .45, 1.25), hold: rand(.5, 1) }), length: p => 3.5 + p.hold,
      pose(v, t, p) { const T1 = 1.35 + p.hold, go = E5(.1, .85, t) - E5(T1 + .25, T1 + 1.05, t), lift = sin(PI * clamp((t - .1) / .75)) ** 1.6 * .085 + sin(PI * clamp((t - T1 - .25) / .8)) ** 1.6 * .075, dn = E5(.25, 1.25, t) - E5(T1, T1 + .85, t), l = p.s === 'L' ? 1 : -1, f = v[p.s], b = v[p.s === 'L' ? 'R' : 'L'], a = p.a; f.lz = .74 * a * go; f.ly = lift; plus(v, { pz: .40 * a, px: -.012 * l, drop: .30 * a, cp: 5, pitch: 3, hp: -2 }, dn); plus(v, { px: -.05 * l }, sin(PI * clamp((t - .02) / .8)) + sin(PI * clamp((t - T1 - .15) / 1))); b.heel = 42 * min(1.1, a) * dn; to(f, { fwd: -16, bend: 28, out: 8 }, dn); to(b, { fwd: 20, bend: 40, out: 8 }, dn); },
    },
    jump: {
      feet: feet(.135, 0, 6), legs: true, make: (i, k) => { const h = .20 * around(k, .06); return { h, f: 2 * sqrt(2 * h / 9.81), r: rand(1, 1.9), a: sqrt(k) }; }, length: p => 1.75 + p.f + p.r,
      pose(v, t, p) { const t1 = .78, t2 = t1 + p.f, x = clamp((t - .52) / (t1 - .52)), down = E5(0, .5, t) * (1 - x ** 1.9), y = clamp((t - t2) / .17), land = t < t2 ? 0 : (1 - (1 - y) ** 2) * (1 - E5(t2 + .17, t2 + .95, t)), air = clamp((t - t1) / p.f), a = p.a; v.fly = air > 0 && air < 1 ? p.h * 4 * air * (1 - air) : 0; plus(v, { drop: .25 * a, cp: 21, pitch: 13, pz: -.045, hp: -9 }, down); plus(v, { drop: .19 * a, cp: 15, pitch: 9, pz: -.03, hp: -6 }, land); const heel = 50 * x ** 2 * (t < t1 ? 1 : mix(1, .42, S(0, .8, air))) * (t < t2 ? 1 : 1 - S(0, .13, t - t2)); v.L.heel = v.R.heel = heel; plus(v, { pz: .03 }, S(0, 30, heel) * (t < t1 ? 1 : 1 - air)); const back = E5(.05, .5, t) * (1 - E5(.5, .8, t)), front = E5(.5, .86, t) - E5(t2 - .1, t2 + .75, t); for (const s of 'LR') { plus(v[s], { fwd: -34, bend: 6, out: 5 }, back * a); plus(v[s], { fwd: 52, bend: 38, out: 12 }, front * a); } },
    },
    curl: {
      feet: POSES.ease.feet, make: (i, k) => ({ s: i & 1 ? 'R' : 'L', a: clamp(around(k, .04), .4, 1.15), up: around(.95, .06), hold: rand(.15, .4) }), length: p => p.up * 2.35 + p.hold + .15,
      pose(v, t, p) { const e = E5(0, p.up, t) - E5(p.up + p.hold, p.up * 2.35 + p.hold, t), l = p.s === 'L' ? 1 : -1; lift(v, p.s, e, p.a); lift(v, p.s === 'L' ? 'R' : 'L', 0, 1); plus(v, { cr: 1.2 * l, cy: -1.5 * l }, e); },
    },
    curl2: {
      feet: feet(.115, 0, 7), legs: true, make: (i, k) => ({ a: clamp(around(k, .04), .4, 1.15), up: around(1, .06), hold: rand(.2, .45), late: rand(-.05, .05) }), length: p => p.up * 2.4 + p.hold + .25,
      pose(v, t, p) { const go = d => E5(d, p.up + d, t) - E5(p.up + p.hold + d, p.up * 2.35 + p.hold + d, t), e = go(.06); lift(v, 'L', go(.06 + p.late), p.a); lift(v, 'R', go(.06 - p.late), p.a); plus(v, { cp: -2.6, pz: -.012, hp: 1 }, e); },
    },
    rope: {
      // one round is one hop: on the ground first (he gives with ankles and knees), then in the air while the rope goes through under him. Round 0 lets the rope out in front of him, he swings it ahead a little and hops over it as it comes back
      feet: feet(.092, 0, 4), legs: true, make: (i, k) => { const h = (.045 + .025 * k) * clamp(around(1, .03), .9, 1.1), f = 2 * sqrt(2 * h / 9.81); return { i, h, f, g: i ? .30 : 1.3, d: (i ? .30 : 1.3) + f }; },
      pose(v, t, p) {
        const v0 = sqrt(2 * 9.81 * p.h), A = v0 * .30 / PI, y0 = tall(26) - .012, x = p.i ? t / p.g : clamp((t - p.g + .34) / .34), a = clamp((t - p.g) / p.f), air = t > p.g, on = p.i ? 1 : E5(0, .8, x), heel = air ? 26 + 16 * p.f / .30 * sin(PI * a) : (26 - 16 * sin(PI * x)) * on, yo = air ? y0 + p.h * 4 * a * (1 - a) : (y0 - A * sin(PI * x)) * on;
        v.fly = air ? p.h * 4 * a * (1 - a) : 0; v.L.heel = v.R.heel = heel; v.drop = tall(heel) + v.fly - yo; v.pz += .036 * heel / 26; plus(v, { cp: 2.5, hp: 2, px: .006 * drift(T.t, .4, 5) }, on);
        const per = .30 + p.f, mid = p.g + p.f / 2, w = 2 * PI / per, th = p.i ? PI + w * (t - mid) : hermite(t, .72, 163 * DEG, 0, mid, PI, w), e = p.i ? 1 : E5(0, .75, t), c = p.i ? 1 : E5(.5, 1, t); T.rope.th = th; T.rope.len = p.i ? 1 : E5(.28, .86, t); T.rope.w = w;
        for (const s of 'LR') { to(v[s], { out: 21, fwd: -7, roll: -40, bend: 60, pr: -48, wf: 2, wd: 4, up: .4, ...HANDS.hold }, e); v[s].wf += 8 * sin(th) * c; v[s].wd += 8 * cos(th) * c; v[s].fwd += 3 * sin(th + .6) * c; }
      },
    },
    pushup: {
      // T.push: s = seconds of the way down to the floor (backwards when he gets up again), r = seconds of the push-up he is in. Whoever wants something else from him waits until he stands
      feet: POSES.ease.feet,
      tick(dt) { const p = T.push ||= { s: 0, r: 0, rate: 0, a: amt(), d: 1.75 }, leave = T.after != null, busy = p.r > 0, want = leave && !busy ? -1.12 : 1; p.rate += (want - p.rate) * (1 - exp(-dt / .11)); p.s = clamp(p.s + dt * (busy ? 0 : p.rate), 0, PUSH.D); if (p.s >= PUSH.D && (busy || !leave)) { if (!busy) { p.a = clamp(around(.5 + .5 * amt(), .04), .35, 1.12); p.d = around(1.8, .05); } p.r += dt * (leave ? 1.25 : 1); if (p.r >= p.d) p.r = 0; } if (leave && p.s <= .001) { const n = T.after; T.after = T.push = null; api.move(n); } },
      pose(v) {
        const { s, r, a, d } = T.push || { s: 0, r: 0, a: 1, d: 1.8 }, dn = r > 0 ? a * (E5(.02 * d, .47 * d, r) - E5(.51 * d, .93 * d, r)) : 0, c = E5(0, .95, s), pl = E5(.86, 2.05, s), st = { R: E5(.88, 1.46, s), L: E5(1.34, 1.92, s) }, up = { R: sin(PI * clamp((s - .88) / .58)), L: sin(PI * clamp((s - 1.34) / .58)) };
        for (const q of 'LR') { const o = v[q]; o.heel = mix(38 * c, PUSH.toes, st[q]); o.lz = -PUSH.back * st[q]; o.ly = .06 * up[q] ** 1.3; o.grip = E5(.12, .92, s); to(o, { out: 10, fwd: 48, bend: 22, roll: 0, pr: 0, wf: 0, wd: 0, up: 0, ...HANDS.flat }, c); }
        // from the ankles to the shoulders he is one line that turns about his toes
        const A = stand(L.L, { x: 0, z: 0, out: 0 }, PUSH.toes * DEG).a, yA = A[1] - FLOOR, zA = A[2] - PUSH.back, l = P[B.armL][1] - P[B.footL][1], hs = PUSH.top - .27 * dn, tilt = asin(clamp((hs - yA) / l, 0, .9)), k = .985, deg = 90 - tilt / DEG;
        v.lie = E5(0, .4, s); v.ph = mix(mix(P[0][1] - FLOOR - .01, .612, c), yA + k * sin(tilt), pl); v.pz = mix(mix(v.pz, -.05, c), zA + k * cos(tilt), pl); v.pitch = mix(72 * c, deg, pl); v.cp = mix(110 * c, deg + 1, pl); v.hp = mix(38 * c, deg - 24, pl); v.px += .022 * (up.R - up.L);
      },
    },
  };
  // ---- walking and running: feet are planned on the ground he covers, so a foot that stands cannot slide. g counts steps; foot i stands under him at g = i; odd = left
  const RUN = { step: .96, pace: 2.66, wide: .078, out: 3, sway: .012, roll: 3, yaw: 7, chest: 10, lean: 7.5, arm: 32, elbow: 13, flex: 16 };
  const G = GAIT, I1 = x => x <= 0 ? 0 : x >= 1 ? x - .5 : x * x * x - x * x * x * x / 2, S1 = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), sum = (w, g, k) => { let v = 0; for (const r of w.ramps) v += r[k] * S1((g - r.g) / r.w); return v; };
  const way = (w, g) => { let z = 0; for (const r of w.ramps) z += r.step * r.w * I1((g - r.g) / r.w); return z; }, odd = i => (i & 1) === 1, amt = () => T.amt.x, stepOf = kind => (kind === 'run' ? RUN.step * mix(.72, 1.22, amt() / 2) / .97 : G.step * mix(.74, 1.26, amt() / 2)), paceOf = r => mix(G.pace * mix(.86, 1.14, amt() / 2), RUN.pace * mix(.95, 1.05, amt() / 2), r);
  const ca = r => mix(.6, .27, r), cb = r => mix(.6, .37, r), jit = (w, i) => { let j = w.jit.get(i); if (!j) w.jit.set(i, j = [0, 1, 2, 3].map(() => clamp(gauss(), -1.6, 1.6))); return j; };
  const spotOf = s => { const p = T.spot[s]; return { x: p[0], z: p[1], out: L[s].s * p[2] * DEG }; };
  const start = kind => { const lead = T.now.L.ly > .01 || T.step?.s === 'L' ? 1 : T.now.R.ly > .01 || T.step?.s === 'R' ? 0 : T.lean.x >= 0 ? 1 : 0; /* the leg without his weight goes first: 1 left, 0 right */ const st = stepOf('walk'), w = T.walk = { kind: 'walk', g0: lead - 2, g: lead - 2, lead, len: st, last: null, plants: new Map(), jit: new Map(), ramps: [{ g: lead - 1.4, w: 1.3, step: st, on: 1, run: 0 }] }; w.plants.set(lead - 1, spotOf(odd(lead - 1) ? 'L' : 'R')); w.plants.set(lead - 2, spotOf(odd(lead - 2) ? 'L' : 'R')); };
  const plant = i => { const w = T.walk, f = w.plants.get(i); if (f) return f; const s = odd(i) ? 1 : -1; if (w.last != null && i >= w.last) { const k = w.nom[odd(i) ? 'L' : 'R']; return { x: k[0], z: way(w, 1e3) + k[1], out: s * k[2] * DEG }; } const j = jit(w, i), r = sum(w, i, 'run'); return { x: s * mix(G.wide, RUN.wide, r) + j[0] * .004, z: way(w, i) - mix(.030, .055, r) + j[1] * .012 * w.len, out: s * mix(G.out, RUN.out, r) * DEG + j[2] * .6 * DEG }; };
  // how steep the foot is from landing over standing to the next landing, in degrees, for walking (stands from -.6 to .6 of a step) and running (-.27 to .37)
  const PW = [[-.6, -20], [-.52, -11], [-.40, 0], [.10, 0], [.30, 8], [.46, 23], [.6, 46], [.70, 54], [.92, 26], [1.10, 0], [1.24, -20], [1.33, -23], [1.4, -20]], PR = [[-.27, -7], [-.17, 0], [.03, 0], [.16, 12], [.27, 29], [.37, 47], [.52, 62], [.80, 74], [1.08, 46], [1.36, 6], [1.60, -9], [1.73, -7]];
  const legAt = (i, l, heel, w = T.walk) => { // foot of the leg whose foot i is or was last down
    const g = w.g, r = clamp(sum(w, g, 'run')), A = ca(r), O = cb(r), s = g - i, p = plant(i), first = i < w.lead, end = w.last != null && i >= w.last, small = w.last != null && i > w.last, k = first && i === w.lead - 2 ? .55 : first ? .8 : 1, D = 2 - A - O, last = w.last != null && i + 2 >= w.last;
    const pit = x => { const u = (x - O) / D, a = x < 0 ? x / A : x < O ? x / O : 0; return mix(curve(PW, x < O ? a * .6 : .6 + u * .8), curve(PR, x < O ? a * (a < 0 ? .27 : .37) : .37 + u * 1.36), r) * DEG; }, soft = u => mix(k, last ? .35 : 1, S(.25, .75, u)); // k: the first step of all starts lower; last: he sets the foot down flat
    if (s < O || end) { const pitch = (s < 0 ? pit(s) * (small || end ? .35 : first ? 0 : 1) : end ? 0 : pit(s) * k) + heel; return { ...stand(l, p, pitch), down: 1, i, pitch }; }
    const q = plant(i + 2), u = clamp((s - O) / D), a0 = stand(l, p, pit(O) * k), a9 = stand(l, p, pit(O - .02) * k), ph = pit(s) * soft(u) + heel, b1 = stand(l, q, pit(1.9999) * (last ? .35 : 1)), y = p.out + (q.out - p.out) * S(0, 1, u), f = qm(qa(Y, y), qa(l.side, ph)), toe = a0.toe * (1 - S(0, .4, u));
    const go = j => { const d = b1.a[j] - a0.a[j], v = (a0.a[j] - a9.a[j]) / .02 * D, c = u * u * u, n = u ** (1 + .18 * r), m = n * n * n; return a0.a[j] + v * (u - 6 * c + 8 * c * u - 3 * c * u * u) + d * m * (10 - 15 * n + 6 * n * n); }, hi = 1 + jit(w, i + 2)[3] * .1;
    const x = go(0) + l.s * mix(.010, .004, r) * sin(PI * u), z = go(2), c1 = G.clear * sin(PI * u ** .65) * (last || first ? .8 : 1) * hi, c2 = curve([[0, 0], [.28, .185], [.48, .18], [.72, .13], [.88, .065], [.96, .017], [1, 0]], u) * hi * mix(.8, 1.12, amt() / 2), y0 = FLOOR - low(l, f, toe, .014 * sin(PI * u)) + mix(c1, c2, r); return { a: [x, y0, z], q: f, toe, down: 0, i, pitch: ph };
  };
  const which = (w, s) => { let i = floor(w.g + ca(clamp(sum(w, w.g, 'run')))); if (odd(i) !== (s === 'L')) i--; while (i < w.lead - 2) i += 2; while (w.last != null && i > w.last + 1) i -= 2; return i; };
  /** Changes the plan while he is under way. A foot in the air was on its way to another place: the difference fades out before it lands; a foot that stands stays. */
  const replan = change => { const w = T.walk, was = {}; for (const s of 'LR') { const i = which(w, s), f = was[s] = legAt(i, L[s], 0), r = clamp(sum(w, w.g, 'run')); if (!f.down && (w.g - i - cb(r)) / (2 - ca(r) - cb(r)) > .5) w.plants.set(i + 2, plant(i + 2)); /* too late for another place */ } change(w); for (const s of 'LR') { const f = legAt(which(w, s), L[s], 0), o = T.off[s], left = clamp((which(w, s) + 2 - ca(0) - w.g) / paceOf(0) * .85, .05, .5); T.off[s] = { d: f.down ? .3 : left, t: 0, x: [0, 1, 2].map(j => f.down && was[s].down ? 0 : was[s].a[j] - f.a[j] + fade(o.x[j], o.v[j], o.d, o.t / o.d)), v: o.v.map(() => 0), p: was[s].pitch - f.pitch }; } };
  const ramp = (w, o) => w.ramps.push({ g: w.g, w: 1.2, step: 0, on: 0, run: 0, ...o });
  /** Brings the legs to what the move wants: starts, changes pace, stops with both feet where the next move stands. */
  const legs = dt => {
    const m = MOVES[T.move], w = T.walk, last = w && w.ramps[w.ramps.length - 1];
    if (m.go) { if (!w) { if (!T.step || T.step.t > .1) start(m.go); return; } if (w.last != null) { if (w.g < w.last - .75) replan(() => { const on = 1 - sum(w, 1e3, 'on'), st = stepOf('walk'); w.last = null; ramp(w, { step: st - sum(w, 1e3, 'step'), on, run: -sum(w, 1e3, 'run') }); w.len = st; w.kind = 'walk'; }); return; }
      const st = stepOf(m.go); if ((m.go !== w.kind || abs(st - w.len) > .02) && w.g > last.g + last.w * .55 && w.g > w.lead - .6) replan(() => { const r = (m.go === 'run' ? 1 : 0) - (w.kind === 'run' ? 1 : 0); ramp(w, { step: st - w.len, run: r, w: r ? 2 : 1.2 }); w.len = st; w.kind = m.go; }); return; }
    if (w && w.last == null && w.kind === 'run' && w.g > last.g + last.w * .5) { const st = stepOf('walk'); replan(() => { ramp(w, { step: st - w.len, run: -1, w: 1.7 }); w.len = st; w.kind = 'walk'; }); return; }
    if (w && w.last == null && w.g > w.lead - .55 && w.g > last.g + last.w * .75) replan(() => { const next = ceil(w.g + ca(sum(w, w.g, 'run'))); w.last = next - w.g > .95 && !w.plants.has(next) ? next : next + 1; w.stop = w.g + 1.2; w.nom = T.nom; ramp(w, { step: -w.len, on: -1, run: -sum(w, 1e3, 'run') }); T.goal = odd(w.last) ? -1 : 1; });
  };
  /** Small steps on the spot: a foot that has to stand elsewhere gets up, goes over and stays; one after the other, his weight on the other one. */
  const STEP = .46, shuffle = dt => {
    if (T.walk) { T.step = null; return; } const far = s => { const a = T.spot[s], b = T.nom[s]; return hypot(a[0] - b[0], a[1] - b[1]) > .012 || abs(a[2] - b[2]) > 2.5; };
    if (T.step) { const q = T.step; q.t += dt; if (q.t >= q.d) { T.step = null; T.rest = .10; } } else if (T.rest > 0) T.rest -= dt; if (T.step || T.rest > 0) return;
    const s = ['L', 'R'].filter(s => far(s) && T.now[s === 'L' ? 'R' : 'L'].ly < .004).sort((a, b) => (T.now[b].ly > .01) - (T.now[a].ly > .01) || (T.load.x > 0 ? (a === 'L' ? -1 : 1) : (a === 'L' ? 1 : -1)))[0]; if (!s) return; const a = T.spot[s], b = T.nom[s]; if ((T.wait = (T.wait || 0) + dt) < .16) return; T.wait = 0; T.step = { s, t: 0, d: STEP + min(.15, hypot(a[0] - b[0], a[1] - b[1])), x: a.map((x, i) => x - b[i]), h: .022 + .12 * hypot(a[0] - b[0], a[1] - b[1]) }; T.spot[s] = b.slice();
  };
  /** What the move says now, before the differences of the last change. */
  const wish = (o, t) => { const m = MOVES[T.move], v = T.v; base(v, POSES[m.stand || 'ease'], T.lean.x); if (m.feet !== POSES.ease.feet) { base(v, POSES.even, 0); } if (m.make) { let p = T.round; if (!p || t >= p.t0 + p.d) { const i = p ? p.i + 1 : 0, q = m.make(i, amt()); if (m.length) q.d = m.length(q); q.i = i; q.t0 = p ? p.t0 + p.d : 0; p = T.round = q; } m.pose(v, t - p.t0, p, amt()); } else m.pose(v, t); return flat(v, o); };
  /** One moment further: the wish of the move plus what is left of the way he moved before. */
  const A0 = new Float64Array(NV), A1 = new Float64Array(NV), D0 = new Float64Array(NV), DV = new Float64Array(NV), OUT = new Float64Array(NV), WAS = new Float64Array(NV); let since = 9;
  const channels = dt => {
    let m = MOVES[T.move]; const ready = !m.legs || !T.walk && !T.step && !(T.rest > 0) && ['L', 'R'].every(s => hypot(T.spot[s][0] - T.nom[s][0], T.spot[s][1] - T.nom[s][1]) < .013);
    if (ready && m.tick) { m.tick(dt); m = MOVES[T.move]; } if (T.move !== 'rope' && T.rope.len > 0) { T.rope.len = max(0, T.rope.len - dt / .2); T.rope.th += T.rope.w * dt * .8; }
    if (T.fresh) { T.fresh = false; const v = T.vel; T.round = null; T.mt = 0; wish(A0, 0); wish(A1, 1 / 120); for (let i = 0; i < NV; i++) { D0[i] = OUT[i] - A0[i]; DV[i] = clamp(v[i] - (ready ? (A1[i] - A0[i]) * 120 : 0), -900, 900); } since = 0; }
    if (ready) T.mt += dt; since += dt; wish(A0, T.mt); WAS.set(OUT); for (let i = 0; i < NV; i++) OUT[i] = A0[i] + (since < FADE[i] ? fade(D0[i], DV[i], FADE[i], since / FADE[i]) : 0); if (dt > 1e-5) for (let i = 0; i < NV; i++) T.vel[i] = (OUT[i] - WAS[i]) / dt; open(OUT, T.now); for (const s of 'LR') { const f = T.now[s]; if (f.ly < 0) f.ly = 0; if (f.heel < 0) f.heel = 0; }
    if (T.now.fly < 0) T.now.fly = 0; sign(dt);
  };
  // ---- one leg: hip and ankle are given, the knee goes where the foot points
  const leg = (s, F) => { const l = L[s], t = B['thigh' + s], k = B['shin' + s], f = B['foot' + s], h = add(C[0], rot(Q[0], sub(P[t], P[0]))); let d = sub(F.a, h), r = len(d); const R_ = l.l1 + l.l2 - 1e-4; if (r > R_) { T.over = max(T.over || 0, r - R_); r = R_; } const u = unit(d), fw = rot(F.q, [sin(l.psi), 0, cos(l.psi)]), y = atan2(fw[0], fw[2]) * .75 + atan2(rot(Q[0], Z)[0], rot(Q[0], Z)[2]) * .25, pole = [sin(y) + l.s * .03, 0, cos(y)], ca = clamp((l.l1 * l.l1 + r * r - l.l2 * l.l2) / (2 * l.l1 * r), -1, 1), side = unit(cross(u, pole)), fr = unit(cross(side, u)), kn = add(add(h, mul(u, l.l1 * ca)), mul(fr, l.l1 * sqrt(1 - ca * ca)));
    const a1 = sub(l.k, l.h), a2 = sub(l.a, l.k), po = [sin(l.psi), 0, cos(l.psi)]; Q[t] = turnTo(a1, po, sub(kn, h), fr); C[t] = h; Q[k] = turnTo(a2, po, sub(F.a, kn), fr); C[k] = kn; Q[f] = F.q; C[f] = add(kn, rot(Q[k], a2)); put(B['toe' + s], qm(F.q, qa(l.side, -F.toe))); (T.knee ||= {})[s] = acos(clamp(dot(unit(sub(kn, h)), unit(sub(F.a, kn))), -1, 1)) / DEG; return h; };
  const reach = (l, flex) => sqrt(l.l1 ** 2 + l.l2 ** 2 + 2 * l.l1 * l.l2 * cos(flex * DEG));
  /** A foot as it is right now: the plan of the walk or its spot, the step it takes on the spot, and what the move wants of it. */
  const footNow = s => {
    const l = L[s], c = T.now[s], w = T.walk, o = T.off[s]; let F;
    if (w) { const k = o.t < o.d ? 1 - E5(0, 1, o.t / o.d) : 0; F = legAt(which(w, s), l, c.heel + o.p * k); if (k > 0) F.a = F.a.map((x, j) => x + fade(o.x[j], o.v[j], o.d, o.t / o.d)); }
    else { const p = spotOf(s), q = T.step?.s === s ? T.step : null; if (q) { const u = clamp(q.t / q.d), e = 1 - E5(.06, 1, u), up = q.h * sin(PI * u ** .85) ** 1.4; F = { ...stand(l, { x: p.x + q.x[0] * e, z: p.z + q.x[1] * e, out: p.out + l.s * q.x[2] * DEG * e }, c.heel + 13 * DEG * sin(PI * clamp(u / .75)) ** 2, up), down: 0 }; } else F = { ...stand(l, p, c.heel), down: 1 }; }
    const lift = c.ly + T.now.fly; if (abs(c.lx) + abs(c.lz) + lift > 0) { F.a = add(F.a, [c.lx, lift, c.lz]); if (lift > .002) F.down = 0; F.toe *= 1 - S(0, .05, lift) * .8; } F.lift = lift; return F;
  };

  // ---- an arm whose fist goes to its place on the floor and stands there. w: 0 as the channels say, 1 on the floor. hf: the hand as the channels want it
  const f_ = s => Q[B['fore' + s]], blend = (a, b, w) => qm(a, part(qm(qi(a), b), w)), front = Object.fromEntries([...'LR'].map(s => { const l = s === 'L' ? 1 : -1, u = unit([-1, -.10, .22]), ax = l > 0 ? u : [u[0], -u[1], -u[2]]; return [s, mul(unit(cross(ax, sub(P[B['hand' + s]], P[B['fore' + s]]))), -1)]; }));
  const grab_ = (s, l, w, hf) => {
    const a = B['arm' + s], f = B['fore' + s], h = B['hand' + s], a1 = sub(P[f], P[a]), a2 = sub(P[h], P[f]), l1 = len(a1), l2 = len(a2), S0 = C[a], tip = add(C[f], rot(Q[f], a2)), to3 = [l * PUSH.hx, FLOOR + PUSH.w, PUSH.hz], g = lerp(tip, to3, E5(0, 1, w)), d = sub(g, S0), r = min(len(d), l1 + l2 - 1e-4), u = unit(d), ca = clamp((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r), -1, 1); if (w > .999) T.short = max(T.short || 0, len(d) - r);
    const e0 = [l * .42, .1, -1], e = unit(sub(e0, mul(u, dot(e0, u)))), kn = add(add(S0, mul(u, l1 * ca)), mul(e, l1 * sqrt(1 - ca * ca))), wq = S(0, .4, w), qA = blend(Q[a], turnTo(a1, front[s], sub(kn, S0), e), wq); put(a, qA); const qF = blend(Q[f], turnTo(a2, front[s], sub(add(S0, mul(u, r)), kn), e), wq); put(f, qF);
    const down = unit(sub(P[B['middle1' + s]], P[h])), hq = blend(hf, turnTo(down, Z, [l * -.08, -.03, 1], [-l, 0, 0]), S(.15, .95, w)), rel = qm(qi(qF), hq), ax = fore[s]; let tw = 2 * atan2(dot(rel, ax), rel[3]); if (tw > PI) tw -= 2 * PI; if (tw < -PI) tw += 2 * PI; put(B['twist1' + s], qm(qF, qa(ax, tw * .5))); put(B['twist2' + s], qm(qF, qa(ax, tw * .92))); put(h, hq);
  };

  /** The hand stays at a place on his hips, chest or head (hold), whatever trunk and arms do: as in the push-up the arm reaches for it. From one such place to the next it goes straight over. */
  const hold_ = (s, l, w) => {
    const a = B['arm' + s], f = B['fore' + s], h = B['hand' + s], a1 = sub(P[f], P[a]), a2 = sub(P[h], P[f]), l1 = len(a1), l2 = len(a2), S0 = C[a], G = T.sign[s], x = E5(0, 1, G.x), spot = o => { const b = B[o.on || 'hips'], { p, q, e } = o; return [add(C[b], rot(Q[b], [p[0] * l, p[1], p[2]])), qm(Q[b], mirq(qv(q), l)), rot(Q[o.on ? B.chest : 0], [e[0] * l, e[1], e[2]])]; }, to = spot(G.hold), fr = x < 1 ? spot(G.was) : to, tip = C[h], g = lerp(tip, lerp(fr[0], to[0], x), w), d = sub(g, S0), r = min(len(d), l1 + l2 - 1e-4), u = unit(d), ca = clamp((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r), -1, 1);
    const was = sub(C[f], lerp(S0, tip, l1 / (l1 + l2))), e0 = lerp(mul(was, 1 / max(.02, len(was))), lerp(fr[2], to[2], x), w), e = unit(sub(e0, mul(u, dot(e0, u)))), kn = add(add(S0, mul(u, l1 * ca)), mul(e, l1 * sqrt(1 - ca * ca))), wq = S(0, .5, w), hf = Q[h];
    const qA = blend(Q[a], turnTo(a1, front[s], sub(kn, S0), e), wq); put(a, qA); const qF = blend(Q[f], turnTo(a2, front[s], sub(add(S0, mul(u, r)), kn), e), wq); put(f, qF);
    const hq = blend(hf, blend(fr[1], to[1], x), w), rel = qm(qi(qF), hq), ax = fore[s]; let tw = 2 * atan2(dot(rel, ax), rel[3]); if (tw > PI) tw -= 2 * PI; if (tw < -PI) tw += 2 * PI; put(B['twist1' + s], qm(qF, qa(ax, tw * .5))); put(B['twist2' + s], qm(qF, qa(ax, tw * .92))); put(h, hq); return hq;
  };
  const PALM = (() => { const d = unit(sub(P[B.middle1L], P[B.handL])), n = unit(cross(meta.axis.middle, d)); return { d, n, a: unit(cross(d, n)) }; })(); // along the left hand, out of its palm, across it
  const fingers = (s, l, m, hq, more) => FING.forEach((n, i) => { const ax = mir(meta.axis[n], l), cu = (m['c' + i] + more(i)) * DEG, r = (k, a) => qa(mir(PALM[k], l), a * DEG); let u = i ? (m['s' + i] ? qm(hq, r('n', m['s' + i])) : hq) : m.to || m.ta || m.tr ? all(hq, r('a', m.to), r('n', m.ta), r('d', m.tr)) : hq; for (let j = 0; j < 3; j++) { u = qm(u, qa(ax, cu * SHARE[i][j])); put(B[n + (j + 1) + s], u); } });
  /** Before the skin is bent: Photohuman's acting has set its 16 joints; they are the wishes for trunk, head, arms and eyes. */
  const place = () => {
    const p = H.pose, a = j => qv([p[j * 3], p[j * 3 + 1], p[j * 3 + 2]]), w = T.walk, t = T.t, li = calm ? 0 : e.acting?.life ?? 1, v = T.now;
    const g = w ? w.g : 0, c1 = cos(PI * g), s1 = sin(PI * g), sp = w ? clamp(sum(w, g, 'on')) : 0, r = w ? clamp(sum(w, g, 'run')) : 0, Dz = w ? way(w, g) : 0, still = 1 - sp, am = mix(.7, 1.3, amt() / 2), R = k => mix(G[k], RUN[k], r) * sp;
    const F = {}; for (const s of 'LR') { const c = v[s]; c.heel *= DEG; F[s] = footNow(s); c.heel /= DEG; }
    // pelvis
    const tilt = still * v.tilt - R('roll') * cos(PI * (g - .12)), yaw = still * v.yaw - R('yaw') * am * s1, q0 = all(qa(Y, yaw * DEG), qa(Z, tilt * DEG), qa(X, (v.pitch + .8 * sp + 3 * r * sp) * DEG)); T.pelvis = [yaw, tilt]; Q[0] = qm(q0, a(0));
    let x = still * v.px - R('sway') * c1 + H.root[0], z = Dz + v.pz * still; x += T.load.x * .055 * still; const plain = at => { C[0] = [at[0], P[0][1], at[1] + H.root[2]]; }; plain([x, z]); let y = 9;
    for (const s of 'LR') { const h = add(C[0], rot(Q[0], sub(P[B['thigh' + s]], P[0]))), d = sub(F[s].a, h), q = reach(L[s], F[s].down ? mix(4, mix(G.flex, 5, r), sp) : 6), m = F[s].a[1] + sqrt(max(.01, q * q - d[0] * d[0] - d[2] * d[2])) - h[1]; y = y > 8 ? m : -Math.log(exp(-m * 260) + exp(-y * 260)) / 260; }
    if (w) { const top = reach(L.L, 4) + L.L.up + FLOOR - P[B.thighL][1] + v.fly + .17 * sin(min(v.L.heel, v.R.heel) * DEG); y = -Math.log(exp(-top * 260) + exp(-y * 260)) / 260; } // getting up on the toes is for the tiptoe move only
    if (sp > 0) { const top = reach(L.L, G.mid) + L.L.up + FLOOR - .004 - P[B.thighL][1], want = mix(top - G.dip * am * (1 - cos(2 * PI * g)) / 2, top - .006 - .032 * am * (1 + cos(2 * PI * (g - .03))), r); y = mix(y, -Math.log(exp(-want * 260) + exp(-y * 260)) / 260, sp); } C[0][1] += y - v.drop + H.root[1] * .5; if (v.lie > 0) C[0][1] = mix(C[0][1], FLOOR + v.ph + H.root[1] * .5, min(1, v.lie)); T.hip = C[0];
    // trunk: the chest turns against the pelvis; what Photohuman's acting wants comes on top
    const cy = (sp ? mix(v.cy, v.cy * .4, sp) : v.cy) + R('chest') * am * s1, cr = v.cr * mix(1, .4, sp) + mix(.9, 1.4, r) * cos(PI * (g - .1)) * sp, cp = v.cp + R('lean'), chest = all(qa(Y, cy * DEG), qa(Z, cr * DEG), qa(X, cp * DEG)), third = part(qm(qi(q0), chest), 1 / 3); let act = a(0);
    put(B.spine1, all(Q[0], third, a(1))); act = qm(act, a(1)); put(B.spine2, all(Q[B.spine1], third, a(2))); act = qm(act, a(2)); put(B.chest, all(Q[B.spine2], third, a(3))); act = qm(act, a(3));
    const off = qm(Q[B.chest], qi(act)), mine = all(qa(Y, v.hy * DEG), qa(Z, v.hr * DEG), qa(X, v.hp * DEG)), aN = qm(act, a(4)), aH = qm(aN, a(5)), bob = qv([mix(.010, .018, r) * cos(2 * PI * (g - .15)) * sp, 0, 0]); put(B.neck, all(part(off, .5), part(mine, .5), aN)); put(B.head, all(mine, bob, aH));
    // eyes: on the same spot as the acting has found, seen from where the head really is
    const J = e.acting?.J; for (const k of [0, 1]) { const b = B[k ? 'eyeR' : 'eyeL'], d = rot(qm(aH, a(6 + k)), Z), far = e.acting?.far || 2.2; let q = a(6 + k); if (J) { const m = J[5], o = P[b], ew = [0, 1, 2].map(i => m[i] * o[0] + m[4 + i] * o[1] + m[8 + i] * o[2] + m[12 + i]), me = add(C[B.head], rot(Q[B.head], sub(o, P[B.head]))), sh = [0, 0, Dz], u = rot(qi(Q[B.head]), unit(sub(add(ew, mul(d, far)), sub(me, sh)))); q = qm(qa(Y, clamp(atan2(u[0], u[2]), -.62, .62)), qa(X, -asin(clamp(u[1], -.42, .42)))); } put(b, qm(Q[B.head], q)); }
    // shoulders, arms, hands
    const cz = rot(Q[B.chest], Z), hang = qa(Y, atan2(cz[0], cz[2])); for (const s of 'LR') {
      const l = s === 'L' ? 1 : -1, o = s === 'L' ? 8 : 12, m = v[s], ph = PI * (g - .10), mine_ = 1 - T.sign[s].k, sw = -l * sin(ph) * R('arm') * am * mine_, late = -l * sin(ph - .38) * mine_, k = s === 'L' ? 0 : 7, d = (f, i, q) => li * drift(t, f, i + k) * q * mix(1, .4, sp), raised = max(0, m.out - 28) * .30 + max(0, m.fwd + sw - 40) * .15;
      put(B['clav' + s], all(Q[B.chest], a(o), mirq(qv([0, 0, (m.up + raised) * DEG + min(0, sw) * .0008]), l)));
      const out = m.out + T.arms.x * (1 - S(20, 45, m.out)), fwd = m.fwd + sw + d(.09, 81, .9), bend = m.bend + mix(G.elbow * max(0, late + .35) / 1.35, RUN.elbow * late, r) * sp * am + d(.11, 83, 1.2), roll = m.roll + d(.07, 85, 1.5);
      const share = part(qm(qi(hang), Q[B.chest]), .3), q = all(hang, share, mirq(all(qa(Z, out * DEG), qa(X, -fwd * DEG), qa(Y, -roll * DEG)), l), a(o + 1)); put(B['arm' + s], q); const el = mirq(qa(unit([-1, -.10, .22]), bend * DEG), l); put(B['fore' + s], all(q, el, a(o + 2)));
      if (m.grip > 1e-3) { grab_(s, l, min(1, m.grip), all(f_(s), qa(fore[s], l * m.pr * DEG))); fingers(s, l, m, Q[B['hand' + s]], () => 0); T.lag[s].b = null; continue; }
      // the hand comes a little later than the arm: it hangs back against the speed of the forearm
      const f = Q[B['fore' + s]], g0 = T.lag[s], tip = add(C[B['fore' + s]], rot(f, sub(P[B['hand' + s]], P[B['fore' + s]]))), loc = sub(tip, [C[B.chest][0], C[B.chest][1], C[B.chest][2]]); if (g0.b && T.dt > 1e-4) { const u = rot(qi(f), mul(sub(loc, g0.b), 1 / T.dt)); spring(g0, clamp(-l * u[0] * 9, -16, 16), 15, .6, T.dt); spring(g0.q ||= { x: 0, v: 0 }, clamp(-u[2] * 7, -12, 12), 15, .6, T.dt); } g0.b = loc;
      const pr = m.pr, wf = m.wf + g0.x, wd = m.wd + (g0.q?.x || 0), tw = l * (pr + d(.08, 87, 2)) * DEG, u = fore[s]; put(B['twist1' + s], qm(f, qa(u, tw * .5))); put(B['twist2' + s], qm(f, qa(u, tw * .92))); const hq = all(f, qa(u, tw), mirq(all(qa(Z, -(wf + 4 * sp * late + d(.1, 89, 1.5)) * DEG), qa(X, (wd - 3 * sp * late) * DEG)), l)); put(B['hand' + s], hq); const hk = T.sign[s].h > 0 ? hold_(s, l, E5(0, 1, T.sign[s].h)) : hq;
      fingers(s, l, m, hk, i => ((i ? 2.2 : 1.2) * li * drift(t, .13 + i * .011, 91 + i * 3 + k) + (i ? .25 : 0) * abs(g0.x)) * (1 - .7 * T.sign[s].k));
    }
    for (const s of 'LR') leg(s, F[s]); T.feet = F; T.D = Dz; if (w) for (const c of C) c[2] -= Dz; // on the spot: the ground runs back under him
  };
  const mirq = (q, l) => l > 0 ? q : [q[0], -q[1], -q[2], q[3]];
  // ---- what the renderer reads
  const sent = t => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 3, gl.RGBA, gl.FLOAT, M); }; // tBonesQ: the bones of the picture before
  H.onstay = () => { sent(tBonesQ); if (e.sway) for (const q of [0, 16]) for (let i = 0; i < 3; i++) e.sway[q + 4 + i] = e.sway[q + i]; };
  H._rig = function () {
    if (!this.again) { this.prevHead.set(this.head); sent(tBonesQ); } place(); for (let k = 0; k < N; k++) { const [x, y, z, w] = Q[k], p = P[k], c = C[k], o = k * 4, r = [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]; for (let i = 0; i < 3; i++) { const q = i * N * 4 + o; M[q] = r[i * 3]; M[q + 1] = r[i * 3 + 1]; M[q + 2] = r[i * 3 + 2]; M[q + 3] = c[i] - r[i * 3] * p[0] - r[i * 3 + 1] * p[1] - r[i * 3 + 2] * p[2]; } }
    W16.forEach((k, j) => { const m = this.J[j]; for (let i = 0; i < 3; i++) for (let q = 0; q < 4; q++) m[q * 4 + i] = M[(i * N + k) * 4 + q]; this.Jflat.set(m, j * 16); }); this.head.set(this.J[5]);
    sent(tBones); floors(); sway(); api.onrig?.();
  };
  // ---- the hair comes a little late: weights on springs that hang on his head; the picture moves the strands by their distance from the root (hair.glsl.js). Two of them, a heavy lock that swings slowly and far and a light one that trembles after: every lock is somewhere between
  const LOCKS = [{ hz: 2.15, z: .24, far: .024, turn: .17 }, { hz: 3.7, z: .20, far: .016, turn: .12 }];
  const sway = () => {
    const h = B.head, c = add(C[h], rot(Q[h], [0, .11, -.02])), dt = T.dt, O = () => [0, 0, 0], s = T.hair ||= { c, q: Q[h], L: LOCKS.map(() => ({ x: O(), v: O(), a: O(), w: O(), o: O(), t: O() })) }; if (dt < 1e-4) return; const vc = mul(sub(c, s.c), 1 / dt), wc = mul(vq(qm(Q[h], qi(s.q))), 1 / dt), n = ceil(dt / .012), d = dt / n; s.c = c; s.q = Q[h];
    if (!s.vc) { s.vc = vc; s.wc = wc; } const jump = len(sub(vc, s.vc)) > 6, soft = (v, g, m) => { const l = len(v) * g; return mul(v, l < 1e-9 ? 0 : g * m / (m + l)); }, out = [];
    s.L.forEach((l, j) => { const { hz, z, far, turn } = LOCKS[j], W = 2 * PI * hz; for (let i = 0; i < n; i++) { const t = (i + 1) / n, V = lerp(s.vc, vc, t), U = lerp(s.wc, wc, t), P_ = i ? lerp(s.vc, vc, i / n) : s.vc, R_ = i ? lerp(s.wc, wc, i / n) : s.wc; for (let k = 0; k < 3; k++) { l.v[k] += -(V[k] - P_[k]) - (W * W * l.x[k] + 2 * z * W * l.v[k]) * d; l.x[k] += l.v[k] * d; l.w[k] += -(U[k] - R_[k]) - (W * W * l.a[k] + 2 * z * W * l.w[k]) * d; l.a[k] += l.w[k] * d; } }
      if (jump) for (const k of ['x', 'v', 'a', 'w']) l[k] = O(); const o = calm ? O() : soft(l.x, .62, far), a = calm ? O() : soft(l.a, .62, turn), was = H.again ? l.was || o : l.o; l.was = was; l.o = o; out.push([...o, 1, ...was, 0, ...a, 0]); });
    s.vc = vc; s.wc = wc; e.sway = [...out[0], ...c, 0, ...out[1]];
  };
  H.bones = () => ({ tBones, uBreath: [T.breath, 0] });
  // ---- the floor: contact and shade follow the feet and legs
  const spot = target(gl, 208, 160, ['R8'], { filter: 'linear' }), pSpot = new Program(gl, 'under the feet', FULL_VS, FLOORS), SX = .333, SZ = .512; e._soles = () => {}; e.soleTex = spot.tex[0];
  const floors = () => { const G = e.ground ||= {}, box = [], a = [], b = [], c = []; [...'LR'].forEach((s, i) => { const l = L[s], F = B['foot' + s], t = B['toe' + s], go = (k, v) => { const p = add(C[k], rot(Q[k], sub(add(l.a, v), P[k]))); return [p[0], p[2], p[1] - FLOOR]; }, h = go(F, mul(l.heel, .72)), m = go(F, l.under), z = go(t, [mix(l.ball[0], l.tip[0], .72), l.tip[1], mix(l.ball[2], l.tip[2], .72)]); h[2] = max(0, h[2] - .28 * (l.a[1] - FLOOR)); a.push(...h); b.push(...m); c.push(...z); box.push((h[0] + z[0]) / 2 - SX / 2, (h[1] + z[1]) / 2 - SZ / 2, 1 / SX, 1 / SZ); if (G.body) G.body[i] = [add(C[F], [0, .05, 0]), .075, G.body[i][2]]; }); G.sole = [box.slice(0, 4), box.slice(4)]; const lie = T.now.lie; e.floorArms = lie > 1e-3 ? [...[...'LR'].flatMap(s => { const h = C[B['hand' + s]], a = C[B['arm' + s]], f = add(h, mul(sub(h, C[B['fore' + s]]), .22)); return [...a, .055, f[0], max(FLOOR, f[1]), f[2], exp(-max(0, f[1] - FLOOR - .03) / .03) * lie]; }), lie, 0, 0, 0] : null; fullscreen(gl, pSpot, spot, { uBox: box, uA: a, uB: b, uC: c }); };
  // ---- lids close in a tenth of a second or a little more, and open about twice as slowly
  const acting = e.acting; if (acting) { const b = acting.blinker, a = .108, h = .035, o = .25; Object.defineProperty(b, 'dur', { get() { return .42 * this.slow; }, configurable: true }); b.shape = function (t) { const s = this.slow; if (t <= 0) return 0; if (t < a * s) { const x = t / a / s; return x * x * (3 - 2 * x); } t -= a * s; if (t < h * s) return 1; t -= h * s; const x = t / o / s; return x > 1.6 ? 0 : exp(-3.2 * x * x) * (1 - S(1.1, 1.6, x)); };
    b.go = function (amp = 1, slow = 1) { if (this.t < this.dur * .5) return; const v = clamp(this.v[0] / amp); this.t = a * slow * (.5 - sin(asin(1 - 2 * v) / 3)); this.since = 0; this.next = max(this.next, rand(1.6, 4.5)); this.amp = amp; this.slow = slow; this.skew = gauss() * .004; this.bias = rand(-.05, .05); }; }
  const own = new I.Breath();
  const api = {
    T, B, P, Q, C, M, tBones, tBonesQ, meta, skin: { idx, wgt }, BONES, POSES, GAIT, MOVES, FLOOR, get moving() { return T.move !== 'stand' || !!T.walk || !!T.step || since < 1 || T.sign.t < 1.6 || !!SIGNS[T.sign.name]?.goes; },
    /** Runs once per picture after Photohuman's acting (engine.render does it). */
    step(dt) {
      T.dt = dt; T.t += dt; T.breath = (acting && !calm ? acting.breath.s.x : own.update(dt, 1 + T.effort)) - .3; if (calm) H.root[1] = .0006 * T.breath;
      spring(T.amt, T.more, 7, 1, dt); spring(T.arms, T.open, 3, 1, dt); T.effort +=  ((T.move === 'run' ? 1 : ({ jump: .6, rope: .8, pushup: .9 })[T.move] || 0) - T.effort) * (1 - exp(-dt / 6));
      const w = T.walk; for (const s of 'LR') T.off[s].t += dt; if (w) {
        const r = clamp(sum(w, w.g, 'run')), cad = paceOf(r) * mix(.62, 1, S(0, 1.4, w.g - w.g0)) * (w.last == null ? 1 : mix(1, .72, S(0, 1.4, w.g - (w.stop - 1.2)))) * (1 + .022 * drift(T.t, .23, 41)); w.g += dt * cad; for (const k of [...w.plants.keys()]) if (k < w.g - 4) w.plants.delete(k); for (const k of [...w.jit.keys()]) if (k < w.g - 4) w.jit.delete(k);
        const A = ca(clamp(sum(w, w.g, 'run'))); for (let i = floor(w.g + A); i > w.g - 2 && i >= w.lead; i--) if (!w.plants.has(i)) w.plants.set(i, plant(i)); // from its landing on a foot stays where it is
        if (w.last != null && w.g > w.stop + .02 && w.g > w.last + .62) { const D = way(w, 1e3); for (const i of [w.last, w.last + 1]) { const p = plant(i), s = odd(i) ? 'L' : 'R'; T.spot[s] = [p.x, p.z - D, L[s].s * p.out / DEG]; } T.walk = null; T.rest = .05; }
      }
      legs(dt); channels(dt); shuffle(dt); const q = T.step; spring(T.load, q ? (q.t < q.d * .72 ? (q.s === 'L' ? -1 : 1) : 0) : 0, 11, 1, dt);
      if (T.move === 'stand' && !w && !calm && (T.next -= dt) < 0) { T.goal = -T.goal || 1; T.next = rand(18, 40); } spring(T.lean, T.goal, 2.6, 1, dt); // his weight goes over to the other leg
    },
    /** stand, walk, run, wave, jump, rope, pushup, lunge, oneleg, tiptoe, bend, curl, curl2. Starts at once from wherever he is. */
    move(name) { if (!MOVES[name]) throw Error('move.js: no move ' + name); if (T.move === 'pushup' && T.push && T.push.s > .02) { T.after = name === 'pushup' ? null : name; return; } /* he gets up first */ if (T.move === name) return; T.push = T.after = null; T.move = name; T.nom = MOVES[name].feet; T.fresh = true; T.wait = .16; if (!T.walk) for (const s of 'LR') if (T.now[s].ly < .004) { const c = T.now[s], p = T.spot[s], o = NV - TWO.length * (s === 'L' ? 2 : 1); p[0] += c.lx; p[1] += c.lz; for (const k of ['lx', 'lz']) OUT[o + TWO.indexOf(k)] = T.vel[o + TWO.indexOf(k)] = c[k] = 0; } /* a foot that stands somewhere else stays there until it is fetched */ },
    /** A hand sign: peace, thumb, ok, point, rock, shaka, fist, come; anything else gives him his hands back. Goes with the moves in `free`, the others need his arms. */
    sign(name) { const n = SIGNS[name] ? name : null; if (n === T.sign.name) return; T.sign.name = n; T.sign.t = 0; }, free: m => FREE.has(m) && (m === 'stand' || !SIGNS[T.sign.name]?.stays), SIGNS,
    /** Less / More: 0 to 2, 1 is normal. */
    amount(x) { T.more = clamp(x, 0, 2); },
    /** For what he wears: how many degrees further both arms hang away from the body, standing and walking (full pockets at the hips: 4). 0 is his own pose. */
    arms(degrees = 0) { T.open = degrees; },
    /** x to his left, y up, radians as seen from his chest; without numbers he looks at the viewer again. Beyond 60 degrees he gives up and looks ahead. */
    look(x, y) { T.look = x == null ? null : [x, y]; },
    /** A Walker (v6/walk.js) of a piece he wears moves with him from now on: his own bones take the place of the ones it would work out. After engine.render(dt): walker.ride(true, up); cloth.step(dt); cloth.skin().
     *  up: how high the piece's lowest hem is above the floor (Body.up), z, z0: where he stands in the piece's own space (Body.FITS[w].z, person.json z0). Lengths there are those of a man of 1.80 m. */
    walker(w, { up, z = 0, z0 = 0 }) {
      const K = meta.scale, to = (p, o) => { o[0] = p[0] / K; o[1] = (p[1] - FLOOR) / K - up; o[2] = p[2] / K + z - z0; }, n12 = 12; if (!w.top) for (const A of [w.W, w.cw]) for (let i = 0; i < A.length; i += n12) { let v = 1; for (let k = 0; k < n12; k++) v -= A[i + k]; A[i] += v; } // what would stay where the piece is goes with the hips
      if (!w.top) { w.li = []; for (let i = 0; i < w.W.length / n12; i++) w.li.push(i); }
      w.bones = function (pose) { for (let k = 0; k < n12; k++) { const R = this.R[k]; if (!pose) { R.fill(0); R[0] = R[4] = R[8] = 1; this.O[k].fill(0); this.C[k].fill(0); continue; } to(P[k], this.O[k]); to(C[k], this.C[k]); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i * 3 + j] = M[(i * N + k) * 4 + j]; } }; return w;
    },
  };
  if (acting) { const was = acting.update, eye = mul(add(P[B.eyeL], P[B.eyeR]), .5); acting.update = function (en, dt) { if (!T.look) return was.call(this, en, dt); const c = en.eyePos, [x, y] = T.look; en.eyePos = add(eye, [2.2 * sin(x) * cos(y), 2.2 * sin(y), 2.2 * cos(x) * cos(y)]); was.call(this, en, dt); en.eyePos = c; }; /* to him the place he is told to look at is where the viewer stands: eyes first, then the head */ if (calm) e.params.acting.alive = false; }
  e.addModule({ update: (_, dt) => api.step(dt) }); e.reset = true; return api;
}
