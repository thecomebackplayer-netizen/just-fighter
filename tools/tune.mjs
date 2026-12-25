// Suggests damage and health numbers that bring every fighter close to 50% wins on medium and hard at once.
//   node tools/tune.mjs [rounds of tuning] [matches per pairing]     prints numbers, changes no file
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as S from '../src/js/sim.js'; import { ROSTER } from '../src/js/roster.js'; import { createAI } from '../src/js/ai.js';
const n = ROSTER.length;
if (!isMainThread) {
  const { level, N, nums, part, seed } = workerData, win = Array(n).fill(0), all = Array(n).fill(0); let i = 0;
  nums.forEach(([hp, d], c) => { ROSTER[c].hp = hp; ROSTER[c].dmgPct = d; });
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let k = 0; k < N; k++) {
    if (i++ % 2 !== part) continue; const c = k & 1 ? [b, a] : [a, b], s = S.create(...c), q = seed + k * 991 + a * 37 + b, ai = [createAI(0, level, q), createAI(1, level, q * 7 + 5)];
    while (s[S.G.PH] !== S.PH.END) S.step(s, ai[0](s), ai[1](s)); const w = s[S.G.WINNER]; all[a]++; all[b]++; if (w === 2) { win[a] += .5; win[b] += .5; } else win[c[w]]++;
  }
  parentPort.postMessage({ win, all });
} else {
  const T = +process.argv[2] || 5, N = +process.argv[3] || 30; let nums = ROSTER.map((r) => [r.hp, r.dmgPct]);
  const rates = async (level, seed) => { const p = await Promise.all([0, 1].map((part) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { level, N, nums, part, seed } }); w.on('message', ok); w.on('error', no); }))); return ROSTER.map((_, c) => (p[0].win[c] + p[1].win[c]) / (p[0].all[c] + p[1].all[c]) * 100); };
  for (let t = 0; t < T; t++) {
    const [m, h] = await Promise.all([rates('medium', t * 7919), rates('hard', t * 104729)]);
    console.log('round', t + 1); ROSTER.forEach((r, c) => console.log('  ' + r.name.padEnd(7), 'health', nums[c][0], 'damage', nums[c][1], ' medium', m[c].toFixed(0) + '%', 'hard', h[c].toFixed(0) + '%'));
    if (t < T - 1) nums = nums.map(([hp, d], c) => { const off = 50 - (m[c] + h[c]) / 2; return [Math.max(1700, Math.min(2050, Math.round((hp + off * 3.2) / 10) * 10)), Math.max(84, Math.min(122, Math.round(d + off * .32)))]; });
  }
}
