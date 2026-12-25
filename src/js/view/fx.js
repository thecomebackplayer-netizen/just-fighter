// Confetti, stars, cream, comic words and the props that fly about.
import * as THREE from '../../vendor/three.js';
import { benchMat, parkMat, benchBatch, Batch, M, boxG, cylG, sphG, rod, cv } from './arena.js'; import { gear } from './acts.js';
import { balletGear } from './ballet.js';
import { benchGear } from './bench.js';
import { dojoGear } from './dojo.js'; import { garageGear } from './garage.js';
import { summitGear } from './summit.js';
import { printerGear } from './printer.js';

const MAX = 420, CELL = 4; // 4x4 atlas
const T = { star: 0, ring: 1, puff: 2, confetti: 3, cream: 4, note: 5, note2: 6, feather: 7, spark: 8, glow: 9, flare: 10, burst: 11, drop: 12, line: 13, heart: 14, zig: 15 };
function atlas(drawn) {
  return cv(512, 512, (c) => {
    const S = 128, at = (i, f) => { c.save(); c.beginPath(); c.rect((i % 4) * S, (i >> 2) * S, S, S); c.clip(); c.translate((i % 4) * S + S / 2, (i >> 2) * S + S / 2); c.fillStyle = c.strokeStyle = '#fff'; f(c); c.restore(); };
    const star = (n, a, b) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? b : a, t = i / n * Math.PI - Math.PI / 2; c.lineTo(Math.cos(t) * r, Math.sin(t) * r); } c.closePath(); c.fill(); };
    const rad = (r, s) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); s.forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); };
    at(0, () => { c.lineJoin = 'round'; star(5, 54, 24); }); at(1, () => { c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.stroke(); }); at(2, () => { if (!drawn) return rad(60, [[0, .9], [.5, .5], [1, 0]]); // a drawn puff: round lobes, lit on top, flat shade below, ragged at the bottom
      const L = [[-26, 10, 24], [0, 16, 27], [27, 12, 22], [-14, -12, 25], [14, -15, 27], [34, -4, 15], [-37, -4, 13]]; const blob = (dx, dy, k, col) => { c.fillStyle = col; c.beginPath(); for (const [x, y, q] of L) { c.moveTo(x + dx + q * k, y + dy); c.arc(x + dx, y + dy, q * k, 0, 7); } c.fill(); };
      c.filter = 'blur(5px)'; blob(0, 0, 1, 'rgb(165,165,165)'); blob(-3, -6, .86, 'rgb(215,215,215)'); blob(-7, -12, .58, 'rgb(255,255,255)'); }); at(3, () => { c.fillRect(-26, -40, 52, 80); });
    at(4, () => { c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, r = 40 + 12 * Math.sin(a * 5) + 6 * Math.sin(a * 3 + 1); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); });
    const head = (x, y) => { c.beginPath(); c.ellipse(x, y, 17, 12, -.4, 0, 7); c.fill(); }; at(5, () => { head(-10, 36); c.fillRect(3, -46, 7, 82); c.beginPath(); c.moveTo(6, -46); c.quadraticCurveTo(44, -22, 26, 14); c.quadraticCurveTo(34, -14, 6, -22); c.fill(); }); at(6, () => { head(-28, 38); head(24, 30); c.fillRect(-16, -40, 7, 78); c.fillRect(36, -48, 7, 78); c.beginPath(); c.moveTo(-16, -40); c.lineTo(43, -50); c.lineTo(43, -32); c.lineTo(-16, -22); c.fill(); });
    at(7, () => { c.rotate(.5); c.beginPath(); c.ellipse(0, 0, 17, 50, 0, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = 3; for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(0, i * 13); c.lineTo(20, i * 13 - 12); c.stroke(); } }); at(8, () => star(4, 58, 9)); at(9, () => rad(62, [[0, 1], [.25, .55], [1, 0]]));
    at(10, () => { rad(62, [[0, 1], [.12, .8], [.4, .12], [1, 0]]); star(6, 60, 3); }); at(11, () => star(11, 60, 32)); at(12, () => { c.beginPath(); c.arc(0, 0, 30, 0, 7); c.fill(); }); at(13, () => { const g = c.createLinearGradient(-60, 0, 60, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.7, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-60, -7, 120, 14); });
    at(14, () => { c.beginPath(); c.moveTo(0, 44); c.bezierCurveTo(-70, -10, -34, -56, 0, -20); c.bezierCurveTo(34, -56, 70, -10, 0, 44); c.fill(); }); at(15, () => { c.lineWidth = 13; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-10, -52); c.lineTo(14, -14); c.lineTo(-14, 6); c.lineTo(12, 50); c.stroke(); });
  });
}

export class Fx {
  constructor(scene) {
    this.scene = scene; this.parts = []; this.dustC = '#b8ae9c'; this.chipC = '#5b5a60'; const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(MAX * 12), 3).setUsage(THREE.DynamicDrawUsage); this.uv = new THREE.BufferAttribute(new Float32Array(MAX * 8), 2).setUsage(THREE.DynamicDrawUsage); this.col = new THREE.BufferAttribute(new Float32Array(MAX * 16), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('uv', this.uv); g.setAttribute('color', this.col); const ix = []; for (let i = 0; i < MAX; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); g.setIndex(ix);
    // premultiplied colour: alpha 0 glows, alpha 1 covers, so one draw call handles both
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: atlas(false) }, shade: { value: 0 } }, vertexColors: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec2 u; varying vec4 k; void main(){ u = uv; k = color; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }', fragmentShader: 'uniform sampler2D map; uniform float shade; varying vec2 u; varying vec4 k; void main(){ vec4 q = texture2D(map,u); float a = q.a; if (a < .01) discard; gl_FragColor = vec4(k.rgb * a * mix(1., .35 + .65 * q.r, shade), k.a * a); }' });
    m.uniforms.map.value.premultiplyAlpha = false; this.mat = m; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh); this.words = []; this.wordTex = {}; this.c = new THREE.Color(); this.props();
  }
  /** 'anime' swaps the soft smoke for drawn clouds */
  setStyle(style) { this.drawn = style === 'anime'; const i = this.drawn ? 1 : 0; this.maps = this.maps || [this.mat.uniforms.map.value]; if (!this.maps[i]) this.maps[i] = atlas(true); this.mat.uniforms.map.value = this.maps[i]; this.mat.uniforms.shade.value = i; this.beamMat.opacity = i ? .5 : .8; }
  add(o) { if (this.parts.length >= MAX) this.parts.shift(); this.parts.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, s: .1, ds: 0, r: 0, dr: 0, life: .5, t: 0, a: 1, solid: 1, tex: 0, col: '#fff', sx: 1, flip: 0, ...o }); }
  burst(n, f) { for (let i = 0; i < n; i++) this.add(f(i, i / n)); }
  hit(x, y, w, side) {
    const R = Math.random, cols = ['#ffd23f', '#ff5d8f', '#4cc9f0', '#80ed99', '#ff9f1c', '#ffffff'];
    this.add({ x, y, z: .36, tex: T.flare, s: (.42 + w * .20) * (this.drawn ? .50 : 1), ds: this.drawn ? .7 : 2.2, life: .13 + w * .03, col: '#fff1c2', solid: 0, r: R() * 6 }); this.add({ x, y, z: .35, tex: T.glow, s: .22 + w * .10, ds: .9, life: .16, col: ['#c8862a', '#d8702a', '#e0508a'][w], solid: 0 }); this.add({ x, y, z: .3, tex: T.ring, s: .10, ds: 3.2 + w * 1.6, life: .16 + w * .03, col: '#6b5a44', solid: 0 });
    this.burst(6 + w * 4, (i) => { const a = i / (6 + w * 4) * 6.28 + R() * .5, v = 3.5 + R() * 3 + w * 1.6; return { x: x + Math.cos(a) * .12, y: y + Math.sin(a) * .12, z: .34, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 7, tex: T.line, s: .13 + R() * .10 + w * .04, sx: 1.4, r: a, life: .16 + R() * .08, col: ['#ffe7a8', '#ffffff', '#ffb35c'][i % 3], solid: 0 }; });
    this.burst(5 + w * 6, () => { const a = R() * 6.28, v = 1.4 + R() * (2.4 + w * 1.4); return { x, y, z: .3, vx: Math.cos(a) * v + side * (1 + w), vy: Math.sin(a) * v + 1.6, vz: R() * 1.2, g: 7.5, drag: 1.2, tex: [T.star, T.confetti, T.star, T.confetti, T.spark][R() * 5 | 0], s: .055 + R() * .06, r: R() * 6, dr: (R() - .5) * 14, life: .5 + R() * .5, col: cols[R() * 6 | 0], flip: 1 }; });
  }
  /** brush strokes of ink that burst out from a heavy blow */
  ink(x, y, w, side) {
    const R = Math.random; this.burst(5 + w * 5, (i) => { const a = i / (5 + w * 5) * 6.28 + R() * .35, d = .34 + w * .12 + R() * .1; return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, z: .32, vx: Math.cos(a) * (2.2 + w) , vy: Math.sin(a) * (2.2 + w), drag: 9, tex: T.line, s: .07 + w * .03 + R() * .05, sx: 1.9, ds: -.25, r: a, life: .13 + w * .04, col: i % 3 ? '#160d1c' : '#fff4d8', solid: 1, a: .95 }; });
    if (w) this.burst(2 + w * 2, () => ({ x: x + side * .25, y, z: -.38, vx: side * (2.2 + R() * 2.5), vy: (R() - .4) * 1.8, drag: 4.5, tex: T.puff, s: .08 + R() * .06, ds: .55, r: R() * 6, dr: (R() - .5) * 2, life: .30 + R() * .12, col: '#d9d2cc', a: .32 }));
  }
  block(x, y) { const R = Math.random; this.add({ x, y, z: .35, tex: T.ring, s: .16, ds: 2.4, life: .2, col: '#8fd3ff', solid: 0 }); this.burst(5, () => { const a = R() * 6.28; return { x, y, z: .35, vx: Math.cos(a) * 2, vy: Math.sin(a) * 2, tex: T.spark, s: .09, ds: -.2, life: .22, col: '#bfe6ff', solid: 0, r: R() * 6 }; }); }
  /** dir: which way the dust is thrown, 0 for both */
  dust(x, n = 6, s = 1, dir = 0) {
    const R = Math.random; if (!this.drawn) return this.burst(n, () => ({ x: x + (R() - .5) * .5, y: .08, z: (R() - .5) * .5, vx: (R() - .5) * 2.4 * s + dir * 1.4, vy: R() * .8, drag: 3, tex: T.puff, s: .16 * s, ds: .7, life: .4 + R() * .3, col: this.dustC, a: .42 }));
    this.burst(n, (i) => { const d = dir || (i % 2 ? 1 : -1); return { x: x + d * R() * .22, y: .05 + R() * .05, z: (R() - .35) * .5, vx: d * (.5 + R() * 2.2) * s, vy: .25 + R() * .75 * s, drag: 3.2, tex: T.puff, s: (.08 + R() * .10) * s, ds: .62 * s, r: (R() - .5) * .8, dr: (R() - .5) * .8, life: .40 + R() * .40, col: this.dustC, a: this.dustA || .30 }; });
  }
  /** one firework far behind the fight: a flash and a ball of falling sparks */
  firework(x, y, z, k = 1) {
    const R = Math.random, two = [['#ffd86b', '#ff6a5e'], ['#8fe3ff', '#ffffff'], ['#ff8fc7', '#ffe7a8'], ['#9df0a8', '#ffd86b'], ['#c9a2ff', '#8fe3ff']][R() * 5 | 0], n = 34, turn = R();
    this.add({ x, y, z, tex: T.glow, s: .9 * k, ds: 2.2, life: .30, col: two[0], solid: 0 }); this.add({ x, y, z, tex: T.flare, s: .5 * k, ds: 1.5, life: .16, col: '#ffffff', solid: 0 });
    this.burst(n, (i) => { const out = i < n * .62, a = (i / (out ? n * .62 : n * .38) + turn) * 6.2832, v = (out ? 4.6 : 2.6) * k * (.94 + R() * .12); return { x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + .5, g: 1.5, drag: 2.1, tex: i % 3 ? T.drop : T.star, s: .085 * k, ds: -.040, life: 1.2 + R() * .6, col: out ? two[0] : two[1], solid: 0 }; });
  }
  /** one glowing spark that drifts up on warm air */
  ember(x, y, z, v = 0) { const R = Math.random; this.add({ x, y, z, vx: (R() - .5) * (.5 + v * 2), vy: .45 + R() * .7 + v * R() * 2.4, vz: 0, drag: .25 + v * .8, tex: T.drop, s: .009 + R() * .011, ds: -.004, life: 1.1 + R() * 1.3, col: ['#ffb347', '#ffd98a', '#ff8a2a'][R() * 3 | 0], solid: 0 }); }
  /** a cloud of dust lit from inside, with sparks: heavy blows and heavy falls */
  blaze(x, k = 1) {
    if (!this.drawn) return; const R = Math.random; this.add({ x, y: .12, z: -.3, tex: T.glow, s: .28 * k, sx: 2.6, ds: 1.1, life: .22, col: '#b8691e', solid: 0 });
    this.burst(5 + k * 12 | 0, (i) => { const h = R(); return { x: x + (R() - .5) * .9 * k, y: .10 + h * .35 * k, z: -.55 + R() * .25, vx: (R() - .5) * 1.7 * k, vy: (.5 + h * 1.5) * k, drag: 2.0, tex: T.puff, s: (.09 + R() * .12) * (.6 + k * .5), ds: .42, r: R() * 6, dr: (R() - .5) * .9, life: .55 + R() * .55 + k * .2, col: ['#ffd27a', '#f4a83e', '#d9873a', '#8d6058'][Math.min(3, h * 2.6 + R() | 0)], a: .78, solid: .72 }; });
    for (let i = 0; i < 6 + k * 16; i++) this.ember(x + (R() - .5) * .8 * k, .05 + R() * .3, -.3 + R() * .6, k);
  }
  /** little stones that hop and roll */
  chips(x, n, s = 1) { const R = Math.random; this.burst(n, () => { const d = R() < .5 ? 1 : -1; return { x: x + d * R() * .3, y: .04, z: (R() - .3) * .5, vx: d * (.6 + R() * 2.6) * s, vy: (1.2 + R() * 2.4) * s, g: 9.8, drag: .4, tex: T.confetti, s: .012 + R() * .022, r: R() * 6, dr: (R() - .5) * 20, life: .7 + R() * .5, col: this.chipC, a: 1 }; }); }
  feathers(x, y, n = 8) { const R = Math.random; this.burst(n, () => ({ x, y, z: .2, vx: (R() - .5) * 3, vy: 1 + R() * 2, g: 1.2, drag: 2.4, tex: T.feather, s: .09, r: R() * 6, dr: (R() - .5) * 5, life: 1.2 + R(), col: R() < .3 ? '#cfd6de' : '#ffffff' })); }
  /** water thrown up by a paper hull */
  splash(x, y, big) { const R = Math.random; this.burst(big ? 46 : 14, () => { const a = .3 + R() * 2.5, v = (big ? 5.4 : 2.4) * (.4 + R()); return { x: x + (R() - .5) * (big ? 1.4 : .2), y: Math.max(.05, y - .1), z: .1 + R() * .4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 9, drag: .5, tex: T.drop, s: (big ? .055 : .032) * (.5 + R()), life: .5 + R() * .5, col: ['#e8fbff', '#8fdcf5', '#4aa8d8', '#ffffff'][R() * 4 | 0] }; }); }
  /** rings and jagged lines that a voice leaves in the air */
  scream(x, y, f, k, col) { const R = Math.random; this.add({ x: x + f * .12, y, z: .1, vx: f * 9 * k, tex: T.ring, s: .10, ds: 1.5 * k, sx: .42, life: .24, col, solid: .4 }); this.add({ x: x + f * .2, y: y + (R() - .5) * .3, z: .15, vx: f * (6 + R() * 5) * k, vy: (R() - .5) * 2.4, tex: R() < .5 ? T.zig : T.line, s: .12 + R() * .10, sx: 1.3, r: f > 0 ? (R() - .5) * .6 : Math.PI + (R() - .5) * .6, life: .20 + R() * .1, col: R() < .4 ? '#ffffff' : col, solid: .3 }); }
  confetti(x, y) { const R = Math.random, cols = ['#ffd23f', '#ff5d8f', '#4cc9f0', '#80ed99', '#ff9f1c', '#c77dff']; this.burst(4, () => ({ x: x + (R() - .5) * 5, y: y + R(), z: (R() - .2) * 2, vx: (R() - .5), vy: -.4, g: .9, drag: 1, tex: T.confetti, s: .045, r: R() * 6, dr: (R() - .5) * 9, life: 2.4, col: cols[R() * 6 | 0], flip: 1 })); }
  word(text, x, y, color = '#ffd23f', size = 1) {
    y = Math.min(y, 1.80); for (let n = 0; n < 3 && this.words.some((w) => w.t < .75 && Math.abs(w.sp.position.x - x) < 1.1 && Math.abs(w.sp.position.y - y) < .34); n++) y -= .40; for (const w of this.words) w.t = Math.max(w.t, .60); // a new word pushes the old one out
    const key = text + color; let t = this.wordTex[key];
    if (!t) { t = this.wordTex[key] = cv(512, 192, (c) => { let fs = 118; c.font = `400 ${fs}px "Bangers","Impact",sans-serif`; while (c.measureText(text).width > 440) c.font = `400 ${fs -= 6}px "Bangers","Impact",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.translate(256, 96); c.transform(1, -.09, -.12, 1, 0, 0); c.lineWidth = 26; c.strokeStyle = '#1b1430'; c.strokeText(text, 4, 6); c.lineWidth = 12; c.strokeStyle = '#fff'; c.strokeText(text, 0, 0); c.fillStyle = color; c.fillText(text, 0, 0); }); }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); sp.renderOrder = 8; sp.layers.set(1); sp.position.set(x, y, .8); this.scene.add(sp); this.words.push({ sp, t: 0, s: size, vx: (Math.random() - .5) * .5 }); if (this.words.length > 5) this.kill(this.words.shift());
  }
  kill(w) { this.scene.remove(w.sp); w.sp.material.dispose(); }
  /** ribbons that follow a strike */
  trails() {
    const N = 12, tx = cv(8, 64, (c) => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 8, 64); });
    this.trail = [0, 1].map(() => { const g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(new Float32Array(N * 6), 3), c = new THREE.BufferAttribute(new Float32Array(N * 8), 4), u = new Float32Array(N * 4), ix = []; for (let i = 0; i < N; i++) { u.set([.5, 1, .5, 0], i * 4); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); } g.setAttribute('position', p); g.setAttribute('color', c); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(ix); const mat = new THREE.MeshBasicMaterial({ map: tx, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; this.scene.add(m); return { m, g, p, c, mat, pts: [], N }; });
  }
  drawTrail(i, dt, k = 1) {
    const q = this.trail[i]; for (const e of q.pts) e.l -= dt * 6.5; while (q.pts.length && q.pts[q.pts.length - 1].l <= 0) q.pts.pop(); q.m.visible = q.pts.length > 2; if (!q.m.visible) return;
    for (let n = 0; n < q.N; n++) { const e = q.pts[Math.min(n, q.pts.length - 1)], l = n < q.pts.length ? Math.max(0, e.l) : 0; q.p.setXYZ(n * 2, e.a.x, e.a.y, e.a.z); q.p.setXYZ(n * 2 + 1, e.b.x, e.b.y, e.b.z); for (const j of [0, 1]) q.c.setXYZW(n * 2 + j, 1, 1, 1, l * l * .85 * k); } q.p.needsUpdate = q.c.needsUpdate = true;
  }
  props() {
    this.trails();
    const mat = parkMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45 })), S = this.scene, mk = (f) => { const B = new Batch(); f(B); const m = B.mesh(mat); m.castShadow = true; m.visible = false; S.add(m); return m; };
    // a folded paper boat
    const tri = (B, col, ...f) => { const g = new THREE.BufferGeometry(), v = []; for (const [a, b, c] of f) for (const o of [[a, b, c], [a, c, b]]) for (const q of o) v.push(...q); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); B.add(g, col, M(0, 0, 0, 0, 1, 1, 1)); };
    const hull = (B, c1, c2) => { const bow = [.26, .13, 0], st = [-.26, .13, 0], k0 = [.13, -.05, 0], k1 = [-.13, -.05, 0], a = [0, .07, .10], b = [0, .07, -.10], top = [0, .28, 0], f = [.12, .06, .05], g = [-.12, .06, .05], h = [.12, .06, -.05], i = [-.12, .06, -.05]; tri(B, c1, [bow, k0, a], [k0, k1, a], [k1, st, a]); tri(B, c2, [bow, b, k0], [k0, b, k1], [k1, b, st]); tri(B, c1, [f, top, g]); tri(B, c2, [h, i, top], [f, h, top], [g, top, i]); };
    const boat = (B) => { hull(B, '#fffdf4', '#d9e2f0'); };
    const bottle = (B) => { B.add(cylG, '#bfe3ea', M(0, 0, 0, 0, .036, .15, .036)); B.add(cylG, '#bfe3ea', M(0, .11, 0, 0, .014, .08, .014)); B.add(cylG, '#c23a2e', M(0, .155, 0, 0, .016, .02, .016)); B.add(cylG, '#fff6dc', M(0, -.005, 0, 0, .0375, .07, .0375)); B.add(boxG, '#c23a2e', M(0, -.005, .036, 0, .03, .03, .004)); };
    const mic = (B) => { B.add(cylG, '#1b1c22', M(0, -.03, 0, 0, .014, .15, .014)); B.add(sphG, '#aeb6c2', M(0, .065, 0, 0, .030, .034, .030)); B.add(cylG, '#e8b13c', M(0, .038, 0, 0, .020, .012, .020)); };
    // a krafna: golden, a pale ring around the middle, sugar on top, rolling on its edge
    const krafna = (B) => { B.add(sphG, '#c9782e', M(0, 0, 0, 0, .20, .20, .13)); B.add(cylG, '#f0cf94', M(0, 0, 0, 0, .203, .05, .203, Math.PI / 2)); B.add(sphG, '#fff6ea', M(0, 0, .055, 0, .13, .13, .085)); B.add(sphG, '#a81f35', M(0, 0, .128, 0, .035, .035, .02)); };
    const whisky = (B) => { const G = '#1d6b3f', g2 = '#2f8a55'; B.add(cylG, G, M(0, -.01, 0, 0, .043, .17, .043)); B.add(sphG, G, M(0, .075, 0, 0, .043, .034, .043)); B.add(cylG, g2, M(0, .125, 0, 0, .0165, .08, .0165)); B.add(cylG, '#d9b45a', M(0, .172, 0, 0, .019, .032, .019)); B.add(cylG, '#f3e6c4', M(0, -.015, 0, 0, .0445, .085, .0445)); B.add(cylG, '#b5372c', M(0, .012, 0, 0, .0448, .012, .0448)); B.add(sphG, '#d9b45a', M(0, -.022, .043, 0, .016, .016, .005)); };
    // a skipper's cap: white top, dark band with gold, black peak in front
    const cap = (B) => { const top = new THREE.CylinderGeometry(1.24, 1, 1, 18), band = new THREE.CylinderGeometry(1, 1, 1, 18), peak = new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, -1.15, 2.3); B.add(band, '#141a30', M(0, .028, 0, 0, .118, .056, .130)); B.add(top, '#fbfaf4', M(0, .088, -.004, 0, .120, .066, .132, .08)); B.add(new THREE.SphereGeometry(1, 18, 8), '#ffffff', M(0, .118, -.006, 0, .147, .030, .160, .08)); B.add(peak, '#0c0f1a', M(0, .000, .052, 0, .118, .012, .142, .36)); B.add(band, '#e3b64a', M(0, .010, .0, 0, .1195, .010, .1315));
      B.add(sphG, '#e3b64a', M(0, .060, .130, 0, .009, .009, .006)); B.add(boxG, '#e3b64a', M(0, .040, .131, 0, .006, .042, .006)); B.add(boxG, '#e3b64a', M(0, .050, .131, 0, .026, .005, .006)); for (const s of [-1, 1]) { B.add(boxG, '#e3b64a', M(s * .010, .024, .131, 0, .022, .006, .006, 0, s * .6)); B.add(sphG, '#e3b64a', M(s * .108, .014, .060, 0, .009)); } };
    // a cream cake on a plate, and the little parachute that brings it
    const cake = (B) => { B.add(cylG, '#ffffff', M(0, .012, 0, 0, .20, .02, .20)); B.add(cylG, '#dfe6f4', M(0, .004, 0, 0, .13, .02, .13)); B.add(boxG, '#c98d3e', M(0, .036, 0, .4, .23, .03, .23)); B.add(boxG, '#ffe07a', M(0, .105, 0, .4, .22, .11, .22)); B.add(boxG, '#fffaf0', M(0, .182, 0, .4, .22, .05, .22)); B.add(boxG, '#d99c48', M(0, .22, 0, .4, .23, .028, .23)); B.add(sphG, '#ffffff', M(0, .235, 0, 0, .09, .008, .09)); };
    const chute = (B) => { const n = 10; for (let i = 0; i < n; i++) B.add(new THREE.SphereGeometry(1, 3, 6, i / n * 6.2832, 6.2832 / n, 0, 1.35), i % 2 ? '#f6efe2' : '#e0483a', M(0, .72, 0, 0, .46, .34, .46)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, p = new THREE.Vector3(Math.sin(a) * .44, .80, Math.cos(a) * .44), l = p.length(); B.add(cylG, '#e8e0d0', new THREE.Matrix4().compose(p.clone().multiplyScalar(.5).setY(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().setY(.6).normalize()), new THREE.Vector3(.006, .72, .006))); void l; } };
    // a Santa hat that has given up standing: the tip hangs to one side
    const santa = (B) => { const R = '#d42a35', W = '#fbfbff', n = 7; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; B.add(sphG, W, M(Math.sin(a) * .098, .012 + (i % 2) * .006, Math.cos(a) * .110, 0, .030, .031, .030)); }
      let x = 0, y = .02, a = 0; for (let i = 0; i < n; i++) { const r = .108 * (1 - i / n * .80), r2 = .108 * (1 - (i + 1) / n * .80), h = .040; B.add(new THREE.CylinderGeometry(r2 / r, 1, 1, 16), i % 2 ? '#c9252f' : R, M(x - Math.sin(a) * h / 2, y + Math.cos(a) * h / 2, -.004 * i, 0, r, h * 1.25, r * 1.08, 0, a)); x -= Math.sin(a) * h; y += Math.cos(a) * h; a += .34; } B.add(sphG, W, M(x - .01, y - .012, -.03, 0, .036, .036, .036)); };
    const bollard = (B) => { const I = '#23262f'; B.add(new THREE.CylinderGeometry(1, 1, 1, 16), I, M(0, .02, 0, 0, .19, .04, .19)); B.add(new THREE.CylinderGeometry(.82, 1, 1, 16), '#2e323d', M(0, .24, 0, 0, .105, .42, .105)); B.add(new THREE.SphereGeometry(1, 16, 9), '#3a3f4c', M(0, .47, 0, 0, .155, .065, .155)); for (let i = 0; i < 6; i++) B.add(sphG, '#7b8292', M(Math.cos(i * 1.047) * .15, .045, Math.sin(i * 1.047) * .15, 0, .018)); };
    // hoop, net and board; the ring is at the origin and the board stands behind it
    const hoop = (B) => { const O = '#f0602a'; B.add(new THREE.TorusGeometry(.25, .015, 6, 22), O, M(0, 0, 0, 0, 1, 1, 1, Math.PI / 2)); for (let i = 0; i < 12; i++) { const a = i * .5236, b = a + .5236, c = a - .5236, at = (h, r, y) => [Math.cos(h) * r, y, Math.sin(h) * r]; for (const h of [b, c]) { rod(B, at(a, .245, -.01), at((a + h) / 2, .195, -.15), .0045, '#ffffff'); rod(B, at((a + h) / 2, .195, -.15), at(a, .150, -.29), .0045, '#ffffff'); rod(B, at(a, .150, -.29), at((a + h) / 2, .135, -.40), .0045, '#ffffff'); } }
      B.add(boxG, '#f7f8fb', M(.42, .30, 0, 0, .03, .78, 1.16)); for (const [y, z, h, w] of [[.68, 0, .035, 1.18], [-.08, 0, .035, 1.18], [.30, .575, .79, .035], [.30, -.575, .79, .035], [.44, 0, .025, .46], [.12, 0, .025, .46], [.28, .22, .34, .025], [.28, -.22, .34, .025]]) B.add(boxG, '#d8322b', M(.418, y, z, 0, .036, h, w)); B.add(boxG, O, M(.32, 0, 0, 0, .16, .03, .10)); rod(B, [.44, .25, 0], [.86, .10, 0], .035, '#39405a'); rod(B, [.86, .22, 0], [.86, -2.35, 0], .055, '#39405a'); B.add(cylG, '#2a2f44', M(.86, -2.32, 0, 0, .20, .05, .20)); };
    const skin = cv(512, 256, (c, w, h) => { c.fillStyle = '#ee9142'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(170,84,26,.35)'; for (let y = 3; y < h; y += 7) for (let x = (y % 2) * 3; x < w; x += 7) c.fillRect(x, y, 2.4, 2.4); c.strokeStyle = '#2a1712'; c.lineWidth = 10; const l = (...q) => { c.beginPath(); q.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h))); c.stroke(); }; l([0, .5], [1, .5]); for (const x of [0, .25, .5, .75, 1]) l([x, 0], [x, 1]); for (const x of [.125, .625]) { c.beginPath(); c.ellipse(x * w, h * .5, w * .085, h * .33, 0, 0, 7); c.stroke(); } });
    const ballM = parkMat(new THREE.MeshStandardMaterial({ map: skin, roughness: .75 })), ballG = new THREE.SphereGeometry(.125, 24, 16), basket = () => { const m = new THREE.Mesh(ballG, ballM); m.castShadow = true; m.visible = false; S.add(m); return m; };
    this.proj = [0, 1].map(() => ({ boat: mk(boat), krafna: mk(krafna), ball: basket() })); const two = (f) => [mk(f), mk(f)];
    // glowing code that floats in the air while Mimi types
    const codeT = cv(256, 160, (c) => { c.fillStyle = 'rgba(8,26,40,.72)'; c.fillRect(0, 0, 256, 160); c.strokeStyle = '#6ff0ff'; c.lineWidth = 4; c.strokeRect(2, 2, 252, 156); c.font = '15px monospace'; ['while (wind) {', '  boats.push(fold(paper));', '  if (friday) deploy();', '}', '// TODO: tests'].forEach((l, i) => { c.fillStyle = ['#ffb35c', '#8ff7c8', '#ffffff', '#ffb35c', '#6f8ba0'][i]; c.fillText(l, 14, 32 + i * 26); }); });
    this.screenMat = new THREE.MeshBasicMaterial({ map: codeT, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false }); const screen = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, .39), this.screenMat); m.visible = false; m.renderOrder = 4; S.add(m); return m; };
    this.snack = { cake: mk(cake), bottle: mk(whisky), chute: mk(chute) };
    this.santa = [0, 1, 2, 3, 4].map(() => mk(santa));
    this.held = { krafna: two(krafna), ball: [basket(), basket()], whisky: two(whisky), cap: two(cap), hoop: two(hoop), bollard: two(bollard), boat: two(boat), bottle: two(bottle), mic: two(mic), screen: [screen(), screen()], phone: [0, 1].map(() => mk((B) => { B.add(boxG, '#15161b', M(0, 0, 0, 0, .10, .19, .014)); B.add(boxG, '#7fd0ff', M(0, 0, -.008, 0, .086, .165, .002)); B.add(sphG, '#444', M(.03, .07, .008, 0, .012, .012, .006)); })) };
    this.rope = [0, 1].map(() => this.cord(46, .020)); this.coil = [0, 1].map(() => this.cord(132, .0205)); // the line that runs, and the turns around whoever is tied up
    this.T = T; gear(this, mk, two, M, { boxG, sphG, cylG }); dojoGear(this, mk, two, M, { boxG, sphG, cylG }); garageGear(this, mk, two, M, { boxG, sphG, cylG }); // surfboards and lightning
    balletGear(this, mk, two, M, { sphG });
    summitGear(this, mk, two, M, { boxG, sphG, cylG });
    benchGear(this, mk, two, M, { boxG, sphG, cylG });
    printerGear(this, mk, two, M, { boxG, sphG, cylG }); // goblins and the printer
    this.bench = [0, 1].map(() => { const m = benchBatch().mesh(benchMat()); m.castShadow = true; m.visible = false; S.add(m); return m; });
    this.glowTex = cv(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    const beamT = cv(256, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); [['0', 'rgba(255,60,90,0)'], ['.12', 'rgba(255,70,80,.55)'], ['.24', 'rgba(255,170,40,.8)'], ['.38', 'rgba(255,240,150,1)'], ['.5', '#ffffff'], ['.62', 'rgba(255,250,190,1)'], ['.76', 'rgba(110,230,160,.8)'], ['.88', 'rgba(70,150,255,.55)'], ['1', 'rgba(90,60,255,0)']].forEach(([p, k]) => g.addColorStop(+p, k)); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    this.beamMat = new THREE.MeshBasicMaterial({ map: beamT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false, opacity: .8 }); this.beam = [0, 1].map(() => { const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.beamMat); b.visible = false; b.renderOrder = 4; S.add(b); return b; });
    const rays = cv(512, 512, (c, w) => { c.fillStyle = 'rgba(12,8,34,.80)'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); for (let i = 0; i < 46; i++) { c.rotate(6.283 / 46); c.fillStyle = `rgba(255,255,255,${i % 3 ? .05 : .15})`; c.beginPath(); c.moveTo(60, 0); c.lineTo(400, -7 - (i % 5) * 3); c.lineTo(400, 7 + (i % 4) * 3); c.fill(); } });
    this.dimMat = new THREE.MeshBasicMaterial({ map: rays, transparent: true, depthWrite: false, opacity: 0, toneMapped: false, fog: false }); this.dim = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), this.dimMat); this.dim.position.z = -.95; this.dim.renderOrder = 2; this.dim.visible = false; S.add(this.dim);
  }
  /** a rope: a tube through n points that can be moved every frame, with a twist drawn on it */
  cord(n, r, light = '#ffeec4', dark = '#c08f4e') {
    const K = 6, g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(new Float32Array(n * K * 3), 3).setUsage(THREE.DynamicDrawUsage), q = new THREE.BufferAttribute(new Float32Array(n * K * 3), 3).setUsage(THREE.DynamicDrawUsage), c = new Float32Array(n * K * 3), ix = [], A = new THREE.Color(light), D = new THREE.Color(dark);
    for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) { (((i + k) % 3) ? A : D).toArray(c, (i * K + k) * 3); if (i < n - 1) { const a = i * K + k, b = i * K + (k + 1) % K; ix.push(a, a + K, b, b, a + K, b + K); } } g.setAttribute('position', p); g.setAttribute('normal', q); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, this.ropeMat || (this.ropeMat = parkMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 })))); m.frustumCulled = false; m.castShadow = true; m.visible = false; m.userData = { n, r, K, p, q, pts: Array.from({ length: n }, () => new THREE.Vector3()) }; this.scene.add(m); return m;
  }
  /** lay a rope along f(u, point), u from 0 to 1 */
  lay(m, f) {
    const { n, r, K, p, q, pts } = m.userData, t = new THREE.Vector3(), a = new THREE.Vector3(.31, .2, .93), b = new THREE.Vector3(); for (let i = 0; i < n; i++) f(i / (n - 1), pts[i]);
    for (let i = 0; i < n; i++) { t.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]); if (t.lengthSq() < 1e-10) t.set(0, 1, 0); t.normalize(); a.addScaledVector(t, -a.dot(t)); if (a.lengthSq() < 1e-6) a.set(t.y, -t.x, .01); a.normalize(); b.crossVectors(t, a); for (let k = 0; k < K; k++) { const h = k / K * Math.PI * 2, x = Math.cos(h), y = Math.sin(h), nx = a.x * x + b.x * y, ny = a.y * x + b.y * y, nz = a.z * x + b.z * y; q.setXYZ(i * K + k, nx, ny, nz); p.setXYZ(i * K + k, pts[i].x + nx * r, pts[i].y + ny * r, pts[i].z + nz * r); } } p.needsUpdate = q.needsUpdate = true; m.visible = true;
  }
  update(dt, cam) {
    const R = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), U = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), P = this.pos.array, V = this.uv.array, C = this.col.array; let n = 0;
    this.parts = this.parts.filter((p) => (p.t += dt) < p.life);
    for (const p of this.parts) {
      p.vy -= p.g * dt; const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vz *= d; if (!p.g) p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .02 && p.g) { p.y = .02; p.vy *= -.3; p.vx *= .7; } p.r += p.dr * dt; p.s += p.ds * dt;
      const k = p.t / p.life, a = p.a * (k > .65 ? (1 - k) / .35 : 1), s = Math.max(0, p.s), c = Math.cos(p.r), q = Math.sin(p.r), fl = p.flip ? Math.cos(p.t * 11 + p.r) : 1; this.c.set(p.col); const o = n * 12, h = n * 8, e = n * 16, tx = (p.tex % CELL) / CELL, ty = 1 - ((p.tex >> 2) + 1) / CELL;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j], v) => { const x = i * s * p.sx * fl, y = j * s, X = x * c - y * q, Y = x * q + y * c; P[o + v * 3] = p.x + R.x * X + U.x * Y; P[o + v * 3 + 1] = p.y + R.y * X + U.y * Y; P[o + v * 3 + 2] = p.z + R.z * X + U.z * Y; V[h + v * 2] = tx + (i * .5 + .5) / CELL; V[h + v * 2 + 1] = ty + (j * .5 + .5) / CELL; C[e + v * 4] = this.c.r * a; C[e + v * 4 + 1] = this.c.g * a; C[e + v * 4 + 2] = this.c.b * a; C[e + v * 4 + 3] = a * p.solid; }); n++;
    }
    this.mesh.geometry.setDrawRange(0, n * 6); this.pos.needsUpdate = this.uv.needsUpdate = this.col.needsUpdate = true;
    this.words = this.words.filter((w) => { w.t += dt; const k = w.t / .85, s = w.s * (w.t < .09 ? .5 + w.t / .09 * .75 : 1.12 - Math.min(.12, (w.t - .09) * 1.2)); w.sp.scale.set(1.15 * s, .43 * s, 1); w.sp.position.y += dt * .35; { const v = w.v || (w.v = new THREE.Vector3()), half = Math.tan(cam.fov * Math.PI / 360) * Math.max(.5, cam.position.z - .8); w.sp.position.y = Math.min(w.sp.position.y, cam.position.y + half * .92 - .20 * w.s + (this.tilt || 0)); const wide = half * cam.aspect - .5 * w.s; w.sp.position.x = Math.max(cam.position.x - wide, Math.min(cam.position.x + wide, w.sp.position.x)); } w.sp.position.x += w.vx * dt; w.sp.material.opacity = k > .7 ? (1 - k) / .3 : 1; if (k >= 1) this.kill(w); return k < 1; });
  }
  clear() { this.parts.length = 0; this.words.forEach((w) => this.kill(w)); this.words = []; }
}
export { T };
