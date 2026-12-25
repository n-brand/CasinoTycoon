// Die Auflösung richtet sich nach der Grafikkarte. Hier spielen verschiedene Geräte je einige Minuten lang mit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { schaerfeBauen } from '../js/schaerfe.js';

// karte: Millisekunden der Grafikkarte je Bild in voller Auflösung, rechnen: Millisekunden, die nichts mit Bildpunkten zu tun haben, takt: Der Browser zeigt Bilder nur im Raster des Bildschirms (0 = gemittelt)
function spielen(regler, { karte = 5, rechnen = 3, takt = 0 }, sekunden, tiefster = 0.4) {
  const verlauf = [];
  let grob = 0;
  for (let t = 0; t < sekunden * 1000;) {
    let ms = Math.max(1000 / 60, rechnen, karte * regler.anteil ** 2);
    if (takt) ms = Math.ceil(ms / takt - 1e-6) * takt;
    t += ms;
    if (regler.anteil < 1) grob += ms;
    if (regler.bild(ms, tiefster)) verlauf.push({ t, anteil: regler.anteil });
  }
  return { verlauf, grob: grob / sekunden / 1000, ms: Math.max(1000 / 60, rechnen, karte * regler.anteil ** 2) };
}

test('Läuft es flüssig, bleibt das Bild scharf', () => {
  for (const karte of [2, 12, 20]) assert.equal(spielen(schaerfeBauen(), { karte }, 300).verlauf.length, 0);
});

test('Kommt die Grafikkarte nicht nach, wird es nur so grob wie nötig, und danach ist Ruhe', () => {
  for (const karte of [26, 32, 45, 70]) for (const takt of [0, 1000 / 60]) {
    const s = schaerfeBauen(), anfang = spielen(s, { karte, takt }, 25), spaeter = spielen(s, { karte, takt }, 600);
    assert.ok(anfang.ms < 25, `${karte} ms: läuft nach 25 Sekunden mit ${anfang.ms.toFixed(1)} ms`);
    assert.ok(spaeter.ms < 25 && s.anteil < 1);
    assert.ok(spaeter.verlauf.length <= 12, `${karte} ms: ändert sich in 10 Minuten ${spaeter.verlauf.length}-mal`);
    assert.ok(karte * (s.anteil / 0.8) ** 2 > 15, `${karte} ms: gröber als nötig (${s.anteil.toFixed(2)})`);
  }
});

test('Bremst etwas anderes, etwa das Rechnen oder ein Browser mit 30 Bildern pro Sekunde, bleibt es scharf', () => {
  for (const lage of [{ rechnen: 40 }, { takt: 1000 / 30 }]) {
    const s = schaerfeBauen(), { grob, verlauf } = spielen(s, lage, 600);
    assert.equal(s.anteil, 1);
    assert.ok(grob < 0.05 && verlauf.length <= 24, `${Math.round(grob * 100)} % der Zeit grob, ${verlauf.length} Wechsel`);
  }
});

test('Hat die Grafikkarte wieder Luft, wird es wieder ganz scharf, auch an einem Bildschirm mit 50 Hertz', () => {
  for (const takt of [0, 20]) {
    const s = schaerfeBauen();
    spielen(s, { karte: 50, takt }, 30);
    assert.ok(s.anteil < 0.85, `${s.anteil}`);
    spielen(s, { karte: 10, takt }, 90);
    assert.equal(s.anteil, 1);
  }
});

test('Nie gröber als erlaubt, auch wenn sich die Grenze ändert', () => {
  const s = schaerfeBauen();
  spielen(s, { karte: 500 }, 60, 0.7);
  assert.equal(s.anteil, 0.7);
  spielen(s, { karte: 500 }, 10, 0.85);
  assert.equal(s.anteil, 0.85);
  assert.equal(spielen(schaerfeBauen(), { karte: 80 }, 60, 1).verlauf.length, 0, 'keine Reserve');
});

test('Liegt das Fenster im Hintergrund, kommt noch ein Bild pro Sekunde. Das ist keine langsame Grafikkarte.', () => {
  const s = schaerfeBauen();
  spielen(s, { karte: 10 }, 20);
  for (let i = 0; i < 300; i++) assert.ok(!s.bild(1004, 0.4), `Bild ${i}`);
  assert.equal(spielen(s, { karte: 10 }, 20).verlauf.length, 0);
});

test('Einzelne Ruckler, Pausen und die ersten Sekunden nach dem Laden zählen nicht', () => {
  const s = schaerfeBauen();
  for (let i = 0; i < 40; i++) assert.ok(!s.bild(45, 0.4), 'beim Laden');
  for (let i = 0; i < 6000; i++) assert.ok(!s.bild(i % 50 === 0 ? 90 : i % 333 === 0 ? 4000 : 16.7, 0.4), `Bild ${i}`);
});
