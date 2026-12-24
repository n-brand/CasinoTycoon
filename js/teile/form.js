// Werkzeug für runde Formen: Hüllen aus Querschnitten wie bei einem Schnittmuster, dazu kleine Grundteile. Daraus bauen kopf.js und figur.js die Menschen.
import * as THREE from 'three';

export const mische = (a, b, t) => a + (b - a) * t;
export const stufe = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // weicher Übergang von 0 auf 1

export const hex = (farbe) => `#${new THREE.Color(farbe).getHexString()}`;
// Hellerer (f > 1) oder dunklerer Ton derselben Farbe, etwa für Kragen und Säume
export function ton(farbe, f) {
  const c = new THREE.Color(farbe), plus = Math.max(0, f - 1) * 0.012;
  for (const k of ['r', 'g', 'b']) c[k] = Math.min(1, c[k] * f + plus);
  return c;
}

// Fläche aus Zeilen gleich vieler Punkte [x, y, z]. naht: erste und letzte Spalte liegen aufeinander und bekommen dieselbe Schattierung.
export function flaeche(zeilen, naht = false) {
  const n = zeilen[0].length, geo = new THREE.BufferGeometry(), idx = [];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(zeilen.flat(2), 3));
  for (let r = 0; r < zeilen.length - 1; r++) for (let i = 0; i < n - 1; i++) { const a = r * n + i, c = a + n; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  geo.setIndex(idx);
  geo.computeVertexNormals();
  if (naht) {
    const nor = geo.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let r = 0; r < zeilen.length; r++) {
      a.fromBufferAttribute(nor, r * n).add(b.fromBufferAttribute(nor, r * n + n - 1)).normalize();
      for (const i of [r * n, r * n + n - 1]) nor.setXYZ(i, a.x, a.y, a.z);
    }
  }
  return geo;
}
// Hülle aus Querschnitten von unten nach oben: [Höhe, halbe Breite, halbe Tiefe, Mitte nach hinten]. Die Naht liegt hinten, vorne ist -z.
export const rund = (n) => Array.from({ length: n + 1 }, (_, i) => (i / n - 0.5) * 2 * Math.PI);
export const huelle = (ringe, n = 12) => flaeche(ringe.map(([y, b, t, m = 0]) => rund(n).map((w) => [Math.sin(w) * b, y, m - Math.cos(w) * t])), true);
// Querschnitt in beliebiger Höhe, zwischen den Ringen gemittelt
export function schnitt(ringe, y) {
  let i = 0;
  while (i < ringe.length - 2 && ringe[i + 1][0] < y) i++;
  const a = ringe[i], b = ringe[i + 1], f = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0] || 1)));
  return [1, 2, 3].map((k) => mische(a[k] ?? 0, b[k] ?? 0, f));
}
// Alle Ringe um d breiter, etwa für Stoff über dem Körper. mal: Statur
export const weiter = (ringe, d, mal = 1) => ringe.map(([y, b, t, m]) => [y, b && (b + d) * mal, t && (t + d) * mal, m]);
// Ausschnitt zwischen zwei Höhen, unten und oben sauber geschlossen
export function abschnitt(ringe, von, bis, d = 0) {
  const r = (y) => { const [b, t, m] = schnitt(ringe, y); return [y, b + d, t + d, m]; }, a = r(von), b = r(bis);
  return [[von, a[1] * 0.9, a[2] * 0.9, a[3]], a, ...ringe.map(([y]) => y).filter((y) => y > von + 0.004 && y < bis - 0.004).map(r), b, [bis, b[1] * 0.9, b[2] * 0.9, b[3]]];
}
// Senkrechter Streifen auf einer Hülle beim Winkel w (0 = vorne)
export function streifen(ringe, w, von, bis, halb, d = 0) {
  const hoehen = [von, ...ringe.map(([y]) => y).filter((y) => y > von + 0.01 && y < bis - 0.01), bis];
  return flaeche(hoehen.map((y) => { const [b, t, m] = schnitt(ringe, y), r = halb / Math.max(b, t); return [w - r, w + r].map((q) => [Math.sin(q) * (b + d), y, m - Math.cos(q) * (t + d)]); }));
}

// ---- Teile an ein Elternteil hängen ----
export function teil(par, geo, farbe, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.75 }));
  m.position.set(x, y, z);
  par.add(m);
  return m;
}
export const kugel = (par, farbe, r, x, y, z, [sx, sy, sz] = [1, 1, 1], n = 10) => { const m = teil(par, new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), farbe, x, y, z); m.scale.set(sx, sy, sz); return m; };
export const kasten = (par, farbe, b, h, t, x, y, z, rz = 0) => { const m = teil(par, new THREE.BoxGeometry(b, h, t), farbe, x, y, z); m.rotation.z = rz; return m; };
export function rohr(par, farbe, r, laenge, x, y, z, laengs = 'x') {
  const m = teil(par, new THREE.CylinderGeometry(r, r, laenge, 8), farbe, x, y, z);
  if (laengs === 'x') m.rotation.z = Math.PI / 2;
  if (laengs === 'z') m.rotation.x = Math.PI / 2;
  return m;
}
export const diamant = (par, r, x, y, z) => { const m = teil(par, new THREE.OctahedronGeometry(r), 0x7fd6ff, x, y, z); m.scale.y = 1.2; return m; };
export const gelenk = (par, name, x, y, z = 0) => { const j = new THREE.Group(); j.name = name; j.position.set(x, y, z); par.add(j); return j; };
