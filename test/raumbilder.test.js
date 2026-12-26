// Die Übersicht der Räume: Jeder Raum hat ein eigenes Bild und eine eigene Farbe, und die Schilder „Bester Raum“ und „Schlechtester Raum“ stimmen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ZIMMER } from '../js/balance.js';
import { RAUMBILD, RAUMBILD_KLEIN } from '../js/raumbilder.js';
import { MERKMAL, umschalten } from '../js/spielwahl.js';
import * as sp from '../js/spiel.js';

test('Raumbilder: Jeder Raum hat sein eigenes Bild, gross und klein, und seine Farbe im Stylesheet', () => {
  const stil = readFileSync(new URL('../style.css', import.meta.url), 'utf8'), ids = [...ZIMMER.map((z) => z.id), 'parkplatz', 'neu']; // der Parkplatz ist nur abgeschaltet, neu ist der nächste Raum, solange man das Spiel noch nicht gewählt hat
  for (const id of ids) {
    assert.match(RAUMBILD[id] ?? '', /^<svg viewBox="0 0 120 90" aria-hidden="true">.*<\/svg>$/s, id);
    assert.ok(!/undefined|NaN/.test(RAUMBILD[id] + RAUMBILD_KLEIN[id]), `${id}: sauber gezeichnet`);
    assert.ok(stil.includes(`[data-raum=${id}] { --hell:`), `${id}: Farbe`);
  }
  assert.equal(new Set(ids.map((id) => RAUMBILD[id])).size, ids.length, 'keines doppelt');
});

test('Auswahl: Jedes Spiel hat eine kurze Zeile, antippen wählt, noch einmal antippen wählt ab', () => {
  assert.deepEqual(Object.keys(MERKMAL), ZIMMER.filter((z) => z.art === 'spiel').map((z) => z.id), 'alle Spiele, in der üblichen Reihenfolge');
  const zeilen = Object.values(MERKMAL);
  assert.equal(new Set(zeilen).size, zeilen.length);
  for (const z of ZIMMER) if (z.art === 'spiel') assert.equal(/nur für Gäste/.test(MERKMAL[z.id]), z.selbst === false, `${z.name}: Die Zeile sagt, wenn man hier nicht selbst spielen kann`);
  for (const zeile of zeilen) assert.ok(zeile.length <= 32 && !/ß/.test(zeile), `${zeile}: auf dem Handy ist neben dem Bild nur eine Zeile Platz`);
  const klicks = (anzahl, ...ids) => ids.reduce((l, id) => umschalten(l, id, anzahl), []);
  assert.deepEqual(klicks(2, 'rennen', 'crash'), ['rennen', 'crash']);
  assert.deepEqual(klicks(2, 'rennen', 'crash', 'rennen'), ['crash'], 'das Zweite rückt nach');
  assert.deepEqual(klicks(2, 'rennen', 'crash', 'poker'), ['rennen', 'poker'], 'ein drittes ersetzt das letzte');
  assert.deepEqual(klicks(1, 'rennen', 'crash'), ['crash']);
  assert.deepEqual(klicks(1, 'rennen', 'rennen'), []);
});

test('Rang: Bester und schlechtester Spielraum nach Einnahmen, Bar und Eingang zählen nicht, einer allein bekommt keinen', () => {
  const s = sp.neuerSpielstand(), nr = sp.nummer, gemessen = (proSekunde) => Array(60).fill(proSekunde);
  s.zimmer.forEach((z) => { z.einnahmen = gemessen(1); });
  assert.deepEqual(sp.raumrang(s, () => 5), {}, 'am Anfang gibt es nur einen Spielraum');
  while (s.zimmer.length < ZIMMER.length) s.zimmer.push({ ...sp.neuesZimmer(1), einnahmen: gemessen(1) });
  const wert = { [nr('automaten')]: 50, [nr('blackjack')]: 900, [nr('roulette')]: 20, [nr('bar')]: 1, [nr('eingang')]: 0 }, von = (i) => wert[i] ?? 100;
  assert.deepEqual(sp.raumrang(s, von), { bester: nr('blackjack'), schlechtester: nr('roulette') });
  assert.deepEqual(sp.raumrang(s, () => 0), {}, 'verdienen alle gleich viel, gibt es keinen besten');
  s.zimmer.forEach((z, i) => { z.einnahmen = gemessen(i === nr('crash') ? 9 : i === nr('poker') ? 1 : 4); });
  assert.deepEqual(sp.raumrang(s), { bester: nr('crash'), schlechtester: nr('poker') }, 'ohne Angabe zählen die Einnahmen pro Minute');
  s.zimmer[nr('poker')].einnahmen = Array(20).fill(0); // eben erst geöffnet oder gerade geladen
  assert.notEqual(sp.raumrang(s).schlechtester, nr('poker'), 'nach 20 Sekunden urteilt noch niemand');
});
