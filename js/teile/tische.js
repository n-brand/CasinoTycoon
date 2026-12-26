// Die Spieltische in sechs Generationen, vom Klapptisch bis zum Diamanten: Blackjack, Roulette, Poker. Welche gilt, sagt js/aussehen.js, alles Gemalte steht in tischbild.js.
// Gäste sitzen vorne (+z), der Croupier steht hinten (-z), Boden bei y 0. Umriss, Spielhöhe und Plätze sind in jeder Generation gleich, sonst stünden beim Ausbauen plötzlich Gäste im Tisch.
import * as THREE from 'three';
import { STOFF, UMGEBUNG, licht, sammler, quader, drehteil, rohr } from './bausatz.js';
import { brillant, kristall, bodenschein } from './automaten.js';
import { tischbild, LAGEN, GROSS, FELDER, KARTENBILD, WINKEL } from './tischbild.js';

const HOCH = 0.88, RADORT = -1; // Höhe der Spielfläche, Mitte des Rouletterads
const matt = (farbe, rau = 0.6, metall = 0) => ({ farbe, metall, rau });
const HOLZ = matt(0x4a2212, 0.4), KISTE = matt(0xa8743c, 0.85), EISEN = STOFF.eisen, GOLD = matt(0xf0b945, 0.26, 0.7), MESSING = matt(0xd9a441, 0.3, 0.75), SCHWARZ = matt(0x0d0d14, 0.25, 0.35), SILBER = { farbe: 0xf0f8ff, metall: 0.9, rau: 0.1 }, EIS = { farbe: 0xa9dcff, metall: 0.3, rau: 0.06 };
const PINK = 0xff3cc0, CYAN = 0x3df0ff, BIRNE = 0xffd98a, FROST = 0xaef4ff;

// ---- Umrisse: Punkte [x, z] von links über vorne nach rechts, bei Roulette und Poker ganz herum. e: so viel weiter aussen ----
function rechteck(x0, x1, z0, z1, q, schritt = 0.22) {
  const P = [], strecke = (ax, az, bx, bz) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / schritt)); for (let i = 0; i < n; i++) P.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n]); };
  const ecke = (cx, cz, viertel) => { for (let i = 0; i < 4; i++) { const w = (viertel + i / 4) * Math.PI / 2; P.push([cx + Math.sin(w) * q, cz + Math.cos(w) * q]); } };
  strecke(x0, z0 + q, x0, z1 - q); ecke(x0 + q, z1 - q, -1);
  strecke(x0 + q, z1, x1 - q, z1); ecke(x1 - q, z1 - q, 0);
  strecke(x1, z1 - q, x1, z0 + q); ecke(x1 - q, z0 + q, 1);
  strecke(x1 - q, z0, x0 + q, z0); ecke(x0 + q, z0 + q, 2);
  return P;
}
const UMRISS = {
  blackjack: (e, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const w = (i / n - 0.5) * Math.PI; return [Math.sin(w) * (1.22 + e), Math.cos(w) * (1.22 + e)]; }),
  roulette: (e) => rechteck(-1.6 - e, 1.6 + e, -0.75 - e, 0.75 + e, 0.2 + Math.max(-0.12, e)),
  poker: (e, n = 40) => Array.from({ length: n }, (_, i) => { const w = ((i / n) * 2 - 1) * Math.PI; return [Math.sin(w) * (1.64 + e), Math.cos(w) * (0.95 + e)]; }),
};
export function imUmriss(spiel, x, z, e = 0) {
  if (spiel === 'blackjack') return z > -0.05 - e && Math.hypot(x, Math.max(0, z)) < 1.22 + e;
  if (spiel === 'roulette') return Math.abs(x) < 1.6 + e && Math.abs(z) < 0.75 + e;
  return (x / (1.64 + e)) ** 2 + (z / (0.95 + e)) ** 2 < 1;
}
const oval = (w, e) => [Math.sin(w) * (1.64 + e), Math.cos(w) * (0.95 + e)], POKERWINKEL = [-0.62, 0, 0.62, -1.42, 1.42];
// sitze: [x, z] je Gast, becher: [x, y, z] für sein Getränk, croupier: [x, z]
export const TISCHMASS = {
  blackjack: { sitze: WINKEL.map((w) => [Math.sin(w) * 1.62, Math.cos(w) * 1.62]), becher: WINKEL.map((w) => [Math.sin(w - 0.24) * 1.06, HOCH + 0.004, Math.cos(w - 0.24) * 1.06]), croupier: [0, -0.42] },
  roulette: { sitze: [[-0.2, 1.2], [0.6, 1.2], [1.4, 1.2], [2.05, 0]], becher: [[0.1, 0.6], [0.9, 0.6], [1.47, 0.6], [1.49, 0.12]].map(([x, z]) => [x, HOCH + 0.004, z]), croupier: [0.3, -1.1] },
  poker: { sitze: [[-1.1, 1.25], [0, 1.4], [1.1, 1.25], [-2.05, 0.2], [2.05, 0.2]], becher: [-0.84, -0.17, 0.45, -1.16, 1.16].map((w) => { const [x, z] = oval(w, -0.13); return [x, HOCH + 0.004, z]; }), croupier: [0, -1.25] },
};

// ---- Formen ----
const lage = (spiel, name) => { const [x, y, b, h] = LAGEN[spiel][name], [B, H] = GROSS[spiel]; return (u, v) => [(x + 1 + (b - 2) * u) / B, 1 - (y + 1 + (h - 2) * v) / H]; }; // Ort im Bild, u nach rechts und v nach unten von 0 bis 1
function mitBild(geo, uvVon) { const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) uv.set(uvVon(p.getX(i), p.getY(i), p.getZ(i), i), i * 2); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo; }
// Waagrechte Platte, mit spiel liegt das gemalte Feld darauf
function platte(P, spiel) {
  const geo = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2);
  if (!spiel) return geo;
  const [x0, z0, b, t] = FELDER[spiel], uv = lage(spiel, 'feld');
  return mitBild(geo, (x, _, z) => uv((x - x0) / b, (z - z0) / t));
}
// Band rund um den Tisch von y1 hinunter bis y0, unten um "aus" weiter aussen. wellen: Falten wie bei einer Decke. spiel: mit der gemalten Schürze, sie passt genau ein oder mehrere Male herum. kristall: Bild in Metern, der Länge nach
function band(P, y0, y1, { zu, aus = 0, spiel, wellen = 0, reihen = 1, kristall = false }) {
  const n = P.length, bis = zu ? n : n - 1, uv = spiel && lage(spiel, 'schuerze'), halb = [0, 1].map((k) => Math.max(...P.map((p) => Math.abs(p[k])))), weg = [0], ort = [], bild = [], idx = [];
  for (let i = 0; i < bis; i++) weg.push(weg[i] + Math.hypot(P[(i + 1) % n][0] - P[i][0], P[(i + 1) % n][1] - P[i][1]));
  const ganz = weg[bis], je = uv ? ganz / Math.max(1, Math.round(ganz / 3.6)) : Infinity, falten = (Math.round(ganz * 3.7) * Math.PI * 2) / ganz;
  const spalte = (i, s, u, weiter) => { // weiter: hängt an der vorigen Spalte
    const [ax, az] = P[zu ? (i + n - 1) % n : Math.max(0, i - 1)], [bx, bz] = P[zu ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1, [x, z] = P[i % n], k = weg[i] - s, a = ort.length / 3;
    for (let j = 0; j <= reihen; j++) {
      const t = j / reihen, d = wellen * t * Math.sin(s * falten);
      ort.push((x - (bx - ax) / l * k) * (1 + aus * t / halb[0]) - (bz - az) / l * d, y1 + (y0 - y1) * t, (z - (bz - az) / l * k) * (1 + aus * t / halb[1]) + (bx - ax) / l * d);
      if (uv) bild.push(...uv(u, t)); else if (kristall) bild.push(s, y1 + (y0 - y1) * t);
      if (weiter && j < reihen) idx.push(a + j - reihen, a + j + 1, a + j, a + j - reihen - 1, a + j - reihen, a + j);
    }
  };
  let naht = je;
  for (let i = 0; i <= bis; i++) {
    if (weg[i] < naht - 1e-6) { spalte(i, weg[i], 1 - (naht - weg[i]) / je, i > 0); continue; }
    spalte(i, naht, 1, true); // hier ist das Bild zu Ende und fängt von vorne an
    if (naht > ganz - 1e-6) break;
    spalte(i, naht, 0, false);
    naht += je;
    if (weg[i] > naht - je + 1e-6) spalte(i, weg[i], 1 - (naht - weg[i]) / je, true);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3));
  if (bild.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(bild, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
// Rohr auf der Höhe y dem Umriss entlang, auf geraden Strecken ohne unnötige Teilung
function rand(umriss, y, r, zu, seg = 6) {
  const P = umriss.filter(([x, z], i) => { if (!zu && (!i || i === umriss.length - 1)) return true; const [a, b] = umriss.at(i - 1), [c, d] = umriss[(i + 1) % umriss.length]; return Math.abs((x - a) * (d - z) - (z - b) * (c - x)) > 1e-4; });
  const n = P.length, ort = [], idx = [], richtung = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  P.forEach((p, i) => {
    const vor = zu || i ? richtung(P.at(i - 1), p) : null, nach = zu || i < n - 1 ? richtung(p, P[(i + 1) % n]) : null, [tx, tz] = richtung([0, 0], [(vor?.[0] ?? 0) + (nach?.[0] ?? 0), (vor?.[1] ?? 0) + (nach?.[1] ?? 0)]);
    for (let k = 0; k < seg; k++) {
      const w = (k / seg) * Math.PI * 2, q = Math.cos(w) * r;
      ort.push(p[0] - tz * q, y + Math.sin(w) * r, p[1] + tx * q);
      if (zu || i < n - 1) { const a = i * seg + k, b = i * seg + (k + 1) % seg, m = ((i + 1) % n) * seg, c = m + k; idx.push(a, c, b, b, c, m + (k + 1) % seg); }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
// Leuchtstreifen, der flach rundum läuft: ein kleines Stück je Abschnitt, damit das Licht wandern kann
function bahn(S, P, y, breit, zu, stoff) {
  const bis = zu ? P.length : P.length - 1;
  for (let i = 0; i < bis; i++) {
    const [x, z] = P[i], [u, v] = P[(i + 1) % P.length], l = Math.hypot(u - x, v - z);
    S.put(stoff(i, bis), new THREE.PlaneGeometry(l * 1.02, breit).rotateX(-Math.PI / 2), (x + u) / 2, y, (z + v) / 2, 0, -Math.atan2(v - z, u - x), 0);
  }
}
const stab = (S, stoff, a, b, r, seg = 6) => S.put(stoff, rohr([a, b], r, 1, seg));
const dreh = (S, stoff, profil, x, y, z, seg = 12) => S.put(stoff, drehteil(profil, 'y', seg), x, y, z);
function birnen(S, P, y, zu, abstand = 0.15, r = 0.022) { // Birnen in gleichem Abstand, jede dritte leuchtet, es wandert
  const Q = zu ? [...P, P[0]] : P, l = Q.slice(1).map(([x, z], i) => Math.hypot(x - Q[i][0], z - Q[i][1])), ganz = l.reduce((a, b) => a + b, 0), n = Math.round(ganz / abstand / 3) * 3 + (zu ? 0 : 1);
  for (let k = 0; k < n; k++) { let s = (k / (zu ? n : n - 1)) * ganz * 0.9999, i = 0; while (s > l[i]) s -= l[i++]; const t = s / l[i]; S.put(licht(BIRNE, 'lauf', k % 3), new THREE.SphereGeometry(r, 5, 3), Q[i][0] + (Q[i + 1][0] - Q[i][0]) * t, y, Q[i][1] + (Q[i + 1][1] - Q[i][1]) * t); }
}

// ---- Was auf dem Tisch liegt ----
const CHIPS = [[0xb8a888, 0x8a5a2a, 0x7a8088], [0xc21d2b, 0x2266cc, 0x1c1d22], [0xff8a2a, 0xb02a9a, 0xffcf4a], [0xff3cc0, 0x2fd8ee, 0x8a5aff], [0xe9b64a, 0xb8182a, 0xf0e2b8], [0x7fd4ff, 0xf4fbff, 0x3f8ae0]];
function stapel(T, x, z, farbe, n) {
  const h = 0.017 * n, stoff = matt(CHIPS[T.gen][farbe % 3], T.gen > 3 ? 0.2 : 0.5, T.gen === 4 ? 0.6 : 0);
  T.S.put(stoff, new THREE.CylinderGeometry(0.043, 0.043, h, 9, 1, true), x, HOCH + 0.002 + h / 2, z);
  T.S.put(stoff, new THREE.CircleGeometry(0.043, 9).rotateX(-Math.PI / 2), x, HOCH + 0.002 + h, z);
  T.S.put(matt(0xf6f2e6, 0.5), new THREE.CylinderGeometry(0.0437, 0.0437, 0.006, 9, 1, true), x, HOCH + 0.002 + h * 0.5, z);
}
function karteLegen(T, nr, x, z, dreh = 0, y = 0.004) {
  const uv = lage(T.spiel, 'karten');
  T.S.put(T.bild, mitBild(new THREE.PlaneGeometry(0.1, 0.14).rotateX(-Math.PI / 2), (px, _, pz) => uv((nr + 0.03 + (px / 0.1 + 0.5) * 0.94) / KARTENBILD, 0.02 + (pz / 0.14 + 0.5) * 0.96)), x, HOCH + y, z, 0, dreh, 0);
}
const RUECKEN = KARTENBILD - 1;
function flasche(S, x, z, farbe = 0x5a3414) { dreh(S, matt(farbe, 0.15, 0.1), [[0.001, 0], [0.034, 0], [0.036, 0.1], [0.014, 0.16], [0.013, 0.21], [0.001, 0.212]], x, HOCH, z, 8); S.put(matt(0xe8dcb8), new THREE.CylinderGeometry(0.0368, 0.0368, 0.05, 8, 1, true), x, HOCH + 0.06, z); }
function aschenbecher(S, x, z) { dreh(S, matt(0x6a7078, 0.3, 0.5), [[0.001, 0], [0.05, 0], [0.062, 0.025], [0.052, 0.027], [0.044, 0.01], [0.001, 0.01]], x, HOCH, z, 10); stab(S, matt(0xf4efe2), [x + 0.02, HOCH + 0.03, z], [x + 0.085, HOCH + 0.036, z + 0.02], 0.006, 5); }
const dose = (S, x, z, farbe) => { S.put(matt(farbe, 0.35, 0.5), new THREE.CylinderGeometry(0.031, 0.031, 0.11, 9), x, HOCH + 0.055, z); S.put(matt(0xd8dde2, 0.3, 0.7), new THREE.CylinderGeometry(0.029, 0.029, 0.004, 9), x, HOCH + 0.112, z); };
function pokal(S, x, z, h) {
  dreh(S, GOLD, [[0.001, 0], [0.3, 0], [0.3, 0.1], [0.16, 0.13], [0.07, 0.2], [0.06, 0.36], [0.12, 0.42], [0.27, 0.56], [0.31, 0.8], [0.33, 1], [0.29, 1], [0.24, 0.72], [0.001, 0.6]].map(([r, y]) => [r * h * 0.9, y * h]), x, HOCH, z, 14);
  for (const s of [-1, 1]) S.put(GOLD, new THREE.TorusGeometry(h * 0.14, h * 0.028, 5, 10, Math.PI * 1.2).rotateZ(s > 0 ? -Math.PI * 0.6 : Math.PI * 0.4), x + s * h * 0.28, HOCH + h * 0.76, z);
}

// ---- Gestell, Rand und Schürze je Generation, für alle drei Spiele gleich ----
const FUESSE = { blackjack: [-1.2, -0.42, 0.42, 1.2].map((w) => [Math.sin(w) * 0.98, Math.cos(w) * 0.98]), roulette: [[-1.32, -0.5], [-1.32, 0.5], [0.05, 0.52], [0.05, -0.52], [1.32, 0.5], [1.32, -0.5]], poker: [[-1.05, -0.45], [-1.05, 0.45], [1.05, 0.45], [1.05, -0.45]] };
const rueckwand = (T, stoff, y0, y1, e, aus = 0) => { if (!T.zu) T.S.put(stoff, new THREE.ShapeGeometry(new THREE.Shape([[-1, 1], [-1, 0], [1, 0], [1, 1]].map(([s, oben]) => new THREE.Vector2(s * (1.22 + e + (oben ? 0 : aus)), oben ? y1 : y0)))).rotateY(Math.PI), 0, 0, -0.005); }; // hinten am Blackjack-Tisch, dort steht der Croupier. aus: unten so viel breiter
const GESTELL = [
  (T) => { // Decke mit Falten über einem Brett. Was darunter steht, ist je Spiel verschieden.
    const { S, spiel, zu } = T, P = spiel === 'roulette' ? rechteck(-0.42, 1.6, -0.72, 0.72, 0.08) : UMRISS[spiel](0);
    S.put(T.bild, platte(P, spiel), 0, HOCH, 0);
    S.put(T.bild, band(P, HOCH - 0.27, HOCH, { zu: zu || spiel === 'roulette', aus: 0.04, spiel, wellen: 0.018, reihen: 3 }));
    if (spiel === 'blackjack') {
      rueckwand(T, KISTE, HOCH - 0.05, HOCH, 0);
      for (const s of [-1, 1]) { for (const [a, b] of [[0.12, 0.72], [0.72, 0.12]]) stab(S, EISEN, [s * 0.72, HOCH - 0.02, a], [s * 0.72, 0.02, b], 0.018); for (const z of [0.12, 0.72]) S.put(matt(0x17181c), new THREE.CylinderGeometry(0.026, 0.03, 0.05, 8), s * 0.72, 0.025, z); }
      stab(S, EISEN, [-0.72, 0.45, 0.42], [0.72, 0.45, 0.42], 0.013);
    } else if (spiel === 'roulette') {
      for (const x of [0.02, 1.12]) for (const y of [0, 0.42]) { const m = new THREE.Vector3(x, y, 0.02); for (const h of [0.07, 0.2, 0.33]) S.put(KISTE, quader(0.62, 0.1, 1.02, 0.006), m.x, m.y + h, m.z); for (const s of [-1, 1]) S.put(matt(0x6e4822, 0.9), new THREE.BoxGeometry(0.64, 0.4, 0.05), m.x, m.y + 0.2, m.z + s * 0.4); }
      dreh(S, matt(0x8a5a2c, 0.75), [[0.001, 0], [0.4, 0], [0.45, 0.2], [0.475, 0.42], [0.45, 0.66], [0.41, 0.86], [0.001, 0.86]], RADORT, 0, 0, 20);
      for (const [y, r] of [[0.08, 0.425], [0.27, 0.467], [0.6, 0.462], [0.78, 0.434]]) S.put(EISEN, new THREE.CylinderGeometry(r, r, 0.05, 20, 1, true), RADORT, y, 0);
    } else for (const [x, z] of [[-1.15, -0.45], [-1.15, 0.45], [1.15, 0.45], [1.15, -0.45]]) dreh(S, matt(0xe6dcc6, 0.7), [[0.03, 0], [0.04, 0.05], [0.032, 0.12], [0.05, 0.3], [0.036, 0.44], [0.058, 0.56], [0.058, 0.86]], x, 0, z, 10);
  },
  (T) => { // gedrechselte Beine, getäfelte Schürze, Holzrand mit goldener Linie
    const { S, spiel, zu } = T, U = UMRISS[spiel];
    S.put(T.bild, platte(U(-0.03), spiel), 0, HOCH, 0);
    S.put(T.bild, band(U(-0.05), 0.6, 0.87, { zu, spiel }));
    rueckwand(T, HOLZ, 0.6, 0.875, -0.05);
    S.put(HOLZ, rand(U(0), HOCH + 0.004, 0.052, zu, 8)); S.put(MESSING, rand(U(-0.056), HOCH + 0.014, 0.008, zu, 4)); S.put(MESSING, rand(U(-0.045), 0.605, 0.012, zu, 5));
    for (const [x, z] of FUESSE[spiel]) { dreh(S, HOLZ, [[0.034, 0.05], [0.05, 0.1], [0.036, 0.16], [0.062, 0.3], [0.04, 0.46], [0.07, 0.56], [0.075, 0.64]], x, 0, z, 9); dreh(S, MESSING, [[0.04, 0], [0.046, 0.05], [0.036, 0.07]], x, 0, z, 8); }
    if (spiel === 'blackjack') { S.put(MESSING, rand(UMRISS.blackjack(-0.1, 14), 0.2, 0.017, false, 6)); for (const w of WINKEL) stab(S, MESSING, [Math.sin(w) * 0.92, 0.27, Math.cos(w) * 0.92], [Math.sin(w) * 1.12, 0.2, Math.cos(w) * 1.12], 0.011, 5); } // Fussstange
  },
  (T) => { // lackierter Kasten mit Strahlen, Birnen laufen rundum
    const { S, spiel, zu } = T, U = UMRISS[spiel];
    S.put(T.bild, platte(U(-0.03), spiel), 0, HOCH, 0);
    S.put(T.bild, band(U(-0.06), 0.07, 0.86, { zu, spiel, aus: -0.12 }));
    rueckwand(T, matt(0x5a1590, 0.35), 0, 0.87, -0.06, -0.12);
    S.put(MESSING, band(U(-0.16), 0, 0.075, { zu })); S.put(MESSING, rand(U(0), HOCH, 0.05, zu, 7)); S.put(MESSING, rand(U(-0.175), 0.08, 0.016, zu, 5));
    birnen(S, U(0.046), HOCH, zu);
  },
  (T) => { // schwarz, nach unten schmaler, Leuchtröhren am Rand und am Boden
    const { S, spiel, zu } = T, U = UMRISS[spiel];
    S.put(T.bild, platte(U(-0.03), spiel), 0, HOCH, 0);
    S.put(T.bild, band(U(-0.09), 0.07, 0.83, { zu, spiel, aus: -0.3 }));
    rueckwand(T, SCHWARZ, 0, 0.87, -0.09, -0.3);
    S.put(SCHWARZ, band(U(0.03), 0.83, HOCH + 0.012, { zu })); S.put(SCHWARZ, band(U(-0.39), 0, 0.07, { zu }));
    bahn(S, U(-0.001), HOCH + 0.013, 0.064, zu, () => SCHWARZ);
    S.put(licht(PINK), rand(U(0.038), HOCH - 0.018, 0.013, zu, 5)); S.put(licht(CYAN), rand(U(-0.06), 0.815, 0.011, zu, 5)); S.put(licht(PINK), rand(U(-0.375), 0.05, 0.012, zu, 5));
    bahn(S, U(0), HOCH + 0.016, 0.018, zu, (i, n) => licht(CYAN, 'balken', (i / n) * 3));
  },
  (T) => { // Löwenfüsse, gesteppter Samt mit Fransen, goldener Rand mit Perlen
    const { S, spiel, zu } = T, U = UMRISS[spiel];
    S.put(T.bild, platte(U(-0.03), spiel), 0, HOCH, 0);
    S.put(T.bild, band(U(-0.05), 0.58, 0.86, { zu, spiel }));
    rueckwand(T, matt(0x7a1024, 0.8), 0.58, 0.875, -0.05);
    S.put(GOLD, rand(U(0), HOCH, 0.052, zu, 8)); S.put(GOLD, rand(U(-0.04), 0.59, 0.022, zu, 5)); S.put(GOLD, rand(U(-0.045), 0.84, 0.012, zu, 4));
    const P = U(-0.04); // Fransen und Perlen
    for (let i = 0; i < P.length - (zu ? 0 : 1); i++) for (const t of [0.25, 0.75]) { const [x, z] = P[i], [u, v] = P[(i + 1) % P.length]; S.put(GOLD, new THREE.ConeGeometry(0.013, 0.075, 4, 1, true), x + (u - x) * t, 0.54, z + (v - z) * t); }
    U(0.03).forEach(([x, z], i) => { if (i % 2 === 0) S.put(i % 4 ? matt(0xc21d2b, 0.15, 0.2) : SILBER, new THREE.OctahedronGeometry(0.02), x, HOCH + 0.028, z); });
    for (const [x, z] of FUESSE[spiel]) { // geschwungenes Bein mit Tatze
      const l = Math.hypot(x, z) || 1, [a, b] = [x / l, z / l], p = (r, y) => [x + a * r, y, z + b * r];
      S.put(GOLD, rohr([p(-0.03, 0.6), p(0.1, 0.5), p(0.1, 0.4), p(0, 0.24), p(-0.02, 0.12), p(0.03, 0.05)], 0.042, 7, 5));
      S.put(GOLD, new THREE.SphereGeometry(0.062, 7, 4).scale(1.1, 0.75, 1.1), x + a * 0.05, 0.046, z + b * 0.05);
      for (const q of [-0.5, 0, 0.5]) { const w = Math.atan2(a, b) + q; S.put(GOLD, new THREE.OctahedronGeometry(0.03), x + a * 0.05 + Math.sin(w) * 0.062, 0.024, z + b * 0.05 + Math.cos(w) * 0.062); }
    }
  },
  (T) => { // Eis und Kristall: Eiszapfen hängen vom Rand, innen leuchtet es
    const { S, spiel, zu } = T, grob = (e) => UMRISS[spiel](e, spiel === 'poker' ? 14 : 9), U = UMRISS[spiel], KRISTALL = { bild: kristall() };
    S.put(T.bild, platte(U(-0.03), spiel), 0, HOCH, 0);
    const koerper = band(spiel === 'roulette' ? rechteck(-1.5, 1.5, -0.65, 0.65, 0.2, 0.75) : grob(-0.1), 0, 0.84, { zu, aus: -0.34, kristall: true }).toNonIndexed(); // grobe Facetten
    koerper.computeVertexNormals();
    S.put(KRISTALL, koerper);
    rueckwand(T, EIS, 0, 0.87, -0.1, -0.34);
    S.put(EIS, rand(U(0), HOCH - 0.004, 0.05, zu, 5)); S.put(licht(FROST), rand(U(-0.052), HOCH + 0.012, 0.009, zu, 4)); S.put(licht(FROST), rand(U(-0.42), 0.02, 0.014, zu, 4));
    U(0.005).forEach(([x, z], i) => { const h = 0.1 + ((i * 7) % 5) * 0.045; S.put(i % 3 ? EIS : STOFF.kristall, new THREE.ConeGeometry(0.03, h, 5, 1, true), x, HOCH - 0.03 - h / 2, z, Math.PI); });
  },
];

// ---- Was zu jedem Spiel gehört ----
function kleinkram(T) { // im Hinterzimmer steht herum, was gerade herumstand
  const { S } = T, orte = { blackjack: [[-0.98, 0.16], [0.86, 0.22], [0.98, 0.1]], roulette: [[1.42, -0.5], [1.28, -0.58], [-0.3, 0.62]], poker: [[-0.55, -0.5], [0.95, -0.38], [0.62, -0.55]] }[T.spiel];
  flasche(S, ...orte[0]); aschenbecher(S, ...orte[1]); if (T.spiel === 'poker') { dose(S, ...orte[2], 0xb8202a); dose(S, -0.72, -0.4, 0x2f6fae); } else flasche(S, ...orte[2], 0x2f5a34);
}
const EIGENES = {
  blackjack(T) {
    const { S, gen } = T;
    for (const [i, x] of [-0.075, 0.075].entries()) karteLegen(T, i ? RUECKEN : 1, x, 0.27, i ? -0.08 : 0.05);
    WINKEL.forEach((w, i) => { for (const d of [0, 1]) karteLegen(T, [0, 4, 2, 3, 5, 6][i * 2 + d], Math.sin(w) * 1.02 + (d - 0.5) * 0.1 * Math.cos(w), Math.cos(w) * 1.02 - (d - 0.5) * 0.1 * Math.sin(w), -w * -1 + (d - 0.5) * 0.14, 0.004 + d * 0.002); stapel(T, Math.sin(w) * 0.815, Math.cos(w) * 0.815, i, 3 + i); });
    if (!gen) { // Kartonschild wie ein Zelt
      const uv = lage('blackjack', 'schild');
      for (const s of [-1, 1]) S.put(T.bild, mitBild(new THREE.PlaneGeometry(0.46, 0.15), (x, y) => uv(x / 0.46 + 0.5, 0.5 - y / 0.15)), -0.46, HOCH + 0.068, 0.12 + s * 0.028, -s * 0.38, s < 0 ? Math.PI : 0, 0);
      return kleinkram(T);
    }
    const kasten = [null, HOLZ, MESSING, SCHWARZ, GOLD, EIS][gen];
    S.put(kasten, quader(0.58, 0.035, 0.13, 0.008), 0, HOCH + 0.017, 0.085); // Chips des Hauses
    for (let k = 0; k < 6; k++) S.put(matt(CHIPS[gen][k % 3], 0.35), new THREE.CylinderGeometry(0.036, 0.036, 0.1, 8).rotateX(Math.PI / 2), -0.23 + k * 0.092, HOCH + 0.045, 0.085);
    S.put(gen === 1 ? matt(0x17181c, 0.4) : kasten, quader(0.17, 0.12, 0.24, 0.012), -0.72, HOCH + 0.06, 0.16, 0, 0.35, 0); karteLegen(T, RUECKEN, -0.66, 0.3, 0.35, 0.02); // Kartenschlitten
    if (gen === 2) for (const s of [-1, 1]) { S.put(MESSING, rohr([[s * 1.02, HOCH, 0.03], [s * 1.04, HOCH + 0.34, 0.02], [s * 0.94, HOCH + 0.5, 0.08], [s * 0.8, HOCH + 0.44, 0.16]], 0.013, 10, 5)); dreh(S, MESSING, [[0.02, 0.09], [0.03, 0.07], [0.085, 0]], s * 0.79, HOCH + 0.36, 0.17, 10); S.put(licht(0xffe6a8), new THREE.CircleGeometry(0.078, 10).rotateX(Math.PI / 2), s * 0.79, HOCH + 0.363, 0.17); } // zwei Lampen
  },
  roulette(T) {
    const { S, gen } = T, feld = (nr) => [-0.36 + 0.145 + (Math.floor((nr - 1) / 3) + 0.5) * 0.135, -0.52 + (2.5 - ((nr - 1) % 3)) * 0.2];
    [[17, 0, 4], [8, 1, 2], [32, 2, 5], [21, 0, 3], [29, 1, 3]].forEach(([nr, farbe, n]) => stapel(T, ...feld(nr), farbe, n));
    stapel(T, 0.26, 0.31, 2, 6); stapel(T, 0.7, 0.31, 0, 3); stapel(T, 1.16, 0.155, 1, 4);
    if (!gen) { for (const k of [0, 1, 2]) stapel(T, 0.1 + k * 0.1, -0.62, k, 5 - k); return kleinkram(T); }
    for (let k = 0; k < 6; k++) stapel(T, 0.0 + k * 0.095, -0.64, k, 4 + ((k * 3) % 5)); // Vorrat des Croupiers
    const schale = [null, HOLZ, matt(0x7a1f8a, 0.25), SCHWARZ, GOLD, EIS][gen], ring = [null, MESSING, MESSING, licht(CYAN), matt(0x8a1428, 0.6), licht(FROST)][gen];
    dreh(S, schale, [[0.001, 0], [0.55, 0], [0.585, 0.03], [0.585, 0.12], [0.56, 0.145], [0.535, 0.13], [0.52, 0.06], [0.001, 0.055]], RADORT, HOCH, 0, 28);
    S.put(ring, new THREE.TorusGeometry(0.56, 0.013, 4, 28).rotateX(Math.PI / 2), RADORT, HOCH + 0.147, 0);
    if (gen === 2) for (let k = 0; k < 24; k++) { const w = (k / 24) * Math.PI * 2; S.put(licht(BIRNE, 'lauf', k % 3), new THREE.SphereGeometry(0.02, 5, 3), RADORT + Math.sin(w) * 0.575, HOCH + 0.16, Math.cos(w) * 0.575); } // Lichterkranz
    if (gen > 2) { // Turm mit den letzten Zahlen
      const rahmen = [SCHWARZ, GOLD, EIS][gen - 3];
      S.put(rahmen, quader(0.25, 0.92, 0.07, 0.012), -1.42, HOCH + 0.46, -0.61); S.put(rahmen, quader(0.32, 0.04, 0.15, 0.01), -1.42, HOCH + 0.02, -0.6);
      for (const s of [-1, 1]) S.put(licht([PINK, BIRNE, FROST][gen - 3]), new THREE.BoxGeometry(0.012, 0.88, 0.012), -1.42 + s * 0.119, HOCH + 0.47, -0.573);
      T.tafel = new THREE.PlaneGeometry(0.21, 0.84).translate(-1.42, HOCH + 0.47, -0.572);
    }
  },
  poker(T) {
    const { S, gen } = T;
    for (let k = 0; k < 5; k++) karteLegen(T, [0, 1, 3, 5, 6][k], -0.37 + k * 0.18, gen ? -0.105 : -0.12, gen ? 0 : (k % 2 ? 0.07 : -0.05));
    POKERWINKEL.forEach((w, i) => { const [x, z] = oval(w, -0.27); for (const d of [0, 1]) karteLegen(T, RUECKEN, x + (d - 0.5) * 0.07 * Math.cos(w), z - (d - 0.5) * 0.07 * Math.sin(w), w + (d - 0.5) * 0.2, 0.004 + d * 0.002); stapel(T, ...oval(w + 0.14, -0.24), i, 3 + i); });
    [[0.66, -0.12, 0, 6], [0.76, -0.18, 1, 4], [0.67, -0.24, 2, 5]].forEach(([x, z, f, n]) => stapel(T, x, z, f, n));
    S.put(matt(0xf6f2e6, 0.3), new THREE.CylinderGeometry(0.05, 0.05, 0.014, 12), -0.66, HOCH + 0.009, -0.2); // Knopf des Gebers
    if (!gen) return kleinkram(T);
    if (gen === 2) { // gepolsterter Lederrand mit Nieten, darüber hängt eine Lampe
      S.put(matt(0x3a1420, 0.42), rand(UMRISS.poker(-0.02), HOCH + 0.012, 0.06, true, 7));
      const y = 2.72;
      stab(S, MESSING, [0, y + 0.3, 0], [0, 4.2, 0], 0.012, 5);
      dreh(S, licht(0xffb347), [[0.42, 0], [0.35, 0.13], [0.17, 0.23]], 0, y, 0, 16); dreh(S, MESSING, [[0.425, -0.02], [0.435, 0], [0.42, 0.012]], 0, y, 0, 16); dreh(S, MESSING, [[0.18, 0.22], [0.09, 0.29], [0.001, 0.3]], 0, y, 0, 12);
      S.put(licht(0xfff0c0), new THREE.CircleGeometry(0.39, 16).rotateX(Math.PI / 2), 0, y + 0.02, 0);
    }
    if (gen === 4) { pokal(S, 0, -0.62, 0.4); for (const s of [-1, 1]) pokal(S, s * 0.42, -0.6, 0.25); }
  },
};

// Das Rad dreht sich: Scheibe mit Zahlen, Turm in der Mitte und die Kugel
function radBauen(T) {
  const { gen } = T, S = sammler(), g = new THREE.Group(), R = gen ? 0.52 : 0.56, uv = lage('roulette', 'rad'), y = gen ? HOCH + 0.075 : 0.915, metall = [EISEN, MESSING, MESSING, SILBER, GOLD, STOFF.kristall][gen];
  S.put(T.bild, mitBild(new THREE.CircleGeometry(R, 37).rotateX(-Math.PI / 2), (x, _, z) => uv(0.5 + x / R / 2, 0.5 + z / R / 2)));
  if (!gen) { S.put(KISTE, new THREE.CylinderGeometry(R, R, 0.035, 26, 1, true), 0, -0.018, 0); dreh(S, EISEN, [[0.05, 0], [0.05, 0.02], [0.02, 0.03], [0.02, 0.05], [0.001, 0.055]], 0, 0, 0, 6); } else {
    dreh(S, metall, [[0.2, 0], [0.13, 0.035], [0.045, 0.05], [0.03, 0.1], [0.05, 0.125], [0.035, 0.15], [0.001, 0.17]], 0, 0, 0, 14);
    for (let k = 0; k < 4; k++) { const w = (k / 4) * Math.PI * 2; stab(S, metall, [Math.sin(w) * 0.03, 0.1, Math.cos(w) * 0.03], [Math.sin(w) * 0.13, 0.085, Math.cos(w) * 0.13], 0.009, 5); S.put(metall, new THREE.SphereGeometry(0.02, 6, 5), Math.sin(w) * 0.135, 0.085, Math.cos(w) * 0.135); }
  }
  S.put(gen > 2 ? licht(0xffffff) : matt(0xf8f6ee, 0.2), new THREE.SphereGeometry(gen > 4 ? 0.03 : 0.023, 8, 6), 0, 0.022, R * 0.8);
  S.fertig(g);
  g.position.set(RADORT, y, 0);
  return g;
}

// Über dem Diamanttisch schwebt ein Brillant, beim Blackjack kreisen Karten um ihn
const SCHWEBT = { blackjack: [0, 2.42, 0.45], roulette: [RADORT, 1.95, 0], poker: [0, 2.6, 0] };
function brillantBauen(T) {
  const S = sammler(), g = new THREE.Group(), karten = T.spiel === 'blackjack' ? 5 : 0, uv = lage(T.spiel, 'karten');
  brillant(S, 0.17, 10, false);
  for (let k = 0; k < karten; k++) for (const hinten of [0, 1]) {
    const w = (k / karten) * Math.PI * 2, geo = new THREE.PlaneGeometry(0.17, 0.24), nr = hinten ? RUECKEN : k;
    if (hinten) geo.rotateY(Math.PI);
    S.put(T.bild, mitBild(geo, (x, y) => uv((nr + 0.03 + ((hinten ? -x : x) / 0.17 + 0.5) * 0.94) / KARTENBILD, 0.98 - (y / 0.24 + 0.5) * 0.96)), Math.sin(w) * 0.42, 0, Math.cos(w) * 0.42, 0, w, 0.12);
  }
  return S.fertig(g);
}
function trabantenBauen(viele) {
  const S = sammler();
  for (let i = 0; i < viele; i++) { const w = (i / viele) * Math.PI * 2; brillant(S, 0.042, 5, false, Math.sin(w) * 0.62, Math.sin(w * 2) * 0.03, Math.cos(w) * 0.62); }
  return S.fertig(new THREE.Group());
}

// ---- Zusammensetzen ----
const STOFFE = [{ roughness: 0.95 }, { roughness: 0.82 }, { roughness: 0.5, envMap: UMGEBUNG, envMapIntensity: 0.4 }, { roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.8 }, { roughness: 0.75 }, { roughness: 0.14, envMap: UMGEBUNG, envMapIntensity: 0.8, emissive: 0xffffff, emissiveIntensity: 0.28 }];
const SCHEIN = [null, null, [0xff9a3a, 0.28], [PINK, 0.5], [0xffc860, 0.22], [0x5ac8ff, 0.5]], WEITE = { blackjack: [3.7, 3.2, 0.45], roulette: [4.6, 3, 0], poker: [4.8, 3.4, 0] };
const vorlagen = new Map(), LEER = new THREE.MeshBasicMaterial({ color: 0x0a0a0c });
const einmal = (name, bauen) => { if (!vorlagen.has(name)) vorlagen.set(name, bauen()); return vorlagen.get(name); }; // einmal bauen, danach nur kopieren
function vorlage(spiel, gen) {
  const map = tischbild(spiel, gen), stoff = new THREE.MeshStandardMaterial({ map, ...STOFFE[gen] }), T = { S: sammler(), spiel, gen, zu: spiel !== 'blackjack', bild: { bild: stoff }, tafel: null };
  if (stoff.emissiveIntensity && STOFFE[gen].emissive) stoff.emissiveMap = map;
  GESTELL[gen](T);
  EIGENES[spiel](T);
  const koerper = T.S.fertig(new THREE.Group()), [b, t, z] = WEITE[spiel];
  if (SCHEIN[gen]) { const s = bodenschein(SCHEIN[gen][0], 1, SCHEIN[gen][1]); s.scale.set(b, 1, t); s.position.z = z; koerper.add(s); }
  return { map, koerper, tafel: T.tafel, rad: spiel === 'roulette' ? radBauen(T) : null, brillant: gen === 5 ? brillantBauen(T) : null };
}

// Zurück: { g, generation, dreht: das Rad oder null, tafel: Netz für den Turm mit den letzten Zahlen oder null, hoehe, bewegen(t) oder null, dehnen(breit, hoch): 1, 1 = normal, freigeben: nimmt das Bild von der Grafikkarte, beim nächsten Zeichnen ist es wieder da }
export function tischHolen({ spiel, generation, trabanten = 0 }) {
  const v = einmal(`${spiel}/${generation}`, () => vorlage(spiel, generation)), g = new THREE.Group(), innen = v.koerper.clone(), tun = [], dreht = v.rad?.clone() ?? null, tafel = v.tafel ? new THREE.Mesh(v.tafel, LEER) : null;
  if (dreht) innen.add(dreht);
  if (tafel) innen.add(tafel);
  if (v.brillant) {
    const o = v.brillant.clone(), [x, y, z] = SCHWEBT[spiel];
    o.position.set(x, y, z);
    innen.add(o);
    tun.push((t) => { o.rotation.y = t * 0.7; o.position.y = y + Math.sin(t * 1.3) * 0.03; });
    if (trabanten) { const ring = einmal(`ring/${trabanten}`, () => trabantenBauen(trabanten)).clone(); ring.position.set(x, y, z); innen.add(ring); tun.push((t) => { ring.rotation.y = -t * 0.9; }); }
  }
  g.add(innen);
  return { g, generation, dreht, tafel, hoehe: 1.3, freigeben: () => v.map.dispose(), bewegen: tun.length ? (t) => { for (const f of tun) f(t); } : null, dehnen(breit, hoch) { innen.scale.set(breit, hoch, breit); } };
}
