// Das Casino von aussen bei Nacht, in sechs Ausführungen vom bröckelnden Putz bis zum Diamantpalast, eine je Grösse des Eingangs (FASSADEN in js/balance.js). Davor Gehweg und Strasse, daneben die Nachbarhäuser.
// Türen und Wege stehen in einrichtung.js und bleiben immer gleich. Gemaltes steht in fassadenbild.js, Licht und Schatten rechnet beleuchten (raum.js) in die Ecken der Flächen.
// Masse in Metern: Die Mauer steht bei z 0, vorne ist +z, die Mitte des Portals liegt bei x 0. S: alles am Haus, wächst beim Vergrössern aus dem Boden. V: was davor und daneben steht.
import * as THREE from 'three';
import { canvasTex } from './helfer.js';
import { STOFF, UMGEBUNG, ZEIT, licht, sammler, strahlBauen, zufall, quader, drehteil, rohr, vielflach } from './bausatz.js';
import { beleuchten, vorhang, bogenform, bogenrahmen, sterneBauen } from './raum.js';
import { brillant } from './automaten.js';
import { NEON, MAUERN, SCHILDER, wegbild, vordachbild, plakatbild, fassungsbild, wasserbild } from './fassadenbild.js';
import { eingangshalleBauen, vipLoungeBauen, asphalt } from './einrichtung.js';

export const GEHWEG = 7.4; // Tiefe des Gehwegs vor der Fassade
const HOCH = [6.3, 7, 7, 7.2, 7.5, 7.5]; // so hoch ist das Haus
const matt = (farbe, rau = 0.75, metall = 0) => ({ farbe: new THREE.Color(farbe).getHex(), metall, rau });
const GOLD = matt(0xf0b945, 0.3, 0.6), SCHWARZ = matt(0x15161c, 0.4, 0.3);

// Alle Lichthöfe und alles Funkeln in einem Zeichenaufruf. punkte: [x, y, z, Farbe, Kraft, Grösse, Takt]. Mit Takt blitzt dort ab und zu ein Stern auf, das rechnet die Grafikkarte.
let scheinstoff;
function scheinBauen(punkte) {
  if (!scheinstoff) {
    scheinstoff = new THREE.PointsMaterial({ size: 1, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    scheinstoff.onBeforeCompile = (s) => {
      s.uniforms.zeit = ZEIT;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 art;\nuniform float zeit;\nvarying float vStern;').replace('gl_PointSize = size;', `vStern = step(0.001, art.y);
vColor *= mix(1.0, pow(max(0.0, sin(zeit * (0.7 + fract(art.y * 7.31)) + art.y * 40.0)), 14.0), vStern);
gl_PointSize = size * art.x;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vStern;').replace('#include <map_particle_fragment>', `vec2 q = abs(gl_PointCoord - 0.5) * 2.0;
float hof = pow(max(0.0, 1.0 - length(q)), 2.4), stern = max(exp(-q.x * 26.0) * pow(1.0 - q.y, 2.0), exp(-q.y * 26.0) * pow(1.0 - q.x, 2.0)) + exp(-length(q) * 12.0);
diffuseColor.a *= mix(hof, stern, vStern);`);
    };
  }
  const geo = new THREE.BufferGeometry(), farbe = new THREE.Color(), feld = (name, l, f) => geo.setAttribute(name, new THREE.Float32BufferAttribute(punkte.flatMap(f), l));
  feld('position', 3, ([x, y, z]) => [x, y, z]);
  feld('color', 3, ([, , , f, kraft]) => farbe.set(f).multiplyScalar(kraft).toArray());
  feld('art', 2, ([, , , , , gross = 1.2, takt = 0]) => [gross, takt]);
  return new THREE.Points(geo, scheinstoff);
}
// Mauer als Netz mit Öffnungen für die Türen, fein genug für Licht in den Ecken. Bildlage: ein Bild über das ganze Haus
function mauernetz(B, H, luecken, schritt) {
  const linien = (von, bis, dazu) => { const n = Math.ceil((bis - von) / schritt); return [...Array.from({ length: n + 1 }, (_, i) => von + (bis - von) * i / n), ...dazu].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 1e-4); };
  const X = linien(-B / 2, B / 2, luecken.flatMap(({ x, breite }) => [x - breite / 2, x + breite / 2])), Y = linien(0, H, luecken.map((l) => l.hoch)), index = [], geo = new THREE.BufferGeometry();
  for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; i++) {
    const x = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2, a = j * X.length + i, c = a + X.length;
    if (!luecken.some((l) => Math.abs(x - l.x) < l.breite / 2 && y < l.hoch)) index.push(a, a + 1, c + 1, a, c + 1, c);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(Y.flatMap((y) => X.flatMap((x) => [x, y, 0])), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(Y.flatMap((y) => X.flatMap((x) => [x / B + 0.5, y / H])), 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// ---- Einzelteile ----
function saeule(S, schaft, metall, x, z, h, q, seg = 18) {
  S.put(schaft, drehteil([[q * 1.1, 0.3], [q, 1.4], [q * 0.86, h - 0.42]], 'y', seg), x, 0, z);
  S.put(metall, drehteil([[0.001, 0], [q * 1.6, 0], [q * 1.6, 0.12], [q * 1.25, 0.17], [q * 1.4, 0.23], [q * 1.12, 0.31]], 'y', seg), x, 0, z);
  S.put(metall, drehteil([[q * 0.86, h - 0.45], [q * 1.02, h - 0.38], [q * 0.94, h - 0.32], [q * 1.42, h - 0.07], [q * 1.56, h - 0.05], [q * 1.56, h], [0.001, h]], 'y', seg), x, 0, z);
}
const birne = (S, x, y, z, farbe, art, wert, q = 0.05) => S.put(licht(farbe, art, wert), new THREE.SphereGeometry(q, 6, 4), x, y, z);
// Birnen rund um ein Rechteck, jede dritte leuchtet, das Licht wandert. art 'fest': alle leuchten
function birnenrahmen(S, x, y, z, b, h, farbe, { art = 'lauf', schritt = 0.27, q = 0.05 } = {}) {
  const nx = Math.round(b / schritt), ny = Math.round(h / schritt), orte = [];
  for (let i = 0; i < nx; i++) orte.push([-b / 2 + i * b / nx, h / 2]); for (let i = 0; i < ny; i++) orte.push([b / 2, h / 2 - i * h / ny]); for (let i = 0; i < nx; i++) orte.push([b / 2 - i * b / nx, -h / 2]); for (let i = 0; i < ny; i++) orte.push([-b / 2, -h / 2 + i * h / ny]);
  orte.forEach(([dx, dy], i) => birne(S, x + dx, y + dy, z, farbe, art, art === 'lauf' ? i % 3 : 0, q));
}
const birnenreihe = (S, x0, y0, x1, y1, z, farbe, schritt = 0.27, q = 0.05) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / schritt)); for (let i = 0; i <= n; i++) birne(S, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, z, farbe, 'lauf', i % 3, q); };
// Leuchtröhre durch Punkte [x, y], je Abschnitt ein Stück, damit das Licht darin laufen kann
function roehre(S, farbe, punkte, z = 0.1, { q = 0.028, laeuft = false, zu = false, n = 40 } = {}) {
  const P = punkte.map(([x, y]) => [x, y, z]);
  if (!laeuft) { S.put(licht(farbe), rohr(P, q, n, 5, zu)); return; }
  const l = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), zu, 'centripetal').getSpacedPoints(n).map((p) => p.toArray());
  for (let i = 0; i < n; i++) S.put(licht(farbe, 'balken', i / n * laeuft), rohr([l[i], l[i + 1]], q, 1, 5));
}
const rechteck = (x, y, b, h) => [[x - b / 2, y - h / 2], [x + b / 2, y - h / 2], [x + b / 2, y + h / 2], [x - b / 2, y + h / 2]];
const eckig = (S, farbe, P, z, q = 0.028) => P.forEach(([x0, y0], i) => { const [x1, y1] = P[(i + 1) % P.length], l = Math.hypot(x1 - x0, y1 - y0); S.put(licht(farbe), new THREE.CylinderGeometry(q, q, l + q, 6), (x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2); });
function krone(S, x, y, z, q) {
  S.put(GOLD, new THREE.CylinderGeometry(q * 0.86, q * 0.8, q * 0.34, 24, 1, true), x, y + q * 0.17, z);
  S.put(matt(0x8a0f24, 0.8), new THREE.SphereGeometry(q * 0.74, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), x, y + q * 0.16, z);
  for (const h of [0.02, 0.32]) S.put(GOLD, new THREE.TorusGeometry(q * 0.85, q * 0.055, 6, 28).rotateX(Math.PI / 2), x, y + h * q, z);
  for (let k = 0; k < 8; k++) { const w = (k / 8) * Math.PI * 2, [dx, dz] = [Math.sin(w) * q * 0.88, Math.cos(w) * q * 0.88]; S.put(GOLD, new THREE.ConeGeometry(q * 0.2, q * 0.72, 4).scale(1, 1, 0.35).rotateY(w), x + dx, y + q * 0.68, z + dz); S.put(k % 2 ? licht(0xff4a5e) : licht(0xfff2c0), new THREE.SphereGeometry(q * 0.085, 8, 6), x + dx * 1.02, y + q * 1.08, z + dz * 1.02); }
}
// Fenster im Smaragdschliff: ein leuchtender Edelstein, jede Seite hat ihren eigenen Ton
const TOENE = [0xf2fcff, 0xc4efff, 0x8fdcff, 0x5abcf6, 0x3390e4, 0x1d68c0];
function smaragd(S, x, y, z, b, h) {
  const ecke = Math.min(b, h) * 0.24, ring = (k, vor) => { const [w, t, e] = [b / 2 * k, h / 2 - b / 2 * (1 - k), ecke * k]; return [[-w + e, -t], [w - e, -t], [w, -t + e], [w, t - e], [w - e, t], [-w + e, t], [-w, t - e], [-w, -t + e]].map(([dx, dy]) => [dx, dy, vor]); };
  const ringe = [ring(1, 0.03), ring(0.78, 0.1), ring(0.52, 0.15)];
  for (const [k, toene] of [[0, [5, 4, 4, 2, 1, 0, 2, 3]], [1, [4, 3, 3, 1, 0, 0, 1, 2]]]) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; S.put(licht(TOENE[toene[i]]), vielflach([[ringe[k][i], ringe[k][j], ringe[k + 1][j], ringe[k + 1][i]]], [0, 0, -5]), x, y, z); }
  const [m, o, u] = [ringe[2], [0, h * 0.13, 0.15], [0, -h * 0.13, 0.15]]; // Tafel in der Mitte, vierfach geteilt
  for (const [t, f] of [[1, [m[4], m[5], o]], [2, [m[5], m[6], m[7], u, o]], [0, [m[2], m[3], m[4], o, u]], [3, [m[0], m[1], u]], [2, [m[1], m[2], u]], [1, [m[7], m[0], u]]]) S.put(licht(TOENE[t]), vielflach([f], [0, 0, -5]), x, y, z);
  const aussen = ring(1.1, 0.02); // Fassung
  for (let i = 0; i < 8; i++) { const [p, q] = [aussen[i], aussen[(i + 1) % 8]]; S.put({ farbe: 0xe6f1ff, metall: 0.3, rau: 0.22 }, new THREE.CylinderGeometry(0.045, 0.045, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.04, 6), x + (p[0] + q[0]) / 2, y + (p[1] + q[1]) / 2, z + 0.05, 0, 0, Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.PI / 2); }
}
// Kristall mit sechs Seiten und schräger Spitze, h hoch. Jede Seite hat ihren eigenen Ton, unten tiefblau, oben fast weiss. So leuchtet er wie der Diamant auch bei Nacht. Eine Seite spiegelt.
const SPIEGEL = { farbe: 0x5fb4ff, metall: 0.3, rau: 0.06 }, kristallton = new THREE.Color(), TIEFBLAU = new THREE.Color(0x0f4796), EISBLAU = new THREE.Color(0xa6dfff), WEISS = new THREE.Color(0xf4fcff);
function kristall(S, x, y, z, h, q, dreh = 0, rx = 0, rz = 0) {
  const spitz = Math.min(h * 0.36, q * 3.2), hoehen = [0, 0.3, 0.68, 1].map((k) => k * (h - spitz)), ecke = (i, stufe) => { const w = dreh + (i / 6) * Math.PI * 2, d = q * (1.1 - 0.12 * stufe / 3); return [Math.sin(w) * d, hoehen[stufe], Math.cos(w) * d]; }, oben = [Math.sin(dreh) * q * 0.3, h, Math.cos(dreh) * q * 0.3];
  for (let i = 0; i < 6; i++) {
    const w = dreh + ((i + 0.5) / 6) * Math.PI * 2, vor = Math.cos(w);
    if (vor < -0.2) continue; // hinten sieht es niemand
    const seite = 0.5 - 0.34 * Math.sin(w) + ((i * 5) % 3) * 0.07; // Licht von links
    for (let s = 0; s < 3; s++) S.put(i === 2 || i === 5 ? (s === 1 ? SPIEGEL : licht(kristallton.lerpColors(TIEFBLAU, EISBLAU, 0.15 + 0.35 * s).getHex())) : licht(kristallton.lerpColors(TIEFBLAU, EISBLAU, Math.min(1, seite * (0.5 + 0.5 * s))).getHex()), vielflach([[ecke(i, s), ecke(i + 1, s), ecke(i + 1, s + 1), ecke(i, s + 1)]], [0, h / 2, 0]), x, y, z, rx, 0, rz);
    S.put(licht(kristallton.lerpColors(EISBLAU, WEISS, Math.min(1, seite * 1.3)).getHex()), vielflach([[ecke(i, 3), ecke(i + 1, 3), oben]], [0, h / 2, 0]), x, y, z, rx, 0, rz);
  }
}

// ---- Die sechs Ausführungen ----
// himmel und sonne: Licht für alles, was davorsteht. tuerlicht: [Farbe, Stärke] der echten Lampe vor der Tür. grund: so hell sind Mauer und Gehweg ohne Lampen. schild: [y, z, Drehung]. funke: Farbe der Funken beim Vergrössern
const BAUPLAN = [
  function broeckelputz(R) {
    const { S, V, B, H, tor, halb, felder, oben, frei, r, lampen, schein } = R, BETON = matt(0x857d6e, 0.95), ROST = matt(0x7a4526, 0.8, 0.3), BRETT = matt(0x8a6844, 0.9), RAHMEN = matt(0x3d352c, 0.85), FINSTER = matt(0x11161c, 0.2, 0.3), BLECH = matt(0x7d8480, 0.5, 0.45);
    for (let x = -B / 2; x < B / 2 - 0.3; x += 0.86) { const q = r(); if (q > 0.13) S.put(BETON, quader(q < 0.3 ? 0.58 : 0.84, 0.26, 0.34), x + 0.43, H - 0.04, 0.12, 0, 0, q < 0.42 ? -0.05 : 0); } // Gesims mit Lücken
    S.put(BLECH, rohr([[-B / 2 + 0.3, H - 0.26, 0.34], [-B / 4, H - 0.32, 0.34], [0, H - 0.28, 0.34], [B / 4, H - 0.46, 0.34], [B / 2 - 0.3, H - 0.3, 0.34]], 0.075, 40, 7)); // Dachrinne, sie hängt durch
    S.put(ROST, new THREE.CylinderGeometry(0.065, 0.065, H - 0.4, 8), -B / 2 + 0.45, H / 2 - 0.1, 0.14);
    S.put(ROST, new THREE.CylinderGeometry(0.065, 0.065, H - 2.6, 8), B / 2 - 0.45, H / 2 + 1.1, 0.14); S.put(ROST, new THREE.CylinderGeometry(0.065, 0.065, 1.7, 8), B / 2 - 0.75, 1.05, 0.3, 0.12, 0, 0.32); // rechts abgebrochen
    const vernageln = (x, y, b, h) => { for (const [dy, w] of [[0.32, 0.1], [-0.02, -0.14], [-0.36, 0.05]]) S.put(matt(r() < 0.5 ? 0x8a6844 : 0x6d5236, 0.9), quader(b + 0.3, 0.19, 0.045), x + (r() - 0.5) * 0.1, y + dy * h, 0.12, 0, 0, w); };
    oben.forEach((x, i) => {
      const y = H - 1.15, art = i % 5; // 0 und 3 vernagelt, 1 gesprungene Scheibe, 2 Licht brennt, 4 ein Laden hängt schief
      S.put(RAHMEN, quader(1.24, 1.3, 0.09), x, y, 0.03); S.put(art === 2 ? licht(0xf2b45a) : FINSTER, new THREE.BoxGeometry(1.06, 1.12, 0.1), x, y, 0.04);
      for (const [b, h] of [[0.05, 1.12], [1.06, 0.05]]) S.put(RAHMEN, new THREE.BoxGeometry(b, h, 0.13), x, y, 0.04);
      S.put(BETON, quader(1.5, 0.1, 0.24), x, y - 0.7, 0.1);
      if (art === 0 || art === 3) vernageln(x, y, 1.2, 1.1);
      if (art === 1) for (let k = 0; k < 7; k++) { const w = k * 0.9 + 0.3, l = 0.16 + (k % 3) * 0.07; S.put(matt(0xb9c8cc, 0.3), new THREE.BoxGeometry(0.012, l, 0.004), x + 0.26 + Math.sin(w) * l / 2, y + 0.26 + Math.cos(w) * l / 2, 0.095, 0, 0, -w); }
      if (art === 2) { schein.push([x, y, 0.3, 0xffb050, 0.3, 2.4]); lampen.push([x, y, 0.4, 1.8, 0.4, 0xffb050]); }
      if (art === 4) for (const [s, w] of [[-1, 0], [1, -0.32]]) { S.put(matt(0x3f5a4c, 0.8), quader(0.5, 1.24, 0.05), x + s * 0.92 + (w ? 0.1 : 0), y - (w ? 0.12 : 0), 0.06, 0, 0, w); }
    });
    felder.forEach((x, i) => {
      if (!frei(x, 0.9) || i === 0) return; // im ersten Feld links hängen Zettel
      if (i % 3 === 1) { // Rolltor
        for (let k = 0; k < 15; k++) S.put(matt(k % 4 === 2 ? 0x6f6250 : 0x7d7a6c, 0.6, 0.35), quader(1.9, 0.15, 0.06, 0.03), x, 0.1 + k * 0.158, 0.05);
        S.put(ROST, quader(2.14, 0.3, 0.26), x, 2.58, 0.12); for (const s of [-1, 1]) S.put(ROST, quader(0.12, 2.5, 0.14), x + s * 1.01, 1.25, 0.06);
      } else { S.put(RAHMEN, quader(1.5, 1.3, 0.09), x, 1.85, 0.03); S.put(FINSTER, new THREE.BoxGeometry(1.32, 1.12, 0.1), x, 1.85, 0.04); vernageln(x, 1.85, 1.4, 1.2); S.put(BETON, quader(1.76, 0.12, 0.26), x, 1.14, 0.1); }
    });
    // Vordach aus Wellblech auf zwei Streben
    const b = tor.breite + 1, wellen = new THREE.PlaneGeometry(b, 1.55, 60, 1).rotateX(-Math.PI / 2), p = wellen.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, 0.035 * Math.sin(p.getX(i) * 19));
    wellen.computeVertexNormals();
    S.put(matt(0x8d6a50, 0.6, 0.35), wellen, 0, tor.hoch + 0.44, 0.76, 0.13, 0, 0.02); S.put(matt(0x9a9f98, 0.5, 0.45), new THREE.PlaneGeometry(0.9, 1.3, 1, 1).rotateX(-Math.PI / 2), -0.8, tor.hoch + 0.495, 0.76, 0.13, 0.05, 0.02); // geflickt
    S.put(ROST, quader(b, 0.07, 0.05), 0, tor.hoch + 0.33, 1.52, 0, 0, 0.02);
    for (const s of [-1, 1]) S.put(BRETT, quader(0.09, 0.09, 1.75), s * (b / 2 - 0.14), tor.hoch + 0.02, 0.76, -0.46);
    // Glühbirne über dem Schild, sie flackert
    S.put(STOFF.schwarz, rohr([[1.1, 5.02, 0], [1.1, 5.2, 0.3], [1.1, 5.12, 0.66], [1.1, 4.92, 0.74]], 0.022, 14, 6)); S.put(STOFF.schwarz, new THREE.CylinderGeometry(0.05, 0.06, 0.12, 8), 1.1, 4.88, 0.74);
    S.put(licht(0xffe6b0, 'flackern'), new THREE.SphereGeometry(0.1, 10, 8), 1.1, 4.76, 0.74);
    schein.push([1.1, 4.76, 0.8, 0xffc070, 0.95, 2.6]); lampen.push([1.1, 4.5, 0.6, 3.6, 1.0, 0xffc27c], [0, 2.4, 1.2, 4.6, 0.55, 0xffc27c]);
    for (const x of [-1.5, 1.5]) { S.put(ROST, new THREE.CylinderGeometry(0.012, 0.012, 0.6, 5), x, 4.72 - x * 0.05, 0.1); S.put(ROST, new THREE.SphereGeometry(0.04, 7, 5), x, 5.02 - x * 0.05, 0.08); }
    // Gerümpel an der Mauer
    const haufen = (x, s) => {
      V.put(BLECH, drehteil([[0.001, 0], [0.25, 0], [0.3, 0.74], [0.33, 0.75], [0.33, 0.79], [0.28, 0.79]], 'y', 14), x, 0, 0.5); V.put(BLECH, drehteil([[0.33, 0], [0.3, 0.05], [0.06, 0.1], [0.001, 0.1]], 'y', 14), x + 0.06, 0.8, 0.5, 0.1, 0, -0.16);
      for (const [dx, z, q] of [[0.62, 0.42, 0.3], [1.04, 0.36, 0.25], [0.84, 0.72, 0.21]]) { V.put(matt(0x1c1e22, 0.35, 0.1), new THREE.SphereGeometry(q, 9, 7).scale(1.12, 0.86, 1), x + s * dx, q * 0.78, z); V.put(matt(0x1c1e22, 0.35), new THREE.ConeGeometry(q * 0.3, q * 0.6, 6), x + s * dx, q * 1.72, z); }
      for (const [dx, y, z, w, q] of [[-0.72, 0.21, 0.46, 0.2, 0.42], [-1.2, 0.18, 0.42, -0.3, 0.36], [-0.86, 0.57, 0.44, 0.55, 0.3]]) V.put(matt(0xa77f4e, 0.95), quader(q * 1.3, q, q), x + s * dx, y, z, 0, w, 0);
    };
    haufen(felder[2] ?? felder[1], 1); if (frei(felder.at(-2), 1.6)) haufen(felder.at(-2), -1);
    for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * B; if (Math.abs(x) > halb + 0.4 && frei(x, 0)) V.put(matt(r() < 0.5 ? 0x5f7a3a : 0x86a04c, 0.9), new THREE.ConeGeometry(0.035, 0.16 + r() * 0.2, 4), x, 0.1, 0.06 + r() * 0.08, (r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.7); } // Unkraut
    return { himmel: [0xdfe4ee, 0x3a322c, 1.4], sonne: [0xd9dcec, 1.35], hintergrund: 0x10151f, funke: 0xffc070, tuerlicht: [0xffb468, 0.6], mauer: { grund: 0.5, rau: 0.95 }, weg: { grund: 0.55, rau: 0.95 }, schild: [4.12, 0.12, -0.05], laterne: 'rost', nachbar: 0.35 };
  },
  function ziegelhaus(R) {
    const { S, V, B, H, tor, halb, achsen, felder, oben, frei, lampen, schein } = R, SAND = matt(0xdccba6, 0.85), GRUEN = matt(0x2a5a42, 0.55), WEISS = matt(0xf6f1e4, 0.6);
    S.put(SAND, quader(B + 0.3, 0.2, 0.5), 0, H + 0.02, 0.18); S.put(SAND, quader(B + 0.1, 0.14, 0.32), 0, H - 0.15, 0.1); S.put(SAND, quader(B, 0.13, 0.2), 0, H - 2.12, 0.05);
    for (let x = -B / 2 + 0.2; x < B / 2; x += 0.44) S.put(SAND, quader(0.2, 0.15, 0.22), x, H - 0.29, 0.1);
    R.sockel(SAND, 0.55, 0.14);
    for (const s of [-1, 1]) for (let k = 0; k < 14; k++) S.put(SAND, quader(k % 2 ? 0.34 : 0.52, 0.4, 0.12), s * (B / 2 - (k % 2 ? 0.17 : 0.26)), 0.78 + k * 0.41, 0.03); // Ecksteine
    oben.forEach((x, i) => {
      const y = R.fensterY, an = i % 4 !== 2;
      S.put(WEISS, quader(1.24, 1.42, 0.1), x, y, 0.03); S.put(an ? licht(i % 3 ? 0xffd488 : 0xffe4b0) : matt(0x2a3640, 0.15, 0.4), new THREE.BoxGeometry(1.04, 1.22, 0.1), x, y, 0.045);
      for (const [b, h, dy] of [[0.05, 1.22, 0], [1.04, 0.05, 0.16]]) S.put(WEISS, new THREE.BoxGeometry(b, h, 0.13), x, y + dy, 0.045);
      for (const s of [-1, 1]) { S.put(GRUEN, quader(0.4, 1.4, 0.07), x + s * 0.85, y, 0.05); for (let k = 0; k < 6; k++) S.put(matt(0x1e4532, 0.6), new THREE.BoxGeometry(0.3, 0.04, 0.02), x + s * 0.85, y - 0.5 + k * 0.2, 0.09); }
      S.put(SAND, quader(1.5, 0.09, 0.28), x, y - 0.76, 0.1); S.put(matt(0x7a4a2a, 0.8), quader(1.2, 0.18, 0.2), x, y - 0.63, 0.16);
      for (let k = 0; k < 8; k++) { S.put(matt(k % 2 ? 0x3f8a46 : 0x5aa355, 0.8), new THREE.SphereGeometry(0.1, 6, 5), x - 0.5 + k * 0.143, y - 0.52, 0.18); S.put(matt([0xe8344a, 0xf4f0e6, 0xf07aa0][(k + i) % 3], 0.6), new THREE.SphereGeometry(0.066, 6, 5), x - 0.46 + k * 0.133, y - 0.42 + (k % 2) * 0.05, 0.23); }
      if (an) lampen.push([x, y, 0.4, 1.7, 0.3, 0xffc878]);
    });
    felder.forEach((x) => { // Schaufenster mit Vorhang und kleiner Markise
      if (!frei(x, 1.05)) return;
      S.put(WEISS, bogenrahmen(1.6, 2.05, 0.1, 0.12), x, 0.72, 0); S.put(licht(0xffd894), new THREE.ShapeGeometry(bogenform(1.6, 2.05), 10), x, 0.72, 0.02);
      for (const s of [-1, 1]) S.put(matt(0xa8202e, 0.85), vorhang(0.5, 1.7, s), x + s * 0.54, 1.62, -0.02);
      S.put(WEISS, new THREE.BoxGeometry(0.05, 2.0, 0.06), x, 1.72, 0.05); S.put(SAND, quader(1.95, 0.12, 0.3), x, 0.66, 0.12);
      markise(S, x, 3.12, 1.9, 0.62, 0.36, 0.24);
      lampen.push([x, 1.7, 0.6, 2.6, 0.55, 0xffc878]); schein.push([x, 1.7, 0.4, 0xffc070, 0.22, 3]);
    });
    for (const x of [...achsen.filter((a) => Math.abs(a) > halb + 1 && Math.abs(a) < B / 2 - 0.8 && frei(a, 0.3)), -halb - 0.45, halb + 0.45]) { // Laternen an der Wand
      S.put(SCHWARZ, quader(0.1, 0.4, 0.06), x, 2.35, 0.03); S.put(SCHWARZ, rohr([[x, 2.5, 0.04], [x, 2.62, 0.16], [x, 2.55, 0.26]], 0.02, 8, 5)); S.put(licht(0xffe2a4), new THREE.CylinderGeometry(0.11, 0.075, 0.26, 6), x, 2.34, 0.26); S.put(SCHWARZ, new THREE.ConeGeometry(0.16, 0.14, 6), x, 2.54, 0.26);
      schein.push([x, 2.34, 0.34, 0xffc878, 0.6, 1.5]); lampen.push([x, 2.2, 0.4, 2.2, 0.6, 0xffc070]);
    }
    markise(S, 0, tor.hoch + 0.86, tor.breite + 1.1, 1.7, 0.5, 0.3);
    // Schild mit Lampen: Birnen am Rand, drei Strahler darüber
    S.put(SCHWARZ, quader(5.84, 1.29, 0.16), 0, 4.32, 0.09); S.put(GOLD, quader(5.92, 1.37, 0.08), 0, 4.32, 0.05);
    birnenrahmen(S, 0, 4.32, 0.2, 5.72, 1.17, 0xffe2a0, { art: 'fest', schritt: 0.3, q: 0.042 });
    for (const x of [-1.9, 0, 1.9]) { S.put(SCHWARZ, rohr([[x, 5.12, 0.02], [x, 5.36, 0.3], [x, 5.3, 0.62], [x, 5.16, 0.7]], 0.022, 12, 6)); S.put(GRUEN, new THREE.CylinderGeometry(0.05, 0.19, 0.2, 14, 1, true), x, 5.1, 0.72, 0.5); S.put(licht(0xfff0c8), new THREE.SphereGeometry(0.075, 8, 6), x, 5.03, 0.7); schein.push([x, 5.0, 0.75, 0xffd08a, 0.55, 1.5]); lampen.push([x, 4.7, 0.5, 2.3, 0.7, 0xffcf8c]); }
    for (const x of [felder[1] ?? felder[0], felder.at(-1)]) if (frei(x, 1.6)) for (const d of [-1.15, 1.15]) { // Blumenkübel
      V.put(matt(0xb5623c, 0.8), drehteil([[0.001, 0], [0.2, 0], [0.28, 0.4], [0.31, 0.41], [0.31, 0.48], [0.25, 0.48]], 'y', 14), x + d, 0, 0.42);
      for (let k = 0; k < 16; k++) { const w = k * 2.4, q = 0.05 + (k % 4) * 0.06; V.put(k % 2 ? matt(0x3f8a46, 0.8) : matt([0xe8344a, 0xf2c14a, 0xf4f0e6][k % 3], 0.6), new THREE.SphereGeometry(k % 2 ? 0.1 : 0.07, 6, 5), x + d + Math.cos(w) * q, 0.56 + (k % 3) * 0.08, 0.42 + Math.sin(w) * q); }
    }
    return { himmel: [0xfff1d8, 0x4a2a22, 1.6], sonne: [0xffe2b4, 1.75], hintergrund: 0x141d33, funke: 0xffd890, tuerlicht: [0xffa85a, 0.85], mauer: { grund: 0.6, rau: 0.9 }, weg: { grund: 0.66, rau: 0.92 }, schild: [4.32, 0.18, 0], laterne: 'klassisch', nachbar: 0.4 };
  },
  function lichterfassade(R) {
    const { S, B, H, tor, mitte, achsen, felder, oben, frei, lampen, schein, feld, spiele } = R, ROT = matt(0x7a1428, 0.45), DUNKELROT = matt(0x3a0a16, 0.5), GELB = 0xffcf6a;
    S.put(GOLD, quader(B + 0.3, 0.16, 0.5), 0, H, 0.18); S.put(ROT, quader(B + 0.1, 0.4, 0.34), 0, H - 0.28, 0.12); S.put(GOLD, quader(B, 0.07, 0.4), 0, H - 0.5, 0.14);
    birnenreihe(S, -B / 2 + 0.1, H - 0.28, B / 2 - 0.1, H - 0.28, 0.32, GELB, 0.3); birnenreihe(S, -B / 2, H + 0.12, B / 2, H + 0.12, 0.36, 0xffe9b0, 0.42, 0.055);
    S.put(GOLD, quader(B, 0.09, 0.18), 0, H - 2.22, 0.06);
    R.sockel(matt(0x1d1014, 0.35, 0.2), 0.5, 0.16);
    for (const [i, x] of achsen.entries()) { // Pfeiler mit Lichterketten, das Licht steigt auf
      const unten = frei(x, 0.35) ? 0.5 : 4.9, h = H - 0.5 - unten;
      S.put(ROT, quader(0.52, h, 0.2), x, unten + h / 2, 0.08); for (const s of [-1, 1]) S.put(GOLD, quader(0.05, h, 0.26), x + s * 0.26, unten + h / 2, 0.08);
      birnenreihe(S, x, H - 0.7, x, unten + 0.12, 0.2, i % 2 ? 0xffe9b0 : GELB, 0.24, 0.052);
      lampen.push([x, unten + 0.8, 0.5, 2.2, 0.55, 0xffb050], [x, H - 1.4, 0.5, 2.2, 0.5, 0xffb050]);
      schein.push([x, unten + 1.2, 0.3, 0xffa840, 0.22, 3], [x, H - 1.6, 0.3, 0xffa840, 0.22, 3]);
    }
    oben.forEach((x, i) => { // hohe Fenster, oben rund
      const b = Math.min(1.2, feld - 1.25);
      S.put(GOLD, bogenrahmen(b, 1.4, 0.07, 0.12), x, H - 2.05, 0); S.put(licht(i % 4 === 2 ? 0x7a3a1e : 0xffc870), new THREE.ShapeGeometry(bogenform(b, 1.4), 10), x, H - 2.05, 0.025);
      for (const d of [-b / 6, b / 6]) S.put(GOLD, new THREE.BoxGeometry(0.03, 1.32, 0.05), x + d, H - 1.4, 0.03); S.put(GOLD, new THREE.BoxGeometry(b, 0.03, 0.05), x, H - 1.55, 0.03);
    });
    // Stufengiebel über der Mitte
    for (const [k, w] of [1, 0.72, 0.42].entries()) { S.put(ROT, quader(2 * mitte * w, 0.36, 0.42), 0, H + 0.24 + k * 0.36, 0.06); S.put(GOLD, quader(2 * mitte * w + 0.1, 0.06, 0.5), 0, H + 0.43 + k * 0.36, 0.08); birnenreihe(S, -mitte * w + 0.12, H + 0.25 + k * 0.36, mitte * w - 0.12, H + 0.25 + k * 0.36, 0.3, GELB, 0.3); }
    // Schaukästen mit Plakaten für die neuesten Spiele und die Bar
    const ids = [...spiele.slice(-3), 'bar'], plakate = new THREE.MeshBasicMaterial({ map: plakatbild(ids), toneMapped: false });
    felder.forEach((x, i) => {
      if (!frei(x, 0.75)) return;
      const geo = new THREE.PlaneGeometry(1.12, 1.68), uv = geo.attributes.uv;
      for (let k = 0; k < 4; k++) uv.setX(k, (uv.getX(k) + i % ids.length) / ids.length);
      S.put({ bild: plakate }, geo, x, 1.78, 0.13); S.put(DUNKELROT, quader(1.44, 2.0, 0.12), x, 1.78, 0.05); birnenrahmen(S, x, 1.78, 0.14, 1.28, 1.84, 0xffe2a0, { schritt: 0.23, q: 0.04 });
      lampen.push([x, 1.5, 0.7, 2.2, 0.5, 0xffc070]); schein.push([x, 1.8, 0.35, 0xffb050, 0.2, 3]);
    });
    // Leuchtendes Vordach, unten Birnen, vorne Schrift
    const b = tor.breite + 1.1, t = 1.72, y = tor.hoch + 0.42;
    S.put(ROT, quader(b, 0.52, t - 0.05), 0, y, t / 2); for (const d of [-0.28, 0.28]) S.put(GOLD, quader(b + 0.1, 0.06, t + 0.08), 0, y + d, t / 2);
    const schrift = new THREE.MeshBasicMaterial({ map: vordachbild(b - 0.2, 0.44), toneMapped: false });
    S.put({ bild: schrift }, new THREE.PlaneGeometry(b - 0.2, 0.44), 0, y, t + 0.012);
    for (const s of [-1, 1]) { S.put(licht(0xffeec4), new THREE.PlaneGeometry(t - 0.2, 0.44).rotateY(s * Math.PI / 2), s * (b / 2 + 0.005), y, t / 2); saeule(S, matt(0xf3e8cf, 0.5), GOLD, s * (tor.breite / 2 + 0.24), t - 0.3, tor.hoch + 0.15, 0.12, 12); }
    birnenreihe(S, -b / 2 + 0.05, y + 0.31, b / 2 - 0.05, y + 0.31, t + 0.02, GELB, 0.24); birnenreihe(S, -b / 2 + 0.05, y - 0.31, b / 2 - 0.05, y - 0.31, t + 0.02, GELB, 0.24);
    lampen.push([0, 2.8, 1.2, 5.4, 0.9, 0xffc878], [-mitte * 0.7, 4.4, 0.8, 3, 0.7, 0xffb868], [mitte * 0.7, 4.4, 0.8, 3, 0.7, 0xffb868], [0, H, 0.6, 3.4, 0.7, 0xffb868]);
    for (const x of [-2.4, 0, 2.4]) schein.push([x, y, t + 0.3, 0xffd08a, 0.3, 3.4]);
    S.put(DUNKELROT, quader(6.9, 1.55, 0.3), 0, 4.56, 0.16); S.put(GOLD, quader(7.0, 1.65, 0.12), 0, 4.56, 0.1);
    birnenrahmen(S, 0, 4.56, 0.34, 6.74, 1.39, 0xffe9b0, { schritt: 0.22, q: 0.05 });
    schein.push([-3.3, 4.56, 0.6, 0xffb050, 0.35, 3.6], [3.3, 4.56, 0.6, 0xffb050, 0.35, 3.6]);
    R.eigenstoffe.push(plakate, schrift);
    return { himmel: [0xffeed2, 0x4a1c22, 1.6], sonne: [0xffdca8, 1.7], hintergrund: 0x17142c, funke: 0xffb43a, tuerlicht: [0xffb458, 1], mauer: { grund: 0.62, rau: 0.55 }, weg: { grund: 0.6, rau: 0.7 }, schild: [4.56, 0.32, 0], laterne: 'kugeln', nachbar: 0.45 };
  },
  function neonfassade(R) {
    const { S, B, H, tor, achsen, felder, oben, frei, lampen, schein, feld, bogen: [bx, by, bh] } = R, PLATTE = matt(0x12121c, 0.3, 0.4), [PINK, BLAU, LILA, GELB] = NEON;
    S.put(PLATTE, quader(B + 0.2, 0.34, 0.4), 0, H - 0.1, 0.14); R.sockel(PLATTE, 0.42, 0.18);
    const quer = (farbe, y, z, x0, x1, stueck = 0.42) => { const n = Math.round((x1 - x0) / stueck), l = (x1 - x0) / n; for (let i = 0; i < n; i++) S.put(licht(farbe, 'balken', i / n * (x1 - x0) / 9), new THREE.BoxGeometry(l, 0.05, 0.05), x0 + (i + 0.5) * l, y, z); }; // Licht läuft an der Kante entlang
    quer(PINK, H + 0.09, 0.32, -B / 2, B / 2); quer(BLAU, H - 0.28, 0.34, -B / 2, B / 2);
    for (const [x0, x1] of R.stuecke(0.3)) quer(BLAU, 0.46, 0.2, x0, x1);
    achsen.forEach((x, i) => { // Pfeiler: zwei Röhren
      if (Math.abs(x) < bx + 0.3) return;
      const unten = frei(x, 0.3) ? 0.6 : 4.9, h = H - 0.4 - unten, f = i % 2 ? PINK : LILA;
      S.put(PLATTE, quader(0.42, h, 0.14), x, unten + h / 2, 0.06);
      for (const s of [-1, 1]) for (let k = 0; k < Math.round(h / 0.3); k++) S.put(licht(f, 'balken', k * 0.045 + i * 0.2), new THREE.BoxGeometry(0.045, 0.3, 0.04), x + s * 0.12, unten + 0.15 + k * 0.3, 0.14);
      schein.push([x, unten + h * 0.3, 0.3, f, 0.35, 3], [x, unten + h * 0.75, 0.3, f, 0.35, 3]); lampen.push([x, 0.8, 0.8, 2.8, 0.7, f]);
    });
    oben.forEach((x, i) => { // dunkle Fenster in Leuchtrahmen
      if (Math.abs(x) < bx) return;
      const b = Math.min(1.4, feld - 1), y = H - 1.2, f = NEON[i % 3];
      S.put(matt(0x0a0c16, 0.08, 0.5), quader(b, 1.2, 0.08), x, y, 0.03); S.put(licht(0x2a2f66), new THREE.BoxGeometry(b * 0.8, 0.03, 0.02), x, y - 0.2, 0.08); eckig(S, f, rechteck(x, y, b + 0.14, 1.34), 0.12); schein.push([x, y, 0.3, f, 0.22, 3.4]);
    });
    // Tor aus Licht: drei Bogen über dem Portal, das Licht läuft hinauf und auf der anderen Seite hinunter
    [PINK, LILA, BLAU].forEach((f, k) => {
      const d = k * 0.22, P = Array.from({ length: 25 }, (_, i) => { const w = Math.PI - (i / 24) * Math.PI; return [Math.cos(w) * (bx - d), by + Math.sin(w) * (bh - d)]; });
      roehre(S, f, [[-bx + d, 0.12], [-bx + d, by * 0.5], ...P, [bx - d, by * 0.5], [bx - d, 0.12]], 0.14 + k * 0.03, { q: 0.036, laeuft: 2, n: 90 });
      for (const i of [2, 6, 12, 18, 22]) schein.push([...P[i], 0.4, f, 0.3, 3.2]);
    });
    lampen.push([-bx, 1, 1, 3.6, 0.9, PINK], [bx, 1, 1, 3.6, 0.9, PINK], [0, 1.4, 2.4, 5, 0.6, BLAU]);
    // Leuchtzeichen in den Feldern: Palme, Cocktail, Würfel, Kartenfarben
    const FIGUREN = [
      (x) => { roehre(S, GELB, [[x - 0.1, 0.8], [x - 0.02, 1.6], [x + 0.12, 2.5]]); for (const w of [-2.9, -2.2, -1.2, -0.3, 0.3]) roehre(S, 0x3dff9a, [[x + 0.12, 2.5], [x + 0.12 + Math.cos(w) * -0.55, 2.62 - Math.sin(w) * 0.42], [x + 0.12 + Math.cos(w) * -0.95, 2.34 - Math.sin(w) * 0.35]], 0.12, { n: 12 }); roehre(S, PINK, Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [x + 0.62 + Math.cos(a) * 0.42, 0.98 + Math.sin(a) * 0.42]; }), 0.1, { n: 20 }); },
      (x) => { eckig(S, BLAU, [[x - 0.62, 2.7], [x + 0.62, 2.7], [x, 1.85]], 0.12); eckig(S, PINK, [[x, 1.85], [x, 1.02]], 0.12); eckig(S, PINK, [[x - 0.36, 0.98], [x + 0.36, 0.98]], 0.12); eckig(S, GELB, [[x + 0.5, 3.15], [x + 0.08, 2.2]], 0.15); roehre(S, 0x3dff9a, Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [x + 0.06 + Math.cos(a) * 0.13, 2.38 + Math.sin(a) * 0.13]; }), 0.14, { zu: true, n: 16 }); },
      (x) => { for (const [dx, dy, w, f, augen] of [[-0.36, 1.45, 0.2, PINK, [[0, 0], [-0.22, -0.22], [0.22, 0.22], [-0.22, 0.22], [0.22, -0.22]]], [0.4, 2.3, -0.3, BLAU, [[0, 0], [-0.22, 0.22], [0.22, -0.22]]]]) { const dreh = ([a, b]) => [x + dx + a * Math.cos(w) - b * Math.sin(w), dy + a * Math.sin(w) + b * Math.cos(w)]; eckig(S, f, rechteck(0, 0, 0.84, 0.84).map(dreh), 0.12); for (const a of augen) { const [ex, ey] = dreh(a); S.put(licht(0xffffff), new THREE.SphereGeometry(0.06, 8, 6), ex, ey, 0.12); } } },
      (x) => { const herz = Array.from({ length: 22 }, (_, i) => { const t = (i / 22) * Math.PI * 2; return [x - 0.4 + 0.027 * 16 * Math.sin(t) ** 3, 2.3 + 0.027 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }); roehre(S, PINK, herz, 0.12, { zu: true, n: 44 }); eckig(S, BLAU, [[x + 0.45, 2.02], [x + 0.8, 1.48], [x + 0.45, 0.94], [x + 0.1, 1.48]], 0.12); },
    ];
    felder.forEach((x, i) => { if (!frei(x, 0.9)) return; FIGUREN[(i + (x > 0 ? 1 : 0)) % 4](x); for (const y of [1.4, 2.4]) schein.push([x, y, 0.4, NEON[i % 4], 0.3, 3.6]); lampen.push([x, 0.9, 0.9, 3, 0.8, NEON[i % 4]]); });
    // Vordach: schwarze Platte mit Leuchtkante
    const b = tor.breite + 0.9, t = 1.8, y = tor.hoch + 0.32;
    S.put(PLATTE, quader(b, 0.2, t), 0, y, t / 2); quer(PINK, y + 0.1, t + 0.02, -b / 2, b / 2, 0.3); quer(BLAU, y - 0.1, t + 0.02, -b / 2, b / 2, 0.3);
    for (const s of [-1, 1]) { S.put(licht(BLAU), new THREE.BoxGeometry(0.04, 0.05, t), s * b / 2, y - 0.1, t / 2); S.put(PLATTE, new THREE.CylinderGeometry(0.09, 0.09, y - 0.1, 14), s * (b / 2 - 0.26), (y - 0.1) / 2, t - 0.28); for (const h of [0.5, 1.2, 1.9, 2.6]) S.put(licht(h % 1 ? PINK : BLAU), new THREE.TorusGeometry(0.098, 0.018, 5, 16).rotateX(Math.PI / 2), s * (b / 2 - 0.26), h, t - 0.28); }
    for (const x of [-1.8, 1.8]) schein.push([x, 4.98, 0.3, PINK, 0.3, 5]);
    return { himmel: [0xcfccff, 0x4a1a52, 1.4], sonne: [0xffd6f0, 1.4], hintergrund: 0x0c0a20, funke: 0xff5ad0, tuerlicht: [0xff5ab0, 0.8], mauer: { grund: 0.4, rau: 0.35, leuchtet: 0.75 }, weg: { grund: 0.6, rau: 0.45, spiegel: 0.6 }, schild: [4.98, 0.3, 0], laterne: 'neon', nachbar: 0.35 };
  },
  function goldportal(R) {
    const { S, V, B, H, tor, halb, mitte, achsen, felder, oben, frei, lampen, schein, feld, bewegt } = R, MARMOR = matt(0xf0e4cc, 0.35), SAMT = matt(0x9c1228, 0.85), WARM = 0xffbe62;
    // Gebälk mit Zahnfries, darauf eine Balustrade
    S.put(MARMOR, quader(B + 0.1, 0.44, 0.72), 0, H - 0.72, 0.32); S.put(GOLD, quader(B + 0.16, 0.08, 0.8), 0, H - 0.46, 0.34); S.put(MARMOR, quader(B + 0.4, 0.2, 1.0), 0, H - 0.1, 0.4); S.put(GOLD, quader(B + 0.44, 0.06, 1.06), 0, H + 0.02, 0.42);
    for (let x = -B / 2 + 0.15; x < B / 2; x += 0.3) S.put(GOLD, new THREE.BoxGeometry(0.15, 0.15, 0.12), x, H - 0.31, 0.74);
    for (let x = -B / 2 + 0.2; x < B / 2; x += 0.36) if (Math.abs(x) > mitte + 0.55) S.put(MARMOR, drehteil([[0.05, 0], [0.09, 0.14], [0.045, 0.34], [0.07, 0.46]], 'y', 6), x, H + 0.05, 0.55);
    for (const s of [-1, 1]) S.put(GOLD, quader(B / 2 - mitte - 0.4, 0.09, 0.24), s * (B / 2 + mitte + 0.5) / 2, H + 0.55, 0.55);
    R.sockel(matt(0x8a6a44, 0.5), 0.42, 0.2);
    for (const x of achsen) {
      const gross = Math.abs(x) < mitte + 0.1, z = gross ? 0.5 : 0.4;
      if (frei(x, 0.5)) { saeule(S, MARMOR, GOLD, x, z, H - 0.94, gross ? 0.33 : 0.27, 20); lampen.push([x, 0.5, 0.9, 3.4, 0.95, WARM], [x, H - 1.6, 0.8, 2.2, 0.5, WARM]); schein.push([x, 0.7, 0.9, WARM, 0.4, 2.4]); }
      if (!gross) { S.put(GOLD, drehteil([[0.001, 0], [0.16, 0], [0.08, 0.08], [0.2, 0.3], [0.22, 0.4], [0.1, 0.46], [0.13, 0.52]], 'y', 14), x, H + 0.6, 0.55); S.put(licht(0xffd070), new THREE.SphereGeometry(0.11, 8, 7).scale(1, 1.7, 1), x, H + 1.22, 0.55); schein.push([x, H + 1.2, 0.6, 0xffa83a, 0.8, 1.7]); } // Feuerschalen
    }
    // Giebel über dem Portal mit einer Krone
    const g = mitte + 0.75, giebel = (b, h, t) => new THREE.ExtrudeGeometry(new THREE.Shape([[-b, 0], [b, 0], [0, h]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: t, bevelEnabled: false });
    S.put(GOLD, giebel(g, 1.62, 0.9), 0, H + 0.04, 0.02); S.put(matt(0x8a1226, 0.7), giebel(g - 0.62, 1.32, 0.03), 0, H + 0.14, 0.92); S.put(MARMOR, giebel(g - 0.22, 1.5, 0.02), 0, H + 0.09, 0.91);
    krone(S, 0, H + 0.3, 1.0, 0.46); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) S.put(GOLD, new THREE.SphereGeometry(0.13 - k * 0.016, 8, 6).scale(1.9, 0.75, 0.5), s * (0.85 + k * 0.42), H + 0.34 - k * 0.01, 0.98, 0, 0, s * (0.5 - k * 0.12));
    schein.push([0, H + 0.7, 1.3, 0xffd070, 0.5, 2.6]); lampen.push([0, 4.6, 1.2, 4.6, 0.7, WARM]);
    // Fenster mit rotem Samt: oben klein, unten gross
    const fenster = (x, y, b, h) => { S.put(GOLD, bogenrahmen(b, h, 0.09, 0.14), x, y, 0); S.put(licht(0xffd68a), new THREE.ShapeGeometry(bogenform(b, h), 12), x, y, 0.02); for (const s of [-1, 1]) S.put(SAMT, vorhang(b * 0.36, h * 0.86, s), x + s * b * 0.32, y + h * 0.43, -0.02); S.put(GOLD, new THREE.BoxGeometry(0.04, h - 0.05, 0.06), x, y + h / 2, 0.04); S.put(MARMOR, quader(b + 0.4, 0.1, 0.28), x, y - 0.05, 0.1); S.put(GOLD, new THREE.SphereGeometry(0.1, 10, 7).scale(1, 1.2, 0.5), x, y + h + 0.1, 0.12); };
    for (const x of oben) { const innen = Math.abs(x) < mitte; if (!innen || Math.abs(x) > 3.3) fenster(x, innen ? 4.05 : 4.72, 1.0, innen ? 1.9 : 1.5); }
    // Brunnen in der Wand, links und, wenn dort keine VIP-Tür ist, auch rechts
    const brunnen = [-1, 1].map((s) => s * (mitte + 1.5 * feld)).filter((x) => frei(x, 1.4)), wasser = new THREE.MeshBasicMaterial({ map: wasserbild(), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    R.eigenstoffe.push(wasser);
    bewegt.push((t) => { wasser.map.offset.y = (t * 1.4) % 1; });
    felder.forEach((x) => { if (frei(x, 0.95) && !brunnen.some((q) => Math.abs(q - x) < 0.5)) { fenster(x, 0.85, 1.25, 2.9); lampen.push([x, 1.8, 0.7, 2.4, 0.4, WARM]); } });
    for (const x of brunnen) {
      S.put(matt(0xc9a673, 0.4), new THREE.ShapeGeometry(bogenform(1.7, 3.2), 14), x, 0.6, 0.02); S.put(GOLD, bogenrahmen(1.7, 3.2, 0.12, 0.16), x, 0.6, 0);
      S.put(GOLD, new THREE.TorusGeometry(0.3, 0.13, 8, 16).scale(1, 1, 0.7), x, 2.65, 0.12); S.put(GOLD, new THREE.SphereGeometry(0.27, 14, 10).scale(1, 1.05, 0.9), x, 2.65, 0.2); S.put(GOLD, new THREE.SphereGeometry(0.14, 10, 8), x, 2.55, 0.42); for (const s of [-1, 1]) { S.put(SCHWARZ, new THREE.SphereGeometry(0.035, 6, 5), x + s * 0.1, 2.75, 0.43); S.put(GOLD, new THREE.SphereGeometry(0.08, 8, 6), x + s * 0.24, 2.92, 0.16); } // Löwenkopf
      V.put(MARMOR, drehteil([[0.98, 0], [1.02, 0.1], [0.9, 0.18], [0.92, 0.46], [1.04, 0.52], [1.04, 0.6], [0.86, 0.6], [0.84, 0.4]], 'y', 32), x, 0, 0.12); V.put(GOLD, new THREE.TorusGeometry(0.98, 0.035, 6, 36).rotateX(Math.PI / 2), x, 0.6, 0.12); V.put({ farbe: 0x3f9fd0, metall: 0.4, rau: 0.06 }, new THREE.CircleGeometry(0.86, 28).rotateX(-Math.PI / 2), x, 0.5, 0.12);
      const strahl = new THREE.PlaneGeometry(1, 1, 1, 12), p = strahl.attributes.position; // das Wasser fliesst im Bogen ins Becken
      for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i); p.setXYZ(i, p.getX(i) * (0.14 + 0.14 * t), 2.48 - 1.96 * t * t, 0.5 + 0.36 * t); }
      V.put({ bild: wasser }, strahl, x, 0, 0);
      schein.push([x, 0.62, 0.85, 0x9fe0ff, 0.5, 1.8]); lampen.push([x, 0.9, 0.9, 2.4, 0.7, 0x9fdcff], [x, 3.2, 0.7, 2, 0.6, WARM]);
    }
    // Baldachin aus Samt mit goldenen Fransen
    const b = tor.breite + 0.9, y = tor.hoch + 0.42;
    S.put(SAMT, quader(b, 0.34, 0.9), 0, y, 0.45); S.put(GOLD, quader(b + 0.12, 0.08, 1.0), 0, y + 0.2, 0.46); S.put(GOLD, quader(b + 0.06, 0.05, 0.95), 0, y - 0.15, 0.46);
    for (let x = -b / 2 + 0.06; x < b / 2; x += 0.13) S.put(GOLD, new THREE.ConeGeometry(0.045, 0.17, 5), x, y - 0.24, 0.9, Math.PI);
    for (const s of [-1, 1]) { S.put(GOLD, quader(0.08, 0.36, 0.14), s * (halb + 0.28), 2.1, 0.12); S.put(licht(0xffe2a0), new THREE.CylinderGeometry(0.14, 0.09, 0.3, 12), s * (halb + 0.28), 2.36, 0.24); schein.push([s * (halb + 0.28), 2.36, 0.4, WARM, 0.8, 1.8]); }
    return { himmel: [0xfff0d2, 0x6a4526, 1.65], sonne: [0xffe2ae, 1.8], hintergrund: 0x181530, funke: 0xffcf4a, tuerlicht: [0xffc878, 1], mauer: { grund: 0.5, rau: 0.5 }, weg: { grund: 0.46, rau: 0.42, spiegel: 0.35 }, schild: [4.62, 0.12, 0], laterne: 'gold', nachbar: 0.5 };
  },
  function diamantpalast(R) {
    const { S, V, B, H, haus, tor, halb, mitte, achsen, felder, oben, frei, r, lampen, schein, feld, bewegt, luecken } = R, PLATIN = { farbe: 0xe6f1ff, metall: 0.3, rau: 0.22 }, BLAU = 0x4ab4ff, ZART = 0xc8f0ff;
    lampen.push(...achsen.map((x) => [x, 0.3, 0.9, 3.4, 1.0, 0x5ab8ff]), [0, 5.4, 1, 4.4, 1.1, 0x9fdcff], [0, 1.4, 2.4, 5.4, 0.9, 0xa8d8ff], ...felder.flatMap((x, i) => [[x, 2.4, 0.8, 2.5, 0.8, i % 2 ? 0x8a7cff : 0x6fd0ff], [x, H - 1.4, 0.8, 2, 0.6, 0x6fd0ff]]));
    // Mauer aus geschliffenen Saphiren: jede Fläche hat ihren Ton und fängt die Lichter anders ein
    const roh = mauernetz(B, H, luecken, 0.98), p = roh.attributes.position, fest = (x, y) => Math.abs(x) > B / 2 - 0.01 || y < 0.01 || y > H - 0.01 || luecken.some((l) => Math.abs(x - l.x) < l.breite / 2 + 0.02 && y < l.hoch + 0.02);
    for (let i = 0; i < p.count; i++) if (!fest(p.getX(i), p.getY(i))) p.setXYZ(i, p.getX(i) + (r() - 0.5) * 0.34, p.getY(i) + (r() - 0.5) * 0.34, r() * 0.34);
    const farben = lampen.map((l) => new THREE.Color(l[5])), ton = new THREE.Color(), I = roh.index;
    for (let i = 0; i < I.count; i += 3) {
      const e = [0, 1, 2].map((k) => { const j = I.getX(i + k); return [p.getX(j), p.getY(j), p.getZ(j)]; }), [x, y, z] = [0, 1, 2].map((k) => (e[0][k] + e[1][k] + e[2][k]) / 3), q = r();
      ton.set(q < 0.07 ? 0xbfe4ff : q < 0.26 ? 0x4f96e0 : q < 0.52 ? 0x2f6cc0 : q < 0.8 ? 0x1f4a94 : 0x3a3f9c);
      const hell = [0.5, 0.5, 0.56]; // Licht der Lampen je Facette
      lampen.forEach(([lx, ly, lz, weit, kraft], k) => { const d = Math.min(1, Math.hypot(x - lx, y - ly, z - lz) / weit), h = kraft * (1 - d * d) ** 2; hell[0] += farben[k].r * h; hell[1] += farben[k].g * h; hell[2] += farben[k].b * h; });
      ton.setRGB(...hell.map((h, k) => Math.min(1, h * [ton.r, ton.g, ton.b][k])));
      S.put({ farbe: ton.getHex(), metall: 0.45, rau: 0.12 }, vielflach([e], [x, y, -9]));
    }
    roh.dispose();
    S.put(PLATIN, quader(B + 0.2, 0.18, 0.5), 0, H - 0.05, 0.16);
    const quer = (y, z, x0, x1, stueck = 0.42) => { const n = Math.round((x1 - x0) / stueck), l = (x1 - x0) / n; for (let i = 0; i < n; i++) S.put(licht(ZART, 'balken', Math.abs(x0 + (i + 0.5) * l) / 7), new THREE.BoxGeometry(l, 0.05, 0.05), x0 + (i + 0.5) * l, y, z); }; // Licht läuft von aussen zur Mitte
    quer(H + 0.08, 0.4, -B / 2, B / 2); for (const [x0, x1] of R.stuecke(0.3)) quer(0.32, 0.34, x0, x1);
    R.sockel(PLATIN, 0.28, 0.32);
    // Kristalle wachsen in Gruppen an der Mauer empor, zur Mitte hin immer höher
    achsen.forEach((x) => {
      const nah = 1 - (Math.abs(x) - mitte) / (B / 2 - mitte), unten = frei(x, 0.5) ? 0 : 4.7, h = H + 0.1 + nah * 1.1 + r() * 0.4 - unten, s = Math.sign(x), q = 0.27 + nah * 0.08;
      kristall(S, x, unten, 0.26, h, q, r() * 2, 0, -s * 0.025);
      for (const [d, k, w, dick] of [[-0.4, 0.7, 0.03, 0.68], [0.38, 0.52, -0.035, 0.62], [-0.5, 0.26, 0.14, 0.5], [0.5, 0.2, -0.18, 0.46], [0.08, 0.24, -0.05, 0.5]]) if (nah < 0.99 || Math.abs(d) < 0.45) kristall(S, x + d, unten, 0.3 + (k < 0.4 ? 0.14 : 0), h * k * (0.9 + r() * 0.2), q * dick, r() * 2, 0.04, w);
      schein.push([x, unten + 0.5, 0.9, BLAU, 0.7, 3.4], [x, unten + h * 0.6, 0.7, BLAU, 0.22, 4], [x, unten + h, 0.4, ZART, 0.45, 1.5]);
    });
    // Fenster im Smaragdschliff
    for (const x of oben) if (Math.abs(x) > 3.4) { smaragd(S, x, H - 1.42, 0.34, Math.min(1.1, feld - 1.35), 1.45); schein.push([x, H - 1.42, 0.8, BLAU, 0.2, 4.4]); }
    felder.forEach((x) => { if (!frei(x, 0.85)) return; smaragd(S, x, 2.3, 0.34, Math.min(1.25, feld - 1.3), 3.0); schein.push([x, 2.3, 0.9, BLAU, 0.24, 6]); });
    // Kristallkrone auf dem Dach, davor schwebt der grosse Diamant in seiner Fassung und dreht sich
    const y0 = H + 0.05, stein = new THREE.Group(), D = sammler();
    for (let k = -7; k <= 7; k++) { const a = Math.abs(k); if (a > 1) kristall(S, k * 0.42, H - 0.6, -0.1 - (a % 2) * 0.22, 3.2 - Math.abs(a - 3) * 0.34 + (a % 2) * 0.3, 0.27, k, -0.04, -k * 0.055); }
    S.put({ bild: R.scheibe }, new THREE.CircleGeometry(1.95, 48), 0, y0, 0.5);
    S.put(PLATIN, new THREE.TorusGeometry(1.97, 0.09, 8, 56), 0, y0, 0.52); S.put(licht(ZART), new THREE.TorusGeometry(1.84, 0.028, 6, 56), 0, y0, 0.58);
    for (let k = 0; k < 24; k++) { const w = (k / 24) * Math.PI * 2; S.put(licht(0xf2fbff, 'lauf', k % 3), new THREE.OctahedronGeometry(0.075), Math.sin(w) * 1.97, y0 + Math.cos(w) * 1.97, 0.62); }
    brillant(D, 1.38, 14, true);
    D.fertig(stein);
    stein.position.set(0, y0 + 0.2, 1.5); stein.rotation.x = 0.2;
    haus.add(stein);
    bewegt.push((t) => { stein.rotation.y = t * 0.45; stein.position.y = y0 + 0.24 + Math.sin(t * 1.1) * 0.07; });
    schein.push([0, y0, 1.2, BLAU, 0.6, 9], [0, y0 + 0.6, 2.7, 0xffffff, 1.4, 3.6, 0.11], [-0.9, y0 + 0.5, 2.6, 0xffffff, 1.2, 2.2, 0.37], [0.8, y0 - 0.3, 2.7, 0xffffff, 1.2, 2.4, 0.63]);
    for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * B, y = 0.4 + r() * (H + 0.6); if (Math.abs(x) > halb + 0.3 || y > 3.6) schein.push([x, y, 0.75, i % 4 ? 0xffffff : 0xb8a8ff, 1.1, 0.8 + r(), 0.01 + r()]); }
    // Lichtstrahlen in den Himmel: einer hinter dem Diamanten, vier wandern
    R.strahl(0, H, -0.9, 0, 0, 1.7);
    for (const [x, w, k] of [[-mitte - 0.6, 0.34, 0.9], [mitte + 0.6, -0.34, 1.1], [-B / 2 + 1.4, 0.2, 0.7], [B / 2 - 1.4, -0.2, 0.8]]) R.strahl(x, H, -0.9, w, k, 1.1);
    // Vordach aus Eis, die Kante leuchtet, darunter hängen geschliffene Tropfen
    const b = tor.breite + 0.9, y = tor.hoch + 0.42;
    S.put(PLATIN, quader(b, 0.2, 0.95, 0.05), 0, y, 0.47); S.put(licht(0x8fd8ff), new THREE.PlaneGeometry(b - 0.24, 0.7).rotateX(-Math.PI / 2), 0, y + 0.105, 0.45); S.put(licht(ZART), new THREE.BoxGeometry(b, 0.06, 0.03), 0, y, 0.96);
    for (let x = -b / 2 + 0.17, k = 0; x < b / 2; x += 0.34, k++) S.put(licht([0xffffff, 0x9fe0ff, 0xd6f4ff][k % 3]), new THREE.OctahedronGeometry(0.075).scale(1, 1.9, 1), x, y - 0.24, 0.9);
    // Lichtlinien im Gehweg, vom Portal zur Strasse und am Rand entlang
    for (const s of [-1, 1]) for (const [x, l] of [[halb + 0.42, GEHWEG - 0.3], [B / 2 - 1.2, GEHWEG - 0.3]]) { const n = Math.round(l / 0.4); if (frei(s * x, -0.6)) for (let i = 0; i < n; i++) V.put(licht(ZART, 'balken', i / n * 1.6), new THREE.PlaneGeometry(0.08, l / n).rotateX(-Math.PI / 2), s * x, 0.012, 0.3 + (i + 0.5) * l / n); }
    for (let i = 0; i < Math.round(B / 0.45); i++) V.put(licht(ZART, 'balken', i * 0.05), new THREE.PlaneGeometry(0.45, 0.08).rotateX(-Math.PI / 2), -B / 2 + (i + 0.5) * 0.45, 0.012, GEHWEG - 0.42);
    return { himmel: [0xe6efff, 0x3c4c8c, 1.5], sonne: [0xf4f8ff, 1.6], hintergrund: 0x060b22, funke: 0x8fe4ff, tuerlicht: [0xa8dcff, 0.9], mauer: null, weg: { grund: 0.75, rau: 0.34, spiegel: 0.5 }, schild: [4.62, 0.6, 0], laterne: 'kristall', nachbar: 0.4, sterne: true };
  },
];
// Gestreifte Markise: oben an der Wand, vorne tiefer, unten ein Saum aus Bogen
function markise(S, x, y, b, tief, fall, streifen) {
  const n = Math.round(b / streifen) | 1, w = b / n, lang = Math.hypot(tief, fall), a = Math.atan2(fall, tief);
  for (let i = 0; i < n; i++) { const stoff = matt(i % 2 ? 0xf6eedc : 0xb8202e, 0.85), dx = x - b / 2 + (i + 0.5) * w; S.put(stoff, new THREE.BoxGeometry(w, 0.03, lang), dx, y - fall / 2, tief / 2, a); S.put(stoff, new THREE.CircleGeometry(w / 2, 8, Math.PI, Math.PI), dx, y - fall, tief + 0.012); S.put(stoff, new THREE.BoxGeometry(w, 0.1, 0.02), dx, y - fall + 0.02, tief); }
}
const LATERNEN = { // Strassenlaternen, sie stehen am Rand des Gehwegs
  rost(V, x, schein, i) { const R = matt(0x5a4030, 0.8, 0.3); V.put(R, new THREE.CylinderGeometry(0.06, 0.09, 3.7, 8), x, 1.85, 0, 0, 0, i ? 0.05 : -0.02); V.put(R, rohr([[x, 3.65, 0], [x, 3.95, -0.2], [x, 3.92, -0.6]], 0.045, 10, 6)); V.put(R, new THREE.ConeGeometry(0.22, 0.2, 10, 1, true), x, 3.86, -0.62); V.put(i ? matt(0x2a2c2e, 0.4) : licht(0xffb050, 'flackern'), new THREE.SphereGeometry(0.11, 8, 6), x, 3.76, -0.62); if (!i) schein.push([x, 3.76, -0.62, 0xffa040, 0.9, 2.4]); },
  klassisch(V, x, schein) { V.put(SCHWARZ, drehteil([[0.16, 0], [0.12, 0.3], [0.06, 0.5], [0.055, 3.3], [0.1, 3.36]], 'y', 12), x, 0, 0); V.put(licht(0xffeec4), new THREE.CylinderGeometry(0.2, 0.13, 0.46, 6), x, 3.62, 0); V.put(SCHWARZ, new THREE.ConeGeometry(0.28, 0.24, 6), x, 3.97, 0); schein.push([x, 3.62, 0, 0xffd08a, 0.9, 2.6]); },
  kugeln(V, x, schein) { V.put(SCHWARZ, drehteil([[0.18, 0], [0.12, 0.3], [0.06, 0.5], [0.055, 3.4]], 'y', 12), x, 0, 0); V.put(GOLD, rohr([[x - 0.4, 3.45, 0], [x - 0.2, 3.3, 0], [x, 3.4, 0], [x + 0.2, 3.3, 0], [x + 0.4, 3.45, 0]], 0.03, 16, 6)); for (const [dx, y] of [[-0.4, 3.62], [0.4, 3.62], [0, 3.85]]) { V.put(licht(0xfff0c8), new THREE.SphereGeometry(0.17, 12, 9), x + dx, y, 0); schein.push([x + dx, y, 0, 0xffc870, 0.6, 1.9]); } },
  neon(V, x, schein, i) { const f = NEON[i]; V.put(SCHWARZ, new THREE.CylinderGeometry(0.06, 0.07, 3.9, 10), x, 1.95, 0); V.put(licht(f), new THREE.TorusGeometry(0.42, 0.04, 8, 32), x, 4.15, 0); V.put(licht(0xffffff), new THREE.TorusGeometry(0.3, 0.02, 6, 28), x, 4.15, 0); for (const y of [0.8, 1.6, 2.4, 3.2]) V.put(licht(f), new THREE.TorusGeometry(0.075, 0.016, 5, 14).rotateX(Math.PI / 2), x, y, 0); schein.push([x, 4.15, 0, f, 1, 3]); },
  gold(V, x, schein) { V.put(GOLD, drehteil([[0.24, 0], [0.24, 0.1], [0.14, 0.2], [0.17, 0.4], [0.07, 0.6], [0.06, 1.7], [0.1, 1.76], [0.06, 1.84], [0.055, 3.3], [0.12, 3.4], [0.05, 3.5]], 'y', 14), x, 0, 0); for (let k = 0; k < 4; k++) { const w = k * Math.PI / 2, [dx, dz] = [Math.cos(w) * 0.44, Math.sin(w) * 0.44]; V.put(GOLD, rohr([[x, 3.3, 0], [x + dx * 0.6, 3.2, dz * 0.6], [x + dx, 3.45, dz]], 0.028, 10, 6)); V.put(licht(0xffe9b8), new THREE.SphereGeometry(0.14, 10, 8), x + dx, 3.62, dz); } V.put(licht(0xffe9b8), new THREE.SphereGeometry(0.18, 12, 9), x, 3.76, 0); schein.push([x, 3.66, 0, 0xffc060, 1, 3.2]); },
  kristall(V, x, schein) { V.put({ farbe: 0xdcebff, metall: 0.25, rau: 0.25 }, drehteil([[0.2, 0], [0.2, 0.08], [0.07, 0.3], [0.05, 1.8], [0.05, 3.3], [0.14, 3.42]], 'y', 12), x, 0, 0); const D = sammler(), g = new THREE.Group(); brillant(D, 0.34, 8, false); g.position.set(x, 3.82, 0); V.dazu(D, g); for (const y of [0.9, 1.8, 2.7]) V.put(licht(0xc8f0ff), new THREE.TorusGeometry(0.062, 0.014, 5, 12).rotateX(Math.PI / 2), x, y, 0); schein.push([x, 3.82, 0, 0x8fdcff, 1, 3.2], [x, 3.9, 0.4, 0xffffff, 1.2, 1.6, 0.21 + Math.abs(x) % 0.5]); },
};

// ---- Zusammensetzen ----
// Zurück: { g, haus: was beim Vergrössern aus dem Boden wächst, himmel, sonne, hintergrund, funke, tuerlicht, hoehe, wagen: hier an der Mauer ist Platz für den Putzwagen, [x, z], bewegen(Sekunden) }. Gezeichnet mit userData.eigen (Form, Stoff und Bild) und userData.form (nur die Form), was nur für diesen Bau entstand.
export function fassadeBauen({ breite: W, tiefe: D, tor, vip, spiele = [] }) { // spiele: dafür hängen Plakate
  const n = tor.n - 1, H = HOCH[n], B = W + 10, halb = tor.breite / 2, mitte = halb + 0.75, fluegel = B / 2 - mitte, zahl = Math.max(2, Math.round(fluegel / 2.7)), feld = fluegel / zahl, r = zufall(n * 733 + 19);
  const g = new THREE.Group(), haus = new THREE.Group(), S = sammler(), V = sammler(), luecken = [{ x: 0, breite: tor.breite, hoch: tor.hoch }, ...(vip ? [vip] : [])], beidseits = (l, f) => [-1, 1].flatMap((s) => Array.from({ length: l }, (_, i) => s * f(i)));
  const eigen = (o) => { o.userData.eigen = true; return o; }, form = (o) => { o.traverse((k) => { if (k.isMesh || k.isPoints) k.userData[k.userData.eigen ? 'eigen' : 'form'] = true; }); return o; };
  const R = {
    W, B, H, S, V, r, tor, vip, spiele, halb, mitte, feld, luecken, haus, eigen, lampen: [], schein: [], bewegt: [], eigenstoffe: [], fensterY: H - 1.12, bogen: [halb + 0.95, 3.2, H - 3.5],
    get scheibe() { const m = new THREE.MeshBasicMaterial({ toneMapped: false, map: fassungsbild() }); R.eigenstoffe.push(m); return m; }, // dunkle Scheibe hinter dem Diamanten
    achsen: beidseits(zahl + 1, (i) => mitte + i * feld - (i === zahl ? 0.28 : 0)), felder: beidseits(zahl, (i) => mitte + (i + 0.5) * feld), // Pfeiler und die Mitten der Felder dazwischen, erst links, je von innen nach aussen
    frei: (x, q) => !vip || Math.abs(x - vip.x) > vip.breite / 2 + 0.95 + q, // nicht vor dem VIP-Eingang
    stuecke(rand) { const s = []; let ab = -B / 2; for (const { x, breite: b } of [...luecken, { x: B / 2 + rand, breite: 0 }]) { s.push([ab, x - b / 2 - rand]); ab = x + b / 2 + rand; } return s; }, // Mauer am Boden zwischen den Türen
    sockel(stoff, h, t) { for (const [a, b] of R.stuecke(0.18)) S.put(stoff, quader(b - a, h, t), (a + b) / 2, h / 2, t / 2 - 0.02); },
    strahl(x, y, z, w, tempo, dick) { // Lichtstrahl in den Himmel, wandert mit tempo
      const o = strahlBauen(0xbfe8ff, 16, 3.7 * dick);
      o.position.set(x, y, z);
      o.rotation.z = w;
      haus.add(o);
      if (tempo) R.bewegt.push((t) => { o.rotation.z = w + Math.sin(t * 0.32 * tempo + x) * 0.2; o.rotation.x = Math.sin(t * 0.21 * tempo + x * 2) * 0.12; });
    },
  };
  R.oben = [...R.felder, ...Array.from({ length: Math.max(1, Math.round(2 * mitte / feld)) }, (_, i, m = Math.max(1, Math.round(2 * mitte / feld))) => -mitte + (i + 0.5) * 2 * mitte / m)];
  const P = BAUPLAN[n](R), am = (x, weit) => luecken.some((l) => Math.abs(x - l.x) < l.breite / 2 + weit);
  haus.name = `Fassade ${tor.n}`;

  if (P.mauer) {
    const bild = canvasTex(Math.round(B * 84), Math.round(H * 84), (c, w, h) => { c.scale(w / B, h / H); MAUERN[n](c, B, H, R); }), { grund, rau, leuchtet } = P.mauer;
    bild.wrapS = bild.wrapT = THREE.ClampToEdgeWrapping;
    const geo = beleuchten(mauernetz(B, H, luecken, 0.55), grund, R.lampen, (x, y) => 1 - 0.4 * (1 - Math.min(1, y / 1.1)) ** 2);
    haus.add(eigen(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bild, vertexColors: true, roughness: rau, ...(leuchtet ? { emissive: 0xffffff, emissiveMap: bild, emissiveIntensity: leuchtet } : {}) }))));
  }
  S.put(matt(0x1a1c26, 0.95), new THREE.PlaneGeometry(B, 7).rotateX(-Math.PI / 2), 0, H - 0.12, -3.5); // Dach
  const [b, h, malen, durchsichtig] = SCHILDER[n], [y, z, schief] = P.schild, schild = eigen(new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: canvasTex(Math.round(b * 150), Math.round(h * 150), (c, w, t) => { c.scale(w / b, t / h); malen(c, b, h, r); }), toneMapped: n < 2, transparent: !!durchsichtig, alphaTest: durchsichtig ? 0.02 : 0 })));
  schild.position.set(0, y, z);
  schild.rotation.z = schief;
  schild.renderOrder = 1;
  haus.add(schild);

  // Gehweg und Strasse gehen neben dem Haus weiter, damit Autos ins Bild fahren können
  const L = B + 44, { grund, rau, spiegel = 0 } = P.weg;
  const weg = eigen(new THREE.Mesh(beleuchten(new THREE.PlaneGeometry(L, GEHWEG, Math.ceil(L / 0.7), 14).rotateX(-Math.PI / 2).translate(0, 0, GEHWEG / 2), grund, R.lampen, (x, _, z) => (am(x, 0.2) ? 1 : 1 - 0.4 * (1 - Math.min(1, z / 1.1)) ** 2)), new THREE.MeshStandardMaterial({ map: wegbild(n, r, L, GEHWEG), vertexColors: true, roughness: rau, envMap: spiegel ? UMGEBUNG : null, envMapIntensity: spiegel })));
  const strasse = eigen(new THREE.Mesh(new THREE.PlaneGeometry(L, D - GEHWEG + 1.5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, asphalt, L / 5, 1), roughness: 0.9 })));
  strasse.position.set(0, -0.14, GEHWEG + (D - GEHWEG + 1.5) / 2);
  g.add(haus, weg, strasse);
  V.put(matt(0xc4c7ca, 0.8), new THREE.BoxGeometry(L, 0.16, 0.2), 0, -0.07, GEHWEG + 0.1);
  for (let x = -L / 2 + 1; x < L / 2; x += 2.4) V.put(matt(0xf1f1ec, 0.9), new THREE.BoxGeometry(1.2, 0.01, 0.12), x, -0.12, GEHWEG + 2.3);
  V.put(matt(0x8d9096, 0.9), new THREE.BoxGeometry(L, 0.16, 0.2), 0, -0.07, D + 1.6); V.put(matt(0x34363d, 0.95), new THREE.PlaneGeometry(L, 20).rotateX(-Math.PI / 2), 0, 0, D + 11.6); // der Gehweg gegenüber, nur auf einem hohen Handy im Bild
  [-W / 2 - 1.5, W / 2 + 0.6].forEach((x, i) => { const T = sammler(), ort = new THREE.Group(), hoefe = []; LATERNEN[P.laterne](T, x, hoefe, i); ort.position.z = GEHWEG - 0.35; V.dazu(T, ort); for (const [hx, hy, hz, ...rest] of hoefe) R.schein.push([hx, hy, hz + GEHWEG - 0.35, ...rest]); });
  for (const s of [-1, 1]) for (let k = 0, x = B / 2 + 0.15; k < 3; k++) { // Nachbarhäuser, dunkel und immer gleich hoch: Das Casino wächst ihnen über den Kopf
    const nr = zufall(97 + k * 31 + (s > 0 ? 7 : 0)), w = 5.4 + nr() * 3.4, hoch = 5.6 + nr() * 1.5, f = new THREE.Color([0x2a3148, 0x352c40, 0x25343c][(k + (s > 0 ? 1 : 0)) % 3]).multiplyScalar(P.nachbar * 1.7).getHex();
    V.put(matt(f, 0.95), new THREE.BoxGeometry(w, hoch, 6), s * (x + w / 2), hoch / 2, -3.12); V.put(matt(0x4a4c58, 0.9), new THREE.BoxGeometry(w + 0.12, 0.16, 6.2), s * (x + w / 2), hoch, -3.08);
    const spalten = Math.floor(w / 1.7);
    for (let i = 0; i < spalten; i++) for (const y of [1.6, 4.3]) V.put(nr() < 0.24 ? licht(0xb98a4a) : matt(0x10141d, 0.2, 0.3), new THREE.BoxGeometry(0.85, y < 2 ? 1.7 : 1.15, 0.06), s * (x + (i + 0.5) * w / spalten), y, -0.1);
    x += w + 0.1;
  }

  // Halle und Lounge hinter den Türen. Knapp dahinter, sonst scheinen ihre Seitenwände durch die Mauer
  const halle = eingangshalleBauen(tor.n);
  halle.position.z = -0.04;
  g.add(halle);
  if (vip) { const lounge = vipLoungeBauen(vip.rang); lounge.position.set(vip.x, 0, -0.04); g.add(lounge); }

  S.fertig(haus);
  const davor = new THREE.Group();
  V.fertig(davor);
  const hoefe = scheinBauen(R.schein);
  g.add(form(davor));
  haus.add(hoefe);
  if (P.sterne) g.add(eigen(sterneBauen(r, 1, 46))); // nur am Himmel, nicht unter der Strasse
  form(haus);
  g.traverse((o) => { if (R.eigenstoffe.includes(o.material)) { delete o.userData.form; o.userData.eigen = true; } });
  g.position.z = -D / 2;
  const { himmel, sonne, hintergrund, funke, tuerlicht } = P;
  return { g, haus, himmel, sonne, hintergrund, funke, tuerlicht, hoehe: H, wagen: [R.felder[n < 4 ? 0 : 2], 1], bewegen(t) { for (const f of R.bewegt) f(t); } };
}
