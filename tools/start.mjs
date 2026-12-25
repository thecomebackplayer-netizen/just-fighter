// npm start: serves the game on this computer
import http from 'http'; import fs from 'fs'; import path from 'path';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const root = path.resolve(process.argv[2] || 'website'), port = +process.env.PORT || 8080;
http.createServer((q, r) => {
  let p; try { p = path.resolve(root, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch { r.writeHead(400); return r.end(); }
  if (p !== root && !p.startsWith(root + path.sep)) { r.writeHead(403); return r.end(); }
  if (p === root) p = path.join(root, 'index.html');
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(b); });
}).listen(port, '127.0.0.1', () => console.log(`Just Fighter runs at http://localhost:${port} (Ctrl+C stops it)`));
