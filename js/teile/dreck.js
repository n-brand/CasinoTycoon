// Dreck im Zimmer: Flecken und Müll am Boden, schmierige Wände, Spinnweben. Jede Stelle am Boden lässt sich einzeln wegwischen, trotzdem sind es zusammen nur drei Zeichenaufrufe.
import * as THREE from 'three';
import { canvasTex } from './helfer.js';
import { sammler, quader, drehteil, zufall, STOFF } from './bausatz.js';

// ---- Flecken: ein Bild mit acht Feldern ----
const FELD = 256, ZEILE = 4, NAMEN = ['kaffee', 'staub', 'schuhe', 'pfuetze', 'cola', 'kruemel', 'kippen', 'schimmel'];
function klecks(c, r, farbe, groesse, n = 9) { // mehrere Kreise ergeben einen unregelmässigen Rand
  c.fillStyle = farbe;
  for (let i = 0; i < n; i++) { const w = r() * 7, d = r() * groesse * 0.55; c.beginPath(); c.arc(128 + Math.cos(w) * d, 128 + Math.sin(w) * d, groesse * (0.35 + r() * 0.35), 0, 7); c.fill(); }
}
function spritzer(c, r, farbe, n, von, bis, gross) {
  c.fillStyle = farbe;
  for (let i = 0; i < n; i++) { const w = r() * 7, d = von + r() * (bis - von); c.beginPath(); c.arc(128 + Math.cos(w) * d, 128 + Math.sin(w) * d, 1 + r() * gross, 0, 7); c.fill(); }
}
const MALEN = {
  kaffee(c, r) { klecks(c, r, 'rgba(74,44,20,.5)', 74); klecks(c, r, 'rgba(44,24,10,.45)', 52); c.strokeStyle = 'rgba(38,20,8,.8)'; c.lineWidth = 9; c.beginPath(); c.arc(150, 112, 46, 0.4, 6.2); c.stroke(); spritzer(c, r, 'rgba(60,34,14,.85)', 24, 70, 118, 7); },
  staub(c, r) { klecks(c, r, 'rgba(176,164,140,.2)', 92, 12); for (let i = 0; i < 420; i++) { const w = r() * 7, d = Math.sqrt(r()) * 112; c.fillStyle = `rgba(${200 + r() * 40},${188 + r() * 40},${160 + r() * 40},${0.25 + r() * 0.5})`; c.fillRect(128 + Math.cos(w) * d, 128 + Math.sin(w) * d, 1 + r() * 3.5, 1 + r() * 2.5); } },
  schuhe(c) { for (const [x, y, w] of [[66, 196, 0.35], [118, 150, 0.2], [128, 84, 0.42], [184, 44, 0.28]]) { c.save(); c.translate(x, y); c.rotate(w); c.fillStyle = 'rgba(26,18,12,.72)'; c.beginPath(); c.ellipse(0, -10, 13, 21, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, 25, 10, 11, 0, 0, 7); c.fill(); c.clearRect(-14, -16, 28, 3); c.clearRect(-14, -6, 28, 3); c.restore(); } },
  pfuetze(c, r) { klecks(c, r, 'rgba(150,196,214,.5)', 86, 11); klecks(c, r, 'rgba(206,232,240,.3)', 60, 6); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(112, 116, 48, 3.5, 4.6); c.stroke(); spritzer(c, r, 'rgba(180,214,228,.65)', 12, 88, 118, 8); },
  cola(c, r) { klecks(c, r, 'rgba(20,10,8,.72)', 70); c.fillStyle = 'rgba(20,10,8,.7)'; c.beginPath(); c.moveTo(120, 120); c.lineTo(236, 208); c.lineTo(212, 226); c.closePath(); c.fill(); spritzer(c, r, 'rgba(24,12,8,.8)', 30, 74, 120, 6); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(108, 106, 22, 9, -0.5, 0, 7); c.fill(); },
  kruemel(c, r) { for (let i = 0; i < 130; i++) { const w = r() * 7, d = Math.sqrt(r()) * 108; c.fillStyle = ['#e6cf9c', '#c79a56', '#f1e6c6', '#9a6b34'][Math.floor(r() * 4)]; c.beginPath(); c.arc(128 + Math.cos(w) * d, 128 + Math.sin(w) * d, 2 + r() * 5, 0, 7); c.fill(); } },
  kippen(c, r) { klecks(c, r, 'rgba(120,116,110,.35)', 66); for (let i = 0; i < 9; i++) { c.save(); c.translate(48 + r() * 160, 48 + r() * 160); c.rotate(r() * 7); c.fillStyle = '#f4f0e6'; c.fillRect(-17, -4, 24, 8); c.fillStyle = '#d98a3c'; c.fillRect(7, -4, 13, 8); c.restore(); } for (let i = 0; i < 5; i++) { c.fillStyle = ['#e8a0b4', '#d9d4c8'][i % 2]; c.beginPath(); c.arc(60 + r() * 140, 60 + r() * 140, 6 + r() * 4, 0, 7); c.fill(); } },
  schimmel(c, r) { for (let i = 0; i < 260; i++) { const w = r() * 7, d = r() * r() * 118; c.fillStyle = `rgba(${28 + r() * 40},${40 + r() * 34},${22 + r() * 20},${0.3 + r() * 0.5})`; c.beginPath(); c.arc(128 + Math.cos(w) * d, 110 + Math.sin(w) * d * 0.8, 2 + r() * 7, 0, 7); c.fill(); } for (let i = 0; i < 7; i++) { const x = 60 + r() * 136; c.fillStyle = 'rgba(52,44,24,.5)'; c.fillRect(x, 110, 3 + r() * 4, 50 + r() * 86); } },
};
let fleckstoff, webstoff;
function stoffe() {
  fleckstoff ??= new THREE.MeshStandardMaterial({ map: canvasTex(ZEILE * FELD, 2 * FELD, (c) => NAMEN.forEach((n, i) => { c.save(); c.translate((i % ZEILE) * FELD, Math.floor(i / ZEILE) * FELD); c.beginPath(); c.rect(0, 0, FELD, FELD); c.clip(); MALEN[n](c, zufall(17 + i * 31)); c.restore(); })), transparent: true, depthWrite: false, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 });
  webstoff ??= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: canvasTex(256, 256, (c) => {
    c.strokeStyle = 'rgba(235,238,240,.8)'; c.lineWidth = 2.2;
    for (let i = 0; i <= 5; i++) { const w = i / 5 * Math.PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(w) * 250, Math.sin(w) * 250); c.stroke(); }
    for (let k = 1; k < 7; k++) { c.beginPath(); for (let i = 0; i <= 5; i++) { const w = i / 5 * Math.PI / 2, d = k * 36 * (i % 5 ? 0.92 : 1); c[i ? 'lineTo' : 'moveTo'](Math.cos(w) * d, Math.sin(w) * d); } c.stroke(); }
  }) });
  return { fleckstoff, webstoff };
}
// Rechteck mit einem Feld des Bildes. eck: vier Ecken [x, y, z] gegen den Uhrzeigersinn, von links unten
function feld(ziel, name, eck) {
  const i = NAMEN.indexOf(name), u0 = (i % ZEILE) / ZEILE, v0 = 1 - (Math.floor(i / ZEILE) + 1) / 2, uv = [[u0, v0], [u0 + 1 / ZEILE, v0], [u0 + 1 / ZEILE, v0 + 0.5], [u0, v0 + 0.5]];
  for (const k of [0, 1, 2, 0, 2, 3]) { ziel.ort.push(...eck[k]); ziel.uv.push(...uv[k]); }
}
const form = ({ ort, uv }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };

// ---- Müll, etwas grösser als in echt, damit man ihn von weitem sieht ----
const matt = (farbe, rau = 0.8) => ({ farbe, metall: 0, rau });
const ROT = matt(0xd8342c, 0.5), WEISS = matt(0xf4f0e4), PAPPE = matt(0xb98a52), SACK = matt(0x1b1d21, 0.35);
const becher = drehteil([[0, 0], [0.045, 0], [0.066, 0.17], [0.058, 0.17], [0.04, 0.01]], 'y', 9), dose = drehteil([[0, 0], [0.045, 0.004], [0.048, 0.02], [0.048, 0.14], [0.04, 0.155], [0, 0.155]], 'y', 9), knuell = new THREE.IcosahedronGeometry(0.075, 0);
const flasche = drehteil([[0, 0], [0.05, 0.004], [0.052, 0.17], [0.02, 0.24], [0.019, 0.31], [0, 0.31]], 'y', 9), rolle = drehteil([[0.025, 0], [0.07, 0], [0.07, 0.12], [0.025, 0.12]], 'y', 12), beutel = new THREE.SphereGeometry(0.3, 9, 7).scale(1, 0.85, 1), zipfel = new THREE.ConeGeometry(0.07, 0.16, 6, 1, true);
const blatt = (b, h) => new THREE.PlaneGeometry(b, h).rotateX(-Math.PI / 2);
const MUELL = { // s: Sammler, x und z: Ort, r: Zufall
  becher: (s, x, z, r) => s.put(ROT, becher, x, 0.06, z, Math.PI / 2, 0, r() * 7),
  dose: (s, x, z, r) => s.put({ farbe: [0xc9ced4, 0x2f8f5a, 0x2f6fb0][Math.floor(r() * 3)], metall: 0.7, rau: 0.35 }, dose, x, 0.048, z, Math.PI / 2, 0, r() * 7),
  knuell: (s, x, z, r) => s.put(WEISS, knuell, x, 0.055, z, r() * 3, r() * 3, 0),
  flasche: (s, x, z, r) => s.put({ farbe: 0x2c6b3a, metall: 0.1, rau: 0.15 }, flasche, x, 0.052, z, Math.PI / 2, 0, r() * 7),
  zeitung: (s, x, z, r) => { const w = r() * 7; s.put(matt(0xd9d4c6), blatt(0.34, 0.26), x, 0.016, z, 0, w, 0); s.put(matt(0xe9e5d8), blatt(0.3, 0.24), x + 0.06, 0.022, z + 0.05, 0.05, w + 0.5, 0.04); },
  schachtel: (s, x, z, r) => { const w = r() * 7; s.put(PAPPE, quader(0.36, 0.045, 0.36, 0.004), x, 0.024, z, 0, w, 0); s.put(PAPPE, quader(0.36, 0.012, 0.36, 0.003), x + Math.sin(w) * -0.2, 0.17, z + Math.cos(w) * -0.2, -1.2, w, 0); },
  klopapier: (s, x, z, r) => { const w = r() * 7; s.put(WEISS, rolle, x, 0.07, z, Math.PI / 2, 0, w); s.put(WEISS, blatt(0.11, 0.75), x + Math.sin(w) * 0.4, 0.014, z + Math.cos(w) * 0.4, 0, w, 0); },
  sack: (s, x, z, r) => { for (const [dx, dz, k] of [[0, 0, 1], [0.42, 0.06, 0.8], [0.16, -0.36, 0.7]]) { const g = beutel.clone().scale(k, k, k); s.put(SACK, g, x + dx, 0.24 * k, z + dz, 0, r() * 7, 0); s.put(SACK, zipfel, x + dx, 0.5 * k, z + dz, 0.2, 0, 0.15); } s.put(PAPPE, quader(0.42, 0.3, 0.34, 0.006), x - 0.3, 0.15, z + 0.3, 0, 0.6, 0); },
};
// Was in welchem Zimmer herumliegt
const ALLGEMEIN = { flecken: ['kaffee', 'staub', 'schuhe', 'cola', 'kruemel', 'staub', 'kippen'], muell: ['becher', 'dose', 'knuell', 'zeitung', 'knuell', 'schachtel', 'flasche'] };
const ARTEN = {
  toiletten: { flecken: ['pfuetze', 'schuhe', 'schimmel', 'pfuetze', 'kaffee', 'schuhe'], muell: ['klopapier', 'knuell', 'klopapier', 'knuell', 'becher'] },
  bar: { flecken: ['cola', 'kruemel', 'pfuetze', 'kaffee', 'schuhe', 'kippen'], muell: ['flasche', 'dose', 'becher', 'flasche', 'knuell'] },
  eingang: { flecken: ['kippen', 'schuhe', 'staub', 'kaffee', 'kippen'], muell: ['zeitung', 'dose', 'schachtel', 'knuell', 'becher'] },
};

// orte: [x, z, 'sack' oder nichts] je Stelle, raum: { breite, tiefe, hoehe } für die Wände oder null (draussen). Zu sehen ist am Anfang nichts.
export function dreckBauen(orte, art, raum, seed = 7) {
  const r = zufall(seed * 7919 + 11), { flecken, muell } = ARTEN[art] ?? ALLGEMEIN, g = new THREE.Group(), boden = { ort: [], uv: [] }, s = sammler(), { fleckstoff: stoff, webstoff: web } = stoffe();
  const enden = [[], []]; // bis zu welcher Ecke Flecken und Müll der Stelle k reichen
  orte.forEach(([x, z, was], k) => {
    if (was !== 'sack') {
      const h = 0.36 + r() * 0.36, w = r() * 7, [cx, cz] = [Math.cos(w) * h, Math.sin(w) * h];
      feld(boden, flecken[k % flecken.length], [[x - cx + cz, 0.012, z + cz + cx], [x + cx + cz, 0.012, z - cz + cx], [x + cx - cz, 0.012, z - cz - cx], [x - cx - cz, 0.012, z + cz - cx]]);
      if (k % 3 < 2) MUELL[muell[Math.floor(k * 0.67) % muell.length]](s, x + (r() - 0.5) * 0.5, z + (r() - 0.5) * 0.5, r);
      if (k % 4 === 1) MUELL.knuell(s, x + (r() - 0.5) * 0.7, z + (r() - 0.5) * 0.7, r);
    } else MUELL.sack(s, x, z, r);
    enden[0].push(boden.ort.length / 3);
    enden[1].push(s.teile.reduce((n, t) => n + t.geo.attributes.position.count, 0));
  });
  const netze = [new THREE.Mesh(form(boden), stoff)];
  if (s.teile.length) netze.push(s.fertig(new THREE.Group()).children[0]);
  netze.forEach((n) => { n.geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(n.geometry.attributes.position.count), 1)); n.geometry.setDrawRange(0, 0); n.frustumCulled = false; g.add(n); });
  netze[0].renderOrder = -2; // Flecken liegen unter den Schatten der Leute

  // Wände: Schmier in Kniehöhe und Spinnweben in den Ecken, je dreckiger, desto mehr
  let wand = null, weben = null, stueck = 0;
  if (raum) {
    const { breite: B, tiefe: T, hoehe: H } = raum, w = { ort: [], uv: [] }, viele = Math.round((B + 2 * T) / 1.7);
    for (let k = 0; k < viele; k++) {
      const seite = k % 3, a = (r() - 0.5) * ((seite ? T : B) - 1.6), b = 0.45 + r() * 0.5, y = 0.35 + r() * 1.5, name = r() < 0.7 ? 'schimmel' : 'kaffee';
      const p = (u, v) => (seite === 0 ? [a + u, y + v, -T / 2 + 0.015] : seite === 1 ? [-B / 2 + 0.015, y + v, a - u] : [B / 2 - 0.015, y + v, a + u]);
      feld(w, name, [p(-b, -b), p(b, -b), p(b, b), p(-b, b)]);
    }
    wand = new THREE.Mesh(form(w), stoff);
    stueck = viele;
    const e = { ort: [], uv: [] };
    for (const q of [-1, 1]) for (const [y, gross] of [[H - 0.02, 1.1], [H - 0.02, 0.8]]) { const x = q * (B / 2 - 0.02), tief = gross === 1.1 ? 0 : 1; for (const [u, v] of [[0, 0], [1, 0], [0, 1]]) { e.ort.push(tief ? x : x - q * u * gross, y - v * gross, tief ? -T / 2 + 0.02 + u * gross : -T / 2 + 0.03); e.uv.push(u, 1 - v); } }
    weben = new THREE.Mesh(form(e), web);
    g.add(wand, weben);
  }

  const da = orte.map(() => false);
  function neuZeichnen() {
    netze.forEach((n, art) => {
      const ziel = n.geometry.index.array;
      let i = 0;
      da.forEach((an, k) => { if (an) for (let e = k ? enden[art][k - 1] : 0; e < enden[art][k]; e++) ziel[i++] = e; });
      n.geometry.index.needsUpdate = true;
      n.geometry.setDrawRange(0, i);
      n.visible = i > 0;
    });
  }
  return {
    g, orte, da,
    zeigen(k, an) { if (da[k] !== an) { da[k] = an; neuZeichnen(); } },
    alle(n) { da.forEach((_, k) => { da[k] = k < n; }); neuZeichnen(); }, // die ersten n Stellen
    waende(menge) { if (!wand) return; wand.geometry.setDrawRange(0, Math.round(stueck * menge) * 6); weben.visible = menge > 0.45; },
    wegraeumen() { for (const n of [...netze, wand, weben]) n?.geometry.dispose(); },
  };
}
