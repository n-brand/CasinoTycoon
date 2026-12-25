// Die Spielautomaten und Crash-Automaten in sechs Generationen, von der Blechkiste bis zum Diamanten. Welche gilt, sagt js/aussehen.js.
// Jede gibt es schlank für die Reihen (eigen: false) und fein für den Automaten, an dem man selbst spielt. Front nach -z, Boden bei 0.
import * as THREE from 'three';
import { canvasTex } from './helfer.js';
import { STOFF, LACKLICHT, UMGEBUNG, licht, sammler, einfaerben, zufall, rund, quader, vielflach, drehteil, rohr, rahmen, eckrahmen, versatz, glatt, vorne, kurve } from './bausatz.js';
import { kunst, schreiben } from './automatenbild.js';
import { gehaeuse, FRONT, bogen, LAMPE } from './gehaeuse.js';

const CYAN = 0x3df0ff, PINK = 0xff3cc0, GELB = 0xffe45e;
const leinen = (o, malen, b, h) => new THREE.MeshStandardMaterial({ map: canvasTex(b, h, malen), envMap: UMGEBUNG, ...o });

// ---- Lichtschein: weiche Flecken, die nur aufhellen ----
let fleck;
const scheine = new Map();
function scheinstoff(farbe, kraft, sprite = false) {
  fleck ??= canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const name = `${farbe}/${kraft}/${sprite}`;
  if (!scheine.has(name)) scheine.set(name, new THREE[sprite ? 'SpriteMaterial' : 'MeshBasicMaterial']({ map: fleck, color: farbe, transparent: true, opacity: kraft, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  return scheine.get(name);
}
const bodenplatte = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function bodenschein(farbe, breite, kraft) {
  const m = new THREE.Mesh(bodenplatte, scheinstoff(farbe, kraft));
  m.scale.set(breite, 1, breite);
  m.position.y = 0.012;
  m.userData.schein = true;
  return m;
}
function hof(farbe, breite, kraft, x, y, z) {
  const s = new THREE.Sprite(scheinstoff(farbe, kraft, true));
  s.scale.setScalar(breite);
  s.position.set(x, y, z);
  return s;
}

// ---- 1 Blechkiste und Papierflieger: Rost, Klebeband, eine Holzkiste als Sockel ----
const BILD = { blech: [0, 0, 256, 512], holz: [256, 0, 256, 200], schild: [256, 204, 256, 80], zettel: [256, 292, 180, 112] }, BLECH = new THREE.MeshStandardMaterial();
// Ausschnitt eines Bildes auf eine Form legen, lage rechnet aus dem Ort zwei Zahlen von 0 bis 1
function auflegen(geo, [x, y, b, h], lage, gross = 512) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, uv = new Float32Array(p.count * 2), k = (v) => Math.max(0.004, Math.min(0.996, v));
  for (let i = 0; i < p.count; i++) { const [u, v] = lage(p.getX(i), p.getY(i), p.getZ(i)); uv[i * 2] = (x + b * k(u)) / gross; uv[i * 2 + 1] = 1 - (y + h * (1 - k(v))) / gross; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
const bleche = new Map();
function blechstoff(farbe, spiel) {
  const name = `${farbe}/${spiel}`;
  if (!bleche.has(name)) bleche.set(name, leinen({ roughness: 0.82, metalness: 0.15, envMapIntensity: 0.35 }, (c) => {
    const r = zufall(farbe % 9973 + 3), feld = ([x, y, b, h], malen) => { c.save(); c.beginPath(); c.rect(x, y, b, h); c.clip(); c.translate(x, y); malen(b, h); c.restore(); };
    feld(BILD.blech, (b, h) => {
      c.fillStyle = `#${new THREE.Color(farbe).lerp(new THREE.Color(0x8d8472), 0.42).getHexString()}`; c.fillRect(0, 0, b, h);
      for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,245,220' : '30,20,12'},${r() * 0.09})`; c.fillRect(r() * b, r() * h, 2 + r() * 14, 1 + r() * 3); }
      for (let i = 0; i < 24; i++) {
        const x = r() * b, y = r() < 0.55 ? h - r() ** 2 * h * 0.5 : r() * h, q = 6 + r() * 34, v = c.createRadialGradient(x, y, 1, x, y, q);
        v.addColorStop(0, 'rgba(70,30,10,.95)'); v.addColorStop(0.55, 'rgba(134,66,24,.75)'); v.addColorStop(1, 'rgba(150,80,30,0)');
        c.fillStyle = v; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill();
        if (r() < 0.6) { c.fillStyle = 'rgba(110,52,18,.35)'; c.fillRect(x - 2, y, 3, 24 + r() * 80); }
      }
      c.strokeStyle = 'rgba(235,225,205,.5)';
      for (let i = 0; i < 18; i++) { c.lineWidth = 0.6 + r() * 1.4; c.beginPath(); const x = r() * b, y = r() * h; c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 90, y + (r() - 0.5) * 40); c.stroke(); }
    });
    feld(BILD.holz, (b, h) => { c.fillStyle = '#8d6a42'; c.fillRect(0, 0, b, h); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(50,30,12,${r() * 0.28})`; c.fillRect(0, r() * h, b, 1 + r() * 2); } });
    feld(BILD.schild, (b, h) => {
      const pappe = spiel === 'crash';
      c.fillStyle = pappe ? '#b98f5a' : '#2a1a12'; c.fillRect(0, 0, b, h);
      schreiben(c, pappe ? 'CRASH' : 'CASINO', b / 2, h / 2 + 3, pappe ? 58 : 52, pappe ? '#1d1a3a' : '#c79a52', { schrift: pappe ? "'Segoe Print', 'Comic Sans MS', cursive" : 'Georgia, serif', max: b - 16 });
      if (!pappe) for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(42,26,18,${0.4 + r() * 0.6})`; c.fillRect(r() * b, r() * h, 2 + r() * 10, 1 + r() * 3); }
    });
    feld(BILD.zettel, (b, h) => { c.fillStyle = '#e8dfb6'; c.fillRect(0, 0, b, h); for (const [i, z] of ['Hebel', 'klemmt!'].entries()) schreiben(c, z, b / 2, 36 + i * 42, 34, '#2c2a55', { schrift: "'Segoe Print', 'Comic Sans MS', cursive", max: b - 14 }); });
  }, 512, 512));
  return bleche.get(name);
}
function schaebig(fein, crash) {
  const s = sammler(), k = sammler(), kiste = new THREE.Group(), blech = { bild: BLECH }, holz = (w, h, d) => auflegen(quader(w, h, d, 0.006), BILD.holz, (x, y, z) => [(x + z) * 0.9 + 0.5, y * 1.3 + 0.5]), band = { farbe: 0xa9adb0, metall: 0.35, rau: 0.55 };
  // Holzkiste
  for (const y of [0.09, 0.27, 0.45]) {
    s.put(blech, holz(0.8, 0.165, 0.025), 0, y, -0.33, 0, 0, (y - 0.27) * 0.04);
    s.put(blech, holz(0.8, 0.165, 0.025), 0, y, 0.33);
    for (const q of [-1, 1]) s.put(blech, holz(0.025, 0.165, 0.64), q * 0.39, y, 0);
  }
  for (const q of [-1, 1]) s.put(blech, holz(0.07, 0.54, 0.03), q * 0.34, 0.27, -0.35);
  s.put(blech, holz(0.82, 0.025, 0.7), 0, 0.555, 0);
  let anzeige, art = 'fenster', oben;
  if (crash) { // alter Fernseher mit Antenne, daran hängt ein Papierflieger
    k.put(blech, auflegen(rund(0.7, 0.58, 0.5, 0.05, fein ? 3 : 1), BILD.blech, (x, y, z) => [(x + 0.36 + (z + 0.25) * 0.6) / 1.1, (y + 0.3) / 0.62]), 0, 0.31, 0);
    k.put(STOFF.schwarz, rahmen(0.54, 0.45, 0.46, 0.35, 0.03, 0.05, 0.006), -0.05 + 0.02, 0.33, -0.255);
    anzeige = vorne(0.47, 0.36).translate(-0.03, 0.33, -0.256);
    art = 'riss';
    for (const y of [0.45, 0.35]) k.put(STOFF.eisen, drehteil([[0.026, 0], [0.024, 0.02], [0, 0.022]], 'z', 12), -0.29, y, -0.25);
    k.put(blech, auflegen(vorne(0.42, 0.13), BILD.schild, (x, y) => [0.5 - x / 0.42, y / 0.13 + 0.5]), 0.04, 0.655, -0.2, 0.12, 0, 0.05);
    for (const q of [-1, 1]) k.put(STOFF.eisen, rohr([[0, 0.59, 0.05], [q * 0.13, 0.76, 0.05], [q * 0.24, 0.98, 0.05]], 0.006, 4, 5));
    k.put(STOFF.chrom, new THREE.IcosahedronGeometry(0.035, 0), 0.24, 0.99, 0.05); // Alufolie
    const F = [0, 0, -0.3], L = [-0.18, 0.03, 0.2], R = [0.18, 0.03, 0.2], M = [0, 0.03, 0.2], U = [0, -0.07, 0.2], seiten = [[F, L, M], [F, R, M], [F, M, U]], flieger = vielflach([...seiten, ...seiten.map((f) => [...f].reverse())]);
    flieger.setAttribute('position', new THREE.Float32BufferAttribute([...seiten, ...seiten.map((f) => [...f].reverse())].flat(2), 3)); // Papier sieht man von beiden Seiten
    flieger.computeVertexNormals();
    k.put(STOFF.papier, flieger, -0.24, 1.02, 0.02, 0.5, 0.7, 0.2);
    oben = 1.75;
  } else { // mechanischer Automat in Grabsteinform, leicht schief und mit einer Beule
    const form = new THREE.Shape();
    form.moveTo(-0.33, 0); form.lineTo(0.33, 0); form.lineTo(0.33, 0.62); form.absarc(0, 0.62, 0.33, 0, Math.PI, false); form.lineTo(-0.33, 0);
    const korpus = new THREE.ExtrudeGeometry(form, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: fein ? 3 : 1, curveSegments: fein ? 26 : 12 }).translate(0, 0, -0.23), p = korpus.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (p.getZ(i) < 0) p.setZ(i, p.getZ(i) + Math.exp(-((x - 0.2) ** 2 + (y - 0.2) ** 2) * 60) * 0.035); }
    k.put(blech, glatt(auflegen(korpus, BILD.blech, (x, y, z) => [(x + 0.36 + (z + 0.25) * 0.6) / 1.1, y / 0.96]), 34));
    k.put(STOFF.eisen, (fein ? rahmen : eckrahmen)(0.5, 0.22, 0.42, 0.15, 0.03, 0.03, 0.006), 0, 0.52, -0.256);
    k.put(STOFF.schwarz, quader(0.34, 0.1, 0.02, 0.006), 0, 0.345, -0.246);
    // Anzeige aus zwei Teilen: oben das Walzenfenster, darunter das Zählwerk
    anzeige = new THREE.BufferGeometry();
    const eck = (b, h, y, z, v0, v1) => [[b / 2, y - h / 2, z, 0, v0], [-b / 2, y - h / 2, z, 1, v0], [-b / 2, y + h / 2, z, 1, v1], [b / 2, y - h / 2, z, 0, v0], [-b / 2, y + h / 2, z, 1, v1], [b / 2, y + h / 2, z, 0, v1]], E = [...eck(0.43, 0.16, 0.52, -0.2545, 0.5, 1), ...eck(0.31, 0.08, 0.345, -0.258, 0, 0.5)];
    anzeige.setAttribute('position', new THREE.Float32BufferAttribute(E.flatMap((e) => e.slice(0, 3)), 3));
    anzeige.setAttribute('uv', new THREE.Float32BufferAttribute(E.flatMap((e) => e.slice(3)), 2));
    anzeige.computeVertexNormals();
    k.put(blech, auflegen(vorne(0.44, 0.137), BILD.schild, (x, y) => [0.5 - x / 0.44, y / 0.137 + 0.5]), 0, 0.73, -0.2545);
    k.put(STOFF.eisen, new THREE.LatheGeometry([[0, 0], [0.09, 0.004], [0.115, 0.04], [0.105, 0.042], [0.08, 0.012], [0, 0.01]].map((q) => new THREE.Vector2(...q)), fein ? 24 : 12, Math.PI / 2, Math.PI).scale(1.5, 1, 1), 0, 0.07, -0.25);
    k.put(STOFF.schwarz, quader(0.16, 0.05, 0.01, 0.003), 0, 0.15, -0.249);
    for (const [x, y] of [[-0.29, 0.04], [0.29, 0.04], [-0.29, 0.62], [0.29, 0.62]]) k.put(STOFF.eisen, new THREE.SphereGeometry(0.011, 6, 4), x, y, -0.25);
    k.put(band, quader(0.34, 0.05, 0.004, 0.001), 0.21, 0.24, -0.256, 0, 0, 0.5);
    k.put(band, quader(0.24, 0.05, 0.004, 0.001), 0.22, 0.21, -0.259, 0, 0, -0.35);
    k.put(blech, auflegen(vorne(0.17, 0.105), BILD.zettel, (x, y) => [0.5 - x / 0.17, y / 0.105 + 0.5]), -0.2, 0.235, -0.2575, 0, 0, -0.09);
    k.put(STOFF.eisen, drehteil([[0.024, 0], [0.024, 0.035]], 'y', 10), 0, 0.94, -0.02);
    k.put(licht(0xffd890, 'flackern'), new THREE.SphereGeometry(0.035, fein ? 16 : 8, fein ? 12 : 6), 0, 1.0, -0.02);
    oben = 1.68;
  }
  kiste.position.y = 0.57;
  kiste.rotation.z = -0.02;
  kiste.updateMatrix();
  s.dazu(k, kiste);
  const hebel = sammler();
  hebel.put(STOFF.eisen, drehteil([[0.045, -0.02], [0.05, 0.02]], 'x', 12));
  hebel.put(STOFF.eisen, rohr([[-0.01, 0, 0], [-0.03, 0.16, -0.01], [-0.035, 0.36, 0]], 0.012, fein ? 12 : 4, fein ? 8 : 5));
  hebel.put(STOFF.schwarz, new THREE.SphereGeometry(0.042, fein ? 18 : 8, fein ? 12 : 6), -0.035, 0.38, 0);
  return { s, anzeige: anzeige.applyMatrix4(kiste.matrix), art, hebel, hebelort: [crash ? -0.38 : -0.36, 1.0, 0], mass: 1.08, oben: oben * 1.08 };
}

// ---- 2 Klassiker und Propeller: das Modell, mit dem das Casino angefangen hat ----
const schilder = {};
const schildstoff = (text) => (schilder[text] ??= new THREE.MeshBasicMaterial({ map: canvasTex(512, 192, (c, b, h) => {
  const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#2a0418'); v.addColorStop(1, '#0c0208'); c.fillStyle = v; c.fillRect(0, 0, b, h);
  for (let i = 0; i < 16; i++) for (const y of [16, h - 16]) { c.fillStyle = i % 2 ? '#ffe9a0' : '#ffb02e'; c.beginPath(); c.arc(16 + i * 32, y, 8, 0, 7); c.fill(); }
  schreiben(c, text, b / 2, h / 2 + 4, 100, '#ffd23a', { schein: '#ff2a55', max: b - 40 });
}) }));
function klassisch(fein, crash) {
  const s = sammler(), block = (w, h, d) => (fein ? rund(w, h, d, 0.012) : quader(w, h, d, 0.01)), B = 0.76, T = 0.72, V = -T / 2, dunkel = { farbe: 0x24262c, metall: 0.3, rau: 0.4 };
  s.put(STOFF.schwarz, block(B, 0.12, T), 0, 0.06, 0);
  s.put(STOFF.lack, block(B, 0.8, T), 0, 0.52, 0);
  s.put(dunkel, block(B - 0.12, 0.6, 0.02), 0, 0.52, V - 0.005);
  for (const y of [0.22, 0.82]) s.put(STOFF.chrom, block(B - 0.1, 0.03, 0.03), 0, y, V - 0.01);
  s.put(STOFF.chrom, block(0.44, 0.12, 0.16), 0, 0.3, V - 0.07);
  s.put(STOFF.schwarz, block(0.38, 0.08, 0.12), 0, 0.33, V - 0.08);
  const pult = new THREE.Group(), p = sammler();
  pult.position.set(0, 0.95, V - 0.08);
  pult.rotation.x = -0.35;
  p.put(STOFF.schwarz, block(B, 0.06, 0.3));
  p.put(STOFF.chrom, block(B, 0.02, 0.02), 0, 0.03, -0.15);
  [0xffd23a, 0x3ad0ff, 0x3aff7a, 0xff8a2a].forEach((f, i) => p.put(licht(f), new THREE.BoxGeometry(0.08, 0.025, 0.06), -0.28 + i * 0.11, 0.04, 0.02));
  p.put(licht(0xff2a3a), new THREE.CylinderGeometry(0.055, 0.06, 0.04, fein ? 24 : 12), 0.24, 0.045, 0.02);
  s.dazu(p, pult);
  s.put(STOFF.lack, block(B, 0.08, T - 0.1), 0, 0.95, 0.05);
  s.put(STOFF.lack, block(B, 0.7, T - 0.08), 0, 1.33, 0.04);
  const schirm = new THREE.Group(), w = sammler();
  schirm.position.set(0, 1.34, V + 0.02);
  schirm.rotation.x = 0.1;
  schirm.updateMatrix();
  w.put(STOFF.chrom, block(0.66, 0.54, 0.04));
  w.put(STOFF.schwarz, block(0.6, 0.48, 0.02), 0, 0, -0.016);
  s.dazu(w, schirm);
  s.put(STOFF.lack, new THREE.CylinderGeometry(0.32, 0.32, B, fein ? 24 : 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.75, 1), 0, 1.68, 0.04);
  s.put(STOFF.lack, block(B, 0.32, 0.06), 0, 1.84, V + 0.08);
  s.put({ bild: schildstoff(crash ? 'CRASH' : 'CASINO') }, vorne(B - 0.04, 0.3), 0, 1.84, V + 0.045);
  for (const q of [-1, 1]) s.put(LACKLICHT, new THREE.BoxGeometry(0.03, 1.2, 0.03), q * (B / 2 + 0.005), 1.2, V + 0.02);
  const hebel = sammler();
  hebel.put(STOFF.chrom, new THREE.CylinderGeometry(0.06, 0.06, 0.08, fein ? 20 : 10).rotateZ(Math.PI / 2));
  hebel.put(STOFF.chrom, new THREE.CylinderGeometry(0.017, 0.017, 0.5, fein ? 10 : 6), -0.04, 0.25, 0);
  hebel.put(STOFF.rot, new THREE.SphereGeometry(0.055, fein ? 18 : 10, fein ? 14 : 7), -0.04, 0.52, 0);
  const v = { s, anzeige: vorne(0.56, 0.42).translate(0, 0, -0.028).applyMatrix4(schirm.matrix), art: 'schirm', hebel, hebelort: [-B / 2 - 0.05, 1.1, 0.02], mass: 1.25, oben: 2.55, beweglich: [] };
  if (crash) { // Doppeldecker auf einem Ständer, der Propeller dreht
    const rot = { farbe: 0xc8202a, metall: 0.2, rau: 0.35 }, creme = { farbe: 0xf3e4bd, metall: 0, rau: 0.6 }, f = sammler(), lage = new THREE.Group(), n = fein ? 18 : 9;
    s.put(STOFF.chrom, rohr([[0, 1.95, 0.06], [0, 2.08, 0.06], [0, 2.14, 0.04]], 0.012, 5, 6));
    f.put(rot, drehteil([[0, -0.24], [0.014, -0.23], [0.045, -0.05], [0.052, 0.09], [0.034, 0.17], [0, 0.175]], 'z', n));
    for (const y of [-0.01, 0.1]) f.put(creme, quader(0.6, 0.012, 0.11, 0.003), 0, y, -0.06);
    for (const x of [-0.22, 0.22]) f.put(STOFF.schwarz, new THREE.CylinderGeometry(0.004, 0.004, 0.11, 4), x, 0.045, -0.06);
    f.put(creme, quader(0.2, 0.01, 0.07, 0.003), 0, 0.01, 0.2);
    f.put(rot, quader(0.01, 0.1, 0.07, 0.003), 0, 0.06, 0.2);
    for (const x of [-0.06, 0.06]) f.put(STOFF.schwarz, drehteil([[0, -0.012], [0.028, -0.012], [0.028, 0.012], [0, 0.012]], 'x', 8), x, -0.075, -0.09);
    lage.position.set(0, 2.19, 0.04);
    lage.rotation.set(0.18, 0.5, 0.1);
    lage.updateMatrix();
    s.dazu(f, lage);
    const prop = sammler(), dreht = new THREE.Group();
    prop.put({ farbe: 0x6b3f1c, metall: 0, rau: 0.5 }, quader(0.25, 0.024, 0.008, 0.002));
    prop.put(STOFF.chrom, new THREE.ConeGeometry(0.018, 0.04, 8).rotateX(-Math.PI / 2), 0, 0, -0.02);
    prop.fertig(dreht);
    const halter = new THREE.Group();
    halter.position.copy(new THREE.Vector3(0, 0, -0.19).applyMatrix4(lage.matrix));
    halter.rotation.copy(lage.rotation);
    halter.add(dreht);
    v.beweglich.push([halter, (o, t) => { o.children[0].rotation.z = t * 14; }]);
    v.oben = 2.95;
  }
  return v;
}

// ---- 3 Lichterkasten und Düsenjet: das geschwungene Gehäuse mit Lauflicht ----
function lichter(fein, crash) {
  const { s, ...rest } = gehaeuse({ fein, walzen: !crash, bilder: kunst('licht', crash ? 'crash' : 'automat'), stoffe: { kante: LACKLICHT } }), n = fein ? 24 : 9;
  if (crash) { // Düsenjet im Steigflug
    const f = sammler(), lage = new THREE.Group(), hell = { farbe: 0xdfe5ea, metall: 0.6, rau: 0.3 }, platte = (p, d) => vielflach([p.map(([x, z]) => [x, d, z]), p.map(([x, z]) => [x, -d, z]), ...p.map(([x, z], i) => { const [u, w] = p[(i + 1) % p.length]; return [[x, d, z], [u, d, w], [u, -d, w], [x, -d, z]]; })], [p.reduce((a, q) => a + q[0], 0) / p.length, 0, p.reduce((a, q) => a + q[1], 0) / p.length]);
    s.put(STOFF.chrom, rohr([[0, 2.02, 0.08], [0, 2.09, 0.08], [0, 2.14, 0.05]], 0.013, 5, 6));
    f.put(hell, drehteil([[0.036, -0.24], [0.05, -0.16], [0.052, 0.06], [0.03, 0.22], [0, 0.32]], 'z', n));
    for (const q of [-1, 1]) f.put(STOFF.rot, platte([[q * 0.03, -0.1], [q * 0.3, 0.14], [q * 0.3, 0.2], [q * 0.03, 0.16]], 0.006));
    f.put(STOFF.rot, platte([[-0.05, 0.12], [-0.13, 0.22], [0.13, 0.22], [0.05, 0.12]], 0.005), 0, 0.01, 0.01);
    f.put(STOFF.rot, quader(0.012, 0.13, 0.11, 0.003), 0, 0.09, 0.17, -0.35);
    f.put({ farbe: 0x12304e, metall: 0.8, rau: 0.1 }, new THREE.SphereGeometry(0.034, n, 6).scale(1, 0.8, 2.2), 0, 0.038, -0.12);
    f.put(licht(0xffb040, 'flackern'), new THREE.ConeGeometry(0.03, 0.14, 8).rotateX(Math.PI / 2), 0, 0, 0.31);
    lage.position.set(0, 2.2, 0.04);
    lage.rotation.set(0.3, 0.55, 0.16);
    s.dazu(f, lage);
  } else { // Signallampe
    s.put(STOFF.chrom, drehteil([[0.046, 0], [0.046, 0.008], [0.034, 0.014], [0.03, 0.022]], 'y', n), 0, 2.036, 0.02);
    s.put(licht(0xffb02e, 'lauf', 0), drehteil([[0.026, 0.02], [0.026, 0.052]], 'y', n), 0, 2.036, 0.02);
    s.put(licht(0xfff9e6, 'lauf', 1), drehteil([[0.026, 0.056], [0.026, 0.088]], 'y', n), 0, 2.036, 0.02);
    s.put(STOFF.chrom, drehteil([[0.028, 0.086], [0.028, 0.093], [0.016, 0.101], [0, 0.103]], 'y', n), 0, 2.036, 0.02);
  }
  return { s, ...rest, art: crash ? 'schirm' : 'walzen', mass: 1.25, oben: crash ? 2.95 : 2.75, beweglich: [], schein: [bodenschein(0xffb060, 2.4, 0.22)] };
}

// ---- 4 Neon und Neonrakete ----
const seitenrohr = (s, x, d, r, stoff, n, seg) => s.put(stoff, rohr(versatz(FRONT, d).filter(([, y]) => y > 0.06).map(([f, y]) => [x, y, -f]), r, n, seg));
const bogenrohr = (s, e, z, r, stoff, n, seg) => { const [links, ...rest] = bogen(e, 24); s.put(stoff, rohr([...rest, links].map(([x, y]) => [x, y, z]), r, n, seg)); };
function neon(fein, crash) {
  const schwarz = { farbe: 0x0d0c1a, metall: 0.5, rau: 0.22 }, { s, ...rest } = gehaeuse({ fein, walzen: false, bilder: kunst('neon', crash ? 'crash' : 'automat'), stoffe: { lack: schwarz, kante: licht(CYAN), gold: STOFF.chrom } }), n = fein ? 60 : 18, seg = fein ? 8 : 5;
  for (const q of [-1, 1]) { seitenrohr(s, q * 0.402, 0.018, 0.012, licht(PINK, 'bunt', 0.9), n, seg); seitenrohr(s, q * 0.33, 0.02, 0.007, licht(CYAN), n, seg); }
  bogenrohr(s, -0.012, -0.32, 0.013, licht(PINK, 'bunt', 0.9), n, seg);
  if (fein) bogenrohr(s, -0.045, -0.3, 0.009, licht(CYAN), n, seg);
  // Leuchtreklame obendrauf: eine Sieben oder eine Rakete aus Röhren
  const y0 = fein ? 3.02 : 2.06, k = fein ? 1 : 0.66, zeichnen = (punkte, r, stoff, zu) => s.put(stoff, rohr(punkte.map(([x, y]) => [x * k, y0 + y * k, 0]), r * (fein ? 1 : 0.8), fein ? 40 : 14, seg, zu));
  if (crash) {
    zeichnen([[0, 0.46], [0.07, 0.34], [0.08, 0.16], [0.05, 0.07], [-0.05, 0.07], [-0.08, 0.16], [-0.07, 0.34]], 0.015, licht(CYAN), true);
    for (const q of [-1, 1]) zeichnen([[q * 0.075, 0.2], [q * 0.16, 0.08], [q * 0.06, 0.09]], 0.012, licht(PINK, 'bunt', 0.9));
    s.put(licht(GELB), new THREE.TorusGeometry(0.028 * k, 0.008, 5, 12), 0, y0 + 0.28 * k, 0);
    zeichnen([[-0.035, 0.05], [0, -0.04], [0.035, 0.05]], 0.014, licht(0xffa030, 'flackern'));
  } else {
    zeichnen([[0.13, 0.42], [0, 0.425], [-0.13, 0.42], [-0.1, 0.33], [0, 0.17], [0.03, 0.02]], 0.02, licht(CYAN));
    zeichnen([[0.17, 0.465], [0, 0.472], [-0.18, 0.465], [-0.14, 0.32], [-0.03, 0.16], [0, 0.02]], 0.012, licht(PINK, 'bunt', 0.9));
  }
  const v = { s, ...rest, art: 'neon', mass: 1.25, oben: fein ? 4.05 : 2.95, beweglich: [], schein: [bodenschein(PINK, 2.6, 0.6), hof(CYAN, 0.75, 0.5, 0, y0 + 0.22 * k, 0.05)] };
  if (fein) { // Anzeigeturm und zwei Lichtsäulen
    s.put(schwarz, new THREE.CylinderGeometry(0.66, 0.66, 0.92, 26, 1, false, Math.PI - 0.66, 1.32), 0, 2.52, 0.475);
    const rand = [];
    for (const [y, um] of [[2.965, 1], [2.075, -1]]) for (let i = 0; i <= 20; i++) { const a = um * (-0.64 + 1.28 * i / 20); rand.push([Math.sin(a) * 0.635, y, 0.38 - Math.cos(a) * 0.635]); }
    s.put(licht(PINK, 'bunt', 0.9), rohr(rand, 0.015, 160, 8, true));
    for (const q of [-1, 1]) { s.put(STOFF.schwarz, rund(0.08, 2.1, 0.1, 0.02), q * 0.5, 1.05, -0.12); for (let i = 0; i < 16; i++) s.put(licht(i % 2 ? CYAN : PINK, 'balken', i / 16), new THREE.BoxGeometry(0.052, 0.085, 0.012), q * 0.5, 0.17 + i * 0.118, -0.176); }
    v.tafel = new THREE.CylinderGeometry(0.62, 0.62, 0.86, 26, 1, true, Math.PI - 0.62, 1.24).translate(0, 2.52, 0.38);
  }
  return v;
}

// ---- 5 Gold und Goldrakete ----
const HELLGOLD = { farbe: 0xffe29a, metall: 1, rau: 0.12 }, GOLD = { farbe: 0xffc23a, metall: 1, rau: 0.2 }, TIEFGOLD = { farbe: 0xb87a18, metall: 1, rau: 0.32 }, stein = (f) => ({ farbe: f, metall: 0.3, rau: 0.06 });
function krone(s, y0, R, fein) {
  const n = fein ? 8 : 6;
  s.put(GOLD, drehteil([[R, 0], [R + 0.012, 0.015], [R + 0.012, 0.05], [R, 0.065], [R - 0.015, 0.06], [R - 0.015, 0.005]], 'y', fein ? 48 : 14), 0, y0, 0);
  s.put(STOFF.samt, new THREE.SphereGeometry(R - 0.02, fein ? 30 : 10, fein ? 16 : 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.95, 1), 0, y0 + 0.05, 0);
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2, c = Math.cos(a), t = Math.sin(a);
    s.put(GOLD, rohr([[c * R, y0 + 0.05, t * R], [c * R * 1.12, y0 + R * 0.85, t * R * 1.12], [c * R * 0.7, y0 + R * 1.35, t * R * 0.7], [0, y0 + R * 1.42, 0]], 0.012, fein ? 20 : 5, fein ? 8 : 3));
    s.put(stein([0xd81030, 0x1a4ad8, 0x12a050, 0xf4f0ff][i % 4]), fein ? new THREE.SphereGeometry(0.019, 14, 10) : new THREE.OctahedronGeometry(0.022), c * (R + 0.014), y0 + 0.033, t * (R + 0.014));
  }
  s.put(stein(0xd81030), new THREE.OctahedronGeometry(0.042).scale(1, 1.5, 1), 0, y0 + R * 1.42 + 0.06, 0);
}
function gold(fein, crash) {
  const { s, ...rest } = gehaeuse({ fein, walzen: !crash, bilder: kunst('gold', crash ? 'crash' : 'automat'), stoffe: { lack: GOLD, kante: licht(0xfff0b0), chrom: HELLGOLD, gold: GOLD, schwarz: { farbe: 0x4a0612, metall: 0.2, rau: 0.35 } } }), n = fein ? 22 : 9;
  for (const q of [-1, 1]) {
    // Samt mit goldenen Knöpfen an den Seiten
    s.put(STOFF.samt, new THREE.PlaneGeometry(0.5, 0.78).rotateY(q * Math.PI / 2), q * 0.3835, 0.62, 0.02);
    s.put(GOLD, (fein ? rahmen : eckrahmen)(0.56, 0.84, 0.5, 0.78, 0.016, 0.03, 0.004).rotateY(Math.PI / 2), q * 0.385, 0.62, 0.02);
    for (let y = 0; y < 5; y++) for (let z = 0; z < 3 - (y % 2); z++) s.put(GOLD, fein ? new THREE.OctahedronGeometry(0.011) : new THREE.ConeGeometry(0.015, 0.012, 4, 1, true).rotateZ(-q * Math.PI / 2), q * (fein ? 0.386 : 0.389), 0.32 + y * 0.15, -0.14 + z * 0.16 + (y % 2) * 0.08);
    // Säulen neben den Walzen, Ranken am Bogen
    s.put(GOLD, drehteil([[0.045, 0], [0.045, 0.03], [0.032, 0.045], [0.028, 0.08], [0.028, 0.5], [0.034, 0.53], [0.048, 0.555], [0.048, 0.585]], 'y', fein ? n : 7), q * 0.43, 1.06, -0.25);
    s.put(stein(q > 0 ? 0xd81030 : 0x1a4ad8), new THREE.OctahedronGeometry(0.038).scale(1, 1.4, 1), q * 0.43, 1.7, -0.25);
    for (const [x, y, w] of [[0.4, 1.76, 0.085], [0.44, 1.93, 0.06], [0.3, 2.06, 0.07]].slice(0, fein ? 3 : 2)) s.put(GOLD, rohr(Array.from({ length: 12 }, (_, i) => { const a = i / 11 * 5.2, r = w * (1 - i / 14); return [q * (x + Math.cos(a) * r), y + Math.sin(a) * r, -0.28]; }), 0.0135, fein ? 40 : 14, fein ? 8 : 3));
  }
  if (crash) { // goldene Rakete auf ihrem Startgestell
    const y0 = 2.02, k = fein ? 1.5 : 1;
    s.put(GOLD, drehteil([[0, 0.02], [0.034, 0.025], [0.05, 0.07], [0.056, 0.14], [0.044, 0.23], [0.018, 0.3], [0, 0.325]].map(([r, y]) => [r * k, y * k]), 'y', n), 0, y0, 0);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; s.put(STOFF.samt, quader(0.012, 0.12 * k, 0.09 * k, 0.003), Math.sin(a) * 0.08 * k, y0 + 0.07 * k, Math.cos(a) * 0.08 * k, 0, a, 0); }
    s.put(stein(0x1a4ad8), new THREE.SphereGeometry(0.02 * k, n, 6), 0, y0 + 0.19 * k, -0.042 * k);
    s.put(licht(0xffb040, 'flackern'), new THREE.ConeGeometry(0.03 * k, 0.06 * k, 8).rotateX(Math.PI), 0, y0 + 0.0 * k, 0);
  } else krone(s, 2.05, fein ? 0.2 : 0.155, fein);
  // Münzen quellen aus der Schale
  const r = zufall(19), muenze = fein ? drehteil([[0, -0.003], [0.026, -0.003], [0.028, 0], [0.026, 0.003], [0, 0.003]], 'y', 16) : drehteil([[0.028, -0.004], [0.028, 0.004], [0, 0.005]], 'y', 6);
  for (let i = 0; i < (fein ? 60 : 14); i++) { const a = r() * Math.PI, w = Math.sqrt(r()) * 0.12; s.put(i % 5 ? GOLD : TIEFGOLD, muenze, Math.cos(a) * w * 1.5, 0.17 + (1 - w / 0.12) * 0.09 * r(), -0.34 - Math.sin(a) * w, (r() - 0.5) * 1.3, r() * 3, (r() - 0.5) * 1.3); }
  for (let i = 0; i < (fein ? 150 : 18); i++) { const a = r() * Math.PI, w = Math.sqrt(r()) * (fein ? 0.4 : 0.2), h = Math.max(0, 0.1 - w * 0.25) * r(), kipp = h > 0.02 ? 1.4 : 0.12; s.put(i % 5 ? GOLD : TIEFGOLD, muenze, Math.cos(a) * w * 1.3, 0.006 + h, (fein ? -0.55 : -0.44) - Math.sin(a) * w * 0.75, (r() - 0.5) * kipp, r() * 3, (r() - 0.5) * kipp); }
  return { s, ...rest, art: crash ? 'schirm' : 'walzen', mass: 1.25, oben: fein ? 3.3 : 3.0, beweglich: [], schein: [bodenschein(0xffb53a, 2.6, 0.45)] };
}

// ---- 6 Diamant und UFO ----
let kristallstoff;
function kristall() { // geschliffenes Glas: Dreiecke in vielen Blautönen mit hellen Kanten
  if (kristallstoff) return kristallstoff;
  const t = canvasTex(512, 512, (c, w, h) => {
    const n = 7, r = zufall(5), P = [], ton = () => { const l = r(); return l < 0.16 ? '#eafcff' : l < 0.4 ? '#8fdcff' : l < 0.66 ? '#3fa4ee' : l < 0.88 ? '#1d6fc4' : '#0d4590'; };
    for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) P.push([(x + (x % n ? (r() - 0.5) * 0.75 : 0)) * w / n, (y + (y % n ? (r() - 0.5) * 0.75 : 0)) * h / n]);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const [a, b, d, e] = [y * (n + 1) + x, y * (n + 1) + x + 1, (y + 1) * (n + 1) + x, (y + 1) * (n + 1) + x + 1].map((i) => P[i]);
      for (const D of r() < 0.5 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]]) { c.beginPath(); D.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); c.fillStyle = ton(); c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(235,252,255,.75)'; c.stroke(); }
    }
  });
  t.repeat.set(2.2, 2.2);
  return (kristallstoff = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.42, roughness: 0.08, metalness: 0.35, envMap: UMGEBUNG, envMapIntensity: 1.3 }));
}
// Brillant aus leuchtenden Facetten in fünf Tönen, so funkelt er auch in dunklen Räumen. spiegelt: jede zweite Facette der Krone glänzt stattdessen wie Glas.
const FUNKELN = [0xffffff, 0xd6f7ff, 0x9fe6ff, 0x5cbcf4, 0x2f86d2].map((f) => licht(f)), GLAS = { farbe: 0xbfeeff, metall: 0.75, rau: 0.03 };
function brillant(s, R, n, spiegelt, x = 0, y = 0, z = 0) { // Tafel, Krone, Rundiste, Pavillon
  const P = (r, h, k) => [Math.cos(k / n * Math.PI * 2) * r, h, Math.sin(k / n * Math.PI * 2) * r], ton = new Map(), dazu = (stoff, ...f) => { if (!ton.has(stoff)) ton.set(stoff, []); ton.get(stoff).push(...f); };
  for (let k = 0; k < n; k++) {
    const t0 = P(R * 0.56, R * 0.36, k), t1 = P(R * 0.56, R * 0.36, k + 1), m0 = P(R, 0.02 * R, k + 0.5), m1 = P(R, 0.02 * R, k + 1.5), g = P(R * 0.83, R * 0.2, k + 1), u0 = P(R * 0.5, -R * 0.46, k), u1 = P(R * 0.5, -R * 0.46, k + 1), hell = k % 2;
    dazu(FUNKELN[hell ? 0 : 1], [[0, R * 0.36, 0], t1, t0]);
    dazu(spiegelt && hell ? GLAS : FUNKELN[hell ? 1 : 3], [t0, t1, m0]);
    dazu(FUNKELN[2], [t1, g, m0], [t1, m1, g], [g, m1, m0]);
    dazu(FUNKELN[hell ? 2 : 3], [m0, m1, u1]);
    dazu(spiegelt && !hell ? GLAS : FUNKELN[hell ? 4 : 2], [m0, u1, u0]);
    dazu(FUNKELN[hell ? 1 : 4], [u1, [0, -R * 0.95, 0], u0]);
  }
  for (const [stoff, f] of ton) s.put(stoff, vielflach(f), x, y, z);
}
const spitze = (h, q) => [new THREE.CylinderGeometry(q * 0.92, q, h * 0.78, 6, 1, true).translate(0, h * 0.39, 0), new THREE.ConeGeometry(q * 0.92, h * 0.22, 6, 1, true).translate(0, h * 0.89, 0)];
const facetten = (g) => { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };
function diamant(fein, crash) {
  const silber = { farbe: 0xf4faff, metall: 1, rau: 0.08 }, eis = licht(0xaef4ff), { s, ...rest } = gehaeuse({ fein, walzen: !crash, bilder: kunst('diamant', crash ? 'crash' : 'automat'), stoffe: { lack: { bild: kristall() }, kante: eis, chrom: silber, gold: silber, schwarz: { farbe: 0x0a1e3e, metall: 0.4, rau: 0.2 } } }), n = fein ? 60 : 18, seg = fein ? 8 : 5, r = zufall(77);
  for (const q of [-1, 1]) seitenrohr(s, q * 0.4, 0.016, 0.01, eis, n, seg);
  bogenrohr(s, -0.011, -0.32, 0.012, eis, n, seg);
  // Kristalle wachsen aus dem Boden und auf dem Bogen
  for (const q of [-1, 1]) for (let i = 0; i < (fein ? 13 : 6); i++) {
    const h = (0.16 + r() * 0.62) * (i < 3 ? 1.3 : 0.75), x = q * (fein ? 0.42 + r() * 0.24 : 0.4 + r() * 0.04), z = -0.34 + r() * 0.6, rz = -q * (fein ? 0.05 + r() * 0.5 : 0.03 + r() * 0.06), rx = (r() - 0.6) * (fein ? 0.6 : 0.35), dreh = r() * 3;
    for (const g of spitze(h, 0.028 + r() * 0.045)) s.put(i % 3 ? STOFF.kristall : { ...STOFF.kristall, farbe: 0x4aa8ec }, facetten(g.rotateY(dreh)), x, 0, z, rx, 0, rz);
  }
  for (let i = 0; i < (fein ? 9 : 5); i++) { const x = (i - (fein ? 4 : 2)) * (fein ? 0.075 : 0.14), y = 1.86 + Math.sqrt(Math.max(0, 1 - (x / 0.39) ** 2)) * 0.235; for (const g of spitze((0.1 + r() * 0.12) * (crash && !fein ? 0.5 : 1), 0.022 + r() * 0.02)) s.put(STOFF.kristall, facetten(g), x, y, -0.12 + r() * 0.24, (r() - 0.5) * 0.5, 0, -x * 1.5); }
  const y0 = fein ? 2.72 : crash ? 2.26 : 2.33, R = fein ? 0.3 : 0.125, stueck = sammler(), oben = new THREE.Group();
  if (crash) { // UFO, das über dem Automaten schwebt und ihn anleuchtet
    const k = fein ? 1.35 : 0.72;
    stueck.put(silber, drehteil([[0, -0.05], [0.12, -0.046], [0.27, -0.012], [0.3, 0], [0.27, 0.014], [0.13, 0.05], [0, 0.055]].map(([a, y]) => [a * k, y * k]), 'y', fein ? 48 : 16));
    stueck.put(STOFF.kristall, new THREE.SphereGeometry(0.12 * k, fein ? 30 : 10, fein ? 14 : 5, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.045 * k, 0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; stueck.put(licht([0xffe45e, 0xff5ac8, 0x5af0ff][i % 3], 'lauf', i % 3), new THREE.SphereGeometry(0.017 * k, fein ? 6 : 5, fein ? 4 : 3), Math.cos(a) * 0.245 * k, 0.028 * k, Math.sin(a) * 0.245 * k); }
    stueck.put(licht(0xc8f8ff), new THREE.CircleGeometry(0.09 * k, 16).rotateX(Math.PI / 2), 0, -0.053 * k, 0);
  } else brillant(stueck, R, 12, fein);
  stueck.fertig(oben);
  oben.position.y = y0;
  const v = { s, ...rest, art: crash ? 'schirm' : 'walzen', mass: 1.25, oben: fein ? 4.1 : 3.05, beweglich: [[oben, (o, t) => { o.rotation.y = t * (crash ? 0.5 : 0.8); o.position.y = y0 + Math.sin(t * 1.4) * (fein ? 0.035 : 0.015); }]], schein: [bodenschein(0x5ac8ff, 2.8, 0.6), hof(0x9fe0ff, fein ? 2 : 0.8, 0.5, 0, y0, 0.1)], trabant: { y: y0, weit: fein ? 0.52 : 0.26, gross: fein ? 0.05 : 0.036, ecken: fein ? 8 : 5 } };
  return v;
}

// Farbe von Lichtring und Funken, wenn eine Generation neu dasteht
export const GLANZ = [0xffd890, 0xffe6b0, 0xffa838, 0xff5ad0, 0xffcf4a, 0x8fe4ff];

// ---- Zusammensetzen ----
const BAUEN = [schaebig, klassisch, lichter, neon, gold, diamant], vorlagen = new Map(), LEER = new THREE.MeshBasicMaterial({ color: 0x0a0a0c });
// Einmal bauen, danach nur noch kopieren. Kopien teilen sich die Formen.
function einmal(name, bauen) {
  if (!vorlagen.has(name)) vorlagen.set(name, bauen());
  return vorlagen.get(name);
}
function podest() { // der eigene Automat steht auf einer beleuchteten Bühne
  const s = sammler(), g = new THREE.Group();
  s.put(STOFF.schwarz, drehteil([[0.8, 0], [0.84, 0.02], [0.84, 0.06], [0.79, 0.085], [0, 0.085]], 'y', 48));
  s.put(STOFF.gold, new THREE.TorusGeometry(0.815, 0.011, 6, 60).rotateX(Math.PI / 2), 0, 0.075, 0);
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; s.put(licht(LAMPE, 'lauf', i % 3), new THREE.SphereGeometry(0.018, 8, 6), Math.cos(a) * 0.845, 0.04, Math.sin(a) * 0.845); }
  return s.fertig(g);
}
const vorlage = (generation, spiel, eigen) => einmal(`${generation}/${spiel}/${eigen}`, () => {
  const { s, hebel, ...v } = BAUEN[generation](eigen, spiel === 'crash');
  return { beweglich: [], schein: [], ...v, koerper: s.fertig(new THREE.Group()), hebel: hebel.fertig(new THREE.Group()) };
});
const steinring = ({ weit, gross, ecken }, viele) => einmal(`ring/${weit}/${viele}`, () => {
  const s = sammler();
  for (let i = 0; i < viele; i++) { const a = i / viele * Math.PI * 2; brillant(s, gross, ecken, false, Math.cos(a) * weit, Math.sin(a * 2) * 0.02, Math.sin(a) * weit); }
  return s.fertig(new THREE.Group());
}).clone();

// Zurück kommt { g, hebel, anzeige: Netz, dem man sein Bild gibt, art: wie es gemalt wird, tafel: Netz oder null, hoehe: darüber ist Platz, bewegen(t) oder null,
// dehnen(breit, hoch): 1, 1 = normal. Das Podest des eigenen Automaten bleibt dabei, wie es ist }
export function automatHolen({ generation, farbe, spiel, eigen = false, trabanten = 0 }) {
  const v = vorlage(generation, spiel, eigen), g = new THREE.Group(), innen = einfaerben(v.koerper, farbe), hebel = v.hebel.clone(), anzeige = new THREE.Mesh(v.anzeige, LEER), tun = [];
  innen.traverse((o) => { if (o.material === BLECH) o.material = blechstoff(farbe, spiel); });
  innen.scale.setScalar(v.mass);
  hebel.position.set(...v.hebelort);
  anzeige.name = 'anzeige';
  innen.add(hebel, anzeige, ...v.schein.map((x) => x.clone()));
  for (const [vorbild, bewegen] of v.beweglich) { const o = vorbild.clone(); innen.add(o); tun.push((t) => bewegen(o, t)); }
  if (trabanten && v.trabant) { // je weitere Verdopplung kreisen zwei kleine Diamanten mehr
    const ring = steinring(v.trabant, trabanten);
    ring.position.y = v.trabant.y;
    innen.add(ring);
    tun.push((t) => { ring.rotation.y = -t * 0.9; });
  }
  const tafel = v.tafel ? new THREE.Mesh(v.tafel, LEER) : null;
  if (tafel) innen.add(tafel);
  g.add(innen);
  if (eigen) { g.add(einmal('podest', podest).clone()); innen.position.y = 0.085; }
  return { g, hebel, anzeige, art: v.art, tafel, hoehe: v.oben, bewegen: tun.length ? (t) => { for (const f of tun) f(t); } : null, dehnen(breit, hoch) { innen.scale.set(v.mass * breit, v.mass * hoch, v.mass * breit); } };
}
