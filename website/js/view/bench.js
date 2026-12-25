// Heki's lessons: a parcel with a surprise in it, and a lecture so long that the opponent needs a bench.
// Props, effects and poses. Everything here is only drawing. The rules live in sim.js and roster.js.
import * as THREE from '../../vendor/three.js';
import { ST, G, P, pOff, throwHit } from '../sim.js';
import { benchBatch, benchMat, cv } from './arena.js';
import { bolt, tingle } from './acts.js';
import { L } from './fighter.js';
const PI = Math.PI, R = Math.random, sin = Math.sin, cos = Math.cos, clamp = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, snap = (x) => { x = clamp(x); return x * x * x; }, out = (x) => 1 - (1 - clamp(x)) ** 3, pick = (a) => a[R() * a.length | 0];
const V = () => new THREE.Vector3(), A = V(), B = V(), D = V(), E = V(), SPARK = ['#ffffff', '#bff3ff', '#5fd4ff', '#ffe96b'];
// the lecture, in frames: the bench comes, the pupil lies down, the handrails close, the plug goes in
export const LESSON = { bench: 27, fall: 30, lie: 46, stuck: 72, plug: 84, live: 104 };
const Q = LESSON, HIT = throwHit[10], HALF = .72, TIGHT = .74;
/** how wide the bench is just now: at `stuck` the handrails close with a snap */
const squeeze = (t) => t < Q.stuck ? 1 : t < HIT ? 1 - (1 - TIGHT) * (1 + .5 * Math.exp(-(t - Q.stuck) * .30) * sin((t - Q.stuck) * .9)) * out((t - Q.stuck + 1) / 3) : 1 + .16 * Math.exp(-(t - HIT) * .22) * cos((t - HIT) * .9);

// ---------------------------------------------------------------- props
export const LESSONS = ['parcel', 'lidL', 'lidR', 'jack', 'park', 'board', 'socket', 'sumA', 'sumB', 'sumC', 'zA', 'zB', 'zC'];
export function benchGear(fx, mk, two, M, { boxG, sphG, cylG }) {
  const C = '#c99a62', K = '#a97a45', TAPE = '#ead3a4';
  // a plain cardboard box, taped, with everything a parcel needs on it. Open at the top
  const parcel = (q) => { const b = (c, x, y, z, w, h, l, r = 0) => q.add(boxG, c, M(x, y, z, 0, w, h, l, 0, r)); b(K, 0, -.128, 0, .36, .014, .28); for (const s of [1, -1]) { b(C, 0, 0, s * .136, .36, .27, .012); b(C, s * .176, 0, 0, .012, .27, .28); b(TAPE, 0, 0, s * .1425, .055, .27, .003); b(TAPE, s * .1825, 0, 0, .003, .27, .05); }
    b('#5b3d20', 0, -.115, 0, .34, .010, .26); for (const s of [1, -1]) { b('#ffffff', .100, .055, s * .1435, .105, .075, .003); for (let i = 0; i < 3; i++) b('#4a5568', .096, .072 - i * .018, s * .1455, .070 - i * .012, .005, .002); b('#d8322b', -.102, .035, s * .1435, .100, .100, .003); b('#ffffff', -.102, .035, s * .1450, .082, .082, .002); b('#d8322b', -.114, .035, s * .1462, .016, .046, .002); b('#d8322b', -.090, .035, s * .1462, .016, .046, .002); b('#d8322b', -.114, .062, s * .1462, .030, .014, .002, .7); b('#d8322b', -.090, .062, s * .1462, .030, .014, .002, -.7); } };
  const lid = (s) => (q) => { q.add(boxG, C, M(s * .088, .004, 0, 0, .178, .010, .28)); q.add(boxG, TAPE, M(s * .162, .010, 0, 0, .030, .003, .28)); }; // hinge at the origin
  // what jumps out: a lamp with a face, very pleased to meet you
  const jack = (q) => { q.add(sphG, '#ffe27a', M(0, .13, 0, 0, .105, .110, .105)); q.add(cylG, '#ffe27a', M(0, .035, 0, 0, .055, .07, .055)); q.add(cylG, '#8d96a3', M(0, -.02, 0, 0, .048, .07, .048)); for (let i = 0; i < 3; i++) q.add(cylG, '#5c6470', M(0, -.045 + i * .022, 0, 0, .052, .008, .052)); for (const z of [1, -1]) { for (const s of [1, -1]) { q.add(sphG, '#ffffff', M(s * .038, .150, z * .088, 0, .026, .034, .018)); q.add(sphG, '#1d1420', M(s * .034, .146, z * .101, 0, .012, .018, .010)); } for (let i = 0; i < 5; i++) q.add(sphG, '#8a2f2a', M(-.036 + i * .018, .090 - .012 * sin(i / 4 * PI), z * .096, 0, .011, .010, .008)); } };
  const socket = (q) => { q.add(boxG, '#eef1f5', M(0, 0, 0, 0, .13, .11, .09)); q.add(boxG, '#2a303b', M(-.075, 0, 0, 0, .03, .05, .05)); q.add(cylG, '#cfd6de', M(.066, 0, 0, 0, .042, .012, .042, 0, PI / 2)); for (const s of [1, -1]) q.add(sphG, '#1c2027', M(.073, s * .017, 0, 0, .006, .009, .009)); q.add(boxG, '#ffc928', M(0, 0, .047, 0, .05, .05, .004)); };
  const S = fx.scene, flat = (tex, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 5; S.add(m); return m; };
  const chalk = (text, col, w = 256, h = 96) => cv(w, h, (c) => { let s = 74; c.font = `400 ${s}px "Bangers","Impact",sans-serif`; while (c.measureText(text).width > w - 30) c.font = `400 ${s -= 4}px "Bangers","Impact",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 15; c.strokeStyle = '#1b1430'; c.strokeText(text, w / 2, h / 2 + 3); c.fillStyle = col; c.fillText(text, w / 2, h / 2 + 3); });
  const sums = [chalk('U = R · I', '#ffe96b'), chalk('P = U · I', '#8fe3ff'), chalk('Σ I = 0', '#ffb0d0')], z = chalk('Z', '#d9ecff', 96, 96);
  // the blackboard: Ohm's law, the triangle everybody draws, and one small circuit
  const page = cv(768, 512, (c, w, h) => { c.fillStyle = '#7a5230'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f4a3c'; c.fillRect(22, 22, w - 44, h - 44); c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(120 + i * 95, 130 + (i * 137) % 260, 120, 26, -.3, 0, 7); c.fill(); }
    c.fillStyle = c.strokeStyle = '#f4f2e4'; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '400 128px "Bangers","Impact",sans-serif'; c.fillText('U = R · I', w / 2, 118);
    c.strokeStyle = '#ffe96b'; c.beginPath(); c.moveTo(190, 210); c.lineTo(300, 440); c.lineTo(80, 440); c.closePath(); c.moveTo(138, 325); c.lineTo(242, 325); c.moveTo(190, 325); c.lineTo(190, 440); c.stroke(); c.fillStyle = '#ffe96b'; c.font = '400 66px "Bangers","Impact",sans-serif'; c.fillText('U', 190, 284); c.fillText('R', 146, 392); c.fillText('I', 234, 392);
    c.strokeStyle = '#8fe3ff'; c.beginPath(); c.moveTo(440, 300); c.lineTo(440, 230); c.lineTo(520, 230); for (let i = 0; i < 6; i++) c.lineTo(530 + i * 16, i % 2 ? 252 : 208); c.lineTo(624, 230); c.lineTo(690, 230); c.lineTo(690, 440); c.lineTo(440, 440); c.lineTo(440, 336); c.moveTo(405, 300); c.lineTo(475, 300); c.moveTo(422, 336); c.lineTo(458, 336); c.stroke(); c.beginPath(); c.arc(690, 336, 34, 0, 7); c.fillStyle = '#1f4a3c'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(667, 313); c.lineTo(713, 359); c.moveTo(713, 313); c.lineTo(667, 359); c.stroke(); });
  const board = () => { const m = flat(page, 1.14, .76), legs = mk((q) => { for (const s of [1, -1]) { q.add(boxG, '#5d3d22', M(s * .46, -.50, -.03, 0, .045, 1.90, .035)); q.add(boxG, '#5d3d22', M(s * .46, -1.43, .02, 0, .05, .04, .40)); } q.add(boxG, '#8a5e36', M(0, -.405, .03, 0, 1.0, .025, .07)); q.add(boxG, '#ffffff', M(.20, -.385, .04, 0, .07, .018, .018)); }); m.renderOrder = -1; m.material.transparent = false; m.material.depthWrite = true; legs.visible = true; legs.layers.set(1); m.add(legs); return m; };
  const mat = benchMat(), park = () => { const m = benchBatch().mesh(mat); m.castShadow = true; m.visible = false; S.add(m); return m; };
  Object.assign(fx.held, { parcel: two(parcel), lidL: two(lid(1)), lidR: two(lid(-1)), jack: two(jack), socket: two(socket), park: [park(), park()], board: [board(), board()] });
  ['sumA', 'sumB', 'sumC'].forEach((k, i) => (fx.held[k] = [0, 1].map(() => flat(sums[i], .46, .1725)))); for (const k of ['zA', 'zB', 'zC']) fx.held[k] = [0, 1].map(() => flat(z, .30, .30));
  fx.lead = [0, 1].map(() => fx.cord(30, .0135, '#4a5568', '#2a303b')); fx.spring = [0, 1].map(() => fx.cord(60, .0085, '#e8edf2', '#8d96a3'));
  for (const o of [...fx.lead, ...fx.spring]) o.layers.set(1); for (const k of LESSONS) fx.held[k].forEach((o) => o.layers.set(1));
}

// ---------------------------------------------------------------- in every picture
const at = (o, x, y, z, s = 1) => { o.visible = s > .02; o.position.set(x, y, z); o.scale.setScalar(Math.max(.001, s)); };
export function lessons(st, s, i, f, m, t, face, x, dt) {
  const fx = st.fx, H = fx.held, T = fx.T, o = pOff(i), e = pOff(1 - i), a = m && m.anim, sid = s[o + P.ST], yaw = st.yaw[i]; for (const k of LESSONS) H[k][i].visible = false; const lead = fx.lead[i], spring = fx.spring[i]; lead.visible = spring.visible = false; if (sid === ST.THROWN && s[o + P.KIND] === 10) shut(f, s[o + P.T]); if (f.id !== 'heki') return;
  const g = st.f[1 - i], ex = s[e] / 1000;
  if (a === 'parcel') { deliverBox(st, s, i, f, m, t, face, x, dt); return; }
  const class_ = sid === ST.THROWING && s[o + P.KIND] === 10; if (a !== 'lullaby' && !class_) return;
  const u = !class_ && t === 0 ? 44 - s[G.FLASH] : 44, end = m ? m.su + m.ac : 0;
  // the blackboard comes up behind him, and leaves when nobody is listening any more
  { const up = class_ ? 1 - ease((t - Q.lie - 2) / 10) : ease((u - 9) / 9) * (1 - ease((t - end - 8) / 9)), b = H.board[i]; if (up > .01) { const j = class_ ? 0 : .05 * Math.exp(-Math.max(0, u - 18) * .3) * sin(u * .9); at(b, x + face * .60, 1.42 - 2.1 * (1 - up), -.62); b.rotation.set(0, face * -.10, j); if (!class_ && u > 9 && u < 18 && t === 0 && dt > 0) fx.dust(x + face * (.2 + R() * .8), 1, .8); } }
  if (!class_ && t === 0 && u > 20 && dt > 0 && R() < .5) { f.bonePos(face > 0 ? 'handL' : 'handR', A); fx.add({ x: A.x, y: A.y + .06, z: A.z + .05, vy: -.2, vx: (R() - .5) * .3, g: 1, tex: T.puff, s: .02, ds: .06, life: .4, col: '#ffffff', a: .6 }); }
  // the sums fly over, and go round and round in the pupil's head
  const heads = ['sumA', 'sumB', 'sumC']; g.bonePos('head', B); f.bonePos(face > 0 ? 'handL' : 'handR', A);
  if (!class_ && t > 3) heads.forEach((k, n) => { const w = clamp((t - 4 - n * 3) / 12), far = Math.min(1.95, Math.abs(ex - x)) - .15, fade = 1 - ease((t - end - 2) / 8), dn = ease((t - end) / 10); if (t < 4 + n * 3) return; at(H[k][i], x + face * (.45 + (far - .45) * ease(w)), 1.42 + (n - 1) * .22 + .10 * sin(w * PI) - .5 * dn, .30, (.45 + .80 * ease(w)) * fade); H[k][i].rotation.set(0, 0, .12 * sin(st.t * 5 + n)); });
  if (class_ && t < Q.fall + 10) heads.forEach((k, n) => { const w = t * .085 + n * 2.09, fade = 1 - ease((t - Q.fall + 2) / 10); at(H[k][i], B.x + cos(w) * .56, B.y + .16 + .07 * sin(w * 2), .10 + .30 * sin(w), (1.25 + .25 * sin(w)) * fade); H[k][i].rotation.set(0, 0, .10 * sin(w)); });
  if (!class_) { const no = s[e + P.ST] === ST.BLOCK; if (t === end + 1 && no && st.once(s, i)) fx.word('SKIPS CLASS!', x + face * 1.25, 1.75, '#ffffff', .95); return; }

  // ---- the lesson itself
  if (t < HIT) (st.seat10 || (st.seat10 = [0, 0]))[i] = ex; const bx = t < HIT ? ex : st.seat10?.[i] || x + face * 1.3, k = squeeze(t), come = out((t - Q.bench) / (Q.lie - 4 - Q.bench)), left = ease((t - HIT - 10) / 14), park = H.park[i];
  if (t >= Q.bench && left < .99) { const thud = Math.exp(-Math.max(0, t - Q.lie) * .35) * (t >= Q.lie ? 1 : 0), jolt = t >= Q.live && t < HIT ? .012 : 0; at(park, bx + face * 2.6 * (1 - come), -.02 * thud - 1.05 * left + (t >= HIT ? .10 * sin(clamp((t - HIT) / 8) * PI) : 0), -.02); park.rotation.set(0, 0, face * .06 * (1 - come) + jolt * sin(t * 2.7) * 3); park.scale.set(k, 1, 1); if (come < .97 && dt > 0) fx.dust(park.position.x + face * .7, 1, 1, face); if (left > 0 && left < .7 && dt > 0) fx.dust(bx + (R() - .5) * 1.4, 1, .9); }
  if (t === 12 && st.once(s, i)) fx.word('AND SO ON...', x - face * .75, 1.72, '#ffe96b', .8); if (t === Q.lie && st.once(s, i)) { fx.word('PLUMP!', bx, 1.45, '#ffffff', .95); fx.dust(bx - .5, 6, 1); fx.dust(bx + .5, 6, 1); st.shake = Math.max(st.shake, .10); }
  if (t === Q.lie + 9 && st.once(s, i)) fx.word('SHHH!', x - face * .05, 1.92, '#d9ecff', .85);
  // zzz
  if (t > Q.lie - 2 && t < Q.stuck) ['zA', 'zB', 'zC'].forEach((n, q) => { const w = ((t - Q.lie + 2) / 26 + q / 3) % 1; at(H[n][i], B.x + face * (.05 + .22 * w) + .07 * sin(w * 9 + q), B.y + .16 + .75 * w, .25, (.35 + .85 * w) * ease(w * 6) * (1 - ease((w - .75) / .25)) * ease((t - Q.lie + 2) / 5)); H[n][i].rotation.set(0, 0, .25 * sin(w * 7 + q)); });
  // the handrails close
  if (t === Q.stuck && st.once(s, i)) { fx.word('STUCK!', bx + face * .25, 1.62, '#ff9f5c', 1.05); st.shake = Math.max(st.shake, .20); for (const d of [-1, 1]) { fx.chips(bx + d * HALF * TIGHT, 5, .7); fx.add({ x: bx + d * HALF * TIGHT, y: .70, z: .35, tex: T.flare, s: .10, ds: 1.5, life: .18, col: '#fff1c2', solid: 0 }); } st.arena.startle(bx); }
  if (t > Q.stuck && t < Q.live && t % 7 === 0 && st.once(s, i)) for (const d of [-1, 1]) fx.add({ x: bx + d * (HALF * TIGHT + .10), y: .75, z: .3, vx: d * 1.2, vy: .5, tex: T.line, s: .09, r: d > 0 ? .4 : PI - .4, life: .16, col: '#ffffff', solid: .2 });
  // plug and socket
  const show = ease((t - Q.plug) / 4) * (1 - ease((t - HIT - 6) / 6)); if (show > .02) {
    const near = face > 0 ? 'handR' : 'handL', far = face > 0 ? 'handL' : 'handR', plug = H.plug[i], box = H.socket[i]; f.bonePos(near, A); f.bonePos(far, B); D.lerpVectors(A, B, .5); D.y += .08; // the plug goes away from the opponent, into the socket
    at(box, B.x - face * .02, B.y + .10, B.z + .07, 1.45 * show); box.rotation.set(0, face > 0 ? 0 : PI, 0); at(plug, A.x - face * .02, A.y + .10, A.z + .03, 1.9 * show); plug.rotation.set(0, 0, face > 0 ? PI : 0);
    if (t < HIT + 8) { const px = plug.position.x + face * .06, py = plug.position.y, pz = plug.position.z, wx = bx - face * HALF * k, tight = t >= Q.live ? .4 : 1; fx.lay(fx.wire[i], (w, p) => { p.set(px + (wx - px) * w, py + (.66 - py) * w - sin(w * PI) * .42 * tight, pz + (.10 - pz) * w); if (w > .86) { const h = (w - .86) / .14 * PI * 5; p.set(wx + .045 * cos(h), .70 + .02 * w + (w - .93) * .5, .06 + .045 * sin(h)); } p.y = Math.max(.02, p.y); }); }
    fx.lay(lead, (w, p) => { p.set(B.x - face * (.12 + .25 * w), (B.y + .10) * (1 - ease(w)), B.z + .06 - .3 * w); p.y = Math.max(.02, p.y); });
    if (t >= Q.live - 1 && t < HIT + 3) { if (t === Q.live && st.once(s, i)) { fx.word('CLICK!', D.x, D.y + .42, '#ffd23f', .85); } fx.add({ x: D.x, y: D.y + .03, z: D.z + .25, tex: T.glow, s: .22, life: .04, col: '#5fd4ff', solid: 0, a: .9 }); E.set(D.x + (hash(t) - .5) * .5, D.y + .30, D.z + .2); D.z += .15; bolt(fx, st.t, D, E, .12, .013, 3); }
  }
  if (t >= Q.live && t < HIT) { // iron is an excellent conductor
    const run = clamp((t - Q.live) / 5), wx = bx - face * HALF * k; for (let n = 0; n < 4 * run; n++) { const sx = n % 2 ? 1 : -1; A.set(bx + sx * HALF * k, n > 1 ? .95 : .66, n > 1 ? -.3 : .25); B.set(bx - sx * HALF * k * (.2 + .8 * hash(Math.floor(st.t * 12) + n)), .55 + .55 * hash(Math.floor(st.t * 12) * 3 + n), .30); bolt(fx, st.t, A, B, .24, .019, n + 9, n === 2 ? '#ffd23f' : '#35b6ff'); } tingle(st, g, 1.2);
    fx.add({ x: wx, y: .7, z: .3, tex: T.glow, s: .30, life: .04, col: '#5fd4ff', solid: 0, a: .8 }); fx.add({ x: bx, y: .75, z: -.1, tex: T.glow, s: .95, sx: 1.2, life: .04, col: '#2a7fd0', solid: 0, a: .45 }); if (dt > 0 && R() < .8) fx.add({ x: bx + (R() - .5) * 1.3, y: .6 + R() * .5, z: .3, vx: (R() - .5) * 3, vy: 1 + R() * 2, g: 7, tex: T.spark, s: .04, life: .35, col: pick(SPARK), solid: .2 }); st.shake = Math.max(st.shake, .07);
    if (t === Q.live + 4 && st.once(s, i)) fx.word('BZZZZT!', bx, 1.62, '#7fe0ff', 1.2); }
  if (t === HIT + 1 && st.once(s, i)) { fx.word('CLASS DISMISSED!', x + face * .55, 1.95, '#ffe96b', 1.1); fx.burst(14, () => ({ x: bx, y: .7, z: .25, vx: (R() - .5) * 6, vy: 1 + R() * 4, g: 7, tex: T.spark, s: .04 + R() * .03, life: .4 + R() * .2, col: pick(SPARK), solid: .2 })); for (const w of st.watch) w.joy = 2; }
}
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

/** eyes really closed, not only tired: longer and longer, then for good */
function shut(f, t) { const k = t < 6 ? 0 : t < Q.fall ? ease(sin(t * .30) * 1.6) : 1 - ease((t - Q.stuck) / 3); if (k > 0) for (const q of [f.faceMesh, f.faceInk]) if (q) { q.morphTargetInfluences[0] = Math.max(q.morphTargetInfluences[0], k); q.morphTargetInfluences[5] *= 1 - k; } }
/** a present. The lid stays shut until the very last moment */
function deliverBox(st, s, i, f, m, t, face, x, dt) {
  const fx = st.fx, H = fx.held, T = fx.T, e = pOff(1 - i), en = m.su + m.ac, last = en + m.rc, k = ease((t - 1) / 6) * (1 - ease((t - last + 8) / 7)), box = H.parcel[i], yaw = st.yaw[i]; if (k < .02) return;
  f.bonePos('handL', A); f.bonePos('handR', B); D.lerpVectors(A, B, .5); const bx = D.x + sin(yaw) * .02, by = D.y + .02, bz = D.z + cos(yaw) * .02 + .02; at(box, bx, by, bz, 1.05 * k); box.rotation.set(0, 0, 0);
  const open = snap((t - m.su + 4) / 4) * (1 - .55 * ease((t - en - 9) / 7)), wob = Math.exp(-Math.max(0, t - m.su) * .16) * sin((t - m.su) * .95); for (const [q, d] of [[H.lidL[i], -1], [H.lidR[i], 1]]) { at(q, bx + d * .180 * 1.05 * k, by + .140 * 1.05 * k, bz, 1.05 * k); q.rotation.set(0, 0, -d * (2.25 * open + .25 * open * wob)); }
  const j = ease((t - m.su + 2) / 3) * (1 - ease((t - en - 6) / 8)); if (j > .02) { const jx = bx + face * (.16 + .08 * wob) * j, jy = by + (.16 + .34 * j + .06 * wob), jk = H.jack[i]; at(jk, jx, jy, bz + .01, 1.25 * Math.min(1, j * 1.5)); jk.rotation.set(0, 0, -face * (.30 + .5 * wob) * j); fx.lay(fx.spring[i], (w, p) => { const h = w * PI * 14, r = .042; p.set(bx + (jx - bx) * w * w + cos(h) * r, by - .08 + (jy - .06 - by + .08) * w, bz + sin(h) * r); });
    if (t >= m.su - 1 && t < en + 9) { fx.add({ x: jx + face * .02, y: jy + .16, z: bz - .10, tex: T.glow, s: .46 + .05 * sin(t * 1.9), life: .04, col: '#ffd76a', solid: 0, a: .85 }); for (let n = 0; n < 3; n++) { const w = n * 2.1 + Math.floor(st.t * 15) * 1.7; A.set(jx + cos(w) * .15, jy + .15 + sin(w) * .15, bz + .14); B.set(jx + cos(w) * .42 + face * .10, jy + .15 + sin(w) * .40, bz + .16); bolt(fx, st.t, A, B, .14, .013, n + 30, n ? '#35b6ff' : '#ffd23f'); } } }
  if (t === 5 && st.once(s, i)) fx.word('FOR YOU!', x - face * .10, 1.98, '#ffcf8a', .9);
  if (t > 6 && t < m.su - 2 && dt > 0 && R() < .5) fx.add({ x: bx + (R() - .5) * .45, y: by + .20 + R() * .15, z: bz + .2, vy: .2, tex: T.star, s: .035, dr: 4, life: .35, col: pick(['#ffe96b', '#ffffff']), solid: .2 });
  if (t === m.su && st.once(s, i)) { fx.word('SURPRISE!', x - face * 1.10, 1.62, '#ffe96b', 1.05); st.white = Math.max(st.white, .22); fx.add({ x: bx, y: by + .45, z: .4, tex: T.flare, s: .30, ds: 5, life: .22, col: '#fff6d0', solid: 0 }); fx.burst(16, () => ({ x: bx, y: by + .2, z: .2, vx: (R() - .3) * 4 * face, vy: 1.4 + R() * 3, g: 6, drag: .8, tex: R() < .5 ? T.confetti : T.spark, s: .03 + R() * .03, dr: 6, life: .6 + R() * .3, flip: 1, col: pick(['#ffe96b', '#5fd4ff', '#ff8fb8', '#ffffff', '#9df0a8']), solid: .6 })); }
  if (t === en + 2 && s[e + P.ST] === ST.BLOCK && st.once(s, i)) fx.word('RETURN TO SENDER!', x + face * 1.0, 1.62, '#ffffff', .95);
}

// ---------------------------------------------------------------- poses. K: the tools of anim.js
/** q is written for a fighter who looks to the right; the other way round, the other hand does it, so the audience always sees it */
const seen = (q, face) => { if (face > 0) return q; const r = {}; for (const n in q) { const h = /^[lr](f?[xyzpw]|[erqb])$/.test(n) || n === 'gl' || n === 'gr', o = !h ? n : n[0] === 'g' ? 'g' + (n[1] === 'l' ? 'r' : 'l') : (n[0] === 'l' ? 'r' : 'l') + n.slice(1); r[o] = /^([lr]f?x|[lr]fw|cy|hy|pyw|cr|hr|pr|px)$/.test(n) ? -q[n] : q[n]; } return r; };
const CALM = { pyw: 0, cy: 0, hy: 0, cr: 0, pr: 0, px: 0, lfx: .14, rfx: -.14, lfz: .14, rfz: -.12, lfw: .1, rfw: -.1 };
/** Special delivery */
export function deliver(p, base, c, t, K) {
  const m = c.m, su = m.su, en = su + m.ac, hold = K.pose({ ...CALM, lx: .185, ly: 1.16, lz: .34, rx: -.185, ry: 1.16, rz: .34, le: .5, re: .5, lr: -.2, rr: -.2, gl: .2, gr: .2, cp: -.04, hp: .04, hr: .16, py: -.04 }, base), far = Math.max(.36, Math.min(.60, (c.gap || 1) - .42)), give = K.pose({ ...CALM, lx: .185, ly: 1.22, lz: far, rx: -.185, ry: 1.22, rz: far, le: .3, re: .3, lr: -.2, rr: -.2, gl: .2, gr: .2, cp: .14, hp: -.10, hr: -.10, py: -.10, pz: .10, lfz: .36, rfz: -.26, rfp: .6, rfy: .14 }, base);
  if (t < su - 5) { mix(K, p, base, hold, ease(t / 6)); const n = sin(t * .75) * ease(t / 5); p[L.ly] += .015 * n; p[L.ry] += .015 * n; p[L.hr] += .05 * n; } else if (t < su) mix(K, p, hold, give, out((t - su + 5) / 4)); else if (t < en + 7) { p.set(give); const w = Math.exp(-(t - su) * .2) * sin((t - su) * 1.1); p[L.cp] -= .10 * w; p[L.ly] += .02 * w; p[L.ry] += .02 * w; } else mix(K, p, give, base, ease((t - en - 7) / (m.rc - 9)));
}
const mix = (K, ...q) => K.mix(...q);
const teach = (t) => ({ ...CALM, lx: .20, ly: 1.42 + .05 * sin(t * .22), lz: .56, le: .3, lr: .2, gl: .34, rx: -.32, ry: 1.30 + .08 * sin(t * .42), rz: .40, re: .4, rr: -.2, gr: .34, cp: .02 + .03 * sin(t * .21), cy: .10 * sin(t * .21), hp: -.06 + .05 * sin(t * .42), hy: .10 * sin(t * .16), hr: .05 * sin(t * .21), py: -.02 });
/** the show before the mega: a finger goes up, a blackboard comes, and it is not going to be quick */
export function announce(p, base, c, u, K) {
  const k = ease(u / 6), up = ease((u - 2) / 7), tap = ease((u - 18) / 6), kn = Math.max(0, sin((u - 24) * .62)) * (u > 24 ? 1 : 0); K.set2(p, k, seen({ ...CALM, rx: -.20 - .14 * up, ry: 1.10 + .86 * up - .10 * tap, rz: .26 - .16 * up, re: .6, rr: -.2, gr: .34, lx: .24 - .02 * tap, ly: 1.02 + .36 * tap + .03 * kn, lz: .06 + .46 * tap + .05 * kn, le: .6 - .3 * tap, lr: .2, gl: .6 - .26 * tap, cp: -.06, hp: .02 - .10 * up, hy: .30 * tap * (1 - ease((u - 34) / 6)), hr: .04, py: -.01 }, c.face)); return true;
}
/** the lecture is thrown at somebody */
export function lullaby(p, base, c, t, K) {
  const m = c.m, en = m.su + m.ac, talk = K.pose(seen(teach(t), c.face), base), k = ease((t - m.su + 6) / 6) * (1 - ease((t - en) / 8)); if (t < en + 8) p.set(talk); else mix(K, p, talk, base, ease((t - en - 8) / (m.rc - 10)));
  K.set2(p, k, seen({ lx: .16, ly: 1.42, lz: .74, gl: -.05, lr: -.6, cp: .16, pz: .08, hp: -.10, lfz: .30, rfz: -.22 }, c.face));
}
/** what the teacher does while the pupil sleeps */
export function lecture(p, base, c, t, K) {
  const F = c.face, z = (q) => K.pose(seen({ ...CALM, ...q }, F), base), talk = z(teach(t + 20)), hush = z({ rx: -.03, ry: 1.50, rz: .19, re: .9, rr: .6, gr: .34, lx: .26, ly: 1.12, lz: .40, le: .5, lr: -1.2, gl: 0, cp: .16, hp: .06, hr: .10, py: -.07, lfz: .22, rfz: -.20 }), ha = Math.abs(sin((t - Q.stuck) * .38)), laugh = z({ rx: -.22, ry: 1.32, rz: .62, rr: .2, gr: .34, lx: .08, ly: 1.08, lz: .25, le: .7, gl: .2, cp: .10 + .14 * ha, hp: -.18 + .12 * ha, py: -.05 - .03 * ha });
  const gap = t < Q.live - 4 ? 1 : 1 - ease((t - Q.live + 4) / 4), shake = t >= Q.live && t < HIT ? sin(t * 2.4) * .008 : 0, wire = z({ rx: -.02, ry: 1.30 + shake, rz: .44 + .18 * gap, re: .8, rr: .1, gr: .9, lx: .02, ly: 1.30 + shake, lz: .32 - .06 * gap, le: .9, lr: .1, gl: .8, cp: .06 - .12 * (1 - gap), hp: .10 * gap - .02, hy: -.45 * (1 - gap), hr: .12 * (1 - gap), py: -.06, pz: -.05 * (1 - gap), lfz: .22, rfz: -.22 }), bye = z({ rx: -.40, ry: 1.30, rz: .30, re: .2, rr: -1.3, gr: 0, lx: .40, ly: 1.30, lz: .30, le: .2, lr: -1.3, gl: 0, cp: -.08, hp: .02, hr: .16, py: -.01 });
  if (t < Q.lie) p.set(talk); else if (t < Q.stuck) mix(K, p, talk, hush, ease((t - Q.lie) / 7)); else if (t < Q.plug - 3) mix(K, p, hush, laugh, ease((t - Q.stuck - 1) / 4)); else if (t < HIT) mix(K, p, laugh, wire, ease((t - Q.plug + 3) / 7)); else if (t < HIT + 16) mix(K, p, wire, bye, ease((t - HIT - 4) / 6)); else mix(K, p, bye, base, ease((t - HIT - 16) / 12));
}
/** the pupil: nods, yawns, lies down, snores, and then the bench does not let go */
export function pupil(p, c, t, K) {
  const F = c.face, z = (q) => K.pose(seen({ ...CALM, lfy: .085, rfy: .085, ...q }, F)), w = sin(t * .62), w2 = sin(t * .47 + 1);
  if (t < Q.lie) { // the head gets heavy, comes up again, and gets heavier
    const h = (t % 11) / 11, nod = ease(t / 6) * (.18 + .040 * t * .5) * (h < .7 ? ease(h / .7) : 1 - ease((h - .7) / .2)), yawn = ease((t - 7) / 5) * (1 - ease((t - 20) / 5)), k = ease((t - Q.fall) / (Q.lie - Q.fall)), sway = sin(t * .19) * (1 - k);
    const up = z({ px: .04 * sway, pr: .05 * sway, cr: .08 * sway, cp: .10 + .25 * nod - .16 * yawn, hp: .08 + nod * (1 - yawn) - .34 * yawn, hr: .12 * sway, py: -.03 - .05 * nod, lx: .24, ly: .92, lz: .06, le: .2, lr: .1, gl: .2, rx: -.24 + .20 * yawn, ry: .92 + .58 * yawn, rz: .06 + .14 * yawn, re: .2 + .6 * yawn, rr: .1 - .4 * yawn, gr: .2 });
    if (t < Q.fall) { p.set(up); return; } mix(K, p, up, asleep(z, t), k); p[L.by] += .26 * sin(k * PI); const arm = sin(k * PI); for (const [a, b] of [[L.lx, L.lz], [L.rx, L.rz]]) p[b] += .45 * arm; return;
  }
  if (t < Q.stuck) { p.set(asleep(z, t)); const b = Math.exp(-(t - Q.lie) * .22) * cos((t - Q.lie) * .75); p[L.by] += .05 * Math.abs(b); return; }
  // folded: the head and the feet look at each other
  const k = out((t - Q.stuck + 1) / 4), live = t >= Q.live ? 1 : 0, j = live * sin(t * 2.9) * .05, fl = 1 - .65 * live, pull = Math.max(0, sin((t - Q.stuck) * .20));
  const v = z({ tip: -PI / 2 + .30 + .05 * pull * fl, by: -.45 + .05 * pull * fl, cp: .72 + .10 * pull * fl, hp: -.10 + .25 * w2 * fl, hy: -.55 + .30 * w * fl, py: 0, pz: 0, pp: .10, cr: .08 * w * fl + j, lx: .30 + .10 * w, ly: 1.52 + .16 * w2 * fl + j, lz: .56 + .14 * w * fl, rx: -.30 + .10 * w, ry: 1.52 - .16 * w2 * fl - j, rz: .56 - .14 * w * fl, le: .3, re: .3, lr: -1, rr: -1, gl: -.1, gr: -.1, lfx: .13, rfx: -.13, lfy: .34 + .06 * w * fl + j, rfy: .34 - .06 * w * fl - j, lfz: .62 + .12 * w2 * fl, rfz: .62 - .12 * w2 * fl, lfp: .2, rfp: .2, puff: .03 * live * w }); if (k < 1) mix(K, p, asleep(z, t), v, k); else p.set(v);
}
const asleep = (z, t) => { const s = sin((t - Q.lie) * .24); return z({ tip: -PI / 2 + .02, by: -.40, py: 0, pz: 0, pp: 0, cp: .30 + .02 * s, hp: -.10 - .06 * s, hy: -.60, hr: .10, cy: -.08, lx: .06, ly: 1.17, lz: .23 + .02 * s, le: .8, lr: -.6, gl: .1, rx: -.40, ry: 1.30, rz: -.26, re: .4, rr: .2, gr: .3, lfx: .12, rfx: -.12, lfy: .10, rfy: .13, lfz: .33, rfz: .30, lfp: .4, rfp: .4, puff: .035 * (1 + s) }); };

/** faces for all this, or nothing */
export function lessonMood(s, i, m, t) {
  const o = pOff(i), k = s[o + P.KIND], sid = s[o + P.ST], a = m && m.anim; if (sid === ST.THROWN && k === 10) return t < 12 ? 'sleepy' : t < Q.stuck ? 'blink' : t < Q.live ? 'hurt' : 'dizzy';
  if (sid === ST.THROWING && k === 10) return t < Q.lie ? 'calm' : t < Q.plug || t > HIT + 3 ? 'happy' : 'calm'; if (a === 'parcel') return 'happy'; if (a === 'lullaby') return t === 0 ? 'happy' : 'calm'; return null;
}
