// node test/practice.mjs: the practice lessons on the screen, skipped and solved
import { serve, launch } from './shot.mjs';
const s = await serve(0, process.env.DIR || 'src'), b = await launch(), errs = [], c = await b.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true });
await c.addInitScript(() => { window.PARK_TEST = (x) => (window.T = x); });
const open = async (h = '') => { const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(s.url + '/' + h); await p.waitForFunction(() => window.T?.screen && T.screen !== 'load', null, { timeout: 40000 }); return p; };
const A = await open(); await A.evaluate(() => { T.stage.auto = false; });
await A.tap('#b-quick'); await A.tap('#b-ready'); await A.tap('#faces button:nth-child(4)'); await A.tap('#levels button:nth-child(1)'); await A.tap('#b-ready');
await A.waitForFunction(() => T.screen === 'hud' && T.s[1] === 1, null, { timeout: 40000 });
await A.screenshot({ path: 'test/out/l0.jpg', type: 'jpeg' }); console.log('first lesson:', await A.textContent('#lesson p'));
for (let i = 0; i < 6; i++) await A.tap('#b-skip'); await A.waitForTimeout(400); await A.screenshot({ path: 'test/out/l1.jpg', type: 'jpeg' }); console.log('after six skips:', await A.textContent('#lesson'));
await A.keyboard.down('KeyI'); await A.waitForFunction(() => document.querySelector('#lesson').classList.contains('ok'), null, { timeout: 15000 }); await A.keyboard.up('KeyI'); await A.screenshot({ path: 'test/out/l2.jpg', type: 'jpeg' }); console.log('solved with a real key');
console.log(errs.length ? errs : 'no errors'); await b.close(); s.close();
