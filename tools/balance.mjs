// Plays thousands of computer-versus-computer matches and prints the win table.
//   node tools/balance.mjs [matches per pairing] [level]
import * as S from '../src/js/sim.js';
import { ROSTER, MOVE_KEYS } from '../src/js/roster.js';
import { createAI } from '../src/js/ai.js';
const N = +process.argv[2] || 100, level = process.argv[3] || 'hard', n = ROSTER.length;
const W = Array.from({ length: n }, () => Array(n).fill(0));
let len = 0, rounds = 0, time = 0, games = 0, p1 = 0, dec = 0, best = 0, bestBy = '', blocks = 0, hits = 0;
const use = ROSTER.map(() => ({})), dmgBy = ROSTER.map(() => ({}));
for (let a = 0; a < n; a++) for (let b = a; b < n; b++) for (let k = 0; k < N; k++) {
  const flip = k & 1, c = flip ? [b, a] : [a, b], s = S.create(...c), ai = [createAI(0, level, k * 991 + a * 37 + b), createAI(1, level, k * 577 + a + b * 91 + 5)];
  const ev = [];
  while (s[S.G.PH] !== S.PH.END) {
    ev.length = 0;
    const i0 = ai[0](s), i1 = ai[1](s); S.step(s, i0, i1, ev);
    for (const e of ev) {
      if (e.type === 'ko') { rounds++; len += S.ROUND_FRAMES - s[S.G.CLOCK]; } if (e.type === 'time') { time++; rounds++; len += S.ROUND_FRAMES; }
      if (e.type === 'block') blocks++;
      if (e.type === 'hit') { hits++; const q = S.pOff(1 - e.p), mv = s[q + S.P.MV]; const d = s[S.pOff(e.p) + S.P.COMBOD]; if (d > best) { best = d; bestBy = c[1 - e.p] + ' ' + s[S.pOff(e.p) + S.P.COMBO] + ' hits'; } const key = mv >= 0 ? MOVE_KEYS[mv] : 'proj/throw'; dmgBy[c[1 - e.p]][key] = (dmgBy[c[1 - e.p]][key] | 0) + 1; }
      if (['swing', 'special', 'mega'].includes(e.type)) { const key = MOVE_KEYS[s[S.pOff(e.p) + S.P.MV]]; use[c[e.p]][key] = (use[c[e.p]][key] | 0) + 1; }
    }
  }
  games++;
  const w = s[S.G.WINNER]; if (w === 2) { W[a][b] += .5; W[b][a] += .5; continue; }
  dec++; if (w === 0) p1++;
  const wc = c[w], lc = c[1 - w]; if (a !== b) W[wc][lc]++;
}
console.log(level, 'games', games, 'avg round s', (len / rounds / 60).toFixed(1), 'timeouts', (time / rounds * 100).toFixed(1) + '%', 'P1 side wins', (p1 / dec * 100).toFixed(1) + '%', 'best combo dmg', best, 'by', bestBy, 'hit:block', (hits / blocks).toFixed(2));
console.log(''.padEnd(10) + ROSTER.map((r) => r.short.padStart(8)).join('') + '   total');
for (let a = 0; a < n; a++) { let t = 0; const row = W[a].map((w, b) => { if (a === b) return '   -'; t += w / N; return (w / N * 100).toFixed(0); }); console.log(ROSTER[a].short.padEnd(10) + row.map((x) => x.padStart(8)).join('') + (t / (n - 1) * 100).toFixed(1).padStart(8)); }
if (process.argv[4]) for (let a = 0; a < n; a++) console.log(ROSTER[a].short, 'hits/uses', MOVE_KEYS.map((k) => k + ':' + (dmgBy[a][k] | 0) + '/' + (use[a][k] | 0)).join(' '), 'other', dmgBy[a]['proj/throw']);
