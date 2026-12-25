// Makes the stand-alone website in website/ : the same game plus a strict content policy, an icon for the home screen and full screen. Upload that folder to any https host.
import fs from 'fs';
const OUT = 'website';
// left out: the big readable copy of the fighters, and the pictures only the older photo look needs
const skip = /assets\/(fighters\.json|fighters-packed\.json|tex\/\w+_(face|skin|cloth|hair)\.\w+)$/;
fs.rmSync(OUT, { recursive: true, force: true }); fs.cpSync('src', OUT, { recursive: true, filter: (f) => !skip.test(f.replaceAll('\\', '/')) }); fs.cpSync('tools/web', OUT, { recursive: true });
const swap = (f, pairs) => { let t = fs.readFileSync(`${OUT}/${f}`, 'utf8'); for (const [a, b] of pairs) { if (!t.includes(a)) throw new Error(`${f}: nothing like ${a}`); t = t.replace(a, b); } fs.writeFileSync(`${OUT}/${f}`, t); };
// the packed fighters as plain bytes: a quarter smaller than inside JSON
fs.writeFileSync(`${OUT}/assets/fighters.bin`, Buffer.from(JSON.parse(fs.readFileSync('src/assets/fighters-packed.json')).gz, 'base64')); swap('js/view/fighter.js', [["'-packed.json'", "'.bin'"]]); swap('js/main.js', [['const total = 13.6e6', 'const total = 11.6e6']]);
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; manifest-src 'self'; connect-src 'self' https://0.peerjs.com wss://0.peerjs.com https://*.metered.live; base-uri 'none'; form-action 'none'";
swap('index.html', [[/<meta name="claude:search"[^>]*>\n/.exec(fs.readFileSync('src/index.html', 'utf8'))[0], ''], ['<claude-share></claude-share>', ''], ['<meta charset="utf-8">', `<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex">
<meta property="og:title" content="Just Fighter"><meta property="og:description" content="Come fight me in the park!">
<link rel="icon" href="icon.svg"><link rel="apple-touch-icon" href="icon-180.png"><link rel="manifest" href="manifest.json">
<meta name="apple-mobile-web-app-title" content="Just Fighter"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`]]);
const all = fs.readdirSync(OUT, { recursive: true }).map((f) => fs.statSync(`${OUT}/${f}`)).filter((s) => s.isFile()); console.log(`${OUT}/ ready:`, all.length, 'files', (all.reduce((a, s) => a + s.size, 0) / 1e6).toFixed(1), 'MB, largest', (Math.max(...all.map((s) => s.size)) / 1e6).toFixed(1), 'MB');
