// Makes the stand-alone website in website/ : the same game plus a strict content policy. Upload that folder to any https host.
import fs from 'fs';
fs.rmSync('website', { recursive: true, force: true }); fs.cpSync('src', 'website', { recursive: true });
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self' https://0.peerjs.com wss://0.peerjs.com; base-uri 'none'; form-action 'none'";
let h = fs.readFileSync('website/index.html', 'utf8').replace(/<meta name="claude:search"[^>]*>\n/, '').replace(/<claude-share><\/claude-share>/g, '');
h = h.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">\n<meta name="referrer" content="no-referrer">\n<meta property="og:title" content="Just Fighter"><meta property="og:description" content="Come fight me in the park!">\n<link rel="icon" href="icon.svg">`);
fs.writeFileSync('website/index.html', h);
fs.writeFileSync('website/icon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0d1440"/><path d="M10 26h44v7H10zM10 14h44v7H10zM8 38h48v7H8zM14 45h6v10h-6zM44 45h6v10h-6z" fill="#ffd24a"/></svg>\n');
console.log('website/ ready');
