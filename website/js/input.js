// Touch stick and buttons, keyboard and gamepad, all turned into the same nine button bits.
import { B } from './sim.js';
const KEYS = [{ KeyA: B.L, KeyD: B.R, KeyW: B.U, KeyS: B.D, KeyJ: B.P, KeyK: B.K, KeyL: B.G, KeyI: B.S, KeyO: B.M, Space: B.U }, { ArrowLeft: B.L, ArrowRight: B.R, ArrowUp: B.U, ArrowDown: B.D, Numpad1: B.P, Numpad2: B.K, Numpad3: B.G, Numpad5: B.S, Numpad6: B.M, Comma: B.P, Period: B.K, Slash: B.G, Semicolon: B.S, Quote: B.M }];
export class Input {
  /** toLocal turns a screen point into game coordinates (the game may be turned sideways) */
  constructor(root, stick, buttons, toLocal) {
    this.touch = 0; this.taps = 0; this.key = [0, 0]; this.enabled = false; this.stick = stick; this.knob = stick.firstElementChild; this.buttons = buttons; this.toLocal = toLocal; this.ptr = new Map(); this.used = false; const o = { passive: false };
    root.addEventListener('pointerdown', (e) => this.down(e), o); root.addEventListener('pointermove', (e) => this.move(e), o); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(n, (e) => this.up(e), o);
    root.addEventListener('contextmenu', (e) => e.preventDefault()); for (const n of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) root.addEventListener(n, (e) => { if (this.enabled && e.cancelable && !e.target.closest('button:not(.act)')) e.preventDefault(); }, o);
    addEventListener('keydown', (e) => this.k(e, 1)); addEventListener('keyup', (e) => this.k(e, 0)); addEventListener('blur', () => this.clear());
  }
  k(e, d) { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; KEYS.forEach((m, i) => { if (m[e.code]) { if (d) { this.key[i] |= m[e.code]; if (!e.repeat) this.kt = (this.kt || [0, 0]), this.kt[i] |= m[e.code]; } else this.key[i] &= ~m[e.code]; if (this.enabled) e.preventDefault(); } }); }
  clear() { this.ptr.clear(); this.key = [0, 0]; this.touch = this.taps = 0; this.kt = [0, 0]; this.draw(); }
  hit(x, y) { for (const b of this.buttons) { const r = b.box || (b.box = { x: 0, y: 0, r: 0 }); if (Math.hypot(x - r.x, y - r.y) < r.r * 1.18 && !b.el.hidden) return b; } return null; }
  /** call after any layout change */
  measure(local) { for (const b of this.buttons) b.box = local(b.el); }
  down(e) { if (!this.enabled || e.target.closest('button:not(.act)') || (e.pointerType === 'mouse' && e.button)) return; const [x, y, w] = this.toLocal(e.clientX, e.clientY); this.used = true; e.preventDefault(); const b = this.hit(x, y); if (b) this.ptr.set(e.pointerId, { b }); else if (x < w * .5 && ![...this.ptr.values()].some((p) => p.s)) { this.ptr.set(e.pointerId, { s: 1, ox: x, oy: y, x, y }); } else return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* fine */ } this.calc(); }
  move(e) { const p = this.ptr.get(e.pointerId); if (!p) return; const [x, y] = this.toLocal(e.clientX, e.clientY); if (p.s) { p.x = x; p.y = y; const R = 58, d = Math.hypot(x - p.ox, y - p.oy); if (d > R) { p.ox = x - (x - p.ox) * R / d; p.oy = y - (y - p.oy) * R / d; } } else { const b = this.hit(x, y); if (b) p.b = b; } this.calc(); }
  up(e) { if (this.ptr.delete(e.pointerId)) this.calc(); }
  calc() {
    let v = 0; for (const p of this.ptr.values()) { if (p.b) v |= p.b.bit; else { const dx = p.x - p.ox, dy = p.y - p.oy, d = Math.hypot(dx, dy); if (d > 15) { const a = Math.abs(Math.atan2(dy, dx)) * 180 / Math.PI; if (dy < 0 && a > 48 && a < 132) { if (d > 26) v |= B.U; } if (dy > 0 && a > 36 && a < 144) v |= B.D; if (a < 66) v |= B.R; else if (a > 114) v |= B.L; } } }
    this.taps |= v & ~this.touch; this.touch = v; this.draw();
  }
  draw() { const s = [...this.ptr.values()].find((p) => p.s); this.stick.classList.toggle('live', !!s); if (s) { this.stick.style.transform = `translate(${s.ox}px,${s.oy}px)`; this.knob.style.transform = `translate(${s.x - s.ox}px,${s.y - s.oy}px)`; } else { this.stick.style.transform = ''; this.knob.style.transform = ''; } for (const b of this.buttons) b.el.classList.toggle('on', !!(this.touch & b.bit)); }
  pad(i) { const g = navigator.getGamepads?.()[i]; if (!g) return 0; const b = (n) => g.buttons[n]?.pressed; let v = 0; if (g.axes[0] < -.4 || b(14)) v |= B.L; if (g.axes[0] > .4 || b(15)) v |= B.R; if (g.axes[1] < -.6 || b(12)) v |= B.U; if (g.axes[1] > .5 || b(13)) v |= B.D; if (b(2)) v |= B.P; if (b(0)) v |= B.K; if (b(1)) v |= B.G; if (b(3)) v |= B.S; if (b(5) || b(7)) v |= B.M; return v; }
  /** read once per game frame; a tap shorter than a frame still counts */
  read(i = 0, both = false) { const kt = this.kt || (this.kt = [0, 0]); let v = this.key[i] | kt[i] | this.pad(i); kt[i] = 0; if (i === 0) { v |= this.touch | this.taps; this.taps = 0; if (!both) { v |= this.key[1] | kt[1]; kt[1] = 0; } } return v; }
}
