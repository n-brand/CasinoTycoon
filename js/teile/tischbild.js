// Alles Gemalte an den Spieltischen in sechs Generationen: Spielfläche, Schürze, Karten, Schild, beim Roulette das Rad. Ein Bild je Tischart und Generation.
// Aufgedruckt ist nur, was im Spiel wirklich gilt: Der Dealer zieht bis 17, das Rad hat eine Null, die Wetten sind die aus js/spiele.js.
import { RAD, ROT } from '../spiele.js';
import { canvasTex } from './helfer.js';
import { zufall } from './bausatz.js';
import { mischen, flaeche, verlauf, wolke, linie, holz, karte } from './raumbild.js';

// Aufteilung der Bilder in Punkten: [x, y, Breite, Höhe]. feld: [x, z, Breite, Tiefe] in Metern, die das Feld auf dem Tisch bedeckt.
export const GROSS = { blackjack: [1024, 768], roulette: [1024, 1024], poker: [1024, 832] };
export const LAGEN = {
  blackjack: { feld: [0, 0, 1024, 512], karten: [0, 512, 640, 112], schild: [640, 512, 384, 112], schuerze: [0, 624, 1024, 144] },
  roulette: { feld: [0, 0, 1024, 496], rad: [0, 512, 512, 512], karten: [512, 640, 512, 90], schuerze: [512, 744, 512, 144] },
  poker: { feld: [0, 0, 1024, 602], karten: [0, 608, 640, 112], schuerze: [0, 720, 1024, 112] },
};
export const FELDER = { blackjack: [-1.32, -0.02, 2.64, 1.32], roulette: [-1.65, -0.8, 3.3, 1.5984], poker: [-1.7, -1, 3.4, 2] };
export const KARTENBILD = 8; // so viele Karten liegen nebeneinander im Bild, die letzte zeigt den Rücken
export const WINKEL = [-0.95, 0, 0.95]; // Plätze am Blackjack-Tisch, ab der Mitte vorne

const HAND = '"Segoe Print", "Comic Sans MS", "Marker Felt", cursive', BREIT = '"Arial Black", Arial, sans-serif', SERIFE = 'Georgia, serif';
// Farben je Generation. grund: innen und aussen, strich: Linien, text, rot und schwarz: Felder beim Roulette, schein: Leuchtfarbe der Linien
const TON = [
  { grund: ['#f2e8d2', '#dccba8'], strich: '#3a1a12', text: '#2c1610', rot: '#b4322a', schwarz: '#2b2622', gruen: '#3f7a4a', zahl: '#f7ecd2', schrift: HAND, ruecken: ['#7a2f2a', '#d9c49a'] },
  { grund: ['#1b8450', '#0c4a2a'], strich: '#f0e2b0', text: '#f0e2b0', rot: '#b3201f', schwarz: '#17181b', gruen: '#146a3a', zahl: '#ffffff', schrift: SERIFE, ruecken: ['#8a1626', '#f0dca0'] },
  { grund: ['#9038b4', '#3a0f5e'], strich: '#ffcf6a', text: '#ffd987', rot: '#e02a3c', schwarz: '#1c0a30', gruen: '#1f9a5a', zahl: '#fff6d8', schrift: BREIT, ruecken: ['#7a1f8a', '#ffcf6a'] },
  { grund: ['#1d1142', '#07040f'], strich: '#9af4ff', text: '#ffd6f2', rot: '#c81a78', schwarz: '#0b0c1e', gruen: '#0fae7a', zahl: '#ffffff', schrift: BREIT, schein: ['#3df0ff', '#ff3cc0'], ruecken: ['#180c36', '#ff5ad0'] },
  { grund: ['#a31a32', '#4a0814'], strich: '#ffd768', text: '#ffdf8a', rot: '#d0202e', schwarz: '#1c0a0c', gruen: '#1c7a44', zahl: '#fff2c8', schrift: SERIFE, ruecken: ['#5a0c18', '#ffd768'] },
  { grund: ['#4a9fe0', '#14488e'], strich: '#ffffff', text: '#ffffff', rot: '#e0356c', schwarz: '#0e2a62', gruen: '#0f8f7a', zahl: '#ffffff', schrift: BREIT, schein: ['#c8f4ff', '#0a3a80'], ruecken: ['#2f86d2', '#eafaff'] },
];

const ausschnitt = (c, [x, y, b, h], breite, links, oben, malen) => { c.save(); c.beginPath(); c.rect(x, y, b, h); c.clip(); c.translate(x, y); c.scale(b / breite, b / breite); c.translate(-links, -oben); malen(); c.restore(); };
// Schrift der Höhe h in Metern. Gerechnet wird mit hundertfacher Grösse, sehr kleine Schriftgrade zeichnet nicht jeder Browser richtig.
function schreiben(c, T, text, x, y, h, { farbe = T.text, dreh = 0, breit, schrift = T.schrift } = {}) {
  c.save(); c.translate(x, y); c.rotate(dreh); c.scale(h / 100, h / 100); c.font = `900 100px ${schrift}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = farbe;
  if (T.schein) { c.shadowColor = T.schein[1]; c.shadowBlur = 14; }
  c.fillText(text, 0, 6, breit ? (breit / h) * 100 : undefined); c.restore();
}
// Schrift auf einem Bogen um (0, 0), von der Seite der Gäste aus zu lesen
function bogenschrift(c, T, text, radius, h, farbe) {
  c.save(); c.font = `900 100px ${T.schrift}`;
  const weiten = [...text].map((z) => (c.measureText(z).width * h) / 100 / radius), ganz = weiten.reduce((a, b) => a + b, 0);
  c.restore();
  let w = -ganz / 2;
  [...text].forEach((z, i) => { const m = w + weiten[i] / 2; schreiben(c, T, z, Math.sin(m) * radius, Math.cos(m) * radius, h, { farbe, dreh: -m }); w += weiten[i]; });
}
function umranden(c, T, dick, pfad, farbe = T.strich) { // Linie, ab Neon mit Schein
  c.lineJoin = c.lineCap = 'round';
  if (T.schein) { c.save(); c.shadowColor = T.schein[0]; c.shadowBlur = 16; c.strokeStyle = T.schein[0]; c.lineWidth = dick * 1.5; c.beginPath(); pfad(); c.stroke(); c.restore(); }
  c.strokeStyle = farbe; c.lineWidth = dick; c.beginPath(); pfad(); c.stroke();
}

// ---- Grund der Spielfläche und der Schürze ----
function karo(c, x, y, b, h, r) { // rot-weisse Decke mit Flecken
  const q = b / Math.round(b / 0.17); // geht genau auf, damit das Muster rund um den Tisch passt
  flaeche(c, '#f3ead6', x, y, b, h);
  for (let i = 0; i * q < b; i++) flaeche(c, 'rgba(190,34,30,.5)', x + i * q, y, q / 2, h);
  for (let j = 0; j * q < h; j++) flaeche(c, 'rgba(190,34,30,.5)', x, y + j * q, b, q / 2);
  for (let i = 0; i < b * h * 260; i++) flaeche(c, `rgba(${r() < 0.5 ? '255,255,255' : '90,30,20'},${r() * 0.12})`, x + r() * b, y + r() * h, 0.05 + r() * 0.05, 0.004);
  for (let i = 0; i < 3 + b * 3; i++) wolke(c, r() < 0.6 ? '110,66,24' : '70,20,30', 0.16 + r() * 0.24, x + 0.2 + r() * (b - 0.4), y + r() * h, 0.05 + r() * 0.14);
  for (let i = 0; i < 2 + b; i++) { c.strokeStyle = 'rgba(96,52,18,.4)'; c.lineWidth = 0.007; c.beginPath(); c.arc(x + 0.05 + r() * (b - 0.1), y + r() * h, 0.04, r() * 6, 5 + r() * 6); c.stroke(); }
}
function eis(c, x, y, b, h, r, feld, dunkel = '#58aeea', hell = '#f6fdff') { // geschliffene Dreiecke
  const nx = Math.max(2, Math.round(b / feld)), ny = Math.max(1, Math.round(h / feld)), P = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push([x + ((i + (i && i < nx ? (r() - 0.5) * 0.6 : 0)) * b) / nx, y + ((j + (j && j < ny ? (r() - 0.5) * 0.6 : 0)) * h) / ny]);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const [a, d, e, f] = [j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1].map((k) => P[k]);
    for (const D of [[a, d, e], [d, f, e]]) { c.beginPath(); D.forEach(([u, v], k) => c[k ? 'lineTo' : 'moveTo'](u, v)); c.closePath(); c.fillStyle = mischen(dunkel, hell, 0.12 + r() * 0.86); c.fill(); c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 0.004; c.stroke(); }
  }
}
function grund(c, gen, T, x, y, b, h, r) {
  if (gen === 0) return karo(c, x, y, b, h, r);
  if (gen === 5) { eis(c, x, y, b, h, r, 0.24, T.grund[1], T.grund[0]); flaeche(c, 'rgba(40,120,205,.4)', x, y, b, h); return; } // dunkel genug, dass Karten und Linien darauf zu sehen sind
  const v = c.createRadialGradient(x + b / 2, y + h * 0.45, 0.05, x + b / 2, y + h * 0.45, Math.max(b, h) * 0.58);
  v.addColorStop(0, T.grund[0]); v.addColorStop(1, T.grund[1]); c.fillStyle = v; c.fillRect(x, y, b, h);
  if (gen === 3) { c.globalAlpha = 0.34; for (let i = 0; i * 0.15 < b; i++) linie(c, T.schein[1], 0.004, [x + i * 0.15, y], [x + i * 0.15, y + h]); for (let j = 0; j * 0.15 < h; j++) linie(c, T.schein[1], 0.004, [x, y + j * 0.15], [x + b, y + j * 0.15]); c.globalAlpha = 1; return; }
  for (let i = 0; i < 1500; i++) flaeche(c, `rgba(${r() < 0.5 ? '0,0,0' : '255,250,220'},${0.03 + r() * 0.06})`, x + r() * b, y + r() * h, 0.012, 0.004); // Filz
  if (gen === 2) for (let i = 0; i < 46; i++) { const [px, py, q] = [x + r() * b, y + r() * h, 0.008 + r() * 0.014]; c.fillStyle = `rgba(255,216,130,${0.16 + r() * 0.24})`; c.beginPath(); for (let k = 0; k < 8; k++) c.lineTo(px + Math.cos((k / 4) * Math.PI) * (k % 2 ? q * 0.35 : q), py + Math.sin((k / 4) * Math.PI) * (k % 2 ? q * 0.35 : q)); c.fill(); }
  if (gen === 4) { c.globalAlpha = 0.13; c.fillStyle = T.strich; for (let j = 0; j * 0.13 < h + 0.1; j++) for (let i = 0; i * 0.13 < b + 0.1; i++) { karte(c, ['pik', 'herz', 'kreuz', 'karo'][(i + 2 * j) % 4], x + (i + (j % 2) / 2) * 0.13, y + j * 0.13, 0.024); c.fill(); } c.globalAlpha = 1; }
}
function schuerze(c, gen, T, b, h, r) { // Vorderseite unter der Platte, oben ist y 0
  if (gen === 0) { karo(c, 0, 0, b, h, r); flaeche(c, verlauf(c, 0, 0, 0, h, [0, 'rgba(60,20,10,.05)'], [1, 'rgba(60,20,10,.42)']), 0, 0, b, h); return; }
  if (gen === 5) return eis(c, 0, 0, b, h, r, 0.2);
  if (gen === 1) { const n = Math.round(b / 0.42), s = b / n; holz(c, 0, 0, b, h, '#34160b', '#7a4022', r, true); for (let i = 0; i < n; i++) { holz(c, i * s + 0.04, h * 0.16, s - 0.08, h * 0.68, '#4a2110', '#97562c', r); c.strokeStyle = '#d9ae52'; c.lineWidth = 0.007; c.strokeRect(i * s + 0.055, h * 0.24, s - 0.11, h * 0.52); } return; }
  if (gen === 2) {
    flaeche(c, verlauf(c, 0, 0, 0, h, [0, '#5a1590'], [0.55, '#b02a7a'], [1, '#ff7a30']), 0, 0, b, h);
    const n = Math.round(b / 0.5), s = b / n;
    for (let i = 0; i < n; i++) { for (let k = 0; k < 9; k++) { const w = Math.PI + (k / 9) * Math.PI; c.fillStyle = `rgba(255,240,180,${k % 2 ? 0.05 : 0.17})`; c.beginPath(); c.moveTo((i + 0.5) * s, h); c.lineTo((i + 0.5) * s + Math.cos(w) * s, h + Math.sin(w) * h * 1.4); c.lineTo((i + 0.5) * s + Math.cos(w + 0.35) * s, h + Math.sin(w + 0.35) * h * 1.4); c.save(); c.clip(); flaeche(c, c.fillStyle, i * s, 0, s, h); c.restore(); } c.strokeStyle = '#ffcf6a'; c.lineWidth = 0.013; c.strokeRect(i * s + 0.025, 0.02, s - 0.05, h - 0.04); c.fillStyle = '#ffe9a8'; karte(c, ['pik', 'herz', 'kreuz', 'karo'][i % 4], (i + 0.5) * s, h * 0.5, h * 0.2); c.fill(); }
    return;
  }
  if (gen === 3) {
    flaeche(c, verlauf(c, 0, 0, 0, h, [0, '#140b2c'], [1, '#05030a']), 0, 0, b, h);
    for (let i = 0; i * 0.12 < b; i++) linie(c, 'rgba(61,240,255,.13)', 0.004, [i * 0.12, 0], [i * 0.12, h]);
    const n = Math.round(b / 0.36), s = b / n;
    for (let i = 0; i < n; i++) umranden(c, { ...T, schein: [T.schein[i % 2], ''] }, 0.012, () => karte(c, ['pik', 'herz', 'kreuz', 'karo'][i % 4], (i + 0.5) * s, h * 0.5, Math.min(h * 0.26, s * 0.36)), '#ffffff');
    return;
  }
  flaeche(c, verlauf(c, 0, 0, 0, h, [0, '#a81a34'], [1, '#5a0a18']), 0, 0, b, h); // Samt, gesteppt
  const q = b / Math.round(b / 0.16);
  for (let j = 0; j * q * 0.6 < h + q; j++) for (let i = -1; i * q < b + q; i++) { const x = (i + (j % 2) * 0.5) * q, y = j * q * 0.6, v = c.createRadialGradient(x - 0.02, y - 0.02, 0.004, x, y, q * 0.52); v.addColorStop(0, 'rgba(255,150,150,.4)'); v.addColorStop(0.7, 'rgba(120,10,30,.12)'); v.addColorStop(1, 'rgba(30,0,6,.5)'); c.fillStyle = v; c.beginPath(); c.moveTo(x, y - q * 0.6); c.lineTo(x + q / 2, y); c.lineTo(x, y + q * 0.6); c.lineTo(x - q / 2, y); c.fill(); }
  for (let j = 0; j * q * 0.6 < h + q; j++) for (let i = 0; i * q < b + q; i++) { c.fillStyle = '#ffd768'; c.beginPath(); c.arc((i + ((j + 1) % 2) * 0.5) * q, j * q * 0.6, 0.009, 0, 7); c.fill(); }
}

// ---- Spielflächen ----
const FLAECHEN = {
  blackjack(c, gen, T, r) {
    const [x, z, b, t] = FELDER.blackjack, bogen = (q) => umranden(c, T, 0.012, () => c.arc(0, 0, q, 0.12, Math.PI - 0.12));
    grund(c, gen, T, x, z, b, t, r);
    if (gen === 0) { c.save(); c.beginPath(); c.arc(0, 0, 0.665, 0.25, Math.PI - 0.25); c.arc(0, 0, 0.45, Math.PI - 0.25, 0.25, true); c.closePath(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8; c.fillStyle = '#cfa468'; c.fill(); c.restore(); } else { bogen(0.45); bogen(0.655); }
    bogenschrift(c, T, 'BLACKJACK', 0.545, gen === 0 ? 0.125 : 0.14);
    if (gen) bogenschrift(c, { ...T, schein: null }, 'DEALER ZIEHT BIS 17', 0.7, 0.045, T.strich);
    WINKEL.forEach((w, i) => {
      const kreis = [Math.sin(w) * 0.815, Math.cos(w) * 0.815];
      umranden(c, T, 0.011, () => c.arc(...kreis, 0.082, 0, 7)); if (gen > 1) umranden(c, T, 0.006, () => c.arc(...kreis, 0.062, 0, 7));
      c.save(); c.translate(Math.sin(w) * 1.02, Math.cos(w) * 1.02); c.rotate(-w); umranden(c, T, 0.008, () => c.rect(-0.12, -0.085, 0.24, 0.17)); c.fillStyle = T.strich; c.globalAlpha = 0.6; karte(c, ['pik', 'herz', 'karo'][i], 0, 0, 0.045); c.fill(); c.restore();
    });
  },
  roulette(c, gen, T, r) {
    const [x, z, b, t] = FELDER.roulette, x0 = -0.36, s = 0.135, z0 = -0.52, h = 0.2;
    grund(c, gen, T, x, z, b, t, r);
    if (gen === 0) { c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10; flaeche(c, '#c39a62', x0 - 0.05, z0 - 0.05, 0.145 + 12 * s + 0.1, 3 * h + 0.42); c.restore(); }
    const zelle = (zx, zz, zb, zh, farbe, text, th, opt) => { if (farbe) flaeche(c, farbe, zx, zz, zb, zh); umranden(c, T, 0.009, () => c.rect(zx, zz, zb, zh)); if (text) schreiben(c, { ...T, schein: null }, text, zx + zb / 2, zz + zh / 2, th, { farbe: T.zahl, breit: zb * 0.9, ...opt }); };
    zelle(x0, z0, 0.145, 3 * h, T.gruen, '0', 0.13);
    for (let k = 1; k <= 36; k++) zelle(x0 + 0.145 + Math.floor((k - 1) / 3) * s, z0 + (2 - ((k - 1) % 3)) * h, s, h, ROT.has(k) ? T.rot : T.schwarz, String(k), 0.092);
    const farbe = gen === 0 ? '#2c1610' : gen === 5 ? T.text : T.strich;
    ['1 BIS 12', '13 BIS 24', '25 BIS 36'].forEach((text, i) => zelle(x0 + 0.145 + i * 4 * s, z0 + 3 * h, 4 * s, 0.15, null, text, 0.072, { farbe }));
    ['GERADE', '', '', 'UNGERADE'].forEach((text, i) => { const zx = x0 + 0.145 + i * 3 * s; zelle(zx, z0 + 3 * h + 0.15, 3 * s, 0.17, i === 1 ? T.rot : i === 2 ? T.schwarz : null, text, 0.07, { farbe }); });
  },
  poker(c, gen, T, r) {
    const [x, z, b, t] = FELDER.poker, F = gen === 1 ? { ...T, grund: ['#a02436', '#4a0c18'] } : T, oval = (a, q) => c.ellipse(0, 0, a, q, 0, 0, 7);
    grund(c, gen, F, x, z, b, t, r);
    if (gen === 0) { c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8; c.translate(0, 0.3); c.rotate(-0.03); flaeche(c, '#cfa468', -0.42, -0.1, 0.84, 0.2); c.restore(); schreiben(c, T, 'POKER', 0, 0.3, 0.15, { dreh: -0.03 }); return; }
    umranden(c, F, 0.014, () => oval(1.2, 0.62)); umranden(c, F, 0.007, () => oval(1.16, 0.585));
    for (let k = 0; k < 5; k++) umranden(c, F, 0.007, () => c.rect(-0.445 + k * 0.18, -0.21, 0.15, 0.21)); // hier liegen die gemeinsamen Karten
    schreiben(c, F, 'POKER', 0, 0.27, 0.2);
    ['pik', 'herz', 'karo', 'kreuz'].forEach((art, i) => { c.save(); if (F.schein) { c.shadowColor = F.schein[i % 2]; c.shadowBlur = 16; } c.fillStyle = i % 3 && gen < 3 ? '#e8606a' : F.strich; if (gen === 4) c.fillStyle = F.strich; karte(c, art, [-0.92, -0.68, 0.68, 0.92][i], 0.1, 0.075); c.fill(); c.restore(); });
  },
};

// ---- Karten, Schild, Rad ----
const BLATT = [['A', 'pik'], ['K', 'herz'], ['Q', 'kreuz'], ['J', 'karo'], ['10', 'pik'], ['9', 'herz'], ['7', 'kreuz']];
function kartenMalen(c, [x, y, b, h], T) {
  const s = b / KARTENBILD;
  for (let i = 0; i < KARTENBILD; i++) {
    c.save(); c.translate(x + i * s, y); c.scale(s / 80, h / 112); const v = BLATT[i];
    flaeche(c, v ? '#fbf7ec' : T.ruecken[0], 0, 0, 80, 112); c.strokeStyle = v ? 'rgba(60,40,20,.5)' : T.ruecken[1]; c.lineWidth = v ? 2 : 5; c.strokeRect(v ? 1 : 6, v ? 1 : 6, v ? 78 : 68, v ? 110 : 100);
    if (v) { const farbe = v[1] === 'herz' || v[1] === 'karo' ? '#c81d2a' : '#17181d'; c.fillStyle = farbe; c.font = `900 38px ${SERIFE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v[0], 22, 25); karte(c, v[1], 46, 68, 25); c.fill(); } else for (let j = 0; j < 5; j++) for (let k = 0; k < 7; k++) { c.fillStyle = T.ruecken[1]; karte(c, 'karo', 18 + j * 11, 18 + k * 12.7, 3.6); c.fill(); }
    c.restore();
  }
}
function schildMalen(c, [x, y, b, h], T, text) { // Wellpappe, von Hand beschriftet
  c.save(); c.translate(x, y);
  flaeche(c, '#c69a5e', 0, 0, b, h); for (let i = 0; i < b; i += 8) flaeche(c, 'rgba(110,70,30,.14)', i, 0, 4, h);
  c.font = `900 ${h * 0.56}px ${T.schrift}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = T.text; c.fillText(text, b / 2, h / 2 + 4, b - 40); c.restore();
}
function radMalen(c, [x, y, b], gen, T) { // Zahlen in der Reihenfolge des echten Rads
  const kreis = (f, q) => { c.fillStyle = f; c.beginPath(); c.arc(0, 0, q, 0, 7); c.fill(); }, s = (Math.PI * 2) / 37, r = zufall(gen * 31 + 9);
  c.save(); c.translate(x + b / 2, y + b / 2); c.scale(b / 2, b / 2);
  const rand = ['#8a6238', '#5a2c16', '#ffc24a', '#120a26', '#f0c04a', '#bfe8ff'][gen], innen = ['#a87c48', '#8a4a24', '#6a1f8a', '#1c1040', '#8a1428', '#e8f8ff'][gen];
  kreis(rand, 1); kreis(mischen(rand, '#000000', 0.35), 0.94);
  RAD.forEach((zahl, i) => {
    const a = i * s - s / 2 - Math.PI / 2, farbe = zahl === 0 ? T.gruen : ROT.has(zahl) ? T.rot : T.schwarz;
    for (const [von, bis, f] of [[0.92, 0.66, farbe], [0.66, 0.48, mischen(farbe, '#000000', 0.42)]]) { c.fillStyle = f; c.beginPath(); c.arc(0, 0, von, a, a + s + 0.004); c.arc(0, 0, bis, a + s + 0.004, a, true); c.fill(); }
    c.save(); c.rotate(i * s); schreiben(c, { ...T, schein: null }, String(zahl), 0, -0.79 + (gen === 0 ? (r() - 0.5) * 0.03 : 0), 0.125, { farbe: T.zahl, schrift: gen === 0 ? HAND : BREIT, dreh: gen === 0 ? (r() - 0.5) * 0.3 : 0 }); c.restore();
  });
  c.strokeStyle = gen === 5 ? '#ffffff' : gen === 3 ? T.schein[0] : ['#4a2f16', '#d9ae52', '#ffe9a8', '', '#ffe9a0'][gen]; c.lineWidth = 0.012;
  for (let i = 0; i < 37; i++) { const a = (i - 0.5) * s; c.beginPath(); c.moveTo(Math.sin(a) * 0.48, -Math.cos(a) * 0.48); c.lineTo(Math.sin(a) * 0.92, -Math.cos(a) * 0.92); c.stroke(); }
  for (const q of [0.92, 0.66, 0.48]) { c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); }
  const v = c.createRadialGradient(-0.1, -0.12, 0.02, 0, 0, 0.48); v.addColorStop(0, mischen(innen, '#ffffff', 0.4)); v.addColorStop(1, mischen(innen, '#000000', gen === 5 ? 0.12 : 0.4)); c.fillStyle = v; c.beginPath(); c.arc(0, 0, 0.475, 0, 7); c.fill();
  for (let k = 0; k < 8; k++) { c.save(); c.rotate((k / 8) * Math.PI * 2); c.fillStyle = k % 2 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.14)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 0.47, -Math.PI / 2 - 0.39, -Math.PI / 2 + 0.39); c.fill(); c.restore(); }
  c.restore();
}

// Das ganze Bild einer Tischart in einer Generation
export function tischbild(spiel, gen) {
  const [b, h] = GROSS[spiel], L = LAGEN[spiel], T = TON[gen], r = zufall(gen * 101 + spiel.length * 13 + 3);
  const t = canvasTex(b, h, (c) => {
    flaeche(c, T.grund[1], 0, 0, b, h);
    ausschnitt(c, L.feld, FELDER[spiel][2], FELDER[spiel][0], FELDER[spiel][1], () => FLAECHEN[spiel](c, gen, T, r));
    const lang = 3.6; // die Schürze ist etwa so viele Meter lang
    ausschnitt(c, L.schuerze, lang, 0, 0, () => schuerze(c, gen, T, lang, (lang * L.schuerze[3]) / L.schuerze[2], r));
    kartenMalen(c, L.karten, T);
    if (L.schild && !gen) schildMalen(c, L.schild, T, spiel.toUpperCase());
    if (L.rad) radMalen(c, L.rad, gen, T);
  });
  t.anisotropy = 8;
  return t;
}

// Turm mit den letzten Zahlen, die an diesem Tisch wirklich gefallen sind, die neueste oben
export const TURM = [96, 384];
export function turmMalen(c, gen, zahlen) {
  const T = TON[gen], [b, h] = TURM, n = 7, s = (h - 20) / n;
  flaeche(c, '#07060c', 0, 0, b, h);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < n; i++) {
    const z = zahlen[i], y = 10 + i * s;
    if (z === undefined) { flaeche(c, 'rgba(255,255,255,.06)', 10, y + 4, b - 20, s - 8); continue; }
    flaeche(c, z === 0 ? T.gruen : ROT.has(z) ? T.rot : mischen(T.schwarz, '#5a607a', 0.3), 8, y + 3, b - 16, s - 6);
    if (!i) { c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.strokeRect(8, y + 3, b - 16, s - 6); }
    c.font = `900 ${i ? 36 : 42}px ${BREIT}`; c.fillStyle = '#ffffff'; c.fillText(String(z), b / 2, y + s / 2 + 2);
  }
}
