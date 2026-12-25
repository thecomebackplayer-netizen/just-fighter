// Copies the two libraries the game uses into src/vendor (minified, unchanged otherwise).
import { build } from 'esbuild'; import fs from 'fs';
fs.mkdirSync('src/vendor', { recursive: true });
const used = new Set(['PMREMGenerator', 'WebGLRenderer', 'Scene', 'PerspectiveCamera', 'HemisphereLight', 'DirectionalLight', 'Color', 'ACESFilmicToneMapping']);
for (const f of fs.readdirSync('src/js', { recursive: true })) if (/\.js$/.test(f)) for (const m of fs.readFileSync('src/js/' + f, 'utf8').matchAll(/THREE\.([A-Za-z0-9]+)/g)) used.add(m[1]);
await build({ stdin: { contents: `export { ${[...used].join(', ')} } from 'three';`, resolveDir: '.' }, bundle: true, minify: true, format: 'esm', outfile: 'src/vendor/three.js', legalComments: 'inline' });
fs.copyFileSync('node_modules/peerjs/dist/peerjs.min.js', 'src/vendor/peerjs.min.js');
fs.writeFileSync('src/vendor/LICENSES.txt', ['three', 'peerjs', '@fontsource/bangers', '@fontsource/baloo-2'].map((n) => n + '\n' + fs.readFileSync(`node_modules/${n}/LICENSE`, 'utf8')).join('\n\n') + fs.readFileSync('tools/credits.txt', 'utf8'));
for (const f of ['three.js', 'peerjs.min.js']) console.log(f, fs.statSync('src/vendor/' + f).size >> 10, 'KB');
