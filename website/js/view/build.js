// Drawn proportions. The bodies are measured from real people; a drawn hero has longer legs, broader shoulders,
// a narrower waist and stronger forearms. Every bone gets its own stretch, and the skin follows by its bone weights.
const BASE = { leg: 1.09, trunk: .985, sh: 1.10, chest: [1.07, 1.05], waist: [.93, .95], hips: [.95, .97], ua: 1.10, fa: 1.12, th: 1.0, sn: .97, hand: 1.08, foot: 1.07, neck: 1.10, reach: 1.03, head: 1.15 };
const BODY = {
  shades: {}, zip: { leg: 1.08, waist: [1.0, 1.05], ua: 1.08 },
  maestro: { leg: 1.08, waist: [.96, .97], chest: [1.05, 1.04] }, puffer: { sh: 1.08, chest: [1.05, 1.05], waist: [.95, .97], fa: 1.05 },
  baron: { leg: 1.10, sh: 1.15, chest: [1.12, 1.08], ua: 1.16, fa: 1.16, hand: 1.12, neck: 1.16 },
  heki: { leg: 1.09, sh: 1.10 }, hrc: { leg: 1.03, sh: 1.12, chest: [1.10, 1.10], waist: [1.06, 1.10], hips: [1.02, 1.03], ua: 1.16, fa: 1.12, neck: 1.18, th: 1.06, sn: 1.04 },
  kud: { leg: 1.09, sh: 1.07, chest: [1.04, 1.03], ua: 1.04, fa: 1.08 }, zula: { leg: 1.10, sh: 1.07, chest: [1.03, 1.03], ua: 1.05, fa: 1.07 },
  maho: { leg: 1.08, sh: 1.10, chest: [1.06, 1.05], waist: [1.0, 1.02], ua: 1.10, fa: 1.10, neck: 1.12 },
  alvir: { leg: 1.05, sh: 1.14, chest: [1.12, 1.10], waist: [1.10, 1.16], hips: [1.04, 1.05], ua: 1.18, fa: 1.16, hand: 1.12, neck: 1.20, th: 1.07, sn: 1.04 }, perky: { leg: 1.09, sh: 1.10, chest: [1.07, 1.06], waist: [.98, .99], ua: 1.10, fa: 1.12, neck: 1.14 },
  kremsnita: { leg: 1.08, sh: 1.14, chest: [1.13, 1.10], waist: [.95, .97], ua: 1.22, fa: 1.20, hand: 1.14, neck: 1.18, th: 1.05, sn: 1.05 },
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
/** remember the stretch of every bone, and move the joints. Runs once, right after loading. */
export function reshape(D, bones, id) {
  if (D.warp) return; const c = { ...BASE, ...BODY[id] }, J = D.joints, N = {}, S = {}, box = (x, y, z) => (d) => [d[0] * x, d[1] * y, d[2] * z], along = (ax, l, g) => (d) => { const k = dot(d, ax); return d.map((v, i) => v * g + ax[i] * k * (l - g)); };
  const foot = J.footL, top = foot[1] + (J.hips[1] - foot[1]) * c.leg; N.hips = [J.hips[0], top, J.hips[2]]; S.hips = box(c.hips[0], 1, c.hips[1]);
  const link = (k, p, s) => { N[k] = add(N[p], S[p](sub(J[k], J[p]))); S[k] = s; };
  link('spine', 'hips', box(c.waist[0], c.trunk, c.waist[1])); link('chest', 'spine', box(c.chest[0], c.trunk, c.chest[1])); link('neck', 'chest', box(c.neck, 1.32, c.neck)); N.neck[2] = J.neck[2]; link('head', 'neck', box(c.head, c.head, c.head)); link('hair', 'head', box(c.head, c.head, c.head)); D.big = c.head;
  for (const s of ['L', 'R']) {
    const a = unit(sub(J['farm' + s], J['uarm' + s])), b = unit(sub(J['hand' + s], J['farm' + s])), t = unit(sub(J['shin' + s], J['thigh' + s])), q = unit(sub(J['foot' + s], J['shin' + s]));
    link('uarm' + s, 'chest', along(a, c.reach, c.ua)); N['uarm' + s][0] = J['uarm' + s][0] * c.sh; link('farm' + s, 'uarm' + s, along(b, c.reach, c.fa)); link('hand' + s, 'farm' + s, box(c.hand, c.hand, c.hand));
    link('thigh' + s, 'hips', along(t, c.leg, c.th)); link('shin' + s, 'thigh' + s, along(q, c.leg, c.sn)); N['foot' + s] = [N['shin' + s][0] + q[0] * .46, J['foot' + s][1], N['shin' + s][2] + (J['foot' + s][2] - J['shin' + s][2])]; S['foot' + s] = box(c.foot, 1, c.foot); link('toe' + s, 'foot' + s, S['foot' + s]);
    for (const n in D.fingers) if (n.endsWith(s) && D.fingers[n].p) D.fingers[n].p = add(N['hand' + s], S['hand' + s](sub(D.fingers[n].p, J['hand' + s])));
  }
  const how = bones.map((n) => { const s = n.slice(-1), k = /^f\d/.test(n) ? 'hand' + s : n; return [J[k], N[k], S[k]]; });
  D.lift = N.chest[1] - J.chest[1]; D.warp = (p, si, sw) => { for (let i = 0; i < p.length / 3; i++) { const v = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]; let x = 0, y = 0, z = 0, w = 0; for (let q = 0; q < 4; q++) { const k = sw[i * 4 + q]; if (!k) continue; const [a, b, f] = how[si[i * 4 + q]], r = f(sub(v, a)); x += (b[0] + r[0]) * k; y += (b[1] + r[1]) * k; z += (b[2] + r[2]) * k; w += k; } p[i * 3] = x / w; p[i * 3 + 1] = y / w; p[i * 3 + 2] = z / w; } };
  D.old = J; D.joints = { ...J, ...N };
}
