// Every pose and motion. Positions are metres in the fighter's own space:
// z forward, y up, x towards their left. Attacks are timed from the same frame data the fight uses,
// so what you see connect is what connects.
import { L, POSE_N } from './fighter.js';
import { ST, TOSS, LIFT, RIDE, liftY, throwHit } from '../sim.js'; import { swerve } from './garage.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const snap = (x) => { x = clamp(x); return x * x * x; };        // slow start, fast finish
const out = (x) => 1 - (1 - clamp(x)) ** 3;
const pose = (o, base) => { const p = base ? base.slice() : new Float32Array(POSE_N); for (const k in o) { if (!(k in L)) throw new Error('pose key ' + k); p[L[k]] = o[k]; } return p; };
const mix = (o, a, b, k) => { for (let i = 0; i < POSE_N; i++) o[i] = a[i] + (b[i] - a[i]) * k; return o; };

const STAND = pose({ py: -.085, pz: -.02, pp: .04, pyw: -.55, cp: .16, cy: .06, cr: .03, hy: .46, hp: -.10, lx: .13, ly: 1.44, lz: .42, rx: -.07, ry: 1.40, rz: .23, le: -.12, re: -.05, lfx: .15, lfy: .085, lfz: .27, rfx: -.17, rfy: .115, rfz: -.27, rfp: .28, rfw: -.75, lfw: .12, lr: .45, rr: .45, gl: .95, gr: .95 });
const STANCE = {
  // lazy and loose, one hand low
  shades: pose({ py: -.06, pp: -.02, cp: .05, cr: -.05, lx: .20, ly: 1.12, lz: .36, rx: -.13, ry: 1.33, rz: .24, hp: -.04, hr: .06, lfz: .30, rfz: -.24, gl: .55 }, STAND),
  // a surfer on an invisible board
  maestro: pose({ py: -.05, pp: -.02, pyw: -.75, cp: .02, cy: .1, lx: .16, ly: 1.42, lz: .50, lr: -.5, rx: -.32, ry: 1.10, rz: -.16, re: .5, hp: -.02, hy: .60, lfz: .30, rfz: -.26, gl: .25, gr: .5 }, STAND),
  // big arms, bouncy
  puffer: pose({ py: -.07, pyw: -.42, lx: .23, ly: 1.36, lz: .38, rx: -.20, ry: 1.36, rz: .27, hy: .36, lfx: .18, rfx: -.20 }, STAND),
  // boxer, low and tight
  zip: pose({ py: -.12, cp: .26, lx: .15, ly: 1.42, lz: .40, rx: -.13, ry: 1.33, rz: .27, hp: -.18, lfz: .28, rfz: -.30, rfp: .45, rfy: .13 }, STAND),
  // upright, open hands, unbothered
  baron: pose({ py: -.045, pp: 0, pyw: -.38, cp: .03, lx: .22, ly: 1.20, lz: .40, rx: -.16, ry: 1.12, rz: .26, le: .15, re: .15, hp: .05, hy: .34, lfz: .20, rfz: -.22, rfp: .1, rfy: .095, gl: .15, gr: .15, lr: -.3, rr: -.3 }, STAND),
  // wrestler, wide and grabby
  kremsnita: pose({ py: -.14, pyw: -.30, cp: .26, lx: .27, ly: 1.24, lz: .46, rx: -.22, ry: 1.18, rz: .38, hp: -.16, hy: .26, lr: -.6, rr: -.6, lfx: .21, rfx: -.23, lfz: .22, rfz: -.22, rfp: .15, rfy: .10, gl: .3, gr: .3 }, STAND),
  // Heki: straight back, hands ready to work
  heki: pose({ py: -.045, pp: 0, pyw: -.50, cp: .0, cy: .06, lx: .18, ly: 1.36, lz: .44, rx: -.06, ry: 1.30, rz: .24, re: .5, hp: .02, hy: .42, lfz: .26, rfz: -.24, gl: .5, gr: .6 }, STAND),
  // Hrc: big, calm, feet apart
  hrc: pose({ py: -.07, pyw: -.32, cp: .08, lx: .30, ly: 1.22, lz: .40, rx: -.27, ry: 1.18, rz: .32, le: .4, re: .4, hp: -.02, hy: .28, lfx: .20, rfx: -.22, lfz: .20, rfz: -.22, gl: .6, gr: .6 }, STAND),
  // Kud: light on the toes, ready to run
  kud: pose({ py: -.09, pyw: -.46, cp: .16, lx: .24, ly: 1.24, lz: .34, rx: -.26, ry: 1.18, rz: .10, hp: -.10, hy: .40, lfz: .28, rfz: -.28, rfp: .4, rfy: .13, gl: .4, gr: .4 }, STAND),
  // Zula: sideways, one hand behind the back, one showing nothing in it
  zula: pose({ py: -.05, pyw: -.70, cp: .03, cy: .08, lx: .20, ly: 1.44, lz: .46, lr: -1.0, rx: -.24, ry: 1.04, rz: -.14, re: .6, hp: .02, hy: .56, hr: .06, lfz: .28, rfz: -.24, gl: .05, gr: .4 }, STAND),
  // Perky: open hands, waiting for a sleeve
  perky: pose({ py: -.10, pyw: -.34, cp: .14, lx: .20, ly: 1.36, lz: .48, rx: -.20, ry: 1.24, rz: .38, le: .1, re: .1, lr: -.5, rr: -.5, hp: -.06, hy: .30, lfx: .19, rfx: -.20, lfz: .24, rfz: -.22, rfp: .2, rfy: .105, gl: .22, gr: .22 }, STAND),
  // Alvir: a straight back, one open hand in front, one fist at the hip
  alvir: pose({ py: -.09, pp: 0, pyw: -.62, cp: .02, cy: .10, lx: .10, ly: 1.36, lz: .54, lr: .5, rx: -.20, ry: 1.04, rz: .06, re: .5, rr: -1.2, hp: .02, hy: .52, lfx: .14, rfx: -.17, lfz: .32, rfz: -.28, gl: .0, gr: 1 }, STAND),
  // Maho: loose, a little sideways, both hands low and ready for a ball or a mouse
  maho: pose({ py: -.065, pp: -.01, pyw: -.52, cp: .10, cr: .03, lx: .22, ly: 1.26, lz: .42, rx: -.20, ry: 1.18, rz: .24, le: .1, re: .2, hp: -.02, hy: .42, hr: .04, lfz: .28, rfz: -.25, rfp: .3, gl: .35, gr: .45 }, STAND),
  // Dado: a mountain that leans forward
  dado: pose({ py: -.16, pyw: -.22, cp: .34, lx: .40, ly: 1.12, lz: .40, rx: -.38, ry: 1.06, rz: .34, le: .5, re: .5, hp: -.26, hy: .20, lr: -.2, rr: -.2, lfx: .25, rfx: -.27, lfz: .20, rfz: -.22, rfp: .1, rfy: .095, gl: .45, gr: .45 }, STAND),
};
const CROUCH = { py: -.44, pz: -.08, pp: .20, cp: .40, hp: -.44, ly: 1.02, lz: .38, lx: .12, ry: .98, rz: .26, rx: -.08, lfz: .24, rfz: -.26, rfy: .14, rfp: .55 };
const GUARD = { py: -.13, pz: -.05, pp: -.04, pyw: -.35, cp: .20, cy: 0, lx: .075, ly: 1.56, lz: .27, rx: -.065, ry: 1.52, rz: .25, le: -.25, re: -.25, hp: .16, hy: .30, lr: 1.0, rr: 1.0, gl: 1, gr: 1 };

// ---- recorded human movement (tools/build_moves.py). The hand-made poses above and below still say what a fighter
// stands like and where a blow has to land; how a body gets there and back comes from real people.
const REC = {};
export function setMoves(j) { const ix = j.keys.map((k) => L[k]); for (const [n, m] of Object.entries(j.moves)) { const b = atob(m.d), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); REC[n] = { n: m.n, fps: m.fps, hit: m.hit, d: new Int16Array(u.buffer), w: ix.length, ix, s: 1 / j.scale }; } }
/** write moment f (in recorded frames, may be a fraction) of a recording into p */
function rec(p, name, f, loop) {
  const m = REC[name]; if (!m) return false; f = loop ? ((f % m.n) + m.n) % m.n : clamp(f, 0, m.n - 1.001); const a = Math.floor(f), b = loop ? (a + 1) % m.n : Math.min(m.n - 1, a + 1), k = f - a;
  for (let i = 0; i < m.w; i++) { const x = m.d[a * m.w + i], y = m.d[b * m.w + i]; p[m.ix[i]] = (x + (y - x) * k) * m.s; } return m;
}
const RT = new Float32Array(POSE_N), RH = new Float32Array(POSE_N);
/** add the small living movement of a recording: weight shifts, breathing, bounce */
/** a whole recorded scene (track 1): t in 60ths, sp speed, k how much of it */
export function scene(p, name, t, sp = 1, k = 1, from = 0) { const m = REC[name]; if (!m) return; RT.set(p); const n = m.n - 1 - from, u = t * sp * m.fps / 60, f = from + (Math.floor(u / n) & 1 ? n - u % n : u % n); rec(RT, name, f); RT[L.gl] = RT[L.gr] = .35; if (k >= 1) p.set(RT); else for (let i = 0; i < POSE_N; i++) p[i] += (RT[i] - p[i]) * k; }
function alive(p, name, f, k = 1) { RT.fill(0); if (rec(RT, name, f, true)) for (let i = 0; i < POSE_N; i++) p[i] += RT[i] * k * (i >= L.lfx && i <= L.rfz ? .55 : 1); }
/** which recording each blow uses, and how much earlier than the hit it starts to move (recorded frames) */
const TAKES = {
  jab: ['jab', 13], cross: ['cross', 14], hook: ['hook', 15], launcher: ['uppercut', 17], kick: ['round', 24], throwboard: ['throw', 26], throwOver: ['throw', 26],
  kick_shades: ['snap', 22], kick_maestro: ['snap', 24], kick_puffer: ['front', 20], kick_baron: ['front', 20], kick_zip: ['round', 25], kick_kremsnita: ['side', 18],
  hook_puffer: ['haymaker', 15], hook_baron: ['straight', 19], hook_dado: ['haymaker', 15], kick_dado: ['front', 20], boats: ['frisbee', 15], hook_kremsnita: ['haymaker', 15], hook_maestro: ['hook', 15],
  kick_heki: ['snap', 22], kick_hrc: ['front', 20], kick_kud: ['round', 24], kick_zula: ['side', 18], hook_heki: ['straight', 19], hook_hrc: ['haymaker', 15], hook_kud: ['hook', 15], hook_zula: ['hook', 15], kick_perky: ['front', 20], kick_alvir: ['side', 18], hook_perky: ['haymaker', 15], hook_alvir: ['straight', 19], kick_maho: ['side', 18], hook_maho: ['hook', 15], topdeck: ['throw', 26], paperwork: ['frisbee', 15], bowl: ['frisbee', 15], cards: ['throw', 26],
};
const LIMBS = { jab: L.lx, cross: L.rx, hook: L.rx, launcher: L.rx, kick: L.rfx, throwboard: L.rx, throwOver: L.rx, boats: L.rx, bowl: L.rx, cards: L.rx, paperwork: L.rx, topdeck: L.rx };
/** a blow from a recording, timed so that it lands exactly when and where the fight says it does */
function strike(p, base, c, t, a, X) {
  const T = TAKES[a + '_' + c.id] || TAKES[a], m = T && REC[T[0]]; if (!m) return false; const { su, ac, rc } = c.m, hit = m.hit, lead = Math.min(T[1], hit);
  let f; if (t < su) { const k = t / su; f = hit - lead * (1 - k ** 1.35); } else if (t < su + ac) f = hit + (t - su) / ac * 3; else f = hit + 3 + (t - su - ac) * Math.min(1.25, (m.n - hit - 3) / (rc * .8));
  rec(RH, T[0], f); RH[L.puff] = RH[L.spin] = RH[L.tip] = RH[L.by] = RH[L.bz] = RH[L.roll] = 0; RH[L.gl] = base[L.gl] > .2 ? 1 : base[L.gl]; RH[L.gr] = a.startsWith('throw') ? (t < su ? 1 : -.05) : 1;
  // hands and feet meet the spot the fight asks for
  const near = t < su ? ease((t / su - .35) / .65) : 1 - ease((t - su - ac) / (rc * .4)), q = LIMBS[a]; rec(RT, T[0], hit); for (let i = 0; i < 3; i++) RH[q + i] += (X[q + i] - RT[q + i]) * near * (i === 1 ? .8 : .9);
  if (T[0] === 'spin' && t < su) RH[L.rfz] *= .55 + .45 * (t / su);
  const into = ease(t / Math.min(6, su * .5)), back = 1 - ease((t - su - ac - rc * .30) / (rc * .70)), w = Math.min(into, back); mix(p, base, RH, w); for (const k of ['pyw', 'cy', 'hy']) if (Math.abs(RH[L[k]] - base[L[k]]) > 3) p[L[k]] = base[L[k]];
  return true;
}

// [wind-up, strike, follow-through]
const HITS = {
  // Perky: a helpful finger, a rubber band, and a long step in to take the lapel
  shirt: [{ rx: -.24, ry: 1.10, rz: .16, gr: .6, lx: .27, ly: 1.02, lz: .02, le: .9, gl: .6, cp: -.06, hp: .02, hy: 0, cy: -.35, py: -.04, lfz: .22, rfz: -.22 }, { rx: -.03, ry: 1.28, rz: .66, re: .2, rr: .2, gr: .34, lx: .27, ly: 1.00, lz: -.02, le: .9, gl: .6, cp: .20, hp: .16, hr: .16, hy: .10, cy: .06, py: -.08, pz: .12, pyw: 0, lfz: .36, rfz: -.28, rfp: .6, rfy: .14 }],
  sleeve: [{ py: -.24, cp: .34, pyw: -.3, cy: 0, hy: .2, hp: -.16, lx: .24, ly: 1.20, lz: .30, rx: -.24, ry: 1.16, rz: .22, gl: 0, gr: 0, lfz: .20, rfz: -.40, rfp: .7, rfy: .16 }, { py: -.18, pz: .22, cp: .36, pyw: 0, cy: 0, hy: 0, hp: -.22, lx: .15, ly: 1.36, lz: .78, rx: -.13, ry: 1.42, rz: .78, le: .3, re: .3, gl: .7, gr: .7, lfz: .46, rfz: -.34, rfp: .9, rfy: .18 }],
  // Alvir: a form that is thrown with conviction, the edge of the hand, and a sign to somebody up there
  paperwork: [{ rx: .22, ry: 1.38, rz: .16, re: .8, gr: .6, cy: -.8, lx: .22, ly: 1.18, lz: .22, gl: 0, hy: .7 }, { rx: -.16, ry: 1.40, rz: .74, rr: .4, gr: .05, cy: .5, cp: .12, pz: .10, lx: .24, ly: 1.04, lz: .04, gl: 1, hy: -.2 }],
  chop: [{ rx: -.22, ry: 1.96, rz: -.06, re: .4, gr: 0, lx: .04, ly: 1.20, lz: .60, lr: .8, gl: 0, cy: -.55, cp: -.14, py: -.02, pz: -.06, hy: .55, hp: -.12, lfz: .30, rfz: -.32 }, { rx: -.02, ry: .92, rz: .66, re: .1, rr: .2, gr: 0, lx: .24, ly: 1.04, lz: .02, le: .7, lr: -1.2, gl: 1, cy: .45, cp: .56, py: -.26, pz: .14, pyw: .05, hp: -.42, hy: -.4, lfz: .42, rfz: -.34, rfp: .8, rfy: .16 }, { rx: .02, ry: .70, rz: .62, re: .1, rr: .2, gr: 0, lx: .24, ly: 1.02, lz: .0, le: .7, lr: -1.2, gl: 1, cy: .50, cp: .66, py: -.31, pz: .14, pyw: .05, hp: -.46, hy: -.4, lfz: .42, rfz: -.34, rfp: .8, rfy: .16 }],
  viljamovka: [{ rx: -.22, ry: 1.16, rz: .30, re: .5, gr: .9, lx: .22, ly: 1.20, lz: .34, gl: .1, cp: .20, py: -.16, pyw: -.2, cy: -.2, hy: .15, hp: -.04, lfz: .22, rfz: -.36, rfp: .6, rfy: .15 }, { rx: -.10, ry: 1.40, rz: .50, re: .3, gr: .9, lx: .20, ly: 1.46, lz: .64, gl: .1, cp: .24, hp: -.06, py: -.12, pz: .18, pyw: 0, cy: 0, hy: 0, lfz: .44, rfz: -.32, rfp: .8, rfy: .17 }],
  // Maho: the card is drawn, looked at, and slammed on the table
  topdeck: [{ rx: -.26, ry: 1.72, rz: .12, re: .8, rr: -.3, gr: .5, lx: .20, ly: 1.24, lz: .46, lr: -1.2, gl: .15, cy: -.35, cp: -.06, hp: -.12, hy: .1, pyw: -.2, py: -.04 }, { rx: -.12, ry: 1.34, rz: .76, rr: .3, gr: .1, cy: .5, cp: .26, pz: .14, lx: .30, ly: 1.06, lz: .02, gl: .6, hy: -.3, lfz: .36, rfp: .7, rfy: .15 }],
  // Heki: a cable cracked like a whip, and both hands forward for the big one
  livewire: [{ rx: -.36, ry: 1.72, rz: -.22, re: .9, gr: 1, cy: -.8, cp: -.10, py: -.06, lx: .16, ly: 1.12, lz: .32, gl: .9, hy: .7 }, { rx: -.02, ry: 1.40, rz: .80, re: .2, gr: 1, cy: .7, pyw: .1, cp: .22, pz: .16, hy: -.5, lx: .30, ly: 1.02, lz: .06, gl: .9, lfz: .36, rfp: .8, rfy: .16 }],
  highvoltage: [{ lx: .16, ly: 1.24, lz: .28, rx: -.16, ry: 1.24, rz: .28, le: .8, re: .8, gl: .3, gr: .3, cp: .24, hp: -.1, py: -.10, pyw: 0, cy: 0, hy: 0 }, { lx: .13, ly: 1.36, lz: .66, rx: -.13, ry: 1.36, rz: .66, lb: -.8, rb: -.8, gl: -.12, gr: -.12, cp: .10, hp: .0, py: -.12, pz: -.04, pyw: 0, cy: 0, hy: 0, lfx: .16, rfx: -.18, lfz: .30, rfz: -.30 }],
  bowl: [{ rx: -.34, ry: .95, rz: -.42, re: 0, gr: .5, cy: -.8, cp: .40, py: -.24, hy: .7, lx: .30, ly: 1.20, lz: .30 }, { rx: -.10, ry: .62, rz: .62, gr: -.05, cy: .5, cp: .66, py: -.34, pz: .12, hp: -.5, hy: -.3, lx: .44, ly: 1.12, lz: -.24, lfz: .44, rfp: .8, rfy: .16, rfz: -.34 }],
  rush: [{ py: -.30, cp: .30, pyw: -.7, cy: -.3, hy: .9, lx: .12, ly: 1.20, lz: .32, rx: -.34, ry: 1.0, rz: -.10, gl: 1, gr: 1, lfz: .10, rfz: -.40 }, { py: -.20, pz: .22, cp: .50, pyw: -.90, cy: -.35, hy: 1.1, hp: -.35, lx: .12, ly: 1.12, lz: .36, le: 1.2, rx: -.30, ry: .98, rz: -.2, gl: 1, gr: 1, lfz: .42, rfz: -.30, rfp: .9, rfy: .18 }],
  cards: [{ rx: .24, ry: 1.40, rz: .16, re: .8, gr: .6, cy: -.9, lx: .30, ly: 1.12, lz: -.1, hy: .7 }, { rx: -.18, ry: 1.40, rz: .74, rr: .4, gr: .1, cy: .5, cp: .10, pz: .10, lx: .38, ly: 1.2, lz: -.2, hy: -.2 }],
  vanish: [{ lx: -.14, ly: 1.46, lz: .26, rx: .14, ry: 1.50, rz: .24, le: 1, re: 1, gl: .2, gr: .2, py: -.18, cp: .30, hp: -.2, pyw: 0, cy: 0, hy: 0 }, { py: .06, cp: -.22, rx: -.02, ry: 1.98, rz: .42, rr: -1.2, gr: -.1, cy: .4, pyw: .3, pz: .16, hp: .22, hy: -.4, lx: .56, ly: 1.44, lz: -.10, gl: -.1, rfp: 1.0, rfy: .20, lfp: .4, lfy: .13 }],
  hat: [{ lx: .10, ly: 1.16, lz: .40, rx: -.10, ry: 1.70, rz: .26, gl: .7, gr: 0, cp: .10, pyw: 0, cy: 0, hy: 0 }, { lx: .10, ly: 1.02, lz: .56, lr: -.8, rx: -.66, ry: 1.66, rz: .16, rr: -1, gl: .7, gr: -.1, cp: .24, hp: .05, py: -.12, pyw: 0, cy: 0, hy: 0, lfx: .20, rfx: -.22 }],
  // Nidjo: a deep breath, then a cloud that is passed on
  puffpass: [{ rx: -.02, ry: 1.60, rz: .21, re: .7, rr: -.5, gr: .55, cp: -.20, hp: -.22, puff: .07, py: .02, lx: .30, ly: 1.05, lz: .06, gl: .2, pyw: -.2, cy: 0, hy: .2 }, { rx: -.16, ry: 1.40, rz: .66, re: .6, rr: -1.1, gr: .15, cp: .24, hp: -.20, pz: .10, lx: .34, ly: 1.0, lz: -.12, gl: .2, pyw: -.1, cy: 0, hy: .1, lfz: .34, rfp: .5, rfy: .14 }],
  growl: [{ rx: -.05, ry: 1.56, rz: .20, re: 1.1, gr: 1, lx: .07, ly: 1.52, lz: .20, le: 1.0, gl: .7, cp: -.18, hp: -.18, py: .01, pyw: 0, cy: 0, hy: 0, puff: .05 }, { rx: -.03, ry: 1.27, rz: .43, re: 1.2, gr: 1, lx: .08, ly: 1.24, lz: .43, le: 1.1, gl: .7, cp: .66, hp: -.30, py: -.20, pz: .06, pyw: 0, cy: 0, hy: 0, lfx: .26, rfx: -.26, lfz: .24, rfz: -.20 }],
  megaGrind: [{ rx: -.05, ry: 1.56, rz: .20, re: 1.1, gr: 1, lx: .60, ly: 1.70, lz: .10, gl: -.1, cp: -.30, hp: -.25, py: .02, pyw: 0, cy: 0, hy: 0, puff: .08 }, { rx: -.03, ry: 1.29, rz: .42, re: 1.2, gr: 1, lx: .60, ly: 1.36, lz: .34, le: .9, gl: .35, lr: -1.2, cp: .62, hp: -.30, py: -.20, pz: .06, pyw: 0, cy: 0, hy: 0, lfx: .28, rfx: -.28, lfz: .28, rfz: -.22 }],
  // Mimi: up the opponent like a rock face, and off again
  climb: [{ py: -.34, cp: .42, hp: -.35, lx: .20, ly: 1.0, lz: .20, rx: -.20, ry: 1.0, rz: .10, gl: .2, gr: .2, pyw: 0, cy: 0, hy: 0 }, { by: .30, lx: .16, ly: 2.00, lz: .42, rx: -.16, ry: 1.62, rz: .52, gl: .7, gr: .7, cp: .05, hp: -.35, rfx: -.10, rfy: .86, rfz: .46, rfp: .3, lfx: .12, lfy: .42, lfz: .20, lfp: .6, pyw: 0, cy: 0, hy: 0 }],
  boats: [{ rx: -.34, ry: 1.10, rz: -.26, re: .2, gr: .5, cy: -.7, cp: .28, py: -.18, hy: .6, lx: .22, ly: 1.36, lz: .46 }, { rx: .10, ry: 1.22, rz: .72, gr: -.05, cy: .7, cp: .30, py: -.16, pz: .14, hy: -.6, lx: .40, ly: 1.12, lz: -.12, rfp: .8, rfy: .16, lfz: .38 }],
  // Dado
  roar: [{ py: -.30, cp: .60, hp: .30, lx: .24, ly: .90, lz: .30, rx: -.24, ry: .90, rz: .30, gl: 1, gr: 1, pyw: 0, cy: 0, hy: 0 }, { py: -.10, cp: -.32, hp: -.10, lx: .80, ly: 1.42, lz: -.04, rx: -.80, ry: 1.42, rz: -.04, le: .6, re: .6, gl: .25, gr: .25, lr: -1, rr: -1, pyw: 0, cy: 0, hy: 0, lfx: .30, rfx: -.30, puff: .10 }],
  train: [{ py: -.26, cp: .30, pyw: -.7, cy: -.3, hy: .9, lx: .10, ly: 1.20, lz: .30, rx: -.34, ry: 1.0, rz: -.10, gl: 1, gr: 1, lfz: .10, rfz: -.40 }, { py: -.20, pz: .22, cp: .55, pyw: -.95, cy: -.35, hy: 1.2, hp: -.35, lx: .10, ly: 1.12, lz: .34, le: 1.2, rx: -.30, ry: .96, rz: -.14, gl: 1, gr: 1, lfz: .46, rfz: -.42, rfp: .9, rfy: .18 }],
  jab: [{ lx: .16, ly: 1.42, lz: .26, cy: .22, pz: -.05, cp: .08 }, { lx: .01, ly: 1.49, lz: .80, cy: -.50, pyw: -.62, pz: .13, lr: 1.6, cp: .20, cr: .08, hy: 1.0, hp: -.14, lfz: .38, rx: -.03, ry: 1.44, rz: .19, rfp: .55, rfy: .14 }, { lx: .02, ly: 1.48, lz: .76, cy: -.42, pz: .12, lr: 1.6, cp: .18, hy: .9, lfz: .38, rfp: .5, rfy: .13 }],
  cross: [{ rx: -.16, ry: 1.40, rz: .06, cy: -.42, pyw: -.75, pz: -.04, cp: .12, hy: 1.0 }, { rx: .03, ry: 1.51, rz: .84, cy: .62, pyw: .30, pz: .19, rr: 1.6, cp: .26, cr: -.08, hy: -.80, hp: -.18, lx: .09, ly: 1.44, lz: .20, lfz: .36, lfw: .3, rfp: .95, rfy: .18, rfw: .1, rfz: -.24 }, { rx: .06, ry: 1.46, rz: .78, cy: .74, pyw: .34, pz: .20, rr: 1.6, cp: .30, hy: -.86, lx: .1, ly: 1.42, lz: .2, lfz: .36, rfp: .95, rfy: .18, rfw: .1 }],
  hook: [{ rx: -.46, ry: 1.16, rz: -.10, cy: -.85, pyw: -.85, py: -.20, pz: -.06, cp: .22, cr: -.15, hy: 1.35, gr: 1, lx: .12, ly: 1.44, lz: .34 }, { rx: .10, ry: 1.40, rz: .66, re: 1.0, cy: .85, pyw: .45, pz: .20, py: -.10, cp: .20, cr: .14, hy: -1.0, lx: .20, ly: 1.36, lz: .10, rr: 1.2, lfz: .36, rfp: 1.0, rfy: .19, rfw: .25 }, { rx: .44, ry: 1.36, rz: .34, re: 1.0, cy: 1.15, pyw: .75, pz: .18, py: -.12, cp: .26, cr: .20, hy: -1.2, lx: .30, ly: 1.24, lz: -.05, rr: 1.2, lfz: .36, rfp: 1.0, rfy: .19, rfw: .4 }],
  kick: [{ rfx: -.30, rfy: .72, rfz: .02, rfp: .9, rfw: -.7, py: -.05, pp: .02, pyw: -.35, pr: .12, cy: .3, cp: .12, lfw: .5, lx: .12, ly: 1.44, lz: .36, rx: -.10, ry: 1.40, rz: .24 }, { rfx: .02, rfy: 1.34, rfz: .92, rfp: .65, rfw: .6, pp: -.22, pr: -.46, pyw: .95, px: .05, pz: .06, py: .03, cp: .18, cr: .30, cy: -.40, hy: -.5, hr: .2, hp: -.05, lx: .16, ly: 1.42, lz: .30, rx: -.50, ry: 1.02, rz: -.22, gr: .4, lfw: 1.5, lfp: .30, lfy: .12, lfz: .16 }, { rfx: .42, rfy: 1.18, rfz: .74, rfp: .6, rfw: .9, pp: -.18, pr: -.40, pyw: 1.25, px: .05, pz: .06, py: .02, cp: .18, cr: .26, cy: -.35, hy: -.75, lx: .18, ly: 1.4, lz: .28, rx: -.52, ry: 1.0, rz: -.2, gr: .4, lfw: 1.7, lfp: .3, lfy: .12, lfz: .16 }],
  // each fighter kicks and finishes in their own way
  kick_maestro: [{ rfx: -.08, rfy: .40, rfz: -.34, rfp: 1.0, py: -.10, cp: .25, lx: .40, ly: 1.4, lz: .1, rx: -.45, ry: 1.3, rz: -.05, gl: 0, gr: 0 }, { rfx: -.02, rfy: 1.46, rfz: .84, rfp: -.5, rfw: 0, pp: -.50, pz: .02, py: .02, pyw: -.1, cy: 0, cp: .12, hp: .25, hy: .1, lx: .62, ly: 1.62, lz: .05, rx: -.62, ry: 1.62, rz: .0, lr: -1.2, rr: -1.2, gl: -.1, gr: -.1, lfw: .3, lfp: .25, lfy: .11, lfz: .02 }],
  kick_puffer: [{ rfx: -.06, rfy: .74, rfz: .22, rfp: -.1, py: -.05, pp: -.16, cp: .32, lx: .32, ly: 1.4, lz: .3, rx: -.32, ry: 1.4, rz: .25 }, { rfx: .0, rfy: 1.06, rfz: .94, rfp: -.85, rfw: 0, pp: -.42, pz: .10, py: -.02, pyw: 0, cy: 0, cp: .30, hp: .1, hy: 0, lx: .58, ly: 1.36, lz: -.02, rx: -.58, ry: 1.36, rz: -.06, gl: 0, gr: 0, lfw: .3, lfz: .05 }],
  kick_baron: [{ rfx: -.05, rfy: .80, rfz: .20, rfp: -.2, py: -.02, pp: -.05, cp: .05, lx: .22, ly: 1.12, lz: .28, rx: -.24, ry: 1.05, rz: .1 }, { rfx: .0, rfy: 1.12, rfz: .94, rfp: -.9, rfw: 0, pp: -.30, pz: .06, py: .0, pyw: -.1, cy: 0, cp: .16, hp: .12, hy: .1, lx: .30, ly: 1.02, lz: .12, rx: -.32, ry: 1.0, rz: -.10, lfw: .3, lfz: .05 }],
  kick_zip: [{ rfx: .10, rfy: .62, rfz: -.28, rfp: .8, py: -.12, cp: .42, pyw: -.3, cy: .5, lx: .12, ly: 1.4, lz: .2, rx: -.1, ry: 1.38, rz: .15, hy: .4 }, { rfx: .0, rfy: 1.30, rfz: .92, rfp: -.9, rfw: 0, pp: -.62, pr: .1, pz: -.02, py: .02, pyw: 0, cy: 0, cp: .35, hp: .25, hy: 0, lx: .20, ly: 1.36, lz: .26, rx: -.42, ry: 1.12, rz: -.25, lfw: .8, lfp: .3, lfy: .12, lfz: .02 }],
  hook_maestro: [{ rx: .22, ry: 1.36, rz: .18, re: .8, cy: .5, py: -.12, cp: .2, lx: .1, ly: 1.4, lz: .3 }, { rx: -.12, ry: 1.46, rz: .78, re: .4, rr: -.4, cy: .15, pyw: .1, pz: .16, cp: .1, hy: -.2, lx: .46, ly: 1.30, lz: -.22, lfz: .34, rfp: .8, rfy: .16, gl: 0 }, { rx: -.40, ry: 1.42, rz: .62, re: .4, rr: -.6, cy: -.25, pyw: 0, pz: .16, cp: .08, hy: .2, lx: .5, ly: 1.3, lz: -.2, lfz: .34, rfp: .8, rfy: .16, gl: 0 }],
  hook_puffer: [{ lx: .34, ly: 1.80, lz: -.10, rx: -.34, ry: 1.84, rz: -.12, cp: -.30, py: -.06, hp: .2, pyw: 0, cy: 0, hy: 0 }, { lx: .10, ly: 1.24, lz: .70, rx: -.10, ry: 1.22, rz: .70, cp: .55, pz: .20, py: -.18, hp: -.35, pyw: 0, cy: 0, hy: 0, lfz: .36, rfp: .9, rfy: .17 }, { lx: .10, ly: .98, lz: .62, rx: -.10, ry: .96, rz: .62, cp: .72, pz: .20, py: -.24, hp: -.45, pyw: 0, cy: 0, hy: 0, lfz: .36, rfp: .9, rfy: .17 }],
  hook_baron: [{ rx: -.30, ry: 1.40, rz: -.12, rr: -1, re: .8, cy: -.6, cp: 0, gr: 0, lx: .2, ly: 1.1, lz: .3 }, { rx: .08, ry: 1.40, rz: .76, rr: -.6, cy: .7, pyw: .2, pz: .14, cp: .14, hy: -.7, gr: -.05, lx: .26, ly: 1.06, lz: .05, lfz: .32, rfp: .6, rfy: .14 }, { rx: .40, ry: 1.34, rz: .52, rr: -.6, cy: 1.05, pyw: .35, pz: .14, cp: .14, hy: -.9, gr: -.05, lx: .28, ly: 1.04, lz: 0, lfz: .32, rfp: .6, rfy: .14 }],
  hook_kremsnita: [{ rx: -.42, ry: 1.56, rz: -.24, re: 1, cy: -.9, cp: -.05, py: -.14, lx: .1, ly: 1.4, lz: .4, hy: .9 }, { rx: .06, ry: 1.40, rz: .72, re: 1.0, rr: .8, cy: .9, pyw: .4, pz: .20, py: -.14, cp: .34, hy: -.9, lx: .34, ly: 1.2, lz: -.1, lfz: .38, rfp: 1, rfy: .19 }, { rx: .36, ry: .92, rz: .40, re: .8, rr: .8, cy: 1.2, pyw: .6, pz: .20, py: -.24, cp: .56, hy: -1, lx: .4, ly: 1.2, lz: -.2, lfz: .38, rfp: 1, rfy: .19 }],
  sweep: [{ ...CROUCH, cy: -.5, py: -.42, rfz: -.3 }, { py: -.47, pp: .1, pyw: .75, cp: .25, cy: .3, hy: -.9, hp: -.15, rfx: .10, rfy: .11, rfz: 1.02, rfp: -.3, rfw: .3, lfx: .10, lfz: -.05, lx: .42, ly: .55, lz: -.25, rx: -.38, ry: .98, rz: .2 }, { py: -.47, pyw: 1.5, cp: .25, hy: -1, rfx: .55, rfy: .12, rfz: .80, lx: .42, ly: .5, lz: -.3, rx: -.3, ry: 1, rz: .3, lfx: .10, lfz: -.05 }],
  launcher: [{ py: -.42, pz: -.02, pp: .1, cp: .50, rx: -.20, ry: .62, rz: .10, cy: -.6, pyw: -.7, hp: -.42, hy: .9, lx: .12, ly: 1.2, lz: .36 }, { py: .05, cp: -.30, cr: -.12, rx: .02, ry: 1.96, rz: .44, rr: -1.2, cy: .55, pyw: .35, pz: .18, hp: .28, hy: -.6, lx: .30, ly: 1.02, lz: -.05, rfp: 1.1, rfy: .22, rfz: -.14, lfp: .5, lfy: .15, lfz: .26 }, { py: .03, cp: -.36, cr: -.14, rx: .10, ry: 2.04, rz: .20, rr: -1.2, cy: .7, pyw: .45, pz: .18, hp: .32, hy: -.7, lx: .34, ly: 1.0, lz: -.1, rfp: 1.0, rfy: .20, rfz: -.14, lfp: .4, lfy: .13, lfz: .26 }],
  lowpoke: [{ ...CROUCH, lz: .2 }, { ...CROUCH, py: -.44, lx: .04, ly: .46, lz: .80, lr: 1.5, cp: .62, cy: -.4, pz: .08, hp: -.65 }],
  airpunch: [{ lx: .12, ly: 1.85, lz: .02, rx: -.12, ry: 1.85, rz: .02, cp: -.2, lfy: .45, lfz: -.1, rfy: .40, rfz: -.2 }, { lx: .05, ly: 1.02, lz: .62, rx: -.05, ry: 1.02, rz: .62, cp: .75, pp: .2, hp: -.4, lfy: .42, lfz: -.25, rfy: .35, rfz: -.3, lfp: .6, rfp: .6 }],
  airkick: [{ rfy: .62, rfz: .1, lfy: .55, lfz: .05, pp: -.1 }, { rfx: 0, rfy: .42, rfz: .82, rfp: -.5, rfw: 0, lfy: .58, lfz: -.05, lfp: .5, pp: -.35, cp: .25, lx: .4, ly: 1.45, lz: -.05, rx: -.42, ry: 1.35, rz: -.1 }],
  grab: [{ lx: .42, ly: 1.34, lz: .06, rx: -.42, ry: 1.34, rz: .06, cp: -.08, pz: -.06, gl: -.1, gr: -.1, py: -.12 }, { lx: .15, ly: 1.40, lz: .72, rx: -.15, ry: 1.40, rz: .72, le: .5, re: .5, cp: .40, pz: .22, hp: -.24, pyw: 0, cy: 0, hy: 0, gl: .55, gr: .55, lfz: .40, rfp: .8, rfy: .16 }],
  // Vujca: the board leaves the hand like a very large frisbee; the wave is asked to come
  throwboard: [{ rx: .28, ry: 1.36, rz: .14, cy: -.9, re: .8, lx: .3, ly: 1.1, lz: -.1 }, { gr: .2, rx: -.22, ry: 1.45, rz: .70, rr: .4, cy: .45, cp: .12, pz: .12, lx: .38, ly: 1.2, lz: -.2, hy: -.1 }],
  bigwave: [{ lx: .36, ly: .84, lz: .26, rx: -.36, ry: .84, rz: .26, lr: -1.2, rr: -1.2, gl: .1, gr: .1, cp: .42, py: -.22, hp: -.2, pyw: 0, cy: 0, hy: 0 }, { sl: 1, sr: 1, rx: -.42, ry: 1.78, rz: .34, lx: .42, ly: 1.78, lz: .34, lr: -.8, rr: -.8, cp: -.16, hp: .12, pz: .08, py: -.04, pyw: 0, cy: 0, hy: 0, lfz: .28, rfz: -.24 }],
  selfie: [{ lx: .30, ly: 1.20, lz: .1, rx: -.2, ry: 1.2, rz: .15 }, { gl: .6, gr: 0, lx: .46, ly: 1.70, lz: .46, lr: -.5, rx: -.36, ry: 1.60, rz: .18, rr: -1.5, re: .8, cy: -.15, hy: .3, hr: .28, hp: .08, cp: -.12, pyw: -.2 }],
  puff: [{ puff: -.10, cp: .35, lx: .12, ly: 1.2, lz: .25, rx: -.12, ry: 1.2, rz: .25, py: -.18 }, { gl: -.1, gr: -.1, puff: .62, cp: -.28, hp: .2, pz: .22, lx: .66, ly: 1.42, lz: .05, rx: -.66, ry: 1.42, rz: .02, lr: -1, rr: -1, pyw: 0, cy: 0, hy: 0, lfx: .2, rfx: -.2 }],
  stare: [{ lx: -.10, ly: 1.20, lz: .25, rx: .10, ry: 1.27, rz: .27, le: .5, re: .5 }, { gl: .5, gr: .5, lx: -.15, ly: 1.27, lz: .24, rx: .15, ry: 1.33, rz: .25, le: 1.0, re: 1.0, cp: -.07, hp: .14, py: -.01, pyw: -.1, cy: 0, hy: .1, lr: .3, rr: .3 }],
  throwOver: [{ rx: -.30, ry: 1.80, rz: -.16, re: .8, cy: -.7, cp: -.15, lx: .1, ly: 1.5, lz: .5, rr: -1 }, { gr: .1, rx: .02, ry: 1.40, rz: .74, cy: .75, cp: .32, pz: .14, hy: -.5, lx: .32, ly: 1.05, lz: -.1, rfp: .6, rfy: .14 }],
};

const WINS = {
shades: (p, t) => { const b = Math.max(0, sin(t * .42)); set(p, HITS.megaGrind[1]); p[L.lx] = .44; p[L.ly] = 1.86 + .05 * b; p[L.lz] = .12; p[L.cp] = .16 + .34 * b; p[L.hp] = -.1 + .5 * b; p[L.ry] = 1.50 - .20 * b; p[L.rz] = .24 + .14 * b; p[L.py] = -.06 - .08 * b; },
  // Vujca: one arm around the board, the other hand says it all
  maestro: (p, t) => { const w = sin(t * .30), b = ease((t - 6) / 12); Object.assign2(p, { pyw: 0, cy: -.10, hy: -.10 + .06 * w, hr: .10 * sin(t * .07), hp: .04, cp: -.08, cr: .05, px: .02, lx: .50, ly: 1.20, lz: .10, le: .2, gl: .35, rx: -.44, ry: 1.10 + .56 * b, rz: .24, re: .3, rr: -.9 + .45 * w * b, sr: b, lfx: .13, rfx: -.14, lfz: .04, rfz: -.02 }); },
  puffer: (p, t) => { const h = Math.max(0, sin(t * .16)); Object.assign2(p, { by: h * .14, lx: .46, ly: 1.70, lz: .46, lr: -.5, rx: -.36, ry: 1.62, rz: .2, rr: -1.5, re: .8, hr: .22 * sin(t * .08), cp: -.1, pyw: -.1, hy: .2, puff: .12 * h, lfp: .5 * h, rfp: .5 * h }); },
  zip: (p, t) => { belly(p, t, 1); const h = Math.max(0, sin(t * .1)); p[L.py] -= .02 * h; p[L.hr] += .12 * sin(t * .1); },
  baron: (p, t) => { const n = ease((t - 50) / 10) * (t < 90 ? 1 : 0) * sin((t - 50) * .3); Object.assign2(p, { pyw: 0, cy: 0, hy: .05, lx: -.15, ly: 1.27, lz: .24, rx: .15, ry: 1.33, rz: .25, le: 1.0, re: 1.0, lr: .3, rr: .3, gl: .8, gr: .5, cp: -.05, hp: .06 + .16 * Math.max(0, n), py: -.01, lfz: .02, rfz: -.02 }); },
  // Heki holds up a bulb and waits. It lights up. Of course it does
  heki: (p, t) => { const a = ease((t - 4) / 12), g = ease((t - 32) / 8), w = sin(t * .12); Object.assign2(p, { pyw: 0, cy: -.06, hy: -.30 + .30 * g, hr: .06 * g, hp: .20 - .14 * g, cp: -.08 - .05 * g, py: -.01, rx: -.34, ry: 1.10 + .68 * a, rz: .26, re: .3, rr: -.7, gr: .42, lx: .26, ly: .98 + .008 * w, lz: .02, le: .9, gl: .8, lfx: .13, rfx: -.13, lfz: .02, rfz: -.02 }); },
  // Hrc: one satisfied pat on the belly, then a big wave
  hrc: (p, t) => { const k = ease((t - 60) / 16); belly(p, t, 1 - .5 * k); p[L.rx] += (-.44 - p[L.rx]) * k; p[L.ry] += (1.86 - p[L.ry]) * k; p[L.rz] += (.14 - p[L.rz]) * k; p[L.rx] += .10 * sin(t * .24) * k; p[L.gr] = .05; p[L.rr] = -1; p[L.py] -= .02 * Math.max(0, sin(t * .12)); },
  // Kud: the ball spins on one finger, the other hand keeps it going
  kud: (p, t) => { fingertip(p, t, ease(t / 14), 1); },
  // Zula: a deep bow with one arm out
  zula: (p, t) => { const b = ease((t - 14) / 22) - ease((t - 74) / 20); Object.assign2(p, { pyw: 0, cy: 0, hy: 0, pp: .42 * b, cp: .50 * b, pz: -.10 * b, hp: .1 * b, lx: .66, ly: 1.50 - .40 * b, lz: .20 - .30 * b, lr: -1.2, gl: -.1, rx: .02 - .10 * (1 - b), ry: 1.20 - .16 * b, rz: .24 + .02 * b, re: .8, gr: .2, lfz: .10, rfz: -.10 }); },
  // Perky bows, because that is how it is done, and then finishes the set
  perky: (p, t) => { const b = ease((t - 12) / 16) - ease((t - 46) / 16); bow(p, 1, b); const c2 = ease((t - 62) / 12); if (c2 > 0) curl(p, t - 74, c2); },
  // Alvir adds it all up, looks at the sum, looks at you, and slowly shakes the head
  alvir: (p, t) => { sums(p, t, 1); const l = ease((t - 58) / 12), w = sin((t - 66) * .20) * ease((t - 66) / 8) * (t < 128 ? 1 : 1 - ease((t - 128) / 8)), up = ease((t - 136) / 14); p[L.hp] += (.0 - p[L.hp]) * l; p[L.hy] += .34 * w; const q = { rx: -.34, ry: 1.34, rz: .40, re: .4, rr: -.4, gr: .4 }; for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * l; p[L.ry] += .30 * up; p[L.rz] -= .16 * up; p[L.gr] -= .4 * up; p[L.rx] += .03 * w; },
  // Maho wins on two screens at once: taps, a fist in the air, a very long yawn, and back to the game
  maho: (p, t) => { tablet(p, t, 1); const u = t < 62 ? 0 : (t - 62) % 230, fist = t < 62 ? 0 : ease(u / 7) * (1 - ease((u - 40) / 12)), y = t < 62 ? 0 : ease((u - 90) / 18) * (1 - ease((u - 150) / 18)); if (fist > 0) { set2(p, fist, { rx: -.34, ry: 1.92 + .04 * sin(t * .5), rz: .12, re: .4, rr: -.4, gr: 1, cp: -.12, hp: -.16, hy: .1, py: -.01 + .02 * Math.abs(sin(t * .25)) }); } if (y > 0) yawn(p, t, y); },
  // front, then the back with the bird on it
  kremsnita: (p, t) => { const a = sin(t * .16) * .03, back = ease((t - 58) / 16) * (1 - ease((t - 190) / 18)), k = ease(t / 14); const q = { pyw: 0, cy: .10 * sin(t * .05), hy: .25 * sin(t * .05) + .5 * back, hp: -.06, cp: -.10 + a - .06 * back, cr: .05 * sin(t * .05), py: -.03, lx: .47, ly: 1.74 + a, lz: .06 - .12 * back, rx: -.47, ry: 1.74 - a, rz: .06 - .12 * back, le: 2.4, re: 2.4, lr: -.7, rr: -.7, gl: 1, gr: 1, lfx: .17, rfx: -.17, lfz: .04, rfz: -.04, lfp: 0, rfp: 0, spin: -PI * .86 * back }; for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; },
  dado: (p, t) => { scene(p, 'bear', t, .8); p[L.gl] = p[L.gr] = .3; p[L.cp] += .08; },
};
Object.assign2 = (p, o) => { for (const k in o) p[L[k]] = o[k]; };
const set = Object.assign2;

const set2 = (p, k, q) => { for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; };
/** both hands on a small screen, and nobody home */
function tablet(p, t, k) { const w = sin(t * .34), tap = Math.max(0, sin(t * .24)) ** 6; set2(p, k, { pyw: 0, cy: .04, cr: 0, hy: -.04 + .05 * sin(t * .05), hp: .30, hr: .04 * sin(t * .07), cp: .08, pp: 0, px: 0, py: -.02, lx: .11, ly: 1.22, lz: .36, rx: -.10, ry: 1.22 + .035 * tap, rz: .36 + .02 * tap, le: .45, re: .45, lr: .2, rr: .2, gl: .55, gr: .5 - .2 * tap, lfx: .13, rfx: -.14, lfz: .05, rfz: -.03, mt: 1 }); p[L.ly] += .004 * w * k; }
/** it was a short night */
function yawn(p, t, k) { set2(p, k, { rx: -.03, ry: 1.52, rz: .20, re: 1.0, rr: -.3, gr: .1, lx: .52, ly: 1.62 + .03 * sin(t * .16), lz: -.04, le: .7, lr: -1, gl: .9, cp: -.18, hp: -.24, hy: .06, hr: .08, cy: .12, puff: .06, mt: 0 }); }
/** feet together, hands down the thighs, and a deep bow. b: how deep */
function bow(p, k, b) { const q = { pyw: 0, cy: 0, cr: 0, hy: 0, hr: 0, pr: 0, px: 0, py: -.01, pp: .30 * b, pz: -.10 * b, cp: -.03 + .52 * b, hp: .02 + .16 * b, lx: .21, ly: .82 - .02 * b, lz: .04 + .15 * b, rx: -.21, ry: .82 - .02 * b, rz: .04 + .15 * b, le: .1, re: .1, lr: .1, rr: .1, gl: .15, gr: .15, lfx: .10, rfx: -.10, lfz: 0, rfz: 0, lfy: .085, rfy: .085, lfp: 0, rfp: 0, lfw: .25, rfw: -.25 }; for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; }
/** a dumbbell in the right hand, up and down, and a loving look at the arm that does it. One goes up every 48 frames */
const curlAt = (t) => t < 0 ? 0 : .5 - .5 * cos(t / 48 * PI * 2);
function curl(p, t, k) { const u = curlAt(t), q = { pyw: 0, cy: .10, cr: .05 - .05 * u, hy: -.52, hp: .18 - .10 * u, hr: -.08, cp: -.04 - .05 * u, py: -.02, px: 0, rx: -.34, ry: .90 + .52 * u, rz: .10 + .30 * sin(u * PI * .62), re: .05, rr: 1.2, rb: 0, gr: 1, lx: .27, ly: 1.00, lz: -.02, le: .9, lr: .3, gl: .7, puff: .03 * u, mt: 1 }; for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; }
/** both ends of the belt, one short sharp pull */
function beltPull(p, t, k) { if (k <= 0) return; const u = (t % 34) / 34, d = u < .55 ? 0 : out((u - .55) / .12) * (1 - ease((u - .85) / .15)), q = { lx: .07 + .22 * d, rx: -.07 - .22 * d, ly: 1.03 + .03 * d, ry: 1.03 + .03 * d, lz: .27, rz: .27, le: .7, re: .7, lr: .3, rr: .3, gl: .95, gr: .95, cp: .10 - .12 * d, hp: .26 - .20 * d }; for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; }
/** typing on a pocket calculator */
function sums(p, t, k) { const tap = Math.max(0, sin(t * .9)), q = { pyw: -.10, cy: 0, hy: .06, cp: .06, py: -.02, lx: .11, ly: 1.20, lz: .34, le: .4, lr: -.7, gl: .45, rx: .03 + .02 * sin(t * .37), ry: 1.31 - .035 * tap, rz: .37 + .01 * sin(t * .5), re: .6, rr: .5, gr: .55, hp: .30, lfx: .13, rfx: -.13, lfz: .06, rfz: -.06 }; for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; }

/** One palm goes round slowly on a very satisfied belly, the other holds it from below. Every third round ends in two soft pats, and the belly answers. */
function belly(p, t, k) {
  const N = 96, u = t / N, n = Math.floor(u), q0 = u - n, pats = n % 3 === 2, a = (pats ? Math.min(1, q0 / .62) : q0) * PI * 2 - PI / 2, pt = pats ? clamp((q0 - .66) / .30) : 0, off = pats && q0 > .66 ? Math.abs(sin(pt * PI * 2)) : 0, wob = pats && q0 > .80 ? Math.exp(-(q0 - .80) * 26) * cos((q0 - .80) * 95) : 0, c = cos(a), s = sin(a), br = sin(t * .045);
  const q = { pyw: -.10 + .03 * c, cy: .05 * c, cr: -.02 * c, pr: .02 * c, px: .012 * c, hy: .12, cp: -.10 - .02 * br, pp: -.06, hp: .20 + .04 * br, hr: .06 * sin(t * .03), pz: .05, py: -.03, lx: .05, ly: 1.135 + .004 * br, lz: .26, rx: -.012 + .062 * c, ry: 1.262 + .042 * s, rz: .27 + .05 * off, le: .30, re: .45, lr: .5, rr: .5, gl: .02, gr: -.04 - .1 * off, lq: 1, rq: 1 - .28 * off, lb: 0, rb: 0, puff: .035 + .012 * br + .010 * s - .035 * wob };
  for (const i in q) p[L[i]] += (q[i] - p[L[i]]) * k;
}
/** running with limp wrists, elbows in, high heels and no shame at all */
function tippy(p, ph, k) {
  const s1 = sin(ph), c1 = cos(ph), flop = sin(ph - .9), q = { pyw: .16 * s1, cy: -.22 * s1, hy: 0, hp: -.16, cp: .10, cr: .13 * s1, pr: -.10 * s1, hr: -.12 * s1, py: -.01 + .05 * Math.abs(c1), px: .03 * s1, lx: .40 + .03 * s1, ly: 1.40 + .06 * c1, lz: .20 - .04 * s1, rx: -.40 + .03 * s1, ry: 1.40 - .06 * c1, rz: .20 + .04 * s1, le: -.35, re: -.35, lr: 1.25, rr: 1.25, lb: .85 + .55 * flop, rb: .85 - .55 * flop, lq: 0, rq: 0, gl: .06, gr: .06, lfx: .07 + .07 * Math.max(0, -s1), rfx: -.07 - .07 * Math.max(0, s1), lfz: .20 * s1, rfz: -.20 * s1, lfy: .13 + .34 * Math.max(0, c1), rfy: .13 + .34 * Math.max(0, -c1), lfp: .55 + .5 * Math.max(0, c1), rfp: .55 + .5 * Math.max(0, -c1), lfw: .25, rfw: -.25 };
  for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k;
}
/** a basketball that turns on a raised finger */
function fingertip(p, t, k, side = 0) { const s = sin(t * .10), slap = Math.max(0, sin(t * .21)) ** 6, q = { pyw: .10 * s, cy: -.12, cr: -.03, cp: -.06, hy: -.10, hp: .04, hr: -.06, py: -.03 + .010 * sin(t * .2), px: .02 * s, rx: -.20 + .012 * s, ry: 1.30 + .008 * sin(t * .17), rz: .52, re: .25, rr: -.9, gr: .12, lx: .16 - .10 * slap, ly: 1.20 + .36 * slap, lz: .34 + .14 * slap, le: .2, lr: -.3, gl: .05, lfx: .14, rfx: -.14, lfz: .06, rfz: -.06, lfp: .1, rfp: .1, lfw: .25, rfw: -.25 }; if (side) { q.rx = -.47 + .012 * s; q.ry = 1.42; q.rz = .26; q.lx = .12 - .36 * slap; q.ly = 1.10 + .50 * slap; q.lz = .28 + .10 * slap; q.hy = -.28; q.hp = -.02; } for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; }
/** bounce the ball low with one hand (s: 'l' or 'r'), ph in turns, ball on the ground at .5 */
function dribble(p, s, ph, y = .78) { const up = Math.abs(cos(ph * PI)); p[L[s + 'x']] = (s === 'l' ? 1 : -1) * .36; p[L[s + 'y']] = y + .16 * up; p[L[s + 'z']] = .34; p[L[s + 'r']] = 1.35; p[L['g' + s]] = .12; p[L[s + 'b']] = .15 + .35 * (1 - up); }
/** where Kud's ball is, in the fighter's own space: [left, up, forward], or the name of the hand that holds it */
export function ballAt(a, t, m) {
  const v = (q) => Math.abs(cos(q * PI)), low = .13;
  if (a === 'bpass') return t < m.su ? 'both' : null;
  if (a === 'crossover') {
    const c1 = m.su * .45, c2 = m.su, end = m.su + m.ac; if (t < c1) return [-.36, low + (.60) * v(t / c1), .36]; if (t < c2) { const k = (t - c1) / (c2 - c1); return [-.36 + .72 * k, low + .55 * v(k), .42]; }
    if (t < end + 8) { const k = ((t - c2) % 7) / 7; return [.36, low + .60 * v(k), .38]; } return t < end + m.rc - 5 ? 'handL' : null; }
  if (a === 'dunk') { if (t <= m.su) return 'handR'; const u = t - m.su, f = [0, 2.16, .62]; if (u < 4) return [0, 2.16 - u * .08, f[2]]; const w = (u - 4) / 60; return u < 46 ? [.10 + 1.1 * w, Math.max(low, Math.abs(1.84 + 3.4 * w - 9.8 * w * w)), f[2] - .2 * w - .9 * w * w] : null; }
  return null;
}
const TMP = new Float32Array(POSE_N), TMP2 = new Float32Array(POSE_N);

// how early (+) or late (-) each part of the body moves, in frames
const LAG = new Float32Array(POSE_N); for (const [k, v] of Object.entries({ px: 1.4, py: 1.4, pz: 1.4, pp: 1.4, pyw: 1.8, pr: 1.4, lfx: 1.2, lfy: 1.2, lfz: 1.2, lfp: 1.2, lfw: 1.2, cp: .6, cy: .9, cr: .6, hp: -1.6, hy: -1.2, hr: -2 })) LAG[L[k]] = v;
const EA = new Float32Array(POSE_N), LA = new Float32Array(POSE_N);
/** the pose with overlap between body parts */
export function flowPose(p, c) { flow(p, c); deepen(p, c); }
// how low and wide each of them stands
const DEEP = { shades: .85, maestro: 1, puffer: .9, zip: 1.1, baron: .7, kremsnita: 1.25, dado: 1.1, heki: .85, hrc: .95, kud: 1.05, zula: .9, perky: 1.15, alvir: 1.05, maho: .95 };
/** a wide, low fighting stance: planted feet move apart and the hips sink between them */
function deepen(p, c) {
  const st = c.st; let k = st === ST.IDLE || st === ST.LAND ? (c.walk ? .42 : 1) : st === ST.ATTACK || st === ST.BLOCK || st === ST.HIT || st === ST.TECH ? 1 : st === ST.DIZZY ? .4 : st === ST.INTRO ? (c.round > 1 ? 1 : ease((c.t - 92) / 22)) : 0;
  k *= DEEP[c.id] * clamp(1 + (p[L.py] + .16) / .2) * clamp(1 - p[L.by] * 8) * clamp(1 - Math.abs(p[L.puff]) * 2); if (k <= 0) return;
  const low = (y) => 1 - ease((y - .20) / .14), a = low(p[L.lfy]), b = low(p[L.rfy]), room = c.gap ? Math.max(.26, c.gap * .5 - .02) : 1;
  p[L.lfz] *= 1 + .62 * k * a; p[L.rfz] *= 1 + .62 * k * b; if (p[L.lfz] > room && a > .5) p[L.lfz] = room; p[L.lfx] *= 1 + .12 * k * a; p[L.rfx] *= 1 + .12 * k * b; p[L.lfw] += .12 * k * a; p[L.rfw] -= .10 * k * b;
  const d = .125 * k * Math.min(a, b) + .02 * k; p[L.py] -= d; p[L.cp] += .05 * k; p[L.hp] -= .05 * k; for (const [y, z] of [[L.ly, L.lz], [L.ry, L.rz]]) p[y] -= d * .85 * clamp((.66 - p[z]) / .2);
}
function flow(p, c) {
  poseFor(p, c); if (c.st === ST.THROWN || c.st === ST.DOWN || c.st === ST.LOSE) return; const e = c.st === ST.ATTACK ? 1 : c.st === ST.WIN || c.st === ST.INTRO ? 2.2 : .8, t = c.t, k = c.clock;
  c.t = t + 2 * e; c.clock = k + 2; poseFor(EA, c); c.t = Math.max(0, t - 2 * e); c.clock = k - 2; poseFor(LA, c); c.t = t; c.clock = k;
  if (e === 1 && c.m && REC.jab && (TAKES[c.m.anim] || TAKES[c.m.anim + '_' + c.id])) return; // recorded bodies already move in the right order
  for (let i = 0; i < POSE_N; i++) { const g = LAG[i]; if (g > 0) p[i] += (EA[i] - p[i]) * g / 2; else if (g < 0) p[i] += (LA[i] - p[i]) * -g / 2; }
}

/** Fill `p` with the pose for this moment. c = {id, st, t, m (move data), hits, kind, vx, x, y, face, clock, stun, crouch, walk, jug} */
export function poseFor(p, c) {
  const base = STANCE[c.id], T = c.clock, t = c.t;
  p.set(base);
  switch (c.st) {
    case ST.IDLE: case ST.LAND: case ST.TECH: {
      const w = c.walk;
      if (w) { const ph = c.x * c.face / 1000 * (w < 0 ? 5.6 : 5.2); walk(p, ph, w < 0 ? .75 : 1, 0); gait(p, ph, c.id, w < 0 ? .6 : 1); }
      else { idle(p, c.id, T); fidget(p, c.id, T, t); }
      if (c.tired > 0) weary(p, T, c.tired);
      if (c.drunk > 0) tipsy(p, T, c.drunk);
      if (c.st === ST.LAND) { p[L.py] -= .16 * (1 - t / 5); p[L.cp] += .2; }
      if (c.st === ST.TECH) set(p, { lx: .16, ly: 1.4, lz: .62, rx: -.16, ry: 1.4, rz: .62, cp: -.2, pz: -.1, lr: -1.4, rr: -1.4 });
      return;
    }
    case ST.RUN: walk(p, c.x * c.face / 1000 * 4.4, 1.7, 1); gait(p, c.x * c.face / 1000 * 4.4, c.id, .45); p[L.cp] += .30; p[L.py] -= .05; return;
    case ST.DASHF: set(p, { cp: .45, pz: .12, py: -.16, lfz: .45, lfy: .12 + .1 * sin(t / 14 * PI), rfz: -.45, rfp: .8, rfy: .18, hp: -.3 }); return;
    case ST.DASHB: { const h = sin(clamp(t / 16) * PI); set(p, { cp: -.12, pz: -.1, py: -.1 + .06 * h, by: .08 * h, lfz: .32, lfy: .1 + .12 * h, rfz: -.36, rfy: .1 + .05 * h, lfp: -.2 }); return; }
    case ST.CROUCH: mix(p, base, pose(CROUCH, base), ease(t / 5)); p[L.py] += .012 * sin(T * .1); return;
    case ST.SQUAT: set(p, { py: -.28, cp: .3, hp: -.2, lx: .28, ly: 1.0, lz: -.1, rx: -.28, ry: 1.0, rz: -.12 }); return;
    case ST.JUMP: { const k = clamp(t / 40), tuck = sin(k * PI); set(p, { lx: .36, ly: 1.4 + .2 * tuck, lz: .15, rx: -.36, ry: 1.35 + .2 * tuck, rz: .05, lfy: .12 + .38 * tuck, lfz: .12, rfy: .10 + .28 * tuck, rfz: -.16, lfp: .5, rfp: .7, cp: .12 }); if (c.kind) p[L.tip] = c.kind * ease(clamp((t - 4) / 32)) * PI * 2; return; }
    case ST.BLOCK: if (c.crouch) mix(p, base, pose({ ...CROUCH, lx: .07, ly: 1.12, lz: .34, rx: -.07, ry: 1.06, rz: .32, hp: -.1 }, base), 1); else set(p, GUARD); { const k = Math.min(1, (t + 1) / 2) * Math.exp(-t * .20); p[L.pz] -= .11 * k; p[L.cp] -= .16 * k; p[L.py] -= .03 * k; p[L.hp] += .1 * k; p[L.lz] -= .05 * k; p[L.rz] -= .05 * k; p[L.ly] += .02 * k; } return;
    case ST.HIT: { // a sharp snap, then a slow recovery; where it lands decides how the body folds
      const h = c.hit || { y: 1.4, w: 0 }, side = c.kind2 ? 1 : -1, big = .8 + .35 * h.w, snapK = Math.min(1, (t + 1) / 2.2), k = snapK * Math.exp(-Math.max(0, t - 2) * (h.w > 1 ? .075 : .11)), w = sin(t * .75) * Math.exp(-t * .16) * .14; if (c.crouch) p.set(pose(CROUCH, base));
      if (h.y > 1.28) { // to the head
        p[L.hp] -= .75 * k * big; p[L.hy] += (.7 * side - .3) * k; p[L.hr] += (.35 * side) * k + w; p[L.cp] -= .50 * k * big; p[L.cy] += .55 * side * k; p[L.cr] += .12 * side * k; p[L.pz] -= .15 * k * big; p[L.pp] -= .12 * k; p[L.lx] += .22 * k; p[L.ly] -= .16 * k; p[L.lz] += .02 * k; p[L.rx] -= .30 * k; p[L.ry] -= .20 * k; p[L.rz] += .05 * k; p[L.gl] -= .6 * k; p[L.gr] -= .6 * k;
      } else if (h.y > .6) { // to the belly: fold over it
        p[L.cp] += .72 * k * big; p[L.hp] += .25 * k - .3 * k * k; p[L.pz] -= .24 * k * big; p[L.py] -= .07 * k; p[L.pp] += .22 * k; p[L.cr] += w; p[L.lx] += (.10 - p[L.lx]) * k * .8; p[L.ly] += (1.02 - p[L.ly]) * k * .8; p[L.lz] += (.30 - p[L.lz]) * k * .6; p[L.rx] += (-.08 - p[L.rx]) * k * .8; p[L.ry] += (.98 - p[L.ry]) * k * .8; p[L.rz] += (.28 - p[L.rz]) * k * .6;
      } else { // to the legs: a knee gives way
        p[L.py] -= .16 * k; p[L.pr] += .20 * k; p[L.cp] += .30 * k; p[L.cr] -= .25 * k; p[L.hp] += .2 * k; p[L.lfz] -= .20 * k; p[L.lfy] += .12 * k * sin(Math.min(1, t / 9) * PI); p[L.lx] += .26 * k; p[L.ly] -= .22 * k; p[L.rx] -= .28 * k; p[L.gl] -= .5 * k; p[L.gr] -= .5 * k;
      }
      { const st = sin(clamp((t - 2) / 10) * PI); p[L.rfz] -= .13 * ease((t - 2) / 9) * (1 - ease((t - 14) / 8)); p[L.rfy] += .06 * st; if (h.w > 0) { p[L.lfz] -= .10 * ease((t - 7) / 8) * (1 - ease((t - 16) / 8)); p[L.lfy] += .05 * sin(clamp((t - 7) / 8) * PI); } } return; }
    case ST.AIRHIT: { const v = clamp(-c.vy / 130 * .5 + .5), a = c.jug >= 9 ? 1 : 0;
      set(p, { tip: -.75 - v * .85, cp: -.25 + .3 * v, hp: -.4, lx: .52, ly: 1.75 - .2 * v, lz: .28 + .2 * sin(T * .5), rx: -.52, ry: 1.70, rz: .25 - .2 * sin(T * .5), lfy: .30, lfz: .42, rfy: .40, rfz: .28, lfp: .4, rfp: .4, pyw: 0, cy: .2 * sin(T * .4), hy: 0, by: -.10 - .55 * v * clamp(1 - c.y / 900) }); if (a) p[L.spin] = 0; return; }
    case ST.DOWN: lying(p, t); return;
    case ST.GETUP: { lying(TMP, 60); const mid = pose({ py: -.55, pz: -.10, cp: .5, pp: -.1, lx: .3, ly: .55, lz: -.05, rx: -.34, ry: .5, rz: -.15, lfz: .32, rfz: .05, hp: -.1 }, base); if (t < 10) { mix(p, TMP, mid, ease(t / 10)); } else { TMP2.set(base); mix(p, mid, TMP2, ease((t - 10) / 8)); } return; }
    case ST.DIZZY: { const a = T * .13; set(p, { cp: .22 + .1 * sin(a), cr: .16 * cos(a), hp: .2 + .22 * sin(a + 1), hr: .28 * cos(a + 1), hy: 0, lx: .27, ly: .86, lz: .16 + .08 * sin(a), rx: -.27, ry: .86, rz: .16 - .08 * sin(a), px: .06 * cos(a), py: -.08, lr: 0, rr: 0 }); return; }
    case ST.THROWING: throwing(p, base, c, t); return;
    case ST.THROWN: thrown(p, c, t); return;
    case ST.WIN: WINS[c.id](p, t); return;
    case ST.LOSE: if (c.kind) { set(p, { cp: .32, hp: .42, hy: .1 * sin(t * .05), pyw: 0, cy: 0, lx: .24, ly: .84, lz: .10, rx: -.24, ry: .84, rz: .10, lr: 0, rr: 0, py: -.03, rfz: .05 + .12 * Math.max(0, sin(t * .12)), rfy: .085 + .05 * Math.max(0, sin(t * .12)), lfz: 0 }); }
      else { const a = t * .1; seat(p, -.80); set(p, { cp: .30 + .07 * sin(a), cr: .08 * cos(a), hp: .1 + .15 * sin(a + 1), hr: .2 * cos(a + 1), lx: .30, ly: .30, lz: -.12, rx: -.30, ry: .30, rz: -.12, lfy: .10, rfy: .10, lfz: .78, rfz: .72, lfx: .2, rfx: -.2, lfp: -.4, rfp: -.4 }); }
      return;
    case ST.INTRO: intro(p, base, c, t); return;
    case ST.ATTACK: attack(p, base, c, t); return;
  }
}

function idle(p, id, T) {
  const f = { zip: .23, puffer: .17, shades: .075, maestro: .085, baron: .06, kremsnita: .11, dado: .10, heki: .10, hrc: .07, kud: .20, zula: .09, perky: .11, alvir: .08, maho: .085 }[id], a = T * f, s = sin(a), hop = { zip: .026, puffer: .024, kremsnita: .016, shades: .012, maestro: .012, baron: .006, dado: .03, heki: .010, hrc: .010, kud: .024, zula: .012, perky: .014, alvir: .008, maho: .013 }[id], sway = sin(a * .5);
  p[L.py] += s * hop - hop * .4; p[L.px] += sway * hop * .9; p[L.pr] += sway * hop * 1.2; p[L.pyw] += sway * .05; p[L.cy] -= sway * .06; p[L.hy] += sway * .02;
  p[L.cp] += sin(a - .7) * (.016 + hop * .7); p[L.cr] -= sway * .02; p[L.hp] -= sin(a - 1.2) * .022; p[L.ly] += sin(a - .8) * hop * 1.3 + sin(T * .05) * .008; p[L.ry] += sin(a - 1.1) * hop * 1.3; p[L.lz] += sin(a * .5 + 1) * hop * 1.4; p[L.rz] += sin(a * .5 + 2.2) * hop * 1.2;
  { const q = { zip: ['boxA', 1, 1], puffer: ['boxB', .8, .8], shades: ['boxC', .6, .9], maestro: ['boxC', .5, .6], baron: ['calm', .5, .9], kremsnita: ['boxC', .8, 1], dado: ['boxC', .5, .7], heki: ['calm', .7, .9], hrc: ['calm', .6, 1], kud: ['boxA', .9, .9], zula: ['boxC', .5, .7], perky: ['boxC', .7, .9], alvir: ['calm', .6, .8], maho: ['boxC', .6, .8] }[id]; alive(p, q[0], T * .5 * q[1], q[2] * .55); }
  const lh = Math.max(0, s), rh = Math.max(0, -s); p[L.rfy] += lh * hop * .9; p[L.rfp] += lh * hop * 6;
  if (id === 'zip') { p[L.lfy] += lh * .030; p[L.lfp] += .15 + lh * .2; p[L.pz] += .035 * sway; p[L.lfz] += .03 * sway; p[L.rfz] += .03 * sway; const j = ease(clamp(sin(T * .0125) * 4 - 1.6)); if (j > 0) belly(p, T, j); }
  if (id === 'maestro') { p[L.lx] += .09 * sin(T * .055); p[L.ly] += .06 * sin(T * .11); p[L.lr] += .4 * sin(T * .055); p[L.hr] += .05 * sin(T * .055); }
  if (id === 'shades') { p[L.px] += .02 * sin(T * .045); p[L.hr] += .06 * sin(T * .045); p[L.lx] += .02 * sin(T * .09); const j = ease(clamp(sin(T * .017) * 5 - 3.8)); p[L.rx] += (-.09 - p[L.rx]) * j; p[L.ry] += (1.71 - p[L.ry]) * j; p[L.rz] += (.20 - p[L.rz]) * j; p[L.gr] -= .5 * j; }
  if (id === 'kremsnita') { p[L.lz] += .05 * sin(T * .07); p[L.rz] -= .05 * sin(T * .07); p[L.gl] += .25 * sin(T * .14); p[L.gr] += .25 * sin(T * .14 + 1.5); }
  if (id === 'dado') { p[L.cp] += .05 * s; p[L.ly] += .03 * s; p[L.ry] += .03 * s; p[L.puff] += .03 * (1 + s); p[L.hr] += .05 * sin(T * .05); }
  if (id === 'hrc') { p[L.px] += .018 * sin(T * .035); const j = ease(clamp(sin(T * .013 + 1) * 5 - 3.8)); if (j > 0) belly(p, T, j * .9); }
  if (id === 'kud') { p[L.lfy] += lh * .024; p[L.lfp] += .10 + lh * .2; p[L.pz] += .025 * sway; }
  if (id === 'zula') { p[L.lx] += .07 * sin(T * .06); p[L.ly] += .05 * sin(T * .12); p[L.gl] += .3 * Math.max(0, sin(T * .06)); p[L.hr] += .05 * sin(T * .05); }
  if (id === 'perky') { const a2 = T * .075; p[L.lx] += .03 * sin(a2); p[L.rx] += .03 * sin(a2 + .8); p[L.lz] += .06 * sin(a2 * 1.3); p[L.rz] -= .05 * sin(a2 * 1.3); p[L.gl] += .2 * Math.max(0, sin(a2 * 1.3)); p[L.gr] += .2 * Math.max(0, -sin(a2 * 1.3)); p[L.px] += .02 * sin(T * .04); }
  if (id === 'alvir') { const j = ease(clamp(sin(T * .021) * 5 - 3.6)); p[L.lx] += .10 * j * sin(T * .12); p[L.ly] += .10 * j * cos(T * .12); p[L.cy] += .03 * sin(T * .042); }
  if (id === 'maho') { p[L.hr] += .04 * sin(T * .042); p[L.lx] += .03 * sin(T * .05); p[L.gl] += .2 * Math.max(0, sin(T * .085)); const j = ease(clamp(sin(T * .015) * 5 - 3.9)); p[L.hp] += .16 * j; p[L.cp] += .05 * j; } // nods off for a second
  if (id === 'puffer') { p[L.lfy] += rh * .012; p[L.puff] += .02 * s; }
}
/** everybody walks in their own way. lift: how high the feet go, roll and hip: shoulders and hips, bob: up and down, lean: forward, line: feet closer to one line, toe: on tiptoes */
const GAIT = {
  shades: { lift: .8, roll: .05, hip: .03, bob: .010, lean: .05, nod: .09 }, // slouches to a beat only Nidjo hears
  maestro: { lift: 1.05, roll: .09, hip: .05, bob: .012, lean: -.04, swing: .07, line: .03 }, // no hurry, the wave will wait
  puffer: { lift: 1, roll: -.06, hip: .10, bob: .016, lean: .02, side: .030, line: -.035 }, // waddles
  zip: { lift: 1.3, roll: .02, hip: .09, bob: .018, lean: .02, toe: .32, line: .05 }, // on tiptoes, very quickly
  baron: { lift: .7, roll: .02, hip: 0, bob: .004, lean: -.06, swing: .05 }, // inspects the troops
  kremsnita: { lift: 1.5, roll: .06, hip: .03, bob: .012, lean: .02, stomp: .035, line: -.03 }, // the iron half is heavy
  dado: { lift: 1.2, roll: .14, hip: .06, bob: .020, lean: .22, swing: .16, low: .16, line: -.05 }, // knuckles near the floor
  heki: { lift: .95, roll: .04, hip: .09, bob: .006, lean: -.04, line: .085 }, // walks like somebody who knows where the fuse box is
  hrc: { lift: .45, roll: .05, hip: .02, bob: .006, lean: .07, nod: .04, low: .05 }, // lifting feet is for others
  kud: { lift: 1.25, roll: .04, hip: .03, bob: .030, lean: .06, swing: .05, line: -.02 }, // always between two steps
  perky: { lift: .35, roll: .06, hip: .04, bob: .004, lean: .03, low: .02, line: -.03 }, // the feet never leave the mat
  alvir: { lift: .8, roll: .02, hip: .02, bob: .004, lean: -.05, line: .02 }, // walks through a room that is about to be inspected
  maho: { lift: .75, roll: .05, hip: .04, bob: .010, lean: .03, swing: .04, nod: .03 }, // hands almost in the pockets, still thinking about the last game
  zula: { lift: 1.8, roll: .03, hip: .04, bob: .010, lean: .16, swing: .10, crouch: .06, nod: -.05 }, // nobody can see the magician sneaking
};
function gait(p, ph, id, k) {
  const g = GAIT[id], s = sin(ph), c = cos(ph); if (!g) return; const up = Math.max(0, c), dn = Math.max(0, -c), q = (n) => (g[n] || 0) * k;
  p[L.lfy] = .088 + (p[L.lfy] - .088) * (1 + (g.lift - 1) * k); p[L.rfy] = .088 + (p[L.rfy] - .088) * (1 + (g.lift - 1) * k); p[L.lfx] -= q('line'); p[L.rfx] += q('line'); p[L.lfp] += q('toe'); p[L.rfp] += q('toe'); if (g.toe) { p[L.lfy] += .045 * k; p[L.rfy] += .045 * k; p[L.py] += .02 * k; }
  p[L.cr] += q('roll') * c; p[L.pr] -= q('hip') * c; p[L.px] -= q('side') * c; p[L.py] += q('bob') * (Math.abs(c) * 2 - 1) - q('stomp') * Math.pow(Math.abs(s), 6) - q('crouch'); p[L.cp] += q('lean'); p[L.hp] += q('nod') * sin(ph * 2) - q('lean') * .6; p[L.hr] -= q('roll') * c * .6;
  p[L.lz] -= q('swing') * s; p[L.rz] += q('swing') * s; p[L.ly] -= q('low') - q('swing') * .3 * up; p[L.ry] -= q('low') - q('swing') * .3 * dn;
}
/** left alone for a moment, everybody has something to do with their hands. t: how long nothing has happened */
const FIDGET = {
  maestro: (p, k, T) => { const w = sin(T * .45); reach(p, k, { rx: -.26, ry: 1.52, rz: .36, re: .4, rr: -.6 + .5 * w, sr: 1, hp: .04, hy: .10, cp: -.04 }); p[L.hr] += .08 * w * k; }, // hang loose
  heki: (p, k, T) => { reach(p, k, { lx: .06, ly: 1.30, lz: .38, le: .7, lr: .2, gl: .75, rx: -.06, ry: 1.22 + .012 * sin(T * .5), rz: .40, re: .5, gr: .8, hp: .30, hy: .20, cp: .06, mt: 1 }); p[L.hr] += .06 * sin(T * .09) * k; }, // is there voltage on this?
  puffer: (p, k, T) => { const h = .5 + .5 * sin(T * .12); reach(p, k, { lx: .05, ly: 1.43, lz: .27, rx: -.05, ry: 1.41, rz: .26, gl: .5, gr: .5, hp: .16 + .06 * h, cp: .10 }); p[L.lx] += .012 * sin(T * .9) * k; p[L.rx] -= .012 * sin(T * .9) * k; p[L.py] += .008 * sin(T * .6) * k; }, // warms the hands
  baron: (p, k, T) => { reach(p, k, { lx: .03, ly: 1.30, lz: .36, le: .75, lr: .6, gl: .7, rx: -.20, ry: .96, rz: .08, hp: .34, hy: .42, cp: .02 }); p[L.ly] += .012 * Math.max(0, sin(T * .3)) * k; }, // how much longer is this going to take
  kremsnita: (p, k, T) => { const h = Math.max(0, sin(T * .22)); reach(p, k, { rx: -.40, ry: 1.62 + .03 * h, rz: .10, re: .9, rr: -1.2, gr: 1, hy: -.55, hr: .06, hp: .02, cp: -.05, cy: .12, lx: .22, ly: .98, lz: .10, gl: .8 }); p[L.puff] += .02 * h * k; }, // still there, both of them
  kud: (p, k, T) => { const a = T * .30; reach(p, k, { lx: .46, rx: -.46, ly: 1.12 + .10 * sin(a), ry: 1.12 - .10 * sin(a), lz: .30, rz: .30, le: .3, re: .3, gl: 0, gr: 0, cp: .30, hp: -.16, py: p[L.py] - .05 }); p[L.px] += .05 * sin(a * .5) * k; }, // defence, defence
  zula: (p, k, T) => { const a = T * .16; reach(p, k, { lx: .10 * Math.cos(a), ly: 1.24 + .06 * sin(a), lz: .40 + .05 * sin(a), rx: -.10 * Math.cos(a), ry: 1.24 - .06 * sin(a), rz: .40 - .05 * sin(a), gl: .1, gr: .1, hp: .10, hy: .2 }); }, // nothing here, and nothing there
  perky: (p, k, T) => { const h = p[L.lfz], g = p[L.rfz]; if (((T + WHEN.perky) / 330 | 0) & 1) beltPull(p, T, k); else curl(p, (T + WHEN.perky) % 330 - 70, k); p[L.lfz] = h; p[L.rfz] = g; }, // the arms, and next time the belt
  alvir: (p, k, T) => { const h = p[L.lfz], g = p[L.rfz]; sums(p, T, k); p[L.lfz] = h; p[L.rfz] = g; p[L.mt] += (1 - p[L.mt]) * k; }, // that cannot be the sum
  maho: (p, k, T) => { const h = p[L.lfz], g = p[L.rfz], a = p[L.lfx], b = p[L.rfx]; if (((T + WHEN.maho) / 330 | 0) & 1) yawn(p, T, k); else tablet(p, T, k); p[L.lfz] = h; p[L.rfz] = g; p[L.lfx] = a; p[L.rfx] = b; }, // one quick turn, and next time a yawn
  shades: (p, k, T) => { p[L.hp] += .10 * sin(T * .21) * k; p[L.cp] += .04 * sin(T * .21 - .5) * k; },
};
function reach(p, k, q) { for (const n in q) { const i = L[n]; p[i] += (q[n] - p[i]) * k; } }
const WHEN = { maestro: 0, heki: 170, puffer: 70, baron: 140, kremsnita: 30, kud: 100, zula: 50, shades: 0, perky: 120, alvir: 20, maho: 90 };
function fidget(p, id, T, t) { const f = FIDGET[id]; if (!f || !(t > 70)) return; const u = (T + WHEN[id]) % 330, k = ease((u - 60) / 16) * (1 - ease((u - 170) / 18)) * ease((t - 70) / 12); if (k > 0) f(p, k, T); }
/** nearly out of breath: shoulders hang and heave, the guard sinks */
function weary(p, T, k) { const b = sin(T * .17), h = Math.max(0, b); p[L.cp] += (.24 + .08 * b) * k; p[L.hp] += (.06 - .14 * b) * k; p[L.py] -= (.05 + .014 * b) * k; p[L.ly] -= (.19 - .05 * h) * k; p[L.ry] -= (.16 - .05 * h) * k; p[L.lz] -= .05 * k; p[L.hr] += .05 * sin(T * .043) * k; p[L.puff] += .02 * h * k; }
/** after three rounds of viljamovka: the body goes in circles above the feet, and the head goes the other way round */
function tipsy(p, T, k) { const a = T * .075, w = sin(a), v = cos(a * 1.3); p[L.px] += .085 * w * k; p[L.pz] += .05 * v * k; p[L.pr] += .08 * w * k; p[L.cr] += .20 * w * k; p[L.cp] += (.10 + .08 * v) * k; p[L.hr] -= .30 * sin(a + .7) * k; p[L.hp] += .12 * v * k; p[L.hy] += .16 * sin(a * .7) * k; p[L.py] -= .05 * k; p[L.ly] -= (.16 + .06 * v) * k; p[L.ry] -= (.10 - .08 * w) * k; p[L.lx] += .09 * k; p[L.rx] -= .09 * k; p[L.gl] -= .4 * k; p[L.gr] -= .4 * k; p[L.lfx] += .04 * k; p[L.rfx] -= .04 * k; }
function walk(p, ph, amp, run) {
  const s = sin(ph), c = cos(ph), st = (run ? .23 : .20) * amp, up = .08 + run * .17;
  const foot = (z, y, pt, w, sg, z0) => { const sw = Math.max(0, sg * c), q = sg * s; p[L[z]] = z0 + q * st; p[L[y]] = .088 + sw * up * (1 - .3 * q); p[L[pt]] = -q * .32 * amp * (q > 0 ? .8 : 1.5) + sw * .35 * (1 + run); p[L[w]] = w === 'lfw' ? .05 : -.22 * (1 - run); };
  foot('lfz', 'lfy', 'lfp', 'lfw', 1, run ? .02 : .10); foot('rfz', 'rfy', 'rfp', 'rfw', -1, run ? -.02 : -.12);
  p[L.py] += -.01 + (.026 + .03 * run) * amp * (Math.abs(c) - .6); p[L.px] += -.022 * c * amp; p[L.pyw] += -.14 * s * amp; p[L.pr] += -.05 * c * amp; p[L.cy] += .24 * s * amp; p[L.cr] += .04 * c * amp; p[L.hy] -= .09 * s * amp; p[L.cp] += .05 * amp;
  if (run) { p[L.pyw] = -.2 * s; p[L.cy] = .4 * s; p[L.hy] = -.2 * s; p[L.lx] = .20 - .05 * s; p[L.rx] = -.20 - .05 * s; p[L.ly] = 1.20 - .16 * s; p[L.ry] = 1.20 + .16 * s; p[L.lz] = .16 - .36 * s; p[L.rz] = .16 + .36 * s; p[L.lr] = p[L.rr] = .2; p[L.gl] = p[L.gr] = .8; } else { p[L.lz] -= .06 * s * amp; p[L.rz] += .06 * s * amp; p[L.ly] += .015 * c * amp; p[L.ry] -= .015 * c * amp; }
}
function lying(p, t) {
  const b = Math.max(0, sin(clamp(t / 12) * PI)) * .10;
  set(p, { tip: -PI / 2 + .04, by: -.79 + b, bz: -.05, pyw: 0, cy: 0, hy: 0, cp: .05, hp: -.05, pp: 0, py: 0, pz: 0, lx: .58, ly: 1.52, lz: -.06, rx: -.52, ry: 1.72, rz: -.06, lfx: .20, lfy: .10, lfz: .02, rfx: -.17, rfy: .30, rfz: .22 - b, lfp: .5, rfp: .5, lr: -1.2, rr: -1.2 });
}
function seat(p, h) { set(p, { py: h, pz: 0, pp: -.12, cp: .12, pyw: 0, cy: 0, hy: 0, hp: 0, lfx: .14, rfx: -.14, lfy: .085, rfy: .085, lfz: .48, rfz: .48, lfp: 0, rfp: 0, lfw: .1, rfw: -.1 }); }
export const SEAT_H = -.46;
/** at the wheel of something very small. sw: which way it swerves */
function driving(p, t, sw) { const b = sin(t * .9) * .008, w = sw * 3.4; seat(p, -.55 + b); set(p, { pp: -.10, cp: .08, cr: -sw * .8, hr: sw * 1.1, hy: -sw * .5, hp: -.04 + .04 * sin(t * .13), lx: .125 + .02 * w, ly: .83 + .10 * w, lz: .36, rx: -.125 + .02 * w, ry: .83 - .10 * w, rz: .36, le: .5, re: .5, lr: .3, rr: .3, gl: .9, gr: .9, lfx: .12, rfx: -.12, lfy: .20, rfy: .20, lfz: .56, rfz: .56, lfp: -.3, rfp: -.3, spin: sw, tip: 0, by: 0, bz: 0 }); }

function throwing(p, base, c, t) {
  const hit = throwHit[c.kind];
  if (c.kind === 3) { // a skipper at work: pull tight, haul in, make fast, salute, and cast off
    const calm = { pyw: 0, cy: 0, hy: 0, lr: .6, rr: .6, gl: .95, gr: .95, le: .1, re: .1, lfx: .16, rfx: -.16 };
    if (t < 14) set(p, { ...calm, cp: -.06, pz: -.08, py: -.14, hp: .02, lx: .07, ly: 1.24, lz: .52 - .16 * ease(t / 8), rx: -.07, ry: 1.18, rz: .40 - .14 * ease(t / 8), lfz: .34, rfz: -.30 });
    else if (t < 48) { const s = sin((t - 14) * .37), b = cos((t - 14) * .37), k = ease((t - 14) / 5); set(p, { ...calm, py: -.20, pp: -.10 * k, cp: .06 - .10 * Math.abs(b), pz: -.12, cy: .28 * s, pyw: .10 * s, hp: .06, lx: .08, ly: 1.16 + .12 * s, lz: .38 + .26 * s, rx: -.08, ry: 1.16 - .12 * s, rz: .38 - .26 * s, lfz: .40, rfz: -.32, rfp: .3 }); }
    else if (t < 68) { const a = (t - 48) * .62, k = ease((t - 48) / 5); set(p, { ...calm, py: -.14 - .16 * k, pp: .10 * k, cp: .10 + .60 * k, hp: .10, lx: .13 * cos(a), ly: 1.10 - .50 * k + .05 * sin(a * 2), lz: .50 + .13 * sin(a), rx: -.13 * cos(a), ry: 1.10 - .44 * k, rz: .50 - .13 * sin(a), lfz: .26, rfz: -.28 }); }
    else if (t < 82) { const k = ease((t - 68) / 5); salute(p, k); }
    else if (t < 89) set(p, { ...calm, cp: .30, py: -.18, pz: .06, lx: .05, ly: 1.16, lz: .66, rx: -.05, ry: 1.10, rz: .54, lfz: .36, rfz: -.28 });
    else { const k = out((t - 89) / 6); set(p, { ...calm, cp: .30 - .62 * k, pp: -.12 * k, py: -.18, pz: .06 - .16 * k, cy: -.5 * k, hp: .1, lx: .05 + .10 * k, ly: 1.16 + .10 * k, lz: .66 - .42 * k, rx: -.05 - .30 * k, ry: 1.10 + .10 * k, rz: .54 - .70 * k, lfz: .38, rfz: -.34 }); }
    if (t > hit + 8) mix(p, p.slice(), base, ease((t - hit - 8) / 13)); return;
  }
  if (c.kind === 4) { shoulder(p, base, t); return; }
  if (c.kind === 5) { barbell(p, base, c, t); return; }
  if (c.kind === 8) { // both hands on the wheel, more or less, and then the wheel says something
    const hit8 = throwHit[8]; driving(p, t, t < RIDE.brake ? swerve(t + 30) : 0); const br = ease((t - RIDE.brake) / 4) * (1 - ease((t - hit8 - 4) / 3)), poff = ease((t - hit8 - 5) / 3), up8 = ease((t - 116) / 13); set2(p, br, { cp: -.10, lz: .46, rz: .46, hp: .06, le: -.2, re: -.2 }); if (poff > 0) set2(p, poff, { pp: -.20, cp: -.12, hp: -.34 + .06 * sin(t * .3), hr: .18 * sin(t * .22), hy: .12 * sin(t * .17), lx: .50, ly: .92, lz: .12, rx: -.50, ry: .92, rz: .12, lr: -1, rr: -1, gl: 0, gr: 0 }); if (up8 > 0) mix(p, p.slice(), base, up8); return;
  }
  if (c.kind === 7) { // the finger, the grin, the fist, and nobody laughs louder than the one who told it
    const calm = { pyw: 0, hy: 0, lx: .27, ly: 1.00, lz: -.02, le: .9, gl: .6 }, point = pose({ ...calm, rx: -.02, ry: 1.25 + .025 * sin(t * .8), rz: .60, re: .2, rr: .2, gr: .34, cy: .04, cp: .18, hp: .16, hr: .16, py: -.08, pz: .10, lfz: .30, rfz: -.26 }, base);
    const load = pose({ ...calm, rx: -.20, ry: .88, rz: .10, re: .3, rr: .6, gr: 1, cy: -.55, cp: .30, hp: -.02, py: -.24, pz: 0, lfz: .30, rfz: -.26, lx: .20, ly: 1.26, lz: .34, gl: 1 }, base), blow = pose({ ...calm, rx: -.03, ry: 1.72, rz: .70, re: .3, rr: 1.4, gr: 1, cy: .30, cp: -.06, hp: -.20, py: .0, pz: .32, lx: .26, ly: 1.10, lz: .06, gl: 1, lfz: .48, rfz: -.12, rfp: .9, rfy: .18 }, base);
    if (t < 16) mix(p, base, point, ease(t / 4)); else if (t < 28) mix(p, point, load, ease((t - 16) / 9)); else if (t < 40) mix(p, load, blow, snap((t - 28) / 6)); else { const ha = Math.abs(sin((t - 40) * .33)), laugh = pose({ ...calm, rx: -.06, ry: 1.36, rz: .66, rr: .2, gr: .34, lx: .08, ly: 1.12, lz: .24, le: .7, gl: .2, cy: .20, cp: .16 + .16 * ha, hp: -.26 + .12 * ha, py: -.06 - .03 * ha, lfz: .22, rfz: -.22 }, base); mix(p, blow, laugh, ease((t - 40) / 7)); }
    if (t > 54) mix(p, p.slice(), base, ease((t - 54) / 8)); return;
  }
  if (c.kind === 6) { // pour, pour, pour, and then one finger is enough
    const calm = { pyw: 0, cy: 0, hy: 0, py: -.03, lfx: .15, rfx: -.15, lfz: .20, rfz: -.18 }, u = (t - 8) % 26, pour = t < 86 ? ease(u / 6) * (1 - ease((u - 10) / 6)) : 0, cheer = t < 86 ? ease((u - 12) / 6) : 0;
    const serve = pose({ ...calm, rx: -.06, ry: 1.30 + .12 * pour + .24 * cheer, rz: .36 - .06 * cheer, re: .7, rr: .2, gr: .9, lx: .22, ly: 1.20 + .10 * cheer, lz: .50, le: .4, gl: .3, cp: .08 - .10 * cheer, hp: .10 - .16 * cheer, hr: .06 * sin(t * .24) }, base), poke = pose({ ...calm, rx: -.24, ry: 1.02, rz: .06, gr: .9, lx: .04, ly: 1.56, lz: .78, le: .2, lr: .1, gl: .34, cy: -.30, cp: .10, hp: .02, pz: .06, lfz: .28, rfz: -.24 }, base), wait = pose({ ...calm, rx: -.24, ry: 1.02, rz: .06, gr: .9, lx: .12, ly: 1.44, lz: .36, le: .6, gl: .34, cp: -.04, hp: .06, hy: .1 }, base), proud = pose({ ...calm, rx: -.10, ry: 1.42, rz: .34, re: .8, gr: .9, lx: .10, ly: 1.12, lz: .24, le: .7, gl: .8, cp: -.08, hp: -.05, hr: .10 }, base), hit6 = throwHit[6];
    if (t < 84) mix(p, base, serve, ease(t / 8)); else if (t < hit6 - 3) mix(p, serve, wait, ease((t - 84) / 7)); else if (t < hit6 + 6) mix(p, wait, poke, snap((t - hit6 + 4) / 4)); else mix(p, poke, proud, ease((t - hit6 - 6) / 7)); if (t > hit6 + 18) mix(p, p.slice(), base, ease((t - hit6 - 18) / 10)); return;
  }
  if (c.kind === 0) { // bear hug, wiggle, toss
    const lift = ease(t / 12) * (t < hit - 6 ? 1 : 1 - snap((t - hit + 6) / 6)), w = sin(t * .8) * .05 * lift, after = ease((t - hit) / 12);
    set(p, { pyw: 0, cy: w * 2, hy: 0, cp: .12 - .35 * lift + .5 * (t > hit - 4 ? 1 - after : 0), hp: .1, lx: .15 + w, ly: 1.22 + .22 * lift, lz: .56, rx: -.15 + w, ry: 1.22 + .22 * lift, rz: .56, le: .5, re: .5, py: -.08, lfz: .15, rfz: -.15 });
    if (t > hit - 4 && t < hit + 8) set(p, { lz: .72, rz: .72, ly: 1.35, ry: 1.35, pz: .1 });
    if (t > hit + 6) mix(p, p.slice(), base, ease((t - hit - 6) / 8));
    return;
  }
  // please, take a seat
  if (t < 12) set(p, { lx: .14, ly: 1.42, lz: .60, rx: -.14, ry: 1.42, rz: .60, cp: .2, pyw: 0, cy: 0, hy: 0 });
  else if (t < 24) set(p, { lx: .14, ly: 1.18, lz: .62, rx: -.14, ry: 1.18, rz: .62, cp: .5, pz: .06, py: -.14, hp: -.3, pyw: 0, cy: 0, hy: 0 });
  else if (t < hit) set(p, { lx: -.15, ly: 1.27, lz: .24, rx: .15, ry: 1.33, rz: .25, le: 1.0, re: 1.0, lr: .3, rr: .3, gl: .8, gr: .5, cp: -.06, hp: c.kind === 2 ? -.5 * ease((t - 34) / 10) + .5 * ease((t - 62) / 14) : .1, pyw: 0, cy: 0, hy: .1 });
  else set(p, { rx: -.32, ry: 1.25, rz: .5, rr: -1.4, lx: -.10, ly: 1.15, lz: .22, cp: .1, pyw: 0, cy: 0, hy: 0 });
}
/** the band comes home with somebody in it: turn, load on the back, and over */
function shoulder(p, base, t) {
  const q = TOSS[4], hit = throwHit[4], calm = { pyw: 0, cy: 0, hy: 0, gl: .95, gr: .95 }, y = snap((t - 3) / 7);
  const haul = pose({ ...calm, cp: .10 - .30 * y, pz: .06 - .20 * y, py: -.16, hp: .02, lx: .14, ly: 1.24 - .06 * y, lz: .62 - .34 * y, rx: -.14, ry: 1.28 - .04 * y, rz: .62 - .34 * y, le: .4, re: .4, lfz: .36, rfz: -.30, rfp: .3 }, base);
  const grip = pose({ ...calm, cp: .22, pz: .12, py: -.14, hp: -.08, lx: .17, ly: 1.34, lz: .62, rx: -.12, ry: 1.42, rz: .60, le: .5, re: .5, lfz: .32, rfz: -.26 }, base), load = pose({ ...calm, py: -.36, pp: .16, cp: .34, pz: -.06, hp: -.06, lx: .02, ly: 1.42, lz: .30, le: .6, rx: -.13, ry: 1.52, rz: .20, re: .9, rr: .4, lfx: .19, rfx: -.19, lfz: .06, rfz: .02, lfp: 0, rfp: 0 }, base);
  const pull = pose({ ...calm, py: -.12, pp: .42, cp: .72, pz: -.16, hp: .06, cy: .20, lx: .08, ly: 1.06, lz: .62, rx: -.06, ry: 1.12, rz: .64, lfx: .22, rfx: -.22, lfz: .10, rfz: .02 }, base), low = pose({ ...calm, py: -.34, pp: .40, cp: .74, pz: -.12, hp: -.02, lx: .10, ly: .62, lz: .72, rx: -.06, ry: .66, rz: .74, lfx: .24, rfx: -.24, lfz: .24, rfz: -.16, rfp: .5, rfy: .13 }, base);
  if (t < q.turn) { mix(p, base, haul, ease(t / 3)); if (t > q.turn - 9) mix(p, p.slice(), grip, ease((t - q.turn + 9) / 8)); }
  else if (t < q.up) mix(p, grip, load, ease((t - q.turn) / (q.up - q.turn - 1)));
  else if (t < hit) { const u = (t - q.up) / (hit - q.up); if (u < .5) mix(p, load, pull, ease(u / .5)); else mix(p, pull, low, ease((u - .5) / .5)); }
  else mix(p, low, base, ease((t - hit - 6) / 16));
}
/** somebody is the bar. Perky faces the audience for this, like everybody who lifts */
function barbell(p, base, c, t) {
  const q = LIFT, hit = throwHit[5], calm = { pyw: 0, cy: 0, hy: 0, gl: .95, gr: .95 }, h = (liftY(t) - q.low) / q.more, front = ease((t - 6) / 9) * (1 - ease((t - q.drop + 5) / 7)), last = t >= q.last && t < q.drop, w = last ? sin(t * 1.9) * .022 * (1 - ease((t - q.last - 14) / 6) * .6) : 0;
  const grip = pose({ ...calm, py: -.34, pp: .16, cp: .40, pz: -.02, hp: -.12, lx: .24, ly: .94, lz: .46, rx: -.24, ry: .94, rz: .46, le: .4, re: .4, lfx: .22, rfx: -.22, lfz: .06, rfz: 0, lfw: .4, rfw: -.4 }, base);
  const low = pose({ ...calm, py: -.34, pp: .30, cp: .70, pz: .02, hp: -.10, lx: .22, ly: .52, lz: .70, rx: -.22, ry: .52, rz: .70, lfx: .22, rfx: -.22, lfz: .34, rfz: -.24, rfp: .5, rfy: .13 }, base);
  if (t < q.up) mix(p, base, grip, ease(t / 7));
  else if (t < q.drop + 4) { const u = Math.max(0, h), k = ease((t - q.up) / 10); set(p, { ...calm, pp: 0, cp: -.04, cr: w * 2, pz: 0, px: w, py: -.22 + .20 * u, hp: .10 + .16 * u, hr: w * 3, lx: .33 + w, ly: 1.66 + .40 * u, lz: .04, rx: -.33 + w, ry: 1.66 + .40 * u, rz: .04, le: .9, re: .9, lb: -1.1, rb: -1.1, lr: 1.2, rr: 1.2, gl: .6, gr: .6, lfx: .25, rfx: -.25, lfz: .02, rfz: -.02, lfy: .085, rfy: .085, lfp: 0, rfp: 0, lfw: .45, rfw: -.45, puff: .06 * u }); if (k < 1) mix(p, grip, p.slice(), k); if (t > q.drop) mix(p, p.slice(), low, ease((t - q.drop) / 4) * .5); }
  else if (t < hit + 6) p.set(low);
  else { const st = pose({}, base); bow(st, 1, ease((t - hit - 14) / 9) * (1 - ease((t - hit - 26) / 7))); mix(p, low, st, ease((t - hit - 6) / 9)); if (t > hit + 28) mix(p, p.slice(), base, ease((t - hit - 28) / 8)); }
  p[L.spin] = -c.face * 1.2 * front;
}
/** two fingers to the peak of the cap */
function salute(p, k) { const q = { pyw: -.10, cy: -.10, cp: -.10, py: -.02, pp: 0, pz: 0, hy: .16, hp: .02, hr: -.03, rx: -.235, ry: 1.645, rz: .125, re: 1.6, rr: 1.5, gr: -.02, rb: 0, lx: .20, ly: .92, lz: .05, le: .25, lr: .3, gl: .8, lfx: .09, rfx: -.09, lfz: .04, rfz: -.04, lfp: 0, rfp: 0, lfw: .2, rfw: -.2 }; for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; }
function thrown(p, c, t) {
  if (c.kind === 3) { // arms to the sides, and no more plans for today
    const w = sin(t * .55), pull = ease((t - 12) / 6) * (1 - ease((t - 46) / 6)), hop = Math.abs(sin((t - 14) * .30)), wr = ease((t - 48) / 6) * (1 - ease((t - 82) / 5)), go = clamp((t - 88) / 12);
    set(p, { pyw: 0, hy: .18 * sin(t * .23) * wr, cy: .16 * w * wr, cr: .10 * sin(t * .41) * wr, pr: .05 * sin(t * .41) * wr, pp: .16 * pull, cp: .04 + .20 * pull - .12 * go, hp: -.18 * pull + .30 * wr * clamp((t - 50) / 6) * (t < 66 ? 1 : .3), px: 0, py: -.03 - .04 * (1 - hop) * pull, pz: 0, by: .11 * hop * pull + .16 * go, lx: .205, ly: .90, lz: .05, rx: -.205, ry: .90, rz: .05, le: -.45, re: -.45, lr: .2, rr: .2, gl: 1, gr: 1, lfx: .07, rfx: -.07, lfy: .09, rfy: .09, lfz: .02 - .10 * pull * hop, rfz: -.02 - .10 * pull * hop, lfp: .5 * hop * pull + .8 * go, rfp: .5 * hop * pull + .8 * go, lfw: .1, rfw: -.1, spin: -go * go * PI * 7 }); return;
  }
  if (c.kind === 4) { // the belly goes first and the rest follows, then once round and flat on the back
    const q = TOSS[4], n = throwHit[4], u = clamp((t - q.up) / (n - q.up)), g = ease(u / .15), y = ease((t - 4) / 5) * (1 - ease((t - 23) / 5)), w = sin((t - 4) * .39) * .3 * (1 - g), land = ease((u - .72) / .28), fl = sin(t * .8);
    set(p, { pyw: 0, cy: -.2 * w, hy: .3 * w, cr: -.22 * w, pr: .08 * w, px: .08 * w, cp: .16 * (1 - g) - .10 * g + .42 * y, hp: -.2 + .25 * land - .30 * y, py: -.05, pp: .10 * (1 - g) + .20 * y, pz: -.12 * y, lx: .30 + .22 * g, ly: 1.30 + .34 * g + .08 * fl * g, lz: .30 - .14 * g + .38 * y, rx: -.30 - .22 * g, ry: 1.30 + .34 * g - .08 * fl * g, rz: .30 - .14 * g + .38 * y, lr: -1, rr: -1, gl: 0, gr: 0, lfx: .16 + .08 * g, rfx: -.16 - .08 * g, lfy: .09 + .14 * g + .08 * fl * g + .10 * y, rfy: .09 + .22 * g - .08 * fl * g + .16 * y, lfz: .10 + .24 * g + .44 * y, rfz: -.08 + .26 * g + .52 * y, lfp: .5 * g - .4 * y, rfp: .5 * g - .4 * y, by: .10 * y - .74 * land, tip: 1.5 * PI * (ease(u) * .6 + u * .4) }); return; }
  if (c.kind === 5) { // stiff as a bar, because what else can you do up there
    const q = LIFT, n = throwHit[5], k = ease((t - q.up + 2) / 11), land = clamp((t - q.drop) / (n - q.drop)), w = sin(t * .9) * (t < q.drop ? 1 : 2.4);
    set(p, { pyw: 0, cy: 0, hy: 0, cr: 0, pr: 0, px: 0, pp: 0, cp: .14 * (1 - k) - .10 * k, hp: -.10 + .30 * k, py: -.03, lx: .30 - .10 * k, ly: 1.25 + .72 * k, lz: .30 - .24 * k, rx: -.30 + .10 * k, ry: 1.25 + .72 * k, rz: .30 - .24 * k, lr: 0, rr: 0, gl: .9, gr: .9, lfx: .10, rfx: -.10, lfy: .09, rfy: .09, lfz: .02 + .03 * w * k, rfz: -.02 - .03 * w * k, lfp: .5 * k, rfp: .5 * k, tip: -PI / 2 * k, by: -.74 * ease((land - .3) / .7) }); return; }
  if (c.kind === 8) { // on the bonnet, facing forwards, with an excellent view
    const n = throwHit[8], k = ease((t - 1) / 7), w = sin(t * .62), w2 = sin(t * .47 + 1), go = ease((t - n + 5) / 5); set(p, { pyw: 0, cy: .10 * w2, hy: .22 * w2, hr: .14 * w, cr: .12 * sin(t * .235 + 7), pr: .05 * sin(t * .235 + 7), pp: -.16 * k + .30 * go, cp: .10 * k, hp: -.12 + .10 * w, py: -.03 - .72 * k + .25 * go, pz: 0, lx: .44, ly: 1.36 - .62 * k + .62 * k + .10 * w - .22 * k, lz: .10, rx: -.44, ry: 1.36 - .10 * w2 - .22 * k, rz: .10, le: .5, re: .5, lr: -1.2, rr: -1.2, gl: 0, gr: 0, lfx: .17, rfx: -.17, lfy: .10 + .10 * k + .07 * w * k, rfy: .10 + .10 * k - .07 * w * k, lfz: .10 + .62 * k, rfz: .10 + .62 * k, lfp: -.5 * k, rfp: -.5 * k, by: .04 * Math.abs(w2) * k, spin: PI * k * c.face }); return; }
  if (c.kind === 7) { // what? where?
    const k = ease((t - 1) / 7), w = sin((t - 8) * .42) * ease((t - 8) / 5); set(p, { pyw: 0, cy: 0, hy: .16 * w, hr: .06 * w, cp: .10 + .16 * k, hp: .10 + .62 * k, py: -.03, pz: -.02, lx: .15, ly: 1.17 + .02 * w, lz: .27, rx: -.15, ry: 1.17 - .02 * w, rz: .27, le: .6, re: .6, lr: .4, rr: .4, gl: .75, gr: .75, lfx: .14, rfx: -.14, lfz: .08, rfz: -.08 }); return; }
  if (c.kind === 6) { // glass up, head back, and every round the park leans a little more
    const u = (t - 8) % 26, n = Math.max(0, (t - 8) / 26 | 0), on = t < 86 ? 1 : 0, up = on * ease((u - 11) / 5) * (1 - ease((u - 22) / 4)), k = ease(t / 8), d = Math.min(1, n / 3 + .1), w = sin(t * .17), w2 = sin(t * .23 + 1);
    set(p, { pyw: 0, cy: .10 * w2 * d, hy: .16 * w * d, hr: .26 * w2 * d, cr: .16 * w * d, pr: .07 * w * d, px: .07 * w * d, cp: .06 - .20 * up + .10 * d, hp: .06 - .46 * up + .14 * d * (1 - up), py: -.03 - .04 * d, pz: -.05 * d * w2, rx: -.10 + .05 * up, ry: 1.20 * k + (1 - k) * 1.1 + .40 * up, rz: .44 - .22 * up, re: .5 + .5 * up, rr: -.1, gr: .8, lx: .30 + .10 * d * w, ly: 1.02 + .10 * d * w2, lz: .10 + .06 * w, lr: -.3 * d, gl: .2, lfx: .15 + .03 * d, rfx: -.15 - .03 * d, lfz: .06, rfz: -.06, puff: .05 * up }); return; }
  if (c.kind === 0) { const w = sin(t * .9), u = ease(t / 12) * .30; set(p, { by: u, pyw: 0, cy: 0, hy: 0, cr: .1 * w, lx: .42, ly: 1.62 + .08 * w, lz: .1, rx: -.42, ry: 1.62 - .08 * w, rz: .1, lr: -1.3, rr: -1.3, lfz: .16 * w, rfz: -.16 * w, lfy: .10, rfy: .10, lfp: .6, rfp: .6, cp: -.12, hp: -.15 }); return; }
  seat(p, SEAT_H * ease((t - 4) / 12)); const w = sin(t * .5);
  set(p, { lx: .22, ly: .86 + (t > 20 && t < 30 ? .05 * w : 0), lz: .30, rx: -.22, ry: .86, rz: .30, hp: .05, hy: .35 * sin(t * .13) });
  if (c.kind === 2 && t > 30) { const h = rocket(t); set(p, { by: h, lx: .40, ly: 1.55 + .05 * w, lz: .05, rx: -.40, ry: 1.55 - .05 * w, rz: .05, lr: -1.3, rr: -1.3, lfz: .5 + .06 * w, rfz: .5 - .06 * w, lfy: .2, rfy: .2 }); }
}
/** how high the rocket bench is, in metres */
export function rocket(t) { const k = clamp((t - 30) / (throwHit[2] - 30)); return 3.1 * sin(Math.pow(k, .8) * PI); }

function intro(p, base, c, t) {
  idle(p, c.id, c.clock);
  if (c.round > 1) return;
  const k = 1 - ease((t - 92) / 22); if (k <= 0) return;
  TMP.set(base);
  if (c.id === 'baron') WINS.baron(TMP, 10); else if (c.id === 'maestro') WINS.maestro(TMP, t * .9); else if (c.id === 'puffer') set(TMP, HITS.selfie[1]); else if (c.id === 'kremsnita') { scene(TMP, 'type', t, 1.6); for (const n of ['ly', 'ry']) TMP[L[n]] = Math.max(TMP[L[n]], 1.17); TMP[L.lr] = TMP[L.rr] = -1.3; } else WINS[c.id](TMP, t);
  mix(p, base, TMP, k);
}

/** the show before a mega, while time stands still: u runs from 0 to 44 */
function flourish(p, base, c, u) {
  if (c.id === 'maestro') { // looks for it, sees it, and calls it
    const see = ease(u / 7) * (1 - ease((u - 15) / 6)), dip = ease((u - 17) / 8) * (1 - ease((u - 27) / 9)), up = ease((u - 27) / 10), q = { rx: -.13 - .10 * dip - .22 * up, ry: 1.64 - .74 * dip + .10 * up, rz: .24 + .06 * dip, re: .9 - .5 * up, rr: -.2 - .8 * dip, rb: .5 * see, gr: .05, sr: up, lx: .28 + .10 * up, ly: 1.02 - .12 * dip + .70 * up, lz: .18 + .10 * dip, lr: -1 * dip - .5 * up, sl: up, gl: .1, cp: .04 + .34 * dip - .16 * up, hp: .06 - .10 * dip + .10 * up, hy: .35 * sin(u * .35) * see, pyw: -.1, cy: 0, py: -.03 - .18 * dip }, k = ease(u / 5); for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; return true; }
  if (c.id === 'perky') { // chalk on the hands. Two claps, that is the rule
    const k = ease(u / 6) * (1 - ease((u - 36) / 8)), d = .5 + .5 * cos(clamp((u - 4) / 27) * PI * 6), rub = ease((u - 24) / 3) * (1 - ease((u - 33) / 3)), q = { lx: .035 + .20 * d * (1 - rub), rx: -.035 - .20 * d * (1 - rub), ly: 1.30 + .05 * sin(u * 1.2) * rub, ry: 1.30 - .05 * sin(u * 1.2) * rub, lz: .42, rz: .42, le: .7, re: .7, lr: 1.5, rr: 1.5, gl: 0, gr: 0, cp: .06, hp: .06, hy: 0, cy: 0, pyw: 0, py: -.04 }; for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; return true; }
  if (c.id === 'alvir') { // from inside the jacket: up with it, let them see the pear, and a kiss for the bottle
    const k = ease(u / 5), up = ease((u - 7) / 8), kiss = ease((u - 26) / 6) * (1 - ease((u - 36) / 5)), q = { rx: -.05 - .20 * up + .20 * kiss, ry: 1.12 + .62 * up - .10 * kiss, rz: .20 + .14 * up - .06 * kiss, re: .7, rr: -.1 * up, gr: .9, lx: .24, ly: 1.02, lz: .02, le: .8, gl: .6, cp: .06 - .14 * up + .06 * kiss, hp: .16 - .32 * up + .16 * kiss, hy: -.14 * up, hr: -.08 * up, cy: 0, pyw: -.05, py: -.02 }; for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; return true; }
  if (c.id === 'maho') { // one for the road, and in
    const k = ease(u / 5), sip = ease((u - 2) / 5) * (1 - ease((u - 17) / 4)), hic = Math.max(0, sin(clamp((u - 18) / 5) * PI)), q = { rx: -.03 - .18 * (1 - sip), ry: 1.16 + .50 * sip, rz: .28 - .09 * sip, re: .5 + .5 * sip, rr: -.3 * sip, gr: .85, lx: .24, ly: 1.06, lz: .14, le: .6, gl: .5, cp: .04 - .22 * sip, hp: .04 - .38 * sip, hy: 0, cy: 0, pyw: 0, py: -.03 }; set2(p, k, q); p[L.by] += .06 * hic; p[L.cp] -= .16 * hic; const j = ease((u - 26) / 12); if (j > 0) { const d = p.slice(); driving(d, 0, 0); mix(p, p.slice(), d, j); p[L.by] += .42 * sin(clamp((u - 26) / 13) * PI); } return true; }
  if (c.id === 'heki') { // up goes the hand, down goes the switch
    const up = ease((u - 4) / 9), down = ease((u - 26) / 5), out2 = ease((u - 33) / 8), q = { rx: -.32 + .12 * out2, ry: 1.12 + .50 * up - .72 * down + .30 * out2, rz: -.12 - .24 * up + .64 * out2, re: .3, gr: .9 - .6 * out2, lx: .20, ly: 1.10 + .10 * out2, lz: .28 + .10 * out2, gl: .5, cp: -.04 + .30 * down - .12 * out2, cy: -.40 * up * (1 - out2), hy: -.35 * up * (1 - down), hp: .04, pyw: -.15 * (1 - out2), py: -.02 - .12 * down }, k = ease(u / 5), left = c.face < 0; for (const n in q) { const o = left && /^[lr][xyze]$|^g[lr]$/.test(n) ? (n[0] === 'g' ? 'g' + (n[1] === 'l' ? 'r' : 'l') : (n[0] === 'l' ? 'r' : 'l') + n[1]) : n, v = left && /^([lr]x|cy|hy|pyw)$/.test(n) ? -q[n] : q[n]; p[L[o]] += (v - p[L[o]]) * k; } return true; } // always the hand that the audience can see
  if (c.id === 'kud') { fingertip(p, u * 1.25, ease(u / 8)); if (u > 36) { const k = ease((u - 36) / 8); for (const [q, v] of [['rx', -.16], ['ry', 1.10], ['rz', .26], ['lx', .10], ['ly', 1.10], ['lz', .30], ['hy', 0], ['hp', 0]]) p[L[q]] += (v - p[L[q]]) * k; } return true; }
  if (c.id === 'puffer') { const k = ease(u / 8) * (1 - ease((u - 36) / 6)), g = Math.max(0, sin((u - 8) * .62)) * (u > 8 && u < 36 ? 1 : 0), q = { rx: -.02, ry: 1.70, rz: .19, re: 1.05, rr: -.3, gr: .8, lx: .10, ly: 1.16, lz: .24, le: .3, gl: .05, lq: 0, cp: -.30, hp: -.44 + .03 * g, hy: 0, pyw: -.05, cy: 0, py: .0, puff: .16 * clamp(u / 36) + .05 * g }; for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; if (u > 36) { const b = ease((u - 36) / 6); p[L.puff] += .20 * b; p[L.cp] += .2 * b; p[L.lx] += .15 * b; p[L.rx] -= .25 * b; p[L.ry] -= .2 * b; } return true; }
  if (c.id === 'kremsnita') { const up = ease((u - 2) / 11), on = ease((u - 24) / 6); const q = { rx: -.10 - .16 * (1 - up), ry: .98 + .80 * up, rz: .12 + .06 * up, re: .9, rr: -.2, gr: .5, lx: .12 + .16 * (1 - up), ly: 1.0 + .74 * up, lz: .10 + .06 * up, le: .9, gl: .5, cp: -.08, hp: -.02 + .22 * up * (1 - ease((u - 14) / 8)), hy: 0, cy: 0, pyw: 0, py: -.03 }; const k = ease(u / 5); for (const n in q) p[L[n]] += (q[n] - p[L[n]]) * k; if (on > 0) salute(p, on); return true; }
  return false;
}
function attack(p, base, c, t) {
  const m = c.m, a = m.anim, su = m.su, ac = m.ac, rc = m.rc, end = su + ac + rc;
  if (m.mega && c.still > 0 && flourish(p, base, c, 44 - c.still)) return;
  if (a === 'tiptoe' || a === 'megaZip') { // slapping while running, or running while slapping
    const k = clamp(t / su), out2 = ease((t - su - ac) / (rc * .7)), w = ease(k) * (1 - out2); tippy(p, t * (a === 'megaZip' ? .62 : .5), w); if (t < su - 1 || t > su + ac) return;
    const n = Math.floor((t - su) / m.gap), q = ((t - su) % m.gap) / m.gap, e = sin(clamp(q * 1.15) * PI), big = a === 'megaZip' && n === m.multi - 1, X2 = big ? 'l' : n % 2 ? 'l' : 'r', sx = X2 === 'l' ? 1 : -1; p[L[X2 + 'x']] += (sx * .06 - p[L[X2 + 'x']]) * e; p[L[X2 + 'y']] += (1.46 - .10 * q - p[L[X2 + 'y']]) * e; p[L[X2 + 'z']] += (.80 - p[L[X2 + 'z']]) * e; p[L.cy] += sx * -.45 * e; p[L.pz] += .08 * e;
    if (a === 'megaZip' && t > su + ac - 14) { const b = sin(clamp((t - su - ac + 14) / 16) * PI); p[L.puff] += .20 * b; p[L.pz] += .30 * b; p[L.cp] -= .5 * b; } return;
  }
  if (a === 'joyride') { const g = t - su - ac; driving(p, t, g < 0 ? swerve(t) : 0); if (g > 0) { set2(p, ease(g / 4) * (1 - ease((g - 8) / 6)), { cp: .26, hp: .10 }); mix(p, p.slice(), base, ease((g - 13) / 12)); } return; }
  if (a === 'stepback') { // a hop away, up on the toes, and the hand stays up there until everybody has seen it
    const low = pose({ py: -.24, pz: .04, cp: .30, hp: -.18, pyw: -.1, cy: 0, hy: 0, lx: .13, ly: 1.02, lz: .32, rx: -.13, ry: 1.02, rz: .32, le: .4, re: .4, gl: .2, gr: .2, lb: -.4, rb: -.4, lfz: .30, rfz: -.20 }, base), top = pose({ py: .0, pz: -.10, pp: -.10, cp: -.10, hp: -.12, pyw: -.1, cy: 0, hy: 0, lx: .10, ly: 1.80, lz: .24, rx: -.09, ry: 1.84, rz: .22, le: .5, re: .5, gl: .2, gr: .2, rb: -.9, lb: -.5, lfx: .11, rfx: -.11, lfz: .06, rfz: -.04, lfp: .7, rfp: .7, lfy: .13, rfy: .13 }, base), show = pose({ py: .0, pz: -.10, pp: -.08, cp: -.06, hp: -.16, pyw: -.1, cy: -.1, hy: 0, lx: .22, ly: 1.50, lz: .26, rx: -.12, ry: 1.98, rz: .40, re: .1, rb: .9, gl: .3, gr: .15, lfx: .11, rfx: -.11, lfz: .06, rfz: -.04, lfp: .5, rfp: .5, lfy: .11, rfy: .11 }, base), k = t / su;
    if (k < .45) mix(p, base, low, ease(k / .4)); else if (t < su) mix(p, low, top, ease((k - .45) / .45)); else if (t < su + 13) mix(p, top, show, out((t - su) / 4)); else mix(p, show, base, ease((t - su - 13) / (rc - 14))); p[L.by] += .16 * sin(clamp((t - 4) / (su + 4)) * PI); return;
  }
  if (a === 'dumdum') { // a swig, then the belly speaks. Twice.
    const sip = pose({ rx: -.02, ry: 1.66, rz: .19, re: 1.0, rr: -.3, gr: .8, lx: .10, ly: 1.08, lz: .24, le: .6, gl: 0, cp: -.24, hp: -.34, pyw: 0, cy: 0, hy: 0, py: 0 }, base), bump = pose({ puff: .24, pz: .30, pp: -.22, cp: -.34, hp: .30, py: -.10, lx: .52, ly: 1.12, lz: -.20, rx: -.52, ry: 1.12, rz: -.20, lr: -1, rr: -1, gl: 0, gr: .6, pyw: 0, cy: 0, hy: 0, lfx: .22, rfx: -.22, lfz: .30, rfz: -.14, rfp: .7, rfy: .15 }, base), rest = pose({ puff: .02, pz: -.04, cp: .22, py: -.12, lx: .46, ly: 1.10, lz: .02, rx: -.46, ry: 1.10, rz: .02, pyw: 0, cy: 0, hy: 0, gr: .6, lfx: .22, rfx: -.22 }, base);
    if (t < su * .62) mix(p, base, sip, ease(t / (su * .4))); else if (t < su) mix(p, sip, bump, snap((t - su * .62) / (su * .38))); else if (t < su + ac) { const q = ((t - su) % m.gap) / m.gap; mix(p, bump, rest, t - su < m.gap ? sin(clamp((q - .15) / .85) * PI) : 0); p[L.puff] += .05 * sin(t * 1.3); } else { mix(p, bump, base, ease((t - su - ac) / rc)); belly(p, t, sin(clamp((t - su - ac - 4) / (rc - 6)) * PI) * .8); } return;
  }
  if (a === 'schnaps') { // it goes down in one. Then something wakes up.
    const sip = pose({ rx: -.02, ry: 1.67, rz: .20, re: 1.1, rr: -.3, gr: .8, lx: .16, ly: 1.10, lz: .30, gl: .9, cp: -.28, hp: -.42, pyw: 0, cy: 0, hy: 0, py: .01 }, base), fold = pose({ py: -.26, cp: .74, hp: .34, lx: .16, ly: 1.02, lz: .24, rx: -.16, ry: 1.02, rz: .24, gl: 1, gr: 1, pyw: 0, cy: 0, hy: 0, lfx: .24, rfx: -.24 }, base);
    if (t < 19) mix(p, base, sip, ease(t / 7)); else mix(p, sip, fold, ease((t - 19) / 7)); if (t > 20) { p[L.px] += .02 * sin(t * 2.3); p[L.puff] += .10 * clamp((t - 20) / 10); p[L.hr] += .2 * sin(t * 1.9); } return;
  }
  if (a === 'threesixty') { // sideways on the board, knees bent, arms out, and around it goes
    const ride = pose({ by: .10, py: -.20, pp: -.04, cp: .22, hp: -.05, pyw: -1.15, cy: .30, hy: .85, lx: .34, ly: 1.24, lz: .52, le: .2, lr: -1, rx: -.36, ry: 1.34, rz: -.46, re: .3, rr: -1, gl: -.05, gr: -.05, lfx: .05, rfx: -.05, lfz: .36, rfz: -.36, lfw: -.9, rfw: -.9, lfy: .088, rfy: .088, lfp: 0, rfp: 0 }, base), k = clamp((t - su) / ac);
    if (t < su) { mix(p, base, ride, ease(t / (su - 2))); p[L.by] += .16 * sin(clamp(t / su) * PI); p[L.spin] = -.5 * sin(clamp(t / su) * PI); } else if (t < su + ac) { p.set(ride); p[L.spin] = k * PI * 6; const w = sin(k * PI * 6); p[L.cr] += .16 * w; p[L.ly] += .12 * w; p[L.ry] -= .12 * w; p[L.by] += .03 * Math.abs(w); } else { const u = (t - su - ac) / rc; mix(p, ride, base, ease(u * 1.3)); } return;
  }
  if (a === 'threephase') { // arms wide, live ends in both hands: L1, L2, L3
    const k = clamp((t - su) / ac), wide = pose({ py: -.03, cp: -.06, hp: .06, pyw: 0, cy: 0, hy: 0, lx: .62, ly: 1.40, lz: .16, lr: -.4, rx: -.62, ry: 1.40, rz: .16, rr: -.4, gl: .75, gr: .75, lfx: .12, rfx: -.12, lfz: .06, rfz: -.06 }, base), load = pose({ py: -.14, cp: .30, hp: -.1, pyw: 0, cy: 0, hy: 0, lx: .10, ly: 1.22, lz: .36, rx: -.10, ry: 1.22, rz: .36, gl: .8, gr: .8 }, base);
    if (t < su) { mix(p, base, load, ease(t / (su * .6))); if (t > su * .6) mix(p, load, wide, snap((t - su * .6) / (su * .4))); p[L.spin] = -.5 * sin(clamp(t / su) * PI); } else if (t < su + ac) { p.set(wide); p[L.spin] = k * PI * 6; const b = sin(k * PI * 6); p[L.ly] += .10 * b; p[L.ry] -= .10 * b; p[L.lfy] += .06 * Math.max(0, b); p[L.rfy] += .06 * Math.max(0, -b); } else mix(p, wide, base, ease((t - su - ac) / rc * 1.3)); return;
  }
  if (a === 'siesta') { // up like a feather, down like a wardrobe
    const load = pose({ ...CROUCH, py: -.36, lx: .34, ly: .90, lz: -.20, rx: -.34, ry: .90, rz: -.20, pyw: 0, cy: 0, hy: 0 }, base), up = pose({ py: .0, pp: -.25, cp: .15, puff: .10, pyw: 0, cy: 0, hy: 0, lx: .62, ly: 1.60, lz: .0, rx: -.62, ry: 1.60, rz: .0, lfx: .22, rfx: -.22, lfy: .55, rfy: .55, lfz: .42, rfz: .42, lfp: -.4, rfp: -.4, gl: -.1, gr: -.1 }, base), sit = pose({ py: -.70, pp: -.30, cp: .30, hp: .1, puff: .16, pyw: 0, cy: 0, hy: 0, lx: .58, ly: .60, lz: -.12, rx: -.58, ry: .60, rz: -.12, lfx: .26, rfx: -.26, lfy: .16, rfy: .16, lfz: .78, rfz: .78, lfp: -.8, rfp: -.8, gl: -.1, gr: -.1 }, base), j = su * .32;
    if (t < j) mix(p, base, load, ease(t / j)); else if (t < su) { const q = (t - j) / (su - j); mix(p, load, up, out(q * 2)); p[L.by] = 1.25 * (4 * q * (1 - q)) ** .8; if (q > .75) mix(p, p, sit, (q - .75) * 3); } else if (t < su + ac + 12) { p.set(sit); p[L.puff] += .16 * Math.exp(-(t - su) * .2) * cos((t - su) * .9); } else mix(p, sit, base, ease((t - su - ac - 12) / (rc - 12))); return;
  }
  if (a === 'megaPuffer') {
    const ball = pose({ puff: 1.0, py: -.30, cp: .5, hp: .1, pyw: 0, cy: 0, hy: 0, lx: .62, ly: 1.2, lz: .2, rx: -.62, ry: 1.2, rz: .2, lfy: .45, rfy: .45, lfz: .25, rfz: .25, lfp: .4, rfp: .4, by: .10 }, base);
    if (t < su) mix(p, base, ball, out(t / su)); else if (t < su + ac) { p.set(ball); p[L.tip] = (t - su) / ac * PI * 6; } else { const k = clamp((t - su - ac) / rc); mix(p, ball, base, ease(k)); p[L.puff] = 1.0 * (1 - out(k * 1.5)); p[L.cr] += .25 * sin(k * 18) * (1 - k); } return;
  }
  if (a === 'bpass') { // both hands on the ball, a step, and down it goes
    const hold = pose({ lx: .125, ly: 1.24, lz: .27, rx: -.125, ry: 1.24, rz: .27, le: .5, re: .5, lr: .1, rr: .1, gl: .16, gr: .16, lb: -.5, rb: -.5, cp: .16, py: -.14, pyw: -.1, cy: 0, hy: 0, hp: -.02 }, base), load = pose({ lx: .13, ly: 1.24, lz: .19, rx: -.13, ry: 1.24, rz: .19, le: .7, re: .7, lr: .1, rr: .1, gl: .16, gr: .16, lb: -.6, rb: -.6, cp: -.08, py: -.06, pyw: 0, cy: 0, hy: 0, hp: .05, pz: -.06 }, base), push = pose({ lx: .13, ly: 1.02, lz: .72, rx: -.13, ry: 1.02, rz: .72, lr: -.3, rr: -.3, gl: -.08, gr: -.08, lb: .5, rb: .5, cp: .46, py: -.20, pz: .16, pyw: 0, cy: 0, hy: 0, hp: -.25, lfz: .44, rfz: -.30, rfp: .8, rfy: .16 }, base);
    if (t < su * .4) mix(p, base, hold, ease(t / (su * .4))); else if (t < su * .72) mix(p, hold, load, ease((t - su * .4) / (su * .32))); else if (t < su) mix(p, load, push, snap((t - su * .72) / (su * .28))); else mix(p, push, base, ease((t - su - 5) / (rc - 6))); return;
  }
  if (a === 'crossover') { // low, left, right, gone, and somebody's ankles with it
    const lo = pose({ py: -.34, cp: .54, hp: -.42, pyw: -.10, cy: 0, hy: 0, lfx: .24, rfx: -.24, lfz: .30, rfz: -.30, rfp: .6, rfy: .14, lx: .34, ly: 1.02, lz: .26, rx: -.34, ry: 1.0, rz: .26, gl: .25, gr: .25 }, base), dr = pose({ py: -.38, pz: .16, cp: .66, hp: -.50, pyw: -.45, cy: -.30, cr: -.16, hy: .55, lfx: .18, rfx: -.16, lfz: .52, rfz: -.36, rfp: .9, rfy: .18, rx: -.20, ry: 1.10, rz: .46, re: .9, gr: .7, lx: .36, ly: .80, lz: .30, gl: .12 }, base), c1 = su * .45, en = su + ac;
    if (t < c1) { mix(p, base, lo, ease(t / 4)); if (t > 1) dribble(p, 'r', t / c1); p[L.cr] = .14; p[L.px] = -.06; }
    else if (t < su) { const k = (t - c1) / (su - c1); p.set(lo); dribble(p, k < .5 ? 'r' : 'l', k < .5 ? 0 : 1); p[k < .5 ? L.rx : L.lx] *= 1 - .5 * sin(k * PI); p[L.cr] = .14 - .32 * ease(k); p[L.px] = -.06 + .14 * ease(k); p[L.cy] = .3 * sin(k * PI); p[L.lfy] += .06 * sin(k * PI); }
    else if (t < en) { mix(p, lo, dr, out((t - su + 2) / 5)); const q = ((t - su) % 7) / 7; dribble(p, 'l', q); const st2 = sin((t - su) * .48); p[L.lfz] += .16 * st2; p[L.rfz] -= .16 * st2; p[L.lfy] += .07 * Math.max(0, cos((t - su) * .48)); p[L.rfy] += .07 * Math.max(0, -cos((t - su) * .48)); }
    else { const k = ease((t - en - 6) / (rc - 8)); mix(p, dr, base, k); if (t < en + 8) dribble(p, 'l', ((t - su) % 7) / 7); else { const h = ease((t - en - 8) / 5) * (1 - ease((t - en - rc + 6) / 5)); p[L.lx] += (.30 - p[L.lx]) * h; p[L.ly] += (1.08 - p[L.ly]) * h; p[L.lz] += (.20 - p[L.lz]) * h; } } return;
  }
  if (a === 'dunk') { // two steps, up, and through the ring
    const load = pose({ ...CROUCH, py: -.34, lx: .10, ly: 1.02, lz: .30, rx: -.16, ry: .98, rz: .24, gr: .2, gl: .2, pyw: -.2, cy: -.2, hy: .1, hp: -.1 }, base), fly = pose({ py: .02, pp: -.12, cp: -.20, cy: -.45, pyw: -.35, hy: .55, hp: -.10, rx: -.24, ry: 2.00, rz: -.14, re: .5, rr: -.4, gr: .18, rb: .5, lx: .42, ly: 1.62, lz: .36, gl: -.05, lfx: .12, lfy: .62, lfz: .34, lfp: .5, rfx: -.12, rfy: .30, rfz: -.36, rfp: 1.0 }, base), slam = pose({ py: .0, pp: .10, cp: .34, cy: .35, pyw: .10, hy: -.35, hp: -.15, rx: -.02, ry: 1.72, rz: .56, rr: -.2, gr: .15, rb: .9, lx: .40, ly: 1.20, lz: -.10, gl: .1, lfx: .16, lfy: .42, lfz: .26, lfp: .6, rfx: -.16, rfy: .36, rfz: -.10, rfp: .9 }, base), hang = pose({ py: .0, pp: -.08, cp: .02, cy: .1, pyw: 0, hy: -.2, hp: .1, rx: -.05, ry: 1.90, rz: .50, gr: .9, rb: .4, lx: .07, ly: 1.88, lz: .48, gl: .9, lb: .4, lfx: .10, lfy: .30, lfz: .16, lfp: .7, rfx: -.10, rfy: .34, rfz: .10, rfp: .7 }, base), j = su * .30, H = .68, en = su + ac, off = en + 13;
    if (t < j) mix(p, base, load, ease(t / j)); else if (t < su - 4) { mix(p, load, fly, out((t - j) / 7)); p[L.by] = H * 1.06 * out((t - j) / (su - 6 - j)); } else if (t < su) { mix(p, fly, slam, snap((t - su + 5) / 4.4)); p[L.by] = H; }
    else if (t < off) { mix(p, slam, hang, ease((t - su - 1) / 6)); p[L.by] = H - .17 * ease((t - su - 1) / 6); const w = sin((t - su) * .32) * ease((t - su - 3) / 5); p[L.lfz] += .20 * w; p[L.rfz] += .20 * w; p[L.pp] -= .16 * w; }
    else { const u = t - off, d = 9; if (u < d) { mix(p, hang, load, ease(u / d) * .55); p[L.by] = .51 * (1 - (u / d) ** 2); } else { mix(p, load, base, ease((u - d) / (rc - 13 - d + 2))); p[L.by] = 0; } } return;
  }
  if (a === 'jameson') { // a proper swig, a held breath, and then everyone in front finds out what it was
    const sip = pose({ rx: -.02, ry: 1.67, rz: .20, re: 1.0, rr: -.3, gr: .8, lx: .24, ly: 1.02, lz: .10, le: .5, gl: .5, cp: -.26, hp: -.38, pyw: -.1, cy: 0, hy: 0, py: 0 }, base), hold = pose({ rx: -.34, ry: 1.14, rz: .20, re: .5, gr: .8, lx: .14, ly: 1.20, lz: .22, le: .4, gl: .6, cp: -.22, hp: -.02, puff: .11, pyw: 0, cy: 0, hy: 0, py: .02, pz: -.05 }, base), blow = pose({ rx: -.42, ry: 1.06, rz: .02, re: .5, gr: .8, lx: .30, ly: 1.06, lz: -.06, le: .4, gl: .3, cp: .44, hp: -.32, puff: -.03, pyw: 0, cy: 0, hy: 0, py: -.14, pz: .12, lfz: .36, rfp: .5, rfy: .14 }, base);
    if (t < su * .58) mix(p, base, sip, ease(t / 5)); else if (t < su * .84) mix(p, sip, hold, ease((t - su * .58) / (su * .24))); else if (t < su) mix(p, hold, blow, snap((t - su * .84) / (su * .16))); else if (t < su + ac + 7) { p.set(blow); p[L.hp] += .03 * sin(t * 2.1); p[L.hr] += .10 * sin(t * .5); }
    else { const u = t - su - ac - 7, n = rc - 7, w = sin(clamp(u / n) * PI); mix(p, blow, base, ease(u / n)); p[L.lx] += (-.03 - p[L.lx]) * w; p[L.ly] += (1.60 - p[L.ly]) * w; p[L.lz] += (.20 - p[L.lz]) * w; p[L.le] += .9 * w; p[L.lb] += .5 * w; } return; // the sleeve is a napkin
  }
  if (a === 'lasso') { // round and round overhead, then let it fly
    const an = t * .62, swing = pose({ rx: -.14 + .11 * cos(an), ry: 1.98, rz: .10 + .11 * sin(an), re: .3, rr: -.2, gr: .85, lx: .25, ly: 1.12, lz: .30, gl: .85, cp: -.08, hp: -.06, pyw: -.25, cy: -.10 + .10 * cos(an), hy: .25, py: -.08, px: .02 * cos(an) }, base), cast = pose({ rx: -.02, ry: 1.46, rz: .78, rr: .2, gr: .1, rb: .2, lx: .22, ly: 1.16, lz: .26, gl: .9, cp: .28, hp: -.14, cy: .50, pyw: .15, hy: -.55, py: -.16, pz: .16, lfz: .42, rfp: .8, rfy: .16 }, base), pull = pose({ rx: -.10, ry: 1.10, rz: .34, gr: .9, lx: .12, ly: 1.10, lz: .46, gl: .9, cp: .10, cy: 0, pyw: 0, hy: 0, py: -.12 }, base), en = su + ac;
    if (t < su - 5) mix(p, base, swing, ease(t / 4)); else if (t < su) mix(p, swing, cast, snap((t - su + 6) / 5.5)); else if (t < en + 6) p.set(cast); else { const u = t - en - 6, n = rc - 6; mix(p, cast, pull, ease(u / 8)); if (u > n - 12) mix(p, p.slice(), base, ease((u - n + 12) / 12)); else if (u > 6) { const s = sin(u * .5); p[L.lz] += .12 * s; p[L.rz] -= .12 * s; } } return;
  }
  if (a === 'band') { // stretch it, aim, let go
    const hold2 = pose({ lx: .40, ly: 1.36, lz: .34, rx: -.40, ry: 1.36, rz: .34, le: .9, re: .9, gl: .95, gr: .95, cp: -.08, hp: .04, pyw: 0, cy: 0, hy: 0, py: -.06 }, base), cast = pose({ lx: .13, ly: 1.24, lz: .70, rx: -.13, ry: 1.28, rz: .70, gl: .95, gr: .95, cp: .24, hp: -.14, pyw: 0, cy: 0, hy: 0, py: -.16, pz: .14, lfz: .42, rfz: -.30, rfp: .7, rfy: .15 }, base), oops = pose({ lx: .16, ly: 1.12, lz: .30, rx: -.16, ry: 1.12, rz: .30, gl: .95, gr: .95, cp: -.22, hp: -.16, pyw: 0, cy: 0, hy: 0, py: -.04, pz: -.08 }, base);
    if (t < su - 6) { mix(p, base, hold2, ease(t / 7)); const w = sin(t * .75) * ease((t - 6) / 4); p[L.lx] += .05 * w; p[L.rx] -= .05 * w; } else if (t < su + ac) mix(p, hold2, cast, snap((t - su + 7) / 6)); else { const n = rc - 10; mix(p, cast, oops, ease((t - su - ac - 4) / 7)); if (t > su + ac + 10) mix(p, p.slice(), base, ease((t - su - ac - 10) / n)); } return; // nobody in it. It comes back fast
  }
  const H = HITS[a + '_' + c.id] || HITS[a]; if (!H) return;
  const W = pose(H[0], base), X = pose(H[1], base), F = H[2] ? pose(H[2], base) : X;
  const ws = Math.max(2, su * .60), spinIn = (a === 'hook' && c.id === 'maestro');
  if (a === 'stare') { if (t < 6) mix(p, base, X, ease(t / 6)); else if (t < su + ac + 6) p.set(X); else mix(p, X, base, ease((t - su - ac - 6) / (rc - 6))); return; }
  if (strike(p, base, c, t, a, X)) return;
  if (t < ws) mix(p, base, W, ease(t / ws));
  else if (t < su) { mix(p, W, X, snap((t - ws + 1) / (su - ws))); }
  else if (t < su + ac) { mix(p, X, F, H[2] ? out((t - su) / ac) : 0); const o = sin(clamp((t - su + 1) / (ac + 2)) * PI) * .07; for (let i = 0; i < L.lfx; i++) p[i] += (X[i] - W[i]) * o * (i < 12 ? 1 : .6); }
  else { const hold = Math.min(5, rc * .2), k = clamp((t - su - ac - hold) / (rc - hold)), q = ease(k); mix(p, F, base, q); const lift = sin(q * PI); // the kicking foot comes back through a bent knee
    p[L.pz] -= .05 * lift; if (F[L.rfy] > .5) { p[L.rfz] -= .28 * lift; p[L.rfy] += .16 * lift; p[L.rfp] += .5 * lift; } else if (F[L.rfp] > .5) p[L.rfy] += .03 * lift; if (F[L.lfz] - base[L.lfz] > .04) p[L.lfy] += .035 * lift; for (const [y, z] of [[L.ly, L.lz], [L.ry, L.rz]]) if (F[z] > .6) p[y] -= .10 * lift; }
  if (spinIn) { const k = clamp((t - ws * .35) / (su - ws * .35)); p[L.spin] = t < su ? (a === 'kick' ? 1 : -1) * PI * 2 * ease(k) : 0; if (a === 'kick' && t < su && t > ws * .6) p[L.rfz] *= .6 + .4 * k; }
  if ((a === 'megaGrind' || a === 'growl') && t >= su && t < su + ac) { const h = Math.max(0, sin((t - su) * .72)); p[L.hp] += .42 * h; p[L.cp] += .14 * h; p[L.py] -= .03 * h; p[L.ry] -= .05 * h; p[L.lx] += .012 * sin(t * 2.7); p[L.rx] += .012 * sin(t * 2.1); }
  if (a === 'roar' && t >= su - 2 && t < su + ac + 14) { p[L.lx] += .02 * sin(t * 2.3); p[L.rx] += .02 * sin(t * 2.9); p[L.hr] += .06 * sin(t * 2.1); }
  if (a === 'highvoltage' && t >= su - 2 && t < su + ac) { p[L.pz] -= .02 + .012 * sin(t * 2.3); p[L.ly] += .012 * sin(t * 1.9); p[L.ry] += .012 * sin(t * 2.1); p[L.hr] += .03 * sin(t * 2.7); }
  if (a === 'climb' && t >= su * .55) { const u = t - su * .55, q = clamp(u / 24), up = sin(q * PI); p[L.by] = Math.max(0, .52 * up); const ph = u * .55, k = up; p[L.ly] += (1.80 + .22 * sin(ph) - p[L.ly]) * k * .8; p[L.ry] += (1.80 - .22 * sin(ph) - p[L.ry]) * k * .8; p[L.lfy] += (.55 - .25 * sin(ph) - p[L.lfy]) * k * .8; p[L.rfy] += (.55 + .25 * sin(ph) - p[L.rfy]) * k * .8; if (u > 15) { const z = clamp((u - 15) / 14); p[L.tip] = -ease(z) * PI * 2 * (z < 1 ? 1 : 0); p[L.pz] -= .14 * sin(z * PI); } }
  if (a === 'jab' || a === 'cross') { /* quick hands: nothing extra */ }
}

/** Turns simulation states into one smoothly moving pose. A change of move keeps the body's momentum and lets it die out. */
export class Animator {
  /** Damir becomes Dado, and back */
  become(id) { this.id = id; }
  constructor(id) { this.id = id; this.cur = STANCE[id].slice(); this.prev = this.cur.slice(); this.off = new Float32Array(POSE_N); this.vel = new Float32Array(POSE_N); this.goal = new Float32Array(POSE_N); this.key = ''; this.alt = 0; this.hit = null; }
  update(c, frames = 1) {
    c.id = this.id; c.hit = this.hit; const st = c.st;
    const key = st === ST.IDLE && c.walk ? 'walk' + c.walk : st + ':' + (c.m ? c.m.anim : '') + ':' + c.serial + (c.still > 0 ? 'f' : ''), changed = key !== this.key;
    if (changed) { this.key = key; if (st === ST.HIT) this.alt ^= 1; this.w = st === ST.HIT ? 1.3 : st === ST.BLOCK ? .9 : st === ST.ATTACK ? .55 : st === ST.AIRHIT || st === ST.THROWN ? .7 : st === ST.JUMP || st === ST.SQUAT ? .6 : st === ST.WIN || st === ST.LOSE ? .16 : st === ST.RUN || st === ST.DASHF || st === ST.DASHB ? .45 : c.walk ? .30 : .26; }
    c.kind2 = this.alt; flowPose(this.goal, c); const f = Math.max(.01, Math.min(4, frames)), { cur, prev, off, vel, goal } = this;
    if (changed) for (let i = 0; i < POSE_N; i++) {
      let d = cur[i] - goal[i]; const turn = i === L.tip || i === L.spin; if (turn) { d = ((d + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; if (i === L.tip && st === ST.JUMP) d = 0; }
      off[i] = d; vel[i] = turn || i === L.puff ? 0 : clamp((cur[i] - prev[i]) * .55, -.09, .09); }
    const w = this.w, e = Math.exp(-w * f); prev.set(cur);
    for (let i = 0; i < POSE_N; i++) { const b = vel[i] + w * off[i]; off[i] = (off[i] + b * f) * e; vel[i] = (b - w * (off[i] / e)) * e; cur[i] = goal[i] + off[i]; }
    return cur;
  }
}
export const clipNames = Object.keys(HITS);
