// Fabo dances. Faballerina: a pirouette, two slaps on the tips of the toes, a grand jeté, a curtsy.
// Vodka express: the same dancer after half a bottle, at full speed. The rules live in sim.js and roster.js.
import * as THREE from '../../vendor/three.js';
import { L } from './fighter.js';
import { G, P, pOff } from '../sim.js';
const PI = Math.PI, sin = Math.sin, cos = Math.cos, R = Math.random, V = () => new THREE.Vector3(), A = V(), B = V(), Q = new THREE.Quaternion();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - (1 - clamp(x)) ** 3, snap = (x) => clamp(x) ** 2.4, bump = (x) => sin(clamp(x) * PI), pick = (a) => a[R() * a.length | 0];
const PINK = ['#ffd3e4', '#ff9ec4', '#ffffff', '#ff7fb2'];
/** nobody dances with an angry face */
export const smile = (m, t, flash) => (m.mega && flash > 27 && flash < 40 ? 'sleepy' : m.multi && t >= m.su && (t - m.su) % m.gap < 2 && t < m.su + m.ac ? 'shout' : 'happy');
export const dances = (m) => !!m && (m.anim === 'tiptoe' || m.anim === 'megaZip');

// ---- poses. They are written for somebody who looks to the right: r is the arm the camera sees. mirror() makes the other side
const FLAT = { px: 0, pz: 0, pp: 0, pyw: 0, pr: 0, cp: 0, cy: 0, cr: 0, hp: 0, hy: 0, hr: 0, le: .8, re: .8, lr: .5, rr: .5, lb: .5, rb: .5, gl: -.02, gr: -.02, lq: 0, rq: 0, puff: 0 };
/** on the tips of the toes, feet together */
const TOES = { ...FLAT, py: .085, lfx: .045, lfy: .20, lfz: .05, lfp: 1.25, lfw: .5, rfx: -.045, rfy: .20, rfz: -.05, rfp: 1.25, rfw: -.5 };
/** both arms make a round frame above the head */
const CROWN = { ...TOES, cp: -.07, hp: -.08, hy: -.28, hr: -.10, lx: .19, ly: 1.90, lz: .12, rx: -.19, ry: 1.90, rz: .12 };
const PLIE = { ...FLAT, py: -.24, cp: .04, hp: .12, hy: -.2, lx: .20, ly: 1.00, lz: .30, rx: -.20, ry: 1.00, rz: .30, lfx: .13, lfy: .095, lfz: .02, lfp: 0, lfw: 1.0, rfx: -.13, rfy: .095, rfz: -.02, rfp: 0, rfw: -1.0 };
/** one leg is the axis, the other foot rests at its knee */
const PASSE = { ...CROWN, rfx: -.10, rfy: .56, rfz: .09, rfp: 1.35, rfw: -1.15, lfx: .0, lfz: .0 };
/** a slap with a wrist that has no bones in it */
const SLAP_R = { ...TOES, py: .07, pz: .06, cp: .06, cy: .42, cr: .10, hp: .04, hy: -.30, hr: -.22, rx: -.05, ry: 1.52, rz: .78, re: .1, rr: 1.1, rb: 1.05, lx: .24, ly: 1.90, lz: -.10, lb: .8, lfz: .10, rfx: -.05, rfy: .42, rfz: -.46, rfp: 1.6 };
const SLAP_L = { ...TOES, py: .07, pz: .06, cp: .06, cy: -.42, cr: -.10, hp: .04, hy: .10, hr: .22, lx: .05, ly: 1.52, lz: .78, le: .1, lr: 1.1, lb: 1.05, rx: -.30, ry: 1.86, rz: -.12, rb: .8, rfz: .10, lfx: .05, lfy: .42, lfz: -.46, lfp: 1.6 };
/** the grand jeté: a split in the air, one hand first */
const JETE = { ...FLAT, py: .05, pp: -.04, cp: -.16, cy: .30, hp: -.10, hy: -.25, hr: -.08, rx: -.08, ry: 1.56, rz: .76, re: .2, rr: 1.1, rb: 1.0, lx: .34, ly: 1.62, lz: -.56, le: .2, lr: 1.0, lb: .7, lfx: .07, lfy: .74, lfz: .74, lfp: 1.1, lfw: 0, rfx: -.09, rfy: .80, rfz: -.80, rfp: 2.3, rfw: 0 };
/** a curtsy: the hem in two fingers, one foot behind the other */
const CURTSY = { ...FLAT, pyw: -.55, py: -.24, pz: -.02, cp: .20, hp: .20, hy: -.20, hr: -.24, lx: .46, ly: .87, lz: .24, rx: -.46, ry: .87, rz: -.22, le: .7, re: .7, lr: .2, rr: .2, lb: .8, rb: .8, gl: .35, gr: .35, lfx: .02, lfy: .09, lfz: .14, lfp: 0, lfw: .25, rfx: .10, rfy: .19, rfz: -.24, rfp: 1.0, rfw: -.8 };
/** the bottle travels above it all, and never spills */
const TRAY = { lx: .30, ly: 1.92, lz: -.20, le: .7, lr: .2, lb: -.3, gl: .75 };
const WIND = { rx: -.44, ry: 1.52, rz: .22, re: .1, rr: 1.1, rb: 1.25 }, FORE = { rx: .02, ry: 1.52, rz: .78, re: .1, rr: 1.1, rb: .9 }, BACK = { rx: -.16, ry: 1.56, rz: .76, re: .4, rr: 1.5, rb: -.2 }, CROSS = { rx: .16, ry: 1.46, rz: .36, re: .5, rr: 1.4, rb: 1.2 };
const BELLY = { ...FLAT, puff: .24, pz: .30, pp: -.24, py: -.06, cp: -.34, hp: .22, hy: -.25, hr: -.1, rx: -.44, ry: 1.72, rz: -.10, rb: 1.1, rr: 1, ...TRAY, lx: .44, ly: 1.80, lz: -.08, lfx: .20, lfy: .16, lfz: .28, lfp: .9, rfx: -.20, rfy: .20, rfz: -.14, rfp: 1.2 };
/** the hand comes from the cheek and throws back hair that has not been this long since school */
const HAIR0 = { ...FLAT, py: -.02, pr: .10, cr: -.08, hp: .16, hy: .20, hr: .20, rx: -.14, ry: 1.64, rz: .20, re: .9, rr: .4, rb: .3, lx: .30, ly: 1.20, lz: .22, gl: .75, lb: 0, lfx: .08, lfy: .09, lfz: .10, lfp: 0, rfx: -.10, rfy: .15, rfz: .02, rfp: .7, rfw: -.4 };
const HAIR1 = { ...HAIR0, pr: -.12, cr: .10, cp: -.12, hp: -.30, hy: -.55, hr: -.22, rx: -.46, ry: 1.78, rz: -.16, re: .8, rr: 1.0, rb: 1.1 };
const SIP = { ...FLAT, py: 0, cp: -.24, hp: -.36, lx: .03, ly: 1.66, lz: .20, le: 1.0, lr: -.3, gl: .8, lb: 0, rx: -.42, ry: 1.36, rz: .10, rr: 1.2, rb: 1.2, lfx: .10, lfy: .09, lfz: .12, lfp: 0, rfx: -.10, rfy: .15, rfz: -.10, rfp: .7 };

const NEG = new Set(['px', 'pyw', 'pr', 'cy', 'cr', 'hy', 'hr', 'lx', 'rx', 'lfx', 'rfx', 'lfw', 'rfw']);
function other(n) { return /^[lr](?:[xyzerbq]|f[xyzpw])$/.test(n) ? (n[0] === 'l' ? 'r' : 'l') + n.slice(1) : n === 'gl' ? 'gr' : n === 'gr' ? 'gl' : n; }
/** pull p towards q by k; face -1 turns left and right around */
function lay(p, q, k, face) { if (k <= 0) return; for (const n in q) { const f = face < 0, i = L[f ? other(n) : n], v = f && NEG.has(n) ? -q[n] : q[n]; p[i] += (v - p[i]) * k; } }
/** walk through keys [frame, pose, curve]: every pose is reached at its frame. null is the fighting stance */
function keys(p, base, ks, t, face) {
  let n = 0; while (n < ks.length - 1 && t >= ks[n + 1][0]) n++; const a = ks[n], b = ks[n + 1]; p.set(base); if (a[1]) lay(p, a[1], 1, face); if (!b) return; const k = (b[2] || ease)((t - a[0]) / (b[0] - a[0])); if (b[1]) lay(p, b[1], k, face); else for (let i = 0; i < p.length; i++) p[i] += (base[i] - p[i]) * k;
}
/** very small, very quick steps on the tips of the toes; hips, shoulders and wrists all have their own opinion */
export function mince(p, ph, k, face = 1) {
  const s = sin(ph), c = cos(ph), h = sin(ph * .5), flop = sin(ph - 1);
  lay(p, { ...TOES, py: .06 + .025 * Math.abs(c), px: .07 * h, pyw: .22 * s, pr: .24 * h, pp: .05, cp: -.05, cy: -.26 * s, cr: -.15 * h, hp: -.08, hy: -.18, hr: .14 * h, lx: .42, ly: 1.44 + .05 * c, lz: .16 - .05 * s, le: -.1, lr: 1.25, lb: .95 + .5 * flop, rx: -.42, ry: 1.44 - .05 * c, rz: .16 + .05 * s, re: -.1, rr: 1.25, rb: .95 - .5 * flop, lfx: .04, lfy: .19 + .36 * Math.max(0, c), lfz: .15 * s - .20 * Math.max(0, c), lfp: 1.15 + .85 * Math.max(0, c), rfx: -.04, rfy: .19 + .36 * Math.max(0, -c), rfz: -.15 * s - .20 * Math.max(0, -c), rfp: 1.15 + .85 * Math.max(0, -c), lfw: .3, rfw: -.3 }, k, face);
}
/** both moves; false when it is something else */
export function ballet(p, base, c, t) {
  const m = c.m; if (!dances(m)) return false; const f = c.face < 0 ? -1 : 1, { su, ac, rc, gap } = m, en = su + ac, end = en + rc;
  if (m.anim === 'tiptoe') {
    const h2 = su + gap, h3 = su + gap * 2, a = su * .30; keys(p, base, [[0, null], [a, PLIE], [su * .62, PASSE, out], [su - 3, PASSE], [su, SLAP_R, snap], [su + 2, SLAP_R], [h2, SLAP_L, snap], [h2 + 1, SLAP_L], [h3 - 1, JETE, out], [en - 2, JETE], [en + 2, PLIE], [en + 6, CURTSY], [end - 5, CURTSY], [end, null]], t, f);
    if (t > a && t < su) p[L.spin] = -f * PI * 2 * ease((t - a) / (su - 1 - a)); const j = clamp((t - h2 - 1) / (en + 1 - h2)); if (j > 0 && j < 1) p[L.by] = .27 * (4 * j * (1 - j)) ** .75;
    if (t > en + 6 && t < end - 5) p[L.py] += .02 * sin((t - en) * .5); return true;
  }
  const last = m.multi - 1, hb = su + last * gap;
  if (t < hb - 3) {
    const run = p.slice(); run.set(base); mince(run, t * .78, 1, f); lay(run, TRAY, 1, f); p.set(run); if (t < su) { const q = ease(t / su); for (let i = 0; i < p.length; i++) p[i] = base[i] + (run[i] - base[i]) * q; lay(p, WIND, q, f); return true; }
    const n = Math.floor((t - su) / gap), q = ((t - su) % gap) / gap, fore = n % 2 === 0, hit = fore ? FORE : BACK, ready = fore ? CROSS : WIND, turn = n === 2 || n === 5; // forehand, backhand, and twice all the way around
    lay(p, hit, 1, f); lay(p, turn ? { rx: -.14, ry: 1.96, rz: .10, re: .8, rr: .5, rb: .5 } : ready, turn ? bump(q * 1.1) : ease((q - .2) / .55), f); if (q > .75) { const nx = fore ? BACK : FORE; lay(p, nx, snap((q - .75) * 4), f); }
    const w = fore ? 1 : -1; lay(p, { cy: .30 * w, hr: -.20 * w }, (1 - q) * .8, f); if (turn) p[L.spin] = -f * PI * 2 * ease(q); return true;
  }
  p.set(base); const run = p.slice(); mince(run, t * .78, 1, f); lay(run, TRAY, 1, f); lay(run, FORE, 1, f);
  if (t < hb) { p.set(run); lay(p, { ...BELLY, puff: -.03, pz: -.10, pp: .10, cp: .10 }, ease((t - hb + 3) / 3), f); return true; }
  keys(p, base, [[hb, BELLY], [en, BELLY], [en + 7, HAIR0], [en + 13, HAIR1, out], [end - 8, HAIR1], [end, null]], t, f); p[L.puff] += .06 * Math.exp(-(t - hb) * .12) * sin((t - hb) * .9) * (t < en + 10 ? 1 : 0); return true;
}
/** the show before the express: a ladylike sip, the hair, and up on the toes. u: 0 to 44 */
export function overture(p, base, c, u) { const f = c.face < 0 ? -1 : 1; keys(p, base, [[0, null], [6, SIP], [17, SIP], [22, HAIR0], [28, HAIR1, out], [32, HAIR1], [38, { ...CROWN, ...TRAY }], [44, { ...CROWN, ...TRAY }]], u, f); if (u > 6 && u < 17) p[f < 0 ? L.lb : L.rb] += .2 * sin(u * .9); return true; }

// ---- the tutu
export const BALLET = ['tutu'];
export function balletGear(fx, mk, two, M, { sphG }) {
  // three layers of tulle. The light is painted in: bright on the crests, deep in the folds, a dark hem as in the drawings
  const N = 96, flat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide }), v = [], c = [], C = (h) => new THREE.Color(h), HEM = C('#8c2f5e');
  const layer = (r1, y0, y1, amp, k, ph, hi, lo) => { const S = [0, .35, .7, .965, .966, 1], at = (i, j) => { const a = i / N * PI * 2, q = S[j], r = .12 + (r1 - .12) * q, w = Math.sin(a * k + ph); return { p: [Math.sin(a) * r, y0 + (y1 - y0) * q * q + amp * q * q * w, Math.cos(a) * r * .97], c: j > 3 ? HEM : lo.clone().lerp(hi, clamp(.25 + .35 * q + .5 * w * q)) }; };
    for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) { if (j === 3) continue; const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); for (const n of [a, d, b, b, d, e]) { v.push(...n.p); c.push(n.c.r, n.c.g, n.c.b); } } };
  layer(.50, .030, .035, .022, 12, 0, C('#ffe3ee'), C('#ff9cc4')); layer(.475, .010, -.020, .022, 11, 1, C('#ffc3da'), C('#ee75a8')); layer(.44, -.010, -.075, .020, 10, 2, C('#ffd9e8'), C('#e0649a'));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  fx.held.tutu = two((B2) => B2.add(sphG, '#ffffff', M(0, 0, 0, 0, .01, .01, .01))); for (const o of fx.held.tutu) { o.geometry = g; o.material = flat; }
}
/** once per frame and fighter: the tutu, the bottle and the glitter */
export function balletProps(st, s, i, f, m, t, face, x, dt) {
  const fx = st.fx, H = fx.held, T = fx.T, q = H.tutu[i], w = st.tut || (st.tut = [{}, {}]), z = w[i]; q.visible = false; if (!dances(m)) { z.on = 0; return; }
  const mega = m.anim === 'megaZip', still = mega && t === 0 && s[G.FLASH] > 0, u = 44 - s[G.FLASH], { su, ac, rc, gap } = m, en = su + ac, end = en + rc, hand = face < 0 ? 'handR' : 'handL', near = face < 0 ? 'handL' : 'handR';
  // it unfolds with a spring, and it swings after every step
  const want = still ? u > 30 : t < end - 4; if (!z.on && want) { z.on = 1; z.k = .05; z.v = 0; z.f = 1; z.fv = 0; z.y = null; f.bonePos('hips', A); if (dt > 0) fx.burst(16, () => { const a = R() * 6.28; return { x: A.x + Math.cos(a) * .3, y: A.y + (R() - .5) * .2, z: A.z + Math.sin(a) * .3, vx: Math.cos(a) * 1.5, vy: .4 + R(), g: 2, drag: 2, tex: R() < .5 ? T.star : T.puff, s: .05 + R() * .05, life: .5, col: pick(PINK), solid: .3 }; }); }
  if (z.on) { const h = Math.min(.034, Math.max(0, dt)); z.v += ((want ? 1 : 0) - z.k) * 420 * h - z.v * 22 * h; z.k = clamp(z.k + z.v * h, 0, 1.3); f.bonePos('hips', A); const vy = z.y === null || !h ? 0 : (A.y - z.y) / h; z.y = A.y; z.fv += (clamp(1 - vy * .5, .3, 2) - z.f) * 260 * h - z.fv * 13 * h; z.f = clamp(z.f + z.fv * h, .35, 1.9);
    if (z.k > .06) { q.visible = true; f.body.matrixWorld.decompose(B, Q, A); q.quaternion.copy(Q).multiply(f.B.hips.quaternion); const pf = f.shown ? f.shown[L.puff] : 0; q.position.copy(f.B.hips.position); q.position.y += .050; q.position.applyMatrix4(f.body.matrixWorld); q.scale.set(z.k * (1 + pf * .5), z.k * z.f, z.k * (1 + pf * .5)); } }
  const hold = mega && (still ? u > 1 : t < end - 8); if (hold) { const b = H.bottle[i], v = A, k = still ? ease(u / 6) * (1 - ease((u - 17) / 4)) : 0; f.bonePos(hand, v); f.bonePos('head', B); b.visible = true; b.position.set(v.x + (B.x + face * .22 - v.x) * .45 * k, v.y + .05 * (1 - k) + (B.y + .10 - v.y) * .45 * k, v.z + (B.z + .05 - v.z) * .45 * k + .02); b.rotation.set(0, st.yaw[i], 0, 'YXZ'); b.rotateX(-1.95 * k + (1 - k) * .10 * sin(st.t * 14)); b.scale.setScalar(1.15); }
  if (!(dt > 0)) return; const on = still || t < en + 2;
  if (on && R() < .55) { f.bonePos(R() < .6 ? near : R() < .5 ? hand : 'footR', A); fx.add({ x: A.x + (R() - .5) * .14, y: A.y + (R() - .5) * .14, z: A.z + .08, vx: -face * R() * .5, vy: .1 + R() * .4, drag: 1, tex: pick([T.star, T.glow, T.spark]), s: .035 + R() * .035, dr: 5, life: .45, col: pick(PINK), solid: .2 }); }
  if (!still && on && t % 6 === 0 && st.once(s, i)) fx.add({ x: x - face * (.2 + R() * .4), y: 1.7 + R() * .4, z: .2, vx: -face * .5, vy: .55, r: (R() - .5) * .5, tex: R() < .5 ? T.note : T.note2, s: .11, life: .8, col: pick(['#ff9ec4', '#ffffff', '#ffd23f']) });
  if (!mega && t === su + gap + 2 && st.once(s, i)) fx.word('JETÉ!', x - face * 1.05, 1.62, '#ff9ec4', .9);
  if (!mega && t === en + 8 && st.once(s, i)) { fx.word('MERCI!', x - face * .85, 1.60, '#ff9ec4', .9); f.bonePos('head', A); for (let n = 0; n < 3; n++) fx.add({ x: A.x + (R() - .5) * .4, y: A.y + .1 + R() * .2, z: .2, vx: (R() - .5) * .4, vy: .5 + R() * .3, tex: T.heart, s: .07, life: .8, col: '#ff7fb2', solid: .3 }); }
  if (mega && t === en + 9 && st.once(s, i)) fx.word('FABULOUS!', x - face * .9, 1.62, '#ff9ec4', 1);
  if (still && u === 24 && st.once(s, i)) { f.bonePos('head', A); fx.burst(8, () => ({ x: A.x - face * .1, y: A.y + .1, z: .2, vx: -face * (.6 + R()), vy: .6 + R() * .6, g: 1.5, tex: T.star, s: .05 + R() * .04, dr: 5, life: .6, col: pick(PINK), solid: .2 })); }
}
