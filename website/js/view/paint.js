// The drawn look is made like an old animation film. The place is painted once, in several sheets that stand at different
// depths, and during the fight only those sheets are moved past the camera. The painting can therefore be rich and
// sharp, while a phone only has to show a handful of finished pictures.
import * as THREE from '../../vendor/three.js';

const FULL = 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const NOISE = 'float h1(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }';
const EYE = new THREE.Vector3(0, 1.25, 6.5), HIGH = new THREE.Vector3(0, 3.2, 6);
/** the sheets of each map, far to near. slice: from..to in metres behind the fight; at: where the sheet stands; box: what
 *  it covers, as slopes seen from the painter's eye; wide: pixels across at full size */
const SHEETS = {
  park: [
    { slice: [-9.5, -120], at: -22, box: [-.95, -.24, .95, .52], wide: 2048 },
    { slice: [-4.2, -12], at: -7.6, box: [-.95, -.24, .95, .52], wide: 2560 },
    { slice: [-.3, -5], at: -1.95, box: [-1.06, -.26, 1.06, .46], wide: 4096 },
  ],
  vanda: [
    { slice: [-5.7, -40], at: -7.8, box: [-.95, -.18, .95, .40], wide: 2048 },
    { slice: [-3.9, -7], at: -5.3, box: [-1.0, -.18, 1.0, .46], wide: 3072 },
    { slice: [-2.1, -4.3], at: -2.95, box: [-1.0, -.18, 1.0, .46], wide: 2560 },
    { slice: [-.3, -2.4], at: -1.95, box: [-1.06, -.2, 1.06, .46], wide: 2560 },
  ],
  trg: [
    { slice: [-17.5, -130], at: -30, box: [-.95, -.16, .95, .56], wide: 2048 },
    { slice: [-9.0, -18.5], at: -13, box: [-.95, -.24, .95, .52], wide: 2560 },
    { slice: [-3.7, -9.2], at: -6.4, box: [-1.0, -.24, 1.0, .46], wide: 2560 },
    { slice: [-.3, -3.8], at: -1.95, box: [-1.06, -.26, 1.06, .46], wide: 4096 },
  ],
  kapljica: [
    { slice: [-22, -130], at: -34, box: [-.95, -.16, .95, .56], wide: 2048 },
    { slice: [-10.0, -23], at: -13.5, box: [-.95, -.24, .95, .52], wide: 3072 },
    { slice: [-3.98, -10.4], at: -6.4, box: [-1.0, -.24, 1.0, .46], wide: 2560 },
    { slice: [-.3, -4.0], at: -1.95, box: [-1.06, -.26, 1.06, .46], wide: 4096 },
  ],
};
/** the floor is painted from higher up and lies flat; it ends at `end` */
const FLOOR = { park: { box: [-1.25, -1.1, 1.25, -.34], end: -2.9, wide: 2560 }, vanda: { box: [-1.25, -1.1, 1.25, -.27], end: -5.35, wide: 2560 }, trg: { box: [-1.25, -1.1, 1.25, -.20], end: -9.05, wide: 2560 }, kapljica: { box: [-1.25, -1.1, 1.25, -.26], end: -6.3, wide: 2560 } };
const TILE = 512, RIM = 12;

/** a soft cloud picture that can be repeated without a seam */
export const mistPicture = () => {
  const n = 128, d = new Uint8Array(n * n * 4), g = [4, 8, 16, 32].map((c) => ({ c, v: Array.from({ length: c * c }, () => Math.random()) })), at = (o, x, y) => { const X = x / n * o.c, Y = y / n * o.c, i = Math.floor(X), j = Math.floor(Y), s = (t) => t * t * (3 - 2 * t), a = s(X - i), b = s(Y - j), q = (p, r) => o.v[(p % o.c) + (r % o.c) * o.c]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = at(g[0], x, y) * .48 + at(g[1], x, y) * .28 + at(g[2], x, y) * .16 + at(g[3], x, y) * .08, k = (x + y * n) * 4; d[k] = d[k + 1] = d[k + 2] = v * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};

export class Backdrop {
  constructor(r, scene, arena) {
    this.r = r; this.scene = scene; this.arena = arena; this.group = new THREE.Group(); this.group.layers.enableAll(); scene.add(this.group); this.key = ''; this.set = null; this.job = null; this.scale = 1; this.t = { value: 0 }; this.mistMap = mistPicture();
    const fine = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'), S = TILE + RIM * 2; // older phones paint with fewer shades
    this.raw = new THREE.WebGLRenderTarget(S, S, { type: fine ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, samples: 4 }); this.raw.depthTexture = new THREE.DepthTexture(S, S, THREE.UnsignedIntType);
    this.look = { mist: { value: new THREE.Color() }, tint: { value: new THREE.Color() }, beam: { value: new THREE.Color() }, thick: { value: .5 }, sat: { value: .9 }, from: { value: new THREE.Vector2() } };
    this.brush = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, vertexShader: FULL, uniforms: { map: { value: this.raw.texture }, deep: { value: this.raw.depthTexture }, clip: { value: new THREE.Vector2() }, box: { value: new THREE.Vector4() }, eye: { value: EYE.clone() }, px: { value: 1 / S }, size: { value: 4 }, fine: { value: .001 }, floorEnd: { value: -3 }, kerb: { value: -2 }, isFloor: { value: 0 }, last: { value: 0 }, ...this.look }, fragmentShader: `
      varying vec2 u; uniform sampler2D map, deep; uniform vec2 clip, from; uniform vec4 box; uniform vec3 eye, mist, tint, beam; uniform float px, size, fine, floorEnd, isFloor, last, thick, sat, kerb; ${NOISE}
      float dist(vec2 p){ float z = texture2D(deep, p).r * 2. - 1.; return 2. * clip.x * clip.y / (clip.y + clip.x - z * (clip.y - clip.x)); }
      void main(){
        // a round brush: eight wedges around the point, the calmest ones win, so edges stay sharp and flat areas turn into strokes
        vec4 sum = vec4(0.); float all = 0.; vec2 slope = mix(box.xy, box.zw, u); float turn = ns(slope * 60.) * 1.6;
        for (int k = 0; k < 8; k++) { vec4 m = vec4(0.); vec3 q = vec3(0.); for (int j = 0; j < 7; j++) { float r = j < 1 ? .18 : j < 3 ? .5 : 1., a = turn + .7854 * (float(k) + (j < 1 ? 0. : j == 1 ? -.25 : j == 2 ? .25 : (float(j) - 4.5) * .27)); vec4 c = min(texture2D(map, u + vec2(cos(a), sin(a)) * r * size * px), vec4(3.)); m += c; q += c.rgb * c.rgb; } m /= 7.; q = abs(q / 7. - m.rgb * m.rgb); float w = 1. / (1e-5 + pow(q.r + q.g + q.b, 2.) * 3e4 + .0006); w *= w; sum += m * w; all += w; }
        vec4 p = sum / all; float a = clamp(p.a, 0., 1.); vec3 c = p.rgb / max(a, .02); float d = dist(u); vec3 w = vec3(eye.xy + slope * d, eye.z - d);
        float level = step(-.045, w.y) * step(w.y, .022) * step(floorEnd, w.z);
        // ink where one thing stands in front of another
        float o = px * fine; float e = max(abs(dist(u + vec2(o, 0.)) - dist(u - vec2(o, 0.))), abs(dist(u + vec2(0., o)) - dist(u - vec2(0., o)))) / d; if (isFloor < .5) c *= 1. - .62 * smoothstep(.05, .16, e) * smoothstep(30., 9., d) * a;
        float g = dot(c, vec3(.3, .55, .15)); c = max(vec3(0.), mix(vec3(g), c, sat)) * tint; float dd = d - 1.9; vec2 v = vec2(.5 + slope.x / 1.7, .5 + slope.y / .574); if (isFloor > .5) { v.y = .24; dd = length(w - vec3(w.x, 1.1, 4.6)); }
        c *= .93 + .14 * ns(slope * vec2(38., 150.)) ; c *= .96 + .08 * ns(slope * 420.); // pigment and paper
        float far = 1. - exp(-max(0., dd - 7.) * .045 * thick); c = mix(c, mist, far * (.55 + .45 * smoothstep(.95, .3, v.y)));
        vec2 b = v - from; float an = atan(b.x, -b.y) * 7., sh = ns(vec2(an * 1.6 + 3., 2.)) * ns(vec2(an * .7 - 5., 9.)); c += beam * smoothstep(.18, .62, sh) * smoothstep(1.45, .15, length(b)) * smoothstep(4., 9., dd) * (1. - isFloor);
        float y2 = dot(c, vec3(.3, .55, .15)); c = mix(c * mix(mist * 1.6 + .25, vec3(1.), .55), c, smoothstep(.02, .35, y2)); c *= mix(.80, 1.12, smoothstep(.03, .45, y2));
        if (isFloor > .5) a = smoothstep(-.06, -.035, w.y) * step(floorEnd, w.z); else { a *= 1. - level; if (slope.y < -.01 && eye.z + eye.y / slope.y > kerb) a = 0.; if (last > .5) a = 1.; }
        gl_FragColor = vec4(c * a, a); }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.brush); this.quad.frustumCulled = false; this.stage = new THREE.Scene(); this.stage.add(this.quad); this.flat = new THREE.Camera(); this.cam = new THREE.PerspectiveCamera(); this.cam.layers.enableAll();
    // the fighters' shadows fall on the painted floor
    this.catch = new THREE.Mesh(new THREE.PlaneGeometry(30, 7.4).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x070a1c, opacity: .62, depthWrite: false, toneMapped: false })); this.catch.position.set(0, .002, .8); this.catch.receiveShadow = true; this.catch.renderOrder = -12; this.group.add(this.catch);
    this.veils = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(46, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { map: { value: this.mistMap }, mist: { value: new THREE.Color() }, k: { value: .5 }, t: this.t, s: { value: new THREE.Vector4(.10, .30, i ? .016 : -.011, i * .4) } }, vertexShader: 'varying vec2 u; varying float X; void main(){ u = uv; vec4 w = modelMatrix * vec4(position, 1.); X = w.x; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 u; varying float X; uniform sampler2D map; uniform vec3 mist; uniform float k, t; uniform vec4 s; void main(){ float n = texture2D(map, vec2(X * s.x + t * s.z, u.y * s.y + s.w)).r * .6 + texture2D(map, vec2(X * s.x * 2.3 - t * s.z * 1.4, u.y * s.y * 1.7 + s.w + t * .004)).r * .4; float a = smoothstep(.36, .70, n) * smoothstep(1., .35, u.y) * smoothstep(0., .25, u.y); gl_FragColor = vec4(mist, a * k);
      #include <colorspace_fragment>
      }` })); m.frustumCulled = false; this.group.add(m); return m; });
  }
  /** a finished sheet hanging in the scene */
  sheet(o, box, eye, place) {
    const w = Math.min(this.r.capabilities.maxTextureSize, Math.round(o.wide * this.scale)), h = Math.round(w * (box[3] - box[1]) / (box[2] - box[0])), rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false }); rt.texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: rt.texture }, box: { value: new THREE.Vector4(...box) }, eye: { value: eye }, view: this.view || (this.view = { value: new THREE.Vector2(1, 1) }) },
      vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      fragmentShader: `varying vec3 w; uniform sampler2D map; uniform vec4 box; uniform vec3 eye; uniform vec2 view; void main(){ vec2 s = (w.xy - eye.xy) / (eye.z - w.z); vec4 c = texture2D(map, clamp((s - box.xy) / (box.zw - box.xy), .0005, .9995)); if (c.a < .004) discard; vec2 q = gl_FragCoord.xy / view - .5; float l = dot(q, q); vec3 k = c.rgb / c.a * (1. - 1.35 * l * smoothstep(.0, .5, sqrt(l))); gl_FragColor = vec4(k, 1.);
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * c.a, c.a); }` });
    const m = new THREE.Mesh(place, mat); m.frustumCulled = false; return { rt, m, w, h, box, eye };
  }
  plan(map) {
    const list = SHEETS[map].map((o, i) => { const d = EYE.z - o.at, [a, b, c, e] = o.box, g = new THREE.PlaneGeometry(3 * d, 2 * d); g.translate(0, EYE.y, o.at); const s = this.sheet(o, o.box, EYE, g); s.m.renderOrder = -30 + i * 2; if (!i) s.m.material.fragmentShader = s.m.material.fragmentShader.replace('if (c.a < .004) discard;', 'c.a = 1.;'); return Object.assign(s, { near: EYE.z - o.slice[0], far: EYE.z - o.slice[1], last: !i }); });
    const f = FLOOR[map], g = new THREE.PlaneGeometry(40, 5 - f.end); g.rotateX(-Math.PI / 2); g.translate(0, 0, (5 + f.end) / 2); const s = this.sheet(f, f.box, HIGH, g); s.m.renderOrder = -30 + (SHEETS[map].length - 1) * 2 - 1; if (map !== 'park') s.m.renderOrder = -29 + (map === 'vanda' ? 0 : 2); Object.assign(s, { near: 1, far: 26, floor: 1, end: f.end }); list.push(s);
    // the floor seen from above needs its own way of reading the picture
    s.m.material.fragmentShader = s.m.material.fragmentShader.replace('if (c.a < .004) discard;', 'if (c.a < .004) discard;'); for (const q of list) q.end = f.end;
    const tiles = []; for (const q of list) for (let y = 0; y < q.h; y += TILE) for (let x = 0; x < q.w; x += TILE) tiles.push([q, x, y]); return { map, list, tiles };
  }
  /** paint one tile; the arena must already be lit for the right hour */
  tile([q, x, y], root) {
    const r = this.r, S = TILE + RIM * 2, [a, b, c, d] = q.box, sx = (c - a) / q.w, sy = (d - b) / q.h, B = [a + (x - RIM) * sx, b + (y - RIM) * sy, a + (x + TILE + RIM) * sx, b + (y + TILE + RIM) * sy], n = q.near, cam = this.cam, U = this.brush.uniforms;
    cam.near = n; cam.far = q.far; cam.position.copy(q.eye); cam.updateMatrixWorld(); cam.projectionMatrix.makePerspective(B[0] * n, B[2] * n, B[3] * n, B[1] * n, n, q.far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const hid = []; if (q.floor) root.traverse((o) => { if ((o.isMesh || o.isPoints || o.isSprite) && !o.userData.floor && o.visible) { hid.push(o); o.visible = false; } });
    r.setRenderTarget(this.raw); r.setClearColor(0, 0); r.clear(); r.render(this.scene, cam); for (const o of hid) o.visible = true;
    U.clip.value.set(n, q.far); U.box.value.set(...B); U.eye.value.copy(q.eye); U.isFloor.value = q.floor ? 1 : 0; U.last.value = q.last ? 1 : 0; U.floorEnd.value = q.end; U.kerb.value = q.end > -4 ? -2.2 : -1.6; U.size.value = Math.min(RIM - 2, (q.near < 8 ? .0015 : .0021) / sx); U.fine.value = Math.max(.6, .0007 / sx);
    this.quad.material = this.brush; q.rt.viewport.set(x - RIM, y - RIM, S, S); q.rt.scissor.set(x, y, TILE, TILE); q.rt.scissorTest = true; r.setRenderTarget(q.rt); const ac = r.autoClear; r.autoClear = false; r.render(this.stage, this.flat); r.autoClear = ac; r.setRenderTarget(null);
  }
  /** keep the painting up to date. now: finish it at once, otherwise a few tiles in every frame */
  update(map, hour, now) {
    const key = map + hour + Math.round(this.scale * 20); if (key !== this.key) { this.key = key; this.drop(this.job); this.job = this.plan(map); this.job.hour = hour; if (!this.set || this.set.map !== map) now = true; }
    const A = this.arena; if (!this.job) return; const J = this.job, r = this.r, root = map === 'park' ? A.group : A.site.group, sun = A.sun, c = sun.shadow.camera, seen = this.scene.children.filter((o) => o.visible && !o.isLight), keep = [A.want, A.cur, A.from, A.k, sun.target.position.x, c.left, c.right, c.top, c.bottom, A.lamp.position.clone(), r.autoClear, sun.castShadow, r.shadowMap.autoUpdate, this.scene.environment];
    for (const o of seen) o.visible = false; root.visible = true; A.setTime(J.hour, true); A.update(0, 0); const a = A.air, L = this.look; L.mist.value.copy(a.mist); L.tint.value.copy(a.tint); L.beam.value.copy(a.beam); L.thick.value = a.thick; L.sat.value = a.sat; L.from.value.set(A.sunDir.x > 0 ? .10 : .90, 1.25); const air = { mist: a.mist.clone() };
    c.left = -9; c.right = 9; c.top = 5; c.bottom = -3.5; c.far = map === 'vanda' ? 15.9 : 24; c.updateProjectionMatrix(); c.far = 24; sun.castShadow = r.shadowMap.enabled; r.autoClear = false; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; if (this.envFor) this.envFor(J.hour); this.scene.updateMatrixWorld(true);
    // shadows are thrown by everything, also by what the floor sheet leaves out
    this.cam.position.copy(EYE); this.cam.near = 1; this.cam.far = 60; this.cam.projectionMatrix.makePerspective(-1.2, 1.2, 1.2, -1.2, 1, 60); r.setRenderTarget(this.raw); r.render(this.scene, this.cam); r.shadowMap.needsUpdate = false;
    for (let i = now ? 1e4 : 3; i > 0 && J.tiles.length; i--) this.tile(J.tiles.pop(), root);
    root.visible = false; for (const o of seen) if (o !== root) o.visible = true; [A.want, A.cur, A.from, A.k] = keep; c.left = keep[5]; c.right = keep[6]; c.top = keep[7]; c.bottom = keep[8]; c.updateProjectionMatrix(); r.autoClear = keep[10]; sun.castShadow = keep[11]; r.shadowMap.autoUpdate = keep[12]; r.shadowMap.needsUpdate = true;
    if (J.tiles.length) A.mixTime(A.k < 1 ? A.from : A.cur, A.cur, A.k);
    else { this.drop(this.set); this.set = J; this.job = null; for (const q of J.list) this.group.add(q.m); A.setTime(J.hour, true); const bar = map === 'vanda'; this.veils.forEach((m, i) => { m.position.set(0, bar ? .35 : i ? -.1 : .25, i ? -7.5 : -3.6); m.scale.y = i ? 3 : 1.5; m.renderOrder = bar ? -28 + i : i ? -27 : -25; m.visible = J.map === 'park' || !i; m.material.uniforms.mist.value.copy(air.mist).multiplyScalar(1.45); m.material.uniforms.k.value = bar ? .16 : i ? .55 : .42; }); this.catch.material.color.copy(air.mist).multiplyScalar(.10); }
    this.arena.update(0, keep[4]);
  }
  drop(j) { if (!j) return; for (const q of j.list) { this.group.remove(q.m); q.rt.dispose(); q.m.material.dispose(); q.m.geometry.dispose(); } }
}
