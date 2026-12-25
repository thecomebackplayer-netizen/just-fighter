// Packs assets/fighters.json into assets/fighters-packed.json, well under half the size, for phones on mobile data. It is JSON and not a .bin because claude.ai does not hand unknown file types to visitors of a public link. Run after every change to fighters.json.
//   node tools/pack_fighters.mjs
// Layout before gzip: length of the outline (4 bytes), the outline as JSON, then every list of numbers, each stored as differences with low and high bytes apart.
import fs from 'fs'; import zlib from 'zlib';
const KIND = { p: [2, 3], nr: [1, 3], uv: [2, 2], si: [1, 4], sw: [1, 4], t: [2, 3], i: [2, 1], d: [2, 3], w: [1, 1] }, chunks = []; let at = 0;
const pack = (s, k) => {
  const [size, step] = KIND[k], b = Buffer.from(s, 'base64'), n = b.length / size, out = Buffer.alloc(b.length), v = (i) => (size === 2 ? b.readUInt16LE(i * 2) : b[i]);
  for (let i = 0; i < n; i++) { const d = v(i) - (i >= step ? v(i - step) : 0); if (size === 1) out[i] = d & 255; else { const q = (d << 16) >> 16, z = ((q << 1) ^ (q >> 15)) & 65535; out[i] = z & 255; out[n + i] = z >> 8; } }
  chunks.push(out); const r = { $: k, o: at, n }; at += out.length; return r;
};
const walk = (o) => { for (const k in o) { const v = o[k]; if (typeof v === 'string' && KIND[k] && v.length > 40) o[k] = pack(v, k); else if (v && typeof v === 'object') walk(v); } };
const data = JSON.parse(fs.readFileSync('src/assets/fighters.json')); walk(data.fighters);
const head = Buffer.from(JSON.stringify(data)), len = Buffer.alloc(4); len.writeUInt32LE(head.length); const all = Buffer.concat([len, head, ...chunks]), gz = zlib.gzipSync(all, { level: 9 });
const text = JSON.stringify({ gz: gz.toString('base64') }); fs.writeFileSync('src/assets/fighters-packed.json', text); console.log('json', fs.statSync('src/assets/fighters.json').size, 'packed', text.length);
