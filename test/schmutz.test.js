import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Three.js liegt in lib/, und Bilder malt hier eine leere Leinwand (wie in figur.test.js).
const three = new URL('../lib/three.module.min.js', import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (name, kontext, weiter) => weiter(name === 'three' ? ${JSON.stringify(three)} : name, kontext);`)}`);
const nichts = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nichts), apply: () => nichts, set: () => true });
globalThis.document ??= { createElement: () => ({ getContext: () => nichts }) };
const THREE = await import(three);
const { dreckBauen } = await import('../js/teile/dreck.js');

const RAUM = { breite: 10, tiefe: 9, hoehe: 4.4 };
const orte = Array.from({ length: 24 }, (_, k) => [-4 + (k % 6) * 1.6, -3.4 + Math.floor(k / 6) * 2.2, k === 15 ? 'sack' : undefined]);
const netze = (g) => { const n = []; g.traverse((o) => { if (o.isMesh && o.visible) n.push(o); }); return n; };
// Alle Ecken, die gerade gezeichnet werden
const ecken = (g) => netze(g).flatMap(({ geometry: { index, drawRange, attributes: { position: p } } }) => {
  const n = Math.min(drawRange.count, index ? index.count : p.count);
  return Array.from({ length: n }, (_, i) => { const k = index ? index.getX(i) : i; return [p.getX(k), p.getY(k), p.getZ(k)]; });
});
const ohneWand = (e) => e.filter(([x, , z]) => Math.abs(x) < 4.9 && z > -4.4);

test('Dreck: am Anfang nichts, dann je Stelle etwas, und immer nur wenige Zeichenaufrufe', () => {
  for (const art of ['automaten', 'toiletten', 'bar', 'eingang', 'poker']) {
    const d = dreckBauen(orte, art, art === 'eingang' ? null : RAUM);
    d.waende(0);
    assert.equal(ohneWand(ecken(d.g)).length, 0, `${art}: noch sauber`);
    let vorher = 0;
    for (const n of [1, 8, 24]) { d.alle(n); const jetzt = ecken(d.g).length; assert.ok(jetzt > vorher, `${art}: ${n} Stellen`); vorher = jetzt; }
    d.waende(1);
    assert.ok(netze(d.g).length <= 4, `${art}: ${netze(d.g).length} Netze`);
    assert.ok(ecken(d.g).length / 3 < 7000, `${art}: ${ecken(d.g).length / 3} Dreiecke`);
    assert.ok(ecken(d.g).every((e) => e.every(Number.isFinite)), art);
  }
});

test('Dreck: weggewischt wird genau die eine Stelle, alles andere bleibt liegen', () => {
  const orte = Array.from({ length: 24 }, (_, k) => [(k % 6) * 3, Math.floor(k / 6) * 3, k === 15 ? 'sack' : undefined]); // weit auseinander, ein Fleck ist bis 1.5 m breit
  const d = dreckBauen(orte, 'automaten', null), nah = (k) => ecken(d.g).filter(([x, , z]) => Math.hypot(x - orte[k][0], z - orte[k][1]) < 1.4).length;
  d.alle(24);
  const vorher = orte.map((_, k) => nah(k));
  assert.ok(vorher.every((n) => n > 0));
  d.zeigen(7, false);
  orte.forEach((_, k) => (k === 7 ? assert.equal(nah(k), 0) : assert.equal(nah(k), vorher[k], `Stelle ${k}`)));
  assert.equal(d.da[7], false);
  d.zeigen(7, true);
  assert.equal(nah(7), vorher[7]);
  d.alle(0);
  assert.equal(ecken(d.g).length, 0);
});
