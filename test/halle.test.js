// Die Halle als Ganzes, ohne Browser: was beim Ausbauen, Putzen, Zurücksetzen und Zimmerwechsel wirklich im Raum steht.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B, behaelter, bewegung, laufen } from './buehne.js';
import * as sp from '../js/spiel.js';
import { ZIMMER, DRECK, SCHMUCK } from '../js/balance.js';
const { Matrix4 } = await import('../lib/three.module.min.js');
const { halleBauen, grundriss } = await import('../js/halle.js');
const { automatHolen } = await import('../js/teile/automaten.js');
const { figurHolen, FIG_PERSONAL } = await import('../js/teile/figur.js');
const { tischHolen } = await import('../js/teile/tische.js');
const { umgebungLesen } = await import('../js/teile/gehen.js');

const halle = halleBauen(behaelter), CRASH = sp.nummer('crash');
function haus(aendern) { // alle Zimmer offen, sauber, Automaten und Crash gut besetzt
  const s = sp.neuerSpielstand();
  s.kasse = 1e200; s.raten = 3; s.rivale.besiegt = true;
  while (s.zimmer.length < ZIMMER.length) sp.zimmerKaufen(s);
  for (const z of s.zimmer) z.dreck = 0;
  s.aktuell = 0;
  Object.assign(s.zimmer[0], { groesse: 2, einheiten: 7 });
  Object.assign(s.zimmer[CRASH], { groesse: 1, einheiten: 5 });
  aendern?.(s);
  return s;
}
// Spiel und Bilder zusammen, je Bild 1/30 Sekunde
let zaehler = 0;
function spielen(s, sekunden, { dunkel = false, rng = () => 0.5, je } = {}) {
  laufen(sekunden, { je: () => { if (++zaehler % 3 === 0) { for (const e of sp.schritt(s, 0.1, rng)) halle.ereignis(e); halle.zeichnen(s, dunkel); } je?.(); } });
}
// ---- Ablesen, was im Raum steht ----
const zuHebel = new Map(), ersteForm = (o) => { let g; o.traverse((x) => { g ??= x.isMesh ? x.geometry : undefined; }); return g; };
for (const spiel of ['automat', 'crash', 'mines']) for (let g = 0; g < 6; g++) zuHebel.set(ersteForm(automatHolen({ generation: g, farbe: 1, spiel }).hebel), g);
function automaten() {
  const liste = [];
  B.szene.traverse((o) => {
    if (!o.userData.umriss) return;
    const innen = o.children[0].children[0];
    let gen, schirm;
    o.traverse((x) => { if (x.isMesh) { gen ??= zuHebel.get(x.geometry); if (x.name === 'anzeige') schirm = x.material.map.image; } });
    liste.push({ gen, modelle: o.children.length, schief: Math.abs(innen.scale.x - innen.scale.y) > 1e-9, schirm, ort: [o.position.x, o.position.z] });
  });
  return liste;
}
const gens = () => [...new Set(automaten().map((a) => a.gen))].join();
const gerade = () => automaten().every((a) => !a.schief && a.modelle === 1);
const effekt = () => B.szene.children.some((o) => o.visible && o.children.some((c) => c.isInstancedMesh));
const putzkraft = () => B.szene.children.find((o) => o.userData.merkmale?.rolle === 'putzkraft' && o.visible);
const flecken = () => { let n = 0; B.szene.children.forEach((g) => g.children.forEach((o) => { if (o.isMesh && o.visible && o.geometry.index && o.material.transparent && Number.isFinite(o.geometry.drawRange.count)) n += o.geometry.drawRange.count / 6; })); return n; };

test('Ausbauen: an der Schwelle tauschen alle nacheinander, in höchstens 1.5 Sekunden, danach steht alles gerade', () => {
  const s = haus();
  halle.zeichnen(s); spielen(s, 0.5);
  assert.equal(gens(), '0');
  s.zimmer[0].stufen.einsatz = 9; spielen(s, 0.4);
  assert.ok(!effekt() && gens() === '0', 'vor der Schwelle passiert nichts');
  s.zimmer[0].stufen.einsatz = 10;
  let anfang = null, gemischt = false, t = 0, fertig = null;
  spielen(s, 3, { je: () => { t += 1 / 30; if (effekt() && anfang === null) anfang = t; if (gens().length > 1) gemischt = true; if (anfang !== null && fertig === null && gens() === '1' && gerade()) fertig = t - anfang; } });
  assert.ok(gemischt, 'nacheinander, nicht alle auf einmal');
  assert.ok(fertig > 0.4 && fertig <= 1.55, `dauert ${fertig} s`);
  assert.ok(!effekt() && gens() === '1' && gerade());
  s.zimmer[0].stufen.einsatz = 100; spielen(s, 3);
  assert.equal(gens(), '5', 'mehrere Stufen auf einmal: gleich die höchste');
});

test('Ausbauen: beim Laden, beim Zurücksetzen und mit „weniger Bewegung“ ohne Effekt', () => {
  let s = haus((x) => { x.zimmer[0].stufen.einsatz = 75; }), gesehen = false;
  const je = () => { gesehen ||= effekt(); };
  spielen(s, 1, { je });
  assert.ok(gens() === '4' && !gesehen, 'geladen');
  s = haus(); halle.zeichnen(s); laufen(0.03);
  assert.equal(gens(), '0', 'zurückgesetzt, schon im ersten Bild');
  spielen(s, 1, { je });
  assert.ok(!gesehen && gerade());
  bewegung.matches = true;
  try { s.zimmer[0].stufen.einsatz = 50; spielen(s, 0.2, { je }); assert.ok(gens() === '3' && !gesehen && gerade(), 'weniger Bewegung'); } finally { bewegung.matches = false; }
});

test('Büro: Solange ein Fenster den Raum verdunkelt, warten die Automaten, und in einem anderen Zimmer stehen beim Besuch kurz noch die alten', () => {
  const s = haus(); spielen(s, 0.5);
  s.zimmer[0].stufen.einsatz = 25; spielen(s, 1, { dunkel: true });
  assert.ok(gens() === '0' && !effekt());
  spielen(s, 3);
  assert.equal(gens(), '2');
  for (const dunkel of [false, true]) { // über „Anschauen“ und über „Räume“, dort ist beim Wechsel noch ein Fenster offen
    s.zimmer[CRASH].stufen.einsatz += 25;
    const alt = Math.min(5, [0, 2, 3][s.zimmer[CRASH].stufen.einsatz / 25 - 1]), neu = [2, 3][s.zimmer[CRASH].stufen.einsatz / 25 - 1];
    s.aktuell = CRASH;
    halle.zeichnen(s, dunkel);
    if (dunkel) laufen(0.1);
    let t = 0, ab = null;
    spielen(s, 3, { je: () => { t += 1 / 30; if (ab === null && gens() !== String(alt)) ab = t; } });
    assert.ok(ab > 0.45 && ab < 1, `die alten stehen noch ${ab} s da`);
    assert.equal(gens(), String(neu));
    s.aktuell = 0; spielen(s, 0.3);
  }
});

test('Mitten im Wechsel: Zimmer wechseln, vergrössern, noch einmal ausbauen, einen Automaten dazukaufen', () => {
  const s = haus(); spielen(s, 0.5);
  s.zimmer[0].stufen.einsatz = 25; spielen(s, 0.4); s.aktuell = 1; spielen(s, 0.2);
  assert.ok(!effekt() && !automaten().length, 'in der Bar ist nichts davon übrig');
  s.aktuell = 0; spielen(s, 0.2);
  assert.ok(gens() === '2' && gerade());
  s.zimmer[0].stufen.einsatz = 50; spielen(s, 0.4); s.zimmer[0].groesse = 3; spielen(s, 0.2);
  assert.ok(gens() === '3' && gerade(), 'vergrössert');
  s.zimmer[0].stufen.einsatz = 75; spielen(s, 0.3); s.zimmer[0].stufen.einsatz = 100; s.zimmer[0].einheiten = 8; spielen(s, 3);
  assert.ok(gens() === '5' && gerade() && automaten().length === 8);
});

test('Automaten und Crash: Es stehen genau so viele Geräte da, wie gekauft sind, jedes an seinem Platz in der Reihe', () => {
  const s = haus();
  for (const nr of [0, CRASH]) for (const [groesse, platz] of ZIMMER[nr].plaetze.entries()) for (const einheiten of [1, platz]) {
    s.aktuell = nr; Object.assign(s.zimmer[nr], { groesse, einheiten }); halle.zeichnen(s); laufen(0.04);
    assert.deepEqual(automaten().map((a) => a.ort), grundriss(nr, { groesse, einheiten }, 0).stellplaetze.slice(0, einheiten).map(([x, z]) => [x, z]), `${ZIMMER[nr].id}, Grösse ${groesse}`);
  }
});

// ---- Selbst spielen: Was die Kamera vom ersten Gerät zeigt ----
// Rahmen des Geräts in Bildpunkten, welcher Anteil davon hinter anderen Geräten steckt, und wie viele Ecken von dem, was über Kopfhöhe hängt, davor liegen. Leute dürfen davorstehen.
function nahbild() {
  const { clientWidth: b, clientHeight: h } = behaelter, k = B.kamera, rahmen = [Infinity, Infinity, -Infinity, -Infinity], tiefen = new Map(), kasten = (x, y) => Math.floor(x / 8) * 1e4 + Math.floor(y / 8), geraete = [], anderes = [];
  k.updateMatrixWorld();
  const ecken = (o) => { // je Ecke [quer, hoch im Bild, Entfernung, Höhe im Raum]
    const w = o.matrixWorld.elements, e = new Matrix4().multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse).multiply(o.matrixWorld).elements, { array: p, count } = o.geometry.attributes.position, l = new Float64Array(count * 4);
    for (let i = 0; i < count; i++) { const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], t = e[3] * x + e[7] * y + e[11] * z + e[15]; l[i * 4] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / t + 1) / 2 * b; l[i * 4 + 1] = (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / t) / 2 * h; l[i * 4 + 2] = t; l[i * 4 + 3] = w[1] * x + w[5] * y + w[9] * z + w[13]; }
    return l;
  };
  B.szene.traverse((o) => { if (o.userData.umriss || o.userData.felder) geraete.push(o); });
  const [erstes, ...nachbarn] = geraete.map((g) => { const l = []; g.children.find((c) => !c.userData.mensch).traverse((o) => { if (o.isMesh && !o.userData.schein) l.push(o); }); return l; });
  for (const o of erstes) { // Dreiecke abtasten: wie nah ist das Gerät in jedem Kästchen von 8 Punkten?
    const { index, attributes: { position } } = o.geometry, l = ecken(o), n = index?.count ?? position.count;
    for (let i = 0; i < n; i += 3) {
      const [p, q, r] = [0, 1, 2].map((d) => { const j = 4 * (index ? index.getX(i + d) : i + d); return l.subarray(j, j + 3); }), s = Math.ceil(Math.max(Math.hypot(q[0] - p[0], q[1] - p[1]), Math.hypot(r[0] - p[0], r[1] - p[1]), Math.hypot(r[0] - q[0], r[1] - q[1])) / 8) || 1;
      for (const [x, y] of [p, q, r]) { rahmen[0] = Math.min(rahmen[0], x); rahmen[1] = Math.min(rahmen[1], y); rahmen[2] = Math.max(rahmen[2], x); rahmen[3] = Math.max(rahmen[3], y); }
      for (let a = 0; a <= s; a++) for (let c = 0; c <= s - a; c++) { const [x, y, t] = [0, 1, 2].map((d) => p[d] + (q[d] - p[d]) * a / s + (r[d] - p[d]) * c / s), wo = kasten(x, y); if (!(tiefen.get(wo) < t)) tiefen.set(wo, t); }
    }
  }
  const lesen = (o) => { if (!o.visible || o.userData.umriss || o.userData.felder || o.userData.mensch) return; if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.material.transparent) anderes.push(o); o.children.forEach(lesen); };
  lesen(B.szene);
  const davor = (liste, ab) => liste.flatMap((o) => { const l = ecken(o), orte = []; for (let i = 0; i < l.length; i += 4) { const wo = kasten(l[i], l[i + 1]); if (l[i + 3] >= ab && l[i + 2] > 0 && l[i + 2] < tiefen.get(wo) - 0.1) orte.push(wo); } return orte; });
  return { rahmen, haengt: davor(anderes, 2).length, verdeckt: new Set(davor(nachbarn.flat(), 0)).size / tiefen.size };
}
const passt = ([x0, y0, x1, y1], [links, oben, rechts, unten]) => x0 >= links && y0 >= oben && x1 <= rechts && y1 <= unten, fuellt = ([x0, y0, x1, y1], [links, oben, rechts, unten]) => Math.max((x1 - x0) / (rechts - links), (y1 - y0) / (unten - oben));
const FREI = [[0, 150, 430, 820], [0, 210, 270, 660], [0, 150, 900, 860]]; // schmal wie neben dem Fenster, noch schmaler, und breit wie auf sehr breiten Bildschirmen

test('Selbst spielen: In jedem Zimmer und jeder Grösse steht das ganze erste Gerät gross im freien Teil des Bildes, und nichts hängt davor', () => {
  for (const nr of ZIMMER.keys()) if (sp.selbstMoeglich(nr) && ZIMMER[nr].spiel !== 'rennen') for (const [groesse, einheiten] of ZIMMER[nr].plaetze.entries()) { // beim Rennen folgt die Kamera dem eigenen Tier, siehe rennbahn.test.js
    const stufe = [0, 50, 100, 10, 75, 25][(groesse + nr) % 6]; // jede Generation kommt vor
    halle.zeichnen(haus((s) => { s.aktuell = nr; Object.assign(s.zimmer[nr], { groesse, einheiten }); Object.assign(s.zimmer[nr].stufen, { einsatz: stufe, werbung: 15, getraenke: 15, personal: 12 }); })); laufen(0.1);
    for (const frei of FREI) {
      halle.nahansicht(frei); laufen(0.8);
      const { rahmen, haengt, verdeckt } = nahbild(), was = `${ZIMMER[nr].id}, Grösse ${groesse}, Stufe ${stufe}, frei ${frei}`;
      assert.ok(passt(rahmen, frei), `${was}: Das Gerät steht bei ${rahmen.map(Math.round)}`);
      assert.ok(fuellt(rahmen, frei) > 0.75, `${was}: füllt nur ${Math.round(fuellt(rahmen, frei) * 100)} %`);
      assert.equal(haengt, 0, `${was}: Es hängt etwas davor`);
      assert.ok(verdeckt < 0.02, `${was}: Nachbarn verdecken ${(verdeckt * 100).toFixed(1)} %`);
    }
  }
  halle.nahansicht(null); laufen(0.8);
});

test('Selbst spielen: Auch wenn das Gerät dabei wechselt, das Fenster eine andere Grösse bekommt oder das Zimmer neu gebaut wird, passt es, und danach sieht man wieder das ganze Zimmer', () => {
  const s = haus(), [frei] = FREI, { clientWidth, clientHeight } = behaelter; s.dia.kommt = Infinity;
  spielen(s, 0.5); halle.nahansicht(frei); spielen(s, 0.1);
  for (const stufe of [10, 25, 50, 75, 100]) { s.zimmer[0].stufen.einsatz = stufe; spielen(s, 2.5); const { rahmen } = nahbild(); assert.ok(passt(rahmen, frei) && fuellt(rahmen, frei) > 0.9, `Stufe ${stufe}: ${rahmen.map(Math.round)}`); }
  try {
    Object.assign(behaelter, { clientWidth: 1100, clientHeight: 700 }); B.anpassen(); halle.nahansicht([0, 150, 290, 620]); laufen(0.8);
    assert.ok(passt(nahbild().rahmen, [0, 150, 290, 620]), 'kleineres Fenster');
  } finally { Object.assign(behaelter, { clientWidth, clientHeight }); B.anpassen(); }
  halle.nahansicht(frei); laufen(0.8);
  s.zimmer[0].groesse = 3; halle.zeichnen(s); laufen(1 / 30);
  assert.ok(passt(nahbild().rahmen, frei), 'vergrössert: schon im ersten Bild danach');
  s.aktuell = 1; halle.zeichnen(s); laufen(0.1); // in der Bar kann man nicht selbst spielen, dort schliesst die Anzeige das Fenster
  halle.nahansicht(null); s.aktuell = 0; halle.zeichnen(s); laufen(1);
  assert.ok(!B.kamera.view?.enabled && fuellt(nahbild().rahmen, [0, 0, clientWidth, clientHeight]) < 0.35, 'zurück im ganzen Zimmer');
});

// ---- Spieltische ----
const zuTisch = new Map(), TISCHZIMMER = ['blackjack', 'roulette', 'poker'];
for (const spiel of TISCHZIMMER) for (let g = 0; g < 6; g++) zuTisch.set(ersteForm(tischHolen({ spiel, generation: g }).g), `${spiel} ${g}`);
function tische() {
  const liste = [];
  B.szene.traverse((o) => {
    if (!o.userData.felder) return;
    const modelle = o.children.filter((k) => !k.userData.mensch), innen = modelle[0].children[0];
    let turm;
    o.traverse((x) => { if (x.isMesh && x.material.map?.image.height === 384) turm = x.material.map.image.texte; });
    liste.push({ gen: zuTisch.get(ersteForm(modelle[0])), modelle: modelle.length, schief: Math.abs(innen.scale.x - innen.scale.y) > 1e-9, croupier: o.children.find((k) => k.userData.mensch), turm });
  });
  return liste;
}
const tischgens = () => [...new Set(tische().map((t) => t.gen))].join();
const amTisch = (id, aendern) => { const nr = sp.nummer(id), s = haus((x) => { x.aktuell = nr; Object.assign(x.zimmer[nr], { groesse: 1, einheiten: 4 }); }); aendern?.(s.zimmer[nr]); s.dia.kommt = Infinity; return s; };

test('Tische: wechseln an jeder Schwelle nacheinander, der Croupier und die Hindernisse bleiben, dazugekaufte erscheinen mit Licht', () => {
  for (const id of TISCHZIMMER) {
    const s = amTisch(id), z = s.zimmer[s.aktuell];
    halle.zeichnen(s); spielen(s, 1);
    assert.equal(tischgens(), `${id} 0`);
    const leute = tische().map((t) => t.croupier), moebel = () => umgebungLesen(B.szene).moebel.map(String).sort().join(';'), umriss = tische().length && umgebungLesen(B.szene).steht.length;
    assert.ok(leute.length === 4 && leute.every(Boolean) && umriss >= 4, id);
    z.gaeste.length = 0;
    for (const [n, stufe] of [10, 25, 50, 75, 100].entries()) {
      z.stufen.einsatz = stufe;
      let gemischt = false, licht = false, dauer = 0, fertig = null;
      spielen(s, 2.5, { je: () => { dauer += 1 / 30; licht ||= effekt(); const alle = tische(); if (new Set(alle.map((t) => t.gen)).size > 1) gemischt = true; if (fertig === null && alle.every((t) => t.gen === `${id} ${n + 1}` && !t.schief && t.modelle === 1)) fertig = dauer; } });
      assert.ok(licht && gemischt && fertig < 1.6, `${id} ${n + 1}: Licht ${licht}, nacheinander ${gemischt}, fertig nach ${fertig} s`);
      assert.deepEqual(tische().map((t) => t.croupier), leute, `${id}: derselbe Croupier`);
    }
    z.groesse = 2; spielen(s, 0.3); z.einheiten = 5; // vergrössert, dann einen Tisch dazugekauft
    let licht = false; spielen(s, 0.2, { je: () => { licht ||= effekt(); } });
    assert.ok(licht && tische().length === 5 && tischgens() === `${id} 5`);
    spielen(s, 1);
    assert.ok(tische().every((t) => !t.schief && t.modelle === 1), id);
    // Der Weg um die Tische ist in jeder Generation derselbe
    const vorher = moebel(); z.stufen.einsatz = 0; spielen(s, 1); assert.ok(tischgens() === `${id} 0` && moebel() === vorher, `${id}: zurückgesetzt, gleicher Umriss`);
  }
});

test('Roulette: Auf dem Turm stehen genau die Zahlen, die an diesem Tisch gefallen sind, die neueste oben', () => {
  const s = amTisch('roulette', (z) => { Object.assign(z.stufen, { einsatz: 50, werbung: 15, personal: 12 }); }), echt = halle.ereignis, gefallen = [[], [], [], []];
  let saat = 11;
  halle.zeichnen(s);
  halle.ereignis = (e) => { if (e.art === 'runde' && e.zimmer === s.aktuell) gefallen[Math.floor(e.gast.platz / 4)].unshift(e.ergebnis.zahl); echt(e); };
  try { spielen(s, 30, { rng: () => (saat = (saat * 16807) % 2147483647) / 2147483647 }); } finally { halle.ereignis = echt; }
  laufen(1); // auch die letzte steht jetzt da
  const alle = tische();
  assert.equal(alle.length, 4);
  assert.ok(gefallen.some((l) => l.length > 8), 'es wurde gespielt');
  alle.forEach(({ turm }, i) => { const soll = gefallen[i].slice(0, 7).map(String); assert.deepEqual(turm.slice(-soll.length || turm.length), soll, `Tisch ${i + 1}`); });
});

// ---- Wände, Schmuck und Personal ----
const huelle = () => { let g; B.szene.traverse((o) => { if (o.name.startsWith('Stil ')) g = o; }); return g; };
const koerper = (g) => { let n; g.traverse((o) => { if (o.isSkinnedMesh) n = o.geometry; }); return n; }, kleidung = new Map(Object.entries(FIG_PERSONAL).flatMap(([art, l]) => l.map((o) => [koerper(figurHolen(o)), art])));
const personal = () => { const da = []; B.szene.traverseVisible((o) => { if (o.userData.mensch && kleidung.has(koerper(o))) da.push(kleidung.get(koerper(o))); }); return da.sort(); };

test('Vergrössern: Das Zimmer bekommt den nächsten Stil, die Wände wachsen aus dem Boden und stehen nach gut einer Sekunde gerade', () => {
  const s = haus((x) => { Object.assign(x.zimmer[0], { groesse: 0, einheiten: 3 }); });
  halle.zeichnen(s); spielen(s, 0.5);
  assert.equal(huelle().name, 'Stil 0');
  for (const groesse of [1, 2, 3, 4, 5]) {
    s.zimmer[0].groesse = groesse;
    const hoehen = [];
    spielen(s, 1.4, { je: () => { if (huelle().name === `Stil ${groesse}`) hoehen.push(huelle().scale.y); } });
    assert.ok(hoehen[0] < 0.75 && Math.max(...hoehen) < 1.3, `beginnt bei ${hoehen[0].toFixed(2)}, federt bis ${Math.max(...hoehen).toFixed(2)}`);
    assert.equal(hoehen.at(-1), 1);
  }
  let klein = false;
  const je = () => { klein ||= huelle().scale.y !== 1; };
  s.aktuell = CRASH; spielen(s, 0.5, { je });
  s.aktuell = 0; spielen(s, 0.5, { je });
  assert.ok(!klein, 'beim Zimmerwechsel wächst nichts');
  s.aktuell = CRASH; spielen(s, 0.3); s.zimmer[CRASH].groesse = 2; spielen(s, 0.5, { dunkel: true, je });
  assert.ok(!klein && huelle().name === 'Stil 3', 'unter einem dunklen Fenster gleich fertig');
  bewegung.matches = true;
  try { s.zimmer[CRASH].groesse = 3; spielen(s, 0.3, { je }); assert.ok(!klein && huelle().name === 'Stil 4', 'weniger Bewegung'); } finally { bewegung.matches = false; }
});

test('Werbung, Getränke und Personal: Jede Schwelle verändert den Raum, die Stufen dazwischen nicht', () => {
  const s = haus((x) => { x.aktuell = 4; Object.assign(x.zimmer[4], { groesse: 2, einheiten: 6 }); x.zimmer[4].gaeste.length = 0; }), z = s.zimmer[4];
  assert.equal(ZIMMER[4].id, 'blackjack');
  const abdruck = () => { const l = []; B.szene.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.name !== '' || o.material?.isShaderMaterial) l.push(o.geometry.attributes.position.count); }); return l.join(); };
  s.dia.kommt = Infinity;
  spielen(s, 0.4);
  for (const v of ['werbung', 'getraenke']) {
    let vorher = abdruck();
    for (let n = 1; n <= 15; n++) {
      z.stufen[v] = n; halle.zeichnen(s); laufen(0.04);
      const jetzt = abdruck(), schwelle = SCHMUCK[v].find(([ab]) => ab === n)?.[1];
      if (schwelle !== 'kellner') assert.equal(jetzt !== vorher, !!schwelle, `${v} Stufe ${n}`);
      vorher = jetzt;
    }
  }
  assert.ok(personal().every((p) => p === 'aushilfe' || p === 'kellner') && personal().includes('kellner'));
  const erwartet = { 2: ['aushilfe', 'croupier', 'aushilfe'], 3: ['kasse', 'croupier', 'croupier'], 9: ['kasse', 'security', 'croupier'], 12: ['direktor', 'security', 'gala'] };
  for (const [n, [eins, zwei, tisch]] of Object.entries(erwartet)) {
    z.stufen.personal = Number(n); spielen(s, 0.2);
    const da = personal();
    assert.ok(da.includes(eins) && (Number(n) < 9 || da.includes(zwei)), `Stufe ${n}: ${da}`);
    assert.ok(da.filter((p) => p === tisch).length >= 6, `Stufe ${n}: an jedem Tisch ${tisch}, ${da}`);
    assert.equal(da.filter((p) => p !== 'kellner').length, Math.min(5, Math.ceil(n / 2)) + 6, 'so viele Leute wie vorher, dazu sechs Tische');
  }
});

test('Kellner: kommt zur Tür herein, bleibt bei verschiedenen Gästen stehen und nie auf einem Gästeplatz', () => {
  const s = haus((x) => { x.aktuell = 4; Object.assign(x.zimmer[4], { groesse: 2, einheiten: 6 }); x.zimmer[4].stufen.getraenke = 9; }), z = s.zimmer[4], echt = Math.random;
  let saat = 3;
  s.dia.kommt = Infinity;
  Math.random = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
  try {
    const rng = Math.random;
    spielen(s, 12, { rng });
    z.stufen.getraenke = 10;
    const kellner = () => B.szene.children.find((o) => o.userData.merkmale?.rolle === 'kellner' && o.visible), halte = [];
    let steht = 0, vorher = null;
    spielen(s, 60, { rng, je: () => {
      const k = kellner(); if (!k) return;
      const { x, z: zz } = k.position;
      steht = vorher && Math.hypot(x - vorher[0], zz - vorher[1]) < 1e-4 ? steht + 1 : 0;
      vorher = [x, zz];
      if (steht === 25 && !halte.some(([a, b]) => Math.hypot(a - x, b - zz) < 0.4)) halte.push([x, zz]);
    } });
    assert.ok(halte.length >= 5, `hält an ${halte.length} Stellen`);
    z.stufen.getraenke = 0; spielen(s, 15, { rng });
    assert.ok(!kellner(), 'ist gegangen');
  } finally { Math.random = echt; }
});

test('Putzkraft: kommt herein, wischt jeden Fleck einzeln weg, dreht dann ihre Runden und geht, wenn man sie entlässt', () => {
  const s = haus((x) => { x.zimmer[0].dreck = DRECK.hoechstens; });
  spielen(s, 0.5);
  const voll = flecken();
  assert.ok(voll > 20 && !putzkraft(), `${voll} Flecken`);
  sp.putzkraftSetzen(s, 0, true);
  let vorher = voll, grosse = 0;
  spielen(s, 4); assert.ok(putzkraft(), 'ist da');
  spielen(s, 125, { je: () => { const n = flecken(); if (vorher - n > 2) grosse++; vorher = n; } });
  assert.equal(flecken(), 0);
  assert.equal(grosse, 0, 'nie verschwindet viel auf einmal');
  spielen(s, 10); assert.ok(putzkraft(), 'bleibt auch im sauberen Zimmer');
  s.aktuell = 1; spielen(s, 0.3); assert.ok(!putzkraft(), 'in der Bar putzt niemand'); s.aktuell = 0; spielen(s, 0.3);
  assert.ok(putzkraft() && flecken() === 0, 'zurück: schon da');
  sp.putzkraftSetzen(s, 0, false); spielen(s, 14);
  assert.ok(!putzkraft(), 'ist gegangen');
  s.zimmer[0].dreck = 1.5; spielen(s, 5);
  assert.ok(flecken() > voll * 0.3 && flecken() < voll * 0.7, `halb dreckig: ${flecken()} von ${voll}`);
});

test('Speicher: Zimmerwechsel, Ausbau und Dreck lassen nichts liegen', () => {
  const s = haus((x) => { x.zimmer.forEach((z, i) => { z.dreck = 3; z.putzkraft = i % 2 > 0; }); });
  const runde = () => { ZIMMER.forEach((_, i) => { s.aktuell = i; halle.zeichnen(s); laufen(0.1); }); return [B.formen.size, B.bilder.size]; };
  s.zimmer[0].stufen.einsatz = s.zimmer[CRASH].stufen.einsatz = 150;
  const ausbau = (n) => { for (const z of s.zimmer) for (const v of ['werbung', 'getraenke', 'personal']) if (v in z.stufen) z.stufen[v] = Math.min(n, v === 'personal' ? 12 : 15); }, alles = () => { for (const n of [0, 3, 10, 15]) { ausbau(n); runde(); } return runde(); }; // auch der Schmuck kommt und geht
  alles(); alles();
  const vorher = alles();
  alles();
  const nachher = alles();
  assert.ok(nachher[0] <= vorher[0] && nachher[1] <= vorher[1], `Formen ${vorher[0]} -> ${nachher[0]}, Bilder ${vorher[1]} -> ${nachher[1]}`);
});

test('Speicher: Bilder früherer Generationen bleiben nicht auf der Grafikkarte, weder nach dem Wechsel noch nach dem Verlassen des Zimmers', () => {
  const gross = () => [...B.bilder].filter((b) => b.image?.width * b.image?.height > 7e5).length, s = haus(); // die gemalten Bilder der Geräte, je rund 1000 x 800 Punkte, dazu einige des Raums
  s.dia.kommt = Infinity;
  const bar = () => { s.aktuell = sp.nummer('bar'); halle.zeichnen(s); laufen(0.1); return gross(); };
  const anfang = bar();
  for (const id of ['blackjack', 'roulette', 'poker', 'automaten', 'crash', 'mines']) {
    const nr = sp.nummer(id), z = s.zimmer[nr];
    Object.assign(z, { groesse: 1, einheiten: 4 });
    s.aktuell = nr; halle.zeichnen(s); laufen(0.1);
    const eines = gross();
    for (const stufe of [10, 25, 50, 75, 100]) { z.stufen.einsatz = stufe; spielen(s, 2.2); assert.ok(gross() <= eines + 1, `${id} Stufe ${stufe}: ${gross()} grosse Bilder, am Anfang ${eines}`); }
    z.stufen.einsatz = 10; spielen(s, 0.4); // zurückgesetzt, und gleich darauf mitten im Wechsel hinaus
    z.stufen.einsatz = 25; spielen(s, 0.3);
    assert.equal(bar(), anfang, `${id}: in der Bar`);
  }
});

test('Tempo: Ist die Grafikkarte zu langsam, wird gröber gezeichnet und danach wieder scharf. Schnelle Bildschirme bekommen höchstens 100 Bilder pro Sekunde.', () => {
  const andere = B.schleife; // eine frische Halle: Die gemeinsame läuft hier immer mit 30 Bildern und hat längst gemerkt, dass gröber nichts bringt
  halleBauen(behaelter).zeichnen(haus());
  const bilder = (n, ms) => { for (let i = 0; i < n; i++) { const dt = (typeof ms === 'function' ? ms() : ms) / 1000; laufen(dt, { dt }); } }, inEinerSekunde = (hertz) => { const vorher = B.gezeichnet; laufen(1, { dt: 1 / hertz }); return B.gezeichnet - vorher; };
  bilder(400, 16.7);
  assert.equal(B.punkte, 1);
  bilder(600, () => 45 * B.punkte ** 2);
  assert.ok(B.punkte >= 0.7 && B.punkte < 0.8, `${B.punkte} Punkte`);
  bilder(6000, 16.7);
  assert.equal(B.punkte, 1);
  assert.deepEqual([30, 60, 90, 100, 120, 144, 240].map(inEinerSekunde), [30, 60, 90, 100, 60, 72, 80]);
  B.schleife = andere;
});

test('Budget: Jedes Zimmer bleibt voll ausgebaut und gut besucht unter 300 Zeichenaufrufen und 300000 Dreiecken', () => {
  const roulette = sp.nummer('roulette'); // dort stehen die aufwendigsten Tische, am meisten Teile haben der dritte und der fünfte
  for (const [nr, stufe] of [...[...ZIMMER.keys()].map((n) => [n, 250]), [roulette, 25], [roulette, 75]]) {
    const s = haus((x) => { const z = x.zimmer[nr]; x.aktuell = nr; Object.assign(z, { groesse: ZIMMER[nr].plaetze.length - 1, einheiten: ZIMMER[nr].plaetze.at(-1), dreck: 3 }); Object.assign(z.stufen, { einsatz: stufe, werbung: 15, getraenke: 8, personal: 12 }); });
    let saat = 5, aufrufe = 0, dreiecke = 0;
    spielen(s, 20, { rng: () => (saat = (saat * 16807) % 2147483647) / 2147483647, je: () => { aufrufe = Math.max(aufrufe, B.aufrufe); dreiecke = Math.max(dreiecke, B.dreiecke); } });
    assert.ok(aufrufe < 300 && dreiecke < 300_000, `${ZIMMER[nr].id}, Stufe ${stufe}: ${aufrufe} Aufrufe, ${Math.round(dreiecke)} Dreiecke`);
  }
});
