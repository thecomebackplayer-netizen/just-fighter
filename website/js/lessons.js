// Practice lessons: ten small tasks, one at a time, each checked against what really happens in the fight.
import { B, ST, P, G, pOff, METER_MAX } from './sim.js';
import { MOVE_ID, PROJ, ROSTER } from './roster.js';

const mine = (e, v, s) => e.type === 'hit' && e.p === 1 && s[pOff(0) + P.ST] === ST.ATTACK && s[pOff(0) + P.MV] === MOVE_ID[v];
const jab = (s) => s[pOff(0) + P.ST] === ST.ATTACK && s[pOff(0) + P.MV] <= MOVE_ID.p3;

/** the special that follows a kick: a high ball is in the air for too long and a counterspell waits for something, so there it is the other one */
export const comboMove = (c) => (PROJ[c.fs.proj]?.aim || c.fs.ward ? 's' : 'fs');

/** text: the task, with buttons in [brackets]; done(event, state, fighter): true when it is solved; foe(state): what the partner presses */
export const LESSONS = [
  { text: 'Walk up to your friend. Push the stick towards them.', frame: (s) => Math.abs(s[pOff(0)] - s[pOff(1)]) < 1150 },
  { text: 'Hit three times: [Tap] [Tap] [Tap]', done: (e, s) => e.type === 'hit' && e.p === 1 && jab(s) && s[pOff(1) + P.COMBO] >= 3 },
  { text: 'Land a [Kick]', done: (e, s) => mine(e, 'k', s) || mine(e, 'fk', s) },
  { text: 'Kick the feet: hold the stick down and press [Kick]', done: (e, s) => mine(e, 'dk', s) },
  { text: 'Now they hit back. Hold the stick away from them to block.', done: (e) => e.type === 'block' && e.p === 0, foe: (s) => (s[G.F] % 80 < 3 ? B.P : Math.abs(s[pOff(0)] - s[pOff(1)]) > 1050 ? (s[pOff(1) + P.FACE] > 0 ? B.R : B.L) : 0) },
  { text: 'People who block can be thrown. Go close and press [Grab]', done: (e) => e.type === 'grab' && e.p === 0, foe: (s) => (s[pOff(0) + P.ST] !== ST.ATTACK ? 0 : s[pOff(1) + P.FACE] > 0 ? B.L : B.R) },
  { text: (c) => `Your special, ${c.names.s}: [Trick]`, done: (e, s) => e.type === 'special' && e.p === 0 && s[pOff(0) + P.MV] === MOVE_ID.s },
  { text: (c) => `The other one, ${c.names.fs}: hold towards them and press [Trick]`, done: (e, s) => e.type === 'special' && e.p === 0 && s[pOff(0) + P.MV] === MOVE_ID.fs },
  { text: (c) => (comboMove(c) === 's' ? 'Now a combo: [Kick], and at once [Trick]' : 'Now a combo: [Kick], and at once towards them and [Trick]'), done: (e, s, c) => mine(e, comboMove(c), s) && s[pOff(1) + P.COMBO] >= 2 || e.type === 'grab' && e.d && e.p === 0 },
  { text: (c) => `Your bar is full. Press [Mega] for ${c.names.m}!`, done: (e) => e.type === 'mega' && e.p === 0, frame: (s) => { if (s[pOff(0) + P.ST] !== ST.ATTACK) s[pOff(0) + P.METER] = METER_MAX; return false; } },
];

export class Lessons {
  /** paint(task text, number, total, solved) shows a task; an empty text means the lessons are over */
  constructor(char, paint) { this.c = ROSTER[char]; this.paint = paint; this.at = 0; this.rest = 0; this.show(false); }
  get over() { return this.at >= LESSONS.length; }
  show(ok) { const l = LESSONS[this.at]; this.paint(l ? (typeof l.text === 'function' ? l.text(this.c) : l.text) : '', this.at + 1, LESSONS.length, ok); }
  solve() { if (this.over || this.rest) return false; this.rest = 70; this.show(true); return true; }
  skip() { if (this.over) return; this.rest = 0; this.at++; this.show(false); }
  /** once per game frame; returns 'solved', 'finished' or nothing */
  step(s, events) {
    if (this.over) return;
    if (this.rest) { if (--this.rest === 0) { this.at++; this.show(false); if (this.over) return 'finished'; } return; }
    const l = LESSONS[this.at]; if (l.frame?.(s) || (l.done && events.some((e) => l.done(e, s, this.c)))) { this.solve(); return 'solved'; }
  }
  foe(s) { return this.over || this.rest ? 0 : LESSONS[this.at].foe?.(s) || 0; }
}
