// Ways for two phones to reach each other. All of them carry the same small messages (see netcode.js).
const ABC = 'ABCDEFGHJKLMNPRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(5)), (n) => ABC[n % ABC.length]).join('');
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').slice(0, 5).replace(/0/g, 'O').replace(/[^A-HJ-NPR-Z2-9]/g, '');
const wait = (p, ms, msg) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(msg)), ms))]);

/** Inside claude.ai: the page's own room. Reaches people the game has been shared with. */
export class RoomLink {
  static async open() { const use = globalThis.claude?.use; if (!use) return null; const room = await wait(use.call(globalThis.claude, 'room'), 15000, 'room').catch(() => null); return room ? new RoomLink(room) : null; }
  constructor(room) { this.room = room; this.kind = 'room'; this.waiting = []; this.off = room.onPeers(({ peers }) => { this.waiting = peers.filter((p) => !p.sameTab && p.presence && /^[A-Z2-9]{5}$/.test(p.presence.open || '')).map((p) => ({ code: p.presence.open, nick: p.presence.nick })).slice(0, 6); this.onwaiting?.(); }, () => { this.dead = true; this.onwaiting?.(); }); }
  announce(code, nick) { this.room.presence({ open: code || null, nick: code ? nick : null }).catch(() => {}); }
  async meet(code) {
    const r = await this.room.join('pf-' + code.toLowerCase()); const mine = () => r.peers().find((p) => p.sameTab)?.peer; for (let i = 0; i < 40 && !mine(); i++) await new Promise((k) => setTimeout(k, 100)); if (!mine()) { r.leave().catch(() => {}); throw new Error('room'); }
    const t = { id: mine(), send: (o) => { r.presence({ g: o }).catch(() => {}); }, close: () => { off(); r.leave().catch(() => {}); }, onmessage: null, onleave: null, slow: true };
    const seen = new Map(); const off = r.onPeers(({ peers, left }) => { for (const p of peers) if (!p.sameTab && p.presence.g && seen.get(p.peer) !== p.presence) { seen.set(p.peer, p.presence); t.onmessage?.(p.peer, p.presence.g); } for (const p of left) t.onleave?.(p.peer); }, () => t.onleave?.(null)); return t;
  }
}

/** On an ordinary website: phone to phone, introduced by a public PeerJS server. No account. */
export class PeerLink {
  static async open() { if (typeof RTCPeerConnection === 'undefined') return null; if (!globalThis.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('peerjs')); document.head.append(s); }).catch(() => {}); return globalThis.Peer ? new PeerLink() : null; }
  constructor() { this.kind = 'peer'; this.waiting = []; this.ready = this.setup(); }
  announce() {}
  /** Two phones find each other's address through STUN. Some mobile networks allow no direct way at all; then a relay (TURN) has to pass the messages on. PeerJS switched its free ones off, so the owner of the website can put one of their own in relay.json: a list of servers, or the address that hands out such a list. */
  async setup() {
    let more = []; try { let q = await (await wait(fetch('relay.json', { cache: 'no-cache' }), 4000, 'relay')).json(); if (typeof q.relay === 'string' && /^https:/.test(q.relay)) q = { relay: await (await wait(fetch(q.relay), 6000, 'relay')).json() }; if (Array.isArray(q.relay)) more = q.relay.filter((s) => s && s.urls).slice(0, 5); } catch { /* without a relay the direct way still works on most networks */ }
    this.relay = more.length > 0; return { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, ...more] } };
  }
  async make(id) { const o = globalThis.PARK_PEER || await this.ready; const p = id ? new globalThis.Peer(id, o) : new globalThis.Peer(o); return wait(new Promise((ok, no) => { p.on('open', () => ok(p)); p.on('error', (e) => no(new Error(e.type || 'peer'))); }), 12000, 'timeout').catch((e) => { p.destroy(); throw e; }); }
  async meet(code, host) {
    const ID = (c) => 'park-fighter-3-' + c.toLowerCase(), p = await this.make(host ? ID(code) : null); let conn = null; const t = { id: host ? 'host' : 'guest', onmessage: null, onleave: null, send: (o) => { if (conn?.open && (conn.dataChannel?.bufferedAmount ?? 0) < 16000) { try { conn.send(o); } catch { /* closing */ } } }, close: () => p.destroy() };
    const wire = (c) => { c.on('data', (d) => { if (c === conn) t.onmessage?.(host ? 'guest' : 'host', d); }); c.on('close', () => { if (c === conn) { if (host && !t.busy) conn = null; t.onleave?.(host ? 'guest' : 'host'); } }); };
    if (host) p.on('connection', (c) => { if (conn && conn.open) { c.on('open', () => c.close()); return; } conn = c; wire(c); });
    else { conn = p.connect(ID(code), { reliable: false, serialization: 'json' }); wire(conn); await wait(new Promise((ok, no) => { conn.on('open', ok); p.on('error', (e) => no(new Error(e.type || 'peer'))); }), 15000, 'timeout').catch((e) => { p.destroy(); throw e; }); }
    p.on('disconnected', () => { if (!p.destroyed && !conn) try { p.reconnect(); } catch { /* gone */ } }); return t;
  }
}

/** Two tabs of one browser. Used by the automated tests. */
export class TabLink {
  constructor() { this.kind = 'tab'; this.waiting = []; } announce() {}
  async meet(code) { const ch = new BroadcastChannel('pf-' + code), id = Math.random().toString(36).slice(2), t = { id, onmessage: null, onleave: null, send: (o) => ch.postMessage({ id, o }), close: () => ch.close() }; ch.onmessage = (e) => t.onmessage?.(e.data.id, e.data.o); return t; }
}

export async function openLink() { if (globalThis.PARK_NET === 'tab') return new TabLink(); return globalThis.claude?.use ? RoomLink.open() : PeerLink.open(); }
