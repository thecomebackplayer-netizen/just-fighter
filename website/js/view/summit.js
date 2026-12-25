// Mimi's free climb: the opponent is the wall. Chalk, hold after hold, a flag on the summit and a backflip down.
// Everything here is only drawing. How long it takes is written in sim.js (CLIMB).
import * as THREE from '../../vendor/three.js';
import { L } from './fighter.js';
import { ST, P, pOff, throwHit, CLIMB } from '../sim.js';
const PI = Math.PI, sin = Math.sin, cos = Math.cos, R = Math.random, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, pick = (a) => a[R() * a.length | 0];
const V = () => new THREE.Vector3(), A = V(), B = V(), C = V(), KIND = 11, CHALK = ['#ffffff', '#f3f6ff', '#dfe6f5'];
const set = (p, o) => { for (const k in o) p[L[k]] = o[k]; }, toward = (p, o, k) => { for (const n in o) p[L[n]] += (o[n] - p[L[n]]) * k; };

// the plastic grips of a climbing hall, each on a part of the body. z: how far out of the back it sits
const GRIPS = { back: ['chest', .10, .04, -.15, '#ff4d5e'], shR: ['chest', -.17, .20, -.12, '#ffd23f'], calf: ['shinR', 0, -.10, -.09, '#36c26a'], belt: ['hips', .10, .02, -.16, '#38a8ff'], shL: ['chest', .17, .21, -.12, '#ff8a2a'], mid: ['chest', -.09, -.06, -.16, '#b46cff'] };
const DEEP = { puffer: 1.35, dado: 1.35, hrc: 1.15, baron: 1.1 }; // some walls stick out more than others
// where a hand or a foot is, and since when
const WAY = { lh: [[5, 'back'], [28, 'shL'], [46, 'headL']], rh: [[10, 'shR'], [38, 'headR']], rf: [[18, 'calf'], [42, 'mid'], [64, 'topR']], lf: [[31, 'belt'], [56, 'topL']] };
const RISE = [[13, 0], [25, .06], [38, .34], [50, .64], [57, .98], [CLIMB.top, null]], FLAG = { out: 70, plant: 82 };

export function summitGear(fx, mk, two, M, { boxG, sphG, cylG }) {
  const grip = (c) => (B2) => { B2.add(sphG, c, M(0, 0, 0, 0, .070, .050, .050)); B2.add(sphG, c, M(.030, .022, .012, 0, .042, .038, .042)); B2.add(sphG, c, M(-.034, -.012, .008, 0, .038, .036, .040)); B2.add(sphG, '#20222b', M(0, .004, .046, 0, .013, .013, .008)); };
  const flag = (B2) => { // the pole starts at the origin and goes up, the cloth flies along -x
    B2.add(cylG, '#f4efe4', M(0, .39, 0, 0, .012, .78, .012)); B2.add(sphG, '#ffd23f', M(0, .79, 0, 0, .026, .026, .026)); const N = 7;
    for (let i = 0; i < N; i++) { const x = -.030 - i * .056, z = .024 * sin(i * 1.1), a = .024 * 1.1 * cos(i * 1.1) / .056; for (let k = 0; k < 3; k++) B2.add(boxG, ['#ff3f4e', '#ffffff', '#2d6cdf'][k], M(x, .705 - k * .088, z, a, .060, .089, .010)); const h = .16 - Math.abs(i - 3) * .045; if (h > .02) B2.add(boxG, '#20222b', M(x, .562 + h / 2, z, a, .060, h, .018)); }
    B2.add(boxG, '#ffffff', M(-.030 - 3 * .056, .708, .024 * sin(3.3), 0, .050, .040, .021)); };
  const H = { flag: two(flag) }; for (const k in GRIPS) H['grip_' + k] = two(grip(GRIPS[k][4])); Object.assign(fx.held, H); for (const k in H) H[k].forEach((o) => o.layers.set(1));
}

/** a point that moves with a bone of somebody */
function on(f, bone, x, y, z, out) { const b = f.B[bone]; return out.set(x, y, z).applyQuaternion(b.quaternion).add(b.position).applyMatrix4(f.body.matrixWorld); }
function place(foe, name, out) {
  const deep = DEEP[foe.wild ? 'dado' : foe.id] || 1, g = GRIPS[name]; if (g) return on(foe, g[0], g[1], g[2], g[3] * deep, out);
  if (name[0] === 'h') return on(foe, 'head', name === 'headL' ? .08 : -.08, .21, -.03, out);
  foe.bonePos(name === 'topL' ? 'uarmL' : 'uarmR', out); out.y += .075 * foe.group.scale.y; return out;
}
/** a hand or a foot on the way from one hold to the next. u gets the height of the arc away from the wall */
function reach(f, foe, way, t, start, long, out) {
  let i = -1; while (i + 1 < way.length && t >= way[i + 1][0]) i++; const get = (n, q) => (n < 0 ? q.copy(start) : f.group.worldToLocal(place(foe, way[n][1], q))); get(i, out); const next = way[i + 1]; if (!next) return 0;
  const k = ease((t - next[0] + long) / long); if (k <= 0) return 0; get(i + 1, C); out.lerp(C, k); const a = sin(k * PI); out.z -= .13 * a; out.y += .05 * a; return a;
}
const dip = (t) => sin(clamp((t - 45) / 6) * PI); // one foot does not hold

/** the climber: hands and feet are where the holds are, and the body follows */
export function ascend(st, s, i, p, t) {
  const o = pOff(i); st.peak = st.peak || [0, 0]; st.peak[i] = 0; if (s[o + P.ST] !== ST.THROWING || s[o + P.KIND] !== KIND) return; const f = st.f[i], foe = st.f[1 - i], hit = throwHit[KIND], land = CLIMB.land, from = p.slice(); f.group.updateMatrixWorld(true);
  A.copy(foe.group.position); const away = f.group.worldToLocal(A).z, lift = f.D.lift || 0;
  f.group.worldToLocal(place(foe, 'topL', A)); f.group.worldToLocal(place(foe, 'topR', B)); let top = t < hit ? (A.y + B.y) / 2 : kept(st, i), y = 0; if (t < hit) (st.topY || (st.topY = [0, 0]))[i] = top; top = Math.max(1.2, top);
  for (let n = 1; n < RISE.length; n++) { const [t1, h1] = RISE[n], h0 = RISE[n - 1][1]; y = h0 + ((h1 ?? top) - h0) * ease((t - t1 + 9) / 9); if (t < t1) break; } y -= .06 * dip(t);
  if (t < hit) {
    const up = ease((t - 56) / 9); // the hips stay close to the wall, and swing from side to side below the hand that holds
    const wall = .47 + (-.02 - .47) * ease((t - 50) / 12), side = (t < 13 ? 0 : t < 26 ? -1 : t < 39 ? 1 : t < 52 ? -1 : 0), sw = (st.lean || (st.lean = [0, 0])); sw[i] += (side - sw[i]) * .18; const a = sw[i] * (1 - up);
    set(p, { px: .06 * a, py: -.16 * (1 - up) - .03, pz: away - wall, pp: .10 * (1 - up), pyw: .16 * a, pr: .10 * a, cp: .10 * (1 - up), cy: .22 * a, cr: -.16 * a, hp: -.42 * (1 - up), hy: 0, hr: -.10 * a, spin: 0, tip: 0, by: y, bz: 0, gl: .55, gr: .55, le: .55, re: .55, lr: .9, rr: .9, lb: 0, rb: 0, lq: 0, rq: 0, lfp: .15, rfp: .15, lfw: .55 * (1 - up) + .12, rfw: -.55 * (1 - up) - .12 });
    const hand = (k, way) => { A.set(k === 'l' ? .16 : -.16, 1.42, .40); reach(f, foe, way, t, A, 8, B); p[L[k + 'x']] = B.x; p[L[k + 'y']] = B.y - y - lift; p[L[k + 'z']] = B.z; };
    const foot = (k, way, z0) => { A.set(k === 'lf' ? .15 : -.17, 0, z0); const a2 = reach(f, foe, way, t, A, 9, B); if (k === 'rf') B.y -= .13 * dip(t); p[L[k + 'x']] = B.x; p[L[k + 'y']] = B.y - y + .085; p[L[k + 'z']] = B.z - (1 - up) * .05; p[L[k + 'p']] = .15 + .45 * a2; };
    hand('l', WAY.lh); hand('r', WAY.rh); foot('lf', WAY.lf, .20); foot('rf', WAY.rf, -.20);
    if (t > 58) { // let go, wobble, look round: nobody else up here
      const k = ease((t - 58) / 6), fl = ease((t - FLAG.out) / 5), dn = ease((t - FLAG.plant + 5) / 5), joy = ease((t - FLAG.plant - 2) / 6), low = ease((t - hit + 7) / 6), wob = (1 - .6 * fl) * sin(t * .55);
      toward(p, { lx: .58, ly: 1.36 + .16 * wob, lz: .08, rx: -.58, ry: 1.36 - .16 * wob, rz: .08, cr: .10 * wob, cp: .04, hp: .10, gl: .1, gr: .1, le: .2, re: .2, lr: 0, rr: 0 }, k);
      toward(p, { rx: -.10, ry: 1.72 - .92 * dn, rz: .34 + .14 * dn, cp: .34 * dn, py: -.05 - .16 * dn, hp: .20 * dn, gr: 1, re: .4, cr: 0 }, fl);
      toward(p, { lx: .30, ly: 1.98 + .05 * sin(t * .9), lz: .06, rx: -.30, ry: 1.98 - .05 * sin(t * .9), rz: .06, cp: -.12, py: -.01, hp: -.16, gl: 1, gr: 1, le: .3, re: .3, cr: 0 }, joy);
      toward(p, { lx: .24, ly: .90, lz: -.30, rx: -.24, ry: .90, rz: -.30, cp: .55, py: -.36, pz: away - .06, hp: -.10 }, low);
    }
    if (t < 6) for (let n = 0; n < p.length; n++) p[n] = from[n] + (p[n] - from[n]) * ease((t + 1) / 6);
  } else { // off the summit, once round, and down on both feet
    const n = land - hit, u = Math.min(n, t - hit) / n, tuck = sin(clamp(u * 1.15) * PI), k = ease((t - land) / 3), rise = ease((t - land - 4) / 7); y = top * (1 - u * u) + 1.25 * u * (1 - u);
    set(p, { px: 0, py: -.02 - .10 * tuck, pz: 0, pp: 0, pyw: 0, pr: 0, cp: .10 + .55 * tuck, cy: 0, cr: 0, hp: -.05, hy: 0, hr: 0, spin: 0, tip: u < 1 ? -ease(u) * PI * 2 : 0, by: u < 1 ? y : 0, bz: 0, lx: .20 + .16 * (1 - tuck), ly: 1.75 - .95 * tuck, lz: .15 + .25 * tuck, rx: -.20 - .16 * (1 - tuck), ry: 1.75 - .95 * tuck, rz: .15 + .25 * tuck, le: .3, re: .3, lr: .4, rr: .4, gl: .8, gr: .8, lfx: .14, rfx: -.14, lfy: .085 + .42 * tuck, rfy: .085 + .42 * tuck, lfz: .04 + .22 * tuck, rfz: -.04 + .22 * tuck, lfp: .4 * tuck, rfp: .4 * tuck, lfw: .2, rfw: -.2 });
    if (t >= land) { toward(p, { py: -.40, cp: .42, pp: .16, hp: -.30, lx: .46, ly: 1.05, lz: .10, rx: -.46, ry: 1.05, rz: .10, lfx: .20, rfx: -.20 }, k * (1 - rise)); const b = ease((t - land - 5) / 6); for (let q = 0; q < p.length; q++) p[q] += (from[q] - p[q]) * b; }
  }
  st.peak[i] = Math.max(0, p[L.by], t < hit ? top * ease((t - 34) / 16) : 0); // the camera leaves a little earlier than the climber
}
const kept = (st, i) => (st.topY ? st.topY[i] : 1.4);

/** the wall: turns round to see who is pulling at the shirt, and then has other worries */
export function wall(p, c, t) {
  const turn = ease((t - 1) / 7), k = ease((t - 6) / 8), load = clamp((t - 14) / 46), up = ease((t - 54) / 8), jolt = [18, 31, 42, 56, 64, 82].reduce((a, n) => a + (t >= n ? Math.exp(-(t - n) * .30) : 0), 0), push = ease((t - throwHit[KIND] + 7) / 6), w = sin(t * .25), w2 = sin(t * .41 + 1), a = .3 + .7 * load;
  set(p, { spin: -PI * turn * c.face, tip: 0, by: 0, bz: 0, pyw: 0, pr: .05 * w * a, pp: .06 * k + .05 * load, px: .035 * w * a, py: -.05 - .06 * load - .05 * jolt - .16 * push, pz: 0, cp: .10 * k + .06 * w2 * a + .05 * jolt, cy: .10 * w2 * a, cr: .11 * w * a, hp: -.30 * k * (1 - up) + .16 * up, hy: .28 * w2 * (1 - up), hr: .10 * w,
    lx: .40 + .14 * load, ly: 1.12 + .16 * w * a + .14 * up, lz: .20 + .10 * w2, rx: -.40 - .14 * load, ry: 1.12 - .16 * w * a + .14 * up, rz: .20 - .10 * w2, le: .4, re: .4, lr: -.6, rr: -.6, gl: 0, gr: 0, lfx: .19 + .05 * load, rfx: -.19 - .05 * load, lfz: .12 + .05 * w2 * a, rfz: -.10 + .05 * w * a, lfy: .085, rfy: .085, lfp: 0, rfp: 0, lfw: .25, rfw: -.25 });
}

/** the face that goes with it */
export const effort = (t) => (t < 60 ? 'angry' : t < throwHit[KIND] ? 'happy' : 'calm');

/** two claps with chalk on the hands before the first hold */
export function chalkUp(p, m, t) {
  const k = ease(t / 3) * (1 - ease((t - m.su + 8) / 4)), c = Math.abs(cos((t - 4) / 5 * PI / 2)); if (k > 0) toward(p, { pyw: -.2, cy: 0, cp: .10, py: -.10, hp: .06, lx: .025 + .15 * (1 - c), ly: 1.36, lz: .42, rx: -.025 - .15 * (1 - c), ry: 1.36, rz: .42, le: .7, re: .7, lr: .2, rr: .2, gl: 0, gr: 0 }, k);
}

function puff(fx, x, y, n, v = 1) { const T = fx.T; fx.burst(n, () => ({ x: x + (R() - .5) * .10, y: y + (R() - .5) * .08, z: .16 + R() * .12, vx: (R() - .5) * 1.5 * v, vy: (R() - .15) * 1.1 * v, drag: 3.4, tex: T.puff, s: .03 + R() * .03, ds: .20, r: R() * 6, life: .35 + R() * .25, col: pick(CHALK), a: .85, solid: .8 })); }
/** words fly as high as the climber does */
function say(fx, text, x, y, col, size) { fx.word(text, x, 1.7, col, size); const w = fx.words[fx.words.length - 1]; if (w) w.sp.position.y = y; }

export function summit(st, s, i, f, m, t, face, x, dt) {
  const fx = st.fx, H = fx.held, T = fx.T, o = pOff(i), a = m && m.anim; H.flag[i].visible = false; for (const k in GRIPS) H['grip_' + k][i].visible = false; if (f.id !== 'kremsnita') return;
  if (a === 'climb') { if (t < 14) { f.bonePos('handL', A); f.bonePos('handR', B); A.lerp(B, .5); if ((t === 4 || t === 10) && st.once(s, i)) puff(fx, A.x, A.y, 9, 1.3); else if (dt > 0 && R() < .35) puff(fx, A.x, A.y, 1, .5); } return; }
  if (s[o + P.ST] !== ST.THROWING || s[o + P.KIND] !== KIND) return; const foe = st.f[1 - i], u = s[o + P.T], hit = throwHit[KIND];
  for (const k in GRIPS) { const at = Object.values(WAY).flat().find((q) => q[1] === k)[0], q = ease((u - at + 9) / 4) * (1 - ease((u - hit) / 5)); if (q < .02) continue; const h = H['grip_' + k][i]; h.visible = true; place(foe, k, h.position); h.scale.setScalar(1.4 * q * (1 + .25 * sin(clamp((u - at + 9) / 7) * PI))); h.rotation.set(0, st.yaw[i] + PI, 0); }
  if (st.once(s, i)) {
    for (const [w, b] of [['lh', 'handL'], ['rh', 'handR'], ['lf', 'footL'], ['rf', 'footR']]) for (const [at] of WAY[w]) if (u === at) { f.bonePos(b, A); if (b[0] === 'h') puff(fx, A.x + face * .06, A.y - .03, 4, .8); else { fx.burst(4, () => ({ x: A.x, y: A.y - .05, z: .2, vx: -face * R() * 1.4, vy: .4 + R(), g: 7, tex: T.confetti, s: .012 + R() * .012, dr: 8, life: .5, col: pick(['#8d8478', '#c9bfae', '#5f584f']) })); st.shake = Math.max(st.shake, .035); } }
    const side = x - face * .85; if (u === 25) say(fx, '2000 M', side, 1.55, '#ffffff', .62); if (u === 40) say(fx, '5000 M', side, 2.0, '#cfe8ff', .68); if (u === 46) { f.bonePos('footR', A); fx.burst(9, () => ({ x: A.x, y: A.y, z: .2, vx: -face * R() * 1.6, vy: R() * .8, g: 8, tex: T.confetti, s: .014 + R() * .014, dr: 8, life: .6, col: pick(['#8d8478', '#c9bfae', '#5f584f']) })); } if (u === 58) say(fx, '8000 M', side, 2.45, '#9fd4ff', .74);
    if (u === FLAG.plant) { say(fx, 'SUMMIT!', x - face * 1.05, 2.95, '#ffd23f', 1.35); place(foe, 'headL', A); fx.add({ x: A.x, y: A.y, z: .3, tex: T.ring, s: .08, ds: 3, life: .22, col: '#ffffff', solid: .2 }); fx.burst(14, () => ({ x: A.x, y: A.y + .5, z: .2, vx: (R() - .5) * 4, vy: 1 + R() * 2.6, g: 4, drag: 1, tex: R() < .5 ? T.star : T.confetti, s: .035, dr: 6, life: .9, col: pick(['#ff3f4e', '#ffffff', '#2d6cdf', '#ffd23f']) })); st.shake = Math.max(st.shake, .10); st.punch = .4; for (const q of st.watch) q.joy = 2; }
    if (u === CLIMB.land) { fx.dust(x, 9, 1.1); st.shake = Math.max(st.shake, .08); }
  }
  // the flag comes out of a back pocket and stays where it was put, also when the mountain falls over
  if (u >= FLAG.out) { const q = H.flag[i], k = ease((u - FLAG.out) / 4) * (1 - ease((u - 124) / 7)), n = u - FLAG.plant, down = ease((n + 5) / 5); if (k > .02) { q.visible = true; f.bonePos('handR', A); on(foe, 'head', -.02, .20, .07, B); C.set(face * sin(.62), cos(.62), 0).multiplyScalar(.44); A.sub(C); A.z += .03; q.position.copy(A).lerp(B, down); const wob = n > 0 ? .22 * Math.exp(-n * .13) * sin(n * 1.1) : 0; let lean = -face * (.62 + wob); if (u >= hit) { C.set(0, 1, 0).applyQuaternion(foe.B.head.quaternion).transformDirection(foe.body.matrixWorld); lean = Math.atan2(-C.x, C.y) + lean * .4; } q.rotation.set(0, 0, lean); q.scale.set(1.15 * k, 1.15 * k, 1.15 * k * (.8 + .7 * sin(st.t * 13))); } }
}
