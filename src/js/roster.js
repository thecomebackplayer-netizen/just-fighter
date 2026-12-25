// Names, colours and frame data for every fighter.
// To rename someone, change `name` (big title) and `short` (health bar). Nothing else depends on them.
//
// Frame data is in 60ths of a second, distances in millimetres, health is 1800 by default.
//   names and about: what the menus call a move, and one line on what it does
//   su startup, ac active, rc recovery, dmg damage, hs hitstun, bs blockstun, kb pushback
//   y0..y1 height of the hit (a crouching fighter is 1150 tall, a standing one 1750)
//   lvl: h high, m mid (beats crouch-block), l low (beats stand-block), t throw, p none
//   bench: which throw scene a grab starts, tie: which one a clean hit starts (3 rope, 4 rubber band and over the shoulder, 5 barbell, 6 viljamovka, 7 made you look, 8 on the bonnet, 9 the printer, 10 the bench, 11 up the rock face), bounce: a ball that comes up again
//   aim: the ball comes down where the other one stands, after this many frames (halfway it looks again), halt: a guard stops the rush, fs: a projectile of the forward special
//   ward: while it is active every blow and every flying thing is refused, late: the frames of it that only refuse
//   rage: turns Damir into Dado, armor: hits it shrugs off, invul: frames nothing can touch it
//   adv forward speed during startup+active, multi/gap repeated hits, launch upward speed

export const NORMALS = {
  p1:  { su: 8,  ac: 3,  rc: 10, dmg: 50,  hs: 17, bs: 12, kb: 26, rng: 900,  y0: 1250, y1: 1600, lvl: 'h', adv: 8,  next: { P: 'p2' }, cancel: 1, anim: 'jab', w: 0 },
  p2:  { su: 7,  ac: 3,  rc: 13, dmg: 55,  hs: 19, bs: 14, kb: 26, rng: 930,  y0: 1250, y1: 1600, lvl: 'h', adv: 14, next: { P: 'p3', K: 'pk' }, cancel: 1, anim: 'cross', w: 0 },
  p3:  { su: 13, ac: 3,  rc: 24, dmg: 95,  hs: 24, bs: 13, kb: 62, rng: 980,  y0: 800,  y1: 1500, lvl: 'm', adv: 20, cancel: 1, anim: 'hook', w: 1 },
  pk:  { su: 15, ac: 4,  rc: 24, dmg: 85,  hs: 22, bs: 12, kb: 40, rng: 1050, y0: 0,    y1: 420,  lvl: 'l', adv: 8,  kd: 1, anim: 'sweep', w: 1 },
  k:   { su: 14, ac: 4,  rc: 17, dmg: 115, hs: 23, bs: 15, kb: 60, rng: 1120, y0: 750,  y1: 1450, lvl: 'm', adv: 14, cancel: 1, anim: 'kick', w: 1 },
  fk:  { su: 17, ac: 4,  rc: 25, dmg: 105, hs: 40, bs: 15, kb: 18, rng: 1000, y0: 600,  y1: 1700, lvl: 'm', adv: 18, launch: 128, anim: 'launcher', w: 2 },
  dp:  { su: 10, ac: 3,  rc: 13, dmg: 45,  hs: 16, bs: 12, kb: 22, rng: 900,  y0: 0,    y1: 600,  lvl: 'l', adv: 0,  cancel: 1, crouch: 1, anim: 'lowpoke', w: 0 },
  dk:  { su: 19, ac: 4,  rc: 27, dmg: 100, hs: 26, bs: 13, kb: 40, rng: 1180, y0: 0,    y1: 400,  lvl: 'l', adv: 6,  kd: 1, crouch: 1, anim: 'sweep', w: 1 },
  ap:  { su: 6,  ac: 14, rc: 10, dmg: 80,  hs: 22, bs: 15, kb: 34, rng: 820,  y0: -250, y1: 900,  lvl: 'a', adv: 0,  air: 1, anim: 'airpunch', w: 1 },
  ak:  { su: 8,  ac: 12, rc: 10, dmg: 105, hs: 24, bs: 16, kb: 48, rng: 950,  y0: -300, y1: 800,  lvl: 'a', adv: 0,  air: 1, anim: 'airkick', w: 1 },
  g:   { su: 10, ac: 2,  rc: 25, dmg: 165, hs: 0,  bs: 0,  kb: 0,  rng: 930,  y0: 1200, y1: 1700, lvl: 't', adv: 12, tech: 1, anim: 'grab', w: 1 },
};

const F = (o) => o;

export const ROSTER = [
  F({
    id: 'shades', name: 'Nidjo', short: 'NIDJO',
    tag: 'Grindcore singer. Very relaxed.',
    quote: 'Puff, puff, pass out.',
    hello: ['Volume at eleven?', 'This one is called Bench of Doom.'],
    color: '#4aa3ff', stats: { Speed: 3, Power: 3, Reach: 5, Tricks: 4 },
    hp: 1830, walkF: 27, walkB: 22, dashV: 78, dmgPct: 99,
    names: { s: 'Puff puff pass', fs: 'Grindcore growl', m: 'BLEEEGH' },
    about: { s: 'Blows a slow cloud. Whoever stands in it goes dizzy.', fs: 'Three growls that push everyone back.', m: 'A wall of noise across the whole park.' },
    s:  { su: 20, ac: 1, rc: 29, dmg: 70, hs: 21, bs: 16, kb: 26, lvl: 'm', proj: 'smoke', dizzy: 40, anim: 'puffpass', w: 1, sp: 1 },
    fs: { su: 15, ac: 19, rc: 24, dmg: 46, hs: 20, bs: 14, kb: 34, rng: 1450, y0: 700, y1: 1650, lvl: 'm', adv: 6, multi: 3, gap: 7, kdLast: 1, anim: 'growl', w: 1, sp: 1 },
    m:  { su: 8, ac: 41, rc: 34, dmg: 98, hs: 26, bs: 20, kb: 26, rng: 9500, y0: 700, y1: 1500, lvl: 'm', adv: 0, multi: 5, gap: 9, kdLast: 1, anim: 'megaGrind', w: 2, sp: 1, mega: 1, fx: 'beam' },
  }),
  F({
    id: 'maestro', name: 'Vujca', short: 'VUJCA',
    tag: 'The sea is two hours away. The waves come anyway.',
    quote: 'You did not lose. You wiped out.',
    hello: ['Surf is up. In the middle of Samobor.', 'Sorry, I had to wax the board.'],
    color: '#ff4f5e', stats: { Speed: 2, Power: 4, Reach: 4, Tricks: 4 },
    hp: 1890, walkF: 25, walkB: 20, dashV: 74, dmgPct: 98,
    names: { s: 'Boomerang board', fs: 'Three-sixty', m: 'Monster wave' },
    about: { s: 'The surfboard flies out, and comes back for a second hit.', fs: 'Three full turns on the board, no water needed.', m: 'Calls the sea, and the sea comes. Very high, very wet.' },
    s:  { su: 17, ac: 1, rc: 25, dmg: 60, hs: 20, bs: 15, kb: 28, lvl: 'm', proj: 'board', anim: 'throwboard', w: 1, sp: 1 },
    fs: { su: 14, ac: 25, rc: 20, dmg: 52, hs: 20, bs: 15, kb: 24, rng: 950, y0: 900, y1: 1650, lvl: 'm', adv: 38, multi: 3, gap: 9, kdLast: 1, anim: 'threesixty', w: 1, sp: 1 },
    m:  { su: 10, ac: 1, rc: 44, dmg: 82, hs: 24, bs: 18, kb: 30, lvl: 'm', proj: 'wave', anim: 'bigwave', w: 2, sp: 1, mega: 1 },
  }),
  F({
    id: 'puffer', name: 'Dino', short: 'DINO',
    tag: 'One jacket, one bottle of Jameson, zero regrets.',
    quote: 'One hand for you, one hand for the bottle.',
    hello: ['To your health. Not yours. Mine.', 'I brought a friend. Triple distilled.'],
    color: '#c2413a', stats: { Speed: 3, Power: 4, Reach: 3, Tricks: 4 },
    hp: 1830, walkF: 27, walkB: 21, dashV: 78, dmgPct: 97,
    names: { s: 'Jameson breath', fs: 'Puff bounce', m: 'Bottoms up' },
    about: { s: 'One sip, one breath. Everyone in front goes dizzy.', fs: 'The jacket fills up and takes the first hit for you.', m: 'The whole bottle goes down, and Dino rolls off like a ball.' },
    s:  { su: 18, ac: 3, rc: 25, dmg: 45, hs: 26, bs: 16, kb: 14, rng: 1650, y0: 850, y1: 1700, lvl: 'm', adv: 0, dizzy: 48, anim: 'jameson', w: 1, sp: 1 },
    fs: { su: 19, ac: 7, rc: 30, dmg: 128, hs: 28, bs: 12, kb: 66, rng: 850, y0: 500, y1: 1600, lvl: 'm', adv: 62, armor: 1, kd: 1, anim: 'puff', w: 2, sp: 1, inflate: 1 },
    m:  { su: 8, ac: 46, rc: 32, dmg: 98, hs: 26, bs: 18, kb: 60, rng: 1050, y0: 0, y1: 1700, lvl: 'm', adv: 95, multi: 5, gap: 9, kdLast: 1, armor: 9, anim: 'megaPuffer', w: 2, sp: 1, mega: 1, inflate: 2 },
  }),
  F({
    id: 'zip', name: 'Fabo', short: 'FABO',
    tag: 'Dances like nobody is watching.',
    quote: 'Excuse me. The belly and I need a moment.',
    hello: ['Belly first, questions later.', 'Watch the fingers. No, watch the belly.'],
    color: '#ff9a2e', stats: { Speed: 5, Power: 2, Reach: 3, Tricks: 3 },
    hp: 1810, walkF: 32, walkB: 26, dashV: 92, dmgPct: 105,
    names: { s: 'Dum dum vodka', fs: 'Faballerina', m: 'Vodka express' },
    about: { s: 'A swig, then the belly speaks. Twice.', fs: 'Tutu, pirouette, grand jeté. Three slaps and a curtsy.', m: 'Tiny steps, floppy wrists, eight slaps, one belly. Not a drop spilled.' },
    s:  { su: 17, ac: 14, rc: 33, dmg: 84, hs: 24, bs: 11, kb: 18, rng: 840, y0: 500, y1: 1700, lvl: 'm', adv: 40, multi: 2, gap: 9, kdLast: 1, anim: 'dumdum', w: 2, sp: 1 },
    fs: { su: 14, ac: 21, rc: 22, dmg: 46, hs: 19, bs: 12, kb: 20, rng: 860, y0: 850, y1: 1600, lvl: 'm', adv: 56, multi: 3, gap: 7, kdLast: 1, anim: 'tiptoe', w: 0, sp: 1 },
    m:  { su: 7, ac: 57, rc: 30, dmg: 84, hs: 22, bs: 16, kb: 14, rng: 1000, y0: 300, y1: 1700, lvl: 'm', adv: 110, multi: 8, gap: 7, kdLast: 1, anim: 'megaZip', w: 1, sp: 1, mega: 1, fx: 'speed' },
  }),
  F({
    id: 'baron', name: 'Damir', short: 'DAMIR',
    tag: 'Not impressed. Hide the Schnaps.',
    quote: 'I am still not impressed.',
    hello: ['I have seen better.', 'Is this it?'],
    color: '#8fb36b', stats: { Speed: 2, Power: 5, Reach: 2, Tricks: 4 },
    hp: 1890, walkF: 24, walkB: 19, dashV: 72, dmgPct: 98,
    names: { s: 'Not impressed', fs: 'Take a seat', m: 'Schnaps! Dado!' },
    about: { s: 'Arms crossed. Hit them now and you get dizzy yourself.', fs: 'Puts the other one firmly on a park bench. Cannot be blocked.', m: 'One bottle of Schnaps and Damir is Dado for nine seconds.' },
    s:  { su: 3, ac: 24, rc: 17, dmg: 60, hs: 0, bs: 0, kb: 20, lvl: 'p', parry: 1, dizzy: 52, anim: 'stare', w: 1, sp: 1 },
    fs: { su: 19, ac: 4, rc: 34, dmg: 215, hs: 0, bs: 0, kb: 0, rng: 960, y0: 1200, y1: 1700, lvl: 't', adv: 30, bench: 1, anim: 'grab', w: 2, sp: 1 },
    m:  { su: 30, ac: 1, rc: 12, dmg: 0, hs: 0, bs: 0, kb: 0, lvl: 'p', invul: 43, rage: 1, anim: 'schnaps', w: 2, sp: 1, mega: 1 },
  }),
  F({
    id: 'kremsnita', name: 'Mimi', short: 'MIMI',
    tag: 'Half man, half iron.',
    quote: 'Knot bad. Get it? Knot?',
    hello: ['Compiling your defeat.', 'Wind from the west, trouble from me.'],
    color: '#ffb03a', stats: { Speed: 3, Power: 4, Reach: 4, Tricks: 4 },
    hp: 1980, walkF: 28, walkB: 22, dashV: 80, dmgPct: 114,
    names: { s: 'Paper boats', fs: 'Free climb', m: 'Captain\'s knot' },
    about: { s: 'Folds a paper boat and sends it off at full speed.', fs: 'Hold by hold up the opponent, flag on the summit, backflip down.', m: 'Cap on, rope out. The opponent is hauled in and tied to a bollard.' },
    s:  { su: 18, ac: 1, rc: 27, dmg: 88, hs: 23, bs: 17, kb: 32, lvl: 'm', proj: 'boat', anim: 'boats', w: 1, sp: 1 },
    fs: { su: 20, ac: 5, rc: 28, dmg: 143, hs: 0, bs: 13, kb: 24, rng: 960, y0: 500, y1: 2100, lvl: 'm', adv: 36, tie: 11, anim: 'climb', w: 2, sp: 1 },
    m:  { su: 18, ac: 6, rc: 36, dmg: 385, hs: 50, bs: 26, kb: 50, rng: 3000, y0: 300, y1: 1700, lvl: 'm', adv: 0, tie: 3, anim: 'lasso', w: 2, sp: 1, mega: 1 },
  }),
  F({
    id: 'heki', name: 'Heki', short: 'HEKI',
    tag: 'Electrical engineer. His lectures come with a bench.',
    quote: 'Have you tried turning yourself off and on again?',
    hello: ['Is this park grounded?', 'Relax. It is only 400 volts.'],
    color: '#ffd84a', stats: { Speed: 4, Power: 3, Reach: 5, Tricks: 3 },
    hp: 1900, walkF: 29, walkB: 23, dashV: 82, dmgPct: 108,
    names: { s: 'Live wire', fs: 'Special delivery', m: 'Ohm\'s lullaby' },
    about: { s: 'A cable that cracks like a whip, with a spark at the end.', fs: 'A parcel, just for you. Whoever looks inside sees stars.', m: 'Ohm\'s law puts you to sleep, the bench keeps you, and then he plugs it in.' },
    s:  { su: 15, ac: 4, rc: 21, dmg: 100, hs: 23, bs: 17, kb: 44, rng: 1720, y0: 800, y1: 1650, lvl: 'm', adv: 4, anim: 'livewire', w: 1, sp: 1 },
    fs: { su: 17, ac: 4, rc: 21, dmg: 98, hs: 28, bs: 14, kb: 14, rng: 1120, y0: 700, y1: 1650, lvl: 'm', adv: 26, dizzy: 58, anim: 'parcel', w: 1, sp: 1 },
    m:  { su: 15, ac: 8, rc: 34, dmg: 375, hs: 50, bs: 24, kb: 30, rng: 1900, y0: 300, y1: 1700, lvl: 'm', adv: 0, tie: 10, anim: 'lullaby', w: 1, sp: 1, mega: 1 },
  }),
  F({
    id: 'hrc', name: 'Hrc', short: 'HRC',
    tag: 'Friendly giant. Never misses lunch.',
    quote: 'Wake me when somebody serious arrives.',
    hello: ['Five more minutes.', 'Can we do this lying down?'],
    color: '#7fa0d0', stats: { Speed: 2, Power: 5, Reach: 3, Tricks: 3 },
    hp: 1860, walkF: 24, walkB: 19, dashV: 72, dmgPct: 97,
    names: { s: 'Krafna bowling', fs: 'Lunch rush', m: 'Sunday siesta' },
    about: { s: 'A rolling doughnut that takes the legs away.', fs: 'Nobody stands between Hrc and lunch. Shrugs off one hit.', m: 'Up like a feather, down like a wardrobe.' },
    s:  { su: 19, ac: 1, rc: 28, dmg: 84, hs: 23, bs: 16, kb: 34, lvl: 'l', proj: 'krafna', kd: 1, anim: 'bowl', w: 1, sp: 1 },
    fs: { su: 18, ac: 13, rc: 32, dmg: 116, hs: 28, bs: 12, kb: 66, rng: 860, y0: 400, y1: 1600, lvl: 'm', adv: 62, kd: 1, armor: 1, anim: 'rush', w: 2, sp: 1 },
    m:  { su: 30, ac: 4, rc: 38, dmg: 345, hs: 50, bs: 24, kb: 40, rng: 2500, y0: 0, y1: 700, lvl: 'm', adv: 20, launch: 122, armor: 2, anim: 'siesta', w: 2, sp: 1, mega: 1 },
  }),
  F({
    id: 'kud', name: 'Kud', short: 'KUD',
    tag: 'Streetball legend. Only passes at your head.',
    quote: 'Nothing but net. And a bit of nose.',
    hello: ['Check up. Your ball.', 'First to one. I am the one.'],
    color: '#6cc7b8', stats: { Speed: 5, Power: 3, Reach: 3, Tricks: 4 },
    hp: 1850, walkF: 31, walkB: 25, dashV: 88, dmgPct: 100,
    names: { s: 'Bounce pass', fs: 'Ankle breaker', m: 'Slam dunk' },
    about: { s: 'The ball bounces once, then finds a belly.', fs: 'A low dribble, left, right, and the ankles are gone.', m: 'The hoop comes down, the ball goes in, and so does your head.' },
    s:  { su: 18, ac: 1, rc: 27, dmg: 84, hs: 23, bs: 16, kb: 34, lvl: 'm', proj: 'ball', anim: 'bpass', w: 1, sp: 1 },
    fs: { su: 13, ac: 13, rc: 27, dmg: 102, hs: 26, bs: 11, kb: 34, rng: 880, y0: 0, y1: 420, lvl: 'l', adv: 62, kd: 1, anim: 'crossover', w: 1, sp: 1 },
    m:  { su: 30, ac: 5, rc: 36, dmg: 335, hs: 50, bs: 24, kb: 44, rng: 1000, y0: 900, y1: 2300, lvl: 'm', adv: 66, launch: 118, armor: 2, anim: 'dunk', w: 2, sp: 1, mega: 1 },
  }),
  F({
    id: 'zula', name: 'Zula', short: 'ZULA',
    tag: 'One deck, two islands, three printers. All of them running.',
    quote: 'Good game. The print will be ready in nine hours.',
    hello: ['Shuffle up and deal.', 'Wait, I have to level the bed first.'],
    color: '#c08be8', stats: { Speed: 4, Power: 3, Reach: 4, Tricks: 5 },
    hp: 1910, walkF: 26, walkB: 21, dashV: 76, dmgPct: 111,
    names: { s: 'Goblin tokens', fs: 'Counterspell', m: 'Layer by layer' },
    about: { s: 'One red card, three goblins. They run straight for the shins.', fs: 'Two blue mana and a "no". Blows and flying things bounce right off.', m: 'The printer lands, prints you to 99 percent, and then it makes spaghetti.' },
    s:  { su: 16, ac: 1, rc: 28, dmg: 43, hs: 18, bs: 12, kb: 18, lvl: 'm', proj: 'goblins', anim: 'tokens', w: 0, sp: 1 },
    fs: { su: 5, ac: 20, rc: 17, dmg: 95, hs: 26, bs: 13, kb: 90, rng: 860, y0: 300, y1: 1750, lvl: 'm', ward: 1, late: 9, anim: 'counterspell', w: 1, sp: 1 },
    m:  { su: 16, ac: 8, rc: 34, dmg: 375, hs: 50, bs: 26, kb: 30, rng: 2300, y0: 0, y1: 1700, lvl: 'm', tie: 9, anim: 'print', w: 2, sp: 1, mega: 1 },
  }),
  F({
    id: 'perky', name: 'Perky', short: 'PERKY',
    tag: 'Judo sensei with a home gym. The jokes are free.',
    quote: 'Made you look. Now bow, and once more.',
    hello: ['Wait, what is that on your shirt?', 'Welcome to my gym. Mind the sofa.'],
    color: '#5b8dff', stats: { Speed: 3, Power: 5, Reach: 4, Tricks: 4 },
    hp: 1960, walkF: 28, walkB: 22, dashV: 82, dmgPct: 110,
    names: { s: 'On your shirt', fs: 'Rubber band', m: 'One more rep' },
    about: { s: '"What is that on your shirt?" They look down. They always do.', fs: 'The gym band brings them in, judo sends them out again.', m: 'Lifts you like a barbell, counts badly, then drops you. Ippon!' },
    s:  { su: 15, ac: 4, rc: 25, dmg: 112, hs: 0, bs: 13, kb: 30, rng: 1020, y0: 900, y1: 1600, lvl: 'm', adv: 22, tie: 7, anim: 'shirt', w: 1, sp: 1 },
    fs: { su: 21, ac: 4, rc: 32, dmg: 150, hs: 0, bs: 15, kb: 30, rng: 2300, y0: 1200, y1: 1500, lvl: 'h', adv: 0, tie: 4, anim: 'band', w: 1, sp: 1 },
    m:  { su: 14, ac: 5, rc: 36, dmg: 370, hs: 50, bs: 24, kb: 40, rng: 980, y0: 500, y1: 1700, lvl: 'm', adv: 84, armor: 2, tie: 5, anim: 'sleeve', w: 2, sp: 1, mega: 1 },
  }),
  F({
    id: 'alvir', name: 'Alvir', short: 'ALVIR',
    tag: 'Karate master. Also needs to see your receipts.',
    quote: 'Everything is in order. Except you.',
    hello: ['Receipts, please.', 'First I count. Then I kick.'],
    color: '#e2574c', stats: { Speed: 3, Power: 4, Reach: 4, Tricks: 4 },
    hp: 1820, walkF: 28, walkB: 23, dashV: 80, dmgPct: 100,
    names: { s: 'Paperwork', fs: 'Board meeting', m: 'Viljamovka' },
    about: { s: 'Two forms, signed and stamped. Both of them arrive.', fs: 'One chop through the whole archive. Shrugs off one hit.', m: 'Pear in the bottle, three rounds, and you stay drunk for a while.' },
    s:  { su: 17, ac: 1, rc: 28, dmg: 48, hs: 19, bs: 14, kb: 22, lvl: 'm', proj: 'papers', anim: 'paperwork', w: 0, sp: 1 },
    fs: { su: 19, ac: 4, rc: 28, dmg: 126, hs: 28, bs: 12, kb: 60, rng: 1060, y0: 400, y1: 1900, lvl: 'm', adv: 36, kd: 1, armor: 1, anim: 'chop', w: 2, sp: 1 },
    m:  { su: 15, ac: 5, rc: 36, dmg: 285, hs: 50, bs: 24, kb: 40, rng: 1000, y0: 500, y1: 1700, lvl: 'm', adv: 82, armor: 2, tie: 6, anim: 'viljamovka', w: 2, sp: 1, mega: 1 },
  }),
  F({
    id: 'maho', name: 'Maho', short: 'MAHO',
    tag: 'Drives electric. Sleeps never. One more game.',
    quote: 'Good game. And next time I take a taxi.',
    hello: ['Sorry I am late. The car was charging.', 'One more game. Then I sleep.'],
    color: '#9be33c', stats: { Speed: 3, Power: 3, Reach: 5, Tricks: 5 },
    hp: 1890, walkF: 30, walkB: 25, dashV: 86, dmgPct: 106,
    names: { s: 'One more game', fs: 'Step-back three', m: 'One for the road' },
    about: { s: 'It is 3 a.m. and he draws the one card he needed. It has wings.', fs: 'One step back, a high arc, and it comes down on your head.', m: 'One sip, one silent car, one loud airbag. Do not try it at home.' },
    s:  { su: 18, ac: 1, rc: 25, dmg: 88, hs: 23, bs: 16, kb: 38, lvl: 'm', proj: 'dragon', anim: 'topdeck', w: 1, sp: 1 },
    fs: { su: 17, ac: 1, rc: 20, dmg: 104, hs: 27, bs: 15, kb: 26, lvl: 'm', adv: -26, proj: 'three', anim: 'stepback', w: 1, sp: 1 },
    m:  { su: 14, ac: 30, rc: 36, dmg: 300, hs: 50, bs: 24, kb: 60, rng: 980, y0: 0, y1: 1500, lvl: 'm', adv: 102, armor: 2, halt: 1, tie: 8, anim: 'joyride', w: 2, sp: 1, mega: 1 },
  }),
];

/** What a bottle of Schnaps does to Damir. Lasts RAGE frames; he never blocks worse, he only hits harder, walks faster and shrugs off one hit when he swings big. */
export const RAGE = 60 * 9;
export const DADO = {
  ...ROSTER[4], name: 'Dado', short: 'DADO', walkF: 30, walkB: 22, dashV: 86, dmgPct: 122, names: { s: 'Dado roar', fs: 'Freight train', m: '' }, dado: 1,
  k:  { ...NORMALS.k, su: 15, armor: 1 }, fk: { ...NORMALS.fk, armor: 1 }, p3: { ...NORMALS.p3, armor: 1 },
  s:  { su: 18, ac: 6, rc: 30, dmg: 95, hs: 26, bs: 18, kb: 90, rng: 1750, y0: 0, y1: 1700, lvl: 'm', adv: 0, kd: 1, armor: 1, anim: 'roar', w: 2, sp: 1 },
  fs: { su: 17, ac: 16, rc: 32, dmg: 135, hs: 28, bs: 13, kb: 70, rng: 880, y0: 300, y1: 1600, lvl: 'm', adv: 82, kd: 1, armor: 2, anim: 'train', w: 2, sp: 1 },
};
/** the fighters in the order of ROSTER, then Dado */
export const FORMS = [...ROSTER, DADO];

// Projectiles. g gravity per frame, acc change in speed per frame, hits before it is used up, r half-width.
export const PROJ = {
  smoke:   { x: 520, y: 1250, vx: 46, vy: 0,   g: 0, acc: 0,  r: 260, h: 260, life: 150, hits: 1, gap: 0 },
  board:   { x: 550, y: 1200, vx: 104, vy: 0,  g: 0, acc: -2, r: 170, h: 150, life: 112, hits: 2, gap: 22 },
  wave:    { x: 700, y: 1000, vx: 62, vy: 0,   g: 0, acc: 0,  r: 420, h: 700, life: 150, hits: 6, gap: 8, kdLast: 1, mega: 1 },
  boat:    { x: 480, y: 900,  vx: 76, vy: 0,   g: 0, acc: 0,  r: 170, h: 200, life: 120, hits: 1, gap: 0 },
  krafna:  { x: 520, y: 220,  vx: 68, vy: 0,   g: 0, acc: 0,  r: 190, h: 200, life: 130, hits: 1, gap: 0 },
  ball:    { x: 560, y: 1050, vx: 90, vy: -44, g: 4, acc: 0,  r: 170, h: 260, life: 130, hits: 1, gap: 0, bounce: 62 },
  goblins: { x: 640, y: 300, vx: 86, vy: 0,    g: 0, acc: 0,  r: 330, h: 300, life: 120, hits: 3, gap: 6 },
  dragon:  { x: 620, y: 1260, vx: 78, vy: 0,   g: 0, acc: 0,  r: 230, h: 200, life: 130, hits: 1, gap: 0 },
  three:   { x: 260, y: 1980, vx: 0,  vy: 84,  g: 5, acc: 0,  r: 240, h: 170, life: 100, hits: 1, gap: 0, aim: 34, fs: 1 },
  papers:  { x: 540, y: 1180, vx: 82, vy: 0,   g: 0, acc: 0,  r: 210, h: 200, life: 130, hits: 2, gap: 8 },
};
export const PROJ_ID = Object.keys(PROJ);

// Every form's moves in one flat list, so the simulation can store a move as a number.
export const MOVE_KEYS = [...Object.keys(NORMALS), 's', 'fs', 'm'];
export const MOVE_ID = Object.fromEntries(MOVE_KEYS.map((k, i) => [k, i]));
const table = FORMS.map((c) => MOVE_KEYS.map((k) => c[k] || NORMALS[k]));
export const moveOf = (ch, id) => table[ch][id];

/** what some of them say when they meet: 'first>second' */
export const RIVALS = {
  'puffer>baron': 'Jameson or Schnaps?', 'baron>puffer': 'Schnaps. Always Schnaps.', 'zip>puffer': 'I drink vodka. We are not the same.', 'puffer>zip': 'Your bottle has no harp on it.', 'kud>kremsnita': 'Nets, ropes, what is the difference?', 'kremsnita>kud': 'Mine come with a boat.', 'heki>hrc': 'You look tired. Ohm\'s law?', 'hrc>heki': 'Yes please. I brought a pillow.', 'heki>zula': 'Your printer has no ground wire.', 'zula>heki': 'It has never complained.', 'heki>zip': 'That zip conducts, you know.', 'zip>heki': 'The belly is insulated.',
  'maestro>shades': 'You scare the dolphins, man.', 'shades>maestro': 'BLEEEGH. That was for the dolphins.', 'hrc>zula': 'Can you print a sofa?', 'zula>hrc': 'Yes. It takes until March.', 'heki>maestro': 'Water and electricity. Bad idea.', 'maestro>heki': 'Best idea all day.', 'maestro>kremsnita': 'You need a boat for that?', 'kremsnita>maestro': 'You need a wave for that?', 'kud>hrc': 'You are in the paint, sleepy.', 'hrc>kud': 'I play from the bed.', 'baron>zula': 'I raise my eyebrow.', 'zula>baron': 'In response, I counter it.',
  'perky>alvir': 'Karate is judo with worse manners.', 'alvir>perky': 'And who paid for that mat?', 'alvir>puffer': 'Is that bottle a business expense?', 'puffer>alvir': 'It is medicine.', 'alvir>zula': 'How much for this piece of cardboard?', 'zula>alvir': 'Please do not tell anyone.', 'perky>hrc': 'The bigger they are, the nicer the arc.', 'hrc>perky': 'Will there be a mat? I might stay there.', 'baron>alvir': 'The Schnaps is homemade.', 'alvir>baron': 'Mine has a pear in it.', 'perky>shades': 'We bow in silence here.', 'shades>perky': 'Silence? BLEEEGH.', 'perky>zip': 'Nice belly. Want to borrow a dumbbell?', 'zip>perky': 'It is a keg. I do not need a six-pack.', 'perky>kremsnita': 'Upper body day, every day?', 'kremsnita>perky': 'You have a gym at home? I am the gym.',
  'maho>heki': 'Do you have a charger?', 'heki>maho': 'Three phases. Do not lick it.', 'maho>kud': 'I only shoot threes.', 'kud>maho': 'Then who gets the rebound?', 'maho>alvir': 'The car is a company car.', 'alvir>maho': 'And which company is that?', 'maho>baron': 'I am driving. Just the one.', 'baron>maho': 'Give me the keys.', 'maho>zula': 'I play online. No shuffling.', 'zula>maho': 'Mine smells like cardboard. Yours?', 'maho>hrc': 'Went to bed at five.', 'hrc>maho': 'I got up at five. In the afternoon.', 'maho>zip': 'You need a lift?', 'zip>maho': 'I would rather run. Like this.',
};
