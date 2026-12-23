// Das Hinterzimmer in 3D. Liest nur den Spielstand und zeigt ihn, die Spiellogik weiss nichts davon.
import * as THREE from 'three';
import { OrbitControls } from '../lib/OrbitControls.js';
import { SYMBOLE } from './balance.js';
import { canvasTex, zusammenfassen } from './teile/helfer.js';
import { buildSpielautomat, slotSymDraw } from './teile/spielautomat.js';
import { buildFigur, FIG_PERSONAL } from './teile/figur.js';
import { jetStacks } from './teile/jetons.js';
import { raumBauen, schildBauen, thekeBauen, flascheBauen, kronleuchterBauen } from './teile/einrichtung.js';

const RAUM = { breite: 13, tiefe: 11.5, hoehe: 4.4, tuerZ: 3.3 };
const TUER = new THREE.Vector3(6.1, 0, RAUM.tuerZ);
const TREFFPUNKT = new THREE.Vector3(3.1, 0, 2.7); // hier biegen Gäste ab, damit sie nicht durch Automaten laufen
const TEMPO = 4.2; // Meter pro Sekunde
const ZEICHEN = { sieben: '7', diamant: 'D', glocke: 'G', stern: 'S', zitrone: 'L', kirsche: 'C' };
const FARBEN = [0x6a1ab0, 0xb01028, 0x1a4ab0, 0x0f7a4a, 0x8a6a10];
const GOLDEN = 0xd4a640;
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

// Stellplätze: [x, z, Blickrichtung x, z]. Erst die Rückwand von der Mitte aus, dann abwechselnd links und rechts.
const STELLPLAETZE = [
  ...[0, -1, 1, -2, 2, -3, 3].map((i) => [i * 1.35, -5.05, 0, 1]),
  ...[-3, -1.5, 0, 1.5].flatMap((z) => [[-5.8, z, 1, 0], [5.8, z, -1, 0]]),
];
const EIGENER_PLATZ = [5.45, -4.7, -Math.SQRT1_2, Math.SQRT1_2];
const PERSONALPLAETZE = [[-4.1, 3.2, Math.PI], [-5.7, -4.8, -2.36], [6, 4.8, Math.PI / 2], [-3.2, 3.2, Math.PI], [-6, 5, -Math.PI / 2]];

const symbolbilder = {};
function symbolbild(id) {
  if (!symbolbilder[id]) {
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    slotSymDraw(c.getContext('2d'), ZEICHEN[id], 48, 48, 82);
    symbolbilder[id] = c;
  }
  return symbolbilder[id];
}
const zufallssymbol = () => SYMBOLE[Math.floor(Math.random() * SYMBOLE.length)].id;

function bildschirmMalen(c, { walzen, gewinn = false, zeile = '', an = true }) {
  c.fillStyle = gewinn ? '#0d5a2a' : '#1a0630';
  c.fillRect(0, 0, 320, 240);
  walzen.forEach((id, i) => {
    const x = 14 + i * 100;
    c.fillStyle = gewinn ? '#e9ffe9' : an ? '#ffffff' : '#8d8794';
    c.fillRect(x, 28, 92, 128);
    c.drawImage(symbolbild(id), x, 46, 92, 92);
  });
  c.fillStyle = gewinn ? '#b9ffc4' : '#ffd77a';
  c.font = 'bold 42px Arial, sans-serif';
  c.textAlign = 'center';
  c.fillText(zeile, 160, 208);
}

const vorlagen = new Map();
function automatBauen([x, z, dx, dz], farbe) {
  if (!vorlagen.has(farbe)) {
    const m = buildSpielautomat(farbe, { sign: 'CASINO' });
    const { screen, hebel } = m.userData;
    m.scale.setScalar(1);
    screen.userData.bildschirm = true;
    vorlagen.set(farbe, { koerper: zusammenfassen(m, { ausser: [hebel], glanz: true }), hebel: zusammenfassen(hebel, { glanz: true }), achse: hebel.position.clone() });
  }
  const v = vorlagen.get(farbe), g = v.koerper.clone(), hebel = v.hebel.clone();
  hebel.position.copy(v.achse);
  g.add(hebel);
  g.scale.setScalar(1.25);
  g.position.set(x, 0, z);
  g.rotation.y = Math.atan2(-dx, -dz);
  const schirm = g.children.find((o) => o.userData.bildschirm);
  const tex = canvasTex(320, 240, () => {});
  schirm.material = new THREE.MeshBasicMaterial({ map: tex });
  const a = {
    g, hebel, tex, walzen: [zufallssymbol(), zufallssymbol(), zufallssymbol()], zug: 0, gastId: null,
    ort: new THREE.Vector3(x + dx * 1.2, 0, z + dz * 1.2), blick: Math.atan2(dx, dz),
    malen(o) { bildschirmMalen(tex.image.getContext('2d'), { walzen: this.walzen, ...o }); tex.needsUpdate = true; },
  };
  a.malen({ zeile: 'frei', an: false });
  return a;
}

// Figur mit beweglichen Armen und Beinen, alles andere zusammengefasst.
const GELENKE = ['kopf', 'armL', 'armR', 'beinL', 'beinR'];
function figurVorlage(o) {
  const f = buildFigur(o), U = f.userData;
  U.unterarmL.rotation.x = U.unterarmR.rotation.x = 0.35;
  const g = new THREE.Group(), rumpf = zusammenfassen(U.rumpf, { ausser: GELENKE.map((n) => U[n]) });
  rumpf.position.copy(U.rumpf.position);
  rumpf.name = 'rumpf';
  g.add(rumpf);
  for (const n of GELENKE) {
    const teil = zusammenfassen(U[n]);
    teil.name = n;
    teil.position.copy(U[n].position);
    teil.scale.copy(U[n].scale);
    rumpf.add(teil);
  }
  g.scale.copy(f.scale);
  const schatten = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false }));
  schatten.position.y = 0.015;
  g.add(schatten);
  return g;
}
const HAUT = [0xf0c9a4, 0xd8a880, 0xb07850, 0x8a5a3a, 0x6a4028], HAAR = [0x2a1a10, 0x7b5230, 0x141212, 0xb8863c, 0x9a9a9a], OBERTEIL = [0xd9694f, 0x4f8fb8, 0xd6a33f, 0x7a67b5, 0x5b9e6b, 0xb75b86, 0xc9c2ae];
const gastVorlagen = [];
function gastBauen(id) {
  const n = id % 21; // 21 verschiedene Gäste genügen, danach wiederholen sie sich
  gastVorlagen[n] ??= figurVorlage({
    haut: HAUT[(n * 3) % 5], haar: HAAR[(n * 2) % 5], oberteil: OBERTEIL[n % 7], hose: [0x2a2c30, 0x2b3a5a, 0x4a3a2c][n % 3],
    frisur: n % 4, bart: n % 5 === 3, schulter: 0.9 + (n % 4) * 0.07, bauch: 1 + (n % 3) * 0.15, groesse: 0.94 + (n % 5) * 0.025,
  });
  return gastVorlagen[n].clone();
}
function gelenkeVon(g) {
  return Object.fromEntries(['rumpf', ...GELENKE].map((n) => [n, g.getObjectByName(n)]));
}

const texte = new Map();
function schwebetext(text) {
  if (!texte.has(text)) {
    if (texte.size > 60) { // alte Beträge kommen nach einem Ausbau nicht wieder
      for (const m of texte.values()) { m.map.dispose(); m.dispose(); }
      texte.clear();
    }
    texte.set(text, new THREE.SpriteMaterial({ depthTest: false, map: canvasTex(256, 96, (c) => {
      c.font = 'bold 64px "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 10; c.strokeStyle = '#2a1204'; c.strokeText(text, 128, 48); c.fillStyle = '#ffdf8f'; c.fillText(text, 128, 48);
    }) }));
  }
  const s = new THREE.Sprite(texte.get(text));
  s.scale.set(1.15, 0.43, 1);
  s.renderOrder = 5;
  return s;
}

const zahl = (n, stellen = 0) => n.toLocaleString('de-CH', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
const bilanz = (g) => `${g.bilanz > 0 ? '+' : ''}${zahl(g.bilanz)}`;

export function halleBauen(behaelter) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    behaelter.innerHTML = '<p>Dein Browser kann hier kein 3D anzeigen. Das Spiel läuft trotzdem, alle Knöpfe funktionieren.</p>';
    return { zeichnen() {}, ereignis() {}, eigenerAutomat() {}, eigeneRunde() {} };
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const leinwand = renderer.domElement;
  leinwand.setAttribute('role', 'img');
  leinwand.setAttribute('aria-label', 'Hinterzimmer mit Automaten und Gästen');
  behaelter.append(leinwand);

  const szene = new THREE.Scene();
  szene.background = new THREE.Color(0x0b1512);
  szene.add(new THREE.HemisphereLight(0xfff1d8, 0x4a2a22, 1.7));
  const sonne = new THREE.DirectionalLight(0xffe2b4, 1.9);
  sonne.position.set(-4, 9, 8);
  szene.add(sonne);
  const schildlicht = new THREE.PointLight(0xffa040, 0, 9, 1.4);
  schildlicht.position.set(0, 3.4, -4.2);
  szene.add(schildlicht);

  szene.add(raumBauen(RAUM));
  const schild = schildBauen('HINTERZIMMER');
  schild.position.set(0, 3.75, -RAUM.tiefe / 2 + 0.06);
  szene.add(schild);
  const theke = thekeBauen();
  theke.position.set(-3.9, 0, 3.9);
  szene.add(theke);
  const leuchter = kronleuchterBauen();
  leuchter.position.set(0, 3.7, -1);
  leuchter.visible = false;
  szene.add(leuchter);
  const flaschen = new THREE.Group(), team = new THREE.Group(), jetons = new THREE.Group();
  flaschen.position.set(-5.25, 1.115, 3.75);
  jetons.position.set(-2.95, 1.115, 4);
  szene.add(flaschen, team, jetons);

  const kamera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  const ANSICHT = { ort: new THREE.Vector3(0, 7.6, 12.2), ziel: new THREE.Vector3(0, 0.7, -0.4) };
  const NAH = { ort: new THREE.Vector3(3.35, 2.35, -2.5), ziel: new THREE.Vector3(5.45, 1.6, -4.7) };
  kamera.position.copy(ANSICHT.ort);
  const steuerung = new OrbitControls(kamera, leinwand);
  steuerung.target.copy(ANSICHT.ziel);
  Object.assign(steuerung, { enablePan: false, enableDamping: true, minDistance: 6, maxDistance: 15, minPolarAngle: 0.35, maxPolarAngle: 1.35, minAzimuthAngle: -0.85, maxAzimuthAngle: 0.85 });
  leinwand.style.touchAction = 'pan-y'; // senkrecht wischen scrollt die Seite, waagrecht dreht die Ansicht

  const automaten = [];
  const eigener = automatBauen(EIGENER_PLATZ, GOLDEN);
  eigener.malen({ zeile: 'für dich' });
  szene.add(eigener.g);
  const figuren = new Map(); // Gast-ID -> Figur
  const personal = [];
  const texteInLuft = [];
  let flug = null, gemerkt = null, eigeneRunde = null;

  function figurSchicken(f, ...punkte) {
    f.weg = punkte.map((p) => p.clone());
    if (ruhig.matches) { f.g.position.copy(f.weg.at(-1)); f.weg = []; }
  }

  function gaesteAbgleichen(s) {
    let warteplatz = 0;
    const da = new Set();
    for (const gast of s.gaeste) {
      da.add(gast.id);
      const platz = gast.platz < 0 ? `w${warteplatz}` : `a${gast.platz}`;
      let f = figuren.get(gast.id);
      if (f?.geht) { f.geht = false; f.platz = null; } // nach dem Zurücksetzen beginnen die Nummern neu
      if (!f) {
        const g = gastBauen(gast.id);
        g.position.copy(TUER);
        f = { g, gelenke: gelenkeVon(g), weg: [], phase: gast.id, platz: null, automat: null, geht: false };
        figuren.set(gast.id, f);
        szene.add(g);
      }
      if (f.platz !== platz) {
        const neu = f.platz === null;
        f.platz = platz;
        f.automat = gast.platz < 0 ? null : automaten[gast.platz];
        const ziel = f.automat ? f.automat.ort : new THREE.Vector3(2.9 - warteplatz * 0.85, 0, 4.6);
        f.blick = f.automat ? f.automat.blick : 0;
        figurSchicken(f, ...(neu ? [TREFFPUNKT] : []), ziel);
      }
      if (gast.platz < 0) warteplatz++;
    }
    for (const [id, f] of figuren) {
      if (da.has(id) || f.geht) continue;
      f.geht = true;
      f.automat = null;
      figurSchicken(f, TREFFPUNKT, TUER);
    }
  }

  function anzahl(gruppe, n, bauen) {
    if (gruppe.children.length === n) return;
    gruppe.clear();
    for (let i = 0; i < n; i++) gruppe.add(bauen(i));
  }

  function zeichnen(s) {
    const n = 3 + s.stufen.automaten + s.beuteAutomaten;
    while (automaten.length < n) {
      const i = automaten.length, a = automatBauen(STELLPLAETZE[i], FARBEN[i % FARBEN.length]);
      automaten.push(a);
      szene.add(a.g);
    }
    while (automaten.length > n) {
      const a = automaten.pop();
      szene.remove(a.g);
      a.tex.dispose();
    }
    gaesteAbgleichen(s);
    const besetzt = new Map(s.gaeste.filter((g) => g.platz >= 0).map((g) => [g.platz, g]));
    automaten.forEach((a, i) => {
      const g = besetzt.get(i), id = g?.id ?? null;
      if (a.gastId === id) return;
      a.gastId = id;
      a.malen(g ? { zeile: bilanz(g) } : { zeile: 'frei', an: false });
    });
    // Ausbau sichtbar machen
    const licht = s.stufen.werbung / 10;
    schild.material.color.setScalar(0.35 + 0.65 * licht);
    schildlicht.intensity = 34 * licht;
    leuchter.visible = s.raten >= 3;
    anzahl(flaschen, s.stufen.getraenke, (i) => {
      const f = flascheBauen(i);
      f.position.set((i % 5) * 0.24, 0, Math.floor(i / 5) * 0.22);
      return f;
    });
    anzahl(team, Math.ceil(s.stufen.personal / 2), (i) => {
      const art = i % 3 === 0 ? 'kasse' : 'croupier', [x, z, ry] = PERSONALPLAETZE[i];
      const g = figurVorlage(FIG_PERSONAL[art][i % FIG_PERSONAL[art].length]);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      personal[i] = { gelenke: gelenkeVon(g), phase: i * 1.7 };
      return g;
    });
    personal.length = team.children.length;
    if (jetons.userData.stufe !== s.stufen.einsatz) {
      jetons.userData.stufe = s.stufen.einsatz;
      jetons.clear();
      const wert = [10, 100, 1000, 10000];
      jetons.add(jetStacks(Array.from({ length: 1 + s.stufen.einsatz }, (_, i) => [wert[Math.min(3, Math.floor(i / 3))], 5 + ((i * 3) % 6), (i % 4) * 0.2, Math.floor(i / 4) * 0.2 - 0.25]), 4));
    }
  }

  function ereignis(e) {
    if (e.art !== 'runde') return;
    const a = automaten[e.gast.platz];
    if (!a) return;
    a.walzen = e.walzen;
    a.gastId = e.gast.id;
    a.malen({ gewinn: e.gewinn > 0, zeile: bilanz(e.gast) });
    a.zug = 1;
    if (ruhig.matches || texteInLuft.length > 30) return;
    const t = schwebetext(`+${zahl(e.einnahme, e.einnahme < 10 ? 1 : 0)}`);
    t.position.copy(a.g.position).setY(2.75);
    szene.add(t);
    texteInLuft.push({ t, alter: 0 });
  }

  function eigenerAutomat(nah) {
    if (nah === !!gemerkt) return;
    if (nah) gemerkt = { ort: kamera.position.clone(), ziel: steuerung.target.clone() };
    const ende = nah ? NAH : gemerkt;
    if (!nah) gemerkt = null;
    steuerung.enabled = false;
    flug = { t: ruhig.matches ? 1 : 0, vonOrt: kamera.position.clone(), vonZiel: steuerung.target.clone(), ort: ende.ort, ziel: ende.ziel, frei: !nah };
  }

  // Gleiche Haltezeiten wie die Walzen im Bedienfeld, unabhängig vom Ergebnis.
  function eigeneRundeZeigen(r) {
    eigener.zug = 1;
    eigeneRunde = { r, t: ruhig.matches ? 9 : 0, bild: 0 };
  }

  function figurBewegen(f, dt) {
    const { g, gelenke: G } = f;
    f.phase += dt;
    let rest = f.geht || f.weg.length > 1 ? TEMPO * dt : TEMPO * 0.9 * dt, laeuft = false;
    while (f.weg.length && rest > 0) {
      const ziel = f.weg[0], abstand = Math.hypot(ziel.x - g.position.x, ziel.z - g.position.z);
      if (abstand <= rest) { g.position.copy(ziel); f.weg.shift(); rest -= abstand; continue; }
      const dx = (ziel.x - g.position.x) / abstand, dz = (ziel.z - g.position.z) / abstand;
      g.position.x += dx * rest;
      g.position.z += dz * rest;
      rest = 0;
      laeuft = true;
      f.richtung = Math.atan2(-dx, -dz);
    }
    const soll = laeuft ? f.richtung : f.blick ?? 0;
    const unterschied = Math.atan2(Math.sin(soll - g.rotation.y), Math.cos(soll - g.rotation.y));
    g.rotation.y += unterschied * Math.min(1, dt * 10);
    const schwung = laeuft ? Math.sin(f.phase * 11) * 0.65 : 0;
    G.beinL.rotation.x = schwung;
    G.beinR.rotation.x = -schwung;
    const spielt = f.automat && !laeuft;
    G.armL.rotation.x = spielt ? 0.75 : -schwung * 0.8;
    G.armR.rotation.x = spielt ? 0.7 + f.automat.zug * 0.8 : schwung * 0.8;
    G.kopf.rotation.y = laeuft || spielt ? 0 : Math.sin(f.phase * 0.6) * 0.5;
    G.rumpf.position.y = 0.95 + (laeuft ? Math.abs(schwung) * 0.04 : Math.sin(f.phase * 2) * 0.01);
  }

  function bewegen(dt) {
    for (const [id, f] of figuren) {
      figurBewegen(f, dt);
      if (f.geht && !f.weg.length) { szene.remove(f.g); figuren.delete(id); }
    }
    for (const p of personal) {
      p.phase += dt;
      p.gelenke.kopf.rotation.y = Math.sin(p.phase * 0.35) * 0.45;
      p.gelenke.rumpf.position.y = 0.95 + Math.sin(p.phase * 2) * 0.01;
    }
    for (const a of [...automaten, eigener]) {
      a.zug = Math.max(0, a.zug - dt * 2.4);
      a.hebel.rotation.x = -Math.sin(a.zug * Math.PI) * 0.9;
    }
    for (let i = texteInLuft.length - 1; i >= 0; i--) {
      const x = texteInLuft[i];
      x.alter += dt;
      x.t.position.y += dt * 0.7;
      if (x.alter > 0.9) { szene.remove(x.t); texteInLuft.splice(i, 1); }
    }
    if (eigeneRunde) {
      const e = eigeneRunde;
      e.t += dt;
      e.bild -= dt;
      const fertig = e.t >= 1.25;
      if (fertig || e.bild <= 0) {
        e.bild = 0.07;
        eigener.walzen = e.r.walzen.map((id, i) => (e.t >= 0.65 + i * 0.3 ? id : zufallssymbol()));
        eigener.malen({ gewinn: fertig && e.r.gewinn > 0, zeile: !fertig ? '' : e.r.gewinn ? `+${zahl(e.r.gewinn)}` : 'kein Gewinn' });
        if (fertig) eigeneRunde = null;
      }
    }
    if (flug) {
      flug.t = Math.min(1, flug.t + dt * 1.6);
      const u = flug.t * flug.t * (3 - 2 * flug.t);
      kamera.position.lerpVectors(flug.vonOrt, flug.ort, u);
      steuerung.target.lerpVectors(flug.vonZiel, flug.ziel, u);
      kamera.lookAt(steuerung.target);
      if (flug.t >= 1) { steuerung.enabled = flug.frei; flug = null; }
    } else if (steuerung.enabled) steuerung.update();
  }

  function anpassen() {
    const b = behaelter.clientWidth, h = behaelter.clientHeight;
    if (!b || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(b, h, false);
    kamera.aspect = b / h;
    kamera.fov = Math.min(62, Math.max(42, 62 - (kamera.aspect - 1) * 40));
    kamera.updateProjectionMatrix();
  }
  new ResizeObserver(anpassen).observe(behaelter);
  anpassen();

  // Nur rechnen, solange die Halle zu sehen ist.
  let sichtbar = true, vorher = performance.now();
  new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; }).observe(behaelter);
  renderer.setAnimationLoop((jetzt) => {
    const dt = Math.min(0.1, Math.max(0, (jetzt - vorher) / 1000));
    vorher = jetzt;
    bewegen(dt);
    if (sichtbar) renderer.render(szene, kamera);
  });
  behaelter.leistung = renderer.info; // zum Messen der Zeichenaufrufe

  return { zeichnen, ereignis, eigenerAutomat, eigeneRunde: eigeneRundeZeigen };
}
