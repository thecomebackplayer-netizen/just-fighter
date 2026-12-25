// Zula: a deck of cards, three goblins, a very firm "no", and a 3D printer that is nearly finished.
// Poses, props and effects of one fighter. Everything here is only drawing. The rules live in sim.js and roster.js.
import * as THREE from '../../vendor/three.js';
import { ST, G, P, J, pOff, jOff, throwHit } from '../sim.js';
import { L } from './fighter.js';
import { cv } from './arena.js';
const PI = Math.PI, R = Math.random, sin = Math.sin, cos = Math.cos, clamp = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - (1 - clamp(x)) ** 3, pick = (a) => a[R() * a.length | 0];
const FIL = '#ff8a1f', FIL2 = '#e06c0c', BLUE = '#4aa8ff', RED = '#ff5a3c', GOB = '#7fb63a', MANA = ['#fff3cf', '#4aa8ff', '#5a4a6a', '#ff5a3c', '#5fbf5a'], V = () => new THREE.Vector3(), A = V(), B2 = V(), C = V();

// ---------------------------------------------------------------- the print
const START = 14, DONE = 86, RINGS = 34, TOP = 1.47; // frames of the scene, layers, and how high they reach
/** how much of the opponent is plastic by now */
const printed = (t) => clamp((t - START) / (DONE - START));
/** where the nozzle is, from side to side */
const nozzle = (t) => t < DONE + 3 ? .34 * sin(t * .52) : .30 * sin(t * 1.9) + .08 * sin(t * 4.1);

// ---------------------------------------------------------------- poses. x towards their left, y up, z forward
const to = (p, k, q) => { if (k > 0) for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; };
const CALM = { pyw: 0, cy: 0, hy: 0, cr: 0, hr: 0 };
const FAN = { rx: -.13, ry: 1.36, rz: .36, re: .5, rr: .1, gr: .7 };
/** cards run from one hand into the other */
export function shuffle(p, T, k) { const a = .5 + .5 * sin(T * .085); to(p, k, { ...CALM, lx: .12, ly: 1.12 - .02 * a, lz: .36, le: .3, lr: -1.1, gl: .35, rx: -.13 + .03 * a, ry: 1.20 + .26 * a, rz: .38, re: .4, rr: -.4, gr: .5, hp: .20 - .12 * a, hy: .05, cp: .05, py: -.03, mt: 1 }); }
/** Zula won. First the cards on the table, then the print is ready too */
export function wonGame(p, t) {
  const show = ease((t - 18) / 9), cup = ease((t - 58) / 12), nod = .05 * sin(t * .14);
  to(p, 1, { ...CALM, lx: .25, ly: .98, lz: .04, le: .8, gl: .6, rx: -.16 - .32 * show, ry: 1.24 + .10 * show, rz: .38 - .06 * show, re: .5, rr: .1 - .9 * show, gr: .7, hp: .22 - .22 * show + nod, hr: .10 * show, cp: -.02 - .05 * show, py: -.02, lfx: .13, rfx: -.13, lfz: .06, rfz: -.05, mt: 1 });
  to(p, cup, { lx: .30, ly: 1.70 + .02 * sin(t * .10), lz: .34, le: .3, lr: -.4, gl: .7, hy: .16, hp: -.10, cp: -.09 });
}
/** the phone comes out, a finger on "print", and a glance upwards */
export function slicing(p, u) {
  const k = ease(u / 6), up = ease((u - 31) / 8), tap = Math.max(0, sin((u - 8) * .75)) * (u > 8 && u < 30 ? 1 : 0);
  to(p, k, { ...CALM, lx: .07 + .12 * up, ly: 1.34 - .12 * up, lz: .38, le: .5, lr: -.2, gl: .5, rx: -.05 - .25 * up, ry: 1.36 - .02 * tap + .62 * up, rz: .40 + .04 * tap - .16 * up, re: .7 - .4 * up, rr: .3, gr: .35, hp: .20 - .40 * up, hy: 0, cp: .05 - .10 * up, py: -.03, pyw: -.05 });
}
/** all three moves. True when it was one of them */
export function zulaMove(p, base, c, t) {
  const m = c.m, a = m.anim, { su, ac, rc } = m, back = ease((t - su - ac - rc * .45) / (rc * .55));
  if (a === 'tokens') { // look at it, kiss it goodbye, slam it on the ground
    const up = ease(t / 6), slam = clamp((t - su + 6) / 6) ** 2; to(p, up * (1 - back), { ...CALM, rx: -.20 + .10 * slam, ry: 1.74 - 1.22 * slam, rz: .22 + .48 * slam, re: .7 - .5 * slam, rr: -.2 + .8 * slam, gr: .4 - .4 * slam, lx: .30 + .12 * slam, ly: 1.10 + .10 * slam, lz: .20 - .34 * slam, le: .5, gl: .3, cp: -.08 + .72 * slam, cy: -.35 + .75 * slam, hp: -.10 - .38 * slam, py: -.04 - .24 * slam, pz: .10 * slam, lfz: .30 + .16 * slam, rfz: -.26 - .08 * slam, rfp: .3 + .6 * slam, rfy: .10 + .06 * slam }); return true; }
  if (a === 'counterspell') { // one palm says no. The eyes never leave the cards
    const k = ease((t + 1) / 4) * (1 - back), push = ease((t - su - m.late) / 4) * (1 - ease((t - su - ac) / 6)); to(p, k, { ...CALM, ...FAN, lx: .10, ly: 1.42, lz: .62 + .14 * push, le: .1, lr: .2, lb: -1.15, gl: -.12, hp: .20 - .10 * push, hy: -.20, hr: -.05, cp: .02 + .12 * push, cy: -.30 - .20 * push, pyw: -.25, py: -.05 - .05 * push, pz: .08 * push, lfz: .28 + .10 * push }); return true; }
  if (a === 'print') { // down it comes. Then, if nobody stood there, a look at the ceiling
    const dn = clamp((t - su + 6) / 5) ** 2, miss = ease((t - su - ac - 2) / 6) * (1 - back); to(p, 1 - back, { ...CALM, lx: .19, ly: 1.22, lz: .38, le: .5, gl: .5, rx: -.30 + .12 * dn, ry: 1.98 - .82 * dn, rz: .24 + .42 * dn, re: .3, gr: .35, hp: -.20 + .26 * dn, cp: -.05 + .25 * dn, py: -.03 - .10 * dn, lfz: .26, rfz: -.24 }); to(p, miss, { rx: -.05, ry: 1.58, rz: .24, re: 1, rr: -.4, gr: .05, hp: .30, hr: .08, cp: .12 }); return true; }
  return false;
}
/** watching a print: phone, chin, a nod, and then both hands on the head */
export function watching(p, base, c, t) {
  const hit = throwHit[9], look = ease((t - 10) / 8), lean = ease((t - 40) / 14) * (1 - ease((t - 84) / 4)), oh = ease((t - 88) / 5), pop = out((t - hit + 1) / 4) * (1 - ease((t - hit - 8) / 5)), shrug = ease((t - hit - 9) / 5), end = ease((t - 136) / 8), n = .05 * sin(t * .22);
  to(p, 1, { ...CALM, rx: -.10, ry: 1.16, rz: .60, re: .3, gr: .35, lx: .19, ly: 1.22, lz: .38, le: .5, gl: .5, cp: .16, py: -.08, lfx: .15, rfx: -.15, lfz: .22, rfz: -.20 });
  to(p, look, { rx: -.03, ry: 1.47, rz: .23, re: .9, rr: .1, gr: .7, lx: .11, ly: 1.20, lz: .32, cp: .0, hp: .05 + n, py: -.02 }); // a hand on the chin: very nice
  to(p, lean, { pz: .10, cp: .30, hp: -.18 + n, py: -.10, lfz: .34, lx: .26, ly: 1.04, lz: .02, le: .8, rx: -.04, ry: 1.40, rz: .40, re: .6 }); // closer
  to(p, oh, { pz: -.03, lx: .19, ly: 1.70, lz: .12, le: 1.2, lr: -.6, gl: .15, rx: -.19, ry: 1.70, rz: .12, re: 1.2, rr: -.6, gr: .15, cp: -.12, hp: -.06, hr: .10 * sin(t * .5), py: -.04 }); // no, no, no, no
  to(p, pop, { pz: -.18, cp: -.22, cy: .3, lx: .05, ly: 1.62, lz: .36, le: .3, rx: -.05, ry: 1.54, rz: .38, re: .3, gl: .1, gr: .1, hp: .30, lfz: .34, rfz: -.34 });
  to(p, shrug, { pz: 0, cp: .02, cr: .05, lx: .50, ly: 1.24, lz: .28, le: .1, lr: -1.5, gl: .05, rx: -.50, ry: 1.24, rz: .28, re: .1, rr: -1.5, gr: .05, hp: .02, hr: .26, hy: 0, py: -.02 }); // it happens
  if (end > 0) for (let i = 0; i < p.length; i++) p[i] += (base[i] - p[i]) * end;
}
/** being printed: arms at the sides, only the head can still move, and it follows the nozzle */
export function inPrint(p, c, t) {
  const k = ease(t / 5), n = nozzle(t), stuck = ease((t - 30) / 12), up = ease((t - DONE) / 6), duck = ease(t / 3) * (1 - ease((t - 6) / 8)), w = sin(t * .8) * (1 - stuck * .7);
  to(p, k, { ...CALM, pp: 0, pr: 0, px: .015 * w, pz: 0, py: -.03 - .14 * duck, cp: .02 + .20 * duck, cr: .05 * w, cy: .10 * w, hp: .16 - .34 * up + .10 * duck, hy: c.face * n * -1.2, hr: .10 * w, lx: .19, ly: .90 + .05 * w, lz: .03, rx: -.19, ry: .90 - .05 * w, rz: .03, le: -.45, re: -.45, lr: .2, rr: .2, gl: .2, gr: .2, lfx: .10, rfx: -.10, lfz: .02, rfz: -.02, lfy: .088, rfy: .088, lfp: 0, rfp: 0, lfw: .1, rfw: -.1 });
}

// ---------------------------------------------------------------- props
/** the shape that comes out of the printer: feet together, wide in the shoulders, a bit like a skittle */
const wide = (y) => { const k = [[0, .30], [.05, .27], [.45, .235], [.85, .285], [1.15, .325], [1.36, .315], [1.47, .20]]; for (let i = 1; i < k.length; i++) if (y <= k[i][0]) { const u = (y - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = u * u * (3 - 2 * u); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * e; } return .20; };
export function printerGear(fx, mk, two, M, { boxG, sphG, cylG }) {
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), b = (B, c, x, y, z, w, h, d, rz = 0) => B.add(boxG, c, M(x, y, z, 0, w, h, d, 0, rz));
  const back = (B, x, y, z, rz) => { b(B, '#2b2140', x, y, z, .105, .150, .006, rz); b(B, '#c08be8', x, y, z - .004, .085, .130, .004, rz); b(B, '#2b2140', x, y, z - .007, .040, .040, .004, rz + .785); };
  const face = (B, x, y, z, rz, i) => { const s = sin(rz), c = cos(rz), at = (u, v) => [x + u * c - v * s, y + u * s + v * c]; b(B, MANA[i], x, y, z + .004, .092, .136, .004, rz); let q = at(0, .026); b(B, '#fff8e6', q[0], q[1], z + .007, .074, .054, .003, rz); B.add(sphG, MANA[(i + 2) % 5], M(q[0], q[1], z + .009, 0, .018, .018, .004)); q = at(0, -.036); b(B, '#fff8e6', q[0], q[1], z + .007, .074, .036, .003, rz); };
  const fan = (B) => { for (let i = 0; i < 5; i++) { const a = (2 - i) * .27, x = -sin(a) * .13, y = cos(a) * .13 - .05, z = i * .009; back(B, x, y, z, a); face(B, x, y, z, a, i); } };
  // our own card: red, a small green nose, and a lot of confidence
  const goblin = (B) => { for (const s of [1, -1]) { const f = (c, x, y, w, h, o, rz = 0) => b(B, c, x, y, s * o, w, h, .004, rz); if (s > 0) b(B, '#1c1220', 0, 0, 0, .25, .35, .010); f(RED, 0, 0, .225, .325, .006); f('#ffe2c4', 0, .140, .195, .030, .009); f('#5a1c1c', 0, .045, .195, .145, .009); f(GOB, 0, .038, .070, .062, .012); f(GOB, .055, .050, .062, .020, .012, .3); f(GOB, -.055, .050, .062, .020, .012, -.3); f('#ffffff', .016, .048, .016, .016, .015); f('#ffffff', -.016, .048, .016, .016, .015); f('#ffe2c4', 0, -.090, .195, .105, .009); for (let i = 0; i < 3; i++) f('#8a5a4a', -.012 * i, -.060 - i * .028, .165 - .024 * i, .008, .012); } };
  const leaf = (B) => { back(B, 0, 0, 0, 0); face(B, 0, 0, 0, 0, 3); };
  const deck = (B) => { b(B, '#2b2140', 0, 0, 0, .110, .046, .150); b(B, '#c08be8', 0, .025, 0, .096, .004, .136); for (let i = 0; i < 3; i++) b(B, '#f6eede', 0, -.014 + i * .014, 0, .113, .004, .146); };
  // a small orange cup, printed upright, with one string that nobody noticed
  const cup = (B) => { const t = (y, r) => B.add(new THREE.TorusGeometry(1, .16, 5, 18), y * 100 % 2 < 1 ? FIL : FIL2, M(0, y, 0, 0, r, r, r * .8, PI / 2)); [[0, .055], [.014, .052], [.028, .030], [.042, .017], [.056, .015], [.070, .018], [.084, .036], [.098, .050], [.112, .058], [.126, .063], [.140, .066], [.154, .068], [.168, .069]].forEach(([y, r]) => t(y, r)); B.add(cylG, FIL2, M(0, .085, 0, 0, .040, .015, .040)); B.add(sphG, '#c9570a', M(0, .150, 0, 0, .058, .010, .058)); for (const s of [1, -1]) B.add(new THREE.TorusGeometry(.030, .0085, 5, 12), FIL, M(s * .082, .130, 0, 0, 1, 1, 1)); };
  // the printer: a slab, two posts, a beam with the spool on it. The gantry moves on its own
  const frame = (B) => { const K = '#262a33', O = '#ff7a1c'; b(B, K, 0, .025, 0, 1.52, .05, .92); b(B, '#3b414d', 0, .060, 0, 1.08, .025, .80); b(B, '#f0c14a', 0, .076, 0, 1.00, .008, .72); for (let i = -3; i < 4; i++) { b(B, '#b98a22', i * .14, .081, 0, .006, .003, .72); if (Math.abs(i) < 3) b(B, '#b98a22', 0, .081, i * .14, 1.00, .003, .006); }
    for (const s of [1, -1]) { b(B, K, s * .72, 1.04, -.02, .075, 2.06, .11); b(B, '#8d97a6', s * .665, 1.04, .03, .022, 2.0, .022); b(B, O, s * .72, .10, -.02, .12, .13, .17); b(B, O, s * .72, 2.05, -.02, .12, .09, .17); } b(B, K, 0, 2.08, -.02, 1.50, .075, .11);
    b(B, O, .52, .062, .50, .26, .11, .06); b(B, '#17202b', .50, .068, .533, .15, .070, .008); b(B, '#8fe0ff', .50, .078, .539, .12, .010, .004); b(B, '#8fe0ff', .475, .060, .539, .07, .010, .004); B.add(sphG, '#17202b', M(.612, .066, .533, 0, .022, .022, .014)); };
  const spool = (B) => { for (const s of [1, -1]) { B.add(new THREE.TorusGeometry(.15, .016, 5, 22), '#262a33', M(0, 0, s * .055, 0, 1, 1, 1)); for (let i = 0; i < 3; i++) b(B, '#3b414d', 0, 0, s * .055, .28, .030, .012, i * PI / 3); } B.add(new THREE.CylinderGeometry(1, 1, 1, 20), FIL, M(0, 0, 0, 0, .118, .095, .118, PI / 2)); B.add(cylG, '#262a33', M(0, 0, 0, 0, .035, .15, .035, PI / 2)); };
  const bar = (B) => { for (const y of [-.035, .035]) B.add(cylG, '#c3ccd8', M(0, y, .47, 0, .012, 1.40, .012, 0, PI / 2)); for (const s of [1, -1]) b(B, '#ff7a1c', s * .70, 0, .24, .09, .14, .50); };
  const head = (B) => { b(B, '#ff7a1c', 0, .0, .49, .17, .19, .13); b(B, '#262a33', 0, .01, .560, .12, .12, .02); B.add(new THREE.TorusGeometry(.040, .010, 5, 14), '#8d97a6', M(0, .01, .572, 0, 1, 1, 1)); b(B, '#c3ccd8', 0, -.115, .47, .060, .050, .060); B.add(new THREE.ConeGeometry(1, 1, 10), '#e8b64a', M(0, -.160, .47, 0, .026, .055, .026, PI)); };
  const shell = (B) => { for (let i = 0; i < RINGS; i++) { const y = TOP * (i + .5) / RINGS, r = wide(y); B.add(new THREE.TorusGeometry(1, .095, 5, 22), i % 2 ? FIL : FIL2, M(0, y, 0, 0, r, r * 1.30, .27, PI / 2)); } };
  Object.assign(fx.held, { fan: two(fan), goblinCard: two(goblin), packL: two(deck), packR: two(deck), cup: two(cup), printer: two(frame), spool: two(spool), gantry: two(bar), hot: two(head), shell: two(shell) }); for (const k of FLY) fx.held[k] = two(leaf); for (const k of ['fan', 'goblinCard', 'packL', 'packR', ...FLY]) fx.held[k].forEach((q) => { q.material = flat; q.castShadow = false; });
  fx.held.shell.forEach((q) => { q.userData.per = q.geometry.index.count / RINGS; });
  // a circle of light with a very short text in it
  const tx = cv(384, 384, (c) => { c.translate(192, 192); const ring = (r, w, a) => { c.lineWidth = w; c.strokeStyle = `rgba(214,240,255,${a})`; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }; const g = c.createRadialGradient(0, 0, 20, 0, 0, 185); g.addColorStop(0, 'rgba(70,160,255,.18)'); g.addColorStop(.75, 'rgba(70,160,255,.34)'); g.addColorStop(1, 'rgba(120,200,255,.70)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 184, 0, 7); c.fill(); ring(180, 9, 1); ring(134, 5, .9); ring(92, 3, .7); c.fillStyle = 'rgba(236,249,255,1)'; c.font = '400 40px "Bangers","Impact",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * PI / 6); if (i % 2) { c.beginPath(); c.arc(0, -157, 6, 0, 7); c.fill(); } else c.fillText('NO', 0, -156); c.restore(); }
    c.lineWidth = 4; c.strokeStyle = 'rgba(214,240,255,.75)'; for (const o of [0, PI / 3]) { c.beginPath(); for (let i = 0; i < 4; i++) { const a = o + i * PI * 2 / 3; c.lineTo(sin(a) * 132, -cos(a) * 132); } c.stroke(); } });
  const drop = cv(128, 128, (c) => { c.fillStyle = '#eaf8ff'; c.beginPath(); c.moveTo(64, 10); c.bezierCurveTo(74, 44, 104, 58, 104, 84); c.arc(64, 82, 40, 0, PI); c.bezierCurveTo(24, 58, 54, 44, 64, 10); c.fill(); c.fillStyle = '#4aa8ff'; c.beginPath(); c.ellipse(48, 88, 9, 17, .5, 0, 7); c.fill(); });
  const plane = (map, s, order) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false })); q.visible = false; q.renderOrder = order; fx.scene.add(q); return q; };
  fx.held.ward = [plane(tx, 1.25, 4), plane(tx, 1.25, 4)]; fx.held.drop = [plane(drop, .36, 5), plane(drop, .36, 5)];
  fx.pasta = [0, 1].map(() => [0, 1, 2].map((i) => { const q = fx.cord(70, .0165, '#ff9c3a', '#dd6f10'); q.material = flat; q.castShadow = false; q.userData.i = i; q.layers.set(1); return q; })); fx.thread = [0, 1].map(() => { const q = fx.cord(14, .009, '#ff9c3a', '#dd6f10'); q.material = flat; q.castShadow = false; q.layers.set(1); return q; });
  // three goblins, knee high. Ears first
  const gob = (cap, coat) => (B) => { const s = (c, x, y, z, a, h, d, rz = 0) => B.add(sphG, c, M(x, y, z, 0, a, h, d, 0, rz)), D = '#6da02e', DK = '#241318';
    s(coat, 0, .150, 0, .070, .085, .078); B.add(cylG, DK, M(0, .118, 0, 0, .074, .018, .080)); s('#ffd23f', .072, .118, 0, .012, .014, .016); s(GOB, .01, .330, 0, .125, .105, .135); s('#a9d65c', .150, .305, 0, .062, .024, .026, -.18); // coat, belt, a big head and the nose
    for (const q of [1, -1]) { s(GOB, -.02, .370, q * .215, .026, .036, .120); s('#e59a86', .000, .370, q * .205, .014, .020, .080); s('#fff6c8', .098, .358, q * .056, .036, .044, .040); s(DK, .130, .358, q * .054, .010, .024, .017); b(B, DK, .118, .408, q * .056, .034, .014, .076, -.55); s(D, .045, .200, q * .098, .070, .024, .026, .9); s(GOB, .095, .262, q * .100, .030, .030, .030); s(DK, .022, .030, q * .046, .062, .030, .036); s(D, 0, .068, q * .042, .024, .040, .026); }
    b(B, DK, .121, .262, 0, .016, .036, .120); for (const q of [1, 0, -1]) b(B, '#ffffff', .130, .271, q * .038, .008, .018, .018); s(cap, -.020, .418, 0, .108, .050, .112); s(cap, -.078, .462, 0, .055, .040, .044, .7); s('#fff6c8', -.128, .492, 0, .024, .024, .024); };
  fx.proj.forEach((q) => { const g = q.goblins = mk((B) => B.add(sphG, GOB, M(0, -9, 0, 0, .001, .001, .001))); [[RED, '#8a5a34'], ['#ffb03a', '#4a6fa8'], ['#c08be8', '#a8433a']].forEach(([c, d]) => { const o = mk(gob(c, d)); o.visible = true; o.layers.set(1); g.add(o); }); });
}
const FLY = ['f0', 'f1', 'f2', 'f3', 'f4', 'f5'];
export const PRINTER = ['fan', 'goblinCard', 'packL', 'packR', 'cup', 'printer', 'spool', 'gantry', 'hot', 'shell', 'ward', 'drop', ...FLY];

/** three of them, or as many as are left, each with its own idea of running */
export function goblins(st, w, px, d, left, age, dt) {
  const fx = st.fx, T = fx.T; w.position.set(px, 0, 0); w.rotation.set(0, 0, 0); w.scale.setScalar(1);
  w.children.forEach((o, i) => { o.visible = i >= 3 - left; if (!o.visible) return; const born = ease((age - i * 2) / 7), a = age * .42 + i * 2.1, h = Math.abs(sin(a)), jump = age < 14 ? .24 * sin(clamp((age - i * 2) / 12) * PI) : 0; o.position.set(d * ((1 - i) * .34 + .05 * sin(a * .5)), .09 * h + jump, [.22, -.10, .34][i]); o.rotation.set(.16 * sin(a), d > 0 ? -.85 : PI + .85, -.10 + .20 * cos(a), 'YXZ'); o.scale.setScalar((1.28 - .10 * (i % 2)) * (.15 + .85 * born)); if (dt > 0 && h < .14) fx.dust(px + o.position.x, 1, .5, -d); });
  if (dt > 0 && age % 26 === 20 && left > 1) fx.add({ x: px, y: .75, z: .3, vx: d * 2, vy: .5, tex: T.zig, s: .06, life: .3, col: '#ffe14d', solid: .4 });
}
/** what the other one hears when it is refused */
export function countered(st, x, y, f, flying) {
  const fx = st.fx, T = fx.T; fx.word(pick(['COUNTERED!', 'NOPE.', 'I HAVE A RESPONSE!']), x + f * .35, 2.0, BLUE, 1.15); st.shake = Math.max(st.shake, .14); st.punch = Math.max(st.punch || 0, .6); const wx = flying ? x : x + f * .62; y = flying ? y : 1.35;
  fx.add({ x: wx, y, z: .4, tex: T.flare, s: .3, ds: 3, life: .2, col: '#dff3ff', solid: 0 }); for (const k of [1, 2]) fx.add({ x: wx, y, z: .35, tex: T.ring, s: .12 * k, ds: 2.6 / k, life: .26, col: k > 1 ? '#bfe6ff' : BLUE, solid: .1, a: .8 });
  fx.burst(22, (i) => { const a = i / 22 * 6.283; return { x: wx + cos(a) * .3, y: y + sin(a) * .3, z: .3, vx: cos(a) * (2 + R() * 2.5) + f, vy: sin(a) * (2 + R() * 2.5), drag: 2.4, tex: i % 3 ? T.drop : T.star, s: .035 + R() * .04, life: .5 + R() * .2, col: pick([BLUE, '#bfe6ff', '#ffffff']), solid: .5 }; });
}

/** the face that goes with it, or nothing */
export function zulaMood(sid, kind, t, a, flash) {
  if (sid === ST.THROWING && kind === 9) return t < 88 ? 'happy' : t < throwHit[9] + 9 ? 'hurt' : 'calm';
  if (a === 'counterspell') return t % 60 < 4 ? 'sleepy' : 'calm'; if (a === 'print') return flash > 0 || t < 16 ? 'happy' : 'calm'; if (a === 'tokens') return 'happy'; return '';
}

export function printer(st, s, i, f, m, t, face, x, dt) {
  const fx = st.fx, H = fx.held, T = fx.T, o = pOff(i), e = pOff(1 - i), a = m && m.anim, sid = s[o + P.ST], yaw = st.yaw[i], q0 = s[o + P.T]; for (const k of PRINTER) H[k][i].visible = false; for (const q of fx.pasta[i]) q.visible = false; fx.thread[i].visible = false; if (f.id !== 'zula') return;
  const inHand = (q, hand, y, k = 1, turn = .55) => { f.bonePos(hand, A); q.visible = k > .02; q.position.set(A.x + sin(yaw) * .02, A.y + y, A.z + .05); q.rotation.set(-.12, yaw * turn, 0, 'YXZ'); q.scale.setScalar(k); };
  // left alone, before the fight and after it
  const hello = sid === ST.INTRO && s[G.ROUND] === 1 && q0 < 108, k0 = clamp((f.measuring - .25) * 3) * (hello ? ease((108 - q0) / 8) : 1);
  if (k0 > .02 && (hello || sid === ST.IDLE)) { // from one hand into the other, one after the other
    f.bonePos('handL', A); f.bonePos('handR', B2); for (const [q, p] of [[H.packL[i], A], [H.packR[i], B2]]) { q.visible = true; q.position.set(p.x, p.y + .05, p.z + .03); q.rotation.set(.25, yaw * .6, 0, 'YXZ'); q.scale.setScalar(1.05 * k0); }
    FLY.forEach((k, n) => { const u = (st.t * 2.4 + n / FLY.length) % 1, q = H[k][i]; q.visible = true; q.position.lerpVectors(B2, A, u); q.position.y += .06 + .12 * sin(u * PI); q.position.z += .05; q.rotation.set(1.2 - 2.2 * u, yaw * .6, .2 * sin(u * 9), 'YXZ'); q.scale.setScalar(.95 * k0); });
  }
  if (sid === ST.WIN) { inHand(H.fan[i], 'handR', .07, 1.35 * k0, .25); const k = ease((q0 - 60) / 8); if (k > .02) { inHand(H.cup[i], 'handL', .03, 1.75 * k, .3); H.cup[i].rotation.x = 0; if (dt > 0 && R() < dt * 8) fx.add({ x: A.x + (R() - .5) * .3, y: A.y + .1 + R() * .3, z: A.z + .15, tex: T.spark, s: .05, life: .3, col: '#ffd9a0', solid: 0 }); } if (q0 === 30 && st.once(s, i)) fx.word('GOOD GAME!', x - face * 1.0, 1.72, '#c08be8', 1); if (q0 === 74 && st.once(s, i)) fx.word('PRINT READY!', x - face * 1.0, 1.02, '#ff9c3a', .85); return; }

  if (a === 'tokens') { // the card goes down, and it was not empty
    const c = H.goblinCard[i], gx = x + face * .64;
    if (t < m.su - 1) { f.bonePos('handR', A); const k = ease((t - 1) / 4); c.visible = k > .02; c.position.set(A.x, A.y + .13, A.z + .06); c.rotation.set(-.6 * clamp((t - m.su + 6) / 5), yaw * .45 + (1 - ease(t / 7)) * PI, -face * .10, 'YXZ'); c.scale.setScalar(.95 * k); if (t === 5 && st.once(s, i)) fx.add({ x: A.x, y: A.y + .2, z: .3, tex: T.flare, s: .12, ds: 1.4, life: .2, col: '#ffd2b8', solid: 0 }); }
    else { const k = 1 - ease((t - m.su - 14) / 8); c.visible = k > .02; c.position.set(gx, .02, .10); c.rotation.set(-PI / 2, 0, .3 * face); c.scale.setScalar(1.35 * k); }
    if (t === m.su && st.once(s, i)) { fx.word('3 TOKENS!', x + face * .3, 1.75, RED, .95); fx.dust(gx, 8, 1.1); fx.add({ x: gx, y: .1, z: .2, tex: T.flare, s: .25, ds: 2.4, life: .2, col: '#ffe0b0', solid: 0 }); fx.burst(12, () => ({ x: gx + (R() - .5) * .3, y: .1, z: .2, vx: (R() - .5) * 3, vy: 1 + R() * 3, g: 6, tex: T.star, s: .05, dr: 5, life: .5, col: pick([RED, '#ffb03a', '#a9d65c']), solid: .3 })); } return;
  }
  if (a === 'counterspell') {
    const on = ease((t - m.su + 3) / 3) * (1 - ease((t - m.su - m.ac) / 5)), push = ease((t - m.su - m.late) / 4), w = H.ward[i], d = H.drop[i]; inHand(H.fan[i], 'handR', .07, 1.15 * ease((t + 1) / 4) * (1 - ease((t - m.su - m.ac - m.rc + 5) / 4)), .5);
    if (on > .02) { f.bonePos('handL', A); w.visible = d.visible = true; w.position.set(Math.max(.40, Math.abs(A.x - x) + .14) * face + x, A.y + .02, A.z + .04); w.rotation.set(0, face * .80, 0, 'YXZ'); w.rotateZ(-st.t * 1.8); w.scale.setScalar(on * (1 + .12 * push + .02 * sin(st.t * 21))); w.material.opacity = .95 * on; d.position.copy(w.position); d.position.x += face * .02; d.rotation.set(0, face * .80, 0); d.scale.setScalar(on * (1 + .3 * push)); d.material.opacity = on;
      if (dt > 0 && R() < .7) { const g = R() * 6.28; fx.add({ x: w.position.x + cos(g) * .42, y: w.position.y + sin(g) * .60, z: w.position.z - face * cos(g) * .3, vx: face * .5, vy: .6, tex: R() < .5 ? T.drop : T.spark, s: .03 + R() * .03, life: .35, col: pick([BLUE, '#dff3ff']), solid: .2 }); } }
    if (t === m.su && st.once(s, i)) fx.word('IN RESPONSE...', x - face * .55, 1.95, '#8fd3ff', .9); return;
  }
  const on = sid === ST.THROWING && s[o + P.KIND] === 9; if (a !== 'print' && !on) return;
  const u = !on && t === 0 ? 44 - s[G.FLASH] : 44, tt = on ? q0 : t, hit = throwHit[9]; // the phone
  { const q = H.phone[i], k = ease(u / 5) * (on ? 1 - ease((tt - 36) / 6) : 1 - ease((t - m.su - m.ac) / 6)); f.bonePos('handL', A); q.visible = k > .03; q.position.set(A.x, A.y + .08, A.z + .03); q.rotation.set(-.35, yaw, 0, 'YXZ'); q.scale.setScalar(1.15 * k); }
  if (u < 44) { if (u === 10 && st.once(s, i)) fx.word('SLICING...', x + face * 1.05, 1.62, '#ff9c3a', .85); if (u === 32 && st.once(s, i)) fx.word('PRINT!', x + face * 1.05, 1.80, '#ffffff', 1.05); return; }

  // it comes from above. Whoever blocks it only hears it bounce
  const ex = s[e] / 1000; let px, py = 0, tilt = 0, k = 1; this_: {
    if (on) { px = ex; const go = ease((tt - 132) / 11); py = tt < 3 ? .12 * (1 - tt / 3) : 4.2 * go * go; tilt = tt > hit ? .05 * sin((tt - hit) * 1.1) * Math.exp(-(tt - hit) * .08) : 0; break this_; }
    const pt = st.drop3 || (st.drop3 = [0, 0]), goal = x + face * Math.min(2.3, Math.max(1.15, Math.abs(ex - x))); if (t <= 1 || !pt[i]) pt[i] = goal; else if (t < m.su - 3) pt[i] = goal; const v = t - m.su; px = pt[i]; if (v < 0) { py = 3.4 * (1 - clamp((t - 3) / (m.su - 3)) ** 2); if (t < 3) return; } else { const n = clamp(v / 22), hopp = v / 22; px += face * .95 * n; py = .75 * sin(n * PI); tilt = -face * .35 * sin(n * PI); k = 1 - ease((v - 24) / 9); void hopp; }
    if (v === 0 && st.once(s, i)) { fx.dust(px, 12, 1.4); st.shake = Math.max(st.shake, .2); fx.word('CLONK!', px, 1.7, '#ffffff', .9); } if (v === 13 && st.once(s, i)) fx.word('BED NOT LEVEL!', x + face * .9, 1.75, '#ff9c3a', .95); if (v === 22 && st.once(s, i)) fx.dust(px, 10, 1.2);
  }
  if (k < .02) return; const done = on ? printed(tt) : 0, y = .10 + TOP * done, lift = on ? .20 * ease((tt - DONE) / 7) : 0, ny = (on && tt > START - 6 ? y + .19 + lift + (1 - ease((tt - START + 6) / 6)) * 1.3 : 1.65), nx = on && tt > 5 ? (tt > hit + 4 ? .1 : nozzle(tt)) : 0;
  const put = (q, ax, ay) => { q.visible = true; q.position.set(px + (ax * cos(tilt) - ay * sin(tilt)) * k, py + (ay * cos(tilt) + ax * sin(tilt)) * k, -.02); q.rotation.set(0, 0, tilt); q.scale.setScalar(k); };
  put(H.printer[i], 0, 0); put(H.spool[i], -.40, 2.0); H.spool[i].position.z = .13 * k; H.spool[i].rotation.z = tilt - tt * (on && tt > START && tt < hit ? .12 : 0); put(H.gantry[i], 0, ny); put(H.hot[i], nx, ny);
  if (!on) return;
  if (tt === 1 && st.once(s, i)) { fx.dust(px, 16, 1.7); fx.chips(px, 12, 1.2); st.shake = Math.max(st.shake, .30); fx.word('CLONK!', px + face * .5, 1.75, '#ffffff', 1.1); }
  fx.lay(fx.thread[i], (w, p) => p.set(px - .40 + .11 + (nx + .40 - .11) * w, 2.0 + py + (ny + .10 - 2.0) * w - .10 * sin(w * PI), .13 + .36 * w)); // from the spool to the nozzle
  const sh = H.shell[i], g = sh.geometry; if (done > 0 && tt < hit) { const n = done * RINGS; g.setDrawRange(0, Math.min(RINGS, Math.ceil(n)) * sh.userData.per); const w = tt > 92 ? .02 * sin(tt * 2.6) * ease((tt - 92) / 18) : 0; sh.visible = true; sh.position.set(ex + w, .085, 0); sh.rotation.set(0, 0, w); const big = 1 + .10 * ease((tt - 104) / 8); sh.scale.set(big, 1, big);
    if (dt > 0 && tt < DONE && R() < .8) fx.add({ x: px + nx, y: y + .02, z: .50, vx: (R() - .5) * .5, vy: .2 + R() * .4, tex: R() < .6 ? T.drop : T.glow, s: .02 + R() * .03, life: .3, col: pick(['#ffd9a0', '#ff9c3a']), solid: 0 }); }
  for (const [n, w] of [[START + 2, '1%'], [44, '42%'], [66, '87%'], [82, '99%']]) if (tt === n && st.once(s, i)) fx.word(w, px + face * .95, 1.05 + .55 * done, '#8fe0ff', .85);
  if (tt === DONE + 5 && st.once(s, i)) fx.word('SPAGHETTI!', px - face * 1.45, 1.98, '#ff9c3a', 1.1);
  // what a printer does when it has lost the plot: loops of plastic, on the head of whoever stands there
  const grow = ease((tt - DONE - 1) / 20); if (grow > .02) { const v = st.f[1 - i]; v.bonePos('head', C); for (const q of fx.pasta[i]) { const n = q.userData.i, a0 = n * 2.1; fx.lay(q, (w, p) => { const z = w * grow, h = a0 + z * (17 + n * 3), r = .135 + .055 * sin(z * 23 + n) + .035 * sin(z * 41 + a0); p.set(C.x + cos(h) * r, C.y + .17 + .075 * sin(z * 13 + a0) - .20 * Math.max(0, sin(z * 7 + a0 * 2)) * z, C.z + .02 + sin(h) * r); }); }
    if (tt < hit) fx.lay(fx.thread[i], (w, p) => p.set(px + nx + (C.x - px - nx) * w + .05 * sin(w * 14 + tt * .4), ny - .16 + (C.y + .22 - ny + .16) * w, .47 + (C.z + .1 - .47) * w)); }
  if (tt === hit && st.once(s, i)) { fx.word('POP!', ex + face * .3, 1.9, '#ffd23f', 1.4); st.shake = Math.max(st.shake, .32); for (const w of st.watch) w.joy = 2; fx.burst(46, (n) => { const y2 = R() * 1.45, d = R() < .5 ? 1 : -1; return { x: ex + d * R() * .3, y: y2, z: .1 + R() * .3, vx: d * (1 + R() * 4.5), vy: 1 + R() * 4, vz: R() * 1.5, g: 8, drag: .5, tex: T.confetti, s: .025 + R() * .05, sx: 1 + R() * 2.6, r: R() * 6, dr: (R() - .5) * 18, life: .8 + R() * .6, col: pick([FIL, FIL2, '#ffb35c']), flip: 1 }; }); fx.dust(ex, 10, 1.5); }
  if (tt === hit + 13 && st.once(s, i)) fx.word('PRINT FAILED', x - face * .15, 2.0, '#ff6a5e', 1.0); if (tt === 132 && st.once(s, i)) fx.dust(px, 8, 1.2);
}
