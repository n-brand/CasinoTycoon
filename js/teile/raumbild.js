// Alles Gemalte an Boden und Wänden der Zimmer, in sechs Stilen (raum.js baut daraus das Zimmer). Gezeichnet wird in Metern, bei Wänden ist oben y 0.
import * as THREE from 'three';
import { canvasTex } from './helfer.js';
import { eckrahmen } from './bausatz.js';

// Farben je Zimmer: Teppich, Muster, Rauten, Wand dunkel und hell, dazu Samt, Neon und eine zweite Neonfarbe
const farben = (grund, muster, raute, dunkel, hell, stoff, neon, zweit) => ({ grund, muster, raute, dunkel, hell, stoff, neon, zweit });
export const FARBEN = {
  automaten: farben('#5a0f1c', '#c9a23a', '#1d3a6a', '#3a1a10', '#5a2a18', '#8a0f24', '#ff2d5e', '#ffb020'),
  blackjack: farben('#1f3b2c', '#b98a4a', '#5a2c18', '#2a1a12', '#4a3220', '#0f5a36', '#2dff8a', '#d8ff3a'),
  bar: farben('#5a3418', '#e0a860', '#23404a', '#2c1c14', '#6a4426', '#86400f', '#ff9420', '#ff3d7a'),
  toiletten: farben('#b9cdd0', '#8fb0b6', '#5f8f9a', '#6f9aa2', '#a9c6ca', '#1f6f7c', '#27d8ff', '#8affe6'),
  roulette: farben('#14264f', '#d4a640', '#7a1a2a', '#1b2036', '#2f3a5e', '#1a358a', '#2f86ff', '#ff2d5e'),
  crash: farben('#241430', '#b070e0', '#0f6a7a', '#15101c', '#33204a', '#4d2090', '#b44bff', '#22e0ff'),
  poker: farben('#d9cdb4', '#a07a30', '#7d2a34', '#5d5140', '#8f7f64', '#7a1624', '#ff5a36', '#ffd23a'),
  rennen: farben('#4a3a1c', '#c8b450', '#2f5a2c', '#2a2414', '#5a5030', '#5a7a1e', '#b8ff2a', '#ff7a2a'),
  mines: farben('#2b2f3b', '#d8a53a', '#1f6a80', '#1c1d25', '#3f4452', '#2a5468', '#ffe14a', '#4ad8ff'),
};

export const mischen = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
const heller = (f, t) => mischen(f, '#ffffff', t), dunkler = (f, t) => mischen(f, '#000000', t);
const flaeche = (c, farbe, x, y, b, h) => { c.fillStyle = farbe; c.fillRect(x, y, b, h); };
function verlauf(c, x0, y0, x1, y1, ...stufen) { const v = c.createLinearGradient(x0, y0, x1, y1); for (const [p, f] of stufen) v.addColorStop(p, f); return v; }
function wolke(c, rgb, kraft, x, y, q, hoch = 1) { // weicher Fleck
  const v = c.createRadialGradient(0, 0, 0, 0, 0, q);
  v.addColorStop(0, `rgba(${rgb},${kraft})`); v.addColorStop(1, `rgba(${rgb},0)`);
  c.save(); c.translate(x, y); c.scale(1, hoch); c.fillStyle = v; c.beginPath(); c.arc(0, 0, q, 0, 7); c.fill(); c.restore();
}
function linie(c, farbe, dick, ...punkte) { c.strokeStyle = farbe; c.lineWidth = dick; c.beginPath(); punkte.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); }
// Unregelmässiger Umriss, etwa für abgeplatzten Putz
function klecks(c, x, y, qx, qy, r) {
  const n = 14, P = Array.from({ length: n }, (_, i) => { const w = (i / n) * Math.PI * 2, q = 0.66 + r() * 0.6; return [x + Math.cos(w) * qx * q, y + Math.sin(w) * qy * q]; });
  c.beginPath();
  P.forEach(([a, b], i) => { const [e, f] = P[(i + 1) % n], [u, v] = P[(i + n - 1) % n]; if (!i) c.moveTo((u + a) / 2, (v + b) / 2); c.quadraticCurveTo(a, b, (a + e) / 2, (b + f) / 2); });
  c.closePath();
}
function riss(c, x, y, w, lang, r, dick = 0.018) {
  const P = [[x, y]];
  for (let s = 0; s < lang; s += 0.13) { w += (r() - 0.5) * 1.2; x += Math.cos(w) * 0.13; y += Math.sin(w) * 0.13; P.push([x, y]); if (dick > 0.011 && r() < 0.15) riss(c, x, y, w + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.6), lang * 0.4, r, dick * 0.55); }
  linie(c, 'rgba(255,246,226,.2)', dick, ...P.map(([a, b]) => [a + 0.012, b + 0.012]));
  linie(c, 'rgba(16,12,8,.72)', dick, ...P);
}
const koerner = (c, b, h, viele, r, dunkel = '20,18,14', hell = '235,228,210', kraft = 0.16) => { for (let i = 0; i < viele; i++) { const q = 0.01 + r() * 0.028; flaeche(c, `rgba(${r() < 0.55 ? dunkel : hell},${r() * kraft})`, r() * b, r() * h, q, q); } };
function marmor(c, x, y, b, h, grund, ader, r, kraft = 0.4) {
  c.save(); c.beginPath(); c.rect(x, y, b, h); c.clip();
  flaeche(c, grund, x, y, b, h);
  const hellrgb = '255,255,255', rgb = new THREE.Color(ader).convertLinearToSRGB(), a = [rgb.r, rgb.g, rgb.b].map((v) => Math.round(v * 255)).join();
  for (let i = 0; i < 5 + b * h; i++) wolke(c, r() < 0.5 ? hellrgb : a, 0.05 + r() * 0.12, x + r() * b, y + r() * h, 0.2 + r() * 0.5);
  for (let i = 0; i < 2 + b * h * 0.9; i++) {
    let px = x + r() * b, py = y + r() * h, w = 0.7 + r() * 0.5;
    c.strokeStyle = `rgba(${a},${kraft * (0.3 + r() * 0.7)})`; c.lineWidth = 0.004 + r() * 0.012; c.beginPath(); c.moveTo(px, py);
    for (let s = 0; s < 9; s++) { w += (r() - 0.5) * 0.7; const l = 0.12 + r() * 0.2; c.quadraticCurveTo(px + Math.cos(w + 0.3) * l * 0.5, py + Math.sin(w + 0.3) * l * 0.5, px += Math.cos(w) * l, py += Math.sin(w) * l); }
    c.stroke();
  }
  c.restore();
}
// Holz mit Maserung
function holz(c, x, y, b, h, dunkel, hell, r, quer = false) {
  c.save(); c.beginPath(); c.rect(x, y, b, h); c.clip();
  flaeche(c, mischen(dunkel, hell, 0.55), x, y, b, h);
  const n = Math.ceil((quer ? h : b) / 0.028);
  for (let i = 0; i < n; i++) { const t = (i + r()) * 0.028, f = r() < 0.6 ? dunkel : hell; c.globalAlpha = 0.12 + r() * 0.3; linie(c, f, 0.006 + r() * 0.012, ...(quer ? [[x, y + t], [x + b / 2, y + t + (r() - 0.5) * 0.03], [x + b, y + t]] : [[x + t, y], [x + t + (r() - 0.5) * 0.03, y + h / 2], [x + t, y + h]])); }
  c.restore();
}
// Vertieftes oder erhabenes Feld mit Lichtkante
function feld(c, x, y, b, h, hell, dunkel, gold, dick = 0.02) {
  linie(c, dunkel, dick, [x, y + h], [x, y], [x + b, y]);
  linie(c, hell, dick, [x + b, y], [x + b, y + h], [x, y + h]);
  if (gold) { c.strokeStyle = gold; c.lineWidth = dick * 0.7; c.strokeRect(x + 0.05, y + 0.05, b - 0.1, h - 0.1); }
}
function neon(c, farbe, dick, malen) { // Leuchtröhre: breiter Schein, Farbe, weisser Kern
  c.save(); c.lineJoin = c.lineCap = 'round'; c.shadowColor = farbe;
  for (const [f, breit, schein] of [[farbe, dick * 1.4, 36], [farbe, dick, 14], ['#ffffff', dick * 0.42, 0]]) { c.strokeStyle = f; c.lineWidth = breit; c.shadowBlur = schein; malen(); }
  c.restore();
}

// ---- Zeichen des Zimmers als Linien, etwa hundert Einheiten gross: 777, 21, Rad, Rakete, Kartenfarben, Hufeisen, Bombe mit Diamant, Cocktail, Tropfen ----
const KARTEN = {
  herz: (c) => { c.moveTo(0, 0.9); c.bezierCurveTo(-1.35, -0.1, -0.75, -1.15, 0, -0.35); c.bezierCurveTo(0.75, -1.15, 1.35, -0.1, 0, 0.9); },
  pik: (c) => { c.moveTo(0, -0.95); c.bezierCurveTo(1.35, 0.1, 0.75, 0.95, 0.08, 0.4); c.lineTo(0.28, 0.95); c.lineTo(-0.28, 0.95); c.lineTo(-0.08, 0.4); c.bezierCurveTo(-0.75, 0.95, -1.35, 0.1, 0, -0.95); },
  karo: (c) => { c.moveTo(0, -1); c.lineTo(0.7, 0); c.lineTo(0, 1); c.lineTo(-0.7, 0); c.closePath(); },
  kreuz: (c) => { c.arc(0, -0.46, 0.42, 0, 7); c.moveTo(-0.06, 0.2); c.arc(-0.48, 0.2, 0.42, 0, 7); c.moveTo(0.9, 0.2); c.arc(0.48, 0.2, 0.42, 0, 7); c.moveTo(0.08, 0.3); c.lineTo(0.28, 0.98); c.lineTo(-0.28, 0.98); c.lineTo(-0.08, 0.3); },
};
export function karte(c, art, x, y, q) { const dick = c.lineWidth; c.save(); c.translate(x, y); c.scale(q, q); c.lineWidth = dick / q; c.beginPath(); KARTEN[art](c); c.restore(); }
const ZEICHEN = {
  automaten: (c, fertig) => { c.font = '900 64px Georgia, serif'; fertig('777', 0, 4); },
  blackjack: (c, fertig) => { c.font = '900 74px Georgia, serif'; fertig('21', -16, 4); karte(c, 'pik', 40, -4, 19); fertig(); },
  roulette: (c, fertig) => { c.beginPath(); for (const q of [47, 31, 9]) { c.moveTo(q, 0); c.arc(0, 0, q, 0, 7); } for (let k = 0; k < 14; k++) { const w = (k / 14) * Math.PI * 2; c.moveTo(Math.cos(w) * 31, Math.sin(w) * 31); c.lineTo(Math.cos(w) * 47, Math.sin(w) * 47); } for (let k = 0; k < 4; k++) { const w = 0.4 + (k / 4) * Math.PI * 2; c.moveTo(Math.cos(w) * 9, Math.sin(w) * 9); c.lineTo(Math.cos(w) * 25, Math.sin(w) * 25); } fertig(); },
  crash: (c, fertig) => { c.beginPath(); c.moveTo(-50, 40); c.quadraticCurveTo(6, 38, 20, -8); fertig(); c.beginPath(); c.moveTo(46, -48); c.bezierCurveTo(22, -44, 8, -28, 6, -10); c.lineTo(20, 2); c.bezierCurveTo(40, -2, 48, -24, 46, -48); c.moveTo(8, -20); c.lineTo(-8, -10); c.lineTo(6, -8); c.moveTo(30, -2); c.lineTo(22, 16); c.lineTo(20, 2); fertig(); },
  poker: (c, fertig) => { [['pik', -26, -25], ['herz', 26, -25], ['karo', -26, 27], ['kreuz', 26, 27]].forEach(([art, x, y]) => { karte(c, art, x, y, 21); fertig(); }); },
  rennen: (c, fertig) => { c.beginPath(); c.moveTo(-20, 46); c.lineTo(-37, 46); c.bezierCurveTo(-37, 30, -47, 14, -47, -6); c.bezierCurveTo(-47, -64, 47, -64, 47, -6); c.bezierCurveTo(47, 14, 37, 30, 37, 46); c.lineTo(20, 46); c.bezierCurveTo(20, 28, 28, 14, 28, -4); c.bezierCurveTo(28, -38, -28, -38, -28, -4); c.bezierCurveTo(-28, 14, -20, 28, -20, 46); c.closePath(); for (const s of [-1, 1]) for (const [x, y] of [[36, 14], [38, -6], [31, -28]]) { c.moveTo(s * x + 2, y); c.arc(s * x, y, 2, 0, 7); } fertig(); },
  mines: (c, fertig) => { c.beginPath(); c.moveTo(28, 11); c.arc(-6, 11, 34, 0, 7); c.moveTo(-17, -3); c.lineTo(-26, 7); c.lineTo(-6, 31); c.lineTo(14, 7); c.lineTo(5, -3); c.closePath(); c.moveTo(15, -17); c.bezierCurveTo(16, -34, 24, -40, 32, -36); for (let k = 0; k <= 8; k++) { const w = (k / 8) * Math.PI * 2, q = k % 2 ? 5 : 13; c[k ? 'lineTo' : 'moveTo'](40 + Math.cos(w) * q, -36 + Math.sin(w) * q); } c.closePath(); fertig(); }, // der Diamant läuft andersherum, gefüllt bleibt er darum frei
  bar: (c, fertig) => { c.beginPath(); c.moveTo(-40, -34); c.lineTo(40, -34); c.lineTo(0, 8); c.closePath(); c.moveTo(0, 8); c.lineTo(0, 42); c.moveTo(-22, 44); c.lineTo(22, 44); c.moveTo(30, -50); c.lineTo(8, -14); c.moveTo(16, -16); c.arc(8, -16, 8, 0, 7); fertig(); },
  toiletten: (c, fertig) => { for (const [x, y, q] of [[-8, 4, 1], [34, 22, 0.46]]) { c.beginPath(); c.moveTo(x, y - 46 * q); c.bezierCurveTo(x + 24 * q, y - 10 * q, x + 30 * q, y + 2 * q, x + 30 * q, y + 14 * q); c.arc(x, y + 14 * q, 30 * q, 0, Math.PI); c.bezierCurveTo(x - 30 * q, y + 2 * q, x - 24 * q, y - 10 * q, x, y - 46 * q); fertig(); } },
};
function zeichen(c, id, x, y, gross, fuellen = false) { // dick: aus c.lineWidth in Metern
  const dick = c.lineWidth, k = gross / 100;
  c.save(); c.translate(x, y); c.scale(k, k); c.lineWidth = dick / k; c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  ZEICHEN[id](c, (t, tx, ty) => { if (t) c[fuellen ? 'fillText' : 'strokeText'](t, tx, ty); else if (fuellen) c.fill(); else c.stroke(); });
  c.restore();
}

export { flaeche, verlauf, wolke, linie, klecks, riss, koerner, marmor, holz, neon, zeichen, ziegel }; // auch für die Fassaden (fassadenbild.js)

// ---- Bilder im Casino ----
export const BILDER = {
  anzahl: 4,
  rahmen: (b, h) => eckrahmen(b, h, b - 0.16, h - 0.16, 0.07),
  malen(c, nr, x, y, b, h, F, id) {
    c.save(); c.translate(x - b / 2, y - h / 2); c.beginPath(); c.rect(0, 0, b, h); c.clip();
    if (nr === 0) { // Abend in den Bergen
      flaeche(c, verlauf(c, 0, 0, 0, h, [0, '#2b3f6a'], [0.55, '#e2935c'], [1, '#f2c98a']), 0, 0, b, h);
      c.fillStyle = '#ffe3a0'; c.beginPath(); c.arc(b * 0.68, h * 0.5, h * 0.12, 0, 7); c.fill();
      for (const [f, a, q] of [['#6a4a6a', 0.62, 0.2], ['#3d3a56', 0.76, 0.16], ['#22303a', 0.9, 0.12]]) { c.fillStyle = f; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 10; i++) c.lineTo(b * i / 10, h * (a - q * Math.abs(Math.sin(i * 1.7 + a * 9)))); c.lineTo(b, h); c.fill(); }
    } else if (nr === 1) { // Zwei Karten
      flaeche(c, '#6a1424', 0, 0, b, h);
      [['pik', -0.16, '#14151a'], ['herz', 0.18, '#c2182b']].forEach(([art, w, f], i) => { c.save(); c.translate(b * (0.38 + i * 0.24), h * 0.52); c.rotate(w); flaeche(c, '#f6f1e4', -0.16, -0.24, 0.32, 0.48); c.fillStyle = f; karte(c, art, 0, 0, 0.09); c.fill(); c.restore(); });
    } else if (nr === 2) { // Das Zeichen des Zimmers in Gold
      flaeche(c, dunkler(F.grund, 0.35), 0, 0, b, h);
      c.strokeStyle = c.fillStyle = '#e8bd55'; c.lineWidth = 0.02; zeichen(c, id, b / 2, h / 2, h * 0.72);
    } else { // Blumenvase
      flaeche(c, '#d9c6a0', 0, 0, b, h); flaeche(c, '#8a5a34', 0, h * 0.78, b, h * 0.22);
      c.fillStyle = '#3f6f8a'; c.beginPath(); c.ellipse(b / 2, h * 0.7, 0.1, 0.15, 0, 0, 7); c.fill();
      for (let i = 0; i < 13; i++) { const w = -2.7 + i * 0.19, q = 0.14 + (i % 3) * 0.06; linie(c, '#4a7a44', 0.008, [b / 2, h * 0.6], [b / 2 + Math.cos(w) * q * 1.4, h * 0.52 + Math.sin(w) * q]); c.fillStyle = ['#d8433f', '#f2c14a', '#f4efe4'][i % 3]; c.beginPath(); c.arc(b / 2 + Math.cos(w) * q * 1.4, h * 0.52 + Math.sin(w) * q, 0.034, 0, 7); c.fill(); }
    }
    c.restore();
  },
};

// ---- Böden. Zurück: { bild, leuchtbild }. kachel: so viele Meter bis zur Wiederholung ----
const ganz = (R, malen) => ({ bild: canvasTex(Math.round(R.W * 104), Math.round(R.D * 104), (c, w, h) => { c.scale(w / R.W, h / R.D); malen(c, R.W, R.D); }) });
const kachelbild = (k, malen, px = 512) => canvasTex(px, px, (c) => { c.scale(px / k, px / k); malen(c, k); });
// Etwas auf einer Kachel zeichnen, das über ihren Rand ragt: Es kommt auf der anderen Seite wieder herein
const rundum = (k, x, y, q, malen) => { for (const dx of [-k, 0, k]) for (const dy of [-k, 0, k]) if (x + dx > -q && x + dx < k + q && y + dy > -q && y + dy < k + q) malen(x + dx, y + dy); };
const streuen = (i) => [(i * 0.7549 + 0.1) % 1, (i * 0.5698 + 0.3) % 1];
function altesMuster(c, F) { // Ornament aus dem Casino in Batverse, gezeichnet auf 256 Einheiten
  c.strokeStyle = F.muster; c.lineWidth = 3;
  for (const [x, y] of [[64, 64], [192, 192], [64, 192], [192, 64]]) {
    c.beginPath(); c.arc(x, y, 26, 0, Math.PI * 2); c.stroke();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; c.beginPath(); c.moveTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); c.quadraticCurveTo(x + Math.cos(a + 0.3) * 44, y + Math.sin(a + 0.3) * 44, x + Math.cos(a + 0.6) * 30, y + Math.sin(a + 0.6) * 30); c.stroke(); }
    c.fillStyle = F.muster; for (let k = 0; k < 8; k++) { const a = (k / 8 + 0.06) * Math.PI * 2; c.beginPath(); c.arc(x + Math.cos(a) * 15, y + Math.sin(a) * 15, 2.6, 0, 7); c.fill(); }
  }
  for (const [x, y] of [[128, 0], [0, 128], [128, 128], [128, 256], [256, 128]]) for (const [f, q] of [[F.raute, 19], [F.muster, 6]]) { c.fillStyle = f; c.beginPath(); c.moveTo(x, y - q); c.lineTo(x + q, y); c.lineTo(x, y + q); c.lineTo(x - q, y); c.fill(); }
}
const gewebe = (c, k, r) => { for (let i = 0; i < 2600; i++) flaeche(c, `rgba(${r() < 0.5 ? '0,0,0' : '255,240,220'},${0.03 + r() * 0.05})`, r() * k, r() * k, 0.012, 0.03 + r() * 0.03); };
function fliesen(c, k, n, f1, f2, fuge, r) { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const s = k / n; flaeche(c, fuge, i * s, j * s, s, s); flaeche(c, mischen((i + j) % 2 ? f1 : f2, '#ffffff', r() * 0.07), i * s + 0.008, j * s + 0.008, s - 0.016, s - 0.016); flaeche(c, 'rgba(255,255,255,.18)', i * s + 0.02, j * s + 0.02, s * 0.5, 0.012); } }

export const KACHELN = [
  (R) => ganz(R, (c, b, h) => { // Beton mit Rissen und einem abgetretenen Teppich, in den Toiletten alte Fliesen
    const { F, r, nass, eimer: [ex, ez] } = R;
    flaeche(c, '#7b746a', 0, 0, b, h);
    for (let i = 0; i < b * h; i++) wolke(c, r() < 0.55 ? '34,30,24' : '188,178,158', 0.06 + r() * 0.13, r() * b, r() * h, 0.4 + r() * 1.3);
    koerner(c, b, h, b * h * 30, r);
    if (nass) for (let x = 0; x < b; x += 0.32) for (let y = 0; y < h; y += 0.32) { if (r() < 0.13) continue; flaeche(c, mischen(r() < 0.5 ? '#c3cdc9' : '#9fb0b0', '#6f6552', 0.18 + r() * 0.3), x + 0.008, y + 0.008, 0.304, 0.304); }
    else {
      const x0 = b * 0.2, y0 = h * 0.27, w = b * 0.6, t = h * 0.52, rand = [];
      for (const [ax, ay, dx, dy, l] of [[x0, y0, 1, 0, w], [x0 + w, y0, 0, 1, t], [x0 + w, y0 + t, -1, 0, w], [x0, y0 + t, 0, -1, t]]) for (let s = 0; s < l; s += 0.09) rand.push([ax + dx * s + (r() - 0.5) * 0.05, ay + dy * s + (r() - 0.5) * 0.05]);
      c.save(); c.beginPath(); rand.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath();
      c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 14; c.fillStyle = mischen(F.stoff, '#5a5046', 0.42); c.fill(); c.shadowBlur = 0; c.clip();
      c.globalAlpha = 0.3; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { c.save(); c.translate(x0 + i * 2.6, y0 + j * 2.6); c.scale(2.6 / 256, 2.6 / 256); altesMuster(c, { muster: heller(F.muster, 0.1), raute: F.raute }); c.restore(); }
      c.globalAlpha = 1; c.strokeStyle = mischen(F.muster, '#5a5046', 0.5); c.lineWidth = 0.05; c.strokeRect(x0 + 0.22, y0 + 0.22, w - 0.44, t - 0.44);
      for (let i = 0; i < 26; i++) wolke(c, r() < 0.5 ? '128,120,106' : '30,24,20', 0.2 + r() * 0.34, x0 + r() * w, y0 + r() * t, 0.25 + r() * 0.75);
      for (let i = 0; i < 500; i++) flaeche(c, `rgba(20,14,10,${r() * 0.2})`, x0 + r() * w, y0 + r() * t, 0.01, 0.06);
      c.restore();
    }
    for (let i = 0; i < 7; i++) riss(c, r() * b, r() < 0.5 ? r() * h * 0.25 : h * (0.78 + r() * 0.2), r() * 7, 0.8 + r() * 1.7, r);
    for (let i = 0; i < 5; i++) wolke(c, '14,12,12', 0.42, r() * b, h * (0.8 + r() * 0.18), 0.14 + r() * 0.3, 0.7);
    wolke(c, '20,30,36', 0.6, ex + b / 2, ez + h / 2 + 0.1, 0.62); // nass um den Eimer
  }),
  ({ F, r, nass, id }, k) => ({ bild: kachelbild(k, (c) => { // bunter Teppich wie in einer Spielhalle
    if (nass) return fliesen(c, k, 10, '#e8f0ee', F.raute, '#6f8488', r);
    flaeche(c, mischen(F.stoff, '#0b0916', 0.74), 0, 0, k, k);
    gewebe(c, k, r);
    const bunt = [F.neon, F.zweit, '#23c8ee', '#ffd23a', '#ff5fa8', '#7fd64a'];
    c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < 58; i++) {
      const [u, v] = streuen(i), w = r() * 7, f = bunt[i % bunt.length], art = i % 7;
      rundum(k, u * k, v * k, 0.45, (x, y) => {
        c.save(); c.translate(x, y); c.rotate(w); c.strokeStyle = c.fillStyle = f; c.globalAlpha = 0.72; c.lineWidth = 0.034; c.beginPath();
        if (art === 0) { c.arc(0, 0, 0.15, 0, 7); c.stroke(); } else if (art === 1 || art === 4) { for (let s = -0.34; s <= 0.341; s += 0.034) c.lineTo(s, Math.sin(s * 19) * 0.07); c.stroke(); } else if (art === 2) { c.moveTo(0, -0.17); c.lineTo(0.16, 0.12); c.lineTo(-0.16, 0.12); c.closePath(); c.stroke(); } else if (art === 3) { for (const [a, b] of [[0, 0], [0.13, 0.03], [0.06, 0.13], [-0.07, 0.1]]) { c.moveTo(a + 0.03, b); c.arc(a, b, 0.03, 0, 7); } c.fill(); } else if (art === 5) { [[-0.26, 0.06], [-0.13, -0.08], [0, 0.06], [0.13, -0.08], [0.26, 0.06]].forEach(([a, b]) => c.lineTo(a, b)); c.stroke(); } else { c.lineWidth = 0.026; zeichen(c, id, 0, 0, 0.48); }
        c.restore();
      });
    }
  }) }),
  ({ F, r, nass }, k) => ({ bild: kachelbild(k, (c) => { // Teppich wie im Casino in Batverse
    if (nass) { fliesen(c, k, 8, '#eef4f3', F.hell, '#8aa4a8', r); return; }
    flaeche(c, F.grund, 0, 0, k, k);
    c.save(); c.scale(k / 256, k / 256); altesMuster(c, F); c.restore();
    gewebe(c, k, r);
  }) }),
  ({ F, r }, k) => ({ bild: kachelbild(k, (c) => { // dunkle Sechsecke, einige leuchten
    flaeche(c, '#0a0b11', 0, 0, k, k);
    const b = k / 4, h = k / 4, sechseck = (x, y, q) => { c.beginPath(); for (let i = 0; i < 6; i++) { const w = (i / 6 + 1 / 12) * Math.PI * 2; c.lineTo(x + Math.cos(w) * b * 0.577 * q, y + Math.sin(w) * h * 0.667 * q); } c.closePath(); };
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const an = r();
      rundum(k, (i + (j % 2 ? 0.5 : 0)) * b, j * h, b, (x, y) => {
        sechseck(x, y, 0.95); c.fillStyle = verlauf(c, x, y - h / 2, x, y + h / 2, [0, '#191c28'], [1, '#0c0d14']); c.fill();
        c.strokeStyle = '#262b3e'; c.lineWidth = 0.012; c.stroke();
        if (an < 0.3) { sechseck(x, y, 0.8); c.strokeStyle = an < 0.16 ? F.neon : F.zweit; c.lineWidth = 0.02; c.shadowColor = c.strokeStyle; c.shadowBlur = 22; c.stroke(); c.shadowBlur = 0; c.globalAlpha = 0.16; c.fillStyle = c.strokeStyle; c.fill(); c.globalAlpha = 1; }
      });
    }
  }) }),
  ({ F, r }, k) => ({ bild: kachelbild(k, (c) => { // Marmor in zwei Farben mit goldenen Fugen
    const s = k / 2;
    for (const i of [0, 1]) for (const j of [0, 1]) if ((i + j) % 2) marmor(c, i * s, j * s, s, s, mischen(F.stoff, '#1a0c10', 0.42), '#e8c98a', r, 0.32); else marmor(c, i * s, j * s, s, s, '#e9ddc6', '#a58a62', r, 0.5);
    c.strokeStyle = '#d9a83e'; c.lineWidth = 0.022;
    for (const t of [0, s, k]) { linie(c, '#d9a83e', 0.022, [t, 0], [t, k]); linie(c, '#d9a83e', 0.022, [0, t], [k, t]); }
    for (const x of [0, s, k]) for (const y of [0, s, k]) { c.fillStyle = '#e8bd55'; c.beginPath(); c.moveTo(x, y - 0.11); c.lineTo(x + 0.11, y); c.lineTo(x, y + 0.11); c.lineTo(x - 0.11, y); c.fill(); }
  }, 640) }),
  ({ F, r }, k) => { // weisser Marmor, die Fugen leuchten
    const fugen = (c, farbe, dick) => { for (const t of [0, k / 2, k]) { linie(c, farbe, dick, [t, 0], [t, k]); linie(c, farbe, dick, [0, t], [k, t]); } }, leucht = mischen(F.neon, '#dff2ff', 0.35);
    return {
      bild: kachelbild(k, (c) => { for (const i of [0, 1]) for (const j of [0, 1]) marmor(c, i * k / 2, j * k / 2, k / 2, k / 2, (i + j) % 2 ? '#eef1f7' : '#dfe6f0', '#8d9ab4', r, 0.42); fugen(c, '#c9d8ea', 0.02); }),
      leuchtbild: kachelbild(k, (c) => {
        flaeche(c, '#000', 0, 0, k, k);
        c.shadowColor = leucht; c.shadowBlur = 20; fugen(c, leucht, 0.016); fugen(c, leucht, 0.012); c.shadowBlur = 0; fugen(c, '#ffffff', 0.006);
        for (const x of [0, k / 2, k]) for (const y of [0, k / 2, k]) { c.fillStyle = '#eaf6ff'; c.shadowColor = leucht; c.shadowBlur = 16; c.beginPath(); for (let i = 0; i < 8; i++) { const w = (i / 8) * Math.PI * 2, q = i % 2 ? 0.022 : 0.1; c.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); } c.fill(); }
      }),
    };
  },
];

// ---- Wände: (c, Breite, Höhe, R, Wand). Unten ist y = Höhe. ----
function ziegel(c, x, y, b, h, r) { flaeche(c, '#5c5046', x, y, b, h); for (let j = 0; j * 0.085 < h; j++) for (let i = -1; i * 0.25 < b; i++) flaeche(c, mischen('#8a4a34', r() < 0.5 ? '#5e3024' : '#a8674a', r() * 0.7), x + i * 0.25 + (j % 2) * 0.125, y + j * 0.085, 0.238, 0.073); }
const ornament = (c, x, y, q, farbe, kraft) => { // Damast: Blüte mit Ranken
  c.save(); c.translate(x, y); c.scale(q, q); c.globalAlpha = kraft; c.fillStyle = c.strokeStyle = farbe; c.lineWidth = 0.05;
  for (let k = 0; k < 8; k++) { c.save(); c.rotate((k / 8) * Math.PI * 2); c.beginPath(); c.ellipse(0, -0.3, 0.07, k % 2 ? 0.13 : 0.2, 0, 0, 7); c.fill(); c.restore(); }
  c.beginPath(); c.arc(0, 0, 0.09, 0, 7); c.fill();
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0.5); c.bezierCurveTo(s * 0.4, 0.72, s * 0.46, 0.2, s * 0.62, 0.34); c.moveTo(0, -0.5); c.bezierCurveTo(s * 0.4, -0.72, s * 0.46, -0.2, s * 0.62, -0.34); c.stroke(); }
  c.restore();
};
export const WAENDE = [
  (c, b, h, { F, r, nass }, wand) => { // fleckiger Putz, unten Ölfarbe in der Zimmerfarbe oder alte Fliesen
    flaeche(c, '#a99f88', 0, 0, b, h);
    for (let i = 0; i < b * h * 1.5; i++) wolke(c, r() < 0.55 ? '74,58,38' : '224,214,190', 0.06 + r() * 0.12, r() * b, r() * h, 0.3 + r() * 1.1);
    const s = 1.5, farbe = mischen(F.stoff, '#7c7468', 0.38);
    if (nass) for (let x = 0; x < b; x += 0.17) for (let y = h - s; y < h; y += 0.17) { if (r() < 0.07) flaeche(c, '#6d6455', x, y, 0.17, 0.17); else { flaeche(c, '#6f6a5c', x, y, 0.17, 0.17); flaeche(c, mischen('#dfe4de', '#8d8a72', r() * 0.45), x + 0.006, y + 0.006, 0.158, 0.158); } }
    else { flaeche(c, farbe, 0, h - s, b, s); flaeche(c, 'rgba(255,240,210,.12)', 0, h - s, b, 0.4); for (let i = 0; i < b * 5; i++) wolke(c, r() < 0.5 ? '20,14,10' : '190,176,150', 0.1 + r() * 0.12, r() * b, h - r() * s, 0.2 + r() * 0.5); flaeche(c, 'rgba(20,14,10,.55)', 0, h - s - 0.03, b, 0.035); }
    for (let i = 0; i < b * 0.9; i++) { // abgeplatzt: mal Putz, mal Ziegel darunter
      const x = r() * b, y = r() < 0.55 && !nass ? h - r() * s : r() * (h - s), q = 0.14 + r() * 0.4, tief = r() < 0.42;
      c.save(); klecks(c, x, y, q * 1.3, q, r); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 8; c.fillStyle = '#c2b69c'; c.fill(); c.shadowBlur = 0; c.clip();
      if (tief) ziegel(c, x - q * 1.8, y - q * 1.4, q * 3.6, q * 2.8, r); else flaeche(c, 'rgba(140,124,98,.5)', x - 2, y - 2, 4, 4);
      c.restore();
    }
    for (let i = 0; i < b * 0.55; i++) { const x = r() * b, l = 0.7 + r() * 1.6, q = 0.12 + r() * 0.3; c.save(); c.beginPath(); c.rect(0, 0, b, h); c.clip(); flaeche(c, verlauf(c, 0, 0, 0, l, [0, 'rgba(78,54,26,.5)'], [0.8, 'rgba(92,66,34,.26)'], [1, 'rgba(92,66,34,0)']), x - q / 2, 0, q, l); wolke(c, '88,62,30', 0.42, x, 0, q * 1.9); c.restore(); } // Wasserflecken
    for (let i = 0; i < 2 + b * 0.35; i++) riss(c, r() * b, r() * h * 0.6, 0.9 + r() * 1.4, 0.8 + r() * 1.8, r, 0.014);
    koerner(c, b, h, b * h * 14, r);
    if (wand) for (const [x, y, w] of [[b * 0.3, h - 1.75, -0.05], [b * 0.74, h - 1.9, 0.07]]) { // alte Zettel
      c.save(); c.translate(x, y); c.rotate(w); flaeche(c, 'rgba(0,0,0,.3)', -0.18, -0.24, 0.4, 0.54); flaeche(c, '#d9cda9', -0.2, -0.27, 0.4, 0.54);
      for (let i = 0; i < 6; i++) flaeche(c, 'rgba(50,40,30,.55)', -0.14, -0.06 + i * 0.05, 0.2 + r() * 0.08, 0.014);
      c.fillStyle = 'rgba(140,30,30,.7)'; flaeche(c, 'rgba(140,40,34,.75)', -0.14, -0.2, 0.28, 0.08); flaeche(c, 'rgba(235,225,180,.8)', -0.05, -0.31, 0.12, 0.07); c.restore();
    }
  },
  (c, b, h, { F, r, id, nass, felder, frei }, wand) => { // billige Paneele, Streifen aus den Achtzigern, Plakate
    const n = Math.round(b / 0.62), s = b / n;
    for (let i = 0; i < n; i++) {
      holz(c, i * s, 0, s, h, nass ? '#b9cfd0' : '#b39a72', nass ? '#e2eeec' : '#d8c39a', r);
      flaeche(c, verlauf(c, i * s, 0, (i + 1) * s, 0, [0, 'rgba(0,0,0,.42)'], [0.05, 'rgba(255,255,255,.2)'], [0.12, 'rgba(255,255,255,0)'], [0.94, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']), i * s, 0, s, h);
    }
    flaeche(c, mischen(F.stoff, '#3a3036', 0.25), 0, h - 1.05, b, 1.05); // unten Laminat in der Zimmerfarbe
    for (let i = 0; i < n; i++) flaeche(c, 'rgba(0,0,0,.35)', i * s, h - 1.05, 0.012, 1.05);
    flaeche(c, verlauf(c, 0, h - 1.1, 0, h - 1.03, [0, '#f2f4f6'], [0.5, '#9aa2aa'], [1, '#5c6268']), 0, h - 1.1, b, 0.07);
    for (const [y, d, f] of [[h - 3.12, 0.16, F.neon], [h - 2.9, 0.09, F.zweit], [h - 2.76, 0.05, '#23c8ee']]) { c.globalAlpha = 0.86; flaeche(c, f, 0, y, b, d); c.globalAlpha = 1; }
    if (wand) for (const [i, u] of felder(wand, 3.1).entries()) { // Plakate
      if (!frei(wand, u, 0.6)) continue;
      const grund = [mischen(F.neon, '#1a0a1a', 0.35), '#1d2a5a', mischen(F.zweit, '#3a1a08', 0.3)][i % 3];
      c.save(); c.translate(u, h - 2.02); c.rotate((i % 2 ? 1 : -1) * 0.02); flaeche(c, 'rgba(0,0,0,.35)', -0.42, -0.58, 0.9, 1.24); flaeche(c, '#f4efe2', -0.45, -0.62, 0.9, 1.24); flaeche(c, grund, -0.4, -0.57, 0.8, 1.14);
      for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.moveTo(0, -0.1); const w = (k / 9) * Math.PI * 2; c.lineTo(Math.cos(w) * 1.2, -0.1 + Math.sin(w) * 1.2); c.lineTo(Math.cos(w + 0.35) * 1.2, -0.1 + Math.sin(w + 0.35) * 1.2); c.save(); c.clip(); flaeche(c, 'rgba(255,255,255,.1)', -0.4, -0.57, 0.8, 1.14); c.restore(); }
      c.strokeStyle = c.fillStyle = '#ffe9b0'; c.lineWidth = 0.03; zeichen(c, id, 0, -0.12, 0.62); flaeche(c, '#ffe9b0', -0.26, 0.34, 0.52, 0.05); flaeche(c, 'rgba(255,233,176,.6)', -0.18, 0.43, 0.36, 0.03); c.restore();
    }
  },
  (c, b, h, R, wand) => { // unten Holz, darüber Tapete mit goldenen Feldern, Bilder
    const { F, r, id, nass } = R, sockel = 1.16, n = Math.round(b / 2.2), s = b / n;
    for (let i = 0; i < n; i++) flaeche(c, verlauf(c, i * s, 0, (i + 1) * s, 0, [0, F.dunkel], [0.5, F.hell], [1, F.dunkel]), i * s, 0, s + 0.01, h);
    if (nass) { c.globalAlpha = 0.5; for (let y = 0; y < h; y += 0.2) flaeche(c, heller(F.hell, 0.4), 0, y, b, 0.01); for (let x = 0; x < b; x += 0.2) flaeche(c, heller(F.hell, 0.4), x, 0, 0.01, h); c.globalAlpha = 1; }
    else for (let y = 0.3, j = 0; y < h - sockel; y += 0.42, j++) for (let x = (j % 2) * 0.35; x < b; x += 0.7) ornament(c, x, y, 0.36, F.muster, 0.13);
    for (let i = 0; i < n; i++) { c.strokeStyle = F.muster; c.lineWidth = 0.026; c.strokeRect(i * s + 0.14, 0.26, s - 0.28, h - sockel - 0.42); c.lineWidth = 0.01; c.strokeRect(i * s + 0.2, 0.32, s - 0.4, h - sockel - 0.54); }
    const [d, l] = nass ? ['#7fa6ac', '#d3e4e4'] : ['#2a130a', '#6e3a1e'];
    holz(c, 0, h - sockel, b, sockel, d, l, r);
    for (let i = 0; i < n * 2; i++) { const x = i * s / 2 + 0.1, w = s / 2 - 0.2, y = h - sockel + 0.16; holz(c, x, y, w, sockel - 0.42, dunkler(d, 0.15), l, r); feld(c, x, y, w, sockel - 0.42, 'rgba(255,220,170,.35)', 'rgba(0,0,0,.6)', nass ? null : 'rgba(212,166,64,.75)'); }
    for (const [w, u, nr] of R.bildplaetze()) if (w === wand) BILDER.malen(c, nr, u, h - 3.3, 1.08, 0.74, F, id);
  },
  (c, b, h, { F, r, id, felder, frei }, wand) => { // schwarzes Leder, darauf Neonzeichen
    flaeche(c, '#0b0a10', 0, 0, b, h);
    const q = 0.42;
    for (let j = 0; j * q / 2 < h + q; j++) for (let i = 0; i * q < b + q; i++) { const x = (i + (j % 2) * 0.5) * q, y = j * q / 2, v = c.createRadialGradient(x - q * 0.1, y - q * 0.12, 0.01, x, y, q * 0.56); v.addColorStop(0, 'rgba(120,112,150,.34)'); v.addColorStop(0.6, 'rgba(48,44,66,.22)'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.beginPath(); c.moveTo(x, y - q / 2); c.lineTo(x + q / 2, y); c.lineTo(x, y + q / 2); c.lineTo(x - q / 2, y); c.fill(); }
    for (const [i, u] of felder(wand, 2.9, 0.5).entries()) { // Schein der Lichtstreifen
      if (!wand && Math.abs(u - b / 2) < 3.1) continue;
      const f = i % 2 ? F.zweit : F.neon, rgb = new THREE.Color(f).convertLinearToSRGB(), a = [rgb.r, rgb.g, rgb.b].map((x) => Math.round(x * 255)).join();
      flaeche(c, verlauf(c, u - 0.9, 0, u + 0.9, 0, [0, `rgba(${a},0)`], [0.5, `rgba(${a},.3)`], [1, `rgba(${a},0)`]), u - 0.9, 0, 1.8, h);
    }
    const orte = wand ? felder(wand, 2.9, 0).slice(1, -1) : [b / 2 - Math.max(3.55, b * 0.3), b / 2 + Math.max(3.55, b * 0.3)];
    orte.forEach((u, i) => { if (!frei(wand, u, 0.7) || u < 0.7 || u > b - 0.7) return; neon(c, i % 2 ? F.neon : F.zweit, 0.045, () => zeichen(c, id, u, h - 3.1, wand ? 1.15 : 1)); if (wand) neon(c, i % 2 ? F.zweit : F.neon, 0.03, () => { c.beginPath(); c.ellipse(u, h - 3.1, 0.82, 0.66, 0, 0, 7); c.stroke(); }); });
  },
  (c, b, h, { F, r, nass }) => { // unten Marmor, darüber Damast in der Zimmerfarbe
    const sockel = 1.2, tief = mischen(F.stoff, '#1c0a08', 0.18);
    flaeche(c, tief, 0, 0, b, h);
    for (let y = 0.2, j = 0; y < h - sockel + 0.3; y += 0.46, j++) for (let x = (j % 2) * 0.4; x < b + 0.4; x += 0.8) ornament(c, x, y, 0.44, '#f0c668', 0.34);
    if (nass) flaeche(c, 'rgba(255,255,255,.14)', 0, 0, b, h);
    marmor(c, 0, h - sockel, b, sockel, '#e6d8be', '#a08458', r, 0.45);
    const n = Math.round(b / 1.5), s = b / n;
    for (let i = 0; i < n; i++) feld(c, i * s + 0.12, h - sockel + 0.16, s - 0.24, sockel - 0.42, 'rgba(255,255,255,.7)', 'rgba(90,64,30,.6)', '#d9a83e', 0.026);
  },
  (c, b, h, { F, r }) => { // weisser Marmor mit Feldern
    marmor(c, 0, 0, b, h, '#e9edf5', '#94a1ba', r, 0.3);
    flaeche(c, verlauf(c, 0, 0, 0, h, [0, 'rgba(120,150,220,.28)'], [0.4, 'rgba(120,150,220,0)'], [1, 'rgba(90,110,170,.16)']), 0, 0, b, h);
    const n = Math.round(b / 1.4), s = b / n;
    for (let i = 0; i < n; i++) feld(c, i * s + 0.12, h - 0.68, s - 0.24, 0.42, 'rgba(255,255,255,.9)', 'rgba(96,110,150,.55)', '#dcc182', 0.022);
    flaeche(c, mischen(F.neon, '#ffffff', 0.55), 0, h - 0.8, b, 0.018);
  },
];

// Nacht über der Stadt, hinter den Fenstern des Palasts
export function himmelMalen(c, w, h, r, F) {
  flaeche(c, verlauf(c, 0, 0, 0, h, [0, '#040822'], [0.45, '#122058'], [0.78, '#3a3a8a'], [0.93, mischen(F.neon, '#5a4a9a', 0.62)], [1, '#1a1440']), 0, 0, w, h);
  for (let i = 0; i < 9; i++) wolke(c, ['120,150,255', '190,120,255', '120,220,255'][i % 3], 0.1, r() * w, r() * h * 0.6, 70 + r() * 120, 0.45);
  for (let i = 0; i < 520; i++) { const y = r() ** 1.3 * h * 0.86, q = r() < 0.05 ? 1.9 : 0.5 + r() * 0.8; c.fillStyle = `rgba(${r() < 0.7 ? '255,255,255' : '190,215,255'},${0.35 + r() * 0.65})`; c.beginPath(); c.arc(r() * w, y, q, 0, 7); c.fill(); }
  for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h * 0.6; for (const [a, b2] of [[9, 0.8], [0.8, 9]]) flaeche(c, 'rgba(255,255,255,.75)', x - a, y - b2 / 2, a * 2, b2); }
  c.fillStyle = '#fbf3d8'; c.shadowColor = '#fff3c0'; c.shadowBlur = 40; c.beginPath(); c.arc(w * 0.27, h * 0.24, 25, 0, 7); c.fill(); c.shadowBlur = 0;
  for (const [x, y, q] of [[-8, -6, 5], [9, 4, 4], [-2, 11, 3]]) { c.fillStyle = 'rgba(190,175,130,.35)'; c.beginPath(); c.arc(w * 0.27 + x, h * 0.24 + y, q, 0, 7); c.fill(); }
  for (let x = 0; x < w;) { const b = 16 + r() * 34, hoch = h * (0.06 + r() ** 1.6 * 0.24); flaeche(c, '#0a0a24', x, h - hoch, b, hoch); for (let i = 0; i < b * hoch / 90; i++) flaeche(c, r() < 0.7 ? 'rgba(255,214,130,.85)' : 'rgba(150,220,255,.8)', x + 3 + Math.floor(r() * (b - 6) / 5) * 5, h - hoch + 4 + Math.floor(r() * (hoch - 8) / 7) * 7, 2.4, 3.2); x += b + 1; }
}

// Rundes Bild in der Mitte des Bodens: Strahlenstern mit dem Zeichen des Zimmers
export function medaillonMalen(c, w, F, id, kristall) {
  const m = w / 2, [rand, hell, dunkel, linieF] = kristall ? ['#cfe0f2', '#f4f8ff', mischen(F.neon, '#101840', 0.35), '#ffffff'] : ['#d9a83e', '#ecdcba', mischen(F.stoff, '#1c0a08', 0.2), '#e8bd55'];
  c.translate(m, m); c.scale(m, m);
  const kreis = (f, q) => { c.fillStyle = f; c.beginPath(); c.arc(0, 0, q, 0, 7); c.fill(); };
  kreis(rand, 1); kreis(dunkel, 0.955); kreis(rand, 0.8); kreis(hell, 0.775);
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; c.save(); c.rotate(a); c.fillStyle = k % 2 ? linieF : hell; c.beginPath(); c.arc(0, -0.878, 0.026, 0, 7); c.fill(); c.restore(); }
  for (const [n, q, i] of [[16, 0.75, 0.3], [8, 0.75, 0.24]]) for (let k = 0; k < n; k++) { c.save(); c.rotate((k / n) * Math.PI * 2 + (n === 16 ? Math.PI / 16 : 0)); for (const s of [-1, 1]) { c.fillStyle = s < 0 ? (n === 16 ? mischen(dunkel, hell, 0.45) : dunkel) : n === 16 ? mischen(rand, hell, 0.4) : rand; c.beginPath(); c.moveTo(0, -q); c.lineTo(s * Math.sin(Math.PI / n) * i * 1.25, -i); c.lineTo(0, 0); c.fill(); } c.restore(); }
  kreis(rand, 0.4); kreis(dunkel, 0.375);
  c.strokeStyle = linieF; c.lineWidth = 0.012; c.beginPath(); c.arc(0, 0, 0.33, 0, 7); c.stroke();
  c.strokeStyle = c.fillStyle = linieF; c.lineWidth = 0.026; zeichen(c, id, 0, 0, 0.44);
}
