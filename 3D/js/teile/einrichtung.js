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

const teppich = (c, w, h) => {
  c.fillStyle = '#5a0f1c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9a23a'; c.lineWidth = 3;
  for (const [x, y] of [[64, 64], [192, 192], [64, 192], [192, 64]]) {
    c.beginPath(); c.arc(x, y, 26, 0, Math.PI * 2); c.stroke();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      c.beginPath(); c.moveTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26);
      c.quadraticCurveTo(x + Math.cos(a + 0.3) * 44, y + Math.sin(a + 0.3) * 44, x + Math.cos(a + 0.6) * 30, y + Math.sin(a + 0.6) * 30); c.stroke();
    }
  }
  c.fillStyle = '#1d3a6a';
  for (const [x, y] of [[128, 0], [0, 128], [128, 128], [128, 256], [256, 128]]) {
    c.beginPath(); c.moveTo(x, y - 18); c.lineTo(x + 18, y); c.lineTo(x, y + 18); c.lineTo(x - 18, y); c.fill();
  }
};
const paneel = (c, w, h) => {
  const gr = c.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, '#3a1a10'); gr.addColorStop(0.5, '#5a2a18'); gr.addColorStop(1, '#3a1a10');
  c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9a23a'; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20);
};

// Wände sind nur von innen sichtbar. Dreht man die Ansicht hinter eine Wand, sieht man deshalb trotzdem hinein.
export function raumBauen({ breite: W, tiefe: D, hoehe: H, tuerZ }) {
  const g = new THREE.Group();
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), M(0xffffff, { map: canvasTex(256, 256, teppich, W / 4, D / 4), roughness: 0.95 }));
  g.add(boden);
  for (const [w, x, z, ry] of [[W, 0, -D / 2, 0], [D, -W / 2, 0, Math.PI / 2], [D, W / 2, 0, -Math.PI / 2]]) {
    const wand = new THREE.Mesh(new THREE.PlaneGeometry(w, H), M(0xffffff, { map: canvasTex(256, 256, paneel, Math.round(w / 2.2), 1), roughness: 0.8 }));
    wand.position.set(x, H / 2, z);
    wand.rotation.y = ry;
    g.add(wand);
  }
  const fest = new THREE.Group();
  kiste(fest, W, 0.14, 0.06, GOLD, 0, 0.07, -D / 2 + 0.03);
  for (const s of [-1, 1]) kiste(fest, 0.06, 0.14, D, GOLD, s * (W / 2 - 0.03), 0.07, 0);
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

export function thekeBauen() {
  const g = new THREE.Group();
  kiste(g, 3, 1.05, 0.7, HOLZ, 0, 0.525, 0);
  kiste(g, 3.2, 0.07, 0.9, GOLD, 0, 1.08, 0);
  for (const x of [-0.95, 0, 0.95]) {
    zylinder(g, 0.22, 0.22, 0.1, 0x7a1a22, x, 0.75, 0.85);
    zylinder(g, 0.04, 0.04, 0.7, GOLD, x, 0.37, 0.85, 8);
  }
  return zusammenfassen(g);
}

const FLASCHEN = [0x3a7a3a, 0xa05a20, 0xd0c070, 0x8a1a2a, 0xe0e0e0].map((farbe) => {
  const g = new THREE.Group();
  zylinder(g, 0.055, 0.055, 0.24, farbe, 0, 0.12, 0, 10);
  zylinder(g, 0.02, 0.05, 0.08, farbe, 0, 0.28, 0, 10);
  zylinder(g, 0.022, 0.022, 0.08, GOLD, 0, 0.35, 0, 8);
  return g;
});
export const flascheBauen = (i) => zusammenfassen(FLASCHEN[i % FLASCHEN.length]);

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
