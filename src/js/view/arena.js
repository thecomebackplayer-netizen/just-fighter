// The park behind the Samobor museum: tarmac by the stairs, benches, the lantern, the lawn below,
// the yellow museum, tall conifers, and the summer-evening lights. Everything is built in code.
import * as THREE from '../../vendor/three.js'; import { edge } from './looks.js';

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const PT = {}; const PARK = ['asphalt.jpg', 'asphaltn.jpg', 'grass.jpg', 'wood.jpg', 'bark.jpg', 'roof.jpg', 'wall.jpg', 'clouds.jpg', 'leaves.png', 'maple.png', 'fir.png', 'tuft.png'];
/** fetch a set of painted textures */
export const loadPictures = async (base, names, tick, out = {}) => { await Promise.all(names.map(async (f) => {
  const r = await fetch(base + f); if (!r.ok) throw new Error(f + ' ' + r.status); const b = await r.blob(), im = new Image(); tick && tick(b.size); im.src = URL.createObjectURL(b); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error(f)); });
  const t = new THREE.Texture(im), n = f.split('.')[0]; if (n !== 'asphaltn' && n !== 'clouds') t.colorSpace = THREE.SRGBColorSpace; if (!f.endsWith('png')) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; out[n] = t; })); return out; };
export const loadPark = (base, tick) => loadPictures(base, PARK, tick, PT);
/** 0 = photo-like park, 1 = painted anime background */
/** December and January are white */
export const winterNow = (d = new Date()) => (globalThis.SEASON ? globalThis.SEASON === 'winter' : d.getMonth() === 11 || d.getMonth() === 0);
const snowy = { value: 0 };
export const ani = { value: 0 }; export const wind = { value: 0 }; export const breeze = { x: 0 };
const PAINT = `if (uAni > .5) { vec3 dc = max(diffuseColor.rgb, vec3(.004)), dl = reflectedLight.directDiffuse / dc; float l = max(dl.r, max(dl.g, dl.b)); vec3 ti = dl / max(l, .001); float q = smoothstep(.22, .30, l) * .52 + smoothstep(.62, .72, l) * .30; vec3 am = reflectedLight.indirectDiffuse / dc; float g = dot(dc, vec3(.3, .55, .15)); dc = max(vec3(0.), mix(vec3(g), dc, 1.28)); outgoingLight = dc * (am * .95 * mix(vec3(.86, .88, 1.08), vec3(1.), q) + ti * q) + totalEmissiveRadiance; }`;
/** every park material: shared fog and light, but can switch to flat painted shades; leaves move in the wind */
export function parkMat(m, { bias = 2.5, sway = 0, more } = {}) {
  m.onBeforeCompile = (s) => { s.uniforms.uAni = ani; s.uniforms.uWind = wind; s.uniforms.uSnow = snowy; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAni, uSnow;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (uSnow > .5) { float up = (vec4(normal, 0.) * viewMatrix).y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .86, .98), smoothstep(.30, .68, up) * /*soft*/1.); }').replace('#include <map_fragment>', `#ifdef USE_MAP\n diffuseColor *= texture2D(map, vMapUv, uAni * ${bias.toFixed(1)});\n#endif`).replace('#include <opaque_fragment>', PAINT + '\n#include <opaque_fragment>');
    if (sway) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float wa = uWind + position.x * .7 + position.z * .9; transformed += vec3(sin(wa * 1.3) + .5 * sin(wa * 3.1 + position.y), .35 * sin(wa * 2.3 + position.x * 3.), cos(wa * 1.1)) * ${sway.toFixed(3)} * (.4 + uv.y); }`); if (sway) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <opaque_fragment>', 'outgoingLight *= .72 + .28 * smoothstep(-.4, .6, normal.y);\n#include <opaque_fragment>'); if (more) more(s); };
  m.customProgramCacheKey = () => 'park' + bias + sway + (more ? more.toString().length : 0); return m;
}
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const rr = (a, b) => a + (b - a) * rnd();
const col = (h) => new THREE.Color(h);

/** Collects coloured shapes and hands back one mesh, so the whole park is only a few draw calls. */
class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  add(geo, color, m, shade) {
    const g = geo.index ? geo : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, b = this.p.length / 3, v = new THREE.Vector3(), nm = m && new THREE.Matrix3().getNormalMatrix(m), c = col(color);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const ly = v.y; if (m) v.applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i); if (m) v.applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      const k = shade ? shade(ly, i) : 1; if (C) this.c.push(c.r * C.getX(i) * k, c.g * C.getY(i) * k, c.b * C.getZ(i) * k); else this.c.push(c.r * k, c.g * k, c.b * k);
      this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i);
    return this;
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i.length && this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); return new THREE.Mesh(g, mat);
  }
}
const oneLeaf = () => cv(64, 64, (c) => { c.translate(32, 32); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -30); c.bezierCurveTo(20, -14, 18, 12, 1.5, 22); c.lineTo(3, 31); c.lineTo(-1, 31); c.lineTo(-1.5, 22); c.bezierCurveTo(-18, 12, -20, -14, 0, -30); c.fill(); c.strokeStyle = 'rgba(80,40,15,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -26); c.lineTo(0, 24); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { c.moveTo(0, 14 - i * 10); c.lineTo(s * 11, 5 - i * 10); } c.stroke(); });
const M = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
const boxG = new THREE.BoxGeometry(1, 1, 1), cylG = new THREE.CylinderGeometry(1, 1, 1, 8), sphG = new THREE.SphereGeometry(1, 10, 7);
const rod = (B, a, b, r, c) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), l = D.length(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()); B.add(cylG, c, new THREE.Matrix4().compose(A.addScaledVector(D, .5), q, new THREE.Vector3(r, l, r))); };

export const benchMat = () => parkMat(new THREE.MeshStandardMaterial({ vertexColors: true, map: PT.wood, roughness: .62 }), { more: (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'float iron = step(vColor.r, .03); diffuseColor.rgb = mix(diffuseColor.rgb * 2.5, vec3(1.), iron);\n#include <color_fragment>').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.8, .38, step(vColor.r, .03));'); } });
/** A park bench: worn slats on curled iron arms. Also used as a throw prop. */
export function benchBatch(B = new Batch(), at = new THREE.Matrix4()) {
  const add = (g, c, m) => B.add(g, c, at.clone().multiply(m)), wood = ['#6a5140', '#5d4738', '#735a47', '#665044'];
  for (let i = 0; i < 4; i++) add(boxG, wood[i], M(0, .455, .17 - i * .115, 0, 1.7, .036, .095));
  for (let i = 0; i < 3; i++) add(boxG, wood[(i + 1) % 4], M(0, .58 + i * .125, -.255 - i * .035, 0, 1.7, .10, .034, -.27));
  const tor = new THREE.TorusGeometry(.075, .017, 6, 12, 5), I = '#17181b';
  for (const x of [-.72, .72]) {
    const r = (a, b, t = .02) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), l = D.length(); add(cylG, I, new THREE.Matrix4().compose(A.addScaledVector(D, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()), new THREE.Vector3(t, l, t))); };
    r([x, 0, .24], [x, .44, .17]); r([x, 0, -.30], [x, .44, -.20]); r([x, .43, .2], [x, .43, -.22]); r([x, .43, -.20], [x, .93, -.345]); r([x, .68, -.26], [x, .70, .16]); r([x, .44, .19], [x, .56, .21]); add(tor, I, M(x, .635, .18, Math.PI / 2)); add(sphG, I, M(x, .955, -.365, 0, .035)); add(tor, I, M(x, .20, .245, Math.PI / 2, .6)); r([x, .04, .24], [x, .04, -.30], .014); for (let i = 0; i < 4; i++) add(sphG, '#8a8c90', M(x, .474, .17 - i * .115, 0, .011)); for (let i = 0; i < 3; i++) add(sphG, '#8a8c90', M(x, .585 + i * .125, -.232 - i * .035, 0, .011));
  }
  return B;
}

const groundY = (x, z) => { // tarmac is level, then the bank drops to the lawn, then the hill climbs behind it
  const edge = -2.35 + .22 * Math.sin(x * .23 + .6) - .012 * x * x * (Math.abs(x) > 6 ? .8 : .15); const d = edge - z;
  let y = d < 0 ? 0 : -.95 * Math.min(1, d / 2.4) ** 1.0 * (d < 2.4 ? (3 - 2 * Math.min(1, d / 2.4)) * Math.min(1, d / 2.4) : 1);
  const h = Math.max(0, -z - 21 - Math.max(0, x) * 1.1); y += Math.min(9, h * .5) + (h > 0 ? .3 * Math.sin(x * .5) * Math.min(1, h * .2) : 0);
  if (x > .72 && x < 2.58 && z < -2.45 && z > -4.8) y -= .5; // room for the steps
  return y;
};

export const TIMES = [
  { name: 'afternoon', top: '#2f77cf', mid: '#7fb7ea', low: '#cfe4f2', sun: '#fff0d2', sunI: 4.3, dir: [4.5, 6.2, 4.4], sky: '#d3dee8', ground: '#77703f', hemi: .95, fog: '#a9c4d6', lamp: 0, glow: .0, rim: '#5f8fc4', exp: 1.2 },
  { name: 'sunset', top: '#3b4f94', mid: '#d98a6a', low: '#ffcf87', sun: '#ffb066', sunI: 4.6, dir: [-6.5, 3.1, 4], sky: '#c9a6b8', ground: '#6c5138', hemi: .85, fog: '#d9a37c', lamp: .55, glow: .55, rim: '#ff9e63', exp: 1.08 },
  { name: 'evening', top: '#08103a', mid: '#14307e', low: '#2f5fae', sun: '#b4caff', sunI: 2.2, dir: [-4, 6, 4], sky: '#8297e0', ground: '#5b4a38', hemi: 1.15, fog: '#16224f', lamp: 1, glow: 1, rim: '#7da0ff', exp: 1.1 },
];

const DRAWN = [
  { top: '#1d2f55', mid: '#4a6892', low: '#d59a72', sun: '#ffe3c0', sunI: 2.5, dir: [2.6, 5, 6.5], sky: '#7f9cd0', ground: '#4a4a52', hemi: 1.5, fog: '#4d6286', exp: 1, lamp: .25, glow: .30, burn: '#ffa04a', shade: '#666c9c', lit: '#fff6ec', mist: '#3b5588', thick: .72, sat: .92, tint: '#a9b7e2', beam: '#33466e' },
  { top: '#2a2350', mid: '#a3456a', low: '#ff9f55', sun: '#ffc490', sunI: 2.5, dir: [-2.6, 4.6, 6.5], sky: '#a884b8', ground: '#5a3f40', hemi: 1.35, fog: '#a8645c', exp: 1, lamp: .7, glow: .7, burn: '#ff7a2e', shade: '#70528a', lit: '#ffe8d2', mist: '#a5586a', thick: .80, sat: .98, tint: '#e2c6c8', beam: '#7a3a20' },
  { top: '#050a22', mid: '#13255a', low: '#33528f', sun: '#c8d8ff', sunI: 2.3, dir: [2.2, 5.4, 6.5], sky: '#6480c8', ground: '#3a3444', hemi: 1.25, fog: '#1b2b5a', exp: 1, lamp: 1, glow: 1, burn: '#ffb04e', shade: '#4a5490', lit: '#e6ecff', mist: '#21356b', thick: .75, sat: .98, tint: '#d2dcff', beam: '#1a2c60' },
].map((o, i) => ({ ...TIMES[i], ...o }));

/** the same three rounds inside the bar: late afternoon, the lamps come on, long after midnight */
const BAR = [
  { top: '#2a1c12', mid: '#4a3420', low: '#6a4a28', sun: '#ffeccc', sunI: 3.3, dir: [3.5, 6, 6.4], sky: '#ffe2ae', ground: '#5a3420', hemi: 1.0, fog: '#5a3f22', lamp: .55, glow: .35, rim: '#8fb4e8', exp: 1.05, day: '#cfe2f4' },
  { top: '#20130c', mid: '#3a2414', low: '#5a3618', sun: '#ffc98a', sunI: 3.4, dir: [-3.5, 6, 6], sky: '#f0b878', ground: '#4a2614', hemi: .80, fog: '#46290f', lamp: 1.1, glow: .8, rim: '#ff9e63', exp: 1.05, day: '#ff9a62' },
  { top: '#0c0a18', mid: '#1c1830', low: '#2c2448', sun: '#d8c8ff', sunI: 2.4, dir: [-3, 6.5, 6], sky: '#9a88d8', ground: '#3a2018', hemi: .75, fog: '#1e1838', lamp: 1.4, glow: 1, rim: '#ff6fa8', exp: 1.1, day: '#24376e' },
];
const BAR_DRAWN = [
  { sunI: 2.7, dir: [2.4, 5, 6.5], sky: '#e0c496', hemi: 1.9, burn: '#ffb04a', shade: '#7c6a86', lit: '#fff4e2', mist: '#6a4a34', thick: .60, sat: .94, tint: '#d6c4b0', beam: '#5a3a14' },
  { sunI: 2.7, dir: [-2.4, 5, 6.5], sky: '#d09468', hemi: 1.6, burn: '#ff8a2e', shade: '#7a5674', lit: '#ffe6c4', mist: '#6a3424', thick: .65, sat: .96, tint: '#d6b8a0', beam: '#5a2a10' },
  { sunI: 2.5, dir: [2, 5, 6.5], sky: '#847ad0', hemi: 1.6, burn: '#ff6a9a', shade: '#55508c', lit: '#efe6ff', mist: '#352a5e', thick: .70, sat: .96, tint: '#c8c0f0', beam: '#2c2260' },
].map((o, i) => ({ ...BAR[i], ...o }));
/** the square: a bright cold noon, a pink sunset, a blue evening full of lamps */
const SQUARE = [{ dir: [4.5, 6.2, 5.4], day: '#dcecf8' }, { dir: [-6, 4.2, 5], day: '#ffb488' }, { day: '#1c2c60' }].map((o, i) => ({ ...TIMES[i], ...o }));
const SQUARE_DRAWN = [
  { top: '#3f7cc4', mid: '#9cc4e6', low: '#fbe6c8', sun: '#ffeccb', sunI: 3.3, dir: [2.6, 5, 6.5], sky: '#b4c8ea', ground: '#8a8078', hemi: 2.1, fog: '#a8bcd8', lamp: .12, glow: .12, burn: '#ffb45e', shade: '#7078a4', lit: '#fff8ee', mist: '#c0d8f2', thick: .46, sat: 1.10, tint: '#fbf6f4', beam: '#4a5468' },
  { top: '#34306a', mid: '#b8587a', low: '#ffb468', sun: '#ffc490', sunI: 2.7, dir: [-2.6, 4.6, 6.5], sky: '#b490bc', ground: '#5a4448', hemi: 1.45, fog: '#b8706a', lamp: .75, glow: .75, burn: '#ff7a2e', shade: '#74568c', lit: '#ffe8d2', mist: '#b0647a', thick: .62, sat: 1.04, tint: '#ecd0cc', beam: '#7a3a20' },
  { top: '#060c28', mid: '#182c66', low: '#4a62a0', sun: '#c8d8ff', sunI: 2.3, dir: [2.2, 5.4, 6.5], sky: '#6c86cc', ground: '#443a44', hemi: 1.35, fog: '#22346a', lamp: 1, glow: 1, burn: '#ffb04e', shade: '#4a5490', lit: '#e6ecff', mist: '#2a3f78', thick: .60, sat: 1.04, tint: '#d8e0ff', beam: '#1a2c60' },
].map((o, i) => ({ ...SQUARE[i], ...o }));
const setsOf = (map) => (map === 'trg' || map === 'kapljica' ? (ani.value ? SQUARE_DRAWN : SQUARE) : map === 'vanda' ? (ani.value ? BAR_DRAWN : BAR) : ani.value ? DRAWN : TIMES);

export class Arena {
  constructor(scene, rimUniform) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.rim = rimUniform; seed = 11;
    this.sky(); this.lights(); this.ground(); this.stairs(); this.furniture(); this.trees(); this.museum(); this.festival(); this.pigeons();
    this.t = 0; this.map = 'park'; snowy.value = winterNow() ? 1 : 0; this.setTime(0, true);
  }
  /** 'park', 'vanda', 'trg' or 'kapljica'; a place is only built when somebody goes there */
  setMap(map, build) {
    if (map === this.map) return false; this.map = map; snowy.value = map === 'park' && winterNow() ? 1 : 0; const S = this.sites || (this.sites = {}); if (map !== 'park' && !S[map]) { S[map] = build(map); this.scene.add(S[map].group); if (S[map].live) this.scene.add(S[map].live); }
    this.group.visible = map === 'park'; for (const k in S) S[k].group.visible = k === map; this.site = S[map] || null; if (map === 'trg' || map === 'kapljica') this.site.group.add(this.skyMesh); else this.group.add(this.skyMesh); this.showLive(true);
    this.lamp.position.set(...{ park: [-.3, 3.5, 2.2], vanda: [.72, 2.35, -2.2], trg: [.55, 3.1, 1.4], kapljica: [1.2, 3.0, 1.3] }[map]); this.setTime(0, true); return true;
  }
  /** the moving things that are not part of the painting */
  showLive(on) { this.live.visible = on && this.map === 'park'; for (const k in this.sites) if (this.sites[k].live) this.sites[k].live.visible = on && k === this.map; }
  sky() {
    this.skyU = { top: { value: col('#fff') }, mid: { value: col('#fff') }, low: { value: col('#fff') }, night: { value: 0 }, clouds: { value: PT.clouds }, uAni: ani, uWind: wind, sunD: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: col('#fff') } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top, mid, low; uniform float night, uAni, uWind; uniform sampler2D clouds; uniform vec3 sunD, sunC;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23)))*43758.5); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 q = normalize(d); float y = clamp(q.y, 0., 1.); vec3 c = mix(low, mid, smoothstep(0.02,.24,y)); c = mix(c, top, smoothstep(.2,.75,y));
        vec2 p = vec2(atan(q.x, -q.z) / 6.2832 * 2. + uWind * .0012, clamp(q.y * 1.9 - .02, .01, .99)); vec3 k = texture2D(clouds, p).rgb; float sd = max(0., dot(q, sunD));
        c += sunC * (pow(sd, 6.) * .16 + pow(sd, 90.) * .5) * (1. - night * .8);
        vec3 cl = mix(mix(low, vec3(1.), .75), sunC * 1.15, pow(sd, 3.) * .6); c = mix(c, cl, k.r * smoothstep(.02, .14, q.y) * smoothstep(1., .6, q.y) * (.85 - .62 * night) * (1. - uAni));
        vec3 dr = mix(mix(mid, low, .55), mix(vec3(1.), sunC, .35), smoothstep(.35, .62, k.b)); c = mix(c, dr, smoothstep(.4, .6, k.g) * uAni * (1. - .55 * night));
        float tr = abs(q.y - .30 + q.x*.28); c += (1.-night)*.22*smoothstep(.0035,.0,tr)*smoothstep(-.7,-.1,q.x)*smoothstep(.5,.0,q.x);
        vec2 s = q.xz/(q.y+.3)*70.; float st = step(.9965, h(floor(s))) * smoothstep(.5,.1,length(fract(s)-.5)); c += st*night*.8*smoothstep(.1,.4,y);
        gl_FragColor = vec4(c,1.); #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace('vec4(c,1.); #include', 'vec4(c,1.);\n#include') });
    const s = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), m); s.renderOrder = -10; this.skyMesh = s; this.group.add(s);
  }
  lights() {
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); this.sun = new THREE.DirectionalLight(0xffffff, 1); this.sun.castShadow = true;
    const c = this.sun.shadow.camera; c.left = -5; c.right = 5; c.top = 4; c.bottom = -2.6; c.near = 1; c.far = 24; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .016; this.sun.shadow.radius = 3;
    this.back = new THREE.DirectionalLight(0xffffff, 0); this.scene.add(this.back, this.back.target);
    this.lamp = new THREE.PointLight(0xffc88a, 0, 14, 1.3); this.lamp.position.set(-.3, 3.5, 2.2);
    this.scene.add(this.hemi, this.sun, this.sun.target, this.lamp); this.scene.fog = new THREE.Fog(0xffffff, 22, 130);
  }
  ground() {
    const g = new THREE.PlaneGeometry(90, 66, 150, 120); g.rotateX(-Math.PI / 2); g.translate(0, 0, -23); const P = g.attributes.position; const uv = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { let x = P.getX(i), z = P.getZ(i); // squeeze detail towards the fight
      const u = x / 45, w = (z - 10) / -66; x = 45 * Math.sign(u) * Math.abs(u) ** 1.5; z = 10 - 66 * w ** 1.45; P.setXYZ(i, x, groundY(x, z), z); uv.setXY(i, x, z); }
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: 1, normalMap: PT.asphaltn }); m.userData.wet = { value: 0 };
    parkMat(m, { more: (s) => {
      Object.assign(s.uniforms, { tG: { value: PT.grass }, tT: { value: PT.asphalt }, tN: { value: PT.asphaltn }, wet: m.userData.wet });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vW; uniform sampler2D tG, tT, tN; uniform float wet; float wetK, hard;
        float hh(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23)))*43758.5); }
        float nn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }`)
        .replace(/#ifdef USE_MAP[^]*?#endif/, `
        float ed = -2.35 + .22*sin(vW.x*.23+.6) - .012*vW.x*vW.x*(abs(vW.x)>6. ? .8 : .15); float d = ed - vW.y; float N = nn(vW*.7)*.6+nn(vW*2.3)*.4; float bi = uAni * 2.2;
        vec3 g1 = texture2D(tG, vW*.37, bi).rgb, g2 = texture2D(tG, vW.yx*.113 + .3, bi).rgb; vec3 gr = g1 * mix(vec3(1.), g2 * 3.2, .45) * mix(.78,1.16,N) * mix(vec3(1.), vec3(1.25,1.02,.70), smoothstep(.55,.85,nn(vW*.33+7.))*.7);
        vec3 ta = texture2D(tT, vW*.43, bi).rgb * mix(.50, .85, uAni); ta *= mix(.80, 1.12, nn(vW*.5+3.)) * mix(.9, 1.06, nn(vW * vec2(.22, 2.6))); vec3 patchC = texture2D(tT, vW*.7 + .4, bi).rgb * .74; vec2 pq = vW - vec2(2.6, .55); float pa = step(max(abs(pq.x + pq.y*.2) - 1.15, abs(pq.y) - .62), 0.); float pe = smoothstep(.05, .0, abs(max(abs(pq.x + pq.y*.2) - 1.15, abs(pq.y) - .62))); ta = mix(ta, patchC, pa) * (1. - .45 * pe);
        float pud = smoothstep(.56,.66,nn(vW*vec2(.50,.85)+1.7) + .10 * nn(vW * 5.)) * (1. - pa); wetK = pud; ta *= mix(1., .55, pud * wet) * mix(1., .86, wet * .5);
        float path = min(abs(vW.y + 9.6 + .12*vW.x + .5*sin(vW.x*.2)) - 1.0, max(abs(vW.x - 1.7 - (vW.y+4.)*-.12) - .95, max(vW.y + 4.6, -9.8 - vW.y))); path = min(path, max(abs(vW.x + 7. + (vW.y+9.)*.25) - .9, max(-22. - vW.y, vW.y + 9.)));
        path += (nn(vW * 7.) - .5) * .10; vec3 pv = texture2D(tT, vW*.6, bi).rgb*vec3(1.45,1.36,1.2) * (.9 + .2 * N);
        vec3 c = d < 0. ? ta : mix(pv, gr * (1. - .4 * smoothstep(.35, .0, path)), smoothstep(-.03,.03,path)); if(d>0. ) c = mix(c, vec3(.085,.060,.025)*(.5+N) + gr * .28, smoothstep(-18.,-24.,vW.y)*.9); if (d > 0.) c *= mix(.55, 1., smoothstep(.1, .55, d));
        float jx = abs(fract(vW.x*1.1)-.5), k = smoothstep(.125,.112,abs(d-.02)); vec3 kerb = texture2D(tT, vW*vec2(.9, 1.4), bi).rgb*vec3(1.25,1.2,1.08)*(.7+.5*nn(vec2(floor(vW.x*1.1+.5)*7., 1.)))*(.35+.65*smoothstep(.0,.025,jx)) * (.75 + .35 * smoothstep(-.1, .1, d)); c = mix(c, kerb, k); c *= mix(1., .6, smoothstep(.10, .0, abs(d + .15)) * (1. - k));
        hard = max(step(d, 0.), 1. - smoothstep(-.03, .03, path)); wetK *= step(d,-.12)*wet; diffuseColor.rgb *= c;`)
        .replace('/*soft*/1.', '(1. - hard * (.62 + .30 * nn(vW * vec2(.8, 2.2)) - .55 * smoothstep(.62, .80, nn(vW * vec2(.45, .9) + 4.))))')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(1., .82, hard), .045, wetK);')
        .replace('#include <normal_fragment_maps>', 'vec3 tn = texture2D(tN, vW * .43).xyz * 2. - 1.; normal = normalize(normal + (viewMatrix * vec4(tn.x, 0., -tn.y, 0.)).xyz * hard * (1. - wetK) * .8 * (1. - uAni));');
    } });
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.userData.floor = true; this.groundMat = m; this.live = new THREE.Group(); this.scene.add(this.live); this.group.add(mesh);
    // tufts of grass where the lawn meets the kerb
    const T = new Batch(), q = new THREE.PlaneGeometry(1, 1); q.translate(0, .5, 0); for (let i = 0; i < 420; i++) { const x = rr(-9, 9), z = -2.55 - .012 * x * x * .15 + .22 * Math.sin(x * .23 + .6) - rnd() ** 2 * 5; if (x > .45 && x < 3.0) continue; const s = rr(.16, .36), b0 = T.n.length; T.add(q, ['#ffffff', '#e8f0d0', '#fff2c8'][i % 3], M(x, groundY(x, z) - .02, z, rr(-.7, .7), s * 1.3, s, 1), (y) => .55 + .55 * y); for (let k = b0; k < T.n.length; k += 3) { T.n[k] = 0; T.n[k + 1] = 1; T.n[k + 2] = .2; } }
    this.group.add(T.mesh(parkMat(new THREE.MeshLambertMaterial({ map: PT.tuft, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide }), { bias: 1, sway: .012 })));
  }
  stairs() {
    const B = new Batch(), stone = '#b9b3a6', I = '#15161a'; const x0 = .75, x1 = 2.55, n = 6;
    for (let i = 0; i < n; i++) B.add(boxG, i % 2 ? stone : '#aca698', M((x0 + x1) / 2, -.08 - i * .165, -2.55 - i * .34, 0, x1 - x0, .17, .40), (y) => (y > 0 ? 1 : .62));
    for (const x of [x0 - .1, x1 + .1]) { B.add(boxG, '#9b958a', M(x, -.52, -3.4, 0, .16, .9, 2.3));
      const top = [x, 1.0, -2.25], bot = [x, .02, -4.45]; rod(B, [x, -.1, -2.25], top, .028, I); rod(B, [x, -1.05, -4.45], bot, .028, I); rod(B, [x, -.6, -3.35], [x, .51, -3.35], .022, I);
      rod(B, top, bot, .03, I); rod(B, [x, .55, -2.25], [x, -.43, -4.45], .02, I); rod(B, [x, 1.0, -2.25], [x, 1.0, -1.98], .03, I); }
    const m = B.mesh(parkMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, map: PT.asphalt, color: 0xffffff }), { more: (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vec3(1.), diffuseColor.rgb * 2.6, step(.1, vColor.r)); \n#include <color_fragment>'); } })); m.castShadow = true; m.receiveShadow = true; this.group.add(m);
  }
  furniture() {
    const B = new Batch(), I = '#1b1c20';
    this.benchSpots = [[-2.55, -1.95, .06], [4.35, -1.95, -.08]]; for (const [x, z, r] of this.benchSpots) benchBatch(B, M(x, 0, z, r));
    for (const [x, z, r] of [[-5.6, -8.2, .1], [6.6, -7.9, -.2], [-11, -8.8, 0], [9.6, -11.5, 3.0]]) benchBatch(B, M(x, groundY(x, z), z, r));
    // the lantern beside the stairs
    const X = .15, Z = -2.18; rod(B, [X, 0, Z], [X, 2.75, Z], .038, I); rod(B, [X, 0, Z], [X, .55, Z], .07, I); B.add(cylG, I, M(X, .04, Z, 0, .13, .08, .13)); B.add(cylG, I, M(X, .58, Z, 0, .085, .05, .085)); B.add(cylG, I, M(X, 2.75, Z, 0, .09, .04, .09));
    const cage = new THREE.CylinderGeometry(.19, .11, .36, 6), cap = new THREE.ConeGeometry(.25, .18, 6); B.add(cap, I, M(X, 3.22, Z)); B.add(sphG, I, M(X, 3.34, Z, 0, .03));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; rod(B, [X + Math.sin(a) * .11, 2.77, Z + Math.cos(a) * .11], [X + Math.sin(a) * .19, 3.13, Z + Math.cos(a) * .19], .011, I); }
    // bin, sign, young trees with stakes
    B.add(new THREE.CylinderGeometry(.2, .17, .62, 10), '#3d5a45', M(-4.35, .36, -2.0)); B.add(cylG, I, M(-4.35, .69, -2.0, 0, .215, .03, .215)); rod(B, [-4.35, 0, -2.2], [-4.35, .8, -2.2], .03, I);
    for (const [x, z] of [[-3.6, -6.3], [4.4, -6.6], [8.6, -6.2]]) { const y = groundY(x, z); for (const [a, b] of [[-.35, 0], [.35, 0], [0, -.35]]) rod(B, [x + a, y, z + b], [x + a, y + 1.5, z + b], .03, '#8a6e4b'); rod(B, [x, y, z], [x + .05, y + 2.9, z], .03, '#6e5a44'); for (let i = 0; i < 9; i++) { const a = i * 2.4, h = 1.6 + i * .15; rod(B, [x, y + h, z], [x + Math.cos(a) * .5, y + h + .5, z + Math.sin(a) * .4], .012, '#6e5a44'); } }
    // the little bridge and a wall beyond the lawn
    const m = B.mesh(benchMat()); m.castShadow = true; m.receiveShadow = true; this.group.add(m);
    this.lampGlass = new THREE.MeshBasicMaterial({ color: 0xffffff }); const gl = new THREE.Mesh(cage, this.lampGlass); gl.position.set(X, 2.95, Z); this.group.add(gl);
  }
  trees() {
    const mk = (map, sway) => parkMat(new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide }), { bias: 1.2, sway });
    // conifers: tiers of drooping branches around a trunk
    const quad = new THREE.PlaneGeometry(1, 1, 1, 1);
    const conifer = (B, T, x, z, h, w, tint) => {
      const y = groundY(x, z) - .1; T.add(cylG, '#4a3a2c', M(x, y + h * .45, z, 0, h * .016, h * .9, h * .016)); const tiers = Math.round(6 + h * .75);
      for (let i = 0; i < tiers; i++) { const t = i / tiers, R = (w * (1 - t) ** .85 + .12) * rr(.86, 1.1), n = Math.max(5, Math.round(10 - t * 4)); for (let k = 0; k < n; k++) { const a = (k + (i % 2) * .5 + rnd() * .3) / n * Math.PI * 2, L = R * rr(.72, 1.15), yy = y + h * (.10 + .88 * t) + L * .1 + rr(-.12, .12);
        const g = quad, m = new THREE.Matrix4().makeTranslation(x, yy, z).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeRotationX(.50 + .25 * (1 - t))).multiply(new THREE.Matrix4().makeTranslation(0, 0, L / 2)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(L * .95, -L, 1));
        const b0 = B.n.length; B.add(g, tint, m, (ly) => (ly > 0 ? .62 : 1.35) * rr(.8, 1.15)); for (let q = b0; q < B.n.length; q += 3) { B.n[q] = Math.sin(a) * .7; B.n[q + 1] = .6; B.n[q + 2] = Math.cos(a) * .7; } } }
    };
    const broad = (B, T, x, z, h, w, tint, trunk = '#6d5b49') => {
      const y = groundY(x, z) - .1; T.add(new THREE.CylinderGeometry(.6, 1, 1, 8), trunk, M(x, y + h * .28, z, 0, h * .03, h * .56, h * .03)); for (let i = 0; i < 6; i++) { const a = i * 1.1 + rnd(), e = [x + Math.cos(a) * w * .5, y + h * rr(.6, .8), z + Math.sin(a) * w * .5]; rod(T, [x, y + h * rr(.32, .5), z], e, h * .009, trunk); }
      for (let i = 0; i < 130; i++) { const a = rnd() * 7, u = rr(-.75, 1), r = Math.sqrt(1 - Math.min(1, u * u)) * rr(.55, 1), px = Math.cos(a) * r * w, pz = Math.sin(a) * r * w, py = u * h * .33, s = w * rr(.42, .66); const b0 = B.n.length; B.add(quad, tint[i % tint.length], M(x + px, y + h * .66 + py, z + pz, rnd() * 6, s, s, s, rr(-.8, .8), rnd() * 3), () => (.62 + .42 * (u * .5 + .5)) * rr(.85, 1.1)); for (let q = b0; q < B.n.length; q += 3) { const l = Math.hypot(px, py, pz) + .01; B.n[q] = px / l; B.n[q + 1] = py / l * .8 + .3; B.n[q + 2] = pz / l + .2; } }
    };
    const F = new Batch(), G = new Batch(), G2 = new Batch(), T = new Batch(), blue = '#7f9c8e', dark = '#5f7d58';
    conifer(F, T, -6.4, -10.8, 11, 2.7, blue); conifer(F, T, 12.6, -11.5, 14, 3.4, dark); conifer(F, T, 3.9, -14.5, 9, 2.2, '#6f8f66'); conifer(F, T, -15.5, -9.5, 9, 2.5, blue);
    for (let i = 0; i < 62; i++) { const x = -40 + i * 1.32 + rr(-.8, .8), z = -23.5 - rr(0, 1) ** 1.3 * 14 - Math.max(0, x) * 1.1; if (x > 24) continue; if (i % 4 === 3) broad(G, T, x, z, rr(9, 13), rr(2, 3), ['#6f7f3a', '#7e8d44', '#5f6e35']); else conifer(F, T, x, z, rr(10, 16), rr(1.9, 2.8), ['#5a7650', '#68845c', '#4d6846'][i % 3]); }
    const cold = winterNow(), gold = cold ? ['#a8803c', '#94703a', '#b08a4a', '#7a6440'] : ['#e8c93c', '#c9b83a', '#f0d450', '#a3b040'], green = cold ? ['#8a7444', '#7a6640', '#9a8250', '#665638'] : ['#7fb040', '#639638', '#98bf50', '#4f8030'];
    broad(G, T, -10.6, -6.6, 9.5, 3.3, green); broad(G2, T, -9.5, -17, 11, 4.0, gold, '#9b8f7c'); broad(G2, T, 17.5, -8.5, 10, 3.6, gold, '#9b8f7c'); broad(G, T, 20, -18, 11, 4, green);
    // junipers along the bank
    for (let i = 0; i < 26; i++) { const x = [-8.2, 6.8, -13.5, 10.5][i % 4] + rr(-1.6, 1.6), z = -4.6 - rr(0, 1.4), y = groundY(x, z), s = rr(1.0, 1.7); for (let k = 0; k < 3; k++) { const b0 = F.n.length; F.add(quad, '#7c9a72', M(x, y + s * .28, z, rnd() * 6, s * 1.3, s, 1, rr(-.9, -.2)), (ly) => (ly > 0 ? 1.1 : .5)); for (let q = b0; q < F.n.length; q += 3) { F.n[q] = 0; F.n[q + 1] = .9; F.n[q + 2] = .4; } } }
    // undergrowth on the bank behind the lawn
    for (let i = 0; i < 110; i++) { const x = rr(-34, 22), z = -20.5 - rr(0, 9) - Math.max(0, x) * 1.05, y = groundY(x, z), s = rr(1.3, 3.0), B = i % 3 ? G : F, tn = i % 3 ? ['#5f7a34', '#7a8a3a', '#8f7a3a', '#4c6a30'][i % 4] : '#5f7f58'; for (let k = 0; k < 3; k++) { const b0 = B.n.length; B.add(quad, tn, M(x + rr(-.6, .6), y + s * .32, z + rr(-.3, .3), rnd() * 3, s, s * .8, 1, 0, rnd() * 6), () => rr(.7, 1.05)); for (let q = b0; q < B.n.length; q += 3) { B.n[q] = 0; B.n[q + 1] = .8; B.n[q + 2] = .6; } } }
    // branches that hang into the picture from above, close to the camera
    for (const [x, y, z, s] of [[-5.6, 4.0, -.9, 1.7], [-6.6, 3.5, -.6, 1.5], [-4.6, 4.5, -1.3, 1.5], [6.4, 4.15, -1.0, 1.7], [7.4, 3.6, -.7, 1.6]]) for (let k = 0; k < 3; k++) { const b0 = G.n.length; G.add(quad, green[(k + (x > 0 ? 1 : 0)) % 4], M(x + rr(-.4, .4), y + rr(-.25, .3), z + rr(-.4, .3), rr(-.5, .5), s, s, s, rr(-.4, .4), rnd() * 6)); for (let q = b0; q < G.n.length; q += 3) { G.n[q] = .2; G.n[q + 1] = .8; G.n[q + 2] = .5; } }
    const fm = F.mesh(mk(PT.fir, .02)), gm = G.mesh(mk(PT.leaves, .035)), g2 = G2.mesh(mk(PT.maple, .035)), tm = T.mesh(parkMat(new THREE.MeshLambertMaterial({ vertexColors: true, map: PT.bark, color: 0xffffff }), { more: (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= 2.8;\n#include <color_fragment>'); } })); fm.castShadow = gm.castShadow = false; this.group.add(fm, gm, g2, tm);
    // leaves on the ground
    const L = new Batch(); for (let i = 0; i < 420; i++) { const x = rr(-11, 11), z = rr(-7.5, 3.2), s = rr(.08, .15); if ((z > -2.2 && rnd() < .45) || (cold && i % 7)) continue; L.add(quad, ['#c98a35', '#d9ad3c', '#a8622c', '#b99a3f'][i % 4], M(x, groundY(x, z) + .012, z, rnd() * 6, s, s, s, -Math.PI / 2 + rr(-.3, .3))); }
    const lm = (L.mesh(parkMat(new THREE.MeshLambertMaterial({ map: this.leafTex = oneLeaf(), alphaTest: .4, vertexColors: true, side: THREE.DoubleSide }), { bias: 0 }))); lm.userData.floor = true; this.group.add(lm); this.fall();
  }
  /** leaves, or snow, that drift down through the picture */
  fall() {
    const cold = winterNow(), n = cold ? 220 : 46, g = new THREE.BufferGeometry(), p = [], r = [], ix = [], c = []; const cols = (cold ? ['#ffffff', '#f2f6ff', '#e6eeff', '#ffffff'] : ['#e0a53a', '#d9762f', '#c9c04a', '#b8502c']).map(col);
    for (let i = 0; i < n; i++) { const a = [rnd(), rnd(), rnd(), rnd()], k = cols[i % 4]; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x, y, 0); r.push(...a); c.push(k.r, k.g, k.b); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(r, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
    this.fallU = { t: { value: 0 }, map: { value: cold ? cv(32, 32, (q) => { q.fillStyle = '#fff'; q.beginPath(); q.arc(16, 16, 11, 0, 7); q.fill(); }) : this.leafTex }, light: { value: col('#fff') }, cx: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.fallU, side: THREE.DoubleSide, vertexShader: `attribute vec4 seed; attribute vec3 color; uniform float t, cx; varying vec2 u; varying vec3 c; void main(){ u = position.xy * .5 + .5; float sp = .32 + seed.w * .35, h = 5.2, y = h - mod(t * sp + seed.y * h, h + .3); vec3 o = vec3(cx + mod(seed.x * 16. + t * (.12 + .2 * seed.z) - cx, 16.) - 8. + sin(t * 1.1 + seed.y * 20.) * .35, y, -5.5 + seed.z * 7.); float a = t * (1.2 + seed.w * 2.) + seed.x * 9., b = t * 1.7 + seed.z * 9.; vec3 q = vec3(position.xy * ${cold ? '(.010 + .014 * seed.w)' : '(.035 + .03 * seed.w)'}, 0.); q = vec3(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a), 0.); q = vec3(q.x, q.y * cos(b), q.y * sin(b)); c = color * (.75 + .35 * sin(b)); gl_Position = projectionMatrix * modelViewMatrix * vec4(o + q, 1.); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 light; varying vec2 u; varying vec3 c; void main(){ vec4 k = texture2D(map, u); if (k.a < .4) discard; gl_FragColor = vec4(c * k.rgb * light, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); const q = new THREE.Mesh(g, m); q.frustumCulled = false; this.live.add(q);
  }
  museum() {
    const glow = cv(512, 192, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) if ((i * 3 + r * 5) % 4 !== 1 && !(r && (i === 3 || i === 4))) { c.fillStyle = i % 3 ? '#ffc868' : '#ffe0a0'; c.fillRect((100 + i * 244) / 4 + 2, r ? 109 : 23, 23, r ? 42 : 47); } });
    this.wallMat = parkMat(new THREE.MeshLambertMaterial({ map: PT.wall, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 0 }), { bias: 1 });
    const b = new THREE.Group(), W = 17, H = 6.2, D = 9; const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), this.wallMat); front.position.set(0, H / 2, D / 2); const side = new THREE.Mesh(new THREE.PlaneGeometry(D, H), this.wallMat); side.rotation.y = -Math.PI / 2; side.position.set(-W / 2, H / 2, 0); side.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2 === 0) a[i] = v * .5; }); b.add(front, side);
    const B = new Batch(), roof = new THREE.BufferGeometry(), e = .5, X = W / 2 + e, Z = D / 2 + e, R = 3.3; // hipped roof
    const v = [[-X, 0, Z], [X, 0, Z], [X - 3.6, R, 0], [-X + 3.6, R, 0], [-X, 0, -Z], [X, 0, -Z]]; const tri = [[0, 1, 2], [0, 2, 3], [4, 0, 3], [1, 5, 2]]; const p = []; tri.forEach((t) => t.forEach((k) => p.push(...v[k]))); roof.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); roof.computeVertexNormals(); const ru = []; for (let i = 0; i < p.length; i += 3) { const side = i >= 18; ru.push((side ? p[i + 2] : p[i]) * .42, p[i + 1] * .62); } roof.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); const rf = new THREE.Mesh(roof, parkMat(new THREE.MeshLambertMaterial({ map: PT.roof, side: THREE.DoubleSide, color: 0xffffff }), { bias: 1 })); rf.position.y = H; b.add(rf);
    B.add(boxG, '#e6d8b8', M(0, H + .02, 0, 0, W + 1, .22, D + 1)); B.add(boxG, '#efe3c8', M(-3.5, H + 2.9, .4, 0, .8, 1.7, .8)); B.add(boxG, '#efe3c8', M(3.8, H + 2.9, .4, 0, .8, 1.7, .8)); B.add(boxG, '#8d4327', M(-3.5, H + 3.8, .4, 0, 1, .14, 1)); B.add(boxG, '#8d4327', M(3.8, H + 3.8, .4, 0, 1, .14, 1));
    for (const x of [-5.4, 0, 5.4]) { B.add(boxG, '#efe3c8', M(x, H + 1.15, 3.1, 0, 1.0, 1.0, 1.4)); B.add(boxG, '#33434f', M(x, H + 1.15, 3.82, 0, .6, .6, .04)); B.add(boxG, '#8d4327', M(x, H + 1.75, 3.0, 0, 1.3, .12, 1.9)); }
    // the little tower of the manor
    B.add(boxG, '#eed08a', M(-W / 2 + 1.6, H + 1.6, -1.5, 0, 2.4, 3.6, 2.4)); B.add(new THREE.ConeGeometry(2.1, 2.6, 4), '#a9502f', M(-W / 2 + 1.6, H + 4.7, -1.5, Math.PI / 4)); B.add(boxG, '#33434f', M(-W / 2 + 1.6, H + 2.2, -.29, 0, .6, .9, .04));
    b.add(B.mesh(parkMat(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })))); b.position.set(12.5, -.95, -21.5); b.rotation.y = -.42; this.group.add(b);
  }
  festival() {
    // the hot-air balloon made of bulbs, string lights and wooden tents from the evening photo
    const pts = [], cols = []; const add = (x, y, z, c) => { pts.push(x, y, z); const k = col(c); cols.push(k.r, k.g, k.b); };
    const bx = -2.6, bz = -9.0, by = groundY(bx, bz), W = '#fff0cf';
    const prof = (t) => 1.05 * Math.sin(Math.min(1, t * 1.18) * Math.PI * .5) * Math.sqrt(Math.max(0, 1 - ((t - .62) / .62) ** 2 * (t > .62 ? 2.65 : .55)));
    for (let k = 0; k < 10; k++) for (let i = 0; i <= 20; i++) { const t = i / 20, a = k / 10 * Math.PI * 2, r = Math.max(.06, prof(t)); add(bx + Math.cos(a) * r, by + 1.05 + t * 2.5, bz + Math.sin(a) * r, W); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; add(bx + Math.cos(a) * .36, by + .62, bz + Math.sin(a) * .36, W); add(bx + Math.cos(a) * .36, by + .28, bz + Math.sin(a) * .36, W); }
    const str = (a, b, n, sag, c) => { for (let i = 0; i <= n; i++) { const t = i / n; add(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t, Array.isArray(c) ? c[i % c.length] : c); } };
    const party = ['#ffd27a', '#ff8d6b', '#ffe9b0', '#8fd0ff', '#ffd27a', '#b8f09a'];
    str([.15, 3.0, -2.2], [6.8, 4.2, -14], 34, 1.0, '#ffe2a6'); str([.15, 3.0, -2.2], [-6.3, 3.6, -10.6], 26, .8, '#ffe2a6'); str([-10.5, 4.3, -6.6], [.15, 3.0, -2.2], 34, 1.0, party); str([.15, 3.0, -2.2], [12.4, 4.6, -11.2], 40, 1.3, party);
    for (let k = 0; k < 7; k++) str([8.0 + k * .55, 6.2, -16.6 - k * .22], [8.0 + k * .55, 3.4, -16.6 - k * .22], 12, 0, '#fff3da');
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const dot = cv(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.22, 'rgba(255,240,210,1)'); r.addColorStop(.4, 'rgba(255,210,140,.34)'); r.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }); this.dot = dot;
    this.bulbs = new THREE.PointsMaterial({ map: dot, size: .26, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); this.group.add(new THREE.Points(g, this.bulbs));
    const B = new Batch(); for (const [x, z, r] of [[-.4, -10.4, .3], [5.6, -10.2, -.3]]) { const y = groundY(x, z); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B.add(boxG, ['#b98d57', '#c89c63', '#a87c49'][i % 3], M(0, 0, 0).multiply(M(x, y, z, r)).multiply(M(s * .55, .72, -.55 + i * .22, 0, .05, 1.75, .19, 0, s * .62))); }
    for (const [x, z, c] of [[-4.6, -7.4, '#e8dfcc'], [-3.6, -7.7, '#d9604a'], [3.2, -7.8, '#e8dfcc'], [7.6, -8.7, '#4a86c9']]) { const y = groundY(x, z); B.add(boxG, c, M(x, y + .34, z, .2, .55, .05, .75, .35)); B.add(boxG, c, M(x, y + .72, z - .42, .2, .55, .05, .8, 1.15)); rod(B, [x - .27, y, z + .3], [x - .27, y + 1, z - .5], .02, '#b98d57'); rod(B, [x + .27, y, z + .3], [x + .27, y + 1, z - .5], .02, '#b98d57'); }
    const bm = new THREE.TorusGeometry(.37, .02, 5, 20); B.add(bm, '#c9b48a', M(bx, by + .62, bz, 0, 1, 1, 1, Math.PI / 2)); B.add(bm, '#c9b48a', M(bx, by + .1, bz, 0, 1, 1, 1, Math.PI / 2)); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; rod(B, [bx + Math.cos(a) * .37, by, bz + Math.sin(a) * .37], [bx + Math.cos(a) * .37, by + .62, bz + Math.sin(a) * .37], .012, '#c9b48a'); }
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; for (let i = 0; i < 9; i++) { const r = (t) => Math.max(.06, prof(t)); rod(B, [bx + Math.cos(a) * r(i / 9), by + 1.05 + i / 9 * 2.5, bz + Math.sin(a) * r(i / 9)], [bx + Math.cos(a) * r((i + 1) / 9), by + 1.05 + (i + 1) / 9 * 2.5, bz + Math.sin(a) * r((i + 1) / 9)], .008, '#e9e2cf'); } }
    this.group.add(B.mesh(parkMat(new THREE.MeshLambertMaterial({ vertexColors: true }))));
    // soft pools of light, only visible when the lamps are on
    this.pools = new THREE.Group(); this.poolMat = new THREE.MeshBasicMaterial({ map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffb35e, fog: false, opacity: 0 });
    for (const [x, z, s, y] of [[-2.6, -9, 7, .03], [.15, -2.0, 5, .02], [9, -14, 9, .03]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(s, s), this.poolMat); q.userData.floor = true; q.rotation.x = -Math.PI / 2; q.position.set(x, groundY(x, z) + y + .02, z); this.pools.add(q); }
    this.haloMat = new THREE.SpriteMaterial({ map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffc27a, fog: false, opacity: 0 });
    for (const [x, y, z, s] of [[.15, 2.96, -2.1, 1.9], [-2.6, 1.6, -8.9, 6]]) { const sp = new THREE.Sprite(this.haloMat); sp.position.set(x, y, z); sp.scale.setScalar(s); this.pools.add(sp); } this.group.add(this.pools);
  }
  pigeons() {
    const B = new Batch(); B.add(sphG, '#7f8794', M(0, .115, 0, 0, .055, .05, .09)); B.add(sphG, '#4f7566', M(0, .175, .065, 0, .03, .042, .032)); B.add(sphG, '#646c7a', M(0, .215, .078, 0, .028)); B.add(new THREE.ConeGeometry(.009, .03, 5), '#d99a5a', M(0, .212, .112, 0, 1, 1, 1, 1.57)); B.add(boxG, '#4d545f', M(0, .115, -.10, 0, .05, .012, .09, .2)); for (const s of [-1, 1]) { rod(B, [s * .018, 0, .005], [s * .018, .075, 0], .005, '#d07a5a'); B.add(sphG, '#f4ead0', M(s * .024, .222, .088, 0, .006)); }
    const base = B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); base.castShadow = true; this.birds = [];
    for (const [x, z] of [[-3.6, -1.35], [-4.2, -1.05], [2.7, -1.5], [6.1, -1.2], [-6.4, -1.4]]) { const b = base.clone(); b.position.set(x, 0, z); this.live.add(b); this.birds.push({ m: b, hx: x, hz: z, x, z, a: rnd() * 6, t: rnd() * 3, up: 0 }); }
    this.birdMesh = base;
  }
  /** something loud happened: pigeons hop away */
  startle(x) { if (this.site?.startle) this.site.startle(x); if (this.map === 'park') for (const b of this.birds) if (Math.abs(b.x - x) < 2.6 && b.up <= 0) { b.up = 1; b.dir = Math.sign(b.x - x) || 1; } }
  setTime(i, now) { this.want = setsOf(this.map)[Math.min(i, 2)]; if (now) { this.k = 1; this.mixTime(this.want, this.want, 1); this.cur = this.want; } else if (this.cur !== this.want) { this.from = this.cur; this.cur = this.want; this.k = 0; } }
  mixTime(a, b, k) {
    const c = (t, x, y) => t.copy(col(x)).lerp(col(y), k), n = (x, y) => x + (y - x) * k;
    c(this.skyU.top.value, a.top, b.top); c(this.skyU.mid.value, a.mid, b.mid); c(this.skyU.low.value, a.low, b.low); this.skyU.night.value = Math.max(0, n(a.glow, b.glow) - .55) / .45;
    c(this.sun.color, a.sun, b.sun); this.sun.intensity = n(a.sunI, b.sunI); this.sunDir = new THREE.Vector3(...a.dir).lerp(new THREE.Vector3(...b.dir), k); c(this.hemi.color, a.sky, b.sky); c(this.hemi.groundColor, a.ground, b.ground); this.hemi.intensity = n(a.hemi, b.hemi); c(this.scene.fog.color, a.fog, b.fog); c(this.back.color, a.rim, b.rim); this.back.intensity = ani.value ? 0 : this.map === 'vanda' ? .25 : 1.7; this.skyU.sunD.value.copy(this.sunDir).setZ(-Math.abs(this.sunDir.z)).normalize(); c(this.skyU.sunC.value, a.sun, b.sun); if (this.fallU) this.fallU.light.value.copy(this.sun.color).lerp(col('#dfeaff'), winterNow() ? .75 : 0).multiplyScalar(.55 + .1 * this.sun.intensity).multiplyScalar(ani.value ? 1 : .9);
    if (this.site && a.day && b.day) this.site.light(n(a.glow, b.glow), col(a.day).lerp(col(b.day), k));
    const l = n(a.lamp, b.lamp), g = n(a.glow, b.glow); this.lamp.intensity = l * 13; this.lampGlass.color.setRGB(.5 + l * 2.6, .5 + l * 1.9, .5 + l * 1.0); this.bulbs.opacity = .25 + .75 * g; this.bulbs.size = .12 + .18 * g; this.poolMat.opacity = g * .34; this.haloMat.opacity = g * .5; this.wallMat.emissiveIntensity = g * 1.0; c(this.rim.value, a.rim, b.rim); this.groundMat.userData.wet.value = .35 + .65 * g; this.exposure = n(a.exp, b.exp);
    if (a.burn && b.burn) { c(edge.uEdge.value, a.burn, b.burn); c(edge.uShade.value, a.shade, b.shade); c(edge.uLit.value, a.lit, b.lit); edge.uKey.value = this.sun.intensity / Math.PI; edge.uFrom.value.set(this.sunDir.x > 0 ? -.62 : .62, .78).normalize(); this.air = { mist: col(a.mist).lerp(col(b.mist), k), thick: n(a.thick, b.thick), sat: n(a.sat, b.sat), tint: col(a.tint).lerp(col(b.tint), k), beam: col(a.beam).lerp(col(b.beam), k) }; }
  }
  update(dt, cx) {
    if (this.site) this.site.update(dt, cx, this.px || 1); breeze.x = this.map !== 'vanda' ? .9 + 1.1 * Math.sin(this.t * .7) + .5 * Math.sin(this.t * 1.9) : .25 * Math.sin(this.t * .9); this.t += dt; wind.value = this.t; this.fallU.t.value = this.t; this.fallU.cx.value = cx; this.back.position.set(cx - 5, 5.5, -7); this.back.target.position.set(cx, 1, 0); if (this.k < 1) { this.k = Math.min(1, this.k + dt / 1.6); this.mixTime(this.from, this.cur, this.k); }
    this.sun.target.position.set(cx, .5, 0); this.sun.position.copy(this.sunDir).normalize().multiplyScalar(12).add(this.sun.target.position); this.skyMesh.position.x = cx * .5;
    for (const b of this.birds) { b.t -= dt; if (b.up > 0) { b.up -= dt * .7; b.x += b.dir * dt * 2.4; b.z -= dt * .8; const h = Math.sin(Math.max(0, b.up) * Math.PI); b.m.position.set(b.x, h * 1.5, b.z); b.m.rotation.set(-.4 * h, b.dir * 1.2, Math.sin(this.t * 40) * .5 * h); if (b.up <= 0) b.t = 1.5; continue; }
      if (b.t <= 0) { b.t = .4 + rnd() * 2.2; b.a = Math.atan2(b.hx - b.x + (rnd() - .5) * 2.4, b.hz - b.z + (rnd() - .5) * .8); b.go = rnd() < .55 ? .5 : 0; b.peck = !b.go && rnd() < .7; }
      if (b.go > 0) { b.go -= dt; b.x += Math.sin(b.a) * dt * .45; b.z = Math.min(-1.0, b.z + Math.cos(b.a) * dt * .45); } b.m.position.set(b.x, b.go > 0 ? Math.abs(Math.sin(this.t * 14)) * .012 : 0, b.z); b.m.rotation.set(b.peck ? Math.max(0, Math.sin(this.t * 9)) * .7 : 0, b.a, 0); }
  }
}
/** what shiny things reflect at this time of day */
export function envScene(A, i) {
  const t = setsOf(A.map)[i], s = new THREE.Scene(), d = new THREE.Vector3(...t.dir).normalize(); const U = { top: { value: col(t.top) }, mid: { value: col(t.mid) }, low: { value: col(t.low) }, sun: { value: col(t.sun).multiplyScalar(t.sunI * 2.2) }, d: { value: d }, lamp: { value: t.lamp } };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: U, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 p; uniform vec3 top, mid, low, sun, d; uniform float lamp; void main(){ vec3 q = normalize(p); vec3 c = mix(low, mid, smoothstep(0., .25, q.y)); c = mix(c, top, smoothstep(.2, .8, q.y)); float tr = .10 + .07 * sin(q.x * 13.) + .05 * sin(q.z * 21. + 1.) + .03 * sin(q.x * 47.); c = mix(c, vec3(.05, .09, .03) * (.4 + low), smoothstep(tr + .03, tr, q.y)); c = mix(c, vec3(.16, .15, .13) * (.25 + low), smoothstep(.0, -.12, q.y)); c += sun * smoothstep(.965, .992, dot(q, d)); c += vec3(6., 4., 2.) * lamp * smoothstep(.985, .995, dot(q, normalize(vec3(-.1, .5, .6)))); gl_FragColor = vec4(c, 1.); }` })));
  return s;
}
export { Batch, M, boxG, cylG, sphG, rod, cv };
