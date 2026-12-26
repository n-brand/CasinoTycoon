// Die Renntiere mit ihren Reitern: ein Körperbau, sechs Arten vom Esel bis zum Einhorn aus Diamant (GENERATIONEN.rennen in js/balance.js). Jedes Tier ist am Ende ein einziges Netz mit Gelenken wie die Menschen in figur.js.
// Hufe bei y 0, Blick nach -z, ein Rennpferd misst bis zum Rücken 1.4 m. Wann sie wo laufen, rechnet js/rennen.js.
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/BufferGeometryUtils.js';
import { RENNEN } from '../balance.js';
import { huelle as rundherum, flaeche, streifen, schnitt, gelenk } from './form.js';
import { einGelenkJeEcke } from './figur.js';
import { UMGEBUNG, zufall } from './bausatz.js';

// fell: [Fell, Mähne] je Tier. ohren und hals: Länge, rund: Bauch, maehne: wie dicht, 'buerste' steht hoch. stoff: matt, neon, gold oder diamant
const PFERDE = [[0x7a4626, 0x17100c], [0x2a1c16, 0x120c08], [0xb98a56, 0xeee2c8], [0xd9d2c6, 0xf4efe4], [0x4a2a1a, 0x120c08], [0x9a5a2c, 0x20140c]];
export const ARTEN = [
  { name: 'Esel', gross: 0.9, ohren: 2.1, hals: 0.94, rund: 1.04, maehne: 'buerste', quaste: true, fell: [0x8c8478, 0x6e665c, 0xa39a8a, 0x7b7064, 0x94897a, 0x5f584f].map((f) => [f, 0x241c16]) },
  { name: 'Pony', gross: 0.9, ohren: 0.9, hals: 0.92, rund: 1.13, maehne: 1.25, fell: PFERDE },
  { name: 'Rennpferd', gross: 1, ohren: 1, hals: 1, rund: 1, maehne: 1, fell: PFERDE },
  { name: 'Neonpferd', gross: 1, ohren: 1, hals: 1, rund: 1, maehne: 1, stoff: 'neon' },
  { name: 'Goldpferd', gross: 1.02, ohren: 1, hals: 1, rund: 1, maehne: 1.1, stoff: 'gold' },
  { name: 'Einhorn', gross: 1.04, ohren: 1, hals: 1.02, rund: 1, maehne: 1.15, stoff: 'diamant', horn: true },
];
// Farbe und [Metall, Rauheit, Leuchten] je Teil und Stoff. null = Farbe des Trikots
const STOFFE = {
  neon: { fell: [0x15122a, [0.5, 0.3, 0]], bein: [0x15122a, [0.5, 0.3, 0]], maul: [0x15122a, [0.5, 0.3, 0]], haar: [null, [0, 1, 1.3]], huf: [null, [0, 1, 1.5]], linie: [null, [0, 1, 1.7]] },
  gold: { fell: [0xf2b83c, [0.75, 0.24, 0]], bein: [0xffeeb8, [0.5, 0.25, 0]], maul: [0xd89a28, [0.75, 0.3, 0]], haar: [0xfff6dc, [0.3, 0.4, 0]], huf: [0x8a1226, [0.3, 0.3, 0]] },
  diamant: { haar: [0xd8f2ff, [0, 1, 1]], huf: [0xffffff, [0, 1, 1]], horn: [0xffffff, [0, 1, 1.2]] },
};
const HAUT = 0xe0b48c, LEDER = 0x14161c;
const HOCH = { v: 0.95, h: 1.02 }, WEIT = { v: -0.38, h: 0.42 }, LANG = { v: [0.43, 0.38, 0.145], h: [0.46, 0.4, 0.145] }; // Beine: Höhe und Lage des Ansatzes, Länge bis Knie, Fessel und Huf
const ZIFFERN = ['001000110000100001000010000100011100', '01110100010000100010001000100011111', '11111000100010000010000011000101110', '00010001100101010010111110001000010', '11111100001111000001000011000101110', '00110010001000011110100011000101110'].map((z, i) => (i ? z : '00100011000010000100001000010001110')); // fünf mal sieben Felder

function bauen(art, nr) {
  const A = ARTEN[art], { stoff } = A, trikot = RENNEN.farben[nr], [fell, maehne] = A.fell?.[nr] ?? [0xffffff, 0xffffff], B = A.rund, L = 0.74 * A.hals, grob = stoff === 'diamant', wuerfel = zufall(art * 97 + nr * 13 + 3);
  const g = new THREE.Group(), leib = gelenk(g, 'leib', 0, 0), dunkler = (c, f) => new THREE.Color(c).multiplyScalar(f);
  const huelle = (ringe, n) => rundherum(ringe, grob ? Math.max(5, Math.ceil(n * 0.45)) : n), liegend = (geo) => geo.rotateX(-Math.PI / 2); // liegend: die Ringe zählen nach vorne statt nach oben
  function teil(name, par, geo, farbe, ort = [0, 0, 0], dreh = [0, 0, 0]) {
    const m = new THREE.Mesh(geo), [f, glanz] = STOFFE[stoff]?.[name] ?? [farbe, [0, 0.75, 0]];
    m.userData = { name, glanz, farbe: new THREE.Color(f ?? trikot) };
    m.position.set(...ort); m.rotation.set(...dreh);
    par.add(m);
    return m;
  }
  // Glied von a nach b, vorne und hinten verschieden dick
  function glied(par, farbe, a, b, r1, r2, n = 8) {
    const von = new THREE.Vector3(...a), nach = new THREE.Vector3(...b), l = von.distanceTo(nach), m = teil('reiter', par, rundherum([[-r1 * 0.6, 0.001, 0.001], [-r1 * 0.1, r1, r1], [l, r2, r2], [l + r2 * 0.6, 0.001, 0.001]], n), farbe, a);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nach.sub(von).normalize());
  }
  const kugel = (par, farbe, r, ort, s = [1, 1, 1], n = 10, name = 'reiter') => teil(name, par, new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)).scale(...s), farbe, ort);
  const kasten = (par, farbe, b, h, t, ort, rx = 0) => teil('reiter', par, new THREE.BoxGeometry(b, h, t), farbe, ort, [rx, 0, 0]);
  // Ein Stück Körper aus Ringen. Bei Neon kommen Leuchtlinien längs (Winkel, 0 = unten oder vorne) und quer (Lage) dazu.
  function koerper(name, par, ringe, n, farbe, { liegt = false, laengs = [], quer = [] } = {}) {
    const lage = (geo) => (liegt ? liegend(geo) : geo);
    teil(name, par, lage(huelle(ringe, n)), farbe);
    if (stoff !== 'neon') return;
    const von = ringe[1][0], bis = ringe.at(-2)[0];
    for (const w of laengs) teil('linie', par, lage(streifen(ringe, w, von, bis, 0.013, 0.006)), trikot);
    for (const y of quer) { const d = 0.007, ring = (h) => { const [b, t, m] = schnitt(ringe, h); return [h, b + d, t + d, m]; }; teil('linie', par, lage(rundherum([ring(y - 0.009), ring(y + 0.009)], n)), trikot); }
  }

  // Rumpf, Hals und Kopf
  koerper('fell', leib, [[-0.68, 0.01, 0.03, 1.12], [-0.65, 0.09, 0.13, 1.13], [-0.56, 0.185, 0.235, 1.13], [-0.42, 0.235, 0.29, 1.13], [-0.28, 0.232, 0.285, 1.125], [-0.1, 0.215 * B, 0.25 * B, 1.12], [0.08, 0.235 * B, 0.27 * B, 1.095], [0.26, 0.232 * B, 0.295 * B, 1.095], [0.42, 0.2, 0.285, 1.12], [0.54, 0.145, 0.215, 1.15], [0.61, 0.07, 0.11, 1.17], [0.63, 0.01, 0.02, 1.17]], 16, fell, { liegt: true, laengs: [-0.8, 0.8, -1.7, 1.7, -2.5, 2.5], quer: [-0.5, -0.2, 0.1, 0.38] });
  const hals = gelenk(leib, 'hals', 0, 1.24, -0.4);
  koerper('fell', hals, [[-0.16, 0.08, 0.2, 0.02], [-0.04, 0.135, 0.245, 0.01], [0.14, 0.108, 0.205, 0], [0.32, 0.085, 0.162, 0], [0.5, 0.07, 0.132, 0.004], [L - 0.06, 0.06, 0.112, 0.01], [L + 0.03, 0.045, 0.08, 0.02], [L + 0.06, 0.01, 0.02, 0.02]], 14, fell, { laengs: [-0.9, 0.9, -2, 2], quer: [0.1, 0.42] });
  const kopf = gelenk(hals, 'kopf', 0, L - 0.02, 0); // oben am Kopf ist +z, die Nase zeigt nach +y
  koerper('fell', kopf, [[-0.08, 0.01, 0.02, 0.01], [-0.06, 0.05, 0.07, 0.01], [0.02, 0.082, 0.118, 0.012], [0.12, 0.084, 0.13, 0.02], [0.22, 0.068, 0.104, 0.012], [0.33, 0.05, 0.074, 0.004], [0.43, 0.05, 0.066, 0.004], [0.485, 0.043, 0.054, 0.006], [0.515, 0.02, 0.026, 0.01], [0.52, 0.001, 0.001, 0.01]], 14, fell, { laengs: [-1.1, 1.1, Math.PI], quer: [0.14] });
  teil('maul', kopf, huelle([[0.4, 0.052, 0.068, 0.004], [0.49, 0.045, 0.056, 0.006], [0.522, 0.02, 0.026, 0.01], [0.526, 0.001, 0.001, 0.01]], 12), art ? dunkler(fell, grob ? 0.8 : 0.45) : 0xe6ddd0);
  for (const s of [-1, 1]) {
    kugel(kopf, 0x0c0806, 0.022, [s * 0.074, 0.11, 0.062], [0.6, 1, 1], 6); kugel(kopf, 0x0c0806, 0.011, [s * 0.038, 0.485, 0.026], [1, 1, 1], 5);
    teil('fell', kopf, new THREE.ConeGeometry(0.038, 0.16 * A.ohren, 7).translate(0, 0.07 * A.ohren, 0).scale(1, 1, 0.6), fell, [s * 0.045, -0.035, 0.09], [2.25, 0, s * 0.22]).rotation.order = 'ZYX';
  }
  if (nr % 2 === 0 && !stoff && art) teil('blesse', kopf, new THREE.BoxGeometry(0.034, 0.3, 0.01), 0xf6f1e6, [0, 0.21, 0.112], [-0.24, 0, 0]);
  for (const y of [0.02, 0.3]) teil('zaum', kopf, new THREE.TorusGeometry(y ? 0.066 : 0.105, 0.0085, 4, 12).rotateX(Math.PI / 2).scale(0.86, 1, 1.2), trikot, [0, y, 0.01]);
  if (A.horn) teil('horn', kopf, new THREE.ConeGeometry(0.032, 0.42, 6).translate(0, 0.21, 0), 0xffffff, [0, 0.05, 0.12], [1.1, 0, 0]);

  // Mähne, Schopf und Schweif
  const haar = stoff === 'diamant' ? new THREE.Color(trikot).lerp(new THREE.Color(0xffffff), 0.5) : maehne;
  if (A.maehne === 'buerste') teil('haar', hals, flaeche(Array.from({ length: 10 }, (_, i) => { const y = -0.02 + i * L * 0.112, z = 0.235 - i * 0.0145; return [[-0.012, y, z - 0.03], [-0.012, y + 0.02, z + 0.055], [0.012, y + 0.02, z + 0.055], [0.012, y, z - 0.03]]; })), haar);
  else for (const s of [-1, 1]) for (const innen of [0, 1]) { // links und rechts vom Kamm ein welliger Streifen, der nach hinten weht. Zweimal, damit man ihn von beiden Seiten sieht
    const zeilen = Array.from({ length: 13 }, (_, i) => { const u = i / 12, y = -0.06 + u * (L + 0.03), z = 0.24 - u * 0.135, f = (0.115 + 0.022 * Math.sin(i * 2.1 + s)) * A.maehne; return [[0, y, z - 0.05], [s * 0.035, y - 0.02, z + 0.02], [s * 0.05, y - 0.06 - f * 0.3, z + 0.03 + f * 0.75], [s * 0.012, y - 0.1 - f * 0.5, z + 0.03 + f * 1.2]]; });
    teil('haar', hals, flaeche((s > 0) === !!innen ? zeilen : zeilen.map((x) => [...x].reverse())), haar);
  }
  teil('haar', kopf, new THREE.ConeGeometry(0.045, 0.19, 5).scale(0.8, 1, 0.5), haar, [0, 0.045, 0.135], [-0.1, 0, 0]);
  const schweif = gelenk(leib, 'schweif', 0, 1.3, 0.64), schweif2 = gelenk(schweif, 'schweif2', 0, -0.3, 0);
  if (A.quaste) { teil('fell', schweif, huelle([[-0.32, 0.016, 0.016], [0.02, 0.026, 0.026], [0.04, 0, 0]], 6), fell); teil('haar', schweif2, huelle([[-0.26, 0.001, 0.001], [-0.18, 0.04, 0.04], [-0.05, 0.036, 0.036], [0.02, 0.012, 0.012]], 7), haar); }
  else { teil('haar', schweif, huelle([[-0.33, 0.066, 0.075], [-0.16, 0.06, 0.066], [0, 0.036, 0.04], [0.05, 0.02, 0.02]], 8), haar); teil('haar', schweif2, huelle([[-0.42, 0.001, 0.001], [-0.32, 0.032, 0.045], [-0.15, 0.06, 0.075], [0.02, 0.064, 0.074]], 8), haar); }

  // Beine: vorne (v) und hinten (h), links (l) und rechts (r), je drei Gelenke
  const unten = !stoff && nr % 3 === 0 && art ? 0xf2ece0 : dunkler(fell, art ? 0.45 : 0.8);
  for (const paar of ['v', 'h']) for (const [seite, s] of [['l', -1], ['r', 1]]) {
    const name = paar + seite, hinten = paar === 'h', [a, b] = LANG[paar], oben = gelenk(leib, name, s * (hinten ? 0.13 : 0.125), HOCH[paar], WEIT[paar]), knie = gelenk(oben, `${name}k`, 0, -a), fuss = gelenk(knie, `${name}f`, 0, -b);
    koerper('fell', oben, hinten ? [[-0.47, 0.042, 0.052, 0], [-0.36, 0.052, 0.07, 0.005], [-0.2, 0.085, 0.135, -0.005], [-0.04, 0.112, 0.19, -0.015], [0.08, 0.105, 0.17, -0.01], [0.16, 0.05, 0.08], [0.17, 0, 0]] : [[-0.44, 0.044, 0.05], [-0.3, 0.05, 0.062], [-0.14, 0.072, 0.095], [0, 0.088, 0.135], [0.1, 0.07, 0.12], [0.16, 0.03, 0.05], [0.17, 0, 0]], 10, fell, { laengs: [s * 1.5], quer: [-0.38] });
    koerper('bein', knie, hinten ? [[-0.4, 0.036, 0.042], [-0.2, 0.032, 0.04], [-0.05, 0.043, 0.058, 0.004], [0.02, 0.043, 0.056], [0.04, 0, 0]] : [[-0.38, 0.036, 0.042], [-0.2, 0.031, 0.036], [-0.05, 0.044, 0.05], [0.02, 0.046, 0.052], [0.05, 0, 0]], 9, unten, { laengs: [0] });
    teil('bein', fuss, huelle([[-0.08, 0.044, 0.053, -0.006], [-0.07, 0.034, 0.038], [0, 0.038, 0.044], [0.03, 0, 0]], 9), unten);
    teil('huf', fuss, huelle([[-0.145, 0.001, 0.001, -0.018], [-0.145, 0.056, 0.071, -0.018], [-0.08, 0.048, 0.057, -0.007], [-0.078, 0.02, 0.02, -0.007]], 9), 0x1a1512);
  }

  // Satteldecke mit der Nummer, aus kleinen Feldern gelegt
  const W = 11, H = 11, ziffer = ZIFFERN[nr], weiss = new THREE.Color(0xffffff), farbe = new THREE.Color(trikot);
  for (const s of [-1, 1]) {
    const ort = [], norm = [], ton = [], punkt = (c, r) => { const w = 0.92 - (r / H) * 0.94; return [s * Math.cos(w) * 0.264 * B, 1.12 + Math.sin(w) * 0.302 * B, 0.2 + s * (0.21 - 0.42 * c / W)]; };
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const hell = r === 0 || c === 0 || r === H - 1 || c === W - 1 || ziffer[(r - 2) * 5 + c - 3] === '1' && c > 2 && c < 8 && r > 1 && r < 9, [p, q, u, v] = [punkt(c, r), punkt(c + 1, r), punkt(c + 1, r + 1), punkt(c, r + 1)], w = 0.92 - ((r + 0.5) / H) * 0.94;
      for (const e of [p, u, q, p, v, u]) { ort.push(...e); norm.push(s * Math.cos(w), Math.sin(w), 0); ton.push(...(hell ? weiss : farbe).toArray()); }
    }
    const geo = new THREE.BufferGeometry();
    for (const [name, werte] of [['position', ort], ['normal', norm], ['color', ton]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(werte, 3));
    teil('decke', leib, geo, 0xffffff);
  }

  // Reiter, tief über dem Hals
  const jockey = gelenk(leib, 'jockey', 0, 1.46, 0.02), torso = gelenk(jockey, 'torso', 0, 0.1, 0.06);
  teil('reiter', torso, rundherum([[-0.06, 0.06, 0.05], [0, 0.115, 0.095], [0.16, 0.12, 0.1], [0.32, 0.15, 0.1], [0.4, 0.13, 0.08], [0.45, 0.05, 0.05], [0.46, 0, 0]], 12), trikot);
  teil('reiter', torso, rundherum([[0.12, 0.122, 0.102], [0.13, 0.126, 0.106], [0.22, 0.137, 0.106], [0.23, 0.134, 0.103]], 12), 0xffffff);
  kugel(torso, HAUT, 0.085, [0, 0.55, -0.03]); kugel(torso, trikot, 0.106, [0, 0.58, 0.01], [1, 1, 1.05]); kasten(torso, trikot, 0.15, 0.016, 0.1, [0, 0.62, -0.11], 0.7); kasten(torso, 0x10131a, 0.13, 0.05, 0.03, [0, 0.555, -0.09]);
  for (const s of [-1, 1]) {
    glied(jockey, 0xffffff, [s * 0.15, 0.29, -0.27], [s * 0.19, 0.08, -0.28], 0.05, 0.038); glied(jockey, trikot, [s * 0.19, 0.08, -0.28], [s * 0.06, 0.03, -0.5], 0.037, 0.03); kugel(jockey, HAUT, 0.036, [s * 0.055, 0.03, -0.53], [1, 1, 1], 8);
    glied(jockey, 0xf4f1ea, [s * 0.09, 0.1, 0.12], [s * 0.225, -0.02, -0.2], 0.088, 0.06, 10); glied(jockey, LEDER, [s * 0.23, -0.05, -0.19], [s * 0.255, -0.3, 0.04], 0.056, 0.042, 9);
    kasten(jockey, LEDER, 0.065, 0.055, 0.2, [s * 0.257, -0.34, 0], 0.12);
  }
  return { g, facetten: grob ? wuerfel : null };
}

// ---- Ein Netz je Tier ----
// Farbe, Metall, Rauheit und Leuchten stehen in den Ecken. Glänzendes spiegelt die gemalte Umgebung, Fell nicht.
const leuchtet = (shader) => {
  einGelenkJeEcke(shader);
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 glanz;\nvarying vec3 vGlanz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlanz = glanz;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGlanz;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vGlanz.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vGlanz.x;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor * vGlanz.z;\ndiffuseColor.rgb *= max(0.0, 1.0 - vGlanz.z);');
};
const FELL = new THREE.MeshStandardMaterial({ vertexColors: true }), GLANZ = new THREE.MeshStandardMaterial({ vertexColors: true, envMap: UMGEBUNG, envMapIntensity: 1.1 });
FELL.onBeforeCompile = GLANZ.onBeforeCompile = leuchtet;

const TIEF = new THREE.Color(0x1560b8), EIS = new THREE.Color(0x9fdcff), WEISS = new THREE.Color(0xffffff), VON = new THREE.Vector3(-0.35, 0.86, -0.36).normalize();
// Diamant: jede Fläche hat ihren eigenen Ton, je nachdem, wie sie zum Licht steht, und leuchtet damit von selbst
function schleifen(geo, wuerfel) {
  const p = geo.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ton = new THREE.Color(), farben = new Float32Array(p.count * 3), normalen = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    const n = b.cross(c).normalize(), h = Math.max(0, Math.min(1, 0.36 + 0.5 * n.dot(VON) + (wuerfel() - 0.5) * 0.44));
    if (h < 0.6) ton.lerpColors(TIEF, EIS, h / 0.6); else ton.lerpColors(EIS, WEISS, (h - 0.6) / 0.4);
    for (let k = 0; k < 3; k++) { ton.toArray(farben, (i + k) * 3); n.toArray(normalen, (i + k) * 3); }
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(normalen, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
}
function vorlageBauen(art, nr) {
  const { g: roh, facetten } = bauen(art, nr), g = new THREE.Group(), neu = new Map(), teile = [], gelenke = [];
  roh.updateMatrixWorld(true);
  roh.traverse((o) => {
    if (o.isMesh) teile.push(o);
    else if (o !== roh) { const j = gelenk(neu.get(o.parent) ?? g, o.name, ...o.position); neu.set(o, j); gelenke.push(j); }
  });
  const geo = mergeGeometries(teile.map((m) => {
    const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, n = q.attributes.position.count, { name, farbe, glanz } = m.userData, aus = new THREE.BufferGeometry(), voll = (Art, werte) => new THREE.BufferAttribute(new Art(n * werte.length).map((_, i) => werte[i % werte.length]), werte.length), stein = facetten && (name === 'fell' || name === 'bein' || name === 'maul');
    aus.setAttribute('position', q.attributes.position); aus.setAttribute('normal', q.attributes.normal);
    aus.applyMatrix4(m.matrixWorld);
    aus.setAttribute('color', q.attributes.color ?? voll(Float32Array, farbe.toArray()));
    if (stein) schleifen(aus, facetten);
    aus.setAttribute('glanz', voll(Float32Array, stein ? [0, 1, 1] : glanz));
    aus.setAttribute('skinIndex', voll(Uint8Array, [gelenke.indexOf(neu.get(m.parent)), 0, 0, 0]));
    aus.setAttribute('skinWeight', voll(Uint8Array, [1, 0, 0, 0]));
    return aus;
  })), netz = new THREE.SkinnedMesh(geo, ARTEN[art].stoff ? GLANZ : FELL);
  netz.name = 'tier';
  netz.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 2.2);
  g.updateMatrixWorld(true);
  netz.bind(new THREE.Skeleton(gelenke), new THREE.Matrix4());
  g.add(netz);
  g.scale.setScalar(ARTEN[art].gross);
  return g;
}
const vorlagen = new Map();
// art: Generation 0 bis 5, nr: welches der sechs Tiere. Zurück: { g, gelenke }
export function tierHolen(art, nr) {
  const name = art * 10 + nr;
  if (!vorlagen.has(name)) vorlagen.set(name, vorlageBauen(art, nr));
  const g = vorlagen.get(name).clone(), netz = g.getObjectByName('tier'), { bones, boneInverses } = netz.skeleton, eigene = bones.map((j) => g.getObjectByName(j.name));
  netz.bind(new THREE.Skeleton(eigene, boneInverses), netz.bindMatrix);
  g.addEventListener('removed', () => netz.skeleton.dispose());
  galopp(Object.fromEntries(eigene.map((j) => [j.name, j])), 0, 0, nr);
  return { g, gelenke: Object.fromEntries(eigene.map((j) => [j.name, j])) };
}

// Haltung: takt zählt die Sprünge, kraft geht von 0 (steht) bis 1 (voller Galopp), uhr lässt es im Stehen atmen. kurve: so weit biegt die Bahn vor ihm nach links ab, dorthin streckt es Hals und Kopf und legt sich hinein. Der Leib liegt so hoch, dass der tiefste Huf den Boden berührt, im Sprung schwebt er kurz.
const VERSATZ = { hl: 0, hr: 0.13, vl: 0.44, vr: 0.57 };
export function galopp(G, takt, kraft, uhr = 0, kurve = 0) {
  const w = (x) => Math.sin(x * Math.PI * 2), c = (x) => Math.cos(x * Math.PI * 2), still = 1 - kraft, nicken = kraft * 0.075 * w(takt - 0.12);
  let tief = 9;
  G.leib.rotation.set(nicken, 0, 0.16 * kraft * kurve);
  for (const [name, versatz] of Object.entries(VERSATZ)) {
    const paar = name[0], hinten = paar === 'h', u = takt - versatz, vor = c(u), hebt = Math.max(0, w(u + 0.02)), stemmt = Math.max(0, -w(u + 0.02)), [a, b, f] = LANG[paar];
    const oben = hinten ? -0.1 + kraft * (-0.02 + 0.66 * vor) : kraft * (0.06 + 0.74 * vor), knie = hinten ? 0.12 + kraft * (0.08 + 0.95 * hebt - 0.12 * stemmt) : -kraft * (0.06 + 1.45 * hebt), fuss = kraft * (-0.75 * hebt + 0.28 * stemmt);
    G[name].rotation.x = oben; G[`${name}k`].rotation.x = knie; G[`${name}f`].rotation.x = fuss;
    const s = oben + knie, e = s + fuss; // so tief liegt der Huf unter dem Rücken
    tief = Math.min(tief, HOCH[paar] - a * Math.cos(oben) - b * Math.cos(s) - f * Math.cos(e) - WEIT[paar] * Math.sin(nicken) - 0.05 * Math.abs(Math.sin(e)));
  }
  G.leib.position.y = -tief + kraft * 0.07 * Math.max(0, c(takt - 0.86));
  G.hals.rotation.set(-0.8 - kraft * (0.16 + 0.1 * w(takt + 0.12)) + still * 0.05 * Math.sin(uhr * 1.1), 0, kurve * 0.8); G.kopf.rotation.x = -1.3 + kraft * (0.12 + 0.07 * w(takt + 0.18)) + still * 0.06 * Math.sin(uhr * 1.7);
  G.schweif.rotation.set(-0.35 * still - kraft * (1.3 + 0.12 * w(takt)), 0, still * 0.16 * Math.sin(uhr * 2.3) + kurve * 0.5); G.schweif2.rotation.x = -0.05 + kraft * 0.24 * w(takt - 0.2);
  G.torso.rotation.x = -1.02 + kraft * 0.06 * w(takt) + still * 0.3; G.jockey.position.y = 1.46 + kraft * 0.03 * w(takt + 0.3);
}
