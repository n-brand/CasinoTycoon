// Alles, was mit Werbung, Getränken, Snacks und Personal ins Zimmer kommt. Was wann dasteht, sagt schmuck() in js/aussehen.js.
// Das meiste ist zusammen ein Netz für Flächen und eines für Lichter. Eigene Netze haben nur Schild, Laufband, Rad und Strahler, weil sie Bilder tragen oder sich bewegen.
// Masse in Metern, Boden bei y 0, die Rückwand liegt bei -z. Einzelteile stehen auf dem Nullpunkt und zeigen nach +z.
import * as THREE from 'three';
import { canvasTex } from './helfer.js';
import { STOFF, ZEIT, licht, sammler, quader, drehteil, rohr } from './bausatz.js';
import { FARBEN, mischen } from './raumbild.js';
import { brillant } from './automaten.js';

const matt = (farbe, rau = 0.7, metall = 0) => ({ farbe: new THREE.Color(farbe).getHex(), metall, rau });
const GOLD = matt(0xf0b945, 0.3, 0.6), SILBER = { farbe: 0xe4e8ee, metall: 0.85, rau: 0.18 }, HOLZ = matt(0x5a2c18, 0.5), DUNKELHOLZ = matt(0x34180d, 0.4), WEISS = matt(0xf6f2e8, 0.6), SCHWARZ = matt(0x15161b, 0.4, 0.2), GLAS = { farbe: 0xe6f4fa, metall: 0.35, rau: 0.06 }, SEKT = { farbe: 0xffdf8a, metall: 0.2, rau: 0.12 }, SCHOKO = matt(0x4a2412, 0.16, 0.1);
const kiste = (T, stoff, b, h, t, x, y, z, ry = 0, rz = 0) => T.put(stoff, new THREE.BoxGeometry(b, h, t), x, y, z, 0, ry, rz);
const dose = (T, stoff, oben, unten, h, x, y, z, seg = 14) => T.put(stoff, new THREE.CylinderGeometry(oben, unten, h, seg), x, y, z);
const kugel = (T, stoff, r, x, y, z, [sx, sy, sz] = [1, 1, 1], seg = 9) => T.put(stoff, new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)).scale(sx, sy, sz), x, y, z);
const dreh = (T, stoff, profil, x, y, z, seg = 14) => T.put(stoff, drehteil(profil, 'y', seg), x, y, z);
const flasche = (T, farbe, x, y, z, kopf = GOLD) => { dreh(T, { farbe, metall: 0.15, rau: 0.14 }, [[0.001, 0], [0.047, 0], [0.05, 0.02], [0.05, 0.18], [0.021, 0.25], [0.017, 0.32], [0.001, 0.322]], x, y, z, 9); dose(T, kopf, 0.018, 0.018, 0.05, x, y + 0.31, z, 7); };
const sektglas = (T, x, y, z, voll = true) => { dreh(T, GLAS, [[0.001, 0], [0.036, 0], [0.007, 0.012], [0.006, 0.075], [0.034, 0.092], [0.045, 0.13]], x, y, z, 8); if (voll) dose(T, SEKT, 0.041, 0.03, 0.026, x, y + 0.114, z, 8); };
const rad = (T, x, z, r = 0.07) => T.put(SCHWARZ, new THREE.CylinderGeometry(r, r, 0.045, 12).rotateX(Math.PI / 2), x, r, z);

// ---- Einzelteile ----
const TEILE = {
  getraenkewagen(T) {
    for (const y of [0.3, 0.84]) { T.put(HOLZ, quader(1.1, 0.045, 0.56), 0, y, 0); for (const s of [-1, 1]) kiste(T, GOLD, 1.14, 0.03, 0.02, 0, y + 0.06, s * 0.28); }
    for (const x of [-0.53, 0.53]) for (const z of [-0.25, 0.25]) { dose(T, GOLD, 0.018, 0.018, 0.92, x, 0.56, z, 8); kugel(T, GOLD, 0.03, x, 1.03, z); rad(T, x, z); }
    T.put(GOLD, rohr([[0.53, 1.0, -0.25], [0.72, 1.06, -0.2], [0.76, 1.06, 0], [0.72, 1.06, 0.2], [0.53, 1.0, 0.25]], 0.016, 16, 6));
    [0x2f7a3a, 0xa8601c, 0x8a1626, 0xd8c26a, 0x2c6ea0, 0xe8e2d0].forEach((f, i) => flasche(T, f, -0.44 + i * 0.125, 0.86, -0.15));
    for (let i = 0; i < 8; i++) { const x = -0.05 + (i % 4) * 0.13, z = 0.03 + Math.floor(i / 4) * 0.14; dreh(T, GLAS, [[0.001, 0], [0.034, 0], [0.042, 0.12]], x, 0.863, z, 8); dose(T, matt([0xe8a13a, 0xd4433a, 0xf0d870, 0x6ab46a][i % 4], 0.3), 0.038, 0.034, 0.085, x, 0.915, z, 8); }
    for (let i = 0; i < 5; i++) dose(T, matt([0xd23a34, 0x2f6fc0, 0xe8b23a, 0x3f9a58, 0xd23a34][i], 0.35, 0.4), 0.04, 0.04, 0.13, -0.36 + i * 0.17, 0.39, 0.02, 10);
  },
  sekt(T) { // Kühler auf einem Ständer neben dem Wagen
    dreh(T, SILBER, [[0.001, 0], [0.17, 0], [0.16, 0.02], [0.03, 0.05], [0.025, 0.62], [0.06, 0.66], [0.001, 0.67]], 0, 0, 0, 16);
    dreh(T, SILBER, [[0.001, 0], [0.11, 0], [0.15, 0.24], [0.165, 0.25], [0.15, 0.26], [0.13, 0.22]], 0, 0.67, 0, 18);
    for (const s of [-1, 1]) T.put(GOLD, new THREE.TorusGeometry(0.04, 0.009, 6, 12), s * 0.165, 0.83, 0, 0, Math.PI / 2);
    for (let i = 0; i < 9; i++) T.put(GLAS, quader(0.06, 0.06, 0.06), Math.cos(i * 2.4) * 0.08, 0.9 + (i % 2) * 0.02, Math.sin(i * 2.4) * 0.08, i, i * 2, 0);
    for (const [x, w] of [[-0.04, 0.22], [0.05, -0.2]]) { const F = sammler(), g = new THREE.Group(); flasche(F, 0x1c4a2a, 0, 0, 0); g.position.set(x, 0.78, 0); g.rotation.z = w; T.dazu(F, g); }
  },
  pyramide(T) { // Gläser in fünf Lagen auf einem gedeckten Tisch
    dreh(T, WEISS, [[0.001, 0.02], [0.7, 0.02], [0.66, 0.4], [0.62, 0.8], [0.64, 0.82], [0.001, 0.83]], 0, 0, 0, 24);
    T.put(GOLD, new THREE.TorusGeometry(0.645, 0.014, 6, 32).rotateX(Math.PI / 2), 0, 0.82, 0);
    for (let k = 0; k < 10; k++) { const w = (k / 10) * Math.PI * 2; T.put(GOLD, new THREE.TorusGeometry(0.13, 0.01, 5, 10, Math.PI).rotateZ(Math.PI), Math.sin(w) * 0.655, 0.78, Math.cos(w) * 0.655, 0, w, 0); }
    for (let lage = 0, n = 5; n > 0; lage++, n--) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (n < 3 || i === 0 || j === 0 || i === n - 1 || j === n - 1) sektglas(T, (i - (n - 1) / 2) * 0.094, 0.83 + lage * 0.131, (j - (n - 1) / 2) * 0.094);
    T.put(licht(0xffe9a8), new THREE.OctahedronGeometry(0.055).scale(1, 1.4, 1), 0, 1.56, 0);
    for (const [x, z] of [[-0.44, 0.2], [0.44, 0.16]]) flasche(T, 0x1c4a2a, x, 0.83, z);
  },
  stehtisch(T) { dose(T, SILBER, 0.022, 0.022, 0.84, 0, 0.42, 0, 8); dose(T, SCHWARZ, 0.12, 0.14, 0.03, 0, 0.015, 0, 14); dose(T, SCHWARZ, 0.15, 0.15, 0.025, 0, 0.85, 0, 16); TEILE.becher(T, 0.865); },
  becher(T, y = 0) { dose(T, WEISS, 0.058, 0.043, 0.17, 0, y + 0.085, 0, 12); dose(T, matt(0xd6202e, 0.5), 0.0555, 0.05, 0.07, 0, y + 0.085, 0, 12); dose(T, matt(0xf1f1ee), 0.062, 0.062, 0.014, 0, y + 0.175, 0, 12); T.put(matt(0xd6202e), new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5), 0.02, y + 0.24, 0, 0, 0, -0.25); },
  snackschalen(T) { dreh(T, matt(0xc8352c, 0.35), [[0.001, 0], [0.08, 0], [0.17, 0.09], [0.18, 0.095], [0.15, 0.06]], 0, 0, 0, 18); for (let k = 0; k < 13; k++) kugel(T, matt(k % 3 ? 0xf0c860 : 0xd8963a), 0.036, Math.cos(k * 2.4) * 0.1 * (k % 4 ? 1 : 0.2), 0.09 + (k % 3) * 0.017, Math.sin(k * 2.4) * 0.1 * (k % 4 ? 1 : 0.2), [1, 0.8, 1], 6); },
  brezeln(T) { // Holzständer mit zwei Armen
    dose(T, HOLZ, 0.1, 0.12, 0.03, 0, 0.015, 0); dose(T, HOLZ, 0.016, 0.018, 0.5, 0, 0.27, 0, 8); kugel(T, GOLD, 0.028, 0, 0.53, 0);
    const teig = matt(0x9a5420, 0.35);
    for (const [y, w] of [[0.46, 0.18], [0.27, 0.22]]) { T.put(HOLZ, new THREE.CylinderGeometry(0.011, 0.011, w * 2, 6).rotateZ(Math.PI / 2), 0, y, 0); for (const s of [-1, 1]) for (const d of [0, 0.045]) { const x = s * (w - d), g = y - 0.075; for (const q of [-1, 1]) T.put(teig, new THREE.TorusGeometry(0.036, 0.0145, 4, 8), x, g - 0.012, q * 0.034, 0, Math.PI / 2); T.put(teig, new THREE.TorusGeometry(0.068, 0.0155, 4, 9, Math.PI), x, g + 0.012, 0, 0, Math.PI / 2); } }
  },
  popcorn(T) {
    const ROT = matt(0xb8221c, 0.35);
    T.put(ROT, quader(0.86, 0.72, 0.62), 0, 0.46, 0);
    for (const x of [-0.28, 0, 0.28]) kiste(T, WEISS, 0.13, 0.7, 0.012, x, 0.46, 0.314);
    for (const x of [-0.33, 0.33]) rad(T, x, 0, 0.1);
    kiste(T, GOLD, 0.92, 0.05, 0.68, 0, 0.84, 0);
    for (const x of [-0.41, 0.41]) for (const z of [-0.29, 0.29]) kiste(T, GOLD, 0.045, 0.78, 0.045, x, 1.25, z);
    for (let k = 0; k < 64; k++) { const h = Math.floor(k / 20); kugel(T, matt(k % 4 ? 0xfff2c0 : 0xf4d885, 0.8), 0.045, (((k * 7) % 13) - 6) * 0.056 * (1 - h * 0.12), 0.89 + h * 0.07, (((k * 5) % 9) - 4) * 0.056 * (1 - h * 0.12), [1, 0.9, 1], 5); }
    dreh(T, SILBER, [[0.001, 0], [0.12, 0.01], [0.15, 0.12], [0.16, 0.13], [0.001, 0.13]], 0, 1.35, 0); dose(T, SILBER, 0.012, 0.012, 0.16, 0, 1.55, 0, 6);
    T.put(licht(0xffdf9a), new THREE.BoxGeometry(0.66, 0.03, 0.42), 0, 1.6, 0);
    T.put(ROT, quader(0.98, 0.12, 0.74), 0, 1.69, 0); T.put(ROT, quader(0.78, 0.26, 0.1), 0, 1.86, 0.28); T.put(licht(0xffe2a0), new THREE.BoxGeometry(0.66, 0.15, 0.02), 0, 1.86, 0.34);
  },
  vitrine(T) { // beleuchtete Theke voller Torten
    T.put(DUNKELHOLZ, quader(1.5, 0.62, 0.66), 0, 0.31, 0); for (const x of [-0.5, 0, 0.5]) kiste(T, GOLD, 0.4, 0.4, 0.01, x, 0.31, 0.333);
    kiste(T, GOLD, 1.56, 0.045, 0.72, 0, 0.64, 0); kiste(T, GOLD, 1.56, 0.045, 0.72, 0, 1.4, 0);
    for (const x of [-0.75, 0.75]) for (const z of [-0.33, 0.33]) kiste(T, GOLD, 0.035, 0.74, 0.035, x, 1.02, z);
    kiste(T, GLAS, 1.46, 0.02, 0.6, 0, 1.03, 0); T.put(licht(0xfff0cc), new THREE.BoxGeometry(1.4, 0.02, 0.05), 0, 1.36, 0.26);
    const torte = (x, y, unten, oben, kirsche) => { dose(T, GLAS, 0.17, 0.17, 0.012, x, y + 0.006, 0.02, 18); dose(T, matt(unten, 0.6), 0.14, 0.14, 0.11, x, y + 0.065, 0.02, 18); dose(T, matt(oben, 0.5), 0.146, 0.146, 0.03, x, y + 0.13, 0.02, 18); for (let k = 0; k < 7; k++) kugel(T, matt(kirsche, 0.25), 0.022, x + Math.cos(k * 0.9) * 0.1, y + 0.16, 0.02 + Math.sin(k * 0.9) * 0.1, [1, 1, 1], 6); };
    [[-0.5, 0x5a2c16, 0xf6ead0, 0xc21d2b], [0, 0xf0d890, 0xf2a8b8, 0xc21d2b], [0.5, 0xf4e8d0, 0x5a2c16, 0xffffff]].forEach(([x, a, b, k]) => torte(x, 0.665, a, b, k));
    [[-0.5, 0xf2d58a, 0xffffff, 0x3f8f4a], [0, 0x6a3420, 0x3a1a0c, 0xf0c040], [0.5, 0xf6c0a0, 0xf6ead0, 0x2f55b0]].forEach(([x, a, b, k]) => torte(x, 1.045, a, b, k));
  },
  schokobrunnen(T) { // drei Etagen auf der Vitrine, daneben Erdbeeren
    dreh(T, SILBER, [[0.001, 0], [0.2, 0], [0.21, 0.02], [0.17, 0.06], [0.001, 0.07]], 0, 0, 0, 20);
    dreh(T, SCHOKO, [[0.19, 0.03], [0.2, 0.05], [0.05, 0.08], [0.05, 0.2], [0.17, 0.2], [0.175, 0.22], [0.045, 0.27], [0.04, 0.36], [0.12, 0.36], [0.125, 0.38], [0.035, 0.42], [0.03, 0.5], [0.075, 0.5], [0.07, 0.53], [0.001, 0.56]], 0, 0, 0, 20);
    for (const [r, von, bis] of [[0.172, 0.05, 0.2], [0.122, 0.24, 0.36], [0.073, 0.4, 0.5]]) T.put(SCHOKO, new THREE.CylinderGeometry(r, r * 1.05, bis - von, 20, 1, true), 0, (von + bis) / 2, 0);
    for (let k = 0; k < 12; k++) { const w = (k / 12) * Math.PI * 2; T.put(matt(0xd8202e, 0.3), new THREE.ConeGeometry(0.03, 0.055, 7), Math.cos(w) * 0.3, 0.03, Math.sin(w) * 0.3, Math.PI); kugel(T, matt(0x3f9a4a), 0.017, Math.cos(w) * 0.3, 0.062, Math.sin(w) * 0.3, [1.4, 0.5, 1.4], 5); }
  },
  pult(T) { // Aufsichtspult mit Bildschirmen
    T.put(DUNKELHOLZ, quader(1.15, 1.02, 0.42), 0, 0.51, 0); for (const x of [-0.29, 0.29]) { kiste(T, GOLD, 0.48, 0.03, 0.01, x, 0.87, 0.215); kiste(T, GOLD, 0.48, 0.03, 0.01, x, 0.17, 0.215); kiste(T, GOLD, 0.03, 0.7, 0.01, x - 0.23, 0.52, 0.215); kiste(T, GOLD, 0.03, 0.7, 0.01, x + 0.23, 0.52, 0.215); }
    T.put(HOLZ, quader(1.27, 0.05, 0.54), 0, 1.05, 0);
    for (const x of [-0.31, 0.12]) { T.put(SCHWARZ, quader(0.38, 0.26, 0.03), x, 1.27, 0.02, 0, 0, 0); kiste(T, SCHWARZ, 0.05, 0.1, 0.05, x, 1.11, 0.02); T.put(licht(0x7fc6ff), new THREE.BoxGeometry(0.33, 0.2, 0.01), x, 1.28, -0.004); }
    dose(T, GOLD, 0.05, 0.06, 0.02, 0.48, 1.09, 0.05); dose(T, GOLD, 0.008, 0.008, 0.26, 0.48, 1.21, 0.05, 6); T.put(matt(0x1f6a44, 0.3), new THREE.CylinderGeometry(0.055, 0.055, 0.2, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), 0.48, 1.34, 0.05, Math.PI); T.put(licht(0xffe6a8), new THREE.BoxGeometry(0.16, 0.012, 0.05), 0.48, 1.335, 0.05);
  },
  kamera(T) { dose(T, SILBER, 0.05, 0.05, 0.12, 0, 0.12, 0, 10); dreh(T, WEISS, [[0.001, 0.07], [0.17, 0.07], [0.18, 0.02], [0.17, 0]], 0, 0, 0, 18); T.put({ farbe: 0x0a0b10, metall: 0.6, rau: 0.08 }, new THREE.SphereGeometry(0.15, 16, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0, 0, 0); T.put(licht(0xff3030, 'flackern'), new THREE.SphereGeometry(0.02, 6, 5), 0.1, -0.075, 0.1); },
  strahler(T) { T.put(SCHWARZ, quader(0.34, 0.1, 0.3), 0, 0.3, 0); for (const s of [-1, 1]) kiste(T, SCHWARZ, 0.04, 0.3, 0.12, s * 0.17, 0.14, 0); },
  putzwagen(T) {
    T.put(matt(0x3f6f9a, 0.5), quader(0.72, 0.06, 0.46), 0, 0.18, 0); for (const x of [-0.28, 0.28]) for (const z of [-0.18, 0.18]) rad(T, x, z, 0.06);
    dreh(T, matt(0xe8b24a, 0.45), [[0.16, 0], [0.2, 0.34], [0.215, 0.36], [0.19, 0.35], [0.16, 0.06]], -0.12, 0.21, 0, 18); dose(T, matt(0x9fd3e4, 0.1), 0.18, 0.18, 0.01, -0.12, 0.5, 0, 18);
    kiste(T, matt(0xc9ced4, 0.3, 0.6), 0.04, 0.72, 0.4, 0.33, 0.56, 0); T.put(matt(0xb07a45), new THREE.CylinderGeometry(0.02, 0.02, 1.5, 8), -0.05, 1.05, 0.05, 0, 0, 0.14); dreh(T, matt(0xf3e8cf, 0.9), [[0.001, 0], [0.17, 0], [0.13, 0.16], [0.001, 0.17]], 0.05, 0.36, 0.05);
    kiste(T, matt(0xf2c53d, 0.6), 0.02, 0.5, 0.3, 0.42, 0.42, 0, 0, -0.12);
  },
  spiegel(T) { kiste(T, GOLD, 2.5, 1.15, 0.05, 0, 0, 0.025); kiste(T, { farbe: 0xc4dde6, metall: 0.35, rau: 0.08 }, 2.32, 0.97, 0.02, 0, 0, 0.055); for (const [x, b] of [[-0.5, 0.2], [-0.24, 0.07], [0.62, 0.12]]) T.put(matt(0xe8f5fa, 0.2), new THREE.BoxGeometry(b, 0.94, 0.002).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.35, 0, 0, 0)), x, 0, 0.066); for (const x of [-0.8, 0, 0.8]) { dose(T, GOLD, 0.05, 0.05, 0.03, x, 0.63, 0.07); T.put(licht(0xffeccb), new THREE.SphereGeometry(0.075, 12, 8), x, 0.7, 0.09); } },
  pflanze(T) {
    dreh(T, matt(0xb5623c, 0.7), [[0.001, 0], [0.22, 0], [0.31, 0.44], [0.34, 0.46], [0.34, 0.52], [0.3, 0.52], [0.27, 0.46]], 0, 0, 0, 18); dose(T, matt(0x3a2416, 0.95), 0.28, 0.28, 0.02, 0, 0.46, 0, 16);
    for (let k = 0; k < 17; k++) { const w = k * 2.4, r = 0.25 + (k % 4) * 0.13, h = 1.5 - (k % 4) * 0.22, b = matt(k % 3 ? 0x2f7a3c : 0x4a9a4c, 0.6), p = (t) => [Math.cos(w) * r * t ** 1.6, 0.46 + (h - 0.46) * (1.35 * t - 0.42 * t * t), Math.sin(w) * r * t ** 1.6]; for (let s = 0; s < 4; s++) { const [a, c] = [p(s / 4), p((s + 1) / 4)], m = a.map((v, i) => (v + c[i]) / 2), l = Math.hypot(...a.map((v, i) => c[i] - v)); T.put(b, new THREE.BoxGeometry(0.11 * (1 - s * 0.22), l * 1.06, 0.012), ...m, Math.atan2(Math.hypot(c[0] - a[0], c[2] - a[2]), c[1] - a[1]), Math.atan2(c[0] - a[0], c[2] - a[2]), 0); } }
  },
  seife(T) { for (const [x, f] of [[-0.5, 0x9ad8c8], [0.5, 0xf0b8c8]]) { T.put(matt(f, 0.25), quader(0.09, 0.15, 0.07), x, 0.075, 0); dose(T, SILBER, 0.012, 0.012, 0.05, x, 0.17, 0, 6); kiste(T, SILBER, 0.02, 0.015, 0.08, x, 0.2, 0.02); } dreh(T, matt(0x7a4a2a, 0.3), [[0.001, 0], [0.05, 0], [0.055, 0.07], [0.02, 0.12], [0.022, 0.14]], -1.42, 0, 0.05, 12); for (const w of [-0.3, 0, 0.32]) T.put(matt(0xd8b88a), new THREE.CylinderGeometry(0.005, 0.005, 0.24, 4), -1.42 - Math.sin(w) * 0.1, 0.22, 0.05, w * 0.6, 0, w); },
  blumen(T) { dreh(T, matt(0xf4f6fa, 0.2), [[0.001, 0], [0.07, 0], [0.1, 0.1], [0.05, 0.22], [0.065, 0.26]], 0, 0, 0, 14); for (let k = 0; k < 15; k++) { const w = k * 2.4, r = 0.05 + (k % 4) * 0.045, h = 0.5 - (k % 4) * 0.045; T.put(matt(0x3f8a4a), new THREE.CylinderGeometry(0.006, 0.006, 0.26, 4), Math.cos(w) * r * 0.6, 0.36, Math.sin(w) * r * 0.6, Math.sin(w) * r * 1.4, 0, -Math.cos(w) * r * 1.4); kugel(T, matt([0xe8405a, 0xf6f0e4, 0xf2b0c4][k % 3], 0.6), 0.052, Math.cos(w) * r, h, Math.sin(w) * r, [1, 0.8, 1], 7); } },
  handtuecher(T) { // Regal mit gerollten Tüchern, darunter leuchtet der Wärmer
    for (const y of [0.2, 0.62, 1.04]) kiste(T, GLAS, 0.9, 0.025, 0.4, 0, y, 0); for (const x of [-0.44, 0.44]) for (const z of [-0.18, 0.18]) dose(T, SILBER, 0.015, 0.015, 1.3, x, 0.65, z, 6); T.put(licht(0xff9a4a), new THREE.BoxGeometry(0.8, 0.02, 0.05), 0, 0.17, 0.16);
    [[0.2, 4, 0], [0.2, 3, 1], [0.62, 4, 0], [0.62, 3, 1], [1.04, 3, 0], [1.04, 2, 1]].forEach(([y, n, l]) => { for (let i = 0; i < n; i++) T.put(matt(l ? 0xffffff : 0xf2ead8, 0.95), new THREE.CylinderGeometry(0.09, 0.09, 0.34, 10).rotateX(Math.PI / 2), (i - (n - 1) / 2) * 0.19, y + 0.1 + l * 0.155, 0); });
  },
  schuhputzstuhl(T) { // hoher Sessel mit Fussstützen
    T.put(DUNKELHOLZ, quader(0.95, 0.4, 1.0), 0, 0.2, 0); kiste(T, GOLD, 0.97, 0.03, 0.01, 0, 0.36, 0.505);
    const LEDER = matt(0x7a1a1e, 0.45); T.put(LEDER, quader(0.72, 0.16, 0.56, 0.04), 0, 0.72, -0.16); T.put(LEDER, quader(0.74, 0.78, 0.14, 0.04), 0, 1.14, -0.42); for (const s of [-1, 1]) { T.put(LEDER, quader(0.12, 0.14, 0.6, 0.03), s * 0.4, 0.94, -0.16); kiste(T, DUNKELHOLZ, 0.08, 0.5, 0.5, s * 0.4, 0.64, -0.18); }
    for (const s of [-1, 1]) { dose(T, GOLD, 0.02, 0.03, 0.2, s * 0.16, 0.5, 0.3, 8); kiste(T, GOLD, 0.1, 0.025, 0.26, s * 0.16, 0.61, 0.32); }
    for (let k = 0; k < 9; k++) kugel(T, GOLD, 0.017, -0.28 + (k % 3) * 0.28, 0.92 + Math.floor(k / 3) * 0.22, -0.345, [1, 1, 0.5], 6);
  },
};

// ---- Werbung an der Rückwand ----
// Das letzte Schild ist eine geschliffene Platte, wie ein Diamant im Smaragdschliff. Die Schrift ist auf Wunsch von Nicolas blau mit schwarzem Rand, so liest man sie vor dem hellen Stein auch von weitem und auf dem Handy.
const PLATTE = [6.4, 1.25];
export const SCHILDFARBEN = { stein: ['#ffffff', '#ecf8ff', '#d3ecff'], schrift: ['#3d8dff', '#1a5fe6', '#0a2f9c'], rand: '#04060c' };
const SCHLIFF = [ // Töne der acht Seiten ab oben im Uhrzeigersinn, erst der äussere Kranz, dann der innere. Das Licht kommt von links oben.
  [['#ffffff', '#dcf1ff'], ['#c3e4fd'], ['#8fc8f5', '#a9d7fa'], ['#6fb0ea'], ['#5fa3e4', '#86bff0'], ['#8cc4f2'], ['#e4f5ff', '#c9e8ff'], ['#ffffff']],
  [['#9ccff7', '#b9defb'], ['#cfeaff'], ['#ecf8ff', '#ffffff'], ['#ffffff'], ['#ffffff', '#e2f4ff'], ['#d3ecff'], ['#a4d3f8', '#bfe1fc'], ['#8fc8f5']],
];
const plattenbild = (name) => canvasTex(2048, 400, (c, w, h) => {
  const ecken = (d, e) => [[d + e, d], [w - d - e, d], [w - d, d + e], [w - d, h - d - e], [w - d - e, h - d], [d + e, h - d], [d, h - d - e], [d, d + e]], auf = ([x0, y0], [x1, y1], q) => [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q];
  const feld = (farbe, punkte) => { c.fillStyle = c.strokeStyle = farbe; c.lineWidth = 1.5; c.beginPath(); for (const p of punkte) c.lineTo(...p); c.closePath(); c.fill(); c.stroke(); };
  c.fillStyle = '#123a7c'; c.fillRect(0, 0, w, h); // hinter den schrägen Ecken
  const kranz = [ecken(0, 86), ecken(32, 72), ecken(62, 58)];
  SCHLIFF.forEach((seiten, r) => seiten.forEach((toene, i) => {
    const n = i % 4 === 0 ? 16 : toene.length, [a, b, x, y] = [kranz[r][i], kranz[r][(i + 1) % 8], kranz[r + 1][i], kranz[r + 1][(i + 1) % 8]];
    for (let k = 0; k < n; k++) feld(toene[k % toene.length], [auf(a, b, k / n), auf(a, b, (k + 1) / n), auf(x, y, (k + 1) / n), auf(x, y, k / n)]);
  }));
  const stein = c.createLinearGradient(0, 0, w * 0.35, h * 1.6), blau = (o, u) => { const v = c.createLinearGradient(0, o, 0, u); SCHILDFARBEN.schrift.forEach((f, i) => v.addColorStop(i / 2, f)); return v; };
  SCHILDFARBEN.stein.forEach((f, i) => stein.addColorStop(i / 2, f)); feld(stein, kranz[2]);
  let gross = 250; const schrift = () => { c.font = `900 ${gross}px "Arial Black", Arial, sans-serif`; }; schrift(); while (gross > 90 && c.measureText(name).width > w - 330) { gross -= 6; schrift(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const [x, y] = [w / 2, h / 2 + gross * 0.05];
  c.strokeStyle = SCHILDFARBEN.rand; c.lineWidth = gross * 0.15; c.strokeText(name, x, y);
  c.fillStyle = blau(y - gross * 0.38, y + gross * 0.36); c.fillText(name, x, y);
});
const grundstoff = (map, o = {}) => new THREE.MeshBasicMaterial({ map, toneMapped: false, ...o });
function schildBauen(art, name, F) { // pappe, kasten oder diamant
  if (art === 'pappe') return new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.05), new THREE.MeshStandardMaterial({ roughness: 0.95, alphaTest: 0.5, map: canvasTex(1024, 234, (c, w, h) => {
    c.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * 2 * (w + h - 60), z = Math.sin(i * 12.9) * 5, [x, y] = t < w - 30 ? [t, 0] : t < w + h - 60 ? [w - 30, t - w + 30] : t < 2 * w + h - 90 ? [w - 30 - (t - w - h + 60), h - 30] : [0, h - 30 - (t - 2 * w - h + 90)]; c.lineTo(15 + x + z, 15 + y - z); } c.closePath(); c.clip();
    c.fillStyle = '#b08a58'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 9) { c.fillStyle = `rgba(${x % 18 ? '90,60,30' : '220,190,140'},.16)`; c.fillRect(x, 0, 4, h); }
    c.fillStyle = 'rgba(80,50,24,.4)'; c.fillRect(w * 0.31, 0, 3, h); c.fillRect(w * 0.69, 0, 3, h);
    let gross = 128; const schrift = () => { c.font = `900 ${gross}px "Segoe Print", "Comic Sans MS", "Marker Felt", cursive`; }; schrift(); while (gross > 50 && c.measureText(name).width > w - 210) { gross -= 6; schrift(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.translate(w / 2, h / 2 + 4); c.rotate(-0.012); c.fillStyle = '#1d1613'; c.fillText(name, 0, 0); c.globalAlpha = 0.5; c.fillText(name, 2, 1); c.globalAlpha = 1;
    c.strokeStyle = mischen(F.stoff, '#c02020', 0.4); c.lineWidth = 9; c.beginPath(); c.moveTo(-w * 0.33, gross * 0.56); c.quadraticCurveTo(0, gross * 0.44, w * 0.33, gross * 0.6); c.stroke();
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const [x, y, d] of [[70, 40, -0.7], [w - 80, 40, 0.75], [76, h - 40, 0.72], [w - 74, h - 44, -0.66]]) { c.save(); c.translate(x, y); c.rotate(d); c.fillStyle = 'rgba(196,200,204,.93)'; c.fillRect(-80, -24, 160, 48); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-80, -16, 160, 9); c.restore(); }
  }) }));
  if (art === 'kasten') return new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.8), grundstoff(canvasTex(1024, 152, (c, w, h) => {
    const v = c.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, w * 0.56); v.addColorStop(0, '#fffdf0'); v.addColorStop(0.7, '#ffeaae'); v.addColorStop(1, '#f2c566'); c.fillStyle = v; c.fillRect(0, 0, w, h);
    const farbe = mischen(F.stoff, '#000000', 0.12); c.strokeStyle = farbe; c.lineWidth = 7; c.strokeRect(12, 12, w - 24, h - 24);
    let gross = 104; const schrift = () => { c.font = `900 ${gross}px Georgia, serif`; }; schrift(); while (gross > 50 && c.measureText(name).width > w - 130) { gross -= 4; schrift(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(80,20,0,.3)'; c.fillText(name, w / 2 + 3, h / 2 + 7); c.fillStyle = farbe; c.fillText(name, w / 2, h / 2 + 4);
  })));
  // Diamant: Ab und zu wandert ein Lichtstreifen über den Stein, das rechnet die Grafikkarte
  const bild = plattenbild(name), stoff = new THREE.ShaderMaterial({
    uniforms: { bild: { value: bild }, zeit: ZEIT }, toneMapped: false,
    vertexShader: 'varying vec2 lage; void main() { lage = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D bild; uniform float zeit; varying vec2 lage;
void main() {
  float wo = lage.x + lage.y * 0.14 - mod(zeit * 0.3, 2.4) + 0.4;
  float streif = smoothstep(0.075, 0.0, abs(wo)) * 0.42 + smoothstep(0.02, 0.0, abs(wo - 0.13)) * 0.3;
  vec3 f = texture2D(bild, lage).rgb;
  gl_FragColor = vec4(f + (1.0 - f) * streif, 1.0);
  #include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(...PLATTE), stoff);
  o.userData.maske = bild;
  return o;
}
const gluecksbild = () => canvasTex(512, 512, (c, w) => { // zwölf Felder mit Zeichen, keine Beträge: Das Rad ist nur Schmuck
  const m = w / 2; c.translate(m, m); c.scale(m, m);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    c.save(); c.rotate(a); c.fillStyle = ['#c2182b', '#f4e8c8', '#1a4aa8', '#e8b23a', '#1f7a44', '#f4e8c8'][k % 6]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1, -Math.PI / 2 - Math.PI / 12, -Math.PI / 2 + Math.PI / 12); c.fill();
    c.strokeStyle = '#8a5a14'; c.lineWidth = 0.012; c.stroke(); c.fillStyle = k % 6 === 1 || k % 6 === 5 ? '#a01424' : '#fff6da'; c.translate(0, -0.72); c.beginPath();
    if (k % 3 === 0) for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.055 : 0.13, w2 = (i / 10) * Math.PI * 2 - Math.PI / 2; c.lineTo(Math.cos(w2) * r, Math.sin(w2) * r); } else if (k % 3 === 1) { c.moveTo(0, -0.14); c.lineTo(0.09, 0); c.lineTo(0, 0.14); c.lineTo(-0.09, 0); } else c.arc(0, 0, 0.09, 0, 7);
    c.fill(); c.restore();
  }
  for (const [f, q] of [['#8a5a14', 0.24], ['#f0c050', 0.22], ['#a01424', 0.15]]) { c.fillStyle = f; c.beginPath(); c.arc(0, 0, q, 0, 7); c.fill(); }
});
// Laufband: Das Bild wird nur gemalt, wenn sich der Text ändert, das Wandern übernimmt die Bildlage
function laufbandBauen(breit, farbe, grund) {
  const HOCH = 0.27, o = new THREE.Mesh(new THREE.PlaneGeometry(breit, HOCH), grundstoff(null));
  let text = null, lang = 1;
  return {
    o,
    schreiben(neu) {
      if (neu === text) return;
      text = neu;
      o.material.map?.dispose();
      const mass = document.createElement('canvas').getContext('2d'), schrift = '800 46px "Courier New", monospace'; mass.font = schrift;
      const w = Math.min(4096, Math.max(600, Math.ceil(mass.measureText(neu).width) + 90 || 1024));
      o.material.map = canvasTex(w, 64, (c, b, h) => { c.fillStyle = grund; c.fillRect(0, 0, b, h); c.font = schrift; c.textBaseline = 'middle'; c.fillStyle = farbe; c.shadowColor = farbe; c.shadowBlur = 8; c.fillText(neu, 45, h / 2 + 2, b - 60); c.shadowBlur = 0; c.fillStyle = 'rgba(0,0,0,.42)'; for (let x = 0; x < b; x += 4) c.fillRect(x, 0, 1.2, h); for (let y = 0; y < h; y += 4) c.fillRect(0, y, b, 1.2); });
      lang = (w / 64) * HOCH;
      o.material.map.repeat.set(breit / lang, 1);
      o.material.needsUpdate = true;
    },
    bewegen(dt) { if (o.material.map) o.material.map.offset.x = (o.material.map.offset.x + (dt * 0.75) / lang) % 1; },
  };
}
const strahlstoff = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, map: canvasTex(4, 64, (c, w, h) => { const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#fff'); v.addColorStop(1, '#000'); c.fillStyle = v; c.fillRect(0, 0, w, h); }) });

export const RADPLATZ = 0.4; // Anteil der linken Wand von vorne, dort hängt das Glücksrad

// Am Eingang steht nur der Putzwagen, und auch der nur, wenn dort jemand putzt. platz: [x, z, Drehung] oder null
export function putzwagenBauen(platz) {
  const g = new THREE.Group(), T = sammler();
  if (platz) { TEILE.putzwagen(T); T.fertig(g); g.position.set(platz[0], 0, platz[1]); g.rotation.y = platz[2]; }
  return { g, orte: platz ? { putzwagen: [[platz[0], 0, platz[1]]] } : {}, schreiben() {}, bewegen() {}, wegraeumen() { g.traverse((o) => o.geometry?.dispose()); } };
}

// Baut den ganzen Schmuck eines Zimmers. da: Liste aus schmuck(), becher: [x, y, z] je Platz (y über 0: steht schon auf einem Tisch), theken: [x, z] je Bartheke, waschtisch: [x, z] in den Toiletten, putzwagen: [x, z, Drehung], wenn er nicht vorne rechts stehen kann.
// Zurück: { g, orte: { was: [[x, y, z], ...] }, schreiben(Text fürs Laufband), bewegen(Sekunden, dt), wegraeumen() }
export function schmuckBauen({ da, id, stil, name, breite: W, tiefe: D, becher = [], theken = [], waschtisch, putzwagen: [px, pz, pw] = [W / 2 - 1.9, D / 2 - 0.75, -0.4] }) {
  const F = FARBEN[id], g = new THREE.Group(), S = sammler(), orte = {}, hat = (was) => da.includes(was), bewegt = [], eigen = [];
  function stellen(was, teil, x, y, z, ry = 0, ...mehr) {
    const T = sammler(), o = new THREE.Group();
    TEILE[teil](T, ...mehr);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    S.dazu(T, o);
    (orte[was] ??= []).push([x, y, z]);
  }
  const netz = (o, was) => { g.add(o); eigen.push(o); if (was) (orte[was] ??= []).push(o.position.toArray()); return o; };

  // Werbung: Schild an der Rückwand, darunter das Laufband, links das Rad
  const edel = hat('diamantschild') || (!!waschtisch && stil === 5), // Toiletten machen keine Werbung, ihr Schild richtet sich nach dem Zimmer
     art = edel ? 'diamant' : hat('leuchtkasten') || (waschtisch && stil) ? 'kasten' : 'pappe', schild = netz(schildBauen(art, name, F), edel ? 'diamantschild' : 'leuchtkasten'), [b, h] = edel ? PLATTE : [5.4, 0.8], y = edel ? 3.72 : art === 'pappe' && stil > 3 ? 3.48 : 3.76, hinten = -D / 2;
  schild.position.set(0, y, hinten + (art === 'pappe' ? 0.03 : 0.2));
  if (art === 'pappe') schild.rotation.z = -0.022;
  else {
    const rand = edel ? SILBER : GOLD;
    S.put(edel ? SILBER : SCHWARZ, quader(b + 0.16, h + 0.16, 0.18), 0, y, hinten + 0.1);
    for (const s of [-1, 1]) { S.put(rand, quader(b + 0.2, 0.06, 0.24), 0, y + s * (h / 2 + 0.06), hinten + 0.12); S.put(rand, quader(0.06, h + 0.2, 0.24), s * (b / 2 + 0.07), y, hinten + 0.12); }
    if (edel) for (const s of [-1, 1]) { const T = sammler(), o = new THREE.Group(); brillant(T, 0.44, 12, true); o.position.set(s * (b / 2 + 0.12), y, hinten + 0.46); o.rotation.x = Math.PI / 2; S.dazu(T, o); } // an beiden Enden ein grosser Brillant, die Tafel nach vorne
  }
  if (hat('lauflicht') || edel) { // Birnen rundum, am Diamantschild kleine Steine. Jede dritte leuchtet, das Licht wandert auf der Grafikkarte
    const B = b / 2 + 0.07, H = h / 2 + 0.06, punkte = [], schritt = 0.27, nx = Math.round((2 * B) / schritt), ny = Math.round((2 * H) / schritt);
    for (let i = 0; i < nx; i++) punkte.push([-B + (i / nx) * 2 * B, H]); for (let i = 0; i < ny; i++) punkte.push([B, H - (i / ny) * 2 * H]); for (let i = 0; i < nx; i++) punkte.push([B - (i / nx) * 2 * B, -H]); for (let i = 0; i < ny; i++) punkte.push([-B, -H + (i / ny) * 2 * H]);
    punkte.forEach(([x, dy], i) => S.put(licht(edel ? (i % 2 ? 0xffffff : 0x9fe0ff) : 0xffcf6a, 'lauf', i % 3), edel ? new THREE.OctahedronGeometry(0.066) : new THREE.SphereGeometry(0.05, 8, 6), x, y + dy, hinten + 0.26));
    if (hat('lauflicht')) orte.lauflicht = [[-B, y, hinten + 0.3], [0, y - H, hinten + 0.3], [B, y, hinten + 0.3]];
  }
  let band = null;
  if (hat('laufband')) {
    band = laufbandBauen(edel ? 6.4 : 5.5, edel ? '#b9ecff' : '#ff9a2a', edel ? '#06153a' : '#0a0505');
    netz(band.o, 'laufband').position.set(0, y - h / 2 - 0.29, hinten + 0.135);
    orte.laufband = [[-1.5, 3, hinten + 0.3], [1.5, 3, hinten + 0.3]];
    S.put(edel ? SILBER : SCHWARZ, quader((edel ? 6.4 : 5.5) + 0.12, 0.36, 0.12), 0, y - h / 2 - 0.29, hinten + 0.07);
    bewegt.push((t, dt) => band.bewegen(dt));
  }
  if (hat('gluecksrad')) {
    const x = -W / 2, z = D / 2 - D * RADPLATZ, m = 3.2, T = sammler(), ring = new THREE.Group();
    T.put(DUNKELHOLZ, new THREE.CylinderGeometry(1.0, 1.0, 0.07, 40).rotateX(Math.PI / 2), 0, 0, 0.035);
    T.put(GOLD, new THREE.TorusGeometry(0.95, 0.055, 8, 48), 0, 0, 0.12); T.put(GOLD, new THREE.TorusGeometry(0.855, 0.016, 6, 48), 0, 0, 0.17);
    for (let k = 0; k < 24; k++) { const w = (k / 24) * Math.PI * 2; T.put(licht(0xffe08a, 'lauf', k % 3), new THREE.SphereGeometry(0.036, 7, 5), Math.sin(w) * 0.95, Math.cos(w) * 0.95, 0.17); }
    T.put(matt(0xd8182a, 0.25), new THREE.ConeGeometry(0.09, 0.26, 4).scale(1, 1, 0.4), 0, 0.93, 0.21, Math.PI); T.put(GOLD, quader(0.24, 0.1, 0.12), 0, 1.07, 0.14);
    ring.position.set(x, m, z); ring.rotation.y = Math.PI / 2; S.dazu(T, ring);
    const scheibe = netz(new THREE.Mesh(new THREE.CircleGeometry(0.88, 48), new THREE.MeshStandardMaterial({ map: gluecksbild(), roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.18 })), 'gluecksrad');
    scheibe.material.emissiveMap = scheibe.material.map;
    scheibe.position.set(x + 0.15, m, z);
    scheibe.rotation.set(0, Math.PI / 2, 0, 'YXZ');
    let tempo = 0.25, warten = 6;
    bewegt.push((t, dt) => { warten -= dt; if (warten < 0) { warten = 16 + Math.random() * 12; tempo = 7 + Math.random() * 3; } tempo += (0.12 - tempo) * Math.min(1, dt * 0.55); scheibe.rotation.z -= tempo * dt; }); // ab und zu dreht es jemand an
  }
  if (hat('diamantschild')) for (const s of [-1, 1]) { // Scheinwerfer an den Wänden, ihr Strahl wandert
    const x = s * (W / 2 - 0.35), z = hinten + 1.7;
    stellen('diamantschild', 'strahler', x, 4.05, z, 0);
    const kopf = netz(new THREE.Group()), T = sammler();
    T.put(SCHWARZ, new THREE.CylinderGeometry(0.1, 0.14, 0.3, 14), 0, -0.05, 0); T.put(licht(s < 0 ? F.neon : F.zweit), new THREE.CircleGeometry(0.12, 16).rotateX(Math.PI / 2), 0, -0.202, 0);
    T.fertig(kopf);
    const strahl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.0, 4.6, 24, 1, true).translate(0, -2.5, 0), strahlstoff());
    strahl.material.color.set(s < 0 ? F.neon : F.zweit);
    kopf.add(strahl);
    kopf.position.set(x, 4.12, z);
    bewegt.push((t) => kopf.rotation.set(-0.5 + Math.sin(t * 0.7 + s) * 0.24, 0, -s * (0.72 + Math.sin(t * 0.53 + s * 2) * 0.3)));
  }

  // Getränke oder Snacks vorne links
  const vx = -W / 2 + 1.75, vz = D / 2 - 1.3;
  if (hat('pyramide')) stellen('pyramide', 'pyramide', vx, 0, vz);
  else if (hat('getraenkewagen')) { stellen('getraenkewagen', 'getraenkewagen', vx, 0, vz, 0.35); if (hat('sekt')) stellen('sekt', 'sekt', vx + 0.85, 0, vz - 0.2); }
  if (hat('becher')) for (const [x, yy, z] of becher) stellen('becher', yy ? 'becher' : 'stehtisch', x, yy, z);
  for (const [x, z] of theken) {
    if (hat('snackschalen')) for (const dx of hat('brezeln') ? [-0.9, 0.9] : [-0.9, 0, 0.9]) stellen('snackschalen', 'snackschalen', x + dx, 1.12, z + 0.1);
    if (hat('brezeln')) stellen('brezeln', 'brezeln', x, 1.12, z + 0.1);
  }
  if (hat('vitrine')) { stellen('vitrine', 'vitrine', vx, 0, vz, 0.3); if (hat('schokobrunnen')) stellen('schokobrunnen', 'schokobrunnen', vx, 1.42, vz, 0.3); } else if (hat('popcorn')) stellen('popcorn', 'popcorn', vx, 0, vz, 0.5);

  // Personal links an der Wand, Kameras oben
  if (hat('pult')) stellen('pult', 'pult', -W / 2 + 1.12, 0, D / 2 - 2.7, Math.PI / 2);
  if (hat('wache')) for (const [x, z] of [[-1, -1], [1, -1], [-1, 0.55], [1, 0.62]]) stellen('wache', 'kamera', x * (W / 2 - 0.32), 4.0, z * D / 2 + (z < 0 ? 0.32 : 0));

  // Toiletten: Ausstattung und Service rund um den Waschtisch
  if (waschtisch) {
    const [x, z] = waschtisch;
    if (hat('seife')) stellen('seife', 'seife', x, 0.94, z - 0.05);
    if (hat('blumen')) for (const s of [-1, 1]) stellen('blumen', 'blumen', x + s * 1.42, 0.94, z - (s < 0 ? 0.14 : 0));
    if (hat('handtuecher')) stellen('handtuecher', 'handtuecher', x + 2.25, 0, z, 0);
    if (hat('schuhputzer')) stellen('schuhputzer', 'schuhputzstuhl', W / 2 - 0.62, 0, D / 2 - 0.68, -Math.PI / 2);
    if (hat('spiegel')) stellen('spiegel', 'spiegel', -W / 2 + 0.02, 2.3, z, Math.PI / 2);
  }
  if (hat('pflanze')) stellen('pflanze', 'pflanze', W / 2 - 0.65, 0, hinten + 0.65);
  if (hat('putzwagen')) stellen('putzwagen', 'putzwagen', px, 0, pz, pw);

  S.fertig(g);
  return {
    g, orte,
    schreiben: (text) => band?.schreiben(text),
    bewegen(t, dt) { for (const f of bewegt) f(t, dt); },
    wegraeumen() {
      g.traverse((o) => o.geometry?.dispose());
      for (const o of eigen) o.traverse((n) => { if (!n.material || n.name) return; n.material.map?.dispose(); n.userData.maske?.dispose(); n.material.dispose(); }); // Netze mit Namen haben gemeinsame Stoffe
    },
  };
}
