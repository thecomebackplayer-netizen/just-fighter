// Menus, the match loop, and everything that connects them.
import * as S from './sim.js'; import { Lessons } from './lessons.js';
import { ROSTER, DADO, RAGE, PROJ, RIVALS, moveOf } from './roster.js'; import { createAI } from './ai.js';
import { Stage } from './view/stage.js'; import { loadFighters } from './view/fighter.js'; import { loadPark, winterNow } from './view/arena.js'; import { loadVanda } from './view/vanda.js'; import { loadTrg } from './view/trg.js';
import { Input } from './input.js'; import * as Snd from './audio.js'; import { Session, cleanNick } from './netcode.js'; import { openLink, newCode, cleanCode } from './transports.js'; import { Tape, Replay } from './replay.js'; import { poster, groupPhoto, asFile } from './poster.js';

const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const { G, P, PH, ST, B, pOff } = S;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('klupa.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('klupa.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const game = $('#game'), quietMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let snacks = store.get('snacks', true), lessons = null; const MAPS = ['park', 'vanda', 'trg', 'kapljica'], WHERE = ['park', 'bar', 'square', 'terrace']; let map = Math.max(0, MAPS.indexOf(store.get('map', 'park')));
const look = 'anime'; let stage, input, W = 1, H = 1, turned = false, screen = 'load', mode = 'menu', sim = null, rb = null, me = 0, ai = [null, null], paused = false, acc = 0, last = 0, bored = 0, stall = 0, endShown = false, tour = null, link = null, linking = null, ses = null, code = '';
const pickd = [store.get('me', 0) % ROSTER.length, 1]; let level = store.get('level', 'medium'), picking = 0;
if (pickd[1] === pickd[0]) pickd[1] = (pickd[0] + 3) % ROSTER.length;

// ---------- layout: the game is always wide; on an upright phone it is turned on its side ----------
function layout() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return; turned = h > w * 1.02; W = turned ? h : w; H = turned ? w : h; game.style.width = W + 'px'; game.style.height = H + 'px'; game.style.transform = turned ? `translateX(${w}px) rotate(90deg)` : '';
  const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(pr); const c = getComputedStyle(pr), t = c.paddingTop, r = c.paddingRight, b = c.paddingBottom, l = c.paddingLeft; pr.remove();
  const v = turned ? { st: r, sr: b, sb: l, sl: t } : { st: t, sr: r, sb: b, sl: l }; for (const k in v) game.style.setProperty('--' + k, v[k]);
  $('#turn').hidden = !(turned && screen !== 'hud'); stage?.resize(W, H, devicePixelRatio || 1); measure();
}
const local = (x, y) => (turned ? [y, innerWidth - x, W] : [x, y, W]);
function measure() { input?.measure((el) => { const r = el.getBoundingClientRect(); if (!r.width) return { x: -999, y: -999, r: 0 }; const [x, y] = local(r.left + r.width / 2, r.top + r.height / 2); return { x, y, r: Math.max(r.width, r.height) / 2 }; }); }
const tape = new Tape(); let replay = null, cutNext = false;
function show(id) { if (id !== 'replay') replay = null; if (attract && id !== 'home') { attract = null; shownPair = ''; display(pickd[0], pickd[1]); cutNext = true; } homeT = 0; if (document.activeElement?.blur) document.activeElement.blur(); screen = id; $$('.screen').forEach((e) => e.classList.toggle('on', e.id === id)); $('#turn').hidden = !(turned && id !== 'hud'); $('#talk').hidden = !(mode === 'online' && ses && (id === 'hud' || id === 'over')); $('#talk').className = id === 'over' ? 'end' : ''; $('#sh0').className = $('#sh1').className = 'shout'; if (!$('#shouts').hidden) openShouts(false); input.enabled = id === 'hud'; if (id === 'hud') measure(); else input.clear(); }

// ---------- menus ----------
const idleState = (a, b) => { const s = S.create(a, b); s[G.PH] = PH.FIGHT; for (let i = 0; i < 2; i++) { s[pOff(i) + P.ST] = ST.IDLE; s[pOff(i)] = i ? 860 : -860; } return s; };
const CAMS = { home: { at: [.9, 1.45, 4.5], look: [.95, 1.12, 0] }, select: { at: [0, 1.35, 5.0], look: [0, .96, 0] }, show: { at: [0, 1.15, 5.0], look: [0, .90, 0] } };
let shownPair = '';
/** where the fight happens: online the host decides, on the tour the places take turns */
const place = () => (mode === 'online' && ses && !ses.host ? (ses.them?.map || 0) % 5 : tour ? tour.maps[tour.at] ?? 0 : map) % MAPS.length;
function pickMap(i) { if (mode === 'online' && ses && (!ses.host || ses.ready > ses.match)) return; Snd.sfx('tap'); map = i; store.set('map', MAPS[i]); if (mode === 'online' && ses) ses.place(i + (snacks ? 0 : 5)); stage.setMap(MAPS[place()]); Snd.setPlace(MAPS[place()], winterNow()); drawSelect(); }
function display(a, b) { stage.setMap(MAPS[place()]); Snd.setPlace(MAPS[place()], winterNow()); const k = a + '-' + b; if (k !== shownPair) { shownPair = k; stage.setMatch(a, b); } sim = idleState(a, b); }
/** nobody touches anything on the first page: two of the friends start without us */
let attract = null, homeT = 0;
function runAttract(dt) {
  homeT += dt; if (!attract) { if (homeT < 4 || quietMotion) return; const a = Math.random() * ROSTER.length | 0, b = (a + 1 + Math.random() * (ROSTER.length - 1) | 0) % ROSTER.length; attract = { ai: [createAI(0, 'medium', Math.random() * 1e9 | 0), createAI(1, 'medium', Math.random() * 1e9 | 0)], acc: 0 }; shownPair = 'x'; stage.setMatch(a, b); sim = S.create(a, b); sim[G.PH] = PH.FIGHT; for (let i = 0; i < 2; i++) { sim[pOff(i) + P.ST] = ST.IDLE; sim[pOff(i) + P.METER] = 700; } cutNext = true; }
  attract.acc += dt; for (let n = 0; attract.acc >= 1 / 60 && n < 5; n++) { attract.acc -= 1 / 60; const ev = []; S.step(sim, attract.ai[0](sim), attract.ai[1](sim), ev); for (const e of ev) stage.event(e, sim); if (sim[G.PH] === PH.INTRO && sim[G.ROUND] > 1 || sim[G.PH] === PH.END && sim[G.PT] < 60) { attract = null; homeT = 3; return; } } attract.acc = Math.min(attract.acc, .05);
}
function home() { leaveOnline(); mode = 'menu'; rb = null; tour = null; Snd.setMood('menu'); display(pickd[0], pickd[1]); show('home'); }
let foeSeen = false; // the opponent has been offered: from then on the big button starts the fight
/** whose fighter the faces change: 0 you, 1 the opponent */
function seat(i) { if (mode === 'online' || mode === 'tour') return; Snd.sfx('tap'); picking = i; foeSeen ||= i === 1; drawSelect(); }
function dice() { const now = pickd[picking]; choose((now + 1 + (Math.random() * (ROSTER.length - 1) | 0)) % ROSTER.length); }
function select(kind) { mode = kind; rb = null; picking = 0; foeSeen = false; endShown = false; Snd.setMood('menu'); display(...seats()); show('select'); drawSelect(); }
/** left seat, right seat: online the host stands on the left */
function seats() { if (mode === 'online' && ses) { const mine = pickd[0], their = ses.them?.c >= 0 ? ses.them.c : (mine + 3) % ROSTER.length; return ses.host ? [mine, their] : [their, mine]; } return [pickd[0], pickd[1]]; }
function choose(c) {
  Snd.sfx('tap'); if (mode === 'online') { if (ses.ready > ses.match) return; pickd[0] = c; ses.choose(c); } else if (mode === 'tour') pickd[0] = c; else { if (picking === 0) pickd[0] = c; else pickd[1] = c; }
  store.set('me', pickd[0]); display(...seats()); drawSelect();
}
function drawSelect() {
  const online = mode === 'online', [a, b] = seats(), mineLeft = !online || ses.host, my = pickd[0], opp = mineLeft ? b : a;
  const L = ROSTER[a], Q = ROSTER[b], their = online ? ses.them : null, theirShown = !online || their?.c >= 0;
  text($('#n0'), online ? (mineLeft ? 'You' : their?.nick || 'Friend') : mode === 'local' ? 'Left keys' : 'You'); text($('#n1'), online ? (mineLeft ? their?.nick || 'Friend' : 'You') : mode === 'tour' ? 'First opponent' : mode === 'local' ? 'Right keys' : 'Opponent');
  text($('#t0'), L.name); text($('#d0'), L.tag); text($('#t1'), mode === 'tour' ? 'A surprise' : theirShown ? Q.name : 'Choosing…'); text($('#d1'), mode === 'tour' ? 'Four friends, then Damir and an empty bottle.' : theirShown ? Q.tag : ''); $('#t0').style.color = L.color; $('#t1').style.color = Q.color;
  $('#m0').replaceChildren(...[['Trick', L.names.s], ['+ hold', L.names.fs], ['Mega', L.names.m]].map(([k, v]) => { const li = document.createElement('li'), t = document.createElement('b'); t.textContent = k; li.append(t, v); return li; }));
  const two = !online && mode !== 'tour', chosen = two && picking ? opp : my; $('#select').classList.toggle('two', two); $('#seats').hidden = !two; $$('#seats button').forEach((e, i) => { text(e, (mode === 'local' ? ['Left: ', 'Right: '] : ['You: ', 'Against: '])[i] + ROSTER[pickd[i]].name); e.setAttribute('aria-pressed', i === picking); });
  $('#b-dice').hidden = !two; $('#faces').classList.toggle('dice', two); $$('#faces button:not(#b-dice)').forEach((e, i) => { e.classList.toggle('a', i === my); e.classList.toggle('b', i === opp && theirShown && mode !== 'tour'); e.setAttribute('aria-pressed', i === chosen); });
  const mp = $('#maps'); mp.hidden = mode === 'tour'; $$('#maps button').forEach((e, i) => { e.setAttribute('aria-pressed', i === place()); e.disabled = online && (!ses.host || ses.ready > ses.match); });
  { const e = $('#b-snack'), on = online && !ses.host ? (ses.them?.map || 0) < 5 : snacks; e.hidden = mode === 'tour'; e.disabled = online && (!ses.host || ses.ready > ses.match); e.setAttribute('aria-pressed', on); text(e, on ? 'Snacks on' : 'Snacks off'); }
  $('#b-see').hidden = online; const lv = $('#levels'); lv.hidden = online || mode === 'local'; [...lv.children].forEach((e) => { e.setAttribute('aria-pressed', e.dataset.l === level); e.hidden = mode === 'tour' && e.dataset.l === 'dummy'; });
  const r = $('#b-ready'); if (online) { const locked = ses.ready > ses.match; text(r, locked ? 'Waiting…' : their && their.r > ses.match ? 'Ready! (they are)' : 'Ready!'); } else text(r, two && !foeSeen ? (mode === 'local' ? 'Next player' : 'Pick opponent') : 'Fight!');
  if (!online && mode !== 'tour') { text($('#n0'), (picking === 0 ? '▶ ' : '') + $('#n0').textContent); text($('#n1'), (picking === 1 ? '▶ ' : '') + $('#n1').textContent); }
}
function ready() {
  Snd.sfx('pick'); if (mode === 'online') { if (ses.ready <= ses.match) { ses.choose(pickd[0]); ses.lock(); } if (screen === 'select') drawSelect(); return; } // ready is final: the other phone may already have started
  if (mode === 'tour') { if (level === 'dummy') level = 'medium'; const rest = ROSTER.map((_, i) => i).filter((i) => i !== pickd[0] && i !== BOSS); for (let i = rest.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; } tour = { list: [...rest.slice(0, 4), BOSS], at: 0, maps: [0, 1, 2, 3, 2].map((m) => (m + map) % MAPS.length) }; return fightTour(); }
  if (!foeSeen) return seat(1); solo(pickd[0], pickd[1], mode === 'local' ? null : level);
}
/** the last one on the tour: Damir, who has not waited with the bottle */
const BOSS = ROSTER.findIndex((c) => c.id === 'baron'), boss = () => mode !== 'online' && !!tour && tour.at === 4;
function fightTour() { const hard = { easy: ['easy', 'easy', 'easy', 'medium', 'easy'], medium: ['easy', 'medium', 'medium', 'medium', 'medium'], hard: ['medium', 'hard', 'hard', 'hard', 'hard'] }[level]; solo(pickd[0], tour.list[tour.at], hard[tour.at]); }
/** a task of the practice lessons; [Tap] and the like become coloured buttons */
function paintLesson(t, n, all, ok) { const e = $('#lesson'); e.hidden = !t; e.classList.toggle('ok', ok); if (!t) return; text(e.querySelector('small'), ok ? 'Yes!' : `Lesson ${n} of ${all}`); e.querySelector('p').replaceChildren(...t.split(/(\[\w+\])/).filter(Boolean).map((x) => { if (x[0] !== '[') return document.createTextNode(x); const b = document.createElement('b'), k = x.slice(1, -1); b.className = 'k ' + { Tap: 'p', Kick: 'k2', Grab: 'g', Trick: 's', Mega: 'm' }[k]; b.textContent = k; return b; })); }
function solo(a, b, lv) { rb = null; me = 0; ai = [null, lv && lv !== 'dummy' ? createAI(1, lv, Math.random() * 1e9 | 0) : null]; sim = S.create(a, b, snacks || !!tour); lessons = null; if (lv === 'dummy') { sim.dummy = true; if (!store.get('taught', []).includes?.(ROSTER[a].id)) lessons = new Lessons(a, paintLesson); } enter(a, b, 'You', lv ? (tour ? (boss() ? 'Last fight' : `Fight ${tour.at + 1} of 5`) : '') : ''); }
/** the strip with the face when somebody uses a mega; the two pictures are taken before the fight */
const strips = new Map(); function strip(c, side) { const k = c + '/' + side; if (!strips.has(k)) strips.set(k, stage.portrait(c, 640, 400, side ? -1 : 1)); return strips.get(k); }
function cutIn(i, s) { const e = $('#cut'), c = s[G.C0 + i]; e.className = ''; e.style.setProperty('--c', ROSTER[c].color); text(e.querySelector('b'), ROSTER[c].names.m + '!'); void e.offsetWidth; e.className = 'on p' + i; }
function enter(a, b, na = '', nb = '') {
  [a, b].forEach((c, i) => { const p = strip(c, i), cv = $$('#cut canvas')[i]; cv.width = p.width; cv.height = p.height; cv.getContext('2d').drawImage(p, 0, 0); }); $('#cut').className = ''; $('#lesson').hidden = !lessons || mode !== 'quick';
  shownPair = a + '-' + b; stage.setMap(MAPS[place()]); Snd.setPlace(MAPS[place()], winterNow()); stage.setMatch(a, b); stage.draw(sim, 1 / 60, { snap: true }); acc = 0; stall = 0; paused = false; endShown = false; hudState = {}; pops.length = 0; $('#say').replaceChildren(); text($('#lag'), ''); tape.clear();
  [a, b].forEach((c, i) => { const n = $$('.side')[i].querySelector('.nm b'); n.textContent = ROSTER[c].short + ((i ? nb : na) && mode === 'online' ? ' · ' + (i ? nb : na) : ''); n.style.color = ROSTER[c].color; }); says = [a, b].map((c, i) => RIVALS[ROSTER[c].id + '>' + ROSTER[i ? a : b].id] || ROSTER[c].hello[(a * 7 + b * 3 + (tour?.at || 0)) % 2]); if (boss()) says[1] = 'I started without you.'; Snd.setMood('fight'); if (place() === 2) Snd.sfx('bell'); show('hud'); announce(ROSTER[a].name, 1300);
  setTimeout(() => sim && screen === 'hud' && sim[G.PH] === PH.INTRO && sim[G.ROUND] === 1 && announce(ROSTER[b].name, 900), 950); navigator.wakeLock?.request?.('screen').catch(() => {});
}

// ---------- the showcase: turn a fighter around and watch every special ----------
let seen = 0, demo = null, turn = { by: .3, own: false, x: null, t: 0 }, showFrom = 'home';
function openShow(c, from) { showFrom = from; Snd.sfx('tap'); Snd.setMood('menu'); show('show'); showFighter(c); }
function showFighter(c) { seen = (c + ROSTER.length) % ROSTER.length; demo = null; turn = { by: .3, own: false, x: null, t: 0 }; poseShow(true); drawShow(); }
/** the fighter alone in the middle; first a little of the winner's pose */
function poseShow(proud) { const foe = seen === 0 ? 1 : 0; display(seen, foe); sim[pOff(0)] = 0; sim[pOff(1)] = S.WALL; if (proud) sim[pOff(0) + P.ST] = ST.WIN; $('#show').classList.remove('playing'); $$('#s-moves button').forEach((b) => b.setAttribute('aria-pressed', false)); stage.fx.clear(); turn.cut = true; }
function drawShow() {
  const r = ROSTER[seen]; text($('#s-name'), r.name); $('#s-name').style.color = r.color; text($('#s-tag'), r.tag); text($('#b-pick'), (forFoe() ? 'Against ' : 'Play ') + r.name);
  $('#s-stats').replaceChildren(...Object.entries(r.stats).flatMap(([k, v]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.setAttribute('aria-label', `${v} of 5`); for (let i = 0; i < 5; i++) { const e = document.createElement('i'); if (i < v) e.className = 'f'; b.append(e); } return [a, b]; }));
  $('#s-moves').replaceChildren(...[['s', 'Trick', 's'], ['fs', 'Trick, held forward', 's'], ['m', 'Mega', 'm']].map(([k, how, col]) => { const b = document.createElement('button'), a = document.createElement('small'), n = document.createElement('b'), d = document.createElement('span'); b.className = col; b.dataset.m = k; a.textContent = how; n.textContent = r.names[k]; d.textContent = r.about[k]; b.append(a, n, d); b.onclick = () => playMove(k); return b; }));
  { const q = store.get('rec', {})[r.id]; text($('#s-rec'), q ? `Your record: ${q[0]} won, ${q[1]} lost` : ''); }
  $$('#s-faces button').forEach((b, i) => { b.classList.toggle('a', i === seen); b.setAttribute('aria-pressed', i === seen); });
}
/** a real fight, only that the other one has agreed not to do anything */
function playMove(k) {
  const m = ROSTER[seen][k], r = ROSTER[seen]; poseShow(false); Snd.sfx('tap'); const gap = m.tie && m.mega ? Math.min(2700, m.rng - 300) : m.proj ? (PROJ[m.proj].x < 0 ? 2200 : 2500) : m.parry || m.ward ? 900 : m.rage ? 2300 : Math.min(2300, Math.max(800, m.rng + m.adv * m.su * .6)) * (m.rng > 3000 ? .8 : 1) | 0; sim[pOff(0)] = -gap / 2 | 0; sim[pOff(1)] = sim[pOff(0)] + gap; sim[pOff(0) + P.METER] = S.METER_MAX;
  // what gets pressed, and when: [frame, player, buttons]
  const keys = [[14, 0, k === 'm' ? B.M : k === 's' ? B.S : B.S | B.R]]; if (m.parry || m.ward) keys.push([13, 1, B.P]); if (m.rage) keys.push([110, 0, B.S], [215, 0, B.R | B.S]);
  demo = { t: 0, keys, end: 0, k }; acc = 0; turn.cut = true; const cap = $('#s-cap'); text(cap.firstElementChild, r.names[k]); text(cap.lastElementChild, r.about[k]); cap.firstElementChild.style.color = r.color; $('#show').classList.add('playing'); $(`#s-moves [data-m=${k}]`).setAttribute('aria-pressed', true);
}
function runDemo() {
  const d = demo, s = sim, press = [0, 0], ev = []; for (const [t, p, b] of d.keys) if (d.t >= t && d.t < t + 3) press[p] |= b; d.t++; S.step(s, press[0], press[1], ev); for (const e of ev) { stage.event(e, s); noise(e, s); }
  s[G.CLOCK] = S.ROUND_FRAMES; for (let i = 0; i < 2; i++) s[pOff(i) + P.HP] = ROSTER[s[G.C0 + i]].hp;
  const calm = d.t > d.keys.at(-1)[0] + 20 && !s[S.jOff(0)] && [0, 1].every((i) => s[pOff(i) + P.ST] === ST.IDLE); d.end = calm ? d.end + 1 : 0; if (d.end > 34 || d.t > 900) { demo = null; poseShow(false); }
}
function closeShow() { demo = null; stage.fx.clear(); if (showFrom === 'select') { const at = picking; shownPair = ''; select(mode); if (at) seat(1); } else home(); }
const forFoe = () => showFrom === 'select' && picking === 1 && mode !== 'tour';
function pickShown() { Snd.sfx('pick'); demo = null; if (forFoe()) { pickd[1] = seen; select(mode); return seat(1); } pickd[0] = seen; store.set('me', seen); if (pickd[1] === seen) pickd[1] = (seen + 3) % ROSTER.length; select(showFrom === 'select' ? mode : 'quick'); if (mode !== 'tour') seat(1); }

// ---------- online ----------
const net = (t) => text($('#net'), t);
function openNet() { if (link) return Promise.resolve(link); return linking || (linking = openLink().then((l) => { link = l; linking = null; if (l) { l.onwaiting = drawWaiting; drawWaiting(); } return l; }).catch(() => { linking = null; return null; })); }
/** the score book: who beat whom on this phone, ever. Friends are told apart by the name they type. */
const book = { all: () => { const b = store.get('book', []); return Array.isArray(b) ? b.filter((r) => Array.isArray(r) && typeof r[0] === 'string' && r[1] >= 0 && r[2] >= 0) : []; },
  add(name, won) { const b = this.all(), key = name.toLowerCase(), i = b.findIndex((r) => r[0].toLowerCase() === key), r = i < 0 ? [name, 0, 0] : b.splice(i, 1)[0]; r[0] = name; r[won ? 1 : 2]++; b.unshift(r); store.set('book', b.slice(0, 30)); return r; } };
const verdict = ([n, w, l]) => w + l < 2 ? 'The first of many.' : w === l ? `All time ${w} : ${l}. This cannot stay like this.` : w > l ? `All time ${w} : ${l} for you.` + (w >= l * 3 ? ` ${n} may want to practise.` : '') : `All time ${w} : ${l}. ${n} is ahead.`;
function drawBook() { const b = book.all().slice(0, 3); $('#rivals').hidden = !b.length; $('#rivals').replaceChildren(...b.map(([n, w, l]) => { const d = document.createElement('div'), a = document.createElement('span'), c = document.createElement('b'); a.textContent = `You and ${cleanNick(n)}`; c.textContent = `${w} : ${l}`; c.className = w > l ? 'up' : w < l ? 'down' : ''; d.append(a, c); return d; })); }
async function online() { show('online'); drawBook(); net('Connecting…'); $('#nick').value = store.get('nick', ''); const l = await openNet(); if (screen !== 'online') return; const ok = l && !l.dead; $('#b-host').disabled = $('#b-join').disabled = !ok; net(ok ? '' : globalThis.claude ? 'Online play needs you to be signed in to Claude, and the game to be shared with you by name.' : 'This browser cannot connect to other phones. Try Chrome or Safari.'); const h = invited(); if (ok && h) { $('#code').value = h; net('You have an invite. Enter your name and press Join.'); } }
const invited = () => { const m = /^#fight-([a-z0-9]{5})$/i.exec(location.hash); return m ? cleanCode(m[1]) : ''; };
function drawWaiting() { const w = $('#waiting'); w.replaceChildren(...(link?.waiting || []).filter((x) => x.code !== code).map((x) => { const b = document.createElement('button'); b.textContent = `Fight ${cleanNick(x.nick) || 'Someone'}`; b.onclick = () => join(x.code); return b; })); }
const nick = () => { const n = cleanNick($('#nick').value) || 'Player ' + (1 + Math.random() * 99 | 0); store.set('nick', n); return n; };
const inviteUrl = () => (link.kind === 'peer' && /^https?:/.test(location.protocol) ? location.origin + location.pathname + '#fight-' + code : '');
async function hostGame() {
  Snd.sfx('tap'); code = newCode(); const mine = code; $('#codebig').textContent = [...code].join(''); const url = inviteUrl(); $('#invhelp').textContent = url ? 'Send the link. When your friend opens it and presses Join, the fight is on.' : 'Your friend opens this same game, taps "Play a friend", and sees your name in the list. They can also type this code.'; text($('#b-share'), url ? 'Send the invite' : 'Copy the code'); show('invite');
  try { const t = await link.meet(code, true); if (screen !== 'invite' || mine !== code) return t.close(); begin(t, true); link.announce(code, ses.nick); } catch (e) { if (screen === 'invite') { show('online'); net(why(e)); } }
}
async function join(c) { c = cleanCode(c); if (c.length !== 5) return net('A code has five letters or numbers.'); Snd.sfx('tap'); net('Looking for your friend…'); code = ''; try { const t = await link.meet(c, false); if (screen !== 'online') return t.close(); begin(t, false); const s = ses; setTimeout(() => { if (ses === s && s.peer === null) { leaveOnline(); net(s.busy ? 'That game already has two players.' : 'Nobody is waiting with that code. Check it with your friend.'); } }, 9000); } catch (e) { net(why(e)); } }
const why = (e) => ({ 'peer-unavailable': 'Nobody is waiting with that code. Check it with your friend.', timeout: 'Could not get through. Some mobile networks block this. Use Wi-Fi, or let one phone share its hotspot with the other.', network: 'No internet connection.' }[e?.message] || 'Could not connect. Please try again.');
function begin(t, host) {
  ses = new Session(t, { host, nick: nick(), fighters: ROSTER.length }); const s = ses; let met = false; if (host) s.map = map + (snacks ? 0 : 5); s.score = [0, 0];
  s.onchange = () => { if (ses !== s) return; if (s.peer !== null && !met) { met = true; link.announce(null); Snd.sfx('join'); s.choose(pickd[0]); select('online'); return; } if (screen === 'select') { const [a, b] = seats(); display(a, b); drawSelect(); } if (screen === 'over') drawAgain(); };
  s.onstart = (r, i) => { rb = r; me = i; sim = r.s; mode = 'online'; ai = [null, null]; enter(r.s[G.C0], r.s[G.C1], host ? s.nick : s.them.nick, host ? s.them.nick : s.nick); };
  s.onshout = (k) => shouted(1 - s.me, k);
  s.onlost = (w) => { if (ses !== s) return; ses = null; rb = null; link?.announce(null); online().then(() => net(w === 'sync' ? 'The two games drifted apart, so the fight was called off. Please start again.' : w === 'silent' ? 'Lost contact with your friend.' : 'Your friend left.')); Snd.setMood('menu'); mode = 'menu'; display(pickd[0], pickd[1]); };
}
/** ready-made shouts for online fights */
const SHOUTS = ['Is that all?', 'Nice one!', 'Ajme meni!', 'One more beer?', 'Respect!', 'Živjeli!']; let shoutAt = 0;
function shouted(i, k) { if (!SHOUTS[k] || !['hud', 'over'].includes(screen)) return; const e = $('#sh' + i); e.className = 'shout'; text(e, SHOUTS[k]); void e.offsetWidth; e.className = 'shout on'; Snd.sfx('tap'); }
function openShouts(on) { $('#shouts').hidden = !on; $('#b-shout').setAttribute('aria-expanded', on); }
function leaveOnline() { code = ''; link?.announce(null); if (ses) { const s = ses; ses = null; s.close(); } rb = null; }
async function share() { const url = inviteUrl(), msg = url || code, b = $('#b-share'); try { if (url && navigator.share) { await navigator.share({ title: 'Just Fighter', text: 'Come fight me in the park!', url }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(msg); text(b, 'Copied'); } catch { text(b, url ? 'Copy it from here' : code); if (url) $('#invhelp').textContent = url; } }

// ---------- during a fight ----------
let hudState = {}, says = ['', '']; const pops = [];
const announce = (t, ms = 900) => { const s = document.createElement('span'); s.textContent = t; $('#say').replaceChildren(s); pops.length = 0; pops.push(performance.now() + ms); };
const set = (k, v, f) => { if (hudState[k] !== v) { hudState[k] = v; f(v); } };
function hud(s) {
  $$('.side').forEach((el, i) => {
    const o = pOff(i), max = ROSTER[s[G.C0 + i]].hp, e = pOff(1 - i);
    set('hp' + i, s[o + P.HP], (v) => { const k = `scaleX(${v / max})`, h = el.querySelector('.hp'); h.querySelector('i').style.transform = k; h.querySelector('u').style.transform = k; h.classList.toggle('low', v < max * .28); });
    const rage = s[G.R0 + i]; set('rg' + i, rage > 0, (v) => { el.querySelector('.mt').classList.toggle('rage', v); el.querySelector('.nm b').textContent = el.querySelector('.nm b').textContent.replace(v ? ROSTER[s[G.C0 + i]].short : DADO.short, v ? DADO.short : ROSTER[s[G.C0 + i]].short); }); set('mt' + i, rage > 0 ? Math.ceil(rage / RAGE * S.METER_MAX * .998) : s[o + P.METER], (v) => { const m = el.querySelector('.mt'), full = v >= S.METER_MAX; m.firstElementChild.style.transform = `scaleX(${v / S.METER_MAX})`; if (full && !m.classList.contains('full')) Snd.sfx('full'); m.classList.toggle('full', full); if (i === me) { const b = $('.act.m'); if (b.hidden === full) { b.hidden = !full; if (full) measure(); } } });
    set('w' + i, s[G.W0 + i], (v) => el.querySelector('.nm span').replaceChildren(...[0, 1].map((k) => { const m = document.createElement('em'); if (k < v) m.className = 'w'; return m; })));
    set('cb' + i, s[e + P.COMBO] > 1 ? s[e + P.COMBO] : 0, (v) => { const c = el.querySelector('.combo'); if (v) { c.textContent = v + ' hits!'; c.classList.add('on'); } else setTimeout(() => !hudState['cb' + i] && c.classList.remove('on'), 500); });
  });
  set('clock', Math.ceil(s[G.CLOCK] / 60), (v) => { text($('#clock'), String(v)); if (v <= 5 && v > 0 && s[G.PH] === PH.FIGHT) Snd.sfx('tick'); }); set('hot', Math.min(s[pOff(0) + P.HP], s[pOff(1) + P.HP]) < 420 || s[G.ROUND] > 2, (v) => { if (screen === 'hud') Snd.setMood(v ? 'hot' : 'fight'); });
  if (s[G.PH] === PH.INTRO) set('rd', s[G.ROUND] * 2 + (s[G.PT] <= 58 ? 1 : 0), (v) => v & 1 && announce(s[G.W0] === 1 && s[G.W1] === 1 ? 'Last round' : 'Round ' + s[G.ROUND], 850));
  { const t = s[G.PT], who = s[G.PH] === PH.INTRO && s[G.ROUND] === 1 ? (t > 104 && t < 168 ? 0 : t > 44 && t < 92 ? 1 : -1) : -1; set('sp', who, (v) => { const e = $('#bubble'); e.className = v < 0 ? '' : 'on ' + (v ? 'r' : 'l'); if (v >= 0) text(e, says[v]); }); }
  set('cut', s[G.FLASH] > 0, (v) => { if (!v) $('#cut').className = ''; });
  if (pops.length && performance.now() > pops[0]) { pops.length = 0; $('#say').replaceChildren(); }
}
/** what an event of the fight sounds like */
function noise(e, s) { if (e.type === 'grab' && e.d > 2) Snd.voice(['tied', 'pulledin', 'reps', 'rounds', 'boop', 'ride', 'printing', 'sleepy', 'climbing'][e.d - 3]); if (e.type === 'special' || e.type === 'mega') { const mv = s[pOff(e.p) + P.MV]; if (mv >= 0) Snd.voice(moveOf(S.formOf(s, e.p), mv).anim); } Snd.sfx(e.type, e.type === 'grab' && e.d > 2 ? 0 : e.d); }
function onEvent(e, s) {
  if (e.type === 'mega' && screen === 'hud') { e.cut = true; cutIn(e.p, s); }
  stage.event(e, s); noise(e, s);
  if (e.type === 'ko') Snd.crowd('cheer'); else if (e.type === 'hit' && e.d > 1 || e.type === 'dizzy' || e.type === 'parry' || e.type === 'countered') Snd.crowd('ooh', .8);
  if (e.type === 'time' && place() === 2) for (let i = 0; i < 3; i++) setTimeout(() => Snd.sfx('bell'), i * 700);
  if (e.type === 'fight') announce('Fajt!', 700); else if (e.type === 'ko') announce(e.d ? 'Flawless!' : 'Nap time!', 1700); else if (e.type === 'time') announce(['Museum is closing!', 'Last orders!', 'The bells say stop!'][place()], 1700); if (e.type === 'hit' && e.p === me && e.d && ai[me] === null && !quietMotion) navigator.vibrate?.(12 + e.d * 10);
}
function result(s) {
  endShown = true; Snd.setMood('menu'); const w = s[G.WINNER], h = $('#over h2'), p = $('#over p'), again = $('#b-again'), ch = $('#b-change'); ch.disabled = false; const won = w === me;
  if (mode === 'online') { if (w < 2) ses.score[w]++; h.textContent = w === 2 ? 'Nobody wins!' : won ? `You win the ${WHERE[place()]}!` : `${ses.them.nick} wins!`; const mine = ses.score[me], th = ses.score[1 - me]; const all = w < 2 ? book.add(cleanNick(ses.them.nick) || 'Friend', won) : null; p.textContent = `You ${mine} : ${th} ${ses.them.nick}.` + (all ? ' ' + verdict(all) : ''); ses.endMatch(); keptFrames = rb.saved; rb = null; ch.hidden = false; again.hidden = false; drawAgain(); }
  else if (tour) { if (won) { tour.at++; const done = tour.at >= 5; h.textContent = done ? 'Samobor is yours!' : 'You win!'; p.textContent = done ? 'All five have accepted a seat on the bench. Kremšnite for everyone.' : tour.at === 4 ? `Last one: ${ROSTER[BOSS].name}. The bottle is already empty.` : `Next: ${ROSTER[tour.list[tour.at]].name}`; again.textContent = done ? 'New tour' : 'Next fight'; } else { h.textContent = w === 2 ? 'Nobody wins!' : 'Nap time.'; p.textContent = `${ROSTER[s[G.C1]].name} keeps the bench. You are at fight ${tour.at + 1} of 5.`; again.textContent = 'Try again'; } ch.hidden = !won || tour.at >= 5 ? false : true; }
  else { h.textContent = w === 2 ? 'Nobody wins!' : `${ROSTER[s[G.C0 + w]].name} wins!`; p.textContent = 'Best of three, settled like adults.'; again.textContent = 'Rematch'; ch.hidden = false; }
  text($('#over q'), w < 2 ? ROSTER[s[G.C0 + w]].quote : ''); $('#b-poster').hidden = w > 1; text($('#b-poster'), tour && tour.at >= 5 ? 'Group photo' : 'Poster'); if (w < 2 && mode !== 'local') { const rec = store.get('rec', {}), k = ROSTER[s[G.C0 + me]].id, q = rec[k] || [0, 0]; q[won ? 0 : 1]++; rec[k] = q; store.set('rec', rec); }
  final = { s: S.clone(s), names: mode === 'online' ? [0, 1].map((i) => (i === me ? nick() : ses?.them.nick || 'Friend')) : [0, 1].map((i) => ROSTER[s[G.C0 + i]].name), score: [s[G.W0], s[G.W1]] };
  const cut = quietMotion ? null : tape.cut(keptFrames); keptFrames = null; if (!cut) return show('over'); text($('#replay span'), tape.title()); Snd.sfx('rewind'); show('replay'); replay = new Replay(stage, cut, tape, (e) => { if (['hit', 'thud', 'splat', 'bounce'].includes(e.type)) Snd.sfx(e.type, e.d); }, () => { cutNext = true; show('over'); });
}
let final = null, keptFrames = null, shot = null;
/** the picture for the group chat */
async function makePoster() {
  if (!final) return; Snd.sfx('pick'); const champ = tour && tour.at >= 5, address = /^https:/.test(location.protocol) && !globalThis.claude ? location.host + location.pathname.replace(/index\.html$/, '') : '', cv = champ ? groupPhoto(stage, final.s, pickd[0], { address, won: true }) : poster(stage, final.s, { where: ['The park, Samobor', 'Vanda, Samobor', 'Trg kralja Tomislava, Samobor', 'Zlatna kapljica, Samobor'][place()], names: final.names, score: final.score, address }); $('#poster img').classList.toggle('wide', !!champ); $('#poster img').alt = champ ? 'Group photo with the champion' : 'Poster of the winner'; cutNext = true;
  await showPicture(cv, 'over');
}
/** everybody on one picture, from the page of the fighters, with the one you look at in the middle */
async function gangPhoto() { Snd.sfx('pick'); demo = null; const cv = groupPhoto(stage, sim, seen, { address: /^https:/.test(location.protocol) && !globalThis.claude ? location.host + location.pathname.replace(/index\.html$/, '') : '' }); $('#poster img').classList.add('wide'); $('#poster img').alt = 'Group photo of all the friends'; await showPicture(cv, 'show'); }
let pictureFrom = 'over';
async function showPicture(cv, from) {
  pictureFrom = from; if (shot) URL.revokeObjectURL(shot.url); const file = await asFile(cv, 'just-fighter.jpg'); shot = { file, url: URL.createObjectURL(file) }; $('#poster img').src = shot.url; let can = false; try { can = !!navigator.canShare?.({ files: [file] }); } catch { /* old browser */ } $('#b-send').hidden = !can; show('poster');
}
async function sendPoster() { try { await navigator.share({ files: [shot.file], title: 'Just Fighter' }); } catch (e) { if (e.name !== 'AbortError') $('#b-send').hidden = true; } }
function savePoster() { Snd.sfx('tap'); const a = document.createElement('a'); a.href = shot.url; a.download = 'just-fighter.jpg'; a.click(); }
function drawAgain() { if (mode !== 'online' || !ses) return; $('#b-change').disabled = ses.ready > ses.match; if (ses.them.r <= ses.match && ses.them.c >= 0 && ses.ready > ses.match) { text($('#b-again'), 'Waiting…'); } else text($('#b-again'), ses.them.r > ses.match ? 'Rematch! (they are in)' : 'Rematch'); }
function again() { Snd.sfx('pick'); if (mode === 'online') { if (ses.ready <= ses.match) ses.lock(); if (screen === 'over') drawAgain(); return; } if (tour) { if (tour.at >= 5) return select('tour'); return fightTour(); } solo(pickd[0], pickd[1], mode === 'local' ? null : level); }
function change() { Snd.sfx('tap'); if (mode === 'online') { if (ses.ready > ses.match) return; select('online'); } else { const m = tour ? 'tour' : mode; tour = null; select(m); } }
function pause(on) { if (screen !== 'hud' && on) return; if (on) { paused = mode !== 'online'; show('pause'); text($('#pause h2'), mode === 'online' ? 'The fight goes on!' : 'Paused'); Snd.setMood('menu'); } else { paused = false; show('hud'); acc = 0; hudState.hot = null; } }

// ---------- the loop ----------
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (!stage || !sim) return;
  const live = (screen === 'hud' || screen === 'pause' || screen === 'how' && playing()) && !endShown;
  if (live && !paused) {
    acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 6) {
      acc -= 1 / 60;
      if (mode === 'online') { if (!rb) break; const seenNow = [], ok = rb.tick(screen === 'hud' ? input.read(0) : 0, (e, s) => { seenNow.push(e); onEvent(e, s); }); sim = rb.s; if (ok) tape.add(sim, seenNow, rb.f - 1); if (rb.desync) { const s = ses; s.close(); s.onlost('sync'); break; } if (!ok) { stall += 1; acc = Math.min(acc, 1 / 60); break; } stall = 0; if (rb.finished() && sim[G.PT] < 95) { result(sim); break; } }
      else { const two = mode === 'local', s = sim, a = ai[0] ? ai[0](s) : input.read(0, two), b = ai[1] ? ai[1](s) : two ? input.read(1, true) : lessons && s[G.PH] === PH.FIGHT ? lessons.foe(s) : 0, ev = []; S.step(s, a, b, ev); if (boss() && ev.some((e) => e.type === 'fight')) { s[G.R1] = RAGE; ev.push({ type: 'dado', p: 1, x: s[pOff(1) + P.X], y: 1300, d: 0 }); } if (s.dummy && s[G.PH] === PH.FIGHT) { const o = pOff(1); if (s[o + P.ST] === ST.IDLE && s[o + P.HP] < 900) s[o + P.HP] = ROSTER[s[G.C1]].hp; s[G.CLOCK] = 3600; } for (const e of ev) onEvent(e, s); if (lessons && s[G.PH] === PH.FIGHT) { const r = lessons.step(s, ev); if (r === 'solved') Snd.sfx('full'); if (r === 'finished') { announce('You are ready!', 1800); Snd.crowd('cheer'); store.set('taught', [...store.get('taught', []), ROSTER[s[G.C0]].id]); } } tape.add(s, ev); if (s[G.PH] === PH.END && s[G.PT] < 95) { result(s); break; } }
    }
    if (n > 5) acc = 0; if (mode === 'online' && ses) { ses.t.slow ? (bored ^= 1) && ses.pump() : ses.pump(); text($('#lag'), stall > 20 || ses.quiet > 1500 ? 'Waiting for your friend…' : ''); }
    if (screen === 'hud') hud(sim);
  }
  if (replay) { if (mode === 'online' && ses) ses.pump(); replay.step(Math.min(dt, .05)); $('#white').style.opacity = 0; return; }
  if (screen === 'show') {
    if (demo) { acc += dt; let n = 0; while (demo && acc >= 1 / 60 && n++ < 6) { acc -= 1 / 60; runDemo(); } if (n > 5) acc = 0; }
    if (!demo) { const o = pOff(0); if (sim[o + P.ST] === ST.WIN && sim[o + P.T] > 215) { sim[o + P.ST] = ST.IDLE; sim[o + P.T] = 0; } sim[o + P.T]++; if (!turn.own) { turn.t += dt; turn.by = .3 + .32 * Math.sin(turn.t * .7); } }
    const cut = turn.cut; turn.cut = false; stage.draw(sim, dt, demo ? { snap: cut } : { cam: CAMS.show, turn: turn.by, snap: cut }); $('#white').style.opacity = quietMotion ? stage.white * .25 : stage.white; return;
  }
  if (screen === 'home') { runAttract(dt); if (attract) { const cut = cutNext; cutNext = false; stage.draw(sim, dt, { snap: cut, shift: .62 }); $('#white').style.opacity = stage.white * .5; return; } }
  const cam = screen === 'home' || screen === 'online' || screen === 'invite' ? CAMS.home : screen === 'select' ? CAMS.select : null; if (!live) for (let i = 0; i < 2; i++) if (sim[G.PH] === PH.END || cam) sim[pOff(i) + P.T]++;
  const snap = cutNext; cutNext = false; stage.draw(sim, paused ? 0 : dt, cam ? { cam, snap } : { snap }); $('#white').style.opacity = quietMotion ? stage.white * .25 : stage.white; if (screen === 'hud') stage.pace(dt);
}
const playing = () => !!sim && mode !== 'menu' && !$('#home').classList.contains('on') && howFrom === 'pause'; let howFrom = 'home';


// ---------- start ----------
async function boot() {
  const bar = $('#load .bar i'); const total = 13.6e6; let got = 0; const tick = (n) => { got += n; bar.style.width = Math.min(92, got / total * 92) + '%'; };
  await Promise.all([Promise.all([loadFighters('assets/fighters.json', tick, look), loadPark('assets/park/', tick), loadVanda('assets/vanda/', tick), loadTrg('assets/trg/', tick)]), document.fonts.load('40px Bangers', 'AbŠč'), document.fonts.load('600 16px Baloo', 'abč'), document.fonts.load('800 16px Baloo', 'abč')].map((p, i) => (i ? p.catch(() => {}) : p)));
  bar.style.width = '94%'; await new Promise((r) => setTimeout(r, 30)); stage = new Stage($('#view'), look); stage.onboom = () => (screen === 'hud' || screen === 'over') && Snd.sfx('firework'); stage.noShake = quietMotion;
  input = new Input(game, $('#stick'), $$('.act').map((el) => ({ el, bit: B[el.dataset.b] })), local); layout(); addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 250));
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !navigator.maxTouchPoints) { game.classList.add('nokeys'); $('#b-local').hidden = false; }
  for (let i = 0; i < ROSTER.length; i++) { const b = document.createElement('button'); b.setAttribute('aria-label', ROSTER[i].name); b.append(stage.portrait(i, 176, 190)); b.onclick = () => choose(i); $('#faces').append(b); { const q = document.createElement('button'), src = b.firstChild, cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); q.setAttribute('aria-label', ROSTER[i].name); q.append(cv); q.onclick = () => { Snd.sfx('tap'); showFighter(i); }; $('#s-faces').append(q); } bar.style.width = 94 + i * .6 + '%'; await new Promise((r) => setTimeout(r)); }
  
  wideHint(); $$('#maps button').forEach((b, i) => (b.onclick = () => pickMap(i)));
  for (const [k, t] of [['dummy', 'Practice'], ['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']]) { const b = document.createElement('button'); b.textContent = t; b.dataset.l = k; b.onclick = () => { level = k; store.set('level', k); Snd.sfx('tap'); drawSelect(); }; $('#levels').append(b); }
  const on = (id, f) => ($(id).onclick = f), snd = () => { text($('#b-sound'), Snd.isOn() ? 'Sound on' : 'Sound off'); $('#b-sound').setAttribute('aria-pressed', Snd.isOn()); };
  on('#b-online', () => { Snd.sfx('tap'); online(); }); on('#b-tour', () => { Snd.sfx('tap'); select('tour'); }); on('#b-quick', () => { Snd.sfx('tap'); select('quick'); }); on('#b-local', () => select('local')); on('#b-show', () => { openShow(pickd[0], 'home'); }); on('#b-see', () => openShow(picking === 1 && mode !== 'tour' ? pickd[1] : pickd[0], 'select')); on('#b-pick', pickShown); on('#b-skip', () => { Snd.sfx('tap'); lessons?.skip(); }); on('#b-shout', () => { Snd.sfx('tap'); openShouts($('#shouts').hidden); }); $('#shouts').replaceChildren(...SHOUTS.map((t, k) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { openShouts(false); if (!ses || performance.now() - shoutAt < 1200) return; shoutAt = performance.now(); ses.shout(k); shouted(ses.me, k); }; return b; })); on('#b-snack', () => { Snd.sfx('tap'); snacks = !snacks; store.set('snacks', snacks); if (mode === 'online' && ses) ses.place(map + (snacks ? 0 : 5)); drawSelect(); }); on('#b-how', () => { howFrom = 'home'; show('how'); }); on('#b-moves', () => { howFrom = 'pause'; show('how'); });
  { const d = document.createElement('button'); d.id = 'b-dice'; d.textContent = '?'; d.setAttribute('aria-label', 'Random fighter'); d.onclick = dice; $('#faces').append(d); $$('#seats button').forEach((e, i) => { e.onclick = () => seat(i); }); $$('#select .who').forEach((e, i) => { e.onclick = () => seat(i); }); }
  on('#b-sound', () => { Snd.mute(Snd.isOn()); store.set('sound', Snd.isOn()); snd(); }); on('#b-host', () => { nick(); hostGame(); }); on('#b-join', () => { nick(); join($('#code').value); }); on('#b-share', share); on('#b-ready', ready); on('#b-pause', () => pause(true)); on('#b-resume', () => pause(false)); on('#b-quit', home); on('#b-again', again); on('#b-change', change); on('#b-leave', home); on('#b-poster', makePoster); on('#b-send', sendPoster); on('#b-save', savePoster); $('#poster .back').onclick = () => { Snd.sfx('tap'); show(pictureFrom); if (pictureFrom === 'show') poseShow(false); }; on('#b-gang', gangPhoto); $('#replay').onpointerdown = () => { stage.fx.clear(); cutNext = true; show('over'); }; $('#code').onkeydown = (e) => { if (e.key === 'Enter') $('#b-join').click(); };
  $('#nick').onchange = () => store.set('nick', cleanNick($('#nick').value));
  $('#how .back').onclick = () => show(howFrom); $('#online .back').onclick = home; $('#invite .back').onclick = () => { leaveOnline(); online(); }; $('#select .back').onclick = () => { if (picking === 1 && mode !== 'online') { picking = 0; drawSelect(); } else home(); };
  $('#show .back').onclick = () => { Snd.sfx('tap'); if (demo) { demo = null; poseShow(false); } else closeShow(); };
  { const el = $('#show'), at = (e) => local(e.clientX, e.clientY)[0]; el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; if (demo) { demo = null; poseShow(false); return; } turn.x = at(e); turn.id = e.pointerId; turn.own = true; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => { if (turn.x == null || e.pointerId !== turn.id) return; const x = at(e); turn.by += (x - turn.x) * .011; turn.x = x; }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { turn.x = null; }); }
  addEventListener('keydown', (e) => { if (screen === 'show') { const k = { ArrowLeft: () => showFighter(seen - 1), ArrowRight: () => showFighter(seen + 1), Digit1: () => playMove('s'), Digit2: () => playMove('fs'), Digit3: () => playMove('m'), Escape: () => $('#show .back').click() }[e.code]; if (k) { e.preventDefault(); k(); } return; } if (e.code === 'Escape') { if (screen === 'hud') pause(true); else if (screen === 'pause') pause(false); } }); for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, Snd.unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { Snd.sleep(document.hidden); if (document.hidden && mode !== 'online') pause(true); last = performance.now(); }); addEventListener('pagehide', () => ses?.close()); addEventListener('hashchange', () => { if (invited() && ['home', 'online'].includes(screen)) online(); });
  $('#view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('The graphics stopped. Reload the page to continue.'); }); Snd.mute(!store.get('sound', true)); snd();
  home(); stage.draw(sim, 0, { cam: CAMS.home, snap: true }); bar.style.width = '100%'; requestAnimationFrame(frame); if (invited()) online();
}
/** fill the screen where the browser lets us; harmless where it does not. iPhones do not let a page do it, only an icon on the home screen */
const page = document.documentElement, big = page.requestFullscreen || page.webkitRequestFullscreen, asApp = () => ['fullscreen', 'standalone'].some((m) => matchMedia(`(display-mode: ${m})`).matches) || navigator.standalone === true; let install = null;
function goWide() { if (globalThis.claude || !navigator.maxTouchPoints || asApp() || document.fullscreenElement || document.webkitFullscreenElement || !big) return; try { Promise.resolve(big.call(page, { navigationUI: 'hide' })).then(() => window.screen.orientation?.lock?.('landscape')).catch(() => {}); } catch { /* not here */ } }
function wideHint() {
  const b = $('#b-wide'), iphone = !big && /iPhone|iPod/.test(navigator.userAgent), see = () => (b.hidden = !!globalThis.claude || asApp() || !navigator.maxTouchPoints || !(iphone || install)); see();
  b.onclick = () => { Snd.sfx('tap'); if (install) { install.prompt(); install = null; see(); } else show('wide'); }; $('#wide .back').onclick = () => show('home');
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e; see(); }); addEventListener('appinstalled', () => { install = null; see(); });
  // any button will do, except those that open a share sheet or the pause menu: the browser allows one such thing per tap
  addEventListener('click', (e) => { const q = e.target.closest?.('button'); if (q && !['b-share', 'b-send', 'b-save', 'b-wide', 'b-pause'].includes(q.id)) goWide(); });
}
function fail(t) { $$('.screen').forEach((e) => e.classList.toggle('on', e.id === 'load')); text($('#load p'), t); }
layout(); boot().catch((e) => { console.error(e); fail(/webgl/i.test(e.message) ? 'This browser cannot draw 3D. Try an up-to-date Chrome or Safari.' : !globalThis.DecompressionStream ? 'This browser is too old for the game. Please update it.' : 'Could not load the game. Check your connection and reload.'); });
if (globalThis.PARK_TEST) globalThis.PARK_TEST({ get s() { return sim; }, set(f) { f(sim); }, get rb() { return rb; }, get ses() { return ses; }, get screen() { return screen; }, get stage() { return stage; }, get demo() { return demo; }, get turn() { return turn.by; }, auto(i, lv) { ai[i] = lv ? createAI(i, lv, 5) : null; }, get W() { return W; } });
