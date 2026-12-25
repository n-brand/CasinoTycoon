// Der Moment, in dem etwas Neues dasteht: Ein Vorhang aus Licht steigt um das Gerät auf, Funken fliegen. Alles zusammen sind zwei Zeichenaufrufe, danach keiner mehr.
// forceSinglePass: Sonst zeichnet Three.js den durchsichtigen Vorhang zweimal, erst hinten, dann vorne. Bei Licht, das nur aufhellt, kommt es nicht darauf an.
import * as THREE from 'three';
import { canvasTex } from './helfer.js';

const FUNKEN = 720, JE = 24, RINGE = 30, DAUER = 0.6; // Vorrat, Funken je Gerät, Lichtringe gleichzeitig, so lange steht ein Ring

export function funkenBauen() {
  const g = new THREE.Group(), feld = (n) => new Float32Array(n), ort = feld(FUNKEN * 3), ton = feld(FUNKEN * 3), flug = feld(FUNKEN * 3), hell = feld(FUNKEN * 3), rest = feld(FUNKEN), lang = feld(FUNKEN).fill(1);
  const licht = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }, farbe = new THREE.Color(), matrix = new THREE.Matrix4();
  const wolke = new THREE.BufferGeometry();
  wolke.setAttribute('position', new THREE.BufferAttribute(ort, 3));
  wolke.setAttribute('color', new THREE.BufferAttribute(hell, 3)); // schwarz ist unsichtbar
  const punkte = new THREE.Points(wolke, new THREE.PointsMaterial({ ...licht, size: 0.2, vertexColors: true, map: canvasTex(64, 64, (c) => { const v = c.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, '#fff'); v.addColorStop(0.25, 'rgba(255,255,255,.75)'); v.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = v; c.fillRect(0, 0, 64, 64); }) }));
  const vorhang = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 36, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ ...licht, side: THREE.DoubleSide, forceSinglePass: true, map: canvasTex(4, 128, (c, b, h) => {
    const v = c.createLinearGradient(0, 0, 0, h); for (const [p, a] of [[0, 0], [0.04, 1], [0.1, 0.75], [0.3, 0.28], [1, 0.03]]) v.addColorStop(p, `rgba(255,255,255,${a})`); c.fillStyle = v; c.fillRect(0, 0, b, h);
  }) }), RINGE);
  const ringe = Array.from({ length: RINGE }, () => ({ t: DAUER }));
  let naechster = 0, ring = 0;
  for (let i = 0; i < RINGE; i++) vorhang.setColorAt(i, farbe.set(0)); // legt die Farben an
  punkte.frustumCulled = vorhang.frustumCulled = g.visible = false;
  g.add(vorhang, punkte);

  function ringStellen(i) {
    const r = ringe[i], u = Math.min(1, r.t / DAUER), auf = 1 - (1 - Math.min(1, u * 1.8)) ** 3, weg = u < 0.5 ? 1 : 1 - (u - 0.5) * 2;
    if (u >= 1) matrix.makeScale(0, 0, 0); else matrix.makeScale(0.86 + u * 0.22, 0.05 + auf * r.hoehe, 0.86 + u * 0.22).setPosition(r.x, 0.02, r.z);
    vorhang.setMatrixAt(i, matrix);
    vorhang.setColorAt(i, farbe.set(r.farbe ?? 0).multiplyScalar(weg * 0.9));
  }
  function leeren() {
    rest.fill(0); hell.fill(0);
    for (const r of ringe) r.t = DAUER;
    g.visible = false;
  }
  return {
    g, leeren,
    // hoehe: so hoch ist das Gerät. mitRing = false: nur Funken, für kleine Neuerungen
    zuenden(x, z, hoehe, glanz, mitRing = true) {
      g.visible = true;
      if (mitRing) { Object.assign(ringe[ring], { t: 0, x, z, hoehe, farbe: glanz }); ring = (ring + 1) % RINGE; }
      for (let k = 0; k < JE; k++) {
        const i = naechster, w = Math.random() * Math.PI * 2, oben = k % 3 > 0, r = oben ? 0.25 + Math.random() * 0.3 : 0.75, v = 0.7 + Math.random() * 1.6;
        naechster = (naechster + 1) % FUNKEN;
        ort.set([x + Math.cos(w) * r, oben ? hoehe * (0.75 + Math.random() * 0.25) : 0.1 + Math.random() * 0.3, z + Math.sin(w) * r], i * 3);
        flug.set([Math.cos(w) * v * 0.7, oben ? 1 + Math.random() * 2 : 2 + Math.random() * 2.4, Math.sin(w) * v * 0.7], i * 3);
        farbe.set(k % 4 ? glanz : 0xffffff).toArray(ton, i * 3);
        rest[i] = lang[i] = 0.45 + Math.random() * 0.5;
      }
    },
    schritt(dt) {
      if (!g.visible) return;
      let lebt = false;
      ringe.forEach((r, i) => { if (r.t < DAUER) { r.t += dt; lebt = true; } ringStellen(i); });
      for (let i = 0; i < FUNKEN; i++) {
        if (rest[i] <= 0) { hell[i * 3] = hell[i * 3 + 1] = hell[i * 3 + 2] = 0; continue; }
        lebt = true;
        rest[i] -= dt;
        flug[i * 3 + 1] -= 5.2 * dt;
        const k = Math.max(0, rest[i] / lang[i]);
        for (let a = 0; a < 3; a++) { ort[i * 3 + a] += flug[i * 3 + a] * dt; hell[i * 3 + a] = ton[i * 3 + a] * k; }
        ort[i * 3 + 1] = Math.max(0.03, ort[i * 3 + 1]);
      }
      wolke.attributes.position.needsUpdate = wolke.attributes.color.needsUpdate = vorhang.instanceMatrix.needsUpdate = vorhang.instanceColor.needsUpdate = true;
      if (!lebt) g.visible = false;
    },
  };
}
