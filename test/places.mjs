// node test/places.mjs trg out.jpg [me foe] [x0 x1]: the three rounds of one place, as the fight camera sees them
import { serve, launch } from './shot.mjs'; import fs from 'node:fs';
const [map = 'trg', out = 'test/out/places.jpg', me = 8, foe = 2, x0 = -700, x1 = 700, rounds = '1,2,3', cam] = process.argv.slice(2), s = await serve(), b = await launch(), pg = await b.newPage({ viewport: { width: 1280, height: 590 } });
pg.on('pageerror', (e) => console.log('ERR', e.message, e.stack?.split('\n').slice(0, 4).join('|'))); pg.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/404|GPU stall/.test(m.text()) && console.log(m.text().slice(0, 700)));
await pg.goto(s.url + '/test/play.html?anime'); await pg.waitForFunction('window.ready', null, { timeout: 60000 });
let i = 0; for (const r of rounds.split(',')) { const u = await pg.evaluate(([map, me, foe, r, x0, x1, cam]) => { window.CAM = cam ? cam.split(',').map(Number) : null; window.map(map); start(+me, +foe, +r); put(+x0, +x1); run(12); put(+x0, +x1); run(1); const t = performance.now(); return document.getElementById('c').toDataURL('image/jpeg', .9); }, [map, me, foe, r, x0, x1, cam]); fs.writeFileSync(out.replace('.jpg', `_${r}.jpg`), Buffer.from(u.split(',')[1], 'base64')); }
await b.close(); s.close();
