import test from 'node:test';
import assert from 'node:assert/strict';
import { generation, trabanten, spieldesign, stil, schmuck, naechstesNeues } from '../js/aussehen.js';
import { ZIMMER, GENERATIONEN, AUSBAU, STILE, SCHMUCK, FASSADEN } from '../js/balance.js';

const mit = (einsatz) => ({ einsatz, werbung: 0, getraenke: 0, personal: 0 });

test('Generation: wechselt genau an den Schwellen und bleibt am Ende auf der letzten', () => {
  for (const [stufe, soll] of [[0, 0], [9, 0], [10, 1], [24, 1], [25, 2], [49, 2], [50, 3], [74, 3], [75, 4], [99, 4], [100, 5], [1000, 5]]) {
    assert.equal(generation('automaten', mit(stufe)), soll, `Automaten Stufe ${stufe}`);
    for (const id of ['crash', 'blackjack', 'roulette', 'poker', 'mines']) assert.equal(generation(id, mit(stufe)), soll, `${id} Stufe ${stufe}`);
  }
  assert.equal(generation('bar', mit(100)), null, 'die Bar kommt noch');
  assert.equal(generation('eingang', mit(100)), null, 'Zimmer ohne Generationen');
});

test('Selbst spielen: Das Fenster sieht aus wie das Gerät im Raum, und auch das der Tische wächst mit den Einsätzen', () => {
  for (const [stufe, soll] of [[0, 0], [10, 1], [25, 2], [50, 3], [75, 4], [100, 5], [400, 5]]) for (const id of ['automaten', 'crash', 'roulette', 'blackjack', 'mines']) assert.equal(spieldesign(id, mit(stufe)), soll, `${id} Stufe ${stufe}`);
  for (const stufe of [0, 12, 60, 99]) assert.equal(spieldesign('automaten', mit(stufe)), generation('automaten', mit(stufe)));
});

test('Generationen: jede hat einen Namen, ab der dritten fällt sie mit der Verdopplung zusammen', () => {
  for (const [id, { durch, ab, namen }] of Object.entries(GENERATIONEN)) {
    const z = ZIMMER.find((x) => x.id === id);
    assert.ok(z && durch in z.stufen, id);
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

test('Stile: Das kleinste Zimmer ist ein Hinterzimmer, das grösste ein Palast, und jede Vergrösserung sieht anders aus', () => {
  for (const { id, plaetze } of ZIMMER) {
    const folge = plaetze.map((_, groesse) => stil(id, groesse));
    if (id === 'eingang') { assert.deepEqual(folge, [null], 'der Eingang hat eine Fassade'); continue; }
    assert.equal(folge[0], 0, id);
    assert.equal(folge.at(-1), STILE.length - 1, id);
    assert.ok(folge.every((n, i) => !i || n > folge[i - 1]), `${id}: ${folge}`);
  }
  assert.deepEqual([0, 1, 2, 3, 4].map((g) => stil('crash', g)), [0, 1, 3, 4, 5]);
  assert.deepEqual([0, 1, 2, 3].map((g) => stil('roulette', g)), [0, 2, 4, 5]);
  assert.deepEqual([0, 1, 2].map((g) => stil('bar', g)), [0, 2, 5]);
});

test('Schmuck: kommt genau an seinen Schwellen dazu, in jedem Zimmer das Passende', () => {
  assert.deepEqual(schmuck('automaten', mit(1000)), [], 'Einsätze ändern die Geräte, nicht den Schmuck');
  assert.deepEqual(schmuck('automaten', { einsatz: 0, werbung: 3, getraenke: 0, personal: 0 }), ['leuchtkasten', 'lauflicht']);
  assert.deepEqual(schmuck('automaten', { einsatz: 0, werbung: 2, getraenke: 6, personal: 3 }), ['leuchtkasten', 'getraenkewagen', 'becher', 'sekt', 'aushilfe', 'weste']);
  assert.deepEqual(schmuck('bar', { einsatz: 0, werbung: 0, getraenke: 6, personal: 1 }), ['snackschalen', 'brezeln', 'popcorn', 'aushilfe']);
  assert.ok(schmuck('toiletten', { getraenke: 0, personal: 12 }).includes('butler'));
  assert.deepEqual(schmuck('eingang', { getraenke: 15, personal: 12 }), [], 'der Eingang hat eigenen Schmuck');
});

test('Schmuck: Die letzte Neuerung kommt mit der letzten Stufe, jede hat einen eigenen Namen', () => {
  for (const [liste, eintraege] of Object.entries(SCHMUCK)) {
    const hoechste = AUSBAU[{ snacks: 'getraenke', ausstattung: 'getraenke', service: 'personal' }[liste] ?? liste].max;
    assert.ok(eintraege.every(([ab], i) => ab > (eintraege[i - 1]?.[0] ?? 0) && ab <= hoechste), liste);
    if (liste !== 'ausstattung') assert.equal(eintraege.at(-1)[0], hoechste, liste);
    assert.equal(new Set(eintraege.map(([, , name]) => name)).size, eintraege.length, liste);
  }
});

test('Nächstes Neues: auch Werbung, Getränke, Personal und das Vergrössern sagen, was kommt', () => {
  assert.deepEqual(naechstesNeues('automaten', 'werbung', 0), { ab: 1, name: 'Leuchtkasten' });
  assert.deepEqual(naechstesNeues('automaten', 'werbung', 3), { ab: 6, name: 'Laufband' });
  assert.equal(naechstesNeues('automaten', 'werbung', 15), null);
  assert.deepEqual(naechstesNeues('bar', 'getraenke', 9), { ab: 10, name: 'Vitrine' });
  assert.deepEqual(naechstesNeues('toiletten', 'personal', 3), { ab: 6, name: 'Warme Handtücher' });
  assert.equal(naechstesNeues('eingang', 'personal', 3), null);
  assert.deepEqual(naechstesNeues('crash', 'vergroessern', 1), { ab: 2, name: 'Neonclub' }, 'gezählt wird die Grösse ab 0');
  assert.equal(naechstesNeues('crash', 'vergroessern', 4), null);
});

test('Fassade: Jede Grösse des Eingangs hat ihre eigene, und der Kauf sagt, welche als Nächstes kommt', () => {
  const groessen = ZIMMER.find((z) => z.id === 'eingang').plaetze[0];
  assert.equal(new Set(FASSADEN).size, groessen);
  assert.equal(FASSADEN.at(-1), 'Diamantpalast');
  assert.deepEqual(FASSADEN.map((_, i) => naechstesNeues('eingang', 'einheit', i + 1)?.name ?? null), [...FASSADEN.slice(1), null]);
  assert.equal(naechstesNeues('eingang', 'einheit', 1).ab, 2);
  assert.equal(naechstesNeues('automaten', 'einheit', 3), null, 'ein Automat mehr sieht nicht neu aus');
});

test('Nächstes Neues: nennt Stufe und Namen, nur bei der Verbesserung, die das Aussehen ändert', () => {
  assert.deepEqual(naechstesNeues('automaten', 'einsatz', 0), { ab: 10, name: 'Klassiker' });
  assert.deepEqual(naechstesNeues('automaten', 'einsatz', 12), { ab: 25, name: 'Lichterkasten' });
  assert.deepEqual(naechstesNeues('crash', 'einsatz', 99), { ab: 100, name: 'UFO' });
  assert.equal(naechstesNeues('automaten', 'einsatz', 100).ab, 125);
  assert.equal(naechstesNeues('automaten', 'einsatz', 249).ab, 250);
  assert.equal(naechstesNeues('automaten', 'einsatz', 250), null);
  assert.equal(naechstesNeues('bar', 'einsatz', 3), null);
});
