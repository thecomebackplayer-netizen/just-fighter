// node --test test/lessons.test.mjs: every practice lesson can be solved by doing what it says, with every fighter
import test from 'node:test'; import assert from 'node:assert'; import * as S from '../src/js/sim.js'; import { Lessons, LESSONS, comboMove } from '../src/js/lessons.js'; import { ROSTER } from '../src/js/roster.js';
const { B, G, P, PH, pOff } = S;
const press = (b, hold = 0) => (t) => (t % 60 < 2 ? b | hold : hold);
const string = (gap) => (t) => { const k = t % 90; return k < gap * 3 && k % gap < 2 ? B.P : 0; };
/** what a person would do for each lesson, standing left of the partner: [distance to stand at, input by time] */
const HOW = [[3000, () => B.R], [950, string(11)], [1000, press(B.K)], [900, press(B.K, B.D)], [1000, () => B.L], [900, press(B.G)], [1100, press(B.S)], [1100, (t) => (t % 70 < 2 ? B.R | B.S : 0)],
  [900, (t, c) => { const k = t % 110; return k < 2 ? B.K : k > 11 && k < 14 ? (comboMove(c) === 's' ? B.S : B.R | B.S) : 0; }], [1500, press(B.M)]];
for (let c = 0; c < ROSTER.length; c++) test(ROSTER[c].name + ' can do all lessons', () => {
  const s = S.create(c, (c + 4) % ROSTER.length, 0), l = new Lessons(c, () => {}); let t = 0, was = -1, long = 0;
  for (let f = 0; f < 60 * 240 && !l.over; f++) {
    if (l.at !== was) { was = l.at; t = -50; }
    const o = pOff(0), e = pOff(1); let a = 0; const [d, how] = HOW[l.at];
    if (s[G.PH] === PH.FIGHT) {
      t++; if (t < 0) { s[o + P.X] = -d / 2 | 0; s[e + P.X] = d / 2 | 0; } else a = how(t, ROSTER[c]);
      if (t % 330 === 329) t = -50;
      s[G.CLOCK] = 3600; if (s[e + P.HP] < 900) s[e + P.HP] = 1800; s[o + P.HP] = 1800;
    }
    const ev = []; S.step(s, a, s[G.PH] === PH.FIGHT ? l.foe(s) : 0, ev); if (s[G.PH] === PH.FIGHT) l.step(s, ev); long = f;
  }
  assert.ok(l.over, `stuck at lesson ${l.at + 1}: ${LESSONS[l.at]?.text}`); assert.ok(long < 60 * 200);
});
