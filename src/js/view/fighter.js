// A fighter on screen: loads the sculpted bodies, bends them into poses, moves the face and the fingers.
// Two looks share one skeleton: "arcade" (photo-like skin, cloth and light) and "anime" (inked faces, two flat tones, a burning edge of light).
import * as THREE from '../../vendor/three.js';
import { breeze } from './arena.js'; import { DRAWN_SKIN, DRAWN_HAIR, edge } from './looks.js'; import { reshape } from './build.js';

let DATA = null; const TEX = {};
const IDS = ['shades', 'maestro', 'puffer', 'zip', 'baron', 'kremsnita', 'heki', 'hrc', 'kud', 'zula', 'perky', 'alvir', 'maho'];
const FILES = { face: 'jpg', skin: 'jpg', eyes: 'jpg', cloth: 'jpg', clothn: 'jpg', shoes: 'jpg', hair: 'png', acloth: 'jpg', dface: 'jpg', body: 'jpg' };
/** opens fighters-packed.json (tools/pack_fighters.mjs), or the same bytes without the JSON around them (fighters.bin on the website): the outline as JSON, and lists of numbers stored as differences */
async function unpack(blob) {
  let raw = new Uint8Array(await blob.arrayBuffer()); if (raw[0] !== 31) { const text = atob(JSON.parse(new TextDecoder().decode(raw)).gz); raw = new Uint8Array(text.length); for (let i = 0; i < raw.length; i++) raw[i] = text.charCodeAt(i); } const z = new Blob([raw]), u = new Uint8Array(await new Response(z.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), len = new DataView(u.buffer).getUint32(0, true), data = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + len))), from = 4 + len;
  const KIND = { p: [Int16Array, 3], nr: [Int8Array, 3], uv: [Uint16Array, 2], si: [Uint8Array, 4], sw: [Uint8Array, 4], t: [Uint16Array, 3], i: [Uint16Array, 1], d: [Int16Array, 3], w: [Uint8Array, 1] };
  const open = ({ $, o, n }) => { const [T, step] = KIND[$], a = new T(n), at = from + o, two = T.BYTES_PER_ELEMENT === 2; for (let i = 0; i < n; i++) { let d = u[at + i]; if (two) { d |= u[at + n + i] << 8; d = (d >>> 1) ^ -(d & 1); } a[i] = d + (i >= step ? a[i - step] : 0); } return a; };
  const walk = (o) => { for (const k in o) { const v = o[k]; if (v && typeof v === 'object') { if (v.$) o[k] = open(v); else if (!Array.isArray(v)) walk(v); } } }; walk(data.fighters); return data;
}
/** look 'anime' fetches only the pictures the drawn style needs */
export async function loadFighters(url, onProgress, look = '') {
  { const m = await fetch(url.replace('fighters.json', 'moves.json')); if (m.ok) (await import('./anim.js')).setMoves(await m.json()); }
  let n = 0; const tick = (k) => onProgress && onProgress((n += k));
  const get = async (u) => { const res = await fetch(u); if (!res.ok) throw new Error(u + ' ' + res.status); if (!res.body) { const b = await res.blob(); tick(b.size); return b; } const rd = res.body.getReader(), chunks = []; for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); tick(value.length); } return new Blob(chunks); };
  const jobs = [(globalThis.DecompressionStream ? get(url.replace('.json', '-packed.json')).then(unpack).catch(() => get(url).then(async (b) => JSON.parse(await b.text()))) : get(url).then(async (b) => JSON.parse(await b.text()))).then((d) => { DATA = d; if (look === 'anime') for (const id in DATA.fighters) reshape(DATA.fighters[id], DATA.bones, id); })];
  for (const id of IDS) for (const k in FILES) { if ((id === 'kremsnita' ? ['acloth', 'clothn'].includes(k) : k === 'body') || (id === 'baron' && k === 'hair') || (look === 'anime' && ['face', 'skin', 'cloth', 'hair'].includes(k))) continue;
    jobs.push(get(url.replace('fighters.json', `tex/${id}_${k}.${FILES[k]}`)).then(async (b) => {
      const im = new Image(), u = URL.createObjectURL(b); im.src = u; await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('picture ' + id + k)); });
      const t = new THREE.Texture(im); t.anisotropy = 4; if (k !== 'clothn') t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; TEX[id + '_' + k] = t; })); }
  await Promise.all(jobs); return DATA;
}

// ---- pose layout: a flat list of numbers, so blending two poses is one loop ----
export const L = { px: 0, py: 1, pz: 2, pp: 3, pyw: 4, pr: 5, cp: 6, cy: 7, cr: 8, hp: 9, hy: 10, hr: 11, lx: 12, ly: 13, lz: 14, rx: 15, ry: 16, rz: 17, lfx: 18, lfy: 19, lfz: 20, rfx: 21, rfy: 22, rfz: 23, lfp: 24, rfp: 25, lfw: 26, rfw: 27, le: 28, re: 29, lr: 30, rr: 31, puff: 32, spin: 33, tip: 34, by: 35, bz: 36, roll: 37, gl: 38, gr: 39, lq: 40, rq: 41, lb: 42, rb: 43, sl: 44, sr: 45, mt: 46 }; // s: thumb and little finger out, as surfers greet; mt: a meter in the left hand; q: the palm lies flat on the belly at x, y; b: the wrist bends
export const POSE_N = 47;

const b64 = (s, T) => { if (typeof s !== 'string') return s; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const geoCache = {}; export const MOODS = ['blink', 'angry', 'hurt', 'happy', 'dizzy', 'sleepy', 'shout'];
function geometry(id, part) {
  const key = id + part; if (geoCache[key]) return geoCache[key];
  const d = DATA.fighters[id].parts[part], g = new THREE.BufferGeometry(), p16 = b64(d.p, Int16Array), p = new Float32Array(p16.length);
  for (let i = 0; i < p.length; i++) p[i] = p16[i] / DATA.scale;
  const W = DATA.fighters[id].warp; if (W) W(p, b64(d.si, Uint8Array), b64(d.sw, Uint8Array));
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const n3 = b64(d.nr, Int8Array), n4 = new Int8Array(d.n * 4); for (let i = 0; i < d.n; i++) { n4[i * 4] = n3[i * 3]; n4[i * 4 + 1] = n3[i * 3 + 1]; n4[i * 4 + 2] = n3[i * 3 + 2]; }
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(n4, 4), 3, 0, true));
  g.setAttribute('uv', new THREE.BufferAttribute(b64(d.uv, Uint16Array), 2, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(b64(d.si, Uint8Array), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(b64(d.sw, Uint8Array), 4, true));
  g.setAttribute('ink', new THREE.BufferAttribute(d.w ? b64(d.w, Uint8Array) : new Uint8Array(d.n).fill(255), 1, true));
  g.setIndex(new THREE.BufferAttribute(b64(d.t, Uint16Array), 1)); g.setAttribute('slack', new THREE.BufferAttribute(slack(id, part, d, p), 2));
  if (d.morph) { // expressions: only the points that move are stored
    g.morphTargetsRelative = true; g.morphAttributes.position = MOODS.map((m) => { const a = new Float32Array(d.n * 3), q = d.morph[m], ix = b64(q.i, Uint16Array), dv = b64(q.d, Int16Array); for (let i = 0; i < ix.length; i++) for (let k = 0; k < 3; k++) a[ix[i] * 3 + k] = dv[i * 3 + k] / 32000; return new THREE.BufferAttribute(a, 3); });
    // creases follow the expression
    const idx = g.index.array, base = new Float32Array(d.n * 3), N0 = normals(p, idx, base); g.morphAttributes.normal = g.morphAttributes.position.map((at) => { const q = p.slice(); for (let i = 0; i < q.length; i++) q[i] += at.array[i]; const n = normals(q, idx, new Float32Array(d.n * 3)); for (let i = 0; i < n.length; i++) n[i] = Math.abs(n[i] - N0[i]) < .004 ? 0 : n[i] - N0[i]; return new THREE.BufferAttribute(n, 3); });
  }
  return (geoCache[key] = g);
}
/** how loosely every point hangs, and from what: 0 body, 1-2 arms, 3-4 legs, 5 hair */
function slack(id, part, d, p) {
  const a = new Float32Array(d.n * 2); if (part !== 'cloth' && part !== 'ahair' && part !== 'hair') return a;
  const J = DATA.fighters[id].joints, si = b64(d.si, Uint8Array), sw = b64(d.sw, Uint8Array), uv = b64(d.uv, Uint16Array), N = DATA.bones, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, long = id === 'maestro';
  for (let i = 0; i < d.n; i++) {
    const x = Math.abs(p[i * 3]), y = p[i * 3 + 1], z = p[i * 3 + 2]; let w = 0, g = 0;
    if (part === 'ahair') { const t = uv[i * 2 + 1] / 65535; g = 5; w = (long ? 1.25 * t * ss(J.hair[1] + .08, J.hair[1] - .10, y) + .16 * t * t : t * t * .34) * (long ? 1 - .8 * ss(.0, .09, z) : 1); if (id === 'kremsnita') w *= .3; }
    else if (part === 'hair') { g = 5; w = long ? ss(J.hair[1] + .02, J.hair[1] - .18, y) : .18 * ss(.10, .16, Math.hypot(x, y - J.hair[1] - .03, z - .04)); }
    else { let k = 0; for (let q = 1; q < 4; q++) if (sw[i * 4 + q] > sw[i * 4 + k]) k = q; const n = N[si[i * 4 + k]], L = n.endsWith('L');
      if (/^(thigh|shin|foot)/.test(n)) { g = L ? 3 : 4; w = .22 * ss(J.hips[1] - .08, J.shinL[1], y) + .55 * ss(J.shinL[1] + .05, J.footL[1] + .05, y); }
      else if (/^(uarm|farm|hand|f\d)/.test(n)) { g = L ? 1 : 2; const u = J.uarmL, h = J.handL, t = ((x - u[0]) * (h[0] - u[0]) + (y - u[1]) * (h[1] - u[1])) / ((h[0] - u[0]) ** 2 + (h[1] - u[1]) ** 2); w = .30 * ss(.1, .5, t) * ss(1., .86, t) + .12 * ss(.5, .7, t); }
      else w = .55 * ss(J.chest[1] + .06, J.hips[1] + .04, y) * ss(J.hips[1] - .16, J.hips[1] - .02, y); }
    a[i * 2] = w; a[i * 2 + 1] = g;
  } return a;
}
function normals(p, t, n) {
  for (let i = 0; i < t.length; i += 3) { const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; } }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n;
}

const bellyCache = {}, BX = 13, BY = 15, BW = .20, B0 = .82, BH = .56;
/** how far the front of the standing body sticks out, on a small grid, so that a palm can lie on it */
function belly(id) {
  if (bellyCache[id]) return bellyCache[id]; const Z = new Float32Array(BX * BY).fill(-1), d = DATA.fighters[id], N = DATA.bones, trunk = N.map((n) => /^(hips|spine|chest)$/.test(n));
  for (const part of Object.keys(d.parts)) {
    if (/face|hair|eyes|lens/.test(part)) continue; const g = geometry(id, part), p = g.attributes.position.array, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, ix = g.index.array, ok = (i) => { let w = 0; for (let q = 0; q < 4; q++) if (trunk[si[i * 4 + q]]) w += sw[i * 4 + q]; return w > 150; };
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]]; if (p[a * 3 + 2] < 0 || p[a * 3 + 1] < B0 - .1 || p[a * 3 + 1] > B0 + BH + .1 || !ok(a) || !ok(b) || !ok(c)) continue;
      const ax = p[a * 3], ay = p[a * 3 + 1], bx = p[b * 3] - ax, by = p[b * 3 + 1] - ay, cx = p[c * 3] - ax, cy = p[c * 3 + 1] - ay, det = bx * cy - by * cx; if (Math.abs(det) < 1e-10) continue; const lo = (v, w0, w1, n) => Math.max(0, Math.ceil((v - w0) / w1 * (n - 1))), hi = (v, w0, w1, n) => Math.min(n - 1, Math.floor((v - w0) / w1 * (n - 1)));
      for (let j = lo(ay + Math.min(0, by, cy), B0, BH, BY); j <= hi(ay + Math.max(0, by, cy), B0, BH, BY); j++) for (let i = lo(ax + Math.min(0, bx, cx), -BW, 2 * BW, BX); i <= hi(ax + Math.max(0, bx, cx), -BW, 2 * BW, BX); i++) {
        const x = -BW + 2 * BW * i / (BX - 1) - ax, y = B0 + BH * j / (BY - 1) - ay, u = (x * cy - y * cx) / det, v = (bx * y - by * x) / det; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const z = p[a * 3 + 2] + u * (p[b * 3 + 2] - p[a * 3 + 2]) + v * (p[c * 3 + 2] - p[a * 3 + 2]); if (z > Z[j * BX + i]) Z[j * BX + i] = z; } } }
  for (let j = 0; j < BY; j++) for (let i = 0; i < BX; i++) if (Z[j * BX + i] < 0) { let z = .06; for (let k = 1; k < BX; k++) { const q = i < BX / 2 ? i + k : i - k; if (q >= 0 && q < BX && Z[j * BX + q] > 0) { z = Z[j * BX + q] - .02 * k; break; } } Z[j * BX + i] = z; }
  return (bellyCache[id] = (x, y) => { const u = Math.min(BX - 1.001, Math.max(0, (x + BW) / (2 * BW) * (BX - 1))), v = Math.min(BY - 1.001, Math.max(0, (y - B0) / BH * (BY - 1))), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * BX + i; return (Z[q] * (1 - a) + Z[q + 1] * a) * (1 - b) + (Z[q + BX] * (1 - a) + Z[q + BX + 1] * a) * b; });
}

export const rim = { value: new THREE.Color(0x6688bb) };
const RIM = (k) => `float rimK = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.2); outgoingLight += uRim * rimK * (.25 + .75 * clamp(normal.y * .6 + .45, 0., 1.)) * ${k} + uFlash * (.25 + diffuseColor.rgb * 2.5);`;
function hook(m, flash, frag) {
  m.customProgramCacheKey = () => frag.toString();
  m.onBeforeCompile = (s) => { s.uniforms.uRim = rim; s.uniforms.uFlash = flash; s.uniforms.uAir = flash.air; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform vec3 uFlash; uniform vec4 uAir;'); frag(s); };
  return m;
}
const opaque = (s, code) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', code + '\n#include <opaque_fragment>'); };
const LAG = 'attribute vec2 slack; uniform vec3 uLag[6]; uniform float uFlap, uBag;', SWING = `{ vec3 lg = uLag[int(slack.y + .5)]; float s2 = slack.x, le = length(lg); if (slack.y > .5 && slack.y < 4.5) transformed += objectNormal * s2 * uBag; transformed += (lg * s2 + vec3(sin(uFlap * 11. + position.y * 26. + position.x * 9.), .4 * sin(uFlap * 13. + position.x * 31.), cos(uFlap * 9. + position.y * 21. + position.z * 14.)) * s2 * (.0035 + le * .16)); }`;
/** lets the loose parts of a material swing */
const hangs = (m, sw) => { const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { f(s, r); Object.assign(s.uniforms, sw); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LAG).replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + SWING); }; m.customProgramCacheKey = () => 'hangs' + k; return m; };
/** photo-like materials */
const REAL = {
  face: (id, fl) => hook(new THREE.MeshStandardMaterial({ map: TEX[id + '_face'], bumpMap: TEX[id + '_face'], bumpScale: 1.1, roughness: .5, envMapIntensity: .55, color: 0xe2cfc4 }), fl, SKIN),
  skin: (id, fl) => hook(new THREE.MeshStandardMaterial({ map: TEX[id + '_skin'], roughness: .55, envMapIntensity: .55, color: 0xe2cfc4 }), fl, SKIN),
  eyes: (id, fl) => hook(new THREE.MeshStandardMaterial({ map: TEX[id + '_eyes'], roughness: .12, envMapIntensity: 1.1, color: 0xd8d8d8 }), fl, (s) => opaque(s, 'outgoingLight += uFlash;')),
  hair: (id, fl, sw) => hangs(hook(new THREE.MeshStandardMaterial({ map: TEX[id + '_hair'], alphaTest: .42, side: THREE.DoubleSide, roughness: .5, envMapIntensity: .7 }), fl, (s) => opaque(s, `vec3 Hv = normalize(normalize(vViewPosition) + vec3(0., .8, .45)); float band = pow(max(0., 1. - abs(dot(normal, Hv) - .93) * 7.), 2.); outgoingLight += diffuseColor.rgb * band * .8;` + RIM('.55'))), sw),
  cloth: (id, fl, sw) => hangs(hook(new THREE.MeshStandardMaterial({ map: TEX[id + '_cloth'], normalMap: TEX[id + '_clothn'], normalScale: new THREE.Vector2(1.15, 1.15), roughness: id === 'puffer' ? .62 : .86, envMapIntensity: .7, side: THREE.DoubleSide }), fl, (s) => opaque(s, RIM('.8'))), sw),
  shoes: (id, fl) => hook(new THREE.MeshStandardMaterial({ map: TEX[id + '_shoes'], roughness: .6 }), fl, (s) => opaque(s, RIM('.6'))),
  lens: (id, fl) => hook(new THREE.MeshStandardMaterial({ color: 0x9db0ba, metalness: .95, roughness: .06, envMapIntensity: 1.5 }), fl, (s) => opaque(s, 'outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.25, .95, .7), clamp(normal.y * 1.6 + .3, 0., 1.)) + uFlash;')),
  metal: (id, fl) => hook(new THREE.MeshStandardMaterial({ color: 0xd8d6cf, metalness: 1, roughness: .25 }), fl, () => {}),
};
function SKIN(s) { // light seeps into skin: a warm band where the light fades
  opaque(s, `float lm = dot(reflectedLight.directDiffuse, vec3(.33)) / max(.02, dot(diffuseColor.rgb, vec3(.33))); outgoingLight += diffuseColor.rgb * vec3(.34, .07, .03) * smoothstep(.0, .22, lm) * smoothstep(.85, .2, lm) * .7;` + RIM('.7'));
}
/** drawn materials: one lit tone, one cool shadow tone with a hard edge between them, and a thin burning edge on the side of the light */
/** two of the same in one fight: the second one has other clothes. Colours change places, black turns wine red */
const TWIN = 'if (uTwin > .5) { float lu = dot(dc, vec3(.3, .55, .15)); dc = mix(dc.bgr * 2.4 + vec3(.20, .012, .035), dc.brg, smoothstep(.03, .16, lu)); }';
const toon = (o, fl, sw, extra = '', cut = .5, pre = '', rim = '') => {
  const m = hook(new THREE.MeshLambertMaterial(o), fl, (s) => {
    Object.assign(s.uniforms, edge); s.uniforms.uForm = fl.form; s.uniforms.uTwin = fl.twin; s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#ifdef USE_NORMALMAP_TANGENTSPACE\nvec3 mapN = texture2D(normalMap, vNormalMapUv, 3.6).xyz * 2. - 1.; mapN.xy *= normalScale; normal = normalize(tbn * mapN);\n#endif').replace('#include <common>', '#include <common>\nvarying float vHigh; varying vec3 vFace; uniform vec3 uEdge, uShade, uLit; uniform vec2 uFrom; uniform float uKey, uImpact, uTwin; uniform vec4 uForm;').replace('#include <opaque_fragment>', `
    vec3 dc = max(diffuseColor.rgb, vec3(.003)); ${pre} vec3 dl = reflectedLight.directDiffuse / dc; float l = max(dl.r, max(dl.g, dl.b)) / uKey;
    float w = fwidth(l) * .7 + .006, a = smoothstep(${cut.toFixed(2)} - w, ${cut.toFixed(2)} + w, l), deep = smoothstep(.10 - w, .10 + w, l + .5 * normal.y * .3 + .12);
    vec3 grey = vec3(dot(dc, vec3(.3, .55, .15))); vec3 dark = mix(grey, dc, .86) * uShade * mix(.80, 1., deep) + uShade * .022;
    outgoingLight = mix(dark, dc * uLit, a); ${extra}
    float rimK = 1.; ${rim} vec3 vv = normalize(vViewPosition); float rk = 1. - clamp(dot(vv, normalize(vNormal)), 0., 1.), side = dot(normalize(vNormal.xy + 1e-4), uFrom); outgoingLight = mix(outgoingLight, uEdge * (.75 + .5 * dc), smoothstep(.70, .74, rk) * smoothstep(.26, .38, side) * .95 * rimK);
    outgoingLight = mix(outgoingLight, uShade * (.55 + .8 * dc) * 1.15, smoothstep(.76, .80, rk) * smoothstep(-.45, -.62, side) * .55);
    outgoingLight *= mix(.80, 1.04, smoothstep(.0, 1.25, vHigh));
    outgoingLight = mix(outgoingLight, uAir.rgb, uAir.a) + uFlash * (.25 + diffuseColor.rgb * 2.5); if (uImpact > .5) outgoingLight = mix(vec3(.012, .006, .02), mix(uEdge * 1.1, vec3(1.), smoothstep(.10, .5, dot(dc, vec3(.33)))), a);
    #include <opaque_fragment>`);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh; varying vec3 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = position;').replace('#include <project_vertex>', '#include <project_vertex>\nvHigh = (modelMatrix * vec4(transformed, 1.)).y;');
  }); m.customProgramCacheKey = () => 'cel' + cut + extra + pre + rim; return sw ? hangs(m, sw) : m;
};
const STRAND = 'float hs = vMapUvH.x, ht = vMapUvH.y; if (ht < .004) { vec3 sk = uSkin * mix(uShade * .5 + .42, uLit, a); outgoingLight = mix(outgoingLight, sk, smoothstep(.0, 1., hs)); } outgoingLight *= 1. - .42 * smoothstep(.30, .38, abs(fract(hs * 3. + ht * .35) - .5) * step(.03, ht)); float hb = dot(normal, normalize(normalize(vViewPosition) + vec3(uFrom * 1.5, .2))); outgoingLight += (dc * 1.1 + .02) * a * smoothstep(.90, .92, hb + .05 * sin(hs * 37. + ht * 3.)) * .8;';
// folds in cloth are drawn, not shaded: a dark wedge under each fold, and a thin bright line on top of the big ones
const FOLDS = `vec2 cn = texture2D(normalMap, vNormalMapUv, 2.6).xy * 2. - 1.; float dn = dot(cn, vec2(-uFrom.x * .5, -.86)), cw = fwidth(dn) * .7 + .01; outgoingLight *= 1. - .50 * smoothstep(.20 - cw, .20 + cw, dn); outgoingLight += dc * uLit * .30 * a * smoothstep(.30 - cw, .30 + cw, -dn);`;
// polished steel: the sky in hard bands, and lamps that shine by themselves
const STEEL = `vec3 rn = normalize(vNormal); float rb = rn.y * .9 + dot(rn.xy, uFrom) * .5 + rn.z * .25; outgoingLight += dc * uLit * (.55 * smoothstep(.62, .65, rb) * smoothstep(.98, .95, rb) + .22 * smoothstep(-.12, -.09, rb) * smoothstep(.10, .07, rb)) * mix(.35, 1., a); float gw = step(.75, dc.r) * step(dc.b, .14); outgoingLight = mix(outgoingLight, vec3(1.25, .62, .13), gw);`;
// Dado: the skin turns to moss
const MONSTER = 'if (uForm.a > 0.) dc = mix(dc, dot(dc, vec3(.45, .45, .10)) * uForm.rgb * 1.9 + dc * .10, uForm.a);';
// skin in the shade stays warm
const FLESH = 'outgoingLight = mix(mix(dark, dc * vec3(.66, .47, .45) * mix(.88, 1., deep), .62), dc * uLit, a);';
const ANIME = {
  face: (id, fl) => toon({ map: TEX[id + '_dface'] }, fl, null, 'float soft = smoothstep(-.15, .75, l); outgoingLight = mix(dc * uLit * vec3(.72, .60, .64), dc * uLit, soft * .7 + .3);', .30, id === 'baron' ? MONSTER : '', 'rimK = .55 * smoothstep(.066, .076, abs(vFace.x));'),
  skin: (id, fl) => toon(TEX[id + '_body'] ? { map: TEX[id + '_body'] } : { color: DRAWN_SKIN[id] }, fl, null, FLESH, .46, id === 'baron' ? MONSTER : ''),
  iron: (id, fl) => toon({ map: TEX[id + '_body'] }, fl, null, STEEL, .42, 'if (uTwin > .5) dc *= vec3(1.15, .24, .16);'),
  eyes: (id, fl) => hook(new THREE.MeshBasicMaterial({ map: TEX[id + '_eyes'], fog: false }), fl, (s) => { opaque(s, 'outgoingLight = smoothstep(vec3(.02), vec3(.75), outgoingLight) * vec3(.74, .69, .66); if (uForm.a > .4) outgoingLight = outgoingLight.r > .12 ? vec3(1.3, .95, .10) : vec3(.35, .02, .0); outgoingLight = mix(outgoingLight, uAir.rgb, uAir.a) + uFlash; if (uImpact > .5) outgoingLight = vec3(step(.3, outgoingLight.r));'); s.uniforms.uForm = fl.form; s.uniforms.uImpact = edge.uImpact; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uImpact; uniform vec4 uForm;'); }),
  ahair: (id, fl, sw) => { const m = toon({ color: DRAWN_HAIR[id], side: THREE.DoubleSide }, fl, sw, STRAND, .44), f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMapUvH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMapUvH = uv;'); s.uniforms.uSkin = { value: new THREE.Color(DRAWN_SKIN[id]) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMapUvH; uniform vec3 uSkin;'); }; return m; },
  cloth: (id, fl, sw) => toon({ map: TEX[id + '_acloth'], normalMap: TEX[id + '_clothn'], normalScale: new THREE.Vector2(1.7, 1.7), side: THREE.DoubleSide }, fl, sw, FOLDS, .5, (id === 'baron' ? 'dc = pow(dc, vec3(.78));' : 'dc = pow(dc, vec3(.85));') + TWIN), shoes: (id, fl) => toon({ map: TEX[id + '_shoes'] }, fl, null, id === 'kremsnita' ? STEEL : ''),
  lens: (id, fl) => id === 'zula' || id === 'perky' ? new THREE.MeshBasicMaterial({ color: 0xe6f2f8, transparent: true, opacity: .20, depthWrite: false, fog: false }) : toon({ color: id === 'baron' ? 0x1c2026 : 0x4d6a7c }, fl, null, 'float gl = fract((vViewPosition.y + vViewPosition.x * .6) * 14.); outgoingLight = dc * 1.1 + vec3(.55, .62, .66) * smoothstep(.55, .57, gl) * smoothstep(.85, .83, gl);'), metal: (id, fl) => toon({ color: id === 'baron' || id === 'perky' ? 0x14151a : id === 'zula' ? 0x3a3c44 : id === 'maho' ? 0x7c828c : 0xd9a94a }, fl, null, '', .5, '', id === 'perky' ? 'rimK = .12;' : ''),
};
/** the ink: a slightly larger dark shell. On the side of the light the line itself catches fire. */
const inkFor = (sw, air, fine = 0) => new THREE.ShaderMaterial({ side: THREE.BackSide, defines: { FINE: fine ? '.50' : '1.', GLOW: fine ? '.35' : '1.5' }, uniforms: { ...edge, ...sw, uAir: air },
  vertexShader: `#include <common>
  #include <skinning_pars_vertex>
  ${LAG} uniform float uInk; uniform vec2 uFrom; attribute float ink; varying vec3 vN; void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  ${SWING}
  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); vec3 n = normalize(normalMatrix * objectNormal); vN = n; float w = clamp(-mvPosition.z * .00062, .0012, .0052) * uInk * FINE; w *= 1. + GLOW * smoothstep(.30, .50, dot(normalize(n.xy + 1e-4), uFrom)); mvPosition.xyz += n * w * ink; mvPosition.z -= w * 1.2 + .012 * (1. - ink); gl_Position = projectionMatrix * mvPosition;
  }`, fragmentShader: `uniform vec3 uEdge; uniform vec4 uAir; uniform vec2 uFrom; uniform float uImpact; varying vec3 vN;
  void main(){ float k = smoothstep(.36, .44, dot(normalize(vN.xy + 1e-4), uFrom)) * smoothstep(-.75, -.6, vN.z); gl_FragColor = vec4(mix(mix(vec3(.018, .012, .022), uEdge * 1.15, k), uAir.rgb, uAir.a), 1.); if (uImpact > .5) gl_FragColor.rgb = vec3(1., .96, .9);
  #include <colorspace_fragment>
  }` });
/** loose single hairs that lift off the head, dark on one side and burning on the side of the light */
const WISPS = { maestro: [0, 0, 0], shades: [20, .02, .045], puffer: [0, 0, 0], zip: [0, 0, 0], kremsnita: [0, 0, 0] };
const wispCache = {};
function wisps(id) {
  if (wispCache[id] || !WISPS[id] || !WISPS[id][0]) return wispCache[id]; const g0 = geometry(id, 'ahair'), P = g0.attributes.position, N = g0.attributes.normal, U = g0.attributes.uv, J = DATA.fighters[id].joints, [n, l0, l1] = WISPS[id], top = [], bone = DATA.bones.indexOf('head'), SEG = 5; let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i) - J.head[1], o = N.getY(i) * .5 + Math.hypot(N.getX(i), N.getZ(i)) * .5; if (o > .2 && U.getY(i) > .25 && (y > .10 || N.getZ(i) < .2)) top.push(i); }
  const p = [], t = [], dir = [], root = [], ix = []; for (let k = 0; k < n && top.length; k++) { const i = top[rnd() * top.length | 0], nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), L = l0 + rnd() * (l1 - l0), long = id === 'maestro'; let x = P.getX(i), y = P.getY(i), z = P.getZ(i); let dx = nx * .8 + (rnd() - .5) * .7, dy = (long ? ny * .35 - .2 : ny * .7 + .25) + (rnd() - .5) * .4, dz = nz * .6 - .45 + (rnd() - .5) * .5; const b = p.length / 3;
    for (let q = 0; q <= SEG; q++) { const m = Math.hypot(dx, dy, dz); dx /= m; dy /= m; dz /= m; for (const s of [-1, 1]) { p.push(x, y, z); dir.push(dx, dy, dz); root.push(nx, ny, nz); t.push(q / SEG, s, rnd() * .001 + k * 1.7); } x += dx * L / SEG; y += dy * L / SEG; z += dz * L / SEG; dy -= long ? .30 : .16; dz -= .10; if (q < SEG) ix.push(b + q * 2, b + q * 2 + 1, b + q * 2 + 2, b + q * 2 + 2, b + q * 2 + 1, b + q * 2 + 3); } }
  const g = new THREE.BufferGeometry(), c = p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(dir, 3)); g.setAttribute('root', new THREE.Float32BufferAttribute(root, 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(t, 3)); const si = new Uint8Array(c * 4), sw = new Uint8Array(c * 4); for (let i = 0; i < c; i++) { si[i * 4] = bone; sw[i * 4] = 255; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(ix); return (wispCache[id] = g);
}
const wispMat = (id, sw, air) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...edge, ...sw, uAir: air, hair: { value: new THREE.Color(DRAWN_HAIR[id]) }, sway: { value: id === 'maestro' ? 1.25 : .30 } },
  vertexShader: `#include <common>
  #include <skinning_pars_vertex>
  attribute vec3 root, along; uniform vec3 uLag[6]; uniform float uFlap, sway; uniform vec2 uFrom; varying float K; void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  float t = along.x, t2 = t * t; transformed += uLag[5] * t2 * sway + vec3(sin(uFlap * 5. + along.z), .5 * sin(uFlap * 6.3 + along.z * 2.), cos(uFlap * 4.1 + along.z)) * t2 * .035 * sway;
  vec4 mv = modelViewMatrix * vec4(transformed, 1.); vec3 d = normalize(normalMatrix * objectNormal); vec2 s = normalize(vec2(-d.y, d.x) + 1e-4); mv.xy += s * along.y * clamp(-mv.z * .00055, .0011, .004) * (1. - t * .8); mv.z += .004;
  vec3 r = normalize(normalMatrix * mat3(skinMatrix) * root); K = smoothstep(-.05, .45, dot(r.xy, uFrom)) * (.55 + .45 * t) * smoothstep(.75, .25, r.z); gl_Position = projectionMatrix * mv;
  }`, fragmentShader: `uniform vec3 uEdge, uShade, hair; uniform vec4 uAir; uniform float uImpact; varying float K; void main(){ vec3 c = mix(hair * uShade * .9, uEdge * 1.15, K); c = mix(c, uAir.rgb, uAir.a); if (uImpact > .5) c = vec3(1., .96, .9); gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
  }` });
/** unseen, but it throws the shadow while the background is being painted */
const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), q1 = Q(), q2 = Q(), e1 = new THREE.Euler(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
function basis(m, dir, pole) { v4.copy(dir).normalize(); v5.crossVectors(pole, v4); if (v5.lengthSq() < 1e-8) v5.set(1, 0, 0); v5.normalize(); v6.crossVectors(v4, v5); m.makeBasis(v5, v4, v6); return m; }

export class Fighter {
  constructor(id, { shadow = true, look = 'arcade' } = {}) {
    this.id = id; this.look = look; const D = DATA.fighters[id]; this.D = D; const names = DATA.bones;
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body);
    this.J = Object.fromEntries(Object.entries(D.joints).map(([k, v]) => [k, new THREE.Vector3(...v)]));
    const at = (n) => (D.fingers[n] ? v1.set(...D.fingers[n].p) : this.J[n]);
    this.bones = names.map((n) => { const b = new THREE.Bone(); b.name = n; b.position.copy(at(n)); this.body.add(b); return b; });
    this.B = Object.fromEntries(this.bones.map((b) => [b.name, b]));
    const inv = names.map((n) => { const p = at(n); return new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z); }), sk = new THREE.Skeleton(this.bones, inv); this.skeleton = sk;
    // fingers hang from the hands
    this.fing = []; for (const S of ['L', 'R']) for (const k of [1, 2, 3, 4, 5]) for (const q of ['a', 'b']) { const n = 'f' + k + q + S, f = D.fingers[n], pa = q === 'a' ? this.J['hand' + S] : new THREE.Vector3(...D.fingers['f' + k + 'a' + S].p); this.fing.push({ b: this.B[n], par: q === 'a' ? this.B['hand' + S] : this.B['f' + k + 'a' + S], off: new THREE.Vector3(...f.p).sub(pa), ax: new THREE.Vector3(...f.ax), k, q, S }); }
    for (const S of ['L', 'R']) { // the thumb folds over the fingers
      const F = (n) => new THREE.Vector3(...D.fingers[n + S].p), mid = this.fing.find((f) => f.S === S && f.k === 3 && f.q === 'a'), df = F('f3b').sub(F('f3a')).normalize(), palm = new THREE.Vector3().crossVectors(mid.ax, df).negate().normalize(), across = F('f5a').sub(F('f2a')).normalize(), a = this.fing.find((f) => f.S === S && f.k === 1 && f.q === 'a'), b = this.fing.find((f) => f.S === S && f.k === 1 && f.q === 'b');
      const da = F('f1b').sub(F('f1a')).normalize(), ta = new THREE.Vector3().addScaledVector(df, .72).addScaledVector(palm, .62).addScaledVector(across, .10).normalize(), tb = new THREE.Vector3().addScaledVector(df, .05).addScaledVector(palm, .22).addScaledVector(across, 1).normalize();
      a.fold = Q().setFromUnitVectors(da, ta); b.fold = Q().setFromUnitVectors(da, tb.applyQuaternion(a.fold.clone().invert())); }
    // which way the fingers and the palm point at rest: needed to lay a hand flat on something
    this.flat = {}; for (const S of ['L', 'R']) { const F = (n) => new THREE.Vector3(...D.fingers[n + S].p), mid = this.fing.find((f) => f.S === S && f.k === 3 && f.q === 'a'), df = F('f3b').sub(this.J['hand' + S]).normalize(), n = new THREE.Vector3().crossVectors(mid.ax, df).negate().normalize(), len = F('f3a').distanceTo(this.J['hand' + S]); this.flat[S] = { ax: mid.ax, len, inv: Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(df, n, new THREE.Vector3().crossVectors(df, n))).invert() }; }
    this.flashU = { value: new THREE.Color(0, 0, 0), air: { value: new THREE.Vector4(0, 0, 0, 0) }, form: { value: new THREE.Vector4(.30, .56, .25, 0) }, twin: { value: 0 } }; /* air: how much mist is in front of this one */ this.mats = {};
    const set = look === 'anime' ? ANIME : REAL; this.meshes = []; this.lag = [0, 1, 2, 3, 4, 5].map(V); this.lagV = this.lag.map(V); this.lagP = this.lag.map(() => null); this.sw = { uLag: { value: this.lag.map(V) }, uFlap: { value: 0 }, uBag: { value: look === 'anime' ? .030 : 0 } }; const ink = look === 'anime' && inkFor(this.sw, this.flashU.air), inkHead = look === 'anime' && inkFor(this.sw, this.flashU.air, 1); // a finer line around the head, so that it does not make the head wider
    for (const part of Object.keys(D.parts)) { if (!set[part]) continue; const m = (this.mats[part] = set[part](id, this.flashU, this.sw)), s = new THREE.SkinnedMesh(geometry(id, part), m); s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = shadow && part !== 'eyes' && part !== 'metal'; s.receiveShadow = shadow && part !== 'hair' && part !== 'ahair' && part !== 'eyes' && (look === 'arcade' || part !== 'face'); this.body.add(s); this.meshes.push(s); if (part === 'face') this.faceMesh = s;
      if (look !== 'anime') continue; s.layers.set(1); const more = (mat, layer) => { const o = new THREE.SkinnedMesh(s.geometry, mat); o.bind(sk, new THREE.Matrix4()); o.frustumCulled = false; o.layers.set(layer); this.body.add(o); return o; };
      if (part !== 'lens' && part !== 'metal' && part !== 'eyes') { const o = more(part === 'face' || part === 'ahair' || part === 'hair' ? inkHead : ink, 1); if (part === 'face') this.faceInk = o; if (shadow) more(ghost, 0).castShadow = true; } s.castShadow = false; }
    if (look === 'anime' && wisps(id)) { const o = new THREE.SkinnedMesh(wisps(id), wispMat(id, this.sw, this.flashU.air)); o.bind(sk, new THREE.Matrix4()); o.frustumCulled = false; o.layers.set(1); this.body.add(o); }
    this.dado = 0; this.wild = false; if (look === 'anime' && id === 'baron') this.grow();
    this.pose = new Float32Array(POSE_N); this.hairAng = [0, 0]; this.hairVel = [0, 0]; this.lastHead = V(); this.mood = 'calm'; this.mk = new Float32Array(MOODS.length); this.blink = Math.random() * 4; this.grip = [0, 0]; this.focus = .5;
    this.big = [0, 0, 0, 0]; /* a striking fist or foot is drawn larger for a moment */ this.vel = [0, 0, 0, 0]; this.off = [0, 0, 0, 0]; this.fl = 0; this.lm = [0, 1, 2, 3].map(() => new Float32Array(6)); this.rest = {};
    for (const s of ['L', 'R']) {
      const J = this.J, sx = s === 'L' ? 1 : -1, u = J['uarm' + s], e = J['farm' + s], h = J['hand' + s], ln = h.clone().sub(u).normalize(), pole = e.clone().sub(u); pole.addScaledVector(ln, -pole.dot(ln)).normalize();
      this.rest[s] = {
        ua: u.distanceTo(e), fa: e.distanceTo(h), th: J['thigh' + s].distanceTo(J['shin' + s]), sh: J['shin' + s].distanceTo(J['foot' + s]), fy: J['foot' + s].y - .085,
        arm: basis(new THREE.Matrix4(), v1.subVectors(e, u), pole).clone().invert(), fore: basis(new THREE.Matrix4(), v1.subVectors(h, e), pole).clone().invert(),
        thigh: basis(new THREE.Matrix4(), v1.subVectors(J['shin' + s], J['thigh' + s]), v2.set(0, 0, 1)).clone().invert(),
        shin: basis(new THREE.Matrix4(), v1.subVectors(J['foot' + s], J['shin' + s]), v2.set(0, 0, 1)).clone().invert(), sx,
      };
    }
  }
  /** horns, tusks and spikes, hidden until the Schnaps works */
  grow() {
    const bone = toon({ color: '#efe0b4' }, this.flashU, null, '', .5), ink = inkFor(this.sw, this.flashU.air); this.horns = [];
    const horn = (parent, p, dir, len, r, bend) => { const N = 7, K = 7, v = [], ix = [], q = new THREE.Vector3(...p), d = new THREE.Vector3(...dir).normalize(), b = new THREE.Vector3(...bend); for (let i = 0; i <= N; i++) { const t = i / N, a = V().crossVectors(d, v1.set(.13, .2, 1)).normalize(), c = V().crossVectors(d, a), w = r * (1 - t) ** .8 * (1 + .10 * (i % 2)); for (let k = 0; k < K; k++) { const h = k / K * Math.PI * 2; v.push(q.x + (a.x * Math.cos(h) + c.x * Math.sin(h)) * w, q.y + (a.y * Math.cos(h) + c.y * Math.sin(h)) * w, q.z + (a.z * Math.cos(h) + c.z * Math.sin(h)) * w); if (i < N) { const m = i * K + k, n = i * K + (k + 1) % K; ix.push(m, n, m + K, n, n + K, m + K); } } q.addScaledVector(d, len / N); d.addScaledVector(b, 1 / N).normalize(); }
      const g = new THREE.BufferGeometry(), c = v.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); { const n = g.attributes.normal, m = new THREE.Vector3(n.getX(0), n.getY(0), n.getZ(0)); if (m.dot(v1.set(v[0] - p[0], v[1] - p[1], v[2] - p[2])) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); } }
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(c * 2), 2)); g.setAttribute('slack', new THREE.Float32BufferAttribute(new Float32Array(c * 2), 2)); g.setAttribute('ink', new THREE.Float32BufferAttribute(new Float32Array(c).fill(1), 1)); for (const mat of [bone, ink]) { const o = new THREE.Mesh(g, mat); o.layers.set(1); o.visible = false; o.frustumCulled = false; this.B[parent].add(o); this.horns.push(o); } };
    const h = this.J.head, e = this.D.eye, ey = e[1] + (this.J.head.y - this.D.old.head[1]) - h.y, ez = e[2] - h.z;
    for (const s of [1, -1]) { horn('head', [s * .056, ey + .066, ez - .050], [s * 1, .30, .25], .23, .031, [-s * .5, 1.15, .75]); horn('head', [s * .019, ey - .082, ez + .012], [s * .25, .9, .35], .042, .0065, [0, .2, -.6]);
      for (const [x, y, z, l] of [[.13, .235, -.02, .13], [.085, .265, -.075, .10], [.175, .20, -.045, .11]]) horn('chest', [s * x, y, z], [s * .55, .9, -.55], l, .020, [s * .2, .1, -.5]); }
    for (const [y, l] of [[.20, .12], [.10, .13], [0, .11]]) horn('chest', [0, y, -.095 - .02 * (y < .15)], [0, .45, -1], l, .019, [0, .5, 0]);
  }
  setMood(m) { if (this.mood === m) return; this.mood = m; }
  prewarm(renderer) { for (const k in this.mats) for (const t of [this.mats[k].map, this.mats[k].normalMap]) if (t) renderer.initTexture(t); }
  flash(r, g, b) { this.flashU.value.setRGB(r, g, b); }
  /** the face eases from one expression to the next, and blinks */
  expression(dt) {
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.2 + Math.random() * 3.5; const bl = this.blink < 0 ? Math.sin(-this.blink / .13 * Math.PI) : 0, f = this.faceMesh;
    if (!f) return; const q = Math.min(1, dt * 16); for (let i = 0; i < MOODS.length; i++) { const n = MOODS[i], w = n === this.mood ? 1 : this.mood === 'roar' ? (n === 'shout' ? 1 : n === 'angry' ? .85 : 0) : this.mood === 'grit' && n === 'angry' ? 1 : 0; this.mk[i] += (Math.max(w, n === 'angry' && this.mood === 'calm' ? this.focus : 0) - this.mk[i]) * q; f.morphTargetInfluences[i] = n === 'blink' ? Math.max(this.mk[0], bl * (1 - this.mk[2]) * (1 - this.mk[5])) : this.mk[i]; if (this.faceInk) this.faceInk.morphTargetInfluences[i] = f.morphTargetInfluences[i]; }
  }

  /** Bend the skeleton to the pose. Hands and feet are given as positions; elbows and knees follow. */
  apply(p, dt = 1 / 60) {
    const { J, B } = this; { const w = this.wild ? 1 : 0; if (this.dado !== w && dt > 0) { this.dado += Math.sign(w - this.dado) * Math.min(Math.abs(w - this.dado), dt * 2.6); this.flashU.form.value.w = this.dado; if (this.horns) for (const o of this.horns) { o.visible = this.dado > .02; o.scale.setScalar(Math.max(.02, this.dado)); } } this.group.scale.setScalar(1 + .17 * this.dado); } const D = this.dado;
    if (dt > 0) { p = this.physics(p, Math.min(dt, .034)); (this.shown || (this.shown = new Float32Array(POSE_N))).set(p); }
    this.body.rotation.set(p[L.tip], p[L.spin], p[L.roll], 'YXZ');
    // turn the whole body around the hips, not the feet
    v1.set(0, .95, 0).applyEuler(this.body.rotation); this.body.position.set(0, .95 - v1.y + p[L.by], -v1.z + p[L.bz]); if (p[L.roll] === 0) this.body.position.x = 0;
    const s = 1 + p[L.puff];
    // spine
    B.hips.position.copy(J.hips).add(v1.set(p[L.px], p[L.py], p[L.pz]));
    B.hips.quaternion.setFromEuler(e1.set(p[L.pp], p[L.pyw], p[L.pr], 'YXZ'));
    q1.setFromEuler(e1.set(p[L.cp], p[L.cy], p[L.cr], 'YXZ'));
    B.spine.quaternion.copy(B.hips.quaternion).multiply(q2.identity().slerp(q1, .45));
    B.spine.position.subVectors(J.spine, J.hips).applyQuaternion(B.hips.quaternion).add(B.hips.position);
    B.chest.quaternion.copy(B.hips.quaternion).multiply(q1);
    B.chest.position.subVectors(J.chest, J.spine).applyQuaternion(B.spine.quaternion).add(B.spine.position);
    q1.setFromEuler(e1.set(p[L.hp], p[L.hy], p[L.hr], 'YXZ'));
    B.neck.quaternion.copy(B.chest.quaternion).multiply(q2.identity().slerp(q1, .4));
    B.neck.position.subVectors(J.neck, J.chest).applyQuaternion(B.chest.quaternion).add(B.chest.position);
    B.head.quaternion.copy(B.chest.quaternion).multiply(q1);
    B.head.scale.setScalar(1.07); B.hair.scale.copy(B.head.scale);
    B.head.position.subVectors(J.head, J.neck).applyQuaternion(B.neck.quaternion).add(B.neck.position);
    // hair lags behind the head
    v1.copy(B.head.position).applyMatrix4(this.body.matrix); const vx = (v1.x - this.lastHead.x) / Math.max(dt, .005), vz = (v1.z - this.lastHead.z) / Math.max(dt, .005); this.lastHead.copy(v1);
    const want = [THREE.MathUtils.clamp(vz * .16 - p[L.spin] * 0, -.8, .8), THREE.MathUtils.clamp(-vx * .16, -.8, .8)];
    for (let i = 0; i < 2; i++) { this.hairVel[i] += ((want[i] - this.hairAng[i]) * 190 - this.hairVel[i] * 13) * Math.min(dt, .03); this.hairAng[i] = THREE.MathUtils.clamp(this.hairAng[i] + this.hairVel[i] * Math.min(dt, .03), -.9, .9); }
    B.hair.position.subVectors(J.hair, J.head).multiply(B.head.scale).applyQuaternion(B.head.quaternion).add(B.head.position);
    B.hair.quaternion.copy(B.head.quaternion).multiply(q1.setFromEuler(e1.set(this.hairAng[0] + this.sway, 0, this.hairAng[1], 'XYZ')));
    B.hips.scale.set(1 + p[L.puff] * .35, 1, 1 + p[L.puff] * .4); B.spine.scale.setScalar(s); B.chest.scale.set(s, 1 + p[L.puff] * .55, s * (1 + p[L.puff] * .2)); if (D) { B.chest.scale.multiply(v1.set(1 + .24 * D, 1 + .07 * D, 1 + .28 * D)); B.spine.scale.multiplyScalar(1 + .09 * D); B.neck.scale.setScalar(1 + .28 * D); B.head.scale.multiplyScalar(1 - .04 * D); B.hair.scale.copy(B.head.scale); }
    this.limb('L', p[L.lx], p[L.ly], p[L.lz], p[L.le], p[L.lr], p[L.puff], p[L.lq], p[L.lb]); this.limb('R', p[L.rx], p[L.ry], p[L.rz], p[L.re], p[L.rr], p[L.puff], p[L.rq], p[L.rb]);
    this.leg('L', p[L.lfx], p[L.lfy], p[L.lfz], p[L.lfp], p[L.lfw]); this.leg('R', p[L.rfx], p[L.rfy], p[L.rfz], p[L.rfp], p[L.rfw]);
    this.fingers(p[L.gl], p[L.gr], dt, p[L.sl], p[L.sr]); this.measuring = p[L.mt]; this.expression(dt); this.trail(dt);
  }
  /** a blow at height y pushes the upper body about; the pose then has to win it back */
  bump(w, y, dir) { const k = [2.4, 4.0, 6.2][w] || 2.4; this.vel[0] -= k * (y > 1.25 ? 1 : -.45); this.vel[1] += k * .7 * dir * (Math.random() < .5 ? 1 : -.4); this.vel[2] += k * .35 * dir; this.vel[3] -= k * (y > 1.25 ? 1.5 : -.8); }
  /**
   * Weight. The pose says where hands, feet and head want to be; here they are small masses on springs.
   * floppy 0 = the muscles hold the pose exactly, 1 = the body is thrown and only hangs together.
   */
  physics(p, dt) {
    const o = this.phys || (this.phys = new Float32Array(POSE_N)), v = this.vel; o.set(p); const g = this.group, moved = (g.position.x - (this.px ?? g.position.x)) / dt, up = (g.position.y - (this.py0 ?? g.position.y)) / dt; this.px = g.position.x; this.py0 = g.position.y;
    const ax = Math.max(-60, Math.min(60, (moved - (this.vx0 || 0)) / dt)); this.vx0 = Math.abs(moved) > 14 ? 0 : moved; const fwd = Math.sin(g.rotation.y) >= 0 ? 1 : -1;
    // the trunk and the head lag behind sudden starts and stops
    v[0] -= ax * fwd * dt * .10; v[3] -= ax * fwd * dt * .16; const K = [120, 110, 120, 150], C = [11, 11, 11, 12]; for (let i = 0; i < 4; i++) { v[i] += (-K[i] * this.off[i] - C[i] * v[i]) * dt; this.off[i] = Math.max(-.6, Math.min(.6, this.off[i] + v[i] * dt)); }
    o[L.cp] += this.off[0]; o[L.cy] += this.off[1]; o[L.cr] += this.off[2]; o[L.hp] += this.off[3]; o[L.hr] += this.off[2] * .8;
    // hands and feet
    const f = this.floppy; this.fl += (f - this.fl) * Math.min(1, dt * (f > this.fl ? 30 : 9)); const m = this.fl;
    if (m > .02) {
      const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), k = 900 * (1 - m) ** 2 + 70, d = 2 * Math.sqrt(k) * (.45 + .4 * (1 - m)), wx = -moved * dt * .55, wy = -up * dt * .5;
      [[L.lx, 0], [L.rx, 1], [L.lfx, 2], [L.rfx, 3]].forEach(([q, i]) => { const a = this.lm[i], foot = i > 1; if (!this.on) a.fill(0); // offsets from the pose, carried by inertia
        a[0] += wx * c * (foot ? .6 : 1); a[2] += wx * s * (foot ? .6 : 1); a[1] += wy; for (let n = 0; n < 3; n++) { a[n + 3] += (-k * a[n] - d * a[n + 3] - (n === 1 ? 7 * m : 0)) * dt; a[n] += a[n + 3] * dt; }
        const l = Math.hypot(a[0], a[1], a[2]), mx = foot ? .30 : .42; if (l > mx) for (let n = 0; n < 3; n++) a[n] *= mx / l; o[q] += a[0] * m; o[q + 1] = Math.max(foot ? .05 : .04 - Math.max(0, g.position.y), o[q + 1] + a[1] * m); o[q + 2] += a[2] * m; }); this.on = true;
    } else this.on = false;
    this.feet(o, dt); this.ragdoll(o, dt, moved * dt, up * dt); return o;
  }
  /** Planted feet stay where they are on the ground. When the body has moved too far from them they take a step, or get dragged along after a blow. */
  feet(o, dt) {
    const g = this.group, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), F = this.ft || (this.ft = [0, 1].map(() => ({ on: false, s: 1, x: 0, z: 0, fx: 0, fz: 0, dx: 0, dz: 0 }))), free = !this.plant || Math.abs(o[L.tip]) > .05 || Math.abs(o[L.spin]) > .05 || o[L.by] > .03 || g.position.y > .02;
    for (let i = 0; i < 2; i++) {
      const f = F[i], X = i ? L.rfx : L.lfx, tx = g.position.x + c * o[X] + s * o[X + 2], tz = g.position.z - s * o[X] + c * o[X + 2];
      if (free || o[X + 1] > .19 || Math.hypot(f.x - tx, f.z - tz) > 1.1) { if (Math.hypot(f.dx, f.dz) > 1.1) f.dx = f.dz = 0; const e = Math.exp(-dt * 15); f.dx *= e; f.dz *= e; f.on = false; f.x = tx + f.dx; f.z = tz + f.dz; f.s = 1; }
      else {
        f.on = true; const err = Math.hypot(tx - f.x, tz - f.z), drag = this.plant === 'drag', lim = drag ? .24 : .085;
        if (f.s >= 1 && err > lim) { if (drag) { const k = lim / err; f.x = tx + (f.x - tx) * k; f.z = tz + (f.z - tz) * k; } else if (F[1 - i].s >= 1 || err > .22) { f.s = 0; f.fx = f.x; f.fz = f.z; } }
        if (f.s < 1) { f.s = Math.min(1, f.s + dt / (this.plant === 'fast' ? .085 : .15)); const q = f.s * f.s * (3 - 2 * f.s), l = Math.sin(f.s * Math.PI) * Math.min(.11, .035 + err * .22); f.x = f.fx + (tx - f.fx) * q; f.z = f.fz + (tz - f.fz) * q; o[X + 1] += l; o[i ? L.rfp : L.lfp] += l * 3.2; o[L.py] += l * .18; }
        f.dx = f.x - tx; f.dz = f.z - tz;
      }
      o[X] += c * f.dx - s * f.dz; o[X + 2] += s * f.dx + c * f.dz;
    }
  }
  /**
   * Falling is simulated: hips, chest, head, hands and feet are weights joined by limbs of fixed length. The fight decides where the hips fly;
   * everything else is thrown, hangs, hits the ground, bounces and rolls out by itself. Tired muscles pull it towards the pose, so everybody can get up again.
   */
  ragdoll(o, dt, gx, gy) {
    this.rw = this.rag ? 1 : Math.max(0, (this.rw || 0) - dt * 4.2); if (!this.rw) { this.R = null; return; }
    const g = this.group, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), H = .95, LC = .40, LH = .30, r = this.rest.L, arm = (r.ua + r.fa) * .97, leg = (r.th + r.sh) * .985, wrap = (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
    const place = (q, py, pz, lean, hd) => { const t = q[L.tip], ct = Math.cos(t), st = Math.sin(t), hy = H + q[L.by] , hz = q[L.bz], at = (x, y, z) => [x, hy + (y - H) * ct - z * st, hz + (y - H) * st + z * ct], cy = H + py + LC * Math.cos(lean), cz = pz + LC * Math.sin(lean), h = lean + hd * .6; return [at(0, H + py, pz), at(0, cy, cz), at(0, cy + LH * Math.cos(h), cz + LH * Math.sin(h)), at(q[L.lx], q[L.ly], q[L.lz]), at(q[L.rx], q[L.ry], q[L.rz]), at(q[L.lfx], q[L.lfy], q[L.lfz]), at(q[L.rfx], q[L.rfy], q[L.rfz])]; };
    const T = place(o, o[L.py], o[L.pz], o[L.cp], o[L.hp]);
    if (!this.R && this.rag) { const q = this.shown || o, k = this.kick || { y: 1.4, w: 1 }, v = [0, 1.6, 2.6, 2.0, 2.0, .3, .3].map((a, i) => a * (.7 + k.w * .55) * (k.y > .7 || i > 4 ? 1 : .3)); this.R = place(q, q[L.py], q[L.pz], q[L.cp], q[L.hp]).map((p, i) => { const h = .0166, j = i > 2 ? (Math.random() - .5) * 1.6 : 0; return [...p, p[0] - j * h, p[1] - (i === 0 ? 0 : (k.y > 1.1 ? .9 : 1.8) + Math.random()) * h, p[2] + v[i] * h]; }); }
    const R = this.R; if (!R) { this.rw = 0; return; }
    if (this.rag) {
      const n = dt > .02 ? 3 : 2, h = dt / n, floor = -g.position.y, down = this.rag === 'down', limp = this.limp ? .25 : 1, rad = [.13, .14, .13, .045, .045, .07, .07], K = (down ? [0, 110, 90, 60, 60, 80, 80] : [0, 46, 20, 9, 9, 18, 18]).map((k) => k * (down ? limp * Math.min(1, this.downT / 26) + .06 : 1));
      for (const p of R) { p[0] -= gx * c; p[3] -= gx * c; p[2] -= gx * s; p[5] -= gx * s; p[1] -= gy; p[4] -= gy; }
      for (let q = 0; q < n; q++) {
        R.forEach((p, i) => { if (!i) { const a = Math.min(1, h * (down ? 16 : 26)); p[0] += (T[0][0] - p[0]) * a; p[2] += (T[0][2] - p[2]) * a; p[1] = Math.max(floor + rad[0], p[1] + (T[0][1] - p[1]) * a); return; } const damp = down ? .975 : .99; for (let a = 0; a < 3; a++) { const v = (p[a] - p[a + 3]) * damp; p[a + 3] = p[a]; p[a] += v + ((T[i][a] - p[a]) * K[i] - (a === 1 ? 9.8 : 0)) * h * h; } });
        const tie = (a, b, min, max, wa) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1e-4, w = d > max ? max : d < min ? min : d; if (w === d) return; const e = (d - w) / d; a[0] += dx * e * wa; a[1] += dy * e * wa; a[2] += dz * e * wa; b[0] -= dx * e * (1 - wa); b[1] -= dy * e * (1 - wa); b[2] -= dz * e * (1 - wa); };
        for (let z = 0; z < 5; z++) {
          tie(R[0], R[1], LC, LC, 0); tie(R[1], R[2], LH, LH, .35); tie(R[0], R[2], .58, 1, 0);
          const ux = (R[1][0] - R[0][0]) / LC, uy = (R[1][1] - R[0][1]) / LC, uz = (R[1][2] - R[0][2]) / LC; for (const k of [0, 1]) { const sx = k ? -1 : 1, S = [R[1][0] + sx * .17 + ux * .06, R[1][1] + uy * .06, R[1][2] + uz * .06], S0 = S.slice(), hp = [R[0][0] + sx * .09, R[0][1] - uy * .04, R[0][2] - uz * .04]; tie(S, R[3 + k], .20, arm, .22); for (let a = 0; a < 3; a++) R[1][a] += S[a] - S0[a]; tie(hp, R[5 + k], .42, leg, 0); tie(R[1], R[5 + k], .62, 2, .3); }
          for (let i = 1; i < 7; i++) { const p = R[i], f = floor + rad[i]; if (p[1] < f) { const v = p[1] - p[4]; p[1] = f; if (v < 0 && !z) p[4] = f + v * (i < 3 ? .34 : .42); const fr = i < 3 ? .10 : .16; p[3] += (p[0] - p[3]) * fr; p[5] += (p[2] - p[5]) * fr; } }
        }
      }
    }
    // back into a pose
    const a = R[0], b = R[1], hd = R[2], th = Math.atan2(b[2] - a[2], b[1] - a[1]), ct = Math.cos(th), st = Math.sin(th), w = this.rw * this.rw * (3 - 2 * this.rw), set = (k, v) => { o[k] += (v - o[k]) * w; }; o[L.tip] += wrap(th - o[L.tip]) * w; set(L.by, a[1] - H); set(L.bz, a[2]); for (const k of [L.py, L.pz, L.px, L.pp, L.pyw, L.pr, L.cy, L.cp, L.roll]) set(k, 0); set(L.cr, Math.max(-.5, Math.min(.5, -(b[0] - a[0]) / LC)));
    set(L.hp, Math.max(-.85, Math.min(.85, wrap(Math.atan2(hd[2] - b[2], hd[1] - b[1]) - th)))); set(L.hr, Math.max(-.6, Math.min(.6, -(hd[0] - b[0]) / LH)));
    [[3, L.lx], [4, L.rx], [5, L.lfx], [6, L.rfx]].forEach(([i, q]) => { const dy = R[i][1] - a[1], dz = R[i][2] - a[2]; set(q, R[i][0] - a[0]); set(q + 1, H + dy * ct + dz * st); set(q + 2, -dy * st + dz * ct); }); set(L.lr, -.6); set(L.rr, -.6); if (this.rag) { set(L.gl, .25); set(L.gr, .25); }
  }
  /** cloth and hair: six damped springs that chase the body, in the wind of its own movement */
  trail(dt) {
    if (!(dt > 0)) return; const u = this.sw; u.uFlap.value += Math.min(dt, .05); this.body.updateMatrix(); this.group.updateMatrix(); m1.multiplyMatrices(this.group.matrix, this.body.matrix); q2.setFromRotationMatrix(m1).invert(); const N = ['chest', 'farmL', 'farmR', 'shinL', 'shinR', 'head'], h = Math.min(dt, .03), long = this.id === 'maestro';
    for (let i = 0; i < 6; i++) { const b = v1.copy(this.B[N[i]].position); if (i === 3 || i === 4) b.lerp(this.B[i === 3 ? 'footL' : 'footR'].position, .6); if (i === 1 || i === 2) b.lerp(this.B[i === 1 ? 'handL' : 'handR'].position, .4); b.applyMatrix4(m1); const P = this.lagP[i] || (this.lagP[i] = b.clone()); v2.subVectors(b, P).divideScalar(Math.max(dt, .008)); P.copy(b); if (v2.lengthSq() > 260) v2.set(0, 0, 0);
      const hair = i === 5, amp = hair ? (long ? .078 : .040) : .030, top = hair ? (long ? .34 : .13) : .10; v3.copy(v2).multiplyScalar(-amp); v3.x += breeze.x * (hair ? (long ? .085 : .04) : .02); v3.y -= v3.lengthSq() * .5; if (hair && long) v3.y += Math.min(.09, Math.abs(v3.x) * .5); if (v3.length() > top) v3.setLength(top);
      const a = this.lag[i], w = this.lagV[i], k = hair ? 95 : 210, d = hair ? 9 : 14; w.addScaledVector(v4.subVectors(v3, a), k * h).multiplyScalar(Math.max(0, 1 - d * h)); a.addScaledVector(w, h); const out = u.uLag.value[i].copy(a).applyQuaternion(q2);
      if (hair) { const f = v4.set(0, 0, 1).applyQuaternion(this.B.head.quaternion), z = out.dot(f), most = long ? .012 : .03; if (z > most) { out.addScaledVector(f, most - z); if (long) out.y = Math.min(out.y, .02); } } } // the wind may have the hair, but not the eyes
  }
  /** 0 = open hand, 1 = fist, below 0 = spread */
  fingers(gl, gr, dt, sl = 0, sr = 0) {
    const q = Math.min(1, dt * 22); this.grip[0] += (gl - this.grip[0]) * q; this.grip[1] += (gr - this.grip[1]) * q;
    this.sign = this.sign || [0, 0]; this.sign[0] += (sl - this.sign[0]) * q; this.sign[1] += (sr - this.sign[1]) * q;
    for (const f of this.fing) { const h = f.S === 'L' ? 0 : 1, g = this.grip[h] + ((f.k === 1 || f.k === 5 ? -.12 : 1) - this.grip[h]) * this.sign[h], a = f.k === 1 ? (f.q === 'a' ? .25 : .75) * Math.max(0, g) : (f.q === 'a' ? 1.35 : 1.75) * Math.max(-.12, g) + (g < .5 ? (f.k - 2) * .05 : 0); f.b.quaternion.copy(f.par.quaternion).multiply(f.fold ? q1.identity().slerp(f.fold, Math.min(1, Math.max(0, g))) : q1.setFromAxisAngle(f.ax, -a)); f.b.position.copy(f.off).applyQuaternion(f.par.quaternion).add(f.par.position); }
  }
  solve(a, target, l1, l2, pole, joint, end) { // two-bone reach
    v1.subVectors(target, a); let d = v1.length(); const max = (l1 + l2) * .9985, min = Math.abs(l1 - l2) + .02;
    if (d < 1e-5) { v1.set(0, -1, 0); d = min; } v1.divideScalar(d); d = Math.min(max, Math.max(min, d));
    v2.copy(pole).addScaledVector(v1, -pole.dot(v1)); if (v2.lengthSq() < 1e-6) v2.set(0, 0, 1).addScaledVector(v1, -v1.z); v2.normalize();
    const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sn = Math.sqrt(Math.max(0, 1 - c * c));
    joint.copy(a).addScaledVector(v1, c * l1).addScaledVector(v2, sn * l1); end.copy(a).addScaledVector(v1, d);
  }
  /** where the wrist goes, and how the hand lies, when the palm rests on the belly at x, y (measured on the standing body) */
  rest_on(s, x, y, at, turn) {
    const { J, B } = this, sx = s === 'L' ? 1 : -1, F = belly(this.id), e = .035, D = this.dado, fl = this.flat[s], len = fl.len * .80, m = this._m || (this._m = new THREE.Matrix4());
    const n = v4.set(-(F(x + e, y) - F(x - e, y)) / (2 * e), -(F(x, y + e) - F(x, y - e)) / (2 * e), 1).normalize(), d = v5.set(-sx, -.20, 0); d.addScaledVector(n, -d.dot(n)).normalize();
    // the palm touches; the wrist sits behind it, a little further from the body
    at.set(x, y, F(x, y)).addScaledVector(n, .034 + .05 * D).addScaledVector(d, -len).addScaledVector(n, .012); const k = Math.min(1, Math.max(0, (y - J.spine.y) / (J.chest.y - J.spine.y))), a = v6.subVectors(at, J.spine).multiply(B.spine.scale).applyQuaternion(B.spine.quaternion).add(B.spine.position), b = v2.subVectors(at, J.chest).multiply(B.chest.scale).applyQuaternion(B.chest.quaternion).add(B.chest.position); at.copy(a).lerp(b, k);
    n.negate(); m.makeBasis(d, n, v6.crossVectors(d, n)); turn.setFromRotationMatrix(m).multiply(fl.inv).premultiply(q2.copy(B.spine.quaternion).slerp(B.chest.quaternion, k));
  }
  limb(s, x, y, z, swing, roll, puff, press = 0, bend = 0) {
    const { J, B } = this, r = this.rest[s], up = B['uarm' + s], fo = B['farm' + s], ha = B['hand' + s];
    up.position.subVectors(J['uarm' + s], J.chest).applyQuaternion(B.chest.quaternion).multiplyScalar(1).add(B.chest.position);
    const D = this.dado; if (D) up.position.addScaledVector(v1.set(r.sx, .15, 0).applyQuaternion(B.chest.quaternion), .062 * D);
    if (puff) up.position.addScaledVector(v1.set(r.sx, .1, 0).applyQuaternion(B.chest.quaternion), puff * .16);
    const t = this._t || (this._t = V()), pole = this._p || (this._p = V()), end = this._e || (this._e = V()); t.set(x, y, z); const flat = this._f || (this._f = Q()); press = Math.min(1, Math.max(0, press)); if (press > .001) { this.rest_on(s, x, y, v3, flat); t.lerp(v3, press); }
    // shoulders reach a little, too
    if (this.D.lift) t.y += (1 - press) * this.D.lift * Math.min(1, Math.max(0, (y - .6) / .5));
    v1.subVectors(t, up.position); const far = v1.length(); up.position.addScaledVector(v1.normalize(), Math.min(.055, Math.max(0, far - .36) * .3)); up.position.addScaledVector(v1.set(-r.sx, 0, 0).applyQuaternion(B.chest.quaternion), .018);
    pole.set(r.sx * (.55 + swing), -1, -.42).applyQuaternion(B.chest.quaternion);
    this.solve(up.position, t, r.ua, r.fa, pole, fo.position, end); const pl = v3.copy(v2);
    if (fo.position.distanceTo(up.position) < 1e-4) return;
    basis(m1, v1.subVectors(fo.position, up.position), pl).multiply(r.arm); up.quaternion.setFromRotationMatrix(m1);
    basis(m2, v1.subVectors(end, fo.position), pl).multiply(r.fore); fo.quaternion.setFromRotationMatrix(m2);
    ha.position.copy(end); v1.subVectors(end, fo.position).normalize();
    ha.quaternion.setFromAxisAngle(v1, roll * r.sx).multiply(fo.quaternion);
    if (bend) ha.quaternion.multiply(q1.setFromAxisAngle(this.flat[s].ax, -bend));
    fo.quaternion.premultiply(q1.setFromAxisAngle(v1, roll * r.sx * .4 * (1 - press)));
    if (press > .001) { // the lower arm turns with the hand, so the sleeve does not wring at the wrist
      q1.copy(ha.quaternion).slerp(flat, press); const w = q2.copy(q1).multiply(ha.quaternion.invert()), h = 2 * Math.atan2(w.x * v1.x + w.y * v1.y + w.z * v1.z, w.w), tw = h > Math.PI ? h - 2 * Math.PI : h < -Math.PI ? h + 2 * Math.PI : h; ha.quaternion.copy(q1); fo.quaternion.premultiply(q2.setFromAxisAngle(v1, tw * .45)); }
    if (this.look === 'anime') ha.scale.setScalar(1.09 * (1 + this.big[s === 'L' ? 0 : 1]) * (1 + .42 * D)); const g = 1 + puff * .8 + .38 * D; up.scale.setScalar(g); fo.scale.setScalar(1 + puff * .45 + .42 * D);
  }
  leg(s, x, y, z, pitch, yaw) {
    const { J, B } = this, r = this.rest[s], th = B['thigh' + s], sh = B['shin' + s], ft = B['foot' + s];
    th.position.subVectors(J['thigh' + s], J.hips).applyQuaternion(B.hips.quaternion).add(B.hips.position);
    const t = this._t, pole = this._p, end = this._e; t.set(x, y + r.fy, z);
    pole.set(r.sx * .12 + Math.sin(yaw), .05, Math.cos(yaw)).normalize(); pole.applyQuaternion(q1.identity().slerp(B.hips.quaternion, .5));
    this.solve(th.position, t, r.th, r.sh, pole, sh.position, end); const pl = v3.copy(v2);
    basis(m1, v1.subVectors(sh.position, th.position), pl).multiply(r.thigh); th.quaternion.setFromRotationMatrix(m1);
    basis(m2, v1.subVectors(end, sh.position), pl).multiply(r.shin); sh.quaternion.setFromRotationMatrix(m2);
    ft.scale.setScalar(1 + this.big[s === 'L' ? 2 : 3]); ft.position.copy(end); ft.quaternion.setFromEuler(e1.set(pitch, yaw, 0, 'YXZ'));
  }
  bonePos(name, out) { return out.copy(this.B[name].position).applyMatrix4(this.body.matrixWorld); }
}
Fighter.prototype.sway = 0; Fighter.prototype.floppy = 0; Fighter.prototype.plant = false; Fighter.prototype.rag = false; Fighter.prototype.limp = false; Fighter.prototype.downT = 0;
