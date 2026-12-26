// Bausatz für Geräte: Formen mit gerundeten Kanten, Stoffe mit Spiegelung, Lichter, die von selbst laufen. Formen nach Batverse (js/fahrzeuge/modellbau.js, js/gotham/geraete-bau.js).
// Ein Gerät wird aus vielen Teilen gesammelt und hat am Ende nur ein Netz für alle Flächen, eines für alle Lichter und eines je Bild. Das hält die Zeichenaufrufe klein.
// Koordinaten: x rechts, y hoch, vorne ist -z, Boden bei y 0.
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/BufferGeometryUtils.js';

// ---- Stoffe ----
// Fläche: { farbe, metall, rau }. lack: true = bekommt die Farbe des einzelnen Geräts (einfaerben). Bild: { bild: Material }. Licht: licht(farbe, art, wert).
export const STOFF = {
  chrom: { farbe: 0xeef0f2, metall: 1, rau: 0.1 }, gold: { farbe: 0xe9b64a, metall: 1, rau: 0.2 }, eisen: { farbe: 0x6d675e, metall: 0.7, rau: 0.6 },
  schwarz: { farbe: 0x0f1012, metall: 0.25, rau: 0.42 }, gitter: { farbe: 0x1b1d20, metall: 0.4, rau: 0.7 }, rot: { farbe: 0xd01020, metall: 0.1, rau: 0.2 },
  samt: { farbe: 0x8a0d22, metall: 0, rau: 0.85 }, papier: { farbe: 0xf4f1e6, metall: 0, rau: 0.9 }, kristall: { farbe: 0x7cc8ff, metall: 0.25, rau: 0.05 },
  lack: { farbe: 0xffffff, metall: 0.35, rau: 0.28, lack: true },
};
// art: fest, lauf (wert 0 bis 2: jedes dritte leuchtet, es wandert), balken (wert 0 bis 1: eine helle Strecke läuft durch), bunt (wert 0 bis 1: wechselt langsam die Farbe), flackern
const ARTEN = ['fest', 'lauf', 'balken', 'bunt', 'flackern'];
export const licht = (farbe, art = 'fest', wert = 0) => ({ licht: farbe, art: ARTEN.indexOf(art), wert });
export const LACKLICHT = { ...licht(0xffffff), lack: true }; // leuchtet in der aufgehellten Lackfarbe

// Gemalte Umgebung, in der sich Metall und Lack spiegeln: dunkler Raum mit Leuchtfeldern an der Decke, Lampen und bunten Lichtern auf Augenhöhe
function umgebungMalen() {
  const c = document.createElement('canvas'), W = 512, H = 256, r = zufall(41);
  c.width = W; c.height = H;
  const g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, H);
  for (const [p, f] of [[0, '#6f7074'], [0.4, '#a6a29a'], [0.485, '#8b857c'], [0.5, '#34322f'], [0.6, '#4a4641'], [1, '#26241f']]) v.addColorStop(p, f);
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.filter = 'blur(3px)';
  for (const [x, y, w, h, a] of [[40, 34, 96, 40, 1], [190, 28, 60, 34, 0.9], [300, 38, 110, 36, 1], [446, 26, 54, 44, 0.85]]) { g.fillStyle = `rgba(255,250,240,${a})`; g.fillRect(x, y, w, h); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,${205 + r() * 35},${140 + r() * 50},${0.6 + r() * 0.4})`; g.beginPath(); g.arc(r() * W, 88 + r() * 22, 2 + r() * 2.5, 0, 7); g.fill(); }
  for (let i = 0; i < 18; i++) { g.fillStyle = ['rgba(255,120,110,.4)', 'rgba(255,205,110,.6)', 'rgba(120,165,255,.4)', 'rgba(250,250,255,.7)'][i % 4]; g.fillRect(r() * W, 120 + r() * 10, 5 + r() * 12, 8 + r() * 14); }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const zufall = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647; // immer dieselbe Folge, damit jedes Modell gleich aussieht
export const UMGEBUNG = umgebungMalen();

// Alle Flächen teilen ein Material: Farbe, Metall und Rauheit stehen in den Eckpunkten.
const FLAECHE = new THREE.MeshStandardMaterial({ vertexColors: true, envMap: UMGEBUNG, envMapIntensity: 1.1 });
FLAECHE.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 glanz;\nvarying vec2 vGlanz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlanz = glanz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGlanz;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vGlanz.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vGlanz.x;');
};
// Und alle Lichter eines, das sie auf der Grafikkarte laufen lässt. So kostet das Blinken keine Rechenzeit.
export const ZEIT = { value: 0 };
const LICHT = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
LICHT.onBeforeCompile = (s) => {
  s.uniforms.zeit = ZEIT;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 takt;\nuniform float zeit;')
    .replace('#include <color_vertex>', `#include <color_vertex>
if (takt.x > 3.5) vColor *= sin(zeit * 9.0) + sin(zeit * 23.7) > 1.25 ? 0.12 : 1.0;
else if (takt.x > 2.5) vColor = mix(vec3(1.0), clamp(abs(fract(takt.y + zeit * 0.12 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0), 0.8);
else if (takt.x > 1.5) vColor *= fract(takt.y - zeit * 0.55) < 0.45 ? 1.2 : 0.1;
else if (takt.x > 0.5) vColor *= mod(takt.y + floor(zeit * 3.8), 3.0) < 0.5 ? 1.15 : 0.32;`);
};
export const leuchtzeit = (sekunden) => { ZEIT.value = sekunden % 3600; };

// Weicher Lichtstrahl als Fläche, die nach vorne (+z) zeigt: unten schmal und hell, oben breit und verblasst. Gleiche Farben teilen sich den Stoff.
const strahlen = new Map();
let strahlbild;
export function strahlBauen(farbe, lang, breit) {
  if (!strahlen.has(farbe)) {
    strahlbild ??= (() => {
      const c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = 64; c.height = 128;
      for (let i = 0; i < 64; i++) { const quer = Math.exp(-((((i + 0.5) / 64 - 0.5) * 4.2) ** 2)), v = g.createLinearGradient(0, 0, 0, 128); for (const [q, a] of [[0, 0], [0.4, 0.16], [0.8, 0.5], [1, 1]]) v.addColorStop(q, `rgba(255,255,255,${a * quer})`); g.fillStyle = v; g.fillRect(i, 0, 1, 128); }
      return new THREE.CanvasTexture(c);
    })();
    strahlen.set(farbe, new THREE.MeshBasicMaterial({ color: farbe, map: strahlbild, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, toneMapped: false }));
  }
  const geo = new THREE.PlaneGeometry(1, lang, 2, 16).translate(0, lang / 2, 0), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * breit * (0.19 + 0.81 * p.getY(i) / lang));
  return new THREE.Mesh(geo, strahlen.get(farbe));
}

// Bildlage für Formen ohne eigene: von der Seite gesehen, vorne und seitlich gleich gross
function flachlage({ attributes: { position: p } }) {
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) + p.getZ(i); uv[i * 2 + 1] = p.getY(i); }
  return new THREE.BufferAttribute(uv, 2);
}

// Dreiecke ohne Fläche weglassen, sie entstehen an den Spitzen von Kegeln und Drehkörpern
function ohneLeere(g) {
  const P = g.attributes.position.array, gut = [];
  for (let i = 0; i < P.length; i += 9) {
    const ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2], vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 1e-10) gut.push(i / 9);
  }
  if (gut.length * 9 < P.length) for (const [name, { array, itemSize }] of Object.entries(g.attributes)) {
    const n = itemSize * 3, neu = new Float32Array(gut.length * n);
    gut.forEach((alt, i) => neu.set(array.subarray(alt * n, (alt + 1) * n), i * n));
    g.setAttribute(name, new THREE.BufferAttribute(neu, itemSize));
  }
  return g;
}

// ---- Sammeln und zusammenfassen ----
const matrix = new THREE.Matrix4(), drehung = new THREE.Quaternion(), winkel = new THREE.Euler(), ort = new THREE.Vector3(), EINS = new THREE.Vector3(1, 1, 1), farbe = new THREE.Color();
export function sammler() {
  const teile = [];
  return {
    teile,
    put(stoff, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      const g = ohneLeere(geo.index ? geo.toNonIndexed() : geo.clone());
      if (!g.attributes.normal) g.computeVertexNormals();
      g.clearGroups();
      g.applyMatrix4(matrix.compose(ort.set(x, y, z), drehung.setFromEuler(winkel.set(rx, ry, rz)), EINS));
      teile.push({ stoff, geo: g });
      return g;
    },
    // Die Teile einer gedrehten oder verschobenen Untergruppe übernehmen
    dazu(quelle, gruppe) {
      gruppe.updateMatrix();
      for (const t of quelle.teile) teile.push({ stoff: t.stoff, geo: t.geo.applyMatrix4(gruppe.matrix) });
    },
    fertig(par) {
      const flaechen = [], lichter = [], bilder = new Map(), lack = { flaeche: [], licht: [] }, ecken = { flaeche: 0, licht: 0 };
      const merken = (art, stoff, n) => { if (stoff.lack) lack[art].push([ecken[art], n]); ecken[art] += n; };
      for (const { stoff, geo } of teile) {
        const n = geo.attributes.position.count, neu = new THREE.BufferGeometry(), fuellen = (name, werte) => { const l = werte.length, a = new Float32Array(n * l); for (let k = 0; k < l; k++) for (let i = k; i < a.length; i += l) a[i] = werte[k]; neu.setAttribute(name, new THREE.BufferAttribute(a, l)); };
        neu.setAttribute('position', geo.attributes.position);
        if (stoff.bild) {
          neu.setAttribute('normal', geo.attributes.normal);
          neu.setAttribute('uv', geo.attributes.uv ?? flachlage(geo));
          if (!bilder.has(stoff.bild)) bilder.set(stoff.bild, []);
          bilder.get(stoff.bild).push(neu);
        } else if (stoff.licht !== undefined) {
          fuellen('color', farbe.set(stoff.licht).toArray());
          fuellen('takt', [stoff.art, stoff.wert]);
          merken('licht', stoff, n);
          lichter.push(neu);
        } else {
          neu.setAttribute('normal', geo.attributes.normal);
          fuellen('color', farbe.set(stoff.farbe).toArray());
          fuellen('glanz', [stoff.metall, stoff.rau]);
          merken('flaeche', stoff, n);
          flaechen.push(neu);
        }
      }
      const netz = (liste, material, name) => { const o = new THREE.Mesh(mergeGeometries(liste), material); o.name = name; par.add(o); return o; };
      if (flaechen.length) netz(flaechen, FLAECHE, 'flaeche').geometry.userData.lack = lack.flaeche;
      if (lichter.length) netz(lichter, LICHT, 'licht').geometry.userData.lack = lack.licht;
      for (const [m, liste] of bilder) netz(liste, m, 'bild');
      teile.length = 0;
      return par;
    },
  };
}

// Kopie eines Geräts in einer anderen Lackfarbe. Gleiche Farben werden nur einmal gerechnet, alles ausser der Farbe teilen sich die Kopien.
const WEISS = new THREE.Color(0xffffff);
export function einfaerben(gruppe, ton) {
  const g = gruppe.clone();
  g.traverse((o) => {
    if (!o.geometry?.userData.lack?.length) return;
    const alt = o.geometry, { lack } = alt.userData, farben = (alt.userData.farben ??= new Map());
    if (!farben.has(ton)) {
      const neu = new THREE.BufferGeometry(), c = alt.attributes.color.array.slice();
      for (const [name, a] of Object.entries(alt.attributes)) neu.setAttribute(name, a);
      farbe.set(ton);
      if (o.name === 'licht') farbe.lerp(WEISS, 0.4);
      for (const [ab, n] of lack) for (let i = ab; i < ab + n; i++) farbe.toArray(c, i * 3);
      neu.setAttribute('color', new THREE.BufferAttribute(c, 3));
      farben.set(ton, neu);
    }
    o.geometry = farben.get(ton);
  });
  return g;
}

// ---- Formen ----
export const vorne = (b, h) => new THREE.PlaneGeometry(b, h).rotateY(Math.PI); // Fläche mit Bild, zeigt nach vorne
// Quader mit rundum gerundeten Kanten (Radius r, n Stufen je Rundung)
export function rund(w, h, d, r = 0.01, n = r < 0.0085 ? 1 : 2) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const s = 2 * n + 1, halb = 0.5 / s, bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r, g = new THREE.BoxGeometry(1, 1, 1, s, s, s).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = x - Math.sign(x) * halb, ny = y - Math.sign(y) * halb, nz = z - Math.sign(z) * halb, l = Math.hypot(nx, ny, nz) || 1;
    P.setXYZ(i, bx * Math.sign(x) + nx / l * r, by * Math.sign(y) + ny / l * r, bz * Math.sign(z) + nz / l * r);
    N.setXYZ(i, nx / l, ny / l, nz / l);
  }
  g.clearGroups();
  return g;
}
// Körper aus ebenen Flächen, jede eine Liste von Ecken. Die Aussenseite ergibt sich aus der Lage zur Mitte.
export function vielflach(flaechen, mitte = [0, 0, 0]) {
  const pos = [];
  for (const f of flaechen) {
    const [a, b, c] = f, u = b.map((w, i) => w - a[i]), v = c.map((w, i) => w - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], aussen = n.reduce((s, w, i) => s + w * (a[i] - mitte[i]), 0) >= 0;
    for (let i = 1; i < f.length - 1; i++) pos.push(...a, ...(aussen ? [...f[i], ...f[i + 1]] : [...f[i + 1], ...f[i]]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// Quader mit gefasten Kanten, sparsamer als rund
export function quader(w, h, d, fase = 0.012) {
  const halb = [w / 2, h / 2, d / 2], b = Math.min(fase, w * 0.45, h * 0.45, d * 0.45), f = [];
  const p = (achse, s, u, v) => { const i = (achse + 1) % 3, k = (achse + 2) % 3, q = [0, 0, 0]; q[achse] = s * halb[achse]; q[i] = u * (halb[i] - b); q[k] = v * (halb[k] - b); return q; };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    f.push([p(a, s, -1, -1), p(a, s, 1, -1), p(a, s, 1, 1), p(a, s, -1, 1)]);
    const i = (a + 1) % 3;
    for (const t of [-1, 1]) f.push([p(a, s, t, -1), p(a, s, t, 1), p(i, t, 1, s), p(i, t, -1, s)]);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) f.push([p(0, x, y, z), p(1, y, z, x), p(2, z, x, y)]);
  return vielflach(f);
}
const umriss = (punkte) => new THREE.Shape(punkte.map(([x, y]) => new THREE.Vector2(x, y)));
// Profil in (vorne, hoch), quer gezogen von x0 bis x1
export const prisma = (punkte, x0, x1, fase = 0.012) => new THREE.ExtrudeGeometry(umriss(punkte), { depth: x1 - x0 - 2 * fase, bevelEnabled: fase > 0, bevelThickness: fase, bevelSize: fase, bevelOffset: -fase, bevelSegments: 1 }).translate(0, 0, x0 + fase).rotateY(Math.PI / 2);
// Drehkörper aus [Radius, Lage entlang der Achse]. Achse z: Lage zählt nach vorne
export function drehteil(profil, achse = 'z', seg = 32) {
  const p = profil[0][1] > profil.at(-1)[1] ? [...profil].reverse() : profil, o = new THREE.LatheGeometry(p.map(([r, a]) => new THREE.Vector2(r, a)), seg);
  return achse === 'x' ? o.rotateZ(-Math.PI / 2) : achse === 'z' ? o.rotateX(-Math.PI / 2) : o;
}
export const kurve = (punkte, zu = false) => new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(...p)), zu, 'centripetal');
export const rohr = (punkte, r, n = 24, seg = 8, zu = false) => new THREE.TubeGeometry(kurve(punkte, zu), n, r, seg, zu);
// Rechteckiger Rahmen mit gerundeten Ecken, Mitte bei 0
export function rahmen(w, h, iw, ih, d, r = 0.02, fase = 0.004) {
  const ecken = (s, b, k, q) => { const x = b / 2, y = k / 2; s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q); s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y); s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y); return s; };
  const s = ecken(new THREE.Shape(), w, h, r), rand = (w - iw) / 2;
  s.holes.push(ecken(new THREE.Path(), iw, ih, rand < r * 0.5 ? r - rand : Math.min(r, iw / 4, ih / 4) * 0.7));
  return new THREE.ExtrudeGeometry(s, { depth: d - 2 * fase, bevelEnabled: fase > 0.0012, bevelThickness: fase, bevelSize: fase, bevelOffset: -fase, bevelSegments: fase > 0.0025 ? 2 : 1, curveSegments: 4 }).translate(0, 0, -d / 2 + fase);
}
// Derselbe Rahmen mit scharfen Ecken, für viele Geräte
export function eckrahmen(w, h, iw, ih, d) {
  const s = umriss([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]);
  s.holes.push(umriss([[-iw / 2, -ih / 2], [-iw / 2, ih / 2], [iw / 2, ih / 2], [iw / 2, -ih / 2]]));
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
}
// Linie aus Punkten [vorne, hoch] um d zur Seite versetzen, + ist aussen
export const versatz = (P, d) => P.map(([f, y], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [f + (b[1] - a[1]) / l * d, y - (b[0] - a[0]) / l * d]; });
// Rundungen glatt schattieren: Flächen, die weniger als "grad" gegeneinander geneigt sind, bekommen gemeinsame Normalen. Kanten bleiben scharf.
// Ecken gelten als dieselbe, wenn sie auf 0.05 mm zusammenfallen, das reicht für Geräte bis 3 m um den Nullpunkt.
export function glatt(geo, grad = 34) {
  const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position.array, n = P.length / 3, grenze = Math.cos(grad * Math.PI / 180), ecken = new Map(), namen = new Array(n), F = new Float32Array(n), L = new Float32Array(n), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) {
    const a = i * 3, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2];
    F[i] = uy * vz - uz * vy; F[i + 1] = uz * vx - ux * vz; F[i + 2] = ux * vy - uy * vx;
    L[i] = 1 / (Math.hypot(F[i], F[i + 1], F[i + 2]) || 1);
    for (let j = i; j < i + 3; j++) { const k = ((Math.round(P[j * 3] * 2e4) + 65536) * 131072 + Math.round(P[j * 3 + 1] * 2e4) + 65536) * 131072 + Math.round(P[j * 3 + 2] * 2e4) + 65536; namen[j] = k; if (ecken.has(k)) ecken.get(k).push(i); else ecken.set(k, [i]); }
  }
  for (let j = 0; j < n; j++) {
    const i = j - j % 3;
    let x = 0, y = 0, z = 0;
    for (const f of ecken.get(namen[j])) if ((F[f] * F[i] + F[f + 1] * F[i + 1] + F[f + 2] * F[i + 2]) * L[f] * L[i] >= grenze) { x += F[f]; y += F[f + 1]; z += F[f + 2]; }
    const l = Math.hypot(x, y, z) || 1;
    N[j * 3] = x / l; N[j * 3 + 1] = y / l; N[j * 3 + 2] = z / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return g;
}
