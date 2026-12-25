// The fight itself. Pure integer maths on one Int32Array, no randomness, no clock, no drawing.
// The same inputs always give the same fight, which is what lets two phones stay in step
// by exchanging nothing but button presses.
import { ROSTER, FORMS, RAGE, PROJ, PROJ_ID, MOVE_ID, moveOf } from './roster.js';

export const B = { L: 1, R: 2, U: 4, D: 8, P: 16, K: 32, G: 64, S: 128, M: 256 };
export const INPUT_MASK = 511;
export const ST = { IDLE: 0, CROUCH: 1, JUMP: 2, DASHF: 3, DASHB: 4, ATTACK: 5, HIT: 6, BLOCK: 7, AIRHIT: 8, DOWN: 9, GETUP: 10, THROWING: 11, THROWN: 12, DIZZY: 13, WIN: 14, LOSE: 15, INTRO: 16, SQUAT: 17, LAND: 18, TECH: 19, RUN: 20 };
export const PH = { INTRO: 0, FIGHT: 1, OVER: 2, END: 3 };

// global slots
export const G = { F: 0, PH: 1, PT: 2, ROUND: 3, W0: 4, W1: 5, CLOCK: 6, STOP: 7, FLASH: 8, WINNER: 9, C0: 10, C1: 11, WHY: 12, R0: 13, R1: 14, SNACKS: 15 }; // R0, R1: frames left as Dado
// per-player slots
export const P = { X: 0, Y: 1, VX: 2, VY: 3, FACE: 4, ST: 5, T: 6, MV: 7, HP: 8, METER: 9, STUN: 10, HITS: 11, CONTACT: 12, COMBO: 13, JUG: 14, PUSH: 15, LAST: 16, BBTN: 17, BAGE: 18, TAPD: 19, TAPT: 20, FWDT: 21, ARMOR: 22, CROUCHB: 23, RED: 24, TDMG: 25, WALK: 26, KIND: 27, COMBOD: 28, AIRMV: 29, REPMV: 30, REP: 31 };
export const PN = 32, P0 = 16;
export const J = { ON: 0, K: 1, X: 2, Y: 3, VX: 4, VY: 5, T: 6, HITS: 7, CD: 8, FACE: 9 };
export const JN = 10, J0 = P0 + PN * 2, SLOTS = 2;
export const N0 = J0 + JN * SLOTS, N = { ON: 0, KIND: 1, X: 2, Y: 3, T: 4 }; // the snack that floats down: 0 a cream cake, 1 a bottle
export const D0 = N0 + 5, DRUNK = 420; // frames left of the viljamovka, one number for each player
export const SIZE = D0 + 2;

export const WALL = 5200, HP_SCALE = 1, METER_MAX = 1000, ROUND_FRAMES = 60 * 60, WINS = 2;
const STALE = [100, 90, 70, 50, 38];
const GRAV = 6, RAD = 300, BUF = 9, SCALE = [100, 100, 85, 72, 60, 50, 42, 36, 30, 26, 22];
const INTRO1 = 150, INTRO2 = 100, OVER_T = 170, END_T = 200, FLASH_T = 44;

export const pOff = (i) => P0 + i * PN;
export const jOff = (i) => J0 + i * JN;

export function create(c0, c1, snacks = 1) {
  const s = new Int32Array(SIZE);
  s[G.C0] = c0; s[G.C1] = c1; s[G.WINNER] = -1; s[G.SNACKS] = snacks ? 1 : 0;
  resetRound(s, 1);
  return s;
}
export const clone = (s) => s.slice();

export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s[i]; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return h >>> 0;
}

function resetRound(s, round) {
  s[G.PH] = PH.INTRO; s[G.PT] = round === 1 ? INTRO1 : INTRO2; s[G.ROUND] = round;
  s[G.CLOCK] = ROUND_FRAMES; s[G.STOP] = 0; s[G.FLASH] = 0; s[G.WHY] = 0; s[G.WINNER] = -1; s[G.R0] = s[G.R1] = 0;
  for (let i = 0; i < 2; i++) {
    const o = pOff(i), meter = round === 1 ? 0 : s[o + P.METER], last = s[o + P.LAST];
    s.fill(0, o, o + PN);
    s[o + P.X] = i ? 1100 : -1100; s[o + P.FACE] = i ? -1 : 1;
    s[o + P.HP] = ROSTER[s[G.C0 + i]].hp; s[o + P.METER] = meter; s[o + P.LAST] = last;
    s[o + P.ST] = ST.INTRO; s[o + P.BAGE] = 99; s[o + P.MV] = -1;
  }
  s.fill(0, J0);
}

/** which row of moves a player uses right now */
export const formOf = (s, i) => (s[G.R0 + i] > 0 ? ROSTER.length : s[G.C0 + i]);
/** one combo can take about 40% of a health bar; past that every hit does a quarter */
const soft = (s, e, d) => { const left = Math.max(0, 640 - s[e + P.COMBOD]); return Math.max(8, d <= left ? d | 0 : left + (d - left) / 4 | 0); };
const stale = (s, o, m) => m.mega ? 100 : STALE[Math.min(s[o + P.REP], 4)];
const setSt = (s, o, st) => { s[o + P.ST] = st; s[o + P.T] = 0; };
const free = (st) => st === ST.IDLE || st === ST.CROUCH || st === ST.RUN;
const canBlock = (st) => free(st) || st === ST.BLOCK || st === ST.LAND;
const hurtTop = (s, o) => {
  const st = s[o + P.ST];
  if (st === ST.CROUCH || (st === ST.BLOCK && s[o + P.CROUCHB]) || (st === ST.HIT && s[o + P.CROUCHB])) return 1150;
  if (st === ST.ATTACK) { const m = moveOf(formOf(s, o === P0 ? 0 : 1), s[o + P.MV]); if (m.crouch) return 1150; if (m.anim === 'crossover') return 900; }
  return 1750;
};
const untouchable = (s, o) => {
  const st = s[o + P.ST];
  if (st === ST.DOWN || st === ST.GETUP || st === ST.THROWING || st === ST.THROWN || st === ST.TECH || st >= ST.WIN && st <= ST.INTRO) return true;
  if (st === ST.AIRHIT) return s[o + P.JUG] >= 4;
  if (st === ST.DASHB) return s[o + P.T] < 5;
  return false;
};

/** Advance one frame. a, b: input bits. ev: optional array that receives things worth showing. */
export function step(s, a, b, ev) {
  const f = ++s[G.F];
  const inp = [a & INPUT_MASK, b & INPUT_MASK];
  for (let i = 0; i < 2; i++) {
    // left+right together means neither
    if ((inp[i] & 3) === 3) inp[i] &= ~3;
    if ((inp[i] & 12) === 12) inp[i] &= ~12;
  }
  const emit = ev ? (type, p, x, y, d) => ev.push({ f, type, p, x, y, d }) : null;

  // remember presses, even while time is frozen
  for (let i = 0; i < 2; i++) {
    const o = pOff(i), press = inp[i] & ~s[o + P.LAST];
    if (s[o + P.BAGE] < 99) s[o + P.BAGE]++;
    const btn = press & (B.P | B.K | B.G | B.S | B.M);
    if (btn) { s[o + P.BBTN] = btn | inp[i] & 15; // keep the direction held at the moment of the press
      s[o + P.BAGE] = 0; }
    if (s[o + P.TAPT] > 0) s[o + P.TAPT]--;
    const dir = press & 3;
    if (dir) {
      if (s[o + P.TAPD] === dir && s[o + P.TAPT] > 0) { s[o + P.TAPD] = dir | 4; s[o + P.TAPT] = 6; }
      else { s[o + P.TAPD] = dir; s[o + P.TAPT] = 14; }
    }
    s[o + P.LAST] = inp[i];
  }

  const ph = s[G.PH];
  if (ph === PH.INTRO) {
    for (let i = 0; i < 2; i++) s[pOff(i) + P.T]++;
    if (--s[G.PT] <= 0) {
      s[G.PH] = PH.FIGHT;
      for (let i = 0; i < 2; i++) { const o = pOff(i); setSt(s, o, ST.IDLE); s[o + P.BAGE] = 99; s[o + P.TAPT] = 0; }
      emit && emit('fight', -1, 0, 0, 0);
    }
    return;
  }
  if (ph === PH.END) {
    for (let i = 0; i < 2; i++) s[pOff(i) + P.T]++;
    if (s[G.PT] > 0) s[G.PT]--;
    return;
  }

  if (s[G.FLASH] > 0) { s[G.FLASH]--; return; }
  if (s[G.STOP] > 0) { s[G.STOP]--; return; }

  const fighting = ph === PH.FIGHT;
  if (!fighting) inp[0] = inp[1] = 0;

  for (let i = 0; i < 2; i++) act(s, i, inp[i], emit, fighting);
  for (let i = 0; i < 2; i++) { const o = pOff(i); if (s[o + P.ST] === ST.THROWN) thrown(s, i, inp[i], s[o + P.T], emit); }
  for (let i = 0; i < 2; i++) move(s, i, emit);
  separate(s);
  for (let i = 0; i < SLOTS; i++) moveProj(s, i, emit);
  clashProj(s, emit);
  if (fighting) resolve(s, inp, emit);
  if (fighting && s[G.SNACKS]) snack(s, emit);

  if (fighting) {
    if (s[G.CLOCK] > 0) s[G.CLOCK]--;
    const h0 = s[pOff(0) + P.HP], h1 = s[pOff(1) + P.HP];
    if (h0 <= 0 || h1 <= 0 || s[G.CLOCK] <= 0) endRound(s, h0, h1, emit);
  } else if (--s[G.PT] <= 0) {
    if (s[G.W0] >= WINS || s[G.W1] >= WINS) {
      s[G.PH] = PH.END; s[G.PT] = END_T;
      s[G.WINNER] = s[G.W0] === s[G.W1] ? 2 : s[G.W0] > s[G.W1] ? 0 : 1;
    } else resetRound(s, s[G.ROUND] + 1);
  } else if (s[G.PT] === 100) {
    // pose once everyone has settled
    for (let i = 0; i < 2; i++) {
      const o = pOff(i), won = s[G.WINNER] === i, draw = s[G.WINNER] === 2;
      s[o + P.Y] = 0; s[o + P.VX] = 0;
      setSt(s, o, won ? ST.WIN : ST.LOSE);
      s[o + P.KIND] = draw || s[o + P.HP] > 0 ? 1 : 0; // 1: standing sulk, 0: sitting with birds
    }
  }
}

const SNACK_AT = [2640, 1320], HUNGRY = [ST.IDLE, ST.CROUCH, ST.RUN, ST.JUMP, ST.LAND, ST.ATTACK, ST.BLOCK, ST.DASHF, ST.DASHB];
/** Twice in a round something floats down exactly between the two. The nearer one gets it; when both are as near, the one who is losing. */
function snack(s, emit) {
  if (!s[N0]) {
    if (!SNACK_AT.includes(s[G.CLOCK])) return; const x = Math.max(-4200, Math.min(4200, (s[pOff(0)] + s[pOff(1)]) / 2 | 0));
    s[N0] = 1; s[N0 + N.KIND] = (s[G.ROUND] + (s[G.CLOCK] < 2000 ? 1 : 0)) & 1; s[N0 + N.X] = x; s[N0 + N.Y] = 3600; s[N0 + N.T] = 0; emit && emit('snack', -1, x, 3600, s[N0 + N.KIND]); return;
  }
  const t = ++s[N0 + N.T], y = s[N0 + N.Y] = Math.max(0, s[N0 + N.Y] - 16); if (t > 720) { s.fill(0, N0, D0); return; }
  const d = [0, 1].map((i) => { const o = pOff(i), q = Math.abs(s[o] - s[N0 + N.X]); return HUNGRY.includes(s[o + P.ST]) && q < 430 && y < s[o + P.Y] + 1650 && y + 300 > s[o + P.Y] ? q : 1e6; });
  if (d[0] === d[1] && (d[0] === 1e6 || s[pOff(0) + P.HP] === s[pOff(1) + P.HP])) return;
  const i = d[0] === d[1] ? (s[pOff(0) + P.HP] < s[pOff(1) + P.HP] ? 0 : 1) : d[0] < d[1] ? 0 : 1, o = pOff(i), k = s[N0 + N.KIND];
  if (k) s[o + P.METER] = Math.min(METER_MAX, s[o + P.METER] + 450); else s[o + P.HP] = Math.min(ROSTER[s[G.C0 + i]].hp, s[o + P.HP] + 170);
  emit && emit('munch', i, s[N0 + N.X], y, k); s.fill(0, N0, D0);
}

function endRound(s, h0, h1, emit) {
  const r0 = Math.max(h0, 0) * 100 / ROSTER[s[G.C0]].hp | 0, r1 = Math.max(h1, 0) * 100 / ROSTER[s[G.C1]].hp | 0;
  const w = r0 === r1 ? 2 : r0 > r1 ? 0 : 1;
  if (w !== 1) s[G.W0]++;
  if (w !== 0) s[G.W1]++;
  s[G.WINNER] = w; s[G.PH] = PH.OVER; s[G.PT] = OVER_T;
  s[G.WHY] = h0 <= 0 || h1 <= 0 ? 1 : 2;
  if (s[G.WHY] === 1) s[G.STOP] = 34;
  s.fill(0, J0);
  emit && emit(s[G.WHY] === 1 ? 'ko' : 'time', w, 0, 0, s[pOff(w === 0 ? 0 : 1) + P.HP] === ROSTER[s[G.C0 + (w === 0 ? 0 : 1)]].hp ? 1 : 0);
}

function startMove(s, i, key, emit) {
  const o = pOff(i), id = MOVE_ID[key], m = moveOf(formOf(s, i), id);
  setSt(s, o, ST.ATTACK);
  s[o + P.MV] = id; s[o + P.HITS] = 0; s[o + P.CONTACT] = 0; s[o + P.BAGE] = 99;
  s[o + P.ARMOR] = m.armor | 0; s[o + P.PUSH] = 0;
  if (!m.air) s[o + P.VX] = 0;
  // the park gets bored of the same trick: repeats do less and less damage
  if (key !== 'p2' && key !== 'p3' && key !== 'pk') {
    if (s[o + P.REPMV] === id + 1) { if (++s[o + P.REP] >= 2 && !m.mega) emit && emit('boring', i, s[o + P.X], 1900, s[o + P.REP]); }
    else { s[o + P.REPMV] = id + 1; s[o + P.REP] = 0; }
  }
  if (m.mega) {
    s[o + P.METER] = 0; s[G.FLASH] = FLASH_T;
    emit && emit('mega', i, s[o + P.X], 1300, 0);
  } else emit && emit(m.sp ? 'special' : 'swing', i, s[o + P.X], 1200, m.w);
}

function pick(s, i) {
  const o = pOff(i), btn = s[o + P.BBTN], held = btn, fwd = s[o + P.FACE] > 0 ? B.R : B.L;
  if (btn & B.M) return s[o + P.METER] >= METER_MAX && !s[G.R0 + i] ? 'm' : null;
  if (btn & B.G) return 'g';
  if (btn & B.S) return held & fwd ? 'fs' : 's';
  if (btn & B.K) return held & B.D ? 'dk' : held & fwd ? 'fk' : 'k';
  if (btn & B.P) return held & B.D ? 'dp' : 'p1';
  return null;
}

function projBusy(s, i) { return s[jOff(i) + J.ON] !== 0; }

function act(s, i, inp, emit, fighting) {
  const o = pOff(i), e = pOff(1 - i), ch = FORMS[formOf(s, i)];
  let st = s[o + P.ST];
  s[o + P.T]++;
  const t = s[o + P.T];
  const buffered = s[o + P.BAGE] < BUF;
  s[o + P.WALK] = 0;
  // the Schnaps wears off, but never in the middle of a swing
  if (s[G.R0 + i] > 1) s[G.R0 + i]--; else if (s[G.R0 + i] === 1 && st !== ST.ATTACK && st !== ST.THROWING) { s[G.R0 + i] = 0; emit && emit('sober', i, s[o + P.X], 1200, 0); }

  // viljamovka: the ground moves. Everything still works, only not quite where you wanted it
  let sway = 0; if (s[D0 + i] > 0 && st !== ST.THROWN) { const q = --s[D0 + i]; sway = (q % 84 < 42 ? 1 : -1) * 15; if (fighting && q % 105 === 60) emit && emit('hic', i, s[o + P.X], 1700, 0); }

  if (free(st) || st === ST.LAND) {
    // turn to face
    const d = s[e + P.X] - s[o + P.X];
    if (d !== 0) s[o + P.FACE] = d > 0 ? 1 : -1;
  }
  const fwd = s[o + P.FACE] > 0 ? B.R : B.L, back = fwd ^ 3;

  switch (st) {
    case ST.LAND: if (t < 4) return; setSt(s, o, ST.IDLE); st = ST.IDLE; // falls through
    case ST.IDLE: case ST.CROUCH: case ST.RUN: {
      s[o + P.COMBO] = 0; s[o + P.COMBOD] = 0; s[o + P.JUG] = 0;
      if (!fighting) { if (st !== ST.IDLE) setSt(s, o, ST.IDLE); s[o + P.VX] = 0; return; }
      if (buffered) {
        const k = pick(s, i);
        if (k && !((k === 's' || k === 'fs') && ch[k].proj && projBusy(s, i))) { startMove(s, i, k, emit); return; }
        if (!k) s[o + P.BAGE] = 99;
      }
      if (inp & B.U) { setSt(s, o, ST.SQUAT); s[o + P.KIND] = inp & fwd ? 1 : inp & back ? -1 : 0; s[o + P.VX] = 0; return; }
      if (inp & B.D) { if (st !== ST.CROUCH) setSt(s, o, ST.CROUCH); s[o + P.VX] = 0; s[o + P.FWDT] = 0; return; }
      if (s[o + P.TAPD] & 4 && s[o + P.TAPT] > 0) {
        const dir = s[o + P.TAPD] & 3; s[o + P.TAPD] = 0; s[o + P.TAPT] = 0;
        setSt(s, o, dir === fwd ? ST.DASHF : ST.DASHB); emit && emit('dash', i, s[o + P.X], 0, 0); return;
      }
      if (inp & fwd) {
        if (s[o + P.FWDT] < 999) s[o + P.FWDT]++;
        const run = s[o + P.FWDT] > 26;
        if (run && st !== ST.RUN) setSt(s, o, ST.RUN); else if (!run && st !== ST.IDLE) setSt(s, o, ST.IDLE);
        s[o + P.VX] = (run ? (ch.walkF * 17 / 10 | 0) : ch.walkF) * s[o + P.FACE]; s[o + P.WALK] = 1;
      } else {
        s[o + P.FWDT] = 0;
        if (st !== ST.IDLE) setSt(s, o, ST.IDLE);
        if (inp & back) { s[o + P.VX] = -ch.walkB * s[o + P.FACE]; s[o + P.WALK] = -1; } else s[o + P.VX] = 0;
      }
      if (sway) s[o + P.VX] = (s[o + P.VX] * 8 / 10 | 0) + sway;
      return;
    }
    case ST.SQUAT:
      if (t >= 4) { setSt(s, o, ST.JUMP); s[o + P.VY] = 122; s[o + P.Y] = 1; s[o + P.VX] = s[o + P.KIND] * s[o + P.FACE] * 52; s[o + P.AIRMV] = 0; emit && emit('jump', i, s[o + P.X], 0, 0); }
      return;
    case ST.JUMP:
      if (buffered && !s[o + P.AIRMV] && s[o + P.BBTN] & (B.P | B.K)) { s[o + P.AIRMV] = 1; startMove(s, i, s[o + P.BBTN] & B.K ? 'ak' : 'ap', emit); }
      return;
    case ST.DASHF: case ST.DASHB: {
      const n = st === ST.DASHF ? 14 : 16, dir = st === ST.DASHF ? 1 : -1;
      s[o + P.VX] = (ch.dashV * (n + 4 - t) / n | 0) * dir * s[o + P.FACE];
      if (st === ST.DASHF && t > 4 && buffered) { const k = pick(s, i); if (k && !((k === 's' || k === 'fs') && ch[k].proj && projBusy(s, i))) { startMove(s, i, k, emit); return; } }
      if (t >= n) { setSt(s, o, ST.IDLE); s[o + P.VX] = 0; if (st === ST.DASHF && inp & fwd) s[o + P.FWDT] = 30; }
      return;
    }
    case ST.ATTACK: {
      const m = moveOf(formOf(s, i), s[o + P.MV]), end = m.su + m.ac + m.rc;
      if (!m.air) s[o + P.VX] = t <= m.su + m.ac - 1 && m.adv ? m.adv * s[o + P.FACE] : 0;
      // slow a multi-hit rush once it connects, so the hits stay together
      if (m.multi && s[o + P.CONTACT] && !m.air && m.adv > 40) s[o + P.VX] = 40 * s[o + P.FACE];
      if (m.halt && s[o + P.CONTACT] && t < m.su + m.ac) s[o + P.T] = m.su + m.ac; // a guard stops the car
      if (m.proj && t === m.su) spawn(s, i, m, emit);
      if (m.rage && t >= m.su) { setSt(s, o, ST.IDLE); s[o + P.MV] = -1; s[G.R0 + i] = RAGE; emit && emit('dado', i, s[o + P.X], 1300, 0); return; }
      if (!m.air && fighting) {
        if (s[o + P.BAGE] < 18 && s[o + P.CONTACT] && m.cancel && s[o + P.BBTN] & (B.S | B.M)) {
          const k = pick(s, i);
          if (k && !((k === 's' || k === 'fs') && ch[k].proj && projBusy(s, i))) { startMove(s, i, k, emit); return; }
        }
        if (m.next && s[o + P.BAGE] < 18 && t >= m.su + m.ac && t <= m.su + m.ac + 9) {
          const k = s[o + P.BBTN] & B.P ? m.next.P : s[o + P.BBTN] & B.K ? m.next.K : null;
          if (k && !(s[o + P.BBTN] & B.D)) { startMove(s, i, k, emit); return; }
        }
      }
      if (!m.air && t >= end) { setSt(s, o, inp & B.D ? ST.CROUCH : ST.IDLE); s[o + P.VX] = 0; s[o + P.MV] = -1; s[o + P.FWDT] = 0; }
      return;
    }
    case ST.HIT: case ST.BLOCK:
      if (st === ST.BLOCK) s[o + P.CROUCHB] = inp & B.D ? 1 : 0;
      if (--s[o + P.STUN] <= 0) { setSt(s, o, ST.IDLE); s[o + P.VX] = 0; }
      return;
    case ST.DIZZY:
      if (--s[o + P.STUN] <= 0) { setSt(s, o, ST.IDLE); s[o + P.VX] = 0; }
      return;
    case ST.TECH: s[o + P.VX] = -(t < 12 ? 60 : 0) * s[o + P.FACE]; if (t >= 18) setSt(s, o, ST.IDLE); return;
    case ST.DOWN: s[o + P.VX] = s[o + P.VX] * 8 / 10 | 0; if (t >= 26 && s[o + P.HP] > 0) setSt(s, o, ST.GETUP); return;
    case ST.GETUP: s[o + P.VX] = 0; if (t >= 18) setSt(s, o, ST.IDLE); return;
    case ST.THROWING: s[o + P.VX] = s[o + P.KIND] === 11 && t > THROW_HIT[11] && t < CLIMB.land ? -44 * s[o + P.FACE] : 0; // off the summit, backwards
      if (t >= THROW_END[s[o + P.KIND]]) setSt(s, o, ST.IDLE); return;
    case ST.THROWN: return; // see step(): handled once both have moved
    default: s[o + P.VX] = 0;
  }
}

// throw choreography: 0 ordinary, 1 park bench, 2 mega bench, 3 tied up like a boat, 4 pulled in with a rubber band and over the shoulder, 5 lifted like a barbell, 6 three rounds of viljamovka, 7 made you look, 8 a ride on the bonnet, 9 printed in plastic, 10 asleep and stuck in a bench, 11 climbed like a rock
const THROW_HIT = [34, 46, 80, 100, 58, 106, 98, 34, 84, 112, 118, 98], THROW_END = [48, 60, 96, 122, 82, 142, 126, 62, 132, 144, 148, 132], MOORED = 1080;
// over the shoulder: when the thrower turns round, when the feet leave the ground, how high it goes. It ends on the other side.
const NEAR = 520, FAR = 820; export const TOSS = { 4: { turn: 28, up: 36, high: 620 } };
// the barbell: hands under at `up`, overhead at `set`, one count every 16 frames, `last` is the slow one, and at `drop` it comes down on the other side of the mat
export const LIFT = { up: 12, set: 24, last: 72, drop: 94, low: 850, more: 420 };
export function liftY(t) {
  const q = LIFT; if (t < q.up) return 0; if (t < q.set) return q.low * (t - q.up) / (q.set - q.up) | 0;
  if (t < q.last) { const k = (t - q.set) % 16; return q.low + (q.more * 4 * k * (16 - k) / 256 | 0); }
  if (t < q.drop) return q.low + q.more * Math.min(16, t - q.last) / 16 | 0;
  const u = Math.min(12, t - q.drop); return (q.low + q.more) * (144 - u * u) / 144 | 0;
}
export const throwHit = THROW_HIT;
// the climb: when the head is a hold and the hips come over the wall, when both feet are on the shoulders, when they are back on the ground. The holds are in view/summit.js
export const CLIMB = { near: 52, top: 66, land: 120 };
// the ride: how far in front of the driver the passenger lies, how high the bonnet is, and when somebody finds the brake
export const RIDE = { front: 880, high: 330, brake: 70, room: 1500 };

function thrown(s, i, inp, t, emit) {
  const o = pOff(i), e = pOff(1 - i), kind = s[o + P.KIND];
  s[o + P.VX] = 0;
  if (kind === 0 && t <= 9 && s[o + P.BAGE] < BUF && s[o + P.BBTN] & B.G) {
    setSt(s, o, ST.TECH); setSt(s, e, ST.TECH); s[o + P.BAGE] = 99;
    emit && emit('tech', i, (s[o + P.X] + s[e + P.X]) / 2 | 0, 1300, 0); return;
  }
  if (kind === 3) { // hauled in, hand over hand
    if (s[o + P.Y] > 0) s[o + P.Y] = Math.max(0, s[o + P.Y] - 60);
    const gap = Math.abs(s[o + P.X] - s[e + P.X]);
    if (t > 14 && gap > MOORED) s[o + P.X] += Math.min(74, gap - MOORED) * (s[e + P.X] > s[o + P.X] ? 1 : -1);
    else if (t > 14 && gap < MOORED - 20) s[e + P.X] -= Math.min(20, MOORED - gap) * s[e + P.FACE];
  }
  const q = TOSS[kind]; if (q) {
    if (t < q.up && s[o + P.Y] > 0) s[o + P.Y] = Math.max(0, s[o + P.Y] - 60);
    if (t === q.turn) s[e + P.FACE] = -s[e + P.FACE];
    const d = t < q.turn ? -s[e + P.FACE] : s[e + P.FACE], gap = Math.abs(s[o + P.X] - s[e + P.X]); // d: where the flight will go
    if (t < q.up) { // pull in close, and with the back to a wall make room for the landing first
      if (gap > NEAR) s[o + P.X] += t < 5 ? 0 : Math.min(110, gap - NEAR) * d; else s[o + P.X] -= Math.min(20, NEAR - gap) * d;
      const out = (s[e + P.X] + FAR * d) * d - WALL; if (out > 0) { const n = -Math.min(64, out) * d; s[e + P.X] += n; s[o + P.X] += n; }
    } else {
      const n = THROW_HIT[kind] - q.up, u = Math.min(n, t - q.up); s[o + P.X] = s[e + P.X] + d * (-NEAR + ((NEAR + FAR) * u / n | 0)); s[o + P.Y] = 4 * q.high * u * (n - u) / (n * n) | 0;
    }
  }
  if (kind === 5) {
    const d = s[e + P.FACE], gap = Math.abs(s[o + P.X] - s[e + P.X]);
    if (t < LIFT.up) {
      if (s[o + P.Y] > 0) s[o + P.Y] = Math.max(0, s[o + P.Y] - 110);
      if (gap > NEAR) s[o + P.X] -= Math.min(110, gap - NEAR) * d; else s[o + P.X] += Math.min(20, NEAR - gap) * d;
    } else {
      s[o + P.Y] = liftY(t); s[o + P.X] = s[e + P.X] + d * (t < LIFT.set ? NEAR * (LIFT.set - t) / (LIFT.set - LIFT.up) | 0 : t < LIFT.drop ? 0 : FAR * Math.min(12, t - LIFT.drop) / 12 | 0);
    }
    const out = (s[e + P.X] + FAR * d) * d - WALL; if (out > 0) { const n = -Math.min(64, out) * d; s[e + P.X] += n; s[o + P.X] += n; }
  }
  if (kind === 7) { // close enough for a finger, and then for the fist
    const d = s[e + P.FACE], gap = Math.abs(s[o + P.X] - s[e + P.X]); if (s[o + P.Y] > 0) s[o + P.Y] = Math.max(0, s[o + P.Y] - 90);
    if (gap > 960) s[o + P.X] -= Math.min(40, gap - 960) * d; else if (gap < 940) s[e + P.X] -= Math.min(20, 940 - gap) * d;
  }
  if (kind === 6) { // an arm's length, so there is room for a glass
    const d = s[e + P.FACE], gap = Math.abs(s[o + P.X] - s[e + P.X]); if (s[o + P.Y] > 0) s[o + P.Y] = Math.max(0, s[o + P.Y] - 90);
    if (gap > 970) s[o + P.X] -= Math.min(40, gap - 970) * d; else if (gap < 950) s[e + P.X] -= Math.min(20, 950 - gap) * d;
  }
  if (kind === 8) { // on the bonnet. The car keeps going until the brake, or until the park ends
    const d = s[e + P.FACE], q = RIDE, v = t < 6 ? 60 : t < q.brake ? 46 + (t % 24 < 12 ? 14 : 0) : t < q.brake + 10 ? 30 : 0;
    const left = WALL - q.room - s[e + P.X] * d; if (left > 0) s[e + P.X] += Math.min(v, left) * d;
    const want = s[e + P.X] + q.front * d, off = want - s[o + P.X]; s[o + P.X] += Math.max(-130, Math.min(130, off));
    if (t < THROW_HIT[8]) s[o + P.Y] = s[o + P.Y] > q.high ? Math.max(q.high, s[o + P.Y] - 90) : Math.min(q.high, s[o + P.Y] + 110);
  }
  if (kind > 8 && s[o + P.Y] > 0) s[o + P.Y] = Math.max(0, s[o + P.Y] - 110);
  if (kind === 9) { // the one who prints stands beside the machine, not in it
    const d = s[e + P.FACE], gap = Math.abs(s[o + P.X] - s[e + P.X]); if (gap < 1350) { const n = Math.min(60, 1350 - gap); if (Math.abs(s[e + P.X] - n * d) < WALL) s[e + P.X] -= n * d; else s[o + P.X] += n * d; }
  }
  if (kind === 10) { // the bench needs room on both sides, and the teacher stands next to it
    const d = s[e + P.FACE], out = Math.abs(s[o + P.X]) - (WALL - 700), gap = Math.abs(s[o + P.X] - s[e + P.X]); if (out > 0) s[o + P.X] -= Math.min(60, out) * (s[o + P.X] > 0 ? 1 : -1);
    if (gap > 1330) s[e + P.X] += Math.min(50, gap - 1330) * d; else if (gap < 1290) { const n = Math.min(40, 1290 - gap); if (Math.abs(s[e + P.X] - n * d) < WALL) s[e + P.X] -= n * d; else s[o + P.X] += n * d; }
  }
  if (kind === 11) { // chest to rock, and at the top both stand on the same spot
    const d = s[e + P.FACE], want = t < 9 ? 560 : t < CLIMB.near ? 400 : 60, gap = (s[o + P.X] - s[e + P.X]) * d; s[e + P.X] += Math.max(-60, Math.min(90, gap - want)) * d;
  }
  if (t === THROW_HIT[kind]) {
    hurt(s, i, soft(s, o, s[o + P.TDMG]), emit, 2, kind === 10 ? 800 : kind > 5 ? 1550 : 700); if (kind === 6) s[D0 + i] = DRUNK;
    s[G.STOP] = kind ? 12 : 8;
    setSt(s, o, ST.AIRHIT); s[o + P.JUG] = 9; s[o + P.Y] = q || kind === 5 ? 40 : kind === 8 ? RIDE.high : kind === 10 ? 420 : 200; s[o + P.VY] = q || kind === 5 ? 34 : kind === 7 ? 96 : kind === 8 ? 84 : kind === 9 || kind === 10 ? 92 : kind === 11 ? 52 : 60; s[o + P.VX] = (q || kind === 5 ? 26 : kind === 6 ? 24 : kind === 7 ? 34 : kind === 8 ? 88 : kind === 9 || kind === 10 ? 40 : kind === 11 ? 34 : 62) * s[e + P.FACE];
  }
}

function spawn(s, i, m, emit) {
  const o = pOff(i), e = pOff(1 - i), q = jOff(i), d = PROJ[m.proj], face = s[o + P.FACE];
  s[q + J.ON] = 1; s[q + J.K] = PROJ_ID.indexOf(m.proj);
  s[q + J.X] = Math.max(-WALL - 1400, Math.min(WALL + 1400, s[o + P.X] + d.x * face)); s[q + J.Y] = d.y;
  s[q + J.VX] = d.aim ? aimAt(s, i, d.aim, face) : d.vx * face; s[q + J.VY] = d.vy; s[q + J.T] = 0; s[q + J.HITS] = d.hits; s[q + J.CD] = 0; s[q + J.FACE] = face;
  emit && emit('shoot', i, s[q + J.X], s[q + J.Y], s[q + J.K]);
}

/** the speed that brings a high ball down on the other one in n frames. It only ever flies forward */
function aimAt(s, i, n, face) { return Math.max(8, Math.min(92, (s[pOff(1 - i) + P.X] - s[jOff(i) + J.X]) * face / n | 0)) * face; }

function moveProj(s, i, emit) {
  const q = jOff(i); if (!s[q]) return;
  const d = PROJ[PROJ_ID[s[q + J.K]]];
  s[q + J.T]++; if (s[q + J.CD] > 0) s[q + J.CD]--;
  if (d.aim && s[q + J.T] === d.aim >> 1) s[q + J.VX] = aimAt(s, i, d.aim - s[q + J.T], s[q + J.FACE]);
  s[q + J.VX] += d.acc * s[q + J.FACE]; s[q + J.VY] -= d.g;
  s[q + J.X] += s[q + J.VX]; s[q + J.Y] += s[q + J.VY];
  const gone = s[q + J.T] > d.life || Math.abs(s[q + J.X]) > WALL + 1500;
  if (s[q + J.Y] < 130 && d.bounce) { s[q + J.Y] = 130; s[q + J.VY] = d.bounce; emit && emit('bounce', i, s[q + J.X], 0, 0); }
  if (s[q + J.Y] < 60 && d.g) { emit && emit('splat', i, s[q + J.X], 40, s[q + J.K]); s[q] = 0; } else if (gone) s[q] = 0;
}

function clashProj(s, emit) {
  const a = jOff(0), b = jOff(1);
  if (!s[a] || !s[b]) return;
  const da = PROJ[PROJ_ID[s[a + J.K]]], db = PROJ[PROJ_ID[s[b + J.K]]];
  if (Math.abs(s[a + J.X] - s[b + J.X]) < da.r + db.r && Math.abs(s[a + J.Y] - s[b + J.Y]) < da.h + db.h) {
    const n = Math.min(s[a + J.HITS], s[b + J.HITS]);
    emit && emit('clash', -1, (s[a + J.X] + s[b + J.X]) / 2 | 0, s[a + J.Y], 0);
    s[a + J.HITS] -= n; s[b + J.HITS] -= n;
    if (s[a + J.HITS] <= 0) s[a] = 0;
    if (s[b + J.HITS] <= 0) s[b] = 0;
  }
}

function move(s, i, emit) {
  const o = pOff(i), st = s[o + P.ST];
  s[o + P.X] += s[o + P.VX];
  if (s[o + P.PUSH]) {
    s[o + P.X] += s[o + P.PUSH];
    // at a wall the attacker slides back instead
    if (Math.abs(s[o + P.X]) > WALL && s[o + P.Y] === 0) { const e = pOff(1 - i); if (s[e + P.Y] === 0) s[e + P.X] -= s[o + P.PUSH]; }
    s[o + P.PUSH] = s[o + P.PUSH] * 8 / 10 | 0;
  }
  if (s[o + P.Y] > 0 && st !== ST.THROWN) {
    s[o + P.VY] -= GRAV; s[o + P.Y] += s[o + P.VY];
    if (s[o + P.Y] <= 0) {
      s[o + P.Y] = 0; s[o + P.VY] = 0;
      if (st === ST.AIRHIT) { setSt(s, o, ST.DOWN); emit && emit('thud', i, s[o + P.X], 0, 0); }
      else if (st === ST.JUMP || st === ST.ATTACK) { setSt(s, o, ST.LAND); s[o + P.VX] = 0; s[o + P.MV] = -1; }
    }
  }
  if (s[o + P.X] > WALL) s[o + P.X] = WALL;
  if (s[o + P.X] < -WALL) s[o + P.X] = -WALL;
}

function separate(s) {
  const a = pOff(0), b = pOff(1);
  const solid = (o) => s[o + P.ST] !== ST.DOWN && s[o + P.ST] !== ST.THROWN && s[o + P.ST] !== ST.THROWING;
  if (!solid(a) || !solid(b) || Math.abs(s[a + P.Y] - s[b + P.Y]) > 1100) return;
  let d = s[b + P.X] - s[a + P.X];
  const dir = d > 0 || (d === 0 && s[a + P.FACE] > 0) ? 1 : -1;
  const over = RAD * 2 - Math.abs(d);
  if (over <= 0) return;
  const h = (over + 1) >> 1;
  s[a + P.X] -= h * dir; s[b + P.X] += h * dir;
  for (const [o, e, k] of [[a, b, dir], [b, a, -dir]]) {
    if (s[o + P.X] > WALL) { s[o + P.X] = WALL; s[e + P.X] = WALL - RAD * 2; }
    if (s[o + P.X] < -WALL) { s[o + P.X] = -WALL; s[e + P.X] = -WALL + RAD * 2; }
  }
}

/** the rope holds: both go into the scene, and the damage waits for its end */
function tie(s, i, m, combo, emit) {
  const o = pOff(i), e = pOff(1 - i);
  setSt(s, o, ST.THROWING); s[o + P.KIND] = m.tie; s[o + P.VX] = 0; s[o + P.MV] = -1;
  setSt(s, e, ST.THROWN); s[e + P.KIND] = m.tie; s[e + P.VX] = 0; s[e + P.PUSH] = 0;
  s[e + P.TDMG] = m.dmg * FORMS[formOf(s, i)].dmgPct / 100 * SCALE[Math.min(combo, SCALE.length - 1)] / 100 | 0;
  emit && emit('grab', i, s[e + P.X], 1200, m.tie);
}

function hurt(s, i, dmg, emit, w, y) {
  const o = pOff(i);
  s[o + P.COMBO]++; s[o + P.COMBOD] += dmg;
  s[o + P.HP] -= dmg; if (s[o + P.HP] < 0) s[o + P.HP] = 0;
  addMeter(s, i, dmg * 55 / 100 | 0);
  emit && emit('hit', i, s[o + P.X], y, w);
}
function addMeter(s, i, n) { if (s[G.R0 + i]) return; const o = pOff(i); s[o + P.METER] = Math.min(METER_MAX, s[o + P.METER] + n); }

function resolve(s, inp, emit) {
  const got = [null, null];
  // body attacks: find both first, then apply, so nobody wins ties by being player one
  for (let i = 0; i < 2; i++) {
    const o = pOff(i), e = pOff(1 - i);
    if (s[o + P.ST] !== ST.ATTACK) continue;
    const m = moveOf(formOf(s, i), s[o + P.MV]), t = s[o + P.T];
    if (m.proj || m.lvl === 'p' || t < m.su + (m.late | 0) || t >= m.su + m.ac) continue;
    const n = m.multi || 1;
    if (s[o + P.HITS] >= n) continue;
    if (m.multi && t < m.su + s[o + P.HITS] * m.gap) continue;
    if (untouchable(s, e)) continue;
    const dx = (s[e + P.X] - s[o + P.X]) * s[o + P.FACE];
    if (dx < -250 || dx - 250 > m.rng) { if (m.multi && t > m.su + s[o + P.HITS] * m.gap) s[o + P.HITS]++; continue; }
    const base = s[o + P.Y], lo = base + m.y0, hi = base + m.y1;
    const juggled = s[e + P.ST] === ST.AIRHIT, eb = s[e + P.Y] + (juggled ? 0 : s[e + P.Y] > 0 ? 250 : 0);
    if (hi < eb || lo > eb + (juggled ? 900 : hurtTop(s, e))) continue;
    if (m.lvl === 't') {
      const es = s[e + P.ST];
      if (s[e + P.Y] > 0 || es === ST.HIT || es === ST.BLOCK && !m.mega || es === ST.SQUAT) continue;
      if (es === ST.ATTACK && s[e + P.T] < (moveOf(formOf(s, 1 - i), s[e + P.MV]).invul | 0)) continue;
    }
    got[i] = m;
  }
  if (got[0] && got[1] && got[0].lvl === 't' && got[1].lvl === 't') {
    for (let i = 0; i < 2; i++) setSt(s, pOff(i), ST.TECH);
    emit && emit('tech', 0, (s[pOff(0)] + s[pOff(1)]) / 2 | 0, 1300, 0); return;
  }
  // a strike beats a throw that lands on the same frame
  for (let i = 0; i < 2; i++) if (got[i] && got[i].lvl === 't' && got[1 - i]) got[i] = null;
  for (let i = 0; i < 2; i++) if (got[i]) land(s, i, got[i], inp, emit, false);

  for (let i = 0; i < SLOTS; i++) {
    const q = jOff(i), e = pOff(1 - i);
    if (!s[q] || s[q + J.CD] > 0 || untouchable(s, e)) continue;
    const d = PROJ[PROJ_ID[s[q + J.K]]];
    if (Math.abs(s[q + J.X] - s[e + P.X]) > d.r + 230) continue;
    const juggled = s[e + P.ST] === ST.AIRHIT, eb = s[e + P.Y] + (juggled ? 0 : s[e + P.Y] > 0 ? 250 : 0);
    if (s[q + J.Y] + d.h < eb || s[q + J.Y] - d.h > eb + (juggled ? 900 : hurtTop(s, e))) continue;
    const m = moveOf(formOf(s, i), MOVE_ID[d.mega ? 'm' : d.fs ? 'fs' : 's']);
    s[q + J.HITS]--; s[q + J.CD] = d.gap;
    land(s, i, m, inp, emit, true, d.kdLast && s[q + J.HITS] === 0, s[q + J.X], s[q + J.Y]);
    if (s[q] && s[q + J.HITS] <= 0) { emit && emit('splat', i, s[q + J.X], s[q + J.Y], s[q + J.K]); s[q] = 0; }
  }
}

function land(s, i, m, inp, emit, isProj, last, px, py) {
  const o = pOff(i), v = 1 - i, e = pOff(v), es = s[e + P.ST];
  const dir = isProj && s[e + P.X] !== px ? (s[e + P.X] > px ? 1 : -1) : isProj ? s[jOff(i) + J.FACE] : s[o + P.FACE];
  if (!isProj) { s[o + P.HITS]++; if (m.multi && s[o + P.HITS] >= m.multi) last = true; }
  const y = isProj ? Math.max(300, py) : s[o + P.Y] + ((m.y0 + Math.min(m.y1, 1600)) >> 1);
  const hx = isProj ? px : (s[o + P.X] + s[e + P.X] * 2) / 3 | 0;

  if (es === ST.ATTACK) {
    const em = moveOf(formOf(s, v), s[e + P.MV]), et = s[e + P.T];
    if (em.invul && et < em.invul) return;
    if (em.parry && et >= em.su && et < em.su + em.ac && m.lvl !== 't') {
      emit && emit('parry', v, s[e + P.X], 1500, 0);
      s[G.STOP] = Math.max(s[G.STOP], 14); s[e + P.T] = em.su + em.ac + em.rc - 8; addMeter(s, v, 90);
      if (!isProj) {
        hurt(s, i, em.dmg, null, 0, 1300);
        setSt(s, o, ST.DIZZY); s[o + P.STUN] = em.dizzy; s[o + P.Y] = 0; s[o + P.VX] = 0; s[o + P.PUSH] = -dir * em.kb;
      }
      return;
    }
    if (em.ward && et >= em.su && et < em.su + em.ac && m.lvl !== 't') { // no. Whatever it was, it does not happen
      emit && emit('countered', v, isProj ? px : s[e + P.X], isProj ? py : 1500, isProj ? 1 : 0); s[G.STOP] = Math.max(s[G.STOP], 14); s[e + P.T] = em.su + em.ac + em.rc - 6; addMeter(s, v, 90);
      if (isProj) s[jOff(i)] = 0;
      else { hurt(s, i, em.dmg, null, 1, 1300); setSt(s, o, ST.AIRHIT); s[o + P.MV] = -1; s[o + P.ARMOR] = 0; s[o + P.JUG] = 9; if (s[o + P.Y] < 60) s[o + P.Y] = 60; s[o + P.VY] = 66; s[o + P.VX] = -dir * 74; }
      return;
    }
    if (s[e + P.ARMOR] > 0 && m.lvl !== 't') {
      s[e + P.ARMOR]--; s[G.STOP] = Math.max(s[G.STOP], 6); s[o + P.CONTACT] = isProj ? s[o + P.CONTACT] : 1;
      hurt(s, v, m.dmg >> 1, null, 0, y); emit && emit('armor', v, hx, y, 0); return;
    }
  }

  if (m.lvl === 't') {
    const kind = m.bench | 0;
    setSt(s, o, ST.THROWING); s[o + P.KIND] = kind; s[o + P.VX] = 0;
    setSt(s, e, ST.THROWN); s[e + P.KIND] = kind; s[e + P.VX] = 0; s[e + P.PUSH] = 0;
    s[e + P.FACE] = -s[o + P.FACE]; s[e + P.TDMG] = m.dmg * FORMS[formOf(s, i)].dmgPct / 100 * stale(s, o, m) / 100 | 0;
    const x = s[o + P.X] + 720 * s[o + P.FACE];
    s[e + P.X] = Math.max(-WALL, Math.min(WALL, x)); s[o + P.X] = s[e + P.X] - 720 * s[o + P.FACE];
    addMeter(s, i, m.mega ? 0 : 90);
    emit && emit('grab', i, s[e + P.X], 1200, kind); return;
  }

  // blocking: hold away from the attacker, crouch for lows, stand for mids and jump-ins
  const away = dir > 0 ? B.R : B.L, crouch = !!(inp[v] & B.D);
  if (canBlock(es) && s[e + P.Y] === 0 && inp[v] & away && !(m.lvl === 'l' && !crouch) && !((m.lvl === 'm' || m.lvl === 'a') && crouch)) {
    setSt(s, e, ST.BLOCK); s[e + P.CROUCHB] = crouch ? 1 : 0; s[e + P.STUN] = m.bs + (m.lvl === 'a' ? 0 : 0); s[e + P.VX] = 0;
    s[e + P.PUSH] = dir * (m.kb * 9 / 10 | 0) ; s[e + P.FACE] = -dir;
    if (m.sp) { const chip = m.dmg * (m.mega ? 16 : 10) / 100 | 0; s[e + P.HP] = Math.max(1, s[e + P.HP] - chip); }
    if (!isProj) s[o + P.CONTACT] = 1;
    addMeter(s, i, m.mega ? 0 : m.dmg * 30 / 100 | 0); addMeter(s, v, m.dmg * 30 / 100 | 0);
    s[G.STOP] = Math.max(s[G.STOP], m.w ? 6 : 4);
    emit && emit('block', v, hx, y, m.w); return;
  }

  const combo = s[e + P.COMBO];
  // hitting someone out of their own attack is worth a little more
  const counter = es === ST.ATTACK && combo === 0 ? 115 : 100;
  const dmg = soft(s, e, m.dmg * FORMS[formOf(s, i)].dmgPct / 100 * SCALE[Math.min(combo, SCALE.length - 1)] / 100 * counter / 100 * stale(s, o, m) / 100 | 0);
  if (!isProj) s[o + P.CONTACT] = 1;
  if (m.tie) { s[e + P.FACE] = -dir; s[e + P.ARMOR] = 0; s[e + P.MV] = -1; return tie(s, i, m, combo, emit); }
  hurt(s, v, dmg, emit, m.w, y);
  if (counter > 100) emit && emit('counter', v, hx, y, 0);
  if (!m.mega) addMeter(s, i, m.dmg * 60 / 100 | 0);
  s[G.STOP] = Math.max(s[G.STOP], m.multi ? 4 : [5, 8, 11][m.w]);
  s[e + P.VX] = 0; s[e + P.MV] = -1; s[e + P.ARMOR] = 0;
  const wasAir = s[e + P.Y] > 0, down = m.kd || ((m.kdLast || last) && last);
  s[e + P.FACE] = -dir;
  if (wasAir || m.launch || down || s[e + P.HP] <= 0) {
    const jug = es === ST.AIRHIT ? s[e + P.JUG] + 1 : wasAir ? 2 : 1;
    setSt(s, e, ST.AIRHIT); s[e + P.JUG] = down && !m.launch ? 9 : jug;
    s[e + P.VY] = m.launch && !wasAir ? m.launch : down || s[e + P.HP] <= 0 ? 62 : Math.max(40, 78 - jug * 8);
    s[e + P.VX] = dir * (down ? 40 + (m.kb >> 2) : m.launch ? 14 : 18);
    if (s[e + P.Y] < 60) s[e + P.Y] = 60;
  } else if (m.dizzy && combo === 0) {
    setSt(s, e, ST.DIZZY); s[e + P.STUN] = m.dizzy; s[e + P.PUSH] = dir * m.kb;
    emit && emit('dizzy', v, s[e + P.X], 1700, 0);
  } else {
    const cr = es === ST.CROUCH || es === ST.HIT && s[e + P.CROUCHB];
    setSt(s, e, ST.HIT); s[e + P.CROUCHB] = cr ? 1 : 0; s[e + P.STUN] = m.hs - Math.min(6, combo); s[e + P.PUSH] = dir * m.kb;
  }
}
