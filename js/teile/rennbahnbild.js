// Alles Gemalte beim Pferderennen: der Boden mit Sand und Wiese und die Tafel mit den Quoten, je Generation anders. rennbahn.js baut daraus die Bahn.
import { RENNEN } from '../balance.js';
import { rennQuote } from '../spiele.js';
import { faktorText } from '../zahlen.js';
import { zufall } from './bausatz.js';
import { flaeche, verlauf, wolke, linie, mischen } from './raumbild.js';

// ---- Boden, gezeichnet in Metern: Mitte der Bahn bei 0, vorne ist y positiv ----
export const JE_METER = 92; // Bildpunkte
// sand: [hell, dunkel], wiese: [hell, dunkel]
const FARBEN = [
  { sand: ['#a08b69', '#6f5a40'], wiese: ['#8b8148', '#5f5730'] }, { sand: ['#bb9a68', '#8a6a42'], wiese: ['#64a04c', '#3f7a34'] }, { sand: ['#c29d68', '#936f42'], wiese: ['#4c9a44', '#2e7434'] },
  { sand: ['#23233c', '#0d0d1a'], wiese: ['#0f2a2c', '#07140f'] }, { sand: ['#ddb978', '#b0833f'], wiese: ['#2f8038', '#195424'] }, { sand: ['#3f78c4', '#234f96'], wiese: ['#152f72', '#081a4c'] },
];
function oval(c, g, R) { c.moveTo(-g, -R); c.lineTo(g, -R); c.arc(g, 0, R, -Math.PI / 2, Math.PI / 2); c.lineTo(-g, R); c.arc(-g, 0, R, Math.PI / 2, Math.PI * 1.5); c.closePath(); }
const ring = (c, farbe, dick, g, R) => { c.strokeStyle = farbe; c.lineWidth = dick; c.beginPath(); oval(c, g, R); c.stroke(); };
function facetten(c, x, y, b, h, gross, dunkel, hell, r) { // geschliffenes Eis, dunkel und ruhig, damit man die Einhörner darauf gut sieht
  const nx = Math.round(b / gross), ny = Math.round(h / gross), P = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push([x + (i + (i && i < nx ? (r() - 0.5) * 0.7 : 0)) * b / nx, y + (j + (j && j < ny ? (r() - 0.5) * 0.7 : 0)) * h / ny]);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const [p, q, s, t] = [0, 1, nx + 1, nx + 2].map((k) => P[j * (nx + 1) + i + k]);
    for (const D of r() < 0.5 ? [[p, q, s], [q, t, s]] : [[p, q, t], [p, t, s]]) { c.beginPath(); for (const e of D) c.lineTo(...e); c.closePath(); c.fillStyle = mischen(dunkel, hell, r()); c.fill(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 0.012; c.stroke(); }
  }
}
export function bodenMalen(c, gen, { g, b, breit }) {
  const r = zufall(gen * 131 + 7), { sand, wiese } = FARBEN[gen], a = g + b, innen = b - breit, streuen = (n, tun) => { for (let i = 0; i < n; i++) tun((r() * 2 - 1) * a, (r() * 2 - 1) * b); }, m2 = 4 * a * b;
  // Sand, auch in den Ecken des Bildes: Sonst schimmert am Rand der Bahn Schwarz durch
  c.save();
  flaeche(c, mischen(sand[0], sand[1], 0.35), -a, -b, 2 * a, 2 * b);
  if (gen === 5) facetten(c, -a, -b, 2 * a, 2 * b, 0.9, sand[1], sand[0], r);
  if (gen !== 3 && gen !== 5) {
    streuen(m2 * 1.6, (x, y) => wolke(c, r() < 0.5 ? '40,24,10' : '255,236,200', 0.05 + r() * 0.06, x, y, 0.2 + r() * 0.5));
    for (let R = innen; R < b; R += 0.075) ring(c, r() < 0.5 ? 'rgba(50,30,12,.13)' : 'rgba(255,240,210,.12)', 0.022, g, R + r() * 0.03); // Spuren der Egge
    streuen(m2 * 22, (x, y) => flaeche(c, r() < 0.55 ? `rgba(40,24,8,${0.1 + r() * 0.3})` : `rgba(255,244,220,${0.1 + r() * 0.3})`, x, y, 0.014 + r() * 0.03, 0.014 + r() * 0.02));
    streuen(m2 * 2.2, (x, y) => { c.strokeStyle = `rgba(44,26,10,${0.16 + r() * 0.2})`; c.lineWidth = 0.03; c.beginPath(); c.arc(x, y, 0.05 + r() * 0.02, r() * 7, r() * 7 + 4); c.stroke(); }); // Hufabdrücke
    for (const [R, d, s] of [[innen + 0.45, 0.8, 0.1], [innen + 0.4, 0.4, 0.1]]) ring(c, `rgba(50,28,10,${s})`, d, g, R); // hier laufen die meisten
  }
  if (gen === 0) streuen(m2 * 0.5, (x, y) => { c.save(); c.translate(x, y); c.rotate(r() * 7); flaeche(c, '#d8bf72', -0.07, 0, 0.1 + r() * 0.1, 0.012); c.restore(); }); // Stroh
  if (gen === 4) streuen(m2 * 5, (x, y) => flaeche(c, r() < 0.5 ? 'rgba(255,240,170,.9)' : 'rgba(255,255,255,.75)', x, y, 0.016, 0.016)); // Goldstaub
  if (gen === 3) { // sechs Spuren aus Licht
    c.save(); c.shadowBlur = 16;
    for (let k = 1; k < 6; k++) { const f = k % 2 ? '#22e0ff' : '#ff2d8e'; c.shadowColor = f; c.globalAlpha = 0.75; c.setLineDash([0.5, 0.35]); ring(c, f, 0.028, g, innen + (breit * k) / 6); }
    c.restore();
  }
  if (gen === 5) { c.globalAlpha = 0.5; for (let k = 1; k < 6; k++) ring(c, '#ffffff', 0.02, g, innen + (breit * k) / 6); c.globalAlpha = 1; }
  for (const [d, s] of [[0.7, 0.07], [0.42, 0.09], [0.2, 0.12]]) { ring(c, `rgba(0,0,0,${s})`, d, g, b); ring(c, `rgba(0,0,0,${s})`, d, g, innen); } // Schatten am Geländer
  // Wiese
  c.beginPath(); oval(c, g, innen); c.clip();
  if (gen === 5) facetten(c, -a, -b, 2 * a, 2 * b, 0.6, wiese[1], wiese[0], r); else flaeche(c, mischen(wiese[0], wiese[1], 0.4), -a, -b, 2 * a, 2 * b);
  const T = innen, L = g + innen, halme = (n, hell, dunkel) => { for (let i = 0; i < n; i++) { const x = (r() * 2 - 1) * L, y = (r() * 2 - 1) * T, h = 0.05 + r() * 0.07; linie(c, r() < 0.5 ? hell : dunkel, 0.012, [x, y], [x + (r() - 0.5) * 0.05, y - h]); } };
  if (gen === 0) { for (let i = 0; i < 14; i++) wolke(c, '130,104,62', 0.55, (r() * 2 - 1) * L, (r() * 2 - 1) * T, 0.25 + r() * 0.5, 0.6); halme(L * T * 90, 'rgba(190,176,104,.7)', 'rgba(70,64,30,.6)'); }
  if (gen === 1 || gen === 2 || gen === 4) {
    for (let k = 0, x = -L; x < L; x += 0.62, k++) if (k % 2) flaeche(c, 'rgba(255,255,220,.1)', x, -T, 0.62, 2 * T); // gemäht
    halme(L * T * 110, 'rgba(200,240,150,.3)', 'rgba(10,50,16,.32)');
    if (gen === 1) for (let i = 0; i < L * T * 14; i++) { const x = (r() * 2 - 1) * L, y = (r() * 2 - 1) * T; c.fillStyle = ['#ffffff', '#ffe36a', '#ff9ac0'][i % 3]; c.beginPath(); c.arc(x, y, 0.022, 0, 7); c.fill(); }
    ring(c, gen === 4 ? '#e8bd55' : 'rgba(255,255,255,.75)', 0.07, g, innen - 0.16);
    if (gen === 4) for (const s of [-1, 0, 1]) { // Zierbeete mit rotem Kies und Gold
      const x = s * g * 0.92, q = Math.min(T * 0.62, 1.15);
      for (const [f, k] of [['#7a1424', 1], ['#e8bd55', 0.86], ['#1f6a2c', 0.8]]) { c.fillStyle = f; c.beginPath(); c.arc(x, 0, q * k, 0, 7); c.fill(); }
      c.strokeStyle = '#e8bd55'; c.lineWidth = 0.05; for (let k = 0; k < 8; k++) { c.save(); c.translate(x, 0); c.rotate((k / 8) * Math.PI * 2); c.beginPath(); c.moveTo(0, -q * 0.2); c.bezierCurveTo(q * 0.3, -q * 0.3, q * 0.26, -q * 0.7, 0, -q * 0.72); c.bezierCurveTo(-q * 0.26, -q * 0.7, -q * 0.3, -q * 0.3, 0, -q * 0.2); c.stroke(); c.restore(); }
    }
  }
  if (gen === 3) { // Waben aus Licht
    c.save(); c.shadowBlur = 12; c.shadowColor = '#22e0ff'; c.strokeStyle = 'rgba(80,240,255,.55)'; c.lineWidth = 0.02;
    const q = 0.34; for (let j = -8; j < 9; j++) for (let i = -24; i < 25; i++) { const x = (i + (j % 2) * 0.5) * q * 1.75, y = j * q * 1.52; if (Math.abs(x) > L || Math.abs(y) > T) continue; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(x + Math.sin((k / 3) * Math.PI) * q, y + Math.cos((k / 3) * Math.PI) * q); c.closePath(); c.stroke(); }
    c.restore();
  }
  if (gen === 5) { for (let i = 0; i < L * T * 26; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; c.beginPath(); c.arc((r() * 2 - 1) * L, (r() * 2 - 1) * T, 0.008 + r() * 0.016, 0, 7); c.fill(); } ring(c, '#ffffff', 0.05, g, innen - 0.12); }
  c.restore();
}

// ---- Tafel, gezeichnet in Bildpunkten: oben die sechs Tiere mit ihren Quoten, darunter die Schilder für Ziel und Start ----
export const TAFEL = { b: 1320, h: 275, schild: 105 }, SCHILDER = [['ZIEL', 0, 330], ['START', 330, 330]]; // Text, x, Breite
const TAFELN = [
  { grund: '#26382d', schrift: '#f2ecd9', stark: '#fff6d0', art: '"Segoe Print", "Comic Sans MS", cursive', schild: ['#a9824f', '#2a1a10'] },
  { grund: '#1c4a34', schrift: '#f6efdc', stark: '#ffd76a', art: 'Georgia, serif', schild: ['#c8202c', '#ffffff'] },
  { grund: '#120c06', schrift: '#ffc25a', stark: '#ffe2a0', art: '"Courier New", monospace', schild: ['#ffffff', '#c8202c'] },
  { grund: '#07060f', schrift: '#8af4ff', stark: '#ff8ad0', art: '"Arial Black", Arial, sans-serif', schild: ['#0c0a1c', '#ff5ad0'], schein: '#22b8ff' },
  { grund: '#4a0a18', schrift: '#ffe2a0', stark: '#fff0c0', art: 'Georgia, serif', schild: ['#5a0c1c', '#ffd76a'] },
  { grund: '#0f2c66', schrift: '#e6f6ff', stark: '#ffffff', art: '"Trebuchet MS", sans-serif', schild: ['#dff2ff', '#1c4a9a'], schein: '#6ac8ff' },
];
const hex = (f) => `#${f.toString(16).padStart(6, '0')}`;
export const quotenText = (vorteil, form) => form.map((n) => faktorText(rennQuote(vorteil, RENNEN.chancen[n])));
// form: Tier -> Nummer der Chance, vorteil: Hausvorteil für dieses Rennen, sieger: Tier oder null
export function tafelMalen(c, gen, { form, vorteil, sieger = null }) {
  const { b, h, schild } = TAFEL, T = TAFELN[gen], je = b / 6, r = zufall(gen * 17 + 3), text = (t, x, y, gross, farbe, breit) => { c.font = `900 ${gross}px ${T.art}`; c.fillStyle = farbe; c.fillText(t, x, y, breit); };
  c.save();
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowBlur = 0; c.globalAlpha = 1;
  flaeche(c, T.grund, 0, 0, b, h);
  if (gen === 0) for (let i = 0; i < 60; i++) wolke(c, '235,235,220', 0.05, r() * b, r() * h, 30 + r() * 70); // verwischte Kreide
  else flaeche(c, verlauf(c, 0, 0, 0, h, [0, 'rgba(255,255,255,.14)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.3)']), 0, 0, b, h);
  quotenText(vorteil, form).forEach((quote, i) => {
    const x = (i + 0.5) * je, gewonnen = i === sieger;
    c.globalAlpha = sieger === null || gewonnen ? 1 : 0.32; // nach dem Rennen steht der Sieger im Licht
    if (gewonnen) { flaeche(c, 'rgba(255,255,255,.2)', x - je / 2, 0, je, h); c.strokeStyle = T.stark; c.lineWidth = 9; c.strokeRect(x - je / 2 + 8, 8, je - 16, h - 16); } else if (i) linie(c, 'rgba(255,255,255,.16)', 3, [x - je / 2, 20], [x - je / 2, h - 20]);
    flaeche(c, hex(RENNEN.farben[i]), x - 44, 20, 88, 82);
    text(i + 1, x, 65, 78, '#ffffff', 80);
    if (T.schein) { c.shadowColor = T.schein; c.shadowBlur = 18; }
    text(gewonnen ? 'SIEGER' : RENNEN.namen[i], x, 134, 32, gewonnen ? T.stark : T.schrift, je - 26);
    text(quote, x, 210, 74, gewonnen ? T.stark : T.schrift, je - 24);
    c.shadowBlur = 0;
  });
  c.globalAlpha = 1;
  if (gen === 2) { c.fillStyle = 'rgba(0,0,0,.34)'; for (let x = 0; x < b; x += 5) c.fillRect(x, 0, 1.6, h); for (let y = 0; y < h; y += 5) c.fillRect(0, y, b, 1.6); } // Lämpchen
  for (const [was, x, breit] of SCHILDER) {
    flaeche(c, T.schild[0], x, h, breit, schild);
    c.strokeStyle = T.schild[1]; c.lineWidth = 7; c.strokeRect(x + 9, h + 9, breit - 18, schild - 18);
    text(was, x + breit / 2, h + schild / 2 + 3, 72, T.schild[1], breit - 50);
  }
  c.restore();
}
