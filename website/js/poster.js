// A picture of the winner to send to the group chat. It is drawn on the phone and goes nowhere unless the player sends it.
import { ROSTER } from './roster.js'; import { G } from './sim.js';
const W = 1080, H = 1350, INK = '#161033', SUN = '#ffd24a', PAPER = '#fff3d6';
const line = (c, t, x, y, size, max, fill, { font = 'Bangers', stroke = size * .17, align = 'left', weight = 400 } = {}) => { c.font = `${weight} ${size}px ${font}, Impact, sans-serif`; const w = c.measureText(t).width; if (w > max) { size *= max / w; c.font = `${weight} ${size}px ${font}, Impact, sans-serif`; } c.textAlign = align; c.lineJoin = 'round'; if (stroke) { c.lineWidth = stroke; c.strokeStyle = INK; c.strokeText(t, x, y); } c.fillStyle = fill; c.fillText(t, x, y); return size; };
const wrap = (c, t, max) => { const out = ['']; for (const w of t.split(' ')) { const q = out[out.length - 1] ? out[out.length - 1] + ' ' + w : w; if (c.measureText(q).width > max && out[out.length - 1]) out.push(w); else out[out.length - 1] = q; } return out; };

export function poster(stage, s, { where, names, score, address }) {
  const w = s[G.WINNER], r = ROSTER[s[G.C0 + w]], cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.drawImage(stage.still(s, w, W, H), 0, 0, W, H);
  let g = c.createLinearGradient(0, H * .52, 0, H); g.addColorStop(0, 'rgba(13,20,64,0)'); g.addColorStop(.55, 'rgba(13,20,64,.82)'); g.addColorStop(1, 'rgba(13,20,64,.97)'); c.fillStyle = g; c.fillRect(0, H * .5, W, H * .5); g = c.createLinearGradient(0, 0, 0, 190); g.addColorStop(0, 'rgba(13,20,64,.75)'); g.addColorStop(1, 'rgba(13,20,64,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 190);
  line(c, 'JUST FIGHTER', 54, 104, 70, 520, SUN); line(c, where, W - 54, 96, 34, 440, PAPER, { font: 'Baloo', weight: 800, align: 'right', stroke: 7 });
  c.save(); c.translate(54, H - 330); c.rotate(-.045); line(c, names[w].toUpperCase() + ' WINS!', 0, 0, 176, W - 150, r.color); c.restore();
  line(c, `${names[w]} ${score[w]} : ${score[1 - w]} ${names[1 - w]}`, 54, H - 232, 58, W - 108, PAPER, { stroke: 10 }); c.font = '600 38px Baloo, sans-serif'; const q = wrap(c, `“${r.quote}”`, W - 108); q.slice(0, 2).forEach((t, i) => line(c, t, 54, H - 158 + i * 48, 38, W - 108, PAPER, { font: 'Baloo', weight: 600, stroke: 0 })); if (address) line(c, address, 54, H - 40, 30, W - 108, SUN, { font: 'Baloo', weight: 800, stroke: 0 });
  c.strokeStyle = SUN; c.lineWidth = 10; c.strokeRect(15, 15, W - 30, H - 30); return cv;
}
/** the group photo at the end of the tour */
export function groupPhoto(stage, s, champ, { address, won, now = new Date() }) {
  const W2 = 1350, H2 = 1080, r = ROSTER[champ], cv = document.createElement('canvas'); cv.width = W2; cv.height = H2; const c = cv.getContext('2d'); c.drawImage(stage.family(s, champ, W2, H2), 0, 0, W2, H2);
  let g = c.createLinearGradient(0, H2 * .72, 0, H2); g.addColorStop(0, 'rgba(13,20,64,0)'); g.addColorStop(.7, 'rgba(13,20,64,.9)'); c.fillStyle = g; c.fillRect(0, H2 * .7, W2, H2 * .3); g = c.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, 'rgba(13,20,64,.75)'); g.addColorStop(1, 'rgba(13,20,64,0)'); c.fillStyle = g; c.fillRect(0, 0, W2, 170);
  line(c, 'JUST FIGHTER', 54, 100, 66, 520, SUN); line(c, 'Trg kralja Tomislava, Samobor', W2 - 54, 92, 34, 640, PAPER, { font: 'Baloo', weight: 800, align: 'right', stroke: 7 });
  const m = now.getMonth(), d = now.getDate(), title = won ? `${r.name.toUpperCase()}, CHAMPION OF SAMOBOR!` : m === 11 && d > 19 && d < 28 ? 'SRETAN BOŽIĆ!' : m === 11 && d > 27 || m === 0 && d < 9 ? 'SRETNA NOVA GODINA!' : `${r.name.toUpperCase()} AND FRIENDS`;
  line(c, title, W2 / 2, H2 - 108, 112, W2 - 120, r.color, { align: 'center' }); line(c, (won ? 'Five fights, no hard feelings, kremšnite for everyone.' : 'Thirteen friends. Three places. Zero dignity.') + (address ? '  ' + address : ''), W2 / 2, H2 - 48, 36, W2 - 120, PAPER, { font: 'Baloo', weight: 600, align: 'center', stroke: 0 });
  c.strokeStyle = SUN; c.lineWidth = 10; c.strokeRect(15, 15, W2 - 30, H2 - 30); return cv;
}
export const asFile = (cv, name) => new Promise((ok) => cv.toBlob((b) => ok(new File([b], name, { type: 'image/jpeg' })), 'image/jpeg', .9));
