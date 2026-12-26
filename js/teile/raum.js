// Wände, Boden und Licht eines Zimmers in sechs Stilen, vom Hinterzimmer bis zum Palast. Welcher gilt, sagt js/aussehen.js. Jedes Zimmer behält in jedem Stil seine Farben.
// Muster werden gemalt (raumbild.js), Licht und Schatten stehen in den Ecken der Flächen (beleuchten), alles Räumliche ist zusammen ein Netz, alle Lampen sind ein zweites.
// Wände sind nur von innen zu sehen. Masse in Metern, Boden bei y 0, die Rückwand liegt bei -z.
import * as THREE from 'three';
import { canvasTex } from './helfer.js';
import { STOFF, UMGEBUNG, licht, sammler, zufall, quader, prisma, drehteil, rohr, vielflach } from './bausatz.js';
import { FARBEN, KACHELN, WAENDE, himmelMalen, medaillonMalen, mischen, BILDER } from './raumbild.js';

const ZOLL = 0.14; // so dick sind Wände und Bodenplatte an der Schnittkante
const matt = (farbe, rau = 0.75, metall = 0) => ({ farbe: new THREE.Color(farbe).getHex(), metall, rau });
const HOLZ = matt(0x4a2414, 0.5), GOLD = matt(0xf0b945, 0.32, 0.55), WEISSGOLD = matt(0xf7e6b8, 0.3, 0.4), // etwas weniger Metall als an Geräten, sonst wird grosses Gold im Schatten braun
  MARMOR = matt(0xeadfca, 0.35), SCHNEE = matt(0xf4f6fb, 0.3);

// Weicher Lichtpunkt für alle Lampen eines Zimmers, zusammen ein Zeichenaufruf
let punkt;
function glimmerBauen(punkte, gross) {
  punkt ??= canvasTex(64, 64, (c, w) => { const v = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); for (const [p, a] of [[0, 0.9], [0.16, 0.42], [0.45, 0.12], [1, 0]]) v.addColorStop(p, `rgba(255,255,255,${a})`); c.fillStyle = v; c.fillRect(0, 0, w, w); });
  const geo = new THREE.BufferGeometry(), farbe = new THREE.Color();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(punkte.flatMap(([x, y, z]) => [x, y, z]), 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(punkte.flatMap(([, , , f, kraft]) => farbe.set(f).multiplyScalar(kraft).toArray()), 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ map: punkt, size: gross, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
}

// Licht und Schatten in die Ecken einer Fläche rechnen. grund: so hell ohne Lampen, lampen: [x, y, z, Reichweite, Stärke, Farbe]
function beleuchten(geo, grund, lampen, schatten) {
  const p = geo.attributes.position, werte = new Float32Array(p.count * 3), farben = lampen.map((l) => new THREE.Color(l[5]));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = schatten(x, y, z), q = [grund * s, grund * s, grund * s];
    lampen.forEach(([lx, ly, lz, weit, kraft], k) => {
      const d = Math.min(1, Math.hypot(x - lx, y - ly, z - lz) / weit), h = kraft * (1 - d * d) ** 2 * (0.45 + 0.55 * s);
      q[0] += farben[k].r * h; q[1] += farben[k].g * h; q[2] += farben[k].b * h;
    });
    werte.set(q, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(werte, 3));
  return geo;
}

// ---- Einzelteile, die an der Wand hängen, zeigen nach +z ----
const halbsaeule = (profil, seg = 14) => new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), seg, -Math.PI / 2, Math.PI);
// Vorhang mit Falten: oben gerafft, unten weiter. seite: -1 oder 1 = an dieser Seite zusammengebunden
function vorhang(b, h, seite = 0) {
  const geo = new THREE.PlaneGeometry(b, h, 26, 9), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / b + 0.5, v = 0.5 - p.getY(i) / h, taille = seite ? 1 - 0.55 * Math.exp(-(((v - 0.62) / 0.16) ** 2)) : 1, kante = seite < 0 ? 0 : seite > 0 ? 1 : 0.5;
    p.setX(i, ((u - kante) * taille + kante - 0.5) * b);
    p.setZ(i, 0.07 + 0.05 * Math.sin(u * Math.PI * 2 * Math.round(b / 0.17)) * (0.5 + 0.5 * v) * taille);
  }
  geo.computeVertexNormals();
  return geo;
}
// Bogen: Umriss eines Fensters mit rundem Abschluss, unten bei y 0
function bogenform(b, h) {
  const s = new THREE.Shape(), r = b / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI); s.lineTo(-r, 0);
  return s;
}
function bogenrahmen(b, h, breit, tief) {
  const s = bogenform(b + 2 * breit, h + breit);
  s.holes.push(new THREE.Path(bogenform(b, h).getPoints(20)));
  return new THREE.ExtrudeGeometry(s, { depth: tief, bevelEnabled: false, curveSegments: 14 });
}
// Kronleuchter: Baluster in der Mitte, geschwungene Arme mit Kerzen, Kristalle darunter. oben: Höhe der Aufhängung
function leuchter(R, x, y, z, { arme = 8, radius = 0.85, metall = GOLD, tropfen = STOFF.kristall, flamme = 0xffe6ae, stark = 0.55 }) {
  const { S } = R;
  S.put(metall, new THREE.CylinderGeometry(0.014, 0.014, 0.9, 6), x, y + 0.75, z);
  S.put(metall, drehteil([[0.001, -0.34], [0.05, -0.31], [0.02, -0.24], [0.11, -0.12], [0.13, -0.02], [0.05, 0.08], [0.03, 0.2], [0.07, 0.3], [0.001, 0.36]], 'y', 14), x, y, z);
  S.put(tropfen, new THREE.OctahedronGeometry(0.075).scale(1, 1.5, 1), x, y - 0.44, z);
  for (let k = 0; k < arme; k++) {
    const w = (k / arme) * Math.PI * 2, a = (r, h) => [x + Math.cos(w) * r, y + h, z + Math.sin(w) * r];
    S.put(metall, rohr([a(0.05, -0.08), a(radius * 0.5, -0.2), a(radius * 0.86, -0.12), a(radius, 0.06)], 0.016, 10, 5));
    S.put(metall, new THREE.CylinderGeometry(0.06, 0.025, 0.045, 10), ...a(radius, 0.07));
    S.put(matt(0xfff8e6), new THREE.CylinderGeometry(0.022, 0.022, 0.15, 7), ...a(radius, 0.16));
    S.put(licht(flamme), new THREE.SphereGeometry(0.036, 7, 6).scale(1, 1.7, 1), ...a(radius, 0.28));
    S.put(tropfen, new THREE.OctahedronGeometry(0.034).scale(1, 1.8, 1), ...a(radius, -0.04));
    S.put(tropfen, new THREE.OctahedronGeometry(0.03).scale(1, 1.8, 1), ...a(radius * 0.55, -0.32));
    R.glimmer.push([...a(radius, 0.28), flamme, 0.2]);
  }
  R.lampen.push([x, y - 0.3, z, 6.2, stark, flamme]);
}
function wandlampe(R, wand, u, y) {
  R.an(GOLD, quader(0.13, 0.36, 0.05), wand, u, y, 0.03);
  R.an(GOLD, new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6).rotateX(Math.PI / 2), wand, u, y - 0.08, 0.13);
  R.an(licht(0xffdfa0), new THREE.CylinderGeometry(0.14, 0.085, 0.22, 14), wand, u, y + 0.08, 0.23);
  const [x, z] = R.ort(wand, u, 0.3);
  R.glimmer.push([x, y + 0.1, z, 0xffc66a, 0.5]);
  R.lampen.push([x, y - 0.1, z, 2.6, 0.5, 0xffc27a]);
}

export { beleuchten, vorhang, bogenform, bogenrahmen, sterneBauen }; // auch für die Fassaden (fassade.js)

// ---- Die sechs Stile. himmel und sonne: Licht für alles, was im Zimmer steht. grund: so hell sind Boden und Wände ohne Lampen. ----
// boden: { kachel: so gross ist ein Muster, ohne = ein Bild für den ganzen Boden, rau, metall, leuchtet }, tuer: [Blatt, Rahmen, Griff], kante: Schnittkante der Wände, leiste: Fussleiste
const BAUPLAN = [
  function hinterzimmer(R) {
    const { W, D, H, S, F, eimer: [ex, ez], bewegt } = R, ROST = matt(0x7a4526, 0.8, 0.3), hinten = -D / 2;
    // Rohre oben an der Wand, eines geht in der Ecke nach unten
    S.put(STOFF.eisen, rohr([[-W / 2 + 0.16, 0, hinten + 0.13], [-W / 2 + 0.16, 2, hinten + 0.13], [-W / 2 + 0.16, 4.1, hinten + 0.13], [-W / 2 + 0.36, 4.31, hinten + 0.13], [0, 4.31, hinten + 0.13], [W / 2, 4.31, hinten + 0.13]], 0.05, 60, 8));
    S.put(ROST, rohr([[-W / 2 + 0.1, 4.16, D / 2], [-W / 2 + 0.1, 4.16, 0], [-W / 2 + 0.1, 4.16, hinten + 0.3], [-W / 2 + 0.3, 4.16, hinten + 0.1], [-W / 2 + 0.9, 4.16, hinten + 0.1]], 0.03, 40, 6));
    for (let x = -W / 2 + 0.9; x < W / 2; x += 1.7) S.put(ROST, quader(0.07, 0.17, 0.2), x, 4.31, hinten + 0.1);
    R.an(matt(0x565c58, 0.6, 0.4), quader(0.5, 0.66, 0.15), 1, D - 3.4, 2.5, 0.07); // Sicherungskasten
    R.an(ROST, quader(0.08, 0.2, 0.03), 1, D - 3.55, 2.5, 0.16);
    // Glühbirne an einem Kabel, das quer durch den Raum hängt
    S.put(STOFF.schwarz, rohr([[0, 4.36, hinten + 0.05], [0.05, 4.12, hinten / 2], [0, 4.05, -0.2], [0, 3.5, -0.2]], 0.014, 30, 5));
    S.put(STOFF.schwarz, new THREE.CylinderGeometry(0.045, 0.055, 0.14, 10), 0, 3.45, -0.2);
    S.put(licht(0xffe9b8, 'flackern'), new THREE.SphereGeometry(0.1, 12, 10), 0, 3.31, -0.2);
    R.glimmer.push([0, 3.31, -0.2, 0xffc873, 1.6]);
    R.lampen.push([0, 2.6, -0.2, 7.2, 0.85, 0xffcf8c]);
    // Eimer unter dem Tropfen
    S.put(matt(0x4f7d8c, 0.5, 0.2), drehteil([[0.001, 0.012], [0.13, 0.012], [0.135, 0], [0.18, 0.32], [0.195, 0.33], [0.17, 0.33], [0.13, 0.02]], 'y', 18), ex, 0, ez);
    S.put(matt(0x2c4650, 0.1), new THREE.CircleGeometry(0.155, 16).rotateX(-Math.PI / 2), ex, 0.2, ez);
    const tropfen = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6).scale(1, 1.5, 1), new THREE.MeshBasicMaterial({ color: 0xbfe4f0 }));
    tropfen.userData.eigen = true;
    bewegt.push([tropfen, (t) => { const u = (t % 1.6) / 0.95; tropfen.position.set(ex, u < 1 ? 4.2 - 4 * u * u : 0.1, ez); }]);
    for (const [u, r] of [[0.32, 0.7], [0.36, 0.4]]) R.an(ROST, new THREE.BoxGeometry(0.5 * r, 0.02, 0.3), 0, u * W, 1.4 + r, 0.15); // leere Regalbretter
    return { himmel: [0xffe9cc, 0x3a2c22, 1.35], sonne: [0xffdba6, 1.35], grund: 0.52, boden: { rau: 0.95 }, wandrau: 0.95, tuer: [matt(0x565d58, 0.6, 0.35), matt(0x34362f, 0.7, 0.3), STOFF.eisen], kante: matt(0x5e5850, 0.95), notlicht: 0x59e08a, leiste: null, F };
  },
  function spielhalle(R) {
    const { W, D, H, S } = R, KUNSTSTOFF = matt(0xe9e6de, 0.5);
    // Leuchtröhren oben an den Wänden, eine flackert
    const roehre = (x, z, quer, art) => {
      const g = (b, h, t) => (quer ? quader(b, h, t) : quader(t, h, b));
      S.put(KUNSTSTOFF, g(1.6, 0.07, 0.17), x, 4.27, z);
      S.put(licht(0xf1f8ff, art), quer ? new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8).rotateZ(Math.PI / 2) : new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8).rotateX(Math.PI / 2), x, 4.2, z);
      for (const d of [-0.45, 0.45]) R.glimmer.push([x + (quer ? d : 0), 4.2, z + (quer ? 0 : d), 0xcfe4ff, 0.55]);
      R.lampen.push([x, 4.1, z, 4.4, 0.55, 0xe6f0ff]);
    };
    for (const s of [-1, 1]) roehre(s * (W / 2 - 1.05), -D / 2 + 0.16, true, s < 0 ? 'flackern' : 'fest');
    for (const s of [-1, 1]) for (const z of [-D * 0.17, D * 0.23]) roehre(s * (W / 2 - 0.16), z, false, 'fest');
    R.lampen.push([0, 4.2, 0, 8, 0.24, 0xf4f6ff]);
    return { himmel: [0xf4f5ff, 0x4d3c48, 1.75], sonne: [0xfff6ea, 1.6], grund: 0.62, boden: { kachel: 4, rau: 0.95 }, wandrau: 0.6, tuer: [matt(0xd9d2c4, 0.5), matt(0x6b5138, 0.6), STOFF.chrom], kante: matt(0xcfc8ba, 0.7), notlicht: 0x59e08a, leiste: [matt(0x17181c, 0.5), 0.11] };
  },
  function casino(R) {
    const { W, D, H, S, F } = R;
    for (const wand of [0, 1, 2]) {
      const b = wand ? D : W;
      R.leiste(GOLD, wand, 1.16, 0.05, 0.05);
      R.leiste(GOLD, wand, 4.3, 0.13, 0.08);
      R.leiste(GOLD, wand, 4.21, 0.03, 0.05);
      for (const u of R.felder(wand, 2.5)) { if (wand || Math.abs(u - b / 2) > 3.2) wandlampe(R, wand, u, 3.05); }
    }
    for (const [wand, u, nr] of R.bildplaetze()) R.an(GOLD, BILDER.rahmen(1.2, 0.86), wand, u, 3.3, 0.02);
    for (const [b, t, x, z] of [[W - 1.1, 0.05, 0, -D / 2 + 0.55], [0.05, D - 0.55, -W / 2 + 0.55, 0.27], [0.05, D - 0.55, W / 2 - 0.55, 0.27]]) S.put(GOLD, new THREE.BoxGeometry(b, 0.006, t), x, 0.004, z); // goldene Linie im Teppich
    R.lampen.push([0, 4, 0.4, 8, 0.3, 0xffe2b0]);
    return { himmel: [0xfff1d8, 0x4a2a22, 1.7], sonne: [0xffe2b4, 1.9], grund: 0.62, boden: { kachel: 4, rau: 0.95 }, wandrau: 0.62, tuer: [matt(0x1c2f2a, 0.5), GOLD, GOLD], kante: HOLZ, leiste: [GOLD, 0.14] };
  },
  function neonclub(R) {
    const { W, D, H, S, F, bewegt } = R, SCHWARZ = matt(0x0c0c12, 0.35, 0.3);
    // Lichtstreifen im Boden: Eine helle Strecke läuft rundum
    const rand = 0.95, ecken = [[-W / 2 + rand, D / 2 - 0.12], [-W / 2 + rand, -D / 2 + 1.5], [W / 2 - rand, -D / 2 + 1.5], [W / 2 - rand, D / 2 - 0.12]], lang = 2 * (D - 1.62) + W - 2 * rand;
    let weg = 0;
    for (let k = 0; k < 3; k++) {
      const [[x0, z0], [x1, z1]] = [ecken[k], ecken[k + 1]], l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.3);
      for (let i = 0; i < n; i++) { const m = (i + 0.5) / n; S.put(licht(F.neon, 'balken', (weg + m * l) / lang * 3), new THREE.PlaneGeometry(k === 1 ? l / n : 0.06, k === 1 ? 0.06 : l / n).rotateX(-Math.PI / 2), x0 + (x1 - x0) * m, 0.011, z0 + (z1 - z0) * m); }
      weg += l;
    }
    for (const wand of [0, 1, 2]) {
      const b = wand ? D : W;
      R.leiste(licht(F.zweit), wand, 4.36, 0.035, 0.05);
      R.leiste(licht(F.neon), wand, 0.05, 0.05, 0.04);
      for (const [i, u] of R.felder(wand, 2.9, 0.5).entries()) { // senkrechte Streifen
        if (!wand && Math.abs(u - b / 2) < 3.1) continue;
        const farbe = i % 2 ? F.zweit : F.neon, [x, z] = R.ort(wand, u, 0.25);
        R.an(SCHWARZ, quader(0.2, 3.9, 0.06), wand, u, 2.2, 0.03);
        for (let k = 0; k < 13; k++) R.an(licht(farbe, 'balken', k / 13 + i * 0.2), new THREE.BoxGeometry(0.06, 0.28, 0.02), wand, u, 0.4 + k * 0.3, 0.07);
        R.lampen.push([x, 1.4, z, 2.3, 0.75, farbe], [x, 3.3, z, 2.1, 0.7, farbe]);
      }
    }
    for (const [x, z, f] of [[-W * 0.22, 0.6, F.neon], [W * 0.22, 0.2, F.zweit], [0, -D * 0.3, F.neon]]) R.lampen.push([x, 0.8, z, 4.4, 0.5, f]);
    // Discokugel, ihre Lichtflecken wandern über den Boden
    const kugel = new THREE.Group(), T = sammler(), y = 3.75;
    T.put({ farbe: 0xe8ecf4, metall: 1, rau: 0.12 }, new THREE.IcosahedronGeometry(0.36, 4));
    T.fertig(kugel).children[0].userData.form = true;
    kugel.position.set(0, y, -0.3);
    S.put(SCHWARZ, new THREE.CylinderGeometry(0.012, 0.012, 0.8, 5), 0, y + 0.74, -0.3);
    bewegt.push([kugel, (t) => { kugel.rotation.y = t * 0.5; }]);
    const flecken = Array.from({ length: 46 }, (_, k) => { const w = k * 2.4, q = 0.9 + ((k * 0.618) % 1) * Math.min(W, D) * 0.44; return [Math.cos(w) * q, 0.03, Math.sin(w) * q, k % 3 ? 0xffffff : k % 2 ? F.neon : F.zweit, 0.34]; }), tanz = glimmerBauen(flecken, 0.42);
    tanz.userData.eigen = true;
    tanz.position.z = -0.3;
    bewegt.push([tanz, (t) => { tanz.rotation.y = t * 0.16; }]);
    return { himmel: [0xc3ccff, 0x3a1a4a, 1.35], sonne: [0xffd6f2, 1.25], grund: 0.42, boden: { kachel: 3, rau: 0.34, metall: 0.1, leuchtet: 0.55 }, wandrau: 0.4, leuchtet: 1, tuer: [matt(0x101018, 0.3, 0.3), licht(F.neon), STOFF.chrom], kante: SCHWARZ, leiste: [SCHWARZ, 0.13] };
  },
  function goldsaal(R) {
    const { W, D, H, S, F } = R, SAMT = matt(F.stoff, 0.85);
    for (const wand of [0, 1, 2]) {
      const b = wand ? D : W, saeulen = R.felder(wand, 3, 0);
      R.leiste(GOLD, wand, 1.2, 0.07, 0.06);
      R.leiste(GOLD, wand, 4.06, 0.05, 0.1);
      R.leiste(MARMOR, wand, 4.2, 0.22, 0.17);
      R.leiste(GOLD, wand, 4.35, 0.08, 0.22);
      for (let u = 0.12; u < b; u += 0.24) if (R.frei(wand, u, 0)) R.an(GOLD, new THREE.BoxGeometry(0.1, 0.07, 0.07), wand, u, 4.12, 0.16); // Zahnfries
      for (const u of saeulen) {
        if (!wand && Math.abs(u - b / 2) < 3) continue;
        R.an(MARMOR, halbsaeule([[0.17, 0.3], [0.155, 1.2], [0.15, 3.6]]), wand, u, 0, 0);
        R.an(GOLD, halbsaeule([[0.24, 0], [0.24, 0.12], [0.19, 0.17], [0.215, 0.23], [0.175, 0.31]]), wand, u, 0, 0);
        R.an(GOLD, halbsaeule([[0.15, 3.56], [0.18, 3.62], [0.165, 3.68], [0.25, 3.98], [0.27, 4.02], [0.27, 4.08]]), wand, u, 0, 0);
      }
      // Samtvorhänge zwischen den Säulen, in der Mitte gerafft
      for (const u of R.felder(wand, 3, 0.5)) {
        if (!wand && Math.abs(u - b / 2) < 2.4) continue;
        const feld = b / Math.round(b / 3), halb = feld / 2 - 0.2;
        for (const s of [-1, 1]) if (R.frei(wand, u + s * halb * 0.7, 0.55)) {
          const breit = Math.min(0.85, halb * 0.8), x = u + s * (halb - breit / 2);
          R.an(SAMT, vorhang(breit, 3.5, s), wand, x, 2.12, 0);
          R.an(GOLD, new THREE.TorusGeometry(0.17, 0.022, 6, 12, Math.PI), wand, x + s * breit * 0.27, 1.72, 0.07);
        }
        if (R.frei(wand, u, 0.9)) for (const k of [-1, 0, 1]) R.an(SAMT, new THREE.SphereGeometry(halb * 0.36, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.9, 0.42), wand, u + k * halb * 0.66, 3.96, 0.03); // Bogen oben
      }
    }
    const n = W > 13 ? [-1, 0, 1] : [-1, 1];
    for (const k of n) leuchter(R, k * W * (n.length > 2 ? 0.31 : 0.24), 3.55, k ? -0.4 : 0.6, { arme: 8, radius: 0.72, stark: 0.6 });
    return { himmel: [0xfff0d2, 0x6a4526, 1.75], sonne: [0xffe2ae, 1.95], grund: 0.6, boden: { grund: 0.36, kachel: 2.4, rau: 0.2, spiegel: 0.7 }, medaillon: Math.min(W, D) * 0.2, wandrau: 0.6, tuer: [matt(mischen(F.stoff, '#1a0c08', 0.35), 0.4), GOLD, GOLD], kante: MARMOR, leiste: [GOLD, 0.2], giebel: GOLD };
  },
  function palast(R) {
    const { W, D, S, F, bogen } = R, EIS = { farbe: 0xa9dcff, metall: 0.3, rau: 0.05 }, ZART = mischen(F.neon, '#ffffff', 0.3);
    for (const wand of [0, 1, 2]) {
      const b = wand ? D : W;
      R.leiste(WEISSGOLD, wand, 4.05, 0.05, 0.12);
      R.leiste(SCHNEE, wand, 4.2, 0.24, 0.18);
      R.leiste(WEISSGOLD, wand, 4.36, 0.07, 0.24);
      R.leiste(licht(0xbfe6ff), wand, 4.02, 0.025, 0.2);
      for (const u of R.felder(wand, 2.8, 0)) { // Säulen aus Kristall, innen leuchtet es
        if (!wand && Math.abs(u - b / 2) < 3) continue;
        R.an(EIS, halbsaeule([[0.17, 0.3], [0.15, 1.6], [0.15, 3.55]], 6), wand, u, 0, 0);
        R.an(licht(ZART), new THREE.BoxGeometry(0.03, 3.1, 0.03), wand, u, 1.95, 0.16);
        R.an(WEISSGOLD, halbsaeule([[0.25, 0], [0.25, 0.14], [0.19, 0.2], [0.2, 0.3]], 8), wand, u, 0, 0);
        R.an(WEISSGOLD, halbsaeule([[0.16, 3.52], [0.2, 3.6], [0.26, 3.94], [0.28, 4.03]], 8), wand, u, 0, 0);
        const [x, z] = R.ort(wand, u, 0.02);
        S.put(STOFF.kristall, new THREE.OctahedronGeometry(0.17).scale(1, 1.6, 1), x, 4.68, z);
        R.glimmer.push([x, 4.7, z, 0xbfe8ff, 0.7], [x, 0.5, z, F.neon, 0.5]);
        R.lampen.push([x, 0.6, z, 2.4, 0.5, F.neon]);
      }
      for (const u of R.felder(wand, 2.8, 0.5)) { // Bogenfenster in die Nacht
        const breit = Math.min(1.75, b / Math.round(b / 2.8) - 0.75);
        if (!R.frei(wand, u, breit / 2 + 0.75) || (!wand && Math.abs(u - b / 2) < 3)) continue;
        bogen.push([wand, u, breit]);
        R.an(WEISSGOLD, bogenrahmen(breit, 2.85, 0.1, 0.09), wand, u, 0.85, 0);
        R.an(SCHNEE, quader(breit + 0.4, 0.08, 0.2), wand, u, 0.83, 0.06);
        for (const x of [-breit / 6, breit / 6]) R.an(WEISSGOLD, new THREE.BoxGeometry(0.03, 2.72, 0.03), wand, u + x, 2.2, 0.02);
        for (const y of [1.65, 2.55]) R.an(WEISSGOLD, new THREE.BoxGeometry(breit, 0.03, 0.03), wand, u, y, 0.02);
      }
    }
    const n = W > 13 ? [-1, 0, 1] : [-1, 1];
    for (const k of n) leuchter(R, k * W * (n.length > 2 ? 0.31 : 0.24), 3.6, k ? -0.4 : 0.6, { arme: 10, radius: 0.78, metall: WEISSGOLD, tropfen: EIS, flamme: 0xe6f4ff, stark: 0.4 });
    return { himmel: [0xeaf2ff, 0x6a7090, 1.8], sonne: [0xffffff, 1.9], grund: 0.7, boden: { grund: 0.2, kachel: 2, rau: 0.14, spiegel: 0.55, leuchtbild: true }, medaillon: Math.min(W, D) * 0.2, wandrau: 0.4, tuer: [SCHNEE, WEISSGOLD, EIS], kante: SCHNEE, leiste: [WEISSGOLD, 0.18], giebel: WEISSGOLD, hintergrund: 0x0a1030, sterne: true };
  },
];

// Sterne hinter und über dem Zimmer, von und bis: Höhe in Metern
function sterneBauen(r, von = -34, bis = 14) {
  const geo = new THREE.BufferGeometry(), ort = [], ton = [];
  for (let i = 0; i < 700; i++) { ort.push((r() - 0.5) * 84, von + r() * (bis - von), -20 - r() * 6); const h = 0.2 + r() ** 3; ton.push(h, h, h * 1.15); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(ton, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, toneMapped: false }));
}

// Baut ein Zimmer. eimer: [x, z], wo im Hinterzimmer der Eimer steht. platz: [Meter von vorne, halbe Breite] je Stelle, an der die linke Wand frei bleibt, etwa fürs Glücksrad. Zurück: { g, himmel, sonne, hintergrund, neon, bewegen(Sekunden) }
// Was nur für dieses Zimmer gebaut wurde, ist gezeichnet: userData.eigen mit Stoff und Bild, userData.form nur die Form.
export function raumBauen({ breite: W, tiefe: D, hoehe: H, tuerZ, id, stil, eimer = [0, -D / 2 + 0.42], platz = [] }) {
  const F = FARBEN[id], r = zufall(stil * 977 + id.length * 61 + 5), g = new THREE.Group(), S = sammler(), nass = id === 'toiletten';
  g.name = `Stil ${stil}`;
  // Wände: 0 hinten, 1 links, 2 rechts. u zählt von links nach rechts, wenn man davorsteht.
  const DREH = [0, Math.PI / 2, -Math.PI / 2], breit = [W, D, D], tuerU = tuerZ + D / 2;
  const ort = (wand, u, vor) => (wand === 0 ? [-W / 2 + u, -D / 2 + vor] : wand === 1 ? [-W / 2 + vor, D / 2 - u] : [W / 2 - vor, -D / 2 + u]);
  const R = {
    W, D, H, S, F, r, id, nass, eimer, lampen: [], glimmer: [], bewegt: [], bogen: [], ort,
    an(stoff, geo, wand, u, y, vor) { const [x, z] = ort(wand, u, vor); S.put(stoff, geo, x, y, z, 0, DREH[wand], 0); },
    frei: (wand, u, abstand) => (wand === 2 ? Math.abs(u - tuerU) > 0.75 + abstand : wand !== 1 || platz.every(([m, halb]) => Math.abs(u - m) > halb + abstand)), // nicht vor der Tür und nicht hinter dem, was links an der Wand hängt
    // Gleich breite Felder von höchstens etwa "abstand" Metern. lage: 0 = an ihren Grenzen, 0.5 = in ihrer Mitte
    felder(wand, abstand, lage = 0.5) { const n = Math.max(1, Math.round(breit[wand] / abstand)); return Array.from({ length: n + (lage ? 0 : 1) }, (_, i) => Math.min(breit[wand] - 0.2, Math.max(0.2, (i + lage) * breit[wand] / n))).filter((u) => R.frei(wand, u, lage ? 0.35 : 0.3)); },
    leiste(stoff, wand, y, h, t) { // quer über die ganze Wand, unten mit Lücke für die Tür
      const stuecke = wand === 2 && y < 2.55 ? [[0, tuerU - 0.76], [tuerU + 0.76, D]] : [[0, breit[wand]]];
      for (const [a, b] of stuecke) if (b - a > 0.05) R.an(stoff, new THREE.BoxGeometry(b - a, h, t), wand, (a + b) / 2, y, t / 2);
    },
    // Bilder hängen an den Seitenwänden zwischen den Lampen
    bildplaetze: () => [1, 2].flatMap((wand) => R.felder(wand, 2.5, 0).slice(1, -1).filter((u) => R.frei(wand, u, 0.6)).map((u, i) => [wand, u, i % BILDER.anzahl])),
  };
  const P = BAUPLAN[stil](R), eigen = (o) => { o.userData.eigen = true; o.renderOrder = 1; g.add(o); return o; }; // zuletzt gezeichnet: Was hinter Leuten und Geräten liegt, kostet dann nichts

  // Boden und Wände: gemalt und mit Licht in den Ecken
  const zumRand = (x, z) => Math.min(x + W / 2, W / 2 - x, z + D / 2, 3), dunkler = (d, weit, tief) => { const t = Math.min(1, Math.max(0, d) / weit); return 1 - tief * (1 - t) ** 2; };
  const { grund = P.grund, kachel, rau, metall = 0, spiegel = 0.35, leuchtet = 0, leuchtbild } = P.boden, bodenbild = KACHELN[stil](R, kachel), wiederholen = (t) => { if (kachel) { t.repeat.set(W / kachel, D / kachel); t.offset.set(-W / kachel / 2, -D / kachel / 2); } return t; };
  const boden = eigen(new THREE.Mesh(beleuchten(new THREE.PlaneGeometry(W, D, Math.ceil(W / 0.45), Math.ceil(D / 0.45)).rotateX(-Math.PI / 2), grund, R.lampen, (x, y, z) => dunkler(zumRand(x, z), 1.3, 0.42)), new THREE.MeshStandardMaterial({ map: wiederholen(bodenbild.bild), vertexColors: true, roughness: rau, metalness: metall, envMap: rau < 0.5 ? UMGEBUNG : null, envMapIntensity: spiegel })));
  if (leuchtet) Object.assign(boden.material, { emissive: new THREE.Color(0xffffff), emissiveMap: boden.material.map, emissiveIntensity: leuchtet });
  if (leuchtbild) Object.assign(boden.material, { emissive: new THREE.Color(0xffffff), emissiveMap: wiederholen(bodenbild.leuchtbild), emissiveIntensity: 1 });
  for (const wand of [0, 1, 2]) {
    const b = breit[wand], [x, z] = ort(wand, b / 2, 0), bild = canvasTex(Math.round(b * 104), Math.round(H * 104), (c, w, h) => { c.scale(w / b, h / H); WAENDE[stil](c, b, H, R, wand); });
    bild.wrapS = bild.wrapT = THREE.ClampToEdgeWrapping;
    const geo = beleuchten(new THREE.PlaneGeometry(b, H, Math.ceil(b / 0.4), 11).rotateY(DREH[wand]).translate(x, H / 2, z), P.grund, R.lampen, (px, y, pz) => dunkler(y, 0.9, 0.4) * dunkler(wand ? pz + D / 2 : W / 2 - Math.abs(px), 0.9, 0.35));
    const m = eigen(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bild, vertexColors: true, roughness: P.wandrau })));
    if (P.leuchtet) Object.assign(m.material, { emissive: new THREE.Color(0xffffff), emissiveMap: bild, emissiveIntensity: P.leuchtet });
  }
  if (P.medaillon) { // rund in der Mitte des Bodens
    const o = eigen(new THREE.Mesh(new THREE.CircleGeometry(P.medaillon, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvasTex(640, 640, (c, w) => medaillonMalen(c, w, F, id, stil === 5)), color: stil === 5 ? 0x8f96a4 : 0xb8b2a6, roughness: 0.2, envMap: UMGEBUNG, envMapIntensity: 0.6 })));
    o.position.y = 0.006;
    if (stil === 5) Object.assign(o.material, { emissive: new THREE.Color(0xffffff), emissiveMap: o.material.map, emissiveIntensity: 0.22 });
  }
  if (R.bogen.length) { // Nachthimmel hinter allen Fenstern, ein Netz
    const T = sammler(), stoff = new THREE.MeshBasicMaterial({ map: canvasTex(1024, 512, (c, w, h) => himmelMalen(c, w, h, r, F)), toneMapped: false });
    for (const [wand, u, b] of R.bogen) {
      const geo = new THREE.ShapeGeometry(bogenform(b, 2.85), 14), p = geo.attributes.position, uv = geo.attributes.uv, ab = (u * 0.13 + wand * 0.37) % 1;
      for (let i = 0; i < p.count; i++) uv.setXY(i, ab + p.getX(i) / 5.7, p.getY(i) / 2.85);
      const [x, z] = ort(wand, u, 0.012);
      T.put({ bild: stoff }, geo, x, 0.85, z, 0, DREH[wand], 0);
    }
    T.fertig(g).children.at(-1).userData.eigen = true;
  }

  // Schnittkanten: Wände und Boden haben eine Dicke, das Zimmer sieht aus wie ein aufgeschnittenes Modell. Gebaut werden nur die Streifen, die man sieht.
  const oben = (b, t, x, z) => S.put(P.kante, new THREE.PlaneGeometry(b, t).rotateX(-Math.PI / 2), x, H, z), vorn = (b, h, x, y) => S.put(P.kante, new THREE.PlaneGeometry(b, h), x, y, D / 2 + 0.002);
  oben(W + 2 * ZOLL, ZOLL, 0, -D / 2 - ZOLL / 2);
  for (const s of [-1, 1]) { oben(ZOLL, D, s * (W / 2 + ZOLL / 2), 0); vorn(ZOLL, H, s * (W / 2 + ZOLL / 2), H / 2); }
  vorn(W + 2 * ZOLL, 0.24, 0, -0.12);
  if (P.leiste) for (const wand of [0, 1, 2]) R.leiste(P.leiste[0], wand, P.leiste[1] / 2, P.leiste[1], 0.05);

  // Tür in der rechten Wand
  const [blatt, rahmen, griff] = P.tuer;
  R.an(blatt, quader(1.3, 2.4, 0.06), 2, tuerU, 1.2, 0.03);
  for (const s of [-1, 1]) { R.an(rahmen, quader(0.13, 2.5, 0.13), 2, tuerU + s * 0.71, 1.25, 0.06); R.an(stil > 3 ? rahmen : P.kante, quader(0.42, 0.8, 0.02), 2, tuerU + s * 0.31, 1.65, 0.062); R.an(stil > 3 ? rahmen : P.kante, quader(0.42, 0.72, 0.02), 2, tuerU + s * 0.31, 0.65, 0.062); }
  R.an(rahmen, quader(1.55, 0.13, 0.13), 2, tuerU, 2.5, 0.06);
  for (const s of stil > 3 ? [-1, 1] : [1]) R.an(griff, new THREE.SphereGeometry(0.05, 10, 8), 2, tuerU + s * (stil > 3 ? 0.07 : 0.5), 1.1, 0.12);
  if (P.giebel) R.an(P.giebel, new THREE.ExtrudeGeometry(new THREE.Shape([[-0.86, 0], [0.86, 0], [0, 0.42]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.1, bevelEnabled: false }), 2, tuerU, 2.57, 0);
  if (P.notlicht) { R.an(STOFF.schwarz, quader(0.46, 0.2, 0.08), 2, tuerU, 2.8, 0.04); R.an(licht(P.notlicht), new THREE.BoxGeometry(0.4, 0.14, 0.02), 2, tuerU, 2.8, 0.085); const [x, z] = ort(2, tuerU, 0.2); R.glimmer.push([x, 2.8, z, P.notlicht, 0.5]); }

  S.fertig(g);
  for (const o of g.children) if (!o.userData.eigen) o.userData.form = true;
  if (R.glimmer.length) eigen(glimmerBauen(R.glimmer, 1.15));
  if (P.sterne) eigen(sterneBauen(r));
  for (const [o] of R.bewegt) g.add(o);
  return {
    g, himmel: P.himmel, sonne: P.sonne, hintergrund: P.hintergrund ?? 0x0b1512, neon: new THREE.Color(F.neon).getHex(),
    bewegen(t) { for (const [, f] of R.bewegt) f(t); if (leuchtbild) boden.material.emissiveIntensity = 0.85 + 0.3 * Math.sin(t * 0.9); },
  };
}
