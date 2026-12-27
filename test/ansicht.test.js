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
const feld = (art) => (art === 'click' ? leinwand : behaelter).hoerer; // wischen kann man auch von einem Besen aus, darum hört der ganze Raum zu
const zeiger = (art, x, mehr = {}) => feld(art)[art]?.({ pointerId: 1, clientX: x, clientY: 400, button: 0, ...mehr });
function wischen(von, bis, schritte = 10) { // ruhig, ohne Schwung am Schluss
  zeiger('pointerdown', von);
  for (let k = 1; k <= schritte; k++) { zeiger('pointermove', von + (bis - von) * k / schritte); laufen(1 / 30); }
  for (let k = 0; k < 8; k++) { zeiger('pointermove', bis); laufen(1 / 30); }
  zeiger('pointerup', bis);
  laufen(0.6);
}
// Zwei Finger um eine Stelle herum, die sich von einem Abstand zum anderen bewegen, dabei darf die Stelle wandern
const finger = (nr, art, x, y) => feld(art)[art]?.({ pointerId: nr, clientX: x, clientY: y, button: 0 });
function spreizen([x, y], von, bis, { nach = [x, y], heben = true, schritte = 12 } = {}) {
  const beide = (art, u) => { const d = (von + (bis - von) * u) / 2, mx = x + (nach[0] - x) * u, my = y + (nach[1] - y) * u; finger(1, art, mx - d * 0.8, my - d * 0.6); finger(2, art, mx + d * 0.8, my + d * 0.6); };
  beide('pointerdown', 0);
  for (let k = 1; k <= schritte; k++) { beide('pointermove', k / schritte); laufen(1 / 30); }
  laufen(0.8);
  if (heben) { beide('pointerup', 1); laufen(0.3); }
}
// Wie weit die Kamera von der Mitte weg ist, auf die sie schaut, und welcher Punkt am Boden unter einer Stelle des Bildes liegt
const entfernung = (hoch = 0.7) => { const r = B.kamera.getWorldDirection(new Vector3()); return (B.kamera.position.y - hoch) / -r.y; };
const boden = (x, y) => { B.kamera.updateMatrixWorld(); const p = B.kamera.position, r = new Vector3(x / 390 * 2 - 1, 1 - y / 844 * 2, 0.5).unproject(B.kamera).sub(p); return p.clone().addScaledVector(r, -p.y / r.y); };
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

test('Drehbar: Zwei Finger zoomen, und zwar dorthin, wo sie liegen, höchstens dreimal so nah', () => {
  const s = haus();
  hingehen(s, 0); halle.ansichtWaehlen('drehbar'); laufen(1);
  const normal = entfernung(), stelle = [120, 470], vorher = boden(...stelle);
  spreizen(stelle, 80, 200);
  nah(normal / entfernung(), 2.5, 0.06, 'so viel näher, wie die Finger auseinandergehen');
  assert.ok(boden(...stelle).distanceTo(vorher) < 0.3, `dieselbe Stelle bleibt unter den Fingern: ${boden(...stelle).distanceTo(vorher)} m daneben`);
  nah(blick(), 0, 0.5, 'dabei dreht sich nichts');
  spreizen(stelle, 60, 300);
  nah(normal / entfernung(), 3, 0.05, 'näher geht es nicht');
  spreizen(stelle, 200, 100);
  nah(normal / entfernung(), 1.5, 0.06, 'halb so weit auseinander, halb so nah');
  spreizen(stelle, 300, 40);
  nah(normal / entfernung(), 0.8, 0.02, 'etwas weiter weg als sonst geht auch');
  nah(B.kamera.position.x, 0, 0.05, 'und dann ist der Raum wieder in der Mitte');
  spreizen([200, 420], 60, 180); const links = boden(200, 420);
  spreizen([200, 420], 100, 100, { nach: [260, 420] });
  assert.ok(boden(260, 420).distanceTo(links) < 0.3, 'mit zwei Fingern lässt sich der Raum auch verschieben');
});

test('Drehbar: Nach jedem Raumwechsel und beim Umstellen gilt wieder der normale Abstand, Menüs ändern ihn nicht', () => {
  const s = haus(), normal = {};
  halle.ansichtWaehlen('drehbar');
  for (const nr of [5, EINGANG, 0]) { hingehen(s, nr); laufen(0.5); normal[nr] = [B.kamera.position.clone(), entfernung()]; }
  for (const nr of [5, EINGANG, 0]) {
    spreizen([250, 500], 70, 170);
    assert.ok(entfernung() < normal[s.aktuell][1] * 0.6);
    hingehen(s, nr); laufen(0.5);
    assert.ok(B.kamera.position.distanceTo(normal[nr][0]) < 0.05, `Raum ${nr} steht wieder wie am Anfang`);
  }
  spreizen([250, 500], 70, 170);
  const [ort, weit] = [B.kamera.position.clone(), entfernung()];
  halle.platzMachen(0, 300); laufen(1.5); halle.platzMachen(0, 0); laufen(1.5);
  assert.ok(B.kamera.position.distanceTo(ort) < 0.1 && Math.abs(entfernung() - weit) < 0.1, 'nach einem Menü noch gleich');
  halle.nahansicht([0, 0, 390, 844]); laufen(1.5); halle.nahansicht(null); laufen(1.5);
  assert.ok(B.kamera.position.distanceTo(ort) < 0.1, 'nach dem Spielen noch gleich');
  halle.ansichtWaehlen('fest'); laufen(2);
  assert.ok(B.kamera.position.distanceTo(normal[0][0]) < 0.05, 'fest heisst normaler Abstand');
  spreizen([250, 500], 70, 170);
  assert.ok(B.kamera.position.distanceTo(normal[0][0]) < 0.05, 'und dort zoomt man nicht');
});

test('Drehbar: Hebt man einen von zwei Fingern, dreht der andere ohne Sprung weiter, und ein Klick ist das nie', () => {
  const s = haus();
  hingehen(s, 0); halle.ansichtWaehlen('drehbar'); laufen(1);
  spreizen([200, 420], 80, 160, { heben: false });
  const vor = blick(), nahe = entfernung();
  finger(2, 'pointerup', 264, 468); laufen(0.4);
  nah(blick(), vor, 0.3, 'kein Sprung'); nah(entfernung(), nahe, 0.05, 'Zoom bleibt');
  for (let k = 1; k <= 8; k++) { finger(1, 'pointermove', 136 + k * 12, 372); laufen(1 / 30); }
  laufen(0.4); assert.ok(blick() < vor - 15, `dreht weiter: ${blick()}`);
  finger(1, 'pointerup', 232, 372); laufen(0.6);
  const danach = blick();
  wischen(200, 100); assert.ok(blick() > danach + 15, 'danach geht alles wie vorher'); nah(entfernung() / nahe, 1, 0.2, 'mit einem Finger zoomt man nicht');
});

test('Drehbar: Beginnt man auf einem Besen, zählt Wischen und Zoomen nicht als Antippen, die Tastatur geht immer', () => {
  const s = haus(), geschluckt = (detail = 1) => { let n = 0; behaelter.hoerer.click({ detail, stopPropagation() { n++; } }); return n; };
  hingehen(s, 0); halle.ansichtWaehlen('drehbar'); laufen(1);
  zeiger('pointerdown', 200); zeiger('pointermove', 202); zeiger('pointerup', 202);
  assert.equal(geschluckt(), 0, 'angetippt: der Besen putzt');
  wischen(200, 260); assert.equal(geschluckt(), 1, 'gewischt'); assert.equal(geschluckt(0), 0, 'Eingabetaste');
  spreizen([200, 420], 80, 120); assert.equal(geschluckt(), 1, 'gezoomt');
  halle.ansichtWaehlen('fest'); wischen(200, 260); assert.equal(geschluckt(), 0, 'fest: Dort gibt es kein Wischen');
});

test('Drehbar am PC: Das Mausrad zoomt zum Zeiger', () => {
  const s = haus(), rad = (deltaY, n = 1) => { let verhindert = 0; for (let k = 0; k < n; k++) { behaelter.hoerer.wheel({ deltaY, deltaMode: 0, clientX: 120, clientY: 470, preventDefault() { verhindert++; } }); laufen(1 / 30); } laufen(0.8); return verhindert; };
  hingehen(s, 5); hingehen(s, 0); halle.ansichtWaehlen('drehbar'); laufen(1); // über einen anderen Raum, dann beginnt es normal
  const normal = entfernung(), stelle = boden(120, 470);
  assert.equal(rad(-100, 4), 4, 'die Seite selbst zoomt oder scrollt nicht mit');
  assert.ok(entfernung() < normal * 0.7 && boden(120, 470).distanceTo(stelle) < 0.3);
  rad(100, 12); nah(normal / entfernung(), 0.8, 0.02, 'zurück und etwas weiter weg');
  halle.ansichtWaehlen('fest'); laufen(2);
  assert.equal(rad(-100, 3), 0); nah(entfernung(), normal, 0.05, 'fest: nichts');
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
