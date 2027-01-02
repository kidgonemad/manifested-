// The camera: flights between fixed views, turning by drag, coming closer by wheel or pinch. Nothing jumps: a flight takes over place and speed of whatever was going on before.
const { PI, sin, cos, tan, min, max, exp, log, abs, hypot } = Math, DEG = PI / 180, clamp = (x, a, b) => min(b, max(a, x)), S = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const FOV = 20, N = ['yaw', 'pitch', 'far', 'x', 'y', 'z'], FLIGHT = .9;
/** top: what the upper edge of the picture shows (metres above the floor he stands on), h, w: at least this much of him fits (foot: above the controls). follow: share of his head's way the camera goes along with */
export const VIEWS = {
  full: { label: 'Full', top: 2.06, h: 2.13, foot: true, w: 1.06, pitch: 3, yaw: 0, follow: 0 },
  upper: { label: 'Upper body', top: 2.05, h: 1.26, w: .78, pitch: 2, yaw: 0, follow: .7 },
  face: { label: 'Face', top: 1.98, h: .56, w: .40, pitch: 1, yaw: 0, follow: 1 },
  hood: { label: 'Hood', top: 1.90, h: .74, w: .60, pitch: 13, yaw: 152, follow: .9 },
  waist: { label: 'Waist', top: 1.26, h: .62, w: .58, pitch: 2, yaw: 0, follow: .5 },
  pouches: { label: 'Pouches', top: 1.17, h: .78, w: .62, pitch: 5, yaw: 42, follow: .4 },
  feet: { label: 'Feet', top: .66, h: .86, w: .72, pitch: 9, yaw: 28, follow: 0 },
  front: { label: 'Front', yaw: 0 }, side: { label: 'Side', yaw: 90 }, back: { label: 'Back', yaw: 180 },
  high: { label: 'High', top: 1.98, h: 2.02, foot: true, w: 1.1, pitch: 38, yaw: 24, follow: 0 },
  low: { label: 'Low', top: 2.14, h: 2.16, foot: true, w: 1.1, pitch: -6.5, yaw: -18, follow: 0 },
};
/** The whole of him needs another picture while he does this: more air above, or him from the side near the floor (mid: this height comes to the middle of what the controls leave free). */
export const ROOM = { jump: { top: 2.30, h: 2.37 }, rope: { top: 2.24, h: 2.31, w: 1.25 }, wave: { top: 2.12, h: 2.19, w: 1.2, upper: { w: .97, x: -.11 } }, bend: { top: 2.16, h: 2.23, w: 1.35 }, lunge: { yaw: 38, w: 1.3 }, pushup: { yaw: 58, pitch: 6, mid: .42, h: 1.15, w: 2.0 } };
const fade = (x0, v0, d, u) => { if (u >= 1) return 0; const c = u * u * u; return x0 * (1 - c * (10 - 15 * u + 6 * u * u)) + v0 * d * (u - 6 * c + 8 * c * u - 3 * c * u * u); };
export class Camera {
  constructor(aspect, dock = .15) { this.aspect = aspect; this.dock = dock; /* share of the picture under the controls */ this.view = 'full'; this.follow = 0; this.goal = this.place('full'); this.now = { ...this.goal }; this.vel = Object.fromEntries(N.map(n => [n, 0])); this.off = null; this.spin = { yaw: 0, pitch: 0, far: 0 }; this.held = false; this.head = [0, 0, 0]; }
  place(name) { const v = name === 'full' && this.room ? { ...VIEWS.full, ...this.room } : { ...VIEWS[name], ...this.room?.[name] }, h = max(v.foot ? v.h / (1 - this.dock) : v.h, v.w / this.aspect); return { yaw: v.yaw, pitch: v.pitch, far: log(h / 2 / tan(FOV / 2 * DEG)), x: v.x || 0, y: v.mid != null ? v.mid - this.dock * h / 2 : v.top - h / 2, z: 0 }; }
  /** He does something else now. If he is seen as a whole and nobody has turned the picture, it makes room for that; from closer up only where the move says so (upper: his waving hand stays in the picture). */
  scene(move, now) { const was = this.room; this.room = ROOM[move] || null; if (was !== this.room && !this.mine && (this.view === 'full' || was?.[this.view] || this.room?.[this.view])) this.go(this.view, now); }
  /** Flies to a view. Front, side and back only turn. */
  go(name, now = false) {
    const v = VIEWS[name], from = this.now, turn = v.h == null, g = turn ? { ...this.goal, yaw: v.yaw, pitch: clamp(this.goal.pitch, -4, 14) } : this.place(name); if (!turn) { this.view = name; this.follow = v.follow; } this.side = turn ? name : null; this.mine = turn; g.yaw += Math.round((from.yaw - g.yaw) / 360) * 360; this.spin = { yaw: 0, pitch: 0, far: 0 }; this.goal = g;
    this.off = now ? null : { t: 0, x: Object.fromEntries(N.map(n => [n, from[n] - g[n]])), v: { ...this.vel } }; if (now) this.now = { ...g };
  }
  resize(aspect, dock) { if (abs(aspect - this.aspect) < 1e-3 && abs(dock - this.dock) < .004) return; const was = this.place(this.view), k = this.goal; this.aspect = aspect; this.dock = dock; const g = this.place(this.view); for (const n of ['far', 'y']) { k[n] += g[n] - was[n]; this.now[n] += g[n] - was[n]; } }
  /** The hand takes over. */
  hold() { this.mine = true; this.off = null; this.goal = { ...this.now }; this.spin = { yaw: 0, pitch: 0, far: 0 }; this.side = null; }
  turn(yaw, pitch) { this.mine = true; this.goal.yaw += yaw; this.goal.pitch = clamp(this.goal.pitch + pitch, -9, 62); }
  /** k > 1: further away. x, y: where the pointer is, -1 to 1. Coming closer goes there, going back leads to the whole of him. */
  zoom(k, x = 0, y = 0) {
    if (this.off) this.hold(); this.mine = true; const g = this.goal, d = exp(g.far), all = this.place('full'), n = clamp(d * k, .75, exp(all.far) * 1.25), r = n / d, hh = d * tan(FOV / 2 * DEG); g.far = log(n);
    if (r < 1) { const s = g.yaw * DEG, a = x * hh * this.aspect * (1 - r); g.x = clamp(g.x + cos(s) * a, -.45, .45); g.z = clamp(g.z - sin(s) * a, -.45, .45); g.y = clamp(g.y + y * hh * (1 - r), .08, 1.8); } else if (r > 1) { const left = clamp((exp(all.far) - n) / max(1e-3, exp(all.far) - d), 0, 1); for (const k of ['x', 'y', 'z']) g[k] = all[k] + (g[k] - all[k]) * left; }
    this.follow = clamp(1 - (n - 1.4) / 3, 0, 1);
  }
  /** head: how far his head is from where it is when he stands. Gives true while the picture still changes. */
  step(dt, head) {
    const g = this.goal, p = this.now, was = { ...p }, f = this.follow; if (this.off) { const o = this.off; o.t += dt; const u = o.t / FLIGHT; for (const n of N) p[n] = g[n] + fade(o.x[n], o.v[n], FLIGHT, u); if (u >= 1) this.off = null; }
    else { if (!this.held) { const k = exp(-dt * 3.4); for (const n of ['yaw', 'pitch']) { g[n] += this.spin[n] * (1 - k) / 3.4; this.spin[n] *= k; } g.pitch = clamp(g.pitch, -9, 62); } const k = 1 - exp(-dt * 15); for (const n of N) p[n] += (g[n] - p[n]) * k; }
    if (dt > 1e-4) for (const n of N) this.vel[n] = (p[n] - was[n]) / dt; const k = 1 - exp(-dt * 7); let far = 0; if (head) for (const i of [0, 1, 2]) { const d = (head[i] * f * (i === 1 ? .7 : 1) - this.head[i]) * k; this.head[i] += d; far = max(far, abs(d)); }
    return !!this.off || this.held || far > 2e-5 || N.some(n => abs(p[n] - was[n]) > 2e-5);
  }
  /** For the engine. The eye never goes under the floor. */
  put(c, floor) { const p = this.now, d = exp(p.far), y = p.y + this.head[1] + floor, low = Math.asin(clamp((floor + .06 - y) / d, -1, 1)) / DEG; c.target = [p.x + this.head[0], y, p.z + this.head[2]]; c.yaw = p.yaw; c.pitch = max(p.pitch, low); c.dist = d; c.fov = this.aspect < 1 ? 2 * Math.atan(tan(FOV / 2 * DEG) / min(1.45, 1 / this.aspect)) / DEG : FOV; /* the engine opens the angle for tall pictures, the views know the shape already */ return c; }
}
