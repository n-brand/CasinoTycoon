// Das angezeigte Zimmer in 3D. Liest nur den Spielstand und zeigt ihn, die Spiellogik weiss nichts davon.
import * as THREE from 'three';
import { SYMBOLE, ZIMMER, SCHMUCK, RATEN, DIA, DRECK, RENNEN } from './balance.js';
import { vipRang, vipFaktor, rundenDauer } from './spiel.js';
import { generation, trabanten, stil, schmuck } from './aussehen.js';
import { zahl, geld } from './zahlen.js';
import { VERBESSERUNGSBILD } from './symbole.js';
import { schaerfeBauen } from './schaerfe.js';
import { bahnmass } from './rennen.js';
import { canvasTex } from './teile/helfer.js';
import { leuchtzeit, zufall } from './teile/bausatz.js';
import { dreckBauen } from './teile/dreck.js';
import { automatHolen, GLANZ } from './teile/automaten.js';
import { anzeigeMalen, zufallssymbol, LEINWAND } from './teile/automatenbild.js';
import { funkenBauen } from './teile/funken.js';
import { tischHolen, TISCHMASS, imUmriss } from './teile/tische.js';
import { turmMalen, TURM } from './teile/tischbild.js';
import { rennbahnBauen, tribueneHolen, podesthoehe, TRIBUENE } from './teile/rennbahn.js';
import { figurHolen, gelenkeVon, schattenBauen, FIG_PERSONAL, GAESTE, VIPS, DIAMANT, LEIBWAECHTER, GELDEINTREIBER } from './teile/figur.js';
import { haltung } from './teile/haltung.js';
import { leuteBauen, umgebungLesen } from './teile/gehen.js';
import { raumBauen } from './teile/raum.js';
import { schmuckBauen, putzwagenBauen, RADPLATZ } from './teile/schmuck.js';
import { parkplatzBauen, schildBauen, reiheBauen, kabineBauen, waschtischBauen, autoBauen, schrankeBauen, detektorBauen, rotTeppichBauen, torMass, portalBauen, vipMass, vipEingangBauen, limousineBauen, gaestelisteBauen, buchsbaumBauen } from './teile/einrichtung.js';
import { fassadeBauen, GEHWEG } from './teile/fassade.js';

const TEMPO = 4.2; // Meter pro Sekunde
const GEHTEMPO = 2.3, RECHTS = 0.3; // so schnell gehen Menschen, und so weit rechts halten sie sich in der Tür
const ANDRANG = 26; // mehr Leute zeigt der Eingang nicht gleichzeitig, die übrigen kommen ungesehen herein
const FARBEN = [0x6a1ab0, 0xb01028, 0x1a4ab0, 0x0f7a4a, 0x8a6a10]; // Lack der Automaten
const UMRISS = [-0.55, -0.76, 0.55, 0.45]; // so viel Platz braucht ein Automat am Boden, in jeder Generation gleich
// Neue Generation: Die Automaten tauschen nacheinander, in Sekunden. warten: nach dem Betreten des Zimmers, damit man die alten noch sieht.
const WECHSEL = { abstand: 0.07, zusammen: 1.05, tausch: 0.15, dauer: 0.45, warten: 0.5 };
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const HANDY = { sonst: 1.2, schulden: 1.55 }; // so viel weiter weg steht die Kamera auf einem Handy. Vor dem Haus noch weiter, solange links davon Geldeintreiber stehen
const PENDEL = { winkel: 0.16, sekunden: 22 }; // so weit und so langsam schwenkt die Kamera nach links und rechts
// Raumansicht „Drehbar“ (Einstellungen): Einmal quer über das Bild gewischt dreht um jeBild (Radiant), danach läuft es noch kurz nach (schwung). Von draussen geht es nur bis draussen, sonst stünde man hinter dem Haus.
// Schräg gesehen ist ein Raum breiter, darum geht die Kamera dort zurück, höchstens um weiter: [sonst, auf dem Handy aufrecht]. folgt: so schnell ist sie dort, wo der Finger ist.
const DREHEN = { jeBild: 2.4, schwung: 0.16, draussen: 1.05, weiter: [0.12, 0.34], folgt: 12 };
const ZOOM = { von: 0.8, bis: 3, rad: 0.0015 }; // dort zoomen zwei Finger oder das Mausrad, so weit weg und so nah heran geht es. 1 = normal, rad: je Bildpunkt am Mausrad
const OBEN = new THREE.Vector3(0, 1, 0);
// Beim Selbstspielen: Von hier aus schaut die Kamera auf das Gerät, Tische sieht man eher vom Ende her, so füllen sie den schmalen Platz neben dem Fenster. Nirgends hängt dann eine Lampe davor (ein Test prüft es). fuellt: Anteil vom freien Platz
const NAH = { automat: new THREE.Vector3(0.25, 0.57, 0.78).normalize(), tisch: new THREE.Vector3(0.75, 0.6, 0.27).normalize(), fuellt: 0.94 };
export const WACHPLAETZE = [[1, 0.95, 2], [-1, 0.95, 2], [-1, 1.9, 2.6], [1, 1, 3.5], [-1, 1, 3.5]]; // Security am Eingang: Seite, neben dem Portal, vor der Mauer
export const BUSCH = (tor) => (tor.n < 5 ? 1 : 1.75); // so weit neben dem Portal stehen die Buchsbäume, bei den grossen neben den Säulen
const PUTZKNOEPFE = { hoechstens: 4, abstand: 1.3 }; // so viele schweben gleichzeitig über dem Dreck, und so viele Meter liegen sie mindestens auseinander
const FEIN = 1.75, GROB = 0.7; // Bildpunkte je CSS-Pixel, höchstens und mindestens. Dazwischen richtet es sich nach der Grafikkarte (schaerfe.js).
const KUERZESTES = 9; // Millisekunden je Bild: An 120- und 144-Hertz-Bildschirmen genügt jedes zweite, das spart die halbe Arbeit
const STIMMUNG = { himmel: [0xfff1d8, 0x4a2a22, 1.7], sonne: [0xffe2b4, 1.9], hintergrund: 0x141d33 }; // Licht auf dem Parkplatz, sonst bestimmt es der Stil des Zimmers oder die Fassade
const DRAUSSEN = [[1.2, 1.9], [1.2, 1.9], [1.25, 2.3], [1.25, 2.1], [1.34, 2.9], [1.44, 3.5]]; // Blick auf die Fassade je Grösse: [Abstand, Höhe der Bildmitte in Metern]
const EBEN = 12; // So viele Sekunden nach seiner Ankunft im Zimmer sieht man den Diamant-VIP noch hereinkommen
const EINZUG = 1.1; // Sekunden, in denen die neuen Wände aus dem Boden wachsen, wenn man vergrössert
const SCHILDLICHT = [3, 9, 12, 15, 18, 20]; // so hell strahlt das Schild, je mehr Werbung dazukam


// Wo die Limousine des Diamant-VIPs hält. Links davon braucht sie zwölf Meter, bis sie beim Wegfahren an einem parkierten Auto vorbei ist.
const haltX = ({ tor, vip }) => (vip ? vip.x + 0.4 : tor.tueren[Math.floor(tor.tueren.length / 2)].x + 1.2);
// Grundriss eines Zimmers. stellplaetze: [x, z, Blickrichtung x, z], bei Tischen sitzen die Gäste in Blickrichtung.
const ABSTAND = { parkplatz: 7.7, bar: 4.6, blackjack: 4.2, roulette: 5.4, poker: 5.4 };
export function grundriss(nr, { groesse, einheiten }, rang) {
  const { spiel, plaetze, id } = ZIMMER[nr], art = stil(id, groesse); // eimer: im Hinterzimmer tropft es dort von der Decke, immer an der Rückwand neben oder zwischen den Geräten
  if (spiel === 'eingang') { // ein Portal in der Fassade, das mit jedem Kauf grösser wird
    const tor = torMass(einheiten), tiefe = 11, vip = rang ? { ...vipMass(rang), x: tor.breite / 2 + 3.6 } : null; // rechts daneben der VIP-Eingang
    return { id, spiel, tor, vip, breite: Math.max(11, tor.breite + 7) + (vip ? 5 : 0), tiefe, stellplaetze: [[0, -tiefe / 2 + 0.12, 0, 1]] };
  }
  if (spiel === 'rennen') { // hinten die Bahn, vorne die Tribünen: die erste vor dem Ziel, weitere links und rechts davon
    const bahn = bahnmass(groesse), { breite, tiefe, vorne } = bahn, n = plaetze[groesse], nachRechts = Math.max(0, (n * TRIBUENE.breit - breite) / 2 + 2.85); // links brauchen Getränke und Pult Platz
    const orte = Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * TRIBUENE.breit + nachRechts).sort((a, b) => Math.abs(a) - Math.abs(b));
    return { id, spiel, stil: art, breite, tiefe, bahn, eimer: [breite / 2 - 1.1, -tiefe / 2 + 0.55], putzwagen: [breite / 2 - 0.85, -tiefe / 2 + 1.5, -1], stellplaetze: orte.map((x) => [x, vorne, 0, -1]) };
  }
  if (ABSTAND[spiel]) {
    if (spiel === 'parkplatz') { // rechts bleibt eine Fahrspur frei
      const reihen = plaetze[groesse] / 2, breite = 2 * ABSTAND.parkplatz + 4.2, tiefe = reihen * 6.2 + 4.5;
      return { id, spiel, breite, tiefe, stellplaetze: Array.from({ length: plaetze[groesse] }, (_, k) => [(k % 2 - 0.5) * ABSTAND.parkplatz - 1.7, -tiefe / 2 + 2.2 + Math.floor(k / 2) * 6.2, 0, 1]) };
    }
    const n = plaetze[groesse], spalten = Math.ceil(Math.sqrt(n)), reihen = Math.ceil(n / spalten);
    const breite = Math.max(11, spalten * ABSTAND[spiel] + 2.4), tiefe = reihen * 3.7 + 5.4 + (spiel === 'bar' ? 0.4 : 0);
    const stellplaetze = Array.from({ length: n }, (_, k) => [((k % spalten) - (spalten - 1) / 2) * ABSTAND[spiel], -tiefe / 2 + (spiel === 'bar' ? 2.5 : 2.3) + Math.floor(k / spalten) * 3.7, 0, 1]);
    return { id, spiel, stil: art, breite, tiefe, stellplaetze, gang: ABSTAND[spiel] / 2 + 0.1, eimer: [0, -tiefe / 2 + 0.42] };
  }
  // Automaten: erst die Rückwand von der Mitte aus, dann abwechselnd links und rechts
  const breite = 8.8 + groesse + (spiel === 'wc' ? 0.8 : 0), tiefe = 9 + groesse * 0.55, hinten = Math.floor((breite - 3.5) / 1.35), seite = Math.floor((tiefe - 7) / 1.5) + 1;
  return { id, spiel, stil: art, breite, tiefe, eimer: [-hinten * 0.675 - 0.46, -tiefe / 2 + 0.4], waschtisch: spiel === 'wc' ? [-breite / 2 + 2.6, tiefe / 2 - 1.85] : undefined, stellplaetze: [
    ...Array.from({ length: hinten }, (_, k) => (k - (hinten - 1) / 2) * 1.35).sort((a, b) => Math.abs(a) - Math.abs(b)).map((x) => [x, -tiefe / 2 + 0.7, 0, 1]),
    ...Array.from({ length: seite }, (_, k) => -tiefe / 2 + 2.75 + k * 1.5).flatMap((z) => [[-breite / 2 + 0.7, z, 1, 0], [breite / 2 - 0.7, z, -1, 0]]),
  ] };
}

// Ein Automat. aussehen: { generation, trabanten }. Beim Ausbauen wechselt nur das Modell (anziehen), Gast und Anzeige bleiben.
function automatBauen([x, z, dx, dz], farbe, spiel, aussehen) {
  const g = new THREE.Group(), tex = canvasTex(...LEINWAND, () => {}), schirm = new THREE.MeshBasicMaterial({ map: tex });
  g.position.set(x, 0, z);
  g.rotation.y = Math.atan2(-dx, -dz);
  g.userData.umriss = UMRISS;
  const a = {
    becher: [[x - dz * 0.675 + dx * 0.62, 0, z + dx * 0.675 + dz * 0.62]], // rechts vorne, zwischen zwei Geräten
    g, tex, walzen: [zufallssymbol(), zufallssymbol(), zufallssymbol()], zug: 0, gastId: null,
    sitze: [{ ort: new THREE.Vector3(x + dx * 1.2, 0, z + dz * 1.2), blick: Math.atan2(dx, dz) }], hebelArm: true,
    text: spiel === 'crash' ? 'Crash' : undefined, felder: spiel === 'mines' ? [] : undefined, gemalt: { zeile: 'frei', an: false },
    malen(o) {
      this.gemalt = o;
      anzeigeMalen(tex.image.getContext('2d'), this.modell.art, { walzen: this.walzen, text: this.text, felder: this.felder, ...o });
      tex.needsUpdate = true;
    },
    holen: (neu) => automatHolen({ ...neu, farbe, spiel }),
    anziehen(m) {
      if (this.modell) g.remove(this.modell.g);
      this.modell = m;
      m.anzeige.material = schirm;
      this.hebel = m.hebel;
      this.hoehe = Math.min(2.75, m.hoehe + 0.2);
      g.add(m.g);
      this.malen(this.gemalt);
    },
    wegraeumen() { tex.dispose(); schirm.dispose(); },
  };
  a.anziehen(a.holen(aussehen));
  return a;
}

function kabineAufstellen([x, z, dx, dz]) {
  const { g, lampe } = kabineBauen();
  lampe.userData.eigen = true; // eigene Farbe je Kabine
  g.position.set(x, 0, z);
  g.rotation.y = Math.atan2(dx, dz);
  const mitte = new THREE.Vector3(x, 0, z), davor = new THREE.Vector3(x + dx * 1.3, 0, z + dz * 1.3);
  return { g, lampe, hoehe: 2.4, zug: 0, malen() {}, sitze: [{ ort: mitte, blick: Math.atan2(-dx, -dz), weg: [davor], ruhig: true }] };
}

// Gangster im Nadelstreifenanzug mit Hut, Zigarre und Tommy Gun oder Schläger
const geldeintreiberBauen = (n) => figurHolen(GELDEINTREIBER[n % GELDEINTREIBER.length]);
// Der äusserst seltene Diamant-Gast: weiss und eisblau, mit Krone und Umhang
const diaBauen = () => figurHolen(DIAMANT);
// Seine Leibwächter, n = 0 bis 3: dunkler Anzug, Sonnenbrille, Knopf im Ohr, Waffe vor der Brust
const leibwaechterBauen = (n) => figurHolen(LEIBWAECHTER[n % LEIBWAECHTER.length]);
// Türsteher neben dem VIP-Eingang: angezogen wie die Leibwächter, aber ohne Waffe
const TUERSTEHER = LEIBWAECHTER.slice(0, 2).map((o) => ({ ...o, rolle: 'security', waffe: undefined }));

// Was das Personal trägt: erst das T-Shirt vom Haus, ab 3 Weste und Fliege, ganz am Schluss Gold
const KLEIDER = ['aushilfe', 'croupier', 'gala'], kleiderstufe = (personal) => (personal < 3 ? 0 : personal < 12 ? 1 : 2);

// Spieltische wechseln beim Ausbauen ihr Modell wie die Automaten. Croupier, Gäste und Getränke bleiben, wo sie sind, darum ist der Umriss immer gleich.
const TURMRUHE = 0.8, tischfelder = {}; // so viele Sekunden steht der Turm mit den letzten Zahlen mindestens still
const felderVon = (spiel) => (tischfelder[spiel] ??= Array.from({ length: 45 * 45 }, (_, k) => [(k % 45 - 22) / 10, (Math.floor(k / 45) - 22) / 10]).filter(([x, z]) => imUmriss(spiel, x, z, 0.05))); // dort geht niemand hindurch
function tischmodell(g, spiel) {
  const zahlen = []; // was an diesem Tisch zuletzt gefallen ist, das neueste vorne
  let turm = null, neu = false, ruhe = 0;
  g.userData.felder = felderVon(spiel);
  return {
    ringe: spiel === 'blackjack' ? [[0, 0.5]] : [[-0.9, 0], [0.9, 0]], // hier leuchtet es beim Wechsel
    holen: (aussehen) => tischHolen({ ...aussehen, spiel }),
    anziehen(m) {
      if (this.modell) g.remove(this.modell.g);
      if (m.dreht) m.dreht.rotation.y = this.dreht?.rotation.y ?? 0; // das Rad dreht weiter, wo es war
      this.modell = m;
      this.dreht = m.dreht;
      g.add(m.g);
      if (!m.tafel) return;
      turm ??= new THREE.MeshBasicMaterial({ map: canvasTex(...TURM, () => {}), toneMapped: false });
      m.tafel.material = turm;
      neu = true;
      ruhe = 0;
    },
    gefallen(zahl) { zahlen.unshift(zahl); zahlen.length = Math.min(zahlen.length, 7); neu = true; },
    anschreiben(dt) {
      ruhe -= dt;
      if (!neu || !this.modell.tafel || ruhe > 0) return;
      neu = false;
      ruhe = TURMRUHE;
      turmMalen(turm.map.image.getContext('2d'), this.modell.generation, zahlen);
      turm.map.needsUpdate = true;
    },
    wegraeumen() { turm?.map.dispose(); turm?.dispose(); },
  };
}
// Spieltisch, Theke oder Parkreihe mit den Plätzen der Gäste
function tischAufstellen([x, z], spiel, nr, spur, aussehen) {
  const mass = TISCHMASS[spiel], { g, sitze, becher = [], croupier } = mass ? { g: new THREE.Group(), ...mass } : reiheBauen(spiel);
  g.position.set(x, 0, z);
  const gang = ABSTAND[spiel] / 2 + 0.1;
  const tisch = {
    g, hoehe: 2.1, zug: 0, malen() {}, becher: becher.map(([bx, y, bz]) => [x + bx, y, z + bz]), mitarbeiter: null,
    // Croupier oder Barkeeper in der Kleidung dieser Stufe
    einkleiden(stufe) {
      if (!croupier || this.kleidung === stufe) return;
      this.kleidung = stufe;
      const alte = this.mitarbeiter?.g, c = figurHolen(FIG_PERSONAL[KLEIDER[stufe]][nr % 3]);
      alte?.removeFromParent();
      c.position.set(croupier[0], 0, croupier[1]);
      c.rotation.y = Math.PI;
      g.add(c);
      this.mitarbeiter = { g: c, gelenke: gelenkeVon(c), tisch: this };
    },
    sitze: sitze.map(([sx, sz]) => {
      const ort = new THREE.Vector3(x + sx, 0, z + sz);
      if (spiel === 'parkplatz') return { ort, blick: 0, weg: [new THREE.Vector3(spur, 0, z + 3.3), new THREE.Vector3(x + sx, 0, z + 3.3)], ruhig: true };
      const seite = x + (sx < 0 ? -gang : gang);
      return { ort, blick: Math.atan2(sx * 0.6, sz), weg: [new THREE.Vector3(seite, 0, z + 2.05)], gang: true };
    }),
  };
  if (mass) Object.assign(tisch, tischmodell(g, spiel));
  tisch.anziehen?.(tisch.holen(aussehen));
  return tisch;
}

// Tribüne beim Pferderennen. Alle schauen auf dieselbe Bahn, die hintere Reihe steht eine Stufe höher, nach vorne geht es zwischen zwei Podesten hindurch.
function tribueneAufstellen([x, z], aussehen) {
  const g = new THREE.Group(), p = (px, pz) => new THREE.Vector3(x + px, 0, z + pz), hinten = 3.1, { gang } = TRIBUENE;
  g.position.set(x, 0, z);
  g.userData.felder = Array.from({ length: 24 }, (_, i) => [-1.15 + i * 0.1, 0.2]); // im Weg steht nur die Ablage vorne, aufs Podest steigt man
  const tribuene = {
    g, hoehe: 2.4, zug: 0, malen() {}, becher: TRIBUENE.becher.map(([bx, y, bz]) => [x + bx, y, z + bz]),
    holen: tribueneHolen,
    anziehen(m) { if (this.modell) g.remove(this.modell.g); this.modell = m; g.add(m.g); },
    sitze: TRIBUENE.sitze.map(([sx, sz]) => ({ ort: p(sx, sz), blick: 0, tribuene: true, weg: sz < 1 ? [p(gang, hinten), p(gang, 1.26)] : [p(sx, hinten)] })),
  };
  tribuene.anziehen(tribueneHolen(aussehen));
  return tribuene;
}

// Formen, die nur für dieses Zimmer entstehen, werden beim Umbau wieder frei (freigeben). Nie für Kopien von Vorlagen.
const nurHier = (o) => { o.traverse((n) => { if (n.isMesh) n.userData.form = true; }); return o; };
// Das Portal mit seinen Türen. Gäste kommen davor auf dem Gehweg an und gehen dann durch ihre Tür in die Halle dahinter.
function eingangBauen([, z], { tor, vip }) {
  const { g, tueren } = portalBauen(tor.n), detektor = new THREE.Group(), teppich = nurHier(rotTeppichBauen(tor.teppich));
  g.position.z = z;
  for (const t of tueren) { // die VIP-Tür kommt erst später dazu und hat keinen Detektor
    const dreht = t.art === 'dreh', d = nurHier(detektorBauen(dreht ? 1.3 : t.breite - 0.04));
    d.position.set(t.x, 0, dreht ? t.radius + 0.95 : 1.9);
    detektor.add(d);
    t.z = z;
  }
  g.add(detektor, teppich);
  const punkt = (x, dz) => new THREE.Vector3(x, 0, z + dz);
  for (const t of tueren) if (t.art === 'dreh') { // hier stehen sie an, vorne zuerst
    const breit = tor.tueren.length > 1 ? [0, 0.85] : [0, 0.85, 1.7];
    t.reihe = [0, 1, 2].flatMap((r) => (r % 2 ? breit.slice(1).map((x) => x - 0.42) : breit).map((x) => ({ ort: punkt(t.x + x, tor.vorn + r * 0.85), f: null })));
  }
  let vipSitze;
  if (vip) { // eigene Tür mit violettem Teppich
    const { g: vg, tuer } = vipEingangBauen(vip.rang), laeufer = nurHier(rotTeppichBauen(vip.breite / 2, 0x5a2a86));
    vg.position.x = laeufer.position.x = tuer.x = vip.x;
    g.add(vg, laeufer);
    tueren.push(tuer);
    vipSitze = Array.from({ length: 6 }, (_, k) => ({ ort: punkt(vip.x + 0.38, 2.1 + k * 0.85), blick: 0, weg: [punkt(vip.x + 0.38, 7)], ende: [punkt(vip.x + 0.38, -2.8)], ruhig: true, tuer })); // rechts hinein, links hinaus
  }
  return {
    g, detektor, teppich, tueren, vipSitze, raus: tor.raus.map(({ tuer, x }) => ({ tuer: tueren[tuer], x })), vipRaus: vip && { tuer: tueren.at(-1), x: vip.x - 0.4 }, hoehe: 2.1, zug: 0, malen() {},
    sitze: tor.rein.map(({ tuer, x, dz }) => {
      const t = tueren[tuer];
      return { ort: punkt(x, tor.vorn + dz), blick: 0, weg: [punkt(x, tor.vorn + 2.6)], ende: t.art === 'dreh' ? [punkt(t.x, t.radius + 0.5)] : [punkt(x, -3.1)], ruhig: true, tuer: t };
    }),
  };
}

const vipBauen = (id) => figurHolen(VIPS[id % VIPS.length]);
const autoVorlagen = [];
function autoHolen(id) {
  const n = id % 32;
  autoVorlagen[n] ??= autoBauen(n);
  return autoVorlagen[n].clone();
}
const gastBauen = (id) => figurHolen(GAESTE[id % GAESTE.length]);

const texte = new Map();
function schwebetext(text) {
  if (!texte.has(text)) {
    if (texte.size > 60) { // alte Beträge kommen nach einem Ausbau nicht wieder
      for (const m of texte.values()) { m.map.dispose(); m.dispose(); }
      texte.clear();
    }
    texte.set(text, new THREE.SpriteMaterial({ depthTest: false, map: canvasTex(256, 96, (c) => {
      c.font = `bold ${Math.min(64, Math.floor(420 / text.length))}px "Trebuchet MS", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 10; c.strokeStyle = '#2a1204'; c.strokeText(text, 128, 48); c.fillStyle = '#ffdf8f'; c.fillText(text, 128, 48);
    }) }));
  }
  const s = new THREE.Sprite(texte.get(text));
  s.scale.set(1.15, 0.43, 1);
  s.renderOrder = 5;
  return s;
}

const bilanz = (g) => `${g.bilanz > 0 ? '+' : ''}${zahl(g.bilanz)}`;

export function halleBauen(behaelter) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); // wirft ohne 3D-Unterstützung, main.js nimmt dann 2D
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const leinwand = renderer.domElement;
  leinwand.setAttribute('role', 'img');
  leinwand.setAttribute('aria-label', 'Zimmer mit Gästen');
  behaelter.append(leinwand);

  const szene = new THREE.Scene();
  szene.background = new THREE.Color(0x0b1512);
  const himmel = new THREE.HemisphereLight(), sonne = new THREE.DirectionalLight();
  sonne.position.set(-4, 9, 8);
  szene.add(himmel, sonne);
  const schildlicht = new THREE.PointLight(0xffa040, 0, 9, 1.4);
  schildlicht.position.set(0, 3.4, -4.2);
  szene.add(schildlicht);

  // Alles, was zum angezeigten Zimmer gehört. Beim Wechseln oder Vergrössern wird es neu gebaut.
  let bau = null, gebaut = '';
  let aussehen = null, leuchtuhr = 0; // welche Generation die Automaten oder Tische hier zeigen (null = Zimmer ohne), Uhr aller Lichter
  let betreten = false; // das Zimmer wurde gerade erst gezeigt, und seither hat man es noch nicht im Hellen gesehen
  let gesehen = [], gezeichnet = null; // Aussehen je Zimmer, als man es zuletzt sah oder das Spiel begann, und der Spielstand dazu. Was im Büro dazukam, sieht man so beim nächsten Besuch entstehen.
  const funken = funkenBauen(), schatten = schattenBauen();
  szene.add(funken.g, schatten.netz);
  let schmutz = null, dreckig = 0; // Flecken und Müll in diesem Zimmer, und wie viel davon da sein soll (0 bis 1)
  let empfang, buesche, eintreiber = [], schulden = 0, team, automaten = [], rennbahn = null, tuer, treffpunkt, personalplaetze;
  const geraete = () => (rennbahn ? [...automaten, rennbahn] : automaten); // alles, was beim Ausbauen sein Modell wechselt
  let gross = 0, huelle = null, fassade = null, einzug = null; // gezeigte Grösse, Boden, Wände und Licht dazu (raum.js) oder das Haus von aussen (fassade.js), und wie weit neue Wände schon gewachsen sind
  let zier = null, zierDa = '', zierListe = [], bandzeit = 0; // Werbung, Getränke und was sonst dazukam (schmuck.js)
  const putzknoepfe = []; // { el, k: Nummer der Stelle in schmutz, ort: [x, z] }
  let putzbar = false;
  let drinnen = [], rausNr = 0; // Personen, die nach Hause gehen und gleich herauskommen
  let auftritt = null, fokus = null, parkend = null; // Ankunft des Diamant-VIPs, Nahblick darauf, geparkte VIP-Limousine
  const kamera = new THREE.PerspectiveCamera(42, 1, 0.1, 140);
  const ANSICHT = { ort: new THREE.Vector3(0, 7.6, 12.2), ziel: new THREE.Vector3(0, 0.7, -0.4) };
  const blick = ANSICHT.ziel.clone(); // dahin schaut die Kamera
  let pendelzeit = 0;
  let ansicht = 'pendelt', winkel = 0, gedreht = 0, hand = null, gewischt = false, raumId = ''; // Raumansicht: 'pendelt', 'fest' oder 'drehbar', von wo die Kamera schaut (0 = von vorne), wohin man gedreht hat, der Finger auf dem Bild
  let zoom = 1, gezoomt = 1; const mitte = new THREE.Vector3(), verschoben = new THREE.Vector3(); // wie nah und wie weit neben der Raummitte: jetzt und wohin es soll
  // Wo die Kamera steht, wenn sie den Raum aus diesem Winkel zeigt. Beim Pendeln bleibt der Abstand gleich.
  const standort = (w, v, z = zoom, m = mitte) => v.copy(ANSICHT.ort).sub(ANSICHT.ziel).multiplyScalar((1 + DREHEN.weiter[Number(hochkant() && !masse[2])] * Math.max(0, Math.abs(Math.sin(2 * w)) - 0.35) / 0.65) / z).applyAxisAngle(OBEN, w).add(ANSICHT.ziel).add(m);
  const normalstellen = () => { gedreht = 0; gezoomt = 1; verschoben.set(0, 0, 0); }, ankommen = () => { winkel = gedreht; zoom = gezoomt; mitte.copy(verschoben); }; // von vorne und normal weit weg, und gleich dort, wo es hin soll
  const versatz = new THREE.Vector2(), verdeckt = new THREE.Vector2(); // versatz: Pixel, um die die Mitte nach links und nach oben rückt. verdeckt: so viele Pixel verdeckt „Ausbauen“ rechts oder unten

  const figuren = new Map(); // Gast-ID -> Figur
  let leute = null, umgebung = -1, gastgeberin = null; // wer wo geht (gehen.js), wie viele Dinge beim letzten Ablesen im Raum standen, Dame am Empfang
  const personal = [], tuersteher = [];
  const texteInLuft = [];
  let flug = null, nah = null, nachbau = false, steht = false; // nah: Beim Selbstspielen schaut die Kamera nur auf das erste Gerät, siehe nahansicht

  // sitz: Nummer des Gästeplatzes im Zimmer -> Automat oder Tisch und Stuhl
  const sitzFinden = ({ platz, vip }) => {
    if (vip && automaten[0].vipSitze) return { a: automaten[0], sitz: automaten[0].vipSitze[platz % 6] }; // am VIP-Eingang
    const je = automaten[0].sitze.length, a = automaten[Math.floor(platz / je)];
    return a && { a, sitz: a.sitze[platz % je] };
  };

  // Was nur für dieses Zimmer gebaut wurde, von der Grafikkarte nehmen. eigen: auch Stoff und Bilder, form: nur die Form
  function freigeben(o) {
    if (o.userData.eigen) { o.geometry.dispose(); o.material.map?.dispose(); o.material.emissiveMap?.dispose(); o.material.dispose(); } else if (o.userData.form) o.geometry.dispose();
  }
  // Räumt das bisherige Zimmer weg und legt eine leere Gruppe für das nächste an.
  function neuerBau() {
    if (bau) {
      szene.remove(bau);
      bau.traverse((o) => { o.skeleton?.dispose(); freigeben(o); });
      alteFreigeben(true);
      for (const a of [...geraete(), zier]) a?.wegraeumen?.();
      funken.leeren();
      schmutzWeg();
    }
    for (const f of figuren.values()) szene.remove(f.g);
    figuren.clear();
    for (const x of texteInLuft.splice(0)) szene.remove(x.t);
    bau = new THREE.Group();
    szene.add(bau);
    automaten = [];
    rennbahn = null;
    personal.length = tuersteher.length = 0;
    putzbar = false;
    eintreiber = [];
    huelle = fassade = einzug = zier = null;
    zierDa = '';
    zierListe = [];
    auftritt = fokus = parkend = null;
    drinnen = [];
  }

  // So weit weg, dass Schild und Wände zwischen den Anzeigen Platz haben. Auf breiten Bildschirmen darf ein breites Zimmer mehr vom Bild füllen. In schmalen Fenstern neben „Ausbauen“ ragt es lieber etwas hinaus, als winzig zu werden.
  let masse = [13, 11.5, 0, 0]; // Breite, Tiefe, von aussen gesehen (Grösse des Eingangs, sonst 0), Mitte des Bildes
  const hochkant = () => behaelter.clientWidth < behaelter.clientHeight * 0.75; // Handy: Dort geht die Kamera weiter weg, sonst ragt der Raum links und rechts hinaus
  function abstandSetzen() {
    const [W, D, aussen, x] = masse, aspekt = (behaelter.clientWidth - verdeckt.x) / behaelter.clientHeight, breite = verdeckt.x ? Math.max(8, 13 * aspekt / 1.5) : 13 * Math.min(1.25, Math.max(1, aspekt / 1.35));
    const [mindestens, hoch] = DRAUSSEN[aussen - 1] ?? [], k = aussen ? Math.max(mindestens, (W / breite) * 1.1) : Math.max(W / breite, D / 11.5) * (verdeckt.x ? 1.4 : verdeckt.y ? 1.5 : 1.32) * (rennbahn ? 0.92 : 1), handy = hochkant() && !auftritt, links = handy && aussen && schulden, weg = k * (links ? HANDY.schulden : handy ? HANDY.sonst : 1); // beim Rennen will man nah dran sein, und wenn der Diamant-VIP kommt oder geht, ist auf dem Handy nichts im Weg
    ANSICHT.ort.set(x - (links ? 1.7 : 0), 7.6 * weg, 12.2 * weg);
    ANSICHT.ziel.set(x - (links ? 1.7 : 0), hoch ?? 0.7, -0.4);
  }

  function ansichtSetzen(W, D, aussen, x, id) { // x: Mitte des Bildes
    masse = [W, D, aussen, x];
    if (id !== raumId) { raumId = id; normalstellen(); } // jeder Raum beginnt von vorne und normal weit weg, beim Vergrössern bleibt er so stehen
    ankommen();
    abstandSetzen();
    if (flug) { versatz.copy(flug.versatz); flug = null; ausschnittSetzen(); } // mitten im Flug neu gebaut: gleich am Ziel
    pendelzeit = 0;
    standort(winkel, kamera.position);
    blick.copy(ANSICHT.ziel).add(mitte);
    kamera.lookAt(blick);
  }

  // Boden, Wände und Licht im Stil dieser Grösse. Kommt später das Glücksrad an die linke Wand, wird nur diese Hülle neu gebaut, alles andere bleibt stehen.
  function huelleBauen({ breite, tiefe, id, stil: art, eimer, waschtisch }, rad) {
    if (huelle) { bau.remove(huelle.g); huelle.g.traverse(freigeben); }
    huelle = raumBauen({ breite, tiefe, hoehe: 4.4, tuerZ: tuer.z, id, stil: art, eimer, platz: [...(rad ? [[tiefe * RADPLATZ, 0.95]] : []), ...(waschtisch ? [[tiefe / 2 - waschtisch[1], 1.1]] : [])] });
    huelle.rad = rad;
    huelle.g.userData.durchlaessig = true; // für gehen.js: steht nichts im Weg
    huelle.bewegen(leuchtuhr);
    bau.add(huelle.g);
    stimmungSetzen(huelle);
  }
  const waende = () => huelle?.g ?? fassade.haus; // was beim Vergrössern aus dem Boden wächst
  function stimmungSetzen(o) {
    himmel.color.setHex(o.himmel[0]); himmel.groundColor.setHex(o.himmel[1]); himmel.intensity = o.himmel[2];
    sonne.color.setHex(o.sonne[0]); sonne.intensity = o.sonne[1];
    szene.background.setHex(o.hintergrund);
  }

  function umbauen(s) {
    const plan = grundriss(s.aktuell, s.zimmer[s.aktuell], vipRang(s)), { breite: W, tiefe: D, spiel, vip } = plan;
    neuerBau();
    tuer = new THREE.Vector3(W / 2 - 0.4, 0, D / 2 - 2.4);
    treffpunkt = new THREE.Vector3(W / 2 - 3.2, 0, D / 2 - 2.9);
    if (spiel === 'parkplatz') {
      tuer.set(W / 2 - 1.7, 0, D / 2 + 3);
      treffpunkt.set(W / 2 - 1.7, 0, D / 2 - 1);
    }
    if (spiel === 'rennen') treffpunkt.set(W / 2 - 1.35, 0, D / 2 - 0.9); // hinter den Tribünen
    empfang = null;
    buesche = null;
    if (spiel === 'eingang') { // von aussen: Gäste kommen auf dem Gehweg von rechts
      const vorne = -D / 2 + GEHWEG;
      tuer.set(W / 2 + 3.5, 0, vorne - 1.1);
      treffpunkt.set(W / 2 - 0.5, 0, vorne - 1.1);
      empfang = nurHier(gaestelisteBauen());
      empfang.position.set(vip ? vip.x + vip.breite / 2 + 1.15 : W / 2 - 0.7, 0, -D / 2 + (vip ? 2.5 : 3));
      const dame = figurHolen(FIG_PERSONAL.croupier[1]);
      dame.position.z = -0.65;
      dame.rotation.y = Math.PI;
      empfang.add(dame);
      buesche = new THREE.Group();
      for (const s of [-1, 1]) { const b = nurHier(buchsbaumBauen()); b.position.set(s * (plan.tor.breite / 2 + BUSCH(plan.tor)), 0, -D / 2 + 0.75); buesche.add(b); }
    }
    personalplaetze = spiel === 'eingang' ? WACHPLAETZE.map(([s, dx, dz]) => [s * (plan.tor.breite / 2 + dx), -D / 2 + dz, Math.PI]) : [[spiel === 'parkplatz' ? -W / 2 + 2.5 : -W / 2 + 0.5, D / 2 - 2.7, -Math.PI / 2], [-W / 2 + 0.8, -D / 2 + 0.95, -2.36], [W / 2 - 0.5, D / 2 - 0.95, Math.PI / 2], [spiel === 'parkplatz' ? -W / 2 + 3.4 : -W / 2 + 0.5, D / 2 - 1.7, -Math.PI / 2], [-W / 2 + 0.5, D / 2 - 0.75, -Math.PI / 2]];
    const aussen = spiel === 'eingang';
    schulden = RATEN.length - s.raten; // so viele Geldeintreiber stehen vor dem Haus
    schildlicht.position.set(0, 3.4, -D / 2 + 1.5);
    if (aussen) {
      fassade = fassadeBauen({ ...plan, spiele: s.spiele });
      fassade.bewegen(leuchtuhr);
      bau.add(fassade.g);
      stimmungSetzen(fassade);
    } else if (spiel === 'parkplatz') {
      const raum = parkplatzBauen({ breite: W, tiefe: D, hoehe: 4.4 }), schild = schildBauen(ZIMMER[s.aktuell].name.toUpperCase());
      for (const o of [...raum.children, schild]) if (o.isMesh) o.userData.eigen = true; // nur für dieses Zimmer gebaut, wird danach freigegeben
      nurHier(raum);
      schild.position.set(0, 3.75, -D / 2 + 0.06);
      bau.add(raum, schild);
      stimmungSetzen(STIMMUNG);
    } else huelleBauen(plan, schmuck(plan.id, s.zimmer[s.aktuell].stufen).includes('gluecksrad'));
    if (aussen) { // ein Auto am Strassenrand
      const auto = autoHolen(3);
      auto.name = 'Taxi';
      auto.position.set(Math.min(-W / 2 + 0.5, haltX(plan) - 12), -0.14, -D / 2 + GEHWEG + 1.15);
      auto.rotation.y = Math.PI / 2;
      bau.add(auto);
      if (vip?.rang > 1) for (const s of [-1, 1]) { // Türsteher neben der VIP-Tür
        const t = figurHolen(TUERSTEHER[s > 0 ? 1 : 0]);
        tuersteher.push({ g: t, gelenke: gelenkeVon(t) });
        t.position.set(vip.x + s * (vip.breite / 2 + 0.72), 0, -D / 2 + 1.35);
        t.rotation.y = Math.PI;
        bau.add(t);
      }
      if (vip?.rang > 3) {
        parkend = limousineBauen();
        bau.add(parkend);
        autoStellen(parkend, vip.x + 0.4, -D / 2 + GEHWEG + 1.25, 0);
      }
    }
    const extra = spiel === 'wc' ? waschtischBauen() : spiel === 'parkplatz' ? schrankeBauen() : null;
    if (extra) nurHier(extra);
    extra?.position.set(spiel === 'parkplatz' ? -W / 2 + 1.2 : -W / 2 + 2.6, 0, D / 2 - 1.85);
    team = new THREE.Group();
    bau.add(team);
    if (extra) bau.add(extra);
    if (empfang) bau.add(empfang, buesche);
    const neu = aussehenVon(s), alt = gesehen[s.aktuell];
    aussehen = alt?.generation < neu?.generation ? alt : neu;
    if (spiel === 'rennen') bahnAufstellen(plan);
    ansichtSetzen(W, D, aussen ? plan.tor.n : 0, vip ? 1.9 : 0, plan.id);
    return plan;
  }
  let plan = null;

  // ---- Aussehen der Automaten und Tische: beim Bau des Zimmers gleich richtig, beim Ausbauen wechseln sie sichtbar ----
  const aussehenVon = (s, i = s.aktuell) => { const { id } = ZIMMER[i], { stufen } = s.zimmer[i], g = generation(id, stufen); return g === null ? null : { generation: g, trabanten: trabanten(id, stufen) }; };
  function aussehenAbgleichen(s) {
    const neu = aussehenVon(s), alt = aussehen;
    gesehen[s.aktuell] = neu;
    if (neu.generation === alt.generation && neu.trabanten === alt.trabanten) return;
    aussehen = neu;
    const alle = geraete(), schritt = Math.min(WECHSEL.abstand, WECHSEL.zusammen / alle.length), gross = neu.generation > alt.generation;
    const zurueck = !gross && (neu.generation < alt.generation || neu.trabanten < alt.trabanten); // alles zurückgesetzt
    alle.forEach((a, i) => {
      const modell = a.holen(neu); // jetzt gleich für alle, sonst stockt mitten im Wechsel das Bild
      a.modell.dehnen(1, 1); // falls der vorige Wechsel noch läuft
      a.wechsel = zurueck || ruhig.matches ? null : { t: -i * schritt - (betreten ? WECHSEL.warten : 0), gross, modell };
      if (!a.wechsel) umziehen(a, modell); else if (!i || a === rennbahn) renderer.compile(modell.g, kamera, szene); // damit das erste Bild danach nicht stockt
    });
    alteFreigeben();
  }
  // Ein gemaltes Bild gehört allen Geräten einer Generation gemeinsam. Von der Grafikkarte kommt es erst, wenn das letzte gewechselt hat. Wird es wieder gebraucht, lädt Three.js es von selbst neu.
  const alteBilder = new Set(), bilderVon = (a, tun) => a.modell?.g.traverse((o) => { if (o.material?.map) tun(o.material.map); });
  function alteFreigeben(alle = false) { // alle: Das Zimmer wird abgeräumt
    const da = geraete();
    if (!alle && da.some((a) => a.wechsel)) return;
    for (const a of da) bilderVon(a, (b) => (alle ? alteBilder.add(b) : alteBilder.delete(b)));
    for (const b of alteBilder) b.dispose();
    alteBilder.clear();
  }
  function umziehen(a, modell) {
    bilderVon(a, (b) => alteBilder.add(b));
    a.anziehen(modell);
    if (nah && a === automaten[0]) nahFliegen();
  }
  // Das alte Modell duckt sich hinter dem Lichtring, das neue springt heraus. Ohne modell: gerade gekauft, vorher stand dort nichts.
  function wechselBewegen(a, dt) {
    const w = a.wechsel, { x, z } = a.g.position, { tausch, dauer } = WECHSEL;
    w.t += dt;
    if (w.t < 0) return;
    if (!w.los) { w.los = true; for (const [dx, dz] of a.ringe ?? [[0, 0]]) funken.zuenden(x + dx, z + dz, a.modell.hoehe, GLANZ[aussehen.generation], w.gross); }
    if (w.t >= (w.gross ? tausch : 0) && !w.da) { w.da = true; if (w.modell) umziehen(a, w.modell); }
    if (w.t >= dauer || !w.gross) { a.modell.dehnen(1, 1); a.wechsel = null; alteFreigeben(); return; }
    const u = (w.t - tausch) / (dauer - tausch), feder = Math.exp(-5 * u) * Math.cos(8 * u);
    if (u < 0) a.modell.dehnen(...(w.modell ? [1 - 0.1 * (1 + u), 1 - 0.35 * (1 + u) ** 2] : [0.01, 0.01])); else a.modell.dehnen(1 + 0.14 * feder, 1 - 0.5 * feder);
  }

  // ---- Pferderennen: Bahn und Tiere (rennbahn.js), die Leute auf den Tribünen schauen dem führenden Tier nach und jubeln ----
  function bahnAufstellen({ bahn }) {
    rennbahn = rennbahnBauen(bahn);
    rennbahn.anziehen(rennbahn.holen(aussehen));
    rennbahn.g.userData.felder = bahn.felder(); // niemand geht über die Bahn
    rennbahn.beimSieg = (tier, x, z) => { if (!ruhig.matches && !nah) for (const s of [-1, 1]) funken.zuenden(x, z + s * bahn.breit * 0.4, 2.6, RENNEN.farben[tier], false); };
    bau.add(rennbahn.g);
  }
  const meinTier = ({ mass }) => new THREE.Vector3(rennbahn.eigenes[0], 1.05 * mass, rennbahn.eigenes[1]);
  const rennplatz = ({ mass, vorne }) => new THREE.Vector3(0, 4.4 + 0.5 * mass, vorne + 3.4 + 1.6 * mass); // wie beim Fernsehen: über den Köpfen, von dort schwenkt sie mit dem eigenen Tier mit
  function rennenVerfolgen(dt) {
    blick.lerp(meinTier(plan.bahn), 1 - Math.exp(-dt * 9)); // straff, denn neben dem Fenster ist nur ein schmaler Streifen frei
    kamera.position.copy(rennplatz(plan.bahn));
    kamera.lookAt(blick);
  }
  const aufPodest = (x, z) => (rennbahn ? automaten.reduce((hoch, { g: { position: o } }) => Math.max(hoch, podesthoehe(x - o.x, z - o.z)), 0) : 0);
  function zuschauen(f) { // der Körper dreht sich nur wenig mit, den Rest macht der Kopf
    const { x, z } = f.g.position, [vx, vz] = rennbahn.vorne, w = Math.max(-1.2, Math.min(1.2, Math.atan2(x - vx, z - vz)));
    f.blick = Math.max(-0.4, Math.min(0.4, w));
    f.schaut = w - f.blick;
    f.mut ??= 0.12 + Math.random() * 0.7;
    f.jubelt = !ruhig.matches && (rennbahn.spannung > f.mut || f.jubelBis > leuchtuhr);
  }

  function figurSchicken(f, ...punkte) {
    f.weg = punkte.map((p) => p.clone());
    if (ruhig.matches) { f.g.position.copy(f.weg.at(-1)); f.weg = []; }
  }

  // Bei Tischen führt der Weg vorne durch den Gang und dann zwischen den Tischen hindurch.
  const gangWeg = (sitz) => (sitz?.weg ? [...(sitz.gang ? [new THREE.Vector3(sitz.weg[0].x, 0, plan.tiefe / 2 - 2.9)] : []), ...sitz.weg] : []);

  // Vor der Drehtür steht man länger an, als das Spiel es weiss. Darum bekommt dort jeder seinen eigenen Platz in der Schlange.
  const reihenplatz = (t) => t.reihe.find((r) => !r.f || r.f.sitz?.tuer !== t || !['bereit', undefined, null].includes(r.f.tuergang) || ![...figuren.values()].includes(r.f));
  function gaesteAbgleichen(s) {
    let warteplatz = 0;
    const da = new Set();
    for (const gast of s.zimmer[s.aktuell].gaeste) {
      da.add(gast.id);
      const platz = gast.platz < 0 ? `w${warteplatz}` : `a${gast.platz}`;
      let f = figuren.get(gast.id);
      if (f?.geht) { f.geht = false; f.platz = f.tuergang = null; } // nach dem Zurücksetzen beginnen die Nummern neu
      const p = gast.platz < 0 ? null : sitzFinden(gast), dreht = p?.sitz.tuer?.art === 'dreh';
      if (!f && plan.spiel === 'eingang' && (figuren.size >= ANDRANG || (dreht && !reihenplatz(p.sitz.tuer)))) continue;
      if (!f) {
        const auto = plan.spiel === 'parkplatz', g = auto ? autoHolen(gast.id) : gast.dia ? diaBauen() : (gast.person?.vip ?? gast.vip ? vipBauen : gastBauen)(gast.person?.id ?? gast.id);
        g.position.copy(tuer);
        if (plan.spiel === 'eingang') g.position.z -= (gast.id % 3) * 0.7;
        f = { g, gelenke: auto ? null : gelenkeVon(g), weg: [], platz: null, automat: null, geht: false, kommt: true, dia: !!gast.dia };
        figuren.set(gast.id, f);
        szene.add(g);
        if (gast.dia) for (const n of [0, 1, 2, 3]) begleiterBauen(f, n); // dieselben vier Leibwächter wie am Eingang
      }
      if (f.platz !== platz) {
        const neu = f.platz === null, reihe = dreht && reihenplatz(p.sitz.tuer);
        if (dreht && !reihe) { // die Schlange ist voll, da dreht er wieder um
          figuren.delete(gast.id);
          figuren.set(`weg${rausNr++}`, Object.assign(f, { geht: true, sitz: null, automat: null }));
          figurSchicken(f, treffpunkt, tuer);
          continue;
        }
        f.platz = platz;
        f.automat = p?.a ?? null;
        f.sitz = p?.sitz ?? null;
        if (reihe) { reihe.f = f; f.sitz = { ...p.sitz, ort: reihe.ort }; }
        const ziel = p ? f.sitz.ort : plan.spiel === 'parkplatz' ? new THREE.Vector3(plan.breite / 2 - 5 - warteplatz * 2.3, 0, plan.tiefe / 2 - 0.9)
          : new THREE.Vector3((plan.vip ? plan.tor.breite / 2 + 1.9 : plan.breite / 2 - (plan.spiel === 'eingang' ? 0.5 : 3.6)) - warteplatz * 0.85, 0, plan.spiel === 'eingang' ? -plan.tiefe / 2 + GEHWEG - 0.7 : plan.tiefe / 2 - 0.35); // mit VIP-Eingang links von dessen Teppich
        f.blick = p ? p.sitz.blick : 0;
        // Nach einem Umbau stehen die Gäste gleich an ihrem Platz, sonst laufen sie. Ist der Diamant-VIP eben erst angekommen, sieht man ihn durch die Tür kommen.
        if (nachbau && !(gast.dia && s.zeit - gast.seit < EBEN)) { f.g.position.copy(ziel); f.g.rotation.y = f.blick; } else figurSchicken(f, ...(neu ? [new THREE.Vector3(treffpunkt.x, 0, treffpunkt.z + f.g.position.z - tuer.z)] : []), ...gangWeg(p?.sitz), ziel);
      }
      if (gast.platz < 0) warteplatz++;
    }
    for (const [id, f] of figuren) {
      if (da.has(id) || f.geht || f.folgt || f.bleibt) continue;
      f.geht = true;
      if (f.sitz?.tuer?.art === 'dreh' && !ruhig.matches) { // wartet am Platz, bis die Drehtür frei ist, siehe drehtuerenBewegen
        f.automat = null;
        f.tuergang = 'bereit';
        f.sitz.tuer.schlange.push(f);
        continue;
      }
      f.automat = null;
      // Am Eingang erst den Weg vor die Tür zu Ende gehen: Das Spiel ist oft schneller als die Figur, und die Abkürzung führte durch die Mauer.
      figurSchicken(f, ...(f.sitz?.ende ? [...(f.unterwegs ? [f.sitz.ort] : []), ...f.sitz.ende] : [...gangWeg(f.sitz).reverse(), treffpunkt, tuer]));
    }
  }

  // ---- Dreck und Putzkraft: Die Putzkraft geht von Fleck zu Fleck, und wo sie wischt, verschwindet er. ----
  function schmutzWeg() {
    for (const b of putzknoepfe.splice(0)) b.el.remove();
    if (!schmutz) return;
    szene.remove(schmutz.g);
    schmutz.wegraeumen();
    schmutz = null;
  }
  // Freie Stellen am Boden, für jedes Zimmer immer dieselben. Neu gesucht wird nur, wenn sich an den Möbeln etwas ändert.
  function schmutzLegen(nr) {
    const { breite: W, tiefe: D, spiel, id } = plan, aussen = spiel === 'eingang', [x0, z0, x1, z1] = aussen ? [-W / 2 + 0.3, -D / 2 + 1.5, W / 2 - 0.3, -D / 2 + GEHWEG - 0.5] : [-W / 2 + 0.45, -D / 2 + 0.6, W / 2 - 0.45, D / 2 - 0.45];
    const r = zufall(nr * 97 + 5), orte = [], viele = Math.min(60, Math.round((x1 - x0) * (z1 - z0) * (id === 'toiletten' ? 0.62 : 0.46)));
    for (let k = 0; k < 900 && orte.length < viele; k++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
      if (leute.begehbar({ x, z }) && !aufPodest(x, z) && orte.every(([a, b]) => Math.hypot(a - x, b - z) > 0.75)) orte.push([x, z]);
    }
    const ecken = aussen ? [[W / 2 - 0.4, -D / 2 + 0.7]] : [[-W / 2 + 0.55, D / 2 - 0.45], [-W / 2 + 0.5, -D / 2 + 0.5]];
    ecken.forEach(([x, z], k) => orte.splice(Math.round(orte.length * (0.45 + 0.3 * k)), 0, [x, z, 'sack'])); // Müllsäcke stehen erst da, wenn es schlimm ist
    schmutzWeg();
    schmutz = dreckBauen(orte, id, aussen ? null : { breite: W, tiefe: D, hoehe: 4.4 }, nr + 1);
    schmutz.alle(sollDreck());
    schmutz.waende(dreckig);
    szene.add(schmutz.g);
  }
  const sollDreck = () => Math.floor(dreckig * schmutz.orte.length + 1e-6); // abgerundet, damit frisch geputzt wirklich nichts mehr daliegt
  // Freier Platz neben einer Stelle, am liebsten auf der Seite, von der jemand kommt. weit: Abstand, für die Putzkraft eine Mopplänge
  function platzBei([x, z], von, weit = 0.74) {
    const ab = Math.atan2(von.x - x, von.z - z);
    for (const w of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) { const ort = new THREE.Vector3(x + Math.sin(ab + w) * weit, 0, z + Math.cos(ab + w) * weit); if (leute.frei(ort)) return { ort, blick: ab + w }; }
    return null;
  }
  // Wer hier arbeitet und dabei herumgeht: kommt zur Tür herein und geht dort wieder hinaus. schonDa: Das Zimmer wurde gerade erst gezeigt, er ist also schon bei der Arbeit.
  function angestellt(wer, soll, nr, schonDa, mehr) {
    const f = figuren.get(wer), alle = FIG_PERSONAL[wer];
    if (soll && !f) {
      const g = figurHolen(alle[nr % alle.length]), neu = { g, gelenke: gelenkeVon(g), weg: [], platz: null, automat: null, geht: false, kommt: true, bleibt: true, ...mehr };
      g.position.copy(tuer);
      if (schonDa) { const orte = schmutz.orte.map(([x, z]) => new THREE.Vector3(x, 0, z)), ort = (wer === 'kellner' ? orte.reverse() : orte).find((q) => leute.frei(q)); if (ort) g.position.copy(ort); } else figurSchicken(neu, treffpunkt);
      figuren.set(wer, neu);
      szene.add(g);
    } else if (!soll && f) {
      figuren.delete(wer);
      figuren.set(`weg${rausNr++}`, Object.assign(f, { geht: true, bleibt: false, wischt: false }));
      figurSchicken(f, treffpunkt, tuer);
    }
  }
  // Der Kellner bleibt bei einem Gast stehen, geht zum nächsten und holt zwischendurch am Wagen Nachschub.
  function kellnerBewegen(dt) {
    const f = figuren.get('kellner');
    if (!f || f.weg.length || f.unterwegs || (f.wartet -= dt) > 0) return;
    f.wartet = 1.8 + Math.random() * 1.8;
    const gaeste = [...figuren.values()].filter((x) => x.automat && !x.weg.length && !x.unterwegs && x !== f.zuletzt), gast = ++f.runde % 5 && gaeste[Math.floor(Math.random() * gaeste.length)];
    const ort = gast ? platzDahinter(gast.g.position, gast.blick ?? 0, f.runde) : platzBei([-plan.breite / 2 + 1.75, plan.tiefe / 2 - 1.3], f.g.position, 1.15)?.ort, zu = gast ? gast.g.position : { x: -plan.breite / 2 + 1.75, z: plan.tiefe / 2 - 1.3 };
    if (!ort) return;
    f.zuletzt = gast;
    f.blick = Math.atan2(ort.x - zu.x, ort.z - zu.z);
    figurSchicken(f, ort);
  }
  // Selbst putzen: Über dem Dreck schweben ein paar Knöpfe, solange niemand angestellt ist. Sie kommen, wenn es dreckig ist, und bleiben, bis alles glänzt.
  function putzknoepfeAbgleichen({ dreck, putzkraft }, dunkel) {
    putzbar = !!schmutz && !putzkraft && dreck >= (putzbar ? 1e-6 : 1);
    kamera.updateMatrixWorld();
    for (const b of putzknoepfe.filter(({ k, ort, amRand }) => !putzbar || !schmutz.da[k] || !(amRand || imBlick(ort)))) knopfWeg(b);
    while (putzbar && putzknoepfe.length < PUTZKNOEPFE.hoechstens) { // der nächste kommt möglichst weit weg von den anderen, der erste in die Mitte
      const suchen = (gut) => { let k = -1, weit = PUTZKNOEPFE.abstand; schmutz.orte.forEach(([x, z], n) => { const d = schmutz.da[n] ? Math.min(99 - Math.hypot(x, z), ...putzknoepfe.map(({ ort }) => Math.hypot(ort[0] - x, ort[1] - z))) : 0; if (d > weit && gut([x, z])) { weit = d; k = n; } }); return k; };
      let k = suchen((ort) => ganzFrei(ort) && !unterSchild(ort));
      if (k < 0) k = suchen(ganzFrei);
      const amRand = k < 0 && !putzknoepfe.length; // was noch da ist, liegt neben dem Bild oder unter einer Anzeige
      if (amRand) k = suchen(() => true);
      if (k < 0) break;
      const el = document.createElement('button'), b = { el, k, ort: schmutz.orte[k], amRand };
      el.className = 'putzknopf';
      el.type = 'button';
      el.title = 'Hier selbst putzen';
      el.setAttribute('aria-label', 'Hier selbst putzen');
      el.innerHTML = `<i>${VERBESSERUNGSBILD.besen}</i>`;
      el.addEventListener('click', () => hierPutzen(b));
      putzknoepfe.push(b);
      schildEbene.append(el);
    }
    for (const { el } of putzknoepfe) el.hidden = dunkel || nah;
  }
  // Wo der Knopf im Bild sitzt, nie ausserhalb: Auf dem Handy ragt der Raum links und rechts hinaus
  function knopfort([x, z]) {
    const b = behaelter.clientWidth, hoch = behaelter.clientHeight, p = punkt.set(x, 0.05, z).project(kamera), genau = [(p.x + 1) / 2 * b, (1 - p.y) / 2 * hoch];
    return { genau, x: Math.min(b - 26, Math.max(26, genau[0])), y: Math.min(hoch - 4, Math.max(60, genau[1])) };
  }
  // Sieht man die Stelle, und liegt keine Anzeige darüber? Ein neuer Knopf soll ganz frei liegen, ein vorhandener bleibt, solange seine Mitte frei ist, sonst käme und ginge er mit jedem Schwenk der Kamera.
  function imBlick(ort, stellen = [[0, 27]]) {
    const { genau, x, y } = knopfort(ort), { left, top } = leinwand.getBoundingClientRect();
    return genau[0] === x && genau[1] === y && stellen.every(([dx, dy]) => { const oben = document.elementFromPoint?.(left + x + dx, top + y - dy); return !oben || behaelter.contains(oben); });
  }
  const ganzFrei = (ort) => imBlick(ort, [[0, 27], [-21, 27], [21, 27], [0, 50], [0, 6]]);
  const unterSchild = (ort) => { const { x, y } = knopfort(ort); return [...schilder.values()].some(({ kasten: k }) => k && k[0] < x + 25 && k[2] > x - 25 && k[1] < y + 4 && k[3] > y - 58); }; // die Geldeintreiber stehen mitten im Dreck
  function knopfWeg(b, gewischt = false) {
    putzknoepfe.splice(putzknoepfe.indexOf(b), 1);
    if (!gewischt) return b.el.remove();
    b.el.className = 'putzknopf wischt'; // der Besen fegt noch kurz
    setTimeout(() => b.el.remove(), 420);
  }
  function hierPutzen(b) {
    if (!putzknoepfe.includes(b)) return; // doppelt geklickt
    const [x, z] = b.ort;
    knopfWeg(b, true);
    schnittstelle.beiPutzen?.(); // ändert den Spielstand und zeichnet ihn, danach stimmt sollDreck
    const da = schmutz.orte.map(([a, c], k) => [k, Math.hypot(a - x, c - z)]).filter(([k]) => schmutz.da[k]).sort((p, q) => p[1] - q[1]);
    for (const [k] of da.slice(0, Math.max(1, da.length - sollDreck()))) schmutz.zeigen(k, false);
    if (!ruhig.matches) funken.zuenden(x, z, 0.4, 0xc4f0ff, false);
  }
  function putzenBewegen(dt) {
    if (!schmutz) return;
    const { da, orte } = schmutz, viele = da.filter(Boolean).length, soll = sollDreck(), f = figuren.get('putzkraft');
    if (soll - viele > 3 || (!f && viele - soll > 3)) return schmutz.alle(soll); // anderer Spielstand
    if (viele < soll) schmutz.zeigen(da.indexOf(false), true);
    if (viele > soll + (f ? 4 : 0)) schmutz.zeigen(da.lastIndexOf(true), false); // kommt sie nicht nach, hilft das Bild etwas nach
    if (!f) return;
    f.wischt = !f.weg.length && !f.unterwegs;
    if (!f.wischt) return;
    f.zeit += dt;
    if (viele > soll && da[f.fleck] && f.zeit > 0.6) { schmutz.zeigen(f.fleck, false); f.zeit = 9; }
    if (da[f.fleck] ? f.zeit < 7 : f.zeit < 3.5) return;
    // Der nächste Fleck, in einem sauberen Zimmer irgendeine Stelle
    const { x, z } = f.g.position, wahl = orte.map(([a, b, was], k) => [k, da[k] ? Math.hypot(a - x, b - z) : was ? 99 : 50 + Math.random() * 9]).filter(([k]) => k !== f.fleck).sort((a, b) => a[1] - b[1]);
    for (const [k] of wahl.slice(0, 6)) {
      const platz = platzBei(orte[k], f.g.position);
      if (!platz) continue;
      Object.assign(f, { fleck: k, zeit: 0, blick: platz.blick, wischt: false });
      figurSchicken(f, platz.ort);
      return;
    }
    f.zeit = 0;
  }

  // Leibwächter gehen mit ihrem Schützling mit, stellen sich hinter ihn und verschwinden mit ihm durch die Tür.
  function begleiterBauen(folgt, n) {
    const g = leibwaechterBauen(n), f = { g, gelenke: gelenkeVon(g), weg: [], platz: null, automat: null, geht: false, kommt: true, folgt, nr: n, ort: g.position };
    g.position.copy(folgt.g.position);
    figuren.set(`leib${n}`, f);
    szene.add(g);
  }
  // Ein freier Platz hinter jemandem, der bei "ort" steht und in Richtung "blick" schaut. Nie auf einem Gästeplatz.
  function platzDahinter(ort, blick, nr) {
    const sitze = automaten.flatMap((a) => a.sitze).map((x) => x.ort);
    for (const weit of [0.95, 1.3, 1.7, 2.1, 2.6]) for (const w of [0.7, 1.15, 0.2, 1.6]) for (const seite of nr % 2 ? [1, -1] : [-1, 1]) {
      const a = blick + seite * w, p = new THREE.Vector3(ort.x + Math.sin(a) * weit, 0, ort.z + Math.cos(a) * weit);
      if (leute.frei(p) && sitze.every((q) => q.distanceTo(p) > 0.7)) return p;
    }
    return null;
  }
  // Geschickt werden sie nur, wenn er ein neues Ziel hat, sonst würde in jedem Bild neu geplant.
  function begleiterBewegen() {
    for (const f of figuren.values()) {
      const { folgt } = f;
      if (!folgt || f.geht || (f.angemeldet && f.fuer === folgt.weg)) continue;
      f.fuer = folgt.weg;
      f.blick = folgt.blick;
      if (folgt.geht) { // er geht, sie gehen mit
        f.geht = true;
        if (folgt.weg.length) figurSchicken(f, ...folgt.weg); else f.g.position.copy(folgt.g.position); // mit weniger Bewegung ist er schon draussen
      } else if (folgt.weg.length || !f.angemeldet) {
        const ziel = platzDahinter(folgt.weg.at(-1) ?? folgt.g.position, folgt.blick ?? 0, f.nr) ?? folgt.g.position;
        if (folgt.weg.length) figurSchicken(f, ...folgt.weg.slice(0, -1), ziel); else f.g.position.copy(ziel);
        leute.schicken(f, [ziel], { erscheint: !f.da }); // gleich vormerken, damit der nächste einen anderen Platz nimmt
      }
    }
  }

  // ---- Ankunft des Diamant-VIPs: Limousine fährt vor, Leibwächter und VIP steigen aus und gehen hinein, sie fährt wieder ab. ----
  // Zeiten in Sekunden seit dem Ruf. Läuft nach dia.zeit aus dem Spielstand, darum kann man auch mitten drin dazukommen.
  const ZEIT = { vor: DIA.anfahrt, haelt: DIA.anfahrt + 2.8, raus: DIA.anfahrt + 3.5, losgehen: DIA.anfahrt + 5, abfahrt: DIA.anfahrt + 7.5, leer: DIA.anfahrt + 11 };
  const ABHOLEN = { vor: 0.6, haelt: 3.4, raus: 8.5, abfahrt: DIA.hinaus - 4.2, leer: DIA.hinaus - 0.7 }; // dasselbe rückwärts, Sekunden seit dia.raus. So lange braucht er aus seinem Zimmer bis zur Tür.
  const GRUPPE = 1.75; // Meter pro Sekunde, alle fünf gleich schnell
  const glatt = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
  // weit: Meter bis zum Halteplatz x, positiv = noch rechts davon. Gefahren wird auf der zweiten Spur, zum Halten schert das Auto an den Strassenrand ein.
  function autoStellen(o, x, rand, weit) {
    const spur = (w) => glatt(Math.abs(w) / 8) * 2.1;
    o.position.set(x + weit, -0.14, rand + spur(weit));
    o.rotation.y = Math.atan2(1, (spur(weit + 0.1) - spur(weit - 0.1)) / 0.2);
  }
  function auftrittBeginnen(t, ab) { // ab: er wird abgeholt
    const tueren = automaten[0].tueren, tuer = plan.vip ? tueren.at(-1) : tueren[Math.floor(tueren.length / 2)], wagen = limousineBauen(true);
    wagen.name = 'Limousine';
    wagen.visible = false;
    bau.add(wagen);
    auftritt = { ab, t, soll: t, wagen, tuer, x: haltX(plan), rand: -plan.tiefe / 2 + GEHWEG + 1.25, raus: t > (ab ? ABHOLEN.raus + 1 : ZEIT.losgehen), leute: [] };
    naeher();
  }
  function naeher() { if (hochkant() && !nah) { abstandSetzen(); heimfliegen(); } }
  function aussteigen(a) {
    for (const [nr, [n, dx, spaet]] of [[0, -1.25, 0], [1, 1.65, 0], ['dia', 0.2, 0.55], [2, -0.65, 1.05], [3, 1.05, 1.05]].entries()) {
      const dia = n === 'dia', g = dia ? diaBauen() : leibwaechterBauen(n), f = { g, dia, gelenke: gelenkeVon(g), weg: [], platz: null, automat: null, geht: true, tuergang: 'bereit', tempo: GRUPPE, blick: Math.PI * (dia ? 0 : 1), sitz: { tuer: a.tuer } };
      g.position.set(a.x + dx, 0, a.rand - 1.55 - (dia ? 0.25 : 0));
      g.rotation.y = f.blick;
      figuren.set(dia ? 'dia' : `leib${n}`, f);
      szene.add(g);
      a.leute.push({ f, spaet, nr, neben: dia ? 0 : n % 2 ? 0.42 : -0.42 });
    }
  }
  function abholen(a) { // aus dem Haus zum Wagen, dort steigen alle ein
    const z = plan.stellplaetze[0][1], p = (x, zz) => new THREE.Vector3(x, 0, zz);
    for (const [nr, [n, neben, spaet, dx]] of [[0, -0.42, 0, -1.25], [1, 0.42, 0, 1.65], ['dia', 0, 0.7, 0.2], [2, -0.42, 1.4, -0.65], [3, 0.42, 1.4, 1.05]].entries()) {
      const dia = n === 'dia', g = dia ? diaBauen() : leibwaechterBauen(n), f = { g, dia, gelenke: gelenkeVon(g), weg: [], platz: null, automat: null, tempo: GRUPPE };
      a.leute.push({ spaet: ABHOLEN.raus + spaet, los: false, raus() {
        const x = a.tuer.x + neben;
        figuren.set(dia ? 'dia' : `leib${n}`, f);
        hinausSchicken(f, { tuer: a.tuer, x }, [p(x, z + 5.9), p(a.x + dx, a.rand - 1.3)], nr);
      } });
    }
  }
  function hineingehen(a, { f, neben, nr }) {
    const x = a.tuer.x + neben, z = plan.stellplaetze[0][1];
    if (a.tuer.art === 'dreh') { // durch die Drehtür einzeln, wie alle anderen
      f.sitz.ende = [new THREE.Vector3(a.tuer.x, 0, z + a.tuer.radius + 0.5)];
      figurSchicken(f, new THREE.Vector3(x - 1, 0, z + a.tuer.radius + 1.5 + Math.floor((nr + 1) / 2) * 0.35 + (nr > 2 ? 0.35 : 0))); // links von den anderen Wartenden
      a.tuer.schlange.push(f);
      return;
    }
    f.tuergang = null;
    figurSchicken(f, new THREE.Vector3(x, 0, z + 5.9), new THREE.Vector3(x, 0, z + 1), new THREE.Vector3(x, 0, z - 2.8));
  }
  function auftrittBewegen(dt) {
    const a = auftritt;
    if (!a) return;
    a.t += dt;
    if (a.soll > 0 && Math.abs(a.t - a.soll) > 0.7) a.t = a.soll;
    const { t } = a, Z = a.ab ? ABHOLEN : ZEIT;
    if (parkend) autoStellen(parkend, a.x, a.rand, t < Z.leer ? -40 * glatt(t / 7) * (t > 0.2 ? 1 : 0) : 36 * (1 - Math.min(1, (t - Z.leer) / 3)) ** 2.2); // die geparkte Limousine macht so lange Platz
    if (parkend) parkend.visible = t < 4.5 || t >= Z.leer;
    a.wagen.visible = t >= Z.vor && t < Z.leer;
    autoStellen(a.wagen, a.x, a.rand, t < Z.abfahrt ? 34 * (1 - Math.min(1, Math.max(0, (t - Z.vor) / (Z.haelt - Z.vor)))) ** 2.2 : -40 * ((t - Z.abfahrt) / 3.5) ** 2);
    if (!a.raus && t >= Z.raus) { a.raus = true; if (a.ab) abholen(a); else aussteigen(a); }
    for (const l of a.leute) if (!l.los && t >= (a.ab ? 0 : ZEIT.losgehen) + l.spaet) { l.los = true; if (a.ab) l.raus(); else hineingehen(a, l); }
    // Solange er vorfährt und aussteigt, schaut die Kamera genau dorthin.
    if (!a.ab && t > ZEIT.vor - 0.4 && t < ZEIT.losgehen + 0.9 && !ruhig.matches) fokus = { ort: new THREE.Vector3(a.x - 5, 4.7, a.rand + 4.7), ziel: new THREE.Vector3(a.x + Math.min(6, a.wagen.visible ? a.wagen.position.x - a.x : 6), 0.9, a.rand - 1.3) }; // schräg von vorne oben, damit der Wagen niemanden verdeckt
    else if (fokus) { fokus = null; heimfliegen(); }
    if (t > Z.leer + 3) { bau.remove(a.wagen); auftritt = null; naeher(); }
  }

  // ---- Dem Diamant-VIP kann man folgen (folgen.js): mit einem Klick auf ihn. diaImBild: auch noch, während er hinausgeht. diaNah: Die Kamera schaut gerade zu, wie er vorfährt und aussteigt. ----
  const diaFigur = () => [...figuren.values()].find((f) => f.dia), diaImBild = () => !!diaFigur(), diaNah = () => !!fokus;
  function diaBei(e) { // liegt er unter dem Zeiger?
    const f = diaFigur();
    if (!f?.g.visible) return false;
    const { left, top } = leinwand.getBoundingClientRect(), { x, z } = f.g.position, [[fx, fuss], [, kopf]] = [0, 2].map((y) => { const p = punkt.set(x, y, z).project(kamera); return [(p.x + 1) / 2 * behaelter.clientWidth, (1 - p.y) / 2 * behaelter.clientHeight]; });
    return Math.abs(e.clientX - left - fx) < Math.max(16, (fuss - kopf) * 0.3) && e.clientY - top > kopf - 8 && e.clientY - top < fuss + 8;
  }
  leinwand.addEventListener('click', (e) => { if (!gewischt && diaBei(e)) schnittstelle.beiKlick?.(); });

  // ---- Raumansicht „Drehbar“: Ein Finger oder die Maus dreht, zwei Finger oder das Mausrad zoomen. Es zählt auch, was auf einem Besen oder einem Schild beginnt, darum hört der ganze Raum zu und nicht nur die Leinwand. ----
  const finger = new Map(); // alle, die gerade auf dem Bild liegen: Nummer -> Ort
  let zwei = null; // { weit, zoom, punkt }: so weit lagen zwei Finger am Anfang auseinander, so nah war es da, und dieser Punkt am Boden bleibt zwischen ihnen
  const begrenzt = (w) => (masse[2] ? Math.min(DREHEN.draussen, Math.max(-DREHEN.draussen, w)) : w);
  const zoomen = (z) => { gezoomt = Math.min(ZOOM.bis, Math.max(ZOOM.von, z)); };
  function boden(x, y, z, m) { // welcher Punkt am Boden unter dieser Stelle des Bildes liegt, wenn die Kamera so nah und so verschoben ist
    const { left, top } = leinwand.getBoundingClientRect(), weg = new THREE.Vector3((x - left) / behaelter.clientWidth * 2 - 1, 1 - (y - top) / behaelter.clientHeight * 2, 0.5).applyMatrix4(kamera.projectionMatrixInverse).normalize().applyQuaternion(kamera.quaternion);
    const p = standort(winkel, new THREE.Vector3(), z, m);
    return weg.y < -0.05 ? p.addScaledVector(weg, -p.y / weg.y) : null; // darüber ist kein Boden mehr
  }
  // Verschiebt die Mitte so, dass dieser Punkt unter dieser Stelle liegt. Je näher, desto weiter darf sie zur Seite, bei normalem Abstand ist es immer die Raummitte.
  function festhalten(punkt, x, y) {
    const jetzt = punkt && boden(x, y, gezoomt, new THREE.Vector3()), frei = Math.min(1, Math.max(0, 1 - 1 / gezoomt) * 1.4), [W, D] = masse, grenze = (n, weit) => Math.min(weit * frei, Math.max(-weit * frei, n));
    if (jetzt) verschoben.set(grenze(punkt.x - jetzt.x, W / 2), 0, grenze(punkt.z - jetzt.z, D / 2));
  }
  const paar = () => { const [p, q] = [...finger.values()]; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, weit: Math.max(20, Math.hypot(p.x - q.x, p.y - q.y)) }; };
  const greifen = (id, x, weit) => { hand = { id, x, weit, tempo: 0, seit: performance.now() }; };
  const behalten = () => { gewischt = true; for (const id of finger.keys()) behaelter.setPointerCapture?.(id); }; // ab jetzt ist es kein Antippen mehr, und die Finger gehören dem Raum, auch wenn ihr Besen verschwindet
  behaelter.addEventListener('click', (e) => { if (gewischt && e.detail) e.stopPropagation(); }, true); // detail 0: von der Tastatur
  behaelter.addEventListener('pointerdown', (e) => {
    if (e.isPrimary) finger.clear(); // der erste Finger einer neuen Berührung, falls das Ende der letzten verloren ging
    if (!finger.size) gewischt = false;
    if (ansicht !== 'drehbar' || nah || fokus || e.button || finger.size > 1) return;
    finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    zwei = null;
    if (finger.size < 2) return greifen(e.pointerId, e.clientX, 0);
    const { x, y, weit } = paar();
    hand = null;
    behalten();
    zwei = { weit, zoom: gezoomt, punkt: boden(x, y, zoom, mitte) };
  });
  behaelter.addEventListener('pointermove', (e) => {
    if (!finger.has(e.pointerId)) { leinwand.style.cursor = diaBei(e) ? 'pointer' : ansicht === 'drehbar' ? 'grab' : ''; return; }
    finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zwei) {
      const { x, y, weit } = paar();
      zoomen(zwei.zoom * weit / zwei.weit);
      return festhalten(zwei.punkt, x, y);
    }
    if (hand?.id !== e.pointerId) return;
    const dx = e.clientX - hand.x, um = -dx / behaelter.clientWidth * DREHEN.jeBild, jetzt = performance.now();
    hand.tempo += (um / Math.max(0.004, (jetzt - hand.seit) / 1000) - hand.tempo) * 0.4;
    Object.assign(hand, { x: e.clientX, seit: jetzt, weit: hand.weit + Math.abs(dx) });
    if (hand.weit < 6) return; // erst nach ein paar Bildpunkten, sonst wäre jedes Antippen ein Wischen
    if (!gewischt) behalten();
    gedreht = begrenzt(gedreht + um);
  });
  for (const art of ['pointerup', 'pointercancel']) behaelter.addEventListener(art, (e) => {
    if (!finger.delete(e.pointerId)) return;
    if (zwei) { // der andere Finger dreht weiter
      const [rest] = finger;
      zwei = null;
      return rest && greifen(rest[0], rest[1].x, 6);
    }
    if (gewischt && hand && !ruhig.matches && performance.now() - hand.seit < 80) gedreht = begrenzt(gedreht + hand.tempo * DREHEN.schwung);
    hand = null;
  });
  behaelter.addEventListener('wheel', (e) => {
    if (ansicht !== 'drehbar' || nah || fokus) return;
    e.preventDefault(); // sonst zoomt auf dem Touchpad die ganze Seite
    const punkt = boden(e.clientX, e.clientY, gezoomt, verschoben);
    zoomen(gezoomt * Math.exp(-e.deltaY * (e.deltaMode ? 20 : 1) * (e.ctrlKey ? 6 : 1) * ZOOM.rad));
    festhalten(punkt, e.clientX, e.clientY);
  }, { passive: false });
  function ansichtWaehlen(art) {
    if (art === ansicht) return;
    ansicht = art;
    hand = zwei = null;
    finger.clear();
    normalstellen(); // zurück geht es auf dem kürzesten Weg
    pendelzeit = 0;
    winkel = Math.atan2(Math.sin(winkel), Math.cos(winkel));
    behaelter.classList.toggle('drehbar', art === 'drehbar'); // in style.css: Der Browser soll dort nicht selbst scrollen oder zoomen
  }

  // ---- Infos über den Köpfen, nur bei Geldeintreibern und beim Diamant-VIP. Die Erklärung kommt, wenn man mit der Maus darüberfährt. ----
  const schildEbene = document.createElement('div'), schilder = new Map(), punkt = new THREE.Vector3();
  document.addEventListener?.('pointerdown', ({ target }) => { const offen = document.activeElement; if (offen?.classList.contains('schildchen') && !offen.contains(target)) offen.blur(); }); // daneben getippt: Das iPhone nimmt den Fokus nicht von selbst weg
  schildEbene.className = 'schilder';
  behaelter.append(schildEbene);
  function schildZeigen(id, g, art, titel, zeile, text, hoeher = 0) { // hoeher: Pixel, damit sich Nachbarn nicht verdecken
    let e = schilder.get(id);
    if (!e) {
      const el = document.createElement('div');
      el.className = `schildchen ${art}`;
      el.tabIndex = 0;
      el.innerHTML = '<b></b><span></span><p></p>';
      let warOffen = false; // Antippen öffnet die Erklärung (:focus in style.css), nochmals antippen schliesst sie, sonst läge sie auf dem Handy über den Besen
      el.addEventListener('pointerdown', () => { warOffen = document.activeElement === el; });
      el.addEventListener('click', () => { if (art === 'dia') schnittstelle.beiKlick?.(); else if (warOffen) el.blur(); });
      schildEbene.append(el);
      schilder.set(id, e = { el });
    }
    Object.assign(e, { g, hoeher, da: true });
    [titel, zeile, text].forEach((t, k) => { if (e.el.children[k].textContent !== t) { e.el.children[k].textContent = t; e.breit = 0; } });
  }
  function schilderZeichnen(s) {
    for (const e of schilder.values()) e.da = false;
    eintreiber.forEach(({ g }, k) => {
      const nr = RATEN.length - k, { betrag, belohnung } = RATEN[nr - 1];
      schildZeigen(`eintreiber${k}`, g, '', 'Geldeintreiber', `Rate ${nr}: ${geld(betrag)}`, `Er wartet auf Rate ${nr} von ${RATEN.length} deiner Schulden. Es gibt keine Frist, und er nimmt dir nichts weg. Zahlst du ${geld(betrag)}, geht er, und ${belohnung.split(', und ')[1]}.`, hochkant() ? k * 50 : k % 2 ? 64 : 0);
    });
    const gast = s.zimmer[s.aktuell].gaeste.find((g) => g.dia), f = gast ? figuren.get(gast.id) : figuren.get('dia'), mal = vipFaktor(s) * DIA.mal;
    if (f) schildZeigen('dia', f.g, 'dia', 'Diamant-VIP', `setzt ${mal}-mal so viel`, `Der reichste Gast von allen. Er setzt ${DIA.mal}-mal so viel wie ein normaler VIP, also ${mal}-mal so viel wie andere Gäste. Mehr wird es nur, wenn du die VIP-Betreuung am Eingang ausbaust. ${gast?.gebracht ? `Bisher hat er dir ${geld(gast.gebracht)} gebracht. ` : ''}Er kommt alle ${DIA.alle / 60} Minuten, und danach kommen eine Weile mehr Gäste.${s.dia.folgt ? '' : ' Klick auf ihn, und du folgst ihm.'}`);
    for (const [id, e] of schilder) if (!e.da) { e.el.remove(); schilder.delete(id); }
  }
  function schilderStellen() {
    if (!schilder.size && !putzknoepfe.length) return;
    const b = behaelter.clientWidth, hoch = behaelter.clientHeight;
    kamera.updateMatrixWorld();
    for (const { el, ort } of putzknoepfe) { const { x, y } = knopfort(ort); el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; }
    for (const e of schilder.values()) {
      const { el, g, hoeher } = e, oben = punkt.set(g.position.x, g.userData.merkmale?.umhang ? 2.4 : 2.2, g.position.z).project(kamera), da = g.visible && Math.abs(oben.x) < 1.2, y = (1 - oben.y) / 2 * hoch; // wer weit neben dem Bild steht, hat keines
      if (el.hidden === da) el.hidden = !da;
      e.kasten = null;
      if (!da) continue;
      const halb = (e.breit ||= el.offsetWidth || 0) / 2 + 5, x = Math.min(b - halb, Math.max(halb, (oben.x + 1) / 2 * b)), // am Rand bleibt es ganz lesbar
        fuss = (1 - punkt.set(g.position.x, 0, g.position.z).project(kamera).y) / 2 * hoch;
      e.kasten = [x - halb, y - hoeher - (el.offsetHeight || 0), x + halb, y - hoeher];
      el.style.transform = `translate(${x.toFixed(1)}px, ${(y - hoeher).toFixed(1)}px) translate(-50%, -100%)`;
      el.style.setProperty('--schub', `${Math.min(Math.max(0, 152 - x), Math.max(0, b - 304)) - Math.max(0, x + 152 - b)}px`); // die Erklärung ist breiter als das Schild und soll am Rand auch ganz zu sehen sein
      el.style.setProperty('--figur', `${Math.max(20, fuss - y + hoeher).toFixed(0)}px`);
      el.classList.toggle('unten', y < 260);
    }
  }

  // Wer vom Personal an der Wand steht und was er trägt: [Art, Nummer]. Vorne steht, wer die Aufsicht hat.
  function dienst(i, stufe) {
    if (plan.spiel === 'eingang' || plan.spiel === 'parkplatz') return ['security', i];
    if (plan.spiel === 'wc') return i === 0 && stufe >= 12 ? ['butler', 0] : i === 2 && stufe >= 9 ? ['schuhputzer', 0] : ['aushilfe', i];
    if (i === 0 && stufe >= 12) return ['direktor', 0];
    if (i === 2 && stufe >= 9) return ['security', 0]; // neben der Tür
    return stufe < 3 ? ['aushilfe', i] : [i % 3 === 0 ? 'kasse' : 'croupier', i];
  }
  function personalAufstellen({ stufen: { personal: stufe } }, still) {
    const soll = Array.from({ length: Math.min(personalplaetze.length, 5, Math.ceil(stufe / 2)) }, (_, i) => dienst(i, stufe)), glitzern = (x, z) => { if (!still) funken.zuenden(x, z, 1.6, 0xffd98a, false); };
    soll.forEach(([art, nr], i) => {
      if (personal[i]?.wer === `${art}${nr}`) return;
      personal[i]?.g.removeFromParent();
      const g = figurHolen(FIG_PERSONAL[art][nr % FIG_PERSONAL[art].length]), [x, z, ry] = art === 'schuhputzer' ? [plan.breite / 2 - 1.6, plan.tiefe / 2 - 1.45, -2.2] : personalplaetze[i]; // neben seinem Stuhl
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      team.add(g);
      personal[i] = { g, gelenke: gelenkeVon(g), wer: `${art}${nr}` };
      glitzern(x, z);
    });
    for (const p of personal.splice(soll.length)) p.g.removeFromParent();
    for (const a of automaten) { // Croupiers und Barkeeper ziehen sich mit um
      const vorher = a.kleidung;
      a.einkleiden?.(kleiderstufe(stufe));
      if (vorher !== undefined && vorher !== a.kleidung) glitzern(a.g.position.x + a.mitarbeiter.g.position.x, a.g.position.z + a.mitarbeiter.g.position.z);
    }
  }

  // Werbung, Getränke, Snacks und alles, was sonst mit dem Ausbau dazukommt. Neu gebaut wird nur, wenn sich etwas ändert. still: ohne Funken, etwa nach dem Laden
  function schmuckAufstellen(s, still) {
    const z = s.zimmer[s.aktuell], { breite, tiefe, spiel, id } = plan, da = schmuck(id, z.stufen);
    if (z.putzkraft) da.push('putzwagen');
    const schluessel = `${da}/${da.includes('becher') || spiel === 'bar' ? automaten.length : ''}`;
    if (schluessel === zierDa) return;
    const neu = still ? [] : da.filter((was) => !zierListe.includes(was));
    zierDa = schluessel;
    zierListe = da;
    umgebung = -1; // neue Möbel: Wege neu ablesen
    if (zier) { bau.remove(zier.g); zier.wegraeumen(); }
    if (huelle && da.includes('gluecksrad') !== huelle.rad) huelleBauen(plan, !huelle.rad);
    const [wx, wz] = fassade?.wagen ?? [-breite / 2 + 1, 0.8];
    zier = huelle ? schmuckBauen({ da, id, stil: plan.stil, name: ZIMMER[s.aktuell].name.toUpperCase(), breite, tiefe, waschtisch: plan.waschtisch, putzwagen: plan.putzwagen, theken: spiel === 'bar' ? plan.stellplaetze.slice(0, automaten.length) : [], becher: automaten.flatMap((a) => a.becher ?? []) })
      : putzwagenBauen(z.putzkraft ? [wx, -tiefe / 2 + wz, 0.3] : null);
    zier.bewegen(leuchtuhr, 0);
    bandzeit = -99;
    bau.add(zier.g);
    for (const was of neu) for (const [x, y, zz] of zier.orte[was] ?? []) funken.zuenden(x, zz, y + 0.5, 0xffd98a, false);
  }
  // Auf dem Laufband stehen nur echte Zahlen aus diesem Haus
  function laufband(s) {
    if (!zierListe.includes('laufband') || Math.abs(s.zeit - bandzeit) < 20) return;
    bandzeit = s.zeit;
    const { hoechster } = s.statistik.gaeste;
    zier.schreiben(['WILLKOMMEN', plan.spiel === 'automat' && `7 7 7 ZAHLT DEN EINSATZ × ${SYMBOLE[0].faktor}`, hoechster > 0 && `REKORD IM HAUS ${geld(hoechster)}`, `${zahl(s.statistik.besucher)} BESUCHER BISHER`, 'VIEL GLÜCK'].filter(Boolean).join('  ★  '));
  }

  // dunkel: Ein Fenster liegt über dem Raum. Neue Automaten wechseln erst, wenn man sie wieder sieht.
  function zeichnen(s, dunkel = false) {
    const derselbe = s === gezeichnet;
    if (!derselbe) { gezeichnet = s; gesehen = s.zimmer.map((_, i) => aussehenVon(s, i)); } // gerade geladen oder zurückgesetzt
    const z = s.zimmer[s.aktuell], eingang = ZIMMER[s.aktuell].spiel === 'eingang', schluessel = `${s.aktuell}/${eingang ? `${z.einheiten}/${vipRang(s)}` : z.groesse}/${ZIMMER[s.aktuell].id}`; // nach einem Neuanfang kann im gleichen Raum ein anderes Spiel stehen
    if (gebaut !== schluessel) {
      const mass = eingang ? z.einheiten : z.groesse, vergroessert = derselbe && !dunkel && !ruhig.matches && gebaut.split('/')[0] === String(s.aktuell) && mass > gross;
      gebaut = schluessel;
      gross = mass;
      plan = umbauen(s);
      nachbau = betreten = true;
      const { breite: W, tiefe: D } = plan;
      if (vergroessert) { einzug = 0; waende().scale.y = 0.02; }
      leute = leuteBauen(plan.spiel === 'eingang' ? [-W / 2 - 8, -D / 2 - 6, W / 2 + 7, -D / 2 + GEHWEG - 0.2] : [-W / 2, -D / 2, W / 2, D / 2]);
      umgebung = -1;
    }
    const n = eingang ? 1 : z.einheiten;
    while (automaten.length < n) {
      const i = automaten.length, ort = plan.stellplaetze[i];
      const a = ['automat', 'crash', 'mines'].includes(plan.spiel) ? automatBauen(ort, FARBEN[i % FARBEN.length], plan.spiel, aussehen) : plan.spiel === 'wc' ? kabineAufstellen(ort) : eingang ? eingangBauen(ort, plan) : rennbahn ? tribueneAufstellen(ort, aussehen) : tischAufstellen(ort, plan.spiel, i, plan.breite / 2 - 1.7, aussehen);
      automaten.push(a);
      bau.add(a.g);
      if (a.modell && !nachbau && !ruhig.matches) a.wechsel = { t: 0, gross: true };
    }
    while (automaten.length > n) {
      const a = automaten.pop();
      bau.remove(a.g);
      a.mitarbeiter?.g.removeFromParent();
      a.wegraeumen?.();
    }
    if (aussehen && !dunkel) { aussehenAbgleichen(s); betreten = false; }
    rennbahn?.zeigen(z, rundenDauer(s, s.aktuell));
    if (nah && nachbau && (rennbahn || automaten[0].modell)) { nahFliegen(); flug.t = 1; } // neu gebaut, während man selbst spielt: gleich dort
    gaesteAbgleichen(s);
    const neuGebaut = nachbau;
    nachbau = false;
    if (automaten[0].lampe) automaten.forEach((a, i) => a.lampe.material.color.setHex(z.gaeste.some((g) => g.platz === i) ? 0xe0503f : 0x4fd06a));
    if (automaten[0].tex) {
      const besetzt = new Map(z.gaeste.filter((g) => g.platz >= 0).map((g) => [g.platz, g]));
      automaten.forEach((a, i) => {
        const g = besetzt.get(i), id = g?.id ?? null;
        if (a.gastId === id) return;
        a.gastId = id;
        a.malen(g ? { zeile: bilanz(g) } : { zeile: 'frei', an: false });
      });
    }
    // Ausbau sichtbar machen
    const still = neuGebaut || dunkel || ruhig.matches;
    if (!huelle) { // aussen
      const [farbe, kraft] = fassade?.tuerlicht ?? [0xffa040, 1];
      schildlicht.intensity = 24 * kraft;
      schildlicht.color.setHex(farbe);
    } else {
      const n = SCHMUCK.werbung.filter(([ab]) => z.stufen.werbung >= ab).length;
      schildlicht.intensity = SCHILDLICHT[n];
      schildlicht.color.setHex(n === SCHMUCK.werbung.length ? 0xcfeaff : 0xffa850); // Diamant leuchtet eisblau
    }
    personalAufstellen(z, still);
    schmuckAufstellen(s, still);
    laufband(s);
    if (einzug === 0 && fassade) for (let k = 0; k < 18; k++) { // Licht und Funken dort, wo die neuen Wände aus dem Boden kommen
      const { breite: W, tiefe: D, tor } = plan, s = k % 2 ? 1 : -1;
      funken.zuenden(s * (tor.breite / 2 + 0.8 + (k >> 1) / 8 * (W / 2 + 3.4 - tor.breite / 2)), -D / 2 + 0.7, fassade.hoehe * 0.7, fassade.funke, k % 3 === 0);
    } else if (einzug === 0) for (let k = 0; k < 18; k++) {
      const { breite: W, tiefe: D } = plan, u = ((k + 0.5) / 18) * (W + 2 * D), [x, zz] = u < D ? [-W / 2, D / 2 - u] : u < D + W ? [u - D - W / 2, -D / 2] : [W / 2, u - D - W - D / 2];
      funken.zuenden(x * 0.92, zz * 0.92, 2.6, huelle.neon, k % 2 === 0);
    }
    if (empfang) { // Security und VIP-Bereich gibt es erst mit dem Ausbau
      for (const a of automaten) { a.detektor.visible = z.stufen.personal >= 3; a.teppich.visible = z.stufen.getraenke >= 1; }
      empfang.visible = z.stufen.getraenke >= 5;
      buesche.visible = z.stufen.getraenke >= 3;
      const soll = Math.max(0, RATEN.length - s.raten); // je offene Rate ein Geldeintreiber
      if (soll !== schulden) { schulden = soll; naeher(); } // ist der letzte gegangen, kommt die Kamera auf dem Handy wieder näher
      while (eintreiber.length < soll) {
        const g = geldeintreiberBauen(eintreiber.length);
        g.position.set(-plan.breite / 2 - 1.2 + eintreiber.length * 1.5, 0, -plan.tiefe / 2 + 2.6 + (eintreiber.length % 2) * 0.7);
        g.rotation.y = Math.PI;
        bau.add(g);
        eintreiber.push({ g, gelenke: gelenkeVon(g) });
      }
      while (eintreiber.length > soll) { // Rate bezahlt: einer geht den Gehweg hinunter
        const e = eintreiber.pop();
        szene.add(e.g);
        const f = { ...e, weg: [], platz: null, automat: null, geht: true };
        figuren.set(`eintreiber${eintreiber.length}`, f);
        figurSchicken(f, new THREE.Vector3(e.g.position.x, 0, -plan.tiefe / 2 + GEHWEG - 1), new THREE.Vector3(-plan.breite / 2 - 5, 0, -plan.tiefe / 2 + GEHWEG - 1));
      }
    }
    // Kam etwas dazu oder weg, lesen die Gehenden neu ab, was im Raum steht. Was in einem Gerät mit festem Umriss steckt, zählt nicht.
    dreckig = z.dreck / DRECK.hoechstens;
    const zaehlen = (o) => (!o.visible || o.userData.durchlaessig ? 0 : o.userData.umriss || o.userData.felder ? 1 : o.children.reduce((n, k) => n + zaehlen(k), 1)), dinge = zaehlen(bau);
    if (dinge !== umgebung) {
      umgebung = dinge;
      leute.einrichten(umgebungLesen(bau));
      if (plan.spiel !== 'parkplatz') schmutzLegen(s.aktuell);
      const dame = empfang?.children.find((k) => k.userData.mensch);
      if (dame !== gastgeberin?.g) gastgeberin = dame ? { g: dame, gelenke: gelenkeVon(dame) } : null;
    }
    if (schmutz) {
      schmutz.waende(dreckig);
      angestellt('putzkraft', z.putzkraft, s.aktuell, neuGebaut, { zeit: 9, fleck: -1 });
      angestellt('kellner', zierListe.includes('kellner'), s.aktuell, neuGebaut, { wartet: 1, runde: 0 });
    }
    if (eingang && !auftritt && (s.dia.zeit > 0 || s.dia.raus > 0)) auftrittBeginnen(s.dia.zeit || s.dia.raus, s.dia.raus > 0);
    if (auftritt) auftritt.soll = auftritt.ab ? s.dia.raus : s.dia.zeit;
    schilderZeichnen(s);
    schilderStellen();
    putzknoepfeAbgleichen(z, dunkel); // nach den Schildern, denen gehen die Knöpfe aus dem Weg
  }

  function ereignis(e) {
    if (e.art === 'raus' && plan?.spiel === 'eingang') { // geht nach Hause, siehe herauskommen
      if (drinnen.length > 11) drinnen.shift();
      drinnen.push(e.person);
    }
    if (e.art !== 'runde' || gebaut.split('/')[0] !== String(e.zimmer) || !automaten.length) return;
    const p = sitzFinden(e.gast), a = p?.a;
    if (!a) return;
    if (e.ergebnis.walzen) a.walzen = e.ergebnis.walzen; else if (e.ergebnis.felder) a.felder = e.ergebnis.felder; else if (a.tex) a.text = e.ergebnis.kurz;
    a.gastId = a.tex ? e.gast.id : null;
    a.malen({ gewinn: e.gewinn > e.einsatz, zeile: bilanz(e.gast) });
    if (plan.spiel === 'roulette') a.gefallen(e.ergebnis.zahl);
    if (rennbahn && e.gewinn > e.einsatz && figuren.has(e.gast.id)) figuren.get(e.gast.id).jubelBis = leuchtuhr + 3; // auf den Sieger gesetzt
    a.zug = 1;
    if (rennbahn) a.summe = (a.summe ?? 0) + e.einnahme; else if (!nah || a === automaten[0]) betragZeigen(e.einnahme, a.hebelArm ? a.g.position : p.sitz.ort, a.hoehe); // bei der Nahansicht schwebten die Beträge der Nachbarn riesig vor der Kamera
  }
  function betragZeigen(betrag, { x, z }, hoehe) {
    if (ruhig.matches || texteInLuft.length > 30 || !betrag) return;
    const t = schwebetext(`+${zahl(betrag, betrag < 10 ? 1 : 0)}`);
    t.position.set(x, hoehe, z);
    if (nah) t.scale.multiplyScalar(0.36); // dort ist die Kamera viel näher
    szene.add(t);
    texteInLuft.push({ t, alter: 0 });
  }

  // Selbst spielen: Die Kamera schaut schräg auf das erste Gerät der Reihe. frei: [links, oben, rechts, unten] in Bildpunkten, so viel vom Bild liegt neben dem Fenster. null = zurück zum ganzen Zimmer
  function nahansicht(frei) {
    if (String(frei) === String(nah)) return;
    nah = frei;
    if (rennbahn && !nah) rennbahn.tier = null;
    if (nah) nahFliegen(); else heimfliegen();
  }
  // So nah heran, dass das ganze Gerät samt Croupier gerade noch in den freien Teil des Bildes passt
  function nahFliegen() {
    const [links, oben, rechts, unten] = nah, hoch = behaelter.clientHeight;
    if (rennbahn) return fliegen({ ort: rennplatz(plan.bahn), ziel: meinTier(plan.bahn) }, (behaelter.clientWidth - links - rechts) / 2, (hoch - oben - unten) / 2);
    const { g, modell, mitarbeiter, hebelArm } = automaten[0], lupe = hoch / 2 / Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
    const her = hebelArm ? NAH.automat : NAH.tisch, quer = new THREE.Vector3().crossVectors(OBEN, her).normalize(), auf = new THREE.Vector3().crossVectors(her, quer), ziel = g.position.clone().setY(1);
    const ecken = [], p = new THREE.Vector3(), merken = () => { p.sub(ziel); ecken.push([p.dot(quer), p.dot(auf), p.dot(her)]); }; // so weit rechts, oben und zur Kamera hin
    modell.dehnen(1, 1); // falls es gerade erst erschienen ist und noch federt
    g.updateWorldMatrix(true, true);
    modell.g.traverse((o) => { const orte = o.isMesh && !o.userData.schein && o.geometry.attributes.position; for (let i = 0; i < orte?.count; i++) { p.fromBufferAttribute(orte, i).applyMatrix4(o.matrixWorld); merken(); } });
    if (mitarbeiter) { mitarbeiter.g.getWorldPosition(p).y = 1.8; merken(); }
    const imBild = (weit) => { // was das Gerät aus dieser Entfernung bedeckt, in Bildpunkten von der Mitte aus
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const [x, y, z] of ecken) { const k = lupe / (weit - z); x0 = Math.min(x0, x * k); x1 = Math.max(x1, x * k); y0 = Math.min(y0, y * k); y1 = Math.max(y1, y * k); }
      return [x0, x1, y0, y1];
    };
    let nahe = 2.5, weit = 60;
    for (let i = 0; i < 16; i++) { const mitte = (nahe + weit) / 2, [x0, x1, y0, y1] = imBild(mitte); if (x1 - x0 < (rechts - links) * NAH.fuellt && y1 - y0 < (unten - oben) * NAH.fuellt) weit = mitte; else nahe = mitte; }
    const [x0, x1, y0, y1] = imBild(weit);
    fliegen({ ort: ziel.clone().addScaledVector(her, weit), ziel }, (behaelter.clientWidth + x0 + x1 - links - rechts) / 2, (hoch - y0 - y1 - oben - unten) / 2);
  }
  function fliegen({ ort, ziel }, links, hoch) {
    flug = { t: ruhig.matches ? 1 : 0, vonOrt: kamera.position.clone(), vonZiel: blick.clone(), vonVersatz: versatz.clone(), ort, ziel, versatz: new THREE.Vector2(links, hoch) };
  }
  function heimfliegen() { // zurück zum ganzen Raum, so wie man ihn gedreht hat
    ankommen();
    fliegen({ ort: standort(winkel, new THREE.Vector3()), ziel: ANSICHT.ziel.clone().add(mitte) }, verdeckt.x / 2, verdeckt.y / 2);
  }
  // Neben oder über einem Fenster bleibt der ganze Raum zu sehen: Die Mitte rückt zur Seite, die Kamera geht etwas weiter weg.
  function platzMachen(rechts, unten) {
    if (verdeckt.x === rechts && verdeckt.y === unten) return;
    verdeckt.set(rechts, unten);
    abstandSetzen();
    if (!nah) heimfliegen();
  }

  // Beim Rennen { tier, laeuft }: Über diesem schwebt ein Pfeil, solange das Fenster offen ist oder die Wette läuft.
  function rennwahl({ tier, laeuft }) { if (rennbahn) rennbahn.tier = nah || laeuft ? tier : null; }

  // f.weg ist der Auftrag einer Figur. Wer ihn neu setzt (figurSchicken), schickt sie los, leer heisst angekommen. Den genauen Weg um alle anderen herum sucht gehen.js.
  // Wer neu dazukommt (f.kommt), erscheint erst, wenn an seinem Anfang Platz ist. An der Drehtür (f.tuergang) steht still, wer auf ein freies Viertel wartet oder darin mitgeht.
  const FEST = ['warten', 'drin'];
  function wegAnmelden(f) {
    f.ort ??= f.g.position;
    f.tempo ??= GEHTEMPO * (f.g.userData.merkmale?.tempo ?? 1) * (0.94 + Math.random() * 0.12);
    if (FEST.includes(f.tuergang)) {
      if (f.unterwegs || !f.angemeldet) leute.anhalten(f);
      f.angemeldet = f.weg;
    } else if (f.weg === f.angemeldet) {
      if (f.weg.length && !f.unterwegs) f.weg = f.angemeldet = [];
    } else if (!f.weg.length) { // steht gleich dort, nach einem Umbau oder mit weniger Bewegung
      f.angemeldet = f.weg;
      leute.schicken(f, [f.ort], { gleich: true });
    } else {
      f.angemeldet = f.weg;
      const anDerTuer = (p) => Math.hypot(p.x - tuer.x, p.z - tuer.z) < 0.1, weg = f.weg.map(({ x, z }) => ({ x, z })), erscheint = f.da === undefined && !!f.kommt;
      // Rechtsverkehr in der Tür: Kommende und Gehende nebeneinander
      if (anDerTuer(weg.at(-1))) weg.at(-1).z += RECHTS;
      if (erscheint && anDerTuer(f.ort)) f.ort.z -= RECHTS;
      // Kabinen und Eingangstüren sind für die Möbelsuche zu: dort zählt der vorgesehene Weg. Wer noch unterwegs ist, kommt erst einmal normal dorthin.
      const durch = !f.sitz?.ruhig && !f.sitz?.tuer && !f.tuergang ? 0 : f.geht || f.tuergang ? Math.max(1, weg.length - (f.unterwegs ? 1 : 0)) : 1;
      leute.schicken(f, weg, { erscheint, verschwindet: f.geht && !f.tuergang, tuer: durch });
    }
  }

  // Setzt nur die Haltung (Beine, Arme, Wippen) und bewegt die Figur nicht. laeuft: true oder Meter pro Sekunde. f.bewaffnet: beide Arme halten die Waffe.
  function gehbild(f, dt, laeuft) {
    const dabei = f.automat && !f.unterwegs && !f.sitz?.ruhig, schaut = dabei && f.sitz.tribuene, spielt = dabei && !schaut, rolle = f.g?.userData.merkmale?.rolle;
    if (schaut) zuschauen(f);
    haltung(f, dt, { laeuft: laeuft === true ? 1.2 : Number(laeuft) || 0, schaut: schaut ? f.schaut : undefined, art: schaut ? (f.jubelt ? 'jubeln' : 'stehen') : spielt ? 'spielen' : rolle === 'croupier' && !f.tisch ? 'personal' : rolle, zug: (f.automat ?? f.tisch)?.zug, ruhig: ruhig.matches });
  }

  function figurBewegen(f, dt) {
    const { g } = f;
    if (!f.gelenke) return autoFahren(f, dt);
    g.visible = f.da !== false;
    if (f.tuergang === 'drin') return;
    g.position.y = aufPodest(g.position.x, g.position.z);
    const soll = f.unterwegs ? f.richtung ?? g.rotation.y : f.blick ?? 0;
    const unterschied = Math.atan2(Math.sin(soll - g.rotation.y), Math.cos(soll - g.rotation.y));
    g.rotation.y += Math.max(-dt * 6.5, Math.min(dt * 6.5, unterschied * Math.min(1, dt * 9)));
    f.dreh = g.rotation.y;
    gehbild(f, dt, f.laeuft);
  }

  function autoFahren(f, dt) {
    const { g } = f;
    let rest = TEMPO * 1.7 * dt, laeuft = false;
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
  }

  // Drehtür: Von jeder Seite tritt einer nach dem anderen vor, wartet auf ein freies Viertel und geht dann mit den Flügeln im Halbkreis mit. Der Nächste rückt schon nach.
  // Winkel zählen von aussen über rechts nach innen, die Flügel stehen bei t.winkel plus Vielfachen von 90 Grad. Hinein geht es rechts, hinaus links.
  const VIERTEL = Math.PI / 2, normal = (w) => Math.atan2(Math.sin(w), Math.cos(w));
  function drehtuerenBewegen(dt) {
    for (const t of automaten.flatMap((a) => a.tueren ?? [])) {
      if (t.art !== 'dreh') continue;
      t.schlange = t.schlange.filter((f) => f.tuergang);
      t.raus = t.raus.filter((f) => f.tuergang);
      t.viertel = t.viertel.map((f) => (f?.tuergang ? f : null));
      const dran = [t.schlange, t.raus].map((liste, innen) => {
        const vor = (f, ...weg) => { f.tuergang = weg.length ? 'nach' : 'hin'; figurSchicken(f, ...(weg.length ? weg : f.sitz.ende)); return f; };
        let vorne = liste.find((f) => f.tuergang === 'hin' || f.tuergang === 'warten'), zweiter = liste.find((f) => f.tuergang === 'nach');
        if (!vorne && zweiter) { vorne = vor(zweiter); zweiter = null; }
        const naechster = !zweiter && liste.find((f) => f.tuergang === 'bereit' && !f.weg.length); // wer noch auf dem Weg ist, kommt später dran
        if (naechster && vorne) { const { x, z } = naechster.sitz.ende[0]; vor(naechster, new THREE.Vector3(x, 0, z + (innen ? -0.65 : 0.65))); } else if (naechster) vorne = vor(naechster);
        return vorne;
      });
      t.tempo += ((dran.some(Boolean) || t.viertel.some(Boolean) ? 1.9 : 0.35) - t.tempo) * Math.min(1, dt * 4);
      t.winkel += t.tempo * dt;
      t.kreuz.rotation.y = t.winkel;
      dran.forEach((f, innen) => { // innen: 0 kommt von aussen, 1 von innen
        if (f?.tuergang === 'hin' && !f.weg.length) { f.tuergang = 'warten'; f.blick = innen * Math.PI; }
        else if (f?.tuergang === 'warten') {
          const mitte = (k) => normal(t.winkel + VIERTEL * (k + 0.5) - innen * Math.PI); // Mitte des Viertels k, 0 = genau vor ihm
          const k = [0, 1, 2, 3].find((n) => !t.viertel[n] && mitte(n) > -0.3 && mitte(n) < 0.05); // kurz vorher, dann holt sie ihn beim Eintreten ein
          if (k === undefined) return;
          const dx = f.g.position.x - t.x, dz = f.g.position.z - t.z;
          t.viertel[k] = f;
          Object.assign(f, { tuergang: 'drin', innen, drehAb: t.winkel - mitte(k), drehRadius: Math.hypot(dx, dz), drehVersatz: normal(mitte(k) - Math.atan2(dx, dz) + innen * Math.PI) }); // versatz: so weit neben der Mitte des Viertels tritt er ein
        }
      });
      t.schlange = t.schlange.filter((f) => f.tuergang !== 'drin');
      t.raus = t.raus.filter((f) => f.tuergang !== 'drin');
      t.viertel.forEach((f, k) => {
        if (!f) return;
        f.drehVersatz *= Math.max(0, 1 - dt * 5);
        const weiter = t.winkel - f.drehAb - f.drehVersatz, a = weiter + f.innen * Math.PI, weit = dt * 3.2, soll = weiter > 2.45 ? t.radius + 0.6 : t.radius * 0.56;
        if (weiter > 3) { // auf der anderen Seite angekommen, ab hier geht er selbst weiter
          t.viertel[k] = f.tuergang = null;
          figurSchicken(f, ...(f.danach ?? [new THREE.Vector3(t.x + 1.1, 0, t.z - t.radius - 2.2)]));
          return;
        }
        f.drehRadius += Math.max(-weit, Math.min(weit, soll - f.drehRadius));
        f.g.position.set(t.x + Math.sin(a) * f.drehRadius, 0, t.z + Math.cos(a) * f.drehRadius);
        const blick = Math.atan2(-Math.cos(a), Math.sin(a));
        f.g.rotation.y += normal(blick - f.g.rotation.y) * Math.min(1, dt * 10);
      });
    }
  }

  // Wer nach Hause geht, kommt durch die Tür heraus und geht weg: Gäste nach links, VIPs nach rechts.
  function hinausSchicken(f, spur, weg, nr = 0) {
    const { tuer: t, x } = spur, z = plan.stellplaetze[0][1];
    Object.assign(f, { geht: true, kommt: true, spur, sitz: { tuer: t } });
    f.g.rotation.y = Math.PI;
    if (t.art === 'dreh') { // drinnen stellen sie sich links an, rechts kommen die anderen herein
      f.g.position.set(t.x - 1.1, 0, z - t.radius - 2.9);
      Object.assign(f, { tuergang: 'bereit', danach: weg });
      f.sitz.ende = [new THREE.Vector3(t.x, 0, z - t.radius - 0.5)];
      figurSchicken(f, new THREE.Vector3(t.x - 0.75 - (nr % 2) * 0.7, 0, z - t.radius - 1.3 - Math.floor(nr / 2) * 0.6));
      t.raus.push(f);
    } else {
      f.g.position.set(x, 0, z - 2.8);
      figurSchicken(f, ...weg);
    }
    szene.add(f.g);
  }
  function herauskommen() {
    const a = automaten[0];
    if (!a?.raus || !drinnen.length) return;
    if (ruhig.matches) { drinnen = []; return; }
    const [person] = drinnen;
    const vip = person.vip && a.vipRaus, spur = vip || a.raus[rausNr % a.raus.length], z = plan.stellplaetze[0][1];
    if (auftritt && spur.tuer === auftritt.tuer) return; // solange der Diamant-VIP kommt oder geht, bleibt seine Tür für ihn frei
    if (spur.tuer.art === 'dreh' ? spur.tuer.raus.length > 2 : [...figuren.values()].some((f) => f.spur === spur && !f.da)) return; // einer nach dem anderen
    if (figuren.size >= ANDRANG) return;
    drinnen.shift();
    const { id } = person, g = (person.vip ? vipBauen : gastBauen)(id), f = { g, gelenke: gelenkeVon(g), weg: [], platz: null, automat: null, person };
    const p = (x, dz) => new THREE.Vector3(x, 0, z + dz), vorne = vip ? 6.9 : plan.tor.vorn + 2.2;
    figuren.set(`raus${rausNr++}`, f);
    hinausSchicken(f, spur, [p(spur.x, vorne), p(vip ? plan.breite / 2 + 6 : -plan.breite / 2 - 7, vorne)], rausNr % 4);
  }

  function bewegen(dt) {
    drehtuerenBewegen(dt);
    herauskommen();
    auftrittBewegen(dt);
    begleiterBewegen();
    putzenBewegen(dt);
    kellnerBewegen(dt);
    if (figuren.size) {
      for (const f of figuren.values()) if (f.gelenke) wegAnmelden(f);
      leute.schritt(dt);
    }
    for (const [id, f] of figuren) {
      if (f.tuergang === 'drin') gehbild(f, dt, true); else figurBewegen(f, dt);
      if (f.geht && f.weg.length && f.sitz?.tuer?.fluegel && Math.abs(f.g.position.z - plan.stellplaetze[0][1]) < 3.3) f.sitz.tuer.oeffnen = 0.3; // offen, solange jemand in der Nähe hindurch will
      if (f.geht && !f.weg.length && !f.tuergang) {
        szene.remove(f.g);
        figuren.delete(id);
      }
    }
    const stehende = [...personal, ...eintreiber, ...tuersteher, gastgeberin, ...automaten.map((a) => a.mitarbeiter)].filter(Boolean);
    for (const f of stehende) gehbild(f, dt, 0);
    schatten.stellen([...[...figuren.values()].filter((f) => f.gelenke), ...stehende].map((f) => f.g));
    rennbahn?.schritt(dt, ruhig.matches);
    for (const a of geraete()) {
      a.zug = Math.max(0, a.zug - dt * 2.4);
      if (a.dreht) a.dreht.rotation.y += dt * (0.6 + a.zug * 5);
      for (const t of a.tueren ?? []) if (t.fluegel) { // Schiebetür: offen steht jeder Flügel ganz vor der festen Scheibe daneben
        t.oeffnen = Math.max(0, t.oeffnen - dt);
        t.offen += ((t.oeffnen > 0 ? 1 : 0) - t.offen) * Math.min(1, dt * 7);
        if (t.art === 'vip') t.fluegel.forEach((f, k) => { f.rotation.y = k ? Math.PI - t.offen * 1.5 : t.offen * 1.5; }); // schwingt nach innen auf
        else t.fluegel.forEach((f, k) => { f.position.x = t.x + (k ? 1 : -1) * t.breite * (0.25 + t.offen * 0.5); });
      }
      if (a.wechsel) wechselBewegen(a, dt);
      if (a.summe) { const { x, z } = a.g.position; betragZeigen(a.summe, { x, z: z + 1.3 }, a.hoehe); a.summe = 0; } // nach dem Rennen eine Summe je Tribüne statt dreissig gleicher Beträge
      if (a.gefallen) a.anschreiben(dt);
      if (a.hebel) a.hebel.rotation.x = -Math.sin(a.zug * Math.PI) * 0.9;
      if (!ruhig.matches) a.modell?.bewegen?.(leuchtuhr);
    }
    if (!ruhig.matches) leuchtzeit(leuchtuhr += dt);
    funken.schritt(dt);
    for (let i = texteInLuft.length - 1; i >= 0; i--) {
      const x = texteInLuft[i];
      x.alter += dt;
      x.t.position.y += dt * 0.7;
      if (x.alter > 0.9) { szene.remove(x.t); texteInLuft.splice(i, 1); }
    }
    (huelle ?? fassade)?.bewegen(leuchtuhr);
    zier?.bewegen(leuchtuhr, ruhig.matches ? 0 : dt);
    if (einzug !== null) { // neue Wände wachsen aus dem Boden und federn etwas nach, dann kommt das Schild
      einzug += dt / EINZUG;
      waende().scale.y = einzug >= 1 ? 1 : Math.max(0.02, 1 - Math.exp(-4.5 * einzug) * Math.cos(5.5 * einzug));
      zier.g.scale.setScalar(einzug > 0.5 ? 1 : 0.001);
      if (einzug >= 1) einzug = null;
    }
    if (flug) {
      flug.t = Math.min(1, flug.t + dt * 1.6);
      const u = flug.t * flug.t * (3 - 2 * flug.t);
      kamera.position.lerpVectors(flug.vonOrt, flug.ort, u);
      blick.lerpVectors(flug.vonZiel, flug.ziel, u);
      kamera.lookAt(blick);
      versatz.lerpVectors(flug.vonVersatz, flug.versatz, u);
      ausschnittSetzen();
      if (flug.t >= 1) { flug = null; pendelzeit = 0; }
    } else if (fokus) {
      kamera.position.lerp(fokus.ort, 1 - Math.exp(-dt * 2.6));
      blick.lerp(fokus.ziel, 1 - Math.exp(-dt * 3.5));
      kamera.lookAt(blick);
    } else if (nah && rennbahn) rennenVerfolgen(dt);
    else if (!nah) {
      const allein = ansicht === 'pendelt' && !ruhig.matches; // langsam pendeln, immer von der Mitte aus beginnend
      if (allein) pendelzeit += dt;
      const nach = ruhig.matches ? 1 : 1 - Math.exp(-dt * DREHEN.folgt);
      winkel += ((allein ? PENDEL.winkel * Math.sin((pendelzeit / PENDEL.sekunden) * Math.PI * 2) : gedreht) - winkel) * nach;
      zoom += (gezoomt - zoom) * nach;
      mitte.lerp(verschoben, nach);
      standort(winkel, kamera.position);
      blick.copy(ANSICHT.ziel).add(mitte);
      kamera.lookAt(blick);
    }
  }

  function ausschnittSetzen() {
    const b = behaelter.clientWidth, h = behaelter.clientHeight;
    if (versatz.length() > 0.5) kamera.setViewOffset(b, h, versatz.x, versatz.y, b, h); else if (kamera.view?.enabled) kamera.clearViewOffset();
  }

  const schaerfe = schaerfeBauen(), punkte = () => Math.min(devicePixelRatio, FEIN);
  function anpassen() {
    const b = behaelter.clientWidth, h = behaelter.clientHeight;
    if (!b || !h) return;
    renderer.setPixelRatio(punkte() * schaerfe.anteil);
    renderer.setSize(b, h, false);
    kamera.aspect = b / h;
    kamera.fov = Math.min(62, Math.max(42, 62 - (kamera.aspect - 1) * 40));
    kamera.updateProjectionMatrix();
    abstandSetzen();
    ausschnittSetzen();
    if (nah) nahFliegen();
    if (steht) { renderer.render(szene, kamera); schilderStellen(); } // nach dem Ändern der Grösse wäre das Bild sonst leer
  }
  new ResizeObserver(anpassen).observe(behaelter);
  anpassen();
  // Schon jetzt vorbereiten, sonst stockt das Bild beim allerersten Funken und beim ersten Gast, im Rock oder in Hosen
  for (const g of [funken.g, ...[true, false].map((rock) => figurHolen(GAESTE.find((o) => (o.kleidung === 'kleid' || o.rock !== undefined) === rock)))]) renderer.compile(g, kamera, szene);

  // Nur rechnen, solange die Halle zu sehen ist.
  let sichtbar = true, vorher = performance.now();
  new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; }).observe(behaelter);
  const schleife = (jetzt) => {
    const ms = jetzt - vorher;
    if (ms < KUERZESTES) return;
    vorher = jetzt;
    if (sichtbar && schaerfe.bild(ms, Math.min(1, GROB / punkte()))) anpassen();
    bewegen(Math.min(0.1, ms / 1000));
    schilderStellen();
    if (sichtbar) renderer.render(szene, kamera);
  };
  renderer.setAnimationLoop(schleife);
  // Pause: Das letzte Bild bleibt stehen, gezeichnet und gerechnet wird nichts mehr.
  function anhalten(ja) {
    steht = ja;
    renderer.setAnimationLoop(ja ? null : schleife);
  }
  behaelter.leistung = renderer.info; // zum Messen der Zeichenaufrufe

  const schnittstelle = { atmosphaere: true, zeichnen, ereignis, anhalten, diaImBild, diaNah, platzMachen, nahansicht, ansichtWaehlen, rennwahl, rennlage: () => rennbahn?.lage() ?? null, rennklang: () => rennbahn?.klang() ?? null };
  return schnittstelle;
}
