// The props and effects of Maho: a card game at three in the morning, a ball, and a very small electric car.
// Everything here is only drawing. The rules live in sim.js and roster.js.
import * as THREE from '../../vendor/three.js';
import { ST, G, P, J, pOff, jOff, throwHit, RIDE } from '../sim.js';
import { tipple } from './dojo.js';
const PI = Math.PI, R = Math.random, clamp = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, pick = (a) => a[R() * a.length | 0];
const LIME = '#9be33c', ORBS = ['#ff7a3c', '#5ec8ff', '#b98cff'], V = () => new THREE.Vector3(), A = V(), B = V();
/** how the car leans left and right while nobody in it is quite sober. u: frames */
export const swerve = (u) => .17 * Math.sin(u * .235);

export function garageGear(fx, mk, two, M, { boxG, sphG, cylG }) {
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  // the car drives along +x. Two seats, no roof, two round eyes
  const car = (B) => {
    const G2 = LIME, D = '#6fb422', K = '#20242c', W = '#f6f8f2', b = (c, x, y, z, w, h, l, rz = 0) => B.add(boxG, c, M(x, y, z, 0, w, h, l, 0, rz));
    b(K, 0, .17, 0, 1.86, .10, .84); b(G2, 0, .33, 0, 1.92, .26, .88); for (const s of [1, -1]) { b(G2, -.10, .50, s * .40, .98, .16, .08); b(D, -.10, .575, s * .40, .98, .02, .09); b(D, -.12, .36, s * .443, .62, .17, .012); b(K, .10, .44, s * .452, .11, .022, .012); }
    b(G2, .66, .50, 0, .56, .12, .84, -.10); b(W, .67, .565, 0, .57, .014, .20, -.10); b(G2, -.72, .50, 0, .42, .18, .84, .06); b(K, -.40, .60, 0, .10, .38, .62, .12); b(K, -.40, .82, 0, .08, .13, .24, .12);
    b(K, .36, .72, 0, .025, .32, .74, .42); b('#bfe6f2', .368, .725, 0, .020, .26, .68, .42); for (const s of [1, -1]) { B.add(sphG, W, M(.925, .43, s * .27, 0, .055, .085, .085)); B.add(sphG, '#23262e', M(.968, .43, s * .26, 0, .022, .040, .040)); b('#e23b2e', -.955, .44, s * .32, .03, .07, .12); B.add(sphG, G2, M(.30, .66, s * .50, 0, .05, .045, .065)); }
    b(K, .965, .28, 0, .03, .06, .46); b(W, .985, .28, 0, .012, .075, .20); b('#2f6fc4', .988, .28, -.085, .012, .075, .03); b(W, -.965, .30, 0, .012, .075, .22);
    for (const [x, y, w, r] of [[-.60, .37, .13, .9], [-.545, .335, .10, 0], [-.50, .30, .13, .9]]) b(W, x, y, .445, w, .030, .012, r); // a lightning bolt on the side
    for (const x of [.60, -.60]) for (const s of [1, -1]) B.add(cylG, D, M(x, .24, s * .425, 0, .235, .05, .235, PI / 2));
    B.add(new THREE.TorusGeometry(.125, .018, 6, 18), K, M(.20, .72, 0, 0, 1, 1, 1, 0, 0).multiply(M(0, 0, 0, PI / 2, 1, 1, 1, -.35)));
  };
  const axle = (B) => { for (const s of [1, -1]) { const z = s * .42; B.add(cylG, '#20242c', M(0, 0, z, 0, .185, .13, .185, PI / 2)); B.add(cylG, '#dfe5ea', M(0, 0, z + s * .062, 0, .115, .016, .115, PI / 2)); for (let i = 0; i < 3; i++) B.add(boxG, '#7d8894', M(0, 0, z + s * .072, 0, .21, .030, .012, 0, i * PI / 3)); } };
  const wheel = (B) => { B.add(cylG, '#20242c', M(0, 0, 0, 0, .185, .13, .185, PI / 2)); for (const s of [1, -1]) { B.add(cylG, '#dfe5ea', M(0, 0, s * .062, 0, .115, .016, .115, PI / 2)); for (let i = 0; i < 3; i++) B.add(boxG, '#7d8894', M(0, 0, s * .072, 0, .21, .030, .012, 0, i * PI / 3)); } };
  const bag = (B) => { B.add(sphG, '#fbfcff', M(0, 0, 0, 0, .25, .25, .25)); B.add(cylG, '#d3dbea', M(.0, 0, .246, 0, .07, .012, .07, PI / 2)); };
  const beer = (B) => { B.add(cylG, '#6d3f16', M(0, 0, 0, 0, .036, .15, .036)); B.add(sphG, '#6d3f16', M(0, .072, 0, 0, .036, .030, .036)); B.add(cylG, '#6d3f16', M(0, .125, 0, 0, .0145, .08, .0145)); B.add(cylG, '#f3e6c4', M(0, -.005, 0, 0, .0375, .075, .0375)); B.add(cylG, LIME, M(0, .0, 0, 0, .038, .022, .038)); };
  // the card he needed. Our own game: a sun, a hill and something with wings
  const card = (B) => { const b = (c, x, y, z, w, h, t = .004, rz = 0) => B.add(boxG, c, M(x, y, z, 0, w, h, t, 0, rz)); b('#17131f', 0, 0, 0, .25, .35, .010); for (const s of [1, -1]) { b('#ff8a3c', 0, 0, s * .006, .225, .325); b('#ffe2a6', 0, .140, s * .009, .195, .030); b('#3b1f52', 0, .045, s * .009, .195, .145); b('#ff5a4a', 0, .040, s * .012, .050, .060, .004, .785); b('#ffd23f', -.045, .062, s * .012, .070, .022, .004, -.5); b('#ffd23f', .045, .062, s * .012, .070, .022, .004, .5); b('#ffe2a6', 0, -.090, s * .009, .195, .105); for (let i = 0; i < 3; i++) b('#8a6a4a', -.012 * i, -.060 - i * .028, s * .012, .165 - .024 * i, .008); } };
  const orb = (c) => (B) => { B.add(sphG, c, M(0, 0, 0, 0, .042, .042, .042)); B.add(sphG, '#ffffff', M(-.012, .014, .030, 0, .014, .014, .010)); };
  const pad = (B) => { B.add(boxG, '#15161b', M(0, 0, 0, 0, .23, .15, .014)); ORBS.forEach((c, i) => B.add(sphG, c, M(-.045 + i * .045, 0, .008, 0, .016, .016, .004))); B.add(boxG, '#33265a', M(0, 0, -.009, 0, .21, .13, .003)); for (let i = 0; i < 4; i++) B.add(boxG, ['#ff8a3c', '#5ec8ff', '#b98cff', '#ffe2a6'][i], M(-.072 + i * .048, -.030, -.012, 0, .036, .050, .003)); B.add(boxG, '#ff5a4a', M(.03, .032, -.012, 0, .05, .045, .003)); };
  // a small dragon, more proud than dangerous. It flies along +x
  const dragon = (B) => { const C = '#ff5a3c', Y = '#ffd98a', s = (c, x, y, z, a, b, d, rz = 0) => B.add(sphG, c, M(x, y, z, 0, a, b, d, 0, rz)); s(C, 0, 0, 0, .20, .15, .14); s(Y, .03, -.055, 0, .155, .105, .115); s(C, .19, .12, 0, .10, .13, .085, -.6); s(C, .29, .22, 0, .125, .105, .105); s('#ff7a55', .40, .185, 0, .085, .060, .078); s('#5a1420', .468, .205, .030, .012, .012, .014); s('#5a1420', .468, .205, -.030, .012, .012, .014); for (const q of [1, -1]) { s('#ffffff', .345, .262, q * .070, .036, .046, .034); s('#201018', .362, .262, q * .090, .018, .028, .020); s(Y, .22, .345, q * .055, .055, .020, .018, -.75); s(C, .05, -.150, q * .085, .045, .070, .040, .4); }
    for (let i = 0; i < 6; i++) { const k = i / 5; s(i % 2 ? '#ff7a55' : C, -.18 - .27 * k, .01 + .10 * k * k, 0, .095 * (1 - .75 * k), .085 * (1 - .75 * k), .080 * (1 - .75 * k)); } s(Y, -.50, .13, 0, .050, .045, .020, .6); for (let i = 0; i < 4; i++) s(Y, .10 - i * .11, .165 - i * .022, 0, .028, .045, .014, .3); };
  const wing = (B) => { for (let i = 0; i < 4; i++) { const a = .15 + i * .42; B.add(sphG, i % 2 ? '#ffb65a' : '#ff9a4a', M(-.06 - .11 * Math.sin(a), .0, .17 + .10 * Math.cos(a), a, .055, .012, .20 - i * .018)); } B.add(cylG, '#d8402c', M(.0, .006, .18, 0, .014, .36, .014, PI / 2)); };
  const kids = (n, f) => Array.from({ length: n }, () => mk(f));
  Object.assign(fx.held, { car: two(car), axleF: two(axle), axleB: two(axle), wheel: two(wheel), bag: two(bag), beer: two(beer), card: two(card), pad: two(pad), orbA: two(orb(ORBS[0])), orbB: two(orb(ORBS[1])), orbC: two(orb(ORBS[2])), rock: [0, 1].map((i) => { const q = fx.proj[i].ball.clone(); fx.proj[i].ball.parent.add(q); return q; }) });
  for (const k of ['card', 'pad', 'orbA', 'orbB', 'orbC']) fx.held[k].forEach((q) => { q.material = flat; q.castShadow = false; });
  fx.proj.forEach((q) => { q.three = q.ball.clone(); q.ball.parent.add(q.three); const d = q.dragon = mk(dragon); d.material = flat; const w = [mk(wing), mk(wing)]; w.forEach((o, i) => { o.material = flat; o.visible = true; o.layers.set(1); o.scale.z = i ? -1 : 1; o.position.set(-.02, .09, i ? -.06 : .06); d.add(o); }); });
}
export const GARAGE = ['car', 'axleF', 'axleB', 'wheel', 'bag', 'beer', 'card', 'pad', 'orbA', 'orbB', 'orbC', 'rock'];

/** what is in the air: the dragon beats its wings, the ball turns backwards like a good shot does */
export function airborne(st, kind, w, px, py, d, age, dt) {
  const fx = st.fx, T = fx.T, t = st.t;
  if (kind === 'three') { w.scale.setScalar(1.08); w.position.set(px, Math.max(.14, py), .05); w.rotation.set(.4, 0, t * d * 9); if (dt > 0 && age % 3 === 0) fx.add({ x: px, y: py, z: 0, tex: T.ring, s: .05, ds: .10, life: .30, col: '#ffe1b0', a: .55, solid: .2 }); return; }
  const k = ease(age / 9), f = Math.sin(t * 17); w.position.set(px, py + .07 * Math.sin(t * 7) + .03 * f, .08); w.rotation.set(0, d > 0 ? -.35 : PI + .35, .10 * Math.sin(t * 7 + 1)); w.scale.setScalar(.25 + .95 * k); w.children[0].rotation.x = -.35 - .75 * f; w.children[1].rotation.x = .35 + .75 * f;
  if (dt > 0) { fx.add({ x: px + d * .55, y: py + .20 + (R() - .5) * .05, z: .12, vx: d * (2.4 + R() * 1.6), vy: (R() - .4) * .8, drag: 3, tex: T.puff, s: .035 + R() * .03, ds: .30, r: R() * 6, life: .22 + R() * .1, col: pick(['#ffd23f', '#ff9f1c', '#ff6a3c']), solid: .5, a: .9 }); if (R() < .5) fx.add({ x: px - d * .4, y: py + (R() - .5) * .3, z: .05, vx: -d, tex: T.star, s: .05, dr: 4, life: .3, col: pick(ORBS), solid: .2 }); }
}

export function garage(st, s, i, f, m, t, face, x, dt) {
  const fx = st.fx, H = fx.held, T = fx.T, o = pOff(i), e = pOff(1 - i), a = m && m.anim, sid = s[o + P.ST], kind = s[o + P.KIND], yaw = st.yaw[i]; for (const k of GARAGE) H[k][i].visible = false; if (f.id !== 'maho') return;
  const ex = s[e] / 1000;
  // the tablet: before the fight, after the fight, and whenever nobody hits him
  const hello = sid === ST.INTRO && s[G.ROUND] === 1 && s[o + P.T] < 104, q0 = s[o + P.T]; if (f.measuring > .25 && (sid === ST.WIN || hello || sid === ST.IDLE)) { const k = clamp((f.measuring - .25) * 3) * (hello ? ease((104 - q0) / 8) : 1), q = H.pad[i]; f.bonePos('handL', A); f.bonePos('handR', B); q.visible = k > .02; A.lerp(B, Math.min(.5, .11 / (A.distanceTo(B) + .01))); q.position.set(A.x, A.y + .05, A.z + .02); q.rotation.set(-.55, yaw, 0, 'YXZ'); q.scale.setScalar(1.15 * k); if (sid !== ST.IDLE && q0 % 26 === 13 && q0 < 60 && st.once(s, i)) { f.bonePos('head', B); for (let n = 0; n < 3; n++) fx.add({ x: q.position.x + (R() - .5) * .2, y: q.position.y + .08, z: q.position.z + .1, vx: (R() - .5) * .6, vy: .10 + R() * .25, tex: T.star, s: .035, life: .5, col: pick(ORBS), solid: .2 }); } }
  if (sid === ST.WIN && q0 === 64 && st.once(s, i)) fx.word('ONE MORE GAME!', x - face * 1.05, 1.60, LIME, 1.0);
  if (a === 'topdeck') { // three lights around the hand, one card, and it is the right one
    const u = t / m.su, c = H.card[i]; f.bonePos('handR', A);
    if (t < m.su) { f.bonePos('handL', B); ['orbA', 'orbB', 'orbC'].forEach((k, n) => { const on = ease((t - n * 3) / 3), w = t * .30 + n * 2.09, q = H[k][i]; if (on < .02) return; const go = ease((u - .72) / .28); q.visible = true; q.position.set(B.x + Math.cos(w) * .19 * (1 - go) + (A.x - B.x) * go, B.y + .16 + Math.sin(w) * .10 * (1 - go) + (A.y - B.y) * go, B.z + .12); q.scale.setScalar(on * (1 - .5 * go) * 1.25); }); }
    if (t < m.su + 3) { const k = ease((t - 3) / 5) * (t >= m.su ? 1.25 : .9); if (k > .02) { c.visible = true; c.position.set(A.x, A.y + .15 + .10 * ease((t - 6) / 4) * (t < m.su ? 1 : 0), A.z + .06); c.rotation.set(0, yaw * .45 + (1 - ease(t / 9)) * PI * 2, -face * .12); c.scale.setScalar(k); } }
    if (t === 5 && st.once(s, i)) fx.word('TOP DECK!', x - face * .45, 1.95, '#ffcf8a', .95); if (t === m.su && st.once(s, i)) { fx.add({ x: A.x + face * .2, y: A.y, z: .3, tex: T.flare, s: .22, ds: 2.4, life: .2, col: '#fff1c2', solid: 0 }); fx.burst(10, () => ({ x: A.x + face * .1, y: A.y + .1, z: .2, vx: face * R() * 2.5, vy: (R() - .4) * 2.5, g: 2, tex: T.star, s: .06, dr: 5, life: .45, col: pick(ORBS), solid: .2 })); } return;
  }
  if (a === 'stepback') { if (t < m.su) { const q = H.rock[i], up = ease((t - m.su * .45) / (m.su * .5)); f.bonePos('handR', A); f.bonePos('handL', B); q.visible = true; q.position.set(A.x + (B.x - A.x) * (.5 - .3 * up), (A.y + B.y) / 2 + .06 + .07 * up, (A.z + B.z) / 2 + .03); q.rotation.set(.3, yaw, 0); q.scale.setScalar(1.04); if (t > 3 && t < 10 && dt > 0) fx.dust(x + face * .25, 1, .9, face); } if (t === m.su && st.once(s, i)) fx.word('FROM DOWNTOWN!', x - face * 1.0, 1.75, '#ff9a4a', 1.0); return; }

  const ride = sid === ST.THROWING && kind === 8; if (a !== 'joyride' && !ride) return;
  const u = !ride && t === 0 ? 44 - s[G.FLASH] : 44, end = ride ? 118 : m.su + m.ac + 12, hit = throwHit[8]; f.bonePos('head', A);
  if (u < 24 && !ride) { const q = H.beer[i], k = ease(u / 5) * (1 - ease((u - 19) / 4)); f.bonePos('handR', B); q.visible = k > .03; q.position.set(B.x + (A.x + face * .20 - B.x) * .45, B.y + .03 + (A.y + .10 - B.y) * .45, B.z + (A.z + .05 - B.z) * .45); q.rotation.set(0, yaw, 0, 'YXZ'); q.rotateX(-1.9 * ease((u - 3) / 5)); q.scale.setScalar(1.25 * k); if (u === 18 && st.once(s, i)) { fx.word('HIC!', x + face * 1.10, 1.66, '#d9ec8a', .85); tipple(fx, x, i, 1); } return; }
  if (u === 26 && st.once(s, i)) { fx.dust(x + .4, 10, 1.4); fx.dust(x - .4, 10, 1.4); fx.word('BEEP BEEP!', x + face * 1.15, 1.78, LIME, .95); }
  const on = ride ? 1 : ease((u - 26) / 7), gone = ease((t - end) / 7), car = H.car[i], brake = ride ? ease((t - RIDE.brake) / 5) * (1 - ease((t - hit - 2) / 8)) : 0, roll = ride ? (t < hit ? 1 : 0) : t > 0 && t < m.su + m.ac ? 1 : 0, sw = u < 44 ? 0 : ride ? (t < RIDE.brake ? swerve(t + 30) : swerve(RIDE.brake + 30) * (1 - brake)) : t < m.su + m.ac ? swerve(t) : 0;
  if (ride && t === hit - 13 && st.once(s, i)) { fx.word('SCREEEECH!', x - face * .55, 1.35, '#ffffff', 1.05); }
  if (gone < .98) {
    const hop = roll ? .018 * Math.abs(Math.sin(t * .9)) : 0, cx = x + face * .10, k = (.35 + .65 * on) * (1 - gone), y0 = hop - .5 * (1 - on), ry = yaw - PI / 2 + sw; const put = (q, lx, ly, spin = 0) => { q.visible = true; q.position.set(cx + Math.cos(ry) * lx * k, y0 + (ly - .10 * brake * Math.sign(lx) * (ly > .3 ? 0 : 0)) * k, -Math.sin(ry) * lx * k); q.rotation.set(0, ry, 0, 'YXZ'); if (spin) q.rotateZ(spin); q.scale.setScalar(k); };
    put(car, 0, 0); car.rotateZ(-.13 * brake); car.rotateX(roll ? sw * .35 : 0); car.position.y += .02 * brake; const turn = -(ride ? t : t + 20) * (roll ? .9 : 0); put(H.axleF[i], .60, .185, turn); const lost = ride && t > hit + 10; put(H.axleB[i], -.60, .185, turn);
    if (roll && dt > 0) { fx.dust(cx - face * .95, 1, 1.1, -face); if (R() < .75) fx.add({ x: cx - face * (.9 + R() * .5), y: .15 + R() * .8, z: (R() - .5) * .8, vx: -face * 3, tex: T.line, s: .40, sx: 1.8, r: face > 0 ? 0 : PI, life: .16, col: pick(['#ffffff', '#d8ff9a']), solid: 0, a: .8 }); if (R() < .35) fx.add({ x: cx - face * .9, y: .3 + R() * .2, z: .4, vx: -face * 2, vy: R(), tex: T.zig, s: .06, life: .22, col: '#d8ff6a', solid: .1 }); }
    if (brake > .2 && t < hit + 2 && dt > 0) for (let n = 0; n < 2; n++) fx.add({ x: cx + face * (n ? .55 : -.6), y: .06, z: .35, vx: face * 1.4, vy: .5 + R() * .5, drag: 2, tex: T.puff, s: .08, ds: .55, r: R() * 6, life: .45, col: '#d5d9e2', a: .6 });
    if (lost) { const v = t - hit - 10, w = H.wheel[i]; w.visible = true; w.position.set(cx + face * (.9 + v * .055), .185 + .16 * Math.abs(Math.sin(v * .22)) * Math.max(0, 1 - v / 30), .62); w.rotation.set(0, 0, -face * v * .30); w.scale.setScalar(1); }
  }
  if (gone > 0 && t === end + 1 && st.once(s, i)) { fx.dust(x - .4, 9, 1.5); fx.dust(x + .5, 9, 1.5); }
  if (!ride) { if (t === 3 && st.once(s, i)) fx.word('bzzzzzz...', x - face * .85, 1.45, '#d8ff9a', .8); if (t === m.su + m.ac + 1 && s[e + P.ST] === ST.BLOCK && st.once(s, i)) { fx.word('BONK!', x + face * .9, 1.6, '#ffffff', .9); st.shake = Math.max(st.shake, .15); } return; }
  if (dt > 0 && t < RIDE.brake && R() < .10) tipple(fx, x, i);
  if (t === 9 && st.once(s, i)) fx.word('GET OFF!', x - face * .35, 1.60, '#ffffff', .85); if (t === 30 && st.once(s, i)) fx.word('AAAAAAH!', ex + face * .30, 1.98, '#ffcf8a', 1.0); if (t === 50 && st.once(s, i)) { fx.word('HIC!', x - face * .55, 1.60, '#d9ec8a', .9); tipple(fx, x, i, 1); }
  if (t < RIDE.brake && t % 17 === 6 && st.once(s, i)) { st.arena.startle(x); st.shake = Math.max(st.shake, .10); fx.dust(x + face * .8, 4, 1.1, face); }
  if (t === hit && st.once(s, i)) { fx.word('WHEEEE!', ex + face * .4, 1.95, '#ffd23f', 1.35); st.shake = Math.max(st.shake, .34); for (const w of st.watch) w.joy = 2; }
  const pop = t - hit - 5; if (pop >= 0 && gone < .98) { const q = H.bag[i], k = ease(pop / 2.5) * (1.25 - .25 * ease(pop / 6)) * (1 - .55 * ease((pop - 13) / 12)); q.visible = true; q.position.set(x + face * .33, 1.02 - .22 * ease((pop - 13) / 12), .14); q.rotation.set(0, 0, 0); q.scale.set(k, k * (1 - .35 * ease((pop - 13) / 12)), k); if (pop === 0 && st.once(s, i)) { fx.word('POFF!', x - face * .55, 1.72, '#ffffff', 1.35); fx.burst(9, () => ({ x: x + face * .3, y: 1.05, z: .3, vx: (R() - .5) * 3, vy: R() * 2, drag: 2, tex: T.puff, s: .07, ds: .3, life: .5, col: '#ffffff', a: .8 })); } }
  if (t === hit + 21 && st.once(s, i)) fx.word('BATTERY 1%', x - face * .85, 1.32, '#ff6a5e', .95);
}
