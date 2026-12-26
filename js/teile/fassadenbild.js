// Alles Gemalte am Eingang von aussen, in sechs Ausführungen (fassade.js baut daraus das Haus): Mauer, Gehweg, Schild. Gezeichnet wird in Metern, oben ist y 0.
import * as THREE from 'three';
import { canvasTex } from './helfer.js';
import { mischen, flaeche, verlauf, wolke, linie, klecks, riss, koerner, marmor, holz, neon, zeichen, ziegel } from './raumbild.js';

export const NEON = ['#ff2d8e', '#22e0ff', '#a64bff', '#ffc23a']; // die Farben der Neonfassade
export const rgb = (f) => { const t = new THREE.Color(f).convertLinearToSRGB(); return [t.r, t.g, t.b].map((v) => Math.round(v * 255)).join(); };
// Schrift in Metern: hoch = Schriftgrösse. malen: was mit dem Text geschieht, sonst füllen
function schrift(c, text, x, y, hoch, art, malen = (t) => c.fillText(t, 0, 0)) {
  c.save(); c.translate(x, y); c.scale(hoch / 100, hoch / 100); c.font = art; c.textAlign = 'center'; c.textBaseline = 'middle'; malen(text); c.restore();
}

// ---- Mauern: (c, Breite, Höhe, R). R.felder und R.oben: Mitten der Felder und Fenster, gezählt von der Mitte des Hauses ----
export const MAUERN = [
  (c, b, h, { r, felder }) => { // Putz, der abfällt, darunter Ziegel. Die alte Aufschrift ist noch zu ahnen.
    flaeche(c, '#a39678', 0, 0, b, h);
    for (let i = 0; i < b * h * 1.1; i++) wolke(c, r() < 0.55 ? '70,58,42' : '216,204,176', 0.07 + r() * 0.12, r() * b, r() * h, 0.4 + r() * 1.3);
    c.globalAlpha = 0.3; c.fillStyle = '#4a2c22'; schrift(c, 'LAGERHAUS', b / 2 + felder[1] - 0.2, h * 0.38, 0.8, '900 100px Georgia, serif'); c.globalAlpha = 1;
    flaeche(c, verlauf(c, 0, h - 1.5, 0, h, [0, 'rgba(44,34,24,0)'], [1, 'rgba(44,34,24,.72)']), 0, h - 1.5, b, 1.5);
    for (let i = 0; i < b * 0.62; i++) { // abgeplatzt
      const x = r() * b, unten = r() < 0.5, y = unten ? h - r() * 1.6 : r() * h * 0.8, q = 0.22 + r() ** 2 * 0.95;
      c.save(); klecks(c, x, y, q * 1.35, q, r); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 9; c.fillStyle = '#c9bda0'; c.fill(); c.shadowBlur = 0; c.clip();
      if (r() < 0.78) { ziegel(c, x - q * 1.9, y - q * 1.5, q * 3.8, q * 3, r); wolke(c, '30,20,14', 0.4, x, y - q * 0.8, q); } else flaeche(c, 'rgba(132,116,92,.6)', x - 3, y - 3, 6, 6);
      c.restore();
    }
    for (let i = 0; i < b * 0.5; i++) { const x = r() * b, l = 1 + r() * 2.4, q = 0.14 + r() * 0.36; flaeche(c, verlauf(c, 0, 0, 0, l, [0, 'rgba(52,40,26,.55)'], [1, 'rgba(52,40,26,0)']), x - q / 2, 0, q, l); } // Wasserspuren vom Dach
    for (let i = 0; i < b * 0.6; i++) riss(c, r() * b, r() * h * 0.7, 1 + r() * 1.1, 0.7 + r() * 1.3, r, 0.013);
    koerner(c, b, h, b * h * 8, r);
    const [x, y] = [b / 2 + felder[0] + 0.62, h - 1.5]; // Gekritzel und alte Zettel
    c.save(); c.translate(x, y); c.rotate(-0.12); c.fillStyle = 'rgba(178,30,44,.85)'; schrift(c, '777', 0, 0, 0.46, '900 100px "Segoe Print", "Comic Sans MS", cursive'); c.restore();
    for (const [dx, dy, w, f] of [[felder[0] - 0.5, 1.75, -0.06, '#d9cda9'], [felder[0] - 0.02, 1.62, 0.08, '#cfd2c0'], [felder.at(-1) + 0.2, 1.7, 0.05, '#d9c7a4']]) {
      c.save(); c.translate(b / 2 + dx, h - dy); c.rotate(w); flaeche(c, 'rgba(0,0,0,.35)', -0.2, -0.27, 0.46, 0.62); flaeche(c, f, -0.23, -0.31, 0.46, 0.62); flaeche(c, 'rgba(150,40,34,.8)', -0.17, -0.24, 0.34, 0.1);
      for (let i = 0; i < 6; i++) flaeche(c, 'rgba(50,40,30,.55)', -0.17, -0.07 + i * 0.056, 0.22 + r() * 0.12, 0.016);
      c.restore();
    }
  },
  (c, b, h, { r, oben, fensterY }) => { // saubere Ziegel mit hellen Fugen, stehende Reihen über den Fenstern
    flaeche(c, '#c9b79c', 0, 0, b, h);
    const zh = 0.115, zb = 0.36;
    for (let j = 0; j * zh < h; j++) for (let i = -1; i * zb < b; i++) flaeche(c, mischen('#9c3f2a', r() < 0.5 ? '#7a2c1e' : '#bb5c40', r() * 0.62), (i + (j % 2) / 2) * zb + 0.008, j * zh + 0.007, zb - 0.016, zh - 0.014);
    for (let i = 0; i < b * h * 0.3; i++) wolke(c, '40,16,10', 0.08 + r() * 0.08, r() * b, r() * h, 0.5 + r());
    for (const x of oben) for (let k = -7; k <= 7; k++) { c.save(); c.translate(b / 2 + x + k * 0.112, h - fensterY - 0.83); c.rotate(k * 0.03); flaeche(c, '#c9b79c', -0.056, -0.15, 0.112, 0.3); flaeche(c, mischen('#b0523a', '#d07a5a', r() * 0.6), -0.048, -0.143, 0.096, 0.286); c.restore(); }
  },
  (c, b, h, { achsen, mitte, r }) => { // Lichterpalast der Zwanziger: weinrote Felder mit goldenen Strahlen
    flaeche(c, '#4a0d1c', 0, 0, b, h);
    for (let x = 0; x < b; x += 0.16) flaeche(c, verlauf(c, x, 0, x + 0.16, 0, [0, 'rgba(0,0,0,.34)'], [0.45, 'rgba(255,150,140,.13)'], [1, 'rgba(0,0,0,.28)']), x, 0, 0.16, h); // Rillen
    const orte = [...achsen].sort((a, z) => a - z);
    for (let i = 1; i < orte.length; i++) {
      const x0 = b / 2 + orte[i - 1] + 0.34, w = orte[i] - orte[i - 1] - 0.68;
      if (w > 2 * mitte - 1) continue;
      for (const [y, t] of [[h - 4.55, 3.7], [0.42, h - 5.35]]) {
        flaeche(c, 'rgba(120,20,44,.75)', x0, y, w, t);
        c.strokeStyle = '#e0ae48'; c.lineWidth = 0.035; c.strokeRect(x0, y, w, t); c.lineWidth = 0.014; c.strokeRect(x0 + 0.09, y + 0.09, w - 0.18, t - 0.18);
      }
      c.save(); c.beginPath(); c.rect(x0 + 0.12, h - 4.43, w - 0.24, 1.0); c.clip(); // Fächer oben im Feld
      for (let k = 0; k <= 12; k++) { const a = Math.PI + (k / 12) * Math.PI; linie(c, k % 2 ? '#8a5a24' : '#e8bd55', 0.02, [x0 + w / 2, h - 3.45], [x0 + w / 2 + Math.cos(a) * 1.6, h - 3.45 + Math.sin(a) * 1.0]); }
      c.restore();
    }
    for (let k = 0; k <= 26; k++) { const a = Math.PI + (k / 26) * Math.PI; linie(c, k % 2 ? 'rgba(232,189,85,.35)' : 'rgba(232,189,85,.75)', 0.03, [b / 2 + Math.cos(a) * 1.2, h - 4.1 + Math.sin(a) * 0.5], [b / 2 + Math.cos(a) * mitte * 1.02, h - 4.1 + Math.sin(a) * (h - 4.3)]); }
    koerner(c, b, h, b * h * 4, r, '20,4,8', '255,200,190', 0.1);
  },
  (c, b, h, { achsen, felder, bogen: [bx, by, bh], r }) => { // schwarze Platten, auf denen das Neon widerscheint
    flaeche(c, '#0d0d18', 0, 0, b, h);
    const n = Math.round(b / 1.1), s = b / n, t = h / 6;
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { flaeche(c, verlauf(c, i * s, j * t, (i + 1) * s, (j + 1) * t, [0, `rgba(96,92,140,${0.16 + r() * 0.12})`], [1, 'rgba(20,18,34,.2)']), i * s + 0.012, j * t + 0.012, s - 0.024, t - 0.024); }
    felder.forEach((x, i) => { for (const [f, y, q] of [[NEON[i % 4], h - 2.3, 1.5], [NEON[(i + 1) % 4], 1.25, 1.3]]) wolke(c, rgb(f), 0.4, b / 2 + x, y, q); });
    achsen.forEach((x, i) => wolke(c, rgb(NEON[(i + 1) % 2]), 0.32, b / 2 + x, h - 2.4, 0.7, 4));
    for (const [d, f] of [[0, NEON[0]], [0.22, NEON[2]], [0.44, NEON[1]]]) for (const [dick, a] of [[1.1, 0.08], [0.6, 0.12], [0.26, 0.2]]) { c.strokeStyle = `rgba(${rgb(f)},${a})`; c.lineWidth = dick; c.beginPath(); c.moveTo(b / 2 - bx + d, h); c.lineTo(b / 2 - bx + d, h - by); c.ellipse(b / 2, h - by, bx - d, bh - d, 0, Math.PI, 0); c.lineTo(b / 2 + bx - d, h); c.stroke(); }
    flaeche(c, verlauf(c, 0, h - 1.1, 0, h, [0, `rgba(${rgb(NEON[0])},0)`], [1, `rgba(${rgb(NEON[0])},.4)`]), 0, h - 1.1, b, 1.1);
  },
  (c, b, h, { r, felder, feld }) => { // heller Marmor in Blöcken, in den Feldern goldene Rahmen
    const s = 1.15, t = 0.62, steine = Array.from({ length: 9 }, () => { // neun Steine malen und immer wieder setzen, das geht viel schneller als jeden einzeln
      const q = document.createElement('canvas'), g = q.getContext('2d');
      q.width = 97; q.height = 52; g.scale(97 / s, 52 / t); marmor(g, 0, 0, s, t, mischen('#eadcc0', '#d8c39c', r() * 0.7), '#a8875a', r, 0.3);
      return q;
    });
    for (let j = 0; j * t < h; j++) for (let i = -1; i * s < b; i++) { const x = (i + (j % 2) / 2) * s, y = h - (j + 1) * t; c.drawImage(steine[Math.floor(r() * 9)], x, y, s, t); linie(c, 'rgba(255,250,236,.75)', 0.022, [x + 0.02, y + t - 0.02], [x + 0.02, y + 0.02], [x + s - 0.02, y + 0.02]); linie(c, 'rgba(112,82,44,.55)', 0.022, [x + s - 0.01, y + 0.02], [x + s - 0.01, y + t - 0.01], [x + 0.02, y + t - 0.01]); }
    for (const x of felder) { c.strokeStyle = '#d39c2e'; c.lineWidth = 0.05; c.strokeRect(b / 2 + x - feld / 2 + 0.52, h - 4.5, feld - 1.04, 3.75); }
  },
  null, // Der Diamantpalast ist aus echten Facetten gebaut
];

// ---- Gehweg: ein Stück von fünf Metern, das sich wiederholt ----
const platten = (c, k, n, fuge, ton, r, rand = 0.03) => { flaeche(c, fuge, 0, 0, k, k); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const s = k / n; flaeche(c, ton(i, j, r()), i * s + rand, j * s + rand, s - 2 * rand, s - 2 * rand); flaeche(c, 'rgba(255,255,255,.12)', i * s + rand, j * s + rand, s - 2 * rand, 0.02); } };
const WEGE = [
  (c, k, r) => { // Beton mit Rissen, in den Fugen wächst Gras
    platten(c, k, 2, '#3c3a30', (i, j, t) => mischen('#8a857a', '#6a665c', t), r, 0.035);
    for (let i = 0; i < 26; i++) wolke(c, r() < 0.6 ? '40,36,30' : '190,184,170', 0.1 + r() * 0.12, 0.6 + r() * (k - 1.2), 0.6 + r() * (k - 1.2), 0.3 + r() * 0.5);
    for (let i = 0; i < 4; i++) riss(c, 0.8 + r() * 3, 0.8 + r() * 3, r() * 6, 0.7 + r() * 0.8, r, 0.016);
    for (let i = 0; i < 70; i++) { const q = r() < 0.5, x = q ? k / 2 + (r() - 0.5) * 0.1 : r() * k, y = q ? r() * k : k / 2 + (r() - 0.5) * 0.1; linie(c, r() < 0.5 ? '#5f7a3a' : '#7f9a4a', 0.02, [x, y], [x + (r() - 0.5) * 0.16, y + (r() - 0.5) * 0.16]); }
    koerner(c, k, k, 700, r);
  },
  (c, k, r) => platten(c, k, 4, '#6f7378', (i, j) => { const g = 128 + ((i * 5 + j * 3) % 4) * 7; return `rgb(${g},${g + 2},${g + 6})`; }, r),
  (c, k, r) => { platten(c, k, 5, '#4e3f3c', (i, j, t) => ((i + j) % 2 ? mischen('#a08c80', '#b7a294', t) : mischen('#6f4a48', '#855a55', t)), r, 0.018); koerner(c, k, k, 500, r); },
  (c, k, r) => { platten(c, k, 5, '#07070c', (i, j, t) => mischen('#2b2c3a', '#3a3b4e', t), r, 0.014); for (let i = 0; i < 12; i++) wolke(c, '150,150,210', 0.07, r() * k, r() * k, 0.5); },
  (c, k, r) => { // zwei Sorten Marmor mit goldenen Rauten
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) marmor(c, i * k / 4, j * k / 4, k / 4, k / 4, (i + j) % 2 ? '#eadcc2' : '#d2b98f', '#a5845a', r, 0.3);
    for (let i = 0; i <= 4; i++) for (const q of [[[i * k / 4, 0], [i * k / 4, k]], [[0, i * k / 4], [k, i * k / 4]]]) linie(c, '#c8942e', 0.03, ...q);
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const [x, y] = [i * k / 4, j * k / 4]; c.fillStyle = '#7d1226'; c.beginPath(); c.moveTo(x, y - 0.17); c.lineTo(x + 0.17, y); c.lineTo(x, y + 0.17); c.lineTo(x - 0.17, y); c.fill(); }
  },
  (c, k, r) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) marmor(c, i * k / 4, j * k / 4, k / 4, k / 4, (i + j) % 2 ? '#1d3368' : '#152650', '#6f9ce8', r, 0.5); for (let i = 0; i <= 4; i++) { linie(c, '#5f8fd8', 0.02, [i * k / 4, 0], [i * k / 4, k]); linie(c, '#5f8fd8', 0.02, [0, i * k / 4], [k, i * k / 4]); } for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const [x, y] = [i * k / 4, j * k / 4]; c.fillStyle = '#bfe2ff'; c.beginPath(); c.moveTo(x, y - 0.12); c.lineTo(x + 0.12, y); c.lineTo(x, y + 0.12); c.lineTo(x - 0.12, y); c.fill(); } },
];
export const wegbild = (n, r, lang, tief) => canvasTex(512, 512, (c, w) => { c.scale(w / 5, w / 5); WEGE[n](c, 5, r); }, lang / 5, tief / 5);

// ---- Schilder: [Breite, Höhe, malen(c, Breite, Höhe, r), durchsichtig?] ----
const SCHREIBSCHRIFT = '100px "Segoe Print", "Comic Sans MS", "Marker Felt", cursive', SERIFEN = 'Georgia, "Times New Roman", serif';
function gesperrt(c, text, x, y, hoch, breit, art, malen) { // auf eine feste Breite gesperrt: zwischen allen Buchstaben ist gleich viel Luft
  c.save(); c.font = art; const w = [...text].map((b) => c.measureText(b).width * hoch / 100); c.restore();
  const luft = (breit - w.reduce((a, b) => a + b, 0)) / (text.length - 1);
  let links = x - breit / 2;
  [...text].forEach((b, i) => { schrift(c, b, links + w[i] / 2, y, hoch, art, malen); links += w[i] + luft; });
}
export const SCHILDER = [
  [3.9, 1.12, (c, b, h, r) => { // vier Bretter, von Hand bemalt
    for (let i = 0; i < 4; i++) { const x = 0.05 + r() * 0.16, w = b - x - 0.04 - r() * 0.16; holz(c, x, i * h / 4 + 0.012, w, h / 4 - 0.024, '#4a3020', '#a47c50', r, true); flaeche(c, 'rgba(20,10,4,.35)', x, (i + 1) * h / 4 - 0.05, w, 0.035); for (const u of [x + 0.12, x + w - 0.12]) { c.fillStyle = '#2a2420'; c.beginPath(); c.arc(u, (i + 0.5) * h / 4, 0.022, 0, 7); c.fill(); } }
    c.fillStyle = '#f0e6cc'; c.globalAlpha = 0.95; gesperrt(c, 'CASINO', b / 2, h / 2 + 0.02, 0.86, 3.2, `900 ${SCHREIBSCHRIFT}`); c.globalAlpha = 1;
    for (const x of [1.05, 2.2, 2.75]) flaeche(c, 'rgba(240,230,204,.85)', x, h * 0.68, 0.035, 0.14 + r() * 0.16); // heruntergelaufene Farbe
  }, true],
  [5.6, 1.05, (c, b, h) => {
    flaeche(c, '#12382c', 0, 0, b, h); flaeche(c, verlauf(c, 0, 0, 0, h, [0, 'rgba(255,255,255,.16)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.25)']), 0, 0, b, h);
    c.strokeStyle = '#e6c67a'; c.lineWidth = 0.035; c.strokeRect(0.12, 0.12, b - 0.24, h - 0.24);
    c.fillStyle = 'rgba(0,0,0,.45)'; gesperrt(c, 'CASINO', b / 2 + 0.02, h / 2 + 0.05, 0.78, 4.1, `bold 100px ${SERIFEN}`); c.fillStyle = '#fff3cf'; gesperrt(c, 'CASINO', b / 2, h / 2 + 0.02, 0.78, 4.1, `bold 100px ${SERIFEN}`);
  }],
  [6.6, 1.25, (c, b, h) => {
    flaeche(c, verlauf(c, 0, 0, 0, h, [0, '#d8203a'], [1, '#8c0a20']), 0, 0, b, h);
    for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2; c.fillStyle = 'rgba(255,190,120,.16)'; c.beginPath(); c.moveTo(b / 2, h / 2); c.lineTo(b / 2 + Math.cos(a) * b, h / 2 + Math.sin(a) * b); c.lineTo(b / 2 + Math.cos(a + 0.11) * b, h / 2 + Math.sin(a + 0.11) * b); c.fill(); }
    for (const s of [-1, 1]) { c.save(); c.translate(b / 2 + s * (b / 2 - 0.62), h / 2); c.fillStyle = '#ffe9a8'; c.beginPath(); for (let i = 0; i < 10; i++) { const w = (i / 10) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? 0.13 : 0.31; c.lineTo(Math.cos(w) * q, Math.sin(w) * q); } c.fill(); c.restore(); }
    c.fillStyle = 'rgba(60,0,10,.6)'; gesperrt(c, 'CASINO', b / 2 + 0.03, h / 2 + 0.08, 1.0, 4.5, `900 100px ${SERIFEN}`); c.fillStyle = '#fff6da'; gesperrt(c, 'CASINO', b / 2, h / 2 + 0.03, 1.0, 4.5, `900 100px ${SERIFEN}`);
  }],
  [6.4, 2.3, (c, b, h) => { // Leuchtschrift aus Röhren, so gross, wie sie Platz hat
    const art = `italic 900 100px "Brush Script MT", "Segoe Script", ${SERIFEN}`;
    c.save(); c.font = art; const gross = Math.min(2.1, b * 0.84 / (c.measureText('Casino').width / 100)); c.restore();
    const text = () => schrift(c, 'Casino', b / 2, h * 0.5, gross, art, (t) => c.strokeText(t, 0, 0));
    c.lineJoin = c.lineCap = 'round';
    for (const [f, dick, schein] of [[NEON[0], 6, 60], [NEON[0], 4.4, 26], ['#ffe4f1', 1.9, 4]]) { c.strokeStyle = f; c.shadowColor = NEON[0]; c.shadowBlur = schein; c.lineWidth = dick; text(); }
    c.shadowBlur = 0;
    neon(c, NEON[1], 0.035, () => { c.beginPath(); c.moveTo(b * 0.16, h * 0.93); c.quadraticCurveTo(b / 2, h * 0.84, b * 0.84, h * 0.93); c.stroke(); });
  }, true],
  [6.2, 1.2, (c, b, h) => { // goldene Buchstaben auf dem Marmor
    c.fillStyle = 'rgba(70,40,10,.55)'; gesperrt(c, 'CASINO', b / 2 + 0.035, h / 2 + 0.06, 1.16, 5.5, `bold 100px ${SERIFEN}`);
    gesperrt(c, 'CASINO', b / 2, h / 2, 1.16, 5.5, `bold 100px ${SERIFEN}`, (t) => { const v = c.createLinearGradient(0, -42, 0, 42); for (const [p, f] of [[0, '#fff3b8'], [0.42, '#f2bd3c'], [0.52, '#a86a10'], [0.62, '#f0b83a'], [1, '#ffe08a']]) v.addColorStop(p, f); c.fillStyle = v; c.fillText(t, 0, 0); c.strokeStyle = '#7a4a0a'; c.lineWidth = 1.6; c.strokeText(t, 0, 0); });
  }, true],
  [7.2, 1.35, (c, b, h) => { // weisses Licht mit eisblauem Schein
    c.shadowColor = '#4ab8ff'; c.fillStyle = '#e8f8ff';
    for (const schein of [46, 20, 0]) { c.shadowBlur = schein; gesperrt(c, 'CASINO', b / 2, h / 2, 1.2, 6.4, `900 100px ${SERIFEN}`); }
    c.shadowBlur = 0;
    gesperrt(c, 'CASINO', b / 2, h / 2, 1.2, 6.4, `900 100px ${SERIFEN}`, (t) => { const v = c.createLinearGradient(-20, -42, 20, 42); for (const [p, f] of [[0, '#ffffff'], [0.45, '#d4f1ff'], [0.5, '#8fd4ff'], [0.55, '#ffffff'], [1, '#b8e6ff']]) v.addColorStop(p, f); c.fillStyle = v; c.fillText(t, 0, 0); });
  }, true],
];

// Schrift auf dem leuchtenden Vordach der Lichterfassade
export const vordachbild = (b, h) => canvasTex(1024, Math.round(1024 * h / b), (c, w, t) => {
  c.scale(w / b, t / h); flaeche(c, '#fff4d6', 0, 0, b, h); flaeche(c, verlauf(c, 0, 0, 0, h, [0, 'rgba(255,190,90,.5)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(255,190,90,.45)']), 0, 0, b, h);
  c.fillStyle = '#8c0a20'; schrift(c, 'SPIEL  ★  SPASS  ★  GLÜCK', b / 2, h / 2 + 0.01, Math.min(h * 0.62, b * 0.074), '900 100px "Arial Black", Arial, sans-serif');
});

// Plakate für die Schaukästen: ein Zeichen aus einem Zimmer vor Strahlen, dazu sein Name
export const plakatbild = () => canvasTex(1024, 384, (c, w, h) => {
  c.scale(w / 4, h / 1.5);
  [['automaten', 'AUTOMATEN', '#7a0f22'], ['roulette', 'ROULETTE', '#123a7a'], ['blackjack', 'BLACKJACK', '#0f5a36'], ['bar', 'BAR', '#8a4a0c']].forEach(([id, name, f], i) => {
    c.save(); c.translate(i, 0); c.beginPath(); c.rect(0, 0, 1, 1.5); c.clip(); flaeche(c, f, 0, 0, 1, 1.5);
    for (let k = 0; k < 16; k += 2) { const a = (k / 16) * Math.PI * 2; c.fillStyle = 'rgba(255,230,160,.17)'; c.beginPath(); c.moveTo(0.5, 0.62); c.lineTo(0.5 + Math.cos(a) * 2, 0.62 + Math.sin(a) * 2); c.lineTo(0.5 + Math.cos(a + 0.39) * 2, 0.62 + Math.sin(a + 0.39) * 2); c.fill(); }
    c.strokeStyle = c.fillStyle = '#ffe7a6'; c.lineWidth = 0.03; zeichen(c, id, 0.5, 0.62, 0.74); schrift(c, name, 0.5, 1.26, name.length > 8 ? 0.13 : 0.16, `900 100px ${SERIFEN}`); c.lineWidth = 0.02; c.strokeRect(0.05, 0.05, 0.9, 1.4); c.restore();
  });
});

// Wasser im Brunnen: helle und blaue Streifen, die oben und unten aneinanderpassen
export const wasserbild = () => canvasTex(64, 128, (c, b, h) => {
  for (let x = 0; x < b; x += 4) { const rand = 1 - Math.abs(x / b - 0.47) * 1.4; for (let k = 0; k < 4; k++) { const y = ((x * 37 + k * 32) % h), l = 18 + (x * 13 + k * 7) % 22; c.fillStyle = `rgba(150,220,255,${0.7 * rand})`; if (!k) c.fillRect(x, 0, 4, h); c.fillStyle = `rgba(255,255,255,${0.8 * rand})`; for (const d of [0, -h]) c.fillRect(x + 1, y + d, 2, l); } }
});

// Nachtblaue Scheibe mit Strahlen, davor schwebt der grosse Diamant
export const fassungsbild = () => canvasTex(512, 512, (c, w) => {
  c.translate(w / 2, w / 2);
  const v = c.createRadialGradient(0, 0, 0, 0, 0, w / 2); for (const [p, f] of [[0, '#7fd0ff'], [0.3, '#2a72cc'], [0.75, '#0d2a66'], [1, '#081a44']]) v.addColorStop(p, f); c.fillStyle = v; c.fillRect(-w / 2, -w / 2, w, w);
  for (let k = 0; k < 32; k++) { const l = w * (k % 2 ? 0.36 : 0.5), s = c.createRadialGradient(0, 0, 0, 0, 0, l); s.addColorStop(0, 'rgba(230,248,255,.9)'); s.addColorStop(1, 'rgba(120,200,255,.05)'); c.fillStyle = s; c.save(); c.rotate((k / 32) * Math.PI * 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(l, -l * 0.04); c.lineTo(l, l * 0.04); c.fill(); c.restore(); }
});
