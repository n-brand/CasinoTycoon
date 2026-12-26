// Die Rennbahn mit Tieren, Geländer, Zielbogen und Quotentafel und die Tribünen davor, in sechs Ausführungen vom Eselrennen bis zum Einhorn-Derby (GENERATIONEN.rennen in js/balance.js).
// Wo die Bahn liegt und wer wann wo läuft, rechnet js/rennen.js. Die Tiere baut tiere.js, alles Gemalte steht in rennbahnbild.js. Masse in Metern, Boden bei y 0.
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/BufferGeometryUtils.js';
import { STOFF, UMGEBUNG, licht, sammler, quader, drehteil, rohr, zufall } from './bausatz.js';
import { canvasTex } from './helfer.js';
import { brillant } from './automaten.js';
import { tierHolen, galopp, ARTEN } from './tiere.js';
import { bodenMalen, tafelMalen, JE_METER, TAFEL, SCHILDER } from './rennbahnbild.js';
import { RENNEN } from '../balance.js';
import { rennplan } from '../rennen.js';

const matt = (farbe, rau = 0.6, metall = 0) => ({ farbe, metall, rau });
const GOLD = matt(0xf0b945, 0.28, 0.65), WEISS = matt(0xf6f3ea, 0.5), ROT = matt(0xc8202c, 0.45), BRETT = matt(0x7a5a3a, 0.92), ALTHOLZ = matt(0x5c432b, 0.95), SCHWARZ = matt(0x11111a, 0.3, 0.35), EIS = { farbe: 0xa9dcff, metall: 0.3, rau: 0.06 };
const CYAN = 0x22e0ff, PINK = 0xff2d8e, BIRNE = 0xffd98a, FROST = 0xc4f2ff;
const kugel = (r, n = 8) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), stange = (oben, unten, h, n = 7) => new THREE.CylinderGeometry(oben, unten, h, n).translate(0, h / 2, 0);

// Flache Vierecke am Boden, je vier Punkte [x, z]
function flach(vierecke, y) {
  const ort = [];
  for (const [a, b, c, d] of vierecke) { const auf = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0; for (const [x, z] of auf ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) ort.push(x, y, z); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3));
  geo.computeVertexNormals();
  return geo;
}

// ---- Geländer innen und aussen ----
function gelaender(S, { ort, g, r, breit }, gen, zufaellig) {
  for (const [quer, hoch, aussen] of [[breit / 2 + 0.1, 0.8, 1], [-breit / 2 - 0.08, 0.62, 0]]) {
    const ganz = 4 * g + 2 * Math.PI * (r + quer), P = (m) => ort(0, quer, m), n = Math.round(ganz / [1.25, 1.25, 1.7, 1.7, 0.62, 0.8][gen]), je = ganz / n, viele = Math.round(ganz / 0.5), punkte = Array.from({ length: viele }, (_, i) => P((i / viele) * ganz));
    const rundum = (y, dick, seg = 5) => rohr(punkte.map(([x, z]) => [x, y, z]), dick, 96, seg, true);
    const latte = (stoff, m, y, h, d, schief = 0) => { const [a, b] = [P(m), P(m + je)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); S.put(stoff, quader(d, h, l + 0.05, 0.008), (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, schief, Math.atan2(b[0] - a[0], b[1] - a[1]), 0); };
    for (let i = 0; i < n; i++) {
      const [x, z] = P(i * je), [tx, tz] = P(i * je + 0.1), w = Math.atan2(tx - x, tz - z), aus = aussen ? 1 : -1;
      if (gen === 0) { // alte Bretter, manches fehlt
        S.put(ALTHOLZ, quader(0.09, hoch + 0.12, 0.09, 0.01), x, hoch / 2, z, (zufaellig() - 0.5) * 0.14, w, (zufaellig() - 0.5) * 0.14);
        latte(zufaellig() < 0.5 ? BRETT : ALTHOLZ, i * je, hoch - 0.06 + (zufaellig() - 0.5) * 0.07, 0.12, 0.035, (zufaellig() - 0.5) * 0.09);
        if (aussen && zufaellig() < 0.7) latte(BRETT, i * je, hoch * 0.5 + (zufaellig() - 0.5) * 0.07, 0.11, 0.035, (zufaellig() - 0.5) * 0.12);
      } else if (gen === 1) {
        S.put(WEISS, quader(0.09, hoch + 0.1, 0.09, 0.012), x, hoch / 2 + 0.05, z, 0, w); S.put(ROT, kugel(0.06, 5), x, hoch + 0.13, z);
        for (const y of aussen ? [hoch - 0.05, hoch * 0.5] : [hoch - 0.05]) latte(WEISS, i * je, y, 0.1, 0.035);
      } else if (gen === 2) S.put(WEISS, rohr([[x + Math.cos(w) * 0.24 * aus, 0, z - Math.sin(w) * 0.24 * aus], [x + Math.cos(w) * 0.2 * aus, hoch * 0.6, z - Math.sin(w) * 0.2 * aus], [x, hoch, z]], 0.026, 5, 5));
      else if (gen === 3) S.put(SCHWARZ, stange(0.03, 0.05, hoch + 0.03), x, 0, z);
      else if (gen === 4) S.put(GOLD, drehteil([[0.03, 0], [0.055, 0.2], [0.02, 0.42], [0.03, hoch]], 'y', 6), x, 0, z);
      else S.put(i % 2 ? EIS : STOFF.kristall, new THREE.OctahedronGeometry(1).scale(0.07, hoch * 0.56, 0.07), x, hoch * 0.52, z, 0, i, 0);
    }
    if (gen === 2) S.put(WEISS, rundum(hoch, 0.045));
    if (gen === 3) { // eine helle Strecke läuft mit den Pferden rundum
      const teile = Math.round(ganz / 0.45);
      for (let i = 0; i < teile; i++) { const [a, b] = [P((i / teile) * ganz), P(((i + 1) / teile) * ganz)]; S.put(licht(aussen ? CYAN : PINK, 'balken', (i / teile) * 3), new THREE.BoxGeometry(0.055, 0.055, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.02), (a[0] + b[0]) / 2, hoch, (a[1] + b[1]) / 2, 0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0); }
      if (aussen) S.put(licht(PINK), rundum(hoch - 0.3, 0.022, 4));
    }
    if (gen === 4) { S.put(GOLD, rundum(hoch, 0.05)); S.put(GOLD, rundum(0.05, 0.03, 4)); }
    if (gen === 5) { S.put(licht(FROST), rundum(hoch * 0.86, 0.024, 4)); if (aussen) S.put(licht(0x6ac8ff), rundum(hoch * 0.4, 0.018, 4)); }
  }
}

// ---- Zielbogen über der Bahn. Er bleibt unter den Kronleuchtern, und auch das grösste Einhorn passt samt Reiter darunter hindurch. ----
const BOGEN = 2.8;
function zielbogen(S, { z0, r, breit, zielX: X }, gen, trabanten) {
  const vorn = z0 + r + breit / 2 + 0.34, hinten = z0 + r - breit / 2 - 0.3, mitte = (vorn + hinten) / 2, lang = vorn - hinten;
  const [farbe, balken] = [[ALTHOLZ, BRETT], [ROT, ROT], [WEISS, WEISS], [SCHWARZ, SCHWARZ], [GOLD, GOLD], [EIS, EIS]][gen];
  S.put(balken, quader(0.12, 0.12, lang + (gen === 0 ? 0.5 : 0.12), 0.012), X, BOGEN, mitte, gen === 0 ? 0.02 : 0);
  for (const [i, z] of [vorn, hinten].entries()) {
    if (gen === 0) S.put(farbe, stange(0.05, 0.07, BOGEN + 0.12), X, 0, z, i ? 0.03 : -0.02);
    if (gen === 1) { S.put(farbe, stange(0.06, 0.07, BOGEN), X, 0, z); for (const y of [0.5, 1.1, 1.7, 2.3]) S.put(WEISS, stange(0.071, 0.073, 0.26), X, y, z); S.put(GOLD, kugel(0.11), X, BOGEN + 0.15, z); }
    if (gen === 2) { for (let k = 0; k < 9; k++) S.put(k % 2 ? ROT : WEISS, stange(0.07, 0.07, BOGEN / 9), X, (k * BOGEN) / 9, z); S.put(GOLD, kugel(0.1), X, BOGEN + 0.14, z); }
    if (gen === 3) for (const x of [-0.05, 0.05]) { S.put(SCHWARZ, quader(0.07, BOGEN, 0.1), X + x * 1.4, BOGEN / 2, z); for (let k = 0; k < 12; k++) S.put(licht(x < 0 ? PINK : CYAN, 'balken', k / 12), new THREE.BoxGeometry(0.03, BOGEN / 12 - 0.01, 0.12), X + x * 2.2, (k + 0.5) * BOGEN / 12, z); }
    if (gen === 4) { S.put(farbe, drehteil([[0.16, 0], [0.16, 0.1], [0.1, 0.16], [0.09, 0.3], [0.08, 2.4], [0.13, 2.58], [0.15, 2.72]], 'y', 12), X, 0, z); S.put(farbe, kugel(0.13, 10), X, BOGEN + 0.16, z); }
    if (gen === 5) { S.put(farbe, new THREE.CylinderGeometry(0.09, 0.15, BOGEN, 6), X, BOGEN / 2, z); S.put(licht(FROST), new THREE.BoxGeometry(0.04, BOGEN, 0.22), X, BOGEN / 2, z); for (const w of [0.4, -0.5, 0.2]) S.put(STOFF.kristall, new THREE.OctahedronGeometry(1).scale(0.09, 0.42, 0.09), X + w * 0.34, 0.3, z + (w + 0.1) * 0.3, w * 0.7, 0, -w * 0.8); if (!i) brillant(S, 0.16, 10, false, X, BOGEN + 0.3, z); }
  }
  if (gen === 2) for (let k = 0; k < 14; k++) S.put(licht(0xffe9b0, 'lauf', k % 3), kugel(0.045, 6), X + 0.075, BOGEN, hinten + ((k + 0.5) / 14) * lang);
  if (gen === 3) for (let k = 0; k < 14; k++) for (const s of [-1, 1]) S.put(licht(s < 0 ? PINK : CYAN, 'balken', k / 14), new THREE.BoxGeometry(0.03, 0.05, lang / 14 - 0.01), X + s * 0.075, BOGEN, hinten + ((k + 0.5) / 14) * lang);
  if (gen === 5) S.put(licht(0x8fe0ff), new THREE.BoxGeometry(0.13, 0.035, lang), X, BOGEN, mitte);
  if (gen < 2 || gen === 4) for (let k = 0, n = Math.round(lang / 0.24); k < n; k++) { // Wimpel, beim Goldpokal Samt mit Quasten
    const z = hinten + 0.18 + (k / (n - 1)) * (lang - 0.36), stoff = gen === 4 ? matt(0x8a1226, 0.8) : matt(RENNEN.farben[k % 6], 0.8);
    S.put(stoff, new THREE.ConeGeometry(0.09, gen === 4 ? 0.3 : 0.24, 4).rotateX(Math.PI).scale(0.14, 1, 1.3), X, BOGEN - (gen === 4 ? 0.2 : 0.18), z);
    if (gen === 4) S.put(GOLD, kugel(0.03, 6), X, BOGEN - 0.37, z);
  }
  for (let k = 0; k < trabanten; k++) brillant(S, 0.075, 6, false, X, BOGEN + 0.13, hinten + ((k + 0.5) / trabanten) * (lang * 0.86));
  return [X, BOGEN + 0.34, vorn - 0.62]; // hier steht das Schild
}

// ---- Was in der Mitte der Bahn steht, höchstens gut einen Meter hoch, damit man dahinter die Tiere sieht ----
function innenfeld(S, { z0, g, b, breit, ort }, gen, zufaellig) {
  const T = b - breit, busch = (x, z, q, farbe) => S.put(farbe, kugel(q, 8).scale(1, 0.86, 1), x, q * 0.8, z), rand = (tun, abstand, je) => { const quer = -breit / 2 - abstand, ganz = 4 * g + 2 * Math.PI * (T - abstand), n = Math.round(ganz / je); for (let i = 0; i < n; i++) tun(...ort(0, quer, ((i + 0.5) / n) * ganz), i); };
  if (gen === 0) { // Strohballen und ein Wassertrog
    for (const [x, z, w] of [[-g * 0.7, -0.2, 0.3], [-g * 0.7 + 0.62, -0.1, 0.1], [g * 0.9, 0.3, 1.2]]) { S.put(matt(0xc9a94e, 0.95), new THREE.CylinderGeometry(0.27, 0.27, 0.5, 14).rotateZ(Math.PI / 2), x, 0.27, z0 + z, 0, w, 0); for (const d of [-0.13, 0.13]) S.put(matt(0x7a5a2a, 0.9), new THREE.TorusGeometry(0.272, 0.01, 4, 14).rotateY(Math.PI / 2).translate(d, 0, 0), x, 0.27, z0 + z, 0, w, 0); }
    S.put(ALTHOLZ, quader(1.1, 0.3, 0.42), 0.35, 0.17, z0 - 0.25, 0, 0.15, 0); S.put(matt(0x4d7f94, 0.1, 0.2), new THREE.BoxGeometry(0.98, 0.02, 0.3), 0.35, 0.325, z0 - 0.25, 0, 0.15, 0);
    for (let i = 0; i < 6; i++) busch((zufaellig() * 2 - 1) * (g + T * 0.4), z0 + (zufaellig() - 0.5) * T, 0.1 + zufaellig() * 0.08, matt(0x7a7440, 0.95));
    return;
  }
  if (gen === 1 || gen === 2) {
    rand((x, z, i) => { if (gen === 2) { busch(x, z, 0.2, matt(i % 2 ? 0x2f7a3a : 0x388a42, 0.9)); S.put(matt([0xe8344a, 0xf2c14a, 0xf4f0e6][i % 3], 0.6), kugel(0.055, 5), x, 0.35, z + 0.03); } else busch(x, z, 0.13, matt([0xe8344a, 0xf2c14a, 0xf08ab4, 0xf4f0e6][i % 4], 0.8)); }, 0.42, gen === 2 ? 0.55 : 0.62);
    for (const s of [-1, 1]) { const x = s * g * 0.75; if (gen === 1) { S.put(matt(0x6b4a2c, 0.9), stange(0.05, 0.07, 0.5), x, 0, z0); busch(x, z0, 0.34, matt(0x3f8f46, 0.9)); S.put(matt(0x4a9c50, 0.9), kugel(0.36, 9), x, 0.74, z0); } else for (const [y, q] of [[0, 0.36], [0.36, 0.28], [0.68, 0.2]]) S.put(matt(0x2c7436, 0.9), new THREE.ConeGeometry(q, 0.52, 10), x, y + 0.3, z0); }
    if (gen === 1) { for (let k = 0; k < 26; k++) { const w = k * 2.4, q = 0.1 + (k % 5) * 0.1; S.put(matt([0xe8344a, 0xffffff, 0xf2c14a][k % 3], 0.7), kugel(0.07, 6), Math.cos(w) * q * 1.5, 0.16 - q * 0.1, z0 + Math.sin(w) * q); } S.put(WEISS, new THREE.TorusGeometry(0.68, 0.05, 5, 20).rotateX(Math.PI / 2).scale(1.15, 1, 0.8), 0, 0.05, z0); return; }
    pokal(S, 0, z0, 1);
    return;
  }
  if (gen === 3) { rand((x, z, i) => S.put(licht([PINK, CYAN, 0xa64bff][i % 3]), new THREE.OctahedronGeometry(0.12).scale(1, 1.5, 1), x, 0.18, z), 0.4, 0.8); return; }
  if (gen === 4) { // Springbrunnen zwischen den Beeten
    rand((x, z, i) => { busch(x, z, 0.15, matt(0x1f6a2c, 0.9)); S.put(matt(i % 2 ? 0xd0182e : 0xf6e6b8, 0.6), kugel(0.06, 6), x, 0.27, z + 0.04); }, 0.42, 0.66);
    const MARMOR = matt(0xf4ead4, 0.3), WASSER = licht(0xbfeaff);
    S.put(MARMOR, drehteil([[0.001, 0], [0.66, 0], [0.7, 0.2], [0.62, 0.24], [0.6, 0.16]], 'y', 24), 0, 0, z0); S.put(WASSER, new THREE.CircleGeometry(0.61, 24).rotateX(-Math.PI / 2), 0, 0.18, z0);
    S.put(GOLD, drehteil([[0.1, 0.16], [0.07, 0.42], [0.36, 0.55], [0.38, 0.6], [0.3, 0.57], [0.06, 0.6], [0.05, 0.84], [0.2, 0.92], [0.2, 0.95], [0.04, 0.94], [0.001, 1.08]], 'y', 18), 0, 0, z0); S.put(WASSER, new THREE.CircleGeometry(0.33, 18).rotateX(-Math.PI / 2), 0, 0.592, z0);
    for (let k = 0; k < 10; k++) { const w = (k / 10) * Math.PI * 2, p = (q, y) => [Math.cos(w) * q, y, z0 + Math.sin(w) * q]; S.put(WASSER, rohr([p(0.03, 1.06), p(0.16, 1.18), p(0.28, 1.0), p(0.33, 0.62)], 0.012, 7, 4)); S.put(WASSER, rohr([p(0.37, 0.6), p(0.48, 0.52), p(0.54, 0.2)], 0.01, 5, 4)); }
    for (const s of [-1, 1]) pokal(S, s * g * 0.92, z0, 0.62);
    return;
  }
  rand((x, z, i) => S.put(i % 3 ? EIS : licht(0x9fe0ff), new THREE.OctahedronGeometry(1).scale(0.09, 0.2 + (i % 4) * 0.06, 0.09), x, 0.16, z, (i % 5 - 2) * 0.12, i, 0), 0.4, 0.5);
  for (let k = 0; k < 9; k++) { const w = (k / 9) * Math.PI * 2, q = 0.34 + (k % 2) * 0.14; S.put(k % 3 ? STOFF.kristall : EIS, new THREE.ConeGeometry(0.12, 0.62 + (k % 3) * 0.2, 5), Math.cos(w) * q, 0.26, z0 + Math.sin(w) * q, Math.sin(w) * 0.5, 0, -Math.cos(w) * 0.5); }
}
function pokal(S, x, z, k) { // auf einem Sockel
  S.put(k === 1 ? matt(0x8a1a24, 0.6) : matt(0xf4ead4, 0.3), quader(0.6 * k, 0.42 * k, 0.6 * k, 0.03), x, 0.21 * k, z);
  S.put(GOLD, drehteil([[0.17, 0], [0.16, 0.05], [0.04, 0.1], [0.04, 0.22], [0.13, 0.3], [0.23, 0.46], [0.25, 0.68], [0.22, 0.66], [0.1, 0.36], [0.001, 0.34]].map(([a, y]) => [a * k, y * k]), 'y', 18), x, 0.42 * k, z);
  for (const s of [-1, 1]) S.put(GOLD, new THREE.TorusGeometry(0.12 * k, 0.022 * k, 5, 12, Math.PI).rotateZ(-s * Math.PI / 2), x + s * 0.22 * k, 0.98 * k, z);
}
// Dreht sich in der Mitte: ein Hufeisen aus Licht oder ein grosser Brillant
function blickfang(gen) {
  if (gen !== 3 && gen !== 5) return null;
  const S = sammler(), o = new THREE.Group();
  if (gen === 5) brillant(S, 0.46, 14, true); else for (const [farbe, k] of [[CYAN, 1], [PINK, 0.8]]) S.put(licht(farbe), rohr(Array.from({ length: 13 }, (_, i) => { const w = -0.75 + (i / 12) * (Math.PI + 1.5); return [Math.cos(w) * 0.46 * k, 0.08 + Math.sin(w) * 0.5 * k, 0]; }), 0.038, 26, 6));
  o.position.y = gen === 5 ? 1.42 : 0.82;
  o.userData.hoch = o.position.y;
  return S.fertig(o);
}

// ---- Tafel an der Rückwand, immer unter dem Schild und dem Laufband des Zimmers ----
const TAFELORT = { y: 1.93, b: 6, h: 1.25 };
function tafelrahmen(S, hinten, gen) {
  const { y, b, h } = TAFELORT, z = hinten + 0.05, stoff = [ALTHOLZ, matt(0x6e3a1e, 0.5), SCHWARZ, SCHWARZ, GOLD, EIS][gen];
  S.put(stoff, quader(b + 0.18, h + 0.18, 0.1), 0, y, z);
  const rundum = (n, tun) => { const B = b / 2 + 0.05, H = h / 2 + 0.05, um = 4 * (B + H); for (let i = 0; i < n; i++) { let s = (i / n) * um; const lagen = [[2 * B, () => [-B + s, H]], [2 * H, () => [B, H - s]], [2 * B, () => [B - s, -H]], [2 * H, () => [-B, -H + s]]]; for (const [l, p] of lagen) { if (s < l) { tun(...p(), i); break; } s -= l; } } };
  if (gen === 2) rundum(54, (x, dy, i) => S.put(licht(0xffcf6a, 'lauf', i % 3), kugel(0.042, 6), x, y + dy, z + 0.07));
  if (gen === 3) rundum(44, (x, dy, i) => S.put(licht(i % 2 ? CYAN : PINK, 'balken', i / 44 * 2), new THREE.BoxGeometry(Math.abs(dy) > h / 2 ? 0.3 : 0.04, Math.abs(dy) > h / 2 ? 0.04 : 0.3, 0.05), x, y + dy, z + 0.06));
  if (gen === 5) rundum(40, (x, dy, i) => S.put(i % 2 ? STOFF.kristall : licht(FROST), new THREE.OctahedronGeometry(0.07), x, y + dy, z + 0.06, i, i, 0));
  if (gen === 4) for (const s of [-1, 1]) S.put(GOLD, kugel(0.1, 10), s * (b / 2 + 0.06), y + h / 2 + 0.06, z + 0.03);
}
// Bildausschnitt [x, y, b, h] der Tafel auf einer Fläche, die nach +z zeigt
function bildflaeche(b, h, [x, y, pb, ph]) {
  const geo = new THREE.PlaneGeometry(b, h), uv = geo.attributes.uv, H = TAFEL.h + TAFEL.schild;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * pb) / TAFEL.b, 1 - (y + (1 - uv.getY(i)) * ph) / H);
  return geo;
}
const schildgeo = (nr) => { const [, x, breit] = SCHILDER[nr]; return bildflaeche(0.98, 0.312, [x, TAFEL.h, breit, TAFEL.schild]); };

// ---- Alles, was auf der Bahn steht und nicht läuft ----
const BODENSTOFF = [{ roughness: 0.96 }, { roughness: 0.95 }, { roughness: 0.92 }, { roughness: 0.3, envMap: UMGEBUNG, envMapIntensity: 0.5, emissive: 0xffffff, emissiveIntensity: 0.85 }, { roughness: 0.75 }, { roughness: 0.2, envMap: UMGEBUNG, envMapIntensity: 0.45, emissive: 0xffffff, emissiveIntensity: 0.12 }];
function kulisse(bahn, { generation: gen, trabanten }, tafelbild) {
  const { g, b, r, breit, z0, tiefe, auslauf, ort } = bahn, a = g + b, auf = sammler(), fest = sammler(), oben = new THREE.Group(), unten = new THREE.Group(), zufaellig = zufall(gen * 53 + 11);
  // Boden: Sand und Wiese, ein Bild
  const form = new THREE.Shape();
  form.moveTo(-g, -b); form.lineTo(g, -b); form.absarc(g, 0, b, -Math.PI / 2, Math.PI / 2); form.lineTo(-g, b); form.absarc(-g, 0, b, Math.PI / 2, Math.PI * 1.5);
  const bild = canvasTex(Math.round(2 * a * JE_METER), Math.round(2 * b * JE_METER), (c, w, h) => { c.translate(w / 2, h / 2); c.scale(w / 2 / a, h / 2 / b); bodenMalen(c, gen, bahn); }), flaeche = new THREE.ShapeGeometry(form, 40), uv = flaeche.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2 / a + 0.5, uv.getY(i) / 2 / b + 0.5);
  const boden = new THREE.Mesh(flaeche.rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: bild, ...BODENSTOFF[gen] }));
  if (BODENSTOFF[gen].emissive) boden.material.emissiveMap = bild;
  boden.position.set(0, 0.014, z0);
  // Ziellinie als Schachbrett und die Startlinie, dazu Tafel und Schilder
  const felder = [[], []], n = Math.round(breit / 0.2);
  for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const q = (j) => -breit / 2 + (j / n) * breit, x = (j) => (j - 1.5) * 0.2; felder[(i + k) % 2].push([ort(0, q(k), x(i)), ort(0, q(k + 1), x(i)), ort(0, q(k + 1), x(i + 1)), ort(0, q(k), x(i + 1))]); }
  const hell = gen === 3 || gen === 5 ? licht(0xffffff) : WEISS;
  fest.put(hell, flach(felder[0], 0.02)); fest.put(SCHWARZ, flach(felder[1], 0.02));
  fest.put(hell, flach(Array.from({ length: 6 }, (_, k) => { const q = (j) => -breit / 2 + (j / 6) * breit; return [ort(auslauf, q(k), -0.045), ort(auslauf, q(k + 1), -0.045), ort(auslauf, q(k + 1), 0.045), ort(auslauf, q(k), 0.045)]; }), 0.02));
  tafelrahmen(fest, -tiefe / 2, gen);
  gelaender(auf, bahn, gen, zufaellig);
  innenfeld(auf, bahn, gen, zufaellig);
  const ziel = zielbogen(auf, bahn, gen, trabanten), start = ort(auslauf, -breit / 2 - 0.32), pfosten = [ALTHOLZ, ROT, WEISS, SCHWARZ, GOLD, EIS][gen];
  auf.put(pfosten, stange(0.035, 0.045, 1.75), start[0], 0, start[1]);
  auf.fertig(oben); fest.fertig(unten);
  const { y, b: tb, h: th } = TAFELORT, schilder = [bildflaeche(tb, th, [0, 0, TAFEL.b, TAFEL.h]).translate(0, y, -tiefe / 2 + 0.106)];
  for (const [nr, [x, sy, z]] of [[0, ziel], [1, [start[0], 1.72, start[1] + 0.05]]]) for (const hinten of [0, 1]) schilder.push(schildgeo(nr).rotateY(hinten * Math.PI).translate(x, sy, z + (hinten ? -0.004 : 0.004)));
  for (const s of [-1, 1]) schilder.push(schildgeo(0).rotateY(s * Math.PI / 2).translate(ziel[0] + s * 0.005, ziel[1], z0 + r)); // auch von der Seite zu lesen
  const tafel = new THREE.Mesh(mergeGeometries(schilder), new THREE.MeshBasicMaterial({ map: tafelbild, toneMapped: false }));
  unten.add(boden, tafel);
  const dreht = blickfang(gen);
  if (dreht) { dreht.position.z = z0; oben.add(dreht); }
  return { oben, unten, dreht, lampe: [start[0], 1.98, start[1]] };
}

// ---- Tribüne: vorne eine Reihe am Geländer, dahinter eine auf dem Podest. z zählt ab dem Rand der Bahn, x ab ihrer Mitte. ----
export const TRIBUENE = {
  breit: 3, hoch: 0.3, podest: [-1.05, 1.35, 1.37, 2.65],
  sitze: [[-0.9, 0.62], [-0.15, 0.62], [0.6, 0.62], [-0.6, 1.9], [0.15, 1.9], [0.9, 1.9]], becher: [[-0.62, 1.035, 0.2], [0.13, 1.035, 0.2], [0.88, 1.035, 0.2]],
  gang: 1.65, // hier geht es zwischen zwei Podesten nach vorne
};
// So hoch steht jemand bei x, z, vom Rand der Bahn und der Mitte der Tribüne aus gemessen
export function podesthoehe(x, z) {
  const [x0, x1, z0, z1] = TRIBUENE.podest, weich = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
  return TRIBUENE.hoch * Math.min(weich((x - x0 + 0.1) / 0.25), weich((x1 + 0.1 - x) / 0.25), weich((z - z0 + 0.08) / 0.22), weich((z1 + 0.05 - z) / 0.5));
}
const tribuenen = [];
export function tribueneHolen({ generation: gen }) {
  tribuenen[gen] ??= (() => {
    const S = sammler(), g = new THREE.Group(), [x0, x1, z0, z1] = TRIBUENE.podest, H = TRIBUENE.hoch, m = (x0 + x1) / 2, b = x1 - x0, t = z1 - z0 - 0.26, r = zufall(gen * 29 + 5);
    const [belag, seite, kante] = [[BRETT, ALTHOLZ, null], [matt(0x3f7a44, 0.9), WEISS, ROT], [matt(0x7a1f2c, 0.9), matt(0x4a2414, 0.5), GOLD], [SCHWARZ, matt(0x1a1830, 0.3, 0.3), licht(CYAN)], [matt(0x8a1226, 0.85), matt(0x6a0e1e, 0.8), GOLD], [matt(0xe8f2ff, 0.2, 0.2), EIS, licht(FROST)]][gen];
    if (gen === 0) { // Paletten und lose Bretter
      for (const x of [x0 + 0.1, m, x1 - 0.1]) S.put(ALTHOLZ, quader(0.12, H - 0.05, t), x, (H - 0.05) / 2, z0 + t / 2);
      for (let i = 0; i < 6; i++) S.put(r() < 0.5 ? BRETT : ALTHOLZ, quader(b + r() * 0.12, 0.05, t / 6 - 0.02, 0.008), m + (r() - 0.5) * 0.08, H - 0.025, z0 + ((i + 0.5) * t) / 6, 0, (r() - 0.5) * 0.03, 0);
      S.put(ALTHOLZ, quader(b - 0.3, 0.15, 0.24), m, 0.075, z1 - 0.12);
    } else {
      S.put(seite, quader(b, H - 0.03, t), m, (H - 0.03) / 2, z0 + t / 2); S.put(belag, quader(b, 0.03, t), m, H - 0.015, z0 + t / 2);
      S.put(seite, quader(b, 0.12, 0.26), m, 0.06, z1 - 0.13); S.put(belag, quader(b, 0.03, 0.26), m, 0.135, z1 - 0.13);
      for (const [y, z] of [[H - 0.015, z1 - 0.26], [0.135, z1]]) S.put(kante, new THREE.BoxGeometry(b + 0.01, 0.025, 0.02), m, y, z);
      for (const x of [x0, x1]) S.put(kante, new THREE.BoxGeometry(0.02, 0.025, t), x, H - 0.015, z0 + t / 2);
    }
    if (gen === 1) for (let i = 0; i < 10; i++) S.put(matt(RENNEN.farben[i % 6], 0.8), new THREE.ConeGeometry(0.1, 0.13, 3).rotateX(Math.PI).scale(1.1, 1, 0.12), x0 + ((i + 0.5) * b) / 10, 0.06, z1 + 0.012); // Wimpel
    if (gen === 2) for (let i = 0; i < 12; i++) S.put(licht(0xffe0a0, 'lauf', i % 3), kugel(0.028, 6), x0 + ((i + 0.5) * b) / 12, 0.07, z1 + 0.012);
    if (gen === 3) for (let i = 0; i < 10; i++) S.put(licht(i % 2 ? PINK : CYAN, 'balken', i / 10), new THREE.BoxGeometry(b / 10 - 0.03, 0.03, 0.02), x0 + ((i + 0.5) * b) / 10, 0.06, z1 + 0.008);
    if (gen === 4) for (let i = 0; i < 24; i++) S.put(GOLD, new THREE.ConeGeometry(0.03, 0.07, 5), x0 + ((i + 0.5) * b) / 24, 0.085, z1 + 0.012, Math.PI); // Fransen
    if (gen === 5) for (let i = 0; i < 12; i++) S.put(i % 2 ? STOFF.kristall : EIS, new THREE.OctahedronGeometry(0.06).scale(1.3, 1, 0.5), x0 + ((i + 0.5) * b) / 12, 0.06, z1 + 0.01);
    // Vorne eine Ablage für Getränke und Wettscheine, an der man lehnt
    const [holm, bein] = [[BRETT, ALTHOLZ], [ROT, WEISS], [matt(0x4a2414, 0.4), WEISS], [SCHWARZ, SCHWARZ], [matt(0x8a1226, 0.6), GOLD], [EIS, EIS]][gen];
    S.put(holm, quader(2.36, 0.045, 0.17, 0.012), 0, 1.01, 0.2, 0, 0, gen === 0 ? 0.012 : 0);
    for (const x of [-1.1, 0, 1.1]) S.put(bein, stange(0.025, 0.032, 1), x, 0, 0.2);
    if (gen > 1) S.put(gen === 3 ? licht(PINK) : gen === 5 ? licht(FROST) : GOLD, new THREE.BoxGeometry(2.36, 0.016, 0.02), 0, 1.0, 0.29);
    for (const [x, w] of [[-0.86, 0.3], [0.36, -0.4], [0.62, 0.2]]) S.put(matt(0xf4efe0, 0.9), new THREE.BoxGeometry(0.1, 0.004, 0.14), x, 1.036, 0.2, 0, w, 0); // Wettscheine
    return S.fertig(g);
  })();
  const g = new THREE.Group(), innen = tribuenen[gen].clone();
  g.add(innen);
  return { g, hoehe: 1.1, bewegen: null, dehnen(breit, hoch) { innen.scale.set(breit, hoch, breit); } };
}

// ---- Die Bahn im Raum: Kulisse, sechs Tiere und der Ablauf ----
const NASE = 1.52; // so weit vor der Mitte ist die Nase im Galopp. Mit ihr gehen sie an die Startlinie und ins Ziel.
const ANFANG = [0, 1, 2, 3, 4, 5], ROTLICHT = 0xff3a2a, GRUENLICHT = 0x3aff6a;
const WEISSLICHT = new THREE.Color(0xffffff), klemmen = (x) => Math.min(1, Math.max(0, x)), winkel = (w) => Math.atan2(Math.sin(w), Math.cos(w));

// bahn: aus bahnmass. Was sonst in halle.js Geräte haben, gibt es auch hier: g, modell, holen(aussehen), anziehen(modell), ringe, wegraeumen().
// zeigen(zimmer, Sekunden je Rennen): liest den Spielstand. schritt(Sekunden, ruhig): bewegt alles. lage(): Rang je Tier oder null. klang(): [Hufe, Publikum], 0 bis 1. tier: Dieses bekommt einen Pfeil, eigenes: [x, z], wo es gerade ist. spannung: 0 bis 1, vorne: [x, z] des führenden Tiers. beimSieg(Tier, x, z): Das erste ist im Ziel.
export function rennbahnBauen(bahn) {
  const { ort, laenge, auslauf, mass, platz } = bahn, g = new THREE.Group(), plaene = new Map(), tiere = ANFANG.map((nr) => ({ nr, takt: nr * 0.37, v: 0, p: 0, quer: platz(nr), seit: 0, rest: [0, 0], ort: null }));
  const tafelbild = canvasTex(TAFEL.b, TAFEL.h + TAFEL.schild, () => {}), lampe = new THREE.Mesh(kugel(0.085, 12), new THREE.MeshBasicMaterial({ color: ROTLICHT, toneMapped: false }));
  const pfeil = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.44, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const schatten = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false }), 6), matrix = new THREE.Matrix4(), drehung = new THREE.Quaternion(), HOCH = new THREE.Vector3(0, 1, 0), wo = new THREE.Vector3(), gross = new THREE.Vector3();
  let zimmer = null, uhr = null, soll = 0, dauer = 36, zeit = 0, gemalt = '', gemeldet = -1, vorher = null, still = false;
  schatten.frustumCulled = false;
  schatten.renderOrder = -1;
  pfeil.visible = false;
  g.add(schatten, lampe, pfeil);

  const geraet = {
    g, hoehe: 2.2, zug: 0, malen() {}, tier: null, eigenes: ort(auslauf), spannung: 0, vorne: ort(auslauf), beimSieg: null, modell: null,
    ringe: [[bahn.zielX, bahn.vorne], [0, bahn.z0], [-bahn.g - bahn.r, bahn.z0], [bahn.g + bahn.r, bahn.z0], [0, bahn.z0 - bahn.r]],
    holen(aussehen) {
      const k = kulisse(bahn, aussehen, tafelbild), m = new THREE.Group(), leute = ANFANG.map((nr) => tierHolen(aussehen.generation, nr)), art = ARTEN[aussehen.generation], q = mass * art.gross;
      for (const { g: t } of leute) { t.scale.setScalar(q); m.add(t); }
      m.add(k.unten, k.oben);
      return { g: m, gen: aussehen.generation, tiere: leute, q, lampe: k.lampe, hoehe: 2.2, bewegen: k.dreht && ((t) => { k.dreht.rotation.y = t * 0.6; k.dreht.position.y = k.dreht.userData.hoch + Math.sin(t * 1.2) * 0.04; }), dehnen(b, h) { k.oben.scale.y = h; for (const { g: t } of leute) t.scale.set(q * b, q * h, q * b); } };
    },
    anziehen(m) {
      if (geraet.modell) { g.remove(geraet.modell.g); abraeumen(geraet.modell); }
      geraet.modell = m;
      g.add(m.g);
      lampe.position.set(...m.lampe);
      gemalt = '';
      stellen(0, still);
    },
    zeigen(z, sekunden) {
      const { rennen: r, hausvorteil } = z;
      dauer = sekunden;
      if (z !== zimmer) { zimmer = z; uhr = null; plaene.clear(); gemeldet = -1; }
      if (!r) return;
      soll = r.nr + r.stand;
      for (const x of [r.letztes, r]) if (x?.folge && !plaene.has(x.nr)) {
        const lauf = dauer * (1 - RENNEN.pause), pause = dauer * RENNEN.pause;
        plaene.set(x.nr, { folge: x.folge, form: x.form, vorteil: x.vorteil, lauf, pause, plan: rennplan({ ...bahn, folge: x.folge, saat: x.saat, sekunden: lauf, pause, bahnen: plaene.get(x.nr - 1)?.plan.bahnenDanach ?? ANFANG }) });
      }
      for (const nr of plaene.keys()) if (nr < r.nr - 1) plaene.delete(nr);
      if (uhr === null) uhr = soll;
      // Die Tafel zeigt immer das Rennen, auf das man gerade wettet oder das läuft. Nur kurz steht noch der letzte Sieger da.
      const nr = Math.floor(uhr), jetzt = plaene.get(nr), davor = plaene.get(nr - 1), stand = uhr - nr, fertig = jetzt && laufzeit(jetzt, stand) > jetzt.plan.zielzeit(jetzt.folge[0]) ? jetzt : davor && stand < RENNEN.pause * 0.2 ? davor : null;
      const da = fertig ? { form: fertig.form, vorteil: fertig.vorteil, sieger: fertig.folge[0] } : { form: r.form, vorteil: r.folge ? r.vorteil : hausvorteil }, name = `${geraet.modell.gen}/${da.form}/${da.vorteil}/${da.sieger}`;
      if (name !== gemalt) { gemalt = name; tafelMalen(tafelbild.image.getContext('2d'), geraet.modell.gen, da); tafelbild.needsUpdate = true; }
    },
    schritt(dt, ruhig) {
      zeit += dt;
      still = ruhig;
      if (uhr === null) return stellen(0, true);
      soll += dt / dauer; // bis zum nächsten Blick in den Spielstand
      uhr += dt / dauer;
      const ab = soll - uhr, sprung = Math.abs(ab) * dauer > 1.2; // etwa, wenn man den Start freigibt oder der Tab im Hintergrund war
      uhr = sprung ? soll : uhr + ab * Math.min(1, dt * 3);
      stellen(dt, ruhig, sprung);
    },
    lage() {
      const nr = Math.floor(uhr ?? 0), jetzt = plaene.get(nr);
      if (!jetzt || uhr - nr < RENNEN.pause) return null;
      const t = laufzeit(jetzt, uhr - nr), p = jetzt.plan.lage(t), ziel = ANFANG.map((i) => jetzt.plan.zielzeit(i)), reihe = [...ANFANG].sort((a, b) => (t > ziel[a] || t > ziel[b] ? ziel[a] - ziel[b] : p[b].p - p[a].p));
      return ANFANG.map((i) => reihe.indexOf(i) + 1);
    },
    klang: () => [klemmen(tiere.reduce((summe, x) => summe + x.v, 0) / 6 / 4), geraet.spannung],
    wegraeumen() {
      if (geraet.modell) abraeumen(geraet.modell);
      tafelbild.dispose();
      schatten.dispose();
      for (const o of [schatten, lampe, pfeil]) { o.geometry.dispose(); o.material.dispose(); }
    },
  };
  function abraeumen({ g: m, tiere: leute }) { // Tiere teilen sich ihre Formen mit allen Kopien, die Kulisse gibt es nur hier
    for (const { g: t } of leute) { t.traverse((o) => o.skeleton?.dispose()); t.removeFromParent(); }
    m.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); if (o.name) return; if (o.material.map !== tafelbild) o.material.map?.dispose(); o.material.dispose(); }); // Netze mit Namen haben gemeinsame Stoffe
  }
  const laufzeit = ({ lauf }, stand) => ((stand - RENNEN.pause) / (1 - RENNEN.pause)) * lauf;

  function stellen(dt, ruhig, sprung = false) {
    const { modell } = geraet, nr = Math.floor(uhr ?? 0), stand = (uhr ?? 0) - nr, jetzt = plaene.get(nr), davor = plaene.get(nr - 1), laeuft = !ruhig && stand >= RENNEN.pause && jetzt, da = laeuft ? jetzt : ruhig ? null : davor;
    const t = laeuft ? laufzeit(jetzt, stand) : davor ? davor.lauf + (Math.min(stand, RENNEN.pause) / RENNEN.pause) * davor.pause : 0, lage = da?.plan.lage(t);
    lampe.material.color.setHex(laeuft ? GRUENLICHT : ROTLICHT);
    geraet.spannung = laeuft ? klemmen((t / jetzt.lauf - 0.56) / 0.2) : da ? klemmen(1.4 - (t - davor.lauf) / 1.6) : 0;
    let erster = null;
    for (const x of tiere) {
      const p = (lage?.[x.nr].p ?? 0) + auslauf, quer = lage?.[x.nr].quer ?? platz(x.nr), { g: o, gelenke } = modell.tiere[x.nr];
      if (x.ort && (sprung || (vorher && da && vorher !== da))) { // von dort aus weiter, wo es gerade war. Ist das zu weit weg, etwa nach langer Zeit in einem anderen Tab, steht es gleich richtig.
        const weit = (((x.p - p) % laenge) + laenge * 1.5) % laenge - laenge / 2;
        x.rest = Math.abs(weit) > auslauf * 1.3 ? [0, 0] : [weit, x.quer - quer];
        if (!x.rest[0]) x.ort = null;
      }
      const ab = Math.exp(-dt * 3.4);
      x.rest = x.rest.map((w) => w * ab);
      const seitwaerts = x.ort && dt ? (quer + x.rest[1] - x.quer) / dt : 0;
      x.p = p + x.rest[0]; x.quer = quer + x.rest[1]; x.seit += (seitwaerts - x.seit) * Math.min(1, dt * 6);
      const nase = -NASE * modell.q, [v, h, w] = [0.5, -0.5, 1.5].map((m) => ort(x.p, x.quer, nase + m * modell.q)), dreh = Math.atan2(h[0] - v[0], h[1] - v[1]) - Math.atan2(x.seit, Math.max(2, x.v)) * 0.8, mitte = [(v[0] + h[0]) / 2, (v[1] + h[1]) / 2], kurve = winkel(Math.atan2(v[0] - w[0], v[1] - w[1]) - Math.atan2(h[0] - v[0], h[1] - v[1]));
      const tempo = x.ort && dt ? Math.min(12, Math.hypot(mitte[0] - x.ort[0], mitte[1] - x.ort[1]) / dt) : 0, kraft = klemmen(x.v / (modell.q * 3.6));
      x.v += (tempo - x.v) * (x.ort ? Math.min(1, dt * 9) : 1);
      x.ort = mitte;
      if (x.v > 0.06) x.takt += dt * Math.max(1.35, x.v / (modell.q * (modell.gen ? 2.7 : 2.1)));
      o.position.set(mitte[0], 0.015, mitte[1]);
      o.rotation.y = dreh;
      galopp(gelenke, x.takt, kraft, ruhig ? x.nr : zeit + x.nr * 1.7, kurve);
      schatten.setMatrixAt(x.nr, matrix.compose(wo.set(mitte[0], 0.026, mitte[1]), drehung.setFromAxisAngle(HOCH, dreh), gross.set(0.34 * modell.q, 1, 1.05 * modell.q)));
      if (!erster || p > erster.p) erster = { p, mitte };
      if (x.nr === geraet.tier) { pfeil.position.set(mitte[0], 2.45 * modell.q + 0.42 + (ruhig ? 0 : Math.sin(zeit * 5) * 0.06), mitte[1]); pfeil.material.color.setHex(RENNEN.farben[x.nr]).lerp(WEISSLICHT, 0.06); }
    }
    vorher = da ?? vorher;
    pfeil.visible = geraet.tier !== null;
    schatten.instanceMatrix.needsUpdate = true;
    geraet.vorne = erster.mitte;
    geraet.eigenes = geraet.tier === null ? ort(auslauf, 0, -modell.q) : tiere[geraet.tier].ort;
    if (laeuft && gemeldet !== nr && t >= jetzt.plan.zielzeit(jetzt.folge[0])) { if (gemeldet >= 0 || t < jetzt.plan.zielzeit(jetzt.folge[0]) + 0.5) geraet.beimSieg?.(jetzt.folge[0], bahn.zielX, bahn.z0 + bahn.r); gemeldet = nr; }
  }
  return geraet;
}
