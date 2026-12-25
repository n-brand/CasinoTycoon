// Alles Gemalte an den Automaten: Symbole, Frontglas und Schild je Generation, und was auf Walzen und Bildschirm steht.
// Die Symbole und die Anordnung der Bilder stammen aus Batverse (js/gotham/spielautomat-modell.js).
import * as THREE from 'three';
import { SYMBOLE } from '../balance.js';
import { canvasTex } from './helfer.js';
import { zufall } from './bausatz.js';

const vieleck = (c, punkte, f) => { c.beginPath(); punkte.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } };
const verlauf = (c, a, stufen) => { const g = c.createLinearGradient(...a); for (const [p, f] of stufen) g.addColorStop(p, f); return g; };
const rundverlauf = (c, a, stufen) => { const g = c.createRadialGradient(...a); for (const [p, f] of stufen) g.addColorStop(p, f); return g; };
const kreis = (c, x, y, r, f, rand, b = 3) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); if (rand) { c.lineWidth = b; c.strokeStyle = rand; c.stroke(); } };
const SCHRIFT = "'Arial Black', Arial, sans-serif";

// ---- Symbole der Walzen, Mitte x, y und Grösse s ----
const SYMBOL = {
  sieben(c) {
    c.font = `900 92px ${SCHRIFT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [b, f] of [[17, '#4a0006'], [9, '#ffd65e']]) { c.lineWidth = b; c.strokeStyle = f; c.strokeText('7', 0, 4); }
    c.fillStyle = verlauf(c, [0, -34, 0, 38], [[0, '#ff6f62'], [0.42, '#e6102a'], [1, '#94000f']]); c.fillText('7', 0, 4);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-20, -27, 34, 5);
  },
  diamant(c) { // Brillantschliff, jede Facette ein eigener Blauton
    const T = [-20, -36], U = [20, -36], L = [-44, -14], R = [44, -14], B = [0, 42], a = [-26, -14], m = [0, -14], b = [26, -14], i = [-12, -14], k = [12, -14];
    for (const [p, f] of [[[T, U, k, i], '#bff3ff'], [[L, T, i], '#7fdcff'], [[R, U, k], '#4fb8ea'], [[T, i, a], '#9fe8ff'], [[U, k, b], '#62c8f2'], [[L, a, B], '#3aa6e0'], [[a, m, B], '#8ee4ff'], [[m, b, B], '#2f8fcc'], [[b, R, B], '#1d6fa8'], [[L, i, a], '#5cc6f2'], [[R, k, b], '#2f9ad6']]) vieleck(c, p, f);
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.beginPath();
    for (const [p, q] of [[T, U], [L, R], [T, i], [U, k], [T, a], [U, b], [a, B], [m, B], [b, B]]) { c.moveTo(...p); c.lineTo(...q); }
    c.stroke(); vieleck(c, [T, U, R, B, L]); c.lineWidth = 5; c.strokeStyle = '#0f4f80'; c.stroke();
    vieleck(c, Array.from({ length: 8 }, (_, n) => [-22 + Math.cos(n * Math.PI / 4) * (n % 2 ? 3 : 11), -26 + Math.sin(n * Math.PI / 4) * (n % 2 ? 3 : 11)]), '#fff');
  },
  glocke(c) {
    c.lineWidth = 4.5; c.strokeStyle = '#5a3200';
    kreis(c, 0, -40, 7, '#e0a020', '#5a3200', 4.5);
    c.beginPath(); c.moveTo(-6, -33); c.bezierCurveTo(-26, -32, -28, -12, -30, 6); c.bezierCurveTo(-31, 16, -38, 20, -40, 26); c.lineTo(40, 26); c.bezierCurveTo(38, 20, 31, 16, 30, 6); c.bezierCurveTo(28, -12, 26, -32, 6, -33); c.closePath();
    c.fillStyle = verlauf(c, [-40, 0, 40, 0], [[0, '#b8730a'], [0.28, '#ffe27a'], [0.55, '#f5b81c'], [1, '#9a5a04']]); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-44, 24); c.lineTo(44, 24); c.quadraticCurveTo(47, 32, 40, 34); c.lineTo(-40, 34); c.quadraticCurveTo(-47, 32, -44, 24); c.closePath();
    c.fillStyle = verlauf(c, [-44, 0, 44, 0], [[0, '#9a5a04'], [0.3, '#ffd65a'], [1, '#8a4e02']]); c.fill(); c.stroke();
    kreis(c, 0, 41, 7, '#c98a10', '#5a3200', 4);
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(-16, -22); c.bezierCurveTo(-21, -10, -22, 2, -22, 14); c.lineTo(-15, 14); c.bezierCurveTo(-15, 2, -13, -10, -10, -24); c.closePath(); c.fill();
  },
  zitrone(c) {
    c.save(); c.rotate(-0.35);
    c.beginPath(); c.moveTo(-46, 0); c.quadraticCurveTo(-42, -4, -36, -12); c.bezierCurveTo(-24, -34, 24, -34, 36, -12); c.quadraticCurveTo(42, -4, 46, 0); c.quadraticCurveTo(42, 4, 36, 12); c.bezierCurveTo(24, 34, -24, 34, -36, 12); c.quadraticCurveTo(-42, 4, -46, 0); c.closePath();
    c.fillStyle = rundverlauf(c, [-10, -12, 4, 0, 0, 46], [[0, '#fffbc0'], [0.45, '#ffe63a'], [1, '#d9a800']]); c.fill(); c.lineWidth = 4.5; c.strokeStyle = '#8a6a00'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-12, -14, 12, 5, -0.25, 0, 7); c.fill();
    c.restore();
    c.fillStyle = '#5a3a10'; c.fillRect(30, -32, 4, 9);
    c.beginPath(); c.moveTo(32, -30); c.bezierCurveTo(40, -46, 56, -44, 58, -36); c.bezierCurveTo(52, -26, 40, -24, 32, -30); c.closePath(); c.fillStyle = '#4caa36'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#1f5a14'; c.stroke();
  },
  stern(c) { // jede Zacke halb hell, halb dunkel
    const P = (i) => { const r = i % 2 ? 18.5 : 44, a = -Math.PI / 2 + i * Math.PI / 5; return [Math.cos(a) * r, Math.sin(a) * r]; };
    vieleck(c, Array.from({ length: 10 }, (_, i) => P(i))); c.lineWidth = 9; c.strokeStyle = '#7a4800'; c.stroke();
    for (let i = 0; i < 10; i++) vieleck(c, [[0, 0], P(i), P(i + 1)], i % 2 ? ['#fff0a0', '#ffe27a', '#ffd24a', '#ffdc60', '#fff6c0'][(i - 1) / 2] : ['#f5b520', '#e09a10', '#c97f08', '#e8a81a', '#f8c83a'][i / 2]);
  },
  kirsche(c) {
    c.strokeStyle = '#3a7a2a'; c.lineWidth = 5; c.beginPath(); c.moveTo(-16, 8); c.quadraticCurveTo(-6, -28, 12, -40); c.moveTo(18, 12); c.quadraticCurveTo(14, -20, 12, -40); c.stroke();
    c.beginPath(); c.moveTo(12, -40); c.bezierCurveTo(22, -54, 42, -48, 46, -36); c.bezierCurveTo(34, -26, 20, -28, 12, -40); c.closePath(); c.fillStyle = '#4caa36'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#1f5a14'; c.stroke();
    for (const [x, y] of [[-18, 18], [19, 21]]) { kreis(c, x, y, 21, rundverlauf(c, [x - 7, y - 8, 2, x, y, 22], [[0, '#ff9a8e'], [0.35, '#ec1a30'], [1, '#8a000e']]), '#5a000a', 4); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(x - 8, y - 9, 5, 3.2, -0.6, 0, 7); c.fill(); }
  },
};
export function symbolMalen(c, id, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.lineJoin = c.lineCap = 'round';
  SYMBOL[id](c);
  c.restore();
}
const fertige = {};
function symbolbild(id) { // einmal gemalt, danach nur noch kopiert
  if (!fertige[id]) {
    const l = document.createElement('canvas');
    l.width = l.height = 128;
    symbolMalen(l.getContext('2d'), id, 64, 64, 118);
    fertige[id] = l;
  }
  return fertige[id];
}
export const zufallssymbol = () => SYMBOLE[Math.floor(Math.random() * SYMBOLE.length)].id;

// ---- Womit der Crash fliegt, Nase nach rechts, Mitte x, y und Grösse s ----
const FLUG = {
  licht(c) { // Düsenjet
    vieleck(c, [[-46, 0], [-70, -7], [-58, 0], [-70, 7]], '#ff9a2a');
    vieleck(c, [[50, 0], [20, -9], [-40, -8], [-46, 0], [-40, 8], [20, 9]], verlauf(c, [0, -10, 0, 10], [[0, '#f4f7fa'], [1, '#8a97a6']]));
    vieleck(c, [[14, -6], [-14, -34], [-26, -34], [-14, -6]], '#b9c4d0'); vieleck(c, [[14, 6], [-14, 34], [-26, 34], [-14, 6]], '#7d8a99'); vieleck(c, [[-28, -6], [-42, -22], [-48, -22], [-42, -4]], '#e0302a'); vieleck(c, [[36, -4], [22, -8], [12, -7], [16, -2]], '#1c3a5a');
  },
  neon(c) { rakete(c, '#1a0a3a', '#ff3cc0', '#3df0ff', '#ffe45e'); },
  gold(c) { rakete(c, verlauf(c, [0, -16, 0, 16], [[0, '#fff3b0'], [0.45, '#ffc93a'], [1, '#a8650a']]), '#7a0a1c', '#d81030', '#ffb02e'); },
  diamant(c) { // UFO mit Lichtkegel
    vieleck(c, [[-18, 12], [18, 12], [40, 52], [-40, 52]], 'rgba(160,230,255,.35)');
    c.beginPath(); c.ellipse(0, -8, 24, 22, 0, Math.PI, 0); c.fillStyle = verlauf(c, [0, -30, 0, -6], [[0, '#ffffff'], [1, '#7fd4ff']]); c.fill();
    c.beginPath(); c.ellipse(0, 2, 52, 14, 0, 0, 7); c.fillStyle = verlauf(c, [0, -12, 0, 16], [[0, '#e8fbff'], [0.5, '#6ab8ee'], [1, '#1d5a9a']]); c.fill(); c.lineWidth = 3; c.strokeStyle = '#0b3a6a'; c.stroke();
    for (let i = -2; i <= 2; i++) kreis(c, i * 18, 6 - Math.abs(i), 3.6, ['#ffe45e', '#ff5ac8'][Math.abs(i) % 2]);
  },
};
function rakete(c, rumpf, rand, fenster, flamme) {
  vieleck(c, [[-40, -9], [-76, 0], [-40, 9]], flamme); vieleck(c, [[-40, -5], [-58, 0], [-40, 5]], '#fff');
  vieleck(c, [[-18, -12], [-46, -32], [-42, -10]], rand); vieleck(c, [[-18, 12], [-46, 32], [-42, 10]], rand);
  c.beginPath(); c.moveTo(54, 0); c.quadraticCurveTo(26, -20, -42, -14); c.lineTo(-42, 14); c.quadraticCurveTo(26, 20, 54, 0); c.fillStyle = rumpf; c.fill(); c.lineWidth = 5; c.strokeStyle = rand; c.stroke();
  kreis(c, 12, 0, 8, fenster, rand, 4);
}
export function flugMalen(c, stil, x, y, s, winkel = -0.5) {
  c.save(); c.translate(x, y); c.rotate(winkel); c.scale(s / 100, s / 100); c.lineJoin = 'round';
  FLUG[stil](c);
  c.restore();
}

// ---- Beleuchtete Bilder der Generationen 3 bis 6: ein Bild je Stil und Spiel mit Frontglas, Bogenschild, Leuchtzeile, Tasten und Startknopf ----
export const ATLAS = { B: 768, H: 952, front: [0, 0, 768, 470], bogen: [0, 470, 768, 334], zeile: [0, 808, 768, 46], tasten: [0, 860, 450, 84], start: [462, 860, 88, 88] };
// Bildausschnitt aus der Lage: Bild links liegt bei +x, von vorne gesehen also richtig herum. achse z: für Tasten auf dem Pult, oben im Bild ist hinten
export function bildlage(geo, [ax, ay, ab, ah], x0, y0, b, h, achse = 'y') {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), p = g.attributes.position, uv = new Float32Array(p.count * 2), klemmen = (v) => Math.max(0, Math.min(1, v));
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (ax + ab * klemmen(0.5 - (p.getX(i) - x0) / b)) / ATLAS.B;
    uv[i * 2 + 1] = 1 - (ay + ah * klemmen(0.5 - ((achse === 'y' ? p.getY(i) : p.getZ(i)) - y0) / h)) / ATLAS.H;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
const STIL = {
  licht: { grund: ['#14052e', '#6a1452', '#ff8a34'], automat: ['GOLDENE SIEBEN', 'JACKPOT'], crash: ['HÖHENFLUG', 'CRASH'] },
  neon: { grund: ['#05021a', '#2a0a5e', '#ff2fb0'], automat: ['NEONNACHT', 'NEON 777'], crash: ['STARTRAMPE', 'CRASH'] },
  gold: { grund: ['#3a0410', '#8a0d22', '#ffcf5a'], automat: ['GOLDRAUSCH', 'ROYAL'], crash: ['GOLDRAKETE', 'CRASH'] },
  diamant: { grund: ['#021028', '#0d5aa8', '#c8f4ff'], automat: ['DIAMANTFIEBER', 'DIAMANT'], crash: ['MUTTERSCHIFF', 'CRASH'] },
};
const goldschrift = (c, y, h) => verlauf(c, [0, y - h / 2, 0, y + h / 2], [[0, '#fffbe0'], [0.38, '#ffd84a'], [0.5, '#c07a0c'], [0.58, '#ffe27a'], [1, '#e09a14']]);
export function schreiben(c, text, x, y, px, farbe, { rand, schein, max, schrift = SCHRIFT } = {}) {
  c.font = `900 ${px}px ${schrift}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (schein) { c.shadowColor = schein; c.shadowBlur = px * 0.35; }
  if (rand) { c.lineWidth = px * 0.16; c.strokeStyle = rand; c.strokeText(text, x, y, max); }
  c.shadowBlur = 0; c.fillStyle = farbe; c.fillText(text, x, y, max);
}
function atlasMalen(c, stil, spiel) {
  const { grund: [c0, c1, c2] } = STIL[stil], [titel, bogen] = STIL[stil][spiel], r = zufall(stil.length * 91 + 7), crash = spiel === 'crash', eis = stil === 'diamant';
  const feld = ([x, y, b, h], malen) => { c.save(); c.beginPath(); c.rect(x, y, b, h); c.clip(); c.translate(x, y); malen(b, h); c.restore(); };
  const strahlen = (x, y, n) => { for (let i = 0; i < n; i += 2) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, 900, (i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2); c.closePath(); c.fillStyle = c1; c.fill(); } };
  const zeichen = (x, y, s) => { if (crash) flugMalen(c, stil, x, y, s * 1.5); else for (const [k, q, dy] of [[-1, 0.74, 0.12], [1, 0.74, 0.12], [0, 1, 0]]) symbolMalen(c, eis ? 'diamant' : 'sieben', x + k * s * 0.71, y + dy * s, s * q); };
  feld(ATLAS.front, (b, h) => {
    c.fillStyle = verlauf(c, [0, 0, 0, h], [[0, c0], [0.62, c1], [1, c0]]); c.fillRect(0, 0, b, h);
    if (stil === 'neon') { // Horizont mit Sonne und Gitter
      kreis(c, b / 2, 190, 150, verlauf(c, [0, 40, 0, 270], [[0, '#ffe45e'], [1, '#ff2fb0']]));
      c.fillStyle = '#1a0540'; for (let i = 0; i < 7; i++) c.fillRect(b / 2 - 160, 196 + i * 20, 320, 3 + i * 1.8);
      c.fillStyle = '#0a0326'; c.fillRect(0, 330, b, 140); c.strokeStyle = '#35e6ff'; c.lineWidth = 2; c.beginPath();
      for (let i = -12; i <= 12; i++) { c.moveTo(b / 2 + i * 22, 330); c.lineTo(b / 2 + i * 120, 470); }
      for (let i = 0; i < 6; i++) { const y = 330 + 140 * (i / 5) ** 2; c.moveTo(0, y); c.lineTo(b, y); }
      c.stroke();
      if (crash) flugMalen(c, stil, b / 2, 150, 260);
      schreiben(c, titel, b / 2, 346, 86, '#ffffff', { rand: '#ff2fb0', schein: '#ff2fb0', max: b - 50 });
      return;
    }
    strahlen(b / 2, 190, stil === 'gold' ? 48 : 36);
    c.fillStyle = rundverlauf(c, [b / 2, 180, 10, b / 2, 180, 360], [[0, c2], [0.4, `${c2}77`], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, b, h);
    for (let i = 0; i < 70; i++) { const q = 1 + r() * 2.4; c.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`; c.fillRect(r() * b, r() * h, q, q); }
    zeichen(b / 2, 170, 226);
    schreiben(c, titel, b / 2, 352, 78, eis ? '#eafcff' : goldschrift(c, 352, 70), { rand: eis ? '#0a3a78' : '#4a0610', schein: c2, max: b - 50 });
    c.fillStyle = 'rgba(4,2,8,.72)'; c.fillRect(0, 412, b, 60);
    schreiben(c, crash ? 'STEIG AUS, BEVOR ES KNALLT' : `7 7 7  ZAHLT DEN EINSATZ × ${SYMBOLE[0].faktor}`, b / 2, 443, 29, '#ffe9b0', { max: b - 50, schrift: 'Arial' });
  });
  feld(ATLAS.bogen, (b, h) => {
    c.fillStyle = c0; c.fillRect(0, 0, b, h); strahlen(b / 2, h * 0.86, 40);
    c.fillStyle = rundverlauf(c, [b / 2, h * 0.86, 20, b / 2, h * 0.86, 460], [[0, c2], [0.4, `${c2}55`], [1, 'rgba(0,0,0,.4)']]); c.fillRect(0, 0, b, h);
    if (crash) flugMalen(c, stil, b / 2, 88, 150, -0.35); else (eis ? ['diamant', 'diamant', 'diamant'] : ['glocke', 'sieben', 'diamant']).forEach((s, i) => symbolMalen(c, s, b / 2 + (i - 1) * 120, i === 1 ? 82 : 98, i === 1 ? 112 : 86));
    schreiben(c, bogen, b / 2, 224, 124, stil === 'neon' || eis ? '#ffffff' : goldschrift(c, 224, 120), { rand: stil === 'neon' ? '#ff2fb0' : eis ? '#0b4f9a' : '#5a0610', schein: stil === 'neon' ? '#ff2fb0' : c2, max: b - 90 });
  });
  feld(ATLAS.zeile, (b, h) => { c.fillStyle = '#060405'; c.fillRect(0, 0, b, h); schreiben(c, '·  ·  ·   VIEL GLÜCK   ·  ·  ·', b / 2, h / 2 + 2, 30, stil === 'neon' || eis ? '#4af0ff' : '#ff5a38', { schrift: 'Consolas, monospace' }); });
  feld(ATLAS.tasten, (b, h) => ['#4ad4ff', '#4aff8a', '#ffd84a', '#ff9a3a', '#e89aff'].forEach((f, i) => { const w = b / 5, x = (i + 0.5) * w; c.fillStyle = rundverlauf(c, [x, h / 2, 4, x, h / 2, w * 0.72], [[0, '#fff'], [0.5, f], [1, '#5a4a3a']]); c.fillRect(i * w, 0, w + 1, h); schreiben(c, String(i + 1), x, h / 2 + 2, 40, '#1a1018', { schrift: 'Arial' }); }));
  feld(ATLAS.start, (b) => { c.fillStyle = rundverlauf(c, [b / 2, b * 0.4, 4, b / 2, b / 2, b * 0.56], [[0, '#ff9a8a'], [0.5, '#f01c28'], [1, '#7a0008']]); c.fillRect(0, 0, b, b); schreiben(c, 'START', b / 2, b / 2 + 1, 17, '#fff', { schrift: 'Arial' }); });
}
const kunstwerke = {};
export const kunst = (stil, spiel) => (kunstwerke[`${stil}/${spiel}`] ??= (() => { const t = canvasTex(ATLAS.B, ATLAS.H, (c) => atlasMalen(c, stil, spiel)); t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t }); })());

// ---- Leuchtturm über dem eigenen Neon-Automaten: was drei Sieben beim Einsatz der Gäste gerade zahlen, bei Crash der Rekord. Leinwand 460 x 512 ----
export const TAFEL = [460, 512];
export function tafelMalen(c, spiel, was, betrag) {
  const [B, H] = TAFEL;
  c.fillStyle = verlauf(c, [0, 0, 0, H], [[0, '#05021a'], [0.6, '#2a0a5e'], [1, '#6a0f6e']]); c.fillRect(0, 0, B, H);
  c.strokeStyle = 'rgba(61,240,255,.28)'; c.lineWidth = 2; c.beginPath();
  for (let i = 1; i < 10; i++) { c.moveTo(i * B / 10, 0); c.lineTo(i * B / 10, H); c.moveTo(0, i * H / 10); c.lineTo(B, i * H / 10); }
  c.stroke();
  if (spiel === 'crash') flugMalen(c, 'neon', B / 2, 140, 210); else for (const [k, s, y] of [[-1, 120, 150], [1, 120, 150], [0, 170, 135]]) symbolMalen(c, 'sieben', B / 2 + k * 128, y, s);
  schreiben(c, was, B / 2, 286, 46, '#8ff6ff', { schein: '#3df0ff', max: B - 50 });
  schreiben(c, betrag, B / 2, 392, 104, '#ffffff', { rand: '#ff2fb0', schein: '#ff2fb0', max: B - 50 });
}

// ---- Was auf dem Automaten steht: Walzen oder Faktor, dazu die Bilanz des Gastes. Leinwand 320 x 256. ----
export const LEINWAND = [320, 256];
// Was unter der Gewinnlinie steht, hängt fest am Symbol darüber. Jedes hat ein anderes darunter: So stehen dort drei gleiche nur, wenn auch auf der Linie drei gleiche stehen,
// und die Sieben ist dort nicht häufiger als nötig. Sonst sähe es wie ein gestellter Beinahe-Gewinn aus.
export const DARUNTER = { sieben: 'diamant', diamant: 'sieben', glocke: 'stern', stern: 'zitrone', zitrone: 'kirsche', kirsche: 'glocke' };
function kurveMalen(c, text, gewinn, an, farbe) {
  c.strokeStyle = gewinn ? '#8fdc9a' : farbe; c.lineWidth = 7; c.beginPath(); c.moveTo(20, 162); c.quadraticCurveTo(200, 156, 300, 32); c.stroke();
  c.fillStyle = an ? '#ffffff' : '#8d8794'; c.font = `bold ${text.length > 6 ? 40 : 58}px Arial, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(text, 22, 90);
}
export function anzeigeMalen(c, art, { walzen, text, gewinn = false, zeile = '', an = true }) {
  const [B, H] = LEINWAND, crash = text !== undefined;
  if (art === 'walzen') { // drei gewölbte Walzen, das Ergebnis steht in der Mitte, darüber die Bilanz. Die obersten 25 Punkte verdeckt von oben gesehen der Rahmen
    walzen.forEach((id, i) => {
      const x = i * B / 3;
      c.fillStyle = gewinn ? '#e2ffe2' : an ? '#fffaf0' : '#a9a29a'; c.fillRect(x, 0, B / 3, H);
      for (const [was, y] of [[id, 142], [DARUNTER[id], 232]]) c.drawImage(symbolbild(was), x + 8, y - 45, 90, 90);
      c.fillStyle = 'rgba(80,60,40,.5)'; c.fillRect(x, 0, 2, H);
    });
    c.fillStyle = verlauf(c, [0, 0, 0, H], [[0.36, 'rgba(14,6,20,.4)'], [0.44, 'rgba(14,6,20,0)'], [0.72, 'rgba(14,6,20,0)'], [1, 'rgba(14,6,20,.8)']]); c.fillRect(0, 0, B, H);
    c.strokeStyle = gewinn ? '#20c060' : '#e0102a'; c.lineWidth = gewinn ? 9 : 3; for (const y of [94, 190]) { c.beginPath(); c.moveTo(0, y); c.lineTo(B, y); c.stroke(); }
    c.fillStyle = gewinn ? '#0d5a2a' : '#140820'; c.fillRect(0, 0, B, 88);
    schreiben(c, zeile, B / 2, 58, 47, gewinn ? '#b9ffc4' : '#ffd77a', { schrift: 'Arial, sans-serif', max: 300 });
    return;
  }
  if (art === 'fenster') { // Blechkiste: vergilbte Bilder hinter einem gesprungenen Fenster, darunter ein Zählwerk
    walzen.forEach((id, i) => { const x = i * B / 3; c.fillStyle = verlauf(c, [0, 0, 0, 128], [[0, '#5a4f3a'], [0.5, gewinn ? '#e8ffd0' : an ? '#d8caa2' : '#8f8566'], [1, '#5a4f3a']]); c.fillRect(x + 2, 0, B / 3 - 4, 128); c.globalAlpha = an ? 0.86 : 0.55; c.drawImage(symbolbild(id), x + 8, 18, 92, 92); c.globalAlpha = 1; });
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(210, 0); c.lineTo(232, 50); c.lineTo(222, 80); c.lineTo(254, 128); c.moveTo(232, 50); c.lineTo(276, 34); c.stroke();
    c.fillStyle = '#17130e'; c.fillRect(0, 128, B, 128); schreiben(c, zeile, B / 2, 194, 74, gewinn ? '#b9ffc4' : '#ffcf7a', { schrift: 'Consolas, monospace', max: 300 });
    return;
  }
  const neon = art === 'neon';
  c.fillStyle = gewinn ? '#0d5a2a' : art === 'riss' ? '#07130c' : neon ? verlauf(c, [0, 0, 0, H], [[0, '#12042e'], [1, '#4a0a6a']]) : '#1a0630'; c.fillRect(0, 0, B, H);
  if (art === 'riss') { c.fillStyle = 'rgba(80,255,150,.06)'; for (let y = 0; y < H; y += 6) c.fillRect(0, y, B, 3); }
  if (neon) { c.strokeStyle = 'rgba(61,240,255,.35)'; c.lineWidth = 2; c.beginPath(); for (let i = 1; i < 8; i++) { c.moveTo(i * 40, 0); c.lineTo(i * 40, H); c.moveTo(0, i * 32); c.lineTo(B, i * 32); } c.stroke(); }
  if (crash) kurveMalen(c, text, gewinn, an, art === 'riss' ? '#4aff9a' : neon ? '#ff3cc0' : '#e8b24a');
  else walzen.forEach((id, i) => { const x = 14 + i * 100; c.fillStyle = gewinn ? '#e9ffe9' : an ? '#ffffff' : '#8d8794'; c.fillRect(x, 26, 92, 138); c.drawImage(symbolbild(id), x + 2, 50, 88, 88); if (neon) { c.strokeStyle = '#ff3cc0'; c.lineWidth = 5; c.strokeRect(x, 26, 92, 138); } });
  schreiben(c, zeile, 160, 216, 44, gewinn ? '#b9ffc4' : art === 'riss' ? '#8affc0' : '#ffd77a', { schrift: 'Arial, sans-serif', max: 300 });
  if (art === 'riss') { c.strokeStyle = 'rgba(220,255,235,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(250, 0); c.lineTo(226, 70); c.lineTo(262, 120); c.lineTo(238, 190); c.moveTo(226, 70); c.lineTo(160, 96); c.lineTo(128, 80); c.moveTo(262, 120); c.lineTo(320, 134); c.stroke(); }
}
