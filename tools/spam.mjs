// Checks that repeating one trick does not beat a competent opponent, and looks for endless combos.
import * as S from '../src/js/sim.js';
import { ROSTER } from '../src/js/roster.js';
import { createAI, rngFrom } from '../src/js/ai.js';
const { B, P, G, ST } = S, N = +process.argv[2] || 12;
const bots = {
  'special': (F) => [[B.S, 2], [0, 6]], 'fwd special': (F) => [[F, 1], [F | B.S, 2], [0, 5]], 'sweep': () => [[B.D, 1], [B.D | B.K, 2], [B.D, 8]],
  'low poke': () => [[B.D | B.P, 2], [B.D, 6]], 'launcher': (F) => [[F, 1], [F | B.K, 2], [F, 5]], 'jump kick': (F) => [[B.U | F, 4], [0, 20], [B.K, 2], [0, 14]],
  'throw': (F) => [[F, 10], [F | B.G, 2]], 'jab': (F) => [[F | B.P, 2], [F, 6]], 'kick': (F) => [[F, 4], [0, 1], [B.K, 2], [0, 5]],
};
const rows = [];
for (const [name, mk] of Object.entries(bots)) {
  const r = ROSTER.map((_, c) => { let w = 0, g = 0; for (let opp = 0; opp < ROSTER.length; opp++) for (let k = 0; k < N; k++) {
    const s = S.create(c, opp), ai = createAI(1, 'hard', k * 71 + opp * 13 + c); let q = [];
    while (s[G.PH] !== S.PH.END) { if (!q.length) q = mk(s[S.pOff(0) + P.FACE] > 0 ? B.R : B.L); const b = q[0][0]; if (--q[0][1] <= 0) q.shift(); S.step(s, b, ai(s)); }
    g++; if (s[G.WINNER] === 0) w++; } return Math.round(w / g * 100); });
  rows.push([name, r]);
}
console.log('win % of one-trick bots against the hard computer'.padEnd(14)); console.log(''.padEnd(14) + ROSTER.map((r) => r.short.padStart(8)).join(''));
for (const [n, r] of rows) console.log(n.padEnd(14) + r.map((x) => String(x).padStart(8)).join(''));
// combo search: random attack strings against a victim who never blocks; damage while they cannot act
const best = ROSTER.map(() => [0, 0, 0]); const rnd = rngFrom(7);
for (let c = 0; c < 6; c++) for (let k = 0; k < 2500; k++) {
  const s = S.create(c, (c + 1) % 6); while (s[G.PH] !== 1) S.step(s, 0, 0);
  s[S.pOff(0)] = 4200 - 650; s[S.pOff(1)] = k & 1 ? 4200 : 5200; if (k & 1) s[S.pOff(0)] = 0, s[S.pOff(1)] = 700; else s[S.pOff(0)] = 4500;
  s[S.pOff(1) + P.HP] = 1e6; s[S.pOff(0) + P.METER] = k & 2 ? 1000 : 0; let q = [], v = S.pOff(1);
  for (let f = 0; f < 500 && s[G.PH] === 1; f++) { if (!q.length) q = [[[0, 1 + (rnd() * 12 | 0)], [B.R, 1 + (rnd() * 8 | 0)]][rnd() * 2 | 0], [[B.P, B.K, B.R | B.K, B.S, B.R | B.S, B.D | B.P, B.D | B.K, B.M][rnd() * 8 | 0], 2]]; const b = q[0][0]; if (--q[0][1] <= 0) q.shift(); S.step(s, b, 0);
    if (s[v + P.COMBOD] > best[c][k & 2 ? 1 : 0]) { best[c][k & 2 ? 1 : 0] = s[v + P.COMBOD]; } if (s[v + P.COMBO] > best[c][2]) best[c][2] = s[v + P.COMBO]; }
}
console.log('longest combos found (damage without mega, with mega, most hits; health is about 1800)'); ROSTER.forEach((r, i) => console.log(' ', r.short.padEnd(9), best[i].join('  ')));
