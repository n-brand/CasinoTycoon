import test from 'node:test';
import assert from 'node:assert/strict';
import { generation, trabanten, naechstesNeues } from '../js/aussehen.js';
import { ZIMMER, GENERATIONEN, AUSBAU } from '../js/balance.js';

const mit = (einsatz) => ({ einsatz, werbung: 0, getraenke: 0, personal: 0 });

test('Generation: wechselt genau an den Schwellen und bleibt am Ende auf der letzten', () => {
  for (const [stufe, soll] of [[0, 0], [9, 0], [10, 1], [24, 1], [25, 2], [49, 2], [50, 3], [74, 3], [75, 4], [99, 4], [100, 5], [1000, 5]]) {
    assert.equal(generation('automaten', mit(stufe)), soll, `Automaten Stufe ${stufe}`);
    assert.equal(generation('crash', mit(stufe)), soll, `Crash Stufe ${stufe}`);
  }
  assert.equal(generation('eingang', mit(100)), null, 'Zimmer ohne Generationen');
});

test('Generationen: jede hat einen Namen, ab der dritten fällt sie mit der Verdopplung zusammen', () => {
  for (const [id, { durch, ab, namen, mehrzahl }] of Object.entries(GENERATIONEN)) {
    const z = ZIMMER.find((x) => x.id === id);
    assert.ok(z && durch in z.stufen && mehrzahl, id);
    assert.equal(ab.length, 6);
    assert.equal(new Set(namen).size, 6);
    assert.equal(ab[0], 0);
    if (durch === 'einsatz') for (const n of ab.slice(2)) assert.equal(n % AUSBAU.einsatz.sprungAlle, 0, `${id} ab ${n}`);
  }
});

test('Trabanten: nach der letzten Generation kommen mit jeder Verdopplung zwei kleine Diamanten dazu, höchstens zwölf', () => {
  for (const [stufe, soll] of [[0, 0], [100, 0], [124, 0], [125, 2], [149, 2], [150, 4], [249, 10], [250, 12], [1000, 12]]) assert.equal(trabanten('automaten', mit(stufe)), soll, `Stufe ${stufe}`);
  assert.equal(trabanten('eingang', mit(500)), 0);
});

test('Nächstes Neues: nennt Stufe und Namen, nur bei der Verbesserung, die das Aussehen ändert', () => {
  assert.deepEqual(naechstesNeues('automaten', 'einsatz', 0), { ab: 10, name: 'Klassiker' });
  assert.deepEqual(naechstesNeues('automaten', 'einsatz', 12), { ab: 25, name: 'Lichterkasten' });
  assert.deepEqual(naechstesNeues('crash', 'einsatz', 99), { ab: 100, name: 'UFO' });
  assert.equal(naechstesNeues('automaten', 'einsatz', 100).ab, 125);
  assert.equal(naechstesNeues('automaten', 'einsatz', 249).ab, 250);
  assert.equal(naechstesNeues('automaten', 'einsatz', 250), null);
  assert.equal(naechstesNeues('automaten', 'werbung', 3), null);
  assert.equal(naechstesNeues('bar', 'einsatz', 3), null);
});
