// The last seconds of a fight, kept on a short tape and shown again in slow motion from the front row.
// Only pictures: the fight itself is already over when this runs.
import { G, P, ST, J, pOff, jOff, clone, formOf } from './sim.js'; import { FORMS, moveOf } from './roster.js';
const KEEP = 420, PLAIN = { P: 'A quick tap', K: 'A good old kick', G: 'A friendly hug, thrown away' };

export class Tape {
  constructor() { this.clear(); }
  clear() { this.f = []; this.n = 0; this.ko = -1; }
  /** one step of the fight; frame: its number online, where a step can be corrected later */
  add(s, ev, frame = -1) { this.f.push({ s: clone(s), ev: ev.length ? ev.map((e) => ({ ...e })) : null, frame }); if (this.f.length > KEEP) { this.f.shift(); this.ko--; } for (const e of ev) if (e.type === 'ko') { this.ko = this.f.length - 1; this.who = e.p; } }
  /** the frames worth seeing again, with a speed for each; null when there was no knockout to show. saved: corrected frames of an online match */
  cut(saved) {
    if (this.ko < 30 || this.who > 1) return null; const out = []; let still = 0;
    for (let i = Math.max(0, this.ko - 64); i < Math.min(this.f.length, this.ko + 66); i++) { const q = this.f[i], s = (q.frame >= 0 && saved?.get(q.frame + 1)) || q.s, near = i - this.ko; still = s[G.STOP] > 0 || s[G.FLASH] > 0 ? still + 1 : 0; if (still > 3 && !q.ev) continue; out.push({ s, ev: near <= 0 || (q.ev && near < 60) ? q.ev : null, rate: near < -12 ? .62 : near < 16 ? .22 : .55, near }); }
    return out.length > 40 ? out : null;
  }
  /** what did it, in words */
  title() { const q = this.f[this.ko - 1]?.s; if (!q) return ''; const o = pOff(this.who), f0 = formOf(q, this.who), form = FORMS[f0]; if (q[o + P.ST] === ST.ATTACK && q[o + P.MV] >= 0) { const m = moveOf(f0, q[o + P.MV]), k = ['s', 'fs', 'm'].find((k2) => form[k2] === m); if (k) return form.names[k]; return m.lvl === 'l' ? 'From below, the classic' : /kick/.test(m.anim) ? PLAIN.K : m.w > 1 ? 'The big one' : PLAIN.P; } if (q[o + P.ST] === ST.THROWING) { const k = q[o + P.KIND]; return form.m.tie === k && k ? form.names.m : (form.fs.bench === k || form.fs.tie === k) && k ? form.names.fs : form.s.tie === k && k ? form.names.s : PLAIN.G; } return q[jOff(this.who) + J.ON] ? form.names.s : 'Nobody knows how'; }
}

export class Replay {
  constructor(stage, cut, tape, sound, done) { this.stage = stage; this.cut = cut; this.who = tape.who; this.sound = sound; this.done = done; this.at = 0; this.seen = -1; this.mix = new Float64Array(cut[0].s.length); this.side = cut[0].s[pOff(tape.who) + P.FACE] > 0 ? -1 : 1; stage.fx.clear(); this.first = true; }
  step(dt) {
    const c = this.cut, i0 = Math.min(c.length - 1, this.at | 0); this.at += dt * 60 * c[i0].rate; const i = Math.min(c.length - 1, this.at | 0), st = this.stage;
    while (this.seen < i) { const q = c[++this.seen]; if (q.ev) for (const e of q.ev) { st.event(e, q.s); this.sound(e); } st.impact = Math.min(st.impact, .016); st.white = 0; }
    if (this.at >= c.length - 1) { st.fx.clear(); this.done(); return; }
    // between two steps of the fight everything glides, otherwise slow motion would stutter
    const a = c[i].s, b = c[i + 1].s, k = this.at - i, m = this.mix; m.set(a); for (let p = 0; p < 2; p++) { const o = pOff(p), q = jOff(p); m[o] = a[o] + (b[o] - a[o]) * k; m[o + P.Y] = a[o + P.Y] + (b[o + P.Y] - a[o + P.Y]) * k; if (b[o + P.ST] === a[o + P.ST] && b[o + P.T] === a[o + P.T] + 1) m[o + P.T] = a[o + P.T] + k; if (a[q + J.ON] && b[q + J.ON]) { m[q + J.X] += (b[q + J.X] - a[q + J.X]) * k; m[q + J.Y] += (b[q + J.Y] - a[q + J.Y]) * k; } }
    const u = this.at / c.length, w = m[pOff(this.who)] / 1000, l = m[pOff(1 - this.who)] / 1000, y = m[pOff(1 - this.who) + P.Y] / 1000, mid = w * .42 + l * .58, gap = Math.abs(w - l), s = Math.abs(mid) > 1.6 ? Math.sign(mid) : this.side, ease = u * u * (3 - 2 * u);
    st.draw(m, dt * c[i].rate, { snap: true, cam: { at: [mid + s * (1.05 - .75 * ease), .62 + .40 * ease + y * .3, 3.15 + gap * .55 + y * .75 - .35 * Math.sin(u * Math.PI)], look: [mid - s * .10, 1.06 + y * .58, 0] } }); this.first = false;
  }
}
