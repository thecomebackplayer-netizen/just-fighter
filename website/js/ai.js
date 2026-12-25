// Computer opponent. It only ever presses buttons, like a person, and sees the fight late, like a person.
import { formOf, B, ST, G, P, J, N, N0, PH, pOff, jOff, METER_MAX, WALL } from './sim.js';
import { FORMS, moveOf } from './roster.js';

export const LEVELS = {
  easy:   { delay: 26, block: 0.28, punish: 0.2, think: 34, combo: 0.15, antiair: 0.1, tech: 0.05, mega: 0.35 },
  medium: { delay: 18, block: 0.58, punish: 0.55, think: 18, combo: 0.55, antiair: 0.35, tech: 0.25, mega: 0.7 },
  hard:   { delay: 13, block: 0.78, punish: 0.85, think: 9, combo: 0.9, antiair: 0.65, tech: 0.5, mega: 0.95 },
};

export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createAI(me, level = 'medium', seed = 1) {
  const L = LEVELS[level], rnd = rngFrom(seed), seen = [];
  let queue = [], wait = 0, guard = 0, guardLow = 0, lastThreat = -1, lastTech = -1, habit = -1, habitN = 0, was = 0, patience = 60;
  const pickW = (list) => { let t = 0; for (const [w] of list) t += w; let r = rnd() * t; for (const [w, v] of list) if ((r -= w) <= 0) return v; return list[0][1]; };

  return function think(s) {
    const o = pOff(me), e = pOff(1 - me), q = jOff(1 - me);
    seen.push({ st: s[e + P.ST], t: s[e + P.T], mv: s[e + P.MV], x: s[e + P.X], y: s[e + P.Y], f: s[G.F], jug: s[e + P.JUG], pj: s[q] ? s[q + J.X] : null, pv: s[q + J.VX] });
    if (seen.length > L.delay) seen.shift();
    if (s[G.PH] !== PH.FIGHT) { queue = []; return 0; }
    const v = seen[0], face = s[o + P.FACE], F = face > 0 ? B.R : B.L, K = F ^ 3;
    const st = s[o + P.ST], dist = Math.abs(s[e + P.X] - s[o + P.X]), ch = formOf(s, me);

    if (st === ST.THROWN && lastTech !== s[G.F] - s[o + P.T]) { lastTech = s[G.F] - s[o + P.T]; if (rnd() < L.tech) return B.G; }

    // keep a combo going
    if (st === ST.ATTACK && s[o + P.CONTACT] && queue.length === 0) {
      const m = moveOf(ch, s[o + P.MV]), hitIt = s[e + P.ST] === ST.HIT || s[e + P.ST] === ST.AIRHIT;
      if (hitIt && rnd() < L.combo * 0.25) {
        if (m.cancel && s[o + P.METER] >= METER_MAX && rnd() < L.mega * 0.4) return B.M;
        if (m.next && rnd() < 0.75) return s[G.F] & 1 ? (rnd() < 0.75 || !m.next.K ? B.P : B.K) : 0;
        if (m.cancel) queue = ch === 6 || ch === 9 || ch === 10 || ch === 12 ? [[0, 2], [B.S, 2]] : FORMS[ch].fs.su <= 15 || s[o + P.MV] > 1 ? [[F, 2], [F | B.S, 2]] : [[0, 2], [B.P, 2]]; // slow ones only fit after a big hit
      } else if (!hitIt && m.next && rnd() < 0.05) return pickW([[2, B.P], [1, B.K]]);
    }
    if (queue.length) {
      const a = queue[0]; const bits = a[0];
      if (--a[1] <= 0) queue.shift();
      return bits;
    }
    if (st === ST.ATTACK || st === ST.THROWING || st === ST.DOWN) return 0;

    // the moment a blocked attack lets go, hit back if they are still recovering
    const blocked = was === ST.BLOCK && st !== ST.BLOCK; was = st;
    if (blocked && s[e + P.ST] === ST.ATTACK && dist < 1500 && rnd() < L.punish) {
      const em = moveOf(formOf(s, 1 - me), s[e + P.MV]), left = em.su + em.ac + em.rc - s[e + P.T];
      guard = 0;
      if (left > 6 && s[e + P.T] >= em.su + em.ac) {
        const fast = FORMS[ch].fs;
        queue = dist < 1050 && left > 16 ? [[F, 1], [F | B.K, 2]] : dist < 1100 ? [[B.P, 2], [0, 8], [B.P, 2], [0, 8], [B.P, 2]] : left > fast.su && !fast.ward ? [[F, 1], [F | B.S, 2]] : [[F, 6], [B.K, 2]];
        return 0;
      }
    }

    // see an attack coming
    const threat = v.st === ST.ATTACK && v.mv >= 0;
    if (threat && lastThreat !== v.f - v.t) {
      lastThreat = v.f - v.t;
      const m = moveOf(formOf(s, 1 - me), v.mv);
      // notice habits: the more often a move is repeated, the better it gets answered
      const fam = v.mv < 3 ? 0 : v.mv; // a jab string is one habit
      if (fam === habit) habitN++; else if (habitN > 0) habitN--; else habit = fam;
      const late = Math.max(.35, Math.min(1, (m.su - L.delay + 3) / 9)), sure = late * (fam === habit ? Math.min(0.97, L.block + habitN * 0.12) : L.block), reads = fam === habit && habitN > 2;
      if (FORMS[ch].fs.ward && m.lvl !== 't' && m.su - L.delay > 1 && dist < (m.proj ? 3200 : m.rng + 500) && rnd() < sure * .3) { queue = [[0, Math.max(1, m.su - L.delay - 6 + (m.proj ? (dist - 900) / 90 | 0 : 0))], [F, 1], [F | B.S, 2]]; return 0; } // no
      if (reads && fam && m.lvl === 'h' && !m.proj && dist < 1300 && rnd() < L.punish * 0.6) { queue = [[B.D, 3], [B.D | (rnd() < 0.5 ? B.K : B.P), 2]]; return B.D; }
      if (reads && m.proj && dist > 1500 && rnd() < L.punish * 0.5) { queue = [[B.U | F, 5], [F, 8]]; return 0; }
      if (dist < (m.rng || 5000) + 700 + (m.adv | 0) * m.su && rnd() < sure) { guard = m.su + (m.ac || 4) + 8 - L.delay + 14; guardLow = m.lvl === 'l' ? (reads || rnd() < 0.85) : (m.lvl === 'h' ? rnd() < 0.3 : false); if (m.lvl === 't') { guard = 0; if (rnd() < (reads ? 0.92 : m.su > 15 ? L.block : 0.3)) { queue = rnd() < 0.5 ? [[B.U | K, 4]] : [[B.D, 16], [B.D | B.K, 2]]; return 0; } } }
    }
    if (v.pj !== null && Math.abs(v.pj - s[o + P.X]) < 1900 && (s[o + P.X] - v.pj) * v.pv > 0 && guard <= 0 && rnd() < 0.12) {
      if (rnd() < L.block) { guard = 22; guardLow = false; } else if (rnd() < 0.4) queue = [[B.U | F, 4]];
    }
    if (FORMS[ch].fs.ward && v.pj !== null && Math.abs(v.pj + v.pv * L.delay - s[o + P.X]) < 1300 && (s[o + P.X] - v.pj) * v.pv > 0 && guard <= 0 && rnd() < L.block * .10) { queue = [[F, 1], [F | B.S, 2]]; return 0; }
    if (guard > 0) { guard--; return K | (guardLow ? B.D : 0); }

    // someone who only jabs gets a patient wall, and an answer when the string is over
    if (habit === 0 && habitN > 4 && dist < 1500 && st !== ST.HIT && !(s[e + P.ST] === ST.ATTACK && s[e + P.MV] === 2 && s[e + P.T] > 18) && rnd() < L.block + .15) { if (v.st !== ST.HIT && v.st !== ST.AIRHIT && v.st !== ST.BLOCK && s[e + P.ST] !== ST.AIRHIT) { if (--patience > 0) return K; patience = 40 + (rnd() * 50 | 0); } }

    // punish something that just missed, or carry on a juggle
    const free = st === ST.IDLE || st === ST.CROUCH || st === ST.RUN;
    if (free) {
      if (ch === 6 && s[e + P.ST] === ST.DIZZY && s[e + P.STUN] > 10 && rnd() < L.combo * .5) { if (dist > 1050) return F; queue = s[o + P.METER] >= METER_MAX && rnd() < L.mega ? [[B.M, 2]] : [[F, 1], [F | B.K, 2]]; return 0; } // while they still see stars
      const falling = s[e + P.ST] === ST.AIRHIT && s[e + P.JUG] < 4;
      if (falling && dist < 1500 && rnd() < L.combo * 0.4) {
        if (dist > 1000) return F;
        queue = pickW([[3, [[B.P, 2], [0, 6], [B.P, 2]]], [2, [[B.K, 2]]], [ch === 10 ? 1 : ch === 12 || ch === 9 || ch === 6 ? 0 : 2, [[F, 1], [F | B.S, 2]]]]); return 0;
      }
      if (threat) {
        const m = moveOf(formOf(s, 1 - me), v.mv), left = m.su + m.ac + m.rc - v.t - (s[G.F] - v.f);
        if (left > 9 && v.t + s[G.F] - v.f > m.su + m.ac && rnd() < L.punish * 0.3) {
          if (s[o + P.METER] >= METER_MAX && rnd() < L.mega) { queue = [[B.M, 2]]; return 0; }
          if (dist < 1150) { queue = left > 17 ? [[F, 1], [F | B.K, 2]] : [[B.P, 2], [0, 8], [B.P, 2], [0, 8], [B.P, 2]]; return 0; }
          return F;
        }
      }
      if (v.y > 200 && dist < 1500 && rnd() < L.antiair * 0.12) { queue = ch === 5 ? [[F, 1], [F | B.S, 2]] : [[B.P, 2]]; return 0; }
    }
    if (!free) return K * (rnd() < L.block ? 1 : 0);
    if (--wait > 0) return 0;
    wait = 2 + (rnd() * L.think | 0);
    if (s[N0] && s[N0 + N.Y] < 2600) { const d = s[N0 + N.X] - s[o + P.X]; if (Math.abs(d) > 260 && Math.abs(d) < 2600 && rnd() < .25 + L.punish * .4) { queue = [[d > 0 ? B.R : B.L, 7]]; return 0; } } // food

    if (s[o + P.METER] >= METER_MAX && rnd() < L.mega * 0.25 && (ch === 4 ? dist > 1500 || s[e + P.ST] === ST.DOWN : dist < (ch === 0 || ch === 1 ? 4500 : ch === 5 ? 2900 : ch === 8 ? 2600 : ch === 12 ? 3400 : ch === 9 ? 2200 : 1900))) { queue = [[B.M, 2]]; return 0; }
    const hold = (b, n) => [[b, n + (rnd() * n | 0)]];
    const dash = (d) => [[d, 2], [0, 2], [d, 2]];
    const zoner = FORMS[ch].s.proj ? 1 : 0;
    const cornered = Math.abs(s[o + P.X]) > WALL - 700;
    if (dist > 2400) queue = pickW([[3 + (zoner ? 0 : 3), hold(F, 22)], [2, dash(F)], [zoner * 4, [[B.S, 2]]], [ch === 12 ? 2 : 0, [[F, 1], [F | B.S, 2]]], [1, [[B.U | F, 4]]], [0.8, hold(K, 10)]]);
    else if (dist > 1250) queue = pickW([[4, hold(F, 10)], [1.4, dash(F)], [zoner * 2, [[B.S, 2]]], [ch === 9 ? .2 : 2, [[F, 1], [F | B.S, 2]]], [1.4, [[B.U | F, 5], [0, 18], [rnd() < 0.5 ? B.K : B.P, 2]]], [1.2, [[B.K, 2]]], [cornered ? 0 : 1.6, hold(K, 9)], [ch === 2 || ch === 6 ? 2 : ch === 3 ? 1 : 0, [[B.S, 2]]]]);
    else queue = pickW([[4, [[B.P, 2], [0, 7], [B.P, 2], [0, 7], [rnd() < 0.6 ? B.P : B.K, 2]]], [2, [[B.K, 2]]], [1.5, [[F, 1], [F | B.K, 2]]], [1.8, [[B.D | B.P, 2]]], [1.3, [[B.D | B.K, 2]]], [1.8, [[B.G, 2]]], [ch === 12 ? .4 : ch === 9 ? .8 : 1.2, [[F, 1], [F | B.S, 2]]], [ch === 4 || ch === 2 || ch === 3 ? 1.4 : ch === 6 ? .8 : ch === 10 ? 1.3 : 0.3, [[B.S, 2]]], [cornered ? 0.4 : 1.3, dash(K)], [2.4, hold(K, 14)], [1, hold(K | B.D, 12)], [0.4, [[B.U | F, 4], [0, 16], [B.K, 2]]]]);
    return 0;
  };
}
