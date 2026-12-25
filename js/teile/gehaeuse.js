// Das geschwungene Gehäuse der Automaten ab der dritten Generation. Nach Batverse (js/gotham/spielautomat-modell.js, slotBau), als Modul und mit eigenen Stoffen.
// 0.76 breit, 0.94 tief, 2.14 hoch, Front nach -z, Boden bei 0. fein: für den eigenen Automaten, sonst schlank für die Reihen.
import * as THREE from 'three';
import { STOFF, licht, sammler, rund, quader, prisma, drehteil, rohr, rahmen, eckrahmen, versatz, glatt, vorne, kurve } from './bausatz.js';
import { ATLAS, bildlage } from './automatenbild.js';

const BREIT = 0.76, WANGE = 0.05, INNEN = BREIT - 2 * WANGE;
// Seitenlinie vorne (vorne, hoch): Trittnische, Bauch, Pult mit gerundeter Lippe, geneigter Bildschirm
export const FRONT = [[0.3, 0.02], [0.306, 0.1], [0.338, 0.165], [0.35, 0.34], [0.352, 0.54], [0.38, 0.68], [0.46, 0.785], [0.54, 0.846], [0.566, 0.868], [0.577, 0.888], [0.58, 0.906], [0.572, 0.926], [0.55, 0.944], [0.46, 0.978], [0.372, 1.014], [0.328, 1.06], [0.306, 1.14], [0.284, 1.32], [0.27, 1.5], [0.264, 1.66]];
// Umriss des Bogens oben, um e nach innen versetzt
export function bogen(e, seg) {
  const a = 0.39 - e, b = 0.235 - e, P = [[-a, 1.645 + e], [a, 1.645 + e]];
  for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI; P.push([Math.cos(t) * a, 1.805 + Math.sin(t) * b]); }
  return P;
}
export const LAMPE = 0xfff3c4;

// stoffe: lack, kante (Lichtlinie), chrom, gold, schwarz. bilder: Material mit dem Atlas aus automatenbild.js. walzen: drei gewölbte Walzen, sonst ein flacher Bildschirm.
// Zurück kommt der offene Sammler s, damit jede Generation noch Teile dazulegen kann, dazu die Form der Anzeige und die Teile des Hebels mit ihrem Drehpunkt.
// Die Formen sind in jeder Generation dieselben und werden nur einmal gerechnet.
const gebaut = new Map();
export function gehaeuse({ fein, walzen, bilder, stoffe }) {
  const name = `${fein}/${walzen}`, rolle = { lack: STOFF.lack, kante: licht(0xffffff), chrom: STOFF.chrom, gold: STOFF.gold, schwarz: STOFF.schwarz, ...stoffe, kunst: { bild: bilder } };
  if (!gebaut.has(name)) gebaut.set(name, formen(fein, walzen));
  const { s, hebel, ...rest } = gebaut.get(name), mitStoff = (quelle) => { const ziel = sammler(); for (const { stoff, geo } of quelle.teile) ziel.teile.push({ stoff: rolle[stoff] ?? stoff, geo }); return ziel; };
  return { s: mitStoff(s), hebel: mitStoff(hebel), ...rest };
}
function formen(fein, walzen) {
  const [lack, kante, chrom, gold, schwarz, kunst] = ['lack', 'kante', 'chrom', 'gold', 'schwarz', 'kunst'], s = sammler(); // Stoffe kommen erst in gehaeuse() dazu
  const form = (P) => new THREE.Shape(P.map((p) => new THREE.Vector2(...p)));
  const block = (w, h, d, r = 0.01) => (fein ? rund(w, h, d, r) : quader(w, h, d, Math.min(r, 0.008))), klein = (w, h, d) => (fein ? rund(w, h, d, 0.003, 1) : new THREE.BoxGeometry(w, h, d));
  const dreh = (P, achse, seg) => drehteil(P, achse, fein ? seg : Math.max(7, Math.round(seg * 0.3))), ramme = (w, h, iw, ih, d, r) => (fein ? rahmen(w, h, iw, ih, d, r, Math.min(0.004, d * 0.3)) : eckrahmen(w, h, iw, ih, d));

  // Seitenwangen in Lack, davor die Chromkante mit eingelassener Lichtlinie
  const vorn = fein ? kurve(FRONT.map(([f, y]) => [f, y, 0])).getPoints(52).map((p) => [p.x, p.y]) : FRONT, umriss = [...vorn, [-0.33, 1.66], [-0.36, 1.63], [-0.36, 0.02]];
  const saum = [...versatz(vorn, 0.005), ...versatz(vorn, -0.018).reverse()], linie = versatz(vorn, 0.0045).filter(([, y]) => y > 0.12 && y < 1.63);
  for (const q of [-1, 1]) {
    const x = q * (BREIT / 2 - WANGE / 2);
    s.put(lack, glatt(prisma(umriss, x - WANGE / 2, x + WANGE / 2, 0.009), 42));
    s.put(chrom, glatt(prisma(saum, x - 0.021, x + 0.021, fein ? 0.004 : 0), 42));
    s.put(kante, fein ? rohr(linie.map(([f, y]) => [x, y, -f]), 0.0062, 60, 6) : prisma([...versatz(vorn.slice(1), 0.0105), ...versatz(vorn.slice(1), 0.002).reverse()], x - 0.0055, x + 0.0055, 0));
  }
  s.put(lack, block(INNEN + 0.01, 1.62, 0.03), 0, 0.84, 0.335);
  s.put(schwarz, block(BREIT - 0.03, 0.03, 0.62), 0, 0.017, 0.03);
  s.put(chrom, block(INNEN, 0.1, 0.014), 0, 0.078, -0.298);
  s.put(schwarz, block(INNEN, 0.02, 0.56), 0, 1.64, 0.03);

  // Unterschrank: Tür mit beleuchtetem Frontglas im Chromrahmen, darunter Auswurf und Münzschale
  s.put(schwarz, block(INNEN, 0.6, 0.03), 0, 0.42, -0.322);
  s.put(chrom, ramme(0.612, 0.39, 0.572, 0.35, 0.02, 0.022), 0, 0.505, -0.344);
  s.put(kunst, bildlage(vorne(0.576, 0.354), ATLAS.front, 0, 0, 0.574, 0.352), 0, 0.505, -0.3395);
  s.put(chrom, ramme(0.2, 0.066, 0.16, 0.036, 0.022, 0.014), 0, 0.268, -0.343);
  s.put(schwarz, klein(0.17, 0.044, 0.004), 0, 0.268, -0.3385);
  const schale = fein ? [[0, 0], [0.084, 0], [0.108, 0.012], [0.121, 0.045], [0.127, 0.074], [0.123, 0.08], [0.116, 0.074], [0.107, 0.042], [0.094, 0.02], [0, 0.014]] : [[0.08, 0], [0.114, 0.02], [0.127, 0.076], [0.115, 0.074], [0.096, 0.02], [0, 0.014]];
  s.put(chrom, new THREE.LatheGeometry(schale.map((p) => new THREE.Vector2(...p)), fein ? 36 : 12, Math.PI / 2, Math.PI).scale(1.72, 1, 1.05), 0, 0.148, -0.333);

  // Unter dem Pult: schräge Lackfläche mit Lautsprechern
  s.put(lack, glatt(prisma([[0.29, 0.7], [0.343, 0.7], [0.372, 0.722], [0.455, 0.793], [0.535, 0.853], [0.553, 0.874], [0.556, 0.898], [0.29, 0.898]], -INNEN / 2, INNEN / 2, 0.004), 40));
  for (const q of [-1, 1]) {
    s.put(chrom, dreh([[0.06, 0], [0.06, 0.006], [0.052, 0.009], [0.049, 0.004]], 'z', 36), q * 0.2, 0.7875, -0.4535, -0.893);
    s.put(STOFF.gitter, new THREE.CircleGeometry(0.05, fein ? 30 : 10).rotateY(Math.PI).translate(0, 0, -0.0025), q * 0.2, 0.7875, -0.4535, -0.893);
  }
  // Pult mit fünf Tasten, Startknopf und Münzeinwurf
  const pult = new THREE.Group(), p = sammler();
  pult.position.set(0, 0.955, -0.442);
  pult.rotation.x = -0.37;
  p.put(schwarz, block(INNEN, 0.034, 0.262, 0.013));
  p.put(chrom, new THREE.CylinderGeometry(0.0125, 0.0125, INNEN, fein ? 16 : 6).rotateZ(Math.PI / 2), 0, 0.001, -0.134);
  for (let i = 0; i < 5; i++) {
    const x = 0.155 - i * 0.066, [ax, ay, ab, ah] = ATLAS.tasten;
    p.put(chrom, klein(0.058, 0.014, 0.05), x, 0.019, -0.006);
    p.put(kunst, bildlage(fein ? rund(0.049, 0.02, 0.041, 0.006) : new THREE.BoxGeometry(0.049, 0.02, 0.041), [ax + i * ab / 5, ay, ab / 5, ah], 0, 0, 0.05, 0.042, 'z'), x, 0.029, -0.006);
  }
  p.put(chrom, dreh([[0.062, 0.012], [0.062, 0.024], [0.055, 0.031], [0.049, 0.027], [0.048, 0.016]], 'y', 40), -0.243);
  p.put(kunst, bildlage(dreh([[0.0475, 0.018], [0.0465, 0.034], [0.036, 0.043], [0.018, 0.047], [0, 0.048]], 'y', 32), ATLAS.start, 0, 0, 0.096, 0.096, 'z'), -0.243);
  p.put(chrom, block(0.07, 0.012, 0.096, 0.005), 0.262, 0.02, -0.002);
  p.put(schwarz, klein(0.007, 0.003, 0.056), 0.262, 0.0272, -0.002);
  p.put(licht(0x48ff8a), klein(0.004, 0.003, 0.056), 0.276, 0.0268, -0.002);
  s.dazu(p, pult);
  s.put(schwarz, prisma([[0.36, 0.985], [0.33, 1.02], [0.303, 1.062], [0.2, 1.062], [0.2, 0.985]], -INNEN / 2, INNEN / 2, 0.003));

  // Walzenfenster oder Bildschirm, leicht nach hinten geneigt
  const schirm = new THREE.Group(), w = sammler();
  schirm.position.set(0, 1.345, -0.255);
  schirm.rotation.x = 0.105;
  schirm.updateMatrix();
  w.put(schwarz, ramme(INNEN, 0.585, 0.566, 0.426, 0.034, 0.024), 0, 0, 0.004);
  w.put(gold, ramme(0.6, 0.46, 0.566, 0.426, 0.012, 0.018), 0, 0, -0.016);
  w.put(kunst, bildlage(vorne(0.56, 0.036), ATLAS.zeile, 0, 0, 0.56, 0.036), 0, -0.2595, -0.0142);
  w.put(chrom, ramme(0.576, 0.05, 0.56, 0.034, 0.006, 0.006), 0, -0.2595, -0.0155);
  let anzeige = vorne(0.568, 0.428).translate(0, 0, -0.002);
  if (walzen) {
    for (const q of [-1, 1]) {
      w.put(schwarz, new THREE.BoxGeometry(0.6, 0.012, 0.13), 0, q * 0.224, 0.075);
      w.put(schwarz, new THREE.BoxGeometry(0.012, 0.46, 0.13), q * 0.292, 0, 0.075);
      w.put(licht(0xff2436), new THREE.CylinderGeometry(0.0105, 0.0105, 0.003, 3).rotateX(Math.PI / 2).rotateZ(-q * Math.PI / 2), q * 0.2755, 0, -0.0115); // Pfeile neben der Gewinnlinie
    }
    w.put(schwarz, new THREE.BoxGeometry(0.6, 0.46, 0.01), 0, 0, 0.142);
    const f = form([[-0.286, -0.216], [0.286, -0.216], [0.286, 0.216], [-0.286, 0.216]]);
    for (const x of [-0.182, 0, 0.182]) f.holes.push(form([[x - 0.084, -0.2], [x - 0.084, 0.2], [x + 0.084, 0.2], [x + 0.084, -0.2]]));
    w.put(gold, fein ? new THREE.ExtrudeGeometry(f, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelOffset: -0.003, bevelSegments: 2 }).translate(0, 0, -0.005) : new THREE.ShapeGeometry(f).rotateY(Math.PI).translate(0, 0, -0.005));
    // Drei Trommeln: Jede zeigt ein Drittel der Leinwand, gewölbt nach hinten
    const n = fein ? 22 : 8, R = 0.286, halb = 0.85, pos = [], uv = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
      const x = 0.182 * (1 - r), punkt = (q, k) => { const a = -halb + 2 * halb * k / n; pos.push(x + q * 0.0875, R * Math.sin(a), 0.004 + R * (1 - Math.cos(a))); uv.push((r + 0.5 - q * 0.485) / 3, k / n); };
      punkt(1, i); punkt(-1, i); punkt(-1, i + 1); punkt(1, i); punkt(-1, i + 1); punkt(1, i + 1);
    }
    anzeige = new THREE.BufferGeometry();
    anzeige.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    anzeige.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    anzeige.computeVertexNormals();
  }
  anzeige.applyMatrix4(schirm.matrix);
  s.dazu(w, schirm);

  // Aufsatz: Bogen in Lack, goldener Lampenring mit Lauflicht, beleuchtetes Schild
  const seg = fein ? 40 : 14, zv = -0.318, ring = (e0, e1, d) => {
    const f = form(bogen(e0, seg));
    f.holes.push(form(bogen(e1, seg).reverse()));
    return new THREE.ExtrudeGeometry(f, { depth: d - 0.004, bevelEnabled: fein, bevelThickness: 0.002, bevelSize: 0.002, bevelOffset: -0.002, bevelSegments: 1 }).translate(0, 0, 0.002);
  };
  s.put(lack, glatt(new THREE.ExtrudeGeometry(form(bogen(0, seg)), { depth: 0.61, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelOffset: -0.014, bevelSegments: fein ? 3 : 1 }).translate(0, 0, zv + 0.014), 40));
  s.put(gold, glatt(ring(0.01, 0.052, 0.014), 30), 0, 0, zv - 0.014);
  s.put(kunst, bildlage(new THREE.ShapeGeometry(form(bogen(0.05, seg))).rotateY(Math.PI), ATLAS.bogen, 0, 1.8425, 0.68, 0.296), 0, 0, zv - 0.003);
  if (fein) s.put(chrom, glatt(ring(0.048, 0.056, 0.012), 30), 0, 0, zv - 0.018);
  const rand = bogen(0.031, 60), weg = new THREE.CurvePath(), ecken = [...rand, rand[0]].map(([x, y]) => new THREE.Vector3(x, y, 0)), birnen = 33;
  for (let i = 1; i < ecken.length; i++) weg.add(new THREE.LineCurve3(ecken[i - 1], ecken[i]));
  const birne = fein ? new THREE.SphereGeometry(0.0115, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2) : new THREE.ConeGeometry(0.0125, 0.011, 6, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.0055);
  for (let i = 0; i < birnen; i++) {
    const { x, y } = weg.getPointAt((i + 0.5) / birnen);
    s.put(licht(LAMPE, 'lauf', i % 3), birne, x, y, zv - 0.0135);
    if (fein) s.put(chrom, drehteil([[0.0158, 0], [0.0125, 0.0035]], 'z', 12), x, y, zv - 0.0138);
  }
  s.put(licht(0xfff9e6), new THREE.BoxGeometry(0.6, 0.006, 0.022), 0, 1.6425, -0.292);

  // Hebel rechts, von vorne gesehen, das ist -x: Flansch fest am Gehäuse, Nabe, Stange und Kugel drehen um x
  const hebel = sammler(), ort = [-BREIT / 2 - 0.05, 1.1, 0.02];
  s.put(chrom, dreh([[0.084, 0.052], [0.084, 0.042], [0.072, 0.032], [0.058, 0.026], [0.054, 0.012]], 'x', 40), ...ort);
  hebel.put(chrom, dreh([[0.049, 0.02], [0.052, 0.012], [0.052, -0.022], [0.044, -0.034], [0.024, -0.04], [0, -0.041]], 'x', 36));
  hebel.put(chrom, rohr([[-0.004, 0.02, 0], [-0.012, 0.1, -0.006], [-0.026, 0.24, -0.016], [-0.034, 0.36, -0.012], [-0.036, 0.468, 0]], 0.0135, fein ? 30 : 5, fein ? 14 : 6));
  hebel.put(chrom, dreh([[0.0135, 0.43], [0.022, 0.436], [0.024, 0.452], [0.018, 0.466], [0.0135, 0.468]], 'y', 24), -0.0355);
  hebel.put(STOFF.rot, new THREE.SphereGeometry(0.052, fein ? 24 : 10, fein ? 16 : 7), -0.036, 0.512, 0);
  return { s, anzeige, hebel, hebelort: ort };
}
