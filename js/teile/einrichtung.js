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
// ---- Eingang von aussen: ein Portal, das mit jeder Grösse breiter und höher wird ----
// Je Grösse von links nach rechts [Art, Breite]: fest = Scheibe, tuer = Schiebetür mit zwei Flügeln, dreh = Drehtür.
// Neben jeder Schiebetür ist so viel festes Glas, dass ihr offener Flügel ganz davor steht und der Durchgang frei ist.
const PORTALE = [
  [['fest', 0.85], ['tuer', 1.7], ['fest', 0.85]],
  [['fest', 1.15], ['tuer', 2.3], ['fest', 1.15]],
  [['fest', 0.85], ['tuer', 1.7], ['fest', 1.7], ['tuer', 1.7], ['fest', 0.85]],
  [['fest', 1.05], ['tuer', 2.1], ['fest', 2.1], ['tuer', 2.1], ['fest', 1.05]],
  [['fest', 2.6], ['dreh', 3.6], ['fest', 2.6]],
  [['fest', 1.2], ['dreh', 3.4], ['fest', 1.5], ['dreh', 3.4], ['fest', 1.2]],
];
// rein: Plätze der Gäste davor, bis sie hineingehen, [welche Tür, neben ihrer Mitte, weiter hinten]. raus: Spur für alle, die gehen, immer links von den Wartenden derselben Tür.
const SPUREN = [
  { rein: [[0, 0.28]], raus: [[0, -0.5]] },
  { rein: [[0, 0], [0, 0.78]], raus: [[0, -0.78]] },
  { rein: [[1, -0.42], [1, 0.42], [0, 0.42]], raus: [[0, -0.42]] },
  { rein: [[1, -0.75], [1, 0], [1, 0.75], [0, 0.6]], raus: [[0, -0.6]] },
  { rein: [[0, 0], [0, 0.85], [0, 1.65], [0, 0.42, 0.9], [0, 1.27, 0.9]], raus: [[0, -1.15]] },
  { rein: [[0, 0], [0, 0.85], [0, 0.42, 0.9], [1, 0], [1, 0.85], [1, 0.42, 0.9]], raus: [[0, -1.15], [1, -1.15]] },
];
export function torMass(n) {
  let x = -PORTALE[n - 1].reduce((summe, [, b]) => summe + b, 0) / 2;
  const breite = -2 * x, felder = PORTALE[n - 1].map(([art, b]) => { const f = { art, breite: b, x: x + b / 2 }; x += b; return f; }), tueren = felder.filter((f) => f.art !== 'fest');
  return {
    n, breite, hoch: 2.78 + (n - 1) * 0.1, felder, tueren, vorn: tueren[0].art === 'dreh' ? 3.7 : 3,
    teppich: tueren.at(-1).x + tueren.at(-1).breite / 2, // halbe Breite des roten Teppichs
    rein: SPUREN[n - 1].rein.map(([t, dx, dz = 0]) => ({ tuer: t, x: tueren[t].x + dx, dz })),
    raus: SPUREN[n - 1].raus.map(([t, dx]) => ({ tuer: t, x: tueren[t].x + dx })),
  };
}
const GLAS = new THREE.MeshStandardMaterial({ color: 0xbfe6f2, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
const scheibe = (par, geo, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, GLAS); o.position.set(x, y, z); o.rotation.y = ry; par.add(o); return o; };
// Goldener Rahmen mit Glas, Mitte unten bei 0
function glasfeldBauen(b, h, griff = false) {
  const rahmen = new THREE.Group();
  for (const s of [-1, 1]) kiste(rahmen, 0.05, h, 0.05, GOLD, s * (b / 2 - 0.025), h / 2, 0);
  for (const y of [0.05, h - 0.03]) kiste(rahmen, b, 0.06, 0.05, GOLD, 0, y, 0);
  if (griff) kiste(rahmen, 0.04, 0.6, 0.1, GOLD, b / 2 - 0.13, 1.2, 0);
  const g = zusammenfassen(rahmen);
  scheibe(g, new THREE.BoxGeometry(b - 0.08, h - 0.08, 0.02), 0, h / 2, 0);
  return g;
}
// Offen ist die Trommel vorne und hinten um diesen Winkel links und rechts der Mitte. Winkel zählen von aussen (+z) über rechts nach innen.
const SPALT = 0.74;
function trommelBauen(R, h) {
  const g = new THREE.Group(), fest = new THREE.Group();
  zylinder(fest, R + 0.05, R + 0.05, 0.04, 0x4a3326, 0, 0.0, 0, 40);
  zylinder(fest, R + 0.16, R + 0.16, 0.16, GOLD, 0, h + 0.1, 0, 48);
  zylinder(fest, R + 0.08, R + 0.12, 0.1, 0x8a1a2a, 0, h + 0.22, 0, 48);
  for (const a of [SPALT, Math.PI - SPALT, Math.PI + SPALT, -SPALT]) zylinder(fest, 0.045, 0.045, h, GOLD, Math.sin(a) * R, h / 2, Math.cos(a) * R, 10);
  g.add(zusammenfassen(fest));
  for (const ab of [SPALT, Math.PI + SPALT]) scheibe(g, new THREE.CylinderGeometry(R, R, h, 24, 1, true, ab, Math.PI - 2 * SPALT), 0, h / 2, 0);
  const kreuz = new THREE.Group();
  zylinder(kreuz, 0.07, 0.07, h, GOLD, 0, h / 2, 0, 14);
  for (let k = 0; k < 4; k++) { const f = glasfeldBauen(R - 0.14, h - 0.12); f.position.set(Math.sin(k * Math.PI / 2) * (R + 0.06) / 2, 0.04, Math.cos(k * Math.PI / 2) * (R + 0.06) / 2); f.rotation.y = (k - 1) * Math.PI / 2; kreuz.add(f); }
  return { fest: g, kreuz };
}
const torVorlagen = {};
export function portalBauen(n) {
  const mass = torMass(n), { breite, hoch, felder } = mass, h = hoch - 0.08;
  torVorlagen[n] ??= (() => {
    const g = new THREE.Group(), gold = new THREE.Group(), dreht = mass.tueren[0].art === 'dreh', tief = dreht ? 0.7 : 1.5 + n * 0.08, teile = {};
    for (const s of [-1, 1]) kiste(gold, 0.16, hoch + 0.18, 0.24, GOLD, s * (breite / 2 + 0.08), (hoch + 0.18) / 2, 0);
    kiste(gold, breite + 0.5, 0.2, 0.26, GOLD, 0, hoch + 0.1, 0);
    kiste(gold, breite, 0.03, 0.24, GOLD, 0, 0.0, -0.04); // Schwelle
    kiste(gold, breite + 0.76, 0.14, tief, 0x8a1a2a, 0, hoch + 0.36, tief / 2 - 0.03);
    kiste(gold, breite + 0.82, 0.06, tief + 0.06, GOLD, 0, hoch + 0.27, tief / 2 - 0.03);
    if (n > 1) for (const s of [-1, 1]) leuchtet(gold, new THREE.SphereGeometry(0.15, 14, 10), 0xffefc0, s * (breite / 2 + 0.48), hoch * 0.74, 0.18);
    if (n > 2 && !dreht) for (const s of [-1, 1]) { // Säulen tragen das breitere Vordach
      zylinder(gold, 0.11, 0.13, hoch + 0.24, 0xf3e8cf, s * (breite / 2 + 0.24), (hoch + 0.24) / 2, tief - 0.3, 18);
      for (const y of [0.08, hoch + 0.16]) zylinder(gold, 0.18, 0.18, 0.16, GOLD, s * (breite / 2 + 0.24), y, tief - 0.3, 18);
    }
    g.add(zusammenfassen(gold));
    for (const f of felder) {
      if (f.art === 'fest') { const w = glasfeldBauen(f.breite, h); w.position.x = f.x; g.add(w); }
      if (f.art === 'tuer') teile[f.breite] ??= glasfeldBauen(f.breite / 2, h, true);
      if (f.art === 'dreh') { const t = trommelBauen(f.breite / 2 - 0.04, h); teile.kreuz ??= t.kreuz; t.fest.position.x = f.x; g.add(t.fest); }
    }
    return { fest: g, teile };
  })();
  const { fest, teile } = torVorlagen[n], g = fest.clone();
  return { g, tueren: mass.tueren.map((f) => {
    if (f.art === 'dreh') {
      const kreuz = teile.kreuz.clone();
      kreuz.position.x = f.x;
      g.add(kreuz);
      return { ...f, radius: f.breite / 2 - 0.04, kreuz, winkel: 0, tempo: 0, schlange: [], raus: [], viertel: [null, null, null, null] };
    }
    const fluegel = [-1, 1].map((s) => { const w = teile[f.breite].clone(); w.position.set(f.x + s * f.breite / 4, 0, 0.08); if (s > 0) w.rotation.y = Math.PI; g.add(w); return w; });
    return { ...f, fluegel, offen: 0, oeffnen: 0 };
  }) };
}
// ---- VIP-Eingang rechts vom Portal, fünf Ausbauten: Tür, Türsteher und Laternen, Säulen, Limousine, Scheinwerfer ----
const SCHWARZ = 0x17131d, VIOLETT = 0x4d2272;
export const vipMass = (rang) => ({ rang, breite: [1.5, 1.7, 1.9, 1.9, 2.1][rang - 1], hoch: [2.6, 2.7, 2.85, 2.85, 3][rang - 1] });
const STRAHL = new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
const vipVorlagen = {};
export function vipEingangBauen(rang) {
  const { breite, hoch } = vipMass(rang), tief = 1.25 + rang * 0.1, r = breite / 2 + 0.5, w = breite / 2 - 0.01;
  vipVorlagen[rang] ??= (() => {
    const g = new THREE.Group(), tuer = new THREE.Group();
    for (const s of [-1, 1]) {
      kiste(g, 0.34, hoch + 0.3, 0.3, SCHWARZ, s * (breite / 2 + 0.17), (hoch + 0.3) / 2, 0.03);
      kiste(g, 0.05, hoch + 0.3, 0.34, GOLD, s * (breite / 2 + 0.025), (hoch + 0.3) / 2, 0.03);
    }
    kiste(g, breite + 0.7, 0.32, 0.34, SCHWARZ, 0, hoch + 0.16, 0.03);
    kiste(g, breite, 0.03, 0.3, GOLD, 0, 0.0, 0);
    // Gewölbtes Vordach mit goldenem Rand und Schild
    const dach = new THREE.Mesh(new THREE.CylinderGeometry(r, r, tief, 32, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.62, 1), M(VIOLETT));
    dach.position.set(0, hoch + 0.42, tief / 2);
    const rand = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 36, Math.PI).scale(1, 0.62, 1), M(GOLD));
    rand.position.set(0, hoch + 0.42, tief + 0.01);
    g.add(dach, rand);
    kiste(g, r * 2 + 0.06, 0.07, tief + 0.05, GOLD, 0, hoch + 0.4, tief / 2);
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.52), new THREE.MeshBasicMaterial({ map: canvasTex(320, 132, (c, b, h) => {
      c.fillStyle = '#4d2272'; c.fillRect(0, 0, b, h);
      c.font = 'bold 104px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#ffb040'; c.shadowBlur = 14; c.fillStyle = '#ffe3a0'; c.fillText('VIP', b / 2, h / 2 + 6);
    }) }));
    schild.position.set(0, hoch + 0.42 + r * 0.26, tief + 0.03);
    g.add(schild);
    if (rang > 1) for (const s of [-1, 1]) { kiste(g, 0.08, 0.3, 0.16, GOLD, s * (breite / 2 + 0.62), hoch * 0.7, 0.08); leuchtet(g, new THREE.SphereGeometry(0.13, 14, 10), 0xe8ccff, s * (breite / 2 + 0.62), hoch * 0.7 + 0.2, 0.18); }
    if (rang > 2) for (const s of [-1, 1]) { // Säulen vorne unter dem Vordach
      zylinder(g, 0.1, 0.12, hoch + 0.38, SCHWARZ, s * (r - 0.06), (hoch + 0.38) / 2, tief - 0.16, 18);
      for (const y of [0.09, hoch + 0.3]) zylinder(g, 0.17, 0.17, 0.18, GOLD, s * (r - 0.06), y, tief - 0.16, 18);
      for (const y of [hoch * 0.35, hoch * 0.7]) zylinder(g, 0.125, 0.125, 0.05, GOLD, s * (r - 0.06), y, tief - 0.16, 18);
    }
    if (rang > 4) for (const s of [-1, 1]) zylinder(g, 0.2, 0.24, 0.3, SCHWARZ, s * (breite / 2 + 1.35), 0.15, 0.9, 16);
    const fest = zusammenfassen(g);
    if (rang > 4) for (const s of [-1, 1]) { const strahl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.12, 9, 24, 1, true).translate(0, 4.5, 0), STRAHL); strahl.position.set(s * (breite / 2 + 1.35), 0.3, 0.9); strahl.rotation.z = -s * 0.28; fest.add(strahl); }
    // Ein Türflügel aus dunklem Holz, die Angel bei 0, geht nach innen auf
    kiste(tuer, w, hoch - 0.03, 0.07, 0x2c1622, w / 2, hoch / 2, 0);
    for (const y of [hoch * 0.27, hoch * 0.72]) { kiste(tuer, w - 0.2, hoch * 0.36, 0.085, GOLD, w / 2, y, 0); kiste(tuer, w - 0.26, hoch * 0.36 - 0.06, 0.095, VIOLETT, w / 2, y, 0); }
    kiste(tuer, 0.05, 0.42, 0.16, GOLD, w - 0.09, hoch * 0.46, 0);
    return { fest, tuer: zusammenfassen(tuer) };
  })();
  const g = vipVorlagen[rang].fest.clone();
  const fluegel = [-1, 1].map((s) => { const f = vipVorlagen[rang].tuer.clone(); f.position.x = s * breite / 2; if (s > 0) f.rotation.y = Math.PI; g.add(f); return f; });
  return { g, tuer: { art: 'vip', breite, fluegel, offen: 0, oeffnen: 0 } };
}
const lounges = {};
function vipLoungeBauen(rang) { // hinter der VIP-Tür: Violett und Gold mit Sofa
  lounges[rang] ??= (() => {
    const { breite, hoch } = vipMass(rang), B = breite + 1.5, T = 4.4, H = hoch + 0.5, g = new THREE.Group();
    const teil = (w, h, d, farbe, x, y, z) => leuchtet(g, new THREE.BoxGeometry(w, h, d), farbe, x, y, z);
    for (let x = 0; x < 6; x++) for (let z = 0; z < 8; z++) teil(B / 6, 0.04, T / 8, (x + z) % 2 ? 0x2b2433 : 0xd9cdb8, -B / 2 + (x + 0.5) * B / 6, -0.03, -(z + 0.5) * T / 8);
    teil(breite - 0.3, 0.02, T - 1.4, 0x6a2f9a, 0, 0.0, -(T - 1.4) / 2);
    teil(B, H, 0.05, 0x53307a, 0, H / 2, -T);
    for (const s of [-1, 1]) teil(0.05, H, T, 0x43265f, s * B / 2, H / 2, -T / 2);
    teil(B, 0.07, 0.1, 0xe8b24a, 0, 1.2, -T + 0.05);
    teil(1.9, 0.42, 0.7, 0xb98a3a, 0, 0.3, -T + 0.6); teil(1.9, 0.6, 0.2, 0xd0a04a, 0, 0.7, -T + 0.3);
    for (const s of [-1, 1]) teil(0.2, 0.62, 0.7, 0xd0a04a, s * 0.95, 0.4, -T + 0.6);
    for (const s of [-1, 1]) leuchtet(g, new THREE.SphereGeometry(0.13, 12, 10), 0xffe9c0, s * (B / 2 - 0.3), 1.6, -T + 0.25);
    return zusammenfassen(g);
  })();
  return lounges[rang].clone();
}
const limousinen = {};
export function limousineBauen(dia = false) { // Front nach -z wie bei autoBauen. dia: weiss mit blauem Licht, für den Diamant-VIP
  limousinen[dia] ??= (() => {
    const g = new THREE.Group(), lang = dia ? 6.6 : 6, lack = dia ? 0xd6e9ff : 0x121116, zier = dia ? 0x8fd8ff : GOLD;
    kiste(g, 1.66, 0.5, lang, lack, 0, 0.6, 0);
    kiste(g, 1.4, 0.46, lang - 2.1, 0x2a3038, 0, 1.06, 0.35);
    kiste(g, 1.36, 0.08, lang - 2.3, lack, 0, 1.32, 0.35);
    for (let z = -lang / 2 + 1.5; z < lang / 2 - 0.6; z += 0.95) kiste(g, 1.43, 0.46, 0.09, lack, 0, 1.06, z);
    for (const s of [-1, 1]) {
      kiste(g, 0.03, 0.05, lang - 0.3, zier, s * 0.835, 0.66, 0);
      kiste(g, 0.36, 0.14, 0.04, 0xfff3c4, s * 0.56, 0.68, -lang / 2 - 0.01);
      kiste(g, 0.34, 0.1, 0.04, 0xb3261e, s * 0.58, 0.68, lang / 2 + 0.01);
      for (const z of [-lang / 3, lang / 3]) { zylinder(g, 0.32, 0.32, 0.2, 0x17181b, s * 0.76, 0.32, z, 20).rotation.z = Math.PI / 2; zylinder(g, 0.17, 0.17, 0.22, zier, s * 0.76, 0.32, z, 14).rotation.z = Math.PI / 2; }
      if (dia) leuchtet(g, new THREE.BoxGeometry(0.06, 0.03, lang - 1), 0x7fd4ff, s * 0.7, 0.3, 0);
    }
    kiste(g, 0.8, 0.22, 0.05, 0xd8dde4, 0, 0.62, -lang / 2 - 0.02);
    if (dia) leuchtet(g, new THREE.OctahedronGeometry(0.13).scale(1, 1.3, 1), 0xc8f0ff, 0, 1.0, -lang / 2 + 0.25);
    return zusammenfassen(g, { glanz: true });
  })();
  return limousinen[dia].clone();
}
// Halle hinter dem Portal, zu sehen durch Glas und offene Türen. Sie leuchtet selbst, denn draussen ist Nacht.
const hallen = {};
function eingangshalleBauen(n) {
  hallen[n] ??= (() => {
    const { breite, hoch, vorn } = torMass(n), B = breite + 3, T = vorn > 3 ? 6.4 : 4.8, H = hoch + 0.6, g = new THREE.Group();
    const teil = (w, h, d, farbe, x, y, z) => leuchtet(g, new THREE.BoxGeometry(w, h, d), farbe, x, y, z);
    for (let x = 0; x < Math.ceil(B); x++) for (let z = 0; z < Math.ceil(T); z++) teil(1, 0.04, 1, (x + z) % 2 ? 0x8a5232 : 0xa56a42, -B / 2 + 0.5 + x, -0.03, -0.5 - z);
    teil(breite - 0.3, 0.02, T - 1.3, 0xa01a2c, 0, 0.0, -(T - 1.3) / 2);
    for (const s of [-1, 1]) teil(0.09, 0.024, T - 1.3, 0xe8b24a, s * (breite / 2 - 0.2), 0.0, -(T - 1.3) / 2);
    teil(B, H, 0.05, 0xb87a48, 0, H / 2, -T);
    teil(B, 1.0, 0.08, 0x6a3420, 0, 0.5, -T + 0.05);
    teil(B, 0.07, 0.12, 0xe8b24a, 0, 1.03, -T + 0.06);
    for (const s of [-1, 1]) { teil(0.05, H, T, 0x94603a, s * B / 2, H / 2, -T / 2); teil(0.08, 1.0, T, 0x5a2c18, s * (B / 2 - 0.04), 0.5, -T / 2); }
    const empfang = Math.min(3.4, breite * 0.55 + 0.6); // Tresen mit zwei Lampen
    teil(empfang, 1.0, 0.6, 0x5a2c18, 0, 0.5, -T + 0.72);
    teil(empfang + 0.16, 0.07, 0.76, 0xe8b24a, 0, 1.03, -T + 0.72);
    for (const s of [-1, 1]) {
      teil(0.04, 0.34, 0.04, 0xe8b24a, s * (empfang / 2 - 0.25), 1.22, -T + 0.72);
      leuchtet(g, new THREE.SphereGeometry(0.13, 14, 10), 0xfff3cc, s * (empfang / 2 - 0.25), 1.46, -T + 0.72);
      leuchtet(g, new THREE.CylinderGeometry(0.24, 0.18, 0.42, 16), 0x9a5232, s * (B / 2 - 0.55), 0.21, -T + 0.6);
      leuchtet(g, new THREE.SphereGeometry(0.42, 14, 10), 0x2f7a3f, s * (B / 2 - 0.55), 0.78, -T + 0.6);
    }
    return zusammenfassen(g);
  })();
  return hallen[n].clone();
}
// Erscheint mit der Security: Metalldetektor und Röntgengerät
export function detektorBauen(bahn) {
  const g = new THREE.Group(), a = bahn / 2 - 0.07;
  for (const s of [-1, 1]) {
    kiste(g, 0.14, 2.2, 0.5, 0xc9ced4, s * a, 1.1, 0);
    kiste(g, 0.05, 1.9, 0.52, 0x3f6f9a, s * (a - 0.07), 1.1, 0);
  }
  kiste(g, a * 2 + 0.14, 0.28, 0.5, 0xc9ced4, 0, 2.32, 0);
  kiste(g, 0.5, 0.12, 0.02, 0x8fdc9a, 0, 2.32, 0.26);
  return zusammenfassen(g);
}
// Erscheint mit der VIP-Betreuung: roter Teppich mit goldener Absperrung
export function rotTeppichBauen(halb, farbe = 0xa8182a) {
  const g = new THREE.Group(), rand = halb + 0.1;
  kiste(g, rand * 2 - 0.4, 0.03, 4.6, farbe, 0, 0.035, 3.4);
  for (const s of [-1, 1]) {
    kiste(g, 0.06, 0.035, 4.6, GOLD, s * (rand - 0.23), 0.036, 3.4);
    for (const z of [1.6, 3.2, 4.8]) { zylinder(g, 0.035, 0.035, 0.95, GOLD, s * rand, 0.48, z, 10); zylinder(g, 0.14, 0.16, 0.04, GOLD, s * rand, 0.02, z, 16); zylinder(g, 0.06, 0.06, 0.06, GOLD, s * rand, 0.97, z, 10); }
    for (const z of [2.4, 4.0]) kiste(g, 0.05, 0.07, 1.5, 0x7d1420, s * rand, 0.82, z);
  }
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
    const x = k * 32 + (r % 2) * 16, ton = 52 + ((r * 7 + ((k + 8) % 8) * 13) % 5) * 5; // 8 Ziegel je Bild, der geteilte am Rand hat links und rechts dieselbe Farbe
    c.fillStyle = `rgb(${ton + 58},${ton + 8},${ton})`; c.fillRect(x + 1, r * 16 + 1, 30, 14);
  }
};
const platten = (c, w, h) => {
  c.fillStyle = '#6f7378'; c.fillRect(0, 0, w, h);
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const g = 128 + ((x * 5 + y * 3) % 4) * 7; c.fillStyle = `rgb(${g},${g + 2},${g + 6})`; c.fillRect((x * w) / 4 + 2, (y * h) / 4 + 2, w / 4 - 4, h / 4 - 4); }
};
export const GEHWEG = 7.4; // Tiefe des Gehwegs vor der Fassade
export function aussenBauen({ breite: W, tiefe: D, tor, vip }) {
  const g = new THREE.Group(), B = W + 10, H = 7, hinten = -D / 2, kante = hinten + GEHWEG;
  const flaeche = (b, h, tex, rx, ry) => new THREE.Mesh(new THREE.PlaneGeometry(b, h), M(0xffffff, { map: canvasTex(256, 256, tex, rx, ry), roughness: 0.9 }));
  // Mauer mit Öffnungen fürs Portal und den VIP-Eingang, dahinter liegen Halle und Lounge
  const luecken = [{ x: 0, ...tor }, ...(vip ? [vip] : [])];
  const umriss = [[-B / 2, 0], ...luecken.flatMap(({ x, breite: b, hoch: h }) => [[x - b / 2, 0], [x - b / 2, h], [x + b / 2, h], [x + b / 2, 0]]), [B / 2, 0], [B / 2, H], [-B / 2, H]].map(([x, y]) => new THREE.Vector2(x, y));
  const wand = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(umriss)), M(0xffffff, { map: canvasTex(256, 256, mauer, 1 / 4, 1 / 4), roughness: 0.9 }));
  wand.position.z = hinten;
  const halle = eingangshalleBauen(tor.n);
  halle.position.z = hinten - 0.04; // knapp dahinter, sonst scheinen ihre Seitenwände durch die Mauer
  g.add(halle);
  if (vip) { const lounge = vipLoungeBauen(vip.rang); lounge.position.set(vip.x, 0, hinten - 0.04); g.add(lounge); }
  const L = B + 44; // Strasse und Gehweg gehen neben dem Haus weiter, damit Autos ins Bild fahren können
  const weg = flaeche(L, GEHWEG, platten, L / 5, GEHWEG / 5);
  weg.rotation.x = -Math.PI / 2;
  weg.position.set(0, 0, hinten + GEHWEG / 2);
  const strasse = flaeche(L, D - GEHWEG + 1.5, asphalt, L / 5, 1);
  strasse.rotation.x = -Math.PI / 2;
  strasse.position.set(0, -0.14, kante + (D - GEHWEG + 1.5) / 2);
  g.add(wand, weg, strasse);
  const fest = new THREE.Group();
  kiste(fest, L, 0.16, 0.2, 0xb9bcc0, 0, -0.07, kante + 0.1);
  let ab = -B / 2;
  for (const { x, breite: b } of [...luecken, { x: B / 2 + 0.16, breite: 0 }]) { const bis = x - b / 2 - 0.16; kiste(fest, bis - ab, 0.5, 0.12, 0x2a2f36, (ab + bis) / 2, 0.25, hinten + 0.06); ab = x + b / 2 + 0.16; } // Sockel zwischen den Öffnungen
  kiste(fest, B, 0.22, 0.4, GOLD, 0, H, hinten + 0.1);
  kiste(fest, B, 0.12, 0.24, 0xd8c8a0, 0, 5.05, hinten + 0.1);
  for (let x = -B / 2 + 1.5; x < B / 2; x += 2.3) { // beleuchtete Fenster im Obergeschoss
    kiste(fest, 1.3, 1.35, 0.1, 0xd8c8a0, x, 5.95, hinten + 0.05);
    const licht = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.15, 0.12), new THREE.MeshBasicMaterial({ color: Math.round(x * 3) % 4 ? 0xffd98a : 0x39424c }));
    licht.position.set(x, 5.95, hinten + 0.06);
    fest.add(licht);
    kiste(fest, 0.06, 1.15, 0.14, 0xd8c8a0, x, 5.95, hinten + 0.07);
  }
  for (let x = -L / 2 + 1; x < L / 2; x += 2.4) kiste(fest, 1.2, 0.01, 0.12, 0xf1f1ec, x, -0.12, kante + 2.3);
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
const TISCHE = { parkplatz: parkreihe, bar: barTheke, blackjack: blackjackTisch, roulette: rouletteTisch, poker: pokerTisch };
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

// ---- Deko, die mit dem Ausbau dazukommt. An der Wand hängt sie bei z = 0 und zeigt nach +z. ----
const leuchtet = (par, geo, farbe, x, y, z) => { const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: farbe })); o.position.set(x, y, z); par.add(o); return o; };
const kugel = (par, r, farbe, x, y, z) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), M(farbe)); o.position.set(x, y, z); par.add(o); return o; };
const gemaelde = (farbe, formen) => () => {
  const g = new THREE.Group();
  kiste(g, 1.16, 0.84, 0.06, GOLD, 0, 0, 0.03);
  kiste(g, 0.96, 0.64, 0.02, farbe, 0, 0, 0.065);
  for (const [w, h, f, x, y] of formen) kiste(g, w, h, 0.012, f, x, y, 0.08);
  return zusammenfassen(g);
};
// Lampen rund ums Schild, zwei Hälften leuchten abwechselnd
const lauflicht = (haelfte) => () => {
  const g = new THREE.Group(), B = 3.06, H = 0.6, punkte = [];
  for (let x = -B; x <= B + 0.01; x += 0.34) punkte.push([x, H], [x, -H]);
  for (let y = -H + 0.3; y < H; y += 0.3) punkte.push([B, y], [-B, y]);
  punkte.sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  punkte.forEach(([x, y], n) => { if (n % 2 === haelfte) leuchtet(g, new THREE.SphereGeometry(0.06, 10, 8), 0xffe2a0, x, y, 0.05); });
  return zusammenfassen(g);
};
const DEKOTEILE = {
  wandleuchte() {
    const g = new THREE.Group();
    kiste(g, 0.13, 0.36, 0.05, GOLD, 0, 0, 0.03);
    kiste(g, 0.05, 0.05, 0.2, GOLD, 0, -0.08, 0.14);
    zylinder(g, 0.05, 0.07, 0.05, GOLD, 0, -0.05, 0.23, 12);
    leuchtet(g, new THREE.CylinderGeometry(0.13, 0.08, 0.22, 16), 0xffe2a0, 0, 0.09, 0.23);
    return zusammenfassen(g);
  },
  bild0: gemaelde(0x23404a, [[0.96, 0.2, 0x3d7a4a, 0, -0.22], [0.2, 0.2, 0xffd98a, 0.24, 0.14], [0.3, 0.24, 0x5a2c18, -0.2, -0.06]]),
  bild1: gemaelde(0x7a1a2a, [[0.24, 0.36, 0xf3e8cf, -0.12, 0.02], [0.24, 0.36, 0xf3e8cf, 0.14, -0.03], [0.08, 0.1, 0xc13a2e, -0.12, 0.02], [0.08, 0.1, 0x141416, 0.14, -0.03]]),
  bild2: gemaelde(0x1b2036, [[0.5, 0.05, 0xd4a640, 0, 0.12], [0.36, 0.05, 0xd4a640, 0, 0.0], [0.22, 0.05, 0xd4a640, 0, -0.12], [0.1, 0.1, 0xf3e8cf, -0.32, 0.2]]),
  leuchter: () => kronleuchterBauen(),
  pflanze: () => pflanzeBauen(),
  // Ein Meter Zierleiste, wird auf die Länge der Wand gezogen
  leiste() {
    const g = new THREE.Group();
    kiste(g, 1, 0.12, 0.07, GOLD, 0, 0, 0.035);
    kiste(g, 1, 0.04, 0.11, 0xf0cf7a, 0, 0.05, 0.055);
    return zusammenfassen(g);
  },
  lauflichtA: lauflicht(0),
  lauflichtB: lauflicht(1),
  // Gratis-Getränke: Wagen mit Flaschen und Gläsern, ab Stufe 5 mit Sekt im Kühler
  getraenkewagen() {
    const g = new THREE.Group();
    for (const y of [0.32, 0.86]) kiste(g, 1.0, 0.04, 0.55, 0x6b3a20, 0, y, 0);
    for (const x of [-0.47, 0.47]) for (const z of [-0.24, 0.24]) {
      zylinder(g, 0.02, 0.02, 0.86, GOLD, x, 0.5, z, 8);
      zylinder(g, 0.06, 0.06, 0.04, 0x17181c, x, 0.06, z, 14).rotation.x = Math.PI / 2;
    }
    for (const s of [-1, 1]) kiste(g, 0.98, 0.03, 0.03, GOLD, 0, 1.0, s * 0.25);
    [0x3a7a3a, 0xa05a20, 0x8a1a2a, 0x2f6f9a].forEach((farbe, k) => { zylinder(g, 0.045, 0.045, 0.24, farbe, -0.36 + k * 0.13, 1.0, -0.12, 10); zylinder(g, 0.016, 0.025, 0.1, farbe, -0.36 + k * 0.13, 1.17, -0.12, 8); });
    for (let k = 0; k < 6; k++) zylinder(g, 0.035, 0.025, 0.12, 0xdff2f6, 0.12 + (k % 3) * 0.13, 0.94, -0.08 + Math.floor(k / 3) * 0.17, 10);
    for (let k = 0; k < 4; k++) zylinder(g, 0.05, 0.05, 0.14, [0xe8b24a, 0xd9694f, 0xf3e8cf, 0x5b9e6b][k], -0.3 + k * 0.2, 0.41, 0, 12);
    return zusammenfassen(g);
  },
  sekt() {
    const g = new THREE.Group();
    zylinder(g, 0.13, 0.1, 0.2, 0xd8dde4, -0.28, 0.98, 0.12, 20);
    zylinder(g, 0.05, 0.05, 0.26, 0x1f5a32, -0.28, 1.14, 0.12, 12).rotation.z = 0.25;
    zylinder(g, 0.02, 0.03, 0.12, GOLD, -0.33, 1.32, 0.12, 10).rotation.z = 0.25;
    for (const x of [0.02, 0.12]) { zylinder(g, 0.03, 0.01, 0.12, 0xfff3c4, x, 0.96, 0.18, 10); zylinder(g, 0.004, 0.004, 0.08, 0xdff2f6, x, 0.9, 0.18, 6); }
    return zusammenfassen(g);
  },
  snackschale() {
    const g = new THREE.Group();
    zylinder(g, 0.16, 0.1, 0.09, 0xc13a2e, 0, 0.045, 0, 20);
    for (let k = 0; k < 9; k++) kugel(g, 0.035, k % 3 ? 0xf0c860 : 0xd89a3a, Math.cos(k * 2.4) * 0.09 * (k % 3 ? 1 : 0.3), 0.1 + (k % 2) * 0.02, Math.sin(k * 2.4) * 0.09 * (k % 3 ? 1 : 0.3));
    return zusammenfassen(g);
  },
  popcornmaschine() {
    const g = new THREE.Group();
    kiste(g, 0.8, 0.75, 0.6, 0xb3261e, 0, 0.375, 0);
    for (const s of [-1, 1]) kiste(g, 0.12, 0.7, 0.02, 0xf3e8cf, s * 0.2, 0.375, 0.31);
    kiste(g, 0.86, 0.05, 0.66, GOLD, 0, 0.78, 0);
    for (const x of [-0.39, 0.39]) for (const z of [-0.29, 0.29]) kiste(g, 0.04, 0.75, 0.04, GOLD, x, 1.17, z);
    for (let k = 0; k < 34; k++) kugel(g, 0.045, k % 4 ? 0xfff0b8 : 0xf6dc8a, ((k * 7) % 11 - 5) * 0.062, 0.84 + Math.floor(k / 12) * 0.06, ((k * 5) % 7 - 3) * 0.07);
    kiste(g, 0.9, 0.1, 0.7, 0xb3261e, 0, 1.58, 0);
    leuchtet(g, new THREE.BoxGeometry(0.6, 0.18, 0.02), 0xffe2a0, 0, 1.72, 0.34);
    kiste(g, 0.7, 0.26, 0.02, 0x7d1420, 0, 1.72, 0.33);
    return zusammenfassen(g);
  },
  // Toiletten: Spiegel aus der Ausstattung, Wagen mit Eimer und Mopp von der Reinigung
  spiegel() {
    const g = new THREE.Group();
    kiste(g, 2.4, 1.1, 0.05, GOLD, 0, 0, 0.025);
    kiste(g, 2.24, 0.94, 0.02, 0xd6ebf0, 0, 0, 0.055);
    for (const x of [-0.8, 0, 0.8]) leuchtet(g, new THREE.SphereGeometry(0.07, 12, 8), 0xfff3d8, x, 0.66, 0.08);
    return zusammenfassen(g);
  },
  putzwagen() {
    const g = new THREE.Group();
    kiste(g, 0.7, 0.06, 0.45, 0x3f6f9a, 0, 0.18, 0);
    for (const x of [-0.28, 0.28]) for (const z of [-0.18, 0.18]) zylinder(g, 0.05, 0.05, 0.04, 0x17181c, x, 0.07, z, 12).rotation.x = Math.PI / 2;
    zylinder(g, 0.2, 0.16, 0.36, 0xe8b24a, -0.12, 0.38, 0, 18);
    zylinder(g, 0.19, 0.19, 0.02, 0x9fd3e4, -0.12, 0.54, 0, 18);
    kiste(g, 0.04, 0.7, 0.4, 0xc9ced4, 0.33, 0.55, 0);
    zylinder(g, 0.022, 0.022, 1.5, 0xb07a45, -0.05, 1.05, 0.05, 10).rotation.z = 0.14;
    zylinder(g, 0.13, 0.17, 0.16, 0xf3e8cf, 0.05, 0.36, 0.05, 14);
    return zusammenfassen(g);
  },
};
const dekoVorlagen = {};
export function dekoHolen(name) {
  dekoVorlagen[name] ??= DEKOTEILE[name]();
  return dekoVorlagen[name].clone();
}

function pflanzeBauen() {
  const g = new THREE.Group();
  zylinder(g, 0.32, 0.24, 0.5, 0xb5623c, 0, 0.25, 0);
  for (let k = 0; k < 14; k++) { const b = kiste(g, 0.12, 1.1, 0.03, k % 2 ? 0x3d8a4a : 0x2f6f3c, Math.sin(k * 1.9) * 0.28, 1.0, Math.cos(k * 1.9) * 0.28); b.rotation.set(Math.cos(k * 1.9) * 0.5, k, -Math.sin(k * 1.9) * 0.5); }
  return zusammenfassen(g);
}
