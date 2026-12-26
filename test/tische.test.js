// Die Spieltische in sechs Generationen: Masse, Budget und Plätze. Jede Generation steht genau dort, wo die vorige stand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from './buehne.js'; // zuerst: ersetzt Three.js und das DOM
import { GENERATIONEN } from '../js/balance.js';
const THREE = await import('../lib/three.module.min.js');
const { tischHolen, TISCHMASS, imUmriss } = await import('../js/teile/tische.js');

assert.ok(B, 'Bühne');
const SPIELE = ['blackjack', 'roulette', 'poker'], alle = SPIELE.flatMap((spiel) => [0, 1, 2, 3, 4, 5].map((generation) => ({ spiel, generation, name: `${spiel} ${GENERATIONEN[spiel].namen[generation]}` })));
const netze = (g) => { const l = []; g.traverse((o) => { if (o.isMesh || o.isSprite) l.push(o); }); return l; }, dreiecke = (o) => (o.isMesh ? (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 : 0);
// Alle Ecken in den Massen des Tisches, ohne Lichtschein
function ecken(g, tun) {
  const p = new THREE.Vector3();
  g.updateMatrixWorld(true);
  for (const o of netze(g)) if (o.isMesh && !o.userData.schein) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) tun(p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld)); }
}

test('Budget: Jeder Tisch hat höchstens 5000 Dreiecke und 8 Netze, der Diamant 11, Kopien teilen sich die Formen', (t) => {
  for (const { name, ...o } of alle) {
    const a = tischHolen({ ...o, trabanten: o.generation === 5 ? 12 : 0 }), b = tischHolen({ ...o, trabanten: o.generation === 5 ? 12 : 0 }), n = netze(a.g), summe = n.reduce((s, x) => s + dreiecke(x), 0);
    t.diagnostic(`${name}: ${n.length} Netze, ${Math.round(summe)} Dreiecke`);
    assert.ok(n.length <= (o.generation === 5 ? 11 : 8) && summe <= 5000, `${name}: ${n.length} Netze, ${Math.round(summe)} Dreiecke`);
    assert.ok(n.every((x, i) => x.geometry === netze(b.g)[i].geometry), `${name}: gleiche Formen`);
  }
});

test('Masse: Jede Generation steht am Boden, hat dieselbe Spielhöhe und bleibt im selben Umriss', () => {
  for (const { name, ...o } of alle) {
    const { g } = tischHolen(o);
    let tief = 9, hoch = 0, spielflaeche = 0;
    ecken(g, ({ x, y, z }) => {
      tief = Math.min(tief, y); hoch = Math.max(hoch, y);
      if (y > 0.05 && y < 1.9 && !imUmriss(o.spiel, x, z, 0.14)) assert.fail(`${name}: ragt bei ${[x, y, z].map((v) => v.toFixed(2))} über den Umriss`);
      if (y > 0.86 && y < 0.9 && imUmriss(o.spiel, x, z, -0.1)) spielflaeche++;
    });
    assert.ok(Math.abs(tief) < 0.02, `${name}: steht bei ${tief.toFixed(3)}`);
    assert.ok(hoch < (name === 'poker Lederrand' ? 4.4 : 3.1), `${name}: ${hoch.toFixed(2)} m hoch`); // die Lampe über dem Pokertisch hängt an der Decke
    assert.ok(spielflaeche > 3, `${name}: Spielfläche auf 0.88 m`);
  }
});

test('Plätze: Neben jedem Gast und hinter dem Tisch bleibt Platz, jedes Getränk steht auf dem Tisch', () => {
  for (const spiel of SPIELE) {
    const { sitze, becher, croupier } = TISCHMASS[spiel];
    assert.equal(becher.length, sitze.length, spiel);
    for (const [x, z] of [...sitze, croupier]) assert.ok(!imUmriss(spiel, x, z, 0.2), `${spiel}: Platz ${x}, ${z}`);
    for (const [x, y, z] of becher) assert.ok(imUmriss(spiel, x, z, -0.05) && y > 0.86 && y < 0.92, `${spiel}: Becher ${x}, ${z}`);
    for (const generation of [0, 1, 2, 3, 4, 5]) ecken(tischHolen({ spiel, generation }).g, ({ x, y, z }) => {
      if (y < 0.05 || y > 1.85) return;
      for (const [sx, sz] of [...sitze, croupier]) if (Math.hypot(x - sx, z - sz) < 0.17) assert.fail(`${spiel} ${generation}: ${[x, y, z].map((v) => v.toFixed(2))} steckt in jemandem bei ${sx}, ${sz}`);
      for (const [bx, by, bz] of becher) if (y > by + 0.02 && Math.hypot(x - bx, z - bz) < 0.055 && y < by + 0.25) assert.fail(`${spiel} ${generation}: im Getränk bei ${[x, y, z].map((v) => v.toFixed(2))}`);
    });
  }
});

test('Diamant: Mit jeder weiteren Verdopplung kreisen zwei kleine Diamanten mehr um den grossen, vorher nie', () => {
  for (const spiel of SPIELE) {
    const viele = (n) => netze(tischHolen({ spiel, generation: 5, trabanten: n }).g).reduce((s, x) => s + dreiecke(x), 0), je = viele(4) - viele(2);
    assert.ok(je > 0 && viele(12) - viele(2) === 5 * je && viele(2) - viele(0) === je, spiel);
    assert.ok(tischHolen({ spiel, generation: 5 }).bewegen && !tischHolen({ spiel, generation: 4 }).bewegen, spiel);
  }
});
