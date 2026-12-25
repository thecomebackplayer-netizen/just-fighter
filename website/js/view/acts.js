// The props and effects of two fighters: Vujca the surfer and Heki the electrical engineer.
// Everything here is only drawing. The rules live in sim.js and roster.js.
import * as THREE from '../../vendor/three.js';
import { ST, G, P, pOff } from '../sim.js';
const PI = Math.PI, R = Math.random, clamp = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, pick = (a) => a[R() * a.length | 0];
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const WATER = ['#e8fbff', '#8fdcf5', '#4aa8d8', '#ffffff'], SPARK = ['#ffffff', '#bff3ff', '#5fd4ff', '#ffe96b'];

// ---------------------------------------------------------------- shapes
const shape = (pts, smooth = true) => { const s = new THREE.Shape(); if (!smooth) { s.setFromPoints(pts.map(([x, y]) => new THREE.Vector2(x, y))); return s; } const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getPoints(pts.length * 7); s.setFromPoints(c.map((p) => new THREE.Vector2(p.x, p.y))); return s; };
const slab = (s, z0, z1) => { const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, z0); return g; };
/** adds what these two need to the effects: B is a batch of coloured shapes, mk makes a hidden mesh of it */
export function gear(fx, mk, two, M, { boxG, sphG, cylG }) {
  const I = M(0, 0, 0, 0, 1, 1, 1), put = (B, s, z0, z1, c) => B.add(slab(s, z0, z1), c, I);
  // a short surfboard, nose along x, deck towards us
  const half = (w, l) => { const top = []; for (let i = 0; i <= 12; i++) { const u = i / 12, x = -l + u * 2 * l; top.push([x, w * Math.pow(Math.sin(PI * Math.pow(.10 + .90 * u, .80)), .72) * (u === 1 ? 0 : 1)]); } return top; };
  const outline = (w, l) => { const t = half(w, l); return [...t, ...t.slice(1, -1).reverse().map(([x, y]) => [x, -y])]; }, cut = (w, l, a, b) => { const t = half(w, l).filter(([x]) => x >= a && x <= b); return [...t, ...t.slice().reverse().map(([x, y]) => [x, -y])]; };
  const board = (B) => { put(B, shape(outline(.262, .772), false), -.014, .014, '#16232e'); put(B, shape(outline(.240, .750), false), -.024, .024, '#fff4dc'); for (const z of [[.024, .027], [-.027, -.024]]) { put(B, shape(cut(.236, .745, .20, .60), false), ...z, '#ff5a3c'); put(B, shape(cut(.236, .745, -.62, -.36), false), ...z, '#12a5b5'); put(B, shape(cut(.236, .745, -.30, -.24), false), ...z, '#ffc93c'); } B.add(boxG, '#8a5a30', M(0, 0, 0, 0, 1.40, .010, .058)); for (const y of [-.10, .10, 0]) { const f = shape([[-.52 - (y ? 0 : .10), 0], [-.66 - (y ? 0 : .10), 0], [-.70 - (y ? 0 : .10), .11]], false), g = slab(f, -.006, .006); g.rotateX(-PI / 2); g.translate(0, y, -.02); B.add(g, '#16232e', I); } };
  // one wave, as they are drawn on old Japanese prints: a dark back, light stripes, claws of foam
  const back = [[-2.3, 0], [-1.75, .22], [-1.15, .72], [-.62, 1.36], [-.18, 1.86], [.26, 2.12], [.68, 2.10], [.98, 1.86], [1.06, 1.58], [.86, 1.66], [.62, 1.62], [.40, 1.36], [.28, .98], [.30, .58], [.48, .26], [.80, .06], [1.12, 0]];
  const wave = (B) => {
    put(B, shape(back.map(([x, y]) => [x * 1.02 + (x > .2 ? .035 : -.03), y * 1.018 + (y > .05 ? .02 : -.0)])), -1.12, -.14, '#0b3553'); put(B, shape(back), -1.10, -.10, '#1b7fae');
    put(B, shape([[-1.9, .05], [-1.1, .52], [-.5, 1.14], [0, 1.60], [.38, 1.76], [.12, 1.36], [-.14, .92], [-.24, .45], [-.30, .05]]), -.12, -.085, '#4db6dc'); put(B, shape([[-1.45, .04], [-.86, .38], [-.42, .84], [-.08, 1.24], [.06, 1.32], [-.10, .92], [-.18, .5], [-.22, .04]]), -.12, -.070, '#1b7fae'); put(B, shape([[-.92, .04], [-.56, .32], [-.28, .66], [-.12, .84], [-.10, .56], [-.04, .28], [.10, .04]]), -.12, -.055, '#9be0f2');
    for (let i = 0; i < 16; i++) { const u = i / 15, a = back[4 + Math.floor(u * 4.99)], b = back[5 + Math.floor(u * 4.99)], f = u * 4.99 % 1, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, r = .10 + .055 * hash(i) + .05 * u; B.add(sphG, i % 3 === 1 ? '#d6f2fb' : '#ffffff', M(x, y + .02, -.35 - .5 * hash(i + 9), 0, r * 1.1, r, r * 1.5)); B.add(sphG, '#ffffff', M(x + .02, y - .02, -.10, 0, r * .8, r * .75, r * .6)); }
    for (let i = 0; i < 6; i++) { const a = -.5 - i * .32, x = 1.0 - i * .13, y = 1.60 - .02 * i + .08 * Math.sin(i * 2); for (let k = 0; k < 3; k++) B.add(sphG, k > 1 ? '#d6f2fb' : '#ffffff', M(x + Math.cos(a) * k * .055, y + Math.sin(a) * k * .09, -.12, 0, .075 - k * .018, .075 - k * .016, .06)); }
    for (let i = 0; i < 15; i++) { const x = -2.1 + i * .235, r = .13 + .07 * hash(i + 30); B.add(sphG, i % 4 === 2 ? '#d6f2fb' : '#ffffff', M(x, .05 + .05 * hash(i + 3), -.06 + .10 * hash(i + 5), 0, r * 1.35, r * .85, r * .8)); }
  };
  const plug = (B) => { B.add(cylG, '#23262e', M(-.035, 0, 0, 0, .014, .05, .014, 0, PI / 2)); B.add(boxG, '#ffc928', M(.02, 0, 0, 0, .075, .062, .055)); B.add(boxG, '#23262e', M(.02, 0, 0, 0, .018, .067, .060)); for (const s of [-1, 1]) B.add(cylG, '#dfe6ee', M(.080, s * .017, 0, 0, .0062, .055, .0062, 0, PI / 2)); };
  const glass = (B) => { B.add(sphG, '#fff3c4', M(0, .115, 0, 0, .075, .080, .075)); B.add(cylG, '#fff3c4', M(0, .045, 0, 0, .040, .05, .040)); B.add(cylG, '#8d96a3', M(0, .000, 0, 0, .034, .055, .034)); for (let i = 0; i < 3; i++) B.add(cylG, '#5c6470', M(0, -.018 + i * .017, 0, 0, .037, .006, .037)); B.add(cylG, '#23262e', M(0, -.035, 0, 0, .018, .02, .018)); };
  const meter = (B) => { B.add(boxG, '#ffc928', M(0, 0, 0, 0, .100, .165, .036)); B.add(boxG, '#23262e', M(0, 0, .002, 0, .084, .148, .036)); B.add(boxG, '#c7efcf', M(0, .042, .020, 0, .068, .044, .004)); B.add(cylG, '#ffc928', M(0, -.025, .022, 0, .022, .008, .022, PI / 2)); B.add(boxG, '#e23b2e', M(0, -.015, .028, 0, .005, .020, .004)); B.add(cylG, '#e23b2e', M(-.02, -.068, .021, 0, .007, .008, .007, PI / 2)); B.add(cylG, '#23262e', M(.02, -.068, .021, 0, .007, .008, .007, PI / 2)); };
  Object.assign(fx.held, { board: two(board), swell: two(wave), plug: two(plug), bulb: two(glass), meter: two(meter) }); fx.proj.forEach((q) => { q.board = mk(board); q.wave = mk(wave); });
  fx.wire = [0, 1].map(() => fx.cord(46, .0135, '#ff8a2a', '#d9541a'));
  // lightning: ribbons with a white heart. All of them share one mesh and are laid anew in every picture
  const MAX = 26, SEG = 14, n = MAX * 2 * (SEG + 1) * 2, g = new THREE.BufferGeometry(), at = (k) => new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage), ix = [];
  for (let b = 0; b < MAX * 2; b++) for (let i = 0; i < SEG; i++) { const o = (b * (SEG + 1) + i) * 2; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } g.setAttribute('position', at(3)); g.setAttribute('color', at(3)); g.setIndex(ix); g.setDrawRange(0, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false, fog: false, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 6; fx.scene.add(m); fx.flashes = { m, n: 0, MAX, SEG }; m.layers.set(1);
}
const c1 = new THREE.Color();
/** one bolt from a to b. It takes a new way 15 times a second, not more: no flicker */
export function bolt(fx, t, a, b, amp = .16, w = .018, seed = 0, col = '#35b6ff') {
  const q = fx.flashes; if (q.n >= q.MAX) return; const P0 = q.m.geometry.attributes.position, C = q.m.geometry.attributes.color, N = q.SEG, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, h2 = Math.min(1, .30 + L * .8), z2 = L < .75 ? 1 : 0, k = Math.floor(t * 15) + seed * 17.3, pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N, e = Math.sin(u * PI) ** .6, j = ((hash(k + (i >> z2) * 3.7) - .5) * 1.5 + (hash(k * 1.3 + (i >> 2) * 9.1) - .5)) * amp * h2 * e; pts.push([a.x + dx * u + nx * j, a.y + dy * u + ny * j, a.z + dz * u]); }
  for (let layer = 0; layer < 2; layer++) { const o = (q.n * 2 + layer) * (N + 1) * 2, ww = w * (layer ? .42 : 1.25); c1.set(layer ? '#ffffff' : col); for (let i = 0; i <= N; i++) { const p = pts[i], s = pts[Math.min(N, i + 1)], r = pts[Math.max(0, i - 1)], tx = s[0] - r[0], ty = s[1] - r[1], l = Math.hypot(tx, ty) || 1, h = ww * (i === 0 || i === N ? .35 : 1); for (const e of [0, 1]) { const v = o + i * 2 + e, d = e ? h : -h; P0.setXYZ(v, p[0] - ty / l * d, p[1] + tx / l * d, p[2] + layer * .012); C.setXYZ(v, c1.r, c1.g, c1.b); } } }
  q.n++;
}
export function calm(fx) { fx.flashes.n = 0; }
/** hands the bolts of this picture to the card */
export function charge(fx) { const q = fx.flashes, g = q.m.geometry; g.setDrawRange(0, q.n * 2 * q.SEG * 6); q.m.visible = q.n > 0; if (q.n) g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; }
const V = () => new THREE.Vector3(), A = V(), B = V(), D = V(), E = V();
function spray(fx, x, y, z, n, vx, vy, s = 1) { for (let i = 0; i < n; i++) fx.add({ x: x + (R() - .5) * .3 * s, y: Math.max(.03, y + (R() - .5) * .16), z: z + (R() - .5) * .2, vx: vx * (.5 + R()), vy: vy * (.4 + R()), g: 9, drag: .6, tex: R() < .3 ? fx.T.puff : fx.T.drop, s: .030 * s * (.5 + R()), ds: .05, life: .35 + R() * .3, col: pick(WATER), a: .95 }); }

// ---------------------------------------------------------------- Vujca
export function surf(st, s, i, f, m, t, face, x, dt) {
  const fx = st.fx, H = fx.held, o = pOff(i), a = m && m.anim, sid = s[o + P.ST], b = H.board[i], w = H.swell[i], yaw = st.yaw[i]; b.visible = w.visible = false; if (f.id !== 'maestro') return;
  // the board stands beside the winner, like a good friend
  const hello = sid === ST.INTRO && s[G.ROUND] === 1 && s[o + P.T] < 104; if (sid === ST.WIN || hello) { const T = s[o + P.T], k = ease(hello ? (104 - T) / 8 : T / 8); f.bonePos('handL', A); b.visible = k > .02; b.position.set(A.x + Math.cos(yaw) * .10, .80 * k, A.z - .05 - Math.sin(yaw) * .10); b.rotation.set(0, yaw * .35, PI / 2 - .05, 'YXZ'); b.scale.setScalar(1.08 * k); return; }
  if (a === 'throwboard' && t < m.su) { const k = ease(t / 6); f.bonePos('handR', A); b.visible = true; b.position.set(A.x + face * .05, A.y, A.z + .06); b.rotation.set(.25, 0, face * (.5 - 1.6 * t / m.su)); b.scale.setScalar(.80 * k); return; }
  if (a === 'threesixty') { // on the board, on a small wave of its own
    const en = m.su + m.ac, k = ease((t - 2) / 7) * (1 - ease((t - en - 6) / 9)), tn = clamp((t - m.su) / m.ac); if (k > .02) { f.bonePos('footL', A); f.bonePos('footR', B); D.subVectors(A, B); b.visible = true; b.position.set((A.x + B.x) / 2, Math.min(A.y, B.y) - .055, (A.z + B.z) / 2); b.quaternion.setFromUnitVectors(E.set(1, 0, 0), D.set(D.x, D.y * .3, D.z).normalize()); b.rotateX(-PI / 2); b.scale.setScalar(k * .95); }
    if (t >= m.su - 5 && t < en + 3 && dt > 0) { const an = tn * PI * 6 * -face, r = .62; for (let n = 0; n < 4; n++) { const q = an + n * PI / 2 + R() * .5; fx.add({ x: x + Math.cos(q) * r, y: .08 + R() * .12, z: Math.sin(q) * r * .7, vx: -Math.sin(q) * 3 * -face, vy: 1.2 + R() * 2.2, g: 8, drag: .8, tex: R() < .45 ? fx.T.puff : fx.T.drop, s: .035 + R() * .05, ds: .12, life: .35 + R() * .25, col: pick(WATER), a: .92 }); } spray(fx, x - face * .3, .06, .1, 2, -face * 1.5, 1.4); }
    const n = (t - m.su) / m.gap; if (n >= 0 && n < m.multi && n % 1 === 0 && st.once(s, i)) fx.word(['360!', '720!', '1080!'][n], x + face * .35, 1.75, ['#8fdcf5', '#ffd23f', '#ff7a5c'][n], .8 + n * .2); return; }
  if (a === 'bigwave') { // the ground gets wet, something rises behind him
    const u = t === 0 ? 44 - s[G.FLASH] : 44, k = t === 0 ? ease((u - 8) / 34) * .62 : t < m.su ? .62 + .20 * ease(t / m.su) : 0;
    if (k > .01) { w.visible = true; w.position.set(x - face * (.55 - .5 * clamp(t / m.su)), -.10 * (1 - k), -.45); w.scale.set(face * (.55 + .45 * k), k * (1 + .03 * Math.sin(st.t * 9)), 1); w.rotation.set(0, 0, 0); if (dt > 0) spray(fx, x - face * (.2 + R() * 1.2), .1, .2, 2, (R() - .5) * 2, 2.2 * k + .6, 1.3); }
    if (u === 14 && st.once(s, i)) fx.word("SURF'S UP!", x + face * .9, 1.6, '#8fdcf5', 1.05); if (t >= m.su - 1 && t <= m.su + 1) { st.shake = Math.max(st.shake, .22); spray(fx, x + face * .5, .3, .2, 8, face * 3, 3.2, 1.6); } }
}
/** the flying board and the rolling wave. age: how far it has travelled, in metres */
export function water(st, kind, w, px, py, d, age, dt) {
  const fx = st.fx;
  if (kind === 'board') { w.position.set(px, py, .06); w.rotation.set(.30, 0, -d * st.t * 19); w.scale.setScalar(.80); if (dt > 0) { spray(fx, px - d * .1, py, .1, 1, -d * 2, .6, .8); fx.add({ x: px - d * .2, y: py, z: 0, tex: fx.T.line, s: .24, r: d > 0 ? 0 : PI, life: .14, col: '#8fdcf5', solid: 0 }); } return; }
  const k = .82 + .22 * ease(age / 1.6); w.position.set(px - d * .25, -.02, -.02); w.rotation.set(0, 0, 0); w.scale.set(d * k, k * (1 + .035 * Math.sin(st.t * 11)), 1); st.shake = Math.max(st.shake, .07); if (!(dt > 0)) return;
  spray(fx, px + d * .7 * k, 1.55 * k, -.05, 2, d * 1.6, .6, 1.5); spray(fx, px + d * (.6 + R() * .5), .08, .25, 3, d * 2.6, 1.8, 1.3); for (let n = 0; n < 2; n++) fx.add({ x: px + d * (.8 - R() * 2.6), y: .05 + R() * .10, z: .22 + R() * .25, vx: d * 1.4, vy: .3, drag: 1, tex: fx.T.puff, s: .10 + R() * .10, ds: .12, life: .35 + R() * .3, col: pick(['#ffffff', '#d6f2fb']), a: .85 });
}

// ---------------------------------------------------------------- Heki
/** small bolts around somebody who has just learned about electricity */
export function tingle(st, g, k = 1) { if (!g || !g.group.visible) return; const fx = st.fx; ['head', 'handL', 'handR', 'chest', 'footL', 'footR'].forEach((n, q) => { if (hash(Math.floor(st.t * 8) + q * 5) > .55 + .25 * k) return; g.bonePos(n, A); B.set(A.x + (hash(q + Math.floor(st.t * 8)) - .5) * .75, A.y + (hash(q * 7 + Math.floor(st.t * 8)) - .3) * .55, .30); A.z = .28; bolt(fx, st.t, A, B, .16, .015 * k, q + 40); }); }
export function power(st, s, i, f, m, t, face, x, dt) {
  const fx = st.fx, H = fx.held, o = pOff(i), e = pOff(1 - i), a = m && m.anim, sid = s[o + P.ST], T = fx.T, g = st.f[1 - i], wire = fx.wire[i], plug = H.plug[i], bulb = H.bulb[i], met = H.meter[i], yaw = st.yaw[i]; for (const q of [wire, plug, bulb, met]) q.visible = false; if (f.id !== 'heki') return;
  const shocked = (s[e + P.ST] === ST.HIT || s[e + P.ST] === ST.AIRHIT) && a && a === 'livewire' && t >= m.su; if (shocked) tingle(st, g);
  // the light goes on
  const hello = sid === ST.INTRO && s[G.ROUND] === 1 && s[o + P.T] < 104; if (sid === ST.WIN || hello) { const q = s[o + P.T], k = ease((q - 6) / 8) * (hello ? ease((104 - q) / 8) : 1), on = q > 30 && q !== 34 && q !== 35 && q !== 39; f.bonePos('handR', A); bulb.visible = k > .02; bulb.position.set(A.x, A.y + .085, A.z + .02); bulb.rotation.set(0, yaw, 0); bulb.scale.setScalar(1.15 * k); if (on && k > .5) { fx.add({ x: A.x, y: A.y + .21, z: A.z + .12, tex: T.glow, s: .34 + .02 * Math.sin(st.t * 6), life: .04, col: '#ffd76a', solid: 0, a: .9 }); fx.add({ x: A.x, y: A.y + .21, z: A.z + .14, tex: T.glow, s: .13, life: .04, col: '#fffbe0', solid: .2 }); } if (q === 31 && st.once(s, i)) { for (let n = 0; n < 8; n++) { const an = n / 8 * PI * 2; fx.add({ x: A.x + Math.cos(an) * .16, y: A.y + .21 + Math.sin(an) * .16, z: .3, vx: Math.cos(an) * 1.6, vy: Math.sin(an) * 1.6, drag: 3, tex: T.line, s: .10, r: an, life: .35, col: '#ffe96b', solid: .2 }); } } return; }
  if (sid === ST.IDLE && f.measuring > .3) { f.bonePos('handL', A); met.visible = true; met.position.set(A.x + face * .015, A.y + .06, A.z + .02); met.rotation.set(-.5, yaw, 0, 'YXZ'); met.scale.setScalar(clamp((f.measuring - .3) * 3)); return; }
  if (a === 'livewire' && t > 2 && t < m.su + m.ac + 13) { // a cable that has not been unplugged
    f.bonePos('handR', A); f.bonePos('handL', B); const en = m.su + m.ac, k = t < m.su ? .30 * ease((t - 2) / 5) + .70 * ease((t - m.su + 3) / 3) : 1 - ease((t - en - 2) / 11) * .85, reach = Math.min(1.42, Math.max(.5, Math.abs(s[e] / 1000 - A.x) - .02)) * k, whip = t < m.su ? 1 : Math.exp(-(t - m.su) * .35), back = t < m.su - 3 ? 1 : 0;
    D.set(A.x + (back ? -face * .5 * k * 2 : face * reach), A.y + (back ? .45 : -.06) + .02 * Math.sin(st.t * 30), A.z * .5 + .06); fx.lay(wire, (w, p) => { if (w < .2) { const q = w / .2; p.lerpVectors(B, A, q); p.y -= .20 * Math.sin(q * PI); } else { const q = (w - .2) / .8; p.lerpVectors(A, D, q); p.y += Math.sin(q * PI * 2.5 - t * .9) * .16 * whip * Math.sin(q * PI) - .10 * Math.sin(q * PI) * (1 - whip); } p.y = Math.max(.03, p.y); });
    plug.visible = true; plug.position.copy(D); plug.rotation.set(0, 0, back ? PI * .7 * face : face > 0 ? 0 : PI); plug.scale.setScalar(1.35);
    if (t >= m.su - 1 && t < en + 5) { for (let n = 0; n < 4; n++) { const an = n * 1.7 + Math.floor(st.t * 15) * 2.1; E.set(D.x + face * .10 + Math.cos(an) * .30, D.y + Math.sin(an) * .30, D.z + .1); B.set(D.x + face * .10, D.y, D.z + .08); bolt(fx, st.t, B, E, .14, .016, n); } fx.add({ x: D.x + face * .1, y: D.y, z: .2, tex: T.glow, s: .30, life: .04, col: '#5fd4ff', solid: 0, a: .8 }); }
    if (t === m.su && st.once(s, i)) { fx.word('ZAP!', D.x, D.y + .45, '#7fe0ff', .95); fx.burst(10, () => ({ x: D.x + face * .1, y: D.y, z: .25, vx: (R() - .4) * 5 * face, vy: (R() - .3) * 4, g: 7, tex: T.spark, s: .035 + R() * .03, life: .3 + R() * .2, col: pick(SPARK), solid: .2 })); } return; }
}
