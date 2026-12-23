// Raum und Möbel. Teppich, Paneele, Theke, Hocker und Kronleuchter nach Batverse (js/gotham/casino-v2.js), auf ein Hinterzimmer verkleinert.
import * as THREE from 'three';
import { canvasTex, zusammenfassen } from './helfer.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.1, ...o });
const GOLD = 0xd4a640, HOLZ = 0x5a2c18;

function kiste(par, w, h, d, farbe, x, y, z) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(farbe));
  o.position.set(x, y, z);
  par.add(o);
  return o;
}
function zylinder(par, ro, ru, h, farbe, x, y, z, seg = 16) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(ro, ru, h, seg), M(farbe));
  o.position.set(x, y, z);
  par.add(o);
  return o;
}

// Farben je Zimmer: Teppich, Muster, Rauten, Wand dunkel, Wand hell
const FARBEN = {
  buero: ['#3d2a1c', '#6b4a2e', '#54402c', '#26382f', '#3a5346'],
  automaten: ['#5a0f1c', '#c9a23a', '#1d3a6a', '#3a1a10', '#5a2a18'],
  blackjack: ['#1f3b2c', '#b98a4a', '#5a2c18', '#2a1a12', '#4a3220'],
  bar: ['#5a3418', '#e0a860', '#23404a', '#2c1c14', '#6a4426'],
  parkplatz: ['#3b3e42', '#3b3e42', '#3b3e42', '#3a2f2a', '#5b4a40'],
  toiletten: ['#b9cdd0', '#8fb0b6', '#5f8f9a', '#6f9aa2', '#a9c6ca'],
  roulette: ['#14264f', '#d4a640', '#7a1a2a', '#1b2036', '#2f3a5e'],
  crash: ['#241430', '#b070e0', '#0f6a7a', '#15101c', '#33204a'],
  poker: ['#d9cdb4', '#a07a30', '#7d2a34', '#5d5140', '#8f7f64'],
};

const asphalt = (c, w, h) => {
  c.fillStyle = '#3b3e42'; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 900; k++) { const g = 45 + Math.random() * 40; c.fillStyle = `rgb(${g},${g + 2},${g + 5})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
};
const teppich = ([grund, muster, raute]) => (c, w, h) => {
  if (grund === '#3b3e42') return asphalt(c, w, h);
  c.fillStyle = grund; c.fillRect(0, 0, w, h); c.strokeStyle = muster; c.lineWidth = 3;
  for (const [x, y] of [[64, 64], [192, 192], [64, 192], [192, 64]]) {
    c.beginPath(); c.arc(x, y, 26, 0, Math.PI * 2); c.stroke();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      c.beginPath(); c.moveTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26);
      c.quadraticCurveTo(x + Math.cos(a + 0.3) * 44, y + Math.sin(a + 0.3) * 44, x + Math.cos(a + 0.6) * 30, y + Math.sin(a + 0.6) * 30); c.stroke();
    }
  }
  c.fillStyle = raute;
  for (const [x, y] of [[128, 0], [0, 128], [128, 128], [128, 256], [256, 128]]) {
    c.beginPath(); c.moveTo(x, y - 18); c.lineTo(x + 18, y); c.lineTo(x, y + 18); c.lineTo(x - 18, y); c.fill();
  }
};
const paneel = ([, muster, , dunkel, hell]) => (c, w, h) => {
  const gr = c.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, dunkel); gr.addColorStop(0.5, hell); gr.addColorStop(1, dunkel);
  c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = muster; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20);
};

// Wände sind nur von innen sichtbar. Dreht man die Ansicht hinter eine Wand, sieht man deshalb trotzdem hinein.
export function raumBauen({ breite: W, tiefe: D, hoehe: H, tuerZ, id }) {
  const farben = FARBEN[id];
  const g = new THREE.Group();
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), M(0xffffff, { map: canvasTex(256, 256, teppich(farben), W / 4, D / 4), roughness: 0.95 }));
  g.add(boden);
  for (const [w, x, z, ry] of [[W, 0, -D / 2, 0], [D, -W / 2, 0, Math.PI / 2], [D, W / 2, 0, -Math.PI / 2]]) {
    const wand = new THREE.Mesh(new THREE.PlaneGeometry(w, H), M(0xffffff, { map: canvasTex(256, 256, paneel(farben), Math.round(w / 2.2), 1), roughness: 0.8 }));
    wand.position.set(x, H / 2, z);
    wand.rotation.y = ry;
    g.add(wand);
  }
  const fest = new THREE.Group();
  kiste(fest, W, 0.14, 0.06, GOLD, 0, 0.07, -D / 2 + 0.03);
  for (const s of [-1, 1]) kiste(fest, 0.06, 0.14, D, GOLD, s * (W / 2 - 0.03), 0.07, 0);
  if (id === 'parkplatz') return g.add(zusammenfassen(fest)); // Autos fahren vorne herein
  // Tür in der rechten Wand
  const tx = W / 2 - 0.04;
  kiste(fest, 0.06, 2.4, 1.3, 0x1c2f2a, tx, 1.2, tuerZ);
  for (const s of [-1, 1]) kiste(fest, 0.14, 2.5, 0.12, GOLD, tx, 1.25, tuerZ + s * 0.7);
  kiste(fest, 0.14, 0.12, 1.52, GOLD, tx, 2.5, tuerZ);
  zylinder(fest, 0.05, 0.05, 0.08, GOLD, tx - 0.06, 1.1, tuerZ + 0.45);
  g.add(zusammenfassen(fest));
  return g;
}

export function schildBauen(text) {
  const material = new THREE.MeshBasicMaterial({ map: canvasTex(1024, 160, (c, w, h) => {
    c.fillStyle = '#160b08'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ffd77a'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20);
    c.font = 'bold 92px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = '#ff8a2a'; c.shadowBlur = 24; c.fillStyle = '#ffe3a0'; c.fillText(text, w / 2, h / 2 + 4);
  }) });
  return new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.9), material);
}

export function kronleuchterBauen() {
  const g = new THREE.Group();
  zylinder(g, 0.02, 0.02, 1, GOLD, 0, 0.5, 0, 6);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 8, 32), M(GOLD));
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  const kristall = new THREE.MeshBasicMaterial({ color: 0xfff0c4 });
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2, mitte = i === 12;
    const k = new THREE.Mesh(new THREE.SphereGeometry(mitte ? 0.18 : 0.07, 10, 8), kristall);
    k.position.set(mitte ? 0 : Math.cos(a) * 0.7, mitte ? -0.25 : -0.1, mitte ? 0 : Math.sin(a) * 0.7);
    g.add(k);
  }
  return zusammenfassen(g);
}

// ---- Spieltische. Front mit den Gästen nach +z, der Croupier steht bei -z. ----
const FILZ = 0x0f5a32;
const karten = (g, x, z, y) => [-0.07, 0.07].forEach((d) => { const k = kiste(g, 0.12, 0.008, 0.17, 0xf6f1e4, x + d, y, z); k.rotation.y = d * 2; });
const stapel = (g, x, z, y, farbe, n) => zylinder(g, 0.05, 0.05, 0.022 * n, farbe, x, y + 0.011 * n, z, 14);

function blackjackTisch() {
  const g = new THREE.Group();
  for (const [r, h, farbe, y] of [[1.25, 0.85, HOLZ, 0.42], [1.29, 0.07, GOLD, 0.84], [1.16, 0.05, FILZ, 0.87]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28, 1, false, -Math.PI / 2, Math.PI), M(farbe));
    t.position.y = y;
    g.add(t);
  }
  kiste(g, 2.5, 0.85, 0.06, HOLZ, 0, 0.42, 0);
  karten(g, 0, 0.3, 0.9);
  for (const a of [-0.95, 0, 0.95]) {
    karten(g, Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0.9);
    stapel(g, Math.sin(a + 0.22) * 0.95, Math.cos(a + 0.22) * 0.95, 0.89, [0xc21d2b, 0x2266cc, 0x17181c][Math.round(a + 1)], 4);
  }
  return { g, sitze: [-0.95, 0, 0.95].map((a) => [Math.sin(a) * 1.62, Math.cos(a) * 1.62]), croupier: [0, -0.42] };
}
function rouletteTisch() {
  const g = new THREE.Group();
  kiste(g, 3.2, 0.85, 1.5, HOLZ, 0, 0.42, 0);
  kiste(g, 3.3, 0.06, 1.6, GOLD, 0, 0.84, 0);
  kiste(g, 3.0, 0.05, 1.32, FILZ, 0, 0.87, 0);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 12; k++) kiste(g, 0.13, 0.01, 0.2, (r + k) % 2 ? 0x9c1f1f : 0x141416, -0.3 + k * 0.15, 0.9, -0.28 + r * 0.24);
  stapel(g, 0.3, 0.45, 0.89, 0x2266cc, 5); stapel(g, 0.9, 0.42, 0.89, 0xc21d2b, 3); stapel(g, 1.3, -0.45, 0.89, 0x17181c, 6);
  zylinder(g, 0.56, 0.6, 0.16, 0x2a1408, -1.0, 0.97, 0, 32);
  const rad = new THREE.Group();
  for (let k = 0; k < 37; k++) {
    const a = (k / 37) * Math.PI * 2, f = kiste(rad, 0.07, 0.02, 0.16, k === 0 ? 0x14733f : k % 2 ? 0xb3261e : 0x141416, Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42);
    f.rotation.y = a;
  }
  zylinder(rad, 0.33, 0.33, 0.03, 0x6a3a1c, 0, 0, 0, 24);
  zylinder(rad, 0.03, 0.06, 0.14, GOLD, 0, 0.07, 0, 10);
  const kugel = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), M(0xffffff));
  kugel.position.set(0, 0.03, 0.5);
  rad.add(kugel);
  rad.position.set(-1.0, 1.06, 0);
  g.add(rad);
  return { g, dreht: rad, sitze: [[-0.2, 1.2], [0.6, 1.2], [1.4, 1.2], [2.05, 0]], croupier: [0.3, -1.1] };
}
function pokerTisch() {
  const g = new THREE.Group();
  for (const [r, h, farbe, y] of [[1, 0.1, 0x3a1a10, 0.83], [0.9, 0.04, 0x7a1420, 0.88]]) zylinder(g, r, r, h, farbe, 0, y, 0, 40).scale.set(1.7, 1, 1);
  zylinder(g, 0.3, 0.5, 0.8, HOLZ, 0, 0.4, 0);
  for (let k = 0; k < 5; k++) kiste(g, 0.14, 0.01, 0.2, 0xf6f1e4, -0.36 + k * 0.18, 0.905, -0.1);
  const sitze = [[-1.1, 1.25], [0, 1.4], [1.1, 1.25], [-2.05, 0.2], [2.05, 0.2]];
  sitze.forEach(([x, z], i) => { karten(g, x * 0.62, z * 0.52, 0.91); stapel(g, x * 0.62 + 0.24, z * 0.52, 0.9, [0xc21d2b, 0x2266cc, 0x17181c, 0x6a2bb0, 0xd4a640][i], 3 + i); });
  return { g, sitze, croupier: [0, -1.25] };
}
function barTheke() {
  const g = new THREE.Group();
  kiste(g, 3.6, 1.05, 0.7, HOLZ, 0, 0.525, 0);
  kiste(g, 3.8, 0.07, 0.9, GOLD, 0, 1.08, 0);
  for (const x of [-1.2, 0, 1.2]) kiste(g, 1.0, 0.7, 0.03, 0x7a3f22, x, 0.52, 0.36);
  // Zapfhahn und Regal mit Flaschen hinter dem Barkeeper
  zylinder(g, 0.05, 0.06, 0.4, GOLD, 0.35, 1.3, -0.1);
  kiste(g, 0.5, 0.08, 0.08, GOLD, 0.35, 1.5, -0.1);
  kiste(g, 3.4, 1.9, 0.12, 0x3a2012, 0, 0.95, -1.35);
  for (const y of [1.1, 1.55]) {
    kiste(g, 3.3, 0.05, 0.3, GOLD, 0, y, -1.2);
    for (let k = 0; k < 11; k++) {
      const farbe = [0x3a7a3a, 0xa05a20, 0xd0c070, 0x8a1a2a, 0xe0e0e0, 0x2f6f9a][(k + (y > 1.2 ? 2 : 0)) % 6];
      zylinder(g, 0.05, 0.05, 0.22, farbe, -1.45 + k * 0.29, y + 0.13, -1.2, 8);
      zylinder(g, 0.02, 0.03, 0.1, farbe, -1.45 + k * 0.29, y + 0.28, -1.2, 8);
    }
  }
  const sitze = [-1.35, -0.45, 0.45, 1.35].map((x) => [x, 1.0]);
  sitze.forEach(([x], i) => { zylinder(g, 0.05, 0.04, 0.16, [0xe8b24a, 0x8a1a2a, 0xf3e8cf, 0xd9694f][i], x, 1.2, 0.18, 10); });
  return { g, sitze, croupier: [-0.4, -0.72] };
}
// Eingang von aussen: Rahmen und Vordach. Die Glasflügel gehen auf, wenn ein Gast hineingeht.
function eingangstuer() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    kiste(g, 0.16, 2.9, 0.2, GOLD, s * 1.05, 1.45, 0);
  }
  kiste(g, 2.26, 0.2, 0.24, GOLD, 0, 2.86, 0);
  kiste(g, 2.7, 0.14, 1.5, 0x8a1a2a, 0, 3.12, 0.72);
  kiste(g, 2.76, 0.06, 1.56, GOLD, 0, 3.03, 0.72);
  return { g, sitze: [[0, 3]] };
}
// Erscheint mit der Security: Metalldetektor und Röntgengerät
export function detektorBauen() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    kiste(g, 0.18, 2.2, 0.5, 0xc9ced4, s * 0.6, 1.1, 0);
    kiste(g, 0.06, 1.9, 0.52, 0x3f6f9a, s * 0.52, 1.1, 0);
  }
  kiste(g, 1.38, 0.28, 0.5, 0xc9ced4, 0, 2.32, 0);
  kiste(g, 0.5, 0.12, 0.02, 0x8fdc9a, 0, 2.32, 0.26);
  return zusammenfassen(g);
}
// Erscheint mit der VIP-Betreuung: roter Teppich mit goldener Absperrung
export function rotTeppichBauen() {
  const g = new THREE.Group();
  kiste(g, 1.5, 0.03, 4.6, 0xa8182a, 0, 0.035, 3.4);
  for (const s of [-1, 1]) {
    kiste(g, 0.06, 0.035, 4.6, GOLD, s * 0.72, 0.036, 3.4);
    for (const z of [1.6, 3.2, 4.8]) { zylinder(g, 0.035, 0.035, 0.95, GOLD, s * 0.95, 0.48, z, 10); zylinder(g, 0.14, 0.16, 0.04, GOLD, s * 0.95, 0.02, z, 16); zylinder(g, 0.06, 0.06, 0.06, GOLD, s * 0.95, 0.97, z, 10); }
    for (const z of [2.4, 4.0]) kiste(g, 0.05, 0.07, 1.5, 0x7d1420, s * 0.95, 0.82, z);
  }
  return zusammenfassen(g);
}
export function tuerfluegelBauen() {
  const g = new THREE.Group();
  kiste(g, 0.92, 2.6, 0.05, 0xa9dcec, 0, 1.35, 0);
  for (const s of [-1, 1]) kiste(g, 0.05, 2.6, 0.08, GOLD, s * 0.45, 1.35, 0);
  kiste(g, 0.05, 0.7, 0.1, GOLD, 0.32, 1.2, 0.05);
  return zusammenfassen(g);
}
// Stehpult mit Gästeliste, ab Stufe 5 der VIP-Betreuung
export function gaestelisteBauen() {
  const g = new THREE.Group();
  kiste(g, 0.8, 1.05, 0.5, 0x3a2012, 0, 0.525, 0);
  kiste(g, 0.86, 0.06, 0.56, GOLD, 0, 1.08, 0);
  kiste(g, 0.5, 0.5, 0.03, GOLD, 0, 0.6, 0.26);
  const liste = kiste(g, 0.42, 0.02, 0.32, 0xf6f1e4, 0, 1.14, 0);
  liste.rotation.x = -0.2;
  return zusammenfassen(g);
}
export function buchsbaumBauen() {
  const g = new THREE.Group();
  kiste(g, 0.55, 0.5, 0.55, 0x2a2f36, 0, 0.25, 0);
  for (const [y, r] of [[0.85, 0.36], [1.4, 0.27], [1.85, 0.18]]) { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), M(0x2f7a3f)); k.position.y = y; g.add(k); }
  return zusammenfassen(g);
}

// Das Casino von aussen bei Nacht: Fassade hinten, davor Gehweg und Strasse.
const mauer = (c, w, h) => {
  c.fillStyle = '#4a2a24'; c.fillRect(0, 0, w, h);
  for (let r = 0; r < 16; r++) for (let k = -1; k < 8; k++) {
    const x = k * 34 + (r % 2) * 17, ton = 52 + ((r * 7 + k * 13) % 5) * 5;
    c.fillStyle = `rgb(${ton + 58},${ton + 8},${ton})`; c.fillRect(x + 1, r * 16 + 1, 32, 14);
  }
};
const platten = (c, w, h) => {
  c.fillStyle = '#6f7378'; c.fillRect(0, 0, w, h);
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const g = 128 + ((x * 5 + y * 3) % 4) * 7; c.fillStyle = `rgb(${g},${g + 2},${g + 6})`; c.fillRect((x * w) / 4 + 2, (y * h) / 4 + 2, w / 4 - 4, h / 4 - 4); }
};
export const GEHWEG = 7.4; // Tiefe des Gehwegs vor der Fassade
export function aussenBauen({ breite: W, tiefe: D }) {
  const g = new THREE.Group(), B = W + 10, H = 7, hinten = -D / 2, kante = hinten + GEHWEG;
  const flaeche = (b, h, tex, rx, ry) => new THREE.Mesh(new THREE.PlaneGeometry(b, h), M(0xffffff, { map: canvasTex(256, 256, tex, rx, ry), roughness: 0.9 }));
  const wand = flaeche(B, H, mauer, B / 4, H / 4);
  wand.position.set(0, H / 2, hinten);
  const weg = flaeche(B, GEHWEG, platten, B / 5, GEHWEG / 5);
  weg.rotation.x = -Math.PI / 2;
  weg.position.set(0, 0, hinten + GEHWEG / 2);
  const strasse = flaeche(B, D - GEHWEG + 1.5, asphalt, B / 5, 1);
  strasse.rotation.x = -Math.PI / 2;
  strasse.position.set(0, -0.14, kante + (D - GEHWEG + 1.5) / 2);
  g.add(wand, weg, strasse);
  const fest = new THREE.Group();
  kiste(fest, B, 0.16, 0.2, 0xb9bcc0, 0, -0.07, kante + 0.1);
  kiste(fest, B, 0.5, 0.12, 0x2a2f36, 0, 0.25, hinten + 0.06);
  kiste(fest, B, 0.22, 0.4, GOLD, 0, H, hinten + 0.1);
  kiste(fest, B, 0.12, 0.24, 0xd8c8a0, 0, 5.05, hinten + 0.1);
  for (let x = -B / 2 + 1.5; x < B / 2; x += 2.3) { // beleuchtete Fenster im Obergeschoss
    kiste(fest, 1.3, 1.35, 0.1, 0xd8c8a0, x, 5.95, hinten + 0.05);
    const licht = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.15, 0.12), new THREE.MeshBasicMaterial({ color: Math.round(x * 3) % 4 ? 0xffd98a : 0x39424c }));
    licht.position.set(x, 5.95, hinten + 0.06);
    fest.add(licht);
    kiste(fest, 0.06, 1.15, 0.14, 0xd8c8a0, x, 5.95, hinten + 0.07);
  }
  for (let x = -B / 2 + 1; x < B / 2; x += 2.4) kiste(fest, 1.2, 0.01, 0.12, 0xf1f1ec, x, -0.12, kante + 2.3);
  for (const x of [-W / 2 - 1.5, W / 2 + 0.6]) { // Strassenlaternen
    zylinder(fest, 0.06, 0.09, 3.8, 0x1c2228, x, 1.9, kante - 0.35, 10);
    const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffefc0 }));
    lampe.position.set(x, 3.95, kante - 0.35);
    fest.add(lampe);
  }
  g.add(zusammenfassen(fest));
  return g;
}
function parkreihe() {
  const g = new THREE.Group(), sitze = [-2.4, 0, 2.4].map((x) => [x, 0]);
  for (const x of [-3.6, -1.2, 1.2, 3.6]) kiste(g, 0.09, 0.012, 3.6, 0xf1f1ec, x, 0.012, 0.1);
  for (const [x] of sitze) kiste(g, 1.5, 0.12, 0.2, 0xc9c2ae, x, 0.06, -1.75);
  zylinder(g, 0.05, 0.05, 2.2, 0x9aa0a6, 3.75, 1.1, -1.7, 10);
  kiste(g, 0.6, 0.6, 0.05, 0x1f5fae, 3.75, 2.3, -1.68);
  kiste(g, 0.08, 0.36, 0.02, 0xffffff, 3.66, 2.3, -1.65);
  kiste(g, 0.2, 0.07, 0.02, 0xffffff, 3.75, 2.44, -1.65);
  kiste(g, 0.2, 0.07, 0.02, 0xffffff, 3.75, 2.29, -1.65);
  kiste(g, 0.07, 0.2, 0.02, 0xffffff, 3.83, 2.37, -1.65);
  return { g, sitze };
}
const TISCHE = { eingang: eingangstuer, parkplatz: parkreihe, bar: barTheke, blackjack: blackjackTisch, roulette: rouletteTisch, poker: pokerTisch };
const tischVorlagen = {};
export function tischBauen(art) {
  if (!tischVorlagen[art]) {
    const t = TISCHE[art]();
    tischVorlagen[art] = { ...t, fest: zusammenfassen(t.g, { ausser: t.dreht ? [t.dreht] : [] }), dreht: t.dreht && zusammenfassen(t.dreht), ort: t.dreht?.position };
  }
  const v = tischVorlagen[art], g = v.fest.clone(), dreht = v.dreht?.clone();
  if (dreht) { dreht.position.copy(v.ort); g.add(dreht); }
  return { g, dreht, sitze: v.sitze, croupier: v.croupier };
}

// ---- Toiletten ----
const TUERFARBE = 0x3f7f8c;
let kabinenVorlage;
// Kabine mit der Tür nach +z, oben offen. lampe zeigt frei (grün) oder besetzt (rot).
export function kabineBauen() {
  if (!kabinenVorlage) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) kiste(g, 0.05, 2.1, 1.5, 0xe8efee, s * 0.65, 1.05, 0);
    kiste(g, 1.0, 1.85, 0.05, TUERFARBE, 0, 1.12, 0.74);
    for (const s of [-1, 1]) kiste(g, 0.16, 2.1, 0.06, 0xe8efee, s * 0.58, 1.05, 0.74);
    kiste(g, 0.05, 0.16, 0.05, 0xd8dde4, 0.36, 1.05, 0.79);
    zylinder(g, 0.2, 0.15, 0.4, 0xffffff, 0, 0.2, -0.3, 20);
    kiste(g, 0.42, 0.4, 0.18, 0xffffff, 0, 0.6, -0.6);
    zylinder(g, 0.22, 0.22, 0.04, 0xdfe6e6, 0, 0.42, -0.3, 20);
    kabinenVorlage = zusammenfassen(g);
  }
  const g = kabinenVorlage.clone(), lampe = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: 0x4fd06a }));
  lampe.position.set(0, 2.2, 0.74);
  g.add(lampe);
  return { g, lampe };
}
export function waschtischBauen() {
  const g = new THREE.Group();
  kiste(g, 3.2, 0.12, 0.6, 0xf2f4f2, 0, 0.88, 0);
  kiste(g, 3.0, 0.8, 0.45, TUERFARBE, 0, 0.42, 0);
  for (const x of [-1, 0, 1]) {
    zylinder(g, 0.2, 0.14, 0.08, 0xc9d6d8, x, 0.95, 0.02, 20);
    zylinder(g, 0.02, 0.02, 0.22, 0xd8dde4, x, 1.05, -0.2, 8);
    kiste(g, 0.04, 0.03, 0.16, 0xd8dde4, x, 1.15, -0.13);
  }
  return zusammenfassen(g);
}

// ---- Autos für den Parkplatz: vier Formen, Front nach -z ----
const AUTOFARBEN = [0xc13a2e, 0x2f6fae, 0xe8e6df, 0x24282e, 0x3d7a4a, 0xe8b24a, 0x7a4fa0, 0x9aa3ab];
export function autoBauen(n) {
  const form = n % 4, farbe = form === 3 ? 0xf0c020 : AUTOFARBEN[(n * 3) % AUTOFARBEN.length], g = new THREE.Group();
  const [lang, hoch, kabine] = [[2.7, 0.5, 1.5], [3.5, 0.45, 1.6], [3.3, 0.7, 2.1], [3.4, 0.48, 1.7]][form];
  const y = 0.32 + hoch / 2, oben = 0.32 + hoch, versatz = form === 0 ? 0.25 : form === 2 ? 0.35 : 0.15;
  kiste(g, 1.6, hoch, lang, farbe, 0, y, 0);
  kiste(g, 1.36, 0.5, kabine, 0x22303a, 0, oben + 0.24, versatz);
  kiste(g, 1.3, 0.08, kabine - 0.25, farbe, 0, oben + 0.52, versatz);
  for (const s of [-1, 1]) {
    kiste(g, 0.08, 0.46, 0.1, farbe, s * 0.66, oben + 0.24, versatz);
    kiste(g, 0.34, 0.14, 0.04, 0xfff3c4, s * 0.55, y + 0.05, -lang / 2 - 0.01);
    kiste(g, 0.3, 0.12, 0.04, 0xb3261e, s * 0.58, y + 0.05, lang / 2 + 0.01);
    for (const z of [-1, 1]) {
      const rad = zylinder(g, 0.3, 0.3, 0.2, 0x17181b, s * 0.74, 0.3, z * lang * 0.31, 18);
      rad.rotation.z = Math.PI / 2;
      const felge = zylinder(g, 0.15, 0.15, 0.22, 0xc9ced4, s * 0.74, 0.3, z * lang * 0.31, 12);
      felge.rotation.z = Math.PI / 2;
    }
  }
  kiste(g, 1.5, 0.12, 0.08, 0xc9ced4, 0, 0.4, -lang / 2 - 0.03);
  if (form === 3) kiste(g, 0.5, 0.16, 0.2, 0x1c1c1c, 0, oben + 0.64, versatz);
  return zusammenfassen(g, { glanz: true });
}
export function schrankeBauen() {
  const g = new THREE.Group();
  kiste(g, 1.5, 2.1, 1.3, 0xe8dcc0, 0, 1.05, 0);
  kiste(g, 1.7, 0.14, 1.5, 0x8a1a2a, 0, 2.17, 0);
  kiste(g, 0.03, 0.8, 0.9, 0x8fd3ea, 0.76, 1.4, 0);
  kiste(g, 0.9, 0.8, 0.03, 0x8fd3ea, 0, 1.4, 0.66);
  return zusammenfassen(g);
}

// ---- Büro: Schreibtisch, Regale, Tresor, Pflanze. Front nach +z, die Chefin oder der Chef sitzt dahinter. ----
export function bueroBauen() {
  const g = new THREE.Group();
  kiste(g, 3.4, 0.1, 1.5, 0x6b3a20, 0, 0.98, 0);
  for (const s of [-1, 1]) { kiste(g, 0.9, 0.95, 1.3, HOLZ, s * 1.15, 0.475, 0); for (const y of [0.25, 0.55, 0.82]) kiste(g, 0.3, 0.04, 0.03, GOLD, s * 1.15, y, 0.67); }
  kiste(g, 0.9, 0.56, 0.05, 0x1c2228, 0.75, 1.42, 0.05); kiste(g, 0.08, 0.2, 0.08, 0x1c2228, 0.75, 1.1, 0); kiste(g, 0.4, 0.03, 0.25, 0x1c2228, 0.75, 1.04, 0);
  for (let k = 0; k < 4; k++) { const p = kiste(g, 0.32, 0.012, 0.44, 0xf6f1e4, -0.9 + k * 0.03, 1.04 + k * 0.012, 0.15); p.rotation.y = k * 0.13; }
  zylinder(g, 0.14, 0.16, 0.04, GOLD, -0.2, 1.05, -0.3); zylinder(g, 0.02, 0.02, 0.4, GOLD, -0.2, 1.25, -0.3, 8); zylinder(g, 0.1, 0.22, 0.2, 0x2f7a4a, -0.2, 1.5, -0.3);
  kiste(g, 0.75, 0.12, 0.7, 0x4a1a1a, 0, 0.55, -1.25); kiste(g, 0.75, 1.0, 0.14, 0x4a1a1a, 0, 1.1, -1.6);
  return zusammenfassen(g);
}
export function regalBauen() {
  const g = new THREE.Group();
  kiste(g, 2.4, 2.6, 0.12, HOLZ, 0, 1.3, -0.2);
  for (const s of [-1, 1]) kiste(g, 0.1, 2.6, 0.5, HOLZ, s * 1.2, 1.3, 0);
  for (const y of [0.05, 0.7, 1.35, 2.0, 2.6]) kiste(g, 2.4, 0.07, 0.5, HOLZ, 0, y, 0);
  for (const y of [0.09, 0.74, 1.39, 2.04]) for (let k = 0; k < 11; k++) {
    if ((k + y * 7) % 5 < 0.9) continue;
    const h = 0.38 + ((k * 7) % 5) * 0.03;
    kiste(g, 0.15, h, 0.32, [0x8a1a2a, 0x2f6fae, 0x3d7a4a, 0xe8b24a, 0x7a4fa0, 0xc9c2ae][(k + Math.round(y * 3)) % 6], -1.0 + k * 0.2, y + h / 2, 0.02);
  }
  return zusammenfassen(g);
}
export function tresorBauen() {
  const g = new THREE.Group();
  kiste(g, 1.2, 1.4, 1.0, 0x4a525b, 0, 0.75, 0); kiste(g, 1.0, 1.2, 0.05, 0x6a747f, 0, 0.75, 0.52);
  const rad = zylinder(g, 0.18, 0.18, 0.06, GOLD, 0.1, 0.85, 0.57, 20); rad.rotation.x = Math.PI / 2;
  kiste(g, 0.06, 0.3, 0.06, GOLD, -0.3, 0.85, 0.57);
  return zusammenfassen(g);
}
export function pflanzeBauen() {
  const g = new THREE.Group();
  zylinder(g, 0.32, 0.24, 0.5, 0xb5623c, 0, 0.25, 0);
  for (let k = 0; k < 14; k++) { const b = kiste(g, 0.12, 1.1, 0.03, k % 2 ? 0x3d8a4a : 0x2f6f3c, Math.sin(k * 1.9) * 0.28, 1.0, Math.cos(k * 1.9) * 0.28); b.rotation.set(Math.cos(k * 1.9) * 0.5, k, -Math.sin(k * 1.9) * 0.5); }
  return zusammenfassen(g);
}
