// Two sessions over a bad network must stay identical, and junk must be ignored.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Session, parse, PROTO, cleanNick } from '../src/js/netcode.js'; import * as S from '../src/js/sim.js'; import { createAI, rngFrom } from '../src/js/ai.js';
import { cleanCode, newCode } from '../src/js/transports.js';

function pair(lat, jit, loss, seed, every = 1) { // a pretend network with its own clock
  const r = rngFrom(seed), q = []; const net = { now: 0, run() { net.now++; const due = q.filter((m) => m.at <= net.now); for (const m of due) { q.splice(q.indexOf(m), 1); m.to.onmessage?.(m.from, m.o); } } };
  const mk = (id) => ({ id, onmessage: null, onleave: null, close() {}, send(o) { if (r() < loss) return; q.push({ at: net.now + lat + (r() * jit | 0), to: this.other, from: id, o: JSON.parse(JSON.stringify(o)) }); } }); const a = mk('a'), b = mk('b'); a.other = b; b.other = a; return [a, b, net, every];
}
function play(lat, jit, loss, seed, every, skew = 0) {
  const [ta, tb, net] = pair(lat, jit, loss, seed), A = new Session(ta, { host: true, nick: 'A', fighters: 13 }), B = new Session(tb, { host: false, nick: 'B', fighters: 13 }); clearInterval(A.timer); clearInterval(B.timer);
  A.choose(seed % 13); B.choose((seed * 5 + 1) % 13); A.lock(); B.lock(); const ai = [createAI(0, 'hard', seed), createAI(1, 'hard', seed + 9)]; let fin = null, stalls = 0, total = 0;
  for (let i = 0; i < 40000; i++) { net.run(); [[A, 0], [B, 1]].forEach(([X, k]) => { if (skew && k && i % skew === 0) return; if (X.rb) { total++; if (!X.rb.tick(ai[k](X.rb.s), () => {})) stalls++; } if (i % every === 0) X.pump(); }); if (A.rb?.desync || B.rb?.desync) assert.fail('out of step at ' + A.rb.f); if (A.rb?.finished() && B.rb?.finished()) { fin = [A, B]; break; } }
  assert.ok(fin, 'match finished'); assert.equal(A.rb.s[S.G.WINNER], B.rb.s[S.G.WINNER]); assert.equal(A.rb.s[S.G.W0], B.rb.s[S.G.W0]); assert.ok(A.rb.lastHash > 600); const h = Math.min(A.rb.lastHash, B.rb.lastHash); assert.equal(A.rb.hashes.get(h), B.rb.hashes.get(h)); return { stalls: stalls / total, rew: A.rb.maxRewind };
}
test('good connection', () => { const r = play(2, 1, 0, 1, 1); assert.ok(r.stalls < .01, 'stalls ' + r.stalls); });
test('mobile connection: 80 ms, jitter, 5% loss', () => { const r = play(5, 3, .05, 2, 1); assert.ok(r.stalls < .02, 'stalls ' + r.stalls); });
test('room connection: 30 messages a second, 100 ms', () => { const r = play(6, 3, 0, 3, 2); assert.ok(r.stalls < .03, 'stalls ' + r.stalls); });
test('awful connection still agrees', () => { play(11, 8, .2, 4, 2); });
test('one phone runs slower', () => { const r = play(4, 2, .02, 5, 1, 20); assert.ok(r.stalls < .2); });
test('the fight is repeatable', () => { const run = () => { const s = S.create(2, 4), r = rngFrom(5); for (let i = 0; i < 9000; i++) S.step(s, r() * 512, r() * 512); return S.hash(s); }; assert.equal(run(), run()); });
test('random mashing never breaks the state', () => { const r = rngFrom(99); for (let g = 0; g < 60; g++) { const s = S.create(g % 10, (g * 7 + 3) % 10); for (let i = 0; i < 24000 && s[1] !== 3; i++) { S.step(s, r() * 512, r() * 512); for (let p = 0; p < 2; p++) { const o = S.pOff(p); assert.ok(Math.abs(s[o]) <= S.WALL && s[o + S.P.Y] >= 0 && s[o + S.P.Y] < 6000 && s[o + S.P.HP] >= 0 && s[o + S.P.METER] <= 1000 && s[o + S.P.ST] <= 20, 'state ' + [...s.slice(o, o + 32)]); } } assert.equal(s[1], 3); } });
test('mirror fairness: swapping sides swaps the winner', () => { const r = rngFrom(3); let same = 0, n = 0; for (let g = 0; g < 40; g++) { const a = S.create(0, 3), b = S.create(3, 0), flip = (x) => (x & ~3) | (x & 1) << 1 | (x & 2) >> 1; let i = 0, j = 0; for (let k = 0; k < 14000 && a[1] !== 3; k++) { if (k % 5 === 0) { i = r() * 512 | 0; j = r() * 512 | 0; } S.step(a, i, j); S.step(b, flip(j), flip(i)); } n++; if (a[S.G.W0] === b[S.G.W1] && a[S.G.W1] === b[S.G.W0]) same++; } assert.equal(same, n); });
test('junk from the other side is dropped', () => {
  const ok = { v: PROTO, n: 1, c: 0, r: 0, m: 0, k: 'x' }; assert.ok(parse(ok, 6));
  for (const bad of [null, 1, 'x', [], {}, { ...ok, v: 1 }, { ...ok, c: 99 }, { ...ok, c: 1.5 }, { ...ok, n: '1' }, { ...ok, f: 1 }, { ...ok, f: 1, b: 0, a: 0, d: 0, i: 'zz' }, { ...ok, f: 1, b: 0, a: 0, d: 0, i: '<b' }, { ...ok, f: 1, b: -1, a: 0, d: 0, i: '' }, { ...ok, f: 1, b: 0, a: 0, d: 0, i: '0'.repeat(9000) }, { ...ok, f: NaN }]) assert.equal(parse(bad, 6), null, JSON.stringify(bad)?.slice(0, 80));
  assert.equal(cleanNick('<img src=x onerror=1>'), 'img srcx onerr'); assert.equal(cleanNick('Čedo Šmit'), 'Čedo Šmit'); assert.equal(cleanNick({ a: 1 }), '');
});
test('a third person cannot take over a seat', () => { const [ta] = pair(0, 0, 0, 1), A = new Session(ta, { host: true, nick: 'A', fighters: 13 }); clearInterval(A.timer); const m = (k, n) => ({ v: PROTO, n, s: 5, k, h: 0, c: 1, r: 0, m: 0 }); A.hear('b', m('Bo', 1)); A.hear('c', m('Cy', 9)); assert.equal(A.them.nick, 'Bo'); assert.equal(A.peer, 'b'); });
test('the place chosen by the host travels, and nonsense becomes the park', () => { const [ta, tb, net] = pair(1, 0, 0, 1), A = new Session(ta, { host: true, nick: 'A', fighters: 13 }), B = new Session(tb, { host: false, nick: 'B', fighters: 13 }); clearInterval(A.timer); clearInterval(B.timer); for (const g of [3, 8, 0]) { A.place(g); for (let i = 0; i < 6; i++) { net.run(); A.pump(); B.pump(); } assert.equal(B.them.map, g); } const ok = { v: PROTO, n: 1, c: 0, r: 0, m: 0, k: 'x' }; for (const g of [-1, 10, 1.5, '3', null, {}]) assert.equal(parse({ ...ok, g }, 6).map, 0); });
test('codes', () => { for (let i = 0; i < 500; i++) { const c = newCode(); assert.equal(cleanCode(c), c); assert.equal(cleanCode(' ' + c.toLowerCase() + '-'), c); } });
