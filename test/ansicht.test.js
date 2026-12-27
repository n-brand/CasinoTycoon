// Raumansicht aus den Einstellungen: bewegt sich von allein, steht fest oder lässt sich mit dem Finger drehen. Ohne Browser, siehe buehne.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B, bewegung, laufen } from './buehne.js';
import * as sp from '../js/spiel.js';
import { ZIMMER } from '../js/balance.js';
import { zufall } from '../tools/simulation.js';
const { Vector3 } = await import('../lib/three.module.min.js');
const { halleBauen } = await import('../js/halle.js');

const behaelter = Object.assign(document.createElement('div'), { clientWidth: 390, clientHeight: 844 }), halle = halleBauen(behaelter), leinwand = behaelter.children[0];
const EINGANG = ZIMMER.findIndex((z) => z.id === 'eingang'), GRAD = Math.PI / 180;
function haus() {
  const s = sp.neuerSpielstand();
  s.kasse = 1e200; s.raten = 3; s.dia.kommt = 1e9;
  while (s.zimmer.length < ZIMMER.length) sp.zimmerKaufen(s);
  for (const z of s.zimmer) z.dreck = 0;
  return s;
}
const hingehen = (s, nr) => { s.aktuell = nr; halle.zeichnen(s); laufen(0.1); };
// Von wo die Kamera auf die Mitte schaut: 0 = von vorne, in Grad, und wie weit weg
const blick = () => { const richtung = new Vector3(); B.kamera.updateMatrixWorld(); B.kamera.getWorldDirection(richtung); return Math.atan2(-richtung.x, -richtung.z) / GRAD; };
const abstand = () => Math.hypot(B.kamera.position.x, B.kamera.position.z);
const zeiger = (art, x, mehr = {}) => leinwand.hoerer[art]?.({ pointerId: 1, clientX: x, clientY: 400, button: 0, ...mehr });
function wischen(von, bis, schritte = 10) { // ruhig, ohne Schwung am Schluss
  zeiger('pointerdown', von);
  for (let k = 1; k <= schritte; k++) { zeiger('pointermove', von + (bis - von) * k / schritte); laufen(1 / 30); }
  for (let k = 0; k < 8; k++) { zeiger('pointermove', bis); laufen(1 / 30); }
  zeiger('pointerup', bis);
  laufen(0.6);
}
const nah = (ist, soll, spanne, text) => assert.ok(Math.abs(ist - soll) <= spanne, `${text}: ${ist} statt ${soll}`);

test('Am Anfang schwenkt der Raum langsam hin und her, fest steht er still', () => {
  const s = haus(), werte = [];
  hingehen(s, 0);
  laufen(24, { je: () => werte.push(blick()) });
  assert.ok(Math.max(...werte) > 7 && Math.min(...werte) < -7 && Math.max(...werte) < 11, `${Math.min(...werte)} bis ${Math.max(...werte)}`);
  halle.ansichtWaehlen('fest');
  laufen(2);
  werte.length = 0;
  laufen(24, { je: () => werte.push(blick()) });
  assert.ok(werte.every((w) => Math.abs(w) < 0.05), 'steht genau von vorne');
  wischen(300, 100);
  nah(blick(), 0, 0.05, 'fest heisst auch, dass Wischen nichts tut');
  halle.ansichtWaehlen('pendelt');
  laufen(6);
  assert.ok(Math.abs(blick()) > 5, 'schwenkt wieder');
});

test('Drehbar: Der Raum folgt dem Finger, bleibt danach so stehen, und innen geht es ganz herum', () => {
  const s = haus();
  hingehen(s, 0); halle.ansichtWaehlen('drehbar'); laufen(3);
  nah(blick(), 0, 0.05, 'von allein bewegt er sich nicht');
  wischen(100, 200); // nach rechts: Was vorne ist, geht mit nach rechts, die Kamera also nach links
  const erst = blick();
  assert.ok(erst < -20 && erst > -60, `${erst}`);
  laufen(5);
  nah(blick(), erst, 0.3, 'bleibt stehen');
  wischen(200, 100);
  nah(blick(), 0, 1.5, 'gleich weit zurück');
  let weit = 0, vorher = blick();
  for (let k = 0; k < 12; k++) { wischen(320, 70); const jetzt = blick(); weit += ((jetzt - vorher + 540) % 360) - 180; vorher = jetzt; }
  assert.ok(weit > 540, `in dieselbe Richtung immer weiter: ${weit}`);
  halle.ansichtWaehlen('fest');
  let bewegt = 0; vorher = blick();
  laufen(4, { je: () => { const jetzt = blick(); bewegt += Math.abs(((jetzt - vorher + 540) % 360) - 180); vorher = jetzt; } });
  nah(blick(), 0, 0.1, 'wieder von vorne');
  assert.ok(bewegt < 181, `auf dem kürzesten Weg, nicht mehrmals herum: ${bewegt}`);
});

test('Drehbar: Vor dem Haus nur so weit, dass man nie dahinter steht', () => {
  const s = haus();
  hingehen(s, EINGANG); halle.ansichtWaehlen('drehbar'); laufen(1);
  for (let k = 0; k < 6; k++) wischen(320, 70);
  assert.ok(blick() > 40 && blick() < 66, `rechts ${blick()}`);
  for (let k = 0; k < 12; k++) wischen(70, 320);
  assert.ok(blick() < -40 && blick() > -66, `links ${blick()}`);
});

test('Drehbar: Menüs und Selbst spielen ändern nichts daran, der nächste Raum beginnt von vorne', () => {
  const s = haus();
  hingehen(s, 4); halle.ansichtWaehlen('drehbar'); laufen(1);
  wischen(120, 220);
  const w = blick(), a = abstand();
  assert.ok(w < -20);
  halle.platzMachen(0, 300); laufen(1.5);
  nah(blick(), w, 0.5, 'mit offenem Menü');
  halle.platzMachen(0, 0); laufen(1.5);
  nah(blick(), w, 0.5, 'Menü zu'); nah(abstand(), a, 0.05, 'gleich weit weg');
  halle.nahansicht([0, 0, 390, 844]); laufen(1.5); halle.nahansicht(null);
  let sprung = 0, vorher = B.kamera.position.clone();
  laufen(1.5, { je: () => { sprung = Math.max(sprung, B.kamera.position.distanceTo(vorher)); vorher = B.kamera.position.clone(); } });
  nah(blick(), w, 0.5, 'nach dem Spielen');
  assert.ok(sprung < 2.2, `kein Sprung: ${sprung} m in einem Bild`);
  hingehen(s, 5); laufen(0.5);
  nah(blick(), 0, 0.1, 'der nächste Raum');
  s.zimmer[5].groesse += 1; wischen(120, 220); const gross = blick(); halle.zeichnen(s); laufen(2);
  nah(blick(), gross, 0.5, 'beim Vergrössern bleibt er gedreht');
  for (const nr of [4, 5, EINGANG, 4]) { hingehen(s, nr); nah(blick(), 0, 0.1, `Raum ${nr} beginnt von vorne, auch wenn man ihn vorher gedreht hat`); wischen(120, 220); assert.ok(Math.abs(blick()) > 15); }
});

test('Drehbar: Schräg gesehen geht die Kamera weiter weg, damit der Raum nicht links und rechts hinausragt', () => {
  const s = haus();
  hingehen(s, 0); halle.ansichtWaehlen('drehbar'); laufen(1);
  const vorne = abstand();
  wischen(100, 240, 14);
  assert.ok(Math.abs(blick()) > 30 && abstand() > vorne * 1.08, `${abstand()} statt ${vorne}`);
});

test('Drehbar: Wischen ist kein Klick, dem Diamant-VIP folgt man nur beim Antippen', () => {
  const s = haus(), rng = zufall(9);
  let klicks = 0;
  halle.beiKlick = () => { klicks++; };
  sp.diaRufen(s);
  while (sp.diaOrt(s).was !== 'spielt') sp.schritt(s, 0.1, rng);
  hingehen(s, sp.diaOrt(s).zimmer); halle.ansichtWaehlen('drehbar'); laufen(8);
  const gast = []; B.szene.traverse((o) => { if (o.userData.merkmale?.umhang) gast.push(o); });
  assert.ok(gast.length, 'er ist im Raum');
  const p = gast[0].getWorldPosition(new Vector3()).setY(1).project(B.kamera), x = (p.x + 1) / 2 * 390, y = (1 - p.y) / 2 * 844, treffen = (dx) => { zeiger('pointerdown', x, { clientY: y }); zeiger('pointermove', x + dx, { clientY: y }); zeiger('pointerup', x + dx, { clientY: y }); zeiger('click', x, { clientY: y }); };
  treffen(1);
  assert.equal(klicks, 1, 'angetippt');
  treffen(30);
  assert.equal(klicks, 1, 'gewischt');
});

test('Weniger Bewegung: Auf Wunsch des Geräts schwenkt nichts von allein, drehen kann man trotzdem', () => {
  const s = haus();
  bewegung.matches = true;
  try {
    hingehen(s, 0); halle.ansichtWaehlen('pendelt'); laufen(6);
    nah(blick(), 0, 0.05, 'steht');
    halle.ansichtWaehlen('drehbar'); wischen(100, 200);
    assert.ok(blick() < -20);
  } finally { bewegung.matches = false; halle.ansichtWaehlen('pendelt'); }
});
