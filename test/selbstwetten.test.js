// Selbst auf ein Rennen wetten: vom Knopf bis zum Ergebnis, mit einem nachgebauten Fenster statt eines Browsers.
import test from 'node:test';
import assert from 'node:assert/strict';
import './buehne.js'; // zuerst: ersetzt das DOM
import { ZIMMER, RENNEN } from '../js/balance.js';
import * as sp from '../js/spiel.js';
import { zufall } from '../tools/simulation.js';
const { spielBauen } = await import('../js/selbstspielen.js');

const RENN = sp.nummer('rennen'), warten = (ms) => new Promise((r) => setTimeout(r, ms));
const knopf = () => { const h = {}, k = { attribute: {}, classList: { toggle() {} }, lastElementChild: { textContent: '' }, disabled: false, textContent: '', addEventListener: (art, f) => { h[art] = f; }, setAttribute: (n, w) => { k.attribute[n] = w; }, klick: () => { if (!k.disabled) h.click(); } }; return k; };
function fenster(s) { // was anzeige.js dem Spiel mitgibt
  const zeilen = Array.from({ length: 6 }, knopf), ergebnis = { className: '', textContent: '' }, knoepfe = { replaceChildren: (...k) => { knoepfe.start = k[0]; } }, raum = [], verpasst = [];
  const echt = document.createElement;
  document.createElement = (n) => (n === 'button' ? knopf() : echt(n));
  const spiel = spielBauen('rennen', {
    feld: { set innerHTML(h) { assert.equal(h.match(/<button/g).length, 6); }, querySelectorAll: () => zeilen }, knoepfe, ergebnis,
    einsetzen: () => sp.einsetzen(s, RENN, 5), abrechnen: (f) => sp.abrechnen(s, f), klang() {}, raum: (r) => raum.push(r), design: () => 0,
    zimmer: () => s.zimmer[RENN] ?? {}, mitwetten: (t) => sp.mitwetten(s, RENN, t), ausgang: () => (s.offen.betrag ? s.offen.ergebnis ?? null : { faktor: 0, name: '' }), lage: () => null, verpasst: () => verpasst.push(ergebnis.textContent),
  });
  document.createElement = echt;
  spiel.aktualisieren(true);
  return { spiel, zeilen, ergebnis, knoepfe, raum, verpasst };
}
function haus() {
  const s = sp.neuerSpielstand();
  s.kasse = 1e200; s.raten = 3; s.rivale.besiegt = true;
  while (s.zimmer.length < ZIMMER.length) sp.zimmerKaufen(s);
  s.kasse = 1e24; s.aktuell = RENN; // so viel, dass die eigene Wette mehr ausmacht als alles, was die Räume in der Zwischenzeit verdienen
  return s;
}

test('Vom Antippen bis zum Ergebnis: Einsatz weg, Start frei, Gewinn oder Verlust steht da, und danach geht es von vorne los', async () => {
  let gewonnen = 0, verloren = 0;
  for (let saat = 1; saat < 14; saat++) {
    const s = haus(), rng = zufall(saat), f = fenster(s);
    sp.schritt(s, 0.1, rng); f.spiel.aktualisieren(true);
    f.zeilen[2].klick();
    assert.deepEqual(f.zeilen.map((z) => z.attribute['aria-pressed']), [0, 1, 2, 3, 4, 5].map((i) => i === 2));
    assert.deepEqual(f.raum.at(-1), { tier: 2, laeuft: false }, 'der Pfeil schwebt schon beim Aussuchen');
    const vorher = s.kasse;
    f.knoepfe.start.klick();
    assert.ok(s.kasse < vorher && s.zimmer[RENN].rennen.stand >= RENNEN.pause);
    assert.match(f.ergebnis.textContent, /Zuckerwürfel läuft für dich/);
    f.knoepfe.start.klick(); // zweimal geklickt zählt einmal
    while (!s.offen.ergebnis) sp.schritt(s, 0.1, rng);
    const { faktor } = s.offen.ergebnis;
    await warten(150);
    assert.equal(s.offen.betrag, 0, 'abgerechnet');
    assert.match(f.ergebnis.textContent, faktor ? /Zuckerwürfel gewinnt: .* gewonnen/ : /gewinnt\. Kein Gewinn/);
    assert.equal(f.verpasst.length, 1);
    if (faktor) { gewonnen++; assert.ok(s.kasse > vorher); } else { verloren++; assert.ok(s.kasse < vorher); }
    f.spiel.aktualisieren(true);
    assert.ok(!f.knoepfe.start.disabled && f.knoepfe.start.textContent === 'Start!' && f.zeilen.every((z) => !z.disabled), 'bereit für das nächste');
  }
  assert.ok(gewonnen && verloren, `${gewonnen} gewonnen, ${verloren} verloren`);
});

test('Startet das Rennen genau beim Klick von selbst, bleibt der Einsatz in der Kasse, und nichts hängt fest', () => {
  const s = haus(), rng = zufall(3), f = fenster(s);
  sp.schritt(s, 0.1, rng); f.spiel.aktualisieren(true);
  while (!s.zimmer[RENN].rennen.folge) sp.schritt(s, 0.1, rng); // das Fenster weiss noch nichts davon
  const vorher = s.kasse;
  f.knoepfe.start.klick();
  assert.equal(s.kasse, vorher);
  assert.equal(s.offen.betrag, 0);
  f.spiel.aktualisieren(true);
  assert.ok(f.knoepfe.start.disabled && f.knoepfe.start.textContent === 'Rennen läuft …');
  while (s.zimmer[RENN].rennen.folge) sp.schritt(s, 0.1, rng);
  f.spiel.aktualisieren(true);
  f.knoepfe.start.klick();
  assert.ok(s.offen.betrag > 0 && s.offen.rennen === s.zimmer[RENN].rennen.nr, 'beim nächsten geht es');
  sp.offeneRundeErstatten(s); // damit der Zeitgeber endet
});

test('Alles zurückgesetzt, während die eigene Wette läuft: kein Fehler, kein Geld aus dem Nichts', async () => {
  const s = haus(), rng = zufall(5), f = fenster(s);
  sp.schritt(s, 0.1, rng); f.spiel.aktualisieren(true);
  f.knoepfe.start.klick();
  Object.assign(s, sp.neuerSpielstand());
  await warten(150);
  assert.equal(s.kasse, sp.neuerSpielstand().kasse);
  assert.deepEqual(s.offen, sp.neuerSpielstand().offen);
});
