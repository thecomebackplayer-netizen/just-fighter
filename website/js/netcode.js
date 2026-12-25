// Keeps two phones in step. Each side runs the whole fight itself and only button presses travel.
// If the friend's presses arrive late we guess, then quietly rewind and replay when the truth arrives.
import * as S from './sim.js';

export const PROTO = 10;
const DELAY = 2, MAX_AHEAD = 14, KEEP = 128, HASH_EVERY = 30;

export class Rollback {
  constructor(me, c0, c1, snacks = true) {
    this.me = me; this.s = S.create(c0, c1, snacks); this.f = 0; this.in = [new Map(), new Map()]; this.got = 0; // got: how many of the friend's frames we have, without gaps
    for (let i = 0; i < DELAY; i++) this.in[me].set(i, 0); this.sent = DELAY; this.acked = 0; this.saved = new Map(); this.used = new Map(); this.redo = Infinity; this.hashes = new Map(); this.theirHash = null; this.desync = false; this.seen = new Map(); this.lead = 0; this.theirLead = 0; this.cool = 0; this.rewinds = 0; this.maxRewind = 0;
  }
  guess(f) { const m = this.in[1 - this.me]; return f < this.got ? m.get(f) : this.got > 0 ? m.get(this.got - 1) & ~(S.B.P | S.B.K | S.B.G | S.B.S | S.B.M) | 0 : 0; }
  /** friend's presses, starting at frame b */
  receive(b, list) {
    for (let k = 0; k < list.length; k++) { const f = b + k; if (f !== this.got || f > this.f + 240) continue; this.in[1 - this.me].set(f, list[k]); this.got++; if (f < this.f && this.used.get(f) !== list[k]) this.redo = Math.min(this.redo, f); }
  }
  ack(n) { if (n > this.acked && n <= this.sent) this.acked = n; }
  outgoing() { const l = []; for (let f = this.acked; f < this.sent; f++) l.push(this.in[this.me].get(f)); return { b: this.acked, l }; }
  one(f, ev) { const g = this.guess(f), mine = this.in[this.me].get(f) | 0; this.used.set(f, g); this.saved.set(f, S.clone(this.s)); this.me === 0 ? S.step(this.s, mine, g, ev) : S.step(this.s, g, mine, ev); }
  /** returns false when we must wait for the friend */
  tick(bits, onEvent) {
    const fire = (ev) => { for (const e of ev) { const k = e.f + e.type + e.p; if (this.seen.has(k) || e.f < this.f - 14) continue; this.seen.set(k, e.f); onEvent(e, this.s); } };
    if (this.redo < this.f) { const from = this.redo, to = this.f; this.rewinds++; this.maxRewind = Math.max(this.maxRewind, to - from); this.s = this.saved.get(from); for (let f = from; f < to; f++) { const ev = []; this.one(f, ev); fire(ev); } }
    this.redo = Infinity; this.check();
    if (this.f - this.got >= MAX_AHEAD) return false;
    // the side that is ahead waits a frame now and then
    if (this.cool > 0) this.cool--; else if ((this.lead - this.theirLead) / 2 > 1.2) { this.cool = 8; return true; }
    this.in[this.me].set(this.f + DELAY, bits & S.INPUT_MASK); this.sent = this.f + DELAY + 1;
    const ev = []; this.one(this.f, ev); this.f++; fire(ev);
    if (this.f % 64 === 0) { const old = this.f - KEEP; for (const m of [this.saved, this.used]) for (const k of m.keys()) if (k < old) m.delete(k); for (const m of this.in) for (const k of m.keys()) if (k < old && k < this.acked) m.delete(k); for (const [k, f] of this.seen) if (f < old) this.seen.delete(k); for (const k of this.hashes.keys()) if (k < this.f - 900) this.hashes.delete(k); }
    return true;
  }
  /** compare fingerprints of moments both sides are sure about */
  check() {
    const sure = Math.min(this.got, this.f); for (let h = (this.lastHash || 0) + HASH_EVERY; h <= sure - 1; h += HASH_EVERY) { const st = this.saved.get(h); if (st) this.hashes.set(h, S.hash(st)); this.lastHash = h; }
    if (this.theirHash) { const mine = this.hashes.get(this.theirHash[0]); if (mine !== undefined && mine !== this.theirHash[1]) this.desync = true; }
  }
  myHash() { return this.lastHash && this.hashes.has(this.lastHash) ? [this.lastHash, this.hashes.get(this.lastHash)] : null; }
  /** the result only counts once every press that led to it has arrived */
  finished() { if (this.s[S.G.PH] !== S.PH.END || this.redo < this.f) return false; const st = this.saved.get(Math.min(this.got, this.f - 1)); return !!st && st[S.G.PH] === S.PH.END; }
}

const enc = (l) => l.map((n) => n.toString(36).padStart(2, '0')).join('');
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
export const cleanNick = (v) => String(typeof v === 'string' ? v : '').normalize('NFC').replace(/[^\p{L}\p{N} ._!?-]/gu, '').trim().slice(0, 14);

/** Everything a friend's device sends goes through here. Anything unexpected is thrown away. */
export function parse(o, fighters) {
  if (!o || typeof o !== 'object' || o.v !== PROTO || !int(o.n, 0, 1e9) || !int(o.c, -1, fighters - 1) || !int(o.r, 0, 9999) || !int(o.m, 0, 9999)) return null;
  const m = { v: PROTO, n: o.n, c: o.c, r: o.r, m: o.m, nick: cleanNick(o.k), map: int(o.g, 0, 9) ? o.g : 0, host: o.h === 1, shout: int(o.q, 0, 1e6) ? o.q : 0, with: typeof o.w === 'string' ? o.w.slice(0, 64) : '', bye: o.x === 1, sid: int(o.s, 0, 2 ** 31) ? o.s : 0, pt: int(o.pt, 0, 1e12) ? o.pt : 0, pe: int(o.pe, 0, 1e12) ? o.pe : 0, play: null };
  if (o.f !== undefined) {
    if (!int(o.f, 0, 1e7) || !int(o.b, 0, 1e7) || !int(o.a, 0, 1e7) || !int(o.d, -600, 600) || typeof o.i !== 'string' || o.i.length > 600 || o.i.length % 2 || !/^[0-9a-z]*$/.test(o.i)) return null;
    const l = []; for (let i = 0; i < o.i.length; i += 2) { const n = parseInt(o.i.slice(i, i + 2), 36); if (n > S.INPUT_MASK) return null; l.push(n); }
    m.play = { f: o.f, b: o.b, a: o.a, d: o.d, l, h: Array.isArray(o.z) && int(o.z[0], 0, 1e7) && int(o.z[1], 0, 4294967295) ? [o.z[0], o.z[1]] : null };
  }
  return m;
}

/**
 * One meeting between two players, over any transport that can send a small object:
 *   transport = { id, send(obj), onmessage(peer, obj), onleave(peer), close() }
 * Calls back: onchange() when something visible changed, onstart(rollback, me), onlost(reason).
 */
export class Session {
  constructor(transport, { host, nick, fighters }) {
    Object.assign(this, { t: transport, host, nick: cleanNick(nick) || 'Player', fighters, n: 0, char: -1, ready: 0, match: 0, peer: null, them: null, rb: null, ping: 0, lastSeen: 0, dead: false, map: 0, shouts: 0, said: 0, sid: (Math.random() * 2 ** 31) | 0, score: [0, 0] });
    transport.onmessage = (p, o) => this.hear(p, o); transport.onleave = (p) => { if (p === this.peer) this.lost('left'); }; this.timer = setInterval(() => this.pump(), 100); this.pump();
  }
  get me() { return this.host ? 0 : 1; }
  hear(p, raw) {
    if (this.dead) return; const m = parse(raw, this.fighters); if (!m || m.host === this.host) return; // two hosts or two guests ignore each other
    if (this.peer === null) { if (m.bye) return; if (!this.host && m.with && m.with !== this.t.id) { this.busy = true; this.onchange?.(); return; } if (this.host || m.with === this.t.id) this.peer = p; else return; }
    if (p !== this.peer) return; const old = this.them; if (old && old.sid === m.sid && m.n <= old.n) return; if (old && old.sid !== m.sid && this.rb) return this.lost('left');
    this.them = m; this.lastSeen = performance.now(); if (m.bye) return this.lost('left'); if (m.pe) this.ping = this.ping ? this.ping * .8 + (nowMs() - m.pe) * .2 : nowMs() - m.pe; this.echo = m.pt;
    if (this.rb && m.m === this.match && m.play) { const r = this.rb, q = m.play; r.receive(q.b, q.l); r.ack(q.a); r.lead = r.f - q.f; r.theirLead = q.d; if (q.h) r.theirHash = q.h; }
    if (!old || old.c !== m.c || old.r !== m.r || old.nick !== m.nick || old.map !== m.map) this.onchange?.(); if (old && m.shout > old.shout) this.onshout?.(m.shout % 10); this.begin();
  }
  begin() { const m = this.them; if (!m || this.rb || this.char < 0 || m.c < 0 || this.ready !== this.match + 1 || m.r < this.match + 1) return; this.match++; this.rb = new Rollback(this.me, this.host ? this.char : m.c, this.host ? m.c : this.char, (this.host ? this.map : m.map) < 5); this.onstart?.(this.rb, this.me); this.pump(); }
  /** one of the ready-made shouts, never free text: the number counts up by ten and its last digit says which one */
  shout(k) { this.said = ((this.said / 10 | 0) + 1) * 10 + k; this.pump(); }
  choose(c) { this.char = c; this.pump(); this.onchange?.(); }
  /** the host picks the place, and whether snacks fall: 5 is added when they do not */
  place(g) { this.map = g; this.pump(); this.onchange?.(); }
  lock() { this.ready = this.match + 1; this.pump(); this.onchange?.(); this.begin(); }
  unlock() { if (!this.rb) { this.ready = this.match; this.pump(); this.onchange?.(); } }
  endMatch() { this.rb = null; }
  pump() {
    if (this.dead) return; const o = { v: PROTO, n: ++this.n, s: this.sid, k: this.nick, h: this.host ? 1 : 0, w: this.peer && this.host ? this.peer : '', c: this.char, g: this.map, r: this.ready, m: this.match, q: this.said, pt: nowMs(), pe: this.echo || 0 };
    const r = this.rb || this.lastRb; if (r) { const q = r.outgoing(); o.f = r.f; o.b = q.b; o.i = enc(q.l.slice(0, 200)); o.a = r.got; o.d = Math.max(-600, Math.min(600, r.lead)); const z = r.myHash(); if (z) o.z = z; } if (this.rb) this.lastRb = this.rb;
    this.t.send(o); if (this.peer && performance.now() - this.lastSeen > 12000) this.lost('silent');
  }
  get quiet() { return this.peer ? performance.now() - this.lastSeen : 0; }
  lost(why) { if (this.dead) return; this.close(); this.onlost?.(why); }
  close() { if (this.dead) return; this.t.send({ v: PROTO, n: ++this.n, s: this.sid, k: this.nick, h: this.host ? 1 : 0, w: this.peer && this.host ? this.peer : '', c: this.char, r: this.ready, m: this.match, x: 1 }); this.dead = true; clearInterval(this.timer); setTimeout(() => this.t.close(), 250); }
}
const nowMs = () => Math.round(performance.timeOrigin % 1e9 + performance.now());
