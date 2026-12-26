// Erfolge werden nacheinander gemeldet, nie übereinander (Wunsch von Nicolas, vor allem fürs Handy).
import test from 'node:test';
import assert from 'node:assert/strict';
import { nacheinanderBauen } from '../js/nacheinander.js';

// Fragt alle 0.1 s nach, wie im Spiel, und schreibt auf, was wann erschien und verschwand
function ablauf(r, sekunden, frei = () => true) {
  const liste = [];
  let vorher = null;
  for (let n = 0; n <= sekunden * 10; n++) {
    const jetzt = r.zeigen(n / 10, frei(n / 10));
    if (jetzt !== vorher) liste.push([n / 10, jetzt?.text ?? null]);
    vorher = jetzt;
  }
  return liste;
}

test('Erfolge: Mehrere auf einmal kommen der Reihe nach, der letzte bleibt am längsten', () => {
  const r = nacheinanderBauen();
  for (const x of ['A', 'B', 'C']) r.dazu(x);
  assert.deepEqual(ablauf(r, 15), [[0, 'A'], [2.5, 'B'], [5, 'C'], [10, null]]);
});

test('Erfolge: Einer allein steht fünf Sekunden da, die Testmeldung zwanzig', () => {
  const r = nacheinanderBauen();
  r.dazu('A');
  assert.deepEqual(ablauf(r, 30), [[0, 'A'], [5, null]]);
  r.dazu('Test', 20);
  assert.deepEqual(ablauf(r, 30), [[0, 'Test'], [20, null]]);
});

test('Erfolge: Andere Meldungen gehen vor, der Erfolg macht Platz und steht danach noch einmal ganz da', () => {
  const r = nacheinanderBauen();
  r.dazu('A');
  r.dazu('B');
  assert.deepEqual(ablauf(r, 30, (t) => t < 1 || t >= 6), [[0, 'A'], [1, null], [6, 'A'], [8.5, 'B'], [13.5, null]]);
});

test('Erfolge: Nach dem Zurücksetzen kommt keiner mehr nach', () => {
  const r = nacheinanderBauen();
  r.dazu('A');
  r.dazu('B');
  r.zeigen(0, true);
  r.leeren();
  assert.deepEqual(ablauf(r, 5), []);
});
