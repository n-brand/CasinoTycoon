// Die Halle als Ganzes, ohne Browser: was beim Ausbauen, Putzen, Zurücksetzen und Zimmerwechsel wirklich im Raum steht.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B, behaelter, bewegung, laufen } from './buehne.js';
import * as sp from '../js/spiel.js';
import { ZIMMER, DRECK } from '../js/balance.js';
const { halleBauen } = await import('../js/halle.js');
const { automatHolen } = await import('../js/teile/automaten.js');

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
for (const spiel of ['automat', 'crash']) for (const eigen of [false, true]) for (let g = 0; g < 6; g++) zuHebel.set(ersteForm(automatHolen({ generation: g, farbe: 1, spiel, eigen }).hebel), g);
function automaten() {
  const liste = [];
  B.szene.traverse((o) => {
    if (!o.userData.umriss) return;
    const innen = o.children[0].children[0];
    let gen, schirm;
    o.traverse((x) => { if (x.isMesh) { gen ??= zuHebel.get(x.geometry); if (x.name === 'anzeige') schirm = x.material.map.image; } });
    liste.push({ gen, modelle: o.children.length, schief: Math.abs(innen.scale.x - innen.scale.y) > 1e-9, schirm });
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
  assert.ok(gens() === '5' && gerade() && automaten().length === 9, 'acht in der Reihe und der eigene');
});

test('Eigene Runde während des Wechsels: Das Ergebnis steht am Ende auf dem neuen Automaten', () => {
  const s = haus(); spielen(s, 0.3);
  halle.eigenerAutomat(true, 0);
  halle.eigeneRunde({ walzen: ['sieben', 'glocke', 'stern'], gewinn: 1234 });
  spielen(s, 0.3); s.zimmer[0].stufen.einsatz = 75; spielen(s, 3.5);
  assert.equal(gens(), '4');
  assert.ok(automaten().some((a) => a.schirm.texte.at(-1) === `+1’234` || a.schirm.texte.at(-1).replace(/\D/g, '') === '1234'), automaten().map((a) => a.schirm.texte.at(-1)).join());
  halle.eigenerAutomat(false);
  spielen(s, 1);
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
  runde(); runde();
  const vorher = runde();
  for (let k = 0; k < 4; k++) runde();
  const nachher = runde();
  assert.ok(nachher[0] <= vorher[0] && nachher[1] <= vorher[1], `Formen ${vorher[0]} -> ${nachher[0]}, Bilder ${vorher[1]} -> ${nachher[1]}`);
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
  for (const nr of ZIMMER.keys()) {
    const s = haus((x) => { const z = x.zimmer[nr]; x.aktuell = nr; Object.assign(z, { groesse: ZIMMER[nr].plaetze.length - 1, einheiten: ZIMMER[nr].plaetze.at(-1), dreck: 3 }); Object.assign(z.stufen, { einsatz: 250, werbung: 15, getraenke: 8, personal: 12 }); });
    let saat = 5, aufrufe = 0, dreiecke = 0;
    spielen(s, 20, { rng: () => (saat = (saat * 16807) % 2147483647) / 2147483647, je: () => { aufrufe = Math.max(aufrufe, B.aufrufe); dreiecke = Math.max(dreiecke, B.dreiecke); } });
    assert.ok(aufrufe < 300 && dreiecke < 300_000, `${ZIMMER[nr].id}: ${aufrufe} Aufrufe, ${Math.round(dreiecke)} Dreiecke`);
  }
});
